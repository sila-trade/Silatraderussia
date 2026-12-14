import http from "node:http";
import type { AddressInfo } from "node:net";
import type { FastifyInstance } from "fastify";
import type { Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { resetEnv } from "@core/env";
import { buildApp } from "../src/app";
import { createHash } from "node:crypto";
import { PDFDocument, StandardFonts } from "pdf-lib";
import { createSession } from "../src/auth/sessions";
import { storeBlob } from "../src/core/blobs";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { loadScenario } from "../src/core/fixtures";
import { loadConfig } from "../src/config";
import { importTariff } from "../src/reference/tariff";
import { freshDb } from "./db";

// The routes no other test reached (the gap audit of 7 November): Sila's admin removing companies for good and finding
// again the companies each worked with, a customs desk looking a number up, the tariff line any visitor may read, and
// a new account asking for its confirmation e-mail again.

let pool: Pool, close: () => Promise<void>, app: FastifyInstance;

beforeAll(async () => {
  resetEnv();
  ({ pool, close } = await freshDb());
  installServerEnv();
  loadTariffFile(tariffPath());
  await loadScenario(pool, "demo");
  app = await buildApp({ ...loadConfig(), LOG_LEVEL: "silent" }, pool);
});
afterAll(async () => { await app.close(); await close(); });

/** A user holding this seat, signed in, with its cookie and CSRF token. */
async function seat(email: string, person: string) {
  const user = (await pool.query<{ id: string }>("insert into users (email, name, email_verified_at) values ($1, $1, now()) returning id", [email])).rows[0].id;
  await pool.query("update people set user_id = $1 where id = $2", [user, person]);
  const s = await createSession(pool, user, { mfaDone: true, person });
  const cookie = `sila_session=${s.token}`;
  const csrf = (await app.inject({ method: "GET", url: "/api/auth/me", headers: { cookie } })).json().csrf as string;
  return (method: "GET" | "POST", url: string, payload?: unknown) =>
    app.inject({ method, url, payload: payload as never, headers: { cookie, ...(method === "POST" ? { "x-sila-csrf": csrf } : {}) } });
}
const audit = async (like: string) => (await pool.query("select 1 from audit where data->'what'->>'en' like $1", [like])).rowCount;
const exists = async (org: string) => !!(await pool.query("select 1 from orgs where id = $1", [org])).rowCount;

describe("Sila's admin removes companies for good", () => {
  it("is Sila's admin's alone; the preview changes nothing; a company tied to another's work is refused; one on its own goes, recorded", async () => {
    const sokolova = await seat("sokolova@routes.example", "p-sokolova"), grigorieva = await seat("grigorieva@routes.example", "p-grigorieva");
    expect((await sokolova("POST", "/api/admin/companies/remove", { orgs: ["kap"], preview: true })).statusCode).toBe(403);
    expect((await grigorieva("POST", "/api/admin/companies/remove", { orgs: [], preview: true })).statusCode).toBe(422);
    // the supplier on another importer's files: those name it, so it stays
    const tied = (await grigorieva("POST", "/api/admin/companies/remove", { orgs: ["ningbo"], preview: false })).json();
    expect(tied).toMatchObject({ refused: "tied_to_other_companies" });
    expect(tied.anomalies.length).toBeGreaterThan(0);
    expect(await exists("ningbo")).toBe(true);
    // an importer with its one file: the preview says what would go and leaves it all
    const preview = (await grigorieva("POST", "/api/admin/companies/remove", { orgs: ["kap"], preview: true })).json();
    expect(preview.anomalies).toEqual([]);
    expect(preview.files).toContain("SF-26-0415");
    expect(await exists("kap")).toBe(true);
    expect(await audit("Removed for good:%")).toBe(0);
    const gone = await grigorieva("POST", "/api/admin/companies/remove", { orgs: ["kap"], preview: false });
    expect(gone.statusCode).toBe(200);
    expect(await exists("kap")).toBe(false);
    expect((await pool.query("select 1 from shipments where id = 'SF-26-0415'")).rowCount).toBe(0);
    expect(await audit("Removed for good:%")).toBe(1);
  });

  it("finds again the companies each worked with: Sila's admin's alone, the preview adding nothing", async () => {
    const sokolova = await seat("fatima2@routes.example", "p-volkov"), grigorieva = await seat("mariam2@routes.example", "p-grigorieva");
    expect((await sokolova("POST", "/api/admin/partners/restore", { preview: true })).statusCode).toBe(403);
    // one of Sila's people who isn't its administrator: no change across companies, and not the books (audit 14.12, SR-06)
    const tarasov = await seat("tarasov@routes.example", "p-tarasov");
    expect((await tarasov("POST", "/api/admin/partners/restore", { preview: true })).statusCode).toBe(403);
    expect((await tarasov("POST", "/api/admin/companies/remove", { orgs: ["kap"], preview: true })).statusCode).toBe(403);
    expect((await tarasov("POST", "/api/admin/people/delete", { person: "p-volkov", reason: "asked" })).statusCode).toBe(403);
    expect((await tarasov("GET", "/api/admin/billing")).statusCode).toBe(403);
    expect((await grigorieva("GET", "/api/admin/billing")).statusCode).toBe(200);
    const before = (await pool.query("select count(*)::int as n from audit")).rows[0].n;
    const preview = await grigorieva("POST", "/api/admin/partners/restore", { preview: true });
    expect(preview.statusCode).toBe(200);
    expect(Array.isArray(preview.json().orgs)).toBe(true);
    expect((await pool.query("select count(*)::int as n from audit")).rows[0].n).toBe(before);
    expect((await grigorieva("POST", "/api/admin/partners/restore", { preview: false })).statusCode).toBe(200);
  });
});

describe("a customs desk looks a number up", () => {
  it("finds the file by its number at any post; another desk isn't offered it; a number too short finds nothing", async () => {
    const officer = await seat("petrov@routes.example", "p-petrov"), importer = await seat("akuznetsov@routes.example", "p-akuznetsov");
    expect((await importer("GET", "/api/lookup?q=SF-26-0418")).statusCode).toBe(404);
    expect((await officer("GET", "/api/lookup")).statusCode).toBe(422);
    const found = await officer("GET", "/api/lookup?q=SF-26-0418");
    expect(found.statusCode).toBe(200);
    expect(found.headers["cache-control"]).toBe("no-store");
    expect(found.json().files).toContain("SF-26-0418");
    expect((await officer("GET", "/api/lookup?q=SF")).json().files).toEqual([]);
  });
});

describe("the EAEU tariff, public data", () => {
  it("gives a line by its code to anyone, and says when a code isn't in the tariff", async () => {
    const line = await app.inject({ method: "GET", url: "/api/ref/tariff/9405 42 003 9" });
    expect(line.statusCode).toBe(200);
    expect(line.json()).toMatchObject({ code: "9405420039" });
    const none = await app.inject({ method: "GET", url: "/api/ref/tariff/9999999999" });
    expect(none.statusCode).toBe(404);
    expect(none.json()).toMatchObject({ error: "not_in_the_tariff" });
  });
  it("finds lines by the start of their code or by words of their description, in the tariff's own words, from the active version", async () => {
    await importTariff(pool, tariffPath());
    const find = async (q: string) => (await app.inject({ method: "GET", url: `/api/ref/tariff?q=${encodeURIComponent(q)}` })).json().lines as { code: string; en: string; }[];
    const byCode = await find("9405.42");
    expect(byCode.length).toBeGreaterThan(0);
    expect(byCode.every((l) => l.code.startsWith("940542"))).toBe(true);
    expect((await find("светильники")).some((l) => l.code.startsWith("9405"))).toBe(true);
    expect((await find("светильник")).length).toBeGreaterThan(0);
    expect(await find("9")).toEqual([]);
  });
});

describe("asking for the confirmation e-mail again", () => {
  it("sends a new link to an account not yet confirmed, and answers the same for any other address (no one learns who has an account)", async () => {
    await pool.query("insert into users (email, name) values ('new.person@routes.example', 'New Person')");
    const mails = async (to: string) => (await pool.query("select 1 from outbox where kind = 'account' and lower(payload->>'to') = $1 and payload->>'template' = 'verify'", [to])).rowCount;
    const ask = (email: string) => app.inject({ method: "POST", url: "/api/auth/verify/resend", payload: { email }, remoteAddress: "10.9.8.7" });
    const a = await ask("new.person@routes.example"), b = await ask("nobody@routes.example"), c = await ask("sokolova@routes.example");
    for (const r of [a, b, c]) { expect(r.statusCode).toBe(200); expect(r.json()).toEqual({ ok: true }); }
    expect(await mails("new.person@routes.example")).toBe(1);
    expect(await mails("nobody@routes.example")).toBe(0);
    // an account already confirmed gets nothing
    expect(await mails("sokolova@routes.example")).toBe(0);
    expect((await app.inject({ method: "POST", url: "/api/auth/verify/resend", payload: { email: "not an address" } })).statusCode).toBe(422);
  });
});

describe("a browser's live stream of what changed", () => {
  /** a stream opened as the browser does, its text as it arrives, and whether the server ended it */
  const open = (base: string, cookie: string) => new Promise<{ text: () => string; ended: () => boolean; close: () => void }>((resolve, reject) => {
    let text = "", ended = false;
    const req = http.get(`${base}/api/events`, { headers: { cookie } }, (res) => {
      res.setEncoding("utf8");
      res.on("data", (d: string) => { text += d; });
      res.on("end", () => { ended = true; });
      resolve({ text: () => text, ended: () => ended, close: () => req.destroy() });
    });
    req.on("error", reject);
  });
  const until = async (f: () => boolean) => { for (let i = 0; i < 100 && !f(); i++) await new Promise((r) => setTimeout(r, 50)); return f(); };

  it("says it is connected, tells of a change to what the person sees, and keeps at most eight a session (the oldest ends)", async () => {
    await app.listen({ port: 0, host: "127.0.0.1" });
    const base = `http://127.0.0.1:${(app.server.address() as AddressInfo).port}`;
    const user = (await pool.query<{ id: string }>("insert into users (email, name, email_verified_at) values ('slebedev@routes.example', 'Sergey Lebedev', now()) returning id")).rows[0].id;
    await pool.query("update people set user_id = $1 where id = 'p-slebedev'", [user]);
    const s = await createSession(pool, user, { mfaDone: true, person: "p-slebedev" });
    const cookie = `sila_session=${s.token}`;
    const first = await open(base, cookie);
    expect(await until(() => first.text().includes(": connected"))).toBe(true);
    // the importer's own act on its file: its stream hears it
    const csrf = (await app.inject({ method: "GET", url: "/api/auth/me", headers: { cookie } })).json().csrf as string;
    const act = await app.inject({ method: "POST", url: "/api/commands/updateDates", headers: { cookie, "x-sila-csrf": csrf },
      payload: { args: ["SF-26-0389", "2026-10-02T06:00:00.000Z", "2026-11-20T06:00:00.000Z"], key: "events-test-1" } });
    expect(act.statusCode).toBe(200);
    expect(await until(() => first.text().includes("event: changed"))).toBe(true);
    // eight more from the same session: the first is ended, the newest kept
    const more = [];
    for (let i = 0; i < 8; i++) more.push(await open(base, cookie));
    expect(await until(() => first.ended())).toBe(true);
    expect(more.at(-1)!.ended()).toBe(false);
    for (const m of more) m.close();
  });
});

describe("Keycloak ending a session", () => {
  it("is refused without a logout token signed by Keycloak", async () => {
    const none = await app.inject({ method: "POST", url: "/api/auth/oidc/backchannel-logout", payload: "x=1", headers: { "content-type": "application/x-www-form-urlencoded" } });
    expect(none.statusCode).toBe(400);
    const forged = await app.inject({ method: "POST", url: "/api/auth/oidc/backchannel-logout", payload: "logout_token=eyJhbGciOiJub25lIn0.eyJzaWQiOiJ4In0.", headers: { "content-type": "application/x-www-form-urlencoded" } });
    expect(forged.statusCode).toBe(400);
    expect(forged.json()).toMatchObject({ error: "invalid_request" });
  });
});

describe("the broker's printout of a filed declaration", () => {
  it("is read for its number by the broker alone, from a file the broker uploaded", async () => {
    const d = await PDFDocument.create(), f = await d.embedFont(StandardFonts.Helvetica), p = d.addPage([595, 842]);
    ["Declaration for goods", "Registration number: 10216170/111026/3118204", "Date: 11.10.2026"].forEach((l, i) => p.drawText(l, { x: 50, y: 780 - i * 22, size: 11, font: f }));
    const bytes = Buffer.from(await d.save()), sha = createHash("sha256").update(bytes).digest("hex");
    const user = (await pool.query<{ id: string }>("insert into users (email, name, email_verified_at) values ('orlov@routes.example', 'Alexey Orlov', now()) returning id")).rows[0].id;
    await pool.query("update people set user_id = $1 where id = 'p-orlov'", [user]);
    const s = await createSession(pool, user, { mfaDone: true, person: "p-orlov" });
    const cookie = `sila_session=${s.token}`;
    const csrf = (await app.inject({ method: "GET", url: "/api/auth/me", headers: { cookie } })).json().csrf as string;
    const read = (h: string) => app.inject({ method: "POST", url: "/api/reader/declaration", headers: { cookie, "x-sila-csrf": csrf }, payload: { sha256: h } });
    // a file the broker never uploaded: not found
    expect((await read(sha)).statusCode).toBe(404);
    await storeBlob(pool, sha, bytes, "application/pdf", `user:${user}`);
    const r = await read(sha);
    expect(r.statusCode).toBe(200);
    expect(r.json()).toMatchObject({ number: "10216170/111026/3118204" });
    expect((await app.inject({ method: "POST", url: "/api/reader/declaration", headers: { cookie, "x-sila-csrf": csrf }, payload: { sha256: "nope" } })).statusCode).toBe(422);
    // an importer isn't offered it
    const importer = await seat("hamad2@routes.example", "p-akuznetsov");
    expect((await importer("POST", "/api/reader/declaration", { sha256: sha })).statusCode).toBe(403);
  });
});
