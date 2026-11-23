import { spellOut } from "./spell";
import type { Bi } from "../i18n";
import type { Goods } from "./types";
import { listIn, ruOf } from "../i18n";
import { RU_BODIES, RU_INSTRUMENTS, type RuBodyId } from "./law-ru";

// Sila's regulatory corpus (docs/adr/0025): the bodies that take part in an import into Russia, the instruments they act
// under (Russia's and the EAEU's, law-ru.ts, and the international rules a trade adopts), and how a rule cites them. The texts themselves, article by article as their publishers print them, are in
// web/public/law/<instrument>.json (built by scripts/law/build.py from the sources named here, watched for changes by the
// regulation watcher); the rules that read a file (requirements.ts, agency.ts, engine.ts) cite them with `cite()`.
//
// Nothing here is a summary of what a law says: each instrument is named as its publisher names it, with where its text
// comes from. Where Sila holds no text (a standard sold by its publisher, a rulebook under licence, a page that answers only
// from Russia, a law not yet obtained), the instrument is listed for what cites it, marked as such, and no rule says more
// than its source does.

const b = (en: string, ar: string, ru?: string): Bi => ({ en, ar, ru });

// ------------------------------------------------------------------ the bodies

export type BodyId =
  // the international bodies, and a government body Sila has no scheme for
  | "icc" | "uncitral" | "dcsa" | "wco" | "un" | "other"
  // Russia's and the EAEU's (law-ru.ts)
  | RuBodyId;

export type Body = {
  id: BodyId;
  name: Bi;
  /** the initials it goes by, where it has them */
  abbr?: string;
  /** the name it goes by on a file and in a list of approvals, where shorter than its full name */
  short?: Bi;
  /** the kind of goods its approval marks a file's goods as (its departments take their authority's unless they set one) */
  goods?: Goods;
  parent?: BodyId;
  /** Sila's numbers for it in the tariff's requirements: a line whose goods come under it carries them */
  codes?: number[];
  /** what it does in an import, in one line */
  role: Bi;
  /** the systems it decides in (Sila records its decisions with their reference) */
  systems?: Bi[];
  site?: string;
};

const body = (id: BodyId, name: Bi, role: Bi, x: Partial<Body> = {}): Body => ({ id, name, role, ...x });

export const BODIES: Body[] = [
  // the international bodies whose rules an import into Russia follows, by contract or by treaty
  body("icc", b("International Chamber of Commerce", "غرفة التجارة الدولية", "Международная торговая палата"), b("Trade rules parties adopt by contract: Incoterms, UCP, URC and their electronic supplements.", "قواعد تجارية يعتمدها الأطراف بالعقد: إنكوترمز وUCP وURC وملاحقها الإلكترونية.", "Торговые правила, которые стороны применяют по договору: Инкотермс, UCP, URC и их электронные дополнения."), { abbr: "ICC" }),
  body("uncitral", b("United Nations Commission on International Trade Law", "لجنة الأمم المتحدة للقانون التجاري الدولي", "Комиссия ООН по праву международной торговли"), b("Model laws on electronic commerce and transferable records.", "القوانين النموذجية للتجارة الإلكترونية والسجلات القابلة للتحويل.", "Типовые законы об электронной торговле и электронных передаваемых записях."), { abbr: "UNCITRAL" }),
  body("dcsa", b("Digital Container Shipping Association", "رابطة الشحن الرقمي بالحاويات", "Digital Container Shipping Association"), b("Open standards for the electronic bill of lading and its transfer between platforms.", "معايير مفتوحة لسند الشحن الإلكتروني ونقله بين المنصات.", "Открытые стандарты электронного коносамента и его передачи между платформами."), { abbr: "DCSA" }),
  body("wco", b("World Customs Organization", "منظمة الجمارك العالمية", "Всемирная таможенная организация"), b("The Harmonized System and the customs data model.", "النظام المنسق ونموذج البيانات الجمركية.", "Гармонизированная система и модель таможенных данных."), { abbr: "WCO" }),
  body("un", b("United Nations", "الأمم المتحدة", "Организация Объединенных Наций"), b("Conventions on carriage of goods and on chemicals and wastes.", "اتفاقيات نقل البضائع والمواد الكيميائية والنفايات.", "Конвенции о перевозке грузов, химических веществах и отходах."), { abbr: "UN" }),
  // a body the tariff marks a line for that Sila has no desk or scheme for
  body("other", b("Another government agency", "جهة حكومية أخرى", "Другой государственный орган"), b("Goods the tariff marks for another agency's release, or as prohibited.", "سلع يحدد التعريف الجمركي إفراجها من جهة أخرى، أو يحظرها.", "Товары, которые тариф отмечает для выпуска другим органом или как запрещенные."), {}),
  // the bodies that take part in an import into Russia (law-ru.ts)
  ...RU_BODIES,
];

export const BODY: Record<BodyId, Body> = Object.fromEntries(BODIES.map((x) => [x.id, x])) as Record<BodyId, Body>;
/** The body a tariff line's agency number stands for. */
export const BODY_BY_CODE: Record<number, BodyId> = Object.fromEntries(BODIES.flatMap((x) => (x.codes ?? []).map((n) => [n, x.id]))) as Record<number, BodyId>;
/**
 * The legal body an agency is on Sila: the body behind the tariff's agency numbers it answers for. Everything an agency
 * does here follows from that body's scheme, never from the record's own id.
 */
export const bodyOf = (o?: { id: string; agencies?: number[] }): string => o?.agencies?.map((n) => BODY_BY_CODE[n]).find((x) => !!x && x !== "other") ?? o?.id ?? "";
/** The kind of goods an agency number's approval marks a file's goods as: its body's, else its authority's. */
export const goodsOfNumber = (n: number): Goods | undefined => { const id = BODY_BY_CODE[n]; return id ? BODY[id].goods ?? BODY[authorityOf(id) as BodyId]?.goods : undefined; };
/** A tariff line's agencies make it food: the food authority's approval (goods "food" in the corpus). */
export const isFoodBy = (agencies: number[]) => agencies.some((n) => goodsOfNumber(n) === "food");
/** The authority a body belongs to: the EAEU for the Eurasian Economic Commission, the body itself otherwise. */
export const authorityOf = (id: string): string => BODY[id as BodyId]?.parent ?? id;
/** The authority an agency on Sila is (bodyOf, then authorityOf). */
export const authority = (o?: { id: string; agencies?: number[] }) => authorityOf(bodyOf(o));
/** The tariff's agency numbers for an authority: its own and its departments'. */
export const numbersOf = (id: string) => [...(BODY[id as BodyId]?.codes ?? []), ...BODIES.filter((x) => x.parent === id).flatMap((x) => x.codes ?? [])];
/**
 * The bodies that control the goods at the border before customs releases them, each a desk on Sila, with the tariff's
 * numbers its desk answers for (docs/build/STAGE-B-PLAN.md §2): Россельхознадзор's veterinary and quarantine
 * phytosanitary control (Решения КТС № 317, 318) and Роспотребнадзор's sanitary and epidemiological control (Решение КТС
 * № 299). Every other body the lists name acts through the trader's file: a permit, a licence, a registration or a
 * document of conformity the importer brings, or a ban.
 */
export const DESKS: Record<string, number[]> = { "ru-rsn": [1, 2, 3, 13, 14], "ru-rpn": [4] };
/** The bodies Sila can put on the platform as agencies: the desks. */
export const AGENCY_BODIES = BODIES.filter((x) => !!DESKS[x.id]);
/** The authorities the tariff's agency numbers stand for, each once. */
export const authoritiesOf = (numbers: number[]) => [...new Set(numbers.map((n) => BODY_BY_CODE[n]).filter((x): x is BodyId => !!x).map(authorityOf))];

/** The name a body goes by on a file: its short name, else its initials. */
export const bodyShort = (id: BodyId): Bi => { const x = BODY[id]; return x.short ?? (x.abbr ? b(x.abbr, x.name.ar) : x.name); };
/**
 * A body named in full, its initials in brackets after: "Eurasian Economic Commission (EEC)"; a department after its
 * authority, so named in full too.
 */
export const bodyName = (id: BodyId): Bi => {
  const x = BODY[id];
  const p = x.parent ? BODY[x.parent] : undefined;
  if (p?.abbr && x.name.en.startsWith(`${p.abbr}, `)) return b(`${p.name.en} (${p.abbr}), ${x.name.en.slice(p.abbr.length + 2)}`, x.name.ar, `${ruOf(p.name)} (${p.abbr}), ${ruOf(x.name).slice(p.abbr.length + 2)}`);
  return x.abbr ? b(`${x.name.en} (${x.abbr})`, x.name.ar, `${ruOf(x.name)} (${x.abbr})`) : x.name;
};

// ------------------------------------------------------------------ the instruments

/**
 * `text`: what the corpus holds of it. "full": every article, verbatim, in web/public/law/<id>.json; "partial": the
 * articles its source page prints; "reference": no text (a standard or rulebook its publisher sells, a source that answers
 * only from Russia, a text not yet obtained), cited for what it is.
 */
export type Instrument = {
  id: string;
  body: BodyId;
  kind: "law" | "agreement" | "regulation" | "decision" | "list" | "guideline" | "technical-regulation" | "standard" | "rules" | "model-law" | "convention" | "instruction" | "service" | "data";
  title: Bi;
  /** how a citation names it: "ТК ЕАЭС" */
  short: Bi;
  issued?: string;
  status: "in-force" | "superseded" | "unverified";
  text: "full" | "partial" | "reference";
  /** where its text, or the page that describes it, is published */
  source: string;
  /** the text answers only from Russia (Sila reads it from where it runs there) */
  homeOnly?: true;
  /** where the corpus's knowledge of it comes from, when not from its text */
  via?: Bi;
  note?: Bi;
  /** a Russian or an EAEU act (law-ru.ts): its text in Russian, its provisions numbered as Russian acts number them */
  jurisdiction?: "eaeu" | "ru";
};

const inst = (id: string, body: BodyId, kind: Instrument["kind"], title: Bi, short: Bi, source: string, x: Partial<Instrument> = {}): Instrument =>
  ({ id, body, kind, title, short, source, status: "in-force", text: "full", ...x });

export const INSTRUMENTS: Instrument[] = [
  // ---------------------------------------------------------------- the international rules and conventions
  inst("wco-hs-2022", "wco", "convention", b("The Harmonized Commodity Description and Coding System, 2022 edition", "النظام المنسق لتصنيف وتبويب السلع، إصدار 2022", "Гармонизированная система описания и кодирования товаров, редакция 2022 г."), b("HS 2022", "النظام المنسق 2022", "ГС 2022"),
    "https://www.wcoomd.org/en/topics/nomenclature/instrument-and-tools/hs-nomenclature-2022-edition/hs-nomenclature-2022-edition.aspx", { issued: "2022-01-01", text: "reference",
      via: b("Held by Sila as data: the names of its headings, groups and subheadings", "يحتفظ بها صلة كبيانات: أسماء البنود والمجموعات والبنود الفرعية", "Хранится в Sila как данные: наименования ее товарных позиций, групп и субпозиций") }),
  inst("hague-1924", "un", "convention", b("International Convention for the Unification of Certain Rules of Law relating to Bills of Lading (Hague Rules, 1924)", "الاتفاقية الدولية لتوحيد بعض القواعد المتعلقة بسندات الشحن (قواعد لاهاي 1924)", "Международная конвенция об унификации некоторых правил о коносаменте (Гаагские правила, 1924)"), b("Hague Rules", "قواعد لاهاي", "Гаагские правила"),
    "https://treaties.un.org", { text: "reference", via: b("Russia's Merchant Shipping Code follows these rules as amended by the Visby Protocol; text not yet in the corpus", "Russia's Merchant Shipping Code follows these rules as amended by the Visby Protocol; text not yet in the corpus", "Кодекс торгового мореплавания РФ следует этим правилам в редакции Висбийского протокола; текст еще не включен в корпус") }),
  inst("uncitral-mletr", "uncitral", "model-law", b("UNCITRAL Model Law on Electronic Transferable Records (2017)", "القانون النموذجي للسجلات الإلكترونية القابلة للتحويل (2017)", "Типовой закон ЮНСИТРАЛ об электронных передаваемых записях (2017)"), b("UNCITRAL MLETR", "القانون النموذجي للسجلات القابلة للتحويل", "Типовой закон ЮНСИТРАЛ (MLETR)"),
    "https://uncitral.un.org/en/texts/ecommerce/modellaw/electronic_transferable_records", { text: "reference", via: b("Not enacted in Russia; the standard eBL platforms are built to", "Not enacted in Russia; the standard eBL platforms are built to", "В России не принят; по нему строятся стандартные платформы электронного коносамента") }),
  inst("dcsa-ebl", "dcsa", "standard", b("DCSA electronic bill of lading standard and the Platform Interoperability (PINT) API", "معيار سند الشحن الإلكتروني وواجهة التشغيل البيني بين المنصات (PINT) من DCSA", "Стандарт электронного коносамента DCSA и API взаимодействия платформ (PINT)"), b("DCSA eBL / PINT", "معيار رابطة الشحن الرقمي بالحاويات (DCSA)", "DCSA eBL / PINT"),
    "https://dcsa.org/standards/bill-of-lading", { text: "reference" }),
  inst("icc-ucp600", "icc", "rules", b("ICC Uniform Customs and Practice for Documentary Credits (UCP 600) and eUCP v2.1", "الأصول والأعراف الموحدة للاعتمادات المستندية (UCP 600) وملحقها الإلكتروني eUCP", "Унифицированные правила и обычаи для документарных аккредитивов МТП (UCP 600) и eUCP v2.1"), b("UCP 600", "UCP 600"),
    "https://iccwbo.org", { text: "reference", via: b("ICC rulebook, applies when the credit incorporates it", "قواعد غرفة التجارة الدولية، تسري إذا أحال إليها الاعتماد", "Свод правил МТП; применяется, если аккредитив на него ссылается") }),
  inst("icc-urc522", "icc", "rules", b("ICC Uniform Rules for Collections (URC 522) and eURC", "القواعد الموحدة للتحصيل المستندي (URC 522) وملحقها الإلكتروني", "Унифицированные правила по инкассо МТП (URC 522) и eURC"), b("URC 522", "URC 522"),
    "https://iccwbo.org", { text: "reference", via: b("ICC rulebook, applies when the collection instruction incorporates it", "قواعد غرفة التجارة الدولية، تسري إذا أحالت إليها تعليمات التحصيل", "Свод правил МТП; применяется, если инкассовое поручение на него ссылается") }),
  inst("icc-incoterms-2020", "icc", "rules", b("Incoterms® 2020", "قواعد إنكوترمز 2020", "Инкотермс® 2020"), b("Incoterms 2020", "إنكوترمز 2020", "Инкотермс 2020"), "https://iccwbo.org", { text: "reference" }),
  inst("stockholm-2001", "un", "convention", b("Stockholm Convention on Persistent Organic Pollutants (2001)", "اتفاقية استكهولم بشأن الملوثات العضوية الثابتة (2001)", "Стокгольмская конвенция о стойких органических загрязнителях (2001)"), b("Stockholm Convention", "اتفاقية استكهولم", "Стокгольмская конвенция"),
    "https://www.pops.int", { issued: "2001-05-22", text: "reference", via: b("Russia is a party; text not yet in the corpus", "Russia is a party; text not yet in the corpus", "Россия — участник; текст еще не включен в корпус") }),
  inst("rotterdam-1998", "un", "convention", b("Rotterdam Convention on the Prior Informed Consent Procedure for Certain Hazardous Chemicals and Pesticides in International Trade (1998)", "اتفاقية روتردام بشأن إجراء الموافقة المسبقة عن علم على مواد كيميائية ومبيدات آفات معينة خطرة متداولة في التجارة الدولية (1998)", "Роттердамская конвенция о процедуре предварительного обоснованного согласия в отношении отдельных опасных химических веществ и пестицидов в международной торговле (1998)"), b("Rotterdam Convention", "اتفاقية روتردام", "Роттердамская конвенция"),
    "https://www.pic.int", { issued: "1998-09-10", text: "reference", via: b("Russia is a party; text not yet in the corpus", "Russia is a party; text not yet in the corpus", "Россия — участник; текст еще не включен в корпус") }),
  inst("cites-1973", "un", "convention", b("Convention on International Trade in Endangered Species of Wild Fauna and Flora (CITES, 1973)", "اتفاقية الاتجار الدولي بأنواع الحيوانات والنباتات البرية المهددة بالانقراض (سايتس، 1973)", "Конвенция о международной торговле видами дикой фауны и флоры, находящимися под угрозой исчезновения (СИТЕС, 1973)"), b("CITES", "اتفاقية سايتس", "СИТЕС"),
    "https://cites.org/eng/disc/text.php", { issued: "1973-03-03", text: "reference", via: b("CITES Secretariat; text not yet in the corpus", "أمانة اتفاقية سايتس؛ النص لم يُضَف إلى السجل بعد", "Секретариат СИТЕС; текста в корпусе пока нет"),
      note: b("Russia is a party; Rosprirodnadzor issues its permits and certificates.", "Russia is a party; Rosprirodnadzor issues its permits and certificates.", "Россия — участник; разрешения и сертификаты выдает Росприроднадзор.") }),
  // the instruments a Russian import runs under (law-ru.ts)
  ...RU_INSTRUMENTS,
];

export const INSTRUMENT: Record<string, Instrument> = Object.fromEntries(INSTRUMENTS.map((x) => [x.id, x]));
/** The bodies whose international rules any import follows, wherever it lands (the HS, the ICC's rules, UNCITRAL, the UN
 * conventions, the eBL standard). */
const INTERNATIONAL: BodyId[] = ["icc", "uncitral", "dcsa", "wco", "un"];
/** The instruments an import into Russia runs under: Russia's and the EAEU's, and the international rules. */
export const HOME_INSTRUMENTS: Instrument[] = INSTRUMENTS.filter((i) => !!i.jurisdiction || INTERNATIONAL.includes(i.body));
/** The bodies that take part in an import into Russia (law-ru.ts). */
export const HOME_BODIES: Body[] = RU_BODIES;

// ------------------------------------------------------------------ citing

/**
 * A citation: an instrument, and the article in it (its id in the corpus: "34", "D2" for the issuing decree's, "R12" for
 * the regulation's), and the numbered item inside the article where the rule rests on one ("2.12": Art. 2, item 12).
 */
export type Cite = { law: string; art?: string; item?: string };
export const cite = (law: string, ...arts: string[]): Cite[] =>
  (arts.length ? arts.map((a) => { const [art, item] = a.split("."); return item ? { law, art, item } : { law, art }; }) : [{ law }]);

/** What an instrument's provisions are called: articles, a list's items, a guideline's sections. */
const unitOf = (law?: string): "art" | "item" | "sec" => { const k = law ? INSTRUMENT[law]?.kind : undefined; return k === "list" ? "item" : k === "guideline" ? "sec" : "art"; };

/** How a provision is named: "ст. 108" (a Russian or EAEU act, as Russian practice names it), "Art. 14" (a convention or rulebook), "item 12", "§3". */
export function articleName(art: string, law?: string): Bi {
  if (law && INSTRUMENT[law]?.jurisdiction) return ruArticleName(art, law);
  const u = unitOf(law);
  if (u === "item") return b(`item ${art}`, `البند ${art}`, `п. ${art}`);
  if (u === "sec") return b(`§${art}`, `القسم ${art}`, `§${art}`);
  if (art === "annex") return b("the attached table", "الجدول المرفق", "прилагаемая таблица");
  const m = /^(\d+)$/.exec(art);
  if (!m) return b(art, art, art);
  return b(`Art. ${m[1]}`, `المادة ${m[1]}`, `ст. ${m[1]}`);
}

/**
 * A provision of a Russian or EAEU act named as Russian practice names it (segment_ru.py gives the ids): "Art. 24.1"
 * ("ст. 24.1"), a decision's own point ("п. 3 решения"), an annex's point ("приложение 8, п. 34"), an annex to an annex
 * ("приложение 8, приложение 1, п. 5").
 */
function ruArticleName(art: string, law: string): Bi {
  // (Russian law is cited in Russian only: the platform speaks Russian, and the act's own numbering is its name)
  const label = ruArticleLabel(art, INSTRUMENT[law]?.kind !== "law" && INSTRUMENT[law]?.kind !== "agreement");
  return { en: label, ar: label, ru: label };
}
function ruArticleLabel(art: string, decision: boolean): string {
  const num = (x: string) => x.split("-").join(".");
  let m = /^(\d+(?:-\d+)?)$/.exec(art);
  if (m) return `ст. ${num(m[1])}`;
  m = /^D(\d+(?:-\d+)*)$/.exec(art);
  if (m) return decision ? `п. ${num(m[1])} решения` : `ст. ${num(m[1])} договора о введении`;
  m = /^A(\d+)(?:_(\d+))?(?:-(\d+(?:-\d+)*))?$/.exec(art);
  if (m) return `приложение ${m[1]}${m[2] ? `, приложение ${m[2]} к нему` : ""}${m[3] ? `, п. ${num(m[3])}` : ""}`;
  // (a chapter of an annex held whole, where its points are numbered afresh in each: "приложение 4, гл. 36")
  m = /^A(\d+)(?:_(\d+))?-g(\d+)$/.exec(art);
  if (m) return `приложение ${m[1]}${m[2] ? `, приложение ${m[2]} к нему` : ""}, гл. ${m[3]}`;
  return art;
}

/** Citations in words, the provisions of one instrument joined: "ТК ЕАЭС, ст. 108, 109". */
export function citeText(cs: Cite[]): Bi {
  const by = new Map<string, string[]>();
  for (const c of cs) by.set(c.law, [...new Set([...(by.get(c.law) ?? []), ...(c.art ? [c.item ? `${c.art}(${c.item})` : c.art] : [])])]);
  const parts = [...by].map(([law, arts]) => {
    const i = INSTRUMENT[law];
    const s = i?.short ? b(spellOut(i.short.en), i.short.ar, i.short.ru) : b(law, law);
    if (!arts.length) return s;
    const u = unitOf(law);
    const plain = arts.every((a) => /^\d+(\(\d+\))?$/.test(a));
    const list = u === "item" ? b(`item ${listIn(arts, "en", { and: false })}`, `البند ${listIn(arts, "ar", { and: false })}`, `п. ${listIn(arts, "ru", { and: false })}`)
      : u === "sec" ? b(listIn(arts.map((a) => `§${a}`), "en", { and: false }), listIn(arts.map((a) => `القسم ${a}`), "ar", { and: false }), listIn(arts.map((a) => `§${a}`), "ru", { and: false }))
        : plain ? b(`Art. ${listIn(arts, "en", { and: false })}`, `المادة ${listIn(arts, "ar", { and: false })}`, `ст. ${listIn(arts, "ru", { and: false })}`)
          : { en: listIn(arts.map((a) => articleName(a, law).en), "en", { and: false }), ar: listIn(arts.map((a) => articleName(a, law).ar), "ar", { and: false }), ru: listIn(arts.map((a) => ruOf(articleName(a, law))), "ru", { and: false }) };
    return b(`${s.en}, ${list.en}`, `${s.ar}، ${list.ar}`, `${ruOf(s)}, ${ruOf(list)}`);
  });
  return { en: parts.map((p) => p.en).join("; "), ar: parts.map((p) => p.ar).join("؛ "), ru: parts.map((p) => ruOf(p)).join("; ") };
}

/** The corpus file an instrument's text is in, for the screens that show an article (none for a reference). */
export const lawFile = (law: string) => (INSTRUMENT[law] && INSTRUMENT[law].text !== "reference" ? `/law/${law}.json` : undefined);

/** One instrument's text as the corpus holds it (web/public/law/<id>.json). */
export type LawText = {
  id: string;
  source: { url: string; lang: "ar" | "en" | "ru"; official: boolean; sha256: string; read: string; note?: string };
  heading?: Bi;
  /** `blank`: the publisher prints the article's number with no text (repealed, or not published) */
  provisions: { id: string; marker: string; chapter?: string; text: Partial<Bi>; blank?: true }[];
};

/** A government party on Sila named as its body is ("Federal Service for Veterinary and Phytosanitary Surveillance"), any other by its own name. */
export const govName = (o: { id: string; name: Bi }): Bi => (o.id in BODY ? bodyName(o.id as BodyId) : o.name);
