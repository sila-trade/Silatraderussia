// The customs value, the duty and customs' signals (FINISH-PLAN stage 1, parts A4 and A5), written from the law, the
// tariff and the owner's decisions, apart from the app's code. Sila's figures are estimates for the broker and customs:
// the customs system calculates the duty, and every decision stays with customs (CLAUDE.md).

export type Ref = { law: string; art?: string[] };
const r = (law: string, ...art: string[]): Ref => ({ law, ...(art.length ? { art } : {}) });

/**
 * What the customs value adds to the invoice's price under each Incoterms rule: the costs of bringing the goods to the
 * place of arrival in the Union's customs territory (freight, loading and handling, insurance), each an actual figure on
 * a document, never a percentage (ТК ЕАЭС Art. 39, 40: the transaction value and its additions). Under D rules the
 * price already carries the goods into Russia.
 */
export const ADDS: Record<string, { freight: boolean; insurance: boolean; origin: boolean; from: string }> = {
  EXW: { freight: true, insurance: true, origin: true, from: "the freight invoice, which under EXW carries the pick-up, export clearance and loading at origin, and the insurance certificate" },
  FCA: { freight: true, insurance: true, origin: false, from: "the freight invoice and the insurance certificate" },
  FAS: { freight: true, insurance: true, origin: false, from: "the freight invoice and the insurance certificate" },
  FOB: { freight: true, insurance: true, origin: false, from: "the freight invoice and the insurance certificate" },
  CFR: { freight: false, insurance: true, origin: false, from: "the insurance certificate" },
  CPT: { freight: false, insurance: true, origin: false, from: "the insurance certificate" },
  CIF: { freight: false, insurance: false, origin: false, from: "the invoice" },
  CIP: { freight: false, insurance: false, origin: false, from: "the invoice" },
  DAP: { freight: false, insurance: false, origin: false, from: "the invoice" },
  DPU: { freight: false, insurance: false, origin: false, from: "the invoice" },
  DDP: { freight: false, insurance: false, origin: false, from: "the invoice" },
};

/** The value and duty, as cases: what the file holds, and what Sila shows. */
export const VALUE_CASES: { given: string; then: string; cite: Ref[] }[] = [
  { given: "a CIF price of USD 10,000 at the Bank of Russia's rate of the day", then: "the customs value is the price in roubles, to the kopeck", cite: [r("eaeu-customs-code", "39", "52")] },
  { given: "an FOB price, its freight invoice not in yet", then: "the value shown without the freight, said so, and the duty estimate said to be lower than it will be; nothing is guessed, and customs' value signal waits for the freight", cite: [r("eaeu-customs-code", "40")] },
  { given: "an FOB price with its freight invoice and insurance certificate", then: "the customs value is the price plus both", cite: [r("eaeu-customs-code", "40")] },
  { given: "an FOB price with its freight invoice, the buyer having taken no insurance", then: "the customs value is the price plus the freight only: costs are added to the extent the buyer bore them, on objective and documented data, with no fixed percentage (ТК ЕАЭС Art. 40)", cite: [r("eaeu-customs-code", "40")] },
  { given: "a line at 5% of a RUB 300,000.00 customs value", then: "duty RUB 15,000.00", cite: [r("eaeu-tariff")] },
  { given: "a line the tariff rates free (0%)", then: "no duty on it", cite: [r("eaeu-tariff")] },
  { given: "a line at a specific rate (euros a kilo, or a share of the value but no less than so much a kilo)", then: "duty at the rate that gives the higher amount, at the Bank of Russia's euro rate", cite: [r("eaeu-tariff"), r("eaeu-customs-code", "52")] },
  { given: "goods of a least developed country on the Commission's list, on their certificate of origin on form A", then: "no duty", cite: [r("eaeu-treaty", "36"), r("eec-60-2018", "A1-24", "A1-65")] },
  { given: "goods of a developing country on the Commission's list, on their certificate of origin on form A", then: "75% of the ЕТТ's rate", cite: [r("eaeu-treaty", "36"), r("eec-60-2018", "A1-24", "A1-65")] },
  { given: "a duty exemption recorded on the file with its certificate (industry, investment, military, diplomatic, charity, returned or repaired goods)", then: "no duty on the lines it covers, the exemption's reference shown", cite: [] },
  { given: "DDP", then: "the duty shown as paid by the supplier, not the importer", cite: [r("icc-incoterms-2020", "A9")] },
  { given: "goods brought in from another member state of the Union, released there for domestic consumption", then: "no customs duty in Russia: they are Union goods; import VAT is the tax authority's, not customs'", cite: [r("eaeu-treaty", "25"), r("ru-nk-2")] },
  { given: "a line's import VAT", then: "import VAT shown on the customs value plus the duty, at the line's rate (20%, or 10% for the goods the Government lists)", cite: [r("ru-nk-2")] },
  { given: "any estimate", then: "said to be an estimate: the customs system calculates the duty", cite: [] },
];

/**
 * Customs' signals on a file shared with it: advisory, never a decision; each states the fixed rule that gave it its
 * level (the owner's decision B6, 16 October), and never shows another trader's file, only that a match exists.
 */
export const SIGNALS: { key: string; level: "high" | "medium" | "low"; when: string; cite: Ref[] }[] = [
  { key: "measure", level: "high", when: "a body's suspension or ban covers the goods from their origin", cite: [r("eaeu-customs-code", "7")] },
  { key: "supplier", level: "high", when: "a screening or due-diligence alert on the supplier stands", cite: [] },
  { key: "valuation", level: "high", when: "a line's value, at its share of the file's CIF value, is under half of Russia's import price for the same goods from the same country, the same level at every post (ADR 0029, 23 October: targeting is set centrally, the risk management system of ТК ЕАЭС Art. 378)", cite: [r("eaeu-customs-code", "378")] },
  { key: "approval", level: "medium", when: "a body's approval is still missing within 7 days of arrival (decision B5: 7 days, for now)", cite: [] },
  { key: "notice", level: "low", when: "the file reached customs with less notice than the post's head asked (no notice until a head sets one: decision A8)", cite: [] },
  // (its level is a rule of Sila's own, not a decision: high where duty is at stake or the document can't stand as it
  // is, medium otherwise; to confirm)
  // (the owner, 30 October: over-invoicing, whatever the duty; its level, three times, is the owner's, from no published rule)
  { key: "overvalue", level: "medium", when: "a line's price is more than three times Russia's import price of the same goods (UN Comtrade, by six-digit code, per kilo), whatever the duty", cite: [] },
  { key: "antidumping", level: "medium", when: "an EAEU anti-dumping duty in force covers the goods from their origin, from the file's codes and origin; a tariff preference doesn't lift it", cite: [r("eaeu-treaty", "48", "49"), r("eec-board-12-2021"), r("eec-board-115-2020"), r("eec-board-97-2025")] },
  { key: "check", level: "medium", when: "a risk check fails (the origin claim, the export declaration, a document used on another file) before the goods ship, any check once they have; high where duty is at stake on it, where the document is on another file, or where its own figures don't add up", cite: [] },
];
