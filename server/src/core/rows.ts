import { agencyLive, forAgency } from "@core/agency";
import { fileOfNotice } from "@core/actions";
import { closedAt, fileParties, stage } from "@core/engine";
import { atCustoms } from "@core/policy";
import type { AuditEntry, BillingEntry, Org, Shipment, State } from "@core/types";
import { sha256 } from "./env";

// How each part of the rules' State maps to a table: its key, and the columns written from it on every save
// (docs/architecture/ARCHITECTURE.md §4).

/** What the columns are computed from: the slice the row lives in (the agencies that see a file read its invoice). */
export type Ctx = { st: State };
type Cols = Record<string, unknown>;

export type Coll = {
  /** where it lives in State */
  key: keyof State;
  table: string;
  shape: "record" | "array";
  id: (row: never) => string;
  cols: (row: never, ctx: Ctx) => Cols;
  /** append-only: rows are inserted, never changed */
  appendOnly?: boolean;
};

/** The agencies the file reached (sent the documents they use, with the importer's consent) whose goods it still is. */
const agencyOrgsOf = (s: Shipment, ctx: Ctx) =>
  !s.customs.shared ? [] : (s.customs.agencies ?? []).filter((id) => ctx.st.orgs[id]?.kind === "agency" && forAgency(ctx.st, s, ctx.st.orgs[id]));

/** The agencies still acting on the file (agencyLive): each agency's desk counts its open files by post from it. */
const agenciesLiveOf = (s: Shipment, ctx: Ctx) => agencyOrgsOf(s, ctx).filter((id) => agencyLive(s, ctx.st.orgs[id]));

/** Every company on a file, for the index: as the workspaces list it (engine.ts). */
export { fileParties };

const c = <T>(key: keyof State, table: string, shape: Coll["shape"], id: (row: T) => string, cols: (row: T, ctx: Ctx) => Cols, appendOnly?: boolean): Coll =>
  ({ key, table, shape, id: id as Coll["id"], cols: cols as Coll["cols"], appendOnly });

/** Filed, as a query reads it: the declaration filed in the customs system (or recorded further along). A declaration
 * approved and not filed keeps its file open, as the rules core has it (engine.ts isClosed: a corrected document or a new
 * rule still reaches it; В-22): every query for the files still running reads this, never the approval. */
export const FILED = "('filed', 'audited', 'released')";
/** Declared, as a query reads it: approved by the authorised signatory or further along. For what a viewer loads by
 * default (projection.ts: a file signed long ago comes when opened) and an importer's goods declared before (the
 * agencies' first-import rule); never for the files a command reaches, which read FILED. */
export const DECLARED = "('approved', 'filed', 'audited', 'released')";

export const COLLS: Coll[] = [
  c<Org>("orgs", "orgs", "record", (o) => o.id, (o) => ({ kind: o.kind, country: o.country ?? null, member: !!o.member, verified: o.verified, email: o.email || null })),
  c<State["people"][string]>("people", "people", "record", (p) => p.id, (p) => ({ org: p.org, email: p.email || null, left: !!p.left })),
  c<State["docs"][string]>("docs", "docs", "record", (d) => d.id, (d) => ({ shipment: d.shipment ?? null, type: d.type, number: d.number ?? null, submitted_by: d.submittedBy ?? null, fingerprint: d.fingerprint ?? null, supersedes: d.supersedes ?? null, blob: (d as { file?: { sha256?: string } }).file?.sha256 ?? null })),
  c<Shipment>("shipments", "shipments", "array", (s) => s.id, (s, ctx) => ({
    importer: s.importer, exporter: s.exporter, broker: s.broker ?? null, forwarder: s.forwarder ?? null, agent: s.agent ?? null, line: s.line ?? null,
    awaiting_broker: s.awaitingBroker ?? null, broker_asked: !!s.brokerAskedAt, post: s.post || null, parties: fileParties(s), agency_orgs: agencyOrgsOf(s, ctx), agencies_live: agenciesLiveOf(s, ctx),
    // the file reached the post (policy: atCustoms): customs' seats read it from then
    shared: atCustoms(s), cancelled: !!s.cancelled, decl_state: s.declaration.state, stage: stage(s), eta: s.eta, opened_at: s.createdAt,
    // (when it closed, for how long its records are kept: closed-files.ts)
    closed_at: closedAt(s) ?? null,
  })),
  c<State["papers"][number]>("papers", "papers", "array", (p) => `${p.org}:${p.type}`, (p) => ({ org: p.org, type: p.type })),
  c<State["mandates"][number]>("mandates", "mandates", "array", (m) => m.id, (m) => ({ importer: m.importer, broker: m.broker, state: m.state })),
  c<State["requests"][number]>("requests", "requests", "array", (r) => r.id, (r) => ({ shipment: r.shipment, from_org: r.from, to_org: r.to, state: r.state, token_hash: sha256(r.token) })),
  c<State["verifications"][number]>("verifications", "verifications", "array", (v) => v.id, (v) => ({ org: v.org, state: v.state })),
  c<State["reviews"][number]>("reviews", "reviews", "array", (r) => r.id, (r) => ({ shipment: r.shipment, doc: r.doc, state: r.state })),
  c<State["rules"][number]>("rules", "rules", "array", (r) => r.id, (r) => ({ active: !!r.active })),
  c<State["posts"][string]>("posts", "posts", "record", () => { throw new Error("posts are keyed by their post"); }, () => ({})),
  // (Sila's fee settings and its details for invoices: one record, finance.ts FINANCE_ID)
  c<NonNullable<State["finance"]>[string]>("finance", "finance", "record", () => { throw new Error("finance is keyed by its record"); }, () => ({})),
  c<NonNullable<State["measures"]>[number]>("measures", "measures", "array", (m) => m.id, (m) => ({ org: m.org, hs: m.hs })),
  c<NonNullable<State["bankSets"]>[number]>("bankSets", "bank_sets", "array", (x) => x.id, (x) => ({ shipment: x.shipment, org: x.org })),
  c<NonNullable<State["briefs"]>[number]>("briefs", "briefs", "array", (x) => x.id, (x) => ({ post: x.post })),
  c<NonNullable<State["regChanges"]>[number]>("regChanges", "reg_changes", "array", (x) => x.id, (x) => ({ source: x.source, state: x.state, at: x.at })),
  c<State["notices"][number]>("notices", "notices", "array", (n) => n.id, (n) => ({ org: n.org, ws: n.ws, post: n.post ?? null, person: n.person ?? null, at: n.at, read: !!n.read, shipment: fileOfNotice(n) ?? null })),
  c<State["messages"][number]>("messages", "messages", "array", (m) => m.id, (m) => ({ from_org: m.from, to_org: m.to, by_person: m.by || null, to_person: m.toPerson ?? null, shipment: m.shipment ?? null, at: m.at })),
  c<State["mails"][number]>("mails", "mails", "array", (m) => m.id, (m) => ({ to_org: m.to, shipment: m.shipment ?? null, at: m.at })),
  c<BillingEntry>("billing", "billing_ledger", "array", (e) => e.id, (e) => ({ org: e.org, kind: e.kind, rub: e.rub, at: e.at, shipment: e.shipment ?? null, invoice: e.invoice ?? null }), true),
  c<AuditEntry>("audit", "audit", "array", (a) => a.id ?? "", (a) => ({ at: a.at, org: a.org ?? null, ws: a.ws, post: a.post ?? null }), true),
];
export const COLL = Object.fromEntries(COLLS.map((x) => [x.key, x])) as Record<keyof State, Coll>;

/** The rows of one part of a State, by id (posts by their post). */
export function rowsOf(st: State, coll: Coll): Map<string, unknown> {
  const v = st[coll.key] as unknown;
  if (!v) return new Map();
  if (coll.shape === "record") return new Map(Object.entries(v as Record<string, unknown>));
  return new Map((v as unknown[]).map((r) => [coll.id(r as never), r]));
}

/** A State with nothing in it: the shape a slice is loaded into. */
export const emptyState = (seededAt = new Date().toISOString()): State => ({
  v: 0, seededAt, orgs: {}, people: {}, docs: {}, shipments: [], papers: [], mandates: [], requests: [], verifications: [], reviews: [], rules: [],
  notices: [], messages: [], mails: [], posts: {}, audit: [], measures: [], bankSets: [], briefs: [], regChanges: [], finance: {},
});
