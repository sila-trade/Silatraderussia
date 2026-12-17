import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { contractToRegister, unkForm } from "@core/engine";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import { setRates, setRatesByDay } from "@core/tariff";
import type { Doc, State } from "@core/types";
import { FORM } from "./form";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { withProducts } from "./products";

// The contract the bank registers (Инструкция Банка России № 181-И, п. 4.1, 4.3, 5.7, 5.7.4): from 3 million roubles, the
// amount at the rate of the day it was signed; a contract with no amount once its deliveries reach it, each invoice at the
// rate of its own day; and the unique number in the bank's form.
const AT = "2026-12-07T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" }, supplier = { org: "ningbo", person: "p-chen" };
let st: State, n = 0;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const actor = (org: string) => ({ org, person: Object.values(st.people).find((p) => p.org === org && !p.left)!.id });
const open = () => {
  const id = COMMANDS.createShipment(st, imp, withProducts({ mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CIF Saint Petersburg",
    codes: ["9405420039"], share: true, broker: "tpartner", payment: "open", billKind: "swb" })) as string;
  const s = file(id);
  if (s.awaitingBroker && s.brokerAskedAt) COMMANDS.acceptShipment(st, actor(s.awaitingBroker), id);
  COMMANDS.appointBroker(st, imp, file(id).broker!, true, id);
  return id;
};
const line = (value: number) => ({ desc: { en: "LED lamps" }, hs: "9405420039", qty: 100, unit: "pcs", unitPrice: value / 100, value, netKg: 900, grossKg: 1000, packages: 10, origin: "CN" });
/** a file with its invoice (dated `day`) and its contract (number, date, and an amount where given) */
const delivery = (invoiceUsd: number, day: string, contract: Record<string, unknown>) => {
  const id = open(), it = file(id).checklist.find((i) => i.type === "INV")!;
  FORM.submitDocument(st, supplier, id, it.key, { name: `inv${++n}.pdf`, size: 1000, sha256: `${n}`.padStart(64, "c") }, "link", undefined,
    { number: `INV-${n}`, date: day, currency: "USD", total: invoiceUsd, incoterm: "CIF Saint Petersburg", marks: "M", grossKg: 1000, packages: 10, lines: [line(invoiceUsd)] });
  const doc = `DOC-UNK-${++n}`;
  st.docs[doc] = { id: doc, type: "CONTRACT", number: "K-77", date: "2026-11-02", at: "2026-11-20T09:00:00.000Z", version: 1, fingerprint: "x", source: "link", currency: "USD", ...contract } as Doc;
  file(id).docs.push(doc);
  const row = file(id).checklist.find((i) => i.type === "CONTRACT" && !i.doc)!;
  row.doc = doc;
  return id;
};

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => {
  resetEnv(); setEnv({ fabricate: false, sandbox: true, now: () => Date.parse(AT) }); st = seed(AT);
  setRatesByDay({ "2026-11-02": { USD: 100 }, "2026-12-01": { USD: 80 }, "2026-12-02": { USD: 82 } }); setRates({ USD: 83 }, { date: "2026-12-07", source: "Bank of Russia" });
});

describe("the contract the bank registers", () => {
  it("with an amount: at the rate of its own day (USD 31,000 at 100 is 3.1 million, though today's 83 makes 2.57)", () => {
    const id = delivery(1000, "2026-12-01", { total: 31_000 });
    expect(contractToRegister(st, file(id))?.rub).toBe(3_100_000);
    expect(contractToRegister(st, file(delivery(1000, "2026-12-01", { total: 29_000 })))).toBeUndefined();
  });
  it("with no amount: the deliveries in Sila on its number and date add up, each at its invoice's day; said once, of the file that takes the sum across the threshold", () => {
    const a = delivery(15_000, "2026-12-01", {}), b = delivery(15_000, "2026-12-02", {}), c = delivery(10_000, "2026-12-02", {});
    expect(contractToRegister(st, file(a))).toBeUndefined();
    expect(contractToRegister(st, file(b))).toBeUndefined();
    // 15,000 × 80 + 15,000 × 82 + 10,000 × 82 = 3,250,000
    expect(contractToRegister(st, file(c))).toMatchObject({ rub: 3_250_000, running: true });
    const d = delivery(5_000, "2026-12-02", {});
    expect(contractToRegister(st, file(d))).toBeUndefined();
    // another contract number is another contract
    expect(contractToRegister(st, file(delivery(50_000, "2026-12-02", { number: "K-78" })))).toMatchObject({ rub: 4_100_000 });
  });
  it("takes a unique number in the bank's form only: a real month, not before the contract's, a sign of 1 to 3", () => {
    expect(unkForm("26120001/0077/0000/2/1")).toBe(true);
    expect(unkForm("26120001/0077/0001/7/1")).toBe(true);
    expect(unkForm("abc")).toBe(false);
    expect(unkForm("26130001/0077/0000/2/1")).toBe(false);
    expect(unkForm("26120001/0077/0000/2/4")).toBe(false);
    expect(unkForm("26110001/0077/0000/2/1", "2026-12-01")).toBe(false);
    expect(unkForm("26120001/0077/0000/2/1", "2026-12-01")).toBe(true);
  });
});
