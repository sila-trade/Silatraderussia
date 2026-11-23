import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Pool } from "pg";
import { COMMANDS } from "@core/actions";
import { handChecks } from "@core/review";
import { resetEnv } from "@core/env";
import { seed } from "@core/seed";
import type { State, Ws } from "@core/types";
import { papersFor } from "@core/catalog";
import { execute, type Caller } from "../src/core/execute";
import { projection } from "../src/core/projection";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { loadScenario } from "../src/core/fixtures";
import { freshDb } from "./db";
import { dbState } from "./state";
import { deltaHolds, everyone } from "./delta";

// An importer signs a customs broker's appointment, from a shipment or on its own. The brokerage answers it: accepted,
// the shipments it was signed for are the broker's; declined, the importer chooses another broker. The importer hears
// either way, and nobody else answers for the brokerage.

let pool: Pool, close: () => Promise<void>;
const seat = (ws: Ws, org: string, person: string): Caller =>
  ({ kind: "seat", userId: "00000000-0000-0000-0000-000000000000", sessionId: "test", ws, actor: { org, person } });
let k = 0;
// (every step: each company's screen brought up to date from the files it changed is its screen read again; delta.ts)
const run = async (c: Caller, name: string, args: unknown[]) => deltaHolds(pool, await everyone(pool), () => execute(pool, c, name as never, args, `ap${k++}`));
const made = async (c: Caller, name: string, args: unknown[]) => (await run(c, name, args)).result as string;
const gorizont = seat("trade", "gorizont", "p-sokolova"), deklarant = seat("broker", "deklarant", "p-belov");
const NEW_FILE = { mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "FOB Ningbo", codes: ["9403301100"], share: false, payment: "open" };

beforeAll(async () => {
  resetEnv();
  ({ pool, close } = await freshDb());
  installServerEnv();
  loadTariffFile(tariffPath());
  await loadScenario(pool, "demo");
});
afterAll(async () => { await close(); });

describe("a broker's appointment, answered by the broker", () => {
  let file = "";
  it("signed from a shipment, it waits for the brokerage: the shipment isn't theirs yet, and they see what it is", async () => {
    file = await made(gorizont, "createShipment", [NEW_FILE]);
    await run(gorizont, "appointBroker", ["deklarant", true, file]);
    const st = await dbState(pool);
    expect(st.mandates.find((m) => m.importer === "gorizont" && m.broker === "deklarant")).toMatchObject({ state: "requested" });
    const s = st.shipments.find((x) => x.id === file)!;
    expect(s.broker).toBeUndefined();
    expect(s.awaitingBroker).toBe("deklarant");
    expect(st.notices.find((n) => n.org === "deklarant" && /Gulf.*asks you to be its customs broker/.test(n.title.en))).toMatchObject({ href: "/broker/requests/" });
    const seen = await projection(pool, { kind: "seat", ws: "broker", org: "deklarant", person: "p-belov" });
    expect(seen.shipments.some((x) => x.id === file)).toBe(false);
    expect(seen.asked).toEqual([expect.objectContaining({ id: file, importer: "gorizont", exporter: "ningbo" })]);
    expect(seen.orgs.ningbo).toBeDefined();
  });

  it("is signed, never uploaded: the importer can't send a paper in its place", async () => {
    const st = await dbState(pool);
    const it = st.shipments.find((x) => x.id === file)!.checklist.find((i) => i.type === "MANDATE")!;
    await expect(run(gorizont, "submitDocument", [file, it.key, { name: "letter.pdf", size: 1000, sha256: "a".repeat(64) }, "member", undefined, { number: "AUTH-1" }])).rejects.toMatchObject({ refused: "signed_in_sila" });
  });

  it("only the brokerage answers it", async () => {
    await expect(run(seat("broker", "tpartner", "p-orlov"), "acceptAppointment", ["gorizont"])).rejects.toMatchObject({ refused: "not_asked" });
    await expect(run(gorizont, "acceptAppointment", ["gorizont"])).rejects.toThrow();
  });

  it("accepted: the appointment is in force, the shipment is the broker's, and the importer hears it", async () => {
    await run(deklarant, "acceptAppointment", ["gorizont"]);
    const st = await dbState(pool);
    expect(st.mandates.find((m) => m.importer === "gorizont" && m.broker === "deklarant")).toMatchObject({ state: "active" });
    const s = st.shipments.find((x) => x.id === file)!;
    expect(s.broker).toBe("deklarant");
    expect(s.awaitingBroker).toBeUndefined();
    expect(s.checklist.find((i) => i.type === "MANDATE")).toMatchObject({ state: "checked" });
    // signed from the file with consent to send files to customs: it goes to the arrival post as the broker accepts
    expect(s.customs).toMatchObject({ shared: true });
    expect(s.customs.shareOnAccept).toBeUndefined();
    expect(st.notices.find((n) => n.org === "gorizont" && /accepted your appointment/.test(n.title.en))).toMatchObject({ href: `/trade/shipment/?id=${file}` });
    const seen = await projection(pool, { kind: "seat", ws: "broker", org: "deklarant", person: "p-belov" });
    expect(seen.shipments.some((x) => x.id === file)).toBe(true);
    // answered once
    await expect(run(deklarant, "acceptAppointment", ["gorizont"])).rejects.toMatchObject({ refused: "not_asked" });
  });

  it("declined: it ends, the shipment has no broker again, and the importer hears why", async () => {
    const st0 = await dbState(pool);
    const sa = Object.values(st0.people).find((p) => p.org === "yugstroy" && !p.left)!;
    const yugstroy = seat("trade", "yugstroy", sa.id);
    // Yugstroy's appointment of Morskoy ended; signed again from a new shipment, it is asked anew
    await run(yugstroy, "endMandate", [st0.mandates.find((m) => m.importer === "yugstroy" && m.broker === "deklarant")!.id]);
    const f2 = await made(yugstroy, "createShipment", [NEW_FILE]);
    await run(yugstroy, "appointBroker", ["deklarant", false, f2]);
    expect((await dbState(pool)).mandates.find((m) => m.importer === "yugstroy" && m.broker === "deklarant")).toMatchObject({ state: "requested" });
    await run(deklarant, "declineAppointment", ["yugstroy", "We don't clear furniture this season"]);
    const st = await dbState(pool);
    const m = st.mandates.find((x) => x.importer === "yugstroy" && x.broker === "deklarant")!;
    expect(m.state).toBe("ended");
    expect(m.declined).toBeTruthy();
    const s = st.shipments.find((x) => x.id === f2)!;
    expect(s.broker).toBeUndefined();
    expect(s.awaitingBroker).toBeUndefined();
    const notice = st.notices.find((n) => n.org === "yugstroy" && /declined your appointment/.test(n.title.en))!;
    expect(notice.body.en).toMatch(new RegExp(`Choose another broker for shipment ${f2}`));
    expect(notice.body.en).toMatch(/We don't clear furniture this season/);
  });

  it("the consent to send the file to customs on acceptance is withdrawn before the broker accepts: it stays with the importer", async () => {
    const st0 = await dbState(pool);
    const sa = Object.values(st0.people).find((p) => p.org === "yugstroy" && !p.left)!;
    const yugstroy = seat("trade", "yugstroy", sa.id);
    const f3 = await made(yugstroy, "createShipment", [NEW_FILE]);
    await run(yugstroy, "appointBroker", ["deklarant", true, f3]);
    expect((await dbState(pool)).shipments.find((x) => x.id === f3)!.customs.shareOnAccept).toBe(true);
    await run(yugstroy, "setShared", [f3, false]);
    const s1 = (await dbState(pool)).shipments.find((x) => x.id === f3)!;
    expect(s1.customs.shareOnAccept).toBeUndefined();
    expect(s1.customs.declined).toBe(true);
    expect(s1.events.some((e) => /Not to go to customs when the broker accepts/.test(e.action.en))).toBe(true);
    await run(deklarant, "acceptAppointment", ["yugstroy"]);
    const s2 = (await dbState(pool)).shipments.find((x) => x.id === f3)!;
    expect(s2.broker).toBe("deklarant");
    expect(s2.customs.shared).toBeFalsy();
  });
});

/** Sila's reviewer verifies a company that registered: until then it acts on no shipment. */
const verify = (st: State, org: string) => {
  const v = st.verifications.find((x) => x.org === org && !x.person && x.state === "pending_review")!;
  for (const c of handChecks(st, v)) COMMANDS.checkByHand(st, { org: "sila", person: "p-grigorieva" }, v.id, c.key);
    COMMANDS.decideVerification(st, { org: "sila", person: "p-grigorieva" }, v.id, true, "Papers match their issuers");
};

/** The papers a company gives registering's second step (catalog: papersFor), each with its file and number. */
const givePapers = (st: State, a: { org: string; person: string }) => {
  const o = st.orgs[a.org];
  for (const t of papersFor(o))
    COMMANDS.addPaper(st, a, t, { name: `${t}.pdf`, size: 40_000, sha256: t.toLowerCase().padEnd(64, "0").replace(/[^0-9a-f]/g, "a") }, { number: `${t}-${a.org.slice(-4)}`, validUntil: "2027-09-30T00:00:00.000Z" });
};

describe("a brokerage that invited its client", () => {
  it("asked already: the client's signature puts the appointment in force", () => {
    resetEnv();
    const st = seed("2026-10-01T09:00:00.000Z");
    const client = COMMANDS.inviteClient(st, { org: "deklarant", person: "p-belov" }, "Volga Trading", "ops@severput-trading.example")!;
    const reg = COMMANDS.registerCompany(st, null, { kind: "trading", name: "Volga Trading", cr: "CR-55120", city: "Russia", email: "ops@severput-trading.example", licence: "IL-2026-55120",
      person: { name: "Natalia Volkova", role: "Director", email: "ivanova@severput-trading.example" } }, client);
    // registering is finished with the company's papers; before them it signs nothing
    expect(() => COMMANDS.appointBroker(st, { org: client, person: reg.person }, "deklarant", true)).toThrow(expect.objectContaining({ code: "papers_missing" }));
    givePapers(st, { org: client, person: reg.person });
    // then Sila verifies it: until then it signs nothing either
    expect(() => COMMANDS.appointBroker(st, { org: client, person: reg.person }, "deklarant", true)).toThrow(expect.objectContaining({ code: "not_verified" }));
    verify(st, client);
    expect(COMMANDS.appointBroker(st, { org: client, person: reg.person }, "deklarant", true)).toBe("active");
    expect(st.mandates.find((m) => m.importer === client && m.broker === "deklarant")).toMatchObject({ state: "active" });
  });
});
