import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Pool } from "pg";
import { resetEnv, setEnv } from "@core/env";
import type { Check, Shipment } from "@core/types";
import { execute, parseArgs, type Caller } from "../src/core/execute";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { loadScenario } from "../src/core/fixtures";
import { freshDb } from "./db";

// One paper on two files, on the server: each file's reuse check reads it as soon as the paper is on both, whichever file
// it reached first, and however its number was typed (QA DR-06, DR-07: an invoice sent to the newer file first read
// "only on this file" on both, until something else changed them or the server restarted).

const AT = "2026-10-01T09:00:00.000Z";
let pool: Pool, close: () => Promise<void>;
const seat = (org: string, person: string): Caller => ({ kind: "seat", userId: "00000000-0000-0000-0000-000000000000", sessionId: "test", ws: "trade", actor: { org, person } });
const link = (shipment: string, org: string, person: string): Caller => ({ kind: "link", requestId: `REQ-${org}`, shipment, actor: { org, person } });
const stored = async (id: string) => (await pool.query<{ data: Shipment }>("select data from shipments where id = $1", [id])).rows[0].data;
const dup = async (id: string) => (await stored(id)).checks.find((c: Check) => c.key === "duplicate");

beforeAll(async () => {
  resetEnv();
  ({ pool, close } = await freshDb());
  installServerEnv();
  loadTariffFile(tariffPath());
  setEnv({ fabricate: false });
  await loadScenario(pool, "demo", { at: AT });
});
afterAll(async () => { await close(); });

describe("a paper on two files, on the server", () => {
  it("flags both files once it is on both, the later file's copy going back, the number however typed", async () => {
    const open = async (k: string) => (await execute(pool, seat("gorizont", "p-sokolova"), "createShipment", [{ mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "FOB Ningbo", codes: ["9405420039"], share: false, payment: "open" }], k)).result as string;
    const first = await open("t1"), second = await open("t2");
    const send = async (id: string, number: string, k: string) => {
      const key = (await stored(id)).checklist.find((i) => i.type === "INV")!.key;
      // (as the server takes it in: its arguments read by the registry first)
      const by = link(id, "ningbo", "p-chen");
      await execute(pool, by, "submitDocument", parseArgs("submitDocument", [id, key, { name: "inv.pdf", size: 3 }, "link", undefined,
        { number, currency: "USD", payBank: "Bank of Ningbo", payBic: "BKNBCN2N", payAccount: "86011000000000001", lines: [{ desc: { en: "LED lamps" }, hs: "9405420039", qty: 100, unit: "pcs", unitPrice: 2, value: 200, netKg: 0, grossKg: 0, packages: 0, origin: "CN" }] }], by).args, k);
    };
    // the newer file first, then the older one, its number with a zero-width space and a Cyrillic «\u041E»
    await send(second, "ORD-516618", "t3");
    expect((await dup(second))?.state).toBe("pass");
    await send(first, "\u041ERD-\u200B516618", "t4");
    // (kept without the invisible character)
    expect((await pool.query("select number from docs where shipment = $1 and type = 'INV'", [first])).rows[0].number).toBe("\u041ERD-516618");
    expect(await dup(first)).toMatchObject({ state: "warn", detail: { en: `Invoice \u041ERD-516618 is also on file ${second}, opened after this one` } });
    // the newer file, untouched since, reads the reuse now: its copy goes back
    expect(await dup(second)).toMatchObject({ state: "fail", detail: { en: `Invoice ORD-516618 is also on file ${first}` } });
    expect((await stored(second)).checklist.find((i) => i.type === "INV")!.state).toBe("needs_correction");
  });
});
