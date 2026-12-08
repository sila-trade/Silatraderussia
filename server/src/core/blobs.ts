import { createCipheriv, createDecipheriv, createHash, hkdfSync, randomBytes } from "node:crypto";
import { Readable } from "node:stream";
import type { Pool, PoolClient } from "pg";
import { HttpError } from "./http-error";

// Files in Postgres: a row per file by its SHA-256, the bytes in chunks. Uploads go in through /api/blobs; Sila's own
// files (the PDFs it makes) through here; eBLs from other platforms through dcsa/.
//
// Every file is kept encrypted (AES-256-GCM) under a key of its own, made when the file is first kept. That key is kept
// on the file's row wrapped under Sila's files key (FILES_KEY, or one derived from APP_SECRET where none is set), which
// lives only in the environment: the database alone, or any copy of it, opens no document. Each chunk is bound to its
// file and its place, so chunks can't be swapped or reordered unnoticed. Files kept before this (`storage` 'pg') are
// read as they are until sealOldFiles encrypts them.

const CHUNK = 512 * 1024;
const SEALED = "pg-aes";

type Kek = { id: string; key: Buffer };
let current: Kek | null = null;
const known = new Map<string, Buffer>();

const kekOf = (key: Buffer): Kek => ({ id: createHash("sha256").update(key).digest("hex").slice(0, 12), key });
/** FILES_KEY: 32 bytes, as 64 hex characters or base64 */
export const parseFilesKey = (s: string) => {
  const b = /^[0-9a-f]{64}$/i.test(s) ? Buffer.from(s, "hex") : Buffer.from(s, "base64");
  if (b.length !== 32) throw new Error("FILES_KEY is 32 bytes: 64 hex characters, or base64");
  return b;
};

/**
 * The key files are kept under: FILES_KEY, or one derived from APP_SECRET. A key used before (FILES_KEY_PREVIOUS) still
 * opens what it wrapped, until rewrapFiles has moved those files to the current one; so does the key derived from the
 * APP_SECRET before a rotation (APP_SECRET_PREVIOUS: QA AR-02, a new APP_SECRET no longer locks every file away).
 */
export function useFilesKey(c: { FILES_KEY?: string; FILES_KEY_PREVIOUS?: string; APP_SECRET: string; APP_SECRET_PREVIOUS?: string }) {
  const derive = (s: string) => Buffer.from(hkdfSync("sha256", Buffer.from(s), Buffer.alloc(0), Buffer.from("sila:files"), 32));
  const derived = derive(c.APP_SECRET);
  current = kekOf(c.FILES_KEY ? parseFilesKey(c.FILES_KEY) : derived);
  known.clear();
  for (const k of [current.key, derived, ...(c.APP_SECRET_PREVIOUS ? [derive(c.APP_SECRET_PREVIOUS)] : []), ...(c.FILES_KEY_PREVIOUS ? [parseFilesKey(c.FILES_KEY_PREVIOUS)] : [])]) known.set(kekOf(k).id, k);
}

const need = () => { if (!current) throw new Error("the files key isn't set (useFilesKey)"); return current; };

/** A new file's own key, and the same wrapped under the files key, as kept on its row. */
function newFileKey() {
  const k = need(), dek = randomBytes(32), iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", k.key, iv);
  const body = Buffer.concat([c.update(dek), c.final()]);
  return { dek, wrapped: [k.id, iv.toString("base64url"), body.toString("base64url"), c.getAuthTag().toString("base64url")].join(".") };
}

function unwrap(wrapped: string): Buffer {
  const [id, iv, body, tag] = wrapped.split(".");
  const kek = known.get(id);
  if (!kek) throw new Error(`a file is kept under a key Sila doesn't hold (${id}): set FILES_KEY_PREVIOUS`);
  const d = createDecipheriv("aes-256-gcm", kek, Buffer.from(iv, "base64url"));
  d.setAuthTag(Buffer.from(tag, "base64url"));
  return Buffer.concat([d.update(Buffer.from(body, "base64url")), d.final()]);
}

// each chunk's nonce is its place in the file (a file's key encrypts nothing else); its file and place are what it
// authenticates besides its bytes
const nonce = (seq: number) => { const b = Buffer.alloc(12); b.writeUInt32BE(seq, 8); return b; };
const aad = (sha256: string, seq: number) => Buffer.from(`${sha256}:${seq}`);

function sealChunk(dek: Buffer, sha256: string, seq: number, plain: Buffer) {
  const c = createCipheriv("aes-256-gcm", dek, nonce(seq));
  c.setAAD(aad(sha256, seq));
  return Buffer.concat([c.update(plain), c.final(), c.getAuthTag()]);
}

function openChunk(dek: Buffer, sha256: string, seq: number, sealed: Buffer) {
  const d = createDecipheriv("aes-256-gcm", dek, nonce(seq));
  d.setAAD(aad(sha256, seq));
  d.setAuthTag(sealed.subarray(sealed.length - 16));
  return Buffer.concat([d.update(sealed.subarray(0, sealed.length - 16)), d.final()]);
}

type Meta = { mime: string; size: number; storage: string; key: string | null };
const metaOf = async (pool: Pool | PoolClient, sha256: string) =>
  (await pool.query<Meta>("select mime, size, storage, key from blobs where sha256 = $1", [sha256])).rows[0] ?? null;
/** How a file's chunks open: as they are, or under its own key. */
const opener = (sha256: string, m: Meta) => {
  if (m.storage !== SEALED) return (_: number, b: Buffer) => b;
  const dek = unwrap(m.key!);
  return (seq: number, b: Buffer) => openChunk(dek, sha256, seq, b);
};

/**
 * Keep a file's row and its bytes, encrypted, inside the caller's transaction; the same bytes kept before are kept once.
 * Returns whether this kept them (false: they were here already). Who kept them goes on `blob_uploads` (the caller).
 */
export async function keepBytes(q: PoolClient, sha256: string, bytes: Buffer, mime: string, by: string): Promise<boolean> {
  const k = newFileKey();
  const ins = await q.query("insert into blobs (sha256, size, mime, created_by, storage, key) values ($1, $2, $3, $4, $5, $6) on conflict (sha256) do nothing",
    [sha256, bytes.length, mime, by, SEALED, k.wrapped]);
  if (!ins.rowCount) return false;
  for (let i = 0, seq = 0; i < bytes.length; i += CHUNK, seq++) await q.query("insert into blob_chunks (sha256, seq, bytes) values ($1, $2, $3)", [sha256, seq, sealChunk(k.dek, sha256, seq, bytes.subarray(i, i + CHUNK))]);
  return true;
}

/** A file's bytes, or null when Sila doesn't hold it. */
export async function blobBytes(pool: Pool, sha256: string): Promise<Buffer | null> {
  return (await readBlob(pool, sha256))?.bytes ?? null;
}

/** A file's bytes and type, or null when Sila doesn't hold it. */
export async function readBlob(pool: Pool, sha256: string): Promise<{ bytes: Buffer; mime: string } | null> {
  const m = await metaOf(pool, sha256);
  if (!m) return null;
  const open = opener(sha256, m);
  const chunks = await pool.query<{ seq: number; bytes: Buffer }>("select seq, bytes from blob_chunks where sha256 = $1 order by seq", [sha256]);
  return { bytes: Buffer.concat(chunks.rows.map((r) => open(r.seq, r.bytes))), mime: m.mime };
}

/** A file's bytes as a stream, one stored chunk at a time: a download never holds a whole file in memory. */
export function blobStream(pool: Pool, sha256: string): Readable {
  return Readable.from((async function* () {
    const m = await metaOf(pool, sha256);
    if (!m) return;
    const open = opener(sha256, m);
    for (let seq = 0; ; seq++) {
      const r = await pool.query<{ bytes: Buffer }>("select bytes from blob_chunks where sha256 = $1 and seq = $2", [sha256, seq]);
      if (!r.rows[0]) return;
      yield open(seq, r.rows[0].bytes);
    }
  })());
}

/** what one uploader may keep in a day: far above a working day's documents, short of filling Sila's storage */
export const UPLOAD_BYTES = { seat: 2 * 1024 ** 3, link: 1024 ** 3 } as const;

/**
 * Keep what an uploader brings, the files (an upload, the pages of photos joined, the parts of a split PDF) within their day's
 * bytes, in one transaction: one uploader's files counted one at a time, so parallel ones can't all pass the budget, and the
 * same bytes again counted once. Refused with 429 `upload_budget` when they'd pass it. Whoever uploads the same bytes again
 * may name them too (the first uploader stays `created_by`).
 */
export async function keepWithinBudget(pool: Pool, by: string, kind: keyof typeof UPLOAD_BYTES, files: { sha256: string; bytes: Buffer; mime: string }[]) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("select pg_advisory_xact_lock(hashtext($1))", [by]);
    const shas = [...new Set(files.map((f) => f.sha256))];
    const used = Number((await client.query<{ n: string }>(
      "select coalesce(sum(b.size), 0) as n from blob_uploads u join blobs b using (sha256) where u.by = $1 and u.created_at > now() - interval '1 day' and u.sha256 <> all($2)", [by, shas])).rows[0].n);
    const asked = shas.reduce((n, sha) => n + files.find((f) => f.sha256 === sha)!.bytes.length, 0);
    if (used + asked > UPLOAD_BYTES[kind]) throw new HttpError(429, "upload_budget", "You have uploaded as much as Sila takes in a day. Try again tomorrow, or write to team@sila.example.");
    for (const f of files) {
      if (!(await keepBytes(client, f.sha256, f.bytes, f.mime, by))) {
        // the same bytes uploaded again by someone else: they may now name it too
        await client.query("update blobs set created_by = $2 where sha256 = $1 and created_by is distinct from $2 and not exists (select 1 from docs where blob = $1)", [f.sha256, by]);
      }
      await client.query("insert into blob_uploads (sha256, by) values ($1, $2) on conflict do nothing", [f.sha256, by]);
    }
    await client.query("COMMIT");
  } catch (e) { await client.query("ROLLBACK").catch(() => {}); throw e; } finally { client.release(); }
}

/** Keep a file Sila made; the same bytes again are kept once. */
export async function storeBlob(pool: Pool, sha256: string, bytes: Buffer, mime: string, by: string) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await keepBytes(client, sha256, bytes, mime, by);
    await client.query("insert into blob_uploads (sha256, by) values ($1, $2) on conflict do nothing", [sha256, by]);
    await client.query("COMMIT");
  } catch (e) { await client.query("ROLLBACK").catch(() => {}); throw e; } finally { client.release(); }
}

/**
 * Files kept before they were encrypted, encrypted now, up to `n` of them, each in its own transaction: their chunks
 * rewritten under a new key of their own. Returns how many; run until it returns 0.
 */
export async function sealOldFiles(pool: Pool, n = 20) {
  const old = (await pool.query<{ sha256: string }>("select sha256 from blobs where storage = 'pg' limit $1", [n])).rows;
  let done = 0;
  for (const { sha256 } of old) {
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      // (taken again under a lock: another instance may have just done it)
      const m = (await client.query<{ storage: string }>("select storage from blobs where sha256 = $1 for update", [sha256])).rows[0];
      if (m?.storage === "pg") {
        const k = newFileKey();
        const chunks = (await client.query<{ seq: number; bytes: Buffer }>("select seq, bytes from blob_chunks where sha256 = $1 order by seq", [sha256])).rows;
        for (const c of chunks) await client.query("update blob_chunks set bytes = $3 where sha256 = $1 and seq = $2", [sha256, c.seq, sealChunk(k.dek, sha256, c.seq, c.bytes)]);
        await client.query("update blobs set storage = $2, key = $3 where sha256 = $1", [sha256, SEALED, k.wrapped]);
        done++;
      }
      await client.query("COMMIT");
    } catch (e) { await client.query("ROLLBACK").catch(() => {}); throw e; } finally { client.release(); }
  }
  return done;
}

/**
 * Files whose key is wrapped under an earlier files key, wrapped again under the current one, up to `n`: rotating the
 * files key rewrites only these short rows, never the files. Returns how many; run until it returns 0.
 */
export async function rewrapFiles(pool: Pool, n = 200) {
  const k = need();
  const rows = (await pool.query<{ sha256: string; key: string }>("select sha256, key from blobs where storage = $1 and split_part(key, '.', 1) <> $2 limit $3", [SEALED, k.id, n])).rows;
  for (const r of rows) {
    const dek = unwrap(r.key), iv = randomBytes(12);
    const c = createCipheriv("aes-256-gcm", k.key, iv);
    const body = Buffer.concat([c.update(dek), c.final()]);
    await pool.query("update blobs set key = $2 where sha256 = $1 and key = $3", [r.sha256, [k.id, iv.toString("base64url"), body.toString("base64url"), c.getAuthTag().toString("base64url")].join("."), r.key]);
  }
  return rows.length;
}

/**
 * Uploads nobody ever named, two days on: a file becomes a document only through a command that names it, so one no
 * document holds and no command named is gone (Sila's own PDFs and what partner platforms sent are not uploads). A
 * command marks what it named on the upload (`named_at`, core/execute.ts): the log's arguments are erased past their
 * days, so the sweep never reads them (QA AR-11).
 */
export async function sweepBlobs(pool: Pool) {
  await pool.query(`
    with gone as (
      select b.sha256 from blobs b
       where b.created_by ~ '^(user|link):' and b.created_at < now() - interval '2 days'
         and not exists (select 1 from docs d where d.blob = b.sha256 or d.data->'file'->>'sha256' = b.sha256)
         and b.named_at is null
       limit 200),
    c as (delete from blob_chunks where sha256 in (select sha256 from gone)),
    u as (delete from blob_uploads where sha256 in (select sha256 from gone))
    delete from blobs where sha256 in (select sha256 from gone)`);
}
