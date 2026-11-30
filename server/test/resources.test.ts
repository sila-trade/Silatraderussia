import net from "node:net";
import type { AddressInfo } from "node:net";
import zlib from "node:zlib";
import { PDFDocument } from "pdf-lib";
import sharp from "sharp";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";
import type { Pool } from "pg";
import { resetEnv } from "@core/env";
import { buildApp } from "../src/app";
import { loadConfig } from "../src/config";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { loadScenario } from "../src/core/fixtures";
import { allKcUsers, deleteKcUser } from "../src/auth/kc-admin";
import { pdfExpands } from "../src/lib/scan";
import { opsStatus } from "../src/ops/status";
import { browsers } from "./browser";
import { freshDb, lastSignCode } from "./db";

// What one caller can make the server hold: no file that takes the memory to read, nothing read before its sender is
// known, and limits well above any real day's work.

const PW = "fixture-password-2026";
let app: FastifyInstance, pool: Pool, close: () => Promise<void>;
const config = loadConfig();
const Browser = browsers(() => app, { password: PW, code: () => lastSignCode(pool) });

beforeAll(async () => {
  resetEnv();
  ({ pool, close } = await freshDb());
  installServerEnv();
  loadTariffFile(tariffPath());
  for (const u of await allKcUsers(config)) if (!u.username.startsWith("service-account-")) await deleteKcUser(config, u.id);
  await loadScenario(pool, "demo", { password: PW, config });
  app = await buildApp(config, pool);
});
afterAll(async () => { await app.close(); await close(); });

/** A PNG's signature and header declaring this size, with nothing behind it. */
const png = (w: number, h: number) => {
  const ihdr = Buffer.alloc(25);
  ihdr.writeUInt32BE(13, 0); ihdr.write("IHDR", 4, "latin1"); ihdr.writeUInt32BE(w, 8); ihdr.writeUInt32BE(h, 12); ihdr[16] = 8; ihdr[17] = 6;
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), ihdr, Buffer.from("IEND")]);
};
/** A PDF with one compressed part that grows a thousandfold. */
const bomb = () => {
  const z = zlib.deflateSync(Buffer.alloc(24 * 1024 * 1024));
  return Buffer.concat([Buffer.from(`%PDF-1.7\n1 0 obj\n<< /Length ${z.length} /Filter /FlateDecode >>\nstream\n`), z, Buffer.from("\nendstream\nendobj\n%%EOF\n")]);
};

describe("what one caller can make the server hold", () => {
  it("takes no image too large to read safely, and no PDF that grows past reason", async () => {
    const s = new Browser(); s.link = "t-0412";
    const big = await s.call("POST", "/api/blobs", png(20_000, 20_000), { "content-type": "image/png" });
    expect([big.statusCode, big.json().error]).toEqual([422, "image_too_large"]);
    expect(await pdfExpands(bomb())).toBe(true);
    const b = await s.call("POST", "/api/blobs", bomb(), { "content-type": "application/pdf" });
    expect([b.statusCode, b.json().error]).toEqual([422, "too_complex"]);
    // an ordinary PDF passes, and so does a part that grows well, within reason (12 MB from a few KB)
    expect(await pdfExpands(Buffer.from("%PDF-1.7\n% plain\n%%EOF\n"))).toBe(false);
    const z = zlib.deflateSync(Buffer.alloc(12 * 1024 * 1024));
    expect(await pdfExpands(Buffer.concat([Buffer.from(`%PDF-1.7\n1 0 obj\n<< /Length ${z.length} /Filter /FlateDecode >>\nstream\n`), z, Buffer.from("\nendstream\nendobj\n%%EOF\n")]))).toBe(false);
  });

  it("stops uploads short of a full database, so every other change still writes, and shows Sila's admin how full it is", async () => {
    const tight = { ...config, STORAGE_LIMIT_MB: 1 }, jobs = { anchoring: false, screening: false, benchmarks: false, screeningHours: 24 };
    const was = app; app = await buildApp(tight, pool);
    try {
      const s = new Browser(); s.link = "t-0412";
      const r = await s.call("POST", "/api/blobs", Buffer.from("%PDF-1.7\n% plain\n%%EOF\n"), { "content-type": "application/pdf" });
      expect([r.statusCode, r.json().error]).toEqual([507, "storage_full"]);
    } finally { await app.close(); app = was; }
    const full = (await opsStatus(pool, tight, jobs)).checks.find((c) => c.name === "storage")!;
    expect(full.ok).toBe(false);
    expect(full.detail).toMatchObject({ en: expect.stringMatching(/ of 1 MB \([\d,]+%\).*Full: uploads have stopped/), ru: expect.stringMatching(/ МБ из 1 МБ \([\d\u00a0\u202f ]+ %\).*Хранилище заполнено: загрузка остановлена/) });
    // with the plan's storage unknown, it says so, and the admin's figures stand
    const open = (await opsStatus(pool, config, jobs)).checks.find((c) => c.name === "storage")!;
    expect(open.ok).toBe(true);
    expect(open.detail.en).toMatch(/^\d+ MB; uploads \d+ MB in \d+ files; the plan's limit isn't set/);
    const s = new Browser(); s.link = "t-0412";
    expect((await s.call("POST", "/api/blobs", Buffer.from("%PDF-1.7\n% plain\n%%EOF\n"), { "content-type": "application/pdf" })).statusCode).toBe(201);
  });

  it("holds two of the largest uploads at once while they come in, and has the next wait a moment", async () => {
    const s = new Browser(); s.link = "t-0412";
    const photos = await Promise.all([60, 200].map(async (shade) => (await s.call("POST", "/api/blobs", await sharp({ create: { width: 120, height: 160, channels: 3, background: { r: shade, g: shade, b: shade } } }).jpeg().toBuffer(), { "content-type": "image/jpeg" })).json().sha256));
    await app.listen({ port: 0, host: "127.0.0.1" });
    const port = (app.server.address() as AddressInfo).port;
    // two uploads of the largest size on their way in, slowly: only their first bytes sent
    const slow = () => new Promise<net.Socket>((ok) => {
      const c = net.connect(port, "127.0.0.1", () => {
        c.write(`POST /api/blobs HTTP/1.1\r\nhost: localhost\r\ncontent-type: application/pdf\r\ncontent-length: ${25 * 1024 * 1024}\r\nx-sila-link: t-0412\r\n\r\n%PDF-1.7\n`);
        ok(c);
      });
    });
    const coming = [await slow(), await slow()];
    await new Promise((r) => setTimeout(r, 500));
    const pdf = Buffer.from("%PDF-1.7\n% one more\n%%EOF\n");
    const busy = await s.call("POST", "/api/blobs", pdf, { "content-type": "application/pdf" });
    expect([busy.statusCode, busy.json().error]).toEqual([503, "busy"]);
    // and photos joined into a PDF, held in the same room meanwhile
    const joining = await s.call("POST", "/api/blobs/pages", { pages: photos });
    expect([joining.statusCode, joining.json().error]).toEqual([503, "busy"]);
    // their senders gone, the room is free again
    for (const c of coming) c.destroy();
    await new Promise((r) => setTimeout(r, 500));
    expect((await s.call("POST", "/api/blobs", pdf, { "content-type": "application/pdf" })).statusCode).toBe(201);
    expect((await s.call("POST", "/api/blobs/pages", { pages: photos })).statusCode).toBe(201);
  });

  it("knows who uploads before it reads the file, and takes a file's bytes nowhere else", async () => {
    const anon = await app.inject({ method: "POST", url: "/api/blobs", payload: Buffer.alloc(1024), headers: { "content-type": "application/pdf" } });
    expect(anon.statusCode).toBe(401);
    const elsewhere = await app.inject({ method: "POST", url: "/api/auth/verify", payload: Buffer.alloc(1024), headers: { "content-type": "application/octet-stream" } });
    expect(elsewhere.statusCode).toBe(415);
  });

  it("takes a photo up to the standard 268 megapixels, shrinking a large one for the PDF without reading it whole", async () => {
    const s = new Browser(); s.link = "t-0412";
    // a 30-megapixel scan: taken, and joined into a PDF, shrunk on the way in
    const scan = await sharp({ create: { width: 6000, height: 5000, channels: 3, background: "#ffffff" } }).png().toBuffer();
    const up = await s.call("POST", "/api/blobs", scan, { "content-type": "image/png" });
    expect(up.statusCode, up.body).toBe(201);
    const joined = await s.call("POST", "/api/blobs/pages", { pages: [up.json().sha256, up.json().sha256] });
    expect(joined.statusCode, joined.body).toBe(201);
    const file = await s.call("GET", `/api/blobs/${joined.json().sha256}`);
    expect((await PDFDocument.load(file.rawPayload)).getPageCount()).toBe(2);
    // an interlaced PNG can't be read line by line: past 25 megapixels it is refused
    const interlaced = await sharp({ create: { width: 6000, height: 5000, channels: 3, background: "#fefefe" } }).png({ progressive: true }).toBuffer();
    const i = await s.call("POST", "/api/blobs", interlaced, { "content-type": "image/png" });
    expect([i.statusCode, i.json().error]).toEqual([422, "image_too_large"]);
    // a photo of a few KB, as a small page or a phone's preview: joined like any other
    const small = await Promise.all([90, 150].map(async (shade) => (await s.call("POST", "/api/blobs", await sharp({ create: { width: 120, height: 160, channels: 3, background: { r: shade, g: shade, b: shade } } }).jpeg().toBuffer(), { "content-type": "image/jpeg" })).json().sha256));
    const two = await s.call("POST", "/api/blobs/pages", { pages: small });
    expect(two.statusCode, two.body).toBe(201);
    // a "photo" that isn't one is refused, not a failure of the server
    const jpg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.from(`a photo ${Date.now()}`)]);
    const { sha256 } = (await s.call("POST", "/api/blobs", jpg, { "content-type": "image/jpeg" })).json();
    const bad = await s.call("POST", "/api/blobs/pages", { pages: [sha256, sha256] });
    expect([bad.statusCode, bad.json().error]).toEqual([422, "unreadable_image"]);
  });

  it("keeps a refused command's arguments by their fingerprint only", async () => {
    const imp = new Browser();
    await imp.login("e.sokolova@gorizont-trade.ru");
    const r = await imp.cmd("cancelShipment", ["SF-26-0361", "a reason that should not be kept"]);
    expect(r.statusCode).toBe(409);
    const row = (await pool.query<{ args: unknown }>("select args from commands where name = 'cancelShipment' and status = 'refused' order by created_at desc limit 1")).rows[0];
    expect(JSON.stringify(row.args)).not.toContain("a reason that should not be kept");
    expect(row.args).toMatchObject({ sha256: expect.stringMatching(/^[0-9a-f]{64}$/) });
  });
});
