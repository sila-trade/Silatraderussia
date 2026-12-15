import type { Pool } from "pg";
import { withEnv } from "@core/env";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { tx } from "../db/q";
import { createAccount } from "../auth/accounts";
import { hashPassword } from "../auth/passwords";
import type { Config } from "../config";
import { newServerId } from "./env";
import { diff, write } from "./persist";
import { appendEvents } from "../ledger/events";
import { emptyState } from "./rows";
import { Slice } from "./slice";
import { OPERATOR } from "@core/gov";
import { ruOf } from "../../../web/src/lib/i18n";

// What a fresh database starts with. `base`: Sila itself, customs and the agencies, the posts and the document rules:
// what staging and production start from. `demo`: the demo's whole scenario (companies, files, documents), for
// development, tests and showing the product on staging. Never in production.

export type Scenario = "base" | "demo";

export function scenarioState(scenario: Scenario, at?: string): State {
  // the demo's scenario is the demo: built with its own made-up documents, whatever the server's settings
  const full = withEnv({ fabricate: true }, () => seed(at));
  for (const a of full.audit) a.id ??= newServerId("AU");
  if (scenario === "demo") return full;
  const keep = new Set(Object.values(full.orgs).filter((o) => o.kind === "operator" || o.kind === "customs" || o.kind === "agency").map((o) => o.id));
  const st = emptyState(full.seededAt);
  st.v = full.v;
  for (const id of keep) st.orgs[id] = full.orgs[id];
  // each post, but nothing a head set: a post's notice is its own head's, once on Sila
  st.posts = Object.fromEntries(Object.keys(full.posts).map((id) => [id, {}]));
  st.rules = full.rules;
  return st;
}

/**
 * Load a scenario. With `password` (development and tests: never in production), every person in the demo's scenario
 * gets a sign-in at Keycloak with it.
 */
export async function loadScenario(pool: Pool, scenario: Scenario, opts: { password?: string; at?: string; config?: Config } = {}) {
  if (process.env.NODE_ENV === "production" && scenario === "demo") throw new Error("the demo scenario is refused in production");
  return loadState(pool, scenarioState(scenario, opts.at), { ...opts, accounts: scenario === "demo" });
}

/**
 * Load a whole state: a scenario's, or (tests and review only, never in production) one a walk saved at a step
 * (JOURNEY_STATES), to open each party's screens on that file as it stood. With `password` and `accounts`, every person
 * gets a sign-in at Keycloak with it.
 */
export async function loadState(pool: Pool, st: State, opts: { password?: string; config?: Config; accounts?: boolean } = {}) {
  await tx(pool, async (q) => {
    const slice = new Slice(q);
    const changes = diff(emptyState(), st, slice);
    await write(q, changes, slice, st);
    // what a scenario loads is the start of every history it holds
    await appendEvents(q, { at: new Date().toISOString(), cmd: "import", by: { org: OPERATOR, person: "", via: "system" }, changes });
    if (opts.password && opts.accounts) {
      if (process.env.NODE_ENV === "production") throw new Error("fixture accounts are refused in production");
      if (!opts.config) throw new Error("fixture accounts sign in through Keycloak: pass the server's config");
      // one hash for every fixture account, held by Keycloak as theirs (as accounts moved from before Keycloak are)
      const hash = await hashPassword(opts.password);
      const byEmail = new Map<string, string[]>();
      for (const p of Object.values(st.people)) if (p.email && !p.left) byEmail.set(p.email.toLowerCase(), [...(byEmail.get(p.email.toLowerCase()) ?? []), p.id]);
      for (const [email, ids] of byEmail) {
        const { id } = await createAccount(q, opts.config, { email, name: ruOf(st.people[ids[0]].name), passwordHash: hash, emailVerified: true });
        await q.query("update people set user_id = $1 where id = any($2)", [id, ids]);
      }
    }
  });
  return st;
}
