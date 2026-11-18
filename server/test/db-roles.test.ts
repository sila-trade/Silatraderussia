import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Pool } from "pg";
import { connect } from "../src/db/client";
import { grantApp } from "../src/db/roles";
import { execute, parseArgs, type Caller } from "../src/core/execute";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { loadScenario } from "../src/core/fixtures";
import { buildBatch } from "../src/ledger/batch";
import { freshDb } from "./db";

// The app runs under its own login (security finding O1): it does its work, and it can't touch the schema or the
// append-only guards, which belong to the login the migrations run under (db/roles.ts).

const ROLE = "sila_app_test";
const PASSWORD = "sila-app-test-only";

describe("the app's own database login", () => {
  let owner: Pool, closeOwner: () => Promise<void>, app: Pool, closeApp: () => Promise<void>;
  const refused = async (sql: string) => {
    const e = await app.query(sql).then(() => null, (x: { code?: string }) => x);
    return e?.code;
  };

  beforeAll(async () => {
    ({ pool: owner, close: closeOwner } = await freshDb());
    installServerEnv();
    loadTariffFile(tariffPath());
    // (a role is the cluster's: one left by an earlier run goes first; its rights went with the schema freshDb dropped)
    await owner.query(`drop role if exists ${ROLE}`);
    await owner.query(`create role ${ROLE} login password '${PASSWORD}'`);
    await grantApp(owner, ROLE);
    const url = new URL(process.env.DATABASE_URL!);
    url.username = ROLE; url.password = PASSWORD;
    ({ pool: app, close: closeApp } = await connect(url.toString(), "pg", 3));
  });
  afterAll(async () => {
    await closeApp?.();
    for (const sql of [`revoke all on all tables in schema public from ${ROLE}`, `revoke all on all sequences in schema public from ${ROLE}`, `revoke all on schema public from ${ROLE}`, `drop role if exists ${ROLE}`]) await owner.query(sql);
    await closeOwner();
  });

  it("does the app's work: a scenario loaded, a command run, its ledger events batched", async () => {
    await loadScenario(app, "demo");
    const link: Caller = { kind: "link", requestId: "REQ-t", shipment: "SF-26-0412", actor: { org: "ningbo", person: "p-chen" } };
    const args = parseArgs("submitDocument", ["SF-26-0412", "INV", { name: "inv.pdf", size: 100, sha256: "d".repeat(64) }, "link", null, { number: "NB-INV-ROLE-1", currency: "USD", lines: [{ desc: { en: "LED lamps", ar: "مصابيح LED" }, hs: "940542000000", qty: 100, unit: "pcs", unitPrice: 2, value: 200, netKg: 0, grossKg: 0, packages: 0, origin: "CN" }] }], link).args;
    await execute(app, link, "submitDocument", args, "role-k1");
    expect((await app.query("select count(*)::int as n from audit")).rows[0].n).toBeGreaterThan(0);
    expect(await buildBatch(app)).toMatchObject({ n: 1 });
  });

  it("can't switch a guard off, drop it, or change the schema", async () => {
    // 42501: insufficient privilege (must be the table's owner, or have the right)
    for (const sql of [
      "alter table audit disable trigger user",
      "drop trigger audit_append_only on audit",
      "alter table signatures disable trigger signatures_kept",
      "create table someone_elses (a int)",
      "drop table shipments",
      "alter table shipments add column x int",
    ]) expect(await refused(sql), sql).toBe("42501");
  });

  it("can't remove or rewrite the evidence, by the guards and by its rights both", async () => {
    for (const sql of [
      "delete from audit",
      "update audit set at = now()",
      "truncate audit",
      "delete from ledger_events",
      "truncate ledger_events",
      "delete from ledger_batches",
      "truncate signatures",
      "truncate shipments",
    ]) expect(await refused(sql), sql).toBe("42501");
  });
});
