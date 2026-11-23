// The goods' cards for the bodies that license before import (MVP-PLAN Step 2): the importer obtains the body's approval
// in the body's own system before the goods ship, and the file holds it, checked against the goods and in force on
// arrival (GCC Common Customs Law Art. 24: restricted goods enter only on the competent authority's approval; TRADE-FLOWS
// §7, the last row). Written apart from the app's code; each card names a line of Kuwait's tariff that carries the
// body's number and no other. The desks' goods are bodies.ts.

export type Ref = { law: string; art?: string[] };
const r = (law: string, ...art: string[]): Ref => ({ law, ...(art.length ? { art } : {}) });

/**
 * `doc`: the body's own licence where it has one (the Environment Public Authority's approval, EPA Resolution 9/2022),
 * else its approval; `due`: before the goods ship, or, where the body's law sets it before the import itself, before the
 * declaration.
 */
export type Licensing = { number: number; body: string; sample: { code: string; goods: string }; doc?: "CHEM"; due?: "before_declaration"; cite: Ref[] };

const CCL24 = r("gcc-ccl", "24");
export const LICENSING: Licensing[] = [
  { number: 8, body: "Ministry of Interior", sample: { code: "3604100000", goods: "fireworks for children" }, cite: [CCL24] },
  { number: 82, body: "Ministry of Interior (counterfeiting and forgery)", sample: { code: "9608300000", goods: "erasable ink pens" }, cite: [CCL24] },
  { number: 83, body: "Ministry of Interior (security systems)", sample: { code: "8530800000", goods: "traffic signals" }, cite: [CCL24] },
  { number: 85, body: "Ministry of Interior (weapons)", sample: { code: "8208100000", goods: "metal-working blades" }, cite: [CCL24] },
  { number: 13, body: "Directorate General of Civil Aviation", sample: { code: "8801001001", goods: "balloons" }, cite: [CCL24] },
  { number: 14, body: "Kuwait Fire Force", sample: { code: "4015190000", goods: "fire-fighting gloves" }, cite: [CCL24] },
  { number: 15, body: "Kuwait Petroleum Corporation", sample: { code: "2710910000", goods: "oils containing PCBs" }, cite: [CCL24] },
  { number: 10, body: "Central Bank of Kuwait", sample: { code: "7118100000", goods: "coin not legal tender" }, cite: [CCL24] },
  { number: 12, body: "Ministry of Defence", sample: { code: "8710000000", goods: "tanks" }, cite: [CCL24] },
  { number: 88, body: "Ministry of Defence (Chemical Weapons Convention committee)", sample: { code: "2920210000", goods: "dimethyl phosphite" }, cite: [CCL24] },
  { number: 37, body: "Ministry of Health (rodent control)", sample: { code: "4811490000", goods: "gummed paper" }, cite: [CCL24] },
  { number: 38, body: "Ministry of Health (radiation protection)", sample: { code: "2510100000", goods: "natural calcium phosphates" }, cite: [CCL24] },
  // the same approval the EPA desk's card asks (bodies.ts): "before the goods are imported" (EPA Resolution 9/2022)
  { number: 31, body: "Environment Public Authority (ozone)", sample: { code: "2903140000", goods: "carbon tetrachloride" }, doc: "CHEM", due: "before_declaration", cite: [CCL24, r("epa-9-2022", "58", "59", "62")] },
  { number: 32, body: "Environment Public Authority (waste)", sample: { code: "3915100000", goods: "polyethylene waste" }, doc: "CHEM", due: "before_declaration", cite: [CCL24, r("epa-9-2022", "25", "27")] },
  { number: 72, body: "Ministry of Information (engineering)", sample: { code: "9010500000", goods: "photographic laboratory equipment" }, cite: [CCL24] },
];

/**
 * The tariff's own prohibition: a line whose prohibition column carries 99 opens no file (121 lines). The number 99 in a
 * line's agencies alone names "another government agency" and prohibits nothing: preserved oranges and lemons (2008.30)
 * carry it beside PAFN, and are food like any other (decided 26 October, MVP-PLAN Step 2.6).
 */
export const PROHIBITED = [
  { code: "0103100000", goods: "pure-bred breeding swine" },
  // the column names the body that bars the line: snuff, by the Ministry of Health (4), and tobacco for making it, by it
  // and the Public Authority for Industry (5): Anti-Smoking Law 15/1995 Art. 2 (2 lines; 121 carry 99)
  { code: "2403991000", goods: "snuff" },
  { code: "2403991000", goods: "tobacco for making snuff" },
];
export const NOT_PROHIBITED = [
  { code: "2008301100", goods: "preserved oranges", asks: "HEALTH" },
  { code: "2008301900", goods: "preserved lemons", asks: "HEALTH" },
];
