import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Pool } from "pg";
import { resetEnv } from "@core/env";
import type { Ws } from "@core/types";
import { execute, type Caller } from "../src/core/execute";
import { projection } from "../src/core/projection";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { loadScenario } from "../src/core/fixtures";
import { freshDb } from "./db";
import { dbState } from "./state";
import { deltaHolds, everyone } from "./delta";

// A company on Sila sets its own contact e-mail; one not on Sila yet has the address it was brought in with, a typo in it
// corrected by whoever added it (only while every file it is on is theirs). A brokerage an importer invited is that
// importer's contact, out of others' sight.

let pool: Pool, close: () => Promise<void>;
const seat = (ws: Ws, org: string, person: string): Caller =>
  ({ kind: "seat", userId: "00000000-0000-0000-0000-000000000000", sessionId: "test", ws, actor: { org, person } });
let k = 0;
// (every step: each company's screen brought up to date from the files it changed is its screen read again; delta.ts)
const run = async (c: Caller, name: string, args: unknown[]) => deltaHolds(pool, await everyone(pool), () => execute(pool, c, name as never, args, `ce${k++}`));
const made = async (c: Caller, name: string, args: unknown[]) => (await run(c, name, args)).result as string;
const gorizont = seat("trade", "gorizont", "p-sokolova"), kap = seat("trade", "kap", "p-kap");

beforeAll(async () => {
  resetEnv();
  ({ pool, close } = await freshDb());
  installServerEnv();
  loadTariffFile(tariffPath());
  await loadScenario(pool, "demo");
});
afterAll(async () => { await close(); });

describe("a company's contact e-mail", () => {
  it("a brokerage one importer invited is that importer's contact: other companies don't see it", async () => {
    const broker = await made(gorizont, "inviteBroker", ["Private Clearing Co.", "ops@private-clearing.example"]);
    expect((await projection(pool, { kind: "seat", ws: "trade", org: "gorizont", person: "p-sokolova" })).orgs[broker]).toBeDefined();
    expect((await projection(pool, { kind: "seat", ws: "trade", org: "kap", person: "p-kap" })).orgs[broker]).toBeUndefined();
    expect((await projection(pool, { kind: "seat", ws: "broker", org: "tpartner", person: "p-orlov" })).orgs[broker]).toBeUndefined();
  });

  it("a supplier not on Sila yet: the importer that added it corrects a mistyped address, the order goes there with a new link; nobody else can (the owner, 6 November)", async () => {
    const other = await made(gorizont, "inviteOrg", ["Real Lamps Co.", "CN", "sales@real-lamps.exmaple", "exporter"]);
    const id = await made(gorizont, "createShipment", [{ mode: "sea", country: "CN", post: "spb", exporter: other, currency: "USD", incoterm: "FOB Tianjin", codes: ["9403301100"], share: false, payment: "open" }]);
    const was = (await dbState(pool)).requests.find((r) => r.shipment === id && r.to === other)!.token;
    await expect(run(kap, "changeEmail", [other, "someone@else.example"])).rejects.toMatchObject({ refused: "not_yours" });
    await run(gorizont, "changeEmail", [other, "sales@real-lamps.example"]);
    const st = await dbState(pool);
    expect(st.orgs[other].email).toBe("sales@real-lamps.example");
    const now = st.requests.find((r) => r.shipment === id && r.to === other)!.token;
    expect(now).not.toBe(was);
    // the order goes again at once, to the address corrected, with the new link; the one to the old address isn't sent
    const { rows } = await pool.query<{ email: string; token: string; status: string }>(
      "select m.data->>'email' as email, m.data->>'token' as token, o.status from mails m join outbox o on o.ref = m.id where m.to_org = $1 and m.data->>'kind' = 'order' order by m.at", [other]);
    expect(rows.find((r) => r.email === "sales@real-lamps.example" && r.token === now)?.status).toBe("pending");
    expect(rows.filter((r) => r.email === "sales@real-lamps.exmaple").every((r) => r.status === "expired")).toBe(true);
  });

  it("the importer that added a party not on Sila sends its link again as a new one: the old one stops, and what waited to go with it doesn't (QA SEC-19)", async () => {
    const other = await made(gorizont, "inviteOrg", ["Forwarded Lamps Co.", "CN", "sales@forwarded-lamps.example", "exporter"]);
    const id = await made(gorizont, "createShipment", [{ mode: "sea", country: "CN", post: "spb", exporter: other, currency: "USD", incoterm: "FOB Tianjin", codes: ["9403301100"], share: false, payment: "open" }]);
    const was = (await dbState(pool)).requests.find((r) => r.shipment === id && r.to === other)!.token;
    await expect(run(kap, "reissueLink", [other])).rejects.toMatchObject({ refused: "not_yours" });
    await run(gorizont, "reissueLink", [other]);
    const now = (await dbState(pool)).requests.find((r) => r.shipment === id && r.to === other)!.token;
    expect(now).not.toBe(was);
    const { rows } = await pool.query<{ token: string; status: string }>("select m.data->>'token' as token, o.status from mails m join outbox o on o.ref = m.id where m.to_org = $1", [other]);
    expect(rows.find((r) => r.token === now)?.status).toBe("pending");
    expect(rows.filter((r) => r.token === was).every((r) => r.status === "skipped")).toBe(true);
  });

  it("a company on Sila sets its own contact e-mail: any of its people, nobody else", async () => {
    await run(gorizont, "setContact", ["trade@gorizonttrade.example"]);
    expect((await dbState(pool)).orgs.gorizont.email).toBe("trade@gorizonttrade.example");
    await expect(run(gorizont, "setContact", ["not-an-address"])).rejects.toMatchObject({ refused: "bad_email" });
    const st = await dbState(pool);
    const colleague = Object.values(st.people).find((p) => p.org === "gorizont" && !p.admin && !p.left);
    if (colleague) {
      await run(seat("trade", "gorizont", colleague.id), "setContact", ["desk@gorizonttrade.example"]);
      expect((await dbState(pool)).orgs.gorizont.email).toBe("desk@gorizonttrade.example");
    }
    // someone of another company has no seat at this one to set it from
    const outsider = Object.values(st.people).find((p) => p.org !== "gorizont" && !p.left);
    if (outsider) await expect(run(seat("trade", "gorizont", outsider.id), "setContact", ["x@gorizont.example"])).rejects.toThrow();
  });
});
