import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { resetEnv, withEnv } from "@core/env";
import { isOpen } from "@core/engine";
import { canNameLine, lineNamer, namesLine } from "@core/policy";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { withProducts } from "./products";

// A company named on a file by its id is one the screens could offer for that role: a supplier, a forwarder, a
// shipping line or agent, a bank. Customs, the agencies, Sila, a brokerage or another importer is never one, whatever a
// request sent past the screens says; and a party is asked only for what it still owes on the file.

const AT = "2026-10-01T09:00:00.000Z";
const FILE = "SF-26-0412";
const imp = { org: "gorizont", person: "p-sokolova" }, supplier = { org: "ningbo", person: "p-chen" };
let st: State;
const file = () => st.shipments.find((s) => s.id === FILE)!;

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); st = seed(AT); });

describe("naming a party", () => {
  it("a supplier or forwarder is a company of that kind, never a public body, Sila or another importer", () => {
    for (const i of file().checklist) if (i.owner === "ningbo") delete i.doc;
    for (const x of ["fts", "rsn", "sila", "tpartner", "dalprodukt", "severny", "pearl"]) expect(() => COMMANDS.correctDetails(st, imp, FILE, { exporter: x })).toThrow(/Pick the supplier/);
    for (const x of ["fts", "sila", "ningbo", "gma"]) expect(() => COMMANDS.correctDetails(st, imp, FILE, { forwarder: x })).toThrow(/Pick the forwarder/);
    // a company that doesn't exist is no one's to name; a browser, which holds only what its viewer sees, leaves it to
    // the server (a supplier invited a moment ago isn't in its copy yet)
    expect(() => COMMANDS.correctDetails(st, imp, FILE, { exporter: "org-nowhere" })).toThrow(/Pick the supplier/);
    expect(() => withEnv({ partial: true }, () => COMMANDS.correctDetails(structuredClone(st), imp, FILE, { exporter: "org-nowhere" }))).not.toThrow(/Pick the supplier/);
    COMMANDS.correctDetails(st, imp, FILE, { forwarder: "severput" });
    expect(file().forwarder).toBe("severput");
    COMMANDS.correctDetails(st, imp, FILE, { exporter: "mumbai" });
    expect(file().exporter).toBe("mumbai");
  });

  it("a shipping line is a carrier or a forwarder, never customs or Sila", () => {
    for (const x of ["fts", "sila", "rpn", "severny", "gorizont"]) expect(() => COMMANDS.askLine(st, supplier, FILE, x)).toThrow(/Name the shipping line/);
    COMMANDS.askLine(st, supplier, FILE, "pearl");
    expect(file().line).toBe("pearl");
  });

  it("a party is asked only for the documents it still owes on the file", () => {
    const owed = file().checklist.filter((i) => i.owner === "ningbo" && isOpen(i)).map((i) => i.key);
    const theirs = file().checklist.find((i) => i.owner === "gma")!.key;
    const requests = st.requests.length;
    expect(() => COMMANDS.requestItems(st, imp, FILE, "fts", [theirs])).toThrow(/only for the documents it still owes/);
    expect(() => COMMANDS.requestItems(st, imp, FILE, "sila", owed.length ? owed : [theirs])).toThrow(/only for the documents it still owes/);
    expect(() => COMMANDS.requestItems(st, imp, FILE, "ningbo", [theirs])).toThrow(/only for the documents it still owes/);
    expect(() => COMMANDS.requestItems(st, imp, FILE, "gorizont", [theirs])).toThrow(/only for the documents it still owes/);
    expect(st.requests.length).toBe(requests);
    if (owed.length) {
      COMMANDS.requestItems(st, imp, FILE, "ningbo", owed);
      expect(st.requests.some((r) => r.shipment === FILE && r.to === "ningbo" && r.state === "open")).toBe(true);
    }
  });
});

describe("who names the shipping line", () => {
  // whoever books the carriage names the line (Incoterms 2020 A4/B4, B10): under an F rule the buyer, and its broker for
  // it, which runs the file for its client (the owner, 21 December 2026; audit R2-36); the supplier the bill is asked of
  // may still name it; nobody else
  it("under FOB the importer or its broker, under CFR the supplier", () => {
    const broker = { org: "tpartner", person: "p-orlov" };
    expect(namesLine(file(), broker)).toBe(false);
    expect(namesLine(file(), supplier)).toBe(true);
    file().incoterm = "FOB Shanghai";
    expect(lineNamer(file())).toBe("gorizont");
    for (const a of [imp, broker, supplier]) expect(canNameLine(st, file(), a)).toBe(true);
    expect(namesLine(file(), { org: "severny", person: "p-romanova" })).toBe(false);
    COMMANDS.askLine(st, broker, FILE, "pearl");
    expect(file().line).toBe("pearl");
    expect(canNameLine(st, file(), imp)).toBe(false);
  });
});

describe("the delivery order", () => {
  const OPEN = { mode: "sea" as const, country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CFR Saint Petersburg", codes: ["9403301100"], payment: "open" as const, share: false, broker: "tpartner" };
  const order = (id: string) => st.shipments.find((s) => s.id === id)!.checklist.find((i) => i.type === "DO")!;
  const asked = (id: string, org: string) => st.requests.filter((r) => r.shipment === id && r.to === org && r.state === "open").flatMap((r) => r.keys);

  it("the line the supplier names for the bill is asked for the delivery order too, on the same request", () => {
    const id = COMMANDS.createShipment(st, imp, withProducts(OPEN)) as string;
    expect(order(id).owner).not.toBe("pearl");
    COMMANDS.askLine(st, supplier, id, "pearl");
    const s = st.shipments.find((x) => x.id === id)!;
    expect([s.line, s.agent, order(id).owner]).toEqual(["pearl", "pearl", "pearl"]);
    expect(asked(id, "pearl")).toContain(order(id).key);
  });

  it("the importer or its broker asks another agent for it; the line stops being asked; nobody else may", () => {
    const id = COMMANDS.createShipment(st, imp, withProducts(OPEN)) as string;
    COMMANDS.askLine(st, supplier, id, "pearl");
    expect(() => COMMANDS.askForOrder(st, supplier, id, "gma")).toThrow(/importer or its broker/);
    for (const x of ["fts", "sila", "gorizont"]) expect(() => COMMANDS.askForOrder(st, imp, id, x)).toThrow(/Name the agent at arrival/);
    COMMANDS.askForOrder(st, imp, id, "gma");
    expect([st.shipments.find((x) => x.id === id)!.agent, order(id).owner]).toEqual(["gma", "gma"]);
    expect(asked(id, "gma")).toContain(order(id).key);
    expect(asked(id, "pearl")).not.toContain(order(id).key);
  });
});

