import { describe, expect, it } from "vitest";
import { callsIn } from "../src/reader/fields";
import { column, labelledIn, readLines } from "../src/reader/rules";
import type { TextLine } from "../src/reader/text";

// What the simulated runs found in the reader (docs/NEXT-STEPS.md, section 4): each document a walk sends drawn from
// what its sender states, read, and laid over the sender's form. Each case here is one a run read wrong.

const line = (y: number, words: [string, number, number][]): TextLine =>
  ({ page: 1, y, text: words.map((w) => w[0]).join(" "), words: words.map(([s, x0, x1]) => ({ s, x: x0, y, w: x1 - x0, h: 9 })) });
const HEAD = line(700, [["No.", 37, 50], ["Description of goods", 60, 200], ["HS code", 235, 280], ["Quantity", 326, 370], ["Unit price", 379, 415], ["Amount", 425, 470]]);
const goods = (y: number, n: string, desc: string, hs: string): TextLine => line(y, [[n, 37, 42], [desc, 60, 200], [hs, 235, 280], ["100", 337, 360], ["10.00", 386, 410], ["1000.00", 425, 460]]);
const under = (y: number, s: string) => line(y, [[s, 60, 200]]);

describe("an invoice's goods lines, as the simulated runs drew them", () => {
  it("keeps a line whose description the seller printed clipped, as the tariff clips it (29 November)", () => {
    // ("…ПРИМЕЧАНИИ…": an ellipsis is the document's own text, never the mark of a figure its page doesn't show)
    const r = readLines("INV", [line(760, [["COMMERCIAL INVOICE", 200, 360]]), HEAD,
      goods(686, "1", "СВЕТИЛЬНИКИ И ОСВЕТИТЕЛЬНОЕ", "9405420039"), under(674, "ОБОРУДОВАНИЕ"),
      goods(650, "2", "МЯСО ОБВАЛЕННОЕ: В ПОРЯДКЕ,", "0201300004"), under(638, "УКАЗАННОМ В ДОПОЛНИТЕЛЬНОМ"), under(626, "ПРИМЕЧАНИИ…"),
      goods(602, "3", "СРЕДСТВА ДЛЯ МАКИЯЖА ГУБ", "3304100000")]);
    expect(r.lines?.map((l) => l.hs?.value)).toEqual(["9405420039", "0201300004", "3304100000"]);
    expect(r.lines?.[1].desc?.value).toBe("МЯСО ОБВАЛЕННОЕ: В ПОРЯДКЕ, УКАЗАННОМ В ДОПОЛНИТЕЛЬНОМ ПРИМЕЧАНИИ…");
  });

  it("reads a batch and its dates printed under the description into their own fields (29 November)", () => {
    const r = readLines("INV", [line(760, [["COMMERCIAL INVOICE", 200, 360]]), HEAD,
      goods(686, "1", "LIPSTICK, 3.5 G", "3304100000"), under(674, "BATCH: B-1"), under(662, "PRODUCTION DATE: 01.09.2026"), under(650, "EXPIRY DATE: 01.10.2027"),
      goods(626, "2", "LIP BALM", "3304100000"), under(614, "Партия: LB-26-07"), under(602, "Годен до: 01.10.2028")]);
    expect(r.lines?.[0]).toMatchObject({ desc: { value: "LIPSTICK, 3.5 G" }, batch: { value: "B-1" }, produced: { value: "2026-09-01" }, expires: { value: "2027-10-01" } });
    expect(r.lines?.[1]).toMatchObject({ desc: { value: "LIP BALM" }, batch: { value: "LB-26-07" }, expires: { value: "2028-10-01" } });
  });

  it("reads the dates a batch's cell prints after it into their own fields (29 November)", () => {
    const r = readLines("PL", [line(760, [["PACKING LIST", 200, 300]]),
      line(700, [["Description of goods", 60, 200], ["Qty", 235, 260], ["Ctns", 280, 300], ["N.W. (kgs)", 320, 360], ["G.W. (kgs)", 380, 420], ["Batch", 440, 520]]),
      line(686, [["Tomatoes, fresh", 60, 140], ["100", 235, 255], ["10", 280, 290], ["100.00", 320, 350], ["110.00", 380, 410], ["B-1 / EXP 01.10.2027", 440, 530]]),
      line(672, [["Cucumbers", 60, 140], ["50", 235, 255], ["5", 280, 290], ["50.00", 320, 350], ["55.00", 380, 410], ["LOT 7781 MFG 08.09.2026", 440, 540]])]);
    expect(r.lines?.[0]).toMatchObject({ batch: { value: "B-1" }, expires: { value: "2027-10-01" } });
    expect(r.lines?.[1]).toMatchObject({ batch: { value: "LOT 7781" }, produced: { value: "2026-09-08" } });
  });

  it("takes each label's words up to the next label, and leaves a description with no labels as it is", () => {
    expect(labelledIn("Frozen beef, boneless Lot no.: 7781/2 Date of production: 2026-08-14 Best before: 2027-08-14"))
      .toEqual({ rest: "Frozen beef, boneless", batch: "7781/2", produced: "2026-08-14", expires: "2027-08-14" });
    expect(labelledIn("Мясо обваленное: в порядке, указанном в примечании")).toEqual({ rest: "Мясо обваленное: в порядке, указанном в примечании" });
    // (a word that only ends like a label, "Ballot:", is none)
    expect(labelledIn("Ballot: paper boxes").batch).toBeUndefined();
  });

  it("reads a narrow bilingual table whose headings the line joins, each over its translation (29 November)", () => {
    // ("Price /", "Amount /" and "Packages" seven points apart, as one run; "Цена", "Сумма" and "/ Места" under them)
    const w = (s: string, x0: number, x1: number): [string, number, number] => [s, x0, x1];
    const r = readLines("INV", [line(799, [w("INVOICE / ИНВОЙС", 37, 133)]),
      line(784, [w("Invoice No. /", 37, 77), w("INV-3", 92, 110), w("Date /", 287, 307), w("01.10.2026", 328, 365)]), line(773, [w("Инвойс №", 37, 71), w("Дата", 287, 303)]),
      { page: 1, y: 684, text: "", words: [["Description /", 92, 134], ["HS code /", 168, 199], ["Qty / Кол-", 287, 321], ["Unit", 328, 342], ["Price /", 352, 374], ["Amount /", 381, 413], ["Packages", 420, 449], ["Net kg /", 461, 487], ["Gross kg", 494, 522]]
        .map(([s, x0, x1]) => ({ s: String(s), x: Number(x0), y: 684, w: Number(x1) - Number(x0), h: 7.9 })) },
      line(673, [w("Наименование", 92, 143), w("Код ТН ВЭД", 168, 207), w("во", 287, 296), w("/ Ед.", 328, 344), w("Цена", 352, 370), w("Сумма", 381, 404), w("/ Места", 420, 446), w("Нетто", 461, 480), w("/ Брутто", 494, 522)]),
      line(659, [w("Светильники", 92, 141), w("9405420039", 168, 208), w("100", 310, 322), w("PCS", 328, 340), w("10.00", 356, 374), w("1000.00", 387, 413), w("10", 446, 454), w("100.00", 466, 488), w("110.00", 501, 523)])]);
    expect(r.number?.value).toBe("INV-3");
    expect(r.lines?.[0]).toMatchObject({ qty: { value: 100 }, unit: { value: "PCS" }, unitPrice: { value: 10 }, value: { value: 1000 }, packages: { value: 10 }, netKg: { value: 100 }, grossKg: { value: 110 } });
    expect([column("Price /"), column("Amount /"), column("Batch /"), column("Buyer / consignee")]).toEqual(["unitPrice", "value", "batch", undefined]);
  });

  it("takes a code the line set close after a description as the line's code, not its words (29 November)", () => {
    const r = readLines("INV", [line(760, [["COMMERCIAL INVOICE", 200, 360]]),
      line(700, [["Description", 91, 133], ["HS code", 193, 239], ["Origin", 247, 272], ["Qty", 315, 349], ["Amount", 412, 444]]),
      // (one run of words and the code after it, seven points apart: the line's cell holds both)
      { page: 1, y: 686, text: "", words: [{ s: "Монеты (кроме золотых), не", x: 91, y: 686, w: 95, h: 7.9 }, { s: "7118100000", x: 193, y: 686, w: 40, h: 7.9 }, { s: "Iran", x: 247, y: 686, w: 12, h: 7.9 }, { s: "100", x: 339, y: 686, w: 12, h: 7.9 }, { s: "1000.00", x: 419, y: 686, w: 26, h: 7.9 }] },
      line(676, [["являющиеся законным", 91, 168]])]);
    expect(r.lines?.[0]).toMatchObject({ desc: { value: "Монеты (кроме золотых), не являющиеся законным" }, hs: { value: "7118100000" } });
  });

  it("never reads two figures apart under one heading as one number (29 November)", () => {
    // (a scan's "CTNS" heading unread: the cartons' "10" stands under N.W. beside its "100.00", never 10,100 kg as sure)
    const r = readLines("INV", [line(760, [["COMMERCIAL INVOICE", 200, 360]]),
      line(700, [["Description", 60, 200], ["HS code", 235, 280], ["Quantity", 326, 370], ["Amount", 425, 470], ["N.W. (kgs)", 499, 525], ["G.W. (kgs)", 534, 560]]),
      line(686, [["LED lights", 60, 120], ["9405420039", 235, 280], ["100", 337, 360], ["1000.00", 425, 460], ["10", 480, 490], ["100.00", 499, 522], ["110.00", 534, 557]]),
      line(672, [["LED panels", 60, 120], ["9405420039", 235, 280], ["50", 337, 360], ["500.00", 425, 460], ["12", 502, 511], ["876", 514, 528], ["13 000", 534, 557]])]);
    expect(r.lines?.[0].netKg?.value).toBe(100);
    expect(r.lines![0].netKg!.confidence).toBeLessThan(0.9);
    // (a figure's thousands set apart as Russian prints them stay one figure)
    expect(r.lines?.[1].netKg?.value).toBe(12876);
  });
});

describe("a credit and a CMR, as the simulated runs drew them", () => {
  it("reads an MT700 printed with its tags in a column of their own, its issuer the message's sender (29 November)", () => {
    const f = (y: number, tag: string, name: string, v: string) => line(y, [[tag, 37, 60], [name, 90, 250], [v, 300, 520]]);
    const r = readLines("LC", [line(800, [["MT 700 ISSUE OF A DOCUMENTARY CREDIT", 37, 300]]), line(786, [["Sender: PJSC SEVERNY BANK Receiver: Bank of Ningbo, Trade Finance", 37, 400]]),
      f(760, "27", "Sequence of Total", "1/1"), f(748, "40A", "Form of Documentary Credit", "IRREVOCABLE"), f(736, "20", "Documentary Credit Number", "LC-3"),
      f(724, "31C", "Date of Issue", "01.10.2026"), f(712, "31D", "Date and Place of Expiry", "30.11.2026 CHINA"), f(700, "32B", "Currency Code, Amount", "USD 100,000.00"),
      f(688, "39A", "Percentage Credit Amount Tolerance", "10/10"), f(676, "41A", "Available With ... By ...", "Bank of Ningbo, Trade Finance BY PAYMENT"),
      f(664, "44C", "Latest Date of Shipment", "21.10.2026"), f(652, "46A", "Documents Required", "+ COMMERCIAL INVOICE"), line(642, [["+ BENEFICIARY'S CERTIFICATE", 300, 520]]),
      f(628, "48", "Period for Presentation in Days", "10 DAYS AFTER THE DATE OF SHIPMENT")]);
    expect(r).toMatchObject({ number: { value: "LC-3" }, date: { value: "2026-10-01" }, validUntil: { value: "2026-11-30" }, total: { value: 100000 }, tolerance: { value: 10 },
      availableWith: { value: "Bank of Ningbo, Trade Finance" }, latestShipment: { value: "2026-10-21" }, presentationDays: { value: 10 }, issuingBody: { value: "PJSC SEVERNY BANK" } });
    expect(String(r.calls?.value)).toBe("+ COMMERCIAL INVOICE; + BENEFICIARY'S CERTIFICATE");
  });

  it("reads a scanned MT700's fields as sure as the OCR read them, and a field in Cyrillic, which SWIFT can't carry, as misread (29 November)", () => {
    const f = (y: number, tag: string, name: string, v: string, c = 0.96) => ({ ...line(y, [[tag, 37, 60], [name, 90, 250], [v, 300, 520]]), words: [[tag, 37, 60], [name, 90, 250], [v, 300, 520]].map(([s, x0, x1]) => ({ s: String(s), x: Number(x0), y, w: Number(x1) - Number(x0), h: 9, c: s === v ? c : 0.96 })) });
    const r = readLines("LC", [f(760, "27", "Sequence of Total", "1/1"), f(748, "40A", "Form of Documentary Credit", "IRREVOCABLE"), f(736, "20", "Documentary Credit Number", "ис-2"),
      f(724, "31C", "Date of Issue", "01.10.2026"), f(700, "32B", "Currency Code, Amount", "USD 100,000.00", 0.42)]);
    expect(r.number!.confidence).toBeLessThan(0.9);
    expect(r.total).toMatchObject({ value: 100000 });
    expect(r.total!.confidence).toBeLessThan(0.9);
    expect(r.date).toMatchObject({ value: "2026-10-01", confidence: 0.96 });
  });

  it("takes a numbered box heading whose translation a photo lost after its slash for a label, never a value (29 November)", () => {
    const r = readLines("CIM", [line(800, [["НАКЛАДНАЯ СМГС", 300, 420]]), line(723, [["4 Получатель / 收货人", 37, 140]]), line(711, [["6 Погранычныестанции nepeionce /", 37, 200]]), line(699, [["АО АКБ «Северный капитал»", 37, 158]])]);
    expect(String(r.consigneeName?.value ?? "")).not.toMatch(/Погранычныестанции/);
  });

  it("reads the beneficiary's certificate a credit calls for, and the bank it is available with by its whole name (29 November)", () => {
    expect(callsIn("+ COMMERCIAL INVOICE; + PACKING LIST; + BENEFICIARY'S CERTIFICATE")).toEqual(["INV", "PL", "BENCERT"]);
    expect(callsIn("+ INSURANCE CERTIFICATE; + CERTIFICATE OF ORIGIN ISSUED BY THE CHAMBER")).toEqual(["INSCERT", "COO"]);
    const lc = (v: string) => readLines("LC", [line(800, [["DOCUMENTARY CREDIT", 37, 200]]), line(760, [["Available with", 37, 120], [v, 200, 450]])]).availableWith?.value;
    expect(lc("Bank of Ningbo, Trade Finance BY PAYMENT")).toBe("Bank of Ningbo, Trade Finance");
    expect(lc("ANY BANK BY NEGOTIATION")).toBe("Any bank");
    expect(lc("... By")).toBeUndefined();
  });

  it("never takes the end of a box's label the box broke, \"country)\", for its value (29 November)", () => {
    const r = readLines("CMR", [line(800, [["CMR", 400, 440]]), line(790, [["№", 500, 508], ["CMR-6", 510, 550]]),
      { ...line(723, [["2", 37, 42], ["Получатель (наименование, адрес, страна) / Consignee (name, address,", 44, 270]]), words: [{ s: "2", x: 37, y: 723, w: 5, h: 6.7 }, { s: "Получатель (наименование, адрес, страна) / Consignee (name, address,", x: 44, y: 723, w: 226, h: 6 }] },
      { ...line(715, [["country)", 37, 63]]), words: [{ s: "country)", x: 37, y: 715, w: 26, h: 6 }] },
      line(702, [["АО АКБ «Северный капитал»", 37, 158]]), line(691, [["Moscow, Russia", 37, 99]])]);
    expect(r.consigneeName?.value).toBe("АО АКБ «Северный капитал»");
    // (its bracket lost off a scan: "count")
    const scan = readLines("CMR", [line(800, [["CMR", 400, 440]]), line(790, [["№", 500, 508], ["CMR-6", 510, 550]]),
      { ...line(723, [["2", 37, 42], ["Получатель (наименование, адрес, страна) / Consignee (name, address,", 44, 270]]), words: [{ s: "2", x: 37, y: 723, w: 5, h: 6.7 }, { s: "Получатель (наименование, адрес, страна) / Consignee (name, address,", x: 44, y: 723, w: 226, h: 6 }] },
      { ...line(715, [["count", 37, 58]]), words: [{ s: "count", x: 37, y: 715, w: 21, h: 6 }] }, line(702, [["АО АКБ «Северный капитал»", 37, 158]])]);
    expect(scan.consigneeName?.value).toBe("АО АКБ «Северный капитал»");
    // (nor the label's explanation in brackets, garbled off a photo, for the consignee's name)
    const photo = readLines("CMR", [line(800, [["CMR", 400, 440]]), line(723, [["2", 37, 42], ["Получатель / Consignee", 44, 160]]), line(711, [["(мамменование.адрес. CTPana", 37, 160]]), line(699, [["ООО «Горизонт Трейд»", 37, 140]])]);
    expect(photo.consigneeName?.value).toBe("ООО «Горизонт Трейд»");
  });
});

describe("places, numbers and issuers, as the simulated runs drew them", () => {
  it("runs an Incoterms place on to its bracket the box broke onto the next line, never the rules' edition (29 November)", () => {
    const head = (place2: string) => readLines("INV", [line(780, [["COMMERCIAL INVOICE", 200, 360]]), line(760, [["TERMS OF DELIVERY: DAP Pogranichny rail crossing", 300, 520]]), line(750, [[place2, 300, 360]]), line(740, [["CURRENCY: USD", 300, 380]])]);
    expect(head("(Grodekovo)").incoterm?.value).toBe("DAP Pogranichny rail crossing (Grodekovo)");
    expect(head("(Incoterms 2020)").incoterm?.value).toBe("DAP Pogranichny rail crossing");
  });

  it("reads a freight invoice's number under a bare \"No.\", and never takes it for its issuer (29 November)", () => {
    const r = readLines("FREIGHT", [line(760, [["FREIGHT INVOICE", 200, 300]]), line(700, [["No. / Номер", 37, 90], ["Date / Дата", 180, 230]]), line(686, [["FREIGHT-7", 37, 80], ["12.10.2026", 180, 220]])]);
    expect(r.number?.value).toBe("FREIGHT-7");
    expect(r.issuingBody).toBeUndefined();
  });

  it("never reads a speck under the port's label as the port (29 November)", () => {
    const r = readLines("BL", [line(780, [["BILL OF LADING", 200, 320]]), line(760, [["B/L No.", 37, 80]]), line(748, [["COSU6188200140", 37, 140]]),
      line(700, [["Port of loading", 37, 120], ["Port of discharge", 300, 400]]), line(688, [[".", 40, 42], ["Novorossiysk", 300, 360]])]);
    expect(r.pol).toBeUndefined();
    expect(r.pod?.value).toBe("Novorossiysk");
  });

  it("reads the buyer a supplier's invoice addresses after \"TO:\" at its head, never a place after \"To:\" (29 November)", () => {
    const inv = (to: string) => readLines("INV", [line(800, [["NINGBO EVERBRIGHT LIGHTING CO., LTD.", 150, 400]]), line(780, [["COMMERCIAL INVOICE", 200, 360]]),
      line(760, [[to, 37, 200], ["INVOICE NO.: INV-5", 330, 450]]), line(750, [["MOSCOW, RUSSIA", 37, 120]])]);
    expect(inv("TO: GORIZONT TRADE LLC").buyerName?.value).toBe("GORIZONT TRADE LLC");
    expect(inv("TO: ООО «Горизонт Трейд», ИНН 7714052367").buyerName?.value).toBe("ООО «Горизонт Трейд»");
    expect(inv("To: Saint Petersburg").buyerName).toBeUndefined();
  });
});

