import http from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Pool } from "pg";
import { loadConfig } from "../src/config";
import { approveGmail, connectGmail, consentState, consentUrl, gmailLink, pendingConsent, stateOk } from "../src/mail/gmail";
import { drainOutbox, queueMail, reserved } from "../src/mail/outbox";
import { laterUntil } from "../src/mail/once";
import { workflowMail } from "../src/mail/templates";
import { freshDb } from "./db";
import { buildApp } from "../src/app";

// Sila's e-mail through a Gmail account, over Gmail's HTTPS API (Render's free plan blocks outbound SMTP). Sila's admin
// connects the account once; the refresh token Google gives is kept encrypted, and each message goes out as one API
// call from that account under Sila's name, replies to Sila's own mailbox. A stand-in plays Google.

let pool: Pool, close: () => Promise<void>;
let server: http.Server, base = "";
const sent: { auth?: string; raw: string }[] = [];
const tokens: Record<string, string>[] = [];
let gmailAnswer = 200, gmailSays = "Daily sending limit exceeded";
const quiet = { info: () => {}, warn: () => {}, error: () => {} };
let googleSays = "platform@sila.example";
const idToken = (email: string) => `x.${Buffer.from(JSON.stringify({ email })).toString("base64url")}.y`;

beforeAll(async () => {
  ({ pool, close } = await freshDb());
  server = http.createServer((req, res) => {
    let body = "";
    req.on("data", (c) => { body += c; });
    req.on("end", () => {
      res.setHeader("content-type", "application/json");
      if (req.url === "/token") {
        const p = Object.fromEntries(new URLSearchParams(body));
        tokens.push(p);
        if (p.grant_type === "authorization_code") return res.end(JSON.stringify({ access_token: "at-1", refresh_token: "rt-secret-1", id_token: idToken(googleSays), expires_in: 3600 }));
        return res.end(JSON.stringify({ access_token: "at-2", expires_in: 3600 }));
      }
      if (req.url === "/gmail/v1/users/me/messages/send") {
        sent.push({ auth: req.headers.authorization, raw: Buffer.from(JSON.parse(body).raw, "base64url").toString("utf8") });
        res.writeHead(gmailAnswer);
        return res.end(gmailAnswer === 200 ? JSON.stringify({ id: `m${sent.length}` }) : JSON.stringify({ error: { message: gmailSays } }));
      }
      res.writeHead(404); res.end("{}");
    });
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
afterAll(async () => { server.close(); await close(); });

const config = () => loadConfig({ ...process.env, MAIL_TRANSPORT: "gmail", GMAIL_CLIENT_ID: "client-1.apps.googleusercontent.com", GMAIL_CLIENT_SECRET: "stand-in-secret",
  GOOGLE_AUTH_BASE: base, GOOGLE_TOKEN_BASE: base, GMAIL_API_BASE: base, PUBLIC_URL: "https://sila.example", MAIL_FROM: "Sila <mail@sila.example>", MAIL_REPLY_TO: "Sila <mail@sila.example>" });

describe("e-mail through a Gmail account", () => {
  it("needs the Google client to be configured", () => {
    expect(() => loadConfig({ ...process.env, MAIL_TRANSPORT: "gmail" })).toThrow(/GMAIL_CLIENT_ID/);
  });

  it("sends Sila's admin to Google's consent page, and only takes the same admin's answer back, minutes later", () => {
    const c = config();
    const state = consentState(c, "p-grigorieva");
    const url = new URL(consentUrl(c, state));
    expect(url.pathname).toBe("/o/oauth2/v2/auth");
    expect(url.searchParams.get("redirect_uri")).toBe("https://sila.example/api/admin/gmail/callback");
    expect(url.searchParams.get("scope")).toContain("https://www.googleapis.com/auth/gmail.send");
    expect(url.searchParams.get("access_type")).toBe("offline");
    expect(stateOk(c, state, "p-grigorieva")).toBe(true);
    expect(stateOk(c, state, "p-tarasov")).toBe(false);
    expect(stateOk(c, state, "p-grigorieva", Date.now() + 20 * 60_000)).toBe(false);
    expect(stateOk(c, `${state.slice(0, -2)}xx`, "p-grigorieva")).toBe(false);
  });

  it("lets e-mail wait, untouched, until an account is connected", async () => {
    await queueMail(pool, "early@baltikafoods.ru", "verify", { url: "https://sila.example/verify-email/?t=early", name: "Early" });
    expect(await drainOutbox(pool, config(), quiet)).toBe(0);
    const row = (await pool.query<{ status: string; attempts: number }>("select status, attempts from outbox order by id desc limit 1")).rows[0];
    expect(row).toMatchObject({ status: "pending", attempts: 0 });
    expect(sent).toHaveLength(0);
    await pool.query("delete from outbox");
  });

  it("keeps the account's refresh token encrypted, and sends each message from the account under Sila's name", async () => {
    const c = config();
    expect(await connectGmail(pool, c, "code-1")).toMatchObject({ email: "platform@sila.example" });
    expect(await gmailLink(pool)).toMatchObject({ email: "platform@sila.example" });
    const stored = JSON.stringify((await pool.query("select value from settings where key = 'gmail'")).rows[0].value);
    expect(stored).not.toContain("rt-secret-1");

    await queueMail(pool, "irina@baltikafoods.ru", "verify", { url: "https://sila.example/verify-email/?t=abc", name: "Irina" });
    expect(await drainOutbox(pool, c, quiet)).toBe(1);
    expect(sent).toHaveLength(1);
    expect(tokens.at(-1)).toMatchObject({ grant_type: "refresh_token", refresh_token: "rt-secret-1", client_id: "client-1.apps.googleusercontent.com" });
    expect(sent[0].auth).toBe("Bearer at-2");
    expect(sent[0].raw).toMatch(/^From: Sila <platform@sila\.example>/m);
    expect(sent[0].raw).toMatch(/^To: irina@baltikafoods\.ru/m);
    expect(sent[0].raw).toMatch(/^Reply-To: Sila <mail@sila\.example>/m);
    // the bodies as the message carries them (quoted-printable): the link, whole
    const body = sent[0].raw.replace(/=\r?\n/g, "").replace(/=([0-9A-F]{2})/g, (_, h: string) => String.fromCharCode(parseInt(h, 16)));
    expect(body).toContain("https://sila.example/verify-email/?t=abc");
    expect((await pool.query("select status from outbox order by id desc limit 1")).rows[0].status).toBe("sent");
  });

  it("a change of the account Sila sends from waits for a second admin of Sila to approve it (QA SEC-12)", async () => {
    const c = config();
    googleSays = "someone@gmail.example";
    expect(await connectGmail(pool, c, "code-2", "p-admin-1")).toMatchObject({ email: "someone@gmail.example", proposed: true });
    expect((await gmailLink(pool))?.email).toBe("platform@sila.example");
    await expect(approveGmail(pool, c, "p-admin-1")).rejects.toMatchObject({ status: 403, code: "second_admin_needed" });
    expect(await approveGmail(pool, c, "p-admin-2")).toMatchObject({ email: "someone@gmail.example" });
    expect((await gmailLink(pool))?.email).toBe("someone@gmail.example");
    await expect(approveGmail(pool, c, "p-admin-2")).rejects.toMatchObject({ status: 404 });
    // (and back, the same way, for what follows)
    googleSays = "platform@sila.example";
    expect(await connectGmail(pool, c, "code-3", "p-admin-2")).toMatchObject({ proposed: true });
    await approveGmail(pool, c, "p-admin-1");
    expect((await gmailLink(pool))?.email).toBe("platform@sila.example");
  });

  it("keeps a message Gmail refuses, with why, to try again later", async () => {
    gmailAnswer = 400; gmailSays = "Invalid To header";
    await queueMail(pool, "grigory@mytishchiclear.ru", "verify", { url: "https://sila.example/verify-email/?t=def", name: "Grigory" });
    expect(await drainOutbox(pool, config(), quiet)).toBe(0);
    const row = (await pool.query<{ status: string; attempts: number; last_error: string }>("select status, attempts, last_error from outbox order by id desc limit 1")).rows[0];
    expect(row).toMatchObject({ status: "pending", attempts: 1 });
    expect(row.last_error).toMatch(/Gmail answered 400/);
    await pool.query("update outbox set status = 'failed' where status = 'pending'");
    gmailAnswer = 200;
  });

  it("holds every e-mail waiting until the time Gmail's sending limit names, and the wait spends none of their tries", async () => {
    const until = new Date(Date.now() + 15 * 60_000);
    gmailAnswer = 429; gmailSays = `User-rate limit exceeded.  Retry after ${until.toISOString()} (Mail sending)`;
    await queueMail(pool, "grigory@mytishchiclear.ru", "verify", { url: "https://sila.example/verify-email/?t=jkl", name: "Grigory" });
    await queueMail(pool, "irina@baltikafoods.ru", "verify", { url: "https://sila.example/verify-email/?t=mno", name: "Irina" });
    const before = sent.length;
    expect(await drainOutbox(pool, config(), quiet)).toBe(0);
    // one asked, refused; the other not even tried against the limit
    expect(sent.length).toBe(before + 1);
    const rows = (await pool.query<{ status: string; attempts: number; next_at: string; last_error: string | null }>("select status, attempts, next_at, last_error from outbox where status = 'pending' order by id")).rows;
    expect(rows).toHaveLength(2);
    for (const r of rows) {
      expect(r).toMatchObject({ status: "pending", attempts: 0 });
      expect(Math.abs(new Date(r.next_at).getTime() - until.getTime())).toBeLessThan(1000);
    }
    expect(rows[0].last_error).toMatch(/Gmail answered 429/);
    // still held: nothing goes before then
    expect(await drainOutbox(pool, config(), quiet)).toBe(0);
    expect(sent.length).toBe(before + 1);
    // the limit lifted at the time named: both go, the one asked for first
    gmailAnswer = 200; gmailSays = "Daily sending limit exceeded";
    await pool.query("update outbox set next_at = now() where status = 'pending'");
    expect(await drainOutbox(pool, config(), quiet)).toBe(2);
    expect((await pool.query("select status from outbox where status = 'pending'")).rows).toHaveLength(0);
  });

  it("keeps an e-mail to an address no mailbox can have, for the sandbox's mail view, and doesn't send it", async () => {
    expect(reserved("chen@ningbo-brightway.example")).toBe(true);
    expect(reserved("ops@customs.example.com")).toBe(true);
    expect(reserved("team@sila-trade.ru")).toBe(false);
    const before = sent.length;
    await queueMail(pool, "chen@ningbo-brightway.example", "verify", { url: "https://sila.example/verify-email/?t=ghi", name: "Chen" });
    await drainOutbox(pool, config(), quiet);
    expect(sent.length).toBe(before);
    const row = (await pool.query<{ status: string; payload: { rendered?: { to: string } } }>("select status, payload from outbox order by id desc limit 1")).rows[0];
    expect(row.status).toBe("skipped");
    expect(row.payload.rendered?.to).toBe("chen@ningbo-brightway.example");
  });
});

describe("the workflow's e-mails", () => {
  it("each says what happened, which file, what to do and the one button, in the reader's language first", () => {
    const m = workflowMail({ kind: "invite_broker", subject: { en: "Gulf Star Trading invites you to Sila as its customs broker", ru: "Gulf Star Trading приглашает вас в Sila как своего таможенного представителя" },
      url: "https://sila.example/register/?invite=t1", to: { en: "Tamozhenny Partner" }, link: false }, "ru");
    expect(m.subject.startsWith("Gulf Star Trading приглашает")).toBe(true);
    expect(m.text).toContain("Здравствуйте, Tamozhenny Partner!");
    expect(m.text).toContain("Зарегистрировать компанию: https://sila.example/register/?invite=t1");
    // (Russian first, then the same in English after it)
    const [ru, en] = m.text.split("— — —");
    expect(ru).not.toContain("Hello");
    expect(en).toContain("Hello Tamozhenny Partner,");
    const r = workflowMail({ kind: "documents_asked", subject: { en: "Gulf Star needs 3 documents · SF-26-00412" }, body: { en: "SF-26-00412 · LED luminaires" },
      url: "https://sila.example/request/?t=abc", to: { en: "Ningbo Brightway" }, link: true,
      file: { id: "SF-26-00412", goods: { en: "LED luminaires" }, arrives: { en: "Big Port of Saint Petersburg" }, at: { en: "19 Oct 2026" } } }, "en");
    expect(r.text).toContain("File: SF-26-00412");
    expect(r.text).toContain("Arrives: Big Port of Saint Petersburg · 19 Oct 2026");
    expect(r.text).toContain("Send the documents: https://sila.example/request/?t=abc");
    expect(r.html).toContain("This link is for Ningbo Brightway");
    // the event's own line gives the arrival: the box doesn't say it again (audit 15 November, N9)
    const dates = workflowMail({ kind: "update", subject: { en: "New dates · SF-26-00412" }, body: { en: "Arrived 15 Nov" },
      url: "https://sila.example/trade/shipment/?id=SF-26-00412", to: { en: "Gulf Star" }, link: false,
      file: { id: "SF-26-00412", goods: { en: "LED luminaires" }, arrives: { en: "Big Port of Saint Petersburg" }, at: { en: "15 Nov 2026" }, arrived: true } }, "en");
    expect(dates.text).toContain("Arrived 15 Nov");
    expect(dates.text).not.toContain("Arrived: Big Port of Saint Petersburg");
    expect(dates.text).not.toContain("الوصول: Big Port of Saint Petersburg");
  });
  it("a bank on its link opens the exchange space; a bank working in Sila opens the file", () => {
    const d = { kind: "bank" as const, subject: { en: "Documents sent for collection · SF-26-00412" }, to: { en: "Volga Credit Bank" } };
    const onLink = workflowMail({ ...d, url: "https://sila.example/request/?t=abc", link: true }, "en");
    expect(onLink.text).toContain("Open the exchange space: https://sila.example/request/?t=abc");
    const seat = workflowMail({ ...d, url: "https://sila.example/trade/shipment/?id=SF-26-00412", link: false }, "en");
    expect(seat.text).not.toContain("exchange space");
    expect(seat.text).toContain("Open the file: https://sila.example/trade/shipment/?id=SF-26-00412");
  });
  it("connects from any browser: signed out, the link signs in first; Google's answer counts by the state the admin signed", async () => {
    const c = config();
    const app = await buildApp({ ...c, LOG_LEVEL: "silent" }, pool);
    // signed out (another browser, a phone): the connect link signs in first, then comes back to it
    const start = await app.inject({ method: "GET", url: "/api/admin/gmail/start" });
    expect(start.statusCode).toBe(302);
    expect(start.headers.location).toBe(`/api/auth/oidc/start?return=${encodeURIComponent("/api/admin/gmail/start")}`);
    // back from Google without Sila's session cookie: the state names the admin who asked, and it is one of Sila's admins
    await pool.query("insert into people (id, data, org, email, \"left\") values ('p-gm-admin', $1, 'sila', 'admin@sila.example', false) on conflict (id) do nothing",
      [{ id: "p-gm-admin", org: "sila", name: { en: "Admin" }, role: { en: "Admin" }, admin: true, email: "admin@sila.example" }]);
    await pool.query("insert into people (id, data, org, email, \"left\") values ('p-gm-other', $1, 'gorizont', 'x@gorizont.example', false) on conflict (id) do nothing",
      [{ id: "p-gm-other", org: "gorizont", name: { en: "X" }, role: { en: "X" }, admin: true, email: "x@gorizont.example" }]);
    const notSila = await app.inject({ method: "GET", url: `/api/admin/gmail/callback?code=c-1&state=${encodeURIComponent(consentState(c, "p-gm-other"))}` });
    expect(notSila.headers.location).toBe("/admin/health/?mail=refused");
    const forged = await app.inject({ method: "GET", url: `/api/admin/gmail/callback?code=c-1&state=${encodeURIComponent(consentState(c, "p-gm-admin").replace(/.$/, "x"))}` });
    expect(forged.headers.location).toBe("/admin/health/?mail=refused");
    // an e-mail that gave up while no account was connected (the outbox before it learnt to wait)
    const gaveUp = (await pool.query<{ id: number }>("insert into outbox (kind, payload, status, attempts, last_error) values ('mail', '{}', 'failed', 8, 'No Gmail account is connected yet: Sila''s admin connects one under Operations') returning id")).rows[0].id;
    // a state signed right but never started from /start (or started before the last one) connects nothing
    const unstarted = await app.inject({ method: "GET", url: `/api/admin/gmail/callback?code=c-1&state=${encodeURIComponent(consentState(c, "p-gm-admin"))}` });
    expect(unstarted.headers.location).toBe("/admin/health/?mail=refused");
    const state = await pendingConsent(pool, c, "p-gm-admin");
    const back = await app.inject({ method: "GET", url: `/api/admin/gmail/callback?code=c-1&state=${encodeURIComponent(state)}` });
    expect(back.headers.location).toBe("/admin/health/?mail=connected");
    // and only once: the same state again is refused
    expect((await app.inject({ method: "GET", url: `/api/admin/gmail/callback?code=c-2&state=${encodeURIComponent(state)}` })).headers.location).toBe("/admin/health/?mail=refused");
    expect((await gmailLink(pool))?.email).toBe("platform@sila.example");
    // connecting doesn't send it after all: an e-mail that gave up stays given up, never sent hours late
    expect((await pool.query("select status, attempts from outbox where id = $1", [gaveUp])).rows[0]).toEqual({ status: "failed", attempts: 8 });
    await app.close();
  });
});

describe("when a provider's sending limit says to try again", () => {
  const now = Date.parse("2026-11-03T03:30:00Z");
  const answer = (h?: string) => new Response("", { status: 429, headers: h ? { "retry-after": h } : {} });
  it("takes its Retry-After, in seconds or as a date, or the time Gmail writes; five minutes when none; an hour at most", () => {
    expect(laterUntil(answer("120"), "", now).toISOString()).toBe("2026-11-03T03:32:00.000Z");
    expect(laterUntil(answer("Tue, 03 Nov 2026 03:40:00 GMT"), "", now).toISOString()).toBe("2026-11-03T03:40:00.000Z");
    expect(laterUntil(answer(), "User-rate limit exceeded.  Retry after 2026-11-03T03:47:46.107Z (Mail sending)", now).toISOString()).toBe("2026-11-03T03:47:46.107Z");
    expect(laterUntil(answer(), "Daily sending limit exceeded", now).toISOString()).toBe("2026-11-03T03:35:00.000Z");
    expect(laterUntil(answer(), "Retry after 2026-11-03T03:00:00Z", now).toISOString()).toBe("2026-11-03T03:35:00.000Z");
    expect(laterUntil(answer("86400"), "", now).toISOString()).toBe("2026-11-03T04:30:00.000Z");
  });
});
