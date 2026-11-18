#!/usr/bin/env node
// The phrasebook: every sentence each party reads about a file, at every step of the walks, in English and Arabic, from
// the walks' record of what each party is told (server/test/journeys.test.ts SAME_OUT). Names, dates, amounts and
// references are blanks, each company's name by the part it plays on the file; each sentence once, with how many walks
// say it and the step of one.
//   SILA_WALKS=quick SAME_OUT=/tmp/same node scripts/test.mjs core   (or the walk files alone)
//   node scripts/phrasebook.mjs /tmp/same phrasebook.html
// The same walks run with every company under another name (SILA_CAST=other) read the same, names aside: compare the
// two records with `node scripts/phrasebook.mjs --same <dir> <other dir>`.
import fs from "node:fs";
import path from "node:path";

// what a walk makes up as it goes: the ids of the companies and people it adds, the references of its sets, files and acts
const RND = /\b(?:(?:p-)?org-[a-z0-9]{8,20}|p-[a-z0-9]{8,20}|[a-z]+-(?=[a-z0-9]*\d)[a-z0-9]{8,14}|(?=[A-Z0-9]*[A-Z])[A-Z0-9]{9,14}|[A-Z]{2,5}(?:-[A-Z0-9]{1,6})*-\d+)\b/g;
const DATE = { en: /\b\d{1,2} (?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]* \d{4}\b/g, ar: /\b\d{1,2} (?:يناير|فبراير|مارس|أبريل|مايو|يونيو|يوليو|أغسطس|سبتمبر|أكتوبر|نوفمبر|ديسمبر) \d{4}\b/g };
const NUM = /(?<![\w‹])\d[\d,]*(?:\.\d+)?(?![\w›])/g;
const ROLE_AR = { importer: "المستورد", broker: "المخلّص", seller: "المورد", "other supplier": "مورد آخر", forwarder: "وكيل الشحن", "importer's bank": "بنك المستورد", "seller's bank": "بنك المورد", "shipping agent": "الوكيل الملاحي", line: "الناقل", customs: "الجمارك" };
const FIXED = { sila: ["Sila", "صلة"], kgac: ["Customs", "الجمارك"] };

const records = (dir) => fs.readdirSync(dir).filter((f) => f.endsWith(".jsonl")).sort().map((f) => ({ walk: f.replace(/\.jsonl$/, ""), lines: fs.readFileSync(path.join(dir, f), "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l)) }));
/** generated ids and references, numbered as they first appear in the walk: the same walk numbers them the same */
const canon = (lines) => { const seen = new Map(); return lines.map((x) => ({ ...x, text: x.text.replace(RND, (k) => { if (!seen.has(k)) seen.set(k, `<id${seen.size + 1}>`); return seen.get(k); }) })); };

if (process.argv[2] === "--same") {
  const [a, b] = [records(process.argv[3]), records(process.argv[4])];
  const other = new Map(b.map((w) => [w.walk, canon(w.lines)]));
  let same = 0, diff = 0;
  for (const w of a) {
    const x = canon(w.lines), y = other.get(w.walk);
    if (!y) { console.log(`only in the first: ${w.walk}`); continue; }
    const i = x.findIndex((l, k) => !y[k] || l.text !== y[k].text || l.part !== y[k].part || l.role !== y[k].role);
    if (i < 0 && x.length === y.length) { same++; continue; }
    diff++;
    if (diff <= 20) console.log(`${w.walk}, step ${x[i]?.step ?? y[i]?.step}, ${x[i]?.role ?? y[i]?.role} (${x[i]?.part ?? y[i]?.part}):\n  ${(x[i]?.text ?? "(nothing)").slice(0, 400)}\n  ${(y[i]?.text ?? "(nothing)").slice(0, 400)}`);
  }
  console.log(`${a.length} walks compared: ${same} read the same in every sentence, ${diff} don't`);
  process.exit(diff ? 1 : 0);
}

const [dir, out] = process.argv.slice(2);
if (!dir || !out) { console.log("usage: node scripts/phrasebook.mjs <SAME_OUT dir> <out.html> | --same <dir> <other dir>"); process.exit(2); }
const blanks = (t, cast, lang) => t
  .replace(/\{([^{}]+)\}/g, (_, id) => { const role = cast[`{${id}}`]; const w = lang === "en" ? role ?? FIXED[id]?.[0] ?? (id.startsWith("p-") ? "person" : "company") : (role && ROLE_AR[role]) ?? FIXED[id]?.[1] ?? (id.startsWith("p-") ? "الشخص" : "الشركة"); return `‹${w}›`; })
  .replace(RND, "‹ref›").replace(DATE[lang], "‹date›").replace(NUM, "‹n›");
/** the sentences of one record, English beside Arabic */
const pairs = (part, v) => (part === "plan" ? [0, 1, 2, 3].map((i) => [v[0][i], v[0][i + 4]]) : part === "notice" || part === "mail" ? [[v[0], v[2]], [v[1], v[3]]] : v).filter(([en, ar]) => en || ar);
const book = new Map();
const walks = records(dir);
for (const { walk, lines } of walks) {
  let cast = {}, where = "";
  for (const x of lines) {
    if (x.part === "cast") { cast = JSON.parse(x.text); continue; }
    if (x.part === "step") { where = x.text; continue; }
    const [kind, screen = ""] = x.part.split(/:(.*)/s);
    for (const [en = "", ar = ""] of pairs(kind, JSON.parse(x.text))) {
      const k = JSON.stringify([x.role, kind, screen, blanks(en, cast, "en"), blanks(ar, cast, "ar")]);
      const e = book.get(k) ?? { walks: new Set(), example: blanks(where, cast, "en") };
      e.walks.add(walk); book.set(k, e);
    }
  }
}
const ROLES = ["importer", "broker", "seller", "other supplier", "forwarder", "importer's bank", "seller's bank", "shipping agent", "line", "customs"];
const KIND = { plan: "Its step", screen: "Its screens", notice: "Notices", mail: "E-mails" };
const esc = (t) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const mark = (t) => esc(t).replace(/‹([^›]*)›/g, '<span class="slot">‹$1›</span>');
const up = (t) => t[0].toUpperCase() + t.slice(1);
const byRole = new Map();
for (const [k, e] of book) { const [role, kind, screen, en, ar] = JSON.parse(k); if (!byRole.has(role)) byRole.set(role, []); byRole.get(role).push({ kind, screen, en, ar, ...e }); }
const roles = [...ROLES.filter((r) => byRole.has(r)), ...[...byRole.keys()].filter((r) => !ROLES.includes(r)).sort()];
const html = [`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Sila phrasebook</title>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600&family=IBM+Plex+Sans+Arabic:wght@400;600&display=swap" rel="stylesheet">
<style>
:root{--bg:#f6f9fc;--card:#fff;--fg:#14202e;--muted:#5b6b7d;--line:#dbe4ee;--accent:#1f6fb2}
body{margin:0;background:var(--bg);color:var(--fg);font:14px/1.5 Inter,system-ui,sans-serif}
main{max-width:1180px;margin:0 auto;padding:24px 16px 64px} h1{font-size:24px;font-weight:600;margin:0 0 6px} .lead{color:var(--muted);margin:0 0 20px;max-width:820px}
details.role{background:var(--card);border:1px solid var(--line);border-radius:10px;margin:10px 0} details.role>summary{padding:12px 16px;font-weight:600;font-size:16px;cursor:pointer}
details.part{border-top:1px solid var(--line)} details.part>summary{padding:10px 16px;font-weight:600;cursor:pointer}
details.scr{margin:0 16px 8px;border:1px solid var(--line);border-radius:8px} details.scr>summary{padding:8px 12px;cursor:pointer}
.count{color:var(--muted);font-weight:400;margin-inline-start:6px} table{width:100%;border-collapse:collapse;table-layout:fixed}
td{vertical-align:top;padding:8px 12px;border-top:1px solid var(--line);word-wrap:break-word} td.ar{font-family:"IBM Plex Sans Arabic",sans-serif;direction:rtl;text-align:right}
td.meta{color:var(--muted);font-size:12px;width:22%} .slot{color:var(--accent);font-weight:600}
@media (max-width:760px){td{display:block;width:auto!important} td.meta{border-top:0;padding-top:0}}
</style></head><body><main><h1>Sila phrasebook</h1>
<p class="lead">Every sentence each party reads about a file, at every step of the ${walks.length} walks, in English and Arabic. Names, dates, amounts and references are blanks (in blue), each name by the part its company plays.</p>`];
for (const role of roles) {
  const items = byRole.get(role);
  html.push(`<details class="role"><summary>${esc(up(role))}<span class="count">${items.length} sentences</span></summary>`);
  for (const kind of Object.keys(KIND)) {
    const ks = items.filter((x) => x.kind === kind);
    if (!ks.length) continue;
    html.push(`<details class="part"><summary>${KIND[kind]}<span class="count">${ks.length}</span></summary>`);
    const screens = [...new Set(ks.map((x) => x.screen))].sort();
    for (const screen of screens) {
      const g = ks.filter((x) => x.screen === screen).sort((x, y) => y.walks.size - x.walks.size);
      if (screen) html.push(`<details class="scr"><summary>${esc(up(screen))}<span class="count">${g.length}</span></summary>`);
      html.push("<table>", ...g.map((x) => `<tr><td>${mark(x.en)}</td><td class="ar" lang="ar">${mark(x.ar)}</td><td class="meta">${x.walks.size} walk${x.walks.size === 1 ? "" : "s"} · e.g. ${esc(x.example.slice(0, 90))}</td></tr>`), "</table>");
      if (screen) html.push("</details>");
    }
    html.push("</details>");
  }
  html.push("</details>");
}
html.push("</main></body></html>");
fs.writeFileSync(out, html.join("\n"));
console.log(`${book.size} sentences, ${walks.length} walks: ${out}`);
