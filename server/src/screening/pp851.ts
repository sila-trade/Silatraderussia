// Russia's special economic measures against legal entities (Указ Президента РФ от 03.05.2022 № 252 "О применении
// ответных специальных экономических мер в связи с недружественными действиями некоторых иностранных государств и
// международных организаций"): the two lists the Government approved by постановление от 11.05.2022 № 851, as amended
// to 6 October 2025, each name as the acts print it, read from their official publication (publication.pravo.gov.ru,
// the scans checked by eye, 7 December 2026). Russian persons may not deal with these companies, or with the
// organisations they control (п. 2), nor make payments to or for them (п. 3). The acts publish no file to fetch: the list
// is kept here, and the regulation watcher reads every new act of the Government amending the resolution or its lists
// (regulation/sources.ts "gov-851", "gov-851-lists"), so an act amending them is a line for the reviewer the day it is
// published, to add here.

/** The acts that put each company on a list, by number. */
export const PP851_ACTS = {
  851: { day: "2022-05-11", eo: "0001202205110017" },
  1742: { day: "2022-09-30", eo: "0001202210030035" },
  1997: { day: "2022-11-05", eo: "0001202211080037" },
  969: { day: "2025-06-27", eo: "0001202506300018" },
  1545: { day: "2025-10-06", eo: "0001202510100020" },
} as const;
type Act = keyof typeof PP851_ACTS;
/** An entry: its number on the list, its name in Latin and in Russian as the act prints them, its country, the act. */
type Row = [n: number, latin: string, ru: string, country: string, act: Act];

/** Перечень юридических лиц, в отношении которых применяются специальные экономические меры (п. 1). */
const MEASURES: Row[] = [
  [1, "Gazprom Germania GmbH", "Газпром Германия ГмбХ", "DE", 851],
  [2, "Gazprom NGV Europe GmbH", "Газпром Эн Джи Ви Юроп ГмбХ", "DE", 851],
  [3, "Astora GmbH", "Астора ГмбХ", "DE", 851],
  [4, "ZGG - Zarubezhgazneftehim Trading GmbH", "ЗГГ - Зарубежгазнефтехим Трейдинг ГмбХ", "AT", 851],
  [5, "GAZPROM Schweiz AG", "Газпром Швайц АГ", "CH", 851],
  [6, "WIEE Hungary Kft.", "ВИЕЕ Хунгари Кфт.", "HU", 851],
  [7, "WIEE Bulgaria EOOD", "ВИЕЕ Булгариа ЕООД", "BG", 851],
  [8, "IMUK AG", "ИМУК АГ", "CH", 851],
  [9, "WIBG GmbH", "ВИБГ ГмбХ", "DE", 851],
  [10, "WIEH GmbH", "ВИЕХ ГмбХ", "DE", 851],
  [11, "WINGAS GmbH", "ВИНГАЗ ГмбХ", "DE", 851],
  [12, "WINGAS UK Ltd.", "Вингаз ЮКэй Лтд.", "GB", 851],
  [13, "WINGAS Sales GmbH", "ВИНГАЗ Сэйлз ГмбХ", "DE", 851],
  [14, "WINGAS Holding GmbH", "ВИНГАЗ Холдинг ГмбХ", "DE", 851],
  // (printed "Greifs wald": the town is Greifswald, kept both ways)
  [15, "Industriekraftwerk Greifs wald GmbH|Industriekraftwerk Greifswald GmbH", "Индустрикрафтверк Грайфсвальд ГмбХ", "DE", 851],
  [16, "VEMEX ENERGO s.r.o.", "ВЕМЕКС ЭНЕРГО с.р.о.", "SK", 851],
  [17, "WINGAS Benelux s.r.l.", "ВИНГАЗ Бенилюкс с.р.л.", "BE", 851],
  // (the act gives no country)
  [18, "Gazprom Marketing & Trading Ltd.", "Газпром Маркетинг энд Трейдинг Лтд.", "", 851],
  [19, "Gazprom Global LNG Ltd.", "Газпром Глобал Эл Эн Джи Лтд.", "GB", 851],
  [20, "Gazprom Marketing & Trading France SAS", "Газпром Маркетинг энд Трейдинг Франц САС", "FR", 851],
  [21, "Gazprom Marketing & Trading USA Inc.", "Газпром Маркетинг энд Трейдинг ЮЭсЭй Инк.", "US", 851],
  [22, "Gazprom Marketing & Trading Switzerland AG", "Газпром Маркетинг энд Трейдинг Свитзерланд АГ", "CH", 851],
  [23, "Gazprom Marketing & Trading Singapore PTE. Ltd.", "Газпром Маркетинг энд Трейдинг Сингапур ПТЕ. Лтд.", "SG", 851],
  [24, "Gazprom Marketing & Trading Retail Ltd.", "Газпром Маркетинг энд Трейдинг Ритэйл Лтд.", "GB", 851],
  [25, "Gazprom Mex (UK) 1 Ltd.", "Газпром Мекс (ЮКей) 1 Лтд.", "GB", 851],
  [26, "Gazprom Mex (UK) 2 Ltd.", "Газпром Мекс (ЮКей) 2 Лтд.", "GB", 851],
  [27, "PremiumGas S.p.A.", "ПремиумГаз С.п.А.", "IT", 851],
  [28, "VEMEX s.r.o.", "ВЕМЕКС с.р.о.", "CZ", 851],
  [29, "VEMEX ENERGIE a.s.", "ВЕМЕКС ЭНЕРГИ а.с.", "CZ", 851],
  [30, "WIEE ROMANIA SRL", "ВИЕЕ РОМАНИЯ СРЛ", "RO", 851],
  [31, "EUROPOL GAZ S.A.", "АО \"ЕВРОПОЛ ГАЗ\"", "PL", 851],
  [32, "ERDGASSPEICHER PEISSEN GMBH", "ЭРДГАЗШПАЙХЕР ПАЙССЕН ГМБХ", "DE", 1742],
  [33, "Daimler Truck AG", "Даймлер Трак АГ", "DE", 969],
];

/**
 * Перечень юридических лиц, осуществляющих деятельность в области военно-технического сотрудничества, в отношении
 * которых применяются специальные экономические меры (added by постановление от 05.11.2022 № 1997).
 */
const DEFENCE: Row[] = [
  [1, "Arsenal JSCo", "Арсенал Джей Эс Ко", "BG", 1997],
  [2, "VMZ EAD", "ВМЗ ЕАД", "BG", 1997],
  [3, "Beta Corp AD", "Бета Корп Эй Ди", "BG", 1997],
  [4, "Arcus Co", "Аркус Ко", "BG", 1997],
  [5, "Dunarit AD", "Дунарит Эй Ди", "BG", 1997],
  [6, "Terem EAD", "Терем ЕАД", "BG", 1997],
  [7, "Bumar-Labedy", "Бумар-Лабеды", "PL", 1997],
  [8, "ZTS OTS spol s.r.o.", "ЗТС ОТС спол с.р.о.", "SK", 1997],
  [9, "ZTS Special a.s.", "ЗТС Спешл а.с.", "SK", 1997],
  [10, "VOP-026 Sternberk", "ВОП-026 Штернберк", "CZ", 1997],
  [11, "Balkanrous Trading", "Балканроус Трейдинг", "BG", 1997],
  [12, "Balkan Hunter", "Балкан Хантер", "BG", 1997],
  [13, "EL kart", "ЕЛ карт", "BG", 1997],
  [14, "EIM Trade", "ЕИМ Трейд", "BG", 1997],
  [15, "UMT", "УМТ", "BG", 1997],
  [16, "Sage Consultants", "Сейдж Консалтантс", "BG", 1997],
  [17, "Hartford international Group LTD", "Хартфорд интернешинел Груп ЛТД", "BG", 1997],
  [18, "Metalika-AB EOOD", "Металика-АБ ЕООД", "BG", 1997],
  [19, "Emco", "Емко", "BG", 1997],
  [20, "Strilets", "Стрилетс", "GB", 1997],
  [21, "Espace Soft Trading Co.Ltd.", "Эспейс Софт Трейдинг Ко.Лтд", "GB", 1997],
  [22, "Hazel UK Limited", "Хазел ЮКей Лимитед", "GB", 1997],
  [23, "Atlas Elektronik", "Атлас Электроник", "DE", 1997],
  [24, "E.sigma Systems", "Е.сигма Системз", "DE", 1997],
  [25, "Glenair", "Гленаир", "DE", 1997],
  [26, "In-innovative navigation", "Ин-инновативе навигатион", "DE", 1997],
  [27, "Fritz Werner Industrie-Ausrustungen", "Фритц Вернер Индустри-Аусрустунген", "DE", 1997],
  [28, "iMARNavigation", "иМАРНавигатион", "DE", 1997],
  [29, "Intecs", "Интекс", "DE", 1997],
  [30, "J.P. Sfuer&Sohn", "Джей. Пи. Шуер энд Сон", "DE", 1997],
  [31, "Jenoptik", "Дженоптик", "DE", 1997],
  [32, "Europlast-Nycast", "Еуропласт-Никаст", "DE", 1997],
  [33, "Motorola Solution Germany", "Моторола Солютион Германи", "DE", 1997],
  [34, "NDGS NoviyDizel Gearbox Servic", "НДГС Новы Дизель Геарбокс Сервис", "DE", 1997],
  [35, "SIGNALIS", "СИГНАЛИС", "DE", 1997],
  [36, "Rohde&Schwarz", "Рохде энд Шварц", "DE", 1997],
  [37, "SIM Secure Information Management", "СИМ Секюре Информатион Менеджемент", "DE", 1997],
  [38, "SNE Schirin Nobiev Exporthandel", "СНЕ Ширин Нобиев Экспортхендел", "DE", 1997],
  [39, "SPEKON Sachsische Spezialkonfektion", "СПЕКОН Захзише Специалконфектион", "DE", 1997],
  [40, "ForceWare", "ФорсеВаре", "DE", 1997],
  [41, "PKI Electronic Intelligence", "Пи Ки Ай Электроник Интеллигенс", "DE", 1997],
  [42, "Schaefflergruppe", "Шаеффлергруппе", "DE", 1997],
  [43, "SET Stange Energietechnik", "СЕТ Стэндж Енергиетекник", "DE", 1997],
  [44, "Newcon International LTD", "Ньюкон Интернешинел ЛТД", "CA", 1997],
  [45, "Alpha Optics System Inc", "Алфа Оптик Систем Инк", "CA", 1997],
  [46, "AVIABALTIKA aviation, LTD", "АВИАБАЛТИКА авиэйшен, ЛТД", "LT", 1997],
  [47, "Helisota", "Хелисота", "LT", 1997],
  [48, "JSC Defensus", "Джей Эс Си Дефенсус", "LT", 1997],
  [49, "ASU Baltija JCS", "АСУ Балтиа Джей Си Эс", "LT", 1997],
  [50, "Defensa UAB", "Дефенса УАБ", "LT", 1997],
  [51, "Fin Sp. z o.o.", "Фин Сп. з о.о.", "PL", 1997],
  [52, "ANKOL Sp. z o.o.", "АНКОЛ Сп. з о.о.", "PL", 1997],
  [53, "Cenzin PGZ", "Цензин ПГЗ", "PL", 1997],
  [54, "SELW-2 Sp. z o.o.", "СЕЛВ-2 Сп. з о.о.", "PL", 1997],
  [55, "Level 11 Sp. z o.o.", "Левел 11 Сп. з о.о.", "PL", 1997],
  [56, "Mesko s. a.", "Меско с. а.", "PL", 1997],
  [57, "Wtorplast Group", "Вторпласт Груп", "PL", 1997],
  [58, "Wobi-Stal z o.o.", "Воби-Стал з о.о.", "PL", 1997],
  [59, "BRJ", "Би эР Джей", "PL", 1997],
  [60, "Militus - PL", "Милитус - ПЛ", "PL", 1997],
  [61, "Nattan Co", "Наттан Ко", "PL", 1997],
  [62, "Versor s.r.o.", "Версор с.р.о.", "SK", 1997],
  [63, "Robus s.r.o.", "Робус с.р.о.", "SK", 1997],
  [64, "Chemica spol", "Хемика спол", "SK", 1997],
  [65, "SMS spol", "СМС спол", "SK", 1997],
  [66, "Desert Tech LLC", "Десерт Тек ЛЛС", "US", 1997],
  [67, "TCI international", "Ти Си Ай интернешинел", "US", 1997],
  [68, "Armada Group", "Армада Груп", "ME", 1997],
  [69, "Montenegro Defence Industry", "Монтенегро Дефенсе Индустри", "ME", 1997],
  [70, "Tara Aerospace and Defense Products", "Тара Аэроспейсе энд Дефенсе Продуктс", "ME", 1997],
  [71, "Mil International spol", "Мил Интернешинел спол", "CZ", 1997],
  [72, "Excalibur Army spol s.r.o.", "Экскалибур Арми спол с.р.о.", "CZ", 1997],
  [73, "Explosia a.s.", "Эксплосиа а.с.", "CZ", 1997],
  [74, "Baltic Armament OU", "Балтик Армамент ОУ", "EE", 1997],
  [75, "RENAULT SAS", "РЕНО САС", "FR", 1545],
];

/** Both lists, as the screening reads them: the newest act's day as the list's, and each entry with the act that listed it. */
export const PP851 = {
  published: Object.values(PP851_ACTS).map((a) => a.day).sort().pop()!,
  lists: [
    { key: "measures", program: "специальные экономические меры", rows: MEASURES },
    { key: "defence", program: "специальные экономические меры: военно-техническое сотрудничество", rows: DEFENCE },
  ],
};
/** "постановление Правительства РФ от 27.06.2025 № 969", the act that listed an entry. */
export const actName = (n: Act) => `постановление Правительства РФ от ${PP851_ACTS[n].day.split("-").reverse().join(".")} № ${n}`;
