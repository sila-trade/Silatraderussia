import { XMLParser } from "fast-xml-parser";
import { HOME } from "@core/home";
import { dateFormat } from "../../../web/src/lib/format";

// The sanctions and restricted-party lists Sila screens against, as each body publishes them (docs/adr/0021): the UN
// Security Council's consolidated list, the EU's consolidated financial sanctions list, the US Treasury's SDN list, the
// UK Sanctions List (FCDO) and the US government's Consolidated Screening List (the export-control and other US lists
// beside the SDN list). Each is parsed into the same shape: who is listed, every name they are listed under, and where
// they are from. Weak and low-quality aliases are left out, as the lists themselves advise (they are too broad to
// screen on).

export type ListId = "un" | "eu" | "ofac" | "uk" | "us";
export type Listed = {
  ref: string;
  kind: "person" | "entity" | "vessel" | "aircraft";
  /** the listed name first, then every strong alias and the name in its original script */
  names: string[];
  countries: string[];
  programs: string[];
  listedOn?: string;
};
export type Parsed = { published: string; entries: Listed[] };

export const LISTS: Record<ListId, { name: { en: string; ar: string; ru?: string }; url: string }> = {
  un: { name: { en: "UN Security Council consolidated list", ar: "القائمة الموحدة لمجلس الأمن", ru: "Сводный санкционный перечень Совета Безопасности ООН" }, url: "https://scsanctions.un.org/resources/xml/en/consolidated.xml" },
  eu: { name: { en: "EU consolidated financial sanctions list", ar: "القائمة الموحدة للعقوبات المالية للاتحاد الأوروبي", ru: "Сводный перечень финансовых санкций ЕС" }, url: "https://webgate.ec.europa.eu/fsd/fsf/public/files/xmlFullSanctionsList_1_1/content?token=dG9rZW4tMjAxNw" },
  ofac: { name: { en: "US Treasury SDN list", ar: "قائمة وزارة الخزانة الأمريكية للمحظورين", ru: "Список SDN Министерства финансов США" }, url: "https://sanctionslistservice.ofac.treas.gov/api/PublicationPreview/exports/SDN.XML" },
  uk: { name: { en: "UK Sanctions List", ar: "قائمة العقوبات البريطانية", ru: "Санкционный список Великобритании" }, url: "https://sanctionslist.fcdo.gov.uk/docs/UK-Sanctions-List.xml" },
  us: { name: { en: "US Consolidated Screening List", ar: "القائمة الأمريكية الموحدة للفحص", ru: "Сводный проверочный список США" }, url: "https://data.trade.gov/downloadable_consolidated_screening_list/v1/consolidated.csv" },
};
/** each list's file type, for a mirror serving them as un.xml, eu.xml, ofac.xml, uk.xml and us.csv */
export const EXT: Record<ListId, "xml" | "csv"> = { un: "xml", eu: "xml", ofac: "xml", uk: "xml", us: "csv" };

const arr = <T>(x: T | T[] | undefined | null): T[] => (x === undefined || x === null || x === "" ? [] : Array.isArray(x) ? x : [x]);
const str = (x: unknown) => (x === undefined || x === null ? "" : String(typeof x === "object" && "#text" in (x as object) ? (x as { "#text": unknown })["#text"] : x)).replace(/\s+/g, " ").trim();
const uniq = (xs: string[]) => [...new Set(xs.map((x) => x.trim()).filter(Boolean))];
const parser = (arrays: string[]) => new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "", parseTagValue: false, parseAttributeValue: false, trimValues: true, isArray: (name) => arrays.includes(name) });

/**
 * Each `<tag>` element of a large list, parsed one at a time: the whole document is never held as objects at once, so a
 * 30 MB list parses in a few MB beyond its text.
 */
function* each(xml: string, tag: string, arrays: string[]): Generator<Record<string, any>> {
  const p = parser(arrays), open = new RegExp(`<${tag}[\\s>]`, "g"), close = `</${tag}>`;
  for (let m = open.exec(xml); m; m = open.exec(xml)) {
    const end = xml.indexOf(close, m.index);
    if (end < 0) break;
    yield p.parse(xml.slice(m.index, end + close.length))[tag];
    open.lastIndex = end + close.length;
  }
}
const attr = (xml: string, re: RegExp) => re.exec(xml.slice(0, 4000))?.[1] ?? "";

/** The UN Security Council's consolidated list (individuals and entities, with their aliases and original-script names). */
export function parseUN(xml: string): Parsed {
  if (!/<CONSOLIDATED_LIST[\s>]/.test(xml.slice(0, 4000))) throw new Error("not the UN consolidated list");
  const ARR = ["INDIVIDUAL_ALIAS", "ENTITY_ALIAS", "NATIONALITY", "INDIVIDUAL_ADDRESS", "ENTITY_ADDRESS", "VALUE"];
  const strong = (q: unknown) => str(q).toLowerCase() !== "low";
  const entries: Listed[] = [];
  for (const x of each(xml, "INDIVIDUAL", ARR)) {
    const full = [x.FIRST_NAME, x.SECOND_NAME, x.THIRD_NAME, x.FOURTH_NAME].map(str).filter(Boolean).join(" ");
    entries.push({
      ref: str(x.REFERENCE_NUMBER), kind: "person", listedOn: str(x.LISTED_ON) || undefined, programs: uniq([str(x.UN_LIST_TYPE)]),
      names: uniq([full, ...arr(x.INDIVIDUAL_ALIAS).filter((a: any) => strong(a.QUALITY)).map((a: any) => str(a.ALIAS_NAME)), str(x.NAME_ORIGINAL_SCRIPT)]),
      countries: uniq([...arr(x.NATIONALITY).flatMap((n: any) => arr(n.VALUE).map(str)), ...arr(x.INDIVIDUAL_ADDRESS).map((a: any) => str(a.COUNTRY))]),
    });
  }
  for (const x of each(xml, "ENTITY", ARR)) {
    entries.push({
      ref: str(x.REFERENCE_NUMBER), kind: "entity", listedOn: str(x.LISTED_ON) || undefined, programs: uniq([str(x.UN_LIST_TYPE)]),
      names: uniq([str(x.FIRST_NAME), ...arr(x.ENTITY_ALIAS).filter((a: any) => strong(a.QUALITY)).map((a: any) => str(a.ALIAS_NAME)), str(x.NAME_ORIGINAL_SCRIPT)]),
      countries: uniq(arr(x.ENTITY_ADDRESS).map((a: any) => str(a.COUNTRY))),
    });
  }
  return { published: attr(xml, /dateGenerated="([^"]+)"/), entries: entries.filter((e) => e.ref && e.names.length) };
}

/** The EU's consolidated financial sanctions list (persons and enterprises; every strong name alias). */
export function parseEU(xml: string): Parsed {
  if (!/<export[\s>]/.test(xml.slice(0, 4000))) throw new Error("not the EU consolidated list");
  const entries: Listed[] = [];
  for (const x of each(xml, "sanctionEntity", ["nameAlias", "citizenship", "address", "regulation"])) {
    const code = str(x.subjectType?.code);
    const kind = code === "person" ? "person" : "entity";
    const names = uniq(arr(x.nameAlias).filter((a: any) => str(a.strong) !== "false").map((a: any) => str(a.wholeName)));
    const regs = arr(x.regulation) as any[];
    const first = regs.map((r) => str(r.publicationDate)).filter(Boolean).sort()[0];
    entries.push({
      ref: str(x.euReferenceNumber) || `EU-${str(x.logicalId)}`, kind, names, listedOn: first || undefined, programs: uniq(regs.map((r) => str(r.programme))),
      countries: uniq([...arr(x.citizenship).map((c: any) => str(c.countryIso2Code)), ...arr(x.address).map((a: any) => str(a.countryIso2Code))].filter((c) => c && c !== "00")),
    });
  }
  return { published: attr(xml, /generationDate="([^"]+)"/), entries: entries.filter((e) => e.names.length) };
}

/** The US Treasury's Specially Designated Nationals list (individuals, entities, vessels and aircraft; strong a.k.a.s). */
export function parseOFAC(xml: string): Parsed {
  if (!/<sdnList[\s>]/.test(xml.slice(0, 4000))) throw new Error("not the SDN list");
  const name = (x: any) => [str(x.firstName), str(x.lastName)].filter(Boolean).join(" ");
  const KIND: Record<string, Listed["kind"]> = { Individual: "person", Entity: "entity", Vessel: "vessel", Aircraft: "aircraft" };
  const entries: Listed[] = [];
  for (const x of each(xml, "sdnEntry", ["aka", "program", "address", "nationality", "citizenship"])) {
    entries.push({
      ref: `SDN-${str(x.uid)}`, kind: KIND[str(x.sdnType)] ?? "entity", programs: uniq(arr(x.programList?.program).map(str)),
      names: uniq([name(x), ...arr(x.akaList?.aka).filter((a: any) => str(a.category) !== "weak").map(name)]),
      countries: uniq([...arr(x.addressList?.address).map((a: any) => str(a.country)), ...arr(x.nationalityList?.nationality).map((n: any) => str(n.country)), ...arr(x.citizenshipList?.citizenship).map((n: any) => str(n.country))]),
    });
  }
  // published as MM/DD/YYYY
  const p = /<Publish_Date>(\d{2})\/(\d{2})\/(\d{4})<\/Publish_Date>/.exec(xml.slice(0, 4000));
  return { published: p ? `${p[3]}-${p[1]}-${p[2]}` : "", entries: entries.filter((e) => e.names.length) };
}

/**
 * The UK Sanctions List (the FCDO's, the one UK list since the OFSI list closed in January 2026): individuals, entities
 * and ships, every name variation and good-quality alias, and the name in its own script.
 */
export function parseUK(xml: string): Parsed {
  if (!/<Designations[\s>]/.test(xml.slice(0, 4000))) throw new Error("not the UK Sanctions List");
  const KIND: Record<string, Listed["kind"]> = { Individual: "person", Entity: "entity", Ship: "vessel" };
  const entries: Listed[] = [];
  for (const x of each(xml, "Designation", ["Name", "NonLatinName", "Address", "Nationality"])) {
    const kind = KIND[str(x.IndividualEntityShip)];
    if (!kind) continue;
    const names = arr(x.Names?.Name)
      .filter((n: any) => str(n.NameType).toLowerCase() !== "alias" || !/low/i.test(str(n.AliasStrength)))
      .map((n: any) => [n.Name1, n.Name2, n.Name3, n.Name4, n.Name5, n.Name6].map(str).filter(Boolean).join(" "));
    const nationalities = arr(x.IndividualDetails?.Individual?.Nationalities?.Nationality).map(str);
    // "dd/mm/yyyy" as yyyy-mm-dd
    const d = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(str(x.DateDesignated));
    entries.push({
      ref: `UK-${str(x.UniqueID)}`, kind, listedOn: d ? `${d[3]}-${d[2]}-${d[1]}` : undefined, programs: uniq([str(x.RegimeName)]),
      names: uniq([...names, ...arr(x.NonLatinNames?.NonLatinName).map((n: any) => str(n.NameNonLatinScript))]),
      countries: uniq([...arr(x.Addresses?.Address).map((a: any) => str(a.AddressCountry)), ...nationalities]),
    });
  }
  const p = /<DateGenerated>(\d{2})\/(\d{2})\/(\d{4})<\/DateGenerated>/.exec(xml.slice(0, 4000));
  return { published: p ? `${p[3]}-${p[2]}-${p[1]}` : "", entries: entries.filter((e) => e.names.length) };
}

/** A CSV file's rows (RFC 4180: quoted fields, quotes doubled, line breaks inside quotes), header first. */
export function* csvRows(text: string): Generator<string[]> {
  let row: string[] = [], field = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"') { if (text[i + 1] === '"') { field += '"'; i++; } else quoted = false; } else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") { row.push(field); field = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field); field = "";
      if (row.length > 1 || row[0]) yield row;
      row = [];
    } else field += c;
  }
  if (field || row.length) { row.push(field); yield row; }
}

/**
 * The US government's Consolidated Screening List (trade.gov): the Commerce Department's Entity, Denied Persons,
 * Unverified and Military End User lists, the State Department's ITAR debarments and nonproliferation sanctions, and
 * the Treasury's lists beside the SDN list. The SDN rows are left out (Sila reads the SDN list from the Treasury
 * itself), and so are denials that have ended. A row with no type (the Commerce and State lists don't say) is screened
 * both as a person and as a company.
 */
export function parseUS(csv: string, today = dateFormat("en-CA", { timeZone: HOME.timeZone }).format(new Date())): Parsed {
  const rows = csvRows(csv.replace(/^﻿/, ""));
  const head = rows.next().value as string[] | undefined;
  if (!head?.includes("source") || !head.includes("alt_names")) throw new Error("not the Consolidated Screening List");
  const col = Object.fromEntries(head.map((h, i) => [h, i]));
  const at = (r: string[], h: string) => (r[col[h]] ?? "").trim();
  const list = (x: string) => x.split(";").map((y) => y.trim()).filter(Boolean);
  const entries: Listed[] = [];
  for (const r of rows) {
    const source = at(r, "source");
    if (!source || /^Specially Designated Nationals/.test(source)) continue;
    const end = at(r, "end_date");
    if (end && end < today) continue;
    const type = at(r, "type");
    const kinds: Listed["kind"][] = type === "Individual" ? ["person"] : type === "Entity" ? ["entity"] : type === "Vessel" ? ["vessel"] : type === "Aircraft" ? ["aircraft"] : ["entity", "person"];
    // the list's short name: "Entity List (EL) - Bureau of Industry and Security" gives "EL"
    const code = /\(([A-Z][A-Z-]*)(?: List)?\)/.exec(source)?.[1] ?? source.slice(0, 20);
    const countries = uniq([...list(at(r, "addresses")).map((a) => a.split(",").pop()!.trim()).filter((c) => /^[A-Z]{2}$/.test(c)), ...list(at(r, "citizenships")), ...list(at(r, "nationalities"))]);
    const id = at(r, "entity_number") || at(r, "_id");
    for (const kind of kinds) {
      entries.push({
        ref: `US-${code}-${id.slice(0, 24)}${kinds.length > 1 ? `-${kind[0]}` : ""}`, kind, listedOn: at(r, "start_date") || undefined,
        programs: uniq([code, ...list(at(r, "programs"))]), names: uniq([at(r, "name"), ...list(at(r, "alt_names"))]), countries,
      });
    }
  }
  return { published: today, entries: entries.filter((e) => e.names.length) };
}

export const PARSE: Record<ListId, (text: string) => Parsed> = { un: parseUN, eu: parseEU, ofac: parseOFAC, uk: parseUK, us: (t) => parseUS(t) };
