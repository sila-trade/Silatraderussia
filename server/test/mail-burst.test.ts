import type { Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { resetEnv } from "@core/env";
import type { Ws } from "@core/types";
import { execute, type Caller } from "../src/core/execute";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { loadScenario } from "../src/core/fixtures";
import { tx } from "../src/db/q";
import { queueWorkflowMails, RECIPIENT_HOURLY, SENDER_HOURLY } from "../src/mail/burst";
import { drainOutbox } from "../src/mail/outbox";
import { loadConfig } from "../src/config";
import { freshDb } from "./db";
import { deltaHolds, everyone } from "./delta";

// No bursts of e-mail: the same e-mail to the same address goes once in half an hour, a conversation e-mails once until
// it is read, an address gets a bounded number of Sila's e-mails an hour and a company has a bounded number sent for it.
// Past these an e-mail is held, not sent; the work itself goes on.

let pool: Pool, close: () => Promise<void>;
const quiet = { info: () => {}, warn: () => {}, error: () => {} };
beforeAll(async () => {
  resetEnv();
  ({ pool, close } = await freshDb());
  installServerEnv();
  loadTariffFile(tariffPath());
  await loadScenario(pool, "demo");
});
afterAll(async () => { await close(); });

const seat = (ws: Ws, org: string, person: string): Caller => ({ kind: "seat", userId: "00000000-0000-0000-0000-000000000000", sessionId: "test", ws, actor: { org, person } });
const link = (shipment: string, org: string, person: string): Caller => ({ kind: "link", requestId: `REQ-${org}`, shipment, actor: { org, person } });
let k = 0;
// (every step: each company's screen brought up to date from the files it changed is its screen read again; delta.ts)
const run = async (c: Caller, name: string, args: unknown[]) => deltaHolds(pool, await everyone(pool), () => execute(pool, c, name as never, args, `burst-${k++}`));
/** what the outbox holds for these mails: going out, or held and why */
const fate = async (ids: string[]) => (await pool.query<{ status: string; held: string | null }>("select status, payload->>'held' as held from outbox where kind = 'mail' and ref = any($1) order by id", [ids])).rows;

describe("e-mail without bursts", () => {
  it("sends the same e-mail to the same address once in half an hour", async () => {
    const chen = link("SF-26-0412", "ningbo", "p-chen");
    const day = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString();
    const first = await run(chen, "updateDates", ["SF-26-0412", day(3), day(24)]);
    expect(first.mails.length).toBeGreaterThan(0);
    expect((await fate(first.mails)).every((r) => r.status === "pending")).toBe(true);
    // other dates are other news (A5-03): e-mailed
    const moved = await run(chen, "updateDates", ["SF-26-0412", day(4), day(25)]);
    expect((await fate(moved.mails)).every((r) => r.status === "pending")).toBe(true);
    // the same words to the same address, minutes later: in Sila, not in their inbox again
    const twice = await tx(pool, async (q) => {
      for (const id of ["ML-SAME-1", "ML-SAME-2"]) await q.query("insert into mails (id, data, version, to_org, at) values ($1, $2, 1, 'gorizont', now())",
        [id, { id, at: new Date().toISOString(), to: "gorizont", email: "ops@same.example", subject: { en: "Same news" }, body: { en: "Arrives 17 Dec" }, kind: "update" }]);
      return ["ML-SAME-1", "ML-SAME-2"];
    });
    for (const id of twice) await tx(pool, (q) => queueWorkflowMails(q, [id], "org:burst-same"));
    expect((await fate(twice)).map((r) => r.held ?? r.status)).toEqual(["pending", "same"]);
  });

  it("e-mails a conversation once until it is read, however many messages", async () => {
    const chen = link("SF-26-0412", "ningbo", "p-chen");
    const one = await run(chen, "sendMessage", ["gorizont", { en: "The invoice is ready" }, "SF-26-0412"]);
    const two = await run(chen, "sendMessage", ["gorizont", { en: "And the packing list" }, "SF-26-0412"]);
    const three = await run(chen, "sendMessage", ["gorizont", { en: "Both are uploaded" }, "SF-26-0412"]);
    expect(one.mails.length).toBeGreaterThan(0);
    expect(two.mails).toEqual([]);
    expect(three.mails).toEqual([]);
    // read, the next message e-mails again
    await run(seat("trade", "gorizont", "p-sokolova"), "readMessages", ["ningbo", "SF-26-0412"]);
    const four = await run(chen, "sendMessage", ["gorizont", { en: "One more thing" }, "SF-26-0412"]);
    expect(four.mails.length).toBeGreaterThan(0);
  });

  it("holds an address's e-mails past its hourly number, and a company's past its own", async () => {
    const insert = (n: number, email: (i: number) => string, token?: (i: number) => string) => tx(pool, async (q) => {
      const ids: string[] = [];
      for (let i = 0; i < n; i++) {
        const id = `ML-BURST-${k}-${i}`;
        await q.query("insert into mails (id, data, version, to_org, at) values ($1, $2, 1, 'gorizont', now())",
          [id, { id, at: new Date().toISOString(), to: "gorizont", email: email(i), subject: { en: `Update ${k}-${i}` }, body: { en: "" }, kind: "update", ...(token ? { token: token(i) } : {}) }]);
        ids.push(id);
      }
      k++;
      return ids;
    });
    // one address, many different e-mails in the hour
    const many = await insert(RECIPIENT_HOURLY + 5, () => "ops@burst-one.example");
    expect(await tx(pool, (q) => queueWorkflowMails(q, many, "org:burst-a"))).toBe(RECIPIENT_HOURLY);
    expect((await fate(many)).filter((r) => r.held === "recipient")).toHaveLength(5);
    // and at the hour's end one e-mail tells the address how many more there were (A5-05, В-36)
    const told = async () => (await pool.query<{ next_at: string; template: string; status: string; subject: string | null }>(
      "select next_at, payload->>'template' as template, status, payload->'rendered'->>'subject' as subject from outbox where kind = 'account' and ref = 'ops@burst-one.example'")).rows;
    expect((await told()).map((r) => [r.template, r.status, new Date(r.next_at).getTime() % 3_600_000])).toEqual([["heldHour", "pending", 0]]);
    await pool.query("update outbox set next_at = now() where kind = 'account' and ref = 'ops@burst-one.example'");
    await drainOutbox(pool, loadConfig({ ...process.env, MAIL_TRANSPORT: "log", SANDBOX: "on", TEST_ROUTES: "false" }), quiet, 1);
    expect(await told()).toMatchObject([{ status: "sent", subject: "Еще 5 событий в Sila · 5 more updates on Sila" }]);
    // one company, many addresses
    const wide = await insert(SENDER_HOURLY + 3, (i) => `p${i}@burst-wide.example`);
    expect(await tx(pool, (q) => queueWorkflowMails(q, wide, "org:burst-b"))).toBe(SENDER_HOURLY);
    expect((await fate(wide)).filter((r) => r.held === "sender")).toHaveLength(3);
    // a party's link to a file goes whatever the hour brought it: a busy shipping agent asked on many files
    const links = await insert(RECIPIENT_HOURLY + 5, () => "ops@burst-agent.example", (i) => `tok-burst-${i}`);
    expect(await tx(pool, (q) => queueWorkflowMails(q, links, "org:burst-c"))).toBe(RECIPIENT_HOURLY + 5);
    expect((await fate(links)).filter((r) => r.held)).toHaveLength(0);
    // Sila's own rounds have no sender budget
    const round = await insert(5, (i) => `r${i}@burst-round.example`);
    expect(await tx(pool, (q) => queueWorkflowMails(q, round, null))).toBe(5);
  });

  it("refuses the same person on a team twice", async () => {
    await expect(run(seat("trade", "gorizont", "p-sokolova"), "addMember", [{ name: "Elena again", email: "E.SOKOLOVA@gorizont-trade.ru" }])).rejects.toMatchObject({ code: "refused" });
  });
});
