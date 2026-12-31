import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Pool } from "pg";
import { resetEnv, setEnv } from "@core/env";
import { addsFor, agencyDecides, approveBlockers, outcomeBlockers, outOfOrder, prepareBlockers, submitBlockers, unrecorded } from "@core/procedure";
import type { Blocker } from "@core/refuse";
import type { Shipment, State, Ws } from "@core/types";
import { execute, type Caller } from "../src/core/execute";
import { FX_CBR, setRates } from "@core/tariff";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { loadScenario, scenarioState } from "../src/core/fixtures";
import { freshDb } from "./db";
import { dtNo } from "./form";
import { dbState } from "./state";
import { deltaHolds, everyone } from "./delta";
import type { Viewer } from "../src/core/projection";
import { CUSTOMS, OPERATOR } from "@core/gov";
import { withProducts } from "./products";

// The import's procedure (core procedure.ts), as the real product runs it: a food import by road from Türkiye.
// Before each step, what the procedure has to say about it: who may not take it and what the record can't hold are
// refused with the reason (409, logged as refused); what is only still open is a flag, which the person taking the step
// may go past (a second file does, and the file records it). The steps are taken in Russia's order: the supplier's
// documents, released by the importer to its broker; the declaration prepared, then approved by an authorised signatory,
// Sila's last step on the file. The broker files it in the customs system; Rosselkhoznadzor decides on the goods in its own system and may
// note its outcome on its desk in Sila, with its reference.

let pool: Pool, close: () => Promise<void>;
const seat = (ws: Ws, org: string, person: string): Caller =>
  ({ kind: "seat", userId: "00000000-0000-0000-0000-000000000000", sessionId: "test", ws, actor: { org, person } });
const IMP = seat("trade", "dalprodukt", "p-slebedev");
const CLERK = seat("broker", "tpartner", "p-kozlova");
const LICENSED = seat("broker", "tpartner", "p-orlov");
const Rosselkhoznadzor = seat("agency", "rsn", "p-belova");
let FILE = "", supplier: Caller;
let k = 0;
/** each step's parties, whose screens are brought up to date from the files it changed (delta.ts) */
let viewers: Viewer[] = [];
const run = async (c: Caller, name: string, args: unknown[]) => deltaHolds(pool, [...viewers, ...await everyone(pool)], () => execute(pool, c, name as never, args, `p${k++}`));
/** the step is refused, with this code (and nothing changes) */
async function refused(c: Caller, name: string, args: unknown[], code: string) {
  const before = JSON.stringify(await file());
  await expect(run(c, name, args)).rejects.toMatchObject({ status: 409, code: "refused", refused: code });
  expect(JSON.stringify(await file())).toBe(before);
}
/** what is still open before a step, which its taker may go past: the flags' codes */
const open = (bs: Blocker[]) => { expect(bs.every((b) => b.flag), JSON.stringify(bs.filter((b) => !b.flag).map((b) => b.code))).toBe(true); return bs.map((b) => b.code); };
const file = async (): Promise<Shipment> => (await dbState(pool)).shipments.find((s) => s.id === FILE)!;
const item = async (type: string) => (await file()).checklist.find((i) => i.type === type)!;
const day = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString();
const pdf = (n: string) => ({ name: `${n}.pdf`, size: 40_000, sha256: n.padEnd(64, "0").replace(/[^0-9a-f]/g, "a").slice(0, 64) });

beforeAll(async () => {
  resetEnv();
  ({ pool, close } = await freshDb());
  installServerEnv();
  // (the agencies on Sila and their own acts, and what follows the filing: built for later, off in the MVP: env.ts)
  setEnv({ agenciesAct: true, agencies: true, afterFiling: true });
  loadTariffFile(tariffPath());
  // (the server's rate feed: without the Bank of Russia's rate no declaration is signed, DT-10)
  setRates({ USD: 80, EUR: 92 }, { date: "2026-10-01", source: FX_CBR });
  await loadScenario(pool, "demo");
  const one = async (org: string) => (await pool.query<{ id: string }>(`select id from people where org = $1 and not "left" order by id limit 1`, [org])).rows[0].id;
  viewers = [
    { kind: "seat", ws: "trade", org: "dalprodukt", person: "p-slebedev" }, { kind: "seat", ws: "broker", org: "tpartner", person: "p-kozlova" },
    { kind: "seat", ws: "broker", org: "tpartner", person: "p-orlov" }, { kind: "seat", ws: "agency", org: "rsn", person: "p-belova" },
    { kind: "seat", ws: "customs", org: CUSTOMS, person: await one(CUSTOMS) }, { kind: "seat", ws: "admin", org: OPERATOR, person: await one(OPERATOR) },
  ];
});
afterAll(async () => { await close(); });

describe("a food import by land, step by step", () => {
  it("the importer opens the file: Rosselkhoznadzor's release is in Rosselkhoznadzor's own system, not on the checklist", async () => {
    // arriving before it leaves: refused
    await expect(run(IMP, "createShipment", [withProducts({ mode: "land", country: "TR", locode: "TRMER", post: "verkhny_lars",
      etd: day(3), eta: day(1), exporter: "toros", broker: "tpartner", currency: "USD", incoterm: "DAP", codes: ["0401201101"], share: true })])).rejects.toMatchObject({ status: 409, refused: "dates_order" });
    FILE = (await run(IMP, "createShipment", [withProducts({ mode: "land", country: "TR", locode: "TRMER", post: "verkhny_lars",
      etd: day(1), eta: day(3), exporter: "toros", broker: "tpartner", currency: "USD", incoterm: "DAP", share: true,
      lines: [{ desc: { en: "UHT milk 1 L, full cream", ru: "Молоко питьевое ультрапастеризованное 1 л, жирное" }, hs: "0401109000", qty: 24000, unit: "L", unitPrice: 3.2, value: 76800, netKg: 24720, grossKg: 26400, packages: 2000, origin: "TR" }] })])).result as string;
    // the importer signs its broker's appointment for this shipment
    await run(IMP, "appointBroker", ["tpartner", true, FILE]);
    // and the broker takes the shipment on
    await run(LICENSED, "acceptShipment", [FILE]);
    // and its administrator, who took it on, names its declarant on it: the file is hers to prepare (c106)
    await run(LICENSED, "assignFile", [FILE, "p-kozlova"]);
    const s = await file();
    expect(s.checklist.map((i) => i.type)).not.toContain("FOOD");
    expect(s.checklist.map((i) => i.type)).not.toContain("PRE");
    // the exporting country's veterinary certificate (Решение КТС № 317, п. 3.8)
    expect(s.checklist.map((i) => i.type)).toContain("VET");
    const req = (await dbState(pool)).requests.find((r) => r.shipment === FILE && r.to === "toros")!;
    supplier = { kind: "link", requestId: req.id, shipment: FILE, actor: { org: "toros", person: "p-demir" } };
  });

  it("what has nothing to act on is refused; what is only early is said, and left to whoever takes the step", async () => {
    // nothing prepared to approve: refused
    await refused(LICENSED, "approveDeclaration", [FILE], "not_prepared");
    // and nobody sends what isn't theirs: the broker may add the supplier's paper received outside Sila, never the importer's
    await refused(CLERK, "submitDocument", [FILE, (await item("MANDATE")).key, pdf("mandate"), null, null, { number: "X" }], "not_yours");
    expect(addsFor(await dbState(pool), await file(), CLERK.actor, await item("INV"))).toBe(true);
    // early, and the taker's call: the declaration before its documents, Rosselkhoznadzor's outcome before the goods are here
    const st = await dbState(pool), f = await file();
    expect(open(prepareBlockers(st, f, CLERK.actor))).toContain("missing");
    // (and before the broker has declared them: the agency decides on the declaration)
    expect(open(outcomeBlockers(st, f, "rsn", "RSN-REL-1"))).toEqual(["not_arrived", "not_declared"]);
  });

  it("the supplier's documents reach the importer; the broker prepares once the importer releases them", async () => {
    const send = async (type: string, entered: Record<string, unknown>) => run(supplier, "submitDocument", [FILE, (await item(type)).key, pdf(type.toLowerCase()), null, null, entered]);
    await refused(supplier, "submitDocument", [FILE, (await item("INV")).key, pdf("inv"), null, null, {}], "no_number");
    await send("INV", { number: "TGS-INV-26-3301", date: day(0), currency: "USD", incoterm: "DAP Moscow", total: 76800,
      lines: [{ desc: { en: "UHT milk 1 L, full cream", ru: "Молоко питьевое ультрапастеризованное 1 л, жирное" }, hs: "0401109000", qty: 24000, unit: "L", unitPrice: 3.2, value: 76800, netKg: 24720, grossKg: 26400, packages: 2000, origin: "TR" }] });
    await send("PL", { number: "TGS-PL-26-3301", packages: 2000, grossKg: 26400, netKg: 24720,
      lines: [{ desc: { en: "UHT milk 1 L, full cream" }, hs: "", qty: 24000, unit: "L", unitPrice: 0, value: 0, netKg: 24720, grossKg: 26400, packages: 2000, origin: "", batch: "NFI-B-3301", expires: day(180) }] });
    // Rosselkhoznadzor's import permit, which every controlled good needs (Решение КТС № 317, Положение, п. 6.1): the
    // importer has it before the exporting country's veterinary service certifies the consignment against it
    const permit = (await file()).checklist.find((i) => i.type === "IMPPERMIT" && i.owner === "dalprodukt");
    expect(permit).toBeDefined();
    await run(IMP, "submitDocument", [FILE, permit!.key, pdf("imppermit"), null, null, { number: "RSN-IP-26-3301", date: day(-30), validUntil: day(300), issuingBody: "Rosselkhoznadzor" }]);
    await send("VET", { number: "TR-VC-26-77120", issuingBody: "Ministry of Agriculture and Forestry of the Republic of Türkiye", date: day(0), verifyRef: "TR-77120-QK",
      covers: { packages: 2000, netKg: 24720, batches: ["NFI-B-3301"] } });
    // (the certificate of origin goods on the list of ПП № 778 ask whatever their origin, В-07: milk is on it)
    await send("COO", { number: "TR-CO-26-3301", date: day(0), issuedIn: "TR", issuingBody: "Union of Chambers and Commodity Exchanges of Türkiye",
      lines: [{ desc: { en: "UHT milk 1 L, full cream" }, hs: "040110", qty: 0, unit: "L", unitPrice: 0, value: 0, netKg: 0, grossKg: 0, packages: 0, origin: "TR" }] });
    if ((await file()).checklist.some((i) => i.type === "CMR" && i.owner === "toros")) await send("CMR", { number: "CMR-TR-26-4410", plate: "33 TR 731", date: day(1), consignee: "dalprodukt", packages: 2000, grossKg: 26400 });
    // the importer's own: the foreign trade contract, and the conformity document a technical regulation asks (ТК ЕАЭС ст. 108)
    for (const it of (await file()).checklist.filter((i) => i.owner === "dalprodukt" && ["CONTRACT", "DOCONF", "COC"].includes(i.type) && !i.doc))
      await run(IMP, "submitDocument", [FILE, it.key, pdf(it.type.toLowerCase()), null, null, { number: it.type === "COC" ? "ЕАЭС RU С-TR.АБ12.В.03301/26" : it.type === "DOCONF" ? "ЕАЭС N RU Д-TR.РА01.В.03301/26" : `${it.type}-26-3301`, date: day(-20), validUntil: day(700), issuingBody: it.type === "IMPPERMIT" ? "Rosselkhoznadzor" : "Dalprodukt LLC", ...(it.type === "DOCONF" ? { basis: "own" } : {}) }]);
    // the importer's papers, uploaded as files
    for (const [t, n] of [["CR", "1127847377514"], ["SIG", "SIG-2026-38810"]] as const)
      await run(IMP, "addPaper", [t, pdf(t.toLowerCase()), { number: n, validUntil: day(300) }]);
    // the broker appointed on the file has each document as it comes in, without the importer forwarding it (the owner,
    // 21 December, answer 18)
    expect(open(prepareBlockers(await dbState(pool), await file(), CLERK.actor))).not.toContain("not_released");
    const docs = (await file()).checklist.filter((i) => i.doc && ["toros", "dalprodukt"].includes(i.owner)).map((i) => i.doc!);
    // sent on: the file reaches the post and Rosselkhoznadzor with them
    await run(IMP, "releaseDocuments", [FILE, ["tpartner", "fts", "rsn"], docs]);
    // nothing is left before the declaration
    const left = prepareBlockers(await dbState(pool), await file(), CLERK.actor);
    expect(left, JSON.stringify(left.map((b) => b.reason.en))).toEqual([]);
    await run(CLERK, "prepareDeclaration", [FILE]);
    expect((await file()).declaration.state).toBe("draft");
    // by road, the broker states the preliminary information's number (box 44) before signing (the owner, 21 December)
    await run(CLERK, "stateDeclarationBoxes", [FILE, { preNo: "RU/" + day(0).slice(8, 10) + day(0).slice(5, 7) + day(0).slice(2, 4) + "/000000123" }]);
  });

  it("only an authorised signatory approves; approved, the file is declared and Sila's part ends", async () => {
    // the truck reaches the border while the declaration is with the authorised signatory
    await run(IMP, "updateDates", [FILE, day(-1), day(-0.01)]);
    await refused(CLERK, "approveDeclaration", [FILE], "not_licensed");
    await run(LICENSED, "approveDeclaration", [FILE]);
    const s = await file();
    expect(s.declaration).toMatchObject({ state: "approved", approvedBy: "p-orlov" });
    await refused(LICENSED, "approveDeclaration", [FILE], "already_approved");
    // declared: its details stay as declared, and nothing more is asked of anyone on it
    await refused(IMP, "cancelShipment", [FILE, "Changed our mind"], "declared");
    // (its dates still move until the goods are released: the truck may yet come early or late, D241)
    await run(IMP, "updateDates", [FILE, day(-1), day(-0.005)]);
    // the importer and the broker are told, with the declaration sheet to file from
    const st = await dbState(pool);
    expect(st.notices.some((n) => n.org === "dalprodukt" && n.href.includes(FILE) && /^Declaration approved ·/.test(n.title.en))).toBe(true);
  });

  it("Rosselkhoznadzor notes the outcome it gave in its own system, on its desk, with its reference", async () => {
    // it decides on the declaration the customs system has: approved in Sila, it isn't filed yet
    expect(open(outcomeBlockers(await dbState(pool), await file(), "rsn", "RSN-LAB-26-1"))).toEqual(["not_declared"]);
    await run(CLERK, "recordFiled", [FILE, dtNo({ post: "verkhny_lars" }, "0041877")]);
    expect(open(outcomeBlockers(await dbState(pool), await file(), "rsn", "RSN-LAB-26-1"))).toEqual([]);
    await run(Rosselkhoznadzor, "recordOutcome", [FILE, "quarantine", "RSN-LAB-26-1", "Held for laboratory tests: Listeria monocytogenes suspected"]);
    // held in quarantine isn't its decision on the import: Rosselkhoznadzor still decides
    expect(agencyDecides(await file(), "rsn")).toBe(true);
    await refused(Rosselkhoznadzor, "recordOutcome", [FILE, "released", " "], "no_reference");
    await run(Rosselkhoznadzor, "recordOutcome", [FILE, "released", "RSN-LAB-26-2"]);
    expect((await file()).agencies?.rsn?.outcome).toMatchObject({ kind: "released", ref: "RSN-LAB-26-2" });
    expect(agencyDecides(await file(), "rsn")).toBe(false);
    await refused(Rosselkhoznadzor, "recordOutcome", [FILE, "destroy", "RSN-LAB-26-3"], "already_decided");
    // taken in turn, nothing was gone past
    expect((await file()).wentAhead).toBeUndefined();
  });

  it("every refusal is in the command log with its reason", async () => {
    const { rows } = await pool.query<{ name: string; result: { code: string; reason: { en: string; } } }>("select name, result from commands where status = 'refused' order by created_at");
    expect(rows.length).toBeGreaterThan(8);
    expect(rows.find((r) => r.result.code === "not_licensed")).toMatchObject({ name: "approveDeclaration", result: { reason: { en: expect.stringMatching(/authorised signatory/) } } });
    // the same command sent again (its key) is refused again, without running
    const again = await pool.query<{ id: string; result: { code: string } }>("select id, result from commands where status = 'refused' and name = 'approveDeclaration' limit 1");
    const key = again.rows[0].id.split(":").slice(1).join(":");
    await expect(execute(pool, CLERK, "approveDeclaration", [FILE], key)).rejects.toMatchObject({ status: 409, refused: again.rows[0].result.code });
  });

  it("what the commands left on record is in the procedure's order, step after step", async () => {
    expect(outOfOrder(await dbState(pool)).filter((x) => x.shipment === FILE)).toEqual([]);
  });
});

describe("going ahead past what is still open", () => {
  let AHEAD = "";
  const ahead = async (): Promise<Shipment> => (await dbState(pool)).shipments.find((s) => s.id === AHEAD)!;
  it("the broker prepares while the supplier's documents aren't in: the step is taken, and the file says what was open", async () => {
    AHEAD = (await run(IMP, "createShipment", [withProducts({ mode: "land", country: "TR", locode: "TRMER", post: "verkhny_lars",
      etd: day(2), eta: day(4), exporter: "toros", broker: "tpartner", currency: "USD", incoterm: "DAP", share: true,
      lines: [{ desc: { en: "Dried apricots, 5 kg cartons" }, hs: "0813100000", qty: 8000, unit: "kg", unitPrice: 4, value: 32000, netKg: 8000, grossKg: 8600, packages: 1600, origin: "TR" }] })])).result as string;
    await run(IMP, "appointBroker", ["tpartner", true, AHEAD]);
    await run(LICENSED, "acceptShipment", [AHEAD]);
    await run(LICENSED, "assignFile", [AHEAD, "p-kozlova"]);
    const before = open(prepareBlockers(await dbState(pool), await ahead(), CLERK.actor));
    expect(before).toContain("missing");
    await run(CLERK, "prepareDeclaration", [AHEAD]);
    const s = await ahead();
    expect(s.declaration.state).toBe("draft");
    expect(s.wentAhead).toEqual([expect.objectContaining({ step: "prepare", org: "tpartner", by: "p-kozlova", open: expect.arrayContaining([expect.objectContaining({ code: "missing" })]) })]);
    expect(s.wentAhead![0].open.map((x) => x.code)).toEqual(before);
    expect(s.events.at(-1)!.action.en).toMatch(/^Went ahead with this still open: The commercial invoice isn't in yet/);
  });

  it("Rosselkhoznadzor notes its outcome before the goods are here: its call, recorded the same way", async () => {
    // the supplier's invoice in and sent on: the file reaches Rosselkhoznadzor
    const req = (await dbState(pool)).requests.find((r) => r.shipment === AHEAD && r.to === "toros")!;
    const sup = { kind: "link" as const, requestId: req.id, shipment: AHEAD, actor: { org: "toros", person: "p-demir" } };
    await run(sup, "submitDocument", [AHEAD, (await ahead()).checklist.find((i) => i.type === "INV")!.key, pdf("inv-ahead"), null, null, { number: "TGS-INV-26-3302", date: day(0), currency: "USD", incoterm: "DAP Moscow", total: 32000,
      lines: [{ desc: { en: "Dried apricots, 5 kg cartons" }, hs: "0813100000", qty: 8000, unit: "kg", unitPrice: 4, value: 32000, netKg: 8000, grossKg: 8600, packages: 1600, origin: "TR" }] }]);
    await run(IMP, "releaseDocuments", [AHEAD, ["rsn"], [(await ahead()).checklist.find((i) => i.type === "INV")!.doc!]]);
    await run(Rosselkhoznadzor, "recordOutcome", [AHEAD, "released", "RSN-REL-26-0077"]);
    const s = await ahead();
    expect(s.agencies?.rsn?.outcome?.ref).toBe("RSN-REL-26-0077");
    expect(s.wentAhead!.find((w) => w.step === "outcome:rsn")!.open.map((x) => x.code)).toEqual(["not_arrived", "not_declared"]);
  });

  it("what was gone past is on record with who went ahead: nothing on this file is unaccounted for", async () => {
    const st = await dbState(pool);
    const here = outOfOrder(st).filter((x) => x.shipment === AHEAD);
    expect([...new Set(here.map((x) => x.code))].sort()).toEqual(["outcome_before_arrival", "prepared_without"]);
    expect(unrecorded(st)).toEqual([]);
  });
});

describe("the record held to the procedure", () => {
  it("the demo's seed and the base every deployment starts from hold nothing out of order", () => {
    expect(outOfOrder(scenarioState("demo"))).toEqual([]);
    expect(outOfOrder(scenarioState("base"))).toEqual([]);
  });

  it("a step on record before its time is found, by what the record holds and when", () => {
    const st = scenarioState("demo");
    const s = st.shipments.find((x) => x.id === "SF-26-0353")!;
    // approved without an authorised signatory, and before it was prepared; arriving before it left
    s.declaration = { state: "approved", preparedAt: new Date(Date.now() - 86_400_000).toISOString(), approvedAt: new Date(Date.now() - 2 * 86_400_000).toISOString() };
    s.etd = new Date(Date.now() + 5 * 86_400_000).toISOString(); s.eta = new Date(Date.now() + 2 * 86_400_000).toISOString();
    // Rosselkhoznadzor's outcome noted before the goods were here
    for (const i of s.checklist) if (i.type === "DO") { i.doc = undefined; i.state = "to_submit"; }
    // and prepared while a document it is made from was still out (the delivery order isn't one: it is filed against)
    for (const i of s.checklist) if (i.type === "PL") { i.doc = undefined; i.state = "to_submit"; }
    s.agencies = { rsn: { views: [], outcome: { kind: "released", ref: "RSN-REL-9", by: "p-belova", at: new Date().toISOString() } } };
    const codes = (xs: { shipment: string; code: string }[]) => [...new Set(xs.filter((x) => x.shipment === s.id).map((x) => x.code))].sort();
    // prepared while documents were still out, too
    const found = ["approved_before_prepared", "approved_unsigned", "dates_order", "outcome_before_arrival", "prepared_without"];
    expect(codes(outOfOrder(st))).toEqual(found);
    // none of it went through the actions: no record of anyone going ahead
    expect(codes(unrecorded(st))).toEqual(found);
    // a record that someone went ahead accounts for a step past a flag, never for what the record can't hold
    s.wentAhead = [{ step: "outcome:rsn", at: new Date().toISOString(), org: "rsn", by: "p-belova", open: [] }, { step: "prepare", at: new Date().toISOString(), org: s.broker!, by: "p-kozlova", open: [] }];
    expect(codes(unrecorded(st))).toEqual(["approved_before_prepared", "approved_unsigned", "dates_order"]);
  });
});

describe("the rest of the procedure, from the rules", () => {
  let st: State;
  beforeAll(async () => { st = await dbState(pool); });

  it("an agency decides until its own outcome; holding the goods in quarantine isn't one", () => {
    const s = structuredClone(st.shipments.find((x) => x.id === FILE)!);
    s.agencies = { rsn: { views: [] } };
    expect(agencyDecides(s, "rsn")).toBe(true);
    s.agencies.rsn.outcome = { kind: "quarantine", ref: "RSN-LAB-1", by: "p-belova", at: new Date().toISOString() };
    expect(agencyDecides(s, "rsn")).toBe(true);
    s.agencies.rsn.outcome = { kind: "reexport", ref: "RPN-RX-1", by: "p-belova", at: new Date().toISOString() };
    expect(agencyDecides(s, "rsn")).toBe(false);
  });

  it("every refusal has its reason in English and Russian", () => {
    const s = structuredClone(st.shipments.find((x) => x.id === FILE)!);
    s.declaration = { state: "not_ready" };
    s.eta = new Date(Date.now() + 3 * 86_400_000).toISOString();
    for (const it of s.checklist) { it.state = "to_submit"; it.doc = undefined; }
    const inv = s.checklist.find((i) => i.type === "INV")!;
    for (const b of [...prepareBlockers(st, s, CLERK.actor), ...approveBlockers(st, s, CLERK.actor), ...outcomeBlockers(st, s, "rsn", " "), ...submitBlockers(st, s, CLERK.actor, inv)]) {
      expect(b.reason.en.trim().length, b.code).toBeGreaterThan(5);
      expect(b.reason.ru ?? "", b.code).toMatch(/[А-Яа-яЁё]/);
    }
  });
});
