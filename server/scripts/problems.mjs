// Every problem the walks found, by kind (journeys.test.ts writes each as "<walk> | <step>: <problem>" to PROBLEMS_OUT):
// what a failed release run found, all of it at once, each kind once with how many walks hit it and one of them, so
// one run is fixed in one go (the owner, 11 November: "surface all errors at once").
//   node scripts/problems.mjs <file>
import { existsSync, readFileSync } from "node:fs";

const file = process.argv[2];
if (!file || !existsSync(file)) { console.log("No problems written (the walks failed before any check, or passed)."); process.exit(0); }
const lines = readFileSync(file, "utf8").split("\n").filter(Boolean);
// (a kind: the problem with its quoted words, names' possessives, dates and numbers set aside, after the step it came at)
const kindOf = (p) => p.replace(/^[^|]*\| /, "").replace(/^[^:]*: [^:]*: /, "")
  .replace(/"(?:[^"\\]|\\.)*"/g, "\"…\"").replace(/\b\d{1,2} \S+ \d{4}\b/g, "<day>").replace(/\d+/g, "#")
  .replace(/^[A-Z][\w.,'&-]*(?: [A-Z][\w.,'&-]*)*('s?|')? /, "<party>$1 ").slice(0, 220);
const kinds = new Map();
for (const l of lines) { const k = kindOf(l); const x = kinds.get(k); if (x) { x.n++; x.walks.add(l.split(" | ")[0]); } else kinds.set(k, { n: 1, walks: new Set([l.split(" | ")[0]]), example: l }); }
const sorted = [...kinds.entries()].sort((a, b) => b[1].walks.size - a[1].walks.size);
console.log(`${lines.length} problems in ${new Set(lines.map((l) => l.split(" | ")[0])).size} walks, of ${sorted.length} kinds:\n`);
for (const [k, x] of sorted) console.log(`── ${x.walks.size} walks, ${x.n} times: ${k}\n   e.g. ${x.example.slice(0, 900)}\n`);
