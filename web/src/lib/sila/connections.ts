import type { Bi } from "../i18n";

const b = (en: string, ru?: string): Bi => ({ en, ru });

// The sources Sila should be fed by that it can't read yet, each with what it would give and what connecting it takes
// (an agreement with the body that keeps it, or a subscription). What it already reads is on the server's status
// (ops/status.ts); this is the list worked down to make Sila industrial.

export type Pending = { name: Bi; gives: Bi; needs: Bi };

export const PENDING: Pending[] = [
  { name: b("Unified State Register of Legal Entities (Federal Tax Service)", "ЕГРЮЛ и ЕГРИП (ФНС России)"),
    gives: b("A Russian company's registration, OGRN, INN and KPP, address, activities and who acts for it without a power of attorney, confirmed at the source", "Регистрация российской компании, ОГРН, ИНН и КПП, адрес, виды деятельности и лицо, действующее без доверенности, подтвержденные в первоисточнике"),
    needs: b("The Federal Tax Service's extract service (egrul.nalog.ru), or a data provider that re-publishes the register", "Сервис выписок ФНС (egrul.nalog.ru) или поставщик данных, предоставляющий сведения реестра") },
  { name: b("Qualified electronic signatures and machine-readable powers of attorney", "Квалифицированная электронная подпись и машиночитаемые доверенности"),
    gives: b("The identity of whoever signs for a company, from their qualified certificate, and the power of attorney they sign under, checked in the register of machine-readable powers of attorney", "Личность подписанта по его квалифицированному сертификату и доверенность, по которой он подписывает, с проверкой в реестре машиночитаемых доверенностей (ФЗ № 63-ФЗ)"),
    needs: b("A connection to an accredited certification centre's verification service and to the register of machine-readable powers of attorney", "Подключение к сервису проверки аккредитованного удостоверяющего центра и к реестру МЧД") },
  { name: b("Federal Customs Service", "ФТС России"),
    gives: b("The register of customs representatives, and each declaration's status and release from the customs system", "Реестр таможенных представителей, статус каждой ДТ и выпуск товаров из информационной системы таможни"),
    needs: b("The register as the Service publishes it; an agreement with the Service, or a declaration software operator's connection, for the statuses", "Реестр в публикации ФТС; для статусов — соглашение с ФТС или подключение через оператора программ декларирования") },
  { name: b("Rosfinmonitoring's list of terrorists and extremists", "Перечень террористов и экстремистов Росфинмониторинга"),
    gives: b("The organisations and people Rosfinmonitoring lists as involved in extremism or terrorism, screened with the UN, EU, US and UK lists", "Организации и физические лица, которых Росфинмониторинг включил в перечень причастных к экстремизму или терроризму (ФЗ № 115-ФЗ, ст. 6), проверяемые вместе со списками ООН, ЕС, США и Великобритании"),
    needs: b("The list as Rosfinmonitoring publishes it, through its personal account for the organisations that must check it", "Перечень в публикации Росфинмониторинга, через личный кабинет организаций, обязанных по нему проверять") },
  { name: b("Accredited bodies and the registers of conformity documents", "Аккредитованные лица и реестры документов о соответствии"),
    gives: b("Which certification bodies and laboratories are accredited, and each certificate and declaration of conformity as registered, kept current", "Какие органы по сертификации и лаборатории аккредитованы, и каждый сертификат и декларация о соответствии в реестре, в актуальном виде"),
    needs: b("Rosaccreditation's open data (the register of accredited persons and the unified register of certificates and declarations)", "Открытые данные Росаккредитации (реестр аккредитованных лиц и единый реестр сертификатов соответствия и деклараций о соответствии)") },
  { name: b("Company registries abroad", "Реестры компаний за рубежом"),
    gives: b("A foreign supplier's registration number looked up at its country's registry (China's enterprise credit publicity system, Türkiye's MERSIS, India's MCA21), and refused at once when the registry doesn't hold it", "Регистрационный номер иностранного поставщика проверяется в реестре его страны (система публикации кредитной информации о предприятиях Китая, MERSIS в Турции, MCA21 в Индии) и сразу отклоняется, если в реестре его нет"),
    needs: b("A subscription to each registry's service, or to a company-data provider covering the suppliers' countries", "Подписка на сервис каждого реестра или на поставщика корпоративных данных, охватывающего страны поставщиков") },
  { name: b("OpenSanctions: sanctions, politically exposed people and ownership", "OpenSanctions: санкции, публичные должностные лица и собственность"),
    gives: b("More lists and spellings than the public lists Sila reads, politically exposed people with relatives and close associates, and companies a listed party controls; screened name by name: the company, who signs for it, and the account holder on its invoices", "Больше списков и вариантов написания, чем в публичных списках, которые читает Sila, публичные должностные лица с родственниками и близкими лицами, а также компании, контролируемые лицом из списка; проверка по каждому имени: компания, ее подписант и владелец счета в ее инвойсах"),
    needs: b("Pay per query (about €0.10 each), or a data licence to run it on Sila's own servers", "Оплата за запрос (около 0,10 € за каждый) или лицензия на данные для работы на собственных серверах Sila") },
  { name: b("Dun & Bradstreet (D-U-N-S)", "Dun & Bradstreet (D-U-N-S)"),
    gives: b("A foreign supplier matched to one company record by its name, address, registration and tax number, in most countries, with its payment record", "Иностранный поставщик сопоставляется с одной записью компании по наименованию, адресу, регистрационному и налоговому номеру в большинстве стран, с его платежной историей"),
    needs: b("A subscription", "Подписка") },
  { name: b("Account ownership with the banks", "Принадлежность счетов по данным банков"),
    gives: b("That the account on a supplier's invoices is the supplier's own, confirmed by its bank", "Что счет в инвойсах поставщика принадлежит самому поставщику, подтверждено его банком"),
    needs: b("Bank partnerships, or a payment network's account confirmation service", "Партнерства с банками или сервис подтверждения счета платежной сети") },
  { name: b("Animal disease outbreaks (WOAH)", "Вспышки болезней животных (ВОЗЖ)"),
    gives: b("The outbreaks a country notifies to the World Organisation for Animal Health (avian influenza, foot-and-mouth disease and its other listed diseases), shown to Sila's admin as an early signal against the open files with animal goods from that country; a ban counts only once Rosselkhoznadzor issues it", "Вспышки, о которых страна уведомляет Всемирную организацию здравоохранения животных (птичий грипп, ящур и другие болезни из ее перечня), показываются администратору Sila как ранний сигнал по открытым досье с товарами животного происхождения из этой страны; запрет учитывается только после его издания Rosselkhoznadzor"),
    needs: b("A feed from WAHIS, the organisation's information system (its public site has no documented data feed), or its agreement to reuse the notifications", "Поток данных из WAHIS, информационной системы организации (на ее публичном сайте нет документированного потока данных), или ее согласие на повторное использование уведомлений") },
  { name: b("Where the goods are (carriers and vessels)", "Где находятся товары (перевозчики и суда)"),
    gives: b("Sailings, arrivals and container events from the carriers, so dates move by themselves", "Отплытия, прибытия и события по контейнерам от перевозчиков, чтобы даты менялись сами"),
    needs: b("The carriers' track-and-trace connections, or a vessel-position subscription", "Подключения к системам отслеживания перевозчиков или подписка на позиции судов") },
];
