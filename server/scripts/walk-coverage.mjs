#!/usr/bin/env node
// What the walks never reach in the rules core: every step a party can be told that no walk showed (plan.ts), every
// command and every branch of one that no walk took (actions.ts), and the same for the other rules files named.
//   node scripts/walk-coverage.mjs            run the walks with coverage (every step's screens checked), then report
//   node scripts/walk-coverage.mjs --report   report on the last run only
//   node scripts/walk-coverage.mjs --report plan.ts bank.ts   only these files
// The report goes to stdout and to <dir>/walk-coverage.md (dir: WALK_COVERAGE, default /tmp/walk-coverage).
import { spawnSync } from "node:child_process";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";

const here = new URL("..", import.meta.url).pathname;
const dir = process.env.WALK_COVERAGE ?? "/tmp/walk-coverage";
const args = process.argv.slice(2);
const only = args.filter((a) => !a.startsWith("--"));
if (!args.includes("--report")) {
  const walks = readdirSync(`${here}test`).filter((f) => /^journeys.*\.test\.ts$/.test(f)).map((f) => `test/${f}`);
  const r = spawnSync("npx", ["vitest", "run", ...walks, "--fileParallelism", "--coverage.enabled", "--coverage.provider=v8", "--coverage.allowExternal",
    "--coverage.include=**/web/src/lib/sila/**", "--coverage.reporter=json", "--coverage.reportOnFailure", `--coverage.reportsDirectory=${dir}`], { cwd: here, stdio: "inherit", env: { ...process.env, SILA_WALKS: "full" } });
  if (r.status !== 0) console.log("(some walks failed: the report still shows what they reached)");
}

const cov = JSON.parse(readFileSync(`${dir}/coverage-final.json`, "utf8"));
const FILES = only.length ? only : ["actions.ts", "plan.ts", "policy.ts", "bank.ts", "procedure.ts", "agency.ts", "view.ts", "engine.ts", "parties.ts", "credit.ts", "originals.ts", "review.ts"];
const out = [];
for (const name of FILES) {
  const key = Object.keys(cov).find((k) => k.endsWith(`/lib/sila/${name}`));
  if (!key) continue;
  const f = cov[key], src = readFileSync(key, "utf8").split("\n");
  // the functions, innermost last, to say where each line is
  const fns = Object.entries(f.fnMap).map(([id, fn]) => ({ name: fn.name, from: fn.loc.start.line, to: fn.loc.end.line, hits: f.f[id] }));
  const where = (line) => fns.filter((x) => x.from <= line && line <= x.to && !/^\(anonymous/.test(x.name)).sort((a, b) => (b.from - a.from))[0]?.name ?? "(top)";
  const lines = new Set();
  for (const [id, st] of Object.entries(f.statementMap)) if (!f.s[id]) for (let l = st.start.line; l <= st.end.line; l++) lines.add(l);
  // a branch never taken: its first line
  const branches = [];
  for (const [id, br] of Object.entries(f.branchMap)) f.b[id].forEach((n, i) => { if (!n && br.locations[i]?.start?.line) branches.push(br.locations[i].start.line); });
  const never = fns.filter((x) => !x.hits && !/^\(anonymous/.test(x.name));
  out.push(`## ${name}`, "", `${never.length} functions never called: ${never.map((x) => `${x.name}:${x.from}`).join(", ") || "none"}`, "");
  const steps = [...lines].filter((l) => /title:/.test(src[l - 1] ?? "")).sort((a, b) => a - b);
  if (name === "plan.ts") { out.push(`${steps.length} steps never shown:`, ...steps.map((l) => `- ${l} (${where(l)}): ${src[l - 1].trim().slice(0, 200)}`), ""); }
  const byFn = new Map();
  for (const l of [...new Set([...lines, ...branches])].sort((a, b) => a - b)) {
    const w = where(l);
    if (never.some((x) => x.name === w)) continue;
    if (!byFn.has(w)) byFn.set(w, []);
    byFn.get(w).push(l);
  }
  out.push(`lines and branches never reached, by function (${[...byFn.values()].flat().length}):`);
  for (const [w, ls] of byFn) out.push(`- ${w}: ${ls.map((l) => `${l} \`${(src[l - 1] ?? "").trim().slice(0, 110)}\``).join(" · ")}`);
  out.push("");
}
writeFileSync(`${dir}/walk-coverage.md`, out.join("\n"));
console.log(out.join("\n"));
