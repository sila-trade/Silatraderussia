import { describe, expect, it } from "vitest";
import { brokerAsked, canNameSupplier, papersWhy } from "@core/policy";
import { eblFile, eblParties } from "@core/bills";
import { seed } from "@core/seed";
import type { Mandate, Shipment, State } from "@core/types";

// The rules the screens read and the core's other tests don't reach since the act table drew the leads (the coverage
// floor, release run of 30 November): one test each, of its outcomes.
const st0 = seed("2026-11-30T09:00:00Z");
const person = (st: Pick<State, "people">, org: string) => Object.values(st.people).find((p) => p.org === org && !p.left)!.id;

describe("who may do what, as the screens ask it", () => {
  it("a carrier or forwarder on Sila asked for its papers because an eBL on a live file names it, until verified", () => {
    const st = structuredClone(st0);
    const s = st.shipments.find((x) => eblFile(st, x) && eblParties(x).some((o) => st.orgs[o]?.kind === "carrier"))!;
    const carrier = eblParties(s).find((o) => st.orgs[o]?.kind === "carrier")!;
    st.orgs[carrier] = { ...st.orgs[carrier], member: true, verified: "review" as never };
    expect(papersWhy(st, carrier)).toBe("ebl");
    st.orgs[carrier].verified = "verified" as never;
    expect(papersWhy(st, carrier)).toBeUndefined();
    // (not a member of Sila, or a trader: no papers asked for an eBL)
    st.orgs[carrier] = { ...st.orgs[carrier], member: false, verified: "review" as never };
    expect(papersWhy(st, carrier)).toBeUndefined();
    expect(papersWhy(st, s.importer)).toBeUndefined();
    // (the file cancelled, nothing live names it)
    st.orgs[carrier].member = true;
    for (const x of st.shipments) if (eblParties(x).includes(carrier)) x.cancelled = { at: "2026-11-30T09:00:00Z", by: "p", reason: "x" } as never;
    expect(papersWhy(st, carrier)).toBeUndefined();
  });

  it("the importer names its own supplier on a file opened without one, while it stands", () => {
    const s = st0.shipments[0], imp = { org: s.importer, person: person(st0, s.importer) };
    const open: Shipment = { ...s, exporter: "" };
    expect(canNameSupplier(st0, imp, open)).toBe(true);
    expect(canNameSupplier(st0, imp, s)).toBe(false);
    expect(canNameSupplier(st0, { org: s.exporter, person: person(st0, s.exporter) }, open)).toBe(false);
    expect(canNameSupplier(st0, imp, { ...open, cancelled: { at: "2026-11-30T09:00:00Z", by: "p", reason: "x" } as never })).toBe(false);
  });

  it("a file waits for its broker's answer: asked to take it on, or named in an appointment it hasn't answered", () => {
    const s: Shipment = { ...st0.shipments[0], broker: undefined, awaitingBroker: "tpartner", brokerAskedAt: undefined } as Shipment;
    const requested = { id: "M1", importer: s.importer, broker: "tpartner", state: "requested" } as unknown as Mandate;
    expect(brokerAsked({ mandates: [] }, s)).toBe(false);
    expect(brokerAsked({ mandates: [requested] }, s)).toBe(true);
    expect(brokerAsked({ mandates: [] }, { ...s, brokerAskedAt: "2026-11-30T09:00:00Z" } as Shipment)).toBe(true);
    // (answered, a broker on the file; or none awaited)
    expect(brokerAsked({ mandates: [requested] }, { ...s, broker: "tpartner" })).toBe(false);
    expect(brokerAsked({ mandates: [requested] }, { ...s, awaitingBroker: undefined } as Shipment)).toBe(false);
  });
});
