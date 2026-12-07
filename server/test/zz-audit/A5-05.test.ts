import type { Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { resetEnv } from "@core/env";
import { installServerEnv, loadTariffFile, tariffPath } from "../../src/core/env";
import { loadScenario } from "../../src/core/fixtures";
import { tx } from "../../src/db/q";
import { queueWorkflowMails, RECIPIENT_HOURLY } from "../../src/mail/burst";
import { freshDb } from "../db";

// A5-05: past RECIPIENT_HOURLY (30) workflow e-mails in an hour, every further e-mail to the address is held for good
// (mail/burst.ts queueWorkflowMails), the ones that ask to act at once (AT_ONCE: customs' question, approve the
// declaration, an agency's inspection appointment) as much as news; the notice is already marked mailed (actions.ts
// notify), so the day's digest skips it, and neither the recipient nor the sender is told. Stack A: 93 held
// 'recipient', among them question ×4, approve ×2, appointment_asked ×18, verification ×2 to the broker's two people.

let pool: Pool, close: () => Promise<void>;
beforeAll(async () => { resetEnv(); ({ pool, close } = await freshDb()); installServerEnv(); loadTariffFile(tariffPath()); await loadScenario(pool, "demo"); });
afterAll(async () => { await close(); });

const fate = async (ids: string[]) => (await pool.query<{ ref: string; status: string; held: string | null }>("select ref, status, payload->>'held' as held from outbox where kind = 'mail' and ref = any($1) order by id", [ids])).rows;
const insert = (ids: { id: string; kind: string; subject: string }[], email: string) => tx(pool, async (q) => {
  for (const m of ids) await q.query("insert into mails (id, data, version, to_org, at) values ($1, $2, 1, 'tpartner', now())",
    [m.id, { id: m.id, at: new Date().toISOString(), to: "tpartner", email, subject: { en: m.subject }, body: { en: "" }, kind: m.kind, shipment: "SF-26-0412" }]);
  return ids.map((m) => m.id);
});

describe("A5-05: an e-mail that asks to act is not lost to a busy hour", () => {
  it("customs' question to a broker who already had 30 e-mails this hour still goes (or comes later)", async () => {
    const news = await insert(Array.from({ length: RECIPIENT_HOURLY }, (_, i) => ({ id: `ML-A505-N${i}`, kind: "update", subject: `New dates · SF-26-${1000 + i}` })), "broker@a505.example");
    await tx(pool, (q) => queueWorkflowMails(q, news, "org:importer-a"));
    const [ask] = await insert([{ id: "ML-A505-Q", kind: "question", subject: "Customs asks a question · SF-26-0412" }], "broker@a505.example");
    await tx(pool, (q) => queueWorkflowMails(q, [ask], "org:customs"));
    const [q] = await fate([ask]);
    expect(q.status).not.toBe("held");
  });
});
