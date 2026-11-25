import type { Bi } from "../i18n";

/**
 * Where this deployment of Sila runs: the country whose customs and agencies it serves, its capital as a company's city
 * when none is given, the time zone every date counts in, and how dates are written there. A deployment for another
 * country changes this, not the code.
 */
export const HOME: { country: string; language: "en" | "ru"; city: Bi; timeZone: string; locale: Record<"en" | "ru", string>; weekend: number[]; declaration: { againstOrder: boolean; beforeArrival: boolean }; financing: "trust_receipt"[]; currency: { code: string; decimals: number }; tariff: { file: string; digits: number; name: Bi } } = {
  country: "RU",
  /** the one language the platform speaks here: every screen, e-mail and document (the Russian deployment: Russian).
   * The live suites' build and server alone set NEXT_PUBLIC_SILA_LANG=en (ci.yml, the live job): they drive the screens
   * by their English words, every one of which has its Russian in the catalogue (msg-catalogue.ts). */
  language: process.env.NEXT_PUBLIC_SILA_LANG === "en" ? "en" : "ru",
  city: { en: "Moscow", ru: "Москва" },
  timeZone: "Europe/Moscow",
  locale: { en: "en-GB", ru: "ru-RU" },
  /** the days banks and offices close, by the day of the week (0 Sunday … 6 Saturday): Saturday and Sunday */
  weekend: [6, 0],
  /** how the customs system takes a goods declaration by sea and air: against the line's delivery order (Russia's), or
   * without it (`againstOrder` false: the declaration on the goods is filed by the declarant or its representative,
   * ТК ЕАЭС ст. 104), and before the goods arrive (`beforeArrival`: preliminary declaration, ст. 114; the goods are
   * released once they have arrived, ст. 119 п. 2) */
  declaration: { againstOrder: false, beforeArrival: true },
  /** the financing a bank here offers on the goods it takes the documents for: an import loan against them (a trust
   * receipt) */
  financing: ["trust_receipt"],
  /** the money duty is paid in, its sign, and to how many places it is quoted (the kopeck) */
  currency: { code: "RUB", decimals: 2 },
  /** the customs tariff goods are declared under: its file in public/data (scripts/tariff/ru builds it), how many digits
   * a full code has, and its name (ТН ВЭД ЕАЭС: 10 digits, the EAEU's nomenclature with the ЕТТ's rates) */
  tariff: { file: "ru-tariff.json", digits: 10, name: { en: "the EAEU's tariff (TN VED)", ru: "ТН ВЭД ЕАЭС" } },
};

/** Sila's own address, for what only its team does: a bank's account, a suspended company. */
export const CONTACT = "team@sila.example";

/** A company in the home country (a Russian importer, customs representative, bank or shipping agent). */
export const isHome = (country?: string) => country === HOME.country;
