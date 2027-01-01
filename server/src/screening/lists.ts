import { createHash } from "node:crypto";
import { XMLParser } from "fast-xml-parser";
import { HOME } from "@core/home";
import { dateFormat } from "../../../web/src/lib/format";
import { actName, PP851, PP851_ACTS } from "./pp851";

// The sanctions and restricted-party lists Sila can screen against, as each body publishes them (docs/adr/0021).
// Russia's, which this deployment screens against (`screenedLists` in the core): Rosfinmonitoring's list of
// organisations and individuals involved in extremist activity or terrorism (115-ФЗ ст. 6 п. 2.1), the UN Security
// Council's consolidated list, which Russia applies as its own (115-ФЗ ст. 7.5 п. 6: Rosfinmonitoring publishes no copy
// of it and points to the Council's), and the legal entities under Russia's special economic measures (Указ № 252,
// постановление Правительства № 851, kept in pp851.ts). No other body's list (the owner, c10). Each is parsed into the same shape: who is listed, every name they are listed under, where they are
// from, and what the list says of them beside the names. Weak and low-quality aliases are left out, as the lists
// themselves advise (they are too broad to screen on).
//
// Two of Russia's lists aren't here. The decisions of the interdepartmental commission (МВК) to freeze a person's funds
// (115-ФЗ ст. 7.4) aren't on Rosfinmonitoring's public site (its site map, 7 December 2026): they reach the organisations
// that report under 115-ФЗ through their personal account (portal.fedsfm.ru), as does the list itself in its XML form.

export type ListId = "un" | "rfm" | "pp851";
export type Listed = {
  ref: string;
  kind: "person" | "entity" | "vessel" | "aircraft";
  /** the listed name first, then every strong alias and the name in its original script */
  names: string[];
  countries: string[];
  programs: string[];
  listedOn?: string;
  /** what the list says of them beside the names, for the reviewer to compare: a person's birth date and place, a
   *  company's ИНН and ОГРН, the act that listed it */
  details?: string;
};
export type Parsed = { published: string; entries: Listed[] };

/**
 * Each list: its name, where its body publishes it, and how it is read: `russianCA`, a site whose certificate the Russian
 * Trusted Root CA issued (Минцифры), which the usual roots don't carry; `bundled`, a list an act publishes with no file
 * to fetch, kept in the code and read from there.
 */
export const LISTS: Record<ListId, { name: { en: string; ru?: string }; url: string; russianCA?: true; bundled?: () => string }> = {
  rfm: { name: { en: "Rosfinmonitoring's list of organisations and individuals involved in extremist activity or terrorism", ru: "Перечень организаций и физических лиц, в отношении которых имеются сведения об их причастности к экстремистской деятельности или терроризму" },
    url: "https://www.fedsfm.ru/documents/terrorists-catalog-portal-act", russianCA: true },
  pp851: { name: { en: "Legal entities under Russia's special economic measures (Government Resolution No. 851)", ru: "Перечни юридических лиц, в отношении которых применяются специальные экономические меры (постановление Правительства РФ № 851)" },
    url: "http://publication.pravo.gov.ru/document/0001202205110017", bundled: () => JSON.stringify(PP851) },
  un: { name: { en: "UN Security Council consolidated list", ru: "Сводный санкционный перечень Совета Безопасности ООН" }, url: "https://scsanctions.un.org/resources/xml/en/consolidated.xml" },
};
/** each list's file type, for a mirror serving them as rfm.html and un.xml (the list kept in the code is never fetched) */
export const EXT: Record<ListId, "xml" | "html" | "json"> = { rfm: "html", un: "xml", pp851: "json" };

/** A node of a list as the XML parser gives it: its children by tag, one or several, or its text; read through arr() and
 * str() only, which take whatever a list puts there. */
type Node = { readonly [tag: string]: Node };
const arr = <T>(x: T | T[] | undefined | null): T[] => (x === undefined || x === null || x === "" ? [] : Array.isArray(x) ? x : [x]);
const str = (x: unknown) => (x === undefined || x === null ? "" : String(typeof x === "object" && "#text" in (x as object) ? (x as { "#text": unknown })["#text"] : x)).replace(/\s+/g, " ").trim();
const uniq = (xs: string[]) => [...new Set(xs.map((x) => x.trim()).filter(Boolean))];
const parser = (arrays: string[]) => new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "", parseTagValue: false, parseAttributeValue: false, trimValues: true, isArray: (name) => arrays.includes(name) });

/**
 * Each `<tag>` element of a large list, parsed one at a time: the whole document is never held as objects at once, so a
 * 30 MB list parses in a few MB beyond its text.
 */
function* each(xml: string, tag: string, arrays: string[]): Generator<Node> {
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
      names: uniq([full, ...arr(x.INDIVIDUAL_ALIAS).filter((a: Node) => strong(a.QUALITY)).map((a: Node) => str(a.ALIAS_NAME)), str(x.NAME_ORIGINAL_SCRIPT)]),
      countries: uniq([...arr(x.NATIONALITY).flatMap((n: Node) => arr(n.VALUE).map(str)), ...arr(x.INDIVIDUAL_ADDRESS).map((a: Node) => str(a.COUNTRY))]),
    });
  }
  for (const x of each(xml, "ENTITY", ARR)) {
    entries.push({
      ref: str(x.REFERENCE_NUMBER), kind: "entity", listedOn: str(x.LISTED_ON) || undefined, programs: uniq([str(x.UN_LIST_TYPE)]),
      names: uniq([str(x.FIRST_NAME), ...arr(x.ENTITY_ALIAS).filter((a: Node) => strong(a.QUALITY)).map((a: Node) => str(a.ALIAS_NAME)), str(x.NAME_ORIGINAL_SCRIPT)]),
      countries: uniq(arr(x.ENTITY_ADDRESS).map((a: Node) => str(a.COUNTRY))),
    });
  }
  return { published: attr(xml, /dateGenerated="([^"]+)"/), entries: entries.filter((e) => e.ref && e.names.length) };
}

/** What is inside brackets and «» blanked (same length), so a separator found in it is only one at the top level. */
const outer = (s: string) => { let d = 0; return s.split("").map((c) => { if (c === "(" || c === "«") { d++; return c; } if (c === ")" || c === "»") { d = Math.max(0, d - 1); return c; } return d ? "_" : c; }).join(""); };
const cutTop = (s: string, re: RegExp) => { const out: string[] = []; let from = 0; for (const m of outer(s).matchAll(re)) { out.push(s.slice(from, m.index)); from = m.index! + m[0].length; } return [...out, s.slice(from)]; };
const ASSOCIATION = /^ОБЪЕДИНЕНИЕ,?\s*(?:ЧЛЕНАМИ КОТОРОГО ЯВЛЯЮТСЯ|ВКЛЮЧАЮЩЕЕ)\s*:?\s*/;
/** A person member: the name (after a citizenship), then «родившийся …» or the birth date; the place after it goes with them. */
const MEMBER_PERSON = /(?:^|,\s*)(?:ГРАЖДАН(?:ИН|КА)\s+[А-ЯЁ]+\s+)?([А-ЯЁ]+(?:[ -][А-ЯЁ]+){1,3})\s*,\s*(?:РОДИВШИЙСЯ\s+([^,;]+)|(\d{2}\.\d{2}\.\d{4})\s*(?:Г\.?\s*Р\.?|ГОДА РОЖДЕНИЯ)(?:\s*,\s*УРОЖ[^,;]*)?)/gu;
const MEMBER_TAIL = /,\s*(?:СТРАНА|ДАТА РЕГ|РЕГ\.|РЕГИСТРАЦИОН|ЕГРПОУ|ИНН|ЗАРЕГИСТР|Г\. )/;

/**
 * The members of an «объединение» entry («ОБЪЕДИНЕНИЕ, ЧЛЕНАМИ КОТОРОГО ЯВЛЯЮТСЯ …»): the list names the association and
 * its members in one line, separated by «;» or «, И», each person with a birth date or «родившийся», each organisation
 * by its name (after its form, or in «») and its Latin name in brackets, cut off before its registration particulars.
 * A member is screened under its own name.
 */
function members(x: string): { kind: "person" | "entity"; names: string[]; details?: string }[] {
  const out: ReturnType<typeof members> = [];
  const body = x.replace(ASSOCIATION, "");
  for (const piece of cutTop(body, /;|,\s*И\s+(?=[А-ЯЁ«"])/g)) {
    let rest = piece;
    for (const m of piece.matchAll(MEMBER_PERSON)) {
      out.push({ kind: "person", names: [m[1]], details: m[2] ? `родившийся ${m[2].trim()}` : `${m[3]} г.р.` });
      rest = rest.replace(m[0], " ");
    }
    rest = rest.replace(/^[\s,;]*(?:И\s+)?/, "").replace(/[\s,;]+$/, "");
    if (!/\p{L}{2}/u.test(rest)) continue;
    const groups = [...rest.matchAll(/\(([^()]*(?:\([^()]*\)[^()]*)*)\)/g)].map((g) => g[1]);
    const bare = rest.replace(/\(([^()]*(?:\([^()]*\)[^()]*)*)\)/g, " ");
    const main = bare.split(MEMBER_TAIL)[0].replace(/[\s,;]+$/, "").replace(/\s+/g, " ").trim();
    const quoted = /«([^»]+)»/.exec(main)?.[1];
    const inn = groups.map((g) => /^ИНН\s*(\d+)/.exec(g)?.[1]).find(Boolean) ?? /ИНН\s*:?\s*(\d+)/.exec(rest)?.[1];
    const aka = groups.filter((g) => !/^(?:ИНН|ЕГРПОУ|ОГРН)/.test(g)).flatMap((g) => g.split(MEMBER_TAIL)[0].split(";")).map((g) => g.replace(/^\s*(?:ЛАТ|УКР|АНГЛ)\.\s*/, ""));
    out.push({ kind: "entity", names: uniq([quoted ?? main, ...aka].map((n) => n.replace(/[«»"]/g, "").replace(/\s+/g, " "))), details: inn ? `ИНН ${inn}` : undefined });
  }
  return out;
}

/**
 * Rosfinmonitoring's list of organisations and individuals involved in extremist activity or terrorism, as its page
 * publishes it in full (the national part, Russia's own listings, and the international part): each organisation with
 * its other names in brackets and its ИНН and ОГРН, each person with the names they are also listed under, their birth
 * date and place. The list numbers its entries in alphabetical order, so a new listing renumbers the rest: each is
 * known by its name and birth date (a person) or its name and ИНН (an organisation) instead.
 */
export function parseRFM(html: string, today = dateFormat("en-CA", { timeZone: HOME.timeZone }).format(new Date())): Parsed {
  if (!/id="russianFL"/.test(html) || !/id="russianUL"/.test(html)) throw new Error("not Rosfinmonitoring's list");
  const text = (x: string) => x.replace(/<[^>]+>/g, " ").replace(/&quot;/g, '"').replace(/&laquo;/g, "«").replace(/&raquo;/g, "»").replace(/&#39;/g, "'").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
  const items = (id: string) => {
    const at = html.indexOf(`id="${id}"`);
    if (at < 0) return [];
    // (the section runs to the next section's start; an empty one says "Сведения о субъектах отсутствуют")
    const end = html.indexOf("panel-collapse", html.indexOf(">", at));
    return [...html.slice(at, end < 0 ? undefined : end).matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m) => text(m[1]).replace(/^\d+\.\s*/, "").replace(/;$/, "").trim());
  };
  const unstar = (x: string) => x.replace(/\*/g, "").replace(/\s+/g, " ").trim();
  const ref = (kind: string, name: string, key: string) => `RFM-${createHash("sha1").update(`${kind}|${name}|${key}`).digest("hex").slice(0, 12)}`;
  const entries: Listed[] = [];
  const PERSON = /^(?<name>[^,(]+?)\*?\s*,\s*(?:\((?<aka>[^)]*)\)\s*,\s*)?(?:(?<born>\d\d\.\d\d\.\d{4}) г\.р\.)?\s*,?\s*(?<place>.*)$/;
  for (const [id, part] of [["russianFL", "national"], ["foreignFL", "international"]] as const) for (const x of items(id)) {
    const m = PERSON.exec(x);
    if (!m?.groups) continue;
    const name = unstar(m.groups.name), born = m.groups.born ?? "", place = m.groups.place.trim();
    entries.push({ ref: ref("person", name, born), kind: "person", programs: [part], countries: [],
      names: uniq([name, ...(m.groups.aka ?? "").split(";").map(unstar)]), details: [born && `${born} г.р.`, place].filter(Boolean).join(", ") || undefined });
  }
  for (const [id, part] of [["russianUL", "national"], ["foreignUL", "international"]] as const) for (const x of items(id)) {
    const inn = /ИНН:\s*(\d+)/.exec(x)?.[1], ogrn = /ОГРН:\s*(\d+)/.exec(x)?.[1];
    // the names before the registration numbers: the name, its other names in brackets
    const named = x.replace(/,?\s*(ИНН|ОГРН):[\s\S]*$/, "").replace(/[\s,]+$/, "");
    const aka = [...named.matchAll(/\(([^)]*)\)/g)].flatMap((g) => g[1].split(";"));
    const main = unstar(named.replace(/\([^)]*\)/g, " ")).replace(/[\s,]+$/, "");
    // (a name followed by its country, "…, ГЕРМАНИЯ": the name alone too)
    const first = main.includes(",") ? main.split(",")[0].trim() : "";
    const eref = ref("entity", main, inn ?? ogrn ?? "");
    entries.push({ ref: eref, kind: "entity", programs: [part], countries: [],
      names: uniq([main, ...(first.split(" ").length >= 2 ? [first] : []), ...aka.map(unstar)]),
      details: [inn && `ИНН ${inn}`, ogrn && `ОГРН ${ogrn}`].filter(Boolean).join(", ") || undefined });
    // (an «объединение» lists its members: each is screened under its own name, with the association's ref and a number)
    if (ASSOCIATION.test(x)) members(x).forEach((mem, i) => entries.push({ ref: `${eref}-${i + 1}`, kind: mem.kind, programs: [part], countries: [], names: mem.names, details: mem.details }));
  }
  // (an organisation the list names twice, each time with other names: one entry, with all of them)
  const one = new Map<string, Listed>();
  for (const e of entries.filter((x) => x.names.length)) {
    const was = one.get(e.ref);
    if (was) { was.names = uniq([...was.names, ...e.names]); was.details ||= e.details; } else one.set(e.ref, e);
  }
  return { published: today, entries: [...one.values()] };
}

/** The two lists of ПП № 851 as kept in the code (pp851.ts): each company under its Latin and its Russian name. */
export function parsePP851(json: string): Parsed {
  const pp = JSON.parse(json) as typeof PP851;
  if (!pp?.lists?.length) throw new Error("not the lists of Government Resolution No. 851");
  return {
    published: pp.published,
    entries: pp.lists.flatMap((l) => l.rows.map(([n, latin, ru, country, act]) => ({
      ref: `PP851-${l.key === "measures" ? 1 : 2}-${n}`, kind: "entity" as const, programs: [l.program], countries: country ? [country] : [],
      names: uniq([...latin.split("|"), ru]), listedOn: PP851_ACTS[act].day, details: actName(act),
    }))),
  };
}

export const PARSE: Record<ListId, (text: string) => Parsed> = { rfm: (t) => parseRFM(t), un: parseUN, pp851: parsePP851 };
