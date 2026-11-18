import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { FORM } from "./form";
import { resetEnv, setEnv } from "@core/env";
import { isOpen } from "@core/engine";
import { planFor } from "@core/plan";
import { canDeclineRequest, canNameBroker } from "@core/policy";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { askedBrief, linkLive, viewFor } from "@core/view";
import { brokerChoices } from "@core/broker-window";
import { declinedLinkWords } from "@core/link-words";
import { AT_ONCE, MAIL } from "@core/mail";
import { linesFor } from "@core/parties";
import { sheetWords } from "@core/sheet-words";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// The forwarder, the shipping line and the agent at arrival may each turn down what they are asked for on a file, with
// their reason, while they have sent nothing on it: a forwarder a booking, a line a bill for goods it doesn't carry, an
// agent a delivery order for a line it doesn't act for. What they were to send goes back, and whoever names the next
// one is told so as its next step.

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gulf", person: "p-fatima" }, supplier = { org: "ningbo", person: "p-chen" };
let st: State;
const person = (org: string) => Object.values(st.people).find((p) => p.org === org && !p.left)!.id;
const actor = (org: string) => ({ org, person: person(org) });
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const item = (id: string, t: string) => file(id).checklist.find((i) => i.type === t)!;
const pdf = (n: string) => ({ name: `${n}.pdf`, size: 1000, sha256: n.split("").map((c) => c.charCodeAt(0).toString(16)).join("").padEnd(64, "0").slice(0, 64) });
const words = { L: (b: { en: string }) => b.en, lang: "en" as const, tx: (en: string) => en };
// the broker takes on the shipment, and the importer signs its appointment for it
const take = (id: string) => { const s = file(id); if (s.awaitingBroker && s.brokerAskedAt) COMMANDS.acceptShipment(st, actor(s.awaitingBroker), id); COMMANDS.appointBroker(st, imp, file(id).broker!, true, id); return id; };
const open = (more: Record<string, unknown> = {}) => take(COMMANDS.createShipment(st, imp, {
  mode: "sea", country: "CN", post: "shuwaikh", exporter: "ningbo", currency: "USD", incoterm: "CIF Shuwaikh",
  codes: ["940542000000"], share: true, broker: "mirqab", payment: "open", billKind: "swb", ...more,
}) as string);
function planOf(id: string, org: string) {
  const v = viewFor(st, org), s = v.shipments.find((x) => x.id === id)!, o = v.orgs[org];
  const p = Object.values(v.people).find((x) => x.org === org)!;
  const me = { ws: o.kind === "broker" ? "broker" : "trade", org: o, person: p, actor: { org, person: p.id }, admin: true, licensed: true, st: v } as unknown as Parameters<typeof planFor>[1];
  return planFor(s, me, Date.parse(AT), words as never);
}

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, sandbox: true, now: () => Date.parse(AT) }); st = seed(AT); });

describe("a forwarder, line or agent declines what it was asked for", () => {
  it("the buyer's forwarder declines the booking: its link stops, and the importer names another", () => {
    const id = open({ incoterm: "FOB Ningbo", forwarder: "wafra", codes: ["100630000000"] });
    const wafra = actor("wafra");
    expect(canDeclineRequest(file(id), wafra)).toBe(true);
    expect(() => COMMANDS.declineRequest(st, wafra, id, " ")).toThrow(expect.objectContaining({ code: "no_reason" }));
    COMMANDS.declineRequest(st, wafra, id, "No space on Ningbo sailings this month");
    const s = file(id);
    expect(s.forwarder).toBeUndefined();
    // the buyer's transport document waits with the importer, not the supplier
    expect(item(id, "BL").owner).toBe("gulf");
    expect(st.requests.filter((r) => r.shipment === id && r.to === "wafra" && r.state === "open")).toHaveLength(0);
    expect(s.turnedDown?.at(-1)).toMatchObject({ org: "wafra", as: "forwarder", reason: "No space on Ningbo sailings this month" });
    expect(st.notices.some((x) => x.org === "gulf" && /declined the booking/.test(x.title.en))).toBe(true);
    const p = planOf(id, "gulf");
    expect(p.title).toBe("Al-Wafra Logistics declined the booking");
    expect(p.primary?.kind).toBe("details");
    // naming another takes the step away
    COMMANDS.correctDetails(st, imp, id, { forwarder: "wafra" });
    expect(item(id, "BL").owner).toBe("wafra");
    expect(planOf(id, "gulf").title).not.toMatch(/declined/);
  });

  it("the forwarder named after another declined is asked for what the first was, its freight invoice still after the loading (manual run E2)", () => {
    const id = open({ incoterm: "FOB Ningbo", forwarder: "wafra", codes: ["100630000000"] });
    COMMANDS.answerOrder(st, supplier, id, true);
    const pi = item(id, "PROFORMA");
    FORM.submitDocument(st, supplier, id, pi.key, { name: "pi.pdf", size: 1000, sha256: "c".repeat(64) }, "link", undefined,
      { number: "PI-1", currency: "USD", total: 100, lines: [{ desc: { en: "Rice", ar: "أرز" }, hs: "", qty: 10, unit: "kg", unitPrice: 10, value: 100, netKg: 0, grossKg: 0, packages: 0, origin: "" }] });
    const asked = () => st.requests.filter((r) => r.shipment === id && r.to === "wafra" && r.state === "open").flatMap((r) => r.keys.map((k) => file(id).checklist.find((i) => i.key === k)!.type)).sort();
    const first = asked();
    expect(first).not.toContain("FREIGHT");
    COMMANDS.declineRequest(st, actor("wafra"), id, "No space on Ningbo sailings this month");
    st.mails.length = 0;
    COMMANDS.correctDetails(st, imp, id, { forwarder: "wafra" });
    // (it was asked for 3 documents, its freight invoice among them, where the first was asked for 2)
    expect(asked()).toEqual(first);
    const mail = st.mails.find((m) => m.shipment === id && m.to === "wafra" && m.kind === "documents_asked")!;
    expect(mail.subject.en).toMatch(new RegExp(`needs ${first.length} documents`));
  });

  it("the supplier declining the order is news to the importer, e-mailed at once: there is nothing to correct", () => {
    const id = open();
    COMMANDS.answerOrder(st, supplier, id, false, "We can't make the goods by the date asked");
    const told = st.mails.filter((m) => m.shipment === id && m.to === "gulf" && /declined the order/.test(m.subject.en));
    expect(told.length).toBeGreaterThan(0);
    expect(told.every((m) => m.kind === "declined")).toBe(true);
  });

  it("the line the supplier named declines the waybill: it comes back to the supplier, who names the line or uploads it", () => {
    const id = open();
    expect(linesFor(st, file(id)).map((o) => o.id)).toContain("pearl");
    COMMANDS.askLine(st, supplier, id, "pearl");
    expect(item(id, "BL").owner).toBe("pearl");
    // asked to send a waybill it issued in its own system: the documents it sends, not a transport document to open
    expect(st.mails.filter((m) => m.to === "pearl" && m.shipment === id).map((m) => m.kind)).toEqual(["documents_asked"]);
    COMMANDS.declineRequest(st, actor("pearl"), id, "We don't carry this cargo");
    const s = file(id);
    // the supplier names another: the line that declined isn't offered again
    expect(linesFor(st, s).map((o) => o.id)).not.toContain("pearl");
    expect(s.line).toBeUndefined();
    expect(item(id, "BL").owner).toBe("ningbo");
    expect(st.notices.some((x) => x.org === "ningbo" && /declined the sea waybill/.test(x.title.en))).toBe(true);
    expect(st.notices.find((x) => x.org === "gulf" && /declined the sea waybill/.test(x.title.en))!.title.ar).toMatch(/^اعتذر الخط الملاحي /);
    // e-mailed at once, as news of the file: nothing was sent to correct (they went as correction e-mails, 9 November)
    const told = st.mails.filter((m) => m.shipment === id && /declined the sea waybill/.test(m.subject.en));
    expect(told.length).toBeGreaterThan(0);
    expect(told.every((m) => m.kind === "declined")).toBe(true);
    expect(MAIL.declined.ask).toBeUndefined();
    expect(AT_ONCE.has("declined")).toBe(true);
    const p = planOf(id, "ningbo");
    expect(p.title).toBe("Pearl Gulf Line declined the sea waybill");
    expect(p.body).toMatch(/We don't carry this cargo/);
    // its link, opened again, says it declined and opens nothing of the file (D247); asked again, it opens
    const its = () => st.requests.filter((r) => r.shipment === id && r.to === "pearl").at(-1)!;
    expect(linkLive(s, its())).toBe("declined");
    expect(declinedLinkWords().title.en).toBe("You declined this request");
    COMMANDS.askLine(st, supplier, id, "pearl");
    expect(linkLive(file(id), its())).toBe("live");
  });

  it("the agent at arrival declines the delivery order: the importer and its broker ask another", () => {
    const id = open({ forwarder: undefined });
    COMMANDS.askForOrder(st, imp, id, "gma");
    expect(item(id, "DO").owner).toBe("gma");
    COMMANDS.declineRequest(st, actor("gma"), id, "We don't act for this line");
    // named in Arabic by the part it declined, the shipping agent, not "the carrier"
    expect(st.notices.find((x) => x.org === "gulf" && /declined the delivery order/.test(x.title.en))!.title.ar).toMatch(/^اعتذر الوكيل الملاحي /);
    expect(file(id).agent).toBeUndefined();
    expect(item(id, "DO").owner).not.toBe("gma");
    for (const org of ["gulf", "mirqab"]) {
      const p = planOf(id, org);
      expect(p.title).toBe("Gulf Maritime Agencies declined the delivery order");
      expect(p.primary?.kind).toBe("sheet");
    }
  });

  it("the line asked for the delivery order until its agent at the port is named: the broker or the importer asks another in its place", () => {
    // (a broker reading "the line submits it from 21 Nov, nothing for you to do" had no way to name the line's agent in
    // Kuwait, though the rules let it ask: 9 November)
    const id = open({ incoterm: "CFR Shuwaikh", forwarder: undefined });
    COMMANDS.askLine(st, supplier, id, "pearl");
    expect(item(id, "DO").owner).toBe("pearl");
    const offer = (org: string) => sheetWords(st, file(id), item(id, "DO"), actor(org), Date.parse(AT)).askAgent?.en;
    expect(offer("mirqab")).toBe("Ask another agent for it");
    expect(offer("gulf")).toBe("Ask another agent for it");
    expect(offer("pearl")).toBeUndefined();
    COMMANDS.askForOrder(st, actor("mirqab"), id, "gma");
    expect(item(id, "DO").owner).toBe("gma");
    // the one asked declines: the delivery order is the broker's to collect, and it asks the agent that acts for the line
    COMMANDS.declineRequest(st, actor("gma"), id, "We don't act for this line");
    expect(offer("mirqab")).toBe("Ask the shipping agent for it");
  });

  it("an agent named by its company and e-mail is listed for the mode of the file it was named on (R13)", () => {
    const id = open({ mode: "air", post: "airport", incoterm: "CPT Kuwait International Airport", billKind: undefined, forwarder: undefined, codes: ["851762100000"] });
    COMMANDS.askForOrder(st, imp, id, { name: "KWI Air Cargo Handling t1", email: "kwi-t1@cargo.example", country: "KW" });
    const agent = st.orgs[file(id).agent!];
    expect(agent).toMatchObject({ kind: "carrier", modes: ["air"] });
  });

  it("a broker ends its appointment mid-file: the file waits for a broker, and the importer is told to name another (R15)", () => {
    const id = open({ forwarder: undefined });
    expect(file(id).broker).toBe("mirqab");
    const m = st.mandates.find((x) => x.importer === "gulf" && x.broker === "mirqab" && x.state === "active")!;
    COMMANDS.endMandate(st, actor("mirqab"), m.id);
    expect(file(id).broker).toBeUndefined();
    expect(st.notices.some((x) => x.org === "gulf" && /ended its appointment as your customs broker/.test(x.title.en) && /Name another broker/.test(x.body.en))).toBe(true);
  });

  it("nothing to decline once it has sent a document, and only for what it was asked", () => {
    const id = open({ incoterm: "FOB Ningbo", forwarder: "wafra", codes: ["100630000000"] });
    expect(() => COMMANDS.declineRequest(st, supplier, id, "No")).toThrow(expect.objectContaining({ code: "not_asked" }));
    FORM.submitDocument(st, actor("wafra"), id, item(id, "BL").key, pdf("BL"), "link", { dates: { etd: AT, eta: "2026-10-20T09:00:00.000Z" } }, { number: "SWB-1", consignee: "gulf" });
    expect(isOpen(item(id, "BL"))).toBe(false);
    expect(canDeclineRequest(file(id), actor("wafra"))).toBe(false);
    expect(() => COMMANDS.declineRequest(st, actor("wafra"), id, "Too late")).toThrow(expect.objectContaining({ code: "not_asked" }));
  });
  it("the broker the forwarder named declines the shipment: the forwarder is told and names another, and the importer reads why (R15)", () => {
    const id = COMMANDS.createShipment(st, imp, { mode: "sea", country: "CN", post: "shuwaikh", exporter: "ningbo", currency: "USD", incoterm: "FOB Ningbo", codes: ["100630000000"], share: false,
      payment: "open", billKind: "swb", forwarder: "wafra", clearance: { as: "forwarder", org: "wafra" } }) as string;
    const wafra = actor("wafra"), mirqab = actor("mirqab");
    COMMANDS.nameBroker(st, wafra, id, "mirqab");
    COMMANDS.appointBroker(st, imp, "mirqab", false, id);
    expect(file(id).awaitingBroker).toBe("mirqab");
    // the brokerage's requests list the shipment until it answers
    st.asked = [askedBrief(st, file(id))];
    COMMANDS.declineShipment(st, mirqab, id, "We do not clear furniture this month");
    const s = file(id);
    expect(st.asked).toEqual([]);
    expect(s.brokerDeclined).toMatchObject({ org: "mirqab", reason: "We do not clear furniture this month" });
    expect(s.clearance?.named).toBeUndefined();
    expect(canNameBroker(s, wafra)).toBe(true);
    expect(st.notices.some((x) => x.org === "wafra" && /declined to clear shipment/.test(x.title.en))).toBe(true);
    expect(st.notices.some((x) => x.org === "gulf" && /declined shipment/.test(x.title.en) && /names another broker, or choose one yourself/.test(x.body.en))).toBe(true);
    const p = planOf(id, "wafra");
    expect(p.title).toMatch(/declined to clear shipment/);
    expect(p.body).toMatch(/We do not clear furniture this month/);
    // it names another; once a broker has the file, the decline is history
    COMMANDS.nameBroker(st, wafra, id, "bahar");
    expect(canNameBroker(file(id), wafra)).toBe(false);
  });

  it("an importer whose broker declines the shipment reads who declined and why on its file (R15)", () => {
    const id = COMMANDS.createShipment(st, imp, { mode: "sea", country: "CN", post: "shuwaikh", exporter: "ningbo", currency: "USD", incoterm: "CIF Shuwaikh", codes: ["940542000000"], share: false, payment: "open", billKind: "swb" }) as string;
    COMMANDS.appointBroker(st, imp, "mirqab", false, id);
    COMMANDS.declineShipment(st, actor("mirqab"), id, "No capacity this week");
    const p = planOf(id, "gulf");
    expect(p.title).toMatch(/declined shipment/);
    expect(p.body).toMatch(/No capacity this week/);
    expect(p.primary?.kind).toBe("broker");
  });

  it("the broker window says the brokerage declined this shipment, puts it last and doesn't choose it (manual run E2)", () => {
    const id = COMMANDS.createShipment(st, imp, { mode: "sea", country: "CN", post: "shuwaikh", exporter: "ningbo", currency: "USD", incoterm: "CIF Shuwaikh", codes: ["940542000000"], share: false, payment: "open", billKind: "swb" }) as string;
    COMMANDS.appointBroker(st, imp, "mirqab", false, id);
    COMMANDS.declineShipment(st, actor("mirqab"), id, "No capacity this week.");
    const w = brokerChoices(st, file(id));
    const c = w.choices.find((x) => x.id === "mirqab")!;
    expect(c.note.en).toMatch(/^Declined this shipment on .+: "No capacity this week\."$/);
    expect(c.note.ar).toMatch(/^اعتذر عن هذه الشحنة في .+: «No capacity this week»\.$/);
    expect(w.choices.at(-1)!.id).toBe("mirqab");
    expect(w.first?.id).not.toBe("mirqab");
  });
});
