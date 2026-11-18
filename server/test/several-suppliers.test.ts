import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS, type NewShipment } from "@core/actions";
import { FORM } from "./form";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import type { Line, State } from "@core/types";
import { seesDoc, viewFor } from "@core/view";
import { planFor } from "@core/plan";
import { askableOf, handTargets, messageable, senderChoosable, sendRecipients, shareTargets } from "@core/policy";
import { goodToAdd, isOverdue } from "@core/engine";
import { originalsFor, originalsOwed, originalsSentBy } from "@core/originals";
import { releasedDocWords } from "@core/link-words";
import { contactsOf } from "@core/inbox";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// Several suppliers in one shipment (docs/build/READY-PLAN.md step 5): goods bought from more than one supplier and
// loaded together. Each other supplier joins the file through its own invoice and packing list (and certificate of
// origin), from its own link; the importer says which supplier sends a certificate; each is paid between it and the
// importer, so a file under a credit or a collection keeps its one supplier.

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gulf", person: "p-fatima" }, sup = { org: "ningbo", person: "p-chen" };
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const item = (id: string, t: string, part?: number) => file(id).checklist.find((i) => i.type === t && (i.part ?? 1) === (part ?? 1) && !i.question)!;
const pdf = (n: string) => ({ name: `${n}.pdf`, size: 1000, sha256: n.split("").map((c) => c.charCodeAt(0).toString(16)).join("").padEnd(64, "0").slice(0, 64) });
const req = (id: string, org: string) => st.requests.find((r) => r.shipment === id && r.to === org && r.state === "open");
const as = (org: string) => ({ org, person: Object.values(st.people).find((p) => p.org === org)!.id });
const code = (f: () => unknown) => { try { f(); return "none"; } catch (e) { return (e as { code?: string }).code; } };
const open = (more: Partial<NewShipment> = {}) => {
  const id = COMMANDS.createShipment(st, imp, { mode: "sea", country: "CN", post: "shuwaikh", exporter: "ningbo", currency: "USD", incoterm: "FOB Ningbo",
    codes: ["940542000000"], share: true, broker: "mirqab", payment: "open", billKind: "paper", etd: "2026-10-10", eta: "2026-10-30", ...more } as NewShipment) as string;
  if (file(id).checklist.some((i) => i.type === "PROFORMA")) FORM.submitDocument(st, sup, id, item(id, "PROFORMA").key, pdf("pi"), "link", undefined, { number: "PI-1", currency: "USD", total: 9000 });
  return id;
};
const second = (id: string) => COMMANDS.addInvoice(st, imp, id, { name: "Yiwu Sunrise Toys Co., Ltd.", email: "sales@sunrise-toys.example", country: "CN" });
const other = (id: string) => file(id).suppliers![0];
const words = { L: (b: { en: string }) => b.en, lang: "en" as const, tx: (en: string) => en };
function planOf(id: string, org: string) {
  const v = viewFor(st, org), s = v.shipments.find((x) => x.id === id)!, o = v.orgs[org];
  const p = Object.values(v.people).find((x) => x.org === org)!;
  const me = { ws: "trade", org: o, person: p, actor: { org, person: p.id }, admin: true, licensed: true, st: v } as unknown as Parameters<typeof planFor>[1];
  return planFor(s, me, Date.parse(AT), words as never);
}

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, now: () => Date.parse(AT) }); st = seed(AT); });

describe("several suppliers in one shipment", () => {
  it("another supplier joins through its own invoice, asked of it from its own link; its packing list follows that invoice", () => {
    const id = open();
    second(id);
    const b = other(id);
    expect(st.orgs[b].name.en).toBe("Yiwu Sunrise Toys Co., Ltd.");
    expect(item(id, "INV", 2).owner).toBe(b);
    expect(req(id, b)?.keys).toEqual([item(id, "INV", 2).key]);
    expect([...st.notices.filter((n) => n.org === b).map((n) => n.title.en), ...st.mails.filter((m) => m.to === b).map((m) => m.subject.en)].some((x) => /needs your commercial invoice/.test(x))).toBe(true);
    // what it sends is its own, and its prices stay between it and the importer
    FORM.submitDocument(st, as(b), id, item(id, "INV", 2).key, pdf("inv2"), "link", undefined, { number: "SR-INV-1", currency: "USD", total: 4000 });
    const inv2 = item(id, "INV", 2).doc!;
    expect(st.docs[inv2].submittedBy).toBe(b);
    expect(seesDoc(st, file(id), "ningbo", inv2)).toBe(false);
    FORM.submitDocument(st, sup, id, item(id, "INV").key, pdf("inv1"), "link", undefined, { number: "NE-INV-1", currency: "USD", total: 9000 });
    expect(seesDoc(st, file(id), b, item(id, "INV").doc!)).toBe(false);
    // it can't send the first supplier's documents
    expect(code(() => FORM.submitDocument(st, as(b), id, item(id, "PL").key, pdf("pl1"), "link"))).toBe("not_yours");
  });

  it("both suppliers' invoices in: the importer sends the commercial invoices on, named once", () => {
    const id = open({ share: false });
    const f = file(id);
    if (f.awaitingBroker && f.brokerAskedAt) COMMANDS.acceptShipment(st, as(f.awaitingBroker), id);
    COMMANDS.appointBroker(st, imp, file(id).broker!, true, id);
    second(id);
    const b = other(id);
    // (each read as a clean invoice would be)
    setEnv({ fabricate: true });
    FORM.submitDocument(st, sup, id, item(id, "INV").key, pdf("inv1"), "link");
    FORM.submitDocument(st, as(b), id, item(id, "INV", 2).key, pdf("inv2"), "link");
    // (each fabricated invoice carries all the file's lines, so the two together fail the line count: the checks are
    // the engine's tests, this one reads the card)
    for (const i of file(id).checklist.filter((x) => x.type === "INV")) { i.state = "checked"; i.reason = undefined; }
    const p = planOf(id, "gulf");
    expect(p.title).toMatch(/^Send the commercial invoices to /);
    expect(p.body).toMatch(/^The commercial invoices from Ningbo Everbright Lighting and Yiwu Sunrise Toys Co\., Ltd\. are in\./);
    expect(p.title + p.body).not.toMatch(/invoice and commercial invoice/);
  });

  it("each supplier's packing list is read against its own invoice's goods, and goes back alone when it differs", () => {
    const id = open();
    second(id);
    const b = other(id);
    const inv = (hs: string, desc: string) => ({ currency: "USD", incoterm: "FOB Ningbo", total: 1000, lines: [{ hs, desc: { en: desc, ar: desc }, qty: 100, unit: "PCE", unitPrice: 10, value: 1000 }] as Line[] });
    FORM.submitDocument(st, sup, id, item(id, "INV").key, pdf("inv1"), "link", undefined, { number: "NE-INV-1", ...inv("940542000000", "LED lamps") });
    FORM.submitDocument(st, as(b), id, item(id, "INV", 2).key, pdf("inv2"), "link", undefined, { number: "SR-INV-1", ...inv("841451100001", "Table fans") });
    expect(file(id).lines.map((l) => l.hs)).toEqual(["940542000000", "841451100001"]);
    // the second supplier reads its own goods on the file, never the first's
    const seen = viewFor(st, b).shipments.find((x) => x.id === id)!;
    expect(seen.lines.map((l) => l.hs)).toEqual(["841451100001"]);
    expect(seen.goods.en).toMatch(/fan/i);
    // (packing lists seldom print a code: each line takes its own invoice's)
    const pl = (desc: string, hs?: string) => ({ packages: 10, grossKg: 100, lines: [{ desc: { en: desc, ar: desc }, packages: 10, netKg: 90, grossKg: 100, ...(hs ? { hs } : {}) }] as Line[] });
    FORM.submitDocument(st, sup, id, item(id, "PL").key, pdf("pl1"), "link", undefined, { number: "NE-PL-1", ...pl("LED lamps") });
    FORM.submitDocument(st, as(b), id, item(id, "PL", 2).key, pdf("pl2"), "link", undefined, { number: "SR-PL-1", ...pl("Table fans") });
    expect(st.docs[item(id, "PL", 2).doc!].lines?.[0].hs).toBe("841451100001");
    expect([item(id, "PL").state, item(id, "PL", 2).state]).toEqual(["checked", "checked"]);
    // one that prints another heading is flagged, naming its own supplier's packing list, and goes back to nobody: the
    // classification is the importer's and its broker's (the owner, 8 November)
    FORM.submitDocument(st, as(b), id, item(id, "PL", 2).key, pdf("pl2b"), "link", undefined, { number: "SR-PL-1", ...pl("Table fans", "841459") });
    expect([item(id, "PL").state, item(id, "PL", 2).state]).toEqual(["checked", "checked"]);
    const c = file(id).checks.find((x) => x.key === "declared")!;
    expect(c).toMatchObject({ state: "warn", detail: { en: expect.stringMatching(/HS 841451 on the file, 841459 on the packing list/) } });
    expect(c.docs).toEqual([item(id, "PL", 2).doc]);
  });

  it("under a credit or a collection the file keeps its one supplier", () => {
    const lc = open({ payment: "lc" });
    expect(code(() => second(lc))).toBe("not_now");
    const dp = open({ payment: "cad", collection: "dp" } as Partial<NewShipment>);
    expect(code(() => second(dp))).toBe("not_now");
    // nor does the supplier add another supplier
    const id = open();
    expect(code(() => COMMANDS.addInvoice(st, sup, id, "gulf"))).toBe("not_now");
  });

  it("paid in advance, the other supplier is asked at once: its payment is between it and the importer", () => {
    const id = open({ payment: "advance" });
    second(id);
    expect(req(id, other(id))?.keys).toContain(item(id, "INV", 2).key);
  });

  it("the importer says which supplier sends a certificate", () => {
    // biscuits, which need a health certificate from their maker
    const id = open({ codes: ["190531000000"] });
    second(id);
    const b = other(id);
    const cert = file(id).checklist.find((i) => i.owner === "ningbo" && senderChoosable(file(id), i));
    expect(cert).toBeTruthy();
    COMMANDS.chooseSender(st, imp, id, cert!.key, b);
    expect(file(id).checklist.find((i) => i.key === cert!.key)!.owner).toBe(b);
    expect(req(id, b)?.keys).toContain(cert!.key);
    expect(req(id, "ningbo")?.keys ?? []).not.toContain(cert!.key);
    expect(code(() => FORM.submitDocument(st, sup, id, cert!.key, pdf("c"), "link"))).toBe("not_yours");
    // an invoice's own papers stay with its supplier, and only the importer's side chooses
    expect(code(() => COMMANDS.chooseSender(st, imp, id, item(id, "INV").key, b))).toBe("not_choosable");
    // nor what covers the whole shipment
    expect(code(() => COMMANDS.chooseSender(st, imp, id, item(id, "BL").key, b))).toBe("not_choosable");
    expect(code(() => COMMANDS.chooseSender(st, sup, id, cert!.key, "ningbo"))).toBe("not_yours");
  });

  it("the other supplier sends the original certificates it sent itself, once the goods are shipped; the bills stay the file's", () => {
    // biscuits, whose health certificate travels as an original: the importer has the other supplier send it
    const id = open({ codes: ["190531000000"] });
    second(id);
    const b = other(id), cert = file(id).checklist.find((i) => i.owner === "ningbo" && i.type === "HEALTH")!;
    COMMANDS.chooseSender(st, imp, id, cert.key, b);
    // nothing of its own on paper yet: nothing for it to send
    expect(originalsOwed(st, file(id), b)).toBeUndefined();
    FORM.submitDocument(st, as(b), id, cert.key, pdf("hc"), "link", undefined, { number: "HC-1", validUntil: "2027-10-01", verifyRef: "V-1" });
    // its certificate is in, but the goods haven't shipped: it waits for the transport document
    expect(originalsOwed(st, file(id), b)).toBeUndefined();
    FORM.submitDocument(st, sup, id, item(id, "BL").key, pdf("bl"), "link", undefined, { number: "BL-1" });
    expect(originalsOwed(st, file(id), b)).toEqual({ bills: false, certs: ["HEALTH"], how: "courier", to: "gulf", from: b });
    expect(originalsFor(st, file(id), b)?.certs).toEqual(["HEALTH"]);
    // the file's own sender keeps the bills, without the other supplier's certificate
    expect(originalsOwed(st, file(id))?.certs ?? []).not.toContain("HEALTH");
    expect(originalsSentBy(file(id), b)).toBeUndefined();
    COMMANDS.sendOriginals(st, as(b), id, "DHL", "DHL-1");
    expect(originalsSentBy(file(id), b)?.courier).toBe("DHL");
    expect(originalsSentBy(file(id), "ningbo")).toBeUndefined();
    // by road its certificates travel with the truck
    expect(originalsOwed(st, { ...file(id), mode: "land" }, b)?.how).toBe("truck");
  });

  it("another supplier asked once the goods have shipped: nothing it is asked for is due before the day it was asked (audit C2)", () => {
    const id = open();
    // (a week after the ship date, the first supplier's invoice not in: rightly late)
    const later = "2026-10-17T09:00:00.000Z";
    setEnv({ now: () => Date.parse(later) });
    expect(isOverdue(item(id, "INV"), Date.parse(later))).toBe(true);
    // ceiling fans, which call for a Gulf type-examination certificate from their supplier
    COMMANDS.addInvoice(st, imp, id, { name: "Foshan Ever-Breeze Electrical Co., Ltd.", email: "sales@ever-breeze.example", country: "CN" }, ["841451100005"]);
    const b = other(id);
    const asked = file(id).checklist.filter((i) => i.owner === b);
    expect(asked.map((i) => i.type)).toEqual(expect.arrayContaining(["INV", "GTEC"]));
    for (const i of asked) expect([i.type, isOverdue(i, Date.parse(later))]).toEqual([i.type, false]);
    // and stays so when the dates move
    COMMANDS.updateDates(st, imp, id, undefined, "2026-11-02");
    for (const i of file(id).checklist.filter((x) => x.owner === b)) expect([i.type, isOverdue(i, Date.parse(later))]).toEqual([i.type, false]);
    expect(isOverdue(item(id, "INV"), Date.parse(later))).toBe(true);
    // a certificate the first supplier was late with, moved to the other: due from the day it is asked of it
    setEnv({ now: () => Date.parse(AT) });
    const bis = open({ codes: ["190531000000"] });
    setEnv({ now: () => Date.parse(later) });
    second(bis);
    const late = file(bis).checklist.find((i) => i.owner === "ningbo" && senderChoosable(file(bis), i))!;
    expect(late && isOverdue(late, Date.parse(later))).toBe(true);
    COMMANDS.chooseSender(st, imp, bis, late.key, other(bis));
    expect(isOverdue(file(bis).checklist.find((i) => i.key === late.key)!, Date.parse(later))).toBe(false);
    // and a document added to the list once the goods have shipped (the KUCAS report on lights): due from that day
    const kucas = goodToAdd(st, file(id)).find((r) => r.type === "KTIR")!;
    COMMANDS.askOptional(st, imp, id, kucas.id);
    expect(isOverdue(item(id, "KTIR"), Date.parse(later))).toBe(false);
  });

  it("suppliers on one file are strangers: neither sees the other's documents, rows, name or steps, nor the bill; they don't become partners (owner, 9 Nov)", () => {
    const id = open();
    second(id);
    const b = other(id);
    FORM.submitDocument(st, sup, id, item(id, "INV").key, pdf("inv1"), "link", undefined, { number: "NE-INV-1", currency: "USD", total: 9000 });
    FORM.submitDocument(st, sup, id, item(id, "BL").key, pdf("bl1"), "link", undefined, { number: "NBO-BL-1" });
    FORM.submitDocument(st, as(b), id, item(id, "INV", 2).key, pdf("inv2"), "link", undefined, { number: "SR-INV-1", currency: "USD", total: 4000 });
    const names = (o: string) => [st.orgs[o].name.en, st.orgs[o].short.en];
    const seenBy = (org: string) => viewFor(st, org).shipments.find((x) => x.id === id)!;
    // the further supplier: none of the first's documents (the bill names it as shipper), rows, requests or steps
    const vb = seenBy(b);
    expect(vb.docs).toEqual([item(id, "INV", 2).doc]);
    expect(seesDoc(st, file(id), b, item(id, "BL").doc!)).toBe(false);
    expect(vb.checklist.filter((i) => i.owner === "ningbo")).toEqual([]);
    expect([vb.exporter, vb.suppliers]).toEqual(["", [b]]);
    expect(vb.events.filter((e) => names("ningbo").some((n) => e.action.en.includes(n)))).toEqual([]);
    expect(viewFor(st, b).requests.filter((r) => r.shipment === id && r.to === "ningbo")).toEqual([]);
    // the first supplier: nothing of the further one's
    const va = seenBy("ningbo");
    expect(va.docs).not.toContain(item(id, "INV", 2).doc);
    expect([va.checklist.filter((i) => i.owner === b), va.suppliers]).toEqual([[], undefined]);
    expect(va.events.filter((e) => names(b).some((n) => e.action.en.includes(n)))).toEqual([]);
    // the importer's side sees both
    expect(seenBy("gulf").suppliers).toEqual([b]);
    // and the two never become each other's partners
    expect([st.orgs.ningbo.partners ?? [], st.orgs[b].partners ?? []].map((x) => x.includes(b) || x.includes("ningbo"))).toEqual([false, false]);
    expect(st.orgs[b].partners ?? []).toContain("gulf");
  });

  it("strangers stay strangers on the server too: no check names the other, and nothing is sent, shared, handed, asked or written across (review, 9 Nov)", () => {
    // (the screens offered none of these, the views leaving the other supplier out; the rules on the server let them
    // through, and the issuers check named the other supplier and its forwarder)
    const id = open();
    second(id);
    const b = other(id);
    // the first supplier's forwarder sends its invoice for it, received outside Sila: the issuers check names both
    COMMANDS.handOver(st, sup, id, { name: "Ningbo Harbour Forwarding Co.", email: "ops@nb-harbour.example", country: "CN" });
    const fwd = file(id).handedTo![0].to;
    FORM.submitDocument(st, as(fwd), id, item(id, "INV").key, pdf("inv1"), "link", undefined, { number: "NE-INV-1", currency: "USD", total: 9000 });
    FORM.submitDocument(st, as(b), id, item(id, "INV", 2).key, pdf("inv2"), "link", undefined, { number: "SR-INV-1", currency: "USD", total: 4000 });
    const names = [st.orgs.ningbo.name.en, st.orgs.ningbo.short.en, st.orgs[fwd].name.en, st.orgs[fwd].short.en];
    expect(file(id).checks.find((c) => c.key === "issuer")?.detail.en).toContain(st.orgs[fwd].short.en);
    const vb = viewFor(st, b).shipments.find((x) => x.id === id)!;
    expect(vb.checks.filter((c) => names.some((n) => c.detail.en.includes(n))).map((c) => c.key)).toEqual([]);
    // the importer's side still reads it whole
    expect(viewFor(st, "gulf").shipments.find((x) => x.id === id)!.checks.find((c) => c.key === "issuer")?.detail.en).toContain(st.orgs[fwd].short.en);
    // nothing across, whatever a request names
    const s = file(id), mine = item(id, "INV", 2).doc!, apart = ["ningbo", fwd];
    expect(sendRecipients(st, s, as(b), mine).filter((o) => apart.includes(o))).toEqual([]);
    expect(code(() => COMMANDS.sendDoc(st, as(b), id, mine, ["ningbo"]))).toBe("not_on_file");
    expect(handTargets(st, s, as(b)).filter((o) => apart.includes(o))).toEqual([]);
    expect(askableOf(st, s, as(b)).filter((o) => apart.includes(o))).toEqual([]);
    expect(askableOf(st, s, sup)).not.toContain(b);
    expect([messageable(st, b, "ningbo", s), messageable(st, b, fwd, s), messageable(st, "ningbo", b)]).toEqual([false, false, false]);
    expect(shareTargets(st, s, sup, { addedBy: "asked", asker: "gulf", owner: "ningbo", doc: "x" })).not.toContain(b);
    // and everyone else on the file as before
    expect(sendRecipients(st, s, as(b), mine)).toContain("gulf");
    expect(messageable(st, b, "gulf", s)).toBe(true);
  });

  it("the first supplier can't take the other supplier's invoice off; the importer's side can (audit C2)", () => {
    const id = open();
    second(id);
    expect(code(() => COMMANDS.dropInvoice(st, sup, id, 2))).toBe("not_yours");
    expect(file(id).suppliers?.length).toBe(1);
    COMMANDS.addInvoice(st, sup, id);
    expect(code(() => COMMANDS.dropInvoice(st, sup, id, 3))).toBe("none");
    expect(code(() => COMMANDS.dropInvoice(st, imp, id, 2))).toBe("none");
  });

  it("the proforma is checked against its own supplier's invoices, never the other supplier's (audit C2)", () => {
    const id = open();
    second(id);
    const b = other(id);
    FORM.submitDocument(st, sup, id, item(id, "INV").key, pdf("inv1"), "link", undefined, { number: "NE-INV-1", currency: "USD", total: 9000 });
    FORM.submitDocument(st, as(b), id, item(id, "INV", 2).key, pdf("inv2"), "link", undefined, { number: "SR-INV-1", currency: "USD", total: 4000 });
    const c = file(id).checks.find((x) => x.key === "proforma")!;
    expect([c.state, c.docs]).toEqual(["pass", [item(id, "INV").doc]]);
  });

  it("each supplier whose goods call for it sends its own KUCAS report: one per shipment invoice (owner, 9 Nov; TÜV KUCAS exporter's guide)", () => {
    // LED lamps from the first supplier, ceiling fans from the second: both under KUCAS
    const id = open({ codes: ["853952000001"] });
    COMMANDS.addInvoice(st, imp, id, { name: "Foshan Ever-Breeze Electrical Co., Ltd.", email: "sales@ever-breeze.example", country: "CN" }, ["841451100005"]);
    const b = other(id);
    const kucas = goodToAdd(st, file(id)).find((r) => r.type === "KTIR")!;
    COMMANDS.askOptional(st, imp, id, kucas.id);
    const reports = file(id).checklist.filter((i) => i.type === "KTIR");
    expect(reports.map((i) => i.owner).sort()).toEqual(["ningbo", b].sort());
    // each asked of its own supplier
    for (const r of reports) expect(st.requests.some((q) => q.shipment === id && q.to === r.owner && q.keys.includes(r.key))).toBe(true);
  });

  it("a transport document sent on for its shipper names it as that, never as its issuer (audit C2)", () => {
    const id = open();
    FORM.submitDocument(st, sup, id, item(id, "BL").key, pdf("bl1"), "link", undefined, { number: "NBO-BL-1" });
    const d = { ...st.docs[item(id, "BL").doc!], issuer: "ningbo" };
    const w = releasedDocWords(st, file(id), d, "gulf", AT);
    expect(w.line.en).toMatch(/^for Ningbo/);
    expect(w.line.en).not.toMatch(/issued by/);
  });

  it("its invoice taken off before anything is sent: the other supplier leaves the file and its link stops working", () => {
    const id = open();
    second(id);
    const b = other(id), token = req(id, b)!.token;
    COMMANDS.dropInvoice(st, imp, id, 2);
    expect(file(id).suppliers).toBeUndefined();
    expect(st.requests.find((r) => r.shipment === id && r.to === b)!.token).not.toBe(token);
    expect(req(id, b)).toBeUndefined();
  });
});

describe("suppliers on one file are strangers in the messages too", () => {
  it("offers neither supplier the other to write to, as sending refuses it; the importer has both", () => {
    const id = open();
    second(id);
    const b2 = other(id);
    // (both with accounts: a company working from a link reads only a file's messages)
    st.orgs[b2].member = true;
    const names = (org: string) => contactsOf({ st, org: st.orgs[org] }).map((o) => o.id);
    expect(names("ningbo")).not.toContain(b2);
    expect(names(b2)).not.toContain("ningbo");
    expect(messageable(st, "ningbo", b2)).toBe(false);
    expect(names("gulf")).toEqual(expect.arrayContaining(["ningbo", b2]));
  });
});
