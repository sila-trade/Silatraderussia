import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { FORM } from "./form";
import { creditBank, docOf, isActionable } from "@core/engine";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { CUSTOMS, releasePlan, seesDoc, toRelease } from "@core/view";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { withProducts } from "./products";

// What the owner's walkthrough of a new import found (a letter of credit, a forwarder, a broker who accepts later):
// the next step is what can be done now, a broker who accepts takes what is the broker's, the importer's consent to
// share with customs holds until then, the bank is asked only for what a bank issues, a bill under a credit can be made
// out to the bank's order, and a document dated after today is refused.

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" }, deklarant = { org: "deklarant", person: "p-belov" };
const BANK = { name: "Severny Kapital Bank", email: "tf@severny.example", country: "RU" };
// milled rice from India, paid by a letter of credit: the food authority's and the agriculture authority's approvals
const RICE = { mode: "sea" as const, country: "IN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "FOB India", codes: ["1006302100"], payment: "lc" as const };
// live sheep from Australia, which need Rosselkhoznadzor's import permit before they ship
const SHEEP = { ...RICE, country: "AU", incoterm: "FOB Fremantle", codes: ["0104101000"] };
let st: State;
// the broker takes on the shipment its client asked it to clear
const take = (id: string) => { const s = st.shipments.find((x) => x.id === id)!; if (s.awaitingBroker && s.brokerAskedAt) COMMANDS.acceptShipment(st, { org: s.awaitingBroker, person: Object.values(st.people).find((p) => p.org === s.awaitingBroker && !p.left)!.id }, id); return id; };
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
/** A document from whoever owes it on the file (the packing list, the bill of lading). */
const put = (id: string, t: string) => {
  const it = file(id).checklist.find((i) => i.type === t)!;
  const by = it.owner === "ningbo" ? { org: "ningbo", person: "p-chen" } : { org: it.owner, person: Object.values(st.people).find((p) => p.org === it.owner && !p.left)!.id };
  FORM.submitDocument(st, by, id, it.key, { name: `${t}.pdf`, size: 1000 }, by.org === "ningbo" ? "link" : "member", undefined, { number: `${t}-1` });
};
const SAILS = { etd: "2026-10-10", eta: "2026-10-30" };

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
// (the agencies' own acts, built for when they act on Sila: env.ts agenciesAct; the MVP has them view only)
beforeEach(() => { resetEnv(); setEnv({ agenciesAct: true }); st = seed(AT); });

/** the supplier's proforma invoice, which the credit is applied for with (bank.ts creditWaitsForSale) */
const piIn = (id: string) => {
  const pi = st.shipments.find((x) => x.id === id)!.checklist.find((i) => i.type === "PROFORMA");
  if (pi && !pi.doc) FORM.submitDocument(st, { org: pi.owner, person: Object.values(st.people).find((p) => p.org === pi.owner)!.id }, id, pi.key, { name: "pi.pdf", size: 1000 }, "link");
};

describe("the walkthrough's file", () => {
  it("consent to share with customs, given as the file opens, holds until the broker accepts; Rosselkhoznadzor's permit stays the importer's", () => {
    expect(COMMANDS.appointBroker(st, imp, "deklarant", true)).toBe("requested");
    const id = take(COMMANDS.createShipment(st, imp, withProducts({ ...SHEEP, share: true, awaitingBroker: "deklarant" })) as string);
    const s = file(id);
    expect(s.customs).toMatchObject({ shared: false, shareOnAccept: true });
    // the appointment waits on the broker: the importer has nothing to send for it
    const approvals = s.checklist.filter((i) => i.type === "IMPPERMIT");
    expect(approvals.length).toBeGreaterThan(0);
    expect(approvals.every((i) => i.owner === "gorizont")).toBe(true);
    COMMANDS.acceptAppointment(st, deklarant, "gorizont");
    expect(file(id).customs).toMatchObject({ shared: true });
    expect(file(id).customs.shareOnAccept).toBeUndefined();
    // the import permit is the importer's own, applied for before the goods ship: the broker's acceptance doesn't move it
    expect(file(id).checklist.filter((i) => i.type === "IMPPERMIT").every((i) => i.owner === "gorizont")).toBe(true);
  });

  it("the arrival notice and the delivery order wait for the goods to be loaded while the arrival date isn't known", () => {
    const id = take(COMMANDS.createShipment(st, imp, withProducts({ ...RICE, share: false, broker: "tpartner" })) as string);
    const s = file(id);
    expect(s.eta).toBeUndefined();
    for (const t of ["ARRIVAL", "DO"]) {
      const it = s.checklist.find((i) => i.type === t);
      if (it) expect(isActionable(it, s, Date.parse(AT))).toBe(false);
    }
  });

  it("the bank is asked only for what a bank issues; under the credit, the eBL may be made out to the bank's order", () => {
    const id = take(COMMANDS.createShipment(st, imp, withProducts({ ...SHEEP, share: false, broker: "tpartner", forwarder: "severput", billKind: "ebl" })) as string);
    const s = file(id);
    const food = s.checklist.find((i) => i.type === "IMPPERMIT")!;
    const lc = s.checklist.find((i) => i.type === "LC")!;
    expect(() => COMMANDS.shareWithBank(st, imp, id, BANK, [], [food.key])).toThrow(expect.objectContaining({ code: "not_askable" }));
    piIn(id);
    COMMANDS.shareWithBank(st, imp, id, BANK, [], [lc.key]);
    const bank = Object.values(st.orgs).find((o) => o.kind === "bank" && o.email === BANK.email)!;
    FORM.submitDocument(st, { org: bank.id, person: `p-${bank.id}` }, id, lc.key, { name: "lc.pdf", size: 1000 }, "link");
    expect(creditBank(st, file(id))).toBe(bank.id);
    // a credit from a bank Sila confirmed reaches its beneficiary with the supplier's request: it ships and presents under it
    const lcDoc = file(id).checklist.find((i) => i.type === "LC")!.doc!;
    expect(seesDoc(st, file(id), "ningbo", lcDoc)).toBe(true);
    expect(st.requests.some((r) => r.shipment === id && r.to === "ningbo" && r.state === "open")).toBe(true);
    // the forwarder issues the eBL in Sila: to the bank's order, or the shipper's own order to be endorsed through the
    // banks, as the credit calls for; never to someone outside the file
    const fw = { org: "severput", person: Object.values(st.people).find((p) => p.org === "severput")!.id };
    COMMANDS.startBl(st, fw, id, "form");
    expect(file(id).bl?.consignee).toBe(bank.id);
    expect(() => COMMANDS.saveBl(st, fw, id, { consignee: "severput" })).toThrow(expect.objectContaining({ code: "bad_consignee" }));
    expect(() => COMMANDS.saveBl(st, fw, id, { consignee: "ningbo", toOrder: false })).toThrow(expect.objectContaining({ code: "shipper_to_order" }));
    COMMANDS.saveBl(st, fw, id, { consignee: "ningbo" });
    expect(file(id).bl).toMatchObject({ consignee: "ningbo", toOrder: true });
    COMMANDS.saveBl(st, fw, id, { consignee: "gorizont" });
    COMMANDS.saveBl(st, fw, id, { consignee: bank.id });
    expect(file(id).bl?.consignee).toBe(bank.id);
  });

  it("each release goes to the parties its documents are for: the credit never to customs; the agencies get the trade documents", () => {
    // (agencies on Sila: a later stage, off in the MVP)
    setEnv({ agencies: true, afterFiling: true });
    const id = take(COMMANDS.createShipment(st, imp, withProducts({ ...RICE, ...SAILS, share: false, broker: "tpartner", forwarder: "severput" })) as string);
    const lc = file(id).checklist.find((i) => i.type === "LC")!, inv = file(id).checklist.find((i) => i.type === "INV")!;
    piIn(id);
    COMMANDS.shareWithBank(st, imp, id, BANK, [], [lc.key]);
    const bank = Object.values(st.orgs).find((o) => o.kind === "bank" && o.email === BANK.email)!;
    FORM.submitDocument(st, { org: bank.id, person: `p-${bank.id}` }, id, lc.key, { name: "lc.pdf", size: 1000 }, "link");
    FORM.submitDocument(st, { org: "ningbo", person: "p-chen" }, id, inv.key, { name: "inv.pdf", size: 1000 }, "link");
    // the packing list, and the goods shipped: the post and Rosselkhoznadzor both get the file
    put(id, "PL"); put(id, "BL");
    COMMANDS.setShared(st, imp, id, true);
    const s = file(id), to = (t: string) => toRelease(st, s).find((r) => st.docs[r.doc].type === t)?.to ?? [];
    expect(to("LC")).not.toContain(CUSTOMS);
    expect(to("LC")).not.toContain("rsn");
    // (the broker has it as it came in: the owner, 21 December 2026, R2-43)
    expect(to("INV")).toEqual(expect.arrayContaining([CUSTOMS, "rsn"]));
    expect(to("INV")).not.toContain("tpartner");
    // one signature sends each document to the parties that use it, and nothing of it is left to send
    const p = releasePlan(st, s)!;
    for (const x of p.plan) expect([...x.to].sort()).toEqual([...toRelease(st, s).find((r) => r.doc === x.doc)!.to].sort());
    COMMANDS.releaseDocuments(st, imp, id, p.to, p.docs, p.plan);
    expect(releasePlan(st, file(id))?.docs.some((d) => p.docs.includes(d)) ?? false).toBe(false);
  });

  it("a certificate sent again in answer to an agency's question is the one the checks read", () => {
    // (agencies on Sila: a later stage, off in the MVP)
    setEnv({ agencies: true, afterFiling: true });
    const id = take(COMMANDS.createShipment(st, imp, withProducts({ ...RICE, ...SAILS, share: true, broker: "tpartner", payment: "open" })) as string);
    const pc = file(id).checklist.find((i) => i.type === "PHYTO")!;
    FORM.submitDocument(st, { org: "ningbo", person: "p-chen" }, id, file(id).checklist.find((i) => i.type === "INV")!.key, { name: "inv.pdf", size: 1000 }, "link", undefined, { number: "INV-1" });
    FORM.submitDocument(st, { org: "ningbo", person: "p-chen" }, id, pc.key, { name: "pc.pdf", size: 1000 }, "link", undefined, { number: "PC-1", date: "2026-09-28" });
    const first = docOf(st, file(id), "PHYTO")!;
    // sent on: the goods shipped, the file reaches Rosselkhoznadzor with the invoice and the certificate
    if (file(id).checklist.some((i) => i.type === "PL")) put(id, "PL");
    put(id, "BL");
    COMMANDS.setDistribution(st, imp, id, true);
    COMMANDS.askQuestion(st, { org: "rsn", person: Object.values(st.people).find((p) => p.org === "rsn")!.id }, id, { en: "Not entered in FGIS Argus", ru: "Не внесен во ФГИС «Аргус»" }, "PHYTO");
    const q = file(id).checklist.find((i) => i.question && i.type === "PHYTO")!;
    COMMANDS.passOn(st, imp, id, [q.key]);
    FORM.submitDocument(st, { org: "ningbo", person: "p-chen" }, id, q.key, { name: "pc2.pdf", size: 1000 }, "link", undefined, { number: "PC-2", date: "2026-09-28" });
    const now = docOf(st, file(id), "PHYTO")!;
    expect(now.id).not.toBe(first.id);
    expect(now.number).toBe("PC-2");
  });

  it("a document dated after today is refused", () => {
    const id = take(COMMANDS.createShipment(st, imp, withProducts({ ...RICE, share: false, broker: "tpartner", payment: "open" })) as string);
    setEnv({ fabricate: false });
    const inv = file(id).checklist.find((i) => i.type === "INV")!;
    const ahead = new Date(Date.now() + 3 * 864e5).toISOString().slice(0, 10);
    expect(() => FORM.submitDocument(st, { org: "ningbo", person: Object.values(st.people).find((p) => p.org === "ningbo")!.id }, id, inv.key,
      { name: "inv.pdf", size: 1000, sha256: "a".repeat(64) }, "link", undefined, { number: "INV-1", date: ahead }))
      .toThrow(expect.objectContaining({ code: "dated_ahead" }));
  });
});
