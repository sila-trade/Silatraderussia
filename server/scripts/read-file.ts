// Reads one file the way Sila's reader does (reader/rules.ts) and prints what it found, for checking the reader by hand:
//   npx tsx scripts/read-file.ts <TYPE> <file> [--lines | --ocr]
// Through Sila's own OCR as the server would (READER_OCR=off: without; READER_OCR_URL: through the OCR service).
import fs from "node:fs";
import { readWithRules } from "../src/reader/rules";
import { engineText } from "../src/reader/engine";
import { pdfText } from "../src/reader/text";

const [type, file, flag] = process.argv.slice(2);
const bytes = fs.readFileSync(file);
// (READER_OCR=off: the PDF's own text only)
const ocr = process.env.READER_OCR_URL ? { url: process.env.READER_OCR_URL, token: process.env.READER_OCR_TOKEN } : process.env.READER_OCR === "off" ? undefined : { local: true as const };
(async () => {
  if (flag === "--lines") { const t = await pdfText(bytes); for (const l of t?.lines ?? []) console.log(`p${l.page} y${Math.round(l.y)} | ${l.text}`); return; }
  // (the lines Sila's own OCR reads, each word with how sure it is when below sure)
  if (flag === "--ocr") {
    const t = await pdfText(bytes);
    const o = await engineText(bytes, undefined, t?.raw && t.sizes ? { raw: t.raw, sizes: t.sizes } : undefined);
    for (const l of o?.lines ?? []) console.log(`p${l.page} y${Math.round(l.y)} | ${l.words.map((w) => (w.c !== undefined && w.c < 0.9 ? `${w.s}~${Math.round(w.c * 100)}` : w.s)).join(" ")}`);
    return;
  }
  try {
    const { reading } = await readWithRules(type as never, bytes, ocr);
    for (const [k, v] of Object.entries(reading)) console.log(k.padEnd(14), JSON.stringify((v as { value?: unknown })?.value ?? v).slice(0, 160), (v as { confidence?: number })?.confidence ?? "");
  } catch (e) { console.log("ERROR", (e as Error).message); }
})();
