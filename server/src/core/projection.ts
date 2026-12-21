import type { Pool } from "pg";
import { onImporterSide } from "@core/policy";
import { plainAccount, usListsOnly, verifiedAccounts } from "@core/kyb";
import { registeredDay } from "@core/declared";
import { askedOnly, askersOf, inReleaseOrder, nameGoods, nameItems, partiesOf, strangersOn } from "@core/engine";
import { askedBrief, seesDoc, seesGovSide, viewFor } from "@core/view";
import { carries, lookupKey, registered } from "@core/lookup";
import { VERSION } from "@core/seed";
import type { Doc, KybAlert, Org, Person, Shipment, State, Ws } from "@core/types";
import { snapshot, type Q } from "../db/q";
import { benchmarkStatesFor, benchmarksFor } from "../reference/comtrade";
import { regulationState } from "../regulation/watch";
import { screeningState } from "../screening/screening";
import { latestRates, ratesOn } from "../reference/fx";
import { latestCountryRisk } from "../reference/country-risk";
import { DECLARED, emptyState } from "./rows";
import { clock } from "@core/env";
import { HOME } from "@core/home";
import { homeDay } from "../../../web/src/lib/format";
import { openRow } from "./sealed";

// What one viewer sees, in the State shape the screens read (docs/architecture/ARCHITECTURE.md §5). Everything is
// scoped in SQL by the viewer's company, workspace and post; what is left is trimmed of what other companies keep to
// themselves (their people's e-mail addresses, request links they didn't send), and of the documents the importer
// hasn't released to the viewer (docs/adr/0014).

export type Viewer =
  | { kind: "seat"; ws: Ws; org: string; person: string; post?: string }
  | { kind: "link"; org: string; shipment: string; request: string };

type Row = { id: string; data: unknown };

async function rows<T>(q: Q, table: string, where: string, params: unknown[], extra = ""): Promise<T[]> {
  return (await q.query<Row>(`select id, data from ${table} where ${where} ${extra}`, params)).rows.map((x) => openRow(table, x.data) as T);
}

/** A government body or Sila itself: in everyone's directory, its officers nobody's contacts. */
const shared = (o?: Pick<Org, "kind">) => !!o && (o.kind === "customs" || o.kind === "agency" || o.kind === "operator");

const RECENT = { notices: 300, messages: 1000, mails: 500, audit: 1000 };
/** A seat's messages: its company's, but one written to a person only for them and whoever wrote it ($1 the company,
 * $2 the person) */
const MESSAGES = "(from_org = $1 or to_org = $1) and (to_person is null or to_person = $2 or by_person = $2)";

/**
 * The files a viewer's state carries: the ones still moving, and the ones finished (declared or cancelled) within the
 * last 90 days. Older ones come when asked for: a file opened by its address, or the whole history. So a company's,
 * a post's or Sila's years of files never load at once.
 */
/** Not done: not cancelled, and its goods not released (web: engine.ts isDone). */
export const NOT_DONE = `not cancelled and decl_state <> 'released' and data->'declaration'->'release' is null`;
const CURRENT = `((not cancelled and decl_state not in ${DECLARED}) or updated_at > now() - interval '90 days')`;
/** `only`: a change's files alone, for a screen that holds the rest (merge.ts): the files' rows those files', the rest
 * of the state as the whole state has it; with `since` (a read's `cursor`), of the viewer's own lists only what was
 * written after it. `posts`: the posts a customs or agency desk shows (deskPosts). */
export type Reach = { files?: string[]; history?: boolean; only?: string[]; since?: string; posts?: string[]; alone?: boolean; upTo?: number };
// `alone`: the `files` asked for and no other, with everything else they need, rules and posts too: one file's PDF is
// made from that file, not from all the viewer's (AR-04)
// `upTo`: a screen's read carries at most this many files, those changed last first, besides the `files` asked for by
// name: a page of them, and "show more" asks one page more (AR-03, DR-11, PP-08)
export const FILES_PAGE = 200, PAGES_MAX = 50;

/**
 * The posts whose files a customs or agency desk reads: the ones its desk shows (the location picked) and its
 * person's own, where it opens; every post where it asks for every one ("all") or its person has none and it asks for
 * none (customs' pre-arrival desk, until a post is picked: PP-08). A file elsewhere comes when asked for (by its address,
 * or found by its number: lookup). Any other viewer's files aren't read by post (null).
 */
export function deskPosts(v: Viewer, reach: Pick<Reach, "posts">): string[] | null {
  if (v.kind !== "seat" || (v.ws !== "customs" && v.ws !== "agency") || reach.posts?.includes("all")) return null;
  const posts = [...(v.post ? [v.post] : []), ...(reach.posts ?? [])];
  return posts.length ? [...new Set(posts)] : null;
}

/** One viewer's state, read in one snapshot so that no command shows half done (`q` for a caller already in one). */
export async function projection(pool: Pool | Q, v: Viewer, reach: Reach = {}): Promise<State> {
  return "connect" in pool ? snapshot(pool as Pool, (q) => project(q, v, reach)) : project(pool, v, reach);
}

/**
 * The same, with the moment a later read asks its lists' changes since: a minute before the snapshot, so a write still
 * committing as it was taken comes again (and is merged once); and the snapshot itself, which says what was written
 * after it (http/kept.ts).
 */
export async function projectionSince(pool: Pool, v: Viewer, reach: Reach = {}): Promise<{ st: State; cursor: string; snap: string }> {
  return snapshot(pool, async (q) => {
    const at = (await q.query<{ c: string; snap: string }>("select now() - interval '1 minute' as c, pg_current_snapshot()::text as snap")).rows[0];
    return { cursor: at.c, snap: at.snap, st: await project(q, v, reach) };
  });
}

/** The notices a person reads: their own, their desk's, and their post's. */
const NOTICES = "org = $1 and ws = $2 and (person is null or person = $3) and (post is null or $4::text is null or post = $4)";
const noticesOf = (v: Extract<Viewer, { kind: "seat" }>) => [v.org, v.ws, v.person, v.post ?? null];

/** What is a person's own in their state, not their company's desk's: their notices, and a head of post's integrity
 * briefs (http/kept.ts). */
export async function personal(pool: Pool, v: Extract<Viewer, { kind: "seat" }>): Promise<Pick<State, "notices" | "briefs" | "messages">> {
  return snapshot(pool, async (q) => {
    const briefs = await briefsSeen(q, v);
    return {
      notices: await rows(q, "notices", NOTICES, noticesOf(v), `order by at desc limit ${RECENT.notices}`),
      // (one written to a person: only they and whoever wrote it, never a colleague handed the desk's read)
      messages: await rows(q, "messages", MESSAGES, [v.org, v.person], `order by at desc limit ${RECENT.messages}`),
      briefs: briefs ? await rows(q, "briefs", briefs[0], briefs[1], "order by id desc") : emptyState().briefs,
    };
  });
}

/** How many of each of the viewer's own lists its state carries, newest first (a screen merging changes keeps as many). */
export const capsOf = (v: Viewer) => ({ ...RECENT, audit: v.kind === "seat" && (v.ws === "admin" || v.ws === "customs") ? RECENT.audit : 300 });

/** Which of these files the viewer may read (a change's files, before it is told which to fetch again). */
export async function visibleFiles(pool: Pool, v: Viewer, ids: string[]): Promise<string[]> {
  if (!ids.length) return [];
  const [where, params] = scopeOf(v);
  return (await pool.query<{ id: string }>(`select id from shipments where id = any($${params.length + 1}) and (${where})`, [...params, ids])).rows.map((r) => r.id);
}

/** How many of the viewer's files the state leaves out (finished more than 90 days ago, not asked for), at its desk's
 * posts. */
export async function olderFiles(pool: Pool, v: Viewer, reach: Pick<Reach, "posts"> = {}): Promise<number> {
  if (v.kind === "link") return 0;
  const [where, params] = scopeOf(v), posts = deskPosts(v, reach);
  return Number((await pool.query<{ n: string }>(`select count(*) as n from shipments where (${where}) and not ${CURRENT}${posts ? ` and post = any($${params.length + 1})` : ""}`,
    posts ? [...params, posts] : params)).rows[0].n);
}

/** The files a read carries before it is cut short (upTo): the viewer's, current unless the history or particular files
 * were asked for, and at a customs or agency desk those at its posts; as a where clause and its parameters. */
function filesWhere(v: Viewer, reach: Reach): [string, unknown[]] {
  const [scope, params] = scopeOf(v), posts = deskPosts(v, reach);
  const near = [v.kind === "link" || reach.history ? "" : CURRENT, posts ? `post = any($${params.length + 2})` : ""].filter(Boolean).join(" and ");
  return near ? [`(${scope}) and ((${near}) or id = any($${params.length + 1}))`, [...params, reach.files ?? [], ...(posts ? [posts] : [])]] : [`(${scope})`, params];
}

/** How many of the files a read would carry its `upTo` leaves out, for "show more" (AR-03). */
export async function moreFiles(pool: Pool, v: Viewer, reach: Reach): Promise<number> {
  if (v.kind === "link" || !reach.upTo) return 0;
  const [all, params] = filesWhere(v, { ...reach, files: [] });
  const n = Number((await pool.query<{ n: string }>(`select count(*) as n from shipments where ${all}`, params)).rows[0].n);
  return Math.max(0, n - reach.upTo);
}

/**
 * A customs or agency desk's open files at each post, for its location picker, as its desk counts them: customs' the
 * files still before it (web: isOpenForCustoms), an agency's those it still acts on (agencyLive, written on each file).
 */
export async function postCounts(pool: Pool, v: Viewer): Promise<Record<string, number> | undefined> {
  if (v.kind !== "seat" || (v.ws !== "customs" && v.ws !== "agency")) return undefined;
  const open = v.ws === "customs"
    ? [`shared and ${NOT_DONE} and (eta is null or (eta at time zone $1)::date >= $2::date) and ${ownAccount(3)}`, [HOME.timeZone, homeDay(new Date(clock()).toISOString()), v.person]] as const
    : [`$1 = any(agency_orgs) and not cancelled and $1 = any(agencies_live) and ${ownAccount(2)}`, [v.org, v.person]] as const;
  const { rows: r } = await pool.query<{ post: string; n: number }>(`select post, count(*)::int as n from shipments where ${open[0]} and ${CURRENT} group by post`, [...open[1]]);
  return Object.fromEntries(r.map((x) => [x.post, x.n]));
}

/**
 * The files a customs or agency desk may read, at any post and of any age, that carry a number as its screen matches
 * it (core lookup.ts): candidates found by their numbers and their documents', then matched on what the viewer sees of
 * them, so a document kept from it finds nothing.
 */
export async function lookupFiles(pool: Pool, v: Viewer, q: string): Promise<string[]> {
  const k = lookupKey(q), raw = q.trim().toLowerCase();
  if (k.length < 3) return [];
  const [scope, params] = scopeOf(v), n = params.length;
  const bare = (x: string) => `regexp_replace(lower(${x}), '\\s', '', 'g') like $${n + 1}`;
  const own = ["id", ...["invoice", "bl", "awb", "cmr", "do", "container", "plate"].map((r) => `data->'refs'->>'${r}'`), "data->'declaration'->>'tempNo'", "data->'declaration'->>'finalNo'"].map(bare);
  const { rows: found } = await pool.query<{ id: string }>(`select id from shipments where (${scope}) and (${own.join(" or ")}
    or id in (select shipment from docs where shipment is not null and (${bare("number")} or lower(number) = $${n + 2} or fingerprint = $${n + 2}))) limit 50`,
  [...params, `%${k.replace(/[%_\\]/g, "\\$&")}%`, raw]);
  if (!found.length) return [];
  const st = await projection(pool, v, { only: found.map((r) => r.id), posts: ["all"] });
  const docs = new Set(registered(st, q).map((d) => d.id));
  return st.shipments.filter((s) => carries(st, s, k) || s.docs.some((id) => docs.has(id))).map((s) => s.id);
}

/** Which integrity briefs a viewer may read, as a where clause and its parameters (none: null). */
export async function briefsSeen(q: Q, v: Viewer): Promise<[string, unknown[]] | null> {
  if (v.kind !== "seat") return null;
  if (v.ws === "admin") return ["true", []];
  if (v.ws !== "customs") return null;
  const head = (await q.query("select 1 from people where id = $1 and (data->>'admin')::boolean and data->>'left' is null", [v.person])).rowCount;
  return head ? ["$1::text is null or post = $1", [v.post ?? null]] : null;
}

/** At a body every account shares (customs, an agency, Sila), the files of the viewer's own account: those whose
 * importer works under the account the viewer does (Org.world, Person.world; none, where the platform keeps no accounts
 * apart). The person is parameter `n`. */
const ownAccount = (n: number) =>
  `importer in (select id from orgs where coalesce(data->>'world', '') = (select coalesce(data->>'world', '') from people where id = $${n}))`;

/** Which files a viewer may read at all, as a where clause and its parameters. */
function scopeOf(v: Viewer): [string, unknown[]] {
  if (v.kind === "link") return ["id = $1", [v.shipment]];
  // (each account's people at the shared bodies read its own files: the broker account's customs desk listed the user
  // account's file, live run 1 December)
  // (Sila's own reads, person "system", are no one's account: a bank set's PDF is built from the whole set, api.ts)
  if (v.ws === "admin") return v.person === "system" ? ["true", []] : [ownAccount(1), [v.person]];
  // every officer sees every file sent in, but one its importer cancelled, which leaves the desk (the owner, 31
  // October); each one's own post is only where their desk starts (web: the location filter)
  if (v.ws === "customs") return [`shared and not cancelled and ${ownAccount(1)}`, [v.person]];
  if (v.ws === "agency") return [`$1 = any(agency_orgs) and not cancelled and ${ownAccount(2)}`, [v.org, v.person]];
  return ["$1 = any(parties)", [v.org]];
}

async function project(q: Q, v: Viewer, asked: Reach = {}): Promise<State> {
  const reach = asked.alone ? { ...asked, only: asked.files ?? [] } : asked;
  const st = emptyState("2026-01-01T00:00:00.000Z");
  st.v = VERSION;
  st.rules = inReleaseOrder(await rows<State["rules"][number]>(q, "rules", "true", []));
  st.measures = await rows(q, "measures", "true", []);
  for (const r of (await q.query<Row>("select id, data from posts")).rows) st.posts[r.id] = r.data as State["posts"][string];
  // whether Sila's fee is on and its details for invoices (finance.ts): the wizard's fee line and the balance read them
  for (const r of (await q.query<Row>("select id, data from finance")).rows) st.finance![r.id] = r.data as NonNullable<State["finance"]>[string];

  const admin = v.kind === "seat" && v.ws === "admin";
  // the files: the ones the viewer may read (filesWhere), a screen's up to its page
  const [scope, params] = scopeOf(v), posts = deskPosts(v, reach);
  const [all, allParams] = filesWhere(v, reach);
  // (a page: the files changed last, and those asked for by name)
  const n = allParams.length, paged = reach.upTo ? ` and (id = any($${n + 1}) or id in (select id from shipments where ${all} order by updated_at desc, id limit ${Math.trunc(reach.upTo)}))` : "";
  const files: Shipment[] = reach.only
    ? await rows(q, "shipments", `(${scope}) and id = any($${params.length + 1})${posts ? ` and (post = any($${params.length + 2}) or id = any($${params.length + 3}))` : ""}`,
      [...params, reach.only, ...(posts ? [posts, reach.files ?? []] : [])], "order by opened_at desc")
    : await rows(q, "shipments", `${all}${paged}`, paged ? [...allParams, reach.files ?? []] : allParams, "order by opened_at desc");
  // a change's files alone: who is on all the viewer's files, for what depends on all of them (the papers, whose
  // people's addresses it sees, the government side's officers)
  const light = reach.only ? (await q.query<{ importer: string; exporter: string; broker: string | null; forwarder: string | null; agent: string | null; line: string | null; awaiting: string | null }>(
    `select importer, exporter, broker, forwarder, agent, line, awaiting_broker as awaiting from shipments where ${all}`, allParams)).rows : undefined;
  const importers = light ? light.map((r) => r.importer) : files.map((s) => s.importer);
  st.shipments = files;
  const ids = files.map((s) => s.id);
  const byId = new Map(files.map((s) => [s.id, s]));

  // documents on them, and the company papers and appointments they point at
  for (const d of await rows<State["docs"][string]>(q, "docs", "shipment = any($1)", [ids])) st.docs[d.id] = d;
  const refs = files.flatMap((s) => [...s.docs, ...s.checklist.map((i) => i.doc).filter((x): x is string => !!x)]).filter((d) => !st.docs[d]);

  st.requests = await rows(q, "requests", "shipment = any($1)", [ids]);
  st.reviews = await rows(q, "reviews", "shipment = any($1)", [ids]);
  st.bankSets = await rows(q, "bank_sets", "shipment = any($1)", [ids]);
  // what the regulation watcher found, and the sources it reads: Sila's to review (ADR 0016)
  // each month's integrity brief: the post's head's (the head of the pre-arrival desk: every post's), and Sila's
  const briefs = await briefsSeen(q, v);
  if (briefs) st.briefs = await rows(q, "briefs", briefs[0], briefs[1], "order by id desc");
  if (admin) {
    st.regChanges = await rows(q, "reg_changes", "true", [], "order by at desc limit 500");
    st.regulation = await regulationState(q);
  }

  // the viewer's journal with Sila (decision В-41): a company's own; Sila's administrator reads every company's
  if (v.kind === "seat") st.billing = await rows(q, "billing_ledger", admin ? "true" : "org = $1", admin ? [] : [v.org], "order by at desc limit 500");

  // the viewer's own lists, newest first; to a screen that holds them, what was written since its last read (merge.ts)
  const caps = capsOf(v), since = reach.only && reach.since ? reach.since : undefined;
  const recent = <T>(table: keyof typeof caps, where: string, params: unknown[]) => {
    const col = table === "audit" ? "created_at" : "updated_at";
    return since ? rows<T>(q, table, `(${where}) and ${col} > $${params.length + 1}`, [...params, since], `order by at desc limit ${caps[table]}`)
      : rows<T>(q, table, where, params, `order by at desc limit ${caps[table]}`);
  };
  if (v.kind === "seat") {
    st.mandates = admin ? await rows(q, "mandates", "true", []) : await rows(q, "mandates", "importer = $1 or broker = $1", [v.org]);
    // (in the order the applications came in: a row a reviewer marks keeps its place in the queue)
    st.verifications = admin ? await rows(q, "verifications", "org not in (select id from orgs where data->'removed' is not null)", [], "order by created_at, id") : (await rows<State["verifications"][number]>(q, "verifications", "org = $1", [v.org], "order by created_at, id")).map((x) => ({
      // (its own application shows that it was screened, never the result: a possible match is the reviewer's alone)
      ...x, evidence: x.evidence.map((e) => (e.label.en === "Sanctions lists" ? { ...e, ok: null, note: SCREENED, matches: undefined } : e)),
    }));
    st.notices = await recent("notices", NOTICES, noticesOf(v));
    // (one written to a person: only they and whoever wrote it)
    st.messages = await recent("messages", MESSAGES, [v.org, v.person]);
    // the e-mails Sila sent this company; what it sent another company (a request, a message's copy) is theirs alone
    st.mails = admin ? await recent("mails", "true", []) : await recent("mails", "to_org = $1", [v.org]);
    st.audit = admin ? await recent("audit", "true", [])
      : v.ws === "customs" ? await recent("audit", "ws = 'customs' and ($1::text is null or post = $1)", [v.post ?? null])
        : await recent("audit", "org = $1", [v.org]);
  } else {
    st.messages = await recent("messages", "shipment = $1 and (from_org = $2 or to_org = $2)", [v.shipment, v.org]);
  }
  // a broker's requests: what each shipment an appointment it hasn't answered was signed for is, and from whom, and the
  // shipments its clients asked it to take on
  if (v.kind === "seat" && v.ws === "broker") {
    const asking = st.mandates.filter((m) => m.broker === v.org && m.state === "requested").map((m) => m.importer);
    st.asked = (await rows<Shipment>(q, "shipments", "awaiting_broker = $1 and (importer = any($2) or broker_asked) and not cancelled", [v.org, asking]))
      .filter((s) => s.broker !== v.org && (s.brokerAskedAt || !s.broker))
      .map((s) => askedBrief(st, s));
  }
  // the papers the files use, and the viewer's own (a broker sees its clients')
  const clients = st.mandates.filter((m) => m.state === "active" && v.kind === "seat" && m.broker === v.org).map((m) => m.importer);
  const paperOrgs = [...new Set([...importers, ...(v.kind === "seat" ? [v.org] : []), ...clients])];
  st.papers = admin ? await rows(q, "papers", "true", []) : await rows(q, "papers", "org = any($1)", [paperOrgs]);
  const more = [...refs, ...st.papers.map((p) => p.doc), ...st.mandates.map((m) => m.doc).filter((x): x is string => !!x)].filter((d) => !st.docs[d]);
  if (more.length) for (const d of await rows<State["docs"][string]>(q, "docs", "id = any($1)", [[...new Set(more)]])) st.docs[d.id] = d;
  // eBLs received from other platforms that their holder hasn't attached to a file yet
  if (v.kind === "seat" && (v.ws === "trade" || v.ws === "broker")) for (const d of await rows<State["docs"][string]>(q, "docs", "shipment is null and type = 'EBL' and data->'ebl'->>'holder' = $1", [v.org])) st.docs[d.id] = d;

  // the companies: the directory (everyone who isn't a trader or a bank, nor removed; and the banks registered on Sila and
  // verified, which a seller names as its own bank), and every trader and bank the viewer deals with
  // (a bank is named by the importer that shared a file with it, its contact with it). A brokerage someone invited that
  // hasn't registered is that someone's contact, not the directory's: only those who deal with it see it.
  // (and the companies the viewer worked with on files since deleted or cleared, kept on its account)
  // (a company on a file only by a document asked of it knows who asked it there, nobody else: view.ts releasedTo)
  const only = new Set(admin ? [] : files.filter((s) => askedOnly(s, v.org)).map((s) => s.id));
  const known = v.kind === "seat" && !admin ? (await q.query<{ p: string[] }>("select array(select jsonb_array_elements_text(coalesce(data->'partners', '[]'::jsonb))) as p from orgs where id = $1", [v.org])).rows[0]?.p ?? [] : [];
  const traders = new Set<string>([
    ...known,
    ...files.flatMap((s) => (only.has(s.id) ? askersOf(s, v.org) : [s.importer, s.exporter, s.forwarder, s.agent, s.broker, s.line, s.createdBy, s.bl?.issuer, s.bl?.shipper, s.bl?.consignee, ...s.checklist.map((i) => i.owner), ...(s.releases ?? []).flatMap((r) => r.to)]).filter((x): x is string => !!x)),
    ...st.mandates.flatMap((m) => [m.importer, m.broker]), ...st.messages.flatMap((m) => [m.from, m.to]),
    ...st.requests.filter((r) => !only.has(r.shipment) || r.from === v.org || r.to === v.org).flatMap((r) => [r.from, r.to]),
    ...Object.values(st.docs).filter((d) => !only.has(d.shipment ?? "") || d.submittedBy === v.org || d.issuer === v.org).flatMap((d) => [d.issuer, d.submittedBy, d.holder, d.consignee].filter((x): x is string => !!x)),
    ...st.verifications.map((x) => x.org), ...(st.asked ?? []).flatMap((x) => [x.exporter, ...(x.docs ?? []).map((d) => d.owner)]), v.org,
  ]);
  // (a company of an account the platform keeps apart is offered only its account's companies, and the bodies every
  // account shares: demo-accounts.ts accountsWorld, Org.world)
  const world = admin ? "" : (await q.query<{ w: string | null }>("select data->>'world' as w from orgs where id = $1", [v.org])).rows[0]?.w ?? "";
  const ours = "(coalesce(data->>'world', '') = $2 or kind in ('customs', 'agency', 'operator'))";
  const orgs = admin ? await rows<Org>(q, "orgs", "true", []) : await rows<Org>(q, "orgs", `(${ours} and ((kind not in ('trading', 'bank') and not (kind = 'broker' and coalesce((data->>'member')::boolean, false) = false) and data->'removed' is null) or (kind = 'bank' and coalesce((data->>'member')::boolean, false) and data->>'verified' = 'verified' and data->'removed' is null))) or id = any($1)`, [[...traders], world]);
  for (const o of orgs) st.orgs[o.id] = admin ? o : withoutMatches(o, v.org);
  // the papers a company gave to be verified (its registry extract, its bank's letter): Sila's reviewer opens them to
  // decide, and the company sees its own
  const given = orgs.filter((o) => admin || o.id === v.org).flatMap((o) => [o.kyb?.given?.extract, o.kyb?.given?.letter, ...(o.kyb?.accounts ?? []).map((x) => x.letter)])
    // and the buyer (and its bank) on a file see the seller's bank letter for the account that file's payments are
    // checked against: the original, beside the number (the owner, 3 November)
    .concat(files.filter((s) => !only.has(s.id) && (s.importer === v.org || s.bank === v.org)).flatMap((s) => {
      const seller = orgs.find((o) => o.id === s.exporter), vs = verifiedAccounts(seller);
      const named = s.sellerAccount ? vs.filter((x) => plainAccount(x.iban) === plainAccount(s.sellerAccount)) : [];
      return (named.length ? named : vs).map((x) => x.letter);
    }))
    .filter((d): d is string => !!d && !st.docs[d]);
  if (given.length) for (const d of await rows<State["docs"][string]>(q, "docs", "id = any($1)", [[...new Set(given)]])) st.docs[d.id] = d;
  // an importer's earlier products, for the agencies' first-import rule, without showing them the files
  if (v.kind === "seat" && v.ws === "agency") {
    const imps = [...new Set(importers)];
    const r = await q.query<{ importer: string; hs: string[] }>(
      `select importer, array_agg(distinct substr(l->>'hs', 1, 6)) as hs from shipments, jsonb_array_elements(data->'lines') l where decl_state in ${DECLARED} and importer = any($1) group by importer`, [imps]);
    for (const x of r.rows) if (st.orgs[x.importer]) st.orgs[x.importer] = { ...st.orgs[x.importer], imported: [...new Set([...(st.orgs[x.importer].imported ?? []), ...x.hs])] };
  }

  const people = admin ? await rows<Person>(q, "people", "true", []) : await rows<Person>(q, "people", "org = any($1)", [Object.keys(st.orgs)]);
  // the companies the viewer works with: on its shipments, or under an appointment. Their people's work addresses are
  // the viewer's to see (who Sila writes to there); a government body's officers, and anyone else's, are not
  const partners = new Set([...(light ? light.flatMap((r) => [r.exporter, r.forwarder, r.agent, r.importer, r.broker, r.line, r.awaiting]) : files.flatMap((s) => (only.has(s.id) ? askersOf(s, v.org) : [...partiesOf(s), s.line, s.awaitingBroker].filter((x) => !x || !strangersOn(s, v.org).includes(x))))),
    ...st.mandates.flatMap((m) => [m.importer, m.broker]), ...known]
    .filter((x): x is string => !!x && x !== v.org && !shared(st.orgs[x])));
  // a government body's officers are known to those who work with it on a file: the importer's side and the bodies
  const govSide = admin || shared(st.orgs[v.org]) || (light ? light.some((r) => r.importer === v.org || r.broker === v.org) : files.some((s) => seesGovSide(st, s, v.org)));
  for (const p of people) {
    if (!govSide && shared(st.orgs[p.org]) && st.orgs[p.org]?.kind !== "operator") continue;
    st.people[p.id] = admin || p.org === v.org ? p : { ...p, email: partners.has(p.org) ? p.email : "", digest: undefined, checking: undefined, invited: undefined };
  }

  // who asked to join customs is for its heads to decide: an officer reads only the links it made
  if (!admin && v.kind === "seat" && st.orgs[v.org]?.joins && !st.people[v.person]?.admin) {
    const j = st.orgs[v.org].joins!;
    st.orgs[v.org] = { ...st.orgs[v.org], joins: { links: j.links.filter((l) => l.by === v.person), asks: [] } };
  }

  // a body's log lists what its own people did there (and what Sila did for it), not someone no longer on its roll
  if (!admin && v.kind === "seat" && (v.ws === "customs" || v.ws === "agency")) {
    const names = people.filter((p) => p.org === v.org).map((p) => `${p.name.en} (`);
    st.audit = st.audit.filter((e) => !e.who.en.includes(" (") || names.some((x) => e.who.en.startsWith(x)));
  }
  // a request link is between the company that sent it and the one it is for: nobody else on the file holds it
  st.requests = st.requests.map((r) => (admin || r.from === v.org || r.to === v.org ? r : { ...r, token: "" }));
  // UN Comtrade's benchmarks for the products and origins on the goods lines in view, and each product from every country:
  // customs' alone, so a trader never sees the reference prices its values are compared with
  const keys = new Set<string>();
  for (const l of [...st.shipments.flatMap((s) => s.lines ?? []), ...Object.values(st.docs).flatMap((d) => d.lines ?? [])]) {
    const hs = String(l.hs ?? "").replace(/\D/g, "");
    if (hs.length >= 6 && /^[A-Za-z]{2}$/.test(l.origin ?? "")) keys.add(`${hs.slice(0, 6)}-${l.origin.toUpperCase()}`).add(`${hs.slice(0, 6)}-WLD`);
  }
  const values = admin || (v.kind === "seat" && v.ws === "customs");
  st.benchmarks = values ? await benchmarksFor(q, [...keys]) : {};
  // and, where there is none, why: Comtrade has none, or the last try failed (not fetched yet where neither)
  st.benchmarkStates = values ? await benchmarkStatesFor(q, [...keys]) : {};
  // the sanctions lists as last checked, and when the companies in view were last screened against them
  st.screening = await screeningState(q, Object.keys(st.orgs));
  // the Bank of Russia's rates the estimates convert with, so the browser's match the server's
  st.fx = await latestRates(q);
  // and the table of each day a filed declaration in view was registered on (RF-05)
  st.fxDays = await ratesOn(q, [...new Set(st.shipments.map(registeredDay).filter((d): d is string => !!d))]);
  // and FATF's lists as last read, so the browser weighs countries as the server does
  { const r = await latestCountryRisk(q); if (r) st.countryRisk = { asOf: r.asOf, source: r.source, callForAction: r.callForAction, monitored: r.monitored }; }
  // each file's goods named as Sila names them now, from its tariff lines and invoice (not as when it was opened)
  for (const s of st.shipments) { nameGoods(st, s); nameItems(st, s); }
  // a document set is its maker's and the importer's side's, and the bank's it was presented to; the view is made from
  // them all first, since it tells a party that doesn't see them where the documents stand (view.ts bankDocs: the agent
  // read them "with the bank until the importer pays" after the bank released them, R22b)
  // (the appointments in force on the viewer's files, between each file's importer and its broker: the acts are worked out
  // on them, so a step falls to the broker that runs a file for its client off Sila in every party's view, never to the
  // bank that asked for it (audit R2-89); the view keeps only the viewer's own)
  const own = st.mandates ?? [], pairs = files.filter((s) => !!s.broker).map((s) => [s.importer, s.broker!]);
  if (!admin && pairs.length) {
    const more = (await rows<State["mandates"][number]>(q, "mandates", "state = 'active' and (importer, broker) in (select * from unnest($1::text[], $2::text[]))", [pairs.map((x) => x[0]), pairs.map((x) => x[1])]))
      .filter((m) => !own.some((o) => o.id === m.id));
    st.mandates = [...own, ...more];
  }
  const seen = viewFor(st, v.org);
  seen.mandates = own;
  seen.bankSets = (seen.bankSets ?? []).filter((x) => { const s = byId.get(x.shipment); return admin || x.org === v.org || x.to === v.org || x.via === v.org || (s && onImporterSide(s, v.org)); });
  // (Sila's rules and the posts change for everyone, and a screen then reads everything again: a change's files go
  // without them, refresh.ts)
  return asked.only ? { ...seen, rules: [], posts: {} } : seen;
}

/**
 * A possible sanctions match is not a finding: that there is one, who it might be and on which list are for Sila's
 * reviewers alone (the owner, 3 November: never flagged to anyone, the company itself included). Only what the reviewer
 * confirmed reaches others, as the public fact it is (a suspension, or a US export-control list), without the matches.
 */
const SCREENED = { en: "Screened against the sanctions lists; Sila's reviewer decides with the application", ru: "Проверено по санкционным спискам; решение по заявке принимает проверяющий Sila" };
const CONFIRMED = { en: "On a sanctions list, confirmed by Sila's reviewer", ru: "В санкционном списке, подтверждено проверяющим Sila" };
const CONFIRMED_US = { en: "On a US export-control list, confirmed by Sila's reviewer", ru: "В экспортно-контрольном списке США, подтверждено проверяющим Sila" };
function withoutMatches(o: Org, viewer: string): Org {
  // who a company works with is its own to read
  if (o.partners && o.id !== viewer) { o = { ...o }; delete o.partners; }
  // who asked to join customs, and its heads' links, are customs' own (an officer who isn't a head: below)
  if (o.joins && o.id !== viewer) { o = { ...o }; delete o.joins; }
  // a plant's industrial exemption certificate is its own (each file carries what its shipment's exemption covers)
  if (o.industry && o.id !== viewer) { o = { ...o }; delete o.industry; }
  // due diligence's findings and the risk they make are for Sila's reviewers only (docs/adr/0021)
  if (o.dd) { o = { ...o }; delete o.dd; }
  // a supplier's refused consignments: each agency reads its own refusals (its risk rule needs no one else's); the
  // supplier reads its own without the buyers' files; nobody reads another buyer's
  if (o.refused?.length) o = { ...o, refused: viewer === o.id ? o.refused.map(({ file: _file, ...r }) => r) : o.refused.filter((r) => r.org === viewer) };
  const shown = (as: KybAlert[]) => as.filter((a) => a.kind !== "sanctions" || a.state === "confirmed")
    .map((a): KybAlert => (a.kind === "sanctions" ? { ...a, text: usListsOnly(a) ? CONFIRMED_US : CONFIRMED, matches: undefined, ...(a.decided ? { decided: { ...a.decided, note: "" } } : {}) } : a));
  if (!o.kyb?.alerts.some((a) => a.kind === "sanctions") && !o.alerts?.length) return o;
  return { ...o, ...(o.kyb ? { kyb: { ...o.kyb, alerts: shown(o.kyb.alerts) } } : {}), ...(o.alerts ? { alerts: shown(o.alerts) } : {}) };
}

/**
 * Can this viewer see the document that carries an uploaded file? Its uploader can; anyone else where they see a file
 * that carries the document and the document is released to them (docs/adr/0014), or, for a company paper, where it
 * is their own or their client's under an appointment.
 */
export async function seesBlob(pool: Pool, v: Viewer, sha256: string, uploader: string): Promise<boolean> {
  const { rows } = await pool.query<{ id: string; shipment: string | null; by: string | null; data: Doc }>("select id, shipment, submitted_by as by, data from docs where blob = $1", [sha256]);
  const mine = await pool.query("select 1 from blob_uploads where sha256 = $1 and by = $2 union all select 1 from blobs where sha256 = $1 and created_by = $2 limit 1", [sha256, uploader]);
  if (mine.rowCount) return true;
  if (v.kind === "seat" && v.ws === "admin") return rows.length > 0;
  const org = (await pool.query<{ data: Org }>("select data from orgs where id = $1", [v.org])).rows[0]?.data;
  for (const r of rows) {
    if (!r.shipment && r.by === v.org) return true;
    // a seller's bank letter: the buyer (and its bank) on a file whose payments are checked against that account
    if (!r.shipment && r.data.type === "BANKREF" && r.by && v.kind === "seat") {
      const seller = (await pool.query<{ data: Org }>("select data from orgs where id = $1", [r.by])).rows[0]?.data;
      const vs = verifiedAccounts(seller);
      if (vs.some((x) => x.letter === r.id)) {
        const fs = await pool.query<{ data: Shipment }>("select data from shipments where data->>'exporter' = $1 and (importer = $2 or data->>'bank' = $2)", [r.by, v.org]);
        for (const { data: s } of fs.rows) {
          const named = s.sellerAccount ? vs.filter((x) => plainAccount(x.iban) === plainAccount(s.sellerAccount)) : [];
          if ((named.length ? named : vs).some((x) => x.letter === r.id)) return true;
        }
      }
    }
    if (!r.shipment && v.kind === "seat" && v.ws === "broker" && (await pool.query("select 1 from mandates where importer = $1 and broker = $2 and state = 'active'", [r.by, v.org])).rowCount) return true;
    // the files that carry it, as far as this viewer sees them
    const on = r.shipment ? "id = $1" : "data->'docs' @> jsonb_build_array($1::text)";
    const key = r.shipment ?? r.id;
    const files = v.kind === "link"
      ? await pool.query<{ data: Shipment }>(`select data from shipments where id = $2 and ${on}`, [key, v.shipment])
      : await pool.query<{ data: Shipment }>(`select data from shipments where ${on} and ${v.ws === "customs" ? "shared" : v.ws === "agency" ? "$2 = any(agency_orgs)" : "$2 = any(parties)"}`, v.ws === "customs" ? [key] : [key, v.org]);
    for (const { data: s } of files.rows) {
      const mandates = (await pool.query<{ data: State["mandates"][number] }>("select data from mandates where importer = $1 and broker = $2", [s.importer, v.org])).rows.map((x) => x.data);
      if (seesDoc({ docs: { [r.id]: r.data }, orgs: org ? { [org.id]: org } : {}, mandates }, s, v.org, r.id)) return true;
    }
  }
  return false;
}

