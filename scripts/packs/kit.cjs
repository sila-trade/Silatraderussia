// Manual-run document packs: what every pack is made of, in one place (README.md in this folder).
//
// A pack is a folder: README.md (the parties, then a section per shipment), and one folder per shipment holding
// "00 Что выбрать.pdf" (the new shipment's answers, what Sila asks later, who uploads which file, what Sila should
// catch) and the documents numbered in the order they are sent, a planted "(ОШИБКА - ...)" beside its "(исправлено)".
// writePack refuses a pack that misses any of it, so no pack goes out without its select sheet.
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const ROOT = path.resolve(__dirname, "../..");
const SCN = path.join(ROOT, "web/tests/e2e-live/scenario");
const { printPdf, num } = require(path.join(SCN, "docs.cjs"));
const FONTS = path.join(ROOT, "infra/keycloak/themes/sila/login/resources/fonts");
const font = (f) => `url(data:font/woff2;base64,${fs.readFileSync(path.join(FONTS, f)).toString("base64")}) format("woff2")`;
const cyrillic = () => `url(data:font/woff2;base64,${fs.readFileSync(require.resolve("@fontsource-variable/inter/files/inter-cyrillic-wght-normal.woff2", { paths: [path.join(ROOT, "web")] })).toString("base64")}) format("woff2")`;

// ------------------------------------------------------------------ numbers that check

/**
 * The run a pack is printed for (PACK_RUN, else 1). Sila takes a shipment's own papers (its invoice, packing list,
 * transport document, insurance, delivery order) once: a second file sending the same numbers is told they were used.
 * So each later run moves those numbers on, and a pack runs again in the same account (QA LB-14). A certificate or a
 * registration covers more than one shipment in practice, so it keeps its number.
 */
const RUN = Math.max(1, Math.trunc(Number(process.env.PACK_RUN ?? 1)) || 1);
const step = (len) => ((RUN - 1) * 7919) % 10 ** len;
/** A shipment's own document number for this run: the first run's as written, a later run's last group of digits moved on. */
function fresh(no) {
  if (RUN === 1) return no;
  const groups = [...no.matchAll(/\d{2,}/g)];
  if (!groups.length) return `${no}-${RUN}`;
  const g = groups[groups.length - 1];
  const moved = String((Number(g[0]) + step(g[0].length)) % 10 ** g[0].length).padStart(g[0].length, "0");
  return no.slice(0, g.index) + moved + no.slice(g.index + g[0].length);
}
/** A container number with its check digit (ISO 6346), its serial this run's. */
function container(owner, serial) {
  const v = (c) => { if (/\d/.test(c)) return +c; const n = c.charCodeAt(0) - 55; return n + Math.floor((n - 1) / 10); };
  const s = owner + fresh(serial);
  return `${s}${([...s].reduce((a, c, i) => a + v(c) * 2 ** i, 0) % 11) % 10}`;
}
/** An air waybill number with its check digit (the serial mod 7), its serial this run's. */
const awb = (prefix, serial) => { const s = fresh(String(serial).padStart(7, "0")); return `${prefix}-${s}${Number(s) % 7}`; };
const sum = (lines, k) => lines.reduce((a, l) => a + l[k], 0);
/** a day as Russian papers write it, "02.12.2026", and as English ones do, "2 Dec 2026" */
const ruDay = (d) => d.split("-").reverse().join(".");
const enDay = (d) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
/** The day a pack is printed (PACK_DAY, else today), and a day counted from another: "2026-12-01" + 2 = "2026-12-03". */
const PRINT_DAY = process.env.PACK_DAY ?? new Date().toISOString().slice(0, 10);
const dayFrom = (d, n) => new Date(Date.parse(`${d}T12:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
/** an amount as a Russian select sheet writes it: 1 234 567,89 */
const ruNum = (v, d = 2) => Number(v).toLocaleString("ru-RU", { minimumFractionDigits: d, maximumFractionDigits: d });

// ------------------------------------------------------------------ 00 Что выбрать

const esc = (x) => String(x).replace(/&/g, "&amp;").replace(/</g, "&lt;");
/** The select sheet: a title, a line on the deal, then sections of rows ([step, question, answer] or [what, answer]). */
function selectSheet({ title, sub, sections }) {
  const table = (rows) => `<table class="${rows[0].length === 3 ? "three" : "two"}">${rows.map((r) => `<tr>${r.map((c, i) => `<td class="${i === r.length - 1 ? "a" : "q"}">${esc(c)}</td>`).join("")}</tr>`).join("")}</table>`;
  return `<!doctype html><html lang="ru"><head><meta charset="utf-8"><style>
    @font-face { font-family: Inter; src: ${font("inter-latin-wght-normal.woff2")}; font-weight: 100 900; }
    @font-face { font-family: Inter; src: ${cyrillic()}; font-weight: 100 900; unicode-range: U+0400-04FF; }
    body { font-family: Inter, "Helvetica Neue", Arial, sans-serif; color: #1b2430; font-size: 9.1pt; margin: 0; }
    h1 { font-size: 15pt; font-weight: 600; margin: 0 0 4px; }
    p.sub { color: #4f5b6a; margin: 0 0 10px; line-height: 1.45; }
    h2 { font-size: 10.2pt; font-weight: 600; color: #163a63; margin: 12px 0 3px; }
    table { width: 100%; border-collapse: collapse; }
    td { border-top: 1px solid #d9dee5; padding: 3.6px 6px; vertical-align: top; line-height: 1.4; }
    tr:last-child td { border-bottom: 1px solid #d9dee5; }
    td.q { color: #4f5b6a; } td.a { font-weight: 600; }
    table.three td:first-child { width: 16%; } table.three td:nth-child(2) { width: 38%; } table.two td:first-child { width: 37%; }
  </style></head><body>
  <h1>${esc(title)}</h1><p class="sub">${esc(sub)}</p>
  ${sections.map((s) => `<h2>${esc(s.heading)}</h2>${table(s.rows)}`).join("")}
  </body></html>`;
}

// ------------------------------------------------------------------ the pack

const SECTIONS = ["Новая поставка, от имени", "Что Sila спросит позже", "Кто загружает какой файл", "Что Sila должна выявить"];
const SHEET = "00 Что выбрать.pdf";
/** A planted defect and its corrected copy: "(ОШИБКА - …)" / "(исправлено)". */
const DEFECT = [" (ОШИБКА - ", " (исправлено).pdf"];
/** What a pack must hold before anything is printed; throws with every gap. */
function checkPack({ readme, shipments }) {
  const gaps = [];
  if (!readme?.trim()) gaps.push("no README");
  for (const s of shipments) {
    const heads = (s.select?.sections ?? []).map((x) => x.heading);
    for (const want of SECTIONS) if (!heads.some((h) => h.startsWith(want))) gaps.push(`${s.key}: the select sheet has no "${want}" section`);
    if (!s.select?.title || !s.select?.sub) gaps.push(`${s.key}: the select sheet has no title or line on the deal`);
    if (!s.docs?.length) gaps.push(`${s.key}: no documents`);
    for (const [name] of s.docs ?? []) if (!/^\d\d .+\.pdf$/.test(name)) gaps.push(`${s.key}: "${name}" isn't numbered in sending order`);
    const [mark, fixed] = DEFECT;
    for (const [name] of s.docs ?? []) {
      const at = name.indexOf(mark);
      if (at > 0 && !s.docs.some(([n]) => n === `${name.slice(0, at)}${fixed}`)) gaps.push(`${s.key}: "${name}" has no "${fixed.slice(1, -4)}" beside it`);
    }
    if (!readme.includes(`## ${s.select?.title}`)) gaps.push(`${s.key}: README has no section "## ${s.select?.title}"`);
    // (Sila takes no document dated ahead of the day it is sent: a pack is sent from the day it is printed)
    for (const [name, spec] of s.docs ?? []) if (spec?.date > PRINT_DAY) gaps.push(`${s.key}: "${name}" is dated ${spec.date}, after the day the pack is printed (${PRINT_DAY})`);
  }
  if (gaps.length) throw new Error(`The pack isn't complete:\n- ${gaps.join("\n- ")}`);
}

/** Prints the pack into `out` (emptied first), then zips it beside: <out>.zip. */
async function writePack({ out, readme, shipments }) {
  checkPack({ readme, shipments });
  const { chromium } = require(require.resolve("playwright", { paths: [path.join(ROOT, "web")] }));
  fs.rmSync(out, { recursive: true, force: true });
  const browser = await chromium.launch();
  try {
    for (const s of shipments) {
      const dir = path.join(out, s.key);
      fs.mkdirSync(dir, { recursive: true });
      const ctx = await browser.newContext(); const p = await ctx.newPage();
      await p.setContent(selectSheet(s.select), { waitUntil: "load" });
      await p.pdf({ path: path.join(dir, SHEET), format: "A4", printBackground: true, margin: { top: "16mm", bottom: "16mm", left: "14mm", right: "14mm" } });
      await ctx.close();
      for (const [name, spec] of s.docs) await printPdf(browser, spec, path.join(dir, name));
    }
  } finally { await browser.close(); }
  fs.writeFileSync(path.join(out, "README.md"), readme);
  const zip = `${out}.zip`;
  fs.rmSync(zip, { force: true });
  execFileSync("zip", ["-qr", path.basename(zip), path.basename(out)], { cwd: path.dirname(out) });
  return zip;
}

module.exports = { num, ruNum, container, awb, fresh, RUN, sum, ruDay, enDay, dayFrom, PRINT_DAY, selectSheet, checkPack, writePack, SHEET, DEFECT };
