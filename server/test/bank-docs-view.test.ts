import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Pool } from "pg";
import { docsWithBank } from "@core/bank";
import { resetEnv } from "@core/env";
import { onImporterSide } from "@core/policy";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { loadScenario } from "../src/core/fixtures";
import { projection } from "../src/core/projection";
import { freshDb } from "./db";
import { dbState } from "./state";

// A party that doesn't see the bank's records (the shipping agent, the line) is still told whether the documents are
// with the importer's bank (view.ts bankDocs): the server made that from the records the party sees, none, so it read
// "with the bank until the importer pays" after the bank had released them (R22b on Test, 6 November).

let pool: Pool, close: () => Promise<void>;
beforeAll(async () => {
  resetEnv();
  ({ pool, close } = await freshDb());
  installServerEnv();
  loadTariffFile(tariffPath());
  await loadScenario(pool, "demo");
});
afterAll(async () => { await close(); });

describe("where the documents stand, to a party that doesn't see the bank's records", () => {
  it("reads them released once the bank has released them, and still sees none of the bank's records", async () => {
    const all = await dbState(pool);
    // a credit's file, its documents through Severny Kapital Bank, and Nevsky Shipping Agency the shipping agent on it (not on the
    // importer's side, nor the bank)
    const s = all.shipments.find((x) => x.payment === "lc" && !!x.bank)!;
    expect(s, "a file under a credit").toBeDefined();
    const org = "gma";
    expect(onImporterSide(s, org)).toBe(false);
    await pool.query("update shipments set agent = $2, parties = array_append(parties, $2), data = jsonb_set(data, '{agent}', to_jsonb($2::text)) where id = $1", [s.id, org]);
    const viewer = { kind: "seat" as const, ws: "trade" as const, org, person: "p-gma" };
    // the bank released them to the importer: its set's last act
    const set = { id: "BDS-TEST-VIEW", shipment: s.id, org: s.exporter, to: s.bank!, docs: [], presentedAt: s.events[0]?.at ?? "2026-10-01T09:00:00.000Z", by: "p-test",
      acts: [{ kind: "released", at: "2026-10-02T09:00:00.000Z", by: "p-bank", ref: "BANK-REL-1" }] };
    await pool.query("insert into bank_sets (id, data, shipment, org) values ($1, $2, $3, $4)", [set.id, JSON.stringify(set), s.id, s.exporter]);
    const seen = await projection(pool, viewer);
    const mine = seen.shipments.find((x) => x.id === s.id)!;
    expect(mine, `${org} reads ${s.id}`).toBeDefined();
    expect(mine.bankDocs).toBe(false);
    expect(docsWithBank(seen, mine)).toBeUndefined();
    expect(seen.bankSets?.some((x) => x.shipment === s.id && x.org !== org && x.to !== org)).toBe(false);
  });
});
