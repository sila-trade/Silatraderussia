// A labelled directory's PDFs as the reader's tests keep them: each document's text lines as Sila reads a PDF's own text
// (reader/text.ts), its type and what it states, in one gzipped JSON file. The rules then read them without the PDFs.
//
//   npx tsx scripts/reader-fixture.ts <dir of PDFs and their .json> <out .json.gz>
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { pdfText } from "../src/reader/text";

const [dir, out] = process.argv.slice(2);
if (!dir || !out) { console.log("usage: reader-fixture <dir> <out.json.gz>"); process.exit(2); }
(async () => {
  const docs = [];
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".pdf")).sort()) {
    const label = JSON.parse(fs.readFileSync(path.join(dir, f.replace(/\.pdf$/, ".json")), "utf8"));
    const t = await pdfText(fs.readFileSync(path.join(dir, f)));
    const r1 = (n: number) => Math.round(n * 10) / 10;
    const lines = (t?.lines ?? []).map((l) => ({ page: l.page, y: r1(l.y), text: l.text, words: l.words.map((w) => ({ s: w.s, x: r1(w.x), y: r1(w.y), w: r1(w.w), h: r1(w.h) })) }));
    docs.push({ name: f.replace(/\.pdf$/, ""), type: label.type, stated: label.stated, lines });
  }
  fs.writeFileSync(out, zlib.gzipSync(JSON.stringify(docs)));
  console.log(`${docs.length} documents, ${fs.statSync(out).size} bytes`);
})();
