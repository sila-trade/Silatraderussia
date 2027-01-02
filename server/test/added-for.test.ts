import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { acceptRulebook } from "@core/parties";
import { COMMANDS } from "@core/actions";
import { FORM } from "./form";
import { resetEnv, setEnv } from "@core/env";
import { correctable, submitWhy } from "@core/plan";
import { addsFor } from "@core/procedure";
import { seed } from "@core/seed";
import { orderAwaited } from "@core/stage";
import type { Doc, State } from "@core/types";
import { seesDoc } from "@core/view";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { withProducts } from "./products";

// A party in the chain that won't use its link or register (the owner's call of 13 October): the importer, or its
// broker, adds that party's document as it had it outside Sila. It is recorded as added for that party, signed by
// whoever added it, and the checks say it isn't signed by its issuer. An eBL with no shipping agent on the file is
// surrendered to the line that issued it.

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" };
const supplier = { org: "ningbo", person: "p-chen" };
const OPEN = { mode: "sea" as const, country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CFR Saint Petersburg", codes: ["9403301100"], payment: "open" as const };
let st: State;
// the broker takes on the shipment its client asked it to clear
const take = (id: string) => { const s = st.shipments.find((x) => x.id === id)!; if (s.awaitingBroker && s.brokerAskedAt) COMMANDS.acceptShipment(st, { org: s.awaitingBroker, person: Object.values(st.people).find((p) => p.org === s.awaitingBroker && !p.left)!.id }, id); return id; };
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const brokerOf = (id: string) => ({ org: file(id).broker!, person: Object.values(st.people).find((p) => p.org === file(id).broker)!.id });

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); st = seed(AT); });

describe("a document added for a party that won't use its link", () => {
  it("a supplier named without its e-mail is sent nothing: no order, no request, no mail; its documents are added for it", () => {
    const sup = COMMANDS.inviteOrg(st, imp, "Dalnie Postavki Ltd", "TR", "") as string;
    const mails = st.mails.length;
    const id = take(COMMANDS.createShipment(st, imp, withProducts({ ...OPEN, exporter: sup, share: false, broker: "tpartner" })) as string);
    expect(file(id).supplierOff).toBe(true);
    // (the deal is behind the file: no order is awaited, no proforma asked on open account, and its papers are the opener's)
    expect(file(id).checklist.some((i) => i.type === "PROFORMA")).toBe(false);
    expect(orderAwaited(file(id))).toBe(false);
    expect(st.requests.filter((r) => r.shipment === id && r.to === sup)).toEqual([]);
    expect(st.mails.slice(0, st.mails.length - mails).filter((m) => m.to === sup)).toEqual([]);
    const inv = file(id).checklist.find((i) => i.type === "INV")!;
    expect(addsFor(st, file(id), imp, inv)).toBe(true);
    FORM.submitDocument(st, imp, id, inv.key, { name: "inv.pdf", size: 1000 }, "member", undefined, { number: "DP-INV-1" });
    expect(st.docs[file(id).checklist.find((i) => i.key === inv.key)!.doc!]).toMatchObject({ issuer: sup, addedFor: sup });
    // its address given later: still no order goes to it
    COMMANDS.changeEmail(st, imp, sup, "sales@dalnie.example");
    expect(st.mails.filter((m) => m.to === sup && m.kind === "order")).toEqual([]);
    // a letter of credit is opened against the supplier's signed proforma: it is named by its e-mail (decision c49)
    const other = COMMANDS.inviteOrg(st, imp, "Bez Pochty Ltd", "TR", "") as string;
    expect(() => COMMANDS.createShipment(st, imp, withProducts({ ...OPEN, exporter: other, payment: "lc", share: false, broker: "tpartner" }))).toThrow(/e-mail/);
    // (a forwarder books on its link: it always has one)
    expect(() => COMMANDS.inviteOrg(st, imp, "Bez Pochty Freight", "RU", "", "forwarder")).toThrow();
  });
  it("is added by the importer as received outside Sila: issued by the supplier, unsigned by it, and the checks say so", () => {
    const id = take(COMMANDS.createShipment(st, imp, withProducts({ ...OPEN, share: false, broker: "tpartner" })) as string);
    const inv = file(id).checklist.find((i) => i.type === "INV")!;
    expect(inv.owner).toBe("ningbo");
    expect(addsFor(st, file(id), imp, inv)).toBe(true);
    FORM.submitDocument(st, imp, id, inv.key, { name: "inv.pdf", size: 1000 }, "member", undefined, { number: "NB-INV-77" });
    const d = st.docs[file(id).checklist.find((i) => i.key === inv.key)!.doc!];
    expect(d).toMatchObject({ submittedBy: "gorizont", issuer: "ningbo", addedFor: "ningbo" });
    expect(file(id).events.some((e) => /received outside Sila, added and signed by/.test(e.action.en))).toBe(true);
    const check = file(id).checks.find((c) => c.key === "issuer")!;
    expect(check.state).toBe("warn");
    expect(check.detail.en).toMatch(/received outside Sila and added by Gorizont Trade for .*not signed by its issuer/);
    // the supplier sees on its link that its invoice is in, added for it
    expect(seesDoc(st, file(id), "ningbo", d.id)).toBe(true);
  });

  it("is the importer's or its broker's to add, never another link party's, and never an eBL or the appointment", () => {
    const id = take(COMMANDS.createShipment(st, imp, withProducts({ ...OPEN, share: false, broker: "tpartner", forwarder: "severput", incoterm: "FOB China" })) as string);
    const s = file(id);
    const inv = s.checklist.find((i) => i.type === "INV")!;
    const fwd = { org: "severput", person: Object.values(st.people).find((p) => p.org === "severput")!.id };
    expect(addsFor(st, s, brokerOf(id), inv)).toBe(true);
    expect(addsFor(st, s, fwd, inv)).toBe(false);
    expect(() => FORM.submitDocument(st, fwd, id, inv.key, { name: "inv.pdf", size: 1000 }, "link", undefined, { number: "X" })).toThrow(expect.objectContaining({ code: "not_yours" }));
    expect(addsFor(st, s, imp, { ...inv, type: "EBL" })).toBe(false);
    expect(addsFor(st, s, imp, { ...inv, type: "MANDATE" })).toBe(false);
    // the importer's own item is just its own
    const own = s.checklist.find((i) => i.owner === "gorizont");
    if (own) expect(addsFor(st, s, imp, own)).toBe(false);
  });

  it("an eBL is issued in Sila only: on an eBL file the bill of lading isn't offered to add for the supplier", () => {
    const id = take(COMMANDS.createShipment(st, imp, withProducts({ ...OPEN, billKind: "ebl", share: false, broker: "tpartner" })) as string);
    const s = file(id), bl = s.checklist.find((i) => i.type === "BL")!;
    expect(bl.owner).toBe("ningbo");
    for (const a of [imp, brokerOf(id)]) {
      expect(addsFor(st, s, a, bl)).toBe(false);
      expect(() => FORM.submitDocument(st, a, id, bl.key, { name: "bl.pdf", size: 1000 }, "member", undefined, { number: "X" })).toThrow();
    }
    // the supplier is told why on its link: the line it names issues it
    expect(submitWhy(st, s, supplier, bl)?.en).toMatch(/eBL is issued in Sila/);
  });
});

describe("a document its sender corrects of its own accord", () => {
  const send = (id: string, a: typeof imp, type: string, number: string) => {
    const it = file(id).checklist.find((i) => i.type === type)!;
    FORM.submitDocument(st, a, id, it.key, { name: `${number}.pdf`, size: 1000 }, a.org === "gorizont" ? "member" : "link", undefined, { number });
    return file(id).checklist.find((i) => i.key === it.key)!;
  };

  it("sends a corrected version while the document can still change: the earlier one stays on the record", () => {
    const id = take(COMMANDS.createShipment(st, imp, withProducts({ ...OPEN, share: false, broker: "tpartner" })) as string);
    send(id, supplier, "PROFORMA", "NB-PI-1");
    // (the invoice first: it gives no packages or weights, so the packing list is asked, графы 31, 35 и 38 ДТ, Решение
    // КТС № 257)
    send(id, supplier, "INV", "NB-INV-1");
    const first = send(id, supplier, "PL", "NB-PL-1");
    expect(correctable(st, file(id), supplier, first)).toBe(true);
    const was = first.doc!;
    const now = send(id, supplier, "PL", "NB-PL-2");
    expect(st.docs[now.doc!]).toMatchObject({ number: "NB-PL-2", version: 2, supersedes: was });
    expect(st.docs[was].number).toBe("NB-PL-1");
    // another party's document isn't its to correct
    expect(correctable(st, file(id), imp, now)).toBe(false);
  });

  it("the importer corrects what it added for the supplier, never what the supplier sent itself", () => {
    const id = take(COMMANDS.createShipment(st, imp, withProducts({ ...OPEN, share: false, broker: "tpartner" })) as string);
    send(id, supplier, "INV", "NB-INV-1");
    const added = send(id, imp, "PL", "NB-PL-1");
    expect(correctable(st, file(id), imp, added)).toBe(true);
    send(id, supplier, "PL", "NB-PL-2");
    const theirs = file(id).checklist.find((i) => i.key === added.key)!;
    expect(correctable(st, file(id), imp, theirs)).toBe(false);
    expect(correctable(st, file(id), supplier, theirs)).toBe(true);
  });

  it("not once it has left the file: in a bank's set, on a filed declaration, or a bill whose originals are out", () => {
    const id = take(COMMANDS.createShipment(st, imp, withProducts({ ...OPEN, share: false, broker: "tpartner" })) as string);
    send(id, supplier, "INV", "NB-INV-1");
    const pl = send(id, supplier, "PL", "NB-PL-1");
    const s = file(id);
    s.declaration = { ...s.declaration, state: "filed" };
    expect(correctable(st, s, supplier, pl)).toBe(false);
    s.declaration = { ...s.declaration, state: "not_ready" };
    st.bankSets = [{ id: "set-1", shipment: id, org: "ningbo", by: "p-chen", at: AT, docs: [pl.doc!], terms: [] }];
    expect(correctable(st, s, supplier, pl)).toBe(false);
    st.bankSets = [];
    expect(correctable(st, s, supplier, pl)).toBe(true);
    s.originalsSent = { by: "p-chen", at: AT };
    expect(correctable(st, s, supplier, pl)).toBe(true);
    const bl = { ...pl, type: "BL" as const };
    expect(correctable(st, s, supplier, bl)).toBe(false);
  });
});

describe("an eBL with no shipping agent on the file", () => {
  it("is surrendered to the line that issued it", () => {
    const FILE = "SF-26-0415";
    const f = st.shipments.find((x) => x.id === FILE)!;
    for (const o of ["kap", "siam", "pearl"]) acceptRulebook(st.orgs[o], "test", AT);
    const base = st.docs[f.checklist.find((i) => i.type === "BL")!.doc!];
    const doc: Doc = { ...base, id: "d-ebl-x", type: "EBL", number: "PGL-EBL-X" };
    doc.ebl = { carrier: "pearl", form: "to_order", state: "active", holder: "kap", platform: { en: "Sila" }, steps: [{ at: AT, kind: "issued", by: "pearl", to: "kap" }] };
    st.docs[doc.id] = doc; f.docs.push(doc.id);
    f.agent = undefined;
    // the real product, where no demo agent stands in
    setEnv({ fabricate: false });
    COMMANDS.surrenderEbl(st, { org: "kap", person: "p-kap" }, FILE, doc.id);
    expect(st.docs[doc.id].ebl).toMatchObject({ state: "surrendering", holder: "kap", ask: { why: "delivery", to: "pearl" } });
    COMMANDS.answerSurrender(st, { org: "pearl", person: "p-pearl" }, FILE, doc.id, true);
    expect(st.docs[doc.id].ebl).toMatchObject({ state: "surrendered", holder: "pearl" });
  });

  it("goes to the file's shipping agent once it is on Sila, and to the line while it isn't", () => {
    const FILE = "SF-26-0415";
    const f = st.shipments.find((x) => x.id === FILE)!;
    for (const o of ["kap", "siam", "pearl"]) acceptRulebook(st.orgs[o], "test", AT);
    const base = st.docs[f.checklist.find((i) => i.type === "BL")!.doc!];
    const doc: Doc = { ...base, id: "d-ebl-y", type: "EBL", number: "PGL-EBL-Y" };
    doc.ebl = { carrier: "pearl", form: "to_order", state: "active", holder: "kap", platform: { en: "Sila" }, steps: [{ at: AT, kind: "issued", by: "pearl", to: "kap" }] };
    st.docs[doc.id] = doc; f.docs.push(doc.id);
    // an agent named by e-mail, working from its link: not on Sila yet
    st.orgs["gga"] = { ...st.orgs.gma, id: "gga", member: false };
    f.agent = "gga";
    setEnv({ fabricate: false });
    COMMANDS.surrenderEbl(st, { org: "kap", person: "p-kap" }, FILE, doc.id);
    expect(st.docs[doc.id].ebl).toMatchObject({ state: "surrendering", ask: { to: "pearl" } });
    COMMANDS.answerSurrender(st, { org: "pearl", person: "p-pearl" }, FILE, doc.id, false, "Freight unpaid");
    expect(st.docs[doc.id].ebl).toMatchObject({ state: "active", holder: "kap" });
    // registered: the importer surrenders it to the agent, which issues the delivery order on it
    st.orgs.gga.member = true;
    COMMANDS.surrenderEbl(st, { org: "kap", person: "p-kap" }, FILE, doc.id);
    expect(st.docs[doc.id].ebl).toMatchObject({ state: "surrendering", ask: { to: "gga" } });
    st.people["p-gga"] = { ...st.people["p-gma"], id: "p-gga", org: "gga" };
    COMMANDS.answerSurrender(st, { org: "gga", person: "p-gga" }, FILE, doc.id, true);
    expect(st.docs[doc.id].ebl).toMatchObject({ state: "surrendered", holder: "gga" });
  });
});
