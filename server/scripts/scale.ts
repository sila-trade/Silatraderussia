import { gzipSync } from "node:zlib";
import type { Pool } from "pg";
import type { State, Ws } from "@core/types";
import { loadConfig } from "../src/config";
import { connect } from "../src/db/client";
import { migrate } from "../src/db/migrate";
import { tx } from "../src/db/q";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { scenarioState } from "../src/core/fixtures";
import { diff, write } from "../src/core/persist";
import { emptyState } from "../src/core/rows";
import { Slice } from "../src/core/slice";
import { projection } from "../src/core/projection";
import { execute, type Caller } from "../src/core/execute";
import { remindInPages } from "../src/ops/round";
import { appendEvents } from "../src/ledger/events";
import { OPERATOR } from "@core/gov";

// How Sila fares for a brokerage with many files (docs/build/PREPARATION.md, A9 and T4): the demo's scenario, with its
// brokerage Tamozhenny Partner grown to FILES open files (its own files copied, each with its documents, requests, notices,
// messages and history) and PEOPLE people, its notices, messages, e-mails and history at what a state carries of them.
// Then, for one of its people: the size of their state and the time to build it, a command on one file and on every
// file shared with a client, and the day's reminders over every file in pages. For a test database only: refused in
// production and on a database not named for testing. The load on a running server is `npm run load` (its --org).
//
//   npm run scale -- prepare [--files 500] [--people 50]   the database emptied and grown
//   npm run scale -- measure                                 the numbers

const [what, ...rest] = process.argv.slice(2);
const opt = (k: string, d: string) => { const i = rest.indexOf(`--${k}`); return i >= 0 ? rest[i + 1] : d; };
const ORG = "tpartner";
const PUBLIC = { publicUrl: "http://localhost:8080" };

/** a copy of `x` with every id in `ids` (as a whole JSON string) renamed */
function renamed<T>(x: T, ids: Map<string, string>): T {
  return JSON.parse(JSON.stringify(x).replace(/"([^"\\]{3,80})"/g, (m, s: string) => (ids.has(s) ? `"${ids.get(s)}"` : m)));
}

function grow(st: State, files: number, people: number): State {
  const own = st.shipments.filter((s) => s.broker === ORG);
  const lists = ["requests", "reviews", "verifications", "notices", "messages", "mails", "audit", "bankSets", "asked"] as const;
  for (let n = 1; st.shipments.filter((s) => s.broker === ORG).length < files; n++) {
    for (const s of own) {
      if (st.shipments.filter((x) => x.broker === ORG).length >= files) break;
      const ids = new Map<string, string>([[s.id, `SF-26-${String(10000 + n * 100 + own.indexOf(s)).padStart(5, "0")}`]]);
      const docs = Object.values(st.docs).filter((d) => d.shipment === s.id);
      for (const d of docs) ids.set(d.id, `${d.id}-L${n}`);
      const linked = Object.fromEntries(lists.map((k) => [k, ((st[k] ?? []) as { id: string }[]).filter((x) => JSON.stringify(x).includes(`"${s.id}"`))]));
      for (const k of lists) for (const x of linked[k]) ids.set(x.id, `${x.id}-L${n}`);
      st.shipments.push(renamed(s, ids));
      for (const d of docs) { const c = renamed(d, ids); st.docs[c.id] = c; }
      for (const k of lists) {
        const copies = linked[k].map((x) => renamed(x, ids));
        // a request link's token is its own
        if (k === "requests") for (const r of copies as State["requests"]) r.token = `${r.token}L${n}`;
        (st[k] as { id: string }[] | undefined)?.push(...copies);
      }
    }
  }
  // its people: copies of its first person
  const first = Object.values(st.people).find((p) => p.org === ORG && !p.left)!;
  for (let n = Object.values(st.people).filter((p) => p.org === ORG).length; n < people; n++) {
    const id = `${first.id}-L${n}`;
    st.people[id] = { ...first, id, email: `broker${n}@tpartner.load.test`, admin: false, name: { en: `Broker ${n}`, ar: `مخلص ${n}` } };
  }
  // what a state carries at most of the company's notices, messages, e-mails and history (projection.ts, RECENT)
  const pad = <K extends "notices" | "messages" | "mails" | "audit">(k: K, mine: (x: State[K][number]) => boolean, to: number) => {
    const have = (st[k] as { id: string }[]).filter((x) => mine(x as never));
    for (let i = 0; have.length && (st[k] as unknown[]).filter((x) => mine(x as never)).length < to; i++) {
      const x = have[i % have.length];
      (st[k] as unknown[]).push({ ...x, id: `${x.id}-P${i}` });
    }
  };
  pad("notices", (x) => x.org === ORG && x.ws === "broker", 300);
  pad("messages", (x) => x.from === ORG || x.to === ORG, 1000);
  pad("mails", (x) => x.to === ORG, 500);
  pad("audit", (x) => x.org === ORG, 300);
  return st;
}

async function testDb(): Promise<{ pool: Pool; close: () => Promise<void> }> {
  const config = loadConfig();
  if (config.NODE_ENV === "production") throw new Error("the scale test is refused in production");
  const conn = await connect(config.DATABASE_URL, config.DB_DRIVER, 5);
  const db = (await conn.pool.query<{ d: string }>("select current_database() as d")).rows[0].d;
  if (!/load|test/.test(db)) { await conn.close(); throw new Error(`refusing "${db}": the scale test runs on a database named for it`); }
  return conn;
}

const ms = (t: number) => `${(performance.now() - t).toFixed(0)} ms`;
const kb = (n: number) => `${(n / 1024).toFixed(0)} KB`;
const median = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];

installServerEnv();
loadTariffFile(tariffPath());

if (what === "prepare") {
  const files = Number(opt("files", "500")), people = Number(opt("people", "50"));
  const { pool, close } = await testDb();
  try {
    await pool.query("drop schema if exists drizzle cascade");
    await pool.query("drop schema public cascade");
    await pool.query("create schema public");
    const { db } = await connect(loadConfig().DATABASE_URL, "pg", 1);
    await migrate(db, "pg");
    const t = performance.now();
    const st = grow(scenarioState("demo"), files, people);
    await tx(pool, async (q) => {
      const slice = new Slice(q);
      const changes = diff(emptyState(), st, slice);
      await write(q, changes, slice, st);
      await appendEvents(q, { at: new Date().toISOString(), cmd: "import", by: { org: OPERATOR, person: "", via: "system" }, changes });
    });
    const n = (await pool.query<{ n: string }>("select count(*) as n from shipments where broker = $1", [ORG])).rows[0].n;
    console.log(`${n} files and ${Object.values(st.people).filter((p) => p.org === ORG).length} people at ${ORG}, ${Object.keys(st.docs).length} documents, written in ${ms(t)}`);
  } finally { await close(); }
} else if (what === "measure") {
  const { pool, close } = await testDb();
  try {
    const person = (await pool.query<{ id: string }>("select id from people where org = $1 and not \"left\" order by id limit 1", [ORG])).rows[0].id;
    const viewer = { kind: "seat" as const, ws: "broker" as Ws, org: ORG, person };
    const times: number[] = [];
    let st: State | undefined;
    for (let i = 0; i < 7; i++) { const t = performance.now(); st = await projection(pool, viewer); times.push(performance.now() - t); }
    const json = JSON.stringify(st);
    console.log(`state of one of ${ORG}'s people: ${st!.shipments.length} files, ${Object.keys(st!.docs).length} documents, ${st!.notices.length} notices, ${st!.messages.length} messages, ${st!.audit.length} history`);
    console.log(`  ${kb(json.length)} as JSON, ${kb(gzipSync(json).length)} compressed; built in ${median(times).toFixed(0)} ms (median of ${times.length}, slowest ${Math.max(...times).toFixed(0)} ms)`);
    const one = st!.shipments.find((s) => s.broker === ORG && !s.cancelled)!;
    // the person's account, as signing in would have made it
    let user = (await pool.query<{ user_id: string | null }>("select user_id from people where id = $1", [person])).rows[0].user_id;
    if (!user) {
      user = (await pool.query<{ id: string }>("insert into users (email, name, email_verified_at) values ($1, $2, now()) returning id", [`${person.toLowerCase()}@tpartner.load.test`, person])).rows[0].id;
      await pool.query("update people set user_id = $1 where id = $2", [user, person]);
    }
    const caller: Caller = { kind: "seat", userId: user, sessionId: "", ws: "broker", actor: { org: ORG, person } };
    const runs = async (label: string, args: unknown[]) => {
      const xs: number[] = [];
      for (let i = 0; i < 5; i++) { const t = performance.now(); await execute(pool, caller, "sendMessage", args, `scale:${label}:${Date.now()}:${i}`, PUBLIC); xs.push(performance.now() - t); }
      console.log(`  ${label}: ${median(xs).toFixed(0)} ms (median of 5, slowest ${Math.max(...xs).toFixed(0)} ms)`);
    };
    console.log("a command:");
    await runs(`a message on one file to its importer`, [one.importer, { en: "Scale test", ar: "اختبار" }, one.id]);
    const shared = (await pool.query<{ n: string }>("select count(*) as n from shipments where parties @> $1::text[]", [[ORG, one.importer]])).rows[0].n;
    await runs(`a message to that importer, not on a file (${shared} files shared)`, [one.importer, { en: "Scale test", ar: "اختبار" }]);
    const t = performance.now();
    const r = await remindInPages(pool, `scale-${Date.now()}`, PUBLIC);
    console.log(`the day's reminders: ${r.files} files in ${r.pages} pages, ${r.shipments.length} files reminded, in ${ms(t)}`);
  } finally { await close(); }
} else {
  console.log("usage: npm run scale -- prepare [--files N] [--people N] | measure");
}
