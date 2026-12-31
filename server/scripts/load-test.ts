import fs from "node:fs";
import { loadConfig } from "../src/config";
import { connect } from "../src/db/client";
import { createSession } from "../src/auth/sessions";
import { installServerEnv } from "../src/core/env";
import { seatOpens } from "../src/http/caller";

// How much one server holds: every person in a test database gets a session (no sign-in at Keycloak: the server under
// test runs without it), then that many people work at once, each reading their state and marking what they read, as
// the screens do, and the throughput and response times are measured. For a test database only: refused in
// production and on a database not named for testing.
//
//   npm run load -- prepare [--org ID]         sessions for everyone (or one company's people), into .load-sessions.json
//   npm run load -- run --base URL --c 50 --s 30   50 people at once for 30 seconds
//   (--changed: each state read is a change's one file and what the person's lists gained since a read, as screens
//   fetch after a change, not the whole state; --lists: a change of no file, its lists alone)
//   npm run load -- run --rate 10 --s 300 --changed   10 requests a second, each started on time whatever the others do
//   npm run load -- run --burst 100 --times 5 --changed   100 requests at once, five times, two seconds apart
//   (--p95 300: fails when the slowest twentieth of any kind of request takes longer than 300 ms: research/23 §12.5)

const [what, ...rest] = process.argv.slice(2);
const opt = (k: string, d: string) => { const i = rest.indexOf(`--${k}`); return i >= 0 ? rest[i + 1] : d; };
const FILE = ".load-sessions.json";
type Seat = { token: string; person: string; org: string; ws: string };

if (what === "prepare") {
  const config = loadConfig();
  if (config.NODE_ENV === "production") throw new Error("the load test is refused in production");
  const { pool, close } = await connect(config.DATABASE_URL, config.DB_DRIVER, 2);
  try {
    const db = (await pool.query<{ d: string }>("select current_database() as d")).rows[0].d;
    if (!/load|test/.test(db)) throw new Error(`refusing to give sessions out on "${db}": a load test runs on a database named for it`);
    const people = (await pool.query<{ id: string; org: string; kind: string; email: string; name: string; user_id: string | null }>(
      `select p.id, p.org, o.kind, p.data->>'email' as email, p.data->'name'->>'en' as name, p.user_id from people p join orgs o on o.id = p.org
        where not p."left" and coalesce(p.data->>'email', '') <> '' and o.kind not in ('bank', 'carrier') and (o.kind <> 'trading' or o.data->>'profile' = 'importer')
          and ($1::text is null or p.org = $1)`, [opt("org", "") || null])).rows;
    // only those whose seat opens: a body's staff while agencies are set aside get "seat_gone", not load (audit 29.12, BS-13)
    installServerEnv();
    people.splice(0, people.length, ...people.filter((p) => seatOpens({ kind: p.kind as never })));
    const seats: Seat[] = [];
    for (const p of people) {
      let user = p.user_id;
      if (!user) {
        user = (await pool.query<{ id: string }>("insert into users (email, name, email_verified_at) values ($1, $2, now()) returning id", [p.email, p.name])).rows[0].id;
        await pool.query("update people set user_id = $1 where id = $2", [user, p.id]);
      }
      const s = await createSession(pool, user, { mfaDone: true, person: p.id });
      seats.push({ token: s.token, person: p.id, org: p.org, ws: p.kind === "trading" ? "trade" : p.kind === "operator" ? "admin" : p.kind });
    }
    fs.writeFileSync(FILE, JSON.stringify(seats));
    console.log(`${seats.length} sessions in ${FILE}`);
  } finally { await close(); }
} else if (what === "run") {
  const base = opt("base", "http://localhost:8095"), c = Number(opt("c", "20")), secs = Number(opt("s", "20")), changed = rest.includes("--changed"), lists = rest.includes("--lists");
  const rate = Number(opt("rate", "0")), burst = Number(opt("burst", "0")), rounds = Number(opt("times", "1")), limit = Number(opt("p95", "0"));
  const seats = JSON.parse(fs.readFileSync(FILE, "utf8")) as Seat[];
  const csrf = new Map<string, string>();
  const times: Record<string, number[]> = { state: [], me: [], write: [] };
  let errors = 0, done = 0;
  const end = Date.now() + secs * 1000;
  const call = async (kind: string, s: Seat, method: string, path: string, body?: unknown) => {
    const t = performance.now();
    const r = await fetch(`${base}${path}`, { method, headers: { cookie: `sila_session=${s.token}`, ...(body ? { "content-type": "application/json", "x-sila-csrf": csrf.get(s.token) ?? "" } : {}) }, body: body ? JSON.stringify(body) : undefined });
    const text = await r.text();
    times[kind].push(performance.now() - t); done++;
    if (!r.ok) { errors++; if (errors < 4) console.error(kind, r.status, text.slice(0, 160)); }
    return text;
  };
  // one request as a screen makes them: its state most of the time, now and then who it is, and marking notices read
  let n = 0;
  const one = async (s: Seat) => {
    const roll = Math.random(), k = n++;
    if (roll < 0.75) await call("state", s, "GET", stateUrl);
    else if (roll < 0.9) await call("me", s, "GET", "/api/auth/me");
    else await call("write", s, "POST", "/api/commands/markRead", { args: [s.ws], key: `load-${k}-${Date.now()}` });
  };
  // each person: one request after another
  const person = async (i: number) => {
    while (Date.now() < end) {
      const s = seats[(i + done) % seats.length];
      if (!csrf.has(s.token)) csrf.set(s.token, (JSON.parse(await call("me", s, "GET", "/api/auth/me")) as { csrf: string }).csrf);
      await one(s);
    }
  };
  // a file every seat reads, for the change's one file, and the moment the lists' changes are asked from
  const first = seats[0];
  const read = changed || lists ? JSON.parse(await (await fetch(`${base}/api/state`, { headers: { cookie: `sila_session=${first.token}` } })).text()) as { state: { shipments: { id: string }[] }; cursor: string } : undefined;
  const stateUrl = read ? `/api/state?only=${changed ? read.state.shipments[0]?.id ?? "" : ""}&since=${read.cursor}` : "/api/state";
  // (who each person is and their form token, before anything is timed)
  if (rate || burst) {
    for (const s of seats) csrf.set(s.token, (JSON.parse(await call("me", s, "GET", "/api/auth/me")) as { csrf: string }).csrf);
    for (const k of Object.keys(times)) times[k] = [];
    done = 0;
  }
  const t0 = Date.now();
  if (rate) {
    // started on time, each, whether the ones before have answered or not
    const flying: Promise<void>[] = [];
    for (let i = 0; Date.now() - t0 < secs * 1000; i++) {
      flying.push(one(seats[i % seats.length]).catch(() => { errors++; }));
      const next = t0 + ((i + 1) * 1000) / rate;
      if (next > Date.now()) await new Promise((r) => setTimeout(r, next - Date.now()));
    }
    await Promise.all(flying);
  } else if (burst) {
    for (let b = 0; b < rounds; b++) {
      await Promise.all(Array.from({ length: burst }, (_, i) => one(seats[(b * burst + i) % seats.length]).catch(() => { errors++; })));
      if (b < rounds - 1) await new Promise((r) => setTimeout(r, 2000));
    }
  } else await Promise.all(Array.from({ length: c }, (_, i) => person(i)));
  const took = (Date.now() - t0) / 1000;
  const pct = (xs: number[], p: number) => { const ys = [...xs].sort((a, b) => a - b); return ys.length ? ys[Math.min(ys.length - 1, Math.floor((p / 100) * ys.length))] : 0; };
  const how = rate ? `${rate} a second for ${secs} s` : burst ? `${rounds} burst${rounds === 1 ? "" : "s"} of ${burst} at once` : `${c} at once for ${took.toFixed(0)} s`;
  console.log(`${how}: ${done} requests, ${(done / took).toFixed(1)}/s, ${errors} errors`);
  for (const [k, xs] of Object.entries(times)) if (xs.length) console.log(`  ${k.padEnd(6)} ${String(xs.length).padStart(6)}  p50 ${pct(xs, 50).toFixed(0)} ms  p95 ${pct(xs, 95).toFixed(0)} ms  p99 ${pct(xs, 99).toFixed(0)} ms`);
  const over = Object.entries(times).filter(([, xs]) => xs.length && limit && pct(xs, 95) > limit).map(([k]) => k);
  if (errors || over.length) { console.log(`not met: ${[errors ? `${errors} errors` : "", ...over.map((k) => `${k} p95 over ${limit} ms`)].filter(Boolean).join("; ")}`); process.exitCode = 1; }
  else if (limit) console.log(`met: every kind's p95 under ${limit} ms, no errors`);
} else {
  console.log("usage: npm run load -- prepare | run [--base URL] [--c N] [--s SECONDS]");
}
