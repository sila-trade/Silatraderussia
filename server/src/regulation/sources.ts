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
   * of wordings (`api`), an act on the EAEU's legal portal compared by its files and the acts it lists as amending it, or
   * the official portal's newest acts of a body (`acts`), compared act by act, so a new act is a line of its own */
  kind?: "page" | "file" | "pravo" | "eaeu" | "acts";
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
  /** read this often, in hours, where it must be sooner than the watcher's usual interval: a page whose new file changes
   * a rate from the day it is published */
  everyHours?: number;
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

// (the official publication portal's newest acts of the bodies whose acts change what an import takes, a search by the
// signing body and a word of the act's name, read daily: a new act is a new line, with its day, number and name, for
// the reviewer, before any act Sila already watches is amended by it (QA RF-06). The portal answers from abroad.)
const PRAVO_PUBLICATION = "http://publication.pravo.gov.ru/api/Documents";
const NEW_ACTS: [id: string, body: string, word: string, publisher: Bi, title: Bi, rules: string[]][] = [
  ["gov-import", "8005d8c9-4b6d-48d3-861a-2a37e69fccb3", "ввоз", { en: "Government of the Russian Federation", ru: "Правительство Российской Федерации" },
    { en: "New acts of the Government on imports (bans, restrictions, quotas)", ru: "Новые акты Правительства о ввозе (запреты, ограничения, квоты)" }, ["restricted", "embargo", "ua-ban", "ntm-bans", "licence-minpromtorg"]],
  ["gov-duties", "8005d8c9-4b6d-48d3-861a-2a37e69fccb3", "таможенных", { en: "Government of the Russian Federation", ru: "Правительство Российской Федерации" },
    { en: "New acts of the Government on customs duties and rates", ru: "Новые акты Правительства о таможенных пошлинах и ставках" }, []],
  ["gov-recycling", "8005d8c9-4b6d-48d3-861a-2a37e69fccb3", "утилизационного сбора", { en: "Government of the Russian Federation", ru: "Правительство Российской Федерации" },
    { en: "New acts of the Government on the recycling fee", ru: "Новые акты Правительства об утилизационном сборе" }, ["recycling-passport"]],
  ["gov-marking", "8005d8c9-4b6d-48d3-861a-2a37e69fccb3", "маркировки", { en: "Government of the Russian Federation", ru: "Правительство Российской Федерации" },
    { en: "New acts of the Government on goods marking", ru: "Новые акты Правительства о маркировке товаров" }, ["marking", "marking-medicines"]],
  ["president-measures", "225698f1-cfbc-4e42-9caa-32f9f7403211", "экономических мер", { en: "President of the Russian Federation", ru: "Президент Российской Федерации" },
    { en: "New decrees of the President on special economic measures", ru: "Новые указы Президента о специальных экономических мерах" }, ["embargo", "rsn-unfriendly"]],
  // (who sets Russia's sanctions and how, RC-10: the President decides special economic measures by decree (281-ФЗ,
  // above) and measures against unfriendly states' actions under 127-ФЗ, whose amendments come as federal laws; the
  // Government implements each decree by a resolution "о мерах по реализации Указа", with its lists of goods and persons)
  ["gov-measures", "8005d8c9-4b6d-48d3-861a-2a37e69fccb3", "реализации Указа Президента", { en: "Government of the Russian Federation", ru: "Правительство Российской Федерации" },
    { en: "New acts of the Government implementing the President's decrees (special economic measures, their lists of goods and persons)", ru: "Новые акты Правительства о реализации указов Президента (специальные экономические меры, перечни товаров и лиц)" }, ["embargo", "rsn-unfriendly"]],
  // (the companies under special economic measures, the lists of ПП № 851 Sila screens against, screening/pp851.ts: the
  // acts amending them are named for the resolution, or for the list, never for the decree; both searches found every
  // one to October 2025 on the portal, 7 December 2026)
  ["gov-851", "8005d8c9-4b6d-48d3-861a-2a37e69fccb3", "от 11 мая 2022 г. № 851", { en: "Government of the Russian Federation", ru: "Правительство Российской Федерации" },
    { en: "New acts of the Government amending Resolution No. 851 (the companies under special economic measures)", ru: "Новые акты Правительства об изменении постановления № 851 (юридические лица под специальными экономическими мерами)" }, []],
  ["gov-851-lists", "8005d8c9-4b6d-48d3-861a-2a37e69fccb3", "в отношении которых применяются специальные экономические меры", { en: "Government of the Russian Federation", ru: "Правительство Российской Федерации" },
    { en: "New acts of the Government amending the lists of companies under special economic measures", ru: "Новые акты Правительства об изменении перечней юридических лиц под специальными экономическими мерами" }, []],
  ["laws-measures", "225698f1-cfbc-4e42-9caa-32f9f7403211", "мерах воздействия", { en: "President of the Russian Federation", ru: "Президент Российской Федерации" },
    { en: "New federal laws on measures against unfriendly states' actions (127-ФЗ and its kin)", ru: "Новые федеральные законы о мерах воздействия (противодействия) на недружественные действия иностранных государств (127-ФЗ и связанные)" }, []],
  ["fcs", "fbd0ee1f-dbe6-471b-a56c-3d521e53ff16", "", { en: "Federal Customs Service of Russia", ru: "Федеральная таможенная служба" },
    { en: "New orders of the Federal Customs Service", ru: "Новые приказы ФТС России" }, ["declaration", "invoice"]],
  ["minpromtorg-goods", "852b803d-4d5b-4ed1-aaca-03284c0bc35e", "товаров", { en: "Ministry of Industry and Trade", ru: "Министерство промышленности и торговли Российской Федерации" },
    { en: "New orders of the Ministry of Industry and Trade on goods (parallel import list, licences)", ru: "Новые приказы Минпромторга о товарах (перечень параллельного импорта, лицензии)" }, ["trademark", "licence-minpromtorg"]],
  ["minfin-customs", "d9083206-f107-40ab-bdb3-92ffd465ecfe", "таможенных", { en: "Ministry of Finance", ru: "Министерство финансов Российской Федерации" },
    { en: "New orders of the Ministry of Finance on customs payments", ru: "Новые приказы Минфина о таможенных платежах" }, []],
  ["fsvps", "b5457ff1-b295-467f-8926-c268b6272b9c", "", { en: "Rosselkhoznadzor", ru: "Россельхознадзор" },
    { en: "New orders of Rosselkhoznadzor", ru: "Новые приказы Россельхознадзора" }, ["vet-control", "vet-certificate", "vet-permit", "vet-register", "phyto-control"]],
  ["minselkhoz-vet", "9cfe6042-6bc2-449a-8190-779123113d73", "ветеринарных", { en: "Ministry of Agriculture", ru: "Министерство сельского хозяйства Российской Федерации" },
    { en: "New orders of the Ministry of Agriculture on veterinary rules", ru: "Новые приказы Минсельхоза о ветеринарных правилах" }, ["vet-control", "vet-certificate"]],
  ["rosfinmonitoring", "8d31525e-fafc-4590-8580-422f588d20c9", "", { en: "Rosfinmonitoring", ru: "Федеральная служба по финансовому мониторингу" },
    { en: "New orders of Rosfinmonitoring", ru: "Новые приказы Росфинмониторинга" }, []],
  // (the bodies whose new acts change a document Sila asks for, B-01: a word of the act's name keeps the searches off the
  // bodies' staff orders. The Bank of Russia's own Directions come to the portal only where registered with the Ministry
  // of Justice or signed jointly: its currency-control acts are read at its own site, `cbr-currency-control` below)
  ["rospotrebnadzor", "301a6637-bc92-4bb5-9333-88df74026192", "регистрации", { en: "Rospotrebnadzor", ru: "Роспотребнадзор" },
    { en: "New orders of Rospotrebnadzor on state registration", ru: "Новые приказы Роспотребнадзора о государственной регистрации" }, ["sgr", "sgr-part"]],
  ["fsrar", "db81d9bd-0f08-4fea-a8db-f67b8f9ce5d2", "алкогольной", { en: "Rosalkogoltabakkontrol", ru: "Росалкогольтабакконтроль" },
    { en: "New orders of Rosalkogoltabakkontrol on alcohol products", ru: "Новые приказы Росалкогольтабакконтроля об алкогольной продукции" }, ["alcohol-licence", "alcohol-marks"]],
  ["cbr", "28f01466-a630-4a8d-8478-944896e73d2a", "Указание", { en: "Bank of Russia", ru: "Банк России" },
    { en: "New Directions of the Bank of Russia published on the official portal", ru: "Новые указания Банка России, опубликованные на официальном портале" }, ["B-CONTRACT"]],
];
const newActs = (): Source[] => NEW_ACTS.map(([id, body, word, publisher, title, rules]) => ({
  id: `acts:${id}`, publisher, title, rules, kind: "acts", everyHours: 24,
  url: `${PRAVO_PUBLICATION}?${new URLSearchParams({ SignatoryAuthorityId: body, ...(word ? { Name: word } : {}), PageSize: "30", Index: "1" })}` }));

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
    rules: ["G-VET", "G-PHYTO", "G-IMPPERMIT", "vet-register", "rsn-unfriendly"],
    homeOnly: true,
  },
  {
    id: "eec-ntm",
    publisher: { en: "Eurasian Economic Commission", ru: "Евразийская экономическая комиссия" },
    title: { en: "The single list of goods under bans or restrictions", ru: "Единый перечень товаров, к которым применяются запреты или ограничения" },
    url: "https://eec.eaeunion.org/comission/department/catr/nontariff/",
    rules: ["ntm-bans", "licence-minpromtorg", "encryption", "radio", "weapons", "cites"],
  },
  // (the ЕТТ ЕАЭС as the Commission publishes it: the decisions amending it, its chapters' and its notes' files by their
  // names, which carry each one's date; a new file is a new wording of the tariff, rebuilt with scripts/tariff/ru/build.sh
  // and imported as a version of its own. Read daily, as a rate changes from the day an act sets: QA RF-09)
  {
    id: "eec-ett",
    publisher: { en: "Eurasian Economic Commission", ru: "Евразийская экономическая комиссия" },
    title: { en: "The EAEU Common Customs Tariff: its chapters and notes", ru: "Единый таможенный тариф ЕАЭС: группы и примечания" },
    url: "https://eec.eaeunion.org/comission/department/catr/ett/",
    rules: ["B-INV", "O-COO"],
    from: /^от 14 сентября 2021 г\. № 80$/, until: /^Министерство экономики Республики Армения/,
    files: /\/catr\/ett\/.*\.pdf$/i,
    everyHours: 24,
  },
  // (the Commission's average monthly price of raw sugar on the New York exchange, a file a month by the 15th: it picks the
  // code, and so the duty, of cane and flavoured sugar the month after. A new month's file is read into
  // regulation/sugar-prices.ts with scripts/tariff/ru/sugar_prices.py: QA RF-10)
  {
    id: "eec-sugar-prices",
    publisher: { en: "Eurasian Economic Commission", ru: "Евразийская экономическая комиссия" },
    title: { en: "Average monthly price of raw sugar on the New York exchange", ru: "Среднемесячная цена на сахар-сырец на Нью-Йоркской товарно-сырьевой бирже" },
    url: "https://eec.eaeunion.org/comission/department/catr/monitoring/monitoring_sugar.php",
    rules: ["B-INV"],
    from: /^Мониторинг цен на сахар-сырец на Нью-Йоркской товарно-сырьевой бирже$/, until: /^Министерство экономики Республики Армения/,
    files: /\/upload\/.*\.pdf$/i,
    everyHours: 24,
  },
  // (the Bank of Russia's acts on currency control, 181-И and the Directions that amend it: its site's list of legal acts under
  // the topic «Валютный контроль», newest first. The Bank's site answers from outside Russia over plain http only, and not
  // for the watcher's HTTPS: read once Sila runs there, B-01)
  {
    id: "cbr-currency-control",
    publisher: { en: "Bank of Russia", ru: "Банк России" },
    title: { en: "Legal acts of the Bank of Russia on currency control (Instruction 181-I and its amendments)", ru: "Правовые акты Банка России: валютный контроль (Инструкция 181-И и изменяющие её указания)" },
    url: "https://www.cbr.ru/na/?la.Search=&la.TagId=52&la.VidId=&la.Date.Time=Any&la.Date.DateFrom=&la.Date.DateTo=",
    // (the contract a declaration rests on carries the unique number its bank gives under 181-И: catalog.ts B-CONTRACT)
    rules: ["B-CONTRACT"],
    from: /^Любая тема$/, until: /^Архив$/, ignore: [/^Загрузка/], homeOnly: true,
  },
  // (the Union's legal portal's newest acts of the Council, the Board and the Commission, where the Board's and the
  // Council's new decisions are published, B-01; legalacts.eaeunion.org is not used. A new decision is a new block of lines.)
  {
    id: "eaeu-new-decisions",
    publisher: { en: "Eurasian Economic Commission", ru: "Евразийская экономическая комиссия" },
    title: { en: "The Union's legal portal: the newest decisions and orders of the Board and the Council", ru: "Правовой портал Союза: новые решения и распоряжения Коллегии и Совета Комиссии" },
    url: "https://docs.eaeunion.org/documents/",
    rules: ["ntm-bans", "licence-minpromtorg", "conformity-certificate", "vet-control", "B-INV"],
    from: /^Дата опубликования документа$/, until: /^Ответственный департамент$/, everyHours: 24,
  },
  // (the decisions that introduce, extend, review or end a measure of the Union's trade defence: the Commission's register
  // of measures, remedies.eaeunion.org, is an application with no public text to read, so the decisions that set them are
  // read where they are published, in a search of the legal portal, newest first)
  {
    id: "eaeu-trade-defence",
    publisher: { en: "Eurasian Economic Commission", ru: "Евразийская экономическая комиссия" },
    title: { en: "Decisions on anti-dumping, countervailing and safeguard measures", ru: "Решения об антидемпинговых, компенсационных и специальных защитных мерах" },
    url: `https://docs.eaeunion.org/documents/search/?q=${encodeURIComponent("антидемпинговой пошлины")}&sort=1&sort_direction=desc`,
    rules: ["B-INV"],
    from: /^Номер документа$/, until: /^Ответственный департамент$/, everyHours: 24,
  },
  // (the Commission's Department of Internal Market Protection: its notices of investigations opened, extended and ended, and
  // of the reports published, which come before the Board's decision that sets or ends a measure; a page of text, read daily)
  {
    id: "eec-trade-defence-notices",
    publisher: { en: "Eurasian Economic Commission", ru: "Евразийская экономическая комиссия" },
    title: { en: "Department of Internal Market Protection: notices on anti-dumping, countervailing and safeguard investigations", ru: "Департамент защиты внутреннего рынка: уведомления о расследованиях (антидемпинговых, компенсационных и специальных защитных)" },
    url: "https://eec.eaeunion.org/comission/department/podm/",
    rules: ["B-INV"],
    everyHours: 24,
  },
  // (the Commission's register of measures in force, «Действующие меры»: an application that draws its list in the browser, so
  // the page read as text holds no list; it is listed so the connections show it, and a change is read from the two sources
  // above. A page that can't be read as text is reported, not trusted, so no change is ever missed silently)
  {
    id: "eaeu-trade-defence-register",
    publisher: { en: "Eurasian Economic Commission", ru: "Евразийская экономическая комиссия" },
    title: { en: "The register of trade-defence measures in force (an application: its list is drawn in the browser)", ru: "Реестр действующих мер защиты внутреннего рынка (приложение: перечень строится в браузере)" },
    url: "https://remedies.eaeunion.org/dimd/ru/security",
    rules: ["B-INV"],
  },
  // (the protocols that amend the Union Customs Code, as the official portal publishes the treaties, searched by the treaty's
  // name, compared by its bytes: a new protocol is put to the reviewer, B-01)
  {
    id: "pravo-tk-eaeu-protocols",
    publisher: { en: "Government of the Russian Federation", ru: "Правительство Российской Федерации" },
    title: { en: "The Treaty on the Union Customs Code and the protocols amending it", ru: "Договор о Таможенном кодексе Евразийского экономического союза и протоколы о внесении изменений" },
    url: `http://publication.pravo.gov.ru/api/Documents?Name=${encodeURIComponent("Договор о Таможенном кодексе")}&PageSize=30&Index=1`,
    rules: ["declaration", "invoice"],
    kind: "file",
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
  // (Russia's agreements on the trade regime with Abkhazia and South Ossetia: their protocols on the official publication
  // portal, searched by the agreement's name, compared by its bytes; a new protocol is put to the reviewer, RC-13)
  ...([["AB", "Абхазия", "Abkhazia"], ["OS", "Южная Осетия", "South Ossetia"]] as const).map(([cc, ru, en]) => ({
    id: `pravo-${cc.toLowerCase()}-trade-protocols`,
    publisher: { en: "Government of the Russian Federation", ru: "Правительство Российской Федерации" },
    title: { en: `The agreement on the trade regime in goods with ${en} and the protocols amending it`, ru: `Соглашение о режиме торговли товарами с Республикой ${ru} и протоколы о внесении изменений в него` },
    url: `http://publication.pravo.gov.ru/api/Documents?Name=${encodeURIComponent(`${ru} о режиме торговли товарами`)}&PageSize=30&Index=1`,
    rules: [`O-COO-${cc}`, "origin-fta-ab-os"],
    kind: "file" as const,
  })),
  // (the CIS free trade area's treaty: its card on the CIS's register, the page the corpus read it from
  // (scripts/law/sources.json), watched by its bytes beside the text in force (law:cis-fta-2011), so a change in who is
  // party to it, Moldova's above all, reaches the reviewer. What the card lists wasn't read offline. CW-10)
  {
    id: "cis-fta-2011-parties",
    publisher: { en: "CIS Executive Committee", ru: "Исполнительный комитет СНГ" },
    title: { en: "Treaty on a Free Trade Area of 18 October 2011: the states party to it", ru: "Договор о зоне свободной торговли от 18.10.2011: участники" },
    url: "https://cis.minsk.by/reestrv2/api/v1/document/3183",
    rules: ["O-COO-MD", "O-COO-TJ", "O-COO-UZ", "origin-fta-cis", "origin-fta-cis93"],
    kind: "file",
  },
  // (the FCS's pages on the CIS free trade area and on Georgia's: the agreements and rules of origin each applies, the
  // bodies that issue form CT-1, and the notes; the files they link count, so a new wording under a new file's name is a
  // change. QA4: Azerbaijan and Georgia under their bilateral agreements, Uzbekistan and Turkmenistan under the 1993 rules)
  {
    id: "fcs-fta-cis",
    publisher: { en: "Federal Customs Service of Russia", ru: "Федеральная таможенная служба" },
    title: { en: "Free trade areas: the CIS (agreements, rules of origin, bodies issuing form CT-1)", ru: "Зоны свободной торговли: СНГ (соглашения, правила происхождения, органы, выдающие сертификаты СТ-1)" },
    url: "https://customs.gov.ru/uchastnikam-ved/informacziya-o-klassifikaczii-i-proisxozhdenii-tovara/zony-svobodnoj-torgovli/sng",
    rules: ["O-COO-AZ", "O-COO-MD", "O-COO-TJ", "O-COO-TM", "O-COO-UZ", "origin-fta-cis", "origin-fta-cis93", "origin-fta-tm"],
    from: /^СНГ$/, until: /^Ваш браузер устарел/, files: /\/storage\/document\/[^"]+\.(pdf|docx?|xlsx?)$/i, homeOnly: true,
  },
  {
    id: "fcs-fta-ge",
    publisher: { en: "Federal Customs Service of Russia", ru: "Федеральная таможенная служба" },
    title: { en: "Free trade areas: Georgia (the agreement and the note on certificates of origin)", ru: "Зоны свободной торговли: Грузия (соглашение и нота о сертификатах происхождения)" },
    url: "https://customs.gov.ru/uchastnikam-ved/informacziya-o-klassifikaczii-i-proisxozhdenii-tovara/zony-svobodnoj-torgovli/gruziya",
    rules: ["O-COO-GE", "origin-fta-ge"],
    from: /^Грузия$/, until: /^Ваш браузер устарел/, files: /\/storage\/document\/[^"]+\.(pdf|docx?|xlsx?)$/i, homeOnly: true,
  },
  // (the acts amending Government Decree 1716-83, the list of goods of Ukraine's origin or dispatch banned from import, as
  // the official portal publishes them: its search by the decree's number, compared by its bytes; an act amending several
  // at once names it only inside)
  {
    id: "pravo-pp-1716-83-amendments",
    publisher: { en: "Government of the Russian Federation", ru: "Правительство Российской Федерации" },
    title: { en: "Acts amending Government Decree No. 1716-83 of 29 December 2018 (goods banned from Ukraine)", ru: "Акты о внесении изменений в постановление Правительства РФ от 29.12.2018 № 1716-83 (запрет ввоза товаров из Украины)" },
    url: `http://publication.pravo.gov.ru/api/Documents?Name=${encodeURIComponent("1716-83")}&PageSize=30&Index=1`,
    rules: ["ua-ban", "ua-ban-named"],
    kind: "file",
  },
  // (which customs post registers a declaration, В-24: the orders of the Ministry of Finance on it are in the corpus as
  // published; the acts amending each, found on the official portal by the order's day and number, compared by their
  // bytes, so a new one reaches the reviewer. On 8 December 2026 the search for № 45н found its two, № 19н and № 126н)
  ...([["45n", "от 8 апреля 2025 г. № 45н", "No. 45n of 8 April 2025 (the posts that register declarations; customs' system distributes electronic declarations among them)", "от 08.04.2025 № 45н (полномочия таможенных органов по регистрации деклараций; распределение электронных деклараций)"],
    ["130n", "от 12 сентября 2025 г. № 130н", "No. 130n of 12 September 2025 (the posts that register declarations under the free customs zone procedure)", "от 12.09.2025 № 130н (таможенные посты, регистрирующие декларации при процедуре свободной таможенной зоны)"]] as const).map(([k, name, en, ru]) => ({
    id: `pravo-minfin-${k}-amendments`,
    publisher: { en: "Ministry of Finance", ru: "Министерство финансов Российской Федерации" },
    title: { en: `Acts amending the Ministry of Finance's Order ${en}`, ru: `Акты о внесении изменений в приказ Минфина России ${ru}` },
    url: `http://publication.pravo.gov.ru/api/Documents?Name=${encodeURIComponent(name)}&PageSize=30&Index=1`,
    rules: [],
    kind: "file" as const,
  })),
  // (Rosselkhoznadzor's page of restrictions on Japan's goods: each instruction, with its number and day)
  {
    id: "fsvps-jp-restrictions",
    publisher: { en: "Rosselkhoznadzor", ru: "Россельхознадзор" },
    title: { en: "Japan: restrictions on imports", ru: "Япония: ограничения на ввоз" },
    url: "https://fsvps.gov.ru/importexport/yaponiya/ogranicheniya-na-vvoz-174/",
    rules: ["rsn-jp-fish", "rsn-unfriendly", "G-VET"],
    from: /^Япония\. Ограничения на ввоз$/,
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

// (the Commission's pages of the current wordings of the lists and regulations it keeps beside the decisions as adopted: each
// page's text and its files by their names, so a new wording posted under a new file's name is seen, not only a change of the
// first file's bytes (B-01, L1-11). Where each page's content starts; all end at the member states' ministries)
const CURRENT_PAGES: Record<string, RegExp> = {
  "sanitarnye-mery.php": /^Санитарные меры$/,
  "veterinarno-sanitarnye-mery.php": /^Ветеринарно-санитарные меры$/,
  "karantinnye-fitosanitarnye-mery.php": /^Карантинные фитосанитарные меры$/,
  "ep.new.php": /^Единый перечень товаров, к которым применяются меры нетарифного регулирования/,
};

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
    // (the current wording of a list or regulation the Commission keeps on its page: the page, by its text and the names of
    // the files it links)
    else if (t.id.endsWith("-current") && u.host === "eec.eaeunion.org" && CURRENT_PAGES[u.pathname.split("/").pop()!])
      out.push({ id: `law:${t.id}`, publisher, title: inst.title, url: t.source.url, rules, from: CURRENT_PAGES[u.pathname.split("/").pop()!], until: /^Министерство экономики Республики Армения/,
        files: /\/upload\/.*\.(pdf|docx?)$/i });
    // (an act as the portal's publication service published it, as the Commission's site keeps it, as the CIS's register
    // keeps its text in force, as the Bank of Russia, the railways' organisation or a treaty's depositary publishes it: its
    // file, watched by its bytes. The Bank's site answers from outside Russia over plain http only: read once Sila runs there)
    else if (t.source.files?.[0])
      out.push({ id: `law:${t.id}`, publisher, title: inst.title, url: t.source.files[0], rules, kind: "file", ...(/(^|\.)cbr\.ru$/.test(new URL(t.source.files[0]).host) ? { homeOnly: true } : {}) });
  }
  return out;
}

/**
 * A free trade regime's act the corpus holds no text of (a reference, law.ts: an agreement of the 1990s as a partner's
 * government or the Commission publishes it), watched at the address it was read from, by its bytes, where no source
 * above already reads that address (QA4).
 */
export function regimeActSources(): Source[] {
  const ids = [...new Set(Object.values(FTA_PROOF).flatMap((p) => Object.values(p.cite).flat().map((c) => c.law)))];
  return ids.map((id) => INSTRUMENT[id]).filter((i) => i?.text === "reference" && !BASE.some((s) => s.url === i.source)).map((i): Source => ({
    id: `law:${i.id}`, publisher: BODY[i.body]?.name ?? i.short, title: i.title, url: i.source,
    rules: REQUIREMENTS.filter((r) => r.cite.some((c) => c.law === i.id)).map((r) => r.id), kind: "file", ...(i.homeOnly ? { homeOnly: true } : {}) }));
}

export const SOURCES: Source[] = [...BASE, ...newActs(), ...corpusSources(), ...regimeActSources()];
