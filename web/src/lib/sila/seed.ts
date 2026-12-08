import { counted, msg, renderBi } from "./msg";
import { fmtDate } from "../format";
import { checked as ddChecked, domainOf } from "./diligence";
import { type Bi, listBi, ruOf } from "../i18n";
import { customsAt, DOC, POSTS, RULES } from "./catalog";
import { forAgency } from "./agency";
import { creditAsks } from "./bank";
import { addDays, addEvent, blDraft, buildChecklist, hash, isOpen, readDocument, recheck } from "./engine";
import { withEnv } from "./env";
import { reviewRecord } from "./filing";
import type { DocType, Doc, KybAlert, KybCheck, KybKey, Line, Mandate, Org, Payment, Person, Shipment, State } from "./types";
import { throughBanks } from "./types";
import { lineOf } from "./tariff";
import { rowQuestion } from "./regulation/rows";

// Seed data for the prototype. All companies, people, documents and numbers are fictional. Dates are relative to
// the moment the demo is (re)seeded, so the story always reads "now".

// A browser keeps its demo as it was seeded until this changes: raise it with every change to the seed's companies, people
// or files, or a browser seeded before them opens a seat whose company or person it doesn't hold (the owner's phone, 1
// December: the new party seats opened blank on a demo seeded on 23 November).
export const VERSION = 39;
const b = (en: string, ru?: string): Bi => ({ en, ru });

const ORGS: Org[] = [
  // trading companies: Russian importers
  { id: "gorizont", kind: "trading", profile: "importer", name: b("Gorizont Trade LLC", "ООО «Горизонт Трейд»"), short: b("Gorizont Trade", "Горизонт Трейд"), country: "RU", city: b("Moscow", "Москва"), verified: "verified", member: true, email: "import@gorizont-trade.ru", ids: { cr: "1187746512348", customsCode: "7714052367", kpp: "771401001" },
    // (its bank: the demo's own, so a credit or a collection it opens reaches the bank's seat; the owner, 1 December)
    partners: ["severny"] },
  { id: "dalprodukt", kind: "trading", profile: "importer", name: b("Dalprodukt LLC", "ООО «Дальпродукт»"), short: b("Dalprodukt", "Дальпродукт"), country: "RU", city: b("Vladivostok", "Владивосток"), verified: "verified", member: true, email: "ops@dalprodukt.ru", ids: { cr: "1192536018740", customsCode: "2540238410", kpp: "254001001" } },
  { id: "yugstroy", kind: "trading", profile: "importer", name: b("Yugstroy Materials LLC", "ООО «Югстрой Материалы»"), short: b("Yugstroy Materials", "Югстрой Материалы"), country: "RU", city: b("Novorossiysk", "Новороссийск"), verified: "verified", member: true, email: "logistics@yugstroy-m.ru", ids: { cr: "1172315004410", customsCode: "2315196640", kpp: "231501001" } },
  { id: "kap", kind: "trading", profile: "importer", name: b("Avtodetal Import LLC", "ООО «Автодеталь Импорт»"), short: b("Avtodetal Import", "Автодеталь Импорт"), country: "RU", city: b("Saint Petersburg", "Санкт-Петербург"), verified: "verified", member: true, email: "import@avtodetal-import.ru", ids: { cr: "1167847220980", customsCode: "7810612879", kpp: "781001001" } },
  // trading companies: foreign exporters and forwarders
  { id: "ningbo", kind: "trading", profile: "exporter", activity: "maker", name: b("Ningbo Everbright Lighting Co., Ltd.", "Ningbo Everbright Lighting Co., Ltd."), short: b("Ningbo Everbright Lighting", "Ningbo Everbright Lighting"), country: "CN", city: b("Ningbo, Zhejiang, China", "Нинбо, Чжэцзян, Китай"), verified: "verified", member: true, email: "export@everbright-light.cn", ids: {} },
  { id: "mumbai", kind: "trading", profile: "exporter", activity: "maker", name: b("Mumbai Spice Exports Pvt. Ltd.", "Mumbai Spice Exports Pvt. Ltd."), short: b("Mumbai Spice Exports", "Mumbai Spice Exports"), country: "IN", city: b("Navi Mumbai, India", "Нави-Мумбаи, Индия"), verified: "verified", member: true, email: "docs@mumbaispice.in", ids: {} },
  { id: "izmir", kind: "trading", profile: "exporter", activity: "maker", name: b("Izmir Steel Profiles A.Ş.", "Izmir Steel Profiles A.Ş."), short: b("Izmir Steel Profiles", "Izmir Steel Profiles"), country: "TR", city: b("Izmir, Türkiye", "Измир, Турция"), verified: "pending", member: false, email: "export@izmirsteel.com.tr", ids: {} },
  { id: "toros", kind: "trading", profile: "exporter", activity: "maker", name: b("Toros Gıda Sanayi A.Ş.", "Toros Gıda Sanayi A.Ş."), short: b("Toros Gıda", "Toros Gıda"), country: "TR", city: b("Mersin, Türkiye", "Мерсин, Турция"), verified: "verified", member: true, email: "export@torosgida.example", ids: {} },
  { id: "jebel", kind: "trading", profile: "exporter", activity: "trader", freeZone: b("Jebel Ali Free Zone", "Свободная зона Джебель-Али"), name: b("Jebel Ali Distribution FZE", "Jebel Ali Distribution FZE"), short: b("Jebel Ali Distribution", "Jebel Ali Distribution"), country: "AE", city: b("Jebel Ali Free Zone, Dubai", "Свободная зона Джебель-Али, Дубай"), verified: "verified", member: true, email: "shipping@jadist.ae", ids: {} },
  { id: "hansa", kind: "trading", profile: "exporter", activity: "maker", name: b("Hansa Antriebstechnik GmbH", "Hansa Antriebstechnik GmbH"), short: b("Hansa Antriebstechnik", "Hansa Antriebstechnik"), country: "DE", city: b("Hamburg, Germany", "Гамбург, Германия"), verified: "verified", member: true, email: "export@hansa-antrieb.de", ids: {} },
  { id: "siam", kind: "trading", profile: "exporter", activity: "maker", name: b("Siam Tyre Industry Co.", "Siam Tyre Industry Co."), short: b("Siam Tyre Industry", "Siam Tyre Industry"), country: "TH", city: b("Laem Chabang, Thailand", "Лаем Чабанг, Таиланд"), verified: "verified", member: true, email: "export@siamtyre.co.th", ids: {} },
  { id: "levante", kind: "trading", profile: "exporter", activity: "maker", name: b("Cerámica Levante S.L.", "Cerámica Levante S.L."), short: b("Cerámica Levante", "Cerámica Levante"), country: "ES", city: b("Castellón, Spain", "Кастельон, Испания"), verified: "verified", member: true, email: "export@ceramicalevante.es", ids: {} },
  { id: "severput", kind: "trading", profile: "forwarder", name: b("Severny Put Logistics LLC", "ООО «Северный путь Логистик»"), short: b("Severny Put Logistics", "Северный путь Логистик"), country: "RU", city: b("Saint Petersburg", "Санкт-Петербург"), verified: "verified", member: true, email: "air@sevput-logistics.ru", ids: { cr: "1157847301127" } },
  // the carrier and its agent in Russia (eBLs are issued by the carrier and surrendered to its agent for the delivery order)
  { id: "pearl", kind: "carrier", name: b("Pearl Eurasia Line", "Pearl Eurasia Line"), short: b("Pearl Eurasia Line", "Pearl Eurasia Line"), country: "AE", city: b("Dubai, UAE", "Дубай, ОАЭ"), verified: "verified", member: true, email: "ebl@pearleurasia.ae", ids: {} },
  { id: "gma", kind: "carrier", name: b("Nevsky Shipping Agency LLC", "ООО «Нева Шиппинг Эйдженси»"), short: b("Nevsky Shipping Agency", "Нева Шиппинг"), country: "RU", city: b("Saint Petersburg", "Санкт-Петербург"), verified: "verified", member: true, email: "do@nevsky-agency.ru", ids: { cr: "1127847455030" } },
  // brokers
  { id: "tpartner", kind: "broker", name: b("Tamozhenny Partner LLC", "ООО «ВЭД Партнер»"), short: b("Tamozhenny Partner", "ВЭД Партнер"), country: "RU", city: b("Saint Petersburg", "Санкт-Петербург"), verified: "verified", member: true, email: "desk@tampartner.ru", ids: { cr: "1147847268117", brokerLicence: "0384/00" } },
  { id: "deklarant", kind: "broker", name: b("Deklarant Servis LLC", "ООО «Декларант Сервис»"), short: b("Deklarant Servis", "Декларант Сервис"), country: "RU", city: b("Saint Petersburg", "Санкт-Петербург"), verified: "verified", member: true, email: "ops@deklarant-servis.ru", ids: { brokerLicence: "0217/01" } },
  { id: "yugbroker", kind: "broker", name: b("Yug-Broker LLC", "ООО «Юг-Брокер»"), short: b("Yug-Broker", "Юг-Брокер"), country: "RU", city: b("Novorossiysk", "Новороссийск"), verified: "pending", member: true, email: "info@yug-broker.ru", ids: { brokerLicence: "0451/00" } },
  // customs and the operator
  { id: "fts", kind: "customs", name: b("Federal Customs Service of Russia", "Федеральная таможенная служба"), short: b("FTS of Russia", "ФТС России"), country: "RU", city: b("Moscow", "Москва"), verified: "verified", member: true, email: "eservices@customs.gov.ru", ids: {} },
  // the bodies that control goods at the border besides customs: Rosselkhoznadzor (veterinary and plant quarantine) and
  // Rospotrebnadzor (sanitary and quarantine control)
  { id: "rsn", kind: "agency", name: b("Federal Service for Veterinary and Phytosanitary Surveillance", "Федеральная служба по ветеринарному и фитосанитарному надзору"), short: b("Rosselkhoznadzor", "Россельхознадзор"), country: "RU", city: b("Moscow", "Москва"), verified: "verified", member: true, email: "border@rsn.example", ids: {}, agencies: [1, 2, 3, 13, 14] },
  { id: "rpn", kind: "agency", name: b("Federal Service for Surveillance on Consumer Rights Protection and Human Wellbeing", "Федеральная служба по надзору в сфере защиты прав потребителей и благополучия человека"), short: b("Rospotrebnadzor", "Роспотребнадзор"), country: "RU", city: b("Moscow", "Москва"), verified: "verified", member: true, email: "border@rpn.example", ids: {}, agencies: [4] },
  // a bank works through the link the importer sends it, like a supplier: it has no workspace
  { id: "severny", kind: "bank", name: b("Severny Kapital Bank JSC", "АО АКБ «Северный капитал»"), short: b("Severny Kapital Bank", "АКБ «Северный капитал»"), country: "RU", city: b("Moscow", "Москва"), verified: "verified", member: false, email: "s.romanova@sevkapbank.ru", ids: {} },
  { id: "sila", kind: "operator", name: b("Sila Operations", "Операционная служба Sila"), short: b("Sila", "Sila"), country: "RU", city: b("Moscow", "Москва"), verified: "verified", member: true, email: "ops@sila.ru", ids: {} },
];

const PEOPLE: Person[] = [
  { id: "p-sokolova", org: "gorizont", name: b("Elena Sokolova", "Елена Соколова"), role: b("General manager · signatory", "Генеральный директор · подписант"), admin: true, email: "e.sokolova@gorizont-trade.ru" },
  { id: "p-volkov", org: "gorizont", name: b("Dmitry Volkov", "Дмитрий Волков"), role: b("Logistics manager", "Менеджер по логистике"), email: "d.volkov@gorizont-trade.ru" },
  { id: "p-slebedev", org: "dalprodukt", name: b("Sergey Lebedev", "Сергей Лебедев"), role: b("Signatory", "Подписант"), admin: true, email: "s.lebedev@dalprodukt.ru" },
  { id: "p-akuznetsov", org: "yugstroy", name: b("Andrey Kuznetsov", "Андрей Кузнецов"), role: b("Signatory", "Подписант"), admin: true, email: "a.kuznetsov@yugstroy-m.ru" },
  { id: "p-kap", org: "kap", name: b("Pavel Morozov", "Павел Морозов"), role: b("Signatory", "Подписант"), admin: true, email: "p.morozov@avtodetal-import.ru" },
  { id: "p-chen", org: "ningbo", name: b("Chen Wei", "Чэнь Вэй"), role: b("Export manager · signatory", "Менеджер по экспорту · подписант"), admin: true, email: "chen.wei@everbright-light.cn" },
  { id: "p-lina", org: "ningbo", name: b("Li Na", "Ли На"), role: b("Export documentation manager", "Менеджер по экспортной документации"), email: "li.na@everbright-light.cn" },
  { id: "p-priya", org: "mumbai", name: b("Priya Sharma", "Прия Шарма"), role: b("Export documentation manager", "Менеджер по экспортной документации"), admin: true, email: "priya@mumbaispice.in" },
  { id: "p-emre", org: "izmir", name: b("Emre Yılmaz", "Эмре Йылмаз"), role: b("Export sales manager", "Менеджер по экспортным продажам"), admin: true, email: "export@izmirsteel.com.tr" },
  { id: "p-demir", org: "toros", name: b("Mehmet Demir", "Мехмет Демир"), role: b("Logistics manager", "Менеджер по логистике"), admin: true, email: "m.demir@torosgida.example" },
  { id: "p-rashid", org: "jebel", name: b("Rashid Khan", "Рашид Хан"), role: b("Shipping manager", "Менеджер по отгрузкам"), admin: true, email: "rashid@jadist.ae" },
  { id: "p-jonas", org: "hansa", name: b("Jonas Weber", "Йонас Вебер"), role: b("Export manager", "Менеджер по экспорту"), admin: true, email: "j.weber@hansa-antrieb.de" },
  { id: "p-somchai", org: "siam", name: b("Somchai Prasert", "Сомчай Прасерт"), role: b("Export manager", "Менеджер по экспорту"), admin: true, email: "somchai@siamtyre.co.th" },
  { id: "p-elena", org: "levante", name: b("Elena Ruiz", "Елена Руис"), role: b("Export manager", "Менеджер по экспорту"), admin: true, email: "elena@ceramicalevante.es" },
  { id: "p-smirnov", org: "severput", name: b("Igor Smirnov", "Игорь Смирнов"), role: b("Air freight manager", "Менеджер по авиаперевозкам"), admin: true, email: "i.smirnov@sevput-logistics.ru" },
  { id: "p-pearl", org: "pearl", name: b("Anita Rao", "Анита Рао"), role: b("Documentation specialist", "Специалист по документации"), admin: true, email: "ebl@pearleurasia.ae" },
  { id: "p-gma", org: "gma", name: b("Oleg Fedorov", "Олег Федоров"), role: b("Import documentation manager", "Менеджер по импортной документации"), admin: true, email: "do@nevsky-agency.ru" },
  { id: "p-orlov", org: "tpartner", name: b("Alexey Orlov", "Алексей Орлов"), role: b("Authorised signatory", "Уполномоченное лицо"), admin: true, email: "a.orlov@tampartner.ru", licence: "CB-2231-01" },
  { id: "p-kozlova", org: "tpartner", name: b("Marina Kozlova", "Марина Козлова"), role: b("Customs declarations specialist", "Специалист по таможенному декларированию"), email: "m.kozlova@tampartner.ru" },
  { id: "p-popov", org: "tpartner", name: b("Nikolay Popov", "Николай Попов"), role: b("Port representative", "Представитель в порту"), email: "n.popov@tampartner.ru" },
  { id: "p-belov", org: "deklarant", name: b("Viktor Belov", "Виктор Белов"), role: b("Authorised signatory", "Уполномоченное лицо"), admin: true, email: "v.belov@deklarant-servis.ru", licence: "CB-1874-01" },
  { id: "p-ivanova", org: "fts", name: b("Natalia Ivanova", "Наталья Иванова"), role: b("Officer · Pre-arrival desk, all posts", "Должностное лицо · проверка до прибытия, все посты"), email: "n.ivanova@customs.gov.ru" },
  { id: "p-vasiliev", org: "fts", name: b("Artem Vasiliev", "Артем Васильев"), role: b("Officer · inspection, Baltic customs post", "Должностное лицо · досмотр, Балтийский таможенный пост"), email: "a.vasiliev@customs.gov.ru", post: "spb" },
  { id: "p-petrov", org: "fts", name: b("Mikhail Petrov", "Михаил Петров"), role: b("Head · Baltic customs post", "Начальник · Балтийский таможенный пост"), admin: true, email: "m.petrov@customs.gov.ru", post: "spb" },
  { id: "p-novorossiysk", org: "fts", name: b("Roman Zaitsev", "Роман Зайцев"), role: b("Head · Novorossiysk customs post", "Начальник · Новороссийский таможенный пост"), admin: true, email: "r.zaitsev@customs.gov.ru", post: "novorossiysk" },
  { id: "p-airport", org: "fts", name: b("Olga Nikitina", "Ольга Никитина"), role: b("Head · Sheremetyevo cargo customs post", "Начальник · таможенный пост Аэропорт Шереметьево (грузовой)"), admin: true, email: "o.nikitina@customs.gov.ru", post: "airport" },
  { id: "p-pogranichny", org: "fts", name: b("Yuri Komarov", "Юрий Комаров"), role: b("Head · Pogranichny road crossing customs post", "Начальник · таможенный пост МАПП Пограничный"), admin: true, email: "y.komarov@customs.gov.ru", post: "pogranichny" },
  { id: "p-belova", org: "rsn", name: b("Natalia Belova", "Наталья Белова"), role: b("Head · Border veterinary control", "Руководитель · пограничный ветеринарный контроль"), admin: true, email: "n.belova@rsn.example" },
  { id: "p-pkuznetsov", org: "rsn", name: b("Pavel Kuznetsov", "Павел Кузнецов"), role: b("State veterinary inspector", "Государственный ветеринарный инспектор"), email: "p.kuznetsov@rsn.example" },
  { id: "p-smirnova", org: "rpn", name: b("Olga Smirnova", "Ольга Смирнова"), role: b("Head · Sanitary and quarantine control", "Руководитель · санитарно-карантинный контроль"), admin: true, email: "o.smirnova@rpn.example" },
  { id: "p-ilebedev", org: "rpn", name: b("Igor Lebedev", "Игорь Лебедев"), role: b("Sanitary and quarantine inspector", "Специалист санитарно-карантинного контроля"), email: "i.lebedev@rpn.example" },
  { id: "p-grigorieva", org: "sila", name: b("Anna Grigorieva", "Анна Григорьева"), role: b("Reviewer", "Проверяющий"), admin: true, email: "a.grigorieva@sila.ru" },
  { id: "p-tarasov", org: "sila", name: b("Ilya Tarasov", "Илья Тарасов"), role: b("Rules editor", "Редактор правил"), email: "i.tarasov@sila.ru" },
  { id: "p-romanova", org: "severny", name: b("Svetlana Romanova", "Светлана Романова"), role: b("Trade finance manager", "Менеджер по торговому финансированию"), admin: true, email: "s.romanova@sevkapbank.ru" },
];

type L = Omit<Line, "value"> & { value?: number };
const line = (l: L): Line => ({ ...l, value: l.value ?? Math.round(l.qty * l.unitPrice * 100) / 100 });

type Sub = { type: DocType; at: number; by?: string; number?: string; flaws?: string[]; ebl?: { surrendered?: number }; review?: { field: string; read: string; confidence: number } };
type Def = {
  id: string; goods: Bi; category: Shipment["category"]; mode: Shipment["mode"]; country: string; from?: string; place: Bi; post: string;
  etd: number; eta: number; created: number; importer: string; exporter: string; forwarder?: string; agent?: string; broker: string;
  currency: string; incoterm: string; payment: Payment; lines: Line[]; refs: Shipment["refs"]; submit: Sub[];
  flaws?: string[]; shared?: boolean; decl?: Partial<Shipment["declaration"]> & { at?: number }; reviewed?: number;
  /** the exporting country's export declaration: sent by the exporter, or asked for by customs; its price when it differs */
  exported?: { at: number; unitPrice?: number; asked?: { at: number; by: string; text: Bi } };
  /** what the importer said of the conformity lists' rows the goods' code alone doesn't settle (regulation/rows.ts):
   * whether the goods are that regulation's products (QA RG-07) */
  said?: { hs: string; reg: string; yes: boolean; at: number }[];
};

const DEFS: Def[] = [
  // the demo shipment: just opened; the exporter has a request waiting
  { id: "SF-26-0412", goods: b("LED lamps and lighting fittings", "Светодиодные лампы и осветительная арматура"), category: "regulated", mode: "sea", country: "CN", place: b("Ningbo-Zhoushan, China", "Нинбо-Чжоушань, Китай"), post: "spb",
    etd: 3, eta: 19, created: -1, importer: "gorizont", exporter: "ningbo", agent: "gma", broker: "tpartner", currency: "USD", incoterm: "CFR Saint Petersburg", payment: "advance",
    lines: [
      line({ desc: b("LED panel lights 600×600 mm, 40 W", "Светодиодные панели 600×600 мм, 40 Вт"), hs: "9405420039", qty: 2400, unit: "pcs", unitPrice: 9.8, netKg: 6240, grossKg: 6860, packages: 240, origin: "CN" }),
      line({ desc: b("LED bulbs E27, 12 W", "Светодиодные лампы E27, 12 Вт"), hs: "8539520001", qty: 18000, unit: "pcs", unitPrice: 0.92, netKg: 1980, grossKg: 2340, packages: 150, origin: "CN" }),
      line({ desc: b("Aluminium fittings and drivers", "Алюминиевая арматура и драйверы"), hs: "9405990008", qty: 3000, unit: "sets", unitPrice: 2.7, netKg: 1520, grossKg: 1700, packages: 60, origin: "CN" }),
    ],
    refs: { invoice: "NEL-INV-2609-118", bl: "PGLU6284410350", container: "PGLU 731204-4, PGLU 731219-4" }, submit: [], flaws: ["hs", "weight"], shared: true },
  // ready to declare: the declarant prepared the declaration, the authorised signatory still has to approve
  { id: "SF-26-0398", goods: b("Turmeric and dried chillies", "Куркума и сушеный перец чили"), category: "food", mode: "air", country: "IN", place: b("Mumbai (BOM), India", "Мумбаи (BOM), Индия"), post: "airport",
    etd: -2, eta: 0, created: -9, importer: "dalprodukt", exporter: "mumbai", forwarder: "severput", broker: "tpartner", currency: "USD", incoterm: "CPT Moscow", payment: "open",
    lines: [
      line({ desc: b("Turmeric powder, 25 kg bags", "Куркума молотая, мешки по 25 кг"), hs: "0910300000", qty: 320, unit: "bags", unitPrice: 61, netKg: 8000, grossKg: 8160, packages: 320, origin: "IN" }),
      line({ desc: b("Dried red chillies, whole", "Перец чили красный сушеный, целый"), hs: "0904211000", qty: 180, unit: "bags", unitPrice: 74, netKg: 3600, grossKg: 3690, packages: 180, origin: "IN" }),
    ],
    refs: { invoice: "MSE/EX/26/0457", awb: "229-41877301", do: "DO-AIR-26-30551" },
    submit: [{ type: "INV", at: -6 }, { type: "PL", at: -6 }, { type: "DOCONF", at: -5, by: "dalprodukt" }, { type: "AWB", at: -3, by: "severput" }, { type: "DO", at: 0, by: "tpartner" }],
    decl: { state: "draft", preparedBy: "p-kozlova", at: 0 }, shared: true },
  // waiting on a supplier who is not on Sila yet: request link sent, items overdue
  { id: "SF-26-0405", goods: b("Hot-rolled steel profiles", "Горячекатаные стальные профили"), category: "regulated", mode: "sea", country: "TR", place: b("Aliağa, Izmir, Türkiye", "Алиага, Измир, Турция"), post: "novorossiysk",
    etd: -1, eta: 16, created: -6, importer: "yugstroy", exporter: "izmir", broker: "tpartner", currency: "USD", incoterm: "CFR Novorossiysk", payment: "cad",
    lines: [
      line({ desc: b("IPE 200 beams, S275JR", "Балки IPE 200, S275JR"), hs: "7216321100", qty: 180, unit: "t", unitPrice: 612, netKg: 180000, grossKg: 180400, packages: 90, origin: "TR" }),
      line({ desc: b("UPN 160 channels", "Швеллеры UPN 160"), hs: "7216311000", qty: 64, unit: "t", unitPrice: 598, netKg: 64000, grossKg: 64150, packages: 32, origin: "TR" }),
    ],
    refs: { invoice: "ISP-2026-0918", bl: "MEDUIZ612004" }, submit: [], shared: true },
  // problems: the road note disagrees with the packing list
  { id: "SF-26-0389", goods: b("Dried apricots and pomegranate juice", "Сушеные абрикосы и гранатовый сок"), category: "food", mode: "land", country: "TR", place: b("Mersin, Türkiye", "Мерсин, Турция"), post: "verkhny_lars",
    etd: -1, eta: 1, created: -5, importer: "dalprodukt", exporter: "toros", broker: "tpartner", currency: "USD", incoterm: "DAP Moscow", payment: "open",
    lines: [
      line({ desc: b("Dried apricots, 5 kg cartons", "Сушеные абрикосы, коробки по 5 кг"), hs: "0813100000", qty: 2600, unit: "ctn", unitPrice: 42, netKg: 13000, grossKg: 13780, packages: 2600, origin: "TR" }),
      line({ desc: b("Pomegranate juice, 12 × 900 ml", "Гранатовый сок, 12 × 900 мл"), hs: "2009891100", qty: 700, unit: "ctn", unitPrice: 96, netKg: 7560, grossKg: 8120, packages: 700, origin: "TR" }),
    ],
    refs: { invoice: "TGS-26-11402", cmr: "TR-CMR-0098231", plate: "33 ABC 734", pre: "PC-26-004418" },
    submit: [{ type: "INV", at: -3 }, { type: "PL", at: -3 }, { type: "COO", at: -3 }, { type: "PHYTO", at: -2 }, { type: "DOCONF", at: -2, by: "dalprodukt" }, { type: "CMR", at: -1, flaws: ["cmr-weight"] }, { type: "PRE", at: -1, by: "tpartner" }], shared: true,
    // (pomegranate juice: the juice products ТР ТС 023/2011's row names «из 2009»)
    said: [{ hs: "2009891100", reg: "023/2011", yes: true, at: -4 }] },
  // declared yesterday; customs reviewed it before arrival
  { id: "SF-26-0377", goods: b("Refrigerators and freezers", "Холодильники и морозильники"), category: "regulated", mode: "sea", country: "TR", from: "AE", place: b("Jebel Ali, UAE", "Джебель-Али, ОАЭ"), post: "spb",
    etd: -6, eta: -1, created: -14, importer: "gorizont", exporter: "jebel", agent: "gma", broker: "tpartner", currency: "USD", incoterm: "CFR Saint Petersburg", payment: "advance",
    lines: [
      line({ desc: b("Double-door refrigerators, 520 L", "Двухдверные холодильники, 520 л"), hs: "8418102001", qty: 140, unit: "pcs", unitPrice: 386, netKg: 11200, grossKg: 12320, packages: 140, origin: "TR" }),
      line({ desc: b("Chest freezers, 300 L", "Морозильные лари, 300 л"), hs: "8418302001", qty: 90, unit: "pcs", unitPrice: 214, netKg: 3780, grossKg: 4230, packages: 90, origin: "TR" }),
    ],
    refs: { invoice: "JAD-26-7731", bl: "PGLU2690550", do: "DO-SWK-26-18820", container: "PGLU 448120-4" },
    submit: [{ type: "INV", at: -9 }, { type: "PL", at: -9 }, { type: "BL", at: -6, ebl: { surrendered: -2 } }, { type: "COC", at: -11, by: "gorizont" }, { type: "DOCONF", at: -11, by: "gorizont" }, { type: "DO", at: -1, by: "gma" }],
    // (household refrigerators and freezers: not the trade or industrial refrigerating equipment ТР ТС 010/2011's rows name)
    said: [{ hs: "8418102001", reg: "010/2011", yes: false, at: -12 }, { hs: "8418302001", reg: "010/2011", yes: false, at: -12 }],
    shared: true, reviewed: -3, decl: { state: "approved", preparedBy: "p-popov", approvedBy: "p-orlov", at: -1 } },
  // released last week
  { id: "SF-26-0361", goods: b("Cotton woven fabrics", "Хлопчатобумажные ткани"), category: "general", mode: "sea", country: "CN", place: b("Ningbo-Zhoushan, China", "Нинбо-Чжоушань, Китай"), post: "spb",
    etd: -30, eta: -10, created: -38, importer: "gorizont", exporter: "ningbo", broker: "tpartner", currency: "USD", incoterm: "CFR Saint Petersburg", payment: "advance",
    lines: [line({ desc: b("Cotton poplin, 150 cm, bleached", "Поплин хлопковый, 150 см, отбеленный"), hs: "5208211000", qty: 42000, unit: "m", unitPrice: 1.36, netKg: 6300, grossKg: 6620, packages: 210, origin: "CN" })],
    refs: { invoice: "NEL-INV-2608-097", bl: "COSU6281902277", do: "DO-SWK-26-17204", container: "CSNU 690331-2" },
    submit: [{ type: "INV", at: -32 }, { type: "PL", at: -32 }, { type: "DOCONF", at: -33, by: "gorizont" }, { type: "BL", at: -30 }, { type: "DO", at: -9, by: "tpartner" }],
    shared: true, reviewed: -12, decl: { state: "approved", preparedBy: "p-kozlova", approvedBy: "p-orlov", at: -9 } },
  // air, the forwarder still owes the air waybill
  { id: "SF-26-0409", goods: b("Gearbox transmission parts", "Части коробок передач"), category: "general", mode: "air", country: "DE", place: b("Hamburg (HAM), Germany", "Гамбург (HAM), Германия"), post: "airport",
    etd: 1, eta: 2, created: -4, importer: "yugstroy", exporter: "hansa", forwarder: "severput", broker: "tpartner", currency: "EUR", incoterm: "FCA Hamburg", payment: "open",
    lines: [line({ desc: b("Helical gear sets, hardened", "Комплекты косозубых шестерен, закаленные"), hs: "8483402100", qty: 48, unit: "sets", unitPrice: 1240, netKg: 1150, grossKg: 1310, packages: 12, origin: "DE" })],
    refs: { invoice: "HA-26-55102", awb: "176-90814452" },
    submit: [{ type: "INV", at: -2, review: { field: "country of origin", read: "DE", confidence: 71 } }, { type: "PL", at: -2 }] },
  // other brokers' files that customs sees at the Baltic post
  { id: "SF-26-0415", goods: b("Passenger car tyres", "Шины для легковых автомобилей"), category: "regulated", mode: "sea", country: "TH", place: b("Laem Chabang, Thailand", "Лаем Чабанг, Таиланд"), post: "spb",
    etd: -11, eta: 5, created: -16, importer: "kap", exporter: "siam", broker: "deklarant", currency: "USD", incoterm: "CFR Saint Petersburg", payment: "lc",
    lines: [line({ desc: b("Radial tyres 205/55 R16", "Радиальные шины 205/55 R16"), hs: "4011100003", qty: 3600, unit: "pcs", unitPrice: 31.5, netKg: 30240, grossKg: 30960, packages: 3600, origin: "TH" })],
    refs: { invoice: "STI-EX-26-3318", bl: "ONEYLCB77120", container: "ONEU 552014-6, ONEU 552030-0" },
    submit: [{ type: "LC", at: -15, by: "severny", number: "LC-26-QB-01188" }, { type: "INV", at: -12 }, { type: "PL", at: -12 }, { type: "COO", at: -11, review: { field: "issuer's stamp", read: "Thai Chamber of Commerce", confidence: 58 } }, { type: "BL", at: -10 },
      // (the importer's certificate of conformity for the tyres, in before the goods sailed, as an importer gets it)
      { type: "COC", at: -13, by: "kap" }], shared: true,
    exported: { at: -11 } },
  { id: "SF-26-0353", goods: b("Porcelain floor tiles", "Керамогранитная напольная плитка"), category: "regulated", mode: "sea", country: "ES", place: b("Valencia, Spain", "Валенсия, Испания"), post: "spb",
    etd: -48, eta: -26, created: -55, importer: "yugstroy", exporter: "levante", broker: "deklarant", currency: "EUR", incoterm: "CFR Saint Petersburg", payment: "open",
    lines: [line({ desc: b("Porcelain tiles 60×60, matt", "Керамогранит 60×60, матовый"), hs: "6907211000", qty: 9600, unit: "m²", unitPrice: 8.4, netKg: 207000, grossKg: 209500, packages: 400, origin: "ES" })],
    refs: { invoice: "CL-2026-0871", bl: "CMDUVLC30441", do: "DO-SWK-26-15519", container: "CMAU 300115-5" },
    submit: [{ type: "INV", at: -50 }, { type: "PL", at: -50 }, { type: "BL", at: -48 }, { type: "DO", at: -25, by: "deklarant" }],
    shared: true, reviewed: -28, decl: { state: "approved", preparedBy: "p-belov", approvedBy: "p-belov", at: -25 }, exported: { at: -48 } },
  { id: "SF-26-0416", goods: b("Porcelain floor tiles", "Керамогранитная напольная плитка"), category: "regulated", mode: "sea", country: "ES", place: b("Valencia, Spain", "Валенсия, Испания"), post: "spb",
    etd: -17, eta: 3, created: -21, importer: "yugstroy", exporter: "levante", broker: "deklarant", currency: "EUR", incoterm: "CFR Saint Petersburg", payment: "open",
    lines: [line({ desc: b("Porcelain tiles 60×60, matt", "Керамогранит 60×60, матовый"), hs: "6907211000", qty: 7200, unit: "m²", unitPrice: 6.1, netKg: 155200, grossKg: 157100, packages: 300, origin: "ES" })],
    refs: { invoice: "CL-2026-0871", bl: "CMDUVLC31187", container: "CMAU 301877-5" },
    submit: [{ type: "INV", at: -18 }, { type: "PL", at: -18 }, { type: "BL", at: -16 }], shared: true,
    exported: { at: -2, unitPrice: 8.4, asked: { at: -3, by: "p-vasiliev", text: b("Please send the export declaration filed in Spain for these tiles, with its MRN.", "Пожалуйста, направьте экспортную декларацию на эту плитку, поданную в Испании, с ее номером MRN.") } } },
  // duty-free EAEU origin claimed for desks a free-zone distributor sells: the certificate names the distributor as the
  // producer, and goods out of a free zone count as foreign anyway
  { id: "SF-26-0418", goods: b("Office desks", "Офисные столы"), category: "general", mode: "sea", country: "AE", place: b("Jebel Ali, UAE", "Джебель-Али, ОАЭ"), post: "spb",
    etd: -2, eta: 4, created: -8, importer: "gorizont", exporter: "jebel", agent: "gma", broker: "tpartner", currency: "USD", incoterm: "CFR Saint Petersburg", payment: "open",
    lines: [line({ desc: b("Office desks, 160 × 80 cm, melamine", "Офисные столы, 160 × 80 см, меламин"), hs: "9403301100", qty: 600, unit: "pcs", unitPrice: 118, netKg: 21000, grossKg: 23400, packages: 600, origin: "AE" })],
    refs: { invoice: "JAD-26-8102", bl: "PGLU2694411", container: "PGLU 450331-9, PGLU 450346-9" },
    submit: [{ type: "INV", at: -5 }, { type: "PL", at: -5 }, { type: "COO", at: -4 }, { type: "COC", at: -6, by: "gorizont" }, { type: "BL", at: -2 }], shared: true },
  // by rail from China through Zabaikalsk, on the СМГС consignment note: the train on its way (docs/build/RAIL.md)
  { id: "SF-26-0421", goods: b("LED panel lights", "Светодиодные панели"), category: "regulated", mode: "rail", country: "CN", place: b("Chongqing, China", "Чунцин, Китай"), post: "zabaikalsk",
    etd: -6, eta: 5, created: -12, importer: "gorizont", exporter: "ningbo", broker: "tpartner", currency: "USD", incoterm: "CPT Zabaikalsk", payment: "open",
    lines: [line({ desc: b("LED panel lights, 600 × 600 mm, 40 W", "Светодиодные панели 600 × 600 мм, 40 Вт"), hs: "9405420039", qty: 4800, unit: "pcs", unitPrice: 9.4, netKg: 14400, grossKg: 16300, packages: 800, origin: "CN" })],
    refs: { invoice: "NEL-INV-2611-203", smgs: "SMGS-26-0047713", container: "TGHU 812044-2" },
    submit: [{ type: "INV", at: -8 }, { type: "PL", at: -8 }, { type: "COC", at: -10, by: "gorizont" }, { type: "CIM", at: -6 }], shared: true },
];

// who issues a Russian company's papers: the Federal Tax Service keeps the state register (its ОГРН, ФЗ № 129-ФЗ); the
// company's participants appoint its head, who signs without a power of attorney; FCS enters a customs representative in
// its register (ТК ЕАЭС ст. 402), with no term
const FNS = b("Federal Tax Service of Russia (USRLE)", "ФНС России (ЕГРЮЛ)");
const OWNERS = b("General meeting of the company's participants", "Общее собрание участников общества");
const FCS = b("Federal Customs Service of Russia", "ФТС России");
const PAPERS: { org: string; type: DocType; number: string; by: Bi; valid?: number }[] = [
  // the importers': their record in the state register, and the decision appointing the head who signs for them (for its
  // term)
  { org: "gorizont", type: "CR", number: "1187746512348", by: FNS },
  { org: "gorizont", type: "SIG", number: "Протокол № 4/2024", by: OWNERS, valid: 150 },
  { org: "dalprodukt", type: "CR", number: "1192536018740", by: FNS },
  { org: "dalprodukt", type: "SIG", number: "Протокол № 2/2023", by: OWNERS, valid: 96 },
  { org: "yugstroy", type: "CR", number: "1172315004410", by: FNS },
  { org: "yugstroy", type: "SIG", number: "Протокол № 6/2024", by: OWNERS, valid: 240 },
  { org: "kap", type: "CR", number: "1167847220980", by: FNS },
  { org: "kap", type: "SIG", number: "Протокол № 3/2024", by: OWNERS, valid: 120 },
  // the customs representatives': their registration, their entry in FCS's register, their signatory's appointment
  { org: "tpartner", type: "CR", number: "1147847268117", by: FNS },
  { org: "tpartner", type: "CBL", number: "0384/00", by: FCS },
  { org: "tpartner", type: "SIG", number: "Протокол № 9/2024", by: OWNERS, valid: 200 },
  { org: "deklarant", type: "CR", number: "1137847190562", by: FNS },
  { org: "deklarant", type: "CBL", number: "0217/01", by: FCS },
  { org: "deklarant", type: "SIG", number: "Протокол № 5/2024", by: OWNERS, valid: 180 },
  { org: "yugbroker", type: "CR", number: "1162315011873", by: FNS },
  { org: "yugbroker", type: "CBL", number: "0451/00", by: FCS },
  { org: "yugbroker", type: "SIG", number: "Протокол № 1/2021", by: OWNERS, valid: -30 },
];

const MANDATES: { importer: string; broker: string; share: boolean; from: number }[] = [
  { importer: "gorizont", broker: "tpartner", share: true, from: -400 },
  { importer: "dalprodukt", broker: "tpartner", share: true, from: -200 },
  { importer: "yugstroy", broker: "tpartner", share: true, from: -90 },
  { importer: "yugstroy", broker: "deklarant", share: true, from: -300 },
  { importer: "kap", broker: "deklarant", share: true, from: -150 },
];

/**
 * How Sila knows each foreign supplier (research/18 §6): its three checks with where each was made, and what monitoring
 * has found since. Days are relative to the seed.
 */
type C = [KybCheck["state"], number | undefined, Bi, string?];
type KybDef = { since?: number; checks: Record<KybKey, C>; alerts?: { id: string; day: number; hour?: number; kind: KybAlert["kind"]; text: Bi; cleared?: { day: number; note: string } }[] };
const letter = b("Bank letter: account in the company's name", "Письмо банка: счет на имя компании");
const KYB: Record<string, KybDef> = {
  ningbo: { since: -198, checks: {
    registry: ["ok", -200, b("National enterprise credit register, China", "Национальный реестр кредитной информации предприятий, Китай"), "USCC 91330206MA2H7K4Q1X"],
    signatory: ["ok", -200, b("Chen Wei, legal representative on the registry extract", "Чэнь Вэй, законный представитель по выписке из реестра")],
    bank: ["ok", -199, b("Bank letter: Bank of Ningbo, account in the company's name", "Письмо банка: Bank of Ningbo, счет на имя компании")] } },
  mumbai: { since: -147, checks: {
    registry: ["ok", -150, b("Ministry of Corporate Affairs, India, with the exporter's DGFT code", "Министерство корпоративных дел Индии, с кодом DGFT экспортера"), "IEC 0312004417"],
    signatory: ["ok", -150, b("Priya Sharma, by board resolution", "Прия Шарма, по решению совета директоров")],
    bank: ["ok", -148, b("Test transfer confirmed: HDFC Bank, Navi Mumbai", "Тестовый перевод подтвержден: HDFC Bank, Нави-Мумбаи")] },
    alerts: [{ id: "KA-MS-1", day: -20, hour: 6, kind: "sanctions", text: b("Possible match with a name on a sanctions list", "Возможное совпадение с именем в санкционном списке"), cleared: { day: -20, note: "A different company: registration, address and directors don't match." } }] },
  izmir: { checks: {
    registry: ["ok", -5, b("MERSIS central registry, Türkiye", "Центральный реестр MERSIS, Турция"), "MERSIS 0481052733600015"],
    signatory: ["pending", -5, b("Signature circular uploaded; to be checked", "Образец подписи загружен; ожидает проверки")],
    bank: ["missing", undefined, b("Not given yet", "Еще не указано")] } },
  toros: { since: -297, checks: {
    registry: ["ok", -300, b("Mersin Chamber of Commerce and Industry: trade registry", "Торгово-промышленная палата Мерсина: торговый реестр"), "MTSO 458821"],
    signatory: ["ok", -300, b("Mehmet Demir, authorised in the trade registry", "Мехмет Демир, уполномочен по торговому реестру")],
    bank: ["ok", -298, letter] } },
  jebel: { since: -257, checks: {
    registry: ["ok", -260, b("Jebel Ali Free Zone Authority: trading licence", "Управление свободной зоны Джебель-Али: торговая лицензия"), "JAFZA 184402"],
    signatory: ["ok", -260, b("Rashid Khan, by power of attorney", "Рашид Хан, по доверенности")],
    bank: ["ok", -258, letter] } },
  hansa: { since: -218, checks: {
    registry: ["ok", -220, b("Commercial register, Hamburg", "Торговый реестр, Гамбург"), "HRB 118204"],
    signatory: ["ok", -220, b("Jonas Weber, authorised signatory on the register", "Йонас Вебер, уполномоченный подписант по реестру")],
    bank: ["ok", -219, letter] } },
  siam: { since: -39, checks: {
    registry: ["ok", -12, b("Department of Business Development, Thailand", "Департамент развития бизнеса, Таиланд"), "0215558003317"],
    signatory: ["ok", -40, b("Somchai Prasert, authorised director on the registry extract", "Сомчай Прасерт, уполномоченный директор по выписке из реестра")],
    bank: ["ok", -39, letter] } },
  levante: { since: -118, checks: {
    registry: ["ok", -120, b("Registro Mercantil, Castellón", "Торговый реестр, Кастельон"), "B12448017"],
    signatory: ["ok", -120, b("Elena Ruiz, by power of attorney on the register", "Елена Руис, по доверенности, внесенной в реестр")],
    bank: ["ok", -119, letter] } },
};

const signer = (org: string) => PEOPLE.find((p) => p.org === org && p.admin)?.id ?? PEOPLE.find((p) => p.org === org)!.id;

/** The test world, built as it happened, agencies on Sila included (its history is from before the MVP took them out). */
export function seed(nowIso = new Date().toISOString()): State {
  return withEnv({ agencies: true }, () => seedWorld(nowIso));
}
function seedWorld(nowIso: string): State {
  const now = new Date(nowIso).getTime();
  const at = (days: number, hour = 9) => {
    // the day in Moscow (three hours ahead of UTC: from 21:00 UTC it is already tomorrow there), at that hour there
    const k = new Date(now + 3 * 3_600_000 + days * 86_400_000);
    const d = new Date(Date.UTC(k.getUTCFullYear(), k.getUTCMonth(), k.getUTCDate(), hour - 3, (days * 37) % 60, 0, 0)); // Moscow time
    // what happened today hasn't happened later than now: early in the morning, today's events are moments ago, in order,
    // and still today in Moscow (just after its midnight, "moments ago" was yesterday: a file arriving today read as
    // arrived, release run 332, 10 November)
    if (days <= 0 && d.getTime() > now) {
      const today = Date.UTC(k.getUTCFullYear(), k.getUTCMonth(), k.getUTCDate(), -3, 0, 0, 0);
      return new Date(Math.min(now, Math.max(today + hour * 1000, now - (24 - hour) * 120_000))).toISOString();
    }
    return d.toISOString();
  };
  const st: State = {
    v: VERSION, seededAt: nowIso, orgs: {}, people: {}, docs: {}, shipments: [], papers: [], mandates: [], requests: [],
    verifications: [], reviews: [], rules: JSON.parse(JSON.stringify(RULES)), notices: [], messages: [], mails: [], posts: {}, audit: [],
  };
  for (const o of ORGS) st.orgs[o.id] = { ...o };
  for (const p of PEOPLE) st.people[p.id] = { ...p };
  for (const [org, k] of Object.entries(KYB)) {
    const checks = Object.fromEntries(Object.entries(k.checks).map(([key, [state, day, source, ref]]) => [key, { state, source, ...(day !== undefined ? { at: at(day, 10) } : {}), ...(ref ? { ref } : {}) }])) as Record<KybKey, KybCheck>;
    const alerts: KybAlert[] = (k.alerts ?? []).map((a) => ({ id: a.id, at: at(a.day, a.hour ?? 9), kind: a.kind, text: a.text, state: a.cleared ? "cleared" : "open",
      ...(a.cleared ? { decided: { by: "p-grigorieva", at: at(a.cleared.day, 15), note: a.cleared.note } } : {}) }));
    st.orgs[org].kyb = { checks, alerts, ...(k.since !== undefined ? { since: at(k.since, 10) } : {}) };
  }

  // due diligence, made on every party early this morning (docs/adr/0021): the demo's companies are its own, so no public
  // source holds them; one supplier writes from a domain registered last month
  const ddAt = at(0, 6);
  for (const o of Object.values(st.orgs)) {
    if (!ddChecked(o)) continue;
    const people = PEOPLE.filter((p) => p.org === o.id).length, domain = domainOf(o.email);
    const fresh = o.id === "jebel";
    o.dd = { at: ddAt, checks: [
      people
        ? { key: "pep", state: "clear", at: ddAt, source: b("Wikidata: people holding or who held a public position", "Wikidata: лица, занимающие или занимавшие публичные должности"), note: b(`None of the ${people} people who act for it holds or recently held a public position there`, `Никто из действующих от ее имени (${people}) не занимает и недавно не занимал там публичной должности`) }
        : { key: "pep", state: "none", at: ddAt, source: b("Wikidata: people holding or who held a public position", "Wikidata: лица, занимающие или занимавшие публичные должности"), note: b("No one acts for it on Sila yet", "От ее имени в Sila пока никто не действует") },
      { key: "registry", state: "none", at: ddAt, source: b("Global LEI register (GLEIF)", "Глобальный реестр LEI (GLEIF)"), note: b("No record at the Global LEI register (most small companies have none)", "Нет записи в глобальном реестре LEI (у большинства небольших компаний ее нет)") },
      { key: "ownership", state: "none", at: ddAt, source: b("GLEIF's relationship records, the parents screened against the sanctions lists", "Записи GLEIF о связях; материнские компании проверены по санкционным спискам"), note: b("No ownership record without an LEI", "Без LEI записи о собственности нет") },
      fresh
        ? { key: "domain", state: "found", at: ddAt, ageDays: 41, source: b("The company's e-mail address; the domain's RDAP record", "Адрес электронной почты компании; запись RDAP домена"), note: b(`${domain}, registered 41 days ago`, `${domain}, зарегистрирован 41 день назад`) }
        : { key: "domain", state: "clear", at: ddAt, source: b("The company's e-mail address; the domain's RDAP record", "Адрес электронной почты компании; запись RDAP домена"), note: b(`${domain}: its registry publishes no registration date`, `${domain}: реестр не публикует дату регистрации`) },
    ] };
  }

  // company papers, given when each registered and kept on its account
  for (const p of PAPERS) {
    const id = `DOC-${p.org.toUpperCase()}-${p.type}`;
    const doc: Doc = { id, type: p.type, number: p.number, issuer: p.org, submittedBy: p.org, person: PEOPLE.some((x) => x.org === p.org) ? signer(p.org) : "", at: at(-120), version: 1,
      fingerprint: hash(id + p.number), source: "papers", date: at(-120), holder: p.org, validUntil: p.valid ? at(p.valid) : undefined, issuingBody: p.by,
      file: { name: `${p.type.toLowerCase()}-${p.number.replace(/[^A-Za-z0-9]+/g, "-").toLowerCase()}.pdf`, size: 48_000 } };
    st.docs[id] = doc;
    st.papers.push({ org: p.org, type: p.type, number: p.number, issuedBy: p.by, validUntil: doc.validUntil, doc: id });
  }
  for (const m of MANDATES)
    st.mandates.push({ id: `MDT-${m.importer.toUpperCase()}-${m.broker.toUpperCase()}`, importer: m.importer, broker: m.broker, state: "active", from: at(m.from), shareWithCustoms: m.share, signed: { by: signer(m.importer), at: at(m.from) } } as Mandate);
  st.mandates.push({ id: "MDT-KAP-TPARTNER", importer: "kap", broker: "tpartner", state: "pending", from: at(0), shareWithCustoms: true });

  // Rosselkhoznadzor's measures: Indian chillies sampled for aflatoxins since Mumbai Spice Exports' consignment was
  // refused for them; poultry from Poland suspended for avian influenza
  st.orgs.mumbai.refused = [{ org: "rsn", at: at(-75, 12), ref: "RSN-OUT-26-2211", outcome: "reexport", goods: b("Dried red chillies", "Перец чили красный сушеный") }];
  st.measures = [
    { id: "PM-RSN-014", org: "rsn", ref: "RSN-PM-26-014", hs: "0904", product: b("Dried chillies and peppers", "Сушеные перцы чили и перец"), country: "IN", action: "test", hazard: b("aflatoxins", "афлатоксины"), since: at(-70, 10), by: "p-belova" },
    { id: "PM-RSN-009", org: "rsn", ref: "RSN-PM-26-009", hs: "0207", product: b("Poultry meat", "Мясо птицы"), country: "PL", action: "ban", hazard: b("avian influenza", "грипп птиц"), since: at(-120, 10), by: "p-belova" },
  ];
  for (const d of DEFS) st.shipments.push(buildShipment(st, d, at));
  for (const s of st.shipments) recheck(st, s); // duplicate-invoice check needs every file
  // a review recorded before arrival, as its record (PP-01), once the checks it covered have run
  for (const s of st.shipments) if (s.customs.reviewed) Object.assign(s.customs.reviewed, reviewRecord(st, s, s.customs.reviewed.at));

  // the demo request to the exporter, and the request link to the supplier who is not on Sila yet
  // a request asks for what its recipient owes on the file, as the product's own request does
  const owes = (id: string, org: string) => st.shipments.find((x) => x.id === id)!.checklist.filter((i) => i.owner === org && isOpen(i)).map((i) => i.key);
  st.requests.push({ id: "REQ-0412", shipment: "SF-26-0412", from: "gorizont", to: "ningbo", keys: owes("SF-26-0412", "ningbo"), at: at(-1, 11), token: "t-0412", via: "sila", state: "open", sent: at(-1, 11), opened: at(-1, 15) });
  st.requests.push({ id: "REQ-0405", shipment: "SF-26-0405", from: "tpartner", to: "izmir", keys: owes("SF-26-0405", "izmir"), at: at(-6, 10), token: "izm-7f3k2", via: "link", state: "open", sent: at(-6, 10), opened: at(-5, 9) });
  st.requests.push({ id: "REQ-0409", shipment: "SF-26-0409", from: "tpartner", to: "severput", keys: ["AWB"], at: at(-2, 15), token: "t-0409", via: "sila", state: "open", sent: at(-2, 15) });
  // the importer's exchange space with its bank on the letter of credit's file: the bank sent the credit, and sees
  // the commercial documents the importer shared, until the space closes
  const f15 = st.shipments.find((x) => x.id === "SF-26-0415")!;
  f15.bank = "severny";
  // its credit is in and counts: the proforma it was applied for with is no longer asked for, and the supplier was
  // asked for its documents under it when it came
  f15.checklist = f15.checklist.filter((i) => !(i.type === "PROFORMA" && !i.doc));
  f15.creditAskedAt = at(-14, 10);
  // the supplier's invoice under the credit states the credit's number
  { const lc = f15.checklist.find((i) => i.type === "LC")?.doc, inv = f15.checklist.find((i) => i.type === "INV")?.doc; if (lc && inv) { st.docs[inv].creditRef = st.docs[lc].number; recheck(st, f15); } }
  st.requests.push({ id: "REQ-0415-B", shipment: "SF-26-0415", from: "kap", to: "severny", keys: f15.checklist.filter((i) => i.type === "LC").map((i) => i.key), at: at(-16, 12), token: "t-0415-bank", via: "link", state: "open", sent: at(-16, 12), opened: at(-15, 9), until: at(14, 12) });
  const shared = f15.checklist.filter((i) => ["INV", "PL", "BL"].includes(i.type) && i.doc).map((i) => i.doc!);
  f15.releases = [...(f15.releases ?? []), { id: "RL-0415-B", at: at(-9, 10), org: "kap", by: "p-kap", to: ["severny"], docs: shared, until: at(14, 12) }];
  addEvent(f15, at(-16, 12), b("Asked Severny Kapital Bank for the letter of credit", "Запрошен аккредитив у банка «Северный капитал»"), st.orgs.kap.short);
  addEvent(f15, at(-9, 10), b("Shared the commercial invoice, the packing list and the bill of lading with Severny Kapital Bank", "Банку «Северный капитал» направлены коммерческий инвойс, упаковочный лист и коносамент"), st.orgs.kap.short);
  // (the credit reaches the supplier, its beneficiary, once it counts: view.ts, never sent on by the importer)
  // the shipping agent on the demo file: the delivery order when the ship is in
  st.requests.push({ id: "REQ-0412-A", shipment: "SF-26-0412", from: "gorizont", to: "gma", keys: ["DO"], at: at(-1, 11), token: "t-0412-a", via: "sila", state: "open", sent: at(-1, 11) });
  // what Sila e-mailed the parties who work from their links
  const mail = (id: string, to: string, email: string, day: number, hour: number, subject: Bi, shipment: string, token: string) =>
    st.mails.push({ id, at: at(day, hour), to, email, subject, shipment, token });
  // the count is the request's own: what the supplier owes on the file
  const asked = (id: string) => st.requests.find((r) => r.id === id)!.keys.length;
  mail("ML-01", "ningbo", "chen.wei@everbright-light.cn", -1, 11, b(`Gorizont Trade is waiting for ${asked("REQ-0412")} documents · SF-26-0412`, `«Горизонт Трейд» ждет документы (${asked("REQ-0412")}) · SF-26-0412`), "SF-26-0412", "t-0412");
  mail("ML-02", "gma", "do@nevsky-agency.ru", -1, 11, b("Gorizont Trade is waiting for the delivery order · SF-26-0412", "«Горизонт Трейд» ждет деливери-ордер · SF-26-0412"), "SF-26-0412", "t-0412-a");
  mail("ML-03", "izmir", "export@izmirsteel.com.tr", -6, 10, b(`Tamozhenny Partner is waiting for ${asked("REQ-0405")} documents · SF-26-0405`, `«ВЭД Партнер» ждет документы (${asked("REQ-0405")}) · SF-26-0405`), "SF-26-0405", "izm-7f3k2");
  mail("ML-05", "severny", "s.romanova@sevkapbank.ru", -16, 12, b("Avtodetal Import asks you for the letter of credit · SF-26-0415", "«Автодеталь Импорт» просит вас открыть аккредитив · SF-26-0415"), "SF-26-0415", "t-0415-bank");
  mail("ML-04", "severput", "i.smirnov@sevput-logistics.ru", -2, 15, b("Tamozhenny Partner is waiting for the air waybill · SF-26-0409", "«ВЭД Партнер» ждет авиагрузовую накладную · SF-26-0409"), "SF-26-0409", "t-0409");
  st.mails.sort((x, y) => y.at.localeCompare(x.at));

  st.verifications = [
    { id: "KYB-0091", org: "izmir", at: at(-2, 16), state: "pending_review", ready: at(-2, 16), checked: at(-2, 16),
      evidence: [
        { label: b("Trade registry extract (Izmir Chamber of Commerce)", "Выписка из торгового реестра (Торговая палата Измира)"), ok: true, note: b("Name, address and registry number match", "Наименование, адрес и регистрационный номер совпадают") },
        { label: b("Tax number", "Налоговый номер"), ok: true, note: b("Active, Izmir Tax Office", "Действует, налоговая инспекция Измира") },
        { label: b("Authorised signatory", "Уполномоченный подписант"), ok: null, note: b("Signature circular uploaded; check that Emre Yılmaz is listed", "Образец подписей загружен; проверьте, что в нем указан Эмре Йылмаз") },
        { label: b("Vouched for by a Russian party", "Подтверждено российской стороной"), ok: true, note: b("Invited by Tamozhenny Partner for Yugstroy Materials", "Приглашен компанией «Таможенный партнер» для компании «Югстрой Материалы»") },
      ] },
    { id: "KYB-0090", org: "yugbroker", at: at(-1, 10), state: "pending_review", ready: at(-1, 10), checked: at(-1, 10),
      evidence: [
        { label: b("Entry in FCS's register of customs representatives", "Включение в реестр таможенных представителей ФТС России"), ok: true, note: b("Register no. 0451/00, in force", "Реестровый № 0451/00, действует") },
        { label: b("State registration (OGRN)", "ОГРН (ЕГРЮЛ)"), ok: true, note: b("OGRN 1162315011873, active", "ОГРН 1162315011873, действующее юрлицо") },
        { label: b("Signatory's authority", "Полномочия подписанта"), ok: false, note: b("The general director's term ended last month; the decision extending it is asked for", "Срок полномочий генерального директора истек в прошлом месяце; запрошено решение о его продлении") },
      ] },
    { id: "KYB-0087", org: "siam", at: at(-40), state: "verified", decidedAt: at(-39), decidedBy: "p-grigorieva",
      evidence: [{ label: b("Registry extract", "Выписка из реестра"), ok: true, note: b("Matches", "Совпадает") }] },
  ];

  st.notices = [
    { id: "N2", ws: "trade", org: "gorizont", at: at(-1, 11), title: b("Checklist ready", "Перечень готов"), body: b("SF-26-0412 · the customs representative's appointment filled itself", "SF-26-0412 · таможенный представитель назначен автоматически"), href: "/trade/shipment/?id=SF-26-0412", read: true },
    { id: "N3", ws: "trade", org: "dalprodukt", at: at(-2, 8), title: b("The general director's authority ends in 96 days", "Полномочия генерального директора истекают через 96 дней"), body: b("Протокол № 2/2023 · upload the participants' decision extending it", "Протокол № 2/2023 · загрузите решение участников о продлении"), href: "/trade/papers/", read: false },
    { id: "N4", ws: "broker", org: "tpartner", at: at(0, 8), title: b("Declaration waiting for your approval", "Декларация ожидает вашей подписи"), body: b("SF-26-0398 · prepared by Marina Kozlova", "SF-26-0398 · подготовила Марина Козлова"), href: "/broker/declaration/?id=SF-26-0398", read: false },
    { id: "N5", ws: "broker", org: "tpartner", at: at(-1, 14), title: b("Weight mismatch on SF-26-0389", "Расхождение веса в SF-26-0389"), body: b("The road consignment note disagrees with the packing list", "Вес в CMR не совпадает с упаковочным листом"), href: "/broker/file/?id=SF-26-0389", read: false },
    { id: "N6", ws: "broker", org: "tpartner", at: at(-1, 11), title: b("New file from Gorizont Trade", "Новое досье от «Горизонт Трейд»"), body: b("SF-26-0412 · LED lamps · sea, Saint Petersburg", "SF-26-0412 · светодиодные лампы · море, Санкт-Петербург"), href: "/broker/file/?id=SF-26-0412", read: true },
    { id: "N8", ws: "customs", org: "fts", post: "spb", at: at(-2, 9), title: b("Duplicate invoice on a shared file", "Повторный инвойс в направленном досье"), body: b("SF-26-0416 reuses invoice CL-2026-0871 from SF-26-0353", "В SF-26-0416 повторно использован инвойс CL-2026-0871 из SF-26-0353"), href: "/customs/pack/?id=SF-26-0416#checks", read: false, desk: true },
    { id: "N12", ws: "agency", org: "rsn", at: at(-2, 9), title: b("New file for you: turmeric and dried chillies", "Новое досье для вас: куркума и сушеный перец чили"), body: b("SF-26-0398 · food from India, arriving at the Big Port of Saint Petersburg", "SF-26-0398 · продукты из Индии, прибытие в Большой порт Санкт-Петербург"), href: "/agency/file/?id=SF-26-0398", read: false, desk: true },
    { id: "N9", ws: "admin", org: "sila", at: at(-2, 16), title: b("New verification to review", "Новая проверка на рассмотрение"), body: b("Izmir Steel Profiles · invited through a request link", "Izmir Steel Profiles · приглашен по ссылке на запрос"), href: "/admin/verifications/", read: false },
  ];

  // conversations between the brokerage and its clients, suppliers and forwarders, each about a file
  const msg = (id: string, from: string, by: string, to: string, day: number, hour: number, text: Bi, shipment?: string, type?: DocType, read = true) =>
    st.messages.push({ id, from, by, to, at: at(day, hour), text, shipment, type, read });
  msg("M-01", "tpartner", "p-kozlova", "gorizont", -1, 12, b("The LED lamps need a certificate of conformity to TR CU 004/2011 and 020/2011, entered in the register before we declare them. Can you ask Ningbo for the test reports now? Certification usually takes about a week.", "Для светодиодных ламп нужен сертификат соответствия ТР ТС 004/2011 и 020/2011, внесенный в реестр до подачи декларации на товары. Можете запросить у Ningbo протоколы испытаний сейчас? Сертификация обычно занимает около недели."), "SF-26-0412", "COC");
  msg("M-02", "gorizont", "p-sokolova", "tpartner", -1, 13, b("Done. Chen Wei says they will send the test reports this week and submit the invoice and packing list by Thursday.", "Готово. Чэнь Вэй говорит, что пришлют протоколы испытаний на этой неделе, а инвойс и упаковочный лист — до четверга."), "SF-26-0412");
  msg("M-03", "tpartner", "p-orlov", "gorizont", 0, 7, b("Filed yesterday as declaration 10216170/221126/5084731. Please confirm the payment of duties from your advance account in the FCS personal account today so that the goods can be released tomorrow.", "Вчера подана ДТ № 10216170/221126/5084731. Пожалуйста, сегодня подтвердите в личном кабинете ФТС списание платежей с вашего авансового счета, чтобы завтра товары выпустили."), "SF-26-0377", undefined, false);
  msg("M-04", "tpartner", "p-kozlova", "dalprodukt", -1, 14, b("The road consignment note shows 1,240 kg more than the packing list. Is Toros correcting the note, or was more loaded?", "В CMR на 1 240 кг больше, чем в упаковочном листе. Toros исправит накладную или загрузили больше?"), "SF-26-0389", "CMR");
  msg("M-05", "dalprodukt", "p-slebedev", "tpartner", 0, 7, b("Toros says the weighbridge figure includes the pallets. They are reissuing the note today with the same weight as the packing list.", "Toros говорит, что вес на весах включает поддоны. Сегодня они переоформят CMR с весом как в упаковочном листе."), "SF-26-0389", "CMR", false);
  msg("M-06", "tpartner", "p-orlov", "dalprodukt", -1, 17, b("We will prepare the spices declaration first thing tomorrow and file it before the flight lands.", "Завтра с утра подготовим ДТ на специи и подадим ее до прилета рейса."), "SF-26-0398");
  msg("M-07", "yugstroy", "p-akuznetsov", "tpartner", 0, 7, b("Izmir confirmed it received the request link. Emre will upload the documents tomorrow morning.", "Izmir подтвердил получение ссылки на запрос. Эмре загрузит документы завтра утром."), "SF-26-0405", undefined, false);
  msg("M-08", "tpartner", "p-kozlova", "severput", -2, 15, b("Please submit the air waybill as soon as the booking is confirmed. The gearbox parts fly tomorrow.", "Пожалуйста, загрузите авиагрузовую накладную, как только подтвердят бронирование. Части коробок передач летят завтра."), "SF-26-0409", "AWB");
  msg("M-09", "severput", "p-smirnov", "tpartner", -1, 9, b("Booking confirmed. The air waybill goes in as soon as the cargo is accepted at Hamburg.", "Бронирование подтверждено. Накладную загрузим, как только груз примут в Гамбурге."), "SF-26-0409", "AWB");

  st.audit = [
    { at: at(0, 8), who: b("Marina Kozlova (Tamozhenny Partner)", "Марина Козлова («ВЭД Партнер»)"), what: b("Prepared the declaration for SF-26-0398", "Подготовила ДТ по досье SF-26-0398"), ws: "broker" },
    { at: at(-1, 11), who: b("Elena Sokolova (Gorizont Trade)", "Елена Соколова («Горизонт Трейд»)"), what: b("Opened SF-26-0412 and shared it with customs", "Открыла досье SF-26-0412 и направила его в таможню"), ws: "trade" },
    { at: at(-39), who: b("Anna Grigorieva (Sila)", "Анна Григорьева (Sila)"), what: b("Verified Siam Tyre Industry", "Проверила Siam Tyre Industry"), ws: "admin" },
  ];
  // what the pre-arrival desk did on the seeded files, as each post's access log has it (the officer opened each pack, then
  // marked it reviewed), so the log and the officers' activity agree
  for (const x of st.shipments) if (x.customs.reviewed) {
    const who = b("Natalia Ivanova (Customs)", "Наталья Иванова (таможня)"), when = x.customs.reviewed.at;
    st.audit.push({ at: when, who, what: b(`Marked ${x.id} reviewed`, `Досье ${x.id} отмечено как проверенное`), ws: "customs", post: x.post },
      { at: when, who, what: b(`Opened the pack for ${x.id}`, `Открыт пакет для ${x.id}`), ws: "customs", post: x.post });
  }
  st.audit.sort((p, q) => q.at.localeCompare(p.at));
  // each customs post's own way of working, as its head set it: the notice it asks before arrival
  const set = (by: string) => ({ at: at(-20, 9), by });
  st.posts = {
    spb: { notice: 5, noticeBy: set("p-petrov") },
    novorossiysk: { notice: 3, noticeBy: set("p-novorossiysk") }, airport: { notice: 2, noticeBy: set("p-airport") }, pogranichny: { notice: 2, noticeBy: set("p-pogranichny") },
  };
  // what the bodies check, on the documents: Dalprodukt has brought in dates, molasses and turmeric before (not dried
  // chillies); the molasses is short-dated; the tiles of the two shipments are the same model
  st.orgs.dalprodukt.imported = ["080410", "200989", "091030"];
  const doc = (id: string, type: DocType) => { const x = st.shipments.find((y) => y.id === id); const it = x?.checklist.find((i) => i.type === type); return it?.doc ? st.docs[it.doc] : undefined; };
  const molasses = doc("SF-26-0389", "PL")?.lines?.find((l) => l.hs.startsWith("2009"));
  if (molasses) { molasses.batch = "DM-26-0311"; molasses.produced = at(-200); molasses.expires = at(20); }
  for (const id of ["SF-26-0353", "SF-26-0416"]) for (const l of [...(doc(id, "INV")?.lines ?? []), ...(doc(id, "PL")?.lines ?? [])]) l.model = "60×60 matt";
  for (const l of [...(doc("SF-26-0415", "INV")?.lines ?? []), ...(doc("SF-26-0415", "PL")?.lines ?? [])]) l.model = "205/55 R16";

  // the agencies' side: Rosselkhoznadzor planned samples of the turmeric and chillies (a first import, under its
  // aflatoxin measure) on arrival; its decision follows the declaration, which waits for the authorised signatory; it asked
  // the broker one question on the apricots and the juice, still to plan
  const side = (id: string, org: string, f: (s: Shipment) => void) => { const x = st.shipments.find((y) => y.id === id); if (x) { x.agencies = { ...x.agencies, [org]: x.agencies?.[org] ?? { views: [] } }; f(x); } };
  const after = (s: Shipment, days: number) => { const d = new Date(new Date(s.eta!).getTime() + days * 86_400_000); d.setUTCHours(6, 0, 0, 0); return d.toISOString(); };
  const yard = (x: Shipment) => b(`Inspection yard, ${POSTS[x.post].name.en}`, `Площадка досмотра, ${ruOf(POSTS[x.post].name)}`);
  side("SF-26-0398", "rsn", (x) => {
    const a = x.agencies!.rsn;
    a.views.push({ by: "p-pkuznetsov", at: at(-2, 9) });
    a.plan = { path: "sample", by: "p-pkuznetsov", at: at(-2, 11) };
    a.booked = { on: after(x, 0), kind: "sample", place: yard(x), by: "p-pkuznetsov", at: at(-2, 11) };
    a.checked = { by: "p-pkuznetsov", at: at(-2, 11) };
    addEvent(x, at(-2, 11), b(`Rosselkhoznadzor plans: samples for the lab, expected ${fmtDate(a.booked.on, "en")}, ${yard(x).en}`, `Россельхознадзор планирует: отбор проб в лабораторию, ожидается ${fmtDate(a.booked.on, "ru")}, ${ruOf(yard(x))}`), b("Rosselkhoznadzor", "Россельхознадзор"));
    addEvent(x, at(-2, 11), b("Rosselkhoznadzor checked the documents before arrival", "Россельхознадзор проверил документы до прибытия"), b("Rosselkhoznadzor", "Россельхознадзор"));
  });
  side("SF-26-0389", "rsn", (x) => {
    x.agencies!.rsn.views.push({ by: "p-pkuznetsov", at: at(-3, 9) });
    x.customs.questions.push({ id: "Q-0389-P1", by: "p-pkuznetsov", org: "rsn", at: at(-3, 9), type: "HEALTH", state: "answered",
      text: b("Are the juice and the apricots from the producer the phytosanitary certificate names?", "Сок и абрикосы от того же производителя, что указан в фитосанитарном сертификате?"),
      answer: { text: b("Yes: one producer makes both; the certificate covers both lines.", "Да: оба товара выпускает один производитель, сертификат охватывает обе позиции."), by: "p-orlov", at: at(-3, 12) } });
  });
  for (const x of st.shipments) {
    const events = [...x.events].sort((p, q) => p.at.localeCompare(q.at));
    x.events = [];
    for (const e of events) addEvent(x, e.at, e.action, e.actor);
  }
  return st;
}

function buildShipment(st: State, d: Def, at: (days: number, hour?: number) => string): Shipment {
  const s: Shipment = {
    id: d.id, goods: d.goods, category: d.category, mode: d.mode, origin: { country: d.country, place: d.place, ...(d.from ? { from: d.from } : {}), ...(d.from && st.orgs[d.exporter]?.freeZone && st.orgs[d.exporter].country === d.from ? { freeZone: true as const } : {}) }, post: d.post,
    etd: at(d.etd, 10), eta: at(d.eta, 6), importer: d.importer, exporter: d.exporter, forwarder: d.forwarder, agent: d.agent, broker: d.broker,
    currency: d.currency, incoterm: d.incoterm, payment: d.payment, ...(d.payment === "cad" ? { collection: "dp" as const } : {}), lines: d.lines, refs: d.refs, checklist: [], docs: [], checks: [],
    declaration: { state: "not_ready" }, customs: { shared: !!d.shared, questions: [], notes: [], views: [] }, events: [],
    createdAt: at(d.created, 11), createdBy: d.importer, demoFlaws: d.flaws,
  };
  // the demo's files asked for every optional document their goods would take (not the importer's own insurance: its
  // own choice, T-INSBUYER)
  s.asked = st.rules.filter((r) => r.optional && r.layer !== "terms").map((r) => r.id);
  // (the importer's word on the rows of the lists the code doesn't settle, in before the list of documents)
  const said = (d.said ?? []).flatMap((x) => (lineOf(x.hs)?.listed ?? []).filter((r) => r.reg === x.reg && rowQuestion(r))
    .map((r) => ({ hs: x.hs, row: r.key, by: signer(d.importer), at: at(x.at, 9), ...(x.yes ? { yes: true as const } : {}) })));
  if (said.length) s.unlisted = said;
  // (its files paid in advance, by collection or on open account are well under way, opened before the proforma came
  // first: they run as such files do)
  s.checklist = buildChecklist(s, st.rules.filter((r) => d.payment === "lc" || (r.id !== "P-PROFORMA" && r.id !== "P-SETTLE")));
  s.asked = s.asked.filter((r) => s.checklist.some((i) => i.rule === r));
  if (!s.asked.length) delete s.asked;
  const imp = st.orgs[d.importer];
  addEvent(s, s.createdAt, b("Shipment file opened, with its list of documents", "Досье поставки открыто вместе с перечнем документов"), imp.short);
  // the importer's appointment of its broker, in force: one signature covers every shipment it gives that broker, and the
  // file holds a copy of it (actions.ts attachAppointment)
  const mandate = d.broker ? st.mandates.find((m) => m.importer === d.importer && m.broker === d.broker && m.state === "active") : undefined;
  const appointment = s.checklist.find((i) => i.type === "MANDATE");
  if (mandate && appointment) {
    const docId = `DOC-${mandate.id}-${s.id}`;
    st.docs[docId] = { id: docId, type: "MANDATE", number: mandate.id, shipment: s.id, issuer: d.importer, submittedBy: d.importer, person: mandate.signed?.by ?? signer(d.importer), at: s.createdAt, version: 1, fingerprint: hash(docId), source: "member", date: mandate.signed?.at ?? mandate.from, holder: mandate.broker };
    Object.assign(appointment, { doc: docId, state: "checked" });
    s.docs.push(docId);
  }
  // paid through the banks: the paper originals go through them
  if (throughBanks(d)) s.originals = { how: "bank" };
  if (d.shared) {
    s.customs.shared = true; s.customs.sharedAt = s.createdAt; s.customs.sharedBy = signer(d.importer);
    addEvent(s, s.createdAt, b(`Sent to ${customsAt(d.post).en}`, `Направлено: ${ruOf(customsAt(d.post))}`), imp.short);
  }
  // (and the importer's foreign trade contract, given with the supplier's invoice: ТК ЕАЭС ст. 108)
  const invIn = d.submit.find((x) => x.type === "INV");
  const subs: Sub[] = invIn && !d.submit.some((x) => x.type === "CONTRACT") ? [...d.submit, { type: "CONTRACT", at: invIn.at, by: d.importer }] : d.submit;
  for (const sub of subs) {
    let it = s.checklist.find((i) => i.type === sub.type);
    // a document only the credit calls for (a certificate of origin the goods' origin doesn't need, ТК ЕАЭС ст. 29,
    // Решение Совета ЕЭК № 49 п. 23) is on the seller's list as the credit's, as applyCredit puts it there
    if (!it && d.payment === "lc" && creditAsks(st, s).includes(sub.type)) {
      it = { key: `credit-${sub.type}`, type: sub.type, label: { ...DOC[sub.type].name }, owner: s.exporter, due: "before_shipping", state: "to_submit", addedBy: "credit" };
      s.checklist.push(it);
    }
    if (!it) continue;
    const org = sub.by ?? it.owner;
    // a document the importer asked its bank for is the bank's to send
    if (st.orgs[org]?.kind === "bank") it.owner = org;
    const flaws = [...(sub.flaws ?? [])];
    let doc = readDocument(s, sub.ebl ? "EBL" : sub.type, org, signer(org), at(sub.at, 10 + (s.docs.length % 6)), { flaws, source: "member", ...(sub.number ? { number: sub.number } : {}), ...(sub.ebl ? { issuer: "pearl" } : {}) });
    if (sub.ebl) {
      // the carrier issued it to the shipper, who endorsed it to the importer; maybe already surrendered for delivery
      doc.issuingBody = st.orgs.pearl.name;
      doc.ebl = { carrier: "pearl", form: "to_order", state: "active", holder: d.importer, platform: b("Sila", "Sila"),
        steps: [{ at: at(sub.at, 7), kind: "issued", by: "pearl", to: org }, { at: doc.at, kind: "endorsed", by: org, to: d.importer }] };
      // issued in Sila by the line: its form, checked by the shipper, signed
      s.bl = { ...blDraft(st, s, "pearl"), state: "issued", kind: "ebl", doc: doc.id, number: doc.number, vessel: doc.vessel ?? "", voyage: doc.voyage ?? "" };
      s.line = "pearl";
      if (sub.ebl.surrendered !== undefined) {
        const t = at(sub.ebl.surrendered, 9);
        doc.ebl.steps.push({ at: t, kind: "surrendered", by: d.importer, to: "gma" });
        doc.ebl.state = "surrendered"; doc.ebl.holder = "gma";
        addEvent(s, t, b("eBL surrendered for delivery to Nevsky Shipping Agency", "Электронный коносамент сдан ООО «Нева Шиппинг Эйдженси» для получения груза"), imp.short);
      }
    }
    if (flaws.includes("cmr-weight")) doc = { ...doc, grossKg: (doc.grossKg ?? 0) + 1240 };
    if (sub.review) doc = { ...doc, lowConfidence: sub.review };
    st.docs[doc.id] = doc;
    it.doc = doc.id; it.state = sub.review ? "in_review" : "checked"; s.docs.push(doc.id);
    addEvent(s, doc.at, sub.ebl ? b(`Electronic bill of lading endorsed to ${imp.short.en}, which now holds it`, `Электронный коносамент индоссирован компании ${ruOf(imp.short)}: теперь она его держатель`) : b(`${DOC[sub.type].name.en} submitted and signed`, `${ruOf(DOC[sub.type].name)}: представлен и подписан`), st.orgs[org].short);
    if (sub.review) st.reviews.push({ id: `RV-${s.id.slice(-4)}-${sub.type}`, shipment: s.id, doc: doc.id, field: sub.review.field, read: sub.review.read, confidence: sub.review.confidence, at: doc.at, state: "open" });
  }
  // the supplier's first document took the order on, where it hadn't answered it (as submitDocument records it)
  const first = s.docs.map((id) => st.docs[id]).filter((x) => x?.submittedBy === d.exporter).sort((x, y) => x.at.localeCompare(y.at))[0];
  if (first && !s.order) {
    s.order = { org: d.exporter, answer: "accepted", at: first.at, by: signer(d.exporter), sent: true };
    addEvent(s, first.at, renderBi(msg("history.submitDocument.3", { actor: { org: d.exporter, role: true } }), { st, s }), st.orgs[d.exporter].short);
  }
  // the exporting country's export declaration: sent by the exporter, or in answer to customs
  if (d.exported) {
    const e = d.exported, org = d.exporter;
    const priced = e.unitPrice !== undefined ? s.lines.map((l) => ({ ...l, unitPrice: e.unitPrice!, value: Math.round(l.qty * e.unitPrice! * 100) / 100 })) : undefined;
    const doc = readDocument(s, "EXPORTDECL", org, signer(org), at(e.at, 15), { source: "member", ...(priced ? { extra: { lines: priced, total: priced.reduce((a, l) => a + l.value, 0) } } : {}) });
    st.docs[doc.id] = doc; s.docs.push(doc.id);
    if (e.asked) {
      const qid = `Q-${s.id.slice(-4)}-EX`;
      s.customs.questions.push({ id: qid, by: e.asked.by, at: at(e.asked.at, 10), type: "EXPORTDECL", state: "answered", text: e.asked.text,
        answer: { text: b("Export declaration submitted", "Экспортная декларация представлена"), by: signer(org), at: doc.at, doc: doc.id } });
      s.checklist.push({ key: `Q-${qid}`, type: "EXPORTDECL", label: b("Export declaration, asked by customs", "Экспортная декларация, запрошенная таможней"), owner: org, due: "before_arrival",
        dueAt: at(e.asked.at + 2, 10), state: "checked", addedBy: "customs", reason: e.asked.text, question: qid, doc: doc.id });
      addEvent(s, at(e.asked.at, 10), b("Customs asked a question; added to the checklist", "Таможня задала вопрос; добавлено в перечень"), b("Customs", "Таможня"));
    }
    addEvent(s, doc.at, b("Export declaration submitted and signed", "Экспортная декларация представлена и подписана"), st.orgs[org].short);
  }
  // the importer released what came in to its broker, and on a shared file to customs and the agencies that approve
  // its goods (docs/adr/0014)
  const on = s.docs.filter((id) => st.docs[id]);
  if (on.length) {
    const last = [s.createdAt, ...on.map((id) => st.docs[id].at)].sort().at(-1)!;
    const to = [d.broker, ...(s.customs.shared ? ["fts", ...Object.values(st.orgs).filter((o) => o.kind === "agency" && forAgency(st, s, o)).map((o) => o.id)] : [])];
    s.releases = [{ id: `RL-${s.id.slice(-4)}`, at: last, org: d.importer, by: signer(d.importer), to, docs: on }];
    // (said as the act says it, actions.ts releaseDocuments: one message, the documents as typed values)
    addEvent(s, last, renderBi(msg("history.sent", { auto: { key: "no" }, count: counted("document", on.length, "obj"), to: { text: listBi(to.map((o) => (o === "fts" ? customsAt(s.post) : st.orgs[o].short))) },
      docs: { list: on.map((d) => ({ doc: d })), join: "bare" } }), { st, s }), imp.short);
  }
  if (d.reviewed !== undefined) {
    s.customs.reviewed = { by: "p-ivanova", at: at(d.reviewed, 10) };
    s.customs.views.push({ by: "p-ivanova", at: at(d.reviewed, 10) });
    addEvent(s, at(d.reviewed, 10), b("Reviewed by customs before arrival", "Проверено таможней до прибытия"), b("Customs", "Таможня"));
  }
  if (d.id === "SF-26-0377") {
    s.customs.questions.push({ id: "Q-0377-1", by: "p-ivanova", at: at(-3, 10), type: "COC", state: "answered",
      text: b("Does the certificate of conformity cover both models (520 L and 300 L)?", "Распространяется ли сертификат соответствия на обе модели (520 л и 300 л)?"),
      answer: { text: b("Yes: the certificate of conformity covers both models; see its annex.", "Да, сертификат соответствия распространяется на обе модели; см. приложение к нему."), by: "p-orlov", at: at(-3, 13) } });
  }
  if (d.decl) {
    const { at: dayAt, ...rest } = d.decl;
    s.declaration = { ...s.declaration, ...rest };
    // the broker confirmed the codes when preparing the declaration
    s.codes = { by: rest.preparedBy ?? signer(d.broker), at: at(dayAt ?? 0, 8) };
    const t = at(dayAt ?? 0, 9);
    if (rest.preparedBy) { s.declaration.preparedAt = t; addEvent(s, t, b("Declaration sheet prepared", "Проект декларации подготовлен"), st.people[rest.preparedBy].name); }
    if (rest.approvedBy) { s.declaration.approvedAt = at(dayAt ?? 0, 10); addEvent(s, s.declaration.approvedAt, b("Declaration approved by the authorised signatory", "Декларация подписана уполномоченным лицом"), st.people[rest.approvedBy].name); }
  }
  // a shared file with its supplier's invoice in has reached the post and the agencies whose goods it is
  if (s.customs.shared && s.checklist.some((i) => i.type === "INV" && i.doc)) {
    s.customs.reachedAt = s.customs.sharedAt;
    const ags = Object.values(st.orgs).filter((o) => o.kind === "agency" && forAgency(st, s, o)).map((o) => o.id);
    if (ags.length) s.customs.agencies = ags;
  }
  // keep the timeline in time order, and the hash chain over that order
  const events = [...s.events].sort((x, y) => x.at.localeCompare(y.at));
  s.events = [];
  for (const e of events) addEvent(s, e.at, e.action, e.actor);
  return s;
}

export { addDays };
