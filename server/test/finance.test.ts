import { describe, expect, it } from "vitest";
import type { Seller } from "@core/finance";
import { entryWords, feeOn, feesInMonth, journalCsv, journalOf, paymentPurpose, rublesInWords, sellerGaps, unpaidInvoices, validAccount, validCorrAccount, vatIn } from "@core/finance";
import { renderBi } from "@core/msg";
import { canManageFinances } from "@core/policy";
import type { BillingEntry, Org, State } from "@core/types";

// Sila's own books for its fee (decision В-41, «Финансы»): its details as its invoices carry them, checked by their
// check digits; the sum in words; the VAT in an amount; an importer's journal and its invoices waiting for payment; the
// month for the books.

/** A made-up company with numbers that hold their check digits (the bank's BIK and correspondent account as published). */
const SELLER: Seller = {
  name: "ООО «Сила»", inn: "7701234507", kpp: "770101001", ogrn: "1027700123406", address: "г. Москва, ул. Тверская, д. 1",
  bik: "044525225", bank: "ПАО Сбербанк", account: "40702810938000012345", corrAccount: "30101810400000000225",
  head: "Генеральный директор Иванов И. И.", vat: "osn22",
};

describe("Sila's details for its invoices", () => {
  it("a settlement and a correspondent account hold their keys against the bank's BIK (ЦБ № 515)", () => {
    expect([validAccount("044525225", "40702810938000012345"), validAccount("044525225", "40702810038000012345"), validAccount("044525974", "40702810938000012345")])
      .toEqual([true, false, false]);
    expect([validCorrAccount("044525225", "30101810400000000225"), validCorrAccount("044525225", "30101810400000000226"), validCorrAccount("044525225", "40702810938000012345")])
      .toEqual([true, false, false]);
  });

  it("gaps: none for complete details; else each missing or failing its check", () => {
    expect(sellerGaps(SELLER)).toEqual([]);
    expect(sellerGaps(undefined)).toEqual(["name", "inn", "kpp", "ogrn", "address", "bik", "bank", "account", "corrAccount", "head"]);
    expect(sellerGaps({ ...SELLER, inn: "7701234508", ogrn: "1027700123407", bik: "04452522", head: " " })).toEqual(["inn", "ogrn", "bik", "account", "corrAccount", "head"]);
    // (a BIK of the right form whose key the account doesn't hold)
    expect(sellerGaps({ ...SELLER, bik: "044525224" })).toEqual(["account"]);
    // (the chief accountant is optional; the VAT is a choice)
    expect(sellerGaps({ ...SELLER, accountant: undefined, vat: "none" })).toEqual([]);
  });
});

describe("the sum in words, as an invoice states it", () => {
  it("roubles in words agreeing with the number, kopecks in figures", () => {
    expect([1, 2, 5, 11, 21, 1_000, 2_500, 15_000, 101_000.5, 1_234_567.89, 0].map(rublesInWords)).toEqual([
      "Один рубль 00 копеек", "Два рубля 00 копеек", "Пять рублей 00 копеек", "Одиннадцать рублей 00 копеек", "Двадцать один рубль 00 копеек",
      "Одна тысяча рублей 00 копеек", "Две тысячи пятьсот рублей 00 копеек", "Пятнадцать тысяч рублей 00 копеек", "Сто одна тысяча рублей 50 копеек",
      "Один миллион двести тридцать четыре тысячи пятьсот шестьдесят семь рублей 89 копеек", "Ноль рублей 00 копеек"]);
  });
});

describe("the VAT inside an amount, at Sila's tax system", () => {
  it("rate / (1 + rate), to the kopeck; none when exempt", () => {
    expect([vatIn(10_000), vatIn(10_000, "usn5"), vatIn(10_000, "usn7"), vatIn(10_000, "none"), vatIn(1_000)]).toEqual([1_803.28, 476.19, 654.21, 0, 180.33]);
  });
});

const at = (d: string) => `${d}T09:00:00.000Z`;
const BILLING: BillingEntry[] = ([
  { id: "СЧ-1", org: "imp", kind: "invoice", rub: 10_000, at: at("2026-11-02") },
  { id: "T-1", org: "imp", kind: "topup", rub: 10_000, at: at("2026-11-03"), invoice: "СЧ-1", order: "481" },
  { id: "C-1", org: "imp", kind: "charge", rub: 2_500, at: at("2026-11-04"), shipment: "SF-26/1" },
  { id: "СЧ-2", org: "imp", kind: "invoice", rub: 5_000, at: at("2026-11-29") },
  { id: "C-2", org: "imp", kind: "charge", rub: 1_000, at: "2026-11-30T22:00:00.000Z", shipment: "SF-26/2" },
  { id: "R-1", org: "imp", kind: "refund", rub: 500, at: at("2026-12-05"), order: "512" },
  { id: "СЧ-3", org: "other", kind: "invoice", rub: 1_000, at: at("2026-11-01") },
] as Omit<BillingEntry, "by">[]).map((e) => ({ ...e, by: "p" }));
const st = { billing: BILLING, orgs: { imp: { id: "imp", name: { en: "Volga Import", ru: "ООО «Волга Импорт»" }, ids: { customsCode: "7736207543" } } as unknown as Org }, finance: { sila: { on: true, seller: SELLER } } } as unknown as State;

describe("an importer's journal with Sila", () => {
  it("newest first, each entry with the balance after it: a top-up adds, a fee or a refund takes, an invoice only asks", () => {
    expect(journalOf(st, "imp").map((e) => [e.id, e.after])).toEqual([["R-1", 6_000], ["C-2", 6_500], ["СЧ-2", 7_500], ["C-1", 7_500], ["T-1", 10_000], ["СЧ-1", 0]]);
  });

  it("each entry says what it was: the invoice, the top-up by its invoice and payment order, the fee for its file, the refund", () => {
    expect(["СЧ-1", "T-1", "C-1", "R-1"].map((id) => renderBi(entryWords(BILLING.find((e) => e.id === id)!)).ru)).toEqual([
      "Выставлен счёт № СЧ-1", "Пополнение по счёту № СЧ-1, п/п № 481", "Плата за открытие досье SF-26/1", "Возврат остатка, п/п № 512"]);
  });

  it("invoices no recorded payment answers, oldest first", () => {
    expect(unpaidInvoices(st).map((e) => e.id)).toEqual(["СЧ-3", "СЧ-2"]);
    expect(unpaidInvoices(st, "imp").map((e) => e.id)).toEqual(["СЧ-2"]);
  });

  it("a month's files and fees, by Moscow's day", () => {
    // (22:00 UTC on 30 November is 1 December in Moscow)
    expect([feesInMonth(st, "imp", "2026-11"), feesInMonth(st, "imp", "2026-12")]).toEqual([{ files: 1, rub: 2_500 }, { files: 1, rub: 1_000 }]);
  });

  it("the month for the books, as CSV for Russian Excel and 1С: «;», a decimal comma, the ИНН as text", () => {
    expect(journalCsv(st, "2026-12").split("\r\n")).toEqual([
      "дата;компания;инн;вид;сумма;ндс;досье;счёт;платёжное поручение",
      `2026-12-01;ООО «Волга Импорт»;="7736207543";плата;1000,00;180,33;SF-26/2;;`,
      `2026-12-05;ООО «Волга Импорт»;="7736207543";возврат;500,00;;;;512`,
      ""]);
    // what was typed is never a formula in Excel or Calc (audit 14.12, SR-14)
    const typed = { ...st, orgs: { imp: { ...st.orgs.imp, name: { en: "x", ru: '=HYPERLINK("http://x","y")' }, ids: { customsCode: "@SUM(1)" } } } } as unknown as State;
    expect(journalCsv(typed, "2026-12").split("\r\n")[1]).toBe(`2026-12-01;"'=HYPERLINK(""http://x"",""y"")";'@SUM(1);плата;1000,00;180,33;SF-26/2;;`);
  });
});

describe("who keeps Sila's details and books", () => {
  it("Sila's main administrator and its finance staff, while on Sila's team; no one else at Sila or elsewhere (c8)", () => {
    const people = {
      chief: { id: "chief", org: "sila", admin: true }, money: { id: "money", org: "sila", finance: true }, staff: { id: "staff", org: "sila" },
      gone: { id: "gone", org: "sila", finance: true, left: "2026-12-01T00:00:00.000Z" }, imp: { id: "imp", org: "imp", admin: true, finance: true },
    } as unknown as State["people"];
    const orgs = { sila: { id: "sila", kind: "operator" }, imp: { id: "imp", kind: "trading" } } as unknown as State["orgs"];
    expect(["chief", "money", "staff", "gone", "imp"].map((p) => canManageFinances({ orgs, people }, { org: people[p].org, person: p })))
      .toEqual([true, true, false, false, false]);
  });
});

describe("the fee's switch and the payment purpose", () => {
  it("the fee is on only when Sila's administrator switched it on", () => {
    expect([feeOn(st), feeOn({ finance: { sila: { on: false } } }), feeOn({})]).toEqual([true, false, false]);
  });

  it("the purpose names the invoice and the VAT in it, or no VAT (762-П, реквизит 24)", () => {
    const inv = BILLING[0];
    expect(paymentPurpose(inv, SELLER).replace(/\s/g, " ")).toBe("Оплата по счёту № СЧ-1 от 02.11.2026: аванс за услуги платформы Sila. В т.ч. НДС 22 % — 1 803,28 ₽");
    expect(paymentPurpose(inv, { vat: "none" })).toBe("Оплата по счёту № СЧ-1 от 02.11.2026: аванс за услуги платформы Sila. Без НДС");
  });
});
