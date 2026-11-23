import type { Bi } from "../i18n";
import { inSandbox } from "./env";

const b = (en: string, ar: string, ru?: string): Bi => ({ en, ar, ru });

/**
 * The banks licensed by the Bank of Russia that issue documentary credits and handle collections for importers (the
 * largest by assets, with the Russian subsidiaries of the Chinese banks, as the Bank of Russia's register lists them).
 * An importer names its bank on a file (the bank that issues its credit, or collects against documents) from this list,
 * with the bank's own e-mail: an address at one of the bank's domains, so that what Sila sends the bank reaches the bank.
 */
const n = (en: string, ru: string) => b(en, en, ru);
export const KW_BANKS: { id: string; name: Bi; domains: string[] }[] = [
  { id: "sber", name: n("Sberbank", "ПАО Сбербанк"), domains: ["sberbank.ru", "sber.ru"] },
  { id: "vtb", name: n("VTB Bank", "Банк ВТБ (ПАО)"), domains: ["vtb.ru"] },
  { id: "gpb", name: n("Gazprombank", "Газпромбанк (АО)"), domains: ["gazprombank.ru", "gpb.ru"] },
  { id: "alfa", name: n("Alfa-Bank", "АО «Альфа-Банк»"), domains: ["alfabank.ru"] },
  { id: "rshb", name: n("Rosselkhozbank", "АО «Россельхозбанк»"), domains: ["rshb.ru"] },
  { id: "mkb", name: n("Credit Bank of Moscow", "ПАО «Московский кредитный банк»"), domains: ["mkb.ru"] },
  { id: "sovcom", name: n("Sovcombank", "ПАО «Совкомбанк»"), domains: ["sovcombank.ru"] },
  { id: "psb", name: n("Promsvyazbank", "ПАО «Промсвязьбанк»"), domains: ["psbank.ru"] },
  { id: "raif", name: n("Raiffeisenbank", "АО «Райффайзенбанк»"), domains: ["raiffeisen.ru"] },
  { id: "unicredit", name: n("UniCredit Bank", "АО «ЮниКредит Банк»"), domains: ["unicreditbank.ru"] },
  { id: "rosbank", name: n("Rosbank", "ПАО РОСБАНК"), domains: ["rosbank.ru"] },
  { id: "bspb", name: n("Bank Saint Petersburg", "ПАО «Банк «Санкт-Петербург»"), domains: ["bspb.ru"] },
  { id: "akbars", name: n("AK BARS Bank", "ПАО «АК БАРС» Банк"), domains: ["akbars.ru"] },
  { id: "uralsib", name: n("Bank Uralsib", "ПАО «Банк Уралсиб»"), domains: ["uralsib.ru"] },
  { id: "icbc", name: n("ICBC Bank (Moscow)", "АО «Банк ICBC»"), domains: ["icbcmoscow.ru"] },
  { id: "boc", name: n("Bank of China (Russia)", "АО «Банк of China»"), domains: ["boc.ru"] },
];

/** Sila's test bank: in a sandbox only, reached at any e-mail, so a bank's part can be played through in a test run. */
export const TEST_BANK = { id: "sila-test", name: b("Sila Test Bank", "بنك صلة التجريبي", "Тестовый банк Sila"), domains: [] as string[] };
/** The banks an importer picks from here: the licensed ones, and in a sandbox Sila's test bank. */
export const banksHere = () => (inSandbox() ? [...KW_BANKS, TEST_BANK] : KW_BANKS);

const norm = (x: string) => x.trim().toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

/** The licensed bank a name refers to, in English or Russian. */
export const homeBank = (name: string) => banksHere().find((x) => norm(x.name.en) === norm(name) || norm(x.name.ar) === norm(name) || (!!x.name.ru && norm(x.name.ru) === norm(name)) || x.id === name.trim());

/** Whether an e-mail address is at one of the bank's own domains (or a subdomain of one). */
export const atBank = (bank: { domains: string[] }, email: string) => {
  const host = email.trim().toLowerCase().split("@")[1] ?? "";
  return bank.domains.some((d) => host === d || host.endsWith(`.${d}`));
};

/**
 * The domain a new bank's contact e-mail must be at, while the address given isn't (the bank picked from the licensed
 * list): the form says it under the field and waits, and naming the bank refuses it (actions.ts licensedBank; manual run
 * M6 F3, 12 November: the form took a gmail address and only the toast said why). A bank already on Sila by that address,
 * the test bank and an address no mailbox can have need none.
 */
export function bankEmailDomain(orgs: Record<string, { kind: string; removed?: unknown; email: string }>, name: string, email: string): string | undefined {
  const e = email.trim().toLowerCase(), bank = homeBank(name);
  if (!bank || bank.id === TEST_BANK.id || reservedEmail(e) || atBank(bank, e)) return undefined;
  if (Object.values(orgs).some((o) => o.kind === "bank" && !o.removed && o.email.trim().toLowerCase() === e)) return undefined;
  return bank.domains[0];
}

/** An address no mailbox can have (RFC 2606, RFC 6761: example domains, .test, .invalid, localhost): Sila never sends there. */
export const reservedEmail = (email: string) => /@(?:[^@]*\.)?(?:example\.(?:com|net|org)|example|test|invalid|localhost)$/i.test(email.trim());
