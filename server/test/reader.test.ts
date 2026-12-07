import { randomBytes, randomInt } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";
import type { Pool } from "pg";
import { PDFDocument, StandardFonts } from "pdf-lib";
import { resetEnv } from "@core/env";
import { buildApp } from "../src/app";
import { loadConfig } from "../src/config";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { loadScenario } from "../src/core/fixtures";
import { compare, prefill, scalarsOf, toolFor, type Reading } from "../src/reader/fields";
import { drainReads, stats, type ReaderCtx } from "../src/reader/reader";
import { allKcUsers, deleteKcUser } from "../src/auth/kc-admin";
import { browsers } from "./browser";
import { freshDb, lastSignCode } from "./db";
import { onePage } from "./one-page";

// The reader (research/21): it reads each document a sender states from an uploaded file in the background and is
// measured against what the sender signed; a type is read onto the form only after it clears the bar; the sender
// still confirms every field. The model here is a stand-in endpoint answering like Anthropic's Messages API.

const PW = "fixture-password-2026";
let app: FastifyInstance, pool: Pool, close: () => Promise<void>;
const config = loadConfig();
const quiet = { info: () => {}, warn: () => {} };
const asked: { url: string; body: any }[] = [];
let answer: (type: string) => Reading = () => ({});
/** what the model waits on before it answers: a slow reading */
let hold: Promise<void> = Promise.resolve();
/** Anthropic's Messages API, as the stand-in: it records what it was sent and answers with a filled tool. */
const stub = (async (url: string, init: RequestInit) => {
  const body = JSON.parse(String(init.body));
  asked.push({ url, body });
  await hold;
  const type = /This is an? (.+?)\./.exec(body.messages[0].content[1].text)?.[1] ?? "";
  return new Response(JSON.stringify({ model: "claude-test", content: [{ type: "tool_use", id: "t1", name: "record_fields", input: answer(type) }], usage: { input_tokens: 1200, output_tokens: 300 } }), { status: 200 });
}) as unknown as typeof fetch;
const reader: ReaderCtx = { engine: "claude", cfg: { apiKey: "test-key", model: "claude-test", baseUrl: "https://model.example", version: "v1" }, id: "claude:claude-test:v1", bar: 0.9, min: 2, checkBelow: 0.9, fetcher: stub };

beforeAll(async () => {
  resetEnv();
  ({ pool, close } = await freshDb());
  installServerEnv();
  loadTariffFile(tariffPath());
  for (const u of await allKcUsers(config)) if (!u.username.startsWith("service-account-")) await deleteKcUser(config, u.id);
  await loadScenario(pool, "demo", { password: PW, config });
  app = await buildApp(config, pool, undefined, null, reader);
});
afterAll(async () => { await app.close(); await close(); });

class Browser extends browsers(() => app, { password: PW, code: () => lastSignCode(pool) }) {
  async upload(bytes: Buffer) { return (await this.call("POST", "/api/blobs", bytes, { "content-type": "application/pdf" })).json() as { sha256: string; size: number }; }
  async signed(name: string, args: unknown[]) {
    const { id } = await this.begin(name, [], { name, args });
    if (this.link) await this.finish(id, { method: "code", name: "Chen Wei", code: (await lastSignCode(pool))! });
    else { await this.signIdp(id); await this.finish(id, { method: "idp" }); }
    return this.call("POST", `/api/commands/${name}`, { args, key: `k-${randomBytes(6).toString("hex")}`, signature: id });
  }
}
const pdf = (tag: string) => onePage(`${tag} ${randomBytes(4).toString("hex")}`);
const v = <T>(value: T, confidence = 0.97) => ({ value, confidence, page: 1 });

describe("what a reader reads", () => {
  it("asks only for the type's own fields, each with its confidence", () => {
    const t = toolFor("INV")!;
    // (the type's rows in the one table, doc-fields.ts: the form's fields and nothing else, its lines after them; the
    // invoice's issuer is its seller, which its form doesn't ask, D880)
    expect(Object.keys(t.input_schema.properties)).toEqual([...scalarsOf("INV"), "lines"]);
    // (and the goods' maker, which the Ministry of Health releases cosmetics on: manual run 5, D664)
    expect(Object.keys(t.input_schema.properties)).toContain("producerName");
    expect(Object.keys(t.input_schema.properties)).not.toContain("issuingBody");
    // an insurance certificate: its charges, and the voyage it covers and the day its cover takes effect
    expect(Object.keys(toolFor("INSCERT")!.input_schema.properties)).toEqual(["number", "date", "issuingBody", "currency", "total", "premium", "pol", "pod", "effective"]);
    expect(toolFor("NOTE")).toBeNull();
  });
  it("is compared field by field with what the sender stated, and marks what to check", () => {
    const r: Reading = { number: v("NB-PL-1"), packages: v(120, 0.7), grossKg: v(2460.5), lines: [{ desc: v("LED panels"), packages: v(120), grossKg: v(2400) }] };
    const o = compare("PL", r, { number: "nb pl 1", packages: 118, grossKg: 2460.5, lines: [{ desc: { en: "LED panels" }, hs: "940540", qty: 5, unit: "pcs", unitPrice: 3, value: 15, netKg: 0, grossKg: 2460.5, packages: 118, origin: "CN" }] });
    expect(o.fields).toMatchObject({ number: "agreed", "lines.0.desc": "agreed", "lines.0.packages": "corrected", "lines.0.grossKg": "corrected", "lines.0.hs": "missed" });
    // the invoice's quantity and value on the line aren't a packing list reader's to read; nor the list's totals, which
    // are its lines' added up on signing (doc-fields.ts: its table reads none)
    expect([o.fields["lines.0.qty"], o.fields.packages, o.fields.grossKg]).toEqual([undefined, undefined, undefined]);
    expect(o).toMatchObject({ agreed: 2, total: 5 });
    expect(prefill(r, 0.9).doubt).toEqual(["packages"]);
  });
});

describe("the reader in Sila", () => {
  const sup = new Browser(); sup.link = "t-0412";
  const admin = new Browser();
  beforeAll(async () => { await admin.login("a.grigorieva@sila.ru"); });

  it("reads each document stated from a file in the background, and is measured against it", async () => {
    answer = () => ({ number: v("NB-PL-0001"), date: v("2026-10-01"), packages: v(120), grossKg: v(2460), netKg: v(2200, 0.6), lines: [{ desc: v("LED lamps"), hs: v("9405420039"), packages: v(120), grossKg: v(2460), netKg: v(2200, 0.6) }] });
    const f = await sup.upload(pdf("pl"));
    expect((await sup.signed("addDocument", ["SF-26-0412", "PL", { name: "pl.pdf", size: f.size, sha256: f.sha256 }, { number: "NB-PL-0001", date: "2026-10-01T06:00:00.000Z", packages: 120, grossKg: 2460, netKg: 2210, lines: [{ desc: { en: "LED lamps", ar: "مصابيح LED" }, hs: "9405420039", qty: 0, unit: "pcs", unitPrice: 0, value: 0, netKg: 2210, grossKg: 2460, packages: 120, origin: "" }] }])).json().changed).toBe(true);
    expect(await drainReads(pool, reader, quiet)).toBe(1);
    // the model got the file itself and the type's tool, and nothing else
    expect(asked).toHaveLength(1);
    expect(asked[0].url).toBe("https://model.example/v1/messages");
    expect(asked[0].body).toMatchObject({ model: "claude-test", tool_choice: { type: "tool", name: "record_fields" }, messages: [{ content: [{ type: "document", source: { media_type: "application/pdf" } }, { type: "text" }] }] });
    const row = (await pool.query("select reader, agreed, total, outcome, doc from readings where sha256 = $1", [f.sha256])).rows[0];
    // (a packing list's totals are its lines' added up on signing: its form has none, and the measure reads none of them;
    // doc-fields.ts, D856)
    expect(row).toMatchObject({ reader: "claude:claude-test:v1", agreed: 6, total: 7, outcome: { number: "agreed", date: "agreed", "lines.0.packages": "agreed", "lines.0.grossKg": "agreed", "lines.0.netKg": "corrected" } });
    expect([row.outcome.packages, row.outcome.grossKg, row.outcome.netKg]).toEqual([undefined, undefined, undefined]);
  });

  it("reads every type onto the form from the first document; Sila may set one back to measuring only", async () => {
    const turn = (mode: string) => admin.call("POST", "/api/reader/mode", { type: "PL", mode });
    expect((await turn("shadow")).statusCode).toBe(200);
    // set back, the form gets nothing from the reader
    const f0 = await sup.upload(pdf("pl-0"));
    expect((await sup.call("POST", "/api/reader/read", { sha256: f0.sha256, type: "PL" })).json()).toEqual({ mode: "shadow" });
    // a second document read right: 2 documents, 13 of 14 fields
    answer = () => ({ number: v("NB-PL-0002"), date: v("2026-10-01"), packages: v(80), grossKg: v(1500), netKg: v(1400), lines: [{ desc: v("LED lamps"), hs: v("9405420039"), packages: v(80), grossKg: v(1500), netKg: v(1400) }] });
    const f = await sup.upload(pdf("pl-2"));
    await sup.signed("addDocument", ["SF-26-0412", "PL", { name: "pl2.pdf", size: f.size, sha256: f.sha256 }, { number: "NB-PL-0002", date: "2026-10-01T06:00:00.000Z", packages: 80, grossKg: 1500, netKg: 1400, lines: [{ desc: { en: "LED lamps", ar: "مصابيح LED" }, hs: "9405420039", qty: 0, unit: "pcs", unitPrice: 0, value: 0, netKg: 1400, grossKg: 1500, packages: 80, origin: "" }] }]);
    await drainReads(pool, reader, quiet);
    const pl = (await admin.call("GET", "/api/reader/stats")).json().types.find((t: { type: string }) => t.type === "PL");
    expect(pl).toMatchObject({ mode: "shadow", documents: 2, agreed: 13, total: 14, cleared: true });
    // a third, read right, keeps it there
    answer = () => ({ number: v("NB-PL-0003"), date: v("2026-10-01"), packages: v(60), grossKg: v(900), netKg: v(850), lines: [{ desc: v("LED lamps"), hs: v("9405420039"), packages: v(60), grossKg: v(900), netKg: v(850) }] });
    const f3 = await sup.upload(pdf("pl-3"));
    await sup.signed("addDocument", ["SF-26-0412", "PL", { name: "pl3.pdf", size: f3.size, sha256: f3.sha256 }, { number: "NB-PL-0003", date: "2026-10-01T06:00:00.000Z", packages: 60, grossKg: 900, netKg: 850, lines: [{ desc: { en: "LED lamps", ar: "مصابيح LED" }, hs: "9405420039", qty: 0, unit: "pcs", unitPrice: 0, value: 0, netKg: 850, grossKg: 900, packages: 60, origin: "" }] }]);
    await drainReads(pool, reader, quiet);
    expect((await stats(pool, reader)).types.find((t) => t.type === "PL")).toMatchObject({ documents: 3, agreed: 20, total: 21, cleared: true });
    // on again: no accuracy bar to clear first
    expect((await turn("prefill")).statusCode).toBe(200);

    // (a packing list's totals are its lines': the value read with low confidence is a line's, D880)
    answer = () => ({ number: v("NB-PL-0004"), date: v("2026-10-01"), lines: [{ desc: v("LED lamps"), hs: v("9405420039"), packages: v(42, 0.62), grossKg: v(700) }] });
    const f4 = await sup.upload(pdf("pl-4"));
    const read = (await sup.call("POST", "/api/reader/read", { sha256: f4.sha256, type: "PL" })).json();
    expect(read).toMatchObject({ mode: "prefill", entered: { number: "NB-PL-0004", lines: [{ packages: 42, grossKg: 700 }] }, doubt: ["lines.0.packages"] });
    // read once: stating the document later compares the same reading, without asking the model again
    const before = asked.length;
    await sup.signed("addDocument", ["SF-26-0412", "PL", { name: "pl4.pdf", size: f4.size, sha256: f4.sha256 }, { number: "NB-PL-0004", date: "2026-10-01T06:00:00.000Z", packages: 42, grossKg: 700, lines: [{ desc: { en: "LED lamps", ar: "مصابيح LED" }, hs: "9405420039", qty: 0, unit: "pcs", unitPrice: 0, value: 0, netKg: 0, grossKg: 700, packages: 42, origin: "" }] }]);
    await drainReads(pool, reader, quiet);
    expect(asked.length).toBe(before);
    expect((await pool.query("select outcome from readings where sha256 = $1", [f4.sha256])).rows[0].outcome).toMatchObject({ "lines.0.packages": "agreed", "lines.0.grossKg": "agreed" });
  });

  it("with the model out of reach, reads the file by Sila's own rules for the sender's Autofill", async () => {
    // (a first-time run read "Sila doesn't read this kind of document" when the model couldn't be reached, 7 November)
    // (a reference holds a digit, so the number is digits: a random hex suffix without one, about one run in fifty, read none, 8 November)
    answer = () => { throw new TypeError("fetch failed"); };
    const d = await PDFDocument.create(), font = await d.embedFont(StandardFonts.Helvetica), page = d.addPage([595, 842]);
    page.drawText("PACKING LIST", { x: 60, y: 780, size: 14, font });
    page.drawText(`Packing list No.: NB-PL-${randomInt(1000, 10000)}`, { x: 60, y: 750, size: 10, font });
    page.drawText("Date: 2026-10-01", { x: 60, y: 735, size: 10, font });
    const f = await sup.upload(Buffer.from(await d.save()));
    const res = await sup.call("POST", "/api/reader/read", { sha256: f.sha256, type: "PL" });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({ mode: "prefill", entered: { number: expect.stringMatching(/^NB-PL-/) } });
  });

  it("answers that it is reading a file read longer than the sender waits, reads it once, and gives it when asked again", async () => {
    // (a scan read slowly held the sender's request open for minutes, QA RD-10)
    let release!: () => void;
    hold = new Promise((r) => { release = r; });
    reader.waitMs = 300;
    try {
      answer = () => ({ number: v("NB-PL-0005"), date: v("2026-10-01"), lines: [{ desc: v("LED lamps"), hs: v("9405420039"), packages: v(30), grossKg: v(400) }] });
      const before = asked.length;
      const f = await sup.upload(pdf("pl-5"));
      const ask = async () => (await sup.call("POST", "/api/reader/read", { sha256: f.sha256, type: "PL" })).json();
      expect(await ask()).toEqual({ mode: "prefill", pending: true });
      expect(await ask()).toEqual({ mode: "prefill", pending: true });
      release();
      let read = await ask();
      for (let i = 0; read.pending && i < 20; i++) read = await ask();
      expect(read).toMatchObject({ mode: "prefill", entered: { number: "NB-PL-0005", lines: [{ packages: 30, grossKg: 400 }] } });
      expect(asked.length).toBe(before + 1);
    } finally {
      hold = Promise.resolve();
      delete reader.waitMs;
    }
  });

  it("reads only files the caller uploaded, and keeps nobody but Sila in its statistics", async () => {
    const other = new Browser(); await other.login("e.sokolova@gorizont-trade.ru");
    const f = await sup.upload(pdf("theirs"));
    expect((await other.call("POST", "/api/reader/read", { sha256: f.sha256, type: "PL" })).statusCode).toBe(404);
    expect((await other.call("GET", "/api/reader/stats")).statusCode).toBe(403);
  });
});
