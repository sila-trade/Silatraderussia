import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { withProducts } from "./products";

// R16 by hand: a supplier declines the order and the importer names another, by the e-mail of someone who works at a
// company already on Sila (a colleague added to its account). That company is the one named, and it reads the order
// first, as the first supplier did.

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" };
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const adminOf = (org: string) => Object.values(st.people).find((p) => p.org === org && p.admin && !p.left)!;

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, sandbox: true, now: () => Date.parse(AT) }); st = seed(AT); });

describe("a supplier declines, and the importer names another (R16)", () => {
  it("names the company a colleague's e-mail belongs to, not a second record of it", () => {
    expect(st.orgs.mumbai.member).toBe(true);
    COMMANDS.addMember(st, { org: "mumbai", person: adminOf("mumbai").id }, { name: "Priya Nair", email: "priya@mumbai-spice.example", admin: false } as never);
    const before = Object.keys(st.orgs).length;
    expect(COMMANDS.inviteOrg(st, imp, "Mumbai Spice", "IN", "Priya@mumbai-spice.example")).toBe("mumbai");
    expect(Object.keys(st.orgs)).toHaveLength(before);
    // an address nobody on Sila has is a new supplier, as before
    expect(COMMANDS.inviteOrg(st, imp, "Bursa Steel", "TR", "sales@bursa-steel.example")).not.toBe("mumbai");
  });

  it("the supplier named in place of one that declined is sent the order, not a request for documents", () => {
    const id = COMMANDS.createShipment(st, imp, withProducts({ mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CIF Saint Petersburg",
      codes: ["9405420039"], share: false, payment: "open", billKind: "swb" })) as string;
    COMMANDS.answerOrder(st, { org: "ningbo", person: adminOf("ningbo").id }, id, false, "No capacity before February");
    COMMANDS.correctDetails(st, imp, id, { exporter: "mumbai" });
    expect(file(id).exporter).toBe("mumbai");
    const mail = st.mails.find((m) => m.to === "mumbai" && m.shipment === id);
    expect(mail?.kind).toBe("order");
    expect(mail?.subject.en).toMatch(/sends you an order/);
  });

  it("a supplier in another country named in place of one that declined takes where the goods ship from with it", () => {
    const id = COMMANDS.createShipment(st, imp, withProducts({ mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CIF Saint Petersburg",
      codes: ["9405420039"], share: false, payment: "open", billKind: "swb" })) as string;
    COMMANDS.answerOrder(st, { org: "ningbo", person: adminOf("ningbo").id }, id, false, "No capacity");
    COMMANDS.correctDetails(st, imp, id, { exporter: "mumbai", origin: "IN" });
    expect(file(id).origin.country).toBe("IN");
    expect(file(id).origin.from).toBeUndefined();
    // made where the new supplier is not: made there, shipped from the new supplier's country
    const id2 = COMMANDS.createShipment(st, imp, withProducts({ mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CIF Saint Petersburg",
      codes: ["9405420039"], share: false, payment: "open", billKind: "swb" })) as string;
    COMMANDS.answerOrder(st, { org: "ningbo", person: adminOf("ningbo").id }, id2, false, "No capacity");
    COMMANDS.correctDetails(st, imp, id2, { exporter: "mumbai" });
    expect(file(id2).origin).toMatchObject({ country: "CN", from: "IN" });
  });

  it("Sila suspends the supplier mid-file: the importer and its broker are told, and again when it is reinstated", () => {
    const id = COMMANDS.createShipment(st, imp, withProducts({ mode: "sea", country: "IN", post: "spb", exporter: "mumbai", currency: "USD", incoterm: "CIF Saint Petersburg",
      codes: ["9405420039"], share: false, payment: "open", billKind: "swb" })) as string;
    COMMANDS.appointBroker(st, imp, "tpartner", false, id);
    COMMANDS.suspendOrg(st, { org: "sila", person: "p-grigorieva" }, "mumbai", "Its commercial registration expired.");
    const told = (org: string, re: RegExp) => st.notices.some((n) => n.org === org && re.test(n.title.en) && n.title.en.includes(id));
    expect(told("gorizont", /Mumbai Spice Exports is suspended on Sila/)).toBe(true);
    expect(st.notices.find((n) => n.org === "gorizont" && n.title.en.includes(id))?.body.en).toMatch(/^Its commercial registration expired\. It can't act on this file/);
    COMMANDS.suspendOrg(st, { org: "sila", person: "p-grigorieva" }, "mumbai", null);
    expect(told("gorizont", /active on Sila again/)).toBe(true);
  });
});
