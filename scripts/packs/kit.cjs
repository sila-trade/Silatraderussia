// Manual-run document packs: what every pack is made of, in one place (README.md in this folder).
//
// A pack is a folder: README.md (the parties, then a section per shipment), and one folder per shipment holding
// "00 What to select.pdf" (the new shipment's answers, what Sila asks later, who uploads which file, what Sila should
// catch) and the documents numbered in the order they are sent, a planted "(DEFECT - ...)" beside its "(corrected)".
// writePack refuses a pack that misses any of it, so no pack goes out without its select sheet.
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const ROOT = path.resolve(__dirname, "../..");
const SCN = path.join(ROOT, "web/tests/e2e-live/scenario");
const { printPdf, num } = require(path.join(SCN, "docs.cjs"));
const C = require(path.join(SCN, "cast.cjs"));
const FONTS = path.join(ROOT, "infra/keycloak/themes/sila/login/resources/fonts");
const FONT = path.join(FONTS, "inter-latin-wght-normal.woff2");
const font = (f) => `url(data:font/woff2;base64,${fs.readFileSync(path.join(FONTS, f)).toString("base64")}) format("woff2")`;

// ------------------------------------------------------------------ numbers that check

/** An IBAN with its check digits (ISO 13616, mod 97). */
function iban(cc, bban) {
  const digits = (bban + cc + "00").replace(/[A-Z]/g, (c) => String(c.charCodeAt(0) - 55));
  let r = 0; for (const d of digits) r = (r * 10 + Number(d)) % 97;
  return `${cc}${String(98 - r).padStart(2, "0")}${bban}`;
}
const spaced = (x) => x.replace(/(.{4})/g, "$1 ").trim();
/** A container number with its check digit (ISO 6346). */
function container(owner, serial) {
  const v = (c) => { if (/\d/.test(c)) return +c; const n = c.charCodeAt(0) - 55; return n + Math.floor((n - 1) / 10); };
  const s = owner + serial;
  return `${s}${([...s].reduce((a, c, i) => a + v(c) * 2 ** i, 0) % 11) % 10}`;
}
/** An air waybill number with its check digit (the serial mod 7). */
const awb = (prefix, serial) => `${prefix}-${serial}${serial % 7}`;
const sum = (lines, k) => lines.reduce((a, l) => a + l[k], 0);
const party = (o) => [o.name, ...(o.addr ?? []), o.email ? `E-mail: ${o.email}` : ""].filter(Boolean);
const day = (d) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

// ------------------------------------------------------------------ 00 What to select

const esc = (x) => String(x).replace(/&/g, "&amp;").replace(/</g, "&lt;");
/**
 * The select sheet: a title, a line on the deal, then sections of rows ([step, question, answer] or [what, answer]).
 * `rtl`: in Arabic, right to left (a pack for someone working on Sila in Arabic).
 */
function selectSheet({ title, sub, sections, rtl }) {
  const table = (rows) => `<table class="${rows[0].length === 3 ? "three" : "two"}">${rows.map((r) => `<tr>${r.map((c, i) => `<td class="${i === r.length - 1 ? "a" : "q"}">${esc(c)}</td>`).join("")}</tr>`).join("")}</table>`;
  return `<!doctype html><html${rtl ? ' dir="rtl" lang="ar"' : ""}><head><meta charset="utf-8"><style>
    @font-face { font-family: Inter; src: ${font("inter-latin-wght-normal.woff2")}; font-weight: 100 900; }
    @font-face { font-family: Plex Arabic; src: ${font("ibm-plex-sans-arabic-arabic-400-normal.woff2")}; font-weight: 400; }
    @font-face { font-family: Plex Arabic; src: ${font("ibm-plex-sans-arabic-arabic-600-normal.woff2")}; font-weight: 600; }
    body { font-family: ${rtl ? '"Plex Arabic", Inter' : 'Inter, "Plex Arabic"'}, "Helvetica Neue", Arial, sans-serif; color: #1b2430; font-size: 9.1pt; margin: 0; }
    h1 { font-size: 15pt; font-weight: 600; margin: 0 0 4px; }
    p.sub { color: #4f5b6a; margin: 0 0 10px; line-height: 1.45; }
    h2 { font-size: 10.2pt; font-weight: 600; color: #163a63; margin: 12px 0 3px; }
    table { width: 100%; border-collapse: collapse; }
    td { border-top: 1px solid #d9dee5; padding: 3.6px 6px; vertical-align: top; line-height: 1.4; }
    tr:last-child td { border-bottom: 1px solid #d9dee5; }
    td.q { color: #4f5b6a; } td.a { font-weight: 600; }
    table.three td:first-child { width: 14%; } table.three td:nth-child(2) { width: 38%; } table.two td:first-child { width: 37%; }
  </style></head><body>
  <h1>${esc(title)}</h1><p class="sub">${esc(sub)}</p>
  ${sections.map((s) => `<h2>${esc(s.heading)}</h2>${table(s.rows)}`).join("")}
  </body></html>`;
}

// ------------------------------------------------------------------ the pack

const SECTIONS = ["New shipment, as", "When Sila asks later", "Who uploads which file", "What Sila should catch"];
// (the same four, in an Arabic pack)
const SECTIONS_AR = ["شحنة جديدة، باسم", "ما تسأله صلة لاحقاً", "من يرفع كل ملف", "ما يجب أن تكتشفه صلة"];
/** The select sheet's file: "00 What to select.pdf", in an Arabic pack with its Arabic name first. */
const SHEET = (rtl) => (rtl ? "00 ما تختارونه - What to select.pdf" : "00 What to select.pdf");
/** A planted defect and its corrected copy, named in the pack's language: "(DEFECT - …)" / "(corrected)", "(خطأ - …)" / "(مصحح)". */
const DEFECT = { en: [" (DEFECT - ", " (corrected).pdf"], ar: [" (خطأ - ", " (مصحح).pdf"] };
/** What a pack must hold before anything is printed; throws with every gap. */
function checkPack({ readme, shipments }) {
  const gaps = [];
  if (!readme?.trim()) gaps.push("no README");
  for (const s of shipments) {
    const heads = (s.select?.sections ?? []).map((x) => x.heading), rtl = !!s.select?.rtl;
    for (const want of rtl ? SECTIONS_AR : SECTIONS) if (!heads.some((h) => h.startsWith(want))) gaps.push(`${s.key}: the select sheet has no "${want}" section`);
    if (!s.select?.title || !s.select?.sub) gaps.push(`${s.key}: the select sheet has no title or line on the deal`);
    if (!s.docs?.length) gaps.push(`${s.key}: no documents`);
    for (const [name] of s.docs ?? []) if (!/^\d\d .+\.pdf$/.test(name)) gaps.push(`${s.key}: "${name}" isn't numbered in sending order`);
    const [mark, fixed] = DEFECT[rtl ? "ar" : "en"];
    for (const [name] of s.docs ?? []) {
      const at = name.indexOf(mark);
      if (at > 0 && !s.docs.some(([n]) => n === `${name.slice(0, at)}${fixed}`)) gaps.push(`${s.key}: "${name}" has no "${fixed.slice(1, -4)}" beside it`);
    }
    if (!readme.includes(`## ${s.select?.title}`)) gaps.push(`${s.key}: README has no section "## ${s.select?.title}"`);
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
      await p.pdf({ path: path.join(dir, SHEET(s.select.rtl)), format: "A4", printBackground: true, margin: { top: "16mm", bottom: "16mm", left: "14mm", right: "14mm" } });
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

const { arDay } = require(path.join(SCN, "docs.cjs"));
module.exports = { C, num, iban, spaced, container, awb, sum, party, day, arDay, selectSheet, checkPack, writePack };
