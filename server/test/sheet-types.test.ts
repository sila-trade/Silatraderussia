import { createHash } from "node:crypto";
import type { Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { pickerAccept, takesSheet } from "@core/catalog";
import { resetEnv } from "@core/env";
import { storeBlob, useFilesKey } from "../src/core/blobs";
import { execute, type Caller } from "../src/core/execute";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { loadScenario } from "../src/core/fixtures";
import { XLSX_MIME } from "../src/lib/xlsx";
import { freshDb } from "./db";
import { workbook } from "./xlsx-fixture";

// An Excel workbook is the file of an invoice, a packing list, a weight list or the contract's specification (В-43; the
// owner, 8 December); whatever else it is sent as is refused, by the file's bytes and not by what its sender says it is.

const USER = "00000000-0000-0000-0000-000000000000";
const seat: Caller = { kind: "seat", userId: USER, sessionId: "test", ws: "trade", actor: { org: "gorizont", person: "p-sokolova" } };
let pool: Pool, close: () => Promise<void>;
beforeAll(async () => {
  resetEnv();
  ({ pool, close } = await freshDb());
  installServerEnv();
  loadTariffFile(tariffPath());
  useFilesKey({ APP_SECRET: "x".repeat(40) });
  await loadScenario(pool, "demo", { at: "2026-10-01T09:00:00.000Z" });
});
afterAll(async () => { await close(); });

describe("a workbook as a document's file", () => {
  it("is taken for the invoice, the packing list, the weight list and the contract, and the file picker offers it there only", () => {
    expect((["INV", "PROFORMA", "PL", "WEIGHT", "CONTRACT", "CMR", "COO", "CR", ""] as const).map((t) => takesSheet(t))).toEqual([true, true, true, true, true, false, false, false, false]);
    expect([pickerAccept("PL").includes(".xlsx"), pickerAccept("PL").includes(".xls,"), pickerAccept("CMR")]).toEqual([true, true, ".pdf,image/*"]);
  });

  it("is refused for a document that is no invoice, packing list or weight list", async () => {
    const book = workbook([["Registration no.", "CR-555123"]]);
    const sha256 = createHash("sha256").update(book).digest("hex");
    await storeBlob(pool, sha256, book, XLSX_MIME, `user:${USER}`);
    await expect(execute(pool, seat, "addPaper", ["CR", { name: "cr.xlsx", size: book.length, sha256 }, { number: "1127746555122", issuingBody: "Federal Tax Service", validUntil: "2027-06-30T06:00:00.000Z" }], "sheet-1"))
      .rejects.toMatchObject({ status: 422, code: "sheet_not_here" });
  });
});
