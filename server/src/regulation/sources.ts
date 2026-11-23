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
  /** a page read as text (the default), or a document compared by its bytes */
  kind?: "page" | "file";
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
  },
  {
    id: "fsvps-news",
    publisher: { en: "Rosselkhoznadzor", ar: "Rosselkhoznadzor", ru: "Россельхознадзор" },
    title: { en: "News: restrictions on suppliers and countries, enhanced laboratory control", ar: "News: restrictions on suppliers and countries, enhanced laboratory control", ru: "Новости: ограничения в отношении поставщиков и стран, усиленный лабораторный контроль" },
    url: "https://fsvps.gov.ru/news/",
    rules: ["G-VET", "G-PHYTO", "G-IMPPERMIT"],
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

/** The law publishers whose pages the corpus reads, and where on each the instrument's text runs. */
const LAW_PAGES: Record<string, { from: RegExp; until: RegExp }> = {
  "naserlawyer.com": { from: /^Facebook X Email LinkedIn WhatsApp$/, until: /^Facebook X Email LinkedIn WhatsApp$/ },
  // the law office of Mesfer Ayedh: from its "Download PDF" link to the note that its site works through its app
  "mesferlaw.com": { from: /^Download PDF$/, until: /^الموقع متاح حاليا خلال التطبيق فقط$/ },
};

/**
 * Every instrument whose text the corpus holds (docs/adr/0025), watched where the corpus read it: a law publisher's page
 * where its text runs (LAW_PAGES: the lines scripts/law/build.py reads its articles from), anything else by its bytes. A change goes
 * to the reviewer with the requirements that cite the instrument; the corpus is then rebuilt and the rules reviewed.
 */
export function corpusSources(dir = lawDir()): Source[] {
  if (!dir) return [];
  const out: Source[] = [];
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".json")).sort()) {
    const t = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")) as { id: string; source: { url: string }; translations?: { url: string }[] };
    const inst = INSTRUMENT[t.id];
    if (!inst) continue;
    const publisher = BODY[inst.body]?.name ?? inst.short;
    const rules = REQUIREMENTS.filter((r) => r.cite.some((c) => c.law === t.id)).map((r) => r.id);
    for (const [i, u] of [t.source.url, ...(t.translations ?? []).map((x) => x.url)].entries()) {
      const marks = !/\.pdf($|\?)/i.test(u) ? LAW_PAGES[new URL(u).host] : undefined;
      out.push({ id: `law:${t.id}${i ? `:${i}` : ""}`, publisher, title: inst.title, url: u, rules, ...(marks ?? { kind: "file" as const }) });
    }
  }
  return out;
}

export const SOURCES: Source[] = [...BASE, ...corpusSources()];
