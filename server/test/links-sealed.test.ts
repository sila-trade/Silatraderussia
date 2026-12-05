import type { FastifyInstance } from "fastify";
import type { Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { resetEnv } from "@core/env";
import { buildApp } from "../src/app";
import { csrfFor, createSession } from "../src/auth/sessions";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { loadScenario } from "../src/core/fixtures";
import { openRow, sealOldTokens, tokensUnopened, useRowSecret } from "../src/core/sealed";
import { checkLedger } from "../src/ledger/check";
import { loadConfig } from "../src/config";
import { freshDb } from "./db";

// A request link's token is kept sealed where it is stored (SECURITY_BACKLOG.md O2): the importer still copies the link
// from its screen, the party still opens the file with it, and the ledger still matches every row; a copy of the
// database alone opens nothing through the links. Tokens stored before are sealed in place.

let pool: Pool, close: () => Promise<void>, app: FastifyInstance;
const config = { ...loadConfig(), LOG_LEVEL: "silent" as const };
beforeAll(async () => {
  resetEnv();
  ({ pool, close } = await freshDb());
  installServerEnv();
  loadTariffFile(tariffPath());
  // the scenario is written before the app (and its sealing key) starts: its links are stored as they were before
  await loadScenario(pool, "demo");
  app = await buildApp(config, pool);
});
afterAll(async () => { await app.close(); await close(); });

const stored = async (table: string) => (await pool.query<{ id: string; data: Record<string, unknown> }>(`select id, data from ${table}`)).rows;

describe("request links sealed at rest", () => {
  it("seals the tokens stored before, and the ledger still matches every row", async () => {
    expect((await stored("requests")).some((r) => typeof r.data.token === "string")).toBe(true);
    let n = 0, k;
    while ((k = await sealOldTokens(pool, 50)) > 0) n += k;
    expect(n).toBeGreaterThan(0);
    for (const r of [...(await stored("requests")), ...(await stored("mails"))]) {
      expect(r.data.token).toBeUndefined();
      if (r.data.tokenSealed) expect(String(r.data.tokenSealed)).toMatch(/^v1\./);
    }
    const check = await checkLedger(pool);
    expect(check.problems.filter((p) => p.kind === "row")).toEqual([]);
  });

  it("the importer still sees each link, the party still opens the file with it, and a new link is stored sealed", async () => {
    const user = (await pool.query<{ id: string }>("insert into users (email, name, email_verified_at) values ('e.sokolova@gorizont-trade.ru', 'Elena Sokolova', now()) returning id")).rows[0].id;
    await pool.query("update people set user_id = $1 where id = 'p-sokolova'", [user]);
    const s = await createSession(pool, user, { mfaDone: true, person: "p-sokolova" });
    const call = (method: "GET" | "POST", url: string, body?: unknown) => app.inject({ method, url, payload: body as object, cookies: { sila_session: s.token }, headers: { "x-sila-csrf": csrfFor(config.APP_SECRET, s.id) } });
    const st = (await call("GET", "/api/state")).json().state as { requests: { id: string; to: string; token?: string; state: string; shipment: string }[] };
    const link = st.requests.find((r) => r.token && r.state === "open")!;
    expect(link.token).toBeTruthy();
    // the stored row holds it sealed, and its sealed form is no link
    const row = (await pool.query<{ data: Record<string, unknown> }>("select data from requests where id = $1", [link.id])).rows[0].data;
    expect(row.token).toBeUndefined();
    expect(JSON.stringify(row)).not.toContain(link.token!);
    expect(openRow("requests", row)).toMatchObject({ token: link.token });
    const asParty = await app.inject({ method: "GET", url: "/api/state", headers: { "x-sila-link": link.token! } });
    expect(asParty.statusCode, asParty.body.slice(0, 120)).toBe(200);
    expect((await app.inject({ method: "GET", url: "/api/state", headers: { "x-sila-link": String(row.tokenSealed) } })).statusCode).toBe(404);
    // a row a command writes is stored sealed: the link's row put back as it was stored before, then opened from the link
    const { opened: _opened, ...plain } = openRow("requests", row) as Record<string, unknown>;
    await pool.query("update requests set data = $2 where id = $1", [link.id, plain]);
    expect((await pool.query("select data ? 'token' as plain from requests where id = $1", [link.id])).rows[0].plain).toBe(true);
    const opened = await app.inject({ method: "POST", url: "/api/commands/openedLink", payload: { args: [link.token], key: "k-sealed-open" }, headers: { "x-sila-link": link.token! } });
    expect(opened.statusCode, opened.body.slice(0, 160)).toBe(200);
    {
      const again = (await pool.query<{ data: Record<string, unknown> }>("select data from requests where id = $1", [link.id])).rows[0].data;
      expect(again.token).toBeUndefined();
      expect(openRow("requests", again)).toMatchObject({ token: link.token });
    }
    expect((await checkLedger(pool)).problems.filter((p) => p.kind === "row")).toEqual([]);
  });

  it("a new APP_SECRET: the one before still opens the links; without it, Sila says so before it reads any", async () => {
    const row = (await stored("requests")).find((r) => typeof r.data.tokenSealed === "string")!.data;
    const token = (openRow("requests", row) as { token: string }).token;
    useRowSecret("n".repeat(40), config.APP_SECRET);
    expect(openRow("requests", row)).toMatchObject({ token });
    expect(await tokensUnopened(pool)).toBeUndefined();
    useRowSecret("n".repeat(40));
    expect(await tokensUnopened(pool)).toMatch(/APP_SECRET_PREVIOUS/);
    expect(() => openRow("requests", row)).toThrow(/APP_SECRET_PREVIOUS/);
    useRowSecret(config.APP_SECRET);
  });

  it("a token that isn't text is left as it is, and the sealing ends", async () => {
    const id = (await stored("requests"))[0].id;
    await pool.query(`update requests set data = data || '{"token": null}' where id = $1`, [id]);
    expect(await sealOldTokens(pool, 50)).toBe(0);
    await pool.query("update requests set data = data - 'token' where id = $1", [id]);
  });
});
