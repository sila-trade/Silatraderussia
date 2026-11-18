#!/usr/bin/env node
// The floor under what the core tests reach in the rules core (docs/build/COVERAGE.md): statements, branches and
// functions covered in each rules file, read from a v8 coverage run of the core lane (its walks quick: coverage on every
// walk with its screens checked takes hours), against the floor in coverage-floor.json. A change that stops the tests
// reaching something fails here, naming the file and the measure; a rise is the new floor to write down.
//   node scripts/test.mjs core --coverage.enabled --coverage.provider=v8 --coverage.allowExternal \
//     "--coverage.include=**/web/src/lib/sila/**" --coverage.reporter=json --coverage.reportsDirectory=/tmp/cov
//   node scripts/coverage-floor.mjs /tmp/cov            the numbers, and a failure under the floor
//   node scripts/coverage-floor.mjs /tmp/cov --write    the numbers become the floor (less half a point)
import { readFileSync, writeFileSync } from "node:fs";

const dir = process.argv[2] ?? "/tmp/cov";
const write = process.argv.includes("--write");
const floorFile = new URL("./coverage-floor.json", import.meta.url);
const cov = JSON.parse(readFileSync(`${dir}/coverage-final.json`, "utf8"));
const FILES = ["actions.ts", "plan.ts", "policy.ts", "bank.ts", "procedure.ts", "agency.ts", "view.ts", "engine.ts", "parties.ts", "credit.ts", "originals.ts", "review.ts"];

const pct = (hit, all) => (all ? Math.floor((1000 * hit) / all) / 10 : 100);
const now = {};
const sum = { s: [0, 0], b: [0, 0], f: [0, 0] };
for (const name of FILES) {
  const key = Object.keys(cov).find((k) => k.endsWith(`/lib/sila/${name}`));
  if (!key) { now[name] = null; continue; }
  const f = cov[key];
  const s = Object.values(f.s), b = Object.values(f.b).flat(), fn = Object.values(f.f);
  const m = { s: [s.filter(Boolean).length, s.length], b: [b.filter(Boolean).length, b.length], f: [fn.filter(Boolean).length, fn.length] };
  for (const k of ["s", "b", "f"]) { sum[k][0] += m[k][0]; sum[k][1] += m[k][1]; }
  now[name] = { statements: pct(...m.s), branches: pct(...m.b), functions: pct(...m.f) };
}
now.all = { statements: pct(...sum.s), branches: pct(...sum.b), functions: pct(...sum.f) };

if (write) {
  const floor = Object.fromEntries(Object.entries(now).filter(([, v]) => v).map(([k, v]) => [k, Object.fromEntries(Object.entries(v).map(([m, x]) => [m, Math.max(0, Math.round((x - 0.5) * 10) / 10)]))]));
  writeFileSync(floorFile, `${JSON.stringify(floor, null, 1)}\n`);
  console.log("floor written");
}
const floor = JSON.parse(readFileSync(floorFile, "utf8"));
const under = [];
console.log("file                 statements  branches  functions   (floor)");
for (const [name, v] of Object.entries(now)) {
  const fl = floor[name];
  if (!v) { under.push(`${name}: not in the coverage run`); continue; }
  console.log(`${name.padEnd(20)} ${String(v.statements).padStart(10)} ${String(v.branches).padStart(9)} ${String(v.functions).padStart(10)}   (${fl ? `${fl.statements} / ${fl.branches} / ${fl.functions}` : "none"})`);
  if (fl) for (const m of ["statements", "branches", "functions"]) if (v[m] < fl[m]) under.push(`${name}: ${m} ${v[m]} %, under the floor of ${fl[m]} %`);
}
if (under.length) { console.log(`\nUnder the floor:\n${under.map((x) => `- ${x}`).join("\n")}`); process.exit(1); }
console.log("\nEvery file at or over its floor.");
