import path from "node:path";
import os from "node:os";
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { describe, expect, it } from "vitest";
import { PDFDocument, StandardFonts } from "pdf-lib";
import { checked, drawSize, engineText, fitImage, MAX_SIDE, merged, ownWords, tsvWords, type Seen } from "../src/reader/engine";
import { readRows } from "../src/reader/rules";
import { linesOf, readingOrder, type Word } from "../src/reader/text";

// Sila's own OCR (reader/engine.ts): a page read by Tesseract's Russian model and its English one, each word taken from
// the reading that fits it, checked against the PDF's own text where it has some. The merging is tested here on the
// models' answers as Tesseract gives them; the engine itself where Tesseract is installed.

/** a word as a model reads it: its text, where it stands (left, top, width; 30 pixels high), how sure */
const seen = (s: string, x: number, y: number, w: number, c = 0.95): Seen => ({ s, x0: x, y0: y, x1: x + w, y1: y + 30, c });

describe("Tesseract's answer", () => {
  it("is its words with their boxes, how sure it is of each from 0 to 1", () => {
    const tsv = ["level\tpage_num\tblock_num\tpar_num\tline_num\tword_num\tleft\ttop\twidth\theight\tconf\ttext",
      "4\t1\t1\t1\t1\t0\t10\t20\t300\t30\t-1\t", "5\t1\t1\t1\t1\t1\t10\t20\t120\t30\t96.5\tNTS-INV-26-0217", "5\t1\t1\t1\t1\t2\t200\t20\t80\t30\t91.2\tПолучатель",
      "5\t1\t1\t1\t1\t3\t300\t20\t5\t30\t0\t "].join("\n");
    expect(tsvWords(tsv)).toEqual([{ s: "NTS-INV-26-0217", x0: 10, y0: 20, x1: 130, y1: 50, c: 0.965 }, { s: "Получатель", x0: 200, y0: 20, x1: 280, y1: 50, c: 0.912 }]);
  });
});

describe("a scan read by both models", () => {
  it("takes each word from the model of its script, sure where both read it alike", () => {
    // the Russian model reads a Latin name as noise; the English one reads a Russian word as Latin letters
    const ru = [seen("Получатель", 1140, 857, 160, 0.91), seen("ЖОИ", 263, 913, 48, 0.2), seen("30", 2245, 975, 46, 0.91), seen("Итого", 2028, 962, 90, 0.88)];
    const en = [seen("Monyuatenb", 1140, 857, 160, 0.3), seen("NOUR", 263, 913, 48, 0.92), seen("30", 2245, 975, 46, 0.97), seen("Mroro", 2028, 962, 90, 0.6)];
    const got = merged(ru, en);
    expect(got.map((w) => w.s).sort()).toEqual(["30", "NOUR", "Получатель", "Итого"].sort());
    expect(got.find((w) => w.s === "30")?.c).toBe(1);
    // (a Russian word only one model reads: never sure, marked for the sender)
    expect(got.find((w) => w.s === "Получатель")?.c).toBe(0.85);
    expect(got.find((w) => w.s === "Итого")?.c).toBe(0.85);
  });

  it("a word both scripts print alike is in its line's script; a code with figures is Latin; the number sign is the Russian model's", () => {
    // "ООО" on a Russian line, "INVOICE" on an English one: the Russian model reads both in Cyrillic, the English in Latin
    const ru = [seen("Получатель", 100, 100, 160, 0.9), seen("ООО", 300, 100, 60, 0.9), seen("СОММЕRСIАL", 100, 200, 160, 0.6), seen("ІNVОІСЕ", 300, 200, 110, 0.6),
      seen("№", 100, 300, 20, 0.9), seen("NТS-26-0217", 140, 300, 160, 0.5)];
    const en = [seen("Monyuatenb", 100, 100, 160, 0.3), seen("OOO", 300, 100, 60, 0.9), seen("COMMERCIAL", 100, 200, 160, 0.95), seen("INVOICE", 300, 200, 110, 0.95),
      seen("Ne", 100, 300, 20, 0.9), seen("NTS-26-0217", 140, 300, 160, 0.95)];
    const got = merged(ru, en).map((w) => [w.s, w.c]);
    expect(got).toEqual([["Получатель", 0.85], ["ООО", 1], ["COMMERCIAL", 1], ["INVOICE", 1], ["№", 1], ["NTS-26-0217", 1]]);
  });
});

describe("a PDF's own text, checked by both models", () => {
  it("keeps the PDF's words, sure where a model reads them alike", () => {
    const own = [seen("NTS-INV-26-0217", 100, 100, 200, 1), seen("Nour", 400, 100, 60, 1)];
    const got = checked([], [seen("NTS-INV-26-0217", 101, 100, 199)], own);
    expect(got.map((w) => [w.s, w.c])).toEqual([["NTS-INV-26-0217", 1], ["Nour", 1]]);
  });

  it("a Russian word is as the PDF stores it; Arabic, which no model here reads, is as stored and marked", () => {
    const own = [seen("شرط", 500, 100, 50, 1), seen("Получатель", 300, 100, 90, 1)];
    const got = checked([seen("Получатель", 300, 100, 90, 0.9)], [], own);
    expect(got.map((w) => [w.s, w.c])).toEqual([["Получатель", 1], ["شرط", 0.7]]);
  });

  it("figures stored in another order than they print are as the page shows them, marked; ones no model confirms are marked", () => {
    // (a word processor keeps the figures among Arabic words other than it prints them: "2018" kept as "8102")
    const own = [seen("8102", 100, 100, 60, 1), seen("126,000.00", 300, 100, 120, 1), seen("4158", 500, 100, 60, 1)];
    const got = checked([], [seen("2018", 100, 100, 60), seen("126,600.00", 300, 100, 120)], own);
    expect(got.map((w) => [w.s, w.c])).toEqual([["2018", 0.8], ["126,000.00", 0.8], ["4158", 1]]);
  });

  it("figures read as one word with their neighbours are confirmed by it", () => {
    const own = [seen("1-3000", 100, 100, 70, 1), seen("/", 175, 100, 8, 1), seen("0217", 190, 100, 50, 1)];
    const got = checked([], [seen("1-3000/0217", 100, 100, 140)], own);
    expect(got.every((w) => w.c === 1)).toBe(true);
  });

  it("splits a run of the PDF's text into its words, an Arabic run's first word on its right", () => {
    const raw: Word[] = [{ s: "IBAN SA80 1000", x: 100, y: 700, w: 140, h: 10 }, { s: "شرط التسليم", x: 300, y: 700, w: 110, h: 10 }];
    const ws = ownWords(raw, 842, 1).sort((a, b) => a.x0 - b.x0);
    expect(ws.map((w) => w.s)).toEqual(["IBAN", "SA80", "1000", "التسليم", "شرط"]);
    expect(ws.find((w) => w.s === "شرط")!.x0).toBeGreaterThan(ws.find((w) => w.s === "التسليم")!.x0);
  });
});

describe("a page that reads right to left", () => {
  const line = (pieces: [string, number, number][]) => ({ page: 1, y: 0, text: "", words: pieces.map(([s, x, w]) => ({ s, x, y: 0, w, h: 10 })) });
  it("a row of figures and codes stands under its Arabic headings, cell by cell; a code in groups reads as written", () => {
    // number | date | Incoterm, from the right: "NTS-…" stands at the right, under "رقم الفاتورة"
    expect(readingOrder(line([["DAP", 100, 20], ["30/10/2026", 250, 50], ["NTS-INV-26-0217", 400, 80]]), 600, true).text).toBe("NTS-INV-26-0217\t30/10/2026\tDAP");
    expect(readingOrder(line([["4158", 100, 20], ["7022", 122, 20], ["0016", 144, 20]]), 600, true).text).toBe("4158 7022 0016");
  });
  it("a bracket round Arabic words as it prints, not mirrored", () => {
    // (a browser's PDF keeps the brackets round Arabic as they are drawn, each the other way round)
    expect(readingOrder(line([["سعودي(", 100, 30], [")ريال", 135, 25]]), 600, true).text).toBe("(ريال سعودي)");
  });
});

describe("Arabic as trade documents label it", () => {
  /** words on a page from the top: [y from the top, x, text] (each 10 points high), as Sila's own OCR gives them */
  const page = (boxes: [number, number, string][]) => linesOf(1, boxes.map(([top, x, s]) => ({ s, x, y: 842 - top - 10, w: s.length * 5, h: 10, c: 1, word: true })));
  it("the currency named in words, the Incoterm with its place in Arabic, and a total row", () => {
    const r = readRows("invoice", page([
      [40, 40, "رقم الفاتورة"], [40, 200, "العملة"], [40, 300, "شرط التسليم"],
      [55, 40, "NTS-INV-26-0217"], [55, 200, "ريال سعودي"], [55, 300, "DAP Verkhny Lars road crossing"],
      [100, 40, "الوصف"], [100, 200, "الكمية"], [100, 300, "المبلغ"],
      [120, 40, "تمر سكري"], [120, 200, "9,000"], [120, 300, "126,000.00"],
      [140, 40, "الإجمالي"], [140, 300, "126,000.00"],
    ]));
    expect(r).toMatchObject({ number: { value: "NTS-INV-26-0217" }, currency: { value: "SAR" }, incoterm: { value: "DAP Verkhny Lars road crossing" }, total: { value: 126000, confidence: 1 } });
  });
  it("an Incoterms rule read without the place it names is for the sender to complete", () => {
    const r = readRows("invoice", page([[40, 40, "Incoterms"], [55, 40, "CFR"]]));
    expect(r.incoterm?.value).toBe("CFR");
    expect(r.incoterm!.confidence).toBeLessThan(0.9);
  });
  it("a permit's number under its plain label, a consignment note's under its own", () => {
    expect(readRows("certificate", page([[40, 40, "الرقم"], [55, 40, "RSN-IP-26-20417"]])).number?.value).toBe("RSN-IP-26-20417");
    expect(readRows("transport", page([[40, 40, "رقم السند"], [55, 40, "QTC-CMR-26-01934"]])).number?.value).toBe("QTC-CMR-26-01934");
  });
  it("an invoice's total row going on to the packages and weights: the amount, not the last weight", () => {
    const r = readRows("invoice", page([
      [100, 40, "الوصف"], [100, 200, "المبلغ"], [100, 300, "الطرود"], [100, 360, "الصافي كغ"],
      [120, 40, "كراسي"], [120, 200, "174,000.00"], [120, 300, "600"], [120, 360, "7,200"],
      [140, 40, "الإجمالي"], [140, 200, "174,000.00"], [140, 300, "600"], [140, 360, "7,200"],
    ]));
    expect(r.total?.value).toBe(174000);
  });
});

// the engine itself, where Tesseract and its Russian and English models are installed (Sila's image, CI's runners)
const here = (() => { try { return /\brus\b/.test(execFileSync("tesseract", ["--list-langs"], { encoding: "utf8" })) && /pdftoppm/.test(execFileSync("sh", ["-c", "command -v pdftoppm"], { encoding: "utf8" })); } catch { return false; } })();
describe.skipIf(!here)("the engine on a page", () => {
  it("reads a PDF's figures and Latin words off the page, as the PDF stores them", async () => {
    const d = await PDFDocument.create(), f = await d.embedFont(StandardFonts.Helvetica), p = d.addPage([595, 842]);
    p.drawText("Invoice No.: NTS-INV-26-0217", { x: 60, y: 760, size: 14, font: f });
    p.drawText("Total: 192,000.00", { x: 60, y: 730, size: 14, font: f });
    const bytes = Buffer.from(await d.save());
    const t = await engineText(bytes, [1]);
    expect(t?.text).toMatch(/NTS-INV-26-0217/);
    expect(t?.text).toMatch(/192,000\.00/);
  }, 60_000);

  // a photo of a page (a phone's, or a scanner's saved as an image): read as it is, a small one enlarged for the small
  // print, a very large one brought down to A4 at 300 dpi first (the gap audit of 7 November: no test read a photo)
  const photo = async (dpi: number) => {
    const d = await PDFDocument.create(), f = await d.embedFont(StandardFonts.Helvetica), p = d.addPage([595, 842]);
    p.drawText("Invoice No.: NTS-INV-26-0217", { x: 60, y: 760, size: 14, font: f });
    p.drawText("Total: 192,000.00", { x: 60, y: 730, size: 14, font: f });
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sila-photo-"));
    fs.writeFileSync(path.join(dir, "p.pdf"), await d.save());
    execFileSync("pdftoppm", ["-png", "-r", String(dpi), "-singlefile", path.join(dir, "p.pdf"), path.join(dir, "p")]);
    const png = fs.readFileSync(path.join(dir, "p.png"));
    fs.rmSync(dir, { recursive: true, force: true });
    return png;
  };
  it("reads a photo of a page: a small one, as a phone sends it", async () => {
    const t = await engineText(await photo(110));
    expect(t?.text).toMatch(/NTS-INV-26-0217/);
    expect(t?.text).toMatch(/192,000\.00/);
  }, 90_000);
  it("reads a very large photo, brought down to A4 at 300 dpi first", async () => {
    const big = await photo(600);
    expect(big.readUInt32BE(16)).toBeGreaterThan(MAX_SIDE);
    const t = await engineText(big);
    expect(t?.text).toMatch(/NTS-INV-26-0217/);
  }, 90_000);
  // a Russian page: its Cyrillic, the letters both scripts print alike as its line has them, the number sign, a code
  // and the figures, and an English line beside them, each as printed
  it("reads a Russian page with an English line as printed", async () => {
    const { default: sharp } = await import("sharp");
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1654" height="560"><rect width="100%" height="100%" fill="#fff"/>
      <g font-family="DejaVu Sans, Liberation Sans, sans-serif" font-size="44" fill="#000">
      <text x="80" y="120">Получатель: ООО «Горизонт Трейд»</text><text x="80" y="220">Счет-фактура № NTS-INV-26-0217</text>
      <text x="80" y="320">Итого: 192 000,00 USD</text><text x="80" y="420">COMMERCIAL INVOICE TOTAL</text></g></svg>`;
    const t = await engineText(await sharp(Buffer.from(svg)).png().toBuffer());
    expect(t?.text).toMatch(/Получатель: ООО «Горизонт Трейд»/);
    expect(t?.text).toMatch(/№ NTS-INV-26-0217/);
    expect(t?.text).toMatch(/192 000,00 USD/);
    expect(t?.text).toMatch(/COMMERCIAL INVOICE TOTAL/);
  }, 90_000);
});

describe("the size a page is read at", () => {
  // a page larger than A4 at 300 dpi is drawn down to A4's size: one of 1,654 points took Tesseract 814 MB at 300 dpi,
  // more than Test's whole server (6 November)
  it("an A4 page at 300 dpi; a larger page, and a page whose size isn't known, never larger than A4 at 300 dpi", () => {
    expect(drawSize({ w: 595, h: 842 })).toEqual(["-r", "300"]);
    expect(drawSize({ w: 612, h: 792 })).toEqual(["-r", "300"]);
    expect(drawSize({ w: 1654, h: 2339 })).toEqual(["-scale-to", String(MAX_SIDE)]);
    expect(drawSize({ w: 2339, h: 1654 })).toEqual(["-scale-to", String(MAX_SIDE)]);
    expect(drawSize()).toEqual(["-r", "300"]);
  });

  it("a photo: a small one enlarged for the small print, a large one brought down to A4's size at 300 dpi", () => {
    expect(fitImage(1200, 1600)).toEqual({ width: 2400 });
    expect(fitImage(2480, 3508)).toBeUndefined();
    expect(fitImage(6000, 8000)).toEqual({ height: MAX_SIDE });
    expect(fitImage(8000, 6000)).toEqual({ width: MAX_SIDE });
  });
});
