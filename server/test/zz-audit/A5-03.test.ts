import type { Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { resetEnv } from "@core/env";
import { tx } from "../../src/db/q";
import { queueWorkflowMails } from "../../src/mail/burst";
import { installServerEnv, loadTariffFile, tariffPath } from "../../src/core/env";
import { loadScenario } from "../../src/core/fixtures";
import { freshDb } from "../db";

// A5-03: the "same e-mail" limit (mail/burst.ts queueWorkflowMails) keys on the address and the subject's English only,
// so a later e-mail with the same subject and different news is held for good as a duplicate: Stack A outbox 103 (the
// supplier was never e-mailed "arrived 7 Dec, not 23 Dec"), 199/200 (the bank released the documents), 685, 844, 858.
// The notice is marked mailed (actions.ts notify), so the day's digest skips it, and the monitor doesn't count it
// (ops/status.ts: "never a duplicate held").

let pool: Pool, close: () => Promise<void>;
beforeAll(async () => { resetEnv(); ({ pool, close } = await freshDb()); installServerEnv(); loadTariffFile(tariffPath()); await loadScenario(pool, "demo"); });
afterAll(async () => { await close(); });

const fate = async (ids: string[]) => (await pool.query<{ status: string; held: string | null; body: string }>(
  "select o.status, o.payload->>'held' as held, m.data->'body'->>'en' as body from outbox o join mails m on m.id = o.ref where o.kind = 'mail' and o.ref = any($1) order by o.id", [ids])).rows;

describe("A5-03: only a repeat of the same news is held as a duplicate", () => {
  it("a second e-mail with the same subject and other news is e-mailed, not held as 'same'", async () => {
    // (the dates' news goes on the desks now, the owner, 21 December, answer 23: the rule is the e-mail's own)
    const ids = await tx(pool, async (q) => {
      for (const [id, body] of [["ML-A503-1", "Arrives 23 Dec"], ["ML-A503-2", "Arrives 7 Dec"]]) await q.query("insert into mails (id, data, version, to_org, at) values ($1, $2, 1, 'ningbo', now())",
        [id, { id, at: new Date().toISOString(), to: "ningbo", email: "ops@a503.example", subject: { en: "The dates moved · SF-26-0412" }, body: { en: body }, kind: "update" }]);
      return ["ML-A503-1", "ML-A503-2"];
    });
    for (const id of ids) await tx(pool, (q) => queueWorkflowMails(q, [id], "org:a503"));
    const a = await fate(ids);
    // the news differs: arrival on 7 December, not 23
    expect(a.map((r) => r.body)).toEqual(["Arrives 23 Dec", "Arrives 7 Dec"]);
    expect(a.filter((r) => r.held === "same")).toEqual([]);
  });
});
