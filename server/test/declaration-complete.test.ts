import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { FORM } from "./form";
import { resetEnv, setEnv } from "@core/env";
import { setRates, setRatesByDay } from "@core/tariff";
import { box31, box44, box44Code, boxesToFill, DOC_KIND_CODE, declarationGaps, declItems, gapsSaid, litresToState, sheetRows, tnvedHint } from "@core/filing";
import { wcoDataset } from "@core/wco";
import { docFields } from "@core/doc-fields";
import { approveBlockers, signingAheadBlockers } from "@core/procedure";
import { releasePlan, seesDoc, viewFor } from "@core/view";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { VALUATION_METHODS } from "@core/classifiers";
import { dts1 } from "@core/dts";
import { customsValue } from "@core/value";
import { fmtNum } from "../../web/src/lib/format";
import { filingPdf } from "../src/pdf/filing";
import { pdfText } from "../src/reader/text";
import fs from "node:fs";
import path from "node:path";
import { withProducts } from "./products";
const law = (n: string) => Object.fromEntries((JSON.parse(fs.readFileSync(path.join(__dirname, `../../web/public/law/${n}.json`), "utf8")).provisions as { id: string; text: { ru: string } }[]).map((x) => [x.id, x.text.ru]));

// A declaration is signed only once it states what customs requires of every item and of the file (the EAEU Common
// Customs Law's declaration, Art. 59, and Russia's declaration form): code, description, origin, quantity, value,
// packages and weights, and the invoice's and the transport document's numbers (filing.ts declarationGaps, held at
// procedure.ts approveBlockers). Missed on 12-13 November: a bulk sheet at 0 kg ready to sign (D507), a two-supplier
// sheet naming one exporter (D509), a sheet signable with the packing list hidden from the broker (D504).

const AT = "2026-10-01T09:00:00.000Z";
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const actor = (org: string) => ({ org, person: Object.values(st.people).find((p) => p.org === org && !p.left)!.id });
const ID = "SF-26-0398";

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); st = seed(AT); });
/** a weight on line i, wherever the file states it (the packing list, else the invoice) */
const weigh = (i: number, w: { grossKg?: number; netKg?: number }) => { for (const t of ["PL", "INV"]) { const l = doc(ID, t)?.lines?.[i]; if (l) Object.assign(l, w); } };

const pdf = (n: string) => ({ name: `${n}.pdf`, size: 1000, sha256: n.split("").map((c) => c.charCodeAt(0).toString(16)).join("").padEnd(64, "0").slice(0, 64) });
const item = (id: string, t: string) => file(id).checklist.find((i) => i.type === t && !i.question)!;
const send = (id: string, t: string, fields: Record<string, unknown>) => {
  const it = item(id, t);
  FORM.submitDocument(st, actor(it.owner), id, it.key, pdf(`${t}-${id}`), "link", undefined, fields as never);
};
const doc = (id: string, t: string) => (item(id, t)?.doc ? st.docs[item(id, t).doc!] : undefined);
const held = (id: string) => approveBlockers(st, file(id), actor(file(id).broker!)).find((b) => b.code === "incomplete")?.reason.en;
const cement = (l: Record<string, unknown>) => ({ desc: { en: "Ordinary Portland cement CEM I 42.5 N, in bulk" }, hs: "2523290000", qty: 0, unit: "tne", unitPrice: 0, value: 0, netKg: 0, grossKg: 0, packages: 0, origin: "IR", ...l });
const bulkFile = (l: Record<string, unknown> = { qty: 25000, unitPrice: 46, value: 1_150_000 }) => {
  const id = COMMANDS.createShipment(st, { org: "gorizont", person: "p-sokolova" }, withProducts({ mode: "sea", country: "IR", post: "novorossiysk", exporter: "ningbo", currency: "USD", incoterm: "CFR Novorossiysk",
    codes: ["2523290000"], share: true, broker: "tpartner", payment: "advance", billKind: "paper", bulk: true, etd: "2026-09-28", eta: "2026-10-20" }) as never) as string;
  const s = file(id);
  if (s.awaitingBroker && s.brokerAskedAt) COMMANDS.acceptShipment(st, actor(s.awaitingBroker), id);
  send(id, "INV", { number: "HCC-CI-1405-3116", date: "2026-09-30", currency: "USD", incoterm: "CFR Port of Novorossiysk", lines: [cement(l)] });
  return id;
};

describe("signing waits for a declaration that states what customs requires", () => {
  it("a file whose documents state every field signs as before", () => {
    expect(declarationGaps(st, file(ID))).toEqual([]);
    expect(held(ID)).toBeUndefined();
  });

  it("a weight the packing list leaves out holds signing, named by item", () => {
    weigh(1, { grossKg: 0 });
    expect(declarationGaps(st, file(ID))).toEqual([{ field: "grossKg", line: 2 }]);
    expect(held(ID)).toBe("The declaration doesn't state item 2's gross weight yet, which customs requires. Approve it once it states it");
  });

  it("a field every item lacks is said once, and one item's several fields together", () => {
    weigh(0, { netKg: 0, grossKg: 0 });
    weigh(1, { netKg: 0 });
    expect(held(ID)).toBe("The declaration doesn't state item 1's gross weight and every item's net weight yet, which customs requires. Approve it once it states them");
    expect(gapsSaid([{ field: "grossKg", line: 1 }, { field: "netKg", line: 1 }, { field: "origin", line: 2 }], 2).en).toBe("item 1's gross and net weight, and item 2's origin");
    expect(gapsSaid([{ field: "grossKg", line: 1 }, { field: "netKg", line: 1 }, { field: "grossKg", line: 2 }, { field: "netKg", line: 2 }], 2)).toEqual({ en: "every item's gross and net weight" });
  });

  // what no document gives the broker preparing the declaration fills in, and signing waits for it as for any box: the
  // preliminary information's number by road (графа 44), the office of entry at a post inland (графа 29); the owner, 21
  // December 2026 (audit R2-104, R2-105, Obs-8d)
  it("by road the broker fills in the preliminary information's number, and signing waits for it", () => {
    const id = COMMANDS.createShipment(st, { org: "dalprodukt", person: Object.values(st.people).find((p) => p.org === "dalprodukt")!.id }, withProducts({ mode: "land", country: "TR", post: "verkhny_lars", exporter: "toros", currency: "USD", incoterm: "DAP Vladikavkaz",
      codes: ["0813100000"], share: true, broker: "tpartner", payment: "open", etd: "2026-09-28", eta: "2026-10-03" }) as never) as string;
    if (file(id).awaitingBroker) COMMANDS.acceptShipment(st, actor(file(id).awaitingBroker!), id);
    const apricots = { desc: { en: "Dried apricots, 5 kg cartons", ru: "Сушеные абрикосы, коробки по 5 кг" }, hs: "0813100000", qty: 100, unit: "ctn", unitPrice: 42, value: 4200, netKg: 500, grossKg: 530, packages: 100, origin: "TR" };
    send(id, "INV", { number: "TGS-26-11500", date: "2026-09-27", currency: "USD", incoterm: "DAP Vladikavkaz", lines: [apricots] });
    expect(declarationGaps(st, file(id)).map((g) => g.field)).not.toContain("preNo");
    send(id, "CMR", { number: "TR-CMR-0098300", date: "2026-09-28", consignee: "dalprodukt", plate: "33 ABC 734", grossKg: 530, packages: 100 });
    expect(declarationGaps(st, file(id)).filter((g) => g.field === "preNo")).toEqual([{ field: "preNo" }]);
    expect(boxesToFill(st, file(id))).toEqual(["preNo"]);
    // (held as the sheet says, before the declaration is prepared too: signingAheadBlockers)
    const ahead = () => signingAheadBlockers(st, file(id), actor("tpartner")).find((b) => b.code === "incomplete")?.reason.en ?? "";
    expect(ahead()).toMatch(/the preliminary information's number \(box 44\)/);
    const broker = actor("tpartner");
    expect(() => COMMANDS.stateDeclarationBoxes(st, broker, id, { preNo: "PC-26-004418" })).toThrow(/RU\/211226\/000000123/);
    expect(() => COMMANDS.stateDeclarationBoxes(st, actor("dalprodukt"), id, { preNo: "RU/280926/000000123" })).toThrow(/can't take this step/);
    COMMANDS.stateDeclarationBoxes(st, broker, id, { preNo: "ru/280926/000000123" });
    expect(file(id).declaration.preNo).toBe("RU/280926/000000123");
    expect(declarationGaps(st, file(id)).map((g) => g.field)).not.toContain("preNo");
    expect(ahead()).not.toMatch(/preliminary information/);
    // (kept on the form to change, and taken off by an empty value)
    expect(boxesToFill(st, file(id))).toEqual(["preNo"]);
    COMMANDS.stateDeclarationBoxes(st, broker, id, { preNo: "" });
    expect(file(id).declaration.preNo).toBeUndefined();
    // by sea there is no such box on the sheet
    expect(() => COMMANDS.stateDeclarationBoxes(st, actor(file(ID).broker!), ID, { preNo: "RU/280926/000000123" })).toThrow(/carried by road/);
  });

  it("the litres of a line excise charges by the litre, which no confirmed line gives, are the broker's to state (Obs-18j)", () => {
    // (wine in bottles: the invoice counts bottles; excise is due a litre, box 41's additional unit)
    const wine = (l: object) => ({ ...l, hs: "2204210600", qty: 8000, unit: "PCE", excise: "wine", desc: { en: "Red wine in bottles" } });
    file(ID).lines = [wine(file(ID).lines[0]) as never, ...file(ID).lines.slice(1)];
    const inv = doc(ID, "INV");
    if (inv?.lines?.length) inv.lines = [wine(inv.lines[0]) as never, ...inv.lines.slice(1)];
    expect(litresToState(st, file(ID)).map((x) => x.line)).toEqual([1]);
    const broker = actor(file(ID).broker!);
    expect(() => COMMANDS.stateDeclarationBoxes(st, broker, ID, { litres: { "2": 10 } })).toThrow(/litres/);
    COMMANDS.stateDeclarationBoxes(st, broker, ID, { litres: { "1": 6000 } });
    expect(file(ID).declaration.litres).toEqual({ "1": 6000 });
    // (stated, the line stays on the form to change, and an empty value takes it back off)
    expect(litresToState(st, file(ID)).map((x) => x.line)).toEqual([1]);
    COMMANDS.stateDeclarationBoxes(st, broker, ID, { litres: { "1": null } });
    expect(file(ID).declaration.litres).toBeUndefined();
  });

  it("the invoice's number is required as the file's own", () => {
    doc(ID, "INV")!.number = "";
    expect(held(ID)).toBe("The declaration doesn't state the invoice number yet, which customs requires. Approve it once it states it");
  });

  // the customs value and the payments are in roubles at the Bank of Russia's rate on the day customs registers the
  // declaration: no sheet is signed without a rate, and the one it converts at is said to be an estimate (DT-10, RF-05)
  it("signing waits for the rate, and the sheet's rate is an estimate", () => {
    setEnv({ fabricate: false });
    const codes = () => approveBlockers(st, file(ID), actor(file(ID).broker!)).map((b) => b.code);
    expect(codes()).toContain("no_rate");
    expect(approveBlockers(st, file(ID), actor(file(ID).broker!)).find((b) => b.code === "no_rate")!.reason.ru).toBe("Курс Банка России для USD не загружен: в декларации нет таможенной стоимости и платежей. Подпишите ее, когда курс будет загружен");
    setRates({ USD: 80 }, { date: "2026-10-01", source: "Bank of Russia" });
    expect(codes()).not.toContain("no_rate");
    const W = { L: (x: { en: string; ru?: string }) => x.ru ?? x.en, tx: (_en: string, ru: string) => ru, lang: "ru" } as never;
    expect(Object.fromEntries(sheetRows(st, file(ID), st.orgs.tpartner, W).map((r) => [r.k, r.v]))["Валюта (гр. 22)"]).toMatch(/ — оценка: таможня пересчитает по курсу на день регистрации ДТ$/);
  });

  // once the broker records the declaration as filed, its figures use the table of that day where Sila holds it (not the
  // latest), and say so; a day it holds none for stays the labelled estimate on the latest rates, never a guess (RF-05)
  it("a filed declaration converts at its registration day's rates, else stays an estimate", () => {
    setEnv({ fabricate: false });
    setRates({ USD: 80 }, { date: "2026-10-01", source: "Bank of Russia" });
    setRatesByDay({ "2026-09-15": { USD: 70 } });
    const W = { L: (x: { en: string; ru?: string }) => x.ru ?? x.en, tx: (_en: string, ru: string) => ru, lang: "ru" } as never;
    const row = () => Object.fromEntries(sheetRows(st, file(ID), st.orgs.tpartner, W).map((r) => [r.k, r.v]))["Валюта (гр. 22)"] as string;
    const latest = customsValue(st, file(ID)).rub;
    const was = file(ID).declaration;
    try {
      file(ID).declaration = { ...was, state: "filed", tempNo: "TEST-1", filedAt: "2026-09-15T09:00:00.000Z" };
      expect(customsValue(st, file(ID)).rub).toBeCloseTo((latest * 70) / 80, 2);
      expect(row()).toMatch(/1 USD = 70 RUB \(Банк России, 15 сент\. 2026 г\.\)$/);
      // (the bank's table of the 15th stands on the days after it, until the next: the day after it is no estimate)
      file(ID).declaration = { ...was, state: "filed", tempNo: "TEST-1", filedAt: "2026-09-16T09:00:00.000Z" };
      expect(customsValue(st, file(ID)).rub).toBeCloseTo((latest * 70) / 80, 2);
      expect(row()).toMatch(/1 USD = 70 RUB \(Банк России, 15 сент\. 2026 г\.\)$/);
      // (a day no table held stands for: more than the longest the bank's table stands, the New Year's holidays)
      file(ID).declaration = { ...was, state: "filed", tempNo: "TEST-1", filedAt: "2026-09-30T09:00:00.000Z" };
      expect(customsValue(st, file(ID)).rub).toBeCloseTo(latest, 2);
      expect(row()).toMatch(/ — оценка: таможня пересчитает по курсу на день регистрации ДТ$/);
    } finally { file(ID).declaration = was; }
  });

  // goods with no sale have no transaction value: the broker chooses the method (графа 43), declared on ДТС-2, before it
  // signs; a sale's is the first, on ДТС-1 (ТК ЕАЭС ст. 39 п. 1; Решение КТС № 378, прил. 4; WL-10)
  it("goods sent free of charge wait for the broker's valuation method, never the transaction value", () => {
    const W = { L: (x: { en: string; ru?: string }) => x.ru ?? x.en, tx: (_en: string, ru: string) => ru, lang: "ru" } as never;
    const rows = () => Object.fromEntries(sheetRows(st, file(ID), st.orgs.tpartner, W).map((r) => [r.k, r.v]));
    const codes = () => approveBlockers(st, file(ID), actor(file(ID).broker!)).map((b) => b.code);
    expect(rows()["Метод определения таможенной стоимости (гр. 43)"]).toBe("1 · Метод по стоимости сделки с ввозимыми товарами");
    expect(rows()["Фрахт (ДТС-1)"]).toBeDefined();
    expect(codes()).not.toContain("no_method");
    file(ID).payment = "ncv";
    expect(codes()).toContain("no_method");
    expect(rows()["Метод определения таможенной стоимости (гр. 43)"]).toBe("Не выбран: товары не проданы, метод 1 (по стоимости сделки) не применяется");
    expect(rows()["Продавец (ДТС-2, гр. 1)"]).toBeDefined();
    expect(rows()["Таможенная стоимость (гр. 12, 45), приблизительно"]).toMatch(/ — по сумме инвойса, а не по стоимости сделки/);
    expect(() => COMMANDS.chooseValuationMethod(st, actor(file(ID).broker!), ID, 1)).toThrow(/weren't sold: the transaction value doesn't apply/);
    COMMANDS.chooseValuationMethod(st, actor(file(ID).broker!), ID, 6);
    expect(codes()).not.toContain("no_method");
    expect(rows()["Метод определения таможенной стоимости (гр. 43)"]).toBe("6 · Резервный метод");
    // (the methods' names are the classifier's, as the law library holds it)
    const a4 = (JSON.parse(fs.readFileSync(path.join(__dirname, "../../web/public/law/cu-378-2010.json"), "utf8")).provisions as { id: string; text: { ru: string } }[]).find((p) => p.id === "A4")!.text.ru;
    for (const [code, m] of Object.entries(VALUATION_METHODS)) expect(a4).toContain(`${code} ${m.ru}`);
  });

  // ДТС-1 by item from the one valuation: each item's price, its share of the carriage and the insurance, to the customs
  // value in roubles and dollars, the items' values adding up to the file's (Решение Коллегии ЕЭК № 160, пп. 23–37; DT-09)
  it("the declaration of customs value is made by item, adding up to the customs value", async () => {
    setRates({ USD: 80 }, { date: "2026-10-01", source: "Bank of Russia" });
    const items = dts1(st, file(ID))!, v = customsValue(st, file(ID));
    expect(items.length).toBe(declItems(st, file(ID)).length);
    expect(items.reduce((a, x) => a + x.box25.rub, 0)).toBeCloseTo(v.rub, 1);
    for (const x of items) {
      expect(x.box12 + x.box20 - x.box24).toBeCloseTo(x.box25.rub, 1);
      expect(x.box25.usd).toBeCloseTo(x.box25.rub / 80, 1);
    }
    // (the boxes are the order's: 11 the price, 12 with the indirect payments, 17 the carriage, 19 the insurance, 20 the
    // additions, 24 what is taken off, 25 the customs value)
    const p = Object.fromEntries((JSON.parse(fs.readFileSync(path.join(__dirname, "../../web/public/law/eec-160-2018.json"), "utf8")).provisions as { id: string; text: { ru: string } }[]).map((x) => [x.id, x.text.ru]));
    expect(p["A1-23"]).toMatch(/^Графа 11 [\s\S]*цена, фактически уплаченная/);
    expect(p["A1-24"]).toMatch(/^Графа 12 /);
    expect(p["A1-29"]).toMatch(/^Графа 17 [\s\S]*расходов\sна перевозку/);
    expect(p["A1-31"]).toMatch(/^Графа 19 [\s\S]*расходов\sна страхование/);
    expect(p["A1-32"]).toMatch(/^Графа 20 [\s\S]*графах 13 – 19/);
    expect(p["A1-36"]).toMatch(/^Графа 24 [\s\S]*графах 21 – 23/);
    expect(p["A1-37"]).toMatch(/^Графа 25 [\s\S]*таможенная стоимость/);
    // (the PDF the broker downloads carries it too, each item's customs value in its row: DT-09)
    const text = (await pdfText(Buffer.from((await filingPdf(st, file(ID), st.orgs.tpartner, async () => null, "https://sila.test")).bytes)))!.text.replace(/\s+/g, " ");
    expect(text).toContain("Декларация таможенной стоимости (ДТС-1)");
    // (and the items' own boxes: DT-06)
    expect(text).toContain("Графы товаров");
    expect(text).toContain("ОООО-ОО");
    for (const x of items) expect(text).toContain(fmtNum(x.box25.rub, "ru").replace(/\s/g, " "));
    // (goods with no sale aren't valued by the first method: no ДТС-1)
    file(ID).payment = "ncv";
    expect(dts1(st, file(ID))).toBeUndefined();
  });

  it("a document still owed holds signing as missing, not as figures the file lacks", () => {
    delete item(ID, "PL").doc;
    item(ID, "PL").state = "to_submit";
    expect(declarationGaps(st, file(ID))).toEqual([]);
    expect(approveBlockers(st, file(ID), actor(file(ID).broker!)).map((b) => b.code)).toContain("missing");
  });
});

// the declaration's items are the invoice lines grouped by code and origin, each with its weights, packages and value
// summed: the weights an item's, never asked of each line (Решение КТС № 257, п. 6; графа 16 «Разные», п. 15; RL-05)
describe("the declaration's items, by code and origin (RL-05)", () => {
  it("three lines of one code from one country are one item; another country, another item; box 16 says «Разные»", () => {
    const id = COMMANDS.createShipment(st, { org: "gorizont", person: "p-sokolova" }, withProducts({ mode: "sea", country: "CN", post: "novorossiysk", exporter: "ningbo", currency: "USD", incoterm: "CFR Novorossiysk",
      codes: ["9405420039"], share: true, broker: "tpartner", payment: "advance", billKind: "paper", etd: "2026-09-28", eta: "2026-10-20" }) as never) as string;
    const s = file(id);
    if (s.awaitingBroker && s.brokerAskedAt) COMMANDS.acceptShipment(st, actor(s.awaitingBroker), id);
    const lamp = (desc: string, origin: string, w: Record<string, number>) => ({ desc: { en: desc }, hs: "9405420039", qty: 100, unit: "pcs", unitPrice: 10, value: 1000, origin, packages: 10, ...w });
    send(id, "INV", { number: "NB-1", date: "2026-09-25", currency: "USD", incoterm: "CFR Novorossiysk", lines: [
      lamp("LED panel 600x600", "CN", { netKg: 50, grossKg: 60 }), lamp("LED panel 300x1200", "CN", { netKg: 0, grossKg: 0 }), lamp("LED panel 600x600", "VN", { netKg: 40, grossKg: 45 }), lamp("LED panel 1200x1200", "CN", { netKg: 30, grossKg: 35 })] });
    const items = declItems(st, file(id));
    expect(items.map((x) => [x.hs, x.origin, x.lines])).toEqual([["9405420039", "CN", [0, 1, 3]], ["9405420039", "VN", [2]]]);
    expect(items[0]).toMatchObject({ value: 3000, packages: 30, netKg: 80, grossKg: 95 });
    expect(items[0].desc.en).toBe("LED panel 600x600, LED panel 300x1200, LED panel 1200x1200");
    // (a line without its own weight in an item that has one: the item states it)
    expect(declarationGaps(st, file(id)).filter((g) => g.field === "grossKg" || g.field === "netKg")).toEqual([]);
    const W = { L: (x: { en: string; ru?: string }) => x.ru ?? x.en, tx: (_en: string, ru: string) => ru, lang: "ru" } as never;
    const rows = Object.fromEntries(sheetRows(st, file(id), st.orgs.tpartner, W).map((r) => [r.k, r.v]));
    expect(rows["Товары (гр. 5, 32)"]).toBe("2");
    expect(rows["Страна происхождения (гр. 16, 34)"]).toMatch(/^Разные: Китай · CN, Вьетнам · VN$/);
    // the declaration data the same items
    expect(wcoDataset(st, file(id)).Declaration.GoodsShipment.GovernmentAgencyGoodsItem.map((x) => [x.SequenceNumeric, x.Origin.CountryCode, x.StatisticalValueAmount.value])).toEqual([[1, "CN", 3000], [2, "VN", 1000]]);
  });
});

describe("goods in bulk are weighed by the weight certificate, so the declaration states them (D507's class)", () => {
  beforeEach(() => { setEnv({ fabricate: false, sandbox: true, now: () => Date.parse(AT) }); st = seed(AT); });
  it("before the certificate nothing is asked of the figures; with it, the sheet states the weights", () => {
    const id = bulkFile();
    expect(declarationGaps(st, file(id))).toEqual([]);
    send(id, "WEIGHT", { number: "SGS-BND-DS-26-3116", date: "2026-09-30", lines: [cement({ netKg: 25_012_400, grossKg: 25_012_400 })], netKg: 25_012_400, grossKg: 25_012_400 });
    send(id, "BL", { number: "GP2611-BND-01", date: "2026-09-30", vessel: "MV Baltic Pioneer", voyage: "GP-2611", consignee: "gorizont", grossKg: 25_012_400, charterParty: "2026-09-02" });
    expect(declarationGaps(st, file(id))).toEqual([]);
    const rows = sheetRows(st, file(id), st.orgs.tpartner, { L: (b: { en: string }) => b.en, tx: (en: string) => en, lang: "en" } as never);
    expect(rows.find((r) => r.k === "Packages · gross · net")?.v).toBe("In bulk · 25,012,400 kg · 25,012,400 kg");
  });

  it("goods counted by volume, on a certificate and a bill that state no weight, are a gap, not a sheet at 0 kg", () => {
    const id = bulkFile({ qty: 30000, unit: "mtq", unitPrice: 40, value: 1_200_000 });
    send(id, "WEIGHT", { number: "SGS-BND-DS-26-3117", date: "2026-09-30", lines: [cement({ netKg: 1 })] });
    send(id, "BL", { number: "GP2611-BND-02", date: "2026-09-30", vessel: "MV Baltic Pioneer", voyage: "GP-2611", consignee: "gorizont", grossKg: 0, charterParty: "2026-09-02" });
    // (the form takes no weight certificate without a weight: one kept from before it did, stating none, is still a gap)
    const ws = st.docs[file(id).checklist.find((i) => i.type === "WEIGHT")!.doc!];
    Object.assign(ws, { netKg: 0, grossKg: 0, lines: ws.lines?.map((l) => ({ ...l, netKg: 0, grossKg: 0 })) });
    expect(gapsSaid(declarationGaps(st, file(id)), 1).en).toBe("item 1's gross and net weight");
    // (as the broker prepares it: the gap is what holds the signature)
    const s = file(id), prepared = { ...s, declaration: { ...s.declaration, state: "draft" as const } };
    expect(approveBlockers(st, prepared, actor(s.broker!)).find((b) => b.code === "incomplete")?.reason.en).toBe("The declaration doesn't state item 1's gross and net weight yet, which customs requires. Approve it once it states them");
  });

});

describe("box 31", () => {
  it("describes an item as its invoice line does, with the maker, trademark, model and characteristics it states; the ТН ВЭД line is a hint beside it (DT-01)", () => {
    const lamp = { desc: { en: "LED ceiling panel 600x600", ru: "Светильники светодиодные потолочные 600 × 600 мм" }, hs: "9405420039" };
    expect(box31({ ...lamp, specs: "40 Вт", maker: "Ningbo Brightway Lighting Co., Ltd.", brand: "BRIGHTWAY", model: "RW-FL150" }).ru)
      .toBe("Светильники светодиодные потолочные 600 × 600 мм, 40 Вт, производитель Ningbo Brightway Lighting Co., Ltd., товарный знак BRIGHTWAY, модель RW-FL150");
    // (an invoice in English alone: its own words, never the ТН ВЭД line's name in their place)
    expect(box31({ desc: { en: "Frozen fish fillets" }, hs: "0304898000" }).ru).toBe("Frozen fish fillets");
    // (a model the description already names isn't named again, M1210 C-07)
    expect(box31({ ...lamp, desc: { en: "LED panel RW-FL150", ru: "Светильник светодиодный RW-FL150" }, model: "RW-FL150" }).ru).toBe("Светильник светодиодный RW-FL150");
    expect(tnvedHint(lamp)?.ru).toBe("Светильники и осветительное оборудование");
    expect(tnvedHint({ hs: "0304898000" })?.ru).toBe("Филе прочей рыбы, мороженое");
    // (a code the tariff doesn't hold has no name: the declaration's gap is its code)
    expect(tnvedHint({ hs: "1234567890" })).toBeUndefined();
  });
});

describe("the declaration's items (В-18) and the description in box 31 (В-19)", () => {
  it("tells apart by model the items of a code of the Instruction's Appendix 1, and not those of any other code", () => {
    const line = (hs: string, model: string) => ({ desc: { en: "Goods" }, hs, model, qty: 1, unit: "pcs", unitPrice: 1, value: 1, origin: "CN", packages: 1, netKg: 1, grossKg: 1 });
    const s = file(ID);
    // (water heaters, 8516 10 110 0, are on the list: two models are two items; shoes are not: one item)
    expect(declItems(st, s, [line("8516101100", "A-1"), line("8516101100", "B-2"), line("8516101100", "a-1")] as never).map((x) => x.lines)).toEqual([[0, 2], [1]]);
    expect(declItems(st, s, [line("6403999800", "A-1"), line("6403999800", "B-2")] as never)).toHaveLength(1);
  });

  it("flags to the broker an item whose description has no Russian words, and holds nothing", () => {
    const id = ID, s = file(id);
    const blockers = () => approveBlockers(st, { ...s, declaration: { ...s.declaration, state: "draft" as const } }, actor(s.broker!)).filter((b) => b.code === "description_ru");
    for (const d of Object.values(st.docs)) if (d.shipment === id) for (const l of d.lines ?? []) l.desc = { en: "Basmati rice 1121" };
    expect(blockers().map((b) => b.flag)).toEqual([true]);
    for (const d of Object.values(st.docs)) if (d.shipment === id) for (const l of d.lines ?? []) l.desc = { en: "Basmati rice 1121", ru: "Рис басмати 1121" };
    expect(blockers()).toEqual([]);
  });
});

describe("box 44", () => {
  it("lists every document the declaration is made from, by its code in the classifier Sila's library holds, number and date (DOP-01, DT-08)", () => {
    const lines = (id: string) => box44(st, file(id)).map((x) => `${x.doc.type}: ${x.line.ru}`);
    // (the invoice and the transport document on lines of their own, with their codes)
    expect(lines(ID)).toEqual(expect.arrayContaining(["INV: 04021/1 MSE/EX/26/0457 ОТ 25.09.2026", "CONTRACT: 03011/1 DA-MUM/26-0398 ОТ 25.09.2026", "AWB: 02017/1 229-41877301 ОТ 28.09.2026"]));
    // (the contract's unique number, the bank's, entered on its form, goes with it: QA WL-11, LB-03)
    expect(docFields("CONTRACT").map((r) => r.key)).toEqual(expect.arrayContaining(["currency", "incoterm", "total", "validUntil", "unk"]));
    const contract = box44(st, file(ID)).find((x) => x.doc.type === "CONTRACT")!.doc;
    contract.unk = "26010001/1481/0000/2/1";
    expect(lines(ID)).toContain("CONTRACT: 03011/1 DA-MUM/26-0398 ОТ 25.09.2026 · УНК 26010001/1481/0000/2/1");
    // (the declaration of conformity by Решение Коллегии № 90's code; a kind the library's classifier holds no code for,
    // the phytosanitary certificate here, is listed all the same, said without one: never dropped)
    expect(lines("SF-26-0389")).toEqual(expect.arrayContaining(["DOCONF: 01402/1 ЕАЭС N RU Д-TR.РА01.В.58945/26 ОТ 29.09.2026", expect.stringMatching(/^PHYTO: 01207\/1 /), "CMR: 02015/1 TR-CMR-0098231 ОТ 30.09.2026"]));
    // the declaration data take the same documents and codes, the permits among them
    const extra = wcoDataset(st, file("SF-26-0389")).Declaration.AdditionalDocument;
    expect(extra.map((d) => [d.ID, d.TypeCode])).toEqual(expect.arrayContaining([["TGS-26-11402", "04021"], ["ЕАЭС N RU Д-TR.РА01.В.58945/26", "01402"]]));
    // (the sign of presentation after the code: «1», the document held and accepted on the file, L6-02)
    expect(box44(st, file(ID))[0].line.ru).toBe("04021/1 MSE/EX/26/0457 ОТ 25.09.2026");
    expect(box44(st, file(ID), () => "3")[0].line.ru).toBe("04021/3 MSE/EX/26/0457 ОТ 25.09.2026");
    // (each code box 44 gives a kind is in the classifier the library holds: its first text or an act that amends it; L6-01)
    const classifier = [law("cu-378-2010"), ...["254-8514", "251-9537", "253-3432", "305-2297", "379-5959"].map((n) => law(`amendments/documents-${n}`))].flatMap((p) => Object.values(p)).join(" ");
    for (const [type, code] of Object.entries({ ...DOC_KIND_CODE, COO: "06018", OTTS: "01405", SBKTS: "01407" })) expect(classifier, `${type} ${code}`).toContain(code);
    // (a vehicle's type approval by which of its two documents its sender says it is; none where it didn't say: Obs-17i)
    const typeDoc = (form?: string) => box44Code(file(ID), { id: "T", type: "TYPE", ...(form ? { form } : {}) } as never);
    expect([typeDoc("otts"), typeDoc("sbkts"), typeDoc()]).toEqual(["01405", "01407", undefined]);
    // (the data are a placeholder, for reference: never said to be what a customs system takes in, DT-03)
    expect(wcoDataset(st, file(ID)).notice).toMatch(/^Reference data only: not the FCS electronic declaration format/);
  });
});

describe("the transport document only a check sent back (WL-09, LB-11)", () => {
  const W = { L: (x: { en: string; ru?: string }) => x.ru ?? x.en, tx: (_en: string, ru: string) => ru, lang: "ru" } as never;
  // the bill states 140 packages and 3 500 kg, the invoice and the packing list 150 and 3 750: the weights check sends it
  // back, and only flags the approval (the broker decides)
  const shortBill = () => {
    const id = COMMANDS.createShipment(st, { org: "gorizont", person: "p-sokolova" }, withProducts({ mode: "sea", country: "CN", post: "novorossiysk", exporter: "ningbo", currency: "USD", incoterm: "CFR Novorossiysk",
      codes: ["9405420039"], share: true, broker: "tpartner", payment: "advance", billKind: "paper", etd: "2026-09-28", eta: "2026-10-20" }) as never) as string;
    const s = file(id);
    if (s.awaitingBroker && s.brokerAskedAt) COMMANDS.acceptShipment(st, actor(s.awaitingBroker), id);
    const line = { desc: { en: "LED lamps" }, hs: "9405420039", qty: 1500, unit: "pcs", unitPrice: 2, value: 3000, netKg: 3500, grossKg: 3750, packages: 150, origin: "CN" };
    send(id, "INV", { number: "INV-1", date: "2026-09-20", currency: "USD", incoterm: "CFR Novorossiysk", total: 3000, packages: 150, grossKg: 3750, lines: [line] });
    send(id, "PL", { number: "PL-1", date: "2026-09-20", packages: 150, grossKg: 3750, netKg: 3500, lines: [line] });
    send(id, "BL", { number: "COSU6345678901", date: "2026-09-28", vessel: "COSCO TAURUS", voyage: "045W", pol: "Ningbo", polCode: "CNNGB", container: "CSNU1234567", packages: 140, grossKg: 3500, eta: "2026-10-20" });
    expect(item(id, "BL")).toMatchObject({ state: "needs_correction", returnedBy: undefined });
    return id;
  };
  const transport = (id: string) => { const v = viewFor(st, "tpartner"); return Object.fromEntries(sheetRows(v, v.shipments.find((x) => x.id === id)!, st.orgs.tpartner, W).filter((r) => r.group !== "goods" && r.group !== "value").map((r) => [r.k, r.v])); };

  it("goes to the broker, who declares from it: the sheet states its number, vessel, port and container, and box 44 lists it", () => {
    const id = shortBill(), bl = item(id, "BL").doc!;
    // (the broker has it as it comes in, its remark with it, and never waits for the importer to send it on: the owner,
    // 21 December 2026, audit R2-43; customs and the agencies wait for the corrected one)
    expect(seesDoc(st, file(id), "tpartner", bl)).toBe(true);
    expect(seesDoc(st, file(id), "fts", bl)).toBe(false);
    expect(releasePlan(st, file(id))?.plan.find((x) => x.doc === bl)?.to ?? []).not.toContain("tpartner");
    const after = transport(id);
    expect(after).toMatchObject({ "Тип декларации (гр. 1)": "ИМ 40 · Выпуск для внутреннего потребления", "Судно · рейс": "COSCO TAURUS · 045W", "Транспортный документ (морской транспорт)": "COSU6345678901" });
    expect(Object.values(after)).toContain("02011/1 COSU6345678901 ОТ 28.09.2026");
    // the shortfall only flags: the broker may approve over it
    COMMANDS.prepareDeclaration(st, actor("tpartner"), id);
    const left = approveBlockers(st, file(id), actor("tpartner")).filter((b) => b.on === item(id, "BL").key);
    expect(left.map((b) => [b.code, b.flag])).toEqual([["flagged", true]]);
  });

  it("returned by a person, it waits for the corrected one, as before", () => {
    const id = shortBill();
    // (as returnItem marks it: already back with its sender, a person's return only names who sent it back)
    item(id, "BL").returnedBy = actor("gorizont").person;
    expect(releasePlan(st, file(id))?.docs ?? []).not.toContain(item(id, "BL").doc);
  });
});

describe("the sheet's parties and countries, as the declaration states them (CW-07, DT-04, DT-05, DT-07, RL-07)", () => {
  const W = { L: (x: { en: string; ru?: string }) => x.ru ?? x.en, tx: (_en: string, ru: string) => ru, lang: "ru" } as never;
  it("dispatched from where the bill was loaded, the seller's country trading, each company with its address, box 54 with the broker's own contract", () => {
    // Vietnamese goods loaded at Ningbo: box 15 is China, from the bill's port of loading, the file's country said beside it
    const id = COMMANDS.createShipment(st, { org: "gorizont", person: "p-sokolova" }, withProducts({ mode: "sea", country: "VN", post: "novorossiysk", exporter: "ningbo", currency: "USD", incoterm: "CFR Novorossiysk",
      codes: ["9405420039"], share: true, broker: "tpartner", payment: "advance", billKind: "paper", etd: "2026-09-28", eta: "2026-10-20" }) as never) as string;
    const s = file(id);
    if (s.awaitingBroker && s.brokerAskedAt) COMMANDS.acceptShipment(st, actor(s.awaitingBroker), id);
    send(id, "BL", { number: "COSU6345678901", date: "2026-09-28", vessel: "COSCO TAURUS", voyage: "045W", pol: "Ningbo", polCode: "CNNGB", container: "CSNU1234567", eta: "2026-10-20" });
    st.orgs.gorizont.address = { street: "ул. Лермонтова, 27", postCode: "357500" };
    const rows = () => Object.fromEntries(sheetRows(st, file(id), st.orgs.tpartner, W).map((r) => [r.k, r.v]));
    // (the bill's port fills in the file's place of departure; a file that says another country is told beside it)
    expect(rows()["Страна отправления (гр. 15, 15а)"]).toBe("Китай · CN");
    file(id).origin.from = "VN";
    expect(rows()["Страна отправления (гр. 15, 15а)"]).toBe("Китай · CN (в досье — Вьетнам)");
    expect(rows()["Торгующая страна (гр. 11)"]).toBe(`${st.orgs.ningbo.country === "CN" ? "Китай" : "?"} · CN`);
    expect(rows()["Получатель, лицо, ответственное за финансовое урегулирование, декларант (гр. 8, 9, 14)"]).toMatch(/ · ул\. Лермонтова, 27, 357500, /);
    expect(rows()["Отправитель, экспортер (гр. 2)"]).toMatch(/^Ningbo .+ · .+/);
    expect(rows()["Продавец (ДТС-1, гр. 1)"]).toBe(rows()["Отправитель, экспортер (гр. 2)"]);
    // box 19 is filled in every mode: «0» where the goods aren't in a container, said so (Решение КТС № 257, графа 19)
    expect(rows()["Контейнер (гр. 19)"]).toBe("1 · в контейнере");
    delete st.docs[item(id, "BL").doc!].container;
    expect(rows()["Контейнер (гр. 19)"]).toBe("0 · не в контейнере (в том числе если неизвестно)");
    // box 54: the broker's own contract once it records it, never Sila's appointment id
    expect(rows()["Договор таможенного представителя с декларантом (гр. 54)"]).toBe("Номер и дата договора не внесены: приложено лишь назначение в Sila, внесите номер и дату договора в назначение на странице клиента");
    const m = st.mandates.find((x) => x.importer === "gorizont" && x.broker === "tpartner" && x.state === "active")!;
    expect(() => COMMANDS.recordBrokerContract(st, actor("gorizont"), m.id, "ТП-118/26", "2026-03-02")).toThrow(expect.objectContaining({ code: "not_for_this_workspace" }));
    expect(() => COMMANDS.recordBrokerContract(st, actor("tpartner"), m.id, "ТП-118/26", "2 марта")).toThrow(expect.objectContaining({ code: "bad_contract" }));
    COMMANDS.recordBrokerContract(st, actor("tpartner"), m.id, "ТП-118/26", "2026-03-02");
    expect(rows()["Договор таможенного представителя с декларантом (гр. 54)"]).toBe("№ ТП-118/26 от 02.03.2026");
    // box 54 also names the broker's person who signed it, with the authority Sila holds for them: none before it is signed
    expect(rows()["Лицо, заполнившее ДТ (гр. 54)"]).toBeUndefined();
    file(id).declaration.approvedBy = "p-orlov";
    expect(rows()["Лицо, заполнившее ДТ (гр. 54)"]).toBe("Алексей Орлов · Уполномоченное лицо");
    expect(rows()["Доверенность или запись в реестре (гр. 54)"]).toBe(st.people["p-orlov"].licence);
    // the currency and the country of origin by their classifiers' codes beside the words (RF-08)
    expect(rows()["Валюта (гр. 22)"]).toMatch(/^USD \(840\)/);
    expect(rows()["Страна происхождения (гр. 16, 34)"]).toBe("Вьетнам · VN");
    // the post that registers the declaration, and the goods' own in box 30 (RF-04): customs' system assigns a centre at
    // registration, so none is named before it (В-24), then the post its number begins with
    expect(rows()["Таможенный орган регистрации"]).toBe("Определяется при регистрации: таможенная система сама распределяет декларацию в центр электронного декларирования");
    // (box 30 is where the goods are, never the centre: at the port, the post of actual control the warehouse is in the
    // region of, and the warehouse's register document, which the DO-1 report gives; В-20)
    expect(rows()["Местонахождение товаров (гр. 30)"]).not.toContain("10323020");
    expect(rows()["Местонахождение товаров (гр. 30)"]).toContain("Не внесен пост фактического контроля");
    // (box 29, the office the goods arrived at on the Union's territory: the port's post of actual control, once recorded; A8-02)
    expect(rows()["Орган въезда (гр. 29)"]).toContain("Не внесен таможенный орган");
    st.docs["do1-t"] = { id: "do1-t", type: "DO1", number: "ДО1-1", shipment: id, issuer: file(id).importer, submittedBy: file(id).importer, person: "p-sokolova", at: "2026-09-25T00:00:00.000Z", version: 1, fingerprint: "x", source: "link",
      storedOn: "2026-09-25", warehouse: "ООО «Терминал»", svhNo: "10317/200818/10025/7", controlPost: "10317100" } as never;
    file(id).docs.push("do1-t");
    expect(rows()["Орган въезда (гр. 29)"]).toBe("Новороссийский центральный таможенный пост · 10317100");
    expect(rows()["Местонахождение товаров (гр. 30)"]).toBe("Новороссийский центральный таможенный пост · 10317100 · документ о включении в реестр 10317/200818/10025/7 · ООО «Терминал»");
    file(id).declaration.tempNo = "10323020/011026/3000001";
    expect(rows()["Таможенный орган регистрации"]).toBe("Новороссийский таможенный пост (центр электронного декларирования) · 10323020");
    expect(rows()["Местонахождение товаров (гр. 30)"]).toMatch(/^Новороссийский центральный таможенный пост · 10317100/);
  });
});
