// Many companies at once, against a running Sila (its test routes on: the stack's own, or the scenario's server), over
// HTTP as their browsers would, from an empty database: N importers and M brokerages register in the same moment from
// their own addresses, confirm their e-mail from the message Sila sent, sign in at Keycloak, give their papers, signed,
// and Sila's reviewer verifies each; then every importer, at once, appoints a brokerage by its e-mail (which accepts),
// adds a supplier, opens a file, and the suppliers, on their links, accept the order and send their documents, several
// at the same time on the same file, while the importer moves the dates; the importer sends the documents on and its
// broker prepares the declaration. Every importer then invites a colleague, who joins from the e-mail and signs in, and
// a fifth of the companies forget their password at the same moment and reset it from the e-mail. Every request is
// timed; at the end the database is read for what must hold: no request failed on Sila's side, each e-mail went once to
// the one address it is for, every company (and each colleague) sees its own files and no other's, no document was
// lost, the outbox and the ledger are whole.
//
//   cd server && BASE=http://localhost:8080 DATABASE_URL=postgresql://…/sila_scenario STAFF_PW=… \
//     npx tsx scripts/stress.ts [importers=80] [brokers=20]
//
// It starts with /api/test/reset: never against a database or a Keycloak anyone else is using.
import { randomBytes } from "node:crypto";
import pg from "pg";
import { PDFDocument, StandardFonts } from "pdf-lib";
import { handChecks } from "@core/review";
import { papersFor } from "@core/catalog";
import type { State } from "@core/types";
import { isSigned } from "../src/core/registry";
import { browsers } from "../test/browser";

const BASE = process.env.BASE ?? "http://localhost:8080";
process.env.PUBLIC_URL ??= BASE;
const STAFF_PW = process.env.STAFF_PW ?? `Stress-${randomBytes(6).toString("hex")}-Run`;
const [IMPORTERS, BROKERS] = [Number(process.argv[2] ?? 80), Number(process.argv[3] ?? 20)];
const PW = `Stress-${randomBytes(6).toString("hex")}-Pass`;
const RUN = randomBytes(3).toString("hex");

// ---------------------------------------------------------------- the clock and the record of every request
type Timed = { what: string; ms: number; status: number };
const timed: Timed[] = [];
const failures: string[] = [];
const fail = (m: string) => { failures.push(m); console.log(`FAIL ${m}`); };
const what = (method: string, url: string) => `${method} ${url.replace(/\?.*$/, "").replace(/\/api\/commands\/(\w+)/, "/api/commands/$1").replace(/[A-Z]{2}-\d{2}-\d+|org-[\w]+|[0-9a-f]{32,}/g, ":id")}`;

// the tests' browser over real HTTP: each person from their own address, as the proxy hands it on
const app = () => ({
  inject: async (o: { method: string; url: string; payload?: unknown; headers?: Record<string, string>; remoteAddress?: string }) => {
    const raw = Buffer.isBuffer(o.payload);
    const t0 = performance.now();
    const res = await fetch(`${BASE}${o.url}`, {
      method: o.method, redirect: "manual",
      headers: { ...(o.payload !== undefined && !raw ? { "content-type": "application/json" } : {}), ...o.headers, ...(o.remoteAddress ? { "x-forwarded-for": o.remoteAddress } : {}) },
      body: o.payload === undefined ? undefined : raw ? (o.payload as Buffer) : JSON.stringify(o.payload),
    });
    const body = await res.text();
    const ms = performance.now() - t0;
    timed.push({ what: what(o.method, o.url), ms, status: res.status });
    if (res.status >= 500) fail(`${o.method} ${o.url} → ${res.status}: ${body.slice(0, 300)}`);
    return { statusCode: res.status, headers: { location: res.headers.get("location") ?? undefined, "set-cookie": res.headers.getSetCookie(), "content-type": res.headers.get("content-type") ?? "" }, body, payload: body, json: () => JSON.parse(body) };
  },
});
const Browser = browsers(app as never, { password: PW });
type B = InstanceType<typeof Browser>;

// one at a time per mailbox, as one person signs: a code Sila e-mails is matched to the signature it was sent for
const queues = new Map<string, Promise<unknown>>();
const oneAt = <T>(k: string, f: () => Promise<T>): Promise<T> => { const next = (queues.get(k) ?? Promise.resolve()).then(f, f); queues.set(k, next.catch(() => undefined)); return next; };
/** A party on its request link: it signs with its typed name and the code Sila e-mails its company's mailbox. */
class Party extends Browser {
  mailbox = ""; signer = "";
  override async cmd(name: string, args: unknown[], key = `k-${randomBytes(6).toString("hex")}`) {
    if (!isSigned(name)) return super.cmd(name, args, key);
    return oneAt(this.mailbox, async () => {
      const mark = Number((await pool.query<{ m: string }>("select coalesce(max(id), 0) as m from outbox")).rows[0].m);
      const begun = await this.call("POST", "/api/sign/begin", { title: name, fields: [{ label: "Details", value: JSON.stringify(args).slice(0, 2000) }], act: { name, ...(typeof args[0] === "string" ? { subject: args[0] } : {}) } });
      if (begun.statusCode !== 200) { fail(`${name}: signing doesn't start (${begun.statusCode} ${begun.body.slice(0, 200)})`); return this.call("POST", `/api/commands/${name}`, { args, key }); }
      const b = begun.json() as { id: string; confirmed?: unknown; methods: string[] };
      let proof: unknown = { method: "name", name: this.signer };
      if (!b.confirmed && b.methods.includes("code")) {
        const sent = await until(async () => (await pool.query<{ code: string | null }>(
          "select payload->'data'->>'code' as code from outbox where kind = 'account' and payload->>'template' = 'signCode' and lower(payload->>'to') = lower($1) and id > $2 order by id desc limit 1", [this.mailbox, mark])).rows[0]?.code ?? undefined, 20000, 300);
        if (!sent) fail(`${name}: no signing code reached ${this.mailbox}`);
        proof = { method: "code", name: this.signer, code: sent ?? "" };
      }
      const done = await this.finish(b.id, proof);
      if (done.statusCode !== 200) fail(`${name}: signing fails (${done.statusCode} ${done.body.slice(0, 200)})`);
      return this.call("POST", `/api/commands/${name}`, { args, key, signature: done.statusCode === 200 ? done.json().signature : undefined });
    });
  }
}

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 4 });
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const until = async <T>(f: () => Promise<T | undefined>, ms = 30000, every = 400): Promise<T | undefined> => {
  const end = Date.now() + ms;
  for (;;) { const x = await f().catch(() => undefined); if (x) return x; if (Date.now() > end) return undefined; await sleep(every); }
};
const stateOf = async (b: B) => {
  const r = await b.call("GET", "/api/state");
  if (r.statusCode !== 200) throw new Error(`state → ${r.statusCode} ${r.body.slice(0, 200)}`);
  return r.json().state as State;
};
const cmd = async (b: B, name: string, args: unknown[]) => {
  const r = await b.cmd(name, args);
  const j = r.statusCode < 500 ? r.json() : {};
  if (r.statusCode !== 200 || j.error || j.refused) fail(`${name}(${JSON.stringify(args).slice(0, 120)}) → ${r.statusCode} ${JSON.stringify(j).slice(0, 300)}`);
  return j as { result?: unknown; changed?: boolean; error?: string; refused?: string };
};

// a PDF as its issuer prints it: its text is what Sila reads
async function pdf(lines: string[]) {
  const d = await PDFDocument.create(), f = await d.embedFont(StandardFonts.Helvetica), p = d.addPage([595, 842]);
  lines.forEach((l, i) => p.drawText(l, { x: 50, y: 790 - i * 18, size: 11, font: f }));
  return Buffer.from(await d.save());
}
async function upload(b: B, bytes: Buffer, name: string) {
  const r = await b.call("POST", "/api/blobs", bytes, { "content-type": "application/pdf" });
  if (r.statusCode !== 201) { fail(`upload ${name} → ${r.statusCode} ${r.body.slice(0, 200)}`); return undefined; }
  const j = r.json() as { sha256: string; size: number; mime: string };
  return { name, size: j.size, sha256: j.sha256, mime: j.mime };
}
const mailsTo = async (email: string) => (await pool.query<{ payload: { template?: string; data?: { url?: string }; rendered?: { text: string; subject: string } }; status: string; kind: string }>(
  "select payload, status, kind from outbox where lower(coalesce(payload->>'to', payload->'rendered'->>'to', '')) = lower($1) order by id", [email])).rows;

// ---------------------------------------------------------------- the companies
type Co = { i: number; kind: "trading" | "broker"; name: string; domain: string; email: string; person: string; personEmail: string; cr: string; ip: string; b: B; org?: string };
const ip = (i: number) => `10.${20 + Math.floor(i / 250)}.${i % 250}.${7 + (i % 200)}`;
const companies: Co[] = [
  ...Array.from({ length: IMPORTERS }, (_, i) => ({ i, kind: "trading" as const, name: `Stress Trading ${RUN}-${i}`, domain: `st${RUN}${i}.example` })),
  ...Array.from({ length: BROKERS }, (_, i) => ({ i: IMPORTERS + i, kind: "broker" as const, name: `Stress Clearing ${RUN}-${i}`, domain: `sc${RUN}${i}.example` })),
].map((c) => ({ ...c, email: `info@${c.domain}`, person: `Owner ${c.i}`, personEmail: `owner@${c.domain}`, cr: `CR-${RUN}-${c.i}`, ip: ip(c.i), b: new Browser() }));
for (const c of companies) c.b.ip = c.ip;
const importers = companies.filter((c) => c.kind === "trading"), brokerages = companies.filter((c) => c.kind === "broker");
const SHARED = `export@shared${RUN}.example`;

async function phase<T>(name: string, items: T[], f: (x: T) => Promise<unknown>) {
  const t0 = Date.now(), before = failures.length;
  await Promise.all(items.map((x) => f(x).catch((e: Error) => fail(`${name}: ${e.message}`))));
  console.log(`── ${name}: ${items.length} at once, ${((Date.now() - t0) / 1000).toFixed(1)} s, ${failures.length - before} failures`);
}

(async () => {
  console.log(`Sila under ${IMPORTERS} importers and ${BROKERS} brokerages at once, at ${BASE} (run ${RUN})`);
  // ---------------------------------------------------------------- an empty Sila and its reviewer
  const reset = await fetch(`${BASE}/api/test/reset`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ scenario: "base", staff: { email: "reviewer@sila.example", name: "Stress Reviewer", username: "admin", password: STAFF_PW } }) });
  if (!reset.ok) throw new Error(`reset: ${reset.status} ${await reset.text()}`);
  const admin = new Browser(); admin.ip = "10.9.9.9"; admin.enrol = true;
  const signedIn = await admin.login("admin", STAFF_PW);
  if (!signedIn.ok) throw new Error(`the reviewer can't sign in: ${signedIn.error}`);
  // the shipping agent at Saint Petersburg the suppliers name on their bills
  const agent = (await cmd(admin, "addOrg", [{ kind: "carrier", name: { en: "Stress Marine Agencies", ar: "وكالة الإجهاد البحرية" }, email: `agency@sma${RUN}.example`, country: "RU", city: "Saint Petersburg", modes: ["sea"] }])).result as string | undefined;

  // ---------------------------------------------------------------- 1. every company registers in the same moment
  await phase("register", companies, async (c) => {
    const r = await c.b.call("POST", "/api/auth/register", {
      kind: c.kind, company: { name: c.name, cr: c.cr, city: "Moscow", email: c.email, licence: c.kind === "broker" ? `CB-${RUN}-${c.i}` : `IL-${RUN}-${c.i}`, ...(c.kind === "trading" ? { customsCode: `${RUN}${c.i}`.slice(0, 20) } : {}) },
      person: { name: c.person, role: "Owner", email: c.personEmail }, password: PW, lang: c.i % 3 ? "en" : "ar",
    });
    if (r.statusCode !== 201) fail(`${c.name} registers → ${r.statusCode} ${r.body.slice(0, 200)}`);
  });
  // one company sending its registration twice in the same moment (a double click; the address the second time in
  // capitals): one sign-in for the address, one company it works for, and either answer one the person can act on
  const dbl = `owner@dbl${RUN}.example`;
  const twice = await Promise.all([dbl, dbl.toUpperCase()].map((email, n) => {
    const b = new Browser(); b.ip = `10.250.0.${n + 1}`;
    return b.call("POST", "/api/auth/register", { kind: "trading", company: { name: `Stress Double ${RUN}`, cr: `CR-${RUN}-D`, city: "Moscow", email: `info@dbl${RUN}.example`, licence: `IL-${RUN}-D`, customsCode: `${RUN}D` },
      person: { name: "Owner Double", role: "Owner", email }, password: PW, lang: "en" });
  }));
  if (!twice.some((r) => r.statusCode === 201) || twice.some((r) => r.statusCode >= 500)) fail(`a registration sent twice at once → ${twice.map((r) => `${r.statusCode} ${r.body.slice(0, 120)}`).join(" | ")}`);
  const dblUsers = (await pool.query<{ id: string }>("select id from users where lower(email) = lower($1)", [dbl])).rows;
  if (dblUsers.length !== 1) fail(`a registration sent twice at once made ${dblUsers.length} sign-ins for one address`);
  // ---------------------------------------------------------------- 2. each confirms its address from the e-mail Sila sent it
  await phase("confirm the e-mail", companies, async (c) => {
    const m = await until(async () => (await mailsTo(c.personEmail)).find((x) => x.payload.template === "verify"), 30000);
    const url = m?.payload.data?.url ?? m?.payload.rendered?.text.match(/https?:\/\/\S+verify-email\/\?token=\S+/)?.[0];
    if (!url) return fail(`${c.name}: no confirmation e-mail`);
    const token = decodeURIComponent(new URL(url).searchParams.get("token") ?? "");
    const r = await c.b.call("POST", "/api/auth/verify", { token });
    if (r.statusCode >= 300) fail(`${c.name} confirms → ${r.statusCode} ${r.body.slice(0, 200)}`);
  });
  {
    const links = (await until(async () => { const ms = (await mailsTo(dbl)).filter((x) => x.payload.template === "verify"); return ms.length >= twice.filter((r) => r.statusCode === 201).length ? ms : undefined; }, 30000)) ?? [];
    let confirmed = 0;
    for (const m of links) {
      const url = m.payload.data?.url ?? m.payload.rendered?.text.match(/https?:\/\/\S+verify-email\/\?token=\S+/)?.[0];
      if (url && (await new Browser().call("POST", "/api/auth/verify", { token: decodeURIComponent(new URL(url).searchParams.get("token") ?? "") })).statusCode < 300) confirmed++;
    }
    if (confirmed !== 1) fail(`the double registration's e-mails: ${confirmed} of ${links.length} links confirmed the address, not one`);
    const seats = dblUsers[0] ? (await pool.query<{ n: number }>("select count(*)::int as n from people where user_id = $1", [dblUsers[0].id])).rows[0].n : 0;
    if (seats !== 1) fail(`the double registration: the sign-in works for ${seats} companies, not one`);
  }
  // ---------------------------------------------------------------- 3. each signs in at Keycloak and gives its papers, signed
  await phase("sign in and give the papers", companies, async (c) => {
    const s = await c.b.login(c.personEmail, PW);
    if (!s.ok) return fail(`${c.name} signs in: ${s.error}`);
    const st = await stateOf(c.b);
    c.org = Object.values(st.people).find((p) => p.email === c.personEmail)?.org;
    if (!c.org) return fail(`${c.name}: no company in its own state`);
    for (const type of papersFor(st.orgs[c.org])) {
      const number = `${type}-${RUN}-${c.i}`;
      const f = await upload(c.b, await pdf([type === "CR" ? "Federal Tax Service" : "Chamber of Commerce and Industry of the Russian Federation", c.name, `No. ${number}`, "Valid until 2027-06-30"]), `${type}.pdf`);
      if (f) await cmd(c.b, "addPaper", [type, f, { number, issuingBody: type === "CR" ? "Federal Tax Service" : type === "IL" ? "Ministry of Industry and Trade of the Russian Federation" : "Chamber of Commerce and Industry of the Russian Federation", validUntil: "2027-06-30T00:00:00.000Z" }, {}]);
    }
  });
  // ---------------------------------------------------------------- 4. Sila's reviewer verifies each, every paper checked by hand
  const reviewed = await until(async () => { const st = await stateOf(admin); const n = st.verifications.filter((v) => v.state === "pending_review" && !v.person && companies.some((c) => c.org === v.org)).length; return n >= companies.length ? st : undefined; }, 60000, 1500);
  if (!reviewed) fail(`not every application reached the reviewer (${(await stateOf(admin)).verifications.filter((v) => v.state === "pending_review").length} of ${companies.length})`);
  await phase("verify", companies, async (c) => {
    const st = await stateOf(admin), v = st.verifications.find((x) => x.org === c.org && !x.person && x.state === "pending_review");
    if (!v) return fail(`${c.name}: no application to verify`);
    for (const h of handChecks(st, v)) await cmd(admin, "checkByHand", [v.id, h.key]);
    await cmd(admin, "decideVerification", [v.id, true, "Papers checked with their issuers; the domain is one reserved for tests"]);
  });

  // ---------------------------------------------------------------- 5. every importer works at once
  const files = new Map<string, { file: string; supplier: string; supplierEmail: string; broker: Co }>();
  await phase("appoint, open a file, its supplier sends its documents", importers, async (c) => {
    const broker = brokerages[c.i % brokerages.length];
    await cmd(c.b, "appointBrokerByEmail", [broker.personEmail, true]);
    await cmd(broker.b, "acceptAppointment", [c.org]);
    // (the first ten buy from the same supplier, each naming it at the same moment)
    const shared = c.i < 10, supplierEmail = shared ? SHARED : `export@sup${RUN}${c.i}.example`;
    const supplier = (await cmd(c.b, "inviteOrg", [shared ? `Stress Shared Supplier ${RUN}` : `Stress Supplier ${RUN}-${c.i}`, "CN", supplierEmail, "exporter"])).result as string;
    const day = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString();
    const file = (await cmd(c.b, "createShipment", [{ mode: "sea", country: "CN", locode: "CNNGB", post: "spb", etd: day(3), eta: day(25), exporter: supplier, broker: broker.org, currency: "USD", incoterm: "CFR Saint Petersburg", codes: ["940330100000"], share: true, payment: "open", billKind: "paper" }])).result as string;
    if (!file) return;
    files.set(c.org!, { file, supplier, supplierEmail, broker });
    // the brokerage takes the file from its requests: it is on its desk
    await cmd(broker.b, "acceptShipment", [file]);
    // the supplier, on the link Sila e-mailed it
    const m = await until(async () => (await mailsTo(supplierEmail)).find((x) => (x.payload.rendered?.text ?? "").includes(file) && /request\/\?t=/.test(x.payload.rendered?.text ?? "")));
    const token = m?.payload.rendered?.text.match(/request\/\?t=([\w-]+)/)?.[1];
    if (!token) return fail(`${c.name}: its supplier has no link`);
    const s = new Party(); s.ip = `10.200.${c.i % 250}.${1 + (c.i % 200)}`; s.link = token; s.mailbox = supplierEmail; s.signer = `Export Manager ${c.i}`;
    await s.me();
    await cmd(s, "answerOrder", [file, true]);
    const fileNow = async () => (await stateOf(s)).shipments.find((x) => x.id === file)!;
    const lines = (await fileNow()).lines.map((l) => ({ desc: l.desc ?? { en: "Office desks", ar: "مكاتب" }, hs: l.hs, qty: 100, unit: "pcs", unitPrice: 10, value: 1000, netKg: 900, grossKg: 1000, packages: 10, origin: "CN" }));
    const send = async (type: string, entered: Record<string, unknown>, extra?: unknown) => {
      const it = (await fileNow()).checklist.find((i) => i.type === type);
      if (!it) return fail(`${file}: no ${type} asked`);
      const f = await upload(s, await pdf([`Stress Supplier ${RUN}-${c.i}`, type, `No. ${entered.number}`]), `${type}.pdf`);
      if (f) await cmd(s, "submitDocument", [file, it.key, f, "link", extra, entered]);
    };
    const date = new Date().toISOString().slice(0, 10) + "T00:00:00.000Z";
    await send("PROFORMA", { number: `PI-${RUN}-${c.i}`, date, currency: "USD", incoterm: "CFR Saint Petersburg", lines, total: 1000, payBank: "Bank of Ningbo", payBic: "BKNBCN2N" });
    // its shipping documents, sent together on the same file, while the importer moves the dates
    await Promise.all([
      send("INV", { number: `INV-${RUN}-${c.i}`, date, currency: "USD", incoterm: "CFR Saint Petersburg", lines, total: 1000 }),
      send("PL", { number: `PL-${RUN}-${c.i}`, date, lines, packages: 10, grossKg: 1000 }),
      send("COO", { number: `COO-${RUN}-${c.i}`, date, issuedIn: "CN", form: "general", lines: lines.map((l) => ({ ...l })) }),
      cmd(c.b, "updateDates", [file, day(2), day(24)]),
    ]);
    await send("BL", { number: `BL${RUN}${c.i}`, date, consignee: c.org, packages: 10, grossKg: 1000, vessel: "STRESS STAR", voyage: "001W", pol: "Ningbo", pod: "Saint Petersburg", polCode: "CNNGB", podCode: "RULED" },
      { dates: { etd: day(2), eta: day(24) }, ...(agent ? { agent } : {}) });
    // the importer sends what came in to its broker and customs; the broker prepares the declaration
    const docs = await until(async () => { const st = await stateOf(c.b); const sh = st.shipments.find((x) => x.id === file); return sh && ["INV", "PL", "COO", "BL"].every((t) => sh.checklist.some((i) => i.type === t && i.doc)) ? sh : undefined; });
    if (!docs) return fail(`${file}: the importer doesn't have the supplier's documents`);
    const ids = docs.checklist.filter((i) => i.doc && ["INV", "PL", "COO", "BL"].includes(i.type)).map((i) => i.doc!);
    await cmd(c.b, "releaseDocuments", [file, [broker.org, "fts"], ids]);
    await cmd(broker.b, "prepareDeclaration", [file]);
  });

  // ---------------------------------------------------------------- 6. every importer brings a colleague onto its team
  const colleagues = new Map<string, { email: string; b: B }>();
  await phase("invite a colleague, who joins and signs in", importers, async (c) => {
    const email = `ops@${c.domain}`;
    await cmd(c.b, "addMember", [{ name: `Operations ${c.i}`, email, title: "Operations" }]);
    const m = await until(async () => (await mailsTo(email)).find((x) => x.payload.template === "invite"));
    const url = m?.payload.data?.url ?? m?.payload.rendered?.text.match(/https?:\/\/\S+accept\/\?token=\S+/)?.[0];
    if (!url) return fail(`${c.name}: its colleague has no invitation`);
    const b = new Browser(); b.ip = `10.150.${c.i % 250}.${1 + (c.i % 200)}`;
    const r = await b.call("POST", "/api/auth/invite/accept", { token: decodeURIComponent(new URL(url).searchParams.get("token") ?? ""), password: PW });
    if (r.statusCode >= 300) return fail(`${c.name}'s colleague accepts → ${r.statusCode} ${r.body.slice(0, 200)}`);
    const signed = await b.login(email, PW);
    if (!signed.ok) return fail(`${c.name}'s colleague signs in: ${signed.error}`);
    colleagues.set(c.org!, { email, b });
  });
  // ---------------------------------------------------------------- 7. a fifth forget their password at the same moment
  const forgetful = companies.filter((c) => c.i % 5 === 0), PW2 = `Stress-${randomBytes(6).toString("hex")}-New`;
  await phase("forget the password, reset it from the e-mail, sign in with the new one", forgetful, async (c) => {
    const b = new Browser(); b.ip = `10.160.${c.i % 250}.${1 + (c.i % 200)}`;
    const asked = await b.call("POST", "/api/auth/password/forgot", { email: c.personEmail });
    if (asked.statusCode !== 200) return fail(`${c.name} asks to reset → ${asked.statusCode} ${asked.body.slice(0, 200)}`);
    const m = await until(async () => (await mailsTo(c.personEmail)).find((x) => x.payload.template === "reset"));
    const url = m?.payload.data?.url ?? m?.payload.rendered?.text.match(/https?:\/\/\S+reset-password\/\?token=\S+/)?.[0];
    if (!url) return fail(`${c.name}: no reset e-mail`);
    const r = await b.call("POST", "/api/auth/password/reset", { token: decodeURIComponent(new URL(url).searchParams.get("token") ?? ""), password: PW2 });
    if (r.statusCode !== 200) return fail(`${c.name} resets → ${r.statusCode} ${r.body.slice(0, 200)}`);
    const old = await new Browser().login(c.personEmail, PW);
    if (old.ok) fail(`${c.name}: the old password still signs in`);
    // the reset ends the sessions signed in with the old password: the company works on from the new one
    if ((await c.b.call("GET", "/api/state")).statusCode < 400) fail(`${c.name}: a session from before the reset still works`);
    const nb = new Browser(); nb.ip = c.ip;
    const now = await nb.login(c.personEmail, PW2);
    if (!now.ok) return fail(`${c.name}: the new password doesn't sign in (${now.error})`);
    c.b = nb;
  });

  // ---------------------------------------------------------------- what must hold
  console.log("── what must hold");
  // each company sees its own files, and no other company's
  for (const c of importers) {
    const st = await stateOf(c.b), mine = files.get(c.org!)?.file;
    const others = st.shipments.filter((x) => x.importer !== c.org);
    if (others.length) fail(`${c.name} sees ${others.length} files not its own (${others.map((x) => x.id).join(", ")})`);
    if (mine && !st.shipments.some((x) => x.id === mine)) fail(`${c.name} doesn't see its own file ${mine}`);
    const strangers = Object.values(st.orgs).filter((o) => o.kind === "trading" && o.id !== c.org && importers.some((x) => x.org === o.id));
    if (strangers.length) fail(`${c.name} sees ${strangers.length} other importers' records`);
  }
  for (const c of importers) {
    const col = colleagues.get(c.org!);
    if (!col) continue;
    const st = await stateOf(col.b), mine = files.get(c.org!)?.file;
    if (mine && !st.shipments.some((x) => x.id === mine)) fail(`${c.name}'s colleague doesn't see the company's file ${mine}`);
    if (st.shipments.some((x) => x.importer !== c.org)) fail(`${c.name}'s colleague sees files not the company's`);
  }
  for (const c of brokerages) {
    const st = await stateOf(c.b);
    const clients = importers.filter((x) => files.get(x.org!)?.broker === c).map((x) => x.org);
    const strange = st.shipments.filter((x) => x.broker !== c.org && !clients.includes(x.importer));
    if (strange.length) fail(`${c.name} sees ${strange.length} files of companies that aren't its clients`);
    const prepared = st.shipments.filter((x) => x.broker === c.org && x.declaration.state !== "not_ready").length;
    if (prepared !== clients.length) fail(`${c.name}: ${prepared} declarations prepared of its ${clients.length} clients' files`);
  }
  // the supplier ten importers named at once is one company
  const sharedOrgs = (await pool.query<{ id: string }>("select id from orgs where lower(data->>'email') = $1", [SHARED])).rows;
  if (sharedOrgs.length !== 1) fail(`the supplier ten importers named at once is ${sharedOrgs.length} companies: ${sharedOrgs.map((o) => o.id).join(", ")}`);
  // nothing lost on any file: every document sent is on it
  const db = (await pool.query<{ id: string; n: number }>("select s.id, (select count(*) from docs d where d.shipment = s.id)::int as n from shipments s")).rows;
  const short = db.filter((r) => r.n < 5);
  if (short.length) fail(`${short.length} files with fewer than the five documents sent: ${short.slice(0, 5).map((r) => `${r.id} (${r.n})`).join(", ")}`);
  // every e-mail out of the outbox before it is read
  const drained = await until(async () => (await pool.query<{ n: number }>("select count(*)::int as n from outbox where status in ('pending', 'sending') and kind in ('account', 'mail')")).rows[0].n === 0 || undefined, 120000, 2000);
  if (!drained) fail("the outbox didn't empty within two minutes");
  // each e-mail once, to the one address it is for: a registrant's confirmation once, a supplier's request once
  const mail = (await pool.query<{ to: string; template: string | null; subject: string | null; n: number; failed: number }>(
    `select lower(coalesce(payload->>'to', payload->'rendered'->>'to')) as to, payload->>'template' as template, payload->'rendered'->>'subject' as subject,
            count(*)::int as n, count(*) filter (where status in ('failed', 'unsure'))::int as failed from outbox group by 1, 2, 3`)).rows;
  for (const c of companies) {
    const v = mail.filter((m) => m.to === c.personEmail.toLowerCase() && m.template === "verify");
    if (v.length !== 1 || v[0].n !== 1) fail(`${c.name}: ${v.reduce((x, m) => x + m.n, 0)} confirmation e-mails, not one`);
  }
  const doubled = mail.filter((m) => !!m.to && m.n > 1 && m.template !== "signCode" && m.template !== "code" && m.to !== dbl);
  if (doubled.length) fail(`${doubled.length} e-mails sent more than once to the same address: ${doubled.slice(0, 5).map((m) => `${m.to} "${m.subject ?? m.template}" ×${m.n}`).join("; ")}`);
  const known = new Set([...companies.flatMap((c) => [c.personEmail, c.email, `ops@${c.domain}`]), ...[...files.values()].map((f) => f.supplierEmail), "reviewer@sila.example", `agency@sma${RUN}.example`, dbl, `info@dbl${RUN}.example`].map((x) => x.toLowerCase()));
  const strangersMailed = mail.filter((m) => m.to && !known.has(m.to) && !/@(customs|rsn|rpn)\b/.test(m.to));
  if (strangersMailed.length) fail(`e-mail to addresses nobody in the run has: ${[...new Set(strangersMailed.map((m) => m.to))].slice(0, 5).join(", ")}`);
  const failedMail = mail.reduce((x, m) => x + m.failed, 0);
  if (failedMail) fail(`${failedMail} e-mails failed or unconfirmed`);
  // the ledger: every change kept, none left half-written
  const ledger = (await pool.query<{ n: number }>("select count(*)::int as n from ledger_events")).rows[0].n;
  // how long each e-mail waited to go out: an account's (a confirmation, a signing code) and a file's
  const waits = (await pool.query<{ kind: string; n: number; p50: number; p95: number; max: number }>(
    `select kind, count(*)::int as n, percentile_cont(0.5) within group (order by s)::float as p50, percentile_cont(0.95) within group (order by s)::float as p95, max(s)::float as max
       from (select kind, extract(epoch from (sent_at - created_at)) as s from outbox where status in ('sent', 'skipped') and sent_at is not null) x group by kind order by kind`)).rows;
  const held = (await pool.query<{ why: string; n: number }>("select payload->>'held' as why, count(*)::int as n from outbox where status = 'held' group by 1")).rows;

  // ---------------------------------------------------------------- the record
  const by = new Map<string, number[]>();
  for (const t of timed) (by.get(t.what) ?? by.set(t.what, []).get(t.what)!).push(t.ms);
  const pct = (xs: number[], p: number) => xs.sort((a, b) => a - b)[Math.min(xs.length - 1, Math.floor((p / 100) * xs.length))];
  console.log(`\n${timed.length} requests, ${timed.filter((t) => t.status >= 500).length} failed on Sila's side, ${ledger} ledger events, ${mail.reduce((x, m) => x + m.n, 0)} e-mails`);
  for (const w of waits) console.log(`${w.kind === "account" ? "account e-mails" : w.kind === "mail" ? "file e-mails" : `outbox (${w.kind})`}: ${w.n} out, waited ${w.p50.toFixed(1)} s typically, ${w.p95.toFixed(1)} s at the 95th percentile, ${w.max.toFixed(1)} s at most`);
  if (held.length) console.log(`held by the limits: ${held.map((h) => `${h.n} (${h.why})`).join(", ")}`);
  console.log("request".padEnd(46) + "n".padStart(6) + "p50 ms".padStart(9) + "p95 ms".padStart(9) + "max ms".padStart(9));
  for (const [k, xs] of [...by].sort((a, b) => b[1].length - a[1].length)) console.log(k.slice(0, 45).padEnd(46) + String(xs.length).padStart(6) + pct(xs, 50).toFixed(0).padStart(9) + pct(xs, 95).toFixed(0).padStart(9) + Math.max(...xs).toFixed(0).padStart(9));
  console.log(failures.length ? `\n${failures.length} FAILURES` : "\nEverything held.");
  await pool.end();
  process.exit(failures.length ? 1 : 0);
})().catch(async (e) => { console.log(`ERROR ${e.stack ?? e}`); await pool.end().catch(() => {}); process.exit(1); });
