import type { Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { sweepSignatures } from "../src/auth/signing";
import { sweepMail } from "../src/mail/outbox";
import { freshDb } from "./db";

// What the server lets go of every few minutes (main.ts), as the privacy notice says (isms/privacy.md): one-time links
// used or expired more than a day ago, e-mails older than twelve months, signatures started and never signed after an
// hour. What is still due, recent or signed stays (the gap audit of 7 November: no test ran these).

let pool: Pool, close: () => Promise<void>;
beforeAll(async () => { ({ pool, close } = await freshDb()); });
afterAll(async () => { await close(); });

describe("what the server lets go of", () => {
  it("one-time links used or expired more than a day ago; the live and the just-used stay", async () => {
    const user = (await pool.query<{ id: string }>("insert into users (email, name) values ('sweep@house.example', 'Sweep') returning id")).rows[0].id;
    const token = (hash: string, used: string | null, expires: string) => pool.query(
      `insert into auth_tokens (id, purpose, user_id, used_at, expires_at) values ($1, 'verify', $2, ${used ?? "null"}, ${expires})`, [hash, user]);
    await token("a".repeat(64), "now() - interval '2 days'", "now() + interval '1 day'");
    await token("b".repeat(64), null, "now() - interval '2 days'");
    await token("c".repeat(64), "now() - interval '1 hour'", "now() + interval '1 day'");
    await token("d".repeat(64), null, "now() + interval '1 day'");
    await sweepMail(pool);
    const left = (await pool.query<{ id: string }>("select id from auth_tokens order by id")).rows.map((r) => r.id[0]);
    expect(left).toEqual(["c", "d"]);
  });

  it("account e-mails older than twelve months; this year's stay", async () => {
    const mail = (to: string, at: string) => pool.query(`insert into outbox (kind, payload, status, created_at, sent_at) values ('account', $1, 'sent', ${at}, ${at})`, [{ to, template: "verify", data: {} }]);
    await mail("old@house.example", "now() - interval '13 months'");
    await mail("new@house.example", "now() - interval '11 months'");
    await sweepMail(pool);
    const left = (await pool.query<{ to: string }>("select payload->>'to' as to from outbox where kind = 'account'")).rows.map((r) => r.to);
    expect(left).toEqual(["new@house.example"]);
  });

  it("a signature started and not signed within the hour; a signed one is evidence, kept", async () => {
    const sig = (id: string, state: string, at: string) => pool.query(`insert into signatures (id, state, created_at, org, title, fields, digest, nonce) values ($1, $2, ${at}, 'gorizont', 'An invoice', '{}', $3, 'n')`, [id, state, "e".repeat(64)]);
    await sig("SIG-old-pending", "pending", "now() - interval '2 hours'");
    await sig("SIG-new-pending", "pending", "now() - interval '10 minutes'");
    await sig("SIG-old-signed", "signed", "now() - interval '2 hours'");
    await sweepSignatures(pool);
    const left = (await pool.query<{ id: string }>("select id from signatures order by id")).rows.map((r) => r.id);
    expect(left).toEqual(["SIG-new-pending", "SIG-old-signed"]);
  });
});
