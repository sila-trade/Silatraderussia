import { type Bi, type Lang, lowerFirst, noStop, listIn, ruOf, lowerFirstRu, ruN } from "../i18n";
import { closedOn, HOME } from "./home";
import { originGroup } from "./catalog";
import { CORE } from "./tariff-core";
import { clock, fabricating } from "./env";
import { fmtPct, homeDay } from "../format";
import { authorityOf, BODY, BODY_BY_CODE, type BodyId, bodyName, bodyShort, INSTRUMENT } from "./law";
import { antiDumping } from "./regulation/antidumping";
import { citesOf } from "./regulation/cites";
import { builtInRadio } from "./regulation/radio";
import { nationalRate } from "./regulation/national";
import { rowInPart } from "./regulation/rows";
import { COUNTS, kgPer, litresOf, unitKey } from "./units";
import type { Line, Shipment } from "./types";

/**
 * ТН ВЭД ЕАЭС, 10 digits on HS 2022, with the Common Customs Tariff's rates (EEC Council Decision No. 80 of 2021):
 * every line's duty, unit, the bodies whose lists name its goods (law-ru.ts numbers them), its prohibition marks and the
 * document of conformity the technical regulations ask for it, and the lines the EAEU's tariff preferences cover. Built
 * from the EEC's published chapters by scripts/tariff/ru/build.sh. The data file is `public/data/ru-tariff.json`
 * (HOME.tariff.file), loaded once in the browser. Until it is loaded,
 * a small core (the lines the files on Sila use, in `tariff-core.ts`) answers lookups, and checks treat other codes by
 * their format alone. The broker confirms the codes; the customs system calculates the duty.
 */
export type TariffData = {
  source: Record<string, string>;
  agencies: Record<string, [string, string]>;
  units: [string, string][];
  headings: Record<string, [string, string]>;
  /** HS subheading names (6 digits) and the groups above them (5 digits), in English, for lines whose own name only
   * makes sense under them ("Other", "Crushed or ground") */
  subheadings: Record<string, string>;
  /** the HS 2022 subheadings (6 digits) in English, as the UN publishes the WCO's text ("Fruit, edible; raspberries, …,
   * fresh"): the most precise English the tariff has, the ТН ВЭД ЕАЭС being Russian only below them (hs6Name) */
  hs6en?: Record<string, string>;
  groups: Record<string, string>;
  decrees: string[];
  /** the EAEU Integrated Customs Tariff's whole description of a line whose own name says little ("Other"), [name, second name] */
  names?: Record<string, [string, string]>;
  /** lines of HS 2022 Russia's copy lacked, taken from the EAEU tariff: the Russian line whose agencies and marks each carries */
  added?: Record<string, string>;
  /** lines Russia's law marks where the FCS's copy leaves them unmarked: the instruments behind the marks Sila added (law.ts) */
  marked?: Record<string, string[]>;
  /** the lines the EAEU's tariff preferences cover (scripts/tariff/ru/preferences.py): "D" on the list for developing
   * countries, "L" on the one for the least developed, lower case where the list names the line's heading only in part ("из") */
  pref?: Record<string, string>;
  /** each line's notes of the ЕТТ (Примечания к ЕТТ ЕАЭС) by their numbers; the rate the line prints, where a note may set
   * another on some days; and each note's rates with the days they apply, ISO, "" where open (scripts/tariff/ru/
   * build_ru_tariff.py; ettRateOn, QA RF-02) */
  ett?: Record<string, string[]>;
  ettBase?: Record<string, [rate: number | null, note: string]>;
  ettRates?: Record<string, [rate: number, note: string, from: string, to: string, decision?: string][]>;
  /** rate: duty in percent, null for a specific duty (in note); decree: index into decrees, or -1 */
  lines: [code: string, en: string, alt: string, rate: number | null, unit: number, agencies: number[], prohibited: number[], note: string, decree: number][];
  /** the rows of the Commission's conformity lists (scripts/tariff/ru/conformity_marks.py): [regulation, item, the products
   * as the row names them, the document, 1 where it writes the code "из", the act], and each line's rows by index */
  conformityRows?: [reg: string, item: number | null, name: string, doc: "certificate" | "declaration" | "sgr", part: 0 | 1, act: string][];
  conformityOf?: Record<string, string>;
  /** the Union's free trade agreements, by the partner's ISO code (scripts/tariff/ru/fta.py) */
  fta?: Record<string, FtaAgreement>;
};

/**
 * A rate a free trade agreement's list sets (the Board's decision on the agreement's rates): an ad valorem rate as its
 * number; [the percent, or null, and the specific part as the ЕТТ writes it, "но не менее 0,5 евро за 1 кг"]; "ETT", no
 * preference (the ЕТТ's rate); or a discount of a percent off the ЕТТ's rate ("скидка 25 % от ставки ЕТТ ЕАЭС").
 */
export type FtaRate = number | [number | null, string] | "ETT" | { discount: number };
/**
 * One of the Union's free trade agreements as the Commission applies it to goods of the partner's origin: its Board
 * decision on the rates (`law`) and the agreement (`agreement`, its rules of origin), the day the rates apply from, the
 * rate on the goods the list doesn't name (`rest`: 0, or the ЕТТ's where the agreement prefers only the goods listed),
 * the form of the agreement's certificate of origin, the wording of the list read, and the list: a code covers the
 * lines under it, at a rate, or under the agreement with the UAE at a rate for each of `years` where they differ
 * (`{ y }`, the last for every year after). `part`: the codes the list names "из", for some of the goods under them only;
 * `conditions`: the goods its decision prefers only on a condition, in the decision's words.
 */
export type FtaAgreement = { law: string; agreement: string; from: string; rest: 0 | "ETT"; certificate: string; wording: string; years?: number[]; none?: string;
  conditions: { codes: string[]; text: string; rate: number }[]; list: Record<string, FtaRate | { y: FtaRate[] }>; part?: string[];
  /** the tariff quotas it opens (the Board's decision on each year's volumes): the codes, Russia's volume by year, its
   * unit, the decision; within the quota 0 % against the licence of the member state's authorised body */
  quotas?: { codes: string[]; unit: string; volume: Record<string, number>; decision: Record<string, string> }[] };
/**
 * A line's preference under the agreement with one partner, for goods of the partner's origin: the day it applies
 * from (the agreement's, or under the UAE's the first of the year its rate first falls below the ЕТТ's); `gsp` where
 * the Union's system of tariff preferences takes more off the duty on the line for that origin, so the goods are
 * declared under it and not under the agreement (the declarant claims one preference, on its own document of origin).
 */
export type FtaMark = { from: string; gsp?: true };
/**
 * What an agreement takes off a line's duty only on a document beyond the certificate: 0 % where the goods meet a
 * condition its decision sets (`condition`), or within a tariff quota against a licence (`quota`). The list keeps the
 * ЕТТ's rate for them: Sila estimates at it, and offers the document (catalog.ts, good to add).
 */
export type FtaOption = { from: string; condition?: true; quota?: true };

/**
 * A row of a technical regulation's list of the products declared with a document of conformity (Решения Коллегии ЕЭК):
 * the list names its products by their name and code together, so a row covers the goods its name names under the
 * code, whether the code is written whole or "из" (ТР ЕАЭС 043/2017 names heading 6403 for firefighters' boots, not
 * every shoe). `key` names it on a file, where the importer may say its goods aren't those products.
 */
/** A row of a technical regulation's list that names a line's code: its key, regulation, item, products, the document it
 * asks, whether the list names the code only in part («из»), the act that lists it; `yes`, on a file, where the declarant
 * said the goods are its products (regulation/rows.ts). */
export type ListedRow = { key: string; reg: string; item?: number; name: string; doc: "certificate" | "declaration" | "sgr"; part: boolean; act: string; yes?: true };

/** One line of the ТН ВЭД. `rate` is the duty in percent (null when the tariff gives a specific duty, in `note`). */
export type TnvedLine = {
  /** the CITES appendix the goods are of, where the file's description of them names a species the table lists (tariffLines) */
  cites?: 1 | 2 | 3;
  /** the file's description of the goods names a built-in radio transmitter, and the code is of goods that carry one (tariffLines) */
  radio?: true;
  code: string; desc: Bi; heading: Bi; sub?: string; subEn?: string; group?: string; rate: number | null; note: string; unit: Bi;
  /** the last day of the rate in force today, where a note of the ЕТТ sets it until then (ettRateOn) */
  until?: string;
  /** a note's rate «с даты вступления в силу Решения …» that isn't applied yet, the decision named, because the portal's card of it gives no day (ettOn) */
  pending?: string;
  /** the EAEU tariff's whole description, where the line's own name says little */
  full?: Bi;
  /** a line taken from the EAEU tariff: the Russian line whose agencies and marks it carries until the FCS's own is read */
  like?: string;
  /** the instruments behind marks the law sets on the line and the FCS's copy lacks (an agency, a prohibition) */
  law?: string[];
  /** the FCS's numbers for the agencies whose release the line needs */
  agencies: number[]; prohibited: number[];
  /** set when Minpromtorg lists the code under conformity (a the technical regulations certificate): the ministerial decree, "" when not given */
  decree?: string;
  /** the EAEU's tariff preferences on the line, by the group of countries whose list covers it: "whole", or "part" where
   * the list names the line's heading only in part ("из", the goods' description decides) */
  pref?: Partial<Record<PrefGroup, "whole" | "part">>;
  /** the conformity lists' rows that name the line's code, each with the products it names */
  listed?: ListedRow[];
  /** the free trade agreements whose rate on the line is below the ЕТТ's, by the partner's ISO code */
  fta?: Record<string, FtaMark>;
  /** the agreements that take its duty off on a further document: a condition met, a quota's licence */
  ftaOptions?: Record<string, FtaOption>;
};
/** The two groups of countries the EAEU's system of tariff preferences serves (Договор о ЕАЭС ст. 36). */
export type PrefGroup = "developing" | "least";
const prefOf = (m?: string): TnvedLine["pref"] => {
  if (!m) return undefined;
  const at = (c: string) => (m.includes(c) ? "whole" as const : m.includes(c.toLowerCase()) ? "part" as const : undefined);
  const d = at("D"), l = at("L");
  return { ...(d ? { developing: d } : {}), ...(l ? { least: l } : {}) };
};

type Source = { d: TariffData; index: Map<string, number> };
/**
 * The published text's slips, read without them: three headings carry a stray comma before a heading's number ("of
 * heading, 01.05"), and some lines a closing bracket with no opening one ("60 watts or less)").
 */
const unbalanced = (x: string) => ((x.match(/\)/g)?.length ?? 0) > (x.match(/\(/g)?.length ?? 0) ? x.replace(/\)(?=[^)]*$)/, "").trim() : x);
/** "Nuclear-grade Artificial Graphite" → "Nuclear-grade artificial graphite": the first letter kept, words in capitals (an acronym) kept. */
const sentenceCase = (x: string) => x.replace(/\b([A-Z])([a-z]+)\b/g, (w, a: string, rest: string, at: number) => (at === 0 ? w : a.toLowerCase() + rest));
const tidy = (d: TariffData) => {
  for (const h of Object.values(d.headings)) h[0] = h[0].replace(/\b((?:sub)?headings?), (?=\d)/g, "$1 ");
  // (and without the level dashes some lines open on, "- - - Other": the line's own words)
  for (const l of d.lines) l[1] = unbalanced(l[1]).replace(/^[\-–\s]+/, "");
  // (a line with no words of its own: its name from the tariff's full name, in sentence case)
  for (const l of d.lines) if (!l[1].trim() && d.names?.[l[0]]?.[0]) l[1] = sentenceCase(d.names[l[0]][0]);
  return d;
};
const indexed = (d: TariffData): Source => ({ d: tidy(d), index: new Map(d.lines.map((l, i) => [l[0], i])) });
const core = indexed(CORE);
let full: Source | null = null;
let loading: Promise<void> | null = null;
let version = 0;
const subs = new Set<() => void>();

/** Load the tariff once (browser only). Resolves when it is ready. */
export function loadTariff(): Promise<void> {
  if (full || typeof (globalThis as { window?: unknown }).window === "undefined") return Promise.resolve();
  loading ??= fetch(`/data/${HOME.tariff.file}`)
    .then((r) => r.json() as Promise<TariffData>)
    .then((d) => {
      full = indexed(d);
      version++;
      for (const f of subs) f();
    })
    .catch(() => { loading = null; });
  return loading;
}
/** Install the whole tariff directly (the server reads the file at start). */
export function setTariff(d: TariffData) {
  full = indexed(d);
  version++;
  for (const f of subs) f();
}
/** The whole tariff is loaded: a code it doesn't have is not a line. */
export const tariffReady = () => !!full;
/** The day the tariff Sila reads was read from the Commission's files (its `source.asOf`), for the sheet beside the duty (QA RF-09). */
export const tariffAsOf = (): string | undefined => full?.d.source.asOf;
export const subscribeTariff = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
export const tariffVersion = () => version;

/** A name as the tariff gives it: ТН ВЭД ЕАЭС is in Russian, its headings in English too, as the Harmonized System
 * gives them (scripts/tariff/ru/hs_english.py); a name with no English reads the same words in each slot. */
const said = (d: TariffData, x: [string, string] | string[]): Bi => (d.source.lang === "ru" ? { en: x[1] || x[0], ru: x[0] } : { en: x[0] });
/**
 * The ЕТТ's rate on a line on a day: a note's where one of the line's notes sets one in force that day (the notes' rates
 * with their days, ettRates), else the line's own as the tariff prints it (ettBase); a line no note touches, as stored.
 * Never the rate of the day the tariff was read: a rate the notes set until 31 December 2026 isn't applied in January,
 * nor one they set from a later day before it (QA RF-02). `until`: the last day of a note's rate in force. A rate that
 * starts «с даты вступления в силу Решения …» starts on the day the portal's card of that decision gives, not the day it
 * was signed; where the card has none (`decision` and no `from`) it isn't applied, and `pending` names the decision (QA L2-04).
 */
type EttAt = { rate: number | null; note: string; until?: string; pending?: string };
const ettOn = (d: TariffData, code: string, stored: [number | null, string], day: string): EttAt => {
  const base = d.ettBase?.[code];
  if (!base) return { rate: stored[0], note: stored[1] };
  let at: EttAt = { rate: base[0], note: base[1] };
  // (the notes' clauses in their order, the last in force winning, as the build reads them: notes_ett.py rate_on)
  for (const n of d.ett?.[code] ?? []) for (const [rate, note, from, to, decision] of d.ettRates?.[n] ?? []) {
    if (decision && !from) { if (!to || to >= day) at = { ...at, pending: decision }; }
    else if ((!from || from <= day) && (!to || to >= day)) at = { rate, note, ...(to ? { until: to } : {}), ...(at.pending ? { pending: at.pending } : {}) };
  }
  return at;
};
/** The ЕТТ's rate on a code on a day (ettOn): undefined where the tariff doesn't hold the code. */
export function ettRateOn(hs: string, day: string): EttAt | undefined {
  const src = full ?? core, i = src.index.get(digits(hs));
  return i === undefined ? undefined : ettOn(src.d, src.d.lines[i][0], [src.d.lines[i][3], src.d.lines[i][7]], day);
}
/** The ЕТТ charges nothing on the code on the day: no rate and no specific duty, so a tariff preference on it takes
 * nothing off, and none is claimed for it (Договор о ЕАЭС ст. 36: the preference is a share of the ЕТТ's duty; audit RA2
 * file 15, black tea of Sri Lanka at 0 % told to wait for its form A). */
export const freeInEtt = (hs: string, day: string) => { const r = ettRateOn(hs, day); return !!r && r.rate === 0 && !r.note; };
const lineAt = ({ d }: Source, i: number): TnvedLine => {
  const [code, en, , stored, unit, agencies, prohibited, storedNote, decree] = d.lines[i];
  // (the rate in force today: ettOn)
  const { rate, note, until, pending } = ettOn(d, code, [stored, storedNote], homeDay(clock()));
  const h = d.headings[code.slice(0, 4)] ?? ["", ""];
  const u = d.units[unit] ?? ["", ""];
  const full = d.names?.[code];
  // (a unit of the ЕТТ: [the key the quantity rules read, its Russian name])
  const unitSaid: Bi = d.source.lang === "ru" ? { en: u[0], ru: u[1] || u[0] } : { en: u[0] };
  return { code, desc: said(d, [en]), heading: said(d, h), sub: d.subheadings[code.slice(0, 6)], ...(d.hs6en?.[code.slice(0, 6)] ? { subEn: d.hs6en[code.slice(0, 6)] } : {}), group: d.groups[code.slice(0, 5)], rate, note, ...(until ? { until } : {}), ...(pending ? { pending } : {}), unit: unitSaid, agencies, prohibited, decree: decree >= 0 ? d.decrees[decree] : undefined,
    ...(full ? { full: said(d, full) } : {}), ...(d.added?.[code] ? { like: d.added[code] } : {}), ...(d.marked?.[code] ? { law: d.marked[code] } : {}), ...(d.pref?.[code] ? { pref: prefOf(d.pref[code]) } : {}),
    ...(d.conformityOf?.[code] && d.conformityRows ? { listed: rowsOf(d.conformityRows, d.conformityOf[code], [...h, d.subheadings[code.slice(0, 6)] ?? "", en, ...(full ?? [])].join(" "), code) } : {}),
    ...ftaMarks(d, code, rate, note, d.pref?.[code]) };
};

/** The code's entry on an agreement's list: the longest of its leading digits the list names. */
const listedAt = (a: FtaAgreement, code: string) => {
  for (let n = code.length; n >= 2; n--) if (a.list[code.slice(0, n)] !== undefined) return code.slice(0, n);
  return undefined;
};
/**
 * An agreement's rate on a code in a year: the list's for the code (the rate of the year under the UAE's, the last
 * year's after it), else the rate on the rest; `part` where the list names the code "из", for some of its goods only,
 * and `condition` where the decision prefers the goods only on a condition.
 */
export function ftaRate(a: FtaAgreement, code: string, year: number): { rate: FtaRate; part: boolean; condition?: string } {
  const key = listedAt(a, code), raw = key ? a.list[key] : a.rest;
  const rate = typeof raw === "object" && !Array.isArray(raw) && "y" in raw ? raw.y[Math.max(0, Math.min(raw.y.length - 1, year - (a.years?.[0] ?? year)))] : raw;
  const condition = a.conditions.find((c) => c.codes.some((x) => code.startsWith(x)))?.text;
  return { rate, part: !!key && !!a.part?.includes(key), ...(condition ? { condition } : {}) };
}
/** A rate as the percent and the specific part the ЕТТ writes beside it. */
const ftaParts = (r: Exclude<FtaRate, "ETT" | { discount: number }>): [number | null, string] => (typeof r === "number" ? [r, ""] : r);
/**
 * Whether an agreement's rate is below the ЕТТ's on a line: the ЕТТ's is the duty, and where it is lower it applies
 * (each decision's point 2). A specific rate against an ad valorem one can't be told apart by the rates alone: the
 * duty on the goods decides (dutyLine), so it counts as below.
 */
function ftaBelow(r: FtaRate, rate: number | null, note: string): boolean {
  if (r === "ETT") return false;
  const ett = specificOf(rate, note);
  if (!(rate !== null && rate > 0) && !ett) return false;
  if (typeof r === "object" && !Array.isArray(r)) return r.discount > 0;
  const [p, n] = ftaParts(r), own = n ? specificOf(p, n) : undefined;
  if (p !== null && rate !== null && p !== rate) return p < rate;
  if ((p === null) !== (rate === null)) return true;
  // (the same ad valorem rate, or a specific one on each: the specific parts, in the same unit and currency, decide)
  if (!ett) return false;
  return !own || (own.unit === ett.unit && own.currency === ett.currency && own.amount / own.per < ett.amount / ett.per);
}
/** The duty an agreement's rate leaves of the ЕТТ's ad valorem rate, where both are ad valorem only (else undefined). */
const ftaShare = (r: FtaRate, rate: number | null): number | undefined => {
  if (r === "ETT" || rate === null || rate <= 0) return undefined;
  if (typeof r === "object" && !Array.isArray(r)) return 1 - r.discount / 100;
  const [p, n] = ftaParts(r);
  return p === null || n ? undefined : p / rate;
};
// (worked out once a line: a line is looked up again and again)
const marked = new WeakMap<TariffData, Map<string, { fta?: Record<string, FtaMark>; ftaOptions?: Record<string, FtaOption> }>>();
const ftaMarks = (d: TariffData, code: string, rate: number | null, note: string, pref?: string): { fta?: Record<string, FtaMark>; ftaOptions?: Record<string, FtaOption> } => {
  if (!d.fta) return {};
  const memo = marked.get(d) ?? new Map<string, { fta?: Record<string, FtaMark>; ftaOptions?: Record<string, FtaOption> }>();
  if (!marked.has(d)) marked.set(d, memo);
  const known = memo.get(code);
  if (known) return known;
  const got = ftaMarksOf(d.fta, code, rate, note, pref);
  memo.set(code, got);
  return got;
};
const ftaMarksOf = (fta: Record<string, FtaAgreement>, code: string, rate: number | null, note: string, pref?: string): { fta?: Record<string, FtaMark>; ftaOptions?: Record<string, FtaOption> } => {
  const out: Record<string, FtaMark> = {}, options: Record<string, FtaOption> = {};
  for (const [cc, a] of Object.entries(fta)) {
    const condition = a.conditions.some((c) => c.codes.some((x) => code.startsWith(x))), quota = !!a.quotas?.some((q) => q.codes.some((x) => code.startsWith(x)));
    if (condition || quota) options[cc] = { from: a.from, ...(condition ? { condition: true as const } : {}), ...(quota ? { quota: true as const } : {}) };
  }
  for (const [cc, a] of Object.entries(fta)) {
    // (a code the list names "из" where the rest of the goods keep the ЕТТ's: whether the goods are the ones it names is
    // customs' to say, so the estimate keeps the ЕТТ's, as for the system of preferences)
    const at = (a.years ?? [Number(a.from.slice(0, 4))]).find((y) => { const r = ftaRate(a, code, y); return !(r.part && a.rest === "ETT") && ftaBelow(r.rate, rate, note); });
    if (at === undefined) continue;
    const from = a.years && at > a.years[0] ? `${at}-01-01` : a.from;
    // the system of preferences, where the partner uses it and the line is on its list wholly: the one that takes more
    // off the duty (where both are ad valorem; the agreement's otherwise)
    const g = originGroup(cc), on = pref && g !== "other" && pref.includes(g === "developing" ? "D" : "L");
    const share = ftaShare(ftaRate(a, code, at).rate, rate);
    out[cc] = { from, ...(on && share !== undefined && share > (g === "least" ? 0 : 0.75) ? { gsp: true as const } : {}) };
  }
  return { ...(Object.keys(out).length ? { fta: out } : {}), ...(Object.keys(options).length ? { ftaOptions: options } : {}) };
};

/** The tariff quota an agreement opens for a code: Russia's volume in a year, its unit and the decision that sets it. */
export function ftaQuota(country: string | undefined, code: string, year: number): { volume?: number; unit: string; decision?: string } | undefined {
  const q = ftaWith(country)?.quotas?.find((x) => x.codes.some((c) => code.startsWith(c)));
  return q ? { volume: q.volume[String(year)], unit: q.unit, decision: q.decision[String(year)] } : undefined;
}
/** The agreement with the country the goods are of, if the Union has one the tariff holds. */
export const ftaWith = (country?: string): FtaAgreement | undefined => (country ? (full ?? core).d.fta?.[country] : undefined);
/**
 * The agreement a line's goods are declared under on a day: the one with the country they are of, where its rate on
 * the line is below the ЕТТ's from that day and the system of preferences doesn't take more off.
 */
export function ftaOn(t: Pick<TnvedLine, "code" | "fta"> | undefined, country: string | undefined, day: string): { country: string; agreement: FtaAgreement } | undefined {
  const mark = t && country ? t.fta?.[country] : undefined, a = ftaWith(country);
  return mark && !mark.gsp && day >= mark.from && a ? { country: country!, agreement: a } : undefined;
}
// (a row by its regulation, item, document and products: an item's own rows each name theirs, ТР ТС 025/2012's item 1
// "мебель для учебных заведений" and "мебель для административных помещений", one key each)
const nameKey = (s: string) => { let h = 5381; for (let i = 0; i < s.length; i++) h = (Math.imul(h, 33) ^ s.charCodeAt(i)) >>> 0; return h.toString(36); };
const rowsOf = (rows: NonNullable<TariffData["conformityRows"]>, at: string, named: string, code: string): ListedRow[] => at.split(",").map((i) => rows[Number(i)]).filter(Boolean)
  .map(([reg, item, name, doc, part, act]) => ({ key: `${reg}#${item ?? ""}#${doc}#${nameKey(name)}`, reg, ...(item != null ? { item } : {}), name, doc, part: rowInPart({ reg, name }, !!part, named, code), act }));

/** How many digits a full code of the home tariff has (ТН ВЭД ЕАЭС: 10). */
export const TARIFF_DIGITS = HOME.tariff.digits;
/** A full code of the home tariff: all its digits, nothing else (a line of it or not is lineOf's to say). */
export const isTariffCode = (hs?: string): hs is string => !!hs && hs.length === TARIFF_DIGITS && /^\d+$/.test(hs);

const digits = (hs: string) => hs.replace(/\D/g, "");

/** A code written the way the tariff prints it: ТН ВЭД ЕАЭС groups its digits 4, 2, 3 and 1 ("0804 10 000 0"). */
export const dotted = (hs: string) => hs.replace(/\D/g, "").replace(/^(\d{4})(\d{2})?(\d{3})?(\d)?$/, (_, ...g) => g.slice(0, 4).filter(Boolean).join(" "));

/** The exact 10-digit line, if the code is in the ТН ВЭД (or, before it loads, in the core). */
export function lineOf(hs: string): TnvedLine | undefined {
  const c = digits(hs);
  for (const src of full ? [full] : [core]) {
    const i = src.index.get(c);
    if (i !== undefined) return lineAt(src, i);
  }
  return undefined;
}

/**
 * Every goods line found in the tariff, or undefined when any of them isn't (a short code, a typo, or the tariff
 * still loading): then the type of goods the importer chose decides the approvals instead.
 */
export function tariffLines(lines: { hs: string; desc?: Bi; model?: string; specs?: string }[], unlisted?: Unlisted[]): TnvedLine[] | undefined {
  if (!lines.length) return undefined;
  const out = lines.map((l) => lineOf(l.hs));
  if (!out.every(Boolean)) return undefined;
  // (a conformity list's row the declarant said its goods aren't the products of: it asks nothing of them; one it said they
  // are: it asks its document, QA RG-07; and Roszdravnadzor's registration only for goods the declarant said are medical
  // devices: the code is a proxy, the purpose makes the device, QA RG-08)
  return (out as TnvedLine[]).map((tl, i) => {
    // (and the CITES appendix the goods are of, where the description on the file names a species the table lists: the
    // parties' description, never the tariff's own name the line opens with, "Birds, live, Psittaciformes", which names
    // the order its code covers, not the goods)
    const d = lines[i].desc, said = d && d.en !== enLineName(tl) && d.en !== enLineName(tl, true) ? d : undefined;
    const cites = citesOf(tl.code, said?.en, said?.ru), radio = builtInRadio(tl.code, said?.en, said?.ru, lines[i].model, lines[i].specs);
    const l = cites || radio ? { ...tl, ...(cites ? { cites } : {}), ...(radio ? { radio: true as const } : {}) } : tl;
    const device = !l.agencies.includes(DEVICE_AGENCY) || !!unlisted?.some((u) => u.hs === l.code && u.row === DEVICE_ROW);
    return !unlisted?.length && device ? l : { ...l, ...(device ? {} : { agencies: l.agencies.filter((a) => a !== DEVICE_AGENCY) }), ...(l.listed ? { listed: saidOf(l.code, l.listed, unlisted) } : {}) };
  });
}
/** A line's list rows as the declarant answered them on a file: a row it said its goods aren't the products of is off, one
 * it said they are carries `yes` (regulation/rows.ts). */
export const saidOf = (hs: string, rows: ListedRow[], unlisted?: Unlisted[]): ListedRow[] =>
  rows.flatMap((x) => { const u = unlisted?.find((v) => v.hs === hs && v.row === x.key); return !u ? [x] : u.yes ? [{ ...x, yes: true as const }] : []; });
/** Roszdravnadzor's number among the agencies a line names (tariff marks every line of the codes where devices are found), and
 * the `Unlisted` row that says, for a code, that the declarant confirmed the goods are medical devices (actions.ts setDevice). */
export const DEVICE_AGENCY = 9;
export const DEVICE_ROW = "device";
/** the `Unlisted` row that says the declarant stated the goods under a code are not medical devices: the question is answered */
export const NOT_DEVICE_ROW = "not-device";
/** A conformity list's row the declarant said a line's goods aren't the products of, or, with `yes`, are (a row the code
 * doesn't settle, regulation/rows.ts): the line's code, the row's key, who said it and when (Shipment.unlisted); or, with `DEVICE_ROW`, the declarant's word that the goods under the code are medical devices. */
export type Unlisted = { hs: string; row: string; by: string; at: string; /** of a row the code doesn't settle: the goods are its products */ yes?: true };

/** Every line under a shorter code (4, 6, 8 or 10 digits). */
export function linesUnder(prefix: string, limit = 200): TnvedLine[] {
  if (!full) return [];
  const p = digits(prefix);
  if (!p) return [];
  const out: TnvedLine[] = [];
  for (let i = 0; i < full.d.lines.length && out.length < limit; i++) if (full.d.lines[i][0].startsWith(p)) out.push(lineAt(full, i));
  return out;
}

/** The lines under any of the codes given, in the tariff's order. */
function linesUnderAny(prefixes: string[], limit: number): TnvedLine[] {
  if (!full) return [];
  // the first-named first: a name's likeliest line before the others it may mean
  const out: TnvedLine[] = [], seen = new Set<number>();
  for (const p of prefixes) for (let i = 0; i < full.d.lines.length && out.length < limit; i++) {
    if (!seen.has(i) && full.d.lines[i][0].startsWith(p)) { seen.add(i); out.push(lineAt(full, i)); }
  }
  return out;
}

/**
 * What a heading (4 digits) or subheading (6 digits) of the ТН ВЭД is called; null when no line of the tariff
 * falls under it, undefined when the tariff isn't loaded yet.
 */
export function codeName(prefix: string): Bi | null | undefined {
  if (!full) return undefined;
  const p = digits(prefix);
  if (p.length !== 4 && p.length !== 6) return null;
  const first = full.d.lines.find((l) => l[0].startsWith(p));
  if (!first) return null;
  const h = full.d.headings[p.slice(0, 4)] ?? ["", ""];
  const sub = p.length === 6 ? full.d.subheadings[p] : undefined;
  // (ТН ВЭД ЕАЭС: its own Russian words, opening on a capital)
  if (full.d.source.lang === "ru") return ruBi(ruCap(ruBalanced(ruCut(ruClause(sub ?? h[0]), false))));
  return sub ? { en: sub } : { en: h[0] };
}

/**
 * Names traders use that the tariff words differently: the line or heading each means. Only names whose line is
 * unambiguous (basmati is milled rice, 1006.30; a smartphone is 8517.13).
 */
// pots and pans: of stainless steel and aluminium first (7323.93, 7615.10), then the other irons and steels
const COOKWARE = ["732393", "7615103000", "732391", "732392", "732394", "732399", "7615108009"];
// an electric kettle is among the other electro-thermic appliances (8516.79); a stove-top one, a household article
const KETTLE = ["8516797000", "732393", "7615108009"];
// (terry towels, the common kind of bath and hand towel, are 6302 60; the cotton ones of other weaves are 6302 91)
const TOWELS = ["630260", "6302910000", "63029"];
// filing cabinets standing on the floor are office furniture (9403.10 of metal, 9403.30 of wood: the HS notes to 83.04 leave
// them to 94.03); 8304.00 holds the desk-top ones
const FILING = ["9403109809", "9403105801", "9403309900", "9403301900", "8304000000"];
// shelving standing on its own is furniture (9403.20 of metal); large shelving built into shops, workshops and stores is a
// structure (7308.90.20, the HS notes to 73.08)
const SHELVING = ["9403208009", "9403202009", "9403208001", "9403202001", "7308909801", "7308905900", "7308905100"];
const FOOTWEAR = ["6402", "6403", "6404"];
// refined sunflower, soya, palm and corn oil, then the crude
const COOKING_OIL = ["151219", "150790", "151190", "151529", "1512", "1507", "1511", "1515"];
const TABLEWARE = ["691110", "6912", "392410", "7013"];
const CHICKEN = ["020711", "020712", "020713", "020714", "010511", "010594"];
const TRADE_NAMES: Record<string, string[]> = {
  basmati: ["100630"], sella: ["100630"], jasmine: ["100630"], parboiled: ["100630"],
  smartphone: ["851713"], smartphones: ["851713"], mobile: ["851713"], iphone: ["851713"],
  laptop: ["847130"], laptops: ["847130"], notebook: ["847130"],
  tyre: ["4011"], tyres: ["4011"], tire: ["4011"], tires: ["4011"],
  ghee: ["040590"], fridge: ["8418"], refrigerator: ["8418"], conditioner: ["8415"], conditioners: ["8415"],
  // chicken is the fowl of the species Gallus domesticus: its meat (0207.11 to .14) and the live birds (0105.11, 0105.94),
  // not the turkeys, ducks and geese of the rest of 02.07 ("whole chicken" found only those, manual run 15, M157)
  solar: ["854143"], chicken: CHICKEN, chickens: CHICKEN, broiler: CHICKEN, broilers: CHICKEN, griller: CHICKEN, grillers: CHICKEN,
  vitrified: ["690721"],
  // medicines by their form and kind: in measured doses (3004), antibiotics among them (3004.20, 3003.20 in bulk)
  tablets: ["3004"], capsules: ["3004"], antibiotic: ["300420", "300320"], antibiotics: ["300420", "300320"],
  // the capsicum fruits of 0904.2, by their trade names
  chilli: ["09042"], chili: ["09042"], chillies: ["09042"], paprika: ["09042"], cayenne: ["09042"],
  // swine's meat by its trade names (the tariff says "swine", and "pork" taken for a slip of "cork" finds stoppers)
  pork: ["0203", "020630", "020641", "020649", "02101", "160241", "160242", "160249"], bacon: ["021012"],
  // seats by the names they're sold under (the tariff's 9401 says "seats"; its swivel seats, 9401.3, carry no words)
  chair: ["9401"], chairs: ["9401"], sofa: ["940161", "940171"], sofas: ["940161", "940171"], swivel: ["94013"],
  // vapes: disposable e-cigarettes and their liquids (2404.12, HS 2022), and the refillable devices (8543.40)
  vape: ["240412", "854340"], vapes: ["240412", "854340"], vaping: ["240412", "854340"], eliquid: ["240412", "240419"],
  mdf: ["44111"],
  // everyday goods by the names they're bought under, each the heading HS classification gives it (a first-time
  // importer's search for "frying pan" found lavatory pans, "jeans" beans and "television" microphones, 7 November)
  cookware: COOKWARE, saucepan: COOKWARE, saucepans: COOKWARE, kettle: KETTLE, kettles: KETTLE,
  blender: ["850940"], blenders: ["850940"], juicer: ["850940"], juicers: ["850940"],
  television: ["852872"], televisions: ["852872"], tv: ["852872"], tvs: ["852872"],
  bedsheet: ["6302"], bedsheets: ["6302"], towel: TOWELS, towels: TOWELS, curtain: ["6303"], curtains: ["6303"],
  pillow: ["940490"], pillows: ["940490"], cushion: ["940490"], cushions: ["940490"], mattress: ["94042"], mattresses: ["94042"],
  mirror: ["70099"], mirrors: ["70099"], lamp: ["9405"], lamps: ["9405"], chandelier: ["9405"], chandeliers: ["9405"],
  battery: ["8506", "8507"], batteries: ["8506", "8507"], cable: ["8544"], cables: ["8544"],
  toy: ["9503"], toys: ["9503"], bicycle: ["8712"], bicycles: ["8712"], bike: ["8712"], bikes: ["8712"],
  stroller: ["871500"], strollers: ["871500"], pram: ["871500"], prams: ["871500"], pushchair: ["871500"], pushchairs: ["871500"],
  lipstick: ["330410"], lipsticks: ["330410"], soap: ["3401"], soaps: ["3401"], detergent: ["340250"], detergents: ["340250"],
  // ("t-shirt" is read as "tshirt": searchTariff)
  tshirt: ["6109"], tshirts: ["6109"], jeans: ["620342", "620462"],
  shoe: FOOTWEAR, shoes: FOOTWEAR, footwear: FOOTWEAR, sneakers: ["640411", "640219"], trainers: ["640411", "640219"],
  sandals: ["640220", "640299", "640399", "640419", "6405"], slippers: ["640419", "640299", "640220", "6405"], handbag: ["42022"], handbags: ["42022"],
  watches: ["9102"], wristwatch: ["9102"], wristwatches: ["9102"], sunglasses: ["900410"],
  // milk by the names on its carton: UHT is long-life milk (0401), full cream milk the 1 to 6 % fat of 0401.20 (a
  // dairy's "UHT milk" listed dairy cattle first and "full cream milk" only yoghurt, manual run 17)
  uht: ["0401"],
  tiles: ["6907"], cement: ["252329", "252321"], paint: ["3208", "3209"], paints: ["3208", "3209"], rebar: ["721420"], rebars: ["721420"],
  sugar: ["170199"], rice: ["100630"], juice: ["2009"], juices: ["2009"],
  tableware: TABLEWARE, dinnerware: TABLEWARE, crockery: TABLEWARE, mug: ["691110", "6912"], mugs: ["691110", "6912"],
  cutlery: ["8215", "8211"], furniture: ["9403", "9401"], shelving: SHELVING, racking: SHELVING,
};
/** Names of two words or more that mean one line or heading together (porcelain tiles are 6907.21: water absorption at most 0.5 %). */
const TRADE_PHRASES: Record<string, string[]> = {
  "porcelain tiles": ["690721"], "porcelain tile": ["690721"], "vitrified tiles": ["690721"], "ceramic tiles": ["6907"], "ceramic tile": ["6907"],
  "floor tiles": ["6907"], "wall tiles": ["6907"],
  "red pepper": ["09042"], "hot pepper": ["09042"], "chilli pepper": ["09042"], "chili pepper": ["09042"],
  // office and swivel chairs are swivel seats with variable height adjustment (9401.31 of wood, 9401.39 other)
  "office chair": ["94013"], "office chairs": ["94013"], "swivel chair": ["94013"], "swivel chairs": ["94013"],
  // test strips (blood glucose, urine) are diagnostic reagents on a backing, 3822.19
  "test strips": ["382219"], "test strip": ["382219"], "glucose strips": ["382219"], "reagent strips": ["382219"], "diagnostic strips": ["382219"],
  // 3D printers are machines for additive manufacturing (84.85, HS 2022); e-liquids are nicotine products for inhalation
  "3d printer": ["8485"], "3d printers": ["8485"], "3d printing": ["8485"],
  "full cream milk": ["040120"], "full fat milk": ["040120"], "whole milk": ["040120"],
  "vape liquid": ["240412", "240419"], "vape juice": ["240412", "240419"], "fish powder": ["030910"],
  // everyday goods (TRADE_NAMES); a phrase matches at a word's start, its plural too ("frying pans")
  "frying pan": COOKWARE, "cooking pot": COOKWARE, "cooking pan": COOKWARE, "pots and pans": COOKWARE, "non stick": COOKWARE,
  // a stove-top pressure cooker is a household article; an electric one, a cooker of 8516.60
  "pressure cooker": ["732393", "7615108009", "851660"],
  // an air fryer cooks by hot air, as an oven (8516.60); the ТН ВЭД also has "other fryers" under 8516.79
  "air fryer": ["851660", "8516792000"], "electric kettle": ["8516797000"],
  "coffee maker": ["851671"], "coffee machine": ["851671"], "espresso machine": ["851671"],
  "electric iron": ["851640"], "steam iron": ["851640"], "clothes iron": ["851640"], "hair straightener": ["851632"],
  "smart tv": ["852872"], "led tv": ["852872"], "computer monitor": ["852852"],
  // a Wi-Fi router or access point is network apparatus of 8517.62 (manual run 4, M37): not the Wi-Fi watches or remotes
  "wifi router": ["8517620003"], "wireless router": ["8517620003"], "wifi access point": ["8517620009"], "wireless access point": ["8517620009"],
  // a whole chicken is the bird not cut in pieces (0207.11 fresh or chilled, 0207.12 frozen)
  "whole chicken": ["020711", "020712"], "whole chickens": ["020711", "020712"], "frozen whole chicken": ["020712"], "whole frozen chicken": ["020712"],
  "bed sheet": ["6302"], "bed linen": ["6302"], "duvet cover": ["6302"],
  // copy paper: uncoated, 40 to 150 g/m², in sheets of A4 and smaller (4802.56), and Russia's own line for paper for
  // copying machines (4810 19 000 1); "copy" alone reaches neither (manual run E6, F1)
  "copy paper": ["480256", "4810190001"], "photocopy paper": ["480256", "4810190001"], "photocopier paper": ["480256", "4810190001"],
  "printer paper": ["480256"], "a4 paper": ["480256", "4810190001"],
  "light bulb": ["853952", "8539"], "led bulb": ["853952"], "led lamp": ["853952"], "led light": ["853952", "9405"],
  // a panel light is a ceiling (or wall) lighting fitting: for LED light sources only, 9405.11; other LED fittings 9405.42
  // ("LED panel light" found indicator panels and photovoltaic cells, run 1 of the manual runs, 15 November)
  "panel light": ["940511", "940542"], "led panel": ["940511", "940542"], "ceiling light": ["940511", "940519"],
  "ceiling fan": ["841451"], "table fan": ["841451"], "stand fan": ["841451"], "wall fan": ["841451"], "electric fan": ["841451"],
  "water heater": ["851610"], "baby stroller": ["871500"],
  // wet wipes: with soap or a disinfectant (3401.11), with a cosmetic (3307.90)
  "wet wipe": ["3401110001", "3307900001"], "baby wipe": ["3401110001", "3307900001"],
  "facial tissue": ["481820"], "paper towel": ["481820"], "kitchen roll": ["481820"],
  "toilet paper": ["481810"], "toilet roll": ["481810"], "toilet tissue": ["481810"],
  "washing powder": ["340250"], "laundry detergent": ["340250"], "dishwashing liquid": ["340250"], "dish soap": ["340250"],
  "plastic container": ["392410", "392310", "392330"], "food container": ["392410"], "storage container": ["392410"], "lunch box": ["392410"],
  "dinner plate": TABLEWARE, "dinner set": TABLEWARE, "drinking glass": ["7013"], "glass cup": ["7013"], "glass tumbler": ["7013"],
  // kitchen knives have fixed blades (8211.92); cleavers are 8214.90
  "kitchen knife": ["821192", "821490"], "kitchen knives": ["821192", "821490"],
  "reinforcing bar": ["721420"], "reinforcement bar": ["721420"],
  "pvc pipe": ["391723", "391732", "3917"], "plastic pipe": ["39172", "39173", "3917"], "steel pipe": ["7306", "7304", "7305"],
  "car part": ["8708"], "auto part": ["8708"], "car spare part": ["8708"], "vehicle part": ["8708"],
  "cooking oil": COOKING_OIL, "vegetable oil": COOKING_OIL,
  "canned tuna": ["160414"], "tinned tuna": ["160414"], "tuna can": ["160414"], "dining table": ["940360", "940320"],
  // (a run in which "bath towels" found only the non-terry line, and "filing cabinets" and "shelving units" the desk-top
  // articles of 83.04, toxins and chiller units: B6 and Y1 by hand on Test, 8 November)
  "bath towel": TOWELS, "hand towel": TOWELS, "face towel": TOWELS, "beach towel": TOWELS, "terry towel": TOWELS,
  "filing cabinet": FILING, "file cabinet": FILING, "office cabinet": FILING,
  "shelving unit": SHELVING, "steel shelving": SHELVING, "metal shelving": SHELVING, "steel shelf": SHELVING, "metal shelf": SHELVING,
  "steel shelves": SHELVING, "metal shelves": SHELVING, "storage rack": SHELVING, "steel rack": SHELVING, "metal rack": SHELVING, "pallet rack": SHELVING, "warehouse rack": SHELVING,
};

const tokens = (s: string) => s.toLowerCase().replace(/\bwi[\s-]?fi\b/g, "wifi").split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 1);
/**
 * Names Russian importers type that the tariff words differently ("смартфон" is 8517 13; "кроссовки", sports footwear),
 * each the heading or subheading ТН ВЭД ЕАЭС gives the goods; only names whose line is unambiguous.
 */
const RU_TRADE_NAMES: Record<string, string[]> = {
  смартфон: ["851713"], смартфоны: ["851713"], телефон: ["851713", "851711", "851714", "851718"], айфон: ["851713"],
  ноутбук: ["847130"], ноутбуки: ["847130"], планшет: ["847130"], компьютер: ["8471"], шины: ["4011"], шина: ["4011"], покрышки: ["4011"],
  холодильник: ["8418"], холодильники: ["8418"], морозильник: ["8418"], кондиционер: ["8415"], кондиционеры: ["8415"],
  рис: ["1006"], басмати: ["100630"], курица: CHICKEN, курицы: CHICKEN, бройлер: CHICKEN, бройлеры: CHICKEN, телевизор: ["852872"], телевизоры: ["852872"],
  обувь: FOOTWEAR, кроссовки: ["640411", "640219"], сандалии: ["640220", "640299", "640399", "640419", "6405"], тапочки: ["640419", "640299", "640220", "6405"],
  плитка: ["6907"], кафель: ["6907"], керамогранит: ["690721"], мебель: ["9403", "9401"], стул: ["9401"], стулья: ["9401"], кресло: ["9401"], диван: ["940161", "940171"],
  лампа: ["9405", "8539"], лампы: ["9405", "8539"], светильник: ["9405"], светильники: ["9405"], люстра: ["9405"], люстры: ["9405"],
  игрушки: ["9503"], игрушка: ["9503"], велосипед: ["8712"], велосипеды: ["8712"], коляска: ["871500"], коляски: ["871500"],
  мыло: ["3401"], помада: ["330410"], футболка: ["6109"], футболки: ["6109"], джинсы: ["620342", "620462"], сумка: ["4202"], сумки: ["4202"],
  часы: ["9101", "9102"], сахар: ["1701"], сок: ["2009"], соки: ["2009"], цемент: ["2523"], краска: ["3208", "3209"], краски: ["3208", "3209"], арматура: ["721420"],
  чайник: KETTLE, чайники: KETTLE, кастрюля: COOKWARE, кастрюли: COOKWARE, сковорода: COOKWARE, посуда: TABLEWARE, блендер: ["850940"], блендеры: ["850940"],
  полотенце: TOWELS, полотенца: TOWELS, подушка: ["940490"], подушки: ["940490"], матрас: ["94042"], матрасы: ["94042"], зеркало: ["70099"], зеркала: ["70099"],
  аккумулятор: ["8507"], аккумуляторы: ["8507"], батарейка: ["8506"], батарейки: ["8506"], кабель: ["8544"], кабели: ["8544"],
  вейп: ["240412", "854340"], вейпы: ["240412", "854340"], лекарства: ["3004"], таблетки: ["3004"], антибиотики: ["300420", "300320"],
  свинина: ["0203", "020630", "020641", "020649", "02101"], бекон: ["021012"], перец: ["0904"], паприка: ["09042"], молоко: ["0401", "0402"],
  солнечные: ["854143"], мдф: ["44111"], стеллажи: SHELVING, стеллаж: SHELVING,
};
const RU_TRADE_PHRASES: Record<string, string[]> = {
  "солнцезащитные очки": ["900410"], "солнечные панели": ["854143"], "солнечная панель": ["854143"], "керамическая плитка": ["6907"],
  "напольная плитка": ["6907"], "настенная плитка": ["6907"], "красный перец": ["09042"], "острый перец": ["09042"], "растительное масло": COOKING_OIL,
};
/** A Russian word without its ending, so its forms meet ("смартфон", "смартфоны", "смартфонов"); short words stay as written. */
const RU_ENDINGS = ["иями", "ями", "ами", "ого", "его", "ому", "ему", "ыми", "ими", "ов", "ев", "ей", "ам", "ям", "ах", "ях", "ой", "ый", "ий", "ая", "яя", "ое", "ее", "ые", "ие", "ом", "ем", "ую", "юю", "ых", "их", "ы", "и", "а", "я", "о", "е", "у", "ю", "ь"];
const ruStem = (w: string) => { if (w.length <= 4 || !/[а-яё]/.test(w)) return w; const e = RU_ENDINGS.find((x) => w.endsWith(x) && w.length - x.length >= 4); return e ? w.slice(0, -e.length) : w; };
/** The trade names in both languages. */
const NAMES: Record<string, string[]> = { ...TRADE_NAMES, ...RU_TRADE_NAMES };
const PHRASES: Record<string, string[]> = { ...TRADE_PHRASES, ...RU_TRADE_PHRASES };
/** Within one edit of each other (two for long words): a typing slip, not a different word. */
function near(a: string, b: string): boolean {
  const max = Math.min(a.length, b.length) >= 8 ? 2 : 1;
  if (Math.abs(a.length - b.length) > max || a.length < 4 || b.length < 4) return false;
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let best = i;
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      best = Math.min(best, cur[j]);
    }
    if (best > max) return false;
    prev = cur;
  }
  return prev[b.length] <= max;
}

/** Each line's own words and the words of the levels above it (heading, subheading, group), once per tariff. */
type Hay = { own: Set<string>; sub: Set<string>; ctx: Set<string> };
let hay: { of: Source; lines: Hay[]; words: string[] } | null = null;
function hays(src: Source) {
  if (hay?.of === src) return hay;
  const all = new Set<string>();
  const lines = src.d.lines.map(([code, en, alt]) => {
    const h = src.d.headings[code.slice(0, 4)] ?? ["", ""];
    const own = new Set(tokens(`${en} ${alt}`));
    // the subheading, group and the EAEU tariff's whole description name the line's own kind ("Fungicides" over
    // "Other"); the heading, its family
    const full = src.d.names?.[code] ?? ["", ""];
    const sub = new Set(tokens(`${src.d.subheadings[code.slice(0, 6)] ?? ""} ${src.d.groups[code.slice(0, 5)] ?? ""} ${full[0]} ${full[1]}`));
    const ctx = new Set(tokens(`${h[0]} ${h[1]}`));
    for (const w of own) all.add(w);
    for (const w of sub) all.add(w);
    for (const w of ctx) all.add(w);
    return { own, sub, ctx };
  });
  hay = { of: src, lines, words: [...all] };
  return hay;
}

/**
 * Search by code (any number of digits) or by words in Russian or English. The lines whose own words match come first,
 * then those whose heading does; a typing slip ("basmatti") still finds the word, and a trade name the tariff words
 * differently finds its line. The lines saying every word first; failing that, those saying the goods (the noun).
 */
export function searchTariff(q: string, limit = 8): TnvedLine[] {
  if (!full) return [];
  const s = q.trim();
  if (!s) return [];
  if (/^[\d .]+$/.test(s)) return linesUnder(s, limit);
  // ("t-shirt" and "t shirt" as one word: a letter on its own is no word)
  const words = tokens(s.replace(/\bt[\s-]?shirt/gi, "tshirt"));
  if (!words.length) return [];
  const h = hays(full);
  // each word of the query: the tariff's words it means (itself, a word starting with it, or one a slip away)
  const means = words.map((w) => {
    const exact = new Set<string>(), prefix = new Set<string>(), fuzzy = new Set<string>();
    // a word the tariff has, or has in its plural, is meant as written; only one it hasn't is taken for a slip
    // ("basmatti"): "router", which the tariff has as "routers", is not "outer" mistyped (manual run 4, M37)
    // (a Russian word, by its stem: "смартфон" is the tariff's "смартфоны")
    const stem = ruStem(w), russian = /[а-яё]/.test(w);
    const real = h.words.includes(w) || h.words.includes(`${w}s`) || h.words.includes(`${w}es`) || (w.endsWith("y") && h.words.includes(`${w.slice(0, -1)}ies`)) || (russian && h.words.some((t) => ruStem(t) === stem));
    for (const t of h.words) {
      // the word as written, or its plural ("fungicide", "fungicides")
      if (t === w || t === `${w}s` || t === `${w}es` || (w.endsWith("y") && t === `${w.slice(0, -1)}ies`) || (russian && ruStem(t) === stem)) exact.add(t);
      // a longer word it starts ("fert" for "fertilisers") counts for little beside the word itself: "live" is not "liver"
      else if (w.length >= 3 && t.startsWith(w)) prefix.add(t);
      else if (!real && near(w, t)) fuzzy.add(t);
    }
    // a trade name a slip away only for a word the tariff hasn't ("tiles" is the tariff's own word, not "tires" mistyped)
    const named = Object.entries(NAMES).filter(([n]) => n === w || (!real && near(n, w))).flatMap(([, codes]) => codes);
    // a Russian adjective ("красное", "сухое") says which kind; the noun ("вино") says what the goods are
    const attribute = russian && w.length > 4 && /(ый|ий|ой|ая|яя|ое|ее|ые|ие|ую|юю|ого|его|ых|их|ыми|ими)$/.test(w);
    return { exact, prefix, fuzzy, named, attribute };
  });
  // a word that means nothing in the tariff (no word like it, no trade name) doesn't count against a line
  const known = means.filter((m) => m.exact.size || m.prefix.size || m.fuzzy.size || m.named.length);
  // a trade phrase in the query names its line outright: those lines alone
  const said = words.join(" ");
  // (at a word's start: "glass cup" is not in "fibreglass cups")
  // (a longer phrase says more than one inside it: "frozen whole chicken" is the frozen bird, not "whole chicken"'s two)
  const hits = Object.entries(PHRASES).filter(([n]) => ` ${said}`.includes(` ${n}`));
  const phrased = hits.filter(([n]) => !hits.some(([m]) => m !== n && m.includes(n))).flatMap(([, codes]) => codes);
  if (phrased.length) return linesUnderAny(phrased, limit);
  if (!known.length) return [];
  // (a word met only as the start of a longer one, "вино" in "винокурения", is not that word)
  const scored: { i: number; score: number; matched: number; said: number; noun: number }[] = [];
  for (let i = 0; i < full.d.lines.length; i++) {
    const code = full.d.lines[i][0], { own, sub, ctx } = h.lines[i];
    let score = 0, matched = 0, said = 0, noun = 0;
    for (const m of known) {
      let best = 0;
      for (const t of m.exact) { if (own.has(t)) best = Math.max(best, 6); else if (sub.has(t)) best = Math.max(best, 5); else if (ctx.has(t)) best = Math.max(best, 3); }
      // a trade name's own line first, and among its lines those that say the word themselves ("paints" before "varnish")
      // (and in the order the name lists them: stainless steel pans before cast iron ones)
      const at = m.named.findIndex((c) => code.startsWith(c));
      if (at >= 0) best = (best >= 6 ? 8.5 : 8) - at * 0.01;
      for (const t of m.prefix) { if (own.has(t)) best = Math.max(best, 2.5); else if (sub.has(t)) best = Math.max(best, 2); else if (ctx.has(t)) best = Math.max(best, 1); }
      if (best < 5) for (const t of m.fuzzy) { if (own.has(t)) best = Math.max(best, 4); else if (sub.has(t) || ctx.has(t)) best = Math.max(best, 2); }
      if (best) matched++;
      if (best > 2.5) { said++; if (!m.attribute) noun++; }
      score += best;
    }
    if (matched) scored.push({ i, score, matched, said, noun });
  }
  // the lines saying every word of the query first; when none does, those saying the most, and among them those
  // saying the goods (the noun) before those saying only which kind (the adjective): «красное вино» is wine, not
  // red fish (audit 18b)
  const most = Math.max(0, ...scored.map((x) => x.said));
  const keep = scored.filter((x) => x.said === most);
  keep.sort((a, b) => b.noun - a.noun || b.matched - a.matched || b.score - a.score || full!.d.lines[a.i][0].localeCompare(full!.d.lines[b.i][0]));
  return keep.slice(0, limit).map((x) => lineAt(full!, x.i));
}

/** The headings of a chapter (two digits) that have lines in the ТН ВЭД, with their names. */
export function headingsIn(chapter: string): { code: string; name: Bi; lines: number }[] {
  if (!full) return [];
  const count = new Map<string, number>();
  for (const l of full.d.lines) if (l[0].startsWith(chapter)) count.set(l[0].slice(0, 4), (count.get(l[0].slice(0, 4)) ?? 0) + 1);
  return [...count.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([code, lines]) => {
    const h = full!.d.headings[code] ?? ["", ""];
    return { code, name: { en: h[0].replace(/[.:;]\s*$/, "") }, lines };
  });
}

/**
 * A line's own words that only say how its goods are fitted, made to work or used ("Fitted with a camera", "Designed
 * for mounting on road vehicles", "Electrically operated", "Self-propelled"): the goods are named above it. "Electrically
 * operated locks" names its goods.
 */
const fittedOnly = (x: string) => /^((specially|electrically)\s+)?(fitted|equipped|designed|intended|suitable|used|operated|powered|combined|mounted|adapted)\s+(with|for|in|by|from|as|to|or|on)\b/i.test(x)
  || /^(electrically operated|self-propelled|powered)\b[.,]?(\s|$)(?![a-z])/i.test(x) || /^incorporating\b/i.test(x);

/**
 * What a line is, in words: its own name, under its subheading or heading when the name alone says little ("Other").
 * `underHeading`: shown in a list already under its heading, so the heading is left out.
 */
/** A line's words that are only a participle and how, naming no goods: "Agglomerated with resins", "Non-agglomerated"
 *  (of particle board: a file read "Ceramic sinks and agglomerated with resins of wood", 9 November). */
const participial = (x: string) => /^(non-)?[a-z]{4,}ed(\s+(with|by|in|on)\s.*)?$/i.test(x)
  // (and how, before it or joined to it: "Numerically controlled" of a lathe, "Wind-powered", "Liquid-filled, for direct
  // reading"; a state that opens on "un", "Unwrought or in powder form", "Unworked, simply sawn"; a weave, "Plain weave,
  // weighing…", of a fabric: run K, 10 November)
  // (only with nothing named after it: "Unmanned aircraft", "Flat-rolled products", "Electrically operated wrist-watches"
  // name their goods)
  || /^(?:[a-z]+ly\s+[a-z]{4,}ed|[a-z]+-[a-z]+ed|un[a-z]+(?:ed|ught)|non-[a-z]+)(?=,|$|\s+(?:for|with|by|in|on)\b|\s+(?:or|and)\s+(?:in|of|simply|merely|not|partly|semi-)\b)/i.test(x)
  || /^[a-z-]+\s+weave\b/i.test(x)
  // (and a lone adjective, "Coniferous", "Industrial", "Pneumatic", "Self-adhesive" of the WCO's subheadings: of what
  // goods it says nothing; a chemical's name, "Octanal", "Arsenic", stays a name)
  || /^(?!couscous)[a-z-]*(ous|ical|ial|ive|ary|eric|ionic|ific|matic|voltaic|anic)\.?$/i.test(x.trim());
/**
 * The EAEU tariff's whole description in English, written as its levels ("Coal, other than anthracite… - coal powder"):
 * the first level's first clause, then the line's own words. (lineName names a line by it where its own words say too
 * little.)
 */
export function wholeDescription(x: string): string {
  const clip = (t: string, n: number) => (t.length > n ? `${t.slice(0, n).replace(/[\s,]+\S*$/, "")}…` : t);
  // (and the EAEU text's spelling slips: 7323.99's "artciles")
  const parts = x.replace(/\s&\s/g, " and ").replace(/\bartciles\b/g, "articles").replace(/[.]\s*$/, "").split(/\s+-\s+/).map((p) => p.trim()).filter(Boolean);
  // (without the brackets that only point at the lines beside it: "(excluding high speed and silicon-manganese steel)")
  const top = clip(parts[0].split(";")[0].replace(/\s*\((excluding|other than|except)\b[^)]*\)?/gi, "").replace(/[.;:,]\s*$/, "").trim(), parts.length > 1 ? 70 : 90);
  const own = clip(parts[parts.length - 1], 70);
  return parts.length > 1 ? `${top}: ${lowerFirst(own)}` : top;
}

// "Other electric heating appliances" names its goods, where "Other" and "Other, of steel" don't
const othersNamed = (x: string) => /^others?\s+(?!(of|in|for|with|than|not|whether|kinds?|types?|parts?)\b)\p{L}{3,}\s+\p{L}{3,}/iu.test(x);
// a state and nothing else ("Frozen", "Fresh or chilled", "Dried, whether or not sliced"); "Frozen uncut fowls" names its goods
const onlyState = (x: string) => /^(fresh|frozen|chilled|dried|crushed|ground|pressed|mixed|whole|dyed|bleached|unbleached|printed|plain|single|multiple|boneless)\b/i.test(x)
  && (x.toLowerCase().match(/[a-z]+/g) ?? []).every((w) => /ed$/.test(w) || /^(fresh|frozen|chilled|ground|whole|plain|single|multiple|uncut|cut|boneless|bone|or|and|nor|whether|not|neither|in|the|of|a|an|but|than)$/.test(w));
// (a line the EAEU copy writes in lower case names its goods all the same, "potassium silicate", "prepared or preserved
// liver of camels", "turnips": a fragment only where it opens on a bracket or a figure, or on a state with nothing named
// after it, "unworked, in the form of sawn blocks"; never "Sodium silicates", the level above, for potassium silicate)
const lowerFragment = (x: string) => /^[(\d]/.test(x) || /^[a-z][a-z-]*(?:ed|ous|ly)(?:,|$)/.test(x) || /^(?:un|non-)[a-z-]+(?:,|$)/.test(x);
/**
 * A line's English words that say little alone: "Other", a state ("Fresh", "Crushed or ground"), a fragment that
 * continues its parent ("of a kind used for…", "In shell"), or words that point back at it ("Their parts", "Its
 * parts": a radiator's parts read "Their parts", run K). The goods are named from the level above
 * (nameOf), whatever its own words.
 */
// (a use without the goods, "Seed" of 1003.10 under "Barley": every cereal's seed line read "Seed" alone, manual run 18)
const onlyUse = (x: string) => /^seeds?(\s+for\s+sowing)?$/i.test(x.trim());
const vagueWords = (x?: string) => !x || /^others?\b/i.test(x) || onlyUse(x) || lowerFragment(x) || /^(of|in|for|with|not|neither|containing|weighing|measuring|exceeding|having|put up)\b/i.test(x) || /^(their|its)\s/i.test(x) || /^\S+-type\b/i.test(x) || onlyState(x) || fittedOnly(x)
  || participial(x);
/**
 * A line of ТН ВЭД ЕАЭС by its name: the tariff's own words (the Commission's, never reworded), its line's where they
 * name the goods ("смартфоны", "финики"), else the nearest level above that does: "прочие" is its level's goods, and a
 * line whose words only qualify them ("с рабочим объемом цилиндров…", "массой более 10 кг") reads under that level.
 * A heading's name is its first clause; a name is cut at a word past 70 characters unless whole.
 */
// (Cyrillic words end at a space or a stop: JavaScript's \b knows only Latin letters)
const RU_END = "(?=[\\s,:;.()]|$)";
// (nor does a rate's season name the goods, "с 1 ноября по 20 декабря" of the tomatoes of 0702: QA A5-08)
const RU_VAGUE = new RegExp(`^(прочи[еийх]|прочая|прочее|прочего|кроме|частей|части|с \\d{1,2} [а-яё]+ по)${RU_END}`, "i");
const RU_QUALIFIER = new RegExp(`^(с|со|из|в|во|для|без|не|на|по|при|массой|весом|стоимостью|мощностью|объемом|объёмом|емкостью|ёмкостью|вместимостью|грузоподъемностью|производительностью|напряжением|площадью|шириной|толщиной|длиной|диаметром|высотой|содержащи[еймх]|более|менее|бывши[ей]|новы[ей]|предназначенны[ей]|используемы[ей]|сорта|свежие|охлажденные|замороженные|сушеные)${RU_END}`, "i");
/** one word that only qualifies the goods above it: an adjective ("короткозерный", "женская") */
// (or a list of them, "настольные, настенные, напольные…", "расфасованные в формы…"; or a size, "24 см или более")
// (or one with the words that qualify it after a preposition, «очищенный от скорлупы» of 0802 22: manual run 11)
// (two such words joined by «и» qualify too: «недробленый и немолотый» of 0904 11 is the pepper above it, audit Obs-10a;
// «-ий» is left out of the pair, being the ending of «стронций и барий» as well)
const RU_ADJECTIVE = /^([а-яё-]+(ый|ий|ой|ая|яя|ое|ее|ые|ие)(,|\s+(или|в|во|для|от|из|с|со|на|по|до|при|без)\s|$)|\d|[а-яё-]+(ый|ой|ая|яя|ое|ее|ые|ие)\s+и\s+[а-яё-]+(ый|ой|ая|яя|ое|ее|ые|ие)$)/i;
const ruWords = (x: string) => x.split(/\s+/).filter((w) => /[а-яёa-z]{3,}/i.test(w)).length;
const ruClause = (x: string) => x.split(/;\s/)[0].replace(/[:;.,]\s*$/, "").trim();
// (where a name goes on past its goods to what it includes, leaves out or qualifies them by: ", включая", ", кроме",
// ", в другом месте…", never a comma inside a list of goods, "Плиты для мощения, плитки облицовочные…")
const RU_QUALIFIES = /,\s(?=включая\s|кроме\s|в другом месте\s|не включенн)/;
const ruCut = (x: string, whole: boolean) => {
  // a name past 70 characters is its goods' own words before what it goes on to qualify them by, "Светильники и
  // осветительное оборудование" of "…, включая прожекторы, …, в другом месте не поименованные": the same in every list
  // and the file's title; past that, a list cuts it at 70 characters, and the title (`whole`) reads it whole, never
  // cut short (owner, 13 November)
  if (x.length > 70) { const head = x.split(RU_QUALIFIES)[0].trim(); if (head.length < x.length && ruWords(head) >= 2) x = head; }
  if (whole || x.length <= 70) return x;
  const cut = x.slice(0, 70).replace(/[\s,]+\S*$/, "");
  // never a bracket left open where the cut fell inside it
  const open = (cut.match(/\(/g) ?? []).length > (cut.match(/\)/g) ?? []).length ? cut.slice(0, cut.lastIndexOf("(")).replace(/[\s,]+$/, "") : cut;
  return `${open || cut}…`;
};
/** Never a bracket left open: a clause cut at a semicolon inside one ends before it. */
const ruBalanced = (x: string) => {
  let depth = 0, at = -1;
  for (let i = 0; i < x.length; i++) { if (x[i] === "(") { if (depth === 0) at = i; depth++; } else if (x[i] === ")" && depth) depth--; }
  return depth && at > 0 ? `${x.slice(0, at).replace(/[\s,:]+$/, "")}${x.endsWith("…") ? "…" : ""}` : x;
};
const ruCap = (x: string) => (x ? x[0].toUpperCase() + x.slice(1) : x);
function ruLineName(l: TnvedLine, whole = false): string {
  // (a rate's season at its end is no part of the goods' name, "молодой, с 1 января по 30 июня"; QA A5-08)
  const own = ruClause(l.desc.ru ?? l.desc.en).replace(/,?\s*с \d{1,2} [а-яё]+ по (?:\d{1,2} [а-яё]+|конец [а-яё]+)\s*$/i, "")
    // (a line that is a trade name in quotes alone, «"сплит-системы"» of 8415 10 900 0, is that name without them)
    .replace(/^["«„]([^"«»„“]+)["»“]$/, "$1");
  // (a Latin name alone, "Mytilus spp", is the species of the goods above it)
  // (a relative clause qualifies the goods of the level above, «наибольший наружный диаметр которых не более 30 мм» of
  // 8482 10: manual run 16)
  const vague = (x: string) => RU_VAGUE.test(x) || RU_QUALIFIER.test(x) || ruWords(x) < 1 || RU_ADJECTIVE.test(x.trim()) || !/[а-яё]/i.test(x) || /(^|\s)котор[а-яё]+/i.test(x);
  if (!vague(own)) return ruCap(ruBalanced(ruCut(own, whole)));
  // the levels above, nearest first (the file's whole name: heading – level – … – the line)
  const chain = (l.full?.ru ?? "").split(" – ").slice(0, -1).map(ruClause).filter(Boolean);
  // (a line the compiled tariff gives no whole name for climbs its subheading and group, which every line has, before
  // its heading: 0802 22 «очищенный от скорлупы» is «Орех лесной, или лещина», not «Прочие орехи»; manual run 11)
  const levels = chain.length ? chain.reverse() : [l.sub, l.group, l.heading.ru ?? l.heading.en].map((x) => (x ? ruClause(x) : "")).filter((x) => x && x !== own);
  const named = levels.find((x) => !vague(x)) ?? levels[levels.length - 1] ?? own;
  const name = RU_VAGUE.test(own) || !own ? named : `${named}: ${own}`;
  return ruCap(ruBalanced(ruCut(name, whole)));
}
const ruBi = (x: string): Bi => ({ en: x, ru: x });
/** A heading's name in English, short, as a file's title reads it: its first clause ("Luminaires and light fittings" of
 * "Luminaires and light fittings; including searchlights…"), without what it excludes in brackets, and a long one to its
 * first comma ("Automatic data processing machines and units thereof"). */
export function enHeadingName(h: string): string {
  const first = h.split(";")[0].replace(/\s*\([^)]*\)/g, "").replace(/,?\s*n\.e\.c\..*$/i, "").replace(/[.,:]\s*$/, "").trim();
  // (a heading that lists its goods, "Dates, figs, pineapples, avocados, guavas, mangoes and mangosteens", names none of them
  // alone: a line of it is any of them, so it is the list whole, never its first item; QA A5-08)
  const items = first.split(/,\s*|\s+(?:and|or)\s+/);
  if (items.length >= 3 && first.length <= 80 && items.every((x) => x.trim().split(/\s+/).length <= 2)) return first;
  return first.length > 48 && first.includes(",") ? first.slice(0, first.indexOf(",")).trim() : first;
}

/**
 * A line named in English by its HS subheading (6 digits), the most precise English there is: the ТН ВЭД ЕАЭС is Russian
 * only below it. The WCO writes "Head; what": "Fruit, edible; raspberries, blackberries, mulberries, and loganberries,
 * fresh" names "Raspberries, blackberries, mulberries, and loganberries, fresh", and "Fish; fresh or chilled, Atlantic
 * salmon …" keeps its head, the words after it only qualifying it. A subheading that names nothing of its own ("other
 * articles n.e.c.") names none. Shortened, a name loses its brackets and then whole clauses, never a word in the middle
 * (audit R2-98, Obs-9e: "Fish", "Instruments and appliances used in medical").
 */
export function hs6Name(text: string, uncut = false): string | undefined {
  const at = text.indexOf(";"), head = at < 0 ? "" : text.slice(0, at).trim();
  let what = (at < 0 ? text : text.slice(at + 1)).replace(/\b(fruits?|goods|articles|products)?\s*n\.e\.c\.[^,;]*/gi, "").replace(/\s*,\s*,/g, ",").trim().replace(/^[,\s]+|[,\s]+$/g, "");
  if (!what || /^others?\b/i.test(what)) return undefined;
  // (the words after the head only qualify it, "electric, designed for use solely with LED light sources": the head
  // stays, "Luminaires and light fittings, electric, …"; a word alone before the first comma that reads as an
  // adjective is one)
  const first = what.split(",")[0].trim();
  const qualifies = /^(fresh|chilled|frozen|dried|live|still|sparkling|raw|refined|crude|roasted|unroasted|salted|smoked|boneless|bone-in|of|with|without|for|in|containing|whether|not|weighing|portable|new|used|in the form|put up|having|whole|cut|crushed|ground|unwrought|worked|knitted|other than)\b/i.test(what)
    || (!/\s/.test(first) && /(ic|ical|ed|ous|ive|less|ful)$/i.test(first))
    // (a bracket first only qualifies the head too: "Peat; (including peat litter), whether or not agglomerated")
    || first.startsWith("(");
  if (qualifies && head) what = `${head}, ${what}`;
  const name = what.charAt(0).toUpperCase() + what.slice(1);
  if (uncut) return name;
  // (and no comma left hanging where a bracket closed the text: "…water heaters, non-electric, (other than instantaneous
  // gas…)" is "…water heaters, non-electric", never "…non-electric,"; the real shipments' run, 1 January 2027)
  const bare = name.replace(/\s*\([^)]*\)/g, "").replace(/\s*,(\s*,)+/g, ",").replace(/^[,\s]+/, "").replace(/[,;:\s]+$/, "").replace(/\s{2,}/g, " ").trim();
  if (bare.length <= 60) return bare;
  const cuts = [...bare.matchAll(/,\s/g)].map((m) => m.index!).filter((i) => i >= 20 && i <= 60);
  return cuts.length ? bare.slice(0, cuts[cuts.length - 1]) : bare;
}

/** A ТН ВЭД line in English, one function for every name of it: by its HS subheading where that names goods of its own
 * (hs6Name), else by its heading as the HS names it; "" where the HS gives no English (the Russian then stands in both). */
export const enLineName = (l: Pick<TnvedLine, "subEn" | "heading">, uncut = false): string =>
  (l.subEn && hs6Name(l.subEn, uncut)) || (l.heading.en && l.heading.en !== l.heading.ru && !/[А-Яа-яЁё]/.test(l.heading.en) ? enHeadingName(noStop(l.heading.en)) : "");

export function lineName(l: TnvedLine, underHeading = false, uncut = false): Bi {
  // (the ЕТТ's lines are Russian only: in English a line is named by its heading as the Harmonized System gives it in
  // English, its code beside it on every screen; the Russian name is the ЕТТ's own. A heading with no English keeps the
  // Russian name in both: audit 14.12, PS-04, FD-07)
  if (l.desc.ru !== undefined) {
    const ru = ruLineName(l, uncut), en = enLineName(l, uncut);
    return en ? { en, ru } : ruBi(ru);
  }
  const vague = vagueWords;
  const letters = (x: string) => x.toLowerCase().replace(/[^a-z]/g, "").replace(/s/g, ""); // "carcases" and "carcasses" alike
  // (`uncut`: no level cut short, for the goods' whole name, goodsName)
  const clip = (x: string, n: number) => (x.length > n && !uncut ? `${x.slice(0, n).replace(/[\s,]+\S*$/, "")}…` : x);
  // a level's first clause, without the exclusions that only point at other subheadings ("other than those of 6907.30")
  const first = (x: string) => clip(x.split(";")[0].replace(/,\s*other than those\b[^:]*$/i, "").replace(/[.;:,]\s*$/, "").trim(), 70);
  const lower = lowerFirst;
  const whole = wholeDescription;
  // (a name, without the full stop the tariff's description ends on)
  const d = noStop(l.desc.en.trim());
  let en = d;
  // too few words of its own to say what the goods are ("Other", "Of steel", "coal powder"): the EAEU tariff's whole
  // description, where it has one; a name with words of its own keeps them, read under its levels
  const thin = (x: string) => x.replace(/^others?\b[,:\s]*/i, "").split(/\s+/).filter((w) => w.replace(/\W/g, "").length > 2).length < 3;
  // a line taken from the EAEU tariff is named by its whole description already
  if (l.like) en = whole(d);
  else if (vague(d) && thin(d) && l.full?.en && !thin(whole(l.full.en))) en = whole(l.full.en);
  else if (vague(d)) {
    // the nearest level above that says what the goods are: the subheading, its group, or the heading; where each
    // starts "Other" too ("Other articles of aluminium"), the nearest with words of its own
    const levels = [l.sub, l.group, underHeading ? undefined : l.heading.en].filter((x): x is string => !!x).map(first).filter((c) => letters(c) !== letters(d));
    // (a level the WCO writes in lower case continues the one above it, "gross vehicle weight not exceeding 5 tonnes": a
    // EAEU line's lower case is a name, a level's never)
    // (where every level opens on "Other", the nearest that names goods after it: "Other bars and rods of iron…" for "Of
    // circular cross-section…", never that section alone)
    // (only where the line's own words name no goods after their "Other": "Other flags" are flags)
    const noGoods = !d || /^others?\W*$/i.test(d) || vague(d.replace(/^others?\b[,:\s]*/i, "").trim() || undefined);
    const ctx = levels.find((c) => !vague(c) && !/^[a-z]/.test(c)) ?? (noGoods ? levels.find((c) => /^others?\s+[a-z]{3,}\s/i.test(c) && !/^others?\s+(of|in|for|with|than|not)\b/i.test(c)) : undefined)
      ?? (thin(d) ? levels.find((c) => c.replace(/^others?\b[,:\s]*/i, "").trim()) : undefined);
    // a heading that lists different goods ("water heaters; space heaters; hair dryers; irons; other electro-thermic
    // appliances…") names only its first one: a line naming its own goods ("Other electric heating appliances") reads
    // alone, never under that first one (an electric kettle's line read "Electric instantaneous or storage water
    // heaters…" to its supplier, 7 November)
    const listHead = !!ctx && !underHeading && ctx === first(l.heading.en) && /;/.test(l.heading.en) && ![l.sub, l.group].some((x) => x && first(x) === ctx);
    en = !ctx ? d || first(l.heading.en) : listHead && othersNamed(d) ? d : !d || letters(ctx).includes(letters(d)) ? ctx : `${ctx}: ${lower(d)}`;
  } else {
    // a cut or a part that doesn't say of what ("Frozen breasts", "Fillets"): the level above that does ("Of fowls of
    // the species Gallus domesticus") follows it
    // (not an EAEU line written in lower case, a whole name already: "Potassium silicate", never "… of sodium")
    const of = [l.sub, l.group].find((x): x is string => !!x && /^of\s/i.test(x));
    if (of && !/^[a-z]/.test(d) && d.split(/\s+/).length <= 3 && !letters(d).includes(letters(of.slice(3)))) en = `${d} ${lower(first(of))}`;
  }
  // (a name opens on a capital, "Potassium silicate" of the EAEU copy's "potassium silicate"; "n-Heptene" as written)
  if (/^[a-z]{2}/.test(en)) en = `${en[0].toUpperCase()}${en.slice(1)}`;
  return { en };
}

/**
 * Lines shown together, each by its name; where two read the same in English ("Rods" under high-speed steel and under
 * silico-manganese steel), each takes its subheading's words: "Rods of high-speed steel".
 */
export function namesOf(ls: TnvedLine[], underHeading = false): Bi[] {
  // ТН ВЭД ЕАЭС: two lines that read the same each take the nearest level above that tells them apart, else their code
  if (ls.length && ls.every((l) => l.desc.ru !== undefined)) {
    const ns = ls.map((l) => ruLineName(l));
    return ns.map((n, i) => {
      const twins = ns.map((m, j) => (m === n ? j : -1)).filter((j) => j >= 0);
      if (twins.length < 2) return ruBi(n);
      // (the line's own words first, where the cut name lost them: the wines of 2204 21 06–07 read alike to «…в
      // бутылках с…», and only «с защищенным наименованием по происхождению» or «…географическим указанием» tells
      // them apart; audit RA2 file 18)
      // («прочие сортовые вина» names goods; «прочее» alone does not)
      const own = (l: TnvedLine) => { const x = ruClause(l.desc.ru ?? ""); return ruWords(x.replace(RU_VAGUE, "")) ? [x] : []; };
      const levels = (l: TnvedLine) => [...own(l), ...(l.full?.ru ?? "").split(" – ").slice(0, -1).map(ruClause).filter(Boolean).reverse()];
      const mine = levels(ls[i]).find((lv) => !n.includes(lv) && twins.some((j) => j !== i && !levels(ls[j]).includes(lv)));
      return ruBi(mine ? `${n} (${lowerFirstRu(ruCut(mine, false))})` : `${n} (${dotted(ls[i].code)})`);
    });
  }
  // (a level's first clause, without the exclusions that only point at other lines: "Salmonidae, excluding edible fish
  // offal of subheadings 0302.91 to 0302.99", "Fish, frozen, excluding fish fillets…")
  const first = (x?: string) => {
    const t = x?.split(";")[0].replace(/,\s*(excluding|other than|except)\b.*$/i, "").replace(/[.;:,]\s*$/, "").trim();
    return t && t.length > 60 ? `${t.slice(0, 60).replace(/[\s,]+\S*$/, "")}…` : t;
  };
  const lower = lowerFirst;
  // "Rods" + "Of high-speed steel" → "Rods of high-speed steel"; "Frozen" + "Turkeys" → "Turkeys: frozen"
  const qualify = (n: string, ctx: string) => /^(of|in|for|with|containing|not|whether)\b/i.test(ctx) ? `${n}${n.includes(",") ? "," : ""} ${lower(ctx)}` : `${ctx}: ${lower(n)}`;
  // two names read the same where their letters do: the tariff's own spacing slips ("Oncorhynchuskisutch" of 0304.81
  // beside 0304.41's "Oncorhynchus kisutch") hid that one line is fresh fillets and the other frozen (manual run 16)
  const same = (x: string) => x.toLowerCase().replace(/[^a-z]/g, "");
  let names = ls.map((l) => lineName(l, underHeading));
  // the subheading first, then the group above it, then the heading, and only where those words tell the lines apart
  // (fresh 0302.14 and frozen 0303.13 share their subheading's and group's words: only "Fish, fresh or chilled" and
  // "Fish, frozen" tell them apart)
  for (const level of [(l: TnvedLine) => l.sub, (l: TnvedLine) => l.group, (l: TnvedLine) => (underHeading ? undefined : l.heading.en)]) {
    const ctxs = new Map<string, Set<string>>();
    names.forEach((n, i) => ctxs.set(same(n.en), (ctxs.get(same(n.en)) ?? new Set()).add(first(level(ls[i])) ?? "")));
    names = names.map((n, i) => {
      const ctx = first(level(ls[i]));
      const apart = names.filter((m) => same(m.en) === same(n.en)).length > 1 && ctxs.get(same(n.en))!.size > 1;
      return apart && ctx && !/^other\b/i.test(ctx) && !n.en.toLowerCase().includes(ctx.toLowerCase().replace(/…$/, "")) ? { ...n, en: qualify(n.en, ctx) } : n;
    });
  }
  return names;
}

/**
 * What a shipment carries, named from its tariff lines in both languages: one line by its own name, two together,
 * more by the first and how many others. Nothing typed: the tariff's own words.
 */
export function goodsName(kw: TnvedLine[], whole = false): Bi {
  // (the same lines are named the same until the tariff changes: a state of many files names each set once)
  // (`whole`: the English name not cut at 48 characters, "Chandeliers and other electric ceiling or wall lighting
  // fittings" for "Chandeliers and other electric ceiling or wall…": the file's own title reads it whole; owner, 13 November)
  const key = `${version}:${whole ? "w:" : ""}${kw.map((l) => l.code).join(",")}`;
  const known = named.get(key);
  if (known) return { ...known };
  if (named.size > 5000) named.clear();
  const name = nameOf(kw, whole);
  named.set(key, name);
  return { ...name };
}
/** The file's goods named from their tariff lines: the short name every list shows, and the English whole where the short
 * one is cut ("… ceiling or wall…"), which the file's title reads (owner, 13 November). */
export function nameFileGoods(s: { goods: Bi; goodsWhole?: Bi }, kw: TnvedLine[]) {
  s.goods = goodsName(kw);
  const whole = goodsName(kw, true);
  if (whole.en !== s.goods.en || ruOf(whole) !== ruOf(s.goods)) s.goodsWhole = whole;
  else delete s.goodsWhole;
}
const named = new Map<string, Bi>();
/**
 * A word the tariff's lines open on that only qualifies their goods, never names them: alone it is no name of the goods
 * (D809). The tariff's own, found by reading every line named by a single word (goods-names.test.ts holds every line to it).
 */
const QUALIFIERS = "Photovoltaic|Halogenated|Cyclanic|Shelled|Powered|Adjustable|Expansible|Agricultural|Scientific|Thermionic|Animal";
export const LONE_QUALIFIER = new RegExp(`^(${QUALIFIERS})\\.?$`);
/** Nor does a name end on one, cut from the list of qualifiers it opens: "Acyclic alcohols", never "Acyclic alcohols and
 * their halogenated" of "… and their halogenated, sulphonated, nitrated or nitrosated derivatives". */
export const QUALIFIER_TAIL = new RegExp(` and (their|its) (${QUALIFIERS})$`, "i");
function nameOf(kw: TnvedLine[], whole = false): Bi {
  // ТН ВЭД ЕАЭС: one line by its name, two together, more by the first and how many others
  if (kw.length && kw.every((l) => l.desc.ru !== undefined)) {
    const ns = [...new Set(kw.map((l) => ruLineName(l, whole)))];
    const ru = ns.length === 1 ? ns[0] : ns.length === 2 ? `${ns[0]} и ${lowerFirstRu(ns[1])}` : `${ns[0]} и еще ${ns.length - 1} ${ruN(ns.length - 1, ["позиция", "позиции", "позиций"])}`;
    // (in English, as the Harmonized System names each line, its subheading where that names goods of its own: a party
    // abroad reads that, the Russian staying the tariff's own line; no English, the Russian in both; enLineName)
    const es = [...new Set(kw.map((l) => enLineName(l, whole)))];
    if (es.some((x) => !x)) return ruBi(ru);
    return { en: es.length === 1 ? es[0] : es.length === 2 ? `${es[0]} and ${lowerFirst(es[1])}` : `${es[0]} and ${es.length - 1} more`, ru };
  }
  // a name's first clause ("Long life milk", not its containers and fat content), without a botanical name in
  // brackets or a qualifier that only narrows it; a long clause to its first comma
  // (`heading`: a heading's name, which nothing above it can stand in for: one opening on a word that only qualifies its
  // goods keeps its clause, "Thermionic, cold cathode or photo-cathode…", never "Thermionic"; D809)
  const short = (x: string, _first = 0, heading = false) => {
    // ("n.e.s." / "n.e.c.", the tariff's "not elsewhere specified", only narrows the name: "Metal furniture", never
    // "Metal furniture n.e.s"; run E, D353)
    x = x.replace(/\s+n\.\s?e\.\s?[sc]\.?(?=[\s,;:]|$)/gi, "");
    let t = x.split(/;\s?|:\s/)[0].replace(/\s*\(([A-Z][a-z]+ [a-z]+|other than|excluding|for example|e\.g\.)[^)]*\)?/g, "")
      .replace(/,\s*(other than|whether or not|not |excluding|except|including|of a kind|in containers|in packings|in immediate)[^,]*.*$/i, "")
      .replace(/\s+including\b.*$/i, "").replace(/ (Pieces|Powder|Bulk|Packages|Containers|Bags|Cans|Bottles)\b/g, (w) => w.toLowerCase());
    // (at a comma that separates, followed by a space: never inside a chemical name's numbering, "1,1,1-trichloroethane",
    // "N, N-dialkyl"; nor where the first item alone names nothing, "Parts" of "Parts, trimmings and…")
    // (nor in a list of words that qualify one noun at its end, "Electric table, desk, bedside or floor-standing
    // luminaires": whole, where it is short enough)
    const qualifiers = /^[A-Z][\w-]*( [\w-]+)?(, [\w-]+)+,? or [\w-]+ [\w-]+$/.test(t) && t.length <= 60;
    // (nor a list of single words that qualify the noun after its "or": "Table, kitchen or other household articles
    // and parts thereof, of stainless steel" is household articles, not "Table")
    const ofNoun = /^((?:Others? [a-z]+|[A-Z][a-z]+)(?:, [a-z]+)+,? or (?:other )?[a-z]+(?: [a-z]+)*?)(?: and(?: parts thereof|…))?(?:,|$)/.exec(t);
    // (a short list of goods its "and" closes, "Tubes, pipes & hollow profiles" of "Tubes, pipes & hollow profiles, welded,
    // …": the list, never its first word alone, "Tubes"; manual run M1, F1. A longer list keeps its first item: "Dates")
    const andList = /^([A-Z][a-z]+(?:, [a-z]+){1,2},? (?:and|&) [a-z]+(?: [a-z]+)?)(?=,|$)/.exec(t);
    if (t.length > 48 && !qualifiers && ofNoun) t = ofNoun[1];
    else if (t.length > 48 && !qualifiers && andList && andList[1].length <= 40) t = andList[1].replace(/ & /g, " and ");
    else if (t.length > 48 && !qualifiers) { const first = t.split(/,\s/)[0]; if ((first.match(/[A-Za-z]/g) ?? []).length >= 3 && !/^parts?$/i.test(first.trim()) && !(heading && LONE_QUALIFIER.test(first.trim()))) t = first.replace(QUALIFIER_TAIL, ""); }
    t = t.replace(/[.:,;]\s*$/, "").trim() || x.trim();
    if (whole) return t;
    const cut = t.length > 48 && !qualifiers ? t.slice(0, 48).replace(/[\s,]+\S*$/, "") : t;
    // never a bracket left open ("Fruits waste (shells", where a comma or the cut fell inside it)
    const open = (cut.match(/\(/g) ?? []).length > (cut.match(/\)/g) ?? []).length ? cut.slice(0, cut.lastIndexOf("(")).replace(/[\s,]+$/, "") : cut;
    return `${open || cut}${t.length > 48 && !qualifiers ? "…" : ""}`;
  };
  // a line the tariff writes in title case ("Blood Pressure Monitors") reads as a name in a sentence: "Blood pressure
  // monitors"; acronyms and single words stay as written
  const sentence = (x: string) => {
    const w = x.split(" ");
    return w.length > 1 && w.filter((v) => /^[A-Za-z]{3,}/.test(v)).every((v) => /^[A-Z][a-z]/.test(v))
      ? w.map((v, i) => (i && /^[A-Z][a-z]+$/.test(v.replace(/[^A-Za-z]/g, "")) ? v.toLowerCase() : v)).join(" ") : x;
  };
  // ("Parts" alone, its heading's parts; a heading of parts by its own words, "Parts
  // suitable for use solely…", never "Parts of parts suitable…")
  // ("Parts and accessories" alone too: "Parts and accessories of drawing, marking-out or mathematical…")
  const partsOf = (l: TnvedLine, words = "Parts") => { const h = sentence(short(l.heading.en, 0, true)); return /^parts?\b/i.test(h) ? h : `${words} of ${lowerFirst(h)}`; };
  // a line's English name: lineName's, without what is only about the lines beside it ("Other", "other than …")
  const named = (l: TnvedLine): string => {
    const n = lineName(l, false, whole);
    const said = sentence(short(n.en));
    // "Other" and "other than …" are about the lines beside it, not the goods: "Other dried dates other than pressed or
    // fresh" is "Dried dates"; a state it may or may not be in goes too ("Ginger weither crushed or ground", the EAEU
    // copy's spelling), and so does the "of" of "Other of swivel seats with variable height adjustment", where a name
    // of its own follows
    // (nor the "of" left hanging where "other than" went: "Fertilised birds eggs", never "Fertilised birds eggs of")
    const own = said.replace(/\s+(of|for|in|with|from|by)\s+(other than|whether|weither)\b.*$/i, "").replace(/\s+(other than|whether|weither)\b.*$/i, "").replace(/^others?,?\s+(?:of\s+(?=(?:\S+\s+){2}\S))?([a-z])/i, (_, c: string) => c.toUpperCase());
    // a line that is only "Other" names nothing: its heading names the goods; one that is only "Parts", the heading's parts
    const parts = /^parts?\.?$/i.test(own);
    // (nor does a word that only qualifies the goods: "Photovoltaic" of "Photovoltaic, designed for use solely with LED
    // light sources" names no goods, its heading does; the facts plan's exceptions in the walks, D809)
    const en = /^(others?|solid|liquid|in aqueous solution.*)\.?$/i.test(own) || LONE_QUALIFIER.test(own) ? sentence(short(l.heading.en, 0, true)) : parts ? partsOf(l) : own;
    return en;
  };
  const name = (l: TnvedLine): Bi => {
    let en = madeWhole(named(l));
    // words that point back, "Their parts and accessories", say of what: "Parts and accessories of parachutes"; "Parts
    // of steering wheels" for "Their parts" under steering wheels, never "Steering wheels" (run K, 10 November)
    const back = /^(their|its)\s+(\S.*)$/i.exec(noStop(l.desc.en.trim()));
    if (back && !/\bparts?\b/i.test(en)) en = `${back[2][0].toUpperCase()}${back[2].slice(1)} of ${lowerFirst(en.replace(/…$/, ""))}`;
    const pa = /^(parts?)( and accessories)?$/i.exec(en);
    return { en: pa ? partsOf(l, en) : (en.match(/[A-Za-z]/g) ?? []).length >= 3 ? en : sentence(short(l.heading.en, 0, true)), ru: pa ? partsOf(l, en) : (en.match(/[A-Za-z]/g) ?? []).length >= 3 ? en : sentence(short(ruOf(l.heading), 0, true)) };
  };

  // one name for lines one of whose names takes in the other's ("Cinnamon" in "Cinnamon and cinnamon-tree flowers")
  const all = [...new Map(kw.map((l) => { const m = name(l); return [m.en, m] as const; })).values()];
  const names = all.filter((n, i) => !all.some((m, j) => j !== i && m.en.length > n.en.length && m.en.toLowerCase().includes(n.en.toLowerCase())));
  if (names.length === 1) return names[0];
  // (two names that open alike and are cut short read as the same name twice: the second is then counted, as three or
  // more are)
  const opens = (x: string) => x.split(/\s+/).slice(0, 2).join(" ");
  const alike = (x: string, y: string) => x === y || ((x.endsWith("…") || y.endsWith("…")) && opens(x) === opens(y));
  // (two names closing on what both are made of say it once, after both: "Tanks and sinks of stainless steel", never
  // "of stainless steel" twice; run F, 10 November)
  const both = (x: string, y: string, at: RegExp, and: string) => {
    const m = at.exec(x), n = at.exec(y);
    return m && n && m[2] === n[2] && m[1] && n[1] ? `${m[1]}${and}${n[1]} ${m[2]}` : undefined;
  };
  // (a first name that is a plain pair, "Spades and shovels", joins the second as one list: "Spades, shovels, mattocks,
  // picks, hoes and rakes", never "Spades and shovels and mattocks, picks, hoes and rakes"; run G, 10 November)
  const pair = /^([^,]+?) and ([A-Za-z-]+)$/.exec(names[0].en);
  const listed = (y: string) => (pair ? `${pair[1]}, ${pair[2]}${/,| and /.test(y) ? ", " : " and "}${y}` : undefined);
  // (a name with an "and" of its own, "Flags and paving, hearth or wall tiles", is set apart from the other with a semicolon,
  // never run on with another "and": "Ceramic sinks; flags and paving, hearth or wall tiles"; manual run M8
  // F81. A list of words before one noun, "Table, kitchen or other household articles", is one name: it takes "and")
  const own = (x: string) => / and /.test(x);
  if (names.length === 2) return {
    en: alike(names[0].en, names[1].en) ? `${names[0].en} and 1 more` : both(names[0].en, lowerFirst(names[1].en), /^(.*?)\s(of\s[^,]+)$/, " and ") ?? listed(lowerFirst(names[1].en))
      ?? (own(names[0].en) || own(names[1].en) ? `${names[0].en}; ${lowerFirst(names[1].en)}` : `${names[0].en} and ${lowerFirst(names[1].en)}`),
  };
  return { en: `${names[0].en} and ${names.length - 1} more`, ru: `${ruOf(names[0])} и еще ${names.length - 1}` };
}

/**
 * A name as the tariff's text gives it, made whole: without the level dashes some lines open on ("- -"), a closing
 * bracket with nothing open, or a bracket left open where the text or a cut runs out ("руды (( оксида"): cut
 * before it, or the bracket dropped where nothing comes before it.
 */
function madeWhole(x: string): string {
  let out = "", depth = 0, open = -1;
  for (const c of x.replace(/^[\-–\s]+/, "").trim()) {
    if (c === ")") { if (!depth) continue; depth--; if (!depth) open = -1; }
    if (c === "(") { if (!depth) open = out.length; depth++; }
    out += c;
  }
  if (!depth) return out.trim();
  const before = out.slice(0, open).replace(/[\s,:;-]+$/, "").trim();
  return before ? `${before}${out.endsWith("…") ? "…" : ""}` : out.replace(/[()]/g, "").trim();
}

/** Minpromtorg's conformity listing for a line, in words. */
export function conformityOf(l: TnvedLine): Bi | undefined {
  if (l.decree === undefined) return undefined;
  const d = /^[\d/ ,or]+$/.test(l.decree) && l.decree ? l.decree.replace(" or ", ", ") : "";
  // the decrees as the tariff lists them
  return d ? { en: `the technical regulations conformity, decree ${d.replace(/\s*,\s*/g, ", ")}`, ru: `Оценка соответствия, решение ${d.replace(/\s*,\s*/g, ", ")}` } : { en: "the technical regulations conformity", ru: "Оценка соответствия" };
}

/** An agency named in a sentence: "the Ministry of Health", "Russia Petroleum Corporation", "another government agency". */
export function agencyRef(id: number): Bi {
  const n = agencyName(id);
  const en = /^another\b/i.test(n.en) ? "another government agency" : `the ${n.en}`;
  return { en, ...(n.ru ? { ru: n.ru } : {}) };
}

/** The short name an agency goes by on a file: its body's short name (Россельхознадзор, Роспотребнадзор). */
function agencyShort(id: number): Bi {
  const body = BODY_BY_CODE[id];
  if (body && BODY[body]?.short) return bodyShort(body);
  const n = agencyName(id);
  return { en: n.en, ru: ruOf(n) };
}

/**
 * The approvals a file's goods need, by the agencies the ТН ВЭД names for their lines, each once; undefined while
 * the tariff isn't loaded or a code isn't in it.
 */
export function approvalsOf(codes: string[]): Bi[] | undefined {
  const kw = tariffLines(codes.map((hs) => ({ hs })));
  if (!kw) return undefined;
  // each authority once: its departments the lines name follow it in one mention ("Rosselkhoznadzor, veterinary
  // control and plant quarantine control"), never the authority twice
  const groups = new Map<string, { head: Bi; parts: Bi[] }>();
  for (const id of [...new Set(kw.flatMap((l) => l.agencies))]) {
    const body = BODY_BY_CODE[id];
    const auth = body && body !== "other" ? authorityOf(body) : undefined;
    if (body && auth && auth !== body && BODY[auth as BodyId]) {
      const g = groups.get(auth) ?? { head: bodyName(auth as BodyId), parts: [] };
      g.head = bodyName(auth as BodyId);
      const full = bodyName(body);
      const part = { en: listIn(full.en.split(", ").slice(1), "en", { and: false }), ru: listIn(ruOf(full).split(", ").slice(1), "ru", { and: false }) };
      if (!g.parts.some((x) => x.en === part.en)) g.parts.push(part);
      groups.set(auth, g);
    } else {
      const n = agencyShort(id), key = auth ?? n.en;
      if (!groups.has(key)) groups.set(key, { head: n, parts: [] });
    }
  }
  return [...groups.values()].map(({ head, parts }) => parts.length
    ? { en: `${head.en}, ${listIn(parts.map((x) => x.en), "en")}`, ru: `${ruOf(head)}, ${listIn(parts.map((x) => ruOf(x)), "ru")}` }
    : head);
}

/** The agencies a line names, each once: a department stands for its authority, so the authority isn't named beside it. */
export function agencyNames(ids: number[]): Bi[] {
  const body = (n: number) => BODY_BY_CODE[n];
  const within = new Set(ids.map((n) => { const x = body(n); return x ? BODY[x]?.parent : undefined; }).filter(Boolean));
  const names = ids.filter((n) => { const x = body(n); return !x || !within.has(x); }).map(agencyName);
  return names.filter((x, i) => names.findIndex((y) => y.en === x.en) === i);
}

/** An agency by the FCS's number, in both languages. */
export function agencyName(id: number): Bi {
  // named in full, initials in brackets (the corpus's registry of bodies)
  const body = BODY_BY_CODE[id];
  const a = (full?.d ?? CORE).agencies[String(id)];
  if (body && body !== "other") return { en: bodyName(body).en, ru: ruOf(bodyName(body)) };
  return a ? { en: a[0] || a[1] } : { en: `Agency ${id}`, ru: `Орган ${id}` };
}

/** Who bars a line: the instruments behind a prohibition the law sets and the FCS's copy lacks (Ministerial Decree
 * 26/1995 on asbestos), else the agencies the FCS's own mark names. Empty for a line nothing bars. */
export const barredBy = (l: Pick<TnvedLine, "prohibited" | "law">): Bi[] =>
  !l.prohibited.length ? [] : l.law?.length ? l.law.map((id) => INSTRUMENT[id]?.short ?? { en: id }) : agencyNames(l.prohibited);

/**
 * Roubles per unit of each invoice currency, for estimates: the Bank of Russia's latest official table once the server
 * has it (`setRates`). The demo, which has no feed, converts at these round figures; the product never does: without the
 * bank's table it has no rate, and nothing is converted.
 */
/** The source the server's rate feed names (server/src/reference/fx.ts). */
export const FX_CBR = "Bank of Russia";
const DEMO_RATES: Record<string, number> = { USD: 80, EUR: 92, GBP: 105, CNY: 11, AED: 21.8, SAR: 21.3, INR: 0.95, TRY: 2 };
// units of the home currency per unit of each other (HOME.currency): itself at 1
let RATES: Record<string, number> = { [HOME.currency.code]: 1 };
let fxAsOf: { date: string; source: string } | undefined;
export function setRates(rub: Record<string, number>, asOf?: { date: string; source: string }) {
  // as the Bank of Russia publishes it (its Value over its Nominal), never rounded: the sheet shows the rate it converts with
  RATES = { ...RATES, ...Object.fromEntries(Object.entries(rub).filter(([c, r]) => /^[A-Z]{3}$/.test(c) && Number.isFinite(r) && r > 0)), [HOME.currency.code]: 1 };
  fxAsOf = asOf;
}
// the Bank of Russia's tables of past days the state carried, by day (RF-05): a registered declaration converts at its own day's
const DAYS = new Map<string, Record<string, number>>();
/** Keep the tables of days (roubles per unit of each currency): they add to those held, a day's table never changes. */
export function setRatesByDay(days: Record<string, Record<string, number>>) { for (const [d, t] of Object.entries(days)) DAYS.set(d, t); }
export const ratesByDay = () => Object.fromEntries(DAYS);
/** The longest the bank's table stands, in days: from 31 December to the 12th of January, the New Year's holidays. A table
 * older than that is not the one in force on a day (a gap in the tables held, never filled from another day's). */
export const TABLE_STANDS = 14;
/** The day of the table in force on a day: the bank publishes a table under the day it takes effect from, so Saturday's is in
 * force on the Sunday and the Monday, and the last working day's through the holidays (ТК ЕАЭС ст. 38 п. 8); none where no
 * table held stands for the day. */
export const rateDayOf = (day?: string) => {
  const d = day ? [...DAYS.keys()].filter((x) => x <= day).sort().pop() : undefined;
  return d && (Date.parse(day!) - Date.parse(d)) / 86_400_000 <= TABLE_STANDS ? d : undefined;
};
/** Whether a table is held that is in force on a day. */
export const hasRatesOn = (day?: string) => !!rateDayOf(day);
/** Run `fn` at the rates in force on `day` where a table is held for it, else at the rates in use: never a guess. */
export function atRatesOf<T>(day: string | undefined, fn: () => T): T {
  const on = rateDayOf(day), t = on ? DAYS.get(on) : undefined;
  if (!t) return fn();
  const was = { RATES, fxAsOf };
  RATES = { ...t, [HOME.currency.code]: 1 }; fxAsOf = { date: on!, source: FX_CBR };
  try { return fn(); } finally { RATES = was.RATES; fxAsOf = was.fxAsOf; }
}
const table = () => (fxAsOf || !fabricating() ? RATES : { ...DEMO_RATES, ...RATES });
/** The day and source of the rates in use; none while there is no table (the demo's round figures aside). */
export const ratesAsOf = () => fxAsOf;
/**
 * The day of the rates in use when it is older than the table in force on `day`: the Bank of Russia sets its rates on
 * each working day for the next calendar day, so the table in force is the one dated the day after the last working day
 * before it. The file says it in one line (owner c35); none when the table in force is held, or there is no table.
 */
export function ratesBehind(day = homeDay(new Date(clock()).toISOString())): string | undefined {
  if (!fxAsOf) return undefined;
  let d = day;
  do d = new Date(Date.parse(`${d}T12:00:00Z`) - 86_400_000).toISOString().slice(0, 10); while (closedOn(d));
  const due = new Date(Date.parse(`${d}T12:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
  return fxAsOf.date.slice(0, 10) < due ? fxAsOf.date.slice(0, 10) : undefined;
}
/** Whether there is a rate for a currency: nothing is estimated or compared at a guessed one. */
export const hasRate = (currency?: string) => !!currency && table()[currency.trim().toUpperCase()] !== undefined;
/** An amount in roubles; NaN in a currency without a rate. */
export const toRub = (amount: number, currency: string) => amount * (table()[currency?.trim().toUpperCase()] ?? NaN);
// (the currencies Russia's imports are settled in, the most used first: the rouble, then the yuan and the currencies of
// the other partner countries; the dollar and the euro last of the usual ones)
const USUAL = [HOME.currency.code, "CNY", "INR", "TRY", "AED", "KZT", "BYN", "EUR", "USD", "GBP", "JPY"];
/** The currencies a file or an invoice can be in: the usual ones first, then any other the rate table has. An invoice
 * is in its own currency whether or not a rate is loaded yet; only the estimates wait for one. */
export const currencies = () => { const all = Object.keys(table()); return [...new Set([...USUAL, ...all.filter((c) => !USUAL.includes(c)).sort()])]; };

/**
 * A specific duty as the ЕТТ writes it in a line's note: "0,06 евро за 1 кг" (the line's whole duty, where the tariff
 * gives no rate), "но не менее 1 евро за 1 кг" (the rate, but at least this much), "плюс 0,02 евро за 1 кг" (on top of
 * the rate), "либо 12,5, но не менее 0,6 евро за 1 см объема двигателя, в зависимости от того, какая … ниже" (the lower
 * of the rate and a second rate held to this minimum). In euros or US dollars, per a unit of the goods.
 */
export type SpecificUnit = "kg" | "pairs" | "litre" | "m²" | "metre" | "unit" | "cm3";
export type Specific = { how: "only" | "min" | "plus" | "lower"; amount: number; currency: "EUR" | "USD"; per: number; unit: SpecificUnit; second?: number };
const SPECIFIC = /(\d+(?:[.,]\d+)?)\s*(евро|доллар\S*\s+США)\s+за\s+(\d+(?:[.,]\d+)?)?\s*(кг|пар\S*|л|м²|м|шт|см³?|см3)(?=[\s,.]|$)/;
const number = (x: string) => Number(x.replace(",", "."));
export function specificOf(rate: number | null, note: string): Specific | undefined {
  const m = SPECIFIC.exec(note);
  if (!m) return undefined;
  const how = rate === null ? "only" : /^плюс/.test(note) ? "plus" : /^либо/.test(note) ? "lower" : /не менее/.test(note) ? "min" : undefined;
  if (!how) return undefined;
  const unit: SpecificUnit = m[4] === "кг" ? "kg" : m[4] === "л" ? "litre" : m[4] === "м²" ? "m²" : m[4] === "м" ? "metre" : m[4] === "шт" ? "unit" : m[4].startsWith("пар") ? "pairs" : "cm3";
  const second = how === "lower" ? /^либо\s+(\d+(?:[.,]\d+)?)/.exec(note)?.[1] : undefined;
  return { how, amount: number(m[1]), currency: m[2] === "евро" ? "EUR" : "USD", per: m[3] ? number(m[3]) : 1, unit, ...(second ? { second: number(second) } : {}) };
}
/**
 * A line's quantity in a specific duty's unit: its net weight for a duty per kilogram (or its quantity, where the invoice
 * counts it in kilos or tonnes), its litres for a duty per litre (litresOf: litres counted, or bottles of a stated volume),
 * its quantity where the invoice counts it in the duty's unit. None for a duty per cubic
 * centimetre of an engine's volume (the file doesn't record it) or where the invoice counts the goods another way.
 */
export function specificQty(l: Pick<Line, "qty" | "unit" | "netKg"> & { desc?: Line["desc"] }, unit: SpecificUnit): number | undefined {
  if (unit === "kg") return l.netKg || (kgPer(l.unit) && l.qty ? l.qty * kgPer(l.unit)! : undefined);
  if (unit === "cm3") return undefined;
  // (litres as the excise counts them: the bottles times the volume each holds; LM-04, ПП № 2240's "не менее … за 1 л")
  if (unit === "litre") return litresOf(l);
  return COUNTS[unit]?.test(unitKey(l.unit)) && l.qty ? l.qty : undefined;
}
/** Why a line's specific duty can't be estimated: no engine volume, no quantity in its unit, no Bank of Russia rate for its currency. */
export type SpecificOpen = "engine" | "qty" | "rate";

/**
 * One goods line against the ТН ВЭД: the line, its rate here, the agencies it needs, and Sila's estimate of the duty
 * (ЕТТ ЕАЭС; ТК ЕАЭС ст. 51, 52 on the customs value): the ad valorem rate on the line's customs value, its specific duty
 * on its quantity at the Bank of Russia's rate, or both as the ЕТТ combines them (specificOf). A line the estimate can't
 * cover (a code the tariff doesn't hold, a specific duty without its quantity) is left out of it and says why: never a
 * stand-in rate. `uplift`: what the freight and insurance the price leaves out add to the value (value.ts); `share`, the
 * part of the value the duty falls on (goods returned after processing abroad: the value the processing added).
 * `exempt`: an exemption from duty the file claims on the line's code (exemptions.ts).
 */
export function dutyLine(l: Line, s: Pick<Shipment, "currency">, exempt = false, who?: Who, uplift = 1, share = 1, customsRub?: number, claimed = true) {
  const t = lineOf(l.hs);
  // (its customs value where the declaration shares the carriage by weight, value.ts itemValues; else its price uplifted)
  const valueRub = (customsRub ?? toRub(l.value, l.currency ?? s.currency) * uplift) * share;
  // the duty at a rate as the ЕТТ writes one: its percent on the value, its specific duty on the quantity at the Bank of
  // Russia's rate, or both as it combines them
  const at = (rate: number | null, note: string) => {
    const spec = specificOf(rate, note), advalorem = ((rate ?? 0) / 100) * valueRub;
    let duty: number | undefined = advalorem, open: SpecificOpen | undefined, minimumOpen: SpecificOpen | undefined, qty: number | undefined;
    if (spec) {
      qty = specificQty(l, spec.unit);
      const specRub = qty !== undefined && hasRate(spec.currency) ? (toRub(spec.amount, spec.currency) * qty * share) / spec.per : undefined;
      const why: SpecificOpen = spec.unit === "cm3" ? "engine" : qty === undefined ? "qty" : "rate";
      if (spec.how === "only") { duty = specRub; open = specRub === undefined ? why : undefined; }
      else if (spec.how === "plus") { duty = specRub === undefined ? undefined : advalorem + specRub; open = specRub === undefined ? why : undefined; }
      // (the rate holds where the minimum can't be worked out: what is estimated is the least the line owes)
      else if (spec.how === "min") { duty = specRub === undefined ? advalorem : Math.max(advalorem, specRub); minimumOpen = specRub === undefined ? why : undefined; }
      else { const second = specRub === undefined ? undefined : Math.max(((spec.second ?? 0) / 100) * valueRub, specRub); duty = second === undefined ? undefined : Math.min(advalorem, second); open = second === undefined ? why : undefined; }
    }
    return { rate, note, spec, duty, open, minimumOpen, qty };
  };
  const day = who?.day ?? homeDay(clock());
  // Russia's own rate on goods of an origin the decree's row names (ПП РФ № 2240, regulation/national.ts): in place of
  // the ЕТТ's, so of an agreement's and the preferences' too, which are taken off the ЕТТ's. On goods of another origin,
  // or none known, the ЕТТ's, on its certificate of origin (catalog O-COO-2240); the decree's rate without it, which the
  // line says (`national`)
  const nat = t ? nationalRate(t.code, l.origin, day) : undefined;
  // (the ЕТТ's rate on the day, never the one of the day the tariff was read: ettRateOn, QA RF-02)
  const onDay = t ? ettRateOn(t.code, day) ?? t : undefined;
  const ett = t ? (nat?.covered ? at(nat.row.rate, nat.row.note) : at(onDay!.rate, onDay!.note)) : undefined;
  // a free trade agreement with the country the goods are of, on the day (the decision on its rates, ftaOn): its rate
  // on the line, a discount off the ЕТТ's taking as much off its specific part; the ЕТТ's where that comes to less duty
  // (each decision's point 2)
  const deal = t && ett && !exempt && !nat?.covered && claimed ? ftaOn(t, l.origin, day) : undefined;
  let own = ett, fta: { country: string; law: string; agreement: string; certificate: string; condition?: string } | undefined;
  if (deal && ett) {
    const { rate: r, condition } = ftaRate(deal.agreement, t!.code, Number(day.slice(0, 4)));
    const off = typeof r === "object" && !Array.isArray(r) ? 1 - r.discount / 100 : undefined;
    const x = r === "ETT" ? undefined : typeof r === "object" && !Array.isArray(r)
      ? { ...ett, rate: ett.rate === null ? null : Math.round(ett.rate * off! * 100) / 100, note: scaledNote(ett.note, off!), duty: ett.duty === undefined ? undefined : ett.duty * off! }
      : at(...ftaParts(r));
    if (x && !(x.duty !== undefined && ett.duty !== undefined && ett.duty <= x.duty)) {
      own = x;
      fta = { country: deal.country, law: deal.agreement.law, agreement: deal.agreement.agreement, certificate: deal.agreement.certificate, ...(condition ? { condition } : {}) };
    }
  }
  // the EAEU's tariff preference (Договор о ЕАЭС ст. 36), on its document of origin: goods of a developing country that
  // the Commission's list covers pay 75% of the ЕТТ's rates, of a least developed one none. A line the list names only
  // in part ("из") is estimated at the full rates: whether the goods are the ones it names is customs' to say
  const group = originGroup(l.origin);
  const pref = claimed && !fta && !nat?.covered && group !== "other" && t?.pref?.[group] === "whole" && !freeInEtt(t.code, day) ? group : undefined;
  // (none by their origin: a least developed country's goods under the preference, or an agreement's rate of nothing)
  const free = pref === "least" || (!!fta && own?.duty === 0 && !own.spec);
  const part = pref === "least" || exempt ? 0 : pref === "developing" ? 0.75 : 1;
  // an anti-dumping duty in force on the line's code and origin, on the same value, on top of the tariff's
  // (regulation/antidumping.ts): a tariff preference doesn't lift it, and whether an exemption covers it too is
  // customs' to decide, so it stays in the estimate
  const ad = who ? antiDumping(l.hs, l.origin, who.names, who.day) : undefined;
  const rate = own?.rate === null || own?.rate === undefined ? 0 : Math.round(own.rate * part * 100) / 100;
  return {
    tariff: t, pref, fta, free, rate, note: own?.note ?? "", exempt: exempt && !free,
    /** the last day of the ЕТТ's rate on the day, where a note sets it until then */
    ...(!nat?.covered && onDay?.until ? { until: onDay.until } : {}), specific: own?.spec, open: own?.open, minimumOpen: own?.minimumOpen, qty: own?.qty,
    agencies: agencyNames(t?.agencies ?? []), prohibited: t ? barredBy(t) : [], antiDumping: ad,
    /** Russia's own rate where the decree's list holds the line: applied (`covered`), or the one owed without a
     * certificate of origin */
    national: nat,
    /** the line's customs value in roubles, as the duty is worked out on it */
    valueRub: Math.round(valueRub * 100) / 100,
    /** the import duty estimated, payment kind 2010 (none where the line is left out: `open`, or no tariff line) */
    rub: Math.round((own?.duty ?? 0) * part * 1000) / 1000,
    /** the anti-dumping duty on the same value, payment kind 2050: its own amount, never in the import duty or the VAT's base (L2-01) */
    adRub: Math.round(((ad?.rate ?? 0) / 100) * valueRub * 1000) / 1000,
    estimated: own?.duty !== undefined,
  };
}
/** A specific duty as the ЕТТ writes it, a share of it: "0,3 евро за 1 кг" at 0.75, "0,225 евро за 1 кг". */
const scaledNote = (note: string, f: number) => note.replace(SPECIFIC, (m, amount: string) => m.replace(amount, `${Math.round(number(amount) * f * 10000) / 10000}`.replace(".", ",")));
/** Who made or sold the goods (the certificate of origin's producer, then the exporter) and the day, for the anti-dumping duties. */
export type Who = { names: string[]; day: string };

/**
 * The duty on all the lines, as an estimate on the invoice value, in the invoice's currency (`s.currency`: pass the
 * invoice's own when the lines are its). Without a rate for the currency there is no estimate (`rated` false).
 * `uplift`: what the freight and insurance the price leaves out add to it (value.ts), spread over the lines by value.
 * `exempt`: the codes the VAT exemption for process equipment for the shipment covers.
 * `who`: who made or sold the goods, and the day, for an anti-dumping duty in force (without it, none is added); each
 * line's own where the file's suppliers differ (filing.ts makers).
 */
/** A line's duty rate as the declaration sheet shows it: the ЕТТ's percentage, its specific duty as the ЕТТ writes it, or
 * both as it combines them; "?" where the estimate leaves the line out; the decree it comes from where it is Russia's own
 * (ПП РФ № 2240). */
export const dutyRateText = (x: ReturnType<typeof dutyLine>, lang: Lang) =>
  `${x.specific?.how === "only" ? x.note : `${fmtPct(x.rate, lang)}${x.specific ? `, ${x.note}` : ""}`}${!x.tariff || !x.estimated ? "?" : ""}${x.national?.covered ? ` (${(lang === "ru" ? ruOf : (y: Bi) => y.en)(INSTRUMENT["ru-pp-2240-2022"].short)})` : ""}`;
/** The line's estimate is short of the duty it may owe: no tariff line, no specific duty worked out, or a minimum not checked. */
export const dutyUnsure = (x: ReturnType<typeof dutyLine>) => !x.free && (!x.tariff || !x.estimated || !!x.minimumOpen);

/** `uplift`: what each line's price is multiplied by; or each line's customs value in roubles (value.ts itemValues). */
export function dutyEstimate(lines: Line[], s: Pick<Shipment, "currency">, uplift: number | readonly number[] = 1, exempt: string[] = [], who?: Who | ((l: Line, at: number) => Who), share = 1, claimed: (i: number) => boolean = () => true) {
  const each = lines.map((l, i) => dutyLine(l, s, exempt.some((c) => !!l.hs && l.hs.startsWith(c)), typeof who === "function" ? who(l, i) : who, typeof uplift === "number" ? uplift : 1, share, typeof uplift === "number" ? undefined : uplift[i], claimed(i)));
  const adRub = Math.round(each.reduce((a, x) => a + x.adRub, 0) * 1000) / 1000;
  return { rub: Math.round(each.reduce((a, x) => a + x.rub, 0) * 1000) / 1000, adRub, unknown: each.filter((x) => !x.tariff).length, open: each.filter((x) => x.tariff && !x.estimated).length, each,
    rated: lines.every((l) => hasRate(l.currency ?? s.currency)) && hasRate(s.currency) };
}

/**
 * the customs system's duty against Sila's estimate: far apart usually means a wrong code, a missed exemption or a value
 * that doesn't match the invoice. Returns the difference as a share of the estimate when it is worth a look.
 */
export function dutyGap(actual: number, estimate: number) {
  if (estimate <= 0 && actual <= 0) return undefined;
  const gap = estimate > 0 ? (actual - estimate) / estimate : 1;
  return Math.abs(gap) >= 0.25 ? gap : undefined;
}
