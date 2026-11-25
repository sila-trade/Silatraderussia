import http from "node:http";
import type { AddressInfo } from "node:net";
import type { Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { seed } from "@core/seed";
import type { Shipment, State } from "@core/types";
import { loadConfig } from "../src/config";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { loadState } from "../src/core/fixtures";
import { tx } from "../src/db/q";
import { batchMail, queueWorkflowMails } from "../src/mail/burst";
import { drainOutbox } from "../src/mail/outbox";
import { freshDb } from "./db";

// Every e-mail about one shipment to one person lands in one conversation (the owner, 7 November): the subject names the
// shipment and the other side of it, the same at every step, and each message replies to the one conversation's made-up
// first message, so the reader's mail program keeps them together. The news is the e-mail's first line.

const AT = "2026-10-01T09:00:00.000Z";
let pool: Pool, close: () => Promise<void>, st: State, s: Shipment;
let server: http.Server, base = "";
const got: Record<string, unknown>[] = [];
const quiet = { info: () => {}, warn: () => {}, error: () => {} };

beforeAll(async () => {
  installServerEnv(); loadTariffFile(tariffPath());
  ({ pool, close } = await freshDb());
  st = await loadState(pool, seed(AT));
  s = st.shipments.find((x) => x.importer === "gorizont" && !!x.exporter && !x.cancelled)!;
  batchMail({ quiet: 0, max: 15 });
  server = http.createServer((req, res) => {
    let raw = "";
    req.on("data", (c) => { raw += c; });
    req.on("end", () => { got.push(JSON.parse(raw)); res.writeHead(201, { "content-type": "application/json" }); res.end(JSON.stringify({ messageId: `<m${got.length}@brevo>` })); });
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
afterAll(async () => { batchMail({ quiet: 5, max: 15 }); server.close(); await close(); });

const config = () => loadConfig({ ...process.env, MAIL_TRANSPORT: "brevo", BREVO_API_KEY: "xkeysib-test", BREVO_BASE: base, MAIL_FROM: "Sila <team@sila-mail.org>", PUBLIC_URL: "https://sila-trading.com" });
let k = 0;
/** one e-mail as a command writes it, sent at once; what went out */
const send = async (m: { to: string; email: string; subject: string; kind?: string; shipment?: string }) => {
  const id = `ML-THREAD-${k++}`;
  await tx(pool, async (q) => {
    await q.query("insert into mails (id, data, version, to_org, at) values ($1, $2, 1, $3, now())",
      [id, { id, at: new Date().toISOString(), to: m.to, email: m.email, shipment: m.shipment ?? s.id, subject: { en: m.subject }, body: { en: "" }, kind: m.kind ?? "received", href: "/trade/" }, m.to]);
    await queueWorkflowMails(q, [id], null);
  });
  await pool.query("update outbox set next_at = now() - interval '1 second' where kind = 'mail' and ref = $1", [id]);
  const before = got.length;
  expect(await drainOutbox(pool, config(), quiet)).toBe(1);
  return got[before] as { subject: string; textContent: string; headers?: Record<string, string> };
};

describe("a shipment's e-mails to one person, in one conversation", () => {
  it("names the shipment and the other side in the subject at every step, and replies to the same conversation", async () => {
    const supplier = st.orgs[s.exporter!].short.en;
    const a = await send({ to: "gorizont", email: "sokolova@gorizont-thread.org", subject: "Commercial invoice submitted" });
    const b = await send({ to: "gorizont", email: "sokolova@gorizont-thread.org", subject: "Declaration approved" });
    // (in the reader's language: this importer is in Russia)
    expect(a.subject.startsWith(`Поставка ${s.id} от `)).toBe(true);
    expect(a.subject).toContain(supplier);
    expect(b.subject).toBe(a.subject);
    // the news leads the e-mail, under the greeting
    expect(a.textContent.split("\n").slice(0, 3).join("\n")).toContain("Commercial invoice submitted");
    expect(b.textContent.split("\n").slice(0, 3).join("\n")).toContain("Declaration approved");
    // both reply to the shipment's conversation for this person, on Sila's own address
    expect(a.headers?.["In-Reply-To"]).toMatch(new RegExp(`^<shipment\\.${s.id}\\.[0-9a-f]{16}@sila-trading\\.com>$`));
    expect(b.headers).toEqual(a.headers);
    expect(a.headers?.References).toBe(a.headers?.["In-Reply-To"]);
    // what went out keeps the news beside the subject, for Sila's own mail view
    const row = (await pool.query<{ payload: { rendered: { news?: string; thread?: string } } }>("select payload from outbox where kind = 'mail' order by id desc limit 1")).rows[0];
    expect(row.payload.rendered.news).toMatch(/^Declaration approved/);
    expect(row.payload.rendered.thread).toBe(a.headers?.["In-Reply-To"]);
  });

  it("is its own conversation for each person, and the supplier's names the buyer", async () => {
    const one = await send({ to: "gorizont", email: "sokolova@gorizont-thread.org", subject: "Packing list submitted" });
    const other = await send({ to: "gorizont", email: "orlov@gorizont-thread.org", subject: "Packing list submitted" });
    expect(other.subject).toBe(one.subject);
    expect(other.headers?.["In-Reply-To"]).not.toBe(one.headers?.["In-Reply-To"]);
    // (in the deployment's language: Russian, the buyer by its Russian name)
    const buyer = st.orgs.gorizont.short.ru ?? st.orgs.gorizont.short.en;
    const sup = await send({ to: s.exporter!, email: "sales@supplier-thread.org", subject: "Documents asked" });
    expect(sup.subject.startsWith(`Поставка ${s.id} для ${buyer}`), sup.subject).toBe(true);
  });

  it("leaves an invitation and an e-mail about no shipment on their own, under their news", async () => {
    const inv = await send({ to: "gorizont", email: "ops@new-broker-thread.org", subject: "Gulf named you to clear a shipment on Sila", kind: "invite_broker" });
    expect(inv.subject).toMatch(/^Gulf named you to clear a shipment on Sila/);
    expect(inv.headers).toBeUndefined();
  });
});
