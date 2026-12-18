import { spellOut } from "../spell";
import type { Bi } from "../../i18n";
import { type BodyId, type Cite, cite, INSTRUMENT } from "../law";
import { type DocType, type Goods, type Milestone, type Mode, PURPOSES, type Purpose, type RuleOwner } from "../types";
import { ALCOHOL, ALCOHOL_MARKED, ALCOHOL_PRODUCTS, EMBARGO, EMBARGO_COUNTRIES, EMBARGO_TO, FISH_SEAFOOD, KP_ARMS, KP_BAN, KP_BAN_NAMED, MEDICINES, PET_FOOD_RETAIL, RECYCLING_FEE_CODES, ROAD_VEHICLES, TOBACCO, STURGEON, TYPE_APPROVED, UA_BAN, UA_BAN_EXCEPT, UA_BAN_NAMED, UNFRIENDLY_COUNTRIES } from "./lists";
import { MARKED } from "./marking";
import type { Trigger } from "./trigger";

// initials of a body spelled out the first time a text uses them (spell.ts)

// What the law requires of an import into Russia, as data (docs/adr/0025, regulation/README.md): the one place Sila's
// regulatory requirements live. Each requirement says what brings it in (the trigger: the bodies a ТН ВЭД line comes
// under by the EAEU's and Russia's lists, the technical regulations' conformity document, its code, and what the file
// says of origin and mode), what it asks for (a document, an approval, an inspection, a ban), who gives it and when, what
// follows when it isn't met, and the articles it rests on.
//
// Each line of the tariff carries the marks of the bodies whose lists name its goods (scripts/tariff/ru/ru_marks.py:
// the veterinary list of Решение КТС № 317, the phytosanitary list of № 318, the state registration list of № 299, the
// sections of the Unified list of goods under bans and restrictions, Решение Коллегии ЕЭК № 30), and the conformity
// document the technical regulations ask (Rosstandart's list). A requirement fires on the lines its body's mark is on.
//
// A requirement a party answers with a document on the file carries `ask`: the checklist rule it puts on every file it
// fits (regulation/checklist.ts builds the rules from these; several requirements answered by one document share a
// rule). One whose condition sits on a list the body keeps and Sila doesn't hold (the countries affected by a disease,
// the species CITES lists) says so in `onList`: the body applies it, Sila shows it. Nothing here decides for an agency:
// where the decision is the agency's (an approval, a release), the requirement says so and Sila records the decision
// with the agency's reference.
//
// `basis` says how firmly the corpus backs it: "text" (the article is in the corpus), "list" (an official list Sila holds:
// the marks the lists set on the tariff's lines), "service" (the body's own service page), "secondary" (a reliable
// secondary source, named in the instrument: Rosstandart's conformity list), "practice" (the trade's workflow as Sila's
// research found it; its `ask.source` says where from).
// A screen shows the citation in every case.

export type { Trigger } from "./trigger";

/** The checklist rule a requirement asks: whose document it is and when it is due, how the file names it. */
export type Ask = {
  /** the rule's id: stable, the database and the files' items carry it */
  rule: string;
  owner: RuleOwner;
  due: Milestone;
  note: Bi;
  /** a more specific name than the document's own, where the requirement gives one */
  label?: Bi;
  /** a document no rule requires that helps the goods through: what having it gets the importer */
  optional?: Bi;
  /** the types of goods that stand in for the tariff lines until the file's codes are known */
  goods?: Goods[];
  /** where the rule comes from, when not from the citations (a practice rule) */
  source?: Bi;
  /** the body that issues the document, for a permit or approval (the item names it, whatever line brought it in) */
  issuer?: BodyId;
  /** the carriages the document is asked for on Sila under, where not every one */
  modes?: Mode[];
};

export type Requirement = {
  id: string;
  body: BodyId;
  when: Trigger;
  kind: "licence" | "registration" | "approval" | "document" | "inspection" | "sampling" | "prohibition" | "hold" | "origin";
  /** what it asks for, as the law puts it */
  what: Bi;
  /** the document on Sila's checklist that answers it, where one does */
  doc?: DocType;
  /** who gives it */
  by?: "exporter" | "importer" | "broker" | "carrier" | "agency" | "customs";
  /** when it is due */
  stage: "before-import" | "before-shipment" | "with-documents" | "on-arrival" | "before-release" | "after-release";
  /** what follows when it isn't met, and where that is written */
  unmet?: { what: Bi; cite: Cite[] };
  cite: Cite[];
  basis: "text" | "list" | "service" | "secondary" | "practice";
  /** the checklist rule that asks for its document */
  ask?: Ask;
  /** the body may lift it for some goods, on the risk it judges, by its own decision: the article that lets it */
  waivable?: Cite[];
  /** it applies where a list the body keeps names the goods or their origin: the body applies it, Sila can't tell */
  onList?: Bi;
  /** the paper that meets it, as the goods search names it, where its kind alone would mislead: encryption goods come in
   * under a notification far more often than under a licence (manual run 02, Wi-Fi routers) */
  paper?: Bi;
  /** a prohibition on goods more than this many years past the year of manufacture the invoice gives (Line.year),
   * counted to the year the goods arrive: Sila decides it once the year is on the invoice */
  /** the last day the instrument sets it for: past it, it stands, flagged until an extension is checked (the owner, RC-02) */
  until?: string;
  /** a prohibition the goods' code and country don't settle (its list names the goods by their name too, or it spares
   * named goods or establishments the body knows): said as a condition on the goods, never as a bar */
  condition?: true;
};

/** What a requirement rests on, from the library: "text" only where an act it cites is held in full or in part, else the secondary source the instrument names. */
const basisOf = (citeTo: Cite[], declared: Requirement["basis"]): Requirement["basis"] =>
  declared !== "text" || citeTo.some((c) => INSTRUMENT[c.law]?.text !== "reference") ? declared : "secondary";
const R = (id: string, body: BodyId, when: Trigger, kind: Requirement["kind"], what: Bi, stage: Requirement["stage"], citeTo: Cite[], basis: Requirement["basis"], x: Partial<Requirement> = {}): Requirement =>
  ({ id, body, when, kind, what, stage, cite: citeTo, basis: basisOf(citeTo, basis), ...x });
// (the product speaks Russian: a requirement's words are Russian, its English the same words for Sila's own logs)
const ru = (en: string, rus: string): Bi => ({ en: spellOut(en), ru: rus });

/** The CITES permit of the exporting country, asked of the goods of a listed species (cites-species, cites-sturgeon). */
const CITES_ASK: Ask = { rule: "G-CITES", owner: "exporter", due: "before_shipping", note: ru("The exporting country's CITES permit, or its re-export certificate, before the goods ship", "Разрешение СИТЕС страны-экспортера или ее сертификат на реэкспорт, до отгрузки товаров") };
/** Medicines for human use: the headings of medicaments a line comes under the Ministry of Health's control for (lists.ts MEDICINES). */
const MEDICINE: Trigger = { all: [{ agency: [8] }, { hs: MEDICINES }] };
/** The goods Decision No. 130's point 5 asks proof of conformity of, said to be imported for one of these purposes (point 6). */
const forPurpose = (p: readonly Purpose[]): Trigger => ({ all: [{ any: [{ listed: "certificate" }, { listed: "declaration" }] }, { not: { hs: ROAD_VEHICLES } }, { purpose: p }] });
const tk = (...a: string[]) => cite("eaeu-customs-code", ...a);
/** the veterinary list and the Regulation on veterinary control (Решение КТС № 317): its points are named in the words */
const vet317 = cite("cu-317-2010");
const vetLaw = (...a: string[]) => cite("ru-law-4979-1", ...a);
const phyto = (...a: string[]) => cite("eec-157-2016", ...a);
const plantLaw = (...a: string[]) => cite("ru-fz-206-2014", ...a);
/** a point of the sanitary measures Decision 299 approves, in its wording in force (the Procedure, annex 2 of the current text) */
const san = (...a: string[]) => cite("cu-299-2010-current", ...a);
const sanLaw = (...a: string[]) => cite("ru-fz-52-1999", ...a);
const conformity = (...a: string[]) => cite("eec-130-2021", ...a);
const techLaw = (...a: string[]) => cite("ru-fz-184-2002", ...a);
/** the Unified list of goods under bans or restrictions (Решение Коллегии ЕЭК № 30): its sections are named in the words */
const ntm = cite("eec-30-2015");
/** a point of a regulation Decision 30 approves, in its wording in force ("A14-8": annex 14, point 8) */
const nt = (...pts: string[]) => cite("eec-30-2015-current", ...pts);
/** the rules of origin for the tariff preferences (Решение Совета ЕЭК № 60) */
const pref = (...a: string[]) => cite("eec-60-2018-current", ...a);
const embargo = (...a: string[]) => cite("ru-pp-778-2014", ...a);
const alcohol = (...a: string[]) => cite("ru-fz-171-1995", ...a);
const tobacco = (...a: string[]) => cite("ru-fz-203-2023", ...a);
const NOT_ADMITTED = { what: ru("Not admitted", "Не допускается к ввозу"), cite: tk("7") };

export const REQUIREMENTS: Requirement[] = [
  // ---------------------------------------------------------------- customs: the declaration and its documents
  R("declaration", "ru-fts", { always: true }, "document", ru("A goods declaration in electronic form, filed by the declarant or its customs representative",
    "Декларация на товары в электронной форме, поданная декларантом или таможенным представителем"), "before-release", tk("104", "105", "114"), "text", { by: "broker" }),
  R("invoice", "ru-fts", { always: true }, "document", ru("The documents the declaration is filled in from: the foreign trade contract, the commercial invoice giving each line's goods, quantity, value and country of origin, and the transport documents",
    "Документы, на основании которых заполнена декларация на товары: внешнеторговый договор (контракт), коммерческий инвойс с товарами, количеством, стоимостью и страной происхождения по каждой позиции, транспортные документы"),
    "with-documents", tk("108"), "text", { doc: "INV", by: "exporter" }),
  // (a document of origin only for a tariff preference: the country of origin is otherwise declared, ст. 28–29 ТК ЕАЭС;
  // goods of a developing or least developed country on the Commission's list, Договор о ЕАЭС ст. 36)
  R("origin-proof", "ru-fts", { preference: true }, "document", ru("For the tariff preference: a certificate of origin on form A issued by the authorised body of the country the goods are of, or, for a consignment whose customs value is no more than the equivalent of EUR 5,000, a declaration of origin on the commercial documents",
    "Для тарифной преференции: сертификат о происхождении товара формы «А», выданный уполномоченным органом страны происхождения, либо для партии таможенной стоимостью не более суммы, эквивалентной 5 000 евро, декларация о происхождении товара в коммерческих документах"),
    "with-documents", [...cite("eaeu-treaty", "36"), ...pref("A1-24", "A1-32", "A1-33")], "text", { doc: "COO", by: "exporter" }),
  // (a free trade agreement's rates, on goods of the partner's origin the decision on its rates sets below the ЕТТ's:
  // proved by the document of origin the agreement's rules of origin set, presented with the declaration; tariff.ts ftaOn)
  R("origin-fta-vn", "ru-fts", { all: [{ fta: true }, { country: ["VN"] }] }, "document", ru("For the rates under the EAEU–Vietnam Free Trade Agreement: the original certificate of origin on form EAV for this consignment, issued by Vietnam's authorised body before or at export, valid 12 months from its issue and presented no later than the declaration is filed. Not needed where the goods' customs value is no more than USD 200",
    "Для ставок по Соглашению о свободной торговле ЕАЭС — Вьетнам: оригинал сертификата о происхождении товара формы EAV на эту партию, выданный уполномоченным органом Вьетнама до или в момент экспорта, действительный 12 месяцев с даты выдачи и представленный не позднее подачи декларации на товары. Не требуется, если таможенная стоимость товаров не превышает 200 долларов США"),
    "with-documents", [...cite("eaeu-vn-fta-2015", "4-16", "4-17", "4-18"), ...cite("eec-board-36-2016", "D1", "D2")], "text", { doc: "COO", by: "exporter" }),
  R("origin-fta-ir", "ru-fts", { all: [{ fta: true }, { country: ["IR"] }] }, "document", ru("For the rates under the EAEU–Iran Free Trade Agreement: the original certificate of origin on form CT-3 for this consignment, issued by Iran's authorised body, or, for a consignment whose customs value is no more than EUR 5,000, the producer's or exporter's declaration of origin on a commercial document, printed, signed and in English. Either is valid 12 months from its issue and is presented no later than the declaration is filed. None is needed where the customs value is no more than EUR 200",
    "Для ставок по Соглашению о свободной торговле ЕАЭС — Иран: оригинал сертификата о происхождении товара формы СТ-3 на эту партию, выданный уполномоченным органом Ирана, либо для партии таможенной стоимостью не более 5 000 евро декларация о происхождении товара производителя или экспортера в коммерческом документе, напечатанная, подписанная, на английском языке. Документ действителен 12 месяцев с даты выдачи и представляется не позднее подачи декларации на товары. Не требуется, если таможенная стоимость не превышает 200 евро"),
    "with-documents", [...cite("eaeu-ir-fta-2023", "6-15", "6-16", "6-17"), ...cite("eec-board-1-2025", "D1", "D2")], "text", { doc: "COO", by: "exporter" }),
  R("origin-fta-rs", "ru-fts", { all: [{ fta: true }, { country: ["RS"] }] }, "document", ru("For free trade under the EAEU–Serbia Free Trade Agreement: the original paper certificate of origin on form CT-2 for this consignment, issued by Serbia's authorised body, valid 12 months from its issue, or, for a consignment whose customs value is no more than the equivalent of EUR 5,000, a declaration of origin signed by the manufacturer, exporter or consignor, valid 12 months from its signing. None is needed where the customs value is no more than the equivalent of EUR 200",
    "Для режима свободной торговли по Соглашению о зоне свободной торговли ЕАЭС — Сербия: оригинал сертификата о происхождении товара формы СТ-2 на бумажном носителе на эту партию, выданный уполномоченным органом Сербии, действительный 12 месяцев с даты выдачи, либо для партии таможенной стоимостью не более эквивалента 5 000 евро декларация о происхождении товара, подписанная изготовителем, экспортером или грузоотправителем, действительная 12 месяцев с даты подписания. Не требуется, если таможенная стоимость не превышает эквивалента 200 евро"),
    "with-documents", [...cite("eaeu-rs-fta-2019", "A3-10", "A3-12", "A3-13", "A3-14"), ...cite("eec-board-122-2020", "D1", "D2")], "text", { doc: "COO", by: "exporter" }),
  R("origin-fta-mn", "ru-fts", { all: [{ fta: true }, { country: ["MN"] }] }, "document", ru("For the rates under the EAEU–Mongolia Interim Trade Agreement: the original paper certificate of origin on form EAM for this consignment, issued by Mongolia's authorised body, or, for a consignment whose customs value is no more than EUR 5,000, the producer's or exporter's declaration of origin on a commercial document, in English. Either is valid 12 months from its issue. None is needed where the customs value is no more than EUR 200",
    "Для ставок по Временному торговому соглашению ЕАЭС — Монголия: оригинал сертификата о происхождении товара формы EAM на бумажном носителе на эту партию, выданный уполномоченным органом Монголии, либо для партии таможенной стоимостью не более 5 000 евро декларация о происхождении товара производителя или экспортера в коммерческом документе на английском языке. Документ действителен 12 месяцев с даты выдачи. Не требуется, если таможенная стоимость не превышает 200 евро"),
    "with-documents", [...cite("eaeu-mn-ita-2025", "17", "18", "19", "21"), ...cite("eec-board-74-2026", "D1", "D2")], "text", { doc: "COO", by: "exporter" }),
  R("origin-fta-ae", "ru-fts", { all: [{ fta: true }, { country: ["AE"] }] }, "document", ru("For the rates under the EAEU–UAE Economic Partnership Agreement: the certificate of origin on form EAE for this consignment, issued by the UAE's authorised body, as its original, a copy or an electronic certificate, valid 12 months from its issue. A declaration of origin will do only from an approved exporter, once the parties have put that system in place. None is needed where the customs value is no more than USD 200",
    "Для ставок по Соглашению об экономическом партнерстве ЕАЭС — ОАЭ: сертификат о происхождении товара формы EAE на эту партию, выданный уполномоченным органом ОАЭ, — оригинал, копия или электронный сертификат, действительный 12 месяцев с даты выдачи. Декларация о происхождении товара допускается только от уполномоченного экспортера, после того как Стороны введут эту систему. Не требуется, если таможенная стоимость не превышает 200 долларов США"),
    "with-documents", [...cite("eaeu-ae-epa-2025", "3-20", "3-21", "3-22", "3-24"), ...cite("eec-board-113-2026", "D1", "D2")], "text", { doc: "COO", by: "exporter" }),
  // (the CIS free trade area: Russia sets no duty on goods of Tajikistan's origin, nor of Moldova's but on the goods of
  // Government Decree 736's list; under its own agreement, none on Azerbaijan's but its exemptions: the CIS rules of
  // origin of 2009, which these three are party to, prove them)
  R("origin-fta-cis", "ru-fts", { all: [{ fta: true }, { country: ["TJ", "MD", "AZ"] }] }, "document", ru("For the CIS free trade regime (the Treaty of 18 October 2011; for Azerbaijan, its free trade agreement with Russia of 30 September 1992): the original certificate of origin on form CT-1 for this consignment, issued by the authorised body of the state the goods are of and applied within 12 months of its issue, or, for goods of that origin in one consignment worth no more than USD 5,000, a declaration of origin. The goods are sold under a contract between residents of states party to the CIS rules of origin, owned by one of them, and stay in those states' territories but in transit under customs control",
    "Для режима свободной торговли СНГ (Договор о зоне свободной торговли от 18.10.2011; для Азербайджана — Соглашение о свободной торговле с Российской Федерацией от 30.09.1992): оригинал сертификата о происхождении товара формы СТ-1 на эту партию, выданный уполномоченным органом государства происхождения и применяемый в течение 12 месяцев с даты выдачи, либо для товаров этого происхождения в одной партии стоимостью не более 5 000 долларов США — декларация о происхождении товара. Товар поставляется по договору между резидентами государств — участников Соглашения о Правилах, право собственности на него — у резидента такого государства, и не покидает их территорий, кроме транзита под таможенным контролем"),
    "with-documents", [...cite("cis-origin-2009", "A1-5-1", "A1-6-1", "A1-6-2", "A1-6-4"), ...cite("cis-fta-2011", "2"), ...cite("ru-pp-736-2014", "D1", "A1"), ...cite("ru-az-fta-1992", "1")], "text", { doc: "COO", by: "exporter" }),
  // (Uzbekistan's and Turkmenistan's goods, proved under the CIS rules of 1993, which they alone still apply: no term
  // for the certificate, no rule of direct consignment)
  R("origin-fta-cis93", "ru-fts", { all: [{ fta: true }, { country: ["UZ"] }] }, "document", ru("For the CIS free trade regime with Uzbekistan (the Treaty of 18 October 2011 and its protocol of 31 May 2013): the certificate of origin on form CT-1 for this consignment, issued by Uzbekistan's authorised body, printed in Russian without corrections and presented with the declaration, or, for a consignment worth up to USD 5,000, the exporter's declaration of the country of origin on the invoice or another accompanying document. The goods are exported by a resident of a state party to the CIS free trade agreement of 1994 and imported by a resident of another (the CIS rules of origin of 1993)",
    "Для режима свободной торговли СНГ с Узбекистаном (Договор о зоне свободной торговли от 18.10.2011 и Протокол от 31.05.2013): сертификат о происхождении товара формы СТ-1 на эту партию, выданный уполномоченным органом Узбекистана, в отпечатанном виде без исправлений на русском языке, представляемый вместе с декларацией на товары, либо для партии стоимостью до 5 000 долларов США — декларирование экспортером страны происхождения в счете-фактуре или ином сопроводительном документе. Товар экспортируется резидентом государства — участника Соглашения о создании зоны свободной торговли 1994 года и ввозится резидентом другого (Правила определения страны происхождения товаров 1993 года)"),
    "with-documents", [...cite("cis-origin-1993", "A1-9", "A1-10", "A1-14", "A1-17"), ...cite("cis-fta-uz-2013", "1", "2")], "text", { doc: "COO", by: "exporter" }),
  R("origin-fta-tm", "ru-fts", { all: [{ fta: true }, { country: ["TM"] }] }, "document", ru("For free trade under the Russia–Turkmenistan Free Trade Agreement of 11 November 1992: the certificate of origin on form CT-1 for this consignment, issued by Turkmenistan's authorised body, printed in Russian without corrections and presented with the declaration, or, for a consignment worth up to USD 5,000, the exporter's declaration of the country of origin on the invoice or another accompanying document. The goods are exported by a resident of a state party to the CIS free trade agreement of 1994 and imported by a resident of another (the CIS rules of origin of 1993)",
    "Для режима свободной торговли по Соглашению о свободной торговле между Россией и Туркменистаном от 11.11.1992: сертификат о происхождении товара формы СТ-1 на эту партию, выданный уполномоченным органом Туркменистана, в отпечатанном виде без исправлений на русском языке, представляемый вместе с декларацией на товары, либо для партии стоимостью до 5 000 долларов США — декларирование экспортером страны происхождения в счете-фактуре или ином сопроводительном документе. Товар экспортируется резидентом государства — участника Соглашения о создании зоны свободной торговли 1994 года и ввозится резидентом другого (Правила определения страны происхождения товаров 1993 года)"),
    "with-documents", [...cite("cis-origin-1993", "A1-9", "A1-10", "A1-14", "A1-17"), ...cite("ru-tm-fta-1992", "1")], "text", { doc: "COO", by: "exporter",
      onList: ru("The exemptions from the free trade regime the agreement's annual documents set by an agreed nomenclature (Art. 1(1)) aren't held by Sila: customs applies them", "Изъятия из режима свободной торговли по согласованной номенклатуре, которые оформляются ежегодными документами к Соглашению (ст. 1 п. 1), Sila не хранит: их применяет таможня") }),
  // (Abkhazia's and South Ossetia's goods, proved under the CIS rules of 2009 as Russia applies them under its agreement
  // on the trade regime with each: RC-13)
  R("origin-fta-ab-os", "ru-fts", { all: [{ fta: true }, { country: ["AB", "OS"] }] }, "document", ru("For the duty-free regime under Russia's agreement on the trade regime in goods with Abkhazia (28 May 2012) or South Ossetia (2 March 2012): the original certificate of origin on form CT-1 for this consignment, issued by the authorised body of the Republic the goods are of and applied within 12 months of its issue, or, for goods of that origin in one consignment worth no more than USD 5,000, a declaration of origin, under the CIS rules of origin of 2009 as Russia applies them. White sugar, ethyl alcohol and cigarettes pay the Common Customs Tariff's rates whatever the proof (Annex 1)",
    "Для беспошлинного режима по Соглашению о режиме торговли товарами между Правительством РФ и Правительством Республики Абхазия (28.05.2012) или Республики Южная Осетия (02.03.2012): оригинал сертификата о происхождении товара формы СТ-1 на эту партию, выданный уполномоченным органом республики происхождения и применяемый в течение 12 месяцев с даты выдачи, либо для товаров этого происхождения в одной партии стоимостью не более 5 000 долларов США — декларация о происхождении товара, по Правилам определения страны происхождения товаров в СНГ 2009 года, как их применяет Российская Федерация. Сахар белый, спирт этиловый и сигареты облагаются по ставкам ЕТТ ЕАЭС при любом подтверждении (приложение № 1)"),
    "with-documents", [...cite("cis-origin-2009", "A1-5-1", "A1-6-1", "A1-6-2", "A1-6-4"), ...cite("ru-ab-trade-2012", "1"), ...cite("ru-os-trade-2012", "1")], "text", { doc: "COO", by: "exporter" }),
  // (Georgia's goods: the certificate on form CT-1 the FCS takes under the MFA's note, until the parties agree rules of
  // origin under their agreement; no declaration of origin)
  R("origin-fta-ge", "ru-fts", { all: [{ fta: true }, { country: ["GE"] }] }, "document", ru("For free trade under the Russia–Georgia Free Trade Agreement of 3 February 1994: the original certificate of origin on form CT-1 of 12 boxes for this consignment, issued by Georgia's authorised body, printed in Russian on a protected form, without facsimile signatures or corrections other than those the issuing body certifies. Customs may ask the issuing body to confirm it, and grants the regime once it answers",
    "Для режима свободной торговли по Соглашению о свободной торговле между Россией и Грузией от 03.02.1994: оригинал сертификата о происхождении товара формы СТ-1, содержащего 12 граф, на эту партию, выданный уполномоченным органом Грузии, в печатном виде на русском языке на защищенном бланке, без факсимиле подписей и без исправлений, кроме заверенных выдавшим органом. Таможня вправе запросить подтверждение у выдавшего органа и предоставляет режим после ответа"),
    "with-documents", [...cite("ru-mid-note-ge-2010"), ...cite("ru-ge-fta-1994", "1", "2")], "text", { doc: "COO", by: "exporter" }),
  R("restricted", "ru-fts", { agency: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 14, 15] }, "approval", ru("Goods under bans and restrictions are released only once they are met: the documents that show it, or their particulars, with the declaration",
    "Товары, в отношении которых установлены запреты и ограничения, выпускаются при их соблюдении: документы, подтверждающие соблюдение, или сведения о них — с декларацией"),
    "before-release", tk("7"), "text", { by: "agency" }),
  // (decided line by line, by each line's code and its own origin: engine.ts originCheck; the owner, RC-01 and RC-03)
  R("embargo", "ru-gov", { all: [{ hs: EMBARGO }, { country: EMBARGO_COUNTRIES }] }, "prohibition",
    ru("Agricultural products, raw materials and food on the list, originating in the USA, the EU's states, Canada, Australia, Norway, Ukraine, Albania, Montenegro, Iceland, Liechtenstein, the United Kingdom or New Zealand, may not be imported into Russia",
      "Сельскохозяйственная продукция, сырье и продовольствие из перечня, страной происхождения которых являются США, страны ЕС, Канада, Австралия, Норвегия, Украина, Албания, Черногория, Исландия, Лихтенштейн, Великобритания или Новая Зеландия, запрещены к ввозу в Российскую Федерацию"),
    "before-import", embargo("D1", "A1"), "text", { until: EMBARGO_TO, unmet: { what: ru("Not admitted", "Не допускается к ввозу"), cite: embargo("D1") },
      onList: ru("The list's exceptions (pedigree animals, seed potatoes and seed, lactose-free dairy for diets, baby food ingredients within the allowed volume) are the customs' and the Ministry of Agriculture's to apply", "Исключения перечня (племенные животные, семенной картофель и семена, безлактозная молочная продукция для диетического питания, сырье для детского питания в разрешенном объеме) применяют таможня и Минсельхоз") }),

  // (the special economic measures against Ukraine: the goods of Annex 1 to Government Decree 1716-83 whose country of
  // origin or of dispatch is Ukraine, or that move through it, may not be imported. A bar by the code and the country,
  // said to every party, never held; the rows naming the goods too, and gravel, stand as conditions. QA RC-06)
  R("ua-ban", "ru-gov", { all: [{ hs: UA_BAN }, { not: { hs: UA_BAN_EXCEPT } }, { any: [{ country: ["UA"] }, { dispatched: ["UA"] }, { through: ["UA"] }] }] }, "prohibition",
    ru("Goods on the list whose country of origin or of dispatch is Ukraine, or that move through Ukraine, may not be imported into Russia",
      "Товары из перечня, страной происхождения либо страной отправления которых является Украина или которые перемещаются через территорию Украины, запрещены к ввозу в Российскую Федерацию"),
    "before-import", [...cite("ru-pp-1716-83-2018", "D1", "A1"), ...cite("ru-uk-592-2018")], "text", { unmet: { what: ru("Not admitted", "Не допускается к ввозу"), cite: cite("ru-pp-1716-83-2018", "D1") },
      onList: ru("The ban doesn't reach goods in transit by road or rail through Russia to third countries on the decree's conditions, nor goods brought back to complete outward processing or temporary export: customs applies it", "Запрет не распространяется на транзит автомобильным и железнодорожным транспортом через Российскую Федерацию в третьи страны на условиях Указа и на товары, ввозимые для завершения процедур переработки вне таможенной территории и временного вывоза: его применяет таможня") }),
  R("ua-ban-named", "ru-gov", { all: [{ hs: UA_BAN_NAMED }, { any: [{ country: ["UA"] }, { dispatched: ["UA"] }, { through: ["UA"] }] }] }, "prohibition",
    ru("Goods the list names by their code and name (medical tubes, stoppers and rubber goods, PVC syringes, placebo kits, catheters, display modules for pumps, wagon axles, wheels and bogie frames, crushed stone) whose country of origin or of dispatch is Ukraine, or that move through it, may not be imported",
      "Товары, которые перечень называет по коду и наименованию (медицинские трубки, пробки и резиновые изделия, шприцы из ПВХ, наборы плацебо, катетеры, модули дисплеев для насосов, оси, колеса и боковые рамы тележек вагонов, щебень), страной происхождения либо страной отправления которых является Украина или которые перемещаются через ее территорию, запрещены к ввозу"),
    "before-import", cite("ru-pp-1716-83-2018", "D1", "A1"), "text", { condition: true,
      onList: ru("Whether the goods are the list's (by their name, beside their code), and crushed stone the Ministry of Industry and Trade confirms meets GOST 8267-93, customs decides", "Относятся ли товары к перечню (по наименованию, помимо кода) и подтверждено ли Минпромторгом соответствие щебня ГОСТ 8267-93, решает таможня") }),

  // (the special economic measures implementing the UN Security Council's resolutions on the DPRK: what may not be bought
  // from it, whatever the goods' origin. A bar by the code and the country, said to every party, never held; the metals
  // and statues the decree names without codes stand as a condition. QA RC-04)
  R("kp-ban", "ru-president", { all: [{ hs: KP_BAN }, { any: [{ country: ["KP"] }, { dispatched: ["KP"] }] }] }, "prohibition",
    ru("Coal, iron and iron ore, gold, titanium and vanadium ores and rare earth metals from the DPRK, whatever their origin, may not be bought by Russia's citizens and companies",
      "Уголь, железо и железная руда, золото, титановая и ванадиевая руды и редкоземельные металлы из КНДР независимо от страны их происхождения не приобретаются гражданами и организациями Российской Федерации"),
    "before-import", [...cite("ru-uk-729-2016"), ...cite("ru-uk-484-2017")], "text", { unmet: { what: ru("Not admitted", "Не допускается к ввозу"), cite: cite("ru-uk-729-2016") },
      onList: ru("The decree's exceptions (coal of another origin moved through the DPRK only for export from the port of Rajin; iron and iron ore bought only for the livelihood of the DPRK's citizens, unrelated to its nuclear or missile programmes) are customs' to apply",
        "Исключения указа (уголь иного происхождения, перемещаемый через КНДР исключительно для экспорта из порта Раджин; железо и железная руда, закупаемые исключительно для обеспечения средств к существованию граждан КНДР и не связанные с ее ядерной и ракетной программами) применяет таможня") }),
  R("kp-arms", "ru-president", { all: [{ hs: KP_ARMS }, { any: [{ country: ["KP"] }, { dispatched: ["KP"] }] }] }, "prohibition",
    ru("Arms of every kind and their related materiel (arms and ammunition, tanks and armoured fighting vehicles, warships, their parts) from the DPRK, whatever their origin, may not be bought by Russia's citizens, nor carried on ships and aircraft under Russia's flag",
      "Все виды оружия и связанные с ним материальные средства (оружие и боеприпасы, танки и боевые бронированные машины, военные корабли, их части) из КНДР независимо от страны их происхождения не приобретаются гражданами Российской Федерации и не перевозятся морскими и воздушными судами под флагом Российской Федерации"),
    "before-import", [...cite("ru-uk-665-2007"), ...cite("ru-uk-729-2016")], "text", { unmet: { what: ru("Not admitted", "Не допускается к ввозу"), cite: cite("ru-uk-665-2007") },
      onList: ru("Combat aircraft and helicopters, and the items of the export-control lists (Government Decrees No. 1284–1288 of 16 July 2022) the decree also bars, have no code of their own: whether the goods are among them, customs decides",
        "Боевые самолеты и вертолеты, а также предметы списков экспортного контроля (постановления Правительства РФ от 16.07.2022 № 1284–1288), которые указ также запрещает, своего кода не имеют: относятся ли товары к ним, решает таможня") }),
  R("kp-ban-named", "ru-president", { all: [{ hs: KP_BAN_NAMED }, { any: [{ country: ["KP"] }, { dispatched: ["KP"] }] }] }, "prohibition",
    ru("Copper, nickel, silver and zinc, and statues, from the DPRK, whatever their origin, may not be bought by Russia's citizens and companies",
      "Медь, никель, серебро и цинк, а также памятники из КНДР независимо от страны их происхождения не приобретаются гражданами и организациями Российской Федерации"),
    "before-import", cite("ru-uk-484-2017"), "text", { condition: true,
      onList: ru("The decree names these goods without codes: whether the goods are its copper, nickel, silver, zinc or statues, customs decides",
        "Указ называет эти товары без кодов: относятся ли товары к меди, никелю, серебру, цинку или памятникам, решает таможня") }),
  // ---------------------------------------------------------------- veterinary control (Россельхознадзор, mark 1)
  R("vet-control", "ru-rsn", { agency: [1, 13] }, "inspection", ru("Veterinary control at the border post: documentary, physical and laboratory (the Regulation on veterinary control, points 3.6, 3.14, 7.2), and the decision on the import",
    "Ветеринарный контроль в пункте пропуска: документарный, физический и лабораторный (Положение о едином порядке ветеринарного контроля, п. 3.6, 3.14, 7.2), и решение о ввозе"),
    "on-arrival", [...vet317, ...vetLaw("14")], "text", { by: "agency", unmet: { what: ru("Goods not allowed in are taken out by their owner (point 9.4)", "Товары, ввоз которых не разрешен, вывозятся их владельцем (п. 9.4 Положения)"), cite: vet317 } }),
  R("vet-certificate", "ru-rsn", { agency: [1] }, "document", ru("The exporting country's veterinary certificate for each consignment, in Russian and the exporting country's language (points 3.8, 6.3)",
    "Ветеринарный сертификат страны-экспортера на каждую партию, оформленный на русском языке и языке страны-экспортера (п. 3.8, 6.3 Положения)"),
    "with-documents", vet317, "text", { doc: "VET", by: "exporter", unmet: { what: ru("The import is not allowed", "Ввоз не разрешается"), cite: vet317 },
      ask: { rule: "G-VET", owner: "exporter", due: "before_shipping", goods: ["food", "meat", "agri"], note: ru("Issued by the exporting country's veterinary service", "Выдается ветеринарной службой страны-экспортера") } }),
  // (every good under veterinary control comes in on the member state's import permit, for the calendar year and the
  // volumes it sets (point 6.1), each consignment with it and the exporting country's certificate (point 6.3); the
  // Single requirements let cat and dog food in retail packs in without one (chapter 37), and pets and trophies, which
  // aren't trade)
  R("vet-permit", "ru-rsn", { all: [{ agency: [1] }, { not: { hs: PET_FOOD_RETAIL } }] }, "approval",
    ru("Rosselkhoznadzor's import permit, issued in FGIS Argus before the goods ship, for the calendar year and the volumes it sets (points 6.1, 6.3)",
      "Разрешение Россельхознадзора на ввоз, оформленное в ФГИС «Аргус» до отгрузки, на календарный год в указанных в нем объемах (п. 6.1, 6.3 Положения)"),
    "before-shipment", vet317, "text", { doc: "IMPPERMIT", by: "importer",
      ask: { rule: "G-IMPPERMIT", owner: "importer", due: "before_shipping", goods: ["agri"], issuer: "ru-rsn", note: ru("Rosselkhoznadzor's import permit, before the goods ship", "Разрешение Россельхознадзора на ввоз, до отгрузки") } }),

  // (the exporting establishment on the Union's register of third-country establishments, point 3.16 of the Regulation:
  // Rosselkhoznadzor checks it in FGIS Cerberus on the day of shipment, Sila can't tell; QA CA-06)
  R("vet-register", "ru-rsn", { agency: [1] }, "registration",
    ru("Goods under veterinary control come in only from exporting establishments on the register of organisations and persons producing, processing or storing them for import into the Union (point 3.16)",
      "Ввоз подконтрольных товаров разрешается с предприятий-экспортеров, включенных в Реестр организаций и лиц, осуществляющих производство, переработку и (или) хранение подконтрольных товаров, ввозимых на таможенную территорию Союза (п. 3.16 Положения)"),
    "before-import", cite("cu-317-2010-current", "A2-3-16"), "list", { by: "exporter",
      onList: ru("Whether the establishment is on the register on the day of shipment, for the goods it ships, Rosselkhoznadzor sees in FGIS Cerberus", "Включено ли предприятие в Реестр на день отгрузки по отгружаемой продукции, Россельхознадзор проверяет во ФГИС «Цербер»") }),
  // (goods bearing a trademark come in with its rightholder's consent; without it, only goods of the groups the Ministry of
  // Industry and Trade lists that the rightholder or another with its consent put on the market abroad (parallel import).
  // Customs suspends the release of goods whose trademark is on a customs register of intellectual property where it
  // finds signs of infringement. Whose trademark it is and whether the brand is listed Sila can't tell: a condition on the
  // goods whose invoice names a trademark, never a bar. QA RC-11)
  R("trademark", "ru-fts", { branded: true }, "approval",
    ru("Goods bearing a trademark are imported with its rightholder's consent; without it, only goods of the groups on the Ministry of Industry and Trade's list, put on the market abroad by the rightholder or with its consent (parallel import). Where the trademark is on a customs register of intellectual property and customs finds signs of infringement, the release is suspended for 10 working days",
      "Товары с товарным знаком ввозятся с согласия правообладателя; без него — только товары (группы товаров) из перечня Минпромторга России, введенные в оборот за рубежом правообладателем или с его согласия (параллельный импорт). Если товарный знак включен в таможенный реестр объектов интеллектуальной собственности и таможня обнаружит признаки нарушения, срок выпуска приостанавливается на 10 рабочих дней"),
    "before-import", [...cite("ru-gk-4", "1487"), ...cite("ru-pp-506-2022", "D1"), ...cite("ru-mpt-2701-2023"), ...tk("124")], "text", { by: "importer", condition: true,
      onList: ru("Whose trademark it is, whether its rightholder consented and whether its goods are on the list the importer knows; customs checks its register", "Кому принадлежит товарный знак, есть ли согласие правообладателя и включены ли товары в перечень, знает импортер; таможенный реестр проверяет таможня") }),
  // (once the goods are delivered, the consignee closes the veterinary accompanying document they came under in FGIS
  // Mercury: it accepts the consignment, in full or as delivered, or refuses it, within 24 hours of delivery; Order 862,
  // the Procedure for electronic veterinary documents, points 21, 22. The goods the list of Order No. 648 names travel
  // under one, and Rosselkhoznadzor's official issues it at import: Sila can't tell which. QA RG-09)
  R("vet-mercury", "ru-rsn", { agency: [1] }, "document",
    ru("The consignee cancels the transport veterinary accompanying document in FGIS Mercury within 24 hours of the consignment's delivery, stating the volume it accepted (points 21, 22)",
      "Получатель гасит транспортный ветеринарный сопроводительный документ во ФГИС «Меркурий» в течение 24 часов после доставки партии, указав фактически принятый объем (п. 21, 22 Порядка оформления ВСД в электронной форме)"),
    "after-release", cite("ru-msh-862-2022", "A2-21", "A2-22"), "text", { by: "importer",
      onList: ru("Whether the goods travel under a veterinary accompanying document (the list of Order of the Ministry of Agriculture No. 648), Rosselkhoznadzor's official sees in issuing it", "Сопровождаются ли товары ВСД (Перечень, утвержденный приказом Минсельхоза России № 648), определяет должностное лицо Россельхознадзора при его оформлении") }),
  // (Rosselkhoznadzor's measures on a country's goods: a request to its veterinary service to suspend certification
  // leaves the goods without the certificate they come in on (points 3.8, 6.3). Japan's fish and seafood from
  // 16.10.2023 by code and origin, a bar; the unfriendly states' goods from 07.10.2026, sparing named goods and the
  // establishments Rosselkhoznadzor lists, a condition. QA CA-06)
  R("rsn-jp-fish", "ru-rsn", { all: [{ hs: FISH_SEAFOOD }, { country: ["JP"] }, { from: "2023-10-16" }] }, "prohibition",
    ru("Fish and seafood from Japan: Rosselkhoznadzor asked Japan to suspend their veterinary certification for Russian consignees from 16 October 2023, and without the certificate they are not imported",
      "Рыба и морепродукты из Японии: Россельхознадзор обратился к Японии с просьбой приостановить их ветеринарную сертификацию в адрес российских получателей с 16.10.2023, а без ветеринарного сертификата их ввоз не разрешается"),
    "before-import", [...cite("rsn-fs-ks-7-24946-2023"), ...vet317], "secondary", { unmet: { what: ru("The import is not allowed", "Ввоз не разрешается"), cite: vet317 } }),
  R("rsn-unfriendly", "ru-rsn", { all: [{ agency: [1] }, { any: [{ country: UNFRIENDLY_COUNTRIES }, { dispatched: UNFRIENDLY_COUNTRIES }] }, { from: "2026-10-07" }] }, "prohibition",
    ru("Goods under veterinary control from the unfriendly states on Rosselkhoznadzor's list: their veterinary services were asked to suspend certification for import and transit from 7 October 2026, from all their establishments but those Rosselkhoznadzor has inspected since 2014 and the EU's on its foot-and-mouth list",
      "Подконтрольные товары из недружественных стран по списку Россельхознадзора: их ветеринарным службам направлена просьба приостановить с 07.10.2026 сертификацию при ввозе и транзите со всех предприятий, кроме прошедших инспекцию Россельхознадзора с 2014 года и предприятий ЕС из списка по ящуру"),
    "before-import", [...cite("rsn-fs-rm-7-19420-2026"), ...vet317], "secondary", { condition: true,
      onList: ru("Not breeding animals, hatching eggs, day-old chicks, genetic material, veterinary medicines, companion, zoo and circus animals, entomophages, fish roe and fry, mollusc spat, non-productive horses, and from 23 November 2026 animal glues, laboratory animal feed and feed additive samples of up to 15 kg; goods shipped before 7 October 2026 are accepted as usual. Which states and establishments its lists name, Rosselkhoznadzor applies",
        "Не распространяется на племенных животных, инкубационные яйца, суточных птенцов, генетический материал, ветеринарные препараты, животных-компаньонов, зоопарковых и цирковых животных, энтомофагов, оплодотворенную икру и молодь рыб, посадочный материал моллюсков, непродуктивных лошадей, а с 23.11.2026 — на клеи животного происхождения, корма для лабораторных животных и образцы кормовых добавок до 15 кг; продукция, отгруженная до 07.10.2026, принимается в обычном режиме. Какие страны и предприятия названы в его списках, применяет Россельхознадзор") }),

  // ---------------------------------------------------------------- plant quarantine (Россельхознадзор, marks 2 and 3)
  R("phyto-control", "ru-rsn", { agency: [2, 3, 14] }, "inspection", ru("Plant quarantine control at a border post equipped for quarantined products, and the decision on the import",
    "Карантинный фитосанитарный контроль в пункте пропуска, предназначенном для ввоза подкарантинной продукции, и решение о ввозе"),
    "on-arrival", [...cite("cu-318-2010"), ...plantLaw("5")], "text", { by: "agency" }),
  R("phyto-certificate", "ru-rsn", { agency: [2] }, "document", ru("A phytosanitary certificate from the exporting country's plant protection organisation, for products of high phytosanitary risk",
    "Фитосанитарный сертификат национальной организации по карантину и защите растений страны-экспортера — для подкарантинной продукции высокого фитосанитарного риска"),
    "with-documents", phyto("A1-6"), "text", { doc: "PHYTO", by: "exporter", unmet: { what: ru("The consignment is not allowed in", "Партия не допускается к ввозу"), cite: phyto("A1-6") },
      ask: { rule: "G-PHYTO", owner: "exporter", due: "before_shipping", goods: ["agri"], note: ru("Issued by the exporting country's plant protection organisation", "Выдается органом по карантину растений страны-экспортера") } }),

  // ---------------------------------------------------------------- state registration (Роспотребнадзор, mark 4)
  R("sgr", "ru-rpn", { any: [{ agency: [4] }, { listed: "sgr" }] }, "registration", ru("A certificate of state registration in the EEC's unified register: goods subject to state registration are imported only with it (point 17 of the Procedure)",
    "Свидетельство о государственной регистрации, внесенное в Единый реестр ЕЭК: продукция, подлежащая государственной регистрации, ввозится только при его наличии (п. 17 Порядка)"),
    "before-import", [...san("A2-17"), ...sanLaw("43")], "text", { doc: "SGR", by: "importer",
      ask: { rule: "G-SGR", owner: "importer", due: "before_declaration", goods: ["food", "chemicals"], note: ru("The registration's number in the EEC's register: the manufacturer or the importer obtains it", "Номер СГР из Единого реестра ЕЭК: получает изготовитель или импортер") } }),
  // (a line the list names only in part, "из 2915": the registration where the goods are those it names; not asked)
  R("sgr-part", "ru-rpn", { agency: [15] }, "registration", ru("Goods the list names as part of a heading are imported with a certificate of state registration in the EEC's unified register where they are those the list names (point 17 of the Procedure)",
    "Товары, которые перечень называет частью позиции, ввозятся со свидетельством о государственной регистрации, внесенным в Единый реестр ЕЭК, если относятся к названным в перечне (п. 17 Порядка)"),
    "before-import", [...san("A2-17"), ...sanLaw("43")], "list", { doc: "SGR", by: "importer", onList: ru("Where the goods are those section II of the list names", "Где товар относится к названным в разделе II перечня") }),

  // ---------------------------------------------------------------- the technical regulations' conformity document (ФГИС Росаккредитации)
  // (a wheeled vehicle's conformity is its type approval, vehicle-type below: lists.ts ROAD_VEHICLES)
  // (per regulation, in the form its own list asks: a certificate to the regulations whose rows that stand ask one, a
  // declaration to those whose rows ask only declarations; a certificate to one regulation never stands for another's
  // declaration. A row stands where its code settles it or the declarant says the goods are its products; one it says
  // they aren't asks nothing: regulation/rows.ts, tariff.ts tariffLines; QA RG-07)
  R("conformity-certificate", "ru-rsa", { all: [{ listed: "certificate" }, { not: { hs: ROAD_VEHICLES } }, { not: { purpose: PURPOSES } }] }, "document", ru("A certificate of conformity to the EAEU's technical regulations, in the unified register, valid on the day the declaration is registered (points 2, 4, 9 of the Procedure)",
    "Сертификат соответствия техническим регламентам ЕАЭС, внесенный в единый реестр и действующий на дату регистрации декларации на товары (п. 2, 4, 9 Порядка)"),
    "with-documents", [...conformity("A1-2", "A1-4", "A1-9"), ...techLaw("29")], "secondary", { doc: "COC", by: "importer",
      unmet: { what: ru("The goods are not released for home use", "Товары не выпускаются для внутреннего потребления"), cite: conformity("A1-5") },
      ask: { rule: "G-COC", owner: "importer", due: "before_declaration", goods: ["regulated", "radio"], note: ru("Issued by an accredited certification body to an applicant registered in the EAEU", "Выдается аккредитованным органом по сертификации заявителю, зарегистрированному в ЕАЭС") } }),
  R("conformity-declaration", "ru-rsa", { all: [{ listed: "declaration" }, { not: { hs: ROAD_VEHICLES } }, { not: { purpose: PURPOSES } }] }, "document", ru("A declaration of conformity to the EAEU's technical regulations, registered in the unified register and valid on the day the declaration is registered (points 2, 4, 9 of the Procedure)",
    "Декларация о соответствии техническим регламентам ЕАЭС, зарегистрированная в едином реестре и действующая на дату регистрации декларации на товары (п. 2, 4, 9 Порядка)"),
    "with-documents", [...conformity("A1-2", "A1-4", "A1-9"), ...techLaw("29")], "secondary", { doc: "DOCONF", by: "importer",
      unmet: { what: ru("The goods are not released for home use", "Товары не выпускаются для внутреннего потребления"), cite: conformity("A1-5") },
      ask: { rule: "G-DOCONF", owner: "importer", due: "before_declaration", goods: ["regulated", "food"], note: ru("The applicant registered in the EAEU registers it on test reports", "Регистрирует заявитель, зарегистрированный в ЕАЭС, на основании протоколов испытаний") } }),
  // (the Procedure's point 6 lifts the proof of conformity for what the goods are imported for: the importer says it
  // (the file's purpose), the certificate and the declaration above are then not asked, and point 7's notification of
  // the declarant stands in their place, with the paper each subpoint names beside it; the form of the notification, the
  // Procedure's annex, isn't in the corpus)
  R("purpose-notice", "ru-rsa", forPurpose(PURPOSES), "document", ru("The declarant's notification that the goods are used for the needs and purposes of subpoints «а» to «л» of point 6: an electronic document with an electronic signature, or a paper one signed and sealed by the declarant, in the form of the Procedure's annex (point 7)",
    "Уведомление декларанта о использовании продукции для нужд и целей, указанных в подпунктах «а» – «л» пункта 6: электронный документ, заверенный электронной подписью, или бумажный документ по форме согласно приложению, заверенный подписью и печатью декларанта (п. 7 Порядка)"),
    "with-documents", conformity("A1-6", "A1-7"), "text", { doc: "DECLNOTICE", by: "importer",
      ask: { rule: "G-PURPOSE-NOTICE", owner: "importer", due: "before_declaration", note: ru("The declarant's notification of what the goods are used for, in the form of the Procedure's annex", "Уведомление декларанта о том, для чего используются товары, по форме приложения к Порядку") } }),
  R("purpose-tests", "ru-rsa", forPurpose(["tests"]), "document", ru("Samples brought in for research, tests and measurements: the declarant holds a contract with, or a letter of, the conformity assessment body (a certification body or a testing laboratory) confirming the number of samples needed (point 6, «а»)",
    "Образцы (пробы) для проведения исследований (испытаний) и измерений: у декларанта договор с органом по оценке соответствия (органом по сертификации или испытательной лабораторией) или письмо такого органа, подтверждающие необходимое количество образцов (пп. «а» п. 6)"),
    "with-documents", conformity("A1-6"), "text", { doc: "PURPBASIS", by: "importer",
      ask: { rule: "G-PURPOSE-BASIS", owner: "importer", due: "before_declaration", note: ru("The contract with, or the letter of, the conformity assessment body that confirms the number of samples", "Договор с органом по оценке соответствия или письмо этого органа, подтверждающие количество образцов") } }),
  R("purpose-calibration", "ru-rsa", forPurpose(["calibration"]), "document", ru("Samples brought in for interlaboratory comparison tests, verification or calibration of measuring instruments: the declarant holds the contract for them, confirming the number of samples needed (point 6, «б»)",
    "Образцы (пробы) для межлабораторных сравнительных испытаний, поверки или калибровки средств измерений, сличения эталонов: у декларанта договор об их проведении, подтверждающий необходимое количество образцов (пп. «б» п. 6)"),
    "with-documents", conformity("A1-6"), "text", { doc: "PURPBASIS", by: "importer",
      ask: { rule: "G-PURPOSE-BASIS", owner: "importer", due: "before_declaration", note: ru("The contract for the comparison tests, verification or calibration, which confirms the number of samples", "Договор о проведении сравнительных испытаний, поверки или калибровки, подтверждающий количество образцов") } }),
  R("purpose-deal", "ru-rsa", forPurpose(["research", "promo", "components", "single"]), "document", ru("Samples for research and development, souvenirs and advertising material, components for the declarant's own production, a single item for its own needs: in the quantity the deal sets, the declarant holds the document that confirms the deal, or without a deal, the right to own, use or dispose of them (point 6, «в», «г», «е», «л»)",
    "Образцы для научно-исследовательских и опытно-конструкторских работ, сувениры и рекламные материалы, комплектующие для собственного производства, единичный экземпляр: в количестве, предусмотренном сделкой, при наличии у декларанта документа о сделке, а без сделки — документа о праве владения, пользования или распоряжения ими (пп. «в», «г», «е», «л» п. 6)"),
    "with-documents", conformity("A1-6"), "text", { doc: "PURPBASIS", by: "importer",
      ask: { rule: "G-PURPOSE-BASIS", owner: "importer", due: "before_declaration", note: ru("The document that confirms the deal, or without a deal the right to own, use or dispose of the goods", "Документ, подтверждающий сделку, а без сделки — право владения, пользования или распоряжения товарами") } }),
  R("purpose-spares", "ru-rsa", forPurpose(["spares"]), "document", ru("Spare parts brought in for the service or repair of the finished product: the documents of conformity of that product, even expired, or particulars of them, go to customs (point 6, «д»)",
    "Запасные части для обслуживания или ремонта готовой продукции: в таможенный орган представляются документы об оценке соответствия этой продукции (в том числе с истекшим сроком действия) или сведения о них (пп. «д» п. 6)"),
    "with-documents", conformity("A1-6"), "text", { doc: "PURPBASIS", by: "importer",
      ask: { rule: "G-PURPOSE-BASIS", owner: "importer", due: "before_declaration", note: ru("The conformity documents of the finished product the parts serve, or particulars of them", "Документы об оценке соответствия готовой продукции, для которой предназначены запасные части, или сведения о них") } }),
  R("purpose-mission", "ru-rsa", forPurpose(["mission"]), "document", ru("Goods for a diplomatic mission, a consular office or an international organisation: its reasoned appeal to customs that they are used only by it (point 6, «ж»)",
    "Товары для дипломатического представительства, консульского учреждения или международной организации: их мотивированное обращение в таможенный орган о потреблении товаров исключительно ими (пп. «ж» п. 6)"),
    "with-documents", conformity("A1-6"), "text", { doc: "PURPBASIS", by: "importer",
      ask: { rule: "G-PURPOSE-BASIS", owner: "importer", due: "before_declaration", note: ru("The mission's or organisation's reasoned appeal to customs", "Мотивированное обращение представительства или организации в таможенный орган") } }),
  R("purpose-disaster", "ru-rsa", forPurpose(["disaster"]), "document", ru("Goods needed to clear the aftermath of a natural or man-made disaster: the written confirmation of the member state's emergency authority that they are meant for it (point 6, «и»)",
    "Товары для ликвидации последствий стихийных бедствий, чрезвычайных ситуаций: письменное подтверждение государственного органа государства-члена в сфере чрезвычайных ситуаций, что товары предназначены для этих целей (пп. «и» п. 6)"),
    "with-documents", conformity("A1-6"), "text", { doc: "PURPBASIS", by: "importer",
      ask: { rule: "G-PURPOSE-BASIS", owner: "importer", due: "before_declaration", note: ru("The written confirmation of the emergency authority that the goods are meant for the disaster", "Письменное подтверждение органа в сфере чрезвычайных ситуаций, что товары предназначены для ликвидации последствий") } }),
  R("vehicle-type", "ru-rst", { hs: TYPE_APPROVED }, "document", ru("The vehicle's type approval (ОТТС) or the safety certificate of its design (СБКТС) under TR CU 018/2011",
    "Одобрение типа транспортного средства (ОТТС) или свидетельство о безопасности конструкции (СБКТС) по ТР ТС 018/2011"),
    "with-documents", [...conformity("A1-4"), ...cite("tr-ts-018")], "text", { doc: "TYPE", by: "importer",
      ask: { rule: "G-TYPE", owner: "importer", due: "before_declaration", note: ru("The manufacturer's type approval, or the safety certificate of the vehicle's design", "ОТТС изготовителя или СБКТС на транспортное средство") } }),
  // (a vehicle or a self-propelled machine the recycling fee is due on is registered on its electronic passport, which
  // becomes current once customs reports the release and the fee paid on its receipt order: EEC Board Decision 122/2015,
  // the Procedure's point 6 «б»; the fee's calculation is filed with customs before release, ПП № 1291 and № 81, the
  // Rules' point 11. The sheet says the fee, filing.ts; QA RG-11)
  R("recycling-passport", "ru-fts", { hs: RECYCLING_FEE_CODES }, "document",
    ru("The vehicle's or machine's electronic passport (ЭПТС for a vehicle, ЭПСМ for a self-propelled machine) becomes current once the passport system has customs' report of the goods' release and of the recycling fee paid on its receipt order (ТПО): without a current passport the vehicle or machine is not registered",
      "Электронный паспорт (ЭПТС — транспортного средства, ЭПСМ — самоходной машины) получает статус «действующий» после поступления в систему электронных паспортов сведений таможни о выпуске товара и об уплате утилизационного сбора по ТПО: без действующего электронного паспорта машину не зарегистрировать"),
    "after-release", [...cite("eec-board-122-2015"), ...cite("ru-pp-1291-2013", "A1-11"), ...cite("ru-pp-81-2016", "A1-11")], "text", { by: "importer",
      onList: ru("Which passport the goods take, and whether the fee is the vehicles' (Decree 1291) or the machines' (Decree 81), the importer knows by what the goods are; the passport is drawn up by the manufacturer or an authorised organisation", "Какой паспорт оформляется и чей сбор уплачивается — колесных транспортных средств (ПП № 1291) или самоходных машин (ПП № 81), — импортер знает по тому, что это за машина; электронный паспорт оформляет изготовитель или уполномоченная организация") }),

  // ---------------------------------------------------------------- medicines and medical devices
  R("medical-device", "ru-rzn", { agency: [9] }, "registration", ru("Medical devices circulate once registered, by Roszdravnadzor or under the EAEU's rules: the registration certificate",
    "Медицинские изделия обращаются после регистрации Росздравнадзором или по правилам ЕАЭС: регистрационное удостоверение"),
    "before-import", cite("ru-fz-323-2011", "38"), "text", { doc: "REGCERT", by: "importer",
      ask: { rule: "G-REGCERT", owner: "importer", due: "before_shipping", goods: ["medical"], note: ru("The registration certificate: a medicine's, from the Ministry of Health, or a medical device's, from Roszdravnadzor", "Регистрационное удостоверение: лекарственного препарата — Минздрава России, медицинского изделия — Росздравнадзора") } }),
  R("medicine", "ru-minzdrav", MEDICINE, "registration", ru("Medicines are imported under the Government's procedure; medicinal products for circulation, registered ones only",
    "Лекарственные средства ввозятся в порядке, установленном Правительством; лекарственные препараты для обращения — только зарегистрированные"),
    "before-import", cite("ru-fz-61-2010", "47"), "text", { doc: "REGCERT", by: "importer",
      ask: { rule: "G-REGCERT", owner: "importer", due: "before_shipping", goods: ["medical"], note: ru("The registration certificate: a medicine's, from the Ministry of Health, or a medical device's, from Roszdravnadzor", "Регистрационное удостоверение: лекарственного препарата — Минздрава России, медицинского изделия — Росздравнадзора") } }),

  // (who may import them, 61-ФЗ ст. 48)
  R("medicine-importer", "ru-minzdrav", MEDICINE, "licence", ru("Medicines are imported only by their producers, for their own production, and by organisations of wholesale trade in medicines; others, for a given consignment, by the permission of the Ministry of Health (a developer or foreign producer for research or registration, a research or educational organisation, a medical organisation for its patients)",
    "Лекарственные средства ввозят только производители лекарственных средств для собственного производства и организации оптовой торговли лекарственными средствами; иные лица — конкретную партию по разрешению Минздрава России (разработчик или иностранный производитель для исследований и регистрации, научная или образовательная организация, медицинская организация для своих пациентов)"),
    "before-import", cite("ru-fz-61-2010", "48"), "text", { by: "importer" }),

  // ---------------------------------------------------------------- the Unified list of goods under bans and restrictions (Решение № 30)
  // ---------------------------------------------------------------- mandatory labelling («Честный знак»)
  // (the goods the Government's list names, item by item from the day it became mandatory: regulation/marking.ts, read
  // from Распоряжение № 792-р by scripts/tariff/ru/marking.py; each item's exceptions are the list's to apply)
  // (medicines for human use are labelled under the Government's Decree No. 1556 and the Law's ст. 67 ч. 4, not under the
  // list, whose item 77 is the veterinary medicines' and holds heading 3004 whole: every line of the medicaments' headings is the tariff's own medicine line)
  R("marking", "ru-crpt", { all: [{ hs: MARKED.flatMap((m) => m.codes) }, { not: { hs: MEDICINES } }] }, "registration", ru("Goods under mandatory labelling with identification means: the importer registers in the national labelling system («Честный знак»), orders the goods' identification codes and has them applied before the goods are released for domestic consumption, abroad before import or at a customs warehouse",
    "Товары, подлежащие обязательной маркировке средствами идентификации: импортер регистрируется в государственной информационной системе мониторинга («Честный знак»), заказывает коды идентификации и наносит их до выпуска товаров для внутреннего потребления: до ввоза или на таможенном складе"),
    "before-import", [...cite("ru-pp-515-2019"), ...cite("ru-rp-792-2018")], "list", { by: "importer",
      onList: ru("The list names each item's goods, the day labelling became mandatory for it and the goods it leaves out: the importer applies them", "Перечень указывает товары каждой позиции, дату начала обязательной маркировки и исключения: их применяет импортер") }),
  // (medicines for medical use, apart: the producer applies the means, and the importer or the party shipping them to
  // Russia enters the data; the goods of the list read nothing of medicines, readiness audit RA-148: tea)
  R("marking-medicines", "ru-crpt", { hs: MEDICINES }, "registration", ru("Medicines for medical use are labelled with identification means: the producer applies them, and the importer, or the party shipping the medicines to Russia, enters the data in the national monitoring system («Честный знак») before the declaration is filed or at a customs warehouse",
    "Лекарственные препараты для медицинского применения маркируются средствами идентификации: их наносит производитель, а сведения в государственную информационную систему мониторинга («Честный знак») вносит импортер или отправитель в Россию до подачи декларации либо на таможенном складе"),
    "before-import", [...cite("ru-pp-1556-2018", "A1-4", "A1-9-1", "A1-37"), ...cite("ru-fz-61-2010", "67")], "text", { by: "importer" }),
  // ---------------------------------------------------------------- alcohol (Росалкогольтабакконтроль, 171-ФЗ)
  // (a wine from Italy was asked for nothing beyond the invoice: neither the importer's licence nor the special marks,
  // 29 November; lists.ts ALCOHOL says which goods)
  R("alcohol-licence", "ru-ratk", { hs: ALCOHOL }, "licence", ru("Imported only by an organisation holding Rosalkogoltabakkontrol's licence for the purchase, storage and supply of alcohol products",
    "Ввозится только организацией, имеющей лицензию Росалкогольтабакконтроля на закупку, хранение и поставки алкогольной продукции"),
    "before-import", alcohol("18"), "text", { by: "importer" }),
  R("alcohol-marks", "ru-ratk", { hs: ALCOHOL_MARKED }, "registration", ru("Federal special marks: the importer applies for them through EGAIS before the goods are imported, and they are applied in Russia, unless the producer is on the Government's list and applies them where it produces; none under customs transit",
    "Федеральные специальные марки: импортер подает заявление на их получение через ЕГАИС до ввоза, и марки наносятся на территории России, если производитель не включен в перечень Правительства и не наносит их в местах производства; не наносятся при таможенном транзите"),
    "before-import", alcohol("12"), "text", { by: "importer" }),
  // (ТР ЕАЭС 047/2018 comes into force on 1 January 2027; the documents of conformity given before lapse that day, and what
  // was put on the market before circulates to the end of its shelf life; the Commission has adopted no list of the
  // products whose customs declaration carries its document, so customs doesn't ask for it: QA RG-10; tech-regs.ts)
  R("alcohol-conformity", "ru-rsa", { all: [{ hs: ALCOHOL_PRODUCTS }, { from: "2027-01-01" }] }, "document", ru("Alcohol products are put on the market with a declaration of conformity to TR EAEU 047/2018 registered in the unified register: for a batch the importer may declare it (scheme 4d), for products made in series the producer or the person it authorises (3d, 6d); a certificate instead, if the applicant chooses; a new kind of alcohol product is registered by the state. Documents of conformity given before 1 January 2027 lapse that day",
    "Алкогольная продукция выпускается в обращение с декларацией о соответствии ТР ЕАЭС 047/2018, зарегистрированной в едином реестре: для партии ее может принять импортер (схема 4д), для продукции, выпускаемой серийно, — изготовитель или уполномоченное им лицо (схемы 3д, 6д); по выбору заявителя — сертификат соответствия; алкогольная продукция нового вида проходит государственную регистрацию. Документы об оценке соответствия, выданные или принятые до 1 января 2027 г., действуют не позднее этого дня"),
    "after-release", [...cite("tr-eaeu-047", "A1-42", "A1-44", "A1-45", "A1-46"), ...cite("eec-council-62-2026", "D1"), ...cite("eec-board-61-2019", "D1"), ...cite("eec-board-99-2022")], "text", { by: "importer" }),
  // ---------------------------------------------------------------- tobacco and nicotine (Росалкогольтабакконтроль, 203-ФЗ)
  // (cigarettes were asked a declaration of conformity and their labelling, nicotine products only their labelling, and
  // neither the importer's licence: QA RG-10; lists.ts TOBACCO says which goods. Transit, temporary storage and what a
  // person brings for their own use are not put into circulation: the licence is the importer's who puts them in)
  R("tobacco-licence", "ru-ratk", { hs: TOBACCO }, "licence", ru("Put into circulation on import only by an organisation holding Rosalkogoltabakkontrol's licence for importing tobacco products and nicotine-containing products, or tobacco raw material and nicotine raw material; for an electronic nicotine delivery system, where it is sold filled with a nicotine liquid",
    "Вводится в оборот при ввозе только организацией, имеющей лицензию Росалкогольтабакконтроля на ввод в оборот при ввозе табачной продукции и никотинсодержащей продукции либо сырья и никотинового сырья; для электронной системы доставки никотина — если она поставляется заправленной никотинсодержащей жидкостью"),
    "before-import", tobacco("8", "14"), "text", { by: "importer" }),
  // (a condition on the goods, never a bar on the code: the list names ozone-depleting substances and wastes under codes
  // that hold other goods too, bitumen, air conditioners, every pesticide; QA RG-02)
  R("ntm-bans", "ru-rpn-nature", { agency: [7] }, "prohibition", ru("Not imported if the goods are ozone-depleting substances or products containing them the list names (section 1.1), hazardous wastes (1.2), or plant protection products and persistent organic pollutants (1.4)",
    "Не ввозятся, если товар — озоноразрушающие вещества или содержащая их продукция, названные в перечне (раздел 1.1), опасные отходы (раздел 1.2), средства защиты растений и стойкие органические загрязнители (раздел 1.4)"),
    "before-import", ntm, "list", { unmet: NOT_ADMITTED, onList: ru("The ban covers only the goods the list's sections name", "Запрет касается только товаров, названных в разделах единого перечня") }),
  // (section 2.7 names species, not codes, and the tariff marks no line from it. A line whose code is sturgeon, or whose
  // description names a species the table lists, asks the CITES permit (cites-species, cites-sturgeon) and, for
  // Appendix I, the import permit of Russia's authority (cites-import): rules on the code and the words of the line,
  // regulation/cites.ts. Where the code holds listed species and others (live animals and plants, fish, ivory and horn,
  // medicinal plants and resins, raw hides and furs, wood; never milled rice or tea; manual run 04) and the description
  // names none, the goods search says the permit may be needed: `cites`.)
  R("cites", "ru-rpn-nature", { all: [{ agency: [1, 2, 3] }, { hs: ["01", "03", "05", "06", "0208", "0210", "1211", "1301", "1604", "4101", "4102", "4103", "4301", "44"] }, { not: { hs: STURGEON } }] }, "licence", ru("Species of wild fauna and flora under CITES are imported with the CITES permit of the exporting country (a re-export certificate for specimens re-exported); for species of Appendix I also with the import permit of Russia's CITES administrative authority (section 2.7)",
    "Виды дикой фауны и флоры, подпадающие под действие СИТЕС, ввозятся с разрешением СИТЕС страны-экспортера (сертификатом на реэкспорт — для реэкспортируемых образцов); для видов приложения I — также с разрешением на импорт административного органа СИТЕС России (раздел 2.7)"),
    "before-import", [...ntm, ...cite("cites-1973", "III", "IV")], "list", { onList: ru("Where the goods are or contain a species the convention's appendices list", "Где товар является видом из приложений конвенции или содержит его"), paper: ru("CITES permit, where the species is listed", "разрешение СИТЕС, если вид включен в приложения") }),
  R("cites-species", "ru-rpn-nature", { all: [{ cites: "any" }, { not: { hs: STURGEON } }] }, "licence", ru("Goods of a species the CITES appendices list move on the CITES permit of the exporting country, or its re-export certificate, issued before the goods ship; the species is read from the Latin name on the invoice, the appendix from the table of section 2.7",
    "Товары видов, включенных в приложения к СИТЕС, перемещаются по разрешению СИТЕС страны-экспортера или ее сертификату на реэкспорт, выданному до отгрузки; вид определяется по латинскому названию в инвойсе, приложение — по таблице раздела 2.7"),
    "before-import", [...ntm, ...cite("cites-1973", "III", "IV", "V")], "text", { doc: "CITES", by: "exporter", ask: CITES_ASK }),
  // (sturgeon, caviar among it, is Acipenseriformes: all in Appendix II, and its administrative authority is
  // Rosrybolovstvo's, not Rosprirodnadzor's: the code says it, the goods search names that body)
  R("cites-sturgeon", "ru-rosrybolovstvo", { hs: STURGEON }, "licence", ru("Sturgeon and its products, caviar included, are Appendix II of CITES: they move on the CITES permit of the exporting country, or its re-export certificate, issued before the goods ship; Russia's administrative authority for them is Rosrybolovstvo",
    "Осетровые виды рыб и продукция из них, включая икру, включены в приложение II СИТЕС: они перемещаются по разрешению СИТЕС страны-экспортера или ее сертификату на реэкспорт, выданному до отгрузки; административный орган СИТЕС России для них — Росрыболовство"),
    "before-import", [...ntm, ...cite("cites-1973", "IV")], "text", { doc: "CITES", by: "exporter", ask: CITES_ASK, paper: ru("CITES permit of the exporting country", "разрешение СИТЕС страны-экспортера") }),
  R("cites-import", "ru-rpn-nature", { cites: 1 }, "licence", ru("Goods of a species in Appendix I of CITES also need the import permit of Russia's CITES administrative authority, issued before the goods ship (and the exporting country's export permit)",
    "Товары видов приложения I СИТЕС требуют также разрешения на импорт административного органа СИТЕС России, выданного до отгрузки (и разрешения на экспорт страны-экспортера)"),
    "before-import", [...ntm, ...cite("cites-1973", "III")], "text", { doc: "CITES", by: "importer", ask: { rule: "G-CITES-IMP", owner: "importer", due: "before_shipping", issuer: "ru-rpn-nature",
      label: ru("CITES import permit", "Разрешение СИТЕС на импорт"), note: ru("The import permit of Russia's CITES administrative authority for a species of Appendix I, before the goods ship", "Разрешение на импорт административного органа СИТЕС России для вида приложения I, до отгрузки товаров") } }),
  // (each section's own document, as its regulation (Decision 30's annexes in force) asks it for release for domestic
  // consumption: a licence for these; the act of state control for precious stones and metals, whose licence is for
  // export; a record in the unified register for radio; a conclusion for weapons. QA RG-03, RG-04, RG-05)
  R("licence-minpromtorg", "ru-minpromtorg", { agency: [6] }, "licence", ru("Released for domestic consumption on a licence of the Ministry of Industry and Trade: ozone-depleting substances (section 2.1), plant protection products (2.2), hazardous wastes (2.3), narcotic drugs, psychotropic substances and their precursors (2.12), poisonous substances (2.13)",
    "Помещаются под выпуск для внутреннего потребления по лицензии Минпромторга России: озоноразрушающие вещества (раздел 2.1), средства защиты растений (2.2), опасные отходы (2.3), наркотические средства, психотропные вещества и их прекурсоры (2.12), ядовитые вещества (2.13)"),
    "before-import", [...ntm, ...nt("A20-6", "A11-5", "A7-5", "A10-5", "A19-5")], "list", { by: "importer", onList: ru("Where the goods are those the sections name", "Где товар относится к названным в разделах единого перечня") }),
  R("precious-stones", "ru-gokhran", { agency: [16] }, "approval", ru("Precious stones are released for domestic consumption on the act of state control Gokhran issues (annex 13, point 7); rough natural diamonds on it and on the Kimberley Process certificate, without which they are not admitted (points 4, 6)",
    "Драгоценные камни помещаются под выпуск для внутреннего потребления при представлении акта государственного контроля, который выдает Гохран России (приложение 13, п. 7); необработанные природные алмазы — также сертификата Кимберлийского процесса, без которого их ввоз не допускается (пп. 4, 6)"),
    "before-import", [...nt("A13-4", "A13-6", "A13-7"), ...cite("ru-uk-1137-2010", "P19"), ...cite("ru-fz-41-1998", "26-2")], "list", { by: "importer",
      onList: ru("Where the goods are the stones the section names, by their code and their name both", "Где товар относится к драгоценным камням раздела 2.9 — и по коду, и по наименованию") }),
  R("precious-metals", "ru-assay", { agency: [17] }, "approval", ru("Precious metals, their articles and raw materials holding them are released for domestic consumption on the act of state control the Federal Assay Chamber issues after its control in the customs control zone of a specialised customs post, before the declaration is filed (annex 14, point 8)",
    "Драгоценные металлы, изделия из них и сырьевые товары, содержащие драгоценные металлы, помещаются под выпуск для внутреннего потребления при представлении акта государственного контроля, который Федеральная пробирная палата выдает по результатам контроля в зоне таможенного контроля специализированного таможенного поста до подачи декларации (приложение 14, п. 8)"),
    "before-import", [...nt("A14-8"), ...cite("ru-uk-1137-2010", "P19", "P19-1"), ...cite("ru-fz-41-1998", "26-2"), ...cite("ru-fts-971-2011")], "list", { by: "importer",
      onList: ru("Where the goods are of the precious metals tables 1 and 3 of section 2.10 name, by their code and their name both (watches, cables and spectacle frames only of precious metals); the declaration is filed at a specialised customs post, by a company on the Assay Chamber's special register", "Где товар относится к драгоценным металлам таблиц 1 и 3 раздела 2.10 — и по коду, и по наименованию (часы, кабели и оправы — только из драгоценных металлов); декларация подается на специализированный таможенный пост лицом, состоящим на специальном учете в Федеральной пробирной палате") }),
  R("encryption", "ru-fsb", { agency: [5] }, "licence", ru("Encryption (cryptographic) goods are imported under a notification in the EEC's unified register or under a licence (section 2.19); special technical means for covert information gathering under a licence (2.17)",
    "Шифровальные (криптографические) средства ввозятся по нотификации, зарегистрированной в едином реестре ЕЭК, или по лицензии (раздел 2.19); специальные технические средства для негласного получения информации — по лицензии (раздел 2.17)"),
    "before-import", ntm, "list", { by: "importer", onList: ru("Where the goods carry an encryption function or are such means", "Где товар выполняет шифровальную функцию или относится к таким средствам"), paper: ru("notification or licence", "нотификация или лицензия") }),
  R("radio", "ru-rkn", { agency: [11] }, "approval", ru("Radio-electronic means and high-frequency devices are released for domestic consumption on their record in the EEC's unified register or on a licence (annex 15, point 7); the radio frequency service's conclusion is for processing, temporary import and the free zones (point 8); with an encryption function, its notification besides (point 10)",
    "Радиоэлектронные средства и высокочастотные устройства помещаются под выпуск для внутреннего потребления при представлении сведений о включении в единый реестр ЕЭК или лицензии (приложение 15, п. 7); заключение радиочастотной службы — для переработки, временного ввоза и свободных зон (п. 8); при шифровальной функции — также нотификация (п. 10)"),
    "before-import", [...ntm, ...nt("A15-7", "A15-8", "A15-10")], "list", { by: "importer", onList: ru("Where the goods are radio-electronic means the regulation's annex 2 doesn't exempt", "Где товар является радиоэлектронным средством, не освобожденным приложением 2 к Положению") }),
  // (radio-electronic means built into other goods are in section 2.16 whatever the goods' code, its note 2: an unmanned
  // aircraft whose invoice names its transmitter is asked the permit document the section names, as a radio-electronic
  // means is: the record in the unified register or a licence, or the radio frequency service's conclusion)
  R("radio-builtin", "ru-rkn", { radio: true }, "approval", ru("Radio-electronic means built into other goods, an unmanned aircraft's transmitter among them, come under section 2.16 whatever the goods' code (its note 2): the goods are released for domestic consumption on the record in the EEC's unified register or on a licence, or, for processing, temporary import and the free zones, on the conclusion (permit document) of the radio frequency service (annex 15)",
    "Радиоэлектронные средства, встроенные в другие товары, в том числе радиопередатчик беспилотного аппарата, относятся к разделу 2.16 вне зависимости от кода товара (примечание 2 к разделу): товары помещаются под выпуск для внутреннего потребления при представлении сведений о включении в единый реестр ЕЭК или лицензии, а для переработки, временного ввоза и свободных зон — заключения (разрешительного документа) радиочастотной службы (приложение 15)"),
    "before-import", [...ntm, ...nt("A15-7", "A15-8")], "text", { doc: "AGENCY", by: "importer",
      ask: { rule: "G-AGENCY", owner: "importer", due: "before_shipping", issuer: "ru-rkn", note: ru("The permit document of section 2.16 for the transmitter built into the goods: the record in the unified register, a licence or the radio frequency service's conclusion", "Разрешительный документ раздела 2.16 на встроенный в товар передатчик: сведения о включении в единый реестр, лицензия или заключение радиочастотной службы") } }),
  R("weapons", "ru-rosgvardia", { agency: [10] }, "approval", ru("Civilian and service weapons, their main parts and cartridges are imported on the conclusion (permit document) on the form of EEC Board Decision No. 45 of 16 May 2012 (annex 17, point 5); those of section 1.6 are not imported",
    "Гражданское и служебное оружие, его основные (составные) части и патроны ввозятся при наличии заключения (разрешительного документа) по форме, утвержденной Решением Коллегии ЕЭК от 16.05.2012 № 45 (приложение 17, п. 5); оружие раздела 1.6 не ввозится"),
    "before-import", [...ntm, ...nt("A17-5")], "list", { by: "importer", onList: ru("Where the goods are weapons, their main parts or cartridges: knives of 8211 and antiques only if they are weapons", "Где товар является оружием, его основными частями или патронами: ножи товарной позиции 8211 и антиквариат — только если они являются оружием") }),
];

/** A requirement by its id. */
export const REQUIREMENT: Record<string, Requirement> = Object.fromEntries(REQUIREMENTS.map((r) => [r.id, r]));
