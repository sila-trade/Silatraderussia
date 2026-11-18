import http from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Pool } from "pg";
import { loadConfig } from "../src/config";
import { addressOf, drainOutbox, queueMail } from "../src/mail/outbox";
import { freshDb } from "./db";

// Sila's e-mail through Brevo's HTTPS API, for hosts that block outbound SMTP (Render's free plan): each message in
// the outbox goes out as one API call with Sila's sender and reply-to, and a refusal keeps it waiting to be tried again.

let pool: Pool, close: () => Promise<void>;
let server: http.Server, base = "";
const got: { key?: string; body: Record<string, unknown> }[] = [];
let answer = 201;
const quiet = { info: () => {}, warn: () => {}, error: () => {} };

beforeAll(async () => {
  ({ pool, close } = await freshDb());
  server = http.createServer((req, res) => {
    let raw = "";
    req.on("data", (c) => { raw += c; });
    req.on("end", () => {
      if (req.method === "POST" && req.url === "/v3/smtp/email") got.push({ key: req.headers["api-key"] as string, body: JSON.parse(raw) });
      res.writeHead(answer, { "content-type": "application/json" });
      res.end(answer === 201 ? JSON.stringify({ messageId: `<m${got.length}@brevo>` }) : JSON.stringify({ code: "unauthorized", message: "Key not found" }));
    });
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
afterAll(async () => { server.close(); await close(); });

const config = () => loadConfig({ ...process.env, MAIL_TRANSPORT: "brevo", BREVO_API_KEY: "xkeysib-test", BREVO_BASE: base, MAIL_FROM: "Sila <mail@sila.example>", MAIL_REPLY_TO: "Sila team <mail@sila.example>" });

describe("e-mail through Brevo", () => {
  it("reads a sender written as a name and an address", () => {
    expect(addressOf("Sila <mail@sila.example>")).toEqual({ name: "Sila", email: "mail@sila.example" });
    expect(addressOf("team@sila.example")).toEqual({ email: "team@sila.example" });
  });

  it("sends each message in the outbox as one call, with the sender, the reply-to and both bodies", async () => {
    await queueMail(pool, "reem@bayanfoods.com.kw", "verify", { url: "https://sila.example/verify-email/?t=abc", name: "Reem" });
    expect(await drainOutbox(pool, config(), quiet)).toBe(1);
    expect(got).toHaveLength(1);
    expect(got[0].key).toBe("xkeysib-test");
    expect(got[0].body).toMatchObject({ sender: { name: "Sila", email: "mail@sila.example" }, replyTo: { email: "mail@sila.example" }, to: [{ email: "reem@bayanfoods.com.kw" }] });
    expect(String(got[0].body.subject).length).toBeGreaterThan(0);
    expect(String(got[0].body.htmlContent)).toContain("https://sila.example/verify-email/?t=abc");
    expect(String(got[0].body.textContent)).toContain("https://sila.example/verify-email/?t=abc");
    expect((await pool.query("select status from outbox order by id desc limit 1")).rows[0].status).toBe("sent");
  });

  it("sends an account's e-mail before the files' waiting ahead of it: someone is waiting for their code", async () => {
    // (a backlog of file e-mails, then a signing code)
    for (let i = 0; i < 3; i++) await pool.query("insert into outbox (kind, ref, payload) values ('mail', $1, $2)", [`ML-BACKLOG-${i}`, { mail: `ML-BACKLOG-${i}` }]);
    await queueMail(pool, "sara@ningbo-lights.com.cn", "signCode", { code: "123456", org: { en: "Ningbo Lights", ar: "Ningbo Lights" } });
    const before = got.length;
    expect(await drainOutbox(pool, config(), quiet, 1)).toBe(1);
    expect(got.slice(before).map((g) => (g.body.to as { email: string }[])[0].email)).toEqual(["sara@ningbo-lights.com.cn"]);
    expect((await pool.query("select count(*)::int as n from outbox where kind = 'mail' and status = 'pending'")).rows[0].n).toBe(3);
    await pool.query("delete from outbox where kind = 'mail'");
  });

  it("keeps a message Brevo refuses, with why, to try again later", async () => {
    answer = 401;
    await queueMail(pool, "hamad@rassalmiya.com.kw", "verify", { url: "https://sila.example/verify-email/?t=def", name: "Hamad" });
    expect(await drainOutbox(pool, config(), quiet)).toBe(0);
    const row = (await pool.query<{ status: string; attempts: number; last_error: string }>("select status, attempts, last_error from outbox order by id desc limit 1")).rows[0];
    expect(row).toMatchObject({ status: "pending", attempts: 1 });
    expect(row.last_error).toMatch(/Brevo answered 401/);
    answer = 201;
  });

  it("never sends an e-mail hours late: one that couldn't leave within two hours expires", async () => {
    const before = got.length;
    // the one left pending by the refusal above, and one queued three hours ago that never got out
    await pool.query("update outbox set status = 'sent' where status = 'pending'");
    await queueMail(pool, "late@supplier.example.com", "verify", { url: "https://sila.example/verify-email/?t=old", name: "Late" });
    await pool.query("update outbox set created_at = now() - interval '3 hours' where id = (select max(id) from outbox)");
    expect(await drainOutbox(pool, config(), quiet)).toBe(0);
    expect(got).toHaveLength(before);
    expect((await pool.query("select status from outbox order by id desc limit 1")).rows[0].status).toBe("expired");
  });

  it("is refused at start without its key", () => {
    expect(() => loadConfig({ ...process.env, MAIL_TRANSPORT: "brevo", BREVO_API_KEY: "" })).toThrow(/BREVO_API_KEY/);
  });
});
