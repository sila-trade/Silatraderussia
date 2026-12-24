import { createHash } from "node:crypto";
import { analyseChange, type Found } from "./analyse";
import type { Pool } from "pg";
import type { RegAnalysis, RegChange, RegSource, Rule, State } from "@core/types";
import type { Config } from "../config";
import { execute, systemCaller } from "../core/execute";
import type { Q } from "../db/q";
import type { Change } from "../http/bus";
import { changeOf } from "../http/refresh";
import { get as httpGet, type Getter } from "../lib/get";
import { SOURCES, staleRegimes, type Source } from "./sources";
import { HOME } from "@core/home";
import { OPERATOR } from "@core/gov";

// The regulation watcher (ADR 0016): every `everyHours` (a week unless set) it reads each government source Sila's
// rules rest on, and compares the part of the page that carries its content with what it read last time. A change
// goes to Sila's reviewer through the rules (`regulationChanged`), with the lines the page says now and no longer says;
// the reviewer decides what it means for Sila's rules. The first read of a source is its baseline. A source that can't
// be read keeps its last good text, with the error noted and shown, and is tried again sooner.

const SYSTEM = systemCaller();
type Log = { info: (o: object, m?: string) => void; warn: (o: object, m?: string) => void };
/** lines kept on a change, each way; the count past them is kept too */
const KEEP = 100;
/** a source that failed is tried again after this long, or its usual interval when that is shorter */
const RETRY_HOURS = 6;

/** `waiting`: the sources this server can't read from where it runs, left until it can; `proxyFor`: the gateway a source
 * that answers only from Russia is read through */
export type RegulationCtx = { everyHours: number; sources: Source[]; urlOf: (s: Source) => string; get: Getter; waiting?: Set<string>; proxyFor?: (s: Source) => string | undefined;
  /** a model's reading of a change, for the reviewer (analyse.ts; the owner, c105): where the server is set to read them */
  analyse?: (found: Found, rules: Rule[]) => Promise<Omit<RegAnalysis, "review">> };

/** The watcher as this server can run it, whether or not it runs now: Sila's admin switches it (ops/connections.ts,
 * QA RF-06), and REGULATION_WATCH is where it starts. */
export function regulationFrom(config: Config, get: Getter = httpGet, sources = SOURCES): RegulationCtx {
  const mirror = config.REGULATION_MIRROR?.replace(/\/$/, ""), gateway = !mirror && config.HOST_COUNTRY !== HOME.country ? config.RU_PROXY : undefined;
  // a site that answers only from Russia waits for a server there (or a mirror, or the gateway there): read from abroad,
  // it only ever fails
  const here = (s: Source) => !s.homeOnly || !!mirror || !!gateway || config.HOST_COUNTRY === HOME.country;
  const key = config.REG_ANALYSIS === "claude" ? config.ANTHROPIC_API_KEY : undefined;
  return { everyHours: config.REGULATION_WATCH_EVERY_HOURS, sources, get, urlOf: (s) => (mirror ? `${mirror}/${s.id}` : s.url), waiting: new Set(sources.filter((s) => !here(s)).map((s) => s.id)),
    ...(gateway ? { proxyFor: (s: Source) => (s.homeOnly ? gateway : undefined) } : {}),
    ...(key ? { analyse: (found: Found, rules: Rule[]) => analyseChange({ apiKey: key, model: config.REG_ANALYSIS_MODEL, baseUrl: config.ANTHROPIC_BASE_URL }, found, rules) } : {}) };
}
/** the sources the running server can't read from where it runs, for Sila's screens and its checks (set when the watcher starts) */
let waiting = new Set<string>();
/** whether the running server has a model read each change for the reviewer (REG_ANALYSIS; the owner, c105) */
let reads = false;
export const waitingFor = (ctx: RegulationCtx) => { waiting = ctx.waiting ?? new Set(); reads = !!ctx.analyse; };
export const waitingForRussia = (id: string) => waiting.has(id);

// ---------------------------------------------------------------- reading a page

const ENTITIES: Record<string, string> = {
  amp: "&", lt: "<", gt: ">", quot: "\"", apos: "'", nbsp: " ", rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“", ndash: "–", mdash: "—",
  hellip: "…", times: "×", copy: "©", reg: "®", bull: "•", middot: "·", laquo: "«", raquo: "»", shy: "", zwnj: "\u200c", zwj: "\u200d",
};
const decode = (s: string) => s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+\d*);/gi, (m, e: string) => {
  if (e[0] === "#") { const n = e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10); return Number.isFinite(n) ? String.fromCodePoint(n) : m; }
  return ENTITIES[e.toLowerCase()] ?? m;
});

/**
 * A page's text, line by line: no scripts, styles, menus or forms' controls; a table row is one line, its cells joined;
 * runs of spaces folded; lines of only digits and punctuation (counters, phone numbers) left out.
 */
export function pageLines(html: string): string[] {
  let h = html.replace(/<!--[\s\S]*?-->/g, "");
  h = h.replace(/<(script|style|noscript|svg|head|nav|header|footer|iframe|select|button|template)\b[\s\S]*?<\/\1\s*>/gi, "\n");
  h = h.replace(/<\/t[dh]\s*>\s*<t[dh]\b[^>]*>/gi, " · ");
  h = h.replace(/<(br|p|div|li|tr|h[1-6]|section|article|table|ul|ol|dt|dd|blockquote|main|aside)\b[^>]*>/gi, "\n").replace(/<\/(p|div|li|tr|h[1-6]|section|article|table|ul|ol|dt|dd|blockquote|main|aside)\s*>/gi, "\n");
  h = h.replace(/<[^>]+>/g, " ");
  return decode(h).split("\n")
    .map((l) => l.replace(/\s+/g, " ").replace(/^[\s·]+|[\s·]+$/g, "").replace(/( · )+/g, " · "))
    .filter((l) => l.length > 1 && /[\p{L}]/u.test(l));
}

/** The part of a page that carries its content, by the source's markers; null when they aren't there any more. */
export function contentOf(lines: string[], s: Pick<Source, "from" | "until" | "ignore">): string[] | null {
  let a = 0, b = lines.length;
  if (s.from) { const i = lines.findIndex((l) => s.from!.test(l)); if (i < 0) return null; a = i + 1; }
  if (s.until) { const i = lines.findIndex((l, k) => k >= a && s.until!.test(l)); if (i < 0) return null; b = i; }
  return lines.slice(a, b).filter((l) => !s.ignore?.some((re) => re.test(l)));
}

/**
 * What an official source says of an act, a line each, for comparing with the last read: on pravo.gov.ru, its wordings
 * (each with the day it takes effect and whether it is the one in force); on the EAEU's legal portal, its files (a new
 * wording is a new file) and its related documents, the acts the portal lists as amending it.
 */
export function officialLines(kind: "pravo" | "eaeu", body: string): string[] {
  if (kind === "pravo") {
    const reds = (JSON.parse(body) as { redactions?: { redid: number; redcaption?: string; actual?: boolean }[] }).redactions ?? [];
    return reds.map((r) => `${(r.redcaption ?? "").trim()} [${r.redid}]${r.actual ? " · in force" : ""}`);
  }
  const files = [...body.matchAll(/href="(\/upload\/[^"]+)"/g)].map((m) => m[1].split("/").pop()!);
  // (the portal's page of an act lists "Связанные документы": the decisions that amend it, each a link to its own page; the
  // phrase "имеются изменения и дополнения" the first reader looked for is no longer on the pages)
  const block = /Связанные документы([\s\S]*?)(?:DocDetail_Row|DocDetail_Files)/.exec(body)?.[1] ?? "";
  const related = [...block.matchAll(/<a[^>]+href="(\/documents\/\d+\/\d+\/)"[^>]*>([^<]+)<\/a>/g)].map((m) => `amended by ${decode(m[2]).replace(/\s+/g, " ").trim()} ${m[1]}`);
  const amended = /имеются изменения и дополнения:([^)]{0,4000})\)/.exec(decode(body.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " "));
  return [...new Set(files)].sort().map((f) => `file ${f}`).concat(related.sort(), amended ? [`amended by: ${amended[1].trim()}`] : []);
}

/** The official portal's acts in a search's answer, a line each: the day it was published, then its name with its number
 * and day ("2026-11-01 · Постановление Правительства Российской Федерации от 31.10.2026 № 1444 «О введении запрета…»"). */
export function actLines(body: string): string[] {
  const items = (JSON.parse(body) as { items?: { publishDateShort?: string; complexName?: string; name?: string }[] }).items ?? [];
  return items.map((x) => `${(x.publishDateShort ?? "").slice(0, 10)} · ${(x.complexName ?? x.name ?? "").replace(/\s+/g, " ").trim()}`).filter((l) => l.length > 13);
}

/** The files a page links to that count with its text (Source.files), a line each by its name: "file перечень Вьетнам на 22-01-2026.pdf". */
export function fileLinks(html: string, files: RegExp): string[] {
  const name = (h: string) => { try { return decodeURIComponent(h); } catch { return h; } };
  return [...new Set([...html.matchAll(/href="([^"]+)"/g)].map((m) => name(decode(m[1]))).filter((h) => files.test(h)).map((h) => `file ${h.split("/").pop()}`))].sort();
}

/** What the new text says that the old didn't, and the old said that the new doesn't, line by line, each once. */
export function lineDiff(before: string[], after: string[]) {
  const count = (ls: string[]) => { const m = new Map<string, number>(); for (const l of ls) m.set(l, (m.get(l) ?? 0) + 1); return m; };
  const take = (from: string[], other: Map<string, number>) => {
    const left = new Map(other), out: string[] = [];
    for (const l of from) { const n = left.get(l) ?? 0; if (n > 0) left.set(l, n - 1); else out.push(l); }
    return out;
  };
  return { added: take(after, count(before)), removed: take(before, count(after)) };
}

const sha = (x: string | Buffer) => createHash("sha256").update(x).digest("hex");

// ---------------------------------------------------------------- checking the sources

type SourceRow = { id: string; url: string; sha256: string; text: string; checked_at: string | null; changed_at: string | null; error: string | null; error_at: string | null };

const due = (r: SourceRow | undefined, everyHours: number) => {
  if (!r?.checked_at && !r?.error_at) return true;
  const last = Date.parse(r.error && r.error_at ? r.error_at : r.checked_at ?? r.error_at ?? "");
  const wait = (r.error ? Math.min(RETRY_HOURS, everyHours) : everyHours) * 3_600_000;
  return !Number.isFinite(last) || Date.now() - last >= wait;
};

/**
 * Read each source that is due (or all, `force`). A changed one goes to Sila's reviewer; a failed one keeps its last
 * good text with the error. Returns which changed, which failed, and which were read for the first time.
 */
export async function checkSources(pool: Pool, ctx: RegulationCtx, log: Log, force: boolean, publish: (c: Change) => void) {
  const rows = new Map((await pool.query<SourceRow>("select id, url, sha256, text, checked_at, changed_at, error, error_at from reg_sources")).rows.map((r) => [r.id, r]));
  const changed: string[] = [], failed: string[] = [], first: string[] = [];
  for (const s of ctx.sources) {
    const was = rows.get(s.id);
    // (a source read more often than the usual interval: its own, the shorter, QA RF-09)
    if (ctx.waiting?.has(s.id) || (!force && !due(was, Math.min(s.everyHours ?? ctx.everyHours, ctx.everyHours)))) continue;
    const url = ctx.urlOf(s);
    try {
      const read = s.kind === "pravo" && s.api && url === s.url ? s.api : url;
      const proxy = ctx.proxyFor?.(s);
      const got = await ctx.get(read, { ...(proxy ? { proxy } : {}), maxBytes: 32 * 1024 * 1024, timeoutMs: 90_000, accept: s.kind === "file" ? "*/*" : s.kind === "pravo" || s.kind === "acts" ? "application/json" : "text/html, application/xhtml+xml" });
      if (got.status !== 200) throw new Error(`${got.status} from ${new URL(got.url).host}`);
      let text: string, digest: string;
      if (s.kind === "file") { text = ""; digest = sha(got.body); }
      else if (s.kind === "acts") {
        const lines = actLines(got.body.toString("utf8"));
        if (!lines.length) throw new Error("the official portal listed no act for the search");
        text = lines.join("\n"); digest = sha(text);
      } else if (s.kind === "pravo" || s.kind === "eaeu") {
        const lines = officialLines(s.kind, got.body.toString("utf8"));
        if (!lines.length) throw new Error(s.kind === "pravo" ? "pravo.gov.ru listed no wording of the act" : "the EAEU's legal portal listed no file of the act");
        text = lines.join("\n"); digest = sha(text);
      } else {
        const content = contentOf(pageLines(got.body.toString("utf8")), s);
        if (!content) throw new Error("the page's layout changed: where its content starts or ends wasn't found");
        if (!content.length) throw new Error("the page's content was empty");
        text = [...content, ...(s.files ? fileLinks(got.body.toString("utf8"), s.files) : [])].join("\n"); digest = sha(text);
      }
      if (!was?.sha256) {
        await pool.query(
          "insert into reg_sources (id, url, sha256, text, checked_at, error, error_at) values ($1, $2, $3, $4, now(), null, null) on conflict (id) do update set url = excluded.url, sha256 = excluded.sha256, text = excluded.text, checked_at = now(), error = null, error_at = null",
          [s.id, s.url, digest, text]);
        first.push(s.id);
        continue;
      }
      if (was.sha256 === digest) {
        await pool.query("update reg_sources set url = $2, checked_at = now(), error = null, error_at = null where id = $1", [s.id, s.url]);
        continue;
      }
      const d = s.kind === "file" ? { added: [], removed: [] } : lineDiff(was.text ? was.text.split("\n") : [], text.split("\n"));
      // the same lines in another order: nothing said differently
      if (s.kind !== "file" && !d.added.length && !d.removed.length) {
        await pool.query("update reg_sources set sha256 = $2, text = $3, checked_at = now(), error = null, error_at = null where id = $1", [s.id, digest, text]);
        continue;
      }
      const more = Math.max(0, d.added.length - KEEP) + Math.max(0, d.removed.length - KEEP);
      const found = {
        source: s.id, publisher: s.publisher, title: s.title, url: s.url, rules: s.rules,
        added: d.added.slice(0, KEEP).map((l) => l.slice(0, 1000)), removed: d.removed.slice(0, KEEP).map((l) => l.slice(0, 1000)),
        ...(more ? { more } : {}), ...(s.kind === "file" ? { file: true as const } : {}),
      };
      const out = await execute(pool, SYSTEM, "regulationChanged", [found], `reg:${s.id}:${digest}`);
      if (out.changed) publish?.({ ...changeOf(out), orgs: [...out.orgs, OPERATOR] });
      await pool.query("update reg_sources set url = $2, sha256 = $3, text = $4, checked_at = now(), changed_at = now(), error = null, error_at = null where id = $1", [s.id, s.url, digest, text]);
      changed.push(s.id);
      log.info({ source: s.id, added: d.added.length, removed: d.removed.length }, "regulation source changed");
    } catch (e) {
      const why = (e instanceof Error ? e.message : String(e)).slice(0, 300);
      await pool.query(
        "insert into reg_sources (id, url, error, error_at) values ($1, $2, $3, now()) on conflict (id) do update set url = excluded.url, error = excluded.error, error_at = now()",
        [s.id, s.url, why]);
      failed.push(s.id);
      log.warn({ source: s.id, url, error: why }, "regulation source not read");
    }
  }
  if (ctx.analyse) await readChanges(pool, ctx.analyse, log, publish);
  return { changed, failed, first };
}

/**
 * The model's reading of each open change it hasn't read yet, a few a round: one just found, or one an earlier round
 * couldn't read (the model refused, the gateway was down). A document whose text isn't read has nothing to read.
 */
async function readChanges(pool: Pool, analyse: NonNullable<RegulationCtx["analyse"]>, log: Log, publish: (c: Change) => void) {
  const open = (await pool.query<{ id: string; data: RegChange }>("select id, data from reg_changes where state = 'open' and data->'analysis' is null and data->>'file' is null order by at limit 5")).rows;
  for (const { data: c } of open) {
    try {
      const rules = c.rules.length ? (await pool.query<{ data: Rule }>("select data from rules where id = any($1)", [c.rules])).rows.map((r) => r.data) : [];
      const reading = await analyse(c, rules);
      const out = await execute(pool, SYSTEM, "recordRegAnalysis", [c.id, reading], `reg-reading:${c.id}`);
      if (out.changed) publish?.({ ...changeOf(out), orgs: [...out.orgs, OPERATOR] });
    } catch (e) {
      log.warn({ change: c.id, error: (e instanceof Error ? e.message : String(e)).slice(0, 300) }, "regulation change not read");
    }
  }
}

/** The sources and how each stood at its last check, for Sila's screens. */
export async function regulationState(q: Q | Pool, sources = SOURCES, everyHours?: number): Promise<NonNullable<State["regulation"]>> {
  const rows = new Map((await (q as Q).query<SourceRow>("select id, url, sha256, text, checked_at, changed_at, error, error_at from reg_sources")).rows.map((r) => [r.id, r]));
  const iso = (x: string | null) => (x ? new Date(x).toISOString() : undefined);
  const out: RegSource[] = sources.map((s) => {
    const r = rows.get(s.id);
    if (waiting.has(s.id)) return { id: s.id, publisher: s.publisher, title: s.title, url: s.url, rules: s.rules, checked: iso(r?.checked_at ?? null), changed: iso(r?.changed_at ?? null), homeOnly: true as const };
    return { id: s.id, publisher: s.publisher, title: s.title, url: s.url, rules: s.rules, checked: iso(r?.checked_at ?? null), changed: iso(r?.changed_at ?? null), ...(r?.error ? { error: r.error } : {}) };
  });
  // (the corpus changes only when it is rebuilt and deployed: read once)
  stale ??= staleRegimes();
  return { every: everyHours ?? watchEvery, sources: out, stale, ...(reads ? { reads: true } : {}) };
}

let stale: ReturnType<typeof staleRegimes> | undefined;
/** the interval the running server watches with, for the screens (set when the watcher starts) */
let watchEvery = 168;
export const watchingEvery = (hours: number) => { watchEvery = hours; };
