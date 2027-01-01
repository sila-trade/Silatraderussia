import type { Mode } from "./types";
import { COUNTRY, POSTS, UNION_MEMBERS } from "./catalog";
import { HOME } from "./home";
import { carriesToArrival, incotermOf, insuredToArrival } from "./incoterms";

// Where goods leave from: UN/LOCODE, the UN's code list of trade locations (web/public/data/locode, refreshed by
// `npm run ref:locations`), one file per country, loaded when that country is picked. A place is its five-character
// UN/LOCODE (country and location), its name as UNECE writes it, what it serves (seaport, road terminal, airport, and
// whether it is a border crossing), and the region it is in (the country's province, state or governorate).

export type Place = { code: string; name: string; fn: string; aliases?: string[]; region?: string };
type Row = [string, string, string, string[]?, string?];
/** A country's file: its regions by code and its places (a plain list of places before regions were kept). */
export type CountryFile = Row[] | { regions: Record<string, string>; places: Row[] };
/** A name as a document prints it: UNECE's abbreviations written out ("Nansha Pt" is Nansha Port, "Incheon Intl Apt/Seoul"
 * Incheon International Airport, Seoul), none added to a name that already says it ("Port de Fort-de-France Pt."), and
 * the town UNECE puts after a slash after a comma, as documents write it ("Charles-de-Gaulle Apt/Paris" is
 * Charles-de-Gaulle Airport, Paris: manual run 5, M74). */
export function spelt(name: string): string {
  const words: [RegExp, string][] = [[/\bPt\b\.?/g, "Port"], [/\bApt\b\.?/g, "Airport"], [/\bIntl\b\.?/g, "International"]];
  let n = name;
  for (const [re, full] of words) n = new RegExp(`\\b${full}\\b`).test(n.replace(re, "")) ? n.replace(re, "") : n.replace(re, full);
  return n.replace(/\s*\/\s*/g, ", ").replace(/\s{2,}/g, " ").trim();
}
/**
 * The home country's customs posts that UN/LOCODE doesn't list (the road crossings: Pogranichny, Kani-Kurgan, Verkhny
 * Lars), as places without a code: a delivery term names them as often as a town ("DAP Pogranichny road crossing"). One
 * UNECE lists under another name it goes by isn't added again. Manual run 8, M118: a crossing's name found only a town.
 * (The posts' country is the one their coded places are in: RULED, RUSVO.)
 */
const postsIn = () => Object.values(POSTS).find((p) => p.locode)?.locode?.slice(0, 2);
const bareOf = (n: string) => n.replace(/\s+(border|port|road crossing)$/i, "");
function postsMissing(country: string, list: Place[]): Place[] {
  if (country !== postsIn()) return [];
  const word = (n: string) => bareName(bareOf(n));
  const listed = new Set(list.flatMap((p) => [p.name, ...(p.aliases ?? [])].map(word)));
  return Object.values(POSTS).filter((p) => !p.locode && !listed.has(word(p.name.en)))
    .map((p) => ({ code: "", name: p.name.en, fn: `${FN[p.mode]}b`, aliases: [bareOf(p.name.en)] }));
}
/** The places in a country's file, each with its region's name (and, in Russia, its customs posts UNECE lacks). */
export function placesIn(country: string, file: CountryFile): Place[] {
  const listed = unecePlaces(country, file);
  return [...listed, ...postsMissing(country.toUpperCase(), listed)];
}
function unecePlaces(country: string, file: CountryFile): Place[] {
  const c = country.toUpperCase(), rows = Array.isArray(file) ? file : file.places, regions = Array.isArray(file) ? {} : file.regions;
  // a former name UNECE keeps in brackets ("Chennai (ex Madras)") is an alias: documents print the name alone
  return rows.map(([code, raw, fn, aliases, region]) => {
    const ex = /\s*\(ex ([^)]+)\)$/.exec(raw), cut = ex ? raw.slice(0, ex.index) : raw, name = spelt(cut);
    const also = [...(aliases ?? []), ...(ex ? [ex[1]] : []), ...(name !== cut ? [cut] : [])];
    return { code: `${c}${code}`, name, fn, ...(also.length ? { aliases: also } : {}), ...(region && regions[region] ? { region: regions[region] } : {}) };
  });
}

const lists = new Map<string, Place[]>();
const loading = new Map<string, Promise<Place[]>>();
const subs = new Set<() => void>();
let version = 0;

/** The places of a country, loading once (browser only). */
export function loadPlaces(country: string): Promise<Place[]> {
  const c = country.toUpperCase();
  if (lists.has(c)) return Promise.resolve(lists.get(c)!);
  if (!loading.has(c)) loading.set(c, fetch(`/data/locode/${c}.json`).then((r) => (r.ok ? (r.json() as Promise<CountryFile>) : ([] as Row[]))).catch(() => [] as Row[]).then((file: CountryFile) => {
    const list = placesIn(c, file);
    lists.set(c, list); version++; subs.forEach((f) => f());
    return list;
  }));
  return loading.get(c)!;
}
export const placesOf = (country: string) => lists.get(country.toUpperCase());
export const subscribePlaces = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
export const placesVersion = () => version;

/** The letter for what a place serves, by the mode of transport. */
export const FN: Record<Mode, string> = { sea: "s", air: "a", land: "r", rail: "t" };

/**
 * A country's places for a mode, to pick from without knowing a name (the owner, 6 November: the whole list, grouped):
 * by road, its border crossings first; then by region, in order, the places with none last. `region` is undefined for
 * the border crossings' group and "" for the places with no region.
 */
export function placeGroups(list: Place[], mode: Mode): { region?: string; border?: true; places: Place[] }[] {
  const mine = list.filter((p) => p.fn.includes(FN[mode])).sort((a, b) => a.name.localeCompare(b.name));
  const border = mode === "land" ? mine.filter((p) => p.fn.includes("b")) : [];
  const rest = mine.filter((p) => !border.includes(p));
  const regions = [...new Set(rest.map((p) => p.region ?? ""))].sort((a, b) => (!a ? 1 : !b ? -1 : a.localeCompare(b)));
  return [...(border.length ? [{ border: true as const, places: border }] : []), ...regions.map((region) => ({ region, places: rest.filter((p) => (p.region ?? "") === region) }))];
}

/** What a place's name says without the words any port or airport's says: "Big Port of Saint Petersburg" is Saint Petersburg, "Nansha Pt" Nansha,
 * "Sheremetyevo Airport" Russia. How a document's name for a place meets the list's, in the picker and in Autofill
 * alike (manual runs M2 F31 and M3 F37: "Big Port of Saint Petersburg" found nothing, "Nansha, Guangzhou" matched the city). */
const GENERIC_PLACE = new Set(["port", "pt", "seaport", "harbour", "harbor", "airport", "apt", "international", "intl", "terminal", "the"]);
export const bareName = (x: string) => x.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/['’ʼ`]/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim()
  .split(" ").filter((w) => w && !GENERIC_PLACE.has(w)).join(" ");
/**
 * The one place a document's words name, as it prints them ("Frankfurt (FRA)", "Nansha, Guangzhou", "Big Port of Saint Petersburg"): by the
 * code in its brackets, else by the first part that names one place (a part naming several, the one serving the mode, or
 * the one named exactly so). Undefined where none is sure.
 */
export function placeNamed(list: Place[], said: string, mode?: Mode): Place | undefined {
  const coded = /\(([A-Za-z]{3})\)/.exec(said)?.[1]?.toUpperCase();
  const byCode = coded ? list.filter((p) => p.code.slice(2) === coded) : [];
  if (byCode.length === 1) return byCode[0];
  // (a transliteration's apostrophe is no letter: UN/LOCODE's "T'elavi" is the "Telavi" documents print; manual run 10)
  const fold = (x: string) => x.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/['’ʼ`]/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  for (const part of said.split(/[,()]/).map((x) => x.trim()).filter(Boolean)) {
    const t = bareName(part);
    if (!t) continue;
    let named = list.filter((p) => [p.name, ...(p.aliases ?? [])].some((n) => bareName(n) === t));
    if (named.length > 1 && mode) { const serving = named.filter((p) => p.fn.includes(FN[mode])); if (serving.length) named = serving; }
    if (named.length > 1) { const exact = named.filter((p) => [p.name, ...(p.aliases ?? [])].some((n) => fold(n) === fold(part))); if (exact.length) named = exact; }
    if (named.length === 1) return named[0];
  }
  return undefined;
}

/** A place by its words or code: those that serve the mode first, then the rest of the country's. */
export function searchPlaces(list: Place[], q: string, mode: Mode, limit = 8): Place[] {
  // a place as documents print it with its country or region after a comma, a slash or a dash ("Buraydah, Saudi Arabia",
  // "ISTANBUL / TURKIYE", "Mersin - Turkey"; the real shipments' run): by its name, the part before them
  const found = searchPlace(list, q, mode, limit), part = q.split(/\s*[,/|;]\s*|\s+[-–—]\s+/)[0];
  return found.length || part === q ? found : searchPlace(list, part, mode, limit);
}

function searchPlace(list: Place[], q: string, mode: Mode, limit: number): Place[] {
  const fold = (x: string) => x.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/['’ʼ`]/g, "");
  // a place as documents print it, its code in brackets ("Frankfurt (FRA)", "Russia (KWI)"): by its name or that code
  const coded = /\(([A-Za-z]{3})\)/.exec(q)?.[1]?.toLowerCase();
  const s = fold(q.replace(/\s*\([^)]*\)\s*/g, " ").trim());
  if (!s && !coded) return [];
  const code = (p: Place, c: string) => p.code.toLowerCase() === c || p.code.slice(2).toLowerCase() === c;
  // (by its name's own words too, "Big Port of Saint Petersburg" finding Saint Petersburg: bareName)
  const bare = bareName(s);
  const hit = (p: Place) => (!!coded && code(p, coded)) || (!!s && (code(p, s) || fold(p.name).includes(s) || (p.aliases ?? []).some((a) => fold(a).includes(s))))
    || (!!bare && bare !== s && [p.name, ...(p.aliases ?? [])].some((n) => bareName(n).includes(bare)));
  const found = list.filter(hit);
  // (a name or a spelling it goes by that is the very word typed comes first, then one that starts with it)
  const names = (p: Place) => [p.name, ...(p.aliases ?? [])].map(fold);
  const exact = (p: Place) => names(p).includes(s), starts = (p: Place) => names(p).some((n) => n.startsWith(s));
  return found.sort((a, b) => Number(b.fn.includes(FN[mode])) - Number(a.fn.includes(FN[mode])) || Number(exact(b)) - Number(exact(a))
    || Number(starts(b)) - Number(starts(a)) || a.name.length - b.name.length).slice(0, limit);
}

/**
 * The places UN/LOCODE lists under Ukraine that Russia's law holds its own subjects (Республика Крым, Севастополь, the
 * Donetsk and the Luhansk People's Republics, Запорожская and Херсонская области: the subjects' list of Приказ
 * Минсельхоза России № 862, the corpus' ru-msh-862-2022 A3-37): goods from there move within Russia, no import (RC-13).
 * By UNECE's region, and Lugansk, listed without one, by its code. Abkhazia and South Ossetia are states Russia
 * recognises, outside the Union: goods from there are imported.
 */
const HOME_REGIONS = ["Avtonomna Respublika Krym", "Donetska oblast", "Luhanska oblast", "Zaporizka oblast", "Khersonska oblast"], HOME_PLACES = ["UAVSG"];
export const inHomeLaw = (p?: Place | null) => !!p && (HOME_PLACES.includes(p.code) || HOME_REGIONS.includes(p.region ?? ""));

/** A UN/LOCODE as five letters and digits: two for the country, three for the place. */
export const isLocode = (x?: string) => !!x && /^[A-Z]{2}[A-Z2-9]{3}$/.test(x);

// The place a code names: in the browser from the country's list the picker loaded; the server reads the country's
// file itself (installServerEnv), so a file's place is always UN/LOCODE's, whatever a caller sends. The lookup says
// null for a code its list lacks, and undefined when it can't tell (a browser that hasn't loaded that country's list:
// the server, which always can, decides).
let lookup: (code: string) => Place | null | undefined = (code) => { const list = placesOf(code.slice(0, 2)); return list ? list.find((p) => p.code === code) ?? null : undefined; };
export const setPlaceLookup = (f: (code: string) => Place | null | undefined) => { lookup = f; };
export const placeOf = (code?: string) => (isLocode(code) ? lookup(code!) ?? undefined : undefined);
/** A code checked against UN/LOCODE: its place, null when the list lacks it, undefined when this side can't tell. */
export const placeCheck = (code: string): Place | null | undefined => (isLocode(code) ? lookup(code) : null);
/**
 * Codes carriers still print for a seaport that UN/LOCODE now gives the city's airport (Shanghai Hongqiao, Ningbo
 * Lishe), listing the port under another code. A document of the sea or the road means the port, as its carrier prints it.
 */
// (Qingdao, Xiamen, Dalian and Shenzhen alike, the owner, 8 November: carriers print CNTAO, CNXMN, CNDLC and CNSZX for
// their ports, which UN/LOCODE lists under CNQDG, CNXMG, CNDAG and CNSZP)
export const CARRIER_PORTS: Record<string, string> = { CNSHA: "Shanghai", CNNGB: "Ningbo", CNTAO: "Qingdao", CNXMN: "Xiamen", CNDLC: "Dalian", CNSZX: "Shenzhen" };
/** The place a code names on a document: by air, UN/LOCODE's; otherwise a code its carrier prints for a port is that port. */
export const placeOn = (code: string, air: boolean): Place | null | undefined =>
  !air && CARRIER_PORTS[code] ? { code, name: CARRIER_PORTS[code], fn: "s" } : placeCheck(code);

// Where a place a delivery term names lies: in the Union or outside it, for the carriage the price leaves to the buyer
// (incoterms.ts carriesToArrival).
/** A country as a document names it: its code, its name in either language. */
export const countryNamed = (x: string) => {
  const t = x.trim().toLowerCase();
  return Object.entries(COUNTRY).find(([k, v]) => k.toLowerCase() === t || v.en.toLowerCase() === t || (v.ru ?? "").toLowerCase() === t)?.[0];
};
let scan: ((q: string) => string[]) | undefined;
/** Install a search across every country's places (the server reads all the files); the browser holds only the lists loaded. */
export const setPlaceScan = (f: (q: string) => string[]) => { scan = f; seen.clear(); };
const seen = new Map<string, string[]>();
/** The countries whose UN/LOCODE places carry a name (a place a term names without its code). */
export function countriesOfPlace(q: string): string[] {
  const key = `${version}|${q}`;
  if (!seen.has(key)) seen.set(key, scan ? scan(q) : [...lists].filter(([, l]) => searchPlaces(l, q, "sea", 1).length).map(([c]) => c));
  return seen.get(key)!;
}
/**
 * Whether the place a delivery term names lies in the Union (Russia or a member): by its UN/LOCODE, else the country its
 * words name, else a customs post of Russia's, else the countries whose places carry that name (a place in the Union wins
 * a namesake abroad). Undefined where none says.
 */
export function placeInUnion(place?: string, code?: string): boolean | undefined {
  const home = (c: string) => c === HOME.country || UNION_MEMBERS.includes(c);
  if (isLocode(code)) return home(code!.slice(0, 2));
  if (!place?.trim()) return undefined;
  const country = place.split(",").map(countryNamed).find((c) => !!c);
  if (country) return home(country);
  const t = bareName(place);
  if (Object.values(POSTS).some((p) => bareName(p.name.en) === t || bareName(bareOf(p.name.en)) === t)) return true;
  const where = countriesOfPlace(place);
  return where.length ? where.some(home) : undefined;
}

/**
 * Whether the buyer pays the freight or the insurance that the customs value adds (ТК ЕАЭС ст. 40 п. 1 пп. 4–6): under
 * the E and F rules; under the C and D rules too where the place they name lies outside the Union, from it to the border.
 * Not before the file names a rule.
 */
export const buyerPays = (incoterm: string | undefined, termsCode: string | undefined, what: "freight" | "insurance") => {
  const t = incotermOf(incoterm);
  return !!t.rule && !(what === "freight" ? carriesToArrival : insuredToArrival)(t.rule, placeInUnion(t.place, termsCode));
};
