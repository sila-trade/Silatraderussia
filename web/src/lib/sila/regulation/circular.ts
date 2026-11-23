import { ruOf } from "../../i18n";
import type { Bi } from "../../i18n";
import type { Measure, State } from "../types";
import { codesIn, countriesIn, goodsIn, impactOf } from "./impact";
import { authority } from "../law";
import { HOME } from "../home";

// A body's circular read into the measure it orders, by fixed rules, never for
// meaning: the words that say what it orders (imports suspended, every consignment sampled, an earlier measure lifted),
// its number and date as circulars print them, the issuing body by the source it was found at or the name it gives, the
// goods, codes and countries (impact.ts), and the hazard from the list of the ones circulars name. What it can't read it
// leaves out and says so. Nothing is recorded on the reading: Sila's reviewer approves it, or corrects it, and the
// measure goes on the files with the body's reference only then.

const b = (en: string, ru?: string): Bi => ({ en, ru });

/** What Sila read in a circular: the measure it orders, or the earlier one it lifts, and what it couldn't read. */
export type CircularReading = {
  action?: Measure["action"] | "lift";
  /** the issuing body (its organisation on Sila) */
  body?: string;
  /** the circular's own number */
  ref?: string;
  /** the day it is dated (YYYY-MM-DD) */
  issued?: string;
  product?: Bi;
  hazard?: Bi;
  hs: string[];
  countries: string[];
  /** for a lift: the numbers of the body's measures in force it lifts */
  lifts?: string[];
  /** what the reviewer has to give: what Sila couldn't read */
  missing: ("action" | "body" | "ref" | "issued" | "product" | "hazard" | "hs" | "lifts")[];
};

/** The words that say what a circular orders. A lift is looked for first: "lifting the ban" names a ban too. */
const LIFT = [/(?:снят\S*|сним\S*|отмен\S*) (?:временн\S* )?(?:ограничени|запрет)|возобнов\S* (?:ввоз|поставк|импорт)/iu,
  /\blift(?:s|ed|ing)?\b|\bresum(?:e|es|ed|ing|ption of) (?:the )?imports?\b|\brescind(?:s|ed|ing)?\b|\bimports? (?:are |is )?(?:allowed|permitted) again\b/i];
const TEST = [/усиленн\S* лабораторн\S* контрол|лабораторн\S* (?:исследовани|контрол)\S* (?:каждой|всех) (?:парти|поставк)|отбор\S* проб/iu,
  /\bsampl(?:e|ed|es|ing)\b|\blaboratory (?:test(?:s|ing)?|analysis)\b|\b(?:every|each|all) (?:consignments?|shipments?) (?:is |are )?(?:tested|sampled|analysed|analyzed)\b|\btest(?:ing)? (?:every|each|all) (?:consignment|shipment)s?\b/i];
const BAN = [/запрет\S*|приостанов\S* (?:ввоз|импорт|поставк)|временн\S* ограничени\S* (?:на )?(?:ввоз|поставк)|ограничени\S* ввоз/iu,
  /\bban(?:s|ned|ning)?\b|\bsuspen(?:d|ds|ded|ding|sion)\b|\bprohibit(?:s|ed|ing|ion)?\b|\bbarr?(?:ed|ing)?\b|\bhalt(?:s|ed|ing)?\b|\bstop(?:s|ped|ping)? (?:the )?imports?\b/i];
const says = (rx: RegExp[], text: string) => rx.some((x) => x.test(text));

/** The hazards circulars give as the reason, by the names they use, as they read inside a sentence ("sampled for aflatoxins"). */
const HAZARDS: { name: Bi; words: RegExp }[] = [
  { name: b("avian influenza", "грипп птиц"), words: /avian (?:influenza|flu)|bird flu|\bH5N\d\b|\bHPAI\b|грипп\S* птиц|птичь\S* грипп/iu },
  { name: b("foot-and-mouth disease", "ящур"), words: /foot[- ]and[- ]mouth|\bFMD\b|ящур/iu },
  { name: b("African swine fever", "африканская чума свиней"), words: /african swine fever|\bASF\b|африканск\S* чум\S* свиней|\bАЧС\b/iu },
  { name: b("bovine spongiform encephalopathy", "губкообразная энцефалопатия крупного рогатого скота"), words: /bovine spongiform|\bBSE\b|mad cow|губкообразн\S* энцефалопати/iu },
  { name: b("lumpy skin disease", "нодулярный дерматит"), words: /lumpy skin|нодулярн\S* дерматит/iu },
  { name: b("peste des petits ruminants", "чума мелких жвачных"), words: /peste des petits ruminants|\bPPR\b|чум\S* мелких жвачных/iu },
  { name: b("Newcastle disease", "ньюкаслская болезнь"), words: /newcastle disease|ньюкасл/iu },
  { name: b("Rift Valley fever", "лихорадка долины Рифт"), words: /rift valley fever|лихорадк\S* долины Рифт/iu },
  { name: b("sheep and goat pox", "оспа овец и коз"), words: /sheep (?:and goat )?pox|осп\S* овец/iu },
  { name: b("cholera", "холера"), words: /cholera|холер/iu },
  { name: b("radioactive contamination", "радиоактивное загрязнение"), words: /radioactiv|radiation|радиоактивн|радиац/iu },
  { name: b("aflatoxins", "афлатоксины"), words: /aflatoxin|афлатоксин/iu },
  { name: b("salmonella", "сальмонелла"), words: /salmonell|сальмонелл/iu },
  { name: b("Listeria monocytogenes", "Listeria monocytogenes"), words: /listeria|листери/iu },
  { name: b("ethylene oxide", "оксид этилена"), words: /ethylene oxide|оксид\S* этилена|этиленоксид/iu },
  { name: b("melamine", "меламин"), words: /melamine|меламин/iu },
  { name: b("pesticide residues", "остаточные количества пестицидов"), words: /pesticide residues?|остаточн\S* количеств\S* пестицид|остатк\S* пестицид/iu },
  { name: b("Sudan dyes", "красители «Судан»"), words: /sudan (?:dye|red|I\b)|краситель\S* «?Судан/iu },
  // lead chromate, added to turmeric and other ground spices for their colour
  { name: b("lead chromate", "хромат свинца"), words: /lead chromate|хромат\S* свинца/iu },
  { name: b("heavy metals", "тяжелые металлы"), words: /heavy metals?|\blead (?:content|levels?|contamination)\b|тяжел\S* металл/iu },
];

const MONTHS: Record<string, number> = {
  january: 1, february: 2, march: 3, april: 4, may: 5, june: 6, july: 7, august: 8, september: 9, october: 10, november: 11, december: 12,
  января: 1, февраля: 2, марта: 3, апреля: 4, мая: 5, июня: 6, июля: 7, августа: 8, сентября: 9, октября: 10, ноября: 11, декабря: 12,
};
const day = (y: number, m: number, d: number) => {
  const t = new Date(Date.UTC(y, m - 1, d));
  return y >= 1990 && y <= 2100 && t.getUTCMonth() === m - 1 && t.getUTCDate() === d ? t.toISOString().slice(0, 10) : undefined;
};

/** The first date a text prints: 12.10.2026 (day first, as Russian notices write it), 2026-10-12, 12 октября 2026 г., 12 October 2026. */
export function dateIn(text: string): string | undefined {
  const t = text;
  const found: { at: number; iso?: string }[] = [];
  for (const m of t.matchAll(/(?<!\d)(\d{4})-(\d{1,2})-(\d{1,2})(?!\d)/g)) found.push({ at: m.index ?? 0, iso: day(+m[1], +m[2], +m[3]) });
  for (const m of t.matchAll(/(?<![\d/.-])(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})(?!\d)/g)) found.push({ at: m.index ?? 0, iso: day(+m[3], +m[2], +m[1]) });
  for (const m of t.matchAll(/(?<!\d)(\d{1,2})\s+([A-Za-zА-Яа-яЁё]+)\s*,?\s*(\d{4})(?!\d)/g)) { const mo = MONTHS[m[2].toLowerCase()]; if (mo) found.push({ at: m.index ?? 0, iso: day(+m[3], mo, +m[1]) }); }
  return found.filter((x) => x.iso).sort((x, y) => x.at - y.at)[0]?.iso;
}

/** The circular and resolution numbers a text prints, in order: "31/2026" for "Circular No. 31/2026", "№ 31" for "письмо … № 31"; a body's own code (Rospotrebnadzor-PM-26-044) as it is. */
export function refsIn(text: string): string[] {
  const t = text;
  const found: { at: number; ref: string }[] = [];
  for (const m of t.matchAll(/(?:письм\S*|решени\S*|приказ\S*|распоряжени\S*|указани\S*|информационн\S* сообщени\S*|уведомлени\S*)[^№\n]{0,80}№\s*([\p{L}\d][\p{L}\d\-/]*\d)/giu)) found.push({ at: m.index ?? 0, ref: m[1] });
  for (const m of t.matchAll(/\b(?:circular|resolution|decision|notice)\s*(?:no\.?|number|#)?\s*[(]?\s*(\d{1,5})\s*[)]?\s*(?:\/|of)\s*(\d{4})\b/gi)) found.push({ at: m.index ?? 0, ref: `${m[1]}/${m[2]}` });
  for (const m of t.matchAll(/\b([A-Z]{2,6}(?:-[A-Z0-9]{1,6}){2,4})\b/g)) if (/\d/.test(m[1])) found.push({ at: m.index ?? 0, ref: m[1] });
  return [...new Set(found.sort((x, y) => x.at - y.at).map((x) => x.ref))];
}

/** A measure's number as a circular would print it: "Circular 31/2026" and "31/2026" are the same circular. */
const sameRef = (a: string, c: string) => { const n = (x: string) => x.replace(/^\D+(?=\d)/, "").replace(/\s+/g, "").toLowerCase(); return n(a) === n(c); };

/** The body whose own site a watched source is ("fsvps-news" is Россельхознадзор's), by the authority it is. */
const SOURCE_BODY: Record<string, string> = { fsvps: "ru-rsn", fts: "customs" };
/** The public body a text names, or the one whose source it was found at ("fsvps-news" is Rosselkhoznadzor's). */
function bodyOf(st: Pick<State, "orgs">, text: string, source?: string): string | undefined {
  const gov = Object.values(st.orgs).filter((o) => (o.kind === "customs" || o.kind === "agency") && !o.removed);
  const at = source?.split("-")[0];
  if (at && gov.some((o) => o.id === at)) return at;
  const of = at ? SOURCE_BODY[at] : undefined;
  const site = of ? gov.find((o) => (of === "customs" ? o.kind === "customs" : authority(o) === of)) : undefined;
  if (site) return site.id;
  const t = text.toLowerCase();
  const names = gov.flatMap((o) => [o.name.en, o.name.ru, o.short.en, o.short.ru].filter((n): n is string => !!n && n.length > 3).map((n) => ({ n: n.toLowerCase(), id: o.id })));
  return names.sort((x, y) => y.n.length - x.n.length).find((x) => t.includes(x.n))?.id;
}

/**
 * What a circular orders, read by fixed rules: Sila's proposal to its reviewer, who approves it or corrects it. `source`
 * is the watched source it was found at, which names the body that publishes there.
 */
export function readCircular(st: Pick<State, "orgs" | "shipments"> & Partial<Pick<State, "measures">>, text: string, source?: string): CircularReading {
  const body = bodyOf(st, text, source);
  const refs = refsIn(text);
  const inForce = (st.measures ?? []).filter((m) => m.circular && !m.lifted && (!body || m.org === body));
  const named = [...new Set(inForce.filter((m) => refs.some((r) => sameRef(m.ref, r))).map((m) => m.ref))];
  const action: CircularReading["action"] = says(LIFT, text) ? "lift" : says(TEST, text) ? "test" : says(BAN, text) ? "ban" : undefined;
  const x = impactOf(st, text), goods = goodsIn(text);
  const hs = [...new Set([...codesIn(text), ...goods.flatMap((g) => g.codes)])].sort();
  // (the origins it names: never the home country, which a measure on its own imports names only as itself, "ФТС России")
  const countries = countriesIn(text).filter((c) => c !== HOME.country);
  // its own number: the first it prints that isn't a measure it lifts
  const ref = refs.find((r) => !named.some((m) => sameRef(m, r)));
  const issued = dateIn(text);
  const hazard = HAZARDS.find((h) => h.words.test(text))?.name;
  const names = goods.length ? goods.map((g) => g.name) : x.codes.map((c) => c.name);
  const product = names.length ? { en: names.map((n) => n.en).join("; "), ru: names.map((n) => ruOf(n)).join("; "), ...(names.every((n) => n.ru) ? { ru: names.map((n) => n.ru).join("; ") } : {}) } : undefined;
  if (action === "lift") {
    // the measures it lifts: by the number it cites, or else the body's in force on the goods and countries it names
    const by = named.length ? named : [...new Set(inForce.filter((m) => hs.some((c) => m.hs.startsWith(c) || c.startsWith(m.hs)) && (!countries.length || !m.country || countries.includes(m.country))).map((m) => m.ref))];
    const missing: CircularReading["missing"] = [...(!body ? ["body" as const] : []), ...(!ref ? ["ref" as const] : []), ...(!issued ? ["issued" as const] : []), ...(!by.length ? ["lifts" as const] : [])];
    return { action, ...(body ? { body } : {}), ...(ref ? { ref } : {}), ...(issued ? { issued } : {}), hs, countries, lifts: by, missing };
  }
  const missing: CircularReading["missing"] = [...(!action ? ["action" as const] : []), ...(!body ? ["body" as const] : []), ...(!ref ? ["ref" as const] : []), ...(!issued ? ["issued" as const] : []),
    ...(!product ? ["product" as const] : []), ...(!hazard ? ["hazard" as const] : []), ...(!hs.length ? ["hs" as const] : [])];
  return { ...(action ? { action } : {}), ...(body ? { body } : {}), ...(ref ? { ref } : {}), ...(issued ? { issued } : {}), ...(product ? { product } : {}), ...(hazard ? { hazard } : {}), hs, countries, missing };
}

/** Whether a reading orders anything Sila can propose: a measure on goods it names, or a lift of one in force. */
export const proposes = (r: CircularReading) => !!r.action && (r.action === "lift" ? !!r.lifts?.length : r.hs.length > 0);
