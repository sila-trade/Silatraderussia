import type { Bi } from "../i18n";

/**
 * Where this deployment of Sila runs: the country whose customs and agencies it serves, its capital as a company's city
 * when none is given, the time zone every date counts in, and how dates are written there. A deployment for another
 * country changes this, not the code.
 */
export const HOME: { country: string; language: "en" | "ru"; city: Bi; timeZone: string; locale: Record<"en" | "ru", string>; weekend: number[]; declaration: { againstOrder: boolean; beforeArrival: boolean }; financing: "trust_receipt"[]; currency: { code: string; decimals: number }; tariff: { file: string; digits: number; name: Bi } } = {
  country: "RU",
  /** the language the platform speaks first here: every screen opens in it until someone picks English from the
   * language menu (remembered on that device, and on their account for their e-mails), and every e-mail starts with it,
   * English after it (the owner, 30 November: Russian first, English for a party abroad). The live suites run in it
   * (tests/e2e-live/ru.cjs). */
  language: "ru",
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

/**
 * The production calendar, by year: the weekdays off (`off`: the public holidays of ТК РФ ст. 112, one on a weekend
 * moved to the next working day by its part two, and the days off the Government's decree for the year moves), and the
 * weekend days worked in exchange (`on`), with the acts that set them (`source`, both in the law library). A year
 * without its calendar counts the weekend alone; the next year's is added once its decree is published (each autumn).
 */
export const CALENDAR: Record<string, { off: string[]; on: string[]; source: string }> = {
  "2026": {
    off: ["2026-01-01", "2026-01-02", "2026-01-05", "2026-01-06", "2026-01-07", "2026-01-08", "2026-01-09", "2026-02-23",
      "2026-03-09", "2026-05-01", "2026-05-11", "2026-06-12", "2026-11-04", "2026-12-31"],
    on: [],
    source: "ru-tk-112, ru-pp-1466-2025",
  },
  "2027": {
    off: ["2027-01-01", "2027-01-04", "2027-01-05", "2027-01-06", "2027-01-07", "2027-01-08", "2027-02-22", "2027-02-23",
      "2027-03-08", "2027-05-03", "2027-05-10", "2027-06-14", "2027-11-04", "2027-11-05", "2027-12-31"],
    on: ["2027-02-20"],
    source: "ru-tk-112, ru-pp-1187-2026",
  },
};
/** Whether banks and offices here are closed on a day (YYYY-MM-DD): a day off in its year's calendar, else its weekend;
 * a weekend day worked in exchange is open. */
export function closedOn(day: string): boolean {
  const year = CALENDAR[day.slice(0, 4)];
  if (year?.on.includes(day)) return false;
  return !!year?.off.includes(day) || HOME.weekend.includes(new Date(`${day}T00:00:00Z`).getUTCDay());
}
/** A term's last day (YYYY-MM-DD) carried to the next working day where it is a day off (ТК ЕАЭС ст. 4 п. 6). */
export function nextWorkingDay(day: string): string {
  const t = new Date(`${day}T00:00:00Z`);
  while (closedOn(t.toISOString().slice(0, 10))) t.setUTCDate(t.getUTCDate() + 1);
  return t.toISOString().slice(0, 10);
}

/** Sila's own address, for what only its team does: a bank's account, a suspended company. */
export const CONTACT = "team@sila.example";

/** A company in the home country (a Russian importer, customs representative, bank or shipping agent). */
export const isHome = (country?: string) => country === HOME.country;
