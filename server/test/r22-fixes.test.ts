import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS, blEdits } from "@core/actions";
import { FORM } from "./form";
import { planFor } from "@core/plan";
import { viewFor } from "@core/view";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { placeOf, placesIn, searchPlaces } from "@core/places";
import { whereNow } from "@core/desk-card";
import { linkHeadWords } from "@core/link-words";
import { eblOrderHint } from "@core/parties";
import { eblCardWords, titleStepWords } from "@core/bank-words";
import { sentByWords } from "@core/doc-words";
import { originLine } from "@core/engine";
import { sheetWords } from "@core/sheet-words";
import { fmtAmount, fmtMoney, fmtPrice } from "../../web/src/lib/format";
import { creditDetails } from "@core/credit";
import { versionChanges } from "@core/doc-words";
import { partAr } from "@core/parties";
import { consigneeBox } from "@core/ebl-words";
import { submitBlockers } from "@core/procedure";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// Fixes from the by-hand eBL runs of 6 November (docs/build/RUN-PLAN.md, R22), each held here.

const AT = "2026-11-06T08:00:00.000Z";
const imp = { org: "gulf", person: "p-fatima" }, sup = { org: "ningbo", person: "p-chen" };
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const actor = (org: string) => ({ org, person: Object.values(st.people).find((p) => p.org === org && !p.left)!.id });
const item = (id: string, t: string) => { const i = file(id).checklist.find((x) => x.type === t); if (!i) throw new Error(`${t} not asked: ${file(id).checklist.map((x) => x.type).join(",")}`); return i; };
const pdf = (n: string) => ({ name: `${n}.pdf`, size: 1000, sha256: [...n].map((c) => c.charCodeAt(0).toString(16)).join("").padEnd(64, "0").slice(0, 64) });
const send = (id: string, a: { org: string; person: string }, t: string, e: Record<string, unknown>, dates?: { etd?: string; eta: string }) =>
  FORM.submitDocument(st, a, id, item(id, t).key, pdf(`${id}-${t}`), "member", dates ? { dates } as never : undefined, e as never);
const lines = [{ desc: { en: "Combined water heater, 50 l", ar: "سخان مياه مجمع، 50 لتراً" }, hs: "851610100002", qty: 1200, unit: "pcs", unitPrice: 260, value: 312000, netKg: 21600, grossKg: 24000, packages: 1200, origin: "CN", model: "DW-50" }];

const words = { L: (x: { en: string }) => x.en, lang: "en" as const, tx: (en: string) => en };
/** the supplier's step on its file, as its screen shows it */
const sellerStep = (id: string) => {
  const v = viewFor(st, "ningbo"), s = v.shipments.find((x) => x.id === id)!;
  const me = { ws: "trade", org: v.orgs.ningbo, person: v.people["p-chen"], actor: sup, admin: true, licensed: false, st: v } as unknown as Parameters<typeof planFor>[1];
  const p = planFor(s, me, Date.parse(AT), words as never);
  return { title: String(p.title ?? ""), body: String(p.body ?? ""), primary: (p.primary as { href?: string } | undefined)?.href };
};

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, sandbox: true, now: () => Date.parse(AT) }); st = seed(AT); });

describe("a credit's documents go to the bank, whatever it calls for (R22a)", () => {
  it("a credit calling for the G-mark certificate is presented once that certificate is in with the rest", () => {
    const id = COMMANDS.createShipment(st, imp, { mode: "sea", country: "CN", post: "shuwaikh", exporter: "ningbo", currency: "USD", incoterm: "CFR Shuwaikh",
      codes: ["851610100002"], share: true, broker: "mirqab", payment: "lc", billKind: "paper" } as never) as string;
    COMMANDS.answerOrder(st, sup, id, true);
    send(id, sup, "PROFORMA", { number: "PI-1", date: "2026-11-01", currency: "USD", incoterm: "CFR", total: 312000, lines, payBank: "Bank of Ningbo", payBic: "BKNBCN2N", payAccount: "6201 0122 0000 1234" });
    const bank = Object.values(st.orgs).find((o) => o.kind === "bank")!.id;
    COMMANDS.shareWithBank(st, imp, id, bank, [item(id, "PROFORMA").doc!], [item(id, "LC").key]);
    // the bank issues the credit calling for the G-mark certificate with the invoice and the bill (46A)
    send(id, actor(bank), "LC", { number: "LC-1", date: "2026-11-02", currency: "USD", total: 312000, latestShipment: "2026-12-15", validUntil: "2027-01-31",
      availableWith: "Issuing bank", presentationDays: 21, calls: ["INV", "BL", "GTEC"], consigneeAsked: "order_issuing_bank" });
    send(id, sup, "INV", { number: "INV-1", date: "2026-11-04", currency: "USD", incoterm: "CFR", total: 312000, lines, creditRef: "LC-1", payBank: "Bank of Ningbo", payBic: "BKNBCN2N", payAccount: "6201 0122 0000 1234" });
    send(id, sup, "PL", { number: "PL-1", date: "2026-11-04", lines });
    send(id, sup, "GTEC", { number: "GCTS-1", date: "2026-03-10", validUntil: "2029-03-09", issuingBody: "A GSO notified body", covers: { models: ["DW-50"] } });
    expect((st.bankSets ?? []).filter((x) => x.shipment === id)).toEqual([]);
    send(id, sup, "BL", { number: "BL-1", date: "2026-11-05", vessel: "GULF PEARL", voyage: "1", container: "MSCU1234565", packages: 1200, grossKg: 24000, pol: "Ningbo", polCode: "CNNGB", pod: "Shuwaikh Port", podCode: "KWSWK", consignee: bank }, { etd: "2026-11-05", eta: "2026-11-25" });
    const sets = (st.bankSets ?? []).filter((x) => x.shipment === id);
    expect(sets).toHaveLength(1);
    expect(sets[0].docs.map((d) => st.docs[d].type).sort()).toEqual(["BL", "GTEC", "INV"]);
    // the supplier's step is then the bank's: its originals by courier, not "nothing needed" (what R22a showed, with no set)
    expect(sellerStep(id).title).toMatch(/^Send the originals to /);
  });
});

describe("a place prints as documents write it, not UN/LOCODE's abbreviation (R22a)", () => {
  it("a file leaving Nansha reads Nansha Port, and the abbreviation still finds it", () => {
    const id = COMMANDS.createShipment(st, imp, { mode: "sea", country: "CN", locode: "CNNSA", post: "shuwaikh", exporter: "ningbo", currency: "USD", incoterm: "CIF Shuwaikh",
      codes: ["851610100002"], share: true, broker: "mirqab", payment: "advance" } as never) as string;
    expect(file(id).origin.place?.en).toBe("Nansha Port");
    expect(placeOf("KRICN")?.name).toBe("Incheon International Airport, Seoul");
    // (the town UNECE puts after a slash, after a comma: manual run 5, M74)
    expect(placeOf("FRCDG")?.name).toBe("Charles-de-Gaulle Airport, Paris");
    expect(placeOf("MQQPC")?.name).toBe("Port de Fort-de-France");
    expect(searchPlaces(placesIn("CN", { regions: {}, places: [["NSA", "Nansha Pt", "s", []]] }), "Nansha Pt", "sea").map((p) => p.code)).toEqual(["CNNSA"]);
  });
});

describe("a file whose eBL the line is drafting on a vessel reads booked on it (R22a)", () => {
  it("the desk and the seller's page say Booked on the vessel, not Not booked yet", () => {
    const id = COMMANDS.createShipment(st, imp, { mode: "sea", country: "CN", post: "shuwaikh", exporter: "ningbo", currency: "USD", incoterm: "CFR Shuwaikh",
      codes: ["851610100002"], share: true, broker: "mirqab", payment: "advance", billKind: "ebl" } as never) as string;
    COMMANDS.answerOrder(st, sup, id, true);
    expect(whereNow(file(id), Date.parse(AT)).en).toBe("Not booked yet");
    COMMANDS.askLine(st, sup, id, "pearl");
    const line = actor("pearl");
    COMMANDS.startBl(st, line, id, "form");
    COMMANDS.saveBl(st, line, id, { number: "EBL-1", booking: "BK-1", vessel: "GULF PEARL", voyage: "1", pol: "Ningbo" } as never);
    expect(file(id).etd).toBeUndefined();
    expect(whereNow(file(id), Date.parse(AT))).toEqual({ en: "Booked on GULF PEARL", ar: "حُجزت على السفينة GULF PEARL" });
    expect(linkHeadWords(st, file(id), st.orgs.ningbo, { now: Date.parse(AT) }).when.en).toBe("Booked on GULF PEARL");
  });
});

describe("the eBL draft keeps the port of loading picked from the list, with its code (Y12)", () => {
  it("the draft's save sends the place's code with its name, and the bill keeps both", () => {
    // (the line picked Ningbo, CNNBO, from the list; the draft saved the name alone, and the issued eBL carried no code, 8 November)
    const id = COMMANDS.createShipment(st, imp, { mode: "sea", country: "CN", post: "shuwaikh", exporter: "ningbo", currency: "USD", incoterm: "CFR Shuwaikh",
      codes: ["851610100002"], share: true, broker: "mirqab", payment: "advance", billKind: "ebl" } as never) as string;
    COMMANDS.answerOrder(st, sup, id, true);
    COMMANDS.askLine(st, sup, id, "pearl");
    const line = actor("pearl");
    COMMANDS.startBl(st, line, id, "form");
    COMMANDS.saveBl(st, line, id, blEdits({ ...file(id).bl!, number: "EBL-9", booking: "BK-9", vessel: "GULF PEARL", voyage: "1", pol: "Ningbo", polCode: "CNNBO" }));
    expect(file(id).bl).toMatchObject({ pol: "Ningbo", polCode: "CNNBO" });
  });
});

describe("the eBL issue form says how title passes on this file, along its banks (R22a)", () => {
  it("with no seller's bank, the bill to the issuing bank's order is handed to that bank, never between the banks", () => {
    const k = { payment: "lc" as const, bank: "nbk" };
    expect(eblOrderHint(k, "nbk").en).toMatch(/^Made out to the order of the issuing bank: the shipper hands it over to the bank/);
    expect(eblOrderHint(k, "gulf").en).toMatch(/^Title passes by endorsement in Sila: the shipper to the issuing bank/);
    for (const c of ["nbk", "gulf"]) expect(eblOrderHint(k, c).en).not.toMatch(/between the banks|its bank/);
    // a seller's bank in Sila keeps the path through it
    expect(eblOrderHint({ ...k, sellerBank: "boc" }, "nbk").en).toMatch(/between the banks/);
    // a direct collection goes to the collecting bank, on acceptance under D/A
    expect(eblOrderHint({ payment: "cad", collection: "da", bank: "nbk" }, "gulf").en).toBe("Title passes by endorsement in Sila: the shipper to the collecting bank with the documents for collection, which endorses it to the buyer on acceptance of the draft.");
  });
});

describe("the eBL's holder not verified sees why it can't pass it on (R22e)", () => {
  it("its own verification is named before the next holder's", () => {
    const doc = { id: "d1", type: "EBL", number: "EBL-1", ebl: { form: "straight", holder: "ningbo", steps: [] } } as never;
    st.orgs.ningbo = { ...st.orgs.ningbo, verified: "unverified" } as typeof st.orgs.ningbo;
    expect(titleStepWords(st, doc, { kind: "transfer", to: "gulf" }, "ningbo").notVerified?.en).toBe("Your company isn't verified on Sila yet: you pass the eBL on once it is.");
    st.orgs.ningbo = { ...st.orgs.ningbo, verified: "verified" } as typeof st.orgs.ningbo;
    expect(titleStepWords(st, doc, { kind: "transfer", to: "gulf" }, "ningbo").notVerified).toBeUndefined();
  });
});

describe("a holder not verified is asked for its verification, not to pass the eBL on (R22e)", () => {
  it("the supplier holding an eBL whose verification is on hold: its step is its verification", () => {
    const id = COMMANDS.createShipment(st, imp, { mode: "sea", country: "CN", post: "shuwaikh", exporter: "ningbo", currency: "USD", incoterm: "CFR Shuwaikh",
      codes: ["851610100002"], share: true, broker: "mirqab", payment: "open", billKind: "ebl" } as never) as string;
    COMMANDS.answerOrder(st, sup, id, true);
    send(id, sup, "PROFORMA", { number: "PI-1", date: "2026-11-01", currency: "USD", incoterm: "CFR", total: 312000, lines });
    send(id, sup, "INV", { number: "INV-1", date: "2026-11-04", currency: "USD", incoterm: "CFR", total: 312000, lines, payBank: "Bank of Ningbo", payBic: "BKNBCN2N", payAccount: "6201 0122 0000 1234" });
    send(id, sup, "PL", { number: "PL-1", date: "2026-11-04", lines });
    send(id, sup, "GTEC", { number: "GCTS-1", date: "2026-03-10", validUntil: "2029-03-09", issuingBody: "A GSO notified body", covers: { models: ["DW-50"] } });
    COMMANDS.askLine(st, sup, id, "pearl");
    const line = actor("pearl");
    COMMANDS.startBl(st, line, id, "form");
    COMMANDS.saveBl(st, line, id, { number: "EBL-1", booking: "BK-1", vessel: "GULF PEARL", voyage: "1", pol: "Ningbo", onBoard: "2026-11-05T08:00:00.000Z", eta: "2026-11-25T08:00:00.000Z",
      goods: [{ desc: "Combined water heaters, 50 l", packages: 1200, kind: "cartons", grossKg: 24000, cbm: 60, hs: "851610" }], containers: [{ no: "TCLU1234568", seal: "S1" }] } as never);
    COMMANDS.sendBlForCheck(st, line, id);
    COMMANDS.answerBl(st, sup, id, true);
    COMMANDS.issueBl(st, line, id, "ebl", true);
    expect(sellerStep(id).title).toBe("Pass the eBL on");
    st.orgs.ningbo = { ...st.orgs.ningbo, verified: "unverified", kyb: undefined } as typeof st.orgs.ningbo;
    expect(sellerStep(id)).toMatchObject({ title: "Verify your company on Sila" });
    expect(sellerStep(id).body).toMatch(/you pass it on once Sila has verified your company/);
  });
});

describe("the eBL to order's line on every path the file's banks give (R22a, every branch)", () => {
  it("credit, collection on payment or acceptance, with or without the seller's bank, to a bank's order or not; else the seller", () => {
    const h = (s: Record<string, unknown>, c?: string) => eblOrderHint(s as never, c).en;
    expect(h({ payment: "cad", collection: "da", bank: "nbk", sellerBank: "boc" })).toMatch(/to its bank for collection, then to the collecting bank, which endorses it to the buyer on acceptance of the draft/);
    expect(h({ payment: "cad", collection: "dp", bank: "nbk", sellerBank: "boc" })).toMatch(/to its bank for collection, then to the collecting bank, which endorses it to the buyer on payment/);
    expect(h({ payment: "cad", collection: "da", bank: "nbk" }, "nbk")).toMatch(/^Made out to the order of the collecting bank: .* on acceptance of the draft\.$/);
    expect(h({ payment: "cad", collection: "dp", bank: "nbk" }, "nbk")).toMatch(/^Made out to the order of the collecting bank: .* on payment\.$/);
    expect(h({ payment: "cad", collection: "dp", bank: "nbk" }, "gulf")).toMatch(/^Title passes by endorsement in Sila: the shipper to the collecting bank .* on payment\.$/);
    expect(h({ payment: "lc", bank: "nbk" })).toMatch(/the shipper to the issuing bank/);
    // with no bank, as the shipper's step says: on open account it doesn't wait to be paid (Y12, 8 Nov); a bill to the
    // buyer's order is handed over, one to the shipper's own order endorsed (the hand-over wording)
    expect(h({ payment: "open", exporter: "ningbo" }, "gulf")).toBe("Made out to the buyer's order: on open account, the shipper hands it over to the buyer in Sila with its documents, and is paid on the date agreed.");
    expect(h({ payment: "open", exporter: "ningbo" }, "ningbo")).toBe("Made out to the shipper's order: on open account, the shipper endorses it to the buyer in Sila with its documents, and is paid on the date agreed.");
    expect(h({ payment: "advance", exporter: "ningbo" }, "gulf")).toBe("Made out to the buyer's order: paid in advance, the shipper hands it over to the buyer in Sila.");
    expect(h({ payment: "advance", exporter: "ningbo" }, "ningbo")).toBe("Made out to the shipper's order: paid in advance, the shipper endorses it to the buyer in Sila.");
    expect(h({ payment: "ncv", exporter: "ningbo" }, "gulf")).toBe("Made out to the buyer's order: the shipper hands it over to the buyer in Sila.");
    for (const payment of ["open", "advance", "ncv"]) expect(h({ payment, exporter: "ningbo" }, "gulf")).not.toMatch(/until paid/);
    expect(eblOrderHint({ payment: "open", exporter: "ningbo" } as never, "gulf").ar).toBe("صادر لأمر المشتري: في الحساب المفتوح يسلّمه الشاحن إلى المشتري في صلة مع مستنداته، ويُدفع له في الموعد المتفق عليه.");
    // and in Arabic, each with its own words
    expect(eblOrderHint({ payment: "cad", collection: "da", bank: "nbk" } as never, "nbk").ar).toMatch(/^صادر لأمر البنك المحصِّل/);
  });
});

describe("a refused surrender: the holder reads who refused it and why, and surrenders again (R22e)", () => {
  it("the line refuses with its reason; the importer's step says so; surrendered again, it is accepted", () => {
    const id = COMMANDS.createShipment(st, imp, { mode: "sea", country: "CN", post: "shuwaikh", exporter: "ningbo", currency: "USD", incoterm: "CFR Shuwaikh",
      codes: ["851610100002"], share: true, broker: "mirqab", payment: "open", billKind: "ebl" } as never) as string;
    COMMANDS.answerOrder(st, sup, id, true);
    send(id, sup, "PROFORMA", { number: "PI-1", date: "2026-10-01", currency: "USD", incoterm: "CFR", total: 312000, lines });
    send(id, sup, "INV", { number: "INV-1", date: "2026-10-15", currency: "USD", incoterm: "CFR", total: 312000, lines, payBank: "Bank of Ningbo", payBic: "BKNBCN2N", payAccount: "6201 0122 0000 1234" });
    send(id, sup, "PL", { number: "PL-1", date: "2026-10-15", lines });
    send(id, sup, "GTEC", { number: "GCTS-1", date: "2026-03-10", validUntil: "2029-03-09", issuingBody: "A GSO notified body", covers: { models: ["DW-50"] } });
    COMMANDS.askLine(st, sup, id, "pearl");
    const line = actor("pearl");
    COMMANDS.startBl(st, line, id, "form");
    COMMANDS.saveBl(st, line, id, { number: "EBL-2", booking: "BK-2", vessel: "GULF PEARL", voyage: "1", pol: "Ningbo", onBoard: "2026-10-18T08:00:00.000Z", eta: "2026-11-05T08:00:00.000Z", toOrder: false,
      goods: [{ desc: "Combined water heaters, 50 l", packages: 1200, kind: "cartons", grossKg: 24000, cbm: 60, hs: "851610" }], containers: [{ no: "TCLU1234568", seal: "S1" }] } as never);
    COMMANDS.sendBlForCheck(st, line, id);
    COMMANDS.answerBl(st, sup, id, true);
    COMMANDS.issueBl(st, line, id, "ebl", true, "gma");
    const e = st.docs[file(id).bl!.doc!];
    COMMANDS.transferEbl(st, sup, id, e.id, "gulf", "", "", true);
    expect(e.ebl!.holder).toBe("gulf");
    const impStep = () => {
      const v = viewFor(st, "gulf"), s = v.shipments.find((x) => x.id === id)!;
      const me = { ws: "trade", org: v.orgs.gulf, person: v.people["p-fatima"], actor: imp, admin: true, licensed: false, st: v } as unknown as Parameters<typeof planFor>[1];
      const p = planFor(s, me, Date.parse(AT), words as never);
      return { title: String(p.title ?? ""), body: String(p.body ?? ""), primary: (p.primary as { label?: string } | undefined)?.label };
    };
    expect(impStep().title).toBe("Surrender the eBL for the delivery order");
    COMMANDS.surrenderEbl(st, imp, id, e.id);
    const agent = e.ebl!.ask!.to;
    COMMANDS.answerSurrender(st, actor(agent), id, e.id, false, "Our local charges are unpaid: invoice ASCL-KW-LC-26-5152.");
    const after = impStep(), who = st.orgs[agent].short.en;
    expect(after.title).toBe(`${who} refused the eBL's surrender`);
    expect(after.body).toBe(`"Our local charges are unpaid: invoice ASCL-KW-LC-26-5152." Put it right, then surrender the eBL again for the delivery order.`);
    expect(after.primary).toBe(`Surrender again to ${who}`);
    COMMANDS.surrenderEbl(st, imp, id, e.id);
    // (the delivery order's row: to the agent accepting the surrender, its own act; to the importer, the agent's)
    const doRow = (org: string) => submitBlockers(st, file(id), actor(org), item(id, "DO")).find((x) => x.code === "ebl_not_surrendered")?.reason.en;
    expect(doRow(agent)).toBe("The delivery order is issued once you accept the eBL's surrender for delivery");
    expect(doRow("gulf")).toBe(`The delivery order is issued once ${who} accepts the eBL's surrender for delivery`);
    COMMANDS.answerSurrender(st, actor(agent), id, e.id, true);
    expect(e.ebl!.state).toBe("surrendered");
  });
});

describe("a holder on its link that hasn't registered is asked to register, not to pass the eBL on (R22b)", () => {
  it("its step is to register, its buttons greyed say why; registered, it passes the eBL on; a straight eBL's shipper too", () => {
    for (const toOrder of [true, false]) {
      st = seed(AT);
      const id = COMMANDS.createShipment(st, imp, { mode: "sea", country: "CN", post: "shuwaikh", exporter: "ningbo", currency: "USD", incoterm: "CFR Shuwaikh",
        codes: ["851610100002"], share: true, broker: "mirqab", payment: "open", billKind: "ebl" } as never) as string;
      COMMANDS.answerOrder(st, sup, id, true);
      send(id, sup, "PROFORMA", { number: "PI-1", date: "2026-10-01", currency: "USD", incoterm: "CFR", total: 312000, lines });
      send(id, sup, "INV", { number: "INV-1", date: "2026-10-15", currency: "USD", incoterm: "CFR", total: 312000, lines, payBank: "Bank of Ningbo", payBic: "BKNBCN2N", payAccount: "6201 0122 0000 1234" });
      send(id, sup, "PL", { number: "PL-1", date: "2026-10-15", lines });
      send(id, sup, "GTEC", { number: "GCTS-1", date: "2026-03-10", validUntil: "2029-03-09", issuingBody: "A GSO notified body", covers: { models: ["DW-50"] } });
      COMMANDS.askLine(st, sup, id, "pearl");
      const line = actor("pearl");
      COMMANDS.startBl(st, line, id, "form");
      COMMANDS.saveBl(st, line, id, { number: "EBL-3", booking: "BK-3", vessel: "GULF PEARL", voyage: "1", pol: "Ningbo", onBoard: "2026-10-18T08:00:00.000Z", eta: "2026-11-05T08:00:00.000Z", toOrder,
        goods: [{ desc: "Combined water heaters, 50 l", packages: 1200, kind: "cartons", grossKg: 24000, cbm: 60, hs: "851610" }], containers: [{ no: "TCLU1234568", seal: "S1" }] } as never);
      COMMANDS.sendBlForCheck(st, line, id);
      COMMANDS.answerBl(st, sup, id, true);
      COMMANDS.issueBl(st, line, id, "ebl", true, "gma");
      const doc = st.docs[file(id).bl!.doc!];
      // the importer is told the eBL's number and who holds it, never "eBL" again under the title (manual run 10, M142)
      const told = st.notices.filter((n) => n.org === "gulf" && /issued/.test(n.title.en)).pop()!;
      expect(told.body.en).toMatch(/^EBL-3, held by Ningbo /);
      expect(told.body.ar).toMatch(/^EBL-3، لدى /);
      expect(sellerStep(id).title).toBe("Pass the eBL on");
      const next = { kind: toOrder ? "endorse" : "transfer", to: "gulf" };
      expect(titleStepWords(st, doc, next, "ningbo", file(id)).notRegistered).toBeUndefined();
      // the supplier working from its link, no account on Sila
      st.orgs.ningbo = { ...st.orgs.ningbo, member: false } as typeof st.orgs.ningbo;
      expect(sellerStep(id)).toMatchObject({ title: "Register on Sila to pass the eBL on" });
      expect(sellerStep(id).body).toBe("An eBL is held and passed only between companies registered on Sila. Register your company from this link, and you pass the eBL on once you have.");
      expect(sellerStep(id).primary).toMatch(/^\/request\/\?t=.+#register$/);
      expect(titleStepWords(st, doc, next, "ningbo", file(id)).notRegistered?.en).toBe("Register your company on Sila from this link first: you pass the eBL on once you have.");
      // registered from its link, its password e-mail not used yet: that e-mail is its step, never "Register" again (run 10, M141)
      expect(titleStepWords(st, doc, next, "ningbo", file(id), true).notRegistered?.en).toBe("Set your password from Sila's e-mail first: you pass the eBL on once you have.");
      // not verified either: both are named
      st.orgs.ningbo = { ...st.orgs.ningbo, verified: "unverified" } as typeof st.orgs.ningbo;
      expect(sellerStep(id).body).toMatch(/once you have and Sila has verified your company\.$/);
      // a bank holding it without its account: Sila's team opens it (a bank doesn't register from its link)
      st.orgs.qibla = { ...st.orgs.qibla, member: false } as typeof st.orgs.qibla;
      expect(titleStepWords(st, doc, next, "qibla", { ...file(id), payment: "lc", bank: "qibla" }).notRegistered?.en).toBe("Sila's team opens your bank's account on Sila: you pass the eBL on once it has.");
    }
  });
});

describe("an eBL to order says so in its consignee box, as the draft the shipper approved did (R22b)", () => {
  it("to the order of the party named; blank to order; a straight bill its consignee", () => {
    const doc = (form: "to_order" | "straight", consignee?: string) => ({ consignee, ebl: { form } }) as never;
    expect(consigneeBox(st, doc("to_order", "ningbo"))).toEqual({ en: "To the order of Ningbo Everbright Lighting Co., Ltd.", ar: "لأمر نينغبو إيفربرايت للإنارة المحدودة" });
    expect(consigneeBox(st, doc("to_order"))?.en).toBe("To order");
    expect(consigneeBox(st, doc("straight", "gulf"))?.en).toBe("Gulf Horizon Trading Co. W.L.L.");
    expect(consigneeBox(st, doc("straight"))).toBeUndefined();
  });
});

describe("an eBL switched to paper says who issued the originals, and to whom (R22b)", () => {
  it("the holder that asked reads they come to it; the others, to whom", () => {
    const id = COMMANDS.createShipment(st, imp, { mode: "sea", country: "CN", post: "shuwaikh", exporter: "ningbo", currency: "USD", incoterm: "CFR Shuwaikh",
      codes: ["851610100002"], share: true, broker: "mirqab", payment: "open", billKind: "ebl" } as never) as string;
    COMMANDS.answerOrder(st, sup, id, true);
    send(id, sup, "PROFORMA", { number: "PI-1", date: "2026-10-01", currency: "USD", incoterm: "CFR", total: 312000, lines });
    send(id, sup, "INV", { number: "INV-1", date: "2026-10-15", currency: "USD", incoterm: "CFR", total: 312000, lines, payBank: "Bank of Ningbo", payBic: "BKNBCN2N", payAccount: "6201 0122 0000 1234" });
    send(id, sup, "PL", { number: "PL-1", date: "2026-10-15", lines });
    send(id, sup, "GTEC", { number: "GCTS-1", date: "2026-03-10", validUntil: "2029-03-09", issuingBody: "A GSO notified body", covers: { models: ["DW-50"] } });
    COMMANDS.askLine(st, sup, id, "pearl");
    const line = actor("pearl");
    COMMANDS.startBl(st, line, id, "form");
    COMMANDS.saveBl(st, line, id, { number: "EBL-4", booking: "BK-4", vessel: "GULF PEARL", voyage: "1", pol: "Ningbo", onBoard: "2026-10-18T08:00:00.000Z", eta: "2026-11-05T08:00:00.000Z",
      goods: [{ desc: "Combined water heaters, 50 l", packages: 1200, kind: "cartons", grossKg: 24000, cbm: 60, hs: "851610" }], containers: [{ no: "TCLU1234568", seal: "S1" }] } as never);
    COMMANDS.sendBlForCheck(st, line, id);
    COMMANDS.answerBl(st, sup, id, true);
    COMMANDS.issueBl(st, line, id, "ebl", true, "gma");
    const doc = st.docs[file(id).bl!.doc!];
    COMMANDS.eblToPaper(st, sup, id, doc.id);
    const by = doc.ebl!.ask!.to, who = st.orgs[by].short.en;
    COMMANDS.answerSurrender(st, actor(by), id, doc.id, true);
    expect(doc.ebl!.state).toBe("paper");
    expect(eblCardWords(st, file(id), doc, "ningbo")!.sub?.en).toBe(`Switched to paper on 6 Nov 2026: ${who} issued the paper originals to you.`);
    expect(eblCardWords(st, file(id), doc, by)!.sub?.en).toBe("Switched to paper on 6 Nov 2026: you issued the paper originals to Ningbo Everbright Lighting.");
    // (a party named on the file that took no step on it: the seller's bank, were there one)
    file(id).sellerBank = "qibla";
    expect(eblCardWords(st, file(id), doc, "qibla")!.sub?.en).toBe(`Switched to paper on 6 Nov 2026: ${who} issued the paper originals to Ningbo Everbright Lighting.`);
  });
});

describe("the documents the seller is asked for once its proforma is in, by when they are due (run L9, D464)", () => {
  it("the bill, issued at loading, is due before arrival: not counted as due before the goods ship", () => {
    const id = COMMANDS.createShipment(st, imp, { mode: "sea", country: "CN", post: "shuwaikh", exporter: "ningbo", currency: "USD", incoterm: "CFR Shuwaikh",
      codes: ["851610100002"], share: true, broker: "mirqab", payment: "open", billKind: "paper" } as never) as string;
    COMMANDS.answerOrder(st, sup, id, true);
    send(id, sup, "PROFORMA", { number: "PI-8", date: "2026-10-01", currency: "USD", incoterm: "CFR", total: 312000, lines });
    const n = st.notices.filter((x) => x.org === "ningbo" && /has your proforma/.test(x.title.en)).at(-1)!;
    // (then each document by name, as every notice asking for documents names them: manual run 2, D612)
    expect(n.body.en).toMatch(/^\d+ documents to send: \d+ before the goods ship, and \d+ before they arrive\. Commercial invoice\. Bill of lading\./);
    expect(n.body.ar).toContain("قبل وصولها");
  });
});

describe("an eBL is a سند: masculine wherever its lines speak of it, and its line named as the line (run L10, D463)", () => {
  it("passed on, held, surrendered, issued: no feminine verb for the bill", () => {
    const id = COMMANDS.createShipment(st, imp, { mode: "sea", country: "CN", post: "shuwaikh", exporter: "ningbo", currency: "USD", incoterm: "CFR Shuwaikh",
      codes: ["851610100002"], share: true, broker: "mirqab", payment: "open", billKind: "ebl" } as never) as string;
    COMMANDS.answerOrder(st, sup, id, true);
    send(id, sup, "PROFORMA", { number: "PI-9", date: "2026-10-01", currency: "USD", incoterm: "CFR", total: 312000, lines });
    COMMANDS.askLine(st, sup, id, "pearl");
    const line = actor("pearl");
    COMMANDS.startBl(st, line, id, "form");
    COMMANDS.saveBl(st, line, id, { number: "EBL-9", booking: "BK-9", vessel: "GULF PEARL", voyage: "1", pol: "Ningbo", onBoard: "2026-10-18T08:00:00.000Z", eta: "2026-11-05T08:00:00.000Z",
      goods: [{ desc: "Combined water heaters, 50 l", packages: 1200, kind: "cartons", grossKg: 24000, cbm: 60, hs: "851610" }], containers: [{ no: "TCLU1234568", seal: "S1" }] } as never);
    COMMANDS.sendBlForCheck(st, line, id);
    COMMANDS.answerBl(st, sup, id, true);
    COMMANDS.issueBl(st, line, id, "ebl", true, "gma");
    const doc = st.docs[file(id).bl!.doc!];
    // (held by its shipper: what to do with it)
    expect(eblCardWords(st, file(id), doc, "ningbo")!.sub?.ar).toMatch(/^(سلّموه|انقلوه|ظهّروه)/);
    COMMANDS.transferEbl(st, sup, id, doc.id, "gulf", "", "", true);
    // (passed on: the shipper reads where it is now)
    expect(eblCardWords(st, file(id), doc, "ningbo")!.sub?.ar).toBe(`نُقل، وهو الآن لدى ${st.orgs.gulf.short.ar}.`);
    // (the line, its own agent at the port: named as the line, not as a shipping agent)
    const s = { ...file(id), agent: "pearl", line: "pearl" };
    expect(partAr(s, "pearl", "carrier")).toBe("الخط الملاحي");
    for (const o of ["ningbo", "gulf", "pearl"]) { const w = eblCardWords(st, file(id), doc, o); if (w?.sub) expect(w.sub.ar).not.toMatch(/(نُقلت|وهي|سُلّمت|حُوّلت|انقلوها|سلّموها|ظهّروها|تصلكم عند نقلها|لم تعد سارية)/); }
  });
});

describe("Sila's reviewer sending a supplier's application back is between Sila and the supplier (the owner, 6 November)", () => {
  it("the buyer and its broker read only that it is being verified: no reason, no notice, nothing on the file; the supplier reads why", () => {
    const note = "The registration number on the extract doesn't match the one given";
    COMMANDS.decideVerification(st, { org: "sila", person: "p-mariam" }, "KYB-0091", false, note);
    expect(st.orgs.izmir.kyb!.refused!.reasons[0].en).toBe(note);
    for (const org of ["sahara", "mirqab"]) {
      const v = viewFor(st, org);
      expect(v.orgs.izmir.kyb?.refused, org).toBeUndefined();
      // (the verifications, e-mails and audit are the server's to keep to their own company: core/projection.ts)
      expect(JSON.stringify({ orgs: v.orgs, shipments: v.shipments, notices: v.notices, docs: v.docs }), org).not.toContain(note);
      expect(v.notices.some((n) => n.org === org && /couldn't verify/.test(n.title.en)), org).toBe(false);
    }
    expect(viewFor(st, "izmir").orgs.izmir.kyb!.refused!.reasons[0].en).toBe(note);
    const f = file("SF-26-0405");
    expect(f.events.some((e) => e.action.en.includes(note) || /couldn't verify/.test(e.action.en))).toBe(false);
    expect(JSON.stringify(f.checks ?? [])).not.toContain(note);
  });
});

describe("a supplier's address mistyped when the file was opened: the importer that typed it corrects it (the owner, 6 November)", () => {
  it("the old link stops working and the order goes to the new address with a new one; another importer can't; a supplier on Sila can't be redirected", () => {
    const other = COMMANDS.inviteOrg(st, imp, "Real Lamps Co.", "CN", "sales@real-lamps.exmaple", "exporter") as string;
    const id = COMMANDS.createShipment(st, imp, { mode: "sea", country: "CN", post: "shuwaikh", exporter: other, currency: "USD", incoterm: "FOB Tianjin", codes: ["940330100000"], share: false, payment: "open" } as never) as string;
    const was = st.requests.find((r) => r.shipment === id && r.to === other)!.token;
    expect(() => COMMANDS.changeEmail(st, { org: "kap", person: Object.values(st.people).find((p) => p.org === "kap")!.id }, other, "x@else.example")).toThrow();
    COMMANDS.changeEmail(st, imp, other, "sales@real-lamps.example");
    expect(st.orgs[other].email).toBe("sales@real-lamps.example");
    const r = st.requests.find((x) => x.shipment === id && x.to === other)!;
    expect(r.token).not.toBe(was);
    expect(st.mails.some((m) => m.to === other && m.email === "sales@real-lamps.example" && m.token === r.token && /sends you an order/.test(m.subject.en))).toBe(true);
    // a company on Sila gives its own address: nobody redirects it
    expect(() => COMMANDS.changeEmail(st, imp, "ningbo", "x@else.example")).toThrow();
  });
});

describe("the importer booking its own carriage is offered the booking's dates (manual run 11, M143)", () => {
  it("EXW by air, no forwarder: its step adds the dates, and names a forwarder on its own", () => {
    const id = COMMANDS.createShipment(st, imp, { mode: "air", country: "CN", post: "airport", exporter: "ningbo", currency: "USD", incoterm: "EXW Ningbo",
      codes: ["851610100002"], share: true, broker: "mirqab", payment: "open" } as never) as string;
    COMMANDS.answerOrder(st, sup, id, true);
    send(id, sup, "PROFORMA", { number: "PI-1", date: "2026-10-01", currency: "USD", incoterm: "EXW", total: 312000, lines });
    const v = viewFor(st, "gulf"), s = v.shipments.find((x) => x.id === id)!;
    const me = { ws: "trade", org: v.orgs.gulf, person: v.people["p-fatima"], actor: imp, admin: true, licensed: true, st: v };
    const p = planFor(s, me as never, Date.parse(AT), { L: (x: { en: string }) => x.en, lang: "en", tx: (en: string) => en } as never);
    expect(p.title).toBe("Book the carriage");
    expect(p.body).toMatch(/Add the dates once booked/);
    // the act its body names is its button: the booking's dates; a forwarder it booked with is named on its own
    expect(p.primary).toEqual({ kind: "dates", label: "Add the booking's dates" });
    expect(p.secondary).toEqual({ kind: "details", label: "Name your forwarder", only: "forwarder" });
  });
});

describe("a list of documents names who sent each, never the reader itself (manual run 11, M144)", () => {
  it("its own air waybill reads without its own name; another's, with that company's", () => {
    expect(sentByWords(st, { submittedBy: "gulf" }, "gulf")).toBeUndefined();
    expect(sentByWords(st, { submittedBy: "ningbo" }, "gulf")).toEqual(st.orgs.ningbo.short);
  });
});

describe("an amount reads as documents write it (manual run 11, M145)", () => {
  it("whole, or with its currency's decimals once it has a fraction", () => {
    expect(fmtAmount(3166.4, "EUR", "en")).toBe("3,166.40");
    expect(fmtAmount(11640, "EUR", "en")).toBe("11,640");
    expect(fmtAmount(12.5, "KWD", "en")).toBe("12.500");
    expect(fmtAmount(1500.5, "JPY", "en")).toBe("1,501");
  });
});

describe("a duty-free claim names the goods' country before the agreement (manual run 12, M146)", () => {
  it("Arab goods of Iraq under GAFTA, in Arabic as a حال in the accusative", () => {
    const c = { group: "arab", country: "IQ", lines: [{ desc: { en: "Washed silica sand", ar: "رمل سيليكا مغسول" } }], proofs: [] } as never;
    expect(originLine(c).en).toBe("Duty-free as Arab goods of Iraq under GAFTA: washed silica sand");
    expect(originLine(c).ar).toBe("إعفاء من الرسوم بوصفها سلعاً عربية منشؤها العراق ضمن منطقة التجارة الحرة العربية الكبرى: رمل سيليكا مغسول");
    const gcc = { group: "gcc", country: "OM", lines: [{ desc: { en: "Tomatoes", ar: "طماطم" } }], proofs: [] } as never;
    expect(originLine(gcc).en).toBe("Duty-free as GCC national products of Oman: tomatoes");
  });
});

describe("the insurance certificate's first step says each act once (manual run 13, M147)", () => {
  it("the supplier insures the goods, gets the certificate and submits it", () => {
    const id = COMMANDS.createShipment(st, imp, { mode: "sea", country: "CN", post: "shuwaikh", exporter: "ningbo", currency: "USD", incoterm: "CIF Shuwaikh",
      codes: ["851610100002"], share: true, broker: "mirqab", payment: "open" } as never) as string;
    const it = file(id).checklist.find((i) => i.type === "INSCERT")!;
    const w = sheetWords(st, file(id), it, imp, Date.parse(AT));
    const first = w.steps[0].text;
    expect(first.en).toMatch(/ insures the goods, gets the certificate and submits it$/);
    expect(first.en).not.toMatch(/sends the certificate/);
    expect(first.ar).toMatch(/يؤمّن البضاعة ويحصل على الشهادة ثم يقدّم المستند$/);
  });
});

describe("money is written by one formatter, prices to their own decimals (manual run 13, M148)", () => {
  it("a unit price keeps the currency's decimals and as many more as it carries, to four", () => {
    expect(fmtPrice(9.6, "USD", "en")).toBe("9.60");
    expect(fmtPrice(0.085, "USD", "en")).toBe("0.085");
    expect(fmtPrice(12, "USD", "en")).toBe("12");
    expect(fmtPrice(1.25, "KWD", "en")).toBe("1.250");
    expect(fmtMoney(48600, "usd", "en")).toBe("USD 48,600");
    expect(fmtMoney(3166.4, undefined, "en")).toBe("3,166.40");
  });
  it("the credit application and a corrected version write the proforma's money that way", () => {
    const id = COMMANDS.createShipment(st, imp, { mode: "sea", country: "TR", post: "shuwaikh", exporter: "ningbo", currency: "USD", incoterm: "CIF Shuwaikh",
      codes: ["851610100002"], share: true, broker: "mirqab", payment: "lc" } as never) as string;
    const s = file(id), row = s.checklist.find((i) => i.type === "PROFORMA")!;
    const pf = { id: "pf-m148", type: "PROFORMA", number: "PI-2026-0418", currency: "USD", total: 17280, at: AT, submittedBy: "ningbo",
      lines: [{ desc: { en: "Dried apricots", ar: "مشمش مجفف" }, qty: 1800, unit: "carton", unitPrice: 9.6, value: 17280 }] } as never;
    st.docs["pf-m148"] = pf; row.doc = "pf-m148";
    const goods = creditDetails(st, s).find((r) => r.k.en === "Goods")!;
    expect(goods.v.en).toMatch(/ at USD 9\.60( · |$)/);
    expect(goods.v.ar).toMatch(/بسعر USD 9\.60( · |$)/);
    const now = { ...(pf as object), lines: [{ desc: { en: "Dried apricots", ar: "مشمش مجفف" }, qty: 1800, unit: "carton", unitPrice: 9.65, value: 17370 }], total: 17370 } as never;
    expect(versionChanges(pf, now)?.en).toMatch(/unit price 9\.60 → 9\.65/);
  });
});
