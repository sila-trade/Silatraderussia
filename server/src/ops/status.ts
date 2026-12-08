import type { Pool } from "pg";
import type { Config } from "../config";
import { rulesDrift } from "../reference/rules";
import { SOURCES } from "../regulation/sources";
import { waitingForRussia } from "../regulation/watch";
import { DD_NAME as REGISTER, fatfLists } from "../../../web/src/lib/sila/diligence";
import { latestCountryRisk } from "../reference/country-risk";
import { benchmarksWaiting } from "../reference/comtrade";

import type { Bi } from "../../../web/src/lib/i18n";
import { isMessage, msg, renderBi, type Msg, type Ref, type RefOf } from "../../../web/src/lib/sila/msg";
import { applicationComplete } from "../../../web/src/lib/sila/policy";
import { screenedLists } from "../../../web/src/lib/sila/kyb";
import type { Doc, Org, Paper, Verification } from "../../../web/src/lib/sila/types";
import { STOP, WARN, storageUsed } from "./storage";
import { retentionDue } from "../core/closed-files";

// Whether the background work is keeping up: e-mail, eBL transfers and readings waiting in the outbox, the ledger's
// batches and anchors, the sanctions lists, the valuation benchmarks and the government sources. For Sila's admin (`GET /api/ops`) and for an
// uptime monitor (`GET /api/health?deep=1` answers 503 when something is stuck).

/** `detail` in every language the platform speaks, from the catalogue's `ops.*` */
/** `waiting`: a source that answers only from Russia and is not read from here: not behind, but not read (L1-12) */
export type Check = { name: string; ok: boolean; waiting?: true; detail: Bi };
export type Jobs = { anchoring: boolean; screening: boolean; benchmarks: boolean; fx?: boolean; countryRisk?: boolean; screeningHours: number; regulationHours?: number; diligenceDays?: number;
  /** the Russian registries (QA RF-07), read this many days apart */ registriesDays?: number };

const ago = (iso: string | null | undefined) => (iso ? Math.round((Date.now() - Date.parse(iso)) / 60_000) : null);
/** how long ago, from minutes (none: never): minutes under an hour and a half, hours under two days, then days */
const mins = (m: number | null): RefOf["msg"] => ({ msg: msg("ops.ago", m === null ? { unit: { key: "never" }, n: { n: 0 } } : m < 90 ? { unit: { key: "min" }, n: { n: m } }
  : m < 2880 ? { unit: { key: "h" }, n: { n: Math.round(m / 60) } } : { unit: { key: "days" }, n: { n: Math.round(m / 1440) } }) });
const n = (v: number) => ({ n: v });
type Part = Msg | Ref | false | null | undefined | 0 | "";
/** parts joined as each language joins them ("bare": A, B; "semi": A; B; "stop": A. B), the empty ones left out */
const join = (j: "bare" | "semi" | "stop", ...parts: Part[]): RefOf["list"] =>
  ({ list: parts.filter((x): x is Msg | Ref => !!x).map((x) => (isMessage(x) ? { msg: x } : x)), join: j });
/** a check's detail: its clauses, then any warning after them, each a sentence of its own (a list said on its own) */
const detail = (...parts: Part[]): Bi => renderBi(msg("check.validity.pass", { certs: join("stop", ...parts) }));

/**
 * FATF's lists the due diligence weighs countries by (server/src/reference/country-risk.ts). FATF revises them at each
 * plenary (February, June, October), about four months apart, and HM Treasury republishes them within days: lists older
 * than that and a fortnight are behind a plenary; a daily read that hasn't succeeded for three days is stuck.
 */
export function countryRiskCheck(lists: { asOf: string; source: { en: string; ru?: string } }, readAt: string | undefined, reading: boolean, now = Date.now(), upSeconds = process.uptime()): Check {
  const age = Math.floor((now - Date.parse(`${lists.asOf}T00:00:00Z`)) / 86_400_000), behind = age > 140;
  const since = readAt ? Math.round((now - Date.parse(readAt)) / 60_000) : null;
  const stuck = reading && (since === null ? upSeconds > 3600 : since > 3 * 1440);
  return { name: "reference:country-risk", ok: !behind && !stuck,
    detail: detail(join("semi", msg("ops.risk.age", { source: { text: lists.source }, days: n(age) }),
      since !== null ? msg("ops.read", { ago: mins(since) }) : reading ? msg("ops.risk.notYet") : msg("ops.risk.off")),
    behind && msg("ops.risk.behind"), stuck && since !== null && msg("ops.risk.stuck")) };
}

type BenchmarkCounts = { priced: number; none: number; failing: number; failing_since: string | null; oldest: string | null; tried: string | null };
/**
 * UN Comtrade's import prices (server/src/reference/comtrade.ts): red when a try has failed for over a day (the price
 * kept is no longer being refreshed), a price was answered over 45 days ago (the monthly refresh missed), or products on
 * files wait for their first fetch while nothing has been tried for a day (the job isn't running).
 */
export function benchmarksCheck(b: BenchmarkCounts & { waiting: number }, now = Date.now()): Check {
  const days = (iso: string | null) => (iso ? (now - Date.parse(iso)) / 86_400_000 : null);
  const failing = (days(b.failing_since) ?? 0) > 1, old = (days(b.oldest) ?? 0) > 45, stuck = b.waiting > 0 && (days(b.tried) ?? Infinity) > 1;
  const m = (iso: string | null) => (iso ? Math.round((now - Date.parse(iso)) / 60_000) : null);
  return { name: "benchmarks", ok: !failing && !old && !stuck,
    detail: detail(join("semi", join("bare", msg("ops.bench.priced", { n: n(b.priced) }), msg("ops.bench.none", { n: n(b.none) }),
      b.failing ? msg("ops.bench.failingSince", { n: n(b.failing), ago: mins(m(b.failing_since)) }) : msg("ops.bench.failing", { n: n(0) }), msg("ops.bench.waiting", { n: n(b.waiting) })),
    msg("ops.bench.oldest", { ago: mins(m(b.oldest)) })), failing && msg("ops.bench.down"), old && msg("ops.bench.stale"), stuck && msg("ops.bench.stuck")) };
}

export async function opsStatus(pool: Pool, config: Config, jobs: Jobs) {
  const checks: Check[] = [];

  // the outbox: anything due for more than a quarter of an hour means a worker isn't draining it
  const box = (await pool.query<{ kind: string; status: string; n: number; due: string | null }>(
    "select kind, status, count(*)::int as n, min(next_at) filter (where status in ('pending', 'working')) as due from outbox where status in ('pending', 'working', 'sending', 'failed', 'unsure') group by kind, status")).rows;
  // what didn't go in the last day: expired, failed for good, or held by the sender's or the address's limit (never a
  // duplicate held): the monitor says so, rather than turning green as it drops out of the count (QA DR-13)
  const lost = new Map((await pool.query<{ kind: string; n: number }>(
    `select kind, count(*)::int as n from outbox where created_at > now() - interval '1 day'
       and (status in ('expired', 'failed') or (status = 'held' and payload->>'held' in ('sender', 'recipient'))) group by kind`)).rows.map((r) => [r.kind, r.n]));
  for (const kind of [...new Set([...box.map((r) => r.kind), ...lost.keys()])].sort()) {
    const waiting = box.filter((r) => r.kind === kind && r.status !== "failed" && r.status !== "unsure");
    const failed = box.find((r) => r.kind === kind && r.status === "failed")?.n ?? 0;
    // e-mail the provider may have taken without answering: not sent again (mail/once.ts)
    const unsure = box.find((r) => r.kind === kind && r.status === "unsure")?.n ?? 0;
    const due = waiting.map((r) => r.due).filter(Boolean).sort()[0] ?? null;
    const late = due ? ago(due)! : 0;
    const gone = lost.get(kind) ?? 0;
    checks.push({ name: `outbox:${kind}`, ok: late < 15 && !gone, detail: detail(join("bare", msg("ops.outbox.waiting", { n: n(waiting.reduce((k, r) => k + r.n, 0)) }),
      !!due && msg("ops.outbox.due", { ago: mins(late) }), failed > 0 && msg("ops.outbox.failed", { n: n(failed) }), unsure > 0 && msg("ops.outbox.unsure", { n: n(unsure) }),
      gone > 0 && msg("ops.outbox.lost", { n: n(gone) }))) });
  }

  // the ledger: events wait for a batch at most a few batch intervals; a batch waits for its anchor a few intervals
  if (config.LEDGER_BATCH_SECONDS > 0) {
    const e = (await pool.query<{ n: number; oldest: string | null }>("select count(*)::int as n, min(at) as oldest from ledger_events where batch is null")).rows[0];
    const late = ago(e.oldest) ?? 0;
    checks.push({ name: "ledger:batches", ok: late * 60 < 3 * config.LEDGER_BATCH_SECONDS + 300, detail: detail(join("bare", msg("ops.ledger.events", { n: n(e.n) }), !!e.oldest && msg("ops.ledger.oldestFrom", { ago: mins(late) }))) });
  }
  if (jobs.anchoring) {
    const b = (await pool.query<{ n: number; oldest: string | null; last: string | null }>(
      "select count(*) filter (where state <> 'anchored')::int as n, min(built_at) filter (where state <> 'anchored') as oldest, max(anchored_at) as last from ledger_batches")).rows[0];
    const late = ago(b.oldest) ?? 0;
    checks.push({ name: "ledger:anchors", ok: late * 60 < 3 * config.ANCHOR_INTERVAL_SECONDS + 600, detail: detail(join("semi", join("bare", msg("ops.ledger.batches", { n: n(b.n) }), !!b.oldest && msg("ops.ledger.oldestBuilt", { ago: mins(late) })),
      msg("ops.ledger.lastAnchored", { ago: mins(ago(b.last)) }))) });
  }

  // the sanctions lists: each checked within twice its interval, without an error
  if (jobs.screening) {
    const lists = (await pool.query<{ id: string; checked_at: string | null; error: string | null }>("select id, checked_at, error from sanction_lists order by id")).rows;
    // (the lists this deployment screens against: Russia's, RC-10)
    for (const id of screenedLists()) {
      const l = lists.find((x) => x.id === id);
      const m = ago(l?.checked_at);
      checks.push({ name: `sanctions:${id}`, ok: m !== null && m < 2 * 60 * jobs.screeningHours && !l?.error, detail: detail(join("semi", msg("ops.checked", { ago: mins(m) }), !!l?.error && msg("ops.fetchFailed", { error: { code: l.error } }))) });
    }
  }
  if (jobs.benchmarks) {
    const b = (await pool.query<BenchmarkCounts>(`select count(*) filter (where usd_kg is not null)::int as priced, count(*) filter (where usd_kg is null and error is null)::int as none,
      count(*) filter (where error is not null)::int as failing, min(failed_since) as failing_since, min(fetched_at) filter (where error is null) as oldest, max(checked_at) as tried from ref_benchmarks`)).rows[0];
    checks.push(benchmarksCheck({ ...b, waiting: (await benchmarksWaiting(pool)).length }));
  }
  // the exchange rates: the bank publishes on working days, so a table older than four days means the fetch is failing
  if (jobs.fx) {
    const r = (await pool.query<{ day: string | null; at: string | null; n: number }>("select max(day) as day, max(fetched_at) as at, count(*) filter (where day = (select max(day) from ref_fx_rates))::int as n from ref_fx_rates")).rows[0];
    const old = r.day ? Math.round((Date.now() - Date.parse(`${r.day}T00:00:00Z`)) / 86_400_000) : null;
    checks.push({ name: "reference:fx", ok: old !== null && old <= 4, detail: detail(r.day ? msg("ops.fx.read", { n: n(r.n), day: { date: r.day }, ago: mins(ago(r.at)) }) : msg("ops.fx.never")) });
  }
  // the regulation watcher: each source read within twice its interval, and the changes waiting for a reviewer
  if (jobs.regulationHours) {
    const src = (await pool.query<{ id: string; checked_at: string | null; error: string | null }>("select id, checked_at, error from reg_sources order by id")).rows;
    const open = (await pool.query<{ n: number; oldest: string | null }>("select count(*)::int as n, min(at) as oldest from reg_changes where state = 'open'")).rows[0];
    for (const s of SOURCES) {
      if (waitingForRussia(s.id)) { checks.push({ name: `regulation:${s.id}`, ok: true, waiting: true, detail: detail(msg("ops.reg.away", { source: { text: s.title }, publisher: { text: s.publisher } })) }); continue; }
      const r = src.find((x) => x.id === s.id);
      const m = ago(r?.checked_at);
      checks.push({ name: `regulation:${s.id}`, ok: m !== null && m < 2 * 60 * jobs.regulationHours && !r?.error, detail: detail(join("semi", msg("ops.reg.read", { source: { text: s.title }, publisher: { text: s.publisher }, ago: mins(m) }), !!r?.error && msg("ops.reg.failed", { error: { code: r.error } }))) });
    }
    checks.push({ name: "regulation:review", ok: true, detail: detail(join("bare", msg("ops.reg.review", { n: n(open.n) }), !!open.oldest && msg("ops.oldestFound", { ago: mins(ago(open.oldest)) }))) });
  }
  // due diligence on every party: each checked within its interval, and the sources that couldn't be read last time
  if (jobs.diligenceDays) {
    const d = (await pool.query<{ parties: number; checked: number; late: number; last: string | null; failing: string[] | null }>(
      `select (select count(*) from orgs where kind in ('trading', 'broker', 'carrier', 'bank'))::int as parties, count(r.org)::int as checked,
              count(*) filter (where r.at < now() - make_interval(days => $1 * 2))::int as late, max(r.at) as last,
              array_agg(distinct f) filter (where f is not null) as failing
         from diligence_runs r left join lateral unnest(string_to_array(r.failed, ',')) f on true`, [jobs.diligenceDays])).rows[0];
    const missing = d.parties - d.checked;
    checks.push({ name: "diligence", ok: !d.late && missing <= 4 && !(d.failing ?? []).length,
      detail: detail(join("semi", msg("ops.dd.checked", { checked: n(d.checked), parties: n(d.parties) }), msg("ops.dd.lastRun", { ago: mins(ago(d.last)) }),
        missing > 0 && msg("ops.dd.first", { n: n(missing) }), d.late > 0 && msg("ops.dd.late", { n: n(d.late) }),
        (d.failing ?? []).length > 0 && msg("ops.dd.failing", { sources: { list: d.failing!.map((f) => ({ code: f })), join: "bare" } }))) });
  }
  // Russia's registers (QA RF-07): read at each party's check while they are on; one that couldn't be read last time
  if (jobs.registriesDays && jobs.diligenceDays) {
    const failing = new Set((await pool.query<{ f: string }>("select distinct unnest(string_to_array(failed, ',')) as f from diligence_runs where failed is not null")).rows.map((r) => r.f));
    for (const [name, key, source] of [["registry:egrul", "egrul", REGISTER.egrul], ["registry:fts-representatives", "representative", REGISTER.representative]] as const)
      checks.push({ name, ok: !failing.has(key), detail: detail(msg(failing.has(key) ? "ops.registry.failing" : "ops.registry.read", { source: { text: source } })) });
  }
  // verification: what waits for a reviewer, as the reviewer's list holds it (policy.ts reviewQueue): complete
  // applications only. One still being completed is the company's to finish, however old, and a company Sila removed
  // waits for nobody
  {
    const pending = (await pool.query<{ data: Verification; created_at: string }>(
      "select data, created_at from verifications where state = 'pending_review' and org not in (select id from orgs where data->'removed' is not null)")).rows;
    const ids = [...new Set(pending.map((r) => r.data.org))];
    const orgs = Object.fromEntries((await pool.query<{ id: string; data: Org }>("select id, data from orgs where id = any($1)", [ids])).rows.map((r) => [r.id, r.data]));
    const papers = (await pool.query<{ data: Paper }>("select data from papers where org = any($1)", [ids])).rows.map((r) => r.data);
    const docs = Object.fromEntries((await pool.query<{ id: string; data: Doc }>("select id, data from docs where id = any($1)", [papers.map((p) => p.doc)])).rows.map((r) => [r.id, r.data]));
    const queued = pending.filter((r) => applicationComplete({ orgs, papers, docs }, r.data));
    const oldest = queued.map((r) => r.created_at).sort()[0] ?? null, completing = pending.length - queued.length;
    const old = ago(oldest) ?? 0;
    checks.push({ name: "verification", ok: old < 2 * 1440,
      detail: detail(join("semi", join("bare", msg("ops.ver.waiting", { n: n(queued.length) }), !!oldest && msg("ops.ver.oldest", { ago: mins(old) })),
        completing > 0 && msg("ops.ver.completing", { n: n(completing) }))) });
  }
  // the tariff the rules check against: the active version, from which file and when it was retrieved
  // (the FCS and Minpromtorg change it a few times a year: a copy read more than four months ago is due a refresh)
  const t = (await pool.query<{ id: number; checksum: string; lines: number; source: { tariff?: string; asOf?: string }; imported_at: string }>("select id, checksum, lines, source, created_at as imported_at from ref_tariff_versions where active")).rows[0];
  const age = t?.source?.asOf ? Math.floor((Date.now() - Date.parse(`${t.source.asOf}T00:00:00Z`)) / 86_400_000) : null;
  const version = t && { id: { code: String(t.id) }, lines: n(t.lines), ago: mins(ago(t.imported_at)), sum: { code: t.checksum.slice(0, 12) } };
  checks.push(t && version ? { name: "reference:tariff", ok: age === null || age <= 120,
    detail: detail(t.source?.tariff ? msg("ops.tariff.versionOf", { ...version, file: { code: t.source.tariff } }) : msg("ops.tariff.version", version), age !== null && age > 120 && msg("ops.tariff.old", { days: n(age) })) }
    : { name: "reference:tariff", ok: false, detail: detail(msg("ops.tariff.none")) });
  checks.push(countryRiskCheck(fatfLists(), (await latestCountryRisk(pool))?.fetchedAt, jobs.countryRisk ?? config.COUNTRY_RISK === "on"));
  // the document rules: every rule this release carries, as it carries it (the server publishes them on start)
  const r = await rulesDrift(pool);
  const stale = [...r.off, ...r.retire, ...r.back];
  checks.push({ name: "reference:rules", ok: !stale.length, detail: stale.length ? detail(msg("ops.rules.differ", { n: n(stale.length), which: { list: stale.map((x) => ({ code: x })), join: "bare" } }))
    : detail(join("bare", msg("ops.rules.same", { n: n(r.rules), release: { code: r.release.slice(0, 12) } }), r.own > 0 && msg("ops.rules.own", { n: n(r.own) }))) });
  // closed files reaching the end of their retention period, and any left past it (the hourly sweep deletes them)
  const due = await retentionDue(pool, config.TRADE_RECORDS_YEARS);
  checks.push({ name: "retention", ok: due.overdue === 0, detail: detail(msg("ops.retention.soon", { n: n(due.soon) }), due.overdue > 0 && msg("ops.retention.overdue", { n: n(due.overdue) })) });
  // the database's storage, uploads included, against the plan's (STORAGE_LIMIT_MB): warned from 70%, uploads stop at 95%
  const st = await storageUsed(pool, true), limit = config.STORAGE_LIMIT_MB;
  const mb = (n: number) => Math.round(n / 1024 ** 2), share = limit ? st.bytes / (limit * 1024 ** 2) : 0;
  checks.push({ name: "storage", ok: share < WARN,
    detail: detail(join("semi", limit ? msg("ops.storage.of", { mb: n(mb(st.bytes)), limit: n(limit), pct: n(Math.round(share * 100)) }) : msg("ops.storage.used", { mb: n(mb(st.bytes)) }),
      msg("ops.storage.uploads", { mb: n(mb(st.uploads)), files: n(st.files) }), !limit && msg("ops.storage.noLimit")),
    !!limit && (share >= STOP ? msg("ops.storage.full") : share >= WARN && msg("ops.storage.nearly"))) });
  return { ok: checks.every((c) => c.ok), at: new Date().toISOString(), checks };
}
