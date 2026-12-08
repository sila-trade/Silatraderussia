import { createHash } from "node:crypto";
import type { Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { keepWithinBudget, UPLOAD_BYTES, useFilesKey } from "../src/core/blobs";
import { freshDb } from "./db";

// What one uploader keeps in a day is one sum, whichever way the bytes come (an upload, photos joined into a PDF, the parts
// of a split one: routes/api.ts all call keepWithinBudget): past UPLOAD_BYTES the files are refused whole, 429 upload_budget,
// and the same bytes again count once. SECURITY.md: "a byte budget per uploader".

const sha = (b: Buffer) => createHash("sha256").update(b).digest("hex");
const file = (s: string) => { const bytes = Buffer.from(`%PDF-1.7\n${s}\n`); return { sha256: sha(bytes), bytes, mime: "application/pdf" }; };
let pool: Pool, close: () => Promise<void>;
beforeAll(async () => { ({ pool, close } = await freshDb()); useFilesKey({ APP_SECRET: "x".repeat(40) }); });
afterAll(async () => { await close(); });

describe("an uploader's day", () => {
  it("sums what each way of keeping brings, refuses a batch that passes it whole, counts the same bytes once, and gives a link less", async () => {
    // (the day's budget all but spent by an earlier upload)
    const by = "user:budget", spent = Buffer.alloc(8, 1);
    await pool.query("insert into blobs (sha256, size, mime, created_by, storage) values ($1, $2, 'application/pdf', $3, 'pg')", [sha(spent), UPLOAD_BYTES.seat - 100, by]);
    await pool.query("insert into blob_uploads (sha256, by) values ($1, $2)", [sha(spent), by]);
    const a = file("a"), b = file("b");
    await keepWithinBudget(pool, by, "seat", [a]);
    const room = 100 - a.bytes.length;
    // the parts of a split that together pass it: none is kept
    const big = (s: string) => { const f = file(s); return { ...f, bytes: Buffer.concat([f.bytes, Buffer.alloc(room, 0x20)]) }; };
    const parts = [big("p1"), big("p2")].map((f) => ({ ...f, sha256: sha(f.bytes) }));
    await expect(keepWithinBudget(pool, by, "seat", parts)).rejects.toMatchObject({ status: 429, code: "upload_budget" });
    expect((await pool.query("select 1 from blobs where sha256 = any($1)", [parts.map((p) => p.sha256)])).rowCount).toBe(0);
    // the same bytes again are no more
    await keepWithinBudget(pool, by, "seat", [a, a]);
    // one more passes it
    await keepWithinBudget(pool, by, "seat", [b]);
    await expect(keepWithinBudget(pool, by, "seat", [big("p3")].map((f) => ({ ...f, sha256: sha(f.bytes) })))).rejects.toMatchObject({ code: "upload_budget" });
    // a request link's budget is lower than a seat's
    const link = "link:r1";
    await pool.query("insert into blobs (sha256, size, mime, created_by, storage) values ($1, $2, 'application/pdf', $3, 'pg')", [sha(Buffer.alloc(9, 2)), UPLOAD_BYTES.link, link]);
    await pool.query("insert into blob_uploads (sha256, by) values ($1, $2)", [sha(Buffer.alloc(9, 2)), link]);
    await expect(keepWithinBudget(pool, link, "link", [file("c")])).rejects.toMatchObject({ code: "upload_budget" });
  });
});
