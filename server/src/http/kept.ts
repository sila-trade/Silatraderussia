import type { Pool } from "pg";
import { CUSTOMS } from "@core/gov";
import type { State } from "@core/types";
import { deskPosts, personal, projectionSince, type Reach, type Viewer } from "../core/projection";
import type { Bus, Change } from "./bus";

// A company's people at one desk read the same state but for the files each handles (c106), each one's notices and messages and a head of post's
// integrity briefs (core/projection.ts, personal). A whole read is kept for the person and read again by them, with their
// own part read fresh, for a minute at most, while the desk has heard of no change: none published (every instance
// hears every change, quiet ones too, at once where it was made: bus.ts), and no command touching it written after the
// read was taken, from whatever process (the command log, by its transaction) (ARCHITECTURE.md §5).

const KEEP_MS = 60_000, KEPT_MAX = 16, SWEEP_MS = 10_000;
/** what is read for each person (projection.ts, personal): a message may be written to one person only */
const PERSONAL = new Set(["notices", "briefs", "messages"]);
/**
 * What every desk may show of other companies: the directory (a company's name, whether it is registered or verified,
 * its people), their papers, the agencies' measures, Sila's rules. A change to them is told only to the
 * company it is, so it reads every desk's kept state again; so does a document of no file (a paper, an eBL not on a
 * file yet), and a change that doesn't say what it wrote.
 */
const SHARED = ["orgs", "people", "papers", "measures", "rules"];
const everyone = (e: Change) => !e.tables || e.tables.some((t) => SHARED.includes(t)) || (e.tables.includes("docs") && !e.shipments.length);
type Read = { st: State; cursor: string; snap: string };
type Seat = Extract<Viewer, { kind: "seat" }>;

export class KeptReads {
  private kept = new Map<string, { at: number; heard: number; read: Promise<Read> }>();
  /** changes heard, by company ("*": everyone's), and in all */
  private heard = new Map<string, number>();
  private all = 0;

  /** reads past their minute let go, whether or not a desk asks again (a whole read is megabytes: an admin's, every file) */
  private sweeper: ReturnType<typeof setInterval>;

  constructor(bus: Bus) {
    bus.onChange((e) => this.hear(e));
    this.sweeper = setInterval(() => this.sweep(), SWEEP_MS);
    this.sweeper.unref();
  }

  /** Each read kept past its minute, let go: none is handed out again once it is that old. */
  sweep(at = Date.now()) {
    for (const [key, k] of this.kept) if (at - k.at > KEEP_MS) this.kept.delete(key);
  }

  /** The server stopping: nothing kept, nothing swept. */
  stop() { clearInterval(this.sweeper); this.kept.clear(); }

  /** How many reads are kept. */
  get size() { return this.kept.size; }

  /** A change heard: what was kept for a desk that hears of it is read again (but a change of a person's own notices
   * or briefs alone, which are read for each person). */
  private hear(e: Change) {
    if (e.tables?.length && e.tables.every((t) => PERSONAL.has(t))) return;
    this.all++;
    for (const o of new Set(everyone(e) ? ["*"] : e.orgs)) this.heard.set(o, (this.heard.get(o) ?? 0) + 1);
  }

  /** How many changes the desk has heard of (who hears what: bus.ts, hears). */
  private heardBy(v: Seat) {
    if (v.ws === "admin") return this.all;
    return (this.heard.get("*") ?? 0) + (this.heard.get(v.org) ?? 0) + (v.ws === "customs" || v.ws === "agency" ? this.heard.get(CUSTOMS) ?? 0 : 0);
  }

  /** Whether a command that changed what the desk reads was written after the read (who hears what: bus.ts, hears;
   * what every desk shows of other companies: SHARED; a person's own notices or briefs alone aren't the desk's). */
  private async since(pool: Pool, v: Seat, r: Read) {
    const orgs = v.ws === "admin" ? null : ["*", v.org, ...(v.ws === "customs" || v.ws === "agency" ? [CUSTOMS] : [])];
    return !!(await pool.query(`select 1 from commands where created_at > $1 and status = 'changed' and not pg_visible_in_snapshot(xact, $2::pg_snapshot)
      and not coalesce(changed->'tables' <@ $4::jsonb, false)
      and ($3::text[] is null or changed->'orgs' ?| $3::text[] or changed->'tables' is null or changed->'tables' ?| $5::text[]
        or (changed->'tables' ? 'docs' and jsonb_array_length(coalesce(changed->'shipments', '[]'::jsonb)) = 0)) limit 1`,
    [r.cursor, r.snap, orgs, JSON.stringify([...PERSONAL]), SHARED])).rowCount;
  }

  /** The viewer's state (a change's files alone, and a link's, are read each time). */
  async read(pool: Pool, v: Viewer, reach: Reach): Promise<Read> {
    if (v.kind !== "seat" || reach.only) return projectionSince(pool, v, reach);
    // (each person's own: since c106 a company's people see the files each handles, and every one of them only for its
    // administrators, so one person's read is never another's; projection.ts seesOwn)
    const key = `${v.ws}|${v.org}|${v.person}|${v.post ?? ""}|${(reach.files ?? []).join(",")}|${reach.history ? 1 : 0}|${deskPosts(v, reach)?.join(",") ?? ""}|${reach.upTo ?? 0}`;
    const n = this.heardBy(v), k = this.kept.get(key);
    const fresh = k && k.heard === n && Date.now() - k.at <= KEEP_MS ? await k.read.then((r) => this.since(pool, v, r).then((x) => (x ? null : r)), () => null) : null;
    const read = fresh ? Promise.resolve(fresh) : this.take(key, n, projectionSince(pool, v, reach));
    const [{ st, cursor, snap }, own] = await Promise.all([read, personal(pool, v)]);
    return { st: { ...st, ...own }, cursor, snap };
  }

  private take(key: string, heard: number, read: Promise<Read>) {
    const made = { at: Date.now(), heard, read };
    this.kept.delete(key);
    this.sweep();
    this.kept.set(key, made);
    read.catch(() => { if (this.kept.get(key) === made) this.kept.delete(key); });
    while (this.kept.size > KEPT_MAX) this.kept.delete(this.kept.keys().next().value!);
    return read;
  }
}
