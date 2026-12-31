// Sila's own books for its fee (decision В-41, «Финансы»): whether the fee is on, and the company that bills it — its
// details as its invoices, advance invoices (счет-фактура на аванс) and УПД carry them. Kept in the database and set by
// Sila's administrator in the «Финансы» window (actions.ts saveSeller, setBilling), never in the server's configuration.
// One function per fact (docs/build/FACTS-PLAN.md): the wizard, the balance page, the invoice and the window read these.
import type { BillingEntry, State } from "./types";
import { validInn, validOgrn } from "./parties";
import { msg, renderBi } from "./msg";
import { fmtMoney } from "../format";

/** How Sila's company is taxed: the VAT its invoices state (НК РФ ст. 164 п. 3; ст. 164 п. 8 for the simplified system's
 * 5 % and 7 %; ст. 145 for the exemption). The fee's bands are the price whatever the system: only the VAT line changes. */
export type VatRegime = "osn22" | "usn5" | "usn7" | "none";
export const VAT_REGIMES: readonly VatRegime[] = ["osn22", "usn5", "usn7", "none"];
/** The VAT rate an invoice of Sila's states under its tax system. */
export const vatRateOf = (r: VatRegime = "osn22") => (r === "osn22" ? 0.22 : r === "usn5" ? 0.05 : r === "usn7" ? 0.07 : 0);

/** Sila's company as its invoices name it: the details a Russian invoice for payment carries. */
export type Seller = {
  name: string; inn: string; kpp: string; ogrn: string; address: string;
  bik: string; bank: string; account: string; corrAccount: string;
  /** who signs the invoices: surname and initials, and the position */
  head: string;
  /** the chief accountant, where there is one */
  accountant?: string;
  vat: VatRegime;
};
export const SELLER_FIELDS = ["name", "inn", "kpp", "ogrn", "address", "bik", "bank", "account", "corrAccount", "head"] as const;
export type SellerField = (typeof SELLER_FIELDS)[number];

/** Sila's fee settings: on or off, who switched it and when, and Sila's details. */
export type Finance = { on: boolean; at?: string; by?: string; seller?: Seller };
/** The one record of them, under this key (State.finance). */
export const FINANCE_ID = "sila";
export const financeOf = (st: Pick<State, "finance">): Finance | undefined => st.finance?.[FINANCE_ID];
/** Sila charges its fee when an importer opens a file: its administrator switched it on in «Финансы». */
export const feeOn = (st: Pick<State, "finance">) => !!financeOf(st)?.on;

/**
 * A settlement account at a bank in Russia, checked by its key against the bank's identifier (БИК): the BIK's last three
 * digits and the account's twenty, weighted 7, 1, 3 in turn, the last digits of the products summing to a multiple of
 * 10 (Банк России, порядок расчета контрольного ключа в номере лицевого счета, 08.09.1997 № 515). A correspondent
 * account is checked the same with "0" and the BIK's fifth and sixth digits in front.
 */
const keyHolds = (prefix: string, account: string) =>
  [...(prefix + account)].reduce((sum, c, i) => sum + ((Number(c) * [7, 1, 3][i % 3]) % 10), 0) % 10 === 0;
export const validBik = (bik: string) => /^04\d{7}$/.test(bik.trim());
export const validAccount = (bik: string, account: string) =>
  validBik(bik) && /^\d{20}$/.test(account.trim()) && keyHolds(bik.trim().slice(6), account.trim());
export const validCorrAccount = (bik: string, account: string) =>
  validBik(bik) && /^30101\d{15}$/.test(account.trim()) && keyHolds("0" + bik.trim().slice(4, 6), account.trim());

/** The details Sila's invoices can't go without that are missing or don't hold (a check digit, a key): none, and the fee
 * can be switched on and invoices issued. */
export function sellerGaps(s?: Partial<Seller>): SellerField[] {
  const v = (k: SellerField) => (s?.[k] ?? "").trim();
  const bad: Record<SellerField, boolean> = {
    name: !v("name"), address: !v("address"), bank: !v("bank"), head: !v("head"),
    inn: !(/^\d{10}$/.test(v("inn")) && validInn(v("inn"))),
    kpp: !/^\d{4}[\dA-Z]{2}\d{3}$/.test(v("kpp")),
    ogrn: !(/^\d{13}$/.test(v("ogrn")) && validOgrn(v("ogrn"))),
    bik: !validBik(v("bik")),
    account: !validAccount(v("bik"), v("account")),
    corrAccount: !validCorrAccount(v("bik"), v("corrAccount")),
  };
  return SELLER_FIELDS.filter((k) => bad[k]);
}

/**
 * An amount in roubles in words, as a Russian invoice states the sum to pay («Всего к оплате: Десять тысяч рублей 00
 * копеек»): the roubles in words with the noun agreeing with the number, the kopecks in figures.
 */
export function rublesInWords(rub: number): string {
  const whole = Math.floor(Math.round(rub * 100) / 100), kop = Math.round(rub * 100) % 100;
  const ones = [["", "один", "два", "три", "четыре", "пять", "шесть", "семь", "восемь", "девять"], ["", "одна", "две", "три", "четыре", "пять", "шесть", "семь", "восемь", "девять"]];
  const teens = ["десять", "одиннадцать", "двенадцать", "тринадцать", "четырнадцать", "пятнадцать", "шестнадцать", "семнадцать", "восемнадцать", "девятнадцать"];
  const tens = ["", "", "двадцать", "тридцать", "сорок", "пятьдесят", "шестьдесят", "семьдесят", "восемьдесят", "девяносто"];
  const hundreds = ["", "сто", "двести", "триста", "четыреста", "пятьсот", "шестьсот", "семьсот", "восемьсот", "девятьсот"];
  /** the form of a noun after a number: один рубль, два рубля, пять рублей */
  const form = (n: number, f: [string, string, string]) => (n % 100 >= 11 && n % 100 <= 14 ? f[2] : n % 10 === 1 ? f[0] : n % 10 >= 2 && n % 10 <= 4 ? f[1] : f[2]);
  const triple = (n: number, fem: boolean) => {
    const h = Math.floor(n / 100), t = Math.floor((n % 100) / 10), o = n % 10;
    return [hundreds[h], t === 1 ? teens[o] : tens[t], t === 1 ? "" : ones[fem ? 1 : 0][o]].filter(Boolean).join(" ");
  };
  const scales: [number, [string, string, string], boolean][] = [
    [1e9, ["миллиард", "миллиарда", "миллиардов"], false], [1e6, ["миллион", "миллиона", "миллионов"], false], [1e3, ["тысяча", "тысячи", "тысяч"], true]];
  let rest = whole;
  const words: string[] = [];
  for (const [unit, f, fem] of scales) {
    const n = Math.floor(rest / unit);
    if (n) words.push(triple(n, fem), form(n, f));
    rest %= unit;
  }
  if (rest || !whole) words.push(rest ? triple(rest, false) : "ноль");
  const text = `${words.join(" ")} ${form(whole, ["рубль", "рубля", "рублей"])} ${String(kop).padStart(2, "0")} ${form(kop, ["копейка", "копейки", "копеек"])}`.replace(/\s+/g, " ").trim();
  return text[0].toUpperCase() + text.slice(1);
}

/** The VAT inside an amount at Sila's rate: rate / (1 + rate) of it, to the kopeck (the invoice states it apart). */
export const vatIn = (rub: number, regime: VatRegime = "osn22") => { const r = vatRateOf(regime); return Math.round((rub * r * 100) / (1 + r)) / 100; };

/** An importer's invoices for a top-up that no recorded payment answers yet, oldest first (every importer's, without `org`). */
export const unpaidInvoices = (st: Pick<State, "billing">, org?: string) =>
  (st.billing ?? []).filter((e) => e.kind === "invoice" && (!org || e.org === org) && !(st.billing ?? []).some((t) => t.kind === "topup" && t.invoice === e.id))
    .sort((a, b) => a.at.localeCompare(b.at));

/** What an entry does to the balance: a top-up adds, a fee charged or a refund paid takes, an invoice only asks. */
export const balanceMove = (e: Pick<BillingEntry, "kind" | "rub">) => (e.kind === "topup" ? e.rub : e.kind === "charge" || e.kind === "refund" ? -e.rub : 0);

/** An importer's journal with Sila, newest first, each entry with the balance after it (the journal 2.1 and 3.5 show). */
export function journalOf(st: Pick<State, "billing">, org: string): (BillingEntry & { after: number })[] {
  let run = 0;
  return (st.billing ?? []).filter((e) => e.org === org).sort((a, b) => a.at.localeCompare(b.at) || a.id.localeCompare(b.id))
    .map((e) => ({ ...e, after: (run += balanceMove(e)) })).reverse();
}

/** The files an importer opened in a month (YYYY-MM, Moscow time as the journal's day) and the fees they took. */
export function feesInMonth(st: Pick<State, "billing">, org: string, month: string) {
  const xs = (st.billing ?? []).filter((e) => e.org === org && e.kind === "charge" && moscowMonth(e.at) === month);
  return { files: xs.length, rub: xs.reduce((n, e) => n + e.rub, 0) };
}
/** The month a moment falls in, in Moscow (UTC+3 all year): the books' month. */
export const moscowMonth = (iso: string) => new Date(Date.parse(iso) + 3 * 3_600_000).toISOString().slice(0, 7);

/** A moment's day in Moscow as a payment order writes a date: ДД.ММ.ГГГГ (Положение № 762-П). */
export const moscowDay = (iso: string) => new Date(Date.parse(iso) + 3 * 3_600_000).toISOString().slice(0, 10).split("-").reverse().join(".");

/** What an entry of the journal says: the invoice issued, the top-up by its invoice and payment order, the fee for a file, the refund. */
export const entryWords = (e: Pick<BillingEntry, "kind" | "id" | "invoice" | "order" | "shipment">) =>
  e.kind === "invoice" ? msg("finance.entry.invoice", { invoice: { code: e.id } })
  : e.kind === "topup" ? msg("finance.entry.topup", { invoice: { code: e.invoice ?? "" }, order: { code: e.order ?? "" } })
  : e.kind === "charge" ? msg("finance.entry.charge", { file: { code: e.shipment ?? "" } })
  : msg("finance.entry.refund", { order: { code: e.order ?? "" } });

/** The last top-up recorded for an importer. */
export const lastTopUp = (st: Pick<State, "billing">, org: string) =>
  (st.billing ?? []).filter((e) => e.org === org && e.kind === "topup").sort((a, b) => b.at.localeCompare(a.at))[0];

/**
 * A month of the journal for the books, as CSV the way Russian Excel and 1С open it (audit 29.12, BS-11): «;» between
 * columns, a decimal comma, the header in Russian, the ИНН kept as text (its leading zero too). The day, the company and
 * its ИНН, the kind, the amount, the VAT in it at Sila's tax system, the file, the invoice, the payment order. One line per entry.
 */
export function journalCsv(st: Pick<State, "billing" | "orgs" | "finance">, month: string): string {
  const regime = financeOf(st)?.seller?.vat ?? "osn22";
  const kinds: Record<BillingEntry["kind"], string> = { invoice: "счёт", topup: "пополнение", charge: "плата", refund: "возврат" };
  const cell = (x: string | number | undefined) => { const t = String(x ?? ""); return /[";\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; };
  const rub = (n: number) => n.toFixed(2).replace(".", ",");
  // (a taxpayer number of digits only, as Excel keeps it: text, not a number that drops its leading zero)
  const inn = (x: string | undefined) => (/^\d{10,12}$/.test(x ?? "") ? `="${x}"` : text(x));
  // what a company or a person typed is never read as a formula by Excel or Calc (OWASP CSV injection; audit 14.12, SR-14)
  const text = (x: string | undefined) => cell(/^[=+\-@\t\r]/.test(x ?? "") ? `'${x}` : x);
  const rows = (st.billing ?? []).filter((e) => moscowMonth(e.at) === month).sort((a, b) => a.at.localeCompare(b.at))
    .map((e) => [cell(new Date(Date.parse(e.at) + 3 * 3_600_000).toISOString().slice(0, 10)), text(st.orgs[e.org]?.name.ru ?? st.orgs[e.org]?.name.en ?? e.org), inn(st.orgs[e.org]?.ids.customsCode),
      cell(kinds[e.kind]), cell(rub(e.rub)), cell(e.kind === "charge" || e.kind === "topup" ? rub(vatIn(e.rub, regime)) : ""), text(e.shipment), text(e.kind === "invoice" ? e.id : e.invoice), text(e.order)].join(";"));
  return ["дата;компания;инн;вид;сумма;ндс;досье;счёт;платёжное поручение", ...rows].join("\r\n") + "\r\n";
}

/** The purpose a payment order carries for an invoice of Sila's, so the payment is matched to it: the invoice, the advance
 * for Sila's services and the VAT in it (Положение Банка России № 762-П, реквизит 24 «Назначение платежа»), in Russian,
 * as the payer's bank takes it. */
export const paymentPurpose = (inv: Pick<BillingEntry, "id" | "rub" | "at">, seller: Pick<Seller, "vat">) =>
  renderBi(msg("finance.purpose", { no: { code: inv.id }, date: { code: moscowDay(inv.at) }, vat: { key: vatRateOf(seller.vat) ? "yes" : "no" },
    rate: { n: Math.round(vatRateOf(seller.vat) * 100) }, sum: { code: fmtMoney(vatIn(inv.rub, seller.vat), "RUB", "ru") } })).ru ?? "";
