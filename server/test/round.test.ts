import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Pool } from "pg";
import { resetEnv } from "@core/env";
import { execute, type Caller } from "../src/core/execute";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { loadScenario } from "../src/core/fixtures";
import { freshDb } from "./db";
import { dbState } from "./state";

// Sila's daily round (main.ts): whoever owes a document due soon or overdue hears of it once a day, without anyone at
// Sila or on the file doing anything; and the people working in Sila get one e-mail a day with what is new for them.

let pool: Pool, close: () => Promise<void>;
const SYSTEM: Caller = { kind: "system", actor: { org: "sila", person: "system" } };
const run = (name: string, key: string) => execute(pool, SYSTEM, name as never, [], key);

beforeAll(async () => {
  resetEnv();
  ({ pool, close } = await freshDb());
  installServerEnv();
  loadTariffFile(tariffPath());
  await loadScenario(pool, "demo");
});
afterAll(async () => { await close(); });

describe("the daily round", () => {
  it("reminds whoever owes a document due within two days or overdue, once a day", async () => {
    const before = await dbState(pool);
    const due = (st: typeof before) => st.shipments.filter((s) => !s.cancelled && s.declaration.state !== "released")
      .flatMap((s) => s.checklist.filter((i) => (i.state === "to_submit" || i.state === "needs_correction") && !!i.dueAt && Date.parse(i.dueAt) - Date.now() < 2 * 86_400_000).map((i) => ({ s, i })));
    expect(due(before).length).toBeGreaterThan(0);
    await run("remindDue", "round:remindDue:day-1");
    const st = await dbState(pool);
    for (const { s, i } of due(before)) expect(st.shipments.find((x) => x.id === s.id)!.checklist.find((x) => x.key === i.key)!.remindedAt).toBeTruthy();
    // a supplier on a link: e-mailed with its link, which lists what is due; a member: told in its workspace
    const linked = due(before).find(({ i }) => ["exporter", "forwarder"].includes(st.orgs[i.owner!]?.profile ?? "") || st.orgs[i.owner!]?.kind === "carrier");
    if (linked) {
      const req = st.requests.find((r) => r.shipment === linked.s.id && r.to === linked.i.owner && r.state === "open")!;
      expect(req.keys).toContain(linked.i.key);
      expect(st.mails.length).toBeGreaterThan(before.mails.length);
    }
    expect(st.shipments.some((s) => s.events.some((e) => /^Sila reminded /.test(e.action.en)))).toBe(true);
    // the same day again (the server restarted): nothing new
    const mails = st.mails.length, notices = st.notices.length;
    await run("remindDue", "round:remindDue:day-1b");
    const again = await dbState(pool);
    expect([again.mails.length, again.notices.length]).toEqual([mails, notices]);
  });

  it("e-mails the people working in Sila once with what is new for them, and not again until there is more", async () => {
    const before = await dbState(pool);
    // one importer's admin turns the e-mail off
    const quiet = Object.values(before.people).find((p) => p.org === "gorizont" && p.admin)!;
    await execute(pool, { kind: "seat", userId: "00000000-0000-0000-0000-000000000000", sessionId: "t", ws: "trade", actor: { org: "gorizont", person: quiet.id } }, "setDigest", [false, "daily"], "quiet");
    await run("sendDigests", "round:sendDigests:day-1");
    const st = await dbState(pool);
    const fresh = st.mails.filter((m) => !before.mails.some((x) => x.id === m.id));
    expect(fresh.length).toBeGreaterThan(0);
    for (const m of fresh) {
      // (what is the person's to do today leads it where there is any: the owner, 7 November)
      expect(m.subject.en).toMatch(/^(What's new for you on Sila \(\d+\)|For you today on Sila: \d+ due(, \d+ new)?)$/);
      expect(m.lines?.length).toBeGreaterThan(0);
      expect(m.href).toMatch(/^\/(trade|broker|customs|agency|admin)\/$/);
      expect(m.token).toBeUndefined();
    }
    expect(fresh.some((m) => m.email === quiet.email)).toBe(false);
    await run("sendDigests", "round:sendDigests:day-1b");
    expect((await dbState(pool)).mails.length).toBe(st.mails.length);
  });
});
