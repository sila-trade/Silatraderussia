import { hasArrived } from "./arrival";
import { nameWords } from "./legal-forms";
import { countOf, counted, fragment, msg, renderBi } from "./msg";
/** "batch" or "batches" before their numbers, in both languages */
const batchWord = (n: number) => fragment(msg("word.batch", { n: { n } }));
import type { Bi, Lang } from "../i18n";
import { HOME, nextWorkingDay } from "./home";
import { modeTerms } from "./mode-words";
import { buyerPays, countryNamed } from "./places";
import { clock, demoHash, digest, eblOn, fabricating, newId } from "./env";
import { carriageBooker } from "./incoterms";
import { invoiceIsProforma, onByRail, UNION_MEMBERS, UNION_VIA_THIRD, ORIGINALS_BILLS, statedTermsWords, termsWords, docAs, dueWords, agentName, agentRole, docRef, hasAgent, overland, eblBill, HOUSE_BILLS, CARRIAGE_TYPES, TITLE_BILLS, SEA_BILLS, LADING_DOCS, transportRow, transportRowType, transportDocType, COUNTRY, DOC, docOn, type OnFile, TRANSIT_OPTIONAL, entryKind, GOODS, incotermOf, insideRules, MEAT_HS, nthOf, onList, originGroup, PAPER_TYPES, POSTS, RULES, sellerCarries, termsOf, TRANSPORT_ITEMS, VET_POSTS } from "./catalog";
import { agencyRef, atRatesOf, barredBy, DEVICE_AGENCY, DEVICE_ROW, NOT_DEVICE_ROW, dotted, saidOf, dutyLine, ftaOn, ftaRate, ftaWith, freeInEtt, hasRate, type ListedRow, type TnvedLine, type Unlisted, lineName, lineOf, nameFileGoods, type PrefGroup, goodsName, tariffLines, tariffReady, toRub, isTariffCode } from "./tariff";
import type { BlForm, BlKind, Check, ChecklistItem, Collection, Doc, DocType, Goods, ItemState, Layer, LedgerEvent, Line, Measure, Milestone, Mode, Org, Originals, Payment, Purpose, Request, Rule, Shipment, Stage, State } from "./types";
import { throughBanks } from "./types";
import { listBi, lowerFirst, noStop, listIn, ruOf, lowerFirstRu, upperFirst } from "../i18n";
import { dayStart, fmtDate, fmtMoney, fmtPriceMoney, homeDay, homeDays, minorUnits } from "../format";
import { authorityOf, batchedBy, BODY, BODY_BY_CODE, type BodyId, bodyShort, type Cite, cite, citeText, goodsOfNumber, INSTRUMENT, isFoodBy, numbersOf } from "./law";
import { customsValue } from "./value";
import { FTA_PROOF, type FtaProof } from "./regulation/fta";
import { agenciesNamed, type FileFacts, fileMeets, forLowerRate, linesMeeting, meets, namesCountry, readsLines } from "./regulation/trigger";
import { REQUIREMENTS, type Requirement } from "./regulation/requirements";
import { regsAsking, regsNamed, rowQuestion, rowsStanding } from "./regulation/rows";
import { regName } from "./conformity-words";
import { eblReady, kybStatus } from "./kyb";
import { PERIODS } from "./periods";
import { LIVE_ANIMALS, ROAD_VEHICLES, TYPE_APPROVED, UNFRIENDLY_COUNTRIES } from "./regulation/lists";
import { animalFood } from "./regulation/tests";
import { sugarCodeOn } from "./regulation/sugar";
import { arrivesOn, declarationOwed, ratesDay, validOn } from "./declared";
import { printedParty, sameCompany } from "./parties";
import { chainCheck, partsCheck, vehicleCheck } from "./road";
import { LIBRARY } from "./library";
import { spelled } from "./spell";
import { askingBank, offChecklist, refusingBank, sentBack } from "./rows";

const b = (en: string, ru?: string): Bi => ({ en, ru });

/**
 * The demo's deterministic 64-hex hash, for values the demo's documents carry (numbers, seals, references). Its first
 * characters depend only on the seed's first characters, so short codes are taken from its end. Fingerprints and the
 * history chain use `digest` (SHA-256 on the server).
 */
export const hash = demoHash;

export const DAY = 86_400_000;
export const addDays = (iso: string, days: number) => new Date(new Date(iso).getTime() + days * DAY).toISOString();

// ------------------------------------------------------------------ checklist

export function dueAt(m: Milestone, s: Pick<Shipment, "etd" | "eta" | "mode" | "freeUntil"> & Partial<Pick<Shipment, "createdAt" | "shippedAtOpening" | "storedOn">>): string | undefined {
  const t = dueBy(m, s);
  // a file opened once the goods had shipped, or arrived, has what fell due before then due the day it opened: nothing
  // is overdue from before Sila was asked (a file opened before, whose ship date then passes, has its documents late)
  return t && s.shippedAtOpening && s.createdAt && homeDay(t) < homeDay(s.createdAt) ? s.createdAt : t;
}
/**
 * A rule's item's due date: its milestone's, except the proforma invoice's, which has none under any payment: the seller
 * issues it on accepting the order, which no rule times (the owner's decision A1, 16 October). A credit's opening day
 * and a payment's validity, which the proforma states, are set from it (actions.ts paymentDates).
 */
/** When a rule's document is due on a file: as the rule says, but goods of the Union from another member state are
 * declared to no customs (Договор о ЕАЭС, прил. 18, п. 14), so what is due before the declaration is due by their
 * arrival (PS-02). */
export const ruleDue = (r: Pick<Rule, "due">, s: Pick<Shipment, "origin">): Milestone => (r.due === "before_declaration" && withinUnion(s) ? "before_arrival" : r.due);
export const ruleDueAt = (it: Pick<ChecklistItem, "type" | "due"> & Partial<Pick<ChecklistItem, "owedSince">>, s: Parameters<typeof dueAt>[1]) =>
  (it.type === "PROFORMA" ? undefined : notBefore(dueAt(it.due, s), it.owedSince));
const notBefore = (t: string | undefined, since: string | undefined) => (t && since && homeDay(t) < homeDay(since) ? since : t);
/**
 * An item asked of its sender once the file is under way (another supplier's invoice and what its goods call for, a
 * certificate moved to another supplier): as on a file opened after shipping, nothing is due from before that sender
 * was asked. Kept on the item, so that a date the file's dates set again (ruleDueAt) keeps to it.
 */
export function owedFrom(it: ChecklistItem, at: string) {
  it.owedSince = at;
  it.dueAt = notBefore(it.dueAt, at);
}
/**
 * The last day goods can wait in temporary storage: four months from the day after the customs office registered the
 * documents they were placed on storage with (ТК ЕАЭС ст. 101 п. 1), which, a term in months, ends on the same date of
 * the fourth month after, or the last day of a month without it (ст. 4 п. 3, 5), carried to the next working day where
 * that is a day off (ст. 4 п. 6). The declaration is filed before it ends (ст. 110 п. 1).
 */
export function storageEnds(storedOn: string): string {
  const [y, m, d] = homeDay(storedOn).split("-").map(Number);
  const last = new Date(Date.UTC(y, m - 1 + 5, 0)).getUTCDate();
  return `${nextWorkingDay(new Date(Date.UTC(y, m - 1 + 4, Math.min(d, last))).toISOString().slice(0, 10))}T00:00:00.000Z`;
}
function dueBy(m: Milestone, s: Pick<Shipment, "etd" | "eta" | "mode" | "freeUntil"> & Partial<Pick<Shipment, "storedOn">>): string | undefined {
  if (m === "before_shipping") return s.etd;
  // counting from the arrival, which isn't known yet
  if (!s.eta) return undefined;
  // never before the goods leave: on a short flight or drive, "two days before arrival" is before departure
  if (m === "before_arrival") { const t = addDays(s.eta, -PERIODS.beforeArrivalDays[s.mode]); return s.etd && homeDay(t) < homeDay(s.etd) ? s.etd : t; }
  // an agency releases when it decides, in its own system: Sila sets no expected day
  if (m === "before_release") return undefined;
  // (goods of the Union: by the 20th of the month after the importer takes them on its books, a day Sila doesn't know)
  if (m === "after_arrival") return undefined;
  // the law's limit is the end of temporary storage (ТК ЕАЭС ст. 101: four months from the day the warehouse's DO-1 report
  // says the goods were placed); what costs well before it is the carrier's free time, which this shipment's delivery order
  // states: the earlier of the two; until either is known, no due date
  const ends = [s.freeUntil, s.storedOn && storageEnds(s.storedOn)].filter((x): x is string => !!x);
  return ends.sort((x, y) => Date.parse(x) - Date.parse(y))[0];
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
 * The preliminary information: the carrier files it with customs before the goods reach the border (ТК ЕАЭС ст. 11), and
 * Sila records the number customs registered it under; it never holds the declaration up, and the declaration's own
 * number never stands for it (QA DCT-06).
 */
export const fromFiling = (it: Pick<ChecklistItem, "type">) => it.type === "PRE";
/**
 * Declared: the authorised signatory approved the declaration, Sila's last step on the file. The broker files it in
 * the customs system from the declaration sheet; what follows (customs' result, the duty, the release, the port) happens in the
 * systems that own it. Files recorded further along before Sila stopped there count as declared too.
 */
export const isDeclared = (s: Pick<Shipment, "declaration"> & Partial<Pick<Shipment, "origin" | "lines" | "checklist">>) =>
  ["approved", "filed", "audited", "released"].includes(s.declaration.state)
  // goods of the Union declare their import to the tax authority and report it to customs, not declare it: done once the importer's
  // заявление and its statistical form are in (ПП РФ № 891)
  || (!!s.origin && withinUnion(s as Pick<Shipment, "origin">) && !!s.checklist?.some((i) => i.type === "TAXAPP" && !i.question)
    && s.checklist.every((i) => (i.type !== "TAXAPP" && i.type !== "STATFORM") || !!i.question || !isOpen(i)));
/**
 * Goods of the Union from another member state (QA CW-06, RC-05; the owner, 8 December): shipping from a member state
 * other than Russia, not out of a free zone, whoever made them. Goods made outside the Union and released for domestic
 * consumption in a member state are goods of the Union (ТК ЕАЭС ст. 2 п. 1 пп. 47, ст. 134; Договор о ЕАЭС ст. 25 п. 1 пп. 5):
 * they move to Russia without a customs declaration and without duty (ст. 28 п. 3); their import VAT is the tax authority's
 * (приложение № 18, п. 13). Nobody is asked whether they were released: the file's own data say it, and the declaration of
 * that country, once read, can show they weren't (applyInvoice, `unreleased`): then they are imported as any foreign goods.
 */
export const withinUnion = (s: Pick<Shipment, "origin">) =>
  UNION_MEMBERS.includes(s.origin.from ?? s.origin.country) && !s.origin.freeZone && !s.origin.unreleased;
/** Goods made outside the Union that leave a member state and its customs: the ones released there for domestic consumption first. */
export const toRelease = (s: Pick<Shipment, "origin">) =>
  UNION_MEMBERS.includes(s.origin.from ?? s.origin.country) && !s.origin.freeZone && s.origin.country !== HOME.country && !UNION_MEMBERS.includes(s.origin.country);
/** Goods of the Union that reach Russia by road or rail only through a country outside it (Armenia's, through Georgia): under customs transit (ТК ЕАЭС ст. 142 п. 2 пп. 2, ст. 302 п. 3). */
export const viaThird = (s: Pick<Shipment, "mode" | "origin">) =>
  withinUnion(s) && (s.mode === "land" || s.mode === "rail") && UNION_VIA_THIRD.includes(s.origin.from ?? s.origin.country);
/** Goods under customs on the way: any but goods of the Union, or goods of the Union through a non-member state (viaThird). */
export const underCustoms = (s: Pick<Shipment, "mode" | "origin">) => !withinUnion(s) || viaThird(s);
/**
 * By road under customs transit: to a post inland, on the transit declaration from where the truck entered the Union
 * (ТК ЕАЭС ст. 142 п. 3 пп. 2), or goods of the Union through a non-member state (ст. 142 п. 2 пп. 2, ст. 302 п. 3).
 */
export const roadTransit = (s: Pick<Shipment, "mode" | "origin"> & { post?: string }) =>
  s.mode === "land" && (!!(s.post && POSTS[s.post]?.inland) || viaThird(s));
/**
 * Whether the declaration of the country the goods were released in, as read, shows release for domestic consumption
 * (procedure 40, Решение КТС № 378); undefined until one with its procedure is on the file.
 */
export const releasedAbroad = (st: Pick<State, "docs">, s: Shipment): boolean | undefined => {
  // (box 1 «ИМ 40 ЭД», box 37 «40 00 000», or the bare code: its first two digits are the procedure's)
  const p = docOf(st, s, "RELDECL")?.procedure?.replace(/\D/g, "");
  return p ? p.startsWith("40") : undefined;
};
export { declarationDueBy, declarationOwed, releasedEarly, chosenMethod, declarationOf, declStage, beingPrepared, filedInCustoms, releaseOf, disposalOf, examinationOf, dutyOf, dutyPaid, customsSide, sharedWithCustoms, customsDeclined, sharesOnAccept, reachedCustomsAt, customsReview, customsQuestions, releasesOf, reviewStale, reviewStands, reviewedInTime, reviewChanges, draftDropped } from "./declared";
export { orderOf } from "./stage";
import { dealBehind } from "./stage";

/** A rule about the goods: it reads the tariff once the codes are known, the type of goods until then. */
const aboutGoods = (r: Rule) => !!(r.when.goods || r.when.trigger || r.when.agencies || r.when.hs || r.when.conformity);
/** The day whose rates and measures apply (ТК ЕАЭС ст. 6 п. 1): the day the declaration is registered, before it the later
 * of today and the day the goods arrive (declared.ts ratesDay): an agreement's, a measure's, a list's in force. */
export const declaredOn = ratesDay;
/** What a requirement's trigger reads of the file itself: where the goods come from, how they travel. */
export const factsOf = (s: Pick<Shipment, "mode" | "origin"> & Partial<Pick<Shipment, "declaration" | "withoutPreference">> & { eta?: string; purpose?: Purpose; post?: string }): FileFacts => {
  const from = s.origin?.from ?? s.origin?.country;
  return { mode: s.mode, on: declaredOn(s), ...(s.purpose ? { purpose: s.purpose } : {}), ...(s.withoutPreference ? { unclaimed: true } : {}), ...(s.origin?.country ? { originGroup: originGroup(s.origin.country), origin: s.origin.country } : {}),
    ...(from ? { from } : {}), ...(crossed(s, from) ? { through: crossed(s, from) } : {}) };
};
/**
 * The countries goods cross between where they leave from and Russia, as far as the file shows: by road or rail, the
 * neighbour the crossing faces where it isn't the country of dispatch (Turkey's trucks through Georgia at Verkhny Lars);
 * by sea or air, none Sila can see. Unknown while a road or rail file has no crossing, or no country of dispatch.
 */
function crossed(s: Pick<Shipment, "mode"> & { post?: string }, from?: string): string[] | undefined {
  if (s.mode === "sea" || s.mode === "air") return [];
  const faces = s.post ? POSTS[s.post]?.faces : undefined;
  if (!s.post || !from) return undefined;
  return faces && faces !== from ? [faces] : [];
}
/**
 * The tariff lines that bring a goods rule in, with the agencies behind it: the rule's trigger (the requirements it is
 * built from, regulation/), or for a rule Sila's staff added, the agencies, codes and conformity list it names.
 */
function tariffMatch(r: Rule, kw: TnvedLine[], s: Pick<Shipment, "mode" | "origin" | "purpose"> & { lines?: Pick<Line, "origin">[] }) {
  if (r.when.trigger) {
    const named = agenciesNamed(r.when.trigger);
    // (each line by the origin customs declares it under, the file's while the line names none: an agreement's certificate
    // is asked for the lines the agreement's rate reaches, whatever country the file is of; L6-04)
    const origins = s.lines?.length === kw.length ? s.lines.map((l) => l.origin) : undefined;
    const factsAt = (i: number) => factsOf(origins?.[i] ? { ...s, origin: { ...s.origin, country: origins[i] } } : s);
    const lines = readsLines(r.when.trigger) ? kw.filter((l, i) => linesMeeting(r.when.trigger!, [l], factsAt(i)).length > 0) : linesMeeting(r.when.trigger, kw, factsOf(s));
    const hit = readsLines(r.when.trigger) ? lines.length > 0 : fileMeets(r.when.trigger, kw, factsOf(s)) === true;
    return { hit, agencies: [...new Set(lines.flatMap((l) => l.agencies.filter((a) => named.includes(a))))].sort((x, y) => x - y) };
  }
  const agencies = [...new Set(kw.flatMap((l) => l.agencies.filter((a) => r.when.agencies?.includes(a))))].sort((x, y) => x - y);
  const hit = agencies.length > 0 || kw.some((l) => r.when.hs?.some((p) => l.code.startsWith(p))) || (!!r.when.conformity && kw.some((l) => l.decree !== undefined));
  return { hit, agencies };
}

/**
 * Whether a rule applies to a file. `kw` is the file's goods lines in the ТН ВЭД, when every one of them is a
 * line of it: then the agencies the tariff names decide the approvals, not the type of goods the importer chose.
 */
export function ruleApplies(r: Rule, s: Pick<Shipment, "mode" | "origin" | "category" | "purpose"> & { post?: string; incoterm?: string; termsCode?: string; payment?: Payment; collection?: Collection; bulk?: true; multimodal?: true; invoiceUncertified?: true; handover?: true; parts?: Shipment["parts"]; lines?: Pick<Line, "origin">[] }, kw?: TnvedLine[]) {
  if (!r.active) return false;
  if (r.when.union !== undefined && r.when.union !== withinUnion(s)) return false;
  if (r.when.toRelease && !toRelease(s)) return false;
  if (r.when.viaThird && !viaThird(s)) return false;
  if (r.when.underCustoms && !underCustoms(s)) return false;
  if (r.when.invoiceUncertified && !s.invoiceUncertified) return false;
  if (r.when.bulk !== undefined && r.when.bulk !== !!s.bulk) return false;
  if (r.when.multimodal !== undefined && r.when.multimodal !== !!s.multimodal) return false;
  if (r.when.handover !== undefined && r.when.handover !== !!s.handover) return false;
  if (r.when.parts && !(s.parts && r.when.parts.includes(s.parts))) return false;
  if (r.when.posts && !(s.post && r.when.posts.includes(s.post))) return false;
  if (r.when.payments && !(s.payment && r.when.payments.includes(s.payment))) return false;
  if (r.when.collections && !(s.payment === "cad" && r.when.collections.includes(s.collection ?? "dp"))) return false;
  if (r.when.incoterms && !r.when.incoterms.some((t) => (s.incoterm ?? "").toUpperCase().startsWith(t))) return false;
  if (r.when.buyerPays && !buyerPays(s.incoterm, s.termsCode, r.when.buyerPays)) return false;
  if (r.when.modes && !r.when.modes.includes(s.mode)) return false;
  if (r.when.origin && originGroup(s.origin.country) !== r.when.origin) return false;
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
  // the carrier's own papers (its contracts, its vehicle's documents, the handover's power of attorney): the forwarder's
  // that organises the carriage; without one, whoever contracts the carriage under the terms (FD-01)
  if (owner === "carriage") return s.forwarder ?? carriageBooker(s);
  // the shipping agent issues the delivery order into the file; until one is known, the broker collects it
  if (owner === "agent") return s.agent ?? s.broker ?? s.importer;
  return s.broker ?? s.importer;
}

/** Finished: filed (or cancelled). A finished file is closed and archived: kept as it is, with nothing more added to it.
 * A declaration approved and not filed keeps it open: the broker may take the signature back, and a corrected document
 * comes in (ТК ЕАЭС ст. 112, 113); the file is done once its goods are released (isDone). */
export const isClosed = (s: Pick<Shipment, "declaration" | "cancelled"> & Partial<Pick<Shipment, "origin" | "lines" | "checklist">>) => !!s.cancelled || isReleased(s) || (isDeclared(s) && s.declaration.state !== "approved");
/** Released by customs: marked so on the file by the importer or its broker (the owner, 1 November), or recorded with the
 * customs system's release reference; a file from before those kept it as its declaration's state. */
export const isReleased = (s: Partial<Pick<Shipment, "declaration">>) => !!s.declaration?.release || s.declaration?.state === "released";
/**
 * The file is done: cancelled, or its goods released. Done is done for every party (the owner, 1 November: "if it
 * closes or it's done it's closed and done"): off every desk, under past files. (isClosed is narrower: the documents'
 * work is over once the declaration is approved, but the file isn't done until the goods are released.) Goods released
 * before their declaration leave it owed: the file is done once it is filed (ТК ЕАЭС ст. 120 п. 16; QA WL-05).
 */
export const isDone = (s: Pick<Shipment, "declaration" | "cancelled">) => !!s.cancelled || (isReleased(s) && !declarationOwed(s));
/** Approved by the authorised signatory (filed in the customs system from there) and not yet marked released: the file stays on
 * the importer's and the broker's desks until the importer marks its goods released (the owner, 6 November). */
export const awaitingRelease = (s: Pick<Shipment, "declaration" | "cancelled">) => !s.cancelled && (s.declaration.state === "approved" || s.declaration.state === "filed") && !s.declaration.release;
/**
 * When the file closed, from which its records are kept TRADE_RECORDS_YEARS and then destroyed (A6-08, В-38): its
 * cancellation, its goods' release, else the authorised signatory's approval of its declaration (or its filing); none
 * while it is open. The server keeps it as the file's `closed_at` (rows.ts).
 */
export const closedAt = (s: Pick<Shipment, "declaration" | "cancelled"> & Partial<Pick<Shipment, "origin" | "lines" | "checklist">>): string | undefined =>
  s.cancelled ? s.cancelled.at : isDeclared(s) ? s.declaration.release?.at ?? s.declaration.approvedAt ?? s.declaration.filedAt : undefined;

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
/** The companies a document's form can name (its consignee, its producer), as the file holds them: its parties and its
 * bank, which a bill may be made out to the order of. */
export const formParties = (st: Pick<State, "orgs">, s: Parameters<typeof partiesOf>[0] & Partial<Pick<Shipment, "bank">>) =>
  [...new Set([...partiesOf(s), ...(s.bank ? [s.bank] : [])])].map((id) => st.orgs[id]).filter((o): o is Org => !!o);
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
/** The suppliers whose side of a file `org` is on: itself, if a supplier; or those that handed it their documents. */
export const suppliersActedFor = (s: Pick<Shipment, "exporter"> & Partial<Pick<Shipment, "suppliers" | "handedTo">>, org: string): string[] =>
  suppliersOf(s).includes(org) ? [org] : [...new Set((s.handedTo ?? []).filter((h) => h.to === org).map((h) => h.from))];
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
  const mine = suppliersActedFor(s, org);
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

/** The files `org` and `partner` both stand on that are still moving (neither declared nor cancelled): a partner with one
 *  stays on `org`'s list of partners (the owner c39). */
export const openWith = (st: Pick<State, "shipments">, org: string, partner: string) =>
  st.shipments.filter((s) => partiesOf(s).includes(org) && partiesOf(s).includes(partner) && stage(s) !== "declared" && stage(s) !== "cancelled");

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
  const holds = (o: Org) => !q || [o.name.en, o.short.en, o.name.ru ?? "", o.short.ru ?? "", o.email ?? "", COUNTRY[o.country]?.en ?? o.country, COUNTRY[o.country]?.ru ?? ""].some((x) => x.toLowerCase().includes(q));
  return Object.values(st.orgs)
    .filter((o) => o.kind === "trading" && o.profile === "exporter" && !o.removed && (usual.has(o.id) || o.id === keep) && (o.id === keep || holds(o)))
    .sort((a, b) => (last.get(b.id) ?? "").localeCompare(last.get(a.id) ?? "") || a.short.en.localeCompare(b.short.en));
}

/**
 * The rules that apply at a customs post: Sila's, every one, the same at every post. Each is written from the law and
 * cites it (the documents a declaration needs are the law's and the Director General's, ТК ЕАЭС ст. 108,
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
  const kw = tariffLines(s.lines, s.unlisted);
  // one item per document: the first rule that asks it names it (two requirements answered by one certificate of analysis, say)
  const out: ChecklistItem[] = [];
  for (const r of rules) if (ruleApplies(r, s, kw) && wanted(r, s) && !out.some((i) => holds(i, r))) out.push(keyed(out, itemFor(r, s, kw)));
  return out;
}

/** The item already asks the document `r` asks: the same type, but a certificate of origin on a form of its own (CT-3, form A:
 *  one per regime the file claims, CA-01) is another document from a certificate on another form, and the importer's CITES
 *  import permit another from the exporter's CITES permit. */
// (a CITES permit per rule, and a vehicle's papers per vehicle: the onward truck's after a change of truck are its own row)
const holds = (i: Pick<ChecklistItem, "type" | "label" | "rule">, r: Pick<Rule, "id" | "type" | "label">) =>
  i.type === r.type && (r.type === "OTHER" ? i.label.en === r.label?.en : r.type === "CITES" || r.type === "VEHDOC" ? i.rule === r.id : r.type !== "COO" || !r.label || i.label.en === r.label.en || i.label.en === DOC.COO.name.en);
/** A second certificate on the file takes its rule's id in its key, so the two stay apart. */
const keyed = (items: Pick<ChecklistItem, "key">[], it: ChecklistItem): ChecklistItem => (items.some((i) => i.key === it.key) && it.rule ? { ...it, key: `${it.key}-${it.rule}` } : it);

const REQUIREMENT = new Map(REQUIREMENTS.map((q) => [q.id, q]));

/**
 * The requirements behind a goods rule that this file's goods meet: one document answers several (Rosselkhoznadzor's permit for
 * plants, animals, fish or a pesticide), and what is said of it follows the one that asks it here. None until every
 * goods line is a line of the ТН ВЭД.
 */
export function askedHere(r: Pick<Rule, "law">, s: Pick<Shipment, "lines" | "mode" | "origin"> & Partial<Pick<Shipment, "unlisted">>): Requirement[] {
  const reqs = (r.law ?? []).map((id) => REQUIREMENT.get(id)).filter((q): q is Requirement => !!q);
  if (reqs.length < 2) return reqs;
  const kw = tariffLines(s.lines, s.unlisted);
  return kw ? reqs.filter((q) => fileMeets(q.when, kw, factsOf(s)) === true) : [];
}

/**
 * The rows of the technical regulations' lists that ask this document (a certificate of conformity, a declaration) of a
 * file's goods, each with the goods' code: the rows that stand (the code settles them, or the declarant said the goods
 * are their products) of the regulations whose document in this form the goods need (regulation/rows.ts regsAsking).
 * The declarant confirms its goods are their products by sending the document, or says they aren't (actions.ts
 * notListed). `said` holds the rows the code settles that it said aren't, still on the record (the rows the code
 * doesn't settle are its questions, listQuestions).
 */
export function rowsAsking(st: Pick<State, "docs">, s: Shipment, type: DocType): { asking: { hs: string; row: ListedRow }[]; said: { hs: string; row: ListedRow; by: string; at: string }[] } {
  const doc = type === "COC" ? "certificate" : type === "DOCONF" ? "declaration" : undefined;
  if (!doc) return { asking: [], said: [] };
  const codes = [...new Set(goodsLines(st, s).map((l) => l.hs))];
  const said = (s.unlisted ?? []).flatMap((u) => { const row = u.yes ? undefined : (lineOf(u.hs)?.listed ?? []).find((x) => x.key === u.row); return row && row.doc === doc && !rowQuestion(row) ? [{ hs: u.hs, row, by: u.by, at: u.at }] : []; });
  const certified = doc === "declaration" ? certRegs(st, s) : [];
  const asking = codes.flatMap((hs) => {
    const live = saidOf(hs, lineOf(hs)?.listed ?? [], s.unlisted), regs = regsAsking(live, doc, certified);
    return rowsStanding(live).filter((row) => row.doc === doc && regs.includes(row.reg)).map((row) => ({ hs, row }));
  });
  return { asking, said };
}

/** The amount from which an import contract is registered with the authorised bank (Инструкция Банка России № 181-И, п. 4.1, 4.3, in the wording of the Указание № 6819-У). */
export const UNK_FROM_RUB = 3_000_000;
/**
 * Whether a unique contract number is in the form the bank gives it, YYMMNNNN/BBBB/FFFF/K/L (Инструкция Банка России
 * № 181-И, приложение 4, примечания, п. 1.1–1.1.4): year and month of registration (a real month, not before the month
 * the contract was signed, `contractOn`), the bank's and branch's codes, the contract's kind (any digit: mixed, agency and
 * leasing contracts have theirs) and its sign, 1 to 3.
 */
export const unkForm = (unk: string, contractOn?: string) => {
  const m = /^(\d{2})(\d{2})\d{4}\/\d{4}\/\d{4}\/\d\/[123]$/.exec(unk.trim());
  return !!m && +m[2] >= 1 && +m[2] <= 12 && (!contractOn || `${m[1]}${m[2]}` >= `${contractOn.slice(2, 4)}${contractOn.slice(5, 7)}`);
};
/**
 * The file's foreign trade contract where it is one the bank registers (181-И п. 4.1, 4.3, 5.7): its amount, or the
 * invoice's where it states none or less, 3 million roubles or more (UNK_FROM_RUB), each at the Bank of Russia's rate of
 * its own day: the contract's, the invoice's. A contract with no amount is registered once the deliveries on it reach
 * that sum (п. 5.7.4): those on the importer's files with its number and date, the invoice of each at the rate of its day,
 * said of the file that takes the sum across it and of no other (`running`); deliveries outside Sila aren't counted. With
 * the unique number it carries, if any. Undefined for a smaller one, or one in a currency without a rate.
 */
export function contractToRegister(st: Pick<State, "docs" | "shipments">, s: Shipment): { doc: string; rub: number; unk?: string; running?: true } | undefined {
  const k = docOf(st, s, "CONTRACT");
  if (!k) return undefined;
  const dayOf = (d?: Doc) => (d?.date ? homeDay(d.date) : undefined);
  const rub = (x: number | undefined, c: string | undefined, day?: string) => atRatesOf(day, () => (x && c && hasRate(c) ? toRub(x, c) : 0));
  const invoiceOf = (f: Shipment) => { const i = docOf(st, f, "INV"); return { day: dayOf(i) ?? homeDay(f.createdAt), rub: rub(i?.total, i?.currency || f.currency, dayOf(i)), at: f.createdAt, id: f.id }; };
  const of = { unk: k.unk?.trim() ? { unk: k.unk.trim() } : {} };
  if (k.total) {
    const sum = Math.max(rub(k.total, k.currency || s.currency, dayOf(k)), invoiceOf(s).rub);
    return sum >= UNK_FROM_RUB ? { doc: k.id, rub: Math.round(sum), ...of.unk } : undefined;
  }
  // (the same contract: its number and date, on the importer's files)
  const same = (f: Shipment) => { const c = docOf(st, f, "CONTRACT"); return !!c?.number?.trim() && c.number.trim().toLowerCase() === k.number?.trim().toLowerCase() && dayOf(c) === dayOf(k); };
  const mine = [invoiceOf(s), ...(k.number?.trim() ? st.shipments.filter((f) => f.id !== s.id && f.importer === s.importer && !f.cancelled && same(f)).map(invoiceOf) : [])]
    .sort((a, c) => a.day.localeCompare(c.day) || a.at.localeCompare(c.at) || a.id.localeCompare(c.id));
  const at = mine.findIndex((x) => x.id === s.id), sum = mine.slice(0, at + 1).reduce((a, x) => a + x.rub, 0);
  return sum >= UNK_FROM_RUB && sum - mine[at].rub < UNK_FROM_RUB ? { doc: k.id, rub: Math.round(sum), running: true, ...of.unk } : undefined;
}

/** An establishment's register number as written: case, spaces and dashes aside ("CN 3500/02005" is "cn-3500/02005"). */
const estKey = (x: string) => x.toUpperCase().replace(/[\s\-–—.]+/g, "");
/**
 * The exporting establishment the veterinary certificate names, against those the import permit names (Doc.establishment,
 * Doc.establishments): undefined until both give them (QA RG-09).
 */
export function establishmentOnPermit(st: Pick<State, "docs">, s: Shipment): { est: string; named: string[]; ok: boolean; docs: string[] } | undefined {
  const vet = docOf(st, s, "VET"), permit = docOf(st, s, "IMPPERMIT"), est = vet?.establishment?.trim();
  const named = (permit?.establishments ?? "").split(/[,;\n]+/).map((x) => x.trim()).filter(Boolean);
  if (!vet || !permit || !est || !named.length) return undefined;
  return { est, named, ok: named.some((x) => estKey(x) === estKey(est)), docs: [vet.id, permit.id] };
}

/** The technical regulations the certificates of conformity on a file are issued to, as each names them (Doc.regs). */
export const certRegs = (st: Pick<State, "docs">, s: Pick<Shipment, "checklist">): string[] =>
  [...new Set(s.checklist.filter((i) => i.type === "COC" && !!i.doc).flatMap((i) => regsNamed(st.docs[i.doc!]?.regs)))];

/**
 * The declaration of conformity a certificate on the file stands for (regulation/rows.ts regsAsking): it comes off,
 * while unsent, once a certificate in is issued to every regulation it was asked for, and comes back where one is
 * asked again (a corrected certificate naming fewer). Its rule's own trigger reads the goods' rows alone, so the rows
 * put it back on a change of the goods and this takes it off again, as repack does the packing list.
 */
export function recert(st: Pick<State, "docs" | "rules">, s: Shipment, rules: Rule[] = rulesAt(st)) {
  const out = { added: [] as ChecklistItem[], dropped: [] as ChecklistItem[] };
  if (isClosed(s)) return out;
  const owed = regsOnFile(st, s, "DOCONF").length > 0, it = s.checklist.find((i) => i.type === "DOCONF" && !i.question && !isAsk(i));
  if (!owed && it && certRegs(st, s).length && it.addedBy === "rules" && it.state === "to_submit" && !it.doc && !it.held) {
    s.checklist = s.checklist.filter((i) => i !== it);
    out.dropped.push(it);
  }
  const r = rules.find((x) => x.id === "G-DOCONF");
  if (owed && !it && r && ruleApplies(r, s, tariffLines(s.lines, s.unlisted)) && wanted(r, s)) { const add = itemFor(r, s); s.checklist.push(add); out.added.push(add); }
  return out;
}

/** The regulations whose document of a kind a file's goods need, in the order the lists first name them ("ТР ТС 004/2011"). */
export const regsOnFile = (st: Pick<State, "docs">, s: Shipment, type: DocType): string[] => [...new Set(rowsAsking(st, s, type).asking.map((x) => x.row.reg))];

/**
 * The rows of the technical regulations' lists the code of a file's goods doesn't settle (named «из», or of a regulation
 * whose products are what they are for: regulation/rows.ts rowQuestion), each with the goods' code and what the declarant
 * said of it, if anything: whether the goods are its products is the declarant's to say (ТК ЕАЭС ст. 84), and until it
 * says so the row asks nothing (QA RG-07).
 */
export function listQuestions(st: Pick<State, "docs">, s: Shipment): { hs: string; row: ListedRow; said?: { yes: boolean; by: string; at: string } }[] {
  return [...new Set(goodsLines(st, s).map((l) => l.hs))].flatMap((hs) => codeChoices(hs).flatMap((c) => c.rows).map((row) => {
    const u = s.unlisted?.find((x) => x.hs === hs && x.row === row.key);
    return { hs, row, ...(u ? { said: { yes: !!u.yes, by: u.by, at: u.at } } : {}) };
  }));
}

/**
 * What the goods under a code may be, where the code alone doesn't settle the documents they need: the ТН ВЭД sorts goods by
 * what they are made of, the technical regulations and the medical devices' registration by what they are for, so the
 * Commission's lists name part of a code («из») or products by their purpose (regulation/rows.ts rowQuestion), and a code
 * where devices are found holds goods that aren't (323-ФЗ ст. 38). Each choice is one document the goods would need: a
 * regulation's certificate or declaration (its rows grouped), or the registration certificate (`DEVICE_ROW`). A row whose
 * regulation and document the code asks anyway is no choice: the answer would change nothing. The declarant picks among
 * them as it picks the code (the opening form; a code added later, where it is added), and the pick decides what the file
 * asks (choicesSaid).
 */
export type CodeChoice = { key: string; reg?: string; doc: ListedRow["doc"] | "registration"; rows: ListedRow[] };
export function codeChoices(hs: string): CodeChoice[] {
  const l = lineOf(hs);
  if (!l) return [];
  // (none for a wheeled vehicle, whose conformity is its type approval; goods imported for a purpose that lifts the proof
  // are asked all the same: the purpose's conditions are the list's products', Решение Совета ЕЭК № 130, п. 6)
  const rows = onList(ROAD_VEHICLES, hs) ? [] : l.listed ?? [];
  const settled = new Set(rows.filter((r) => !rowQuestion(r)).map((r) => `${r.reg}#${r.doc}`));
  const by = new Map<string, ListedRow[]>();
  for (const r of rows.filter(rowQuestion)) { const k = `${r.reg}#${r.doc}`; if (!settled.has(k)) by.set(k, [...(by.get(k) ?? []), r]); }
  return [...[...by].map(([key, rs]): CodeChoice => ({ key, reg: rs[0].reg, doc: rs[0].doc, rows: rs })),
    ...(l.agencies.includes(DEVICE_AGENCY) ? [{ key: DEVICE_ROW, doc: "registration" as const, rows: [] }] : [])];
}
/** The pick that says the goods are none of a code's choices. */
export const NONE_CHOSEN = "none";
/** A code's choices picked, as the declarant's word on the file (Shipment.unlisted): each row of a picked choice "is", every
 * other row "isn't", and the device's yes or no; `picks` the choices' keys, or `NONE_CHOSEN` alone. */
export function choicesSaid(hs: string, picks: string[], by: string, at: string): Unlisted[] {
  return codeChoices(hs).flatMap((c) => c.key === DEVICE_ROW ? [{ hs, row: picks.includes(DEVICE_ROW) ? DEVICE_ROW : NOT_DEVICE_ROW, by, at }]
    : c.rows.map((r) => ({ hs, row: r.key, by, at, ...(picks.includes(c.key) ? { yes: true as const } : {}) })));
}
/** A code's choices as the file holds them: the keys picked (`NONE_CHOSEN` where it said none), or undefined while one is unanswered. */
export function choicesPicked(s: Pick<Shipment, "unlisted">, hs: string): string[] | undefined {
  const cs = codeChoices(hs);
  const said = (row: string) => s.unlisted?.find((u) => u.hs === hs && u.row === row);
  if (cs.some((c) => c.key === DEVICE_ROW ? !said(DEVICE_ROW) && !said(NOT_DEVICE_ROW) : c.rows.some((r) => !said(r.key)))) return undefined;
  const picks = cs.filter((c) => c.key === DEVICE_ROW ? !!said(DEVICE_ROW) : c.rows.some((r) => said(r.key)?.yes)).map((c) => c.key);
  return picks.length ? picks : [NONE_CHOSEN];
}
/** Whether every code with choices has its pick: the opening form's goods step and createShipment ask it of every code. */
export const choicesAnswered = (codes: string[], products: { hs: string; picks: string[] }[] | undefined) =>
  codes.every((hs) => !codeChoices(hs).length || validPicks(hs, products?.find((p) => p.hs === hs)?.picks));
/** Picks that say something: `NONE_CHOSEN` alone, or choices of the code. */
export const validPicks = (hs: string, picks?: string[]) => !!picks?.length && (picks.length === 1 && picks[0] === NONE_CHOSEN || picks.every((k) => codeChoices(hs).some((c) => c.key === k)));

/** The supplier's proforma or its invoice is already in (the proforma can no more be said to serve as the invoice, RL-09). */
export const saleDocIn = (s: Pick<Shipment, "checklist">) => s.checklist.some((i) => (i.type === "INV" || i.type === "PROFORMA") && !!i.doc);

/**
 * The codes of a file's goods where medical devices are found (the tariff names Roszdravnadzor for them), each with whether
 * the declarant said the goods are devices: the code is only a proxy, a device is what the goods are for (323-ФЗ ст. 38),
 * so the registration certificate is asked only once it says so (actions.ts setDevice; tariff.ts tariffLines).
 */
export function deviceQuestions(st: Pick<State, "docs">, s: Shipment): { hs: string; device: boolean; said?: true }[] {
  return [...new Set(goodsLines(st, s).map((l) => l.hs))].filter((hs) => codeChoices(hs).some((c) => c.key === DEVICE_ROW))
    .map((hs) => {
      const device = !!s.unlisted?.some((u) => u.hs === hs && u.row === DEVICE_ROW);
      // (unanswered until the declarant says yes or no: the opening form asks it with the code, codeChoices)
      return { hs, device, ...(device || s.unlisted?.some((u) => u.hs === hs && u.row === NOT_DEVICE_ROW) ? { said: true as const } : {}) };
    });
}

/**
 * The licences and approvals the importer obtains before one tariff line's goods ship (the Minister of Interior's licence
 * for weapons, the Central Bank's approval for its goods): named where the goods are picked, while the agencies have no
 * desk on Sila to show them. Each authority once.
 */
export function permitsFor(l: TnvedLine): Bi[] {
  const out = new Map<string, Bi>();
  // (the licences, permits and registrations of the bodies other than customs the line's goods may need: the lists'
  // licences name their goods in part, so the goods search names them as what the goods may need)
  for (const q of REQUIREMENTS) {
    if (q.body === "ru-fts" || !["licence", "approval", "registration"].includes(q.kind) || meets(q.when, l, {}) !== true) continue;
    const auth = authorityOf(q.body) as BodyId, n = bodyShort(BODY[auth] ? auth : q.body as BodyId);
    const was = out.get(auth);
    // (one that applies only to goods its list names by their name as well as their code, "where the goods are
    // radio-electronic means", says so: the file asks it only once the goods are said to be such, never as a permit the
    // code alone needs; audit Obs-9f, a Roskomnadzor chip on ultrasound scanners with no row behind it)
    // (and named as what it is, a listed one too: a state registration is no permit, nor is a licence or labelling;
    // the real shipments' run, «Честный знак: разрешение» on sockets)
    const listed = !!q.onList;
    if (listed && was) continue;
    const body = { body: { text: n } };
    out.set(auth, q.paper ? fragment(listed ? msg("engine.permit.paper.ifListed", { ...body, paper: { text: q.paper } }) : msg("check.place.same", { doc: { text: n }, here: { text: q.paper } }))
      : q.kind === "licence" || (was && /licence/.test(was.en)) ? fragment(msg(listed ? "engine.permit.licence.ifListed" : "engine.permit.licence", body))
      : q.kind === "registration" ? fragment(msg(listed ? "engine.permit.registration.ifListed" : "engine.permit.registration", body))
        : fragment(msg(listed ? "engine.permit.ifListed" : "engine.permit.approval", body)));
  }
  return [...out.values()];
}

/** The proforma invoice, by how the goods are paid for: what the importer does against it. */
const PROFORMA_NOTE: Partial<Record<Payment, Bi>> = {
  lc: { en: "The goods, quantities, prices, the Incoterm and the payment term: the importer applies for its letter of credit against it", ru: "Товары, количества, цены, условия поставки (Инкотермс) и условия оплаты: по нему импортер открывает аккредитив" },
  advance: { en: "The goods, quantities, prices, the Incoterm and the payment term: the importer pays in advance against it", ru: "Товары, количества, цены, условия поставки (Инкотермс) и условия оплаты: по нему импортер платит авансом" },
  // (whose terms: the sale's, these; manual run M2, F28)
  cad: { en: "The goods, quantities, prices, the Incoterm and the payment term: the documents are then collected through the banks under these terms", ru: "Товары, количества, цены, условия поставки (Инкотермс) и условия оплаты: затем документы инкассируются через банки на этих условиях" },
  open: { en: "The goods, quantities, prices, the Incoterm and the payment term: the sale's terms, on which the supplier ships and is paid later", ru: "Товары, количества, цены, условия поставки (Инкотермс) и условия оплаты: условия сделки, на которых поставщик отгружает и получает оплату позже" },
};
const SWB_NOTE: Bi = { en: "Not a document of title and not negotiable: the goods are delivered to the consignee it names, the Russian importer, without an original. Shows the on-board note", ru: "Не товарораспорядительный и не оборотный документ: товары выдаются названному в нем грузополучателю, российскому импортеру, без оригинала. Содержит отметку о погрузке на борт" };
/** A rule's note as it reads on a file: the note of the requirement its goods meet, where only one does (askedHere); the
 * proforma's, by how the file is paid for. */
// (closed with its stop, as a sentence: the notes are kept without one, and shown alone the upload form's line read "…,
// or to order and endorsed" with none; manual run 7, M106. A sentence that goes on after it drops it: plan.ts sentence)
type NoteFile = Pick<Shipment, "lines" | "mode" | "origin"> & Partial<Pick<Shipment, "payment" | "billKind" | "originals" | "incoterm">>;
export function ruleNote(r: Pick<Rule, "law" | "note"> & Partial<Pick<Rule, "id">>, s?: NoteFile, st?: Pick<State, "docs"> & Partial<Pick<State, "orgs">>): Bi {
  const n = noteOf(r, s, st), stop = (x: string) => (/[.!?]$/.test(x.trim()) ? x.trim() : `${x.trim()}.`);
  return { en: stop(n.en), ru: stop(ruOf(n)), ...(n.ru ? { ru: stop(n.ru) } : {}) };
}
// the buyer pays the carriage under the file's terms: the freight invoice's one line, on its row and under its "?"
const freightNote = (s?: Partial<Pick<Shipment, "incoterm">>): Bi | undefined => {
  const rule = incotermOf(s?.incoterm).rule;
  return rule ? renderBi(msg("rule.note.freight", { terms: { code: rule } })) : undefined;
};
function noteOf(r: Pick<Rule, "law" | "note"> & Partial<Pick<Rule, "id">>, s?: NoteFile, st?: Pick<State, "docs"> & Partial<Pick<State, "orgs">>): Bi {
  if (r.id === "P-PROFORMA" && s?.payment && PROFORMA_NOTE[s.payment]) return PROFORMA_NOTE[s.payment]!;
  // the freight invoice: why the file asks it, in one line, the rule of the sale that has the buyer pay the carriage
  // (the owner, c60)
  if (r.id === "T-FREIGHT" && freightNote(s)) return freightNote(s)!;
  // a multimodal bill's originals as this file sends them: through the banks, by courier, or surrendered at origin
  if ((r.id === "M-FBL" || r.id === "M-FBL-RAIL") && s) return renderBi(msg("rule.note.originals", { note: { text: r.note }, how: { key: originalsHow({ payment: s.payment, originals: s.originals }) }, telex: { docType: "TELEX" } }));
  // the line's release by sea against the bill this file has (guide.ts RELEASE), never "the bill of lading or the sea
  // waybill"; where the declaration is made against it, the rule's own note
  if (r.id === "M-DO" && s?.mode === "sea" && !HOME.declaration.againstOrder)
    return renderBi(s.billKind ? msg("rule.note.release", { form: { key: s.billKind === "paper" && s.originals?.how === "telex" ? "telex" : s.billKind }, doc: { docType: "BL" }, telex: { docType: "TELEX" } }) : msg("rule.note.releaseAny"), { s: s as OnFile });
  // a packing list the file keeps whatever the invoice gives (food, a credit calling for it): its reason, never the rule's
  // "not needed where the invoice gives…" (manual run 6, M83)
  const kept = r.id === "B-PL" && s && st && "id" in s ? packingKept(st, s as Shipment) : undefined;
  if (kept) return renderBi(msg("pl.noteKept", { needed: { msg: msg("pl.needed", { why: { key: kept }, credit: { docType: "LC" } }) } }));
  // (an invoice shipped in parts: its packing list gives this shipment's part, whatever the invoice gives)
  const partial = r.id === "B-PL" && s && st && "id" in s && oneDocOf(st, s as Shipment, "INV")?.partial ? "partial" : undefined;
  if (partial) return renderBi(msg("pl.noteKept", { needed: { msg: msg("pl.needed", { why: { key: partial }, credit: { docType: "LC" } }) } }));
  // a sea waybill has no originals and is never to order: the bill's note isn't its own (a line read "Shows the number
  // of originals… to order and endorsed" on a sea waybill, 7 November)
  if (r.id === "M-BL" && s?.billKind === "swb") return SWB_NOTE;
  // a bill of lading: its originals where it has paper ones, and whom it is consigned to as the file is paid (consigneeLine),
  // never "the importer or, through the banks, as the credit or the collection says"
  if (r.id === "M-BL" && s?.mode === "sea" && st?.orgs && "id" in s && "importer" in s)
    return renderBi(msg("rule.note.bill", { form: { key: s.billKind === "ebl" ? "ebl" : "paper" }, consignee: { text: consigneeLine({ docs: st.docs, orgs: st.orgs }, s as Shipment) } }));
  // a certificate or declaration of conformity: the regulations it is asked to, each in the form its own list asks (QA RG-07)
  const conf = r.id === "G-COC" ? "COC" : r.id === "G-DOCONF" ? "DOCONF" : undefined;
  const regs = conf && s && st && "id" in s ? regsOnFile(st, s as Shipment, conf) : [];
  if (regs.length) return renderBi(msg("conformity.note.regs", { note: { text: r.note }, regs: { list: regs.map((g) => ({ text: regName(g) })), join: "and" } }));
  if (!s || !r.law || r.law.length < 2) return r.note;
  const notes = [...new Map(askedHere(r, s).flatMap((q) => (q.ask ? [[q.ask.note.en, q.ask.note] as const] : []))).values()];
  return notes.length === 1 ? notes[0] : r.note;
}

/**
 * What a document good to add gets the importer, as this file has it: under customs transit by road (roadTransit), the
 * carnet's approval for carriage under seal on the transit as well, and with a forwarder, the forwarding contract among the
 * transit declaration's documents; elsewhere the rule's own line, which names no transit.
 */
export function ruleOptional(r: Pick<Rule, "optional"> & Partial<Pick<Rule, "id">>, s?: Pick<Shipment, "mode" | "origin"> & { post?: string; forwarder?: string; incoterm?: string; termsPlace?: Bi }): Bi | undefined {
  if (!r.optional || !s) return r.optional;
  // (the buyer's own cover: said from the file's terms, not the document in general; the owner, c108)
  if (r.id === "T-INSBUYER" && s.incoterm) return fragment(msg("engine.insuranceByBuyer", { terms: { text: termsWords(s) } }));
  const transit = r.id ? TRANSIT_OPTIONAL[r.id] : undefined;
  return transit && roadTransit(s) && (r.id !== "M-FWDCONTRACT" || !!s.forwarder) ? transit : r.optional;
}

/** Why a document of the sale's terms is on this file, in one line from the file: the buyer pays the freight under its
 * Incoterm, so the freight invoice proves what customs adds to the price (ТК ЕАЭС, ст. 40; the owner, c60). */
export const termsWhy = (s: Pick<Shipment, "incoterm">, it: Pick<ChecklistItem, "rule">): Bi | undefined =>
  it.rule === "T-FREIGHT" ? freightNote(s) : undefined;

/**
 * The supplier's invoices are in (every one, where the transport document covers several): until then the goods and
 * their value on the file are the importer's stand-ins. (One back for correction still states the supplier's goods;
 * what is sent on waits for its correction as any document does.)
 */
export const invoiceIn = (s: Pick<Shipment, "checklist">) => { const xs = s.checklist.filter((i) => i.type === "INV" && !i.question); return xs.some((i) => !i.part) && xs.every((i) => !!i.doc || !!i.held); };
/** A rule's document goes on the file when the law asks for it; an optional one, once the importer asked for it. */
export const wanted = (r: Rule, s: Pick<Shipment, "asked" | "checklist" | "exemptions"> & Partial<Pick<Shipment, "drawnUnder" | "proformaServes" | "payment" | "shippedAtOpening" | "supplierOff">>) => !s.exemptions?.some((x) => x.rule === r.id)
  && (!r.optional || !!s.asked?.includes(r.id) || s.checklist.some((i) => i.rule === r.id))
  // (a truck under a TIR carnet: the carnet, with the transport and commercial documents, is the transit declaration, so
  // none is asked beside it; ТК ЕАЭС ст. 105 п. 3, the rule's own note; audit R2-78)
  && !(r.id === "M-TRANSIT-ROAD" && (!!s.asked?.includes("M-TIR") || s.checklist.some((i) => i.rule === "M-TIR")))
  // (a further shipment under a credit already on another file: the sale's proforma is on that one; goods whose proforma
  // is their invoice have the one document, QA RL-09)
  && !(r.id === "P-PROFORMA" && (s.drawnUnder || s.proformaServes))
  // (on open account or by collection nothing is done against a proforma once the supplier's invoice is in: the goods
  // ship on the contract's terms, and the invoice, not the proforma, is what customs, the bank and the collection work on;
  // under a credit or paid in advance the proforma came first, what the credit was opened or the payment made against;
  // the real shipments' run: a truck's supplier was still asked for its proforma with its invoice and CMR in)
  // (nor once the deal is behind the file, opened after the goods left or with the supplier's papers in the opener's hands)
  && !(r.id === "P-PROFORMA" && (s.payment === "open" || s.payment === "cad") && (invoiceIn(s) || dealBehind(s)));

/**
 * The requirement a body may lift behind an item, where it may: every requirement asking the item's document of these
 * goods names the provision that lets its body lift it (`waivable`). None of Russia's requirements does today: the
 * lifting would be the body's decision, and the file would record it.
 */
export function exemptible(st: Pick<State, "rules">, s: Shipment, it: ChecklistItem): Requirement | undefined {
  const r = it.rule ? rulesAt(st).find((x) => x.id === it.rule) : undefined;
  const reqs = r ? askedHere(r, s) : [];
  return reqs.length && reqs.every((q) => q.waivable?.length) ? reqs[0] : undefined;
}

/** The optional documents that would help this file's goods through, not asked for yet and not sent by everyone who
 * would send one (goodToAddFrom): shown as good to add. One that is part of the route is chosen as the file opens only. */
export function goodToAdd(st: Pick<State, "rules" | "docs">, s: Shipment): Rule[] {
  // (a declared or cancelled file takes no more documents to help the goods through)
  if (s.cancelled || isDeclared(s)) return [];
  const kw = tariffLines(s.lines, s.unlisted);
  return rulesAt(st).filter((r) => r.optional && !r.atOpening && ruleApplies(r, s, kw) && !wanted(r, s) && goodToAddFrom(st, s, r).length > 0);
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


/** The agencies an approval names, a body left out where one of its own departments is named (Rosselkhoznadzor's veterinary control, for meat, not the whole service). */
const narrowest = (ns: number[]) => ns.filter((n) => !ns.some((m) => m !== n && BODY[BODY_BY_CODE[m]]?.parent === BODY_BY_CODE[n]));
const listed = (xs: string[]) => listIn(xs, "en");

/** A checklist item for a rule; the agencies the tariff names for the goods name who grants it. */
export function itemFor(r: Rule, s: Shipment, kw?: TnvedLine[]): ChecklistItem {
  // a permit or approval names the body that issues it, whatever line brought it in (Rosselkhoznadzor's permit for fish Rospotrebnadzor releases)
  const tariffed = (kw && (r.when.agencies || r.when.trigger) ? tariffMatch(r, kw, s).agencies : []).filter((n) => !r.issuer || numbersOf(r.issuer).includes(n));
  // an approval the law asks of the goods whatever their line names (weapons: Rosgvardia's permit, Federal Law
  // No. 150-FZ) names the bodies the law names too
  const byLaw = r.type === "AGENCY" && kw ? askedHere(r, s).filter((q) => !agenciesNamed(q.when).length).flatMap((q) => BODY[q.body]?.codes?.slice(0, 1) ?? []) : [];
  const agencies = narrowest([...new Set([...tariffed, ...byLaw])]).sort((x, y) => x - y);
  // a body that licenses before import gives its approval, and the importer puts it on the file; where every one the
  // goods call for is a licence, as the law names it (Rosgvardia's licence for weapons, Federal Law No.
  // 150-FZ), a licence
  const licence = r.type === "AGENCY" && agencies.length > 0 && !!kw && (() => { const qs = askedHere(r, s); return qs.length > 0 && qs.every((q) => q.kind === "licence"); })();
  const name = r.type === "AGENCY" && agencies.length
    ? licence ? { en: `Import licence from ${listed(agencies.map((a) => agencyRef(a).en))}`, ru: `Лицензия на импорт: ${listIn(agencies.map((a) => ruOf(agencyRef(a))), "ru")}` }
      : { en: `Approval from ${listed(agencies.map((a) => agencyRef(a).en))}`, ru: `Разрешение: ${listIn(agencies.map((a) => ruOf(agencyRef(a))), "ru")}` }
    // a sea waybill is not a bill of lading: the file calls it what the parties agreed (in bulk, a charter party bill)
    : (r.type === "BL" && (s.billKind === "swb" || s.bulk)) || (r.type === "INV" && invoiceIsProforma(s)) ? docOn(s, r.type)
    : r.label ?? DOC[r.type].name;
  return {
    key: r.type,
    type: r.type,
    label: name,
    owner: ownerOf(r.owner, s),
    due: ruleDue(r, s),
    dueAt: ruleDueAt({ type: r.type, due: ruleDue(r, s) }, s),
    state: "to_submit" as ItemState,
    rule: r.id,
    layer: r.layer,
    addedBy: "rules" as const,
    fromPapers: PAPER_TYPES.includes(r.type),
    ...(agencies.length ? { agencies } : {}),
  };
}

/**
 * Once every goods line on the invoice (or, before it, the codes the importer gave) is a line of the ТН ВЭД,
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
 * does (ТК ЕАЭС ст. 108: one is then asked), else as the file has it, so the duty, an anti-dumping measure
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
  const kw = tariffLines(goodsLines(st, s), s.unlisted);
  if (!kw) return;
  nameFileGoods(s, kw);
  delete s.openedGoods;
}

/**
 * Each rule's document on a file named as Sila names it now, so a name changed to the one practice uses reaches files
 * opened before the change (an agency's release keeps the agencies it names; a sea waybill its own name).
 */
export function nameItems(st: Pick<State, "rules">, s: Shipment) {
  const rules = rulesAt(st);
  for (const it of s.checklist) {
    if (it.addedBy !== "rules" || it.type === "AGENCY" || it.type === "BL") continue;
    const r = rules.find((x) => x.id === it.rule);
    // (a transport document's further invoice and packing list keep their number: "Commercial invoice 2")
    // (goods of no commercial value: their invoice is the supplier's proforma invoice for customs)
    const name = r && r.type === it.type ? (it.type === "INV" && invoiceIsProforma(s) ? docOn(s, "INV") : r.label ?? DOC[r.type].name) : undefined;
    if (name) it.label = partLabel(s, name, it.part, it.owner);
  }
}

export function retariff(st: Pick<State, "docs" | "rules">, s: Shipment, rules: Rule[] = rulesAt(st)) {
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
  const kw = tariffLines(goodsLines(st, s), s.unlisted);
  if (!kw) return out;
  nameGoods(st, s);
  s.category = goodsOf(kw);
  s.kinds = kindsOf(kw);
  const want = rules.filter((r) => aboutGoods(r) && ruleApplies(r, s, kw) && wanted(r, s));
  for (const r of want) {
    const it = s.checklist.find((i) => i.rule === r.id) ?? s.checklist.find((i) => holds(i, r));
    if (it) {
      // the agencies may be named now that the codes are known
      const fresh = itemFor(r, s, kw);
      if (it.addedBy === "rules" && JSON.stringify(fresh.agencies ?? []) !== JSON.stringify(it.agencies ?? [])) { it.agencies = fresh.agencies; it.label = fresh.label; }
      continue;
    }
    const add = keyed(s.checklist, itemFor(r, s, kw));
    s.checklist.push(add);
    out.added.push(add);
  }
  const drop = (i: ChecklistItem) => i.addedBy === "rules" && i.layer === "goods" && i.state === "to_submit" && !i.doc && !want.some((r) => r.id === i.rule);
  out.dropped = s.checklist.filter(drop);
  if (out.dropped.length) s.checklist = s.checklist.filter((i) => !drop(i));
  return out;
}

/**
 * An invoice that holds what the packing list it stands for would (ТК ЕАЭС ст. 108): each line's packages
 * and its gross and net weight, and the shipping marks. Without one of them the packing list is asked.
 */
export const detailedInvoice = (inv: Pick<Doc, "lines" | "marks">) => weighedLines(inv) && !!inv.marks?.trim();
/** Each of an invoice's lines gives its packages and its gross and net weight. */
const weighedLines = (inv: Pick<Doc, "lines">) => !!inv.lines?.length && inv.lines.every((l) => l.packages > 0 && l.grossKg > 0 && l.netKg > 0);

/**
 * Why the file still needs an invoice's packing list (the first's, or a further invoice's by its `part`), or nothing
 * where the invoice stands for it. An invoice that gives each line's packages and its gross and net weight stands for
 * it (ТК ЕАЭС ст. 108), but for food (each item's batch and expiry are read from it, ТР ТС 021/2011
 * Arts. 15 and 54), an invoice shipped in parts (its packing list gives the part this file carries) and a credit that
 * calls for one. Until the invoice is in, it is owed; goods in bulk have their weight certificate instead.
 */
export function packingListOwed(st: Pick<State, "docs">, s: Shipment, part?: number): Bi | undefined {
  if (s.bulk) return undefined;
  const at = part ? s.checklist.find((i) => i.type === "INV" && i.part === part && !i.question && !!i.doc) : undefined;
  const inv = part ? (at ? st.docs[at.doc!] : undefined) : oneDocOf(st, s, "INV");
  // asked with the invoice, as a broker asks for both (the standard set: contract, invoice, packing list, transport
  // document): the declaration states each line's packages, their kind and its gross and net weight (Instruction on the
  // goods declaration, Решение Комиссии ТС № 257, boxes 31, 35, 38), and the packing list gives them; it comes off once
  // an invoice that gives them itself is in (ТК ЕАЭС ст. 108 п. 2). It was asked only after the invoice, so a supplier
  // whose invoice gave no weights was asked twice (29 November)
  if (!inv) return keptWhy(packingKept(st, s)) ?? DECLARED_PACKING;
  if (!weighedLines(inv)) return { en: "The invoice doesn't give each line's packages and gross and net weight", ru: "В инвойсе не указаны места, вес брутто и нетто по каждой строке" };
  if (!detailedInvoice(inv)) return { en: "The invoice doesn't give the shipping marks", ru: "В инвойсе не указана маркировка" };
  if (inv.partial) return { en: "The invoice is shipped in parts: the packing list gives the part this shipment carries", ru: "Инвойс отгружается частями: упаковочный лист указывает часть, которую везет эта поставка" };
  return keptWhy(packingKept(st, s));
}
const CREDIT_KEPT: Bi = { en: "The letter of credit calls for it", ru: "Его требует аккредитив" };
const DECLARED_PACKING: Bi = { en: "The declaration states each line's packages and their kind, and its gross and net weight: the packing list gives them, unless the invoice does",
  ru: "В декларации указываются грузовые места и вид упаковки, вес брутто и нетто каждого товара: их дает упаковочный лист, если их не дает инвойс" };
const keptWhy = (kept: ReturnType<typeof packingKept>): Bi | undefined => kept === "credit" ? CREDIT_KEPT
  : kept === "food" ? { en: "The goods are food: it gives each item's batch and expiry", ru: "Товары — продовольствие: в нем указаны партия и срок годности каждой позиции" } : undefined;

/**
 * Whether only the letter of credit asks for a document of this kind on the file: its row is the credit's, and nothing
 * else asks for it. The credit's row stands for customs' too where both ask for the same kind (repack and reorigin add
 * no second one): the packing list an invoice doesn't stand in for, the certificate of origin for an invoice that
 * doesn't certify the origin (ТК ЕАЭС ст. 108). What only the credit asks for goes to the bank alone; the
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
 * and expiry, ТР ТС 021/2011). What the invoice form tells its sender, too.
 */
export function packingKept(st: Pick<State, "docs">, s: Shipment): "credit" | "food" | undefined {
  if (creditDoc(st, s)?.calls?.includes("PL")) return "credit";
  if (foodOnFile(st, s)) return "food";
  return undefined;
}
/** The file's goods are food: by their lines in the ТН ВЭД (isFoodLine: the food authority's, or food of animal origin
 * under veterinary control, fish among them; manual run 06, frozen salmon let the invoice stand in for the packing list,
 * and the batch its veterinary certificate is matched to went unasked), or by the type of goods until those are known. */
const foodOnFile = (st: Pick<State, "docs">, s: Shipment) => { const goods = goodsLines(st, s); return tariffLines(goods, s.unlisted) ? goods.some((l) => isFoodLine(l.hs)) : s.category === "food" || s.category === "meat"; };


/**
 * The file's packing lists follow packingListOwed, each invoice's its own: the rules' item comes off while unsent once
 * the invoice stands for it, and comes back where it is owed again (a corrected invoice without the detail, food, a
 * credit calling for it), owed by whoever owes the invoice. Before the declaration only. Returns what changed.
 */
export function repack(st: Pick<State, "docs" | "rules">, s: Shipment, rules: Rule[] = rulesAt(st)) {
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
 * (ТК ЕАЭС ст. 108: the detailed original invoice, certified by the exporter, states the origin).
 */
export const statesOrigin = (d?: Pick<Doc, "lines">) => !(d?.lines ?? []).some((l) => !l.origin);

/**
 * A document a party asked for on the file (Request a document) is between the company that asked and the company asked
 * (the owner, 1 November 2026): nobody else sees it or is sent it, the importer included where it is neither, and it
 * stands for none of the documents the file's rules ask, which the declaration and the checks read (the asker gets its
 * own copy: it asks again where it wouldn't get the file's).
 */
export const isAsk = (i: Pick<ChecklistItem, "addedBy" | "question">) => i.addedBy === "asked" && !i.question;
/** A row customs or an agency asked for before the declaration (askDocuments): its question to the importer's side, answered to
 * it, never one of the documents the declaration is made from (ТК ЕАЭС ст. 108, 325). */
export const askedByOrgan = (i: Pick<ChecklistItem, "addedBy" | "question">) => i.addedBy === "customs" && !!i.question;
/**
 * A checklist row the declaration is made from: not the letter of credit's or the bank's papers the importer's bank asked
 * for (between them), an ask or an organ's question, the delivery order (what the declaration is filed against, after
 * arrival, unless sent back: ТК ЕАЭС ст. 104), a bank's refusal of a document in the seller's presentation (the sale's
 * matter, not customs'), or the appointment (signed in Sila). The broker's approval waits on these (procedure.ts
 * approveBlockers), and so does its lead (workflow/acts.ts leadAct).
 */
export const declaredFromRow = (it: ChecklistItem) => !askingBank(it) && !isAsk(it) && !askedByOrgan(it) && (it.type !== "DO" || sentBack(it))
  && !(refusingBank(it) && sentBack(it)) && it.type !== "MANDATE";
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

/** The file's invoices in that don't give each line's origin (ТК ЕАЭС ст. 108). */
export const uncertifiedInvoices = (st: Pick<State, "docs">, s: Shipment) =>
  s.checklist.filter((i) => i.type === "INV" && !i.question && !isAsk(i) && !!i.doc && !!st.docs[i.doc] && !statesOrigin(st.docs[i.doc]));

/** The file's rows asked for the tariff preference or an agreement's rate (a certificate on form A, an agreement's
 * certificate, the documents of direct delivery): what declaring without them sets aside (RA-163). */
export function preferenceRows(st: Pick<State, "rules">, s: Shipment): ChecklistItem[] {
  const rules = rulesAt(st);
  return s.checklist.filter((i) => { const t = rules.find((r) => r.id === i.rule)?.when.trigger; return !!t && forLowerRate(t); });
}

/**
 * The certificate of origin follows each invoice as its packing list does (repack): of goods from outside the EAEU, an
 * invoice that doesn't give each line's origin doesn't stand for it,
 * so one is asked of that invoice's sender once it is in (O-COO-INV), and comes off while unsent once a corrected
 * invoice does. Another certificate for that invoice (one for the tariff preference, Rosselkhoznadzor's, the credit's, one a party asked for)
 * answers it already. Before the declaration only. Returns what changed.
 */
export function reorigin(st: Pick<State, "docs" | "rules">, s: Shipment, rules: Rule[] = rulesAt(st)) {
  const out = { added: [] as ChecklistItem[], dropped: [] as ChecklistItem[], under: [] as ChecklistItem[], over: [] as ChecklistItem[] };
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
  // (a consignment under a free trade agreement within the value it takes no proof of origin on: the agreement's
  // certificate comes off while unsent, and back once the invoice is over it; QA DOP-06)
  const cc = s.origin.country, ftaRule = cc && FTA_PROOF[cc]?.none ? rules.find((x) => x.id === `O-COO-${cc}`) : undefined;
  if (ftaRule) {
    const it = s.checklist.find((i) => i.type === "COO" && !i.part && !i.question && !isAsk(i) && holds(i, ftaRule));
    if (it && it.rule === ftaRule.id && it.addedBy === "rules" && it.state === "to_submit" && !it.doc && !it.held && noProofNeeded(st, s, cc!)) {
      s.checklist = s.checklist.filter((i) => i !== it);
      out.under.push(it);
    } else if (!it && !noProofNeeded(st, s, cc!) && ruleApplies(ftaRule, s) && wanted(ftaRule, s)) {
      const add = keyed(s.checklist, itemFor(ftaRule, s));
      s.checklist.push(add);
      out.over.push(add);
    }
  }
  return out;
}

/**
 * The documents the delivery terms call for (the freight invoice under E and F terms): added when the terms come to call
 * for one, and dropped while still unsent when they no longer do. Before the declaration only.
 */
export function reterms(st: Pick<State, "rules">, s: Shipment, rules: Rule[] = rulesAt(st)) {
  return relayer(s, "terms", rules);
}
/** The payment's rules again, once the importer changes how the goods are paid (the credit's or the collection's papers). */
export const repay = (st: Pick<State, "rules">, s: Shipment, rules: Rule[] = rulesAt(st)) => relayer(s, "payment", rules);
/**
 * The rules of how the goods travel and where they come from again, once that changed (the mode, bulk on a chartered
 * vessel, one multimodal bill by road, the country of origin): what now applies is added, one document per kind as when
 * the file was opened; what no longer does and nobody has sent leaves; what stays takes the name the carriage gives it
 * now (a charter party bill of lading, in bulk). Before the declaration only.
 */
export function recarry(st: Pick<State, "docs" | "rules">, s: Shipment, rules: Rule[] = rulesAt(st)) {
  const out = { added: [] as ChecklistItem[], dropped: [] as ChecklistItem[] };
  if (isClosed(s)) return out;
  const layers: Rule["layer"][] = ["baseline", "mode", "origin"];
  // (the packing list only while owed: an invoice giving each line's packages and weights stands for it, repack)
  const want = rules.filter((r) => layers.includes(r.layer) && ruleApplies(r, s) && wanted(r, s) && !(r.type === "PL" && r.layer === "baseline" && !packingListOwed(st, s)));
  const drop = (i: ChecklistItem) => i.addedBy === "rules" && !!i.layer && layers.includes(i.layer) && i.state === "to_submit" && !i.doc && !want.some((r) => r.id === i.rule);
  out.dropped = s.checklist.filter(drop);
  if (out.dropped.length) s.checklist = s.checklist.filter((i) => !drop(i));
  for (const r of want) if (!s.checklist.some((i) => i.rule === r.id || holds(i, r))) { const it = keyed(s.checklist, itemFor(r, s)); s.checklist.push(it); out.added.push(it); }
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
  // (with the payment, what any layer asks by payment: the sale's contract, which goods of no commercial value don't have)
  const ours = (r: Rule) => r.layer === layer || (layer === "payment" && !!r.when.payments);
  const want = rules.filter((r) => ours(r) && ruleApplies(r, s) && wanted(r, s));
  for (const r of want) if (!s.checklist.some((i) => i.rule === r.id)) { const it = itemFor(r, s); s.checklist.push(it); out.added.push(it); }
  const byPayment = new Set(rules.filter(ours).map((r) => r.id));
  const drop = (i: ChecklistItem) => i.addedBy === "rules" && (i.layer === layer || byPayment.has(i.rule ?? "")) && i.state === "to_submit" && !i.doc && !want.some((r) => r.id === i.rule);
  out.dropped = s.checklist.filter(drop);
  if (out.dropped.length) s.checklist = s.checklist.filter((i) => !drop(i));
  return out;
}

/** A rule in a stable form, whatever order its keys came in (a rule read back from the database comes reordered). */
export const canonRule = (r: Omit<Rule, "active">) =>
  JSON.stringify(r, (_, v) => (v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([p], [q]) => (p < q ? -1 : p > q ? 1 : 0))) : v));

/**
 * The rules changed: a running file takes the change
 * where nothing happened yet on the step it changes. A document the rules now ask for and didn't is added, unless the
 * declaration is approved; one they no longer ask for leaves while nothing was sent for it; one whose rule changed
 * takes its new name, owner and due while its document isn't in. `before` is the rules as the file's post had them.
 */
export function rerule(st: Pick<State, "docs" | "rules">, s: Shipment, before: Rule[], after: Rule[] = rulesAt(st)) {
  const out = { added: [] as ChecklistItem[], dropped: [] as ChecklistItem[], changed: [] as { it: ChecklistItem; was: ChecklistItem }[] };
  if (isClosed(s)) return out;
  const kw = tariffLines(goodsLines(st, s), s.unlisted);
  const asks = (rules: Rule[]) => new Map(rules.filter((r) => ruleApplies(r, s, kw) && wanted(r, s)).map((r) => [r.id, r]));
  const was = asks(before), now = asks(after);
  const text = (r: Rule) => { const { active: _, ...x } = r; return canonRule(x); };
  // one item per document: the first rule that asks it names it, as when the file was opened
  for (const r of now.values()) if (!was.has(r.id) && !s.checklist.some((i) => holds(i, r))) { const it = keyed(s.checklist, itemFor(r, s, kw)); s.checklist.push(it); out.added.push(it); }
  // an item whose own rule changed, was turned off or retired, while its document isn't in
  const prior = new Map(before.map((r) => [r.id, r])), later = new Map(after.map((r) => [r.id, r]));
  const moved = (id: string) => { const x = prior.get(id), y = later.get(id); return (!!x || !!y) && (!x || !y || x.active !== y.active || text(x) !== text(y)); };
  for (const it of [...s.checklist]) {
    if (it.addedBy !== "rules" || !it.rule || it.state !== "to_submit" || it.doc || !moved(it.rule)) continue;
    // another rule still asking the same document keeps it, under its own name
    const next = now.get(it.rule) ?? [...now.values()].find((r) => holds(it, r));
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
export const byArrival = <T extends { eta?: string }>(files: T[]) => [...files].sort((a, b) => cmpDate(a.eta ? homeDay(a.eta) : undefined, b.eta ? homeDay(b.eta) : undefined));
/** Overdue from the day after it was due, in Russia: due today is due all day. */
/**
 * An item's deadline as it stands: a document sent back for correction once its deadline had passed has none of it left,
 * the correction being asked from that day (manual run E1: "Due 28 Oct 2026 · 20 days ago" under an invoice the broker
 * returned that day, read as twenty days late).
 */
export const dueOf = (it: Pick<ChecklistItem, "dueAt" | "state" | "returnedAt"> | undefined) =>
  !it || (it.state === "needs_correction" && it.returnedAt && it.dueAt && homeDay(it.returnedAt) > homeDay(it.dueAt)) ? undefined : it.dueAt;
/** It had a deadline, which no longer applies: sent back for correction once it had passed. */
export const deadlineLapsed = (it: Pick<ChecklistItem, "dueAt" | "state" | "returnedAt">) => !!it.dueAt && !dueOf(it);
export const isOverdue = (it: ChecklistItem, now: number) => { const due = dueOf(it); return (it.state === "to_submit" || it.state === "needs_correction") && !!due && homeDay(due) < homeDay(now); };
export const isOpen = (it: ChecklistItem) => it.state === "to_submit" || it.state === "needs_correction";
/** An open row with no document on it and no question pending: one still to fill. */
export const toFill = (it: ChecklistItem) => isOpen(it) && !it.doc && !it.question;
/**
 * The moment a document is due by has passed while it is still owed, with no day of its own: a document a party asked for
 * once the goods had arrived is needed now, never "before arrival" (manual run E1 again: a broker's request for a packing
 * list, the day the goods arrived, read "Due before the goods arrive" and "Before arrival" on the supplier's link).
 */
export const momentPassed = (s: Shipment, m: Milestone | undefined, now: number = clock()) =>
  m === "before_shipping" ? shippedBy(s, now) : m === "before_arrival" ? hasArrived(s, now) : m === "before_declaration" ? isDeclared(s) : m === "before_release" ? isReleased(s) : false;
/** A row's deadline as a label: its milestone, or "Needed now" once that moment passed with the document still owed. */
export const rowDueWords = (s: Shipment, it: ChecklistItem, now: number = clock()): Bi | undefined =>
  isOpen(it) && !dueOf(it) && momentPassed(s, it.due, now) ? b("Needed now", "Нужно сейчас") : dueWords(it);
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
  return row ? !!row.doc || !isOpen(row) : !!s.etd && homeDay(s.etd) <= homeDay(now);
};
export const progress = (s: Shipment) => ({ done: s.checklist.filter((i) => i.state === "checked").length, total: s.checklist.length });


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
 * Documents made from another one on the file: the the technical regulations certificate is applied for with the exporter's inspection
 * report, Rospotrebnadzor's food release with the exporting country's health certificate, the chemicals approval with the
 * safety data sheets.
 */
// (the importer applies for its credit, or pays in advance, against the seller's proforma; where the deal has one, Rosselkhoznadzor's
// import permit is applied for with it too)
// (the exporting country's phytosanitary or veterinary certificate is issued to the conditions of Rosselkhoznadzor's import permit,
// where the goods need one, before they ship: Решение КТС № 317, the regulation on veterinary control; Federal Law
// No. 206-FZ on plant quarantine)
export const MADE_FROM: Partial<Record<DocType, DocType>> = { LC: "PROFORMA", SETTLE: "PROFORMA", IMPPERMIT: "PROFORMA", PHYTO: "IMPPERMIT", VET: "IMPPERMIT" };
/** The item this one is made from, while that one isn't in yet. */
export function waitsFor(it: ChecklistItem, s: { checklist?: ChecklistItem[] }): ChecklistItem | undefined {
  const t = MADE_FROM[it.type];
  const pre = t ? s.checklist?.find((i) => i.type === t) : undefined;
  return pre && isOpen(pre) ? pre : undefined;
}
type When = Pick<Shipment, "etd" | "eta" | "mode"> & Partial<Pick<Shipment, "bankRelease" | "originals" | "guarantee" | "billKind" | "payment" | "multimodal" | "importer">> & { checklist?: ChecklistItem[]; declaration?: Shipment["declaration"]; bankHold?: Shipment["bankHold"] };
/** Open, and something can be done about it now (a correction always can). */
export const isActionable = (it: ChecklistItem, s: When, now: number) => {
  if (!isOpen(it)) return false;
  if (it.state === "needs_correction") return true;
  if (waitsFor(it, s)) return false;
  // what the carrier gives with the goods comes once they've arrived: not before their arrival is known
  if (ON_ARRIVAL.includes(it.type) && (!s.eta || homeDay(now) < homeDay(s.eta))) return false;
  // and the delivery order against the transport document, and on the bank's release where they are consigned to a bank
  if (it.type === "DO" && s.checklist?.some((i) => TRANSPORT.includes(i.type) && isOpen(i) && !i.doc)) return false;
  if (it.type === "DO" && heldByBank(s)) return false;
  // and, outside the banks, on an original bill in the importer's hands (or the bank's shipping guarantee in its place)
  if (it.type === "DO" && billsAwaited(s)) return false;
  // and never once customs released the goods: the file's work ends there (the owner, 21 December 2026)
  if (noLongerAsked(it, s)) return false;
  // the contract with its specification for the goods shipped: once the supplier's invoice states them (the importer
  // holds its own contract, whoever holds the shipping documents; while a bank stands between, its step leads)
  if (it.type === "CONTRACT" && it.owner === s.importer && s.checklist?.some((i) => i.type === "INV" && isOpen(i))) return false;
  // the freight invoice follows the booking: once the transport document is issued
  if (it.type === "FREIGHT" && s.checklist?.some((i) => TRANSPORT.includes(i.type) && isOpen(i))) return false;
  // under one multimodal bill from outside the EAEU, the declaration at the first EAEU port the goods enter follows them
  // there: once the bill is in and they have sailed (ТК ЕАЭС ст. 142–144). Goods a seller in the EAEU sends
  // from its stock entered before the sale: their declaration is made already
  if (it.type === "ENTRYDECL" && s.multimodal && (s.checklist?.some((i) => TRANSPORT.includes(i.type) && isOpen(i)) || (!!s.etd && homeDay(now) < homeDay(s.etd)))) return false;
  // what follows the declaration (an agency's release, a land pre-clearance) is in other systems: never Sila's to ask
  if (gateOf(it) === "release" || fromFiling(it)) return false;
  const from = availableFrom(it, s);
  return !from || new Date(from).getTime() <= now;
};
/** Open, but its time hasn't come (the delivery order before arrival, a certificate before the report it is made from). */
/** A document the file no longer asks: the delivery order once customs released the goods (the owner, 21 December
 * 2026: the file's work ends at release; the line hands it over at its counter, outside Sila). Neither due nor later. */
export const noLongerAsked = (it: Pick<ChecklistItem, "type">, s: Partial<Pick<Shipment, "declaration">>) => it.type === "DO" && isReleased(s);
export const isLater = (it: ChecklistItem, s: When, now: number) => isOpen(it) && !isActionable(it, s, now) && !noLongerAsked(it, s);
/** Due within a week, or overdue: worth a reminder. */
/** The notice customs had of a file: whole Moscow days from the day it reached the post (or was shared with it) to the
 * arrival day; undefined while the arrival date isn't known. The officer's card, the notice signal and the monthly brief
 * each counted it from raw hours, so a file that reached the post at 02:00 on its arrival day read "None" beside "sent
 * that day" (the review of 10 November). */
export const noticeDays = (s: Pick<Shipment, "eta" | "customs" | "createdAt">): number | undefined =>
  s.eta ? homeDays(s.eta, s.customs.reachedAt ?? s.customs.sharedAt ?? s.createdAt) : undefined;
export const isDueSoon = (it: ChecklistItem, now: number) => { const due = dueOf(it); return !!due && homeDays(due, now) < PERIODS.remindWithinDays; };
/** Everything this organisation can act on now, across every file. */
export const owedNow = (shipments: Shipment[], org: string, now: number) =>
  shipments.flatMap((s) => s.checklist.filter((i) => i.owner === org && isActionable(i, s, now)).map((it) => ({ s, it })));

/** What the importer's bank asked it for, and a document the importer's side asked for beyond the law's: never what the
 * declaration is made from. */
/** A document asked between the sale's parties, beyond what the law asks (by a party, or the deal's terms): the
 * declaration is made without it (preparable; the trade's order of the seller's documents, workflow/trace.ts). */
export const betweenTheSale = (i: Pick<ChecklistItem, "askedBy" | "addedBy">) => !!i.askedBy || i.addedBy === "terms" || i.addedBy === "asked";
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
  if (s.checklist.every((i) => i.state === "checked" || !madeFrom(i))) return "ready";
  return "collecting";
}

/**
 * A row the declaration is made from: not an agency's release, which follows the declaration, nor the preliminary
 * information the carrier files, nor what the importer's bank asked of it or a body asked by question. The delivery
 * order is one, filed with the declaration where the post takes it (ТК ЕАЭС ст. 108), but is issued only once the goods
 * are in: `preparable` and the readiness by arrival (readiness.ts) leave it out.
 */
export const madeFrom = (i: ChecklistItem) => gateOf(i) !== "release" && !fromFiling(i) && !betweenTheSale(i) && !askedByOrgan(i);

/**
 * Everything the declaration is made from is in: the broker prepares it. By sea and air the customs system takes it only after
 * arrival, against the delivery order the shipping agent issues then (ТК ЕАЭС ст. 88–89, 98): the
 * declaration is prepared without it, before the goods arrive, and approved and filed once it is in.
 */
export function preparable(s: Shipment): boolean {
  const k = stage(s);
  if (k === "ready") return true;
  if (k !== "collecting" || s.openElsewhere || s.checklist.some((i) => i.held && i.type !== "DO")) return false;
  return s.checklist.every((i) => i.type === "DO" || i.state === "checked" || !madeFrom(i));
}

// ------------------------------------------------------------------ checks (07 §5.3)

const TRANSPORT = TRANSPORT_ITEMS;
// (a figure as each language groups it: "38,456", "38 456"; the Russian half of a sentence passes "ru")
const fmt = (n: number, lang: Lang = "en") => n.toLocaleString(HOME.locale[lang]);

/**
 * A bill of lading made out to order: the one transport document that passes by endorsement and carries title, by sea
 * or as the multimodal bill from origin (catalog TITLE_BILLS, the set originals.ts sends). A sea waybill (or a bill the
 * parties chose as one), an air waybill and a road or rail consignment note don't.
 */
export const orderBill = (tr: Pick<Doc, "type" | "ebl">, s: Pick<Shipment, "billKind">) =>
  TITLE_BILLS.includes(tr.type) && s.billKind !== "swb" && (!tr.ebl || tr.ebl.form === "to_order");

/**
 * The original bill handed in for the delivery order is endorsed: a bill of lading made out to order passes by
 * endorsement; a straight bill, made out to a named consignee, is handed in by that consignee as it is (КТМ РФ ст. 146,
 * 148; audit R2-46, where a named bill read «с индоссаментом импортера» in four places). A sea waybill has no original.
 */
export function endorsedOnHandIn(st: Partial<Pick<State, "docs">>, s: Pick<Shipment, "bl" | "billKind">): boolean {
  if (s.billKind === "swb") return false;
  const tr = s.bl?.doc ? st.docs?.[s.bl.doc] : undefined;
  return tr?.ebl ? tr.ebl.form === "to_order" : s.bl?.toOrder !== false;
}
/** The key the sentences on handing in an original choose by (msg-catalogue: `endorsed`). */
export const endorsedKey = (st: Partial<Pick<State, "docs">>, s: Pick<Shipment, "bl" | "billKind">) => ({ key: endorsedOnHandIn(st, s) ? "yes" : "other" });

/** The bank behind the file's letter of credit: the bank that sent the credit into the file. */
/**
 * The importer's bank on a file paid through the banks: the one it named, or under a credit the bank that uploaded the
 * credit. A bill of lading may be made out to its order.
 */
export const creditBank = (st: Pick<State, "docs" | "orgs">, s: Shipment): string | undefined => {
  if (!throughBanks(s)) return undefined;
  if (s.bank && st.orgs[s.bank]?.kind === "bank") return s.bank;
  const by = s.payment === "lc" ? docOf(st, s, "LC")?.submittedBy : undefined;
  return by && st.orgs[by]?.kind === "bank" ? by : undefined;
};

/**
 * Whom the file's transport document is consigned to, as its payment terms make it (TRADE-FLOWS §5): under a credit, to
 * the order of the issuing bank, or consigned to it by air and road (the credit says which); under a collection, a bill
 * to the shipper's order endorsed in blank, and by air or road the importer, or the collecting bank only where it
 * agreed (URC 522, Art. 10(a)); otherwise the importer, the licence holder (a bill may also be made out to order).
 */
export function consigneeLine(st: Pick<State, "docs" | "orgs">, s: Shipment): Bi {
  const imp = st.orgs[s.importer]?.short ?? spelled(b("the importer", "импортер"));
  const bank = creditBank(st, s), bn = bank ? st.orgs[bank]?.short : undefined;
  const bill = s.mode === "sea" && s.billKind !== "swb";
  const named = { has: { key: bn ? "yes" : "no" }, bank: { text: bn ?? { en: "", ru: "" } } };
  if (s.payment === "lc") return spelled(renderBi(bill ? msg("guideRules.consigneeLine.lcBill", named) : msg("guideRules.consigneeLine.lcNamed", { ...named, imp: { text: imp } })));
  if (s.payment === "cad") return bill
    ? spelled(b("Consignee: to the shipper's order, endorsed in blank, so the bill passes through the banks", "Грузополучатель: приказу грузоотправителя, с бланковым индоссаментом, чтобы коносамент прошел через банки"))
    : spelled(renderBi(msg("guideRules.consigneeLine.1", { imp: { text: imp } })));
  return bill
    ? spelled(renderBi(msg("guideRules.consigneeLine.2", { imp: { text: imp } })))
    : spelled(renderBi(msg("guideRules.consigneeLine.3", { imp: { text: imp } })));
}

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

/**
 * The importer's contract with this file's supplier as it stands on an earlier file of the importer's: the latest of them
 * not run out by today. The contract is the deal's, not the consignment's: it stands for every file under it, so the
 * importer isn't asked to find it again (QA RL-09).
 */
export function earlierContract(st: Pick<State, "docs" | "shipments">, s: Pick<Shipment, "id" | "importer" | "exporter">): Doc | undefined {
  const today = homeDay(clock());
  return st.shipments.filter((o) => o.id !== s.id && o.importer === s.importer && o.exporter === s.exporter)
    .flatMap((o) => o.checklist.filter((i) => i.type === "CONTRACT" && !!i.doc && !i.question && !isAsk(i)).map((i) => st.docs[i.doc!]))
    .filter((d): d is Doc => !!d && !!d.number?.trim() && (!d.validUntil || homeDay(d.validUntil) >= today))
    .sort((a, c) => c.at.localeCompare(a.at))[0];
}

/** The file's transport document, from its row (catalog transportRow), else from the type its mode asks. */
export const transportDoc = (st: Pick<State, "docs"> & Partial<Pick<State, "papers">>, s: Shipment) => docOf(st, s, transportRow(s)?.type ?? transportRowType(s));
/** The vessel the goods arrive on, as the declaration states it: the one the line's agent names on its delivery order,
 * the goods transshipped onto it on the way; else the bill's (QA CF-08). */
export function arrivalVessel(st: Pick<State, "docs"> & Partial<Pick<State, "papers">>, s: Shipment): { vessel?: string; voyage?: string; doc?: Doc } {
  const order = docOf(st, s, "DO");
  if (order?.vessel?.trim()) return { vessel: order.vessel, voyage: order.voyage, doc: order };
  const tr = transportDoc(st, s);
  return { vessel: tr?.vessel, voyage: tr?.voyage, doc: tr };
}

/** Where an invoice's goods start among the file's lines: after each earlier invoice's (the goods the importer gave when
 *  opening the file standing for an invoice not in yet, by its part: Line.part, the first's carry none). */
export function partStart(st: Pick<State, "docs">, s: Shipment, part: number): number {
  const est = (s.opened ?? s.lines).filter((l) => l.estimate);
  return s.checklist.filter((i) => i.type === "INV" && !i.question && (i.part ?? 1) < part)
    .reduce((n, i) => n + (i.doc ? st.docs[i.doc]?.lines?.length ?? 0 : est.filter((l) => (l.part ?? 1) === (i.part ?? 1)).length), 0);
}

/**
 * The file's code from the ТН ВЭД for each line of a document, in its order: the file's goods line at the same place.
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
 * line at its place; else, for a code that isn't one of Russia's lines (shorter, or the supplier's own country's twelve
 * digits), the one code the file has under its heading. Manual run E1: the form named the file's code under line 1 and
 * asked line 2, the same tiles, for the ТН ВЭД's ten digits, though the server gave it the file's code.
 */
export function fileCodeAt(fileCodes: string[], codes: string[], i: number, hs: string): string | undefined {
  // (a line that prints one of the file's codes, or a heading only one of them is under, is that goods line's, wherever it
  // stands: a supplier's invoice lists each model apart and two invoices share one file's lines, so its second line is no
  // file's second line; the real shipments' run, a socket told the file declares a bakery's machine)
  if (isTariffCode(hs) && codes.includes(hs)) return hs;
  if (/^\d{6}/.test(hs) && codes[i]?.slice(0, 6) !== hs.slice(0, 6)) {
    const under = [...new Set(fileCodes.filter((x) => isTariffCode(x) && x.slice(0, 6) === hs.slice(0, 6)))];
    if (under.length === 1 && codes.includes(under[0])) return under[0];
  }
  // (else the line at its place: one whose code is misread or left off)
  if (codes[i]) return codes[i];
  // (a line the document leaves uncoded, where the file's goods all take one code: that code, the document's lines being
  // that one line's models, classification being the declarant's and never the supplier's to invent; a supplier's invoice
  // of seven models of one water heater prints none: the real shipments' run, 1 January 2027)
  const one = [...new Set(codes.filter(Boolean))];
  if (!hs.trim() && one.length === 1 && isTariffCode(one[0])) return one[0];
  const russians = isTariffCode(hs) && (!tariffReady() || !!lineOf(hs));
  if (!/^\d{6,12}$/.test(hs) || russians) return undefined;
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
 * Every current document of a type on the file, for a type a file can carry more of than its checklist asks (a freight
 * invoice for each carrier): the checklist's own (oneDocOf: an answer to a question replaces it), the others its rows
 * hold, and those added beside the checklist, each replaced by its newer version (supersedes); a number twice is one.
 */
export function docsOf(st: Pick<State, "docs"> & Partial<Pick<State, "papers">>, s: Shipment, type: DocType): Doc[] {
  const own = s.checklist.find((i) => i.type === type && i.doc && !i.question && !i.part && !isAsk(i));
  const more = s.checklist.filter((i) => i.type === type && i.doc && !i.question && !i.part && i !== own).map((i) => st.docs[i.doc!]);
  const off = s.docs.filter((id) => offChecklist(s, id)).map((id) => st.docs[id]).filter((d) => d?.type === type);
  const all = [oneDocOf(st, s, type), ...more, ...off].filter((d): d is Doc => !!d);
  const replaced = new Set(all.map((d) => d.supersedes).filter(Boolean));
  const live = all.filter((d, i) => !replaced.has(d.id) && all.findIndex((x) => x.id === d.id) === i);
  return [...new Map(live.sort((a, c) => a.at.localeCompare(c.at)).map((d) => [d.number.trim().toLowerCase(), d])).values()];
}

/**
 * The latest version of a document of this type a party added beyond the checklist, where the checklist asks none of its
 * own: a packing list the invoice stood for, a certificate of origin the invoice's statement stood for (ТК ЕАЭС ст. 29,
 * Решение Совета ЕЭК № 49 п. 23; графы 31, 35 и 38 ДТ, Решение КТС № 257). Its check flags only (addedCheck).
 */
/** A conformity document's applicant as it names it: a declaration's is its issuer (doc-fields.ts), a certificate's its own field. */
export const applicantOf = (d: Pick<Doc, "type" | "applicant" | "issuingBody">) => (d.type === "DOCONF" ? d.issuingBody?.en : d.applicant)?.trim() || undefined;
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
  const marks = listBi([...new Set(ds.map((d) => d.marks?.trim()).filter((m): m is string => !!m))].map((m) => ({ en: m })), { and: false }).en || undefined;
  return { ...ds[0], number: listIn(ds.map((d) => d.number), "en", { and: false }), lines, total: oneCurrency ? sum("total") : undefined,
    packages: sum("packages"), grossKg: sum("grossKg"), netKg: sum("netKg"), afterImport: after, marks, parts: ds.length };
}

/** The file's document of a type to compare with the others: of one in several parts (invoices), once every part is in. */
function wholeDocOf(st: Pick<State, "docs"> & Partial<Pick<State, "papers">>, s: Shipment, type: DocType): Doc | undefined {
  const d = docOf(st, s, type);
  // (the packing lists only where each invoice has its own: one whose invoice stood for it, ТК ЕАЭС ст. 108,
  // leaves the others no whole to compare)
  if (type === "PL" && d && s.checklist.some((i) => i.type === "INV" && !i.question && !s.checklist.some((x) => x.type === "PL" && x.part === i.part && !x.question && !!x.doc))) return undefined;
  return d && (!PARTED.includes(type) || s.checklist.every((i) => i.type !== type || !i.part || !!i.doc)) ? d : undefined;
}

/**
 * A road file's consignment notes taken together for its weights and packages: a groupage truck carries one CMR per
 * supplier's lot (QA RD-06: a second CMR added to the file stood out of the check, which failed on the first alone). Each
 * other CMR on the file, as its latest version, is added up with the checklist's; one of the same number is that one.
 */
function roadNotes(st: Pick<State, "docs">, s: Shipment, tr: Doc | undefined): Doc | undefined {
  if (tr?.type !== "CMR") return tr;
  const ids = [...s.docs, ...s.checklist.map((i) => i.doc).filter((d): d is string => !!d)];
  const replaced = new Set(ids.map((id) => st.docs[id]?.supersedes).filter(Boolean));
  const more = [...new Set(s.docs.filter((id) => offChecklist(s, id) && !replaced.has(id)))].map((id) => st.docs[id])
    .filter((d): d is Doc => d?.type === "CMR" && d.id !== tr.id && d.number.trim() !== tr.number.trim());
  return more.length ? together([tr, ...more]) : tr;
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
 * the packing list lists more than the file declares). Undefined until the packing list lists its goods, each with its
 * quantity: a line without one leaves the part unknown, never a part worth nothing (audit R2-111).
 */
export function lotOf(inv: Doc, pl?: Doc): { of: number; line: Line }[] | undefined {
  const il = inv.lines ?? [], pls = pl?.lines ?? [];
  if (!il.length || !pls.length || pls.some((x) => !(x.qty > 0))) return undefined;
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
 * The rate a gap in a goods line's declared value would carry, as this file pays duty: the tariff's (none on EAEU
 * goods), but none on the lines a recorded exemption covers, or on goods repaired abroad (their duty falls on the value
 * the repair added, which no price of the goods measures). Every duty at stake customs is shown is figured at it. (Goods
 * that came on in transit from where they entered the Union pay here, on the declaration for release: ТК ЕАЭС ст. 146.)
 */
export function stakeRate(_st: Pick<State, "docs"> & Partial<Pick<State, "papers">>, s: Shipment): (l: Line) => number {
  const ex = s.dutyExempt;
  if (ex?.basis === "repaired") return () => 0;
  // (the rate on the day the goods are declared: an agreement's from its own day, the UAE's for the year)
  const on = { names: [], day: declaredOn(s) };
  return (l) => (ex?.codes.some((c) => !!l.hs && l.hs.startsWith(c)) ? 0 : dutyLine(l, s, false, on).rate);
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
 * lines, else by code (6 digits) or description. A certificate for the tariff preference (form A) lists only the goods of
 * its own origin, so a mixed consignment's certificate has fewer lines than the file.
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
  // (the last version sent whole, then each amendment the beneficiary accepted, in the order issued, with the terms it
  // changes; an amendment rejected, or not answered yet, changes nothing, whatever came after it: UCP 600 Art. 10 (c);
  // QA CF-04)
  let base: Doc | undefined, last: Doc | undefined, over: Record<string, unknown> = {}, passed = false, apart = false;
  for (const d of creditVersions(st, s)) {
    if (!d.amendment) { base = d; last = d; over = {}; passed = false; apart = false; continue; }
    if (d.amendment.state !== "accepted") { passed = true; continue; }
    // (an amendment from before its changes were recorded stood for the whole credit as amended)
    for (const k of d.amendment.changed ?? CREDIT_TERMS) over[k] = d[k as keyof Doc];
    if (passed) apart = true;
    last = d;
  }
  if (!last || !apart) return last;
  return { ...last, ...Object.fromEntries(CREDIT_TERMS.map((k) => [k, k in over ? over[k] : base?.[k as keyof Doc]])) } as Doc;
}
/** The terms of a letter of credit, as its bank enters them (doc-fields.ts LC): what an amendment changes. */
export const CREDIT_TERMS: readonly string[] = ["issuingBody", "currency", "total", "availableWith", "availableBy", "tenorDays", "tenorFrom", "transferable", "rules", "latestShipment", "validUntil", "tolerance", "partials", "transship", "consigneeAsked", "presentationDays", "cover", "calls"];
const sameAmendment = (x?: string, y?: string) => !!x && !!y && x.trim().toUpperCase() === y.trim().toUpperCase();
/** The credit as its bank sent it, version by version from the first, each amendment once: an amendment sent again
 * (the bank correcting its upload of it) stands in for the upload it replaced (D438, D439). */
export function creditVersions(st: Pick<State, "docs">, s: Shipment): Doc[] {
  const out: Doc[] = [];
  for (let d = docOf(st, s, "LC"); d; d = d.supersedes ? st.docs[d.supersedes] : undefined)
    if (!(d.amendment && out[0]?.amendment && sameAmendment(d.amendment.no, out[0].amendment.no))) out.unshift(d);
  return out;
}
/** The amendments to the credit waiting for the beneficiary's answer, in the order issued: each is answered on its own,
 * accepted or rejected whole (UCP 600, Art. 10 (c), (e); QA CF-04). */
export const amendmentsWaiting = (st: Pick<State, "docs">, s: Shipment): Doc[] => creditVersions(st, s).filter((d) => d.amendment?.state === "pending");
/** The amendment the beneficiary is asked to answer next: the first issued of those waiting. */
export const amendmentWaiting = (st: Pick<State, "docs">, s: Shipment): Doc | undefined => amendmentsWaiting(st, s)[0];
/** The credit's terms an amendment the bank is sending changes: against the amendment before it that still waits, which
 * the bank's form starts from (it states the credit as amended by those before it), else against the credit in force
 * (QA CF-04). */
export function amendmentChanges(st: Pick<State, "docs">, s: Shipment, d: Doc, no: string): string[] {
  let before: Doc | undefined = docOf(st, s, "LC");
  while (before?.amendment && sameAmendment(before.amendment.no, no)) before = before.supersedes ? st.docs[before.supersedes] : undefined;
  const over = before?.amendment?.state === "pending" ? before : creditDoc(st, s);
  return CREDIT_TERMS.filter((k) => JSON.stringify(d[k as keyof Doc] ?? null) !== JSON.stringify(over?.[k as keyof Doc] ?? null));
}
/** The documents of the truck rather than of one buyer's goods (QA RD-07): its registration papers, its TIR carnet and
 * the certificate of approval, and the transit declaration it runs inland under, which covers every consignment on it. */
export const TRIP_DOCS: readonly DocType[] = ["VEHDOC", "TIR", "TIRAPPR", "ENTRYDECL"];
/** What ties a file to its truck: the TIR carnet's or the transit declaration's number, and the tractor's plate with the
 * day the carrier took the goods over, as its consignment note states them. */
function tripKeys(st: Pick<State, "docs">, s: Shipment): string[] {
  const out: string[] = [];
  for (const t of ["TIR", "ENTRYDECL"] as DocType[]) { const n = paperRef(docOf(st, s, t)?.number); if (n) out.push(`${t}:${n}`); }
  const cmr = docOf(st, s, "CMR"), plate = paperRef(platesOf(cmr?.plate)[0]);
  if (plate && cmr?.onBoard) out.push(`truck:${plate}:${cmr.onBoard.slice(0, 10)}`);
  return out;
}
/**
 * The other files that came on the same truck, of those the reader sees (QA RD-07): one truck carries consignments for
 * several buyers, each its own file with its own consignment note, invoice and declaration, under one TIR carnet or transit
 * declaration and one set of the truck's papers (CMR Convention Art. 4–6; TIR Convention Art. 3; ТК ЕАЭС ст. 89, 105).
 */
export function tripFiles(st: Pick<State, "docs" | "shipments">, s: Shipment): Shipment[] {
  if (s.mode !== "land") return [];
  const mine = new Set(tripKeys(st, s));
  if (!mine.size) return [];
  return st.shipments.filter((o) => o.id !== s.id && !o.cancelled && o.mode === "land" && tripKeys(st, o).some((k) => mine.has(k)));
}
/** A truck's document of a type on the other files of its trip, each with its file. */
export const tripDocs = (st: Pick<State, "docs" | "shipments">, s: Shipment, type: DocType): { file: Shipment; doc: Doc }[] =>
  !TRIP_DOCS.includes(type) ? [] : tripFiles(st, s).flatMap((o) => { const d = docOf(st, o, type); return d?.file ? [{ file: o, doc: d }] : []; });

/** The credit in force as an amendment would leave it once accepted: the terms it changes, and the others as they stand
 * (an amendment from before its changes were recorded states the whole credit as amended; QA CF-04). */
export function creditAmendedBy(st: Pick<State, "docs">, s: Shipment, d: Doc): Doc {
  const was = creditDoc(st, s), terms = d.amendment?.changed;
  return was && terms ? ({ ...was, ...Object.fromEntries(terms.map((k) => [k, d[k as keyof Doc]])) } as Doc) : d;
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
  throughBanks(s) ? "bank" : s.originals?.how === "telex" ? "telex" : "courier";

// `you`: read by the agent that gives it ("You issue it against the eBL surrendered to you"; run F, 10 November: the line
// read "surrendered to it")
export function deliveredAgainst(s: Shipment, st: Pick<State, "docs">, you = false): Bi {
  // an air waybill is no document of title: the airline delivers to the consignee it names, or on the release of the
  // bank it names (Montreal Convention, Art. 13); a road consignment note likewise
  // (and a rail consignment note, the station of destination handing the goods out on it, СМГС ст. 26)
  if (s.mode === "air" || overland(s.mode)) {
    const note = s.mode === "air" ? b("air waybill", "авианакладная") : s.mode === "rail" ? b("rail consignment note", "железнодорожная накладная") : b("consignment note", "транспортная накладная");
    // a bank is named only where the goods are paid through one
    if (s.bankHold) return fragment(msg("engine.deliveredAgainst.1", { note: { text: note } }));
    if (throughBanks(s)) return fragment(msg("engine.deliveredAgainst.2", { note: { text: note } }));
    return fragment(msg("engine.deliveredAgainst.3", { note: { text: note } }));
  }
  const bl = SEA_BILLS.map((t) => docOf(st, s, t)).find(Boolean);
  // an eBL held on another platform is surrendered there, to the carrier; one switched to paper is a paper bill now
  if (bl?.ebl?.state === "elsewhere" || (bl?.ebl?.state === "surrendered" && bl.ebl.dcsa?.purpose === "surrender")) return b(`the eBL surrendered to the carrier on ${bl.ebl.dcsa?.to?.platform ?? "its platform"}`, `электронный коносамент, сданный перевозчику на платформе ${bl.ebl.dcsa?.to?.platform ?? "перевозчика"}`);
  if ((bl?.ebl && bl.ebl.state !== "paper") || (!bl && s.billKind === "ebl")) return you ? b("the eBL surrendered to you", "электронный коносамент, сданный вам") : b("the eBL surrendered to it", "электронный коносамент, сданный ему");
  if (bl?.type === "SWB" || s.billKind === "swb") return b("the identity of the consignee the waybill names, with no original", "удостоверение личности грузополучателя, указанного в морской накладной, без оригинала");
  if (s.originals?.how === "telex") return b("the origin office's surrender of the bill (telex release)", "освобождение коносамента офисом отправления (телекс-релиз)");
  // a straight bill names its consignee and is not to order: an original handed in by it, with no endorsement
  // (КТМ РФ ст. 148, 158)
  // (the bill by the name the file gives it: a charter party bill of lading on a bulk file; release run 304)
  const named = docOn(s, bl?.type ?? "BL");
  if (s.bl?.state === "issued" && !s.bl.toOrder) return fragment(msg("engine.deliveredAgainst.4", { named: { text: named, noun: true } }));
  return fragment(msg("engine.deliveredAgainst.5", { named: { text: named, noun: true }, endorsed: endorsedKey(st, s) }));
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
/**
 * What an air waybill's pieces are compared with on a packing list: the carrier counts the units it handles, the pallets
 * where the packages are on pallets (Решение КТС № 257, гр. 31 counts them apart): the pallets it states, else its
 * packages unless it names them as another kind than pallets (sacks, cartons), when the pieces aren't compared (the
 * owner, 21 December, Obs-15b). None without a packing list.
 */
export function piecesOn(pl: Doc | undefined): number | undefined {
  if (!pl) return undefined;
  if (pl.pallets) return pl.pallets;
  const kinds = (pl.lines ?? []).map((l) => l.kind).filter((k): k is string => !!k);
  return kinds.some((k) => k !== "PX") ? undefined : pl.packages;
}
const kgOf = (d: Doc) => d.grossKg || (d.type === "WEIGHT" ? d.netKg ?? 0 : 0) || 0, pkOf = (d: Doc) => d.packages ?? 0;
/** The net weight a document states: its total, else its lines' (compared between the documents that state it, ГТД графа 38). */
const netOf = (d: Doc) => d.netKg || (d.lines ?? []).reduce((a, l) => a + (l.netKg || 0), 0);
// weights agree when they differ only by rounding to the whole kilogram (ICC DOCDEX 241 took 1,627.7 kg and 1,627 kg as
// one weight; UCP 600 Art. 14(d): data need not be identical, only not conflict); packages exactly
const kgAgree = (x: number, y: number) => Math.abs(x - y) < 1;
/** The documents' gross weights agree (to the kilogram) and their package counts are one, among those that state them. */
const weightsAgree = (ds: Doc[]) => {
  const kg = ds.map(kgOf).filter((x) => x > 0), pk = ds.map(pkOf).filter((x) => x > 0), net = ds.map(netOf).filter((x) => x > 0);
  return (kg.length < 2 || kgAgree(Math.max(...kg), Math.min(...kg))) && (net.length < 2 || kgAgree(Math.max(...net), Math.min(...net))) && new Set(pk).size <= 1;
};
const sameWeights = (x: Doc, y: Doc) => (!kgOf(x) || !kgOf(y) || kgAgree(kgOf(x), kgOf(y))) && (!netOf(x) || !netOf(y) || kgAgree(netOf(x), netOf(y))) && (!pkOf(x) || !pkOf(y) || pkOf(x) === pkOf(y));
/** The one document that disagrees with every other, while those agree with each other (none with two documents). */
const oddWeights = (ds: Doc[]) => ds.length > 2 ? ds.find((d) => {
  const rest = ds.filter((e) => e !== d);
  return rest.every((e) => !sameWeights(d, e)) && rest.every((e) => rest.every((f) => sameWeights(e, f)));
}) : undefined;

/** What disagrees among documents' weights and packages, and the documents party to it: those that state the figure
 *  that differs (a weight the others agree on, or don't state, isn't the fault). */
const weightsAtOdds = (all: Doc[]) => {
  const kgs = all.map(kgOf).filter((x) => x > 0), pks = all.map(pkOf).filter((x) => x > 0), nets = all.map(netOf).filter((x) => x > 0);
  const kgOff = kgs.length > 1 && !kgAgree(Math.max(...kgs), Math.min(...kgs)), pkOff = new Set(pks).size > 1, netOff = nets.length > 1 && !kgAgree(Math.max(...nets), Math.min(...nets));
  return { kgOff, pkOff, netOff, ds: all.filter((d) => (kgOff && kgOf(d) > 0) || (pkOff && pkOf(d) > 0) || (netOff && netOf(d) > 0)) };
};

export function weightMismatch(s: Pick<Shipment, "mode" | "billKind">, all: Doc[]): Bi {
  const { kgOff, pkOff, netOff, ds } = weightsAtOdds(all);
  const net = (d: Doc, l: "en" | "ru") => renderBi(msg("engine.weights.net", { kg: { code: fmt(netOf(d), l) } }))[l] ?? "";
  const says = (d: Doc) => ({
    en: listIn([kgOff && kgOf(d) ? `${fmt(kgOf(d))} kg` : "", netOff && netOf(d) ? net(d, "en") : "", pkOff && pkOf(d) ? countOf("package", pkOf(d)).en : ""].filter(Boolean), "en"),
    ru: listIn([kgOff && kgOf(d) ? `${fmt(kgOf(d), "ru")} кг` : "", netOff && netOf(d) ? net(d, "ru") : "", pkOff && pkOf(d) ? `мест: ${pkOf(d)}` : ""].filter(Boolean), "ru"),
  });
  const name = (d: Doc) => ({ en: docOn(s, d.type).en.replace(/^[A-Z](?=[a-z])/, (c) => c.toLowerCase()), ru: lowerFirstRu(ruOf(docOn(s, d.type))) });
  // the odd one out: matches none of the others, while the others all match each other
  const odd = oddWeights(ds);
  if (!odd) {
    return {
      en: listIn(ds.map((d) => `the ${name(d).en} states ${says(d).en}`), "en").replace(/^t/, "T") + ".",
      ru: ds.map((d) => `в документе «${name(d).ru}» — ${says(d).ru}`).join("; ").replace(/^в/, "В") + ".",
    };
  }
  const rest = ds.filter((d) => d !== odd), ref = rest[0];
  const dkg = kgOff && kgOf(odd) && kgOf(ref) ? kgOf(odd) - kgOf(ref) : 0, dnet = netOff && netOf(odd) && netOf(ref) ? netOf(odd) - netOf(ref) : 0, dpk = pkOff && pkOf(odd) && pkOf(ref) ? pkOf(odd) - pkOf(ref) : 0;
  const diffEn = listIn([dkg ? `${fmt(Math.abs(dkg))} kg ${dkg > 0 ? "more" : "less"}` : "", dnet ? `${fmt(Math.abs(dnet))} kg net ${dnet > 0 ? "more" : "less"}` : "", dpk ? `${countOf("package", Math.abs(dpk)).en} ${dpk > 0 ? "more" : "fewer"}` : ""].filter(Boolean), "en");
  return {
    en: `The ${name(odd).en} states ${says(odd).en}, while the ${listIn(rest.map((d) => name(d).en), "en")} state ${says(ref).en}. That is ${diffEn}.`,
    ru: `В документе «${name(odd).ru}» указано ${says(odd).ru}, а в документах ${listIn(rest.map((d) => `«${name(d).ru}»`), "ru")} — ${says(ref).ru}. Разница: ${listIn([dkg ? `${fmt(Math.abs(dkg), "ru")} кг ${dkg > 0 ? "больше" : "меньше"}` : "", dnet ? `${fmt(Math.abs(dnet), "ru")} кг нетто ${dnet > 0 ? "больше" : "меньше"}` : "", dpk ? `мест на ${Math.abs(dpk)} ${dpk > 0 ? "больше" : "меньше"}` : ""].filter(Boolean), "ru")}.`,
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
 * the tariff doesn't already bar: they turn on what the file doesn't say (the species, whether the goods are treated or
 * modified, who imports them), so they stand as conditions on the goods, each with its instrument. The file's own codes
 * bring them in from the start; the decision on them stays with the body that applies them.
 */
export function lawConditions(s: Pick<Shipment, "lines" | "mode" | "origin"> & { eta?: string }): Requirement[] {
  // (and what the importer must hold or do before the goods are imported where no document on the file shows it: the
  // licence, the excise stamps applied for through EGAIS, the marking's registration, the radio approval; manual run 10
  // had wine open, declared and released with no word of either)
  const before = (r: Requirement) => r.stage === "before-import" && !r.doc && (r.kind === "licence" || r.kind === "registration" || r.kind === "approval");
  // (and what it must do once the goods are released, which no document on the file shows: the veterinary document
  // closed in FGIS Mercury, QA RG-09)
  const after = (r: Requirement) => r.stage === "after-release" && !r.doc;
  return REQUIREMENTS.filter((r) => (r.kind === "prohibition" || before(r) || after(r)) && readsLines(r.when) && !("prohibited" in r.when) && s.lines.some((l) => lineMeets(r, l, s)));
}
/** The words an invoice line's trademark field says the goods bear none in: box 31 writes «отсутствует» where they bear
 * none (Решение Комиссии ТС № 257, гр. 31), and invoices write "none", "no brand", "N/A". Audit R2-109. */
const NO_MARK = /^(?:товарный знак |торговая марка |trade ?mark |brand )?(?:отсутствует|отсутствуют|нет|не имеется|без товарного знака|без марки|none|no|no brand|no trade ?mark|unbranded|without (?:a )?(?:brand|trade ?mark)|not applicable|n ?a)$/;
/** The trademark an invoice line names, none where it names none or says the goods bear none. */
export const trademarkNamed = (l: Pick<Line, "brand">): string | undefined => {
  const v = l.brand?.trim();
  return v && !NO_MARK.test(v.toLowerCase().replace(/ё/g, "е").replace(/[^\p{L}\p{N}]+/gu, " ").trim()) && /[\p{L}\p{N}]/u.test(v) ? v : undefined;
};
/**
 * Whether a goods line meets a requirement: its tariff line (one the tariff doesn't already bar), with the file's facts
 * but the line's own origin, the one customs declares for it (ТК ЕАЭС ст. 28; the owner, RC-03), the file's while the
 * line names none, and the trademark its invoice names.
 */
function lineMeets(r: Requirement, l: Pick<Line, "hs" | "origin" | "brand">, s: Pick<Shipment, "mode" | "origin"> & { eta?: string }) {
  const t = l.hs ? lineOf(l.hs) : undefined;
  // (and whether its invoice names the goods' trademark, a fact of the line: QA RC-11)
  const facts = { ...factsOf(l.origin ? { ...s, origin: { ...s.origin, country: l.origin } } : s), ...(trademarkNamed(l) ? { branded: true } : {}) };
  return !!t && !t.prohibited.length && meets(r.when, t, facts) === true;
}
function lawBars(st: Pick<State, "docs" | "orgs"> & Partial<Pick<State, "measures">>, s: Shipment): Check[] {
  // (a prohibition by the goods' code and origin is a bar, the origin check's: said there, not again as a condition)
  const out: Check[] = [], conditions = lawConditions(s).filter((r) => !BARS_BY_ORIGIN.includes(r));
  // a ban the deciding body put on these goods: its measure, with its reference; the decision stays the body's
  const bans = measuresOn(st, s).filter((m) => m.action === "ban");
  if (bans.length) {
    const said = bans.map((m) => { const o = st.orgs[m.org]?.short ?? b("An agency", "Орган"), p = lowerFirst(m.product.en), where = m.country ? COUNTRY[m.country] ?? b(m.country) : b("any country", "любая страна");
      return b(`${o.en} ${m.ref}: imports of ${p} from ${where.en} are suspended (${m.hazard.en}).`, `${ruOf(o)} ${m.ref}: ввоз товаров «${ruOf(m.product)}» (страна: ${ruOf(where)}) приостановлен (${ruOf(m.hazard)}).`); });
    out.push({ key: "measures", label: b("No ban on these goods", "Нет запрета на эти товары"), state: "fail", docs: [], bars: b("Only the body that imposed it can lift it.", "Снять его может только орган, который его ввел."), detail: { en: [...new Set(said.map((x) => x.en))].join(" "), ru: [...new Set(said.map((x) => ruOf(x)))].join(" ") } });
  }
  if (conditions.length) out.push({ key: "conditions", label: b("Conditions the law sets on these goods", "Условия, которые закон устанавливает для этих товаров"), state: "warn", docs: [],
    // (with the list's own qualifier, the goods of the code it means: table knives aren't weapons, RG-06)
    // (one line to a condition, each its own norm and body: a paragraph of them ran together, M1210 D-01)
    detail: { en: conditions.map((r) => `• ${r.what.en.replace(/[.\s]+$/, "")} (${citeText(r.cite).en}).${r.onList ? ` ${r.onList.en}.` : ""}`).join("\n"),
      ru: conditions.map((r) => `• ${ruOf(r.what).replace(/[.\s]+$/, "")} (${ruOf(citeText(r.cite))}).${r.onList ? ` ${ruOf(r.onList)}.` : ""}`).join("\n") } });
  return out;
}

/**
 * The checks the engine makes, by name. A reader that shows one check's own panel names it from here, so a check renamed
 * or gone fails to compile; what a kind of check means for every reader (a bar, customs' weight, the parties' own) is
 * a property of the check, set below where the checks are made, never a list of names in each reader (the owner, 9 Nov).
 */
export const CHECK = { added: "added", coverWeights: "cover-weights", seals: "seals", analysisBatches: "analysis-batches", banks: "banks", buyer: "buyer", carriers: "carriers", vehicle: "vehicle", parts: "parts", certificateGoods: "certificate-goods", applicant: "applicant", establishment: "establishment", conditions: "conditions", consignee: "consignee", deliveryOrder: "delivery-order", freight: "freight", contract: "contract", credit: "credit", place: "place", post: "post", declared: "declared", duplicate: "duplicate", entry: "entry", export: "export", hs: "hs", insurance: "insurance", listed: "conformity-lists", invoiceMaker: "invoice-maker", issuer: "issuer", math: "math", measures: "measures", origin: "origin", proforma: "proforma", references: "references", unk: "unk", shelfLife: "shelf-life", shutOut: "shut-out", sugar: "sugar", terms: "terms", typeApproval: "type-approval", validity: "validity", weights: "weights" } as const;
export type CheckKey = (typeof CHECK)[keyof typeof CHECK];
/** The bodies' numbers in ТН ВЭД's lists (law-ru.ts) the checks read: the Ministry of Health's medicines, and
 * Roskomnadzor's radio-electronic means. */
const MEDICINES_AGENCY = 8;
/** A goods line is food whose shelf life is checked on arrival (5g): food by its body, or food of animal origin under
 * veterinary control (ТР ТС 021/2011). */
export const isFoodLine = (hs?: string) => !!hs && (isFoodBy(lineOf(hs)?.agencies ?? []) || animalFood(hs));
/** Whether the file declares medicines: the invoice then names their maker, batches and dates (5e). */
export const carriesMedicines = (s: { lines?: Shipment["lines"] }) => (s.lines ?? []).some((l) => !!l.hs && (lineOf(l.hs)?.agencies ?? []).includes(MEDICINES_AGENCY));
/** The invoice's lines of medicines, each with its number on the invoice and its code (the file's, else the invoice's). */
export function medicineLines(st: Pick<State, "docs" | "orgs" | "shipments" | "papers">, s: Shipment, inv: Doc) {
  const goods = goodsLines(st, s);
  return (inv.lines ?? []).map((l, i) => ({ l, n: i + 1, hs: goods[i]?.hs || l.hs })).filter((x) => !!x.hs && (lineOf(x.hs)?.agencies ?? []).includes(MEDICINES_AGENCY));
}
export const checkOf = (s: Pick<Shipment, "checks">, k: CheckKey) => s.checks.find((c) => c.key === k);
/** The invoice's price against the proforma's, waiting on the importer's decision: it agreed the change, or asks the
 * supplier for a corrected invoice. */
export const priceDecision = (s: Pick<Shipment, "checks">) => s.checks.find((c) => c.key === CHECK.proforma && c.state === "warn");
/** What each kind of check means beyond its own words, said once beside the checks (types.ts Check). */
const MEANING: Partial<Record<CheckKey, Pick<Check, "early" | "parties" | "apart" | "weighs" | "warnSignals">>> = {
  origin: { early: true, warnSignals: true },
  export: { early: true },
  duplicate: { early: true, weighs: { level: "high", why: b("Because the same document is on another file", "Тот же документ уже использован в другом досье") } },
  math: { weighs: { level: "high", why: b("Because the document's own figures do not add up", "Цифры в самом документе не сходятся") } },
  credit: { parties: true },
  measures: { apart: true },
};
/** What a kind of check means (the same properties every check of its kind carries). */
export const checkMeaning = (k: CheckKey) => MEANING[k] ?? {};
/** A check with what its kind means, read when it is read: a check stored before its kind's meaning was said (a file
 * checked under an earlier release) means the same. */
export const meant = (c: Check): Check => ({ ...checkMeaning(c.key as CheckKey), ...c });

/** The customs post the file's transport document delivers the goods to, where it names one of the posts (by its
 * LOCODE or its name): the port a bill discharges at, the airport a waybill arrives at, the post a consignment note or a
 * multimodal bill delivers at. A place that is none of the posts names none. */
export const postNamed = (st: Pick<State, "docs"> & Partial<Pick<State, "papers">>, s: Shipment): string | undefined => {
  const tr = TRANSPORT.map((t) => docOf(st, s, t)).find(Boolean);
  return tr ? Object.keys(POSTS).find((k) => (!!tr.podCode && POSTS[k].locode === tr.podCode) || (!!tr.pod?.en && POSTS[k].name.en === tr.pod.en)) : undefined;
};

export function runChecks(st: Pick<State, "docs" | "orgs" | "shipments" | "papers">, s: Shipment): Check[] {
  const inv = docOf(st, s, "INV");
  const pl = docOf(st, s, "PL");
  // the batches shipped, as the packing list gives them, else as the invoice does: a food, medical or cosmetic line gives
  // its batch on either, and the certificates are matched to it (ТР ТС 021/2011; Federal Law
  // No. 61-FZ)
  const batched = (pl?.lines ?? []).some((l) => !!l.batch?.trim()) ? { lines: pl?.lines ?? [], type: "PL" as DocType, ...b("the packing list", "упаковочный лист") }
    : { lines: inv?.lines ?? [], type: "INV" as DocType, ...b("the invoice", "инвойс") };
  const tr = TRANSPORT.map((t) => docOf(st, s, t)).find(Boolean);
  const checks: Check[] = [];

  // 1. weights and packages agree across invoice, packing list and transport document: each compared only between the
  // documents that state it (an invoice often states neither, and an empty field is not a zero; one shipped in parts
  // states the whole order's)
  {
    // (goods in bulk come in no packing list: the weight certificate weighs them, against the bill; manual run M10, 13
    // November: bulk cement's check waited on documents a bulk file never has, "1 waiting" beside "All in 8/8")
    const awb = tr?.type === "AWB" ? tr : undefined, packed = wholeDocOf(st, s, "PL"), pieces = awb?.packages ? awb.packages : undefined;
    const packedOuter = piecesOn(packed);
    // the pieces against the pallets the packing list states, where they differ from its packages (160 sacks on 16 pallets)
    const piecesOff = pieces !== undefined && !!packed?.pallets && packedOuter !== packed.packages && pieces !== packedOuter;
    const ds = ([inParts(st, s) ? undefined : wholeDocOf(st, s, "INV"), wholeDocOf(st, s, "PL"), s.bulk ? docOf(st, s, "WEIGHT") : undefined, roadNotes(st, s, tr), addedDocOf(st, s, "DO1")].filter(Boolean) as Doc[]).map((d) => (d.shutOut ? { ...d, packages: (d.packages ?? 0) + d.shutOut, grossKg: 0, netKg: 0 } : d))
      // (an air waybill's pieces are compared with the packing list's pallets, never with packages it names as inner ones: piecesOn)
      .map((d) => (d.type === "AWB" && packedOuter !== packed?.packages ? { ...d, packages: undefined } : d)).filter((d) => kgOf(d) > 0 || netOf(d) > 0 || pkOf(d) > 0);
    if (ds.length < 2) checks.push({ key: "weights", label: b("Weights and packages agree", "Вес и места совпадают"), state: "pending", detail: s.bulk
      ? b("Needs the weight certificate and the transport document", "Нужны сертификат веса и транспортный документ")
      : b("Needs at least two of invoice, packing list and transport document", "Нужны хотя бы два из трех: инвойс, упаковочный лист и транспортный документ"), docs: [] });
    else {
      const ok = weightsAgree(ds) && !piecesOff;
      // (each document's figures in the reader's language: the Russian screen read "Weight certificate 25,000,000 kg", RA-99)
      const parts = (l: "en" | "ru") => ds.map((d) => `${l === "en" ? docOn(s, d.type, "short").en : ruOf(docOn(s, d.type, "short"))} ${[
        kgOf(d) ? (l === "en" ? `${fmt(kgOf(d))} kg` : `${fmt(kgOf(d), "ru")} кг`) : "",
        netOf(d) ? (l === "en" ? `${fmt(netOf(d))} kg net` : `${fmt(netOf(d), "ru")} кг нетто`) : "",
        d.packages ? (l === "en" ? `${d.packages} pkgs` : `мест: ${d.packages}`) : ""].filter(Boolean).join(" / ")}`).join(" · ");
      let detail = b(parts("en"), parts("ru"));
      if (!ok) detail = piecesOff ? renderBi(msg("engine.weights.pieces", { awb: { docType: "AWB" }, pl: { docType: "PL" }, pieces: { n: pieces! }, pallets: { n: packed!.pallets! } })) : weightMismatch(s, ds);
      checks.push({ key: "weights", label: b("Weights and packages agree", "Вес и места совпадают"), state: ok ? "pass" : "fail", detail, docs: ds.map((d) => d.id) });
    }
  }
  // 1a. a certificate on the consignment states the packages and the net weight it covers: the packing list's (Решение КТС № 257
  // графа 38; ТК ЕАЭС ст. 108). A warning: the certificate's sender and the packing list's settle which is right
  {
    const pl = wholeDocOf(st, s, "PL");
    const bad = pl ? (["HEALTH", "PHYTO", "VET", "HALAL", "FUMIGATION"] as DocType[]).map((t) => docOf(st, s, t)).find((c) => !!c?.covers && ((c.covers.packages && pl.packages && c.covers.packages !== pl.packages) || (c.covers.netKg && netOf(pl) && !kgAgree(c.covers.netKg, netOf(pl))))) : undefined;
    if (pl && bad?.covers) {
      const says = (pk?: number, kg?: number, l: "en" | "ru" = "en") => listIn([pk ? (l === "en" ? countOf("package", pk).en : `мест: ${pk}`) : "", kg ? (l === "en" ? `${fmt(kg)} kg net` : `${fmt(kg, "ru")} кг нетто`) : ""].filter(Boolean), l);
      checks.push({ key: CHECK.coverWeights, label: b("Certificate covers the packing list's goods", "Сертификат охватывает товары упаковочного листа"), state: "warn", docs: [bad.id, pl.id],
        detail: renderBi(msg("engine.coverWeights", { type: { docType: bad.type }, pl: { docType: "PL" }, covers: { text: b(says(bad.covers.packages, bad.covers.netKg), says(bad.covers.packages, bad.covers.netKg, "ru")) }, packing: { text: b(says(pl.packages, netOf(pl)), says(pl.packages, netOf(pl), "ru")) } })) });
    }
  }
  // 1b. cargo shut out: the bill states packages of its booking not loaded on the vessel, so the goods are not all shipped
  // (QA CF-08). A warning, never sent back: the bill is right, the line states it; the credit's partial shipments are
  // weighed in bank.ts. Against the invoice and packing list, which hold the whole,
  // the bill counts the packages it left behind, and no weight (the line gives none for them)
  if (tr?.shutOut) checks.push({ key: CHECK.shutOut, label: b("Cargo shut out", "Недогруз"), state: "warn", docs: [tr.id], detail: renderBi(tr.shutOutBill?.trim() ? msg("engine.shutOutBill", { type: { docType: tr.type }, n: { n: tr.shutOut }, bill: { code: tr.shutOutBill.trim() } }) : msg("engine.shutOut", { type: { docType: tr.type }, n: { n: tr.shutOut } })) });
  // 1c. goods of the Union no longer (an invoice or a correction states another origin) come to customs, and a customs post:
  // the importer names it, in how the goods travel (QA CW-06, RC-05)
  if (!s.post && underCustoms(s)) checks.push({ key: CHECK.post, label: b("Customs post named", "Таможенный пост указан"), state: "fail", docs: [],
    detail: b("These goods are no longer goods of the Union: name the customs post they arrive at", "Это уже не товары Союза: укажите таможенный пост, на который они прибывают") });
  // 2. HS codes are lines of the 10-digit ТН ВЭД ЕАЭС (the format alone until the tariff has loaded)
  {
    const label = b("HS codes are in the ТН ВЭД", "Коды есть в ТН ВЭД ЕАЭС");
    if (!inv) checks.push({ key: "hs", label, state: "pending", detail: b("Waiting for the invoice", "Ожидается инвойс"), docs: [] });
    else {
      const lines = inv.lines ?? [];
      const short = lines.filter((l) => !isTariffCode(l.hs));
      const unknown = tariffReady() ? lines.filter((l) => isTariffCode(l.hs) && !lineOf(l.hs)) : [];
      const banned = tariffReady() ? lines.filter((l) => (lineOf(l.hs)?.prohibited.length ?? 0) > 0) : [];
      // The classification is the importer's and its broker's: a supplier printing its own country's code, or a shorter
      // one, is flagged and nothing goes back for it, while the file declares its own line of the ТН ВЭД (the owner,
      // 8 November; run E on Test, 10 November: 9403.20.90.00.00 printed by a Chinese supplier sent its invoice back). Only
      // a file line that isn't one of Russia's holds the declaration, for the importer or its broker to correct.
      const fileBad = s.lines.filter((l) => !l.estimate && (!isTariffCode(l.hs) || (tariffReady() && !lineOf(l.hs))));
      const n = lines.length;
      const detail = fileBad.length
        ? renderBi(msg("engine.hs.fileBad", { codes: { list: fileBad.map((l) => (l.hs ? { code: l.hs } : { text: b("No code", "Без кода") })), join: "bare" }, one: { key: fileBad.length === 1 ? "yes" : "no" } }))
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
      // (prohibited goods are a bar, said to every party and never held or sent back: the invoice states what was sold, and
      // only a code corrected, the goods being in fact others, lifts it; the owner, 6 December)
      const bar = !fileBad.length && banned.length > 0;
      checks.push({ key: "hs", label, state: fileBad.length || banned.length ? "fail" : short.length || unknown.length ? "warn" : "pass", detail,
        // (a file line to correct sends nothing back: the classification is the file's)
        docs: fileBad.length || bar ? [] : [inv.id],
        ...(bar ? { bars: b("Only a corrected code lifts it, where the goods are in fact others.", "Снять это замечание может только исправленный код, если товары на самом деле другие.") } : {}) });
    }
  }
  // 2a. sugar whose code turns on the day: the period of the year it is imported in and, for cane and flavoured sugar, the
  //     band of the Commission's average price of raw sugar for the month before last (regulation/sugar.ts). A line
  //     declared under another code is flagged with the code of the day, never held: the classification is the
  //     declarant's (QA RF-10)
  {
    const day = ratesDay(s);
    // (the file's lines, the codes it was opened with among them: the code is the file's from the start)
    const sugar = s.lines.map((l) => ({ hs: l.hs, on: sugarCodeOn(l.hs, day) })).filter((x) => !!x.on);
    if (sugar.length) {
      const c = (x: string) => dotted(x);
      // (a month as the Commission names its price's, "октябрь 2026 г.")
      const monthSaid = (ym: string) => msg("engine.sugar.month", { m: { key: `m${Number(ym.slice(5, 7))}` }, year: { code: ym.slice(0, 4) } });
      const off = sugar.filter((x) => x.on!.code ? x.on!.code !== x.hs.replace(/\D/g, "") : !x.hs.replace(/\D/g, "").startsWith(x.on!.stem));
      const priced = sugar.find((x) => x.on!.price !== undefined)?.on, waiting = sugar.find((x) => x.on!.month && x.on!.price === undefined)?.on;
      const detail = off.length
        ? listBi(off.map((x) => renderBi(x.on!.code
          ? msg(x.on!.price !== undefined ? "engine.sugar.offPriced" : "engine.sugar.off", { hs: { code: c(x.hs) }, day: { date: day }, code: { code: c(x.on!.code) }, period: { text: x.on!.period },
            ...(x.on!.price !== undefined ? { month: { msg: monthSaid(x.on!.month!) }, price: { n: x.on!.price } } : {}) })
          : msg("engine.sugar.offPeriod", { hs: { code: c(x.hs) }, day: { date: day }, code: { code: c(x.on!.stem) }, period: { text: x.on!.period } }))), { and: false })
        : waiting ? renderBi(msg("engine.sugar.waiting", { month: { msg: monthSaid(waiting.month!) } }))
        : renderBi(priced ? msg("engine.sugar.pass", { day: { date: day }, month: { msg: monthSaid(priced.month!) }, price: { n: priced.price! } }) : msg("engine.sugar.passPeriod", { day: { date: day } }));
      checks.push({ key: CHECK.sugar, label: b("Sugar's code is the day's", "Код сахара соответствует дню ввоза"), state: off.length ? "warn" : waiting ? "pending" : "pass", docs: [], detail });
    }
  }
  // 2b. what the law bars on these goods beyond the tariff's own marks: a vehicle's age, from the invoice's year of
  //     manufacture; a bar that turns on what Sila can't read from the file, as a condition every party sees
  checks.push(...lawBars(st, s));
  // 2b. the rows of the technical regulations' lists the goods' code doesn't settle, not yet answered: whether the goods
  //     are their products is the declarant's to say, and a row that names them asks its certificate or declaration.
  //     Flagged, never held (QA RG-07)
  {
    const open = [...new Set(listQuestions(st, s).filter((x) => !x.said).map((x) => x.hs))];
    if (open.length) checks.push({ key: CHECK.listed, label: b("The goods' conformity lists answered", "Позиции перечней технических регламентов указаны"), state: "warn", docs: [],
      detail: renderBi(msg("engine.listed.open", { codes: { list: open.map((hs) => ({ code: dotted(hs) })), join: "and" } })) });
  }
  // 2c. a letter of credit or a collection through the seller's bank (its own, else the seller's country) in a country on
  //     Распоряжение № 430-р: not barred, the banks decide; the file says the sanctions risk (CW-08)
  {
    const c = throughBanks(s) ? st.orgs[s.sellerBank ?? ""]?.country ?? st.orgs[s.exporter]?.country : undefined;
    if (c && UNFRIENDLY_COUNTRIES.includes(c)) checks.push({ key: "banks", label: b("Payment through the banks", "Оплата через банки"), state: "warn", docs: [],
      detail: renderBi(msg("engine.banks.unfriendly", { country: { text: COUNTRY[c] ?? b(c) } })) });
  }
  // 3. invoice arithmetic: each invoice adds up on its own (a transport document covering several invoices: each of them),
  //    to the currency's smallest unit: a line's quantity times its price rounds to its amount, and the amounts make the
  //    total (the owner, 28 October)
  {
    const invs = partDocs(st, s, "INV");
    const label = b("Invoice adds up", "Расчеты в инвойсе верны");
    if (!invs.length) checks.push({ key: "math", label, state: "pending", detail: b("Waiting for the invoice", "Ожидается инвойс"), docs: [] });
    else {
      const many = invs.length > 1;
      const each = invs.map((d) => {
        const lines = d.lines ?? [];
        // (half the smallest unit: a kopeck in roubles, a cent in dollars, a yen; floating point's own error aside)
        const half = 0.5 * 10 ** -minorUnits(d.currency ?? s.currency) + 1e-9;
        const lineBad = lines.filter((l) => Math.abs(l.qty * l.unitPrice - l.value) > half);
        const sum = lines.reduce((a, l) => a + l.value, 0);
        const ok = !lineBad.length && Math.abs(sum - (d.total ?? 0)) <= half;
        // a line whose quantity times price isn't its amount is named first: the total can agree with the wrong amounts
        const said = ok ? renderBi(msg("engine.runChecks.1", { sum: { money: sum, currency: d.currency } }))
          : lineBad.length ? b(lineBad.map((l) => `Line ${lines.indexOf(l) + 1}: ${fmt(l.qty)} × ${fmt(l.unitPrice)} is ${fmt(l.qty * l.unitPrice)}, the invoice says ${fmt(l.value)}`).join("; "),
            lineBad.map((l) => `Строка ${lines.indexOf(l) + 1}: ${fmt(l.qty, "ru")} × ${fmt(l.unitPrice, "ru")} = ${fmt(l.qty * l.unitPrice, "ru")}, в инвойсе указано ${fmt(l.value, "ru")}`).join("; "))
          : renderBi(msg("engine.linesTotal", { sum: { n: sum }, total: { n: d.total ?? 0 } }));
        return { d, ok, said: many ? renderBi(msg("engine.runChecks.2", { number: { code: `${d.number}` }, said: { text: said, noun: true } })) : said };
      });
      const bad = each.filter((x) => !x.ok);
      checks.push({ key: "math", label, state: bad.length ? "fail" : "pass",
        detail: bad.length ? b(bad.map((x) => x.said.en).join("; "), bad.map((x) => ruOf(x.said)).join("; ")) : b(each.map((x) => x.said.en).join("; "), each.map((x) => ruOf(x.said)).join("; ")),
        docs: (bad.length ? bad : each).map((x) => x.d.id) });
    }
  }
  // 3b. the transport document's references carry their own check digits: an air waybill's serial (IATA: its eighth
  //     digit is the first seven's remainder by seven) and each container's (ISO 6346); one that fails was mistyped or
  //     misprinted, and won't match the carrier's manifest
  //     (QA DCT-01, DCT-02: every container the document names, read whole, on any transport document that names them, a
  //     wagon's eight digits apart; an air waybill of other than 11 digits, and a flight that is no flight number, said)
  if (tr) {
    // (the 11 digits and the check digit are the airline's master bill's; a forwarder numbers its own house bill: manual run M1210 C-01)
    const awb = tr.type === "AWB" && !underHouseBill(st, s) ? (tr.number ?? "").replace(/\D/g, "") : "";
    const serial = awb.length === 11 ? awb.slice(3) : "";
    const badAwb = !!serial && !awbOk(serial);
    const shortAwb = !!awb && !serial;
    // (the airline's designator, two characters or three letters, then up to four digits and a letter: "SU 205")
    const badFlight = tr.type === "AWB" && !!tr.flight?.trim() && !/^([A-Z\d]{2}|[A-Z]{3})\s?\d{1,4}[A-Z]?$/i.test(tr.flight.trim());
    // (a road note's plates, the tractor's and the trailer's: each has digits, and letters, digits, spaces and dashes only;
    // needs source: each country's own plate format, QA DCT-05)
    const badPlates = [tr.plate, tr.trailer].filter((p): p is string => !!p?.trim()).filter((p) => !p.split(/[,;/]+/).every((x) => /\d/.test(x) && /^[\p{L}\d\s.-]+$/u.test(x.trim())));
    // (the vehicle's papers name the plates the consignment note does, QA RL-06; shortcut: letters as typed, a Latin A is no
    // Cyrillic А, until plates are read in the reader's own form)
    // (the TIR approval is the load compartment's: a semi-trailer's own, never its tractor's, so one of the note's plates on
    // it is enough, TIR Convention 1975 Annex 3; audit R2-83)
    const notOnVehicleDocs = tr.type !== "CMR" ? [] : (["VEHDOC", "TIRAPPR"] as const).flatMap((t) => { const d = docOf(st, s, t) ?? addedDocOf(st, s, t), has = new Set([...platesOf(d?.plate), ...platesOf(d?.trailer)].map(paperRef));
      const mine = [...platesOf(tr.plate), ...platesOf(tr.trailer)];
      if (!d || !has.size) return [];
      if (t === "TIRAPPR") return mine.some((p) => has.has(paperRef(p))) ? [] : mine.slice(-1).map((p) => ({ p, d }));
      return mine.filter((p) => !has.has(paperRef(p))).map((p) => ({ p, d })); });
    const listed = tr.container || (LADING_DOCS.includes(tr.type) ? s.refs.container : "");
    const boxes = (listed ?? "").split(/[,;\n]+/).flatMap((x) => containerList(x)).map(containerNo).filter((c) => !/^\d+$/.test(c));
    const badBoxes = boxes.filter((c) => !containerOk(c));
    // (a rail note's wagons: eight digits each, the eighth their check digit, QA DCT-09)
    const badWagons = tr.type === "CIM" ? (listed ?? "").split(/[,;\n]+/).map((x) => x.replace(/[\s-]/g, "")).filter((x) => /^\d+$/.test(x) && !wagonOk(x)) : [];
    if (awb || badFlight || badPlates.length || notOnVehicleDocs.length || badWagons.length || boxes.length) {
      const name = docOn(s, tr.type, "short");
      const bad = [...(badAwb ? [fragment(msg("engine.runChecks.3", { number: { text: docRef(name, tr.number) }, slice: { code: `${Number(serial.slice(0, 7)) % 7}` } }))] : []),
        ...(shortAwb ? [renderBi(msg("engine.awbDigits", { number: { text: docRef(name, tr.number) }, n: { code: `${awb.length}` } }))] : []),
        ...(badFlight ? [renderBi(msg("engine.flightForm", { craft: { text: modeTerms("air").journey }, f: { code: tr.flight!.trim() }, v: { text: name, noun: true } }))] : []),
        ...badPlates.map((p) => renderBi(msg("engine.plateForm", { p: { code: p.trim() }, v: { text: name, noun: true } }))),
        ...notOnVehicleDocs.map((x) => renderBi(msg("engine.plateNotOnVehicleDocs", { p: { code: x.p }, v: { text: name, noun: true }, d: { docType: x.d.type, short: true } }))),
        ...badWagons.map((w) => renderBi(w.length === 8 ? msg("engine.wagonDigit", { w: { code: w }, v: { text: name, noun: true }, d: { code: `${wagonDigit(w)}` } }) : msg("engine.wagonForm", { w: { code: w }, v: { text: name, noun: true } }))),
        ...badBoxes.map((c) => containerForm(c) ? renderBi(msg("engine.runChecks.4", { c: { code: `${c}` }, v: { text: name, noun: true }, c2: { code: `${containerDigit(c)}` } }))
          : renderBi(msg("engine.containerForm", { c: { code: c }, v: { text: name, noun: true } })))];
      checks.push({ key: "references", label: b("Transport references are well formed", "Транспортные номера имеют правильный формат"), state: bad.length ? "warn" : "pass",
        // (one sentence: each note after the first starts in lower case, "…should be 2; container BCLU4012246…", manual
        // run M1 F23)
        detail: bad.length ? b(bad.map((x, i) => (i ? lowerFirst(x.en) : x.en)).join("; "), bad.map((x, i) => (i ? lowerFirstRu(ruOf(x)) : ruOf(x))).join("; "))
          : b(listIn([serial ? `Air waybill ${tr.number}` : "", boxes.length ? `${fragment(msg("word.container", { n: { n: boxes.length } })).en} ${listIn(boxes, "en", { and: false })}` : ""].filter(Boolean), "en", { and: false }) + ": check digits hold", listIn([serial ? `Авианакладная ${tr.number}` : "", boxes.length ? `${ruOf(fragment(msg("word.container", { n: { n: boxes.length } })))} ${listIn(boxes, "ru", { and: false })}` : ""].filter(Boolean), "ru", { and: false }) + ": контрольные цифры верны"),
        docs: [tr.id] });
    }
  }
  // 3b1. the seals the documents name are the same ones (В-29): a flag, never held: customs reads them on the vehicle
  {
    const { docs, agree } = sealsAgree(st, s);
    if (docs.length > 1) {
      const said = (l: "en" | "ru") => docs.map((d) => `${l === "en" ? docOn(s, d.type, "short").en : ruOf(docOn(s, d.type, "short"))} ${d.seal!.trim()}`).join("; ");
      checks.push({ key: CHECK.seals, label: b("Seals are the same on the documents", "Пломбы совпадают в документах"), state: agree ? "pass" : "warn", docs: docs.map((d) => d.id),
        detail: renderBi(msg(agree ? "engine.sealsAgree" : "engine.sealsDiffer", { docs: { text: b(said("en"), said("ru")) } })) });
    }
  }
  // 3b2. the bill's freight, prepaid or collect, against the delivery terms: C and D rules have the seller carry the goods
  //     (the freight prepaid), E and F the buyer (QA DCT-10). A flag: a collect freight the buyer pays is added to the
  //     customs value or the invoice corrected, the broker's and importer's matter
  if (tr?.freight) {
    const rule = incotermOf(s.incoterm).rule, v = { text: docOn(s, tr.type, "short"), noun: true as const };
    const m = !rule ? undefined : tr.freight === "collect" && sellerCarries(s.incoterm) ? msg("engine.freightCollect", { v, rule: { code: rule } })
      : tr.freight === "prepaid" && termsOf(s.incoterm)?.carriage === "buyer" ? msg("engine.freightPrepaid", { v, rule: { code: rule } }) : undefined;
    checks.push({ key: CHECK.freight, label: b("Freight as the delivery terms ask", "Фрахт по условиям поставки"), state: m ? "warn" : "pass",
      detail: m ? renderBi(m) : renderBi(msg("engine.freightAgrees", { v, rule: { code: rule || s.incoterm } })), docs: [tr.id] });
  }
  // 3c. where the transport document brings the goods in, against the file's port of entry: the port a bill discharges
  //     at, the airport a waybill arrives at, the border post a consignment note or a multimodal bill delivers at. The
  //     post decides the customs office that sees the file and clears the goods; a document naming another post is
  //     sent back to its sender, and a file that names the wrong one is the importer's to correct (Correct the details).
  //     A place that is none of the posts (a port abroad a multimodal bill's sea leg ends at) is no comparison
  //     (manual run 8, M122). By sea on to a station inland, the bill discharges at an EAEU port, or delivers at the
  //     station itself: either is the file's way in (catalog.ts onByRail)
  if (tr) {
    const at = postNamed(st, s);
    if (at) {
      const same = at === s.post || (onByRail(s) && POSTS[at].mode === "sea");
      const doc = { text: docOn(s, tr.type, "short") }, there = { text: POSTS[at].name }, here = { text: POSTS[s.post]?.name ?? b(s.post) };
      checks.push({ key: "place", label: b("Transport document names the file's port of entry", "В транспортном документе указан пункт ввоза, заявленный в досье"), state: same ? "pass" : "fail",
        detail: renderBi(same ? msg("check.place.same", { doc, here: there }) : msg("check.place.other", { doc, there, here })), docs: [tr.id] });
    }
  }
  // 4. the importer, the declarant, named as consignee (ТК ЕАЭС ст. 83 п. 1 пп. 1: the declarant is the party to the deal or
  //    the one entitled to dispose of the goods), by its state registration (its ЕГРЮЛ record, the ОГРН)
  {
    // (the importer's identity the consignee is read against: its state registration, the paper on its account or the
    // number its account gives)
    const reg = docOf(st, s, "CR");
    const regNo = st.orgs[s.importer]?.ids.cr || reg?.number; // the account's ОГРН, checked at registration, before what a paper reads (RA2 file 6)
    const label = b("Importer is the consignee", "Импортер — грузополучатель");
    if (!tr || !regNo) checks.push({ key: "consignee", label, state: "pending", detail: !regNo ? b("Needs the importer's state registration on its account", "Нужна выписка из ЕГРЮЛ импортера в его учетной записи") : b("Waiting for the transport document", "Ожидается транспортный документ"), docs: [] });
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
      const viaBanks = toShipper && throughBanks(s);
      // (an eBL to order that reached the importer makes it the holder entitled to the goods, whoever it was made out to)
      const held = negotiable && tr.ebl?.form === "to_order" && reached;
      const named = (tr.consignee === s.importer || toBank || toShipper || held) && (reg?.holder ?? s.importer) === s.importer;
      checks.push({ key: "consignee", label, state: named ? "pass" : "fail",
        // (read by every party on the file, the importer among them: the fact, by the licence's number, naming no one)
        detail: !named ? renderBi(msg("engine.runChecks.5", { type: { docType: tr.type, short: true }, number: { code: `${regNo}` } }), { st, s })
          : held && !toShipper && !toBank && tr.consignee !== s.importer ? renderBi(msg("engine.consignee.held", { importer: { org: s.importer }, number: { code: regNo } }), { st, s })
          // how title passes, never where the bill is now: that is the originals' row's to say, from the one answer for it
          // (bills.ts originalsAt); run 1 of the manual runs, 15 November, read "endorsed to" here before anyone had
          : toShipper ? renderBi(msg("engine.consignee.toShipper", { importer: { org: s.importer }, via: { key: viaBanks ? (s.payment === "cad" ? "paid" : "released") : !tr.ebl ? "courier" : "none" },
            number: { code: regNo } }), { st, s })
          : toBank && !negotiable ? renderBi(msg("engine.consignee.toBank", { bank: { org: bank! }, pay: { key: s.payment === "lc" ? "lc" : s.payment === "cad" ? "cad" : "other" }, importer: { org: s.importer },
            number: { code: regNo } }), { st, s })
          : toBank ? renderBi(msg(s.payment === "lc" ? "engine.consignee.creditBank" : "engine.consignee.collectingBank", { bank: { org: bank! }, importer: { org: s.importer }, number: { code: regNo } }), { st, s })
          : renderBi(msg("engine.consignee.named", { importer: { org: s.importer }, type: { docType: tr.type, short: true }, number: { code: regNo } }), { st, s }),
        // the licence is the importer's account's, not the file's
        docs: [tr.id] });
    }
  }
  // 4b. the delivery order against the bill it is issued against: the bill's number, its consignee or the importer, the
  //     containers it names and no more packages than the bill carries (QA LB-12); each only where the order states it
  {
    const o = docOf(st, s, "DO");
    if (o && tr && (o.against?.trim() || o.consignee !== undefined || o.container?.trim() || o.packages)) {
      const d = { docType: "DO" as const, short: true as const }, v = { text: docOn(s, tr.type, "short"), noun: true as const }, norm = (x?: string) => containerNo(x ?? "");
      const heldBy = [tr.consignee, s.importer, tr.ebl?.holder];
      const had = new Set((tr.container || s.refs.container || "").split(/[,;\n]+/).flatMap((x) => containerList(x)).map(norm));
      const names = (o.container ?? "").split(/[,;\n]+/).flatMap((x) => containerList(x)).map(norm).filter(Boolean);
      const off = [
        ...(o.against?.trim() && norm(o.against) !== norm(tr.number) ? [msg("engine.doBill", { d, a: { code: o.against.trim() }, v, n: { code: tr.number } })] : []),
        ...(o.consignee !== undefined && !heldBy.includes(o.consignee) ? [msg("engine.doConsignee", { d, who: { text: o.consignee ? st.orgs[o.consignee]?.name ?? b(o.consignee) : b("another party", "другое лицо") }, v })] : []),
        ...(had.size ? names.filter((c) => !had.has(c)).map((c) => msg("engine.doContainer", { d, c: { code: c }, v })) : []),
        ...(o.packages && tr.packages && o.packages > tr.packages ? [msg("engine.doPackages", { d, n: { n: o.packages }, m: { n: tr.packages }, v })] : []),
      ];
      const said = off.map((m) => renderBi(m));
      checks.push({ key: CHECK.deliveryOrder, label: b("Delivery order matches the bill", "Деливери-ордер соответствует коносаменту"), state: off.length ? "fail" : "pass",
        detail: off.length ? b(said.map((x, i) => (i ? lowerFirst(x.en) : x.en)).join("; "), said.map((x, i) => (i ? lowerFirstRu(ruOf(x)) : ruOf(x))).join("; "))
          : renderBi(msg("engine.doAgrees", { d, v })), docs: [o.id, tr.id] });
    }
  }
  // 5. no paper issued for one consignment is on another file
  checks.push(reuseCheck(st, s));
  // 5b. every certificate on the file in force on its day (declared.ts validOn: the day the declaration is registered for a
  //     certificate or declaration of conformity, the day the goods arrive for the rest): one that has run out is no
  //     certificate for these goods
  {
    const certs = s.checklist.filter((i) => i.doc && !isAsk(i) && entryKind(i.type) === "certificate").map((i) => st.docs[i.doc!]).filter((d): d is Doc => !!d?.validUntil);
    if (certs.length) {
      const out = certs.filter((d) => homeDay(d.validUntil!) < validOn(s, d.type));
      const ran = (d: Doc) => homeDay(d.validUntil!) < homeDay(clock());
      // (a certificate or declaration of conformity for serial production runs five years at most, unless its technical
      // regulation says otherwise: Решение Коллегии ЕЭК № 44, пп. 79, 112; a flag, the regulation may allow longer, QA DOP-03)
      const long = certs.filter((d) => (d.type === "COC" || d.type === "DOCONF") && !!d.date && d.validUntil!.slice(0, 10) > `${Number(d.date.slice(0, 4)) + 5}${d.date.slice(4, 10)}`);
      const said = { st, s };
      checks.push({ key: "validity", label: b("Certificates in force on the day the declaration is registered", "Сертификаты действуют на день регистрации ДТ"), state: out.length ? "fail" : long.length ? "warn" : "pass",
        // each by name and date, as the one that runs out is: never a count, as the check is the file's and a viewer's
        // list names only the certificates released to it
        detail: out.length
          ? renderBi(msg("check.validity.pass", { certs: { list: out.map((d) => ({ msg: msg("check.validity.out", { doc: { doc: d.id, short: true, numbered: true }, ran: { key: ran(d) ? "yes" : "no" }, until: { date: d.validUntil } }) })), join: "semi" } }), said)
          : long.length ? renderBi(msg("check.validity.pass", { certs: { list: long.map((d) => ({ msg: msg("check.validity.long", { doc: { doc: d.id, short: true, numbered: true }, until: { date: d.validUntil }, on: { date: d.date } }) })), join: "semi" } }), said)
          : renderBi(msg("check.validity.pass", { certs: { list: certs.map((d) => ({ msg: msg("check.validity.one", { doc: { doc: d.id, short: true, numbered: true }, until: { date: d.validUntil } }) })), join: "semi" } }), said),
        docs: (out.length ? out : long.length ? long : certs).map((d) => d.id) });
    }
  }
  // 5b'. each conformity document's applicant: the importer, or the goods' maker (the seller where it makes them, a maker
  //     the invoice's lines name), or the maker's authorised representative, which Sila can't tell: any other is flagged,
  //     never held (Решение Совета ЕЭК № 130, п. 10; QA DOP-02)
  {
    const conf = s.checklist.filter((i) => i.doc && !isAsk(i) && (i.type === "COC" || i.type === "DOCONF")).map((i) => st.docs[i.doc!]).filter((d): d is Doc => !!d && !!applicantOf(d));
    if (conf.length) {
      const imp = st.orgs[s.importer], makers = [st.orgs[s.exporter], ...goodsLines(st, s).flatMap((l) => (l.maker ? [{ name: b(l.maker), short: b(l.maker) }] : []))];
      // (the applicant as printed, with its ИНН, ОГРН or address after the name, as the registers print it)
      const names = (o: Pick<Org, "name" | "short" | "ids"> | undefined, d: Doc) => !!o && !!printedParty([{ id: "", ...o }], applicantOf(d));
      const other = conf.filter((d) => !names(imp, d) && !makers.some((m) => names({ ...m, ids: {} }, d)));
      checks.push({ key: CHECK.applicant, label: b("Conformity documents issued to the importer or the maker", "Документы о соответствии выданы импортеру или изготовителю"), state: other.length ? "warn" : "pass",
        detail: renderBi(msg("check.validity.pass", { certs: { list: (other.length ? other : conf).map((d) => ({ msg: other.length
          ? msg("check.applicant.other", { doc: { doc: d.id, short: true, numbered: true }, name: { code: applicantOf(d)! }, imp: { text: imp?.name ?? b(s.importer) } })
          : msg("check.applicant.ok", { doc: { doc: d.id, short: true, numbered: true }, name: { code: applicantOf(d)! } }) })), join: "semi" } }), { st, s }),
        docs: (other.length ? other : conf).map((d) => d.id) });
    }
  }
  // 5c. the exporting country's certificate is for these goods: the veterinary certificate on goods under veterinary
  //     control, one for each consignment (Положение о едином порядке ветеринарного контроля, Решение КТС № 317,
  //     п. 3.8, 6.3), else a health certificate where one was sent. The batches it names are the packing list's, and it
  //     was issued after they were made and before they left: one for other batches, or dated after the goods shipped,
  //     is no certificate for this consignment
  {
    const hcType: "VET" | "HEALTH" = docOf(st, s, "VET") ? "VET" : "HEALTH";
    const hc = docOf(st, s, hcType);
    if (hc) {
      const named = hc.covers?.batches ?? [], packed = [...new Set(batched.lines.map((l) => l.batch?.trim()).filter(Boolean) as string[])];
      const other = packed.length ? named.filter((x) => !packed.includes(x.trim())) : [];
      const left = s.etd ?? tr?.date;
      const late = !!hc.date && !!left && homeDay(hc.date) > homeDay(left);
      // issued after the goods were made: the latest production it says it covers, or the packing list's (or invoice's)
      const made = hc.produced ?? batched.lines.map((l) => l.produced).filter((x): x is string => !!x).sort().pop();
      const early = !!hc.date && !!made && homeDay(hc.date) < homeDay(made);
      // and every food batch shipped is on it, once it names batches
      const goods = goodsLines(st, s);
      const foodBatches = [...new Set(batched.lines.filter((l, i) => { const hs = goods[i]?.hs || l.hs; return !!hs && batchedBy(lineOf(hs)?.agencies ?? []); }).map((l) => l.batch?.trim()).filter((x): x is string => !!x))];
      const leftOut = named.length ? foodBatches.filter((x) => !named.some((n) => n.trim() === x)) : [];
      const name = docOn(s, hcType, "short");
      const bad = [
        // (batches on the certificate that aren't packed and batches packed that aren't on it are one difference, said once with both documents: manual run M1210 D-02)
        ...(other.length && leftOut.length ? [fragment(msg("engine.health.batchesDiffer", { cert: { text: docRef(name, hc.number) }, n: { n: other.length }, other: { list: other.map((x) => ({ code: x })), join: "bare" }, on: { docType: batched.type }, m: { n: leftOut.length }, left: { list: leftOut.map((x) => ({ code: x })), join: "bare" } }))]
          : other.length ? [fragment(msg("engine.health.otherBatches", { cert: { text: docRef(name, hc.number) }, n: { n: other.length }, other: { list: other.map((x) => ({ code: x })), join: "bare" }, on: { docType: batched.type }, packed: { list: packed.map((x) => ({ code: x })), join: "bare" } }))] : []),
        ...(late ? [other.length ? fragment(msg("engine.runChecks.6", { date: { date: hc.date! }, left: { date: left! } }))
          : fragment(msg("engine.runChecks.7", { number: { text: docRef(name, hc.number) }, date: { date: hc.date! }, left: { date: left! } }))] : []),
      ];
      // (the certificate named once: what follows says "it")
      const it = () => (bad.length ? b("it", "он") : docRef(name, hc.number));
      if (early) { const w = it(); bad.push(fragment(msg("engine.runChecks.14", { w: { text: w }, date: { date: hc.date! }, made: { date: made! } }))); }
      if (leftOut.length && !other.length) { const w = it(); bad.push(fragment(msg("engine.health.leftOut", { w: { text: w }, n: { n: leftOut.length }, left: { list: leftOut.map((x) => ({ code: x })), join: "bare" }, on: { docType: batched.type } }))); }
      if (packed.length && named.length || left || early) checks.push({ key: "certificate-goods", label: hcType === "VET" ? b("Veterinary certificate is for these goods", "Ветеринарный сертификат выдан на эти товары") : b("Health certificate is for these goods", "Санитарный сертификат выдан на эти товары"), state: bad.length ? "fail" : "pass",
        detail: bad.length ? fragment(msg("check.validity.pass", { certs: { list: bad.map((x) => ({ text: x })), join: "semi" } }))
          : fragment(msg("engine.health.pass", { number: { code: hc.number ?? "" }, has: { key: named.length ? "yes" : "no" }, batches: { list: named.map((x) => ({ code: x })), join: "bare" }, left: { key: left ? "yes" : "no" } })),
        docs: [hc.id] });
    }
  }
  // 5c. the exporting establishment the veterinary certificate names is one the import permit names, where the permit
  //     names them: goods come in only from establishments on the register and the permit (the Regulation on veterinary
  //     control, points 3.16, 6.1). Rosselkhoznadzor decides at the border; a flag (QA RG-09)
  {
    const e = establishmentOnPermit(st, s);
    if (e) checks.push({ key: CHECK.establishment, label: b("The certificate's establishment on the import permit", "Предприятие из ветеринарного сертификата указано в разрешении на ввоз"), state: e.ok ? "pass" : "warn", docs: e.docs,
      detail: renderBi(e.ok ? msg("check.establishment.pass", { est: { code: e.est }, vet: { docType: "VET" }, permit: { docType: "IMPPERMIT" } })
        : msg("check.establishment.off", { est: { code: e.est }, list: { list: e.named.map((x) => ({ code: x })), join: "or" }, vet: { docType: "VET" }, permit: { docType: "IMPPERMIT" } })) });
  }
  // 5d. a certificate of analysis reports on one batch: every batch the packing list ships has one naming it, and none
  //     names a batch not shipped (Federal Law No. 61-FZ: the batch's quality certificate; Rospotrebnadzor: the batch's analysis).
  //     One document may carry the certificates of several batches
  {
    // (each as last sent: a corrected one stands in place of the first, which stays on the record)
    const on = [...new Set([...s.docs, ...s.checklist.filter((i) => !isAsk(i)).map((i) => i.doc)])].filter((id): id is string => !!id);
    const coas = on.filter((id) => !on.some((o) => st.docs[o]?.supersedes === id)).map((id) => st.docs[id]).filter((d): d is Doc => !!d && d.type === "COA");
    const packed = [...new Set(batched.lines.map((l) => l.batch?.trim()).filter((x): x is string => !!x))];
    const named = new Set(coas.flatMap((d) => (d.covers?.batches ?? []).map((x) => x.trim()).filter(Boolean)));
    if (coas.length && packed.length && named.size) {
      const without = packed.filter((x) => !named.has(x)), other = [...named].filter((x) => !packed.includes(x));
      const list = (xs: string[], l: "en") => listIn(xs, l, { and: false });
      const bad = [
        ...(without.length ? [b(`${batchWord(without.length).en} ${list(without, "en")} on ${batched.en} ${without.length > 1 ? "have" : "has"} no certificate of analysis`, `${upperFirst(ruOf(batchWord(without.length)))} ${listIn(without, "ru", { and: false })} из документа «${ruOf(batched)}»: нет сертификата анализа`)] : []),
        ...(other.length ? [fragment(msg("engine.analysis.otherBatches", { coa: { docType: "COA" }, n: { n: other.length }, other: { list: other.map((x) => ({ code: x })), join: "and" }, on: { docType: batched.type } }))] : []),
      ];
      checks.push({ key: "analysis-batches", label: b("A certificate of analysis for each batch", "Сертификат анализа на каждую партию"), state: bad.length ? "fail" : "pass",
        detail: bad.length ? renderBi(msg("check.validity.pass", { certs: { list: bad.map((x) => ({ text: x })), join: "semi" } })) : renderBi(msg("engine.batches", { batches: { list: packed.map((x) => ({ code: x })), join: "bare" } })),
        docs: coas.map((d) => d.id) });
    }
  }
  // 5f. (paid in advance: who paid, from which account and in which currency is between the buyer, its bank or agent and
  //     the seller, who traces the money by its reference; Sila checks none of it and calls nothing a fraud. The seller's
  //     word that the money reached its account is what the file waits on: the owner, audit 3 TF-01, 29 December)
  // (whether a payment goes to the seller's own account is the importer's and its bank's to check, never Sila's: the
  // owner, 6 November. The seller's verified accounts stay on its company and on its collection instruction)
  // 5e. medicines come in on an invoice naming their maker (the finished product's manufacturer, the marketing
  //     authorisation holder or the batch release site), and each one's batch and manufacturing and expiry dates: each
  //     batch is imported on its maker's quality certificate (Federal Law No. 61-FZ, Art. 47(4), 49). Medicines are the lines
  //     the Ministry of Health's list names (agency 8, law-ru.ts)
  const medicines = inv ? medicineLines(st, s, inv) : [];
  if (inv && medicines.length) {
    const maker = inv.producerName?.trim();
    const medical = medicines;
    const undated = medical.filter((x) => !x.l.batch?.trim() || !x.l.produced || !x.l.expires);
    const lines = listIn(undated.map((x) => x.n), "en", { and: false });
    const gaps = [
      ...(maker ? [] : [b("the maker", "изготовитель")]),
      ...(undated.length ? [fragment(msg("engine.runChecks.10", { lines: { code: `${lines}` } }))] : []),
    ];
    checks.push({ key: "invoice-maker", label: b("Invoice names the maker, each batch and its dates", "В инвойсе указаны изготовитель, каждая партия и ее даты"), state: gaps.length ? "warn" : "pass",
      detail: gaps.length
        ? renderBi(msg("engine.maker.gaps", { gaps: { list: gaps.map((g) => ({ text: g })) } }))
        : medical.length ? fragment(msg("engine.maker.batches", { maker: { code: maker ?? "" }, batches: { list: medical.map((x) => ({ code: x.l.batch ?? "" })), join: "bare" } })) : b(maker!),
      docs: [inv.id] });
  }
  // 5g. food in date when it arrives (ТР ТС 021/2011: food is in circulation only within its shelf life): food that runs
  //     out before it lands can't be released, and the seller ships other goods; and the packing list gives every food
  //     item's expiry date, which is what the shelf life is checked against: one without them goes back to its sender
  {
    const goods = goodsLines(st, s);
    const foods = (pl?.lines ?? []).filter((l, i) => isFoodLine(goods[i]?.hs || l.hs));
    const food = foods.filter((l) => !!l.expires), undated = foods.filter((l) => !l.expires);
    if (pl && foods.length) {
      const by = arrivesOn(s);
      const gone = food.filter((l) => homeDay(l.expires!) <= by);
      const soonest = [...food].sort((a, c) => a.expires!.localeCompare(c.expires!))[0];
      const lapsed = gone.length ? b(gone.map((l) => `${l.desc.en} runs out on ${fmtDate(l.expires!, "en")}`).join("; ") + (s.eta ? `, by the time it arrives (${fmtDate(s.eta, "en")})` : ""), gone.map((l) => `срок годности «${ruOf(l.desc)}» истекает ${fmtDate(l.expires!, "ru")}`).join("; ") + (s.eta ? `, к моменту прибытия (${fmtDate(s.eta, "ru")})` : "")) : undefined;
      const safety = citeText(cite("tr-ts-021"));
      const missing = undated.length ? b(`The packing list gives no expiry date for ${listIn(undated.map((l) => l.desc.en), "en")}: the shelf life of each food item on arrival is checked against it (${safety.en})`, `Упаковочный лист не указывает срок годности для: ${listIn(undated.map((l) => ruOf(l.desc)), "ru")}; по нему проверяется срок годности каждой позиции продовольствия на момент прибытия (${ruOf(safety)})`) : undefined;
      const wrong = [lapsed, missing].filter((x): x is Bi => !!x);
      checks.push({ key: "shelf-life", label: b("Food in date when it arrives", "Продовольствие в пределах срока годности на момент прибытия"), state: wrong.length ? "fail" : "pass",
        detail: wrong.length ? fragment(msg("check.validity.pass", { certs: { list: wrong.map((x) => ({ text: x })), join: "stop" } }))
          : renderBi(msg("engine.runChecks.11", { desc: { text: soonest.desc }, expires: { date: soonest.expires! } })),
        docs: [pl.id] });
    }
  }
  // 5j. vehicles on their type approval (ОТТС, or the certificate of the construction's safety, СБКТС: ТР ТС 018/2011,
  //     пп. 7, 8: a vehicle type is released for circulation on the approval of its type; manual run 08 had an approval for
  //     other models pass); the document covers every unit of the models it names (its validity is 5b's). Radio-electronic
  //     equipment has no approval of type: its notification is another body's and is no type approval (L1-08)
  {
    const radio = goodsLines(st, s).map((l, i) => ({ l, n: i + 1 })).filter(({ l }) => onList(TYPE_APPROVED, l.hs));
    const t = docOf(st, s, "TYPE");
    if (radio.length && t?.covers?.models?.length) {
      const approved = t.covers.models;
      const missing = [...new Set(radio.map(({ l }) => l.model).filter((m): m is string => !!m && !approved.includes(m)))];
      // (a line with no model can't be compared: it is said, never passed unseen; manual run 08 again, 20 December: the
      // reader left the invoice's models blank and an approval for other models went without a word)
      const unnamed = radio.filter(({ l }) => !l.model?.trim()).map(({ n }) => n);
      checks.push({ key: "type-approval", label: b("Type approval for the models", "Одобрение типа на модели"), state: missing.length ? "fail" : unnamed.length ? "warn" : "pass",
        detail: missing.length ? renderBi(msg("engine.typeApproval.missing", { name: { docType: "TYPE", short: true }, number: { code: t.number ?? "" }, models: { list: missing.map((x) => ({ code: x })), join: "bare" } }), { st, s })
          : unnamed.length ? fragment(msg("engine.typeApproval.unnamed", { lines: { code: listIn(unnamed.map(String), "en", { and: false }) }, number: { code: t.number ?? "" } }))
          : fragment(msg("engine.typeApproval.covers", { number: { code: t.number ?? "" }, models: { list: approved.map((x) => ({ code: x })), join: "bare" } })),
        docs: [t.id] });
    }
  }
  // 5k. live animals enter only through a post equipped for veterinary control (Решение КТС № 317, the Regulation on
  //     veterinary control): the file's post, the importer's to change, not a document's. Shown, not held: routing the
  //     goods is customs' (the owner, 28 October)
  {
    const live = goodsLines(st, s).filter((l) => (lineOf(l.hs)?.agencies ?? []).includes(1) && onList(LIVE_ANIMALS, l.hs));
    if (live.length && s.post && !VET_POSTS.includes(s.post)) {
      const post = POSTS[s.post]?.name ?? b(s.post);
      checks.push({ key: "entry", label: b("Live animals enter at a post with a veterinary quarantine", "Живые животные ввозятся через пост с ветеринарным карантином"), state: "fail",
        detail: renderBi(msg("engine.entry.noQuarantine", { post: { text: post }, posts: { list: VET_POSTS.map((p) => ({ text: POSTS[p].name })) } })), docs: [] });
    }
  }
  // 6. the documents say what the file declares: each line's code on the invoice, the packing list and the certificate
  //    of origin, and its quantity on the invoice (the others state packages and weights; no quantity where the importer
  //    gave estimates when opening the file)
  {
    const label = b("Documents match what the file declares", "Документы соответствуют заявленному в досье");
    const coo = docOf(st, s, "COO");
    // (an invoice shipped in parts lists the whole order: the file declares the part its packing list lists, at the
    // invoice's prices, and the reuse check holds the parts to the invoice)
    // (and invoices in several parts compared once all of them are in)
    const ds = ([inParts(st, s) ? undefined : wholeDocOf(st, s, "INV"), wholeDocOf(st, s, "PL"), wholeDocOf(st, s, "COO")].filter(Boolean) as Doc[]).filter((d) => d.lines?.length);
    if (!inv || !s.lines.length) checks.push({ key: "declared", label, state: "pending", detail: b("Waiting for the invoice", "Ожидается инвойс"), docs: [] });
    else if (!shippedInvoice(st, s)) checks.push({ key: "declared", label, state: "pending", detail: b("Waiting for the packing list: it lists the part of the invoice this shipment carries", "Ожидается упаковочный лист: в нем указана часть инвойса, которую везет эта поставка"), docs: [] });
    else {
      const six = (hs: string) => hs.replace(/\D/g, "").slice(0, 6);
      // (a code that differs is the importer's and its broker's to weigh, never the supplier's to correct: the
      // classification is theirs, so it is flagged and nothing is sent back for it, the owner, 8 November)
      const diffs: { text: Bi; doc: string; also?: string[]; code?: true }[] = [];
      for (const d of ds) {
        const on = b(`the ${lowerFirst(docOn(s, d.type).en)}`, ruOf(docOn(s, d.type)));
        // (several invoices or packing lists read as one: a line's difference is the part's that lists it, a
        // count that differs every part's)
        const parts = PARTED.includes(d.type) ? partDocs(st, s, d.type) : [d];
        const from = (i: number) => { let n = i; for (const p of parts) { const k = p.lines?.length ?? 0; if (n < k) return p.id; n -= k; } return d.id; };
        // a document of origin for the tariff preference covers only the goods of the country it was issued in: matched
        // by goods, the others aren't its (the origin check says which goods no document of origin covers)
        const own = d.id === coo?.id && (d.form === "a" || d.form === "declaration" || d.form === "agreement") ? cooLines(d, s.lines) : undefined;
        const ofCountry = d.issuedIn || s.origin.country;
        const mine = own ? s.lines.filter((l, i) => own[i] || l.origin === ofCountry).length : s.lines.length;
        if (own && own.filter(Boolean).length < d.lines!.length) diffs.push({ doc: d.id, text: b(`${on.en.charAt(0).toUpperCase()}${on.en.slice(1)} lists goods the file doesn't declare`, `${upperFirst(ruOf(on))} указывает товары, не заявленные в досье`) });
        else if (d.lines!.length !== mine) diffs.push({ doc: d.id, also: parts.map((p) => p.id), text: b(`The file declares ${countOf("tariffLine", mine).en}${own ? ` of ${landIn(ofCountry).en}` : ""}; ${on.en} has ${d.lines!.length}`, `В досье заявлено ${ruOf(countOf("tariffLine", mine))}${own ? ` (страна происхождения — ${ruOf(land(ofCountry))})` : ""}; в документе «${ruOf(on)}» — ${d.lines!.length}`) });
        s.lines.forEach((l, i) => {
          const x = own ? own[i] : d.lines![i];
          if (!x) return;
          // (the goods line named where the file has several: one alone is the file's goods, named beside it already)
          const g = b(noStop(l.desc.en), noStop(ruOf(l.desc))), many = s.lines.length > 1;
          // (a packing list that gives no code for a line has nothing to compare)
          if (x.hs && six(x.hs) !== six(l.hs)) diffs.push({ code: true, doc: own ? d.id : from(i), text: fragment(many ? msg("engine.runChecks.13", { g: { text: g }, hs: { code: `${six(l.hs)}` }, hs2: { code: `${six(x.hs)}` }, on: { text: on } }) : msg("engine.runChecks.13b", { hs: { code: `${six(l.hs)}` }, hs2: { code: `${six(x.hs)}` }, on: { text: on } })) });
          if (!l.estimate && d.id === inv.id && x.qty !== l.qty) diffs.push({ doc: from(i), text: b(`${many ? `${g.en}: ` : ""}${fmt(l.qty)} ${l.unit} on the file, ${fmt(x.qty)} on ${on.en}`, `${many ? `${ruOf(g)}: ` : ""}${fmt(l.qty, "ru")} ${l.unit} в досье, ${fmt(x.qty, "ru")} в документе «${ruOf(on)}»`) });
        });
      }
      // what goes back is only what its sender puts right (a quantity, a line); the codes that differ are said too
      const errs = diffs.filter((x) => !x.code), ordered = [...errs, ...diffs.filter((x) => x.code)];
      const said = (xs: typeof diffs) => { const shown = xs.slice(0, 2), more = xs.length - shown.length; return fragment(msg("said.itemsMore", { items: { list: shown.map((x) => ({ text: x.text })), join: "semi" }, more: { code: more ? `${more}` : "" } })); };
      const sent = [...new Set(errs.flatMap((x) => [x.doc, ...(x.also ?? [])]))];
      checks.push({ key: "declared", label, state: errs.length ? "fail" : diffs.length ? "warn" : "pass",
        detail: diffs.length ? said(ordered)
          : b(`Codes and quantities agree on ${joinBi(ds.map((d) => b(`the ${lowerFirst(docOn(s, d.type).en)}`, `«${ruOf(docOn(s, d.type))}»`))).en}`, `Коды и количества совпадают в документах: ${listIn(ds.map((d) => ruOf(docOn(s, d.type))), "ru")}`),
        docs: errs.length ? sent : diffs.length ? [...new Set(diffs.flatMap((x) => [x.doc, ...(x.also ?? [])]))] : ds.map((d) => d.id),
        // (each document sent back is told its own errors, not the codes)
        ...(errs.length && errs.length < diffs.length ? { why: Object.fromEntries(sent.map((id) => [id, said(errs.filter((x) => x.doc === id || x.also?.includes(id)))])) } : {}) });
    }
  }
  // 7. origin: the file, the invoice and the certificate of origin name the same country for each line; a preference
  //    is backed by its document of origin; no goods of an origin the law bars, whole or by their code (the embargo)
  checks.push(originCheck(st, s, inv));
  { const c = addedCheck(st, s, inv, tr); if (c) checks.push(c); }
  // 8. the exporting country's export declaration, when the file has one, states the goods and value the invoice does
  {
    const c = exportCheck(st, s, inv);
    if (c) checks.push(c);
  }
  // 8b. the invoice is on the deal's delivery terms (rule and named place)
  checks.push(termsOfAll(s, partDocs(st, s, "INV")));
  // a change of truck on the way: the chain of carriers; one item in parts: its classification decision (road.ts)
  for (const c of [chainCheck(st, s), vehicleCheck(st, s), partsCheck(st, s)]) if (c) checks.push(c);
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
  // 9a. under any other payment, the same two of them (QA DCT-08, DCT-04): the invoice made out to the importer, the
  //     declarant, a party to the deal (ТК ЕАЭС ст. 83 п. 1 пп. 1), else a flag; under CIF and CIP the insurance for
  //     110 % of the invoice in its currency (Incoterms 2020, A5), a flag only, the deal's matter and not customs'
  if (s.payment !== "lc") {
    const buyer = madeOutTo(st, s, inv);
    if (buyer && inv) checks.push({ key: CHECK.buyer, label: b("Invoice made out to the importer", "Инвойс выставлен на импортера"), state: buyer.ok ? "pass" : "warn", detail: b(upperFirst(buyer.m.en), upperFirst(ruOf(buyer.m))), docs: [inv.id] });
    const rule = incotermOf(inv?.incoterm || s.incoterm).rule, ins = insuranceDoc(st, s);
    const cover = rule === "CIF" || rule === "CIP" ? insuranceAgainst(s, ins, inv, tr, { currency: inv?.currency?.trim().toUpperCase() || s.currency, rule }) : [];
    if (cover.length) {
      const bad = cover.filter((x) => !x.ok), m = (bad.length ? bad : cover)[0].m;
      checks.push({ key: CHECK.insurance, label: b("Insurance as the Incoterms rule asks", "Страхование по правилу Инкотермс"), state: bad.length ? "warn" : "pass", detail: b(upperFirst(m.en), upperFirst(ruOf(m))), docs: [ins!.id] });
    }
  }
  // 9b. the invoice against the foreign trade contract it is under (QA DCT-03): dated within the contract's term, in its
  //     currency, for no more than its amount, under its Incoterms rule. A flag: the deal's terms are its parties', and
  //     customs reads them from the contract in box 44 (Решение КТС № 257)
  {
    const k = docOf(st, s, "CONTRACT");
    if (inv && k) {
      const no = { code: k.number ?? "" }, ic = inv.currency?.trim().toUpperCase() || s.currency, cc = k.currency?.trim().toUpperCase();
      const iw = incotermOf(inv.incoterm || s.incoterm), cw = k.incoterm ? incotermOf(k.incoterm) : undefined, ir = iw.rule, cr = cw?.rule ?? "";
      const bad = [
        ...(inv.date && k.validUntil && homeDay(inv.date) > homeDay(k.validUntil) ? [fragment(msg("check.contract.late", { date: { date: inv.date }, number: no, until: { date: k.validUntil } }))] : []),
        ...(cc && cc !== ic ? [fragment(msg("check.contract.currency", { ic: { code: ic }, cc: { code: cc } }))] : []),
        ...((!cc || cc === ic) && k.total && inv.total && inv.total > k.total + 0.005 ? [fragment(msg("check.contract.over", { total: { money: inv.total, currency: ic }, number: no, ctotal: { money: k.total, currency: ic } }))] : []),
        ...(cr && ir && cr !== ir ? [fragment(msg("check.contract.rule", { ir: { code: ir }, cr: { code: cr } }))] : []),
        // the same rule at another place (graph 20 of the declaration carries the rule and the geographical point)
        ...(cr && cr === ir && cw?.place && iw.place && !samePlace(cw.place, iw.place) ? [fragment(msg("check.contract.place", { rule: { code: ir }, ip: { code: iw.place }, cp: { code: cw.place } }))] : []),
        // an invoice dated before its contract: a flag, never an error (ГК РФ ст. 425 п. 2: the contract may reach back)
        ...(inv.date && k.date && homeDay(inv.date) < homeDay(k.date) ? [fragment(msg("check.contract.before", { date: { date: inv.date }, number: no, cdate: { date: k.date } }))] : []),
      ];
      if (bad.length || k.validUntil || cc || k.total || cr) {
        const said = bad.length ? bad : [fragment(msg("check.contract.pass", { number: no }))];
        checks.push({ key: CHECK.contract, label: b("Invoice within the contract's terms", "Инвойс в рамках условий контракта"), state: bad.length ? "warn" : "pass",
          detail: b(upperFirst(said.map((x) => x.en).join("; ")), upperFirst(said.map((x) => ruOf(x)).join("; "))), docs: [inv.id, k.id] });
      }
    }
  }
  // 9c. an import contract of 3 million roubles or more is registered with the authorised bank, which gives it its unique
  //     number, and the declaration carries the number with the contract in box 44 (Инструкция Банка России № 181-И,
  //     п. 4.1, 4.3 (as the Указание № 6819-У wrote it), 5.7; filing.ts box44). A flag: the registration is the bank's (QA RC-11)
  {
    const u = contractToRegister(st, s);
    if (u) checks.push({ key: CHECK.unk, label: b("The contract's unique number (UNK)", "Уникальный номер контракта (УНК)"), state: u.unk && unkForm(u.unk, st.docs[u.doc]?.date) ? "pass" : "warn", docs: [u.doc],
      detail: renderBi(u.unk ? (unkForm(u.unk, st.docs[u.doc]?.date) ? msg("check.unk.pass", { unk: { code: u.unk } }) : msg("check.unk.form", { unk: { code: u.unk } })) : msg(u.running ? "check.unk.running" : "check.unk.none", { rub: { money: u.rub, currency: HOME.currency.code } })) });
  }
  // 10. issuers verified, documents signed and unaltered
  {
    const ds = s.checklist.filter((i) => i.doc && !isAsk(i)).map((i) => st.docs[i.doc!]).filter(Boolean);
    // a sender this file needs verified: the importer's side, a company its eBL passes through (kybNeed). Any other
    // sender signs its documents in Sila and isn't asked to verify: a duty-free origin rests on the certificate of origin,
    // which the chamber that issued it vouches for, not on the producer's papers.
    const chain = s.billKind === "ebl" ? [s.exporter, s.line, s.bl?.issuer, s.agent, ...(throughBanks(s) ? [s.bank, s.sellerBank, s.bankHold?.bank] : [])] : [];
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
    checks.push({ key: "issuer", label: b("Documents signed by their senders", "Документы подписаны их отправителями"), state: !ds.length ? "pending" : notes.length ? "warn" : "pass",
      detail: !ds.length ? b("No documents yet", "Документов пока нет")
        : notes.length ? b(notes.map((x) => x.en).join(". "), notes.map((x) => ruOf(x)).join(". "))
          // (no count: the check is the file's, each viewer's list names only the documents released to it)
          : renderBi(msg("check.issuers.pass")), docs: ds.map((d) => d.id) });
  }
  return checks;
}

/** The documents against the letter of credit's terms, once the credit is in: only what its fields state is compared. */
const GENERIC_PLACE = /\b(port|seaport|airport|international|intl|terminal|city|border|container|the|of)\b/g;
const placeWords = (x: string) => x.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^\p{L}\p{N}\s]/gu, " ")
  .replace(GENERIC_PLACE, " ").split(/\s+/).filter((w) => w.length > 1);
const isCountry = (x: string) => !!countryNamed(x);
/**
 * The rules that name a place of destination, which can be the buyer's own door (Incoterms 2020: CPT, CIP, DAP, DPU,
 * DDP), against CFR and CIF, which name a port. Under them, a place Sila filled when the file opened (catalog.ts
 * openingPlace) is no place the importer named: the invoice's own place is the deal's ("DDP Khimki,
 * Leningradskaya 4"), unless it lies in another country (a delivery abroad, which leaves the carriage to Russia to the buyer).
 */
const DESTINATION_PLACE = /^(CPT|CIP|DAP|DAT|DPU|DDP)$/;
function invoiceNamesPlace(s: Pick<Shipment, "incoterm" | "post" | "termsFrom">, invoicePlace: string): boolean {
  const f = incotermOf(s.incoterm);
  if (!f.place || s.termsFrom === "invoice") return true;
  // (a file opened before 9 November holds the post's name, unmarked)
  if (!DESTINATION_PLACE.test(f.rule) || (s.termsFrom !== "opening" && f.place !== POSTS[s.post]?.name.en)) return false;
  return !invoicePlace.split(",").some((x) => { const c = countryNamed(x); return !!c && c !== HOME.country; });
}
/**
 * Two ways of naming the same place: "Jebel Ali" and "Jebel Ali Port", "Saint Petersburg" and "the Big Port of Saint Petersburg". A country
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
  const label = b("Invoice agrees with the proforma", "Инвойс соответствует проформе-инвойсу");
  // (both prices written alike, each with its currency: "USD 1.25 on the invoice, USD 1.10 on the proforma")
  const cur = (pf.currency ?? "").trim().toUpperCase();
  // (each difference as words, and as the fact the importer's agreement to it binds to: the prices, never the invoice's
  // version, so a corrected invoice at the same prices keeps it; manual run E1 again)
  const said: Bi[] = [], keys: string[] = [];
  // each proforma line answers one invoice line, across all the file's invoices: the one in the same place with the same
  // code, else the first left with the same code, then with the same six digits (two models under one code keep their
  // own prices; a second invoice's goods are never set against the first's line again: the road shipment's smaller
  // desks read at the larger ones' price, by-hand review, 30 November)
  const pl = (pf.lines ?? []).filter((l) => l.unitPrice > 0);
  const used = new Set<Line>(), free = (x: Line) => !used.has(x);
  const same = (x: Line, l: Line, n?: number) => !!x.hs && !!l.hs && (n ? x.hs.slice(0, n) === l.hs.slice(0, n) : x.hs === l.hs);
  let matched = 0;
  const priced: Doc[] = [];
  for (const inv of invs) {
    const ic = (inv.currency ?? cur).trim().toUpperCase();
    if (cur && ic && cur !== ic) { said.push(fragment(msg("engine.proformaCheck.1", { ic: { code: `${ic}` }, cur: { code: `${cur}` } }))); keys.push(`currency ${ic} ${cur}`); continue; }
    priced.push(inv);
    const il = (inv.lines ?? []).filter((l) => l.unitPrice > 0);
    const byCode = (l: Line, i: number) => (pl[i] && free(pl[i]) && same(pl[i], l) ? pl[i] : undefined) ?? pl.find((x) => free(x) && same(x, l)) ?? pl.find((x) => free(x) && same(x, l, 6));
    il.forEach((l, i) => {
      const p = byCode(l, i) ?? (pl.length === il.length && free(pl[i]) ? pl[i] : undefined);
      if (!p || (p.unit && l.unit && p.unit.toLowerCase() !== l.unit.toLowerCase())) return;
      used.add(p); matched++;
      if (Math.abs(p.unitPrice - l.unitPrice) > 0.00005) {
        const n = il.length > 1 ? `line ${i + 1}: ` : "", nRu = il.length > 1 ? `строка ${i + 1}: ` : "";
        // (each language writes money its own way: "USD 0.80", "0,80 USD")
        said.push(b(`${n}unit price ${fmtPriceMoney(l.unitPrice, ic, "en")} on the invoice, ${fmtPriceMoney(p.unitPrice, ic, "en")} on the proforma`, `${nRu}цена за единицу ${fmtPriceMoney(l.unitPrice, ic, "ru")} в инвойсе, ${fmtPriceMoney(p.unitPrice, ic, "ru")} в проформе-инвойсе`));
        keys.push(`price ${l.hs ?? ""} ${ic} ${l.unitPrice} ${p.unitPrice}`);
      }
    });
  }
  // (nothing to match line by line: the totals, the one figure both give; the invoices' together, as the proforma prices
  // the whole deal)
  const sum = priced.reduce((a, d) => a + (d.total ?? 0), 0), ic = (priced[0]?.currency ?? cur).trim().toUpperCase();
  if (!matched && pf.total && priced.length && priced.every((d) => !!d.total) && Math.abs(pf.total - sum) > Math.max(0.01, pf.total * 0.0001)) {
    said.push(fragment(msg("engine.proformaCheck.2", { inv: { money: sum, currency: ic }, pf: { money: pf.total, currency: cur || ic } })));
    keys.push(`total ${ic} ${sum} ${pf.total}`);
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
  const en = worst.c.detail.en;
  if (/^The invoice /.test(en)) return { ...worst.c, detail: b(`Invoice ${worst.d.number} ${en.replace(/^The invoice /, "")}`, `Инвойс ${worst.d.number}: ${lowerFirstRu(worst.c.detail.ru ?? en)}`) };
  return { ...worst.c, detail: b(`Invoice ${worst.d.number}: ${lowerFirst(en)}`, `Инвойс ${worst.d.number}: ${lowerFirstRu(worst.c.detail.ru ?? en)}`) };
}

function termsCheck(file: Shipment, inv?: Doc): Check {
  const label = b("Invoice on the deal's terms", "Инвойс на условиях сделки");
  if (!inv) return { key: "terms", label, state: "pending", detail: b("Waiting for the invoice", "Ожидается инвойс"), docs: [] };
  // (each supplier sells on its own terms where it has them: the sale its invoice is, not the file's first)
  const own = file.supplierTerms?.[file.checklist.find((x) => x.doc === inv.id)?.owner ?? inv.submittedBy]?.incoterm;
  const s = own ? { ...file, incoterm: own, termsCode: undefined, termsFrom: undefined } : file;
  const f = incotermOf(s.incoterm), i = incotermOf(inv.incoterm);
  if (!i.rule) return { key: "terms", label, state: "warn", docs: [inv.id],
    detail: renderBi(msg("engine.termsCheck.1", { incoterm: { text: termsWords(s) } })) };
  if (f.rule && i.rule !== f.rule) return { key: "terms", label, state: "fail", docs: [inv.id],
    detail: renderBi(msg("engine.incoterm.either", { what: { text: fragment(msg("engine.incoterm.opened", { said: { text: statedTermsWords(s, inv.incoterm) }, file: { text: termsWords(s) } })) } })) };
  if (f.place && i.place && !invoiceNamesPlace(s, i.place) && !samePlace(f.place, i.place)) return { key: "terms", label, state: "fail", docs: [inv.id],
    detail: renderBi(msg("engine.incoterm.either", { what: { text: fragment(msg("engine.incoterm.names", { said: { code: inv.incoterm?.trim() ?? "" }, file: { code: s.incoterm } })) } })) };
  return { key: "terms", label, state: "pass", docs: [inv.id], detail: fragment(msg("engine.originCheck.2", { where: { text: termsWords(s) } })) };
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
export const ONCE: DocType[] = ["INV", "PL", "WEIGHT", ...CARRIAGE_TYPES, "DO", "COO", "HEALTH", "VET", "PHYTO", "FUMIGATION", "INSPECTION", "INSCERT", "EXPORTDECL"];
const sameKind = (x: DocType, y: DocType) => x === y || (CARRIAGE_TYPES.includes(x) && CARRIAGE_TYPES.includes(y));
/** The Cyrillic capitals that print as Latin ones, as the Latin they look like. */
const LOOKALIKE: Record<string, string> = { А: "A", В: "B", Е: "E", К: "K", М: "M", Н: "H", О: "O", Р: "P", С: "C", Т: "T", У: "Y", Х: "X" };
/**
 * A paper's number as the reuse check compares it: letters and digits only, in capitals, a Cyrillic letter that prints as
 * a Latin one read as that Latin. An invisible character, a soft hyphen, another dash or "_" and a Cyrillic «А» typed for
 * a Latin "A" read the same on screen and in a PDF (QA DR-06). server/src/core/slice.ts PAPER_REF is the same in SQL.
 */
export const paperRef = (x?: string) => (x ?? "").toUpperCase().replace(/[^0-9A-ZА-ЯЁ]/g, "").replace(/[АВЕКМНОРСТУХ]/g, (c) => LOOKALIKE[c]);
const refOf = paperRef;
/**
 * The plates a document's plate field names, each as it is compared: a field may hold the tractor's and the trailer's
 * («А417ВС 77 / ЕК2205 50»), the tractor first, and a Russian plate's letters are the twelve Cyrillic ones that print as
 * Latin (ГОСТ Р 50577-2018), typed in Cyrillic on one document and in Latin on a foreign one: the same plate either way
 * (the real shipments' run). Each as written, for the sender to see; compared as paperRef has it.
 */
export const platesOf = (x?: string): string[] => (x ?? "").split(/[,;/]+/).map((p) => p.trim()).filter((p) => !!paperRef(p));
/**
 * Each paper on the file issued for one consignment that an earlier live file already carries: the same kind and number,
 * from the same supplier, or from the same issuer where both name it (a chamber's certificate, a carrier's bill). Another
 * supplier's invoice that happens to carry the same number is no duplicate; nor is an invoice both files ship in partial
 * shipments (lotsOver holds the parts to it).
 */
export function reusedOn(st: Pick<State, "docs" | "shipments">, s: Shipment, later = false): { item: ChecklistItem; doc: Doc; other: Shipment }[] {
  const out: { item: ChecklistItem; doc: Doc; other: Shipment }[] = [];
  for (const item of s.checklist) {
    const doc = item.doc ? st.docs[item.doc] : undefined;
    if (!doc || isAsk(item) || !ONCE.includes(item.type) || !refOf(doc.number)) continue;
    const body = refOf(doc.issuingBody?.en);
    // (`later`: a file opened after this one, whichever file the paper reached first: QA DR-07)
    const other = st.shipments.find((o) => o.id !== s.id && !o.cancelled && (later ? o.createdAt > s.createdAt : o.createdAt < s.createdAt) && o.checklist.some((i) => {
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
  return docRef(first ? n : b(lowerFirst(n.en), lowerFirstRu(ruOf(n))), doc.number);
};
const listOf = (xs: Bi[]): Bi => ({
  en: listIn(xs.map((x) => x.en), "en"), ru: listIn(xs.map((x) => ruOf(x)), "ru"),
});
/** Where else a paper is: the file by its number when it is the same importer's; another importer's file is not named. */
const onOther = (s: Shipment, other: Shipment, what: Bi, many: boolean): Bi => other.importer === s.importer
  ? fragment(msg("engine.onOther.1", { many: { key: many ? "yes" : "no" }, what: { text: what }, id: { code: `${other.id}` } }))
  : fragment(msg("engine.onOther.2", { many: { key: many ? "yes" : "no" }, what: { text: what } }));

function reuseCheck(st: Pick<State, "docs" | "shipments">, s: Shipment): Check {
  const label = b("Documents not used on another file", "Документы не использованы в другом досье");
  const mine = s.checklist.filter((i) => i.doc && !isAsk(i) && ONCE.includes(i.type) && refOf(st.docs[i.doc]?.number)).map((i) => st.docs[i.doc!]!);
  if (!mine.length) return { key: "duplicate", label, state: "pending", detail: b("Waiting for the invoice", "Ожидается инвойс"), docs: [] };
  const found = reusedOn(st, s), over = lotsOver(st, s);
  // an invoice this file ships part of: what its parts come to so far
  const parted = invoicePairs(st, s).map((p) => p.inv).filter((d) => d.partial && refOf(d.number));
  // the same papers on a file opened after this one: flagged here too, never "only on this file" (QA DR-07); it is the
  // later file's copy that goes back, so nothing goes back from here
  const after = !found.length && !over.length ? reusedOn(st, s, true) : [];
  if (after.length) {
    const groups = [...new Set(after.map((f) => f.other.id))].map((id) => after.filter((f) => f.other.id === id));
    const parts = groups.map((g) => { const o = g[0].other, what = listOf(g.map((f, i) => paperNamed(f.item, f.doc, i === 0)));
      return fragment(msg("engine.onLater", { many: { key: g.length > 1 ? "yes" : "no" }, what: { text: what }, same: { key: o.importer === s.importer ? "yes" : "no" }, id: { code: o.id } })); });
    return { key: "duplicate", label, state: "warn", docs: [...new Set(after.map((f) => f.doc.id))],
      detail: b(parts.map((x) => x.en).join("; "), parts.map((x) => ruOf(x)).join("; ")) };
  }
  if (!found.length && !over.length) {
    const lots = parted.map((d) => { const k = new Set(earlierParts(st, s, d).map((x) => x.o.id)).size; return k
      ? b(`Invoice ${d.number} ships in partial shipments: this one and the ${k === 1 ? "one" : k} before it stay within its quantities`, `Инвойс ${d.number} отгружается частичными поставками: эта и ${k === 1 ? "предыдущая" : `${k} предыдущих`} не выходят за его количества`)
      : renderBi(msg("engine.reuseCheck.1", { number: { code: `${d.number}` } })); });
    const rest = mine.filter((d) => !parted.includes(d));
    const alone = !rest.length ? [] : [rest.length === 1 ? fragment(msg("engine.reuseCheck.2", { number: { code: `${rest[0].number}` } }))
      : renderBi(msg("engine.reuse.none", { n: { n: rest.length } }))];
    const said = [...lots, ...alone];
    return { key: "duplicate", label, state: "pass", docs: mine.map((d) => d.id),
      detail: b(said.map((x, i) => (i ? lowerFirst(x.en) : x.en)).join("; "), said.map((x, i) => (i ? lowerFirstRu(ruOf(x)) : ruOf(x))).join("; ")) };
  }
  // each paper's row says only its own; the check says them all, by the file they are on
  const why: Record<string, Bi> = {};
  for (const f of found) why[f.doc.id] = onOther(s, f.other, paperNamed(f.item, f.doc, true), false);
  const groups = [...new Set(found.map((f) => f.other.id))].map((id) => found.filter((f) => f.other.id === id));
  const parts = groups.map((g) => onOther(s, g[0].other, listOf(g.map((f, i) => paperNamed(f.item, f.doc, i === 0))), g.length > 1));
  // a partial shipment that takes more of a line than the invoice has: back to its packing list, which lists this part
  for (const o of over) {
    const g = b(noStop(o.line.desc.en), noStop(ruOf(o.line.desc))), k = o.earlier.length, u = o.line.unit;
    const x = b(`${g.en}: ${fmt(o.shipped)} ${u} in this partial shipment${k ? ` and the ${k === 1 ? "one" : k} before it` : ""}; invoice ${o.inv.number} lists ${fmt(o.line.qty)}`, `${ruOf(g)}: ${fmt(o.shipped, "ru")} ${u} в этой частичной поставке${k ? (k === 1 ? " и предыдущей" : ` и ${k} предыдущих`) : ""}; в инвойсе ${o.inv.number} — ${fmt(o.line.qty, "ru")}`);
    const at = (o.pl ?? o.inv).id;
    why[at] = why[at] ? b(`${why[at].en}; ${x.en}`, `${ruOf(why[at])}; ${ruOf(x)}`) : x;
    parts.push(x);
  }
  return { key: "duplicate", label, state: "fail", docs: [...new Set([...found.map((f) => f.doc.id), ...over.map((o) => (o.pl ?? o.inv).id)])], why, ...(found.length ? { reused: [...new Set(found.map((f) => f.doc.id))] } : {}),
    detail: b(parts.map((x) => x.en).join("; "), parts.map((x) => ruOf(x)).join("; ")) };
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
    : { ok: false, m: fragment(msg(s.payment === "lc" ? "engine.madeOutTo.2" : "engine.madeOutTo.3", { named: { code: `${named}` }, imp: { text: imp.name } })) };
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
export function insuranceAgainst(s: Shipment, ins: Doc | undefined, inv: Doc | undefined, tr: Doc | undefined, credit: { currency: string; cover?: number; rule?: string }): { ok: boolean; m: Bi }[] {
  if (!ins) return [];
  const out: { ok: boolean; m: Bi }[] = [], cur = credit.currency, rule = credit.rule;
  if (ins.total !== undefined && inv?.total) {
    const pct = credit.cover ?? 110, nc = ins.currency?.trim().toUpperCase() || s.currency, min = Math.round(inv.total * pct) / 100;
    if (nc !== cur) out.push({ ok: false, m: fragment(rule ? msg("engine.insuranceCover.1", { nc: { code: nc }, cur: { code: cur } }) : msg("engine.insuranceAgainst.1", { nc: { code: `${nc}` }, cur: { code: `${cur}` } })) });
    else if (ins.total + 0.005 < min) out.push({ ok: false, m: fragment(rule ? msg("engine.insuranceCover.2", { total: { money: ins.total, currency: nc }, rule: { code: rule }, min: { money: min, currency: cur } })
      : msg("engine.insuranceAgainst.2", { total: { money: ins.total, currency: nc }, pct: { code: `${pct}` }, min: { money: min, currency: cur } })) });
    else out.push({ ok: true, m: fragment(msg("engine.insuranceAgainst.3", { total: { money: ins.total, currency: nc } })) });
  }
  // (outside a credit, the cover and its currency the Incoterms rule asks, CIF and CIP A5; its dates and places are the bank's reading)
  if (rule) return out;
  if (tr?.date && ins.date && homeDay(ins.date) > homeDay(shippedOn(tr))) {
    const shipped = b(fmtDate(shippedOn(tr), "en"), fmtDate(shippedOn(tr), "ru"));
    if (ins.effective && homeDay(ins.effective) <= homeDay(shippedOn(tr))) out.push({ ok: true, m: fragment(msg("engine.insuranceAgainst.4", { effective: { date: ins.effective } })) });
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
  const label = b("Sila's check against the credit", "Проверка Sila по аккредитиву");
  if (!lc) return undefined;
  // (the credit among its documents: whoever doesn't see the credit doesn't see the check)
  if (!inv && !tr) return { key: "credit", label, state: "pending", detail: b("Waiting for the invoice and the transport document", "Ожидаются инвойс и транспортный документ"), docs: [lc.id] };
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
      if ((inv.total ?? 0) > left + 0.005) bad.push({ m: fragment(msg("engine.credit.either", { what: { text: others.length
        ? fragment(msg("engine.credit.drawn", { total: { money: inv.total ?? 0, currency: ic }, drawn: { money: drawn, currency: cur }, credit: { money: lc.total, currency: cur },
          tol: { code: lc.tolerance ? `${lc.tolerance}` : "" }, on: { code: on }, left: { money: left, currency: cur } }))
        : fragment(msg("engine.credit.over", { total: { money: inv.total ?? 0, currency: ic }, credit: { money: lc.total, currency: cur }, tol: { code: lc.tolerance ? `${lc.tolerance}` : "" } })) } })), doc: inv.id });
      else good.push(others.length ? fragment(msg("engine.creditCheck.2", { left: { money: left, currency: cur } })) : fragment(msg("engine.creditCheck.3", { total: { money: lc.total, currency: cur } })));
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
    if (homeDay(shippedOn(tr)) > homeDay(lc.latestShipment)) bad.push({ m: fragment(msg("engine.credit.late", { type: { docType: tr.type, short: true }, ...on }), { st, s }), doc: tr.id });
    else good.push(fragment(msg("engine.credit.shipped", on)));
  }
  if (bad.length) return { key: "credit", label, state: "fail", detail: renderBi(msg("check.validity.pass", { certs: { list: bad.map((x) => ({ text: x.m })), join: "semi" } })), docs: [...new Set([...bad.map((x) => x.doc), lc.id])] };
  return { key: "credit", label, state: !inv || !tr ? "pending" : "pass", detail: renderBi(msg("engine.credit.good", { items: { list: good.map((x) => ({ text: x })), join: "bare" }, waiting: { key: !inv ? "invoice" : !tr ? "transport" : "none" } })), docs: [inv?.id, tr?.id, lc.id].filter((x): x is string => !!x) };
}

// ------------------------------------------------------------------ origin and the export declaration

/** A country by name, in both languages (its code when Sila doesn't name it). */
export const land = (cc: string): Bi => COUNTRY[cc] ?? b(cc);
/** Where the goods leave from: the place, or the country they leave until the place is known. */
export const leavesFrom = (s: Shipment): Bi => s.origin.place ?? land(s.origin.from ?? s.origin.country);
/** A country inside a sentence: "the United Arab Emirates", "Spain". */
export const landIn = (cc: string): Bi => (["AE", "GB", "US"].includes(cc) ? b(`the ${land(cc).en}`, land(cc).ru) : land(cc));
/** The origins the law bars outright: the requirements that prohibit every good of named countries (none today). A file
 * isn't opened with one. */
const BARRED_ORIGINS = REQUIREMENTS.filter((r) => r.kind === "prohibition" && "country" in r.when).map((r) => ({ r, countries: (r.when as { country: string[] }).country }));
/** The prohibitions on goods by their code and the country they are of, leave from or cross (the food embargo, ПП РФ
 * № 778; the Ukrainian goods of ПП РФ № 1716-83; Japan's fish): the file opens, and the origin check bars them line by
 * line. A prohibition the code and country don't settle stays a condition on the goods (Requirement `condition`). */
const BARS_BY_ORIGIN = REQUIREMENTS.filter((r) => r.kind === "prohibition" && !r.condition && readsLines(r.when) && namesCountry(r.when));
/** The requirement barring every good of this origin, if one does. */
export const barredOrigin = (cc?: string) => (cc ? BARRED_ORIGINS.find((x) => x.countries.includes(cc))?.r : undefined);
/** A list of names in one sentence: the shared list builder (i18n.ts listBi). */
export const joinBi = (xs: Bi[]): Bi => listBi(xs);

/**
 * Why a foreign supplier must verify its company, when something requires it: it ships under an electronic bill of
 * lading (title passes only between verified companies). Nothing else does: a tariff preference rests on the document
 * of origin, which its issuing body vouches for and customs checks with it; under a letter of credit the banks deal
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

/**
 * One thing the tariff preference needs, and where the file stands on it: `ok` shown, `missing` not on the file, `open`
 * not shown either way (worth a check), `fails` the file shows it isn't so. Each with the provision it rests on.
 */
export type OriginProof = { key: string; need: Bi; state: "ok" | "missing" | "open" | "fails"; detail?: Bi; cite: Cite[] };

/** The documents of origin on the file, each it holds once (a file claiming both a free trade agreement's rate and a
 * Decree No. 2240 exemption holds the agreement's certificate and a declaration of origin together, п. 1.2 abz. 6): the
 * claim reads them, and the duty line names every one it rests on (audit Obs-18i). */
export const originDocs = (st: Pick<State, "docs">, s: Shipment): Doc[] =>
  s.checklist.filter((i) => i.type === "COO" && !!i.doc && !i.question).map((i) => st.docs[i.doc!]).filter((d): d is Doc => !!d);

/**
 * The EAEU's tariff preference, as the rule reads (Договор о ЕАЭС ст. 36; Правила определения происхождения товаров из
 * развивающихся и наименее развитых стран, Решение Совета ЕЭК № 60): goods of a developing country using the Union's
 * system pay 75% of the ЕТТ's rate, of a least developed one none, where the Commission's list covers them (п. 65 1)),
 * their origin is proved by a certificate on form A issued by the country's authorised body, or for a consignment of no
 * more than EUR 5,000 by the exporter's declaration of origin (пп. 24, 27, 32), within 12 months of its issue (пп. 29,
 * 35), and they come straight from that country (пп. 65 3), 67, 69). Each condition is a proof the file shows, lacks, or
 * contradicts. The duty at stake is what the preference takes off each line. Customs decides the claim on the declaration.
 */
export function originClaim(st: Pick<State, "docs" | "orgs">, s: Shipment) {
  // (declared without the preference: none is claimed, so there is nothing for the document of origin to bear out)
  if (s.withoutPreference) return undefined;
  // (of an invoice shipped in parts, the part this file carries)
  const inv = docOf(st, s, "INV"), shippedLines = inv?.lines ? shippedInvoice(st, s)?.lines ?? [] : undefined;
  let coo = docOf(st, s, "COO");
  // the day the goods are declared (the day they arrive, until then): an agreement's rates apply from their own day
  const by = declaredOn(s);
  // the goods a preference can reach: under the free trade agreement with the country they are of, where its rate on
  // the line is below the ЕТТ's (tariff.ts ftaOn), else under the system of preferences, of a user country, on a line its
  // list covers for its group
  const dealOf = (l: Line) => ftaOn(lineOf(l.hs), l.origin, by);
  const listedFor = (l: Line) => { if (dealOf(l) || freeInEtt(l.hs, by)) return undefined; const g = originGroup(l.origin); return g === "other" ? undefined : lineOf(l.hs)?.pref?.[g]; };
  const claimed = (shippedLines ?? linesOf(s)).filter((l) => !!listedFor(l) || !!dealOf(l));
  if (!claimed.length) return undefined;
  // one country's goods, the file's own origin first: a document of origin is issued in the country the goods are of
  // (п. 27), so goods of another country in a mixed consignment need their own
  const country = (claimed.find((l) => l.origin === s.origin.country) ?? claimed[0]).origin, group = originGroup(country) as PrefGroup;
  const deal = claimed.some((l) => l.origin === country && dealOf(l)) ? ftaWith(country) : undefined;
  const lines = claimed.filter((l) => l.origin === country && !!dealOf(l) === !!deal);
  // (a file claiming both regimes holds a certificate for each: the claim reads the one on the form of the regime it checks, CA-01)
  // (the regime's own certificate before a declaration of origin beside it: goods on Decree No. 2240's list carry both
  // together, п. 1.2 abz. 6, and the declaration never stands in for an agreement that takes only its certificate;
  // manual run 18, Georgian wine)
  const origins = originDocs(st, s);
  coo = origins.find((d) => (deal ? d.form === "agreement" : d.form === "a")) ?? origins.find((d) => d.form === "declaration") ?? coo;
  const cur = { currency: inv?.lines ? invoiceCurrency(st, s) : s.currency };
  // each line's stake: what the preference takes off its duty (the whole of it on a least developed country's goods)
  const rateOf = stakeRate(st, s);
  const goods = lines.map((l) => { const rate = Math.round((rateOf({ ...l, origin: "" }) - rateOf(l)) * 100) / 100, c = l.currency ?? cur.currency;
    return { l, rate, rub: Math.round(toRub(l.value, c) * rate * 10) / 1000, value: Math.round(toRub(l.value, c) * 1000) / 1000 }; });
  const stake = Math.round(goods.reduce((a, g) => a + g.rub, 0));
  const producer = coo?.producer ? st.orgs[coo.producer] : undefined;
  const at = landIn(country);
  // the consignment's value in a currency (the invoice's stands in for the customs value until the declaration states it)
  const worth = (c: "EUR" | "USD") => (inv ? toRub(inv.total ?? (inv.lines ?? []).reduce((a, l) => a + (l.value ?? 0), 0), cur.currency) / toRub(1, c) : NaN);
  const eur = worth("EUR");
  const proofs: OriginProof[] = [];
  let rule: Cite[];
  const proof = deal ? FTA_PROOF[country] : undefined;
  if (deal && proof) {
    // a free trade agreement (its rules of origin, regulation/fta.ts; the decision on its rates): the goods at a rate below
    // the ЕТТ's, a certificate on the form the agreement sets (or its declaration of origin, where it takes one), issued
    // in the partner's country, within 12 months, the goods straight from it
    const form = deal.certificate, decl = proof.declaration;
    rule = [...proof.cite.proof, ...proof.cite.rates];
    const none = !coo ? noProofNeeded(st, s, country) : undefined;
    const part = lines.filter((l) => ftaRate(deal, l.hs, Number(by.slice(0, 4))).part);
    proofs.push({ key: "listed", cite: proof.cite.rates,
      need: renderBi(msg("origin.ftaListedNeed", { law: { text: INSTRUMENT[deal.law]?.short ?? b(deal.law) } })),
      ...(part.length ? { state: "open" as const, detail: renderBi(msg("origin.listedInPart", { items: { list: part.slice(0, 2).map((l) => ({ code: dotted(l.hs) })) }, more: { n: Math.max(0, part.length - 2) } })) }
        : { state: "ok" as const }) });
    proofs.push({ key: "form", cite: [...proof.cite.proof, ...(proof.cite.declaration ?? []), ...(none ? proof.cite.none ?? [] : [])],
      need: renderBi(msg("origin.ftaFormNeed", { form: { code: form }, declaration: { key: !decl ? "none" : decl === "approved" ? "approved" : "upTo" }, amount: { n: decl && decl !== "approved" ? decl.upTo : 0 }, currency: { key: decl && decl !== "approved" ? decl.currency : "EUR" } })),
      ...(!coo ? (none ? { state: "ok" as const, detail: renderBi(msg("origin.ftaNoneUpTo", { amount: { n: none.amount }, currency: { key: none.currency } })) } : { state: "missing" as const })
        : coo.form === "agreement" ? { state: "ok" as const, detail: fragment(msg("engine.originClaim.5", { number: { code: `${coo.number}` }, issuingBody: { text: coo.issuingBody ?? { en: "", ru: "" } }, issuingBody2: { key: coo.issuingBody ? "yes" : "no" } })) }
        : coo.form === "declaration" ? (!decl ? { state: "fails" as const, detail: renderBi(msg("origin.ftaNoDeclaration", { number: { code: `${coo.number}` }, form: { code: form } })) }
          // (an approved exporter's: whether its exporter is one, and the system in place, is customs' to see)
          : decl === "approved" ? { state: "open" as const, detail: renderBi(msg("origin.ftaApprovedOnly", { number: { code: `${coo.number}` } })) }
          : Number.isFinite(worth(decl.currency)) && worth(decl.currency) <= decl.upTo ? { state: "ok" as const, detail: renderBi(msg("origin.declarationWithin", { number: { code: `${coo.number}` } })) }
          : Number.isFinite(worth(decl.currency)) ? { state: "fails" as const, detail: renderBi(msg("origin.ftaDeclarationOver", { number: { code: `${coo.number}` }, amount: { n: Math.round(worth(decl.currency)) }, limit: { n: decl.upTo }, currency: { key: decl.currency }, form: { code: form } })) }
          : { state: "open" as const, detail: renderBi(msg("origin.declarationWithin", { number: { code: `${coo.number}` } })) })
        : { state: "fails" as const, detail: renderBi(msg("origin.ftaWrongForm", { number: { code: `${coo.number}` }, form: { key: coo.form === "a" ? "a" : "general" }, need: { code: form } })) }) });
    // (the CIS rules: sold between residents of the states party to them, the goods owned by one, 5.1 а, б)
    const seller = st.orgs[inv?.issuer ?? s.exporter];
    if (proof.residents && seller?.country) proofs.push({ key: "residents", cite: proof.cite.residents ?? proof.cite.proof,
      need: renderBi(msg("origin.ftaResidentsNeed")),
      ...(proof.residents.includes(seller.country) ? { state: "ok" as const } : { state: "fails" as const, detail: renderBi(msg("origin.ftaSellerIn", { seller: { org: seller.id }, at: { text: landIn(seller.country) } }), { st, s }) }) });
  } else {
    const pref = (...a: string[]) => cite("eec-60-2018-current", ...a);
    rule = [...cite("eaeu-treaty", "36"), ...pref("A1-1", "A1-65")];
    // the goods are on the Commission's list: wholly, or under a heading it names in part ("из"), where their
    // description decides
    const part = lines.filter((l) => listedFor(l) === "part");
    proofs.push({ key: "listed", cite: pref("A1-65"),
      need: renderBi(msg("origin.listedNeed", { group: { key: group } })),
      ...(part.length ? { state: "open" as const, detail: renderBi(msg("origin.listedInPart", { items: { list: part.slice(0, 2).map((l) => ({ code: dotted(l.hs) })) }, more: { n: Math.max(0, part.length - 2) } })) }
        : { state: "ok" as const }) });
    // the document of origin: a certificate on form A, or for a consignment of no more than EUR 5,000 the exporter's
    // declaration of origin
    proofs.push({ key: "form", cite: pref("A1-24", "A1-32", "A1-39"),
      need: renderBi(msg("origin.formNeed")),
      ...(!coo ? { state: "missing" as const }
        : coo.form === "a" ? { state: "ok" as const, detail: fragment(msg("engine.originClaim.5", { number: { code: `${coo.number}` }, issuingBody: { text: coo.issuingBody ?? { en: "", ru: "" } }, issuingBody2: { key: coo.issuingBody ? "yes" : "no" } })) }
        : coo.form === "declaration" ? (Number.isFinite(eur) && eur <= 5000 ? { state: "ok" as const, detail: renderBi(msg("origin.declarationWithin", { number: { code: `${coo.number}` } })) }
          : Number.isFinite(eur) ? { state: "fails" as const, detail: renderBi(msg("origin.declarationOver", { number: { code: `${coo.number}` }, eur: { n: Math.round(eur) } })) }
          : { state: "open" as const, detail: renderBi(msg("origin.declarationWithin", { number: { code: `${coo.number}` } })) })
        : { state: "fails" as const, detail: renderBi(msg("origin.generalCertificate", { number: { code: `${coo.number}` } })) }) });
  }
  // (the Rules of origin for the preferences in the wording in force, Decision No. 60 as amended by No. 49 of 14 May 2024)
  const pref = (...a: string[]) => cite("eec-60-2018-current", ...a);
  // issued in the country the goods are of (by its authorised body; a declaration, by its producer, seller or sender there)
  // (one dated after the goods were shipped holds only with the mark «ВЫДАН ВПОСЛЕДСТВИИ», where the rules allow such a
  // certificate; the mark not said is asked, never taken as given)
  const transport = transportDoc(st, s), sent = transport ? homeDay(shippedOn(transport)) : undefined;
  const retro = proof ? proof.cite.retro : pref("A1-26", "A1_3-6");
  const late = !!retro && coo?.form !== "declaration" && !!coo?.date && !!sent && homeDay(coo.date) > sent;
  const lateOn = { date: { date: coo?.date ?? "" }, shipped: { date: sent ?? "" } };
  if (coo) proofs.push({ key: "issued", cite: [...(proof ? proof.cite.issued : pref("A1-25", "A1-27", "A1-34")), ...(late ? retro! : [])],
    need: renderBi(msg("engine.origin.issuedNeed", { at: { text: at } })),
    ...(!coo.issuedIn ? { state: "open" as const, detail: b("The document's place of issue isn't on Sila", "Место выдачи документа неизвестно Sila") }
      : coo.issuedIn !== country ? { state: "fails" as const, detail: renderBi(msg("engine.origin.issuedIn", { at: { text: landIn(coo.issuedIn) } })) }
        : late ? (coo.retro === "yes" ? { state: "ok" as const, detail: renderBi(msg("origin.retroMarked")) }
          : coo.retro === "no" ? { state: "fails" as const, detail: renderBi(msg("origin.retroMissing", lateOn)) } : { state: "open" as const, detail: renderBi(msg("origin.retroAsk", lateOn)) })
        : { state: "ok" as const, detail: land(country) }) });
  // in time: within 12 months of its issue, on the day the goods are declared (the day they arrive, until then), where
  // the rules set a term (the CIS rules of 1993 and the MFA's note on Georgia's certificate don't)
  const expires = coo?.date ? `${Number(coo.date.slice(0, 4)) + 1}${coo.date.slice(4, 10)}` : undefined;
  const valid = proof ? proof.cite.valid : pref("A1-29", "A1-35");
  if (coo && coo.form !== "general" && valid) proofs.push({ key: "valid", cite: valid,
    need: renderBi(msg("origin.validNeed")),
    ...(!expires ? { state: "open" as const }
      : expires < by ? { state: "fails" as const, detail: renderBi(msg("origin.expired", { date: { date: coo.date! }, until: { date: expires } })) }
        : { state: "ok" as const, detail: renderBi(msg("origin.validUntil", { date: { date: expires } })) }) });
  // straight from that country: through another country only under its customs control, as the transport documents
  // show, where the rules ask it (the CIS rules of 1993 don't). The transport document shows where the goods were loaded
  // and whether they were transshipped, the post where a truck came in from; or the documents of direct delivery are in.
  // Never "fails": the documents can be given until the declaration, and customs decides (the owner, 8 December)
  const direct = proof ? proof.cite.direct : pref("A1-65", "A1-67", "A1-69");
  if (direct) {
    const inside = insideRules(country), outside = (cc: string) => !inside.includes(cc), from = s.origin.from ?? country;
    const loaded = transport?.polCode?.slice(0, 2).toUpperCase() || from, crossing = (crossed(s, from) ?? []).find(outside);
    const delivery = s.checklist.some((i) => i.rule === "O-DIRECT" && !!i.doc && !i.question);
    proofs.push({ key: "direct", cite: direct,
      need: renderBi(msg(proof ? "origin.ftaDirectNeed" : "origin.directNeed", { at: { text: at } })),
      ...(delivery ? { state: "ok" as const }
        : outside(loaded) ? { state: "open" as const, detail: renderBi(msg("origin.shippedFrom", { at: { text: landIn(loaded) } })) }
        : crossing ? { state: "open" as const, detail: renderBi(msg("origin.crossedThrough", { at: { text: landIn(crossing) } })) }
        : transport?.transshipAt?.trim() ? { state: "open" as const, detail: renderBi(msg("origin.transshippedAt", { at: { text: b(transport.transshipAt.trim(), transport.transshipAt.trim()) } })) }
        // (judged once the transport document is in: before it nothing is wrong, and the sender of the certificate isn't
        // asked to correct it; audit R2-99)
        : !transport ? { state: "missing" as const, detail: renderBi(msg("origin.noTransportYet")) }
        : { state: "ok" as const }) });
  }
  const bad = proofs.filter((p) => p.state === "fails"), unsure = proofs.filter((p) => p.state === "open" || (p.state === "missing" && p.key !== "form" && p.key !== "direct"));
  const said = (p: OriginProof): Bi => (p.detail ? fragment(msg("check.place.same", { doc: { text: p.need, noun: true }, here: { text: p.detail } })) : p.need);
  // what the preference gives: the agreement's rates, or the system of preferences' share of the ЕТТ's
  const agreement = deal ? INSTRUMENT[deal.agreement]?.short ?? b(deal.agreement) : undefined;
  return { country, group, deal: deal ? { agreement: deal.agreement, law: deal.law, certificate: deal.certificate, name: agreement! } : undefined, lines, goods, stake, producer, proofs, rule,
    problems: bad.map(said), cautions: unsure.map(said),
    state: !coo && !proofs.some((p) => p.key === "form" && p.state === "ok") ? ("pending" as const) : bad.length ? ("fail" as const) : unsure.length ? ("warn" as const) : ("pass" as const) };
}

/**
 * Whether a consignment of a country's goods under its free trade agreement is within the value the agreement takes no
 * proof of origin on (regulation/fta.ts `none`): the agreements set it on the customs value, so only a customs value
 * whose every part is known and rated takes the proof off; an invoice on EXW or FOB alone leaves it on (QA DOP-06).
 */
export function noProofNeeded(st: Pick<State, "docs">, s: Shipment, country: string): FtaProof["none"] {
  const none = FTA_PROOF[country]?.none, cv = none && customsValue(st, s);
  if (!none || !cv?.invoice || !cv.complete || !cv.rated) return undefined;
  const v = cv.rub / toRub(1, none.currency);
  return Number.isFinite(v) && v <= none.amount ? none : undefined;
}

/**
 * The claim in a line, from its parts: the goods and where they're of, the rule, what isn't shown and why (for a list of
 * findings; the origin card shows each proof).
 */
export function originLine(c: NonNullable<ReturnType<typeof originClaim>>): Bi {
  // (the country before the goods, and the goods apart by semicolons: a description has commas of its own, "tank, 1,000
  // litres, vertical, tank, 2,000 litres" read as one; run D on Test, 10 November)
  const names = c.lines.slice(0, 2).map((l) => l.desc), more = c.lines.length - names.length;
  const what = fragment(msg("said.itemsMore", { items: { list: names.map((x) => ({ text: x, noun: true as const })), join: "semi" }, more: { code: more ? `${more}` : "" } }));
  // (what the preference gives, the country the goods are of, then the goods; the country named, never declined: "страна
  // происхождения — Египет")
  const gives = c.deal ? fragment(msg("origin.ftaGives", { agreement: { text: c.deal.name } })) : c.group === "least" ? b("duty-free", "без пошлины") : b("75% of the rate", "75% ставки");
  const open = c.proofs.filter((p) => p.state !== "ok");
  const head = b(`Tariff preference, ${gives.en}, for goods of ${landIn(c.country).en}: ${what.en}`, `Тарифная преференция (${ruOf(gives)}), страна происхождения — ${ruOf(land(c.country))}: ${ruOf(what)}`);
  if (!open.length) return head;
  // (a claim not yet borne out is said as claimed, never as granted: "Duty-free as … Not met" read as both; manual run 3)
  const claimed = b(`Tariff preference, ${gives.en}, claimed for goods of ${landIn(c.country).en}: ${what.en}`, `Заявлена тарифная преференция (${ruOf(gives)}), страна происхождения — ${ruOf(land(c.country))}: ${ruOf(what)}`);
  const lead = open.some((p) => p.state === "fails") ? b("not met", "не выполнено") : b("not shown", "не подтверждено");
  // (a detail can open with a company's name: it keeps its capital)
  const parts = open.map((p) => fragment(msg("engine.originLine.1", { need: { text: p.need, noun: true }, detail: { text: p.detail ?? { en: "", ru: "" } }, cite: { text: citeText(p.cite) }, detail2: { key: p.detail ? "yes" : "no" } })));
  return b(`${claimed.en}. ${lead.en.charAt(0).toUpperCase()}${lead.en.slice(1)}: ${parts.map((x) => x.en).join("; ")}`, `${ruOf(claimed)}. ${upperFirst(ruOf(lead))}: ${parts.map((x) => ruOf(x)).join("; ")}`);
}

/** What the origin check waits for: the invoice, the document of origin by the name the file asks it (the certificate on
 * form A), or both (the origin card on customs' page says the same, customs-card.ts). */
export function originWaitWords(s: Parameters<typeof docOn>[0], invoice: boolean, certificate: boolean): Bi {
  const c = docOn(s, "COO");
  return invoice && certificate ? renderBi(msg("engine.originWaitWords.1", { c: { text: c, noun: true } }))
    : certificate ? renderBi(msg("engine.originWaitWords.2", { c: { text: c, noun: true } })) : b("Waiting for the invoice", "Ожидается инвойс");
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
  return { key: "origin", label: b("Origin agrees", "Происхождение совпадает"), state: "warn", docs: [inv.id],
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
    const said = [{ on: b("the file", "досье"), cc: l.origin }, { on: b("the invoice", "инвойс"), cc: inv.lines?.[i]?.origin, doc: inv.id }, ...(coo ? [{ on: b("the certificate of origin", "сертификат о происхождении"), cc: onCoo[i]?.origin, doc: coo.id }] : [])]
      .filter((x) => x.cc);
    const ccs = [...new Set(said.map((x) => x.cc!))];
    if (ccs.length < 2) return;
    const parts = ccs.map((cc) => ({ cc, on: joinBi(said.filter((x) => x.cc === cc).map((x) => x.on)) }));
    diffs.push({ docs: said.filter((x) => x.doc && x.cc !== l.origin).map((x) => x.doc!),
      // (the goods line named where the file has several: one alone is the file's goods, named beside it already)
      text: b(`${file.length > 1 ? `${noStop(l.desc.en)}: ` : ""}${listIn(parts.map((p) => `${land(p.cc).en} on ${p.on.en}`), "en", { and: false })}`, `${file.length > 1 ? `${noStop(ruOf(l.desc))}: ` : ""}${listIn(parts.map((p) => `${ruOf(land(p.cc))} — ${ruOf(p.on)}`), "ru", { and: false })}`) });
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
  // (customs needs no certificate of origin but for a duty-free origin: the invoice states the origin, ТК ЕАЭС ст. 29,
  // Решение Совета ЕЭК № 49 п. 23; one asked for anyway, by an agency, a credit or a party, is waited for)
  const owed = !coo && s.checklist.some((i) => i.type === "COO" && !i.question && !isAsk(i) && isOpen(i));
  const label = coo || owed ? b("Origin agrees and is certified", "Происхождение совпадает и подтверждено сертификатом") : b("Origin agrees", "Происхождение совпадает");
  const file = originFile(s, inv);
  const stated = [...file, ...(inv?.lines ?? []), ...(coo?.lines ?? [])];
  // (every good of a barred origin; or goods by their code and their own origin, line by line: the food embargo. A bar,
  // said to every party and never held: the broker declares, customs decides; the owner, 6 December, RC-01 and RC-03)
  const bars = (lines: typeof stated) => BARRED_ORIGINS.find((x) => x.countries.some((c) => lines.some((l) => l.origin === c)))?.r ?? BARS_BY_ORIGIN.find((r) => lines.some((l) => lineMeets(r, l, s)));
  const barred = bars(stated);
  if (barred) {
    const what = { text: barred.what }, cite = { text: citeText(barred.cite) };
    // (past the day its decree sets, a ban stands until its extension is checked: the owner, RC-02)
    const detail = !barred.until ? msg("engine.originCheck.1", { what, cite })
      : msg(declaredOn(s) > barred.until ? "engine.originCheck.unchecked" : "engine.originCheck.until", { what, until: { date: barred.until }, cite });
    // (before any document states the origin, it is the file's own, as the importer entered it: the file's action is to
    // correct its details, never to wait for a supplier's document that isn't there; the walk of a Dutch cheese)
    return { key: "origin", label, state: "fail", docs: [], detail: fragment(detail),
      bars: bars([...(inv?.lines ?? []), ...(coo?.lines ?? [])]) ? b("Only a document that states the origin wrongly, corrected by the supplier, lifts it.", "Снять это замечание может только исправленный поставщиком документ о происхождении.")
        : b("Only correcting an origin entered wrongly on the file lifts it.", "Снять это замечание может только исправление ошибочно указанной в досье страны происхождения.") };
  }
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
  // without a certificate, the invoice states the origin (ТК ЕАЭС ст. 108)
  if (!coo) {
    const unstated = (inv.lines ?? []).filter((l) => !l.origin);
    if (unstated.length) return { key: "origin", label, state: "warn", docs: [inv.id],
      detail: b(`The invoice doesn't state the origin of ${listIn(unstated.slice(0, 2).map((l) => l.desc?.en ? lowerFirst(noStop(l.desc.en)) : l.hs), "en", { and: false })}${unstated.length > 2 ? ` and ${unstated.length - 2} more` : ""} (EAEU Customs Code, Art. 108)`, `В инвойсе не указано происхождение: ${listIn(unstated.slice(0, 2).map((l) => l.desc ? lowerFirstRu(noStop(ruOf(l.desc))) : l.hs), "ru", { and: false })}${unstated.length > 2 ? ` и еще ${unstated.length - 2}` : ""} (ТК ЕАЭС, ст. 108)`) };
    return originOpened(s, inv) ?? { key: "origin", label, state: "pass", docs: [inv.id], detail: fragment(msg("engine.originCheck.2", { where: { text: where } })) };
  }
  const claim = originClaim(st, s);
  // goods of another country the preference could reach that the document of origin leaves out: no document on the file
  // covers them (goods of other origins need none: their invoice states it)
  const day = declaredOn(s);
  const reach = (l: Line) => { const g = originGroup(l.origin); return !!ftaOn(lineOf(l.hs), l.origin, day) || (g !== "other" && !!lineOf(l.hs)?.pref?.[g]); };
  const left = coo.form === "a" || coo.form === "declaration" || coo.form === "agreement" ? file.filter((l, i) => !onCoo[i] && l.origin !== (coo.issuedIn || s.origin.country) && reach(l)) : [];
  if (left.length) {
    const form = docAs(s, coo);
    const each = left.slice(0, 2).map((l) => {
      const rate = stakeRate(st, s), duty = Math.round(toRub(l.value, l.currency ?? invoiceCurrency(st, s)) * (rate({ ...l, origin: "" }) - rate(l)) * 10) / 1000;
      const sum = (lang: "en" | "ru") => fmtMoney(Math.round(duty), HOME.currency.code, lang);
      return b(`${l.desc.en}, of ${landIn(l.origin).en}, isn't on the ${lowerFirst(form.en)}: no document of origin on the file covers it${duty ? `; about ${sum("en")} more duty without one` : ""}`,
        `${ruOf(l.desc)} (страна происхождения — ${ruOf(land(l.origin))}) не указан в документе «${ruOf(form)}»: ни один документ о происхождении в досье его не охватывает${duty ? `; без него пошлина больше примерно на ${sum("ru")}` : ""}`);
    });
    const more = left.length - each.length;
    return { key: "origin", label, state: "warn", docs: [coo.id],
      detail: fragment(msg("said.itemsMore", { items: { list: each.map((x) => ({ text: x })), join: "semi" }, more: { code: more ? `${more}` : "" } })) };
  }
  const body = coo.issuingBody ?? b("the issuing body", "орган, выдавший документ");
  // (an invoice that puts the goods in another country than the file was opened with is the importer's to settle first:
  // the preference is judged on the origin the file then holds, never over it)
  const opened = originOpened(s, inv);
  if (opened) return { ...opened, label };
  // a preference the document of origin doesn't back is customs' to decide: flagged with the duty at stake, the
  // document never sent back for it; what is in question then is the claim, not the document's agreement
  if (claim?.state === "fail" || claim?.state === "warn") return { key: "origin", label: b("Tariff preference", "Тарифная преференция"), state: "warn", docs: [coo.id], detail: originLine(claim) };
  // (the document by its form where it backs the preference, "the certificate" where it only states the origin)
  const named = docAs(s, coo), form = claim ? { ...named, en: lowerFirst(named.en) } : b("certificate", "сертификат");
  const via = s.origin.from && s.origin.from !== s.origin.country ? b(`, shipped from ${landIn(s.origin.from).en}`, `, страна отправления — ${ruOf(land(s.origin.from))}`) : b("");
  const free = claim ? b(", under the tariff preference", ", с тарифной преференцией") : b("");
  return { key: "origin", label, state: "pass", docs: [inv.id, coo.id],
    detail: fragment(msg("engine.originCheck.4", { where: { text: where }, form: { text: form }, body: { text: body }, free: { text: free }, via: { text: via } })) };
}

/** The exporting country's export declaration on a file: answered on its checklist, or added by its sender. */
export function exportDeclOf(st: Pick<State, "docs">, s: Shipment): Doc | undefined {
  return docOf(st, s, "EXPORTDECL") ?? s.docs.map((id) => st.docs[id]).find((d) => d?.type === "EXPORTDECL");
}

/** How much of the cost of getting the goods to the buyer a price on each Incoterms rule includes, from the seller's
 * door (EXW) to the buyer's (DDP); rules on one step include the same costs. */
const COSTS_IN: Record<string, number> = { EXW: 0, FCA: 1, FAS: 2, FOB: 3, CFR: 4, CPT: 4, CIF: 5, CIP: 5, DAP: 6, DAT: 6, DPU: 6, DDP: 7 };

/**
 * The export declaration against the invoice, product by product (6-digit HS), on the same basis
 *. The values in one currency only (Sila has no exchange rate both documents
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
  const rub = (v: number, c: string) => (hasRate(c) ? toRub(v, c) : 0);
  // (the duty at stake at the rate the file would pay: none under its exemption)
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
    const exportKwd = rub(exportValue, cur(ed)), invoiceKwd = rub(invoiceValue, cur(inv));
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
  const label = b("Invoice matches the export declaration", "Инвойс соответствует экспортной декларации");
  const from = land(s.origin.from ?? s.origin.country);
  const diffs: Bi[] = [
    ...g.qty.map((x) => fragment(msg("engine.exportCheck.1", { doc: { docType: "EXPORTDECL" }, desc: { text: x.desc }, exportQty: { n: x.exportQty }, unit: { code: `${x.unit}` }, invoiceQty: { n: x.invoiceQty } }))),
    ...g.values.map((x) => {
      const pct = Math.round(Math.abs(x.invoiceValue / x.exportValue - 1) * 100), lower = x.invoiceValue < x.exportValue;
      return fragment(msg("engine.exportCheck.5", { lower: { key: lower ? "yes" : "no" }, desc: { text: x.desc }, from: { text: from }, value: { money: x.exportValue, currency: g.doc.currency }, export: { code: `${g.rules.export}` }, value2: { money: x.invoiceValue, currency: g.inv.currency }, invoice: { code: `${g.rules.invoice}` }, pct: { code: `${pct}` } }));
    }),
  ];
  if (diffs.length) return { key: "export", label, state: "fail", detail: b(diffs.map((d) => d.en).join(". "), diffs.map((d) => ruOf(d)).join(". ")), docs: [g.doc.id, inv.id] };
  const total = g.groups.reduce((a, x) => a + x.exportValue, 0);
  // in two currencies, or on terms the invoice doesn't state, only the goods and their quantities are compared
  const [ec, ic] = [g.doc.currency ?? s.currency, g.inv.currency ?? s.currency];
  const values = g.valued ? renderBi(msg("engine.exportCheck.2", { value: { money: total, currency: g.doc.currency }, export: { code: `${g.rules.export}` } }))
    : g.rules.invoice ? renderBi(msg("engine.exportCheck.3", { ec: { code: `${ec}` }, ic: { code: `${ic}` } }))
      : b(". The invoice states no Incoterms rule, so the values are not compared", ". В инвойсе не указаны условия поставки (Инкотермс), поэтому стоимости не сравниваются");
  return { key: "export", label, state: "pass", docs: [g.doc.id, inv.id],
    detail: fragment(msg("engine.exportCheck.4", { doc: { docType: "EXPORTDECL" }, from: { text: from, owns: true }, number: { code: `${g.doc.number}` }, values: { text: values } })) };
}

/** Which checklist item a failed check sends back for correction. */
function blame(st: Pick<State, "docs">, s: Shipment, c: Check): DocType[] {
  if (c.state !== "fail") return [];
  // (the invoice's own checks send it back only where they name it: a file line that isn't one of Russia's is the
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
  // a type approval that isn't for these models, and food that runs out before it lands: back to the sender, for the
  // right paper or other goods
  if (c.key === "type-approval" || c.key === "shelf-life") return c.docs.map((id) => st.docs[id]?.type).filter((t): t is DocType => !!t);
  // the documents that differ from what the file declares, or don't back its origin
  if (c.key === "declared" || c.key === "origin") return c.docs.map((id) => st.docs[id]?.type).filter((t): t is DocType => !!t);
  // the invoice states less than the goods were declared for export at
  if (c.key === "export") return ["INV"];
  if (c.key === "weights") {
    // the document that disagrees with the others; with no odd one out (two documents, or three that all differ), every
    // one of them while each is its first version: Sila can't tell which is wrong, so each goes back to its sender with
    // what the other states, and the first corrected clears them all. A document that states neither weight nor
    // packages is no party to it.
    // (each document once, though two transport types find it, and back by the row it is on: a sea waybill on the
    // bill's row. Counted twice, the waybill had no odd one out and matched no row, so the invoice and packing list went
    // back and the waybill that was wrong stood: demo-3 run, 1 December)
    // (only the documents that state the figure that differs: an invoice stating the packages alone went back with the
    // packing list and the waybill for the waybill's weight, same run)
    const { ds } = weightsAtOdds([...new Map((["INV", "PL", ...TRANSPORT] as DocType[]).filter((t) => t !== "INV" || !inParts(st, s)).map((t) => wholeDocOf(st, s, t))
      .filter((d): d is Doc => !!d && (kgOf(d) > 0 || netOf(d) > 0 || pkOf(d) > 0)).map((d) => [d.id, d] as const)).values()]);
    const rowOf = (d: Doc) => s.checklist.find((i) => i.doc === d.id)?.type ?? d.type;
    const odd = oddWeights(ds);
    if (odd) return [rowOf(odd)];
    // with none, a document its sender sent again since stands (sent back, and sent again stating the same, its sender
    // stands by it): the ones that differ from the latest of those go back
    const again = ds.filter((d) => d.version > 1).sort((x, y) => y.at.localeCompare(x.at))[0];
    return again ? ds.filter((d) => d !== again && !sameWeights(d, again)).map(rowOf) : ds.map(rowOf);
  }
  return [];
}

/**
 * A document out for correction holds the declaration's approval when a person sent it back. A check that fails asks
 * the sender for a corrected document too, and holds the approval only when it is a plain error (plainError): any other
 * difference flags, and whether it matters is the authorised signatory's call, and customs' (* decisions of 18 October).
 */
export const holdsApproval = (it: ChecklistItem) => it.state === "needs_correction" && !!it.returnedBy;

/**
 * A failed check that is a plain error in the documents, not a difference to weigh: the invoice doesn't add up, the
 * consignee isn't the importer, a certificate runs out before arrival, a health certificate is for other batches or was
 * issued after the goods left, a batch shipped has no certificate of analysis or one is for a batch not shipped, a
 * document was used on another file, a code isn't a line of the ТН ВЭД. The declaration isn't approved on one until it is
 * put right.
 * A bar on the goods (Check.bars: prohibited goods, a barred origin, a body's ban) is never one: Sila doesn't block an
 * import, it says where the goods stand and what lifts the bar, and customs and the bodies decide in their own systems
 * (the owner, 6 December: «мы не блокируем никаких ввозов»).
 */
export const plainError = (c: Check) => c.state === "fail" && !c.bars
  && ["math", "consignee", "duplicate", "hs", "validity", "certificate-goods", "analysis-batches"].includes(c.key);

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
  const join = (a: Bi, b: Bi): Bi => ({ en: `${a.en.replace(/[.\s]+$/, "")}. ${b.en}`, ru: `${ruOf(a).replace(/[.\s]+$/, "")}. ${ruOf(b)}` });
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
/** ISO 6346's form: the owner's three letters, the category's U, J or Z, six digits and the check digit (QA DCT-01). */
export const containerForm = (c: string) => /^[A-Z]{3}[UJZ]\d{7}$/.test(c);
export const containerOk = (c: string) => containerForm(c) && containerDigit(c) === +c[10];
/** A number as the Latin letters it looks like: a Cyrillic М, А or С typed on a Russian keyboard, or read so by the OCR, is the
 * Latin letter (ISO 6346 and the plates' look-alikes), upper case. */
export const latinLookalike = (v: string) => v.toUpperCase().replace(/[АВЕКМНОРСТУХ]/g, (c) => "ABEKMHOPCTYX"["АВЕКМНОРСТУХ".indexOf(c)]);
/**
 * The seals the file's documents name: the transport document's, the transit declaration's and the warehouse's report
 * (ДО-1), each as it states them. Seals are customs' means of identification, which only customs changes or removes (ТК ЕАЭС
 * ст. 341, 143); the same numbers on every document that names them, or the ones that differ (В-29). Fewer than two
 * documents naming seals: nothing to compare.
 */
export function sealsAgree(st: Pick<State, "docs"> & Partial<Pick<State, "papers">>, s: Shipment): { docs: Doc[]; agree: boolean } {
  const nos = (d: Doc) => new Set((d.seal ?? "").split(/[,;\n]+/).map((x) => latinLookalike(x.replace(/^\s*(?:ЗПУ|SEALS?|ПЛОМБ[АЫ]?|NO|№)[\s.:№#-]*/i, "")).replace(/[^A-Z\d]/g, "")).filter(Boolean));
  const docs = ([...TRANSPORT.map((t) => docOf(st, s, t)), docOf(st, s, "ENTRYDECL"), addedDocOf(st, s, "DO1")].filter((d): d is Doc => !!d && nos(d).size > 0));
  const first = docs[0] && nos(docs[0]);
  return { docs, agree: docs.length < 2 || docs.every((d) => nos(d).size === first!.size && [...nos(d)].every((x) => first!.has(x))) };
}
/** A container number as one function writes it: its look-alike letters Latin, no spaces or dashes (the check of the
 * references, the delivery order's, the slip beside a form's field, what a file's reading is set against). */
export const containerNo = (c: string) => latinLookalike(c).replace(/[\s-]/g, "");
/** A 1520 mm railway's wagon number is eight digits, the eighth the check the seven before make: each in turn doubled or
 * not from the left, the digits of the products summed, to the next ten (the СМГС note's box for the wagon; OSJD leaflet О 913). */
export const wagonDigit = (w: string) => (10 - ([...w.slice(0, 7)].reduce((t, ch, i) => { const p = +ch * (i % 2 ? 1 : 2); return t + Math.floor(p / 10) + (p % 10); }, 0) % 10)) % 10;
export const wagonOk = (w: string) => /^\d{8}$/.test(w) && wagonDigit(w) === +w[7];
/** IATA: an air waybill's serial number, its eighth digit the first seven's remainder by seven. */
export const awbOk = (serial: string) => /^\d{8}$/.test(serial) && Number(serial.slice(0, 7)) % 7 === +serial[7];
/** Whether what a rail note gives as its wagon or container is containers, each as ISO 6346 writes it (owner code, six
 * digits and the check digit, with or without the space and the dash), not wagons' eight digits. */
export const containersOnly = (v: string) => { const xs = v.split(/[,;\n]/).map((c) => c.replace(/[\s-]/g, "").toUpperCase()).filter(Boolean); return xs.length > 0 && xs.every((c) => /^[A-Z]{4}\d{7}$/.test(c)); };
/**
 * A container number typed on a form that fails its own check digit: a mistyped character, said beside the field as the
 * file's check says it once the document is in (the issuer decides; manual run 4, M43).
 */
export function containerSlip(no: string): Bi | undefined {
  const c = containerNo(no);
  return containerForm(c) && !containerOk(c) ? renderBi(msg("engine.containerSlip.1", { c: { code: `${containerDigit(c)}` } })) : undefined;
}

export function containerList(text?: string): string[] {
  const t = (text ?? "").toUpperCase();
  const iso = [...latinLookalike(t).matchAll(/\b([A-Z]{4})\s*(\d{6})\s*-?\s*(\d)\b/g)].map((m) => `${m[1]}${m[2]}${m[3]}`);
  return iso.length ? [...new Set(iso)] : t.split(/[,;\n]+/).map((x) => x.trim()).filter(Boolean);
}

export function readContainers(s: Shipment) {
  if (s.refs.container) return s.refs.container;
  if (!fabricating()) return "";
  if (s.mode !== "sea" || s.forwarder) return "";
  // (the made-up box carries its own ISO 6346 check digit: the file's container check never flags the demo's own number)
  const box = `FESU${[...s.id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 900_000, 7) + 100_000}`;
  return `${box}${containerDigit(box)}`;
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
  paperBills(s) && !throughBanks(s)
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
  (s.mode === "sea" || !!s.multimodal) && (s.billKind ?? "paper") === "paper" && s.originals?.how !== "telex";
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
 * from a gap). The port of loading is one of the particulars the bill must state (КТМ РФ ст. 144).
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
  if (!throughBanks(s)) return eblOn() ? "ebl" : "swb";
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
  // the goods as the invoice describes them, with the packages and weights it gives (ТК ЕАЭС ст. 108) or else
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
  // (a forwarder sending the carrier's own bill, its issuer stated as another company: the carrier's, its agent at
  // arrival the line's; manual run 01, COSCO's sea waybill sent by the importer's forwarder)
  const stated = d?.issuingBody?.en ? nameWords(d.issuingBody.en).join("") : "", own = by ? nameWords(by.name.en).join("") : "";
  const carriers = !!stated && !!own && !stated.startsWith(own) && !own.startsWith(stated);
  return !!d && (HOUSE_BILLS.includes(d.type) || (by?.kind === "trading" && by.profile === "forwarder" && !carriers));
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
/** Who issues an open delivery order the file names no agent for yet: the agent at arrival (agentOf), though the row
 *  waits with the broker until the agent is named or the broker uploads it. A row names this issuer, not the broker
 *  (by-hand review, 29 November: the row named the broker while the overview said the agent issues it). */
export const unnamedIssuer = (st: Pick<State, "docs" | "orgs">, s: Pick<Shipment, "bl" | "checklist" | "mode" | "agent"> & Partial<Pick<Shipment, "forwarder">>, it: ChecklistItem): Bi | undefined =>
  it.type === "DO" && isOpen(it) && !s.agent && hasAgent(s.mode) ? agentOf(st, s) : undefined;
/** A step's or a row's party when the file doesn't name it yet: the carrier's agent, before the booking names one
 * (named for a reader by agentOf). */
/**
 * The file's agent as it opens: by sea or air, a forwarder in Russia issues the delivery order for its own bill at arrival;
 * one abroad has an agent here, whom its transport document names. One rule for the opening (actions.ts createShipment)
 * and the new-file wizard's preview of who is asked for what.
 */
export const agentAtOpening = (mode: Mode, forwarder: string | undefined, country: string | undefined): string | undefined =>
  hasAgent(mode) && forwarder && country === HOME.country ? forwarder : undefined;
export const UNNAMED_AGENT = "~agent";
/** Who does a broker's act while the file has no broker (none chosen, or none yet accepted): the broker, not named. */
export const UNNAMED_BROKER = "~broker";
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
  !overland(s.mode) && houseBillExpected(st, s) ? b("Forwarder's agent", s.mode === "air" ? "Агент экспедитора в аэропорту прибытия" : "Агент экспедитора в порту прибытия") : agentRole(s.mode);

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
 * the certificate of origin and the packing list at customs (ТК ЕАЭС ст. 108, creditInvoiceWording), the
 * transport document, the insurance certificate under CIF and CIP; a certificate of origin only for an origin the tariff
 * preference covers (a developing or least developed country's), a packing list only for food, each owed whatever the invoice gives (the owner, 31 October).
 */
export function creditCallsFor(st: Pick<State, "docs"> | undefined, s: Pick<Shipment, "mode" | "incoterm" | "origin" | "billKind" | "payment" | "collection" | "lines" | "checklist" | "category" | "id"> & { multimodal?: true; bulk?: boolean }): DocType[] {
  const transport = transportDocType(s);
  const food = st ? foodOnFile(st, s as Shipment) : s.category === "food" || s.category === "meat";
  // in bulk, the weight certificate stands where the packing list would (the file asks it in its place, B-WEIGHT): the
  // credit calls for it, never for packages a bulk cargo hasn't (manual run 18)
  // the document of origin where a lower rate rests on it: the system of preferences' form A, and the certificate the
  // file's rules ask of the seller under a free trade agreement or a duty measure (audit RA2 file 18: Georgian wine
  // under credit, its CT-1 asked by the file but not by the credit)
  const origin = originGroup(s.origin.country) !== "other" || (s.checklist ?? []).some((i) => i.type === "COO" && i.addedBy === "rules");
  return ["INV", ...(s.bulk ? ["WEIGHT" as DocType] : food ? ["PL" as DocType] : []), ...(origin ? ["COO" as DocType] : []), transport, ...(termsOf(s.incoterm)?.insures === "seller" ? ["INSCERT" as DocType] : [])];
}
/** The documents a collection usually lists, or a credit may call for: the commercial set and the transport document. */
export function bankDocsFor(s: Pick<Shipment, "mode" | "incoterm" | "origin" | "billKind" | "payment" | "collection"> & { multimodal?: true }): DocType[] {
  const transport = transportDocType(s);
  // against acceptance, the draft the buyer accepts goes with the documents (URC 522 Art. 7); against payment, the sight
  // draft, where the seller drew one (a collection lists only what is on its file: bank.ts bankCalls)
  return ["INV", "PL", "COO", transport, ...(termsOf(s.incoterm)?.insures === "seller" ? ["INSCERT" as DocType] : []), ...(s.payment === "cad" ? ["BOE" as DocType] : [])];
}

/** The demo's made-up sailing: the file's dates, or leaving today and arriving three weeks on while they aren't known. Its
 * made-up documents date themselves from it, and its upload form starts the transport document's sailing from it. */
export function madeUpSailing(s: Pick<Shipment, "etd" | "eta">): { etd: string; eta: string } {
  const etd = s.etd ?? new Date(clock()).toISOString();
  return { etd, eta: s.eta ?? addDays(etd, 21) };
}

export function readDocument(
  s: Shipment, type: DocType, submittedBy: string, person: string, at: string,
  opts: { flaws?: string[]; number?: string; issuer?: string; source?: Doc["source"]; extra?: Partial<Doc> } = {},
): Doc {
  const { etd, eta } = madeUpSailing(s);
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
  const food = lines.map((l, i) => (batchedBy(lineOf(l.hs)?.agencies ?? []) && !l.batch
    ? { ...l, batch: `${l.hs.slice(0, 4)}-${hash(`${l.hs}|${s.id}|${i}`).slice(-5).toUpperCase()}`, produced: addDays(etd, -30 - i * 7), expires: addDays(etd, 365 - i * 60) } : l));
  // a transport document, the sea waybill as much as the bills (catalog.ts TRANSPORT_ITEMS): its vessel and voyage on one by
  // sea (SEA_BILLS), its flight on an air waybill
  if (TRANSPORT_ITEMS.includes(type))
    return { ...base, packages, grossKg: gross, consignee: flaws.includes("consignee") ? s.forwarder ?? s.exporter : s.importer, pol: leavesFrom(s), container: s.refs.container, plate: s.refs.plate, vessel: SEA_BILLS.includes(type) ? s.refs.vessel ?? VESSEL[s.id.length % VESSEL.length] : undefined, voyage: SEA_BILLS.includes(type) ? s.refs.voyage : undefined, flight: type === "AWB" ? s.refs.flight ?? "SU 205" : undefined, ...opts.extra };
  switch (type) {
    case "INV": return { ...base, currency: s.currency, incoterm: s.incoterm, lines, total, packages, grossKg: gross, netKg: net, ...(s.payment === "lc" ? { creditRef: docNumber(s, "LC") } : {}), ...opts.extra };
    case "PL": return { ...base, lines: food, packages, grossKg: flaws.includes("weight") ? gross - 360 : gross, netKg: net, ...opts.extra };
    case "HEALTH": case "VET": {
      const covered = food.filter((l) => l.batch);
      return { ...base, issuingBody: (type === "VET" ? VET_AUTHORITY : FOOD_AUTHORITY)[s.origin.country] ?? (type === "VET" ? b("Veterinary service of the exporting country", "Ветеринарная служба страны-экспортера") : b("Food safety authority of the exporting country", "Орган безопасности пищевой продукции страны-экспортера")), verifyRef: `HC-${s.origin.country}-${hash(`${s.id}hc`).slice(-6).toUpperCase()}`,
        produced: covered.map((l) => l.produced!).sort().pop(), covers: { packages, netKg: net, batches: covered.map((l) => l.batch!) }, ...opts.extra };
    }
    case "COO": {
      // goods of a country using the EAEU's tariff preferences: a certificate on form A from its authorised body; goods a
      // free trade agreement prefers, the certificate on its form (EAV, СТ-1, EAE…), from the partner's authorised body
      const where = lines[0]?.origin ?? s.origin.country, group = originGroup(where);
      const deal = lines.some((l) => ftaOn(lineOf(l.hs), where, at.slice(0, 10)));
      const issuer = CHAMBER[where] ?? b("Chamber of commerce", "Торговая палата");
      return { ...base, lines, legalised: !flaws.includes("legalisation"), issuingBody: issuer,
        form: deal ? "agreement" : group === "other" ? "general" : "a", issuedIn: where, ...(deal || group !== "other" ? { producer: s.exporter } : {}), ...opts.extra };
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
    case "DO": return { ...base, issuingBody: b("Neva Shipping Agency (shipping agent)", "ООО «Нева Шиппинг Эйдженси» (морской агент)"), validUntil: addDays(eta, 10), ...opts.extra };
    // the importer's copy of its credit: a little over the goods' value, shipment soon after the sailing, expiry after arrival
    case "LC": return { ...base, issuingBody: b("Severny Kapital Bank JSC", "АО АКБ «Северный капитал»"), currency: s.currency, total: Math.ceil((total * 1.05) / 100) * 100,
      latestShipment: addDays(etd, 2), validUntil: addDays(eta, 15), calls: bankDocsFor(s), ...opts.extra };
    // the forwarder's freight to Russia, in the file's currency: a share of the goods' value (illustrative)
    case "FREIGHT": return { ...base, issuingBody: b("Severny Put Logistics", "ООО «Северный путь Логистик»"), currency: s.currency, total: Math.round(total * (s.mode === "air" ? 0.12 : 0.06)), ...opts.extra };
    case "INSCERT": case "INSPOL": return { ...base, currency: s.currency, premium: Math.round(total * 1.1 * 0.0015 * 100) / 100, ...opts.extra };
    case "ARRIVAL": {
      const boxes = (s.refs.container ?? "").split(",").filter((x) => x.trim()).length || 1;
      const kopecks = (parseInt(hash(s.id + "an").slice(0, 4), 16) % 40) * 250; // the agent's figure in roubles, to the kopeck
      return { ...base, vessel: s.refs.vessel ?? VESSEL[s.id.length % VESSEL.length], charges: 18_000 + boxes * 12_500 + kopecks / 100, freeUntil: addDays(eta, 5), returnBy: addDays(eta, 14), ...opts.extra };
    }
    default: return { ...base, ...opts.extra };
  }
}

// (the lines that call at Russia's ports)
const VESSEL = ["FESCO Diomid", "COSCO Shipping Taurus", "New Mingzhou 22", "FESCO Dalnegorsk"];
/** Who issues food export health certificates, by exporting country. */
/** The exporting countries' veterinary services that certify goods under veterinary control for the EAEU (the reader's samples). */
const VET_AUTHORITY: Record<string, Bi> = {
  CN: b("General Administration of Customs of China", "Главное таможенное управление КНР"),
  TR: b("General Directorate of Food and Control, Ministry of Agriculture and Forestry, Türkiye", "Главное управление по продовольствию и контролю Министерства сельского и лесного хозяйства Турции"),
  BR: b("Ministry of Agriculture and Livestock, Brazil", "Министерство сельского хозяйства и животноводства Бразилии"),
  IN: b("Export Inspection Council of India", "Совет по экспортной инспекции Индии"),
  IR: b("Iran Veterinary Organization", "Ветеринарная организация Ирана"),
  RS: b("Veterinary Directorate, Ministry of Agriculture of Serbia", "Ветеринарное управление Министерства сельского хозяйства Сербии"),
};
const FOOD_AUTHORITY: Record<string, Bi> = {
  IN: b("Export Inspection Council of India", "Совет по экспортной инспекции Индии"),
  SA: b("Saudi Food and Drug Authority", "Управление по контролю за продуктами и лекарствами Саудовской Аравии"),
  CN: b("General Administration of Customs of China", "Главное таможенное управление КНР"),
  TR: b("Ministry of Agriculture and Forestry, Türkiye", "Министерство сельского и лесного хозяйства Турции"),
};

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
    // each line by its name in the ТН ВЭД; a code it doesn't hold, by the goods and its place
    desc: lineOf(hs) ? lineName(lineOf(hs)!) : codes.length > 1 ? { en: `${goods.en} (${i + 1})`, ru: `${ruOf(goods)} (${i + 1})` } : goods, hs, qty: 0, unit: "", unitPrice: 0,
    value: value ? Math.round((value / codes.length) * 100) / 100 : 0, netKg: 0, grossKg: 0, packages: 0, origin, estimate: true as const,
  }));
  return codes.map((hs, i) => {
    const h = parseInt(hash(i ? `${id}${i}` : id).slice(0, 6), 16);
    const packages = 40 + (h % 160), qty = packages * 10;
    // the value the importer gave stays as given: the unit price follows from it, never the value from a rounded price
    // (a demo file opened at USD 46 800 showed the supplier 46 793: 1 460 × 32.05)
    const share = value ? Math.round((value / codes.length) * 100) / 100 : undefined;
    const unitPrice = share ? share / qty : 8 + (h % 40);
    const desc = codes.length > 1 ? { en: `${goods.en} (${i + 1})`, ru: `${ruOf(goods)} (${i + 1})` } : goods;
    return { desc, hs, qty, unit: "pcs", unitPrice, value: share ?? qty * unitPrice, netKg: packages * 22, grossKg: packages * 25, packages, origin, estimate: true as const };
  });
}

/** Each kind of goods the file's lines are, by the bodies that approve them (law.ts): a consolidated file holds several (QA RL-08). */
export function kindsOf(kw: TnvedLine[]): Goods[] {
  const kinds = new Set(kw.flatMap((l) => [...l.agencies.map(goodsOfNumber), ...(l.decree !== undefined ? ["regulated" as const] : [])]));
  if (kinds.has("food") && kw.some((l) => onList(MEAT_HS, l.code))) kinds.add("meat");
  return [...kinds].filter((g): g is Goods => !!g);
}
/** The type of goods the agencies in the ТН ВЭД point to, for a file whose codes are known: the most demanding kind
 * (the file's requirements follow each line; this one names the file). */
export function goodsOf(kw: TnvedLine[]): Goods {
  const kinds = kindsOf(kw);
  if (kinds.includes("food")) return kinds.includes("meat") ? "meat" : "food";
  for (const g of ["agri", "medical", "radio", "chemicals", "regulated"] as const) if (kinds.includes(g)) return g;
  return "general";
}
/** The customs administration that takes export declarations, by exporting country. */
const EXPORT_CUSTOMS: Record<string, Bi> = {
  ES: b("Spanish Tax Agency, Customs (AEAT)", "Налоговое агентство Испании, таможня (AEAT)"),
  TH: b("Thai Customs Department", "Таможенный департамент Таиланда"),
  CN: b("General Administration of Customs of China", "Главное таможенное управление КНР"),
  TR: b("Ministry of Trade, Customs, Türkiye", "Министерство торговли Турции, таможня"),
  IN: b("Central Board of Indirect Taxes and Customs, India", "Центральный совет по косвенным налогам и таможне Индии"),
  DE: b("German Customs (Zoll)", "Таможня Германии (Zoll)"),
  AE: b("Dubai Customs", "Таможня Дубая"),
  SA: b("Zakat, Tax and Customs Authority, Saudi Arabia", "Управление по закяту, налогам и таможне Саудовской Аравии"),
};
const CHAMBER: Record<string, Bi> = {
  CN: b("CCPIT Ningbo (China Council for the Promotion of International Trade)", "CCPIT Нинбо (Китайский совет по содействию международной торговле)"),
  IN: b("Federation of Indian Export Organisations", "Федерация экспортных организаций Индии"),
  TR: b("Izmir Chamber of Commerce", "Торговая палата Измира"),
  AE: b("Dubai Chamber", "Торговая палата Дубая"),
  SA: b("Federation of Saudi Chambers", "Федерация торговых палат Саудовской Аравии"),
  DE: b("IHK Hamburg", "Торговая палата Гамбурга (IHK)"),
  TH: b("Board of Trade of Thailand", "Торговый совет Таиланда"),
  ES: b("Cámara de Comercio de Valencia", "Торговая палата Валенсии"),
  EG: b("Federation of Egyptian Chambers of Commerce", "Федерация торговых палат Египта"),
  JO: b("Amman Chamber of Industry", "Промышленная палата Аммана"),
  OM: b("Oman Chamber of Commerce and Industry", "Торгово-промышленная палата Омана"),
};

export function docNumber(s: Shipment, type: DocType) {
  const k = s.id.slice(-4);
  // (a bill of lading, an eBL or a multimodal bill: numbered from the bill's reference, catalog.ts TITLE_BILLS)
  // (the carrier numbers its sea waybill in the same series as its bills)
  if (TITLE_BILLS.includes(type) || type === "SWB") return s.refs.bl ?? `BL${k}`;
  switch (type) {
    case "INV": return s.refs.invoice ?? `${s.exporter.slice(0, 3).toUpperCase()}-INV-26-${k}`;
    case "PL": return (s.refs.invoice ?? `${s.exporter.slice(0, 3).toUpperCase()}-INV-26-${k}`).replace("INV", "PL");
    case "COO": return `CO-${s.origin.country}-26-${hash(s.id + "co").slice(-6).toUpperCase()}`;
    case "ARRIVAL": return `AN-${s.refs.bl ?? k}`;
    // (the made-up waybill is eleven digits with its own check digit: the references check never flags the demo's number)
    case "AWB": { const ser = `1${k.replace(/\D/g, "").padStart(6, "0").slice(-6)}`; return s.refs.awb ?? `229-${ser}${Number(ser) % 7}`; }
    case "CMR": return s.refs.cmr ?? `CMR-${k}`;
    case "CIM": return s.refs.smgs ?? `SMGS-${k}`;
    case "DO": return s.refs.do ?? `DO-${s.post.slice(0, 3).toUpperCase()}-26-${k}`;
    case "PRE": return s.refs.pre ?? `PC-26-${k}`;
    case "LC": return `LC-26-QB-${hash(s.id + "lc").replace(/\D/g, "").slice(-5).padStart(5, "0")}`;
    // the parties' own contract number, as Russian importers write it (the importer, the seller, the year and the order)
    case "CONTRACT": return `${s.importer.slice(0, 2).toUpperCase()}-${s.exporter.slice(0, 3).toUpperCase()}/26-${k}`;
    // the conformity documents as the EAEU's registers number them (the applicant's country, the body's code, the serial)
    case "COC": return `ЕАЭС RU С-${s.origin.country}.АБ12.В.${hash(s.id + "coc").replace(/\D/g, "").slice(-5).padStart(5, "0")}/26`;
    case "DOCONF": return `ЕАЭС N RU Д-${s.origin.country}.РА01.В.${hash(s.id + "dc").replace(/\D/g, "").slice(-5).padStart(5, "0")}/26`;
    default: return `${type}-26-${hash(s.id + type).slice(-6).toUpperCase()}`;
  }
}

/** Events are hash-chained, as in the existing ledger component. */
export function addEvent(s: Shipment, at: string, action: Bi, actor: Bi & { org?: string }, audience?: LedgerEvent["audience"], docType?: DocType) {
  const prev = s.events[s.events.length - 1]?.hash ?? "0".repeat(64);
  s.events.push({ seq: s.events.length + 1, at, action, actor: { en: actor.en, ru: ruOf(actor) }, ...(actor.org ? { by: actor.org } : {}), hash: digest(prev + at + action.en), anchored: false, ...(audience ? { audience } : {}), ...(docType ? { docType } : {}) });
}

/**
 * Which documents an import needs, by the tariff code, the country the goods come from and the transport: the
 * checklist a file opened on them would ask, before payment, terms and parties are chosen (the operations desk's look-up
 * for its clients, the owner, c19). Built as the opening's preview builds it, on a stand-in file.
 */
export function requirementsFor(st: Pick<State, "rules">, q: { hs: string; country: string; mode: Mode }): ChecklistItem[] {
  const kw = tariffLines([{ hs: q.hs }]);
  if (!kw || !q.country) return [];
  const goods = goodsName(kw);
  const draft = {
    id: "lookup", goods, category: goodsOf(kw), mode: q.mode, origin: { country: q.country }, post: "", importer: "x", exporter: "x",
    currency: "RUB", incoterm: "", lines: standInLines("lookup", goods, q.country, [q.hs]), refs: {}, checklist: [], docs: [], checks: [],
    declaration: { state: "not_ready" }, customs: { shared: false, questions: [], notes: [], views: [] }, events: [], createdAt: "", createdBy: "x", asked: [],
  } as unknown as Shipment;
  const known: Layer[] = ["baseline", "origin", "goods", "mode"];
  return buildChecklist(draft, rulesAt(st)).filter((i) => !i.layer || known.includes(i.layer));
}
