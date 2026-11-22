import type { Bi } from "../i18n";
import { inSandbox } from "./env";

const b = (en: string, ar: string, ru?: string): Bi => ({ en, ar, ru });

/**
 * The banks licensed in Kuwait, as the Central Bank of Kuwait's chart of the banking sector lists them (30 Sep 2025):
 * the Kuwaiti conventional, Islamic and specialized banks, and the branches of foreign banks. An importer names its
 * bank on a file (the bank that issues its credit, or collects against documents) from this list, with the bank's
 * own e-mail: an address at one of the bank's domains, so that what Sila sends the bank reaches the bank.
 */
export const KW_BANKS: { id: string; name: Bi; domains: string[] }[] = [
  { id: "nbk", name: b("National Bank of Kuwait", "بنك الكويت الوطني", "Национальный банк Кувейта"), domains: ["nbk.com"] },
  { id: "cbk", name: b("Commercial Bank of Kuwait", "البنك التجاري الكويتي", "Коммерческий банк Кувейта"), domains: ["cbk.com"] },
  { id: "gulf", name: b("Gulf Bank", "بنك الخليج", "Gulf Bank"), domains: ["gulfbank.com.kw", "e-gulfbank.com"] },
  { id: "abk", name: b("Al Ahli Bank of Kuwait", "البنك الأهلي الكويتي", "Al Ahli Bank of Kuwait"), domains: ["abkuwait.com", "eahli.com"] },
  { id: "burgan", name: b("Burgan Bank", "بنك برقان", "Burgan Bank"), domains: ["burgan.com"] },
  { id: "kfh", name: b("Kuwait Finance House", "بيت التمويل الكويتي", "Kuwait Finance House"), domains: ["kfh.com"] },
  { id: "boubyan", name: b("Boubyan Bank", "بنك بوبيان", "Boubyan Bank"), domains: ["bankboubyan.com"] },
  { id: "kib", name: b("Kuwait International Bank", "بنك الكويت الدولي", "Kuwait International Bank"), domains: ["kib.com.kw"] },
  { id: "warba", name: b("Warba Bank", "بنك وربة", "Warba Bank"), domains: ["warbabank.com"] },
  { id: "ibk", name: b("Industrial Bank of Kuwait", "بنك الكويت الصناعي", "Промышленный банк Кувейта"), domains: ["ibkuwt.com"] },
  { id: "bbk", name: b("Bank of Bahrain and Kuwait", "بنك البحرين والكويت", "Bank of Bahrain and Kuwait"), domains: ["bbkonline.com"] },
  { id: "bnpp", name: b("BNP Paribas", "بي إن بي باريبا", "BNP Paribas"), domains: ["bnpparibas.com"] },
  { id: "hsbc", name: b("HSBC Bank Middle East", "إتش إس بي سي الشرق الأوسط", "HSBC Bank Middle East"), domains: ["hsbc.com"] },
  { id: "fab", name: b("First Abu Dhabi Bank", "بنك أبوظبي الأول", "First Abu Dhabi Bank"), domains: ["bankfab.com"] },
  { id: "citi", name: b("Citibank", "سيتي بنك", "Citibank"), domains: ["citi.com"] },
  { id: "qnb", name: b("Qatar National Bank", "بنك قطر الوطني", "Qatar National Bank"), domains: ["qnb.com"] },
  { id: "doha", name: b("Doha Bank", "بنك الدوحة", "Doha Bank"), domains: ["dohabank.com.kw", "dohabank.com.qa", "dohabank.com"] },
  { id: "mashreq", name: b("Mashreq Bank", "بنك المشرق", "Mashreq Bank"), domains: ["mashreq.com", "mashreqbank.com"] },
  { id: "muscat", name: b("Bank Muscat", "بنك مسقط", "Bank Muscat"), domains: ["bankmuscat.com"] },
  { id: "icbc", name: b("Industrial and Commercial Bank of China", "البنك الصناعي والتجاري الصيني", "Industrial and Commercial Bank of China"), domains: ["icbc.com.cn"] },
  { id: "rajhi", name: b("Al Rajhi Bank", "مصرف الراجحي", "Al Rajhi Bank"), domains: ["alrajhibank.com.kw", "alrajhibank.com.sa", "alrajhibank.com"] },
];

/** Sila's test bank: in a sandbox only, reached at any e-mail, so a bank's part can be played through in a test run. */
export const TEST_BANK = { id: "sila-test", name: b("Sila Test Bank", "بنك صلة التجريبي", "Тестовый банк Sila"), domains: [] as string[] };
/** The banks an importer picks from here: the licensed ones, and in a sandbox Sila's test bank. */
export const banksHere = () => (inSandbox() ? [...KW_BANKS, TEST_BANK] : KW_BANKS);

const norm = (x: string) => x.trim().toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

/** The licensed bank a name refers to, in English or Arabic. */
export const kwBank = (name: string) => banksHere().find((x) => norm(x.name.en) === norm(name) || norm(x.name.ar) === norm(name) || x.id === name.trim());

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
  const e = email.trim().toLowerCase(), bank = kwBank(name);
  if (!bank || bank.id === TEST_BANK.id || reservedEmail(e) || atBank(bank, e)) return undefined;
  if (Object.values(orgs).some((o) => o.kind === "bank" && !o.removed && o.email.trim().toLowerCase() === e)) return undefined;
  return bank.domains[0];
}

/** An address no mailbox can have (RFC 2606, RFC 6761: example domains, .test, .invalid, localhost): Sila never sends there. */
export const reservedEmail = (email: string) => /@(?:[^@]*\.)?(?:example\.(?:com|net|org)|example|test|invalid|localhost)$/i.test(email.trim());
