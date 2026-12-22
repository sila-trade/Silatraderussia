
import { type Bi, lowerFirst, lowerFirstRu, ruOf } from "../i18n";
import { bankCalls, eucp } from "./bank";
import { billOn, CARRIAGE_TYPES, docOn, ORIGINAL_CERTS, ORIGINALS_BILLS } from "./catalog";
import { isReleased, originalsHow } from "./engine";
import type { DocType, OriginalsSet, Shipment, State } from "./types";
import { throughBanks } from "./types";

const b = (en: string, ru?: string): Bi => ({ en, ru });

export { ORIGINAL_CERTS };
/**
 * What goes on paper whatever else is electronic: the certificates an agency takes as originals, and a bill of exchange.
 * A bill of exchange is a paper document (48-ФЗ of 11.03.1997; the Uniform Law on bills of exchange, Geneva 1930): the buyer accepts the
 * draft by signing it, and an unpaid one is protested on it (the owner, 6 November). With an eBL, they still reach the
 * importer's bank by courier.
 */
const PAPER_ONLY: DocType[] = [...ORIGINAL_CERTS, "BOE"];

/** How documents go with the goods overland: with the truck (CMR art. 6 § 2 g), or attached to the rail consignment
 * note, with the train (СМГС ст. 22 § 1); else not with the goods. */
export const withGoods = (s: Pick<Shipment, "mode">): "truck" | "train" | undefined => (s.mode === "land" ? "truck" : s.mode === "rail" ? "train" : undefined);
/**
 * What travels on paper once the goods are shipped: a paper bill of lading's full set (one original is handed to the
 * shipping agent for the delivery order) and the certificates an agency takes as originals. By courier to the importer;
 * through the banks under a credit or a collection, with the documents (bank-set); by road, with the truck. `from`: who
 * holds them, the bill's sender.
 */
type Owed = { bills: boolean; certs: DocType[]; how: "courier" | "bank" | "truck" | "train"; to: string; from: string };
export function originalsOwed(st: Pick<State, "docs"> & Partial<Pick<State, "bankSets">>, s: Shipment, by?: string): Owed | undefined {
  // another supplier on the file sends the original certificates it sent itself, to the importer, once the goods are
  // shipped (its deal is outside the file's terms: never through the banks)
  if (by && s.suppliers?.includes(by)) {
    const own = ORIGINAL_CERTS.filter((t) => s.checklist.some((i) => i.type === t && !!i.doc && i.owner === by));
    if (!own.length || !s.checklist.some((i) => CARRIAGE_TYPES.includes(i.type) && !!i.doc)) return undefined;
    return { bills: false, certs: own, how: withGoods(s) ?? "courier", to: s.importer, from: by };
  }
  const all = fileOriginals(st, s);
  // each holder sends what it holds: where the bills' sender is another company than the certificates' (the line issuing
  // the paper set after an eBL switched to paper), the supplier sends its original certificates itself, by the same way,
  // recorded apart (audit R2-69: the line was shown sending the supplier's phytosanitary original, and the supplier was
  // never asked to send it)
  const apart = all && certsApartFrom(s, all);
  if (!all || !apart) return all;
  return by === apart ? { bills: false, certs: all.certs, how: all.how === "bank" ? "bank" : withGoods(s) ?? "courier", to: all.to, from: apart } : { ...all, certs: [] };
}
/** The company that sends the file's original certificates apart from the bills: their owner, where the bills go from
 * another company that doesn't hold them (originalsOwed). */
function certsApartFrom(s: Shipment, all: Owed): string | undefined {
  if (!all.bills || !all.certs.length) return undefined;
  const owner = s.checklist.find((i) => all.certs.includes(i.type) && !!i.doc && !s.suppliers?.includes(i.owner))?.owner ?? s.exporter;
  return owner !== all.from && !s.handedTo?.some((h) => h.from === owner && h.to === all.from) ? owner : undefined;
}
/** Whether `org` sends its originals apart from the file's main sending (recorded under its own name). */
const sendsApart = (st: Pick<State, "docs"> & Partial<Pick<State, "bankSets">>, s: Shipment, org: string) => {
  const all = fileOriginals(st, s);
  return !!all && certsApartFrom(s, all) === org;
};
function fileOriginals(st: Pick<State, "docs"> & Partial<Pick<State, "bankSets">>, s: Shipment): Owed | undefined {
  // (a bill of lading, or by road the multimodal bill from origin)
  const bl = s.checklist.find((i) => ORIGINALS_BILLS.includes(i.type) && !!i.doc);
  const bill = bl?.doc ? st.docs[bl.doc] : undefined;
  // (an eBL switched to paper: the line issues the paper set to its holder, which sends it on unless it is the importer)
  const paper = bill?.ebl?.state === "paper" ? bill.ebl : undefined;
  // (the carrier, or a forwarder issuing its own bill, issues the full set to the shipper, which sends it on: the
  // supplier, or the company it handed its documents to; TRADE-FLOWS S9, S11, КТМ РФ ст. 144–148)
  const shipper = (by?: string) => (!by || by === s.importer || by === s.exporter || s.handedTo?.some((h) => h.from === s.exporter && h.to === by) ? by : s.exporter);
  const holder = paper ? (paper.holder === s.importer ? paper.carrier : paper.holder) : shipper(bill?.submittedBy);
  // (a bill the importer's own carrier issued to it, under EXW, is in its hands already: Incoterms 2020 EXW B6)
  // (a bill found wrong before its originals go out, its consignee not the licence holder or sent back, is corrected first:
  // its set goes once the carrier issues the corrected bill, never a set it must take back. Already out, the set goes
  // back to its sender for the corrected bill: actions.ts returnItem, B5 by hand on Test, 8 Nov)
  const correcting = bl?.state === "needs_correction" && !s.originalsSent;
  const bills = !!bill && (!bill.ebl || !!paper) && s.billKind !== "swb" && !!s.originals && s.originals.how !== "telex" && holder !== s.importer && !correcting;
  // (the original certificates the file's own sender has: another supplier sends its own, above)
  // (the draft only through the banks, where it is presented: under an eUCP credit, sent beside the presentation)
  const certs = (s.bank && throughBanks(s) ? PAPER_ONLY : ORIGINAL_CERTS).filter((t) => s.checklist.some((i) => i.type === t && !!i.doc && !s.suppliers?.includes(i.owner)));
  if (!bills && !certs.length) return undefined;
  // they go once the goods are shipped, with the transport document (by road, with the truck)
  if (!s.checklist.some((i) => CARRIAGE_TYPES.includes(i.type) && !!i.doc)) return undefined;
  const certFrom = (ts: DocType[]) => s.checklist.find((i) => ts.includes(i.type) && !!i.doc && !s.suppliers?.includes(i.owner))?.owner ?? s.exporter;
  // paid through the banks, what the credit or the collection calls for travels with the documents to the importer's
  // bank, which releases them against payment or acceptance (a collection carries the seller's certificates with its
  // documents). A bill its sender sends otherwise (a third original straight to the buyer, as a credit may allow), and a
  // certificate the credit doesn't call for (the bank disregards it, UCP 600 Art. 14(g)), go to the importer direct
  // (under an eUCP credit the bank waits for no paper: the bills and the certificates go to the importer direct, unless
  // the seller sent paper originals to the bank beside the presentation, where they go through it as under UCP 600)
  const viaBank = (st.bankSets ?? []).some((x) => x.shipment === s.id && x.to === s.bank && !x.replacedBy && !!x.originalsSent);
  // paid through the banks with no bank named yet: nothing goes anywhere until the importer names it, the originals
  // travelling through it, never to the importer direct (URC 522 Art. 4; B2, 8 Nov: a D/A seller was told to courier
  // the bills to the buyer)
  if (throughBanks(s) && !s.bank) return undefined;
  if (s.payment === "lc" && eucp(st, s) && !viaBank) { const direct = certs.filter((t) => t !== "BOE"); return bills || direct.length ? { bills, certs: direct, how: !(bills && s.multimodal) ? withGoods(s) ?? "courier" : "courier", to: s.importer, from: bills ? holder! : certFrom(direct) } : undefined; }
  if (throughBanks(s) && s.bank) {
    const calls = bankCalls(st, s), direct = certs.filter((t) => !calls.includes(t) && t !== "BOE"), bill2 = bills && s.originals!.how !== "bank";
    if (!bill2 && !direct.length) return { bills, certs, how: "bank", to: s.bank, from: bills ? holder! : certFrom(certs) };
    return { bills: bill2, certs: direct, how: !(bills && s.multimodal) ? withGoods(s) ?? "courier" : "courier", to: s.importer, from: bill2 ? holder! : certFrom(direct) };
  }
  return { bills, certs, how: !(bills && s.multimodal) ? withGoods(s) ?? "courier" : "courier", to: s.importer, from: bills ? holder! : certFrom(certs) };
}

/** The originals `org` sends: another supplier its own certificates, anyone else the file's (the bills and the rest). */
export const originalsFor = (st: Pick<State, "docs"> & Partial<Pick<State, "bankSets">>, s: Shipment, org: string) => originalsOwed(st, s, org);
/** The originals `org` is still to send: those it owes (originalsFor), none once customs released the goods, what they
 * were for being past. The act table, the card and the right to record sending read it. */
export const originalsExpected = (st: Pick<State, "docs"> & Partial<Pick<State, "bankSets">>, s: Shipment, org: string) => (isReleased(s) ? undefined : originalsFor(st, s, org));
/** Whether `org` still sends originals it holds: owed by it and not yet recorded sent (its link stays open for it, view.ts
 *  linkLive). */
export const owesOriginals = (st: Pick<State, "docs"> & Partial<Pick<State, "bankSets">>, s: Shipment, org: string) =>
  originalsFor(st, s, org)?.from === org && !originalsSentBy(st, s, org);
/** Whether `org` recorded sending its originals: another supplier, or the supplier sending its certificates apart from
 * the bills, under its own name; anyone else, the file's sending. */
export const originalsSentBy = (st: Pick<State, "docs"> & Partial<Pick<State, "bankSets">>, s: Shipment, org: string) =>
  (s.suppliers?.includes(org) || sendsApart(st, s, org) ? s.originalsSentBy?.[org] : s.originalsSent);
/** What a recorded sending carried, as it was then: never a certificate signed since (a sending recorded before the
 * set was kept, what is owed now). */
export const sentSet = (sent: { what?: OriginalsSet } | undefined, owed: OriginalsSet): OriginalsSet => sent?.what ?? { bills: owed.bills, certs: owed.certs };

/** A document that goes only on paper (PAPER_ONLY): with an eBL it still travels to the bank by courier. */
export const paperOnly = (t: string) => PAPER_ONLY.includes(t as DocType);
/** What in a set goes only on paper (PAPER_ONLY): with an eBL it still travels to the bank by courier. */
export const paperCerts = (st: Pick<State, "docs">, docs: string[]) => docs.filter((d) => PAPER_ONLY.includes(st.docs[d]?.type as DocType));
/** Those the bank waits for on paper: none under an eUCP credit, where they go to the importer direct (originalsOwed). */
export const certsToBank = (st: Pick<State, "docs">, s: Shipment, docs: string[]) => (s.payment === "lc" && eucp(st, s) ? [] : paperCerts(st, docs));

/** The originals in words: "the 3 original bills of lading and the original health certificate". */
export function originalsWhat(s: Shipment, owed: { bills: boolean; certs: DocType[] }): Bi {
  const parts: Bi[] = [];
  if (owed.bills) parts.push(b(`the ${s.originals?.issued ? `${s.originals.issued} ` : ""}original ${billOn(s).en.replace("bill of", "bills of")}`, `оригиналы документа «${lowerFirstRu(ruOf(billOn(s)))}»${s.originals?.issued ? ` (${s.originals.issued})` : ""}`));
  for (const t of owed.certs) parts.push(b(`the original ${lowerFirst(docOn(s, t).en)}`, `оригинал документа «${lowerFirstRu(ruOf(docOn(s, t)))}»`));
  return b(parts.map((x) => x.en).join(parts.length > 2 ? ", " : " and ").replace(/, ([^,]*)$/, " and $1"), parts.map((x) => ruOf(x)).join(parts.length > 2 ? ", " : " и ").replace(/, ([^,]*)$/, " и $1"));
}

/** How a paper bill's originals travel, as the file has it (actions.ts originalsHow): through the banks under a credit
 * or a collection, else by courier or, as the importer agreed with the supplier, surrendered at origin. */
export const originalsRoute = (s: Pick<Shipment, "payment" | "originals">): Bi => ({
  bank: { en: "Sent through the banks, under the file's payment terms", ru: "Направлено через банки, по условиям оплаты досье" },
  courier: { en: "Sent by courier, as agreed on the file", ru: "Направлено курьером, как согласовано в досье" },
  telex: { en: "Surrendered at origin (telex release), as agreed on the file", ru: "Сдано в месте отправления (телекс-релиз), как согласовано в досье" },
})[originalsHow(s)];
