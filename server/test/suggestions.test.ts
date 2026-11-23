import type { Pool } from "pg";
import type { FastifyInstance } from "fastify";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { resetEnv } from "@core/env";
import { buildApp } from "../src/app";
import { createSession, csrfFor } from "../src/auth/sessions";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { loadScenario } from "../src/core/fixtures";
import { loadConfig } from "../src/config";
import { pageOf } from "../src/routes/suggestions";
import { freshDb } from "./db";

// Suggestions (the owner's ask, 29 October): anyone working in Sila, in a seat or on a request link, sends what is
// wrong or missing with the page it was on; a link's token never goes with it; Sila's admin alone reads them and marks
// each handled.

let pool: Pool, close: () => Promise<void>, app: FastifyInstance;
const config = loadConfig({ ...process.env, MAIL_TRANSPORT: "log", TEST_ROUTES: "false", LOG_LEVEL: "silent" });
type Seat = { cookie: string; csrf: string };
let admin: Seat, trader: Seat;
beforeAll(async () => {
  resetEnv();
  ({ pool, close } = await freshDb());
  installServerEnv();
  loadTariffFile(tariffPath());
  await loadScenario(pool, "demo");
  const seat = async (email: string, person: string): Promise<Seat> => {
    const user = (await pool.query<{ id: string }>("insert into users (email, name, email_verified_at) values ($1, 'x', now()) returning id", [email])).rows[0].id;
    await pool.query("update people set user_id = $1 where id = $2", [user, person]);
    const s = await createSession(pool, user, { mfaDone: true, person });
    return { cookie: `sila_session=${s.token}`, csrf: csrfFor(config.APP_SECRET, s.id) };
  };
  admin = await seat("grigorieva@suggest.example", "p-grigorieva");
  trader = await seat("sokolova@suggest.example", "p-sokolova");
  app = await buildApp(config, pool);
});
afterAll(async () => { await app?.close(); await close(); });

const send = (headers: Record<string, string>, body: unknown) => app.inject({ method: "POST", url: "/api/suggestions", headers, payload: body as object });
const as = (s: Seat) => ({ cookie: s.cookie, "x-sila-csrf": s.csrf });

describe("suggestions", () => {
  it("a page is kept as a path in Sila, without a link's token", () => {
    expect(pageOf("/request/?t=t-0412#documents")).toBe("/request/#documents");
    expect(pageOf("/trade/shipment/?id=SF-26-0412&t=x")).toBe("/trade/shipment/?id=SF-26-0412");
    expect(pageOf("https://elsewhere.example/a")).toBe("/");
  });

  it("a person in their seat and a company on its link send one; Sila's admin reads them and marks them handled", async () => {
    const one = await send(as(trader), { text: "The invoice form asks packages twice", page: "/trade/shipment/?id=SF-26-0412#documents", lang: "en" });
    expect(one.statusCode).toBe(200);
    // the supplier on its link (signed in nowhere): its company, the link's file, the page without the token
    const two = await send({ "x-sila-link": "t-0412" }, { text: "Не могу найти кнопку загрузки", page: "/request/?t=t-0412", lang: "ru" });
    expect(two.statusCode).toBe(200);
    // a write from a seat needs its CSRF header, and nothing empty is taken
    expect((await send({ cookie: trader.cookie }, { text: "x", page: "/", lang: "en" })).statusCode).toBe(403);
    expect((await send(as(trader), { text: "  ", page: "/", lang: "en" })).statusCode).toBe(422);
    // signed out and without a link: nobody to send it
    expect((await send({}, { text: "x", page: "/", lang: "en" })).statusCode).toBe(401);

    const list = async (s: Seat) => app.inject({ method: "GET", url: "/api/admin/suggestions", headers: { cookie: s.cookie } });
    expect((await list(trader)).statusCode).toBe(403);
    const rows = (await list(admin)).json() as { id: number; text: string; page: string; org: string; viaLink: boolean; file: string | null; handledAt: string | null; personName: { en: string } | null }[];
    expect(rows).toHaveLength(2);
    const [link, seat] = rows;
    expect(link).toMatchObject({ text: "Не могу найти кнопку загрузки", page: "/request/", viaLink: true, file: "SF-26-0412", handledAt: null, personName: null });
    expect(seat).toMatchObject({ page: "/trade/shipment/?id=SF-26-0412#documents", org: "gorizont", viaLink: false, file: "SF-26-0412" });
    expect(seat.personName?.en).toBeTruthy();
    expect(JSON.stringify(rows)).not.toContain("t-0412");

    // handled, and open again; only by Sila's admin
    const mark = (s: Seat, id: number, handled: boolean) => app.inject({ method: "POST", url: `/api/admin/suggestions/${id}`, headers: as(s), payload: { handled } });
    expect((await mark(trader, seat.id, true)).statusCode).toBe(403);
    expect((await mark(admin, seat.id, true)).statusCode).toBe(200);
    expect(((await list(admin)).json() as { id: number; handledAt: string | null }[]).find((r) => r.id === seat.id)?.handledAt).toBeTruthy();
    expect((await mark(admin, seat.id, false)).statusCode).toBe(200);
    expect(((await list(admin)).json() as { id: number; handledAt: string | null }[]).find((r) => r.id === seat.id)?.handledAt).toBeNull();
    expect((await mark(admin, 999999, true)).statusCode).toBe(404);
  });
});
