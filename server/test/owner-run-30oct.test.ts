import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { hasJoined } from "@core/roles";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { withProducts } from "./products";

// The owner on hosted, 30 October: the importer couldn't write to its broker about a file still waiting for the broker
// to take it. (Appointments named before they recorded their file were given it once, at the server's start, and are
// all given it now: that step and its command are gone, the gap audit of 7 November.)

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" }, seller = { org: "ningbo", person: "p-chen" };
let st: State;
const actor = (org: string) => ({ org, person: Object.values(st.people).find((p) => p.org === org && !p.left)!.id });
const open = (more: Record<string, unknown> = {}) => COMMANDS.createShipment(st, imp, withProducts({ mode: "air", country: "CN", post: "airport", exporter: "ningbo", currency: "USD",
  incoterm: "CPT Sheremetyevo Airport", codes: ["8517620003"], share: true, payment: "open", ...more })) as string;

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ now: () => Date.parse(AT) }); st = seed(AT); });

describe("a file waiting for its broker to take it", () => {
  it("the importer and that broker write to each other about it; no one else writes to the broker about it", () => {
    const id = open({ broker: "tpartner" });
    const s = st.shipments.find((x) => x.id === id)!;
    expect(s.awaitingBroker).toBe("tpartner");
    expect(s.broker).toBeUndefined();
    const hi = { en: "Can you take this one?" };
    COMMANDS.sendMessage(st, imp, "tpartner", hi, id);
    COMMANDS.sendMessage(st, actor("tpartner"), "gorizont", { en: "Yes, today" }, id);
    expect(st.messages.filter((m) => m.shipment === id).map((m) => [m.from, m.to])).toEqual([["gorizont", "tpartner"], ["tpartner", "gorizont"]]);
    expect(() => COMMANDS.sendMessage(st, seller, "tpartner", hi, id)).toThrow(expect.objectContaining({ code: "not_related" }));
  });
});

describe("a message to a person", () => {
  const orlov = { org: "tpartner", person: "p-orlov" }, volkov = { org: "gorizont", person: "p-volkov" };
  const hi = { en: "Alexey, a word about the next shipment" };

  it("is written to them, and e-mailed to them alone", () => {
    COMMANDS.sendMessage(st, imp, "tpartner", hi, undefined, undefined, "p-orlov");
    const m = st.messages[st.messages.length - 1];
    expect(m).toMatchObject({ from: "gorizont", by: "p-sokolova", to: "tpartner", toPerson: "p-orlov" });
    expect(st.mails.filter((x) => x.kind === "message" && x.body?.en === hi.en).map((x) => x.person)).toEqual(["p-orlov"]);
  });

  it("only to someone who works at that company", () => {
    expect(() => COMMANDS.sendMessage(st, imp, "tpartner", hi, undefined, undefined, "p-volkov")).toThrow(expect.objectContaining({ code: "no_person" }));
    // (nor to a colleague of theirs only invited, who hasn't joined yet: not offered, and refused; RA-166)
    st.people["p-orlov"].invited = "2026-10-01T08:00:00.000Z";
    expect(hasJoined(st.people["p-orlov"])).toBe(false);
    expect(() => COMMANDS.sendMessage(st, imp, "tpartner", hi, undefined, undefined, "p-orlov")).toThrow(expect.objectContaining({ code: "not_joined" }));
  });

  it("is marked read by the person it was written to, not a colleague", () => {
    COMMANDS.sendMessage(st, orlov, "gorizont", { en: "Elena, the invoice is fine" }, undefined, undefined, "p-sokolova");
    const m = st.messages[st.messages.length - 1];
    COMMANDS.readMessages(st, volkov, "tpartner");
    expect(m.read).toBe(false);
    COMMANDS.readMessages(st, imp, "tpartner", undefined, "p-orlov");
    expect(m.read).toBe(true);
  });

  it("to a company working from a link reaches its contact; its answer is e-mailed to whoever wrote, and both stay the companies'", () => {
    const org = COMMANDS.inviteOrg(st, imp, "Shenzhen Brightway Lighting", "CN", "tester@example.com") as string;
    const contact = Object.values(st.people).find((p) => p.org === org)!.id;
    const id = open({ exporter: org });
    COMMANDS.sendMessage(st, imp, org, { en: "Your bill of lading, please" }, id);
    // (routed, not written to a person: the writer's colleagues read it too; manual run M8 F112, D536)
    expect(st.messages[st.messages.length - 1].toPerson).toBeUndefined();
    expect(st.mails.some((m) => m.to === org && m.shipment === id)).toBe(true);
    void contact;
    COMMANDS.sendMessage(st, { org, person: contact }, "gorizont", { en: "Tomorrow" }, id);
    expect(st.messages[st.messages.length - 1].toPerson).toBeUndefined();
    expect(st.mails.find((m) => m.to === "gorizont" && m.kind === "message")).toMatchObject({ person: "p-sokolova" });
  });
});
