import { afterAll, beforeAll, describe, expect, it, onTestFinished } from "vitest";
import type { FastifyInstance } from "fastify";
import type { Pool } from "pg";
import { resetEnv, setEnv } from "@core/env";
import { verifyBundle } from "@ledger/index";
import { buildApp } from "../src/app";
import { loadConfig } from "../src/config";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { loadScenario } from "../src/core/fixtures";
import { allKcUsers, kcCredentialList, kcCredentials, kcUser, signOutKcUser, totpCredential, updateKcUser, wipeKcUsers } from "../src/auth/kc-admin";
import { createStaff } from "../src/auth/staff";
import { drainOutbox } from "../src/mail/outbox";
import { browsers } from "./browser";
import { freshDb, lastSignCode } from "./db";
import { codeAt, stepNow } from "./totp";
import { onePage } from "./one-page";
import { hitBy, LIMITS } from "../src/auth/ratelimit";
import { innOf, ogrnOf } from "./numbers";

// The API as a browser uses it: accounts (signing in at Keycloak, docs/adr/0015), sessions, the second factor,
// invitations, links, commands and uploads.

const PW = "fixture-password-2026";
let app: FastifyInstance, pool: Pool, close: () => Promise<void>;
const config = loadConfig();
const quiet = { info: () => {}, warn: () => {}, error: () => {} };
const Browser = browsers(() => app, { password: PW, code: () => lastSignCode(pool) });

/** A packing list's one line, as its form takes it: the goods, their packages and gross weight (form.ts, D591). */
const packed = (packages: number, grossKg: number) => [{ desc: { en: "LED lamps" }, hs: "", qty: 0, unit: "pcs", unitPrice: 0, value: 0, netKg: 0, grossKg, packages, origin: "" }];
/** A proforma's one line for the tyres: quantity, price and value, as its form takes them. */
const tyres = (qty: number, unitPrice: number) => [{ desc: { en: "Car tyres" }, hs: "", qty, unit: "pcs", unitPrice, value: qty * unitPrice, netKg: 0, grossKg: 0, packages: 0, origin: "" }];

beforeAll(async () => {
  resetEnv();
  ({ pool, close } = await freshDb());
  installServerEnv();
  loadTariffFile(tariffPath());
  await wipeKcUsers(config);
  await loadScenario(pool, "demo", { password: PW, config });
  app = await buildApp(config, pool);
});
afterAll(async () => { await app.close(); await close(); });

/** The link in the last e-mail queued for an address. */
async function lastTemplate(to: string) {
  return (await pool.query<{ t: string; data: unknown }>("select payload->>'template' as t, payload->'data' as data from outbox where kind = 'account' and lower(payload->>'to') = lower($1) order by id desc limit 1", [to])).rows[0];
}
async function lastLink(to: string): Promise<string> {
  const { rows } = await pool.query<{ payload: { data?: { url?: string } } }>("select payload from outbox where lower(payload->>'to') = lower($1) order by id desc limit 1", [to]);
  return rows[0]?.payload.data?.url ?? "";
}
const tokenIn = (url: string) => decodeURIComponent(new URL(url).searchParams.get("token") ?? "");
const kcIdOf = async (email: string) => (await pool.query<{ kc_id: string }>("select kc_id from users where lower(email) = lower($1)", [email])).rows[0].kc_id;

describe("registration", () => {
  const email = "owner@newco.example";
  it("registers a company, confirms the e-mail and signs in at Keycloak", async () => {
    const b = new Browser();
    const r = await b.call("POST", "/api/auth/register", { consent: true, kind: "trading", company: { name: "New Co Trading", cr: "1127746100020", city: "Moscow", email: "info@newco.example", customsCode: "7710000030" }, person: { name: "Galina Sokolova", role: "Managing partner", email }, password: "a-long-new-password-1" });
    expect(r.statusCode, r.body).toBe(201);
    // Keycloak knows the password, but Sila hasn't seen the address confirmed
    expect((await b.login(email, "a-long-new-password-1")).error).toBe("email_not_verified");
    const verify = await b.call("POST", "/api/auth/verify", { token: tokenIn(await lastLink(email)) });
    expect(verify.statusCode, verify.body).toBe(200);
    // the confirmed link opens the session itself: no second password (US-20); Keycloak signs the same account in after
    expect(verify.json()).toMatchObject({ signIn: "/trade/", signedIn: true });
    expect((await b.call("GET", "/api/state")).json().me.person).toBeTruthy();
    expect((await b.login(email, "a-long-new-password-1")).ok).toBe(true);
    const st = (await b.call("GET", "/api/state")).json();
    const org = Object.values(st.state.orgs as Record<string, { name: { en: string }; verified: string; id: string }>).find((o) => o.name.en === "New Co Trading")!;
    expect(org.verified).toBe("pending");
    // its papers are registering's next step, once signed in: none yet
    expect(st.state.papers.length).toBe(0);
    // Sila's queue has it
    const admin = new Browser();
    await admin.login("a.grigorieva@sila.ru");
    const q = (await admin.call("GET", "/api/state")).json().state.verifications.filter((v: { org: string }) => v.org === org.id);
    expect(q.length).toBe(1);
    // one company per ОГРН or ИНН (audit 29.12, BS-07, US-02): a second registration under them makes none and leaves no
    // account; the company's administrator hears who registered
    const again = (to: string, cr: string, inn: string) => new Browser().call("POST", "/api/auth/register", { consent: true, kind: "trading", company: { name: "New Co Again", cr, city: "Moscow", email: "info@newco2.example", customsCode: inn }, person: { name: "Pavel Again", role: "Manager", email: to }, password: "a-long-new-password-2" });
    for (const [to, cr, inn] of [["pavel@newco2.example", "1127746100020", innOf(9101)], ["pavel2@newco2.example", ogrnOf(9102), "7710000030"]]) {
      const r2 = await again(to, cr, inn);
      expect([r2.statusCode, r2.json().error]).toEqual([409, "company_exists"]);
      expect((await pool.query("select 1 from users where lower(email) = $1", [to])).rowCount).toBe(0);
    }
    const told = (await b.call("GET", "/api/state")).json().state.notices.filter((n: { title: { en: string } }) => n.title.en === "Someone registered your company again");
    expect(told.map((n: { body: { en: string } }) => /pavel@newco2\.example/.test(n.body.en) || /pavel2@newco2\.example/.test(n.body.en))).toEqual([true, true]);
    // registering again from an address never confirmed (US-01): the company it registered before is closed, not left in
    // Sila's queue
    const twice = (cr: string, inn: string, name: string) => new Browser().call("POST", "/api/auth/register", { consent: true, kind: "trading", company: { name, cr, city: "Moscow", email: "info@twice.example", customsCode: inn }, person: { name: "Irina Twice", role: "Owner", email: "irina@twice.example" }, password: "a-long-new-password-3" });
    expect((await twice(ogrnOf(9103), innOf(9103), "Twice Trading")).statusCode).toBe(201);
    expect((await twice(ogrnOf(9104), innOf(9104), "Twice Trading Right")).statusCode).toBe(201);
    const orgs = (await pool.query<{ name: string; removed: boolean }>("select data->'name'->>'en' as name, data->'removed' is not null as removed from orgs where data->'name'->>'en' like 'Twice Trading%' order by 1")).rows;
    expect(orgs).toEqual([{ name: "Twice Trading", removed: true }, { name: "Twice Trading Right", removed: false }]);
  });
  it("refuses a weak password, and says nothing about whether an address has an account", async () => {
    const b = new Browser();
    const base = { kind: "trading", company: { name: "X Co", cr: ogrnOf(1), city: "Block 1, Street 1, Saint Petersburg", email: "x@x.example", customsCode: innOf(100001) }, person: { name: "Xavier", role: "", email: "xavier@x.example" } };
    expect((await b.call("POST", "/api/auth/register", { consent: true, ...base, password: "short" })).json().error).toBe("weak_password");
    // an address with a confirmed account gets the same answer as a new one; its owner is told, nothing is made
    const users = (await pool.query("select count(*)::int as n from users")).rows[0].n;
    const taken = await b.call("POST", "/api/auth/register", { consent: true, ...base, person: { ...base.person, email }, password: "another-long-password" });
    expect([taken.statusCode, taken.json()]).toEqual([201, { verify: true }]);
    expect((await pool.query("select count(*)::int as n from users")).rows[0].n).toBe(users);
    expect((await pool.query("select payload->>'template' as t from outbox where kind = 'account' and ref = $1 order by id desc limit 1", [email])).rows[0].t).toBe("registerExisting");
    // nothing was left at Keycloak for the refused ones
    expect((await allKcUsers(config)).some((u) => u.email === "xavier@x.example")).toBe(false);
  });
});

describe("signing in", () => {
  it("answers the same for a wrong password and an unknown address, and holds an account off after ten", async () => {
    const b = new Browser();
    const unknown = await b.login("nobody@nowhere.example", "whatever-password");
    const wrong = await new Browser().login("i.tarasov@sila.ru", "wrong-password-123");
    expect(unknown.ok).toBe(false);
    expect(unknown.error).toBeTruthy();
    expect(wrong.error).toBe(unknown.error);
    for (let i = 0; i < 9; i++) await new Browser().login("i.tarasov@sila.ru", "wrong-password-123");
    expect((await new Browser().login("i.tarasov@sila.ru", PW)).ok).toBe(false);
  });
  it("a staff account signs in with its username too", async () => {
    await createStaff(pool, config, { email: "reviewer@sila.example", name: "Lyudmila Sokolova", username: "admin", password: "staff-password-2026" });
    const b = new Browser();
    expect((await b.login("Admin", "staff-password-2026")).ok).toBe(true);
    expect((await b.call("GET", "/api/state")).json().viewer.ws).toBe("admin");
    // again for the same address: a new password, and the old sessions end
    await createStaff(pool, config, { email: "reviewer@sila.example", name: "Lyudmila Sokolova", username: "admin", password: "staff-password-2027" });
    expect((await b.call("GET", "/api/state")).statusCode).toBe(401);
    expect((await new Browser().login("admin", "staff-password-2026")).ok).toBe(false);
    expect((await new Browser().login("admin", "staff-password-2027")).ok).toBe(true);
  });
  it("needs a seat and the CSRF header to change anything; signing out ends it here and at Keycloak", async () => {
    const b = new Browser();
    await b.login("a.orlov@tampartner.ru");
    const csrf = b.csrf;
    b.csrf = "";
    const say = ["dalprodukt", { en: "Filing today" }, "SF-26-0398"];
    expect((await b.cmd("sendMessage", say)).json().error).toBe("csrf");
    b.csrf = csrf;
    expect((await b.cmd("sendMessage", say)).json().changed).toBe(true);
    await b.call("POST", "/api/auth/logout");
    expect((await b.call("GET", "/api/state")).statusCode).toBe(401);
    // Keycloak asks for the password again: its session ended too
    expect((await b.login("a.orlov@tampartner.ru", "not-the-password-1")).ok).toBe(false);
  });
  it("a message to a person: only the two of them read it, colleagues on either side don't", async () => {
    const sokolova = new Browser(), orlov = new Browser(), kozlova = new Browser(), volkov = new Browser();
    await sokolova.login("e.sokolova@gorizont-trade.ru"); await orlov.login("a.orlov@tampartner.ru");
    await kozlova.login("m.kozlova@tampartner.ru"); await volkov.login("d.volkov@gorizont-trade.ru");
    const say = { en: "Alexey, a word about the next shipment" };
    expect((await sokolova.cmd("sendMessage", ["tpartner", say, null, null, "p-orlov"])).json().changed).toBe(true);
    const sees = async (b: InstanceType<typeof Browser>) => ((await b.call("GET", "/api/state")).json().state.messages as { text: { en: string }; toPerson?: string }[])
      .some((m) => m.text.en === say.en);
    expect([await sees(sokolova), await sees(orlov), await sees(kozlova), await sees(volkov)]).toEqual([true, true, false, false]);
    // told in Sila, not by e-mail: a message is not one of the key events mailed (the owner, 21 December 2026)
    const mailed = (await pool.query<{ email: string }>("select data->>'email' as email from mails where data->>'kind' = 'message' and data->'body'->>'en' = $1", [say.en])).rows.map((r) => r.email);
    expect(mailed).toEqual([]);
  });
  it("a session signed out at Keycloak ends at Sila at its next check", async () => {
    const b = new Browser();
    await b.login("p.morozov@avtodetal-import.ru");
    expect((await b.call("GET", "/api/state")).statusCode).toBe(200);
    await signOutKcUser(config, await kcIdOf("p.morozov@avtodetal-import.ru"));
    await pool.query("update sessions set kc_checked_at = now() - interval '10 minutes' where user_id = (select id from users where lower(email) = 'p.morozov@avtodetal-import.ru')");
    expect((await b.call("GET", "/api/state")).statusCode).toBe(401);
  });
  it("a disabled person can't sign in, even with Keycloak's session open, and a session already open ends at its next request (QA SEC-17)", async () => {
    const open = new Browser();
    expect((await open.login("n.belova@rsn.example")).ok).toBe(true);
    await pool.query("update users set disabled_at = now() where lower(email) = 'n.belova@rsn.example'");
    expect((await open.call("GET", "/api/auth/me")).statusCode).toBe(401);
    expect((await pool.query("select 1 from sessions s join users u on u.id = s.user_id where lower(u.email) = 'n.belova@rsn.example'")).rowCount).toBe(0);
    expect((await new Browser().login("n.belova@rsn.example")).error).toBe("no_account");
    await pool.query("update users set disabled_at = null where lower(email) = 'n.belova@rsn.example'");
    expect((await new Browser().login("n.belova@rsn.example")).ok).toBe(true);
  });
  it("an agency's desk doesn't open while agencies are set aside (docs/build/MVP-PLAN.md §1)", async () => {
    const officer = (await pool.query<{ id: string }>("select p.id from people p join users u on u.id = p.user_id where lower(u.email) = 'n.belova@rsn.example'")).rows[0].id;
    const b = new Browser();
    expect((await b.login("n.belova@rsn.example")).ok).toBe(true);
    // no seat is offered, none can be chosen, and a session already at the desk reads nothing
    expect((await b.call("GET", "/api/auth/me")).json().seats).toEqual([]);
    expect((await b.call("POST", "/api/auth/seat", { person: officer })).json().error).toBe("not_your_seat");
    await pool.query("update sessions set person = $1 where user_id = (select id from users where lower(email) = 'n.belova@rsn.example')", [officer]);
    expect([(await b.call("GET", "/api/state")).statusCode, (await b.call("GET", "/api/state")).json().error]).toEqual([403, "seat_gone"]);
    expect((await b.cmd("setBackstop", [5])).statusCode).toBe(403);
    // turned on, it opens as it did
    setEnv({ agencies: true });
    onTestFinished(() => setEnv({ agencies: false }));
    expect((await b.call("GET", "/api/state")).statusCode).toBe(200);
  });
  it("resets a forgotten password at Keycloak and signs every session out", async () => {
    const a = new Browser();
    expect((await a.login("d.volkov@gorizont-trade.ru")).ok).toBe(true);
    const b = new Browser();
    await b.call("POST", "/api/auth/password/forgot", { email: "d.volkov@gorizont-trade.ru" });
    const token = tokenIn(await lastLink("d.volkov@gorizont-trade.ru"));
    expect((await b.call("POST", "/api/auth/password/reset", { token, password: "short" })).json().error).toBe("weak_password");
    expect((await b.call("POST", "/api/auth/password/reset", { token, password: "a-brand-new-password-9" })).statusCode).toBe(200);
    expect((await b.call("POST", "/api/auth/password/reset", { token, password: "a-brand-new-password-9" })).json().error).toBe("link_expired");
    expect((await a.call("GET", "/api/state")).statusCode).toBe(401);
    expect((await new Browser().login("d.volkov@gorizont-trade.ru", PW)).ok).toBe(false);
    expect((await b.login("d.volkov@gorizont-trade.ru", "a-brand-new-password-9")).ok).toBe(true);
  });
  it("changes the password on Keycloak's own page, from the account page: told by e-mail, the other sessions ended", async () => {
    const b = new Browser(), elsewhere = new Browser();
    await b.login("m.kozlova@tampartner.ru");
    await elsewhere.login("m.kozlova@tampartner.ru");
    const go = await b.call("GET", "/api/auth/oidc/action?do=password");
    expect(go.headers.location).toMatch(/kc_action=UPDATE_PASSWORD/);
    const r = await b.throughKeycloak(go.headers.location as string, { username: "m.kozlova@tampartner.ru", password: PW, newPassword: "kozlova-new-password-2026" });
    expect(r.location).toBe("/account/?done=1");
    expect((await b.call("GET", "/api/state")).statusCode).toBe(200);
    // (lost when sign-in moved to Keycloak: the gap audit of 7 November)
    expect(await lastTemplate("m.kozlova@tampartner.ru")).toEqual({ t: "passwordChanged", data: {} });
    expect((await elsewhere.call("GET", "/api/state")).statusCode).toBe(401);
    expect((await new Browser().login("m.kozlova@tampartner.ru", "kozlova-new-password-2026")).ok).toBe(true);
    expect((await b.call("GET", "/api/auth/oidc/action?do=nothing")).json().error).toBe("invalid");
  });
});

describe("two-step sign-in", () => {
  it("asks for the authenticator code at Keycloak; Sila sees it is set up", async () => {
    const secret = "JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP";
    const kc = await kcIdOf("n.popov@tampartner.ru");
    await updateKcUser(config, kc, { credentials: [totpCredential(secret)] });
    expect(await kcCredentials(config, kc)).toContain("otp");
    const c = new Browser();
    expect((await c.login("n.popov@tampartner.ru")).error).toBe("otp");
    const d = new Browser();
    d.otp = () => "000000";
    expect((await d.login("n.popov@tampartner.ru")).ok).toBe(false);
    const e = new Browser();
    e.otp = () => codeAt(secret, stepNow());
    expect((await e.login("n.popov@tampartner.ru")).ok).toBe(true);
    expect((await e.me()).json().mfa).toMatchObject({ enabled: true });
  });
  it("is turned on from the account page at Keycloak, and the person is told by e-mail", async () => {
    const b = new Browser();
    await b.login("i.smirnov@sevput-logistics.ru");
    const go = await b.call("GET", "/api/auth/oidc/action?do=code");
    expect(go.headers.location).toMatch(/kc_action=CONFIGURE_TOTP/);
    b.enrol = true;
    const r = await b.throughKeycloak(go.headers.location as string, { username: "i.smirnov@sevput-logistics.ru", password: PW });
    expect(r.location).toBe("/account/?done=1");
    expect(await kcCredentials(config, await kcIdOf("i.smirnov@sevput-logistics.ru"))).toContain("otp");
    expect(await lastTemplate("i.smirnov@sevput-logistics.ru")).toEqual({ t: "mfaChanged", data: { on: true } });
  });
  // (found by hand, 7 November: turned off, the recovery codes stayed, and every sign-in asked for one)
  it("turned off at Keycloak, its recovery codes go with it: the next sign-in asks for the password alone", async () => {
    const secret = "JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP";
    const kc = await kcIdOf("n.popov@tampartner.ru");
    const b = new Browser();
    b.otp = () => codeAt(secret, stepNow());
    // (a code is used once: the test before signed in with this window's)
    await new Promise((r) => setTimeout(r, 30_000 - (Date.now() % 30_000) + 500));
    expect((await b.login("n.popov@tampartner.ru")).ok).toBe(true);
    const rec = await b.throughKeycloak((await b.call("GET", "/api/auth/oidc/action?do=recovery")).headers.location as string, { username: "n.popov@tampartner.ru", password: PW });
    expect(rec.location, rec.error).toBe("/account/?done=1");
    expect(await kcCredentials(config, kc)).toEqual(expect.arrayContaining(["otp", "recovery-authn-codes"]));
    const otp = (await kcCredentialList(config, kc)).find((c) => c.type === "otp")!;
    const off = await b.throughKeycloak((await b.call("GET", `/api/auth/oidc/action?do=remove&credential=${otp.id}`)).headers.location as string, { username: "n.popov@tampartner.ru", password: PW });
    expect(off.location, off.error).toBe("/account/?done=1");
    expect(await kcCredentials(config, kc)).not.toContain("otp");
    expect(await kcCredentials(config, kc)).not.toContain("recovery-authn-codes");
    expect(await lastTemplate("n.popov@tampartner.ru")).toEqual({ t: "mfaChanged", data: { on: false } });
    expect((await new Browser().login("n.popov@tampartner.ru")).ok).toBe(true);
  }, 90_000);
  it("is nobody's obligation: a customs officer signs in to production with the password alone", async () => {
    const prod = await buildApp({ ...config, NODE_ENV: "production" }, pool);
    try {
      const P = browsers(() => prod, { password: PW, code: () => lastSignCode(pool) });
      const b = new P();
      expect((await b.login("m.petrov@customs.gov.ru")).ok).toBe(true);
      expect((await b.me()).json().mfa).toEqual({ enabled: false, done: true });
      const kc = await kcUser(config, await kcIdOf("m.petrov@customs.gov.ru"));
      expect(kc.requiredActions ?? []).not.toContain("CONFIGURE_TOTP");
      // nor Sila's staff
      expect((await new P().login("a.grigorieva@sila.ru")).ok).toBe(true);
    } finally {
      await prod.close();
    }
  });
});

describe("invitations", () => {
  it("a brokerage invited by an importer registers as a brokerage, from its link, and only as one", async () => {
    const imp = new Browser();
    await imp.login("e.sokolova@gorizont-trade.ru");
    const broker = (await imp.cmd("inviteBroker", ["Kolpino Clearing", "ops@kolpino-clearing.example"])).json().result as string;
    const href = (await pool.query<{ href: string }>("select data->>'href' as href from mails where to_org = $1 and data->>'kind' = 'invite_broker' order by at desc limit 1", [broker])).rows[0].href;
    const token = decodeURIComponent(href.replace("/register/?invite=", ""));
    // the importer can send the invitation's link itself (copied, or shared): a one-time link of its own, for this
    // brokerage only; nobody else gets one
    const shared = await imp.call("POST", `/api/invitations/${broker}/link`);
    expect(shared.statusCode, shared.body).toBe(200);
    const sharedToken = decodeURIComponent(new URL(shared.json().url).searchParams.get("invite") ?? "");
    expect(sharedToken).not.toBe(token);
    expect((await new Browser().call("GET", `/api/auth/invite?token=${encodeURIComponent(sharedToken)}`)).json()).toMatchObject({ kind: "broker", email: "ops@kolpino-clearing.example" });
    const other = new Browser();
    await other.login("a.orlov@tampartner.ru");
    expect((await other.call("POST", `/api/invitations/${broker}/link`)).statusCode).toBe(404);
    expect((await imp.call("POST", "/api/invitations/tpartner/link")).statusCode).toBe(404);
    const b = new Browser();
    const inv = (await b.call("GET", `/api/auth/invite?token=${encodeURIComponent(token)}`)).json();
    expect(inv.kind).toBe("broker");
    expect(inv.by.en).toMatch(/Gorizont/);
    const reg = { company: { name: "Kolpino Clearing", cr: ogrnOf(881201), city: "Kolpino", email: "ops@kolpino-clearing.example", licence: "CB-2026-118", customsCode: innOf(100118) }, person: { name: "Yuri Alekseev", role: "Authorised signatory", email: "volkov@kolpino-clearing.example" }, password: "kolpino-clearing-2026", invite: token };
    expect((await b.call("POST", "/api/auth/register", { consent: true, ...reg, kind: "trading" })).json().error).toBe("invitation_kind");
    const ok = await b.call("POST", "/api/auth/register", { consent: true, ...reg, kind: "broker" });
    expect(ok.statusCode, ok.body).toBe(201);
    const o = (await pool.query<{ data: { member: boolean; kind: string } }>("select data from orgs where id = $1", [broker])).rows[0].data;
    expect(o).toMatchObject({ member: true, kind: "broker" });
    // registered: there is no invitation left to send
    expect((await imp.call("POST", `/api/invitations/${broker}/link`)).statusCode).toBe(404);
  });
  it("a brokerage appointed by its e-mail alone, signed, finds the appointment waiting once it registers, and its client hears", async () => {
    const imp = new Browser();
    await imp.login("e.sokolova@gorizont-trade.ru");
    const res = (await imp.cmd("appointBrokerByEmail", ["desk@mytishchi-clearing.example", true])).json();
    expect(res.result?.state, JSON.stringify(res)).toBe("requested");
    const broker = res.result.broker as string;
    const mail = (await pool.query<{ data: { href: string; subject: { en: string } } }>("select data from mails where to_org = $1 and data->>'kind' = 'invite_broker' order by at desc limit 1", [broker])).rows[0].data;
    expect(mail.subject.en).toMatch(/has appointed you as its customs broker/);
    const token = decodeURIComponent(mail.href.replace("/register/?invite=", ""));
    // the importer has the invitation's link to send itself too, its appointment already signed
    const shared = await imp.call("POST", `/api/invitations/${broker}/link`);
    expect(shared.statusCode, shared.body).toBe(200);
    // the invitation names who appointed it, and no name for the brokerage: it names itself as it registers
    const b = new Browser();
    const inv = (await b.call("GET", `/api/auth/invite?token=${encodeURIComponent(token)}`)).json();
    expect(inv).toMatchObject({ kind: "broker", signed: true, orgName: null });
    expect(inv.by.en).toMatch(/Gorizont/);
    // (the file's other sign-ups come from the same test address: this one isn't counted against their hour)
    onTestFinished(() => pool.query("delete from rate_limits where key like 'register:%'").then(() => undefined));
    const reg = { consent: true, kind: "broker", company: { name: "Mytishchi Clearing", cr: ogrnOf(881277), city: "Mytishchi", email: "desk@mytishchi-clearing.example", licence: "CB-2026-177", customsCode: innOf(100177) }, person: { name: "Boris Solovyov", role: "Authorised signatory", email: "smirnov@mytishchi-clearing.example" }, password: "mytishchi-clearing-2026", invite: token };
    const ok = await b.call("POST", "/api/auth/register", reg);
    expect(ok.statusCode, ok.body).toBe(201);
    expect((await pool.query<{ data: { name: { en: string } } }>("select data from orgs where id = $1", [broker])).rows[0].data.name.en).toBe("Mytishchi Clearing");
    // the client hears it is on Sila; the appointment is asked of it once Sila has verified it, as it can't answer
    // before (M33)
    const asked = (await pool.query<{ data: { subject: { en: string }; email: string } }>("select data from mails where to_org = $1 and data->>'kind' = 'appointment_asked'", [broker])).rows.map((r) => r.data);
    expect(asked).toEqual([]);
    const told = (await pool.query<{ data: { subject: { en: string } } }>("select data from mails where to_org = 'gorizont' and data->>'kind' = 'registered' order by at desc limit 1")).rows[0]?.data;
    expect(told?.subject.en).toMatch(/^Mytishchi Clearing registered on Sila/);
  });
  it("a brokerage two importers invited registers only from Sila's e-mail to its own mailbox, never from one importer's copied link", async () => {
    const a = new Browser();
    await a.login("e.sokolova@gorizont-trade.ru");
    const broker = (await a.cmd("inviteBroker", ["Pushkino Clearing", "desk@pushkino-clearing.example"])).json().result as string;
    const copied = await a.call("POST", `/api/invitations/${broker}/link`);
    expect(copied.statusCode, copied.body).toBe(200);
    const copiedToken = decodeURIComponent(new URL(copied.json().url).searchParams.get("invite") ?? "");
    // another importer invites the same brokerage: one record, and neither importer holds a link to it any more
    const b = new Browser();
    await b.login("p.morozov@avtodetal-import.ru");
    expect((await b.cmd("inviteBroker", ["Pushkino Clearing", "desk@pushkino-clearing.example"])).json().result).toBe(broker);
    expect((await new Browser().call("GET", `/api/auth/invite?token=${encodeURIComponent(copiedToken)}`)).statusCode).toBe(410);
    expect((await b.call("POST", `/api/invitations/${broker}/link`)).statusCode).toBe(404);
    expect((await a.call("POST", `/api/invitations/${broker}/link`)).statusCode).toBe(404);
    // the e-mail Sila sent to the brokerage's own address still registers it
    const href = (await pool.query<{ href: string }>("select data->>'href' as href from mails where to_org = $1 and data->>'kind' = 'invite_broker' order by at desc limit 1", [broker])).rows[0].href;
    expect((await new Browser().call("GET", `/api/auth/invite?token=${href.replace("/register/?invite=", "")}`)).json().kind).toBe("broker");
  });
  it("an account someone made with an address but never confirmed doesn't catch that address's invitation", async () => {
    // someone registers with an address Sila will later invite, and never confirms it
    const squat = new Browser();
    const reg = await squat.call("POST", "/api/auth/register", { consent: true, kind: "trading", company: { name: "Squat Trading", cr: "1127746100041", city: "Moscow", email: "info@squat.example", customsCode: "7710000054" }, person: { name: "Not Hessa", role: "Owner", email: "hessa@gorizont-trade.ru" }, password: "squatters-password-2026" });
    expect(reg.statusCode, reg.body).toBe(201);
    // the company then invites its real colleague at that address
    const admin = new Browser();
    await admin.login("e.sokolova@gorizont-trade.ru");
    expect((await admin.cmd("addMember", [{ name: "Ksenia Morozova", email: "hessa@gorizont-trade.ru", title: "Imports" }])).json().changed).toBe(true);
    const token = tokenIn(await lastLink("hessa@gorizont-trade.ru"));
    const hessa = new Browser();
    // the invitation asks for a password of her own, as for anyone new
    expect((await hessa.call("GET", `/api/auth/invite?token=${encodeURIComponent(token)}`)).json().existing).toBe(false);
    expect((await hessa.call("POST", "/api/auth/invite/accept", { token })).json().error).toBe("password_needed");
    expect((await hessa.call("POST", "/api/auth/invite/accept", { token, password: "orchard-lamp-river-2026" })).statusCode).toBe(200);
    // the squatter's password no longer opens anything; hers does
    expect((await new Browser().login("hessa@gorizont-trade.ru", "squatters-password-2026")).ok).toBe(false);
    expect((await hessa.login("hessa@gorizont-trade.ru", "orchard-lamp-river-2026")).ok).toBe(true);
    expect((await hessa.call("GET", "/api/state")).json().me.org).toBe("gorizont");
  });
  it("an admin adds a colleague, who sets a password from the e-mail and works in the same company", async () => {
    const admin = new Browser();
    await admin.login("e.sokolova@gorizont-trade.ru");
    const r = await admin.cmd("addMember", [{ name: "Nina Rybakova", email: "nina@gorizont-trade.ru", title: "Logistics" }]);
    expect(r.json().changed).toBe(true);
    const token = tokenIn(await lastLink("nina@gorizont-trade.ru"));
    const nina = new Browser();
    expect((await nina.call("GET", `/api/auth/invite?token=${encodeURIComponent(token)}`)).json().org.en).toMatch(/Gorizont/);
    const ok = await nina.call("POST", "/api/auth/invite/accept", { token, password: "harbour-lights-2026-x" });
    expect(ok.statusCode, ok.body).toBe(200);
    // a new account made from the invitation is in at once (US-20)
    expect(ok.json()).toMatchObject({ signIn: "/trade/", signedIn: true });
    expect((await nina.call("GET", "/api/state")).json().me.org).toBe("gorizont");
    expect((await nina.login("nina@gorizont-trade.ru", "harbour-lights-2026-x")).ok).toBe(true);
    const st = (await nina.call("GET", "/api/state")).json();
    expect(st.me.org).toBe("gorizont");
    // in from the invitation: no longer shown as invited, so there's nothing left for joined to do
    expect(st.state.people[st.me.person].invited).toBeUndefined();
    expect((await nina.cmd("joined", [])).json().changed).toBe(false);
  });
  it("Sila adds the head of a customs post", async () => {
    const admin = new Browser();
    await admin.login("a.grigorieva@sila.ru");
    const r = await admin.cmd("addPersonAt", ["fts", { name: "Semyon Antonov", email: "s.antonov@customs.gov.ru", post: "novorossiysk" }]);
    expect(r.json().changed, r.body).toBe(true);
    const token = tokenIn(await lastLink("s.antonov@customs.gov.ru"));
    const head = new Browser();
    expect((await head.call("POST", "/api/auth/invite/accept", { token, password: "post-head-password-2026" })).statusCode).toBe(200);
    await head.login("s.antonov@customs.gov.ru", "post-head-password-2026");
    const st = (await head.call("GET", "/api/state")).json();
    expect(st.viewer).toMatchObject({ ws: "customs", post: "novorossiysk" });
    // the desk opens on the head's own post: its files, and how many are open at each post
    const files = st.state.shipments as { post: string; customs: { shared: boolean } }[];
    expect(files.every((s) => s.customs.shared && s.post === "novorossiysk")).toBe(true);
    expect(st.posts).toEqual(["novorossiysk"]);
    expect(Object.keys(st.postCounts).length).toBeGreaterThan(1);
    // every file sent to customs, whatever its post, when the desk shows every post
    const all = (await head.call("GET", "/api/state?posts=all")).json();
    expect(all.posts).toBe("all");
    expect(new Set((all.state.shipments as { post: string }[]).map((s) => s.post)).size).toBeGreaterThan(1);
  });
  it("someone already on Sila takes an invitation from inside it, and picks the seat", async () => {
    const admin = new Browser();
    await admin.login("a.grigorieva@sila.ru");
    // Noor works at Gorizont (her invitation above); customs adds her too, at her address as she wrote it
    expect((await admin.cmd("addPersonAt", ["fts", { name: "Nina Rybakova", email: "Nina@gorizont-trade.ru" }])).json().changed).toBe(true);
    const nina = new Browser();
    await nina.login("nina@gorizont-trade.ru", "harbour-lights-2026-x");
    const me = (await nina.call("GET", "/api/auth/me")).json();
    expect(me.seats.map((x: { org: string }) => x.org)).toEqual(["gorizont"]);
    expect(me.invitations).toHaveLength(1);
    const inv = me.invitations[0];
    expect(inv).toMatchObject({ org: "fts", ws: "customs", invited: true, role: null });
    // each seat says what its company is, not only the workspace it opens in
    expect(me.seats[0]).toMatchObject({ org: "gorizont", ws: "trade", role: "importer" });
    // the invitation is for her address only: someone else signed in can't take it
    const other = new Browser();
    await other.login("p.morozov@avtodetal-import.ru");
    expect((await other.call("GET", "/api/auth/me")).json().invitations).toEqual([]);
    expect((await other.call("POST", "/api/auth/invitations/accept", { person: inv.person })).statusCode).toBe(410);
    // she takes it: a second seat, in use once chosen, and the team no longer shows her as invited
    expect((await nina.call("POST", "/api/auth/invitations/accept", { person: inv.person })).statusCode).toBe(200);
    const after = (await nina.call("GET", "/api/auth/me")).json();
    expect(after.seats.map((x: { org: string }) => x.org).sort()).toEqual(["fts", "gorizont"]);
    expect(after.invitations).toEqual([]);
    expect((await nina.call("POST", "/api/auth/seat", { person: inv.person })).statusCode).toBe(200);
    const st = (await nina.call("GET", "/api/state")).json();
    expect(st.viewer).toMatchObject({ ws: "customs" });
    expect(st.state.people[inv.person].invited).toBeUndefined();
    // the same login at its other seat in a second session, both reading at once: each reads its own seat's files, never
    // the other's (SEC-24)
    const home = new Browser();
    await home.login("nina@gorizont-trade.ru", "harbour-lights-2026-x");
    expect((await home.call("POST", "/api/auth/seat", { person: me.seats[0].person })).statusCode).toBe(200);
    for (let i = 0; i < 3; i++) {
      const [atCustoms, atHome] = (await Promise.all([nina.call("GET", "/api/state"), home.call("GET", "/api/state")])).map((r) => r.json().state.shipments as { id: string; importer: string }[]);
      const theirs = atCustoms.find((s) => s.importer !== "gorizont");
      expect(theirs).toBeDefined();
      expect(atHome.some((s) => s.id === theirs!.id)).toBe(false);
    }
    // and the e-mail's link is used up with it
    expect((await new Browser().call("GET", `/api/auth/invite?token=${encodeURIComponent(tokenIn(await lastLink("nina@gorizont-trade.ru")))}`)).statusCode).toBe(410);
    expect((await nina.call("POST", "/api/auth/invitations/accept", { person: inv.person })).statusCode).toBe(410);
  });
});

describe("request links", () => {
  it("a supplier works its file through its link, and only that file", async () => {
    const s = new Browser();
    s.link = "t-0412";
    const st = (await s.call("GET", "/api/state")).json().state;
    expect(st.shipments.map((x: { id: string }) => x.id)).toEqual(["SF-26-0412"]);
    // (its packing list: the lamps from China need no certificate of origin, ТК ЕАЭС ст. 29, Решение Совета ЕЭК № 49 п.
    // 23; графы 31, 35 и 38 ДТ, Решение КТС № 257)
    expect((await s.cmd("submitDocument", ["SF-26-0412", "PL"])).json().error).toBe("invalid_arguments");
    expect((await s.cmd("submitDocument", ["SF-26-0412", "PL", null, null, null, { number: "NB-PL-26-1", packages: 10, grossKg: 100, lines: packed(10, 100) }])).json().changed).toBe(true);
    expect((await s.cmd("confirmCodes", ["SF-26-0412"])).json().error).toBe("not_from_a_link");
    // an act that speaks for the supplier, from a browser that never typed the code Sila e-mailed it (audit 29.12, BS-08):
    // not taken; once the code is typed there, it is, for LINK_SITTING_HOURS
    const holder = new Browser();
    holder.link = "t-0412";
    const say = { args: ["gorizont", { en: "The invoice comes tomorrow", ru: "Инвойс будет завтра" }, "SF-26-0412"], key: "k-bs08-link-code" };
    expect((await holder.call("POST", "/api/commands/sendMessage", say)).json().error).toBe("link_code_needed");
    expect((await s.call("POST", "/api/commands/sendMessage", say)).json().changed).toBe(true);
    expect((await s.cmd("updateDates", ["SF-26-0361", "2026-10-06T06:00:00.000Z", "2026-10-26T06:00:00.000Z"])).json().error).toBe("outside_the_link");
    s.link = "t-not-a-real-link";
    expect((await s.call("GET", "/api/state")).statusCode).toBe(404);
  });
  it("someone signed in at another company only looks through a party's link: what they send from it isn't taken", async () => {
    const imp = new Browser();
    await imp.login("e.sokolova@gorizont-trade.ru");
    imp.link = "t-0412";
    expect((await imp.call("GET", "/api/state")).statusCode).toBe(200);
    const sent = await imp.cmd("submitDocument", ["SF-26-0412", "PL", null, null, null, { number: "NB-PL-26-9", packages: 10, grossKg: 100, lines: packed(10, 100) }]);
    expect([sent.statusCode, sent.json().error]).toEqual([403, "preview_only"]);
  });
  it("a link stops working once its party is off the file, the file is cancelled, or a bank's space has closed", async () => {
    const imp = new Browser();
    await imp.login("p.morozov@avtodetal-import.ru");
    const first = (await imp.cmd("inviteOrg", ["Chonburi Rubber Ltd", "TH", "sales@chonburi-rubber.example", "exporter"])).json().result as string;
    const next = (await imp.cmd("inviteOrg", ["Rayong Rubber Ltd", "TH", "sales@rayong-rubber.example", "exporter"])).json().result as string;
    const file = (await imp.cmd("createShipment", [{ mode: "sea", country: "TH", locode: "THLCH", post: "spb", etd: "2026-10-12T06:00:00.000Z", eta: "2026-11-05T06:00:00.000Z", exporter: first, broker: "deklarant", currency: "USD", incoterm: "FOB Laem Chabang", codes: ["4011100003"], share: false, payment: "open" }])).json().result as string;
    const linkOf = async (org: string) => ((await imp.call("GET", "/api/state")).json().state.requests as { shipment: string; to: string; token: string; state: string }[]).find((r) => r.shipment === file && r.to === org && r.state === "open")!.token;
    const s = new Browser();
    s.link = await linkOf(first);
    expect((await s.call("GET", "/api/state")).statusCode).toBe(200);
    // the importer changes supplier: the first one's link opens nothing, and says it is no longer on the shipment
    // (manual run E2: a new token made it read "not valid, may have expired")
    expect((await imp.cmd("correctDetails", [file, { exporter: next }])).json().changed).toBe(true);
    const gone = await s.call("GET", "/api/state");
    expect([gone.statusCode, gone.json().error]).toEqual([410, "link_closed"]);
    expect((await new Browser().call("POST", "/api/auth/claim", { link: s.link, name: "Someone" })).statusCode).toBe(410);
    // the new supplier's works until the file is cancelled
    s.link = await linkOf(next);
    expect((await s.call("GET", "/api/state")).statusCode).toBe(200);
    expect((await imp.cmd("cancelShipment", [file, "The order fell through"])).json().changed).toBe(true);
    expect((await s.call("GET", "/api/state")).json().error).toBe("file_cancelled");
    // a bank's exchange space: the bank issuing the credit keeps it while the credit runs (UCP 600 Art. 14–16); the
    // importer can't close it under it
    const bank = new Browser();
    bank.link = "t-0415-bank";
    expect((await bank.call("GET", "/api/state")).statusCode).toBe(200);
    expect((await imp.cmd("closeBankSpace", ["SF-26-0415", "severny"])).json().refused).toBe("bank_at_work");
    expect((await bank.call("GET", "/api/state")).statusCode).toBe(200);
  });
  it("people signed in behind one address (a customs post, a large office) look things up each within their own allowance", async () => {
    const post = "198.51.100.40";
    const officer = new Browser(), colleague = new Browser(), visitor = new Browser();
    officer.ip = post; colleague.ip = post; visitor.ip = post;
    expect((await officer.login("m.petrov@customs.gov.ru")).ok).toBe(true);
    expect((await colleague.login("n.ivanova@customs.gov.ru")).ok).toBe(true);
    const look = (b: typeof officer) => b.call("GET", "/api/verify?q=NO-SUCH-DOCUMENT");
    const codes: number[] = [];
    for (let i = 0; i < 121; i++) codes.push((await look(officer)).statusCode);
    expect(codes.slice(0, 120).every((c) => c !== 429)).toBe(true);
    expect(codes[120]).toBe(429);
    // the officer's look-ups are its own: the colleague at the same post, and the public page from it, still look up
    expect((await look(colleague)).statusCode).not.toBe(429);
    expect((await look(visitor)).statusCode).not.toBe(429);
  });
  it("an address guessing at links is held off; one working on real links is not", async () => {
    const s = new Browser();
    s.ip = "203.0.113.7"; s.link = "t-0412";
    for (let i = 0; i < 40; i++) expect((await s.call("GET", "/api/state")).statusCode).toBe(200);
    s.link = "t-a-guess";
    const codes: number[] = [];
    for (let i = 0; i < 101; i++) codes.push((await s.call("GET", "/api/state")).statusCode);
    expect(codes.slice(0, 100).every((c) => c === 404)).toBe(true);
    expect(codes[100]).toBe(429);
    s.link = "t-0412";
    expect((await s.call("GET", "/api/state")).statusCode).toBe(429);
    const other = new Browser();
    other.ip = "203.0.113.8"; other.link = "t-0412";
    expect((await other.call("GET", "/api/state")).statusCode).toBe(200);
  });
  it("a person's screen reads are held to the server's work they cost, not only to how many (AR-06)", async () => {
    const b = new Browser();
    await b.login("p.morozov@avtodetal-import.ru");
    const who = `user:${(await b.call("GET", "/api/auth/me")).json().user.id}`;
    onTestFinished(() => pool.query("delete from rate_limits where key like 'statework:%'").then(() => undefined));
    expect((await b.call("GET", "/api/state")).statusCode).toBe(200);
    const spent = async () => Number((await pool.query<{ n: number }>("select coalesce(sum(count), 0) as n from rate_limits where key = $1", [`statework:${who}`])).rows[0].n);
    expect(await spent()).toBeGreaterThan(0);
    // a few heavy reads use the allowance up: the next waits, though far fewer reads than the count allows
    await hitBy(pool, LIMITS.stateWork(who), LIMITS.stateWork(who).max);
    expect((await b.call("GET", "/api/state")).statusCode).toBe(429);
  });
  it("a supplier may work from an account too: asking for it e-mails the company's contact, as any party's", async () => {
    const imp = new Browser();
    await imp.login("p.morozov@avtodetal-import.ru");
    const org = (await imp.cmd("inviteOrg", ["Chiang Mai Teak Co", "TH", "sales@cmteak.example", "exporter"])).json().result as string;
    const made = await imp.cmd("createShipment", [{ mode: "sea", country: "TH", locode: "THLCH", post: "spb", etd: "2026-10-12T06:00:00.000Z", eta: "2026-11-05T06:00:00.000Z", exporter: org, broker: "deklarant", currency: "USD", incoterm: "FOB Laem Chabang", codes: ["4011100003"], share: false, payment: "open" }]);
    expect(made.statusCode, made.body).toBe(200);
    const link = ((await imp.call("GET", "/api/state")).json().state.requests as { shipment: string; to: string; token: string }[]).find((r) => r.shipment === made.json().result && r.to === org)!.token;
    const r = await new Browser().call("POST", "/api/auth/claim", { link, name: "Somchai Teak" });
    expect(r.statusCode, r.body).toBe(200);
    expect(r.json()).toEqual({ sent: true });
    expect(await lastLink("sales@cmteak.example")).toMatch(/\/accept\/\?token=/);
    // (R22a, D274) its link's page, reloaded, knows the e-mail went: it says to check the inbox, not to register again;
    // asked again it sends no second e-mail, and sends one more only when asked to, under the name given first
    const mails = async () => Number((await pool.query<{ n: string }>("select count(*) as n from outbox where lower(payload->>'to') = 'sales@cmteak.example'")).rows[0].n);
    const page = new Browser(); page.link = link;
    expect((await page.call("GET", "/api/state")).json().claimSent).toMatch(/^\d{4}-\d\d-\d\dT/);
    const sent = await mails(), first = await lastLink("sales@cmteak.example");
    const twice = await new Browser().call("POST", "/api/auth/claim", { link, name: "Somchai Teak" });
    expect([twice.statusCode, twice.json().sent, await mails()]).toEqual([200, true, sent]);
    const again = await new Browser().call("POST", "/api/auth/claim", { link, again: true });
    expect([again.statusCode, await mails()]).toEqual([200, sent + 1]);
    expect(await lastLink("sales@cmteak.example")).not.toBe(first);
    // (the e-mail sent again replaces the first: its link no longer makes the account)
    expect((await new Browser().call("POST", "/api/auth/invite/accept", { token: tokenIn(first), password: "chiang-mai-teak-2026-x" })).statusCode).not.toBe(200);
    // once the account is made from it, nothing is waiting: the page has no e-mail to point to
    expect((await new Browser().call("POST", "/api/auth/invite/accept", { token: tokenIn(await lastLink("sales@cmteak.example")), password: "chiang-mai-teak-2026-x" })).statusCode).toBe(200);
    expect((await page.call("GET", "/api/state")).json().claimSent).toBeUndefined();
  });
  it("a party the file's eBL passes through registers from its link before it acts on the eBL; its documents it sends meanwhile", async () => {
    const imp = new Browser();
    await imp.login("p.morozov@avtodetal-import.ru");
    const open = (exporter: string, billKind: string) => imp.cmd("createShipment", [{ mode: "sea", country: "TH", locode: "THLCH", post: "spb", etd: "2026-10-12T06:00:00.000Z", eta: "2026-11-05T06:00:00.000Z", exporter, broker: "deklarant", currency: "USD", incoterm: "FOB Laem Chabang", codes: ["4011100003"], share: false, payment: "open", billKind }]);
    const linkOf = async (file: string, org: string) => ((await imp.call("GET", "/api/state")).json().state.requests as { shipment: string; to: string; token: string }[]).find((r) => r.shipment === file && r.to === org)!.token;
    // (its proforma, the first of its documents on any payment: the packing list waits for the commercial invoice, which
    // decides it, графы 31, 35 и 38 ДТ, Решение КТС № 257)
    const pl = { number: "HY-PI-26-0091", currency: "USD", total: 18000, lines: tyres(600, 30) };
    // the buyer and seller agreed on an eBL, to the supplier's order: its link opens the file and takes its documents,
    // and it acts on the eBL's title only once it registered
    const seller = (await imp.cmd("inviteOrg", ["Hat Yai Rubber Co", "TH", "export@hatyai-rubber.example", "exporter"])).json().result as string;
    const file = (await open(seller, "ebl")).json().result as string;
    const s = new Browser();
    s.link = await linkOf(file, seller);
    expect((await s.call("GET", "/api/state")).statusCode).toBe(200);
    expect((await s.cmd("submitDocument", [file, "PROFORMA", null, null, null, pl])).json().changed).toBe(true);
    const refused = await s.cmd("endorseEbl", [file, "kap"]);
    expect([refused.statusCode, refused.json().error]).toEqual([403, "register_first"]);
    // it writes to the buyer meanwhile, and registers: its contact sets the password from the e-mail
    expect((await s.cmd("sendMessage", [(await imp.call("GET", "/api/state")).json().me.org, { en: "Registering now" }, file])).statusCode).toBe(200);
    // from its own address: account requests are limited per address, and the tests below make theirs from the default one
    const office = new Browser(); office.ip = "203.0.113.31";
    expect((await office.call("POST", "/api/auth/claim", { link: s.link, name: "Somchai Rattana" })).statusCode).toBe(200);
    const accepted = await new Browser().call("POST", "/api/auth/invite/accept", { token: tokenIn(await lastLink("export@hatyai-rubber.example")), password: "hat-yai-rubber-2026-x" });
    expect(accepted.statusCode, accepted.body).toBe(200);
    // registered, the act goes to the rules (no eBL is issued yet: refused there, not for registration)
    expect((await s.cmd("endorseEbl", [file, "kap"])).json().error).not.toBe("register_first");
    // on the same terms with a paper bill agreed, the supplier works from its link as it is (an account stays its choice)
    const cash = (await imp.cmd("inviteOrg", ["Songkhla Latex Co", "TH", "export@songkhla-latex.example", "exporter"])).json().result as string;
    const paid = (await open(cash, "paper")).json().result as string;
    const c = new Browser();
    c.link = await linkOf(paid, cash);
    expect((await c.cmd("submitDocument", [paid, "PROFORMA", null, null, null, { ...pl, number: "SL-PI-26-0092" }])).json().changed).toBe(true);
  });
  it("a forwarder abroad finishes sign-up from its link and then signs in like anyone", async () => {
    const imp = new Browser();
    await imp.login("p.morozov@avtodetal-import.ru");
    const seller = (await imp.cmd("inviteOrg", ["Bangkok Rubber Ltd", "TH", "export@bkkrubber.example", "exporter"])).json().result as string;
    const org = (await imp.cmd("inviteOrg", ["Laem Chabang Freight", "TH", "sales@bkkrubber.example", "forwarder"])).json().result as string;
    // (sailing after today: a file opened once the goods left asks the forwarder at once)
    const ahead = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString();
    const made = await imp.cmd("createShipment", [{ mode: "sea", country: "TH", locode: "THLCH", post: "spb", etd: ahead(14), eta: ahead(38), exporter: seller, forwarder: org, broker: "deklarant", currency: "USD", incoterm: "FOB Laem Chabang", codes: ["4011100003"], share: false, payment: "open" }]);
    const file = made.json().result as string;
    expect(file).toMatch(/^SF-\d{2}-\d{5}$/);
    const tokenOf = async (to: string) => ((await imp.call("GET", "/api/state")).json().state.requests as { shipment: string; to: string; token: string }[]).find((r) => r.shipment === file && r.to === to)?.token;
    // the importer's forwarder books the carriage once the deal is made: on open account, once the seller's proforma is in
    expect(await tokenOf(org)).toBeUndefined();
    const sell = new Browser();
    sell.link = (await tokenOf(seller))!;
    expect((await sell.cmd("submitDocument", [file, "PROFORMA", null, null, null, { number: "BKR-PF-26-0207", date: "2026-10-01T06:00:00.000Z", currency: "USD", total: 18000, payBank: "Bangkok Bank", payBic: "BKKBTHBK", lines: tyres(600, 30) }])).json().changed).toBe(true);
    const link = (await tokenOf(org))!;
    expect(link.length).toBeGreaterThanOrEqual(20);
    // holding the link is not holding the mailbox: asking for the account only sends the company's contact a link
    const s = new Browser();
    const r = await s.call("POST", "/api/auth/claim", { link, name: "Somsak Chai", password: "rubber-trade-pass-2026" });
    expect(r.statusCode, r.body).toBe(200);
    expect(r.json()).toEqual({ sent: true });
    expect((await pool.query("select 1 from users where lower(email) = 'sales@bkkrubber.example'")).rowCount).toBe(0);
    const mailed = await lastLink("sales@bkkrubber.example");
    expect(mailed).toMatch(/\/accept\/\?token=/);
    // from the e-mail, the contact sets the password; the company joins Sila
    const ok = await s.call("POST", "/api/auth/invite/accept", { token: tokenIn(mailed), password: "rubber-trade-pass-2026" });
    expect(ok.statusCode, ok.body).toBe(200);
    expect((await s.login("sales@bkkrubber.example", "rubber-trade-pass-2026")).ok).toBe(true);
    const st = (await s.call("GET", "/api/state")).json();
    expect(st.me.org).toBe(org);
    expect(st.state.orgs[org].member).toBe(true);
    expect(st.state.shipments.map((x: { id: string }) => x.id)).toContain(file);
    // its seat says it is a forwarder, though it works in the same workspace as the importer
    expect((await s.call("GET", "/api/auth/me")).json().seats).toEqual([expect.objectContaining({ org, ws: "trade", role: "forwarder" })]);
    expect((await new Browser().call("POST", "/api/auth/claim", { link, name: "Someone Else" })).json().error).toBe("already_claimed");
    expect((await new Browser().login("sales@bkkrubber.example", "rubber-trade-pass-2026")).ok).toBe(true);
  });
  it("a bank doesn't ask for its account from its link: Sila's team opens it once the bank gets in touch", async () => {
    const imp = new Browser();
    await imp.login("p.morozov@avtodetal-import.ru");
    const seller = (await imp.cmd("inviteOrg", ["Phuket Rubber Co", "TH", "export@phuket-rubber.example", "exporter"])).json().result as string;
    const file = (await imp.cmd("createShipment", [{ mode: "sea", country: "TH", locode: "THLCH", post: "spb", etd: "2026-10-12T06:00:00.000Z", eta: "2026-11-05T06:00:00.000Z", exporter: seller, broker: "deklarant", currency: "USD", incoterm: "FOB Laem Chabang", codes: ["4011100003"], share: false, payment: "cad", collection: "dp" }])).json().result as string;
    const named = await imp.cmd("nameBank", [file, { name: "VTB Bank", email: "tradefinance@nbk.example", country: "RU" }]);
    expect(named.statusCode, named.body).toBe(200);
    const state = (await imp.call("GET", "/api/state")).json().state;
    const bank = (state.shipments as { id: string; bank?: string }[]).find((x) => x.id === file)!.bank!;
    const link = (state.requests as { shipment: string; to: string; token: string }[]).find((r) => r.shipment === file && r.to === bank)!.token;
    const b = new Browser(); b.ip = "203.0.113.32";
    const r = await b.call("POST", "/api/auth/claim", { link, name: "Svetlana Romanova" });
    expect([r.statusCode, r.json().error]).toEqual([409, "bank_by_contact"]);
    expect(await lastLink("tradefinance@nbk.example")).not.toMatch(/\/accept\/\?token=/);
  });
});

describe("uploads", () => {
  const pdf = onePage("api");
  it("a new company uploads its papers; Sila's reviewer opens each one beside the case", async () => {
    const b = new Browser();
    await b.login("owner@newco.example", "a-long-new-password-1");
    const cr = Buffer.concat([pdf, Buffer.from("% cr\n")]);
    const { sha256 } = (await b.call("POST", "/api/blobs", cr, { "content-type": "application/pdf" })).json();
    // a paper needs its file and its number
    expect((await b.cmd("addPaper", ["CR", null, { number: "1127746100020" }])).statusCode).toBe(422);
    const r = await b.cmd("addPaper", ["CR", { name: "cr.pdf", size: cr.length, sha256 }, { number: "1127746100020", issuingBody: "Federal Tax Service", validUntil: "2027-06-30T06:00:00.000Z" }]);
    expect(r.json().changed, r.body).toBe(true);
    const sig = Buffer.concat([pdf, Buffer.from("% sig\n")]);
    const k = (await b.call("POST", "/api/blobs", sig, { "content-type": "application/pdf" })).json();
    expect((await b.cmd("addPaper", ["SIG", { name: "sig.pdf", size: sig.length, sha256: k.sha256 }, { number: "SIG-88120" }])).json().changed).toBe(true);
    const mine = (await b.call("GET", "/api/state")).json().state;
    const paper = mine.papers.find((p: { type: string }) => p.type === "CR");
    expect([paper.number, paper.validUntil, mine.docs[paper.doc].file.sha256]).toEqual(["1127746100020", "2027-06-30T06:00:00.000Z", sha256]);

    const admin = new Browser();
    await admin.login("a.grigorieva@sila.ru");
    const st = (await admin.call("GET", "/api/state")).json().state;
    const v = st.verifications.find((x: { org: string }) => x.org === paper.org || st.docs[paper.doc]?.holder === x.org);
    const line = v.evidence.find((e: { label: { en: string } }) => e.label.en === "Commercial registration");
    expect(st.docs[line.doc].file.sha256).toBe(sha256);
    expect(v.evidence.some((e: { doc?: string }) => e.doc && st.docs[e.doc].type === "SIG")).toBe(true);
    expect((await admin.call("GET", `/api/blobs/${sha256}`)).statusCode).toBe(200);
    const stranger = new Browser();
    await stranger.login("p.morozov@avtodetal-import.ru");
    expect((await stranger.call("GET", `/api/blobs/${sha256}`)).statusCode).toBe(404);
  });
  it("a company's renewed paper opens for the broker on the files that carry it, and for no one else", async () => {
    const imp = new Browser();
    await imp.login("e.sokolova@gorizont-trade.ru");
    const il = Buffer.concat([pdf, Buffer.from("% sig renewed\n")]);
    const { sha256 } = (await imp.call("POST", "/api/blobs", il, { "content-type": "application/pdf" })).json();
    expect((await imp.cmd("addPaper", ["SIG", { name: "sig.pdf", size: il.length, sha256 }, { number: "SIG-2026-4471", validUntil: "2027-09-30T06:00:00.000Z" }])).json().changed).toBe(true);
    const broker = new Browser();
    await broker.login("a.orlov@tampartner.ru");
    expect((await broker.call("GET", `/api/blobs/${sha256}`)).statusCode).toBe(200);
    const stranger = new Browser();
    await stranger.login("p.morozov@avtodetal-import.ru");
    expect((await stranger.call("GET", `/api/blobs/${sha256}`)).statusCode).toBe(404);
  });
  it("stores a file by its SHA-256, uses it as the document's fingerprint, and shows it only to the file's parties", async () => {
    const s = new Browser();
    s.link = "t-0412";
    const up = await s.call("POST", "/api/blobs", pdf, { "content-type": "application/pdf" });
    expect(up.statusCode, up.body).toBe(201);
    const { sha256 } = up.json();
    expect(sha256).toMatch(/^[0-9a-f]{64}$/);
    expect((await s.cmd("submitDocument", ["SF-26-0412", "BL", { name: "bl.pdf", size: pdf.length, sha256 }, null, null, { number: "COSU6123456780", vessel: "COSCO Taurus", voyage: "041W", consignee: "gorizont" }])).json().changed).toBe(true);
    const doc = (await pool.query("select data from docs where blob = $1", [sha256])).rows[0]?.data;
    expect(doc?.fingerprint).toBe(sha256);

    const importer = new Browser();
    await importer.login("e.sokolova@gorizont-trade.ru");
    const got = await importer.call("GET", `/api/blobs/${sha256}`);
    expect(got.statusCode).toBe(200);
    expect(got.rawPayload.equals(pdf)).toBe(true);
    const stranger = new Browser();
    await stranger.login("p.morozov@avtodetal-import.ru");
    expect((await stranger.call("GET", `/api/blobs/${sha256}`)).statusCode).toBe(404);
    // the broker appointed on the file has it as it comes in: it runs the file for its client (the owner, 21 December
    // 2026; audit R2-43)
    const broker = new Browser();
    await broker.login("a.orlov@tampartner.ru");
    expect((await broker.call("GET", `/api/blobs/${sha256}`)).statusCode).toBe(200);
    expect((await broker.call("GET", "/api/state")).json().state.docs[doc.id]?.number).toBe("COSU6123456780");
    // the broker may not release on to the supplier: only to customs and the agencies, with the appointment's consent,
    // and to each only from its milestone (customs the commercial set, not in yet here; an agency its days before arrival,
    // which the seeded file's date may already have reached): refused either way
    const onward = await broker.cmd("releaseDocuments", ["SF-26-0412", ["ningbo"], [doc.id]]);
    expect(onward.statusCode).toBe(409);
    expect(["not_releaser", "not_a_party"]).toContain(onward.json().refused);
    // customs still doesn't have it
    const officer = new Browser();
    await officer.login("m.petrov@customs.gov.ru");
    expect((await officer.call("GET", `/api/blobs/${sha256}`)).statusCode).toBe(404);
  });
  it("refuses what isn't a document, and a file someone else uploaded", async () => {
    const s = new Browser();
    s.link = "t-0412";
    expect((await s.call("POST", "/api/blobs", Buffer.from("MZ executable"), { "content-type": "application/octet-stream" })).statusCode).toBe(415);
    const other = new Browser();
    await other.login("e.sokolova@gorizont-trade.ru");
    const up = (await other.call("POST", "/api/blobs", Buffer.concat([pdf, Buffer.from("x")]), { "content-type": "application/pdf" })).json();
    const r = await s.cmd("submitDocument", ["SF-26-0412", "PL", { name: "pl.pdf", size: 10, sha256: up.sha256 }, null, null, { number: "PL-1", packages: 10, grossKg: 100, lines: packed(10, 100) }]);
    expect(r.json().error, r.body).toBe("unknown_file");
  });
  it("joins a paper document's photos, page by page, into one PDF the sender then names", async () => {
    const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==", "base64");
    const s = new Browser();
    s.link = "t-0412";
    const a = (await s.call("POST", "/api/blobs", png, { "content-type": "image/png" })).json();
    expect(a.mime).toBe("image/png");
    const joined = await s.call("POST", "/api/blobs/pages", { pages: [a.sha256, a.sha256, a.sha256] });
    expect(joined.statusCode, joined.body).toBe(201);
    const { sha256, mime } = joined.json();
    expect(mime).toBe("application/pdf");
    const file = await s.call("GET", `/api/blobs/${sha256}`);
    expect(file.statusCode).toBe(200);
    const { PDFDocument } = await import("pdf-lib");
    expect((await PDFDocument.load(file.rawPayload)).getPageCount()).toBe(3);
    // the sender names it like any upload
    expect((await s.cmd("addDocument", ["SF-26-0412", "NOTE", { name: "3 pages.pdf", size: file.rawPayload.length, sha256 }, { number: "NB-NOTE-PAGES" }])).json().changed).toBe(true);
    // photos and PDFs, page by page (RD-16: a scanned PDF joins the photos), only the sender's own
    const p = (await s.call("POST", "/api/blobs", Buffer.concat([pdf, Buffer.from("% pages\n")]), { "content-type": "application/pdf" })).json();
    const withPdf = await s.call("POST", "/api/blobs/pages", { pages: [a.sha256, p.sha256] });
    expect(withPdf.statusCode, withPdf.body).toBe(201);
    expect((await PDFDocument.load((await s.call("GET", `/api/blobs/${withPdf.json().sha256}`)).rawPayload)).getPageCount()).toBe(2);
    const other = new Browser();
    await other.login("e.sokolova@gorizont-trade.ru");
    expect((await other.call("POST", "/api/blobs/pages", { pages: [a.sha256, a.sha256] })).json().error).toBe("unknown_file");
    expect((await s.call("POST", "/api/blobs/pages", { pages: [a.sha256] })).statusCode).toBe(422);
  });
});

describe("ledger", () => {
  it("tells anyone holding a file that Sila records it, and nothing more; its proof and history are for its parties (QA SEC-14)", async () => {
    const pdf = onePage("ledger api");
    const s = new Browser();
    s.link = "t-0412";
    const { sha256 } = (await s.call("POST", "/api/blobs", pdf, { "content-type": "application/pdf" })).json();
    expect((await s.cmd("submitDocument", ["SF-26-0412", "PL", { name: "pl.pdf", size: pdf.length, sha256 }, null, null, { number: "NB-PL-LEDGER", packages: 10, grossKg: 100, lines: packed(10, 100) }])).json().changed).toBe(true);

    const anyone = new Browser();
    const imp = new Browser();
    await imp.login("e.sokolova@gorizont-trade.ru");
    // without an account: recorded, no file, company or person named
    expect((await anyone.call("GET", `/api/ledger/proof?file=${sha256}`)).json()).toEqual({ file: sha256, registered: true, proofs: [] });
    expect((await anyone.call("GET", `/api/ledger/proof?file=${"0".repeat(64)}`)).json()).toEqual({ file: "0".repeat(64), registered: false, proofs: [] });
    expect((await imp.call("GET", `/api/ledger/proof?file=${sha256}`)).json().proofs).toEqual([expect.objectContaining({ pending: true })]);
    // only Sila builds a batch on demand
    expect((await imp.call("POST", "/api/ledger/batch")).statusCode).toBe(403);
    const admin = new Browser();
    await admin.login("a.grigorieva@sila.ru");
    expect((await admin.call("POST", "/api/ledger/batch")).json().batch.n).toBeGreaterThan(0);
    const { proofs } = (await imp.call("GET", `/api/ledger/proof?file=${sha256}`)).json();
    expect(verifyBundle(proofs[0], sha256).map((c) => c.ok)).toEqual([true, true, true, null]);
    const stranger = new Browser();
    await stranger.login("p.morozov@avtodetal-import.ru");
    expect((await stranger.call("GET", `/api/ledger/proof?file=${sha256}`)).json()).toMatchObject({ registered: true, proofs: [] });
    expect((await anyone.call("GET", "/api/ledger/batches")).json().batches.length).toBeGreaterThan(0);
    expect((await anyone.call("GET", "/api/ledger/proof?file=nope")).statusCode).toBe(422);

    // the file's history: its importer yes, another company no, Sila yes
    const h = (await imp.call("GET", "/api/ledger/history/file:SF-26-0412")).json();
    expect(h.verified.ok).toBe(true);
    expect(h.events.at(-1).body.docs[0].fp).toBe(sha256);
    expect((await stranger.call("GET", "/api/ledger/history/file:SF-26-0412")).statusCode).toBe(404);
    // one document is no key to the rest of the story: the event before it is the file's parties' to read
    const prev = proofs[0].event.body.prev as string;
    expect((await anyone.call("GET", `/api/ledger/event/${prev}`)).statusCode).toBe(401);
    expect((await stranger.call("GET", `/api/ledger/event/${prev}`)).statusCode).toBe(404);
    expect((await imp.call("GET", `/api/ledger/event/${prev}`)).statusCode).toBe(200);
    // a company's own history is its own seat's: not through a link it was sent
    expect((await s.call("GET", "/api/ledger/history/org:ningbo")).statusCode).toBe(404);
    expect((await imp.call("GET", "/api/ledger/history/org:gorizont")).statusCode).toBe(200);
    expect((await admin.call("GET", "/api/ledger/check")).json().problems).toEqual([]);
    expect((await imp.call("GET", "/api/ledger/check")).statusCode).toBe(403);
  });

  // (the owner, c106; audit 29.12, BS-04): a file one person at the company answers for is theirs and its administrators'
  // by every path, not only the list: its history, its documents, its messages and the commands on it
  it("a file a colleague answers for: another at the company reaches it by no path, as a file that doesn't exist", async () => {
    const pdf = onePage("c106 paths");
    const imp = new Browser();
    await imp.login("e.sokolova@gorizont-trade.ru");
    const { sha256 } = (await imp.call("POST", "/api/blobs", pdf, { "content-type": "application/pdf" })).json();
    expect((await imp.cmd("addDocument", ["SF-26-0412", "NOTE", { name: "note.pdf", size: pdf.length, sha256 }, { number: "NB-C106-0001" }])).json().changed).toBe(true);
    const colleague = new Browser();
    // (his password as the reset above left it, when it ran first)
    if (!(await colleague.login("d.volkov@gorizont-trade.ru")).ok) expect((await colleague.login("d.volkov@gorizont-trade.ru", "a-brand-new-password-9")).ok).toBe(true);
    // (she answers for it: named, or the first who worked it there)
    expect((await imp.cmd("assignFile", ["SF-26-0412", "p-sokolova"])).statusCode).toBe(200);
    onTestFinished(() => pool.query("update shipments set data = data - 'handler' where id = 'SF-26-0412'").then(() => undefined));
    expect((await colleague.call("GET", "/api/ledger/history/file:SF-26-0412")).statusCode).toBe(404);
    expect((await colleague.call("GET", `/api/blobs/${sha256}`)).statusCode).toBe(404);
    expect((await colleague.cmd("sendMessage", ["ningbo", { en: "Me too" }, "SF-26-0412"])).statusCode).toBe(404);
    expect((await colleague.call("GET", "/api/state")).json().state.messages.filter((m: { shipment?: string }) => m.shipment === "SF-26-0412")).toEqual([]);
    // the one who answers for it, and its administrator: as before
    expect((await imp.call("GET", "/api/ledger/history/file:SF-26-0412")).statusCode).toBe(200);
    expect((await imp.call("GET", `/api/blobs/${sha256}`)).statusCode).toBe(200);
  });
});

describe("public verification", () => {
  it("by the file: who sent and signed it; by the number: only that it came through Sila, from whom", async () => {
    const pdf = onePage("verify api");
    const s = new Browser();
    s.link = "t-0412";
    const { sha256 } = (await s.call("POST", "/api/blobs", pdf, { "content-type": "application/pdf" })).json();
    expect((await s.cmd("addDocument", ["SF-26-0412", "NOTE", { name: "note.pdf", size: pdf.length, sha256 }, { number: "NB-VERIFY-0001" }])).json().changed).toBe(true);
    const anyone = new Browser();
    const byFile = (await anyone.call("GET", `/api/verify?q=${sha256}`)).json();
    expect(byFile).toMatchObject({ by: "file", docs: [{ type: "NOTE", number: "NB-VERIFY-0001", fingerprint: sha256, sender: { verified: true }, signer: expect.objectContaining({ en: expect.any(String) }) }] });
    const byNumber = (await anyone.call("GET", "/api/verify?q=nb-verify-0001")).json();
    expect(byNumber.by).toBe("number");
    expect(byNumber.docs[0]).toMatchObject({ type: "NOTE", number: "NB-VERIFY-0001" });
    expect(byNumber.docs[0].signer).toBeUndefined();
    expect(byNumber.docs[0].fingerprint).toBeUndefined();
    expect((await anyone.call("GET", "/api/verify?q=NOT-A-REAL-NUMBER")).json().docs).toEqual([]);
    expect((await anyone.call("GET", "/api/verify?q=")).statusCode).toBe(422);
    // named as its file names it: a bank's request under a collection against acceptance asks for acceptance
    const was = (await pool.query("select data from shipments where id = 'SF-26-0412'")).rows[0].data;
    await pool.query("update shipments set data = data || '{\"payment\":\"cad\",\"collection\":\"da\"}' where id = 'SF-26-0412'");
    await pool.query("update docs set type = 'BANKADV', data = jsonb_set(data, '{type}', '\"BANKADV\"') where number = 'NB-VERIFY-0001'");
    expect((await anyone.call("GET", "/api/verify?q=NB-VERIFY-0001")).json().docs[0].name).toEqual({ en: "Bank's request for acceptance" });
    await pool.query("update shipments set data = $1 where id = 'SF-26-0412'", [was]);
    await pool.query("update docs set type = 'NOTE', data = jsonb_set(data, '{type}', '\"NOTE\"') where number = 'NB-VERIFY-0001'");
    const chain = (await anyone.call("GET", "/api/ledger/chain")).json();
    expect(chain).toEqual({ chainId: null, contract: null, rpc: null, explorer: null });
  });
});

describe("e-mail", () => {
  it("renders and records what is due", async () => {
    const n = await drainOutbox(pool, config, quiet, 500);
    expect(n).toBeGreaterThan(0);
    const { rows } = await pool.query<{ payload: { rendered: { text: string } } }>("select payload from outbox where status = 'sent' and kind = 'mail'");
    const texts = rows.map((r) => r.payload.rendered.text);
    // a party on a link gets its link; someone working in Sila, a link into its workspace
    expect(texts.some((t) => t.includes("/request/?t="))).toBe(true);
    expect(texts.some((t) => /\/(trade|broker|customs|agency)\//.test(t) && !t.includes("/request/?t="))).toBe(true);
  });
});

describe("what every response tells the browser (docs/compliance/SECURITY.md)", () => {
  it("the API: never cached, never framed, never read by another site", async () => {
    const r = await app.inject({ method: "GET", url: "/api/health" });
    expect(r.headers).toMatchObject({ "cache-control": "no-store", "x-frame-options": "DENY", "x-content-type-options": "nosniff", "cross-origin-resource-policy": "same-origin", "referrer-policy": "strict-origin-when-cross-origin" });
    expect(String(r.headers["permissions-policy"])).toMatch(/camera=\(\), microphone=\(\), geolocation=\(\), payment=\(\)/);
  });
  it("a page: scripts only from Sila, framed by Sila's own pages only, no plugins; over HTTPS, HSTS and every request upgraded", async () => {
    const r = await app.inject({ method: "GET", url: "/trade/" });
    const csp = String(r.headers["content-security-policy"]);
    for (const d of ["default-src 'self'", "frame-ancestors 'self'", "object-src 'none'", "base-uri 'self'", "form-action 'self'"]) expect(csp).toContain(d);
    expect(csp).not.toContain("upgrade-insecure-requests");
    const https = await buildApp({ ...config, secure: true }, pool);
    try {
      const s = await https.inject({ method: "GET", url: "/trade/" });
      expect(String(s.headers["content-security-policy"])).toContain("upgrade-insecure-requests");
      expect(s.headers["strict-transport-security"]).toBe("max-age=31536000; includeSubDomains");
    } finally { await https.close(); }
  });
  it("search engines: nothing read on a deployment without its own domain; at the domain, the public pages only (http/search.ts)", async () => {
    for (const url of ["/", "/api/health", "/trade/"]) expect((await app.inject({ method: "GET", url })).headers["x-robots-tag"]).toBe("noindex, nofollow");
    expect((await app.inject({ method: "GET", url: "/robots.txt" })).body).toBe("User-agent: *\nDisallow: /\n");
    const prod = await buildApp({ ...config, PUBLIC_URL: "https://sila-trading.com", SANDBOX: "off", LOG_LEVEL: "silent" }, pool);
    try {
      const at = (url: string, host = "sila-trading.com") => prod.inject({ method: "GET", url, headers: { host } });
      expect((await at("/")).headers["x-robots-tag"]).toBeUndefined();
      expect((await at("/trade/")).headers["x-robots-tag"]).toBe("noindex, nofollow");
      expect((await at("/", "sila-app.onrender.com")).headers["x-robots-tag"]).toBe("noindex, nofollow");
      const robots = await at("/robots.txt");
      expect(robots.headers["content-type"]).toContain("text/plain");
      expect(robots.body).toContain("Disallow: /request/\n");
      expect(robots.body).toContain("Sitemap: https://sila-trading.com/sitemap.xml");
    } finally { await prod.close(); }
  });
});

// People asking to join customs from a colleague's link (the owner, 1 November): a head or an officer copies its link,
// someone opens it and confirms their address from Sila's e-mail, a head approves (they are invited and sign in as an
// officer, at no post) or refuses (they hear so). Only customs' heads read the asks.
describe("asking to join customs from a head's link", () => {
  const confirmIn = (url: string) => decodeURIComponent(new URL(url).searchParams.get("confirm") ?? "");
  it("goes from the head's link to an officer signed in at the post, with the address confirmed and the head's word", async () => {
    const head = new Browser();
    expect((await head.login("m.petrov@customs.gov.ru")).ok).toBe(true);
    expect((await head.call("GET", "/api/customs/join-link")).statusCode).toBe(404);
    expect((await head.cmd("openJoinLink", [{ days: 7, domain: "customs.gov.ru" }])).json().changed).toBe(true);
    const made = await head.call("GET", "/api/customs/join-link");
    expect(made.statusCode, made.body).toBe(200);
    const t = decodeURIComponent(new URL(made.json().url).searchParams.get("t") ?? "");
    expect(t).toMatch(/^JL-[A-Za-z0-9_-]+\.[A-Za-z0-9_-]{32}$/);
    // an officer who isn't a head has no link until it makes one, and reads no asks; a trader reads none of it
    const officer = new Browser();
    expect((await officer.login("n.ivanova@customs.gov.ru")).ok).toBe(true);
    expect((await officer.call("GET", "/api/customs/join-link")).statusCode).toBe(404);
    expect((await officer.call("GET", "/api/state")).json().state.orgs.fts.joins).toMatchObject({ links: [], asks: [] });
    const trader = new Browser();
    expect((await trader.login("e.sokolova@gorizont-trade.ru")).ok).toBe(true);
    expect((await trader.call("GET", "/api/state")).json().state.orgs.fts?.joins).toBeUndefined();

    // the link, opened by someone with no account: a wrong code opens nothing
    const v = new Browser();
    expect((await v.call("GET", `/api/join?t=${encodeURIComponent(`${t.split(".")[0]}.${"A".repeat(32)}`)}`)).statusCode).toBe(404);
    const seen = await v.call("GET", `/api/join?t=${encodeURIComponent(t)}`);
    expect(seen.json()).toMatchObject({ org: { en: "FTS of Russia" }, domain: "customs.gov.ru" });
    expect((await v.call("POST", "/api/join", { t, name: "Semyon Antonov", email: "salem@gmail.com" })).json().error).toBe("join_domain_only");
    expect((await v.call("POST", "/api/join", { t, name: "Dmitry Volkov", email: "d.volkov@customs.gov.ru", title: "Inspector", lang: "en" })).json()).toEqual({ sent: true });
    // nothing reaches the head until the address is confirmed from Sila's e-mail
    expect((await head.call("GET", "/api/state")).json().state.orgs.fts.joins.asks).toEqual([]);
    const token = confirmIn(await lastLink("d.volkov@customs.gov.ru"));
    const confirmed = await v.call("POST", "/api/join/confirm", { token });
    expect(confirmed.statusCode, confirmed.body).toBe(200);
    expect((await v.call("POST", "/api/join/confirm", { token })).statusCode).toBe(410);
    const asks = (await head.call("GET", "/api/state")).json().state.orgs.fts.joins.asks as { id: string; name: string; post?: string; decided?: unknown }[];
    expect(asks).toHaveLength(1);
    expect(asks[0]).toMatchObject({ name: "Dmitry Volkov", lang: "en" });
    expect(asks[0].post).toBeUndefined();

    // approved: invited as an officer, in the language it asked in, and signs in at no post
    expect((await head.cmd("decideJoin", [asks[0].id, true])).json().changed).toBe(true);
    expect((await pool.query("select payload->>'lang' as l from outbox where kind = 'account' and lower(ref) = $1 and payload->>'template' = 'invite' order by id desc limit 1", ["d.volkov@customs.gov.ru"])).rows[0].l).toBe("en");
    const volkov = new Browser();
    expect((await volkov.call("POST", "/api/auth/invite/accept", { token: tokenIn(await lastLink("d.volkov@customs.gov.ru")), password: "joined-officer-password-2026" })).statusCode).toBe(200);
    expect((await volkov.login("d.volkov@customs.gov.ru", "joined-officer-password-2026")).ok).toBe(true);
    const mine = (await volkov.call("GET", "/api/state")).json();
    expect(mine.viewer.ws).toBe("customs");
    expect(mine.viewer.post ?? undefined).toBeUndefined();
    expect(mine.state.people[mine.me.person].admin).toBeFalsy();
    expect(mine.state.orgs.fts.joins.asks).toEqual([]);

    // refused: nobody added, and the address hears so
    await v.call("POST", "/api/join", { t, name: "Not Approved", email: "n.approved@customs.gov.ru" });
    await v.call("POST", "/api/join/confirm", { token: confirmIn(await lastLink("n.approved@customs.gov.ru")) });
    const next = ((await head.call("GET", "/api/state")).json().state.orgs.fts.joins.asks as { id: string; decided?: unknown }[]).find((x) => !x.decided)!;
    expect((await head.cmd("decideJoin", [next.id, false])).json().changed).toBe(true);
    expect((await pool.query("select payload->>'template' as t from outbox where kind = 'account' and lower(ref) = $1 order by id desc limit 1", ["n.approved@customs.gov.ru"])).rows[0].t).toBe("joinRefused");
    expect((await pool.query("select 1 from people where lower(data->>'email') = $1", ["n.approved@customs.gov.ru"])).rowCount).toBe(0);
    // the head e-mails it instead: each address its own link, the address on it; one not at the domain isn't sent
    const mailed = (await head.call("POST", "/api/customs/join-link/send", { emails: ["r.egorov@customs.gov.ru", "someone@gmail.com", "d.volkov@customs.gov.ru"] })).json();
    expect(mailed.sent).toEqual(["r.egorov@customs.gov.ru"]);
    expect(mailed.skipped.map((x: { why: string }) => x.why)).toEqual(["join_domain_only", "already_on_team"]);
    // an officer sends its own link, once it has made one; its asks still go to the heads
    expect((await officer.call("POST", "/api/customs/join-link/send", { emails: ["x@customs.gov.ru"] })).statusCode).toBe(404);
    expect((await officer.cmd("openJoinLink", [{ days: 3 }])).json().changed).toBe(true);
    expect((await officer.call("POST", "/api/customs/join-link/send", { emails: ["m.rodionov@customs.gov.ru"] })).json().sent).toEqual(["m.rodionov@customs.gov.ru"]);
    const invite = decodeURIComponent(new URL(await lastLink("r.egorov@customs.gov.ru")).searchParams.get("invite") ?? "");
    expect((await v.call("GET", `/api/join/invited?token=${encodeURIComponent(invite)}`)).json()).toMatchObject({ email: "r.egorov@customs.gov.ru", org: { en: "FTS of Russia" } });
    // the mailbox is proven by the e-mail: the ask goes to the head at once, with that address, and the link works once
    expect((await v.call("POST", "/api/join/invited", { token: invite, name: "Roman Vasiliev" })).statusCode).toBe(200);
    expect((await v.call("POST", "/api/join/invited", { token: invite, name: "Roman Vasiliev" })).statusCode).toBe(410);
    expect(((await head.call("GET", "/api/state")).json().state.orgs.fts.joins.asks as { email: string; decided?: unknown }[]).some((x) => x.email === "r.egorov@customs.gov.ru" && !x.decided)).toBe(true);
    // switched off, the link opens no more
    const id = t.split(".")[0];
    expect((await head.cmd("closeJoinLink", [id])).json().changed).toBe(true);
    expect((await v.call("GET", `/api/join?t=${encodeURIComponent(t)}`)).statusCode).toBe(410);
  });
});
