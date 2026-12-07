import path from "node:path";
import os from "node:os";
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { describe, expect, it } from "vitest";
import { PDFDocument, StandardFonts } from "pdf-lib";
import { checked, drawSize, engineLimits, engineText, eraseRules, inBackground, inTurn, fitImage, leanOf, MAX_SIDE, merged, mixedCode, nearTwins, ownWords, specksOf, tsvWords, unboxed, unevenLight, type Seen } from "../src/reader/engine";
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

describe("a Russian scan's codes, short words and tables", () => {
  it("a code mixing the scripts takes the letters only Cyrillic has from the Russian model, marked", () => {
    expect(mixedCode("С-СN.АБ10.В.01100/26", "C-CN.AB10.B.01100/26")).toBe("C-CN.АБ10.B.01100/26");
    // ("Д" the English model reads as "O", "N" the Russian one as "М", a zero as "О"; "ИМ" one Cyrillic run)
    expect(mixedCode("Д-СМ.РАО1.В.12877/26", "O-CN.PA01.B.12877/26")).toBe("Д-CN.PA01.B.12877/26");
    expect(mixedCode("99/ИМ-2026", "99/MM-2026")).toBe("99/ИМ-2026");
    // (the same, or a difference neither reads a letter in: not one)
    expect(mixedCode("NTS-26-0217", "NTS-26-0217")).toBeUndefined();
    expect(mixedCode("С-СN.АБ10", "C-CN.AB1/")).toBeUndefined();
    const got = merged([seen("№", 100, 100, 20, 0.9), seen("С-СN.АБ10.В.01100/26", 140, 100, 300, 0.7)], [seen("Ne", 100, 100, 20, 0.9), seen("C-CN.AB10.B.01100/26", 140, 100, 300, 0.9)]);
    expect(got.map((w) => [w.s, w.c])).toEqual([["№", 1], ["C-CN.АБ10.B.01100/26", 0.7]]);
  });

  it("a code all of whose letters Cyrillic prints alike is as its line is, sure on a Latin line and marked on a Russian one", () => {
    const ru = [seen("Разрешение", 100, 100, 160, 0.9), seen("86-4903/РС-26", 300, 100, 160, 0.8), seen("Permit", 100, 200, 100, 0.5), seen("86-4903/РС-26", 300, 200, 160, 0.8)];
    const en = [seen("Pa3pewenne", 100, 100, 160, 0.4), seen("86-4903/PC-26", 300, 100, 160, 0.95), seen("Permit", 100, 200, 100, 0.95), seen("86-4903/PC-26", 300, 200, 160, 0.95)];
    expect(merged(ru, en).map((w) => [w.s, w.c])).toEqual([["Разрешение", 0.85], ["86-4903/РС-26", 0.8], ["Permit", 1], ["86-4903/PC-26", 1]]);
  });

  it("a short Russian word the English model reads in Latin is the Russian model's between Russian words", () => {
    const ru = [seen("Срок", 100, 100, 60, 0.9), seen("действия", 170, 100, 110, 0.9), seen("по:", 290, 100, 30, 0.6), seen("01.10.2029", 330, 100, 120, 0.9)];
    const en = [seen("Cpok", 100, 100, 60, 0.3), seen("gencTBua", 170, 100, 110, 0.3), seen("no:", 290, 100, 30, 0.9), seen("01.10.2029", 330, 100, 120, 0.95)];
    expect(merged(ru, en).map((w) => w.s)).toEqual(["Срок", "действия", "по:", "01.10.2029"]);
  });

  it("a Russian word read in its near twins, or a word both print alike, is in the script of its phrase", () => {
    expect(nearTwins("Хоргос,", "Xoproc,")).toBe(true);
    expect(nearTwins("Китай", "Kntan")).toBe(false);
    // "Хоргос, Китай" in one cell; "ООО «Балтика»" in one, "Hoppa Lojistik" in the next on the same line
    const ru = [seen("Хоргос,", 100, 100, 90, 0.7), seen("Китай", 200, 100, 70, 0.9), seen("ООО", 100, 200, 50, 0.9), seen("«Балтика»", 160, 200, 110, 0.9), seen("Норра", 600, 200, 70, 0.9), seen("Lоjistik", 680, 200, 90, 0.4)];
    const en = [seen("Xoproc,", 100, 100, 90, 0.9), seen("Kntan", 200, 100, 70, 0.3), seen("OOO", 100, 200, 50, 0.9), seen("«Bantuka»", 160, 200, 110, 0.3), seen("Hoppa", 600, 200, 70, 0.9), seen("Lojistik", 680, 200, 90, 0.95)];
    expect(merged(ru, en).map((w) => w.s)).toEqual(["Хоргос,", "Китай", "ООО", "«Балтика»", "Hoppa", "Lojistik"]);
  });

  it("a code the two read differently, Latin and Cyrillic, is the English model's where it is half sure, marked", () => {
    const got = merged([seen("ТЯ-СМВ-26-1400", 100, 100, 200, 0.9)], [seen("TLT-CMR-26-1400", 100, 100, 200, 0.6)]);
    expect(got.map((w) => [w.s, w.c])).toEqual([["TLT-CMR-26-1400", 0.6]]);
  });

  it("a table's rules read into words are no part of them", () => {
    const w = (s: string) => seen(s, 0, 0, s.length * 10);
    expect(unboxed(w("775|шт")).map((x) => [x.s, x.x0, x.x1])).toEqual([["775", 0, 30], ["шт", 40, 60]]);
    expect(unboxed(w("|8413702100|")).map((x) => x.s)).toEqual(["8413702100"]);
    expect(["412,00]", "300,00)", "(Incoterms", "USD|", "|"].flatMap((s) => unboxed(w(s)).map((x) => x.s))).toEqual(["412,00", "300,00", "(Incoterms", "USD"]);
  });
});

describe("a scan's or a photo's page made ready to read", () => {
  /** a grey page of w × h pixels drawn by `ink` (x, y → 0 to 255), written as a PNG */
  const page = async (w: number, h: number, ink: (x: number, y: number) => number) => {
    const { default: sharp } = await import("sharp");
    const buf = Buffer.alloc(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) buf[y * w + x] = ink(x, y);
    const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "sila-page-")), "p.png");
    await sharp(buf, { raw: { width: w, height: h, channels: 1 } }).png().toFile(file);
    return file;
  };
  const block = (x: number, y: number, x0: number, y0: number, x1: number, y1: number) => x >= x0 && x < x1 && y >= y0 && y < y1;

  it("counts a scan's specks, not its letters", async () => {
    // (a letter-sized mark, and one dot in every 400 pixels)
    const speckled = await page(400, 400, (x, y) => (block(x, y, 50, 50, 70, 80) ? 20 : (x * 7 + y * 13) % 400 === 0 ? 40 : 250));
    const clean = await page(400, 400, (x, y) => (block(x, y, 50, 50, 70, 80) ? 20 : 250));
    expect(await specksOf(speckled)).toBeGreaterThan(300);
    expect(await specksOf(clean)).toBe(0);
  });

  it("tells a photo's light falling off across the page from a scan's even paper", async () => {
    expect(await unevenLight(await page(600, 800, (x) => 250 - Math.round((x / 600) * 90)))).toBeGreaterThan(25);
    expect(await unevenLight(await page(600, 800, () => 245))).toBe(0);
  });

  it("measures how far a photographed page's columns lean once its lines are level", async () => {
    const { default: sharp } = await import("sharp");
    // a page of ruled boxes and text, its columns leaning 0.025 to the right down the page, as a photo from the side
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1240" height="1600"><rect width="100%" height="100%" fill="#fff"/>
      <g stroke="#000" stroke-width="3">${[100, 500, 900, 1140].map((x) => `<line x1="${x}" y1="100" x2="${x}" y2="1500"/>`).join("")}${[100, 500, 900, 1300, 1500].map((y) => `<line x1="100" y1="${y}" x2="1140" y2="${y}"/>`).join("")}</g>
      <g font-family="DejaVu Sans" font-size="30">${Array.from({ length: 12 }, (_, i) => `<text x="120" y="${160 + i * 100}">Строка ${i + 1} / Line ${i + 1}</text>`).join("")}</g></svg>`;
    const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "sila-lean-")), "p.png");
    await sharp(Buffer.from(svg)).affine([[1, 0.025], [0, 1]], { background: "#ffffff" }).png().toFile(file);
    expect(Math.abs((await leanOf(file)) - 0.025)).toBeLessThan(0.004);
    await sharp(Buffer.from(svg)).png().toFile(file);
    expect(Math.abs(await leanOf(file))).toBeLessThan(0.004);
  });

  it("takes out a table's rules and leaves its letters", async () => {
    const { default: sharp } = await import("sharp");
    // an A4 page's width at 150 dpi: a rule across it, one down it, and a capital letter's stroke (12 pt) between them
    const W = 1240, file = await page(W, 900, (x, y) => (block(x, y, 20, 600, 1220, 603) || block(x, y, 600, 20, 603, 880) || block(x, y, 100, 100, 106, 125) ? 30 : 245));
    expect(await eraseRules(file)).toBeGreaterThan(0);
    const { data } = await sharp(file).greyscale().raw().toBuffer({ resolveWithObject: true });
    expect([data[601 * W + 200], data[200 * W + 601], data[110 * W + 103]]).toEqual([255, 255, 30]);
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

  // a page as a scanner's feeder or a phone turns it: the same lines, a quarter or a half round, and two pages in one TIFF
  const pageSvg = (lines: string[]) => `<svg xmlns="http://www.w3.org/2000/svg" width="1654" height="900"><rect width="100%" height="100%" fill="#fff"/>
    <g font-family="DejaVu Sans, Liberation Sans, sans-serif" font-size="40" fill="#000">${lines.map((l, i) => `<text x="80" y="${120 + i * 90}">${l}</text>`).join("")}</g></svg>`;
  const LINES = ["Инвойс № NIN-INV-26-0361 от 13.10.2026", "Покупатель: ООО «Балтика Фудс Трейдинг»", "Условия поставки: CIF Saint Petersburg", "Итого к оплате: 319 300,00 USD", "Банк получателя: Bank of China, Ningbo Branch"];

  it("reads a page fed in sideways or upside down, turned upright first", async () => {
    const { default: sharp } = await import("sharp");
    const page = await sharp(Buffer.from(pageSvg(LINES))).png().toBuffer();
    for (const turn of [90, 180]) {
      const t = await engineText(await sharp(page).rotate(turn).png().toBuffer());
      expect(t?.text, `turned ${turn}`).toMatch(/NIN-INV-26-0361/);
      expect(t?.text, `turned ${turn}`).toMatch(/319 300,00 USD/);
    }
  }, 180_000);

  // (the TIFF made by ImageMagick, where it is installed)
  const magick = (() => { try { execFileSync("convert", ["-version"], { stdio: "ignore" }); return true; } catch { return false; } })();
  it.skipIf(!magick)("reads every page of a TIFF a scanner's feeder saved several in, each by its number", async () => {
    const { default: sharp } = await import("sharp");
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sila-tiff-"));
    fs.writeFileSync(path.join(dir, "a.png"), await sharp(Buffer.from(pageSvg(["Сопроводительное письмо", "Направляем инвойс для таможенного оформления."]))).png().toBuffer());
    fs.writeFileSync(path.join(dir, "b.png"), await sharp(Buffer.from(pageSvg(LINES))).png().toBuffer());
    execFileSync("convert", [path.join(dir, "a.png"), path.join(dir, "b.png"), "-compress", "LZW", path.join(dir, "pages.tif")]);
    const t = await engineText(fs.readFileSync(path.join(dir, "pages.tif")));
    expect(t?.pages).toBe(2);
    expect(t?.lines.find((l) => /Сопроводительное/.test(l.text))?.page).toBe(1);
    expect(t?.lines.find((l) => /NIN-INV-26-0361/.test(l.text))?.page).toBe(2);
  }, 180_000);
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

describe("the engine's turns", () => {
  it("reads as many files at once as it is set to, a sender's before the ones nobody waits on", async () => {
    // (a sender's Autofill waited behind every stated document's background read on a small server, QA RD-10)
    const started: string[] = [], finish: Record<string, () => void> = {};
    const read = (name: string) => () => new Promise<void>((done) => { started.push(name); finish[name] = done; });
    const settle = () => new Promise((r) => setImmediate(r));
    engineLimits({ atOnce: 1 });
    const all = [inBackground(() => inTurn(read("stated-1"))), inBackground(() => inTurn(read("stated-2"))), inTurn(read("sender"))];
    await settle();
    expect(started).toEqual(["stated-1"]);
    finish["stated-1"](); await settle();
    expect(started).toEqual(["stated-1", "sender"]);
    finish.sender(); await settle();
    expect(started).toEqual(["stated-1", "sender", "stated-2"]);
    finish["stated-2"](); await Promise.all(all);
  });
});
