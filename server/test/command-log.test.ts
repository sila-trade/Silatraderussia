import { createHash } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Pool } from "pg";
import { resetEnv } from "@core/env";
import { storeBlob, sweepBlobs, useFilesKey } from "../src/core/blobs";
import { eraseOldCommands } from "../src/core/command-log";
import { execute, type Caller } from "../src/core/execute";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { loadScenario } from "../src/core/fixtures";
import { freshDb } from "./db";

// The command log keeps what each command carried and answered for its days (COMMAND_LOG_DAYS), then only its name,
// company, person, outcome and time; the uploads a command named are marked on the upload itself, so the uploads sweep
// never reads the log (QA AR-11).

const AT = "2026-10-01T09:00:00.000Z";
const USER = "00000000-0000-0000-0000-000000000000";
const sha = (b: Buffer) => createHash("sha256").update(b).digest("hex");
const seat: Caller = { kind: "seat", userId: USER, sessionId: "test", ws: "trade", actor: { org: "gorizont", person: "p-sokolova" } };
const supplier: Caller = { kind: "link", requestId: "REQ-ningbo", shipment: "SF-26-0412", actor: { org: "ningbo", person: "p-chen" } };
let pool: Pool, close: () => Promise<void>;
beforeAll(async () => {
  resetEnv();
  ({ pool, close } = await freshDb());
  installServerEnv();
  loadTariffFile(tariffPath());
  useFilesKey({ APP_SECRET: "x".repeat(40) });
  await loadScenario(pool, "demo", { at: AT });
});
afterAll(async () => { await close(); });

describe("the command log", () => {
  it("marks the uploads a command named: two days on, only those nobody named are swept", async () => {
    const named = Buffer.from("%PDF-1.7 a registration certificate"), never = Buffer.from("%PDF-1.7 uploaded and left");
    for (const b of [named, never]) await storeBlob(pool, sha(b), b, "application/pdf", `user:${USER}`);
    await execute(pool, seat, "addPaper", ["CR", { name: "cr.pdf", size: named.length, sha256: sha(named) }, { number: "1127746555122", issuingBody: "Federal Tax Service", validUntil: "2027-06-30T06:00:00.000Z" }], "cl-1");
    const mark = async (b: Buffer) => (await pool.query<{ named_at: string | null }>("select named_at from blobs where sha256 = $1", [sha(b)])).rows[0]?.named_at;
    expect(await mark(named)).toBeTruthy();
    expect(await mark(never)).toBeNull();
    // the document it became deleted, both two days old: the mark alone keeps the named one
    await pool.query("delete from docs where blob = $1 or data->'file'->>'sha256' = $1", [sha(named)]);
    await pool.query("update blobs set created_at = now() - interval '3 days' where sha256 = any($1)", [[sha(named), sha(never)]]);
    await sweepBlobs(pool);
    expect(await mark(named)).toBeTruthy();
    expect(await mark(never)).toBeUndefined();
  });

  it("keeps what a command carried for its days, then only its name, company, person, outcome and time; a refusal answers alike", async () => {
    await expect(execute(pool, supplier, "deleteShipment", ["SF-26-0412"], "cl-2")).rejects.toMatchObject({ refused: "not_importer" });
    const ids = [`${USER}:cl-1`, "link:REQ-ningbo:cl-2"];
    await pool.query("update commands set created_at = now() - interval '200 days' where id = any($1)", [ids]);
    expect(await eraseOldCommands(pool, 180)).toBe(2);
    const rows = (await pool.query("select id, name, org, person, status, args, result, erased_at from commands where id = any($1) order by id", [ids])).rows;
    expect(rows[0]).toMatchObject({ name: "addPaper", org: "gorizont", person: "p-sokolova", status: "changed", args: { erased: true }, result: null, erased_at: expect.any(String) });
    expect(rows[1]).toMatchObject({ name: "deleteShipment", org: "ningbo", status: "refused", args: { erased: true }, result: { code: "not_importer" } });
    await expect(execute(pool, supplier, "deleteShipment", ["SF-26-0412"], "cl-2")).rejects.toMatchObject({ refused: "not_importer" });
    // within its days, a command stays whole
    await execute(pool, seat, "sendMessage", ["tpartner", { en: "The invoice is in" }, "SF-26-0412"], "cl-3");
    expect(await eraseOldCommands(pool, 180)).toBe(0);
    expect((await pool.query("select args, erased_at from commands where id = $1", [`${USER}:cl-3`])).rows[0]).toEqual({ args: ["tpartner", { en: "The invoice is in" }, "SF-26-0412"], erased_at: null });
  });
});
