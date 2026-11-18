/**
 * A sentence with references in it, cut for an Arabic screen (bits.tsx WithRefs): each reference ("CL-2026-0871", "EUR",
 * an e-mail address) keeps its own left-to-right order and stays on one line; a phrase of several Latin words ("Ceramic
 * washbasins, vitreous china, white, 55 cm", "Foshan Hengli Sanitary Ware Co., Ltd. (Test)") is set apart whole, so its
 * words keep their order. Set apart one by one, words with only spaces and commas between them have nothing left to
 * right around them and an Arabic line lays them out right to left: "cm 55 ,white ,china vitreous ,washbasins Ceramic"
 * (the phone pass, 9 November). Plain numbers ("60,480", "27%") read left to right already and are left alone.
 *
 * `numbered`: a sentence that names companies too sets apart only what has a reference with a number in it
 * ("TD-26-0417", "Kuwait Bay Customs Brokerage Co. W.L.L. y3"); a name without one is left to the reading order around it,
 * which keeps its words in order. (The last word alone set apart read "y3 .Brokerage Co. W.L.L" on Test.)
 */
export type RefPart = { text: string; ltr?: "ref" | "phrase" };

const TOKEN = /([A-Za-z0-9][A-Za-z0-9\-/.@_+]*[A-Za-z0-9]|[A-Za-z])/g;
// what joins the words of one Latin phrase: spaces, commas, full stops, an apostrophe, an ampersand, brackets
const JOINT = /^[ ,.'&()]+$/;
const letter = (x: string) => /[A-Za-z]/.test(x);

export function refParts(text: string, numbered?: boolean): RefPart[] {
  const parts = text.split(TOKEN); // even: what lies between; odd: a token
  const out: RefPart[] = [];
  for (let i = 0; i < parts.length; i++) {
    if (i % 2 === 0 || !letter(parts[i])) { if (parts[i]) out.push({ text: parts[i] }); continue; }
    // the furthest token with a letter in it that joints alone lead to (a trailing number, "USD 29,800", stays outside)
    let end = i;
    for (let j = i + 2; j < parts.length && JOINT.test(parts[j - 1]); j += 2) if (letter(parts[j])) end = j;
    let phrase = parts.slice(i, end + 1).join("");
    // a bracket opened inside the phrase closes inside it: "Ltd. (Test)"
    const open = (phrase.match(/\(/g)?.length ?? 0) - (phrase.match(/\)/g)?.length ?? 0);
    if (open > 0 && end + 1 < parts.length && parts[end + 1].startsWith(")".repeat(open))) { phrase += ")".repeat(open); parts[end + 1] = parts[end + 1].slice(open); }
    const numberedRef = parts.slice(i, end + 1).some((x, k) => k % 2 === 0 && letter(x) && /\d/.test(x));
    out.push(numbered && !numberedRef ? { text: phrase } : { text: phrase, ltr: end > i ? "phrase" : "ref" });
    i = end;
  }
  return out;
}
