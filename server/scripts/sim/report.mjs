// What the simulated runs found (test/sim-docs.ts writes one JSON line per document to SIM_OUT): for each document type
// and each upload format, the fields read right, marked for the sender to check, wrong as sure and left blank, the
// fields the sender had to type, and every field read wrong as sure with what was read and what the document states.
//
//   node scripts/sim/report.mjs <sim.jsonl> [<problems.txt>]
import fs from "node:fs";

const [file, problems] = process.argv.slice(2);
if (!file) { console.log("usage: report.mjs <sim.jsonl> [<problems.txt>]"); process.exit(2); }
const recs = fs.readFileSync(file, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l));
const pct = (a, b) => (b ? `${((100 * a) / b).toFixed(1)}%` : "–");
const by = new Map();
for (const r of recs) {
  for (const k of [`${r.type} ${r.format}`, `${r.type} all`, `all ${r.format}`, "all all"]) {
    const t = by.get(k) ?? { docs: 0, errors: 0, right: 0, flagged: 0, wrong: 0, blank: 0, typed: 0, ms: 0 };
    t.docs++; t.errors += r.error ? 1 : 0; t.right += r.right.length; t.flagged += r.flagged.length; t.wrong += r.wrong.length; t.blank += r.blank.length; t.typed += r.typed.length; t.ms += r.ms ?? 0;
    by.set(k, t);
  }
}
const walks = new Set(recs.map((r) => r.walk));
console.log(`# Simulated runs\n\n${recs.length} documents from ${walks.size} walks, each drawn from what its sender states, read by Sila's reader and laid over its form.\n`);
console.log("| Type | Format | Documents | Fields | Read right | Marked to check | Wrong as sure | Blank | Typed by the sender | Unreadable |");
console.log("|---|---|---:|---:|---:|---:|---:|---:|---:|---:|");
for (const [k, t] of [...by].sort(([a], [b]) => (a.startsWith("all") ? 1 : 0) - (b.startsWith("all") ? 1 : 0) || a.localeCompare(b))) {
  if (k.endsWith(" all") && !k.startsWith("all")) continue;
  const n = t.right + t.flagged + t.wrong + t.blank, [type, format] = k.split(" ");
  console.log(`| ${type} | ${format} | ${t.docs} | ${n} | ${pct(t.right, n)} | ${pct(t.flagged, n)} | ${t.wrong} | ${pct(t.blank, n)} | ${t.typed} | ${t.errors} |`);
}
const wrong = recs.flatMap((r) => r.wrong.map((w) => ({ ...w, type: r.type, format: r.format, path: r.path, walk: r.walk })));
console.log(`\n## Read wrong as sure (${wrong.length})\n`);
const kinds = new Map();
for (const w of wrong) { const key = `${w.type} ${w.k.replace(/^lines\.\d+\./, "lines.")}`; kinds.set(key, [...(kinds.get(key) ?? []), w]); }
for (const [key, ws] of [...kinds].sort((a, b) => b[1].length - a[1].length)) {
  console.log(`- **${key}** ×${ws.length}, e.g. read ${JSON.stringify(ws[0].read)} for ${JSON.stringify(ws[0].truth)} (${ws[0].format}: ${ws[0].path ?? ""})`);
}
const errors = recs.filter((r) => r.error);
if (errors.length) { console.log(`\n## Unreadable (${errors.length})\n`); for (const r of errors.slice(0, 20)) console.log(`- ${r.type} ${r.format}: ${r.error}`); }
const blanks = new Map();
for (const r of recs) for (const b of r.blank) { const key = `${r.type} ${b.replace(/^lines\.\d+\./, "lines.")} (${r.format})`; blanks.set(key, (blanks.get(key) ?? 0) + 1); }
console.log(`\n## Most often left blank\n`);
for (const [k, n] of [...blanks].sort((a, b) => b[1] - a[1]).slice(0, 25)) console.log(`- ${k} ×${n}`);
if (problems && fs.existsSync(problems)) {
  const ps = fs.readFileSync(problems, "utf8").split("\n").filter(Boolean);
  console.log(`\n## What the walks found (${ps.length})\n`);
  const k = new Map();
  for (const p of ps) { const x = p.replace(/^[^|]*\|\s*/, "").replace(/\d+/g, "#"); k.set(x, (k.get(x) ?? 0) + 1); }
  for (const [x, n] of [...k].sort((a, b) => b[1] - a[1]).slice(0, 40)) console.log(`- ×${n} ${x}`);
}
