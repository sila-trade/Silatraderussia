import { describe, expect, it } from "vitest";
import { prefill } from "../src/reader/fields";
import { readRows } from "../src/reader/rules";
import type { TextLine } from "../src/reader/text";

// A packing list's goods table set tight, as many are printed: narrow columns of figures a few points apart, a heading
// over two lines ("Gross" over "kg"), a batch and dates that wrap onto the line under them. Each figure is its own
// column's, and the wrapped cells run on.

const line = (y: number, h: number, words: [string, number, number][]): TextLine =>
  ({ page: 1, y, text: words.map((w) => w[0]).join(" "), words: words.map(([s, x0, x1]) => ({ s, x: x0, y, w: x1 - x0, h })) });

const PACKING: TextLine[] = [
  line(710.1, 7.5, [["Packing list no.", 46, 97], ["Date", 174, 190], ["Invoice", 303, 329]]),
  line(699.0, 9.1, [["FWZ-PL-26-0412", 46, 122], ["2026-10-08", 174, 228], ["FWZ-INV-26-0412", 303, 384]]),
  line(609.0, 7.5, [["Gross", 346, 368]]),
  line(604.5, 7.5, [["Description", 45, 87], ["Packages", 256, 292], ["Net kg", 303, 328], ["Batch", 378, 400], ["Produced", 450, 485], ["Best before", 507, 550]]),
  line(600.1, 7.5, [["kg", 360, 369]]),
  line(581.7, 9.1, [["Frozen bovine carcasses (half carcasses), halal", 45, 245], ["16", 280, 292], ["1,920", 302, 328], ["2,010", 343, 369], ["FWZ-SL-", 378, 417], ["2026-10-", 450, 491], ["2027-10-", 507, 547]]),
  line(570.6, 9.1, [["slaughtered", 45, 95], ["2610-07", 378, 414], ["02", 450, 462], ["01", 507, 517]]),
  line(551.4, 9.1, [["Total", 45, 66], ["16", 280, 292], ["1,920", 302, 328], ["2,010", 343, 369]]),
];

describe("a consignment note listing several goods", () => {
  // two goods rows, each with its packages and gross weight, no total printed under them: the note's packages and
  // weight are their sum, read for the sender to confirm
  const CMR: TextLine[] = [
    line(710.1, 7.5, [["CMR no.", 46, 80], ["Date", 174, 190]]),
    line(699.0, 9.1, [["BRK-CMR-26-1407", 46, 130], ["2026-10-10", 174, 228]]),
    line(604.5, 7.5, [["Marks", 45, 70], ["Goods", 160, 185], ["Packages", 380, 416], ["Gross kg", 460, 495]]),
    line(581.7, 9.1, [["WAFRAH / RUSSIA", 45, 130], ["Dates, Khalas, pitted, 1 kg boxes", 160, 300], ["900", 400, 416], ["11,700", 470, 495]]),
    line(566.2, 9.1, [["WAFRAH / RUSSIA", 45, 130], ["Omani halwa with saffron, 500 g tubs", 160, 310], ["250", 400, 416], ["3,350", 474, 495]]),
  ];
  it("states their sum, not the first row's", () => {
    const r = readRows("transport", CMR);
    expect([r.packages?.value, r.grossKg?.value]).toEqual([1150, 15050]);
    expect(r.packages!.confidence).toBeLessThan(0.9);
  });
  it("with a line of prose under the rows that reads as two cells", () => {
    const r = readRows("transport", [...CMR,
      line(536.9, 9.1, [["Sender: Al Batinah Date Factory LLC, Barka.", 48, 230], ["Consignee: Wafrah Fine Foods Co. W.L.L., Russia. Goods taken over in", 236, 537]]),
      line(523.6, 9.1, [["apparent good order for carriage under the CMR Convention to Pogranichny road crossing, Russia. Invoice ABDF/26/1407.", 48, 531]])]);
    expect([r.packages?.value, r.grossKg?.value]).toEqual([1150, 15050]);
  });
  it("a wrapped description's line is no goods row of its own", () => {
    const r = readRows("transport", [CMR[0], CMR[1], CMR[2], CMR[3],
      line(572.6, 9.1, [["in cartons of 12", 160, 240]]),
      line(563.5, 9.1, [["WAFRAH / RUSSIA", 45, 130], ["Omani halwa with saffron, 500 g tubs", 160, 310], ["250", 400, 416], ["3,350", 474, 495]])]);
    expect([r.packages?.value, r.grossKg?.value]).toEqual([1150, 15050]);
  });
});

describe("a tight goods table", () => {
  it("reads each figure under its own heading, and the batch and dates the cells wrap", () => {
    const r = readRows("packing", PACKING);
    expect(r.number?.value).toBe("FWZ-PL-26-0412");
    const l = r.lines![0];
    expect(l.desc?.value).toBe("Frozen bovine carcasses (half carcasses), halal slaughtered");
    expect([l.packages?.value, l.netKg?.value, l.grossKg?.value]).toEqual([16, 1920, 2010]);
    expect([l.batch?.value, l.produced?.value, l.expires?.value]).toEqual(["FWZ-SL-2610-07", "2026-10-02", "2027-10-01"]);
    expect([r.packages?.value, r.netKg?.value, r.grossKg?.value]).toEqual([16, 1920, 2010]);
    // onto the form as the sender's own fields: the line's dates as the date fields take them
    expect(prefill(r, 0.8).entered.lines![0]).toMatchObject({ packages: 16, netKg: 1920, grossKg: 2010, batch: "FWZ-SL-2610-07", produced: "2026-10-02", expires: "2027-10-01" });
  });

  it("reads a Russian company paper: its number and dates under plain headings, its issuer from the letterhead", () => {
    const head = (lines: TextLine[]) => [...lines,
      line(708.6, 7.5, [["Number", 46, 73], ["Issued", 174, 197], ["Valid until", 303, 336], ["Company", 432, 465]]),
      line(697.6, 9.1, [["006006", 46, 81], ["2026-05-11", 174, 225], ["2027-05-11", 303, 353], ["006", 432, 449]])];
    const licence = readRows("paper", head([line(786.9, 12, [["RU Federal Customs Service", 44, 294]]), line(775.1, 9, [["Russian Federation", 83, 141]])]));
    expect([licence.number?.value, licence.date?.value, licence.validUntil?.value, licence.issuingBody?.value]).toEqual(["006006", "2026-05-11", "2027-05-11", "Federal Customs Service"]);
    // the chamber's name broken over two lines of the letterhead runs on
    const chamber = readRows("paper", head([line(790.6, 12, [["Chamber of Commerce and Industry of the", 83, 292]]), line(775.8, 12, [["Russian Federation", 83, 133]])]));
    expect(chamber.issuingBody?.value).toBe("Chamber of Commerce and Industry of the Russian Federation");
  });

  it("reads a chamber's certificate of origin: the chamber at the head, not the line saying what it's issued under", () => {
    const coo = [line(790.6, 12, [["IHK Schwarzwald-Baar-Heuberg", 83, 250]]),
      line(779.5, 8, [["CO", 46, 60], ["Issued under the international convention on customs formalities", 83, 330]]), line(768.4, 8, [["Germany", 83, 120]]),
      line(710.1, 7.5, [["Certificate no.", 46, 90], ["Date of issue", 174, 220]]), line(699.0, 9.1, [["IHK-SBH-26-0418823", 46, 140], ["2026-10-10", 174, 228]])];
    expect(readRows("certificate", coo).issuingBody?.value).toBe("IHK Schwarzwald-Baar-Heuberg");
  });

  it("reads an air waybill's number under a bare AWB heading, and by its check digit where nothing names it", () => {
    const awb = [line(699.8, 7, [["AWB", 46, 60], ["Flight", 174, 190], ["Airport of departure", 303, 360]]),
      line(688.7, 9, [["020-61742284", 46, 110], ["LH 8446 / 2026-10-11", 174, 260], ["Frankfurt (FRA)", 303, 370]])];
    expect(readRows("transport", awb).number?.value).toBe("020-61742284");
    const loose = [line(699.8, 9, [["Air waybill 020-6174 2284, issued by the carrier's agent", 46, 330]])];
    expect(readRows("transport", loose).number?.value).toBe("020-61742284");
    // a number that fails the check digit isn't taken by its shape alone
    expect(readRows("transport", [line(699.8, 9, [["Reference 020-61742280", 46, 200]])]).number).toBeUndefined();
  });

  it("reads a freight invoice's total from its charges table's Total row", () => {
    const fi = [line(710.1, 7.5, [["Invoice no.", 46, 90], ["Date", 174, 190], ["Currency", 432, 470]]), line(699.0, 9.1, [["TAC-FI-26-0911", 46, 130], ["2026-10-10", 174, 228], ["EUR", 432, 450]]),
      line(640, 7.5, [["Charge", 46, 80], ["Amount (EUR)", 480, 540]]), line(628, 9.1, [["Air freight FRA–SVO, 478 kg chargeable", 46, 250], ["1,243.00", 500, 540]]),
      line(616, 9.1, [["Fuel and security surcharge", 46, 200], ["167.30", 510, 540]]), line(604, 9.1, [["Total", 46, 70], ["1,495.30", 500, 540]])];
    expect(readRows("charges", fi).total?.value).toBe(1495.3);
  });

  it("keeps a document number that only starts with the letters of \"No\" or \"Nr\"", () => {
    const cmr = [line(710.1, 7.5, [["CMR no.", 46, 75], ["Date", 174, 190]]), line(699.0, 9.1, [["NRT-CMR-26-55120", 46, 135], ["2026-10-09", 174, 228]])];
    expect(readRows("transport", cmr).number?.value).toBe("NRT-CMR-26-55120");
    const inv = [line(710.1, 7.5, [["Invoice no.", 46, 90]]), line(699.0, 9.1, [["No. 4471", 46, 90]])];
    expect(readRows("invoice", inv).number?.value).toBe("4471");
  });
});
