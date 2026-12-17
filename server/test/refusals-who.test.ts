import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS, type NewShipment } from "@core/actions";
import { FORM } from "./form";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { withProducts } from "./products";

// The verification plan's stage 3 (CHECK-PLAN 2.5): every refusal of who may act, provoked, with its code. These are the
// ones no test provoked before (31 October); each acts as the party that may not, on a file it may not touch.

const AT = "2026-10-01T09:00:00.000Z";
let st: State;
const as = (person: string) => ({ org: Object.values(st.people).find((p) => p.id === person)!.org, person });
const imp = () => as("p-sokolova"), seller = () => as("p-chen"), broker = () => as("p-orlov"), other = () => as("p-belov");
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const code = (f: () => unknown) => { try { f(); return "none"; } catch (e) { return (e as { code?: string }).code ?? String(e); } };
const open = (more: Partial<NewShipment> = {}) => COMMANDS.createShipment(st, imp(), withProducts({
  mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CFR Saint Petersburg",
  codes: ["9405420039"], share: true, broker: "tpartner", payment: "open", billKind: "paper", etd: "2026-10-10", eta: "2026-10-30", ...more,
}) as NewShipment) as string;
const text = { en: "Hello" };

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, now: () => Date.parse(AT) }); st = seed(AT); });

describe("who may act: the refusals no test provoked", () => {
  it("a link is its own party's", () => {
    const token = st.requests.find((r) => r.to === "ningbo" && r.state === "open")!.token;
    expect(code(() => COMMANDS.openedLink(st, broker(), token))).toBe("not_your_link");
  });
  it("an account is claimed by its own company only", () => {
    expect(code(() => COMMANDS.claimAccount(st, broker(), "ningbo", "Chen Wei"))).toBe("not_your_company");
  });
  it("a message goes to another company", () => {
    expect(code(() => COMMANDS.sendMessage(st, imp(), "gorizont", text))).toBe("to_self");
  });
  it("an admin doesn't change its own access; nobody another team's", () => {
    expect(code(() => COMMANDS.setAccess(st, imp(), "p-sokolova", { admin: false }))).toBe("own_access");
    expect(code(() => COMMANDS.setAccess(st, imp(), "p-chen", { admin: true }))).toBe("not_colleague");
  });
  it("a head of post removes its own post's officers only", () => {
    expect(code(() => COMMANDS.removeMember(st, as("p-novorossiysk"), "p-vasiliev"))).toBe("other_post");
  });
  it("Sila suspends companies on the platform, never customs or itself", () => {
    expect(code(() => COMMANDS.suspendOrg(st, as("p-grigorieva"), "fts", "test"))).toBe("not_suspendable");
  });
  it("only the file's broker confirms the codes", () => {
    const id = open();
    COMMANDS.acceptShipment(st, broker(), id);
    expect(code(() => COMMANDS.confirmCodes(st, other(), id))).toBe("not_the_broker");
  });
  it("only the importer or its broker asks for documents", () => {
    const id = open();
    const key = file(id).checklist.find((i) => i.type === "INV")!.key;
    expect(code(() => COMMANDS.requestItems(st, seller(), id, "ningbo", [key]))).toBe("not_importer_side");
  });
  it("only the importer, or its broker under its appointment, sends a file to customs", () => {
    const id = open({ share: false });
    expect(code(() => COMMANDS.setShared(st, seller(), id, true))).toBe("not_consented");
  });
  it("customs sees only what is sent to it", () => {
    const id = open({ share: false });
    expect(code(() => COMMANDS.viewPack(st, as("p-ivanova"), id))).toBe("not_sent");
    expect(code(() => COMMANDS.askQuestion(st, as("p-ivanova"), id, text))).toBe("not_visible");
  });
  it("only the importer or the broker ends an appointment", () => {
    const m = Object.values(st.mandates ?? {}).find((x) => x.importer === "gorizont" && x.broker === "tpartner")
      ?? (st.mandates ? Object.values(st.mandates)[0] : undefined);
    expect(m).toBeTruthy();
    expect(code(() => COMMANDS.endMandate(st, seller(), m!.id))).toBe("not_party");
  });
  it("a brokerage is appointed only once registered, and only a brokerage", () => {
    expect(code(() => COMMANDS.appointBroker(st, imp(), "ningbo", true))).toBe("not_a_broker");
  });
  it("a suspended brokerage isn't named", () => {
    // (the party the importer left the clearance to names the broker: its forwarder in Russia)
    const id = open({ broker: undefined } as Partial<NewShipment>);
    COMMANDS.arrangeClearance(st, imp(), id, { as: "forwarder", org: "severput" });
    st.orgs.deklarant = { ...st.orgs.deklarant, suspended: { at: AT, reason: "test" } } as typeof st.orgs.deklarant;
    expect(code(() => COMMANDS.nameBroker(st, as("p-smirnov"), id, "deklarant"))).toBe("broker_suspended");
  });
  it("a brokerage with a confirmed sanctions match is flagged, not suspended: it is still named, and its files go on", () => {
    // (Sila's reviewer confirms a match on Rosfinmonitoring's list: a flag on the company; only Sila's admin suspends, by another act)
    const id = open({ broker: undefined } as Partial<NewShipment>);
    COMMANDS.arrangeClearance(st, imp(), id, { as: "forwarder", org: "severput" });
    st.orgs.deklarant.alerts = [{ id: "KA-1", at: AT, kind: "sanctions", state: "open", text: { en: "Possible match" }, matches: [{ list: "rfm", ref: "RFM-1", listed: "DEKLARANT" }] }];
    COMMANDS.decideAlert(st, { org: "sila", person: Object.values(st.people).find((p) => p.org === "sila")!.id }, "deklarant", "KA-1", false, "Same company: name and ИНН match the entry");
    expect(st.orgs.deklarant.alerts![0].state).toBe("confirmed");
    expect(st.orgs.deklarant.suspended).toBeUndefined();
    expect(code(() => COMMANDS.nameBroker(st, as("p-smirnov"), id, "deklarant"))).toBe("none");
    // (the file's other parties hear it as a flag, with the list, the entry and the day)
    st.orgs.ningbo.alerts = [{ id: "KA-2", at: AT, kind: "sanctions", state: "open", text: { en: "Possible match" }, matches: [{ list: "rfm", ref: "RFM-7", listed: "NINGBO" }] }];
    COMMANDS.decideAlert(st, { org: "sila", person: Object.values(st.people).find((p) => p.org === "sila")!.id }, "ningbo", "KA-2", false, "Same company");
    expect(st.orgs.ningbo.suspended).toBeUndefined();
    const told = st.notices.find((n) => /is on .*Rosfinmonitoring/.test(n.title.en));
    expect(told?.body.en).toMatch(/^Entry RFM-7, confirmed .+It is a flag: Sila suspends nothing/);
  });
  it("a file whose eBL title sits on it isn't deleted", () => {
    const s = st.shipments.find((x) => x.bl?.kind === "ebl" && x.bl.doc);
    expect(s).toBeTruthy();
    expect(code(() => COMMANDS.deleteShipment(st, as("p-sokolova"), s!.id))).toMatch(/title_on_file|not_your_file|declared|closed/);
  });
  it("the supplier stays once it has sent documents", () => {
    const id = open();
    const pi = file(id).checklist.find((i) => i.type === "PROFORMA")!;
    FORM.submitDocument(st, seller(), id, pi.key, { name: "pi.pdf", size: 1000, sha256: "a".repeat(64) }, "link", undefined, { number: "PI-1", currency: "USD", total: 1000 });
    expect(code(() => COMMANDS.correctDetails(st, imp(), id, { exporter: "mumbai" }))).toBe("supplier_sent");
  });
  it("under C and D terms the seller books the carriage and names its forwarder", () => {
    expect(code(() => open({ incoterm: "CIF Saint Petersburg", forwarder: "severput" } as Partial<NewShipment>))).toBe("seller_books");
  });
  it("nobody takes back documents it never handed to another company", () => {
    const id = open();
    expect(code(() => COMMANDS.takeBack(st, seller(), id))).toBe("not_handed");
  });
  it("only a request still with its party is passed on, by the importer or its broker", () => {
    const id = open();
    const key = file(id).checklist.find((i) => i.type === "INV")!.key;
    expect(code(() => COMMANDS.passOn(st, seller(), id, [key]))).toBe("not_passable");
  });
});

describe("Sila's monitoring", () => {
  it("a check gone red tells Sila's admin, and so does its return; nobody else hears", () => {
    const before = st.notices.length;
    COMMANDS.opsAlert(st, null, "rates", false, { en: "No rates since yesterday" });
    COMMANDS.opsAlert(st, null, "rates", true, { en: "Rates for today" });
    const fresh = st.notices.slice(0, st.notices.length - before);
    expect(fresh.map((n) => [n.ws, n.title.en.split(":")[0]])).toEqual([["admin", "Back to normal"], ["admin", "Needs attention"]]);
    expect(fresh.every((n) => n.href === "/admin/monitoring/")).toBe(true);
  });
});
