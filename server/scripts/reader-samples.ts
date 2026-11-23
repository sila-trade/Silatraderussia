import fs from "node:fs";
import path from "node:path";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

// Synthetic, labelled documents for the reader's evaluation harness (npm run reader-eval): commercial invoices, packing
// lists, bills of lading and certificates of origin laid out like real ones, each with the fields a sender would state
// beside it. They test the reader on clean digital documents and catch regressions when its fields or instructions
// change; how it performs on real documents is measured in Sila on every document senders state (research/21).
//
//   npm run reader-samples -- <dir> [count per type, default 5]

const [dir, per = "5"] = process.argv.slice(2);
if (!dir) { console.log("usage: reader-samples <dir> [count per type]"); process.exit(2); }
fs.mkdirSync(dir, { recursive: true });

let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const pick = <T>(a: T[]) => a[Math.floor(rnd() * a.length)];
const int = (lo: number, hi: number) => lo + Math.floor(rnd() * (hi - lo + 1));
const money = (n: number) => n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const day = (n: number) => new Date(Date.UTC(2026, 6, 1 + n)).toISOString().slice(0, 10);

const SELLERS = [["Ningbo Everbright Lighting Co., Ltd.", "Ningbo, China", "CN"], ["Istanbul Beyaz Esya A.S.", "Istanbul, Turkey", "TR"], ["Jebel Ali Office Furniture FZE", "Dubai, UAE", "AE"], ["Shaoxing Textile Mills Co.", "Shaoxing, China", "CN"]];
const GOODS = [["LED panel lights 600x600 40W", "940542000000", "pcs", 9.4], ["Refrigerators, double door, 450L", "841821000000", "pcs", 310], ["Office desks, steel frame", "940310000000", "pcs", 86], ["Cotton woven fabric, 200 g/m2", "520812000000", "m", 2.15], ["LED drivers 40W", "850440900000", "pcs", 3.25]];
const BUYER = "Gulf Horizon Trading Co. W.L.L.";

type Sample = { type: string; stated: Record<string, unknown>; draw: (t: Drawer) => void };
type Drawer = { title: (s: string) => void; text: (s: string, x: number, size?: number, bold?: boolean) => void; row: (cells: string[], xs: number[], bold?: boolean) => void; gap: (n?: number) => void };

function invoice(i: number): Sample {
  const [seller, city, cc] = pick(SELLERS);
  const lines = Array.from({ length: int(1, 4) }, () => { const [d, hs, unit, price] = pick(GOODS); const qty = int(10, 900); return { desc: d as string, hs: hs as string, unit: unit as string, qty, unitPrice: price as number, value: Math.round(qty * (price as number) * 100) / 100, origin: cc }; });
  const total = Math.round(lines.reduce((n, l) => n + l.value, 0) * 100) / 100;
  const number = `INV-26-${String(1000 + i * 37).padStart(5, "0")}`, date = day(i * 3), port = city.split(",")[0];
  return {
    type: "INV",
    stated: { number, date, currency: "USD", incoterm: `FOB ${port}`, total, issuingBody: seller, lines: lines.map((l) => ({ desc: { en: l.desc, ar: "" }, hs: l.hs, qty: l.qty, unit: l.unit, unitPrice: l.unitPrice, value: l.value, origin: l.origin })) },
    draw: (t) => {
      t.text(seller, 50, 14, true); t.text(city, 50, 10); t.gap(); t.title("COMMERCIAL INVOICE");
      t.text(`Invoice No.: ${number}`, 50, 10, true); t.text(`Date: ${date}`, 50, 10); t.text(`Buyer: ${BUYER}, Moscow`, 50, 10); t.text(`Terms: FOB ${port}   Currency: USD`, 50, 10); t.gap();
      const xs = [50, 280, 360, 410, 470];
      t.row(["Description", "HS code", "Qty", "Unit price", "Amount"], xs, true);
      for (const l of lines) t.row([l.desc, l.hs, `${l.qty} ${l.unit}`, money(l.unitPrice), money(l.value)], xs);
      t.gap(); t.row(["", "", "", "TOTAL USD", money(total)], xs, true); t.gap(); t.text(`Country of origin: ${cc}`, 50, 9);
    },
  };
}

function packing(i: number): Sample {
  const [seller, city] = pick(SELLERS);
  const lines = Array.from({ length: int(1, 3) }, () => { const [d, hs] = pick(GOODS); const packages = int(5, 200); const net = int(100, 4000); return { desc: d as string, hs: hs as string, packages, netKg: net, grossKg: net + int(10, 300) }; });
  const sum = (k: "packages" | "netKg" | "grossKg") => lines.reduce((n, l) => n + l[k], 0);
  const number = `PL-26-${String(2000 + i * 41).padStart(5, "0")}`, date = day(i * 3 + 1);
  return {
    type: "PL",
    stated: { number, date, packages: sum("packages"), netKg: sum("netKg"), grossKg: sum("grossKg"), lines: lines.map((l) => ({ desc: { en: l.desc, ar: "" }, hs: l.hs, packages: l.packages, netKg: l.netKg, grossKg: l.grossKg })) },
    draw: (t) => {
      t.text(seller, 50, 14, true); t.text(city, 50, 10); t.gap(); t.title("PACKING LIST");
      t.text(`Packing list No.: ${number}`, 50, 10, true); t.text(`Date: ${date}`, 50, 10); t.text(`Consignee: ${BUYER}`, 50, 10); t.gap();
      const xs = [50, 270, 350, 420, 490];
      t.row(["Description", "HS code", "Packages", "Net kg", "Gross kg"], xs, true);
      for (const l of lines) t.row([l.desc, l.hs, String(l.packages), String(l.netKg), String(l.grossKg)], xs);
      t.gap(); t.row(["TOTAL", "", String(sum("packages")), String(sum("netKg")), String(sum("grossKg"))], xs, true);
    },
  };
}

function bill(i: number): Sample {
  const [seller, city] = pick(SELLERS);
  const number = `${pick(["MSCU", "COSU", "MAEU"])}${int(1000000, 9999999)}`, date = day(i * 3 + 2);
  const vessel = pick(["MSC GULSUN", "COSCO TAURUS", "MAERSK EMDEN"]), voyage = `${int(10, 99)}${pick(["W", "E"])}`;
  const container = `${pick(["MSKU", "TGHU", "CBHU"])}${int(1000000, 9999999)}`, packages = int(20, 900), grossKg = int(2000, 24000);
  return {
    type: "BL",
    stated: { number, date, vessel, voyage, container, pol: city.split(",")[0], pod: "Saint Petersburg", packages, grossKg, issuingBody: "Mediterranean Shipping Company" },
    draw: (t) => {
      t.text("Mediterranean Shipping Company", 50, 13, true); t.title("BILL OF LADING");
      t.text(`B/L No.: ${number}`, 50, 10, true); t.text(`Date of issue: ${date}`, 50, 10); t.gap();
      t.text(`Shipper: ${seller}`, 50, 10); t.text(`Consignee: ${BUYER}, Moscow`, 50, 10); t.text("Notify: same as consignee", 50, 10); t.gap();
      t.text(`Vessel: ${vessel}   Voyage: ${voyage}`, 50, 10); t.text(`Port of loading: ${city.split(",")[0]}   Port of discharge: Saint Petersburg`, 50, 10); t.gap();
      t.text(`Container: ${container}`, 50, 10); t.text(`Number of packages: ${packages}   Gross weight: ${grossKg} kg`, 50, 10);
    },
  };
}

function origin(i: number): Sample {
  const [seller, city, cc] = pick(SELLERS);
  const lines = Array.from({ length: int(1, 2) }, () => { const [d, hs] = pick(GOODS); return { desc: d as string, hs: hs as string, origin: cc }; });
  const number = `CO-${cc}-26-${int(10000, 99999)}`, date = day(i * 3 + 1), chamber = `${city.split(",")[0]} Chamber of Commerce`;
  return {
    type: "COO",
    stated: { number, date, issuingBody: chamber, issuedIn: cc, lines: lines.map((l) => ({ desc: { en: l.desc, ar: "" }, hs: l.hs, origin: l.origin })) },
    draw: (t) => {
      t.text(chamber, 50, 13, true); t.title("CERTIFICATE OF ORIGIN");
      t.text(`Certificate No.: ${number}`, 50, 10, true); t.text(`Date: ${date}`, 50, 10); t.text(`Exporter: ${seller}`, 50, 10); t.text(`Consignee: ${BUYER}, Moscow`, 50, 10); t.gap();
      const xs = [50, 330, 450];
      t.row(["Description of goods", "HS code", "Origin"], xs, true);
      for (const l of lines) t.row([l.desc, l.hs, l.origin], xs);
      t.gap(); t.text(`Issued in ${cc}. The chamber certifies the goods originate in the country shown.`, 50, 9);
    },
  };
}

async function render(s: Sample) {
  const pdf = await PDFDocument.create();
  const page = pdf.addPage([595, 842]);
  const font = await pdf.embedFont(StandardFonts.Helvetica), bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  let y = 790;
  const t: Drawer = {
    title: (x) => { y -= 10; page.drawText(x, { x: 50, y, size: 16, font: bold, color: rgb(0.05, 0.16, 0.31) }); y -= 26; },
    text: (x, at, size = 10, b = false) => { page.drawText(x, { x: at, y, size, font: b ? bold : font }); y -= size + 6; },
    row: (cells, xs, b = false) => { cells.forEach((c, i) => page.drawText(c.slice(0, 44), { x: xs[i], y, size: 9, font: b ? bold : font })); y -= 15; },
    gap: (n = 10) => { y -= n; },
  };
  s.draw(t);
  return Buffer.from(await pdf.save());
}

let n = 0;
for (const make of [invoice, packing, bill, origin]) for (let i = 0; i < Number(per); i++) {
  const s = make(i);
  const name = `${s.type.toLowerCase()}-${String(i + 1).padStart(2, "0")}`;
  fs.writeFileSync(path.join(dir, `${name}.pdf`), await render(s));
  fs.writeFileSync(path.join(dir, `${name}.json`), JSON.stringify({ type: s.type, stated: s.stated }, null, 2));
  n++;
}
console.log(`${n} labelled documents in ${dir}`);
