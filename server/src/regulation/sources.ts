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
// Kuwait's tariff itself (the agencies, duty and restrictions on each line, which most goods rules read) and PAI's
// conformity list are data, refreshed with `npm run ref:tariff` and imported as a new tariff version.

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
  /** the publisher's site answers only from Kuwait: read once Sila runs there (or through a mirror) */
  kuwaitOnly?: boolean;
};

const BASE: Source[] = [
  {
    id: "kgac-circulars",
    publisher: { en: "General Administration of Customs", ar: "Federal Customs Service of Russia", ru: "Главное таможенное управление" },
    title: { en: "Customs circulars and instructions", ar: "التعاميم والتعليمات الجمركية", ru: "Таможенные циркуляры и инструкции" },
    url: "https://www.customs.gov.kw/CustomAnnouncement",
    rules: ["M-DO", "M-AWB", "M-CMR"],
    kuwaitOnly: true,
    // the table of circulars: its column headings end with the number; the page's side links follow it
    from: /^موضوع المستند الجمركي · النوع · التاريخ · الرقم$/,
    until: /^النظام الجمركي$/,
  },
  {
    id: "kpa-shipping-agents",
    publisher: { en: "Kuwait Ports Authority", ar: "مؤسسة الموانئ الكويتية", ru: "Управление портов Кувейта" },
    title: { en: "Shipping agent process and approved agents", ar: "إجراءات الوكيل الملاحي والوكلاء المعتمدون", ru: "Порядок работы морских агентов и утвержденные агенты" },
    url: "https://www.kpa.gov.kw/en/services/shipping-agent-process/",
    rules: ["M-DO"],
    from: /^Shipping Agent Process$/,
    until: /^The Official Kuwait Ports Authority App$/,
  },
  {
    id: "pafn-procedures",
    publisher: { en: "Public Authority for Food and Nutrition", ar: "الهيئة العامة للغذاء والتغذية", ru: "Государственное управление по продовольствию и питанию" },
    title: { en: "Procedures manual: what imported food needs", ar: "دليل الإجراءات: ما تحتاجه الأغذية المستوردة", ru: "Руководство по процедурам: что нужно для импортного продовольствия" },
    url: "https://www.pafn.gov.kw/AR/ProceduresManual",
    rules: ["G-HALAL"],
    from: /^دليل الإجراءات$/,
    // the footer's social media heading, spelt either way
    until: /^(Social Media|التواصل الاجتماع[يى])$/,
  },
  {
    id: "pafn-news",
    publisher: { en: "Public Authority for Food and Nutrition", ar: "الهيئة العامة للغذاء والتغذية", ru: "Государственное управление по продовольствию и питанию" },
    title: { en: "News: food warnings, precautionary recalls and bans", ar: "الأخبار: التحذيرات الغذائية والسحب الاحترازي والحظر", ru: "Новости: предупреждения о продуктах, превентивные отзывы и запреты" },
    url: "https://www.pafn.gov.kw/AR/News",
    rules: ["G-HEALTH"],
    // the list runs from the search box's clear button to the footer's social media heading
    from: /^مسح$/,
    until: /^التواصل الاجتماع[يى]$/,
  },
  {
    id: "ita-kuwait-import",
    publisher: { en: "US International Trade Administration", ar: "إدارة التجارة الدولية الأمريكية", ru: "Администрация международной торговли США" },
    title: { en: "Kuwait: import requirements and documentation", ar: "الكويت: متطلبات الاستيراد ومستنداته", ru: "Кувейт: требования к импорту и документы" },
    url: "https://www.trade.gov/country-commercial-guides/kuwait-import-requirements-and-documentation",
    rules: ["B-INV", "B-PL", "B-MANDATE", "O-COO", "M-BL"],
    from: /^Select Country Guide$/,
    until: /^Global Business Navigator Chatbot/,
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
