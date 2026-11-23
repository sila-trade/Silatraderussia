import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Pool } from "pg";
import { resetEnv } from "@core/env";
import type { Ws } from "@core/types";
import { loadConfig } from "../src/config";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { execute, type Caller } from "../src/core/execute";
import { loadScenario } from "../src/core/fixtures";
import { checkLedger } from "../src/ledger/check";
import { removeCompanies } from "../src/ops/remove-companies";
import { freshDb } from "./db";
import { dbState } from "./state";
import { deltaHolds, everyone } from "./delta";

// Test companies taken out for good: what they brought in goes, another company's file waiting on one of them as its
// broker waits no more, anything else of another company that names one stops it, and the ledger still checks out.

let pool: Pool, close: () => Promise<void>;
const config = { ...loadConfig(), KEYCLOAK_URL: "" };
const seat = (ws: Ws, org: string, person: string): Caller => ({ kind: "seat", userId: "00000000-0000-0000-0000-000000000000", sessionId: "t", ws, actor: { org, person } });
const system: Caller = { kind: "system", actor: { org: "sila", person: "system" } };
let k = 0;
// (every step: each company's screen brought up to date from the files it changed is its screen read again; delta.ts)
const run = async (c: Caller, name: string, args: unknown[]) => deltaHolds(pool, await everyone(pool), () => execute(pool, c, name as never, args, `rc${k++}`));
const made = async (c: Caller, name: string, args: unknown[]) => (await run(c, name, args)).result;
const gorizont = seat("trade", "gorizont", "p-sokolova"), by = { org: "sila", person: "p-grigorieva" };
const n = async (sql: string, p: unknown[] = []) => Number((await pool.query<{ n: string }>(sql, p)).rows[0].n);
const FILE = { mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "FOB Ningbo", codes: ["9403301100"], share: false, payment: "open" };
let broker = "", waiting = "", importer = "";

beforeAll(async () => {
  resetEnv();
  ({ pool, close } = await freshDb());
  installServerEnv();
  loadTariffFile(tariffPath());
  await loadScenario(pool, "demo");
  // a made-up brokerage a real importer's file waits on, and a made-up importer with a file of its own
  waiting = await made(gorizont, "createShipment", [FILE]) as string;
  broker = await made(gorizont, "inviteBroker", ["Made-up Clearing Co.", "desk@madeup-clearing.example", waiting]) as string;
  const reg = { kind: "trading", name: "Made-up Trading Co.", cr: "CR-990001", city: "Russia", email: "info@madeup-trading.example", licence: "IL-990001", customsCode: "990001",
    person: { name: "Test Person", role: "Manager", email: "test@madeup-trading.example" } };
  const r = await made(system, "registerCompany", [reg]) as { org: string; person: string };
  importer = r.org;
});
afterAll(async () => { await close(); });

describe("removing test companies for good", () => {
  it("stops when another company's file names one of them, and changes nothing", async () => {
    const before = await n("select count(*) as n from orgs");
    const r = await removeCompanies(pool, config, { orgs: ["ningbo"], by });
    expect(r.anomalies.some((a) => a.startsWith("another company's file naming one"))).toBe(true);
    expect(await n("select count(*) as n from orgs")).toBe(before);
  });

  it("says first what would go", async () => {
    const r = await removeCompanies(pool, config, { orgs: [broker, importer], by, preview: true });
    expect(r.anomalies).toEqual([]);
    expect(r.orgs.map((o) => o.id).sort()).toEqual([broker, importer].sort());
    expect(r.released).toEqual([waiting]);
    expect((await dbState(pool)).shipments.find((s) => s.id === waiting)!.awaitingBroker).toBe(broker);
  });

  it("takes them out with what they brought in; the waiting file waits no more; the ledger checks out", async () => {
    const audit = await n("select count(*) as n from audit");
    const r = await removeCompanies(pool, config, { orgs: [broker, importer], by });
    expect(r.events).toBeGreaterThan(0);
    expect(await n("select count(*) as n from orgs where id = any($1)", [[broker, importer]])).toBe(0);
    expect(await n("select count(*) as n from people where org = any($1)", [[broker, importer]])).toBe(0);
    expect(await n("select count(*) as n from mandates where broker = $1 or importer = $2", [broker, importer])).toBe(0);
    const st = await dbState(pool);
    expect(st.shipments.find((s) => s.id === waiting)!.awaitingBroker).toBeUndefined();
    expect(st.orgs.gorizont).toBeDefined();
    expect(await n("select count(*) as n from audit")).toBe(audit);
    expect((await checkLedger(pool)).problems).toEqual([]);
  });

  it("Sila renames an officer it added; nobody else does", async () => {
    await run(seat("admin", "sila", "p-grigorieva"), "renamePersonAt", ["fts", "p-petrov", { en: "Customs officer 1", ar: "موظف الجمارك 1" }]);
    expect((await dbState(pool)).people["p-petrov"].name).toEqual({ en: "Customs officer 1", ar: "موظف الجمارك 1" });
    await expect(run(gorizont, "renamePersonAt", ["fts", "p-petrov", { en: "X", ar: "X" }])).rejects.toThrow();
  });
});
