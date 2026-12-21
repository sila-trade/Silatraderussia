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
import { extrasFor } from "@core/library";
import { goodsName, setTariff, tariffLines, type TariffData } from "@core/tariff";
import { deltaHolds, everyone } from "./delta";
import { withProducts } from "./products";

// The supplier's invoice decides the approvals: once its codes are all lines of the EAEU tariff, the file gets the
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
/** Russia's bans aren't lines of ТН ВЭД (they stand in their own acts): a line the tariff's data marks barred, for as long as `f` runs */
async function barred<T>(code: string, f: () => Promise<T>): Promise<T> {
  const d = JSON.parse(fs.readFileSync(tariffPath(), "utf8")) as TariffData;
  d.lines.find((l) => l[0] === code)![6] = [7];
  setTariff(d);
  try { return await f(); } finally { loadTariffFile(tariffPath()); }
}
/** the supplier, through the link of its open request on the file */
async function supplierOf(id: string, org: string, person: string): Promise<Caller> {
  const req = (await dbState(pool)).requests.find((r) => r.shipment === id && r.to === org && r.state === "open")!;
  return { kind: "link", requestId: req.id, shipment: id, actor: { org, person } };
}
const line = (en: string, hs: string, qty: number, unit: string, unitPrice: number, netKg: number, grossKg: number, packages: number, origin: string) =>
  ({ desc: { en }, hs, qty, unit, unitPrice, value: Math.round(qty * unitPrice * 100) / 100, netKg, grossKg, packages, origin });

beforeAll(async () => {
  resetEnv();
  ({ pool, close } = await freshDb());
  installServerEnv();
  loadTariffFile(tariffPath());
  await loadScenario(pool, "demo");
});
afterAll(async () => { await close(); });

describe("the supplier's invoice decides the approvals", () => {
  it("the invoice's codes for dried apricots add the plant releases the importer's line didn't call for", async () => {
    // the importer picked the pomegranate juice line: no plant quarantine, and no certificate of the exporting country
    const id = (await run(seat("trade", "dalprodukt", "p-slebedev"), "createShipment", [withProducts({ mode: "land", country: "TR",
      locode: "TRMER", post: "verkhny_lars", etd: day(2), eta: day(4), exporter: "toros", broker: "tpartner", currency: "USD", incoterm: "DAP", codes: ["2009891100"], share: false })])).result as string;
    const before = await fileOf(id);
    expect(types(before)).not.toContain("HEALTH");
    expect(types(before)).not.toContain("FOOD");
    expect(types(before)).not.toContain("PHYTO");
    const supplier = await supplierOf(id, "toros", "p-demir");
    await run(supplier, "submitDocument", [id, before.checklist.find((i) => i.type === "INV")!.key, pdf("inv-apricots"), null, null, {
      number: "TGS-INV-26-4410", date: day(0), currency: "USD", incoterm: "DAP Moscow",
      lines: [line("Dried apricots, 5 kg cartons", "0813100000", 12000, "kg", 9.5, 12000, 13200, 2400, "TR"),
        line("Pomegranate juice, 1 L bottles", "2009891100", 4000, "kg", 7, 4000, 4900, 400, "TR")] }]);
    const st = await dbState(pool), s = st.shipments.find((x) => x.id === id)!;
    // the invoice's lines are the goods now, and the tariff's agencies follow them
    expect(s.lines.map((l) => l.hs)).toEqual(["0813100000", "2009891100"]);
    expect(s.category).toBe("agri");
    expect(types(s)).toEqual(expect.arrayContaining(["PHYTO"]));
    // (naming no agency in the MVP: env.ts agencies)
    expect(s.events.map((e) => e.action.en)).toEqual(expect.arrayContaining(["Added from the tariff's marks: Phytosanitary certificate"]));
    // what the supplier owes of them is on its request, and it is told
    const owed = s.checklist.filter((i) => i.owner === "toros" && i.type === "PHYTO").map((i) => i.key);
    expect(owed.length).toBeGreaterThan(0);
    const req = st.requests.find((r) => r.shipment === id && r.to === "toros")!;
    expect(req.keys).toEqual(expect.arrayContaining(owed));
    // (in one request with what else the invoice's lines call for of it, each named: the act table, C2)
    expect(st.notices.some((n) => n.org === "toros" && n.shipment === id && n.body.en.includes("Phytosanitary certificate"))).toBe(true);
  });

});

describe("a new version of the EAEU tariff", () => {
  it("reaches the files not yet declared: what their lines no longer call for leaves them, once per version", async () => {
    const IMP = seat("trade", "dalprodukt", "p-slebedev");
    const id = (await run(IMP, "createShipment", [withProducts({ mode: "land", country: "TR", locode: "TRMER", post: "verkhny_lars", etd: day(2), eta: day(4), exporter: "toros", broker: "tpartner",
      currency: "USD", incoterm: "DAP", codes: ["0813100000"], share: false })])).result as string;
    const phyto = (await fileOf(id)).checklist.find((i) => i.type === "PHYTO")!.key;
    // the apricots line no longer calls for any agency's release
    const d = JSON.parse(fs.readFileSync(tariffPath(), "utf8")) as TariffData;
    d.lines.find((l) => l[0] === "0813100000")![5] = [];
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

describe("the goods are their lines in the EAEU tariff", () => {
  const IMP = seat("trade", "dalprodukt", "p-slebedev");
  const base = { mode: "land", country: "TR", locode: "TRMER", post: "verkhny_lars", etd: day(2), eta: day(4), exporter: "toros", broker: "tpartner", currency: "USD", incoterm: "DAP", share: false };

  it("opens a file only for goods picked from the tariff, and never for prohibited ones", async () => {
    await expect(run(IMP, "createShipment", [withProducts(base)])).rejects.toMatchObject({ status: 409, refused: "goods_from_tariff" });
    // twelve digits that aren't a line of it
    await expect(run(IMP, "createShipment", [withProducts({ ...base, codes: ["9999999999"] })])).rejects.toMatchObject({ status: 409, refused: "goods_from_tariff" });
    // a line barred from import
    await barred("2008991100", () => expect(run(IMP, "createShipment", [withProducts({ ...base, codes: ["2008991100"] })])).rejects.toMatchObject({ status: 409, refused: "prohibited" }));
  });

  it("names the goods and decides their kind from the tariff, whatever the browser sends", async () => {
    const id = (await run(IMP, "createShipment", [withProducts({ ...base, goods: { en: "Tyres" }, category: "general", codes: ["0401201101", "0804100000"] })])).result as string;
    const s = await fileOf(id);
    expect(s.goods.en).toBe(goodsName(tariffLines([{ hs: "0401201101" }, { hs: "0804100000" }])!).en);
    expect(s.category).toBe("agri");
    expect(s.lines.map((l) => l.hs)).toEqual(["0401201101", "0804100000"]);
    // the exporting country's veterinary certificate for the milk, its phytosanitary certificate for the dates
    expect(types(s)).toEqual(expect.arrayContaining(["VET", "PHYTO"]));
  });

  it("keeps every kind of goods the lines are, not the one the file is named by (RL-08)", async () => {
    // plants (Rosselkhoznadzor) and carbon tetrachloride (Rosprirodnadzor, Decision 30 section 1.1): the file is named by
    // the first, offers the second's safety data sheet
    const id = (await run(IMP, "createShipment", [withProducts({ ...base, codes: ["0601101000", "2903140000"] })])).result as string;
    const s = await fileOf(id);
    expect(s.category).toBe("agri");
    expect(s.kinds).toEqual(expect.arrayContaining(["agri", "chemicals"]));
    expect(extrasFor(s, "exporter", Date.now()).map((e) => e.type)).toContain("SDS");
  });

  it("corrects the goods as tariff lines, with the approvals following, until the invoice lists them", async () => {
    const id = (await run(IMP, "createShipment", [withProducts({ ...base, codes: ["2009891100"] })])).result as string;
    expect(types(await fileOf(id))).not.toContain("PHYTO");
    await barred("2008991100", () => expect(run(IMP, "correctDetails", [id, { codes: ["2008991100"] }])).rejects.toMatchObject({ refused: "prohibited" }));
    await run(IMP, "correctDetails", [id, { codes: ["2009891100", "0804100000"] }]);
    const s = await fileOf(id);
    expect(s.lines.map((l) => l.hs)).toEqual(["2009891100", "0804100000"]);
    expect(types(s)).toContain("PHYTO");
    expect(s.events.map((e) => e.action.en)).toEqual(expect.arrayContaining([expect.stringMatching(/^Details corrected: goods/)]));
    // the parties are told what changed, from what to what
    // (on their desks: the owner, 21 December, answer 23)
    const told = (await pool.query<{ org: string; data: { title: { en: string }; body: { en: string } } }>("select org, data from notices where data->>'shipment' = $1", [id])).rows.filter((r) => /corrected the shipment.s details/.test(r.data.title.en));
    expect(told.find((n) => n.org === "toros")?.data.body.en).toContain(`Goods: ${goodsName(tariffLines([{ hs: "2009891100" }])!).en} → ${s.goods.en}`);
    // the supplier's invoice lists the goods: from then on they are its lines, one code for each
    const supplier = await supplierOf(id, "toros", "p-demir");
    await run(supplier, "submitDocument", [id, s.checklist.find((i) => i.type === "INV")!.key, pdf("inv-molasses"), null, null, {
      number: "TGS-INV-26-4471", date: day(0), currency: "USD", incoterm: "DAP Moscow",
      lines: [line("Pomegranate juice, 1 L bottles", "2009891100", 4000, "kg", 7, 4000, 4900, 400, "TR")] }]);
    await expect(run(IMP, "correctDetails", [id, { codes: ["2009891100", "0804100000"] }])).rejects.toMatchObject({ refused: "invoice_lists_goods" });
    // and the shipment keeps the tariff's name for them: the invoice's own words stay on the invoice
    expect((await fileOf(id)).goods.en).toBe(goodsName(tariffLines([{ hs: "2009891100" }])!).en);
    expect((await fileOf(id)).openedGoods).toBeUndefined();
  });
});

describe("where the goods leave from is a place of UN/LOCODE's", () => {
  const IMP = seat("trade", "dalprodukt", "p-slebedev");
  const base = { mode: "land", country: "TR", post: "verkhny_lars", etd: day(2), eta: day(4), exporter: "toros", broker: "tpartner", currency: "USD", incoterm: "DAP", codes: ["2009891100"], share: false };
  it("takes the place's name from UN/LOCODE, and only a place in the country the goods leave from", async () => {
    await expect(run(IMP, "createShipment", [withProducts({ ...base, locode: "TRZZZ" })])).rejects.toMatchObject({ refused: "place_from_list" });
    await expect(run(IMP, "createShipment", [withProducts({ ...base, locode: "AEJEA" })])).rejects.toMatchObject({ refused: "place_country" });
    const id = (await run(IMP, "createShipment", [withProducts({ ...base, locode: "TRMER", place: { en: "Somewhere else" } })])).result as string;
    expect((await fileOf(id)).origin).toMatchObject({ country: "TR", locode: "TRMER", place: { en: "Mersin" } });
  });

  it("names a transport document's port of loading as UN/LOCODE does, and takes no code the list lacks", async () => {
    const id = (await run(IMP, "createShipment", [withProducts({ ...base, locode: "TRMER" })])).result as string;
    const cmr = (await fileOf(id)).checklist.find((i) => i.type === "CMR")!;
    const supplier = await supplierOf(id, "toros", "p-demir");
    await expect(run(supplier, "submitDocument", [id, cmr.key, pdf("cmr-unknown"), null, null, { number: "TGS-CMR-1", polCode: "TRZZZ", consignee: (await fileOf(id)).importer }])).rejects.toMatchObject({ refused: "place_from_list" });
    await run(supplier, "submitDocument", [id, cmr.key, pdf("cmr-mersin"), null, null, { number: "TGS-CMR-2", pol: "Mersin port", polCode: "TRMER", pod: "Pogranichny road crossing", consignee: (await fileOf(id)).importer }]);
    const doc = Object.values((await dbState(pool)).docs).find((d) => d.number === "TGS-CMR-2")!;
    expect(doc).toMatchObject({ pol: { en: "Mersin" }, polCode: "TRMER", pod: { en: "Pogranichny road crossing" } });
  });
});

describe("an invoice's incoterm is one of Incoterms 2020's rules", () => {
  it("takes the rule and its place, and refuses a term that isn't a rule", async () => {
    const id = (await run(seat("trade", "dalprodukt", "p-slebedev"), "createShipment", [withProducts({ mode: "land", country: "TR", locode: "TRMER", post: "verkhny_lars", etd: day(2), eta: day(4), exporter: "toros", broker: "tpartner", currency: "USD", incoterm: "DAP Pogranichny", codes: ["2009891100"], share: false })])).result as string;
    const inv = (await fileOf(id)).checklist.find((i) => i.type === "INV")!;
    const supplier = await supplierOf(id, "toros", "p-demir");
    const lines = [line("Pomegranate juice, 1 L bottles", "2009891100", 4000, "kg", 7, 4000, 4900, 400, "TR")];
    await expect(run(supplier, "submitDocument", [id, inv.key, pdf("inv-cf"), null, null, { number: "TGS-INV-26-4501", date: day(0), currency: "USD", incoterm: "C&F Russia", lines }])).rejects.toMatchObject({ refused: "incoterm_rule" });
    await run(supplier, "submitDocument", [id, inv.key, pdf("inv-dap"), null, null, { number: "TGS-INV-26-4502", date: day(0), currency: "USD", incoterm: "DAP Pogranichny", lines }]);
    expect(Object.values((await dbState(pool)).docs).find((d) => d.number === "TGS-INV-26-4502")?.incoterm).toBe("DAP Pogranichny");
  });
});

describe("a measure from an agency's circular names codes of the EAEU tariff", () => {
  it("takes a code a line of the tariff falls under, and no other", async () => {
    const SILA = seat("admin", "sila", "p-grigorieva");
    const m = { body: "rsn", ref: "RPN-M-2026-090", issued: "2026-10-01T09:00:00+03:00", product: { en: "Processed cheese" }, countries: [], action: "test", hazard: { en: "Listeria" } };
    await expect(run(SILA, "publishBan", [{ ...m, hs: ["9999"] }])).rejects.toMatchObject({ refused: "hs_not_in_tariff" });
    await run(SILA, "publishBan", [{ ...m, hs: ["040630"] }]);
    expect((await dbState(pool)).measures?.some((x) => x.ref === "RPN-M-2026-090" && x.hs === "040630" && x.action === "test")).toBe(true);
  });
  it("comes onto Sila only from the circular: an agency's officer has no command to add one", async () => {
    await expect(run(seat("agency", "rsn", "p-belova"), "addMeasure", [{ ref: "X", hs: "040630" }])).rejects.toBeTruthy();
  });
});

