// The goods' cards for the bodies whose permit, registration or document of conformity the importer brings before the
// goods are declared (MVP-PLAN Step 2): the importer obtains it in the body's own system, and the file holds it,
// checked against the goods (ТК ЕАЭС ст. 7: goods under bans and restrictions are released once these are met). Written
// apart from the app's code; each card names a line of ТН ВЭД ЕАЭС that carries the body's number and no other. The
// desks' goods are bodies.ts.

export type Ref = { law: string; art?: string[] };
const r = (law: string, ...art: string[]): Ref => ({ law, ...(art.length ? { art } : {}) });

/**
 * `doc`: the body's own document (the registration certificate of a medicine or a medical device, the certificate of
 * state registration); `due`: before the goods ship, or, where the body's law sets it before the goods are released into
 * circulation, before the declaration.
 */
export type Licensing = { number: number; body: string; sample: { code: string; goods: string }; doc?: "REGCERT" | "SGR"; due?: "before_declaration"; cite: Ref[] };

const TK7 = r("eaeu-customs-code", "7");
export const LICENSING: Licensing[] = [
  { number: 9, body: "Росздравнадзор", sample: { code: "3005100000", goods: "adhesive dressings" }, doc: "REGCERT", cite: [TK7, r("ru-fz-323-2011", "38")] },
  { number: 8, body: "Минздрав России", sample: { code: "3004900008", goods: "medicaments in measured doses" }, doc: "REGCERT", cite: [TK7, r("ru-fz-61-2010", "47")] },
  { number: 4, body: "Роспотребнадзор", sample: { code: "3202100000", goods: "synthetic organic tanning substances" }, doc: "SGR", due: "before_declaration", cite: [TK7, r("cu-299-2010", "A4-17"), r("ru-fz-52-1999", "43")] },
];
