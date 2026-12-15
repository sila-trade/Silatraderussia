#!/usr/bin/env node
// The floor under what the core tests reach in the rules core (docs/build/COVERAGE.md): statements, branches and
// functions covered in each rules file, read from a v8 coverage run of the core lane (its walks quick: coverage on every
// walk with its screens checked takes hours), against the floor in coverage-floor.json. A change that stops the tests
// reaching something fails here, naming the file and the measure; a rise is the new floor to write down.
//   node scripts/test.mjs core --coverage.enabled --coverage.provider=v8 --coverage.allowExternal \
//     "--coverage.include=**/web/src/lib/sila/**" --coverage.reporter=json --coverage.reportsDirectory=/tmp/cov
//   node scripts/coverage-floor.mjs /tmp/cov            the numbers, and a failure under the floor
//   node scripts/coverage-floor.mjs /tmp/cov --write    the numbers become the floor (less half a point)
//   node scripts/coverage-floor.mjs /tmp/cov --add      a file without a floor yet gets one; the others keep theirs
// Every file of the rules core has a floor (audit SR-12): one the run reaches without a floor fails, as one under it does.
import { readFileSync, writeFileSync } from "node:fs";

const dir = process.argv[2] ?? "/tmp/cov";
const write = process.argv.includes("--write"), add = process.argv.includes("--add");
const floorFile = new URL("./coverage-floor.json", import.meta.url);
const cov = JSON.parse(readFileSync(`${dir}/coverage-final.json`, "utf8"));
// (every file of the rules core, by its path under web/src/lib/sila; the run lists each it loads)
const inCore = (k) => k.split("/lib/sila/")[1];
const FILES = Object.keys(cov).map(inCore).filter(Boolean).sort();

const pct = (hit, all) => (all ? Math.floor((1000 * hit) / all) / 10 : 100);
const now = {};
const sum = { s: [0, 0], b: [0, 0], f: [0, 0] };
for (const name of FILES) {
  const key = Object.keys(cov).find((k) => inCore(k) === name);
  if (!key) { now[name] = null; continue; }
  const f = cov[key];
  const s = Object.values(f.s), b = Object.values(f.b).flat(), fn = Object.values(f.f);
  const m = { s: [s.filter(Boolean).length, s.length], b: [b.filter(Boolean).length, b.length], f: [fn.filter(Boolean).length, fn.length] };
  for (const k of ["s", "b", "f"]) { sum[k][0] += m[k][0]; sum[k][1] += m[k][1]; }
  now[name] = { statements: pct(...m.s), branches: pct(...m.b), functions: pct(...m.f) };
}
now.all = { statements: pct(...sum.s), branches: pct(...sum.b), functions: pct(...sum.f) };

const lessHalf = (v) => Object.fromEntries(Object.entries(v).map(([m, x]) => [m, Math.max(0, Math.round((x - 0.5) * 10) / 10)]));
if (write || add) {
  const was = add ? JSON.parse(readFileSync(floorFile, "utf8")) : {};
  const floor = Object.fromEntries(Object.entries(now).filter(([, v]) => v).map(([k, v]) => [k, was[k] && k !== "all" ? was[k] : lessHalf(v)]));
  writeFileSync(floorFile, `${JSON.stringify(Object.fromEntries(Object.entries(floor).sort(([a], [b]) => (a === "all") - (b === "all") || a.localeCompare(b))), null, 1)}\n`);
  console.log(add ? "floor written for the files without one" : "floor written");
}
const floor = JSON.parse(readFileSync(floorFile, "utf8"));
const under = [];
console.log("file                                     statements  branches  functions   (floor)");
for (const [name, v] of Object.entries(now)) {
  const fl = floor[name];
  if (!v) { under.push(`${name}: not in the coverage run`); continue; }
  console.log(`${name.padEnd(40)} ${String(v.statements).padStart(10)} ${String(v.branches).padStart(9)} ${String(v.functions).padStart(10)}   (${fl ? `${fl.statements} / ${fl.branches} / ${fl.functions}` : "none"})`);
  if (!fl) under.push(`${name}: no floor (scripts/coverage-floor.mjs --add)`);
  else for (const m of ["statements", "branches", "functions"]) if (v[m] < fl[m]) under.push(`${name}: ${m} ${v[m]} %, under the floor of ${fl[m]} %`);
}
// (a file with a floor the run no longer reaches: gone from the rules core, its floor goes too; else the tests lost it)
for (const name of Object.keys(floor)) if (!(name in now)) under.push(`${name}: not in the coverage run`);
if (under.length) { console.log(`\nUnder the floor:\n${under.map((x) => `- ${x}`).join("\n")}`); process.exit(1); }
console.log("\nEvery file at or over its floor.");
