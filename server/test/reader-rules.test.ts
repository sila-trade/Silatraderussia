import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { PDFDocument, popGraphicsState, pushGraphicsState, setTextRenderingMode, StandardFonts, TextRenderingMode, type PDFFont, type PDFPage } from "pdf-lib";
import { amountIn, awbOk, backToFront, containerOk, countryIn, dateIn, originalsIn, payByIn, readLines, readRows, pagesRead, readWithRules, splitOf, titleIn, titleOf } from "../src/reader/rules";
import { callsIn } from "../src/reader/fields";
import { arabicText, garbled, linesOf, pdfText, readingOrder, Unfinished, type TextLine, type Word } from "../src/reader/text";
import { Unreadable } from "../src/reader/claude";
import { mended, ocrText } from "../src/reader/ocr";
import { sniff } from "../src/lib/sniff";
import { XLSX_MIME } from "../src/lib/xlsx";
import { sheetsOf, XLS_MIME } from "../src/lib/workbook";
import { workbook } from "./xlsx-fixture";

// Sila's own reader, by fixed rules on a PDF's own text: the values printed beside or under their labels, the goods
// table under its headings, and the values with their own checks (a container's check digit, an air waybill's, dates,
// currencies, Incoterms). Sure only where a check or the document's totals confirm a value; the rest marked to check.

type Put = { x: number; y: number; s: string; size?: number };
/** A one-page PDF with these texts where they stand (pdf-lib's Helvetica; y from the top). */
async function pdf(puts: Put[]) {
  const d = await PDFDocument.create(), f = await d.embedFont(StandardFonts.Helvetica), p = d.addPage([595, 842]);
  const at = (page: PDFPage, font: PDFFont, x: Put) => page.drawText(x.s, { x: x.x, y: 842 - x.y, size: x.size ?? 9, font });
  for (const x of puts) at(p, f, x);
  return Buffer.from(await d.save());
}
/** a row of cells at these x positions */
const row = (y: number, cells: [number, string][], size = 9): Put[] => cells.map(([x, s]) => ({ x, y, s, size }));

describe("values with their own checks", () => {
  it("dates as documents print them; one that reads two ways is marked", () => {
    expect(dateIn("2026-10-08")).toEqual({ s: "2026-10-08", conf: 1 });
    expect(dateIn("Hangzhou, 08 Oct 2026")).toEqual({ s: "2026-10-08", conf: 1 });
    expect(dateIn("October 8, 2026")).toEqual({ s: "2026-10-08", conf: 1 });
    expect(dateIn("25/10/2026")).toEqual({ s: "2026-10-25", conf: 1 });
    expect(dateIn("10/25/2026")).toEqual({ s: "2026-10-25", conf: 1 });
    expect(dateIn("08/10/2026")).toEqual({ s: "2026-10-08", conf: 0.6 });
    expect(dateIn("no date")).toBeUndefined();
    // the month in the languages invoices to the Gulf come in; a stray space before the comma; a two-digit year
    expect(dateIn("7. Mai 2014")?.s).toBe("2014-05-07");
    expect(dateIn("du 02 Juillet 2015")?.s).toBe("2015-07-02");
    expect(dateIn("12 مارس 2026")?.s).toBe("2026-03-12");
    expect(dateIn("August 3 , 2014")).toEqual({ s: "2014-08-03", conf: 1 });
    expect(dateIn("19/07/00")).toEqual({ s: "2000-07-19", conf: 0.6 });
  });
  it("amounts with either separator", () => {
    expect(amountIn("24,400.00")).toBe(24400);
    expect(amountIn("15.960,50")).toBe(15960.5);
    expect(amountIn("USD 80,040.00 (5 % more")).toBe(80040);
    expect(amountIn("41.50")).toBe(41.5);
    expect(amountIn("1,5")).toBe(1.5);
  });
  it("a container number by its ISO 6346 check digit; an air waybill's by its remainder by seven", () => {
    expect(containerOk("MSCU1234566")).toBe(true);
    expect(containerOk("MSCU1234567")).toBe(false);
    expect(awbOk("12345675")).toBe(true);
    expect(awbOk("26104577")).toBe(false);
  });
  it("a country by its name or code", () => {
    expect(countryIn("Türkiye")).toBe("TR");
    expect(countryIn("CN")).toBe("CN");
    expect(countryIn("Made in the People's Republic of China")).toBe("CN");
  });
});

describe("a document's fields and goods, read where they are printed", () => {
  it("an invoice: its number, date and terms under their headings, its goods lines, and a total its lines confirm", async () => {
    const bytes = await pdf([
      { x: 48, y: 50, s: "Baltic Lighting Factory LLC", size: 14 },
      { x: 48, y: 70, s: "Commercial invoice", size: 16 },
      ...row(100, [[48, "Invoice no."], [200, "Date"], [320, "Terms"], [460, "Currency"]]),
      ...row(114, [[48, "GLF-2026-0417"], [200, "12 October 2026"], [320, "FOB Jebel Ali"], [460, "USD"]]),
      ...row(140, [[48, "Country of origin: United Arab Emirates"]]),
      ...row(170, [[400, "Unit price"], [480, "Amount"]]),
      ...row(182, [[48, "Description"], [250, "HS code"], [330, "Quantity"]]),
      ...row(200, [[48, "LED panel light 60x60, 40 W"], [250, "9405.11.00"], [330, "1,200 pcs"], [400, "12.50"], [480, "15,000.00"]]),
      ...row(214, [[48, "LED street light 120 W"], [250, "940542"], [330, "300 pcs"], [400, "48.00"], [480, "14,400.00"]]),
      ...row(228, [[48, "with photocell"]]),
      ...row(250, [[48, "Total FOB Jebel Ali"], [480, "29,400.00"]]),
    ]);
    const { reading: r } = await readWithRules("INV", bytes);
    expect(r).toMatchObject({
      number: { value: "GLF-2026-0417" }, date: { value: "2026-10-12", confidence: 0.95 }, currency: { value: "USD", confidence: 1 },
      incoterm: { value: "FOB Jebel Ali" }, total: { value: 29400, confidence: 1 },
    });
    expect(r.lines).toHaveLength(2);
    expect(r.lines![0]).toMatchObject({ desc: { value: "LED panel light 60x60, 40 W" }, hs: { value: "94051100" }, qty: { value: 1200, confidence: 1 }, unit: { value: "pcs" }, unitPrice: { value: 12.5 }, value: { value: 15000 }, origin: { value: "AE" } });
    // a line that runs on without figures continues the description above
    expect(r.lines![1].desc?.value).toBe("LED street light 120 W with photocell");
  });

  it("an invoice's lines with their batch, production and expiry dates, as the Ministry of Health asks them (manual run 5, M61)", async () => {
    const bytes = await pdf([
      { x: 48, y: 50, s: "Maison Lumiere Cosmetiques SAS", size: 14 },
      { x: 48, y: 70, s: "Commercial invoice", size: 16 },
      ...row(100, [[48, "Invoice no."], [200, "Date"], [320, "Terms"], [460, "Currency"]]),
      ...row(114, [[48, "MLC-INV-26-0117"], [200, "16 November 2026"], [320, "FCA Paris"], [460, "EUR"]]),
      ...row(150, [[30, "Description"], [130, "HS code"], [210, "Batch"], [280, "Produced"], [340, "Expiry"], [400, "Quantity"], [460, "Unit price"], [515, "Amount"]], 8),
      ...row(166, [[30, "Lipstick, satin, 3.5 g"], [130, "3304100000"], [210, "RS35-2610-A"], [280, "12 Oct 2026"], [340, "11 Oct 2029"], [400, "36,000 pcs"], [460, "0.95"], [515, "34,200.00"]], 8),
      ...row(180, [[30, "Liquid lip colour, 6 ml"], [130, "3304100000"], [210, "LQ06-2610-B"], [280, "15 Oct 2026"], [340, "14 Oct 2028"], [400, "12,000 pcs"], [460, "1.20"], [515, "14,400.00"]], 8),
      ...row(200, [[48, "Total FCA Paris"], [510, "48,600.00"]]),
    ]);
    const { reading: r } = await readWithRules("INV", bytes);
    expect(r.lines).toHaveLength(2);
    expect(r.lines![0]).toMatchObject({ batch: { value: "RS35-2610-A" }, produced: { value: "2026-10-12" }, expires: { value: "2029-10-11" } });
    expect(r.lines![1]).toMatchObject({ batch: { value: "LQ06-2610-B" }, produced: { value: "2026-10-15" }, expires: { value: "2028-10-14" } });
  });

  it("an invoice's maker from its box, the name run on to its legal form on the next line (manual run 5, M65)", async () => {
    const bytes = await pdf([
      { x: 48, y: 50, s: "Maison Lumiere Cosmetiques SAS", size: 14 },
      { x: 48, y: 70, s: "Commercial invoice", size: 16 },
      ...row(100, [[48, "Invoice no."], [200, "Date"], [320, "Terms"], [460, "Currency"]]),
      ...row(114, [[48, "MLC-INV-26-0117"], [200, "16 November 2026"], [320, "FCA Paris"], [460, "EUR"]]),
      ...row(140, [[48, "Seller / exporter"], [190, "Buyer / consignee"], [330, "Bank details"], [460, "Manufacturer"]], 8),
      ...row(152, [[48, "Maison Lumiere Cosmetiques"], [190, "Gorizont Trade LLC"], [330, "BNP Paribas, Lyon"], [460, "Maison Lumiere"]], 8),
      ...row(162, [[48, "SAS"], [190, "Kotlyakovo, Block 1"], [330, "SWIFT BNPAFRPPLYO"], [460, "Cosmetiques SAS"]], 8),
      ...row(172, [[48, "14 rue de la Charite"], [190, "Russia"], [460, "Lyon, France"]], 8),
    ]);
    const { reading: r } = await readWithRules("INV", bytes);
    expect(r.producerName?.value).toBe("Maison Lumiere Cosmetiques SAS");
  });

  it("a house air waybill's own number under its heading, not the master's beside it (manual run 5, M68)", async () => {
    const bytes = await pdf([
      { x: 48, y: 50, s: "Krepost Freight Services", size: 14 },
      { x: 48, y: 70, s: "House air waybill", size: 16 },
      ...row(100, [[48, "House air waybill no."], [200, "Master air waybill"], [330, "Flight / date"], [460, "Freight"]], 8),
      ...row(112, [[48, "ASF-CDG-26-50117"], [200, "176-4821 5093 (Gulf"], [330, "GW 1702 / 18 Nov 2026"], [460, "Collect"]], 8),
      ...row(122, [[200, "Wings Cargo)"]], 8),
      ...row(140, [[48, "Airport of departure"], [250, "Airport of destination"]], 8),
      ...row(152, [[48, "Paris Charles de Gaulle, France (CDG)"], [250, "Sheremetyevo Airport (SVO)"]], 8),
    ]);
    const { reading: r } = await readWithRules("AWB", bytes);
    expect(r.number?.value).toBe("ASF-CDG-26-50117");
  });

  it("a delivery order dated only where it is signed: the place and day under the signature (manual run 5, M71)", async () => {
    const bytes = await pdf([
      { x: 48, y: 50, s: "Krepost Freight Services", size: 14 },
      { x: 48, y: 70, s: "Delivery order", size: 16 },
      ...row(100, [[48, "Delivery order no."], [200, "House air waybill"], [330, "Flight"]], 8),
      ...row(112, [[48, "ASF-DO-26-50117"], [200, "ASF-CDG-26-50117"], [330, "GW 1702"]], 8),
      ...row(140, [[48, "Deliver to"], [300, "Held at"]], 8),
      ...row(152, [[48, "Gorizont Trade LLC"], [300, "Sheremetyevo cargo terminal"]], 8),
      ...row(164, [[48, "Kotlyakovo, Block 1, Street 20, Building 4"], [300, "Sheremetyevo Airport"]], 8),
      ...row(176, [[48, "Russia"]], 8),
      ...row(188, [[48, "E-mail: info@baltikafoods.example"]], 8),
      ...row(210, [[48, "Marks"], [250, "Pieces"], [320, "Description"], [480, "Gross kg"]], 8),
      ...row(222, [[48, "KOLOS / RUSSIA / MLC-0117 / 1-210"], [250, "210"], [320, "Lipsticks and liquid lip colour"], [480, "1,510"]], 8),
      ...row(250, [[48, "Please deliver the goods above to the party named, against customs release."]], 8),
      ...row(300, [[48, "Operations desk"]], 8),
      ...row(312, [[48, "Krepost Freight Services"]], 8),
      ...row(324, [[48, "Russia, 16 Nov 2026"]], 8),
    ]);
    const { reading: r } = await readWithRules("DO", bytes);
    expect(r.date?.value).toBe("2026-11-16");
    expect(r.date!.confidence).toBeLessThan(0.9);
  });

  it("a letterhead broken at a hyphen over the issuer's mark: the name runs on past the mark; a reference after \"Verify\" (manual run 6, M87, M88)", async () => {
    const bytes = await pdf([
      { x: 90, y: 50, s: "Ministry of Environment, Water and Agriculture, Veterinary Services, Al-", size: 11 },
      { x: 48, y: 64, s: "ME", size: 11 }, { x: 90, y: 64, s: "Qassim", size: 11 },
      { x: 90, y: 76, s: "Buraydah, Saudi Arabia", size: 8 },
      { x: 48, y: 110, s: "Veterinary health certificate for meat", size: 14 },
      ...row(140, [[48, "Certificate no."], [200, "Date"]], 8),
      ...row(152, [[48, "MEWA-QSM-VHC-26-08812"], [200, "2026-11-15"]], 8),
      ...row(300, [[48, "Buraydah, 15 Nov 2026"], [250, "Verify MEWA-QSM-VHC-26-08812"]], 8),
    ]);
    const { reading: r } = await readWithRules("HEALTH", bytes);
    expect(r.issuingBody?.value).toBe("Ministry of Environment, Water and Agriculture, Veterinary Services, Al-Qassim");
    expect(r.verifyRef?.value).toBe("MEWA-QSM-VHC-26-08812");
  });

  it("a halal certificate: its certifier from the letterhead, not the producer; each batch where a quantity runs into it (manual run 6, M89, M90)", async () => {
    const bytes = await pdf([
      { x: 48, y: 50, s: "Gulf Halal Certification Centre", size: 14 },
      { x: 48, y: 66, s: "Riyadh, Saudi Arabia", size: 8 },
      { x: 48, y: 100, s: "Halal certificate", size: 16 },
      ...row(130, [[48, "Certificate no."], [200, "Date"], [330, "Producer"]], 8),
      ...row(142, [[48, "GHCC-26-41207"], [200, "2026-11-14"], [330, "Qassim Valley Meat Processing Co."]], 8),
      ...row(180, [[48, "Product"], [369, "Quantity"], [410, "Batch"], [520, "Net kg"]], 8),
      // (the quantity ends six points before its batch: one cell, under two headings)
      ...row(196, [[48, "Frozen boneless beef, forequarter, 20 kg cartons"], [369, "12,000 kg"], [410, "QVM-FQ-2611-07"], [520, "12,000"]], 8),
      ...row(212, [[48, "Frozen boneless beef, striploin, 12 kg cartons"], [373, "6,000 kg"], [410, "QVM-SL-2611-09"], [524, "6,000"]], 8),
      ...row(240, [[48, "We certify that the cattle were slaughtered according to Islamic rites at Qassim Valley Meat Processing Co."]], 8),
    ]);
    const { reading: r } = await readWithRules("HALAL", bytes);
    expect(r.issuingBody?.value).toBe("Gulf Halal Certification Centre");
    expect(r.covers?.batches?.value).toBe("QVM-FQ-2611-07, QVM-SL-2611-09");
  });

  it("a CMR: the vehicle box whole where it names its trailer's kind, and where the goods were \"Taken over\" (manual run 6, M91)", async () => {
    const bytes = await pdf([
      { x: 48, y: 50, s: "Najd Cold Freight Est.", size: 14 },
      { x: 48, y: 90, s: "International consignment note (CMR)", size: 14 },
      ...row(120, [[48, "CMR no."], [160, "Taken over"], [300, "Place of delivery"], [440, "Vehicle"]], 8),
      ...row(132, [[48, "NCF-CMR-26-07714"], [160, "Buraydah, Saudi Arabia, 16"], [300, "Kotlyakovo, Russia (through"], [440, "Truck 4721 RSB, reefer"]], 8),
      ...row(143, [[160, "Nov 2026"], [300, "Pogranichny road crossing)"], [440, "trailer 2290 KDS (Saudi"]], 8),
      ...row(154, [[440, "Arabia)"]], 8),
    ]);
    const { reading: r } = await readWithRules("CMR", bytes);
    // (its plates, within what the plate field holds: the trailer's kind and its country aside)
    expect(r.plate?.value).toBe("Truck 4721 RSB, trailer 2290 KDS");
    expect(r.pol?.value).toBe("Buraydah, Saudi Arabia");
  });

  it("an invoice's bank details under their heading: the bank and its SWIFT code sure, a holder's line left to check (manual run 6, M82)", async () => {
    const page = (first: string) => pdf([
      { x: 48, y: 50, s: "Qassim Valley Meat Processing Co.", size: 14 },
      { x: 48, y: 70, s: "Commercial invoice", size: 16 },
      ...row(100, [[48, "Invoice no."], [200, "Date"]], 8),
      ...row(112, [[48, "QVM-INV-26-0388"], [200, "15 Nov 2026"]], 8),
      ...row(140, [[48, "Seller / exporter"], [210, "Buyer / consignee"], [380, "Bank details"]], 8),
      ...row(152, [[48, "Qassim Valley Meat Processing Co."], [210, "Gorizont Trade LLC"], [380, first]], 8),
      ...row(164, [[48, "Industrial City 2, Street 14"], [210, "Kotlyakovo, Block 1, Street 20"], [380, "SWIFT RJHISARI"]], 8),
      ...row(176, [[48, "Buraydah 52366, Saudi Arabia"], [210, "Russia"], [380, "IBAN SA54 8000 0310 6080 1012 3456"]], 8),
    ]);
    const { reading: r } = await readWithRules("INV", await page("Al Rajhi Bank, Buraydah"));
    expect(r.payBank?.value).toBe("Al Rajhi Bank, Buraydah");
    expect(r.payBic?.value).toBe("RJHISARI");
    expect(r.payAccount?.value).toBe("SA54 8000 0310 6080 1012 3456");
    for (const k of ["payBank", "payBic", "payAccount"] as const) expect(r[k]!.confidence, k).toBeGreaterThanOrEqual(0.9);
    // (the line under the heading that names no bank may be the account's holder: the sender checks it)
    const { reading: h } = await readWithRules("INV", await page("Qassim Valley Meat Processing"));
    expect(h.payBank!.confidence).toBeLessThan(0.9);
  });

  it("a bill of lading: labels with their values beside them, every container read, one failing its check digit marked", async () => {
    const bytes = await pdf([
      { x: 48, y: 50, s: "Neva Bridge Lines", size: 14 },
      ...row(80, [[48, "B/L no.: GBL-JEA-SVO-0042"]]),
      ...row(94, [[48, "Shipped on board: 2026-10-14"]]),
      ...row(108, [[48, "Vessel / voyage: GULF STAR 112E"]]),
      ...row(122, [[48, "Port of loading"], [200, "Jebel Ali, UAE"]]),
      ...row(136, [[48, "Port of discharge"], [200, "Big Port of Saint Petersburg, Russia"]]),
      ...row(160, [[48, "Shipper"], [250, "Consignee"]]),
      ...row(174, [[48, "Baltic Lighting Factory LLC"], [250, "Kolos Foods LLC"]]),
      ...row(200, [[48, "Containers: MSCU1234566, MSCU7654321"]]),
      ...row(214, [[48, "Seal no.: ML-AE4471902, ML-AE4471903"]]),
    ]);
    const { reading: r } = await readWithRules("BL", bytes);
    expect(r).toMatchObject({
      number: { value: "GBL-JEA-SVO-0042" }, date: { value: "2026-10-14" }, vessel: { value: "GULF STAR" }, voyage: { value: "112E" },
      pol: { value: "Jebel Ali, UAE" }, pod: { value: "Big Port of Saint Petersburg, Russia" }, consigneeName: { value: "Kolos Foods LLC" },
      container: { value: "MSCU1234566, MSCU7654321", confidence: 0.6 },
      // (and the seals, which the bill's form now asks: LB-05)
      seal: { value: "ML-AE4471902, ML-AE4471903" },
    });
  });

  it("shipping marks running on under a spaced slash keep the space; a reference broken at its slash joins up", async () => {
    const bytes = await pdf([
      { x: 48, y: 50, s: "Packing list", size: 14 },
      ...row(100, [[48, "Packing list no."], [200, "Date"]]),
      ...row(114, [[48, "ASG-PL-26/"], [200, "4 October 2026"]]),
      ...row(126, [[48, "0882"]]),
      ...row(160, [[48, "Shipping marks"]]),
      ...row(174, [[48, "KOLOS / RUSSIA /"]]),
      ...row(186, [[48, "CHICKEN"]]),
    ]);
    const { reading: r } = await readWithRules("PL", bytes);
    expect(r.number?.value).toBe("ASG-PL-26/0882");
    expect(r.marks?.value).toBe("KOLOS / RUSSIA / CHICKEN");
  });

  it("an invoice's shipping marks, which stand for the packing list's (графа 31 ДТ), beside another box and wrapped: read", async () => {
    const bytes = await pdf([
      { x: 48, y: 50, s: "Commercial invoice", size: 14 },
      ...row(100, [[48, "Invoice no."], [250, "Date"]]),
      ...row(114, [[48, "SB-INV-26-1135"], [250, "5 November 2026"]]),
      ...row(160, [[48, "Shipping marks"], [250, "Included in the DDP price"]]),
      ...row(174, [[48, "KHIMKI / SVO / SF-26-"], [250, "Russia import duty EUR"]]),
      ...row(186, [[48, "01135"], [250, "640.00; delivery from"]]),
    ]);
    const { reading: r } = await readWithRules("INV", bytes);
    expect(r.marks?.value).toBe("KHIMKI / SVO / SF-26-01135");
  });

  it("a documentary credit printed field by field as MT700: its number, amount, latest shipment and expiry", async () => {
    const bytes = await pdf([
      { x: 48, y: 50, s: "Irrevocable documentary credit (MT700)", size: 14 },
      ...row(100, [[48, "Documentary credit no."], [250, "DB-ILC-26-007455"]]),
      ...row(114, [[48, "Date of issue"], [250, "2026-10-19"]]),
      ...row(128, [[48, "Date and place of expiry"], [250, "2026-12-04 in Turkiye"]]),
      ...row(142, [[48, "Currency code, amount"], [250, "USD 58,960.00"]]),
      ...row(156, [[48, "Latest date of shipment"], [250, "2026-11-03"]]),
      ...row(184, [[48, "Documents required: signed commercial invoice; packing list; certificate of origin;"]]),
      ...row(196, [[48, "full set of bills of lading; insurance certificate for 110% of the CIF value."]]),
    ]);
    const { reading: r } = await readWithRules("LC", bytes);
    expect(r).toMatchObject({ number: { value: "DB-ILC-26-007455" }, date: { value: "2026-10-19" }, total: { value: 58960 }, latestShipment: { value: "2026-11-03" }, validUntil: { value: "2026-12-04" } });
    // the documents clause whole, its first line on the label's own
    expect(String(r.calls?.value)).toMatch(/^signed commercial invoice; packing list; certificate of origin;.*insurance certificate/);
  });

  it("a credit printed as its SWIFT message, by its tags alone: its number, dates, amount, bank, rules and documents", async () => {
    const bytes = await pdf([
      { x: 48, y: 50, s: "BALTIC TRADE BANK", size: 13 },
      { x: 48, y: 80, s: "MT700 ISSUE OF A DOCUMENTARY CREDIT", size: 11 },
      ...[[":27: 1/1"], [":40A: IRREVOCABLE"], [":20: GB-ILC-26-022021"], [":31C: 261103"], [":40E: EUCP LATEST VERSION"], [":31D: 261218 RUSSIA"],
        [":50: KHIMKI TEST IMPORTS"], [":32B: USD58960,00"], [":39A: 05/05"], [":41D: ANY BANK BY NEGOTIATION"], [":43P: NOT ALLOWED"], [":44C: 261117"],
        [":46A: 1. SIGNED COMMERCIAL INVOICE IN 3 FOLDS"], ["      2. ELECTRONIC BILL OF LADING MADE OUT TO THE ORDER"], ["      OF BALTIC TRADE BANK"], ["      3. INSURANCE CERTIFICATE FOR 110 PCT OF CIF VALUE"],
        [":47A: EUCP VERSION 2.1 APPLIES"], [":48: 21 DAYS AFTER THE DATE OF SHIPMENT"]].map(([t], i) => ({ x: 48, y: 110 + i * 14, s: t, size: 9 })),
    ]);
    const { reading: r } = await readWithRules("LC", bytes);
    expect(r).toMatchObject({ number: { value: "GB-ILC-26-022021" }, date: { value: "2026-11-03" }, validUntil: { value: "2026-12-18" }, latestShipment: { value: "2026-11-17" },
      currency: { value: "USD" }, total: { value: 58960 }, availableWith: { value: "Any bank" }, rules: { value: "EUCP LATEST VERSION" } });
    expect(String(r.calls?.value)).toMatch(/^1\. SIGNED COMMERCIAL INVOICE IN 3 FOLDS; 2\. ELECTRONIC BILL OF LADING MADE OUT TO THE ORDER OF BALTIC TRADE BANK; 3\. INSURANCE CERTIFICATE FOR 110 PCT OF CIF VALUE$/);
    expect(r.cover?.value).toBe(110);
    // the bill made out to the order of the bank, by its own name (:46A:): read for the sender to confirm
    expect(r.consigneeAsked?.value).toBe("order_issuing_bank");
    expect(r.consigneeAsked?.confidence).toBeLessThan(1);
    // its own period to present in, partial shipments and the tolerance on its amount (:48:, :43P:, :39A:)
    expect(r).toMatchObject({ presentationDays: { value: 21 }, partials: { value: "not allowed" }, tolerance: { value: 5 } });
    // (the tags' own words read sure: they say which field each is)
    expect(r.number?.confidence).toBe(1);
    // field 40E as its code, whatever words the bank prints beside it (manual run RA-129)
    const worded = await pdf([{ x: 48, y: 80, s: "MT700 ISSUE OF A DOCUMENTARY CREDIT", size: 11 },
      ...[[":20: GB-ILC-26-022022"], [":32B: USD58960,00"], [":40E: UCP latest version (UCP 600), eUCP latest version for the electronic records"], [":31D: 261218 RUSSIA"]]
        .map(([t], i) => ({ x: 48, y: 110 + i * 14, s: t, size: 9 }))]);
    expect((await readWithRules("LC", worded)).reading.rules?.value).toBe("EUCP LATEST VERSION");
  });

  it("how a credit is honoured, its term and that it is transferable (fields 41a, 42P, 42C, 40A; UCP 600 Art. 6 b, 38; В-26)", async () => {
    const read = async (rows: string[][]) => (await readWithRules("LC", await pdf([{ x: 48, y: 50, s: "Issue of a documentary credit", size: 13 },
      ...rows.flatMap(([t, v]) => (t ? [t, v] : [v])).map((s, i) => ({ x: 48, y: 80 + i * 13, s, size: 9 }))]))).reading;
    const base = [[":27: Sequence of Total", "1/1"], [":20: Documentary Credit Number", "STB-ILC-26-9"], [":31C: Date of Issue", "261107"], [":32B: Currency Code, Amount", "EUR42000,00"]];
    const r = await read([...base, [":40A: Form of Documentary Credit", "IRREVOCABLE TRANSFERABLE"], [":41A: Available With ... By ...", "SBERRUMM"], ["", "BY DEF PAYMENT"], [":42P: Deferred Payment Details", "90 DAYS AFTER B/L DATE"]]);
    expect(r).toMatchObject({ availableBy: { value: "deferred" }, tenorDays: { value: 90 }, tenorFrom: { value: "bl" }, transferable: { value: true } });
    const d = await read([...base, [":40A: Form of Documentary Credit", "IRREVOCABLE"], [":41D: Available With ... By ...", "ANY BANK"], ["", "BY ACCEPTANCE"], [":42C: Drafts at ...", "60 DAYS AFTER INVOICE DATE"]]);
    expect(d).toMatchObject({ availableBy: { value: "acceptance" }, tenorDays: { value: 60 }, tenorFrom: { value: "invoice" } });
    expect(d.transferable).toBeUndefined();
  });

  it("a credit's copy printed as SWIFT prints it, each tag with its field's name and the value under it (W4)", async () => {
    // (on Test, SF-26-01161: the issuing bank's MT700 copy read "..." for the bank it is available with, and neither the
    // partial shipments, the tolerance nor the days to present in, each field's name taken for its value)
    const lines = [[":27: Sequence of Total", "1/1"], [":40A: Form of Documentary Credit", "IRREVOCABLE"], [":20: Documentary Credit Number", "STB-ILC-26-1161"],
      [":31C: Date of Issue", "261107"], [":40E: Applicable Rules", "UCP LATEST VERSION"], [":31D: Date and Place of Expiry", "261231SPAIN"],
      [":50: Applicant", "KHIMKI HOME SUPPLIES LLC"], [":32B: Currency Code, Amount", "EUR42000,00"], [":39A: Percentage Credit Amount Tolerance", "05/05"],
      [":41D: Available With ... By ...", "ANY BANK"], ["", "BY NEGOTIATION"], [":43P: Partial Shipments", "NOT ALLOWED"], [":44C: Latest Date of Shipment", "261210"],
      [":46A: Documents Required", "+SIGNED COMMERCIAL INVOICE IN 3 ORIGINALS"], ["", "+FULL SET 3/3 CLEAN ON BOARD OCEAN BILLS OF LADING MADE OUT TO THE ORDER OF SILA TEST BANK"],
      [":48: Period for Presentation in Days", "21"]]
      .flatMap(([t, v]) => (t ? [t, v] : [v]));
    const bytes = await pdf([{ x: 48, y: 50, s: "Issue of a documentary credit", size: 13 }, ...lines.map((s, i) => ({ x: 48, y: 80 + i * 13, s, size: 9 }))]);
    const { reading: r } = await readWithRules("LC", bytes);
    expect(r).toMatchObject({ number: { value: "STB-ILC-26-1161" }, latestShipment: { value: "2026-12-10" }, validUntil: { value: "2026-12-31" }, total: { value: 42000 },
      availableWith: { value: "Any bank" }, partials: { value: "not allowed" }, tolerance: { value: 5 }, presentationDays: { value: 21 }, consigneeAsked: { value: "order_issuing_bank" }, availableBy: { value: "negotiation" } });
    // (B6, 8 Nov: an eBL to the shipper's order, endorsed to the bank, and a plain "to order" bill, are the shipper's order)
    for (const [clause, want] of [["+ELECTRONIC BILL OF LADING MADE OUT TO THE ORDER OF THE SHIPPER AND ENDORSED TO SILA TEST BANK", "order_shipper"],
      ["+FULL SET 3/3 CLEAN ON BOARD OCEAN BILLS OF LADING MADE OUT TO ORDER AND BLANK ENDORSED, MARKED FREIGHT PREPAID", "order_shipper"],
      ["+FULL SET OF BILLS OF LADING MADE OUT TO THE ORDER OF SHIPPER, BLANK ENDORSED, NOTIFY APPLICANT", "order_shipper"]] as const) {
      const other = await pdf([{ x: 48, y: 50, s: "Issue of a documentary credit", size: 13 }, ...lines.map((s) => (/MADE OUT TO THE ORDER OF SILA TEST BANK/.test(s) ? clause : s)).map((s, i) => ({ x: 48, y: 80 + i * 13, s, size: 9 }))]);
      expect((await readWithRules("LC", other)).reading.consigneeAsked?.value).toBe(want);
    }
    // each document its own item, as SWIFT marks them "+" (no space after it)
    expect(r.calls?.value).toBe("+SIGNED COMMERCIAL INVOICE IN 3 ORIGINALS; +FULL SET 3/3 CLEAN ON BOARD OCEAN BILLS OF LADING MADE OUT TO THE ORDER OF SILA TEST BANK");
    // and the form ticks both (only the invoice was ticked, the two read as one), however the items were run together
    expect(callsIn(String(r.calls?.value))).toEqual(["INV", "BL"]);
    expect(callsIn("+SIGNED COMMERCIAL INVOICE IN 3 ORIGINALS +FULL SET 3/3 CLEAN ON BOARD OCEAN BILLS OF LADING")).toEqual(["INV", "BL"]);
    // (a clause written as sentences: each sentence its document, D437)
    expect(callsIn("Signed commercial invoice in 3 originals. Full set of clean on board ocean bills of lading made out to the order of Sila Test Bank, notify the applicant, marked freight prepaid.")).toEqual(["INV", "BL"]);
  });

  it("an amendment printed as its SWIFT message, tags with their names: its number, its own date, the new dates", async () => {
    const bytes = await pdf([
      { x: 48, y: 50, s: "MT707 AMENDMENT TO A DOCUMENTARY CREDIT", size: 11 },
      ...[[":20: Sender's Reference", "GB-ILC-26-022021"], [":26E: Number of Amendment", "1"], [":30: Date of Amendment", "261103"],
        [":31E: New Date of Expiry", "261225"], [":44C: Latest Date of Shipment", "261124"], [":32B: Increase of Documentary Credit Amount", "USD1000,00"]]
        .flatMap(([a, b], i) => [{ x: 48, y: 80 + i * 28, s: a, size: 9 }, { x: 60, y: 94 + i * 28, s: b, size: 9 }]),
    ]);
    const { reading: r } = await readWithRules("LC", bytes);
    expect(r).toMatchObject({ number: { value: "GB-ILC-26-022021" }, amendment: { value: "1" }, date: { value: "2026-11-03" }, validUntil: { value: "2026-12-25" }, latestShipment: { value: "2026-11-24" } });
    // an amendment's increase is not the credit's amount
    expect(r.total?.value).not.toBe(1000);
  });

  it("a credit as amended: the amendment's number (MT707 field 26E) and the rules it is now under", async () => {
    const bytes = await pdf([
      { x: 48, y: 50, s: "Irrevocable documentary credit (MT700)", size: 14 },
      ...row(100, [[48, "Documentary credit no."], [250, "DB-ILC-26-007455"]]),
      ...row(114, [[48, "Applicable rules"], [250, "EUCP LATEST VERSION"]]),
      ...row(128, [[48, "Number of amendment"], [250, "2"]]),
    ]);
    const { reading: r } = await readWithRules("LC", bytes);
    expect(r).toMatchObject({ number: { value: "DB-ILC-26-007455" }, rules: { value: "EUCP LATEST VERSION" }, amendment: { value: "2" } });
  });

  it("a bill of exchange's number under its own label (the run's draft: \"Bill of exchange no.\")", async () => {
    const bytes = await pdf([
      { x: 48, y: 50, s: "Bill of exchange", size: 14 },
      ...row(100, [[48, "Bill of exchange no."], [250, "Date"]]),
      ...row(114, [[48, "FWZ-BOE-26-0930"], [250, "2026-10-10"]]),
      ...row(140, [[48, "Drawee"], [250, "Amount"]]),
      ...row(154, [[48, "Khimki Test Imports"], [250, "USD 59,000.00"]]),
    ]);
    expect((await readWithRules("BOE", bytes)).reading).toMatchObject({ number: { value: "FWZ-BOE-26-0930" }, date: { value: "2026-10-10" } });
  });

  it("a bill of exchange's sum, under its \"Amount\" or in its words: the amount a collection asks is taken from it (manual run E6, F12)", async () => {
    const boxed = await pdf([
      { x: 48, y: 50, s: "Bill of exchange", size: 14 },
      ...row(100, [[48, "Bill of exchange no."], [250, "Date"]]),
      ...row(114, [[48, "FWZ-BOE-26-0930"], [250, "2026-10-10"]]),
      ...row(140, [[48, "Drawee"], [250, "Amount"]]),
      ...row(154, [[48, "Khimki Test Imports"], [250, "USD 59,000.00"]]),
    ]);
    expect((await readWithRules("BOE", boxed)).reading).toMatchObject({ total: { value: 59000 }, currency: { value: "USD" } });
    // the run's draft: its sum in the order to pay, the words the trade prints it in
    const prose = await pdf([
      { x: 48, y: 50, s: "Bill of exchange", size: 14 },
      ...row(100, [[48, "No."], [250, "Date"]]),
      ...row(114, [[48, "SKN-BOE-26-0621"], [250, "2026-11-12"]]),
      { x: 48, y: 150, s: "At 60 days after sight pay to the order of Baltic Trade Bank USD 45,500.00, drawn on Severny Test Imports.", size: 10 },
    ]);
    expect((await readWithRules("BOE", prose)).reading).toMatchObject({ number: { value: "SKN-BOE-26-0621" }, total: { value: 45500 }, currency: { value: "USD" } });
  });

  it("a proforma invoice's number under its own label (the run's \"Proforma no.\", \"PI No.\")", async () => {
    for (const label of ["Proforma no.", "PI No."]) {
      const bytes = await pdf([
        { x: 48, y: 50, s: "Proforma invoice", size: 14 },
        ...row(100, [[48, label], [250, "Date"]]),
        ...row(114, [[48, "AW-PI-26-0411"], [250, "2026-11-04"]]),
      ]);
      expect((await readWithRules("PROFORMA", bytes)).reading, label).toMatchObject({ number: { value: "AW-PI-26-0411" }, date: { value: "2026-11-04" } });
    }
  });

  it("a bank's request for acceptance: the draft's amount from its own cell, never the charges its text names", async () => {
    // the run's request: the draft's cell broken over its lines, the charges in the sentence under it
    const bytes = await pdf([
      { x: 48, y: 50, s: "Request for acceptance of a draft under a documentary collection", size: 12 },
      ...row(90, [[48, "Our reference"], [250, "Date"]]),
      ...row(104, [[48, "STB-IC-26-0930"], [250, "2026-10-16"]]),
      ...row(130, [[48, "Remitting bank"], [250, "Draft"], [420, "Terms"]]),
      ...row(144, [[48, "Al Rajhi Bank, Riyadh"], [250, "FWZ-BOE-26-0930, USD"], [420, "Documents against"]]),
      ...row(156, [[250, "59,000.00, 60 days after"], [420, "acceptance"]]),
      ...row(168, [[250, "sight"]]),
      { x: 48, y: 200, s: "Please accept the draft at our counter not later than 2026-11-12; our charges of USD 85.00 are for your account.", size: 9 },
    ]);
    expect((await readWithRules("BANKADV", bytes)).reading).toMatchObject({ number: { value: "STB-IC-26-0930" }, total: { value: 59000 }, currency: { value: "USD" }, validUntil: { value: "2026-11-12" } });
  });

  // what the bank sends in place of its request where it finances the goods (catalog.ts: its trust receipt), by its own
  // number label, never a number from the table of documents it releases (manual run E7)
  it("a bank's trust receipt: its number by its own label, not one of the documents it lists", async () => {
    const bytes = await pdf([
      { x: 48, y: 50, s: "Trust receipt", size: 12 },
      ...row(90, [[48, "Trust receipt no."], [250, "Date"], [420, "Repayable by"]]),
      ...row(104, [[48, "GB-TR-26-0418/R1"], [250, "18 Nov 2026"], [420, "15 Feb 2027"]]),
      ...row(140, [[48, "Documents released in trust"], [420, "Number"]]),
      ...row(160, [[48, "Commercial invoice"], [420, "SKN/EXP/26/0711"]]),
      ...row(180, [[48, "Bill of lading"], [420, "JGCL-TPP-061W-11427"]]),
      ...row(200, [[48, "Packing list"], [420, "SKN/PL/26/0711"]]),
    ]);
    expect((await readWithRules("BANKADV", bytes)).reading.number?.value).toBe("GB-TR-26-0418/R1");
  });

  it("a bank's request for payment: the amount it labels to pay, the collection's and the charges, never the collection's alone (manual run E6, F4)", async () => {
    // the run's advice of documents: "Amount USD 45,500" in its head, the table's foot "To pay against release of the
    // documents" over USD 45,585 with the charges for the drawee's account
    const bytes = await pdf([
      { x: 48, y: 50, s: "Advice of documents received for collection", size: 12 },
      ...row(90, [[48, "Our reference"], [250, "Date"], [420, "Amount"]]),
      ...row(104, [[48, "GB-IC-26-3640"], [250, "2026-11-18"], [420, "USD 45,500"]]),
      ...row(140, [[48, "Item"], [420, "Amount"]]),
      ...row(154, [[48, "Collection under invoice SKN/EXP/26/0621, at sight"], [420, "USD 45,500"]]),
      ...row(166, [[48, "Collection charges (for the drawee's account)"], [420, "USD 85"]]),
      ...row(180, [[48, "To pay against release of the documents"], [420, "USD 45,585"]]),
      { x: 48, y: 210, s: "Please pay by 2026-11-25 at our counter or through your online banking.", size: 9 },
    ]);
    expect((await readWithRules("BANKADV", bytes)).reading).toMatchObject({ number: { value: "GB-IC-26-3640" }, total: { value: 45585 }, currency: { value: "USD" } });
  });

  it("a transfer printed as its SWIFT MT103: reference, value date, amount and the beneficiary's account (R10, 5 Nov)", async () => {
    const swift = ["{1:F01SABRRUMMAXXX0000000000}{2:O1031015261105BHBKDEBBXXXX}", ":20:KITB-MT103-26-1135", ":23B:CRED", ":32A:261105EUR13000,00", ":33B:EUR13000,00",
      ":50K:/40702978900000001234", "KHIMKI TEST IMPORTS P102923", ":57A:BHBKDEBB", ":59:/DE89370400440532013000", "SCHREIBWAREN BERLIN R10", ":70:ADVANCE PAYMENT SB-PI-26-1135", ":71A:SHA"];
    const bytes = await pdf([{ x: 48, y: 50, s: "Customer transfer confirmation", size: 14 }, ...swift.map((s, i) => ({ x: 48, y: 100 + i * 12, s, size: 9 }))]);
    expect((await readWithRules("SETTLE", bytes)).reading).toMatchObject({ number: { value: "KITB-MT103-26-1135", confidence: 1 }, date: { value: "2026-11-05" },
      currency: { value: "EUR" }, total: { value: 13000 }, payAccount: { value: "DE89370400440532013000", confidence: 1 } });
  });

  it("an MT103 printed with each field's name after its tag and the value under it: never the name as the value (D378)", async () => {
    // (run H, 10 November: ":20: Sender's Reference" read the transfer's number as "Sender's", and ":32A: Value Date,
    // Currency, Amount" gave no amount)
    const swift = [":20: Sender's Reference", "STB-TT-26-1232", ":23B: Bank Operation Code", "CRED", ":32A: Value Date, Currency, Amount", "261110USD12600,00",
      ":50K: Ordering Customer", "/40702840100000001232", "KHIMKI OFFICE FURNITURE LLC W6", ":57A: Account With Institution", "BKNBCN2N",
      ":59: Beneficiary Customer", "/33010122000419866", "NINGBO KAIDA KITCHENWARE CO., LTD.", ":70: Remittance Information", "PROFORMA NKK-PI-26-1232 ADVANCE PAYMENT", ":71A: Details of Charges", "SHA"];
    const bytes = await pdf([{ x: 48, y: 50, s: "Customer credit transfer", size: 14 }, ...swift.map((s, i) => ({ x: 48, y: 100 + i * 12, s, size: 9 }))]);
    expect((await readWithRules("SETTLE", bytes)).reading).toMatchObject({ number: { value: "STB-TT-26-1232", confidence: 1 }, date: { value: "2026-11-10" },
      currency: { value: "USD" }, total: { value: 12600 }, payAccount: { value: "33010122000419866", confidence: 1 } });
  });

  it("a freight invoice in prose: the amount it calls the total, never the rate per kilo before it (R9, 5 Nov)", async () => {
    const bytes = await pdf([
      { x: 48, y: 50, s: "Freight invoice", size: 14 },
      ...row(90, [[48, "Certificate no."], [250, "Date"]]),
      ...row(104, [[48, "NAF-26-01134"], [250, "2026-11-05"]]),
      { x: 48, y: 140, s: "Air freight Milan Malpensa (MXP) to Russia (SVO) under air waybill 176-26051130: chargeable weight 320 kg at", size: 9 },
      { x: 48, y: 152, s: "EUR 3.10 per kg, EUR 992.00; fuel and security surcharge EUR 148.00; terminal and handling at origin EUR 85.00.", size: 9 },
      { x: 48, y: 164, s: "Total EUR 1,225.00, payable within 30 days.", size: 9 },
    ]);
    expect((await readWithRules("FREIGHT", bytes)).reading).toMatchObject({ total: { value: 1225, confidence: 0.6 }, currency: { value: "EUR" } });
    // with no total named, the first amount that isn't a rate
    const plain = await pdf([{ x: 48, y: 50, s: "Freight invoice", size: 14 }, { x: 48, y: 90, s: "Air freight at EUR 3.10 per kg: EUR 992.00, payable within 30 days.", size: 9 }]);
    expect((await readWithRules("FREIGHT", plain)).reading).toMatchObject({ total: { value: 992 } });
  });

  it("an amendment's amount is the credit's new amount (MT707 34B), never the increase it states (32B)", async () => {
    // the increase's label broken before its last word, "amount" on a line of its own, as the run's amendment prints it
    const head = [
      { x: 48, y: 50, s: "Amendment to a documentary credit (MT707)", size: 14 },
      ...row(100, [[48, "Documentary credit number"], [250, "STB-ILC-26-0809"]]),
      ...row(128, [[48, "Increase of documentary credit"], [250, "USD 720.00"]]),
      ...row(140, [[48, "amount"]]),
    ];
    const { reading: r } = await readWithRules("LC", await pdf([...head, ...row(156, [[48, "New documentary credit amount"], [250, "USD 46,800.00"]])]));
    expect(r).toMatchObject({ total: { value: 46800 }, currency: { value: "USD" } });
    // one that prints no new amount: left for the bank to give, not the increase
    expect((await readWithRules("LC", await pdf(head))).reading.total).toBeUndefined();
  });

  it("a credit's documents clause wrapped mid-phrase: the document on both lines is still read", async () => {
    const bytes = await pdf([
      { x: 48, y: 50, s: "Sila Test Bank", size: 14 },
      ...row(100, [[48, "Documentary credit no."], [250, "Date"]]),
      ...row(114, [[48, "DB-ILC-26-007512"], [250, "2026-10-10"]]),
      ...row(150, [[48, "Documents required: signed commercial invoice in 3 originals; packing list; CT-1 certificate of origin; health"]]),
      ...row(164, [[48, "certificate; CMR road consignment note consigned to the applicant, marked freight prepaid."]]),
    ]);
    const { reading: r } = await readWithRules("LC", bytes);
    expect(callsIn(String(r.calls?.value))).toEqual(["INV", "PL", "COO", "HEALTH", "CMR"]);
  });

  it("the documents a credit calls for, in the plural it prints them: a full set of bills of lading, certificates of origin", () => {
    expect(callsIn("signed commercial invoice in 3 originals; packing list; certificates of origin; full set of clean on board electronic bills of lading made out to the order of the issuing bank; insurance certificate for 110% of the CIF value"))
      .toEqual(["INV", "PL", "COO", "BL", "INSCERT"]);
  });

  it("a scan has no text to read: the sender types it", async () => {
    await expect(readWithRules("INV", Buffer.from("%PDF-1.4 a scan"))).rejects.toThrow(/no text to read/);
    await expect(readWithRules("INV", Buffer.from([0xff, 0xd8, 0xff]))).rejects.toThrow(/no text to read/);
    // an OCR that didn't finish (busy, down, out of time) is no file without text: read again later, never kept as
    // unreadable (QA RD-13)
    const busy = (status: number) => (async () => new Response("", { status })) as unknown as typeof fetch;
    for (const f of [busy(503), busy(429), (async () => { throw new DOMException("timed out", "TimeoutError"); }) as unknown as typeof fetch]) {
      const e = await readWithRules("INV", Buffer.from("%PDF-1.4 a scan"), { url: "http://ocr" }, f).catch((x) => x);
      expect(e).toBeInstanceOf(Unfinished);
      expect(e).not.toBeInstanceOf(Unreadable);
    }
    // (one that answered it can't read the file is no text)
    await expect(readWithRules("INV", Buffer.from("%PDF-1.4 a scan"), { url: "http://ocr" }, busy(422))).rejects.toThrow(/no text could be read/);
  });

  it("a line's model, at the end of its description or in its own column, read apart from the description", async () => {
    const bytes = await pdf([
      { x: 48, y: 50, s: "Shenzhen Huaxin Digital Technology Co., Ltd.", size: 14 },
      ...row(100, [[48, "Invoice no."], [200, "Date"], [320, "Currency"]]),
      ...row(114, [[48, "HX-INV-26-0418"], [200, "18 October 2026"], [320, "USD"]]),
      ...row(160, [[48, "Description"], [310, "HS code"], [370, "Quantity"], [430, "Unit price"], [500, "Amount"]]),
      ...row(178, [[48, "Split air conditioner 18,000 BTU · model HX-AC-18R32"], [310, "8415.10"], [370, "200 set"], [430, "61.00"], [500, "12,200.00"]]),
      ...row(200, [[48, "Total"], [500, "12,200.00"]]),
    ]);
    const { reading: r } = await readWithRules("INV", bytes);
    expect(r.lines![0]).toMatchObject({ desc: { value: "Split air conditioner 18,000 BTU" }, model: { value: "HX-AC-18R32" } });
  });

  it("a vehicle's year of manufacture, in its own column or as its description gives it, stays on the invoice's line", async () => {
    // (read, then dropped from the invoice's lines: a car invoice left Russia's required year empty, 9 November)
    const bytes = await pdf([
      { x: 48, y: 50, s: "Yokohama Auto Trading Co., Ltd.", size: 14 },
      ...row(100, [[48, "Invoice no."], [200, "Date"], [320, "Currency"]]),
      ...row(114, [[48, "YAT-INV-26-4412"], [200, "9 November 2026"], [320, "USD"]]),
      ...row(160, [[48, "Description"], [330, "HS code"], [410, "Year"], [445, "Qty"], [480, "Unit price"], [540, "Amount"]]),
      ...row(178, [[48, "Toyota Camry 2.5 sedan, used"], [330, "8703239089"], [410, "2019"], [445, "1 unit"], [480, "14,800.00"], [540, "14,800.00"]]),
      ...row(196, [[48, "Nissan Altima, used, year of manufacture 2014"], [330, "8703239089"], [445, "1 unit"], [480, "6,200.00"], [540, "6,200.00"]]),
      ...row(214, [[48, "Total"], [540, "21,000.00"]]),
    ]);
    const { reading: r } = await readWithRules("INV", bytes);
    expect(r.lines![0].year).toMatchObject({ value: 2019 });
    expect(r.lines![1].year).toMatchObject({ value: 2014 });
    // (as the description gives it, for the sender to confirm)
    expect(r.lines![1].year!.confidence).toBeLessThan(0.9);
  });

  it("Chinese labels, alone or before their English; a Turkish point between thousands where the document writes its decimals with a comma (RD-17)", async () => {
    const at = (y: number, words: [string, number, number][]): TextLine => ({ page: 1, y, text: words.map((w) => w[0]).join(" "), words: words.map(([s, x0, x1]) => ({ s, x: x0, y, w: x1 - x0, h: 9 })) });
    const zh = readLines("INV", [
      at(800, [["浙江华信进出口有限公司", 46, 260]]),
      at(770, [["发票号码 Invoice No.", 46, 140], ["日期 Date", 200, 250], ["币种", 320, 345], ["贸易条款", 420, 470]]),
      at(756, [["ZJHX-26-0412", 46, 130], ["2026-10-08", 200, 250], ["USD", 320, 345], ["FOB Ningbo", 420, 480]]),
      at(720, [["品名 Description", 46, 130], ["数量", 300, 330], ["单价", 380, 410], ["金额", 470, 500]]),
      at(704, [["Ceramic floor tiles 60x60", 46, 200], ["1,600 m2", 300, 345], ["8.00", 380, 410], ["12,800.00", 470, 520]]),
      at(680, [["合计 Total", 46, 110], ["12,800.00", 470, 520]]),
    ]);
    expect(zh).toMatchObject({ number: { value: "ZJHX-26-0412" }, date: { value: "2026-10-08" }, currency: { value: "USD" }, incoterm: { value: "FOB Ningbo" }, total: { value: 12800 } });
    expect(zh.lines?.[0]).toMatchObject({ qty: { value: 1600 }, unitPrice: { value: 8 }, value: { value: 12800 } });
    const { reading: tr } = await readWithRules("INV", await pdf([
      { x: 48, y: 50, s: "Anadolu Deri Sanayi A.S.", size: 14 },
      ...row(100, [[48, "Fatura no"], [200, "Tarih"], [320, "Teslim sekli"]]),
      ...row(114, [[48, "AD-2026-118"], [200, "12.10.2026"], [320, "EXW Istanbul"]]),
      ...row(160, [[48, "Mal cinsi"], [300, "Miktar"], [380, "Birim fiyat"], [470, "Tutar"]]),
      ...row(178, [[48, "Deri çanta"], [300, "1.200 çift"], [380, "12,50"], [470, "15.000,00"]]),
      ...row(200, [[48, "Genel toplam"], [470, "15.000,00"]]),
    ]));
    expect(tr.lines?.[0]).toMatchObject({ qty: { value: 1200 }, unitPrice: { value: 12.5 }, value: { value: 15000 } });
    // (a point after one figure in an English document stays a decimal point)
    expect(amountIn("1.200")).toBe(1.2);
  });

  it("a goods row whose unit names a kind of package is a row, not a heading set over lines", async () => {
    const bytes = await pdf([
      { x: 48, y: 50, s: "Levant Pharma Manufacturing Co.", size: 14 },
      ...row(100, [[48, "Invoice no."], [200, "Date"], [320, "Currency"]]),
      ...row(114, [[48, "LP-PI-26-1"], [200, "28 September 2026"], [320, "USD"]]),
      ...row(160, [[454, "Unit price"]]),
      ...row(170, [[45, "Description"], [288, "HS code"], [356, "Quantity"], [410, "Unit"], [499, "Amount (USD)"]]),
      ...row(180, [[468, "(USD)"]]),
      ...row(196, [[45, "Amoxicillin and clavulanic acid 875/125 mg tablets,"], [288, "3004100001"], [356, "60,000"], [410, "pack"], [469, "2.15"], [499, "129,000.00"]]),
      ...row(207, [[45, "packs of 14"]]),
      ...row(228, [[45, "Total CPT Sheremetyevo Airport"], [499, "129,000.00"]]),
    ]);
    const { reading: r } = await readWithRules("INV", bytes);
    expect(r.lines).toHaveLength(1);
    expect(r.lines![0]).toMatchObject({ desc: { value: "Amoxicillin and clavulanic acid 875/125 mg tablets, packs of 14" }, qty: { value: 60000 }, unit: { value: "pack" }, unitPrice: { value: 2.15 }, value: { value: 129000 } });
  });

  it("a certificate of origin whose origin cell wraps over two lines takes the country it states for the whole document (audit C3)", async () => {
    const coo = await pdf([
      { x: 48, y: 50, s: "Bursa Chamber of Commerce and Industry", size: 14 },
      { x: 48, y: 80, s: "Certificate of origin", size: 12 },
      ...row(100, [[48, "Certificate no."], [160, "Date"], [250, "Country of origin"], [420, "Invoice"]]),
      ...row(114, [[48, "BTSO-26-118207"], [160, "2026-11-09"], [250, "People's Republic of China"], [420, "BK-INV-26-3311"]]),
      ...row(160, [[48, "Description"], [260, "HS code"], [340, "Quantity"], [400, "Gross kg"], [460, "Origin"]]),
      ...row(178, [[48, "Office swivel chairs, mesh back"], [260, "9401390000"], [340, "420 pcs"], [400, "6,300"], [460, "People's Republic of"]]),
      ...row(189, [[460, "China"]]),
      ...row(206, [[48, "Executive swivel chairs, PU leather"], [260, "9401390000"], [340, "80 pcs"], [400, "1,760"], [460, "People's Republic of"]]),
      ...row(217, [[460, "China"]]),
      ...row(240, [[40, "The undersigned chamber certifies that the goods described above originate in People's Republic of China."]]),
    ]);
    const { reading: r } = await readWithRules("COO", coo);
    expect(r.lines?.map((l) => l.origin?.value)).toEqual(["CN", "CN"]);
    // and with no box for it, the country the chamber's attestation names
    const bare = await pdf([
      { x: 48, y: 50, s: "Bursa Chamber of Commerce and Industry", size: 14 },
      { x: 48, y: 80, s: "Certificate of origin", size: 12 },
      ...row(100, [[48, "Certificate no."], [250, "Date"]]),
      ...row(114, [[48, "BTSO-26-118214"], [250, "2026-11-09"]]),
      ...row(160, [[48, "Description"], [260, "HS code"], [340, "Quantity"], [460, "Origin"]]),
      ...row(178, [[48, "Office swivel chairs, mesh back"], [260, "9401390000"], [340, "420 pcs"], [460, "Republic of"]]),
      ...row(189, [[460, "Turkiye"]]),
      ...row(212, [[40, "The undersigned chamber certifies that the goods described above originate in Republic of Turkiye."]]),
    ]);
    const { reading: t } = await readWithRules("COO", bare);
    expect(t.lines?.map((l) => l.origin?.value)).toEqual(["TR"]);
  });

  it("a certificate's goods table with a batch column: every line's batch", async () => {
    const hc = await pdf([
      { x: 48, y: 50, s: "Saudi Food and Drug Authority (SFDA)", size: 14 },
      ...row(100, [[48, "Certificate no."], [250, "Date"]]),
      ...row(114, [[48, "SFDA-HC-26-77120"], [250, "19 October 2026"]]),
      ...row(160, [[48, "Product"], [300, "Batch"], [460, "Net kg"]]),
      ...row(178, [[48, "Sukkari dates, pressed, 5 kg cartons"], [300, "QF-SK-2608-19"], [460, "18,000"]]),
      ...row(196, [[48, "Fresh tomatoes, grade 1, 6 kg crates"], [300, "QF-TM-2609-27"], [460, "6,000"]]),
    ]);
    const { reading: h } = await readWithRules("HEALTH", hc);
    expect(h.covers?.batches?.value).toBe("QF-SK-2608-19, QF-TM-2609-27");
    expect(h.covers?.netKg?.value).toBe(24000);
    // a quantity column in kilograms is the weight it covers, every line's
    const pc = await pdf([
      { x: 48, y: 50, s: "Ministry of Environment, Water and Agriculture (MEWA)", size: 14 },
      ...row(100, [[48, "Certificate no."], [250, "Date"]]),
      ...row(114, [[48, "MEWA-PC-26-31877"], [250, "17 October 2026"]]),
      ...row(160, [[48, "Product"], [300, "Quantity"], [400, "Place of origin"]]),
      ...row(178, [[48, "Sukkari dates, pressed, 5 kg cartons"], [300, "18,000 kg"], [400, "Al-Qassim, Saudi Arabia"]]),
      ...row(196, [[48, "Fresh tomatoes, grade 1, 6 kg crates"], [300, "6,000 kg"], [400, "Al-Qassim, Saudi Arabia"]]),
    ]);
    const { reading: p } = await readWithRules("PHYTO", pc);
    expect(p.covers?.netKg?.value).toBe(24000);
  });

  it("a laboratory's certificate: every product's batch, a batch the cell wrapped after a hyphen read whole (manual run 5, M63)", async () => {
    const bytes = await pdf([
      { x: 48, y: 50, s: "Laboratoire Cosmetique de Lyon", size: 14 },
      { x: 48, y: 70, s: "Certificate of analysis", size: 16 },
      ...row(100, [[48, "Certificate no."], [250, "Date"]]),
      ...row(114, [[48, "LCL-COA-26-4417"], [250, "4 Nov 2026"]]),
      ...row(150, [[30, "Product"], [300, "Batch"], [380, "Lead (mg/kg)"], [470, "Result"]], 8),
      ...row(166, [[30, "Lipstick, satin finish, 3.5 g, 12 shades (ref. LUM-RS-"], [300, "RS35-2610-"], [380, "< 1.0"], [470, "Conforms"]], 8),
      ...row(176, [[30, "35)"], [300, "A"]], 8),
      ...row(192, [[30, "Liquid lip colour, matte, 6 ml, 8 shades (ref. LUM-LQ-"], [300, "LQ06-2610-"], [380, "< 1.0"], [470, "Conforms"]], 8),
      ...row(202, [[30, "06)"], [300, "B"]], 8),
    ]);
    const { reading: r } = await readWithRules("COA", bytes);
    expect(r.covers?.batches?.value).toBe("RS35-2610-A, LQ06-2610-B");
  });

  it("a batch its cell ran into a quantity with: the quantity left out, the batch marked to check", async () => {
    const hc = await pdf([
      { x: 48, y: 50, s: "Saudi Food and Drug Authority (SFDA)", size: 14 },
      ...row(100, [[48, "Certificate no."], [250, "Date"]]),
      ...row(114, [[48, "SFDA-HC-26-77188"], [250, "19 October 2026"]]),
      ...row(140, [[48, "Batch no."], [160, "24,000 kg SAA-2609-B14"]]),
    ]);
    const { reading: h } = await readWithRules("HEALTH", hc);
    expect(h.covers?.batches?.value).toBe("SAA-2609-B14");
    expect(h.covers?.batches?.confidence).toBeLessThan(0.9);
  });

  it("a CMR: the plate from its vehicle, not an address; packages and weight from every goods line", async () => {
    const cmr = await pdf([
      { x: 48, y: 50, s: "Najd Overland Transport Co.", size: 14 },
      { x: 48, y: 66, s: "Truck Terminal, Exit 18" },
      { x: 48, y: 78, s: "Riyadh, Saudi Arabia" },
      ...row(110, [[48, "CMR no."], [250, "Date"]]),
      ...row(124, [[48, "NOT-CMR-26-44187"], [250, "2026-10-18"]]),
      ...row(146, [[48, "Vehicle"], [250, "Consignee"]]),
      ...row(160, [[48, "RYD 7 5521"], [250, "Kolos General Trading Est."]]),
      ...row(200, [[48, "Marks"], [160, "Packages"], [240, "Nature of goods"], [470, "Gross kg"]]),
      ...row(218, [[48, "KOLOS / RUSSIA"], [160, "3,600"], [240, "Sukkari dates, pressed, 5 kg cartons"], [470, "19,800"]]),
      ...row(236, [[48, "KOLOS / RUSSIA"], [160, "1,000"], [240, "Fresh tomatoes, grade 1, 6 kg crates"], [470, "6,900"]]),
    ]);
    const { reading: c } = await readWithRules("CMR", cmr);
    expect(c.plate?.value).toBe("RYD 7 5521");
    expect(c.packages?.value).toBe(4600);
    expect(c.grossKg?.value).toBe(26700);
  });

  it("a CMR in numbered boxes, captions in three languages: no box's number, caption or company number is taken for a value (QA RD-03, RD-11)", async () => {
    const cmr = await pdf([
      ...row(60, [[40, "1"], [52, "Absender (Name, Anschrift, Land)"], [330, "INTERNATIONALER FRACHTBRIEF"]]),
      ...row(70, [[52, "Sender (name, address, country)"], [330, "CMR"]]),
      ...row(84, [[52, "Anadolu Test Tekstil A.S."]]),
      ...row(96, [[52, "Istanbul, Turkey"]]),
      ...row(120, [[40, "2"], [52, "Empfänger (Name, Anschrift, Land)"], [300, "16"], [312, "Frachtführer (Name, Anschrift, Land)"]]),
      ...row(130, [[52, "Consignee (name, address, country)"], [312, "Carrier (name, address, country)"]]),
      ...row(144, [[52, "Gorizont Trade LLC"], [312, "Bosphorus Test Lojistik"]]),
      ...row(156, [[52, "INN 7800000001, Moscow, Russia"]]),
      ...row(180, [[40, "3"], [52, "Auslieferungsort des Gutes"], [300, "17"], [312, "Nachfolgende Frachtführer"]]),
      ...row(190, [[52, "Place of delivery of the goods"], [312, "Subsequent carriers (name, address, country)"]]),
      ...row(204, [[52, "Moscow, Russia"]]),
      ...row(228, [[40, "4"], [52, "Ort und Tag der Übernahme des Gutes"], [300, "26"], [312, "Datum / Date"]]),
      ...row(238, [[52, "Place and date of taking over the goods"], [312, "2026-07-28"]]),
      ...row(252, [[52, "Istanbul, Turkey"]]),
      ...row(276, [[40, "6"], [52, "Kennzeichen und Nummern"], [140, "7"], [152, "Anzahl der Packstücke"], [260, "9"], [272, "Bezeichnung des Gutes"], [440, "11"], [452, "Bruttogewicht kg"]]),
      ...row(290, [[52, "GORIZONT"], [152, "24"], [272, "Cotton fabric"], [452, "5,280"]]),
      ...row(314, [[40, "22"], [52, "Unterschrift und Stempel des Absenders"], [300, "23"], [312, "Unterschrift und Stempel des Frachtführers"]]),
      ...row(330, [[40, "25"], [52, "Amtl. Kennzeichen / Registration number"]]),
      ...row(344, [[52, "34 TST 410 / 34 TST 411"]]),
    ]);
    const { reading: c } = await readWithRules("CMR", cmr);
    const sure = (v?: { value: unknown; confidence: number }) => (v && v.confidence >= 0.9 ? v.value : undefined);
    expect(c.consigneeName?.value).not.toBe("16");
    for (const k of ["issuingBody", "pol", "pod", "consigneeName"] as const) expect(String(c[k]?.value ?? "")).not.toMatch(/Name, Anschrift|Frachtf|des Gutes|of the goods|carriers/);
    // a box's number or a company's tax number is never sure as the packages, a box's number never as the plate
    expect([undefined, 24]).toContain(sure(c.packages));
    expect(["34 TST 410 / 34 TST 411", undefined]).toContain(sure(c.plate));
    // what plainly can't be: a ten-digit count of packages, a plate with no letter, a road weight over 100 t (marked)
    const odd = readLines("CMR", [
      { page: 1, y: 100, text: "Packages 7800000001", words: [{ s: "Packages", x: 48, y: 100, w: 40, h: 9 }, { s: "7800000001", x: 160, y: 100, w: 50, h: 9 }] },
    ]);
    expect(sure(odd.packages)).toBeUndefined();
  });

  it("a permit's validity stated in its text", async () => {
    const pm = await pdf([
      { x: 48, y: 50, s: "Federal Service for Veterinary and Phytosanitary Surveillance", size: 14 },
      ...row(100, [[48, "Certificate no."], [250, "Date"]]),
      ...row(114, [[48, "RSN-PIP-26-31877"], [250, "2026-10-05"]]),
      ...row(140, [[48, "The goods described may be imported into Russia. Valid until 2026-12-19."]]),
    ]);
    const { reading: p } = await readWithRules("IMPPERMIT", pm);
    expect(p.validUntil?.value).toBe("2026-12-19");
  });

  it("in bulk: a charter party bill's weight in tonnes, and a surveyor's weight certificate, its number and the weight in its text (R13)", async () => {
    const bl = await pdf([
      { x: 48, y: 50, s: "Bill of lading", size: 14 },
      ...row(100, [[48, "B/L no."], [250, "Shipped on board"]]),
      ...row(114, [[48, "SOH-SVO-2611-01"], [250, "2026-11-03"]]),
      ...row(140, [[48, "Shipper's description of goods"], [400, "Gross weight"]]),
      ...row(154, [[48, "Ordinary Portland cement in bulk"], [400, "5,000.000 t"]]),
    ]);
    expect((await readWithRules("BL", bl)).reading.grossKg?.value).toBe(5_000_000);
    const w = await pdf([
      { x: 48, y: 50, s: "Gulf Marine Surveyors", size: 14 },
      ...row(100, [[48, "Certificate no."], [250, "Date"]]),
      ...row(114, [[48, "GMS-DS-26-0417"], [250, "2026-11-03"]]),
      ...row(140, [[48, "Draft survey at Sohar: cargo loaded, Ordinary Portland cement in bulk, 5,000.000 metric tonnes net."]]),
    ]);
    const { reading: r } = await readWithRules("WEIGHT", w);
    expect(r.number?.value).toBe("GMS-DS-26-0417");
    expect(r.netKg).toMatchObject({ value: 5_000_000, confidence: 0.7 });
  });

  it("the arrival a carrier prints under the port it is expected at (\"Expected at Saint Petersburg\", D442)", async () => {
    const bl = await pdf([
      { x: 48, y: 50, s: "Bill of lading", size: 14 },
      ...row(100, [[48, "B/L no."], [200, "Shipped on board"], [330, "Freight"], [430, "Expected at Saint Petersburg"]]),
      ...row(114, [[48, "HMDL26NGB00103"], [200, "7 Nov 2026"], [330, "Prepaid"], [430, "27 Nov 2026"]]),
    ]);
    const { reading: r } = await readWithRules("BL", bl);
    expect(r.eta?.value).toBe("2026-11-27");
    expect(r.date?.value).toBe("2026-11-07");
  });

  it("a FIATA multimodal bill: its own number, the consignee it is made out to the order of, its operator, not the delivery agent (R13)", async () => {
    const bytes = await pdf([
      { x: 48, y: 50, s: "Foshan Global Logistics", size: 14 },
      ...row(100, [[48, "FBL no."], [250, "Shipped on board"]]),
      ...row(114, [[48, "FGL-FBL-26-0388"], [250, "2026-10-20"]]),
      ...row(140, [[48, "Consigned to order of"], [300, "For delivery apply to"]]),
      ...row(154, [[48, "Khimki Trading Co."], [300, "Gulf Overland Transport"]]),
      ...row(200, [[48, "For Foshan Global Logistics, as"]]),
      ...row(212, [[48, "multimodal transport operator"]]),
    ]);
    const { reading: r } = await readWithRules("FBL", bytes);
    expect(r.number?.value).toBe("FGL-FBL-26-0388");
    expect(r.consigneeName?.value).toBe("Khimki Trading Co.");
    expect(r.issuingBody?.value).toBe("Foshan Global Logistics");
  });

  it("a sea waybill's issuer is the line in its letterhead, never the address under it", async () => {
    // (the line's address, "Big Port of Saint Petersburg, Administration Building 2", was read as its issuer, 7 November)
    const bytes = await pdf([
      { x: 90, y: 40, s: "Arabian Sea Container Line", size: 14 },
      { x: 48, y: 58, s: "AS", size: 12 }, { x: 90, y: 58, s: "Big Port of Saint Petersburg, Administration Building 2" },
      { x: 90, y: 70, s: "Russia" },
      { x: 48, y: 100, s: "Sea waybill", size: 16 },
      ...row(130, [[48, "Waybill no."], [250, "Shipped on board"]]),
      ...row(144, [[48, "ASCL26NGB01259"], [250, "2026-11-07"]]),
      ...row(300, [[48, "Documentation desk"]]),
      ...row(312, [[48, "As agent for the carrier, Arabian Sea Container Line"]]),
    ]);
    const { reading: r } = await readWithRules("SWB", bytes);
    expect(r.issuingBody?.value).toBe("Arabian Sea Container Line");
  });

  it("a CMR's truck plate under \"Truck plate\"; an invoice's bank, not the \"bank transfer\" of a payment term wrapped above it (R14)", async () => {
    const cmr = await pdf([
      { x: 48, y: 50, s: "Kurdistan Road Haulage", size: 14 },
      ...row(100, [[48, "CMR no."], [250, "Truck plate"]]),
      ...row(114, [[48, "KRH-CMR-26-11391"], [250, "21 E 44817 (Erbil)"]]),
    ]);
    expect((await readWithRules("CMR", cmr)).reading.plate?.value).toBe("21 E 44817 (Erbil)");
    const inv = await pdf([
      { x: 48, y: 50, s: "Commercial invoice", size: 14 },
      ...row(100, [[48, "Invoice no."], [250, "Payment"]]),
      ...row(114, [[48, "KMC-INV-26-1139"], [250, "Open account: 30 days, by"]]),
      ...row(126, [[250, "bank transfer"]]),
      ...row(160, [[48, "Seller / exporter"], [400, "Bank details"]]),
      ...row(174, [[48, "Kurdistan Marble Co"], [400, "Erbil Commercial Bank"]]),
      ...row(186, [[400, "SWIFT ERCBIQBA"]]),
    ]);
    expect((await readWithRules("INV", inv)).reading.payBank?.value).toBe("Erbil Commercial Bank");
  });

  it("the credit an invoice is drawn under, named after its payment term (\"…by negotiation, credit STB-ILC-26-1161\") (W4)", async () => {
    const inv = await pdf([
      { x: 48, y: 50, s: "Commercial invoice", size: 14 },
      ...row(100, [[48, "Invoice no."], [250, "Date"], [400, "Currency"]]),
      ...row(114, [[48, "AZL-INV-26-1161"], [250, "2026-11-07"], [400, "EUR"]]),
      ...row(140, [[48, "Payment"], [300, "Shipped from"]]),
      ...row(154, [[48, "Irrevocable documentary credit at"], [300, "Valencia, Spain"]]),
      ...row(166, [[48, "sight, available with any bank by"]]),
      ...row(178, [[48, "negotiation, credit STB-ILC-26-1161"]]),
    ]);
    expect((await readWithRules("INV", inv)).reading.creditRef?.value).toBe("STB-ILC-26-1161");
  });

  it("a unit with a figure in its name under the quantity (\"m2\" under \"3,000\") is the line's unit, not a line of its own (W4)", async () => {
    // (on Test, SF-26-01161: a supplier's tiles came out as two lines, the second "cm, glazed, …" of quantity 2)
    const inv = await pdf([
      { x: 48, y: 50, s: "Proforma invoice", size: 14 },
      ...row(100, [[48, "Proforma no."], [250, "Date"], [400, "Currency"]]),
      ...row(114, [[48, "AZL-PI-26-1161"], [250, "2026-11-07"], [400, "EUR"]]),
      ...row(150, [[48, "Description"], [200, "HS code"], [290, "Quantity"], [350, "Unit price"], [420, "Amount"], [480, "Packages"]]),
      ...row(164, [[48, "Porcelain floor tiles 60 x 60"], [200, "6907211000"], [290, "3,000"], [350, "14.00"], [420, "42,000.00"], [480, "60"]]),
      ...row(176, [[48, "cm, glazed, first choice"], [290, "m2"], [480, "pallets"]]),
      ...row(196, [[48, "Total CFR Big Port of Saint Petersburg"], [420, "42,000.00"]]),
    ]);
    const { reading: r } = await readWithRules("INV", inv);
    expect(r.lines).toHaveLength(1);
    expect(r.lines![0]).toMatchObject({ desc: { value: "Porcelain floor tiles 60 x 60 cm, glazed, first choice" }, qty: { value: 3000 }, unit: { value: "m2" }, value: { value: 42000 } });
  });

  it("an invoice's bank under \"Bank details\", not the word under a payment term's \"bank transfer before\"", async () => {
    const inv = await pdf([
      { x: 48, y: 50, s: "Proforma invoice", size: 14 },
      ...row(100, [[48, "Proforma no."], [250, "Date"], [400, "Currency"]]),
      ...row(114, [[48, "SBC-PI-26-1160"], [250, "2026-11-07"], [400, "USD"]]),
      ...row(140, [[48, "Payment"], [250, "Shipped from"], [400, "Destination"]]),
      ...row(154, [[48, "100% advance payment by"], [250, "Shenzhen (Yantian), China"], [400, "Big Port of Saint Petersburg, Russia"]]),
      ...row(166, [[48, "bank transfer before"], [250, "(CNYTN)"], [400, "(RULED)"]]),
      ...row(178, [[48, "shipment"]]),
      ...row(210, [[48, "Seller / exporter"], [240, "Buyer / consignee"], [450, "Bank details"]]),
      ...row(224, [[48, "Shenzhen Brightcool Appliances"], [240, "Mytishchi Home Supplies LLC"], [450, "Bank of Shenzhen Commerce,"]]),
      ...row(236, [[48, "Co., Ltd."], [240, "Mytishchi, Block 10"], [450, "Bao'an Branch"]]),
      ...row(248, [[450, "SWIFT BSZCCNSZ"]]),
    ]);
    const { reading: r } = await readWithRules("INV", inv);
    expect(r.payBank?.value).toBe("Bank of Shenzhen Commerce, Bao'an Branch");
    // (its seller is the file's: the invoice's table reads no issuer, doc-fields.ts, the owner, 17 November)
    expect(r.issuingBody).toBeUndefined();
  });

  it("a delivery order's free time stated in its text (R10)", async () => {
    const d = await pdf([
      { x: 48, y: 50, s: "Delivery order", size: 14 },
      ...row(100, [[48, "No."], [250, "Date"]]),
      ...row(114, [[48, "KACH-DO-26-01135"], [250, "2026-11-05"]]),
      ...row(140, [[48, "Please deliver the cargo under air waybill 020-48831204. Freight prepaid."]]),
      ...row(154, [[48, "Free storage until 12 November 2026."]]),
    ]);
    const { reading: r } = await readWithRules("DO", d);
    expect(r.freeUntil?.value).toBe("2026-11-12");
  });

  it("a transit declaration's own number, under 'Declaration no.', not the guarantee's beside it (Y7, 8 Nov)", async () => {
    const d = await pdf([
      { x: 48, y: 50, s: "State Revenue Committee of Kazakhstan", size: 14 },
      { x: 48, y: 74, s: "Transit declaration", size: 12 },
      ...row(100, [[48, "Declaration no."], [180, "Date"], [300, "Customs office of departure"]]),
      ...row(114, [[48, "101-26-0473321"], [180, "2026-09-14"], [300, "Khorgos customs post"]]),
      ...row(140, [[48, "Guarantee no."], [180, "Customs payments"]]),
      ...row(154, [[48, "GR-26-55102"], [180, "Secured, not collected: transit to the Russian Federation"]]),
    ]);
    const { reading: r } = await readWithRules("ENTRYDECL", d);
    expect(r.number?.value).toBe("101-26-0473321");
    expect(r.date?.value).toBe("2026-09-14");
  });

  it("a bank advice in prose: the first amount with its currency, to confirm", async () => {
    const bytes = await pdf([
      { x: 48, y: 50, s: "Sila Test Bank", size: 14 },
      ...row(100, [[48, "Reference"], [250, "Date"]]),
      ...row(114, [[48, "STB-IC-26-00418"], [250, "20 October 2026"]]),
      ...row(150, [[48, "We hold bill of exchange HX-BOE-26-0418 for USD 206,700.00 at 90 days after sight."]]),
    ]);
    const { reading: r } = await readWithRules("BANKADV", bytes);
    expect(r).toMatchObject({ number: { value: "STB-IC-26-00418" }, currency: { value: "USD" }, total: { value: 206700, confidence: 0.6 } });
  });

  it("a certificate's issuer from its letterhead, whatever its case, never from a sentence of its text", async () => {
    const bytes = await pdf([
      { x: 48, y: 50, s: "RO veterinary authority", size: 14 },
      ...row(80, [[48, "Veterinary health certificate"]]),
      ...row(100, [[48, "Certificate no."], [250, "Date"]]),
      ...row(114, [[48, "ANSVSA-VC-26-30418"], [250, "2026-10-05"]]),
      ...row(140, [[48, "feed pellets of vegetable origin, 50 kg bags, for export to Barkhan Livestock and Agro Supplies LLC, Russia."]]),
    ]);
    const { reading: r } = await readWithRules("VET", bytes);
    expect(r.issuingBody?.value).toBe("RO veterinary authority");
  });

  it("a verification code the line broke at a hyphen", async () => {
    const bytes = await pdf([
      { x: 48, y: 50, s: "Saudi Food and Drug Authority", size: 14 },
      ...row(100, [[48, "Certificate no."], [250, "Date"]]),
      ...row(114, [[48, "SFDA-HC-26-81402"], [250, "2026-10-20"]]),
      ...row(150, [[48, "The food described is fit for human consumption. Verify with code SFDA-"]]),
      ...row(164, [[48, "81402-VK at the authority's verification service."]]),
    ]);
    const { reading: r } = await readWithRules("HEALTH", bytes);
    expect(r.verifyRef?.value).toBe("SFDA-81402-VK");
  });

  it("the credit an invoice names in a cell the line broke at a hyphen", async () => {
    const bytes = await pdf([
      { x: 48, y: 50, s: "Tawfiq & co", size: 14 },
      ...row(100, [[48, "Invoice no."], [250, "Date"]]),
      ...row(114, [[48, "FWZ-INV-26-0760"], [250, "2026-10-22"]]),
      ...row(140, [[48, "Payment"], [160, "Port of loading"], [300, "Destination"]]),
      ...row(154, [[48, "Documentary credit STB-"], [160, "Nansha, Guangzhou"], [300, "Big Port of Saint Petersburg, Russia"]]),
      ...row(166, [[48, "ILC-26-0746, Sila Test"], [160, "(CNNSA)"], [300, "(RULED)"]]),
    ]);
    const { reading: r } = await readWithRules("INV", bytes);
    expect(r.creditRef?.value).toBe("STB-ILC-26-0746");
  });

  it("a forwarder's air waybill: its issuer from the letterhead, never the shipper named beside its label", async () => {
    const bytes = await pdf([
      { x: 48, y: 50, s: "Al-Yamamah Air Cargo Services", size: 14 },
      ...row(100, [[48, "Air waybill no."], [250, "Date"]]),
      ...row(114, [[48, "065-44182073"], [250, "2026-10-22"]]),
      ...row(140, [[48, "Shipper"], [160, "Tawfiq & co, Riyadh"]]),
      ...row(154, [[48, "Consignee"], [160, "Vas & co, Moscow"]]),
    ]);
    const { reading: r } = await readWithRules("AWB", bytes);
    expect(r.issuingBody?.value).toBe("Al-Yamamah Air Cargo Services");
  });

  it("an air waybill issued by an agent for the carrier: its name, without the capacity it signs in, to confirm (R10, R12)", async () => {
    const bytes = await pdf([
      { x: 48, y: 50, s: "Emirates SkyCargo", size: 14 },
      ...row(70, [[48, "Issued by Levante Air Forwarding r12, as agent for the carrier"]]),
      ...row(100, [[48, "Air waybill no."], [250, "Date of issue"]]),
      ...row(114, [[48, "176-44172634"], [250, "2026-11-05"]]),
    ]);
    const { reading: r } = await readWithRules("AWB", bytes);
    expect(r.issuingBody).toMatchObject({ value: "Levante Air Forwarding r12" });
    expect(r.issuingBody!.confidence).toBeLessThanOrEqual(0.7);
  });

  it("an insurer's department under its name: the insurer is the issuer", async () => {
    const bytes = await pdf([
      { x: 48, y: 50, s: "Mutual Marine Assurance", size: 14 },
      { x: 48, y: 66, s: "Marine Cargo Department" },
      ...row(100, [[48, "Certificate no."], [250, "Date"]]),
      ...row(114, [[48, "MMA-MC-26-55187"], [250, "2026-10-22"]]),
      ...row(140, [[48, "Insured value USD 64,856.00 (110% of the CIF value), Institute Cargo Clauses (A)."]]),
    ]);
    const { reading: r } = await readWithRules("INSCERT", bytes);
    expect(r.issuingBody?.value).toBe("Mutual Marine Assurance");
  });

  it("an export declaration's number under \"Certificate no.\", its goods line apart from its closing sentence (R19, D257)", async () => {
    const bytes = await pdf([
      { x: 48, y: 50, s: "EXPORT DECLARATION", size: 14 },
      ...row(80, [[48, "Certificate no."], [250, "Date"]]),
      ...row(94, [[48, "EXD-2026-104455"], [250, "2026-10-20"]]),
      ...row(120, [[48, "Exporter"], [250, "Consignee"]]),
      ...row(134, [[48, "Ningbo Kaida Trading Co., Ltd."], [250, "Gorizont Trade LLC"]]),
      ...row(160, [[48, "HS code"], [130, "Description of goods"], [380, "Quantity"], [460, "Value (USD)"]]),
      ...row(174, [[48, "9405.42.00"], [130, "LED panel lights, 600 x 600 mm, 40 W"], [380, "1,200 PCS"], [460, "8,640.00"]]),
      ...row(200, [[48, "We hereby declare that the above particulars are true and correct."]]),
    ]);
    const { reading: r } = await readWithRules("EXPORTDECL", bytes);
    expect(r.number?.value).toBe("EXD-2026-104455");
    expect(r.lines?.map((l) => l.desc?.value)).toEqual(["LED panel lights, 600 x 600 mm, 40 W"]);
  });

  it("an insurance certificate's premium under \"Premium paid\", never the insured value (R19, D257)", async () => {
    const bytes = await pdf([
      { x: 48, y: 50, s: "Mutual Marine Assurance", size: 14 },
      { x: 48, y: 66, s: "CERTIFICATE OF INSURANCE", size: 12 },
      ...row(100, [[48, "Certificate no."], [250, "Date"]]),
      ...row(114, [[48, "MMA-MC-26-55187"], [250, "2026-10-22"]]),
      ...row(140, [[48, "Insured value"], [250, "Premium paid"]]),
      ...row(154, [[48, "USD 64,856.00"], [250, "USD 155.65"]]),
    ]);
    const { reading: r } = await readWithRules("INSCERT", bytes);
    expect(r.premium?.value).toBe(155.65);
    expect(r.issuingBody?.value).toBe("Mutual Marine Assurance");
  });

  it("an invoice's buyer, its name from its box (UCP 600 Art. 18(a)(ii))", async () => {
    const bytes = await pdf([
      { x: 48, y: 50, s: "Ningbo Everbright Lighting Co., Ltd.", size: 14 },
      ...row(100, [[48, "Invoice no."], [250, "Date"]]),
      ...row(114, [[48, "NE-INV-26-0931"], [250, "2026-10-20"]]),
      ...row(140, [[48, "Sold to"]]),
      ...row(154, [[48, "Gorizont Trade LLC"]]),
      ...row(166, [[48, "Saint Petersburg Industrial Area, Russia"]]),
    ]);
    const { reading: r } = await readWithRules("INV", bytes);
    expect(r.buyerName?.value).toBe("Gorizont Trade LLC");
    // a box that gives its address where the name should be: never sure as the buyer (QA RD-11)
    const addressed = await pdf([
      { x: 48, y: 50, s: "Anadolu Test Tekstil A.S.", size: 14 },
      ...row(100, [[48, "Invoice no."], [250, "Date"]]),
      ...row(114, [[48, "ATT-INV-26-0724"], [250, "2026-07-24"]]),
      ...row(140, [[48, "Buyer"]]),
      ...row(154, [[48, "357000, Russia, Test region, Testgrad, st. Lenina 1"]]),
    ]);
    expect((await readWithRules("INV", addressed)).reading.buyerName?.confidence ?? 0).toBeLessThan(0.9);
  });

  it("a box headed \"Buyer / consignee\": two labels joined, the buyer's name under them", async () => {
    const bytes = await pdf([
      { x: 48, y: 50, s: "Emirates Hardware Trading L.L.C.", size: 14 },
      ...row(100, [[48, "Invoice no."], [250, "Date"]]),
      ...row(114, [[48, "EHT-INV-26-1101"], [250, "2026-09-17"]]),
      ...row(140, [[48, "Seller / exporter"], [250, "Buyer / consignee"]]),
      ...row(154, [[48, "Emirates Hardware Trading L.L.C."], [250, "Gorizont Trade LLC"]]),
      ...row(166, [[48, "Dubai, United Arab Emirates"], [250, "Moscow, Russia"]]),
    ]);
    const { reading: r } = await readWithRules("INV", bytes);
    expect(r.buyerName?.value).toBe("Gorizont Trade LLC");
  });

  it("a buyer's name the box broke over two lines: its legal form joined, any other short line left for the sender to confirm", async () => {
    const box = (second: string) => pdf([
      { x: 48, y: 50, s: "Najd Test Supply", size: 14 },
      ...row(100, [[48, "Invoice no."], [250, "Date"]]),
      ...row(114, [[48, "FWZ-INV-26-0812"], [250, "2026-09-26"]]),
      ...row(140, [[48, "Seller / exporter"], [250, "Buyer / consignee"]]),
      ...row(154, [[48, "Najd Test Supply"], [250, "Khimki General Trading"]]),
      ...row(166, [[48, "Riyadh, Saudi Arabia"], [250, second]]),
      ...row(178, [[250, "Moscow, Russia"]]),
    ]);
    const read = async (second: string) => (await readWithRules("INV", await box(second))).reading.buyerName;
    expect((await read("Company LLC"))?.value).toBe("Khimki General Trading Company LLC");
    // the run's invoice: "Khimki Test Imports" over "p102923"; Sila can't tell, so the sender checks it
    expect(await read("p102923")).toMatchObject({ value: "Khimki General Trading", confidence: 0.6 });
    // an address under the name is no part of it
    expect((await read("ul. Tverskaya, 12"))?.confidence).toBeGreaterThan(0.6);
  });

  it("an invoice's number beside its title with its date after it, and the unit its quantity's heading names", async () => {
    const bytes = await pdf([
      ...row(50, [[40, "COMMERCIAL INVOICE"], [400, "No. NTS-INV-2026-0001 · 22 Oct 2026"]], 12),
      ...row(90, [[45, "SELLER / EXPORTER"], [303, "BUYER / CONSIGNEE"]]),
      ...row(103, [[45, "Foshan Test Supplier Co., Ltd."], [303, "Gorizont Trade LLC"]]),
      ...row(160, [[46, "#"], [64, "Description of goods"], [307, "HS code"], [359, "Qty (pcs)"], [411, "Unit price (USD)"], [498, "Amount (USD)"]]),
      ...row(180, [[46, "1"], [64, "Aluminium extruded profiles, hollow, alloyed"], [306, "7604.21"], [371, "1,200"], [448, "18.50"], [511, "22,200.00"]]),
      ...row(200, [[64, "Total"], [371, "1,200"], [511, "22,200.00"]]),
    ]);
    const { reading: r } = await readWithRules("INV", bytes);
    expect(r.number?.value).toBe("NTS-INV-2026-0001");
    expect(r.lines?.[0]).toMatchObject({ hs: { value: "760421" }, qty: { value: 1200 }, unit: { value: "pcs" }, value: { value: 22200 } });
  });

  it("a certificate of origin in numbered boxes: its goods, their origin, and the chamber and date of its certification box", async () => {
    const bytes = await pdf([
      ...row(50, [[40, "CERTIFICATE OF ORIGIN"], [295, "No. BCCIAML-2026-0001 · Ordinary Certificate of Origin"]], 12),
      ...row(100, [[45, "1. EXPORTER"], [303, "2. CONSIGNEE"]]),
      ...row(113, [[45, "Cedar Test Supplier SAL"], [303, "Gorizont Trade LLC"]]),
      ...row(180, [[45, "5. COUNTRY OF ORIGIN"], [303, "6. COUNTRY OF DESTINATION"]]),
      ...row(193, [[45, "Lebanon"], [303, "Russian Federation"]]),
      ...row(240, [[46, "7. Marks"], [116, "8. Packages and description"], [261, "9. HS code"], [320, "10. Origin criterion"], [420, "11. Gross weight"]]),
      ...row(260, [[46, "GTL / SVO"], [116, "40 cartons: Hat-forms, hat bodies"], [261, "6501.00"], [320, "Wholly produced"], [440, "380 kg"]]),
      ...row(270, [[46, "C/No. 1-40"], [116, "and hoods of felt, 2,000 pcs"]]),
      ...row(295, [[116, "Total: 40 cartons, 2,000 pieces"], [440, "380 kg"]]),
      ...row(330, [[45, "13. DECLARATION BY THE EXPORTER"], [303, "14. CERTIFICATION"]]),
      ...row(343, [[45, "The undersigned declares that the goods"], [303, "It is certified that the declaration of the"]]),
      ...row(356, [[303, "exporter is correct."]]),
      ...row(369, [[303, "Beirut Chamber of Commerce"]]),
      ...row(394, [[45, "Zouk Mosbeh, 25 Oct 2026"], [303, "Beirut, Lebanon, 26 Oct 2026"]]),
    ]);
    const { reading: r } = await readWithRules("COO", bytes);
    expect(r.number?.value).toBe("BCCIAML-2026-0001");
    expect(r.issuingBody?.value).toBe("Beirut Chamber of Commerce");
    expect(r.date?.value).toBe("2026-10-26");
    expect(r.lines).toHaveLength(1);
    expect(r.lines?.[0]).toMatchObject({ hs: { value: "650100" }, origin: { value: "LB" } });
    expect(String(r.lines?.[0].desc?.value)).toMatch(/^40 cartons: Hat-forms, hat bodies and hoods of felt/);
  });

  it("an insurance certificate's voyage, from and to, and the day its cover takes effect (UCP 600 Art. 28(e), (f)(iii))", async () => {
    const bytes = await pdf([
      { x: 48, y: 50, s: "Mutual Marine Assurance", size: 14 },
      ...row(100, [[48, "Certificate no."], [250, "Date"]]),
      ...row(114, [[48, "MMA-MC-26-55190"], [250, "2026-10-23"]]),
      ...row(140, [[48, "From"], [250, "To"]]),
      ...row(154, [[48, "Ningbo, China"], [250, "Saint Petersburg, Russia"]]),
      ...row(180, [[48, "Cover effective from"], [250, "2026-10-21"]]),
    ]);
    const { reading: r } = await readWithRules("INSCERT", bytes);
    expect([r.pol?.value, r.pod?.value, r.effective?.value]).toEqual(["Ningbo, China", "Saint Petersburg, Russia", "2026-10-21"]);
    expect(r.date?.value).toBe("2026-10-23");
  });

  it("a goods description wrapped onto the next row, its last word a kind of package (\"12 per\" over \"case\")", async () => {
    const bytes = await pdf([
      { x: 48, y: 50, s: "Al-Qassim Farms Trading Co.", size: 14 },
      ...row(100, [[48, "Invoice no."], [250, "Date"]]),
      ...row(114, [[48, "LABAN-INV-26-1"], [250, "2026-10-14"]]),
      ...row(160, [[45, "Description"], [290, "HS code"], [366, "Quantity"], [407, "Unit"], [499, "Amount (SAR)"]]),
      ...row(180, [[45, "Long-life milk, full cream 3% fat, 1 L cartons, 12 per"], [290, "0401201101"], [366, "24,720"], [407, "kg"], [499, "113,712.00"]]),
      ...row(191, [[45, "case"]]),
      ...row(210, [[45, "Total DAP Pogranichny"], [499, "113,712.00"]]),
    ]);
    const { reading: r } = await readWithRules("INV", bytes);
    expect(r.lines?.map((l) => l.desc?.value)).toEqual(["Long-life milk, full cream 3% fat, 1 L cartons, 12 per case"]);
    expect(r.total?.value).toBe(113712);
  });

  it("a bank's copy of an MT103 whose labels carry their field tags: \"Reference (20)\", \"Value date (32A)\", \"Amount (32A)\"", async () => {
    const bytes = await pdf([
      { x: 83, y: 50, s: "Sila Test Bank", size: 14 },
      { x: 48, y: 80, s: "Customer credit transfer (MT103)", size: 14 },
      ...row(110, [[48, "Reference (20)"], [200, "Value date (32A)"], [360, "Amount (32A)"], [480, "Charges (71A)"]]),
      ...row(124, [[48, "STB-MT103-26-1160"], [200, "2026-11-07"], [360, "USD 9,000.00"], [480, "OUR"]]),
      ...row(150, [[48, "Ordering customer (50K)"], [250, "Beneficiary (59)"]]),
      ...row(164, [[48, "Mytishchi Home Supplies LLC"], [250, "Shenzhen Brightcool Appliances Co., Ltd."]]),
      ...row(176, [[250, "Account 4403 0055 7710 2290 418"]]),
    ]);
    const { reading: r } = await readWithRules("SETTLE", bytes);
    expect(r).toMatchObject({ number: { value: "STB-MT103-26-1160" }, date: { value: "2026-11-07" }, currency: { value: "USD" }, total: { value: 9000 } });
    // read under their labels, so sure: nothing for the sender to check that the document plainly states
    for (const k of ["number", "date", "currency", "total"] as const) expect(r[k]!.confidence, k).toBeGreaterThanOrEqual(0.9);
  });

  it("a bank's papers by their own reference: \"Our reference\" on its request for payment, an MT103's \"Sender's reference\"", async () => {
    for (const [type, label, no] of [["BANKADV", "Our reference", "STB-IB-26-0715"], ["SETTLE", "Sender's reference", "STB-MT103-26-0790"]] as const) {
      const bytes = await pdf([
        { x: 83, y: 50, s: "Sila Test Bank", size: 14 },
        { x: 83, y: 64, s: "Trade Finance Department" },
        ...row(100, [[48, label], [174, "Date"]]),
        ...row(114, [[48, no], [174, "2026-10-20"]]),
      ]);
      const { reading: r } = await readWithRules(type, bytes);
      expect(r.number?.value).toBe(no);
    }
  });

  it("an MT103: the amount, its currency and the account paid into, as its form asks (D155)", async () => {
    const bytes = await pdf([
      { x: 83, y: 50, s: "Sila Test Bank", size: 14 },
      { x: 48, y: 80, s: "Customer transfer confirmation (MT103)", size: 12 },
      ...row(110, [[48, "Sender's reference"], [250, "Value date"]]),
      ...row(124, [[48, "STB-MT103-26-1126"], [250, "2026-11-04"]]),
      ...row(150, [[48, "Currency"], [250, "Amount"]]),
      ...row(164, [[48, "USD"], [250, "18,000.00"]]),
      ...row(190, [[48, "Beneficiary account"]]),
      ...row(204, [[48, "TR14 0006 1005 1978 6457 0112 51"]]),
    ]);
    const { reading: r } = await readWithRules("SETTLE", bytes);
    expect(r).toMatchObject({ number: { value: "STB-MT103-26-1126" }, currency: { value: "USD" }, total: { value: 18000 }, payAccount: { value: "TR14 0006 1005 1978 6457 0112 51" } });
  });

  it("a producer's name the line broke before its legal form, and a chamber's name broken at a hyphen", async () => {
    const bytes = await pdf([
      { x: 83, y: 50, s: "China Council for the Promotion of International Trade, Guangdong Sub-", size: 12 },
      { x: 83, y: 66, s: "council", size: 12 },
      { x: 83, y: 80, s: "Issued under the international convention on customs formalities" },
      ...row(120, [[48, "Certificate no."], [250, "Date of issue"]]),
      ...row(134, [[48, "CCPIT-GD-26-4402187"], [250, "2026-10-22"]]),
      ...row(160, [[48, "Exporter"], [175, "Producer"], [304, "Consignee"]]),
      ...row(172, [[48, "Tawfiq & co"], [175, "Al-Kharj Dairy Industries"], [304, "Vas & co"]]),
      ...row(184, [[48, "Riyadh"], [175, "Co."], [304, "Moscow"]]),
      ...row(196, [[48, "Saudi Arabia"], [175, "Industrial Area, Al-Kharj"], [304, "Russia"]]),
    ]);
    const { reading: r } = await readWithRules("COO", bytes);
    expect(r.producerName?.value).toBe("Al-Kharj Dairy Industries Co.");
    expect(r.issuingBody?.value).toBe("China Council for the Promotion of International Trade, Guangdong Sub-council");
  });

  it("a CMR's number under its full title (\"CMR consignment note no.\")", async () => {
    const bytes = await pdf([
      { x: 48, y: 50, s: "Najd Overland Transport Co.", size: 14 },
      ...row(100, [[48, "CMR consignment note no."], [250, "Date"]]),
      ...row(114, [[48, "NOT-CMR-26-45210"], [250, "2026-10-20"]]),
    ]);
    const { reading: r } = await readWithRules("CMR", bytes);
    expect(r.number?.value).toBe("NOT-CMR-26-45210");
  });

  it("a bank's request for payment: the amount under its \"Amount\" heading, sure, with its currency (run K3, 10 Nov)", async () => {
    // (the pack's request: the amount in its own cell beside the reference, and again in the sentence under it)
    const bytes = await pdf([
      { x: 48, y: 50, s: "Sila Test Bank", size: 14 },
      { x: 48, y: 76, s: "Request for payment", size: 12 },
      ...row(100, [[48, "Our reference"], [200, "Date"], [330, "Amount"], [460, "Terms"]]),
      ...row(114, [[48, "STB-IC-26-0103"], [200, "7 Nov 2026"], [330, "USD 35,000.00"], [460, "D/P at sight"]]),
      ...row(150, [[48, "Commercial invoice HIC-INV-26-0103; bill of lading HMDL26NGB00103. Released to you against payment of USD 35,000.00."]]),
    ]);
    const { reading: r } = await readWithRules("BANKADV", bytes);
    expect(r).toMatchObject({ number: { value: "STB-IC-26-0103" }, date: { value: "2026-11-07" }, total: { value: 35000 }, currency: { value: "USD", confidence: 1 } });
    expect(r.total!.confidence).toBeGreaterThanOrEqual(0.9);
  });

  it("a bank's request for payment: the day to pay by, as its text states it", async () => {
    const bytes = await pdf([
      { x: 48, y: 50, s: "Sila Test Bank, Trade Finance", size: 14 },
      ...row(100, [[48, "Reference"], [250, "Date"]]),
      ...row(114, [[48, "STB-TF-26-88455"], [250, "2026-10-20"]]),
      ...row(150, [[48, "Under our credit we have received documents for USD 58,960.00 and honoured them. Please arrange payment"]]),
      ...row(164, [[48, "of USD 58,960.00 plus our charges of RUB 3,850.00 by 25 Oct 2026, against which we release the documents to you."]]),
    ]);
    const { reading: r } = await readWithRules("BANKADV", bytes);
    expect(r).toMatchObject({ number: { value: "STB-TF-26-88455" }, currency: { value: "USD" }, total: { value: 58960 }, validUntil: { value: "2026-10-25" } });
    expect(payByIn("Please pay USD 68,900.00 through us within 3 working days to take them up.")).toBeUndefined();
  });

  it("labels run together on one line: each read with its own value", async () => {
    const bytes = await pdf([
      { x: 48, y: 50, s: "Mediterranean Shipping Company", size: 14 },
      ...row(80, [[48, "B/L No.: MAEU2065353"]]),
      ...row(94, [[48, "Vessel: COSCO TAURUS Voyage: 10E"]]),
      ...row(108, [[48, "Port of loading: Istanbul Port of discharge: Saint Petersburg"]]),
      ...row(122, [[48, "Container: TGHU9299053"]]),
      ...row(136, [[48, "Number of packages: 38 Gross weight: 21802 kg"]]),
    ]);
    const { reading: r } = await readWithRules("BL", bytes);
    // the carrier's own B/L number looks like a container's, and isn't read as one
    expect(r).toMatchObject({ number: { value: "MAEU2065353" }, vessel: { value: "COSCO TAURUS" }, voyage: { value: "10E" }, pol: { value: "Istanbul" },
      pod: { value: "Saint Petersburg" }, container: { value: "TGHU9299053" }, packages: { value: 38 }, grossKg: { value: 21802 } });
  });
});

/** an OCR's boxes on a page, from the top: [y from the top, x, text, how sure][] (each box 10 points high) */
const ocr = (boxes: [number, number, string, number?][]) => {
  const words: Word[] = boxes.map(([top, x, s, c]) => ({ s, x, y: 842 - top - 10, w: s.length * 5, h: 10, c: c ?? 0.99 }));
  return linesOf(1, words);
};

describe("Arabic, as it is written", () => {
  const fixture = (name: string) => readFileSync(path.join(import.meta.dirname, "fixtures/pdf", name));
  /** an OCR that answers with these words on page 1 (where they stand doesn't matter here) */
  const seeing = (texts: string[], asked: string[] = []) => (async (url: string) => {
    asked.push(url);
    return new Response(JSON.stringify({ pages: 1, words: texts.map((s, i) => ({ page: 1, s, x: 40, y: 700 - i * 20, w: 60, h: 10, c: 0.98 })) }), { status: 200 });
  }) as unknown as typeof fetch;
  // (a commercial invoice in Arabic, as a Saudi supplier issues it to a Moscow importer, printed to PDF by a browser)
  const PAGE = ["INV-2026-0412", "12/10/2026", "0804.10", "400", "31.25", "12,500.00", "8,400", "8,000"];

  it("reads an Arabic invoice as written, each figure among its Arabic words as its page shows it", async () => {
    const asked: string[] = [];
    const { reading: r } = await readWithRules("INV", fixture("inv-arabic.pdf"), { url: "http://ocr" }, seeing(PAGE, asked));
    expect(asked).toEqual(["http://ocr/ocr?pages=1"]);
    expect(r).toMatchObject({ number: { value: "INV-2026-0412" }, date: { value: "2026-10-12" }, currency: { value: "SAR" }, incoterm: { value: "FOB الدمام" }, total: { value: 12500 },
      buyerName: { value: "شركة غوريزونت تريد, موسكو" } });
    expect(r.lines?.[0]).toMatchObject({ desc: { value: "تمور خلاص معبأة" }, hs: { value: "080410" }, qty: { value: 400 }, unitPrice: { value: 31.25 }, value: { value: 12500 } });
  });

  it("leaves a figure among Arabic words for the sender when no OCR read its page, or the page shows another", async () => {
    // (a word processor can keep a figure other than as it prints: "2018م" kept as "8112م")
    const { reading: none } = await readWithRules("INV", fixture("inv-arabic.pdf"));
    expect(none.number).toBeUndefined(); expect(none.date).toBeUndefined(); expect(none.total).toBeUndefined();
    expect(none).toMatchObject({ currency: { value: "SAR" }, incoterm: { value: "FOB الدمام" } });
    const { reading: other } = await readWithRules("INV", fixture("inv-arabic.pdf"), { url: "http://ocr" }, seeing(PAGE.map((x) => x.replace("12,500.00", "12,600.00"))));
    expect(other.total).toBeUndefined(); expect(other.lines?.[0]?.value).toBeUndefined();
    expect(other.number?.value).toBe("INV-2026-0412");
  });

  it("reads a page whose letters lost their dots by OCR, and leaves its Arabic for the sender without one", async () => {
    // (a font that draws a letter's dots apart from it: the PDF's text keeps the letters undotted, the dots as nothing)
    const pdf = fixture("inv-arabic-undotted.pdf");
    expect(garbled((await pdfText(pdf))!.text)).toBe(true);
    const { reading } = await readWithRules("INV", pdf);
    expect(JSON.stringify(reading)).not.toMatch(/[\u0600-\u06FF]/);
    expect(reading.number).toBeUndefined();
    const asked: string[] = [];
    await readWithRules("INV", pdf, { url: "http://ocr" }, seeing([], asked));
    expect(asked).toEqual(["http://ocr/ocr?pages=1"]);
  });

  it("a scan whose scanner laid junk text under it: read by Sila's OCR, never its junk as sure (QA RD-05)", async () => {
    // (a scanner's own OCR: signs and figures amid letters, capitals after small letters; "Gross" and a weight in it)
    const junk = ["Hpa^tsh UStaNOVle", "Invoice no.", "INV-26-0418", "Gross weight", "16", "Carr|ier sIgnat~ure", "Cur^rency CAD",
      "ra#zre*shen ObyAZ1tel", "sh3pper dEcla^red", "To~tal paCk1ng", "We*ight lIsted", "Nu^mber Of mArks", "conS1gnee nAme", "Dat^e oF iSsue", "pLa1ce of DEl^ivery"];
    const bytes = await pdf(junk.map((s, i) => ({ x: 48, y: 60 + i * 16, s })));
    expect(garbled((await pdfText(bytes))!.text)).toBe(true);
    // (a PDF's own goods list is no junk for its names, compounds and formulas)
    expect(garbled(["Счёт-фактура № 118 от 12.10.2026", "Поставщик: Rheinwerk Technik GmbH, Германия", "Покупатель: ООО «Тестовый ветер»",
      "1 USB-кабель для iPhone 2 м, черный", "2 LED-лампа E27 12 Вт, теплый свет", "3 Средство чистящее с H2SO4, канистра 5 л",
      "4 Адаптер eBay Wi-Fi, упаковка картонная", "Итого к оплате: 48 300,00 руб.", "Грузоотправитель и его адрес: склад Гамбург"].join("\n"))).toBe(false);
    // without an OCR it is a scan Sila can't read: the sender types it
    await expect(readWithRules("INV", bytes)).rejects.toThrow(/no text to read/);
    // with one, the page is read by it, without the junk to check it against
    const asked: string[] = [];
    const { reading } = await readWithRules("INV", bytes, { url: "http://ocr" }, seeing(["Commercial invoice", "Invoice no.", "INV-26-0418", "Gross weight 1,640 kg"], asked));
    expect(asked).toEqual(["http://ocr/ocr?pages=1"]);
    expect(JSON.stringify(reading)).not.toMatch(/CAD|Hpa/);
  });

  it("a scan whose scanner laid its OCR invisible over the image, however clean its words: read as the scan it is, by Sila's OCR", async () => {
    // (the scanner's OCR, as a searchable scan carries it: the page's image, and its text drawn invisible over it)
    const scan = async (invisible: boolean) => {
      const d = await PDFDocument.create(), f = await d.embedFont(StandardFonts.Helvetica), p = d.addPage([595, 842]);
      // (a page-size image: one grey pixel, drawn over the page)
      const png = await d.embedPng(Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAAAAAA6fptVAAAACklEQVR4nGNoAAAAggCBd81ytgAAAABJRU5ErkJggg==", "base64"));
      p.drawImage(png, { x: 0, y: 0, width: 595, height: 842 });
      if (invisible) p.pushOperators(pushGraphicsState(), setTextRenderingMode(TextRenderingMode.Invisible));
      ["Commercial invoice", "Invoice no. INV-26-0O18", "Date 12.10.2026", "Total USD 4 560.00", "Seller Example Trading Co.", "Buyer ООО «Тестовый ветер»",
        "Bank Example Bank AS", "Terms FCA Istanbul", "Packages 40 cartons", "Gross weight 568.20 kg", "Net weight 551.20 kg", "Origin Turkey"]
        .forEach((s, i) => p.drawText(s.replace(/[^\x20-\x7e]/g, "?"), { x: 48, y: 800 - i * 16, size: 9, font: f }));
      if (invisible) p.pushOperators(popGraphicsState());
      return Buffer.from(await d.save());
    };
    expect((await pdfText(await scan(true)))!.under).toEqual([1]);
    expect((await pdfText(await scan(false)))!.under).toBeUndefined();
    // its layer is never read as the PDF's own text: Sila's OCR reads the page, and its words alone are read
    await expect(readWithRules("INV", await scan(true))).rejects.toThrow(/no text to read/);
    const asked: string[] = [];
    const { reading } = await readWithRules("INV", await scan(true), { url: "http://ocr" }, seeing(["Commercial invoice", "Invoice no.", "INV-26-0018", "Seller Example Trading Co."], asked));
    expect(asked).toEqual(["http://ocr/ocr?pages=1"]);
    expect(reading.number?.value).toBe("INV-26-0018");
  });

  it("puts back what a PDF gives back to front: a ligature's letters, lam-alef after an alef; the Persian yeh and kaf as Arabic", () => {
    expect(arabicText("اإلدارة العامة للجمارك")).toBe("الإدارة العامة للجمارك");
    expect(arabicText("االتصاالت")).toBe("الاتصالات");
    expect(arabicText("بنك روسیا المرکزي")).toBe("بنك روسيا المركزي");
    expect(arabicText("٢٠٢٦/١٠/١٢")).toBe("2026/10/12");
    // a page given letter by letter (as a browser prints): "علي" ends in one shape, "لي", which pdf.js turns to "يل";
    // "فاتورة"'s last two letters stand apart, which pdf.js puts together in their order, "رة"
    const line = (pieces: [string, number, number][]) => ({ page: 1, y: 0, text: "", words: pieces.map(([s, x, w]) => ({ s, x, y: 0, w, h: 10 })) });
    expect(readingOrder(line([["يل", 10, 8], ["ع", 18, 6], ["ى", 30, 4], ["ل", 34, 3], ["إ", 37, 3]]), 100, true).text).toBe("إلى علي");
    expect(readingOrder(line([["رة", 0, 10], ["و", 10, 5], ["ت", 15, 4], ["ا", 19, 3], ["ف", 22, 5]]), 100, true).text).toBe("فاتورة");
  });

  it("reads Arabic that reads back to front as nothing", () => {
    expect(backToFront("ةروتاف ةيراجت ةكرش جيلخلا ةيدوعسلا ةكلمملا")).toBe(true);
    expect(backToFront("فاتورة تجارية شركة الخليج المملكة العربية السعودية")).toBe(false);
  });

  it("knows a label printed beside its translation", () => {
    const r = readRows("invoice", ocr([[40, 40, "رقم الفاتورة Invoice No.: GFC-INV-26-4676"], [60, 40, "Date التاريخ: 02/09/2026"], [80, 40, "Currency / العملة: SAR"]]));
    expect(r).toMatchObject({ number: { value: "GFC-INV-26-4676" }, date: { value: "2026-09-02" }, currency: { value: "SAR" } });
  });

  it("an OCR's Arabic words in the order they read, right to left", async () => {
    const words = ([["رقم", 520, 20], ["الفاتورة:", 470, 45], ["INV-26-0001", 400, 60], ["العملة:", 230, 35], ["SAR", 200, 22]] as const).map(([s, x, w]) => ({ page: 1, s, x, y: 700, w, h: 10, c: 0.95 }));
    const t = await ocrText({ url: "http://ocr" }, Buffer.from("x"), [1], (async () => new Response(JSON.stringify({ pages: 1, words }), { status: 200 })) as unknown as typeof fetch);
    expect(t!.lines[0].text).toBe("رقم الفاتورة: INV-26-0001\tالعملة: SAR");
    // (the marks an OCR puts round a run of the other direction print nothing: taken out, the word as sure as it was)
    expect(mended({ s: "INV-26-0001\u200f", x: 0, y: 0, w: 60, h: 10, c: 0.93 })).toEqual({ s: "INV-26-0001", x: 0, y: 0, w: 60, h: 10, c: 0.93 });
  });
});

describe("a scan, read through Sila's OCR", () => {
  it("a commercial invoice: two-line headings, an HS code under its line, roomy rows and the OCR's doubts", () => {
    const r = readRows("invoice", ocr([
      [40, 40, "Invoice"], [40, 300, "Shipper Information:"],
      [60, 40, "Date:"], [60, 300, "Contact Name: Hadleigh Frank"],
      [75, 58, "19/07/00"], [75, 300, "Company Name/Address:"],
      [90, 40, "Invoice Number:"], [90, 305, "Cash & Long Power Supplies"],
      [105, 58, "30136"], [105, 305, "915 Doncaster Drive"],
      [120, 40, "Terms of Sale (Incoterm):"], [135, 58, "CIF"],
      [200, 40, "No."], [200, 90, "Unit of"], [200, 200, "Description of Goods"], [200, 390, "Country"],
      [212, 40, "Units"], [212, 90, "Measure"], [212, 162, "(include HS code if known)"], [212, 390, "of Origin"], [212, 445, "Unit Value"], [212, 505, "Total Value"],
      [240, 55, "50"], [240, 95, "Pr."], [240, 130, "Aluminium Windshield Wiper Assemblies -"], [240, 400, "US"], [240, 465, "$54.50"], [240, 515, "$2725.00"],
      [252, 130, "8512.40.4000.8"],
      [290, 55, "125"], [290, 95, "Ea."], [290, 130, "Rubber Wiper Replacement Blades -"], [290, 400, "US"], [290, 470, "3.99"], [290, 520, "498.75", 0.62],
      [302, 130, "8512.40.4000.8"],
      [340, 55, "2"], [340, 95, "Ea."], [340, 130, "Automotive Technical Books - 4901.99.0050.3"], [340, 400, "US"], [340, 470, "18.95"], [340, 520, "37.90"],
      [400, 400, "Invoice Total Amount:"], [400, 520, "3443.85"],
      [415, 380, "Currency Code:"], [415, 460, "USD", 0.7],
    ]));
    // a date with a two-digit year, and a code the OCR wasn't sure of: marked to check
    expect(r).toMatchObject({ number: { value: "30136" }, date: { value: "2000-07-19", confidence: 0.6 }, incoterm: { value: "CIF" }, currency: { value: "USD", confidence: 0.7 },
      total: { value: 3443.85 } });
    expect(r.lines).toHaveLength(3);
    expect(r.lines![0]).toMatchObject({ desc: { value: "Aluminium Windshield Wiper Assemblies" }, hs: { value: "85124040008" }, qty: { value: 50, confidence: 1 }, unit: { value: "Pr" }, unitPrice: { value: 54.5 }, value: { value: 2725 }, origin: { value: "US" } });
    // the OCR wasn't sure of the amount, but the line's own sum (125 × 3.99) confirms it
    expect(r.lines![1].value).toEqual({ value: 498.75, confidence: 1 });
    expect(r.lines![2]).toMatchObject({ desc: { value: "Automotive Technical Books" }, hs: { value: "49019900503" } });
  });

  it("a line whose quantity, price and amount disagree (a \"$\" read as an 8) is marked to check", () => {
    const r = readRows("invoice", ocr([
      [40, 40, "Invoice no: 97159829"], [60, 40, "Date of issue: 09/18/2015"],
      [100, 40, "No."], [100, 80, "Description"], [100, 240, "Qty"], [100, 320, "Net price"], [100, 380, "Net worth"],
      [120, 40, "1."], [120, 80, "Marble chess table"], [120, 240, "2,00"], [120, 320, "844,60"], [120, 380, "889,20"],
    ]));
    expect(r.lines![0]).toMatchObject({ desc: { value: "Marble chess table" }, qty: { value: 2, confidence: 0.6 }, unitPrice: { value: 844.6, confidence: 0.6 }, value: { value: 889.2, confidence: 0.6 } });
  });

  it("the goods table ends at the next section, a subtotal inside it doesn't, and the total after a summary's headings is read", () => {
    const r = readRows("invoice", ocr([
      [40, 40, "Invoice no: 16662010"], [60, 40, "Date of issue: 08/28/2016"],
      [100, 80, "Description"], [100, 240, "Qty"], [100, 320, "Net price"], [100, 380, "Net worth"],
      [120, 80, "Gameboy Pocket"], [120, 240, "1,00"], [120, 320, "65,00"], [120, 380, "65,00"],
      [135, 80, "Subtotal 65,00"],
      [150, 80, "Atari Flashback 4"], [150, 240, "4,00"], [150, 320, "8,50"], [150, 380, "34,00"],
      [190, 46, "SUMMARY"],
      [205, 227, "VAT [%]"], [205, 331, "Net worth"], [205, 424, "VAT"], [205, 483, "Gross worth"],
      [220, 237, "10%"], [220, 340, "99,00"], [220, 414, "9,90"], [220, 502, "108,90"],
      [235, 177, "Total"], [235, 329, "$ 99,00"], [235, 404, "$ 9,90"], [235, 490, "$ 108,90"],
    ]));
    expect(r.lines?.map((l) => l.desc?.value)).toEqual(["Gameboy Pocket", "Atari Flashback 4"]);
    expect(r.total?.value).toBe(108.9);
  });

  it("a pro-forma's bank details: the seller's bank, its SWIFT code and the account, for the credit to be advised through", () => {
    const r = readRows("invoice", ocr([
      [40, 40, "Proforma invoice no: PI-2026-0418"], [60, 40, "Date: 02/10/2026"],
      [100, 80, "Description"], [100, 240, "Qty"], [100, 320, "Unit price"], [100, 380, "Amount"],
      [120, 80, "Basmati rice, 25 kg bags"], [120, 240, "800"], [120, 320, "31.50"], [120, 380, "25200.00"],
      [160, 300, "Total amount:"], [160, 380, "25200.00"],
      [200, 40, "Beneficiary bank:"], [200, 160, "HDFC Bank Ltd, Connaught Place, New Delhi"],
      [215, 40, "SWIFT:"], [215, 160, "HDFCINBBDEL"],
      [230, 40, "Account No.:"], [230, 160, "50200012345678"],
    ]));
    expect(r).toMatchObject({ payBank: { value: "HDFC Bank Ltd, Connaught Place, New Delhi" }, payBic: { value: "HDFCINBBDEL" }, payAccount: { value: "50200012345678" } });
  });

  it("bank details as a party block, an IBAN that runs on to the next line, and a credit number broken at its hyphen", () => {
    const r = readRows("invoice", ocr([
      [40, 40, "Invoice no: ITT-INV-26-0418"], [60, 40, "Date: 20/10/2026"],
      [80, 40, "Payment"], [80, 160, "Documentary credit STB-"], [92, 160, "ILC-26-007402 of Sila"], [104, 160, "Test Bank, at sight"],
      [130, 40, "Seller / exporter"], [130, 200, "Buyer / consignee"], [130, 360, "Bank details"],
      [143, 40, "Ittica Tirrena S.p.A."], [143, 200, "Kolos Foods LLC"], [143, 360, "Banca Ligure di"],
      [156, 40, "Via del Molo 14"], [156, 200, "Kolpino Industrial Area,"], [156, 360, "Commercio, La Spezia"],
      [169, 40, "19126 La Spezia, Italy"], [169, 200, "Russia"], [169, 360, "SWIFT BLCOITM1"],
      [182, 360, "IBAN IT60 X054 2811 1010"], [195, 360, "0000 0123 456"],
    ]));
    expect(r).toMatchObject({ payBank: { value: "Banca Ligure di Commercio, La Spezia" }, payBic: { value: "BLCOITM1" },
      payAccount: { value: "IT60 X054 2811 1010 0000 0123 456" }, creditRef: { value: "STB-ILC-26-007402" } });
  });

  it("a bill of lading's goods rows with their marks running on between them: every row counts", () => {
    const r = readRows("transport", ocr([
      [40, 40, "Bill of lading no."], [40, 174, "Date"], [52, 40, "MMA26MID0141"], [52, 174, "2026-10-08"],
      [120, 45, "Marks"], [120, 173, "Packages"], [120, 219, "Description of goods"], [120, 517, "Gross kg"],
      [138, 45, "BARKHAN / RUSSIA /"], [138, 186, "4200"], [138, 219, "Live sheep for slaughter, Merino crossbreed rams"], [138, 515, "189000"],
      [150, 45, "SHEEP"],
      [169, 45, "BARKHAN / RUSSIA /"], [169, 186, "1200"], [169, 219, "Livestock feed pellets, 50 kg bags (voyage"], [169, 521, "60600"],
      [181, 45, "SHEEP"], [181, 219, "feed)"],
      [211, 48, "Shipped on board 2026-10-08 at Midia for Big Port of Saint Petersburg, Russia."],
    ]));
    expect(r).toMatchObject({ packages: { value: 5400 }, grossKg: { value: 249600 } });
  });

  it("an IBAN wrapped after its bank code is read whole, never the line under it alone", () => {
    const box = (iban: string) => readRows("invoice", ocr([
      [40, 40, "Proforma invoice no: SHEEP-PI-26-1"], [130, 360, "Bank details"], [143, 360, "Banca Dobrogei S.A."],
      [156, 360, "SWIFT BDOBROBU"], [169, 360, `IBAN ${iban.slice(0, 9)}`], [182, 360, iban.slice(10)],
    ]));
    expect(box("RO28 BDOB 1000 0001 2345 6789")).toMatchObject({ payAccount: { value: "RO28 BDOB 1000 0001 2345 6789" } });
    // its check digits fail: read as printed, for the sender to confirm
    const bad = box("RO49 BDOB 1000 0001 2345 6789") as { payAccount?: { value: string; confidence: number } };
    expect(bad.payAccount).toMatchObject({ value: "RO49 BDOB 1000 0001 2345 6789" });
    expect(bad.payAccount!.confidence).toBeLessThan(0.6);
  });

  it("a road consignment note's vehicle box that wrapped is read whole, the trailer's plate with the truck's (run L9 on Test, 11 November)", () => {
    // D459: "Truck DMM 7319 · trailer" over "DMM 7320" was read as "Truck DMM 7319 · trailer", sure, and the trailer lost
    const r = readRows("transport", ocr([
      [40, 40, "CMR consignment note"],
      [60, 40, "Consignment note no."], [60, 174, "Date"], [60, 300, "Vehicle"], [60, 450, "Border crossing"],
      [72, 40, "NLT-CMR-26-0377"], [72, 174, "11 Nov 2026"], [72, 300, "Truck DMM 7319 · trailer"], [72, 450, "Pogranichny road crossing (Al"],
      [84, 300, "DMM 7320"], [84, 450, "Khafji crossing)"],
      [110, 40, "Place of taking over"], [110, 174, "Place of delivery"], [110, 300, "Freight"],
      [122, 40, "Dammam, Saudi Arabia"], [122, 174, "Moscow, Russia"], [122, 300, "Paid by the sender"],
    ]));
    expect(r).toMatchObject({ plate: { value: "Truck DMM 7319 · trailer DMM 7320" } });
  });

  it("a bill to a bank's order whose name wrapped in its box is read whole", () => {
    const r = readRows("transport", ocr([
      [40, 40, "Bill of lading"],
      [60, 40, "Bill of lading no."], [60, 160, "Date"], [60, 260, "Shipper"], [60, 400, "Consignee"],
      [72, 40, "GHL26MER0207"], [72, 160, "2026-10-08"], [72, 260, "Anadolu Trafo Elektrik"], [72, 400, "To the order of Sila Test"],
      [84, 260, "Sanayi A.Ş."], [84, 400, "Bank"],
    ]));
    expect(r).toMatchObject({ consigneeName: { value: "To the order of Sila Test Bank" } });
  });

  it("a photo's packing list: a heading read as one word (\"Netkg\") still names its column, and \"2 x 6 kg\" stays in the description (C1 by hand on Test, 8 November)", () => {
    // (Sila's own OCR: each word where it stands, its letters' height its own; the words as the photo's were, [top, x0, x1, text, height])
    const at: [number, number, number, string, number?][] = [
      [40, 18, 80, "Packing"], [40, 84, 100, "list"], [40, 104, 120, "no."], [52, 18, 80, "SG-PL-26-1209"],
      [100, 18, 62, "Description"], [100, 268, 280, "HS"], [100, 283, 300, "code"], [100, 333, 356, "Batch"], [100, 498, 526, "Cartons"], [100, 535, 553, "Netkg"], [100, 565, 586, "Gross"], [100, 589, 598, "kg"],
      [120, 18, 43, "Frozen"], [120, 46, 79, "boneless"], [120, 82, 110, "chicken"], [120, 114, 142, "breasts,"], [120, 146, 159, "IQF,"], [120, 162, 181, "halal,"],
      [120, 185, 188, "2"], [120, 192, 196, "x", 4], [120, 199, 203, "6"], [120, 206, 214, "kg"], [120, 217, 245, "cartons"],
      [120, 268, 322, "0207141001"], [120, 333, 368, "SG-2610-14"], [120, 496, 517, "1,000"], [120, 527, 553, "12,000"], [120, 563, 589, "12,800"],
    ];
    const r = readRows("packing", linesOf(1, at.map(([top, x0, x1, s, h]) => ({ s, x: x0, y: 842 - top - (h ?? 6), w: x1 - x0, h: h ?? 6, c: 0.95, word: true }))));
    expect(r.lines?.[0]).toMatchObject({ desc: { value: "Frozen boneless chicken breasts, IQF, halal, 2 x 6 kg cartons" }, packages: { value: 1000 }, netKg: { value: 12000 }, grossKg: { value: 12800 } });
  });

  it("a certificate's goods table: it covers all its lines' packages and its latest production date, never the first line's (C1 by hand on Test, 8 November)", () => {
    const r = readRows("certificate", ocr([
      [40, 40, "International veterinary health certificate"],
      [60, 40, "Certificate no."], [60, 220, "Date"], [72, 40, "BR-SIF-VET-26-118804-R1"], [72, 220, "2026-11-06"],
      [100, 40, "Product"], [100, 220, "Batch"], [100, 320, "Production date"], [100, 440, "Cartons"], [100, 520, "Net kg"],
      [112, 40, "Frozen whole broiler chickens"], [112, 220, "SG-2610-11"], [112, 320, "2026-10-21"], [112, 440, "1,350"], [112, 520, "13,500"],
      [124, 40, "Frozen boneless chicken breasts"], [124, 220, "SG-2610-14"], [124, 320, "2026-10-24"], [124, 440, "1,000"], [124, 520, "12,000"],
      [136, 40, "Total"], [136, 440, "2,350"], [136, 520, "25,500"],
    ]));
    expect(r).toMatchObject({ produced: { value: "2026-10-24" }, covers: { packages: { value: 2350 }, netKg: { value: 25500 }, batches: { value: "SG-2610-11, SG-2610-14" } } });
  });

  it("a paper bill's originals issued, as its box states them, fill its count; a sea waybill states none (B2, B4 by hand on Test, 8 November)", () => {
    const bill = (label: string, value: string) => readRows("transport", ocr([
      [40, 40, "Bill of lading"],
      [60, 40, "B/L no."], [60, 160, "Shipped on board"], [60, 260, "Freight"], [60, 400, label],
      [72, 40, "ASCL26MER01215"], [72, 160, "2026-11-07"], [72, 260, "Prepaid"], [72, 400, value],
    ]), undefined, ["originals"]);
    expect(bill("Originals issued", "3 (three)")).toMatchObject({ originals: { value: 3 } });
    expect(bill("No. of original B/L", "THREE (3)")).toMatchObject({ originals: { value: 3 } });
    expect(bill("Number of original Bs/L", "2/2")).toMatchObject({ originals: { value: 2 } });
    // (a box that doesn't state a count reads nothing)
    expect(bill("Originals issued", "by courier")).not.toHaveProperty("originals");
    // only where the bill's form asks it: a sea waybill's isn't asked
    expect(readRows("transport", ocr([[60, 400, "Originals issued"], [72, 400, "3 (three)"]]))).not.toHaveProperty("originals");
    expect([originalsIn("3"), originalsIn("03"), originalsIn("Three originals"), originalsIn("10"), originalsIn("ثلاثة")]).toEqual([3, 3, 3, undefined, 3]);
  });

  it("a bill to the shipper's order is read without the next box's label under it", () => {
    const r = readRows("transport", ocr([
      [40, 40, "Bill of lading"],
      [60, 40, "Bill of lading no."], [60, 160, "Date"], [60, 260, "Shipper"], [60, 400, "Consignee"],
      [72, 40, "OSCLMUN2610482"], [72, 160, "2026-10-09"], [72, 260, "Tawfiq & co, Riyadh"], [72, 400, "To the order of the shipper"],
      [84, 40, "Notify party"], [84, 160, "Vessel"], [84, 260, "Voyage"], [84, 400, "Port of loading"],
      [96, 40, "Vas & co"], [96, 160, "ORIENT STAR 11"], [96, 260, "041W"], [96, 400, "Mundra, India (INMUN)"],
    ]));
    expect(r).toMatchObject({ consigneeName: { value: "To the order of the shipper" } });
  });

  it("a certificate number wrapped at its hyphen before its first figure is read whole", () => {
    const r = readRows("origin", ocr([
      [40, 40, "Certificate of origin"],
      [60, 40, "Certificate no."], [60, 160, "Date of issue"], [60, 260, "Country of origin"], [60, 380, "Invoice"],
      [72, 40, "TRANSFORMERS-COO-"], [72, 160, "2026-10-05"], [72, 260, "TR"], [72, 380, "TRANSFORMERS-INV-26-1"],
      [84, 40, "26-1"],
    ]));
    expect(r).toMatchObject({ number: { value: "TRANSFORMERS-COO-26-1" } });
  });

  it("an account number whose last two groups wrapped under it is read whole, for the sender to confirm", () => {
    const r = readRows("invoice", ocr([
      [40, 40, "Commercial invoice no: CHAIRS-INV-26-1"], [130, 420, "Bank details"], [143, 420, "Pearl River Commercial Bank"],
      [156, 420, "SWIFT PRCBCNGS"], [169, 420, "Account 4400 1234"], [182, 420, "5678 9012"],
    ])) as { payAccount?: { value: string; confidence: number } };
    expect(r.payAccount).toMatchObject({ value: "4400 1234 5678 9012" });
    expect(r.payAccount!.confidence).toBeLessThan(0.7);
  });

  it("a transit declaration: its customs office of departure by its label, in either language", () => {
    const extra = ["issuedIn", "customsOffice"] as never;
    const en = readRows("paper", ocr([[40, 40, "Republic of Kazakhstan"], [60, 40, "Transit declaration no: KZ-TD-26-7730415"],
      [80, 40, "Customs office of departure: Khorgos customs post"]]), undefined, extra);
    expect(en).toMatchObject({ customsOffice: { value: "Khorgos customs post" }, issuedIn: { value: "KZ" } });
    const ru = readRows("paper", ocr([[60, 40, "Таможенный орган отправления: таможенный пост Хоргос"]]), undefined, extra);
    expect(ru).toMatchObject({ customsOffice: { value: "таможенный пост Хоргос" } });
  });

  it("a bank's name wrapped before \"Bank\", and an account whose last group is one figure, are read whole", () => {
    const r = readRows("invoice", ocr([
      [40, 40, "Commercial invoice no: GZC-INV-26-0311"], [130, 420, "Bank details"], [143, 420, "Guangzhou Merchants"], [156, 420, "Bank"],
      [169, 420, "SWIFT GZMBCNBG"], [182, 420, "Account 6214 8620 0177"], [195, 420, "3302 4"],
    ])) as { payBank?: { value: string }; payAccount?: { value: string; confidence: number } };
    expect(r.payBank).toMatchObject({ value: "Guangzhou Merchants Bank" });
    expect(r.payAccount).toMatchObject({ value: "6214 8620 0177 3302 4" });
    expect(r.payAccount!.confidence).toBeLessThan(0.7);
  });

  it("a health certificate: the code to verify it with, in its text, and the net weight of the goods table's lines", () => {
    const r = readRows("certificate", ocr([
      [40, 40, "Certificate no."], [40, 200, "Date"], [52, 40, "IZSPLV-HC-26-0418"], [52, 200, "2026-10-20"],
      [90, 40, "Product"], [90, 260, "Quantity"], [90, 360, "Batch"], [90, 460, "Net kg"],
      [102, 40, "Frozen sea bass fillets"], [102, 260, "12,000 kg"], [102, 360, "IT-SB-2609-22"], [102, 460, "12,000"],
      [114, 40, "Oscietra caviar, 50 g tins"], [114, 260, "40 kg"], [114, 360, "IT-CV-2609-03"], [114, 460, "40"],
      [150, 40, "The official veterinarian certifies the fishery products described. Verify with code TRACES-IT-26-118204."],
    ]));
    expect(r.verifyRef?.value).toBe("TRACES-IT-26-118204");
    expect(r.covers?.netKg?.value).toBe(12040);
  });

  it("a CT-1 certificate of origin: the producer its box names, read for the sender to confirm", () => {
    const r = readRows("origin", ocr([
      [30, 60, "Riyadh Chamber of Commerce"], [60, 60, "Certificate no."], [72, 60, "RCC-EAEU-26-0098412"],
      [100, 60, "Producer and exporter"], [112, 60, "Tawfiq & co"], [124, 60, "Second Industrial City, Street 92,"],
      [160, 60, "Consignee"], [172, 60, "Vas & co"],
    ]));
    expect(r).toMatchObject({ number: { value: "RCC-EAEU-26-0098412" }, producerName: { value: "Tawfiq & co" } });
  });

  it("a road consignment note: the places by the CMR's own words, the town's code with them", () => {
    const r = readRows("transport", ocr([
      [30, 60, "Najd Reefer Transport Co."], [60, 60, "CMR no."], [72, 60, "NRT-CMR-26-55120"],
      [100, 60, "Place of taking over"], [112, 60, "Riyadh, Saudi Arabia (SARUH)"],
      [140, 60, "Place of delivery"], [152, 60, "Pogranichny road crossing, Russia"],
    ]));
    expect(r).toMatchObject({ pol: { value: "Riyadh, Saudi Arabia (SARUH)" }, pod: { value: "Pogranichny road crossing, Russia" } });
  });

  it("a bill of lading of boxes: values under their labels, the voyage beside the vessel's label, the carrier signing for itself", () => {
    const r = readRows("transport", ocr([
      [30, 120, "EXCELLENT SHIPPING CO."], [60, 440, "B/L No."], [72, 440, "ABC/123 - 000"],
      [200, 80, "Vessel Voy No. 52W"], [200, 205, "Port of Loading"], [200, 336, "City, if no country is given"],
      [212, 80, "YM Happy"], [212, 205, "SINGAPORE"],
      [300, 100, "CONTAINER / MKS NOS"], [300, 219, "NO"], [300, 324, "DESCRIPTION"], [300, 473, "GROSS WEIGHT (KGS)"],
      [312, 208, "1CTNR"], [312, 256, "SHIPPER'S LOAD, COUNT AND SEALED."], [312, 500, "10.3300M3"],
      [324, 481, "1,258.0000KGS"],
      [360, 48, "Container"], [362, 100, "YMHC111111"],
      [420, 267, "SHIPPED ON BOARD ON: 03/08/2018"],
      [700, 470, "FOR EXCELLENT SHIPPING CO."],
    ]));
    expect(r).toMatchObject({ number: { value: "ABC/123 - 000" }, date: { value: "2018-08-03", confidence: 0.6 }, vessel: { value: "YM Happy" }, voyage: { value: "52W" },
      pol: { value: "SINGAPORE" }, grossKg: { value: 1258 }, container: { value: "YMHC111111", confidence: 0.6 }, issuingBody: { value: "EXCELLENT SHIPPING CO." } });
  });

  it("an issuer's name without the mark of its initials printed before it", () => {
    const fwd = readRows("certificate", ocr([[30, 40, "MA Mytishchi Air Logistics Co."], [60, 40, "Freight invoice"]]));
    expect(fwd.issuingBody?.value).toBe("Mytishchi Air Logistics Co.");
    const ins = readRows("certificate", ocr([[30, 40, "MM Mutual Marine Assurance"], [60, 40, "Marine insurance certificate"]]));
    expect(ins.issuingBody?.value).toBe("Mutual Marine Assurance");
    // initials that aren't the name's own stay: they are part of it
    const dhl = readRows("certificate", ocr([[30, 40, "DHL Global Forwarding Co."], [60, 40, "Freight invoice"]]));
    expect(dhl.issuingBody?.value).toBe("DHL Global Forwarding Co.");
  });

  it("an insurer named by its trade, never the subtitle saying what its certificate covers (review after batch AC, D317)", () => {
    const ins = readRows("charges", ocr([[30, 40, "Ping An Property & Casualty, Foshan Branch"], [42, 40, "PA 88 Jihua 5th Road"], [53, 40, "Foshan, Guangdong, China"],
      [88, 40, "Insurance certificate"], [102, 40, "Marine cargo · ORIGINAL"]]));
    expect(ins.issuingBody?.value).toBe("Ping An Property & Casualty, Foshan Branch");
  });

  it("a waybill whose narrow vessel box prints the voyage under the vessel's name", () => {
    const r = readRows("transport", ocr([
      [30, 60, "Hapag-Lloyd AG"], [60, 60, "Sea waybill no."], [72, 60, "HLCUHAM260418"],
      [100, 60, "Vessel / voyage"], [100, 260, "Port of loading"],
      [112, 60, "HAPAG BERLIN EXPRESS"], [112, 260, "Hamburg"],
      [124, 60, "024E"],
    ]));
    expect(r).toMatchObject({ vessel: { value: "HAPAG BERLIN EXPRESS" }, voyage: { value: "024E" }, pol: { value: "Hamburg" } });
  });

  it("D698: a vessel's box naming its voyage in words gives both (manual run 7, M104)", () => {
    for (const [box, vessel, voyage] of [["MV SEA HARMONY, voyage SH-2611", "MV SEA HARMONY", "SH-2611"], ["PEARL CANTON V.046W", "PEARL CANTON", "046W"], ["MSC ARINA Voy. No. 0442E", "MSC ARINA", "0442E"]]) {
      const r = readRows("transport", ocr([
        [30, 60, "Coral Bay Shipping Ltd."], [60, 60, "B/L no."], [72, 60, "CBS-SH2611-01"],
        [100, 60, "Vessel"], [100, 260, "Port of loading"],
        [112, 60, box], [112, 260, "Kandla, India"],
      ]));
      expect(r).toMatchObject({ vessel: { value: vessel }, voyage: { value: voyage } });
    }
    // a name with no voyage in it stays whole
    const r = readRows("transport", ocr([[100, 60, "Vessel"], [112, 60, "MV SEA HARMONY"]]));
    expect(r.vessel?.value).toBe("MV SEA HARMONY");
    expect(r.voyage).toBeUndefined();
  });

  it("D702: a letterhead's name going on under it with \"and …\" is read whole, its mark and Arabic name between (manual run 7, M108)", () => {
    const r = readRows("certificate", ocr([
      [30, 83, "Federal Service for Veterinary"],
      [37, 44, "RU"], [37, 366, "Федеральная служба по ветеринарному и фитосанитарному надзору"],
      [44, 83, "and Phytosanitary Surveillance"],
      [52, 83, "Russian Federation"],
      [90, 40, "Import permit for products of animal origin"],
      [110, 40, "Number"], [110, 200, "Issued"], [122, 40, "RSN-IMP-26-44718"], [122, 200, "28 Oct 2026"],
    ]));
    expect(r.issuingBody?.value).toBe("Federal Service for Veterinary and Phytosanitary Surveillance");
  });

  it("D704: a charges document's \"Total freight\" row gives its amount, never the prose under it (manual run 7, M111)", () => {
    const r = readRows("charges", ocr([
      [30, 60, "Coral Bay Shipping Ltd."], [60, 60, "Freight invoice"],
      [80, 60, "Invoice no."], [80, 260, "Date"], [80, 420, "Currency"], [92, 60, "CBS-FRT-26-0418"], [92, 260, "15 Nov 2026"], [92, 420, "USD"],
      [130, 60, "Description"], [130, 400, "Quantity"], [130, 470, "Rate (USD)"], [130, 540, "Amount (USD)"],
      [142, 60, "Sea freight, basmati rice in bags, Kandla to Novorossiysk, per metric ton"], [142, 400, "500"], [142, 470, "43.00"], [142, 540, "21,500.00"],
      [154, 60, "Total freight"], [154, 540, "21,500.00"],
      [176, 60, "Freight as per charter party, payable within 5 banking days of the bill of lading date."],
    ]));
    expect(r.total?.value).toBe(21500);
    expect(r.currency?.value).toBe("USD");
  });

  it("a photo or a scanned PDF goes to Sila's OCR; without it, the sender types it", async () => {
    const answer = { pages: 1, words: [
      { page: 1, s: "Invoice no: INV-7781", x: 40, y: 780, w: 120, h: 10, c: 0.99 },
      { page: 1, s: "Date: 2026-10-01", x: 40, y: 765, w: 90, h: 10, c: 0.97 },
      { page: 1, s: "Total amount: EUR 1,250.00", x: 40, y: 600, w: 150, h: 10, c: 0.71 },
    ] };
    let asked = "";
    const fetcher = (async (url: string) => { asked = url; return new Response(JSON.stringify(answer)); }) as unknown as typeof fetch;
    const photo = Buffer.from([0xff, 0xd8, 0xff, 0xe0]);
    const { reading: r } = await readWithRules("INV", photo, { url: "http://ocr:8090" }, fetcher);
    expect(asked).toBe("http://ocr:8090/ocr");
    expect(r).toMatchObject({ number: { value: "INV-7781" }, date: { value: "2026-10-01" }, currency: { value: "EUR" } });
    // as sure as the OCR was of the words it came from
    expect(r.total).toEqual({ value: 1250, confidence: 0.71 });
    // a PDF with no text of its own: only its bare pages are sent
    await readWithRules("INV", await pdf([{ x: 48, y: 50, s: "x" }]), { url: "http://ocr:8090/" }, fetcher);
    expect(asked).toBe("http://ocr:8090/ocr?pages=1");
    // the OCR down: not "no text" but read again later, the sender typing it meanwhile (QA RD-13)
    const down = (async () => new Response("", { status: 503 })) as unknown as typeof fetch;
    await expect(readWithRules("INV", photo, { url: "http://ocr:8090" }, down)).rejects.toBeInstanceOf(Unfinished);
  });
});

describe("the document's own title (owner, 7 Nov: W5, a bill of lading uploaded as a proforma)", () => {
  const page = (...texts: string[]) => texts.map((text) => ({ text, page: 1 }));
  it("reads the title near the top of the first page, the longer name first", () => {
    expect(titleOf(page("Arabian Sea Container Line", "Big Port of Saint Petersburg, Administration Building 2", "Bill of lading", "Port to port shipment · ORIGINAL"))).toBe("BL");
    expect(titleOf(page("Foshan Mingtai Ceramics Co., Ltd.", "Proforma invoice", "Proforma no. FM-PI-26-1162"))).toBe("PROFORMA");
    expect(titleOf(page("Azulejos Levante S.L.", "Commercial invoice"))).toBe("INV");
    expect(titleOf(page("شركة النور", "فاتورة مبدئية"))).toBe("PROFORMA");
    expect(titleOf(page("Pearl River Test Insurance Co., Ltd.", "Insurance certificate"))).toBe("INSCERT");
  });
  it("knows every document the catalogue names, by its own title (manual run E5: an inspection certificate uploaded as the certificate of origin)", () => {
    expect(titleOf(page("PT Mutu Survey Indonesia", "Inspection certificate", "Pre-shipment inspection of quantity and quality"))).toBe("INSPECTION");
    expect(titleOf(page("PT Sinar Kertas Nusantara", "Beneficiary's certificate", "Shipment advice to the applicant's insurer"))).toBe("BENCERT");
    expect(titleOf(page("PT Sinar Kertas Nusantara", "Bill of exchange", "First of exchange (second unpaid)"))).toBe("BOE");
    expect(titleOf(page("مختبر الخليج", "شهادة التحليل"))).toBe("COA");
    expect(titleOf(page("Ningbo Kaida Trading Co., Ltd.", "Certificate of origin"))).toBe("COO");
  });
  it("a photo's or a scan's title, read by Sila's OCR (QA RD-15: an invoice's photo on the CMR's row went unnoticed)", async () => {
    const photo = Buffer.from([0xff, 0xd8, 0xff, 0xe0]);
    const words = ["Gorizont Test Textiles", "Commercial invoice", "Invoice no. GT-26-118"];
    const ocr = (async () => new Response(JSON.stringify({ pages: 1, words: words.map((s, i) => ({ page: 1, s, x: 40, y: 780 - i * 20, w: 120, h: 12, c: 0.97 })) }))) as unknown as typeof fetch;
    expect(await titleIn(photo, { url: "http://ocr" }, ocr)).toBe("INV");
    expect(await titleIn(photo)).toBeUndefined();
  });
  it("never takes a document named inside a sentence, a later page, or a title it doesn't know", () => {
    expect(titleOf(page("+SIGNED COMMERCIAL INVOICE IN 3 ORIGINALS STATING THE HS CODE, THE ORIGIN OF THE GOODS"))).toBeUndefined();
    expect(titleOf(page("Issue of a documentary credit", "MT700 · copy for the applicant"))).toBeUndefined();
    expect(titleOf([{ text: "Bill of lading", page: 2 }])).toBeUndefined();
  });
  it("never takes a title naming a document's terms, instructions or an application for it as that document (M40, manual run 4)", () => {
    expect(titleOf(page("Formosa Pacific Container Line Co., Ltd.", "Bill of lading terms and conditions", "Certificate no. FPCL-BL-2024"))).toBeUndefined();
    expect(titleOf(page("Gulf Shipping Co.", "Bill of lading clauses"))).toBeUndefined();
    expect(titleOf(page("Ningbo Kaida Trading Co., Ltd.", "Bill of lading instructions"))).toBeUndefined();
    expect(titleOf(page("Pearl River Test Insurance Co., Ltd.", "Insurance certificate request"))).toBeUndefined();
    expect(titleOf(page("الخط العربي للحاويات", "سند الشحن: الشروط والأحكام"))).toBeUndefined();
    // (the document itself, its number or copy after its name, still read)
    expect(titleOf(page("Arabian Sea Container Line", "Bill of lading No. ASCL26NSA01230"))).toBe("BL");
    expect(titleOf(page("Pearl River Test Insurance Co., Ltd.", "Insurance certificate · original"))).toBe("INSCERT");
  });
  it("never takes a document a table names in body type under a larger title it doesn't know (B6: a bank's trust receipt listing the invoice)", () => {
    const at = (text: string, h: number) => ({ text, page: 1, words: [{ h }] });
    const trust = [at("Sila Test Bank", 12.3), at("Trade Finance Department, Tverskoy", 14.8), at("Trust receipt", 14.8), at("Our reference\tDate\tCredit no.", 7.3),
      at("Document\tNumber", 7.5), at("Commercial invoice\tHJS-INV-26-1230", 9.1), at("Electronic bill of lading\tASCL26NSA01230", 9.1)];
    expect(titleOf(trust)).toBeUndefined();
    // (the invoice's own title, in its large type, still read)
    expect(titleOf([at("Foshan Hongji Steel Shelving Co., Ltd.", 12.3), at("Commercial invoice", 14.8), at("Invoice no.\tDate", 7.3)])).toBe("INV");
  });
});

// QA RD-08: a 53-page scan read as its first 12 pages, its invoices on pages 28-49 never read, and nobody told
describe("a file longer than Sila reads", () => {
  it("tells which pages it read, of how many", async () => {
    const pages = async (n: number) => { const d = await PDFDocument.create(); for (let i = 0; i < n; i++) d.addPage([595, 842]); return Buffer.from(await d.save()); };
    expect(await pagesRead(await pages(53))).toEqual({ read: 12, of: 53 });
    expect(await pagesRead(await pages(12))).toBeUndefined();
  });
  it("proposes the documents a combined PDF holds, by the title each begins with, past the pages it reads", async () => {
    const d = await PDFDocument.create(), f = await d.embedFont(StandardFonts.Helvetica);
    const titles: Record<number, string> = { 1: "Commercial invoice", 4: "Packing list", 13: "Certificate of origin" };
    for (let i = 1; i <= 15; i++) { const pg = d.addPage([595, 842]); pg.drawText(titles[i] ?? `Continued page ${i}`, { x: 50, y: 780, size: 18, font: f }); }
    const bytes = Buffer.from(await d.save());
    expect(await splitOf(bytes)).toEqual([{ from: 1, to: 3, type: "INV" }, { from: 4, to: 12, type: "PL" }, { from: 13, to: 15, type: "COO" }]);
    // (a PDF with one title holds one document: nothing to propose)
    expect(await splitOf(Buffer.from(await (async () => { const o = await PDFDocument.create(), g = await o.embedFont(StandardFonts.Helvetica); for (let i = 0; i < 3; i++) o.addPage([595, 842]).drawText("Commercial invoice", { x: 50, y: 780, size: 18, font: g }); return o.save(); })()))).toBeUndefined();
  });
});

// В-43: brokers' invoices and packing lists mostly come as Excel workbooks. Sila reads the cells as it reads a PDF's text:
// the number as the cell holds it, a date from its serial, a weight with its places as the cell holds them.
describe("an Excel workbook", () => {
  const serial = (y: number, m: number, d: number) => Date.UTC(y, m - 1, d) / 86_400_000 + 25_569;
  it("is read from its cells: labels, a date from its serial, figures as held (1.234 is one and a bit), the goods under their headings", async () => {
    const book = workbook([
      ["Упаковочный лист"], [],
      ["Номер упаковочного листа", "PL-26-0217", undefined, "Дата", { date: serial(2026, 11, 12) }], [],
      ["Наименование товара", "Код ТН ВЭД", "Мест", "Нетто, кг", "Брутто, кг"],
      ["Сыр полутвердый", "0406908800", 12, 1.234, 1.5],
      ["Итого", undefined, 12, 1.234, 1.5],
    ], { widths: [28, 14, 8, 12, 12] });
    expect(sniff(book)).toBe(XLSX_MIME);
    const { reading } = await readWithRules("PL", book);
    expect(reading.number?.value).toBe("PL-26-0217");
    expect(reading.date?.value).toBe("2026-11-12");
    expect(reading.lines?.[0]).toMatchObject({ hs: { value: "0406908800" }, packages: { value: 12 }, netKg: { value: 1.234 }, grossKg: { value: 1.5 } });
    // the same sheet as the second file: the readings are as sure as a PDF's own text
    expect(Math.min(reading.number!.confidence, reading.date!.confidence, reading.lines![0].netKg!.confidence)).toBeGreaterThanOrEqual(0.85);
    // and its title, for the sender's form to say when it names another document
    expect(await titleIn(book)).toBe("PL");
  });

  it("an old .xls (Excel 97-2003) is read as its .xlsx is: the cells' values, a formula's result as Excel saved it, a hidden sheet not read, a long text whole", async () => {
    const xls = readFileSync(path.join(import.meta.dirname, "fixtures/xls/pl.xls"));
    expect(sniff(xls)).toBe(XLS_MIME);
    const { reading } = await readWithRules("PL", xls);
    expect(reading.number?.value).toBe("PL-26-0217");
    expect(reading.date?.value).toBe("2026-11-12");
    expect(reading.lines?.[0]).toMatchObject({ hs: { value: "0406908800" }, packages: { value: 12 }, netKg: { value: 1.234 }, grossKg: { value: 1.5 } });
    const sheets = sheetsOf(xls, XLS_MIME);
    expect(sheets.map((x) => x.name)).toEqual(["Упаковочный лист", "Примечания"]);
    expect(sheets[0].rows.at(-1)!.cells.map((c) => c.text)).toEqual(["Итого", "12", "1.234", "1.5"]);
    expect(sheets[1].rows[0].cells[0].text).toBe(`Примечание: ${"длинный текст, ".repeat(700)}`.trimEnd());
  });

  it("a number is the cell's own, whatever the sheet's words write their decimals with: three places on a Russian or an English sheet are places, not thousands", async () => {
    for (const [title, head, goods] of [["Упаковочный лист", ["Наименование товара", "Мест", "Нетто, кг", "Брутто, кг"], "Сыр"], ["Packing list", ["Description", "Packages", "Net kg", "Gross kg"], "Cheese"]] as const) {
      const { reading } = await readWithRules("PL", workbook([[title], [], [...head], [goods, 12, 162.845, 177.125]], { widths: [28, 8, 12, 12] }));
      expect(reading.lines?.[0], title).toMatchObject({ packages: { value: 12 }, netKg: { value: 162.845 }, grossKg: { value: 177.125 } });
    }
  });

  it("an exporter's invoice made in Excel gives its number, total, weights, packages and goods (A7-05, as a workbook)", async () => {
    const book = workbook([
      ["COMMERCIAL INVOICE"], ["NO: EXP2026000000042"], ["DATE: 31.07.2026"], [],
      ["No", "ARTICLE", "PRODUCT", "QUANTITY", "UNIT PRICE", "TOTAL PRICE"],
      [undefined, "100000000001"], [1, undefined, "Water heater COMFORT 100", 10, 1000, 10000],
      [undefined, "100000000002"], [2, undefined, "Water heater SMART 200", 5, 2000, 10000],
      [undefined, undefined, undefined, undefined, "GENERAL TOTAL :", 20000], [],
      ["TOTAL NET WEIGHT, KGS :", 150.5], ["TOTAL GROSS WEIGHT, KGS :", 170], ["TOTAL PACKAGES, PCS :", 15], ["Delivery terms : FCA - ISTANBUL"],
    ], { widths: [26, 16, 28, 12, 14, 14] });
    const { reading } = await readWithRules("INV", book);
    expect([reading.number?.value, reading.total?.value, reading.netKg?.value, reading.grossKg?.value, reading.packages?.value]).toEqual(["EXP2026000000042", 20000, 150.5, 170, 15]);
    expect(reading.lines?.map((l) => [l.desc?.value, l.qty?.value, l.value?.value])).toEqual([["Water heater COMFORT 100", 10, 10000], ["Water heater SMART 200", 5, 10000]]);
  });

  it("an empty workbook is unreadable, not read as nothing", async () => {
    await expect(readWithRules("INV", workbook([[], []]))).rejects.toBeInstanceOf(Unreadable);
    // (nor does a sheet that inflates past what any sheet holds, 40 MB of nothing, take the server's memory: it is read as nothing)
    await expect(readWithRules("INV", workbook([["Invoice no.", "X-1"]], { bomb: true }))).rejects.toBeInstanceOf(Unreadable);
  });
});
