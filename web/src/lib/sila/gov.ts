import { DESK } from "./desk";
import { authority } from "./law";
import { docsAsked } from "./regulation";
import { lineOf } from "./tariff";
import type { DocType, Org, Shipment, State } from "./types";
import { valuationUses, valueRestsOn } from "./value";
import { CARRIAGE_TYPES, originGroup, PERMIT_DOCS } from "./catalog";
import { askerOfDoc, creditOnly, customsQuestions, importersAsk } from "./engine";
import { agenciesOn } from "./env";
import { fromQuestion, offChecklist, questionThread, rowDocId, rowQuestion } from "./rows";

// What customs and each agency use from a file, by the import procedure (the platform's first, Russia's, kept where Russia's
// is the same; the contract is the declaration's under the EAEU Customs Code, ст. 108). Customs clears the goods on the
// commercial invoice, the packing list, the certificate of origin, the transport document and the shipping agent's
// delivery order, under the importer's licence, with the Russian approvals the goods need (Minpromtorg's conclusion of
// conformity, Rospotrebnadzor's food release, the Ministry of Health's clearance, Rosselkhoznadzor's permit, Roskomnadzor's type approval, a chemical
// approval). It values the goods CIF, so the freight invoice and the insurance paper only where the price leaves them
// out. The technical papers behind an approval (a test report, a health or halal certificate, an analysis) are the
// approving agency's, not customs'. The broker's authorization and the company papers aren't sent per shipment: they are
// registered once in the FCS's own system. An agency checks the goods it regulates: the invoice, the packing list and its
// own papers, the origin where it rules on origin (food, agriculture, medicine), and Rospotrebnadzor the delivery order it samples
// against. No agency is sent the transport document. Nothing else on a file is theirs: not the credit or any bank
// paper, the bookings, the agent's charges, contracts, notes. They see it only when it answers a question they asked.

/** Customs, as a party on a file: the post the file arrives at. */
export const CUSTOMS = "fts";
/** Sila itself, the operator: its staff's company, and the one the server acts as for what runs by the clock. */
export const OPERATOR = "sila";

/** The documents of carriage (each mode's). */
export const CARRIAGE: DocType[] = [...CARRIAGE_TYPES, "TELEX"];

/** The Russian approvals and releases customs checks before it releases the goods: the importer's permits (catalog.ts
 * PERMIT_DOCS), the exporter's dual-use statement and the shipper's dangerous goods declaration. */
const APPROVALS: DocType[] = [...PERMIT_DOCS, "DUALUSE", "DGD"];

const CUSTOMS_USES: DocType[] = [
  // the transaction the goods are declared under: the contract and the invoice (ТК ЕАЭС ст. 108 п. 1 пп. 1)
  "CONTRACT", "INV", "PL", "WEIGHT", "COO", ...CARRIAGE, "MANIFEST", "DO",
  ...APPROVALS,
  // valuation on CIF: the freight and the insurance the price leaves out (valuationUses)
  "FREIGHT", "INSCERT", "INSPOL",
  // the importer's appointment of its broker, on which the broker clears (ТК ЕАЭС ст. 401 п. 2: the customs representative
  // acts under its contract with the declarant)
  "MANDATE",
  // the declaration and what follows it, the exporting country's declaration it is compared with, and the first EAEU
  // point of entry's declaration for foreign goods trucked in from another member state
  "DECL", "CHECKREP", "PRE", "RELEASE", "DUTY", "EXPORTDECL", "ENTRYDECL", "TIR", "ATA", "GATE",
  // goods in parts: customs' classification decision and the notification of planned supplies the declaration names
  // (ТК ЕАЭС ст. 117 п. 3; Решение КТС № 257, п. 41.8 пп. 10)
  "CLASSDEC", "PLANNOTICE",
];

/** What every agency looks at, before its own certificates: the invoice and the packing list (the transport document
 * only where its desk's release takes it: an agency rules on the goods, not on their carriage). */
const AGENCY_BASE: DocType[] = ["INV", "PL"];


/** A government party on a file: customs, or an agency. */
export const isGov = (st: Pick<State, "orgs">, org: string) => org === CUSTOMS || st.orgs[org]?.kind === "agency";

/** An agency's own documents: its desk's (desk.ts: Rospotrebnadzor's port inspectors sample the goods against the delivery order
 * once they have landed; Rosprirodnadzor's permit takes the bill of lading), or (a body without a desk) the release it gives. */
export const agencyOwn = (o: Pick<Org, "id" | "agencies">): DocType[] => DESK[authority(o)]?.uses ?? ["AGENCY"];

/**
 * The documents an agency's requirements ask of this file's goods (regulation/): Rospotrebnadzor takes the temperature records of
 * chilled and frozen food, and Rosselkhoznadzor's permit for fish and shrimp, not the one for plants on the same file.
 */
export function lawAsks(st: Pick<State, "orgs">, s: Shipment, org: string): DocType[] {
  const o = st.orgs[org];
  if (o?.kind !== "agency") return [];
  const lines = s.lines.flatMap((l) => { const k = lineOf(l.hs); return k ? [k] : []; });
  return docsAsked(authority(o), lines, { mode: s.mode, ...(s.origin?.country ? { originGroup: originGroup(s.origin.country) } : {}) });
}
/** A kind of document this government party works with, on this file. */
/**
 * While the agencies have no desks on Sila, customs is the one government party on the file: it gets the documents the
 * goods' own rules ask for, the tests and certificates an agency checks (the owner, 2 November).
 */
const forTheAgencies = (s: Shipment, org: string, type: DocType) => org === CUSTOMS && !agenciesOn() && s.checklist.some((i) => i.type === type && i.layer === "goods");
const usesHere = (st: Pick<State, "orgs">, s: Shipment, org: string, type: DocType) => govUses(st, org).includes(type) || lawAsks(st, s, org).includes(type) || forTheAgencies(s, org, type);

/** The kinds of document a government party uses. */
export function govUses(st: Pick<State, "orgs">, org: string): DocType[] {
  if (org === CUSTOMS) return CUSTOMS_USES;
  const o = st.orgs[org];
  if (o?.kind !== "agency") return [];
  return [...AGENCY_BASE, ...agencyOwn(o)];
}

/**
 * Does this government party use this document? Its kind is one it works with, or it answers a question that party
 * asked on the file. Any other party: yes (the release decides).
 */
export function govNeeds(st: Pick<State, "docs" | "orgs">, s: Shipment, org: string, id: string): boolean {
  if (!isGov(st, org)) return true;
  const d = st.docs[id];
  if (!d) return false;
  // (a document a party added beyond the checklist is between the companies on the file: customs and the agencies take
  // the checklist's documents and the answers to their own questions, never one nobody asked them for, but for what the
  // customs value rests on, an insurance the buyer took under FOB, say (value.ts valueRestsOn); the owner, 17 November,
  // after manual run E1 sent customs an added packing list 1,000 kg short)
  if (offChecklist(s, id)) return answersFor(s, org, id) || (org === CUSTOMS && valueRestsOn(st, s).some((d) => d.id === id));
  // (a document a party asked for is between it and the company it asked, unless it is the importer's own, which it sends
  // on like the rest: engine.ts isAsk, importersAsk)
  if (askerOfDoc(st, s, id) && !importersAsk(st, s, id)) return false;
  // (what only the letter of credit calls for is the sale's and its banks': engine.ts creditOnly)
  if (usesHere(st, s, org, d.type) && valuationUses(st, s, d.type) && !creditOnly(st, s, d.type)) return true;
  return answersFor(s, org, id);
}

/** The document was sent in answer to this government party's own question (a freight invoice for the CIF value, a
 * remittance proving the price paid, a laboratory report). */
export const answersFor = (s: Shipment, org: string, id: string) =>
  s.checklist.some((i) => fromQuestion(i) && rowDocId(i) === id && (customsQuestions(s).find((q) => q.id === rowQuestion(i))?.org ?? CUSTOMS) === org)
  // or sent with a reply to its question (actions.ts replyQuestion)
  || customsQuestions(s).some((q) => (q.org ?? CUSTOMS) === org && !!questionThread(q)?.some((x) => x.doc === id));

/** A checklist item of a kind this government party has no use for, or another party's question: not shown to it at all. */
export function govSkips(st: Pick<State, "orgs" | "docs">, s: Shipment, org: string, type: DocType, question?: string): boolean {
  if (!isGov(st, org) || (usesHere(st, s, org, type) && valuationUses(st, s, type))) return false;
  return !question || (customsQuestions(s).find((q) => q.id === question)?.org ?? CUSTOMS) !== org;
}
