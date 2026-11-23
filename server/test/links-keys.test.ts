import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { resetEnv } from "@core/env";
import { canAmend } from "@core/policy";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { addEvent } from "@core/engine";
import { linkLive, released, viewFor } from "@core/view";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// Who a file still has: a link opens its file while its party is on it, a party taken off a file keeps nothing of it,
// a broker changes a file only while it is its broker, and a verified supplier's changed details are checked again and
// said to its buyers (Sila judges nothing).

const AT = "2026-10-01T09:00:00.000Z";
const FILE = "SF-26-0412";
const imp = { org: "gorizont", person: "p-sokolova" }, broker = { org: "tpartner", person: "p-orlov" }, supplier = { org: "ningbo", person: "p-chen" };
let st: State;
const file = () => st.shipments.find((s) => s.id === FILE)!;

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); st = seed(AT); });

describe("a party taken off a file", () => {
  it("loses its link and what was sent to it, and later versions don't follow it", () => {
    const s = file();
    const req = st.requests.find((r) => r.shipment === FILE && r.to === "ningbo")!;
    const token = req.token;
    expect(linkLive(s, req)).toBe("live");
    // something the importer sent the supplier
    const doc = s.docs.find((id) => st.docs[id]?.submittedBy === "gorizont");
    if (doc) s.releases = [...(s.releases ?? []), { id: "RL-T", at: AT, org: "gorizont", by: "p-sokolova", to: ["ningbo", "tpartner"], docs: [doc] }];
    COMMANDS.inviteOrg(st, imp, "Xiamen Lighting Co.", "CN", "sales@xiamen-lighting.example", "exporter");
    const next = Object.values(st.orgs).find((o) => o.email === "sales@xiamen-lighting.example")!.id;
    for (const i of s.checklist) if (i.owner === "ningbo") delete i.doc;
    COMMANDS.correctDetails(st, imp, FILE, { exporter: next });
    // (its link keeps its token: opened, it says the company is no longer on the shipment, not that it isn't valid; manual
    // run E2)
    expect(req.token).toBe(token);
    expect(req.state).toBe("done");
    expect(linkLive(file(), req)).toBe("closed");
    if (doc) {
      expect(released(file(), "ningbo", doc)).toBe(false);
      // the broker that had it with the supplier still has it
      expect(released(file(), "tpartner", doc)).toBe(true);
    }
  });
});

describe("a broker", () => {
  it("that opened a file changes it only while it is still the file's appointed broker", () => {
    const s = file();
    s.createdBy = "tpartner";
    expect(canAmend(st, s, broker)).toBe(true);
    for (const m of st.mandates) if (m.importer === "gorizont" && m.broker === "tpartner") m.state = "ended";
    expect(canAmend(st, s, broker)).toBe(false);
    expect(() => COMMANDS.cancelShipment(st, broker, FILE, "x")).toThrow(/Only the importer/);
    expect(() => COMMANDS.correctDetails(st, broker, FILE, { payment: "open" })).toThrow(/Only the importer/);
  });
});

describe("a brokerage invited from a file", () => {
  it("withdrawn before it registers: the file waits for no broker, and the importer chooses another", () => {
    const later = COMMANDS.createShipment(st, imp, { mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "FOB Ningbo", codes: ["9403301100"], share: false, payment: "open" } as never) as string;
    const najm = COMMANDS.inviteBroker(st, imp, "Najm Customs Brokerage", "ops@najm-brokerage.example", later)!;
    const s = () => st.shipments.find((x) => x.id === later)!;
    expect(s().awaitingBroker).toBe(najm);
    const m = st.mandates.find((x) => x.importer === "gorizont" && x.broker === najm)!;
    expect(m.state).toBe("pending");
    COMMANDS.endMandate(st, imp, m.id);
    expect(s().awaitingBroker).toBeUndefined();
    expect(s().broker).toBeUndefined();
  });
});

describe("a verified supplier's changed details", () => {
  it("are checked again, and its buyers and its own address hear what changed and from where", () => {
    const o = st.orgs.ningbo;
    o.kyb!.given = { at: AT, extract: "DOC-EXTRACT", registryNo: "91330206MA2H7K4Q1X", authority: "SAMR", signatory: "Chen Wei", iban: "CN0012345678901234", bank: "Bank of Ningbo" };
    // the supplier works from its link: whoever holds it may not be the company
    o.member = false;
    const mails = st.mails.length, notices = st.notices.length;
    COMMANDS.giveKyb(st, supplier, { registryNo: "91330206MA2H7K4Q1X", authority: "SAMR", signatory: "Chen Wei", iban: "CN9998887776665554", bank: "Bank of China" });
    expect(o.kyb!.checks.bank.state).toBe("pending");
    expect(o.kyb!.checks.registry.state).toBe("ok");
    expect(o.kyb!.since).toBeDefined();
    expect(o.kyb!.changed).toMatchObject({ what: ["bank"], from: "link" });
    // its buyers hear of it once Sila carries it to the company's files (kybCarried, run after a link's giveKyb)
    expect(o.kyb!.changed!.told).toBeUndefined();
    COMMANDS.kybCarried(st, null, "ningbo");
    expect(o.kyb!.changed!.told).toBe(true);
    expect(st.notices.slice(0, st.notices.length - notices).some((n) => n.org === "gorizont" && /changed its bank account/i.test(n.title.en))).toBe(true);
    expect(st.mails.slice(0, st.mails.length - mails).some((m) => m.to === "ningbo" && m.email === o.email && /didn't make this change/.test(m.body?.en ?? ""))).toBe(true);
    // told once
    const n = st.notices.length;
    COMMANDS.kybCarried(st, null, "ningbo");
    expect(st.notices.length).toBe(n);
  });
});

describe("what passes between the sale and its banks", () => {
  it("is read by the importer, the supplier and the banks; the broker, customs and the agencies don't see the step, and their history still checks", () => {
    const s = st.shipments.find((x) => x.id === "SF-26-0415")!;
    s.customs.shared = true;
    addEvent(s, AT, { en: "Severny: refused (QB-REF-1). Late shipment", ar: "رفض" }, { en: "Severny", ar: "قبلة" }, "banks");
    const step = s.events.at(-1)!;
    addEvent(s, AT, { en: "Delivery order requested", ar: "طُلب إذن التسليم" }, { en: "Kap", ar: "كاب" });
    const next = s.events.at(-1)!;
    const history = (org: string) => viewFor(st, org).shipments.find((x) => x.id === s.id)!.events;
    for (const org of ["kap", "siam", "severny"]) expect(history(org).find((e) => e.seq === step.seq)?.action.en).toContain("QB-REF-1");
    for (const org of ["deklarant", "fts"]) {
      expect(history(org).some((e) => e.seq === step.seq)).toBe(false);
      expect(JSON.stringify(history(org))).not.toContain("QB-REF-1");
      // the next step it sees carries the hidden step's fingerprint: the history still links through it
      expect(history(org).find((e) => e.seq === next.seq)?.prev).toBe(step.hash);
    }
  });
});

describe("a link's life", () => {
  const past = "2026-09-01T00:00:00.000Z", later = "2027-01-01T00:00:00.000Z";
  it("stops with a cancelled file, whoever it is for", () => {
    const req = st.requests.find((r) => r.shipment === FILE && r.to === "ningbo")!;
    COMMANDS.cancelShipment(st, imp, FILE, "The order was cancelled");
    expect(linkLive(file(), req)).toBe("cancelled");
    expect(linkLive(file(), { to: "severny", state: "open", until: later })).toBe("cancelled");
  });
  it("a bank's space: while it is open; past its date, only while the goods are consigned to the bank, or it holds the eBL", () => {
    const s = structuredClone(file());
    s.bank = undefined;
    expect(linkLive(s, { to: "severny", state: "open", until: later }, Date.parse(AT))).toBe("live");
    expect(linkLive(s, { to: "severny", state: "open", until: past }, Date.parse(AT))).toBe("closed");
    expect(linkLive(s, { to: "severny", state: "done", until: later }, Date.parse(AT))).toBe("closed");
    expect(linkLive({ ...s, bankHold: { bank: "severny" } }, { to: "severny", state: "open", until: past }, Date.parse(AT))).toBe("live");
    expect(linkLive({ ...s, bankHold: { bank: "severny", released: { at: AT, ref: "QB-R1", by: "p-x" } } }, { to: "severny", state: "open", until: past }, Date.parse(AT))).toBe("closed");
    expect(linkLive(s, { to: "severny", state: "open", until: past }, Date.parse(AT), true)).toBe("live");
  });
  it("once declared: only for a document still owed, the eBL held, or the seller following its credit or collection", () => {
    const s = structuredClone(file());
    s.declaration = { ...s.declaration, state: "filed" };
    for (const i of s.checklist) if (i.owner === "ningbo") i.state = "checked";
    // (its party is still on the file and owes nothing more: its link says its part is done)
    expect(linkLive({ ...s, payment: "open" }, { to: "ningbo", state: "open" })).toBe("done");
    expect(linkLive({ ...s, payment: "open" }, { to: "ningbo", state: "open" }, Date.parse(AT), true)).toBe("live");
    expect(linkLive({ ...s, payment: "lc", bank: "severny", bankSettled: undefined }, { to: "ningbo", state: "open" })).toBe("live");
    expect(linkLive({ ...s, payment: "lc", bank: "severny", bankSettled: AT }, { to: "ningbo", state: "open" })).toBe("done");
    // a company taken off the file: its link no longer works
    expect(linkLive({ ...s, payment: "open" }, { to: "siam", state: "done" })).toBe("closed");
    const owed = s.checklist.find((i) => i.owner === "ningbo")!;
    owed.state = "needs_correction";
    expect(linkLive({ ...s, payment: "open" }, { to: "ningbo", state: "open" })).toBe("live");
  });
});
