import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { Bi } from "../../../web/src/lib/i18n";
import { BODY, INSTRUMENT } from "@core/law";
import { REQUIREMENTS } from "@core/regulation";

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
};

const BASE: Source[] = [
  {
    id: "fts-news",
    publisher: { en: "Federal Customs Service of Russia", ar: "Federal Customs Service of Russia", ru: "Федеральная таможенная служба" },
    title: { en: "News and explanations for foreign trade participants", ar: "News and explanations for foreign trade participants", ru: "Новости и разъяснения для участников ВЭД" },
    url: "https://customs.gov.ru/press/federal",
    rules: ["B-INV", "B-MANDATE", "M-DO"],
    homeOnly: true,
  },
  {
    id: "fsvps-news",
    publisher: { en: "Rosselkhoznadzor", ar: "Rosselkhoznadzor", ru: "Россельхознадзор" },
    title: { en: "News: restrictions on suppliers and countries, enhanced laboratory control", ar: "News: restrictions on suppliers and countries, enhanced laboratory control", ru: "Новости: ограничения в отношении поставщиков и стран, усиленный лабораторный контроль" },
    url: "https://fsvps.gov.ru/news/",
    rules: ["G-VET", "G-PHYTO", "G-IMPPERMIT"],
    homeOnly: true,
  },
  {
    id: "eec-ntm",
    publisher: { en: "Eurasian Economic Commission", ar: "Eurasian Economic Commission", ru: "Евразийская экономическая комиссия" },
    title: { en: "The single list of goods under bans or restrictions", ar: "The single list of goods under bans or restrictions", ru: "Единый перечень товаров, к которым применяются запреты или ограничения" },
    url: "https://eec.eaeunion.org/comission/department/catr/nontariff/",
    rules: ["ntm-bans", "licence-minpromtorg", "encryption", "radio", "weapons", "cites"],
  },
  {
    id: "eec-technical-regulations",
    publisher: { en: "Eurasian Economic Commission", ar: "Eurasian Economic Commission", ru: "Евразийская экономическая комиссия" },
    title: { en: "The technical regulations of the EAEU in force", ar: "The technical regulations of the EAEU in force", ru: "Действующие технические регламенты ЕАЭС" },
    url: "https://eec.eaeunion.org/comission/department/deptexreg/tr/TR_general.php",
    rules: ["G-COC", "G-DOCONF", "G-TYPE"],
  },
];

/** Where the corpus's texts are, as the server runs: the web export it serves (WEB_ROOT/law), or the repository's web/public/law. */
function lawDir(): string | undefined {
  const here = path.dirname(fileURLToPath(import.meta.url));
  return [process.env.WEB_ROOT && path.join(process.env.WEB_ROOT, "law"), path.resolve(here, "../../../web/public/law"), path.resolve(here, "../../web/public/law")]
    .find((p): p is string => !!p && fs.existsSync(p));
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
    const t = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")) as { id: string; source: { url: string; official?: boolean } };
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
  }
  return out;
}

export const SOURCES: Source[] = [...BASE, ...corpusSources()];
