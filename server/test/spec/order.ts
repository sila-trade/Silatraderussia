// The trade's order and who may see what (FINISH-PLAN stage 1, part B), written from docs/build/TRADE-FLOWS.md (the
// spine S1–S21, the payment terms P1–P4, the routing matrix §7, what never goes to customs §8) and the rules it cites,
// apart from the app's code. Stage 2 compares the app's orders (workflow/flows.ts), its walks and its views with it.

export type Ref = { law: string; art?: string[] };
const r = (law: string, ...art: string[]): Ref => ({ law, ...(art.length ? { art } : {}) });

/** The settings an order holds under; an order with none holds on every file. */
export type When = { payment?: ("advance" | "open" | "lc" | "dp" | "da")[]; bill?: ("paper" | "swb" | "ebl" | "telex")[]; mode?: ("sea" | "air" | "land")[];
  buyerCarries?: boolean; deposit?: boolean; multimodal?: boolean; financing?: boolean; permit?: boolean };
/** What never happens before what (`first` before `then`), the trade's step behind it, and its source. */
export type Order = { first: string; then: string; when?: When; step: string; cite: Ref[] };

const UCP = (...a: string[]) => r("icc-ucp600", ...a);
const URC = (...a: string[]) => r("icc-urc522", ...a);
const CCL = (...a: string[]) => r("gcc-ccl", ...a);
const INCO = (...a: string[]) => r("icc-incoterms-2020", ...a);

export const ORDER: Order[] = [
  // the deal
  { first: "the proforma invoice", then: "the payment in advance", when: { payment: ["advance"] }, step: "S3, P1.1", cite: [] },
  { first: "the proforma invoice", then: "the application for the credit", when: { payment: ["lc"] }, step: "P4.1, P4.2", cite: [UCP("4")] },
  { first: "the credit issued", then: "the goods loaded", when: { payment: ["lc"] }, step: "S4, P4.9", cite: [UCP("7")] },
  { first: "the credit issued", then: "the applicant's check of it", when: { payment: ["lc"] }, step: "P4.5", cite: [] },
  { first: "the payment in advance (the deposit, where paid in part)", then: "the goods loaded", when: { payment: ["advance"] }, step: "P1.3", cite: [] },
  { first: "the collecting bank agreed", then: "the documents presented to the importer", when: { payment: ["dp", "da"] }, step: "P3.1, P3.6", cite: [URC("3")] },
  // at origin
  { first: "the goods loaded", then: "the transport document issued", step: "S8, S9", cite: [INCO("A4", "B4")] },
  { first: "the export clearance", then: "the goods loaded", step: "S7", cite: [INCO("A7", "B7")] },
  { first: "the import permit of the body that licenses the goods", then: "the exporting country's phytosanitary or veterinary certificate", when: { permit: true }, step: "§6", cite: [r("gcc-agri-quarantine", "15")] },
  { first: "the multimodal bill issued and the goods sailed", then: "the declaration at the first GCC point of entry", when: { mode: ["land"], multimodal: true }, step: "S9b", cite: [CCL("69", "70", "71", "72", "73")] },
  // the documents travel
  { first: "the transport document", then: "the documents to the remitting bank", when: { payment: ["dp", "da"] }, step: "P3.3", cite: [URC("4")] },
  { first: "the documents received by the collecting bank", then: "their presentation to the importer", when: { payment: ["dp", "da"] }, step: "P3.5, P3.6", cite: [URC("5", "6")] },
  { first: "the importer's payment", then: "the documents released", when: { payment: ["dp"] }, step: "P3.8", cite: [URC("7")] },
  { first: "the importer's acceptance of the draft", then: "the documents released", when: { payment: ["da"] }, step: "P3.8", cite: [URC("7")] },
  { first: "the payment (D/P) or the payment at maturity (D/A)", then: "the proceeds remitted to the seller", when: { payment: ["dp", "da"] }, step: "P3.9", cite: [URC("16")] },
  { first: "the goods shipped", then: "the presentation under the credit", when: { payment: ["lc"] }, step: "P4.10", cite: [UCP("14")] },
  { first: "the bank's notice of refusal", then: "the applicant's waiver", when: { payment: ["lc"] }, step: "P4.13b, P4.14", cite: [UCP("16")] },
  { first: "the issuing bank honoured (complying, or on the applicant's waiver it accepts)", then: "the documents released to the importer", when: { payment: ["lc"] }, step: "P4.13a, P4.16", cite: [UCP("15", "16")] },
  { first: "the importer paid the bank, signed its trust receipt or agreed its Murabaha sale", then: "the documents released", when: { payment: ["lc", "dp"], financing: true }, step: "P4.15", cite: [] },
  { first: "a copy of the transport document", then: "the balance paid", when: { payment: ["advance"], deposit: true }, step: "P1.3a", cite: [] },
  { first: "the balance received by the seller", then: "the title let go (the originals sent, the telex release or the eBL's transfer)", when: { payment: ["advance"], deposit: true }, step: "P1.3b", cite: [] },
  // arrival
  { first: "the goods arrived", then: "the delivery order", when: { mode: ["sea", "air"] }, step: "S12, S13", cite: [r("kw-dl-28-1980", "184", "185")] },
  { first: "an original bill endorsed to the importer surrendered, or the eBL surrendered, or the telex release recorded, or the consignee identified (a waybill), or a bank's shipping guarantee", then: "the delivery order", when: { mode: ["sea"] }, step: "S13, §5, P4.x", cite: [r("kw-dl-28-1980", "184", "185")] },
  { first: "the bank released the documents, or a shipping guarantee given", then: "the delivery order", when: { mode: ["sea"], payment: ["lc", "dp", "da"], bill: ["paper", "ebl"] }, step: "P3.10, P4.17, P4.x", cite: [] },
  { first: "the goods arrived and the original bills still with the bank", then: "a shipping guarantee", when: { payment: ["lc"] }, step: "P4.x", cite: [] },
  { first: "an original bill surrendered", then: "the shipping guarantee returned", when: { payment: ["lc"] }, step: "P4.x", cite: [] },
  // customs
  { first: "the broker's appointment, the delivery order (sea, air), the invoice, packing list, certificate of origin and the permits the lines need", then: "the declaration", step: "S14", cite: [CCL("47", "48", "110", "111")] },
  { first: "the audit, the inspection, the payment and every body's approval", then: "customs' release", step: "S17, S18", cite: [CCL("24", "63")] },
];

/** The parties of the routing matrix. */
export type Party = "importer" | "broker" | "supplier" | "buyer's bank" | "seller's bank" | "carrier" | "customs";

/** Who must never get a document: the matrix's "Never" cells and §8 (a hard rule; "No", no use for it, isn't listed). */
export const NEVER: Record<string, Party[]> = {
  "proforma invoice": ["carrier", "customs"],
  "sales contract": ["carrier"],
  "credit application": ["broker", "supplier", "seller's bank", "carrier", "customs"],
  "letter of credit": ["broker", "carrier", "customs"],
  "insurance certificate": ["carrier"],
  "delivery order": ["supplier", "buyer's bank", "seller's bank"],
  "broker's appointment": ["supplier", "buyer's bank", "seller's bank"],
  "import licence": ["supplier", "seller's bank"],
  "customs declaration": ["supplier", "buyer's bank", "seller's bank"],
  "agency release": ["supplier", "buyer's bank", "seller's bank"],
  // §8: every bank and payment paper, never to customs as part of the declaration (a valuation query is the importer's
  // own choice, through its broker)
  "refusal notice": ["customs"], "waiver": ["customs"], "bill of exchange": ["customs"], "collection instruction": ["customs"],
  "acceptance": ["customs"], "payment advice": ["customs"], "shipping guarantee": ["customs"], "trust receipt": ["customs"],
  "transfer confirmation": ["customs"],
};

/** The source of NEVER. */
export const NEVER_CITE: Ref[] = [UCP("4"), CCL("27", "58")];
