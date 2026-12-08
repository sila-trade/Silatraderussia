import { createHash, randomBytes } from "node:crypto";
import type { Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { resetEnv } from "@core/env";
import { sweepRateLimits } from "../../src/auth/ratelimit";
import { sweepSessions } from "../../src/auth/sessions";
import { sweepSignatures } from "../../src/auth/signing";
import { loadConfig } from "../../src/config";
import { storeBlob, sweepBlobs, useFilesKey } from "../../src/core/blobs";
import { sweepClosedFiles } from "../../src/core/closed-files";
import { eraseOldCommands } from "../../src/core/command-log";
import { installServerEnv, loadTariffFile, tariffPath } from "../../src/core/env";
import { loadScenario } from "../../src/core/fixtures";
import { sweepMail } from "../../src/mail/outbox";
import { freshDb } from "../db";

// A6-08: the privacy policy (web/src/lib/legal.ts, /privacy/) says uploaded content is kept "for the period that trade
// and customs records must be kept … then deleted", and isms/privacy.md sets that period at 5 years after the file
// closes. No job deletes a closed file, its documents or their files: every sweep main.ts runs leaves a file closed
// six years ago whole (152-ФЗ ст. 5 ч. 7, ст. 21 ч. 4).

let pool: Pool, close: () => Promise<void>;
beforeAll(async () => {
  resetEnv();
  ({ pool, close } = await freshDb());
  installServerEnv();
  loadTariffFile(tariffPath());
  await loadScenario(pool, "demo");
});
afterAll(async () => { await close(); });

describe("A6-08: a file closed past its records period is deleted", () => {
  it("leaves nothing of a file declared and closed six years ago after every sweep", async () => {
    const id = (await pool.query<{ id: string }>("select id from shipments where decl_state = 'approved' order by id limit 1")).rows[0].id;
    // one of its documents with the file a person uploaded for it
    useFilesKey(loadConfig());
    const bytes = Buffer.concat([Buffer.from("%PDF-1.4\n"), randomBytes(4096)]), sha = createHash("sha256").update(bytes).digest("hex");
    await storeBlob(pool, sha, bytes, "application/pdf", "user:00000000-0000-4000-8000-000000000a68");
    await pool.query("update docs set blob = $2 where id = (select id from docs where shipment = $1 order by id limit 1)", [id, sha]);
    // the file declared and last touched six years ago, its documents and their files with it
    await pool.query("update shipments set opened_at = now() - interval '6 years 2 months', updated_at = now() - interval '6 years', created_at = now() - interval '6 years 2 months' where id = $1", [id]);
    await pool.query("update docs set created_at = now() - interval '6 years 1 month', updated_at = now() - interval '6 years' where shipment = $1", [id]);
    await pool.query("update blobs set created_at = now() - interval '6 years 1 month' where sha256 in (select blob from docs where shipment = $1)", [id]);
    // every sweep the server runs (main.ts), as many times as it likes
    for (let i = 0; i < 3; i++) {
      for (const f of [sweepSessions, sweepRateLimits, sweepMail, sweepSignatures, sweepBlobs]) await f(pool);
      await eraseOldCommands(pool, loadConfig().COMMAND_LOG_DAYS);
      await sweepClosedFiles(pool, loadConfig().TRADE_RECORDS_YEARS);
    }
    const left = (await pool.query<{ files: string; docs: string; blobs: string }>(`select
      (select count(*) from shipments where id = $1) as files,
      (select count(*) from docs where shipment = $1) as docs,
      (select count(*) from blobs where sha256 in (select blob from docs where shipment = $1)) as blobs`, [id])).rows[0];
    console.log(`A6-08: file ${id}, closed six years ago: ${left.files} file row, ${left.docs} documents, ${left.blobs} stored files still kept`);
    expect(Number(left.files) + Number(left.docs) + Number(left.blobs)).toBe(0);
  });
});
