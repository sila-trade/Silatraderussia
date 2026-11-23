import http from "node:http";
import net from "node:net";
import type { AddressInfo } from "node:net";
import type { Pool } from "pg";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { loadConfig } from "../src/config";
import { tx } from "../src/db/q";
import { batchMail, queueWorkflowMails } from "../src/mail/burst";
import { connectGmail } from "../src/mail/gmail";
import { drainOutbox, queueMail } from "../src/mail/outbox";
import { freshDb } from "./db";

// An e-mail goes once. It is claimed before it goes and marked as soon as it went, each in its own step: a stop, a
// restart, a database that fails right after, or an answer that never comes back never sends it a second time. Only a
// refusal from the provider, or a connection that never opened, is tried again. A stand-in plays Google.

let pool: Pool, close: () => Promise<void>;
let server: http.Server, base = "";
/** what reached the stand-in's Gmail */
const received: string[] = [];
/** how it answers: takes it and says so; refuses it; takes it and drops the connection before answering */
let mode: "ok" | "refuse" | "drop" = "ok";
const quiet = { info: () => {}, warn: () => {}, error: () => {} };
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
        if (p.grant_type === "authorization_code") return res.end(JSON.stringify({ access_token: "at-1", refresh_token: "rt-1", id_token: idToken("platform@sila.example"), expires_in: 3600 }));
        return res.end(JSON.stringify({ access_token: "at-2", expires_in: 3600 }));
      }
      if (req.url === "/gmail/v1/users/me/messages/send") {
        if (mode === "refuse") { res.writeHead(503); return res.end(JSON.stringify({ error: { message: "Backend Error" } })); }
        received.push(Buffer.from(JSON.parse(body).raw, "base64url").toString("utf8"));
        if (mode === "drop") return req.socket.destroy();
        return res.end(JSON.stringify({ id: `m${received.length}` }));
      }
      res.writeHead(404); res.end("{}");
    });
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  await connectGmail(pool, config(), "code-1");
});
afterAll(async () => { batchMail({ quiet: 0, max: 15 }); server.close(); await close(); });
beforeEach(async () => { mode = "ok"; received.length = 0; await pool.query("delete from outbox"); });

const config = (api = base) => loadConfig({ ...process.env, MAIL_TRANSPORT: "gmail", GMAIL_CLIENT_ID: "client-1.apps.googleusercontent.com", GMAIL_CLIENT_SECRET: "stand-in-secret",
  GOOGLE_AUTH_BASE: base, GOOGLE_TOKEN_BASE: base, GMAIL_API_BASE: api, PUBLIC_URL: "https://sila.example", MAIL_FROM: "Sila <mail@sila.example>" });
const one = (to: string) => queueMail(pool, to, "verify", { url: "https://sila.example/verify-email/?t=x", name: "Reem" });
const row = async () => (await pool.query<{ status: string; attempts: number; last_error: string | null }>("select status, attempts, last_error from outbox order by id desc limit 1")).rows[0];
/** whatever wait the e-mail was given is over */
const later = () => pool.query("update outbox set next_at = now() - interval '1 second'");

describe("an e-mail goes once", () => {
  it("is sent, marked sent, and not sent again", async () => {
    await one("reem@bayanfoods.com.kw");
    expect(await drainOutbox(pool, config(), quiet)).toBe(1);
    await later();
    expect(await drainOutbox(pool, config(), quiet)).toBe(0);
    expect(received).toHaveLength(1);
    expect(await row()).toMatchObject({ status: "sent", attempts: 1 });
  });

  it("is tried again when the provider refuses it", async () => {
    mode = "refuse";
    await one("hamad@rassalmiya.com.kw");
    expect(await drainOutbox(pool, config(), quiet)).toBe(0);
    expect(await row()).toMatchObject({ status: "pending", attempts: 1 });
    mode = "ok";
    await later();
    expect(await drainOutbox(pool, config(), quiet)).toBe(1);
    expect(received).toHaveLength(1);
  });

  it("is tried again when the connection never opened", async () => {
    // nobody listens there: nothing can have gone
    const closed = http.createServer();
    await new Promise<void>((r) => closed.listen(0, "127.0.0.1", r));
    const port = (closed.address() as AddressInfo).port;
    await new Promise<void>((r) => closed.close(() => r()));
    await one("noura@alsanabel.com.kw");
    expect(await drainOutbox(pool, config(`http://127.0.0.1:${port}`), quiet)).toBe(0);
    expect(await row()).toMatchObject({ status: "pending", attempts: 1 });
    await later();
    expect(await drainOutbox(pool, config(), quiet)).toBe(1);
    expect(received).toHaveLength(1);
  });

  it("is never sent again when the provider took it but no answer came back", async () => {
    mode = "drop";
    await one("fahad@gulfstar.com.kw");
    expect(await drainOutbox(pool, config(), quiet)).toBe(0);
    const r = await row();
    expect(r.status).toBe("unsure");
    expect(r.last_error).toMatch(/may have gone/);
    mode = "ok";
    await later();
    expect(await drainOutbox(pool, config(), quiet)).toBe(0);
    expect(received).toHaveLength(1);
  });

  it("is never sent again when recording it failed after it went", async () => {
    // the database refuses to record this one as sent
    await pool.query(`create or replace function outbox_trip() returns trigger language plpgsql as $$ begin
      if new.status = 'sent' and new.ref = 'tripwire@bayanfoods.com.kw' then raise exception 'database gone'; end if; return new; end $$`);
    await pool.query("create trigger outbox_trip before update on outbox for each row execute function outbox_trip()");
    try {
      await one("tripwire@bayanfoods.com.kw");
      expect(await drainOutbox(pool, config(), quiet)).toBe(0);
      expect(received).toHaveLength(1);
      // still claimed: not due again
      expect((await row()).status).toBe("sending");
      expect(await drainOutbox(pool, config(), quiet)).toBe(0);
      // the claim runs out: it may have gone, so it stays unsent
      await later();
      expect(await drainOutbox(pool, config(), quiet)).toBe(0);
      expect((await row()).status).toBe("unsure");
      expect(received).toHaveLength(1);
    } finally {
      await pool.query("drop trigger outbox_trip on outbox");
    }
  });

  it("is never sent again when Sila stopped while sending it", async () => {
    await one("salem@avtodetal-import.ru");
    await pool.query("update outbox set status = 'sending', next_at = now() - interval '1 second'");
    expect(await drainOutbox(pool, config(), quiet)).toBe(0);
    const r = await row();
    expect(r.status).toBe("unsure");
    expect(r.last_error).toMatch(/stopped while sending/);
    expect(received).toHaveLength(0);
  });

  it("goes as one with a file's others that waited together, and none of them again", async () => {
    batchMail({ quiet: 5, max: 15 });
    try {
      const ids = await tx(pool, async (q) => {
        const ids: string[] = [];
        for (const subject of ["Packing list submitted · SF-26-0950", "Commercial invoice submitted · SF-26-0950"]) {
          const id = `ML-ONCE-${ids.length}-${Date.now()}`;
          await q.query("insert into mails (id, data, version, to_org, at) values ($1, $2, 1, 'gulf', now())", [id,
            { id, at: new Date().toISOString(), to: "gulf", email: "fatima@gulfstar.com.kw", shipment: "SF-26-0950", subject: { en: subject, ar: subject }, body: { en: "", ar: "" }, kind: "received", href: "/trade/" }]);
          ids.push(id);
        }
        await queueWorkflowMails(q, ids, "link:REQ-once");
        return ids;
      });
      mode = "drop";
      await later();
      expect(await drainOutbox(pool, config(), quiet)).toBe(0);
      const rows = (await pool.query<{ status: string }>("select status from outbox where kind = 'mail' and ref = any($1)", [ids])).rows;
      expect(rows.map((x) => x.status)).toEqual(["unsure", "unsure"]);
      mode = "ok";
      await later();
      expect(await drainOutbox(pool, config(), quiet)).toBe(0);
      expect(received).toHaveLength(1);
    } finally { batchMail({ quiet: 0, max: 15 }); }
  });
});

describe("through an SMTP server, the same", () => {
  let smtp: net.Server, port = 0, got = 0;
  let smtpMode: "ok" | "drop" = "ok";
  beforeAll(async () => {
    // a stand-in mail server: takes the message, then answers it, or drops the connection before answering
    smtp = net.createServer((sock) => {
      sock.write("220 stand-in ESMTP\r\n");
      let data = false, buf = "";
      sock.on("data", (d) => {
        buf += d.toString();
        for (let i = buf.indexOf("\r\n"); i >= 0; i = buf.indexOf("\r\n")) {
          const line = buf.slice(0, i);
          buf = buf.slice(i + 2);
          if (data) {
            if (line !== ".") continue;
            data = false; got++;
            if (smtpMode === "drop") { sock.destroy(); return; }
            sock.write("250 queued\r\n");
            continue;
          }
          const cmd = line.toUpperCase();
          if (cmd.startsWith("EHLO") || cmd.startsWith("HELO")) sock.write("250-stand-in\r\n250 OK\r\n");
          else if (cmd === "DATA") { data = true; sock.write("354 go ahead\r\n"); }
          else if (cmd === "QUIT") { sock.write("221 bye\r\n"); sock.end(); }
          else sock.write("250 OK\r\n");
        }
      });
    });
    await new Promise<void>((r) => smtp.listen(0, "127.0.0.1", r));
    port = (smtp.address() as AddressInfo).port;
  });
  afterAll(() => { smtp.close(); });
  beforeEach(() => { smtpMode = "ok"; got = 0; });
  const smtpConfig = (p = port) => loadConfig({ ...process.env, MAIL_TRANSPORT: "smtp", SMTP_URL: `smtp://127.0.0.1:${p}`, MAIL_FROM: "Sila <mail@sila.example>" });

  it("sends once, and not again", async () => {
    await one("reem@bayanfoods.com.kw");
    expect(await drainOutbox(pool, smtpConfig(), quiet)).toBe(1);
    await later();
    expect(await drainOutbox(pool, smtpConfig(), quiet)).toBe(0);
    expect(got).toBe(1);
  });

  it("tries again when the server can't be reached, and never when it took the message without answering", async () => {
    const closed = http.createServer();
    await new Promise<void>((r) => closed.listen(0, "127.0.0.1", r));
    const dead = (closed.address() as AddressInfo).port;
    await new Promise<void>((r) => closed.close(() => r()));
    await one("hamad@rassalmiya.com.kw");
    expect(await drainOutbox(pool, smtpConfig(dead), quiet)).toBe(0);
    expect(await row()).toMatchObject({ status: "pending", attempts: 1 });
    await pool.query("delete from outbox");
    smtpMode = "drop";
    await one("fahad@gulfstar.com.kw");
    expect(await drainOutbox(pool, smtpConfig(), quiet)).toBe(0);
    expect((await row()).status).toBe("unsure");
    smtpMode = "ok";
    await later();
    expect(await drainOutbox(pool, smtpConfig(), quiet)).toBe(0);
    expect(got).toBe(1);
  });
});
