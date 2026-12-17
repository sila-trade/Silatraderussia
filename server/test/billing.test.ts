import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { balanceOf } from "@core/payments";
import { canSeeBalance } from "@core/policy";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import { setRates } from "@core/tariff";
import { OPERATOR } from "@core/gov";
import type { State } from "@core/types";
import type { Seller } from "@core/finance";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { withProducts } from "./products";

// Sila's fee for opening a shipment file (decision В-41): switched on by Sila's administrator in «Финансы» once Sila's
// details are whole; one charge from the importer's balance when the file opens, at the fee the wizard showed; none
// without the balance (the file isn't opened, nothing is written); a correction or a cancellation charges and returns
// nothing; a payment credited as the statement shows it, a refund at most the balance. The amounts by value are
// payments.test.ts's; the details' checks finance.test.ts's.

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" };
let st: State;
const admin = () => ({ org: OPERATOR, person: Object.values(st.people).find((p) => p.org === OPERATOR && p.admin && !p.left)!.id });
const open = (value?: number, fee?: number) => COMMANDS.createShipment(st, imp, withProducts({ mode: "rail", country: "CN", post: "moscow_rail", exporter: "ningbo", currency: "USD", incoterm: "CPT Moscow",
  codes: ["6109100000"], share: false, payment: "open", etd: "2026-10-05", eta: "2026-10-15", ...(value ? { value } : {}), ...(fee !== undefined ? { fee } : {}) }) as never) as string;
const paid = (rub: number, order = "PP-1") => ({ order, paidOn: "2026-10-01", rub });
const topUp = (rub: number) => { const inv = COMMANDS.requestInvoice(st, imp, rub) as string; COMMANDS.recordTopUp(st, admin(), inv, paid(rub)); return inv; };
const SELLER: Seller = {
  name: "ООО «Сила»", inn: "7701234507", kpp: "770101001", ogrn: "1027700123406", address: "г. Москва, ул. Тверская, д. 1",
  bik: "044525225", bank: "ПАО Сбербанк", account: "40702810938000012345", corrAccount: "30101810400000000225", head: "Генеральный директор Иванов И. И.", vat: "osn22",
};

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => {
  resetEnv(); setEnv({ fabricate: false, sandbox: true, now: () => Date.parse(AT) }); st = seed(AT); setRates({ USD: 80 }, { date: "2026-10-01", source: "Bank of Russia" });
  COMMANDS.saveSeller(st, admin(), SELLER); COMMANDS.setBilling(st, admin(), true);
});

describe("switching the fee on («Финансы»)", () => {
  it("only Sila's administrator, only with Sila's details whole; off again keeps the journal", () => {
    st = seed(AT);
    expect(() => COMMANDS.setBilling(st, admin(), true)).toThrow(/details/);
    expect(() => COMMANDS.saveSeller(st, admin(), { ...SELLER, account: "40702810038000012345" })).toThrow(/Settlement account/);
    expect(() => COMMANDS.saveSeller(st, imp, SELLER)).toThrow(/can't take this step/);
    // (no invoice without Sila's details)
    expect(() => COMMANDS.requestInvoice(st, imp, 1_000)).toThrow(/isn't issuing invoices/);
    COMMANDS.saveSeller(st, admin(), SELLER);
    expect(() => COMMANDS.setBilling(st, imp, true)).toThrow(/can't take this step/);
    COMMANDS.setBilling(st, admin(), true);
    expect(st.finance?.sila).toMatchObject({ on: true, by: admin().person, seller: SELLER });
    topUp(5_000);
    COMMANDS.setBilling(st, admin(), false);
    expect([st.finance?.sila.on, balanceOf(st, "gorizont")]).toEqual([false, 5_000]);
  });
  it("the balance and invoices show to an importer's own people while the fee is on, or once it has a journal; to no one else", () => {
    const sees = (org: string, person: string) => canSeeBalance(st, { org, person });
    expect([sees("gorizont", "p-sokolova"), sees("gorizont", "p-slebedev"), sees("ningbo", "p-chen"), sees("tpartner", "p-orlov"), sees(OPERATOR, admin().person)])
      .toEqual([true, false, false, false, false]);
    topUp(5_000);
    COMMANDS.setBilling(st, admin(), false);
    // (off again: the importer with a journal still sees it, one without doesn't)
    expect([sees("gorizont", "p-volkov"), sees("dalprodukt", "p-slebedev")]).toEqual([true, false]);
  });
});

describe("opening a file with the fee on", () => {
  it("is refused with no balance or no value, and writes nothing", () => {
    expect(() => open(10_000)).toThrow(/Top up the balance/);
    topUp(1_000);
    expect(() => open()).toThrow(/approximate value/);
    // 10 000 USD at 80 = 800 000 ₽: the 2 500 ₽ band, the 1 000 ₽ balance doesn't cover it
    const after = JSON.stringify(st.shipments);
    expect(() => open(10_000)).toThrow(/Top up the balance/);
    expect(JSON.stringify(st.shipments)).toBe(after);
    expect(st.shipments.every((s) => !s.fee)).toBe(true);
  });

  it("charges once, by the rate of the day, and only the administrator tops up and only Sila records it", () => {
    expect(() => COMMANDS.requestInvoice(st, { org: "ningbo", person: "x" }, 1000)).toThrow();
    const inv = COMMANDS.requestInvoice(st, imp, 5_000) as string;
    expect(balanceOf(st, "gorizont")).toBe(0);
    expect(() => COMMANDS.recordTopUp(st, imp, inv, paid(5_000))).toThrow(/can't take this step/);
    COMMANDS.recordTopUp(st, admin(), inv, paid(5_000));
    expect(() => COMMANDS.recordTopUp(st, admin(), inv, paid(5_000, "PP-2"))).toThrow(/already/);
    expect(balanceOf(st, "gorizont")).toBe(5_000);
    // (the invoice keeps Sila's details as issued)
    expect(st.billing!.find((e) => e.id === inv)!.seller).toEqual(SELLER);
    // (the fee the wizard showed: one changed since is shown again first)
    expect(() => open(10_000, 1_500)).toThrow(/now RUB 2,500/);
    const id = open(10_000, 2_500);
    expect(st.shipments.find((s) => s.id === id)!.fee).toMatchObject({ rub: 2_500, valueRub: 800_000, rate: 80 });
    expect(balanceOf(st, "gorizont")).toBe(2_500);
    expect(st.billing!.filter((e) => e.kind === "charge")).toHaveLength(1);
  });

  it("is not changed or returned by a correction or a cancellation", () => {
    topUp(5_000);
    const id = open(10_000);
    const ledger = JSON.stringify(st.billing), fee = JSON.stringify(st.shipments.find((s) => s.id === id)!.fee);
    COMMANDS.correctDetails(st, imp, id, { payment: "advance" } as never);
    COMMANDS.cancelShipment(st, imp, id, "ordered by mistake");
    expect(JSON.stringify(st.billing)).toBe(ledger);
    expect(JSON.stringify(st.shipments.find((s) => s.id === id)!.fee)).toBe(fee);
    expect(balanceOf(st, "gorizont")).toBe(2_500);
  });

  it("is free where the fee is off", () => {
    COMMANDS.setBilling(st, admin(), false);
    const id = open();
    expect(st.shipments.find((s) => s.id === id)!.fee).toBeUndefined();
    expect(st.billing ?? []).toHaveLength(0);
  });
});

describe("a payment and a refund, as the bank's statement shows them", () => {
  it("credits what was paid, to the kopeck, and tells the importer by e-mail", () => {
    const inv = COMMANDS.requestInvoice(st, imp, 5_000) as string;
    expect(() => COMMANDS.recordTopUp(st, admin(), inv, { ...paid(5_000), paidOn: "2026-10-02" })).toThrow(/not after today/);
    expect(() => COMMANDS.recordTopUp(st, admin(), inv, { ...paid(5_000), payerInn: "77012345" })).toThrow(/10 or 12 digits/);
    COMMANDS.recordTopUp(st, admin(), inv, { ...paid(4_999.5), payerInn: "7736207543" });
    expect(balanceOf(st, "gorizont")).toBe(4_999.5);
    const told = st.notices.find((n) => n.org === "gorizont" && n.href === "/trade/balance");
    expect([told?.title.ru?.replace(/\s/g, " "), st.mails.some((m) => m.to === "gorizont" && m.kind === "balance")]).toEqual(["Баланс пополнен на 4 999,50 ₽", true]);
  });

  it("a refund at most the balance, by Sila's administrator", () => {
    topUp(5_000);
    expect(() => COMMANDS.recordRefund(st, imp, "gorizont", paid(5_000, "R-1"))).toThrow(/can't take this step/);
    expect(() => COMMANDS.recordRefund(st, admin(), "gorizont", paid(5_000.01, "R-1"))).toThrow(/more than what is left/);
    COMMANDS.recordRefund(st, admin(), "gorizont", paid(5_000, "R-1"));
    expect(balanceOf(st, "gorizont")).toBe(0);
  });
});
