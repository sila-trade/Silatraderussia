import type { Pool } from "pg";
import type { Config } from "../config";
import { open, seal } from "./crypto";
import { endAtIdp, idpOf, refresh } from "./oidc";
import type { IdpCheck } from "./sessions";

// A Sila session lives as long as the Keycloak session it came from (docs/adr/0015): every few minutes its refresh
// token is used once; when Keycloak says no (signed out there, the person disabled, the session expired), Sila's ends.
// Keycloak being unreachable for a moment ends nobody's session. A session that runs out in Sila ends at Keycloak too.

const EVERY = 5 * 60_000;

// one refresh at a time per session: a page's parallel calls share it (with "revoke refresh token" on in the realm,
// two refreshes with the same token would end the session: infra/keycloak/realm-sila.json leaves it off)
const inFlight = new Map<string, Promise<boolean>>();

export function idpCheck(pool: Pool, config: Config): IdpCheck {
  const check: IdpCheck = async (s) => {
    if (!s.kcRefresh) return true;
    if (s.kcCheckedAt && Date.now() - Date.parse(s.kcCheckedAt) < EVERY) return true;
    // a refresh token Sila can't open any more (sealed under an earlier key) proves nothing: the session ends
    let rt: string;
    try { rt = open(config.APP_SECRET, "kc-refresh", s.kcRefresh); } catch { return false; }
    try {
      const t = await refresh(await idpOf(config), rt);
      if (!t) return false;
      await pool.query("update sessions set kc_refresh = $2, kc_checked_at = now() where id = $1", [s.id, t.refresh_token ? seal(config.APP_SECRET, "kc-refresh", t.refresh_token) : s.kcRefresh]);
      return true;
    } catch {
      return true;
    }
  };
  return (s) => {
    const going = inFlight.get(s.id);
    if (going) return going;
    const p = check(s).finally(() => inFlight.delete(s.id));
    inFlight.set(s.id, p);
    return p;
  };
}

/** End the Keycloak session behind a Sila session that ran out (best effort: Keycloak may be asleep). */
export function idpEnd(config: Config) {
  return async (kcRefresh: string) => {
    let rt: string;
    try { rt = open(config.APP_SECRET, "kc-refresh", kcRefresh); } catch { return; }
    await endAtIdp(await idpOf(config), rt);
  };
}
