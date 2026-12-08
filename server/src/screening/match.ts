import { FULL_FORMS, LEGAL_FORMS } from "@core/legal-forms";
import type { ListId, Listed } from "./lists";

// Matching a name against the lists: fixed rules on the names, checked word by word, with no model and no score in it
// (research/21). Names are folded to plain letters (accents, Arabic letter forms, punctuation), legal forms and name
// particles are set aside, and the remaining words are compared one to one: the same word, or the same name in another
// spelling (its transliteration skeleton: Mohammed, Muhammad). A person matches when both names have two words or more,
// every word of the shorter name matches, and the longer has at most half as many words again; a company when every
// distinctive word of the shorter name matches and the longer has no other, or one other where two or more matched.
// Each match says which words matched and how. A match is only ever a possible match: Sila's reviewer decides.

/** Legal forms, joining words and name particles: never what makes a name. */
// (the legal forms from the one list, legal-forms.ts)
const STOP = new Set([...LEGAL_FORMS, ...("public and the of for de del la le les du des da van von der den et y e al el ul bin ibn bint ben "
  + "شركه مؤسسه و по на за от для из при").split(" ")]);
/** Words many company names share: they count, but a match needs more than these. */
const COMMON = new Set(("trading trade general international global group holding holdings industries industrial industry enterprise enterprises "
  + "import export services service logistics shipping commercial company commerce investment investments development "
  + "manufacturing factory products systems solutions technology technologies engineering construction contracting "
  + "middle east gorizont united national new sons brothers partners ticaret sanayi sanayii comercio comercial industria industrias "
  // and as Russian names have them, in Cyrillic (folded: й as и)
  + "торговыи торговая торговое дом трейд трейдинг групп группа холдинг импорт экспорт логистик логистика логистикс сервис "
  + "международныи международная международное интернешнл интернешинел глобал компания инвест развития промышленныи "
  + "промышленная производственныи производственная завод системз системы технологии инжиниринг строи национальныи "
  + "национальная новыи новая партнер партнеры").split(" "));

export function fold(s: string): string {
  return s.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase()
    .replace(/[ßẞ]/g, "ss").replace(/[øǿ]/g, "o").replace(/æ/g, "ae").replace(/œ/g, "oe").replace(/[łľ]/g, "l").replace(/[đð]/g, "d").replace(/ı/g, "i").replace(/þ/g, "th")
    .replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/ؤ/g, "و").replace(/ئ/g, "ي").replace(/ـ/g, "")
    .replace(/&/g, " and ").replace(/['’‘`´]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

/** A name's words, without legal forms (written out in full or short) or particles (and Arabic's definite article). */
export function words(s: string): string[] {
  return fold(s.toLowerCase().replace(/ё/g, "е").replace(/\s+/g, " ").replace(FULL_FORMS, " ")).split(" ").map((w) => (/^ال\p{L}{2,}/u.test(w) ? w.slice(2) : w)).filter((w) => w && !STOP.has(w) && (w.length > 1 || /\d/.test(w)));
}

/** Russian letters in Latin, as Russian passports write them (ICAO Doc 9303; й and ё are already и and е, folded). */
const LATIN: Record<string, string> = { а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ж: "zh", з: "z", и: "i", к: "k", л: "l", м: "m", н: "n",
  о: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "kh", ц: "ts", ч: "ch", ш: "sh", щ: "shch", ъ: "ie", ы: "y", ь: "", э: "e", ю: "iu", я: "ia" };

/** A Russian word and a Latin one that is exactly how a passport writes it (either way round). */
const passport = (a: string, b: string) => { const [c, l] = cyrillic(a) ? [a, b] : [b, a]; return cyrillic(c) && l === [...c].map((x) => LATIN[x] ?? x).join(""); };

/**
 * A word's transliteration skeleton: its consonants, doubled letters once, a leading vowel as "a" (Usama, Osama), a
 * diphthong with i or y as "y" (Hussein, Husayn, but not Hassan), and h and w dropped (Mohammed, Muhammad). A Russian
 * word is first written in Latin as a passport writes it, so Петров is Petrov, and Абдукаримов Abdukerimov.
 */
const cyrillic = (w: string) => /^[а-я]+$/.test(w);
export function skeleton(w: string): string {
  const l = cyrillic(w) ? [...w].map((c) => LATIN[c] ?? c).join("") : w;
  if (!/^[a-z]+$/.test(l)) return w;
  // the digraphs a Russian letter makes (х kh, ж zh, ш sh, щ shch, ч ch, ц ts) are kept as one letter each before h is
  // dropped: Хотов is not Котов, Жуков not Зуков, Шаров not Саров
  const x = l.replace(/shch/g, "Q").replace(/sh/g, "S").replace(/ch/g, "C").replace(/kh/g, "X").replace(/zh/g, "Z").replace(/ts/g, "T").replace(/ph/g, "f").replace(/(.)\1+/g, "$1");
  const lead = /^[aeiouy]/.test(x);
  const rest = (lead ? x.replace(/^[aeiouy]+/, "") : x.slice(1)).replace(/[aeiouy]+/g, (c) => (c.length > 1 && /[iy]/.test(c) ? "y" : "")).replace(/[hw]/g, "");
  return (lead ? "a" : x[0]) + rest;
}

// two words are one name when they are the same word, or long enough to carry a name (four letters) and the same
// skeleton: in a short word one letter is another name (Khalid, Khalil), and a near spelling is never enough; two
// Russian words are one name only when they are the same word (Котов is not Китов)
const howSame = (a: string, b: string): WordMatch["how"] | undefined => (a === b ? "same"
  : cyrillic(a) && cyrillic(b) ? undefined
  : a.length >= 4 && b.length >= 4 && skeleton(a).length >= 3 && skeleton(a) === skeleton(b) ? "spelling" : undefined);

/** A word of the name screened and the listed word it matched: the same word, or the same name in another spelling. */
export type WordMatch = { ours: string; listed: string; how: "same" | "spelling" };
/** Why two names match: the words matched one to one, and the words of each name left over. */
export type NameMatch = { words: WordMatch[]; unmatched: { ours: string[]; listed: string[] } };

export type Subject = { kind: "company" | "person"; name: string };
export type Hit = { list: ListId; ref: string; kind: Listed["kind"]; listed: string; programs: string[]; countries: string[]; details?: string } & NameMatch;

/**
 * Whether two names match under the rule for the subject's kind, and on which words; null when they don't. Words are
 * paired one to one, the same word first, so another spelling never takes a word the same one needed.
 */
export function nameMatch(kind: Subject["kind"], s: string[], l: string[]): NameMatch | null {
  if (!s.length || !l.length) return null;
  const used = new Array<boolean>(l.length).fill(false), matched = new Array<boolean>(s.length).fill(false);
  const pairs: WordMatch[] = [];
  for (const pass of ["same", "spelling"] as const) s.forEach((w, i) => {
    if (matched[i]) return;
    const j = l.findIndex((x, k) => !used[k] && (pass === "same" ? x === w : howSame(w, x) === "spelling"));
    if (j < 0) return;
    used[j] = matched[i] = true;
    pairs.push({ ours: w, listed: l[j], how: pass });
  });
  const unmatched = { ours: s.filter((_, i) => !matched[i]), listed: l.filter((_, k) => !used[k]) };
  const short = Math.min(s.length, l.length), long = Math.max(s.length, l.length);
  if (kind === "person") {
    // two words at least on both sides, every word of the shorter name matched, the longer at most half as long again
    if (short < 2 || pairs.length < short || long > short * 1.5) return null;
    return { words: pairs, unmatched };
  }
  // a company: every distinctive word of the shorter name matched, and no other distinctive word on the longer, or one
  // other where two or more matched (Ningbo Seating is Ningbo Seating Furniture; Melli Logistics isn't Melli Bank)
  const ds = s.filter((w) => !COMMON.has(w)), dl = l.filter((w) => !COMMON.has(w));
  const distinct = pairs.filter((p) => !COMMON.has(p.ours)).length;
  if (!distinct || distinct < Math.min(ds.length, dl.length) || Math.max(ds.length, dl.length) - distinct > (distinct >= 2 ? 1 : 0)) return null;
  // one distinctive word on each side: only the same word, and a long enough one to mean something
  // (or its passport transliteration exactly: Ivanov is Иванов, Ivanova isn't)
  if (ds.length === 1 && dl.length === 1 && ((ds[0] !== dl[0] && !passport(ds[0], dl[0])) || ds[0].length < 4)) return null;
  return { words: pairs, unmatched };
}

/** Closer first: more words the same, then more words matched, then fewer left over. An order, never shown as a number. */
export const closer = (a: NameMatch, b: NameMatch) => {
  const same = (m: NameMatch) => m.words.filter((w) => w.how === "same").length;
  const left = (m: NameMatch) => m.unmatched.ours.length + m.unmatched.listed.length;
  return same(b) - same(a) || b.words.length - a.words.length || left(a) - left(b);
};

/** The lists, indexed by word, skeleton and prefix for screening many names quickly. */
export class Index {
  private entries: { list: ListId; e: Listed }[] = [];
  /** per indexed name: its entry, which of the entry's names it is, and its words */
  private entryOf: number[] = [];
  private nameOf: number[] = [];
  private words: string[][] = [];
  private by = new Map<string, Int32Array>();
  readonly size: number;
  constructor(lists: { list: ListId; entries: Listed[] }[]) {
    const by = new Map<string, number[]>();
    for (const { list, entries } of lists) for (const e of entries) {
      if (e.kind !== "person" && e.kind !== "entity") continue;
      const ei = this.entries.push({ list, e }) - 1;
      const had = new Set<string>();
      e.names.forEach((text, k) => {
        const w = words(text);
        // the same words under another spelling of the punctuation or case: once
        if (!w.length || had.has(w.join(" "))) return;
        had.add(w.join(" "));
        const ni = this.words.push(w) - 1;
        this.entryOf.push(ei); this.nameOf.push(k);
        for (const key of new Set(w.flatMap(keys))) {
          const xs = by.get(key);
          if (xs) xs.push(ni); else by.set(key, [ni]);
        }
      });
    }
    for (const [k, xs] of by) this.by.set(k, Int32Array.from(xs));
    this.size = this.entries.length;
  }

  /** Possible matches for a company (against listed entities) or a person (against listed people), best first. */
  screen(subject: Subject): Hit[] {
    const w = words(subject.name);
    if (!w.length) return [];
    const kind = subject.kind === "person" ? "person" : "entity";
    const seen = new Set<number>(), best = new Map<number, { m: NameMatch; name: number }>();
    for (const k of new Set(w.flatMap(keys))) for (const ni of this.by.get(k) ?? []) {
      if (seen.has(ni)) continue;
      seen.add(ni);
      const ei = this.entryOf[ni];
      if (this.entries[ei].e.kind !== kind) continue;
      const m = nameMatch(subject.kind, w, this.words[ni]);
      if (!m) continue;
      const was = best.get(ei);
      if (!was || closer(m, was.m) < 0) best.set(ei, { m, name: this.nameOf[ni] });
    }
    return [...best].map(([ei, b]) => {
      const { list, e } = this.entries[ei];
      return { list, ref: e.ref, kind: e.kind, listed: e.names[b.name], ...b.m, programs: e.programs, countries: e.countries, ...(e.details ? { details: e.details } : {}) };
    }).sort(closer);
  }
}

/** The keys a word is found under: itself, its skeleton and its first three letters. */
function keys(w: string): string[] {
  const out = [`w:${w}`];
  if (w.length >= 4) { out.push(`s:${skeleton(w)}`); if (w.length >= 5) out.push(`p:${w.slice(0, 3)}`); }
  return out;
}
