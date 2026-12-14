// Incoterms 2020 (ICC): the rules a sale is made on, and what each makes the buyer and the seller do; DAT of the 2010
// edition, which a contract made on it keeps (the classifier of delivery terms of Решение КТС № 378, прил. 13, holds it).

/** The Incoterms 2020 rules: an invoice names one, with its place. */
export const INCOTERMS = ["EXW", "FCA", "FAS", "FOB", "CFR", "CIF", "CPT", "CIP", "DAP", "DPU", "DDP"] as const;
/** The rule of the 2010 edition a 2020 rule has no twin of: «Delivered at Terminal», which the 2020 edition renames DPU. */
export const INCOTERMS_2010 = ["DAT"] as const;
/** Every rule a contract may be made on: the 2020 rules, and DAT of the 2010 edition (A8-07). */
export type IncotermRule = (typeof INCOTERMS)[number] | (typeof INCOTERMS_2010)[number];
type Side = "buyer" | "seller";
/**
 * How each Incoterms 2020 rule splits the work (A4/B4 carriage, A5/B5 insurance, A3/B3 risk): who contracts and pays
 * the main carriage (and so names the forwarder), who must insure the goods, and who bears the risk while they travel.
 */
export const INCOTERM_RULES: Record<IncotermRule, { carriage: Side; insures?: Side; transitRisk: Side; seaOnly?: true; sellerClears?: true }> = {
  EXW: { carriage: "buyer", transitRisk: "buyer" },
  FCA: { carriage: "buyer", transitRisk: "buyer" },
  // the rules for sea and inland waterway transport only (Incoterms 2020, their introduction)
  FAS: { carriage: "buyer", transitRisk: "buyer", seaOnly: true },
  FOB: { carriage: "buyer", transitRisk: "buyer", seaOnly: true },
  CFR: { carriage: "seller", transitRisk: "buyer", seaOnly: true },
  CIF: { carriage: "seller", insures: "seller", transitRisk: "buyer", seaOnly: true },
  CPT: { carriage: "seller", transitRisk: "buyer" },
  CIP: { carriage: "seller", insures: "seller", transitRisk: "buyer" },
  DAP: { carriage: "seller", transitRisk: "seller" },
  DPU: { carriage: "seller", transitRisk: "seller" },
  // (the 2010 edition's DAT shares the goods as DPU does: the seller delivers them unloaded at the named terminal)
  DAT: { carriage: "seller", transitRisk: "seller" },
  // the seller clears the goods for import, as the importer of record
  DDP: { carriage: "seller", transitRisk: "seller", sellerClears: true },
};
/** What a file's or a document's incoterm makes each side do (undefined for a term that isn't an Incoterms 2020 rule). */
export const termsOf = (x?: string) => INCOTERM_RULES[incotermOf(x).rule as IncotermRule] as (typeof INCOTERM_RULES)[keyof typeof INCOTERM_RULES] | undefined;
/** The seller contracts the main carriage (C and D rules): the freight is in its price, and it names the forwarder. */
export const sellerCarries = (x?: string) => termsOf(x)?.carriage === "seller";
/** Who contracts the main carriage: the seller under C and D rules (Incoterms 2020 CPT A4), the buyer under E and F rules
 * (FCA B4: "the buyer must contract or arrange at its own cost for the carriage"). The carrier's own papers go through it. */
export const carriageBooker = (s: { incoterm?: string; importer: string; exporter: string }) => (sellerCarries(s.incoterm) ? s.exporter : s.importer);
/** The price covers the insurance: the seller insures (CIF, CIP) or bears the risk to the destination (D rules). */
export const insuranceInPrice = (x?: string) => { const t = termsOf(x); return t?.insures === "seller" || t?.transitRisk === "seller"; };
/**
 * The price carries the goods to their place of arrival in the Union (ТК ЕАЭС ст. 40 п. 1 пп. 4–6, п. 3): a C or D rule
 * pays the carriage only to the place it names, so one outside the Union leaves the carriage from there to the Union's
 * border to the buyer, and it is added to the value. `inUnion`: whether the named place lies in the Union (places.ts
 * placeInUnion); where Sila can't tell, the price is taken to carry them.
 */
export const carriesToArrival = (x?: string, inUnion?: boolean) => sellerCarries(x) && inUnion !== false;
/** The price covers the insurance to the place of arrival in the Union: as carriesToArrival, of the rules that insure or bear the risk. */
export const insuredToArrival = (x?: string, inUnion?: boolean) => insuranceInPrice(x) && inUnion !== false;
/** The buyer contracts the main carriage (E and F rules): it books the transport and names the forwarder. */
export const buyerCarries = (x?: string) => termsOf(x)?.carriage === "buyer";
/**
 * The price can carry the goods on past their arrival in the Union: the D rules and the C rules for any mode (CPT, CIP)
 * name a place of destination, which may lie inside it (rail from China through Kazakhstan to Moscow); the sea C rules
 * name the port of arrival. What such a price shows apart for after arrival stays out of the customs value (value.ts).
 */
export const carriesPastArrival = (x?: string) => { const r = incotermOf(x).rule; return r === "CPT" || r === "CIP" || r.startsWith("D"); };
/** The rules under which the buyer contracts the main carriage (E and F). */
export const BUYER_CARRIES = INCOTERMS.filter((r) => INCOTERM_RULES[r].carriage === "buyer");

/** The edition a term names after its place: «DAT Moscow (Incoterms 2010)». */
const EDITION = /\s*\(\s*Incoterms\s*®?\s*(2010|2020)\s*\)\s*$/i;
/**
 * An incoterm as a document states it, split into its rule (one of Incoterms 2020, or DAT of the 2010 edition), its place
 * and the edition it names ("(Incoterms 2010)"); DAT is of the 2010 edition whatever the text says, and refused when it
 * names 2020 (the edition renamed it DPU).
 */
export const incotermOf = (x?: string): { rule: string; place: string; edition?: "2010" | "2020" } => {
  const text = (x ?? "").trim(), said = text.match(EDITION)?.[1] as "2010" | "2020" | undefined;
  const [rule = "", ...place] = text.replace(EDITION, "").split(/\s+/);
  const r = rule.toUpperCase(), is2010 = (INCOTERMS_2010 as readonly string[]).includes(r) && said !== "2020";
  return (INCOTERMS as readonly string[]).includes(r) || is2010 ? { rule: r, place: place.join(" "), ...(is2010 ? { edition: "2010" as const } : said ? { edition: said } : {}) } : { rule: "", place: text };
};
