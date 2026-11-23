import { ruOf } from "../i18n";
import type { Bi } from "../i18n";

// Initials of the bodies a trader or an officer meets, spelled out where a text uses them alone: "the FCS's list" reads
// "the Federal Customs Service of Russia's list". International and Union names everyone reads as they are (EAEU, EEC,
// UN, ICC, WCO) are left as written.

export const SPELLED: Record<string, string> = {
  FCS: "Federal Customs Service of Russia",
};
// (initials inside a reference are part of it, not a name: "FCS-26-021"; a reference goes on in capitals or digits, a
// word made with the name in lower case: "an FCS-approved form" names the FCS)
const INITIALS = new RegExp(`(?<![A-Za-z(]|[A-Za-z0-9][-/])(${Object.keys(SPELLED).sort((a, z) => z.length - a.length).join("|")})('s)?(?![A-Za-z)]|[-/][A-Z0-9])`, "g");

/**
 * Initials spelled out, each body once (the first time the text names it), the abbreviation kept in brackets after. A
 * possessive reads as one ("the FCS's list" is "the Federal Customs Service of Russia's list", not "…Russia (FCS)'s list").
 */
export function spellOut(en: string): string {
  const seen = new Set<string>();
  return en.replace(INITIALS, (m: string, abbr: string, poss: string | undefined, at: number) => {
    const name = SPELLED[abbr];
    if (poss) {
      if (seen.has(abbr) || en.includes(`${name} (${abbr})`)) return m;
      const start = at === 0 || /[.:]\s*$/.test(en.slice(0, at));
      const the = /\bthe\s*$/i.test(en.slice(0, at)) ? "" : start ? "The " : "the ";
      return `${the}${name}${name.endsWith("s") ? "'" : "'s"}`;
    }
    if (seen.has(abbr) || en.includes(`${name} (${abbr})`)) return m;
    seen.add(abbr);
    // (a body's name takes "the" in running text, "apply to the Federal Customs Service of Russia (FCS)", where a word
    // other than one that already determines it comes before; a label that starts with it stays as written; manual
    // run 4, M50)
    const before = en.slice(0, at);
    const article = /[A-Za-z]\s+$/.test(before) && !/\b(?:the|a|an|its|their|your|our|his|her|this|that|each|every|any|no|whose)\s+$/i.test(before) ? "the " : "";
    return `${article}${name} (${abbr})`;
  });
}

/** A message (or any wording) with the bodies' initials spelled out in its English, as spellOut does a text. */
export const spelled = (x: Bi): Bi => ({ en: spellOut(x.en), ar: x.ar, ru: spellOut(ruOf(x)), ...(x.ru !== undefined ? { ru: x.ru } : {}) });
