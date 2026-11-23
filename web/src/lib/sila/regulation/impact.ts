import { msg, renderBi } from "../msg";
import type { Bi } from "../../i18n";
import { COUNTRY } from "../catalog";
import { ISO_COUNTRIES } from "../countries";
import { isDeclared } from "../engine";
import { codeName, dotted, lineOf, linesUnder, type TnvedLine, TARIFF_DIGITS } from "../tariff";
import type { Shipment, State } from "../types";
import { REQUIREMENTS } from "./requirements";
import { meets } from "./trigger";
import { isCancelled } from "../stage";

// What a government text touches in Sila (docs/build/REGULATORY-GAPS.md): a circular the watcher found changed at its
// source, or one Sila's reviewer pastes. Fixed rules only, no reading for meaning: the tariff codes the text prints, the
// goods it names from a fixed list of the words circulars use, and the countries it names; then the tariff lines under
// those codes, the requirements that fire on them, and the open files whose goods fall under them (from those
// countries, where it names any). The reviewer decides what the text means and publishes it with the body's reference.

const b = (en: string, ar: string, ru?: string): Bi => ({ en, ar, ru });

/** Goods circulars name by word, each with the tariff codes the word stands for. */
const GOODS_WORDS: { name: Bi; en: string[]; ar: string[]; ru?: string[]; codes: string[] }[] = [
  { name: b("Poultry and birds, their meat and eggs", "الدواجن والطيور ولحومها وبيضها", "Птица, ее мясо и яйца"), en: ["poultry", "birds", "chicken", "chickens", "hatching eggs", "table eggs", "eggs"], ar: ["الدواجن", "دواجن", "الطيور", "طيور", "الدجاج", "دجاج", "البيض", "بيض"], ru: ["птиц", "птицеводческ", "курин", "кур", "бройлер", "яиц", "яйц", "инкубационн"], codes: ["0105", "010632", "010633", "010639", "0207", "0407", "0408", "160231", "160232", "160239"] },
  { name: b("Cattle and beef", "الأبقار ولحومها", "Крупный рогатый скот и говядина"), en: ["cattle", "beef", "bovine", "cows", "calves"], ar: ["الأبقار", "أبقار", "البقر", "العجول", "عجول"], ru: ["крупного рогатого скота", "крупный рогатый скот", "кр[уо]с", "говядин", "говяж"], codes: ["0102", "0201", "0202", "020610", "020621", "020622", "020629", "160250"] },
  { name: b("Sheep and goats and their meat", "الأغنام والماعز ولحومها", "Овцы и козы и их мясо"), en: ["sheep", "goats", "mutton", "lamb"], ar: ["الأغنام", "أغنام", "الماعز", "ماعز", "الضأن", "ضأن"], ru: ["овец", "овц", "коз", "баранин", "мелкого рогатого скота"], codes: ["0104", "0204"] },
  { name: b("Camels", "الإبل", "Верблюды"), en: ["camels", "camel"], ar: ["الإبل", "إبل", "الجمال"], ru: ["верблюд"], codes: ["010613"] },
  { name: b("Meat and meat products", "اللحوم ومنتجاتها", "Мясо и мясная продукция"), en: ["meat", "meats"], ar: ["اللحوم", "لحوم"], ru: ["мяс", "мясн"], codes: ["0201", "0202", "0204", "0206", "0207", "0208", "0210", "1601", "1602"] },
  { name: b("Fish and seafood", "الأسماك والمأكولات البحرية", "Рыба и морепродукты"), en: ["fish", "seafood", "shrimp", "prawns", "shellfish"], ar: ["الأسماك", "أسماك", "السمك", "الروبيان", "المأكولات البحرية"], ru: ["рыб", "морепродукт", "креветк", "ракообразн", "моллюск"], codes: ["03", "1604", "1605"] },
  { name: b("Milk and dairy products", "الحليب ومنتجات الألبان", "Молоко и молочная продукция"), en: ["milk", "dairy"], ar: ["الألبان", "ألبان", "الحليب", "حليب"], ru: ["молок", "молочн", "сыр", "сливочн"], codes: ["0401", "0402", "0403", "0404", "0405", "0406"] },
  { name: b("Fruit and vegetables", "الفواكه والخضروات", "Фрукты и овощи"), en: ["fruit", "fruits", "vegetables"], ar: ["الفواكه", "فواكه", "الفاكهة", "الخضروات", "خضروات", "الخضار", "خضار"], ru: ["фрукт", "овощ", "плодоовощн", "ягод"], codes: ["07", "08"] },
  { name: b("Live animals", "الحيوانات الحية", "Живые животные"), en: ["live animals", "livestock"], ar: ["الحيوانات الحية", "المواشي", "مواشي"], ru: ["живых животных", "живые животные", "животноводческ"], codes: ["01"] },
  { name: b("Animal feed", "الأعلاف", "Корма для животных"), en: ["animal feed", "fodder", "feed"], ar: ["الأعلاف", "أعلاف"], ru: ["корм", "кормов"], codes: ["2309", "1214"] },
];

/** Words that say the number after them is a tariff code (a chapter, heading or line), not a year or a count. */
const CUE = /(?:ТН ВЭД(?: ЕАЭС)?|код\S* ТН ВЭД|товарн\S* позици\S*|субпозици\S*|групп\S*|\bHS\b|\bheadings?\b|\bcodes?\b|\btariff\b|\bchapters?\b|\bsub-?headings?\b|\bitems?\b|البنود|البند|بند|الرموز|الرمز|رمز|الفصول|الفصل|فصل)\s*(?:no\.?|nos\.?|number|№|رقم|رقمي)?\s*[:(]?\s*((?:\d{2,12}(?:\.\d{2}){0,4})(?:\s*(?:,|،|;|and|or|и|или|و|أو|-|–)\s*\d{2,12}(?:\.\d{2}){0,4})*)/giu;

const digitsOf = (x: string) => x.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)));
/** A code stands only where the ТН ВЭД has a line under it. */
const known = (code: string) => [2, 4, 6, 8, 10, 12].includes(code.length) && linesUnder(code, 1).length > 0;

/** The tariff codes a text prints: written with the tariff's dots, as 6 to 12 digits, or after a word that says it is a code. */
export function codesIn(text: string): string[] {
  const t = digitsOf(text), out = new Set<string>();
  // 0207.14, 0207.14.10.00.00: the tariff's own way of writing them
  for (const m of t.matchAll(/(?<![\d.])(\d{4}(?:\.\d{2}){1,4})(?![\d.])/g)) out.add(m[1].replace(/\./g, ""));
  // 020714, 0207149998: six digits or more
  for (const m of t.matchAll(/(?<![\d.])(\d{6}|\d{8}|\d{10}|\d{12})(?![\d.])/g)) out.add(m[1]);
  // chapter 02, heading 0207, البند 0105: a shorter code where a word says what it is
  for (const m of t.matchAll(CUE)) for (const n of m[1].split(/\s*(?:,|،|;|and|or|и|или|و|أو|-|–)\s*/u)) out.add(n.replace(/\./g, ""));
  return [...out].filter(known).sort();
}

/** Names to look for, each country under its English, Russian and Arabic names (Sila's and ISO's), the longest first. */
const NAMES: { name: string; cc: string; ar: boolean; ru?: boolean }[] = (() => {
  const all = new Map<string, { cc: string; ar: boolean; ru?: boolean }>();
  const add = (name: string, cc: string) => { const n = name.trim(); if (n.length > 2) all.set(n.toLowerCase(), { cc, ar: /[؀-ۿ]/.test(n), ...(/[А-Яа-яЁё]/.test(n) ? { ru: true } : {}) }); };
  for (const [cc, v] of Object.entries(ISO_COUNTRIES)) { add(v[2], cc); add(v[3], cc); if (v[4]) add(v[4], cc); }
  for (const [cc, n] of Object.entries(COUNTRY)) { add(n.en, cc); add(n.ar, cc); if (n.ru) add(n.ru, cc); }
  for (const [n, cc] of [["USA", "US"], ["United States of America", "US"], ["UK", "GB"], ["Britain", "GB"], ["Turkey", "TR"], ["Korea", "KR"], ["Iran", "IR"], ["Russia", "RU"], ["Vietnam", "VN"], ["Viet Nam", "VN"], ["Lao PDR", "LA"], ["Iran (Islamic Republic of)", "IR"], ["Republic of Korea", "KR"], ["Türkiye", "TR"], ["Russian Federation", "RU"], ["أمريكا", "US"], ["بريطانيا", "GB"], ["كوريا الجنوبية", "KR"]] as const) add(n, cc);
  return [...all].map(([name, x]) => ({ name, ...x })).sort((p, q) => q.name.length - p.name.length);
})();

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** Where a name stands as a word: in English between non-letters; in Russian by each word's stem, whatever case ending
 *  follows ("из Китая", "мяса птицы"); in Arabic also after و، ب، ف or ل (لل for ال). */
function find(name: string, ar: boolean, ru?: boolean): RegExp {
  if (ru) return new RegExp(`(?<![\\p{L}])${name.split(/\s+/).map((w) => `${esc(w.length > 4 ? w.replace(/[аяоеыийьуюэ]{1,2}$/u, "") : w)}\\p{L}{0,4}`).join("\\s+")}(?![\\p{L}])`, "giu");
  if (!ar) return new RegExp(`(?<![\\p{L}])${esc(name)}(?![\\p{L}])`, "giu");
  const al = name.startsWith("ال") ? `(?:${esc(name)}|لل${esc(name.slice(2))})` : esc(name);
  return new RegExp(`(?<![\\p{L}])(?:[وبفل]|وب|ول|وال)?${al}(?![\\p{L}])`, "gu");
}

/** Spans of a text the longer names took, so a shorter name inside them (Guinea in Papua New Guinea) doesn't count. */
function take<T>(text: string, names: { name: string; ar: boolean; ru?: boolean; v: T }[]): T[] {
  const used: [number, number][] = [], out: T[] = [];
  const t = text.toLowerCase();
  for (const n of names) {
    for (const m of t.matchAll(find(n.name, n.ar, n.ru))) {
      const a = m.index ?? 0, z = a + m[0].length;
      if (used.some(([x, y]) => a < y && z > x)) continue;
      used.push([a, z]);
      out.push(n.v);
    }
  }
  return out;
}

/** The countries a text names (ISO codes), each once. */
export const countriesIn = (text: string): string[] => [...new Set(take(text, NAMES.map((n) => ({ name: n.name, ar: n.ar, ru: n.ru, v: n.cc }))))].sort();

/** The goods a text names by word, each with the codes the word stands for. */
export function goodsIn(text: string): { name: Bi; codes: string[] }[] {
  const words = GOODS_WORDS.flatMap((g, i) => [...g.en.map((w) => ({ name: w, ar: false, v: i })), ...g.ar.map((w) => ({ name: w.toLowerCase(), ar: true, v: i })),
    ...(g.ru ?? []).map((w) => ({ name: w.toLowerCase(), ar: false, ru: true, v: i }))]).sort((p, q) => q.name.length - p.name.length);
  return [...new Set(take(text, words))].sort((x, y) => x - y).map((i) => ({ name: GOODS_WORDS[i].name, codes: GOODS_WORDS[i].codes.filter(known) }));
}

export type Impact = {
  /** the codes the text prints, each with the tariff's name for it and the lines under it */
  codes: { code: string; name: Bi; lines: number }[];
  /** the goods it names by word, and the codes they stand for */
  goods: { name: Bi; codes: string[] }[];
  countries: string[];
  /** the registry's requirements that fire on lines under any of the codes */
  requirements: string[];
  /** the open files whose goods fall under the codes (and come from a country it names, where it names any) */
  files: string[];
};

/** How a code reads, by the tariff: a line by its name, a subheading by its own (in English: the tariff's Arabic names its heading only), a heading by the heading's, a chapter by its number. */
function nameOf(code: string): Bi {
  if (code.length === 2) return renderBi(msg("impact.nameOf.1", { code: { code: `${code}` } }));
  const named = code.length === 6 ? codeName(code) : undefined;
  if (named) return named;
  const l = lineOf(code.padEnd(TARIFF_DIGITS, "0")) ?? linesUnder(code, 1)[0];
  return code.length === TARIFF_DIGITS && l ? l.desc : l ? l.heading : b(dotted(code), dotted(code));
}

/** The files a set of codes and countries reaches: open, not yet declared, with a goods line under a code from one of the countries. */
export function filesUnder(st: Pick<State, "shipments">, codes: string[], countries: string[]): Shipment[] {
  return st.shipments.filter((s) => !isCancelled(s) && !isDeclared(s)
    && s.lines.some((l) => codes.some((c) => l.hs.replace(/\D/g, "").startsWith(c)) && (!countries.length || countries.includes(l.origin || s.origin.country))));
}

/** What a text touches in Sila, by fixed rules: the codes and goods it names, the countries, the requirements and the open files. */
export function impactOf(st: Pick<State, "shipments">, text: string): Impact {
  const printed = codesIn(text), goods = goodsIn(text), countries = countriesIn(text);
  const all = [...new Set([...printed, ...goods.flatMap((g) => g.codes)])];
  const lines: TnvedLine[] = all.flatMap((c) => linesUnder(c, 20000));
  const requirements = REQUIREMENTS.filter((r) => !("always" in r.when) && lines.some((l) => meets(r.when, l, { originGroup: "other", mode: "sea" }) === true)).map((r) => r.id);
  return {
    codes: printed.map((code) => ({ code, name: nameOf(code), lines: linesUnder(code, 20000).length })),
    goods, countries, requirements,
    files: filesUnder(st, all, countries).map((s) => s.id),
  };
}
