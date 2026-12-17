import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS, type NewShipment } from "@core/actions";
import { resetEnv } from "@core/env";
import { canNameBroker, clearanceOpen, isParty } from "@core/policy";
import { linkLive } from "@core/view";
import { checklistCard } from "@core/checklist-card";
import { checklistRowWords } from "@core/checklist-words";
import { askedWords } from "@core/link-words";
import { Refused } from "@core/refuse";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { withProducts } from "./products";

// Who arranges the customs clearance: the importer appoints its broker, or leaves the
// clearance to its forwarder, the shipping line or its agent (door delivery, by sea) or the supplier under D terms. That
// party names the brokerage; the importer signs its appointment, the authorisation being the goods owner's (EAEU Common
// Customs Law Arts. 110–111); the broker accepts, as when the importer chose it. Until it is named, the importer may
// choose one itself.

const AT = "2026-10-01T09:00:00.000Z";
let st: State;
const as = (org: string, person: string) => ({ org, person });
const gorizont = as("gorizont", "p-sokolova");
const refusal = (f: () => unknown) => { try { f(); } catch (e) { if (e instanceof Refused) return e.code; throw e; } return null; };
const opening = (more: Partial<NewShipment> = {}): NewShipment => ({ mode: "sea", billKind: "paper", post: "spb", country: "CN", exporter: "ningbo", incoterm: "CIF Saint Petersburg",
  codes: ["9405420039"], currency: "USD", share: false, payment: "open", ...more } as NewShipment);
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const personOf = (org: string) => Object.values(st.people).find((p) => p.org === org && !p.left)!.id;

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); st = seed(AT); });

describe("the importer leaving the clearance to its forwarder", () => {
  it("asks the forwarder to name the broker, from its link, whatever the delivery terms", () => {
    const id = COMMANDS.createShipment(st, gorizont, withProducts(opening({ clearance: { as: "forwarder", org: "severput" } })));
    const s = file(id);
    expect(s.clearance).toMatchObject({ by: "severput", as: "forwarder" });
    expect(isParty(s, "severput")).toBe(true);
    expect(clearanceOpen(s)).toBe(true);
    const req = st.requests.find((r) => r.shipment === id && r.to === "severput" && r.state === "open");
    expect(req).toBeTruthy();
    // its link opens the file, though it owes no document
    expect(linkLive(s, req!)).toBe("live");
    expect([...st.notices.filter((n) => n.org === "severput").map((n) => n.title.en), ...st.mails.filter((m) => m.to === "severput").map((m) => m.subject.en)].some((t) => /asks you to arrange the customs clearance/.test(t))).toBe(true);
    // nobody else names it
    expect(canNameBroker(s, gorizont)).toBe(false);
    expect(refusal(() => COMMANDS.nameBroker(st, as("ningbo", personOf("ningbo")), id, "deklarant"))).toBe("not_yours");
  });

  it("the forwarder names a brokerage; the importer signs its appointment; the broker accepts and has the file", () => {
    const id = COMMANDS.createShipment(st, gorizont, withProducts(opening({ clearance: { as: "forwarder", org: "severput" } })));
    COMMANDS.nameBroker(st, as("severput", "p-smirnov"), id, "deklarant");
    const s = file(id);
    expect(s.clearance?.named).toMatchObject({ broker: "deklarant", by: "p-smirnov" });
    expect(s.awaitingBroker).toBe("deklarant");
    expect(s.broker).toBeUndefined();
    expect(st.notices.some((n) => n.org === "gorizont" && /named .* to clear the shipment/.test(n.title.en))).toBe(true);
    // naming isn't appointing: the importer signs, then the broker answers
    expect(COMMANDS.appointBroker(st, gorizont, "deklarant", true, id)).toBe("requested");
    COMMANDS.acceptAppointment(st, as("deklarant", personOf("deklarant")), "gorizont");
    expect(file(id).broker).toBe("deklarant");
    // named once: nothing more to name
    expect(refusal(() => COMMANDS.nameBroker(st, as("severput", "p-smirnov"), id, "tpartner"))).toBe("not_yours");
  });

  it("names one of the importer's brokers already appointed: signed for the shipment, then accepted", () => {
    const id = COMMANDS.createShipment(st, gorizont, withProducts(opening({ clearance: { as: "forwarder", org: "severput" } })));
    COMMANDS.nameBroker(st, as("severput", "p-smirnov"), id, "tpartner");
    expect(COMMANDS.appointBroker(st, gorizont, "tpartner", true, id)).toBe("active");
    COMMANDS.acceptShipment(st, as("tpartner", "p-orlov"), id);
    expect(file(id).broker).toBe("tpartner");
  });

  it("names a brokerage not on Sila by its e-mail: Sila invites it, and the file waits for it", () => {
    const id = COMMANDS.createShipment(st, gorizont, withProducts(opening({ clearance: { as: "forwarder", org: "severput" } })));
    COMMANDS.nameBroker(st, as("severput", "p-smirnov"), id, { email: "desk@neva-brokerage.example", name: "Neva Customs Brokerage" });
    const s = file(id), org = st.orgs[s.awaitingBroker!];
    expect(org).toMatchObject({ kind: "broker", member: false, email: "desk@neva-brokerage.example" });
    expect(st.mails.some((m) => m.to === org.id && m.kind === "invite_broker")).toBe(true);
    expect(st.mandates.some((m) => m.importer === "gorizont" && m.broker === org.id && m.state === "pending")).toBe(true);
  });

  it("leaves the importer free to choose a broker itself until one is named, which ends the forwarder's step", () => {
    const id = COMMANDS.createShipment(st, gorizont, withProducts(opening({ clearance: { as: "forwarder", org: "severput" } })));
    COMMANDS.appointBroker(st, gorizont, "tpartner", true, id);
    expect(clearanceOpen(file(id))).toBe(false);
    expect(refusal(() => COMMANDS.nameBroker(st, as("severput", "p-smirnov"), id, "deklarant"))).toBe("not_yours");
  });

  it("is a new forwarder named by its e-mail, with its own link", () => {
    const id = COMMANDS.createShipment(st, gorizont, withProducts(opening({ clearance: { as: "forwarder", org: { name: "Saint Petersburg Clearing & Delivery", email: "ops@spb-cd.example", country: "RU" } } })));
    const by = file(id).clearance!.by;
    expect(st.orgs[by]).toMatchObject({ kind: "trading", profile: "forwarder", member: false });
    expect(st.requests.some((r) => r.shipment === id && r.to === by && !!r.token)).toBe(true);
  });

  it("a forwarder named by its e-mail as the file opens is the one asked to arrange it; its page says its documents wait for the proforma (R15)", () => {
    const fwd = COMMANDS.inviteOrg(st, gorizont, "Kolpino Freight t1", "RU", "ops-t1@kolpino.example", "forwarder");
    const id = COMMANDS.createShipment(st, gorizont, withProducts(opening({ incoterm: "FOB Ningbo", forwarder: fwd, billKind: "swb", clearance: { as: "forwarder", org: fwd } })));
    const s = file(id);
    expect(s.forwarder).toBe(fwd);
    expect(s.clearance).toMatchObject({ by: fwd, as: "forwarder" });
    expect(Object.values(st.orgs).filter((o) => o.email === "ops-t1@kolpino.example")).toHaveLength(1);
    // nothing asked of it before the supplier's proforma invoice: its list says so, not "All submitted"
    const words = askedWords(st, s, st.orgs[fwd], { items: 0, held: "proforma", left: 0, fixes: 0, now: Date.parse(AT) });
    expect(words.sub?.en).toMatch(/^Nothing yet\. Your documents are asked once the supplier's proforma invoice is in/);
  });
});

describe("the shipping line and the supplier", () => {
  it("a line or its agent arranges it by sea only, and names the broker", () => {
    expect(refusal(() => COMMANDS.createShipment(st, gorizont, withProducts(opening({ mode: "air", billKind: undefined, post: "airport", incoterm: "CPT Sheremetyevo Airport", clearance: { as: "line", org: "gma" } }))))).toBe("line_by_sea");
    const id = COMMANDS.createShipment(st, gorizont, withProducts(opening({ clearance: { as: "line", org: "gma" } })));
    COMMANDS.nameBroker(st, as("gma", personOf("gma")), id, "deklarant");
    expect(file(id).awaitingBroker).toBe("deklarant");
  });

  it("until the line names the broker, the appointment waits on it, not on the importer (audit K4, 9 Nov)", () => {
    const id = COMMANDS.createShipment(st, gorizont, withProducts(opening({ clearance: { as: "line", org: "gma" } })));
    const mandate = file(id).checklist.find((i) => i.type === "MANDATE")!;
    const card = checklistCard(st, file(id), "gorizont", Date.parse(AT));
    expect(card.data.mineNow.map((i) => i.type)).not.toContain("MANDATE");
    expect(card.data.othersNow.map((i) => i.type)).toContain("MANDATE");
    expect(card.ownerOf(mandate)).toBe("gma");
    expect(checklistRowWords(st, file(id), mandate, gorizont).status?.en).toMatch(/^Waiting for .+ to name the broker\. You can still choose one yourself$/);
    expect(checklistRowWords(st, file(id), mandate, as("gma", personOf("gma"))).status?.en).toBe("Name the customs broker for this shipment");
    // once it names one, the appointment is the importer's to sign, or the broker's to accept, as ever
    COMMANDS.nameBroker(st, as("gma", personOf("gma")), id, "deklarant");
    expect(checklistCard(st, file(id), "gorizont", Date.parse(AT)).ownerOf(mandate)).not.toBe("gma");
  });

  it("the supplier arranges it under D terms only", () => {
    expect(refusal(() => COMMANDS.createShipment(st, gorizont, withProducts(opening({ clearance: { as: "supplier" } }))))).toBe("supplier_delivers");
    const id = COMMANDS.createShipment(st, gorizont, withProducts(opening({ incoterm: "DAP Saint Petersburg", clearance: { as: "supplier" } })));
    expect(file(id).clearance).toMatchObject({ by: "ningbo", as: "supplier" });
    COMMANDS.nameBroker(st, as("ningbo", personOf("ningbo")), id, "deklarant");
    expect(file(id).awaitingBroker).toBe("deklarant");
  });

  it("a file with its broker leaves the clearance to nobody, nor does a broker opening its client's file", () => {
    expect(refusal(() => COMMANDS.createShipment(st, gorizont, withProducts(opening({ broker: "tpartner", clearance: { as: "forwarder", org: "severput" } }))))).toBe("has_broker");
    expect(refusal(() => COMMANDS.createShipment(st, as("tpartner", "p-orlov"), withProducts(opening({ importer: "gorizont", exporter: undefined, broker: "tpartner", clearance: { as: "forwarder", org: "severput" } }))))).toBe("importer_arranges");
  });
});
