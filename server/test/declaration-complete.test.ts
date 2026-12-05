import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { FORM } from "./form";
import { resetEnv, setEnv } from "@core/env";
import { box31, box44, declarationGaps, gapsSaid, sheetRows, tnvedHint } from "@core/filing";
import { wcoDataset } from "@core/wco";
import { approveBlockers } from "@core/procedure";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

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
  const id = COMMANDS.createShipment(st, { org: "gorizont", person: "p-sokolova" }, { mode: "sea", country: "IR", post: "novorossiysk", exporter: "ningbo", currency: "USD", incoterm: "CFR Novorossiysk",
    codes: ["2523290000"], share: true, broker: "tpartner", payment: "advance", billKind: "paper", bulk: true, etd: "2026-09-28", eta: "2026-10-20" } as never) as string;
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
    expect(held(ID)).toBe("The declaration doesn't state item 2's gross weight yet, which customs requires. Approve it once the file gives it");
  });

  it("a field every item lacks is said once, and one item's several fields together", () => {
    weigh(0, { netKg: 0, grossKg: 0 });
    weigh(1, { netKg: 0 });
    expect(held(ID)).toBe("The declaration doesn't state item 1's gross weight and every item's net weight yet, which customs requires. Approve it once the file gives them");
    expect(gapsSaid([{ field: "grossKg", line: 1 }, { field: "netKg", line: 1 }, { field: "origin", line: 2 }], 2).en).toBe("item 1's gross and net weight, and item 2's origin");
    expect(gapsSaid([{ field: "grossKg", line: 1 }, { field: "netKg", line: 1 }, { field: "grossKg", line: 2 }, { field: "netKg", line: 2 }], 2)).toEqual({ en: "every item's gross and net weight" });
  });

  it("the invoice's number is required as the file's own", () => {
    doc(ID, "INV")!.number = "";
    expect(held(ID)).toBe("The declaration doesn't state the invoice number yet, which customs requires. Approve it once the file gives it");
  });

  it("a document still owed holds signing as missing, not as figures the file lacks", () => {
    delete item(ID, "PL").doc;
    item(ID, "PL").state = "to_submit";
    expect(declarationGaps(st, file(ID))).toEqual([]);
    expect(approveBlockers(st, file(ID), actor(file(ID).broker!)).map((b) => b.code)).toContain("missing");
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
    expect(approveBlockers(st, prepared, actor(s.broker!)).find((b) => b.code === "incomplete")?.reason.en).toBe("The declaration doesn't state item 1's gross and net weight yet, which customs requires. Approve it once the file gives them");
  });

});

describe("box 31", () => {
  it("describes an item as its invoice line does, with the maker, trademark, model and characteristics it states; the ТН ВЭД line is a hint beside it (DT-01)", () => {
    const lamp = { desc: { en: "LED ceiling panel 600x600", ru: "Светильники светодиодные потолочные 600 × 600 мм" }, hs: "9405420039" };
    expect(box31({ ...lamp, specs: "40 Вт", maker: "Ningbo Brightway Lighting Co., Ltd.", brand: "BRIGHTWAY", model: "RW-FL150" }).ru)
      .toBe("Светильники светодиодные потолочные 600 × 600 мм, 40 Вт, производитель Ningbo Brightway Lighting Co., Ltd., товарный знак BRIGHTWAY, модель RW-FL150");
    // (an invoice in English alone: its own words, never the ТН ВЭД line's name in their place)
    expect(box31({ desc: { en: "Frozen fish fillets" }, hs: "0304898000" }).ru).toBe("Frozen fish fillets");
    expect(tnvedHint(lamp)?.ru).toBe("Светильники и осветительное оборудование");
    expect(tnvedHint({ hs: "0304898000" })?.ru).toBe("Филе прочей рыбы, мороженое");
    // (a code the tariff doesn't hold has no name: the declaration's gap is its code)
    expect(tnvedHint({ hs: "1234567890" })).toBeUndefined();
  });
});

describe("box 44", () => {
  it("lists every document the declaration is made from, by its code in the classifier Sila's library holds, number and date (DOP-01, DT-08)", () => {
    const lines = (id: string) => box44(st, file(id)).map((x) => `${x.doc.type}: ${x.line.ru}`);
    // (the invoice and the transport document on lines of their own, with their codes)
    expect(lines(ID)).toEqual(expect.arrayContaining(["INV: 04021 MSE/EX/26/0457 ОТ 25.09.2026", "CONTRACT: 03011 DA-MUM/26-0398 ОТ 25.09.2026", "AWB: 02017 229-41877301 ОТ 28.09.2026"]));
    // (a kind the library's classifier holds no code for is listed all the same, said without one: never dropped)
    expect(lines("SF-26-0389")).toEqual(expect.arrayContaining([expect.stringMatching(/^DOCONF: ЕАЭС N RU Д-TR\.РА01\.В\.58945\/26 ОТ 29\.09\.2026 · код вида документа: в справочнике Sila пока нет$/), expect.stringMatching(/^PHYTO: /), "CMR: 02015 TR-CMR-0098231 ОТ 30.09.2026"]));
    // the declaration data take the same documents and codes, the permits among them
    const extra = wcoDataset(st, file("SF-26-0389")).Declaration.AdditionalDocument;
    expect(extra.map((d) => [d.ID, d.TypeCode])).toEqual(expect.arrayContaining([["TGS-26-11402", "04021"], ["ЕАЭС N RU Д-TR.РА01.В.58945/26", undefined]]));
    // (the presentation sign after the code, once its source is in: a fixture sign here, the real one needs the Порядок's current text)
    expect(box44(st, file(ID), () => "1")[0].line.ru).toBe("04021/1 MSE/EX/26/0457 ОТ 25.09.2026");
  });
});
