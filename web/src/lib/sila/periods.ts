import { countOf } from "./msg";
import { type Bi, ruOf } from "../i18n";

/**
 * Every period Sila works to, in one place: those a rule sets (cited) and those that are Sila's own choice. A deployment
 * changes them here, and nothing else in the code counts days itself.
 */
export const PERIODS = {
  /** documents due before arrival, this many days before it (by road, the goods are a day out of the border post) */
  beforeArrivalDays: { sea: 2, air: 2, land: 1, rail: 2 } as Record<"sea" | "air" | "land" | "rail", number>,
  /** documents presented under a credit that sets no period of its own: within 21 days of shipment, and before it expires (UCP 600, Art. 14(c)) */
  presentationDays: 21,
  /** the banking days a bank has to examine a presentation, from the day after it (UCP 600, Art. 14 b) */
  examinationBankingDays: 5,
  /** a declaration filed before the goods arrive: customs refuses their release where, within this many calendar days
   * from the day after its registration, they aren't placed in the customs control zone it names (ТК ЕАЭС ст. 114 п. 6) */
  preArrivalDays: 30,
  /** a bank's exchange space on a file, unless the bank issues the file's credit (it then runs as long as the credit) */
  bankSpaceDays: 30,
  /** an agency's desk gets a file this many days before arrival at the latest, unless its head sets another number */
  agencyBackstopDays: 5,
  /** documents due within this many days are reminded, at most once in this many hours */
  reminderWindowDays: 2,
  reminderGapHours: 20,
  /** a file opened within this many hours: its first requests went out today */
  freshFileHours: 12,
  /** a paper renewed in the demo is valid this many days */
  renewedPaperDays: 365,
  /** a company paper expiring within this many days is shown as expiring, so it is renewed in time */
  paperExpiryWarnDays: 60,
  /** a document due within this many days may be chased: a reminder is offered */
  remindWithinDays: 7,
  /** the hour of the home day from which the day's round runs: briefs, reminders, the day's e-mail */
  dailyRoundHour: 7,
};

/** A period in words: whole years as months ("12 months"), any other as days. */
export const periodText = (days: number): Bi => {
  if (days % 365) return { en: countOf("day", days).en, ru: ruOf(countOf("day", days)) };
  const m = (days / 365) * 12;
  return { en: `${m} months`, ru: `${m} мес.` };
};
