import { CARRIAGE_TYPES, isBill } from "./catalog";
import { stepOrderOf } from "./process";
import { agencyDue, bodyOf, forAgency } from "./agency";
import { authority } from "./law";
import { stage, madeFrom } from "./engine";
import { fileSteps } from "./workflow/act-plan";
import { agentRoleOf, askedOnly, askerOfDoc, askersOf, askOfDoc, CHECK, creditOnly, fileParties, fromFiling, gateOf, importersAsk, inAsk, isAsk, isDeclared, isOpen, isReleased, issuerOf, owedBy, partiesOf, plainError, RELEASED_BY, strangersOn, suppliersActedFor, UNNAMED_AGENT } from "./engine";
import { answersFor, CUSTOMS, govNeeds, govSkips, isGov } from "./gov";
import { valuationUses } from "./value";
import { clock } from "./env";
import { actsSeenBy, MONEY_STAGES } from "./workflow/acts";
import { sellerCarries } from "./incoterms";
import { advancePending, bankFixed, bankSetDefault, creditConfirmed, creditOf, creditPending, docsWithBank, notForBank, proformaPending } from "./bank";
import { goodsName, tariffLines } from "./tariff";
import type { Asked, ChecklistItem, DocType, LedgerEvent, Request, Shipment, Stage, State } from "./types";
import { throughBanks } from "./types";
import { checkSentBack, keptByImporter, rowDocId, sentBack } from "./rows";
import { wentAheadAudience } from "./went-ahead";

import { ruOf } from "../i18n";
// Who sees which document on a file (docs/adr/0014). A document reaches the importer first; everyone else sees it once
// the importer releases it to them, unless the rules of the step give it to them (its sender, its issuer, an eBL's
// holders, the broker for the importer's papers, the broker and customs
// for an agency's release given on the declaration). The server applies
// `viewFor` to every slice it sends and asks `seesDoc` before it hands over a file; the screens show the same.

export { CUSTOMS };

type St = Pick<State, "docs" | "orgs" | "mandates">;

/** Transport documents a credit or a collection is presented with (an eBL passes by its holders instead). */

/** The importer's appointment of a broker in force: signed (active) and not ended. */
export const mandateInForce = (st: Pick<State, "mandates">, importer: string, broker: string) =>
  st.mandates.find((m) => m.importer === importer && m.broker === broker && m.state === "active");
/** The importer's appointment of a broker is in force. */
export const inForce = (st: Pick<State, "mandates">, importer: string, broker: string) => !!mandateInForce(st, importer, broker);
/** The file's broker, appointed by its importer and still appointed. */
export const appointedOn = (st: Pick<State, "mandates">, s: Shipment, org: string) => !!s.broker && org === s.broker && inForce(st, s.importer, org);
/**
 * The broker running the file for its client off Sila: one recorded from their contract signed outside Sila
 * (actions.ts recordClient). It acts in the declarant's name (ТК ЕАЭС ст. 401, 405) and stands in the importer's place
 * on the file: what is sent the importer is with it, and it acts where the importer would (the owner, 15 December).
 */
export const runsForClient = (st: Pick<State, "mandates" | "orgs">, s: Pick<Shipment, "importer" | "broker">) =>
  !!s.broker && !st.orgs[s.importer]?.member && !!mandateInForce(st, s.importer, s.broker)?.outside;
/** A brokerage's client recorded from its contract, not on Sila: Sila tells it nothing (its broker does), and it acts in
 * Sila only through its broker (actions.ts recordClient, notify). */
export const clientOffSila = (st: Pick<State, "mandates" | "orgs">, org: string) =>
  !st.orgs[org]?.member && st.mandates.some((m) => m.importer === org && m.state === "active" && !!m.outside);
/** Who stands for the importer on the file: the importer, or the broker running the file for its client off Sila, which
 * does on it what the importer would (sends its documents, answers what it is asked, marks the release). Every rule of
 * who acts for the importer reads this, never the importer itself (manual run AU4, 15 December: each rule that said
 * "the importer" refused the broker in turn). */
export const importerSide = (st: Pick<State, "mandates" | "orgs">, s: Pick<Shipment, "importer" | "broker">) => (runsForClient(st, s) ? s.broker! : s.importer);
/** Whether `org` sends what `owner` owes on the file: its own, or its client's off Sila it runs the file for (importerSide). */
export const sendsAsOwner = (st: Pick<State, "mandates" | "orgs">, s: Pick<Shipment, "importer" | "broker">, org: string, owner: string) =>
  owner === org || (owner === s.importer && importerSide(st, s) === org);

/**
 * Released to `org` by the importer (or by the broker, to customs and the agencies). A release into a bank's exchange
 * space holds while the space is open, and while the bank's role on the file runs.
 */
export const released = (s: Shipment, org: string, id: string) =>
  (s.releases ?? []).some((r) => r.docs.includes(id) && r.to.includes(org) && (!r.until || Date.parse(r.until) > clock() || (!r.closed && bankRole(s, org))));

/**
 * Whether a request link still opens its file. A cancelled file's links stop. A bank's link (its exchange space) lives
 * while the space is open, while the goods are consigned to that bank and not yet released, or while it holds the
 * file's eBL (`holdsTitle`), to pass it on. Anyone else's lives while that party is still on the file (one of its
 * parties, its line or bank, the bill of lading's issuer or shipper, the party the clearance was left to, a document it
 * still owes, or documents sent to it that it still holds) until the file is declared; after that, only while it still
 * owes a document, still sends the originals (`sendsOriginals`) or holds the eBL.
 */
export function linkLive(s: Shipment, r: Pick<Request, "to" | "state" | "until" | "withdrawn" | "declined"> & Partial<Pick<Request, "takenBack">>, at = clock(), holdsTitle = false, sendsOriginals = false): "live" | "cancelled" | "closed" | "done" | "withdrawn" | "declined" | "taken_back" {
  if (s.cancelled) return "cancelled";
  // (withdrawn by whoever asked it, the importer asking another bank for the credit: the link says so, D244)
  if (r.withdrawn && r.state !== "open" && !holdsTitle) return "withdrawn";
  // (declined by the party itself: the link, opened again, says so, D247)
  if (r.declined && r.state !== "open" && !holdsTitle) return "declined";
  // (closed because the party it sent documents for took them back: the link says so, audit C2)
  if (r.takenBack && r.state !== "open" && !holdsTitle) return "taken_back";
  if (r.until) return (r.state === "open" && (Date.parse(r.until) > at || bankRole(s, r.to))) || (s.bankHold?.bank === r.to && !s.bankHold.released) || holdsTitle ? "live" : "closed";
  const on = [...partiesOf(s), s.line, s.bank, s.bl?.issuer, s.bl?.shipper, s.clearance?.by, ...s.checklist.map((i) => i.owner),
    ...(s.releases ?? []).filter((x) => !x.until || Date.parse(x.until) > at).flatMap((x) => x.to)];
  // (the seller follows its credit or collection past the declaration, until the importer's bank's part ends; a party
  // still on the file that owes nothing more is told its part is done, not that it is off the file)
  // (and a party that still sends the originals, the seller by courier under open account, until it records them sent:
  // originals.ts owesOriginals; manual run 8, M126, closed the supplier's link with the original bills still to go)
  if (isDeclared(s)) return holdsTitle || sendsOriginals || s.checklist.some((i) => owedBy(s, r.to, i) && isOpen(i)) || (r.to === s.exporter && throughBanks(s) && !!s.bank && !s.bankSettled) ? "live" : on.includes(r.to) ? "done" : "closed";
  return on.includes(r.to) ? "live" : "closed";
}

/**
 * A bank's part on the file runs for as long as its credit or collection does, not for the space's month, and past the
 * goods' declaration (the credit is separate from the clearance, UCP 600 Art. 4): the importer's bank issues and amends
 * the credit, examines what is presented and releases it (UCP 600, Art. 6(d), 10, 14), or presents a collection and
 * releases on payment or acceptance (URC 522, Art. 4–7); the seller's bank presents through it. It ends when the
 * importer's bank releases the documents.
 */
export const bankRole = (s: Pick<Shipment, "payment" | "bank" | "sellerBank" | "bankSettled" | "cancelled">, bank: string) =>
  !s.cancelled && throughBanks(s) && (s.bank === bank || s.sellerBank === bank) && !s.bankSettled;

/** The importer's bank is acting on the file's credit, or on documents presented to it: its space isn't the importer's to close (UCP 600, Art. 14–16). */
export const bankAtWork = (st: Pick<State, "docs" | "bankSets">, s: Shipment, bank: string) =>
  s.bank === bank && bankRole(s, bank) && (s.docs.some((id) => st.docs[id]?.type === "LC" && st.docs[id]?.submittedBy === bank) || (st.bankSets ?? []).some((x) => x.shipment === s.id && x.to === bank));
/** A bank's exchange space on a file: the importer's open link to it, until it closes. */
export const bankSpace = (st: Pick<State, "requests">, s: Pick<Shipment, "id" | "payment" | "bank" | "sellerBank" | "bankSettled" | "cancelled">, bank: string) =>
  st.requests.find((r) => r.shipment === s.id && r.to === bank && r.state === "open" && (!r.until || Date.parse(r.until) > clock() || bankRole(s, bank)));

/**
 * What keeps a file before a bank once its space has closed: goods consigned to it that it hasn't released, the file's
 * eBL it holds, or the shipping guarantee it gave the carrier's agent, which stands until an original bill of lading is
 * handed in in its place, the guarantee comes back to it and it records it cancelled (its liability runs till then; a
 * bank working outside Sila, on its account or its link, cancels it in its own system, and the file leaves it once the
 * importer returned it).
 */
export const bankKeeps = (st: Pick<State, "docs" | "orgs" | "requests">, s: Shipment, bank: string) =>
  (s.bankHold?.bank === bank && !s.bankHold.released)
  || docsOn(s).some((id) => st.docs[id]?.ebl?.state === "active" && st.docs[id].ebl!.holder === bank)
  || (s.guarantee?.bank === bank && !s.guarantee.cancelled && !(s.guarantee.returned && !st.orgs[bank]?.member && !st.requests.some((r) => r.shipment === s.id && r.to === bank && !!r.opened)));

/** Whether a company on the file sent `org` this document, or an earlier version of the item it fills (sendDoc). */
export const sentTo = (s: Pick<Shipment, "sent" | "checklist">, org: string, id: string) =>
  !!s.sent?.some((x) => x.to === org && (x.doc === id || (!!x.key && s.checklist.some((i) => i.key === x.key && i.doc === id))));
/**
 * A document in on the file, still with the importer to send on to `org`: held in `org`'s own view of the file, or, on
 * the whole file (where the server works out the file's acts, and nothing is marked held), not yet seen by it. One fact
 * for the signing rule, the declaration sheet and the broker's lead (RA2 files 4 and 7).
 */
export const withImporterFor = (st: St, s: Shipment, org: string, it: ChecklistItem) =>
  keptByImporter(it) || (!!rowDocId(it) && !seesDoc(st, s, org, rowDocId(it)!));
/** Does `org` see this document on this file? */
export function seesDoc(st: St, s: Shipment, org: string, id: string): boolean {
  const d = st.docs[id];
  if (!d) return false;
  if (st.orgs[org]?.kind === "operator") return true;
  // a document a company on the file sent it (actions.ts sendDoc): that version, and the later ones of the same document
  if (sentTo(s, org, id)) return true;
  // a supplier of several sees nothing another supplier sent or issued, nor whoever sends that one's documents for it
  // (strangersOn: the owner, 9 November)
  const apart = strangersOn(s, org);
  if (apart.length && [d.submittedBy, d.issuer, d.addedFor].some((x) => !!x && apart.includes(x))) return false;
  // the bank's financing approval: between the importer and its bank (its price and profit are theirs)
  if (d.type === "FINLETTER") return org === s.importer || org === s.bank;
  // a document a company on the file asked for: its asker's and its sender's, and whoever either shared it with
  // (shareAsk); the importer's only where it is one of them (engine.ts isAsk)
  const asker = askerOfDoc(st, s, id);
  if (asker && (org === asker || org === d.submittedBy || org === d.issuer || org === d.addedFor || !!askOfDoc(st, s, id)?.sharedWith?.includes(org))) return true;
  // (the importer's own goes on like its other documents, as it releases them: below; another's stays with it)
  if (asker && !importersAsk(st, s, id)) return false;
  if (org === s.importer || org === d.submittedBy || org === d.issuer || (org === s.broker && runsForClient(st, s))) return true;
  // the credit and the banks' own papers stay between the parties to the sale and their banks, whatever was sent before
  // (the one exception: a valuation query, where customs asks for proof of the price actually paid and the importer
  // chooses what to give it; WTO Valuation Decision 6.1), save the proof the goods were paid, which the broker
  // declares with (PAID_PROOF)
  if (BANK_PAPERS.includes(d.type) && org !== s.exporter && st.orgs[org]?.kind !== "bank" && !(PAID_PROOF.includes(d.type) && appointedOn(st, s, org))) return isGov(st, org) && answersFor(s, org, id) && released(s, org, id);
  // the broker appointed on the file has what it declares from as it comes in: it runs the file for its client and signs
  // without waiting for the importer to send it on (the owner, 21 December 2026; audit R2-43); not one the importer asked
  // for its own use, which isn't the file's (above)
  if (!asker && appointedOn(st, s, org) && brokerUses(st, s, d.type)) return true;
  // an eBL: its carrier, and everyone who has held its title on Sila
  if (d.ebl && (d.ebl.carrier === org || d.ebl.holder === org || d.ebl.steps.some((x) => x.by === org || x.to === org))) return true;
  // the credit, to its beneficiary, once it counts (from a bank Sila confirmed): a copy for reference, the operative
  // credit being the one its own bank advised (UCP 600, Art. 9)
  if (d.type === "LC" && s.payment === "lc" && org === s.exporter && creditConfirmed(st, s)) return true;
  // paid in advance, the importer's transfer confirmation, to the seller it paid: it traces the payment with it
  if (d.type === "SETTLE" && s.payment === "advance" && org === s.exporter && (d.submittedBy === s.importer || d.submittedBy === importerSide(st, s))) return true;
  // and to the seller's bank on the file, which advises it and presents under it (UCP 600, Art. 9, 12)
  if (d.type === "LC" && s.payment === "lc" && !!s.sellerBank && org === s.sellerBank && creditConfirmed(st, s)) return true;
  // the buyer's bank sees the documents its credit (or the collection) calls for as they come into the file: they are
  // presented to it with the last of them, and it examines them from then (UCP 600 Art. 14 b)
  if (org === s.bank && bankRole(s, org) && (s.payment === "lc" ? creditConfirmed(st, s) : true) && !notForBank(d) && bankSetDefault(st, s).includes(id)) return true;
  // the transport document, to its shipper as the carrier issued it: it presents it, or sends it on, itself (never to
  // another supplier whose goods it carries: it names the shipper, a stranger to it; the owner, 9 November)
  if (org === s.exporter && CARRIAGE_TYPES.includes(d.type)) return true;
  // under C and D terms the seller's own forwarder books the carriage from the seller's shipping papers, as the seller
  // sends them (S5, S8): the buyer has no part in it
  if (org === s.forwarder && sellerCarries(s.incoterm) && d.submittedBy === s.exporter && SHIPPER_PAPERS.includes(d.type)) return true;
  // the line (or forwarder) drafting the eBL in Sila works from the shipper's packing papers, as its shipping
  // instructions: the packages, weights and marks, never the prices
  if (s.billKind === "ebl" && d.submittedBy === s.exporter && PACKING_PAPERS.includes(d.type) && s.checklist.some((i) => isBill(i.type) && i.owner === org && isOpen(i))) return true;
  // a bill of lading prepared in Sila: its shipper checked the draft
  if (s.bl?.doc === id && s.bl.shipper === org) return true;
  // the appointment shares the importer's company papers with its broker
  if (appointedOn(st, s, org) && (d.type === "MANDATE" || (d.source === "papers" && d.submittedBy === s.importer))) return true;
  // an agency's release is its decision on the broker's declaration: the broker who filed it and customs, which releases
  // the goods after it, see it as the customs system shows it to them, without waiting for the importer
  if (RELEASED_BY[d.type] && RELEASED_BY[d.type] === bodyOf(st.orgs[d.issuer ?? ""]) && (appointedOn(st, s, org) || org === CUSTOMS)) return true;
  // the shipping agent's arrival notice and delivery order are addressed to the importer and the broker clearing the
  // goods, who pays the charges and collects the order: the broker has them as the agent sends them
  if (d.type === "DO" && !!s.agent && d.issuer === s.agent && appointedOn(st, s, org)) return true;
  // customs and the agencies see only what they use, whatever was released to them
  return released(s, org, id) && govNeeds(st, s, org, id);
}

/** The banks' own papers on a file: the credit, the draft drawn under it, and the payment and settlement records. */
export const BANK_PAPERS: DocType[] = ["LC", "BOE", "PN", "GUARANTEE", "PAYREQ", "REMIT", "SETTLE", "DCA", "BANKADV", "COLLINS", "BANKREF", "FINLETTER"];
/**
 * The proof the goods were paid: the importer's bank transfer confirmation and its remittance advice. Where the goods
 * were paid before they are declared, the declaration lists them in box 44 (code 04023, Решение КТС № 378, приложение 8) and customs
 * may ask for them to check the price actually paid (Положение, утв. Решением Коллегии ЕЭК № 42, п. 8 «г»): the broker declares with
 * them.
 */
const PAID_PROOF: DocType[] = ["SETTLE", "REMIT"];

/** Every document on a file: the ones sent into it and the ones its checklist points at (company papers). */
export const docsOn = (s: Shipment) => [...new Set([...s.docs, ...s.checklist.map((i) => i.doc).filter((x): x is string => !!x)])];
/**
 * Another company has sent a document into the file (not a company's papers or the appointment, which outlive it): the
 * file is then on its record too, and closing it cancels it rather than deleting it (policy.ts closeDeletes). In a view
 * that leaves such a document out, the view says so (`othersSent`): the broker who opened its client's file doesn't see
 * the proforma the client signed into it, and was offered to delete the file with it (readiness audit RA-147).
 */
export const othersSent = (st: Pick<State, "docs">, s: Shipment, org: string) => !!s.othersSent || docsOn(s).some((id) => {
  const d = st.docs[id];
  return !!d && d.submittedBy !== org && d.source !== "papers" && d.type !== "MANDATE";
});

/** The latest version of each document on the file (an earlier one is superseded by a document on the same file). */
export const currentDocs = (st: Pick<State, "docs">, s: Shipment) => {
  const on = docsOn(s);
  return on.filter((id) => st.docs[id] && !on.some((o) => st.docs[o]?.supersedes === id));
};

/** A file a client asked its broker to take on, as the brokerage reads it before it answers (types.ts, Asked). */
export function askedBrief(st: Pick<State, "docs" | "orgs">, s: Shipment): Asked {
  const by = new Map<string, ChecklistItem["label"][]>();
  // the documents the broker gets once it accepts, from whom: what it declares from (brokerUses), not the deal's own
  // papers or the bank's (the appointment is the broker's own answer, and what the importer's bank asks it for is
  // between the two of them)
  // (each from whoever issues it: engine.ts issuerOf)
  for (const i of s.checklist) if (i.type !== "MANDATE" && !i.askedBy && brokerUses(st, s, i.type)) by.set(issuerOf(s, i), [...(by.get(issuerOf(s, i)) ?? []), i.label]);
  // (the goods as the file opened: the supplier's invoice isn't the brokerage's until the importer sends it on; D352)
  const seen = goodsSeen(s, false), bar = s.checks.find((c) => c.state === "fail" && !!c.bars);
  return { id: s.id, importer: s.importer, exporter: s.exporter, goods: seen.goods, mode: s.mode, ...(s.multimodal ? { multimodal: true as const } : {}), post: s.post, eta: s.eta, ...(s.brokerAskedAt ? { askedAt: s.brokerAskedAt } : {}),
    etd: s.etd, origin: s.origin, incoterm: s.incoterm, ...(s.termsPlace ? { termsPlace: s.termsPlace } : {}), lines: seen.lines.map((l) => ({ hs: l.hs, desc: l.desc })),
    docs: [...by].map(([owner, items]) => ({ owner, items, ...(owner === UNNAMED_AGENT ? { who: agentRoleOf(st, s) } : {}) })), customs: s.customs.shared || !!s.customs.shareOnAccept,
    ...(s.autoRelease ? {} : { sentOn: true as const }),
    ...(bar ? { bar: bar.detail } : {}) };
}

/**
 * Every document on the checklist that `org` works with is one it sees (a broker declares only from documents released
 * to it); one it has no use for (the insurance paper the price already covers) it never gets, as its own view leaves out.
 */
export const seesChecklist = (st: St, s: Shipment, org: string) =>
  s.checklist.every((i) => !i.held && (!i.doc || isAsk(i) || seesDoc(st, s, org, i.doc) || (i.owner !== org && !usersOf(st, s, i.type).includes(org))));

/**
 * What the broker works with: everything the declaration, the agencies' applications and collecting the goods take,
 * the foreign trade contract among them (the deal the goods move under, ТК ЕАЭС ст. 108 п. 1 пп. 1; ДТ graph 44), and
 * the proof the goods were paid (PAID_PROOF). Not the banks' other papers, the deal's other papers (pro-forma, order),
 * the bookings, or a claim's papers; the freight invoice and the insurance paper only where they count toward the
 * customs value.
 */
const BROKER_SKIPS: DocType[] = ["LC", "BOE", "PN", "GUARANTEE", "PAYREQ", "DCA", "COLLINS", "BANKADV", "FINLETTER", "CLAIM", "DMG", "SURVEY",
  "PROFORMA", "PO", "ORSP", "BOM", "BKRQ", "BKCF", "SI", "VGM", "MATE", "LOI", "INTENT", "CHARTER", "BANKREF"];
/**
 * Does the file's broker use a document of this kind: what the declaration, the agencies' applications and collecting
 * the goods take; never the banks' papers, the deal's own or the carrier's letter of indemnity, nor what only the credit
 * calls for (engine.ts creditOnly: a packing list or certificate of origin customs needs as well is the broker's too).
 */
export const brokerUses = (st: Pick<State, "docs" | "orgs">, s: Shipment, type: DocType) => !BROKER_SKIPS.includes(type) && valuationUses(st, s, type)
  && !creditOnly(st, s, type);
/** What the shipper hands whoever issues the transport document, to draft it and book the cargo. */
const SHIPPER_PAPERS: DocType[] = ["INV", "PL", "SI", "BKRQ", "VGM", "DGD"];
const PACKING_PAPERS: DocType[] = ["PL", "SI", "VGM", "DGD"];

/**
 * Who uses a document of this kind on the file, besides the importer, by Russia's procedure (one rule for sending by
 * hand, sending automatically and sharing with customs):
 * - the broker: what it declares, applies and collects with (BROKER_SKIPS); of what only the letter of credit calls for
 *   (it goes to the bank in the seller's set), only what customs uses too;
 * - the carrier's agent: a letter of indemnity it delivers against;
 * - nobody is sent the credit: the supplier sees its reference copy, and the transport document issued to it as the
 *   shipper, as they are (seesDoc);
 * - the importer's forwarder issuing the transport document: the shipper's papers it drafts it from, until it has
 *   issued it (the seller's own forwarder sees them as the seller sends them: seesDoc);
 * - customs and the file's agencies, once it is shared with customs: what each uses (gov.ts);
 * - whoever asked for it, for a document sent in answer to a question (`id`);
 * - never the party that sends it.
 */
export function usersOf(st: St, s: Shipment, type: DocType, id?: string, known?: string[]): string[] {
  // the credit isn't the importer's to pass on: its bank issues it and the advising bank advises it to the
  // beneficiary (UCP 600, Art. 9); the supplier's reference copy is its own to see (seesDoc)
  if (type === "LC") return [];
  const agencies = known ?? fileAgencies(st, s);
  // the forwarder drafts the transport document from the shipper's papers: until it has issued it
  const issuesBl = !!s.forwarder && s.checklist.some((i) => CARRIAGE_TYPES.includes(i.type) && i.owner === s.forwarder && isOpen(i));
  // what only the credit calls for stays between the sale's parties and their banks: never customs' or an agency's
  const onlyCredit = creditOnly(st, s, type);
  const gov = s.customs.shared && !isDeclared(s) && !onlyCredit ? [CUSTOMS, ...agencies].filter((o) => (id ? govNeeds(st, s, o, id) : !govSkips(st, s, o, type))) : [];
  const broker = !!s.broker && brokerUses(st, s, type);
  // a document sent in answer to customs' or an agency's question goes to whoever asked, whenever it comes
  const askers = id ? s.checklist.filter((i) => i.doc === id && i.question).map((i) => s.customs.questions.find((q) => q.id === i.question)?.org ?? CUSTOMS) : [];
  // nobody is sent what it sends itself (a supplier that issues its own transport document presents it as it is)
  const sender = id ? st.docs[id]?.submittedBy : s.checklist.find((i) => i.type === type)?.owner;
  // a letter of indemnity is the carrier's: its agent at the arrival port delivers against it
  const carrier = type === "LOI" && s.agent ? [s.agent] : [];
  // Rosselkhoznadzor's import permit, to the supplier: the exporting country's phytosanitary or veterinary certificate is issued to
  // the conditions it sets (Решение КТС № 318)
  const seller = type === "IMPPERMIT" ? [s.exporter] : [];
  // a document a party asked for goes to nobody: its asker sees it as it comes (seesDoc); the importer's own goes to the
  // broker and the bodies that use it, as its other documents do (engine.ts importersAsk)
  const asked = !!id && !!askerOfDoc(st, s, id);
  if (asked && !importersAsk(st, s, id!)) return [];
  return [...new Set([...(broker ? [s.broker!] : []), ...(asked ? [] : [...carrier, ...seller, ...(issuesBl && SHIPPER_PAPERS.includes(type) && !sellerCarries(s.incoterm) ? [s.forwarder!] : [])]), ...gov, ...askers])]
    .filter((o) => o !== s.importer && o !== sender && !!st.orgs[o]);
}

/** The agencies whose goods the file carries (`among`: the agencies on Sila, when they are already listed). */
const fileAgencies = (st: St, s: Shipment, among = Object.values(st.orgs).filter((o) => o.kind === "agency")) =>
  among.filter((o) => forAgency(st, s, o)).map((o) => o.id);

/**
 * Does this party use this document on the file: one it is for (usersOf), whether or not the file is shared with
 * customs yet (sending to customs shares it), or one that had its earlier version. Nothing goes to anyone else.
 */
export function needsDoc(st: St, s: Shipment, org: string, id: string): boolean {
  const d = st.docs[id];
  if (!d) return false;
  // a new version goes to every party that had the earlier one, customs and the agencies too: none keeps a replaced one
  if (hadEarlier(st, s, id).includes(org)) return true;
  // a document sent with an answer to a body's question goes to the body that asked (actions.ts replyQuestion)
  if (s.customs.questions.some((q) => (q.org ?? CUSTOMS) === org && q.thread?.some((x) => x.doc === id))) return true;
  if (isGov(st, org)) return govNeeds(st, s, org, id);
  return usersOf(st, s, d.type, id).includes(org);
}

/**
 * Where the file's documents go when it sends them automatically, party by party: the kinds still to come in from the
 * others, and those in, each to the parties that use it (customs and the agencies once the file is shared with customs).
 */
export function autoRoute(st: St, s: Shipment, targets: string[]): { org: string; types: DocType[] }[] {
  const types = autoTypes(s);
  return targets.map((org) => ({ org, types: types.filter((t) => usersOf(st, s, t).includes(org)) })).filter((x) => x.types.length);
}
const autoTypes = (s: Shipment) => [...new Set(s.checklist.filter((i) => i.owner !== s.importer && (isOpen(i) || !!i.doc)).map((i) => i.type))];

/** Would customs or an agency get any of what comes in, once the file is shared with customs (none of the credit's own). */
export function autoGov(st: St, s: Shipment): boolean {
  if (isDeclared(s)) return false;
  const gov = [CUSTOMS, ...Object.values(st.orgs).filter((o) => o.kind === "agency" && forAgency(st, s, o)).map((o) => o.id)].filter((o) => !!st.orgs[o]);
  return autoTypes(s).some((t) => t !== "LC" && !creditOnly(st, s, t) && gov.some((o) => !govSkips(st, s, o, t)));
}

/**
 * The parties that saw the earlier version of document `id`: a new version goes to each of them. Sent one isn't enough:
 * customs and the agencies see only what they use, whatever was sent to them.
 */
export function hadEarlier(st: St, s: Shipment, id: string): string[] {
  const d = st.docs[id];
  if (!d?.supersedes) return [];
  // (a set presented to a bank isn't one: a bank takes documents only as the seller presents them, and a corrected one
  // reaches it in the set presented again, never on its own, however late; the exceptions in the walks, an invoice sent
  // back once the collection was paid, D808)
  // (customs and an agency had what was sent them: they see only the file's current documents, so the earlier version no
  // longer shows to them, yet the new one replaces what they hold; R21 on Test, D269)
  const sent = new Set((s.releases ?? []).filter((r) => r.docs.includes(d.supersedes!) && !r.set).flatMap((r) => r.to));
  return [...sent].filter((o) => isGov(st, o) || seesDoc(st, s, o, d.supersedes!));
}

/** The importer's documents not sent yet, and to whom each goes: the parties that use it, and every party that had its earlier version. */
/**
 * The supplier's invoices are in (every one, where the transport document covers several): until then the goods and
 * their value on the file are the importer's stand-ins. (One back for correction still states the supplier's goods;
 * what is sent on waits for its correction as any document does.)
 */
export const invoiceIn = (s: Shipment) => { const xs = s.checklist.filter((i) => i.type === "INV" && !i.question); return xs.some((i) => !i.part) && xs.every((i) => !!i.doc || !!i.held); };
/**
 * The commercial set, as the file asks it: the supplier's invoice, and its packing list where the file asks one (an
 * invoice giving each line's packages and weights stands for it, ТК ЕАЭС ст. 108).
 */
export const commercialSet = (s: Pick<Shipment, "checklist">) => s.checklist.some((i) => i.type === "PL" && !i.question)
  ? { en: "the supplier's invoice and packing list", ru: "инвойс и упаковочный лист поставщика", many: true } : { en: "the supplier's invoice", ru: "инвойс поставщика", many: false };
/** The commercial set is in: the supplier's invoice, and its packing list where the file asks one. */
export const commercialIn = (s: Shipment) => invoiceIn(s) && s.checklist.filter((i) => i.type === "PL" && !i.question).every((i) => !!i.doc || !!i.held);

/**
 * Customs or an agency the file hasn't reached, and that doesn't get it yet. Customs gets it with the commercial set,
 * which confirms the goods and their value; an agency when the goods ship, its documents are in and checked, or its
 * head's days before arrival come (agency.ts agencyDue). Once reached, what it uses and what it asked for go to it.
 */
export const getsLater = (st: St, s: Shipment, o: string) =>
  o === CUSTOMS ? !s.customs.reachedAt && !commercialIn(s) : st.orgs[o]?.kind === "agency" && !s.customs.agencies?.includes(o) && !agencyDue(s, st.orgs[o]);

/** A company paper on the file only because it went with a request to the importer's bank: it goes nowhere else from the
 *  file. */
const toBankOnly = (st: St, s: Shipment, id: string) => st.docs[id]?.source === "papers" && !s.checklist.some((i) => i.doc === id);

/** Whether `o` has a part on the file now: one of its parties, customs, or an agency its goods concern. */
const onFile = (st: St, s: Shipment, o: string) =>
  o === CUSTOMS || [s.broker, s.exporter, s.forwarder, s.agent, s.line, s.bank].includes(o) || (st.orgs[o]?.kind === "agency" && forAgency(st, s, st.orgs[o]));

export function toRelease(st: St, s: Shipment): { doc: string; to: string[] }[] {
  const out: { doc: string; to: string[] }[] = [];
  for (const id of currentDocs(st, s)) {
    const d = st.docs[id];
    if (d.type === "LC" || toBankOnly(st, s, id)) continue;
    // (a party that had the earlier version gets the new one while it still has a part on the file: not an agency the
    // goods left the scope of, nor a forwarder or agent replaced)
    const had = hadEarlier(st, s, id).filter((o) => onFile(st, s, o));
    const to = [...new Set([...usersOf(st, s, d.type, id), ...had])].filter((o) => o !== s.importer && !seesDoc(st, s, o, id) && !getsLater(st, s, o));
    if (to.length) out.push({ doc: id, to });
  }
  return out;
}

/** Each step's day and who does it, as the whole file has them (Shipment.stepFacts): kept from the first view made of the
 * file, so a view made again of a view, as the browser makes its party's, never works them out from its part. */
const stepFactsOf = (st: State, s: Shipment): NonNullable<Shipment["stepFacts"]> =>
  s.stepFacts ?? Object.fromEntries(fileSteps(st, s, clock()).map((x) => [x.key, { who: x.who, ...(x.when ? { when: x.when } : {}), ...(x.since ? { since: x.since } : {}) }]));

/**
 * The file's stage, the same on every seat: a file whose documents are all in is ready to declare only once the broker
 * that declares it has them, so the importer's own view of it waits for its release too, as the broker's does (audit
 * Obs-11g: «Готово к декларированию» to the importer, «Сбор документов» to its broker).
 */
export function fileStage(st: St, s: Shipment): Stage {
  const k = stage(s);
  if (k !== "ready" || !s.broker) return k;
  const owed = toRelease(st, s).some((x) => x.to.includes(s.broker!) && s.checklist.some((i) => i.doc === x.doc && madeFrom(i)));
  return owed ? "collecting" : k;
}

/**
 * What sharing a file with customs sends in the same signed step: each document in now that the post or one of the
 * file's agencies uses (gov.ts: their standard requirements, and what they asked for), that the sharer sees and that
 * isn't back with its sender for correction. Documents that come in later wait for the importer to share them.
 */
export function govShare(st: St, s: Shipment, by: string): { to: string[]; docs: string[] } {
  const agencies = Object.values(st.orgs).filter((o) => o.kind === "agency" && forAgency(st, s, o)).map((o) => o.id);
  const gov = [CUSTOMS, ...agencies].filter((o) => !!st.orgs[o] && !getsLater(st, s, o));
  const docs = currentDocs(st, s).filter((id) => seesDoc(st, s, by, id) && !toBankOnly(st, s, id) && s.checklist.find((i) => i.doc === id)?.state !== "needs_correction"
    && gov.some((o) => govNeeds(st, s, o, id) && !seesDoc(st, s, o, id)));
  return { to: gov.filter((o) => docs.some((d) => govNeeds(st, s, o, d))), docs };
}

/**
 * Everything waiting for the importer's release, each document to the parties that use it (toRelease): one act
 * sends them all. One returned for correction waits for it; one only a check sent back goes to the broker alone, who
 * declares from it and may approve over the flag (WL-09: the sheet's transport rows were empty while it could sign).
 */
export function releasePlan(st: St, s: Shipment): { docs: string[]; to: string[]; plan: { doc: string; to: string[] }[] } | undefined {
  const plan = toRelease(st, s).flatMap((x) => {
    const it = s.checklist.find((i) => i.doc === x.doc);
    const to = !sentBack(it) ? x.to : checkSentBack(it) ? x.to.filter((o) => o === s.broker) : [];
    return to.length ? [{ ...x, to }] : [];
  });
  if (!plan.length) return undefined;
  return { docs: plan.map((x) => x.doc), to: [...new Set(plan.flatMap((x) => x.to))], plan };
}

/** An item whose document `org` can't see: it is in, with the importer, or back with its sender for correction. */
const heldItem = (i: ChecklistItem): ChecklistItem => ({
  ...i, doc: undefined, held: true, state: i.state === "needs_correction" ? "needs_correction" : "checked", returnedBy: undefined,
  reason: i.addedBy === "customs" ? i.reason : undefined,
});

/** The checks between the sale's parties and the importer's broker: the invoice against the seller's proforma, a
 * private offer customs neither asks for nor sees (engine.ts proformaCheck). */
export const SALE_CHECKS = ["proforma"];

/**
 * The state as `org` may see it: on each file, the documents it doesn't see are left out, and with them the checks
 * that read them, Sila's reads on them, the goods lines an unseen invoice set, the bill of lading's draft and the
 * document sets made from them. Sila's staff and the importer of a file see all of it.
 */
export function viewFor(st: State, org: string): State {
  if (!org || st.orgs[org]?.kind === "operator") return st;
  // a view of the view is the view: the screen holds the server's view of the state and reads it through viewFor again
  // (me.ts), where what the view worked out from what it leaves out would be worked out again from nothing (the broker
  // read a credit's documents presented to the bank as not, and was offered a send back the server refused: release
  // runs 389 and 391)
  if (st.viewedFor === org) return st;
  // what the regulation watcher found is Sila's to review (ADR 0016)
  return { ...withActs(st, releasedTo(withoutRefusals(ownWorkers(st.regChanges || st.regulation ? { ...st, regChanges: undefined, regulation: undefined } : st, org), org), org), org), viewedFor: org };
}

/**
 * Each file in a company's view with the acts on it as the server works them out on the whole file (workflow/acts.ts):
 * what the view leaves out (a bank's records, another party's requests and notices) still moves the file, so every
 * party's lead and step list are drawn from the same acts. A company the view doesn't name is left out of them.
 */
function withActs(full: State, v: State, org: string): State {
  const byId = new Map(full.shipments.map((s) => [s.id, s]));
  return { ...v, shipments: v.shipments.map((s) => {
    const whole = byId.get(s.id);
    if (!whole) return s;
    // (the companies its view names, and itself; a bank's dealings with the parties to the sale, only to those who read them)
    const known = new Set([org, s.importer, s.exporter, s.forwarder, s.agent, s.broker, s.bank, s.sellerBank, s.line, ...(s.suppliers ?? [])].filter((o): o is string => !!o));
    const money = banking(full, whole, org);
    // (another company's document on it that the view leaves out: closing it cancels it, never deletes it)
    const sent = othersSent(full, whole, org) && !othersSent(v, s, org) ? { othersSent: true as const } : {};
    return { ...s, ...sent, actsSeen: actsSeenBy(full, whole, clock(), (o, a) => known.has(o) && (money || !MONEY_STAGES.includes(a.stage))) };
  }) };
}

/** Who works a file at another company is that company's own (actions.ts noteWork): each sees its own people on it. */
function ownWorkers(st: State, org: string): State {
  // (and who answers for it there: policy.ts handlerOf)
  const others = (r?: Record<string, unknown>) => !!r && Object.keys(r).some((o) => o !== org);
  // (and the name it gave the file for its own screens: actions.ts nameFile)
  if (!st.shipments.some((s) => others(s.workers) || others(s.handler) || others(s.names))) return st;
  return { ...st, shipments: st.shipments.map((s) => {
    if (!others(s.workers) && !others(s.handler) && !others(s.names)) return s;
    const { workers, handler, names, ...rest } = s;
    return { ...rest, ...(workers?.[org] ? { workers: { [org]: workers[org] } } : {}), ...(handler?.[org] ? { handler: { [org]: handler[org] } } : {}), ...(names?.[org] ? { names: { [org]: names[org] } } : {}) };
  }) };
}

/**
 * Sila's reviewer sending a company's application back is between Sila and that company: to everyone else it is still
 * being verified, and why it went back is never theirs to read (the owner, 6 November).
 */
function withoutRefusals(st: State, org: string): State {
  if (!Object.values(st.orgs).some((o) => o.id !== org && o.kyb?.refused)) return st;
  const orgs = { ...st.orgs };
  for (const o of Object.values(orgs)) if (o.id !== org && o.kyb?.refused) { const kyb = { ...o.kyb }; delete kyb.refused; orgs[o.id] = { ...o, kyb }; }
  return { ...st, orgs };
}

/**
 * Whether `org` reads what passed between the parties to the sale and their banks on a file; the broker, customs, the
 * agencies, the forwarder and the line never do (the agent reads a bank's release of the goods, which it delivers on).
 */
// (the importer's side: the importer, or its broker running the file for its client off Sila, which pays its supplier
// for it or sends what the client paid, view.ts importerSide; walk of an advance on a client's file off Sila, 17 December)
export const banking = (st: Pick<State, "orgs" | "mandates">, s: Shipment, org: string, e?: LedgerEvent) => {
  const buyer = org === s.importer || (org === s.broker && runsForClient(st, s));
  return e?.audience === "applicant" ? buyer || (st.orgs[org]?.kind === "bank" && (org === s.bank || (e.by ? e.by === org : e.actor.en === st.orgs[org]?.short.en)))
    : buyer || org === s.exporter || st.orgs[org]?.kind === "bank" || (e?.audience === "release" && org === s.agent);
};
/**
 * The parties a company on the file only by what it was asked may know: itself and whoever asked it. Every other party's
 * place on the file is left empty, so its name never reaches that company's screen (the owner, 1 November).
 */
const askedOnlyParties = (s: Shipment, org: string): Partial<Shipment> => {
  const keep = new Set([org, ...askersOf(s, org)]), k = (o?: string) => (o && keep.has(o) ? o : undefined);
  return { importer: k(s.importer) ?? "", exporter: k(s.exporter) ?? "", forwarder: k(s.forwarder), agent: k(s.agent), broker: k(s.broker), bank: k(s.bank), sellerBank: k(s.sellerBank),
    suppliers: s.suppliers?.filter((o) => keep.has(o)), createdBy: k(s.createdBy) ?? "", handedTo: undefined, clearance: undefined, guarantee: undefined };
};
/** A file without the companies `apart` from the viewer (strangersOn): their places on it left empty. */
const strangersLeft = (s: Shipment, apart: string[]): Partial<Shipment> => {
  const sups = s.suppliers?.filter((o) => !apart.includes(o)), handed = s.handedTo?.filter((h) => !apart.includes(h.from) && !apart.includes(h.to));
  return { suppliers: sups?.length ? sups : undefined, handedTo: handed?.length ? handed : undefined,
    ...(apart.includes(s.exporter) ? { exporter: "", order: undefined } : {}) };
};
/** Whether the documents are still with the importer's bank, and what releases them, without the bank's records. */
const bankDocsOf = (st: Pick<State, "bankSets">, s: Shipment): Shipment["bankDocs"] => {
  const w = docsWithBank(st, s);
  return w ? { ask: w.ask, ...(w.ended ? { ended: w.ended } : {}), ...(w.refused ? { refused: true as const } : {}) } : false;
};
/** The file's documents in a bank's set, by id, for a party that won't see the sets themselves. */
const inBankSetsOf = (st: Pick<State, "bankSets">, s: Shipment) => {
  const ids = [...new Set((st.bankSets ?? []).filter((x) => x.shipment === s.id).flatMap((x) => x.docs))];
  return ids.length ? ids : undefined;
};
/** What a step went past that is the sale's and its banks' to know. */
const BANK_FLAGS = ["bill_at_bank"];
/** Steps taken past a flag that are the sale's and its banks' (a telex release under the banks, a credit asked for). */
const BANK_STEPS = ["telex", "consigned", "bank:lc", "credit:early", "payment:early", "bank:present", "bank:examined", "bank:received", "bank:maturity"];
/** Whether `org` reads a step taken past something open, by its kind's audience (went-ahead.ts): the declaration's, the
 * importer's side and customs (seesGovSide); a credit's asks or one asked for early, the applicant and its bank. */
const readsWent = (st: Pick<State, "orgs">, s: Shipment, org: string, w: { step: string; org: string }) => {
  const aud = wentAheadAudience(w.step), sila = st.orgs[org]?.kind === "operator";
  return aud === "gov" ? seesGovSide(st, s, org)
    : aud === "applicant" ? sila || org === s.importer || (st.orgs[org]?.kind === "bank" && (org === s.bank || org === w.org))
    : true;
};
/** Documents sent for the credit itself: the sale's and its banks', whatever was open when they went. */
const CREDIT_STEPS = ["submit:LC", "submit:PROFORMA", "submit:BOE"];
/** A document a bank refused in a presented set (marked, or, before the mark, sent back by a bank's person). */
const bankReturned = (st: Pick<State, "orgs" | "people">, i: ChecklistItem) =>
  i.state === "needs_correction" && (!!i.bankReturn || (!!i.returnedBy && st.orgs[st.people[i.returnedBy]?.org ?? ""]?.kind === "bank"));
/** A step of that kind: marked when written, or (written before the mark) one that names the file's bank or credit. */
function bankStep(st: Pick<State, "orgs">, s: Shipment, e: LedgerEvent) {
  if (e.audience) return e.audience !== "gov" && e.audience !== "customs";
  const banks = [s.bank, s.bankHold?.bank].filter((x): x is string => !!x).map((id) => st.orgs[id]?.short.en).filter(Boolean) as string[];
  return /letter of credit|document set|exchange space|space opened for/i.test(e.action.en) || banks.some((n) => e.action.en.includes(n) || e.actor.en === n);
}

/**
 * Who reads customs' and the agencies' side of a file (what they reviewed, asked and plan, who opened it, and the
 * declaration): the importer, its broker, customs and the agencies. The supplier, the carrier's side and the banks never
 * do: a sampling plan or a valuation query known to the shipper before arrival is a tip-off.
 */
export const seesGovSide = (st: Pick<State, "orgs">, s: Pick<Shipment, "importer" | "broker">, org: string) =>
  org === s.importer || org === s.broker || isGov(st, org) || st.orgs[org]?.kind === "operator";
/** Steps written before the mark that are customs' or an agency's, or the declaration's. */
const GOV_STEP = /^(To customs before arrival|Withdrawn from customs|Not to go to customs|Reviewed by customs|Declaration sheet prepared|Declaration approved)|question answered$/;
/** The names customs and the agencies take their steps under. */
/** A body's own records among what follows the declaration (ending.ts): its decision, and the hold that follows it. */
const ownAfter = (s: Shipment, body: string) => {
  const mine = Object.entries(s.after ?? {}).filter(([k]) => k === `decision:${body}` || k === `hold:${body}`);
  return mine.length ? Object.fromEntries(mine) : undefined;
};
const govNames = (st: Pick<State, "orgs">) => new Set(Object.values(st.orgs).filter((o) => o.kind === "customs" || o.kind === "agency").map((o) => o.short.en));
/** A step on customs' or an agency's side: marked when written, or (written before the mark) taken by customs or an agency. */
const govStep = (names: Set<string>, e: LedgerEvent) =>
  e.audience ? e.audience === "gov" || e.audience === "customs" : GOV_STEP.test(e.action.en) || names.has(e.actor.en) || (e.actor.en === "Customs" && names.size > 0);

/** Whether a document of the file went to someone: in a release, or in a bank's set (the file's own documents: the
 *  broker's appointment and the company's papers outlive it, wherever they went). */
export const sentFromFile = (st: Pick<State, "bankSets" | "docs">, s: Shipment) =>
  // (a document the reader doesn't hold is no proof either way: the view it was given already says, sentAway; a view made
  // again of a view counted it sent, manual run 7, M113)
  !!s.releases?.some((r) => r.to.length > 0 && r.docs.some((d) => !!st.docs[d] && st.docs[d].type !== "MANDATE" && st.docs[d].source !== "papers"))
  || (st.bankSets ?? []).some((x) => x.shipment === s.id && !!x.to);

function releasedTo(st: State, org: string): State {
  const seen = new Set<string>(), hidden = new Set<string>(), hiddenOn = new Map<string, Set<string>>(), names = govNames(st);
  const agencyOrgs = Object.values(st.orgs).filter((o) => o.kind === "agency");
  let changed = false;
  const shipments = st.shipments.map((s) => {
    // the importer sees the whole file, but what another company asked of a third and was sent for it: theirs alone
    // (engine.ts isAsk)
    if (org === s.importer) {
      const theirs = new Set(docsOn(s).filter((id) => !seesDoc(st, s, org, id)));
      for (const id of docsOn(s)) (theirs.has(id) ? hidden : seen).add(id);
      if (!theirs.size && s.checklist.every((i) => inAsk(i, org))) return s;
      hiddenOn.set(s.id, theirs);
      changed = true;
      return { ...s, stepOrder: s.stepOrder ?? stepOrderOf(s, clock(), !creditPending(st, s), st.bankSets ?? [], st.docs), stepFacts: stepFactsOf(st, s), docs: s.docs.filter((id) => !theirs.has(id)), checklist: s.checklist.filter((i) => inAsk(i, org)),
        checks: s.checks.filter((c) => !c.docs.some((id) => theirs.has(id))),
        releases: s.releases?.filter((r) => !r.docs.length || r.docs.some((id) => !theirs.has(id))).map((r) => ({ ...r, docs: r.docs.filter((id) => !theirs.has(id)) })) };
    }
    const hide = new Set(docsOn(s).filter((id) => !seesDoc(st, s, org, id)));
    hiddenOn.set(s.id, hide);
    for (const id of docsOn(s)) (hide.has(id) ? hidden : seen).add(id);
    // the releases it made or received; the broker also those that went to customs and the agencies only (it files with
    // them, and needn't send again what the importer sent them)
    const mine = (s.releases ?? []).filter((r) => r.org === org || r.to.includes(org) || (org === s.broker && r.to.every((t) => isGov(st, t))));
    // the bill drafted in Sila: its issuer's and its shipper's, and once issued as an eBL its holder's (who asks its amendments)
    const draft = s.bl && ![s.bl.issuer, s.bl.shipper, ...(s.bl.doc && st.docs[s.bl.doc]?.ebl?.state === "active" ? [st.docs[s.bl.doc].ebl!.holder] : [])].includes(org) ? undefined : s.bl;
    const gov = isGov(st, org), broker = org === s.broker, outside = !banking(st, s, org);
    // (the broker running the file for its client off Sila stands for the importer: it sees the rows the importer sees)
    const stands = broker && runsForClient(st, s);
    // what passed with the banks is the sale's: nobody else reads that it happened
    const kept = s.events.some((e) => bankStep(st, s, e) && !banking(st, s, org, e));
    const refused = outside && s.checklist.some((i) => bankReturned(st, i));
    // who uses each kind of document on the file, and what customs or an agency has no use for, worked out once each
    let agencies: string[] | undefined;
    const uses = new Map<DocType, string[]>(), skips = new Map<string, boolean>();
    const users = (t: DocType) => { let u = uses.get(t); if (!u) uses.set(t, (u = usersOf(st, s, t, undefined, (agencies ??= fileAgencies(st, s, agencyOrgs))))); return u; };
    const skipped = (t: DocType, q?: string) => { const k = `${t}:${q ?? ""}`; let x = skips.get(k); if (x === undefined) skips.set(k, (x = govSkips(st, s, org, t, q))); return x; };
    // the banks' rows (the credit, and what only the credit calls for that it doesn't use) and who the banks are
    const bankRow = (i: ChecklistItem) => outside && i.owner !== org && (BANK_PAPERS.includes(i.type) || (i.addedBy === "credit" && !users(i.type).includes(org)));
    const banks = outside && (throughBanks(s) || ((gov || broker) && !!s.bank) || !!s.sellerBank || !!s.collection || (!!s.bankHold && org !== s.agent && !broker) || s.checklist.some(bankRow));
    const asked = s.checklist.some((i) => i.amendAsked && org !== i.owner);
    const away = !seesGovSide(st, s, org);
    // a company on the file only by a document asked of it (an inspection company, an insurer, named by its e-mail):
    // what it was asked and sent, what it asked itself, the steps it took part in, and no price; nothing else of the file
    const only = askedOnly(s, org) && !isGov(st, org) && st.orgs[org]?.kind !== "operator";
    // a supplier of several (or whoever sends one's documents for it): nothing of the other suppliers, nor their names
    // (strangersOn: the owner, 9 November)
    const apart = strangersOn(s, org);
    const apartNames = apart.flatMap((o) => [st.orgs[o]?.name.en, st.orgs[o]?.short.en]).filter((n): n is string => !!n && n.length > 2);
    const apartStep = (x: LedgerEvent) => (!!x.by && apart.includes(x.by)) || apartNames.some((n) => x.action.en.includes(n) || x.actor.en === n);
    // (the steps it took, and those naming it that name no other company on the file but whoever asked it; a name another
    // company's contains, in part, names nothing for certain)
    const named = (o: string) => [st.orgs[o]?.name.en, st.orgs[o]?.short.en].filter((n): n is string => !!n && n.length > 2);
    const others = only ? fileParties(s).filter((o) => o !== org && !askersOf(s, org).includes(o)) : [];
    const itsNames = only ? named(org).filter((n) => !fileParties(s).some((o) => o !== org && named(o).some((m) => m.includes(n)))) : [];
    const own = (x: LedgerEvent) => x.by === org || (itsNames.some((n) => x.action.en.includes(n)) && !others.some((o) => named(o).some((n) => x.action.en.includes(n))));
    const bankAsked = s.checklist.some((i) => i.askedBy && i.askedBy !== org);
    // another company's ask of a third, and what was sent for it: theirs alone
    const theirs = s.checklist.some((i) => !inAsk(i, org));
    // the credit's cancellation is between the sale's parties and their banks; asked of the bank, between the applicant
    // and the bank until the bank sends it
    const k = s.creditCancel ? creditOf(st, s) : undefined;
    const cancelHidden = !!s.creditCancel && (outside || (!s.creditCancel.sent && org !== (k ? st.docs[k.doc]?.submittedBy : undefined)));
    // to a supplier of several, its one invoice is "the commercial invoice" (D251; a supplier the file added has its
    // documents by their plain names everywhere, engine.ts partLabel, D539)
    const ownOne = (i: ChecklistItem) => !!i.part && i.owner === org && (org === s.exporter || !!s.suppliers?.includes(org))
      && s.checklist.filter((x) => x.type === i.type && x.owner === org && !x.question).length === 1;
    const numbered = s.checklist.some(ownOne);
    if (!only && !apart.length && !away && !gov && !broker && !kept && !refused && !banks && !asked && !bankAsked && !theirs && !cancelHidden && !numbered && !hide.size && mine.length === (s.releases ?? []).length && draft === s.bl) return s;
    changed = true;
    const ok = (id: string) => !hide.has(id);
    // who asked a question on the file (customs, unless an agency did)
    const askerOf = (qid: string) => s.customs.questions.find((q) => q.id === qid)?.org ?? CUSTOMS;
    const invoice = s.checklist.find((i) => i.type === "INV" && i.doc)?.doc;
    // a further supplier sells its own goods: what its own invoice lists, never the first supplier's (Shipment.suppliers)
    // (each supplier of several sees its own goods, the first too: its invoices' lines, or until it sends one, the
    // importer's lines for those goods; never another supplier's)
    const ownLines = ownGoodsLines(st, s, org);
    // the delivery order's issuer issues it against the eBL's surrender: who still holds it, while it doesn't see it
    const unseenEbl = s.checklist.some((i) => i.type === "DO" && i.owner === org)
      ? s.docs.map((id) => st.docs[id]).find((d) => !!d?.ebl && hide.has(d.id) && (d.ebl.state === "active" || d.ebl.state === "surrendering")) : undefined;
    const checklist = s.checklist
      // customs and an agency don't see the items they have no use for at all (the credit, the arrival notice), nor
      // what only the credit calls for; the broker sees what it sends or works with (not the banks' papers)
      .filter((i) => !skipped(i.type, i.question) && !((gov || broker) && i.addedBy === "credit" && creditOnly(st, s, i.type)) && !bankRow(i) && (!broker || stands || i.owner === org || users(i.type).includes(org) || i.asker === org)
        // what customs or an agency asked of someone else is between them and the importer's side; and each body
        // reads its own questions only
        && !(away && i.addedBy === "customs" && i.owner !== org) && !(gov && !!i.question && askerOf(i.question) !== org)
        // what the importer's bank asked the importer for is between the two of them
        && !(i.askedBy && i.askedBy !== org)
        && (!only || i.owner === org || i.asker === org) && inAsk(i, org) && !apart.includes(i.owner))
      // a bank's refusal stays with the sale's parties and their banks: to the others the document stands as it was sent,
      // but to its issuer, which the seller asks for an amended copy (without the bank's words)
      .map((i) => (outside && bankReturned(st, i) ? (i.owner === org
        ? { ...i, reason: i.doc && st.docs[i.doc]?.ebl
          // (an eBL: amended in place, asked of its issuer by whoever holds it)
          ? { en: `${st.orgs[s.exporter]?.short.en ?? "The shipper"} asks for an amendment, which its holder asks of you`, ru: `${st.orgs[s.exporter] ? ruOf(st.orgs[s.exporter].short) : "Грузоотправитель"} просит изменение, которое у вас запрашивает его держатель` }
          : { en: `${st.orgs[s.exporter]?.short.en ?? "The shipper"} asks for an amended copy`, ru: `${st.orgs[s.exporter] ? ruOf(st.orgs[s.exporter].short) : "Грузоотправитель"} просит исправленную копию` }, returnedBy: undefined, bankReturn: undefined }
        : { ...i, state: "checked" as const, reason: undefined, returnedBy: undefined, bankReturn: undefined }) : i))
      // what the importer asks its bank to amend is between them until the bank sends the amendment
      .map((i) => (i.amendAsked && org !== i.owner ? { ...i, amendAsked: undefined } : i))
      // the broker's request to the importer is between the two of them; the importer's point added to the seller's
      // correction of what the bank refused, between the importer and the seller
      .map((i) => (i.brokerAsk && org !== s.importer && org !== s.broker ? { ...i, brokerAsk: undefined } : i))
      .map((i) => (i.alsoAsked && org !== s.importer && org !== i.owner ? { ...i, alsoAsked: undefined } : i))
      .map((i) => (i.doc && hide.has(i.doc) ? heldItem(i) : i))
      .map((i) => (ownOne(i) ? { ...i, label: { en: i.label.en.replace(new RegExp(` ${i.part}$`), ""), ru: ruOf(i.label).replace(new RegExp(` ${i.part}$`), "") } } : i));
    // a step written by another body than the viewer
    // (a step written before the company was kept on it: by the name it was written under)
    const otherBody = (x: LedgerEvent) => x.by ? x.by !== org && isGov(st, x.by)
      : Object.values(st.orgs).some((o) => o.id !== org && (o.kind === "customs" || o.kind === "agency") && o.short.en === x.actor.en) || (x.actor.en === "Customs" && st.orgs[org]?.kind !== "customs");
    // steps taken past a flag that are the sale's and its banks': a telex release under the banks, a credit asked for
    // early, and (to customs, the agencies and the broker) anything sent for the credit or its proforma
    const bankWent = (w: { step: string; open: { code: string }[] }, o: string) => (BANK_STEPS.includes(w.step) && (outside || (w.step === "bank:lc" && st.orgs[o]?.kind !== "bank")))
      // (the credit's own documents, and a step taken before the credit was in, are the sale's and its banks': every
      // party outside them, customs, the broker, the forwarder, the agent and the line, never reads them; the forwarder
      // read "Letter of credit sent" on its link: by-hand review, 29 November)
      || (outside && (CREDIT_STEPS.includes(w.step) || w.open.some((x) => x.code === "before_credit")));
    return {
      ...s,
      // (the file's steps in the order the whole file has them, so every party reads them in the one order: process.ts
      // inFileOrder; a view made again of a view, as the browser makes its party's of what the server sent, keeps the
      // order the whole file gave, never one worked out from the party's part of it: manual run 7, M113)
      stepOrder: s.stepOrder ?? stepOrderOf(s, clock(), !creditPending(st, s), st.bankSets ?? [], st.docs),
      ...(org === s.broker || org === s.awaitingBroker ? { stepFacts: stepFactsOf(st, s) } : {}),
      docs: s.docs.filter(ok),
      // the number of a document it isn't sent stays with the document: the commercial invoice's is the sale's (manual
      // run E1 again: the shipping agent's link read "SF-26-01024 · CAZ-EXP-26-0818")
      refs: invoice && hide.has(invoice) ? { ...s.refs, invoice: undefined } : s.refs,
      creditCancel: cancelHidden ? undefined : s.creditCancel,
      // what it sent and was sent, never what others sent each other
      sent: s.sent?.some((x) => x.org === org || x.to === org) ? s.sent.filter((x) => x.org === org || x.to === org) : undefined,
      // the financing the importer asked of its bank is between the two of them (and Sila's); the bank's shipping guarantee
      // is the importer's, its bank's, the agent's that delivers against it and the broker's that collects the delivery
      // order on it (without the bank's name: below)
      financing: org === s.importer || org === s.bank || st.orgs[org]?.kind === "operator" ? s.financing
        : undefined,
      guarantee: !s.guarantee || org === s.importer || org === s.agent || org === s.guarantee.bank || broker || st.orgs[org]?.kind === "operator" ? s.guarantee : undefined,
      // (what customs or an agency doesn't see still counts toward the file's stage: not ready to declare while one of
      // those is to come; a view made again from this one, as the browser makes it, keeps what the server found)
      openElsewhere: s.openElsewhere || (gov && s.checklist.some((i) => skipped(i.type, i.question) && i.state !== "checked" && gateOf(i) !== "release" && !fromFiling(i))) || undefined,
      checklist,
      // a step it doesn't see is left out; the next one it sees carries that step's fingerprint, so its history checks
      events: s.events.flatMap((e, n) => {
        const shown = (x: LedgerEvent) => (!only || own(x)) && !apartStep(x) && !(away && govStep(names, x)) && !(gov && x.audience === "gov" && otherBody(x)) && !(bankStep(st, s, x) && !banking(st, s, org, x)) && (!x.docType || !(gov || broker) || checklist.some((i) => i.type === x.docType));
        if (!shown(e)) return [];
        return n > 0 && !shown(s.events[n - 1]) ? [{ ...e, prev: s.events[n - 1].hash }] : [e];
      }),
      // (the check on who signed the documents stays, on the ones it sees)
      // (the seller's verified account is between the sale's two parties: never the broker's, a bank's or the government's)
      // (the invoice against the seller's proforma is the sale's parties' and the importer's broker's: never customs', an
      // agency's or a bank's)
      checks: s.checks.filter((c) => !SALE_CHECKS.includes(c.key) || org === s.importer || org === s.exporter || org === s.broker)
        // (nor a check that names a supplier it is a stranger to, or that one's forwarder: the issuers check names who
        // added a document for whom; the file's review, 9 November)
        .filter((c) => !apartNames.some((n) => c.detail.en.includes(n)))
        // (nor a plain error that holds the broker's signing, on a document the importer hasn't sent it yet: the sheet says
        // why the server refuses it, never "every document is in and checked" over the refusal, LB-09; what it found,
        // without the document)
        // (nor a paper used on another file: the fact, by its number, reaches whoever doesn't see the paper itself, customs
        // above all, QA LB-08; and the sender of one of them, LB-07; its pass, which counts papers it doesn't see, never)
        .flatMap((c) => (c.docs.every(ok) ? [c] : c.key === CHECK.issuer || (c.key === CHECK.duplicate && c.state !== "pass") || (broker && plainError(c))
          ? [{ ...c, docs: c.docs.filter(ok), ...(c.reused ? { reused: c.reused.filter(ok) } : {}), ...(c.why ? { why: Object.fromEntries(Object.entries(c.why).filter(([id]) => ok(id))) } : {}) }] : [])),
      lines: (ownLines?.length ? ownLines : goodsSeen(s, !(invoice && hide.has(invoice))).lines).map((l) => (only ? { ...l, unitPrice: 0, value: 0 } : l)),
      // (a supplier of several: the lines the file opened with are its own too, never another supplier's codes; D252)
      opened: ownLines?.length && s.opened ? ownLines : s.opened,
      // named from the lines the file opened with where the invoice isn't seen
      goods: ownLines?.length ? openedName(ownLines) ?? s.goods : goodsSeen(s, !(invoice && hide.has(invoice))).goods,
      bl: draft,
      eblHeldBy: unseenEbl?.ebl?.holder ?? s.eblHeldBy,
      releases: mine,
      // (what went that it doesn't see still closes the file to deleting)
      sentAway: s.sentAway || sentFromFile(st, s) || undefined,
      // to customs and each agency: its own questions; to an agency, its own side of the file (customs keeps the
      // agencies' status)
      ...(gov && !away ? {
        customs: { ...s.customs, questions: s.customs.questions.filter((q) => (q.org ?? CUSTOMS) === org) },
        ...(st.orgs[org]?.kind === "agency" ? {
          agencies: s.agencies?.[org] ? { [org]: s.agencies[org] } : undefined,
          // of what follows the declaration, only its own decision and hold as the broker recorded them
          after: ownAfter(s, authority(st.orgs[org])),
        } : {}),
      } : {}),
      // to anyone off the importer's side: whether the file is shared, and the questions behind what it is asked itself
      // (the question's words, not who asked it or what was answered)
      ...(away ? {
        customs: { shared: s.customs.shared, notes: [], views: [], questions: s.customs.questions.filter((q) => checklist.some((i) => i.question === q.id && i.owner === org)).map((q) => ({ id: q.id, org: q.org, at: q.at, text: q.text, type: q.type, state: q.state, by: "" })) },
        agencies: undefined,
        // (released, the bare fact and nothing of customs' side: the file is done for every party, off its desk, and its
        // dates no longer move; the owner, 1 November)
        declaration: { state: isReleased(s) ? "released" : s.declaration.state }, declarations: undefined,
      } : {}),
      // a telex release under the banks is the sale's and its banks' to know
      // (and a credit asked for without the proforma, the applicant's and its bank's)
      // (and what a step went past that tells of the banks: the original bills still with the importer's bank)
      // (and each to whom its kind is said, as its history line: the declaration's to the importer's side and customs, a
      // credit's asks to the applicant and its bank; went-ahead.ts WENT_AHEAD)
      wentAhead: (s.wentAhead?.some((w) => bankWent(w, org) || (outside && w.open.some((o) => BANK_FLAGS.includes(o.code))))
        ? s.wentAhead.filter((w) => !bankWent(w, org)).map((w) => (outside ? { ...w, open: w.open.filter((o) => !BANK_FLAGS.includes(o.code)) } : w)).filter((w) => w.open.length) : s.wentAhead)
        ?.filter((w) => readsWent(st, s, org, w)),
      // which banks the sale goes through, and on what terms they collect, is the sale's: the carrier's side knows the
      // importer's bank as the transport document may name it (consigned to it, or to its order); the shipping agent and
      // the broker know the bank the goods are consigned to, which gives its release; customs and the agencies, none
      // (and whether the file still waits for its credit, worked out here where the credit is seen)
      ...(outside ? { bank: gov || broker ? undefined : s.bank, sellerBank: undefined, collection: undefined, bankHold: org === s.agent || broker ? s.bankHold : undefined,
        creditAskedAt: undefined, bankSettled: undefined, bankRelease: undefined,
        // (the bank's shipping guarantee: the shipping agent delivers against it and the broker collects the delivery
        // order on it, without the broker knowing the bank; customs and the agencies, nothing)
        guarantee: gov || !s.guarantee ? undefined : broker ? { ...s.guarantee, bank: undefined } : org === s.agent || org === s.guarantee.bank ? s.guarantee : undefined,
        // (the forwarder's transport document waits for the credit's terms, and the broker waits on the supplier's
        // documents that follow it: whether the credit is in, not its terms; customs and the agencies, nothing)
        creditPending: s.payment === "lc" && !gov ? creditPending(st, s) : undefined,
        // (and whether the importer's bank can still be named, which the broker does for its client: not why)
        bankFixed: throughBanks(s) && broker ? bankFixed(st, s) : undefined,
        // (likewise, paid in advance, whether the seller has confirmed the money reached it, to those waiting on it, the
        // broker included: not when or by whom)
        // (and what the importer says it paid is the sale's own: only whether the seller has confirmed)
        advanceReceived: undefined, advanceSent: undefined, advancePending: s.payment === "advance" && !gov ? advancePending(s) : undefined,
        // (and under which credit, on which other file, it is drawn: the sale's and the banks')
        drawnUnder: undefined,
        // (and by collection or on open account, whether the seller's proforma is in yet)
        proformaPending: (s.payment === "cad" || s.payment === "open") && !gov ? proformaPending(s) : undefined,
        // (and paid through the banks, whether the documents are still with the importer's bank, and what releases them:
        // not which bank, to the broker, nor what the bank recorded)
        bankDocs: throughBanks(s) && !gov ? bankDocsOf(st, s) : undefined,
        // (and which of its documents went to a bank in a set, without the set: what may still be corrected)
        inBankSets: throughBanks(s) && !gov ? inBankSetsOf(st, s) : undefined,
        ...(gov ? { originals: undefined, payment: undefined } : {}) } : {}),
      // (and to a company on it only by what it was asked: not the order's terms, how the goods are paid for, their
      // financing or their exemption; nor who else is on the file, the importer included: only whoever asked it (the
      // owner, 1 November))
      ...(only ? { opened: s.opened?.map((l) => ({ ...l, unitPrice: 0, value: 0 })), order: undefined, financing: undefined, dutyExempt: undefined, payment: undefined, originals: undefined,
        ...askedOnlyParties(s, org) } : {}),
      // (the other suppliers' places on the file left empty, so their names never reach its screen; to a further
      // supplier, the first supplier's order is that supplier's)
      ...(apart.length && !only ? strangersLeft(s, apart) : {}),
    };
  }).map((s) => {
    // customs' review mark is for its own officers: no one else reads it, the importer and its broker included (its
    // steps carry the audience "customs"; the one after a step left out carries its fingerprint, so the history checks)
    const side = s.customs as Shipment["customs"];
    if (st.orgs[org]?.kind === "customs" || (!side.reviewed && !s.events.some((e) => e.audience === "customs"))) return s;
    changed = true;
    const { reviewed: _review, ...customs } = side;
    return { ...s, customs, events: s.events.flatMap((e, n) => (e.audience === "customs" ? [] : n > 0 && s.events[n - 1].audience === "customs" ? [{ ...e, prev: s.events[n - 1].hash }] : [e])) };
  });
  // company papers: the viewer's own, a broker's clients', and any other only where the viewer sees it on a file
  const papers = st.papers.filter((p) => p.org === org || seen.has(p.doc) || st.mandates.some((m) => m.importer === p.org && m.broker === org && m.state === "active"));
  const unpapered = st.papers.filter((p) => !papers.includes(p)).map((p) => p.doc);
  // a bank's link on a file is between the bank and whoever sent it: the importer's to its own bank is the applicant's
  // and that bank's; the seller's to its bank, the sale's parties' and their banks'; nobody else learns it exists
  const files = new Map(st.shipments.map((s) => [s.id, s]));
  const requests = st.requests.filter((r) => {
    const s = files.get(r.shipment);
    if (!s || r.from === org || r.to === org) return true;
    // (one on the file only by what it was asked holds its own requests alone)
    if (askedOnly(s, org)) return false;
    // (a supplier of several holds nothing of the other suppliers' requests)
    if (strangersOn(s, org).some((o) => r.to === o || r.from === o)) return false;
    // (a company on the file only by what another asked of it: the request is theirs, and theirs the ask was shared with;
    // the owner, 1 November, audit C1-h)
    if (askedOnly(s, r.to) && !s.checklist.some((i) => isAsk(i) && i.owner === r.to && (i.asker === org || !!i.sharedWith?.includes(org)))) return false;
    if (st.orgs[r.to]?.kind !== "bank" && st.orgs[r.from]?.kind !== "bank") return true;
    return r.from === s.importer ? org === s.importer : banking(st, s, org);
  });
  if (!changed && !unpapered.length && requests.length === st.requests.length) return st;
  // a document stays where the viewer sees it on some file, or holds it itself (its papers, an eBL not on a file yet)
  const kept = new Set(papers.map((p) => p.doc));
  const docs = { ...st.docs };
  for (const id of [...hidden, ...unpapered]) if (!seen.has(id) && !kept.has(id)) delete docs[id];
  return {
    ...st, shipments, docs, papers, requests,
    reviews: st.reviews.filter((r) => !hiddenOn.get(r.shipment)?.has(r.doc)),
    // a set presented to the banks is between the banks and the parties to the sale, never the broker's, customs' or an
    // agency's
    bankSets: (st.bankSets ?? []).filter((x) => { const s = st.shipments.find((y) => y.id === x.shipment); return x.org === org || (!!s && banking(st, s, org) && !x.docs.some((d) => hiddenOn.get(x.shipment)?.has(d))); }),
  };
}

/** The tariff's name for the lines a file opened with. */
const openedName = (lines: { hs: string }[]) => { const kw = tariffLines(lines); return kw ? goodsName(kw) : undefined; };
/**
 * The goods a party reads on a file: the supplier's invoice's lines and their name where it sees that invoice, else the
 * lines the file opened with, named from them. One reading for a party's file and the request a client's brokerage
 * answers before it is on the file (run E on Test, D352: the request named the invoice's goods, the file the opened ones).
 */
export function goodsSeen(s: Pick<Shipment, "goods" | "lines" | "opened">, seesInvoice: boolean): { goods: Shipment["goods"]; lines: Shipment["lines"] } {
  return !seesInvoice && s.opened ? { goods: openedName(s.opened) ?? s.goods, lines: s.opened } : { goods: s.goods, lines: s.lines };
}

/** A supplier of several, or the company it handed its documents to: the goods it sells on the file, its invoices' lines
 * or, until it sends one, the importer's lines for those goods; never another supplier's (Shipment.suppliers; the
 * forwarder of the first read the second's goods and prices, manual pass 09.12 E-01). Undefined on a file of one supplier. */
export function ownGoodsLines(st: Pick<State, "docs">, s: Shipment, org: string) {
  const mine = s.suppliers?.length ? suppliersActedFor(s, org) : [];
  const ownInvs = s.checklist.filter((i) => i.type === "INV" && mine.includes(i.owner) && !i.question).sort((x, y) => (x.part ?? 1) - (y.part ?? 1));
  // (each marked with its invoice's number, as the importer's stand-in lines are: the forms take their codes, D252)
  return !ownInvs.length ? undefined
    : ownInvs.flatMap((i) => (i.doc ? st.docs[i.doc]?.lines ?? [] : s.lines.filter((l) => l.estimate && (l.part ?? 1) === (i.part ?? 1))).map((l) => (i.part ? { ...l, part: i.part } : l)));
}
/** The goods a file names to a company: a supplier of several, its own (the e-mails say what its screen says). */
export const goodsSeenBy = (st: Pick<State, "docs">, s: Shipment, org: string) => { const own = ownGoodsLines(st, s, org); return (own?.length ? openedName(own) : undefined) ?? s.goods; };
