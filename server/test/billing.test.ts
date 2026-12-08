import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { balanceOf } from "@core/payments";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import { setRates } from "@core/tariff";
import { OPERATOR } from "@core/gov";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// Sila's fee for opening a shipment file (decision В-41): one charge from the importer's balance when the file opens; none
// without the balance (the file isn't opened, nothing is written); a correction or a cancellation charges and returns
// nothing. The amounts by value are payments.test.ts's.

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" };
let st: State;
const admin = () => ({ org: OPERATOR, person: Object.values(st.people).find((p) => p.org === OPERATOR && p.admin && !p.left)!.id });
const open = (value?: number) => COMMANDS.createShipment(st, imp, { mode: "rail", country: "CN", post: "moscow_rail", exporter: "ningbo", currency: "USD", incoterm: "CPT Moscow",
  codes: ["6109100000"], share: false, payment: "open", etd: "2026-10-05", eta: "2026-10-15", ...(value ? { value } : {}) } as never) as string;
const topUp = (rub: number) => { const inv = COMMANDS.requestInvoice(st, imp, rub) as string; COMMANDS.recordTopUp(st, admin(), inv, "PP-1"); return inv; };

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, sandbox: true, now: () => Date.parse(AT), billing: true }); st = seed(AT); setRates({ USD: 80 }, { date: "2026-10-01", source: "Bank of Russia" }); });

describe("opening a file under billing", () => {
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
    expect(() => COMMANDS.recordTopUp(st, imp, inv, "PP-1")).toThrow(/Sila's administrator/);
    COMMANDS.recordTopUp(st, admin(), inv, "PP-1");
    expect(() => COMMANDS.recordTopUp(st, admin(), inv, "PP-2")).toThrow(/already/);
    expect(balanceOf(st, "gorizont")).toBe(5_000);
    const id = open(10_000);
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

  it("is free where billing is off", () => {
    setEnv({ billing: false });
    const id = open();
    expect(st.shipments.find((s) => s.id === id)!.fee).toBeUndefined();
    expect(st.billing ?? []).toHaveLength(0);
  });
});
