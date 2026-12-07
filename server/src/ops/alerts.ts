import type { Pool } from "pg";
import type { Config } from "../config";
import type { Change } from "../http/bus";
import { changeOf } from "../http/refresh";
import { execute, systemCaller } from "../core/execute";
import { opsStatus, type Check, type Jobs } from "./status";
import { msg, renderBi } from "../../../web/src/lib/sila/msg";
import { lineOf } from "../../../web/src/lib/sila/monitoring";

// When a check on Sila's monitoring page goes red, or comes back, Sila's admin is told by a notification, read on
// opening Sila (the owner, 29 October). Each check's last state is kept in the settings; only a change is told, and a
// check first seen is told only if it is red.

const SYSTEM = systemCaller("monitoring");
const KEY = "ops_alerts";
type Seen = Record<string, { ok: boolean; at: string }>;

/** The checks to tell of now, against what was last seen, and what to keep for next time: one per monitoring line and
 * direction (a pass of the regulation watcher that reads none of its sources, a fresh start or the network down, is one
 * thing to tell), the first of several named with how many there are. */
export function changes(checks: Check[], was: Seen, at: string): { tell: Check[]; seen: Seen } {
  const seen: Seen = {}, lines = new Map<string, Check[]>();
  for (const c of checks) {
    const before = was[c.name];
    seen[c.name] = before && before.ok === c.ok ? before : { ok: c.ok, at };
    if (before ? before.ok !== c.ok : !c.ok) lines.set(`${lineOf(c.name)}|${c.ok}`, [...(lines.get(`${lineOf(c.name)}|${c.ok}`) ?? []), c]);
  }
  const tell = [...lines.values()].map((cs) => (cs.length === 1 ? cs[0]
    : { name: lineOf(cs[0].name), ok: cs[0].ok, detail: renderBi(msg("ops.reg.sources", { n: { n: cs.length }, first: { text: cs[0].detail } })) }));
  return { tell, seen };
}

export async function alertOps(pool: Pool, config: Config, jobs: Jobs, publish: (c: Change) => void, now = Date.now()): Promise<string[]> {
  const { checks } = await opsStatus(pool, config, jobs);
  const was = (await pool.query<{ value: Seen }>("select value from settings where key = $1", [KEY])).rows[0]?.value ?? {};
  const at = new Date(now).toISOString();
  const { tell, seen } = changes(checks, was, at);
  for (const c of tell) {
    const out = await execute(pool, SYSTEM, "opsAlert", [c.name, c.ok, c.detail], `ops-alert:${c.name}:${c.ok ? "ok" : "red"}:${at}`, { publicUrl: config.PUBLIC_URL });
    if (out.changed && !out.quiet) publish(changeOf(out));
  }
  await pool.query("insert into settings (key, value, updated_at) values ($1, $2, now()) on conflict (key) do update set value = excluded.value, updated_at = now()", [KEY, seen]);
  return tell.map((c) => c.name);
}
