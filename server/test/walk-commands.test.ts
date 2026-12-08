import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Pool } from "pg";
import { COMMANDS, type CommandName, noteWork } from "@core/actions";
import { inReleaseOrder } from "@core/engine";
import { resetEnv, setEnv } from "@core/env";
import type { Actor } from "@core/policy";
import type { State, Ws } from "@core/types";
import { execute, parseArgs, systemCaller, type Caller } from "../src/core/execute";
import { FX_CBR, setRates } from "@core/tariff";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { loadState } from "../src/core/fixtures";
import { REGISTRY } from "../src/core/registry";
import { freshDb } from "./db";
import { byId, dbState } from "./state";

// Every command the rules' tests use, the walks' among them, as the server runs it: the state a test had just before the
// command's first use is loaded into the database, then the command runs twice from it, by the server on the slice it
// loads (execute.ts) and by the rules on the whole state in memory, with the same clock and identifiers. Both must end in
// exactly the same state and answer the same (docs/adr/0003). A slice that leaves out something a rule reads shows up
// here, for every command a test reaches and not only the ones commands.test.ts sets up by hand. The rules' lane records
// those states once (test/record-setup.ts, SILA_RECORD), here into a temporary folder, or from SILA_RECORDED if a run
// kept them.

const DIR = process.env.SILA_RECORDED ?? fs.mkdtempSync(path.join(os.tmpdir(), "sila-walk-commands-"));
let pool: Pool, close: () => Promise<void>;
let n = 0, run = 0, nextRef: string | undefined, at = 0;

type Recorded = { name: string; actor: Actor | null; args: unknown[]; now: number; env: Record<string, boolean>; state: State };

// (recorded before the tests are listed: one test a command)
if (!fs.readdirSync(DIR).length) {
  // the rules' lane as before a commit (the quick walks, every core test): about three minutes, every command they use
  // recorded once
  // (not the audit's proofs, test/zz-audit: they are its acceptance, each failing until its card is fixed, and record
  // no command a walk doesn't)
  const r = spawnSync("node", ["scripts/test.mjs", "core", "--exclude=test/zz-audit/**"], { cwd: path.join(import.meta.dirname, ".."), env: { ...process.env, SILA_WALKS: "quick", SILA_RECORD: DIR }, encoding: "utf8", maxBuffer: 256 * 1024 * 1024 });
  if (r.status !== 0) throw new Error(`the rules' lane didn't run: ${(r.stdout + r.stderr).slice(-2000)}`);
}

beforeAll(async () => {
  ({ pool, close } = await freshDb());
  installServerEnv();
  loadTariffFile(tariffPath());
  // (the server's rate feed, as the walks recorded load it: without the Bank of Russia's rate no declaration is signed, DT-10)
  setRates({ USD: 80, EUR: 92 }, { date: "2026-10-01", source: FX_CBR });
});
afterAll(async () => { await close?.(); resetEnv(); if (!process.env.SILA_RECORDED) fs.rmSync(DIR, { recursive: true, force: true }); });

function deterministic(e: Record<string, boolean>) {
  setEnv({
    ...e,
    now: () => at,
    id: (p) => `${p}-W${run}X${(n++).toString(36).toUpperCase()}`,
    token: () => `tok-w${run}x${(n++).toString(36)}`,
    digest: (s) => createHash("sha256").update(s).digest("hex"),
    fileRef: () => { const r = nextRef; nextRef = undefined; return r; },
    begin: () => { n = 0; },
  });
}

const APPEND_ONLY = ["audit", "ledger_events", "ledger_batches", "signatures"];
/** Empty every table but the reference data, as a fresh database (routes/test.ts reset). */
async function wipe() {
  const tables = (await pool.query<{ tablename: string }>("select tablename from pg_tables where schemaname = 'public' and tablename not like 'ref\\_%' and tablename not like '\\_\\_%'")).rows.map((r) => r.tablename);
  // (the evidence's guards lifted for the wipe alone, as the test reset does)
  for (const t of APPEND_ONLY) await pool.query(`alter table "${t}" disable trigger user`);
  await pool.query(`truncate ${tables.map((t) => `"${t}"`).join(", ")} restart identity cascade`);
  for (const t of APPEND_ONLY) await pool.query(`alter table "${t}" enable trigger user`);
  await pool.query("alter sequence file_seq restart with 1001");
}

const DESK: Record<string, Ws> = { broker: "broker", customs: "customs", agency: "agency", operator: "admin" };
/** Who calls it, as the screens do: the server for its own jobs; a company with an account at its desk, one without on
 * its link to the file (its request's link) */
function callerOf(st: State, name: string, a: Actor | null, args: unknown[]): Caller {
  const spec = REGISTRY[name as CommandName]!;
  // (the server's own jobs act as Sila, or for the company or person they serve: an account claimed, an e-mail set)
  if (!a) return systemCaller();
  if (spec.system) return { kind: "system", actor: a };
  const org = st.orgs[a.org];
  const file = typeof args[0] === "string" && st.shipments.some((s) => s.id === args[0]) ? (args[0] as string) : undefined;
  const seat: Caller = { kind: "seat", userId: "00000000-0000-0000-0000-000000000000", sessionId: "test", ws: DESK[org?.kind ?? ""] ?? "trade", actor: a };
  const link: Caller = { kind: "link", requestId: `REQ-${a.org}`, shipment: file ?? "", actor: a };
  const first = org?.member || !spec.link || !file ? seat : link;
  try { parseArgs(name, args, first); return first; } catch { return first === seat && spec.link && file ? link : seat; }
}

const recorded = () => fs.readdirSync(DIR).filter((f) => f.endsWith(".json")).sort();
const DAY = 86_400_000;
/** The walk's day moved to today, whole days, every date in the state with it: the server's own reads by the database's
 * clock (the newest notices for a digest, the files arriving soon) then read the walk's file as the walk had it. */
function today(text: string, from: number) {
  const days = Math.round((Date.now() - from) / DAY);
  const moved = text.replace(/"(\d{4}-\d{2}-\d{2})(T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2}))?"/g, (all, d: string, t?: string) => {
    const ms = Date.parse(d + (t ?? "T00:00:00Z"));
    if (Number.isNaN(ms)) return all;
    const x = new Date(ms + days * DAY).toISOString();
    return `"${t ? x : x.slice(0, 10)}"`;
  })
    // (and a declaration's number, whose middle part is its registration date, ДДММГГ: QA WL-01, WL-02)
    .replace(/\b(\d{8})\/(\d{2})(\d{2})(\d{2})\/(\d{7})\b/g, (_all, post: string, dd: string, mm: string, yy: string, no: string) => {
      const x = new Date(Date.UTC(2000 + Number(yy), Number(mm) - 1, Number(dd)) + days * DAY);
      return `${post}/${String(x.getUTCDate()).padStart(2, "0")}${String(x.getUTCMonth() + 1).padStart(2, "0")}${String(x.getUTCFullYear() % 100).padStart(2, "0")}/${no}`;
    });
  return { text: moved, at: from + days * DAY };
}
/** an invitation's link carries the token the server makes for it (core/hooks.ts companyInvite), not the rules' stand-in */
const tokens = (x: unknown) => JSON.parse(JSON.stringify(x).replace(/invite=[\w-]+/g, "invite=…"));

describe("every command the walks use, run by the server from its database as by the rules in memory", () => {
  it("the walks recorded the commands they use", () => {
    // (the rest are the server's own jobs, Sila's desk, the switched-off agencies' and after-filing acts, and the eBL
    // exchange with other platforms: commands.test.ts and the database tests take those)
    expect(recorded().length).toBeGreaterThan(170);
  });
  for (const f of fs.existsSync(DIR) ? recorded() : []) {
    it(f.replace(/\.json$/, ""), async () => {
      const raw = fs.readFileSync(path.join(DIR, f), "utf8");
      const t = today(raw, (JSON.parse(raw) as Recorded).now);
      const r = JSON.parse(t.text) as Recorded;
      await wipe();
      at = t.at; deterministic(r.env);
      await loadState(pool, r.state);
      const caller = callerOf(r.state, r.name, r.actor, r.args);
      const parsed = parseArgs(r.name, r.args, caller);
      if (r.name === "createShipment") {
        const { rows } = await pool.query<{ last_value: number; is_called: boolean }>("select last_value, is_called from file_seq");
        const yy = Number(new Intl.DateTimeFormat("en-GB", { year: "2-digit", timeZone: "Europe/Moscow" }).format(new Date()));
        nextRef = `SF-${yy}-${String(rows[0].is_called ? rows[0].last_value + 1 : rows[0].last_value).padStart(5, "0")}`;
      }
      run++;
      const start = await dbState(pool);
      const memory = structuredClone(start);
      // (the rules as the server hands them out, in the release's order: projection.ts, slice.ts)
      memory.rules = inReleaseOrder(memory.rules);
      n = 0;
      const ref = nextRef;
      const expected = (COMMANDS[parsed.name] as (st: State, a: Actor | null, ...x: unknown[]) => unknown)(memory, caller.actor, ...parsed.args);
      // (and, as the server does after a person's command, who works the file it named: execute.ts)
      if (caller.kind === "seat") noteWork(memory, caller.actor, [parsed.args[0], expected]);
      nextRef = ref;
      const out = await execute(pool, caller, parsed.name as CommandName, parsed.args, `w${run}`);
      expect(out.result ?? null).toEqual(JSON.parse(JSON.stringify(expected ?? null)));
      const a = tokens(byId(await dbState(pool))), m = tokens(byId(memory));
      for (const k of Object.keys(m)) expect([k, a[k]]).toEqual([k, m[k]]);
    });
  }
});
