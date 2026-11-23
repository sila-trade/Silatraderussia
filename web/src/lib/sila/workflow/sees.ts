import { CARRIAGE_TYPES } from "../catalog";
import { authority } from "../law";
import { CUSTOMS, docsOn, seesDoc } from "../view";
import type { DocType, Shipment, State } from "../types";
import { fromQuestion, rowDocId } from "../rows";

// Who must never see a document, as the trade has it (docs/build/TRADE-FLOWS.md §7, the document routing matrix, and
// §8, what never goes to customs or the agencies): the hard rules ("Never"), checked at every step of every walk against
// what each party on the file sees in Sila. What a party merely has no use for ("No") isn't a rule here.

/** The parts a company plays on a file, as the routing matrix names them. */
export type Role = "importer" | "broker" | "supplier" | "buyerBank" | "sellerBank" | "carrier" | "customs" | "agency";

/** `except`: the bodies the rule leaves out, by the authority an agency is (law.ts). */
export type Never = { types: DocType[]; roles: Role[]; why: string; ref: string; except?: string[] };

/** The documents of carriage, by every mode. */
const CARRIAGE: DocType[] = [...CARRIAGE_TYPES, "TELEX"];
/** The banks' and the payment's own papers. */
const BANK_PAPERS: DocType[] = ["LC", "BOE", "PN", "GUARANTEE", "PAYREQ", "REMIT", "SETTLE", "DCA", "BANKADV", "BANKREF"];
/** What the declaration and the agencies' decisions on it are: the importer's side and the authorities' business. */
// (the documents of conformity and the registrations, ТР ЕАЭС certificates and declarations, СГР, the registration
// certificate, are the goods' own: the supplier makes them or holds them, and a credit may call for them)
const CLEARANCE: DocType[] = ["DECL", "FOOD", "RELEASE", "DUTY"];

export const NEVER: Never[] = [
  { types: ["PROFORMA"], roles: ["carrier", "customs", "agency"], why: "the proforma is the sale's offer, no document of carriage or of the declaration", ref: "TRADE-FLOWS §7, §8" },
  { types: ["PO", "CONTRACT"], roles: ["carrier", "agency"], why: "the sales contract stays between the buyer, the seller and their banks", ref: "TRADE-FLOWS §7, §8" },
  { types: ["LC"], roles: ["broker", "carrier", "customs", "agency"], why: "the credit stays between the applicant, the beneficiary and their banks", ref: "TRADE-FLOWS §7 (UCP 600 Art. 4)" },
  { types: BANK_PAPERS, roles: ["customs", "agency"], why: "bank and payment papers never go to customs or an agency, unless the importer gives them in answer to a valuation query", ref: "TRADE-FLOWS §8 (WTO Valuation Decision 6.1)" },
  { types: ["INSCERT", "INSPOL"], roles: ["carrier", "agency"], why: "the insurance is the sale's, never the carrier's or an agency's", ref: "TRADE-FLOWS §7, §8" },
  { types: CARRIAGE, roles: ["agency"], why: "an agency rules on the goods, not their carriage", ref: "TRADE-FLOWS §7" },
  { types: ["DO", "MANDATE", ...CLEARANCE], roles: ["supplier", "buyerBank", "sellerBank"], why: "the delivery order, the broker's appointment and the clearance are the importer's side's", ref: "TRADE-FLOWS §7 (EAEU Customs Code Arts. 83, 84, 401)" },
  { types: ["IL"], roles: ["supplier", "sellerBank"], why: "the importer's licence and company papers stay with the importer, its broker and its bank", ref: "TRADE-FLOWS §7" },
  { types: ["AGENCY"], roles: ["supplier", "sellerBank"], why: "the approval a licensing body gives the importer stays with the importer, its broker and its bank", ref: "TRADE-FLOWS §7" },
];

/** The parts `org` plays on the file. */
export function rolesOn(st: Pick<State, "orgs">, s: Shipment, org: string): Role[] {
  const out: Role[] = [];
  if (org === s.importer) out.push("importer");
  if (org === s.broker) out.push("broker");
  if (org === s.exporter) out.push("supplier");
  if (org === s.bank) out.push("buyerBank");
  if (org === s.sellerBank) out.push("sellerBank");
  if (org === s.line || org === s.agent) out.push("carrier");
  if (org === CUSTOMS) out.push("customs");
  else if (st.orgs[org]?.kind === "agency") out.push("agency");
  return out;
}

/** A document a party sees on the file that a rule says it never should. */
export type Leak = { org: string; doc: string; type: DocType; role: Role; rule: Never };

/** Every document on the file a party sees against the routing matrix's hard rules (not the party's own documents). */
export function leaks(st: State, s: Shipment): Leak[] {
  const orgs = [...new Set([s.importer, s.broker, s.exporter, s.bank, s.sellerBank, s.line, s.agent, CUSTOMS, ...Object.keys(s.agencies ?? {}),
    ...Object.values(st.orgs).filter((o) => o.kind === "agency").map((o) => o.id)].filter((x): x is string => !!x && !!st.orgs[x]))];
  const out: Leak[] = [];
  for (const id of docsOn(s)) {
    const d = st.docs[id];
    if (!d) continue;
    // a document answering a question customs or an agency asked: the importer chose to give it (a valuation query)
    if (s.checklist.some((i) => rowDocId(i) === id && fromQuestion(i))) continue;
    for (const org of orgs) {
      if (org === d.issuer || org === d.submittedBy) continue;
      const roles = rolesOn(st, s, org);
      // a party with two parts sees what either part may (a carrier that is also the seller's forwarder)
      const hit = NEVER.find((r) => r.types.includes(d.type) && roles.length > 0 && roles.every((x) => r.roles.includes(x)) && !r.except?.includes(authority(st.orgs[org])));
      if (hit && seesDoc(st, s, org, id)) out.push({ org, doc: id, type: d.type, role: roles.find((x) => hit.roles.includes(x))!, rule: hit });
    }
  }
  return out;
}
