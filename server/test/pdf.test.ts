import { createHash } from "node:crypto";
import type { FastifyInstance } from "fastify";
import type { Pool } from "pg";
import { PDFDocument, StandardFonts } from "pdf-lib";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { resetEnv } from "@core/env";
import type { Ws } from "@core/types";
import { buildApp } from "../src/app";
import { createSession } from "../src/auth/sessions";
import { readBlob, storeBlob } from "../src/core/blobs";
import { filingPdf } from "../src/pdf/filing";
import { pdfThread } from "../src/pdf/worker";
import { FX_CBR, setRates } from "@core/tariff";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { execute, type Caller } from "../src/core/execute";
import { loadScenario } from "../src/core/fixtures";
import { loadConfig } from "../src/config";
import { projection } from "../src/core/projection";
import { filingDocs, reportIdOf } from "@core/filing";
import { freshDb } from "./db";
import { dbState } from "./state";
import { deltaHolds, everyone } from "./delta";

// A bank document set as one PDF, made by Sila on the server: the schedule, then each document as its sender uploaded
// it. Made once, kept with its fingerprint (and in the ledger), the same bytes after; only those who see the set get
// it; and anyone can check a copy against Sila by its SHA-256.

let pool: Pool, close: () => Promise<void>, app: FastifyInstance;
const config = loadConfig();
const seat = (ws: Ws, org: string, person: string): Caller => ({ kind: "seat", userId: "00000000-0000-0000-0000-000000000000", sessionId: "test", ws, actor: { org, person } });
let k = 0;
// (every step: each company's screen brought up to date from the files it changed is its screen read again; delta.ts)
const run = async (c: Caller, name: string, args: unknown[]) => deltaHolds(pool, await everyone(pool), () => execute(pool, c, name as never, args, `pdf-${k++}`));

/** a session for a person in the scenario (no Keycloak here: the session is what sign-in leaves behind) */
async function sessionOf(person: string) {
  const email = `${person}@pdf.example`;
  const user = (await pool.query<{ id: string }>("insert into users (email, name, email_verified_at) values ($1, $1, now()) returning id", [email])).rows[0].id;
  await pool.query("update people set user_id = $1 where id = $2", [user, person]);
  return (await createSession(pool, user, { mfaDone: true, person })).token;
}
const get = (url: string, token?: string) => app.inject({ method: "GET", url, ...(token ? { cookies: { sila_session: token } } : {}) });

beforeAll(async () => {
  resetEnv();
  ({ pool, close } = await freshDb());
  installServerEnv();
  loadTariffFile(tariffPath());
  await loadScenario(pool, "demo");
  app = await buildApp(config, pool);
});
afterAll(async () => { await app.close(); await close(); });

describe("a bank set's PDF, made by Sila", () => {
  let setId = "", seller = "", sha = "";
  it("carries the schedule and each document as its sender uploaded it", async () => {
    // the seller uploads its insurance certificate, two pages, and puts it in a set for the bank with the documents it sent
    const src = await PDFDocument.create();
    const font = await src.embedFont(StandardFonts.Helvetica);
    for (const t of ["INSURANCE CERTIFICATE SIAM-IC-26-0091", "page two"]) src.addPage([595, 842]).drawText(t, { x: 60, y: 760, size: 14, font });
    const bytes = Buffer.from(await src.save());
    const fileSha = createHash("sha256").update(bytes).digest("hex");
    await storeBlob(pool, fileSha, bytes, "application/pdf", "seller");
    const SIAM = seat("trade", "siam", "p-somchai");
    await run(SIAM, "addDocument", ["SF-26-0415", "INSCERT", { name: "insurance.pdf", size: bytes.length, sha256: fileSha }, { number: "SIAM-IC-26-0091" }]);
    const st = await dbState(pool);
    const s = st.shipments.find((x) => x.id === "SF-26-0415")!;
    const insurance = Object.values(st.docs).find((d) => d.number === "SIAM-IC-26-0091")!;
    const sent = s.checklist.filter((i) => i.doc && st.docs[i.doc].submittedBy === "siam").map((i) => i.doc!);
    setId = (await run(SIAM, "makeBankSet", ["SF-26-0415", [...sent, insurance.id]])).result as string;
    expect(setId).toMatch(/^BDS-/);

    seller = await sessionOf("p-somchai");
    const r = await get(`/api/bank-sets/${setId}/pdf`, seller);
    expect(r.statusCode).toBe(200);
    expect(r.headers["content-type"]).toBe("application/pdf");
    sha = createHash("sha256").update(r.rawPayload).digest("hex");
    expect(r.headers["x-sila-sha256"]).toBe(sha);
    const pdf = await PDFDocument.load(r.rawPayload);
    const set = (await dbState(pool)).bankSets!.find((x) => x.id === setId)!;
    // the schedule, a page for each document without a file of its own, and the certificate's two pages as uploaded
    expect(set.pdf).toMatchObject({ sha256: sha, pages: pdf.getPageCount(), size: r.rawPayload.length });
    expect(set.docs).toContain(insurance.id);
    expect(pdf.getPageCount()).toBeGreaterThanOrEqual(1 + (set.docs.length - 1) + 2);
    expect(pdf.getTitle()).toContain(setId);
    if (process.env.PDF_OUT) (await import("node:fs")).writeFileSync(process.env.PDF_OUT, r.rawPayload);
  });

  it("is the same bytes every time after, kept in the ledger", async () => {
    const again = await get(`/api/bank-sets/${setId}/pdf`, seller);
    expect(createHash("sha256").update(again.rawPayload).digest("hex")).toBe(sha);
    const events = (await pool.query("select 1 from ledger_events where cmd = 'recordSetPdf'")).rowCount;
    expect(events).toBeGreaterThan(0);
  });

  it("goes only to those who see the set", async () => {
    const other = await sessionOf("p-slebedev"); // a company with no part in this file
    expect((await get(`/api/bank-sets/${setId}/pdf`, other)).statusCode).toBe(404);
    expect((await get(`/api/bank-sets/${setId}/pdf`)).statusCode).toBe(401);
  });

  it("is verifiable by its fingerprint: the set it is", async () => {
    const v = (await get(`/api/verify?q=${sha}`)).json();
    expect(v).toMatchObject({ by: "set", set: { id: setId, pdf: { sha256: sha } } });
  });
});

describe("the filing package's PDF, made by Sila", () => {
  it("goes to the file's broker, made from the documents as the broker holds them, the same bytes after", async () => {
    const broker = await sessionOf("p-orlov");
    const r = await get("/api/files/SF-26-0412/package", broker);
    expect(r.statusCode).toBe(200);
    const sha = createHash("sha256").update(r.rawPayload).digest("hex");
    expect(r.headers["x-sila-sha256"]).toBe(sha);
    const pdf = await PDFDocument.load(r.rawPayload);
    if (process.env.PDF_OUT) (await import("node:fs")).writeFileSync(`${process.env.PDF_OUT}.package.pdf`, r.rawPayload);
    const held = await projection(pool, { kind: "seat", ws: "broker", org: "tpartner", person: "p-orlov" }, { files: ["SF-26-0412"] });
    const s = held.shipments.find((x) => x.id === "SF-26-0412")!;
    // the check report and the declaration values, then a page or more for each document the broker holds
    expect(pdf.getPageCount()).toBeGreaterThanOrEqual(2 + filingDocs(held, s).length);
    expect(s.declaration.package).toMatchObject({ report: reportIdOf(s), sha256: sha, pages: pdf.getPageCount() });
    // made from this file alone, never the broker's every file, and the same as from the whole state (AR-04)
    const alone = await projection(pool, { kind: "seat", ws: "broker", org: "tpartner", person: "p-orlov" }, { files: ["SF-26-0412"], alone: true });
    expect(alone.shipments.map((x) => x.id)).toEqual(["SF-26-0412"]);
    expect(held.shipments.length).toBeGreaterThan(1);
    const made = async (st: typeof held) => createHash("sha256").update((await filingPdf(st, st.shipments.find((x) => x.id === "SF-26-0412")!, st.orgs.tpartner, (h) => readBlob(pool, h), config.PUBLIC_URL)).bytes).digest("hex");
    expect(await made(alone)).toBe(await made(held));
    // drawn on a thread of its own, asking the server for each document's bytes, at the rates the server reads: the same
    // PDF (DR-09)
    setRates({ USD: 91.2345, EUR: 99.8765, CNY: 12.3456 }, { date: "2026-12-01", source: FX_CBR });
    const thread = pdfThread({ SEAL_NAME: config.SEAL_NAME });
    try {
      const off = await thread.make({ kind: "filing", st: alone, file: "SF-26-0412" }, (h) => readBlob(pool, h), config.PUBLIC_URL);
      expect(createHash("sha256").update(off.bytes).digest("hex")).toBe(await made(alone));
    } finally { await thread.stop(); }
    const again = await get("/api/files/SF-26-0412/package", broker);
    expect(createHash("sha256").update(again.rawPayload).digest("hex")).toBe(sha);
    expect((await get(`/api/verify?q=${sha}`)).json()).toMatchObject({ by: "package", package: { report: reportIdOf(s) } });
  });

  it("is the broker's alone", async () => {
    expect((await get("/api/files/SF-26-0412/package", await sessionOf("p-sokolova"))).statusCode).toBe(404);
    expect((await get("/api/files/SF-26-0412/package", await sessionOf("p-ivanova"))).statusCode).toBe(404);
  });
});

describe("an invoice for a top-up of an importer's balance (decision В-41)", () => {
  it("is made from Sila's details as the invoice carries them, for the importer's own people only", async () => {
    const sila = seat("admin", "sila", "p-grigorieva"), imp = seat("trade", "gorizont", "p-sokolova");
    await run(sila, "saveSeller", [{ name: "ООО «Сила»", inn: "7701234507", kpp: "770101001", ogrn: "1027700123406", address: "г. Москва, ул. Тверская, д. 1",
      bik: "044525225", bank: "ПАО Сбербанк", account: "40702810938000012345", corrAccount: "30101810400000000225", head: "Генеральный директор Иванов И. И.", vat: "osn22" }]);
    const inv = (await run(imp, "requestInvoice", [10_000])).result as string;
    // (a person who already has a session here gets another)
    const tokenOf = async (person: string) => { const u = (await pool.query<{ user_id: string | null }>("select user_id from people where id = $1", [person])).rows[0]?.user_id;
      return u ? (await createSession(pool, u, { mfaDone: true, person })).token : sessionOf(person); };
    const r = await get(`/api/billing/invoices/${inv}/pdf`, await tokenOf("p-sokolova"));
    expect([r.statusCode, r.headers["content-type"]]).toEqual([200, "application/pdf"]);
    const pdf = await PDFDocument.load(r.rawPayload);
    expect([pdf.getPageCount(), pdf.getTitle()]).toEqual([1, expect.stringContaining(inv)]);
    expect((await get(`/api/billing/invoices/${inv}/pdf`, await tokenOf("p-slebedev"))).statusCode).toBe(404);
  });
});
