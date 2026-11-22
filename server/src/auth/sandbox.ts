import type { Pool } from "pg";
import type { Org, Person } from "@core/types";
import type { Bi } from "../../../web/src/lib/i18n";
import type { Config } from "../config";

import { ruOf } from "../../../web/src/lib/i18n";
// A sandbox (SANDBOX=on): a test deployment. Sila's test bank is on its list of banks, and a tester signed in at one
// company can act through another party's link, recorded as who was at the keys. Everything else is as in production.

export const sandboxOn = (c: Config) => c.SANDBOX === "on";

/** The Sila admin's own seat this account holds (a person at Sila with the admin switch), or null. */
export async function silaAdminSeat(pool: Pool, userId: string, person?: string): Promise<{ person: Person; org: Org } | null> {
  const { rows } = await pool.query<{ p: Person; o: Org }>(
    `select p.data as p, o.data as o from people p join orgs o on o.id = p.org
      where p.user_id = $1 and not p."left" and o.data->>'kind' = 'operator' and (p.data->>'admin')::boolean is true and ($2::text is null or p.id = $2)
      order by p.id limit 1`, [userId, person ?? null]);
  return rows[0] ? { person: rows[0].p, org: rows[0].o } : null;
}

/** The seat this account holds as this person, at whatever company (a tester's own seat in a sandbox), or null. */
export async function ownSeat(pool: Pool, userId: string, person: string): Promise<{ person: Person; org: Org } | null> {
  const { rows } = await pool.query<{ p: Person; o: Org }>(
    `select p.data as p, o.data as o from people p join orgs o on o.id = p.org where p.user_id = $1 and p.id = $2 and not p."left"`, [userId, person]);
  return rows[0] ? { person: rows[0].p, org: rows[0].o } : null;
}

/** "Fatima Al-Sabah (Gulf Horizon) · opened by Anna Grigorieva (Sila) in the sandbox": who did it, and who was at the keys */
export const openedBy = (who: Bi, admin: { name: Bi; org: Bi }): Bi => ({
  en: `${who.en} · opened by ${admin.name.en} (${admin.org.en}) in the sandbox`,
  ar: `${who.ar} · فتحه ${admin.name.ar} (${admin.org.ar}) في بيئة الاختبار`, ru: `${ruOf(who)} · открыто ${ruOf(admin.name)} (${ruOf(admin.org)}) в песочнице`,
});
