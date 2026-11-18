// The core's spec (docs/build/MVP-PLAN.md Step 2): what an import into Kuwait asks of the trade, the broker and
// customs, written from the law and practice in docs/build/TRADE-FLOWS.md (the spine S1–S21, the Incoterms table §3,
// the transport documents §5, the routing matrix §7, what never goes to customs §8) and the laws they cite, apart from
// the app's code. The tests (core-spec.test.ts) compare the app with it; a difference means the app or the card is
// wrong, and each one is decided, never papered over.
//
// Nothing here imports the app. Citations name the corpus instrument (web/public/law/<id>.json, or a reference entry in
// law.ts) and its articles, as in bodies.ts.

export type Ref = { law: string; art?: string[] };
const r = (law: string, ...art: string[]): Ref => ({ law, ...(art.length ? { art } : {}) });

/** A shipment as its opening states it, in the dimensions that change what the file must hold. */
export type Shape = {
  mode: "sea" | "air" | "land";
  /** the sea transport document's form */
  bill?: "paper" | "swb" | "ebl";
  /** the goods' origin: a GCC state, another Arab state (GAFTA), or elsewhere */
  origin: "gcc" | "arab" | "other";
  incoterm: "EXW" | "FCA" | "FAS" | "FOB" | "CFR" | "CIF" | "CPT" | "CIP" | "DAP" | "DPU" | "DDP";
  payment: "advance" | "open" | "lc" | "dp" | "da";
};

/**
 * Who owes a document to the file as it opens, by the part it plays: its issuer, or the party that obtains it from its
 * issuer (`importer side`: the importer, its broker, or the forwarder it named).
 */
export type From = "supplier" | "carrier" | "importer" | "importer side";
/**
 * When it is due, as the import runs: before the goods ship (export clearance and the payment need it), when they ship
 * (the carrier issues it on loading), once they arrive (the carrier's agent), or before the broker declares.
 */
export type When = "before_shipping" | "at_shipment" | "on_arrival" | "before_declaration";
/** A document the file must hold for a shipment of this shape, as it opens: what it is, from whom, by when, and why. */
export type Needed = { doc: string; from: From; when: When; cite: Ref[] };

const BUYER_CARRIES = ["EXW", "FCA", "FAS", "FOB"];
const SELLER_INSURES = ["CIF", "CIP"];

/**
 * The documents a shipment of this shape needs, whatever the goods (the goods' own certificates and approvals are the
 * bodies' cards: bodies.ts, goods.ts).
 */
export function needed(x: Shape): Needed[] {
  const out: Needed[] = [
    // customs declares from the commercial invoice; the original is attached (CCL Art. 27(1)); export clearance at origin
    // needs it before the goods leave (Incoterms A7)
    { doc: "commercial invoice", from: "supplier", when: "before_shipping", cite: [r("gcc-ccl", "27"), r("icc-incoterms-2020", "A7")] },
    // (no packing list as the file opens: the commercial invoice decides it, asked once the invoice doesn't give each
    // line's packages and weights and the shipping marks, Customs Instruction 43/2024; the owner, 31 October. Food keeps
    // it from the start, for its batches and expiry, as the goods' card says)
    // the original certificate of origin, from the chamber at origin, for a duty-free origin only: the GCC certificate for
    // GCC goods, the Arab certificate for GAFTA preference (S6, S14); for other goods the invoice states the origin
    // (Customs Instruction 43/2024)
    ...(x.origin === "gcc" || x.origin === "arab" ? [{ doc: "certificate of origin", from: "supplier" as From, when: "before_shipping" as When, cite: [r("gcc-ccl", "48"), r("kgac-instr-43-2024")] }] : []),
    // the broker's appointment by the importer: the broker clears on it (CCL Art. 110)
    { doc: "broker's appointment", from: "importer", when: "before_declaration", cite: [r("gcc-ccl", "110")] },
    // the proforma, before any payment: the importer's bank takes it with the credit application or the transfer (S3)
    { doc: "proforma invoice", from: "supplier", when: "before_shipping", cite: [r("icc-ucp600", "4")] },
  ];
  // the transport document, issued by the carrier (or the forwarder issuing its own) when the goods are loaded (S9): from
  // the party that books the carriage (Incoterms A4/B4), the supplier under C and D terms until it names its forwarder or
  // line, the buyer's forwarder under E and F terms
  const transport = x.mode === "air" ? "air waybill" : x.mode === "land" ? "road consignment note" : x.bill === "swb" ? "sea waybill" : x.bill === "ebl" ? "electronic bill of lading" : "bill of lading";
  out.push({ doc: transport, from: BUYER_CARRIES.includes(x.incoterm) ? "carrier" : "supplier", when: "at_shipment", cite: [r("icc-incoterms-2020", "A4", "B4"), ...(x.mode === "sea" ? [r("kw-dl-28-1980", "176", "177", "178")] : [r("gcc-ccl", "36")])] });
  // the delivery order, issued by the carrier's agent once the goods arrive and collected by the importer's side, which
  // endorses it to its broker: by sea and air; by road the goods are declared at the border against the carrier's
  // manifest (S13, §5)
  if (x.mode !== "land") out.push({ doc: "delivery order", from: "importer side", when: "on_arrival", cite: [r("kw-dl-28-1980", "184", "185"), r("gcc-ccl", "111")] });
  // foreign goods trucked in through a Saudi-facing border (Nuwaiseeb) entered the customs union at another member
  // state's port: the declaration there, its copy travelling with them under seal, shows the duty collected for
  // Kuwait's account, or the goods crossed in transit and are charged at the border (GCC customs union; CCL Arts. 69–73).
  // From the party that books the carriage, like the consignment note
  if (x.mode === "land" && x.origin !== "gcc") out.push({ doc: "customs declaration at the first point of entry", from: BUYER_CARRIES.includes(x.incoterm) ? "carrier" : "supplier", when: "at_shipment",
    cite: [r("gcc-ccl", "69", "70", "71", "72", "73")] });
  // the freight the buyer pays its carrier enters the customs value (CIF): its invoice where the buyer books the main
  // carriage (Incoterms B4)
  if (BUYER_CARRIES.includes(x.incoterm)) out.push({ doc: "freight invoice", from: "carrier", when: "before_declaration", cite: [r("icc-incoterms-2020", "B4")] });
  // the seller insures under CIF and CIP, and gives the buyer the certificate (Incoterms A5)
  if (SELLER_INSURES.includes(x.incoterm)) out.push({ doc: "insurance certificate", from: "supplier", when: "before_shipping", cite: [r("icc-incoterms-2020", "A5")] });
  // the payment's own papers: the credit, from the importer's bank, before the supplier ships (P4); the importer's
  // transfer before shipment (P1); the bill of exchange the buyer accepts under D/A (URC 522 Art. 7)
  if (x.payment === "lc") out.push({ doc: "letter of credit", from: "importer", when: "before_shipping", cite: [r("icc-ucp600", "4", "7")] });
  if (x.payment === "advance") out.push({ doc: "transfer confirmation", from: "importer", when: "before_shipping", cite: [] });
  if (x.payment === "da") out.push({ doc: "bill of exchange", from: "supplier", when: "at_shipment", cite: [r("icc-urc522", "7")] });
  return out;
}

/**
 * Who sees each document among the core parties, besides the importer (which sees every one on its file) and its
 * issuer: the broker, which declares from the declaration's documents, and customs, which gets them with the declaration
 * or before arrival where the importer consents (§7, §8). Bank and payment papers never go to customs, and the broker
 * declares without them; the proforma is neither a declaration document nor the broker's.
 */
export const SEES: Record<string, { broker: boolean; customs: boolean; cite: Ref[] }> = {
  "commercial invoice": { broker: true, customs: true, cite: [r("gcc-ccl", "27")] },
  "packing list": { broker: true, customs: true, cite: [r("gcc-ccl", "48")] },
  "certificate of origin": { broker: true, customs: true, cite: [r("gcc-ccl", "48")] },
  "bill of lading": { broker: true, customs: true, cite: [r("gcc-ccl", "48")] },
  "sea waybill": { broker: true, customs: true, cite: [r("gcc-ccl", "48")] },
  "air waybill": { broker: true, customs: true, cite: [r("gcc-ccl", "48")] },
  "road consignment note": { broker: true, customs: true, cite: [r("gcc-ccl", "36")] },
  // the duty paid at the first point of entry, or the transit the goods came under
  "customs declaration at the first point of entry": { broker: true, customs: true, cite: [r("gcc-ccl", "69", "72")] },
  "delivery order": { broker: true, customs: true, cite: [r("gcc-ccl", "111")] },
  "broker's appointment": { broker: true, customs: true, cite: [r("gcc-ccl", "110")] },
  // the freight enters the customs value
  "freight invoice": { broker: true, customs: true, cite: [r("icc-incoterms-2020", "B4")] },
  // under CIF and CIP the insured value is in the invoice's price, from which the broker declares; whether customs asks
  // for the certificate is unconfirmed (TRADE-FLOWS §8): it supports the CIF value, so it goes
  "insurance certificate": { broker: false, customs: true, cite: [r("icc-incoterms-2020", "A5")] },
  "proforma invoice": { broker: false, customs: false, cite: [r("icc-ucp600", "4")] },
  "letter of credit": { broker: false, customs: false, cite: [r("icc-ucp600", "4")] },
  "transfer confirmation": { broker: false, customs: false, cite: [] },
  "bill of exchange": { broker: false, customs: false, cite: [r("icc-urc522", "7")] },
};

/** A shipment's shapes walked by the comparison: each dimension's every value, against a common shape. */
export const BASE: Shape = { mode: "sea", bill: "paper", origin: "other", incoterm: "CIF", payment: "open" };
export const SHAPES: Shape[] = [
  BASE,
  { ...BASE, bill: "swb" }, { ...BASE, bill: "ebl" }, { ...BASE, mode: "air", bill: undefined }, { ...BASE, mode: "land", bill: undefined, origin: "gcc", incoterm: "DAP" },
  // foreign goods trucked in through Nuwaiseeb
  { ...BASE, mode: "land", bill: undefined, origin: "other", incoterm: "DAP" },
  { ...BASE, origin: "gcc" }, { ...BASE, origin: "arab" },
  ...(["EXW", "FCA", "FAS", "FOB", "CFR", "CPT", "CIP", "DAP", "DPU", "DDP"] as const).map((incoterm) => ({ ...BASE, incoterm })),
  ...(["advance", "lc", "dp", "da"] as const).map((payment) => ({ ...BASE, payment })),
];
