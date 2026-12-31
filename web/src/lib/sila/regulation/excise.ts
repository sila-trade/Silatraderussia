// The excise rates on goods imported into Russia, as the Tax Code sets them (НК РФ ст. 193 п. 1), by its подпункты, for
// 2026 (the code's wording in force: web/public/law/ru-nk-2.json, provision 193) and for 2027, 2028 and 2029 (as Federal Law
// No. 363-ФЗ of 30.11.2026 sets them from 1 January 2027: web/public/law/ru-fz-363-2026.json, article 1 п. 25); and the
// ТН ВЭД ЕАЭС codes each falls under. Where a code leaves several subparagraphs, the invoice line says which (Line.excise);
// a drink's strength (Line.abv) and an engine's power (Line.hp) pick the rest. Only the excisable goods a code names and
// a rate in roubles a quantity works out are here: cigarettes (по максимальной розничной цене), the devices, fuels and
// oils are said, not estimated (payments.ts exciseOn).
import type { Bi } from "../../i18n";

/** What a rate is per: a litre of the goods, a litre of anhydrous alcohol in them, a kilogram, a piece, 1,000 pieces, a
 * millilitre, a horsepower (0,75 кВт) of the engine. */
export type ExcisePer = "l" | "l100" | "kg" | "pc" | "1000pc" | "ml" | "hp";
/** A subparagraph of ст. 193 п. 1: what it covers and its rate in roubles for 2026, 2027, 2028 and 2029. */
export type ExciseKind = { sub: string; name: Bi; per: ExcisePer; rates: readonly [number, number, number, number] };

const k = (sub: string, en: string, ru: string, per: ExcisePer, rates: readonly [number, number, number, number]): ExciseKind => ({ sub, name: { en, ru }, per, rates });
/** The subparagraphs, by the key the invoice line and the code table name them by. */
export const EXCISE_KINDS = {
  spirit: k("5.1", "Ethyl alcohol", "Этиловый спирт", "l100", [824, 878, 913, 950]),
  must: k("10", "Grape or fruit must, wine materials", "Виноградное и плодовое сусло, виноматериалы", "l", [49, 52, 54, 56]),
  // (over 9 % but not over 18 %: "отношение 176 рублей к объемной доле этилового спирта" (2027) per litre of anhydrous
  // alcohol, which is 176 roubles a litre of the drink)
  strong18: k("11", "Alcoholic drinks over 9 % and up to 18 %", "Алкогольная продукция свыше 9 до 18 % включительно", "l", [165, 176, 183, 190]),
  strong: k("11", "Alcoholic drinks over 18 %", "Алкогольная продукция свыше 18 %", "l100", [824, 878, 913, 950]),
  light: k("12", "Alcoholic drinks up to 9 %", "Алкогольная продукция до 9 % включительно", "l", [165, 176, 183, 190]),
  wine: k("13", "Wine (not fortified), fruit wine", "Вина (кроме крепленых), фруктовые вина", "l", [148, 158, 164, 171]),
  wineDrink: k("14", "Wine drinks without added alcohol", "Винные напитки без добавления спирта", "l", [165, 176, 183, 190]),
  fortified: k("14.1", "Fortified (liqueur) wine", "Крепленое (ликерное) вино", "l", [165, 176, 183, 190]),
  cider: k("15", "Cider, poiret, mead", "Сидр, пуаре, медовуха", "l", [33, 35, 36, 37]),
  sparkling: k("16", "Sparkling wine", "Игристые вина", "l", [160, 170, 177, 184]),
  beerFree: k("17", "Beer up to 0.5 %", "Пиво до 0,5 % включительно", "l", [0, 0, 0, 0]),
  beer: k("18", "Beer over 0.5 % and up to 8.6 %", "Пиво свыше 0,5 до 8,6 % включительно", "l", [33, 35, 36, 37]),
  beerStrong: k("19", "Beer over 8.6 %", "Пиво свыше 8,6 %", "l", [62, 66, 69, 72]),
  tobacco: k("20", "Pipe, smoking, chewing, snuff or hookah tobacco", "Табак трубочный, курительный, жевательный, нюхательный, кальянный", "kg", [5183, 5520, 5741, 5971]),
  cigars: k("21", "Cigars", "Сигары", "pc", [351, 374, 389, 405]),
  cigarillos: k("22", "Cigarillos, bidis, kreteks", "Сигариллы, биди, кретек", "1000pc", [4992, 5316, 5529, 5750]),
  heated: k("24", "Heated tobacco", "Табак для нагревания", "kg", [10915, 11624, 12089, 12573]),
  liquid: k("26", "Liquids for electronic nicotine delivery systems", "Жидкости для электронных систем доставки никотина", "ml", [49, 52, 54, 56]),
  car90: k("27", "Passenger cars up to 90 hp", "Легковые автомобили до 90 л. с.", "hp", [0, 0, 0, 0]),
  car150: k("28", "Passenger cars over 90 and up to 150 hp", "Легковые автомобили свыше 90 до 150 л. с.", "hp", [64, 68, 71, 74]),
  car200: k("29", "Passenger cars over 150 and up to 200 hp", "Легковые автомобили свыше 150 до 200 л. с.", "hp", [613, 653, 679, 706]),
  car300: k("30", "Passenger cars over 200 and up to 300 hp", "Легковые автомобили свыше 200 до 300 л. с.", "hp", [1004, 1069, 1112, 1156]),
  car400: k("31", "Passenger cars over 300 and up to 400 hp", "Легковые автомобили свыше 300 до 400 л. с.", "hp", [1711, 1822, 1895, 1971]),
  car500: k("32", "Passenger cars over 400 and up to 500 hp", "Легковые автомобили свыше 400 до 500 л. с.", "hp", [1771, 1886, 1961, 2039]),
  carTop: k("33", "Passenger cars over 500 hp", "Легковые автомобили свыше 500 л. с.", "hp", [1829, 1948, 2026, 2107]),
  motorcycle: k("34", "Motorcycles over 150 hp", "Мотоциклы свыше 150 л. с.", "hp", [613, 653, 679, 706]),
} as const satisfies Record<string, ExciseKind>;
export type ExciseKey = keyof typeof EXCISE_KINDS;
/** How many years the table rates, from 2026. */
export const EXCISE_YEARS = 4;
/** The kinds a sender picks among where the code leaves several: "alcohol" is any other alcoholic drink, by strength. */
export type ExciseChoice = "wine" | "fortified" | "wineDrink" | "cider" | "cigars" | "cigarillos" | "alcohol";
export const EXCISE_CHOICES: Record<ExciseChoice, Bi> = {
  wine: EXCISE_KINDS.wine.name, fortified: EXCISE_KINDS.fortified.name, wineDrink: EXCISE_KINDS.wineDrink.name, cider: EXCISE_KINDS.cider.name,
  cigars: EXCISE_KINDS.cigars.name, cigarillos: EXCISE_KINDS.cigarillos.name,
  alcohol: { en: "Another alcoholic drink (by its strength)", ru: "Другая алкогольная продукция (по крепости)" },
};

/**
 * What a code's goods are for excise: a kind, a kind its strength or power picks ("byAbv", "byHp"), or a question where
 * the code covers goods of several subparagraphs (the sender picks one of `ask`). Most specific code first.
 */
export type ExciseRule = { kind: ExciseKey } | { by: "abvBeer" | "abvAlcohol" | "abvSpirit" | "hpCar" | "hpMotorcycle" } | { ask: readonly ExciseChoice[] };
export const EXCISE_CODES: readonly (readonly [prefix: string, rule: ExciseRule])[] = [
  ["2203", { by: "abvBeer" }],
  ["220410", { kind: "sparkling" }],
  ["220421", { ask: ["wine", "fortified"] }], ["220422", { ask: ["wine", "fortified"] }], ["220429", { ask: ["wine", "fortified"] }],
  ["220430", { kind: "must" }],
  ["2205", { ask: ["wineDrink", "alcohol"] }],
  ["2206", { ask: ["cider", "wine", "wineDrink", "alcohol"] }],
  ["2207", { by: "abvSpirit" }],
  ["2208", { by: "abvAlcohol" }],
  ["240210", { ask: ["cigars", "cigarillos"] }],
  ["2403", { kind: "tobacco" }],
  ["240411", { kind: "heated" }],
  ["240412", { kind: "liquid" }],
  ["8703", { by: "hpCar" }],
  ["8711", { by: "hpMotorcycle" }],
];
/** The rule for a code: its most specific prefix's. */
export const exciseRule = (hs?: string) => { const c = (hs ?? "").replace(/\D/g, ""); return c ? EXCISE_CODES.filter(([p]) => c.startsWith(p)).sort((a, b) => b[0].length - a[0].length)[0]?.[1] : undefined; };
