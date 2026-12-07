import crypto from "node:crypto";
import type { FastifyInstance } from "fastify";
import type { Pool } from "pg";
import { PDFDocument } from "pdf-lib";
import sharp from "sharp";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { resetEnv } from "@core/env";
import { buildApp } from "../../src/app";
import { createSession, csrfFor } from "../../src/auth/sessions";
import { loadConfig } from "../../src/config";
import { installServerEnv, loadTariffFile, tariffPath } from "../../src/core/env";
import { loadScenario } from "../../src/core/fixtures";
import { freshDb } from "../db";

// A6-01: a PDF's split (POST /api/blobs/split) keeps its parts outside the uploader's daily byte budget (routes/api.ts
// UPLOAD_BYTES), which POST /api/blobs enforces; and a PDF whose pages share one picture comes back from the split as
// 30 copies of that picture. SECURITY.md promises "a byte budget per uploader".

let pool: Pool, close: () => Promise<void>, app: FastifyInstance;
const config = { ...loadConfig(), LOG_LEVEL: "silent" as const };
let cookie = "", csrf = "", uploader = "";

beforeAll(async () => {
  resetEnv();
  ({ pool, close } = await freshDb());
  installServerEnv();
  loadTariffFile(tariffPath());
  await loadScenario(pool, "demo");
  app = await buildApp(config, pool);
  const user = (await pool.query<{ id: string }>("insert into users (email, name, email_verified_at) values ('a6-01@example.com', 'A6 01', now()) returning id")).rows[0].id;
  await pool.query("update people set user_id = $1 where id = 'p-sokolova'", [user]);
  const s = await createSession(pool, user, { mfaDone: true, person: "p-sokolova" });
  cookie = s.token; csrf = csrfFor(config.APP_SECRET, s.id); uploader = `user:${user}`;
});
afterAll(async () => { await app.close(); await close(); });

/** 30 pages that all draw one incompressible picture */
async function sharedPicturePdf() {
  const W = 1400, raw = crypto.randomBytes(W * W * 3);
  const jpg = await sharp(raw, { raw: { width: W, height: W, channels: 3 } }).jpeg({ quality: 90 }).toBuffer();
  const doc = await PDFDocument.create();
  const img = await doc.embedJpg(jpg);
  for (let i = 0; i < 30; i++) doc.addPage([595, 842]).drawImage(img, { x: 0, y: 0, width: 595, height: 842 });
  return Buffer.from(await doc.save());
}

describe("A6-01: a split stays within the uploader's daily byte budget", () => {
  it("refuses a split once the day's budget is spent, as an upload is refused", async () => {
    const pdf = await sharedPicturePdf();
    const up = await app.inject({ method: "POST", url: "/api/blobs", payload: pdf, headers: { "content-type": "application/pdf", "x-sila-csrf": csrf }, cookies: { sila_session: cookie } });
    expect(up.statusCode, up.body.slice(0, 200)).toBe(201);
    const source = up.json() as { sha256: string; size: number };

    // the day's budget (2 GB for a seat) spent: an upload is refused
    await pool.query("insert into blobs (sha256, size, mime, created_by, storage) values (repeat('e', 64), 2147483648, 'application/pdf', $1, 'pg')", [uploader]);
    await pool.query("insert into blob_uploads (sha256, by) values (repeat('e', 64), $1)", [uploader]);
    const again = await app.inject({ method: "POST", url: "/api/blobs", payload: Buffer.concat([pdf, Buffer.from("\n%a6")]), headers: { "content-type": "application/pdf", "x-sila-csrf": csrf }, cookies: { sila_session: cookie } });
    expect(again.statusCode).toBe(429);

    // the split of the PDF already held: 30 one-page parts
    const parts = Array.from({ length: 30 }, (_, i) => ({ from: i + 1, to: i + 1 }));
    const split = await app.inject({ method: "POST", url: "/api/blobs/split", payload: { sha256: source.sha256, parts }, headers: { "x-sila-csrf": csrf }, cookies: { sila_session: cookie } });
    const stored = ((split.json() as { parts?: { size: number }[] }).parts ?? []).reduce((n, p) => n + p.size, 0);
    // (today: 201, and the parts come to about 30 times the source)
    console.log(`A6-01: split ${split.statusCode}; source ${source.size} bytes, parts stored ${stored} bytes (x${(stored / source.size).toFixed(1)})`);
    expect(split.statusCode).toBe(429);
  });
});
