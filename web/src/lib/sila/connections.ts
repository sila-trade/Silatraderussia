import type { Bi } from "../i18n";

const b = (en: string, ru?: string): Bi => ({ en, ru });

// Every source Sila's signals are fed by (QA RF-06): what each gives, and what reading it takes. The open ones Sila reads
// by itself, and Sila's admin turns each on or off (server/src/ops/connections.ts); a source that answers only from
// Russia is read once Sila runs there or through its gateway there (RU_PROXY); the others wait for an agreement, a
// subscription, a personal account or a key. Sila's admin sees them all in one list, each with where it stands.

/** What reading a source takes: nothing (`open`); a server in Russia or the gateway there (`russia`); a key or account
 * set on the server (`key`); an agreement with the body that keeps it; a paid subscription; the personal account of an
 * organisation the law obliges to check it. */
export type Access = "open" | "russia" | "key" | "agreement" | "subscription" | "account";
/** The server's job that reads a source, switched on or off by Sila's admin as one. */
export type ConnectionJob = "regulation" | "screening" | "diligence" | "registries" | "fx" | "country-risk" | "benchmarks" | "anchoring";

export type Connection = { id: string; name: Bi; gives: Bi; access: Access; needs?: Bi; job?: ConnectionJob; /** the checks on the monitoring page that say how it reads */ checks?: string };

export const CONNECTIONS: Connection[] = [
  // ---------------------------------------------------------------- read by Sila itself
  { id: "regulation", job: "regulation", access: "open", checks: "regulation:",
    name: b("Official acts and the bodies' pages", "Официальные акты и страницы органов"),
    gives: b("Every act Sila's rules rest on, watched at its official source for a new wording, and the bodies' newest acts (the Government, the President, the FCS, the ministries, Rosselkhoznadzor, Rospotrebnadzor, Rosalkogoltabakkontrol, the Bank of Russia, and the Eurasian Economic Commission's decisions on its legal portal), each change for Sila's reviewer",
      "Каждый акт, на котором стоят правила Sila, под наблюдением в официальном источнике (новая редакция), и новые акты органов (Правительство, Президент, ФТС, министерства, Россельхознадзор, Роспотребнадзор, Росалкогольтабакконтроль, Банк России, решения Евразийской экономической комиссии на правовом портале Союза); каждое изменение — проверяющему Sila"),
    needs: b("The FCS's, Rosselkhoznadzor's, the Bank of Russia's and pravo.gov.ru's data service answer only from Russia: read through the gateway there, or once Sila runs there",
      "Сайты ФТС, Россельхознадзора, Банка России и сервис данных pravo.gov.ru отвечают только из России: чтение через шлюз в России или после переноса Sila в Россию") },
  { id: "fx", job: "fx", access: "open", checks: "reference:fx",
    name: b("Bank of Russia exchange rates", "Курсы валют Банка России"),
    gives: b("The official rates customs value and duties are worked out at", "Официальные курсы для таможенной стоимости и платежей") },
  { id: "diligence", job: "diligence", access: "open", checks: "diligence",
    name: b("Due diligence sources (GLEIF, VIES, RDAP, DNS)", "Источники проверки контрагентов (GLEIF, VIES, RDAP, DNS)"),
    gives: b("A foreign party's registration at the LEI register and the EU's VAT register, and its contact domain's age and mail records",
      "Регистрация иностранного контрагента в реестре LEI и реестре НДС ЕС, возраст его домена и почтовые записи") },
  { id: "country-risk", job: "country-risk", access: "open", checks: "reference:country-risk",
    name: b("FATF's lists of high-risk jurisdictions", "Списки ФАТФ: юрисдикции высокого риска"),
    gives: b("The countries the due diligence weighs a party by", "Страны, по которым взвешивается риск контрагента") },
  { id: "benchmarks", job: "benchmarks", access: "open", checks: "benchmarks",
    name: b("UN Comtrade import prices", "Цены импорта UN Comtrade"),
    gives: b("A price per kilogram by product and origin, beside a declared value", "Цена за килограмм по товару и происхождению рядом с заявленной стоимостью") },
  // Russia's sanctions lists, which Sila reads by itself (QA RC-10): a match is a flag for the reviewer, never a hold
  { id: "rosfinmonitoring", job: "screening", access: "open", checks: "sanctions:",
    name: b("Russia's sanctions lists", "Санкционные перечни России"),
    gives: b("Every company and signatory screened against Rosfinmonitoring's list of terrorists and extremists (115-FZ art. 6), the UN Security Council's consolidated list Russia applies (art. 7.5) and the lists of Government Resolution No. 851, each match shown with what the list says of the one it names",
      "Каждая компания и подписант проверяются по перечню террористов и экстремистов Росфинмониторинга (115-ФЗ, ст. 6), сводному перечню СБ ООН, который применяет Россия (ст. 7.5), и перечням постановления Правительства № 851; при совпадении показаны сведения перечня о названном в нем лице"),
    needs: b("The interdepartmental commission's freezing decisions (art. 7.4) reach only the organisations that must check them, through Rosfinmonitoring's personal account",
      "Решения межведомственной комиссии о замораживании (ст. 7.4) доступны только обязанным организациям, через личный кабинет на портале Росфинмониторинга") },
  { id: "egrul", job: "registries", access: "russia", checks: "registry:egrul",
    name: b("Unified State Register of Legal Entities (Federal Tax Service)", "ЕГРЮЛ и ЕГРИП (ФНС России)"),
    gives: b("A Russian company's registration, OGRN, INN and KPP, address, who acts for it without a power of attorney, and whether it is being wound up, checked at the source with the day of the check",
      "Регистрация российской компании, ОГРН, ИНН и КПП, адрес, лицо, действующее без доверенности, и не ликвидируется ли она, по первоисточнику и с датой сверки"),
    needs: b("egrul.nalog.ru answers only from Russia: the gateway there, or Sila running there", "egrul.nalog.ru отвечает только из России: шлюз в России или перенос Sila в Россию") },
  { id: "fts-representatives", job: "registries", access: "russia", checks: "registry:fts-representatives",
    name: b("Register of customs representatives (FCS)", "Реестр таможенных представителей (ФТС России)"),
    gives: b("That a broker is a customs representative in the register, and since when, checked with the day of the check", "Что брокер включен в реестр таможенных представителей и с какой даты, с датой сверки"),
    needs: b("The FCS's open data answer only from Russia: the gateway there, or Sila running there", "Открытые данные ФТС отвечают только из России: шлюз в России или перенос Sila в Россию") },
  { id: "anchoring", job: "anchoring", access: "key", checks: "ledger:anchors",
    name: b("Public chain", "Публичный блокчейн"),
    gives: b("Each batch of the evidence ledger fixed on a public chain, so no record can be rewritten unseen", "Каждый пакет журнала доказательств закрепляется в публичном блокчейне, чтобы запись нельзя было незаметно переписать"),
    needs: b("A funded key and the contracts on the chain (ANCHOR_*)", "Ключ с балансом и контракты в сети (ANCHOR_*)") },
  // ---------------------------------------------------------------- waiting for access
  { id: "fsa", access: "agreement",
    name: b("Unified register of certificates and declarations of conformity (Rosaccreditation)", "Единый реестр сертификатов соответствия и деклараций о соответствии (Росаккредитация)"),
    gives: b("Whether a certificate or declaration of conformity on a file is in force, ended or suspended, checked with the day of the check",
      "Действует, прекращен или приостановлен сертификат или декларация о соответствии в досье, с датой сверки"),
    needs: b("Rosaccreditation's FGIS API, which it connects organisations to on request (as it does the marketplaces): the public site has no interface for programs, and its open data are monthly archives of the month's changes, not a register to look a number up in",
      "API ФГИС Росаккредитации, к которому служба подключает организации по заявке (как маркетплейсы): у публичного сайта нет интерфейса для программ, а открытые данные — ежемесячные архивы изменений, а не реестр для поиска по номеру") },
  { id: "fts-statuses", access: "agreement",
    name: b("Declaration statuses from the customs system (FCS)", "Статусы ДТ из информационной системы таможни (ФТС России)"),
    gives: b("Each declaration's registration, decisions and release as customs records them", "Регистрация каждой ДТ, решения и выпуск так, как их фиксирует таможня"),
    needs: b("An agreement with the Service, or a declaration software operator's connection", "Соглашение с ФТС или подключение через оператора программ декларирования") },
  { id: "signatures", access: "agreement",
    name: b("Qualified electronic signatures and machine-readable powers of attorney", "Квалифицированная электронная подпись и машиночитаемые доверенности"),
    gives: b("The identity of whoever signs for a company, from their qualified certificate, and the power of attorney they sign under", "Личность подписанта по его квалифицированному сертификату и доверенность, по которой он подписывает (ФЗ № 63-ФЗ)"),
    needs: b("A connection to an accredited certification centre's verification service and to the register of machine-readable powers of attorney", "Подключение к сервису проверки аккредитованного удостоверяющего центра и к реестру МЧД") },
  { id: "foreign-registries", access: "subscription",
    name: b("Company registries abroad", "Реестры компаний за рубежом"),
    gives: b("A foreign supplier's registration number looked up at its country's registry (China's enterprise credit publicity system, Türkiye's MERSIS, India's MCA21)", "Регистрационный номер иностранного поставщика в реестре его страны (система публикации кредитной информации о предприятиях Китая, MERSIS в Турции, MCA21 в Индии)"),
    needs: b("A subscription to each registry's service, or to a company-data provider covering the suppliers' countries", "Подписка на сервис каждого реестра или на поставщика корпоративных данных, охватывающего страны поставщиков") },
  { id: "opensanctions", access: "subscription",
    name: b("OpenSanctions: sanctions, politically exposed people and ownership", "OpenSanctions: санкции, публичные должностные лица и собственность"),
    gives: b("More lists and spellings, politically exposed people with relatives and close associates, and companies a listed party controls", "Больше списков и вариантов написания, публичные должностные лица с родственниками и близкими лицами, компании под контролем лица из списка"),
    needs: b("Pay per query (about €0.10 each), or a data licence to run it on Sila's own servers", "Оплата за запрос (около 0,10 € за каждый) или лицензия на данные для работы на собственных серверах Sila") },
  { id: "dnb", access: "subscription",
    name: b("Dun & Bradstreet (D-U-N-S)", "Dun & Bradstreet (D-U-N-S)"),
    gives: b("A foreign supplier matched to one company record by its name, address, registration and tax number, with its payment record", "Иностранный поставщик сопоставляется с одной записью компании по наименованию, адресу, регистрационному и налоговому номеру, с его платежной историей"),
    needs: b("A subscription", "Подписка") },
  { id: "bank-accounts", access: "agreement",
    name: b("Account ownership with the banks", "Принадлежность счетов по данным банков"),
    gives: b("That the account on a supplier's invoices is the supplier's own, confirmed by its bank", "Что счет в инвойсах поставщика принадлежит самому поставщику, подтверждено его банком"),
    needs: b("Bank partnerships, or a payment network's account confirmation service", "Партнерства с банками или сервис подтверждения счета платежной сети") },
  { id: "woah", access: "agreement",
    name: b("Animal disease outbreaks (WOAH)", "Вспышки болезней животных (ВОЗЖ)"),
    gives: b("The outbreaks a country notifies to the World Organisation for Animal Health, shown to Sila's admin as an early signal against the open files with animal goods from that country; a ban counts only once Rosselkhoznadzor issues it",
      "Вспышки, о которых страна уведомляет Всемирную организацию здравоохранения животных, — ранний сигнал администратору Sila по открытым досье с товарами животного происхождения из этой страны; запрет учитывается только после его издания Россельхознадзором"),
    needs: b("A feed from WAHIS, the organisation's information system, or its agreement to reuse the notifications", "Поток данных из WAHIS, информационной системы организации, или ее согласие на повторное использование уведомлений") },
  { id: "carriers", access: "subscription",
    name: b("Where the goods are (carriers and vessels)", "Где находятся товары (перевозчики и суда)"),
    gives: b("Sailings, arrivals and container events from the carriers, so dates move by themselves", "Отплытия, прибытия и события по контейнерам от перевозчиков, чтобы даты менялись сами"),
    needs: b("The carriers' track-and-trace connections, or a vessel-position subscription", "Подключения к системам отслеживания перевозчиков или подписка на позиции судов") },
];

/** What the admin can switch: a source Sila reads itself, or through its gateway in Russia. */
export const switchable = (c: Connection) => !!c.job && (c.access === "open" || c.access === "russia");

/** Where a connection stands, as the server sees it: read and keeping up; read but behind or failing; switched off;
 * waiting for Russia (the gateway or a server there); waiting for access (an agreement, a subscription, an account, a
 * key). */
export type ConnectionState = "reading" | "behind" | "off" | "waiting-russia" | "needs-access";

/**
 * A connection's state from what the server has: its job switched on, whether it can reach Russia's sites, whether its
 * key or account is set, and its checks on the monitoring page (none failing is keeping up).
 */
export function connectionState(c: Connection, s: { on: boolean; inRussia: boolean; keyed: boolean; checks: { ok: boolean; waiting?: boolean }[] }): ConnectionState {
  if (c.access === "agreement" || c.access === "subscription" || ((c.access === "key" || c.access === "account") && !s.keyed)) return "needs-access";
  if (c.access === "russia" && !s.inRussia) return "waiting-russia";
  if (!s.on) return "off";
  // a source that answers only from Russia, read from abroad, is waiting: neither read nor behind (L1-12)
  return s.checks.some((x) => !x.ok) ? "behind" : s.checks.some((x) => x.waiting) ? "waiting-russia" : "reading";
}
