import { createHash } from "node:crypto";
import { OPERATOR } from "@core/gov";
import type { Pool } from "pg";
import { canonRule } from "@core/actions";
import { RULES } from "@core/catalog";
import type { Rule } from "@core/types";
import { execute, systemCaller } from "../core/execute";

// Kuwait's document rules as this release carries them (the procedures every checklist is built from), published into
// the rules the database holds: a rule new to the release added, a changed one updated, a retired one turned off,
// through the rules' own action so the change is audited and in the ledger. Run on start, whenever the database
// doesn't hold the release (a new release, or a database restored from before it).

const SYSTEM = systemCaller();

/** The release's fingerprint: its rules, in a stable form. */
export const rulesRelease = () => createHash("sha256").update(RULES.map((r) => canonRule(r)).join("\n")).digest("hex");

export async function publishRules(pool: Pool) {
  const release = rulesRelease();
  const none = { release, rules: RULES.length, added: [] as string[], changed: [] as string[], retired: [] as string[], back: [] as string[] };
  // a database not set up yet takes its rules with the base scenario (npm run db:seed)
  if (!(await pool.query("select 1 from orgs where id = $1", [OPERATOR])).rowCount) return { ...none, waiting: true };
  // nothing to publish when the database holds the release already
  const d = await rulesDrift(pool);
  if (!d.off.length && !d.retire.length && !d.back.length) return none;
  const out = await execute(pool, SYSTEM, "publishRules", [], `rules:${release}:${new Date().toISOString()}`);
  return { ...none, ...(out.result as Partial<typeof none> | null) };
}

/**
 * How the rules in the database stand against this release: the rules it carries that are missing or differ, the
 * published rules it no longer carries that are still on, the ones it carries that an earlier release turned off (not
 * Sila admin), and how many rules Sila's staff added.
 */
export async function rulesDrift(pool: Pool) {
  const { rows } = await pool.query<{ id: string; data: Rule; active: boolean }>("select id, data, active from rules");
  const held = new Map(rows.map((r) => [r.id, r.data]));
  const shipped = new Set(RULES.map((r) => r.id));
  const off = RULES.filter((r) => {
    const h = held.get(r.id);
    if (!h) return true;
    const { active: _a, offByAdmin: _o, ...x } = h, { active: _b, ...y } = r;
    return canonRule(x) !== canonRule(y);
  }).map((r) => r.id);
  const retire = rows.filter((r) => !shipped.has(r.id) && !r.id.startsWith("R-") && r.active).map((r) => r.id);
  const on = new Set(RULES.filter((r) => r.active).map((r) => r.id));
  const back = rows.filter((r) => on.has(r.id) && !r.active && !r.data.offByAdmin).map((r) => r.id);
  return { release: rulesRelease(), rules: RULES.length, off, retire, back, own: rows.filter((r) => r.id.startsWith("R-")).length };
}
