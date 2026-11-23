import { counted, msg, renderBi } from "./msg";
import { fmtDate } from "../format";
import { checked as ddChecked, domainOf } from "./diligence";
import { type Bi, listBi, ruOf } from "../i18n";
import { customsAt, DOC, POSTS, RULES } from "./catalog";
import { forAgency } from "./agency";
import { creditAsks } from "./bank";
import { addDays, addEvent, blDraft, buildChecklist, hash, isOpen, readDocument, recheck } from "./engine";
import { withEnv } from "./env";
import type { DocType, Doc, KybAlert, KybCheck, KybKey, Line, Mandate, Org, Payment, Person, Shipment, State } from "./types";
import { throughBanks } from "./types";

// Seed data for the prototype. All companies, people, documents and numbers are fictional. Dates are relative to
// the moment the demo is (re)seeded, so the story always reads "now".

export const VERSION = 38;
const b = (en: string, ar: string, ru?: string): Bi => ({ en, ar, ru });

const ORGS: Org[] = [
  // trading companies: Russian importers
  { id: "gorizont", kind: "trading", profile: "importer", name: b("Gorizont Trade LLC", "Gorizont Trade LLC", "ООО «Горизонт Трейд»"), short: b("Gorizont Trade", "Gorizont Trade", "Горизонт Трейд"), country: "RU", city: b("Moscow", "Moscow", "Москва"), verified: "verified", member: true, email: "import@gorizont-trade.ru", ids: { cr: "1187746512340", customsCode: "7714052361" } },
  { id: "dalprodukt", kind: "trading", profile: "importer", name: b("Dalprodukt LLC", "Dalprodukt LLC", "ООО «Дальпродукт»"), short: b("Dalprodukt", "Dalprodukt", "Дальпродукт"), country: "RU", city: b("Vladivostok", "Vladivostok", "Владивосток"), verified: "verified", member: true, email: "ops@dalprodukt.ru", ids: { cr: "1192536018745", customsCode: "2540238417" } },
  { id: "yugstroy", kind: "trading", profile: "importer", name: b("Yugstroy Materials LLC", "Yugstroy Materials LLC", "ООО «Югстрой Материалы»"), short: b("Yugstroy Materials", "Yugstroy Materials", "Югстрой Материалы"), country: "RU", city: b("Novorossiysk", "Novorossiysk", "Новороссийск"), verified: "verified", member: true, email: "logistics@yugstroy-m.ru", ids: { cr: "1172315004412", customsCode: "2315196640" } },
  { id: "kap", kind: "trading", profile: "importer", name: b("Avtodetal Import LLC", "Avtodetal Import LLC", "ООО «Автодеталь Импорт»"), short: b("Avtodetal Import", "Avtodetal Import", "Автодеталь Импорт"), country: "RU", city: b("Saint Petersburg", "Saint Petersburg", "Санкт-Петербург"), verified: "verified", member: true, email: "import@avtodetal-import.ru", ids: { cr: "1167847220981", customsCode: "7810612873" } },
  // trading companies: foreign exporters and forwarders
  { id: "ningbo", kind: "trading", profile: "exporter", activity: "maker", name: b("Ningbo Everbright Lighting Co., Ltd.", "نينغبو إيفربرايت للإنارة المحدودة", "Ningbo Everbright Lighting Co., Ltd."), short: b("Ningbo Everbright Lighting", "نينغبو إيفربرايت", "Ningbo Everbright Lighting"), country: "CN", city: b("Ningbo, Zhejiang, China", "نينغبو، تشجيانغ، الصين", "Нинбо, Чжэцзян, Китай"), verified: "verified", member: true, email: "export@everbright-light.cn", ids: { chamber: "CCPIT-NB 33021" } },
  { id: "mumbai", kind: "trading", profile: "exporter", activity: "maker", name: b("Mumbai Spice Exports Pvt. Ltd.", "مومباي لتصدير التوابل", "Mumbai Spice Exports Pvt. Ltd."), short: b("Mumbai Spice Exports", "مومباي للتوابل", "Mumbai Spice Exports"), country: "IN", city: b("Navi Mumbai, India", "نافي مومباي، الهند", "Нави-Мумбаи, Индия"), verified: "verified", member: true, email: "docs@mumbaispice.in", ids: {} },
  { id: "izmir", kind: "trading", profile: "exporter", activity: "maker", name: b("Izmir Steel Profiles A.Ş.", "إزمير لمقاطع الصلب", "Izmir Steel Profiles A.Ş."), short: b("Izmir Steel Profiles", "إزمير للصلب", "Izmir Steel Profiles"), country: "TR", city: b("Izmir, Türkiye", "إزمير، تركيا", "Измир, Турция"), verified: "pending", member: false, email: "export@izmirsteel.com.tr", ids: {} },
  { id: "najd", kind: "trading", profile: "exporter", activity: "maker", name: b("Najd Food Industries", "نجد للصناعات الغذائية", "Najd Food Industries"), short: b("Najd Food Industries", "نجد للأغذية", "Najd Food Industries"), country: "SA", city: b("Riyadh, Saudi Arabia", "الرياض، السعودية", "Эр-Рияд, Саудовская Аравия"), verified: "verified", member: true, email: "export@najdfood.sa", ids: {} },
  { id: "jebel", kind: "trading", profile: "exporter", activity: "trader", freeZone: b("Jebel Ali Free Zone", "المنطقة الحرة بجبل علي", "Свободная зона Джебель-Али"), name: b("Jebel Ali Distribution FZE", "جبل علي للتوزيع", "Jebel Ali Distribution FZE"), short: b("Jebel Ali Distribution", "جبل علي للتوزيع", "Jebel Ali Distribution"), country: "AE", city: b("Jebel Ali Free Zone, Dubai", "المنطقة الحرة بجبل علي، دبي", "Свободная зона Джебель-Али, Дубай"), verified: "verified", member: true, email: "shipping@jadist.ae", ids: {} },
  { id: "hansa", kind: "trading", profile: "exporter", activity: "maker", name: b("Hansa Antriebstechnik GmbH", "هانزا لتقنيات نقل الحركة", "Hansa Antriebstechnik GmbH"), short: b("Hansa Antriebstechnik", "هانزا", "Hansa Antriebstechnik"), country: "DE", city: b("Hamburg, Germany", "هامبورغ، ألمانيا", "Гамбург, Германия"), verified: "verified", member: true, email: "export@hansa-antrieb.de", ids: {} },
  { id: "siam", kind: "trading", profile: "exporter", activity: "maker", name: b("Siam Tyre Industry Co.", "سيام لصناعة الإطارات", "Siam Tyre Industry Co."), short: b("Siam Tyre Industry", "سيام للإطارات", "Siam Tyre Industry"), country: "TH", city: b("Laem Chabang, Thailand", "لايم تشابانغ، تايلاند", "Лаем Чабанг, Таиланд"), verified: "verified", member: true, email: "export@siamtyre.co.th", ids: {} },
  { id: "levante", kind: "trading", profile: "exporter", activity: "maker", name: b("Cerámica Levante S.L.", "سيراميكا ليفانتي", "Cerámica Levante S.L."), short: b("Cerámica Levante", "سيراميكا ليفانتي", "Cerámica Levante"), country: "ES", city: b("Castellón, Spain", "كاستيون، إسبانيا", "Кастельон, Испания"), verified: "verified", member: true, email: "export@ceramicalevante.es", ids: {} },
  { id: "severput", kind: "trading", profile: "forwarder", name: b("Severny Put Logistics LLC", "Severny Put Logistics LLC", "ООО «Северный путь Логистик»"), short: b("Severny Put Logistics", "Severny Put Logistics", "Северный путь Логистик"), country: "RU", city: b("Saint Petersburg", "Saint Petersburg", "Санкт-Петербург"), verified: "verified", member: true, email: "air@sevput-logistics.ru", ids: { cr: "1157847301125" } },
  // the carrier and its agent in Russia (eBLs are issued by the carrier and surrendered to its agent for the delivery order)
  { id: "pearl", kind: "carrier", name: b("Pearl Eurasia Line", "خط اللؤلؤ الأوراسي", "Pearl Eurasia Line"), short: b("Pearl Eurasia Line", "خط اللؤلؤ الأوراسي", "Pearl Eurasia Line"), country: "AE", city: b("Dubai, UAE", "دبي، الإمارات", "Дубай, ОАЭ"), verified: "verified", member: true, email: "ebl@pearleurasia.ae", ids: {} },
  { id: "gma", kind: "carrier", name: b("Nevsky Shipping Agency LLC", "Nevsky Shipping Agency LLC", "ООО «Нева Шиппинг Эйдженси»"), short: b("Nevsky Shipping Agency", "Nevsky Shipping Agency", "Нева Шиппинг"), country: "RU", city: b("Saint Petersburg", "Saint Petersburg", "Санкт-Петербург"), verified: "verified", member: true, email: "do@nevsky-agency.ru", ids: { cr: "1127847455030" } },
  // brokers
  { id: "tpartner", kind: "broker", name: b("Tamozhenny Partner LLC", "Tamozhenny Partner LLC", "ООО «ВЭД Партнер»"), short: b("Tamozhenny Partner", "Tamozhenny Partner", "ВЭД Партнер"), country: "RU", city: b("Saint Petersburg", "Saint Petersburg", "Санкт-Петербург"), verified: "verified", member: true, email: "desk@tampartner.ru", ids: { cr: "1147847268119", brokerLicence: "0384/00" } },
  { id: "deklarant", kind: "broker", name: b("Deklarant Servis LLC", "Deklarant Servis LLC", "ООО «Декларант Сервис»"), short: b("Deklarant Servis", "Deklarant Servis", "Декларант Сервис"), country: "RU", city: b("Saint Petersburg", "Saint Petersburg", "Санкт-Петербург"), verified: "verified", member: true, email: "ops@deklarant-servis.ru", ids: { brokerLicence: "0217/01" } },
  { id: "yugbroker", kind: "broker", name: b("Yug-Broker LLC", "Yug-Broker LLC", "ООО «Юг-Брокер»"), short: b("Yug-Broker", "Yug-Broker", "Юг-Брокер"), country: "RU", city: b("Novorossiysk", "Novorossiysk", "Новороссийск"), verified: "pending", member: true, email: "info@yug-broker.ru", ids: { brokerLicence: "0451/00" } },
  // customs and the operator
  { id: "fts", kind: "customs", name: b("Federal Customs Service of Russia", "Federal Customs Service of Russia", "Федеральная таможенная служба"), short: b("Customs", "الجمارك", "Таможня"), country: "RU", city: b("Moscow", "Moscow", "Москва"), verified: "verified", member: true, email: "eservices@customs.gov.ru", ids: {} },
  // the bodies that control goods at the border besides customs: Rosselkhoznadzor (veterinary and plant quarantine) and
  // Rospotrebnadzor (sanitary and quarantine control)
  { id: "rsn", kind: "agency", name: b("Federal Service for Veterinary and Phytosanitary Surveillance", "Federal Service for Veterinary and Phytosanitary Surveillance", "Федеральная служба по ветеринарному и фитосанитарному надзору"), short: b("Rosselkhoznadzor", "Rosselkhoznadzor", "Россельхознадзор"), country: "RU", city: b("Moscow", "Moscow", "Москва"), verified: "verified", member: true, email: "border@rsn.example", ids: {}, agencies: [1, 2, 3, 13, 14] },
  { id: "rpn", kind: "agency", name: b("Federal Service for Surveillance on Consumer Rights Protection and Human Wellbeing", "Federal Service for Surveillance on Consumer Rights Protection and Human Wellbeing", "Федеральная служба по надзору в сфере защиты прав потребителей и благополучия человека"), short: b("Rospotrebnadzor", "Rospotrebnadzor", "Роспотребнадзор"), country: "RU", city: b("Moscow", "Moscow", "Москва"), verified: "verified", member: true, email: "border@rpn.example", ids: {}, agencies: [4] },
  // a bank works through the link the importer sends it, like a supplier: it has no workspace
  { id: "severny", kind: "bank", name: b("Severny Kapital Bank JSC", "Severny Kapital Bank JSC", "АО АКБ «Северный капитал»"), short: b("Severny Kapital Bank", "Severny Kapital Bank", "АКБ «Северный капитал»"), country: "RU", city: b("Moscow", "Moscow", "Москва"), verified: "verified", member: false, email: "s.romanova@sevkapbank.ru", ids: {} },
  { id: "sila", kind: "operator", name: b("Sila Operations", "عمليات صلة", "Операционная служба Sila"), short: b("Sila", "صلة", "Sila"), country: "RU", city: b("Moscow", "Moscow", "Москва"), verified: "verified", member: true, email: "ops@sila.ru", ids: {} },
];

const PEOPLE: Person[] = [
  { id: "p-sokolova", org: "gorizont", name: b("Elena Sokolova", "Elena Sokolova", "Елена Соколова"), role: b("General manager · signatory", "المديرة العامة · مفوضة بالتوقيع", "Генеральный директор · подписант"), admin: true, email: "e.sokolova@gorizont-trade.ru" },
  { id: "p-volkov", org: "gorizont", name: b("Dmitry Volkov", "Dmitry Volkov", "Дмитрий Волков"), role: b("Logistics", "اللوجستيات", "Логистика"), email: "d.volkov@gorizont-trade.ru" },
  { id: "p-slebedev", org: "dalprodukt", name: b("Sergey Lebedev", "Sergey Lebedev", "Сергей Лебедев"), role: b("Signatory", "مفوض بالتوقيع", "Подписант"), admin: true, email: "s.lebedev@dalprodukt.ru" },
  { id: "p-akuznetsov", org: "yugstroy", name: b("Andrey Kuznetsov", "Andrey Kuznetsov", "Андрей Кузнецов"), role: b("Signatory", "مفوض بالتوقيع", "Подписант"), admin: true, email: "a.kuznetsov@yugstroy-m.ru" },
  { id: "p-kap", org: "kap", name: b("Pavel Morozov", "Pavel Morozov", "Павел Морозов"), role: b("Signatory", "مفوض بالتوقيع", "Подписант"), admin: true, email: "p.morozov@avtodetal-import.ru" },
  { id: "p-chen", org: "ningbo", name: b("Chen Wei", "تشن وي", "Чэнь Вэй"), role: b("Export manager · signatory", "مدير التصدير · مفوض بالتوقيع", "Менеджер по экспорту · подписант"), admin: true, email: "chen.wei@everbright-light.cn" },
  { id: "p-lina", org: "ningbo", name: b("Li Na", "لي نا", "Ли На"), role: b("Export documents", "مستندات التصدير", "Экспортные документы"), email: "li.na@everbright-light.cn" },
  { id: "p-priya", org: "mumbai", name: b("Priya Sharma", "بريا شارما", "Прия Шарма"), role: b("Export documents", "مستندات التصدير", "Экспортные документы"), admin: true, email: "priya@mumbaispice.in" },
  { id: "p-emre", org: "izmir", name: b("Emre Yılmaz", "أمره يلماز", "Эмре Йылмаз"), role: b("Export sales", "مبيعات التصدير", "Экспортные продажи"), admin: true, email: "export@izmirsteel.com.tr" },
  { id: "p-qahtani", org: "najd", name: b("Abdulrahman Al-Qahtani", "عبدالرحمن القحطاني", "Абдулрахман аль-Кахтани"), role: b("Logistics", "اللوجستيات", "Логистика"), admin: true, email: "a.qahtani@najdfood.sa" },
  { id: "p-rashid", org: "jebel", name: b("Rashid Khan", "راشد خان", "Рашид Хан"), role: b("Shipping", "الشحن", "Отгрузка"), admin: true, email: "rashid@jadist.ae" },
  { id: "p-jonas", org: "hansa", name: b("Jonas Weber", "يوناس فيبر", "Йонас Вебер"), role: b("Export", "التصدير", "Экспорт"), admin: true, email: "j.weber@hansa-antrieb.de" },
  { id: "p-somchai", org: "siam", name: b("Somchai Prasert", "سومتشاي براسيرت", "Сомчай Прасерт"), role: b("Export", "التصدير", "Экспорт"), admin: true, email: "somchai@siamtyre.co.th" },
  { id: "p-elena", org: "levante", name: b("Elena Ruiz", "إيلينا رويث", "Елена Руис"), role: b("Export", "التصدير", "Экспорт"), admin: true, email: "elena@ceramicalevante.es" },
  { id: "p-smirnov", org: "severput", name: b("Igor Smirnov", "Igor Smirnov", "Игорь Смирнов"), role: b("Air freight", "الشحن الجوي", "Авиаперевозки"), admin: true, email: "i.smirnov@sevput-logistics.ru" },
  { id: "p-pearl", org: "pearl", name: b("Anita Rao", "أنيتا راو", "Анита Рао"), role: b("Documentation", "المستندات", "Документы"), admin: true, email: "ebl@pearleurasia.ae" },
  { id: "p-gma", org: "gma", name: b("Oleg Fedorov", "Oleg Fedorov", "Олег Федоров"), role: b("Delivery orders", "أذونات التسليم", "Деливери-ордеры"), admin: true, email: "do@nevsky-agency.ru" },
  { id: "p-orlov", org: "tpartner", name: b("Alexey Orlov", "Alexey Orlov", "Алексей Орлов"), role: b("Licensed broker", "مخلّص مرخّص", "Уполномоченный сотрудник"), admin: true, email: "a.orlov@tampartner.ru", licence: "CB-2231-01" },
  { id: "p-kozlova", org: "tpartner", name: b("Marina Kozlova", "Marina Kozlova", "Марина Козлова"), role: b("Declarations", "البيانات", "Декларации"), email: "m.kozlova@tampartner.ru" },
  { id: "p-popov", org: "tpartner", name: b("Nikolay Popov", "Nikolay Popov", "Николай Попов"), role: b("Port representative", "مندوب الميناء", "Представитель в порту"), email: "n.popov@tampartner.ru" },
  { id: "p-belov", org: "deklarant", name: b("Viktor Belov", "Viktor Belov", "Виктор Белов"), role: b("Licensed broker", "مخلّص مرخّص", "Уполномоченный сотрудник"), admin: true, email: "v.belov@deklarant-servis.ru", licence: "CB-1874-01" },
  { id: "p-ivanova", org: "fts", name: b("Natalia Ivanova", "Natalia Ivanova", "Наталья Иванова"), role: b("Officer · Pre-arrival desk, all posts", "موظفة جمركية · مكتب ما قبل الوصول، كل المراكز", "Должностное лицо · проверка до прибытия, все посты"), email: "n.ivanova@customs.gov.ru" },
  { id: "p-vasiliev", org: "fts", name: b("Artem Vasiliev", "Artem Vasiliev", "Артем Васильев"), role: b("Officer · inspection, Baltic customs post", "Officer · inspection, Baltic customs post", "Должностное лицо · досмотр, Балтийский таможенный пост"), email: "a.vasiliev@customs.gov.ru", post: "spb" },
  { id: "p-petrov", org: "fts", name: b("Mikhail Petrov", "Mikhail Petrov", "Михаил Петров"), role: b("Head · Baltic customs post", "Head · Baltic customs post", "Начальник · Балтийский таможенный пост"), admin: true, email: "m.petrov@customs.gov.ru", post: "spb" },
  { id: "p-novorossiysk", org: "fts", name: b("Roman Zaitsev", "Roman Zaitsev", "Роман Зайцев"), role: b("Head · Novorossiysk customs post", "Head · Novorossiysk customs post", "Начальник · Новороссийский таможенный пост"), admin: true, email: "r.zaitsev@customs.gov.ru", post: "novorossiysk" },
  { id: "p-airport", org: "fts", name: b("Olga Nikitina", "Olga Nikitina", "Ольга Никитина"), role: b("Head · Sheremetyevo cargo customs post", "Head · Sheremetyevo cargo customs post", "Начальник · таможенный пост Аэропорт Шереметьево (грузовой)"), admin: true, email: "o.nikitina@customs.gov.ru", post: "airport" },
  { id: "p-pogranichny", org: "fts", name: b("Yuri Komarov", "Yuri Komarov", "Юрий Комаров"), role: b("Head · Pogranichny road crossing customs post", "Head · Pogranichny road crossing customs post", "Начальник · таможенный пост МАПП Пограничный"), admin: true, email: "y.komarov@customs.gov.ru", post: "pogranichny" },
  { id: "p-belova", org: "rsn", name: b("Natalia Belova", "Natalia Belova", "Наталья Белова"), role: b("Head · Border veterinary control", "Head · Border veterinary control", "Руководитель · пограничный ветеринарный контроль"), admin: true, email: "n.belova@rsn.example" },
  { id: "p-pkuznetsov", org: "rsn", name: b("Pavel Kuznetsov", "Pavel Kuznetsov", "Павел Кузнецов"), role: b("State veterinary inspector", "State veterinary inspector", "Государственный ветеринарный инспектор"), email: "p.kuznetsov@rsn.example" },
  { id: "p-smirnova", org: "rpn", name: b("Olga Smirnova", "Olga Smirnova", "Ольга Смирнова"), role: b("Head · Sanitary and quarantine control", "Head · Sanitary and quarantine control", "Руководитель · санитарно-карантинный контроль"), admin: true, email: "o.smirnova@rpn.example" },
  { id: "p-ilebedev", org: "rpn", name: b("Igor Lebedev", "Igor Lebedev", "Игорь Лебедев"), role: b("Sanitary and quarantine inspector", "Sanitary and quarantine inspector", "Специалист санитарно-карантинного контроля"), email: "i.lebedev@rpn.example" },
  { id: "p-grigorieva", org: "sila", name: b("Anna Grigorieva", "Anna Grigorieva", "Анна Григорьева"), role: b("Reviewer", "مراجِعة", "Проверяющий"), admin: true, email: "a.grigorieva@sila.ru" },
  { id: "p-tarasov", org: "sila", name: b("Ilya Tarasov", "Ilya Tarasov", "Илья Тарасов"), role: b("Rules editor", "محرر القواعد", "Редактор правил"), email: "i.tarasov@sila.ru" },
  { id: "p-romanova", org: "severny", name: b("Svetlana Romanova", "Svetlana Romanova", "Светлана Романова"), role: b("Trade finance", "تمويل التجارة", "Торговое финансирование"), admin: true, email: "s.romanova@sevkapbank.ru" },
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
};

const DEFS: Def[] = [
  // the demo shipment: just opened; the exporter has a request waiting
  { id: "SF-26-0412", goods: b("LED lamps and lighting fittings", "مصابيح LED وتركيبات إنارة", "Светодиодные лампы и осветительная арматура"), category: "regulated", mode: "sea", country: "CN", place: b("Ningbo-Zhoushan, China", "نينغبو-تشوشان، الصين", "Нинбо-Чжоушань, Китай"), post: "spb",
    etd: 3, eta: 19, created: -1, importer: "gorizont", exporter: "ningbo", agent: "gma", broker: "tpartner", currency: "USD", incoterm: "CFR Saint Petersburg", payment: "advance",
    lines: [
      line({ desc: b("LED panel lights 600×600 mm, 40 W", "ألواح إنارة LED مقاس 600×600 مم، 40 واط", "Светодиодные панели 600×600 мм, 40 Вт"), hs: "9405420039", qty: 2400, unit: "pcs", unitPrice: 9.8, netKg: 6240, grossKg: 6860, packages: 240, origin: "CN" }),
      line({ desc: b("LED bulbs E27, 12 W", "مصابيح LED قاعدة E27، 12 واط", "Светодиодные лампы E27, 12 Вт"), hs: "8539520001", qty: 18000, unit: "pcs", unitPrice: 0.92, netKg: 1980, grossKg: 2340, packages: 150, origin: "CN" }),
      line({ desc: b("Aluminium fittings and drivers", "تركيبات ومشغلات ألمنيوم", "Алюминиевая арматура и драйверы"), hs: "9405990008", qty: 3000, unit: "sets", unitPrice: 2.7, netKg: 1520, grossKg: 1700, packages: 60, origin: "CN" }),
    ],
    refs: { invoice: "NEL-INV-2609-118", bl: "PGLU6284410350", container: "PGLU 731204-4, PGLU 731219-4" }, submit: [], flaws: ["hs", "weight"], shared: true },
  // ready to declare: Mona prepared the declaration, the licensed broker still has to approve
  { id: "SF-26-0398", goods: b("Turmeric and dried chillies", "كركم وفلفل حار مجفف", "Куркума и сушеный перец чили"), category: "food", mode: "air", country: "IN", place: b("Mumbai (BOM), India", "مومباي، الهند", "Мумбаи (BOM), Индия"), post: "airport",
    etd: -2, eta: 0, created: -9, importer: "dalprodukt", exporter: "mumbai", forwarder: "severput", broker: "tpartner", currency: "USD", incoterm: "CPT Moscow", payment: "open",
    lines: [
      line({ desc: b("Turmeric powder, 25 kg bags", "كركم مطحون، أكياس 25 كغ", "Куркума молотая, мешки по 25 кг"), hs: "0910300000", qty: 320, unit: "bags", unitPrice: 61, netKg: 8000, grossKg: 8160, packages: 320, origin: "IN" }),
      line({ desc: b("Dried red chillies, whole", "فلفل أحمر مجفف، كامل", "Перец чили красный сушеный, целый"), hs: "0904211000", qty: 180, unit: "bags", unitPrice: 74, netKg: 3600, grossKg: 3690, packages: 180, origin: "IN" }),
    ],
    refs: { invoice: "MSE/EX/26/0457", awb: "229-41877301", do: "DO-AIR-26-30551" },
    submit: [{ type: "INV", at: -6 }, { type: "PL", at: -6 }, { type: "DOCONF", at: -5, by: "dalprodukt" }, { type: "AWB", at: -3, by: "severput" }, { type: "DO", at: 0, by: "tpartner" }],
    decl: { state: "draft", preparedBy: "p-kozlova", at: 0 }, shared: true },
  // waiting on a supplier who is not on Sila yet: request link sent, items overdue
  { id: "SF-26-0405", goods: b("Hot-rolled steel profiles", "مقاطع حديدية مدرفلة على الساخن", "Горячекатаные стальные профили"), category: "regulated", mode: "sea", country: "TR", place: b("Aliağa, Izmir, Türkiye", "علي آغا، إزمير، تركيا", "Алиага, Измир, Турция"), post: "novorossiysk",
    etd: -1, eta: 16, created: -6, importer: "yugstroy", exporter: "izmir", broker: "tpartner", currency: "USD", incoterm: "CFR Novorossiysk", payment: "cad",
    lines: [
      line({ desc: b("IPE 200 beams, S275JR", "جسور IPE 200 من فولاذ S275JR", "Балки IPE 200, S275JR"), hs: "7216321100", qty: 180, unit: "t", unitPrice: 612, netKg: 180000, grossKg: 180400, packages: 90, origin: "TR" }),
      line({ desc: b("UPN 160 channels", "مجاري UPN 160", "Швеллеры UPN 160"), hs: "7216311000", qty: 64, unit: "t", unitPrice: 598, netKg: 64000, grossKg: 64150, packages: 32, origin: "TR" }),
    ],
    refs: { invoice: "ISP-2026-0918", bl: "MEDUIZ612004" }, submit: [], shared: true },
  // problems: the road note disagrees with the packing list
  { id: "SF-26-0389", goods: b("Dates and date molasses", "تمور ودبس تمر", "Финики и финиковая патока"), category: "food", mode: "land", country: "SA", place: b("Riyadh, Saudi Arabia", "الرياض، السعودية", "Эр-Рияд, Саудовская Аравия"), post: "pogranichny",
    etd: -1, eta: 1, created: -5, importer: "dalprodukt", exporter: "najd", broker: "tpartner", currency: "SAR", incoterm: "DAP Moscow", payment: "open",
    lines: [
      line({ desc: b("Khalas dates, 5 kg cartons", "تمور خلاص، كراتين 5 كغ", "Финики «Халас», коробки по 5 кг"), hs: "0804100000", qty: 2600, unit: "ctn", unitPrice: 42, netKg: 13000, grossKg: 13780, packages: 2600, origin: "SA" }),
      line({ desc: b("Date molasses, 12 × 900 g", "دبس تمر، 12 × 900 غ", "Финиковая патока, 12 × 900 г"), hs: "2009891100", qty: 700, unit: "ctn", unitPrice: 96, netKg: 7560, grossKg: 8120, packages: 700, origin: "SA" }),
    ],
    refs: { invoice: "NFI-26-11402", cmr: "SA-CMR-0098231", plate: "KSA 7734 TRD", pre: "PC-26-004418" },
    submit: [{ type: "INV", at: -3 }, { type: "PL", at: -3 }, { type: "COO", at: -3 }, { type: "PHYTO", at: -2 }, { type: "DOCONF", at: -2, by: "dalprodukt" }, { type: "CMR", at: -1, flaws: ["cmr-weight"] }, { type: "PRE", at: -1, by: "tpartner" }], shared: true },
  // declared yesterday; customs reviewed it before arrival
  { id: "SF-26-0377", goods: b("Refrigerators and freezers", "ثلاجات ومجمّدات", "Холодильники и морозильники"), category: "regulated", mode: "sea", country: "TR", from: "AE", place: b("Jebel Ali, UAE", "جبل علي، الإمارات", "Джебель-Али, ОАЭ"), post: "spb",
    etd: -6, eta: -1, created: -14, importer: "gorizont", exporter: "jebel", agent: "gma", broker: "tpartner", currency: "USD", incoterm: "CFR Saint Petersburg", payment: "advance",
    lines: [
      line({ desc: b("Double-door refrigerators, 520 L", "ثلاجات بابين، 520 لتر", "Двухдверные холодильники, 520 л"), hs: "8418102001", qty: 140, unit: "pcs", unitPrice: 386, netKg: 11200, grossKg: 12320, packages: 140, origin: "TR" }),
      line({ desc: b("Chest freezers, 300 L", "مجمدات أفقية، 300 لتر", "Морозильные лари, 300 л"), hs: "8418302001", qty: 90, unit: "pcs", unitPrice: 214, netKg: 3780, grossKg: 4230, packages: 90, origin: "TR" }),
    ],
    refs: { invoice: "JAD-26-7731", bl: "PGLU2690550", do: "DO-SWK-26-18820", container: "PGLU 448120-4" },
    submit: [{ type: "INV", at: -9 }, { type: "PL", at: -9 }, { type: "BL", at: -6, ebl: { surrendered: -2 } }, { type: "COC", at: -11, by: "gorizont" }, { type: "DO", at: -1, by: "gma" }],
    shared: true, reviewed: -3, decl: { state: "approved", preparedBy: "p-popov", approvedBy: "p-orlov", at: -1 } },
  // released last week
  { id: "SF-26-0361", goods: b("Cotton woven fabrics", "أقمشة قطنية منسوجة", "Хлопчатобумажные ткани"), category: "general", mode: "sea", country: "CN", place: b("Ningbo-Zhoushan, China", "نينغبو-تشوشان، الصين", "Нинбо-Чжоушань, Китай"), post: "spb",
    etd: -30, eta: -10, created: -38, importer: "gorizont", exporter: "ningbo", broker: "tpartner", currency: "USD", incoterm: "CFR Saint Petersburg", payment: "advance",
    lines: [line({ desc: b("Cotton poplin, 150 cm, bleached", "قماش بوبلين قطني، 150 سم، مبيّض", "Поплин хлопковый, 150 см, отбеленный"), hs: "5208211000", qty: 42000, unit: "m", unitPrice: 1.36, netKg: 6300, grossKg: 6620, packages: 210, origin: "CN" })],
    refs: { invoice: "NEL-INV-2608-097", bl: "COSU6281902277", do: "DO-SWK-26-17204", container: "CSNU 690331-2" },
    submit: [{ type: "INV", at: -32 }, { type: "PL", at: -32 }, { type: "DOCONF", at: -33, by: "gorizont" }, { type: "BL", at: -30 }, { type: "DO", at: -9, by: "tpartner" }],
    shared: true, reviewed: -12, decl: { state: "approved", preparedBy: "p-kozlova", approvedBy: "p-orlov", at: -9 } },
  // air, the forwarder still owes the air waybill
  { id: "SF-26-0409", goods: b("Gearbox transmission parts", "أجزاء نقل حركة لعلب التروس", "Части коробок передач"), category: "general", mode: "air", country: "DE", place: b("Hamburg (HAM), Germany", "هامبورغ، ألمانيا", "Гамбург (HAM), Германия"), post: "airport",
    etd: 1, eta: 2, created: -4, importer: "yugstroy", exporter: "hansa", forwarder: "severput", broker: "tpartner", currency: "EUR", incoterm: "FCA Hamburg", payment: "open",
    lines: [line({ desc: b("Helical gear sets, hardened", "مجموعات تروس حلزونية مقساة", "Комплекты косозубых шестерен, закаленные"), hs: "8483402100", qty: 48, unit: "sets", unitPrice: 1240, netKg: 1150, grossKg: 1310, packages: 12, origin: "DE" })],
    refs: { invoice: "HA-26-55102", awb: "176-90814452" },
    submit: [{ type: "INV", at: -2, review: { field: "country of origin", read: "DE", confidence: 71 } }, { type: "PL", at: -2 }] },
  // other brokers' files that customs sees at the Baltic post
  { id: "SF-26-0415", goods: b("Passenger car tyres", "إطارات سيارات ركاب", "Шины для легковых автомобилей"), category: "regulated", mode: "sea", country: "TH", place: b("Laem Chabang, Thailand", "لايم تشابانغ، تايلاند", "Лаем Чабанг, Таиланд"), post: "spb",
    etd: -11, eta: 5, created: -16, importer: "kap", exporter: "siam", broker: "deklarant", currency: "USD", incoterm: "CFR Saint Petersburg", payment: "lc",
    lines: [line({ desc: b("Radial tyres 205/55 R16", "إطارات شعاعية 205/55 R16", "Радиальные шины 205/55 R16"), hs: "4011100003", qty: 3600, unit: "pcs", unitPrice: 31.5, netKg: 30240, grossKg: 30960, packages: 3600, origin: "TH" })],
    refs: { invoice: "STI-EX-26-3318", bl: "ONEYLCB77120", container: "ONEU 552014-6, ONEU 552030-0" },
    submit: [{ type: "LC", at: -15, by: "severny", number: "LC-26-QB-01188" }, { type: "INV", at: -12 }, { type: "PL", at: -12 }, { type: "COO", at: -11, review: { field: "legalisation stamp", read: "Thai Chamber of Commerce", confidence: 58 } }, { type: "BL", at: -10 }], shared: true,
    exported: { at: -11 } },
  { id: "SF-26-0353", goods: b("Porcelain floor tiles", "بلاط أرضيات بورسلين", "Керамогранитная напольная плитка"), category: "regulated", mode: "sea", country: "ES", place: b("Valencia, Spain", "فالنسيا، إسبانيا", "Валенсия, Испания"), post: "spb",
    etd: -48, eta: -26, created: -55, importer: "yugstroy", exporter: "levante", broker: "deklarant", currency: "EUR", incoterm: "CFR Saint Petersburg", payment: "open",
    lines: [line({ desc: b("Porcelain tiles 60×60, matt", "بلاط بورسلين 60×60، مطفي", "Керамогранит 60×60, матовый"), hs: "6907211000", qty: 9600, unit: "m²", unitPrice: 8.4, netKg: 207000, grossKg: 209500, packages: 400, origin: "ES" })],
    refs: { invoice: "CL-2026-0871", bl: "CMDUVLC30441", do: "DO-SWK-26-15519", container: "CMAU 300115-5" },
    submit: [{ type: "INV", at: -50 }, { type: "PL", at: -50 }, { type: "BL", at: -48 }, { type: "DO", at: -25, by: "deklarant" }],
    shared: true, reviewed: -28, decl: { state: "approved", preparedBy: "p-belov", approvedBy: "p-belov", at: -25 }, exported: { at: -48 } },
  { id: "SF-26-0416", goods: b("Porcelain floor tiles", "بلاط أرضيات بورسلين", "Керамогранитная напольная плитка"), category: "regulated", mode: "sea", country: "ES", place: b("Valencia, Spain", "فالنسيا، إسبانيا", "Валенсия, Испания"), post: "spb",
    etd: -17, eta: 3, created: -21, importer: "yugstroy", exporter: "levante", broker: "deklarant", currency: "EUR", incoterm: "CFR Saint Petersburg", payment: "open",
    lines: [line({ desc: b("Porcelain tiles 60×60, matt", "بلاط بورسلين 60×60، مطفي", "Керамогранит 60×60, матовый"), hs: "6907211000", qty: 7200, unit: "m²", unitPrice: 6.1, netKg: 155200, grossKg: 157100, packages: 300, origin: "ES" })],
    refs: { invoice: "CL-2026-0871", bl: "CMDUVLC31187", container: "CMAU 301877-5" },
    submit: [{ type: "INV", at: -18 }, { type: "PL", at: -18 }, { type: "BL", at: -16 }], shared: true,
    exported: { at: -2, unitPrice: 8.4, asked: { at: -3, by: "p-vasiliev", text: b("Please send the export declaration filed in Spain for these tiles, with its MRN.", "يرجى إرسال بيان التصدير المقدّم في إسبانيا لهذا البلاط، مع رقمه المرجعي MRN.", "Пожалуйста, направьте экспортную декларацию на эту плитку, поданную в Испании, с ее номером MRN.") } } },
  // duty-free EAEU origin claimed for desks a free-zone distributor sells: the certificate names the distributor as the
  // producer, and goods out of a free zone count as foreign anyway
  { id: "SF-26-0418", goods: b("Office desks", "مكاتب", "Офисные столы"), category: "general", mode: "sea", country: "AE", place: b("Jebel Ali, UAE", "جبل علي، الإمارات", "Джебель-Али, ОАЭ"), post: "spb",
    etd: -2, eta: 4, created: -8, importer: "gorizont", exporter: "jebel", agent: "gma", broker: "tpartner", currency: "USD", incoterm: "CFR Saint Petersburg", payment: "open",
    lines: [line({ desc: b("Office desks, 160 × 80 cm, melamine", "مكاتب 160 × 80 سم، ميلامين", "Офисные столы, 160 × 80 см, меламин"), hs: "9403301100", qty: 600, unit: "pcs", unitPrice: 118, netKg: 21000, grossKg: 23400, packages: 600, origin: "AE" })],
    refs: { invoice: "JAD-26-8102", bl: "PGLU2694411", container: "PGLU 450331-9, PGLU 450346-9" },
    submit: [{ type: "INV", at: -5 }, { type: "PL", at: -5 }, { type: "COO", at: -4 }, { type: "COC", at: -6, by: "gorizont" }, { type: "BL", at: -2 }], shared: true },
];

// who issues a Russian company's papers: the Federal Tax Service keeps the state register (its ОГРН, ФЗ № 129-ФЗ); the
// company's participants appoint its head, who signs without a power of attorney; FCS enters a customs representative in
// its register (ТК ЕАЭС ст. 402), with no term
const FNS = b("Federal Tax Service of Russia (USRLE)", "Federal Tax Service of Russia (USRLE)", "ФНС России (ЕГРЮЛ)");
const OWNERS = b("General meeting of the company's participants", "General meeting of the company's participants", "Общее собрание участников общества");
const FCS = b("Federal Customs Service of Russia", "Federal Customs Service of Russia", "ФТС России");
const PAPERS: { org: string; type: DocType; number: string; by: Bi; valid?: number }[] = [
  // the importers': their record in the state register, and the decision appointing the head who signs for them (for its
  // term)
  { org: "gorizont", type: "CR", number: "1187746512340", by: FNS },
  { org: "gorizont", type: "SIG", number: "Протокол № 4/2024", by: OWNERS, valid: 150 },
  { org: "dalprodukt", type: "CR", number: "1192536018745", by: FNS },
  { org: "dalprodukt", type: "SIG", number: "Протокол № 2/2023", by: OWNERS, valid: 96 },
  { org: "yugstroy", type: "CR", number: "1172315004412", by: FNS },
  { org: "yugstroy", type: "SIG", number: "Протокол № 6/2024", by: OWNERS, valid: 240 },
  { org: "kap", type: "CR", number: "1167847220981", by: FNS },
  { org: "kap", type: "SIG", number: "Протокол № 3/2024", by: OWNERS, valid: 120 },
  // the customs representatives': their registration, their entry in FCS's register, their signatory's appointment
  { org: "tpartner", type: "CR", number: "1147847268119", by: FNS },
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
const letter = b("Bank letter: account in the company's name", "خطاب بنكي: حساب باسم الشركة", "Письмо банка: счет на имя компании");
const KYB: Record<string, KybDef> = {
  ningbo: { since: -198, checks: {
    registry: ["ok", -200, b("National enterprise credit register, China", "السجل الوطني لائتمان المؤسسات، الصين", "Национальный реестр кредитной информации предприятий, Китай"), "USCC 91330206MA2H7K4Q1X"],
    signatory: ["ok", -200, b("Chen Wei, legal representative on the registry extract", "تشن وي، الممثل القانوني في مستخرج السجل", "Чэнь Вэй, законный представитель по выписке из реестра")],
    bank: ["ok", -199, b("Bank letter: Bank of Ningbo, account in the company's name", "خطاب بنكي: بنك نينغبو، حساب باسم الشركة", "Письмо банка: Bank of Ningbo, счет на имя компании")] } },
  mumbai: { since: -147, checks: {
    registry: ["ok", -150, b("Ministry of Corporate Affairs, India, with the exporter's DGFT code", "وزارة شؤون الشركات في الهند، مع رمز المصدّر لدى المديرية العامة للتجارة الخارجية", "Министерство корпоративных дел Индии, с кодом DGFT экспортера"), "IEC 0312004417"],
    signatory: ["ok", -150, b("Priya Sharma, by board resolution", "بريا شارما، بقرار من مجلس الإدارة", "Прия Шарма, по решению совета директоров")],
    bank: ["ok", -148, b("Test transfer confirmed: HDFC Bank, Navi Mumbai", "تأكيد تحويل اختباري: بنك HDFC، نافي مومباي", "Тестовый перевод подтвержден: HDFC Bank, Нави-Мумбаи")] },
    alerts: [{ id: "KA-MS-1", day: -20, hour: 6, kind: "sanctions", text: b("Possible match with a name on a sanctions list", "تطابق محتمل مع اسم في قائمة عقوبات", "Возможное совпадение с именем в санкционном списке"), cleared: { day: -20, note: "A different company: registration, address and directors don't match." } }] },
  izmir: { checks: {
    registry: ["ok", -5, b("MERSIS central registry, Türkiye", "نظام السجل المركزي MERSIS، تركيا", "Центральный реестр MERSIS, Турция"), "MERSIS 0481052733600015"],
    signatory: ["pending", -5, b("Signature circular uploaded; to be checked", "رُفع تعميم التوقيع؛ للتحقق", "Образец подписи загружен; ожидает проверки")],
    bank: ["missing", undefined, b("Not given yet", "لم يُقدَّم بعد", "Еще не указано")] } },
  najd: { since: -297, checks: {
    registry: ["ok", -300, b("Ministry of Commerce, Saudi Arabia: commercial registration", "وزارة التجارة السعودية: السجل التجاري", "Министерство торговли Саудовской Аравии: коммерческая регистрация"), "CR 1010458821"],
    signatory: ["ok", -300, b("Abdulrahman Al-Qahtani, authorised in the registration", "عبدالرحمن القحطاني، مفوض في السجل", "Абдулрахман аль-Кахтани, уполномочен по регистрации")],
    bank: ["ok", -298, letter] } },
  jebel: { since: -257, checks: {
    registry: ["ok", -260, b("Jebel Ali Free Zone Authority: trading licence", "سلطة المنطقة الحرة بجبل علي: رخصة تجارية", "Управление свободной зоны Джебель-Али: торговая лицензия"), "JAFZA 184402"],
    signatory: ["ok", -260, b("Rashid Khan, by power of attorney", "راشد خان، بوكالة", "Рашид Хан, по доверенности")],
    bank: ["ok", -258, letter] } },
  hansa: { since: -218, checks: {
    registry: ["ok", -220, b("Commercial register, Hamburg", "السجل التجاري، هامبورغ", "Торговый реестр, Гамбург"), "HRB 118204"],
    signatory: ["ok", -220, b("Jonas Weber, authorised signatory on the register", "يوناس فيبر، مفوض بالتوقيع في السجل", "Йонас Вебер, уполномоченный подписант по реестру")],
    bank: ["ok", -219, letter] } },
  siam: { since: -39, checks: {
    registry: ["ok", -12, b("Department of Business Development, Thailand", "إدارة تنمية الأعمال، تايلاند", "Департамент развития бизнеса, Таиланд"), "0215558003317"],
    signatory: ["ok", -40, b("Somchai Prasert, authorised director on the registry extract", "سومتشاي براسيرت، مدير مفوض في مستخرج السجل", "Сомчай Прасерт, уполномоченный директор по выписке из реестра")],
    bank: ["ok", -39, letter] } },
  levante: { since: -118, checks: {
    registry: ["ok", -120, b("Registro Mercantil, Castellón", "السجل التجاري، كاستيون", "Торговый реестр, Кастельон"), "B12448017"],
    signatory: ["ok", -120, b("Elena Ruiz, by power of attorney on the register", "إيلينا رويث، بوكالة مقيدة في السجل", "Елена Руис, по доверенности, внесенной в реестр")],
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
        ? { key: "pep", state: "clear", at: ddAt, source: b("Wikidata: people holding or who held a public position", "ويكي بيانات: من يشغلون أو شغلوا منصباً عاماً", "Wikidata: лица, занимающие или занимавшие публичные должности"), note: b(`None of the ${people} people who act for it holds or recently held a public position there`, `لا أحد من ${people} يعملون لديها يشغل أو شغل مؤخراً منصباً عاماً فيها`, `Никто из действующих от ее имени (${people}) не занимает и недавно не занимал там публичной должности`) }
        : { key: "pep", state: "none", at: ddAt, source: b("Wikidata: people holding or who held a public position", "ويكي بيانات: من يشغلون أو شغلوا منصباً عاماً", "Wikidata: лица, занимающие или занимавшие публичные должности"), note: b("No one acts for it on Sila yet", "لا يعمل أحد لديها في صلة بعد", "От ее имени в Sila пока никто не действует") },
      { key: "registry", state: "none", at: ddAt, source: b("Global LEI register (GLEIF)", "السجل العالمي لمعرّفات الكيانات القانونية (GLEIF)", "Глобальный реестр LEI (GLEIF)"), note: b("No record at the Global LEI register (most small companies have none)", "لا سجل لها في السجل العالمي (لا سجل لمعظم الشركات الصغيرة)", "Нет записи в глобальном реестре LEI (у большинства небольших компаний ее нет)") },
      { key: "ownership", state: "none", at: ddAt, source: b("GLEIF's relationship records, the parents screened against the sanctions lists", "سجلات العلاقات لدى GLEIF، مع فحص الشركات الأم في قوائم العقوبات", "Записи GLEIF о связях; материнские компании проверены по санкционным спискам"), note: b("No ownership record without an LEI", "لا سجل ملكية دون معرّف LEI", "Без LEI записи о собственности нет") },
      fresh
        ? { key: "domain", state: "found", at: ddAt, ageDays: 41, source: b("The company's e-mail address; the domain's RDAP record", "بريد الشركة؛ سجل RDAP للنطاق", "Адрес электронной почты компании; запись RDAP домена"), note: b(`${domain}, registered 41 days ago`, `${domain}، سُجّل قبل 41 يوماً`, `${domain}, зарегистрирован 41 день назад`) }
        : { key: "domain", state: "clear", at: ddAt, source: b("The company's e-mail address; the domain's RDAP record", "بريد الشركة؛ سجل RDAP للنطاق", "Адрес электронной почты компании; запись RDAP домена"), note: b(`${domain}: its registry publishes no registration date`, `${domain}: لا ينشر سجله تاريخ التسجيل`, `${domain}: реестр не публикует дату регистрации`) },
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
  st.orgs.mumbai.refused = [{ org: "rsn", at: at(-75, 12), ref: "RSN-OUT-26-2211", outcome: "reexport", goods: b("Dried red chillies", "فلفل أحمر مجفف", "Перец чили красный сушеный") }];
  st.measures = [
    { id: "PM-RSN-014", org: "rsn", ref: "RSN-PM-26-014", hs: "0904", product: b("Dried chillies and peppers", "الفلفل والفليفلة المجففة", "Сушеные перцы чили и перец"), country: "IN", action: "test", hazard: b("aflatoxins", "الأفلاتوكسينات", "афлатоксины"), since: at(-70, 10), by: "p-belova" },
    { id: "PM-RSN-009", org: "rsn", ref: "RSN-PM-26-009", hs: "0207", product: b("Poultry meat", "لحوم الدواجن", "Мясо птицы"), country: "PL", action: "ban", hazard: b("avian influenza", "إنفلونزا الطيور", "грипп птиц"), since: at(-120, 10), by: "p-belova" },
  ];
  for (const d of DEFS) st.shipments.push(buildShipment(st, d, at));
  for (const s of st.shipments) recheck(st, s); // duplicate-invoice check needs every file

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
  addEvent(f15, at(-16, 12), b("Asked Severny Kapital Bank for the letter of credit", "Asked Severny Kapital Bank for the letter of credit", "Запросил аккредитив у банка «Северный капитал»"), st.orgs.kap.short);
  addEvent(f15, at(-9, 10), b("Shared the commercial invoice, the packing list and the bill of lading with Severny Kapital Bank", "Shared the commercial invoice, the packing list and the bill of lading with Severny Kapital Bank", "Направил банку «Северный капитал» коммерческий инвойс, упаковочный лист и коносамент"), st.orgs.kap.short);
  // (the credit reaches the supplier, its beneficiary, once it counts: view.ts, never sent on by the importer)
  // the shipping agent on the demo file: the delivery order when the ship is in
  st.requests.push({ id: "REQ-0412-A", shipment: "SF-26-0412", from: "gorizont", to: "gma", keys: ["DO"], at: at(-1, 11), token: "t-0412-a", via: "sila", state: "open", sent: at(-1, 11) });
  // what Sila e-mailed the parties who work from their links
  const mail = (id: string, to: string, email: string, day: number, hour: number, subject: Bi, shipment: string, token: string) =>
    st.mails.push({ id, at: at(day, hour), to, email, subject, shipment, token });
  // the count is the request's own: what the supplier owes on the file
  const asked = (id: string) => st.requests.find((r) => r.id === id)!.keys.length;
  mail("ML-01", "ningbo", "chen.wei@everbright-light.cn", -1, 11, b(`Gorizont Trade is waiting for ${asked("REQ-0412")} documents · SF-26-0412`, `Gorizont Trade is waiting for ${asked("REQ-0412")} documents · SF-26-0412`, `«Горизонт Трейд» ждет документы (${asked("REQ-0412")}) · SF-26-0412`), "SF-26-0412", "t-0412");
  mail("ML-02", "gma", "do@nevsky-agency.ru", -1, 11, b("Gorizont Trade is waiting for the delivery order · SF-26-0412", "Gorizont Trade is waiting for the delivery order · SF-26-0412", "«Горизонт Трейд» ждет деливери-ордер · SF-26-0412"), "SF-26-0412", "t-0412-a");
  mail("ML-03", "izmir", "export@izmirsteel.com.tr", -6, 10, b(`Tamozhenny Partner is waiting for ${asked("REQ-0405")} documents · SF-26-0405`, `Tamozhenny Partner is waiting for ${asked("REQ-0405")} documents · SF-26-0405`, `«ВЭД Партнер» ждет документы (${asked("REQ-0405")}) · SF-26-0405`), "SF-26-0405", "izm-7f3k2");
  mail("ML-05", "severny", "s.romanova@sevkapbank.ru", -16, 12, b("Avtodetal Import asks you for the letter of credit · SF-26-0415", "Avtodetal Import asks you for the letter of credit · SF-26-0415", "«Автодеталь Импорт» просит вас открыть аккредитив · SF-26-0415"), "SF-26-0415", "t-0415-bank");
  mail("ML-04", "severput", "i.smirnov@sevput-logistics.ru", -2, 15, b("Tamozhenny Partner is waiting for the air waybill · SF-26-0409", "Tamozhenny Partner is waiting for the air waybill · SF-26-0409", "«ВЭД Партнер» ждет авиагрузовую накладную · SF-26-0409"), "SF-26-0409", "t-0409");
  st.mails.sort((x, y) => y.at.localeCompare(x.at));

  st.verifications = [
    { id: "KYB-0091", org: "izmir", at: at(-2, 16), state: "pending_review", ready: at(-2, 16), checked: at(-2, 16),
      evidence: [
        { label: b("Trade registry extract (Izmir Chamber of Commerce)", "مستخرج السجل التجاري (غرفة تجارة إزمير)", "Выписка из торгового реестра (Торговая палата Измира)"), ok: true, note: b("Name, address and registry number match", "الاسم والعنوان ورقم السجل متطابقة", "Наименование, адрес и регистрационный номер совпадают") },
        { label: b("Tax number", "الرقم الضريبي", "Налоговый номер"), ok: true, note: b("Active, Izmir Tax Office", "فعّال، مكتب ضرائب إزمير", "Действует, налоговая инспекция Измира") },
        { label: b("Authorised signatory", "المفوض بالتوقيع", "Уполномоченный подписант"), ok: null, note: b("Signature circular uploaded; check that Emre Yılmaz is listed", "تعميم التوقيعات مرفوع؛ تحقق من ورود اسم أمره يلماز", "Образец подписей загружен; проверьте, что в нем указан Эмре Йылмаз") },
        { label: b("Vouched for by a Russian party", "تزكية من طرف روسي", "Подтверждено российской стороной"), ok: true, note: b("Invited by Tamozhenny Partner for Yugstroy Materials", "Invited by Tamozhenny Partner for Yugstroy Materials", "Приглашен «Таможенным партнером» для «Югстрой Материалы»") },
      ] },
    { id: "KYB-0090", org: "yugbroker", at: at(-1, 10), state: "pending_review", ready: at(-1, 10), checked: at(-1, 10),
      evidence: [
        { label: b("Entry in FCS's register of customs representatives", "Entry in FCS's register of customs representatives", "Включение в реестр таможенных представителей ФТС России"), ok: true, note: b("Register no. 0451/00, in force", "Register no. 0451/00, in force", "Реестровый № 0451/00, действует") },
        { label: b("State registration (OGRN)", "State registration (OGRN)", "ОГРН (ЕГРЮЛ)"), ok: true, note: b("OGRN 1162315011873, active", "OGRN 1162315011873, active", "ОГРН 1162315011873, действующее юрлицо") },
        { label: b("Signatory's authority", "Signatory's authority", "Полномочия подписанта"), ok: false, note: b("The general director's term ended last month; the decision extending it is asked for", "The general director's term ended last month; the decision extending it is asked for", "Срок полномочий генерального директора истек в прошлом месяце; запрошено решение о его продлении") },
      ] },
    { id: "KYB-0087", org: "siam", at: at(-40), state: "verified", decidedAt: at(-39), decidedBy: "p-grigorieva",
      evidence: [{ label: b("Registry extract", "مستخرج السجل", "Выписка из реестра"), ok: true, note: b("Matches", "مطابق", "Совпадает") }] },
  ];

  st.notices = [
    { id: "N2", ws: "trade", org: "gorizont", at: at(-1, 11), title: b("Checklist ready", "القائمة جاهزة", "Перечень готов"), body: b("SF-26-0412 · the customs representative's appointment filled itself", "SF-26-0412 · اكتمل تفويض المخلّص تلقائياً", "SF-26-0412 · таможенный представитель назначен автоматически"), href: "/trade/shipment/?id=SF-26-0412", read: true },
    { id: "N3", ws: "trade", org: "dalprodukt", at: at(-2, 8), title: b("The general director's authority ends in 96 days", "The general director's authority ends in 96 days", "Полномочия генерального директора истекают через 96 дней"), body: b("Протокол № 2/2023 · upload the participants' decision extending it", "Протокол № 2/2023 · upload the participants' decision extending it", "Протокол № 2/2023 · загрузите решение участников о продлении"), href: "/trade/papers/", read: false },
    { id: "N4", ws: "broker", org: "tpartner", at: at(0, 8), title: b("Declaration waiting for your approval", "بيان بانتظار اعتمادكم", "Декларация ожидает вашего утверждения"), body: b("SF-26-0398 · prepared by Marina Kozlova", "SF-26-0398 · prepared by Marina Kozlova", "SF-26-0398 · подготовила Марина Козлова"), href: "/broker/declaration/?id=SF-26-0398", read: false },
    { id: "N5", ws: "broker", org: "tpartner", at: at(-1, 14), title: b("Weight mismatch on SF-26-0389", "عدم تطابق الوزن في SF-26-0389", "Расхождение веса в SF-26-0389"), body: b("The road consignment note disagrees with the packing list", "سند النقل البري لا يطابق قائمة التعبئة", "Вес в CMR не совпадает с упаковочным листом"), href: "/broker/file/?id=SF-26-0389", read: false },
    { id: "N6", ws: "broker", org: "tpartner", at: at(-1, 11), title: b("New file from Gorizont Trade", "New file from Gorizont Trade", "Новое досье от «Горизонт Трейд»"), body: b("SF-26-0412 · LED lamps · sea, Saint Petersburg", "SF-26-0412 · LED lamps · sea, Saint Petersburg", "SF-26-0412 · светодиодные лампы · море, Санкт-Петербург"), href: "/broker/file/?id=SF-26-0412", read: true },
    { id: "N8", ws: "customs", org: "fts", post: "spb", at: at(-2, 9), title: b("Duplicate invoice on a shared file", "فاتورة مكررة في ملف مشارك", "Повторный инвойс в направленном досье"), body: b("SF-26-0416 reuses invoice CL-2026-0871 from SF-26-0353", "SF-26-0416 يكرر الفاتورة CL-2026-0871 من SF-26-0353", "В SF-26-0416 повторно использован инвойс CL-2026-0871 из SF-26-0353"), href: "/customs/pack/?id=SF-26-0416#checks", read: false, desk: true },
    { id: "N12", ws: "agency", org: "rsn", at: at(-2, 9), title: b("New file for you: turmeric and dried chillies", "New file for you: turmeric and dried chillies", "Новое досье для вас: куркума и сушеный перец чили"), body: b("SF-26-0398 · food from India, arriving at the Big Port of Saint Petersburg", "SF-26-0398 · food from India", "SF-26-0398 · продукты из Индии, прибытие в Большой порт Санкт-Петербург"), href: "/agency/file/?id=SF-26-0398", read: false, desk: true },
    { id: "N9", ws: "admin", org: "sila", at: at(-2, 16), title: b("New verification to review", "توثيق جديد للمراجعة", "Новая проверка на рассмотрение"), body: b("Izmir Steel Profiles · invited through a request link", "إزمير للصلب · عبر رابط طلب", "Izmir Steel Profiles · приглашен по ссылке запроса"), href: "/admin/verifications/", read: false },
  ];

  // conversations between the brokerage and its clients, suppliers and forwarders, each about a file
  const msg = (id: string, from: string, by: string, to: string, day: number, hour: number, text: Bi, shipment?: string, type?: DocType, read = true) =>
    st.messages.push({ id, from, by, to, at: at(day, hour), text, shipment, type, read });
  msg("M-01", "tpartner", "p-kozlova", "gorizont", -1, 12, b("The LED lamps need a certificate of conformity to TR CU 004/2011 and 020/2011, entered in the register before we declare them. Can you ask Ningbo for the test reports now? Certification usually takes about a week.", "تحتاج مصابيح LED إلى شهادة مطابقة مسجّلة قبل التصريح عنها.", "Для светодиодных ламп нужен сертификат соответствия ТР ТС 004/2011 и 020/2011, внесенный в реестр до подачи декларации на товары. Можете запросить у Ningbo протоколы испытаний сейчас? Сертификация обычно занимает около недели."), "SF-26-0412", "COC");
  msg("M-02", "gorizont", "p-sokolova", "tpartner", -1, 13, b("Done. Chen Wei says they will send the test reports this week and submit the invoice and packing list by Thursday.", "تم. يقول تشن وي إنهم سيرسلون تقارير الفحص هذا الأسبوع ويقدّمون الفاتورة وقائمة التعبئة قبل الخميس.", "Готово. Чэнь Вэй говорит, что пришлют протоколы испытаний на этой неделе, а инвойс и упаковочный лист — до четверга."), "SF-26-0412");
  msg("M-03", "tpartner", "p-orlov", "gorizont", 0, 7, b("Filed yesterday as declaration 10216170/221126/5084731. Please confirm the payment of duties from your advance account in the FCS personal account today so that the goods can be released tomorrow.", "قُدّم أمس برقم 10216170/221126/5084731. يرجى تأكيد دفع الرسوم من حسابكم المسبق اليوم ليُفرج عن البضاعة غداً.", "Вчера подана ДТ № 10216170/221126/5084731. Пожалуйста, сегодня подтвердите в личном кабинете ФТС списание платежей с вашего авансового счета, чтобы завтра товары выпустили."), "SF-26-0377", undefined, false);
  msg("M-04", "tpartner", "p-kozlova", "dalprodukt", -1, 14, b("The road consignment note shows 1,240 kg more than the packing list. Is Najd correcting the note, or was more loaded?", "يُظهر سند النقل البري 1,240 كغ أكثر من قائمة التعبئة. هل ستصحح نجد السند أم حُمّلت كمية أكبر؟", "В CMR на 1 240 кг больше, чем в упаковочном листе. Najd исправит накладную или загрузили больше?"), "SF-26-0389", "CMR");
  msg("M-05", "dalprodukt", "p-slebedev", "tpartner", 0, 7, b("Najd says the weighbridge figure includes the pallets. They are reissuing the note today with the same weight as the packing list.", "تقول نجد إن وزن الميزان يشمل المنصات، وستعيد إصدار السند اليوم بالوزن نفسه في قائمة التعبئة.", "Najd говорит, что вес на весах включает поддоны. Сегодня они переоформят CMR с весом как в упаковочном листе."), "SF-26-0389", "CMR", false);
  msg("M-06", "tpartner", "p-orlov", "dalprodukt", -1, 17, b("We will prepare the spices declaration first thing tomorrow and file it before the flight lands.", "سنُعدّ بيان التوابل صباح الغد ونقدّمه قبل هبوط الرحلة.", "Завтра с утра подготовим ДТ на специи и подадим ее до прилета рейса."), "SF-26-0398");
  msg("M-07", "yugstroy", "p-akuznetsov", "tpartner", 0, 7, b("Izmir confirmed it received the request link. Emre will upload the documents tomorrow morning.", "أكدت إزمير استلام رابط الطلب، وسيرفع أمره المستندات صباح الغد.", "Izmir подтвердил получение ссылки на запрос. Эмре загрузит документы завтра утром."), "SF-26-0405", undefined, false);
  msg("M-08", "tpartner", "p-kozlova", "severput", -2, 15, b("Please submit the air waybill as soon as the booking is confirmed. The gearbox parts fly tomorrow.", "يرجى تقديم وثيقة الشحن الجوي فور تأكيد الحجز، فأجزاء علب التروس تُشحن غداً.", "Пожалуйста, загрузите авиагрузовую накладную, как только подтвердят бронирование. Части коробок передач летят завтра."), "SF-26-0409", "AWB");
  msg("M-09", "severput", "p-smirnov", "tpartner", -1, 9, b("Booking confirmed. The air waybill goes in as soon as the cargo is accepted at Hamburg.", "تأكد الحجز، وستُقدَّم وثيقة الشحن الجوي فور قبول البضاعة في هامبورغ.", "Бронирование подтверждено. Накладную загрузим, как только груз примут в Гамбурге."), "SF-26-0409", "AWB");

  st.audit = [
    { at: at(0, 8), who: b("Marina Kozlova (Tamozhenny Partner)", "Marina Kozlova (Tamozhenny Partner)", "Марина Козлова («ВЭД Партнер»)"), what: b("Prepared the declaration for SF-26-0398", "أعدّت البيان للملف SF-26-0398", "Подготовила ДТ по досье SF-26-0398"), ws: "broker" },
    { at: at(-1, 11), who: b("Elena Sokolova (Gorizont Trade)", "Elena Sokolova (Gorizont Trade)", "Елена Соколова («Горизонт Трейд»)"), what: b("Opened SF-26-0412 and shared it with customs", "فتحت الملف SF-26-0412 وشاركته مع الجمارك", "Открыла досье SF-26-0412 и направила его в таможню"), ws: "trade" },
    { at: at(-39), who: b("Anna Grigorieva (Sila)", "Anna Grigorieva (Sila)", "Анна Григорьева (Sila)"), what: b("Verified Siam Tyre Industry", "وثّقت سيام للإطارات", "Проверила Siam Tyre Industry"), ws: "admin" },
  ];
  // what the pre-arrival desk did on the seeded files, as each post's access log has it (Noura opened each pack, then
  // marked it reviewed), so the log and the officers' activity agree
  for (const x of st.shipments) if (x.customs.reviewed) {
    const who = b("Natalia Ivanova (Customs)", "Natalia Ivanova (Customs)", "Наталья Иванова (таможня)"), when = x.customs.reviewed.at;
    st.audit.push({ at: when, who, what: b(`Marked ${x.id} reviewed before arrival`, `علّمت ${x.id} مراجَعاً قبل الوصول`, `Досье ${x.id} отмечено проверенным до прибытия`), ws: "customs", post: x.post },
      { at: when, who, what: b(`Opened the pack for ${x.id}`, `فتحت ملف ${x.id}`, `Открыт пакет для ${x.id}`), ws: "customs", post: x.post });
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
  // aflatoxin measure) on arrival; its decision follows the declaration, which waits for the licensed broker; it asked
  // the broker one question on the dates and the juice, still to plan
  const side = (id: string, org: string, f: (s: Shipment) => void) => { const x = st.shipments.find((y) => y.id === id); if (x) { x.agencies = { ...x.agencies, [org]: x.agencies?.[org] ?? { views: [] } }; f(x); } };
  const after = (s: Shipment, days: number) => { const d = new Date(new Date(s.eta!).getTime() + days * 86_400_000); d.setUTCHours(6, 0, 0, 0); return d.toISOString(); };
  const yard = (x: Shipment) => b(`Inspection yard, ${POSTS[x.post].name.en}`, `ساحة المعاينة، ${POSTS[x.post].name.ar}`, `Площадка досмотра, ${ruOf(POSTS[x.post].name)}`);
  side("SF-26-0398", "rsn", (x) => {
    const a = x.agencies!.rsn;
    a.views.push({ by: "p-pkuznetsov", at: at(-2, 9) });
    a.plan = { path: "sample", by: "p-pkuznetsov", at: at(-2, 11) };
    a.booked = { on: after(x, 0), kind: "sample", place: yard(x), by: "p-pkuznetsov", at: at(-2, 11) };
    a.checked = { by: "p-pkuznetsov", at: at(-2, 11) };
    addEvent(x, at(-2, 11), b(`Rosselkhoznadzor plans: samples for the lab, expected ${fmtDate(a.booked.on, "en")}, ${yard(x).en}`, `Rosselkhoznadzor plans: samples for the lab, expected ${fmtDate(a.booked.on, "en")}, ${yard(x).en}`, `Россельхознадзор планирует: отбор проб в лабораторию, ожидается ${fmtDate(a.booked.on, "ru")}, ${ruOf(yard(x))}`), b("Rosselkhoznadzor", "Rosselkhoznadzor", "Россельхознадзор"));
    addEvent(x, at(-2, 11), b("Rosselkhoznadzor checked the documents before arrival", "Rosselkhoznadzor checked the documents before arrival", "Россельхознадзор проверил документы до прибытия"), b("Rosselkhoznadzor", "Rosselkhoznadzor", "Россельхознадзор"));
  });
  side("SF-26-0389", "rsn", (x) => {
    x.agencies!.rsn.views.push({ by: "p-pkuznetsov", at: at(-3, 9) });
    x.customs.questions.push({ id: "Q-0389-P1", by: "p-pkuznetsov", org: "rsn", at: at(-3, 9), type: "HEALTH", state: "answered",
      text: b("Are the juice and the dates from the producer the phytosanitary certificate names?", "Are the juice and the dates from the producer the phytosanitary certificate names?", "Сок и финики от того же производителя, что указан в фитосанитарном сертификате?"),
      answer: { text: b("Yes: one producer makes both; the certificate covers both lines.", "Yes: one producer makes both; the certificate covers both lines.", "Да: оба товара выпускает один производитель, сертификат охватывает обе позиции."), by: "p-orlov", at: at(-3, 12) } });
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
  // (its files paid in advance, by collection or on open account are well under way, opened before the proforma came
  // first: they run as such files do)
  s.checklist = buildChecklist(s, st.rules.filter((r) => d.payment === "lc" || (r.id !== "P-PROFORMA" && r.id !== "P-SETTLE")));
  s.asked = s.asked.filter((r) => s.checklist.some((i) => i.rule === r));
  if (!s.asked.length) delete s.asked;
  const imp = st.orgs[d.importer];
  addEvent(s, s.createdAt, b("Shipment file opened, with its list of documents", "فُتح ملف الشحنة مع قائمة مستنداته", "Досье поставки открыто вместе с перечнем документов"), imp.short);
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
    addEvent(s, s.createdAt, b(`Sent to ${customsAt(d.post).en}`, `أُرسل إلى ${customsAt(d.post).ar}`, `Направлено: ${ruOf(customsAt(d.post))}`), imp.short);
  }
  // (and the importer's foreign trade contract, given with the supplier's invoice: ТК ЕАЭС ст. 108)
  const invIn = d.submit.find((x) => x.type === "INV");
  const subs: Sub[] = invIn && !d.submit.some((x) => x.type === "CONTRACT") ? [...d.submit, { type: "CONTRACT", at: invIn.at, by: d.importer }] : d.submit;
  for (const sub of subs) {
    let it = s.checklist.find((i) => i.type === sub.type);
    // a document only the credit calls for (a certificate of origin the goods' origin doesn't need, Customs Instruction
    // 43/2024) is on the seller's list as the credit's, as applyCredit puts it there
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
      doc.ebl = { carrier: "pearl", form: "to_order", state: "active", holder: d.importer, platform: b("Sila", "صلة", "Sila"),
        steps: [{ at: at(sub.at, 7), kind: "issued", by: "pearl", to: org }, { at: doc.at, kind: "endorsed", by: org, to: d.importer }] };
      // issued in Sila by the line: its form, checked by the shipper, signed
      s.bl = { ...blDraft(st, s, "pearl"), state: "issued", kind: "ebl", doc: doc.id, number: doc.number, vessel: doc.vessel ?? "", voyage: doc.voyage ?? "" };
      s.line = "pearl";
      if (sub.ebl.surrendered !== undefined) {
        const t = at(sub.ebl.surrendered, 9);
        doc.ebl.steps.push({ at: t, kind: "surrendered", by: d.importer, to: "gma" });
        doc.ebl.state = "surrendered"; doc.ebl.holder = "gma";
        addEvent(s, t, b("eBL surrendered for delivery to Nevsky Shipping Agency", "eBL surrendered for delivery to Nevsky Shipping Agency", "Электронный коносамент сдан для выдачи груза ООО «Нева Шиппинг Эйдженси»"), imp.short);
      }
    }
    if (flaws.includes("cmr-weight")) doc = { ...doc, grossKg: (doc.grossKg ?? 0) + 1240 };
    if (sub.review) doc = { ...doc, lowConfidence: sub.review };
    st.docs[doc.id] = doc;
    it.doc = doc.id; it.state = sub.review ? "in_review" : "checked"; s.docs.push(doc.id);
    addEvent(s, doc.at, sub.ebl ? b(`Electronic bill of lading endorsed to ${imp.short.en}, which now holds title`, `ظُهّر سند الشحن الإلكتروني إلى ${imp.short.ar} وأصبحت الملكية لها`, `Электронный коносамент индоссирован компании ${ruOf(imp.short)}, которая теперь владеет правом собственности`) : b(`${DOC[sub.type].name.en} submitted and signed`, `قُدّمت ${DOC[sub.type].name.ar} ووُقّعت`, `${ruOf(DOC[sub.type].name)}: представлен и подписан`), st.orgs[org].short);
    if (sub.review) st.reviews.push({ id: `RV-${s.id.slice(-4)}-${sub.type}`, shipment: s.id, doc: doc.id, field: sub.review.field, read: sub.review.read, confidence: sub.review.confidence, at: doc.at, state: "open" });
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
        answer: { text: b("Export declaration submitted", "قُدّم بيان التصدير", "Экспортная декларация представлена"), by: signer(org), at: doc.at, doc: doc.id } });
      s.checklist.push({ key: `Q-${qid}`, type: "EXPORTDECL", label: b("Export declaration, asked by customs", "بيان التصدير، بطلب من الجمارك", "Экспортная декларация, запрошена таможней"), owner: org, due: "before_arrival",
        dueAt: at(e.asked.at + 2, 10), state: "checked", addedBy: "customs", reason: e.asked.text, question: qid, doc: doc.id });
      addEvent(s, at(e.asked.at, 10), b("Customs asked a question; added to the checklist", "طرحت الجمارك سؤالاً وأُضيف إلى القائمة", "Таможня задала вопрос; добавлено в перечень"), b("Customs", "الجمارك", "Таможня"));
    }
    addEvent(s, doc.at, b("Export declaration submitted and signed", "قُدّم بيان التصدير ووُقّع", "Экспортная декларация представлена и подписана"), st.orgs[org].short);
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
    addEvent(s, at(d.reviewed, 10), b("Reviewed by customs before arrival", "راجعته الجمارك قبل الوصول", "Проверено таможней до прибытия"), b("Customs", "الجمارك", "Таможня"));
  }
  if (d.id === "SF-26-0377") {
    s.customs.questions.push({ id: "Q-0377-1", by: "p-ivanova", at: at(-3, 10), type: "COC", state: "answered",
      text: b("Does the certificate of conformity cover both models (520 L and 300 L)?", "هل تشمل شهادة المطابقة الطرازين (520 لتر و300 لتر)؟", "Распространяется ли сертификат соответствия на обе модели (520 л и 300 л)?"),
      answer: { text: b("Yes: the certificate of conformity covers both models; see its annex.", "نعم، شهادة المطابقة تشمل الطرازين؛ انظر ملحقها.", "Да, сертификат соответствия распространяется на обе модели; см. приложение к нему."), by: "p-orlov", at: at(-3, 13) } });
  }
  if (d.decl) {
    const { at: dayAt, ...rest } = d.decl;
    s.declaration = { ...s.declaration, ...rest };
    // the broker confirmed the codes when preparing the declaration
    s.codes = { by: rest.preparedBy ?? signer(d.broker), at: at(dayAt ?? 0, 8) };
    const t = at(dayAt ?? 0, 9);
    if (rest.preparedBy) { s.declaration.preparedAt = t; addEvent(s, t, b("Declaration sheet prepared", "أُعدّ البيان", "Лист декларации подготовлен"), st.people[rest.preparedBy].name); }
    if (rest.approvedBy) { s.declaration.approvedAt = at(dayAt ?? 0, 10); addEvent(s, s.declaration.approvedAt, b("Declaration approved by the licensed broker", "اعتمد المخلّص المرخّص البيان", "Декларация одобрена таможенным представителем"), st.people[rest.approvedBy].name); }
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
