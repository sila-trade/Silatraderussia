import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { COMMANDS, type NewShipment } from "@core/actions";
import { arrivalAhead, arrivalCome, CHECK, checkMeaning, checkOf, datePlausible, datesInOrder, hasArrived, meant, runChecks } from "@core/engine";
import { agentToName } from "@core/catalog";
import { accountsWorld } from "@core/demo-accounts";
import { scenarioState } from "../src/core/fixtures";
import { whereNow } from "@core/desk-card";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// A fact about a file is one function every reader calls, and what a kind of check means is the check's to say (the
// owner, 9 November): server/scripts/check-facts.mjs holds the copies left; these hold the facts themselves.

const imp = { org: "gorizont", person: "p-sokolova" };
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const ahead = (d: number) => new Date(Date.now() + d * 864e5).toISOString().slice(0, 10);
const open = (more: Partial<NewShipment> = {}) => COMMANDS.createShipment(st, imp, {
  mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CFR Saint Petersburg",
  codes: ["9405420039"], share: true, broker: "tpartner", payment: "open", billKind: "paper", etd: ahead(10), eta: ahead(40), ...more,
} as NewShipment) as string;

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
  it("a date typed for the goods' departure or arrival is within a year of today, and the file says so when it isn't (QA DR-15)", () => {
    expect([datePlausible(ahead(-360)), datePlausible(ahead(360)), datePlausible(undefined)]).toEqual([true, true, true]);
    expect([datePlausible("2019-01-01"), datePlausible(ahead(400)), datePlausible(ahead(-400))]).toEqual([false, false, false]);
    expect(() => open({ etd: "2019-01-01", eta: "2020-01-01" })).toThrow(/within a year of today/);
    const id = open();
    expect(() => COMMANDS.updateDates(st, imp, id, undefined, "2099-12-31")).toThrow(/within a year of today/);
    expect(() => COMMANDS.updateDates(st, imp, id, undefined, ahead(60))).not.toThrow();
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
