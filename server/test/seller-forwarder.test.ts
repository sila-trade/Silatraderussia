import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { FORM } from "./form";
import { resetEnv, setEnv } from "@core/env";
import { planFor } from "@core/plan";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { linkLive, viewFor } from "@core/view";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { withProducts } from "./products";

// Another company sending a party's documents for it (READY-PLAN step 3): the
// supplier hands its documents to its forwarder at origin, all of them or some, the importer its own to its broker; the
// company sends them as received, and they stay the party's (it issued them); the party takes them back any time.

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" }, sup = { org: "ningbo", person: "p-chen" };
let st: State, now = Date.parse(AT);
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const item = (id: string, t: string) => file(id).checklist.find((i) => i.type === t)!;
const pdf = (n: string) => ({ name: `${n}.pdf`, size: 1000, sha256: n.split("").map((c) => c.charCodeAt(0).toString(16)).join("").padEnd(64, "0").slice(0, 64) });
const req = (id: string, org: string) => st.requests.find((r) => r.shipment === id && r.to === org && r.state === "open");
const words = { L: (b: { en: string }) => b.en, lang: "en" as const, tx: (en: string) => en };
function planOf(org: string, id: string) {
  const v = viewFor(st, org), s = v.shipments.find((x) => x.id === id)!, o = v.orgs[org], p = Object.values(v.people).find((x) => x.org === org)!;
  const me = { ws: o.kind === "broker" ? "broker" : "trade", org: o, person: p, actor: { org, person: p.id }, admin: true, licensed: true, st: v } as unknown as Parameters<typeof planFor>[1];
  return planFor(s, me, now, words as never);
}
const open = (o: { incoterm?: string; forwarder?: string } = {}) => {
  const id = COMMANDS.createShipment(st, imp, withProducts({ mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: o.incoterm ?? "CIF Saint Petersburg", ...(o.forwarder ? { forwarder: o.forwarder } : {}),
    codes: ["9405420039"], share: true, broker: "tpartner", payment: "open", billKind: "paper", etd: "2026-10-10", eta: "2026-10-30" })) as string;
  FORM.submitDocument(st, sup, id, item(id, "PROFORMA").key, pdf("pi"), "link", undefined, { number: "PI-1", currency: "USD", total: 9000 });
  return id;
};
const handOver = (id: string, keys?: string[]) => COMMANDS.handOver(st, sup, id, { name: "Ningbo Ocean Link Logistics", email: "ops@oceanlink.example", country: "CN" }, keys);
const handed = (id: string) => file(id).handedTo?.find((h) => h.from === "ningbo")?.to;
const handed2 = (id: string, from: string) => file(id).handedTo?.find((h) => h.from === from)?.to;

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); now = Date.parse(AT); setEnv({ fabricate: false, now: () => now }); st = seed(AT); });

describe("another company sending a party's documents for it", () => {
  it("the supplier hands its request over; the forwarder sends its documents for it, as the supplier's", () => {
    const id = open();
    handOver(id);
    const fwd = handed(id)!;
    expect(st.orgs[fwd].name.en).toBe("Ningbo Ocean Link Logistics");
    // the forwarder's request carries what the supplier owes; the supplier waits on it, and may take it back
    expect(req(id, fwd)?.keys).toEqual(expect.arrayContaining([item(id, "INV").key, item(id, "BL").key]));
    expect(planOf("ningbo", id)).toMatchObject({ tone: "wait", title: "Ningbo Ocean Link Logistics sends your documents for you" });
    expect(planOf(fwd, id)).toMatchObject({ tone: "do" });
    expect(planOf(fwd, id).title).toMatch(/^Send the .* for Ningbo Everbright Lighting$/);
    // sent by the forwarder, the invoice stays the supplier's: issued by it, sent for it
    const by = { org: fwd, person: Object.values(st.people).find((p) => p.org === fwd)!.id };
    FORM.submitDocument(st, by, id, item(id, "INV").key, pdf("inv"), "link", undefined, { number: "INV-1", currency: "USD", total: 9000 });
    const inv = st.docs[item(id, "INV").doc!];
    expect(inv).toMatchObject({ issuer: "ningbo", submittedBy: fwd, addedFor: "ningbo" });
    // not the proforma, nor anyone else's documents
    expect(() => FORM.submitDocument(st, by, id, item(id, "MANDATE").key, pdf("m"), "link")).toThrow(expect.objectContaining({ code: "not_yours" }));
  });

  it("the supplier takes the request back, and sends the rest itself", () => {
    const id = open();
    handOver(id);
    const fwd = handed(id)!;
    COMMANDS.takeBack(st, sup, id);
    expect(file(id).handedTo).toBeUndefined();
    expect(req(id, fwd)?.keys ?? []).not.toContain(item(id, "INV").key);
    // its link, opened again, says the documents were taken back (audit C2)
    expect(linkLive(file(id), st.requests.find((r) => r.shipment === id && r.to === fwd)!)).toBe("taken_back");
    expect(planOf("ningbo", id).tone).toBe("do");
    const by = { org: fwd, person: Object.values(st.people).find((p) => p.org === fwd)!.id };
    expect(() => FORM.submitDocument(st, by, id, item(id, "INV").key, pdf("inv"), "link")).toThrow(expect.objectContaining({ code: "not_yours" }));
    // the company it was handed to has nothing of its own to hand on
    expect(() => COMMANDS.handOver(st, by, id, "severput")).toThrow(expect.objectContaining({ code: "not_yours" }));
  });

  it("hands only the documents it chooses: the rest stay its own to send", () => {
    const id = open();
    handOver(id, [item(id, "INV").key]);
    const fwd = handed(id)!, by = { org: fwd, person: Object.values(st.people).find((p) => p.org === fwd)!.id };
    expect(req(id, fwd)?.keys).toEqual([item(id, "INV").key]);
    expect(() => FORM.submitDocument(st, by, id, item(id, "BL").key, pdf("bl"), "link")).toThrow(expect.objectContaining({ code: "not_yours" }));
    FORM.submitDocument(st, by, id, item(id, "INV").key, pdf("inv"), "link", undefined, { number: "INV-1" });
    expect(st.docs[item(id, "INV").doc!]).toMatchObject({ issuer: "ningbo", submittedBy: fwd, addedFor: "ningbo" });
    // the supplier sends the rest itself (its bill of lading)
    expect(planOf("ningbo", id).tone).toBe("do");
    // a document asked of it later stays its own: it handed only the invoice
    COMMANDS.askDocument(st, imp, id, "INSPECTION", "ningbo");
    expect(req(id, fwd)?.keys ?? []).not.toContain(item(id, "INSPECTION").key);
  });

  it("a document asked of it later goes to the company it handed all of them to", () => {
    const id = open();
    handOver(id);
    COMMANDS.askDocument(st, imp, id, "INSPECTION", "ningbo");
    expect(req(id, handed(id)!)?.keys).toContain(item(id, "INSPECTION").key);
  });

  it("never its own word or signature, never to the importer, and once", () => {
    const id = open();
    // the proforma (sent already) and the importer's signature on the broker's appointment are no one else's to send
    expect(() => handOver(id, [item(id, "MANDATE").key])).toThrow(expect.objectContaining({ code: "not_handable" }));
    // the importer adds what it receives outside Sila itself
    expect(() => COMMANDS.handOver(st, sup, id, "gorizont")).toThrow(expect.objectContaining({ code: "no_company" }));
    handOver(id);
    expect(() => COMMANDS.handOver(st, sup, id, "severput")).toThrow(expect.objectContaining({ code: "already_handed" }));
    // a bank never hands its acts over
    expect(() => COMMANDS.handOver(st, { org: "severny", person: Object.values(st.people).find((p) => p.org === "severny")!.id }, id, "severput")).toThrow(expect.objectContaining({ code: "not_yours" }));
  });

  it("the importer's side hands nothing over: its own documents are its signature, credit and payment", () => {
    const id = open({ incoterm: "FOB Ningbo" });
    expect(() => COMMANDS.handOver(st, imp, id, "severput")).toThrow(expect.objectContaining({ code: "not_yours" }));
    // nor does a party hand its documents to the importer's side, which adds what it receives outside Sila itself
    expect(() => COMMANDS.handOver(st, sup, id, "tpartner")).toThrow(expect.objectContaining({ code: "no_company" }));
  });

  it("the importer's forwarder hands its transport document to its agent at origin, which issues it for it", () => {
    const id = open({ incoterm: "FOB Ningbo", forwarder: "severput" });
    const fw = { org: "severput", person: Object.values(st.people).find((p) => p.org === "severput")!.id };
    COMMANDS.handOver(st, fw, id, { name: "Ningbo Harbour Agency", email: "docs@harbour.example", country: "CN" }, [item(id, "BL").key]);
    const ag = handed2(id, "severput")!, by = { org: ag, person: Object.values(st.people).find((p) => p.org === ag)!.id };
    expect(req(id, ag)?.keys).toEqual([item(id, "BL").key]);
    FORM.submitDocument(st, by, id, item(id, "BL").key, pdf("bl"), "link", { dates: { etd: "2026-10-10", eta: "2026-10-30" }, agent: "severput" }, { number: "WAF-HBL-1" });
    expect(st.docs[item(id, "BL").doc!]).toMatchObject({ issuer: "severput", submittedBy: ag, addedFor: "severput" });
    // the freight invoice stays the forwarder's to send
    expect(() => FORM.submitDocument(st, by, id, item(id, "FREIGHT").key, pdf("fr"), "link")).toThrow(expect.objectContaining({ code: "not_yours" }));
  });
});
