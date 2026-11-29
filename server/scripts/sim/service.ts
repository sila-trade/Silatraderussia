// The simulated runs' document service: a walk (server/test/journeys.test.ts, SIM_DOCS) posts each document its sender
// sends, as the sender states it; the service draws it (sim/docs.ts), prints it to PDF in Chromium, makes it the file
// the sender uploads (the PDF, a scan or a phone's photo, as scripts/reader-formats.mjs makes them), reads it with
// Sila's own reader and its OCR (reader/rules.ts), and answers with the reading. Every file and what it states is kept
// in the output directory, for anyone to open.
//
//   npx tsx scripts/sim/service.ts <port> <out dir>
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import sharp from "sharp";
import { createRequire } from "node:module";
import type { DocType } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../../src/core/env";
import { readWithRules } from "../../src/reader/rules";
import { drawDocument, type SimCtx, type SimTruth } from "./docs";

const [port, out] = [Number(process.argv[2] ?? 8099), process.argv[3] ?? path.join(os.tmpdir(), "sila-sim")];
fs.mkdirSync(out, { recursive: true });
// (the reader as the server runs it: the home tariff loaded)
installServerEnv(); loadTariffFile(tariffPath());
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "sila-sim-"));
// (Playwright where the machine has it: its global install, NODE_PATH, as reader-forms-ru reads it)
const { chromium } = createRequire(import.meta.url)("playwright") as { chromium: { launch(): Promise<{ newPage(): Promise<{ setContent(h: string, o: object): Promise<void>; pdf(o: object): Promise<Uint8Array>; close(): Promise<void> }> }> } };
let browser = await chromium.launch();

let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const draw = (pdf: string, dpi: number, colour = false) => {
  const base = path.join(tmp, `p${Math.floor(rnd() * 1e9)}`);
  execFileSync("pdftoppm", ["-r", String(dpi), ...(colour ? [] : ["-gray"]), "-png", "-singlefile", "-f", "1", "-l", "1", pdf, base]);
  const b = fs.readFileSync(`${base}.png`); fs.rmSync(`${base}.png`); return b;
};
async function scan(pdf: string) {
  const img = await sharp(draw(pdf, 200)).rotate((rnd() - 0.5) * 2.4, { background: "#ffffff" }).toBuffer();
  const m = await sharp(img).metadata(), buf = Buffer.alloc(m.width! * m.height!, 255);
  for (let k = 0; k < 9000; k++) buf[Math.floor(rnd() * m.width! * m.height!)] = Math.floor(rnd() * 110);
  const specks = await sharp(buf, { raw: { width: m.width!, height: m.height!, channels: 1 } }).png().toBuffer();
  return sharp(img).composite([{ input: specks, blend: "multiply" }]).jpeg({ quality: 70 }).toBuffer();
}
async function photo(pdf: string) {
  const img = draw(pdf, 125, true);
  const skewed = await sharp(img).affine([[1, 0.025], [-0.012, 1]], { background: "#d8d4cc" }).rotate((rnd() - 0.5) * 4, { background: "#d8d4cc" }).toBuffer();
  const m = await sharp(skewed).metadata();
  const shade = Buffer.from(`<svg width="${m.width}" height="${m.height}"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#9a9a9a"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/></svg>`);
  return sharp(skewed).composite([{ input: await sharp(shade).png().toBuffer(), blend: "multiply" }]).blur(0.6).jpeg({ quality: 62 }).toBuffer();
}

type Ask = { name: string; type: DocType; truth: SimTruth; ctx: SimCtx; format: "pdf" | "scan" | "photo" };
async function serve(a: Ask) {
  const html = drawDocument(a.type, a.truth, a.ctx);
  // (a browser that closed, its process killed or crashed, is launched again)
  const page = await browser.newPage().catch(async () => { browser = await chromium.launch(); return browser.newPage(); });
  await page.setContent(html, { waitUntil: "load" });
  const pdfBytes = await page.pdf({ format: "A4", printBackground: true });
  await page.close();
  const safe = a.name.replace(/[^\w.-]+/g, "_");
  const pdf = path.join(out, `${safe}.pdf`);
  fs.writeFileSync(pdf, pdfBytes);
  const bytes = a.format === "pdf" ? Buffer.from(pdfBytes) : a.format === "scan" ? await scan(pdf) : await photo(pdf);
  if (a.format !== "pdf") fs.writeFileSync(path.join(out, `${safe}.${a.format}.jpg`), bytes);
  fs.writeFileSync(path.join(out, `${safe}.json`), JSON.stringify({ type: a.type, format: a.format, stated: a.truth, ctx: a.ctx }, null, 1));
  const r = await readWithRules(a.type, bytes, { local: true });
  return { reading: r.reading, ms: r.ms, file: path.join(out, `${safe}${a.format === "pdf" ? ".pdf" : `.${a.format}.jpg`}`) };
}

http.createServer((req, res) => {
  if (req.method === "GET") { res.end("ok"); return; }
  const chunks: Buffer[] = [];
  req.on("data", (c) => chunks.push(c));
  req.on("end", () => {
    const ask = JSON.parse(Buffer.concat(chunks).toString("utf8")) as Ask;
    serve(ask).then((x) => { res.setHeader("content-type", "application/json"); res.end(JSON.stringify(x)); })
      .catch((e) => { res.statusCode = 200; res.end(JSON.stringify({ error: String((e as Error).message ?? e) })); });
  });
}).listen(port, () => console.log(`sim documents on :${port}, kept in ${out}`));
