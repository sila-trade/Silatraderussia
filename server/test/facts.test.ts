import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { COMMANDS, type NewShipment } from "@core/actions";
import { arrivalAhead, arrivalCome, CHECK, checkMeaning, checkOf, datesInOrder, hasArrived, meant, runChecks } from "@core/engine";
import { agentToName } from "@core/catalog";
import { accountsWorld } from "@core/demo-accounts";
import { scenarioState } from "../src/core/fixtures";
import { whereNow } from "@core/desk-card";
import { readyByArrival, readinessWords } from "@core/readiness";
import { participantsOf, stillToName, toNameWords } from "@core/participants";
import { viewFor } from "@core/view";
import { FORM } from "./form";
import { planFor } from "@core/plan";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { withProducts } from "./products";
import { homeDay } from "../../web/src/lib/format";

// A fact about a file is one function every reader calls, and what a kind of check means is the check's to say (the
// owner, 9 November): server/scripts/check-facts.mjs holds the copies left; these hold the facts themselves.

const imp = { org: "gorizont", person: "p-sokolova" };
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
// (days counted as the country counts them: by its own calendar day, never UTC's, or the test fails after Moscow midnight)
const ahead = (d: number) => homeDay(Date.now() + d * 864e5);
const open = (more: Partial<NewShipment> = {}) => COMMANDS.createShipment(st, imp, withProducts({
  mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CFR Saint Petersburg",
  codes: ["9405420039"], share: true, broker: "tpartner", payment: "open", billKind: "paper", etd: ahead(10), eta: ahead(40), ...more,
}) as NewShipment) as string;

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false }); st = seed(new Date().toISOString()); });

describe("what a kind of check means, said where the checks are made", () => {
  it("the credit is the parties' own; a duplicate and the figures weigh high; the claims customs sees early", () => {
    const id = open({ payment: "lc" });
    const checks = runChecks(st, file(id)).map(meant);
    // (the credit's own check comes with the credit: its meaning is the kind's)
    expect(checkMeaning(CHECK.credit).parties).toBe(true);
    expect(checkMeaning(CHECK.measures).apart).toBe(true);
    expect(checks.find((c) => c.key === CHECK.duplicate)).toMatchObject({ early: true, weighs: { level: "high" } });
    expect(checks.find((c) => c.key === CHECK.math)?.weighs?.level).toBe("high");
    expect(checks.find((c) => c.key === CHECK.origin)).toMatchObject({ early: true, warnSignals: true });
    // a reader of one check's own panel names it from CHECK
    expect(checkOf(file(id), CHECK.duplicate)?.key).toBe("duplicate");
  });
  it("a check stored before its kind's meaning was said means the same, read when it is read", () => {
    const old = { key: "duplicate", label: { en: "" }, state: "fail" as const, detail: { en: "" }, docs: [] };
    expect(meant(old)).toMatchObject({ early: true, weighs: { level: "high" } });
  });
  it("customs' signals read the meaning, not a list of names", () => {
    const src = readFileSync(join(__dirname, "../../web/src/lib/sila/signals.ts"), "utf8");
    expect(src).not.toMatch(/RISK_CHECKS/);
    expect(src).toMatch(/for \(const c of s\.checks\.map\(meant\)\)/);
    expect(src).toMatch(/if \(c\.apart \|\| c\.parties\) continue;/);
    expect(src).toMatch(/: c\.weighs \? \[c\.weighs\.level, c\.weighs\.why\]/);
  });
});

describe("when the goods are here, one reading for every reader", () => {
  it("a file with no arrival date is here once its delivery order is in: the desks read it as the journey does", () => {
    const id = open({ etd: undefined, eta: undefined });
    const order = file(id).checklist.find((i) => i.type === "DO")!;
    expect(hasArrived(file(id))).toBe(false);
    order.state = "checked";
    expect(hasArrived(file(id))).toBe(true);
    // (the desks compared the expected date on the spot, and saw nothing here without one)
    expect(whereNow(file(id), Date.now()).en).toBe("Arrived");
  });
  it("the arrival day counts as come; two dates run in order", () => {
    const today = new Date().toISOString();
    expect(arrivalCome(today)).toBe(true);
    expect(arrivalCome(ahead(2))).toBe(false);
    expect(arrivalCome(undefined)).toBe(false);
    expect(arrivalAhead(today)).toBe(true);
    expect(arrivalAhead(undefined)).toBe(true);
    expect(datesInOrder(ahead(1), ahead(5))).toBe(true);
    expect(datesInOrder(ahead(5), ahead(1))).toBe(false);
    expect(datesInOrder(undefined, ahead(1))).toBe(true);
  });
});

describe("ready by arrival: what the declaration still waits for against the days left", () => {
  it("on time far out, due within the days documents are due before arrival, late once in, ready once all are checked", () => {
    const id = open();
    const r = readyByArrival(file(id), Date.now())!;
    // (the delivery order is issued once the goods are in: never counted as missing before)
    expect(r.state).toBe("on_time");
    expect(r.missing.some((i) => i.type === "DO")).toBe(false);
    expect(r.missing.length).toBeGreaterThan(0);
    expect(readinessWords(r).value.en).toMatch(/still to come in or be checked · the goods arrive in 40 days/);
    // (by sea, documents are due two days before arrival)
    file(id).eta = ahead(2);
    expect(readyByArrival(file(id), Date.now())!.state).toBe("due");
    file(id).eta = ahead(3);
    expect(readyByArrival(file(id), Date.now())!.state).toBe("on_time");
    file(id).eta = new Date(Date.now() - 864e5).toISOString();
    expect(readyByArrival(file(id), Date.now())!.state).toBe("late");
    file(id).eta = undefined;
    expect(readyByArrival(file(id), Date.now())!.state).toBe("no_date");
    for (const i of file(id).checklist) i.state = "checked";
    expect(readyByArrival(file(id), Date.now())).toMatchObject({ state: "ready", missing: [] });
    // (declared: nothing left to be ready for)
    file(id).declaration.state = "approved";
    expect(readyByArrival(file(id), Date.now())).toBeUndefined();
  });
});

describe("the file's participants, from its configuration", () => {
  it("each part its acts call for, named or still to be named, and who names it", () => {
    const parts = (id: string) => participantsOf(st, file(id), Date.now()).map((p) => `${p.part}:${p.org ?? `by ${p.namedBy}`}`);
    // (CFR by sea: the seller books the carriage and names the line; the agent at the port comes on the bill)
    expect(parts(open())).toEqual(["supplier:ningbo", "line:by ningbo", "agent:by ningbo", "broker:tpartner"]);
    // (FCA: the buyer books the carriage; no broker named yet: the importer names it)
    expect(parts(open({ incoterm: "FCA Ningbo", broker: undefined }))).toEqual(["supplier:ningbo", "line:by gorizont", "agent:by gorizont", "broker:by gorizont"]);
    // (a credit: the issuing bank, the importer's to name)
    const lc = open({ payment: "lc" });
    expect(parts(lc)).toContain("bank:by gorizont");
    const bank = participantsOf(st, file(lc), Date.now()).find((p) => p.part === "bank")!;
    expect(toNameWords(st, file(lc), bank, "gorizont")).toMatchObject({ label: { en: "Issuing bank" }, line: { en: "Not named yet · you name it" } });
    // (the line a bill in names, its company not on the file: by the name the bill prints; audit Obs-17h)
    const cfr = open(), bl = file(cfr).checklist.find((i) => i.type === "BL")!;
    FORM.submitDocument(st, { org: bl.owner, person: Object.values(st.people).find((x) => x.org === bl.owner)!.id }, cfr, bl.key, { name: "bl.pdf", size: 1000, sha256: "3".padStart(64, "0") }, "link", undefined, { number: "BL-1", issuingBody: "COSCO SHIPPING Lines" } as never);
    const line = participantsOf(st, file(cfr), Date.now()).find((p) => p.part === "line")!;
    expect(toNameWords(st, file(cfr), line, "gorizont").line.en).toBe("COSCO SHIPPING Lines · as the bill of lading names it");
    // (never to a party the sale's banks are hidden from: the broker read "Issuing bank: not named yet" on a credit already
    // issued; matrix run, fridges, 17 December)
    COMMANDS.appointBroker(st, imp, "tpartner", true, lc);
    COMMANDS.acceptShipment(st, { org: "tpartner", person: "p-orlov" }, lc);
    COMMANDS.answerOrder(st, { org: "ningbo", person: "p-chen" }, lc, true);
    FORM.submitDocument(st, { org: "ningbo", person: "p-chen" }, lc, file(lc).checklist.find((i) => i.type === "PROFORMA")!.key, { name: "pi.pdf", size: 1000, sha256: "2".padStart(64, "0") }, "link", undefined, { number: "PI-1", currency: "USD", total: 10000 } as never);
    COMMANDS.shareWithBank(st, imp, lc, "severny", [], [file(lc).checklist.find((i) => i.type === "LC")!.key]);
    FORM.submitDocument(st, { org: "severny", person: "p-romanova" }, lc, file(lc).checklist.find((i) => i.type === "LC")!.key, { name: "lc.pdf", size: 1000, sha256: "1".padStart(64, "0") }, "link", undefined,
      { number: "ILC-7", currency: "USD", total: 10000, validUntil: "2027-04-30", latestShipment: "2026-12-31", availableWith: "Any bank", calls: [] } as never);
    const seen = (org: string) => stillToName(viewFor(st, org), viewFor(st, org).shipments.find((x) => x.id === lc)!, org).map((r) => r.label.en);
    expect(seen("tpartner")).not.toContain("Issuing bank");
  });
});

describe("the agent at arrival, still to be named until the bill names it", () => {
  it("by sea while none is named or the line stands in for it; by air never", () => {
    expect(agentToName({ mode: "sea" })).toBe(true);
    expect(agentToName({ mode: "sea", line: "pearl", agent: "pearl" })).toBe(true);
    expect(agentToName({ mode: "sea", line: "pearl", agent: "gma" })).toBe(false);
    expect(agentToName({ mode: "air" })).toBe(false);
  });
});

describe("the platform's accounts, each with parties of its own", () => {
  it("each account sits at its own companies, no shipments; customs and Sila are one body each with its own people", () => {
    const { state, seats } = accountsWorld(scenarioState("demo"), ["user", "broker"]);
    expect(state.shipments).toHaveLength(0);
    expect(seats.user).toHaveLength(seats.broker.length);
    const orgOf = (p: string) => state.orgs[state.people[p].org];
    const user = new Set(seats.user.map((p) => orgOf(p).id)), broker = new Set(seats.broker.map((p) => orgOf(p).id));
    const shared = [...user].filter((o) => broker.has(o));
    expect(shared.every((o) => ["customs", "operator"].includes(state.orgs[o].kind))).toBe(true);
    expect(seats.broker.every((p) => state.people[p] && !seats.user.includes(p))).toBe(true);
    // a copy's appointment is between its own importer and broker
    const m = state.mandates.find((x) => x.importer === "broker-gorizont");
    expect(m?.broker).toBe("broker-tpartner");
  });
});

describe("what the importer sends on, as a party it holds the documents from reads it", () => {
  it("never names what that party sees in their place", () => {
    // (the broker read "waiting for the importer to send the broker appointment to the customs post" while the importer
    // held the invoice and packing list: matrix run, fridges, 17 December)
    const seller = { org: "ningbo", person: "p-chen" };
    const id = open({ incoterm: "CIF Saint Petersburg", payment: "lc", billKind: "ebl", codes: ["6907211000"] });
    COMMANDS.appointBroker(st, imp, "tpartner", true, id);
    COMMANDS.acceptShipment(st, { org: "tpartner", person: "p-orlov" }, id);
    COMMANDS.answerOrder(st, seller, id, true);
    let n = 0;
    const key = (t: string) => file(id).checklist.find((i) => i.type === t)!.key, pdf = (t: string) => ({ name: `${t}.pdf`, size: 1000, sha256: String(++n).padStart(64, "0") });
    const send = (by: typeof imp, t: string) => FORM.submitDocument(st, by, id, key(t), pdf(t), "link", { dates: { etd: ahead(10), eta: ahead(40) } } as never, { number: `${t}-1`, currency: "USD", total: 10000 } as never);
    send(seller, "PROFORMA");
    COMMANDS.shareWithBank(st, imp, id, "severny", [], [key("LC")]);
    FORM.submitDocument(st, { org: "severny", person: "p-romanova" }, id, key("LC"), pdf("LC"), "link", undefined,
      { number: "ILC-7", currency: "USD", total: 10000, validUntil: "2027-04-30", latestShipment: "2026-12-31", availableWith: "Any bank", calls: [] } as never);
    for (const t of ["INV", "PL", "INSCERT"]) send(seller, t);
    send(imp, "CONTRACT");
    const v = viewFor(st, "tpartner");
    const p = planFor(v.shipments.find((x) => x.id === id)!, { ws: "broker", org: v.orgs.tpartner, person: v.people["p-orlov"], actor: { org: "tpartner", person: "p-orlov" }, admin: true, licensed: true, st: v } as never,
      Date.now(), { L: (b: { en: string }) => b.en, lang: "en", tx: (en: string) => en } as never);
    // (the broker has them as they come in: never waiting on the importer to send them on; the owner, 21 December 2026, R2-43)
    expect(p.title).not.toMatch(/^Waiting for Gorizont Trade to send/);
    expect(p.title).not.toMatch(/appointment/i);
  });
});
