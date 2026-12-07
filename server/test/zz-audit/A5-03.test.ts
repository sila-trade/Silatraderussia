import type { Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { resetEnv } from "@core/env";
import { execute, type Caller } from "../../src/core/execute";
import { installServerEnv, loadTariffFile, tariffPath } from "../../src/core/env";
import { loadScenario } from "../../src/core/fixtures";
import { freshDb } from "../db";
import { deltaHolds, everyone } from "../delta";

// A5-03: the "same e-mail" limit (mail/burst.ts queueWorkflowMails) keys on the address and the subject's English only,
// so a later e-mail with the same subject and different news is held for good as a duplicate: Stack A outbox 103 (the
// supplier was never e-mailed "arrived 7 Dec, not 23 Dec"), 199/200 (the bank released the documents), 685, 844, 858.
// The notice is marked mailed (actions.ts notify), so the day's digest skips it, and the monitor doesn't count it
// (ops/status.ts: "never a duplicate held").

let pool: Pool, close: () => Promise<void>;
beforeAll(async () => { resetEnv(); ({ pool, close } = await freshDb()); installServerEnv(); loadTariffFile(tariffPath()); await loadScenario(pool, "demo"); });
afterAll(async () => { await close(); });

const link = (shipment: string, org: string, person: string): Caller => ({ kind: "link", requestId: `REQ-${org}`, shipment, actor: { org, person } });
let k = 0;
const run = async (c: Caller, name: string, args: unknown[]) => deltaHolds(pool, await everyone(pool), () => execute(pool, c, name as never, args, `a5-03-${k++}`));
const fate = async (ids: string[]) => (await pool.query<{ status: string; held: string | null; body: string }>(
  "select o.status, o.payload->>'held' as held, m.data->'body'->>'en' as body from outbox o join mails m on m.id = o.ref where o.kind = 'mail' and o.ref = any($1) order by o.id", [ids])).rows;

describe("A5-03: only a repeat of the same news is held as a duplicate", () => {
  it("a second date change with other dates is e-mailed, not held as 'same'", async () => {
    const chen = link("SF-26-0412", "ningbo", "p-chen");
    const day = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString();
    const first = await run(chen, "updateDates", ["SF-26-0412", day(3), day(24)]);
    const moved = await run(chen, "updateDates", ["SF-26-0412", day(3), day(10)]);
    const a = await fate(first.mails), b = await fate(moved.mails);
    expect(a.length).toBeGreaterThan(0);
    // the news differs: arrival in 10 days, not 24
    expect(b.map((r) => r.body)).not.toEqual(a.map((r) => r.body));
    expect(b.filter((r) => r.held === "same")).toEqual([]);
  });
});
