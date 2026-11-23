import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Pool } from "pg";
import { docOf } from "@core/engine";
import { resetEnv } from "@core/env";
import { papersMissing } from "@core/policy";
import { handChecks } from "@core/review";
import type { Ws } from "@core/types";
import { execute, type Caller } from "../src/core/execute";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { loadScenario } from "../src/core/fixtures";
import { movePapersToAccounts } from "../src/ops/papers";
import { freshDb } from "./db";
import { dbState } from "./state";
import { deltaHolds, everyone } from "./delta";

// A company's papers are its account's: an importer and a brokerage give them when they register, before they open a
// file or take an appointment, and no shipment asks for them; the checks and the declaration sheet read them from the
// account. Files opened while the papers were a shipment's documents lose them while they are still being prepared.

let pool: Pool, close: () => Promise<void>;
const seat = (ws: Ws, org: string, person: string): Caller =>
  ({ kind: "seat", userId: "00000000-0000-0000-0000-000000000000", sessionId: "test", ws, actor: { org, person } });
const system: Caller = { kind: "system", actor: { org: "sila", person: "system" } };
let k = 0;
// (every step: each company's screen brought up to date from the files it changed is its screen read again; delta.ts)
const run = async (c: Caller, name: string, args: unknown[]) => deltaHolds(pool, await everyone(pool), () => execute(pool, c, name as never, args, `pp${k++}`));
const day = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString();
const pdf = (n: string) => ({ name: `${n}.pdf`, size: 40_000, sha256: n.padEnd(64, "0").replace(/[^0-9a-f]/g, "a").slice(0, 64) });
const PAPER_TYPES = ["CR", "IL", "SIG", "CHAMBERCERT", "CBL", "EXTRACT"];

beforeAll(async () => {
  resetEnv();
  ({ pool, close } = await freshDb());
  installServerEnv();
  loadTariffFile(tariffPath());
  await loadScenario(pool, "demo");
});
afterAll(async () => { await close(); });

describe("an importer registering", () => {
  let imp: Caller, file = "";
  const open = async () => (await run(imp, "createShipment", [{ mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "FOB Ningbo", codes: ["9403301100"], share: false, payment: "open" }])).result as string;

  it("gives its papers before it opens a file", async () => {
    const reg = (await run(system, "registerCompany", [{ kind: "trading", name: "Bayan Foods Trading", cr: "CR 412233", city: "Kotlyakovo", email: "info@bayanfoods.example", licence: "IL-2026-120044",
      person: { name: "Raisa Kondratieva", role: "General manager", email: "reem@bayanfoods.example" } }])).result as { org: string; person: string };
    imp = seat("trade", reg.org, reg.person);
    let st = await dbState(pool);
    expect(papersMissing(st, reg.org)).toEqual(["CR", "IL", "SIG", "CHAMBERCERT"]);
    await expect(open()).rejects.toMatchObject({ refused: "papers_missing" });
    // registering's second step: each paper, its file and what it states
    await run(imp, "addPaper", ["CR", pdf("bayan-cr"), { number: "CR 412233", issuingBody: "Federal Tax Service" }]);
    await run(imp, "addPaper", ["IL", pdf("bayan-il"), { number: "IL-2026-120044", validUntil: day(300), issuingBody: "Ministry of Industry and Trade of the Russian Federation" }]);
    await run(imp, "addPaper", ["SIG", pdf("bayan-sig"), { number: "TPP-SA-2026-55120", validUntil: day(300) }]);
    await expect(open()).rejects.toMatchObject({ refused: "papers_missing" });
    await run(imp, "addPaper", ["CHAMBERCERT", pdf("bayan-chamber"), { number: "TPP-M-412233", validUntil: day(80) }]);
    st = await dbState(pool);
    expect(papersMissing(st, reg.org)).toEqual([]);
    // the KYB review has each paper beside the line it proves
    const v = st.verifications.find((x) => x.org === reg.org && !x.person)!;
    expect(v.evidence.find((e) => e.label.en === "Import licence")?.doc).toBeTruthy();
    // and until Sila has verified the company, it opens no file
    await expect(open()).rejects.toMatchObject({ refused: "not_verified" });
    for (const c of handChecks(await dbState(pool), v)) await run(seat("admin", "sila", "p-grigorieva"), "checkByHand", [v.id, c.key]);
    await run(seat("admin", "sila", "p-grigorieva"), "decideVerification", [v.id, true, "Papers match their issuers"]);
  });

  it("opens files that list no company papers: they are read from its account", async () => {
    file = await open();
    const st = await dbState(pool);
    const s = st.shipments.find((x) => x.id === file)!;
    expect(s.checklist.filter((i) => PAPER_TYPES.includes(i.type))).toEqual([]);
    expect(docOf(st, s, "IL")?.number).toBe("IL-2026-120044");
    // the licence holder check has the licence; it waits for the transport document only
    expect(s.checks.find((c) => c.key === "consignee")).toMatchObject({ state: "pending", detail: { en: "Waiting for the transport document" } });
  });

  it("a renewed licence is what its open files read", async () => {
    await run(imp, "renewPaper", ["IL", pdf("bayan-il-2027"), { number: "IL-2027-120044", validUntil: day(600) }]);
    const st = await dbState(pool);
    expect(docOf(st, st.shipments.find((x) => x.id === file)!, "IL")?.number).toBe("IL-2027-120044");
  });
});

describe("a brokerage registering", () => {
  it("gives its registration, customs' licence, signatory and membership before it takes an appointment", async () => {
    const reg = (await run(system, "registerCompany", [{ kind: "broker", name: "Podolsk Clearing", cr: "CR 610044", city: "Podolsk", email: "ops@podolsk-clearing.example", licence: "CB-2026-0711",
      person: { name: "Filipp Vasiliev", role: "Licensed broker", email: "petrov@podolsk-clearing.example" } }])).result as { org: string; person: string };
    const broker = seat("broker", reg.org, reg.person);
    expect(papersMissing(await dbState(pool), reg.org)).toEqual(["CR", "CBL", "SIG", "CHAMBERCERT"]);
    // an importer asks it; it answers once its papers are in
    await run(seat("trade", "gorizont", "p-sokolova"), "appointBroker", [reg.org, true]);
    await expect(run(broker, "acceptAppointment", ["gorizont"])).rejects.toMatchObject({ refused: "papers_missing" });
    for (const [t, n] of [["CR", "CR 610044"], ["CBL", "CB-2026-0711"], ["SIG", "TPP-SA-2026-61004"], ["CHAMBERCERT", "TPP-M-610044"]])
      await run(broker, "addPaper", [t, pdf(`podolsk-${t.toLowerCase()}`), { number: n, validUntil: day(300) }]);
    // then Sila verifies it, and it answers
    await expect(run(broker, "acceptAppointment", ["gorizont"])).rejects.toMatchObject({ refused: "not_verified" });
    const v = (await dbState(pool)).verifications.find((x) => x.org === reg.org && !x.person && x.state === "pending_review")!;
    for (const c of handChecks(await dbState(pool), v)) await run(seat("admin", "sila", "p-grigorieva"), "checkByHand", [v.id, c.key]);
    await run(seat("admin", "sila", "p-grigorieva"), "decideVerification", [v.id, true, "Papers match their issuers"]);
    await run(broker, "acceptAppointment", ["gorizont"]);
    expect((await dbState(pool)).mandates.find((m) => m.importer === "gorizont" && m.broker === reg.org)?.state).toBe("active");
  });
});

describe("files opened while the papers were a shipment's", () => {
  it("lose them while still being prepared; a declared file keeps what it was declared with", async () => {
    const st = await dbState(pool);
    const open = st.shipments.find((s) => s.importer === "gorizont" && s.declaration.state === "not_ready" && !s.cancelled)!;
    const filed = st.shipments.find((s) => s.declaration.state === "approved")!;
    const paper = st.papers.find((p) => p.org === "gorizont" && p.type === "IL")!;
    const old = (id: string, type: string) => ({ key: type, type, label: { en: type, ar: type }, owner: "gorizont", due: "before_declaration", state: "checked", rule: `B-${type}`, layer: "baseline", addedBy: "rules", fromPapers: true, doc: paper.doc });
    for (const s of [open, filed]) {
      await pool.query("update shipments set data = jsonb_set(data, '{checklist}', (data->'checklist') || $2::jsonb) where id = $1", [s.id, JSON.stringify([old(s.id, "IL"), old(s.id, "CR")])]);
    }
    expect(await movePapersToAccounts(pool)).toBeGreaterThan(0);
    const after = await dbState(pool);
    expect(after.shipments.find((s) => s.id === open.id)!.checklist.some((i) => PAPER_TYPES.includes(i.type))).toBe(false);
    expect(after.shipments.find((s) => s.id === filed.id)!.checklist.filter((i) => PAPER_TYPES.includes(i.type))).toHaveLength(2);
    // nothing left to move: the next start does nothing
    expect(await movePapersToAccounts(pool)).toBe(0);
  });
});
