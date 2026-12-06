import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { Bi } from "../../../web/src/lib/i18n";
import { BODY, INSTRUMENT } from "@core/law";
import { REQUIREMENTS } from "@core/regulation";
import { FTA_PROOF, type FtaProof } from "@core/regulation/fta";

// The government sources Sila's document rules rest on, that the regulation watcher reads (ADR 0016). Each says who
// publishes it, where, which rules cite it, and where on the page its content runs: the watcher compares that part,
// line by line, with what it read last time, so a site's menus, banners and visitor counters don't count as a change.
// A page whose markers aren't found any more has changed its layout: the watcher reports it, and this list is updated.
//
// ТН ВЭД ЕАЭС itself (the bodies, duty and documents of conformity on each line, which most goods rules read) is data,
// rebuilt with scripts/tariff/ru/build.sh and imported as a new tariff version.

export type Source = {
  id: string;
  publisher: Bi;
  title: Bi;
  url: string;
  /** the rules whose `source` this is */
  rules: string[];
  /** a page read as text (the default), a document compared by its bytes, an act on pravo.gov.ru compared by its list
   * of wordings (`api`), or an act on the EAEU's legal portal compared by its files and the acts it lists as amending it */
  kind?: "page" | "file" | "pravo" | "eaeu";
  /** pravo.gov.ru's data service address for the act's wordings */
  api?: string;
  /** the page's content starts after the first line matching `from`, and stops at the first after it matching `until` */
  from?: RegExp;
  until?: RegExp;
  /** lines that change without the rules changing (a date stamp the page prints) */
  ignore?: RegExp[];
  /** the publisher's site answers only from inside the country: read once Sila runs there (or through a mirror) */
  homeOnly?: boolean;
  /** a page's file links that count with its text, by their address: a list the publisher republishes in a new
   * wording under a new file's name changes the page by that name alone */
  files?: RegExp;
};

// (the Commission's page of each free trade agreement's rates: the decision, its list in its latest wording, the file's
// name carrying the day it was consolidated, and the tariff quotas; scripts/tariff/ru/fta.py reads the list again)
const FTA_PAGES: [cc: string, url: string, from: RegExp, title: Bi][] = [
  ["VN", "https://eec.eaeunion.org/comission/department/catr/ttr/vietnam-pref.php", /^Преференциальные ставки пошлин, применяемые в отношении товаров, ввозимых из Социалистической Республики Вьетнам$/,
    { en: "Preferential rates of duty on goods from Vietnam: the decision and its list", ru: "Преференциальные ставки пошлин на товары из Вьетнама: решение и перечень" }],
  ["IR", "https://eec.eaeunion.org/comission/department/catr/ttr/iran-pref.php", /^Преференциальные ставки пошлин, применяемые в отношении товаров, ввозимых из Исламской Республики Иран$/,
    { en: "Preferential rates of duty on goods from Iran: the decision and its list", ru: "Преференциальные ставки пошлин на товары из Ирана: решение и перечень" }],
  ["RS", "https://eec.eaeunion.org/comission/department/catr/ttr/serbia-pref.php", /^Преференциальные ставки пошлин, применяемые в отношении товаров, ввозимых из Республики Сербия$/,
    { en: "Preferential rates of duty on goods from Serbia: the decision and its list of exemptions", ru: "Преференциальные ставки пошлин на товары из Сербии: решение и перечень изъятий" }],
  ["MN", "https://eec.eaeunion.org/comission/department/catr/ttr/Preferences/Mongolia/mongolia-pref.php", /^Преференциальные ставки пошлин, применяемые в отношении товаров, ввозимых из Монголии$/,
    { en: "Preferential rates of duty on goods from Mongolia: the decision and its list", ru: "Преференциальные ставки пошлин на товары из Монголии: решение и перечень" }],
  ["AE", "https://eec.eaeunion.org/comission/department/catr/ttr/Preferences/UAE/index.php", /^Объединенные Арабские Эмираты$/,
    { en: "Rates of duty on goods from the United Arab Emirates: the decision and its list", ru: "Ставки пошлин на товары из Объединенных Арабских Эмиратов: решение и перечень" }],
];

const BASE: Source[] = [
  {
    id: "fts-news",
    publisher: { en: "Federal Customs Service of Russia", ru: "Федеральная таможенная служба" },
    title: { en: "News and explanations for foreign trade participants", ru: "Новости и разъяснения для участников ВЭД" },
    url: "https://customs.gov.ru/press/federal",
    rules: ["B-INV", "B-MANDATE", "M-DO"],
    homeOnly: true,
  },
  {
    id: "fsvps-news",
    publisher: { en: "Rosselkhoznadzor", ru: "Россельхознадзор" },
    title: { en: "News: restrictions on suppliers and countries, enhanced laboratory control", ru: "Новости: ограничения в отношении поставщиков и стран, усиленный лабораторный контроль" },
    url: "https://fsvps.gov.ru/news/",
    rules: ["G-VET", "G-PHYTO", "G-IMPPERMIT"],
    homeOnly: true,
  },
  {
    id: "eec-ntm",
    publisher: { en: "Eurasian Economic Commission", ru: "Евразийская экономическая комиссия" },
    title: { en: "The single list of goods under bans or restrictions", ru: "Единый перечень товаров, к которым применяются запреты или ограничения" },
    url: "https://eec.eaeunion.org/comission/department/catr/nontariff/",
    rules: ["ntm-bans", "licence-minpromtorg", "encryption", "radio", "weapons", "cites"],
  },
  {
    id: "eec-technical-regulations",
    publisher: { en: "Eurasian Economic Commission", ru: "Евразийская экономическая комиссия" },
    title: { en: "The technical regulations of the EAEU in force", ru: "Действующие технические регламенты ЕАЭС" },
    url: "https://eec.eaeunion.org/comission/department/deptexreg/tr/TR_general.php",
    rules: ["G-COC", "G-DOCONF", "G-TYPE"],
  },
  // (the acts amending Government Decree 736, on the duties on Moldova's goods, as the official portal publishes them: its
  // search by the decree's date and number, compared by its bytes; an act amending several at once names it only inside,
  // and the decree's file in the corpus is watched too)
  {
    id: "pravo-pp-736-amendments",
    publisher: { en: "Government of the Russian Federation", ru: "Правительство Российской Федерации" },
    title: { en: "Acts amending Government Decree No. 736 of 31 July 2014 (duties on goods of Moldova)", ru: "Акты о внесении изменений в постановление Правительства РФ от 31.07.2014 № 736 (пошлины на товары Молдовы)" },
    url: `http://publication.pravo.gov.ru/api/Documents?Name=${encodeURIComponent("от 31 июля 2014 г. № 736")}&PageSize=30&Index=1`,
    rules: ["O-COO-MD", "origin-fta-cis"],
    kind: "file",
  },
  // (the CIS free trade area's treaty: its card on the CIS's register, the page the corpus read it from
  // (scripts/law/sources.json), watched by its bytes beside the text in force (law:cis-fta-2011), so a change in who is
  // party to it, Moldova's above all, reaches the reviewer. What the card lists wasn't read offline. CW-10)
  {
    id: "cis-fta-2011-parties",
    publisher: { en: "CIS Executive Committee", ru: "Исполнительный комитет СНГ" },
    title: { en: "Treaty on a Free Trade Area of 18 October 2011: the states party to it", ru: "Договор о зоне свободной торговли от 18.10.2011: участники" },
    url: "https://cis.minsk.by/reestrv2/api/v1/document/3183",
    rules: ["O-COO-MD", "O-COO-TJ", "O-COO-UZ", "origin-fta-cis"],
    kind: "file",
  },
  ...FTA_PAGES.map(([cc, url, from, title]): Source => ({ id: `eec-fta-${cc.toLowerCase()}`, publisher: { en: "Eurasian Economic Commission", ru: "Евразийская экономическая комиссия" }, title, url,
    rules: [`O-COO-${cc}`, `origin-fta-${cc.toLowerCase()}`], from, until: /^Министерство экономики Республики Армения$/, files: /\/Preferences\/[^"]+\.(pdf|docx?|xlsx?)$/i })),
];

/** Where the corpus's texts are, as the server runs: the web export it serves (WEB_ROOT/law), or the repository's web/public/law. */
function lawDir(): string | undefined {
  const here = path.dirname(fileURLToPath(import.meta.url));
  return [process.env.WEB_ROOT && path.join(process.env.WEB_ROOT, "law"), path.resolve(here, "../../../web/public/law"), path.resolve(here, "../../web/public/law")]
    .find((p): p is string => !!p && fs.existsSync(p));
}

/**
 * The free trade regimes whose revision is stale: the corpus read an act the regime cites on a day after the day the
 * regime was checked against its texts (`revised`). No term is set; the corpus' own read dates say it (CW-10).
 */
export function staleRegimes(regimes: Record<string, Pick<FtaProof, "revised" | "cite">> = FTA_PROOF, dir = lawDir()) {
  const out: { regime: string; law: string; read: string; revised: string }[] = [];
  for (const [regime, p] of Object.entries(regimes)) {
    for (const law of new Set(Object.values(p.cite).flat().map((c) => c.law))) {
      const f = dir && path.join(dir, `${law}.json`);
      const read = f && fs.existsSync(f) ? (JSON.parse(fs.readFileSync(f, "utf8")) as { source: { read?: string } }).source.read : undefined;
      if (read && read > p.revised) out.push({ regime, law, read, revised: p.revised });
    }
  }
  return out;
}

/** pravo.gov.ru's data service, where an act's wordings in force are listed (scripts/law/official.py reads the same) */
export const PRAVO_API = "http://actual.pravo.gov.ru:8000/api/ebpi/";

/**
 * Every instrument whose text the corpus holds (docs/adr/0025), watched at the official source the corpus read it from
 * (scripts/law/official.py): an act on pravo.gov.ru by its list of wordings (a new wording in force is a change), an act
 * on the EAEU's legal portal by its files and the acts the portal lists as amending it. pravo.gov.ru's service answers
 * from Russia: it is read once Sila runs there. A change goes to the reviewer with the requirements that cite the
 * instrument; the corpus is then rebuilt and the rules reviewed.
 */
export function corpusSources(dir = lawDir()): Source[] {
  if (!dir) return [];
  const out: Source[] = [];
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".json")).sort()) {
    const t = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")) as { id: string; source: { url: string; official?: boolean; files?: string[] } };
    const inst = INSTRUMENT[t.id];
    if (!inst || !t.source.official) continue;
    const publisher = BODY[inst.body]?.name ?? inst.short;
    const rules = REQUIREMENTS.filter((r) => r.cite.some((c) => c.law === t.id)).map((r) => r.id);
    const u = new URL(t.source.url);
    const hash = /hash=([0-9a-f]{64})/.exec(u.hash)?.[1];
    if (u.host === "actual.pravo.gov.ru" && hash)
      out.push({ id: `law:${t.id}`, publisher, title: inst.title, url: t.source.url, rules, kind: "pravo", homeOnly: true,
        api: `${PRAVO_API}redactions/?bpa=ebpi&t=${encodeURIComponent(JSON.stringify({ hash, ttl: 0 }))}` });
    else if (u.host === "docs.eaeunion.org") out.push({ id: `law:${t.id}`, publisher, title: inst.title, url: t.source.url, rules, kind: "eaeu" });
    // (an act as the portal's publication service published it, as the Commission's site keeps it, or a CIS act as the
    // CIS's register keeps its text in force: its file, watched by its bytes)
    else if ((u.host === "publication.pravo.gov.ru" || u.host === "eec.eaeunion.org" || u.host === "cis.minsk.by") && t.source.files?.[0])
      out.push({ id: `law:${t.id}`, publisher, title: inst.title, url: t.source.files[0], rules, kind: "file" });
  }
  return out;
}

export const SOURCES: Source[] = [...BASE, ...corpusSources()];
