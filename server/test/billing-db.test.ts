import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { Pool } from "pg";
import { resetEnv, setEnv } from "@core/env";
import { setRates } from "@core/tariff";
import { execute, type Caller } from "../src/core/execute";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { loadScenario } from "../src/core/fixtures";
import { freshDb } from "./db";
import { withProducts } from "./products";

// Sila's fee at opening, on the database (decision В-41): switched on in «Финансы» and kept in its table, not the
// server's configuration; the journal's rows are written with the file, and two files opened at once on a balance for
// one are not both charged.

const AT = "2026-10-01T09:00:00.000Z";
const seat = (org: string, person: string, ws: "trade" | "admin" = "trade"): Caller => ({ kind: "seat", userId: "00000000-0000-0000-0000-000000000000", sessionId: "test", ws, actor: { org, person } });
const imp = seat("gorizont", "p-sokolova"), sila = seat("sila", "p-grigorieva", "admin");
const paid = (order: string) => ({ order, paidOn: "2026-10-01", rub: 3_000 });
const SELLER = {
  name: "ООО «Сила»", inn: "7701234507", kpp: "770101001", ogrn: "1027700123406", address: "г. Москва, ул. Тверская, д. 1",
  bik: "044525225", bank: "ПАО Сбербанк", account: "40702810938000012345", corrAccount: "30101810400000000225", head: "Генеральный директор Иванов И. И.", vat: "osn22",
};
const open = { mode: "rail", country: "CN", post: "moscow_rail", exporter: "ningbo", currency: "USD", incoterm: "CPT Moscow", codes: ["6109100000"], share: false, payment: "open", etd: "2026-10-05", eta: "2026-10-15", value: 10_000 };

describe("the fee at opening, on the database", () => {
  let pool: Pool, close: () => Promise<void>;
  beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
  beforeEach(async () => {
    if (close) await close();
    ({ pool, close } = await freshDb());
    resetEnv(); setEnv({ fabricate: false, now: () => Date.parse(AT) });
    setRates({ USD: 80 }, { date: "2026-10-01", source: "Bank of Russia" });
    await loadScenario(pool, "demo", { at: AT });
    await execute(pool, sila, "saveSeller", [SELLER], "s1");
    await execute(pool, sila, "setBilling", [true], "s2");
  });
  afterAll(async () => { await close?.(); });

  it("refuses with no balance, charges once with it, and records the top-up once", async () => {
    expect((await pool.query("select data->>'on' as on from finance where id = 'sila'")).rows).toEqual([{ on: "true" }]);
    await expect(execute(pool, imp, "createShipment", [withProducts(open)], "o1")).rejects.toMatchObject({ status: 409, refused: "no_balance" });
    const inv = (await execute(pool, imp, "requestInvoice", [3_000], "i1")).result as string;
    await execute(pool, sila, "recordTopUp", [inv, paid("PP-17")], "t1");
    await expect(execute(pool, sila, "recordTopUp", [inv, paid("PP-18")], "t2")).rejects.toMatchObject({ refused: "already_paid" });
    const id = (await execute(pool, imp, "createShipment", [withProducts(open)], "o2")).result as string;
    const { rows } = await pool.query("select kind, rub::float8 as rub, shipment from billing_ledger where org = 'gorizont' order by at, kind");
    expect(rows.filter((r) => r.kind === "charge")).toEqual([{ kind: "charge", rub: 2_500, shipment: id }]);
    expect(rows.filter((r) => r.kind === "topup")).toHaveLength(1);
  });

  it("charges one of two files opened at once on a balance for one", async () => {
    const inv = (await execute(pool, imp, "requestInvoice", [3_000], "i1")).result as string;
    await execute(pool, sila, "recordTopUp", [inv, paid("PP-17")], "t1");
    const out = await Promise.allSettled([execute(pool, imp, "createShipment", [withProducts(open)], "p1"), execute(pool, imp, "createShipment", [withProducts(open)], "p2")]);
    expect(out.filter((o) => o.status === "fulfilled")).toHaveLength(1);
    expect((await pool.query("select 1 from billing_ledger where kind = 'charge'")).rowCount).toBe(1);
  });
});
