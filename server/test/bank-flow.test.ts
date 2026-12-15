import { beforeEach, describe, expect, it } from "vitest";
import { applyCredit, COMMANDS } from "@core/actions";
import { FORM } from "./form";
import { creditDetails } from "@core/credit";
import { creditChanges } from "@core/bank-words";
import { actName, againstTerms, creditMaturity, honourOf, presentBy, dueFrom } from "@core/bank";
import { docOf } from "@core/engine";
import { resetEnv, setEnv } from "@core/env";
import { flags, submitBlockers } from "@core/procedure";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { usersOf } from "@core/view";

// the bank's advice to the importer: its own document, uploaded with what it asks (the documents' amount)
const advise = (a: Parameters<typeof COMMANDS.sendAdvice>[1], file: string, setId: string, number: string) => {
  const x = (st.bankSets ?? []).find((y) => y.id === setId)!, d = dueFrom(st, x);
  COMMANDS.sendAdvice(st, a, file, setId, undefined, { number, currency: (d?.currency ?? "USD").toUpperCase(), total: d?.total ?? 1000 });
};

// Paid under a letter of credit, by Russia's practice and the ICC rules: the documents the credit calls for go on the
// seller's list, due by the last day to present; goods consigned to the bank are released to the importer only on the
// bank's word; a refusal sends the documents it names back to their sender, and a corrected set replaces the refused one.

const AT = "2026-10-01T09:00:00.000Z";
const FILE = "SF-26-0415";
const imp = { org: "kap", person: "p-kap" }, seller = { org: "siam", person: "p-somchai" }, bank = { org: "severny", person: "p-romanova" }, broker = { org: "deklarant", person: "p-belov" };
let st: State;
const file = () => st.shipments.find((s) => s.id === FILE)!;
const itemOf = (type: string) => file().checklist.find((i) => i.type === type)!;
const pdf = (n: string) => ({ name: `${n}.pdf`, size: 1000 });

beforeEach(() => { resetEnv(); st = seed(AT); setEnv({ fabricate: false }); });

describe("the documents a letter of credit calls for", () => {
  it("go on the seller's list, due by the last day to present, and come off when the credit stops calling for them", () => {
    const lc = st.docs[itemOf("LC").doc!];
    lc.calls = [...(lc.calls ?? []), "INSPECTION", "INSCERT"];
    applyCredit(st, file());
    const insp = itemOf("INSPECTION"), ins = itemOf("INSCERT");
    expect(insp.addedBy).toBe("credit");
    expect(insp.owner).toBe("siam");
    expect(ins.owner).toBe("siam");
    expect(insp.dueAt).toBe(presentBy(st, file()));
    expect(st.requests.some((r) => r.shipment === FILE && r.to === "siam" && r.state === "open" && r.keys.includes(insp.key))).toBe(true);
    expect(file().events.some((e) => /^Called for by the letter of credit/.test(e.action.en))).toBe(true);
    // the bank gets them in the seller's set; the broker has no use for an inspection certificate
    expect(usersOf(st, file(), "INSPECTION")).not.toContain("deklarant");
    lc.calls = lc.calls.filter((t) => t !== "INSPECTION");
    applyCredit(st, file());
    expect(file().checklist.some((i) => i.type === "INSPECTION")).toBe(false);
    expect(file().checklist.some((i) => i.type === "INSCERT")).toBe(true);
  });

  it("count from the on-board date a bill states, not the day it was issued (UCP 600 Art. 20(a)(ii), 14(c))", () => {
    const f = file(), lc = st.docs[itemOf("LC").doc!];
    lc.latestShipment = "2026-10-20T09:00:00.000Z"; lc.validUntil = "2026-12-31";
    const bl = st.docs[itemOf("BL").doc!];
    // issued the day after the goods went on board: the on-board date is the date of shipment
    bl.date = "2026-10-21T09:00:00.000Z"; bl.onBoard = "2026-10-20T09:00:00.000Z";
    expect(presentBy(st, f)).toMatch(/^2026-11-10/);
    const shipped = againstTerms(st, f).find((r) => r.label.en === "Shipped in time");
    expect(shipped).toMatchObject({ ok: true });
    expect(shipped?.detail.en).toMatch(/shows shipment on 20 Oct 2026/);
  });

  it("a bill marked freight collect under terms where the seller pays the carriage is held for the seller (UCP 600 Art. 14(d))", () => {
    const f = file(), bl = st.docs[itemOf("BL").doc!];
    f.incoterm = "CIF Big Port of Saint Petersburg";
    f.bl = { doc: bl.id, freight: "collect" } as unknown as typeof f.bl;
    expect(againstTerms(st, f).find((r) => r.label.en === "Freight on the bill")).toMatchObject({ ok: false, credit: true });
    f.bl = { doc: bl.id, freight: "prepaid" } as unknown as typeof f.bl;
    expect(againstTerms(st, f).find((r) => r.label.en === "Freight on the bill")).toMatchObject({ ok: true });
    // under FOB the buyer pays the carriage: nothing to say
    f.incoterm = "FOB Ningbo";
    expect(againstTerms(st, f).find((r) => r.label.en === "Freight on the bill")).toBeUndefined();
  });

  it("are due 21 days from the transport document's date; before it, by the credit's own expiry, nothing worked out from the plan", () => {
    const f = file(), lc = st.docs[itemOf("LC").doc!];
    // the transport document's date, 21 days on, whatever the plan said
    lc.latestShipment = "2026-11-30"; lc.validUntil = "2026-12-30";
    f.etd = "2026-10-20";
    const bl = st.docs[itemOf("BL").doc!];
    expect(Date.parse(presentBy(st, f)!) - Date.parse(bl.date!)).toBe(21 * 86_400_000);
    // before the date of shipment is on a transport document, the credit's own expiry: never a day worked out from the
    // day the file plans to ship (the owner, 15 November: "ship by 25 Dec and present by 8 Dec" read backwards)
    for (const t of ["BL", "EBL", "AWB", "CMR"] as const) { const d = docOf(st, f, t); if (d) Reflect.deleteProperty(d, "date"); }
    expect(presentBy(st, f)).toMatch(/^2026-12-30/);
    f.etd = "2026-12-15";
    expect(presentBy(st, f)).toMatch(/^2026-12-30/);
    lc.validUntil = "2026-12-01";
    expect(presentBy(st, f)).toMatch(/^2026-12-01/);
    // a last day on the issuing bank's weekend moves to its next banking day (UCP 600 Art. 29 a; ГК РФ ст. 193):
    // Saturday 5 December to Monday 7, whatever field 41a names; sent through the seller's bank abroad, the day stays (A2-01)
    lc.validUntil = "2026-12-05";
    expect(presentBy(st, f)).toMatch(/^2026-12-07/);
    lc.availableWith = "Bank of China, Ningbo Branch";
    expect(presentBy(st, f)).toMatch(/^2026-12-07/);
    expect(presentBy(st, f, "Bank of China, Ningbo Branch")).toMatch(/^2026-12-05/);
  });

  it("are never asked twice: what the checklist holds already isn't added", () => {
    const before = file().checklist.length;
    applyCredit(st, file());
    expect(file().checklist.length).toBe(before);
  });
});

describe("goods consigned to the bank", () => {
  const consignToBank = () => {
    COMMANDS.returnItem(st, imp, FILE, itemOf("BL").key, { en: "Made out to the bank's order, as the credit says" });
    FORM.submitDocument(st, seller, FILE, itemOf("BL").key, pdf("BL"), "link", undefined, { number: "BL-0415-2", consignee: "severny" });
  };

  it("wait for the bank's release before the delivery order", () => {
    consignToBank();
    expect(file().bankHold?.bank).toBe("severny");
    expect(flags(submitBlockers(st, file(), broker, itemOf("DO"))).map((f) => f.code)).toContain("bank_release");
    expect(() => COMMANDS.releaseGoods(st, imp, FILE, "REL-1")).toThrow(/Only the bank/);
    COMMANDS.releaseGoods(st, bank, FILE, "QB-REL-77");
    expect(file().bankHold?.released?.ref).toBe("QB-REL-77");
    expect(flags(submitBlockers(st, file(), broker, itemOf("DO"))).map((f) => f.code)).not.toContain("bank_release");
    // worded as the bank releases by the bill's form: by sea it endorses the bill of lading to the importer
    expect(file().events.some((e) => /^Severny Kapital Bank (endorsed the bill of lading to|gave its release to|released the goods to) /.test(e.action.en))).toBe(true);
    expect(() => COMMANDS.releaseGoods(st, bank, FILE, "QB-REL-78")).toThrow(/once/);
  });

  it("the agent asked for the delivery order after arrival hears it goes out on the bank's release (manual run 26)", () => {
    consignToBank();
    file().eta = new Date(Date.parse(AT) - 86_400_000).toISOString();
    setEnv({ fabricate: false, now: () => Date.parse(AT) });
    COMMANDS.askForOrder(st, imp, FILE, { name: "Harbour Line Agencies", email: "do@harbour-agencies.example", country: "RU" });
    // (an agent not on Sila hears it by its link's e-mail)
    const told = st.mails.filter((m) => m.to === file().agent && m.body).at(-1)!;
    expect(told.body!.en).toMatch(/^The goods are in: issue the delivery order into this file on the release of Severny Kapital Bank, the consignee, once its charges are paid/);
  });
  it("by a paper bill to its order, are released by the bank's endorsement only once it holds the originals presented to it", () => {
    consignToBank();
    const set = COMMANDS.makeBankSet(st, seller, FILE, [itemOf("INV").doc!, itemOf("BL").doc!], { bank: "Siam Commercial Bank", ref: "" })!;
    COMMANDS.presentBankSet(st, seller, FILE, set, "");
    // presented as scans, the originals still on their way: a bank endorses only a bill it holds
    expect(() => COMMANDS.releaseGoods(st, bank, FILE, "QB-REL-79")).toThrow(/aren't with you yet/);
    expect(file().bankHold?.released).toBeUndefined();
    COMMANDS.receiveOriginals(st, bank, FILE, set, "QB-IN-79");
    COMMANDS.releaseGoods(st, bank, FILE, "QB-REL-79");
    expect(file().bankHold?.released?.ref).toBe("QB-REL-79");
  });

  it("endorsed to the importer once the bank took the documents up, the documents go with the bill: one release", () => {
    consignToBank();
    const set = COMMANDS.makeBankSet(st, seller, FILE, [itemOf("INV").doc!, itemOf("BL").doc!], { bank: "Siam Commercial Bank", ref: "" })!;
    COMMANDS.presentBankSet(st, seller, FILE, set, "");
    COMMANDS.receiveOriginals(st, bank, FILE, set, "QB-IN-81");
    COMMANDS.recordBankAct(st, bank, FILE, set, "complying", "QB-EX-81");
    COMMANDS.releaseGoods(st, bank, FILE, "QB-REL-81");
    expect((st.bankSets ?? []).find((x) => x.id === set)?.acts?.at(-1)).toMatchObject({ kind: "released", ref: "QB-REL-81" });
    expect(file().bankHold?.released?.ref).toBe("QB-REL-81");
  });

  it("are released when the bank releases the documents presented to it", () => {
    consignToBank();
    const set = COMMANDS.makeBankSet(st, seller, FILE, [itemOf("INV").doc!, itemOf("BL").doc!], { bank: "Siam Commercial Bank", ref: "" })!;
    COMMANDS.presentBankSet(st, seller, FILE, set, "");
    COMMANDS.receiveOriginals(st, bank, FILE, set, "QB-IN-1");
    COMMANDS.recordBankAct(st, bank, FILE, set, "complying", "QB-EX-1");
    advise(bank, FILE, set, "ADV-QB-EX-1");
    const seen = new Set(st.notices);
    COMMANDS.recordBankAct(st, bank, FILE, set, "released", "QB-REL-2");
    expect(file().bankHold?.released?.ref).toBe("QB-REL-2");
    // one act, one notice to the importer: the documents' release, the endorsed bill with it (manual run 13, M152)
    const fresh = st.notices.filter((n) => !seen.has(n));
    expect(fresh.filter((n) => n.org === "kap")).toHaveLength(1);
    expect(fresh.filter((n) => n.org === "kap" && /endorsed the bill of lading to you/.test(n.title.en))).toHaveLength(0);
  });
});

describe("a refusal", () => {
  it("returns the documents it names to their sender, and the corrected set replaces the refused one", () => {
    const inv = itemOf("INV").doc!;
    const first = COMMANDS.makeBankSet(st, seller, FILE, [inv, itemOf("BL").doc!], { bank: "Siam Commercial Bank", ref: "" })!;
    COMMANDS.presentBankSet(st, seller, FILE, first, "");
    COMMANDS.receiveOriginals(st, bank, FILE, first, "IN-1");
    expect(() => COMMANDS.recordBankAct(st, bank, FILE, first, "complying", "QB-1", "", [inv])).toThrow(/only with a refusal/);
    COMMANDS.recordBankAct(st, bank, FILE, first, "discrepant", "QB-DISC-1", "Invoice exceeds the credit amount", [inv], { disposal: "holding" });
    expect(itemOf("INV").state).toBe("needs_correction");
    expect(itemOf("INV").returnedBy).toBe("p-romanova");
    expect(itemOf("INV").reason?.en).toMatch(/Invoice exceeds the credit amount/);
    // the seller works from its link: it hears by e-mail, with the bank's words
    const told = [...st.mails, ...st.notices.map((n) => ({ to: n.org, subject: n.title }))];
    expect(told.some((m) => m.to === "siam" && /Severny Kapital Bank refused the documents/.test(m.subject.en))).toBe(true);
    // the seller corrects it and presents again
    FORM.submitDocument(st, seller, FILE, itemOf("INV").key, pdf("INV-2"), "link", undefined, { number: "INV-0415-2" });
    expect(itemOf("INV").state).not.toBe("needs_correction");
    const second = COMMANDS.makeBankSet(st, seller, FILE, [itemOf("INV").doc!, itemOf("BL").doc!], { bank: "Siam Commercial Bank", ref: "" })!;
    COMMANDS.presentBankSet(st, seller, FILE, second, "");
    const old = st.bankSets!.find((x) => x.id === first)!;
    expect(old.replacedBy).toBe(second);
    // the bank held the refused documents: it still has the bill's original, so only the corrected invoice goes again
    expect(st.bankSets!.find((x) => x.id === second)!.kept).toEqual([itemOf("BL").doc!]);
    expect(() => COMMANDS.recordBankAct(st, bank, FILE, first, "released", "QB-2")).toThrow(/next step/);
    // the corrected documents' originals reach the bank too before it examines them again
    expect(() => COMMANDS.recordBankAct(st, bank, FILE, second, "complying", "QB-EX-2")).toThrow(/next step/);
    COMMANDS.receiveOriginals(st, bank, FILE, second, "IN-1");
    COMMANDS.recordBankAct(st, bank, FILE, second, "complying", "QB-EX-2");
    advise(bank, FILE, second, "ADV-QB-EX-2");
    // a presentation the bank took up isn't presented again
    const third = COMMANDS.makeBankSet(st, seller, FILE, [itemOf("INV").doc!], { bank: "Siam Commercial Bank", ref: "" })!;
    expect(() => COMMANDS.presentBankSet(st, seller, FILE, third, "")).toThrow(/already took up/);
  });
});

describe("a company Sila hasn't verified", () => {
  it("finishes registering and nothing else", () => {
    st.orgs.kap.verified = "pending";
    expect(() => COMMANDS.cancelShipment(st, imp, FILE, "No longer needed")).toThrow(/verifying your company/);
    expect(() => COMMANDS.setDistribution(st, imp, FILE, true)).toThrow(/verifying your company/);
    st.orgs.deklarant.verified = "pending";
    expect(() => COMMANDS.prepareDeclaration(st, broker, FILE)).toThrow(/verifying your company/);
    // its own details stay its to keep
    expect(() => COMMANDS.markRead(st, imp, "trade")).not.toThrow();
    st.orgs.kap.verified = "verified";
    expect(() => COMMANDS.setDistribution(st, imp, FILE, true)).not.toThrow();
  });
});

describe("how a credit is honoured, and the day it falls due (UCP 600 Art. 2 Honour, 6 b; В-26)", () => {
  const on = { bl: "2026-12-01", invoice: "2026-11-28", presentation: "2026-12-10" };
  it("creditMaturity: every form, and every day the term runs from", () => {
    expect(creditMaturity(undefined, on)).toBeUndefined();
    expect(creditMaturity({}, on)).toBeUndefined(); // (no form stated, no date)
    expect(creditMaturity({ availableBy: "payment" }, on)).toBe("2026-12-10");
    expect(creditMaturity({ availableBy: "negotiation" }, on)).toBe("2026-12-10");
    expect(creditMaturity({ availableBy: "payment" }, {})).toBeUndefined();
    const term = (from: "sight" | "bl" | "invoice" | "presentation") => creditMaturity({ availableBy: "deferred", tenor: { days: 90, from } }, on)?.slice(0, 10);
    expect(term("bl")).toBe("2027-03-01");
    expect(term("invoice")).toBe("2027-02-26");
    expect(term("presentation")).toBe("2027-03-10");
    expect(term("sight")).toBe("2027-03-10");
    expect(creditMaturity({ availableBy: "acceptance", tenor: { days: 60, from: "bl" } }, { presentation: "2026-12-10" })).toBeUndefined(); // (the transport document isn't in yet)
    expect(creditMaturity({ availableBy: "acceptance", tenor: { days: 60, from: "presentation" } }, on)?.slice(0, 10)).toBe("2027-02-08");
    expect(creditMaturity({ availableBy: "mixed", tenor: { days: 30, from: "invoice" } }, on)?.slice(0, 10)).toBe("2026-12-28");
    expect(creditMaturity({ availableBy: "mixed" }, on)).toBeUndefined(); // (a mixed credit with no term of its own: nothing to count)
  });
  it("actName: the credit is honoured; a deferred payment or an acceptance says what the bank took up, and its due day", () => {
    const lc = { payment: "lc" } as never;
    expect(actName(lc, "complying").ru).toBe("Соответствующее представление, аккредитив исполнен"); // (no form: no «оплачено»)
    expect(actName(lc, "complying", undefined, undefined, { by: "payment" }).ru).not.toMatch(/оплачен/);
    expect(actName(lc, "complying", undefined, undefined, { by: "deferred", due: "2027-03-01" }).ru).toMatch(/^Соответствующее представление, принято обязательство отсроченного платежа, срок .*2027/);
    expect(actName(lc, "complying", undefined, undefined, { by: "acceptance" }).en).toBe("Complying presentation, draft accepted");
    expect(actName(lc, "complying", [{ kind: "discrepant" }, { kind: "complying" }], undefined, { by: "deferred", due: "2027-03-01" }).ru).toMatch(/^Исполнено после отказа приказодателя от возражений: принято обязательство отсроченного платежа/);
  });
  it("the file's own credit gives its form and the day: honourOf", () => {
    const f = st.shipments.find((x) => x.id === "SF-26-0415")!, k = st.docs[f.checklist.find((i) => i.type === "LC")!.doc!];
    expect(honourOf(st, f)).toEqual({});
    Object.assign(k, { availableBy: "deferred", tenorDays: 30, tenorFrom: "invoice" });
    const inv = st.docs[f.checklist.find((i) => i.type === "INV")!.doc!]; inv.date = "2026-11-28";
    expect(honourOf(st, f)).toEqual({ by: "deferred", due: expect.stringMatching(/^2026-12-28/) });
    // (said in the credit's data once it is in, and in an amendment's changes)
    expect(creditDetails(st, f).find((r) => /Honoured/.test(r.k.en))?.v.en).toBe("By deferred payment, 30 days after the invoice's date; due 28 Dec 2026");
    expect(creditChanges({ ...k, availableBy: "payment", tenorDays: undefined, tenorFrom: undefined } as never, k).map((r) => r.label.en)).toContain("Honoured (field 41a)");
  });
});
