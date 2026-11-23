import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS, type NewShipment } from "@core/actions";
import { FORM } from "./form";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { planFor } from "@core/plan";
import { releasePlan, viewFor } from "@core/view";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// The importer's step to send documents on names who sent them to it, never as their owner: the broker that uploads the
// carrier agent's delivery order sent it, it did not issue it ("Port of Vladivostok Test Clearance's delivery order is in", run
// n3112 on Test, 12 November). So the documents are "from" their sender, whoever that is.

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" };
let st: State, now = Date.parse(AT);
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const item = (id: string, t: string) => file(id).checklist.find((i) => i.type === t && !i.part && !i.question)!;
const pdf = (n: string) => ({ name: `${n}.pdf`, size: 1000, sha256: n.split("").map((c) => c.charCodeAt(0).toString(16)).join("").padEnd(64, "0").slice(0, 64) });
const lamps = { hs: "6907211000", desc: { en: "LED lamps", ar: "مصابيح ليد" }, qty: 1000, unit: "PCE", unitPrice: 10, value: 10_000, origin: "CN", packages: 100, grossKg: 2000, netKg: 1800 };
const as = (org: string) => ({ org, person: Object.values(st.people).find((p) => p.org === org)!.id });
const words = { L: (x: { en: string }) => x.en, lang: "en" as const, tx: (en: string) => en };
const planOf = (org: string, id: string) => {
  const v = viewFor(st, org), s = v.shipments.find((x) => x.id === id)!, o = v.orgs[org], p = Object.values(v.people).find((x) => x.org === org)!;
  const me = { ws: o.kind === "broker" ? "broker" : "trade", org: o, person: p, actor: { org, person: p.id }, admin: true, licensed: true, st: v } as unknown as Parameters<typeof planFor>[1];
  return planFor(s, me, now, words as never);
};

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); now = Date.parse(AT); setEnv({ fabricate: false, sandbox: true, now: () => now }); st = seed(AT); });

const at = (d: string) => { now = Date.parse(`${d}T09:00:00.000Z`); setEnv({ fabricate: false, sandbox: true, now: () => now }); };
/** a sea waybill file through Tamozhenny Partner, shipped on 10 October, its documents in with the importer */
function shipped() {
  const id = COMMANDS.createShipment(st, imp, { mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD",
    incoterm: "CFR Saint Petersburg", codes: ["6907211000"], share: true, broker: "tpartner", payment: "open", billKind: "swb", etd: "2026-10-10", eta: "2026-10-30" } as NewShipment) as string;
  COMMANDS.acceptShipment(st, as("tpartner"), id); COMMANDS.appointBroker(st, imp, "tpartner", true, id);
  FORM.submitDocument(st, as("ningbo"), id, item(id, "PROFORMA").key, pdf("pi"), "link", undefined,
    { number: "PI-1", currency: "USD", incoterm: "CFR Saint Petersburg", total: 10_000, lines: [lamps] } as never);
  FORM.submitDocument(st, as("ningbo"), id, item(id, "INV").key, pdf("inv"), "link", undefined,
    { number: "INV-1", currency: "USD", incoterm: "CFR Saint Petersburg", total: 10_000, marks: "GULF / RUSSIA / 1-100", lines: [lamps] } as never);
  at("2026-10-11");
  const bl = item(id, "BL");
  FORM.submitDocument(st, as(bl.owner), id, bl.key, pdf("bl"), "link", undefined, { number: "BL-1", date: "2026-10-10", consignee: "gorizont" } as never);
  // (and the importer's foreign trade contract, which it declares under)
  FORM.submitDocument(st, imp, id, item(id, "CONTRACT").key, pdf("contract"), "link", undefined, { number: "RU-77/2026" } as never);
  return id;
}
/** and sent on, the goods in on 31 October */
function arrived() {
  const id = shipped();
  const first = releasePlan(st, file(id))!;
  COMMANDS.releaseDocuments(st, imp, id, first.to, first.docs);
  at("2026-10-31");
  return id;
}

describe("the importer's cards name each party once, as what it is to the document", () => {
  it("the broker's upload of the delivery order reads 'the delivery order from <broker>', not '<broker>'s delivery order'", () => {
    const id = arrived();
    FORM.submitDocument(st, as("tpartner"), id, item(id, "DO").key, pdf("do"), "link", undefined, { number: "DO-1" } as never);
    const p = planOf("gorizont", id)!;
    expect(p.title).toBe("Send the delivery order to Baltic customs post (electronic declaration centre)");
    expect(p.body).toMatch(/^The delivery order from Tamozhenny Partner is in\./);
    expect(p.body).not.toMatch(/'s delivery order/);
  });

  it("waiting for the agent's delivery order: the title names the agent, the body only the charges", () => {
    const id = arrived();
    COMMANDS.askForOrder(st, as("tpartner"), id, "gma");
    const w = planOf("gorizont", id)!;
    expect(w.title).toBe("Waiting for the delivery order from Nevsky Shipping Agency");
    expect(w.body).toMatch(/collects it once the charges are settled\.$/);
    expect(w.body).not.toContain("Nevsky Shipping");
  });

  it("waiting for a supplier reached by link: the request 'has been opened', the supplier named only in the title", () => {
    st.orgs.ningbo.member = false;
    const id = COMMANDS.createShipment(st, imp, { mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD",
      incoterm: "CFR Saint Petersburg", codes: ["6907211000"], share: true, broker: "tpartner", payment: "open", billKind: "swb", etd: "2026-10-10", eta: "2026-10-30" } as NewShipment) as string;
    COMMANDS.acceptShipment(st, as("tpartner"), id); COMMANDS.appointBroker(st, imp, "tpartner", true, id);
    for (const r of st.requests.filter((x) => x.shipment === id && x.to === "ningbo")) COMMANDS.openedLink(st, as("ningbo"), r.token!);
    const w = planOf("gorizont", id)!;
    expect(w.title).toMatch(/^Waiting for Ningbo Everbright Lighting/);
    expect(w.body).toMatch(/, and it has been opened\./);
    expect(w.body).not.toContain("Ningbo Everbright");
  });

  it("the broker waiting on the importer to send documents on: 'are in', the importer named only in the title", () => {
    const id = shipped();
    const w = planOf("tpartner", id)!;
    expect(w.title).toMatch(/^Waiting for Gorizont Trade to send /);
    expect(w.body).toMatch(/ are in\. Once it sends them to you, you prepare the declaration\.$/);
    expect(w.body).not.toContain("Gorizont");
  });

  it("the broker collecting the agent's delivery order: the title names the agent, the body the charges, and the step is marked outside Sila", () => {
    const id = arrived();
    // (the declaration filed first: it doesn't wait for the order, ТК ЕАЭС ст. 104, 114; the order then collects the goods
    // from the terminal)
    COMMANDS.prepareDeclaration(st, as("tpartner"), id);
    COMMANDS.approveDeclaration(st, as("tpartner"), id);
    COMMANDS.recordFiled(st, as("tpartner"), id, "10216170/311026/0012345");
    // (one sentence whoever collects it, the broker or the importer itself: the consignee as the transport document names
    // it, never someone the reader pays for; manual run E7, file C, D889)
    COMMANDS.askForOrder(st, as("tpartner"), id, "gma");
    const c = planOf("tpartner", id)!;
    expect(c.title).toBe("Collect the delivery order from Nevsky Shipping Agency");
    expect(c.body).toMatch(/^Settle the charges, and the delivery order is issued into this file in the name of the consignee the transport document names\./);
    expect(c.body).not.toContain("Gulf Maritime");
    expect(c.offline).toBe(true);
  });

  it("paying in advance: the cards name the supplier or the importer in the title, never again in the body", () => {
    const id = COMMANDS.createShipment(st, imp, { mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CFR Saint Petersburg",
      codes: ["6907211000"], share: true, broker: "tpartner", payment: "advance", billKind: "swb" } as NewShipment) as string;
    COMMANDS.appointBroker(st, imp, "tpartner", true, id); COMMANDS.acceptShipment(st, as("tpartner"), id);
    COMMANDS.answerOrder(st, as("ningbo"), id, true);
    FORM.submitDocument(st, as("ningbo"), id, item(id, "PROFORMA").key, pdf("pi"), "link", undefined,
      { number: "PI-1", currency: "USD", incoterm: "CFR Saint Petersburg", total: 10_000, lines: [lamps] } as never);
    const pay = planOf("gorizont", id)!;
    expect(pay.title).toMatch(/^Pay Ningbo Everbright Lighting/);
    expect(pay.body).toMatch(/The supplier ships once the money reaches its account\./);
    expect(pay.body).not.toContain("Ningbo");
    const broker = planOf("tpartner", id)!;
    expect(broker.title).toMatch(/payment/);
    expect(broker.body).toMatch(/confirms that the payment has reached it/);
    expect(broker.body).not.toMatch(/Gulf [A-Z][a-z]+'s payment/);
    FORM.submitDocument(st, imp, id, item(id, "SETTLE").key, pdf("mt"), "link", undefined, { number: "STB-MT103-1", currency: "USD", total: 10_000 } as never);
    const sent = planOf("gorizont", id)!;
    expect(sent.title).toBe("Waiting for Ningbo Everbright Lighting to confirm your payment arrived");
    expect(sent.body).toMatch(/^The supplier has your bank's transfer confirmation/);
    expect(sent.body).not.toContain("Ningbo");
  });

  // (a fungicide: the importer owes the Rosselkhoznadzor permit, while the supplier and its forwarder owe theirs; run n3115, D501)
  it("waiting on more than one other party: their names joined with 'and', never a comma alone", () => {
    const id = COMMANDS.createShipment(st, imp, { mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CFR Saint Petersburg",
      codes: ["3808928000"], share: true, broker: "tpartner", payment: "open", billKind: "swb", etd: "2026-10-10", eta: "2026-10-30" } as NewShipment) as string;
    COMMANDS.acceptShipment(st, as("tpartner"), id); COMMANDS.appointBroker(st, imp, "tpartner", true, id);
    FORM.submitDocument(st, as("ningbo"), id, item(id, "PROFORMA").key, pdf("pi"), "link", undefined,
      { number: "PI-1", currency: "USD", incoterm: "CFR Saint Petersburg", total: 10_000, lines: [{ ...lamps, hs: "3808928000" }] } as never);
    COMMANDS.nameForwarder(st, as("ningbo"), id, { name: "Origin Freight Ltd", email: "docs@origin-freight.example", country: "CN" });
    const said = [planOf("tpartner", id)!, planOf("gorizont", id)!].map((p) => p.body).join(" ");
    expect(said).toMatch(/Also waiting for [^.]+ and [^.]+\./);
    expect(said).not.toMatch(/Also waiting for [^.,]+, [^.,]+\./);
  });
});

