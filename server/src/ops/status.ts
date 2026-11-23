import type { Pool } from "pg";
import type { Config } from "../config";
import { rulesDrift } from "../reference/rules";
import { SOURCES } from "../regulation/sources";
import { waitingForRussia } from "../regulation/watch";
import { fatfLists } from "../../../web/src/lib/sila/diligence";
import { latestCountryRisk } from "../reference/country-risk";
import { benchmarksWaiting } from "../reference/comtrade";
import { arN } from "../../../web/src/lib/i18n";
import { fmtDate } from "../../../web/src/lib/format";
import { applicationComplete } from "../../../web/src/lib/sila/policy";
import type { Doc, Org, Paper, Verification } from "../../../web/src/lib/sila/types";
import { STOP, WARN, storageUsed } from "./storage";

// Whether the background work is keeping up: e-mail, eBL transfers and readings waiting in the outbox, the ledger's
// batches and anchors, the sanctions lists, the valuation benchmarks and the government sources. For Sila's admin (`GET /api/ops`) and for an
// uptime monitor (`GET /api/health?deep=1` answers 503 when something is stuck).

/** `detail` in English, `ar` the same in Arabic (Sila's admin reads either) */
export type Check = { name: string; ok: boolean; detail: string; ar: string };
export type Jobs = { anchoring: boolean; screening: boolean; benchmarks: boolean; fx?: boolean; screeningHours: number; regulationHours?: number; diligenceDays?: number };

const ago = (iso: string | null | undefined) => (iso ? Math.round((Date.now() - Date.parse(iso)) / 60_000) : null);
const mins = (m: number | null) => (m === null ? "never" : m < 90 ? `${m} min ago` : m < 2880 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} days ago`);
const minsAr = (m: number | null) => (m === null ? "لم يحدث بعد" : m < 90 ? `منذ ${arN(m, ["دقيقة", "دقيقتين", "دقائق", "دقيقة"])}`
  : m < 2880 ? `منذ ${arN(Math.round(m / 60), ["ساعة", "ساعتين", "ساعات", "ساعة"])}` : `منذ ${arN(Math.round(m / 1440), ["يوم", "يومين", "أيام", "يوماً"])}`);

/**
 * FATF's lists the due diligence weighs countries by (server/src/reference/country-risk.ts). FATF revises them at each
 * plenary (February, June, October), about four months apart, and HM Treasury republishes them within days: lists older
 * than that and a fortnight are behind a plenary; a daily read that hasn't succeeded for three days is stuck.
 */
export function countryRiskCheck(lists: { asOf: string; source: { en: string; ar: string; ru?: string } }, readAt: string | undefined, reading: boolean, now = Date.now(), upSeconds = process.uptime()): Check {
  const age = Math.floor((now - Date.parse(`${lists.asOf}T00:00:00Z`)) / 86_400_000), behind = age > 140;
  const since = readAt ? Math.round((now - Date.parse(readAt)) / 60_000) : null;
  const stuck = reading && (since === null ? upSeconds > 3600 : since > 3 * 1440);
  return { name: "reference:country-risk", ok: !behind && !stuck,
    detail: `${lists.source.en}: ${age} days old; ${since !== null ? `read ${mins(since)}` : reading ? "not read yet" : "the daily read is off"}${behind ? ". FATF has met since and HM Treasury's notice hasn't followed: check it" : ""}${stuck && since !== null ? ". The daily read has failed for three days: see the server's log" : ""}`,
    ar: `${lists.source.ar}: منذ ${arN(age, ["يوم", "يومين", "أيام", "يوماً"])}؛ ${since !== null ? `قُرئت ${minsAr(since)}` : reading ? "لم تُقرأ بعد" : "القراءة اليومية متوقفة"}${behind ? ". اجتمعت المجموعة بعدها ولم يتبعها إشعار الخزانة البريطانية: راجعوه" : ""}${stuck && since !== null ? ". تتعذّر القراءة اليومية منذ ثلاثة أيام: راجعوا سجل الخادم" : ""}` };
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
    detail: `${b.priced} ${b.priced === 1 ? "product and origin" : "products and origins"} priced, ${b.none} with none on Comtrade, ${b.failing} failing${b.failing ? ` (since ${mins(m(b.failing_since))})` : ""}, ${b.waiting} not fetched yet; the oldest price answered ${mins(m(b.oldest))}${failing ? ". Comtrade has failed for over a day: see the server's log" : ""}${old ? ". A price is over 45 days old: the monthly refresh missed it" : ""}${stuck ? ". Nothing tried for a day: the job isn't running" : ""}`,
    ar: `منتجات ومناشئ لها سعر: ${b.priced}؛ بلا سعر في كومتريد: ${b.none}؛ تتعذّر: ${b.failing}${b.failing ? ` (${minsAr(m(b.failing_since))})` : ""}؛ لم تُجلب بعد: ${b.waiting}؛ أقدم سعر أُجيب ${minsAr(m(b.oldest))}${failing ? ". يتعذّر كومتريد منذ أكثر من يوم: راجعوا سجل الخادم" : ""}${old ? ". سعر عمره أكثر من 45 يوماً: فاته التحديث الشهري" : ""}${stuck ? ". لم تُجرَ أي محاولة منذ يوم: المهمة لا تعمل" : ""}` };
}

export async function opsStatus(pool: Pool, config: Config, jobs: Jobs) {
  const checks: Check[] = [];

  // the outbox: anything due for more than a quarter of an hour means a worker isn't draining it
  const box = (await pool.query<{ kind: string; status: string; n: number; due: string | null }>(
    "select kind, status, count(*)::int as n, min(next_at) filter (where status in ('pending', 'working')) as due from outbox where status in ('pending', 'working', 'sending', 'failed', 'unsure') group by kind, status")).rows;
  for (const kind of [...new Set(box.map((r) => r.kind))].sort()) {
    const waiting = box.filter((r) => r.kind === kind && r.status !== "failed" && r.status !== "unsure");
    const failed = box.find((r) => r.kind === kind && r.status === "failed")?.n ?? 0;
    // e-mail the provider may have taken without answering: not sent again (mail/once.ts)
    const unsure = box.find((r) => r.kind === kind && r.status === "unsure")?.n ?? 0;
    const due = waiting.map((r) => r.due).filter(Boolean).sort()[0] ?? null;
    const late = due ? ago(due)! : 0;
    checks.push({ name: `outbox:${kind}`, ok: late < 15, detail: `${waiting.reduce((n, r) => n + r.n, 0)} waiting${due ? `, oldest due ${mins(late)}` : ""}${failed ? `, ${failed} failed for good` : ""}${unsure ? `, ${unsure} not confirmed by the provider (not sent again)` : ""}`,
      ar: `بالانتظار: ${waiting.reduce((n, r) => n + r.n, 0)}${due ? `؛ أقدمها مستحق ${minsAr(late)}` : ""}${failed ? `؛ تعذّر نهائياً: ${failed}` : ""}${unsure ? `؛ لم يؤكدها المزوّد ولا تُرسل مجدداً: ${unsure}` : ""}` });
  }

  // the ledger: events wait for a batch at most a few batch intervals; a batch waits for its anchor a few intervals
  if (config.LEDGER_BATCH_SECONDS > 0) {
    const e = (await pool.query<{ n: number; oldest: string | null }>("select count(*)::int as n, min(at) as oldest from ledger_events where batch is null")).rows[0];
    const late = ago(e.oldest) ?? 0;
    checks.push({ name: "ledger:batches", ok: late * 60 < 3 * config.LEDGER_BATCH_SECONDS + 300, detail: `${e.n} event${e.n === 1 ? "" : "s"} waiting${e.oldest ? `, oldest from ${mins(late)}` : ""}`,
      ar: `أحداث بالانتظار: ${e.n}${e.oldest ? `؛ أقدمها ${minsAr(late)}` : ""}` });
  }
  if (jobs.anchoring) {
    const b = (await pool.query<{ n: number; oldest: string | null; last: string | null }>(
      "select count(*) filter (where state <> 'anchored')::int as n, min(built_at) filter (where state <> 'anchored') as oldest, max(anchored_at) as last from ledger_batches")).rows[0];
    const late = ago(b.oldest) ?? 0;
    checks.push({ name: "ledger:anchors", ok: late * 60 < 3 * config.ANCHOR_INTERVAL_SECONDS + 600, detail: `${b.n} batch${b.n === 1 ? "" : "es"} waiting for their anchor${b.oldest ? `, oldest built ${mins(late)}` : ""}; last anchored ${mins(ago(b.last))}`,
      ar: `دفعات بانتظار تثبيتها: ${b.n}${b.oldest ? `؛ أقدمها بُنيت ${minsAr(late)}` : ""}؛ آخر تثبيت ${minsAr(ago(b.last))}` });
  }

  // the sanctions lists: each checked within twice its interval, without an error
  if (jobs.screening) {
    const lists = (await pool.query<{ id: string; checked_at: string | null; error: string | null }>("select id, checked_at, error from sanction_lists order by id")).rows;
    for (const id of ["un", "eu", "ofac", "uk", "us"]) {
      const l = lists.find((x) => x.id === id);
      const m = ago(l?.checked_at);
      checks.push({ name: `sanctions:${id}`, ok: m !== null && m < 2 * 60 * jobs.screeningHours && !l?.error, detail: `checked ${mins(m)}${l?.error ? `; last fetch failed: ${l.error}` : ""}`,
        ar: `آخر فحص ${minsAr(m)}${l?.error ? `؛ تعذّر آخر جلب: ${l.error}` : ""}` });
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
    checks.push({ name: "reference:fx", ok: old !== null && old <= 4, detail: r.day ? `Bank of Russia, ${r.n} currencies for ${r.day}; fetched ${mins(ago(r.at))}` : "never fetched: no duty estimates or value comparisons until it is",
      ar: r.day ? `بنك روسيا المركزي، العملات: ${r.n} ليوم ${r.day}؛ جُلبت ${minsAr(ago(r.at))}` : "لم تُجلب بعد: لا تقدير للرسوم ولا مقارنة للقيمة حتى تُجلب" });
  }
  // the regulation watcher: each source read within twice its interval, and the changes waiting for a reviewer
  if (jobs.regulationHours) {
    const src = (await pool.query<{ id: string; checked_at: string | null; error: string | null }>("select id, checked_at, error from reg_sources order by id")).rows;
    const open = (await pool.query<{ n: number; oldest: string | null }>("select count(*)::int as n, min(at) as oldest from reg_changes where state = 'open'")).rows[0];
    for (const s of SOURCES) {
      if (waitingForRussia(s.id)) { checks.push({ name: `regulation:${s.id}`, ok: true, detail: `${s.title.en} (${s.publisher.en}): answers only from Russia; read once Sila runs there`,
        ar: `${s.title.ar} (${s.publisher.ar}): لا يجيب إلا من داخل روسيا؛ يُقرأ حين تعمل صلة هناك` }); continue; }
      const r = src.find((x) => x.id === s.id);
      const m = ago(r?.checked_at);
      checks.push({ name: `regulation:${s.id}`, ok: m !== null && m < 2 * 60 * jobs.regulationHours && !r?.error, detail: `${s.title.en} (${s.publisher.en}): read ${mins(m)}${r?.error ? `; last read failed: ${r.error}` : ""}`,
        ar: `${s.title.ar} (${s.publisher.ar}): آخر قراءة ${minsAr(m)}${r?.error ? `؛ تعذّرت آخر قراءة: ${r.error}` : ""}` });
    }
    checks.push({ name: "regulation:review", ok: true, detail: `${open.n} change${open.n === 1 ? "" : "s"} waiting for a reviewer${open.oldest ? `, the oldest found ${mins(ago(open.oldest))}` : ""}`,
      ar: `تغييرات بانتظار المراجعة: ${open.n}${open.oldest ? `؛ أقدمها رُصد ${minsAr(ago(open.oldest))}` : ""}` });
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
      detail: `${d.checked} of ${d.parties} parties checked (people in public office, the LEI register, ownership, the e-mail domain, the papers); last run ${mins(ago(d.last))}`
        + (missing > 0 ? `; ${missing} waiting for their first check` : "") + (d.late ? `; ${d.late} overdue` : "") + ((d.failing ?? []).length ? `; couldn't read last time: ${d.failing!.join(", ")}` : ""),
      ar: `الأطراف المفحوصة: ${d.checked} من ${d.parties} (ذوو المناصب العامة، سجل LEI، الملكية، نطاق البريد، الأوراق)؛ آخر تشغيل ${minsAr(ago(d.last))}`
        + (missing > 0 ? `؛ بانتظار فحصها الأول: ${missing}` : "") + (d.late ? `؛ متأخرة: ${d.late}` : "") + ((d.failing ?? []).length ? `؛ تعذّرت قراءتها آخر مرة: ${d.failing!.join("، ")}` : "") });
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
      detail: `${queued.length} waiting for a reviewer${oldest ? `, the oldest ${mins(old)}` : ""}${completing ? `; ${completing} still completing their application` : ""}`,
      ar: `بانتظار المراجعة: ${queued.length}${oldest ? `؛ أقدمها ${minsAr(old)}` : ""}${completing ? `؛ لا تزال تستكمل طلبها: ${completing}` : ""}` });
  }
  // the tariff the rules check against: the active version, from which file and when it was retrieved
  // (the FCS and Minpromtorg change it a few times a year: a copy read more than four months ago is due a refresh)
  const t = (await pool.query<{ id: number; checksum: string; lines: number; source: { tariff?: string; asOf?: string }; imported_at: string }>("select id, checksum, lines, source, created_at as imported_at from ref_tariff_versions where active")).rows[0];
  const age = t?.source?.asOf ? Math.floor((Date.now() - Date.parse(`${t.source.asOf}T00:00:00Z`)) / 86_400_000) : null;
  checks.push(t ? { name: "reference:tariff", ok: age === null || age <= 120, detail: `version ${t.id}, ${t.lines} lines, imported ${mins(ago(t.imported_at))} (${t.checksum.slice(0, 12)})${t.source?.tariff ? `: ${t.source.tariff}` : ""}${age !== null && age > 120 ? `. Read ${age} days ago: refresh it (npm run ref:tariff)` : ""}`,
    // (the source's own note is in English: the Arabic names it, and the day it was read)
    ar: `الإصدار ${t.id}، البنود: ${t.lines}، استُورد ${minsAr(ago(t.imported_at))} (${t.checksum.slice(0, 12)}): تعرفة الاتحاد الاقتصادي الأوراسي المتكاملة (12 رقماً)${t.source?.asOf ? `، قُرئت في ${fmtDate(t.source.asOf, "ar")}` : ""}${age !== null && age > 120 ? `. قُرئ منذ ${arN(age, ["يوم", "يومين", "أيام", "يوماً"])}: حدّثوه (npm run ref:tariff)` : ""}` }
    : { name: "reference:tariff", ok: false, detail: "no active version: the look-ups find nothing", ar: "لا إصدار فعّال: لا تجد عمليات البحث شيئاً" });
  checks.push(countryRiskCheck(fatfLists(), (await latestCountryRisk(pool))?.fetchedAt, config.COUNTRY_RISK === "on"));
  // the document rules: every rule this release carries, as it carries it (the server publishes them on start)
  const r = await rulesDrift(pool);
  const stale = [...r.off, ...r.retire, ...r.back];
  checks.push({ name: "reference:rules", ok: !stale.length, detail: stale.length ? `${stale.length} rules differ from this release (${stale.join(", ")}): a restart publishes them`
    : `${r.rules} rules as this release carries them (${r.release.slice(0, 12)})${r.own ? `, and ${r.own} added by Sila's staff` : ""}`,
    ar: stale.length ? `قواعد تختلف عن هذا الإصدار: ${stale.length} (${stale.join("، ")})؛ ينشرها إعادة تشغيل الخادم`
      : `القواعد كما يحملها هذا الإصدار: ${r.rules} (${r.release.slice(0, 12)})${r.own ? `، وأضاف فريق صلة: ${r.own}` : ""}` });
  // the database's storage, uploads included, against the plan's (STORAGE_LIMIT_MB): warned from 80%, uploads stop at 95%
  const st = await storageUsed(pool, true), limit = config.STORAGE_LIMIT_MB;
  const mb = (n: number) => Math.round(n / 1024 ** 2), share = limit ? st.bytes / (limit * 1024 ** 2) : 0;
  checks.push({ name: "storage", ok: share < WARN,
    detail: `${mb(st.bytes)} MB${limit ? ` of ${limit} MB (${Math.round(share * 100)}%)` : ""}; uploads ${mb(st.uploads)} MB in ${st.files} files`
      + (!limit ? "; the plan's limit isn't set (STORAGE_LIMIT_MB)" : share >= STOP ? ". Full: uploads have stopped; raise the plan's storage" : share >= WARN ? ". Nearly full: uploads stop at 95%; raise the plan's storage" : ""),
    ar: `${mb(st.bytes)} ميغابايت${limit ? ` من ${limit} (${Math.round(share * 100)}%)` : ""}؛ الملفات المرفوعة: ${st.files}، بحجم ${mb(st.uploads)} ميغابايت`
      + (!limit ? "؛ لم يُحدَّد حدّ الخطة (STORAGE_LIMIT_MB)" : share >= STOP ? ". ممتلئة: توقف الرفع؛ ارفعوا سعة التخزين في الخطة" : share >= WARN ? ". توشك على الامتلاء: يتوقف الرفع عند 95%؛ ارفعوا سعة التخزين في الخطة" : "") });
  return { ok: checks.every((c) => c.ok), at: new Date().toISOString(), checks };
}
