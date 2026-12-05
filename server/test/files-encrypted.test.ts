import { createHash, randomBytes } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Pool } from "pg";
import { blobBytes, blobStream, readBlob, rewrapFiles, sealOldFiles, storeBlob, useFilesKey } from "../src/core/blobs";
import { freshDb } from "./db";

// Every file is kept encrypted under a key of its own, wrapped under Sila's files key: the database alone opens no
// document, a chunk changed or moved is refused, files kept before are encrypted in place, and a new files key takes
// over by rewrapping the keys alone.

const SECRET = "x".repeat(40);
const sha = (b: Buffer) => createHash("sha256").update(b).digest("hex");
let pool: Pool, close: () => Promise<void>;
beforeAll(async () => { ({ pool, close } = await freshDb()); useFilesKey({ APP_SECRET: SECRET }); });
afterAll(async () => { useFilesKey({ APP_SECRET: SECRET }); await close(); });

const stored = async (h: string) => (await pool.query<{ seq: number; bytes: Buffer }>("select seq, bytes from blob_chunks where sha256 = $1 order by seq", [h])).rows;
const streamed = async (h: string) => { const parts: Buffer[] = []; for await (const c of blobStream(pool, h)) parts.push(c as Buffer); return Buffer.concat(parts); };

describe("files kept encrypted", () => {
  it("keeps none of a file's bytes as they are, and gives them back whole, read or streamed", async () => {
    // (over two chunks, with a phrase that must not be found in what is kept)
    const plain = Buffer.concat([Buffer.from("%PDF-1.7\nINVOICE NB-INV-26-0091 Gulf Trading\n"), randomBytes(700 * 1024)]);
    const h = sha(plain);
    await storeBlob(pool, h, plain, "application/pdf", "user:a");
    const row = (await pool.query<{ storage: string; key: string }>("select storage, key from blobs where sha256 = $1", [h])).rows[0];
    expect(row.storage).toBe("pg-aes");
    expect(row.key.split(".")).toHaveLength(4);
    const chunks = await stored(h);
    expect(chunks).toHaveLength(2);
    const kept = Buffer.concat(chunks.map((c) => c.bytes));
    expect(kept.includes(Buffer.from("NB-INV-26-0091"))).toBe(false);
    expect(kept.includes(plain.subarray(100, 132))).toBe(false);
    expect((await readBlob(pool, h))!.bytes.equals(plain)).toBe(true);
    expect((await streamed(h)).equals(plain)).toBe(true);
    expect((await blobBytes(pool, h))!.equals(plain)).toBe(true);
  });

  it("the same bytes from two uploaders are kept once, under one key", async () => {
    const plain = Buffer.from("%PDF-1.7\nsame bytes\n");
    const h = sha(plain);
    await storeBlob(pool, h, plain, "application/pdf", "user:a");
    const key = (await pool.query<{ key: string }>("select key from blobs where sha256 = $1", [h])).rows[0].key;
    await storeBlob(pool, h, plain, "application/pdf", "link:b");
    expect((await pool.query<{ key: string }>("select key from blobs where sha256 = $1", [h])).rows[0].key).toBe(key);
    expect((await pool.query("select by from blob_uploads where sha256 = $1 order by by", [h])).rows.map((r) => r.by)).toEqual(["link:b", "user:a"]);
    expect((await readBlob(pool, h))!.bytes.equals(plain)).toBe(true);
  });

  it("refuses a chunk changed, or swapped between files", async () => {
    const a = Buffer.from("%PDF-1.7\nfile a\n"), b = Buffer.from("%PDF-1.7\nfile b\n");
    await storeBlob(pool, sha(a), a, "application/pdf", "user:a");
    await storeBlob(pool, sha(b), b, "application/pdf", "user:a");
    const [ca] = await stored(sha(a));
    const changed = Buffer.from(ca.bytes); changed[3] ^= 1;
    await pool.query("update blob_chunks set bytes = $2 where sha256 = $1 and seq = 0", [sha(a), changed]);
    await expect(readBlob(pool, sha(a))).rejects.toThrow();
    // b's own chunk under a's row: authenticated as b's, so a's key refuses it
    const [cb] = await stored(sha(b));
    await pool.query("update blob_chunks set bytes = $2 where sha256 = $1 and seq = 0", [sha(a), cb.bytes]);
    await expect(readBlob(pool, sha(a))).rejects.toThrow();
  });

  it("encrypts a file kept before, in place, and reads it the same before and after", async () => {
    const plain = Buffer.from("%PDF-1.7\nkept before encryption\n");
    const h = sha(plain);
    await pool.query("insert into blobs (sha256, size, mime, created_by) values ($1, $2, 'application/pdf', 'user:old')", [h, plain.length]);
    await pool.query("insert into blob_chunks (sha256, seq, bytes) values ($1, 0, $2)", [h, plain]);
    expect((await readBlob(pool, h))!.bytes.equals(plain)).toBe(true);
    let n = 0, k;
    while ((k = await sealOldFiles(pool, 5)) > 0) n += k;
    expect(n).toBeGreaterThanOrEqual(1);
    expect((await pool.query("select storage from blobs where sha256 = $1", [h])).rows[0].storage).toBe("pg-aes");
    expect((await stored(h))[0].bytes.equals(plain)).toBe(false);
    expect((await readBlob(pool, h))!.bytes.equals(plain)).toBe(true);
    expect((await pool.query("select count(*)::int as n from blobs where storage = 'pg'")).rows[0].n).toBe(0);
  });

  it("a new files key takes over by rewrapping the keys; a key Sila doesn't hold opens nothing", async () => {
    const plain = Buffer.from("%PDF-1.7\nunder the first key\n");
    const h = sha(plain);
    await storeBlob(pool, h, plain, "application/pdf", "user:a");
    const first = randomBytes(32).toString("hex"), second = randomBytes(32).toString("base64");
    // the derived key wrapped it; FILES_KEY set: still read (the derived key is always known), then rewrapped
    useFilesKey({ APP_SECRET: SECRET, FILES_KEY: first });
    expect((await readBlob(pool, h))!.bytes.equals(plain)).toBe(true);
    while (await rewrapFiles(pool) > 0);
    const after = (await pool.query<{ key: string }>("select key from blobs where sha256 = $1", [h])).rows[0].key;
    // a second key, the first given as the previous one
    useFilesKey({ APP_SECRET: SECRET, FILES_KEY: second, FILES_KEY_PREVIOUS: first });
    expect((await readBlob(pool, h))!.bytes.equals(plain)).toBe(true);
    while (await rewrapFiles(pool) > 0);
    expect((await pool.query<{ key: string }>("select key from blobs where sha256 = $1", [h])).rows[0].key.split(".")[0]).not.toBe(after.split(".")[0]);
    // the first key gone, and the APP_SECRET changed: nothing wrapped under the first opens
    useFilesKey({ APP_SECRET: "y".repeat(40), FILES_KEY: second });
    expect((await readBlob(pool, h))!.bytes.equals(plain)).toBe(true);
    await pool.query("update blobs set key = $2 where sha256 = $1", [h, after]);
    await expect(readBlob(pool, h)).rejects.toThrow(/doesn't hold/);
  });

  it("a new APP_SECRET, the old one given as the previous, still opens every file and moves them over (QA AR-02)", async () => {
    // (the test before leaves a file under a key Sila no longer holds, which rewrapping would stop at)
    await pool.query("truncate blobs cascade");
    useFilesKey({ APP_SECRET: SECRET });
    const plain = Buffer.from("%PDF-1.7\nunder the old secret\n");
    const h = sha(plain);
    await storeBlob(pool, h, plain, "application/pdf", "user:a");
    useFilesKey({ APP_SECRET: "z".repeat(40), APP_SECRET_PREVIOUS: SECRET });
    expect((await readBlob(pool, h))!.bytes.equals(plain)).toBe(true);
    while (await rewrapFiles(pool) > 0);
    useFilesKey({ APP_SECRET: "z".repeat(40) });
    expect((await readBlob(pool, h))!.bytes.equals(plain)).toBe(true);
  });
});
