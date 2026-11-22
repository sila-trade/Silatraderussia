import { describe, expect, it } from "vitest";
import { readRows } from "../src/reader/rules";
import type { TextLine } from "../src/reader/text";

// An invoice whose narrow columns wrap each line's unit under its figures ("1,100" over "boxes", under the quantity and
// the packages) beside its description running on (B4, 8 Nov: a proforma for floor and wall tiles). "Boxes" names a
// heading too: the reader took the wrapped row for a new heading row, ended the table there, and lost every line after
// the first.

const line = (y: number, words: [string, number, number][]): TextLine =>
  ({ page: 1, y, text: words.map((w) => w[0]).join("\t"), words: words.map(([s, x0, x1]) => ({ s, x: x0, y, w: x1 - x0, h: 9 })) });
const invoice = () => readRows("invoice", [
  line(512, [["Description", 45, 87], ["HS code", 174, 204], ["Origin", 251, 273], ["Quantity", 289, 320], ["Unit price", 339, 361], ["Amount", 390, 418], ["Packages", 433, 468], ["Net kg", 486, 509], ["Gross kg", 529, 551]]),
  line(485, [["Glazed porcelain floor tiles", 45, 159], ["690721000000", 174, 239], ["India", 251, 271], ["1,100", 294, 320], ["9.50", 341, 361], ["10,450.00", 372, 418], ["1,100", 442, 468], ["25,300", 477, 509], ["25,850", 519, 551]]),
  line(474, [["600 x 600 mm, polished, 4", 45, 161], ["boxes", 294, 320], ["boxes", 442, 468]]),
  line(463, [["tiles (1.44 m2) per box", 45, 140]]),
  line(444, [["Glazed ceramic wall tiles", 45, 150], ["690722000000", 174, 239], ["India", 251, 271], ["300", 300, 320], ["7.20", 341, 361], ["2,160.00", 376, 418], ["300", 448, 468], ["5,400", 482, 509], ["5,550", 524, 551]]),
  line(433, [["300 x 600 mm, 8 tiles (1.44", 45, 160], ["boxes", 294, 320], ["boxes", 442, 468]]),
  line(421, [["m2) per box", 45, 95]]),
  line(402, [["Total CIP Big Port of Saint Petersburg", 45, 160], ["12,610.00", 372, 418], ["1,400", 442, 468], ["30,700", 477, 509], ["31,400", 519, 551]]),
]);
const plain = (l: object) => Object.fromEntries(Object.entries(l).map(([k, v]) => [k, (v as { value?: unknown })?.value]));

describe("an invoice whose units wrap under its figures", () => {
  it("reads every line, each with its whole description and its unit", () => {
    const lines = (invoice().lines ?? []).map(plain);
    expect(lines).toHaveLength(2);
    expect(lines[0]).toMatchObject({ desc: "Glazed porcelain floor tiles 600 x 600 mm, polished, 4 tiles (1.44 m2) per box", hs: "690721000000", qty: 1100, unit: "boxes", value: 10450, packages: 1100 });
    expect(lines[1]).toMatchObject({ desc: "Glazed ceramic wall tiles 300 x 600 mm, 8 tiles (1.44 m2) per box", hs: "690722000000", qty: 300, unit: "boxes", value: 2160, packages: 300 });
  });
});

// A certificate whose every column wraps on one row (manual run 2, 15 November: a GAFTA certificate of origin and a
// health certificate for biscuits and wafers): the marks' "1400" under the marks, "carton" under the description and
// "cartons" under the packages. Each wrap had its own rule, none covered the three together: the table ended under the
// first line, the certificate read one line of two, and the health certificate covered the first line's 900 cartons of
// 1,400.
const certificate = (kind: "origin" | "certificate") => readRows(kind, [
  line(571, [["Gross", 529, 551]]),
  line(567, [["Marks", 45, 68], ["Description", 203, 244], ["HS code", 418, 448], ["Packages", 474, 510]]),
  line(562, [["kg", 542, 551]]),
  line(544, [["BAYAN / KUWAIT / RFT-1104 / 1-", 45, 183], ["Sweet biscuits, butter flavour, 24 x 150 g per", 203, 394], ["190531", 418, 447], ["900", 492, 510], ["3,780", 525, 551]]),
  line(533, [["1400", 45, 66], ["carton", 203, 230], ["cartons", 477, 510]]),
  line(514, [["BAYAN / KUWAIT / RFT-1104 / 1-", 45, 183], ["Wafers, chocolate cream, 24 x 45 g per carton", 203, 403], ["190532", 418, 449], ["500", 492, 510], ["760", 533, 551]]),
  line(503, [["1400", 45, 66], ["cartons", 477, 510]]),
  line(472, [["The products described above were produced under official control, inspected before export, and found fit for", 45, 551]]),
], undefined);

describe("a certificate whose marks, description and packages wrap on one row", () => {
  it("reads both lines whole, and covers the packages of both", () => {
    // the certificate of origin's goods, each line whole
    expect((certificate("origin").lines ?? []).map(plain)).toEqual([
      { desc: "Sweet biscuits, butter flavour, 24 x 150 g per carton", hs: "190531" },
      { desc: "Wafers, chocolate cream, 24 x 45 g per carton", hs: "190532" },
    ]);
    // the health certificate's packages: both lines'
    expect(certificate("certificate").covers?.packages?.value).toBe(1400);
  });
});

// Manual run 3, 15 November: Omani certificates whose issuer's name was too long for the letterhead's line, broken after
// a whole word ("…, Plant Protection" over "Department", in the name's own type size, the issuer's mark beside it), and a
// phytosanitary certificate whose "Botanical name" column, one the reader has no field for, wraps under each line.
const sized = (y: number, words: [string, number, number, number][]): TextLine =>
  ({ page: 1, y, text: words.map((w) => w[0]).join("\t"), words: words.map(([s, x0, x1, h]) => ({ s, x: x0, y, w: x1 - x0, h })) });
const letterhead = (name: [string, string], under: string) => [
  sized(791, [[name[0], 82, 512, 12.3]]),
  sized(776, [["MA", 45, 69, 14.7], [name[1], 82, 154, 12.3]]),
  sized(765, [[under, 82, 226, 8.1]]),
  sized(754, [["Sohar, Sultanate of Oman", 82, 179, 8.1]]),
  sized(718, [["Phytosanitary certificate", 40, 219, 14.8]]),
];
describe("an issuer's name broken over the letterhead's lines after a whole word (D627)", () => {
  it("runs on in its own type size; an address or a department set smaller under it stays out", () => {
    const r = readRows("certificate", letterhead(["Ministry of Agriculture, Fisheries and Water Resources, Plant Protection", "Department"], "Plant Quarantine Office, Port of Sohar"));
    expect(r.issuingBody?.value).toBe("Ministry of Agriculture, Fisheries and Water Resources, Plant Protection Department");
    const one = readRows("certificate", [sized(791, [["Public Authority of Agriculture Affairs and Fish Resources", 83, 429, 12.3]]),
      sized(779, [["PA", 47, 66, 14.8], ["Plant Wealth Sector, Plant Quarantine Department", 83, 272, 8.1]]), sized(768, [["Al-Rabia, Kuwait", 83, 145, 8.1]])]);
    expect(one.issuingBody?.value).toBe("Public Authority of Agriculture Affairs and Fish Resources");
  });
});
describe("a column the reader names no field for, wrapping under each line (D628)", () => {
  const rows = (kind: "origin" | "certificate") => readRows(kind, [
    line(672, [["Certificate no.", 46, 94], ["Date", 174, 190], ["Invoice", 303, 328], ["Country of origin", 432, 490]]),
    line(661, [["OM-PHY-26-07741", 46, 128], ["15 Nov 2026", 174, 228], ["ABF-INV-26-0612", 303, 381], ["Oman", 432, 458]]),
    line(558, [["Marks", 45, 68], ["Description", 179, 221], ["Botanical name", 362, 418], ["Packages", 475, 510], ["Net kg", 528, 551]]),
    line(540, [["BAYAN / KUWAIT / ABF-0612", 45, 169], ["Fresh tomatoes, round, class I, 6 kg per", 179, 347], ["Solanum", 362, 400], ["2,200", 484, 510], ["13,200", 519, 551]]),
    line(529, [["/ 1-2600", 45, 81], ["carton", 179, 207], ["lycopersicum", 362, 420], ["cartons", 478, 510]]),
    line(510, [["BAYAN / KUWAIT / ABF-0612", 45, 169], ["Fresh cherry tomatoes, 10 x 250 g", 179, 326], ["Solanum", 362, 400], ["400 cartons", 458, 510], ["1,000", 525, 551]]),
    line(499, [["/ 1-2600", 45, 81], ["punnets per carton", 179, 260], ["lycopersicum", 362, 420]]),
    line(469, [["This is to certify that the plants, plant products or other regulated articles described herein have been inspected", 48, 525]]),
  ]);
  it("reads both lines whole, and the certificate covers both", () => {
    expect((rows("origin").lines ?? []).map((l) => l.desc?.value)).toEqual(["Fresh tomatoes, round, class I, 6 kg per carton", "Fresh cherry tomatoes, 10 x 250 g punnets per carton"]);
    expect(rows("certificate").covers).toMatchObject({ packages: { value: 2600 }, netKg: { value: 14200 } });
  });
});

// A type approval listing the equipment it approves, one model a row and no quantities, under an "Equipment" heading
// (manual run 4, 15 November: CITRA's certificate for two Wi-Fi models; the reader didn't take "Equipment" for the
// goods' heading, and once it did, read the second row, with no figures, as the first one's description running on).
describe("an approval's equipment table: each row's model, with no quantities", () => {
  it("reads both models it approves", () => {
    const r = readRows("certificate", [
      line(665, [["Equipment", 45, 84], ["Model", 313, 335], ["Bands", 438, 460]]),
      line(647, [["Wi-Fi 6 dual-band router", 45, 150], ["NL-AX3000", 313, 363], ["2.4 / 5 GHz", 438, 487]]),
      line(627, [["Wi-Fi 6 ceiling access point", 45, 163], ["NL-AP650", 313, 357], ["2.4 / 5 GHz", 438, 487]]),
      line(597, [["The Authority certifies that the radio equipment models listed above conform to the technical requirements in force", 48, 538]]),
    ]);
    expect(r.covers?.models?.value).toBe("NL-AX3000, NL-AP650");
  });
});
