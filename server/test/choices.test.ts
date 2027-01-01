import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS, type NewShipment } from "@core/actions";
import { FORM, saleIn } from "./form";
import { proformaPending } from "@core/bank";
import { docOf, fileParties, momentPassed, namedParties, rowDueWords, stage } from "@core/engine";
import { askableOf, askRefusal, handTargets, paymentFixed, releaseTargets, shareTargets } from "@core/policy";
import { fileContacts } from "@core/plan";
import { rowNotes } from "@core/file-page";
import { stepsOf } from "@core/process";
import { resetEnv, setEnv } from "@core/env";
import { originalsOwed } from "@core/originals";
import { askedDueWords, originalsCardWords } from "@core/link-words";
import { Refused } from "@core/refuse";
import { seed } from "@core/seed";
import { DOC_TYPES, type DocType, type State } from "@core/types";
import { seesDoc, usersOf, viewFor } from "@core/view";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { withProducts } from "./products";

// Every choice on a file, made by the party that makes it in practice and corrected after opening: how the goods travel (the mode and post, bulk on a chartered vessel, one multimodal
// bill by road), the telex release, drawing under a credit already issued, the payment to and from no commercial value,
// the country of origin, and leaving the clearance to another party.

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" }, sup = { org: "ningbo", person: "p-chen" };
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const item = (id: string, t: string) => file(id).checklist.find((i) => i.type === t);
const keyOf = (id: string, t: string) => item(id, t)!.key;
const asked = (id: string, org: string) => st.requests.filter((r) => r.shipment === id && r.to === org && r.state === "open").flatMap((r) => r.keys);
const personOf = (org: string) => Object.values(st.people).find((p) => p.org === org && !p.left)!.id;
const as = (org: string) => ({ org, person: personOf(org) });
const pdf = (n: string) => ({ name: `${n}.pdf`, size: 1000, sha256: n.split("").map((c) => c.charCodeAt(0).toString(16)).join("").padEnd(64, "0").slice(0, 64) });
const refusal = (f: () => unknown) => { try { f(); } catch (e) { if (e instanceof Refused) return e.code; throw e; } return null; };
const open = (more: Partial<NewShipment> = {}) => COMMANDS.createShipment(st, imp, withProducts({
  mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CFR Saint Petersburg",
  codes: ["9405420039"], share: true, broker: "tpartner", payment: "open", billKind: "paper", etd: "2026-10-10", eta: "2026-10-30", ...more,
}) as NewShipment) as string;
const proforma = (id: string) => FORM.submitDocument(st, sup, id, keyOf(id, "PROFORMA"), pdf("pi"), "link", undefined, { number: "PI-1", currency: "USD", total: 9000 });
const told = (org: string, re: RegExp) => [...st.notices.filter((n) => n.org === org).map((n) => `${n.title.en} ${n.body.en}`), ...st.mails.filter((m) => m.to === org).map((m) => m.subject.en)].some((t) => re.test(t));

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, now: () => Date.parse(AT) }); st = seed(AT); st.orgs.severny = { ...st.orgs.severny, member: true }; });

describe("how the goods travel, after opening", () => {
  it("bulk: whoever opened the file says so, never the seller; the bill and the weight certificate follow, the seller's request with them", () => {
    const id = open();
    proforma(id);
    // (goods in packages: the packing list asked with the invoice, графы 31, 35 и 38 ДТ, Решение КТС № 257)
    expect(item(id, "PL")).toMatchObject({ owner: "ningbo" });
    // (how the goods travel is the file's setup: the seller, even chartering under C terms, doesn't change it, c72)
    expect(refusal(() => COMMANDS.setCarriage(st, sup, id, { bulk: true }))).toBe("not_yours");
    COMMANDS.setCarriage(st, imp, id, { bulk: true });
    expect(file(id).bulk).toBe(true);
    expect(item(id, "BL")?.label.en).toBe("Charter party bill of lading");
    expect(item(id, "PL")).toBeUndefined();
    expect(item(id, "WEIGHT")).toMatchObject({ owner: "ningbo" });
    expect(asked(id, "ningbo")).toContain(keyOf(id, "WEIGHT"));
    expect(asked(id, "ningbo")).not.toContain("PL");
    // (on its desk, and in the day's e-mail: what was added and dropped is the file's list itself)
    expect(st.mails.filter((m) => m.to === "gorizont" && m.shipment === id)).toEqual([]);
    // and back into containers, by the importer
    COMMANDS.setCarriage(st, imp, id, { bulk: false });
    expect(file(id).bulk).toBeUndefined();
    // (in packages again: the packing list is asked again, the weight certificate goes)
    expect(item(id, "PL")).toMatchObject({ owner: "ningbo" });
    expect(item(id, "WEIGHT")).toBeUndefined();
    expect(item(id, "BL")?.label.en).toBe("Bill of lading");
  });

  it("terms that name the arrival as the post did follow the post; a place the parties named stays", () => {
    const id = open({ incoterm: "CPT Big Port of Saint Petersburg" });
    COMMANDS.setCarriage(st, imp, id, { mode: "air", post: "airport" });
    expect(file(id)).toMatchObject({ incoterm: "CPT Sheremetyevo Airport", termsCode: "RUSVO" });
    expect(file(id).events.some((e) => /Terms: CPT Big Port of Saint Petersburg → CPT Sheremetyevo Airport/.test(e.action.en))).toBe(true);
    const other = open({ incoterm: "CPT Domodedovo" });
    COMMANDS.setCarriage(st, imp, other, { mode: "air", post: "airport" });
    expect(file(other).incoterm).toBe("CPT Domodedovo");
  });

  it("under F terms the buyer charters: the seller can't say so; nobody changes it once the bill is in", () => {
    const id = open({ incoterm: "FOB Ningbo" });
    expect(refusal(() => COMMANDS.setCarriage(st, sup, id, { bulk: true }))).toBe("not_yours");
    // a bulk cargo goes under a paper bill
    COMMANDS.correctDetails(st, imp, id, { billKind: "swb" });
    expect(refusal(() => COMMANDS.setCarriage(st, imp, id, { bulk: true }))).toBe("bulk_paper");
    COMMANDS.correctDetails(st, imp, id, { billKind: "paper" });
    COMMANDS.setCarriage(st, imp, id, { bulk: true });
    const bl = item(id, "BL")!;
    FORM.submitDocument(st, as(bl.owner), id, bl.key, pdf("cpbl"), "link", undefined, { number: "CP-1", date: "2026-09-30", vessel: "MV Baltic Harvest", voyage: "12", consignee: "gorizont", grossKg: 24_800_000 });
    expect(refusal(() => COMMANDS.setCarriage(st, imp, id, { bulk: false }))).toBe("transport_in");
    // (only the port may change once it is in, by the importer, until the goods arrive: the carrier diverts the consignment; A1-08)
    expect(refusal(() => COMMANDS.setCarriage(st, sup, id, { post: "novorossiysk" }))).toBe("not_yours");
    COMMANDS.setCarriage(st, imp, id, { post: "novorossiysk" });
    expect(file(id).post).toBe("novorossiysk");
  });

  it("one multimodal bill: whoever opened the file says so, never the forwarder issuing the transport document", () => {
    const id = open({ mode: "land", post: "pogranichny", incoterm: "FCA Ningbo", forwarder: "severput", billKind: undefined });
    expect(item(id, "CMR")).toMatchObject({ owner: "severput" });
    expect(refusal(() => COMMANDS.setCarriage(st, as("severput"), id, { multimodal: true }))).toBe("not_yours");
    COMMANDS.setCarriage(st, imp, id, { multimodal: true });
    expect(file(id).multimodal).toBe(true);
    expect(item(id, "CMR")).toBeUndefined();
    expect(item(id, "FBL")).toMatchObject({ owner: "severput" });
    // (a sea file has no road leg)
    const sea = open();
    expect(refusal(() => COMMANDS.setCarriage(st, imp, sea, { multimodal: true }))).toBe("multimodal_road");
    // the supplier under F terms doesn't book it
    expect(refusal(() => COMMANDS.setCarriage(st, sup, id, { multimodal: false }))).toBe("not_yours");
  });

  it("the mode and the post: the importer moves the goods from sea to air before the bill is in", () => {
    const id = open({ incoterm: "CPT Moscow" });
    proforma(id);
    COMMANDS.setCarriage(st, imp, id, { mode: "air", post: "airport" });
    const s = file(id);
    expect(s).toMatchObject({ mode: "air", post: "airport" });
    expect(s.billKind).toBeUndefined();
    expect(item(id, "BL")).toBeUndefined();
    expect(item(id, "AWB")).toMatchObject({ owner: "ningbo" });
    expect(asked(id, "ningbo")).toContain(keyOf(id, "AWB"));
    expect(asked(id, "ningbo")).not.toContain("BL");
    // (by air no delivery order: the airport terminal hands the goods out on customs' notice of their release)
    expect(item(id, "DO")).toBeUndefined();
    // the post fits the mode; a rule for the sea alone keeps the goods at sea; the supplier doesn't change the mode
    expect(refusal(() => COMMANDS.setCarriage(st, imp, id, { mode: "sea", post: "airport" }))).toBe("post_mode");
    const cif = open({ incoterm: "CIF Saint Petersburg" });
    expect(refusal(() => COMMANDS.setCarriage(st, imp, cif, { mode: "air", post: "airport" }))).toBe("terms_by_sea");
    expect(refusal(() => COMMANDS.setCarriage(st, sup, id, { mode: "sea", post: "spb" }))).toBe("not_yours");
  });

  it("under a credit already in, the transport document is the credit's: it changes by an amendment", () => {
    const id = open({ payment: "lc", incoterm: "CIF Saint Petersburg" });
    saleIn(st, id);
    COMMANDS.shareWithBank(st, imp, id, "severny", [], [keyOf(id, "LC")]);
    FORM.submitDocument(st, as(file(id).bank!), id, keyOf(id, "LC"), pdf("lc"), "link", undefined, { number: "ILC-1", currency: "USD", total: 9000, validUntil: "2027-04-30" });
    expect(refusal(() => COMMANDS.setCarriage(st, imp, id, { bulk: true }))).toBe("credit_in");
  });
});

describe("the telex release, after opening", () => {
  it("the importer agrees it with the supplier before the bill is in, and can withdraw it", () => {
    const id = open();
    COMMANDS.correctDetails(st, imp, id, { telex: true });
    expect(file(id).originals).toEqual({ how: "telex" });
    COMMANDS.correctDetails(st, imp, id, { telex: false });
    expect(file(id).originals).toBeUndefined();
    // not where a bank holds title through the bill
    const lc = open({ payment: "lc" });
    expect(refusal(() => COMMANDS.correctDetails(st, imp, lc, { telex: true }))).toBe("telex_banks");
  });

  it("the holder of the originals has the bill released by telex at release, in place of a courier", () => {
    const id = open();
    proforma(id);
    const bl = item(id, "BL")!;
    FORM.submitDocument(st, sup, id, bl.key, pdf("bl"), "link", undefined, { number: "BL-1", date: "2026-09-30", vessel: "MSC Aurora", voyage: "1", consignee: "gorizont", grossKg: 3200, packages: 120 });
    expect(originalsOwed(st, file(id))).toMatchObject({ bills: true, how: "courier", from: "ningbo" });
    // only whoever holds them
    expect(refusal(() => COMMANDS.releaseByTelex(st, imp, id, "TLX-1"))).toBe("not_yours");
    COMMANDS.releaseByTelex(st, sup, id, "TLX-88");
    expect(file(id).originals).toMatchObject({ how: "telex", ref: "TLX-88" });
    expect(originalsOwed(st, file(id))?.bills ?? false).toBe(false);
    expect(told("gorizont", /released by telex/)).toBe(true);
    // the shipper's own card says where its originals went, with the carrier's reference (B4, 8 Nov: it simply vanished)
    // (the agent named as the file's bill makes it, as every other screen names it: the line's shipping agent here, the
    // forwarder's agent at the port under a house bill; D387)
    expect(originalsCardWords(st, file(id), "ningbo")?.sent?.en).toBe("Surrendered at origin and released by telex (TLX-88). The shipping agent releases the goods without them.");
    expect(refusal(() => COMMANDS.releaseByTelex(st, sup, id, "TLX-88"))).toBe("not_yours");
    // sent by courier already, the originals are on their way
    const sent = open();
    proforma(sent);
    FORM.submitDocument(st, sup, sent, keyOf(sent, "BL"), pdf("bl2"), "link", undefined, { number: "BL-2", date: "2026-09-30", vessel: "MSC Aurora", voyage: "1", consignee: "gorizont", grossKg: 3200, packages: 120 });
    COMMANDS.sendOriginals(st, sup, sent, "DHL", "123");
    expect(refusal(() => COMMANDS.releaseByTelex(st, sup, sent, "TLX-9"))).toBe("not_yours");
  });
});

describe("drawing under a credit already issued, after opening", () => {
  const first = () => {
    const id = open({ payment: "lc", incoterm: "CIF Saint Petersburg" });
    saleIn(st, id);
    COMMANDS.shareWithBank(st, imp, id, "severny", [], [keyOf(id, "LC")]);
    FORM.submitDocument(st, as(file(id).bank!), id, keyOf(id, "LC"), pdf("lc-1"), "link", undefined,
      { number: "ILC-26-9", currency: "USD", total: 30000, latestShipment: "2027-03-31", validUntil: "2027-04-30" });
    return id;
  };

  it("the importer draws a file opened under a credit on its credit to the same supplier, while the file's own isn't in", () => {
    const a = first(), b = open({ payment: "lc", incoterm: "CIF Saint Petersburg" });
    expect(item(b, "PROFORMA")).toBeDefined();
    COMMANDS.correctDetails(st, imp, b, { credit: a });
    expect(file(b).drawnUnder).toEqual({ file: a, ref: "ILC-26-9" });
    expect(file(b).bank).toBe(file(a).bank);
    expect(item(b, "PROFORMA")).toBeUndefined();
    expect(item(b, "LC")?.doc).toBeTruthy();
    expect(asked(b, "ningbo")).toContain(keyOf(b, "INV"));
    // once the file has its own credit, or another supplier's
    expect(refusal(() => COMMANDS.correctDetails(st, imp, b, { credit: a }))).toBe("no_credit_to_draw");
    const other = open({ payment: "lc", incoterm: "CIF Saint Petersburg", exporter: "mumbai" });
    expect(refusal(() => COMMANDS.correctDetails(st, imp, other, { credit: a }))).toBe("no_credit_to_draw");
  });

  it("a file with the client's broker on it: the client draws it under its credit; the broker doesn't", () => {
    const a = first();
    COMMANDS.appointBroker(st, imp, "tpartner", true);
    const b = COMMANDS.createShipment(st, imp, withProducts({ mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CIF Saint Petersburg",
      codes: ["9405420039"], share: true, broker: "tpartner", payment: "lc", billKind: "paper" }) as NewShipment) as string;
    expect(refusal(() => COMMANDS.correctDetails(st, as("tpartner"), b, { credit: a }))).toBe("not_importer");
    COMMANDS.correctDetails(st, imp, b, { credit: a });
    expect(file(b).drawnUnder?.ref).toBe("ILC-26-9");
  });
});

describe("goods paid on a proforma with no invoice of their own", () => {
  it("one document for both rows: the proforma row goes, the invoice row is the proforma, taken back they are as they were (RL-09)", () => {
    const id = open({ payment: "open" });
    expect(item(id, "PROFORMA")).toBeDefined();
    expect(refusal(() => COMMANDS.setProformaServes(st, sup, id, true))).toBe("not_now");
    COMMANDS.setProformaServes(st, imp, id, true);
    expect(item(id, "PROFORMA")).toBeUndefined();
    expect(item(id, "INV")?.label.en).toBe("Proforma invoice");
    expect(asked(id, "ningbo")).toContain(keyOf(id, "INV"));
    expect(refusal(() => COMMANDS.setProformaServes(st, imp, id, true))).toBe("already_said");
    COMMANDS.setProformaServes(st, imp, id, false);
    expect(item(id, "PROFORMA")).toBeDefined();
    expect(item(id, "INV")?.label.en).toBe("Commercial invoice");
    // (under any payment term)
    for (const payment of ["lc", "advance", "cad"] as const) {
      const other = open({ payment });
      COMMANDS.setProformaServes(st, imp, other, true);
      expect([item(other, "PROFORMA"), proformaPending(file(other))]).toEqual([undefined, false]);
    }
  });
});

describe("the payment to and from no commercial value", () => {
  it("to a sale on open account: the deal comes first, so the supplier is asked for its proforma, the rest once it is in", () => {
    const id = open({ payment: "ncv" });
    expect(asked(id, "ningbo")).toContain(keyOf(id, "INV"));
    COMMANDS.correctDetails(st, imp, id, { payment: "open" });
    expect(item(id, "INV")?.label.en).toBe("Commercial invoice");
    expect(proformaPending(file(id))).toBe(true);
    expect(asked(id, "ningbo")).toEqual([keyOf(id, "PROFORMA")]);
    proforma(id);
    expect(asked(id, "ningbo")).toContain(keyOf(id, "INV"));
    // (nor once the goods shipped before it came: a transport document in, the deal stands and the rest is asked)
    const fca = open({ incoterm: "FCA Ningbo" }), bl = item(fca, "BL")!;
    expect(proformaPending(file(fca))).toBe(true);
    FORM.submitDocument(st, as(bl.owner), fca, bl.key, pdf("bl"), "link", undefined, { number: "BL-1" });
    expect([proformaPending(file(fca)), asked(fca, "ningbo")]).toEqual([false, expect.arrayContaining([keyOf(fca, "INV")])]);
    // its invoice in, the proforma is no longer asked: nothing is done against it on open account (the real shipments' run)
    const pf = keyOf(fca, "PROFORMA"), inv = item(fca, "INV")!;
    FORM.submitDocument(st, as("ningbo"), fca, inv.key, pdf("inv"), "link", undefined, { number: "INV-1" });
    expect([item(fca, "PROFORMA"), asked(fca, "ningbo").includes(pf)]).toEqual([undefined, false]);
  });

  it("from a sale to no commercial value: no deal first, the supplier is asked at once for its proforma invoice for customs", () => {
    const id = open();
    expect(asked(id, "ningbo")).toEqual([keyOf(id, "PROFORMA")]);
    COMMANDS.correctDetails(st, imp, id, { payment: "ncv" });
    expect(item(id, "PROFORMA")).toBeUndefined();
    expect(item(id, "INV")?.label.en).toBe("Proforma invoice (no commercial value)");
    expect(asked(id, "ningbo")).toContain(keyOf(id, "INV"));
  });

  it("goods supplied free on CIF or CIP terms: no insurance document is asked, as Incoterms bind a sale (question 13 of 9 December)", () => {
    const sale = open({ incoterm: "CIF Saint Petersburg" }), free = open({ incoterm: "CIF Saint Petersburg", payment: "ncv" });
    expect(item(sale, "INSCERT")).toBeDefined();
    expect(item(free, "INSCERT")).toBeUndefined();
  });
});

describe("the country of origin", () => {
  it("the importer corrects it before the declaration: the certificate of origin's form follows", () => {
    const id = open({ incoterm: "CPT Moscow", codes: ["8414600001"] });
    // (kitchen hoods, at the ЕТТ's 5 % (CA-04). From China, none: the invoice states the origin; from Bangladesh, a least developed country whose list covers the
    // goods, the certificate on form A for the tariff preference)
    expect(item(id, "COO")).toBeUndefined();
    COMMANDS.correctDetails(st, imp, id, { origin: "BD" });
    expect(file(id).origin.country).toBe("BD");
    expect(item(id, "COO")?.rule).toBe("O-COO-A");
    expect(file(id).lines.every((l) => l.origin === "BD")).toBe(true);
    expect(told("ningbo", /Country of origin: China → Bangladesh|origin/i)).toBe(true);
  });
});

describe("leaving the clearance to another party, after opening", () => {
  it("the importer leaves it to its forwarder while the file has no broker", () => {
    const id = open({ broker: undefined, share: false });
    COMMANDS.arrangeClearance(st, imp, id, { as: "forwarder", org: "severput" });
    expect(file(id).clearance).toMatchObject({ by: "severput", as: "forwarder" });
    expect(told("severput", /asks you to arrange the customs clearance/)).toBe(true);
    expect(refusal(() => COMMANDS.arrangeClearance(st, imp, id, { as: "forwarder", org: "severput" }))).toBe("arranged");
    // a file with its broker isn't left to anyone
    const other = open();
    expect(refusal(() => COMMANDS.arrangeClearance(st, imp, other, { as: "forwarder", org: "severput" }))).toBe("has_broker");
  });
});

describe("found walking every configuration against practice", () => {
  it("under EXW the buyer's own carrier issues the transport document to the buyer; under FOB the seller, as shipper, has it", () => {
    const exw = open({ incoterm: "EXW Ningbo" });
    expect(item(exw, "BL")?.owner).toBe("gorizont");
    expect(asked(exw, "ningbo")).not.toContain("BL");
    const fob = open({ incoterm: "FOB Ningbo" });
    expect(item(fob, "BL")?.owner).toBe("ningbo");
    // the terms corrected to EXW before the bill is in: it moves to the buyer
    COMMANDS.correctDetails(st, imp, fob, { terms: { rule: "EXW", place: "Ningbo" } });
    expect(item(fob, "BL")?.owner).toBe("gorizont");
    // a forwarder named issues it, whatever the terms
    const fwd = open({ incoterm: "EXW Ningbo", forwarder: "severput" });
    expect(item(fwd, "BL")?.owner).toBe("severput");
  });

  it("the supplier hands its document request to the very forwarder the importer named", () => {
    const id = open({ incoterm: "FOB Ningbo", forwarder: "severput" });
    proforma(id);
    COMMANDS.handOver(st, sup, id, "severput");
    expect(file(id).handedTo?.[0]).toMatchObject({ from: "ningbo", to: "severput" });
    // (it works in Sila: told on its desk, and in the day's e-mail; what it is to send is its own list on the file)
    expect(st.notices.some((n) => n.org === "severput" && n.shipment === id && /asks you to send its documents/.test(n.title.en) && !n.mailed)).toBe(true);
    expect(asked(id, "severput")).toEqual(expect.arrayContaining([keyOf(id, "BL"), keyOf(id, "INV")]));
    FORM.submitDocument(st, as("severput"), id, keyOf(id, "INV"), pdf("inv"), "link", undefined, { number: "INV-1", currency: "USD", total: 9000 });
    expect(st.docs[item(id, "INV")!.doc!]).toMatchObject({ issuer: "ningbo", submittedBy: "severput" });
    // and taking it back leaves the forwarder its own: the bill and, as the agent at arrival in Russia, the delivery order
    COMMANDS.takeBack(st, sup, id);
    expect(asked(id, "severput")).toEqual([keyOf(id, "BL"), keyOf(id, "DO")]);
  });
});

describe("documents beyond the law's", () => {
  it("a document asked once the goods have arrived is needed now, never \"before arrival\" (manual run E1 again)", () => {
    const id = open();
    proforma(id);
    file(id).eta = "2026-11-17T06:00:00.000Z";
    COMMANDS.askDocument(st, imp, id, "INSPECTION", "ningbo");
    const it = file(id).checklist.find((i) => i.addedBy === "asked")!;
    expect(it.due).toBe("before_arrival");
    const before = Date.parse("2026-11-10T09:00:00.000Z"), after = Date.parse("2026-11-17T12:00:00.000Z");
    expect(rowDueWords(file(id), it, before)?.en).toBe("Before arrival");
    expect(rowDueWords(file(id), it, after)?.en).toBe("Needed now");
    expect(askedDueWords(st, file(id), it, after)?.en).toBe("Needed now");
    expect(momentPassed(file(id), "before_arrival", after)).toBe(true);
    // and its row says who asked for it, to the company asked, not to the asker
    expect(rowNotes(st, file(id), it, "ningbo", sup).map((x) => x.en)).toContain(`${st.orgs.gorizont.short.en} asked for it.`);
    expect(rowNotes(st, file(id), it, "gorizont", imp).map((x) => x.en).some((x) => /asked for it/.test(x))).toBe(false);
    // in, it is no longer owed: its milestone as it was
    FORM.submitDocument(st, sup, id, it.key, pdf("insp"), "link", undefined, { number: "INSP-1", date: "2026-09-30" });
    expect(rowDueWords(file(id), file(id).checklist.find((i) => i.key === it.key)!, after)?.en).toBe("Before arrival");
  });

  it("a company never reads the number of a document it isn't sent: the invoice's is the sale's (manual run E1 again)", () => {
    const id = open();
    proforma(id);
    FORM.submitDocument(st, sup, id, keyOf(id, "INV"), pdf("inv"), "link", undefined, { number: "NB-INV-26-0818", currency: "USD", total: 9000 });
    expect(file(id).refs.invoice).toBe("NB-INV-26-0818");
    // an inspection company asked by its e-mail: on the file by what it is asked, never sent the invoice
    COMMANDS.askDocument(st, imp, id, "INSPECTION", { name: "Baltic Inspection Services", email: "ops@gorizont-inspection.example", country: "RU" });
    const insp = file(id).checklist.find((i) => i.type === "INSPECTION")!.owner;
    const seen = (org: string) => viewFor(st, org).shipments.find((x) => x.id === id)!;
    expect(seen(insp).refs.invoice).toBeUndefined();
    expect(seen("gorizont").refs.invoice).toBe("NB-INV-26-0818");
    expect(seen("ningbo").refs.invoice).toBe("NB-INV-26-0818");
  });

  it("the importer asks a party for a document the law doesn't require: on the list as asked by it, never holding up the declaration", () => {
    const id = open();
    proforma(id);
    COMMANDS.askDocument(st, imp, id, "INSPECTION", "ningbo");
    const it = file(id).checklist.find((i) => i.addedBy === "asked")!;
    expect(it).toMatchObject({ type: "INSPECTION", owner: "ningbo", asker: "gorizont" });
    expect(asked(id, "ningbo")).toContain(it.key);
    expect(told("ningbo", /asks you for a document .*Inspection certificate$/i)).toBe(true);
    // everything else in, the file is ready to declare without it
    const s = structuredClone(file(id));
    for (const i of s.checklist) if (i.addedBy !== "asked") i.state = "checked";
    expect(stage(s)).toBe("ready");
    // one Sila doesn't know, by its name; not twice, not a company's papers, not by the supplier
    // (as typed, its first letter a capital: C1 by hand on Test, 9 November, a row titled "inspection")
    COMMANDS.askDocument(st, imp, id, "OTHER", "ningbo", "photos of the loading");
    expect(file(id).checklist.some((i) => i.label.en === "Photos of the loading")).toBe(true);
    expect(refusal(() => COMMANDS.askDocument(st, imp, id, "INSPECTION", "ningbo"))).toBe("already_asked");
    expect(refusal(() => COMMANDS.askDocument(st, imp, id, "CR", "ningbo"))).toBe("company_paper");
    // the supplier sends it; the other is withdrawn while not sent
    FORM.submitDocument(st, sup, id, it.key, pdf("insp"), "link", undefined, { number: "INSP-1", date: "2026-09-30" });
    expect(file(id).checklist.find((i) => i.key === it.key)?.doc).toBeTruthy();
    const photos = file(id).checklist.find((i) => i.label.en === "Photos of the loading")!;
    expect(refusal(() => COMMANDS.withdrawAsk(st, sup, id, photos.key))).toBe("not_yours");
    COMMANDS.withdrawAsk(st, imp, id, photos.key);
    expect(file(id).checklist.some((i) => i.key === photos.key)).toBe(false);
    expect(asked(id, "ningbo")).not.toContain(photos.key);
  });

  it("any company on the file requests a document of any other, at any stage; whoever asked sees what is sent (owner, 29 October)", () => {
    const id = open();
    proforma(id);
    // the supplier asks the importer: on the importer's list, as asked by the supplier, and the importer is told
    COMMANDS.askDocument(st, sup, id, "OTHER", "gorizont", "Copy of the warehouse lease");
    const it = file(id).checklist.find((i) => i.addedBy === "asked" && i.owner === "gorizont")!;
    expect(it).toMatchObject({ label: { en: "Copy of the warehouse lease" }, asker: "ningbo" });
    expect(told("gorizont", /Everbright|asks you for a document/i)).toBe(true);
    // not of itself, not of customs
    expect(refusal(() => COMMANDS.askDocument(st, sup, id, "OTHER", "ningbo", "Anything"))).toBe("not_on_file");
    expect(refusal(() => COMMANDS.askDocument(st, sup, id, "OTHER", "fts", "Anything"))).toBe("not_on_file");
    // the importer sends it, and the supplier that asked sees it
    FORM.submitDocument(st, imp, id, it.key, pdf("lic"), "member", undefined, { number: "IL-1" });
    const doc = file(id).checklist.find((i) => i.key === it.key)!.doc!;
    expect(seesDoc(st, file(id), "ningbo", doc)).toBe(true);
    // the supplier withdraws what it asked while nothing is sent; the importer can't
    COMMANDS.askDocument(st, sup, id, "OTHER", "gorizont", "Photos of the warehouse");
    const photos = file(id).checklist.find((i) => i.label.en === "Photos of the warehouse")!;
    expect(refusal(() => COMMANDS.withdrawAsk(st, imp, id, photos.key))).toBe("not_yours");
    COMMANDS.withdrawAsk(st, sup, id, photos.key);
    expect(file(id).checklist.some((i) => i.key === photos.key)).toBe(false);
    // a file declared (closed in Sila) or cancelled asks nothing more
    const cancelled = open();
    COMMANDS.cancelShipment(st, imp, cancelled, "test");
    expect(refusal(() => COMMANDS.askDocument(st, imp, cancelled, "OTHER", "ningbo", "More photos"))).toBe("cancelled");
  });

  it("a company related to the shipment that isn't on the file is asked by its e-mail, and sees only what it was asked and sent (owner, 31 October)", () => {
    const id = open();
    proforma(id);
    const orgs = () => Object.keys(st.orgs).length, before = orgs();
    // what Sila won't take is refused before anything is recorded of the company
    expect(refusal(() => COMMANDS.askDocument(st, imp, id, "INSPECTION", { name: "Baltic Inspection Co", email: "not an address", country: "RU" }))).toBe("no_company");
    expect(refusal(() => COMMANDS.askDocument(st, imp, id, "CR", { name: "Baltic Inspection Co", email: "ops@gorizont-inspection.example", country: "RU" }))).toBe("company_paper");
    expect(refusal(() => COMMANDS.askDocument(st, imp, id, "OTHER", { name: "Baltic Inspection Co", email: "ops@gorizont-inspection.example", country: "RU" }))).toBe("no_name");
    expect(refusal(() => COMMANDS.askDocument(st, imp, id, "INSPECTION", { name: "Ourselves", email: st.orgs.gorizont.email, country: "RU" }))).toBe("not_on_file");
    expect(orgs()).toBe(before);
    COMMANDS.askDocument(st, imp, id, "INSPECTION", { name: "Baltic Inspection Co", email: "ops@gorizont-inspection.example", country: "RU" });
    const insp = Object.values(st.orgs).find((o) => o.email === "ops@gorizont-inspection.example")!;
    // a company of no profile (not a supplier), asked on the file by its link, e-mailed for it
    expect(insp).toMatchObject({ kind: "trading", member: false });
    expect(insp.profile).toBeUndefined();
    const it = file(id).checklist.find((i) => i.owner === insp.id)!;
    expect(it).toMatchObject({ type: "INSPECTION", addedBy: "asked", asker: "gorizont" });
    expect(asked(id, insp.id)).toContain(it.key);
    expect(told(insp.id, /Gorizont Trade asks you for a document/)).toBe(true);
    // asked again by the same e-mail: the same company, already asked
    expect(refusal(() => COMMANDS.askDocument(st, imp, id, "INSPECTION", { name: "Baltic Inspection", email: "OPS@gorizont-inspection.example", country: "RU" }))).toBe("already_asked");
    expect(orgs()).toBe(before + 1);
    // on the file by what it is asked: not one of its parties, nobody hands it documents, and it asks only who asked it
    expect(fileParties(file(id))).toContain(insp.id);
    expect(namedParties(file(id))).not.toContain(insp.id);
    expect(handTargets(st, file(id), sup)).not.toContain(insp.id);
    expect(askableOf(st, file(id), as(insp.id))).toEqual(["gorizont"]);
    expect(refusal(() => COMMANDS.askDocument(st, as(insp.id), id, "OTHER", { name: "Another Co", email: "ops@another.example", country: "RU" }, "Anything"))).toBe("not_on_file");
    // it writes to whoever asked it about the file, and whoever asked it writes back; nobody else, either way
    expect(fileContacts(st, file(id), insp.id).map((o) => o.id)).toEqual(["gorizont"]);
    expect(fileContacts(st, file(id), "gorizont").map((o) => o.id)).toContain(insp.id);
    expect(fileContacts(st, file(id), "ningbo").map((o) => o.id)).not.toContain(insp.id);
    COMMANDS.sendMessage(st, as(insp.id), "gorizont", { en: "The inspection is booked for Monday" }, id);
    COMMANDS.sendMessage(st, imp, insp.id, { en: "Thank you" }, id);
    expect(refusal(() => COMMANDS.sendMessage(st, as(insp.id), "tpartner", { en: "Hello" }, id))).toBe("not_related");
    expect(refusal(() => COMMANDS.sendMessage(st, as(insp.id), "ningbo", { en: "Hello" }, id))).toBe("not_related");
    // nothing is sent to it: each party is sent only what it uses (view.ts needsDoc)
    expect(releaseTargets(st, imp, file(id))).not.toContain(insp.id);
    const pi = file(id).checklist.find((i) => i.type === "PROFORMA")!.doc!;
    expect(seesDoc(st, file(id), insp.id, pi)).toBe(false);
    // its view of the file: what it was asked and the step that asked it, no price, no other request, nobody else's
    const v = viewFor(st, insp.id), f = v.shipments.find((x) => x.id === id)!;
    expect(f.checklist.map((i) => i.key)).toEqual([it.key]);
    expect(f.events.map((e) => e.action.en)).toEqual(["Gorizont Trade asked Baltic Inspection Co for the inspection certificate"]);
    expect(f.docs).toEqual([]);
    expect(f.lines.every((l) => l.value === 0 && l.unitPrice === 0)).toBe(true);
    expect(v.requests.filter((r) => r.shipment === id).map((r) => r.to)).toEqual([insp.id]);
    expect(f.payment).toBeUndefined();
    expect(refusal(() => COMMANDS.releaseDocuments(structuredClone(st), imp, id, [insp.id], [pi]))).toBe("not_a_party");
    // it sends its certificate: the importer sees it, the supplier doesn't (it didn't ask), and the importer's step follows
    FORM.submitDocument(st, as(insp.id), id, it.key, pdf("insp"), "link", undefined, { number: "INSP-9", date: "2026-09-30" });
    const cert = file(id).checklist.find((i) => i.key === it.key)!.doc!;
    expect(seesDoc(st, file(id), "gorizont", cert)).toBe(true);
    expect(seesDoc(st, file(id), "ningbo", cert)).toBe(false);
    expect(viewFor(st, insp.id).shipments.find((x) => x.id === id)!.docs).toEqual([cert]);
    // the supplier may ask it too, by the same e-mail: then it is asked by the supplier as well
    COMMANDS.askDocument(st, sup, id, "OTHER", { name: "Baltic Inspection Co", email: "ops@gorizont-inspection.example", country: "RU" }, "Loading supervision report");
    expect(file(id).checklist.find((i) => i.label.en === "Loading supervision report")).toMatchObject({ owner: insp.id, asker: "ningbo" });
    expect(askableOf(st, file(id), as(insp.id)).sort()).toEqual(["gorizont", "ningbo"]);
    // the steps: what the supplier was asked under its documents; what another company was asked in a step of its own
    const steps = stepsOf(file(id), Date.parse(AT), true);
    expect(steps.find((x) => x.key === "asked")!.items.map((i) => i.owner)).toEqual([insp.id, insp.id]);
    expect(steps.find((x) => x.key === "supplier")!.items.some((i) => i.owner === insp.id)).toBe(false);
    expect(steps.filter((x) => x.items.some((i) => i.owner === insp.id)).map((x) => x.key)).toEqual(["asked"]);
    // its history: the steps it took and those naming it beside whoever asked it, never one naming another company
    const seen = viewFor(st, insp.id).shipments.find((x) => x.id === id)!.events.map((e) => e.action.en);
    expect(seen.some((e) => /Tamozhenny Partner|Volga|Severny/.test(e))).toBe(false);
    expect(seen.length).toBeGreaterThan(2);
    // a document asked by the name the asker types opens its sentence with a capital, and goods cut short end on their
    // "…" alone (C1 by hand on Test, 8 November: "inspection, for frozen ... Gallus….")
    file(id).goods = { en: "Frozen uncut fowls (broilers) and frozen breasts of fowls of the species Gallus…" };
    COMMANDS.askDocument(st, imp, id, "OTHER", { name: "Sul Survey Co", email: "ops@sul-survey.example", country: "BR" }, "temperature log");
    const sul = Object.values(st.orgs).find((o) => o.email === "ops@sul-survey.example")!;
    // (a company not on Sila is told by e-mail)
    const said = st.mails.filter((m) => m.to === sul.id).map((m) => m.body).at(-1)!;
    // (the document alone: the file and its goods are the e-mail's own box; manual run 1 of round 2, D895)
    expect(said).toEqual({ en: "Temperature log" });
    // the importer's broker doesn't learn of a company the importer asked on its own, its request or its e-mail, until
    // the importer shares what it asked with it (audit C1-h; the owner, 1 November: shown to whoever asked and sent it)
    const ask = file(id).checklist.find((i) => i.owner === sul.id)!;
    // (the broker takes the file on)
    const fb = file(id);
    if (fb.awaitingBroker && fb.brokerAskedAt) COMMANDS.acceptShipment(st, as(fb.awaitingBroker), id);
    if (file(id).broker !== "tpartner") COMMANDS.appointBroker(st, imp, "tpartner", true, id);
    const brokerKnows = () => viewFor(st, "tpartner").requests.some((r) => r.shipment === id && r.to === sul.id);
    expect(brokerKnows()).toBe(false);
    FORM.submitDocument(st, as(sul.id), id, ask.key, pdf("templog"), "link", undefined, { number: "TL-26-0417" } as never);
    expect(brokerKnows()).toBe(false);
    COMMANDS.shareAsk(st, imp, id, ask.key, ["tpartner"]);
    expect(brokerKnows()).toBe(true);
  });

  it("a document a company asks for is shown to it and to whoever sends it, nobody else (owner, 1 November)", () => {
    const id = open({ incoterm: "FOB Ningbo", forwarder: "severput" } as Partial<NewShipment>);
    COMMANDS.appointBroker(st, imp, "tpartner", true, id);
    COMMANDS.acceptShipment(st, as("tpartner"), id);
    proforma(id);
    // the broker asks the supplier for a product catalogue: an ask between the two of them
    COMMANDS.askDocument(st, as("tpartner"), id, "OTHER", "ningbo", "Product catalogue");
    const it = file(id).checklist.find((i) => i.label.en === "Product catalogue")!;
    const keys = (org: string) => viewFor(st, org).shipments.find((x) => x.id === id)?.checklist.map((i) => i.key) ?? [];
    expect(["tpartner", "ningbo", "gorizont", "severput"].map((o) => keys(o).includes(it.key))).toEqual([true, true, false, false]);
    FORM.submitDocument(st, sup, id, it.key, pdf("cat"), "link", undefined, { number: "CAT-1" });
    const doc = file(id).checklist.find((i) => i.key === it.key)!.doc!;
    expect(st.docs[doc].asker).toBe("tpartner");
    expect(["tpartner", "ningbo", "gorizont", "severput", "fts"].map((o) => seesDoc(st, file(id), o, doc))).toEqual([true, true, false, false, false]);
    expect(viewFor(st, "gorizont").docs[doc]).toBeUndefined();
    // nobody is sent it; the broker hears it is in, the importer hears nothing of it
    expect(usersOf(st, file(id), "OTHER", doc)).toEqual([]);
    expect(told("tpartner", /Everbright.* sent the product catalogue you asked for/)).toBe(true);
    expect(told("gorizont", /Product catalogue/)).toBe(false);
    // a certificate of origin the importer asks for is its own, not the file's: the checks and the declaration don't
    // read it, and the broker doesn't see it
    COMMANDS.askDocument(st, imp, id, "COO", "ningbo");
    const coo = file(id).checklist.find((i) => i.type === "COO" && i.addedBy === "asked")!;
    FORM.submitDocument(st, sup, id, coo.key, pdf("coo"), "link", undefined, { number: "CO-1" });
    const cert = file(id).checklist.find((i) => i.key === coo.key)!.doc!;
    expect(["gorizont", "ningbo", "tpartner", "fts"].map((o) => seesDoc(st, file(id), o, cert))).toEqual([true, true, false, false]);
    expect(docOf(st, file(id), "COO")).toBeUndefined();
    // shared on (the owner, 31 October): by its asker once it is in, the forwarder sees the catalogue and is told, the
    // importer still doesn't; never with customs, never twice, never by one that only sees it
    expect(shareTargets(st, file(id), as("tpartner"), it)).toEqual(expect.arrayContaining(["gorizont", "severput"]));
    COMMANDS.shareAsk(st, as("tpartner"), id, it.key, ["severput"]);
    expect(["severput", "gorizont"].map((o) => seesDoc(st, file(id), o, doc))).toEqual([true, false]);
    expect(viewFor(st, "severput").shipments.find((x) => x.id === id)!.checklist.some((i) => i.key === it.key)).toBe(true);
    expect(told("severput", /shared the product catalogue with you/)).toBe(true);
    expect(refusal(() => COMMANDS.shareAsk(st, as("tpartner"), id, it.key, ["fts"]))).toBe("not_on_file");
    expect(refusal(() => COMMANDS.shareAsk(st, as("tpartner"), id, it.key, ["severput"]))).toBe("not_on_file");
    expect(refusal(() => COMMANDS.shareAsk(st, as("severput"), id, it.key, ["gorizont"]))).toBe("not_yours");
    // by its sender after sending: the supplier shares the importer's certificate of origin with the broker
    COMMANDS.shareAsk(st, sup, id, coo.key, ["tpartner"]);
    expect(seesDoc(st, file(id), "tpartner", cert)).toBe(true);
    // and as it sends it: shared before it is in, whoever it was shared with is told once it is in, once
    COMMANDS.askDocument(st, imp, id, "OTHER", "ningbo", "Photos of the loading");
    const photos = file(id).checklist.find((i) => i.label.en === "Photos of the loading")!;
    expect(shareTargets(st, file(id), imp, photos)).toEqual([]);
    COMMANDS.shareAsk(st, sup, id, photos.key, ["tpartner"]);
    expect(told("tpartner", /shared the photos of the loading with you/)).toBe(false);
    FORM.submitDocument(st, sup, id, photos.key, pdf("photos"), "link", undefined, { number: "PH-1" });
    expect(seesDoc(st, file(id), "tpartner", file(id).checklist.find((i) => i.key === photos.key)!.doc!)).toBe(true);
    expect(st.notices.filter((n) => n.org === "tpartner" && /shared the photos of the loading with you/.test(n.title.en))).toHaveLength(1);
    // a company asks for its own copy of what the file's rules ask, unless it is sent the file's
    for (const t of ["INV", "PL", "BL"] as DocType[]) {
      const owner = file(id).checklist.find((i) => i.type === t && i.addedBy !== "asked")?.owner;
      if (!owner) continue;
      for (const o of ["tpartner", "severput"]) if (o !== owner)
        expect(askRefusal(st, file(id), as(o), t, owner)?.code, `${o} asks ${owner} for ${t}`).toBe(usersOf(st, file(id), t).includes(o) ? "already_asked" : undefined);
    }
  });

  it("\"Request a document\" offers what Sila takes: the dialog's reason and the server's refusal are one rule, for every party, company and document", () => {
    const id = open({ incoterm: "FOB Ningbo", forwarder: "severput" } as Partial<NewShipment>);
    proforma(id);
    COMMANDS.askDocument(st, imp, id, "INSPECTION", "ningbo");
    const s = file(id);
    let tried = 0;
    for (const org of fileParties(s).filter((o) => Object.values(st.people).some((p) => p.org === o && !p.left))) {
      const a = as(org);
      for (const from of askableOf(st, s, a)) for (const type of [...DOC_TYPES] as DocType[]) for (const name of type === "OTHER" ? ["", "Test report"] : [""]) {
        const c = structuredClone(st);
        expect([org, from, type, name, refusal(() => COMMANDS.askDocument(c, a, id, type, from, name))]).toEqual([org, from, type, name, askRefusal(st, s, a, type, from, name)?.code ?? null]);
        tried++;
      }
    }
    expect(tried).toBeGreaterThan(200);
  });
  it("\"Correct the details\" offers what Sila takes: the payment fixed while the bank acts and once goods of no value are sent; sea terms only by sea", () => {
    // under a credit: the payment can change until the bank issues it, then it is fixed, and the form says why
    const lc = open({ payment: "lc", incoterm: "CIF Saint Petersburg" });
    expect(paymentFixed(st, file(lc))).toBeUndefined();
    expect(refusal(() => COMMANDS.correctDetails(structuredClone(st), imp, lc, { payment: "open" }))).toBeNull();
    saleIn(st, lc);
    COMMANDS.shareWithBank(st, imp, lc, "severny", [], [keyOf(lc, "LC")]);
    FORM.submitDocument(st, as(file(lc).bank!), lc, keyOf(lc, "LC"), pdf("lc"), "link", undefined,
      { number: "ILC-8", currency: "USD", total: 9000, validUntil: "2027-04-30", calls: ["INV", "PL", "BL", "COO", "INSCERT"] });
    expect(paymentFixed(st, file(lc))?.en).toMatch(/The bank is acting on this file's credit/);
    expect(refusal(() => COMMANDS.correctDetails(st, imp, lc, { payment: "open" }))).toBe("bank_at_work");
    // goods of no commercial value: fixed once the supplier sends its documents
    const ncv = open({ payment: "ncv" });
    expect(paymentFixed(st, file(ncv))).toBeUndefined();
    FORM.submitDocument(st, sup, ncv, keyOf(ncv, "INV"), pdf("ncv-inv"), "link", undefined, { number: "NCV-1", currency: "USD", total: 0 });
    expect(paymentFixed(st, file(ncv))?.en).toMatch(/no commercial value/);
    expect(refusal(() => COMMANDS.correctDetails(st, imp, ncv, { payment: "open" }))).toBe("ncv_sent");
    // FAS, FOB, CFR and CIF are for goods by sea (Incoterms 2020): not offered on an air file, and refused if sent
    const air = open({ mode: "air", post: "airport", incoterm: "CPT Moscow", billKind: undefined });
    for (const rule of ["FAS", "FOB", "CFR", "CIF"]) expect(refusal(() => COMMANDS.correctDetails(structuredClone(st), imp, air, { terms: { rule } }))).toBe("terms_by_sea");
    // nor does a file open with them by air or rail, the refusal naming its own carriage (QA WL-07)
    expect(refusal(() => open({ mode: "air", post: "airport", incoterm: "CIF Moscow", billKind: undefined }))).toBe("terms_by_sea");
    let why: unknown;
    try { open({ mode: "rail", post: "zabaikalsk", country: "CN", incoterm: "FOB Shanghai", billKind: undefined }); } catch (e) { why = e; }
    expect(why).toMatchObject({ code: "terms_by_sea", reason: { ru: "FOB применяется к морской перевозке (Инкотермс 2020): при железнодорожной перевозке — FCA, CPT или CIP" } });
    expect(refusal(() => COMMANDS.correctDetails(structuredClone(st), imp, air, { terms: { rule: "CIP" } }))).toBeNull();
  });

  it("a credit calling for the beneficiary's certificate and the shipping advice asks the seller for them", () => {
    const id = open({ payment: "lc", incoterm: "CIF Saint Petersburg" });
    saleIn(st, id);
    COMMANDS.shareWithBank(st, imp, id, "severny", [], [keyOf(id, "LC")]);
    FORM.submitDocument(st, as(file(id).bank!), id, keyOf(id, "LC"), pdf("lc"), "link", undefined,
      { number: "ILC-7", currency: "USD", total: 9000, validUntil: "2027-04-30", calls: ["INV", "PL", "BL", "COO", "INSCERT", "BENCERT", "SHIPADV"] });
    expect(file(id).checklist.filter((i) => i.addedBy === "credit").map((i) => i.type)).toEqual(expect.arrayContaining(["BENCERT", "SHIPADV"]));
    expect(item(id, "BENCERT")).toMatchObject({ owner: "ningbo", label: { en: "Beneficiary's certificate" } });
  });
});

// A company on the file only by what it was asked knows who asked it, and nobody else on the file: the importer
// included (the owner, 1 November, as a supplier asking an outside company for a document). Whoever asked hears it is
// in, as news, and its own page shows the receipt.
describe("a document asked of an outside company", () => {
  it("shows that company only whoever asked it, works on its own view of the file, and gives the asker its receipt", () => {
    const id = open({ incoterm: "FOB Ningbo", forwarder: "severput" } as Partial<NewShipment>);
    proforma(id);
    COMMANDS.askDocument(st, sup, id, "OTHER", { name: "V ltd", email: "ops@v-ltd.example", country: "RU" }, "Test report");
    const v = Object.values(st.orgs).find((o) => o.email === "ops@v-ltd.example")!;
    const it0 = file(id).checklist.find((i) => i.owner === v.id)!;
    const view = viewFor(st, v.id), f = view.shipments.find((x) => x.id === id)!;
    // only the supplier, which asked it; the importer and the forwarder are not on its file
    expect(f.exporter).toBe("ningbo");
    expect(f.importer).toBe("");
    expect([f.forwarder, f.broker, f.agent, f.bank, f.sellerBank]).toEqual([undefined, undefined, undefined, undefined, undefined]);
    expect(JSON.stringify(f)).not.toMatch(/"gorizont"|"severput"|Gorizont|Volga/);
    // its own acts, run on its own view of the file as its browser runs them, go through
    const mine = structuredClone(view) as State;
    FORM.submitDocument(mine, as(v.id), id, it0.key, pdf("rep-local"), "link", undefined, { number: "REP-1", date: "2026-09-30" });
    COMMANDS.sendMessage(mine, as(v.id), "ningbo", { en: "Sent" }, id);
    // and on the file itself: the supplier hears it is in, as news, not as the importer's "review and send it on"
    FORM.submitDocument(st, as(v.id), id, it0.key, pdf("rep"), "link", undefined, { number: "REP-1", date: "2026-09-30" });
    const n = st.notices.find((x) => x.org === "ningbo" && /V ltd sent the test report you asked for/.test(x.title.en))!;
    expect(n).toBeTruthy();
    expect(st.mails.filter((m) => m.to === "ningbo" && /you asked for/.test(m.subject.en)).every((m) => m.kind === "update")).toBe(true);
    const doc = file(id).checklist.find((i) => i.key === it0.key)!.doc!;
    expect(viewFor(st, "ningbo").docs[doc]).toBeTruthy();
    expect(seesDoc(st, file(id), "gorizont", doc)).toBe(false);
    // on the supplier's page it shows as come in until it opens it (party-screen CameIn): in its own view, sent, not opened
    const seen = () => viewFor(st, "ningbo").shipments.find((x) => x.id === id)!.checklist.find((i) => i.key === it0.key)!;
    expect(seen()).toMatchObject({ asker: "ningbo", doc });
    expect(seen().opened).toBeUndefined();
    // only the asker opens it, once, and its company's audit says so
    expect(refusal(() => COMMANDS.openAsked(st, imp, id, it0.key))).toBe("not_yours");
    COMMANDS.openAsked(st, sup, id, it0.key);
    expect(seen().opened).toMatchObject({ by: "p-chen" });
    expect(st.audit.some((x) => x.org === "ningbo" && /Opened the test report it asked for/.test(x.what.en))).toBe(true);
    COMMANDS.openAsked(st, sup, id, it0.key);
    expect(st.audit.filter((x) => x.org === "ningbo" && /Opened the test report/.test(x.what.en)).length).toBe(1);
  });

  it("asked by the importer, it knows the importer and not the supplier", () => {
    const id = open();
    COMMANDS.askDocument(st, imp, id, "INSPECTION", { name: "Baltic Inspection Co", email: "ops@gorizont-inspection.example", country: "RU" });
    const insp = Object.values(st.orgs).find((o) => o.email === "ops@gorizont-inspection.example")!;
    const f = viewFor(st, insp.id).shipments.find((x) => x.id === id)!;
    expect([f.importer, f.exporter]).toEqual(["gorizont", ""]);
  });
});
