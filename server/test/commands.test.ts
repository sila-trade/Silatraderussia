import { createHash } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Pool } from "pg";
import { COMMANDS, type CommandName, noteWork } from "@core/actions";
import { setEnv } from "@core/env";
import { canReturn, leftFile, type Actor } from "@core/policy";
import type { State, Ws } from "@core/types";
import { execute, parseArgs, type Caller } from "../src/core/execute";
import { FX_CBR, setRates } from "@core/tariff";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { loadScenario } from "../src/core/fixtures";
import { checkLedger } from "../src/ledger/check";
import { freshDb } from "./db";
import { byId, dbState } from "./state";

// Every command, run two ways from the same state: on the slice the server loads from the database, and on the whole
// state in memory as the browser runs it. With the same clock and identifiers, both must end in exactly the same
// state (docs/adr/0003): a slice that misses something a rule reads shows up here.

const AT = "2026-10-01T09:00:00.000Z";
let pool: Pool, close: () => Promise<void>;
let world: State;
let n = 0, run = 0;
let nextRef: string | undefined;
const fixed = Date.parse(AT) + 3 * 3_600_000;

function deterministic() {
  setEnv({
    now: () => fixed,
    id: (p) => `${p}-T${run}X${(n++).toString(36).toUpperCase()}`,
    token: () => `tok-${run}x${(n++).toString(36)}`,
    digest: (s) => createHash("sha256").update(s).digest("hex"),
    fileRef: () => { const r = nextRef; nextRef = undefined; return r; },
    begin: () => { n = 0; },
    // (every command, the agencies' own acts among them: built for when they act on Sila; agencies and what follows the
    // filing are off in the MVP, on here to test them)
    agenciesAct: true, agencies: true, afterFiling: true,
  });
}

beforeAll(async () => {
  ({ pool, close } = await freshDb());
  installServerEnv();
  loadTariffFile(tariffPath());
  // (the server's rate feed: without the Bank of Russia's rate no declaration is signed, DT-10)
  setRates({ USD: 80, EUR: 92 }, { date: "2026-10-01", source: FX_CBR });
  world = await loadScenario(pool, "demo", { at: AT });
  deterministic();
});
afterAll(async () => { await close(); });

const seat = (ws: Ws, org: string, person: string): Caller => ({ kind: "seat", userId: "00000000-0000-0000-0000-000000000000", sessionId: "test", ws, actor: { org, person } });
const link = (shipment: string, org: string, person: string): Caller => ({ kind: "link", requestId: `REQ-${org}`, shipment, actor: { org, person } });

let key = 0;
async function both(caller: Caller, name: string, args: unknown[]) {
  const parsed = parseArgs(name, args, caller);
  // the next file number, so the in-memory run numbers a new file as the database will
  if (name === "createShipment") {
    const { rows } = await pool.query<{ last_value: number; is_called: boolean }>("select last_value, is_called from file_seq");
    const yy = Number(new Intl.DateTimeFormat("en-GB", { year: "2-digit", timeZone: "Europe/Moscow" }).format(new Date()));
    nextRef = `SF-${yy}-${String(rows[0].is_called ? rows[0].last_value + 1 : rows[0].last_value).padStart(5, "0")}`;
  }
  run++;
  const memory = structuredClone(world);
  n = 0;
  const ref = nextRef;
  const expected = (COMMANDS[parsed.name] as (st: State, a: Actor | null, ...r: unknown[]) => unknown)(memory, caller.actor, ...parsed.args);
  // (and, as the server does after a person's command, who works the file it named: execute.ts)
  if (caller.kind === "seat") noteWork(memory, caller.actor, [parsed.args[0], expected]);
  nextRef = ref;
  const out = await execute(pool, caller, parsed.name as CommandName, parsed.args, `k${key++}`);
  const after = await dbState(pool);
  expect(out.result ?? null).toEqual(JSON.parse(JSON.stringify(expected ?? null)));
  const a = byId(after), m = JSON.parse(JSON.stringify(byId(memory)));
  for (const k of Object.keys(m)) expect([k, a[k]]).toEqual([k, m[k]]);
  world = memory;
  return out;
}

const CASES: [string, Caller, string, unknown[]][] = [
  // (the packing list before the invoice: an invoice giving each line's packages and weights stands for one still to send,
  // графы 31, 35 и 38 ДТ, Решение КТС № 257)
  ["supplier submits the packing list", link("SF-26-0412", "ningbo", "p-chen"), "submitDocument", ["SF-26-0412", "PL", { name: "pl.pdf", size: 80_000 }, null, null, { number: "NB-PL-26-0091", packages: 320, grossKg: 3860, netKg: 3360,
    lines: [{ desc: { en: "LED lamps 9 W" }, hs: "", qty: 12000, unit: "pcs", unitPrice: 0, value: 0, packages: 120, grossKg: 1140, netKg: 960, origin: "" },
      { desc: { en: "LED panel fittings" }, hs: "", qty: 800, unit: "pcs", unitPrice: 0, value: 0, packages: 200, grossKg: 2720, netKg: 2400, origin: "" }] }]],
  ["supplier submits the invoice on its link, with its lines", link("SF-26-0412", "ningbo", "p-chen"), "submitDocument", ["SF-26-0412", "INV", { name: "invoice.pdf", size: 120_000 }, null, null, {
    number: "NB-INV-26-0091", date: "2026-10-01T06:00:00.000Z", currency: "USD", incoterm: "FOB Ningbo",
    lines: [
      { desc: { en: "LED lamps 9 W" }, hs: "8539520001", qty: 12000, unit: "pcs", unitPrice: 0.62, value: 7440, netKg: 960, grossKg: 1140, packages: 120, origin: "CN", model: "EB-A60-9W" },
      { desc: { en: "LED panel fittings" }, hs: "9405420039", qty: 800, unit: "pcs", unitPrice: 14.5, value: 11600, netKg: 2400, grossKg: 2720, packages: 200, origin: "CN" },
    ] }]],
  ["the supplier adds a note to the file", link("SF-26-0412", "ningbo", "p-chen"), "addDocument", ["SF-26-0412", "NOTE", null, { number: "NB-NOTE-26-1" }]],
  ["importer reminds the supplier", seat("trade", "gorizont", "p-sokolova"), "requestItems", ["SF-26-0412", "ningbo", ["PL"]]],
  ["importer moves the dates", seat("trade", "gorizont", "p-sokolova"), "updateDates", ["SF-26-0412", "2026-10-06T06:00:00.000Z", "2026-10-26T06:00:00.000Z"]],
  ["importer shares a file with customs", seat("trade", "yugstroy", "p-akuznetsov"), "setShared", ["SF-26-0409", true]],
  ["importer opens a new file", seat("trade", "gorizont", "p-sokolova"), "createShipment", [{ mode: "sea", country: "CN", locode: "CNNBO", post: "spb", etd: "2026-10-10T06:00:00.000Z", eta: "2026-11-02T06:00:00.000Z", exporter: "ningbo", broker: "tpartner", currency: "USD", incoterm: "FOB Ningbo", codes: ["9403301100"], value: 18000, share: true, payment: "open" }]],
  ["importer opens a file before the goods are booked: no dates, no port of loading", seat("trade", "gorizont", "p-sokolova"), "createShipment", [{ mode: "sea", country: "CN", post: "spb", exporter: "ningbo", broker: "tpartner", currency: "USD", incoterm: "CFR Saint Petersburg", codes: ["9403301100"], share: false, payment: "open" }]],
  // by sea and not paid in advance the bill is an eBL, issued to the supplier's order: it registers from its link first
  ["supplier submits its bill of lading, naming the line's agent by e-mail", link("SF-26-0405", "izmir", "p-emre"), "submitDocument", ["SF-26-0405", "BL", { name: "bl.pdf", size: 90_000 }, null, { dates: { etd: "2026-10-03T06:00:00.000Z", eta: "2026-10-24T06:00:00.000Z" }, agent: { name: "Gulf Maritime", email: "DO@nevsky-agency.ru", country: "RU" }, containers: "TCLU1234568" }, { number: "IZM-BL-26-0042", vessel: "MSC Aurora", voyage: "AR241E", consignee: "izmir" }]],
  ["importer invites a new supplier", seat("trade", "gorizont", "p-sokolova"), "inviteOrg", ["Tianjin Lamps Co.", "CN", "sales@tianjin-lamps.example", "exporter"]],
  ["broker confirms the codes", seat("broker", "tpartner", "p-orlov"), "confirmCodes", ["SF-26-0398"]],
  ["authorised signatory approves the declaration", seat("broker", "tpartner", "p-orlov"), "approveDeclaration", ["SF-26-0398"]],
  // a file that reached the post: its invoice in and sent to customs
  ["officer opens the pack", seat("customs", "fts", "p-petrov"), "viewPack", ["SF-26-0418"]],
  ["officer asks a question", seat("customs", "fts", "p-petrov"), "askQuestion", ["SF-26-0418", { en: "Send the mill certificate" }, "INSPECTION"]],
  ["officer marks a file reviewed", seat("customs", "fts", "p-petrov"), "markReviewed", ["SF-26-0418"]],
  ["agency opens a file", seat("agency", "rsn", "p-belova"), "viewAgencyFile", ["SF-26-0389"]],
  ["agency plans sampling", seat("agency", "rsn", "p-belova"), "planAgency", ["SF-26-0389", "sample", { on: "2026-10-09T06:00:00.000Z", place: { en: "Pogranichny road crossing post" } }]],
  ["Sila records an agency's circular", seat("admin", "sila", "p-grigorieva"), "publishBan", [{ body: "rsn", ref: "RPN-M-2026-031", issued: "2026-10-01T09:00:00+03:00", hs: ["0910"], product: { en: "Turmeric" }, countries: ["IN"], action: "test", hazard: { en: "Lead chromate" } }]],
  ["supplier confirms what Sila read", seat("trade", "hansa", "p-jonas"), "resolveReview", ["RV-0409-INV", "DE"]],
  ["Sila verifies a supplier", seat("admin", "sila", "p-grigorieva"), "decideVerification", ["KYB-0091", true, "Registry extract matches"]],
  ["supplier adds a bank account with its bank's letter", seat("trade", "siam", "p-somchai"), "addAccount", ["123-4-56789-0", "Kasikornbank, KASITHBK", { name: "letter.pdf", size: 48_000 }]],
  ["importer messages its broker", seat("trade", "gorizont", "p-sokolova"), "sendMessage", ["tpartner", { en: "The invoice is in" }, "SF-26-0412"]],
  ["broker reads it", seat("broker", "tpartner", "p-orlov"), "readMessages", ["gorizont", "SF-26-0412"]],
  ["importer clears its notices", seat("trade", "gorizont", "p-sokolova"), "markRead", ["trade"]],
  ["admin adds a colleague", seat("trade", "gorizont", "p-sokolova"), "addMember", [{ name: "Nina Rybakova", email: "noor@gorizont.example", title: "Logistics", admin: false }]],
  ["importer appoints a second broker", seat("trade", "kap", "p-kap"), "appointBroker", ["tpartner", true]],
  ["importer uploads its renewed authority to sign", seat("trade", "gorizont", "p-sokolova"), "addPaper", ["SIG", { name: "sig.pdf", size: 40_000, sha256: "b".repeat(64) }, { number: "SIG-2026-4471", validUntil: "2027-09-30T06:00:00.000Z" }]],
  ["Sila adds a rule", seat("admin", "sila", "p-grigorieva"), "addRule", [{ layer: "goods", type: "SDS", owner: "exporter", due: "before_shipping", when: { goods: ["chemicals"] }, source: { en: "FCS circular" }, note: { en: "Safety data sheet" } }]],
  // (a declaration signed and not filed keeps its file open: the rule reaches SF-26-0398, approved above; release run of 8 December)
  ["Sila adds a rule a signed, unfiled file takes too", seat("admin", "sila", "p-grigorieva"), "addRule", [{ layer: "goods", type: "INSPECTION", owner: "exporter", due: "before_shipping", when: { hs: ["0910"] }, source: { en: "FCS circular" }, note: { en: "A pre-shipment inspection certificate" } }]],
  ["importer cancels a file", seat("trade", "gorizont", "p-sokolova"), "cancelShipment", ["SF-26-0418", "Order cancelled by the buyer"]],
];

describe("commands on a slice match the whole state", () => {
  for (const [what, caller, name, args] of CASES) it(what, async () => { await both(caller, name, args); });
  it("a Russian company the importer asked a document of by e-mail claims its account: the importer's link vouches for it", async () => {
    // (the server reads the requests sent to the company and who sent them: core/slice.ts requestsTo)
    await both(seat("trade", "gorizont", "p-sokolova"), "askDocument", ["SF-26-0412", "OTHER", { name: "Baltic Inspection Co", email: "tests@gorizont-inspection.example", country: "RU" }, "Test report"]);
    const org = Object.values(world.orgs).find((o) => o.email === "tests@gorizont-inspection.example")!;
    const person = Object.values(world.people).find((x) => x.org === org.id)!;
    await both({ kind: "system", actor: { org: org.id, person: person.id } }, "claimAccount", [org.id, "Regina Sokolova"]);
    const v = world.verifications.find((x) => x.org === org.id && x.state === "pending_review")!;
    expect(v.evidence.map((e) => e.label.en)).toContain("Vouched for by a Russian party");
  });
  it("a cancelled file customs saw stays: deleting it is refused, it is cancelled already", () => {
    expect(() => COMMANDS.deleteShipment(structuredClone(world), { org: "gorizont", person: "p-sokolova" }, "SF-26-0418")).toThrow(expect.objectContaining({ code: "documents_out" }));
  });
  it("importer deletes a file opened by mistake, with everything on it, while nothing on it went to anyone", async () => {
    const opened = await both(seat("trade", "gorizont", "p-sokolova"), "createShipment", [{ mode: "sea", country: "CN", post: "spb", exporter: "ningbo", broker: "tpartner", currency: "USD", incoterm: "CFR Saint Petersburg", codes: ["9403301100"], share: false, payment: "open" }]);
    const id = opened.result as string;
    expect(leftFile(world, world.shipments.find((x) => x.id === id)!)).toBe(false);
    await both(seat("trade", "gorizont", "p-sokolova"), "deleteShipment", [id]);
    expect(world.shipments.some((x) => x.id === id)).toBe(false);
  });
  it("a further shipment under a credit on another file: the server reads that file and what it drew, as the browser does", async () => {
    const imp = seat("trade", "gorizont", "p-sokolova"), sup = seat("trade", "ningbo", "p-chen");
    const opening = { mode: "sea", country: "CN", post: "spb", exporter: "ningbo", broker: "tpartner", currency: "USD", incoterm: "CFR Saint Petersburg", codes: ["9403301100"], share: false, payment: "lc", billKind: "swb" };
    const item = (id: string, t: string) => world.shipments.find((x) => x.id === id)!.checklist.find((i) => i.type === t)!;
    const a = (await both(imp, "createShipment", [opening])).result as string;
    // (the credit is asked once the supplier's proforma invoice is in, the owner's c49; it counts once its bank sends it in, QA CF-03)
    await both(sup, "submitDocument", [a, item(a, "PROFORMA").key, { name: "pi-a.pdf", size: 1000 }, null, null, { number: "NB-PI-26-77", currency: "USD", total: 30000, payBank: "Bank of China, Ningbo Branch", payBic: "BKCHCNBJ92A", payAccount: "6222 0210 0112 3456 789", lines: [{ desc: { en: "Wooden office desks" }, hs: "9403301100", qty: 3000, unit: "pcs", unitPrice: 10, value: 30000, netKg: 0, grossKg: 0, packages: 0, origin: "CN" }] }]);
    await both(imp, "shareWithBank", [a, "severny", [], [item(a, "LC").key]]);
    await both(link(a, "severny", "p-romanova"), "submitDocument", [a, item(a, "LC").key, { name: "lc.pdf", size: 1000 }, null, null, { number: "ILC-26-77", currency: "USD", total: 30000, validUntil: "2027-04-30", calls: ["INV", "SWB"] }]);
    await both(sup, "submitDocument", [a, item(a, "INV").key, { name: "inv-a.pdf", size: 1000 }, null, null, { number: "NB-INV-26-77", currency: "USD", total: 20000, lines: [{ desc: { en: "Wooden office desks" }, hs: "9403301100", qty: 2000, unit: "pcs", unitPrice: 10, value: 20000, netKg: 0, grossKg: 0, packages: 0, origin: "CN" }] }]);
    const b = (await both(imp, "createShipment", [{ ...opening, credit: a }])).result as string;
    expect(world.shipments.find((x) => x.id === b)?.drawnUnder).toEqual({ file: a, ref: "ILC-26-77" });
    await both(sup, "submitDocument", [b, item(b, "INV").key, { name: "inv-b.pdf", size: 1000 }, null, null, { number: "NB-INV-26-78", currency: "USD", total: 12000, lines: [{ desc: { en: "Wooden office desks" }, hs: "9403301100", qty: 1200, unit: "pcs", unitPrice: 10, value: 12000, netKg: 0, grossKg: 0, packages: 0, origin: "CN" }] }]);
    expect(world.shipments.find((x) => x.id === b)!.checks.find((c) => c.key === "credit")?.detail.en).toMatch(new RegExp(`USD 20,000 of the credit's USD 30,000 is drawn on ${a}, leaving USD 10,000`));
  });
  it("importer releases what the supplier sent to its broker and customs", async () => {
    const s = world.shipments.find((x) => x.id === "SF-26-0412")!;
    const docs = s.checklist.filter((i) => i.doc && world.docs[i.doc].submittedBy === "ningbo").map((i) => i.doc!);
    expect(docs.length).toBeGreaterThan(0);
    await both(seat("trade", "gorizont", "p-sokolova"), "releaseDocuments", ["SF-26-0412", ["tpartner", "fts"], docs]);
    expect(world.shipments.find((x) => x.id === "SF-26-0412")!.releases?.at(-1)).toMatchObject({ to: ["tpartner", "fts"], docs });
  });
  it("bank set from the seller, of the documents it sees; none of them is refused", async () => {
    const s = world.shipments.find((x) => x.id === "SF-26-0415")!;
    const mine = s.checklist.filter((i) => i.doc && world.docs[i.doc].submittedBy === "siam").map((i) => i.doc!);
    expect(mine.length).toBeGreaterThan(0);
    await expect(execute(pool, seat("trade", "siam", "p-somchai"), "makeBankSet", ["SF-26-0415", ["not-a-document"]], "set-none")).rejects.toMatchObject({ status: 409, refused: "no_documents" });
    await both(seat("trade", "siam", "p-somchai"), "makeBankSet", ["SF-26-0415", mine]);
    const set = world.bankSets!.at(-1)!;
    expect(set).toMatchObject({ shipment: "SF-26-0415", org: "siam" });
    expect(set.docs.length > 0 && set.docs.every((d) => mine.includes(d))).toBe(true);
  });
  it("importer sends a document back to the supplier", async () => {
    // (a document the importer may send back, by the rule its button reads: one already back with its sender, the
    // packing list the checks sent back on SF-26-0412, isn't sent back twice, policy.ts canReturn)
    const a = { org: "gorizont", person: "p-sokolova" };
    const s = world.shipments.find((x) => x.importer === "gorizont" && x.checklist.some((i) => canReturn(world, a, x, i)))!;
    const it = s.checklist.find((i) => canReturn(world, a, s, i))!;
    await both(seat("trade", "gorizont", "p-sokolova"), "returnItem", [s.id, it.key, { en: "Weights don't match the invoice" }]);
    expect(world.shipments.find((x) => x.id === s.id)!.checklist.find((i) => i.key === it.key)!.state).toBe("needs_correction");
  });
  it("parties named by e-mail are found, not made twice", async () => {
    // a bank the importer shares a file with, named by its e-mail twice
    const s = world.shipments.find((x) => x.id === "SF-26-0412")!;
    const [cr, il] = s.checklist.filter((i) => i.doc && i.type !== "MANDATE").map((i) => i.doc!);
    await both(seat("trade", "gorizont", "p-sokolova"), "shareWithBank", ["SF-26-0412", { name: "Sberbank", email: "tf@sberbank.example", country: "RU" }, [cr], []]);
    await both(seat("trade", "gorizont", "p-sokolova"), "shareWithBank", ["SF-26-0412", { name: "Sber", email: "TF@sberbank.example", country: "RU" }, [il], []]);
    const { rows } = await pool.query<{ n: number }>("select count(*)::int as n from orgs where lower(email) = 'tf@sberbank.example'");
    expect(rows[0].n).toBe(1);
    const agent = await pool.query<{ agent: string }>("select data->>'agent' as agent from shipments where id = 'SF-26-0405'");
    expect(agent.rows[0].agent).toBe("gma");
  });

  it("a supplier several importers name at the same moment is one company", async () => {
    // (the server's own clock, identifiers and file numbers: the run's fixed ones would collide)
    installServerEnv();
    try {
      const email = "export@same-moment.example";
      const out = await Promise.allSettled([seat("trade", "gorizont", "p-sokolova"), seat("trade", "yugstroy", "p-akuznetsov")].flatMap((c, i) => [0, 1, 2].map((j) => {
        const p = parseArgs("inviteOrg", [`Same Moment Trading ${i}${j}`, "CN", j % 2 ? email.toUpperCase() : email, "exporter"], c);
        return execute(pool, c, p.name, p.args, `same-moment-${i}-${j}`);
      })));
      expect(out.filter((x) => x.status === "rejected")).toEqual([]);
      const { rows } = await pool.query<{ id: string }>("select id from orgs where lower(email) = $1", [email]);
      expect(rows).toHaveLength(1);
      expect(new Set(out.map((x) => (x as PromiseFulfilledResult<{ result: unknown }>).value.result))).toEqual(new Set([rows[0].id]));
    } finally { deterministic(); }
  });
  it("a colleague added twice at the same moment is one person (SR-05)", async () => {
    installServerEnv();
    try {
      const email = "twice@gorizont-trade.ru";
      const c = seat("trade", "gorizont", "p-sokolova");
      const out = await Promise.allSettled([0, 1, 2].map((j) => {
        const p = parseArgs("addMember", [{ name: "Yulia Orlova", email, title: "Logistics" }], c);
        return execute(pool, c, p.name, p.args, `twice-${j}`);
      }));
      const { rows } = await pool.query<{ id: string }>("select id from people where lower(email) = $1", [email]);
      expect(rows).toHaveLength(1);
      expect(out.filter((x) => x.status === "fulfilled" && (x.value as { changed: boolean }).changed)).toHaveLength(1);
    } finally { deterministic(); }
  });
  it("files opened at the same moment, each with a new supplier, don't conflict over the importer", async () => {
    // (each company on a file keeps the others among its partners: added to in place, so the importer's record, which
    // every one of these files adds to, takes them all)
    installServerEnv();
    try {
      const c = seat("trade", "gorizont", "p-sokolova");
      const run = async (name: string, args: unknown[], key: string) => { const p = parseArgs(name, args, c); return execute(pool, c, p.name, p.args, key); };
      const suppliers: string[] = [];
      for (let n = 0; n < 30; n++) suppliers.push((await run("inviteOrg", [`Busy Day Supplier ${n}`, "CN", `sales${n}@busy-day.example`, "exporter"], `busy-sup-${n}`)).result as string);
      const out = await Promise.allSettled(suppliers.map((exporter, n) => run("createShipment", [{ mode: "sea", country: "CN", locode: "CNNBO", post: "spb", etd: "2026-10-10T06:00:00.000Z", eta: "2026-11-02T06:00:00.000Z",
        exporter, broker: "tpartner", currency: "USD", incoterm: "FOB Ningbo", codes: ["9403301100"], value: 1000 + n, share: true, payment: "open" }], `busy-file-${n}`)));
      expect(out.filter((x) => x.status === "rejected").map((x) => String((x as PromiseRejectedResult).reason))).toEqual([]);
      const partners = async (id: string) => (await pool.query<{ p: string[] }>("select array(select jsonb_array_elements_text(coalesce(data->'partners', '[]'::jsonb))) as p from orgs where id = $1", [id])).rows[0].p;
      const p = await partners("gorizont");
      expect(p).toEqual(expect.arrayContaining(suppliers));
      expect(new Set(p).size).toBe(p.length);
      for (const x of suppliers) expect(await partners(x)).toContain("gorizont");
      // and every row is as its latest recorded event left it
      expect((await checkLedger(pool)).problems.filter((x) => x.kind === "row")).toEqual([]);
    } finally { deterministic(); }
  });
  it("a link can't reach another file", async () => {
    await expect(execute(pool, link("SF-26-0412", "ningbo", "p-chen"), "updateDates", ["SF-26-0361", "2026-10-06T06:00:00.000Z", "2026-10-26T06:00:00.000Z"], "scope")).rejects.toMatchObject({ code: "outside_the_link" });
  });
  it("a file a seat has no part in reads as one that doesn't exist: file numbers can't be probed", async () => {
    const outsider = seat("trade", "siam", "p-somchai");
    const args = (id: string) => [id, "2026-10-06T06:00:00.000Z", "2026-10-26T06:00:00.000Z"];
    await expect(execute(pool, outsider, "updateDates", args("SF-26-0412"), "probe-1")).rejects.toMatchObject({ status: 404, code: "not_found" });
    await expect(execute(pool, outsider, "updateDates", args("SF-26-9999"), "probe-2")).rejects.toMatchObject({ status: 404, code: "not_found" });
  });

  it("a file opened without dates waits for them, and goes only to a broker the importer appointed", async () => {
    const opened = (await dbState(pool)).shipments.find((x) => x.importer === "gorizont" && x.incoterm === "CFR Saint Petersburg" && !x.etd);
    expect(opened).toMatchObject({ origin: { country: "CN" } });
    expect(opened!.eta).toBeUndefined();
    expect(opened!.origin.place).toBeUndefined();
    expect(opened!.checklist.filter((i) => i.due === "before_shipping").every((i) => i.dueAt === undefined)).toBe(true);
    const { rows } = await pool.query<{ eta: string | null }>("select eta from shipments where id = $1", [opened!.id]);
    expect(rows[0].eta).toBeNull();
    await expect(execute(pool, seat("trade", "gorizont", "p-sokolova"), "createShipment", [{ mode: "sea", country: "CN", post: "spb", exporter: "ningbo", broker: "deklarant", currency: "USD", incoterm: "CFR Saint Petersburg", codes: ["9403301100"], share: false }], "not-appointed"))
      .rejects.toMatchObject({ code: "refused", message: expect.stringMatching(/Appoint the broker before giving it a file/) });
  });
  it("a workspace can't send another's commands", () => {
    expect(() => parseArgs("approveDeclaration", ["SF-26-0398"], seat("trade", "gorizont", "p-sokolova"))).toThrow(/not_for_this_workspace/);
  });
  it("bad arguments are refused before the rules see them", () => {
    expect(() => parseArgs("updateDates", ["SF-26-0412", "not a date", 3], seat("trade", "gorizont", "p-sokolova"))).toThrow(expect.objectContaining({ code: "invalid_arguments" }));
  });
  it("a NUL character in a text is taken out before the rules see it, nested or not (QA DR-14: the save failed with a server error)", () => {
    const p = parseArgs("sendMessage", ["ningbo", { en: "Hello\u0000 there" }, "SF-26-0412"], seat("trade", "gorizont", "p-sokolova"));
    expect(p.args[1]).toEqual({ en: "Hello there" });
    const d = parseArgs("submitDocument", ["SF-26-0412", "PI", null, "member", null, { number: "PI-\u00007" }], seat("trade", "gorizont", "p-sokolova"));
    expect((d.args[5] as { number: string }).number).toBe("PI-7");
  });
  it("an argument left out in the middle arrives as null and still means not given", () => {
    const p = parseArgs("submitDocument", ["SF-26-0412", "COC", null, "member", null, { number: "X-1" }], seat("trade", "gorizont", "p-sokolova"));
    expect(p.args[2]).toBeUndefined();
    expect(p.args[4]).toBeUndefined();
    expect(() => parseArgs("suspendOrg", ["dalprodukt", null], seat("admin", "sila", "p-grigorieva"))).not.toThrow();
  });
  it("the same idempotency key answers once", async () => {
    const c = seat("trade", "gorizont", "p-sokolova");
    run++;
    const first = await execute(pool, c, "requestItems", ["SF-26-0412", "ningbo", ["PL"]], "same");
    const again = await execute(pool, c, "requestItems", ["SF-26-0412", "ningbo", ["PL"]], "same");
    expect(first.replay).toBeUndefined();
    expect(again.replay).toBe(true);
    // sent again while the first still runs (a second tab, a retry after a dropped connection): answered as the first,
    // never "the file changed", and one file opened with one number (AR-09, DR-04, LB-18)
    const seq = async () => Number((await pool.query<{ n: string }>("select last_value as n from file_seq")).rows[0].n);
    const before = await seq();
    const open = { mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CFR Saint Petersburg", codes: ["9403301100"], share: false };
    const outs = await Promise.all([1, 2, 3, 4, 5].map(() => execute(pool, c, "createShipment", [open], "one-draft")));
    expect(new Set(outs.map((o) => o.result)).size).toBe(1);
    expect(outs.filter((o) => o.replay)).toHaveLength(4);
    expect(await seq()).toBe(before + 1);
  });
  it("the audit log refuses changes", async () => {
    await expect(pool.query("update audit set ws = 'x'")).rejects.toThrow(/append-only/);
  });
  // (last: it takes the broker off its client's files)
  it("a broker ends its appointment mid-file: the server reads its client's files not declared, which come back to the client (D260)", async () => {
    // (the tests above that run through the server alone left the database ahead of the copy in memory)
    world = await dbState(pool);
    const m = world.mandates.find((x) => x.importer === "gorizont" && x.broker === "tpartner" && x.state === "active")!;
    const had = world.shipments.filter((s) => s.importer === "gorizont" && s.broker === "tpartner" && !s.cancelled && !["filed", "approved", "released"].includes(s.declaration.state)).length;
    expect(had).toBeGreaterThan(0);
    await both(seat("broker", "tpartner", "p-orlov"), "endMandate", [m.id]);
    expect(world.shipments.filter((s) => s.importer === "gorizont" && s.broker === "tpartner" && !s.cancelled && !["filed", "approved", "released"].includes(s.declaration.state))).toHaveLength(0);
  });
});
