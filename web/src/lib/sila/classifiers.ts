import { COUNTRIES } from "./countries";

/**
 * The classifier of currencies (Решение КТС № 378, прил. 23), as Sila's law library holds it
 * (web/public/law/cu-378-2010.json, provision A23): each currency's letter code and its digit code, which the declaration
 * states beside it (графа 22). The library holds the classifier as first published: a currency added since, one Sila
 * already settles in, is in the list below by its letter code until the current edition is in (DR-05: needs source).
 */
export const OKV: Record<string, string> = {
  AED: "784", AFN: "971", ALL: "008", AMD: "051", ANG: "532", AOA: "973", ARS: "032", ATS: "040", AUD: "036",
  AWG: "533", AZN: "944", BAM: "977", BBD: "052", BDT: "050", BEF: "056", BGN: "975", BHD: "048", BIF: "108",
  BMD: "060", BND: "096", BOB: "068", BRL: "986", BSD: "044", BTN: "064", BWP: "072", BYR: "974", BZD: "084",
  CAD: "124", CDF: "976", CHF: "756", CLP: "152", CNY: "156", COP: "170", COU: "970", CRC: "188", CUC: "931",
  CUP: "192", CVE: "132", CZK: "203", DEM: "276", DJF: "262", DKK: "208", DOP: "214", DZD: "012", EEK: "233",
  EGP: "818", ERN: "232", ESP: "724", ETB: "230", EUR: "978", FIM: "246", FJD: "242", FKP: "238", FRF: "250",
  GBP: "826", GEL: "981", GHS: "936", GIP: "292", GMD: "270", GNF: "324", GRD: "300", GTQ: "320", GYD: "328",
  HKD: "344", HNL: "340", HRK: "191", HTG: "332", HUF: "348", IDR: "360", IEP: "372", ILS: "376", INR: "356",
  IQD: "368", IRR: "364", ISK: "352", ITL: "380", JMD: "388", JOD: "400", JPY: "392", KES: "404", KGS: "417",
  KHR: "116", KMF: "174", KPW: "408", KRW: "410", KWD: "414", KYD: "136", KZT: "398", LAK: "418", LBP: "422",
  LKR: "144", LRD: "430", LSL: "426", LTL: "440", LUF: "442", LVL: "428", LYD: "434", MAD: "504", MDL: "498",
  MGA: "969", MKD: "807", MMK: "104", MNT: "496", MOP: "446", MRO: "478", MUR: "480", MVR: "462", MWK: "454",
  MXN: "484", MYR: "458", MZN: "943", NAD: "516", NGN: "566", NIO: "558", NLG: "528", NOK: "578", NPR: "524",
  NZD: "554", OMR: "512", PAB: "590", PEN: "604", PGK: "598", PHP: "608", PKR: "586", PLN: "985", PTE: "620",
  PYG: "600", QAR: "634", RON: "946", RSD: "941", RUB: "643", RWF: "646", SAR: "682", SBD: "090", SCR: "690",
  SDG: "938", SEK: "752", SGD: "702", SHP: "654", SIT: "705", SLL: "694", SOS: "706", SRD: "968", STD: "678",
  SVC: "222", SYP: "760", SZL: "748", THB: "764", TJS: "972", TMT: "934", TND: "788", TOP: "776", TRY: "949",
  TTD: "780", TWD: "901", TZS: "834", UAH: "980", UGX: "800", USD: "840", UYI: "940", UYU: "858", UZS: "860",
  VEF: "937", VND: "704", VUV: "548", WST: "882", XAF: "950", XCD: "951", XDR: "960", XOF: "952", XPF: "953",
  YER: "886", ZAR: "710", ZMK: "894", ZWL: "932",
};
// shortcut: currencies Sila already settles in (tariff.ts) that the library's edition predates, by their letter code
// alone; upgrade once the classifier's current edition is in the library
const SINCE = ["BYN"];
/** A currency as the declaration states it, by its letter code and its digit code: "USD (840)" (графа 22; RF-08). */
export const currencyCoded = (c: string) => (OKV[c] ? `${c} (${OKV[c]})` : c);
/** Whether a currency is one the classifier of currencies holds, by its letter code in capitals (DR-05). */
export const isCurrencyCode = (c?: string) => !!c && /^[A-Z]{3}$/.test(c) && (c in OKV || SINCE.includes(c));
/** Whether a country is one of the classifier of the countries of the world, by its two capital letters (DR-05): the
 * ISO 3166-1 list Sila holds (countries.ts), the one the classifier follows, with the two Russia's ОКСМ adds (RC-13). */
export const isCountryCode = (c?: string) => !!c && /^[A-Z]{2}$/.test(c) && c in COUNTRIES;

/**
 * The classifier of the methods of customs valuation (Решение КТС № 378, прил. 4; cu-378-2010.json, provision A4): the
 * code the declaration states in графа 43. The first, the transaction value, needs a sale (ТК ЕАЭС ст. 39 п. 1) and is
 * declared on ДТС-1; the others on ДТС-2 (Решение Коллегии ЕЭК № 160). Code 0, the deferred valuation, Sila doesn't offer.
 */
export const VALUATION_METHODS = {
  1: { en: "Transaction value of the imported goods", ru: "Метод по стоимости сделки с ввозимыми товарами" },
  2: { en: "Transaction value of identical goods", ru: "Метод по стоимости сделки с идентичными товарами" },
  3: { en: "Transaction value of similar goods", ru: "Метод по стоимости сделки с однородными товарами" },
  4: { en: "Deductive value", ru: "Метод вычитания" },
  5: { en: "Computed value", ru: "Метод сложения" },
  6: { en: "Fall-back method", ru: "Резервный метод" },
} as const;
export type ValuationMethod = keyof typeof VALUATION_METHODS;

/**
 * The codes of the classifier of benefits (Решение КТС № 378, прил. 7; cu-378-2010.json, provision A7-1-1) that the
 * declaration's box 36 takes (Решение КТС № 257, графа 36: four elements, written together: the customs fees', the duty's,
 * the excise's and the VAT's). «ОО»: no benefit asked from the fees, the duty or the VAT; «О» for the excise where it is
 * due; «-» where no excise is due or no rate is set. `developing` and `least`: the EAEU's own scheme of preferences.
 */
export const BENEFIT_CODES = { none: "ОО", developing: "ГГ", least: "НН", exciseNone: "О", unset: "-" } as const;
/**
 * A free trade agreement's code, by the partner's country, for the agreements the tariff applies (ru-tariff.json fta):
 * the classifier of benefits, Решение КТС № 378, прил. 7, подраздел 1.1, as amended to Решение Коллегии ЕЭК от 21.09.2026
 * № 122. Vietnam «ВТ» (Решение Коллегии ЕЭК от 02.06.2016 № 54, web/public/law/amendments/documents-305-2297.json);
 * Serbia «СБ»; Iran «ИЕ» (the agreement of 25.12.2023; «ИР» was the interim one of 2018); Mongolia «МЕ» and the UAE «ЭЕ»
 * (added by Решение Коллегии ЕЭК от 21.07.2026 № 96). A line within a tariff quota takes the quota's own code (ВК, СВ, ИК,
 * ЭК), which Sila doesn't tell apart: the broker's. The CIS agreements and Russia's own (Azerbaijan, Georgia,
 * Turkmenistan, Abkhazia, South Ossetia) have no code there: a line under one has no box 36 here, the broker's (RA-125).
 */
export const FTA_BENEFIT: Record<string, string> = { VN: "ВТ", RS: "СБ", IR: "ИЕ", MN: "МЕ", AE: "ЭЕ" };
/** The exemption bases whose benefit code the library's classifier names without doubt: «УК» (a foreign founder's
 * contribution to the charter capital) and «МД» (diplomatic missions), provision A7-1-1; the others read two codes or none. */
export const EXEMPT_BENEFIT: Record<string, string> = { investment: "УК", diplomatic: "МД" };
