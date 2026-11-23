import { hasArrived } from "./arrival";
import { countOf, counted, fragment, msg, renderBi } from "./msg";
/** "batch" or "batches" before their numbers, in both languages */
const batchWord = (n: number) => fragment(msg("word.batch", { n: { n } }));
import type { Bi } from "../i18n";
import { HOME } from "./home";
import { clock, demoHash, digest, eblOn, fabricating, newId } from "./env";
import { ORIGINALS_BILLS, dueWords, agentName, agentRole, docRef, hasAgent, eblBill, HOUSE_BILLS, approvedBody, APPROVED_BODIES, CARRIAGE_TYPES, TITLE_BILLS, SEA_BILLS, LADING_DOCS, transportRow, transportRowType, transportDocType, COUNTRY, DOC, docOn, entryKind, GCC, GMARK_LIST2, GOODS, incotermOf, MEAT_HS, nthOf, onList, originGroup, PAPER_TYPES, POSTS, RULES, sellerCarries, termsOf, TRANSPORT_ITEMS } from "./catalog";
import { agencyName, agencyRef, barredBy, dutyLine, hasRate, type KwLine, lineName, lineOf, nameFileGoods, tariffLines, tariffReady, toKwd, isTariffCode } from "./tariff";
import type { BlForm, BlKind, Check, ChecklistItem, Collection, Doc, DocType, Goods, ItemState, LedgerEvent, Line, Measure, Milestone, Mode, Org, Originals, Payment, Request, Rule, Shipment, Stage, State } from "./types";
import { listBi, lowerFirst, noStop, listIn, unitIn, ruOf, lowerFirstRu, upperFirst } from "../i18n";
import { dayStart, fmtAmount, fmtDate, fmtPrice, kwDay, kwDays, minorUnits } from "../format";
import { authorityOf, BODY, BODY_BY_KGAC, type BodyId, bodyShort, type Cite, cite, citeText, goodsOfNumber, isFoodBy, numbersOf } from "./law";
import { agenciesNamed, type FileFacts, fileMeets, linesMeeting, meets, readsLines } from "./regulation/trigger";
import { REQUIREMENTS, type Requirement } from "./regulation/requirements";
import { eblReady, kybStatus } from "./kyb";
import { PERIODS } from "./periods";
import { VET_POSTS } from "./desk";
import { LIVE_ANIMALS } from "./regulation/lists";
import { sameCompany } from "./parties";
import { LIBRARY } from "./library";
import { offChecklist } from "./rows";

const b = (en: string, ar: string, ru?: string): Bi => ({ en, ar, ru });

/**
 * The demo's deterministic 64-hex hash, for values the demo's documents carry (numbers, seals, references). Its first
 * characters depend only on the seed's first characters, so short codes are taken from its end. Fingerprints and the
 * history chain use `digest` (SHA-256 on the server).
 */
export const hash = demoHash;

export const DAY = 86_400_000;
export const addDays = (iso: string, days: number) => new Date(new Date(iso).getTime() + days * DAY).toISOString();

// ------------------------------------------------------------------ checklist

export function dueAt(m: Milestone, s: Pick<Shipment, "etd" | "eta" | "mode" | "freeUntil"> & Partial<Pick<Shipment, "createdAt" | "shippedAtOpening">>): string | undefined {
  const t = dueBy(m, s);
  // a file opened once the goods had shipped, or arrived, has what fell due before then due the day it opened: nothing
  // is overdue from before Sila was asked (a file opened before, whose ship date then passes, has its documents late)
  return t && s.shippedAtOpening && s.createdAt && kwDay(t) < kwDay(s.createdAt) ? s.createdAt : t;
}
/**
 * A rule's item's due date: its milestone's, except the proforma invoice's, which has none under any payment: the seller
 * issues it on accepting the order, which no rule times (the owner's decision A1, 16 October). A credit's opening day
 * and a payment's validity, which the proforma states, are set from it (actions.ts paymentDates).
 */
export const ruleDueAt = (it: Pick<ChecklistItem, "type" | "due"> & Partial<Pick<ChecklistItem, "owedSince">>, s: Parameters<typeof dueAt>[1]) =>
  (it.type === "PROFORMA" ? undefined : notBefore(dueAt(it.due, s), it.owedSince));
const notBefore = (t: string | undefined, since: string | undefined) => (t && since && kwDay(t) < kwDay(since) ? since : t);
/**
 * An item asked of its sender once the file is under way (another supplier's invoice and what its goods call for, a
 * certificate moved to another supplier): as on a file opened after shipping, nothing is due from before that sender
 * was asked. Kept on the item, so that a date the file's dates set again (ruleDueAt) keeps to it.
 */
export function owedFrom(it: ChecklistItem, at: string) {
  it.owedSince = at;
  it.dueAt = notBefore(it.dueAt, at);
}
function dueBy(m: Milestone, s: Pick<Shipment, "etd" | "eta" | "mode" | "freeUntil">): string | undefined {
  if (m === "before_shipping") return s.etd;
  // counting from the arrival, which isn't known yet
  if (!s.eta) return undefined;
  // never before the goods leave: on a short flight or drive, "two days before arrival" is before departure
  if (m === "before_arrival") { const t = addDays(s.eta, -PERIODS.beforeArrivalDays[s.mode]); return s.etd && kwDay(t) < kwDay(s.etd) ? s.etd : t; }
  // an agency releases when it decides, in its own system: Sila sets no expected day (PAFN Resolution 6/2023 sets none)
  if (m === "before_release") return undefined;
  // no law sets a day to lodge the declaration (GCC Common Customs Law): what costs is the carrier's free time, which this
  // shipment's delivery order states; until it does, no due date
  return s.freeUntil;
}

/**
 * The approvals a body gives as a document on the declaration itself, after it is filed and before customs releases
 * the goods, by the legal body that gives it (law.ts). Russia has none: Россельхознадзор's and Роспотребнадзор's
 * decisions at the border are recorded with their reference (agency.ts decisionOf), and every permit, registration and
 * document of conformity comes before the declaration (ТК ЕАЭС ст. 7, 108).
 */
export const RELEASED_BY: Partial<Record<DocType, string>> = {};
/** The step an item holds up: the declaration, or (an agency's release) customs' release of the goods. */
export type Gate = "declaration" | "release";
export const gateOf = (it: Pick<ChecklistItem, "type">): Gate => (RELEASED_BY[it.type] ? "release" : "declaration");
/**
 * Comes from the filing itself: by land the declaration is filed in MicroClear before the truck reaches the border
 * (Customs Instruction 24/2026), and its number is the pre-clearance reference the land post looks up.
 */
export const fromFiling = (it: Pick<ChecklistItem, "type">) => it.type === "PRE";
/**
 * Declared: the licensed broker approved the declaration, Sila's last step on the file. The broker files it in
 * MicroClear from the declaration sheet; what follows (customs' result, the duty, the release, the port) happens in the
 * systems that own it. Files recorded further along before Sila stopped there count as declared too.
 */
export const isDeclared = (s: Pick<Shipment, "declaration">) => ["approved", "filed", "audited", "released"].includes(s.declaration.state);
export { declarationOf, declStage, beingPrepared, filedInCustoms, releaseOf, disposalOf, examinationOf, dutyOf, dutyPaid, customsSide, sharedWithCustoms, customsDeclined, sharesOnAccept, reachedCustomsAt, customsReview, customsQuestions, releasesOf } from "./declared";
export { orderOf } from "./stage";

/** A rule about the goods: it reads the tariff once the codes are known, the type of goods until then. */
const aboutGoods = (r: Rule) => !!(r.when.goods || r.when.trigger || r.when.agencies || r.when.hs || r.when.conformity);
/** What a requirement's trigger reads of the file itself: where the goods come from, how they travel. */
export const factsOf = (s: Pick<Shipment, "mode" | "origin"> & { eta?: string }): FileFacts =>
  ({ mode: s.mode, on: kwDay(s.eta ?? clock()), ...(s.origin?.country ? { originGroup: originGroup(s.origin.country), origin: s.origin.country } : {}) });
/**
 * The tariff lines that bring a goods rule in, with the agencies behind it: the rule's trigger (the requirements it is
 * built from, regulation/), or for a rule Sila's staff added, the agencies, codes and conformity list it names.
 */
function tariffMatch(r: Rule, kw: KwLine[], s: Pick<Shipment, "mode" | "origin">) {
  if (r.when.trigger) {
    const named = agenciesNamed(r.when.trigger);
    const lines = linesMeeting(r.when.trigger, kw, factsOf(s));
    return { hit: fileMeets(r.when.trigger, kw, factsOf(s)) === true, agencies: [...new Set(lines.flatMap((l) => l.agencies.filter((a) => named.includes(a))))].sort((x, y) => x - y) };
  }
  const agencies = [...new Set(kw.flatMap((l) => l.agencies.filter((a) => r.when.agencies?.includes(a))))].sort((x, y) => x - y);
  const hit = agencies.length > 0 || kw.some((l) => r.when.hs?.some((p) => l.code.startsWith(p))) || (!!r.when.conformity && kw.some((l) => l.decree !== undefined));
  return { hit, agencies };
}

/**
 * Whether a rule applies to a file. `kw` is the file's goods lines in Kuwait's tariff, when every one of them is a
 * line of it: then the agencies the tariff names decide the approvals, not the type of goods the importer chose.
 */
export function ruleApplies(r: Rule, s: Pick<Shipment, "mode" | "origin" | "category"> & { post?: string; incoterm?: string; payment?: Payment; collection?: Collection; bulk?: true; multimodal?: true; invoiceUncertified?: true }, kw?: KwLine[]) {
  if (!r.active) return false;
  if (r.when.invoiceUncertified && !s.invoiceUncertified) return false;
  if (r.when.bulk !== undefined && r.when.bulk !== !!s.bulk) return false;
  if (r.when.multimodal !== undefined && r.when.multimodal !== !!s.multimodal) return false;
  if (r.when.posts && !(s.post && r.when.posts.includes(s.post))) return false;
  if (r.when.payments && !(s.payment && r.when.payments.includes(s.payment))) return false;
  if (r.when.collections && !(s.payment === "cad" && r.when.collections.includes(s.collection ?? "dp"))) return false;
  if (r.when.incoterms && !r.when.incoterms.some((t) => (s.incoterm ?? "").toUpperCase().startsWith(t))) return false;
  if (r.when.modes && !r.when.modes.includes(s.mode)) return false;
  if (r.when.origin === "gcc" && !GCC.includes(s.origin.country)) return false;
  if (r.when.origin === "non_gcc" && GCC.includes(s.origin.country)) return false;
  // (goods from a free zone there never entered the GCC: they are imports from outside, charged in Kuwait)
  if (r.when.from === "gcc" && (!(s.origin.from && s.origin.from !== s.origin.country && GCC.includes(s.origin.from)) || s.origin.freeZone)) return false;
  if ((r.when.origin === "arab" || r.when.origin === "other") && originGroup(s.origin.country) !== r.when.origin) return false;
  if (!aboutGoods(r)) return true;
  if (kw) return tariffMatch(r, kw, s).hit;
  // until the codes are known, the type of goods stands in for the lines; what the trigger reads of the file still counts
  if (r.when.trigger && fileMeets(r.when.trigger, undefined, factsOf(s)) === false) return false;
  return !!r.when.goods?.includes(s.category);
}

/** Do these goods call for a rule about goods? (a certificate's sender among several suppliers: actions.ts goodsSender) */
export function goodsCallFor(r: Rule, s: Pick<Shipment, "mode" | "origin">, lines: Pick<Line, "hs">[]): boolean {
  if (!aboutGoods(r) || !lines.length) return false;
  const kw = tariffLines(lines.map((l) => ({ hs: l.hs })));
  return !!kw && tariffMatch(r, kw, s).hit;
}

export function ownerOf(owner: Rule["owner"], s: Pick<Shipment, "importer" | "exporter" | "forwarder" | "agent" | "broker"> & { incoterm?: string }) {
  if (owner === "importer") return s.importer;
  if (owner === "exporter") return s.exporter;
  // the transport document: the forwarder's that issues it; without one, the seller's, which the carrier hands it as
  // shipper; but under EXW the buyer's own carrier issues it to the buyer (Incoterms 2020 EXW A6/B6)
  if (owner === "forwarder") return s.forwarder ?? (incotermOf(s.incoterm ?? "").rule === "EXW" ? s.importer : s.exporter);
  // the freight invoice: the importer's forwarder bills it, so it sends it with the bill of lading; without one, the importer
  if (owner === "freight") return s.forwarder ?? s.importer;
  // the shipping agent issues the delivery order into the file; until one is known, the broker collects it
  if (owner === "agent") return s.agent ?? s.broker ?? s.importer;
  return s.broker ?? s.importer;
}

/** Finished: declared (or cancelled). A finished file is closed and archived: kept as it is, with nothing more added to it. */
export const isClosed = (s: Pick<Shipment, "declaration" | "cancelled">) => !!s.cancelled || isDeclared(s);
/** Released by customs: marked so on the file by the importer or its broker (the owner, 1 November), or recorded with the
 * customs system's release reference; a file from before those kept it as its declaration's state. */
export const isReleased = (s: Pick<Shipment, "declaration">) => !!s.declaration.release || s.declaration.state === "released";
/**
 * The file is done: cancelled, or its goods released. Done is done for every party (the owner, 1 November: "if it
 * closes or it's done it's closed and done"): off every desk, under past files. (isClosed is narrower: the documents'
 * work is over once the declaration is approved, but the file isn't done until the goods are released.)
 */
export const isDone = (s: Pick<Shipment, "declaration" | "cancelled">) => !!s.cancelled || isReleased(s);
/** Approved by the licensed broker (filed in the customs system from there) and not yet marked released: the file stays on
 * the importer's and the broker's desks until the importer marks its goods released (the owner, 6 November). */
export const awaitingRelease = (s: Pick<Shipment, "declaration" | "cancelled">) => !s.cancelled && (s.declaration.state === "approved" || s.declaration.state === "filed") && !s.declaration.release;
/** When a declared file closed: the licensed broker's approval. */
export const closedAt = (s: Pick<Shipment, "declaration" | "cancelled">) =>
  !s.cancelled && isDeclared(s) ? s.declaration.approvedAt ?? s.declaration.filedAt : undefined;

/** The answer the file's collecting bank gave to the collection (one a bank no longer on the file gave doesn't count). */
export { collectingOf } from "./money";

/**
 * What a party never hands to another company: its own word or signature, its payment, or a bank's. The proforma (the
 * seller's offer of the sale), the bill of exchange and the promissory note (drawn or made by the party bound by them),
 * the importer's signature on its broker's appointment, the credit (its bank's), the payment and its confirmation, an
 * eBL and the delivery order given against it (issued in Sila by the carrier's side only), and an answer to a question
 * customs or an agency asked of the party itself.
 */
const OWN_ONLY: ChecklistItem["type"][] = ["PROFORMA", "BOE", "PN", "MANDATE", "LC", "SETTLE", "REMIT", "PAYREQ", "EBL"];
export const handable = (s: Pick<Shipment, "billKind">, it: Pick<ChecklistItem, "type" | "question">) =>
  !OWN_ONLY.includes(it.type) && !it.question && !eblBill(s, it.type) && !(it.type === "DO" && s.billKind === "ebl");
/** The hand-over a document falls under: its owner's, covering all it owes or this one. */
export const handOf = (s: Pick<Shipment, "handedTo">, it: Pick<ChecklistItem, "owner" | "key">) =>
  s.handedTo?.find((h) => h.from === it.owner && (!h.keys || h.keys.includes(it.key)));
/** The company that sends a row: the one its owner handed it to, else its owner. */
export const rowSender = (s: Pick<Shipment, "handedTo" | "billKind">, it: Pick<ChecklistItem, "owner" | "key" | "type" | "question">) =>
  (handable(s, it) && handOf(s, it)?.to) || it.owner;
/**
 * A row a company owes on the file: its own, handed on or not (it still sees it through), or one a party handed to it
 * to send. What it is asked, whether its part is done and whether its link still opens the file read the same rows
 * (manual run E2: the forwarder a supplier handed its documents to read "Everything asked of you is in" while its list
 * said they are asked once the supplier's proforma invoice is in).
 */
export const owedBy = (s: Pick<Shipment, "handedTo" | "billKind">, org: string, it: Pick<ChecklistItem, "owner" | "key" | "type" | "question">) =>
  it.owner === org || rowSender(s, it) === org;
/** Everyone on the file, in the order the goods meet them. */
export const partiesOf = (s: Pick<Shipment, "importer" | "exporter" | "forwarder" | "agent" | "broker"> & Partial<Pick<Shipment, "handedTo" | "suppliers">>) =>
  // (a company sending a party's documents for it is on the file too)
  [...new Set([s.exporter, ...(s.suppliers ?? []), s.forwarder, s.agent, s.importer, s.broker, ...(s.handedTo ?? []).map((h) => h.to)].filter((x): x is string => !!x))];
/** The file's suppliers: the one the file was opened with, then any other whose goods go in the shipment. */
export const suppliersOf = (s: Pick<Shipment, "exporter"> & Partial<Pick<Shipment, "suppliers">>) => [s.exporter, ...(s.suppliers ?? [])].filter((x) => !!x);
/**
 * A further invoice's document, by its name: numbered on from the first's where the first supplier issues it too (a
 * transport document's further invoice: "Commercial invoice 2"), by its plain name where a supplier the file added does:
 * that supplier's own commercial invoice, packing list or certificate (manual run M8 F76: "Commercial invoice 2" was a
 * coined name for the second supplier's invoice). `owner`: who owes it, where its invoice isn't on the file yet.
 */
export function partLabel(s: Partial<Pick<Shipment, "suppliers">> & Pick<Shipment, "checklist">, name: Bi, part: number | undefined, owner?: string): Bi {
  if (!part) return name;
  const theirs = (o?: string) => !!o && (s.suppliers ?? []).includes(o);
  return theirs(owner) || s.checklist.some((i) => i.type === "INV" && i.part === part && !i.question && theirs(i.owner)) ? name : nthOf(name, part);
}
/**
 * On a file of several suppliers, the companies `org` never learns of: to a supplier, each other supplier and whoever
 * sends that supplier's documents for it; to a company sending one supplier's documents, the other suppliers and theirs.
 * Each deals with the importer alone, which buys from each (the owner, 9 November: "why would random parties to each
 * other see each other?"). Empty on a file of one supplier, and to everyone else on the file.
 */
export function strangersOn(s: Pick<Shipment, "exporter"> & Partial<Pick<Shipment, "suppliers" | "handedTo">>, org: string): string[] {
  const sups = suppliersOf(s);
  if (sups.length < 2) return [];
  const agentsOf = (o: string) => (s.handedTo ?? []).filter((h) => h.from === o).map((h) => h.to);
  const mine = sups.includes(org) ? [org] : [...new Set((s.handedTo ?? []).filter((h) => h.to === org).map((h) => h.from))];
  if (!mine.length) return [];
  const others = sups.filter((o) => !mine.includes(o));
  return [...new Set([...others, ...others.flatMap(agentsOf)])].filter((o) => o !== org && !mine.flatMap(agentsOf).includes(o));
}
/**
 * The companies a file is shown to in their workspace: its parties, the line asked to issue its bill, the bill's
 * issuer, and the banks on it (the buyer's, the seller's, the one the goods are consigned to). The server indexes
 * files by the same list.
 */
/** Whether a request link was opened since a document was last asked on it (the line on the asker's step, plan.ts; and
 * an opening that counts again, actions.ts openedLink). */
export const openedSinceAsked = (r: { opened?: string; lastAsked?: string }) => !!r.opened && (!r.lastAsked || r.opened >= r.lastAsked);
export const fileParties = (s: Shipment) =>
  [...new Set([...namedParties(s),
    // (and a company asked for a document by a company on the file, named by its e-mail: on the file by what it is asked)
    ...s.checklist.filter((i) => i.addedBy === "asked").map((i) => i.owner)])];
/** The companies the file names in a part of its own (fileParties, but those on it only by a document asked of them). */
export const namedParties = (s: Shipment) =>
  [...new Set([...partiesOf(s), ...[s.line, s.bl?.issuer, s.bank, s.sellerBank, s.bankHold?.bank, s.clearance?.by].filter((x): x is string => !!x)])];
/** `org` is on the file only by a document asked of it (an inspection company, an insurer, named by its e-mail). */
export const askedOnly = (s: Shipment, org: string) => !namedParties(s).includes(org) && s.checklist.some((i) => i.addedBy === "asked" && i.owner === org);
/** The companies that asked `org` for a document on the file. */
export const askersOf = (s: Shipment, org: string) => [...new Set(s.checklist.filter((i) => i.addedBy === "asked" && i.owner === org && !!i.asker).map((i) => i.asker!))];
/** The companies `org` works with: on its files, and on files since deleted or cleared (kept on its account). */
export const partnersOf = (st: Pick<State, "shipments" | "orgs">, org: string) =>
  new Set([...(st.orgs[org]?.partners ?? []), ...st.shipments.filter((s) => fileParties(s).includes(org)).flatMap((s) => fileParties(s).filter((x) => !strangersOn(s, org).includes(x)))].filter((x) => x !== org));

/** The banks a company picks from, naming one on a file: those it has asked or worked with, never one that declined this
 *  file's collection or credit (manual run M9, 13 November: the bank that had just declined was offered again first). */
/**
 * The brokerages the party the importer left the clearance to may name (name-broker.tsx): those on Sila, the ones the
 * importer has appointed first and marked (one appointed takes the shipment once it accepts, without a new appointment),
 * then the verified, each by name (manual run M5 F47, 12 November: nothing marked the importer's own broker).
 */
export function brokersToName(st: Pick<State, "orgs" | "mandates">, s: Pick<Shipment, "importer">) {
  const appointed = new Set((st.mandates ?? []).filter((m) => m.importer === s.importer && m.state === "active").map((m) => m.broker));
  return Object.values(st.orgs).filter((o) => o.kind === "broker" && o.member && !o.removed && !o.suspended)
    .map((o) => ({ org: o, appointed: appointed.has(o.id) }))
    .sort((a, b) => Number(b.appointed) - Number(a.appointed) || Number(b.org.verified === "verified") - Number(a.org.verified === "verified") || a.org.name.en.localeCompare(b.org.name.en));
}

export function banksToName(st: Pick<State, "shipments" | "orgs" | "requests">, org: string, s?: Pick<Shipment, "collecting" | "creditDeclined">): string[] {
  const declined = (o: string) => (s?.collecting?.org === o && s.collecting.answer === "declined") || s?.creditDeclined?.org === o;
  return [...new Set([...st.requests.filter((r) => r.from === org).map((r) => r.to), ...partnersOf(st, org)])]
    .filter((o) => st.orgs[o]?.kind === "bank" && !st.orgs[o].removed && !declined(o));
}

/**
 * The suppliers an importer picks from, opening a file or naming one: those it has shipped with (there is no public
 * directory), the one shipped with most recently first, and, as it types, those whose name (in either language), e-mail
 * or country holds what it typed (the owner, 6 November). `keep`: the one already picked stays in the list.
 */
export function supplierChoices(st: Pick<State, "shipments" | "orgs">, importer: string, query = "", keep?: string): Org[] {
  const usual = partnersOf(st, importer);
  const last = new Map<string, string>();
  for (const s of st.shipments) if (fileParties(s).includes(importer)) for (const o of fileParties(s)) if ((last.get(o) ?? "") < s.createdAt) last.set(o, s.createdAt);
  const q = query.trim().toLowerCase();
  const holds = (o: Org) => !q || [o.name.en, o.name.ar, o.short.en, o.short.ar, o.email ?? "", COUNTRY[o.country]?.en ?? o.country, COUNTRY[o.country]?.ar ?? ""].some((x) => x.toLowerCase().includes(q));
  return Object.values(st.orgs)
    .filter((o) => o.kind === "trading" && o.profile === "exporter" && !o.removed && (usual.has(o.id) || o.id === keep) && (o.id === keep || holds(o)))
    .sort((a, b) => (last.get(b.id) ?? "").localeCompare(last.get(a.id) ?? "") || a.short.en.localeCompare(b.short.en));
}

/**
 * The rules that apply at a customs post: Sila's, every one, the same at every post. Each is written from the law and
 * cites it (the documents a declaration needs are the law's and the Director General's, GCC Common Customs Law Art. 48,
 * and the agencies' for the goods they release); no post signs or switches them.
 */
export function rulesAt(st: Pick<State, "rules">): Rule[] {
  return st.rules;
}

const RELEASE_AT = new Map(RULES.map((r, i) => [r.id, i]));
/**
 * The rules in the release's order, Sila's own after them by id, whatever order the database returns them in (an edited
 * row moves to its table's end): a checklist reads them in this order, the first rule that asks a document names it, and
 * its basic documents read commercial invoice, packing list, broker appointment.
 */
export function inReleaseOrder<T extends Pick<Rule, "id">>(rules: T[]): T[] {
  const at = (r: T) => RELEASE_AT.get(r.id) ?? RULES.length;
  return [...rules].sort((a, b) => at(a) - at(b) || a.id.localeCompare(b.id));
}

/** The checklist for a new shipment: the baseline plus the mode, origin and goods layers (07 §5.2). */
export function buildChecklist(s: Shipment, rules: Rule[] = RULES): ChecklistItem[] {
  const kw = tariffLines(s.lines);
  // one item per document: the first rule that asks it names it (two requirements answered by one certificate of analysis, say)
  const out: ChecklistItem[] = [];
  for (const r of rules) if (ruleApplies(r, s, kw) && wanted(r, s) && !out.some((i) => i.type === r.type)) out.push(itemFor(r, s, kw));
  return out;
}

const REQUIREMENT = new Map(REQUIREMENTS.map((q) => [q.id, q]));

/**
 * The requirements behind a goods rule that this file's goods meet: one document answers several (PAAF's permit for
 * plants, animals, fish or a pesticide), and what is said of it follows the one that asks it here. None until every
 * goods line is a line of Kuwait's tariff.
 */
export function askedHere(r: Pick<Rule, "law">, s: Pick<Shipment, "lines" | "mode" | "origin">): Requirement[] {
  const reqs = (r.law ?? []).map((id) => REQUIREMENT.get(id)).filter((q): q is Requirement => !!q);
  if (reqs.length < 2) return reqs;
  const kw = tariffLines(s.lines);
  return kw ? reqs.filter((q) => fileMeets(q.when, kw, factsOf(s)) === true) : [];
}

/**
 * The licences and approvals the importer obtains before one tariff line's goods ship (the Minister of Interior's licence
 * for weapons, the Central Bank's approval for its goods): named where the goods are picked, while the agencies have no
 * desk on Sila to show them. Each authority once.
 */
export function permitsFor(l: KwLine): Bi[] {
  const out = new Map<string, Bi>();
  // (the licences, permits and registrations of the bodies other than customs the line's goods may need: the lists'
  // licences name their goods in part, so the goods search names them as what the goods may need)
  for (const q of REQUIREMENTS) {
    if (q.body === "ru-fts" || !["licence", "approval", "registration"].includes(q.kind) || meets(q.when, l, {}) !== true) continue;
    const auth = authorityOf(q.body) as BodyId, n = bodyShort(BODY[auth] ? auth : q.body as BodyId);
    const was = out.get(auth);
    out.set(auth, q.kind === "licence" || (was && /licence/.test(was.en)) ? fragment(msg("engine.permit.licence", { body: { text: n } }))
      : q.kind === "registration" ? fragment(msg("engine.permit.registration", { body: { text: n } }))
        : fragment(msg("engine.permit.approval", { body: { text: n } })));
  }
  return [...out.values()];
}

/** The proforma invoice, by how the goods are paid for: what the importer does against it. */
const PROFORMA_NOTE: Partial<Record<Payment, Bi>> = {
  lc: { en: "The goods, quantities, prices, the Incoterm and the payment term: the importer applies for its letter of credit against it", ar: "البضاعة وكمياتها وأسعارها وشرط التسليم وشرط الدفع: يطلب المستورد اعتماده المستندي بموجبها", ru: "Товары, количества, цены, правило Инкотермс и условие оплаты: по нему импортер открывает аккредитив" },
  advance: { en: "The goods, quantities, prices, the Incoterm and the payment term: the importer pays in advance against it", ar: "البضاعة وكمياتها وأسعارها وشرط التسليم وشرط الدفع: يدفع المستورد مقدّماً بموجبها", ru: "Товары, количества, цены, правило Инкотермс и условие оплаты: по нему импортер платит авансом" },
  // (whose terms: the sale's, these; manual run M2, F28)
  cad: { en: "The goods, quantities, prices, the Incoterm and the payment term: the documents are then collected through the banks under these terms", ar: "البضاعة وكمياتها وأسعارها وشرط التسليم وشرط الدفع: ثم تُحصَّل المستندات عبر البنوك بموجب هذه الشروط", ru: "Товары, количества, цены, правило Инкотермс и условие оплаты: затем документы инкассируются через банки на этих условиях" },
  open: { en: "The goods, quantities, prices, the Incoterm and the payment term: the sale's terms, on which the supplier ships and is paid later", ar: "البضاعة وكمياتها وأسعارها وشرط التسليم وشرط الدفع: شروط البيع التي يشحن عليها المورد ويُسدَّد له لاحقاً", ru: "Товары, количества, цены, правило Инкотермс и условие оплаты: условия сделки, на которых поставщик отгружает и получает оплату позже" },
};
const SWB_NOTE: Bi = { en: "Not a document of title and not negotiable: the goods are delivered to the consignee it names, the Kuwaiti licence holder, without an original. Shows the on-board note", ar: "ليس مستند ملكية ولا يُتداول: تُسلَّم البضاعة إلى المرسل إليه المسمّى فيه، صاحب الترخيص الكويتي، دون نسخة أصلية. ويبيّن تأشيرة الشحن", ru: "Не товарораспорядительный и не оборотный документ: товары выдаются названному в нем грузополучателю, российскому импортеру, без оригинала. Содержит отметку о погрузке на борт" };
/** A rule's note as it reads on a file: the note of the requirement its goods meet, where only one does (askedHere); the
 * proforma's, by how the file is paid for. */
// (closed with its stop, as a sentence: the notes are kept without one, and shown alone the upload form's line read "…,
// or to order and endorsed" with none; manual run 7, M106. A sentence that goes on after it drops it: plan.ts sentence)
export function ruleNote(r: Pick<Rule, "law" | "note"> & Partial<Pick<Rule, "id">>, s?: Pick<Shipment, "lines" | "mode" | "origin"> & Partial<Pick<Shipment, "payment" | "billKind">>, st?: Pick<State, "docs">): Bi {
  const n = noteOf(r, s, st), stop = (x: string) => (/[.!?؟]$/.test(x.trim()) ? x.trim() : `${x.trim()}.`);
  return { en: stop(n.en), ar: stop(n.ar), ...(n.ru ? { ru: stop(n.ru) } : {}) };
}
function noteOf(r: Pick<Rule, "law" | "note"> & Partial<Pick<Rule, "id">>, s?: Pick<Shipment, "lines" | "mode" | "origin"> & Partial<Pick<Shipment, "payment" | "billKind">>, st?: Pick<State, "docs">): Bi {
  if (r.id === "P-PROFORMA" && s?.payment && PROFORMA_NOTE[s.payment]) return PROFORMA_NOTE[s.payment]!;
  // a packing list the file keeps whatever the invoice gives (food, a credit calling for it): its reason, never the rule's
  // "not needed where the invoice gives…" (manual run 6, M83)
  const kept = r.id === "B-PL" && s && st && "id" in s ? packingKept(st, s as Shipment) : undefined;
  if (kept) return renderBi(msg("pl.noteKept", { needed: { msg: msg("pl.needed", { why: { key: kept }, credit: { docType: "LC" } }) } }));
  // a sea waybill has no originals and is never to order: the bill's note isn't its own (a line read "Shows the number
  // of originals… to order and endorsed" on a sea waybill, 7 November)
  if (r.id === "M-BL" && s?.billKind === "swb") return SWB_NOTE;
  if (!s || !r.law || r.law.length < 2) return r.note;
  const notes = [...new Map(askedHere(r, s).flatMap((q) => (q.ask ? [[q.ask.note.en, q.ask.note] as const] : []))).values()];
  return notes.length === 1 ? notes[0] : r.note;
}

/** A rule's document goes on the file when the law asks for it; an optional one, once the importer asked for it. */
export const wanted = (r: Rule, s: Pick<Shipment, "asked" | "checklist" | "exemptions"> & Partial<Pick<Shipment, "drawnUnder">>) => !s.exemptions?.some((x) => x.rule === r.id)
  && (!r.optional || !!s.asked?.includes(r.id) || s.checklist.some((i) => i.rule === r.id))
  // (a further shipment under a credit already on another file: the sale's proforma is on that one)
  && !(r.id === "P-PROFORMA" && s.drawnUnder);

/**
 * The requirement a body may lift behind an item, where it may: every requirement asking the item's document of these
 * goods lets its body lift it (PAAF's import permit and phytosanitary certificate for goods it judges low-risk, GCC
 * Agricultural Quarantine Law Art. 15(3)). The lifting is the body's decision; the file records it.
 */
export function exemptible(st: Pick<State, "rules" | "posts">, s: Shipment, it: ChecklistItem): Requirement | undefined {
  const r = it.rule ? rulesAt(st).find((x) => x.id === it.rule) : undefined;
  const reqs = r ? askedHere(r, s) : [];
  return reqs.length && reqs.every((q) => q.waivable?.length) ? reqs[0] : undefined;
}

/** The optional documents that would help this file's goods through, not asked for yet and not sent by everyone who
 * would send one (goodToAddFrom): shown as good to add. */
export function goodToAdd(st: Pick<State, "rules" | "posts" | "docs">, s: Shipment): Rule[] {
  const kw = tariffLines(s.lines);
  return rulesAt(st).filter((r) => r.optional && ruleApplies(r, s, kw) && !wanted(r, s) && goodToAddFrom(st, s, r).length > 0);
}

/**
 * Who a document good to add would come from: its rule's owner; on a file of several suppliers, each supplier whose own
 * goods call for it (as askOptional asks them, goodsSender), less any that has sent one of its kind already (manual run
 * M8 F85: the tiles' certificate of origin was to be asked of the sinks' supplier, and was still offered once the tiles'
 * supplier had sent its own).
 */
export function goodToAddFrom(st: Pick<State, "docs">, s: Shipment, r: Rule): string[] {
  const by = r.owner === "exporter" ? goodsBySupplier(st, s) : undefined;
  const who = by && by.size > 1 ? [...by].filter(([, ls]) => goodsCallFor(r, s, ls)).map(([o]) => o) : [ownerOf(r.owner, s)].filter((o): o is string => !!o);
  const docs = [...new Set([...s.docs, ...s.checklist.map((i) => i.doc).filter((d): d is string => !!d)])].map((d) => st.docs[d]).filter((d): d is Doc => !!d);
  return who.filter((o) => !docs.some((d) => d.type === r.type && d.submittedBy === o));
}

/** Each supplier's goods on a file of several: its invoices' lines, or the importer's lines standing in for them. */
export function goodsBySupplier(st: Pick<State, "docs">, s: Shipment): Map<string, Line[]> | undefined {
  if (!s.suppliers?.length || inParts(st, s)) return undefined;
  const est = (s.opened ?? s.lines).filter((l) => l.estimate);
  const invs = s.checklist.filter((i) => i.type === "INV" && !i.question).sort((x, y) => (x.part ?? 1) - (y.part ?? 1));
  const out = new Map<string, Line[]>();
  let at = 0;
  for (const i of invs) {
    const p = i.part ?? 1, n = i.doc ? st.docs[i.doc]?.lines?.length ?? 0 : est.filter((l) => (l.part ?? 1) === p).length;
    const who = p === 1 ? s.exporter : i.owner;
    out.set(who, [...(out.get(who) ?? []), ...s.lines.slice(at, at + n)]);
    at += n;
  }
  // (lines that don't add up to the invoices' are no reading to go by)
  return at === s.lines.length ? out : undefined;
}


/** The agencies an approval names, a body left out where one of its own departments is named (the Interior Ministry's security systems department, for a drone with a camera). */
const narrowest = (ns: number[]) => ns.filter((n) => !ns.some((m) => m !== n && BODY[BODY_BY_KGAC[m]]?.parent === BODY_BY_KGAC[n]));
const listed = (xs: string[]) => listIn(xs, "en");

/** A checklist item for a rule; the agencies the tariff names for the goods name who grants it. */
export function itemFor(r: Rule, s: Shipment, kw?: KwLine[]): ChecklistItem {
  // a permit or approval names the body that issues it, whatever line brought it in (PAAF's permit for fish PAFN releases)
  const tariffed = (kw && (r.when.agencies || r.when.trigger) ? tariffMatch(r, kw, s).agencies : []).filter((n) => !r.issuer || numbersOf(r.issuer).includes(n));
  // an approval the law asks of the goods whatever their line names (a drone: the Civil Aviation Authority's permit and
  // the Interior Ministry's approval, Decree-Law 89/2026 Art. 12) names the bodies the law names too
  const byLaw = r.type === "AGENCY" && kw ? askedHere(r, s).filter((q) => !agenciesNamed(q.when).length).flatMap((q) => BODY[q.body]?.kgac?.slice(0, 1) ?? []) : [];
  const agencies = narrowest([...new Set([...tariffed, ...byLaw])]).sort((x, y) => x - y);
  // a body that licenses before import gives its approval, and the importer puts it on the file; where every one the
  // goods call for is a licence, as the law names it (the Minister of Interior's licence for weapons, Decree-Law 13/1991
  // Art. 16), a licence
  const licence = r.type === "AGENCY" && agencies.length > 0 && !!kw && (() => { const qs = askedHere(r, s); return qs.length > 0 && qs.every((q) => q.kind === "licence"); })();
  const name = r.type === "AGENCY" && agencies.length
    ? licence ? { en: `Import licence from ${listed(agencies.map((a) => agencyRef(a).en))}`, ar: `ترخيص استيراد من ${listIn(agencies.map((a) => agencyName(a).ar), "ar")}`, ru: `Лицензия на импорт: ${listIn(agencies.map((a) => ruOf(agencyRef(a))), "ru")}` }
      : { en: `Approval from ${listed(agencies.map((a) => agencyRef(a).en))}`, ar: `موافقة ${listIn(agencies.map((a) => agencyName(a).ar), "ar")}`, ru: `Разрешение: ${listIn(agencies.map((a) => ruOf(agencyRef(a))), "ru")}` }
    // a sea waybill is not a bill of lading: the file calls it what the parties agreed (in bulk, a charter party bill)
    : (r.type === "BL" && (s.billKind === "swb" || s.bulk)) || (r.type === "INV" && s.payment === "ncv") ? docOn(s, r.type)
    : r.label ?? DOC[r.type].name;
  return {
    key: r.type,
    type: r.type,
    label: name,
    owner: ownerOf(r.owner, s),
    due: r.due,
    dueAt: ruleDueAt({ type: r.type, due: r.due }, s),
    state: "to_submit" as ItemState,
    rule: r.id,
    layer: r.layer,
    addedBy: "rules" as const,
    fromPapers: PAPER_TYPES.includes(r.type),
    ...(agencies.length ? { agencies } : {}),
  };
}

/**
 * Once every goods line on the invoice (or, before it, the codes the importer gave) is a line of Kuwait's tariff,
 * the agencies it names decide the approvals: the ones they call for are added, open ones they don't are dropped
 * (never one already applied for or submitted). Returns what changed, for the file's history. Filed files stay as
 * they were.
 */

/**
 * The goods lines as the file classifies them: once the supplier's invoice is merged into the file, its lines with the
 * file's codes (a line it codes differently keeps the file's, and the declared check shows it); where the file keeps its
 * own lines, the invoice's as it states them; before any invoice, the importer's. (Of an invoice shipped in partial
 * shipments, the part this file carries, once its packing list is in.)
 */
export function goodsLines(st: Pick<State, "docs">, s: Shipment): Line[] {
  const inv = shippedInvoice(st, s);
  // (each with its origin, whichever lines stand: an invoice that states none takes the certificate of origin's, as the
  // file's lines do once the invoice replaced them; a walk after the declaration's completeness rule, 13 November)
  return withOrigin(st, s, s.opened || !inv?.lines?.length ? s.lines : inv.lines);
}

/**
 * An invoice's lines, each with its origin: where the invoice gives none, as the certificate of origin that states it
 * does (Customs Instruction 43/2024: one is then asked), else as the file has it, so the duty, an anti-dumping measure
 * and the declaration read the goods' origin either way.
 */
export function withOrigin(st: Pick<State, "docs">, s: Shipment, lines: Line[]): Line[] {
  if (!lines.some((l) => !l.origin)) return lines;
  const coo = docOf(st, s, "COO"), onCoo = coo ? cooLines(coo, lines) : [];
  return lines.map((l, i) => (l.origin ? l : { ...l, origin: onCoo[i]?.origin || s.lines[i]?.origin || s.origin.country }));
}

/**
 * What the file carries, named by the tariff from its goods as they stand: the lines chosen, then the supplier's
 * invoice's lines once it is in (its own words stay on the invoice). Derived, never typed: the server names every file
 * again as it sends it, so a file opened before a change to the naming reads as Sila names it now.
 */
export function nameGoods(st: Pick<State, "docs">, s: Shipment) {
  const kw = tariffLines(goodsLines(st, s));
  if (!kw) return;
  nameFileGoods(s, kw);
  delete s.openedGoods;
}

/**
 * Each rule's document on a file named as Sila names it now, so a name changed to the one practice uses reaches files
 * opened before the change (an agency's release keeps the agencies it names; a sea waybill its own name).
 */
export function nameItems(st: Pick<State, "rules" | "posts">, s: Shipment) {
  const rules = rulesAt(st);
  for (const it of s.checklist) {
    if (it.addedBy !== "rules" || it.type === "AGENCY" || it.type === "BL") continue;
    const r = rules.find((x) => x.id === it.rule);
    // (a transport document's further invoice and packing list keep their number: "Commercial invoice 2")
    // (goods of no commercial value: their invoice is the supplier's proforma invoice for customs)
    const name = r && r.type === it.type ? (it.type === "INV" && s.payment === "ncv" ? docOn(s, "INV") : r.label ?? DOC[r.type].name) : undefined;
    if (name) it.label = partLabel(s, name, it.part, it.owner);
  }
}

export function retariff(st: Pick<State, "docs" | "rules" | "posts">, s: Shipment, rules: Rule[] = rulesAt(st)) {
  const out = { added: [] as ChecklistItem[], dropped: [] as ChecklistItem[] };
  if (isClosed(s)) return out;
  const inv = docOf(st, s, "INV");
  // the delivery terms' named place, when the importer didn't name one (or has only the place Sila filled as the file
  // opened, under a rule naming a place of destination), is the invoice's (a corrected invoice updates it)
  if (inv?.incoterm) {
    const f = incotermOf(s.incoterm), i = incotermOf(inv.incoterm);
    if (i.rule && i.rule === f.rule && i.place && invoiceNamesPlace(s, i.place) && i.place !== f.place) {
      s.incoterm = `${f.rule} ${i.place}`; s.termsFrom = "invoice"; delete s.termsCode; delete s.termsPlace;
    }
  }
  const kw = tariffLines(goodsLines(st, s));
  if (!kw) return out;
  nameGoods(st, s);
  s.category = goodsOf(kw);
  const want = rules.filter((r) => aboutGoods(r) && ruleApplies(r, s, kw) && wanted(r, s));
  for (const r of want) {
    const it = s.checklist.find((i) => i.rule === r.id) ?? s.checklist.find((i) => i.type === r.type);
    if (it) {
      // the agencies may be named now that the codes are known
      const fresh = itemFor(r, s, kw);
      if (it.addedBy === "rules" && JSON.stringify(fresh.agencies ?? []) !== JSON.stringify(it.agencies ?? [])) { it.agencies = fresh.agencies; it.label = fresh.label; }
      continue;
    }
    const add = itemFor(r, s, kw);
    s.checklist.push(add);
    out.added.push(add);
  }
  const drop = (i: ChecklistItem) => i.addedBy === "rules" && i.layer === "goods" && i.state === "to_submit" && !i.doc && !want.some((r) => r.id === i.rule);
  out.dropped = s.checklist.filter(drop);
  if (out.dropped.length) s.checklist = s.checklist.filter((i) => !drop(i));
  return out;
}

/**
 * An invoice that holds what the packing list it stands for would (Customs Instruction 43/2024): each line's packages
 * and its gross and net weight, and the shipping marks. Without one of them the packing list is asked.
 */
export const detailedInvoice = (inv: Pick<Doc, "lines" | "marks">) => weighedLines(inv) && !!inv.marks?.trim();
/** Each of an invoice's lines gives its packages and its gross and net weight. */
const weighedLines = (inv: Pick<Doc, "lines">) => !!inv.lines?.length && inv.lines.every((l) => l.packages > 0 && l.grossKg > 0 && l.netKg > 0);

/**
 * Why the file still needs an invoice's packing list (the first's, or a further invoice's by its `part`), or nothing
 * where the invoice stands for it. An invoice that gives each line's packages and its gross and net weight stands for
 * it (Customs Instruction 43/2024), but for food (each item's batch and expiry are read from it, PAFN Resolution 6/2023
 * Arts. 15 and 54), an invoice shipped in parts (its packing list gives the part this file carries) and a credit that
 * calls for one. Until the invoice is in, it is owed; goods in bulk have their weight certificate instead.
 */
export function packingListOwed(st: Pick<State, "docs">, s: Shipment, part?: number): Bi | undefined {
  if (s.bulk) return undefined;
  const at = part ? s.checklist.find((i) => i.type === "INV" && i.part === part && !i.question && !!i.doc) : undefined;
  const inv = part ? (at ? st.docs[at.doc!] : undefined) : oneDocOf(st, s, "INV");
  // the commercial invoice decides (the owner, 31 October): until it is in, a packing list is owed only where it is
  // whatever the invoice gives (a credit that calls for it, food); else it is asked once the invoice doesn't give it
  if (!inv) return keptWhy(packingKept(st, s));
  if (!weighedLines(inv)) return { en: "The invoice doesn't give each line's packages and gross and net weight", ar: "لا تذكر الفاتورة طرود كل بند ووزنه القائم والصافي", ru: "В инвойсе не указаны места, вес брутто и нетто по каждой строке" };
  if (!detailedInvoice(inv)) return { en: "The invoice doesn't give the shipping marks", ar: "لا تذكر الفاتورة علامات الشحن", ru: "В инвойсе не указана маркировка" };
  if (inv.partial) return { en: "The invoice is shipped in parts: the packing list gives the part this shipment carries", ar: "تُشحن الفاتورة على أجزاء: تذكر قائمة التعبئة الجزء الذي تحمله هذه الشحنة", ru: "Инвойс отгружается частями: упаковочный лист указывает часть, которую везет эта поставка" };
  return keptWhy(packingKept(st, s));
}
const CREDIT_KEPT: Bi = { en: "The letter of credit calls for it", ar: "يطلبها الاعتماد المستندي", ru: "Его требует аккредитив" };
const keptWhy = (kept: ReturnType<typeof packingKept>): Bi | undefined => kept === "credit" ? CREDIT_KEPT
  : kept === "food" ? { en: "The goods are food: it gives each item's batch and expiry", ar: "البضاعة غذائية: تذكر تشغيلة كل صنف وتاريخ انتهائه", ru: "Товары — продовольствие: в нем указаны партия и срок годности каждой позиции" } : undefined;

/**
 * Whether only the letter of credit asks for a document of this kind on the file: its row is the credit's, and nothing
 * else asks for it. The credit's row stands for customs' too where both ask for the same kind (repack and reorigin add
 * no second one): the packing list an invoice doesn't stand in for, the certificate of origin for an invoice that
 * doesn't certify the origin (Customs Instruction 43/2024). What only the credit asks for goes to the bank alone; the
 * rest goes to the broker and customs as any document they use (view.ts usersOf, gov.ts govNeeds, the file's views).
 */
export function creditOnly(st: Pick<State, "docs">, s: Shipment, type: DocType): boolean {
  if (!s.checklist.some((i) => i.type === type && i.addedBy === "credit")) return false;
  if (s.checklist.some((i) => i.type === type && i.addedBy !== "credit" && !i.question && !isAsk(i))) return false;
  if (type === "PL") { const why = packingListOwed(st, s); return !why || why === CREDIT_KEPT; }
  if (type === "COO") return !uncertifiedInvoices(st, s).length;
  return true;
}
/**
 * Why the file needs a packing list whatever its invoice gives: a credit that calls for one, or food (each item's batch
 * and expiry, PAFN Resolution 6/2023 Arts. 15 and 54). What the invoice form tells its sender, too.
 */
export function packingKept(st: Pick<State, "docs">, s: Shipment): "credit" | "food" | undefined {
  if (creditDoc(st, s)?.calls?.includes("PL")) return "credit";
  if (foodOnFile(st, s)) return "food";
  return undefined;
}
/** The file's goods are food: by their lines in Kuwait's tariff, or by the type of goods until those are known. */
const foodOnFile = (st: Pick<State, "docs">, s: Shipment) => { const kw = tariffLines(goodsLines(st, s)); return kw ? kw.some((l) => isFoodBy(l.agencies)) : s.category === "food" || s.category === "meat"; };


/**
 * The file's packing lists follow packingListOwed, each invoice's its own: the rules' item comes off while unsent once
 * the invoice stands for it, and comes back where it is owed again (a corrected invoice without the detail, food, a
 * credit calling for it), owed by whoever owes the invoice. Before the declaration only. Returns what changed.
 */
export function repack(st: Pick<State, "docs" | "rules" | "posts">, s: Shipment, rules: Rule[] = rulesAt(st)) {
  const out = { added: [] as ChecklistItem[], dropped: [] as ChecklistItem[] };
  if (isClosed(s)) return out;
  const r = rules.find((x) => x.type === "PL" && x.layer === "baseline");
  for (const inv of s.checklist.filter((i) => i.type === "INV" && !i.question && !isAsk(i))) {
    const owed = !!packingListOwed(st, s, inv.part), it = s.checklist.find((i) => i.type === "PL" && i.part === inv.part && !i.question && !isAsk(i));
    if (!owed && it && it.addedBy === "rules" && it.state === "to_submit" && !it.doc && !it.held) {
      s.checklist = s.checklist.filter((i) => i !== it);
      out.dropped.push(it);
    }
    if (!owed || it || !r || !ruleApplies(r, s) || !wanted(r, s)) continue;
    // (a further invoice's, numbered as it is: addInvoice)
    const base = itemFor(r, s), n = inv.part;
    const add: ChecklistItem = n ? { ...base, key: `${base.key}-${n}`, label: partLabel(s, DOC.PL.name, n, inv.owner), owner: inv.owner, ...(inv.dueAt ? { dueAt: inv.dueAt } : {}), part: n } : base;
    s.checklist.push(add);
    out.added.push(add);
  }
  return out;
}

/**
 * An invoice states the goods' origin when each of its lines gives one; its sender's signature certifies what it states
 * (Customs Instruction 43/2024: the detailed original invoice, certified by the exporter, states the origin).
 */
export const statesOrigin = (d?: Pick<Doc, "lines">) => !(d?.lines ?? []).some((l) => !l.origin);

/**
 * A document a party asked for on the file (Request a document) is between the company that asked and the company asked
 * (the owner, 1 November 2026): nobody else sees it or is sent it, the importer included where it is neither, and it
 * stands for none of the documents the file's rules ask, which the declaration and the checks read (the asker gets its
 * own copy: it asks again where it wouldn't get the file's).
 */
export const isAsk = (i: Pick<ChecklistItem, "addedBy" | "question">) => i.addedBy === "asked" && !i.question;
/** Whether `org` takes part in this ask: it asked, it was asked, or one of them shared it with `org` (shareAsk). */
export const inAsk = (i: Pick<ChecklistItem, "addedBy" | "question" | "asker" | "owner" | "sharedWith">, org: string) =>
  !isAsk(i) || i.asker === org || i.owner === org || !!i.sharedWith?.includes(org);
/** The ask a document (or an earlier version of it) answers, if it answers one. */
export function askOfDoc(st: Pick<State, "docs">, s: Pick<Shipment, "checklist">, id: string): ChecklistItem | undefined {
  return s.checklist.find((i) => {
    if (!isAsk(i) || !i.doc) return false;
    for (let x: Doc | undefined = st.docs[i.doc], n = 0; x && n < 100; x = x.supersedes ? st.docs[x.supersedes] : undefined, n++) if (x.id === id) return true;
    return false;
  });
}
/** The asker of the ask a document answers, if it answers one: as the document says, else by the ask on the file. */
export const askerOfDoc = (st: Pick<State, "docs">, s: Pick<Shipment, "checklist">, id: string): string | undefined =>
  st.docs[id]?.asker ?? askOfDoc(st, s, id)?.asker;
/**
 * A document asked for on the file that is the importer's own: it asked for it, sent it, or was shown it. Like the rest
 * of its documents it goes on to customs, the agencies and the broker where they use it, and with "Send them on
 * automatically" as it comes (the owner, 13 November: "obviously, if it's part of the documents provided"). One another
 * company asked for stays between that company and its sender.
 */
export const importersAsk = (st: Pick<State, "docs">, s: Pick<Shipment, "checklist" | "importer">, id: string) => {
  const asker = askerOfDoc(st, s, id);
  if (!asker) return false;
  const d = st.docs[id];
  return asker === s.importer || d?.submittedBy === s.importer || !!askOfDoc(st, s, id)?.sharedWith?.includes(s.importer);
};

/**
 * What a company on the file asked the importer for, either way it was asked: "Request a document" (the one way to ask
 * since the owner's answers of 31 October), or a bank's own ask from before (`askedBy`). The bank's link, the importer's
 * credit request and the bank issuing its credit read its asks from here.
 */
export const askedOfImporter = (s: Pick<Shipment, "checklist" | "importer">, org: string) =>
  s.checklist.filter((i) => i.owner === s.importer && (i.askedBy === org || (isAsk(i) && i.asker === org)));

/** The file's invoices in that don't give each line's origin (Customs Instruction 43/2024). */
export const uncertifiedInvoices = (st: Pick<State, "docs">, s: Shipment) =>
  s.checklist.filter((i) => i.type === "INV" && !i.question && !isAsk(i) && !!i.doc && !!st.docs[i.doc] && !statesOrigin(st.docs[i.doc]));

/**
 * The certificate of origin follows each invoice as its packing list does (repack): of goods from outside the GCC and
 * the Arab states, an invoice that doesn't give each line's origin doesn't stand for it,
 * so one is asked of that invoice's sender once it is in (O-COO-INV), and comes off while unsent once a corrected
 * invoice does. Another certificate for that invoice (a GCC or Arab one, PAAF's, the credit's, one a party asked for)
 * answers it already. Before the declaration only. Returns what changed.
 */
export function reorigin(st: Pick<State, "docs" | "rules" | "posts">, s: Shipment, rules: Rule[] = rulesAt(st)) {
  const out = { added: [] as ChecklistItem[], dropped: [] as ChecklistItem[] };
  if (isClosed(s)) return out;
  const unsaid = uncertifiedInvoices(st, s);
  if (unsaid.length) s.invoiceUncertified = true; else delete s.invoiceUncertified;
  const r = rules.find((x) => x.id === "O-COO-INV");
  for (const inv of s.checklist.filter((i) => i.type === "INV" && !i.question && !isAsk(i))) {
    const owed = unsaid.includes(inv), it = s.checklist.find((i) => i.type === "COO" && i.part === inv.part && !i.question && !isAsk(i));
    if (!owed && it && it.rule === "O-COO-INV" && it.addedBy === "rules" && it.state === "to_submit" && !it.doc && !it.held) {
      s.checklist = s.checklist.filter((i) => i !== it);
      out.dropped.push(it);
    }
    if (!owed || it || !r || !ruleApplies(r, s) || !wanted(r, s)) continue;
    // (a further invoice's, numbered as it is: addInvoice)
    const base = itemFor(r, s), n = inv.part;
    const add: ChecklistItem = { ...base, owner: inv.owner, ...(n ? { key: `${base.key}-${n}`, label: partLabel(s, DOC.COO.name, n, inv.owner), part: n, ...(inv.dueAt ? { dueAt: inv.dueAt } : {}) } : {}) };
    s.checklist.push(add);
    out.added.push(add);
  }
  return out;
}

/**
 * The documents the delivery terms call for (the freight invoice under E and F terms): added when the terms come to call
 * for one, and dropped while still unsent when they no longer do. Before the declaration only.
 */
export function reterms(st: Pick<State, "rules" | "posts">, s: Shipment, rules: Rule[] = rulesAt(st)) {
  return relayer(s, "terms", rules);
}
/** The payment's rules again, once the importer changes how the goods are paid (the credit's or the collection's papers). */
export const repay = (st: Pick<State, "rules" | "posts">, s: Shipment, rules: Rule[] = rulesAt(st)) => relayer(s, "payment", rules);
/**
 * The rules of how the goods travel and where they come from again, once that changed (the mode, bulk on a chartered
 * vessel, one multimodal bill by road, the country of origin): what now applies is added, one document per kind as when
 * the file was opened; what no longer does and nobody has sent leaves; what stays takes the name the carriage gives it
 * now (a charter party bill of lading, in bulk). Before the declaration only.
 */
export function recarry(st: Pick<State, "docs" | "rules" | "posts">, s: Shipment, rules: Rule[] = rulesAt(st)) {
  const out = { added: [] as ChecklistItem[], dropped: [] as ChecklistItem[] };
  if (isClosed(s)) return out;
  const layers: Rule["layer"][] = ["baseline", "mode", "origin"];
  // (the packing list only while owed: an invoice giving each line's packages and weights stands for it, repack)
  const want = rules.filter((r) => layers.includes(r.layer) && ruleApplies(r, s) && wanted(r, s) && !(r.type === "PL" && r.layer === "baseline" && !packingListOwed(st, s)));
  const drop = (i: ChecklistItem) => i.addedBy === "rules" && !!i.layer && layers.includes(i.layer) && i.state === "to_submit" && !i.doc && !want.some((r) => r.id === i.rule);
  out.dropped = s.checklist.filter(drop);
  if (out.dropped.length) s.checklist = s.checklist.filter((i) => !drop(i));
  for (const r of want) if (!s.checklist.some((i) => i.rule === r.id || i.type === r.type)) { const it = itemFor(r, s); s.checklist.push(it); out.added.push(it); }
  for (const i of s.checklist) {
    const r = !i.doc && i.addedBy === "rules" ? want.find((x) => x.id === i.rule) : undefined;
    if (r) i.label = itemFor(r, s).label;
  }
  return out;
}
/** One layer of rules again: what now applies is added, what no longer does and nobody has started is dropped. */
function relayer(s: Shipment, layer: "terms" | "payment", rules: Rule[]) {
  const out = { added: [] as ChecklistItem[], dropped: [] as ChecklistItem[] };
  if (isClosed(s)) return out;
  // (an optional document only where the importer's side added it: the buyer's own insurance certificate)
  const want = rules.filter((r) => r.layer === layer && ruleApplies(r, s) && (!r.optional || wanted(r, s)));
  for (const r of want) if (!s.checklist.some((i) => i.rule === r.id)) { const it = itemFor(r, s); s.checklist.push(it); out.added.push(it); }
  const drop = (i: ChecklistItem) => i.addedBy === "rules" && i.layer === layer && i.state === "to_submit" && !i.doc && !want.some((r) => r.id === i.rule);
  out.dropped = s.checklist.filter(drop);
  if (out.dropped.length) s.checklist = s.checklist.filter((i) => !drop(i));
  return out;
}

/** A rule in a stable form, whatever order its keys came in (a rule read back from the database comes reordered). */
export const canonRule = (r: Omit<Rule, "active">) =>
  JSON.stringify(r, (_, v) => (v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([p], [q]) => (p < q ? -1 : p > q ? 1 : 0))) : v));

/**
 * The rules changed (docs/build/PRACTICE-REVIEW.md, "Open files when a rule changes"): a running file takes the change
 * where nothing happened yet on the step it changes. A document the rules now ask for and didn't is added, unless the
 * declaration is approved; one they no longer ask for leaves while nothing was sent for it; one whose rule changed
 * takes its new name, owner and due while its document isn't in. `before` is the rules as the file's post had them.
 */
export function rerule(st: Pick<State, "docs" | "rules" | "posts">, s: Shipment, before: Rule[], after: Rule[] = rulesAt(st)) {
  const out = { added: [] as ChecklistItem[], dropped: [] as ChecklistItem[], changed: [] as { it: ChecklistItem; was: ChecklistItem }[] };
  if (isClosed(s)) return out;
  const kw = tariffLines(goodsLines(st, s));
  const asks = (rules: Rule[]) => new Map(rules.filter((r) => ruleApplies(r, s, kw) && wanted(r, s)).map((r) => [r.id, r]));
  const was = asks(before), now = asks(after);
  const text = (r: Rule) => { const { active: _, ...x } = r; return canonRule(x); };
  // one item per document: the first rule that asks it names it, as when the file was opened
  for (const r of now.values()) if (!was.has(r.id) && !s.checklist.some((i) => i.type === r.type)) { const it = itemFor(r, s, kw); s.checklist.push(it); out.added.push(it); }
  // an item whose own rule changed, was turned off or retired, while its document isn't in
  const prior = new Map(before.map((r) => [r.id, r])), later = new Map(after.map((r) => [r.id, r]));
  const moved = (id: string) => { const x = prior.get(id), y = later.get(id); return (!!x || !!y) && (!x || !y || x.active !== y.active || text(x) !== text(y)); };
  for (const it of [...s.checklist]) {
    if (it.addedBy !== "rules" || !it.rule || it.state !== "to_submit" || it.doc || !moved(it.rule)) continue;
    // another rule still asking the same document keeps it, under its own name
    const next = now.get(it.rule) ?? [...now.values()].find((r) => r.type === it.type);
    if (!next) { s.checklist = s.checklist.filter((i) => i !== it); out.dropped.push(it); continue; }
    const fresh = itemFor(next, s, kw), had = { ...it };
    Object.assign(it, { rule: fresh.rule, layer: fresh.layer, label: fresh.label, owner: fresh.owner, due: fresh.due, ...(fresh.due !== it.due ? { dueAt: notBefore(fresh.dueAt, it.owedSince) } : {}), agencies: fresh.agencies });
    if (!fresh.agencies) delete it.agencies;
    if (JSON.stringify(had) !== JSON.stringify(it)) out.changed.push({ it, was: had });
  }
  return out;
}

/** Dates in order, earliest first; one not known yet (a file not booked yet) last. */
export const cmpDate = (a?: string, b?: string) => (a === b ? 0 : a === undefined ? 1 : b === undefined ? -1 : a < b ? -1 : 1);
/** Files in the order their goods arrive (or arrived), those with no arrival yet last; otherwise as they came (W6: a list
 * of thirty, newest file first, put one whose goods arrived that day on its second page). */
export const byArrival = <T extends { eta?: string }>(files: T[]) => [...files].sort((a, b) => cmpDate(a.eta ? kwDay(a.eta) : undefined, b.eta ? kwDay(b.eta) : undefined));
/** Overdue from the day after it was due, in Kuwait: due today is due all day. */
/**
 * An item's deadline as it stands: a document sent back for correction once its deadline had passed has none of it left,
 * the correction being asked from that day (manual run E1: "Due 28 Oct 2026 · 20 days ago" under an invoice the broker
 * returned that day, read as twenty days late).
 */
export const dueOf = (it: Pick<ChecklistItem, "dueAt" | "state" | "returnedAt"> | undefined) =>
  !it || (it.state === "needs_correction" && it.returnedAt && it.dueAt && kwDay(it.returnedAt) > kwDay(it.dueAt)) ? undefined : it.dueAt;
/** It had a deadline, which no longer applies: sent back for correction once it had passed. */
export const deadlineLapsed = (it: Pick<ChecklistItem, "dueAt" | "state" | "returnedAt">) => !!it.dueAt && !dueOf(it);
export const isOverdue = (it: ChecklistItem, now: number) => { const due = dueOf(it); return (it.state === "to_submit" || it.state === "needs_correction") && !!due && kwDay(due) < kwDay(now); };
export const isOpen = (it: ChecklistItem) => it.state === "to_submit" || it.state === "needs_correction";
/**
 * The moment a document is due by has passed while it is still owed, with no day of its own: a document a party asked for
 * once the goods had arrived is needed now, never "before arrival" (manual run E1 again: a broker's request for a packing
 * list, the day the goods arrived, read "Due before the goods arrive" and "Before arrival" on the supplier's link).
 */
export const momentPassed = (s: Shipment, m: Milestone | undefined, now: number = clock()) =>
  m === "before_shipping" ? shippedBy(s, now) : m === "before_arrival" ? hasArrived(s, now) : m === "before_declaration" ? isDeclared(s) : m === "before_release" ? isReleased(s) : false;
/** A row's deadline as a label: its milestone, or "Needed now" once that moment passed with the document still owed. */
export const rowDueWords = (s: Shipment, it: ChecklistItem, now: number = clock()): Bi | undefined =>
  isOpen(it) && !dueOf(it) && momentPassed(s, it.due, now) ? b("Needed now", "مطلوب الآن", "Нужно сейчас") : dueWords(it);
/**
 * What the importer's forwarder is asked for when it books: what it issues that is still open, all but its freight
 * invoice, asked once the goods are loaded (actions.ts askFreight). One rule for every ask and for the new-file wizard's
 * sentence (manual run 2, 15 November: the wizard named the freight invoice, the ask named the delivery order).
 */
export const forwarderAsks = (s: Pick<Shipment, "checklist" | "exporter"> & Partial<Pick<Shipment, "forwarder">>): ChecklistItem[] =>
  s.forwarder && s.forwarder !== s.exporter ? asksOf(s, s.forwarder) : [];
/**
 * What a company is asked for when it is asked, of the rows it owns: open, nothing sent, and a freight invoice only once
 * the goods are loaded (actions.ts askFreight). What waits for the credit, the payment or the proforma is bank.ts
 * askedNow's to leave out. Every ask of a company named, or named again, reads it (manual run E2: the forwarder named
 * after another declined was asked for its freight invoice, which the first was not; M4 F42 the same, fixed in one
 * caller only).
 */
export const asksOf = (s: Pick<Shipment, "checklist">, org: string): ChecklistItem[] =>
  s.checklist.filter((i) => i.owner === org && isOpen(i) && !i.doc && (i.type !== "FREIGHT" || shipped(s as Shipment)));
/**
 * Why an item is back with its sender, while it is: a correction asked, or what customs asked it for while it is still
 * to come. A corrected one keeps its old reason on record, never shown as if it still stood (R21: a CMR whose weights
 * were put right, sent again after the truck changed, read the old mismatch in its dialog).
 */
export const reasonNow = (it: ChecklistItem) => (it.reason && (it.state === "needs_correction" || (it.addedBy === "customs" && isOpen(it))) ? it.reason : undefined);
/** The goods have shipped: a transport document is on the file (the bill of lading, the air waybill, the consignment note). */
export const shipped = (s: Shipment) => s.checklist.some((i) => CARRIAGE_TYPES.includes(i.type) && !i.question && (!!i.doc || !!i.held));
/**
 * Where the goods stand as the journey shows them, for every reader alike (the file's bar, the desks, the morning
 * e-mail): shipped once the transport document is in or no longer asked, once the file opened after they left, or once
 * they are declared or here; a file with no transport document to ask goes by its sailing date. One reading: the bar
 * and the desks had a copy each, and both missed the multimodal bill (the audit of 9 November).
 */
export const shippedBy = (s: Shipment, now = clock()) => {
  if (isDeclared(s) || !!s.shippedAtOpening || hasArrived(s, now)) return true;
  const row = transportRow(s);
  return row ? !!row.doc || !isOpen(row) : !!s.etd && kwDay(s.etd) <= kwDay(now);
};
export const progress = (s: Shipment) => ({ done: s.checklist.filter((i) => i.state === "checked").length, total: s.checklist.length });

/** The notice a post's head set, in days before arrival; none until a head sets one. */
export const postNotice = (st: Pick<State, "posts">, post: string) => { const c = st.posts?.[post]; return c?.noticeBy && c.notice ? c.notice : undefined; };

/**
 * When an item can first exist: the delivery order on the day the goods arrive, as Sila takes it (isActionable,
 * submitDocument). Everything else can be sent from the day the file opens: a carrier issues its transport document when
 * it has the goods, on a day of its own, and that document's date moves the file's departure (UCP 600 Art. 20(a)(ii)).
 */
/** What the carrier gives with the goods: the delivery order, the temperature records, the master's report. */
export const ON_ARRIVAL: DocType[] = ["DO", "TEMP", "MASTER"];
export function availableFrom(it: ChecklistItem, s: Pick<Shipment, "etd" | "eta" | "mode">): string | undefined {
  // from the start of that day, so nothing is due on a day it can't yet be sent
  const day = dayStart;
  if (ON_ARRIVAL.includes(it.type)) return s.eta ? day(s.eta) : undefined;
  return undefined;
}
/**
 * Documents made from another one on the file: the KUCAS certificate is applied for with the exporter's inspection
 * report, PAFN's food release with the exporting country's health certificate, the chemicals approval with the
 * safety data sheets.
 */
// (the importer applies for its credit, or pays in advance, against the seller's proforma; where the deal has one, PAAF's
// import permit is applied for with it too)
// (the exporting country's phytosanitary or veterinary certificate is issued to the conditions of PAAF's import permit,
// which the goods need before they ship: GCC Common Agricultural Quarantine Law, Art. 15(2))
const MADE_FROM: Partial<Record<DocType, DocType>> = { COC: "KTIR", FOOD: "HEALTH", LC: "PROFORMA", SETTLE: "PROFORMA", PAAF: "PROFORMA", CHEM: "SDS", PHYTO: "PAAF", VET: "PAAF" };
/** The item this one is made from, while that one isn't in yet. */
export function waitsFor(it: ChecklistItem, s: { checklist?: ChecklistItem[] }): ChecklistItem | undefined {
  const t = MADE_FROM[it.type];
  const pre = t ? s.checklist?.find((i) => i.type === t) : undefined;
  return pre && isOpen(pre) ? pre : undefined;
}
type When = Pick<Shipment, "etd" | "eta" | "mode"> & Partial<Pick<Shipment, "bankRelease" | "originals" | "guarantee" | "billKind" | "payment" | "multimodal">> & { checklist?: ChecklistItem[]; declaration?: Shipment["declaration"]; bankHold?: Shipment["bankHold"] };
/** Open, and something can be done about it now (a correction always can). */
export const isActionable = (it: ChecklistItem, s: When, now: number) => {
  if (!isOpen(it)) return false;
  if (it.state === "needs_correction") return true;
  if (waitsFor(it, s)) return false;
  // what the carrier gives with the goods comes once they've arrived: not before their arrival is known
  if (ON_ARRIVAL.includes(it.type) && (!s.eta || kwDay(now) < kwDay(s.eta))) return false;
  // and the delivery order against the transport document, and on the bank's release where they are consigned to a bank
  if (it.type === "DO" && s.checklist?.some((i) => TRANSPORT.includes(i.type) && isOpen(i) && !i.doc)) return false;
  if (it.type === "DO" && heldByBank(s)) return false;
  // and, outside the banks, on an original bill in the importer's hands (or the bank's shipping guarantee in its place)
  if (it.type === "DO" && billsAwaited(s)) return false;
  // the freight invoice follows the booking: once the transport document is issued
  if (it.type === "FREIGHT" && s.checklist?.some((i) => TRANSPORT.includes(i.type) && isOpen(i))) return false;
  // under one multimodal bill from outside the GCC, the declaration at the first GCC port the goods enter follows them
  // there: once the bill is in and they have sailed (GCC Common Customs Law Arts. 69–73). Goods a seller in the GCC sends
  // from its stock entered before the sale: their declaration is made already
  if (it.type === "ENTRYDECL" && s.multimodal && (s.checklist?.some((i) => TRANSPORT.includes(i.type) && isOpen(i)) || (!!s.etd && kwDay(now) < kwDay(s.etd)))) return false;
  // what follows the declaration (an agency's release, a land pre-clearance) is in other systems: never Sila's to ask
  if (gateOf(it) === "release" || fromFiling(it)) return false;
  const from = availableFrom(it, s);
  return !from || new Date(from).getTime() <= now;
};
/** Open, but its time hasn't come (the delivery order before arrival, a certificate before the report it is made from). */
export const isLater = (it: ChecklistItem, s: When, now: number) => isOpen(it) && !isActionable(it, s, now);
/** Due within a week, or overdue: worth a reminder. */
/** The notice customs had of a file: whole Kuwait days from the day it reached the post (or was shared with it) to the
 * arrival day; undefined while the arrival date isn't known. The officer's card, the notice signal and the monthly brief
 * each counted it from raw hours, so a file that reached the post at 02:00 on its arrival day read "None" beside "sent
 * that day" (the review of 10 November). */
export const noticeDays = (s: Pick<Shipment, "eta" | "customs" | "createdAt">): number | undefined =>
  s.eta ? kwDays(s.eta, s.customs.reachedAt ?? s.customs.sharedAt ?? s.createdAt) : undefined;
export const isDueSoon = (it: ChecklistItem, now: number) => { const due = dueOf(it); return !!due && kwDays(due, now) < PERIODS.remindWithinDays; };
/** Everything this organisation can act on now, across every file. */
export const owedNow = (shipments: Shipment[], org: string, now: number) =>
  shipments.flatMap((s) => s.checklist.filter((i) => i.owner === org && isActionable(i, s, now)).map((it) => ({ s, it })));

/** What the importer's bank asked it for, and a document the importer's side asked for beyond the law's: never what the
 * declaration is made from. */
const betweenTheSale = (i: ChecklistItem) => !!i.askedBy || i.addedBy === "terms" || i.addedBy === "asked";
export function stage(s: Shipment): Stage {
  if (s.cancelled) return "cancelled";
  if (isDeclared(s)) return "declared";
  // (a bank's refusal of a document in the seller's presentation is the sale's matter, not the declaration's; and in a
  // party's view, a document it hasn't been sent that went back for correction is the importer's and its sender's to
  // put right: for that party it is still to come, as the checks on it are left out of its view)
  // Sila's check against the credit is the sale's too: the bank decides on the presentation, and a waiver ends it
  const fixes = s.checklist.some((i) => i.state === "needs_correction" && !i.bankReturn && !i.held), failing = s.checks.filter((c) => c.state === "fail" && !meant(c).parties);
  // (a body's ban on the goods, and nothing else wrong: the file is held until that body lifts it, not one to fix)
  if (!fixes && failing.length && failing.every((c) => c.key === "measures")) return "held";
  if (fixes || failing.length) return "problems";
  // in a party's view, a document the importer hasn't released to it yet (docs/adr/0014), or (customs' and an
  // agency's) an item it doesn't see that is still to come
  if (s.checklist.some((i) => i.held) || s.openElsewhere) return "collecting";
  // ready to declare: everything the declaration is made from (an agency's release follows the declaration; what the
  // importer's bank asked it for is between the two of them)
  if (s.checklist.every((i) => i.state === "checked" || gateOf(i) === "release" || fromFiling(i) || betweenTheSale(i))) return "ready";
  return "collecting";
}

/**
 * Everything the declaration is made from is in: the broker prepares it. By sea and air MicroClear takes it only after
 * arrival, against the delivery order the shipping agent issues then (Common Customs Law Art. 30, 38–39): the
 * declaration is prepared without it, before the goods arrive, and approved and filed once it is in.
 */
export function preparable(s: Shipment): boolean {
  const k = stage(s);
  if (k === "ready") return true;
  if (k !== "collecting" || s.openElsewhere || s.checklist.some((i) => i.held && i.type !== "DO")) return false;
  return s.checklist.every((i) => i.type === "DO" || i.state === "checked" || gateOf(i) === "release" || fromFiling(i) || betweenTheSale(i));
}

// ------------------------------------------------------------------ checks (07 §5.3)

const TRANSPORT = TRANSPORT_ITEMS;
const fmt = (n: number) => n.toLocaleString("en-GB");

/**
 * A bill of lading made out to order: the one transport document that passes by endorsement and carries title, by sea
 * or as the multimodal bill from origin (catalog TITLE_BILLS, the set originals.ts sends). A sea waybill (or a bill the
 * parties chose as one), an air waybill and a road or rail consignment note don't.
 */
export const orderBill = (tr: Pick<Doc, "type" | "ebl">, s: Pick<Shipment, "billKind">) =>
  TITLE_BILLS.includes(tr.type) && s.billKind !== "swb" && (!tr.ebl || tr.ebl.form === "to_order");

/** The bank behind the file's letter of credit: the bank that sent the credit into the file. */
/**
 * The importer's bank on a file paid through the banks: the one it named, or under a credit the bank that uploaded the
 * credit. A bill of lading may be made out to its order.
 */
export const creditBank = (st: Pick<State, "docs" | "orgs">, s: Shipment): string | undefined => {
  if (s.payment !== "lc" && s.payment !== "cad") return undefined;
  if (s.bank && st.orgs[s.bank]?.kind === "bank") return s.bank;
  const by = s.payment === "lc" ? docOf(st, s, "LC")?.submittedBy : undefined;
  return by && st.orgs[by]?.kind === "bank" ? by : undefined;
};

/** The documents a transport document's several invoices come in: each invoice with its packing list and its certificate
 * of origin (a chamber certifies one invoice), by `part`. */
/** Documents each supplier (each invoice) sends its own of, read together: the invoice, its packing list, its certificate
 * of origin, and a certificate the goods of more than one supplier need (the owner, 6 November: each exporter obtains its
 * own for its own goods). */
export const PARTED: readonly DocType[] = [...new Set<DocType>(["INV", "PL", "COO", "WEIGHT", ...LIBRARY.filter((e) => e.family === "certificates").map((e) => e.type)])];

/**
 * The file's document of a type. Where the transport document covers several invoices, the invoices (and their packing
 * lists) read as one: their lines together and their totals added up, the numbers listed (`partDocs` gives each).
 */
export function docOf(st: Pick<State, "docs"> & Partial<Pick<State, "papers">>, s: Shipment, type: DocType): Doc | undefined {
  if (PARTED.includes(type)) {
    const parts = partDocs(st, s, type);
    if (parts.length > 1) return together(parts);
  }
  return oneDocOf(st, s, type);
}

/** The file's transport document, from its row (catalog transportRow), else from the type its mode asks. */
export const transportDoc = (st: Pick<State, "docs"> & Partial<Pick<State, "papers">>, s: Shipment) => docOf(st, s, transportRow(s)?.type ?? transportRowType(s));

/** Where an invoice's goods start among the file's lines: after each earlier invoice's (the goods the importer gave when
 *  opening the file standing for an invoice not in yet, by its part: Line.part, the first's carry none). */
export function partStart(st: Pick<State, "docs">, s: Shipment, part: number): number {
  const est = (s.opened ?? s.lines).filter((l) => l.estimate);
  return s.checklist.filter((i) => i.type === "INV" && !i.question && (i.part ?? 1) < part)
    .reduce((n, i) => n + (i.doc ? st.docs[i.doc]?.lines?.length ?? 0 : est.filter((l) => (l.part ?? 1) === (i.part ?? 1)).length), 0);
}

/**
 * The file's code from Kuwait's tariff for each line of a document, in its order: the file's goods line at the same place.
 * A further invoice's goods follow the earlier invoices' lines (`partStart`); its packing list or certificate lists them
 * too, placed once that invoice is in (before, none: its sender gives the codes). The form hides the code box where one is
 * given, and the server lays the same codes on the lines sent (actions.ts keepFileCodes).
 */
export function codesAt(st: Pick<State, "docs">, s: Shipment | undefined, type: DocType, part?: number): string[] {
  if (!s) return [];
  if (!part || part < 2) return s.lines.map((l) => l.hs);
  if (type !== "INV" && !s.checklist.some((i) => i.type === "INV" && i.part === part && !i.question && !!i.doc)) return [];
  // (a further supplier's own view holds its own goods only, each marked with its invoice's number: view.ts; D252)
  return (s.lines.length && s.lines.every((l) => l.part === part) ? s.lines : s.lines.slice(partStart(st, s, part))).map((l) => l.hs);
}

/**
 * The file's code a document's line takes (actions.ts keepFileCodes; the form says it under the line): the file's goods
 * line at its place; else, for a code that isn't one of Kuwait's lines (shorter, or the supplier's own country's twelve
 * digits), the one code the file has under its heading. Manual run E1: the form named the file's code under line 1 and
 * asked line 2, the same tiles, for Kuwait's twelve digits, though the server gave it the file's code.
 */
export function fileCodeAt(fileCodes: string[], codes: string[], i: number, hs: string): string | undefined {
  if (codes[i]) return codes[i];
  const kuwaits = isTariffCode(hs) && (!tariffReady() || !!lineOf(hs));
  if (!/^\d{6,12}$/.test(hs) || kuwaits) return undefined;
  const under = [...new Set(fileCodes.filter((x) => isTariffCode(x) && x.slice(0, 6) === hs.slice(0, 6)))];
  return under.length === 1 ? under[0] : undefined;
}

/** Each invoice (or packing list) on the file in sent order: the first, then each further part, as sent last. */
export function partDocs(st: Pick<State, "docs"> & Partial<Pick<State, "papers">>, s: Shipment, type: DocType): Doc[] {
  const first = oneDocOf(st, s, type);
  const more = s.checklist.filter((i) => i.type === type && !!i.part && !!i.doc && !i.question).sort((a, b) => a.part! - b.part!)
    .map((i) => st.docs[i.doc!]).filter((d): d is Doc => !!d);
  return [...(first ? [first] : []), ...more];
}

/**
 * The latest version of a document of this type a party added beyond the checklist, where the checklist asks none of its
 * own: a packing list the invoice stood for, a certificate of origin the invoice's statement stood for (Customs
 * Instruction 43/2024). Its check flags only (addedCheck).
 */
export function addedDocOf(st: Pick<State, "docs">, s: Shipment, type: DocType): Doc | undefined {
  if (s.checklist.some((i) => i.type === type && !i.question && !isAsk(i))) return undefined;
  const off = s.docs.filter((id) => offChecklist(s, id));
  return off.filter((id) => !off.some((o) => st.docs[o]?.supersedes === id)).map((id) => st.docs[id])
    .filter((d): d is Doc => d?.type === type).sort((a, c) => c.at.localeCompare(a.at))[0];
}

/** Several invoices or packing lists read as one: the lines together, the totals added (unless one doesn't state it). */
function together(ds: Doc[]): Doc {
  const sum = (k: "total" | "packages" | "grossKg" | "netKg") => ds.every((d) => d[k] !== undefined) ? Math.round(ds.reduce((n, d) => n + (d[k] ?? 0), 0) * 1000) / 1000 : undefined;
  // a total in more than one currency isn't one sum: each line keeps its own invoice's currency, to be converted at its
  // own rate (the customs value, the duty)
  const oneCurrency = new Set(ds.map((d) => d.currency?.trim().toUpperCase()).filter(Boolean)).size <= 1;
  const lines = ds.flatMap((d) => (d.lines ?? []).map((l) => (oneCurrency || !d.currency ? l : { ...l, currency: d.currency.trim().toUpperCase() })));
  // (what D-term prices show after import, each invoice's own: value.ts afterImport; one currency, as the total)
  const after = oneCurrency && ds.some((d) => (d.afterImport ?? 0) > 0) ? Math.round(ds.reduce((n, d) => n + (d.afterImport ?? 0), 0) * 100) / 100 : undefined;
  // (each supplier's marks, and how many documents it is: the sheet names it so, never as one supplier's version; manual
  // run M8, 13 November: two suppliers' invoices cited as "Invoice v2", the first's corrected one, with its marks alone)
  const marks = listBi([...new Set(ds.map((d) => d.marks?.trim()).filter((m): m is string => !!m))].map((m) => ({ en: m, ar: m })), { and: false }).en || undefined;
  return { ...ds[0], number: listIn(ds.map((d) => d.number), "en", { and: false }), lines, total: oneCurrency ? sum("total") : undefined,
    packages: sum("packages"), grossKg: sum("grossKg"), netKg: sum("netKg"), afterImport: after, marks, parts: ds.length };
}

/** The file's document of a type to compare with the others: of one in several parts (invoices), once every part is in. */
function wholeDocOf(st: Pick<State, "docs"> & Partial<Pick<State, "papers">>, s: Shipment, type: DocType): Doc | undefined {
  const d = docOf(st, s, type);
  // (the packing lists only where each invoice has its own: one whose invoice stood for it, Customs Instruction 43/2024,
  // leaves the others no whole to compare)
  if (type === "PL" && d && s.checklist.some((i) => i.type === "INV" && !i.question && !s.checklist.some((x) => x.type === "PL" && x.part === i.part && !x.question && !!x.doc))) return undefined;
  return d && (!PARTED.includes(type) || s.checklist.every((i) => i.type !== type || !i.part || !!i.doc)) ? d : undefined;
}

/** Each invoice on the file with its own packing list: the first with the first, each further one with the list of its number. */
function invoicePairs(st: Pick<State, "docs"> & Partial<Pick<State, "papers">>, s: Shipment): { inv: Doc; pl?: Doc }[] {
  const part = (type: DocType, n: number) => { const i = s.checklist.find((x) => x.type === type && x.part === n && !!x.doc && !x.question); return i ? st.docs[i.doc!] : undefined; };
  const first = oneDocOf(st, s, "INV");
  return [...(first ? [{ inv: first, pl: oneDocOf(st, s, "PL") }] : []),
    ...s.checklist.filter((i) => i.type === "INV" && !!i.part && !!i.doc && !i.question).sort((a, b) => a.part! - b.part!)
      .map((i) => ({ inv: st.docs[i.doc!], pl: part("PL", i.part!) })).filter((p): p is { inv: Doc; pl: Doc | undefined } => !!p.inv)];
}

/**
 * The part of an invoice shipped in parts that a file carries: each line of its own packing list, as the invoice line it
 * is (by its code, else its description, else its place where both list as many), at the invoice's price, with the
 * packing list's quantity, weights and packages. A line the invoice doesn't list is left out (the declared check says
 * the packing list lists more than the file declares). Undefined until the packing list lists its goods.
 */
export function lotOf(inv: Doc, pl?: Doc): { of: number; line: Line }[] | undefined {
  const il = inv.lines ?? [], pls = pl?.lines ?? [];
  if (!il.length || !pls.length) return undefined;
  const code = (hs?: string) => (hs ?? "").replace(/\D/g, "");
  const words = (l: Line) => new Set(l.desc.en.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 3));
  const shared = (y: Line, mine: Set<string>) => [...words(y)].filter((w) => mine.has(w)).length;
  // the invoice's lines under a code: its own, else its heading's six digits
  const under = (c: string) => { const all = il.map((_, k) => k); const full = all.filter((k) => code(il[k].hs) === c); return full.length ? full : all.filter((k) => code(il[k].hs).slice(0, 6) === c.slice(0, 6)); };
  return pls.flatMap((x, i) => {
    const c = code(x.hs), mine = words(x);
    // (several invoice lines under one code, the shelf brackets and the hinges of run C: the one its description names,
    // else the one in the same place among them; each packing list line counted against the first of them was a fault)
    const pick = (ks: number[]) => {
      if (ks.length < 2) return ks[0] ?? -1;
      const best = Math.max(...ks.map((k) => shared(il[k], mine))), named = ks.filter((k) => shared(il[k], mine) === best);
      if (mine.size && best >= Math.min(2, mine.size) && named.length === 1) return named[0];
      const nth = pls.slice(0, i).filter((y) => code(y.hs) === c).length;
      return ks[nth] ?? ks[0];
    };
    const j = c ? pick(under(c))
      : [mine.size ? il.findIndex((y) => shared(y, mine) >= Math.min(2, mine.size)) : -1, il.length === pls.length ? i : -1].find((k) => k >= 0) ?? -1;
    if (j < 0) return [];
    const l = il[j];
    return [{ of: j, line: { ...l, qty: x.qty, value: Math.round(x.qty * l.unitPrice * 100) / 100, netKg: x.netKg, grossKg: x.grossKg, packages: x.packages, kind: x.kind ?? l.kind,
      ...(x.batch ? { batch: x.batch, produced: x.produced, expires: x.expires } : {}) } }];
  });
}

/** Whether one of the file's invoices ships in parts, this file carrying one of them. */
export const inParts = (st: Pick<State, "docs"> & Partial<Pick<State, "papers">>, s: Shipment) => invoicePairs(st, s).some((p) => p.inv.partial);

/**
 * The invoice as this shipment bears on it: the file's invoices together, but of one shipped in parts only the part this
 * file carries, its lines and their value. What the declaration declares and customs values. Undefined while that part
 * isn't known (its packing list isn't in).
 */
export function shippedInvoice(st: Pick<State, "docs"> & Partial<Pick<State, "papers">>, s: Shipment): Doc | undefined {
  const inv = docOf(st, s, "INV"), pairs = invoicePairs(st, s);
  if (!inv || !pairs.some((p) => p.inv.partial)) return inv;
  const parts = pairs.map((p) => (p.inv.partial ? lotOf(p.inv, p.pl)?.map((x) => x.line) : p.inv.lines ?? []));
  if (parts.some((x) => !x)) return undefined;
  const sum = (ls: Line[]) => ls.reduce((n, l) => n + (l.value || 0), 0);
  const whole = (d: Doc) => d.total ?? sum(d.lines ?? []);
  const total = pairs.reduce((n, p, i) => n + (p.inv.partial ? sum(parts[i]!) : whole(p.inv)), 0);
  // (what a D-term price shows after import, the part's share of it: the file carries that part of the invoice)
  const after = pairs.reduce((n, p, i) => n + (!p.inv.afterImport ? 0 : !p.inv.partial ? p.inv.afterImport : whole(p.inv) > 0 ? p.inv.afterImport * sum(parts[i]!) / whole(p.inv) : 0), 0);
  return { ...inv, lines: parts.flat() as Line[], total: Math.round(total * 100) / 100, afterImport: after > 0 ? Math.round(after * 100) / 100 : undefined };
}

/**
 * Foreign goods trucked in from another GCC state, cleared at their first point of entry there: the copy of its
 * declaration shows the duty paid for Kuwait's account, which Kuwait doesn't charge again (GCC customs union).
 */
export const paidAtEntry = (st: Pick<State, "docs"> & Partial<Pick<State, "papers">>, s: Shipment) => { const d = docOf(st, s, "ENTRYDECL"); return d?.dutyPaid ? d : undefined; };

/**
 * The rate a gap in a goods line's declared value would carry, as this file pays duty: the tariff's (none on GCC goods,
 * nor on Arab goods with their certificate), but none where the duty was paid at the goods' first point of entry into
 * the GCC, on the lines a recorded exemption covers, or on goods repaired abroad (their duty falls on the value the
 * repair added, which no price of the goods measures). Every duty at stake customs is shown is figured at it.
 */
export function stakeRate(st: Pick<State, "docs"> & Partial<Pick<State, "papers">>, s: Shipment): (l: Line) => number {
  const ex = s.dutyExempt;
  if (paidAtEntry(st, s) || ex?.basis === "repaired") return () => 0;
  return (l) => (ex?.codes.some((c) => !!l.hs && l.hs.startsWith(c)) ? 0 : dutyLine(l, s).rate);
}

function oneDocOf(st: Pick<State, "docs"> & Partial<Pick<State, "papers">>, s: Shipment, type: DocType): Doc | undefined {
  const it = s.checklist.find((i) => i.type === type && i.doc && !i.question && !i.part && !isAsk(i));
  // a document of this type sent again in answer to a question, newer than the checklist's, is the one that counts
  // (of two sent at the same moment, the one asked for later: customs insisting on a corrected invoice asks again)
  const answer = s.checklist.filter((i) => i.type === type && i.doc && i.question).map((i) => st.docs[i.doc!]).filter(Boolean).reduce<Doc | undefined>((a, d) => (!a || d.at >= a.at ? d : a), undefined);
  const base = it?.doc ? st.docs[it.doc] : undefined;
  if (answer && (!base || answer.at >= base.at)) return answer;
  if (base) return base;
  // a company paper isn't the shipment's: the importer's own, on its account
  return PAPER_TYPES.includes(type) ? paperOf(st, s.importer, type) : undefined;
}

/**
 * The certificate of origin's line for each of the file's lines, for the same goods: by position where both list as many
 * lines, else by code (6 digits) or description. A GCC or Arab certificate lists only the goods of its own origin, so a
 * mixed consignment's certificate has fewer lines than the file.
 */
export function cooLines(coo: Doc | undefined, file: Line[]): (Line | undefined)[] {
  const cl = coo?.lines ?? [];
  if (cl.length === file.length) return file.map((_, i) => cl[i]);
  const six = (hs?: string) => (hs ?? "").replace(/\D/g, "").slice(0, 6);
  const words = (l: Line) => new Set(l.desc.en.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 3));
  const used = new Set<number>();
  return file.map((l) => {
    const mine = words(l);
    const same = (x: Line) => (six(x.hs) && six(l.hs) ? six(x.hs) === six(l.hs) : [...words(x)].filter((w) => mine.has(w)).length >= Math.min(2, mine.size));
    const j = cl.findIndex((x, k) => !used.has(k) && same(x));
    if (j < 0) return undefined;
    used.add(j);
    return cl[j];
  });
}

/** The letter of credit as it stands: its latest version, but for an amendment the beneficiary hasn't accepted (UCP 600,
 * Art. 10), when the version before it stands. */
export function creditDoc(st: Pick<State, "docs">, s: Shipment): Doc | undefined {
  let d = docOf(st, s, "LC");
  while (d?.amendment && d.amendment.state !== "accepted") d = d.supersedes ? st.docs[d.supersedes] : undefined;
  return d;
}
/** An amendment to the credit that waits for the beneficiary's answer: its bank sends nothing else on the credit until
 * it is answered, and corrects its upload of it by sending it again (UCP 600, Art. 10(b); D438). */
export function amendmentWaiting(st: Pick<State, "docs">, s: Shipment): Doc | undefined {
  const d = docOf(st, s, "LC");
  return d?.amendment?.state === "pending" ? d : undefined;
}
/**
 * The importer's other live files under a letter of credit of the same number (partial shipments, UCP 600 Art. 31 a),
 * each with what its invoice draws on it, in the credit's currency (nothing before its invoice is in).
 */
export function drawnElsewhere(st: Pick<State, "docs"> & Partial<Pick<State, "shipments">>, s: Shipment): { file: string; amount: number }[] {
  const lc = s.payment === "lc" ? creditDoc(st, s) : undefined, ref = refOf(lc?.number);
  if (!lc || !ref) return [];
  const cur = lc.currency?.trim().toUpperCase() || s.currency;
  return (st.shipments ?? []).filter((o) => o.id !== s.id && !o.cancelled && o.importer === s.importer && o.payment === "lc" && refOf(creditDoc(st, o)?.number) === ref)
    .map((o) => { const inv = docOf(st, o, "INV"); return { file: o.id, amount: (inv?.currency?.trim().toUpperCase() || o.currency) === cur ? inv?.total ?? 0 : 0 }; });
}

/**
 * What the shipping agent gives the delivery order against, by the bill the file carries: an eBL surrendered to it, a
 * sea waybill's named consignee (no original), the origin office's telex release, or an original paper bill handed in.
 */
/**
 * How a paper bill's originals travel, as the importer opened the file: through the banks under a credit or a
 * collection; else by courier, or surrendered at origin (a telex release) where it agreed so with the supplier. The
 * bill's sender states how many were issued, never how they travel.
 */
export const originalsHow = (s: Pick<Shipment, "payment" | "originals">): Originals["how"] =>
  s.payment === "lc" || s.payment === "cad" ? "bank" : s.originals?.how === "telex" ? "telex" : "courier";

// `you`: read by the agent that gives it ("You issue it against the eBL surrendered to you"; run F, 10 November: the line
// read "surrendered to it")
export function deliveredAgainst(s: Shipment, st: Pick<State, "docs">, you = false): Bi {
  // an air waybill is no document of title: the airline delivers to the consignee it names, or on the release of the
  // bank it names (Montreal Convention, Art. 13); a road consignment note likewise
  if (s.mode === "air" || s.mode === "land") {
    const note = s.mode === "air" ? b("air waybill", "وثيقة الشحن الجوي", "авианакладная") : b("consignment note", "إشعار الشحن", "транспортная накладная");
    // a bank is named only where the goods are paid through one
    if (s.bankHold) return fragment(msg("engine.deliveredAgainst.1", { note: { text: note } }));
    if (s.payment === "lc" || s.payment === "cad") return fragment(msg("engine.deliveredAgainst.2", { note: { text: note } }));
    return fragment(msg("engine.deliveredAgainst.3", { note: { text: note } }));
  }
  const bl = SEA_BILLS.map((t) => docOf(st, s, t)).find(Boolean);
  // an eBL held on another platform is surrendered there, to the carrier; one switched to paper is a paper bill now
  if (bl?.ebl?.state === "elsewhere" || (bl?.ebl?.state === "surrendered" && bl.ebl.dcsa?.purpose === "surrender")) return b(`the eBL surrendered to the carrier on ${bl.ebl.dcsa?.to?.platform ?? "its platform"}`, `تسليم سند الشحن الإلكتروني إلى الناقل على ${bl.ebl.dcsa?.to?.platform ?? "منصته"}`, `электронный коносамент, сданный перевозчику на платформе ${bl.ebl.dcsa?.to?.platform ?? "перевозчика"}`);
  if ((bl?.ebl && bl.ebl.state !== "paper") || (!bl && s.billKind === "ebl")) return you ? b("the eBL surrendered to you", "تسليم سند الشحن الإلكتروني إليكم", "электронный коносамент, сданный вам") : b("the eBL surrendered to it", "تسليم سند الشحن الإلكتروني إليه", "электронный коносамент, сданный ему");
  if (bl?.type === "SWB" || s.billKind === "swb") return b("the identity of the consignee the waybill names, with no original", "إثبات هوية المرسل إليه المذكور في مستند الشحن البحري، دون أصل", "удостоверение личности грузополучателя, указанного в морской накладной, без оригинала");
  if (s.originals?.how === "telex") return b("the origin office's surrender of the bill (telex release)", "تسليم سند الشحن في مكتب بلد الشحن (إفراج برقي)", "освобождение коносамента офисом отправления (телекс-релиз)");
  // a straight bill names its consignee and is not to order: an original handed in by it, with no endorsement
  // (Maritime Commercial Law, Art. 178(1), 185)
  // (the bill by the name the file gives it: a charter party bill of lading on a bulk file; release run 304)
  const named = docOn(s, bl?.type ?? "BL");
  if (s.bl?.state === "issued" && !s.bl.toOrder) return fragment(msg("engine.deliveredAgainst.4", { named: { text: named, noun: true } }));
  return fragment(msg("engine.deliveredAgainst.5", { named: { text: named, noun: true } }));
}

/** A company's paper of a kind, as its account holds it now. */
export function paperOf(st: Pick<State, "docs"> & Partial<Pick<State, "papers">>, org: string, type: DocType): Doc | undefined {
  const p = st.papers?.find((x) => x.org === org && x.type === type);
  return p ? st.docs[p.doc] : undefined;
}

/** The currency the invoice's values are in: its own, or the file's until it comes. */
export const invoiceCurrency = (st: Pick<State, "docs">, s: Shipment) => docOf(st, s, "INV")?.currency?.trim().toUpperCase() || s.currency;

/**
 * A weight or package mismatch in plain words: the document that disagrees with the others and by how much,
 * or, with only two documents, what each one says.
 */
// what a document doesn't state (0) is neither a match nor a difference
// (a weight certificate's draft survey gives the net weight of goods in bulk, which have no tare: its weight either way)
const kgOf = (d: Doc) => d.grossKg || (d.type === "WEIGHT" ? d.netKg ?? 0 : 0) || 0, pkOf = (d: Doc) => d.packages ?? 0;
// weights agree when they differ only by rounding to the whole kilogram (ICC DOCDEX 241 took 1,627.7 kg and 1,627 kg as
// one weight; UCP 600 Art. 14(d): data need not be identical, only not conflict); packages exactly
const kgAgree = (x: number, y: number) => Math.abs(x - y) < 1;
/** The documents' gross weights agree (to the kilogram) and their package counts are one, among those that state them. */
const weightsAgree = (ds: Doc[]) => {
  const kg = ds.map(kgOf).filter((x) => x > 0), pk = ds.map(pkOf).filter((x) => x > 0);
  return (kg.length < 2 || kgAgree(Math.max(...kg), Math.min(...kg))) && new Set(pk).size <= 1;
};
const sameWeights = (x: Doc, y: Doc) => (!kgOf(x) || !kgOf(y) || kgAgree(kgOf(x), kgOf(y))) && (!pkOf(x) || !pkOf(y) || pkOf(x) === pkOf(y));
/** The one document that disagrees with every other, while those agree with each other (none with two documents). */
const oddWeights = (ds: Doc[]) => ds.length > 2 ? ds.find((d) => {
  const rest = ds.filter((e) => e !== d);
  return rest.every((e) => !sameWeights(d, e)) && rest.every((e) => rest.every((f) => sameWeights(e, f)));
}) : undefined;

export function weightMismatch(s: Pick<Shipment, "mode" | "billKind">, all: Doc[]): Bi {
  // (only what disagrees, from the documents that state it: a weight the others agree on, or don't state, isn't the fault)
  const kgs = all.map(kgOf).filter((x) => x > 0), pks = all.map(pkOf).filter((x) => x > 0);
  const kgOff = kgs.length > 1 && !kgAgree(Math.max(...kgs), Math.min(...kgs)), pkOff = new Set(pks).size > 1;
  const ds = all.filter((d) => (kgOff && kgOf(d) > 0) || (pkOff && pkOf(d) > 0));
  const says = (d: Doc) => ({
    en: listIn([kgOff && kgOf(d) ? `${fmt(kgOf(d))} kg` : "", pkOff && pkOf(d) ? countOf("package", pkOf(d)).en : ""].filter(Boolean), "en"),
    ar: listIn([kgOff && kgOf(d) ? `${fmt(kgOf(d))} كغ` : "", pkOff && pkOf(d) ? countOf("package", pkOf(d)).ar : ""].filter(Boolean), "ar"),
  });
  const name = (d: Doc) => ({ en: docOn(s, d.type).en.replace(/^[A-Z](?=[a-z])/, (c) => c.toLowerCase()), ar: docOn(s, d.type).ar });
  // the odd one out: matches none of the others, while the others all match each other
  const odd = oddWeights(ds);
  if (!odd) {
    return {
      en: listIn(ds.map((d) => `the ${name(d).en} states ${says(d).en}`), "en").replace(/^t/, "T") + ".",
      // "stated in": a document's name is masculine or feminine, the verb would have to agree
      ar: ds.map((d) => `الوارد في ${name(d).ar} ${says(d).ar}`).join("، و") + ".",
    };
  }
  const rest = ds.filter((d) => d !== odd), ref = rest[0];
  const dkg = kgOff && kgOf(odd) && kgOf(ref) ? kgOf(odd) - kgOf(ref) : 0, dpk = pkOff && pkOf(odd) && pkOf(ref) ? pkOf(odd) - pkOf(ref) : 0;
  const diffEn = listIn([dkg ? `${fmt(Math.abs(dkg))} kg ${dkg > 0 ? "more" : "less"}` : "", dpk ? `${countOf("package", Math.abs(dpk)).en} ${dpk > 0 ? "more" : "fewer"}` : ""].filter(Boolean), "en");
  const diffAr = listIn([dkg ? `${dkg > 0 ? "بزيادة" : "بنقص"} ${fmt(Math.abs(dkg))} كغ` : "", dpk ? `${dpk > 0 ? "بزيادة" : "بنقص"} ${countOf("package", Math.abs(dpk), "of").ar}` : ""].filter(Boolean), "ar");
  return {
    en: `The ${name(odd).en} states ${says(odd).en}, while the ${listIn(rest.map((d) => name(d).en), "en")} state ${says(ref).en}. That is ${diffEn}.`,
    ar: `الوارد في ${name(odd).ar} ${says(odd).ar}، بينما الوارد في ${listIn(rest.map((d) => name(d).ar), "ar")} ${says(ref).ar}، أي ${diffAr}.`,
  };
}

/**
 * The measures in force on a file's goods: an agency's in its own system, or a ban a body put in its circular that
 * Sila's reviewer recorded; each on its product, from its origin (or that supplier), on the invoice's lines once it is
 * in, the file's until then.
 */
export function measuresOn(st: Pick<State, "docs"> & Partial<Pick<State, "measures">>, s: Shipment): Measure[] {
  const lines = docOf(st, s, "INV")?.lines ?? s.lines;
  return (st.measures ?? []).filter((m) => !m.lifted && (!m.exporter || m.exporter === s.exporter)
    && lines.some((l) => l.hs.replace(/\D/g, "").startsWith(m.hs) && (!m.country || m.country === (l.origin || s.origin.country))));
}

/**
 * The prohibitions the requirements set on a file's goods (regulation/requirements.ts, kind "prohibition") on the lines
 * the tariff doesn't already bar: one with an age limit, decided on the invoice's year of manufacture for each line
 * (MOCI Resolution 59/2010); the others turn on what the file doesn't say (the species, whether the goods are treated or
 * modified, who imports them), so they stand as conditions on the goods, each with its instrument. The file's own codes
 * bring them in from the start; the decision on them stays with the body that applies them.
 */
function lawBars(st: Pick<State, "docs" | "orgs"> & Partial<Pick<State, "measures">>, s: Shipment, inv?: Doc): Check[] {
  const kw = s.lines.map((l) => lineOf(l.hs)).filter((l): l is KwLine => !!l && !l.prohibited.length);
  const facts = factsOf(s);
  const out: Check[] = [], conditions: Requirement[] = [];
  for (const r of REQUIREMENTS) {
    if (r.kind !== "prohibition" || !readsLines(r.when) || "prohibited" in r.when) continue;
    const hit = linesMeeting(r.when, kw, facts);
    if (!hit.length) continue;
    const max = r.maxAge;
    if (max === undefined) { conditions.push(r); continue; }
    // the vehicles on the invoice, by the file's code for each line (or the invoice's own)
    const label = b("Vehicles within the age limit", "المركبات ضمن حد العمر", "Транспортные средства в пределах предельного возраста");
    const codes = new Set(hit.map((l) => l.code));
    const lines = (inv?.lines ?? []).map((l, i) => ({ l, n: i + 1, code: s.lines[i]?.hs || l.hs })).filter((x) => codes.has(x.code));
    const by = Number(kwDay(s.eta ?? clock()).slice(0, 4)), law = citeText(r.cite);
    if (!inv || !lines.length) { out.push({ key: "vehicle-age", label, state: "pending", detail: b("Waiting for the invoice and the vehicles' year of manufacture", "بانتظار الفاتورة وسنة صنع المركبات", "Ожидаются инвойс и год выпуска транспортных средств"), docs: [] }); continue; }
    const old = lines.filter((x) => !!x.l.year && by - x.l.year > max), unknown = lines.filter((x) => !x.l.year);
    const made = (xs: typeof lines) => listIn([...new Set(xs.map((x) => x.l.year))], "en", { and: false });
    const num = (xs: typeof lines) => listIn(xs.map((x) => x.n), "en", { and: false });
    // the Ministry's exemption, where the importer put it on the file: its decision, shown with its number
    const ex = s.docs.map((id) => st.docs[id]).filter((d): d is Doc => d?.type === "VEHEX").sort((a, c) => c.at.localeCompare(a.at))[0];
    out.push(old.length && ex
      ? { key: "vehicle-age", label, state: "pass", docs: [inv.id, ex.id],
        detail: b(`Line ${num(old)}: made in ${made(old)}, more than ${countOf("year", max).en} before ${by}, exempted by the Ministry of Commerce and Industry, decision ${ex.number} (${law.en})`, `البند ${num(old)}: صُنع في ${made(old)}، قبل ${by} بأكثر من ${countOf("year", max, "of").ar}، واستثنته وزارة التجارة والصناعة بالقرار ${ex.number} (${law.ar})`, `Строка ${num(old)}: год выпуска ${made(old)}, на ${by} превышен предельный возраст (${ruOf(countOf("year", max))}); освобождение — решение Министерства торговли и промышленности ${ex.number} (${ruOf(law)})`) }
      : old.length
      ? { key: "vehicle-age", label, state: "fail", docs: [inv.id],
        bars: b("The Ministry of Commerce and Industry's exemption lifts it, recorded with its decision; an invoice that states the year wrongly is corrected by the supplier.", "يرفعه استثناء وزارة التجارة والصناعة مسجلاً بقرارها، ويصحح المورد الفاتورة إن ذكرت سنة الصنع خطأً.", "Его снимает освобождение Министерства торговли и промышленности, записанное с его решением; инвойс с неверным годом исправляет поставщик."),
        detail: b(`Line ${num(old)}: made in ${made(old)}, more than ${countOf("year", max).en} before ${by}. ${r.unmet?.what.en ?? ""} (${law.en})`, `البند ${num(old)}: صُنع في ${made(old)}، قبل ${by} بأكثر من ${countOf("year", max, "of").ar}. ${r.unmet?.what.ar ?? ""} (${law.ar})`, `Строка ${num(old)}: год выпуска ${made(old)}, на ${by} превышен предельный возраст (${ruOf(countOf("year", max))}). ${r.unmet ? ruOf(r.unmet.what) : ""} (${ruOf(law)})`) }
      : unknown.length
        ? { key: "vehicle-age", label, state: "pending", docs: [inv.id], detail: renderBi(msg("engine.lawBars.1", { unknown: { code: `${num(unknown)}` } })) }
        : { key: "vehicle-age", label, state: "pass", docs: [inv.id], detail: b(`Made in ${made(lines)}: within ${countOf("year", max).en} of ${by} (${law.en})`, `صُنعت في ${made(lines)}: ضمن ${countOf("year", max, "of").ar} من ${by} (${law.ar})`, `Год выпуска ${made(lines)}: в пределах предельного возраста (${ruOf(countOf("year", max))}) на ${by} (${ruOf(law)})`) });
  }
  // a ban the deciding body put on these goods: its measure, with its reference; the decision stays the body's
  const bans = measuresOn(st, s).filter((m) => m.action === "ban");
  if (bans.length) {
    const said = bans.map((m) => { const o = st.orgs[m.org]?.short ?? b("An agency", "جهة", "Орган"), p = lowerFirst(m.product.en), where = m.country ? COUNTRY[m.country] ?? b(m.country, m.country) : b("any country", "أي بلد", "любая страна");
      return b(`${o.en} ${m.ref}: imports of ${p} from ${where.en} are suspended (${m.hazard.en}).`, `${o.ar} ${m.ref}: استيراد ${m.product.ar} من ${where.ar} موقوف (${m.hazard.ar}).`, `${ruOf(o)} ${m.ref}: ввоз товаров «${ruOf(m.product)}» (страна: ${ruOf(where)}) приостановлен (${ruOf(m.hazard)}).`); });
    out.push({ key: "measures", label: b("No ban on these goods", "لا حظر على هذه البضاعة", "Нет запрета на эти товары"), state: "fail", docs: [], bars: b("Only the body that imposed it can lift it.", "لا يرفعه إلا الجهة التي فرضته.", "Снять его может только орган, который его ввел."), detail: { en: [...new Set(said.map((x) => x.en))].join(" "), ar: [...new Set(said.map((x) => x.ar))].join(" "), ru: [...new Set(said.map((x) => ruOf(x)))].join(" ") } });
  }
  if (conditions.length) out.push({ key: "conditions", label: b("Conditions the law sets on these goods", "شروط القانون على هذه البضاعة", "Условия, которые закон устанавливает для этих товаров"), state: "warn", docs: [],
    detail: { en: conditions.map((r) => `${r.what.en.replace(/[.\s]+$/, "")} (${citeText(r.cite).en}).`).join(" "), ar: conditions.map((r) => `${r.what.ar.replace(/[.\s]+$/, "")} (${citeText(r.cite).ar}).`).join(" "),
      ru: conditions.map((r) => `${ruOf(r.what).replace(/[.\s]+$/, "")} (${ruOf(citeText(r.cite))}).`).join(" ") } });
  return out;
}

/**
 * The checks the engine makes, by name. A reader that shows one check's own panel names it from here, so a check renamed
 * or gone fails to compile; what a kind of check means for every reader (a bar, customs' weight, the parties' own) is
 * a property of the check, set below where the checks are made, never a list of names in each reader (the owner, 9 Nov).
 */
export const CHECK = { added: "added", analysisBatches: "analysis-batches", certificateGoods: "certificate-goods", conditions: "conditions", consignee: "consignee", credit: "credit", place: "place", declared: "declared", duplicate: "duplicate", entry: "entry", export: "export", form: "form", gmark: "gmark", hs: "hs", inspectionReport: "inspection-report", invoiceMaker: "invoice-maker", issued: "issued", issuer: "issuer", licence: "licence", maker: "maker", math: "math", measures: "measures", origin: "origin", producer: "producer", proforma: "proforma", references: "references", shelfLife: "shelf-life", terms: "terms", typeApproval: "type-approval", validity: "validity", vehicleAge: "vehicle-age", weights: "weights", zone: "zone" } as const;
export type CheckKey = (typeof CHECK)[keyof typeof CHECK];
export const checkOf = (s: Pick<Shipment, "checks">, k: CheckKey) => s.checks.find((c) => c.key === k);
/** The invoice's price against the proforma's, waiting on the importer's decision: it agreed the change, or asks the
 * supplier for a corrected invoice. */
export const priceDecision = (s: Pick<Shipment, "checks">) => s.checks.find((c) => c.key === CHECK.proforma && c.state === "warn");
/** What each kind of check means beyond its own words, said once beside the checks (types.ts Check). */
const MEANING: Partial<Record<CheckKey, Pick<Check, "early" | "parties" | "apart" | "weighs" | "warnSignals">>> = {
  origin: { early: true, warnSignals: true },
  export: { early: true },
  duplicate: { early: true, weighs: { level: "high", why: b("Because the same document is on another file", "لأن المستند نفسه في ملف آخر", "Потому что тот же документ есть в другом досье") } },
  math: { weighs: { level: "high", why: b("Because the document's own figures do not add up", "لأن أرقام المستند نفسه لا تتطابق", "Потому что цифры самого документа не сходятся") } },
  credit: { parties: true },
  measures: { apart: true },
};
/** What a kind of check means (the same properties every check of its kind carries). */
export const checkMeaning = (k: CheckKey) => MEANING[k] ?? {};
/** A check with what its kind means, read when it is read: a check stored before its kind's meaning was said (a file
 * checked under an earlier release) means the same. */
export const meant = (c: Check): Check => ({ ...checkMeaning(c.key as CheckKey), ...c });

export function runChecks(st: Pick<State, "docs" | "orgs" | "shipments" | "papers">, s: Shipment): Check[] {
  const inv = docOf(st, s, "INV");
  const pl = docOf(st, s, "PL");
  // the batches shipped, as the packing list gives them, else as the invoice does: a food, medical or cosmetic line gives
  // its batch on either, and the certificates are matched to it (PAFN Resolution 6/2023 Art. 15; MOH Resolution
  // 340/2025 Art. 3)
  const batched = (pl?.lines ?? []).some((l) => !!l.batch?.trim()) ? { lines: pl?.lines ?? [], ...b("the packing list", "قائمة التعبئة", "упаковочный лист") }
    : { lines: inv?.lines ?? [], ...b("the invoice", "الفاتورة", "инвойс") };
  const tr = TRANSPORT.map((t) => docOf(st, s, t)).find(Boolean);
  const il = docOf(st, s, "IL");
  const checks: Check[] = [];

  // 1. weights and packages agree across invoice, packing list and transport document: each compared only between the
  // documents that state it (an invoice often states neither, and an empty field is not a zero; one shipped in parts
  // states the whole order's)
  {
    // (goods in bulk come in no packing list: the weight certificate weighs them, against the bill; manual run M10, 13
    // November: bulk cement's check waited on documents a bulk file never has, "1 waiting" beside "All in 8/8")
    const ds = ([inParts(st, s) ? undefined : wholeDocOf(st, s, "INV"), wholeDocOf(st, s, "PL"), s.bulk ? docOf(st, s, "WEIGHT") : undefined, tr].filter(Boolean) as Doc[]).filter((d) => kgOf(d) > 0 || pkOf(d) > 0);
    if (ds.length < 2) checks.push({ key: "weights", label: b("Weights and packages agree", "تطابق الأوزان والطرود", "Вес и места совпадают"), state: "pending", detail: s.bulk
      ? b("Needs the weight certificate and the transport document", "يلزم شهادة الوزن ومستند النقل", "Нужны сертификат веса и транспортный документ")
      : b("Needs at least two of invoice, packing list and transport document", "يلزم مستندان على الأقل من الفاتورة وقائمة التعبئة ومستند النقل", "Нужны хотя бы два из трех: инвойс, упаковочный лист и транспортный документ"), docs: [] });
    else {
      const ok = weightsAgree(ds);
      const parts = ds.map((d) => `${docOn(s, d.type, "short").en} ${[kgOf(d) ? `${fmt(kgOf(d))} kg` : "", d.packages ? `${d.packages} pkgs` : ""].filter(Boolean).join(" / ")}`).join(" · ");
      const partsAr = ds.map((d) => `${docOn(s, d.type, "short").ar} ${[kgOf(d) ? `${fmt(kgOf(d))} كغ` : "", d.packages ? `${d.packages} طرد` : ""].filter(Boolean).join(" / ")}`).join(" · ");
      let detail = b(parts, partsAr);
      if (!ok) detail = weightMismatch(s, ds);
      checks.push({ key: "weights", label: b("Weights and packages agree", "تطابق الأوزان والطرود", "Вес и места совпадают"), state: ok ? "pass" : "fail", detail, docs: ds.map((d) => d.id) });
    }
  }
  // 2. HS codes are lines of Kuwait's 12-digit tariff (the format alone until the tariff has loaded)
  {
    const label = b("HS codes are in Kuwait's tariff", "رموز النظام المنسق موجودة في التعرفة الكويتية", "Коды есть в ТН ВЭД ЕАЭС");
    if (!inv) checks.push({ key: "hs", label, state: "pending", detail: b("Waiting for the invoice", "بانتظار الفاتورة", "Ожидается инвойс"), docs: [] });
    else {
      const lines = inv.lines ?? [];
      const short = lines.filter((l) => !isTariffCode(l.hs));
      const unknown = tariffReady() ? lines.filter((l) => isTariffCode(l.hs) && !lineOf(l.hs)) : [];
      const banned = tariffReady() ? lines.filter((l) => (lineOf(l.hs)?.prohibited.length ?? 0) > 0) : [];
      // The classification is the importer's and its broker's: a supplier printing its own country's code, or a shorter
      // one, is flagged and nothing goes back for it, while the file declares its own line of Kuwait's tariff (the owner,
      // 8 November; run E on Test, 10 November: 9403.20.90.00.00 printed by a Chinese supplier sent its invoice back). Only
      // a file line that isn't one of Kuwait's holds the declaration, for the importer or its broker to correct.
      const fileBad = s.lines.filter((l) => !l.estimate && (!isTariffCode(l.hs) || (tariffReady() && !lineOf(l.hs))));
      const n = lines.length;
      const detail = fileBad.length
        ? renderBi(msg("engine.hs.fileBad", { codes: { list: fileBad.map((l) => (l.hs ? { code: l.hs } : { text: b("No code", "بلا رمز", "Без кода") })), join: "bare" }, one: { key: fileBad.length === 1 ? "yes" : "no" } }))
        : short.length
        ? renderBi(msg("engine.hs.short", { codes: { list: short.map((l) => ({ msg: msg("engine.hs.digits", { hs: { code: l.hs }, count: counted("digit", l.hs.length) }) })), join: "bare" } }))
        : unknown.length
          ? renderBi(msg("engine.hs.unknown", { codes: { list: unknown.map((l) => ({ code: l.hs })), join: "bare" }, one: { key: unknown.length === 1 ? "yes" : "no" } }))
          : banned.length
            ? (() => { const by = [...new Map(banned.flatMap((l) => barredBy(lineOf(l.hs)!)).map((x) => [x.en, x])).values()];
              return renderBi(msg("engine.hs.banned", { codes: { list: banned.map((l) => ({ code: l.hs })), join: "bare" }, by: { list: by.map((x) => ({ text: x })), join: "bare" } })); })()
            : tariffReady()
              ? renderBi(msg("check.tariffLines", { n: { n } }))
              : renderBi(msg("check.tariffDigits", { n: { n } }));
      checks.push({ key: "hs", label, state: fileBad.length || banned.length ? "fail" : short.length || unknown.length ? "warn" : "pass", detail,
        // (a file line to correct sends nothing back: the classification is the file's)
        docs: fileBad.length ? [] : [inv.id] });
    }
  }
  // 2b. what the law bars on these goods beyond the tariff's own marks: a vehicle's age, from the invoice's year of
  //     manufacture; a bar that turns on what Sila can't read from the file, as a condition every party sees
  checks.push(...lawBars(st, s, inv));
  // 3. invoice arithmetic: each invoice adds up on its own (a transport document covering several invoices: each of them),
  //    to the currency's smallest unit: a line's quantity times its price rounds to its amount, and the amounts make the
  //    total (the owner, 28 October)
  {
    const invs = partDocs(st, s, "INV");
    const label = b("Invoice adds up", "حسابات الفاتورة صحيحة", "Расчеты в инвойсе верны");
    if (!invs.length) checks.push({ key: "math", label, state: "pending", detail: b("Waiting for the invoice", "بانتظار الفاتورة", "Ожидается инвойс"), docs: [] });
    else {
      const many = invs.length > 1;
      const each = invs.map((d) => {
        const lines = d.lines ?? [];
        // (half the smallest unit: a cent in dollars, a fils in dinars, a yen; floating point's own error aside)
        const half = 0.5 * 10 ** -minorUnits(d.currency ?? s.currency) + 1e-9;
        const lineBad = lines.filter((l) => Math.abs(l.qty * l.unitPrice - l.value) > half);
        const sum = lines.reduce((a, l) => a + l.value, 0);
        const ok = !lineBad.length && Math.abs(sum - (d.total ?? 0)) <= half;
        // a line whose quantity times price isn't its amount is named first: the total can agree with the wrong amounts
        const said = ok ? renderBi(msg("engine.runChecks.1", { currency: { code: `${d.currency}` }, sum: { code: `${fmt(sum)}` } }))
          : lineBad.length ? b(lineBad.map((l) => `Line ${lines.indexOf(l) + 1}: ${fmt(l.qty)} × ${fmt(l.unitPrice)} is ${fmt(l.qty * l.unitPrice)}, the invoice says ${fmt(l.value)}`).join("; "),
            lineBad.map((l) => `البند ${lines.indexOf(l) + 1}: ${fmt(l.qty)} × ${fmt(l.unitPrice)} = ${fmt(l.qty * l.unitPrice)}، والفاتورة تذكر ${fmt(l.value)}`).join("؛ "))
          : renderBi(msg("engine.linesTotal", { sum: { code: fmt(sum) }, total: { code: fmt(d.total ?? 0) } }));
        return { d, ok, said: many ? renderBi(msg("engine.runChecks.2", { number: { code: `${d.number}` }, said: { text: said, noun: true } })) : said };
      });
      const bad = each.filter((x) => !x.ok);
      checks.push({ key: "math", label, state: bad.length ? "fail" : "pass",
        detail: bad.length ? b(bad.map((x) => x.said.en).join("; "), bad.map((x) => x.said.ar).join("؛ ")) : b(each.map((x) => x.said.en).join("; "), each.map((x) => x.said.ar).join("؛ ")),
        docs: (bad.length ? bad : each).map((x) => x.d.id) });
    }
  }
  // 3b. the transport document's references carry their own check digits: an air waybill's serial (IATA: its eighth
  //     digit is the first seven's remainder by seven) and each container's (ISO 6346); one that fails was mistyped or
  //     misprinted, and won't match the carrier's manifest
  if (tr) {
    const awb = tr.type === "AWB" ? (tr.number ?? "").replace(/\D/g, "") : "";
    const serial = awb.length === 11 ? awb.slice(3) : "";
    const badAwb = !!serial && Number(serial.slice(0, 7)) % 7 !== Number(serial[7]);
    const boxes = LADING_DOCS.includes(tr.type) ? containerList(s.refs.container).filter((c) => /^[A-Z]{4}\d{7}$/.test(c)) : [];
    const badBoxes = boxes.filter((c) => !containerOk(c));
    if (serial || boxes.length) {
      const name = docOn(s, tr.type, "short");
      const bad = [...(badAwb ? [fragment(msg("engine.runChecks.3", { number: { text: docRef(name, tr.number) }, slice: { code: `${Number(serial.slice(0, 7)) % 7}` } }))] : []),
        ...badBoxes.map((c) => renderBi(msg("engine.runChecks.4", { c: { code: `${c}` }, v: { text: name, noun: true }, c2: { code: `${containerDigit(c)}` } })))];
      checks.push({ key: "references", label: b("Transport references are well formed", "مراجع النقل سليمة", "Транспортные номера имеют правильный формат"), state: bad.length ? "warn" : "pass",
        // (one sentence: each note after the first starts in lower case, "…should be 2; container BCLU4012246…", manual
        // run M1 F23)
        detail: bad.length ? b(bad.map((x, i) => (i ? lowerFirst(x.en) : x.en)).join("; "), bad.map((x) => x.ar).join("؛ "))
          : b(listIn([serial ? `Air waybill ${tr.number}` : "", boxes.length ? `${fragment(msg("word.container", { n: { n: boxes.length } })).en} ${listIn(boxes, "en", { and: false })}` : ""].filter(Boolean), "en", { and: false }) + ": check digits hold",
            listIn([serial ? `وثيقة الشحن الجوي ${tr.number}` : "", boxes.length ? `الحاويات ${listIn(boxes, "ar", { and: false })}` : ""].filter(Boolean), "ar", { and: false }) + ": أرقام التحقق سليمة"),
        docs: [tr.id] });
    }
  }
  // 3c. where the transport document brings the goods in, against the file's port of entry: the port a bill discharges
  //     at, the airport a waybill arrives at, the border post a consignment note or a multimodal bill delivers at. The
  //     post decides the customs office that sees the file and clears the goods; a document naming another post is
  //     sent back to its sender, and a file that names the wrong one is the importer's to correct (Correct the details).
  //     A place that is none of the posts (a GCC port a multimodal bill's sea leg ends at) is no comparison
  //     (manual run 8, M122)
  if (tr) {
    const at = Object.keys(POSTS).find((k) => (!!tr.podCode && POSTS[k].locode === tr.podCode) || (!!tr.pod?.en && POSTS[k].name.en === tr.pod.en));
    if (at) {
      const doc = { text: docOn(s, tr.type, "short") }, there = { text: POSTS[at].name }, here = { text: POSTS[s.post]?.name ?? b(s.post, s.post) };
      checks.push({ key: "place", label: b("Transport document names the file's port of entry", "مستند النقل يذكر منفذ الدخول في الملف", "Транспортный документ указывает пункт ввоза досье"), state: at === s.post ? "pass" : "fail",
        detail: renderBi(at === s.post ? msg("check.place.same", { doc, here }) : msg("check.place.other", { doc, there, here })), docs: [tr.id] });
    }
  }
  // 4. Kuwaiti licence holder named as consignee; licence valid
  {
    // the licence in force on the day the goods arrive (through its last day), or today while the arrival isn't known:
    // the importer's to renew on its account, nothing on the file to send back
    const runsOut = !!il?.validUntil && kwDay(il.validUntil) < kwDay(s.eta ?? clock());
    const ran = !!il?.validUntil && kwDay(il.validUntil) < kwDay(clock());
    if (il && runsOut) checks.push({ key: "licence", label: b("Import licence in force on arrival", "رخصة الاستيراد سارية عند الوصول", "Лицензия на импорт действует на момент прибытия"), state: "fail",
      detail: renderBi(msg("engine.licenceRunsOut", { licence: { docType: "IL" }, number: { code: il.number }, ran: { key: ran ? "yes" : "no" }, date: { date: il.validUntil! },
        before: { key: s.eta && !ran ? "yes" : "no" }, importer: { org: s.importer } }), { st, s }), docs: [] });
    if (!tr || !il) checks.push({ key: "consignee", label: b("Licence holder is the consignee", "صاحب الرخصة هو المرسل إليه", "Владелец лицензии — грузополучатель"), state: "pending", detail: !il ? b("Needs the importer's import licence on its account", "يلزم رخصة استيراد المستورد في حسابه", "Нужна лицензия импортера на импорт в его учетной записи") : b("Waiting for the transport document", "بانتظار مستند النقل", "Ожидается транспортный документ"), docs: [] });
    else {
      // under a letter of credit (or a collection) the bill is made out to the order of the issuing (or collecting) bank, which endorses it to the importer
      const bank = creditBank(st, s);
      const toBank = !!bank && tr.consignee === bank;
      // a bill to the shipper's own order reaches the importer by endorsement, under any terms: through the banks under
      // a credit or a collection (their path ends with the importer), else endorsed to it and the original couriered
      // (an order bill endorsed to the buyer is a bill of title: Maritime Law, Art. 178)
      // only a bill of lading to order passes by endorsement: a sea waybill, an air waybill or a road consignment note
      // delivers to the consignee it names (UCP 600, Art. 21, 23, 24; Montreal Convention, Art. 13)
      const negotiable = orderBill(tr, s);
      const toShipper = negotiable && tr.consignee === s.exporter && (tr.ebl ? tr.ebl.form === "to_order" : s.bl?.toOrder !== false);
      const reached = !!tr.ebl && (tr.ebl.holder === s.importer || tr.ebl.steps.some((x) => x.to === s.importer));
      const viaBanks = toShipper && (s.payment === "lc" || s.payment === "cad");
      // (an eBL to order that reached the importer makes it the holder entitled to the goods, whoever it was made out to)
      const held = negotiable && tr.ebl?.form === "to_order" && reached;
      const named = (tr.consignee === s.importer || toBank || toShipper || held) && il.holder === s.importer;
      checks.push({ key: "consignee", label: b("Licence holder is the consignee", "صاحب الرخصة هو المرسل إليه", "Владелец лицензии — грузополучатель"), state: named ? "pass" : "fail",
        // (read by every party on the file, the importer among them: the fact, by the licence's number, naming no one)
        detail: !named ? renderBi(msg("engine.runChecks.5", { doc: { docType: "IL" }, type: { docType: tr.type, short: true }, number: { code: `${il.number}` } }), { st, s })
          : held && !toShipper && !toBank && tr.consignee !== s.importer ? renderBi(msg("engine.consignee.held", { importer: { org: s.importer }, number: { code: il.number } }), { st, s })
          // how title passes, never where the bill is now: that is the originals' row's to say, from the one answer for it
          // (bills.ts originalsAt); run 1 of the manual runs, 15 November, read "endorsed to" here before anyone had
          : toShipper ? renderBi(msg("engine.consignee.toShipper", { importer: { org: s.importer }, via: { key: viaBanks ? (s.payment === "cad" ? "paid" : "released") : !tr.ebl ? "courier" : "none" },
            number: { code: il.number } }), { st, s })
          : toBank && !negotiable ? renderBi(msg("engine.consignee.toBank", { bank: { org: bank! }, pay: { key: s.payment === "lc" ? "lc" : s.payment === "cad" ? "cad" : "other" }, importer: { org: s.importer },
            number: { code: il.number } }), { st, s })
          : toBank ? renderBi(msg(s.payment === "lc" ? "engine.consignee.creditBank" : "engine.consignee.collectingBank", { bank: { org: bank! }, importer: { org: s.importer }, number: { code: il.number } }), { st, s })
          : renderBi(msg("engine.consignee.named", { importer: { org: s.importer }, type: { docType: tr.type, short: true }, number: { code: il.number } }), { st, s }),
        // the licence is the importer's account's, not the file's
        docs: [tr.id] });
      // (one that runs out says so in its own check)
      if (runsOut) { const c = checks[checks.length - 1]; c.detail = b(c.detail.en.replace(`; licence ${il.number} valid`, ""), c.detail.ar.replace(`؛ الرخصة ${il.number} سارية`, "")); }
    }
  }
  // 5. no paper issued for one consignment is on another file
  checks.push(reuseCheck(st, s));
  // 5b. every certificate on the file in force when the goods arrive (through its last day), or today while the arrival
  //     isn't known: one that has run out is no certificate for these goods
  {
    const certs = s.checklist.filter((i) => i.doc && !isAsk(i) && entryKind(i.type) === "certificate").map((i) => st.docs[i.doc!]).filter((d): d is Doc => !!d?.validUntil);
    if (certs.length) {
      const by = kwDay(s.eta ?? clock());
      const out = certs.filter((d) => kwDay(d.validUntil!) < by);
      const ran = (d: Doc) => kwDay(d.validUntil!) < kwDay(clock());
      const said = { st, s };
      checks.push({ key: "validity", label: b("Certificates in force on arrival", "الشهادات سارية عند الوصول", "Сертификаты действуют на момент прибытия"), state: out.length ? "fail" : "pass",
        // each by name and date, as the one that runs out is: never a count, as the check is the file's and a viewer's
        // list names only the certificates released to it
        detail: out.length
          ? renderBi(msg("check.validity.pass", { certs: { list: out.map((d) => ({ msg: msg("check.validity.out", { doc: { doc: d.id, short: true, numbered: true }, ran: { key: ran(d) ? "yes" : "no" }, until: { date: d.validUntil } }) })), join: "semi" } }), said)
          : renderBi(msg("check.validity.pass", { certs: { list: certs.map((d) => ({ msg: msg("check.validity.one", { doc: { doc: d.id, short: true, numbered: true }, until: { date: d.validUntil } }) })), join: "semi" } }), said),
        docs: (out.length ? out : certs).map((d) => d.id) });
    }
  }
  // 5c. a health certificate is for these goods: the batches it names are the packing list's, and it was issued before
  //     they left (PAFN Resolution 6/2023, Art. 19, 54): one for other batches, or dated after the goods shipped, is no
  //     certificate for this consignment
  {
    const hc = docOf(st, s, "HEALTH");
    if (hc) {
      const named = hc.covers?.batches ?? [], packed = [...new Set(batched.lines.map((l) => l.batch?.trim()).filter(Boolean) as string[])];
      const other = packed.length ? named.filter((x) => !packed.includes(x.trim())) : [];
      const left = s.etd ?? tr?.date;
      const late = !!hc.date && !!left && kwDay(hc.date) > kwDay(left);
      // issued after the goods were made: the latest production it says it covers, or the packing list's (or invoice's)
      const made = hc.produced ?? batched.lines.map((l) => l.produced).filter((x): x is string => !!x).sort().pop();
      const early = !!hc.date && !!made && kwDay(hc.date) < kwDay(made);
      // and every food batch shipped is on it, once it names batches
      const goods = goodsLines(st, s);
      const foodBatches = [...new Set(batched.lines.filter((l, i) => { const hs = goods[i]?.hs || l.hs; return !!hs && isFoodBy(lineOf(hs)?.agencies ?? []); }).map((l) => l.batch?.trim()).filter((x): x is string => !!x))];
      const leftOut = named.length ? foodBatches.filter((x) => !named.some((n) => n.trim() === x)) : [];
      const name = docOn(s, "HEALTH", "short");
      const bad = [
        ...(other.length ? [b(`${docRef(name, hc.number).en} names ${batchWord(other.length).en} ${listIn(other, "en", { and: false })}, not on ${batched.en} (${listIn(packed, "en", { and: false })})`, `${docRef(name, hc.number).ar} تذكر ${batchWord(other.length).ar} ${listIn(other, "ar", { and: false })}، وليست في ${batched.ar} (${listIn(packed, "ar", { and: false })})`, `${ruOf(docRef(name, hc.number))} указывает ${ruOf(batchWord(other.length))} ${listIn(other, "ru", { and: false })}, которых нет в документе «${ruOf(batched)}» (${listIn(packed, "ru", { and: false })})`)] : []),
        ...(late ? [other.length ? fragment(msg("engine.runChecks.6", { date: { date: hc.date! }, left: { date: left! } }))
          : fragment(msg("engine.runChecks.7", { number: { text: docRef(name, hc.number) }, date: { date: hc.date! }, left: { date: left! } }))] : []),
      ];
      // (the certificate named once: what follows says "it")
      const it = () => (bad.length ? b("it", "") : docRef(name, hc.number));
      if (early) { const w = it(); bad.push(fragment(msg("engine.runChecks.14", { w: { text: w }, date: { date: hc.date! }, made: { date: made! }, w2: { key: w.ar ? "yes" : "no" } }))); }
      if (leftOut.length) { const w = it(); bad.push(b(`${w.en} doesn't name ${batchWord(leftOut.length).en} ${listIn(leftOut, "en", { and: false })} on ${batched.en}`, `${w.ar ? `${w.ar} ` : ""}لا تذكر ${batchWord(leftOut.length).ar} ${listIn(leftOut, "ar", { and: false })} المذكورة في ${batched.ar}`, `${ruOf(w)} не указывает ${ruOf(batchWord(leftOut.length))} ${listIn(leftOut, "ru", { and: false })} из документа «${ruOf(batched)}»`)); }
      if (packed.length && named.length || left || early) checks.push({ key: "certificate-goods", label: b("Health certificate is for these goods", "الشهادة الصحية لهذه البضاعة", "Санитарный сертификат выдан на эти товары"), state: bad.length ? "fail" : "pass",
        detail: bad.length ? fragment(msg("check.validity.pass", { certs: { list: bad.map((x) => ({ text: x })), join: "semi" } }))
          : fragment(msg("engine.health.pass", { number: { code: hc.number ?? "" }, has: { key: named.length ? "yes" : "no" }, batches: { list: named.map((x) => ({ code: x })), join: "bare" }, left: { key: left ? "yes" : "no" } })),
        docs: [hc.id] });
    }
  }
  // 5d. a certificate of analysis reports on one batch: every batch the packing list ships has one naming it, and none
  //     names a batch not shipped (MOH Resolution 340/2025 Art. 3(2): the batch's certificate; PAFN: the batch's analysis).
  //     One document may carry the certificates of several batches
  {
    // (each as last sent: a corrected one stands in place of the first, which stays on the record)
    const on = [...new Set([...s.docs, ...s.checklist.filter((i) => !isAsk(i)).map((i) => i.doc)])].filter((id): id is string => !!id);
    const coas = on.filter((id) => !on.some((o) => st.docs[o]?.supersedes === id)).map((id) => st.docs[id]).filter((d): d is Doc => !!d && d.type === "COA");
    const packed = [...new Set(batched.lines.map((l) => l.batch?.trim()).filter((x): x is string => !!x))];
    const named = new Set(coas.flatMap((d) => (d.covers?.batches ?? []).map((x) => x.trim()).filter(Boolean)));
    if (coas.length && packed.length && named.size) {
      const without = packed.filter((x) => !named.has(x)), other = [...named].filter((x) => !packed.includes(x));
      const list = (xs: string[], l: "en" | "ar") => xs.join(l === "en" ? ", " : "، ");
      const bad = [
        ...(without.length ? [b(`${batchWord(without.length).en} ${list(without, "en")} on ${batched.en} ${without.length > 1 ? "have" : "has"} no certificate of analysis`, `لا تذكر أي شهادة تحليل ${batchWord(without.length).ar} ${list(without, "ar")} الواردة في ${batched.ar}`, `${upperFirst(ruOf(batchWord(without.length)))} ${listIn(without, "ru", { and: false })} из документа «${ruOf(batched)}»: нет сертификата анализа`)] : []),
        ...(other.length ? [b(`the certificate of analysis names ${batchWord(other.length).en} ${list(other, "en")}, not on ${batched.en}`, `تذكر شهادة التحليل ${batchWord(other.length).ar} ${list(other, "ar")}، وليست في ${batched.ar}`, `сертификат анализа указывает ${ruOf(batchWord(other.length))} ${listIn(other, "ru", { and: false })}, которых нет в документе «${ruOf(batched)}»`)] : []),
      ];
      checks.push({ key: "analysis-batches", label: b("A certificate of analysis for each batch", "شهادة تحليل لكل تشغيلة", "Сертификат анализа на каждую партию"), state: bad.length ? "fail" : "pass",
        detail: bad.length ? renderBi(msg("check.validity.pass", { certs: { list: bad.map((x) => ({ text: x })), join: "semi" } })) : renderBi(msg("engine.batches", { batches: { list: packed.map((x) => ({ code: x })), join: "bare" } })),
        docs: coas.map((d) => d.id) });
    }
  }
  // 5f. paid in advance: the importer's transfer went in the proforma's currency, into the account it names. A
  //     different account is the mark of a payment diverted by a forged e-mail; a flag for the two parties, never a
  //     hold. How much is owed, and when, are the sale's terms: Sila holds no figure for them and checks none (the
  //     owner, 1 November). The seller's word that the money reached its account is what the file waits on
  {
    const pf = docOf(st, s, "PROFORMA");
    const transferOf = (it?: ChecklistItem) => (it?.doc ? st.docs[it.doc] : undefined);
    const deposit = transferOf(s.checklist.find((i) => i.type === "SETTLE" && !i.question && !!i.doc));
    const acct = (x?: string) => (x ?? "").replace(/[\s-]/g, "").toUpperCase();
    const check = (key: string, tf: Doc, label: Bi) => {
      if (!pf || (tf.total === undefined && !tf.payAccount)) return;
      const cur = (pf.currency ?? "").toUpperCase(), sent = (tf.currency ?? cur).toUpperCase();
      const bad: Bi[] = [];
      if (cur && sent && cur !== sent) bad.push(fragment(msg("engine.runChecks.8", { sent: { code: `${sent}` }, cur: { code: `${cur}` } })));
      if (acct(tf.payAccount) && acct(pf.payAccount) && acct(tf.payAccount) !== acct(pf.payAccount)) bad.push(fragment(msg("engine.runChecks.9", { payAccount: { code: `${tf.payAccount}` }, payAccount2: { code: `${pf.payAccount}` } })));
      checks.push({ key, label, state: bad.length ? "warn" : "pass",
        detail: bad.length ? renderBi(msg("check.validity.pass", { certs: { list: bad.map((x) => ({ text: x })), join: "semi" } }))
          : fragment(msg("engine.transfer.sent", { cur: { code: sent }, total: { code: fmt(tf.total ?? 0) }, account: { code: tf.payAccount ?? "" } })),
        docs: [tf.id, pf.id] });
    };
    if (s.payment === "advance" && deposit) check("transfer", deposit, b("Transfer went to the proforma's account", "التحويل ذهب إلى حساب الفاتورة المبدئية", "Перевод поступил на счет из проформы-инвойса"));
  }
  // (whether a payment goes to the seller's own account is the importer's and its bank's to check, never Sila's: the
  // owner, 6 November. The seller's verified accounts stay on its company and on its collection instruction)
  // 5e. the Ministry of Health releases on an invoice naming the products' maker (the finished product's manufacturer,
  //     the marketing authorisation holder or the batch release site), and each product's batch and manufacturing and
  //     expiry dates (MOH Resolution 340/2025 Art. 3(1))
  if (inv && s.checklist.some((i) => i.rule === "G-RELREQ")) {
    const maker = inv.producerName?.trim();
    const goods = goodsLines(st, s);
    const medical = (inv.lines ?? []).map((l, i) => ({ l, n: i + 1, hs: goods[i]?.hs || l.hs })).filter((x) => !!x.hs && (lineOf(x.hs)?.agencies ?? []).includes(29));
    const undated = medical.filter((x) => !x.l.batch?.trim() || !x.l.produced || !x.l.expires);
    const lines = listIn(undated.map((x) => x.n), "en", { and: false });
    const gaps = [
      ...(maker ? [] : [b("the maker", "الشركة المصنعة", "изготовитель")]),
      ...(undated.length ? [fragment(msg("engine.runChecks.10", { lines: { code: `${lines}` } }))] : []),
    ];
    checks.push({ key: "invoice-maker", label: b("Invoice names the maker, each batch and its dates", "الفاتورة تذكر الشركة المصنعة وكل تشغيلة وتواريخها", "Инвойс указывает изготовителя, каждую партию и ее даты"), state: gaps.length ? "warn" : "pass",
      detail: gaps.length
        ? renderBi(msg("engine.maker.gaps", { gaps: { list: gaps.map((g) => ({ text: g })) } }))
        : medical.length ? fragment(msg("engine.maker.batches", { maker: { code: maker ?? "" }, batches: { list: medical.map((x) => ({ code: x.l.batch ?? "" })), join: "bare" } })) : b(maker!, maker!),
      docs: [inv.id] });
  }
  // 5g. food in date when it arrives (PAFN Resolution 6/2023 Art. 17, 31): food that runs out before it lands can't be
  //     released, and the seller ships other goods; and the packing list gives every food item's expiry date (Art. 15),
  //     one without them going back to its sender
  {
    const goods = goodsLines(st, s);
    const foods = (pl?.lines ?? []).filter((l, i) => { const hs = goods[i]?.hs || l.hs; return !!hs && isFoodBy(lineOf(hs)?.agencies ?? []); });
    const food = foods.filter((l) => !!l.expires), undated = foods.filter((l) => !l.expires);
    if (pl && foods.length) {
      const by = kwDay(s.eta ?? clock());
      const gone = food.filter((l) => kwDay(l.expires!) <= by);
      const soonest = [...food].sort((a, c) => a.expires!.localeCompare(c.expires!))[0];
      const lapsed = gone.length ? b(gone.map((l) => `${l.desc.en} runs out on ${fmtDate(l.expires!, "en")}`).join("; ") + (s.eta ? `, by the time it arrives (${fmtDate(s.eta, "en")})` : ""), gone.map((l) => `${l.desc.ar} تنتهي صلاحيته في ${fmtDate(l.expires!, "ar")}`).join("؛ ") + (s.eta ? `، عند وصوله (${fmtDate(s.eta, "ar")})` : "")) : undefined;
      const art15 = citeText(cite("pafn-res-6-2023", "15"));
      const missing = undated.length ? b(`The packing list gives no expiry date for ${listIn(undated.map((l) => l.desc.en), "en")}: it gives every food item's (${art15.en})`,
        `لا تذكر قائمة التعبئة تاريخ انتهاء الصلاحية لـ${listIn(undated.map((l) => l.desc.ar), "ar", { and: false })}، وعليها أن تذكره لكل صنف غذائي (${art15.ar})`, `Упаковочный лист не указывает срок годности для: ${listIn(undated.map((l) => ruOf(l.desc)), "ru")}; он указывается для каждой позиции продовольствия (${ruOf(art15)})`) : undefined;
      const wrong = [lapsed, missing].filter((x): x is Bi => !!x);
      checks.push({ key: "shelf-life", label: b("Food in date when it arrives", "الأغذية صالحة عند وصولها", "Продовольствие в пределах срока годности на момент прибытия"), state: wrong.length ? "fail" : "pass",
        detail: wrong.length ? fragment(msg("check.validity.pass", { certs: { list: wrong.map((x) => ({ text: x })), join: "stop" } }))
          : renderBi(msg("engine.runChecks.11", { desc: { text: soonest.desc }, expires: { date: soonest.expires! } })),
        docs: [pl.id] });
    }
  }
  // 5h. KUCAS goods on an inspection report: from a body PAI approves, covering the consignment's models and quantity,
  //     on a technical evaluation still valid when the goods arrive (2 years from testing, 3 for a CB report) or a GCC
  //     conformity certificate, and inspected before the goods shipped (KUCAS guidelines §1–4). Without a report the
  //     goods take PAI's own inspection at the port: nothing to check here
  {
    const r = docOf(st, s, "KTIR");
    if (r) {
      const kucas = goodsLines(st, s).filter((l) => (lineOf(l.hs)?.agencies ?? []).some((a) => [5, 51, 52, 53].includes(a)) || lineOf(l.hs)?.decree !== undefined);
      const qty = kucas.reduce((n, l) => n + l.qty, 0), models = kucas.map((l) => l.model).filter((x): x is string => !!x);
      const notCovered = r.covers?.models?.length ? models.filter((m) => !r.covers!.models!.includes(m)) : [];
      const tested = r.ter?.tested, years = r.ter?.cb ? 3 : 2;
      const valid = !!tested && kwDays(s.eta ?? new Date(clock()).toISOString(), tested) <= years * 365;
      const bad: Bi[] = [
        ...(approvedBody(r.body) ? [] : !r.body?.trim() ? [b("it names no inspection body", "لا يذكر جهة الفحص", "в нем не указан инспекционный орган")]
          : [fragment(msg("engine.inspection.body", { body: { code: r.body }, bodies: { list: APPROVED_BODIES.map((x) => ({ code: x })), join: "bare" } }))]),
        ...(notCovered.length ? [fragment(msg("engine.inspection.models", { models: { list: notCovered.map((x) => ({ code: x })), join: "bare" } }))] : []),
        ...(r.covers?.qty !== undefined && r.covers.qty < qty ? [fragment(msg("engine.inspection.qty", { covered: { code: r.covers.qty.toLocaleString("en") }, qty: { code: qty.toLocaleString("en") } }))] : []),
        ...(r.gcc ? [] : !r.ter ? [b("it names no technical evaluation (test) report behind it", "لا يذكر تقرير التقييم الفني (الاختبار) الذي يستند إليه", "в нем не указан отчет о технической оценке (протокол испытаний), на котором он основан")]
          : !valid ? [fragment(msg("engine.runChecks.15", { number: { code: `${r.ter.number}` }, tested: { date: tested } }))] : []),
      ];
      const after = !!r.inspectedAt && !!s.etd && kwDay(r.inspectedAt) > kwDay(s.etd);
      const name = docOn(s, "KTIR", "short");
      checks.push({ key: "inspection-report", label: b("Inspection report for these goods, from an approved body", "تقرير فحص لهذه البضاعة من جهة معتمدة", "Отчет об инспекции на эти товары от одобренного органа"), state: bad.length ? "fail" : after ? "warn" : "pass",
        detail: bad.length ? renderBi(msg("engine.inspection.bad", { name: { docType: "KTIR", short: true }, number: { code: r.number ?? "" }, bad: { list: bad.map((x) => ({ text: x })), join: "semi" } }), { st, s })
          : after ? fragment(msg("engine.runChecks.12", { number: { text: docRef(name, r.number) }, inspectedAt: { date: r.inspectedAt! }, etd: { date: s.etd! } }))
          : b(`${r.number} · ${approvedBody(r.body)}${r.gcc ? ` · GCC conformity certificate ${r.gcc}` : r.ter ? ` · test report ${r.ter.number}` : ""}`, `${r.number} · ${approvedBody(r.body)}${r.gcc ? ` · شهادة مطابقة خليجية ${r.gcc}` : r.ter ? ` · تقرير الاختبار ${r.ter.number}` : ""}`, `${r.number} · ${approvedBody(r.body)}${r.gcc ? ` · сертификат соответствия ССАГПЗ ${r.gcc}` : r.ter ? ` · протокол испытаний ${r.ter.number}` : ""}`),
        docs: [r.id] });
    }
  }
  // 5i. low-voltage appliances on the Gulf List (2): a notified body's type-examination certificate for the models, in
  //     force when the goods arrive (GSO technical regulation for low-voltage equipment, Art. 20, Annex 4)
  {
    const list2 = goodsLines(st, s).filter((l) => GMARK_LIST2.some((p) => l.hs.replace(/\D/g, "").startsWith(p)));
    const g = docOf(st, s, "GTEC");
    if (list2.length && g) {
      const models = list2.map((l) => l.model).filter((x): x is string => !!x);
      const missing = g.covers?.models?.length ? models.filter((m) => !g.covers!.models!.includes(m)) : [];
      const lapsed = !!g.validUntil && kwDay(g.validUntil) < kwDay(s.eta ?? clock());
      const doc = { doc: g.id, short: true as const, numbered: true as const }, said = { st, s };
      checks.push({ key: "gmark", label: b("Type-examination certificate for the models, in force on arrival", "شهادة فحص النوع للطرازات، سارية عند الوصول", "Сертификат испытания типа на модели, действующий на момент прибытия"), state: lapsed || missing.length ? "fail" : "pass",
        detail: renderBi(lapsed ? msg("check.validity.out", { doc, ran: { key: kwDay(g.validUntil!) < kwDay(clock()) ? "yes" : "no" }, until: { date: g.validUntil } })
          : missing.length ? msg("check.models.missing", { doc, models: { list: missing.map((m) => ({ code: m })), join: "bare" } })
            : g.validUntil ? msg("check.validity.one", { doc, until: { date: g.validUntil } }) : msg("check.doc", { doc }), said),
        docs: [g.id] });
    }
  }
  // 5j. telecommunications equipment on a type approval for its models: the certificate covers every unit of the types it
  //     approves, for three years (CITRA Decision 153/2021, Arts. 4, 11; its validity is 5b's)
  {
    const radio = goodsLines(st, s).filter((l) => (lineOf(l.hs)?.agencies ?? []).includes(28));
    const t = docOf(st, s, "TYPE");
    if (radio.length && t?.covers?.models?.length) {
      const approved = t.covers.models;
      const missing = [...new Set(radio.map((l) => l.model).filter((m): m is string => !!m && !approved.includes(m)))];
      checks.push({ key: "type-approval", label: b("Type approval for the models", "اعتماد النوع للطرازات", "Одобрение типа на модели"), state: missing.length ? "fail" : "pass",
        detail: missing.length ? renderBi(msg("engine.typeApproval.missing", { name: { docType: "TYPE", short: true }, number: { code: t.number ?? "" }, models: { list: missing.map((x) => ({ code: x })), join: "bare" } }), { st, s })
          : fragment(msg("engine.typeApproval.covers", { number: { code: t.number ?? "" }, models: { list: approved.map((x) => ({ code: x })), join: "bare" } })),
        docs: [t.id] });
    }
  }
  // 5k. live animals enter only through a post equipped for veterinary control (Решение КТС № 317, the Regulation on
  //     veterinary control): the file's post, the importer's to change, not a document's. Shown, not held: routing the
  //     goods is customs' (the owner, 28 October)
  {
    const live = goodsLines(st, s).filter((l) => (lineOf(l.hs)?.agencies ?? []).includes(1) && onList(LIVE_ANIMALS, l.hs));
    if (live.length && !VET_POSTS.includes(s.post)) {
      const post = POSTS[s.post]?.name ?? b(s.post, s.post);
      checks.push({ key: "entry", label: b("Live animals enter at a post with a veterinary quarantine", "الحيوانات الحية تدخل من منفذ فيه محجر بيطري", "Живые животные ввозятся через пост с ветеринарным карантином"), state: "fail",
        detail: renderBi(msg("engine.entry.noQuarantine", { post: { text: post }, posts: { list: VET_POSTS.map((p) => ({ text: POSTS[p].name })) } })), docs: [] });
    }
  }
  // 6. the documents say what the file declares: each line's code on the invoice, the packing list and the certificate
  //    of origin, and its quantity on the invoice (the others state packages and weights; no quantity where the importer
  //    gave estimates when opening the file)
  {
    const label = b("Documents match what the file declares", "المستندات تطابق ما يصرّح به الملف", "Документы соответствуют заявленному в досье");
    const coo = docOf(st, s, "COO");
    // (an invoice shipped in parts lists the whole order: the file declares the part its packing list lists, at the
    // invoice's prices, and the reuse check holds the parts to the invoice)
    // (and invoices in several parts compared once all of them are in)
    const ds = ([inParts(st, s) ? undefined : wholeDocOf(st, s, "INV"), wholeDocOf(st, s, "PL"), wholeDocOf(st, s, "COO")].filter(Boolean) as Doc[]).filter((d) => d.lines?.length);
    if (!inv || !s.lines.length) checks.push({ key: "declared", label, state: "pending", detail: b("Waiting for the invoice", "بانتظار الفاتورة", "Ожидается инвойс"), docs: [] });
    else if (!shippedInvoice(st, s)) checks.push({ key: "declared", label, state: "pending", detail: b("Waiting for the packing list: it lists the part of the invoice this shipment carries", "بانتظار قائمة التعبئة: تذكر جزء الفاتورة الذي تحمله هذه الشحنة", "Ожидается упаковочный лист: в нем указана часть инвойса, которую везет эта поставка"), docs: [] });
    else {
      const six = (hs: string) => hs.replace(/\D/g, "").slice(0, 6);
      // (a code that differs is the importer's and its broker's to weigh, never the supplier's to correct: the
      // classification is theirs, so it is flagged and nothing is sent back for it, the owner, 8 November)
      const diffs: { text: Bi; doc: string; also?: string[]; code?: true }[] = [];
      for (const d of ds) {
        const on = b(`the ${lowerFirst(docOn(s, d.type).en)}`, docOn(s, d.type).ar);
        // (several invoices or packing lists read as one: a line's difference is the part's that lists it, a
        // count that differs every part's)
        const parts = PARTED.includes(d.type) ? partDocs(st, s, d.type) : [d];
        const from = (i: number) => { let n = i; for (const p of parts) { const k = p.lines?.length ?? 0; if (n < k) return p.id; n -= k; } return d.id; };
        // a GCC or Arab certificate covers only the lines of its own origin: matched by goods, the others aren't its
        // (the origin check says which goods no certificate covers)
        const own = d.id === coo?.id && (d.form === "gcc" || d.form === "arab") ? cooLines(d, s.lines) : undefined;
        const mine = own ? s.lines.filter((l, i) => own[i] || originGroup(l.origin) === d.form).length : s.lines.length;
        if (own && own.filter(Boolean).length < d.lines!.length) diffs.push({ doc: d.id, text: b(`${on.en.charAt(0).toUpperCase()}${on.en.slice(1)} lists goods the file doesn't declare`, `في ${on.ar} بضائع لا يصرّح بها الملف`, `${upperFirst(ruOf(on))} указывает товары, не заявленные в досье`) });
        else if (d.lines!.length !== mine) diffs.push({ doc: d.id, also: parts.map((p) => p.id), text: b(`The file declares ${countOf("tariffLine", mine).en}${own ? ` of ${d.form === "gcc" ? "GCC" : "Arab"} origin` : ""}; ${on.en} has ${d.lines!.length}`, `بنود الملف${own ? (d.form === "gcc" ? " من منشأ خليجي" : " من منشأ عربي") : ""} ${mine}، وبنود ${on.ar} ${d.lines!.length}`, `В досье заявлено ${ruOf(countOf("tariffLine", mine))}${own ? (d.form === "gcc" ? " происхождения из ССАГПЗ" : " арабского происхождения") : ""}; в документе «${ruOf(on)}» — ${d.lines!.length}`) });
        s.lines.forEach((l, i) => {
          const x = own ? own[i] : d.lines![i];
          if (!x) return;
          const g = b(noStop(l.desc.en), noStop(l.desc.ar));
          // (a packing list that gives no code for a line has nothing to compare)
          if (x.hs && six(x.hs) !== six(l.hs)) diffs.push({ code: true, doc: own ? d.id : from(i), text: fragment(msg("engine.runChecks.13", { g: { text: g }, hs: { code: `${six(l.hs)}` }, hs2: { code: `${six(x.hs)}` }, on: { text: on } })) });
          if (!l.estimate && d.id === inv.id && x.qty !== l.qty) diffs.push({ doc: from(i), text: b(`${g.en}: ${fmt(l.qty)} ${l.unit} on the file, ${fmt(x.qty)} on ${on.en}`, `${g.ar}: ${fmt(l.qty)} ${unitIn(l.unit, "ar")} في الملف و${fmt(x.qty)} في ${on.ar}`, `${ruOf(g)}: ${fmt(l.qty)} ${l.unit} в досье, ${fmt(x.qty)} в документе «${ruOf(on)}»`) });
        });
      }
      // what goes back is only what its sender puts right (a quantity, a line); the codes that differ are said too
      const errs = diffs.filter((x) => !x.code), ordered = [...errs, ...diffs.filter((x) => x.code)];
      const said = (xs: typeof diffs) => { const shown = xs.slice(0, 2), more = xs.length - shown.length; return fragment(msg("said.itemsMore", { items: { list: shown.map((x) => ({ text: x.text })), join: "semi" }, more: { code: more ? `${more}` : "" } })); };
      const sent = [...new Set(errs.flatMap((x) => [x.doc, ...(x.also ?? [])]))];
      checks.push({ key: "declared", label, state: errs.length ? "fail" : diffs.length ? "warn" : "pass",
        detail: diffs.length ? said(ordered)
          : b(`Codes and quantities agree on ${joinBi(ds.map((d) => b(`the ${lowerFirst(docOn(s, d.type).en)}`, docOn(s, d.type).ar))).en}`, `الرموز والكميات متطابقة في ${ds.map((d) => docOn(s, d.type).ar).join("، و")}`, `Коды и количества совпадают в документах: ${listIn(ds.map((d) => ruOf(docOn(s, d.type))), "ru")}`),
        docs: errs.length ? sent : diffs.length ? [...new Set(diffs.flatMap((x) => [x.doc, ...(x.also ?? [])]))] : ds.map((d) => d.id),
        // (each document sent back is told its own errors, not the codes)
        ...(errs.length && errs.length < diffs.length ? { why: Object.fromEntries(sent.map((id) => [id, said(errs.filter((x) => x.doc === id || x.also?.includes(id)))])) } : {}) });
    }
  }
  // 7. origin: the file, the invoice and the certificate of origin name the same country for each line; a duty-free
  //    origin is backed by its certificate and producer; no goods of a boycotted origin
  checks.push(originCheck(st, s, inv));
  { const c = addedCheck(st, s, inv, tr); if (c) checks.push(c); }
  // 8. the exporting country's export declaration, when the file has one, states the goods and value the invoice does
  {
    const c = exportCheck(st, s, inv);
    if (c) checks.push(c);
  }
  // 8b. the invoice is on the deal's delivery terms (rule and named place)
  checks.push(termsOfAll(s, partDocs(st, s, "INV")));
  // 8c. the invoice against the seller's proforma: the same goods at the same unit prices, in the same currency. A
  //     difference is a flag for the importer, its seller and its broker, never a hold: prices change by agreement, and
  //     the importer confirms one it agreed (the owner, 7 November: W5, an invoice at USD 0.58 a cup for the
  //     proforma's 0.85 passed every check, and the declaration would have carried it)
  //     (the proforma is the first supplier's: another supplier's invoice, under its own deal with the importer, has none
  //     to agree with; audit C2)
  {
    const others = new Set(s.suppliers ?? []);
    const c = proformaCheck(st, s, partDocs(st, s, "INV").filter((d) => !s.checklist.some((i) => i.doc === d.id && others.has(i.owner))));
    if (c) checks.push(c);
  }
  // 9. under a letter of credit, each document against the credit's terms as it arrives: the invoice within the credit's
  //    amount, in its currency, stating its number; the goods shipped by its latest shipment date (UCP 600 Art. 18, 20)
  {
    const c = creditCheck(st, s, inv, tr);
    if (c) checks.push(c);
  }
  // 10. issuers verified, documents signed and unaltered
  {
    const ds = s.checklist.filter((i) => i.doc && !isAsk(i)).map((i) => st.docs[i.doc!]).filter(Boolean);
    // a sender this file needs verified: the importer's side, a company its eBL passes through (kybNeed). Any other
    // sender signs its documents in Sila and isn't asked to verify: a duty-free origin rests on the certificate of origin,
    // which the chamber that issued it vouches for, not on the producer's papers.
    const chain = s.billKind === "ebl" ? [s.exporter, s.line, s.bl?.issuer, s.agent, ...(s.payment === "lc" || s.payment === "cad" ? [s.bank, s.sellerBank, s.bankHold?.bank] : [])] : [];
    const needsVerified = (o: string) => o === s.importer || o === s.broker || chain.includes(o);
    const unverified = ds.filter((d) => !d.addedFor && st.orgs[d.submittedBy]?.verified !== "verified" && needsVerified(d.submittedBy));
    // (a sender whose application Sila's reviewer sent back is still being verified, to everyone but itself: view.ts
    // withoutRefusals; its documents wait on it like any other's)
    // each sender Sila hasn't verified yet, with how many of the documents are its own
    const senders = [...new Set(unverified.map((d) => d.submittedBy))];
    const said = { st, s };
    const pending = renderBi(msg("check.issuers.pending", { senders: { list: senders.map((o) => ({ msg: msg("check.issuers.sender", { org: { org: o }, n: { n: unverified.filter((d) => d.submittedBy === o).length } }) })), join: "bare" } }), said);
    // added for a party that didn't send it in Sila: received outside Sila, signed by whoever added it, not by its issuer
    const added = ds.filter((d) => d.addedFor);
    const byWhom = [...new Set(added.map((d) => `${d.submittedBy}>${d.addedFor}`))].map((k) => { const [by, of] = k.split(">"); return { msg: msg("check.issuers.addedBy", { by: { org: by }, of: { org: of } }) }; });
    const outside = renderBi(msg("check.issuers.outside", { docs: { list: added.map((d) => ({ docType: d.type, short: true as const })), join: "bare" }, who: { list: byWhom, join: "semi" } }), said);
    const notes = [...(unverified.length ? [pending] : []), ...(added.length ? [outside] : [])];
    checks.push({ key: "issuer", label: b("Documents signed by their senders", "المستندات موقّعة من مرسليها", "Документы подписаны их отправителями"), state: !ds.length ? "pending" : notes.length ? "warn" : "pass",
      detail: !ds.length ? b("No documents yet", "لا مستندات بعد", "Документов пока нет")
        : notes.length ? b(notes.map((x) => x.en).join(". "), notes.map((x) => x.ar).join(". "))
          // (no count: the check is the file's, each viewer's list names only the documents released to it)
          : renderBi(msg("check.issuers.pass")), docs: ds.map((d) => d.id) });
  }
  return checks;
}

/** The documents against the letter of credit's terms, once the credit is in: only what its fields state is compared. */
const GENERIC_PLACE = /\b(port|seaport|airport|international|intl|terminal|city|border|container|the|of)\b/g;
const placeWords = (x: string) => x.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^\p{L}\p{N}\s]/gu, " ")
  .replace(GENERIC_PLACE, " ").split(/\s+/).filter((w) => w.length > 1);
const countryNamed = (x: string) => {
  const t = x.trim().toLowerCase();
  return Object.entries(COUNTRY).find(([k, v]) => k.toLowerCase() === t || v.en.toLowerCase() === t || v.ar === x.trim())?.[0];
};
const isCountry = (x: string) => !!countryNamed(x);
/**
 * The rules that name a place of destination, which can be the buyer's own door (Incoterms 2020: CPT, CIP, DAP, DPU,
 * DDP), against CFR and CIF, which name a port. Under them, a place Sila filled when the file opened (catalog.ts
 * openingPlace) is no place the importer named: the invoice's own place is the deal's ("DDP Hawally,
 * Block 4"), unless it lies in another country (a delivery abroad, which leaves the carriage to Kuwait to the buyer).
 */
const DESTINATION_PLACE = /^(CPT|CIP|DAP|DPU|DDP)$/;
function invoiceNamesPlace(s: Pick<Shipment, "incoterm" | "post" | "termsFrom">, invoicePlace: string): boolean {
  const f = incotermOf(s.incoterm);
  if (!f.place || s.termsFrom === "invoice") return true;
  // (a file opened before 9 November holds the post's name, unmarked)
  if (!DESTINATION_PLACE.test(f.rule) || (s.termsFrom !== "opening" && f.place !== POSTS[s.post]?.name.en)) return false;
  return !invoicePlace.split(",").some((x) => { const c = countryNamed(x); return !!c && c !== HOME.country; });
}
/**
 * Two ways of naming the same place: "Jebel Ali" and "Jebel Ali Port", "Shuwaikh" and "Shuwaikh Port". A country
 * stands for any place in it ("FCA Germany" for "FCA Hamburg").
 */
export function samePlace(a: string, b: string) {
  if (isCountry(a) || isCountry(b)) return true;
  const x = placeWords(a), y = placeWords(b);
  return !x.length || !y.length || x.some((w) => y.includes(w));
}

/**
 * The invoice against the seller's proforma: each line's unit price against one proforma line, matched by its tariff code
 * (the line in the same place first, then the first left with the code or its six digits; or, no code matching, by its
 * place when both list as many lines), in the same currency and unit; where no line can be matched, the totals. A lower
 * quantity alone is a part shipment, not a difference. None where there is no proforma with prices.
 */
export function proformaCheck(st: Pick<State, "docs"> & Partial<Pick<State, "papers">>, s: Shipment, invs: Doc[]): Check | undefined {
  const pf = docOf(st, s, "PROFORMA");
  if (!pf || !invs.length || (!pf.lines?.some((l) => l.unitPrice > 0) && !pf.total)) return undefined;
  const label = b("Invoice agrees with the proforma", "الفاتورة تطابق الفاتورة المبدئية", "Инвойс соответствует проформе-инвойсу");
  // (both prices written alike, each with its currency: "USD 1.25 on the invoice, USD 1.10 on the proforma")
  const price = (n: number, c: string) => fmtPrice(n, c, "en"), money = (n: number, c: string) => fmtAmount(n, c, "en");
  const cur = (pf.currency ?? "").trim().toUpperCase();
  // (each difference as words, and as the fact the importer's agreement to it binds to: the prices, never the invoice's
  // version, so a corrected invoice at the same prices keeps it; manual run E1 again)
  const said: Bi[] = [], keys: string[] = [];
  for (const inv of invs) {
    const ic = (inv.currency ?? cur).trim().toUpperCase();
    if (cur && ic && cur !== ic) { said.push(fragment(msg("engine.proformaCheck.1", { ic: { code: `${ic}` }, cur: { code: `${cur}` } }))); keys.push(`currency ${ic} ${cur}`); continue; }
    const pl = (pf.lines ?? []).filter((l) => l.unitPrice > 0), il = (inv.lines ?? []).filter((l) => l.unitPrice > 0);
    // each proforma line answers one invoice line: the one in the same place with the same code, else the first left with
    // the same code, then with the same six digits (two models under one code keep their own prices)
    const used = new Set<Line>(), free = (x: Line) => !used.has(x);
    const same = (x: Line, l: Line, n?: number) => !!x.hs && !!l.hs && (n ? x.hs.slice(0, n) === l.hs.slice(0, n) : x.hs === l.hs);
    const byCode = (l: Line, i: number) => (pl[i] && free(pl[i]) && same(pl[i], l) ? pl[i] : undefined) ?? pl.find((x) => free(x) && same(x, l)) ?? pl.find((x) => free(x) && same(x, l, 6));
    let matched = 0;
    il.forEach((l, i) => {
      const p = byCode(l, i) ?? (pl.length === il.length && free(pl[i]) ? pl[i] : undefined);
      if (!p || (p.unit && l.unit && p.unit.toLowerCase() !== l.unit.toLowerCase())) return;
      used.add(p); matched++;
      if (Math.abs(p.unitPrice - l.unitPrice) > 0.00005) {
        const n = il.length > 1 ? `line ${i + 1}: ` : "", na = il.length > 1 ? `البند ${i + 1}: ` : "";
        said.push(b(`${n}unit price ${ic} ${price(l.unitPrice, ic)} on the invoice, ${ic} ${price(p.unitPrice, ic)} on the proforma`,
          `${na}سعر الوحدة ${ic} ${price(l.unitPrice, ic)} في الفاتورة، و${ic} ${price(p.unitPrice, ic)} في الفاتورة المبدئية`, `${n}цена за единицу ${ic} ${price(l.unitPrice, ic)} в инвойсе, ${ic} ${price(p.unitPrice, ic)} в проформе-инвойсе`));
        keys.push(`price ${l.hs ?? ""} ${ic} ${l.unitPrice} ${p.unitPrice}`);
      }
    });
    // (nothing to match line by line: the totals, the one figure both give)
    if (!matched && pf.total && inv.total && Math.abs(pf.total - inv.total) > Math.max(0.01, pf.total * 0.0001)) {
      said.push(fragment(msg("engine.proformaCheck.2", { ic: { code: `${ic}` }, ic2: { code: `${money(inv.total, ic)}` }, ic3: { code: `${cur || ic}` }, ic4: { code: `${money(pf.total, cur || ic)}` } })));
      keys.push(`total ${ic} ${inv.total} ${pf.total}`);
    }
  }
  const ids = invs.map((d) => d.id);
  // (an agreement recorded before 17 November names the invoices it was given on)
  const pa = s.priceAgreed;
  const agreed = pa && (pa.prices ? keys.every((k) => pa.prices!.includes(k)) : ids.every((id) => pa.invoices.includes(id))) ? pa : undefined;
  if (said.length && !agreed) return { key: "proforma", label, state: "warn", docs: ids, about: keys,
    detail: renderBi(msg("check.validity.pass", { certs: { list: said.map((x) => ({ text: x })), join: "semi" } })) };
  if (said.length) return { key: "proforma", label, state: "pass", docs: ids,
    detail: renderBi(msg("engine.proforma.agreed", { items: { list: said.map((x) => ({ text: x })), join: "semi" }, at: { date: agreed!.at } })) };
  return { key: "proforma", label, state: "pass", docs: ids, detail: renderBi(msg("engine.proforma.same", { number: { code: pf.number ?? "" } })) };
}

/**
 * The supplier's invoice is on the deal's delivery terms: the same Incoterms rule, and the same named place where the
 * importer named one (which decides who pays the transport and the insurance, and so the value customs charges duty on).
 */
/** The delivery terms on every invoice of the file: the first that differs is the check's; each is the same deal. */
function termsOfAll(s: Shipment, invs: Doc[]): Check {
  if (invs.length < 2) return termsCheck(s, invs[0]);
  const each = invs.map((d) => ({ d, c: termsCheck(s, d) }));
  const worst = each.find((x) => x.c.state === "fail") ?? each.find((x) => x.c.state === "warn");
  if (!worst) return { ...each[0].c, docs: invs.map((d) => d.id), detail: fragment(msg("engine.termsOfAll.1", { incoterm: { code: `${s.incoterm}` }, length: { code: `${invs.length}` } })) };
  // (the invoice that differs is named in the sentence's own subject, "Invoice JSF-INV-26-0814 doesn't state its delivery
  // terms": prefixed, it read "Invoice …: the invoice doesn't state…", the invoice named twice; audit of 15 November)
  const en = worst.c.detail.en, ar = worst.c.detail.ar;
  if (/^The invoice /.test(en) && ar.includes("الفاتورة")) return { ...worst.c, detail: b(`Invoice ${worst.d.number} ${en.replace(/^The invoice /, "")}`, ar.replace("الفاتورة", `الفاتورة ${worst.d.number}`)) };
  return { ...worst.c, detail: b(`Invoice ${worst.d.number}: ${lowerFirst(en)}`, `الفاتورة ${worst.d.number}: ${ar}`) };
}

function termsCheck(s: Shipment, inv?: Doc): Check {
  const label = b("Invoice on the deal's terms", "الفاتورة على شروط الصفقة", "Инвойс на условиях сделки");
  if (!inv) return { key: "terms", label, state: "pending", detail: b("Waiting for the invoice", "بانتظار الفاتورة", "Ожидается инвойс"), docs: [] };
  const f = incotermOf(s.incoterm), i = incotermOf(inv.incoterm);
  if (!i.rule) return { key: "terms", label, state: "warn", docs: [inv.id],
    detail: renderBi(msg("engine.termsCheck.1", { incoterm: { code: `${s.incoterm}` } })) };
  if (f.rule && i.rule !== f.rule) return { key: "terms", label, state: "fail", docs: [inv.id],
    detail: renderBi(msg("engine.incoterm.opened", { said: { code: inv.incoterm?.trim() ?? "" }, file: { code: s.incoterm } })) };
  if (f.place && i.place && !invoiceNamesPlace(s, i.place) && !samePlace(f.place, i.place)) return { key: "terms", label, state: "fail", docs: [inv.id],
    detail: renderBi(msg("engine.incoterm.names", { said: { code: inv.incoterm?.trim() ?? "" }, file: { code: s.incoterm } })) };
  return { key: "terms", label, state: "pass", docs: [inv.id], detail: fragment(msg("engine.termsCheck.2", { incoterm: { code: `${s.incoterm}` } })) };
}

/**
 * The papers issued for one consignment, each with a number of its own: the seller's invoice, packing list and weight
 * certificate, the document of carriage, the delivery order, the certificate of origin, the official health, veterinary
 * and phytosanitary certificates (written for one consignment, its lots and quantity: Codex CAC/GL 38, WOAH, ISPM 12),
 * the food release, the fumigation and inspection certificates, the insurance certificate and the export declaration.
 * The same number on another file is the same paper used twice. Papers that may cover more than one shipment are not
 * among them: licences and company papers, an open policy, a product's or an establishment's certificate (a halal
 * certificate, a conformity certificate or a permit can be either), the contract, the pro-forma, a credit (which may
 * allow partial shipments).
 */
export const ONCE: DocType[] = ["INV", "PL", "WEIGHT", ...CARRIAGE_TYPES, "DO", "COO", "HEALTH", "VET", "PHYTO", "FOOD", "FUMIGATION", "INSPECTION", "INSCERT", "EXPORTDECL"];
const sameKind = (x: DocType, y: DocType) => x === y || (CARRIAGE_TYPES.includes(x) && CARRIAGE_TYPES.includes(y));
const refOf = (x?: string) => (x ?? "").replace(/[\s\-/.]/g, "").toUpperCase();
/**
 * Each paper on the file issued for one consignment that an earlier live file already carries: the same kind and number,
 * from the same supplier, or from the same issuer where both name it (a chamber's certificate, a carrier's bill). Another
 * supplier's invoice that happens to carry the same number is no duplicate; nor is an invoice both files ship in partial
 * shipments (lotsOver holds the parts to it).
 */
export function reusedOn(st: Pick<State, "docs" | "shipments">, s: Shipment): { item: ChecklistItem; doc: Doc; other: Shipment }[] {
  const out: { item: ChecklistItem; doc: Doc; other: Shipment }[] = [];
  for (const item of s.checklist) {
    const doc = item.doc ? st.docs[item.doc] : undefined;
    if (!doc || isAsk(item) || !ONCE.includes(item.type) || !refOf(doc.number)) continue;
    const body = refOf(doc.issuingBody?.en);
    const other = st.shipments.find((o) => o.id !== s.id && !o.cancelled && o.createdAt < s.createdAt && o.checklist.some((i) => {
      const d = i.doc ? st.docs[i.doc] : undefined;
      if (!d || isAsk(i) || !sameKind(i.type, item.type) || refOf(d.number) !== refOf(doc.number)) return false;
      if (item.type === "INV" && doc.partial && d.partial) return false;
      return o.exporter === s.exporter || (!!body && refOf(d.issuingBody?.en) === body);
    }));
    if (other) out.push({ item, doc, other });
  }
  return out;
}
/** The parts of an invoice shipped in partial shipments that earlier live files of the same supplier's carry. */
const earlierParts = (st: Pick<State, "docs" | "shipments">, s: Shipment, inv: Doc) => st.shipments
  .filter((o) => o.id !== s.id && !o.cancelled && o.createdAt < s.createdAt && o.exporter === s.exporter)
  .flatMap((o) => invoicePairs(st, o).filter((p) => p.inv.partial && refOf(p.inv.number) === refOf(inv.number)).map((p) => ({ o, lot: lotOf(p.inv, p.pl) ?? [] })));
/**
 * An invoice shipped in partial shipments, against the parts earlier live files of the same supplier's carry: each of its
 * lines whose parts, this file's with theirs, come to more than the invoice lists.
 */
export function lotsOver(st: Pick<State, "docs" | "shipments">, s: Shipment): { inv: Doc; pl?: Doc; line: Line; shipped: number; earlier: Shipment[] }[] {
  const out: { inv: Doc; pl?: Doc; line: Line; shipped: number; earlier: Shipment[] }[] = [];
  for (const { inv, pl } of invoicePairs(st, s)) {
    const mine = inv.partial && refOf(inv.number) ? lotOf(inv, pl) : undefined;
    if (!mine) continue;
    const before = earlierParts(st, s, inv);
    const qty = (lot: { of: number; line: Line }[], j: number) => lot.filter((x) => x.of === j).reduce((n, x) => n + x.line.qty, 0);
    (inv.lines ?? []).forEach((line, j) => {
      const shipped = qty(mine, j) + before.reduce((n, x) => n + qty(x.lot, j), 0);
      if (shipped > line.qty + 1e-9) out.push({ inv, pl, line, shipped, earlier: [...new Set(before.map((x) => x.o))] });
    });
  }
  return out;
}
/** A paper by the name its row has ("Sea waybill" for a waybill on the bill of lading's row), and its number. */
const paperNamed = (item: ChecklistItem, doc: Doc, first: boolean): Bi => {
  const n = item.type === "INV" ? DOC.INV.short : item.label ?? DOC[item.type].name;
  return docRef(first ? n : b(lowerFirst(n.en), n.ar), doc.number);
};
const listOf = (xs: Bi[]): Bi => ({
  en: listIn(xs.map((x) => x.en), "en"),
  ar: listIn(xs.map((x) => x.ar), "ar", { serial: true }),
});
/** Where else a paper is: the file by its number when it is the same importer's; another importer's file is not named. */
const onOther = (s: Shipment, other: Shipment, what: Bi, many: boolean): Bi => other.importer === s.importer
  ? fragment(msg("engine.onOther.1", { many: { key: many ? "yes" : "no" }, what: { text: what }, id: { code: `${other.id}` } }))
  : fragment(msg("engine.onOther.2", { many: { key: many ? "yes" : "no" }, what: { text: what } }));

function reuseCheck(st: Pick<State, "docs" | "shipments">, s: Shipment): Check {
  const label = b("Documents not used on another file", "المستندات غير مستخدمة في ملف آخر", "Документы не использованы в другом досье");
  const mine = s.checklist.filter((i) => i.doc && !isAsk(i) && ONCE.includes(i.type) && refOf(st.docs[i.doc]?.number)).map((i) => st.docs[i.doc!]!);
  if (!mine.length) return { key: "duplicate", label, state: "pending", detail: b("Waiting for the invoice", "بانتظار الفاتورة", "Ожидается инвойс"), docs: [] };
  const found = reusedOn(st, s), over = lotsOver(st, s);
  // an invoice this file ships part of: what its parts come to so far
  const parted = invoicePairs(st, s).map((p) => p.inv).filter((d) => d.partial && refOf(d.number));
  if (!found.length && !over.length) {
    const lots = parted.map((d) => { const k = new Set(earlierParts(st, s, d).map((x) => x.o.id)).size; return k
      ? b(`Invoice ${d.number} ships in partial shipments: this one and the ${k === 1 ? "one" : k} before it stay within its quantities`, `الفاتورة ${d.number} مشحونة على شحنات جزئية: لا تتجاوز هذه الشحنة والشحنات السابقة (${k}) كمياتها`, `Инвойс ${d.number} отгружается частичными поставками: эта и ${k === 1 ? "предыдущая" : `${k} предыдущих`} не выходят за его количества`)
      : renderBi(msg("engine.reuseCheck.1", { number: { code: `${d.number}` } })); });
    const rest = mine.filter((d) => !parted.includes(d));
    const alone = !rest.length ? [] : [rest.length === 1 ? fragment(msg("engine.reuseCheck.2", { number: { code: `${rest[0].number}` } }))
      : renderBi(msg("engine.reuse.none", { n: { n: rest.length } }))];
    const said = [...lots, ...alone];
    return { key: "duplicate", label, state: "pass", docs: mine.map((d) => d.id),
      detail: b(said.map((x, i) => (i ? lowerFirst(x.en) : x.en)).join("; "), said.map((x) => x.ar).join("؛ ")) };
  }
  // each paper's row says only its own; the check says them all, by the file they are on
  const why: Record<string, Bi> = {};
  for (const f of found) why[f.doc.id] = onOther(s, f.other, paperNamed(f.item, f.doc, true), false);
  const groups = [...new Set(found.map((f) => f.other.id))].map((id) => found.filter((f) => f.other.id === id));
  const parts = groups.map((g) => onOther(s, g[0].other, listOf(g.map((f, i) => paperNamed(f.item, f.doc, i === 0))), g.length > 1));
  // a partial shipment that takes more of a line than the invoice has: back to its packing list, which lists this part
  for (const o of over) {
    const g = b(noStop(o.line.desc.en), noStop(o.line.desc.ar)), k = o.earlier.length, u = o.line.unit;
    const x = b(`${g.en}: ${fmt(o.shipped)} ${u} in this partial shipment${k ? ` and the ${k === 1 ? "one" : k} before it` : ""}; invoice ${o.inv.number} lists ${fmt(o.line.qty)}`,
      `${g.ar}: ${fmt(o.shipped)} ${u} في هذه الشحنة الجزئية${k ? ` والشحنات السابقة (${k})` : ""}؛ والفاتورة ${o.inv.number} تذكر ${fmt(o.line.qty)}`, `${ruOf(g)}: ${fmt(o.shipped)} ${u} в этой частичной поставке${k ? (k === 1 ? " и предыдущей" : ` и ${k} предыдущих`) : ""}; в инвойсе ${o.inv.number} — ${fmt(o.line.qty)}`);
    const at = (o.pl ?? o.inv).id;
    why[at] = why[at] ? b(`${why[at].en}; ${x.en}`, `${why[at].ar}؛ ${x.ar}`, `${ruOf(why[at])}; ${ruOf(x)}`) : x;
    parts.push(x);
  }
  return { key: "duplicate", label, state: "fail", docs: [...new Set([...found.map((f) => f.doc.id), ...over.map((o) => (o.pl ?? o.inv).id)])], why, ...(found.length ? { reused: [...new Set(found.map((f) => f.doc.id))] } : {}),
    detail: b(parts.map((x) => x.en).join("; "), parts.map((x) => x.ar).join("؛ ")) };
}

/**
 * A document on another file is replaced, never corrected: a certificate, a bill of lading or an invoice is issued for
 * one shipment, so its sender sends the one issued for this shipment (the owner, 31 October: the issue is reuse).
 */
export const reusedHere = (s: Pick<Shipment, "checks">, it: Pick<ChecklistItem, "doc">) => !!it.doc && s.checks.some((c) => c.key === "duplicate" && c.state === "fail" && !!c.reused?.includes(it.doc!));
/** Under a credit, whom the invoice is made out to, where it says: the applicant, the importer (UCP 600 Art. 18(a)(ii)). */
export function madeOutTo(st: Partial<Pick<State, "orgs">>, s: Shipment, inv?: Doc): { ok: boolean; m: Bi } | undefined {
  const named = inv?.buyerName?.trim(), imp = st.orgs?.[s.importer];
  if (!named || !imp) return undefined;
  return sameCompany(imp, named) ? { ok: true, m: fragment(msg("engine.madeOutTo.1", { imp: { text: imp.name } })) }
    : { ok: false, m: fragment(msg("engine.madeOutTo.2", { named: { code: `${named}` }, imp: { text: imp.name } })) };
}
/** The file's insurance document (added beside its checklist too: the latest certificate or policy). */
export const insuranceDoc = (st: Pick<State, "docs">, s: Shipment) =>
  s.docs.map((id) => st.docs[id]).filter((d) => d?.type === "INSCERT" || d?.type === "INSPOL").sort((a, b) => b.at.localeCompare(a.at))[0];
/**
 * The insurance document against the credit, as a bank reads it (UCP 600, art. 28): in the credit's currency (f)(i); for
 * at least the cover the credit calls for, 110 % of the CIF or CIP value where it doesn't say (f)(ii); dated no later
 * than the shipment, unless it shows its cover effective by then (e); and covering the voyage from the country the goods
 * are loaded in to the country they are discharged in, as the transport document gives them (f)(iii): the places
 * themselves, and the risks covered, the bank reads. Each part said where the documents show it, `ok` or not.
 */
export function insuranceAgainst(s: Shipment, ins: Doc | undefined, inv: Doc | undefined, tr: Doc | undefined, credit: { currency: string; cover?: number }): { ok: boolean; m: Bi }[] {
  if (!ins) return [];
  const out: { ok: boolean; m: Bi }[] = [], cur = credit.currency;
  const fmt = (n: number) => fmtAmount(n, cur, "en");
  if (ins.total !== undefined && inv?.total) {
    const pct = credit.cover ?? 110, nc = ins.currency?.trim().toUpperCase() || s.currency, min = Math.round(inv.total * pct) / 100;
    if (nc !== cur) out.push({ ok: false, m: fragment(msg("engine.insuranceAgainst.1", { nc: { code: `${nc}` }, cur: { code: `${cur}` } })) });
    else if (ins.total + 0.005 < min) out.push({ ok: false, m: fragment(msg("engine.insuranceAgainst.2", { nc: { code: `${nc}` }, total: { code: `${fmt(ins.total)}` }, pct: { code: `${pct}` }, cur: { code: `${cur}` }, min: { code: `${fmt(min)}` } })) });
    else out.push({ ok: true, m: fragment(msg("engine.insuranceAgainst.3", { nc: { code: `${nc}` }, total: { code: `${fmt(ins.total)}` } })) });
  }
  if (tr?.date && ins.date && kwDay(ins.date) > kwDay(shippedOn(tr))) {
    const shipped = b(fmtDate(shippedOn(tr), "en"), fmtDate(shippedOn(tr), "ar"));
    if (ins.effective && kwDay(ins.effective) <= kwDay(shippedOn(tr))) out.push({ ok: true, m: fragment(msg("engine.insuranceAgainst.4", { effective: { date: ins.effective } })) });
    else out.push({ ok: false, m: fragment(msg("engine.insuranceAgainst.5", { date: { date: ins.date }, shipped: { text: shipped } })) });
  }
  // (the countries of the places, by their UN/LOCODE codes: the voyage from where the goods are loaded to where they are discharged)
  for (const k of ["polCode", "podCode"] as const) {
    const a = ins[k]?.slice(0, 2), t = tr?.[k]?.slice(0, 2);
    if (!a || !t || a === t) continue;
    out.push({ ok: false, m: k === "polCode"
      ? fragment(msg("engine.insuranceAgainst.6", { landIn: { text: landIn(a) }, t: { text: landIn(t) } }))
      : fragment(msg("engine.insuranceAgainst.7", { landIn: { text: landIn(a) }, t: { text: landIn(t) } })) });
  }
  return out;
}

function creditCheck(st: Pick<State, "docs" | "orgs" | "shipments">, s: Shipment, inv?: Doc, tr?: Doc): Check | undefined {
  if (s.payment !== "lc") return undefined;
  const lc = creditDoc(st, s);
  // Sila's own comparison, for the supplier and the importer: the bank examines the presentation and decides
  const label = b("Sila's check against the credit", "فحص صلة مقابل الاعتماد", "Проверка Sila по аккредитиву");
  if (!lc) return undefined;
  // (the credit among its documents: whoever doesn't see the credit doesn't see the check)
  if (!inv && !tr) return { key: "credit", label, state: "pending", detail: b("Waiting for the invoice and the transport document", "بانتظار الفاتورة ومستند النقل", "Ожидаются инвойс и транспортный документ"), docs: [lc.id] };
  const cur = lc.currency?.trim().toUpperCase() || s.currency;
  const bad: { m: Bi; doc: string }[] = [], good: Bi[] = [];
  if (inv) {
    const ic = inv.currency?.trim().toUpperCase() || s.currency;
    if (ic !== cur) bad.push({ m: fragment(msg("engine.creditCheck.1", { ic: { code: `${ic}` }, cur: { code: `${cur}` } })), doc: inv.id });
    // within the credit's amount and its tolerance either way ("about": 10 %, UCP 600 art. 30 (a)), less what the
    // importer's other files under it draw (partial shipments, art. 31 (a))
    else if (lc.total !== undefined) {
      const others = drawnElsewhere(st, s).filter((x) => x.amount > 0), drawn = others.reduce((n, x) => n + x.amount, 0);
      const left = Math.max(0, lc.total * (1 + (lc.tolerance ?? 0) / 100) - drawn), on = listIn(others.map((x) => x.file), "en", { and: false });
      if ((inv.total ?? 0) > left + 0.005) bad.push({ m: others.length
        ? fragment(msg("engine.credit.drawn", { ic: { code: `${ic}` }, total: { code: fmt(inv.total ?? 0) }, cur: { code: `${cur}` }, drawn: { code: fmt(drawn) }, credit: { code: fmt(lc.total) },
          tol: { code: lc.tolerance ? `${lc.tolerance}` : "" }, on: { code: on }, left: { code: fmt(left) } }))
        : fragment(msg("engine.credit.over", { ic: { code: `${ic}` }, total: { code: fmt(inv.total ?? 0) }, cur: { code: `${cur}` }, credit: { code: fmt(lc.total) }, tol: { code: lc.tolerance ? `${lc.tolerance}` : "" } })), doc: inv.id });
      else good.push(others.length ? fragment(msg("engine.creditCheck.2", { cur: { code: `${cur}` }, left: { code: `${fmt(left)}` } })) : fragment(msg("engine.creditCheck.3", { cur: { code: `${cur}` }, total: { code: `${fmt(lc.total)}` } })));
    }
    const norm = (x?: string) => (x ?? "").replace(/[\s\-/]/g, "").toUpperCase();
    // a document need not state the credit's number unless the credit asks it to; one that states another credit's
    // conflicts with the credit (UCP 600, art. 14 (d))
    if (!inv.creditRef?.trim()) { /* not stated: not a discrepancy */ }
    else if (norm(inv.creditRef) !== norm(lc.number)) bad.push({ m: fragment(msg("engine.creditCheck.4", { creditRef: { code: `${inv.creditRef}` }, number: { code: `${lc.number}` } })), doc: inv.id });
    else good.push(fragment(msg("engine.creditCheck.5", { number: { code: `${lc.number}` } })));
  }
  const buyer = madeOutTo(st, s, inv);
  if (buyer) { if (buyer.ok) good.push(buyer.m); else bad.push({ m: buyer.m, doc: inv!.id }); }
  const ins = insuranceDoc(st, s);
  for (const x of insuranceAgainst(s, ins, inv, tr, { currency: cur, cover: lc.cover })) if (x.ok) good.push(x.m); else bad.push({ m: x.m, doc: ins!.id });
  if (tr && lc.latestShipment) {
    const on = { shipped: { date: shippedOn(tr), year: false as const }, latest: { date: lc.latestShipment, year: false as const } };
    if (kwDay(shippedOn(tr)) > kwDay(lc.latestShipment)) bad.push({ m: fragment(msg("engine.credit.late", { type: { docType: tr.type, short: true }, ...on }), { st, s }), doc: tr.id });
    else good.push(fragment(msg("engine.credit.shipped", on)));
  }
  if (bad.length) return { key: "credit", label, state: "fail", detail: renderBi(msg("check.validity.pass", { certs: { list: bad.map((x) => ({ text: x.m })), join: "semi" } })), docs: [...new Set([...bad.map((x) => x.doc), lc.id])] };
  return { key: "credit", label, state: !inv || !tr ? "pending" : "pass", detail: renderBi(msg("engine.credit.good", { items: { list: good.map((x) => ({ text: x })), join: "bare" }, waiting: { key: !inv ? "invoice" : !tr ? "transport" : "none" } })), docs: [inv?.id, tr?.id, lc.id].filter((x): x is string => !!x) };
}

// ------------------------------------------------------------------ origin and the export declaration

/** A country by name, in both languages (its code when Sila doesn't name it). */
export const land = (cc: string): Bi => COUNTRY[cc] ?? b(cc, cc);
/** Where the goods leave from: the place, or the country they leave until the place is known. */
export const leavesFrom = (s: Shipment): Bi => s.origin.place ?? land(s.origin.from ?? s.origin.country);
/** A country inside a sentence: "the United Arab Emirates", "Spain". */
export const landIn = (cc: string): Bi => (["AE", "GB", "US"].includes(cc) ? b(`the ${land(cc).en}`, land(cc).ar) : land(cc));
/** The origins the law bars outright: the requirements that prohibit goods of named countries (the boycott law). */
const BARRED_ORIGINS = REQUIREMENTS.filter((r) => r.kind === "prohibition" && "country" in r.when).map((r) => ({ r, countries: (r.when as { country: string[] }).country }));
/** The law barring goods of this origin outright (the boycott law), if it does. */
export const barredOrigin = (cc?: string) => (cc ? BARRED_ORIGINS.find((x) => x.countries.includes(cc))?.r : undefined);
/** A list of names in one sentence: the shared list builder (i18n.ts listBi). */
export const joinBi = (xs: Bi[]): Bi => listBi(xs);

/**
 * One thing a duty-free origin needs, and where the file stands on it: `ok` shown, `missing` not on the file, `open` not
 * shown either way (worth a check), `fails` the file shows it isn't so. Each with the provision it rests on.
 */
export type OriginProof = { key: string; need: Bi; state: "ok" | "missing" | "open" | "fails"; detail?: Bi; cite: Cite[] };

/**
 * A duty-free origin, as the rule reads: goods of a GCC state enter free as national products (GCC Unified Economic
 * Agreement, Art. 1–3: produced in the State, a certificate of origin authenticated by its competent government agency;
 * Common Customs Law, Art. 25: origin proved by the rules of the agreements in force), and goods of an Arab state under
 * GAFTA's rules of origin with its own certificate. Each requirement is a proof the file shows, lacks, or contradicts;
 * goods that come out of a free zone count as foreign goods (Common Customs Law, Art. 85 and 88). The duty at stake is
 * what each line would carry at the tariff's rate if the claim failed. Customs decides the claim on the declaration.
 */
/**
 * Why a foreign supplier must verify its company, when something requires it: it ships under an electronic bill of
 * lading (title passes only between verified companies). Nothing else does: a duty-free origin rests on the certificate
 * of origin, which its issuing chamber vouches for and customs checks with it; under a letter of credit the banks deal
 * in documents and know their own customers. Sila then asks nothing of it, and screens its name each day.
 */
export function kybNeed(st: Pick<State, "shipments" | "docs" | "orgs">, org: string): "ebl" | undefined {
  const files = st.shipments.filter((s) => s.exporter === org && !s.cancelled);
  if (files.some((s) => s.billKind === "ebl")) return "ebl";
}
/**
 * Whether a foreign supplier is shown "Verify your company": needed where a file requires it (kybNeed), or once it gave
 * something or was refused; otherwise offered, never asked: it may verify of its own accord, and its buyers then see its
 * documents as from a verified company. Nothing for a company that isn't verified this way, or already is.
 */
export function verifyAsk(st: Pick<State, "shipments" | "docs" | "orgs">, o: Org): "needed" | "offered" | undefined {
  if (!o.kyb || kybStatus(o) === "verified") return undefined;
  return kybNeed(st, o.id) || o.kyb.given || o.kyb.refused ? "needed" : "offered";
}

export function originClaim(st: Pick<State, "docs" | "orgs">, s: Shipment) {
  // (of an invoice shipped in parts, the part this file carries)
  const inv = docOf(st, s, "INV"), coo = docOf(st, s, "COO"), shippedLines = inv?.lines ? shippedInvoice(st, s)?.lines ?? [] : undefined;
  const free = (shippedLines ?? linesOf(s)).filter((l) => originGroup(l.origin) !== "other");
  if (!free.length) return undefined;
  // the claim the certificate makes (a GCC certificate for GCC goods), else the shipment's own origin's: goods of the
  // other group in a mixed consignment need their own certificate
  const asked = coo?.form === "gcc" || coo?.form === "arab" ? coo.form : originGroup(s.origin.country);
  const mine = free.filter((l) => originGroup(l.origin) === asked);
  const lines = mine.length ? mine : free.filter((l) => originGroup(l.origin) === originGroup(free[0].origin));
  const country = lines[0].origin, group = originGroup(country) as "gcc" | "arab";
  const cur = { currency: inv?.lines ? invoiceCurrency(st, s) : s.currency };
  // each line's duty if the claim failed: its value at the rate the file would pay (none under its exemption or on duty
  // paid at the first point of entry), the duty
  const rateOf = stakeRate(st, s);
  const goods = lines.map((l) => { const rate = rateOf({ ...l, origin: "" }), c = l.currency ?? cur.currency; return { l, rate, kwd: Math.round(toKwd(l.value, c) * rate * 10) / 1000, value: Math.round(toKwd(l.value, c) * 1000) / 1000 }; });
  const stake = Math.round(goods.reduce((a, g) => a + g.kwd, 0));
  const producer = coo?.producer ? st.orgs[coo.producer] : undefined;
  const exp = st.orgs[s.exporter];
  const zone = producer?.freeZone ?? (exp?.id === producer?.id || !producer ? exp?.freeZone : undefined);
  const uea = (...a: string[]) => cite("gcc-uea-1981", ...a), ccl = (...a: string[]) => cite("gcc-ccl", ...a), roo = cite("gafta-roo");
  const rule: Cite[] = group === "gcc" ? [...uea("1", "2", "3"), ...ccl("25")] : [...roo, ...ccl("25")];
  const at = landIn(country);
  const proofs: OriginProof[] = [];
  // the certificate, in the agreement's form
  proofs.push({ key: "form", cite: group === "gcc" ? [...uea("3.2"), ...ccl("25")] : [...roo, ...ccl("25")],
    need: group === "gcc" ? b("A GCC certificate of origin, authenticated by the producing State's competent government agency", "شهادة منشأ خليجية مصدقة من الجهة الحكومية المختصة في الدولة المنتجة", "Сертификат о происхождении ССАГПЗ, удостоверенный компетентным государственным органом страны-производителя")
      : b("An Arab certificate of origin under GAFTA's rules of origin", "شهادة منشأ عربية وفق قواعد المنشأ لمنطقة التجارة الحرة العربية الكبرى", "Арабский сертификат о происхождении по правилам происхождения GAFTA"),
    ...(!coo ? { state: "missing" as const }
      : coo.form !== group ? { state: "fails" as const, detail: b(`${coo.number} is ${coo.form === "gcc" ? "a GCC certificate" : coo.form === "arab" ? "an Arab certificate" : "a general certificate of origin"}`, `${coo.number} ${coo.form === "gcc" ? "شهادة خليجية" : coo.form === "arab" ? "شهادة عربية" : "شهادة منشأ عامة"}`, `${coo.number} — ${coo.form === "gcc" ? "сертификат ССАГПЗ" : coo.form === "arab" ? "арабский сертификат" : "общий сертификат о происхождении"}`) }
        // a GCC certificate a chamber of commerce issued: the agreement asks the State's government agency (UEA Art. 3.2;
        // the sheet says so, guide.ts cooIssuer, D458), so it stays to be shown; customs decides whether it takes it
        // (manual run 6, M85)
        : group === "gcc" && coo.issuingBody && CHAMBER_NAME.test(`${coo.issuingBody.en} ${coo.issuingBody.ar}`) ? { state: "open" as const,
          detail: renderBi(msg("origin.chamberIssued", { number: { code: coo.number ?? "" }, issuer: { text: coo.issuingBody } })) }
        : { state: "ok" as const, detail: fragment(msg("engine.originClaim.5", { number: { code: `${coo.number}` }, issuingBody: { text: coo.issuingBody ?? { en: "", ar: "", ru: "" } }, issuingBody2: { key: coo.issuingBody ? "yes" : "no" } })) }) });
  // issued in the State the goods are of
  if (coo) proofs.push({ key: "issued", cite: group === "gcc" ? uea("3.2") : roo,
    need: renderBi(msg("engine.origin.issuedNeed", { at: { text: at } })),
    ...(!coo.issuedIn ? { state: "open" as const, detail: b("The certificate's place of issue isn't on Sila", "مكان إصدار الشهادة غير مسجل في صلة", "Места выдачи сертификата нет в Sila") }
      : coo.issuedIn !== country ? { state: "fails" as const, detail: renderBi(msg("engine.origin.issuedIn", { at: { text: landIn(coo.issuedIn) } })) }
        : { state: "ok" as const, detail: land(country) }) });
  // produced there: the producer it names, a plant in that State
  if (coo) proofs.push({ key: "producer", cite: group === "gcc" ? uea("3.1") : roo,
    // (its producer: a plant for goods made there, a farm for produce grown there; manual run 3, Omani tomatoes read "a plant")
    need: renderBi(msg("engine.origin.producerNeed", { at: { text: at } })),
    // a producer that isn't a company on Sila rests on the certificate naming it: the issuing chamber vouches for it
    ...(!producer && coo.producerName?.trim() ? { state: "ok" as const, detail: b(coo.producerName.trim(), coo.producerName.trim()) }
      : !producer ? { state: "fails" as const, detail: b("The certificate names no producer", "لا تذكر الشهادة المنتِج", "В сертификате не указан производитель") }
      : producer.country && producer.country !== country ? { state: "fails" as const, detail: renderBi(msg("engine.origin.producerAbroad", { producer: { text: producer.short }, at: { text: landIn(producer.country) } })) }
        : { state: "ok" as const, detail: producer.short }) });
  // that the producer makes goods: the chamber that issued the certificate vouches for it, and customs checks with the
  // chamber; Sila adds only what it already knows of the producer's registration, and asks the producer for nothing
  if (coo && producer && producer.activity && (!producer.country || producer.country === country)) proofs.push({ key: "maker", cite: group === "gcc" ? uea("3.1") : roo,
    need: b("The producer is registered to manufacture, not only to trade", "المنتِج مسجّل للتصنيع، لا للتجارة فقط", "Производитель зарегистрирован как изготовитель, а не только как торговая компания"),
    ...(producer.activity === "maker" ? { state: "ok" as const, detail: fragment(msg("engine.originClaim.1", { producer: { text: producer.short } })) }
      : { state: "fails" as const, detail: fragment(msg("engine.originClaim.2", { producer: { text: producer.short } })) }) });
  // not out of a free zone
  if (coo) proofs.push({ key: "zone", cite: ccl("85", "88"),
    need: b("Not out of a free zone (goods from one count as foreign goods)", "لم تخرج من منطقة حرة (تُعامل البضائع الخارجة منها معاملة الأجنبية)", "Не из свободной зоны (товары из нее считаются иностранными)"),
    ...(zone ? { state: "fails" as const, detail: renderBi(msg("engine.origin.freeZone", { who: { text: (producer?.freeZone ? producer : exp)?.short ?? b("The seller", "البائع", "Продавец") }, zone: { text: zone } })) }
      : exp?.freeZone && producer ? { state: "open" as const, detail: fragment(msg("engine.originClaim.3", { exp: { text: exp.short }, freeZone: { text: exp.freeZone }, producer: { text: producer.short, owns: true } })) }
        : { state: "ok" as const }) });
  const bad = proofs.filter((p) => p.state === "fails"), unsure = proofs.filter((p) => p.state === "open" || (p.state === "missing" && p.key !== "form"));
  const said = (p: OriginProof): Bi => (p.detail ? fragment(msg("check.place.same", { doc: { text: p.need, noun: true }, here: { text: p.detail } })) : p.need);
  return { country, group, lines, goods, stake, producer, proofs, rule,
    problems: bad.map(said), cautions: unsure.map(said),
    state: !coo ? ("pending" as const) : bad.length ? ("fail" as const) : unsure.length ? ("warn" as const) : ("pass" as const) };
}

/** A chamber of commerce by its name ("Qassim Chamber of Commerce", "غرفة الشرقية"): never the government agency a GCC
 * certificate of origin comes from. */
const CHAMBER_NAME = /\bchambers?\b|غرفة/i;

/**
 * The claim in a line, from its parts: the goods and where they're of, the rule, what isn't shown and why (for a list of
 * findings; the origin card shows each proof).
 */
export function originLine(c: NonNullable<ReturnType<typeof originClaim>>): Bi {
  // (the country before the goods, and the goods apart by semicolons: a description has commas of its own, "tank, 1,000
  // litres, vertical, tank, 2,000 litres" read as one; run D on Test, 10 November)
  const names = c.lines.slice(0, 2).map((l) => l.desc), more = c.lines.length - names.length;
  const what = fragment(msg("said.itemsMore", { items: { list: names.map((x) => ({ text: x, noun: true as const })), join: "semi" }, more: { code: more ? `${more}` : "" } }));
  // (the goods of their country, then the agreement they come under: "Arab goods of Iraq under GAFTA", never "under GAFTA
  // of Iraq"; in Arabic the noun after بوصفها in the accusative, "سلعاً"; manual run 12, M146)
  const as = c.group === "gcc" ? b("GCC national products", "منتجات وطنية خليجية", "национальные товары ССАГПЗ") : b("Arab goods", "سلعاً عربية", "арабские товары");
  const under = c.group === "gcc" ? b("", "") : b(" under GAFTA", " ضمن منطقة التجارة الحرة العربية الكبرى", " в рамках GAFTA");
  const open = c.proofs.filter((p) => p.state !== "ok");
  const head = b(`Duty-free as ${as.en} of ${landIn(c.country).en}${under.en}: ${what.en}`, `إعفاء من الرسوم بوصفها ${as.ar} منشؤها ${land(c.country).ar}${under.ar}: ${what.ar}`, `Без пошлины как ${ruOf(as)} (страна: ${ruOf(landIn(c.country))})${ruOf(under)}: ${ruOf(what)}`);
  if (!open.length) return head;
  // (a claim not yet borne out is said as claimed, never as granted: "Duty-free as … Not met" read as both; manual run 3)
  const claimed = b(`Claimed duty-free as ${as.en} of ${landIn(c.country).en}${under.en}: ${what.en}`, `يُطلب الإعفاء من الرسوم بوصفها ${as.ar} منشؤها ${land(c.country).ar}${under.ar}: ${what.ar}`, `Заявлено без пошлины как ${ruOf(as)} (страна: ${ruOf(landIn(c.country))})${ruOf(under)}: ${ruOf(what)}`);
  const lead = open.some((p) => p.state === "fails") ? b("not met", "غير مستوفى", "не выполнено") : b("not shown", "غير مُثبت", "не подтверждено");
  // (a detail can open with a company's name: it keeps its capital)
  const parts = open.map((p) => fragment(msg("engine.originLine.1", { need: { text: p.need, noun: true }, detail: { text: p.detail ?? { en: "", ar: "", ru: "" } }, cite: { text: citeText(p.cite) }, detail2: { key: p.detail ? "yes" : "no" } })));
  return b(`${claimed.en}. ${lead.en.charAt(0).toUpperCase()}${lead.en.slice(1)}: ${parts.map((x) => x.en).join("; ")}`, `${claimed.ar}. ${lead.ar}: ${parts.map((x) => x.ar).join("؛ ")}`, `${ruOf(claimed)}. ${upperFirst(ruOf(lead))}: ${parts.map((x) => ruOf(x)).join("; ")}`);
}

/** What the origin check waits for: the invoice, the certificate of origin by the name the file asks it (the GCC's, the
 * Arab one), or both (the origin card on customs' page says the same, customs-card.ts). */
export function originWaitWords(s: Parameters<typeof docOn>[0], invoice: boolean, certificate: boolean): Bi {
  const c = docOn(s, "COO");
  return invoice && certificate ? renderBi(msg("engine.originWaitWords.1", { c: { text: c, noun: true } }))
    : certificate ? renderBi(msg("engine.originWaitWords.2", { c: { text: c, noun: true } })) : b("Waiting for the invoice", "بانتظار الفاتورة", "Ожидается инвойс");
}

/**
 * Where the importer said its supplier's goods are made, opening the file (correctDetails changes it), when the invoice
 * puts all of them in one other country: flagged to both, never sent back, as a difference from the proforma is (the
 * owner, 7 November), since either the invoice or the file is to be put right. Goods of several origins on one invoice
 * weren't one country's to say. Without it the file took the invoice's origin and the check read "Italy on the file and
 * the invoice" of tiles the file was opened as made in Spain (manual run E1).
 */
function originOpened(s: Shipment, inv: Doc): Check | undefined {
  const said = [...new Set((inv.lines ?? []).filter((l) => (l.part ?? 1) === 1).map((l) => l.origin).filter(Boolean))];
  if (said.length !== 1 || !COUNTRY[s.origin.country] || said[0] === s.origin.country) return undefined;
  return { key: "origin", label: b("Origin agrees", "المنشأ متطابق", "Происхождение совпадает"), state: "warn", docs: [inv.id],
    detail: renderBi(msg("engine.originOpened", { said: { text: land(said[0]) }, file: { text: land(s.origin.country) } })) };
}

/**
 * A flag that sends nothing back on its own, where the importer or its broker asks for a corrected copy if the document is
 * wrong, or puts the file right if it is: a code on a document that differs from the file's (the owner, 8 November), and
 * an invoice's origin that differs from where the file was opened as made (originOpened).
 */
export const asksCorrected = (st: Pick<State, "docs">, c: Check) => c.state === "warn"
  && (c.key === CHECK.declared || (c.key === CHECK.origin && c.docs.some((id) => st.docs[id]?.type === "INV")));

/**
 * The file's lines, each with its origin: a line its invoice gives no origin keeps the one the file opened with, where
 * the importer said the goods are made (the certificate standing for the invoice's statement is checked against it;
 * audit C3).
 */
function originFile(s: Shipment, inv?: Doc): Line[] {
  const madeIn = (l: Line) => l.origin || s.opened?.find((o) => (o.part ?? 1) === (l.part ?? 1) && !!o.origin)?.origin || ((l.part ?? 1) === 1 ? s.origin.country : "");
  return (s.lines.length ? s.lines : inv?.lines ?? []).map((l) => (l.origin ? l : { ...l, origin: madeIn(l) }));
}

/** Where the sources part on a line's origin ("Germany on the file and the invoice, Austria on the certificate of origin"),
 *  with the documents that differ from the file. */
function originDiffs(file: Line[], inv: Doc, coo: Doc | undefined): { text: Bi; docs: string[] }[] {
  const diffs: { text: Bi; docs: string[] }[] = [];
  const onCoo = coo ? cooLines(coo, file) : [];
  file.forEach((l, i) => {
    const said = [{ on: b("the file", "الملف", "досье"), cc: l.origin }, { on: b("the invoice", "الفاتورة", "инвойс"), cc: inv.lines?.[i]?.origin, doc: inv.id }, ...(coo ? [{ on: b("the certificate of origin", "شهادة المنشأ", "сертификат о происхождении"), cc: onCoo[i]?.origin, doc: coo.id }] : [])]
      .filter((x) => x.cc);
    const ccs = [...new Set(said.map((x) => x.cc!))];
    if (ccs.length < 2) return;
    const parts = ccs.map((cc) => ({ cc, on: joinBi(said.filter((x) => x.cc === cc).map((x) => x.on)) }));
    diffs.push({ docs: said.filter((x) => x.doc && x.cc !== l.origin).map((x) => x.doc!),
      text: b(`${noStop(l.desc.en)}: ${listIn(parts.map((p) => `${land(p.cc).en} on ${p.on.en}`), "en", { and: false })}`, `${noStop(l.desc.ar)}: ${parts.map((p) => `${land(p.cc).ar} في ${p.on.ar}`).join("، و")}`, `${noStop(ruOf(l.desc))}: ${listIn(parts.map((p) => `${ruOf(land(p.cc))} — ${ruOf(p.on)}`), "ru", { and: false })}`) });
  });
  return diffs;
}

/**
 * A packing list or certificate of origin a party added beyond the checklist (addedDocOf), against the file's own
 * documents: the same comparisons as theirs (weights and packages; each line's origin), flagged only, never sent back
 * and holding nothing; customs doesn't see it, as it doesn't take the document (the owner, 17 November; manual run E1:
 * an added packing list 1,000 kg under the bill of lading read "All passed").
 */
function addedCheck(st: Pick<State, "docs"> & Partial<Pick<State, "papers">>, s: Shipment, inv: Doc | undefined, tr: Doc | undefined): Check | undefined {
  const pl = addedDocOf(st, s, "PL"), coo = addedDocOf(st, s, "COO");
  if (!pl && !coo) return undefined;
  const found: Bi[] = [], docs: string[] = [];
  const states = (d: Doc | undefined): d is Doc => !!d && (kgOf(d) > 0 || pkOf(d) > 0);
  if (states(pl)) {
    const ds = [inParts(st, s) ? undefined : wholeDocOf(st, s, "INV"), s.bulk ? docOf(st, s, "WEIGHT") : undefined, tr].filter(states);
    if (ds.length && !weightsAgree([...ds, pl])) { found.push(weightMismatch(s, [...ds, pl])); docs.push(pl.id); }
  }
  if (coo && inv) {
    const diffs = originDiffs(originFile(s, inv), inv, coo);
    if (diffs.length) { found.push(...diffs.map((d) => d.text)); docs.push(coo.id); }
  }
  const label = renderBi(msg("engine.added.label"));
  if (!found.length) return { key: CHECK.added, label, state: "pass", docs: [pl?.id, coo?.id].filter((x): x is string => !!x), detail: renderBi(msg("engine.added.pass")) };
  const shown = found.slice(0, 2), more = found.length - shown.length;
  return { key: CHECK.added, label, state: "warn", docs,
    detail: fragment(msg("said.itemsMore", { items: { list: shown.map((x) => ({ text: x })), join: "semi" }, more: { code: more ? `${more}` : "" } })) };
}

/** Each line's origin on the file, the invoice and the certificate of origin; the documents that differ from the file. */
function originCheck(st: Pick<State, "docs" | "orgs">, s: Shipment, inv?: Doc): Check {
  const coo = docOf(st, s, "COO");
  // (customs needs no certificate of origin but for a duty-free origin: the invoice states the origin, Customs Instruction
  // 43/2024; one asked for anyway, by an agency, a credit or a party, is waited for)
  const owed = !coo && s.checklist.some((i) => i.type === "COO" && !i.question && !isAsk(i) && isOpen(i));
  const label = coo || owed ? b("Origin agrees and is certified", "المنشأ متطابق وموثّق بشهادة", "Происхождение совпадает и подтверждено сертификатом") : b("Origin agrees", "المنشأ متطابق", "Происхождение совпадает");
  const file = originFile(s, inv);
  const origins = new Set([...file, ...(inv?.lines ?? []), ...(coo?.lines ?? [])].map((l) => l.origin));
  const barred = BARRED_ORIGINS.find((x) => x.countries.some((c) => origins.has(c)));
  if (barred) return { key: "origin", label, state: "fail", docs: [],
    detail: fragment(msg("engine.originCheck.1", { what: { text: barred.r.what }, cite: { text: citeText(barred.r.cite) } })),
    bars: b("Only a document that states the origin wrongly, corrected by the supplier, lifts it.", "لا يرفعه إلا تصحيح المورد لمستند يذكر المنشأ خطأً.", "Снять это может только документ с неверно указанным происхождением, исправленный поставщиком.") };
  if (!inv || owed) return { key: "origin", label, state: "pending", docs: [],
    detail: originWaitWords(s, !inv, owed) };
  const diffs = originDiffs(file, inv, coo);
  const onCoo = coo ? cooLines(coo, file) : [];
  if (diffs.length) {
    const shown = diffs.slice(0, 2), more = diffs.length - shown.length;
    return { key: "origin", label, state: "fail", docs: [...new Set(diffs.flatMap((d) => d.docs))],
      detail: fragment(msg("said.itemsMore", { items: { list: shown.map((x) => ({ text: x.text })), join: "semi" }, more: { code: more ? `${more}` : "" } })) };
  }
  const where = joinBi([...new Set(file.map((l) => l.origin))].map(land));
  // without a certificate, the invoice states the origin (Customs Instruction 43/2024)
  if (!coo) {
    const unstated = (inv.lines ?? []).filter((l) => !l.origin);
    if (unstated.length) return { key: "origin", label, state: "warn", docs: [inv.id],
      detail: b(`The invoice doesn't state the origin of ${listIn(unstated.slice(0, 2).map((l) => l.desc?.en ? lowerFirst(noStop(l.desc.en)) : l.hs), "en", { and: false })}${unstated.length > 2 ? ` and ${unstated.length - 2} more` : ""} (Customs Instruction 43/2024)`, `لا تذكر الفاتورة منشأ ${listIn(unstated.slice(0, 2).map((l) => (l.desc?.ar ? noStop(l.desc.ar) : l.hs)), "ar", { and: false })}${unstated.length > 2 ? ` و${unstated.length - 2} أخرى` : ""} (التعليمات الجمركية 43/2024)`, `В инвойсе не указано происхождение: ${listIn(unstated.slice(0, 2).map((l) => l.desc ? lowerFirstRu(noStop(ruOf(l.desc))) : l.hs), "ru", { and: false })}${unstated.length > 2 ? ` и еще ${unstated.length - 2}` : ""} (Таможенная инструкция 43/2024)`) };
    return originOpened(s, inv) ?? { key: "origin", label, state: "pass", docs: [inv.id], detail: fragment(msg("engine.originCheck.2", { where: { text: where } })) };
  }
  const claim = originClaim(st, s);
  // goods a GCC or Arab certificate leaves out, of another origin: no certificate on the file covers them
  // (goods of other origins need none: their invoice states it, Customs Instruction 43/2024)
  const left = coo.form === "gcc" || coo.form === "arab" ? file.filter((l, i) => !onCoo[i] && originGroup(l.origin) !== coo.form && originGroup(l.origin) !== "other") : [];
  if (left.length) {
    const form = coo.form === "gcc" ? b("GCC certificate", "الشهادة الخليجية", "Сертификат ССАГПЗ") : b("Arab certificate", "الشهادة العربية", "Арабский сертификат");
    const each = left.slice(0, 2).map((l) => {
      const arab = originGroup(l.origin) === "arab" && coo.form !== "arab";
      const duty = Math.round(toKwd(l.value, l.currency ?? invoiceCurrency(st, s)) * stakeRate(st, s)({ ...l, origin: "" }) * 10) / 1000;
      return b(`${l.desc.en}, of ${landIn(l.origin).en}, isn't on the ${form.en}: no certificate of origin on the file covers it${arab ? " (duty-free under GAFTA needs an Arab certificate of origin)" : ""}${duty ? `; about KWD ${fmt(Math.round(duty))} duty without one` : ""}`,
        `${l.desc.ar}، منشؤها ${land(l.origin).ar}، ليست في ${form.ar}: لا تغطيها شهادة منشأ في الملف${arab ? " (الإعفاء ضمن منطقة التجارة الحرة العربية يحتاج شهادة منشأ عربية)" : ""}${duty ? `؛ نحو ${fmt(Math.round(duty))} د.ك رسوماً دونها` : ""}`, `${ruOf(l.desc)} (происхождение: ${ruOf(landIn(l.origin))}) не указан в документе «${ruOf(form)}»: ни один сертификат о происхождении в досье его не охватывает${arab ? " (для освобождения от пошлины по GAFTA нужен арабский сертификат о происхождении)" : ""}${duty ? `; без него пошлина около KWD ${fmt(Math.round(duty))}` : ""}`);
    });
    const more = left.length - each.length;
    return { key: "origin", label, state: "warn", docs: [coo.id],
      detail: fragment(msg("said.itemsMore", { items: { list: each.map((x) => ({ text: x })), join: "semi" }, more: { code: more ? `${more}` : "" } })) };
  }
  const body = coo.issuingBody ?? b("chamber of commerce", "غرفة التجارة", "торговая палата");
  // a duty-free claim the certificate doesn't back is customs' to decide: flagged with the duty at stake, the
  // certificate never sent back for it
  // what is in question then is the claim, not the certificate's agreement
  if (claim?.state === "fail" || claim?.state === "warn") return { key: "origin", label: b("Duty-free origin claim", "الإعفاء من الرسوم بالمنشأ", "Освобождение от пошлины по происхождению"), state: "warn", docs: [coo.id], detail: originLine(claim) };
  const form = claim ? (claim.group === "gcc" ? b("GCC certificate", "الشهادة الخليجية", "Сертификат ССАГПЗ") : b("Arab certificate", "الشهادة العربية", "Арабский сертификат")) : b("certificate", "الشهادة", "сертификат");
  const via = s.origin.from && s.origin.from !== s.origin.country ? s.origin.freeZone ? b(`, shipped from a free zone in ${landIn(s.origin.from).en}`, `، شُحنت من منطقة حرة في ${land(s.origin.from).ar}`, `, отгружено из свободной зоны (страна: ${ruOf(landIn(s.origin.from))})`)
    : b(`, shipped from ${landIn(s.origin.from).en}`, `، شُحنت من ${land(s.origin.from).ar}`, `, отгружено из страны «${ruOf(landIn(s.origin.from))}»`) : b("", "");
  const free = claim?.producer ? renderBi(msg("engine.originCheck.3", { producer: { text: claim.producer.short } })) : b("", "");
  const opened = originOpened(s, inv);
  if (opened) return { ...opened, label };
  return { key: "origin", label, state: "pass", docs: [inv.id, coo.id],
    detail: fragment(msg("engine.originCheck.4", { where: { text: where }, form: { text: form }, body: { text: body }, free: { text: free }, via: { text: via } })) };
}

/** The exporting country's export declaration on a file: answered on its checklist, or added by its sender. */
export function exportDeclOf(st: Pick<State, "docs">, s: Shipment): Doc | undefined {
  return docOf(st, s, "EXPORTDECL") ?? s.docs.map((id) => st.docs[id]).find((d) => d?.type === "EXPORTDECL");
}

/** How much of the cost of getting the goods to the buyer a price on each Incoterms rule includes, from the seller's
 * door (EXW) to the buyer's (DDP); rules on one step include the same costs. */
const COSTS_IN: Record<string, number> = { EXW: 0, FCA: 1, FAS: 2, FOB: 3, CFR: 4, CPT: 4, CIF: 5, CIP: 5, DAP: 6, DPU: 6, DDP: 7 };

/**
 * The export declaration against the invoice, product by product (6-digit HS), on the same basis
 * (docs/build/PRACTICE-REVIEW.md, B3). The values in one currency only (Sila has no exchange rate both documents
 * used), each on its own Incoterms rule: the declaration's, else FOB (an export value is FOB-type: UN IMTS 2010, ch. 4).
 * On rules with the same costs in them the two agree to rounding; a price on a rule that includes more (CIF on the
 * invoice against FOB for export) can't be lower, and one that includes less can't be higher. Quantities in the same
 * unit agree to rounding. The duty at stake is what an invoice under the export value would carry at each line's rate.
 */
export function exportGaps(st: Pick<State, "docs">, s: Shipment) {
  // (a partial shipment's export declaration is for the part it carries)
  const ed = exportDeclOf(st, s), inv = shippedInvoice(st, s);
  if (!ed?.lines?.length || !inv?.lines?.length) return undefined;
  const cur = (d: Doc) => (d.currency?.trim() || s.currency).toUpperCase();
  const rules = { export: incotermOf(ed.incoterm).rule || "FOB", invoice: incotermOf(inv.incoterm).rule || incotermOf(s.incoterm).rule };
  const valued = cur(ed) === cur(inv) && !!rules.invoice;
  const more = valued ? Math.sign(COSTS_IN[rules.invoice] - COSTS_IN[rules.export]) : 0;
  const six = (hs: string) => hs.replace(/\D/g, "").slice(0, 6);
  const kwd = (v: number, c: string) => (hasRate(c) ? toKwd(v, c) : 0);
  // (the duty at stake at the rate the file would pay: none under its exemption or on duty paid at the first point of entry)
  const rateOf = stakeRate(st, s);
  const groups = [...new Set([...ed.lines, ...inv.lines].map((l) => six(l.hs)))].map((hs) => {
    const e = ed.lines!.filter((l) => six(l.hs) === hs), i = inv.lines!.filter((l) => six(l.hs) === hs);
    const sum = (ls: Line[], k: "qty" | "value") => ls.reduce((a, l) => a + l[k], 0);
    const first = i[0] ?? e[0];
    const exportValue = sum(e, "value"), invoiceValue = sum(i, "value"), exportQty = sum(e, "qty"), invoiceQty = sum(i, "qty");
    // rounding: under one unit of the currency, or of the quantity, for each line summed
    const round = Math.max(e.length, i.length, 1);
    const gap = invoiceValue - exportValue;
    const apart = valued && (more > 0 ? gap <= -round : more < 0 ? gap >= round : Math.abs(gap) >= round);
    const units = new Set([...e, ...i].map((l) => l.unit.trim().toLowerCase()));
    const exportKwd = kwd(exportValue, cur(ed)), invoiceKwd = kwd(invoiceValue, cur(inv));
    const rate = rateOf(first);
    return { hs, desc: first.desc, unit: first.unit, exportQty, invoiceQty, exportValue, invoiceValue, exportKwd, invoiceKwd, rate, apart,
      qtyApart: e.length > 0 && i.length > 0 && units.size === 1 && Math.abs(exportQty - invoiceQty) >= round,
      stake: apart && gap < 0 ? Math.round(Math.max(0, exportKwd - invoiceKwd) * rate) / 100 : 0 };
  });
  const values = groups.filter((g) => g.apart);
  return { doc: ed, inv, groups, rules, valued, values, under: values.filter((g) => g.invoiceValue < g.exportValue), qty: groups.filter((g) => g.qtyApart) };
}

function exportCheck(st: Pick<State, "docs">, s: Shipment, inv?: Doc): Check | undefined {
  const g = exportGaps(st, s);
  if (!g || !inv) return undefined;
  const label = b("Invoice matches the export declaration", "الفاتورة تطابق بيان التصدير", "Инвойс соответствует экспортной декларации");
  const from = land(s.origin.from ?? s.origin.country);
  const money = (v: number, cur?: string) => `${cur ?? s.currency} ${fmt(Math.round(v))}`;
  const diffs: Bi[] = [
    ...g.qty.map((x) => fragment(msg("engine.exportCheck.1", { doc: { docType: "EXPORTDECL" }, desc: { text: x.desc }, exportQty: { code: `${fmt(x.exportQty)}` }, unit: { code: `${x.unit}` }, invoiceQty: { code: `${fmt(x.invoiceQty)}` } }))),
    ...g.values.map((x) => {
      const pct = Math.round(Math.abs(x.invoiceValue / x.exportValue - 1) * 100), lower = x.invoiceValue < x.exportValue;
      return fragment(msg("engine.exportCheck.5", { lower: { key: lower ? "yes" : "no" }, desc: { text: x.desc }, from: { text: from }, currency: { code: `${money(x.exportValue, g.doc.currency)}` }, export: { code: `${g.rules.export}` }, currency2: { code: `${money(x.invoiceValue, g.inv.currency)}` }, invoice: { code: `${g.rules.invoice}` }, pct: { code: `${pct}` } }));
    }),
  ];
  if (diffs.length) return { key: "export", label, state: "fail", detail: b(diffs.map((d) => d.en).join(". "), diffs.map((d) => d.ar).join(". ")), docs: [g.doc.id, inv.id] };
  const total = g.groups.reduce((a, x) => a + x.exportValue, 0);
  // in two currencies, or on terms the invoice doesn't state, only the goods and their quantities are compared
  const [ec, ic] = [g.doc.currency ?? s.currency, g.inv.currency ?? s.currency];
  const values = g.valued ? renderBi(msg("engine.exportCheck.2", { currency: { code: `${money(total, g.doc.currency)}` }, export: { code: `${g.rules.export}` } }))
    : g.rules.invoice ? renderBi(msg("engine.exportCheck.3", { ec: { code: `${ec}` }, ic: { code: `${ic}` } }))
      : b(". The invoice states no Incoterms rule, so the values are not compared", ". لا تذكر الفاتورة قاعدة إنكوترمز، فلم تُقارن القيمتان", ". В инвойсе не указано правило Инкотермс, поэтому стоимости не сравниваются");
  return { key: "export", label, state: "pass", docs: [g.doc.id, inv.id],
    detail: fragment(msg("engine.exportCheck.4", { doc: { docType: "EXPORTDECL" }, from: { text: from, owns: true }, number: { code: `${g.doc.number}` }, values: { text: values } })) };
}

/** Which checklist item a failed check sends back for correction. */
function blame(st: Pick<State, "docs">, s: Shipment, c: Check): DocType[] {
  if (c.state !== "fail") return [];
  // (the invoice's own checks send it back only where they name it: a file line that isn't one of Kuwait's is the
  // importer's and its broker's to correct, never the supplier's; run E on Test, D350)
  if (c.key === "hs" || c.key === "math" || c.key === "terms") return c.docs.length ? ["INV"] : [];
  // each paper used on another file, back to whoever sent it: by the row it is on (a sea waybill on the transport row)
  if (c.key === "duplicate") return c.docs.map((id) => s.checklist.find((i) => i.doc === id)?.type).filter((t): t is DocType => !!t);
  if (c.key === "consignee") return TRANSPORT.filter((t) => s.checklist.some((i) => i.type === t));
  // (a transport document naming another port of entry than the file's: back to its sender)
  if (c.key === "place") return c.docs.map((id) => st.docs[id]?.type).filter((t): t is DocType => !!t);
  // a certificate that has run out, or runs out before arrival: a valid one in its place
  // (or a health certificate for other batches, or issued after the goods left, or certificates of analysis that miss a
  // batch shipped or name one that isn't: the ones for these goods in their place)
  if (c.key === "validity" || c.key === "certificate-goods" || c.key === "analysis-batches") return c.docs.map((id) => st.docs[id]?.type).filter((t): t is DocType => !!t);
  // an inspection report or type-examination certificate that isn't for these goods, and food that runs out before it
  // lands: back to the sender, for the right paper or other goods
  if (c.key === "inspection-report" || c.key === "gmark" || c.key === "type-approval" || c.key === "shelf-life") return c.docs.map((id) => st.docs[id]?.type).filter((t): t is DocType => !!t);
  // the documents that differ from what the file declares, or don't back its origin
  if (c.key === "declared" || c.key === "origin") return c.docs.map((id) => st.docs[id]?.type).filter((t): t is DocType => !!t);
  // the invoice states less than the goods were declared for export at
  if (c.key === "export") return ["INV"];
  if (c.key === "weights") {
    // the document that disagrees with the others; with no odd one out (two documents, or three that all differ), every
    // one of them while each is its first version: Sila can't tell which is wrong, so each goes back to its sender with
    // what the other states, and the first corrected clears them all. A document that states neither weight nor
    // packages is no party to it.
    const ds = (["INV", "PL", ...TRANSPORT] as DocType[]).filter((t) => t !== "INV" || !inParts(st, s)).map((t) => wholeDocOf(st, s, t)).filter((d): d is Doc => !!d && (kgOf(d) > 0 || pkOf(d) > 0));
    const odd = oddWeights(ds);
    if (odd) return [odd.type];
    // with none, a document its sender sent again since stands (sent back, and sent again stating the same, its sender
    // stands by it): the ones that differ from the latest of those go back
    const again = ds.filter((d) => d.version > 1).sort((x, y) => y.at.localeCompare(x.at))[0];
    return again ? ds.filter((d) => d !== again && !sameWeights(d, again)).map((d) => d.type) : ds.map((d) => d.type);
  }
  return [];
}

/**
 * A document out for correction holds the declaration's approval when a person sent it back. A check that fails asks
 * the sender for a corrected document too, and holds the approval only when it is a plain error (plainError): any other
 * difference flags, and whether it matters is the licensed broker's call, and customs' (docs/build/PRACTICE-REVIEW.md,
 * decisions of 18 October).
 */
export const holdsApproval = (it: ChecklistItem) => it.state === "needs_correction" && !!it.returnedBy;

/**
 * A failed check that is a plain error, not a difference to weigh: the invoice doesn't add up, the consignee isn't the
 * import licence's holder (or the licence lapses before arrival), a certificate runs out before arrival, a health
 * certificate is for other batches or was issued after the goods left, a batch shipped has no certificate of analysis
 * or one is for a batch not shipped, a document was used on another file, a code isn't a line of Kuwait's tariff or its
 * goods are prohibited, or the origin is barred (the boycott check, which names no document); or a body's ban covers the
 * goods from their origin (GCC Common Customs Law Art. 24), until the body lifts it. The declaration isn't approved on
 * one until it is put right.
 */
export const plainError = (c: Check) => c.state === "fail"
  && (["math", "consignee", "licence", "duplicate", "hs", "validity", "certificate-goods", "analysis-batches", "measures"].includes(c.key) || (c.key === "origin" && !c.docs.length));

/** Re-run the checks and set item states: submitted items become checked, or need correction with the reason. */
export function recheck(st: Pick<State, "docs" | "orgs" | "shipments" | "papers">, s: Shipment) {
  // a party's view without every document keeps the checks the server ran on all of them (docs/adr/0014)
  if (s.checklist.some((i) => i.held)) return;
  s.checks = runChecks(st, s);
  if (isDeclared(s)) return; // the file's history stays as it was
  // what the checks catch before the declaration stays on the file once put right (not the check against the credit:
  // that is the sale's parties' and their banks', view.ts)
  for (const c of s.checks) if (c.state === "fail" && !meant(c).parties && !s.caught?.[c.key]) s.caught = { ...s.caught, [c.key]: new Date(clock()).toISOString() };
  const reasons = new Map<DocType, Bi>();
  // a check that sends several documents back gives each its own reason where it has one
  const whyOf = (c: Check, t: DocType) => { const id = c.docs.find((d) => s.checklist.some((i) => i.doc === d && i.type === t)); return (id && c.why?.[id]) || c.detail; };
  // and a document more than one check sends back carries every reason, so its sender puts all of them right at once
  const join = (a: Bi, b: Bi): Bi => ({ en: `${a.en.replace(/[.\s]+$/, "")}. ${b.en}`, ar: `${a.ar.replace(/[.\s]+$/, "")}. ${b.ar}`, ru: `${ruOf(a).replace(/[.\s]+$/, "")}. ${ruOf(b)}` });
  // (of several invoices and their packing lists or certificates, the declared check names the ones that differ: only
  // those go back, each to its own supplier; any other check sends back every one of the type)
  const only = new Map<DocType, Set<string> | "all">();
  for (const c of s.checks) for (const t of blame(st, s, c)) {
    const was = reasons.get(t), why = whyOf(c, t); reasons.set(t, was && was.en !== why.en ? join(was, why) : was ?? why);
    const named = c.key === "declared" && PARTED.includes(t) ? c.docs.filter((id) => st.docs[id]?.type === t) : [];
    const had = only.get(t);
    only.set(t, !named.length || had === "all" ? "all" : new Set([...(had ?? []), ...named]));
  }
  for (const it of s.checklist) {
    if (!it.doc) continue;
    if (it.state === "in_review") continue;
    if (it.returnedBy && it.state === "needs_correction") continue; // returned by the broker by hand
    // a document asked beyond the checklist is in once received: no check reads it, nor sends it back with the file's own
    // of its kind (the owner, 9 November)
    if (isAsk(it)) { it.state = "checked"; it.reason = undefined; continue; }
    const scope = only.get(it.type);
    const r = scope === "all" || scope?.has(it.doc) ? reasons.get(it.type) : undefined;
    if (r) { it.state = "needs_correction"; it.reason = r; }
    else if (it.state === "needs_correction") { it.state = "checked"; if (it.addedBy !== "customs") it.reason = undefined; }
    else it.state = "checked";
  }
}

// ------------------------------------------------------------------ documents

/**
 * The container numbers the bill of lading shows, as read: the file's own when it has them; for a full container, the
 * owner's prefix and a serial (illustrative here); none when a forwarder consolidates the cargo in a shared container.
 */
/**
 * Container numbers as written on a document: ISO 6346's owner code, six digits and the check digit, with or without
 * the space and the dash ("CSNU 690331-0" is one container, CSNU6903310); anything else, one per comma or line.
 */
/** ISO 6346's check digit for a container's first ten characters: each letter's value (A is 10, skipping multiples of
 * 11) and each digit, weighted by its place's power of two, summed, and taken modulo 11 then 10. */
export function containerDigit(c: string) {
  const v = (ch: string) => (/\d/.test(ch) ? +ch : [10, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 34, 35, 36, 37, 38][ch.charCodeAt(0) - 65]);
  return ([...c.slice(0, 10)].reduce((t, ch, i) => t + v(ch) * 2 ** i, 0) % 11) % 10;
}
export const containerOk = (c: string) => /^[A-Z]{4}\d{7}$/.test(c) && containerDigit(c) === +c[10];
/**
 * A container number typed on a form that fails its own check digit: a mistyped character, said beside the field as the
 * file's check says it once the document is in (the issuer decides; manual run 4, M43).
 */
export function containerSlip(no: string): Bi | undefined {
  const c = no.replace(/[\s-]/g, "").toUpperCase();
  return /^[A-Z]{4}\d{7}$/.test(c) && !containerOk(c) ? renderBi(msg("engine.containerSlip.1", { c: { code: `${containerDigit(c)}` } })) : undefined;
}

export function containerList(text?: string): string[] {
  const t = (text ?? "").toUpperCase();
  const iso = [...t.matchAll(/\b([A-Z]{4})\s*(\d{6})\s*-?\s*(\d)\b/g)].map((m) => `${m[1]}${m[2]}${m[3]}`);
  return iso.length ? [...new Set(iso)] : t.split(/[,;\n]+/).map((x) => x.trim()).filter(Boolean);
}

export function readContainers(s: Shipment) {
  if (s.refs.container) return s.refs.container;
  if (!fabricating()) return "";
  if (s.mode !== "sea" || s.forwarder) return "";
  const n = [...s.id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9_000_000, 7) + 1_000_000;
  return `MSKU${n}`;
}

/**
 * What the delivery order still waits for, by sea: the agent's charges paid, then the bill of lading handed in,
 * surrendered as an eBL or released by telex. Nothing, once both are done (or by air and road).
 */
/**
 * Goods consigned to a bank that it hasn't released yet: the bank recorded no release, and the endorsed original bills
 * of lading it holds haven't reached the importer (handing them over is how a bank releases goods shipped on paper).
 * When it released them: its record, else the day the importer received the originals from it.
 */
export const bankReleasedAt = (s: Partial<Pick<Shipment, "bankHold" | "bankRelease" | "originals">>): string | undefined =>
  s.bankHold?.released?.at
  // (its release of the documents, recorded by the importer from its notice: the bill endorsed to it, or its release letter)
  ?? (s.bankHold && s.bankRelease?.bank === s.bankHold.bank ? s.bankRelease.on : undefined)
  ?? (s.bankHold && s.originals?.how === "bank" ? s.originals.receivedAt : undefined);
/**
 * Outside the banks, by sea on a paper bill (an eBL switched to paper included): the delivery order is collected with an
 * original, which comes to the importer by courier from whoever holds it (originals.ts), and the importer records them
 * received. Released by telex, none is needed. By sea and land under one multimodal bill from origin, the same: the
 * goods are delivered at the border against an original (manual run 8, M128: the supplier was asked to courier them, and
 * the importer had no step to record them in). (What the shipment's own fields tell: originalsOwed reads the bill itself.)
 */
export const billsOut = (s: Pick<Shipment, "mode"> & Partial<Pick<Shipment, "billKind" | "payment" | "originals" | "multimodal" | "guarantee">> & { checklist?: ChecklistItem[] }) =>
  paperBills(s) && s.payment !== "lc" && s.payment !== "cad"
  && !s.originals?.receivedAt && !originalsHandedIn(s) && !!s.checklist?.some((i) => ORIGINALS_BILLS.includes(i.type) && (!!i.doc || !!i.held));
/** A company handed the sending of its documents on this file to another (handOver): who handed. */
export const handedBy = (s: Pick<Shipment, "handedTo">, org: string) => !!s.handedTo?.some((h) => h.from === org);
/**
 * An original bill was handed in to the line's agent: the delivery order is issued against one (whoever handed it in had
 * the originals by then), or the agent gave the bank's shipping guarantee back for one. The one answer for where the
 * originals are (bills.ts originalsAt) and whether they are still on their way (billsOut): manual run E1, the importer
 * was asked to "Record the originals received" while the key facts, rightly, had one with the agent.
 */
export const originalsHandedIn = (s: Partial<Pick<Shipment, "guarantee">> & { checklist?: ChecklistItem[] }) =>
  !!s.guarantee?.back || (!s.guarantee && !!s.checklist?.some((i) => i.type === "DO" && !!i.doc));
/**
 * Whether the file's bill travels as paper originals, a full set handed in to take delivery: a paper bill by sea (an eBL
 * switched to paper included), or one multimodal bill from origin by sea and land; never released by telex. One answer
 * for where the originals are (bills.ts originalsAt) and whether they are on their way (billsOut): manual run 8, M128
 * and M130, each had its own sea-only test.
 */
export const paperBills = (s: Pick<Shipment, "mode"> & Partial<Pick<Shipment, "billKind" | "originals" | "multimodal">>) =>
  (s.mode === "sea" || (s.mode === "land" && !!s.multimodal)) && (s.billKind ?? "paper") === "paper" && s.originals?.how !== "telex";
/** Until they are in, there is none to hand in, unless the importer's bank's shipping guarantee stands in. */
export const billsAwaited = (s: Parameters<typeof billsOut>[0] & Partial<Pick<Shipment, "guarantee">>) => billsOut(s) && !s.guarantee;
/**
 * Goods consigned to a bank that hasn't released them yet. By sea, the bank's shipping guarantee to the carrier stands in
 * for its release: the agent delivers against it (canRecordGuarantee).
 */
export const heldByBank = (s: Pick<Shipment, "bankHold" | "mode"> & Partial<Pick<Shipment, "bankRelease" | "originals" | "guarantee">>) =>
  !!s.bankHold && !bankReleasedAt(s) && !(s.mode === "sea" && !!s.guarantee);

/**
 * How the bill of lading should be issued, from how the goods are paid: paid in advance, nobody needs to hold title
 * (a sea waybill); on open account the supplier holds an eBL until paid; under cash against documents or a letter
 * of credit the banks hold title, on paper until banks join Sila (research/13 §2).
 */
/**
 * A bill of lading ready to go to the shipper or to be issued: its number, booking, vessel, voyage, port of loading,
 * date, goods, and either its containers with their seals or the issuer's word that the goods share one (never assumed
 * from a gap). The port of loading is one of the particulars the bill must state (Maritime Commercial Law Art. 176(3)).
 */
export const blComplete = (f: Pick<BlForm, "number" | "booking" | "vessel" | "voyage" | "pol" | "onBoard" | "eta" | "goods" | "containers" | "shared">) =>
  !!f.number.trim() && (fabricating() || !!f.booking?.trim()) && !!f.vessel.trim() && !!f.voyage.trim() && !!f.pol?.trim() && !!f.onBoard && (fabricating() || !!f.eta)
  && f.goods.length > 0 && f.goods.every((g) => g.desc.trim() && g.packages > 0)
  && (f.shared === true ? f.containers.length === 0 : f.containers.length > 0 && f.containers.every((c) => c.no.trim() && c.seal.trim()));

/**
 * How a bill is issued: as the buyer and seller agreed, when the importer recorded it on the file. A file without it
 * (opened before the choice) is suggested by how the goods are paid for: a sea waybill for goods paid in advance; an
 * eBL to order on open account; under a collection or a credit the banks hold title, so an eBL when every bank named
 * on the file can hold one in Sila (`ready`: verified), else on paper.
 */
export const suggestKind = (s: Pick<Shipment, "billKind" | "payment" | "bank" | "sellerBank" | "bankHold">, ready?: (org: string) => boolean): BlKind => {
  if (s.billKind) return s.billKind;
  // (paid in advance, or nothing to pay: nobody needs to hold title)
  if (s.payment === "advance" || s.payment === "ncv") return "swb";
  // (where Sila issues no eBLs, as a bill no bank holds title through: a sea waybill)
  if (s.payment !== "cad" && s.payment !== "lc") return eblOn() ? "ebl" : "swb";
  const banks = [s.bank, s.sellerBank, s.bankHold?.bank].filter((x): x is string => !!x);
  return eblOn() && ready && s.bank && banks.every(ready) ? "ebl" : "paper";
};

/** The date of shipment a transport document gives: its on-board notation where it has one (an eBL issued in Sila, one
 * from another platform), else its date (UCP 600 Art. 19–23: the date of issuance, unless a notation states another). */
export const shippedOn = (d: Pick<Doc, "date" | "onBoard" | "ebl">) => d.onBoard ?? d.ebl?.dcsa?.onBoard ?? d.date;

/** A new bill of lading, pre-filled from the file: the parties, ports, goods from the invoice, containers, freight. */
export function blDraft(st: Pick<State, "orgs" | "docs">, s: Shipment, issuer: string, source: BlForm["source"] = "form"): BlForm {
  const house = st.orgs[issuer]?.kind !== "carrier";
  const initials = (st.orgs[issuer]?.short.en.match(/\b[A-Za-z]/g) ?? ["S"]).slice(0, 3).join("").toUpperCase();
  // the shipper's own papers, as its shipping instructions: never a document someone else sent (docs/adr/0014)
  // (a line or forwarder sees the shipper's packing list on the file without its checklist row: found among the file's
  // documents then)
  const own = (t: DocType) => {
    const d = docOf(st, s, t) ?? s.docs.map((id) => st.docs[id]).filter((x) => x?.type === t).sort((a, b) => a.at.localeCompare(b.at)).pop();
    return d && d.submittedBy === s.exporter ? d : undefined;
  };
  const plDoc = fabricating() ? docOf(st, s, "PL") : own("PL");
  // the goods as the invoice describes them, with the packages and weights it gives (Customs Instruction 43/2024) or else
  // the packing list counts
  const inv = own("INV")?.lines ?? [], pl = plDoc?.lines ?? [];
  const counted = inv.map((l, i) => {
    const p = pl.length === inv.length ? pl[i] : pl.find((x) => x.hs === l.hs && x.desc.en === l.desc.en);
    return p ? { ...l, packages: l.packages || p.packages, grossKg: l.grossKg || p.grossKg } : l;
  });
  const lines = fabricating() ? (s.lines.length ? s.lines : pl) : counted.length ? counted : pl;
  const goods = lines.length
    // the real product leaves the kind of package and the volume to the issuer: nothing guessed onto a bill
    ? lines.map((l) => ({ desc: l.desc.en, packages: l.packages, kind: fabricating() ? "cartons" : "", grossKg: l.grossKg, cbm: fabricating() ? Math.round(l.grossKg / 18) / 10 : 0, hs: l.hs.slice(0, 6) }))
    : [{ desc: s.goods.en, packages: plDoc?.packages ?? 0, kind: fabricating() ? "packages" : "", grossKg: plDoc?.grossKg ?? 0, cbm: 0, hs: "" }];
  const boxes = containerList(readContainers(s));
  const kind = suggestKind(s, (b) => eblReady(st, b));
  // under FOB and FAS the named place is the port the goods are loaded at
  const terms = incotermOf(s.incoterm), atPort = /^(FOB|FAS)$/.test(terms.rule) ? terms.place : "";
  const asked = s.payment === "lc" ? creditDoc(st, s)?.consigneeAsked : undefined;
  return {
    issuer, house, source, state: "draft", number: fabricating() ? `${initials}${house ? "H" : ""}${s.id.slice(-4)}26` : "",
    // under a letter of credit, to the order of the bank that issued it (it endorses the bill to the importer once paid);
    // under a collection, to the shipper's own order, endorsed through the banks (a bank is consignee only with its
    // agreement, URC 522, Art. 10(a)); the parties may agree otherwise, and the issuer writes what they instructed
    // (or as the credit asks it, field 46A: to the shipper's order, or the applicant; B6, 8 November)
    shipper: s.exporter, consignee: s.payment === "lc" ? (asked === "order_shipper" && kind !== "swb" ? s.exporter : asked === "applicant" ? s.importer : creditBank(st, s) ?? s.importer) : s.payment === "cad" && kind !== "swb" ? s.exporter : s.importer, toOrder: kind !== "swb",
    // a credit's bill notifies the applicant, as credits ask ("notify applicant"); otherwise whoever clears the goods
    notify: s.payment === "lc" ? s.importer : s.broker ?? s.importer,
    vessel: s.refs.vessel ?? "", voyage: s.refs.voyage ?? "", pol: s.origin.place?.en || atPort || "", ...(s.origin.locode ? { polCode: s.origin.locode } : atPort && s.termsCode ? { polCode: s.termsCode } : {}), pod: s.post, onBoard: s.etd ?? "", eta: s.eta ?? "",
    containers: boxes.map((no, i) => ({ no, seal: fabricating() ? `SL${(hash(s.id + no + i).replace(/\D/g, "") + "0000000").slice(0, 7)}` : "" })),
    // containers the file knows are the goods' own; with none known, the issuer says (the demo's story has its own)
    shared: boxes.length ? false : fabricating() ? true : undefined,
    // (the marks as the shipper's own invoice or packing list prints them, as its goods are: manual run 4, M42)
    goods, marks: fabricating() ? `${st.orgs[s.importer]?.short.en ?? ""} / ${s.id}`.toUpperCase() : own("INV")?.marks?.trim() || plDoc?.marks?.trim() || "",
    freight: sellerCarries(s.incoterm) ? "prepaid" : "collect", kind, notes: [], version: 1,
    // on paper, the usual full set of three originals, which the issuer changes to what it issues
    ...(kind !== "ebl" && kind !== "swb" ? { originals: 3 } : {}),
    // a full container is taken at the yard; cargo in a shared one at the freight station
    ...(boxes.length || fabricating() ? { receipt: boxes.length ? "CY" as const : "CFS" as const, delivery: boxes.length ? "CY" as const : "CFS" as const } : {}),
    booking: fabricating() ? `BK${hash(`${s.id}bk`).replace(/\D/g, "").slice(0, 8)}` : "", terms: st.orgs[issuer]?.carrier?.terms ?? "",
  };
}

/** The request went out when the file opened: chasing it within 12 hours is too soon. */
export const justAsked = (s: Shipment, now = clock()) => now - new Date(s.createdAt).getTime() < PERIODS.freshFileHours * 3_600_000;
/** A party asked for documents on the file within the last day: by the file's opening, or by its own request since. */
export const askedRecently = (requests: Request[], s: Shipment, org: string, now = clock()) =>
  justAsked(s, now) || requests.some((r) => r.shipment === s.id && r.to === org && now - new Date(r.at).getTime() < 864e5);
/** Someone on the buyer's side (or Sila, as things fell due) reminded this party in the last day: a request Sila made as
 * the file moved on (the credit came in, the agent was named) is no reminder. */
export const remindedToday = (requests: Request[], s: Shipment, org: string, now = clock()) =>
  requests.some((r) => r.shipment === s.id && r.to === org && !!r.reminded && now - new Date(r.reminded).getTime() < 864e5);

export { arrivalAhead, arrivalCome, datesInOrder, hasArrived } from "./arrival";

/**
 * The goods travel under a forwarder's house bill (a house air waybill by air): the forwarder's agent at arrival takes
 * them from the carrier against the master bill and releases them to the consignee against the house bill, so the
 * delivery order is its to issue, not the carrier's agent's. Known once the bill is in, or drafted in Sila.
 */
export function underHouseBill(st: Pick<State, "docs" | "orgs">, s: Pick<Shipment, "bl" | "checklist">): boolean {
  if (s.bl) return s.bl.house;
  const row = transportRow(s), d = row?.doc ? st.docs[row.doc] : undefined, by = d ? st.orgs[d.issuer] : undefined;
  return !!d && (HOUSE_BILLS.includes(d.type) || (by?.kind === "trading" && by.profile === "forwarder"));
}
/**
 * The file's transport document will be a forwarder's house bill: it is under one already, or its row is the file's
 * forwarder's to send (a forwarder issuing its own bill; run J: the forwarder's air waybill form asked it for the
 * airline's cargo agent, where the delivery order comes from its own agent at the airport).
 */
export function houseBillExpected(st: Pick<State, "docs" | "orgs">, s: Pick<Shipment, "bl" | "checklist"> & Partial<Pick<Shipment, "forwarder">>): boolean {
  if (underHouseBill(st, s)) return true;
  const row = transportRow(s), by = row ? st.orgs[row.owner] : undefined;
  return !!row && !row.doc && !!s.forwarder && row.owner === s.forwarder && by?.kind === "trading" && by.profile === "forwarder";
}
/** Who issues the file's delivery order at arrival, by role (catalog.ts agentName). */
// (a forwarder's own bill counts as one before it is in: the agent it names is told so as the bill comes in, run J)
export const agentOf = (st: Pick<State, "docs" | "orgs">, s: Pick<Shipment, "bl" | "checklist" | "mode"> & Partial<Pick<Shipment, "forwarder">>): Bi => agentName(s.mode, houseBillExpected(st, s));
/** A step's or a row's party when the file doesn't name it yet: the carrier's agent, before the booking names one
 * (named for a reader by agentOf). */
/**
 * The file's agent as it opens: by sea or air, a forwarder in Kuwait issues the delivery order for its own bill at arrival;
 * one abroad has an agent here, whom its transport document names. One rule for the opening (actions.ts createShipment)
 * and the new-file wizard's preview of who is asked for what.
 */
export const agentAtOpening = (mode: Mode, forwarder: string | undefined, country: string | undefined): string | undefined =>
  hasAgent(mode) && forwarder && country === HOME.country ? forwarder : undefined;
export const UNNAMED_AGENT = "~agent";
/** What the carrier's agent gives the file as the goods arrive: the arrival notice, the delivery order, the papers of a
 * transit or a temporary entry, the master bill under a house bill. */
export const AGENT_ISSUES: DocType[] = ["ARRIVAL", "DO", "PRE", "TEMP", "MASTER"];
/**
 * Who issues an item into the file. What the carrier's agent issues is held, until the file names the agent, by whoever
 * collects it meanwhile (ownerOf: the broker or the importer, who may upload it), yet it is still the agent's to issue:
 * every reader that says who sends a row asks this, never the row's holder (manual run 1, 15 November: the broker's
 * preview said the importer sends the delivery order where the importer's own file says the shipping agent does).
 */
export const issuerOf = (s: Pick<Shipment, "agent">, i: Pick<ChecklistItem, "type" | "owner" | "doc">): string =>
  !s.agent && !i.doc && AGENT_ISSUES.includes(i.type) ? UNNAMED_AGENT : i.owner;
/** The file's agent at arrival as a role, as the parties are listed: under a forwarder's house bill the forwarder's agent,
 * else the carrier's ("Airline's cargo agent", "Shipping agent"); run J, 10 November. */
export const agentRoleOf = (st: Pick<State, "docs" | "orgs">, s: Pick<Shipment, "bl" | "checklist" | "mode"> & Partial<Pick<Shipment, "forwarder">>): Bi =>
  s.mode !== "land" && houseBillExpected(st, s) ? b("Forwarder's agent", s.mode === "air" ? "وكيل الشحن في مطار الوصول" : "وكيل الشحن في ميناء الوصول") : agentRole(s.mode);

export const uid = (p: string) => newId(p);

const sumBy = (ls: Line[], k: keyof Line) => ls.reduce((a, l) => a + (l[k] as number), 0);

/**
 * The document Sila reads from a submitted file. In the prototype a "file" is generated from the shipment's goods,
 * carrying the demo flaws until the sender corrects them.
 */
/**
 * The seller's bank a document asks, where money moves on it: the proforma's paid in advance (the importer pays into its
 * account, TRADE-FLOWS P1.1) or under a credit (advised and paid through it, P4.2); the commercial invoice's on open
 * account (paid against it on its due date, P2.4). Nowhere else: under a collection the banks pay.
 */
export const asksBank = (type: DocType, payment?: Payment) => (type === "PROFORMA" && (payment === "advance" || payment === "lc")) || (type === "INV" && payment === "open");
/**
 * What a credit calls for unless the applicant ticks more, as its request to its bank (TRADE-FLOWS P4.2: the applicant
 * names the documents and their wording on its bank's form): the commercial invoice, worded so it gives what stands for
 * the certificate of origin and the packing list at customs (Customs Instruction 43/2024, creditInvoiceWording), the
 * transport document, the insurance certificate under CIF and CIP; a certificate of origin only for a duty-free origin
 * (the GCC's, the Arab one), a packing list only for food, each owed whatever the invoice gives (the owner, 31 October).
 */
export function creditCallsFor(st: Pick<State, "docs"> | undefined, s: Pick<Shipment, "mode" | "incoterm" | "origin" | "billKind" | "payment" | "collection" | "lines" | "checklist" | "category" | "id"> & { multimodal?: true; bulk?: boolean }): DocType[] {
  const transport = transportDocType(s);
  const food = st ? foodOnFile(st, s as Shipment) : s.category === "food" || s.category === "meat";
  // in bulk, the weight certificate stands where the packing list would (the file asks it in its place, B-WEIGHT): the
  // credit calls for it, never for packages a bulk cargo hasn't (manual run 18)
  return ["INV", ...(s.bulk ? ["WEIGHT" as DocType] : food ? ["PL" as DocType] : []), ...(originGroup(s.origin.country) !== "other" ? ["COO" as DocType] : []), transport, ...(termsOf(s.incoterm)?.insures === "seller" ? ["INSCERT" as DocType] : [])];
}
/** The documents a collection usually lists, or a credit may call for: the commercial set and the transport document. */
export function bankDocsFor(s: Pick<Shipment, "mode" | "incoterm" | "origin" | "billKind" | "payment" | "collection"> & { multimodal?: true }): DocType[] {
  const transport = transportDocType(s);
  // against acceptance, the draft the buyer accepts goes with the documents (URC 522 Art. 7); against payment, the sight
  // draft, where the seller drew one (a collection lists only what is on its file: bank.ts bankCalls)
  return ["INV", "PL", "COO", transport, ...(termsOf(s.incoterm)?.insures === "seller" ? ["INSCERT" as DocType] : []), ...(s.payment === "cad" ? ["BOE" as DocType] : [])];
}

export function readDocument(
  s: Shipment, type: DocType, submittedBy: string, person: string, at: string,
  opts: { flaws?: string[]; number?: string; issuer?: string; source?: Doc["source"]; extra?: Partial<Doc> } = {},
): Doc {
  // the demo's made-up documents date themselves from the file's dates, or from today while they aren't known
  const etd = s.etd ?? new Date(clock()).toISOString(), eta = s.eta ?? addDays(etd, 21);
  // the real product: the document holds what its sender stated, and nothing made up
  if (!fabricating()) {
    const rid = uid("DOC");
    return {
      id: rid, type, number: opts.number ?? "", shipment: s.id, issuer: opts.issuer ?? submittedBy, submittedBy, person, at, version: 1,
      fingerprint: digest(`${rid}|${type}|${s.id}|${at}`), source: opts.source ?? "member", date: at, ...opts.extra,
    };
  }
  const flaws = opts.flaws ?? [];
  // a document states its own lines: no stand-in marks
  const lines: Line[] = linesOf(s).map(({ estimate: _, ...l }, i) => (flaws.includes("hs") && i === 0 ? { ...l, hs: l.hs.slice(0, 10) } : l));
  const total = sumBy(lines, "value");
  const packages = sumBy(lines, "packages");
  const gross = sumBy(lines, "grossKg");
  const net = sumBy(lines, "netKg");
  const id = uid("DOC");
  const base: Doc = {
    id, type, number: opts.number ?? docNumber(s, type), shipment: s.id, issuer: opts.issuer ?? submittedBy, submittedBy, person, at, version: 1,
    fingerprint: digest(`${id}|${type}|${s.id}|${at}|${flaws.join(",")}`), source: opts.source ?? "member", date: at,
  };
  // food: the packing list gives each item's batch, production and expiry dates; the health certificate covers them
  const food = lines.map((l, i) => (isFoodBy(lineOf(l.hs)?.agencies ?? []) && !l.batch
    ? { ...l, batch: `${l.hs.slice(0, 4)}-${hash(`${l.hs}|${s.id}|${i}`).slice(-5).toUpperCase()}`, produced: addDays(etd, -30 - i * 7), expires: addDays(etd, 365 - i * 60) } : l));
  const kucasQty = lines.reduce((n, l) => n + l.qty, 0);
  // a transport document, the sea waybill as much as the bills (catalog.ts TRANSPORT_ITEMS): its vessel and voyage on one by
  // sea (SEA_BILLS), its flight on an air waybill
  if (TRANSPORT_ITEMS.includes(type))
    return { ...base, packages, grossKg: gross, consignee: flaws.includes("consignee") ? s.forwarder ?? s.exporter : s.importer, pol: leavesFrom(s), container: s.refs.container, plate: s.refs.plate, vessel: SEA_BILLS.includes(type) ? s.refs.vessel ?? VESSEL[s.id.length % VESSEL.length] : undefined, voyage: SEA_BILLS.includes(type) ? s.refs.voyage : undefined, flight: type === "AWB" ? s.refs.flight ?? "KU 382" : undefined, ...opts.extra };
  switch (type) {
    case "INV": return { ...base, currency: s.currency, incoterm: s.incoterm, lines, total, packages, grossKg: gross, netKg: net, ...(s.payment === "lc" ? { creditRef: docNumber(s, "LC") } : {}), ...opts.extra };
    case "PL": return { ...base, lines: food, packages, grossKg: flaws.includes("weight") ? gross - 360 : gross, netKg: net, ...opts.extra };
    case "HEALTH": {
      const covered = food.filter((l) => l.batch);
      return { ...base, issuingBody: FOOD_AUTHORITY[s.origin.country] ?? b("Food safety authority of the exporting country", "جهة سلامة الغذاء في بلد التصدير", "Орган безопасности пищевой продукции страны-экспортера"), verifyRef: `HC-${s.origin.country}-${hash(`${s.id}hc`).slice(-6).toUpperCase()}`,
        produced: covered.map((l) => l.produced!).sort().pop(), covers: { packages, netKg: net, batches: covered.map((l) => l.batch!) }, ...opts.extra };
    }
    case "COO": {
      // a GCC or Arab certificate, for goods of those origins, names the exporter as the producer
      const where = lines[0]?.origin ?? s.origin.country, group = originGroup(where);
      // (a GCC certificate from the State's government agency, never a chamber: UEA Art. 3.2, guide.ts cooIssuer)
      const issuer = group === "gcc" ? (where === "SA" ? b("Ministry of Industry and Mineral Resources", "وزارة الصناعة والثروة المعدنية", "Министерство промышленности и минеральных ресурсов") : b("Ministry of Commerce and Industry", "وزارة التجارة والصناعة", "Министерство торговли и промышленности"))
        : CHAMBER[where] ?? b("Chamber of commerce", "غرفة التجارة", "Торговая палата");
      return { ...base, lines, legalised: !flaws.includes("legalisation"), issuingBody: issuer,
        form: group === "other" ? "general" : group, issuedIn: where, ...(group !== "other" ? { producer: s.exporter } : {}), ...opts.extra };
    }
    case "EXPORTDECL": {
      // the exporting country's declaration: values usually free on board, so below an invoice that includes freight
      const cc = s.origin.from ?? s.origin.country, fob = sellerCarries(s.incoterm) ? 0.96 : 1;
      const out = lines.map((l) => ({ ...l, value: Math.round(l.value * fob * 100) / 100 }));
      const eu = ["ES", "DE", "IT", "FR", "NL", "BE", "PL", "PT"].includes(cc);
      const ref = hash(`${s.id}ex`).slice(-12).toUpperCase();
      return { ...base, number: eu ? `26${cc}${ref.slice(0, 4)}E${ref.slice(4)}7` : `EX-${cc}-26-${ref.slice(-8)}`, issuingBody: EXPORT_CUSTOMS[cc] ?? renderBi(msg("engine.readDocument.1", { cc: { text: land(cc) } })),
        currency: s.currency, lines: out, total: sumBy(out, "value"), packages, grossKg: gross, netKg: net, date: addDays(etd, -2), ...opts.extra };
    }
    case "KTIR": {
      const body = INSPECTION_BODY[s.origin.country] ?? "SGS";
      return { ...base, body, issuingBody: fragment(msg("engine.readDocument.2", { body: { code: `${body}` } })), inspectedAt: at,
        covers: { models: lines.map((l) => l.model).filter(Boolean) as string[], qty: kucasQty }, ter: { number: `TER-${hash(`${s.id}ter`).slice(-6).toUpperCase()}`, tested: addDays(at, -240) }, ...opts.extra };
    }
    case "GTEC": {
      const body = NOTIFIED_BODY[s.origin.country] ?? "Intertek";
      return { ...base, issuingBody: fragment(msg("engine.readDocument.3", { body: { code: `${body}` } })),
        verifyRef: `GCTS-${hash(`${s.id}gcts`).slice(-10).toUpperCase()}`, validUntil: addDays(at, 365), covers: { models: lines.map((l) => l.model).filter(Boolean) as string[] }, ...opts.extra };
    }
    case "DO": return { ...base, issuingBody: b("Nevsky Shipping Agency (shipping agent)", "Nevsky Shipping Agency (وكيل ملاحي)", "Nevsky Shipping Agency (судовой агент)"), validUntil: addDays(eta, 10), ...opts.extra };
    // the importer's copy of its credit: a little over the goods' value, shipment soon after the sailing, expiry after arrival
    case "LC": return { ...base, issuingBody: b("Severny Kapital Bank JSC", "Severny Kapital Bank JSC", "Severny Kapital Bank JSC"), currency: s.currency, total: Math.ceil((total * 1.05) / 100) * 100,
      latestShipment: addDays(etd, 2), validUntil: addDays(eta, 15), calls: bankDocsFor(s), ...opts.extra };
    // the forwarder's freight to Kuwait, in the file's currency: a share of the goods' value (illustrative)
    case "FREIGHT": return { ...base, issuingBody: b("Severny Put Logistics", "الوفرة للخدمات اللوجستية", "Severny Put Logistics"), currency: s.currency, total: Math.round(total * (s.mode === "air" ? 0.12 : 0.06)), ...opts.extra };
    case "INSCERT": case "INSPOL": return { ...base, currency: s.currency, premium: Math.round(total * 1.1 * 0.0015 * 100) / 100, ...opts.extra };
    case "ARRIVAL": {
      const boxes = (s.refs.container ?? "").split(",").filter((x) => x.trim()).length || 1;
      const fils = (parseInt(hash(s.id + "an").slice(0, 4), 16) % 40) * 250; // the agent's figure, to the fils
      return { ...base, vessel: s.refs.vessel ?? VESSEL[s.id.length % VESSEL.length], charges: 145 + boxes * 95 + fils / 1000, freeUntil: addDays(eta, 5), returnBy: addDays(eta, 14), ...opts.extra };
    }
    // the GCC declaration at the first point of entry: its duty's entitlement number, from its barcode
    case "ENTRYDECL": return { ...base, entitlement: hash(`${s.id}|entitlement`).replace(/\D/g, "").padEnd(10, "7").slice(0, 10), ...opts.extra };
    default: return { ...base, ...opts.extra };
  }
}

const VESSEL = ["COSCO Shipping Taurus", "MSC Aurora", "Al Murabba", "Maersk Kensington"];
/** Who issues food export health certificates, by exporting country. */
const FOOD_AUTHORITY: Record<string, Bi> = {
  IN: b("Export Inspection Council of India", "مجلس فحص الصادرات الهندي", "Совет по экспортной инспекции Индии"),
  SA: b("Saudi Food and Drug Authority", "الهيئة العامة للغذاء والدواء السعودية", "Управление по контролю за продуктами и лекарствами Саудовской Аравии"),
  CN: b("General Administration of Customs of China", "Federal Customs Service of Russia الصينية", "Главное таможенное управление КНР"),
  TR: b("Ministry of Agriculture and Forestry, Türkiye", "وزارة الزراعة والغابات التركية", "Министерство сельского и лесного хозяйства Турции"),
};
/** The GSO notified body that certified the models, by exporting country (demo). */
const NOTIFIED_BODY: Record<string, string> = { CN: "SGS", TR: "Intertek", ES: "Bureau Veritas", TH: "Intertek", AE: "Intertek", DE: "TÜV Rheinland" };
/** The PAI-approved body that usually inspects KUCAS goods before shipment, by exporting country (demo). */
const INSPECTION_BODY: Record<string, string> = { CN: "SGS", ES: "Bureau Veritas", TH: "Intertek", TR: "TÜV SÜD", AE: "Intertek", DE: "TÜV Rheinland" };

/**
 * The goods on a file. Opened without them (the importer doesn't have the invoice yet), they come from the
 * supplier's invoice; in the prototype, from a stand-in line built from the description and the type of goods.
 */
export function linesOf(s: Shipment): Line[] {
  if (s.lines.length || !fabricating()) return s.lines;
  return standInLines(s.id, s.goods, s.origin.country, [GOODS[s.category].line]);
}

/**
 * Goods lines for codes the importer gave when it opened the file (or the usual line for the type of goods), with
 * quantities and weights to stand in for the supplier's; the value, when the importer gave one, spread across them.
 */
export function standInLines(id: string, goods: Bi, origin: string, codes: string[], value?: number): Line[] {
  // the real product: only what the importer gave (the codes, the origin, the value spread across them)
  if (!fabricating()) return codes.map((hs, i) => ({
    // each line by its name in Kuwait's tariff; a code it doesn't hold, by the goods and its place
    desc: lineOf(hs) ? lineName(lineOf(hs)!) : codes.length > 1 ? { en: `${goods.en} (${i + 1})`, ar: `${goods.ar} (${i + 1})`, ru: `${ruOf(goods)} (${i + 1})` } : goods, hs, qty: 0, unit: "", unitPrice: 0,
    value: value ? Math.round((value / codes.length) * 100) / 100 : 0, netKg: 0, grossKg: 0, packages: 0, origin, estimate: true as const,
  }));
  return codes.map((hs, i) => {
    const h = parseInt(hash(i ? `${id}${i}` : id).slice(0, 6), 16);
    const packages = 40 + (h % 160), qty = packages * 10;
    const unitPrice = value ? Math.round((value / codes.length / qty) * 100) / 100 : 8 + (h % 40);
    const desc = codes.length > 1 ? { en: `${goods.en} (${i + 1})`, ar: `${goods.ar} (${i + 1})`, ru: `${ruOf(goods)} (${i + 1})` } : goods;
    return { desc, hs, qty, unit: "pcs", unitPrice, value: Math.round(qty * unitPrice * 100) / 100, netKg: packages * 22, grossKg: packages * 25, packages, origin, estimate: true as const };
  });
}

/** The type of goods the agencies in Kuwait's tariff point to, for a file whose codes are known. */
export function goodsOf(kw: KwLine[]): Goods {
  // the kinds the lines' approving bodies mark them as (law.ts), the most demanding first
  const kinds = new Set(kw.flatMap((l) => l.agencies.map(goodsOfNumber)));
  if (kinds.has("food")) return kw.some((l) => onList(MEAT_HS, l.code)) ? "meat" : "food";
  for (const g of ["agri", "medical", "radio", "chemicals"] as const) if (kinds.has(g)) return g;
  if (kinds.has("regulated") || kw.some((l) => l.decree !== undefined)) return "regulated";
  return "general";
}
/** The customs administration that takes export declarations, by exporting country. */
const EXPORT_CUSTOMS: Record<string, Bi> = {
  ES: b("Spanish Tax Agency, Customs (AEAT)", "الوكالة الضريبية الإسبانية، الجمارك", "Налоговое агентство Испании, таможня (AEAT)"),
  TH: b("Thai Customs Department", "إدارة الجمارك التايلاندية", "Таможенный департамент Таиланда"),
  CN: b("General Administration of Customs of China", "Federal Customs Service of Russia الصينية", "Главное таможенное управление КНР"),
  TR: b("Ministry of Trade, Customs, Türkiye", "وزارة التجارة، الجمارك، تركيا", "Министерство торговли Турции, таможня"),
  IN: b("Central Board of Indirect Taxes and Customs, India", "المجلس المركزي للضرائب غير المباشرة والجمارك، الهند", "Центральный совет по косвенным налогам и таможне Индии"),
  DE: b("German Customs (Zoll)", "الجمارك الألمانية", "Таможня Германии (Zoll)"),
  AE: b("Dubai Customs", "جمارك دبي", "Таможня Дубая"),
  SA: b("Zakat, Tax and Customs Authority, Saudi Arabia", "هيئة الزكاة والضريبة والجمارك، السعودية", "Управление по закяту, налогам и таможне Саудовской Аравии"),
};
const CHAMBER: Record<string, Bi> = {
  CN: b("CCPIT Ningbo (China Council for the Promotion of International Trade)", "المجلس الصيني لتنمية التجارة الدولية، نينغبو", "CCPIT Нинбо (Китайский совет по содействию международной торговле)"),
  IN: b("Federation of Indian Export Organisations", "اتحاد منظمات التصدير الهندية", "Федерация экспортных организаций Индии"),
  TR: b("Izmir Chamber of Commerce", "غرفة تجارة إزمير", "Торговая палата Измира"),
  AE: b("Dubai Chamber", "غرفة دبي", "Торговая палата Дубая"),
  SA: b("Federation of Saudi Chambers", "اتحاد الغرف السعودية", "Федерация торговых палат Саудовской Аравии"),
  DE: b("IHK Hamburg", "غرفة تجارة هامبورغ", "Торговая палата Гамбурга (IHK)"),
  TH: b("Board of Trade of Thailand", "مجلس التجارة التايلاندي", "Торговый совет Таиланда"),
  ES: b("Cámara de Comercio de Valencia", "غرفة تجارة فالنسيا", "Торговая палата Валенсии"),
  EG: b("Federation of Egyptian Chambers of Commerce", "الاتحاد العام للغرف التجارية المصرية", "Федерация торговых палат Египта"),
  JO: b("Amman Chamber of Industry", "غرفة صناعة عمّان", "Промышленная палата Аммана"),
  OM: b("Oman Chamber of Commerce and Industry", "غرفة تجارة وصناعة عُمان", "Торгово-промышленная палата Омана"),
};

export function docNumber(s: Shipment, type: DocType) {
  const k = s.id.slice(-4);
  // (a bill of lading, an eBL or a multimodal bill: numbered from the bill's reference, catalog.ts TITLE_BILLS)
  if (TITLE_BILLS.includes(type)) return s.refs.bl ?? `BL${k}`;
  switch (type) {
    case "INV": return s.refs.invoice ?? `${s.exporter.slice(0, 3).toUpperCase()}-INV-26-${k}`;
    case "PL": return (s.refs.invoice ?? `${s.exporter.slice(0, 3).toUpperCase()}-INV-26-${k}`).replace("INV", "PL");
    case "COO": return `CO-${s.origin.country}-26-${hash(s.id + "co").slice(-6).toUpperCase()}`;
    case "ARRIVAL": return `AN-${s.refs.bl ?? k}`;
    case "AWB": return s.refs.awb ?? `229-${k}`;
    case "CMR": return s.refs.cmr ?? `CMR-${k}`;
    case "DO": return s.refs.do ?? `DO-${s.post.slice(0, 3).toUpperCase()}-26-${k}`;
    case "PRE": return s.refs.pre ?? `PC-26-${k}`;
    case "LC": return `LC-26-QB-${hash(s.id + "lc").replace(/\D/g, "").slice(-5).padStart(5, "0")}`;
    default: return `${type}-26-${hash(s.id + type).slice(-6).toUpperCase()}`;
  }
}

/** Events are hash-chained, as in the existing ledger component. */
export function addEvent(s: Shipment, at: string, action: Bi, actor: Bi & { org?: string }, audience?: LedgerEvent["audience"], docType?: DocType) {
  const prev = s.events[s.events.length - 1]?.hash ?? "0".repeat(64);
  s.events.push({ seq: s.events.length + 1, at, action, actor: { en: actor.en, ar: actor.ar }, ...(actor.org ? { by: actor.org } : {}), hash: digest(prev + at + action.en), anchored: false, ...(audience ? { audience } : {}), ...(docType ? { docType } : {}) });
}
