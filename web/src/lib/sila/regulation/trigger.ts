import type { Mode, OriginGroup, Purpose } from "../types";
import { citesOfLine } from "./cites";
import { onList } from "./lists";
import { regsAsking, type RowAsk } from "./rows";
import { antiDumpingReach } from "./antidumping";
import { nationalRate } from "./national";

/**
 * What brings a requirement in. Read on the file's goods lines in ТН ВЭД ЕАЭС (the bodies whose lists name a line's
 * goods, its code, its prohibition and conformity marks) and on what the file itself says (the goods' origin, the mode,
 * the importer's history). Line conditions joined by `all` hold on one and the same line: "agency 2 and a fish code" is
 * a fish line Rospotrebnadzor releases, not a file with some food and some fish.
 */
export type Trigger =
  | { always: true }
  /** a line whose goods come under one of these bodies (Sila's numbers for them, law-ru.ts) */
  | { agency: number[] }
  /** a line whose code starts with one of these */
  | { hs: readonly string[] }
  /** a line the tariff marks prohibited */
  | { prohibited: true }
  /** a line the technical regulations ask a conformity document for (its mark, ru_marks.py): any, or the document the
   * mark opens on ("сертификат", "декларация") */
  | { decree: true | string }
  /** a line a technical regulation's list names, by a row asking this document that still stands for it (the
   * declarant hasn't said its goods aren't the row's products: tariff.ts tariffLines) */
  | { listed: RowAsk["doc"] }
  /** the goods' origin as the EAEU's tariff preferences group it: a developing country, a least developed one (both
   * users of the Union's system of preferences), or any other */
  | { origin: OriginGroup }
  /** a line the list of preferential goods covers for the goods' origin (Решение Совета ЕЭК от 13.01.2017 № 8): wholly,
   * or in part where the list names the heading "из"; not one declared under a free trade agreement instead */
  | { preference: true }
  /** a line a free trade agreement with the goods' country of origin sets a rate below the ЕТТ's for, on the day the
   * goods arrive (tariff.ts ftaOn), and the system of preferences doesn't take more off */
  | { fta: true }
  /** a line a free trade agreement with the goods' country of origin relieves only on a further document: 0 % on a
   * condition its decision sets, or within a tariff quota against a licence (tariff.ts FtaOption) */
  | { ftaOption: "condition" | "quota" }
  /** a line Russia's own rates (ПП РФ № 2240, regulation/national.ts) list on the day: for the goods' origin
   * ("covered"), or for others only, so that the goods' origin is to be confirmed for the ЕТТ's rate ("other") */
  | { national: "covered" | "other" }
  /** a line an EAEU anti-dumping measure in force on the day covers (regulation/antidumping.ts antiDumpingReach): for the
   * goods' origin, with a lower rate for the producers it names ("named"), or for other origins only, so that the goods'
   * origin is to be confirmed ("other") */
  | { antiDumping: "named" | "other" }
  /** the goods' country of origin is one of these (ISO 3166 codes): a ban or a measure on named countries */
  | { country: string[] }
  /** the goods are dispatched from one of these countries (the file's country of dispatch, its origin where none is
   * given): a ban on goods by the country they leave from (Постановление № 1716-83, п. 1) */
  | { dispatched: string[] }
  /** the goods move through one of these countries on their way: a road or rail crossing's neighbour where it isn't the
   * country of dispatch (catalog.ts POSTS `faces`) */
  | { through: string[] }
  /** the instrument is in force, on the day the goods arrive (today while that isn't known), from this Moscow day (YYYY-MM-DD) */
  | { from: string }
  | { mode: Mode[] }
  /** the file says the goods are imported for one of these purposes (Решение Совета ЕЭК № 130, п. 6) */
  | { purpose: readonly Purpose[] }
  /** the importer brings the product in for the first time */
  | { firstImport: true }
  /** a line of goods under CITES: its code settles it (sturgeon), or its description names a species the table of Решение № 30's
   * section 2.7 lists (regulation/cites.ts); `1`: of Appendix I only, whose import needs Russia's own permit too */
  | { cites: "any" | 1 }
  /** a line of goods the invoice says carry a built-in radio transmitter, of a code the list doesn't name itself (section 2.16, note 2: regulation/radio.ts) */
  | { radio: true }
  /** the invoice names the goods' trademark (Line.brand: what box 31 states of them) */
  | { branded: true }
  | { all: Trigger[] }
  | { any: Trigger[] }
  | { not: Trigger };

/** A goods line as a trigger reads it (tariff.ts TnvedLine has these). */
export type TariffLine = { code: string; /** the CITES appendix the goods under it are of, by its code or by the description on the file (tariffLines) */ cites?: 1 | 2 | 3; /** a line the invoice says carries a built-in radio transmitter (tariffLines) */ radio?: true; agencies: number[]; /** the ЕТТ's rate, % (null: a specific duty) */ rate?: number | null; prohibited?: number[]; decree?: string; pref?: Partial<Record<"developing" | "least", "whole" | "part">>;
  listed?: (RowAsk & { key: string })[]; fta?: Record<string, { from: string; gsp?: true }>;
  ftaOptions?: Record<string, { from: string; condition?: true; quota?: true }> };
/** The file as a trigger reads it: each fact undefined while the file doesn't say it; `on`, the Moscow day the goods
 * arrive, or today's. */
export type FileFacts = { originGroup?: OriginGroup; origin?: string; mode?: Mode; firstImport?: boolean; purpose?: Purpose; on?: string;
  /** the declarant declares without the tariff preference or an agreement's rate (Shipment.withoutPreference) */
  unclaimed?: boolean;
  /** the goods line's invoice names a trademark (read per line: engine.ts lineMeets) */
  branded?: boolean;
  /** the country the goods are dispatched from, and those they cross on the way (none known: empty) */
  from?: string; through?: string[] };

/**
 * Whether a trigger holds for one line of a file: true, false, or undefined while what it reads isn't known (no tariff
 * line yet, no origin chosen).
 */
export function meets(t: Trigger, line: TariffLine | undefined, file: FileFacts): boolean | undefined {
  if ("always" in t) return true;
  if ("agency" in t) return line ? line.agencies.some((a) => t.agency.includes(a)) : undefined;
  if ("hs" in t) return line ? onList(t.hs, line.code) : undefined;
  if ("prohibited" in t) return line ? (line.prohibited?.length ?? 0) > 0 : undefined;
  if ("decree" in t) return line ? (t.decree === true ? line.decree !== undefined : !!line.decree?.startsWith(t.decree)) : undefined;
  // (a regulation's document in the form its own rows ask, the rows the code settles or the declarant confirmed: rows.ts)
  if ("listed" in t) return line ? regsAsking(line.listed, t.listed).length > 0 : undefined;
  if ("origin" in t) return file.originGroup ? file.originGroup === t.origin : undefined;
  // (declared at the full rate: no preference or agreement's rate is claimed, so nothing is asked for one)
  if (("preference" in t || "fta" in t || "ftaOption" in t) && file.unclaimed) return false;
  if ("preference" in t) {
    const g = file.originGroup;
    if (!line || !g) return undefined;
    // (only where it lowers the duty: none at the ЕТТ's 0 %, CA-04)
    return g !== "other" && !!line.pref?.[g] && line.rate !== 0 && !underAgreement(line, file);
  }
  if ("fta" in t) return line && file.origin ? underAgreement(line, file) : undefined;
  if ("ftaOption" in t) {
    if (!line || !file.origin) return undefined;
    const o = line.ftaOptions?.[file.origin];
    return !!o && !!o[t.ftaOption] && (file.on ?? "") >= o.from;
  }
  if ("national" in t) {
    if (!line || !file.origin) return undefined;
    const n = nationalRate(line.code, file.origin, file.on ?? "");
    return !!n && n.covered === (t.national === "covered");
  }
  if ("antiDumping" in t) {
    if (!line || !file.origin) return undefined;
    return antiDumpingReach(line.code, file.origin, file.on ?? "") === t.antiDumping;
  }
  if ("cites" in t) { if (!line) return undefined; const a = citesOfLine(line); return a !== undefined && (t.cites === "any" || a === 1); }
  if ("radio" in t) return line ? line.radio === true : undefined;
  if ("country" in t) return file.origin ? t.country.includes(file.origin) : undefined;
  if ("dispatched" in t) return file.from ? t.dispatched.includes(file.from) : undefined;
  if ("through" in t) return file.through ? file.through.some((c) => t.through.includes(c)) : undefined;
  if ("from" in t) return file.on ? file.on >= t.from : undefined;
  if ("mode" in t) return file.mode ? t.mode.includes(file.mode) : undefined;
  if ("firstImport" in t) return file.firstImport;
  if ("branded" in t) return file.branded;
  // (a file that says no purpose is an ordinary import)
  if ("purpose" in t) return !!file.purpose && t.purpose.includes(file.purpose);
  if ("all" in t) {
    const v = t.all.map((x) => meets(x, line, file));
    return v.includes(false) ? false : v.includes(undefined) ? undefined : true;
  }
  if ("any" in t) {
    const v = t.any.map((x) => meets(x, line, file));
    return v.includes(true) ? true : v.includes(undefined) ? undefined : false;
  }
  const v = meets(t.not, line, file);
  return v === undefined ? undefined : !v;
}

/** The line's goods of the file's origin are declared under the agreement with that country, on the day (tariff.ts ftaOn). */
const underAgreement = (line: TariffLine, file: FileFacts) => {
  const m = file.origin ? line.fta?.[file.origin] : undefined;
  return !!m && !m.gsp && (file.on ?? "") >= m.from;
};

/** The trigger brings a document in for the tariff preference or an agreement's rate (outside a `not`): what declaring
 * without them sets aside. */
export const forLowerRate = (t: Trigger): boolean => "preference" in t || "fta" in t || "ftaOption" in t || ("all" in t && t.all.some(forLowerRate)) || ("any" in t && t.any.some(forLowerRate));

/** The trigger reads the goods lines (rather than only what the file says). */
export function readsLines(t: Trigger): boolean {
  if ("agency" in t || "hs" in t || "prohibited" in t || "decree" in t || "listed" in t || "preference" in t || "fta" in t || "ftaOption" in t || "national" in t || "antiDumping" in t || "branded" in t || "cites" in t || "radio" in t) return true;
  if ("all" in t) return t.all.some(readsLines);
  if ("any" in t) return t.any.some(readsLines);
  if ("not" in t) return readsLines(t.not);
  return false;
}

/** The lines of a file that bring the requirement in. */
export const linesMeeting = (t: Trigger, lines: TariffLine[], file: FileFacts) => lines.filter((l) => meets(t, l, file) === true);

/**
 * Whether a trigger holds for a file. `lines` is the file's goods lines in the tariff, or undefined while a code isn't a
 * tariff line yet: then a trigger that reads the lines is undefined, and the caller decides on what stands in for them.
 */
export function fileMeets(t: Trigger, lines: TariffLine[] | undefined, file: FileFacts): boolean | undefined {
  if (!readsLines(t)) return meets(t, undefined, file);
  if (!lines) return meets(t, undefined, file) === false ? false : undefined;
  return lines.some((l) => meets(t, l, file) === true);
}

/** The trigger names countries the goods are of, leave from or cross (outside a `not`). */
export const namesCountry = (t: Trigger): boolean => "country" in t || "dispatched" in t || "through" in t || ("all" in t && t.all.some(namesCountry)) || ("any" in t && t.any.some(namesCountry));

/** The agencies a trigger names (outside a `not`): the bodies whose release brings it in. */
export function agenciesNamed(t: Trigger): number[] {
  if ("agency" in t) return [...t.agency];
  if ("all" in t) return [...new Set(t.all.flatMap(agenciesNamed))];
  if ("any" in t) return [...new Set(t.any.flatMap(agenciesNamed))];
  return [];
}
