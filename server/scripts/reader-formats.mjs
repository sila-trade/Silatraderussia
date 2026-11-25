// Every way a labelled document reaches Sila (npm run reader-eval): its PDFs (from reader-forms-ru, reader-samples-ru or
// reader-samples), each made into the files senders upload, a directory of each beside the others, with what it states:
//
//   pdf          the PDF with its own text, as a program saves it
//   scan         a 200 dpi grey scan, turned a little, with specks, saved as JPEG
//   scan-pdf     that scan as a scanner saves it: a PDF with no text of its own
//   scan-colour  a 150 dpi colour scan on cream paper, its stamps blue, JPEG
//   scan-png     a 300 dpi grey image of the page, PNG
//   fax          a 200 dpi black-and-white fax, a speck line across it, TIFF (CCITT Group 4)
//   tiff-pages   a two-page TIFF from a scanner's feeder: a covering letter first, the document second
//   photo        a phone's photo: about 125 dpi, skewed, the light falling off across it, soft, JPEG
//   photo-webp   the same photo as WebP
//   photo-exif   a phone's photo stored on its side with the EXIF orientation that turns it upright
//   turned-90    a scan fed sideways (turned a quarter, no orientation stored)
//   turned-180   a scan fed upside down
//
//   npm run reader-formats -- <dir of PDFs and their .json> <out dir> [variant ...]
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { execFileSync } from "node:child_process";
import sharp from "sharp";
import { PDFDocument } from "pdf-lib";

const [src, out, ...only] = process.argv.slice(2);
if (!src || !out) { console.log("usage: reader-formats <dir> <out dir> [variant ...]"); process.exit(2); }
let seed = 3;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "sila-formats-"));

/** the page drawn at `dpi` by poppler: grey, or in colour */
function draw(pdf, dpi, colour = false) {
  const base = path.join(tmp, `p${Math.floor(rnd() * 1e9)}`);
  execFileSync("pdftoppm", ["-r", String(dpi), ...(colour ? [] : ["-gray"]), "-png", "-singlefile", "-f", "1", "-l", "1", pdf, base]);
  const b = fs.readFileSync(`${base}.png`); fs.rmSync(`${base}.png`); return b;
}
/** specks a dirty scanner adds, darkening the page where they fall */
async function speckled(img, dots) {
  const m = await sharp(img).metadata();
  const buf = Buffer.alloc(m.width * m.height, 255);
  for (let k = 0; k < dots; k++) buf[Math.floor(rnd() * m.width * m.height)] = Math.floor(rnd() * 110);
  return sharp(img).composite([{ input: await sharp(buf, { raw: { width: m.width, height: m.height, channels: 1 } }).png().toBuffer(), blend: "multiply" }]).toBuffer();
}
const turned = (img, deg) => sharp(img).rotate(deg, { background: "#ffffff" }).toBuffer();
async function scan(pdf) { return sharp(await speckled(await turned(draw(pdf, 200), (rnd() - 0.5) * 2.4), 9000)).jpeg({ quality: 70 }).toBuffer(); }
async function photo(pdf) {
  const img = draw(pdf, 125, true);
  const skewed = await sharp(img).affine([[1, 0.025], [-0.012, 1]], { background: "#d8d4cc" }).rotate((rnd() - 0.5) * 4, { background: "#d8d4cc" }).toBuffer();
  const m = await sharp(skewed).metadata();
  const shade = Buffer.from(`<svg width="${m.width}" height="${m.height}"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#9a9a9a"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/></svg>`);
  return sharp(skewed).composite([{ input: await sharp(shade).png().toBuffer(), blend: "multiply" }]).blur(0.6).toBuffer();
}

const VARIANTS = {
  pdf: async (pdf) => [fs.readFileSync(pdf), "pdf"],
  scan: async (pdf) => [await scan(pdf), "jpg"],
  "scan-pdf": async (pdf) => {
    const jpg = await scan(pdf), m = await sharp(jpg).metadata(), doc = await PDFDocument.create(), img = await doc.embedJpg(jpg);
    const w = (m.width * 72) / 200, h = (m.height * 72) / 200;
    doc.addPage([w, h]).drawImage(img, { x: 0, y: 0, width: w, height: h });
    return [Buffer.from(await doc.save()), "pdf"];
  },
  "scan-colour": async (pdf) => {
    const img = await turned(draw(pdf, 150, true), (rnd() - 0.5) * 1.6);
    const m = await sharp(img).metadata();
    const cream = { create: { width: m.width, height: m.height, channels: 3, background: { r: 250, g: 244, b: 226 } } };
    return [await sharp(img).composite([{ input: await sharp(cream).png().toBuffer(), blend: "multiply" }]).jpeg({ quality: 80 }).toBuffer(), "jpg"];
  },
  "scan-png": async (pdf) => [await sharp(draw(pdf, 300)).png().toBuffer(), "png"],
  fax: async (pdf) => {
    const img = await turned(draw(pdf, 200), (rnd() - 0.5) * 1.2), m = await sharp(img).metadata();
    // a line of specks across the page where the fax's drum caught dirt
    const y = Math.floor(m.height * (0.3 + rnd() * 0.4)), line = Buffer.alloc(m.width * m.height, 255);
    for (let x = 0; x < m.width; x += 1 + Math.floor(rnd() * 6)) line[(y + Math.floor(rnd() * 3)) * m.width + x] = 0;
    const png = await sharp(img).composite([{ input: await sharp(line, { raw: { width: m.width, height: m.height, channels: 1 } }).png().toBuffer(), blend: "multiply" }]).threshold(150).png().toBuffer();
    const a = path.join(tmp, "fax.png"), b = path.join(tmp, "fax.tif");
    fs.writeFileSync(a, png); execFileSync("convert", [a, "-density", "200", "-monochrome", "-compress", "Group4", b]);
    return [fs.readFileSync(b), "tif"];
  },
  "tiff-pages": async (pdf, name) => {
    const doc = await sharp(draw(pdf, 200)).png().toBuffer(), m = await sharp(doc).metadata();
    const cover = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${m.width}" height="${m.height}"><rect width="100%" height="100%" fill="#fff"/><g font-family="DejaVu Sans" font-size="34" fill="#000">
      <text x="160" y="300">Сопроводительное письмо</text><text x="160" y="400" font-size="28">Направляем документ ${name} для таможенного оформления.</text>
      <text x="160" y="460" font-size="28">Листов: 1.</text><text x="160" y="620" font-size="28">С уважением, отдел логистики</text></g></svg>`);
    const a = path.join(tmp, "c.png"), b = path.join(tmp, "d.png"), t = path.join(tmp, "pages.tif");
    fs.writeFileSync(a, await sharp(cover).grayscale().png().toBuffer()); fs.writeFileSync(b, doc);
    execFileSync("convert", [a, b, "-density", "200", "-compress", "LZW", t]);
    return [fs.readFileSync(t), "tif"];
  },
  photo: async (pdf) => [await sharp(await photo(pdf)).jpeg({ quality: 62 }).toBuffer(), "jpg"],
  "photo-webp": async (pdf) => [await sharp(await photo(pdf)).webp({ quality: 70 }).toBuffer(), "webp"],
  // (stored turned a quarter back, orientation 6 telling a viewer to turn it a quarter clockwise, as a phone saves it)
  "photo-exif": async (pdf) => [await sharp(await sharp(await photo(pdf)).rotate(-90).toBuffer()).withMetadata({ orientation: 6 }).jpeg({ quality: 62 }).toBuffer(), "jpg"],
  "turned-90": async (pdf) => [await sharp(await scan(pdf)).rotate(90).jpeg({ quality: 75 }).toBuffer(), "jpg"],
  "turned-180": async (pdf) => [await sharp(await scan(pdf)).rotate(180).jpeg({ quality: 75 }).toBuffer(), "jpg"],
};

const files = fs.readdirSync(src).filter((f) => f.endsWith(".pdf") && fs.existsSync(path.join(src, f.replace(/\.pdf$/, ".json"))));
const variants = only.length ? only : Object.keys(VARIANTS);
for (const v of variants) {
  if (!VARIANTS[v]) { console.log(`no variant ${v}: ${Object.keys(VARIANTS).join(", ")}`); process.exit(2); }
  const dir = path.join(out, v); fs.mkdirSync(dir, { recursive: true });
  for (const f of files) {
    const name = f.replace(/\.pdf$/, ""), [bytes, ext] = await VARIANTS[v](path.join(src, f), name);
    fs.writeFileSync(path.join(dir, `${name}.${ext}`), bytes);
    fs.copyFileSync(path.join(src, `${name}.json`), path.join(dir, `${name}.json`));
  }
  console.log(`${v}: ${files.length} files`);
}
fs.rmSync(tmp, { recursive: true, force: true });
