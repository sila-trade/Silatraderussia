import { createHash } from "node:crypto";
import type { Pool } from "pg";
import type { SanctionMatch, State } from "@core/types";
import type { Config } from "../config";
import { execute, systemCaller } from "../core/execute";
import type { Q } from "../db/q";
import type { Change } from "../http/bus";
import { changeOf } from "../http/refresh";
import { get as httpGet, type Getter, type Got } from "../lib/get";
import { EXT, LISTS, PARSE, type ListId, type Listed } from "./lists";
import { closer, Index, type Hit } from "./match";
import { OPERATOR } from "@core/gov";
import { screenAgainstLists, screenedLists } from "@core/kyb";

// Sanctions screening (research/18 §6, docs/adr/0021): Sila fetches the lists this deployment screens against (`screenedLists` in the core: Russia's) every day, keeps who they name, and
// screens every company that trades on Sila, and the people who sign for them, against them: a company when it
// arrives or changes its name, everyone again whenever a list changes. A possible match goes to Sila's reviewer once,
// through the rules (`screened`); the reviewer decides. Nothing about a match is decided here.

const SYSTEM = systemCaller();
/** Every list Sila can read, in the order it reads them. */
const READABLE: readonly ListId[] = ["rfm", "un", "pp851", "eu", "ofac", "uk", "us"];
/** the lists screened against: the core's (`screenedLists`, Russia's only: RC-10); a test of the mechanism sets its own */
const ORDER = (): readonly ListId[] => screenedLists();
export function screenAgainst(ids: readonly ListId[] = READABLE) { screenAgainstLists(ids); cached = null; }
type Log = { info: (o: object, m?: string) => void; warn: (o: object, m?: string) => void };

export type ScreeningCtx = {
  /** where the lists come from: each body's own address, or a mirror serving rfm.html, un.xml, eu.xml, ofac.xml, uk.xml and
   *  us.csv (a list kept in the code isn't fetched: `LISTS[id].bundled`) */
  urls: Record<ListId, string>;
  everyHours: number;
  get: Getter;
};

export function screeningFrom(config: Config, get: Getter = httpGet): ScreeningCtx | null {
  if (config.SCREENING !== "on" || !ORDER().length) return null;
  const base = config.SANCTIONS_MIRROR?.replace(/\/$/, "");
  const urls = Object.fromEntries(ORDER().map((id) => [id, base && !LISTS[id].bundled ? `${base}/${id}.${EXT[id]}` : LISTS[id].url])) as Record<ListId, string>;
  return { urls, everyHours: config.SCREENING_EVERY_HOURS, get };
}

// ---------------------------------------------------------------- the lists

type ListRow = { id: ListId; published: string; sha256: string; entries: number; fetched_at: string | null; checked_at: string | null; error: string | null };
// (only the lists screened against: one read before, and no longer screened against here, matches nobody)
const listRows = async (q: Q | Pool) => (await (q as Q).query<ListRow>("select id, published, sha256, entries, fetched_at, checked_at, error from sanction_lists")).rows
  .filter((r) => ORDER().includes(r.id)).sort((a, b) => ORDER().indexOf(a.id) - ORDER().indexOf(b.id));
/** Which versions of the lists a screening was made against. */
const versionOf = (rows: ListRow[]) => rows.filter((r) => r.sha256).sort((a, b) => a.id.localeCompare(b.id)).map((r) => `${r.id}:${r.sha256.slice(0, 16)}`).join(",");

/**
 * Fetch each list that is due (never fetched, or last checked longer ago than `everyHours`), and when its file changed,
 * replace what Sila keeps of it. A list that fails to fetch or parse keeps its last good version, with the error noted.
 */
export async function refreshLists(pool: Pool, ctx: ScreeningCtx, log: Log, force: boolean, publish: (c: Change) => void): Promise<{ changed: ListId[]; failed: ListId[] }> {
  const rows = new Map((await listRows(pool)).map((r) => [r.id, r]));
  const changed: ListId[] = [], failed: ListId[] = [];
  let checked = 0;
  for (const id of ORDER()) {
    const was = rows.get(id);
    if (!force && was?.checked_at && Date.now() - Date.parse(was.checked_at) < ctx.everyHours * 3_600_000 && !was.error) continue;
    try {
      const got = await fetchList(ctx, id);
      if (got.status !== 200) throw new Error(`${got.status} from ${new URL(got.url).host}`);
      const sha256 = createHash("sha256").update(got.body).digest("hex");
      checked++;
      if (was?.sha256 === sha256) {
        await pool.query("update sanction_lists set checked_at = now(), error = null, error_at = null where id = $1", [id]);
        continue;
      }
      const parsed = PARSE[id](got.body.toString("utf8"));
      // a list that suddenly lists far fewer is a cut-off download, not the body lifting half its sanctions
      if (!parsed.entries.length || (was?.entries && parsed.entries.length < was.entries * 0.5)) throw new Error(`only ${parsed.entries.length} listed (was ${was?.entries ?? 0})`);
      if (await replace(pool, id, ctx.urls[id], parsed.published, sha256, parsed.entries)) {
        changed.push(id);
        log.info({ list: id, published: parsed.published, entries: parsed.entries.length }, "sanctions list updated");
      }
    } catch (e) {
      failed.push(id);
      const msg = (e as Error).message.slice(0, 500);
      await pool.query("insert into sanction_lists (id, url, error, error_at) values ($1, $2, $3, now()) on conflict (id) do update set error = $3, error_at = now()", [id, ctx.urls[id], msg]);
      log.warn({ list: id, err: msg }, "sanctions list not fetched");
    }
  }
  // the lists unchanged since the last screening: everyone screened against them stands screened as of now
  if (checked && !changed.length && !failed.length) await pool.query("update screened set at = now() where lists = $1", [versionOf(await listRows(pool))]);
  if (checked || failed.length) publish?.({ orgs: ["*"], shipments: [] });
  return { changed, failed };
}

const ACCEPT = { xml: "application/xml, text/xml", csv: "text/csv", html: "text/html", json: "application/json" } as const;
/**
 * A list as its body publishes it, or as the code keeps it. A connection the site drops is tried twice more
 * (Rosfinmonitoring's resets one now and then); an answer, whatever it is, is the answer.
 */
async function fetchList(ctx: ScreeningCtx, id: ListId): Promise<Got> {
  const kept = LISTS[id].bundled;
  if (kept) return { status: 200, body: Buffer.from(kept()), type: "application/json", url: LISTS[id].url };
  for (let n = 1; ; n++) {
    try {
      return await ctx.get(ctx.urls[id], { maxBytes: 128 * 1024 * 1024, timeoutMs: 300_000, accept: ACCEPT[EXT[id]], ...(LISTS[id].russianCA ? { russianCA: true } : {}) });
    } catch (e) {
      if (n >= 3 || !/ECONNRESET|socket hang up|EPIPE|ECONNABORTED/.test((e as Error).message)) throw e;
    }
  }
}

/** Replace a list's entries with a new version, once: a second run fetching the same version at the same time waits, then skips. */
async function replace(pool: Pool, id: ListId, url: string, published: string, sha256: string, entries: Listed[]): Promise<boolean> {
  const c = await pool.connect();
  try {
    await c.query("begin");
    await c.query("select pg_advisory_xact_lock(hashtext($1))", [`sanction_list:${id}`]);
    if ((await c.query<{ sha256: string }>("select sha256 from sanction_lists where id = $1", [id])).rows[0]?.sha256 === sha256) { await c.query("commit"); return false; }
    await c.query("delete from sanction_entries where list = $1", [id]);
    for (let i = 0; i < entries.length; i += 2000) {
      const chunk = entries.slice(i, i + 2000).map((e) => ({ ref: e.ref, kind: e.kind, names: e.names, countries: e.countries, programs: e.programs, listed_on: e.listedOn ?? null, details: e.details ?? null }));
      await c.query(`insert into sanction_entries (list, ref, kind, names, countries, programs, listed_on, details)
        select $1, x.ref, x.kind, array(select jsonb_array_elements_text(x.names)), array(select jsonb_array_elements_text(x.countries)), array(select jsonb_array_elements_text(x.programs)), x.listed_on, x.details
        from jsonb_to_recordset($2::jsonb) as x(ref text, kind text, names jsonb, countries jsonb, programs jsonb, listed_on text, details text)`, [id, JSON.stringify(chunk)]);
    }
    await c.query(`insert into sanction_lists (id, url, published, sha256, entries, fetched_at, checked_at, error, error_at) values ($1, $2, $3, $4, $5, now(), now(), null, null)
      on conflict (id) do update set url = $2, published = $3, sha256 = $4, entries = $5, fetched_at = now(), checked_at = now(), error = null, error_at = null`, [id, url, published, sha256, entries.length]);
    await c.query("commit");
    return true;
  } catch (e) {
    await c.query("rollback").catch(() => {});
    throw e;
  } finally { c.release(); }
}

// ---------------------------------------------------------------- screening

/** Who is screened: every company that trades on Sila (and its carriers and banks), and the people who sign for them. */
type Subject = { subject: string; org: string; person?: string; signatory?: boolean; kind: "company" | "person"; names: string[] };
const SCREENED_KINDS = ["trading", "broker", "carrier", "bank"];

async function subjects(pool: Pool): Promise<Subject[]> {
  const two = (en: string | null, ru: string | null) => [...new Set([en, ru].map((x) => (x ?? "").trim()).filter(Boolean))];
  const orgs = await pool.query<{ id: string; en: string | null; ru: string | null }>("select id, data->'name'->>'en' as en, data->'name'->>'ru' as ru from orgs where kind = any($1)", [SCREENED_KINDS]);
  const people = await pool.query<{ id: string; org: string; en: string | null; ru: string | null }>(
    `select p.id, p.org, p.data->'name'->>'en' as en, p.data->'name'->>'ru' as ru from people p join orgs o on o.id = p.org
     where o.kind = any($1) and coalesce((p.data->>'admin')::boolean, false) and p.data->>'left' is null`, [SCREENED_KINDS]);
  // the person a supplier named as signing for it, who isn't on Sila
  const sigs = await pool.query<{ id: string; sig: string }>("select id, data->'kyb'->'given'->>'signatory' as sig from orgs where kind = any($1) and data->'kyb'->'given'->>'signatory' is not null", [SCREENED_KINDS]);
  return [
    ...orgs.rows.map((r) => ({ subject: `org:${r.id}`, org: r.id, kind: "company" as const, names: two(r.en, r.ru) })),
    ...people.rows.map((r) => ({ subject: `person:${r.id}`, org: r.org, person: r.id, kind: "person" as const, names: two(r.en, r.ru) })),
    ...sigs.rows.map((r) => ({ subject: `signatory:${r.id}`, org: r.id, signatory: true, kind: "person" as const, names: two(r.sig, null) })),
  ].filter((s) => s.names.length);
}

let cached: { version: string; index: Index; at: number } | null = null;
async function indexFor(pool: Pool, version: string): Promise<Index> {
  if (cached?.version === version) { cached.at = Date.now(); return cached.index; }
  cached = null;
  const lists: { list: ListId; entries: Listed[] }[] = [];
  for (const id of ORDER()) {
    const r = await pool.query<{ ref: string; kind: Listed["kind"]; names: string[]; countries: string[]; programs: string[]; listed_on: string | null; details: string | null }>(
      "select ref, kind, names, countries, programs, listed_on, details from sanction_entries where list = $1 and kind in ('person', 'entity')", [id]);
    lists.push({ list: id, entries: r.rows.map((x) => ({ ref: x.ref, kind: x.kind, names: x.names, countries: x.countries, programs: x.programs, listedOn: x.listed_on ?? undefined, ...(x.details ? { details: x.details } : {}) })) });
  }
  cached = { version, index: new Index(lists), at: Date.now() };
  return cached.index;
}
/** Let the index go when nobody has been screened for a while (it holds the lists in memory). */
export function releaseIndex(idleMs = 15 * 60_000) {
  if (cached && Date.now() - cached.at > idleMs) cached = null;
}

/** A subject's possible matches across its names (English and Russian), each listed person or entity once, closest first. */
export function matchesOf(index: Index, s: Pick<Subject, "kind" | "names">): Hit[] {
  const best = new Map<string, Hit>();
  for (const name of s.names) for (const h of index.screen({ kind: s.kind, name })) {
    const k = `${h.list}:${h.ref}`;
    if (!best.has(k) || closer(h, best.get(k)!) < 0) best.set(k, h);
  }
  return [...best.values()].sort(closer);
}

/** Possible matches for names that aren't parties on Sila (a company's parents, say), against the lists as they stand. */
export async function screenNames(pool: Pool, kind: "company" | "person", names: string[]): Promise<Hit[] | undefined> {
  const version = versionOf(await listRows(pool));
  if (!version) return undefined;
  return matchesOf(await indexFor(pool, version), { kind, names });
}

const cut = (ws: string[]) => ws.slice(0, 20).map((w) => w.slice(0, 80));
const toMatch = (h: Hit): SanctionMatch => ({ list: h.list, ref: h.ref.slice(0, 60), listed: h.listed.slice(0, 300),
  words: h.words.slice(0, 20).map((w) => ({ ours: w.ours.slice(0, 80), listed: w.listed.slice(0, 80), how: w.how })), unmatched: { ours: cut(h.unmatched.ours), listed: cut(h.unmatched.listed) }, countries: h.countries.slice(0, 20).map((c) => c.slice(0, 80)), programs: h.programs.slice(0, 20).map((p) => p.slice(0, 80)),
  ...(h.details ? { details: h.details.slice(0, 300) } : {}) });

/**
 * Screen everyone who is due: new, renamed, or screened against older lists. New possible matches (never raised for
 * this company or person before) go to Sila's reviewer through `screened`; a company waiting for verification gets
 * the screening on its evidence either way.
 */
export async function screenDue(pool: Pool, log: Log, publish: (c: Change) => void): Promise<{ screened: number; raised: number }> {
  const lists = await listRows(pool);
  const version = versionOf(lists);
  if (!version) return { screened: 0, raised: 0 };
  const all = await subjects(pool);
  const done = new Map((await pool.query<{ subject: string; name: string; lists: string }>("select subject, name, lists from screened")).rows.map((r) => [r.subject, r]));
  // a company waiting for verification whose evidence doesn't show the screening's result yet (no line, or the line
  // that says it hasn't been screened)
  const needLine = new Set((await pool.query<{ org: string }>(
    `select org from verifications where state = 'pending_review' and data->>'person' is null
       and (not (data->'evidence' @> '[{"label":{"en":"Sanctions lists"}}]'::jsonb) or data->'evidence' @> '[{"label":{"en":"Sanctions lists"},"ok":null}]'::jsonb)`)).rows.map((r) => r.org));
  const due = all.filter((s) => {
    const d = done.get(s.subject);
    return !d || d.name !== s.names.join(" | ") || d.lists !== version || (s.kind === "company" && needLine.has(s.org));
  });
  if (!due.length) return { screened: 0, raised: 0 };
  const index = await indexFor(pool, version);
  // companies first, so a pending verification's line exists before its signatory's matches are added to it
  due.sort((a, b) => Number(a.kind === "person") - Number(b.kind === "person"));
  let raised = 0;
  for (const s of due) {
    const hits = matchesOf(index, s);
    const had = new Set((await pool.query<{ k: string }>("select list || ':' || ref as k from sanction_hits where subject = $1", [s.subject])).rows.map((r) => r.k));
    const fresh = hits.filter((h) => !had.has(`${h.list}:${h.ref}`));
    if (fresh.length || (s.kind === "company" && needLine.has(s.org))) {
      const key = `screen:${s.subject}:${version}:${createHash("sha256").update(fresh.map((h) => `${h.list}:${h.ref}`).join(",")).digest("hex").slice(0, 16)}`;
      const out = await execute(pool, SYSTEM, "screened", [s.org, { ...(s.person ? { person: s.person } : {}), ...(s.signatory ? { signatory: true } : {}), name: s.names[0].slice(0, 300), matches: fresh.slice(0, 50).map(toMatch) }], key);
      if (out.changed) publish?.({ ...changeOf(out), orgs: [...out.orgs, OPERATOR] });
      for (const h of fresh) await pool.query("insert into sanction_hits (subject, list, ref, org, name, listed, words) values ($1, $2, $3, $4, $5, $6, $7) on conflict do nothing", [s.subject, h.list, h.ref, s.org, s.names[0], h.listed, JSON.stringify(h.words)]);
      if (fresh.length) { raised++; log.info({ subject: s.subject, matches: fresh.length, closest: `${fresh[0].list}:${fresh[0].ref}` }, "possible sanctions match"); }
    }
    await pool.query(`insert into screened (subject, org, name, lists, matches, at) values ($1, $2, $3, $4, $5, now())
      on conflict (subject) do update set org = $2, name = $3, lists = $4, matches = $5, at = now()`, [s.subject, s.org, s.names.join(" | "), version, hits.length]);
  }
  // the screens that show these companies (theirs, and Sila's) hear they were screened; nobody else refetches for it
  publish?.({ orgs: [OPERATOR, ...new Set(due.map((s) => s.org))], shipments: [] });
  return { screened: due.length, raised };
}

// ---------------------------------------------------------------- what the screens show

/** The lists as last checked, and when each of these companies was last screened (for the State the screens read). */
export async function screeningState(q: Q | Pool, orgs: string[]): Promise<NonNullable<State["screening"]>> {
  const lists = (await listRows(q)).filter((r) => r.sha256).map((r) => ({ id: r.id, published: r.published, ...(r.checked_at ? { checked: r.checked_at } : {}) }));
  const at = orgs.length ? (await (q as Q).query<{ org: string; at: string }>("select org, at from screened where subject = any($1)", [orgs.map((o) => `org:${o}`)])).rows : [];
  return { lists, orgs: Object.fromEntries(at.map((r) => [r.org, new Date(r.at).toISOString()])) };
}

/** For Sila's admin: each list, when it was published and checked, and any error; how many are screened and matched. */
export async function screeningStatus(pool: Pool) {
  const lists = (await listRows(pool)).map((r) => ({ ...r, name: LISTS[r.id]?.name }));
  const n = (await pool.query<{ screened: number; matched: number; hits: number }>(
    "select (select count(*)::int from screened) as screened, (select count(*)::int from screened where matches > 0) as matched, (select count(*)::int from sanction_hits) as hits")).rows[0];
  return { lists, ...n };
}
