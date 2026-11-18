// The scenario's documents as their issuers would print them: a letterhead, the parties, what the document says (goods,
// transport, certification), a stamp and a signature. Laid out in HTML and printed to PDF by Chromium, so each file the
// parties upload reads like the paper it stands for. Every company, person and number here is made up.
const fs = require("fs");
const path = require("path");

const FONTS = path.resolve(__dirname, "../../../../infra/keycloak/themes/sila/login/resources/fonts");
const font = (f) => `url(data:font/woff2;base64,${fs.readFileSync(path.join(FONTS, f)).toString("base64")}) format("woff2")`;
const CSS = `
@font-face { font-family: Inter; src: ${font("inter-latin-wght-normal.woff2")}; font-weight: 100 900; }
@font-face { font-family: Plex Arabic; src: ${font("ibm-plex-sans-arabic-arabic-400-normal.woff2")}; font-weight: 400; }
@font-face { font-family: Plex Arabic; src: ${font("ibm-plex-sans-arabic-arabic-600-normal.woff2")}; font-weight: 600; }
@page { size: A4; margin: 14mm 14mm 16mm; }
* { box-sizing: border-box; }
body { font-family: Inter, "Plex Arabic", sans-serif; font-size: 9.2pt; color: #1b2430; margin: 0; }
.ar { font-family: "Plex Arabic", Inter, sans-serif; direction: rtl; }
.head { display: flex; align-items: center; gap: 12px; border-bottom: 2.5px solid var(--c); padding-bottom: 9px; }
.mark { width: 46px; height: 46px; border-radius: 10px; background: var(--c); color: #fff; display: grid; place-items: center; font-weight: 700; font-size: 15pt; letter-spacing: -0.5px; }
.org { flex: 1; } .org b { font-size: 12.5pt; display: block; } .org span { color: #5a6573; font-size: 8.2pt; display: block; line-height: 1.35; }
.orgar { text-align: right; } .orgar b { font-size: 11.5pt; }
h1 { font-size: 15pt; margin: 14px 0 2px; color: var(--c); } h1 small { display: block; font-size: 9pt; color: #5a6573; font-weight: 500; margin-top: 2px; }
.meta { display: grid; grid-template-columns: repeat(4, 1fr); gap: 0; border: 1px solid #cfd6de; margin-top: 10px; }
.meta div { padding: 5px 7px; border-right: 1px solid #cfd6de; } .meta div:last-child { border-right: 0; }
.meta i, .box i { display: block; font-style: normal; color: #6b7684; font-size: 7.4pt; text-transform: none; margin-bottom: 1px; }
.meta b { font-size: 9pt; }
.boxes { display: grid; grid-template-columns: repeat(var(--n), 1fr); gap: 0; margin-top: 8px; border: 1px solid #cfd6de; }
.box { padding: 6px 8px; border-right: 1px solid #cfd6de; line-height: 1.38; min-height: 58px; } .box:last-child { border-right: 0; }
table { width: 100%; border-collapse: collapse; margin-top: 10px; }
th { background: #eef2f6; text-align: left; font-size: 7.6pt; color: #3c4653; padding: 5px 6px; border: 1px solid #cfd6de; font-weight: 600; }
td { padding: 5px 6px; border: 1px solid #cfd6de; vertical-align: top; } td.n, th.n { text-align: right; font-variant-numeric: tabular-nums; }
tfoot td { font-weight: 600; background: #f7f9fb; }
h2 { font-size: 9.4pt; margin: 12px 0 3px; color: #2b3644; }
p { margin: 4px 0; line-height: 1.45; }
.cert { border: 1px solid #cfd6de; padding: 8px 10px; margin-top: 10px; line-height: 1.5; background: #fbfcfd; }
.foot { display: flex; justify-content: space-between; align-items: flex-end; margin-top: 22px; }
.sign { width: 230px; } .sign svg { display: block; height: 42px; } .sign div { border-top: 1px solid #8a95a3; padding-top: 3px; font-size: 8.2pt; color: #4a5562; }
.stamp { width: 118px; height: 118px; border-radius: 50%; border: 2.6px solid var(--s); color: var(--s); display: grid; place-items: center; text-align: center; font-size: 7.2pt; font-weight: 700; line-height: 1.25; padding: 14px; transform: rotate(-12deg); opacity: 0.85; position: relative; }
.stamp::after { content: ""; position: absolute; inset: 6px; border-radius: 50%; border: 1px solid var(--s); }
.small { font-size: 7.6pt; color: #6b7684; margin-top: 14px; border-top: 1px solid #e1e6eb; padding-top: 5px; }
.qr { width: 64px; height: 64px; background: repeating-conic-gradient(#1b2430 0 25%, #fff 0 50%) 0 0/10px 10px; border: 3px solid #1b2430; }
`;
// a document printed in Arabic, right to left (spec.rtl): the same layout mirrored, numbers and codes as written
const RTL = `
body.rtl { font-family: "Plex Arabic", Inter, sans-serif; direction: rtl; }
body.rtl th { text-align: right; } body.rtl td.n, body.rtl th.n { text-align: left; }
body.rtl .meta div { border-right: 0; border-left: 1px solid #cfd6de; } body.rtl .meta div:last-child { border-left: 0; }
body.rtl .box { border-right: 0; border-left: 1px solid #cfd6de; } body.rtl .box:last-child { border-left: 0; }
body.rtl .stamp { transform: rotate(12deg); }
.ltr { direction: ltr; unicode-bidi: isolate; }
`;

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const initials = (name) => name.replace(/\b(Co|Ltd|LLC|GmbH|Pvt|W\.L\.L|K\.S\.C|S\.A|A\.S)\b\.?/g, "").split(/\s+/).filter((w) => /^[A-Z]/.test(w)).slice(0, 2).map((w) => w[0]).join("") || name.slice(0, 2).toUpperCase();
/** a signature: a few strokes, different for each name */
const scrawl = (name) => {
  let h = 0; for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const r = () => ((h = (h * 1103515245 + 12345) >>> 0) % 1000) / 1000;
  let d = `M 6 ${26 + r() * 8}`;
  for (let x = 14; x < 200; x += 12 + r() * 10) d += ` C ${x} ${6 + r() * 30}, ${x + 6} ${14 + r() * 26}, ${x + 10} ${18 + r() * 16}`;
  return `<svg viewBox="0 0 210 44"><path d="${d}" fill="none" stroke="#1d3a8a" stroke-width="1.6" stroke-linecap="round"/></svg>`;
};
const num = (n, d = 2) => Number(n).toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
const fmtDay = (iso) => new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
/** a date as Arabic documents in the Gulf print it: day/month/year, in Western digits */
const arDay = (iso) => iso.split("-").reverse().join("/");

/**
 * One document. `spec`: issuer {name, nameAr?, lines[], color}, title (and titleAr), meta [[label, value]], parties
 * [{label, lines}], table {cols: [[label, align]], rows, foot?}, blocks [{heading?, text | html}], cert (a certification
 * paragraph), signer {name, role}, stamp {text, color}, place and date, small (the print's fine line), qr; rtl: printed in
 * Arabic, right to left.
 */
function html(spec) {
  const i = spec.issuer;
  const head = `<div class="head" style="--c:${i.color}"><div class="mark" style="--c:${i.color}">${esc(i.mark ?? initials(i.name))}</div>
    <div class="org"><b>${esc(i.name)}</b>${(i.lines ?? []).map((l) => `<span>${esc(l)}</span>`).join("")}</div>
    ${i.nameAr ? `<div class="org orgar ar"><b>${esc(i.nameAr)}</b>${(i.linesAr ?? []).map((l) => `<span>${esc(l)}</span>`).join("")}</div>` : ""}</div>`;
  const title = `<h1 style="--c:${i.color}">${esc(spec.title)}${spec.titleAr ? ` <span class="ar">· ${esc(spec.titleAr)}</span>` : ""}${spec.subtitle ? `<small>${esc(spec.subtitle)}</small>` : ""}</h1>`;
  const meta = spec.meta?.length ? `<div class="meta" style="grid-template-columns:repeat(${Math.min(spec.meta.length, 4)},1fr)">${spec.meta.map(([k, v]) => `<div><i>${esc(k)}</i><b>${esc(v)}</b></div>`).join("")}</div>` : "";
  const more = spec.meta2?.length ? `<div class="meta" style="grid-template-columns:repeat(${Math.min(spec.meta2.length, 4)},1fr);margin-top:-1px">${spec.meta2.map(([k, v]) => `<div><i>${esc(k)}</i><b>${esc(v)}</b></div>`).join("")}</div>` : "";
  const parties = spec.parties?.length ? `<div class="boxes" style="--n:${spec.parties.length}">${spec.parties.map((p) => `<div class="box"><i>${esc(p.label)}</i>${p.lines.map((l, k) => (k ? esc(l) : `<b>${esc(l)}</b>`)).join("<br>")}</div>`).join("")}</div>` : "";
  const table = spec.table ? `<table><thead><tr>${spec.table.cols.map(([c, a]) => `<th class="${a === "r" ? "n" : ""}">${esc(c)}</th>`).join("")}</tr></thead>
    <tbody>${spec.table.rows.map((r) => `<tr>${r.map((c, k) => `<td class="${spec.table.cols[k][1] === "r" ? "n" : ""}">${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody>
    ${spec.table.foot ? `<tfoot><tr>${spec.table.foot.map((c, k) => `<td class="${spec.table.cols[k]?.[1] === "r" ? "n" : ""}" ${c?.span ? `colspan="${c.span}"` : ""}>${esc(c?.text ?? c)}</td>`).join("")}</tr></tfoot>` : ""}</table>` : "";
  const blocks = (spec.blocks ?? []).map((b) => `${b.heading ? `<h2>${esc(b.heading)}</h2>` : ""}${b.html ?? `<p class="${b.ar ? "ar" : ""}">${esc(b.text)}</p>`}`).join("");
  const cert = spec.cert ? `<div class="cert">${esc(spec.cert)}${spec.certAr ? `<div class="ar" style="margin-top:4px">${esc(spec.certAr)}</div>` : ""}</div>` : "";
  const foot = `<div class="foot"><div class="sign">${spec.signer ? scrawl(spec.signer.name) : ""}<div>${esc(spec.signer?.name ?? "")}${spec.signer?.role ? `<br>${esc(spec.signer.role)}` : ""}<br>${esc(spec.place ?? "")}${spec.date ? `${spec.rtl ? "، " : ", "}${esc(spec.rtl ? arDay(spec.date) : fmtDay(spec.date))}` : ""}</div></div>
    ${spec.qr ? `<div style="text-align:center;font-size:7pt;color:#6b7684"><div class="qr"></div>${esc(spec.qr)}</div>` : ""}
    ${spec.stamp ? `<div class="stamp" style="--s:${spec.stamp.color ?? i.color}">${esc(spec.stamp.text)}</div>` : ""}</div>`;
  const small = spec.small ? `<div class="small">${esc(spec.small)}</div>` : "";
  return `<!doctype html><html${spec.rtl ? ' dir="rtl" lang="ar"' : ""}><head><meta charset="utf-8"><style>${CSS}${spec.rtl ? RTL : ""}</style></head><body${spec.rtl ? ' class="rtl"' : ""} style="--c:${i.color}">${head}${title}${meta}${more}${parties}${table}${blocks}${cert}${foot}${small}</body></html>`;
}

/** Print a document to `out` (once: an existing file is kept, so a document's fingerprint doesn't change between runs). */
async function printPdf(browser, spec, out) {
  if (fs.existsSync(out)) return out;
  fs.mkdirSync(path.dirname(out), { recursive: true });
  const ctx = await browser.newContext(); const p = await ctx.newPage();
  await p.setContent(html(spec), { waitUntil: "load" });
  await p.pdf({ path: out, format: "A4", printBackground: true, margin: { top: "14mm", bottom: "16mm", left: "14mm", right: "14mm" } });
  await ctx.close();
  return out;
}

module.exports = { html, printPdf, num, fmtDay, arDay };
