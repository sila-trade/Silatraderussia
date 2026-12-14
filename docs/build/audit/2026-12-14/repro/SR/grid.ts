// Every seat by every command (the second audit, section 6 "Every seat", 14 December 2026). Not part of any suite.
//
// For each of SEATS.csv's 46 seats on SR's stand (sila_stand_sr, port 8108, restored from seats.dump before a seat when
// the seat before it changed anything), signed in as that seat (Keycloak's own form), or on its request link, or as
// nobody:
//   1. the seat's own state (GET /api/state with its file), as its screen reads it;
//   2. for each command of the server's catalogue (GET /api/commands), arguments made from the command's parameter
//      names on the seat's file (its checklist rows, documents, people), then
//        - `rule`: the policy.ts functions the command's body reads (the rule its button reads too),
//        - `on_screen`: the command run on the seat's own state as the browser's store runs it before sending
//          (allowed: the button's rule says yes; refused:<code>: it says no, with the rule's code),
//        - `server`: the server's answer to the same command and arguments (a signed act is signed first: Keycloak's
//          sign-in again for a seat, the typed name on a link);
//      and whether the two agree;
//   3. reads by id: another company's file in /api/state, its filing package, its chain record, an upload of another
//      company's.
// Writes docs/build/audit/2026-12-14/seat-commands.csv. Run from server/ (its tsconfig resolves @core):
//   cd server && npx tsx ../docs/build/audit/2026-12-14/repro/SR/grid.ts [S-01 S-02 ...]
import fs from "node:fs";
import path from "node:path";
import { spawn, execFileSync, type ChildProcess } from "node:child_process";
import { randomUUID } from "node:crypto";
import { installServerEnv, loadTariffFile, tariffPath } from "../../../../../../server/src/core/env";
import * as A from "../../../../../../web/src/lib/sila/actions";
import * as P from "../../../../../../web/src/lib/sila/policy";
import { setEnv } from "../../../../../../web/src/lib/sila/env";
import { signIn, session, nobody, asLink, jar, BASE, testHeaders } from "./lib.mjs";

const HERE = path.dirname(new URL(import.meta.url).pathname);
const OUT = path.resolve(HERE, "../../seat-commands.csv");
const SCRATCH = process.env.SR_SCRATCH!;
const DUMP = path.join(SCRATCH, "seats.dump");
const made = JSON.parse(fs.readFileSync(path.join(HERE, "seats-made.json"), "utf8"));
const linkOf = (seat: string) => { const u = made[seat]?.url; return u ? new URL(u).searchParams.get("t") : null; };

type Seat = { left?: boolean; id: string; how: "seat" | "link" | "nobody" | "none"; email?: string; person?: string; link?: string | null; file?: string; other?: string; why?: string };
const SEATS: Seat[] = [
  { id: "S-01", how: "seat", email: "e.sokolova@gorizont-trade.ru", file: "SF-26-0412", other: "SF-26-0353" },
  { id: "S-02", how: "seat", email: "d.volkov@gorizont-trade.ru", file: "SF-26-0412", other: "SF-26-0353" },
  { id: "S-03", how: "seat", email: "chen.wei@everbright-light.cn", file: "SF-26-0412", other: "SF-26-0353" },
  { id: "S-04", how: "none", why: "the demo holds no supplier's agent on a file, and no command on the stand named one" },
  { id: "S-05", how: "seat", email: "i.smirnov@sevput-logistics.ru", file: "SF-26-0398", other: "SF-26-0353" },
  { id: "S-06", how: "none", why: "the demo holds no forwarder's agent on a file" },
  { id: "S-07", how: "seat", email: "ebl@pearleurasia.ae", file: "SF-26-0377", other: "SF-26-0353" },
  { id: "S-08", how: "seat", email: "do@nevsky-agency.ru", file: "SF-26-0412", other: "SF-26-0353" },
  { id: "S-09", how: "link", link: linkOf("S-09"), file: "SF-26-0409", other: "SF-26-0353" },
  { id: "S-10", how: "link", link: linkOf("S-10"), file: "SF-26-0421", other: "SF-26-0353" },
  { id: "S-11", how: "link", link: linkOf("S-11"), file: "SF-26-0389", other: "SF-26-0353" },
  { id: "S-12", how: "none", why: "a carriage handed on (setCarriage handover) names no second carrier as a party the stand could sign in as" },
  { id: "S-13", how: "seat", email: "s.romanova@sevkapbank.ru", file: "SF-26-0415", other: "SF-26-0353" },
  { id: "S-14", how: "none", why: "the stand has one bank on Sila (Severny Kapital), already the issuing bank on the only credit" },
  { id: "S-15", how: "none", why: "the remitting bank of the one collection is not named on the stand" },
  { id: "S-16", how: "seat", email: "s.romanova@sevkapbank.ru", file: "SF-26-0405", other: "SF-26-0353" },
  { id: "S-17", how: "none", why: "nameBank refuses a bank on open account or prepayment (only_importer: «on a file paid through the banks»)" },
  { id: "S-18", how: "none", why: "no file on the stand has goods consigned to a bank (bankHold)" },
  { id: "S-19", how: "none", why: "one bank cannot be named in two roles with a single bank org on the stand" },
  { id: "S-20", how: "seat", email: "a.orlov@tampartner.ru", file: "SF-26-0412", other: "SF-26-0353" },
  { id: "S-21", how: "seat", email: "n.popov@tampartner.ru", file: "SF-26-0412", other: "SF-26-0353" },
  { id: "S-22", how: "seat", email: "v.belov@deklarant-servis.ru", file: "SF-26-0415", other: "SF-26-0412" },
  { id: "S-23", how: "seat", email: "sr.checking@example.com", file: "SF-26-0412", other: "SF-26-0353" },
  { id: "S-24", left: true, how: "seat", email: "sr.leftsig@example.com", file: "SF-26-0412", other: "SF-26-0353" },
  { id: "S-25", how: "seat", email: "a.vasiliev@customs.gov.ru", file: "SF-26-0412", other: "SF-26-0405" },
  { id: "S-26", how: "seat", email: "m.petrov@customs.gov.ru", file: "SF-26-0412", other: "SF-26-0405" },
  { id: "S-27", how: "seat", email: "sr.lvovsky.officer2@example.com", file: "SF-26-0389", other: "SF-26-0412" },
  { id: "S-28", how: "seat", email: "sr.lvovsky.head@example.com", file: "SF-26-0389", other: "SF-26-0412" },
  { id: "S-29", how: "seat", email: "sr.lars.officer2@example.com", file: "SF-26-0389", other: "SF-26-0412" },
  { id: "S-30", how: "seat", email: "sr.lars.head@example.com", file: "SF-26-0389", other: "SF-26-0412" },
  { id: "S-31", how: "seat", email: "p.kuznetsov@rsn.example", file: "SF-26-0389", other: "SF-26-0412" },
  { id: "S-32", how: "seat", email: "n.belova@rsn.example", file: "SF-26-0389", other: "SF-26-0412" },
  { id: "S-33", how: "seat", email: "i.lebedev@rpn.example", file: "SF-26-0353", other: "SF-26-0412" },
  { id: "S-34", how: "seat", email: "o.smirnova@rpn.example", file: "SF-26-0353", other: "SF-26-0412" },
  { id: "S-35", how: "none", why: "the stand holds companies for Rosselkhoznadzor and Rospotrebnadzor only" },
  { id: "S-36", how: "none", why: "the stand holds companies for Rosselkhoznadzor and Rospotrebnadzor only" },
  { id: "S-37", how: "seat", email: "i.tarasov@sila.ru", file: "SF-26-0412", other: "SF-26-0353" },
  { id: "S-38", how: "seat", email: "a.grigorieva@sila.ru", file: "SF-26-0412", other: "SF-26-0353" },
  { id: "S-39", how: "link", link: linkOf("S-39"), file: "SF-26-0412", other: "SF-26-0353" },
  { id: "S-40", how: "none", why: "no bank outside Sila is asked on a bank set on the stand" },
  { id: "S-41", how: "link", link: linkOf("S-41"), file: "SF-26-0405", other: "SF-26-0353" },
  { id: "S-42", how: "nobody", file: "SF-26-0412", other: "SF-26-0353", why: "an invitation's holder has no session: the API is as nobody's" },
  { id: "S-43", how: "nobody", file: "SF-26-0412", other: "SF-26-0353" },
  { id: "S-44", how: "nobody", file: "SF-26-0412", other: "SF-26-0353" },
  { id: "S-45", left: true, how: "seat", email: "sr.leaver@example.com", file: "SF-26-0412", other: "SF-26-0353" },
  { id: "S-46", how: "nobody", file: "SF-26-0412", other: "SF-26-0353", why: "an invitation not yet taken has no session" },
];

// ---------------------------------------------------------------- the server, restored when a seat changed something
let server: ChildProcess | null = null;
const env = { ...process.env };
async function up() {
  server = spawn("npx", ["tsx", "src/main.ts"], { cwd: path.resolve(HERE, "../../../../../../server"), env, stdio: ["ignore", fs.openSync(path.join(SCRATCH, "grid-server.log"), "a"), fs.openSync(path.join(SCRATCH, "grid-server.log"), "a")], detached: true });
  for (let i = 0; i < 120; i++) { try { if ((await fetch(`${BASE}/api/health`)).ok) return; } catch { /* starting */ } await new Promise((r) => setTimeout(r, 1000)); }
  throw new Error("the stand did not start");
}
async function down() {
  if (!server) return;
  try { process.kill(-server.pid!, "SIGTERM"); } catch { /* gone */ }
  for (let i = 0; i < 30; i++) { try { await fetch(`${BASE}/api/health`); } catch { break; } await new Promise((r) => setTimeout(r, 500)); }
  server = null;
}
function restore() {
  const pg = { ...process.env, PGPASSWORD: "sila" };
  execFileSync("psql", ["-h", "127.0.0.1", "-U", "sila", "-d", "postgres", "-qc", "drop database if exists sila_stand_sr with (force)"], { env: pg });
  execFileSync("psql", ["-h", "127.0.0.1", "-U", "sila", "-d", "postgres", "-qc", "create database sila_stand_sr owner sila"], { env: pg });
  execFileSync("pg_restore", ["-h", "127.0.0.1", "-U", "sila", "-d", "sila_stand_sr", "--no-owner", DUMP], { env: pg });
}

// ---------------------------------------------------------------- a seat's sign-in, put back where an earlier seat deleted it
// (the database is restored before each seat, Keycloak is not: an earlier seat's closeAccount, closeCompany or removeMember
// deletes the sign-in of the person it names; it is made again with the same address and password, and the restored
// database's account pointed at it)
async function kcToken() {
  const r = await fetch(`${process.env.KEYCLOAK_URL}/realms/${process.env.KEYCLOAK_REALM}/protocol/openid-connect/token`, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "client_credentials", client_id: process.env.KEYCLOAK_ADMIN_CLIENT_ID ?? "sila-server", client_secret: process.env.KEYCLOAK_ADMIN_CLIENT_SECRET ?? "" }) });
  return ((await r.json()) as { access_token: string }).access_token;
}
async function ensureSignIn(email: string): Promise<string> {
  const t = await kcToken(), base = `${process.env.KEYCLOAK_URL}/admin/realms/${process.env.KEYCLOAK_REALM}/users`, h = { authorization: `Bearer ${t}`, "content-type": "application/json" };
  const found = (await (await fetch(`${base}?email=${encodeURIComponent(email)}&exact=true`, { headers: h })).json()) as { id: string }[];
  let id = found[0]?.id, note = "";
  if (!id) {
    const r = await fetch(base, { method: "POST", headers: h, body: JSON.stringify({ username: email, email, emailVerified: true, enabled: true, credentials: [{ type: "password", value: process.env.FIXTURE_PASSWORD, temporary: false }] }) });
    if (r.status !== 201) return `sign-in not made again: ${r.status}`;
    id = r.headers.get("location")!.split("/").pop()!; note = "sign-in made again (an earlier seat deleted it)";
  }
  execFileSync("psql", ["-h", "127.0.0.1", "-U", "sila", "-d", "sila_stand_sr", "-qc", `update users set kc_id = '${id}' where lower(email) = lower('${email.replace(/'/g, "")}') and kc_id is distinct from '${id}'`], { env: { ...process.env, PGPASSWORD: "sila" } });
  return note;
}

// ---------------------------------------------------------------- the rules, as the browser runs them
installServerEnv();
loadTariffFile(tariffPath(process.env.TARIFF_FILE));
setEnv({ partial: true, sandbox: true, ebl: true });
const POLICY = new Set(Object.keys(P).filter((k) => typeof (P as Record<string, unknown>)[k] === "function"));
const fnOf = (name: string) => (A as unknown as Record<string, (...x: unknown[]) => unknown>)[name];
const srcOf = (name: string) => fnOf(name)?.toString() ?? "";
const paramsOf = (name: string): string[] => {
  const s = srcOf(name); const open = s.indexOf("("); let depth = 0, cur = "", out: string[] = [];
  for (let i = open + 1; i < s.length; i++) {
    const c = s[i];
    if ("([{".includes(c)) depth++;
    if (")]}".includes(c)) { if (depth === 0) { out.push(cur); break; } depth--; }
    if (c === "," && depth === 0) { out.push(cur); cur = ""; continue; }
    cur += c;
  }
  return out.map((x) => x.trim().split(/[=\s]/)[0]).filter(Boolean).slice(2);
};
const rulesOf = (name: string) => [...new Set((srcOf(name).match(/\b[A-Za-z_$][\w$]*\b/g) ?? []).filter((w) => POLICY.has(w)))];
// what reads each rule outside actions.ts and policy.ts (the screens, their page models): the button reads the same rule
const WEB = path.resolve(HERE, "../../../../../../web/src");
const webFiles: string[] = [];
(function walk(d: string) { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) walk(p); else if (/\.(ts|tsx)$/.test(f.name) && !/lib\/sila\/(actions|policy)\.ts$/.test(p)) webFiles.push(p); } })(WEB);
const webText = webFiles.map((f) => [f, fs.readFileSync(f, "utf8")] as const);
const readers = new Map<string, number>();
const screensReading = (rule: string) => { if (!readers.has(rule)) readers.set(rule, webText.filter(([, t]) => new RegExp(`\\b${rule}\\b`).test(t)).length); return readers.get(rule)!; };
// commands whose name the screens send (store.ts and the pages call them by name)
const sentBy = (cmd: string) => webText.filter(([f, t]) => !f.includes("/lib/sila/") && new RegExp(`["'\`.]${cmd}\\b|\\b${cmd}\\(`).test(t)).length;

// ---------------------------------------------------------------- arguments from the command's own parameter names
type St = A.State & Record<string, unknown>;
function argsFor(name: string, schema: any, st: St | null, me: { org: string; person: string }, file?: string): unknown[] {
  const names = paramsOf(name);
  const items: any[] = schema?.prefixItems ?? [];
  const need = Math.max(schema?.minItems ?? 0, Math.min(items.length, names.length));
  const s = st?.shipments?.find((x: any) => x.id === file) as any;
  const rows: any[] = s?.checklist ?? [];
  const mine = rows.find((r) => r.owner === me.org) ?? rows[0];
  const docId = rows.map((r) => r.doc ?? r.docs?.[0]).find(Boolean) ?? "D-none";
  const other = Object.values(st?.people ?? {}).find((p: any) => p.org === me.org && p.id !== me.person) as any;
  const byName = (n: string, sc: any): unknown => {
    const l = n.toLowerCase();
    if (/^(shipid|fileid|ship|file|shipment|id|sid)$/.test(l) && file) return file;
    if (/(item|key|row)/.test(l) && mine) return mine.key;
    if (/doc/.test(l)) return docId;
    if (/person/.test(l)) return other?.id ?? me.person;
    if (/^org$|company|^to$/.test(l)) return me.org;
    if (/request/.test(l)) return (st?.requests as any[] | undefined)?.find((r) => r.shipment === file)?.id ?? "R-none";
    if (/bank/.test(l)) return "severny";
    return undefined;
  };
  const gen = (sc: any, n: string, depth = 0): unknown => {
    if (!sc || depth > 6) return null;
    const named = byName(n, sc);
    const types = sc.anyOf ?? sc.oneOf;
    if (types) { if (named !== undefined && types.some((t: any) => t.type === typeof named)) return named; const t = types.find((x: any) => x.type !== "null") ?? types[0]; return gen(t, n, depth + 1); }
    if (sc.const !== undefined) return sc.const;
    if (sc.enum) return sc.enum[0];
    switch (sc.type) {
      case "string": {
        if (typeof named === "string") return named;
        if (sc.format === "email" || /mail/i.test(n)) return "sr.grid@example.com";
        if (sc.pattern === "^[0-9a-f]{64}$") return "0".repeat(64);
        if (/date|on$|day|until|from|at$/i.test(n)) return "2026-12-14";
        const v = "SR audit"; return sc.maxLength && sc.maxLength < v.length ? v.slice(0, sc.maxLength) : v;
      }
      case "number": case "integer": return sc.minimum ?? 1;
      case "boolean": return true;
      case "null": return null;
      case "array": return Array.from({ length: Math.max(1, sc.minItems ?? 0) }, () => gen(sc.items ?? sc.prefixItems?.[0], n, depth + 1));
      case "object": {
        const o: Record<string, unknown> = {};
        for (const k of sc.required ?? []) o[k] = gen(sc.properties?.[k], k, depth + 1);
        return o;
      }
      default: return named ?? null;
    }
  };
  const out: unknown[] = [];
  for (let i = 0; i < need; i++) out.push(gen(items[i], names[i] ?? `a${i}`));
  return out;
}

function onScreen(name: string, st: St | null, me: { org: string; person: string } | null, args: unknown[]) {
  if (!st || !me) return "no_state";
  try { (A.COMMANDS as any)[name](structuredClone(st), me, ...args); return "allowed"; }
  catch (e: any) {
    if (e?.code && e?.reason) return `refused:${e.code}`;
    if (e instanceof A.Missing) return "missing";
    return `error:${String(e?.message ?? e).slice(0, 60).replace(/[\n,]/g, " ")}`;
  }
}

// ---------------------------------------------------------------- signing a signed act as Keycloak's re-sign-in, or a name on a link
async function signFor(s: any, seat: Seat, name: string, args: unknown[]): Promise<string | { refused: string }> {
  const b = await s.post("/api/sign/begin", { title: `SR grid ${name}`, fields: [], act: { name, args } });
  if (b.status !== 200) return { refused: `sign_begin_${b.status}:${b.body?.error ?? ""}` };
  const { id, methods, idp } = b.body;
  if (methods.includes("idp") && idp) {
    const j = s.jar;
    let r = await fetch(BASE + idp, { redirect: "manual", headers: { cookie: j.header(BASE) } }); j.take(BASE, r);
    let loc = r.headers.get("location")!;
    r = await fetch(loc, { redirect: "manual", headers: { cookie: j.header(loc) } }); j.take(loc, r);
    const html = await r.text();
    const action = /<form[^>]*id="kc-form-login"[^>]*action="([^"]+)"/.exec(html)?.[1]?.replace(/&amp;/g, "&");
    if (!action) return { refused: "sign_no_form" };
    r = await fetch(action, { method: "POST", redirect: "manual", headers: { cookie: j.header(action), "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ username: seat.email!, password: process.env.FIXTURE_PASSWORD!, credentialId: "" }) });
    j.take(action, r); loc = r.headers.get("location")!;
    if (loc?.startsWith(BASE)) { r = await fetch(loc, { redirect: "manual", headers: { cookie: j.header(BASE) } }); j.take(BASE, r); }
  }
  const proof = methods.includes("idp") ? { method: "idp" } : methods.includes("name") ? { method: "name", name: "SR Audit" } : null;
  if (!proof) return { refused: "sign_code_needed" };
  const f = await s.post("/api/sign/finish", { id, proof });
  if (f.status !== 200) return { refused: `sign_finish_${f.status}:${f.body?.error ?? ""}` };
  return id;
}

// ---------------------------------------------------------------- the grid
const ORDER_LAST = /^(cancel|delete|close|remove|end|decline|clear|suspend|takeBack|withdraw|deleteAccountOf|closeAccount|closeCompany|removeOrg|removeMember|removePersonAt)/;
const csvq = (v: unknown) => { const t = String(v ?? ""); return /[",\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; };

async function main() {
  const want = process.argv.slice(2);
  const header = ["seat", "how", "command", "rule_policy_ts", "screens_reading_rule", "screens_sending_command", "args", "on_screen", "button", "server_status", "server_answer", "agree", "note"];
  const rows: string[][] = [];
  let dirty = true;
  const catalogue = JSON.parse(fs.readFileSync(path.join(SCRATCH, "commands.json"), "utf8")).commands as { name: string; link: boolean; desks: string[] | null; signed: boolean; args: any }[];
  const ordered = [...catalogue].sort((x, y) => Number(ORDER_LAST.test(x.name)) - Number(ORDER_LAST.test(y.name)));
  for (const seat of SEATS) {
    if (want.length && !want.includes(seat.id)) continue;
    if (seat.how === "none") { rows.push([seat.id, "not on stand", "*", "", "", "", "", "", "", "", "", "n/a", seat.why ?? ""]); continue; }
    if (dirty) { await down(); restore(); await up(); dirty = false; }
    let s: any, me: { org: string; person: string } | null = null, st: St | null = null, signInNote = "";
    try {
      if (seat.how === "seat") { if (!seat.left) signInNote = await ensureSignIn(seat.email!); s = await signIn(seat.email!); }
      else if (seat.how === "link") s = asLink(seat.link!);
      else s = nobody();
    } catch (e: any) { signInNote = `${signInNote ? signInNote + "; " : ""}sign-in: ${e.message}`; s = nobody(); }
    const r0 = await s.get(`/api/state?files=${seat.file}`);
    if (r0.status === 200) { st = r0.body.state; me = r0.body.me; }
    rows.push([seat.id, seat.how, "read:state", "", "", "", "", "", "", String(r0.status), r0.status === 200 ? `files=${(st?.shipments ?? []).map((x: any) => x.id).join(" ")}` : `${r0.body?.error ?? ""}`, "", signInNote]);
    // reads by id: another company's file
    const r1 = await s.get(`/api/state?files=${seat.other}`);
    const sawOther = r1.status === 200 && (r1.body.state?.shipments ?? []).some((x: any) => x.id === seat.other);
    rows.push([seat.id, seat.how, `read:state?files=${seat.other}`, "", "", "", "", "", "", String(r1.status), r1.status === 200 ? (sawOther ? `served ${seat.other}` : `not served`) : `${r1.body?.error ?? ""}`, "", ""]);
    for (const [label, p] of [["read:package", `/api/files/${seat.other}/package`], ["read:package-own", `/api/files/${seat.file}/package`], ["read:chain", `/api/chain/file/${seat.other}`], ["read:ledger-check", `/api/ledger/check`], ["read:admin-mail", `/api/admin/mail/recent`], ["read:admin-billing", `/api/admin/billing`], ["read:ops", `/api/ops`], ["read:screening", `/api/screening`], ["read:regulation", `/api/regulation`], ["read:preview-desks", `/api/preview/desks`], ["read:lookup", `/api/lookup?q=${seat.other}`]] as const) {
      const r = await s.get(p);
      rows.push([seat.id, seat.how, label, "", "", "", "", "", "", String(r.status), typeof r.body === "object" ? (r.body?.error ?? (label === "read:lookup" ? JSON.stringify(r.body).slice(0, 80) : "ok")) : String(r.body).slice(0, 40), "", p]);
    }
    for (const c of ordered) {
      const rule = rulesOf(c.name);
      const args = argsFor(c.name, c.args, st, me ?? { org: "", person: "" }, seat.file);
      const scr = onScreen(c.name, st, me, args);
      let sig: string | { refused: string } | undefined;
      if (c.signed && scr === "allowed" && seat.how !== "nobody") sig = await signFor(s, seat, c.name, args);
      const key = `sr-grid-${randomUUID()}`;
      if (seat.how === "link") await new Promise((r) => setTimeout(r, 550));
      const r = await s.post(`/api/commands/${c.name}`, { args, key, ...(typeof sig === "string" ? { signature: sig } : {}) });
      const answer = r.status === 200 ? (r.body.changed ? "changed" : "unchanged") : `${r.body?.error ?? ""}${r.body?.refused ? `:${r.body.refused}` : ""}`;
      if (r.status === 200 && r.body.changed) {
        dirty = true;
        // the screen reads the file again after a change: the next command's rule is run on the state as it is now
        const again = await s.get(`/api/state?files=${seat.file}`);
        if (again.status === 200) { st = again.body.state; me = again.body.me; }
      }
      const serverAllows = r.status === 200;
      const screenAllows = scr === "allowed";
      let agree: string;
      if (seat.how === "nobody") agree = r.status === 401 ? "yes" : "NO";
      else if (screenAllows === serverAllows) agree = "yes";
      else if (!screenAllows && !serverAllows) agree = "yes";
      else if (screenAllows && (r.status === 428 || r.status === 422 || r.status === 404 || r.status === 409 && !/not_|only|no_seat|admin|sila|own/.test(answer))) agree = "yes (refused on its arguments)";
      else if (screenAllows && r.status === 403 && answer.startsWith("not_for_this_workspace")) agree = "desk";
      else agree = "NO";
      rows.push([seat.id, seat.how, c.name, rule.join(" "), String(rule.reduce((n, x) => n + screensReading(x), 0)), String(sentBy(c.name)), JSON.stringify(args).slice(0, 160), scr, screenAllows ? "shows" : "hidden", String(r.status), answer + (typeof sig === "object" ? ` (${sig.refused})` : ""), agree, c.signed ? "signed act" : ""]);
    }
    console.log(seat.id, "done", rows.filter((x) => x[0] === seat.id && x[11] === "NO").length, "disagreements");
    fs.writeFileSync(OUT, [header, ...rows].map((r) => r.map(csvq).join(",")).join("\n") + "\n");
  }
  await down();
}
main().catch(async (e) => { console.error(e); await down(); process.exit(1); });
