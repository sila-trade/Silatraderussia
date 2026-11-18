#!/usr/bin/env node
// Deploys one commit to Render, and only a commit whose release run passed: every job of .github/workflows/ci.yml green
// on it. A push runs the quick checks only, the jobs it leaves out reported as skipped; the release run (started by
// hand, Run workflow) runs them all. A commit that changed only what CI skips (its paths-ignore: docs, notes) stands on
// the nearest commit before it that CI ran. GitHub is read with `gh api`; Render with RENDER_API_KEY, and RENDER_SERVICES names the services to deploy as
// name=service-id pairs ("sila=srv-…,sanad=srv-…").
//
//   node scripts/deploy.mjs <commit> [--wait] [name…]
//
// --wait waits for a CI run still going instead of refusing; names pick some of RENDER_SERVICES (all by default). The
// sign-in service ("signin=srv-…") deploys only when infra/keycloak changed since the commit it runs.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const args = process.argv.slice(2);
const wait = args.includes("--wait");
const [commit, ...names] = args.filter((a) => a !== "--wait");
const stop = (m) => { console.error(m); process.exit(1); };
if (!commit) stop("Usage: node scripts/deploy.mjs <commit> [--wait] [name…]");

const git = (...a) => execFileSync("git", a, { encoding: "utf8" }).trim();
const gh = (path) => JSON.parse(execFileSync("gh", ["api", path], { encoding: "utf8", maxBuffer: 1 << 26 }));
const sleep = (s) => new Promise((r) => setTimeout(r, s * 1000));

// the jobs a commit must pass, and the paths that start no run, as ci.yml has them
const ci = readFileSync(new URL("../.github/workflows/ci.yml", import.meta.url), "utf8");
const jobs = [...ci.slice(ci.indexOf("\njobs:")).matchAll(/^ {2}([a-z][\w-]*):\s*$/gm)].map((m) => m[1]);
const ignore = JSON.parse(/push:[\s\S]*?paths-ignore:\s*(\[[^\]]*\])/.exec(ci)?.[1] ?? "[]");
const skipped = (file) => ignore.some((g) => g.startsWith("**/*") ? file.endsWith(g.slice(4)) : g.endsWith("/**") ? file.startsWith(g.slice(0, -2)) : file === g);
if (!jobs.length) stop("No jobs found in ci.yml");
/** A check run of this job: the job itself, or one of its matrix's parts ("live (features)"). */
const ofJob = (name, job) => name === job || name.startsWith(`${job} (`);

// (GH_REPO names it where origin still has the repository's old address: GitHub redirects a moved repository, and the
// session proxy refuses the redirect)
const repo = process.env.GH_REPO || (/github\.com[/:]([^/]+\/[^/.]+)/.exec(git("remote", "get-url", "origin"))?.[1] ?? stop("origin is not a GitHub repository"));
const sha = git("rev-parse", `${commit}^{commit}`);

/** The commit whose CI run decides this one's: itself, or the nearest before it when only skipped paths changed since. */
function judged(start) {
  for (let c = start; ; c = git("rev-parse", `${c}^`)) {
    const runs = gh(`repos/${repo}/commits/${c}/check-runs?per_page=100`).check_runs.filter((r) => r.app?.slug === "github-actions" && jobs.some((j) => ofJob(r.name, j)));
    if (runs.length) return { c, runs };
    const changed = git("diff", "--name-only", `${c}^`, c).split("\n").filter(Boolean);
    if (!changed.every(skipped)) stop(`CI has not run on ${c.slice(0, 7)}: push it to a branch CI runs on (ci.yml) first`);
  }
}

for (;;) {
  const { c, runs } = judged(sha);
  // the latest run of each job on that commit (a job a push's quick checks left out doesn't count as run)
  const last = new Map();
  for (const r of runs.filter((x) => x.conclusion !== "skipped")) if (!last.has(r.name) || last.get(r.name).started_at < r.started_at) last.set(r.name, r);
  const missing = jobs.filter((j) => ![...last.keys()].some((n) => ofJob(n, j)));
  const going = [...last.values()].filter((r) => r.status !== "completed");
  const failed = [...last.values()].filter((r) => r.status === "completed" && r.conclusion !== "success");
  const on = c === sha ? sha.slice(0, 7) : `${c.slice(0, 7)} (${sha.slice(0, 7)} changed only what CI skips)`;
  if (failed.length) stop(`CI failed on ${on}: ${failed.map((r) => `${r.name} ${r.conclusion}`).join(", ")}. Not deployed.`);
  if (!going.length && !missing.length) { console.log(`CI passed on ${on}: ${jobs.join(", ")}`); break; }
  if (!going.length) stop(`The release run hasn't run on ${on} (${missing.join(", ")}): start CI by hand on its branch (Run workflow, release ticked). Not deployed.`);
  if (!wait) stop(`CI is still running on ${on} (${going.map((r) => r.name).join(", ")}). Not deployed; --wait waits for it.`);
  await sleep(60);
}

const key = process.env.RENDER_API_KEY ?? stop("RENDER_API_KEY is not set");
const services = Object.fromEntries((process.env.RENDER_SERVICES ?? "").split(",").filter(Boolean).map((p) => p.split("=").map((x) => x.trim())));
const chosen = names.length ? names : Object.keys(services);
if (!chosen.length) stop("RENDER_SERVICES is not set");
for (const n of chosen) if (!services[n]) stop(`${n} is not in RENDER_SERVICES`);

async function render(method, path, body) {
  const r = await fetch(`https://api.render.com/v1${path}`, { method, headers: { authorization: `Bearer ${key}`, accept: "application/json", "content-type": "application/json" }, body: body && JSON.stringify(body) });
  if (!r.ok) throw new Error(`Render ${method} ${path}: ${r.status} ${await r.text()}`);
  return r.status === 204 ? {} : r.json();
}

// a service built from one folder (the sign-in service, Keycloak, from infra/keycloak) goes with a release only when its
// folder changed since the commit it runs: a theme's wording or the realm reaches people with the release that carries
// it, and the sign-in isn't restarted for nothing
const FOLDER = { signin: "infra/keycloak" };
async function unchanged(n) {
  const dir = FOLDER[n];
  if (!dir) return false;
  const live = (await render("GET", `/services/${services[n]}/deploys?limit=20`)).map((x) => x.deploy).find((d) => d.status === "live")?.commit?.id;
  if (!live) return false;
  try { return git("diff", "--name-only", live, sha, "--", dir) === "" && (console.log(`${n}: ${dir} unchanged since ${live.slice(0, 7)}, not deployed`), true); }
  catch { return false; } // (its commit isn't here: deployed)
}
const started = {};
for (const n of chosen) if (!(await unchanged(n))) started[n] = (await render("POST", `/services/${services[n]}/deploys`, { commitId: sha })).id;
console.log(`Deploying ${sha.slice(0, 7)}: ${Object.keys(started).join(", ") || "nothing"}`);
const done = new Set(["live", "build_failed", "update_failed", "canceled", "deactivated", "pre_deploy_failed"]);
const left = new Set(Object.keys(started));
let bad = false;
for (let i = 0; i < 120 && left.size; i++) {
  for (const n of [...left]) {
    const st = await render("GET", `/services/${services[n]}/deploys/${started[n]}`).then((d) => d.status, () => "unknown");
    if (done.has(st)) { console.log(`${n} ${st}`); left.delete(n); bad ||= st !== "live"; }
  }
  if (left.size) await sleep(20);
}
for (const n of left) console.log(`${n} still deploying`);
process.exit(bad || left.size ? 1 : 0);
