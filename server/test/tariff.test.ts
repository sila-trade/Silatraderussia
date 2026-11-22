import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Pool } from "pg";
import { resetEnv } from "@core/env";
import type { Shipment, Ws } from "@core/types";
import { execute, systemCaller, type Caller } from "../src/core/execute";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { loadScenario } from "../src/core/fixtures";
import { freshDb } from "./db";
import { dbState } from "./state";
import fs from "node:fs";
import { goodsName, setTariff, tariffLines, type TariffData } from "@core/tariff";
import { deltaHolds, everyone } from "./delta";

// The supplier's invoice decides the approvals: once its codes are all lines of Kuwait's tariff, the file gets the
// releases they call for and loses the open ones they don't, the supplier's request follows, and the supplier hears of
// what it now also owes. Run through the server as the product runs it: the importer opens the file with what it
// knows, the supplier sends its invoice through its link with the lines as printed on it.

let pool: Pool, close: () => Promise<void>;
const seat = (ws: Ws, org: string, person: string): Caller =>
  ({ kind: "seat", userId: "00000000-0000-0000-0000-000000000000", sessionId: "test", ws, actor: { org, person } });
let k = 0;
// (every step: each company's screen brought up to date from the files it changed is its screen read again; delta.ts)
const run = async (c: Caller, name: string, args: unknown[]) => deltaHolds(pool, await everyone(pool), () => execute(pool, c, name as never, args, `t${k++}`));
const day = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString();
const pdf = (n: string) => ({ name: `${n}.pdf`, size: 40_000, sha256: n.padEnd(64, "0").replace(/[^0-9a-f]/g, "a").slice(0, 64) });
const fileOf = async (id: string): Promise<Shipment> => (await dbState(pool)).shipments.find((s) => s.id === id)!;
const types = (s: Shipment) => s.checklist.map((i) => i.type);
/** the supplier, through the link of its open request on the file */
async function supplierOf(id: string, org: string, person: string): Promise<Caller> {
  const req = (await dbState(pool)).requests.find((r) => r.shipment === id && r.to === org && r.state === "open")!;
  return { kind: "link", requestId: req.id, shipment: id, actor: { org, person } };
}
const line = (en: string, ar: string, hs: string, qty: number, unit: string, unitPrice: number, netKg: number, grossKg: number, packages: number, origin: string) =>
  ({ desc: { en, ar }, hs, qty, unit, unitPrice, value: Math.round(qty * unitPrice * 100) / 100, netKg, grossKg, packages, origin });

beforeAll(async () => {
  resetEnv();
  ({ pool, close } = await freshDb());
  installServerEnv();
  loadTariffFile(tariffPath());
  await loadScenario(pool, "demo");
});
afterAll(async () => { await close(); });

describe("the supplier's invoice decides the approvals", () => {
  it("the invoice's codes for dates add the plant releases the importer's line didn't call for", async () => {
    // the importer picked the date molasses line: the health certificate alone (PAFN releases it in its own system)
    const id = (await run(seat("trade", "dhow", "p-saud"), "createShipment", [{ mode: "land", country: "SA",
      locode: "SARUH", post: "pogranichny", etd: day(2), eta: day(4), exporter: "najd", broker: "mirqab", currency: "SAR", incoterm: "DAP", codes: ["200989110000"], share: false }])).result as string;
    const before = await fileOf(id);
    expect(types(before)).toEqual(expect.arrayContaining(["HEALTH"]));
    expect(types(before)).not.toContain("FOOD");
    expect(types(before)).not.toContain("PHYTO");
    const supplier = await supplierOf(id, "najd", "p-qahtani");
    await run(supplier, "submitDocument", [id, before.checklist.find((i) => i.type === "INV")!.key, pdf("inv-dates"), null, null, {
      number: "NFI-INV-26-4410", date: day(0), currency: "SAR", incoterm: "DAP Kuwait",
      lines: [line("Khalas dates, fresh, 5 kg cartons", "تمر خلاص طازج، كراتين 5 كغ", "080410290000", 12000, "kg", 9.5, 12000, 13200, 2400, "SA"),
        line("Date molasses, 1 kg jars", "دبس تمر، عبوات 1 كغ", "200989110000", 4000, "kg", 7, 4000, 4900, 400, "SA")] }]);
    const st = await dbState(pool), s = st.shipments.find((x) => x.id === id)!;
    // the invoice's lines are the goods now, and the tariff's agencies follow them
    expect(s.lines.map((l) => l.hs)).toEqual(["080410290000", "200989110000"]);
    expect(s.category).toBe("food");
    expect(types(s)).toEqual(expect.arrayContaining(["HEALTH", "PHYTO", "PAAF"]));
    // (naming no agency in the MVP: env.ts agencies)
    expect(s.events.map((e) => e.action.en)).toEqual(expect.arrayContaining(["Added from Kuwait's tariff: Phytosanitary certificate"]));
    // what the supplier owes of them is on its request, and it is told
    const owed = s.checklist.filter((i) => i.owner === "najd" && ["PHYTO", "HEALTH"].includes(i.type)).map((i) => i.key);
    expect(owed.length).toBeGreaterThan(0);
    const req = st.requests.find((r) => r.shipment === id && r.to === "najd")!;
    expect(req.keys).toEqual(expect.arrayContaining(owed));
    expect(st.mails.some((m) => m.to === "najd" && /^Also needed: Phytosanitary certificate/.test(m.subject.en))).toBe(true);
  });

  it("an invoice coding its goods differently leaves the file's code until the line is reclassified; then the inspection report the old code called for drops", async () => {
    // the importer opened the file with the code it had, an oven's, and asked for the inspection report KUCAS clears it on
    const id = (await run(seat("trade", "sahara", "p-hamad"), "createShipment", [{ mode: "sea", country: "TR",
      locode: "TRALI", post: "novorossiysk", etd: day(3), eta: day(17), exporter: "izmir", broker: "mirqab", currency: "USD", incoterm: "CFR Shuaiba", share: false,
      codes: ["851660000001"], value: 42000, payment: "open", asked: ["G-KTIR"] }])).result as string;
    const before = await fileOf(id);
    expect(types(before)).toEqual(expect.arrayContaining(["KTIR"]));
    const supplier = await supplierOf(id, "izmir", "p-emre");
    // on open account the supplier's proforma comes first; the rest of what it owes is asked of it once that is in
    await run(supplier, "submitDocument", [id, "PROFORMA", pdf("pf-kitchen"), null, null, { number: "ISP-PF-26-0961", date: day(0), currency: "USD", total: 42000, payBank: "Ziraat Bankasi", payBic: "TCZBTR2A", payAccount: "TR33 0006 1005 1978 6457 8413 26",
      lines: [line("Stainless-steel cookware sets, 10 pieces", "أطقم أواني طبخ من الصلب المقاوم للصدأ، 10 قطع", "", 3000, "set", 14, 21000, 23400, 600, "TR")] }]);
    expect((await dbState(pool)).requests.find((r) => r.shipment === id && r.to === "izmir")!.keys)
      .toEqual(expect.arrayContaining(before.checklist.filter((i) => i.type === "KTIR" && i.owner === "izmir").map((i) => i.key)));
    // the invoice: pots and pans of stainless steel, no oven among them
    await run(supplier, "submitDocument", [id, before.checklist.find((i) => i.type === "INV")!.key, pdf("inv-kitchen"), null, null, {
      number: "ISP-INV-26-0961", date: day(0), currency: "USD", incoterm: "CFR Shuaiba", payBank: "Ziraat Bankasi", payBic: "TCZBTR2A", payAccount: "TR33 0006 1005 1978 6457 8413 26",
      lines: [line("Stainless-steel cookware sets, 10 pieces", "أطقم أواني طبخ من الصلب المقاوم للصدأ، 10 قطع", "732393000000", 3000, "set", 14, 21000, 23400, 600, "TR")] }]);
    // the invoice doesn't reclassify the file: its line keeps the file's code, and the declared check shows the difference
    const coded = await fileOf(id);
    expect(coded.lines.map((l) => l.hs)).toEqual(["851660000001"]);
    expect(coded.lines[0].desc.en).toBe("Stainless-steel cookware sets, 10 pieces");
    // (flagged for the importer and its broker, whose classification it is, and nothing sent back: the owner, 8 November)
    expect(coded.checks.find((c) => c.key === "declared")).toMatchObject({ state: "warn", detail: { en: expect.stringMatching(/HS 851660 on the file, 732393 on/) } });
    expect(coded.checklist.find((i) => i.type === "INV")!.state).toBe("checked");
    expect(types(coded)).toContain("KTIR");
    // a new code for each of the invoice's lines, or none
    await expect(run(seat("trade", "sahara", "p-hamad"), "correctDetails", [id, { codes: ["732393000000", "851660000001"] }])).rejects.toMatchObject({ status: 409, refused: "invoice_lists_goods" });
    // the importer gives the line its code: the file follows it
    await run(seat("trade", "sahara", "p-hamad"), "correctDetails", [id, { codes: ["732393000000"] }]);
    const st = await dbState(pool), s = st.shipments.find((x) => x.id === id)!;
    expect(s.lines.map((l) => l.hs)).toEqual(["732393000000"]);
    expect(s.lines[0].desc.en).toBe("Stainless-steel cookware sets, 10 pieces");
    expect(s.checks.find((c) => c.key === "declared")?.state).not.toBe("fail");
    expect(types(s)).not.toContain("KTIR");
    expect(s.events.map((e) => e.action.en)).toEqual(expect.arrayContaining([expect.stringMatching(/^Details corrected: goods/)]));
    // and nobody is asked for it any more
    const dropped = before.checklist.filter((i) => ["COC", "KTIR"].includes(i.type)).map((i) => i.key);
    for (const r of st.requests.filter((x) => x.shipment === id)) expect(r.keys.filter((x) => dropped.includes(x))).toEqual([]);
  });
});

describe("a new version of Kuwait's tariff", () => {
  it("reaches the files not yet declared: what their lines no longer call for leaves them, once per version", async () => {
    const IMP = seat("trade", "dhow", "p-saud");
    const id = (await run(IMP, "createShipment", [{ mode: "land", country: "SA", locode: "SARUH", post: "pogranichny", etd: day(2), eta: day(4), exporter: "najd", broker: "mirqab",
      currency: "SAR", incoterm: "DAP", codes: ["080410290000"], share: false }])).result as string;
    const phyto = (await fileOf(id)).checklist.find((i) => i.type === "PHYTO")!.key;
    // the dates line no longer calls for any agency's release
    const d = JSON.parse(fs.readFileSync(tariffPath(), "utf8")) as TariffData;
    d.lines.find((l) => l[0] === "080410290000")![5] = [];
    setTariff(d);
    try {
      const out = await execute(pool, systemCaller("system"), "retariffFiles", [], "retariff-files:test-v2");
      expect(Number(out.result)).toBeGreaterThan(0);
      const s = await fileOf(id);
      expect(types(s)).not.toContain("PHYTO");
      expect(s.events.map((e) => e.action.en)).toEqual(expect.arrayContaining([expect.stringMatching(/^No longer needed: Phytosanitary certificate/)]));
      // the supplier is no longer asked for it
      expect((await dbState(pool)).requests.filter((r) => r.shipment === id).flatMap((r) => r.keys)).not.toContain(phyto);
      // and the same version again changes nothing
      expect((await execute(pool, systemCaller("system"), "retariffFiles", [], "retariff-files:test-v2")).replay).toBeTruthy();
    } finally { loadTariffFile(tariffPath()); }
  });
});

describe("the goods are their lines in Kuwait's tariff", () => {
  const IMP = seat("trade", "dhow", "p-saud");
  const base = { mode: "land", country: "SA", locode: "SARUH", post: "pogranichny", etd: day(2), eta: day(4), exporter: "najd", broker: "mirqab", currency: "SAR", incoterm: "DAP", share: false };

  it("opens a file only for goods picked from the tariff, and never for prohibited ones", async () => {
    await expect(run(IMP, "createShipment", [base])).rejects.toMatchObject({ status: 409, refused: "goods_from_tariff" });
    // twelve digits that aren't a line of it
    await expect(run(IMP, "createShipment", [{ ...base, codes: ["999999999999"] }])).rejects.toMatchObject({ status: 409, refused: "goods_from_tariff" });
    // fruit preparations containing added spirit: prohibited
    await expect(run(IMP, "createShipment", [{ ...base, codes: ["200899100000"] }])).rejects.toMatchObject({ status: 409, refused: "prohibited" });
  });

  it("names the goods and decides their kind from the tariff, whatever the browser sends", async () => {
    const id = (await run(IMP, "createShipment", [{ ...base, goods: { en: "Tyres", ar: "إطارات" }, category: "general", codes: ["040120910000", "080410290000"] }])).result as string;
    const s = await fileOf(id);
    expect(s.goods.en).toBe("Long-life milk and dried dates");
    expect(s.goods.ar).not.toBe(s.goods.en);
    expect(s.category).toBe("food");
    expect(s.lines.map((l) => l.hs)).toEqual(["040120910000", "080410290000"]);
    // the health certificate for both, and PAAF's for the dates
    expect(types(s)).toEqual(expect.arrayContaining(["HEALTH", "PHYTO"]));
  });

  it("corrects the goods as tariff lines, with the approvals following, until the invoice lists them", async () => {
    const id = (await run(IMP, "createShipment", [{ ...base, codes: ["200989110000"] }])).result as string;
    expect(types(await fileOf(id))).not.toContain("PHYTO");
    await expect(run(IMP, "correctDetails", [id, { codes: ["200899100000"] }])).rejects.toMatchObject({ refused: "prohibited" });
    await run(IMP, "correctDetails", [id, { codes: ["200989110000", "080410290000"] }]);
    const s = await fileOf(id);
    expect(s.lines.map((l) => l.hs)).toEqual(["200989110000", "080410290000"]);
    expect(types(s)).toContain("PHYTO");
    expect(s.events.map((e) => e.action.en)).toEqual(expect.arrayContaining([expect.stringMatching(/^Details corrected: goods/)]));
    // the parties are told what changed, from what to what
    const told = (await pool.query<{ data: { to: string; subject: { en: string }; lines?: { en: string }[] } }>("select data from mails where data->>'shipment' = $1", [id])).rows.map((r) => r.data).filter((m) => /corrected the shipment.s details · /.test(m.subject.en));
    expect(told.find((m) => m.to === "najd")?.lines?.map((l) => l.en)).toEqual([`Goods: ${goodsName(tariffLines([{ hs: "200989110000" }])!).en} → ${s.goods.en}`]);
    // the supplier's invoice lists the goods: from then on they are its lines, one code for each
    const supplier = await supplierOf(id, "najd", "p-qahtani");
    await run(supplier, "submitDocument", [id, s.checklist.find((i) => i.type === "INV")!.key, pdf("inv-molasses"), null, null, {
      number: "NFI-INV-26-4471", date: day(0), currency: "SAR", incoterm: "DAP Kuwait",
      lines: [line("Date molasses, 1 kg jars", "دبس تمر، عبوات 1 كغ", "200989110000", 4000, "kg", 7, 4000, 4900, 400, "SA")] }]);
    await expect(run(IMP, "correctDetails", [id, { codes: ["200989110000", "080410290000"] }])).rejects.toMatchObject({ refused: "invoice_lists_goods" });
    // and the shipment keeps the tariff's name for them: the invoice's own words stay on the invoice
    expect((await fileOf(id)).goods.en).toBe(goodsName(tariffLines([{ hs: "200989110000" }])!).en);
    expect((await fileOf(id)).openedGoods).toBeUndefined();
  });
});

describe("where the goods leave from is a place of UN/LOCODE's", () => {
  const IMP = seat("trade", "dhow", "p-saud");
  const base = { mode: "land", country: "SA", post: "pogranichny", etd: day(2), eta: day(4), exporter: "najd", broker: "mirqab", currency: "SAR", incoterm: "DAP", codes: ["200989110000"], share: false };
  it("takes the place's name from UN/LOCODE, and only a place in the country the goods leave from", async () => {
    await expect(run(IMP, "createShipment", [{ ...base, locode: "SAZZZ" }])).rejects.toMatchObject({ refused: "place_from_list" });
    await expect(run(IMP, "createShipment", [{ ...base, locode: "AEJEA" }])).rejects.toMatchObject({ refused: "place_country" });
    const id = (await run(IMP, "createShipment", [{ ...base, locode: "SADMM", place: { en: "Somewhere else", ar: "مكان آخر" } }])).result as string;
    expect((await fileOf(id)).origin).toMatchObject({ country: "SA", locode: "SADMM", place: { en: "Ad Dammam" } });
  });

  it("names a transport document's port of loading as UN/LOCODE does, and takes no code the list lacks", async () => {
    const id = (await run(IMP, "createShipment", [{ ...base, locode: "SADMM" }])).result as string;
    const cmr = (await fileOf(id)).checklist.find((i) => i.type === "CMR")!;
    const supplier = await supplierOf(id, "najd", "p-qahtani");
    await expect(run(supplier, "submitDocument", [id, cmr.key, pdf("cmr-unknown"), null, null, { number: "NJD-CMR-1", polCode: "SAZZZ", consignee: (await fileOf(id)).importer }])).rejects.toMatchObject({ refused: "place_from_list" });
    await run(supplier, "submitDocument", [id, cmr.key, pdf("cmr-dammam"), null, null, { number: "NJD-CMR-2", pol: "Dammam port", polCode: "SADMM", pod: "Pogranichny road crossing", consignee: (await fileOf(id)).importer }]);
    const doc = Object.values((await dbState(pool)).docs).find((d) => d.number === "NJD-CMR-2")!;
    expect(doc).toMatchObject({ pol: { en: "Ad Dammam" }, polCode: "SADMM", pod: { en: "Pogranichny road crossing" } });
  });
});

describe("an invoice's incoterm is one of Incoterms 2020's rules", () => {
  it("takes the rule and its place, and refuses a term that isn't a rule", async () => {
    const id = (await run(seat("trade", "dhow", "p-saud"), "createShipment", [{ mode: "land", country: "SA", locode: "SARUH", post: "pogranichny", etd: day(2), eta: day(4), exporter: "najd", broker: "mirqab", currency: "SAR", incoterm: "DAP Nuwaiseeb", codes: ["200989110000"], share: false }])).result as string;
    const inv = (await fileOf(id)).checklist.find((i) => i.type === "INV")!;
    const supplier = await supplierOf(id, "najd", "p-qahtani");
    const lines = [line("Date molasses, 1 kg jars", "دبس تمر، عبوات 1 كغ", "200989110000", 4000, "kg", 7, 4000, 4900, 400, "SA")];
    await expect(run(supplier, "submitDocument", [id, inv.key, pdf("inv-cf"), null, null, { number: "NFI-INV-26-4501", date: day(0), currency: "SAR", incoterm: "C&F Kuwait", lines }])).rejects.toMatchObject({ refused: "incoterm_rule" });
    await run(supplier, "submitDocument", [id, inv.key, pdf("inv-dap"), null, null, { number: "NFI-INV-26-4502", date: day(0), currency: "SAR", incoterm: "DAP Nuwaiseeb", lines }]);
    expect(Object.values((await dbState(pool)).docs).find((d) => d.number === "NFI-INV-26-4502")?.incoterm).toBe("DAP Nuwaiseeb");
  });
});

describe("a measure from an agency's circular names codes of Kuwait's tariff", () => {
  it("takes a code a line of the tariff falls under, and no other", async () => {
    const SILA = seat("admin", "sila", "p-mariam");
    const m = { body: "pafn", ref: "PAFN-M-2026-090", issued: "2026-10-01T09:00:00+03:00", product: { en: "Processed cheese", ar: "جبن مطبوخ" }, countries: [], action: "test", hazard: { en: "Listeria", ar: "ليستيريا" } };
    await expect(run(SILA, "publishBan", [{ ...m, hs: ["9999"] }])).rejects.toMatchObject({ refused: "hs_not_in_tariff" });
    await run(SILA, "publishBan", [{ ...m, hs: ["040630"] }]);
    expect((await dbState(pool)).measures?.some((x) => x.ref === "PAFN-M-2026-090" && x.hs === "040630" && x.action === "test")).toBe(true);
  });
  it("comes onto Sila only from the circular: an agency's officer has no command to add one", async () => {
    await expect(run(seat("agency", "pafn", "p-dana"), "addMeasure", [{ ref: "X", hs: "040630" }])).rejects.toBeTruthy();
  });
});

