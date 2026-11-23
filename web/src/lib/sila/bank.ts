import { counted, msg, renderBi, fragment, edged } from "./msg";
import { type Bi, lowerFirst, listIn, ruOf, upperFirst } from "../i18n";
import { CARRIAGE_TYPES, DOC_GROUPS, docOn, incotermOf, ORIGINAL_CERTS, PAPER_TYPES, POSTS, sellerCarries, TRANSPORT_ITEMS } from "./catalog";
import { addDays, asksOf, bankDocsFor, CHECK, creditBank, creditCallsFor, creditDoc, DAY, docOf, drawnElsewhere, insuranceAgainst, insuranceDoc, isDeclared, land, leavesFrom, madeOutTo, meant, orderBill, owedBy, shippedOn } from "./engine";
import { SHORTS, type Advice, type BankActKind, type BankSet, type ChecklistItem, type Disposal, type Doc, type DocType, type Shipment, type Short, type State, type UnpaidInstruction } from "./types";
import { fmtAmount, fmtDate, fmtMoney, kwDay, kwDays } from "../format";
import { nowIso } from "./env";
import { PERIODS } from "./periods";
import { HOME } from "./home";
import { byHand, titleNext, type TitleStep } from "./parties";
import { collectingAnswer, releasedToImporter } from "./money";

const b = (en: string, ar: string, ru?: string): Bi => ({ en, ar, ru });
/** The transport documents a file's carriage is shown by, any of which a credit's call for one accepts (UCP 600, Art. 19–25). */
const TRANSPORT = CARRIAGE_TYPES;

export { bankDocsFor, creditBank };

/** What a bank issues, and so what the importer may ask its bank for: never an agency's approval or a carrier's paper. */
export const BANK_DOCS: DocType[] = ["LC", "GUARANTEE", "REMIT", "SETTLE", "DCA", "BANKADV"];


/**
 * The letter of credit on the file: the importer's copy, as it was stated when it went in. Its number, amount and
 * currency, the latest shipment date, the expiry, the documents it calls for and the bank that issued it.
 */
export type Credit = { doc: string; ref: string; amount?: number; currency: string; latestShipment?: string; expiry?: string; calls?: DocType[]; bank?: Bi; availableWith?: string;
  /** the rules it is subject to (field 40E): "UCP LATEST VERSION", or "EUCP LATEST VERSION" for an electronic presentation */
  rules?: string;
  /** the days after shipment to present within: the credit's own, else UCP 600's 21 */
  presentationDays: number;
  /** the tolerance on the amount, in % either way */
  tolerance: number;
  /** whether it allows partial shipments (field 43P); unstated, it does (UCP 600 Art. 31 a) */
  partials: boolean;
  /** the insurance cover it calls for, in % of the CIF or CIP value, where it says (else 110: UCP 600 Art. 28(f)(ii)) */
  cover?: number;
  /** who it asks the transport document to be made out to (field 46A), where it says */
  consignee?: Doc["consigneeAsked"] };
export function creditOf(st: Pick<State, "docs"> & Partial<Pick<State, "orgs">>, s: Shipment): Credit | undefined {
  if (s.payment !== "lc") return undefined;
  const d = creditDoc(st, s);
  if (!d) return undefined;
  // (issued by the file's own bank, which sent it in: named as that bank is everywhere else, never as the credit happened
  // to print it, a page listing "Sila Test Bank" as issuer over "بنك صلة التجريبي" as the bank presented to; review after
  // batch AC, D318)
  const own = s.bank && d.submittedBy === s.bank ? st.orgs?.[s.bank]?.name : undefined;
  return { doc: d.id, ref: d.number, amount: d.total, currency: d.currency?.trim().toUpperCase() || s.currency, latestShipment: d.latestShipment, expiry: d.validUntil,
    calls: d.calls?.length ? d.calls : undefined, bank: own ?? d.issuingBody, availableWith: d.availableWith, rules: d.rules?.trim() || undefined,
    presentationDays: d.presentationDays ?? PERIODS.presentationDays, tolerance: d.tolerance ?? 0, partials: d.partials !== "not allowed", ...(d.cover ? { cover: d.cover } : {}), ...(d.consigneeAsked ? { consignee: d.consigneeAsked } : {}) };
}
/**
 * The credit is subject to eUCP (field 40E): the documents presented in Sila are the presentation, examined from when
 * they are presented, or once the eBL reaches the bank; nothing goes to the bank by courier (the owner, 5 November;
 * eUCP 2.1 Art. e5, e7). Paper originals the port takes go from the seller to the importer direct (originals.ts).
 */
export const eucp = (st: Pick<State, "docs">, s: Shipment) => /^EUCP/i.test(creditOf(st, s)?.rules ?? "");
/** The most an invoice under the credit may be for: its amount, plus its tolerance (UCP 600 Art. 30 a). */
export const creditCeiling = (k: Pick<Credit, "amount" | "tolerance">) => (k.amount === undefined ? undefined : k.amount * (1 + k.tolerance / 100));

/** A day `n` banking days after `iso`, counting the day after it, skipping the deployment's weekend (home.ts). */
export function addBankingDays(iso: string, n: number): string {
  let t = new Date(iso).getTime(), left = n;
  const dow = (x: number) => new Date(new Date(x).toLocaleString("en-US", { timeZone: HOME.timeZone })).getDay();
  while (left > 0) { t += DAY; if (!HOME.weekend.includes(dow(t))) left--; }
  return new Date(t).toISOString();
}
/**
 * The last day the bank a set was presented to has to examine it: five banking days after the presentation to it (UCP
 * 600 Art. 14 b). Sent through the seller's own bank, the documents reach it on a day Sila doesn't see: no date is
 * given, rather than one counted from the seller's step.
 */
/** The last day a credit's bank may examine the documents: five banking days after the day it received the originals
 * (UCP 600 Art. 14(b)); none while they are on their way. */
/**
 * The last day the bank examines a presentation by: five banking days from its receipt (UCP 600 Art. 14(b)). Under eUCP
 * with paper originals sent beside the presentation in Sila, the days run from the paper's receipt too (eUCP 2.1 Art.
 * e7(a)): none while it is on its way (the bank may still examine at once).
 */
export const examineBy = (set: Pick<BankSet, "received" | "originalsSent" | "paperIn">) => {
  if (!set.received) return undefined;
  const beside = !!set.originalsSent?.beside;
  if (beside && !set.paperIn) return undefined;
  const from = beside && set.paperIn!.at > set.received.at ? set.paperIn!.at : set.received.at;
  return addBankingDays(from, PERIODS.examinationBankingDays);
};
/** A set at the importer's bank whose originals it hasn't recorded receiving: it neither examines nor presents them yet. */
export const awaitingOriginals = (set: Pick<BankSet, "to" | "received" | "acts" | "replacedBy" | "declined">) => !!set.to && !set.received && !set.acts?.length && !set.replacedBy && !set.declined;

/**
 * Whether the credit counts: it is in, from the importer's bank on its link (or the importer's own signed copy). Sila
 * doesn't vouch for the issuing bank: the beneficiary's own bank authenticates the credit when it advises it (UCP 600,
 * Art. 9), between the banks and outside Sila. So the supplier is asked for its documents as soon as the credit is in.
 */
export function creditConfirmed(st: Pick<State, "docs" | "orgs">, s: Shipment): boolean {
  return !!creditOf(st, s);
}

/**
 * Under a credit that doesn't count yet, what the supplier ships and presents under it isn't asked of it: only its
 * proforma, which the importer applies for the credit with (P4.1, P4.6); nor is the importer's forwarder asked for the
 * transport document, whose consignee, ports and latest shipment date the credit sets (S5, P4.2). (A file opened before
 * the proforma came first, with no proforma on it, was asked for everything at once.)
 */
export const heldForCredit = (st: Pick<State, "docs" | "orgs">, s: Shipment, i: { owner: string; type: string }) =>
  ((i.owner === s.exporter && i.type !== "PROFORMA") || (!!s.forwarder && i.owner === s.forwarder) || buyersCarriage(s, i)) && creditPending(st, s);
/**
 * The transport document the buyer's own carrier issues to it (EXW with no forwarder named: Incoterms 2020 EXW B4, B6):
 * the buyer books on the deal, and under a credit on its terms, as its forwarder would.
 */
const buyersCarriage = (s: Shipment, i: { owner: string; type: string }) =>
  !s.forwarder && i.owner === s.importer && CARRIAGE_TYPES.includes(i.type as DocType) && incotermOf(s.incoterm ?? "").rule === "EXW";
/** Whether the file waits for its credit to count (in a view without the credit, as worked out where it is seen). */
export const creditPending = (st: Pick<State, "docs" | "orgs">, s: Shipment) => s.creditPending
  ?? (s.payment === "lc" && !isDeclared(s) && s.checklist.some((x) => x.type === "PROFORMA" || x.rule === "P-PROFORMA") && !creditConfirmed(st, s));

/**
 * Paid in advance, the seller makes and ships once the money is in its account: until it confirms that, it owes only
 * what comes before the order (its proforma, which the importer pays against, and the product's own papers, which the
 * buyer checks before paying), and the importer's forwarder nothing. Files opened before the proforma came first don't
 * wait.
 */
export const BEFORE_PAYMENT: DocType[] = ["PROFORMA"];
export const advancePending = (s: Shipment) => s.advancePending
  ?? (s.payment === "advance" && !s.advanceReceived && !isDeclared(s) && !s.shippedAtOpening && s.checklist.some((x) => x.rule === "P-PROFORMA"));
export const heldForAdvance = (s: Shipment, i: { owner: string; type: string }) =>
  ((i.owner === s.exporter && !BEFORE_PAYMENT.includes(i.type as DocType)) || (!!s.forwarder && s.forwarder !== s.exporter && i.owner === s.forwarder) || buyersCarriage(s, i)) && advancePending(s);
/**
 * By collection or on open account, the deal comes first too (TRADE-FLOWS S3): the seller's proforma states the goods,
 * the price, the Incoterm and the payment term (under a collection, the importer's bank that collects). Until it is in,
 * the seller owes nothing else and the importer's forwarder nothing. Files opened before the proforma came first don't
 * wait, nor files opened once the goods had shipped (the deal was struck, and paid for where it was paid in advance).
 */
export const proformaPending = (s: Shipment) => s.proformaPending
  ?? ((s.payment === "cad" || s.payment === "open") && !isDeclared(s) && !s.shippedAtOpening && s.checklist.some((x) => x.rule === "P-PROFORMA" && !x.doc));
export const heldForProforma = (s: Shipment, i: { owner: string; type: string }) =>
  ((i.owner === s.exporter && i.type !== "PROFORMA") || (!!s.forwarder && s.forwarder !== s.exporter && i.owner === s.forwarder) || buyersCarriage(s, i)) && proformaPending(s);
/**
 * What a company's documents on the file wait for before any is asked of it (heldBack): the credit, the seller's payment
 * in advance, or its proforma invoice (none: something is asked of it, or nothing waits). Its list of what is asked, its
 * lead and the e-mail handing it another's documents read it (manual run E2: the forwarder the supplier handed its
 * documents to read "Your documents are in" over a list that said they are asked once the proforma is in, and was
 * e-mailed "0 documents to send for it").
 */
export const heldOn = (st: Pick<State, "docs" | "orgs">, s: Shipment, org: string): "credit" | "advance" | "proforma" | undefined => {
  const owed = s.checklist.filter((i) => owedBy(s, org, i));
  if (!owed.length || owed.some((i) => !heldBack(st, s, i))) return undefined;
  return owed.some((i) => heldForCredit(st, s, i)) ? "credit" : owed.some((i) => heldForAdvance(s, i)) ? "advance" : "proforma";
};
/** What a company is asked for now (engine.ts asksOf), but what waits for the credit, the payment or the proforma (heldBack). */
export const askedNow = (st: Pick<State, "docs" | "orgs">, s: Shipment, org: string) => asksOf(s, org).filter((i) => !heldBack(st, s, i));
/** What the seller (or the importer's forwarder) isn't asked for yet: it waits for the proforma, the credit, or the payment. */
export const heldBack = (st: Pick<State, "docs" | "orgs">, s: Shipment, i: { owner: string; type: string }) => heldForCredit(st, s, i) || heldForAdvance(s, i) || heldForProforma(s, i);

/** The bank a credit names to take the documents, where it names one ("Any bank" names none). */
export const creditNames = (k?: Credit) => (k?.availableWith?.trim() && !/^(any|all) banks?\b/i.test(k.availableWith.trim()) ? k.availableWith.trim() : undefined);

/** The currency an invoice under the credit is made out in: the credit's, or the file's until the credit is in. */
export const creditCurrency = (st: Pick<State, "docs">, s: Shipment) => creditOf(st, s)?.currency ?? s.currency;

/**
 * The documents a credit or a collection may call for: the commercial invoice, the transport and insurance documents
 * (UCP 600 Art. 18–28), and the other documents credits commonly name (origin, packing, weight, inspection, conformity
 * and health certificates, the G-mark certificate and the KUCAS technical inspection report the supplier obtains, the
 * draft). A credit may call for any document (UCP 600 Art. 14(f)): whatever one calls for goes to the bank too
 * (bankSetDocs), these are the ones offered to tick.
 */
// (every transport document, the charter-party bill among them: UCP 600 Arts. 19-25)
export const BANK_TYPES: DocType[] = ["INV", "PL", "WEIGHT", "COO", ...CARRIAGE_TYPES, "INSCERT", "INSPOL", "BOE",
  "INSPECTION", "KTIR", "GTEC", "COA", "COC", "HEALTH", "PHYTO", "VET", "HALAL", "FUMIGATION", "FREESALE", "BENCERT", "SHIPADV"];
/** What a credit calls for on this file (engine.ts creditCallsFor), with the transport document as the file holds it (its
 * sea waybill, its bill of lading): what a sender ticks on the credit form unless it ticks more (server/test/form.ts). */
export function creditCallsOnFile(st: Pick<State, "docs">, s: Shipment): DocType[] {
  const tr = s.checklist.find((i) => TRANSPORT_ITEMS.includes(i.type));
  return [...new Set(creditCallsFor(st, s).map((t) => (tr && CARRIAGE_TYPES.includes(t) ? tr.type : t)))];
}
/** The documents the credit form offers as usual, for the applicant to tick (entry.tsx): those, then the file's own
 * documents a credit may call for. */
export const creditCallsUsual = (st: Pick<State, "docs">, s: Shipment): DocType[] =>
  [...new Set([...creditCallsOnFile(st, s), ...s.checklist.map((i) => i.type).filter((t) => BANK_TYPES.includes(t))])];
/** Never sent to a bank: the broker's appointment, and a company's own papers (the bank knows its customer itself). */
export const notForBank = (d: Pick<Doc, "type" | "source">) => d.type === "MANDATE" || PAPER_TYPES.includes(d.type) || d.source === "papers";
const fits = (t: DocType, d: Pick<Doc, "type">) => answers(t, d.type);
/** Transport documents, any of which answers a credit's call for one; and an insurance policy, which answers a call for
 * a certificate, though a certificate never answers a call for the policy (UCP 600, Art. 28(d)). */
const answers = (t: DocType, have: DocType) => have === t || (TRANSPORT.includes(t) && TRANSPORT.includes(have)) || (t === "INSCERT" && have === "INSPOL");
/** Whether a document of type `have` answers a call for `t` (exported for the screens that list a credit's calls). */
export const answersCall = answers;

/**
 * What the credit calls for that the file's checklist doesn't hold: the seller presents it to the bank to be paid, so
 * it goes on the seller's list (the transport document, the invoice and the packing list are on the checklist already;
 * an insurance certificate under CIP, an inspection certificate or a draft often aren't).
 */
export function creditAsks(st: Pick<State, "docs">, s: Shipment): DocType[] {
  const calls = creditOf(st, s)?.calls ?? [];
  return [...new Set(calls)].filter((t) => !TRANSPORT.includes(t) && !s.checklist.some((i) => i.addedBy !== "credit" && answers(t, i.type)));
}

/**
 * The last day the seller presents under the credit: 21 days after the date of shipment, or the credit's own period, and
 * never after the credit expires (UCP 600 Art. 14 c, 6 d). The date of shipment is the transport document's; before it
 * is in, the last day is the credit's own expiry. Nothing is worked out from the day the file plans to ship: the owner,
 * 15 November ("ship by 25 Dec and present the documents by 8 Dec" read backwards, the second day guessed from the plan).
 */
export function presentBy(st: Pick<State, "docs">, s: Shipment): string | undefined {
  const k = creditOf(st, s);
  if (!k) return undefined;
  const tr = TRANSPORT.map((t) => docOf(st, s, t)).find(Boolean);
  const shipped = tr ? shippedOn(tr) : undefined;
  const by = shipped ? addDays(shipped, k.presentationDays) : undefined;
  const last = by && k.expiry ? (kwDay(by) < kwDay(k.expiry) ? by : k.expiry) : by ?? k.expiry;
  // a last day on which the issuing bank is closed moves to its next banking day (UCP 600 Art. 29 a; ГК РФ ст. 193, a
  // term ending on a day off ends on the next working day); a credit available with a bank abroad keeps the day: that
  // bank's week isn't Sila's to know
  return last && !k.availableWith?.trim() ? bankOpenFrom(last) : last;
}
/** The day itself, or the first banking day after it where it falls on the deployment's weekend (home.ts). */
export function bankOpenFrom(iso: string): string {
  const dow = (x: number) => new Date(new Date(x).toLocaleString("en-US", { timeZone: HOME.timeZone })).getDay();
  let t = new Date(iso).getTime();
  while (HOME.weekend.includes(dow(t))) t += DAY;
  return new Date(t).toISOString();
}

/**
 * What a set for the bank calls for: the credit's list (what the checklist doesn't hold goes on the seller's list,
 * applyCredit), or, of what a credit or a collection usually lists, what the file asks for or holds (the seller's
 * insurance certificate under CIF and CIP): a presentation never waits for a document nobody is asked for.
 */
export const bankCalls = (st: Pick<State, "docs">, s: Shipment) => creditOf(st, s)?.calls
  // (a collection goes with the seller's documents as it sends them, the certificates an agency takes as originals among
  // them: the importer's bank releases them all against payment or acceptance)
  ?? [...bankDocsFor(s), ...(s.payment === "cad" ? ORIGINAL_CERTS : [])].filter((t) => s.checklist.some((i) => answers(t, i.type)) || s.docs.some((id) => !!st.docs[id] && answers(t, st.docs[id].type)));

/** The documents on the file that can go to a bank, each at its current version, those called for first. */
export function bankSetDocs(st: Pick<State, "docs">, s: Shipment): Doc[] {
  const all = Object.values(st.docs);
  const calls = bankCalls(st, s);
  const rank = (d: Doc) => { const i = calls.findIndex((t) => fits(t, d)); return i < 0 ? calls.length + BANK_TYPES.indexOf(d.type) : i; };
  return [...new Set([...s.checklist.map((i) => i.doc), ...s.docs])].map((id) => (id ? st.docs[id] : undefined))
    // (any document the credit calls for, as well as the usual ones: a call for one Sila doesn't list would otherwise never
    // be in, and the presentation never made)
    .filter((d): d is Doc => !!d && (BANK_TYPES.includes(d.type) || calls.some((t) => fits(t, d))) && !notForBank(d) && !all.some((x) => x.supersedes === d.id))
    .sort((x, y) => rank(x) - rank(y) || x.at.localeCompare(y.at));
}
/**
 * Each document the credit or the collection calls for, as it stands on the file: the checklist item that asks it, if
 * any, and the document that answers it, asked or added by its sender unasked (a bill of exchange under D/P). `in` once
 * it counts: checked where asked, on the file where added. One reading for every list and count of them (RUN-PLAN D183).
 */
export function callsOnFile(st: Pick<State, "docs">, s: Shipment): { type: DocType; item?: ChecklistItem; doc?: Doc; in: boolean }[] {
  return [...new Set(bankCalls(st, s))].map((type) => {
    const item = s.checklist.find((i) => !i.question && !i.askedBy && answers(type, i.type));
    const doc = item ? (item.doc ? st.docs[item.doc] : undefined) : bankSetDocs(st, s).find((d) => answers(type, d.type));
    return { type, ...(item ? { item } : {}), ...(doc ? { doc } : {}), in: item ? item.state === "checked" : !!doc };
  });
}
/** Picked to begin with: the documents called for. */
export const bankSetDefault = (st: Pick<State, "docs">, s: Shipment) => bankSetDocs(st, s).filter((d) => bankCalls(st, s).some((t) => fits(t, d))).map((d) => d.id);
/** What is called for and not among these documents. */
export const notIn = (st: Pick<State, "docs">, s: Shipment, ids: string[]) => bankCalls(st, s).filter((t) => !ids.some((id) => st.docs[id] && fits(t, st.docs[id])));

/**
 * The documents the credit or the collection calls for, once every one is in and confirmed (none waiting to be
 * corrected or confirmed by its sender): what goes to the buyer's bank as the presentation. None while any is missing.
 */
export function readyForBank(st: Pick<State, "docs">, s: Shipment): string[] | undefined {
  const docs = bankSetDefault(st, s);
  if (!docs.length || notIn(st, s, docs).length) return undefined;
  // a called document's line still with its sender (to correct, or to confirm what was read) holds it back
  // (a copy customs or an agency asked for is between them and the importer)
  if (s.checklist.some((i) => !i.question && bankCalls(st, s).some((t) => answers(t, i.type)) && i.state !== "checked")) return undefined;
  return docs;
}

/**
 * The presentation as it stands, once the documents are all in: what is presented, and what Sila's pre-check against
 * the credit found wrong with it, if anything (the seller then decides whether to present them as they are). The bank
 * examines the documents itself either way.
 */
export function presentation(st: Pick<State, "docs">, s: Shipment, at: string): { docs: string[]; held: TermRow[] } | undefined {
  const docs = readyForBank(st, s);
  if (!docs) return undefined;
  return { docs, held: againstTerms(st, s, { docs, at }).filter((r) => r.ok === false) };
}

/**
 * The presentation due on a file paid through the banks: the documents the credit (or the collection) calls for, all in,
 * and what Sila's pre-check found wrong with them. Nothing is due before the bank is named and (under a credit) the
 * credit is in, while a presentation waits for the bank's decision, or once the bank took the documents up. A set the
 * bank refused is due again once every document it sent back is corrected.
 */
export function presentationDue(st: Pick<State, "docs" | "orgs" | "bankSets">, s: Shipment, at: string) {
  if (s.cancelled || s.bankSettled || !(s.payment === "lc" ? creditConfirmed(st, s) : s.payment === "cad") || !s.bank || !st.orgs[s.bank]) return undefined;
  // a collection's documents go to the bank once it has taken the collection on (URC 522, Art. 1(c))
  if (s.payment === "cad" && collectingAnswer(s) !== "accepted") return undefined;
  // and with the seller's collection instruction: documents never go for collection without one (URC 522 Art. 4(a))
  if (s.payment === "cad" && !s.collectionTerms) return undefined;
  const p = presentation(st, s, at);
  if (!p) return undefined;
  const last = (st.bankSets ?? []).filter((x) => x.shipment === s.id && x.to === s.bank && !x.replacedBy && !x.declined).sort((x, y) => (x.presentedAt ?? "").localeCompare(y.presentedAt ?? "")).at(-1);
  if (last) {
    const acts = last.acts ?? [];
    if (acts.some((k) => k.kind === "complying" || k.kind === "released" || k.kind === "accepted" || k.kind === "presented" || k.kind === "paid")) return undefined;
    const refusal = [...acts].reverse().find((k) => k.kind === "discrepant");
    // with the bank, not refused: it is examining them; refused, it is presented again once what went back is corrected
    // (a refusal naming no document: once any of the set's documents was replaced by a corrected version)
    if (!refusal) return undefined;
    // refused with notice that the bank is returning the documents (UCP 600 Art. 16(c)(iii)(c)): they go again only once
    // it has sent them back, the originals with them
    if (refusal.disposal === "returning" && !acts.slice(acts.lastIndexOf(refusal) + 1).some((k) => k.kind === "returned")) return undefined;
    // (an eBL is corrected in place: amended by its issuer since it last went to this bank, it is the corrected one)
    const amended = (d: string) => {
      const steps = st.docs[d]?.ebl?.steps ?? [];
      let i = steps.length;
      while (i-- > 0 && steps[i].to !== last.to);
      return i >= 0 && steps.slice(i + 1).some((x) => x.kind === "amended");
    };
    if (refusal.docs?.length ? refusal.docs.some((d) => p.docs.includes(d) && !amended(d)) : p.docs.every((d) => last.docs.includes(d) && !amended(d))) return undefined;
  }
  return p;
}

/**
 * The documents against the credit's terms, as a bank examiner reads them: the amount, the shipment and presentation
 * dates (by the expiry, and within 21 days of shipment, UCP 600 Art. 14 c), the buyer named on the transport document,
 * and whether the documents agree with each other; under a collection, the documents it lists and the last two. `ok`
 * is null while a document is missing. Over a set for the bank (`set`), only its documents count, and it is presented
 * on the day it was made. A check for the parties before they present: the bank examines the documents itself.
 */
export type TermRow = { label: Bi; ok: boolean | null; detail: Bi; docs: string[];
  /** settled on the credit (an amendment: its amount, latest shipment date, expiry or presentation period), not by
   * correcting a document */
  credit?: true };
export function againstTerms(st: Pick<State, "docs"> & Partial<Pick<State, "orgs" | "shipments">>, s: Shipment, set?: { docs: string[]; at: string }): TermRow[] {
  const k = creditOf(st, s);
  if (!k && !set) return [];
  const fmt = (n: number) => fmtAmount(n, k?.currency ?? s.currency ?? "", "en");
  const pick = (t: DocType) => (set ? set.docs.map((id) => st.docs[id]).find((d) => d?.type === t) : docOf(st, s, t));
  const inv = pick("INV");
  const tr = TRANSPORT.map(pick).find(Boolean);
  const rows: TermRow[] = [];
  const lc = s.payment === "lc";
  const presented = set?.at;
  // everything the credit calls for (or a credit or a collection usually lists) is in the set
  if (set) {
    const gone = notIn(st, s, set.docs), n = bankCalls(st, s).length;
    rows.push({ label: b("Documents called for", "المستندات المطلوبة", "Требуемые документы"), ok: !gone.length,
      detail: gone.length ? renderBi(msg("bankRules.notInSet", { docs: { list: gone.map((t) => ({ docType: t })), join: "bare" } }), { s })
        : k?.calls ? renderBi(msg("bankRules.againstTerms.1", { n: { code: `${n}` }, ref: { code: `${k.ref}` } })) : renderBi(msg("bankRules.againstTerms.2", { n: { code: `${n}` } })), docs: [] });
  }
  // the amount: an invoice may not exceed the credit, and is made out in its currency (UCP 600 Art. 18 a)
  const ic = inv?.currency?.trim().toUpperCase() || s.currency;
  const others = lc ? drawnElsewhere(st, s) : [], drawn = others.filter((x) => x.amount > 0);
  const drawnSum = drawn.reduce((n, x) => n + x.amount, 0), drawnOn = listIn(drawn.map((x) => x.file), "en", { and: false });
  const left = k?.amount !== undefined ? Math.max(0, creditCeiling(k)! - drawnSum) : 0;
  if (k?.amount !== undefined) rows.push(!inv
    ? { label: b("Amount", "المبلغ", "Сумма"), ok: null, detail: b("Waiting for the invoice", "بانتظار الفاتورة", "Ожидается инвойс"), docs: [] }
    : ic !== k.currency
      ? { label: b("Amount", "المبلغ", "Сумма"), ok: false, detail: renderBi(msg("bankRules.amount.currency", { ic: { code: `${ic}` }, total: { code: fmt(inv.total ?? 0) }, cur: { code: `${k.currency}` } })), docs: [inv.id, k.doc] }
      : !drawn.length
      ? { label: b("Amount", "المبلغ", "Сумма"), ok: (inv.total ?? 0) <= creditCeiling(k)! + 0.005, detail: renderBi(msg("bankRules.amount.within", { ic: { code: `${ic}` }, total: { code: fmt(inv.total ?? 0) }, cur: { code: `${k.currency}` }, amount: { code: fmt(k.amount) }, tol: { code: k.tolerance ? `${k.tolerance}` : "" } })), docs: [inv.id, k.doc] }
      // (drawn on the importer's other files too: what they draw comes off it, partial shipments, UCP 600 Art. 31 a)
      : { label: b("Amount", "المبلغ", "Сумма"), ok: (inv.total ?? 0) <= left + 0.005,
        detail: renderBi(msg("bankRules.amount.drawn", { ic: { code: `${ic}` }, total: { code: fmt(inv.total ?? 0) }, cur: { code: `${k.currency}` }, amount: { code: fmt(k.amount) }, tol: { code: k.tolerance ? `${k.tolerance}` : "" },
          drawn: { code: fmt(drawnSum) }, on: { code: drawnOn }, left: { code: fmt(left) } })), docs: [inv.id, k.doc] });
  // a credit drawn on more than one file: one that allows partial shipments (field 43P; unstated, it does)
  if (lc && k && others.length) rows.push({ label: b("Partial shipments", "الشحن الجزئي", "Частичные отгрузки"), ok: k.partials,
    detail: k.partials ? renderBi(msg("bankRules.partials.allowed", { ref: { code: `${k.ref}` }, files: { list: others.map((x) => ({ code: x.file })), join: "bare" } }))
      : b(`${k.ref} doesn't allow partial shipments (field 43P), and is also drawn on ${listIn(others.map((x) => x.file), "en", { and: false })}`, `لا يجيز ${k.ref} الشحن الجزئي (الحقل 43P)، ويُسحب منه أيضاً على ${listIn(others.map((x) => x.file), "ar", { and: false })}`, `${k.ref} не допускает частичных отгрузок (поле 43P), но по нему также идут ${listIn(others.map((x) => x.file), "ru", { and: false })}`),
    docs: [k.doc], credit: true });
  if (lc && k?.latestShipment) rows.push(tr
    ? { label: b("Shipped in time", "الشحن في موعده", "Отгружено в срок"), ok: kwDay(shippedOn(tr)) <= kwDay(k.latestShipment), detail: renderBi(msg("bankRules.shipped.latest", { type: { docType: tr.type }, shipped: { date: shippedOn(tr) }, latest: { date: k.latestShipment } }), { s }), docs: [tr.id], credit: true }
    : { label: b("Shipped in time", "الشحن في موعده", "Отгружено в срок"), ok: null, detail: renderBi(msg("bankRules.shipped.waiting", { latest: { date: k.latestShipment } })), docs: [] });
  // the bill's freight under terms where the seller pays the carriage: prepaid, as the invoice's terms have it; a bill
  // marked freight collect there conflicts with the invoice and the credit (UCP 600 Art. 14(d))
  if (lc && k && tr && s.bl?.doc === tr.id && sellerCarries(s.incoterm)) {
    const rule = incotermOf(s.incoterm).rule, collect = s.bl.freight === "collect";
    rows.push({ label: b("Freight on the bill", "أجرة الشحن في سند الشحن", "Фрахт в коносаменте"), ok: !collect,
      detail: collect ? renderBi(msg("bankRules.againstTerms.3", { rule: { code: `${rule}` } }))
        : renderBi(msg("bankRules.againstTerms.4", { rule: { code: `${rule}` } })), docs: [tr.id], credit: true });
  }
  if (lc && k?.expiry) rows.push(presented
    ? { label: b("Presented before expiry", "التقديم قبل انتهاء الصلاحية", "Представлено до истечения срока"), ok: kwDay(presented) <= kwDay(k.expiry), detail: renderBi(msg("bankRules.expiry.presented", { at: { date: presented }, expiry: { date: k.expiry } })), docs: [], credit: true }
    : { label: b("Presented before expiry", "التقديم قبل انتهاء الصلاحية", "Представлено до истечения срока"), ok: null, detail: renderBi(msg("bankRules.expiry.only", { expiry: { date: k.expiry } })), docs: [] });
  // an eBL is presented electronically, which the bank takes only under a credit subject to eUCP (field 40E; eUCP 2.1 Art. e1)
  if (lc && k && s.billKind === "ebl") {
    const r = k.rules, ok = r ? /^EUCP/i.test(r) : null;
    rows.push({ label: b("Electronic presentation (eUCP)", "التقديم الإلكتروني (eUCP)", "Электронное представление (eUCP)"), ok,
      detail: !r ? renderBi(msg("bankRules.againstTerms.5", { ref: { code: `${k.ref}` } }))
        : ok ? fragment(msg("bankRules.againstTerms.6", { ref: { code: `${k.ref}` }, r: { code: `${r}` } }))
        : fragment(msg("bankRules.againstTerms.7", { ref: { code: `${k.ref}` }, r: { code: `${r}` } })),
      docs: tr ? [tr.id] : [], credit: true });
  }
  // bulk on a chartered vessel: a charter party bill of lading says it is subject to a charter party, which the banks
  // don't examine (UCP 600 Art. 22 a, b)
  if (lc && k && s.bulk && tr) rows.push({ label: b("Charter party", "مشارطة الإيجار", "Чартер"), ok: !!tr.charterParty,
    detail: tr.charterParty ? b(`The bill is subject to the charter party dated ${fmtDate(tr.charterParty, "en")}`, `سند الشحن خاضع لمشارطة الإيجار المؤرخة ${fmtDate(tr.charterParty, "ar")}`, `Коносамент подчинен чартеру от ${fmtDate(tr.charterParty, "ru")}`)
      : b("The bill doesn't state that it is subject to a charter party, as a charter party bill of lading must", "لا يذكر سند الشحن أنه خاضع لمشارطة إيجار، كما يجب أن يذكر سند الشحن الصادر بموجب مشارطة إيجار", "В коносаменте не указано, что он подчинен чартеру, как того требует чартерный коносамент"),
    docs: [tr.id] });
  // UCP 600 Art. 14 c: original transport documents are presented within 21 days of shipment, unless the credit sets another period
  if (lc && k && tr && presented) {
    const days = kwDays(presented, shippedOn(tr)), n = k.presentationDays;
    rows.push({ label: renderBi(msg("bankRules.period.label", { count: counted("day", n, "of") })), ok: days <= n,
      detail: renderBi(msg("bankRules.period.detail", { type: { docType: tr.type }, shipped: { date: shippedOn(tr) }, count: counted("day", days, "of") }), { s }), docs: [tr.id], credit: true });
  }
  // a document that states a credit's number states this credit's (UCP 600 Art. 14(d))
  const norm = (x: string) => x.replace(/[\s\-/]/g, "").toUpperCase();
  if (lc && k && inv?.creditRef?.trim()) {
    const same = norm(inv.creditRef) === norm(k.ref);
    rows.push({ label: b("Credit number on the invoice", "رقم الاعتماد في الفاتورة", "Номер аккредитива в инвойсе"), ok: same,
      detail: same ? renderBi(msg("bankRules.againstTerms.8", { ref: { code: `${k.ref}` } })) : renderBi(msg("bankRules.againstTerms.9", { creditRef: { code: `${inv.creditRef}` }, ref: { code: `${k.ref}` } })), docs: [inv.id, k.doc] });
  }
  // the invoice made out to the applicant, where it names its buyer (UCP 600 Art. 18(a)(ii))
  const buyer = lc && k ? madeOutTo(st, s, inv) : undefined;
  if (buyer && inv) rows.push({ label: b("Invoice made out to the applicant", "الفاتورة باسم طالب فتح الاعتماد", "Инвойс выписан на приказодателя"), ok: buyer.ok, detail: b(buyer.m.en.charAt(0).toUpperCase() + buyer.m.en.slice(1), buyer.m.ar, ruOf(buyer.m).charAt(0).toUpperCase() + ruOf(buyer.m).slice(1)), docs: [inv.id] });
  // the insurance against the credit: its currency, cover, date and voyage (UCP 600 Art. 28)
  const ins = set ? set.docs.map((id) => st.docs[id]).find((d) => d?.type === "INSCERT" || d?.type === "INSPOL") : insuranceDoc(st, s);
  if (lc && k && ins) {
    const parts = insuranceAgainst(s, ins, inv, tr, { currency: k.currency, cover: k.cover }), bad = parts.filter((x) => !x.ok), said = bad.length ? bad : parts;
    const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
    rows.push({ label: b("Insurance", "التأمين", "Страхование"), ok: parts.length ? !bad.length : null,
      detail: parts.length ? b(cap(said.map((x) => x.m.en).join("; ")), said.map((x) => x.m.ar).join("؛ "), cap(said.map((x) => ruOf(x.m)).join("; ")))
        : !inv?.total ? b("Waiting for the invoice", "بانتظار الفاتورة", "Ожидается инвойс") : b("The sum insured isn't given", "مبلغ التأمين غير مذكور", "Страховая сумма не указана"), docs: [ins.id] });
  }
  // the buyer must be the consignee (or notify party) on the transport document
  const consignee = s.checks.find((c) => c.key === CHECK.consignee);
  rows.push(set && !tr
    ? { label: b("Buyer on the transport document", "المشتري في مستند النقل", "Покупатель в транспортном документе"), ok: null, detail: b("No transport document in this set", "لا مستند نقل في هذه المجموعة", "В этом комплекте нет транспортного документа"), docs: [] }
    : { label: b("Buyer on the transport document", "المشتري في مستند النقل", "Покупатель в транспортном документе"), ok: consignee ? (consignee.state === "pending" ? null : consignee.state === "pass") : null, detail: consignee?.detail ?? b("Waiting for the transport document", "بانتظار مستند النقل", "Ожидается транспортный документ"), docs: consignee?.docs ?? [] });
  // the consignee the credit asks for (field 46A): the transport document made out as it says, which a bank checks first
  // (ISBP 821 E5, E6). Sila's warning before presenting: the seller decides, the bank examines (the owner, 5 November)
  if (lc && k?.consignee && tr) {
    const bank = st.orgs ? creditBank(st as Pick<State, "docs" | "orgs">, s) : undefined;
    const nm = (id?: string) => (id ? st.orgs?.[id]?.short : undefined);
    const bankName = nm(bank) ?? k.bank ?? b("the issuing bank", "البنك المصدر", "банк-эмитент"), imp = nm(s.importer) ?? b("the applicant", "طالب فتح الاعتماد", "приказодатель");
    const order = orderBill(tr, s) && (tr.ebl ? tr.ebl.form === "to_order" : s.bl?.doc === tr.id ? s.bl.toOrder !== false : true);
    const want = k.consignee === "order_issuing_bank" ? fragment(msg("bankRules.againstTerms.10", { bankName: { text: bankName } }))
      : k.consignee === "issuing_bank" ? fragment(msg("bankRules.againstTerms.11", { bankName: { text: bankName } }))
      : k.consignee === "order_shipper" ? b("made out to the shipper's order and endorsed", "لأمر الشاحن ومظهَّراً", "выписан приказу грузоотправителя и индоссирован") : fragment(msg("bankRules.againstTerms.11", { bankName: { text: imp } }));
    const ok = !tr.consignee ? null : k.consignee === "applicant" ? tr.consignee === s.importer
      : k.consignee === "order_shipper" ? tr.consignee === s.exporter && order
      : !bank ? null : tr.consignee === bank && (k.consignee !== "order_issuing_bank" || order);
    const named = nm(tr.consignee) ?? (tr.consignee ? b(tr.consignee, tr.consignee) : undefined);
    const has = named ? (order ? fragment(msg("bankRules.againstTerms.13", { named: { text: named } })) : fragment(msg("bankRules.againstTerms.11", { bankName: { text: named } }))) : undefined;
    const doc = docOn(s, tr.type);
    rows.push({ label: b("Consignee the credit asks for", "المرسل إليه الذي يطلبه الاعتماد", "Грузополучатель, требуемый аккредитивом"), ok,
      detail: ok ? renderBi(msg("bankRules.againstTerms.15", { want: { text: want }, ref: { code: `${k.ref}` } }))
        : ok === false ? b(`${k.ref} asks for the ${lowerFirst(doc.en)} ${want.en}; it is made out ${has?.en ?? ""}. The bank may refuse it: a corrected ${lowerFirst(doc.en)}, or an amendment to the credit, settles it`,
          `يطلب ${k.ref} أن يكون ${doc.ar} ${want.ar}، وهو صادر ${has?.ar ?? ""}. وقد يرفضه البنك، ويسوّي ذلك تصحيح ${doc.ar} أو تعديل الاعتماد`, `${k.ref} требует, чтобы документ «${ruOf(doc)}» был выписан: ${ruOf(want)}; он выписан: ${has ? ruOf(has) : ""}. Банк может его отклонить: это решается исправленным документом «${ruOf(doc)}» или изменением аккредитива`)
        : !tr.consignee ? fragment(msg("bankRules.againstTerms.16", { ref: { code: `${k.ref}` }, doc: { text: doc, noun: true }, want: { text: want } }))
        : fragment(msg("bankRules.againstTerms.17", { ref: { code: `${k.ref}` }, doc: { text: doc, noun: true }, want: { text: want } })), docs: [tr.id] });
  }
  // the documents agree with one another: Sila's own checks (over a set, those that touch its documents)
  const touches = (docs: string[]) => !set || docs.some((id) => set.docs.includes(id));
  // (the file's credit check is the rows above, said once)
  const fails = s.checks.filter((c) => c.state === "fail" && c.key !== CHECK.consignee && !meant(c).parties && touches(c.docs));
  const pending = s.checks.some((c) => c.state === "pending");
  rows.push({ label: b("Documents agree with each other", "اتساق المستندات فيما بينها", "Документы согласуются между собой"), ok: fails.length ? false : pending ? null : true,
    detail: fails.length ? { en: fails.map((c) => c.detail.en).join("; "), ar: fails.map((c) => c.detail.ar).join("؛ "), ru: fails.map((c) => ruOf(c.detail)).join("; ") } : pending ? b("Some checks wait for documents", "بعض الفحوصات بانتظار مستندات", "Некоторые проверки ждут документов") : b("Weights, packages, codes and arithmetic agree", "الأوزان والطرود والرموز والحسابات متطابقة", "Вес, места, коды и расчеты сходятся"),
    docs: [...new Set((fails.length ? fails : s.checks.filter((c) => c.key === CHECK.weights || c.key === CHECK.math)).flatMap((c) => c.docs))] });
  return rows;
}

/**
 * Who holds an active eBL, as practice says it of a bank: under a collection the banks hold the documents for the seller,
 * whose title they stay until released (URC 522); under a credit, the issuing bank that honoured them holds them until
 * the importer reimburses it (UCP 600 Art. 7, 13).
 */
export function heldBy(st: Pick<State, "orgs" | "bankSets">, s: Shipment, holder: string): Bi {
  const n = (id: string) => st.orgs[id]?.short ?? b(id, id), h = n(holder);
  if (st.orgs[holder]?.kind === "bank" && s.payment === "cad") return renderBi(msg("bankRules.heldBy.1", { h: { text: h }, exporter: { text: n(s.exporter) } }));
  if (st.orgs[holder]?.kind === "bank" && s.payment === "lc" && holder === s.bank
    && (st.bankSets ?? []).some((x) => x.shipment === s.id && x.to === holder && !x.replacedBy && x.acts?.some((a) => a.kind === "complying")))
    // (financed, it releases them against the trust receipt or the Murabaha sale, before it is repaid; B6, 8 November)
    return financedBy(s) ? renderBi(msg("bankRules.heldBy.2", { h: { text: h }, importer: { text: n(s.importer) } }))
      : renderBi(msg("bankRules.heldBy.3", { h: { text: h }, importer: { text: n(s.importer) } }));
  return renderBi(msg("ebl.eblTitleWords.1", { holder: { text: h } }));
}

/** What a bank records on a set presented to it, by what the file is paid under (the decision is the bank's). */
export const BANK_ACT: Record<BankActKind, { name: Bi; lc?: Bi; cad?: Bi; da?: Bi }> = {
  complying: { name: b("Complying presentation, honoured", "تقديم مطابق، تم الوفاء به", "Соответствующее представление, оплачено") },
  discrepant: { name: b("Discrepant, refused", "غير مطابق، مرفوض", "С расхождениями, отказано") },
  presented: { name: b("Presented to the importer for payment", "قُدّمت إلى المستورد للسداد", "Представлено импортеру для оплаты"), da: b("Presented to the importer for acceptance", "قُدّمت إلى المستورد للقبول", "Представлено импортеру для акцепта") },
  released: { name: b("Documents released to the importer", "أُفرج عن المستندات للمستورد", "Документы выданы импортеру"), cad: b("Paid, documents released to the importer", "سُدّدت وأُفرج عن المستندات للمستورد", "Оплачено, документы выданы импортеру") },
  accepted: { name: b("Draft accepted, documents released to the importer", "قُبلت الكمبيالة وأُفرج عن المستندات للمستورد", "Тратта акцептована, документы выданы импортеру") },
  unpaid: { name: b("Not paid by the importer", "لم يسدّد المستورد", "Импортер не оплатил"), da: b("Draft not accepted by the importer", "لم يقبل المستورد الكمبيالة", "Импортер не акцептовал тратту") },
  // (a credit's go back to the presenter, UCP 600 Art. 16; a collection's, unpaid, to the seller who sent them, URC 522 Art. 26)
  returned: { name: b("Documents returned to the presenter", "أُعيدت المستندات إلى مقدّمها", "Документы возвращены представившему"), cad: b("Documents returned to the seller", "أُعيدت المستندات إلى البائع", "Документы возвращены продавцу") },
  // (paid at maturity, or before it: the drawee may pay an accepted draft early)
  paid: { name: b("Draft paid", "سُدّدت الكمبيالة", "Тратта оплачена") },
  dishonoured: { name: b("Draft not paid at maturity", "لم تُسدَّد الكمبيالة في موعد استحقاقها", "Тратта не оплачена в срок") },
  remitted: { name: b("Proceeds remitted to the seller", "حُوّلت الحصيلة إلى البائع", "Выручка переведена продавцу") },
  delivered: { name: b("Released on the seller's instruction", "أُفرج عنها بتعليمات البائع", "Выдано по указанию продавца") },
};
/** A bank's act as the importer or the seller it names reads it: "documents released to you" (the bank's own record
 * keeps "to the importer"). The Arabic addresses the reader in the plural, as every screen does ("لم تسدّدوا": it read
 * "لم تسدّد", audit of 15 November). */
export const actTo = (name: Bi, reader?: "importer" | "seller"): Bi => {
  if (!reader) return name;
  const en = reader === "importer"
    ? name.en.replace(/ (to|by) the importer\b/g, " $1 you")
    : name.en.replace(/ to the seller\b/g, " to you").replace(/the seller's instruction/g, "your instruction");
  const ar = reader === "importer"
    ? name.ar.replace("لم يسدّد المستورد", "لم تسدّدوا").replace("لم يقبل المستورد", "لم تقبلوا").replace("إلى المستورد", "إليكم").replace("للمستورد", "إليكم")
    : name.ar.replace("إلى البائع", "إليكم").replace("بتعليمات البائع", "بتعليماتكم");
  const ru = reader === "importer" ? (name.ru ?? name.en).replace(/импортеру\b/g, "вам").replace(/импортер\b/g, "вы") : (name.ru ?? name.en).replace(/продавцу\b/g, "вам");
  return { en, ar, ru };
};
/** What a refusing bank does with the documents, as its notice states it (UCP 600 Art. 16 c iii). */
export const DISPOSAL: Record<Disposal, Bi> = {
  holding: b("Holding the documents pending further instructions from the presenter", "يحتفظ بالمستندات بانتظار تعليمات مقدّمها", "Документы держатся до дальнейших указаний представившего"),
  waiver: b("Holding the documents until the applicant waives the discrepancies and the bank accepts the waiver", "يحتفظ بالمستندات حتى يتنازل طالب الاعتماد عن أوجه عدم المطابقة ويقبل البنك التنازل", "Документы держатся, пока приказодатель не откажется от возражений по расхождениям и банк не примет отказ"),
  returning: b("Returning the documents", "يعيد المستندات", "Возвращает документы"),
  instructions: b("Acting on instructions received earlier from the presenter", "يتصرف وفق تعليمات سابقة من مقدّمها", "Действует по ранее полученным указаниям представившего"),
};
/** What a collecting bank says of a document it didn't receive as the collection instruction lists it (URC 522 Art. 12(a)). */
export const SHORT: Record<Short, Bi> = {
  missing: b("Missing", "ناقص", "Отсутствует"),
  other: b("Other than listed", "غير ما تذكره التعليمات", "Не тот, что указан"),
};
/** A collecting bank's advice on what it received (URC 522 Art. 12(a)): each document it names is of this set, and one
 * other than listed says how, in the bank's own words ("2 of the 3 original bills of lading"), so the seller knows what to
 * send and the importer what it is asked to accept against (manual run E6, file D). The action and its button read it. */
export const shortAdviceOk = (docs: readonly string[], short: readonly { doc: string; how: Short; note?: string }[]) =>
  short.every((x) => docs.includes(x.doc) && SHORTS.includes(x.how) && (x.how !== "other" || !!x.note?.trim()));
/** The documents the bank advised missing or other than listed, still to send it: while it holds the documents. */
export const shortOwed = (set: Pick<BankSet, "short" | "acts" | "replacedBy" | "declined">) => !!set.short?.docs.length && !set.short.sent && !set.replacedBy && !set.declined
  && !(set.acts ?? []).some((x) => x.kind === "released" || x.kind === "accepted" || x.kind === "returned" || x.kind === "delivered");
/** Sent by the seller: for the bank to record received. */
export const shortDue = (set: Pick<BankSet, "short">) => !!set.short?.sent && !set.short.in;
/** The documents the bank advised of, each with what it said ("commercial invoice INV-1 (missing)"), or, once sent, as named. */
export function shortList(st: Pick<State, "docs">, s: Shipment, set: Pick<BankSet, "short">, said = true): Bi {
  // (with how it differs, in the bank's words: "bill of lading BL-1 (other than listed: 2 of the 3 original bills)")
  const each = (set.short?.docs ?? []).map((x) => ({ d: st.docs[x.doc], how: SHORT[x.how], note: x.note?.trim() ? `: ${x.note.trim()}` : "" }));
  return b(listIn(each.map(({ d, how, note }, i) => `${i ? lowerFirst(docOn(s, d?.type ?? "OTHER").en) : docOn(s, d?.type ?? "OTHER").en}${d?.number ? ` ${d.number}` : ""}${said ? ` (${lowerFirst(how.en)}${note})` : ""}`), "en", { and: false }),
    listIn(each.map(({ d, how, note }) => `${docOn(s, d?.type ?? "OTHER").ar}${d?.number ? ` ${d.number}` : ""}${said ? ` (${how.ar}${note})` : ""}`), "ar", { and: false }), listIn(each.map(({ d, how, note }, i) => `${i ? lowerFirst(ruOf(docOn(s, d?.type ?? "OTHER"))) : ruOf(docOn(s, d?.type ?? "OTHER"))}${d?.number ? ` ${d.number}` : ""}${said ? ` (${lowerFirst(ruOf(how))}${note})` : ""}`), "ru", { and: false }));
}
/**
 * What the importer is asked to answer on the documents its bank holds for it: under a collection, to pay (or accept the
 * draft) or say why not (URC 522 Art. 26); under a credit whose documents comply, to settle with its bank, which honoured
 * them (UCP 600 Art. 7, 13); against acceptance, the accepted draft's payment when it falls due. Nothing once it said it pays.
 */
export type ImporterAsk = "pay" | "accept" | "settle" | "maturity";
export function importerAsk(s: Pick<Shipment, "payment" | "collection" | "bank">, set: Pick<BankSet, "to" | "replacedBy" | "acts" | "drawee" | "atMaturity"> & { instruction?: BankSet["instruction"] }): ImporterAsk | undefined {
  if (!set.to || set.to !== s.bank || set.replacedBy) return undefined;
  const last = set.acts?.at(-1);
  if (s.payment === "lc") return last?.kind === "complying" && !set.drawee?.pay ? "settle" : undefined;
  if (s.payment !== "cad") return undefined;
  if (last?.kind === "presented" || last?.kind === "unpaid") return set.drawee?.pay ? undefined : s.collection === "da" ? "accept" : "pay";
  if (last?.kind === "accepted" && s.collection === "da") return set.atMaturity?.pay ? undefined : "maturity";
  // unpaid at maturity, the accepted draft held on the seller's instruction while the importer may still pay it (URC 522
  // Art. 26(c)(iii)): it pays it at the bank and marks it paid, as it would have when it fell due
  if (last?.kind === "dishonoured" && unpaidInstruction(set)?.kind === "hold") return set.atMaturity?.pay && set.atMaturity.at >= last.at ? undefined : "maturity";
  return undefined;
}
/** The draft's maturity from its tenor in the seller's instruction: days after sight (the day it is accepted) or after the
 * transport document's date. */
export function maturityFrom(st: Pick<State, "docs">, s: Shipment, acceptedAt: string): string | undefined {
  const t = s.collectionTerms?.tenor;
  if (!t) return undefined;
  const from = t.from === "bl" ? TRANSPORT.map((x) => docOf(st, s, x)).find(Boolean)?.date : acceptedAt;
  return from ? addDays(from, t.days) : undefined;
}
/** What the tenor in the seller's instruction gives for a draft accepted at `at`, where the maturity the bank gives
 * differs from it: flagged as it signs (actions.ts acceptedMaturity), and shown to it under the date before it does (B3,
 * 8 Nov: it was only written in the history afterwards). The bank types the date itself; nothing is filled in for it. */
export function maturityDiffers(st: Pick<State, "docs">, s: Shipment, maturity: string, at: string): Bi | undefined {
  const due = maturityFrom(st, s, at);
  return due && kwDay(due) !== kwDay(maturity) ? renderBi(msg("bankRules.maturityDiffers.1", { due: { date: due } })) : undefined;
}
/** The tenor in words: "60 days after sight". */
export const tenorText = (t: { days: number; from: "sight" | "bl" }): Bi => renderBi(msg("bankRules.tenor", { count: counted("day", t.days), from: { key: t.from } }));
/** A bank's own reference, where it gave one (it is optional): " (QB-12)", or nothing. */
export const refIn = (ref?: string) => (ref?.trim() ? ` (${ref.trim()})` : "");
/** The accepted draft's maturity date, once the bank recorded the acceptance. */
export const maturityOf = (set: Pick<BankSet, "acts">) => set.acts?.find((x) => x.kind === "accepted")?.maturity;

/** What a collection asks the importer to pay: the draft's amount, else the invoice's, as the documents in the set state
 * it; or the amount the seller's new terms ask, once it gave them. */
export function collectionDue(st: Pick<State, "docs">, set: Pick<BankSet, "docs"> & { amended?: BankSet["amended"]; advice?: BankSet["advice"] }): string {
  // the bank's advice states what it asks; before it, what the documents (or the seller's new terms) ask
  if (set.advice) return money(set.advice.currency, set.advice.amount);
  const docs = set.docs.map((id) => st.docs[id]).filter((d): d is Doc => !!d && d.total !== undefined);
  const d = docs.find((x) => x.type === "BOE") ?? docs.find((x) => x.type === "INV");
  const total = set.amended?.amount ?? d?.total;
  return total !== undefined ? fmtMoney(total, d?.currency, "en") : "";
}
export const money = (currency: string, n: number) => fmtMoney(n, currency, "en");
/** The bank's request to the importer, as practice names it: for payment, or (against acceptance) for acceptance of the draft. */
/**
 * What the importer's bank sends it on the documents, as the bank names it: its request for payment (or for acceptance of
 * the draft). Under a credit the bank finances, the document the importer signs instead: the Murabaha contract by which
 * the bank sells it the goods (AAOIFI SS 8, 4/1), or the trust receipt it releases the documents against.
 */
/**
 * The financing the bank granted, where it changes what the bank sends and what the importer does: under a credit, or
 * a collection against payment (the payments financing is asked under). The bank pays for the documents, and the
 * importer signs its trust receipt, or agrees its Murabaha sale, instead of paying.
 */
export const financedBy = (s: Pick<Shipment, "payment" | "collection"> & Partial<Pick<Shipment, "financing">>) =>
  (s.payment === "lc" || (s.payment === "cad" && s.collection !== "da")) && s.financing?.answer?.granted ? s.financing.kind : undefined;
export const requestName = (s: Pick<Shipment, "payment" | "collection"> & Partial<Pick<Shipment, "financing">>): Bi => {
  const fin = financedBy(s);
  return fin === "murabaha" ? b("Murabaha contract", "عقد المرابحة", "Договор мурабахи") : fin === "trust_receipt" ? b("trust receipt", "إيصال الأمانة", "сохранная расписка")
    : s.payment === "cad" && s.collection === "da" ? b("request for acceptance", "طلب القبول", "требование об акцепте") : b("request for payment", "طلب السداد", "требование об оплате");
};
/**
 * The day a bank's request asks to pay or accept by, as the request prints it: said as passed once it has, never
 * refused (the owner, 31 October: a past day is flagged, no judgement for the parties). " by 23 Oct 2026".
 */
export const payByOf = (iso?: string): Bi => !iso ? b("", "") : kwDay(iso) < kwDay(nowIso())
  ? edged(fragment(msg("bankRules.payByOf.1", { iso: { date: iso } })), " ", "")
  : edged(fragment(msg("lead.planOf.785", { dueAt: { date: iso } })), " ", "");
/** What the bank's request asks, in one line: "USD 50,000". */
export const adviceTotal = (a: Advice): string => money(a.currency, a.amount);
/** The advice in one sentence, for the importer: what it asks, by when, and that it is paid through the bank itself (in
 * Arabic, in the plural of respect, as Sila addresses every reader). */
export function adviceLine(a: Advice, bank: Bi): Bi {
  const by = payByOf(a.payBy);
  return renderBi(msg("bankRules.adviceLine.1", { adviceTotal: { code: `${adviceTotal(a)}` }, by: { text: by }, bank: { text: bank } }));
}

/**
 * A collection's ask against the invoices it is for (the owner, 8 November, Y7: a draft and the bank's request for USD
 * 29,600 on an invoice of USD 29,800 went through unremarked): the bank's request, else the draft, for another amount
 * than the set's invoices total, in their currency. A note for the importer and the seller, never a check: a collecting
 * bank examines no amounts (URC 522 Art. 12), and a draft below the invoice can be right (a part paid in advance, a
 * discount) or a slip, which only the parties can say. The seller's new terms ask their own amount, so none then.
 */
export function askVsInvoice(st: Pick<State, "docs">, s: Pick<Shipment, "collectionTerms">, set: Pick<BankSet, "docs"> & { amended?: BankSet["amended"]; advice?: BankSet["advice"] }): { asked: string; invoiced: string } | undefined {
  if (set.amended) return undefined;
  const docs = set.docs.map((id) => st.docs[id]).filter((d): d is Doc => !!d);
  const invs = docs.filter((d) => d.type === "INV" && d.total !== undefined);
  const cur = (invs[0]?.currency ?? "").trim().toUpperCase();
  if (!invs.length || !cur || invs.some((d) => (d.currency ?? "").trim().toUpperCase() !== cur)) return undefined;
  const invoiced = invs.reduce((n, d) => n + d.total!, 0);
  const draft = docs.find((d) => d.type === "BOE" && d.total !== undefined);
  const ask = set.advice ? { currency: set.advice.currency, amount: set.advice.amount } : draft ? { currency: draft.currency ?? cur, amount: draft.total! } : undefined;
  if (!ask || ask.currency.trim().toUpperCase() !== cur || Math.abs(ask.amount - invoiced) < 0.005) return undefined;
  // more than the invoice where the charges are the importer's: the bank's charges, which its request states, not a
  // difference to settle with the seller (manual run E6, F5)
  if (set.advice && ask.amount > invoiced && chargesOnImporter(s, set)) return undefined;
  return { asked: money(cur, ask.amount), invoiced: money(cur, invoiced) };
}

/** The document the amount asked comes from: the draft, else the invoice. */
export function dueFrom(st: Pick<State, "docs">, set: Pick<BankSet, "docs">): Doc | undefined {
  const docs = set.docs.map((id) => st.docs[id]).filter((d): d is Doc => !!d && d.total !== undefined);
  return docs.find((x) => x.type === "BOE") ?? docs.find((x) => x.type === "INV");
}
/** Without the seller's instruction this many days after the bank's advice that its documents went unpaid, the bank may
 * return them to it (URC 522 Art. 26(c)(iii)). */
export const UNPAID_WAIT_DAYS = 60;
/** The bank's latest advice that the importer didn't pay (or accept), or didn't pay the accepted draft at maturity. */
export const unpaidAdvice = (set: Pick<BankSet, "acts">) => [...(set.acts ?? [])].reverse().find((x) => x.kind === "unpaid" || x.kind === "dishonoured");
/** The seller's instruction given since that advice, if any (URC 522 Art. 26(c)(iii)). */
/** What the seller's instruction on unpaid documents asks, once it answers the bank's advice (none: undefined). */
export const unpaidInstructionKind = (set: Pick<BankSet, "acts" | "instruction">) => unpaidInstruction(set)?.kind;
export function unpaidInstruction(set: Pick<BankSet, "acts" | "instruction">) {
  const advised = unpaidAdvice(set);
  if (!advised || !set.instruction) return undefined;
  // (by the order of the bank's acts: one given before the advice, at the same moment, answers an earlier one; an
  // instruction recorded before the order was kept, by its time)
  const given = set.instruction.after !== undefined ? set.instruction.after > set.acts!.lastIndexOf(advised) : set.instruction.at >= advised.at;
  return given ? set.instruction : undefined;
}
/** An amount in the currency the documents ask it in: "USD 45,000". */
export const inDue = (st: Pick<State, "docs">, set: Pick<BankSet, "docs">, n: number) => fmtMoney(n, dueFrom(st, set)?.currency, "en");
/**
 * The seller's instruction on unpaid documents, in words, as the bank acts on it: "present the documents again for
 * USD 45,000", "release the documents and the goods consigned to it to Gulf Foods, against payment of USD 40,000".
 */
export function instructionWhat(st: Pick<State, "docs">, s: Pick<Shipment, "bankHold">, set: Pick<BankSet, "docs" | "acts" | "to">, ins: NonNullable<BankSet["instruction"]>): Bi {
  const dishonoured = unpaidAdvice(set)?.kind === "dishonoured", goods = !!s.bankHold && s.bankHold.bank === set.to;
  const amt = ins.amount !== undefined ? inDue(st, set, ins.amount) : "", against = ins.against !== undefined ? inDue(st, set, ins.against) : "";
  switch (ins.kind) {
    case "hold": return dishonoured ? b("hold the accepted draft while the importer may still pay it", "الاحتفاظ بالكمبيالة المقبولة ما دام المستورد قد يسدّدها", "держать акцептованную тратту, пока импортер еще может ее оплатить") : b("hold the documents while the importer may still pay", "الاحتفاظ بالمستندات ما دام المستورد قد يسدّد", "держать документы, пока импортер еще может заплатить");
    case "return": return dishonoured ? b("return the accepted draft", "إعادة الكمبيالة المقبولة", "вернуть акцептованную тратту") : b("return the documents", "إعادة المستندات", "вернуть документы");
    case "protest": return dishonoured ? b("have the accepted draft protested and return it", "الاحتجاج على الكمبيالة المقبولة وإعادتها", "опротестовать акцептованную тратту и вернуть ее") : b("have the draft protested and return the documents", "الاحتجاج على الكمبيالة وإعادة المستندات", "опротестовать тратту и вернуть документы");
    case "amend": return fragment(msg("bankRules.instructionWhat.2", { amt: { key: amt ? "yes" : "no" }, waiveCharges: { key: ins.waiveCharges ? "yes" : "no" }, amt2: { code: amt ? `${amt}` : "" }, waiveCharges2: { key: ins.waiveCharges ? "yes" : "no" } }));
    case "deliver": return fragment(msg("bankRules.instructionWhat.3", { against: { key: against ? "yes" : "no" }, goods: { key: goods ? "yes" : "no" }, to: { code: `${ins.to}` }, against2: { code: `${against}` } }));
  }
}
/** The seller's instruction on goods consigned to the bank, once its collection ended unpaid, as the bank acts on it
 * (actions.ts instructBankOnGoods). */
export const goodsInstructionWhat = (ins: { kind: "release" | "keep"; to?: string }): Bi => ins.kind === "release"
  ? fragment(msg("bankRules.instructionWhat.1", { to: { code: `${ins.to}` } }))
  : b("keep the goods consigned to it at the seller's disposal", "الاحتفاظ بالبضاعة المرسلة إليه تحت تصرّف البائع", "держать отгруженный на его имя товар в распоряжении продавца");
/** The day after which, without the seller's instruction, the bank may return the documents. */
export const returnFreeFrom = (set: Pick<BankSet, "acts">) => { const a = unpaidAdvice(set); return a ? addDays(a.at, UNPAID_WAIT_DAYS) : undefined; };
export const actName = (s: Pick<Shipment, "payment" | "collection">, k: BankActKind, acts?: { kind: BankActKind; protested?: true }[],
  // (returned protested: as recorded, or, before it is, as the seller called for it: protestOnReturn)
  protest = !!acts?.some((x) => x.kind === "returned" && x.protested)): Bi =>
  // honoured after a refusal: on the applicant's waiver, which the bank accepted (UCP 600 Art. 16 (b))
  k === "complying" && s.payment === "lc" && acts?.some((x) => x.kind === "discrepant") ? b("Honoured on the applicant's waiver", "سُدّدت بناءً على تنازل طالب الاعتماد", "Оплачено после отказа приказодателя от возражений")
    // unpaid at maturity, what goes back is the accepted draft: the documents went to the drawee on its acceptance (URC 522 Art. 7)
    : k === "returned" && acts?.some((x) => x.kind === "dishonoured") ? protest ? b("Accepted draft protested and returned to the seller", "احتُجّ على الكمبيالة المقبولة وأُعيدت إلى البائع", "Акцептованная тратта опротестована и возвращена продавцу") : b("Accepted draft returned to the seller", "أُعيدت الكمبيالة المقبولة إلى البائع", "Акцептованная тратта возвращена продавцу")
    // (the draft protested as the seller instructed, then the documents returned: URC 522 Art. 24)
    : k === "returned" && protest && s.payment === "cad" ? b("Draft protested, documents returned to the seller", "احتُجّ على الكمبيالة وأُعيدت المستندات إلى البائع", "Тратта опротестована, документы возвращены продавцу")
    : (s.payment === "cad" ? (s.collection === "da" ? BANK_ACT[k].da : undefined) ?? BANK_ACT[k].cad : BANK_ACT[k].lc) ?? BANK_ACT[k].name;

/** What the seller calls for once its documents go unpaid (or the draft unaccepted), or its accepted draft unpaid at
 * maturity: its instruction to the bank since, else its collection instruction's (URC 522 Art. 24, 26). */
export function unpaidCalls(s: { collectionTerms?: Shipment["collectionTerms"] }, set: Pick<BankSet, "acts" | "instruction">) {
  return unpaidInstruction(set)?.kind ?? (set.acts?.some((x) => x.kind === "dishonoured") && s.collectionTerms?.protest ? "protest" : s.collectionTerms?.onUnpaid);
}
/** A collection's documents (or accepted draft) returned where the seller called for the draft to be protested first. */
export const protestOnReturn = (s: Pick<Shipment, "payment"> & { collectionTerms?: Shipment["collectionTerms"] }, set: Pick<BankSet, "acts" | "instruction">) =>
  s.payment === "cad" && unpaidCalls(s, set) === "protest";

/**
 * What the bank a set was presented to may record next. A credit's documents are examined: honoured and released, or
 * refused, then honoured and released (once the applicant waives the discrepancies, at the bank's discretion) or
 * returned to the presenter (UCP 600 Art. 14–16). A collection's are presented to the drawee, then released against payment, or
 * against acceptance of the draft, which is then paid or not at maturity; unpaid or unaccepted, they may still be
 * taken up, or are returned (URC 522 Art. 4–7, 26). Nothing is recorded on a set the seller replaced with a corrected one.
 */
/**
 * What a bank's record form starts on (bank-acts.tsx RecordAct): nothing where the act is the bank's own decision among
 * several, its examination of a presentation (honour or refuse, UCP 600 Arts. 14-16) or what follows a refusal or an
 * unpaid collection; the one act it can record otherwise.
 */
/**
 * Whether the importer bears the collection charges on this presentation: the seller's instruction puts them on it, and
 * the seller didn't waive them when the documents went unpaid (URC 522, Art. 21). The bank's request then adds them,
 * and it remits the proceeds in full; otherwise it remits less its charges. The one rule every party's words read
 * (manual run E6, F18: the importer was still told the charges were its after the seller waived them).
 */
export function chargesOnImporter(s: Pick<Shipment, "collectionTerms">, set?: Pick<BankSet, "amended">): boolean {
  return s.collectionTerms?.charges === "drawee" && !set?.amended?.waiveCharges;
}

/**
 * The act a bank's record form starts on: the one act it can record, or none where it has more than one to choose
 * from. Every choice among them is the bank's own decision (honour or refuse, paid or not paid, accepted or not, the
 * draft paid or dishonoured, released or returned), taken in its own system: none is chosen for it, not from the
 * importer's word either (the owner, 7 November; manual run E6, F6 and F7: "Paid, documents released" was chosen on the
 * set page after the importer refused, and the importer's refusal on the file page).
 */
export function presetAct(acts: BankActKind[]): BankActKind | undefined {
  return presetOf(acts);
}
/** What a party's choice starts on: the one option there is, else none. A choice among several is the party's own: the
 * bank's acts above, the seller's instruction once its collection went unpaid, the party it releases to (manual run E6,
 * F17: "Hold the documents" chosen for the seller, and the importer as the party to release to). */
export function presetOf<T>(options: readonly T[]): T | undefined {
  return options.length === 1 ? options[0] : undefined;
}
/** The instructions a seller may give its collecting bank once the collection went unpaid (URC 522 Art. 26(c)), and
 * the one its form starts on: hold, present again on new terms, release to a party it names, return, protest where
 * there is a draft; after a dishonoured accepted draft, only hold, protest or return. */
export function instructionChoices(st: Pick<State, "docs">, set: Pick<BankSet, "acts" | "docs">): { kinds: UnpaidInstruction[]; start: UnpaidInstruction | undefined } {
  const dishonoured = unpaidAdvice(set)?.kind === "dishonoured";
  const draft = dishonoured || set.docs.some((id) => st.docs[id]?.type === "BOE");
  const kinds: UnpaidInstruction[] = dishonoured ? ["hold", "protest", "return"] : ["hold", "amend", "deliver", "return", ...(draft ? ["protest" as const] : [])];
  return { kinds, start: presetOf(kinds) };
}

export function nextActs(s: Pick<Shipment, "payment" | "collection"> & { collectionTerms?: Shipment["collectionTerms"] }, set: Pick<BankSet, "id" | "shipment" | "to" | "acts" | "replacedBy" | "presentedAt" | "declined" | "received"> & { instruction?: BankSet["instruction"]; waiver?: BankSet["waiver"] }, all: Pick<BankSet, "id" | "shipment" | "to" | "presentedAt">[] = [], at = nowIso()): BankActKind[] {
  // a set a later one was presented in place of is closed (sets presented before `replacedBy` was kept, too), and so is
  // one the bank declined the collection of
  const later = all.some((x) => x.id !== set.id && x.shipment === set.shipment && x.to === set.to && (x.presentedAt ?? "") > (set.presentedAt ?? ""));
  if (!set.to || set.replacedBy || set.declined || later) return [];
  const done = (set.acts ?? []).map((x) => x.kind);
  // refused with notice that the documents are being returned, they go back: no release after it (UCP 600 Art. 16(c)(iii)(c))
  const returning = (set.acts ?? []).some((x) => x.kind === "discrepant" && x.disposal === "returning");
  // nothing is examined or presented before the bank holds the originals (UCP 600 Art. 14(b), URC 522 Art. 6)
  if (!done.length && !set.received) return [];
  if (s.payment === "lc") {
    if (done.some((k) => k === "released" || k === "returned")) return [];
    if (!done.length) return ["complying", "discrepant"];
    // honoured (complying, or on the applicant's waiver): the documents go to the applicant as it reimburses the bank
    if (done.includes("complying")) return ["released"];
    if (returning) return ["returned"];
    // refused and held: the bank honours on the applicant's waiver if it accepts it (given in Sila, or to the bank itself),
    // the applicant then settling before the documents are released, or returns them; once the applicant said it doesn't
    // waive, only the return is left (Art. 16 (b), (c)(iii)). Refused documents are never released without honouring
    return set.waiver && !set.waiver.waive ? ["returned"] : ["complying", "returned"];
  }
  if (s.payment === "cad") {
    if (done.some((k) => k === "remitted" || k === "returned")) return [];
    // paid (against payment, or the accepted draft at maturity): the proceeds go to the seller without delay (URC 522, Art. 16)
    if (done.includes("paid") || done.includes("released")) return ["remitted"];
    // released to another party on the seller's instruction: against payment, the proceeds follow; free of it, it ends
    if (done.includes("delivered")) return set.instruction?.kind === "deliver" && set.instruction.against ? ["remitted"] : [];
    // dishonoured at maturity: the accepted draft goes back to the seller, protested where it instructed; while the
    // bank still holds it, the importer may pay it late (URC 522 Art. 24, 26)
    if (done.includes("dishonoured")) return ["paid", "returned"];
    if (!done.length) return ["presented"];
    // against acceptance: the accepted draft is paid, early or at its maturity, and dishonoured only if unpaid then
    if (done.includes("accepted")) { const m = maturityOf(set); return !m || kwDay(at) >= kwDay(m) ? ["paid", "dishonoured"] : ["paid"]; }
    const take = s.collection === "da" ? "accepted" as const : "released" as const;
    if (done.at(-1) !== "unpaid") return [take, "unpaid"];
    // unpaid: the bank holds the documents for the seller's instruction (the importer may still pay), and acts on it:
    // presents them again on the new terms, releases them to the party it names, or returns them (protesting the
    // draft where it says so). Without an instruction within 60 days of its advice, it may return them (Art. 26(c)(iii))
    const ins = unpaidInstruction(set), standing = s.collectionTerms?.onUnpaid;
    const free = returnFreeFrom(set), lapsed = !!free && kwDay(at) >= kwDay(free);
    const back = ins ? ins.kind === "return" || ins.kind === "protest" : standing === "return" || standing === "protest" || lapsed;
    return [take, ...(ins?.kind === "amend" ? ["presented" as const] : []), ...(ins?.kind === "deliver" ? ["delivered" as const] : []), ...(back ? ["returned" as const] : [])];
  }
  return [];
}

/**
 * Whether the importer's bank sends its advice on a set now: under a collection, as it presents the documents to the
 * importer (or presents them again, on the seller's new terms); under a credit, once it took them as complying. A new
 * advice takes the last one's place while the importer hasn't answered it.
 */
export function adviceDue(s: Shipment, set: BankSet, all: BankSet[] = []): boolean {
  if (!set.to || set.to !== s.bank || set.replacedBy || set.declined) return false;
  if (s.payment === "cad" && nextActs(s, set, all).includes("presented")) return true;
  const ask = importerAsk(s, set);
  return (ask === "pay" || ask === "accept" || ask === "settle") && !set.drawee;
}

/**
 * The number of the Murabaha contract the file's bank uploaded (its advice under Murabaha): the reference its sale to
 * the importer is recorded under, so neither the bank nor the importer types it again (manual run 19).
 */
export function murabahaContractRef(st: { bankSets?: Pick<BankSet, "shipment" | "to" | "replacedBy" | "advice">[] }, s: Pick<Shipment, "id" | "bank" | "financing">): string | undefined {
  if (s.financing?.kind !== "murabaha") return undefined;
  return (st.bankSets ?? []).filter((x) => x.shipment === s.id && x.to === s.bank && !x.replacedBy && x.advice?.ref).at(-1)?.advice?.ref;
}

/**
 * The importer's bank holding the documents the goods are cleared with: under a collection the collecting bank hands
 * them to the importer against payment, or against acceptance of the draft (URC 522 Art. 7); under a credit the issuing
 * bank releases them to the applicant once it has settled. The broker declares from them, so the declaration is
 * approved, and the broker told the file is ready, once the bank has released them. Paid through the banks, they come
 * through a bank before one is named, or after the one named declined (`bank` absent then). Undefined where no bank
 * stands between (paid otherwise) and once released (by the bank, or recorded by the importer where the bank isn't on
 * Sila); `ended`, where the bank sent them elsewhere.
 */
export function docsWithBank(st: { bankSets?: Pick<BankSet, "shipment" | "to" | "acts" | "instruction">[] }, s: Pick<Shipment, "id" | "payment" | "collection" | "bank" | "collecting" | "bankSettled" | "bankDocs" | "bankRelease">):
  { bank?: string; ask: "pay" | "accept" | "settle"; ended?: "returned" | "delivered" } | undefined {
  if (s.payment !== "cad" && s.payment !== "lc") return undefined;
  // a bank not on Sila released them in its own system: the importer recorded it under the bank's reference
  if (s.bankRelease) return undefined;
  // (worked out where the bank's records are seen, for a party that doesn't see them)
  if (s.bankDocs !== undefined) return s.bankDocs ? { ...(s.bank ? { bank: s.bank } : {}), ...s.bankDocs } : undefined;
  if (s.payment === "lc" && s.bankSettled) return undefined;
  const ask = s.payment === "lc" ? "settle" as const : s.collection === "da" ? "accept" as const : "pay" as const;
  if (!s.bank || (s.payment === "cad" && s.collecting?.org === s.bank && s.collecting.answer === "declined")) return { ask };
  const sets = (st.bankSets ?? []).filter((x) => x.shipment === s.id && x.to === s.bank), acts = sets.flatMap((x) => x.acts ?? []).map((a) => a.kind);
  // (paid, accepted, or released to the importer itself on the seller's instruction: it has them; money.ts)
  if (sets.some((x) => releasedToImporter(x))) return undefined;
  const ended = acts.includes("delivered") ? "delivered" as const : acts.includes("returned") ? "returned" as const : undefined;
  return { bank: s.bank, ask, ...(ended ? { ended } : {}) };
}

/** Whether a set is before its bank: the originals to receive, or its next act to record. */
export function bankOpen(s: Parameters<typeof nextActs>[0], set: Parameters<typeof nextActs>[1], all: Parameters<typeof nextActs>[2] = [], at = nowIso()): boolean {
  if (nextActs(s, set, all, at).length) return true;
  const later = (all ?? []).some((x) => x.id !== set.id && x.shipment === set.shipment && x.to === set.to && (x.presentedAt ?? "") > (set.presentedAt ?? ""));
  return awaitingOriginals(set) && !later;
}

/** A bank set's transport document: the bill of lading or sea waybill in it, if any. */
/**
 * The goods line on a set's cover: the goods, where they leave from and the post they arrive at; goods made in another
 * country than the one they leave from say where they were made ("Luminaires…, made in China · Dubai to Nuwaiseeb border").
 */
export function setGoods(s: Pick<Shipment, "goods" | "origin" | "post">): Bi {
  const from = leavesFrom(s as Shipment), to = POSTS[s.post]?.name ?? { en: s.post, ar: s.post };
  const made = s.origin.from && s.origin.from !== s.origin.country ? land(s.origin.country) : undefined;
  return { en: `${s.goods.en}${made ? `, made in ${made.en}` : ""} · ${from.en} to ${to.en}`, ar: `${s.goods.ar}${made ? `، منشؤها ${made.ar}` : ""} · ${from.ar} إلى ${to.ar}`, ru: `${ruOf(s.goods)}${made ? `, произведено: ${ruOf(made)}` : ""} · ${ruOf(from)} → ${ruOf(to)}` };
}
export const setTransport = (docs: Doc[]) => docs.find((d) => (DOC_GROUPS.sea as DocType[]).includes(d.type));

/**
 * The footer every copy of a bank set carries, the page and the PDF alike: who signed each document, where the set is
 * verified, who examines it (the bank, never Sila), and what the transport document in it is. `pdf` adds what only the
 * PDF can say of itself.
 */
export function setFooter(s: NonNullable<Parameters<typeof docOn>[0]> & Pick<Shipment, "payment" | "billKind" | "originals">, transport: Doc | undefined, setId: string, verifyAt: string, pdf = false): Bi {
  const lc = s.payment === "lc";
  // (the bill by its own name: a charter party bill of lading on a bulk file, never a bill of lading as well; release run
  // 361, the walks' one-name check on the set's footer, D484)
  const bill = transport ? docOn(s, transport.type) : undefined;
  const parts: Bi[] = [
    pdf ? { en: `Each document is signed in Sila by the company that sent it, and follows here as it was uploaded. Verify this set at ${verifyAt} with ${setId}, any document by its number or its file, or this PDF by its SHA-256.`, ar: `كل مستند موقّع في صلة من الشركة التي أرسلته، ويرد هنا كما رُفع. تحقق من هذه المجموعة على ${verifyAt} بالمرجع ${setId}، أو من أي مستند برقمه أو بملفه، أو من ملف PDF هذا ببصمته SHA-256.`, ru: `Каждый документ подписан в Sila отправившей его компанией и приводится здесь в загруженном виде. Проверьте этот комплект на ${verifyAt} по ${setId}, любой документ — по его номеру или файлу, а этот PDF — по его SHA-256.` }
      : { en: `Each document is signed in Sila by the company that sent it. Verify this set at ${verifyAt} with ${setId}, or any document by its number or its file.`, ar: `كل مستند موقّع في صلة من الشركة التي أرسلته. تحقق من هذه المجموعة على ${verifyAt} بالمرجع ${setId}، أو من أي مستند برقمه أو بملفه.`, ru: `Каждый документ подписан в Sila отправившей его компанией. Проверьте этот комплект на ${verifyAt} по ${setId}, а любой документ — по его номеру или файлу.` },
    lc ? { en: "The bank examines the presentation against the credit.", ar: "يفحص البنك المستندات المقدّمة مقابل الاعتماد.", ru: "Банк проверяет представление на соответствие аккредитиву." } : { en: "The bank presents the documents as listed.", ar: "يقدّم البنك المستندات كما هي مذكورة.", ru: "Банк представляет документы согласно перечню." },
  ];
  // (an eBL its holder had switched to paper since: title now passes with the paper originals the carrier issued, R22b)
  // (the eBL by its own name, never a bill of lading as well: the set's page and PDF, run L12, D479)
  if (transport?.ebl?.state === "paper") parts.push({ en: "The eBL here is a copy, switched to paper since: title passes with the paper originals the carrier issued in its place.", ar: "سند الشحن الإلكتروني هنا نسخة، وقد حُوّل إلى ورقي بعد ذلك: تنتقل الملكية بالأصول الورقية التي أصدرها الناقل بدلاً منه.", ru: "eBL здесь — копия, с тех пор переведенная на бумагу: право собственности переходит с бумажными оригиналами, выпущенными перевозчиком взамен." });
  else if (transport?.ebl) parts.push({ en: "The eBL here is a copy: title passes only by its transfer in Sila.", ar: "سند الشحن الإلكتروني هنا نسخة: تنتقل الملكية فقط بنقله في صلة.", ru: "eBL здесь — копия: право собственности переходит только при его передаче в Sila." });
  else if (transport && (transport.type === "SWB" || s.billKind === "swb")) parts.push({ en: "The sea waybill is not a document of title: the carrier delivers the goods to the consignee it names, without it being presented.", ar: "مستند الشحن البحري غير القابل للتداول ليس سند ملكية: يسلّم الناقل البضاعة إلى المرسل إليه المسمّى فيه دون تقديمه.", ru: "Морская накладная не является товарораспорядительным документом: перевозчик выдает груз названному в ней грузополучателю без ее предъявления." });
  else if (bill && s.originals?.how === "telex") parts.push({ en: `The ${lowerFirst(bill.en)} was surrendered at origin (telex release): no originals follow.`, ar: `سُلّم ${bill.ar} في بلد الشحن (إفراج برقي): لا أصول تتبعه.`, ru: `${upperFirst(ruOf(bill))} сдан в стране отправления (телекс-релиз): оригиналы не последуют.` });
  else if (bill) parts.push({ en: `The ${lowerFirst(bill.en)} here is a copy: present the originals on paper${s.originals?.issued ? ` (the full set of ${s.originals.issued})` : ""} where the ${lc ? "credit calls" : "collection calls"} for them.`, ar: `${bill.ar} هنا نسخة: قدّموا الأصول الورقية${s.originals?.issued ? ` (المجموعة الكاملة: ${s.originals.issued})` : ""} حيث ${lc ? "يطلبها الاعتماد" : "يطلبها التحصيل"}.`, ru: `${upperFirst(ruOf(bill))} здесь — копия: представьте оригиналы на бумаге${s.originals?.issued ? ` (полный комплект из ${s.originals.issued})` : ""}, если их требует ${lc ? "аккредитив" : "инкассо"}.` });
  return { en: parts.map((p) => p.en).join(" "), ar: parts.map((p) => p.ar).join(" "), ru: parts.map((p) => ruOf(p)).join(" ") };
}

/**
 * The bank the documents went to may release them to the importer now, as it decides: never documents it refused under
 * a credit and hasn't honoured since (it returns them, UCP 600 Art. 16), nor, under a collection it acted on, other
 * than as its acts allow (paid or accepted, URC 522 Art. 7, 26).
 */
export function mayRelease(st: Pick<State, "bankSets">, s: Shipment, bank: string) {
  // (under Murabaha the goods are the bank's until it sells them to the importer: released once sold)
  if (bank === s.bank && s.financing?.kind === "murabaha" && s.financing.answer?.granted && !s.financing.sold) return false;
  const sets = (st.bankSets ?? []).filter((x) => x.shipment === s.id && x.to === bank && !x.replacedBy && !x.declined);
  if (s.payment === "lc") return !sets.some((x) => { const k = (x.acts ?? []).map((a) => a.kind); return k.lastIndexOf("discrepant") > k.lastIndexOf("complying"); });
  return sets.every((x) => !(x.acts ?? []).length || nextActs(s, x, st.bankSets).some((k) => k === "released" || k === "accepted"));
}

/**
 * Where an eBL can go next, as the banks stand: its path (titleNext), with the importer taken off while the bank the
 * documents went to holds it and may not release them. Endorsing it to the importer is that release.
 */
/**
 * The eBL the seller holds that goes to the bank with the documents it presents to it: the file's active eBL, with the
 * seller, whose next step on its path is that bank. Presenting is then one act, under one signature: the documents and
 * the eBL together, as an electronic presentation is (eUCP; the owner, 3 November).
 */
export function eblWithPresentation(st: Pick<State, "orgs" | "bankSets" | "docs">, s: Shipment, seller: string): { doc: string; to: string; hand: boolean } | undefined {
  const doc = s.checklist.map((i) => (i.doc ? st.docs[i.doc] : undefined)).find((d) => !!d?.ebl && d.ebl.state === "active" && d.ebl.holder === seller);
  if (!doc?.ebl || !s.bank || seller !== s.exporter || (s.bl?.amend && s.bl.doc === doc.id)) return undefined;
  const step = titleNextNow(st, s, doc.ebl, doc.consignee).find((x) => x.expected && x.kind === "endorse");
  return step?.to === s.bank ? { doc: doc.id, to: step.to, hand: byHand(doc.ebl, doc.consignee) } : undefined;
}

/** The set presented to a bank on the file (its latest), and its decision on it so far: under a credit honoured or refused
 * (UCP 600 Art. 14–16), under a collection presented to the buyer or unpaid (URC 522 Art. 5). */
export function titleBankStep(st: Pick<State, "orgs"> & Partial<Pick<State, "bankSets">>, s: Shipment, org: string) {
  const coll = s.payment === "cad";
  const set = st.orgs[org]?.kind === "bank" ? (st.bankSets ?? []).filter((x) => x.shipment === s.id && x.to === org && !x.replacedBy && !x.declined).sort((a, z) => (z.presentedAt ?? "").localeCompare(a.presentedAt ?? ""))[0] : undefined;
  // (a collection the bank declined is none of its: it gives the eBL back, URC 522 Art. 1(c))
  const decided = set?.acts?.filter((x) => (coll ? x.kind === "presented" || x.kind === "unpaid" : x.kind === "complying" || x.kind === "discrepant")).at(-1)?.kind;
  return { set, decided };
}

export function titleNextNow(st: Pick<State, "orgs" | "bankSets">, s: Shipment, e: Parameters<typeof titleNext>[2], consignee?: string): TitleStep[] {
  // a bank the documents were presented to puts no step on the eBL forward before its decision on them: honoured it
  // endorses the eBL on, refused it returns it (run L12 on Test, 11 November: it could endorse it to the buyer, title
  // and all, before examining the documents; D477)
  const banked = (s.payment === "lc" || s.payment === "cad") && st.orgs[e.holder]?.kind === "bank" ? titleBankStep(st, s, e.holder) : undefined;
  if (banked?.set && !banked.decided) return [];
  let steps = titleNext(st, s, e, consignee);
  // a bank returns the eBL with the documents presented to it only as it may return them: refused under a credit (UCP
  // 600 Art. 16), never once honoured (Art. 15); under a collection unpaid, on the seller's instruction or 60 days after
  // its advice (URC 522 Art. 26(c)(iii)). Its set's next acts say which (D480; the rules table, 11 November: D482)
  // (a set that is over, returned or released, holds nothing: an eBL passed to the bank again since, with no new
  // presentation, it hands back to whoever passed it; the rules table, 11 November: D485)
  const next = banked?.set ? nextActs(s, banked.set, st.bankSets) : [];
  if (next.length && !next.includes("returned")) steps = steps.filter((x) => x.kind !== "return");
  if (e.holder !== s.bank || (s.payment !== "lc" && s.payment !== "cad") || mayRelease(st, s, e.holder)) return steps;
  return steps.filter((x) => !(x.to === s.importer && x.kind === "endorse"));
}
