import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";
import type { Pool } from "pg";
import { COMMANDS } from "@core/actions";
import { partiesOf } from "@core/engine";
import { resetEnv } from "@core/env";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { buildApp } from "../src/app";
import { loadConfig } from "../src/config";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { loadScenario } from "../src/core/fixtures";
import { allKcUsers, deleteKcUser, kcUser } from "../src/auth/kc-admin";
import { browsers } from "./browser";
import { freshDb, lastSignCode } from "./db";

// Sila removes a company registered by mistake, twice, or for a test: it goes from every list, its people's access and
// links end, its own files are cancelled with everyone on them told, and its address can start afresh. Only a trader,
// a brokerage, a line or a bank; never customs, an agency or Sila.

const AT = "2026-10-01T09:00:00.000Z";
const sila = { org: "sila", person: "p-grigorieva" }, imp = { org: "gorizont", person: "p-sokolova" };
let st: State;

describe("removing a company, by the rules", () => {
  beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
  beforeEach(() => { resetEnv(); st = seed(AT); });

  it("is Sila's, for a trader, brokerage, line or bank, with a reason", () => {
    expect(() => COMMANDS.removeOrg(st, imp, "ningbo", "a test")).toThrow(/Sila removes companies/);
    for (const x of ["fts", "rsn", "sila"]) expect(() => COMMANDS.removeOrg(st, sila, x, "a test")).toThrow(/Sila removes companies/);
    expect(() => COMMANDS.removeOrg(st, sila, "ningbo", "  ")).toThrow(/Say why/);
  });

  it("a supplier: its people and links stop, the files stay with their importers, told; its address invites a new company", () => {
    const files = st.shipments.filter((s) => !s.cancelled && partiesOf(s).includes("ningbo")).map((s) => s.id);
    expect(files.length).toBeGreaterThan(0);
    const email = st.orgs.ningbo.email;
    COMMANDS.removeOrg(st, sila, "ningbo", "Registered by mistake");
    expect(st.orgs.ningbo.removed?.reason).toBe("Registered by mistake");
    expect(Object.values(st.people).filter((p) => p.org === "ningbo").every((p) => !!p.left)).toBe(true);
    expect(st.requests.filter((r) => r.to === "ningbo").every((r) => r.state === "done")).toBe(true);
    expect(st.shipments.filter((s) => files.includes(s.id)).every((s) => !s.cancelled)).toBe(true);
    expect(st.notices.some((n) => n.org === "gorizont" && n.title.en.startsWith("Ningbo") && n.title.en.includes("was removed from Sila"))).toBe(true);
    // it is no one's to name any more, and it hears nothing more
    const other = st.shipments.find((s) => s.importer === "gorizont" && !s.cancelled && s.exporter !== "ningbo" && s.checklist.every((i) => i.owner !== s.exporter || !i.doc))!;
    if (other) expect(() => COMMANDS.correctDetails(st, imp, other.id, { exporter: "ningbo" })).toThrow(/Pick the supplier/);
    const mails = st.mails.length;
    COMMANDS.removeOrg(st, sila, "mumbai", "A test company");
    expect(st.mails.slice(0, st.mails.length - mails).some((m) => m.to === "ningbo")).toBe(false);
    expect(COMMANDS.inviteOrg(st, imp, "Ningbo Textiles", "CN", email)).not.toBe("ningbo");
    expect(() => COMMANDS.removeOrg(st, sila, "ningbo", "again")).toThrow(/Sila removes companies/);
  });

  it("an importer: its own files are cancelled and their links stop, its appointments end", () => {
    COMMANDS.removeOrg(st, sila, "gorizont", "A test company");
    const own = st.shipments.filter((s) => s.importer === "gorizont");
    expect(own.length).toBeGreaterThan(0);
    expect(own.every((s) => !!s.cancelled)).toBe(true);
    expect(st.requests.filter((r) => own.some((s) => s.id === r.shipment)).every((r) => r.state === "done")).toBe(true);
    expect(st.mandates.filter((m) => m.importer === "gorizont").every((m) => m.state === "ended")).toBe(true);
    // its people were told first, while they still worked there
    expect(st.mails.some((m) => m.to === "gorizont" && m.subject.en === "Your company was removed from Sila")).toBe(true);
  });
});

describe("removing someone Sila added at a public body", () => {
  beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
  beforeEach(() => { resetEnv(); st = seed(AT); });

  it("is Sila's, at customs, an agency, a line or a bank; never a trader's people or Sila's own", () => {
    expect(() => COMMANDS.removePersonAt(st, imp, "rsn", "p-pkuznetsov")).toThrow(/Sila removes people/);
    for (const [org, person] of [["gorizont", "p-volkov"], ["sila", "p-tarasov"], ["fts", "p-pkuznetsov"]]) expect(() => COMMANDS.removePersonAt(st, sila, org, person)).toThrow(/Sila removes people/);
    COMMANDS.removePersonAt(st, sila, "rsn", "p-pkuznetsov");
    expect(st.people["p-pkuznetsov"].left).toBeTruthy();
    expect(() => COMMANDS.removePersonAt(st, sila, "rsn", "p-pkuznetsov")).toThrow(/Sila removes people/);
    COMMANDS.removePersonAt(st, sila, "fts", "p-vasiliev");
    expect(st.people["p-vasiliev"].left).toBeTruthy();
  });
});

describe("removing a company, on the server", () => {
  const PW = "fixture-password-2026";
  let app: FastifyInstance, pool: Pool, close: () => Promise<void>;
  const config = loadConfig();
  const Browser = browsers(() => app, { password: PW, code: () => lastSignCode(pool) });
  const YOUSEF = "d.volkov@gorizont-trade.ru";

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

  it("its people's sign-ins go: their sessions end, the directory forgets it, and the address registers afresh", async () => {
    const volkov = new Browser();
    expect((await volkov.login(YOUSEF)).ok).toBe(true);
    expect((await volkov.call("GET", "/api/state")).statusCode).toBe(200);
    const kc = (await pool.query<{ kc_id: string }>("select kc_id from users where lower(email) = $1", [YOUSEF])).rows[0].kc_id;
    const broker = new Browser();
    await broker.login("a.orlov@tampartner.ru");

    // only Sila's staff
    expect((await broker.cmd("removeOrg", ["gorizont", "a test"])).statusCode).toBe(403);
    const admin = new Browser();
    await admin.login("a.grigorieva@sila.ru");
    const r = await admin.cmd("removeOrg", ["gorizont", "A test company"]);
    expect(r.statusCode, r.body).toBe(200);

    expect((await volkov.call("GET", "/api/state")).statusCode).toBe(401);
    expect((await pool.query("select 1 from users where lower(email) = $1", [YOUSEF])).rowCount).toBe(0);
    expect(await kcUser(config, kc).catch(() => null)).toBeFalsy();
    expect((await volkov.login(YOUSEF)).ok).toBe(false);
    // the broker still sees the files it worked on, cancelled, and finds the company in no list
    const seen = (await broker.call("GET", "/api/state")).json().state;
    expect(Object.values(seen.shipments as { importer: string; cancelled?: unknown }[]).filter((s) => s.importer === "gorizont").every((s) => !!s.cancelled)).toBe(true);
    const admins = (await admin.call("GET", "/api/state")).json().state;
    expect(admins.orgs.gorizont.removed).toBeTruthy();
    expect((admins.verifications as { org: string }[]).some((v) => v.org === "gorizont")).toBe(false);

    // the same address registers a new company
    const again = await new Browser().call("POST", "/api/auth/register", {
      kind: "trading", company: { name: "Gorizont Trade", cr: "CR-REMOVED-1", city: "Block 3, Street 12, Kotlyakovo", email: YOUSEF, licence: "IL-9", customsCode: "100009" },
      person: { name: "Dmitry Volkov", role: "", email: YOUSEF }, password: "a-long-new-password-1" });
    expect(again.statusCode, again.body).toBe(201);
    const made = (await pool.query<{ org: string }>("select p.org from people p join users u on u.id = p.user_id where lower(u.email) = $1", [YOUSEF])).rows;
    expect(made.length).toBe(1);
    expect(made[0].org).not.toBe("gorizont");
  });

  it("someone Sila removes at a public body loses their sign-in", async () => {
    const pkuznetsov = new Browser();
    expect((await pkuznetsov.login("p.kuznetsov@rsn.example")).ok).toBe(true);
    const admin = new Browser();
    await admin.login("a.grigorieva@sila.ru");
    expect((await admin.cmd("removePersonAt", ["rsn", "p-pkuznetsov"])).statusCode).toBe(200);
    expect((await pkuznetsov.call("GET", "/api/state")).statusCode).toBe(401);
    expect((await pool.query("select 1 from users where lower(email) = 'p.kuznetsov@rsn.example'")).rowCount).toBe(0);
    expect((await pkuznetsov.login("p.kuznetsov@rsn.example")).ok).toBe(false);
  });
});
