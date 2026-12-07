// Sila's alerts (compose.yaml, docs/architecture/ARCHITECTURE.md §19), watched from outside the app every
// MONITOR_EVERY_SECONDS:
//   web        every web instance the stack runs (WEB_EXPECTED) answers /api/health
//   jobs       the background work keeps up (/api/health/jobs names what is stuck)
//   signin     Keycloak is ready
//   errors     server errors stay under 2% of the requests through the front end over the last five minutes
//   backup     last night's backup finished within 26 hours, in BACKUP_MAX_MINUTES at most (30: past it, documents move
//              out of the database to object storage, ARCHITECTURE.md §19, A11)
//   offsite    the backups are copied off the host (BACKUP_SYNC), and the last copy worked
//   drill      the restore drill (backup/drill.sh) ran within DRILL_MAX_DAYS (35): a backup no one has restored is
//              not yet one (QA AR-08)
// A check that goes wrong is posted to ALERT_WEBHOOK once (a Slack-style {"text": …} body, which most alerting tools
// take), again every hour while it stays wrong, and once more when it is right again. Every look is a JSON line in the
// log. Nothing is posted in the first MONITOR_GRACE_SECONDS after a start (180). No dependencies: Node's own fetch and DNS.
import { lookup } from "node:dns/promises";
import { readFile } from "node:fs/promises";

const EVERY = Number(process.env.MONITOR_EVERY_SECONDS || 60) * 1000;
const NAME = process.env.ALERT_NAME || "Sila";
const HOOK = process.env.ALERT_WEBHOOK || "";
const REPEAT = 60 * 60 * 1000;
// what goes wrong in the first minutes after a start (the stack coming up, a deploy) is logged, not posted
const GRACE = Number(process.env.MONITOR_GRACE_SECONDS ?? 180) * 1000, STARTED = Date.now();
const state = new Map(); // check → { ok, since, told }
const samples = []; // { at, total, errors } from the front end's counts

const get = async (url, ms = 10_000) => {
  const r = await fetch(url, { signal: AbortSignal.timeout(ms) });
  return { status: r.status, text: await r.text() };
};
const log = (o) => console.log(JSON.stringify({ time: new Date().toISOString(), service: "monitor", ...o }));

async function post(text) {
  if (Date.now() - STARTED < GRACE) return log({ alert: text, sent: false, why: "starting" });
  if (!HOOK) return log({ alert: text, sent: false, why: "no ALERT_WEBHOOK" });
  try { const r = await fetch(HOOK, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text }), signal: AbortSignal.timeout(10_000) }); log({ alert: text, sent: r.ok, status: r.status }); }
  catch (e) { log({ alert: text, sent: false, why: e.message }); }
}

/** each web instance by its own address: one down among two still serves, but is told */
async function web() {
  const ips = (await lookup("web", { all: true }).catch(() => [])).map((a) => a.address);
  // (a stopped instance drops out of the stack's DNS: it shows as one fewer than the stack runs)
  const expected = Number(process.env.WEB_EXPECTED || 1);
  if (ips.length < expected) return [false, `${ips.length} of ${expected} web instances running`];
  const down = [];
  for (const ip of ips) { const r = await get(`http://${ip}:8080/api/health`).catch((e) => ({ status: 0, text: e.message })); if (r.status !== 200) down.push(`${ip} (${r.status || r.text})`); }
  return [down.length === 0, down.length ? `${down.length} of ${ips.length} not answering: ${down.join(", ")}` : `${ips.length} answering`];
}
async function jobs() {
  const r = await get("http://web:8080/api/health/jobs", 40_000);
  if (r.status === 200) return [true, "keeping up"];
  try { return [false, `stuck: ${JSON.parse(r.text).stuck.join(", ")}`]; } catch { return [false, `answered ${r.status}`]; }
}
async function signin() {
  const r = await get("http://keycloak:9000/health/ready");
  return [r.status === 200, r.status === 200 ? "ready" : `answered ${r.status}`];
}
/** the share of 5xx among the front end's responses over the last five minutes (Caddy's own counts) */
async function errors() {
  const r = await get("http://proxy:9180/metrics");
  if (r.status !== 200) return [false, `the front end's counts answered ${r.status}`];
  const m = r.text;
  let total = 0, errors = 0;
  for (const line of m.split("\n")) {
    const x = /^caddy_http_request_duration_seconds_count\{(.*)\} (\d+(?:\.\d+)?(?:e\+\d+)?)$/.exec(line);
    if (!x) continue;
    const n = Number(x[2]), code = /code="(\d+)"/.exec(x[1])?.[1] ?? "";
    total += n; if (code.startsWith("5")) errors += n;
  }
  const now = Date.now();
  samples.push({ at: now, total, errors });
  while (samples.length > 1 && now - samples[1].at >= 5 * 60_000) samples.shift();
  const first = samples[0], requests = total - first.total, failed = errors - first.errors;
  const share = requests > 0 ? failed / requests : 0;
  return [requests < 20 || share < 0.02, `${failed} of ${requests} requests failed with a server error in the last ${Math.round((now - first.at) / 60_000)} min`];
}
const json = async (path) => JSON.parse(await readFile(path, "utf8").catch(() => "null"));
async function backup() {
  const last = await json("/backups/last.json");
  if (!last) return [true, "no backup yet"];
  const hours = (Date.now() - Date.parse(last.at)) / 3_600_000, minutes = Math.round(last.seconds / 60);
  const max = Number(process.env.BACKUP_MAX_MINUTES || 30);
  if (hours >= 26) return [false, `last backup ${Math.round(hours)} h ago`];
  return [minutes <= max, minutes <= max ? `last backup ${Math.round(hours)} h ago, in ${minutes} min`
    : `last backup took ${minutes} min, more than ${max}: documents to move out of the database to object storage`];
}
async function offsite() {
  const [last, sync] = [await json("/backups/last.json"), await json("/backups/sync.json")];
  if (!last) return [true, "no backup yet"];
  if (!sync) return [false, "the backups are not copied off the host (BACKUP_SYNC is not set)"];
  return [sync.ok, sync.ok ? `copied off the host at ${sync.at}` : `copying the backups off the host failed at ${sync.at}`];
}

async function drill() {
  const [last, done] = [await json("/backups/last.json"), await json("/backups/drill.json")];
  if (!last) return [true, "no backup yet"];
  const max = Number(process.env.DRILL_MAX_DAYS || 35);
  if (!done) return [false, "no restore drill on record: ./backup/drill.sh"];
  const days = Math.floor((Date.now() - Date.parse(done.at)) / 86_400_000);
  return [days <= max, days <= max ? `restored ${days} d ago, in ${done.export.seconds} s and ${done.recovered.seconds} s`
    : `the last restore drill was ${days} d ago, more than ${max}: ./backup/drill.sh`];
}

const CHECKS = { web, jobs, signin, errors, backup, offsite, drill };

async function round() {
  for (const [name, check] of Object.entries(CHECKS)) {
    const [ok, detail] = await check().catch((e) => [false, e.message]);
    const was = state.get(name), now = Date.now();
    log({ check: name, ok, detail });
    if (!was) { state.set(name, { ok, since: now, told: ok ? 0 : now }); if (!ok) await post(`${NAME}: ${name} went wrong: ${detail}`); continue; }
    if (ok && !was.ok) { state.set(name, { ok, since: now, told: 0 }); await post(`${NAME}: ${name} is right again: ${detail}`); }
    else if (!ok && was.ok) { state.set(name, { ok, since: now, told: now }); await post(`${NAME}: ${name} went wrong: ${detail}`); }
    else if (!ok && now - was.told >= REPEAT) { was.told = now; await post(`${NAME}: ${name} still wrong since ${new Date(was.since).toISOString()}: ${detail}`); }
  }
}

log({ msg: `watching every ${EVERY / 1000} s`, alerts: HOOK ? "webhook" : "log only" });
for (;;) { await round(); await new Promise((r) => setTimeout(r, EVERY)); }
