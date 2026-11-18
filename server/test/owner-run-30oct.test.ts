import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// The owner on hosted, 30 October: the importer couldn't write to its broker about a file still waiting for the broker
// to take it. (Appointments named before they recorded their file were given it once, at the server's start, and are
// all given it now: that step and its command are gone, the gap audit of 7 November.)

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gulf", person: "p-fatima" }, seller = { org: "ningbo", person: "p-chen" };
let st: State;
const actor = (org: string) => ({ org, person: Object.values(st.people).find((p) => p.org === org && !p.left)!.id });
const open = (more: Record<string, unknown> = {}) => COMMANDS.createShipment(st, imp, { mode: "air", country: "CN", post: "airport", exporter: "ningbo", currency: "USD",
  incoterm: "CPT Kuwait International Airport", codes: ["851762200004"], share: true, payment: "open", ...more }) as string;

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ now: () => Date.parse(AT) }); st = seed(AT); });

describe("a file waiting for its broker to take it", () => {
  it("the importer and that broker write to each other about it; no one else writes to the broker about it", () => {
    const id = open({ broker: "mirqab" });
    const s = st.shipments.find((x) => x.id === id)!;
    expect(s.awaitingBroker).toBe("mirqab");
    expect(s.broker).toBeUndefined();
    const hi = { en: "Can you take this one?", ar: "هل تستلمون هذه؟" };
    COMMANDS.sendMessage(st, imp, "mirqab", hi, id);
    COMMANDS.sendMessage(st, actor("mirqab"), "gulf", { en: "Yes, today", ar: "نعم، اليوم" }, id);
    expect(st.messages.filter((m) => m.shipment === id).map((m) => [m.from, m.to])).toEqual([["gulf", "mirqab"], ["mirqab", "gulf"]]);
    expect(() => COMMANDS.sendMessage(st, seller, "mirqab", hi, id)).toThrow(expect.objectContaining({ code: "not_related" }));
  });
});

describe("a message to a person", () => {
  const khalid = { org: "mirqab", person: "p-khalid" }, yousef = { org: "gulf", person: "p-yousef" };
  const hi = { en: "Khalid, a word about the next shipment", ar: "خالد، كلمة عن الشحنة القادمة" };

  it("is written to them, and e-mailed to them alone", () => {
    COMMANDS.sendMessage(st, imp, "mirqab", hi, undefined, undefined, "p-khalid");
    const m = st.messages[st.messages.length - 1];
    expect(m).toMatchObject({ from: "gulf", by: "p-fatima", to: "mirqab", toPerson: "p-khalid" });
    expect(st.mails.filter((x) => x.kind === "message" && x.body?.en === hi.en).map((x) => x.person)).toEqual(["p-khalid"]);
  });

  it("only to someone who works at that company", () => {
    expect(() => COMMANDS.sendMessage(st, imp, "mirqab", hi, undefined, undefined, "p-yousef")).toThrow(expect.objectContaining({ code: "no_person" }));
  });

  it("is marked read by the person it was written to, not a colleague", () => {
    COMMANDS.sendMessage(st, khalid, "gulf", { en: "Fatima, the invoice is fine", ar: "فاطمة، الفاتورة سليمة" }, undefined, undefined, "p-fatima");
    const m = st.messages[st.messages.length - 1];
    COMMANDS.readMessages(st, yousef, "mirqab");
    expect(m.read).toBe(false);
    COMMANDS.readMessages(st, imp, "mirqab", undefined, "p-khalid");
    expect(m.read).toBe(true);
  });

  it("to a company working from a link reaches its contact; its answer is e-mailed to whoever wrote, and both stay the companies'", () => {
    const org = COMMANDS.inviteOrg(st, imp, "Shenzhen Brightway Lighting", "CN", "tester@example.com") as string;
    const contact = Object.values(st.people).find((p) => p.org === org)!.id;
    const id = open({ exporter: org });
    COMMANDS.sendMessage(st, imp, org, { en: "Your bill of lading, please", ar: "سند الشحن من فضلكم" }, id);
    // (routed, not written to a person: the writer's colleagues read it too; manual run M8 F112, D536)
    expect(st.messages[st.messages.length - 1].toPerson).toBeUndefined();
    expect(st.mails.some((m) => m.to === org && m.shipment === id)).toBe(true);
    void contact;
    COMMANDS.sendMessage(st, { org, person: contact }, "gulf", { en: "Tomorrow", ar: "غداً" }, id);
    expect(st.messages[st.messages.length - 1].toPerson).toBeUndefined();
    expect(st.mails.find((m) => m.to === "gulf" && m.kind === "message")).toMatchObject({ person: "p-fatima" });
  });
});
