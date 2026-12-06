import type { Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { loadConfig } from "../src/config";
import { tx } from "../src/db/q";
import { batchMail, NEW_ADDRESSES_DAILY, queueWorkflowMails } from "../src/mail/burst";
import { opsStatus } from "../src/ops/status";
import { drainOutbox } from "../src/mail/outbox";
import { freshDb } from "./db";

// A file's e-mails to one address go out as one: a supplier sending six documents makes one e-mail to the importer,
// five minutes after the last of them (at most fifteen after the first), listing each. What the person already read in
// Sila is left out; a reminder, an invitation or an account's e-mail goes at once.

let pool: Pool, close: () => Promise<void>;
const quiet = { info: () => {}, warn: () => {}, error: () => {} };
const config = () => loadConfig({ ...process.env, MAIL_TRANSPORT: "log" });
beforeAll(async () => {
  ({ pool, close } = await freshDb());
  batchMail({ quiet: 5, max: 15 });
});
afterAll(async () => { batchMail({ quiet: 0, max: 15 }); await close(); });

let k = 0;
type M = { email?: string; shipment?: string; subject: string; body?: string; kind?: string; notice?: string; token?: string; to?: string };
/** e-mails as a command writes them, queued as the command queues them */
const queue = (ms: M[], sender = "link:REQ-batch") => tx(pool, async (q) => {
  const ids: string[] = [];
  for (const m of ms) {
    const id = `ML-BATCH-${k++}`;
    await q.query("insert into mails (id, data, version, to_org, at) values ($1, $2, 1, $3, now())",
      [id, { id, at: new Date().toISOString(), to: m.to ?? "gorizont", email: m.email ?? "sokolova@batch.example.org", shipment: m.shipment, subject: { en: m.subject },
        body: { en: m.body ?? "" }, kind: m.kind ?? "received", href: m.shipment ? `/trade/shipment/?id=${m.shipment}` : "/trade/", ...(m.notice ? { notice: m.notice } : {}), ...(m.token ? { token: m.token } : {}) }, m.to ?? "gorizont"]);
    ids.push(id);
  }
  await queueWorkflowMails(q, ids, sender);
  return ids;
});
const rows = async (ids: string[]) => (await pool.query<{ ref: string; status: string; due: number; payload: Record<string, unknown> }>(
  "select ref, status, extract(epoch from next_at - now())::float as due, payload from outbox where kind = 'mail' and ref = any($1) order by id", [ids])).rows;
/** the window closes: everything waiting is due now */
const close_ = (ids: string[]) => pool.query("update outbox set next_at = now() - interval '1 second' where kind = 'mail' and ref = any($1)", [ids]);

describe("a file's e-mails to one address, as one", () => {
  it("holds a file's e-mails for five minutes after the last, then sends one listing each", async () => {
    const ids = await queue([
      { shipment: "SF-26-0901", subject: "Packing list submitted · SF-26-0901", body: "by Ivanov & co" },
      { shipment: "SF-26-0901", subject: "Certificate of origin submitted · SF-26-0901", body: "by Ivanov & co" },
      { shipment: "SF-26-0901", subject: "Commercial invoice submitted · SF-26-0901", body: "by Ivanov & co" },
    ]);
    const waiting = await rows(ids);
    expect(waiting.every((r) => r.status === "pending" && r.due > 4 * 60 && r.due <= 5 * 60 + 1)).toBe(true);
    expect(new Set(waiting.map((r) => r.payload.batch)).size).toBe(1);
    // not yet: nothing goes out while the window is open
    expect(await drainOutbox(pool, config(), quiet)).toBe(0);
    await close_(ids);
    expect(await drainOutbox(pool, config(), quiet)).toBe(1);
    const after = await rows(ids);
    const lead = after.find((r) => r.payload.rendered)!;
    const rendered = lead.payload.rendered as { subject: string; text: string };
    // (written in Russian first, then in English: what each event said stays as it was given)
    expect(rendered.subject).toMatch(/^3 документа представлено · SF-26-0901/);
    // each document on its line, the sender once
    for (const d of ["Packing list submitted", "Certificate of origin submitted", "Commercial invoice submitted"]) expect(rendered.text).toContain(`- ${d}`);
    // (in its Russian half: the events here were given in English only, so the English half repeats them)
    expect(rendered.text.split("— — —")[0].split("by Ivanov & co").length - 1).toBe(1);
    // the newest carries the e-mail; the others went in it
    expect(lead.ref).toBe(ids[2]);
    expect(after.filter((r) => r !== lead).every((r) => r.status === "sent" && r.payload.into)).toBe(true);
  });

  it("moves the window on with each e-mail, never past fifteen minutes from the first", async () => {
    const [first] = await queue([{ shipment: "SF-26-0902", subject: "Packing list submitted · SF-26-0902" }]);
    await pool.query("update outbox set created_at = now() - interval '14 minutes' where kind = 'mail' and ref = $1", [first]);
    const [next] = await queue([{ shipment: "SF-26-0902", subject: "Commercial invoice submitted · SF-26-0902" }]);
    const both = await rows([first, next]);
    // fifteen minutes from the first: one minute from now, for both
    expect(both.every((r) => r.due > 50 && r.due < 70)).toBe(true);
  });

  it("keeps files and addresses apart, and sends a reminder, or an e-mail about no file, at once", async () => {
    const ids = await queue([
      { shipment: "SF-26-0903", subject: "Packing list submitted · SF-26-0903" },
      { shipment: "SF-26-0904", subject: "Packing list submitted · SF-26-0904" },
      { shipment: "SF-26-0903", subject: "Packing list submitted · SF-26-0903", email: "broker@batch.example.org" },
      { shipment: "SF-26-0903", subject: "Still needed · SF-26-0903", kind: "reminder", email: "chen@batch.example.org" },
      { subject: "Your company is verified", kind: "verification", email: "chen@batch.example.org" },
    ]);
    const r = await rows(ids);
    expect(new Set(r.slice(0, 3).map((x) => x.payload.batch)).size).toBe(3);
    expect(r.slice(3).every((x) => !x.payload.batch && x.due <= 1)).toBe(true);
    // the two at once go now; the three waiting stay
    expect(await drainOutbox(pool, config(), quiet)).toBe(2);
    expect((await rows(ids)).slice(0, 3).every((x) => x.status === "pending")).toBe(true);
  });

  it("keeps apart the companies one address serves: each gets its own e-mail, never another's news", async () => {
    const shared = "shared@batch.example.org";
    const ids = await queue([
      { shipment: "SF-26-0909", subject: "Documents presented under the letter of credit · SF-26-0909", to: "severny", email: shared },
      { shipment: "SF-26-0909", subject: "Gorizont Trade corrected the shipment's details · SF-26-0909", to: "gorizont", email: shared },
      { shipment: "SF-26-0909", subject: "New dates · SF-26-0909", to: "gorizont", email: shared },
    ]);
    const r = await rows(ids);
    expect(r[1].payload.batch).toBe(r[2].payload.batch);
    expect(r[0].payload.batch).not.toBe(r[1].payload.batch);
    await close_(ids);
    expect(await drainOutbox(pool, config(), quiet)).toBe(2);
    const out = (await rows(ids)).filter((x) => x.payload.rendered).map((x) => x.payload.rendered as { to: string; subject: string; text: string });
    const bank = out.find((x) => /letter of credit/.test(x.subject))!, gorizont = out.find((x) => /^New dates и еще 1 обновление · SF-26-0909/.test(x.subject))!;
    expect(bank.text).not.toMatch(/corrected the shipment's details|New dates/);
    expect(gorizont.text).not.toMatch(/letter of credit/);
    expect(out.every((x) => x.to === shared)).toBe(true);
  });

  it("sends a party named on a file its own e-mail at once, never waiting with its updates", async () => {
    const agent = "agent@batch.example.org";
    const ids = await queue([
      { shipment: "SF-26-0910", subject: "Vas & co names you as the shipping agent · SF-26-0910", kind: "documents_asked", to: "severny", email: agent, token: "t-agent" },
      { shipment: "SF-26-0910", subject: "New dates · SF-26-0910", kind: "request", to: "severny", email: agent, token: "t-agent" },
    ]);
    const r = await rows(ids);
    // the ask goes now, alone; the news waits for its window
    expect(r[0].payload.batch).toBeUndefined();
    expect(r[0].due).toBeLessThanOrEqual(1);
    expect(r[1].payload.batch).toBeDefined();
    expect(await drainOutbox(pool, config(), quiet)).toBe(1);
    const sent = (await rows(ids))[0].payload.rendered as { subject: string; text: string };
    expect(sent.subject).toMatch(/^Vas & co names you as the shipping agent · SF-26-0910/);
    expect(sent.text).not.toMatch(/New dates/);
  });

  it("leaves out what the person already read in Sila, and sends a lone e-mail as it was", async () => {
    const seen = `N-BATCH-${k}`, unseen = `N-BATCH-${k + 1}`;
    for (const [id, read] of [[seen, true], [unseen, false]] as const)
      await pool.query("insert into notices (id, data, version, org, ws, at, read) values ($1, $2, 1, 'gorizont', 'trade', now(), $3)",
        [id, { id, ws: "trade", org: "gorizont", at: new Date().toISOString(), title: { en: "x" }, body: { en: "" }, href: "/trade/", read }, read]);
    const ids = await queue([
      { shipment: "SF-26-0905", subject: "Packing list submitted · SF-26-0905", body: "by Ivanov & co", notice: seen },
      { shipment: "SF-26-0905", subject: "Health certificate submitted · SF-26-0905", body: "by Ivanov & co", notice: unseen },
    ]);
    await close_(ids);
    expect(await drainOutbox(pool, config(), quiet)).toBe(1);
    const r = await rows(ids);
    expect(r[0]).toMatchObject({ status: "skipped", payload: expect.objectContaining({ seen: true }) });
    expect((r[1].payload.rendered as { subject: string }).subject).toMatch(/^Health certificate submitted · SF-26-0905/);
    // all read: nothing goes
    const both = await queue([{ shipment: "SF-26-0906", subject: "Packing list submitted · SF-26-0906", notice: seen }]);
    await close_(both);
    expect(await drainOutbox(pool, config(), quiet)).toBe(0);
    expect((await rows(both))[0].status).toBe("skipped");
  });

  it("names a mix of events by the newest and how many more, with the button of the one that asks most", async () => {
    const ids = await queue([
      { shipment: "SF-26-0907", subject: "Packing list submitted · SF-26-0907", body: "by Ivanov & co", kind: "received" },
      { shipment: "SF-26-0907", subject: "Commercial invoice needs correction · SF-26-0907", body: "Back with Ivanov & co for correction", kind: "update" },
    ]);
    await close_(ids);
    expect(await drainOutbox(pool, config(), quiet)).toBe(1);
    const lead = (await rows(ids)).find((r) => r.payload.rendered)!;
    const rendered = lead.payload.rendered as { subject: string; text: string };
    expect(rendered.subject).toMatch(/^Commercial invoice needs correction и еще 1 обновление · SF-26-0907/);
    expect(rendered.text).toContain("- Packing list submitted · by Ivanov & co");
    expect(rendered.text).toContain("- Commercial invoice needs correction · Back with Ivanov & co for correction");
    expect(rendered.text).toContain("Проверить и направить:");
  });

  it("sends each at once where no window is set (the test routes' default)", async () => {
    batchMail({ quiet: 0, max: 15 });
    try {
      const ids = await queue([{ shipment: "SF-26-0908", subject: "Packing list submitted · SF-26-0908" }]);
      expect((await rows(ids))[0].payload.batch).toBeUndefined();
    } finally { batchMail({ quiet: 5, max: 15 }); }
    expect(loadConfig({ ...process.env, TEST_ROUTES: "true", NODE_ENV: "test" }).MAIL_BATCH_MINUTES).toBe(0);
    expect(loadConfig({ ...process.env, TEST_ROUTES: "false", NODE_ENV: "test" }).MAIL_BATCH_MINUTES).toBe(5);
  });
});

describe("e-mails carrying a party's link to its file", () => {
  const named = (i: number) => ({ shipment: "SF-26-0950", subject: `You are named on a file · ${i}`, kind: "documents_asked", email: `party${i}@named.example.org`, token: `t-named-${i}` });
  it("go to so many new addresses a day from a company, and past them the command is refused (QA SEC-23)", async () => {
    // one cap a day for a company, counted afresh here
    await pool.query("delete from rate_limits where key like 'mailnew:%'");
    const org = "org:gorizont";
    for (let i = 0; i < NEW_ADDRESSES_DAILY; i++) await queue([named(i)], org);
    await expect(queue([named(999)], org)).rejects.toMatchObject({ status: 429, code: "too_many_new_addresses", reason: { ru: expect.stringMatching(/новые адреса/) } });
    // an address already written to today is no new one; and nothing of the refused command stays
    await expect(queue([named(0)], org)).resolves.toHaveLength(1);
    expect((await pool.query("select count(*)::int as n from mails where data->>'email' = 'party999@named.example.org'")).rows[0].n).toBe(0);
  }, 60_000);
  it("one with a link waits for the mail to come back, never expiring; what didn't go in a day shows on the monitor (QA DR-13)", async () => {
    await pool.query("delete from rate_limits where key like 'mailnew:%'");
    // (the hundred links the test above queued never expire: out of the way, or a drain of 20 never reaches these)
    await pool.query("update outbox set status = 'sent' where kind = 'mail' and status = 'pending'");
    const [link] = await queue([{ ...named(200), subject: "You are named · late" }]);
    const [news] = await queue([{ subject: "New dates · late", kind: "request", email: "late-news@named.example.org" }]);
    await pool.query("update outbox set created_at = now() - interval '3 hours' where kind = 'mail' and ref = any($1)", [[link, news]]);
    await drainOutbox(pool, config(), quiet);
    expect([(await rows([link]))[0].status, (await rows([news]))[0].status]).toEqual(["sent", "expired"]);
    const box = (await opsStatus(pool, config(), { anchoring: false, screening: false, benchmarks: false, fx: false, screeningHours: 24, regulationHours: 168, diligenceDays: 30 })).checks.find((c) => c.name === "outbox:mail");
    expect(box).toMatchObject({ ok: false, detail: { en: expect.stringMatching(/1 not sent in the last day/) } });
  });
});
