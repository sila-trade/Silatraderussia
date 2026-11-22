import type { Bi } from "../i18n";

/**
 * Where this deployment of Sila runs: the country whose customs and agencies it serves, its capital as a company's city
 * when none is given, the time zone every date counts in, and how dates are written there. A deployment for another
 * country changes this, not the code.
 */
export const HOME: { country: string; language: "en" | "ar" | "ru"; city: Bi; timeZone: string; locale: Record<"en" | "ar" | "ru", string>; weekend: number[]; currency: { code: string; ar: string; decimals: number } } = {
  country: "KW",
  /** the one language the platform speaks here: every screen, e-mail and document (the Russian deployment: Russian) */
  language: "ru",
  city: { en: "Kuwait", ar: "الكويت", ru: "Кувейт" },
  timeZone: "Asia/Kuwait",
  locale: { en: "en-GB", ar: "ar-KW-u-nu-latn", ru: "ru-RU" },
  /** the days banks and offices close, by the day of the week (0 Sunday … 6 Saturday): Friday and Saturday */
  weekend: [5, 6],
  /** the money duty is paid in, as written in each language, and to how many places it is quoted (the fils) */
  currency: { code: "KWD", ar: "د.ك", decimals: 3 },
};

/** Sila's own address, for what only its team does: a bank's account, a suspended company. */
export const CONTACT = "team@sila.example";

/** A company in the home country (a Kuwaiti importer, broker, bank or shipping agent). */
export const isHome = (country?: string) => country === HOME.country;
