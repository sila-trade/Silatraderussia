// The core's spec (docs/build/MVP-PLAN.md Step 2): what an import into Russia asks of the trade, the broker and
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
  mode: "sea" | "air" | "land" | "rail";
  /** the sea transport document's form */
  bill?: "paper" | "swb" | "ebl";
  /** the goods' origin: a country using the EAEU's tariff preferences, its goods on the Commission's list, or elsewhere */
  origin: "preference" | "other";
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
    // customs declares from the commercial invoice; it is among the declaration's documents (ТК ЕАЭС ст. 108); export clearance at origin
    // needs it before the goods leave (Incoterms A7)
    { doc: "commercial invoice", from: "supplier", when: "before_shipping", cite: [r("eaeu-customs-code", "108"), r("icc-incoterms-2020", "A7")] },
    // the packing list, with the invoice, as a broker asks for both: the declaration states each line's packages, their
    // kind and its gross and net weight (графы 31, 35, 38 ДТ, Решение КТС № 257), and the packing list gives them; it
    // comes off once an invoice that gives them itself is in (ТК ЕАЭС ст. 108 п. 2)
    { doc: "packing list", from: "supplier", when: "before_shipping", cite: [r("eaeu-customs-code", "108"), r("cu-257-2010", "A1-15")] },
    // the certificate of origin on form A, from the authorised body of the country the goods are of, for the tariff
    // preference only (EAEU Treaty Art. 36; Решение Совета ЕЭК № 60, пп. 24, 27, 65); for other goods the invoice states
    // the origin
    ...(x.origin === "preference" ? [{ doc: "certificate of origin", from: "supplier" as From, when: "before_shipping" as When, cite: [r("eaeu-treaty", "36"), r("eec-60-2018", "A1-24", "A1-65")] }] : []),
    // the broker's appointment by the importer: the broker clears on it (ТК ЕАЭС ст. 405)
    { doc: "broker's appointment", from: "importer", when: "before_declaration", cite: [r("eaeu-customs-code", "405")] },
    // the proforma, before any payment: the importer's bank takes it with the credit application or the transfer (S3)
    { doc: "proforma invoice", from: "supplier", when: "before_shipping", cite: [r("icc-ucp600", "4")] },
  ];
  // the transport document, issued by the carrier (or the forwarder issuing its own) when the goods are loaded (S9): from
  // the party that books the carriage (Incoterms A4/B4), the supplier under C and D terms until it names its forwarder or
  // line, the buyer's forwarder under E and F terms
  // (by rail the СМГС consignment note, the documents for customs attached to it: СМГС ст. 15, 22)
  const transport = x.mode === "air" ? "air waybill" : x.mode === "land" ? "road consignment note" : x.mode === "rail" ? "rail consignment note" : x.bill === "swb" ? "sea waybill" : x.bill === "ebl" ? "electronic bill of lading" : "bill of lading";
  out.push({ doc: transport, from: BUYER_CARRIES.includes(x.incoterm) ? "carrier" : "supplier", when: "at_shipment", cite: [r("icc-incoterms-2020", "A4", "B4"), ...(x.mode === "sea" ? [r("ru-ktm", "142", "143", "144")] : [r("eaeu-customs-code", "89")]), ...(x.mode === "rail" ? [r("smgs", "15", "22")] : [])] });
  // the delivery order, issued by the line's agent once the goods arrive, against the bill of lading, and collected by
  // the importer's side to take the goods from the terminal once customs releases them: by sea. By air the terminal, a
  // temporary storage warehouse, hands the goods out itself on customs' electronic notice of their release (ТК ЕАЭС
  // ст. 102); by road the carrier presents the goods at the border (S13, §5); by rail the station of destination hands
  // the goods and the consignment note to the consignee (СМГС ст. 26). The declaration doesn't wait for it (ТК ЕАЭС
  // ст. 104, 114)
  if (x.mode === "sea") out.push({ doc: "delivery order", from: "importer side", when: "on_arrival", cite: [r("ru-ktm", "147"), r("eaeu-customs-code", "104", "114")] });
  // the freight the buyer pays its carrier enters the customs value (to the place of arrival in the Union): its invoice where the buyer books the main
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
  "commercial invoice": { broker: true, customs: true, cite: [r("eaeu-customs-code", "108")] },
  "packing list": { broker: true, customs: true, cite: [r("eaeu-customs-code", "108")] },
  "certificate of origin": { broker: true, customs: true, cite: [r("eaeu-customs-code", "108")] },
  "bill of lading": { broker: true, customs: true, cite: [r("eaeu-customs-code", "108")] },
  "sea waybill": { broker: true, customs: true, cite: [r("eaeu-customs-code", "108")] },
  "air waybill": { broker: true, customs: true, cite: [r("eaeu-customs-code", "108")] },
  "road consignment note": { broker: true, customs: true, cite: [r("eaeu-customs-code", "89")] },
  "rail consignment note": { broker: true, customs: true, cite: [r("eaeu-customs-code", "89"), r("smgs", "22")] },
  "delivery order": { broker: true, customs: true, cite: [r("eaeu-customs-code", "108")] },
  "broker's appointment": { broker: true, customs: true, cite: [r("eaeu-customs-code", "405")] },
  // the freight enters the customs value
  "freight invoice": { broker: true, customs: true, cite: [r("icc-incoterms-2020", "B4")] },
  // under CIF and CIP the insured value is in the invoice's price, from which the broker declares; whether customs asks
  // for the certificate is unconfirmed (TRADE-FLOWS §8): it supports the CIF value, so it goes
  "insurance certificate": { broker: false, customs: true, cite: [r("icc-incoterms-2020", "A5")] },
  "proforma invoice": { broker: false, customs: false, cite: [r("icc-ucp600", "4")] },
  "letter of credit": { broker: false, customs: false, cite: [r("icc-ucp600", "4")] },
  // paid before the goods are declared: the declaration lists it in box 44 (code 04023), and customs may ask for it to
  // check the price actually paid
  "transfer confirmation": { broker: true, customs: false, cite: [r("cu-378-2010", "A8-4"), r("eec-board-42-2018", "A1-8")] },
  "bill of exchange": { broker: false, customs: false, cite: [r("icc-urc522", "7")] },
};

/** A shipment's shapes walked by the comparison: each dimension's every value, against a common shape. */
export const BASE: Shape = { mode: "sea", bill: "paper", origin: "other", incoterm: "CIF", payment: "open" };
export const SHAPES: Shape[] = [
  BASE,
  { ...BASE, bill: "swb" }, { ...BASE, bill: "ebl" }, { ...BASE, mode: "air", bill: undefined, incoterm: "CIP" }, { ...BASE, mode: "land", bill: undefined, incoterm: "DAP" }, { ...BASE, mode: "rail", bill: undefined, incoterm: "CPT" },
  { ...BASE, origin: "preference" },
  ...(["EXW", "FCA", "FAS", "FOB", "CFR", "CPT", "CIP", "DAP", "DPU", "DDP"] as const).map((incoterm) => ({ ...BASE, incoterm })),
  ...(["advance", "lc", "dp", "da"] as const).map((payment) => ({ ...BASE, payment })),
];
