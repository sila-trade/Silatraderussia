import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { FORM } from "./form";
import { creditConfirmed, creditOf } from "@core/bank";
import { creditNote } from "@core/doc-words";
import { canRecordCreditCancel, canReturn } from "@core/policy";
import { amendmentCard } from "@core/bank-card";
import { askedItemLine } from "@core/link-words";
import { amendmentWaiting, amendmentsWaiting, isActionable } from "@core/engine";
import { fromPrevious, uploadStartsFrom } from "@core/entry-rules";
import { sentBack } from "@core/rows";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { seesDoc, viewFor } from "@core/view";
import { planFor } from "@core/plan";
import { prepareBlockers, submitBlockers } from "@core/procedure";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { withProducts } from "./products";

// Under a letter of credit the order is the trade's: the supplier's proforma first, the importer applies to its bank
// with it, the bank issues the credit, and only then is the supplier asked for what it ships and presents under it. A
// credit counts once its bank uploads it (the beneficiary's own bank authenticates it when advising, outside Sila); an amendment binds the supplier once it accepts it; the bank may
// decline. The credit and its papers stay between the sale's parties and their banks. The delivery order comes after
// the goods arrive.

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" }, supplier = { org: "ningbo", person: "p-chen" };
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const item = (id: string, t: string) => file(id).checklist.find((i) => i.type === t)!;
const asked = (id: string) => st.requests.find((r) => r.shipment === id && r.to === "ningbo");
const pdf = (n: string) => ({ name: `${n}.pdf`, size: 1000, sha256: n.charCodeAt(0).toString(16).padStart(2, "0").repeat(32) });
const open = () => COMMANDS.createShipment(st, imp, withProducts({
  mode: "sea", country: "IN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CIF Saint Petersburg",
  codes: ["1006302100"], share: true, broker: "tpartner", payment: "lc", billKind: "swb",
})) as string;
/** the supplier's proforma invoice, which the importer applies for the credit with (bank.ts creditWaitsForSale) */
const proformaIn = (id: string) => { const pi = item(id, "PROFORMA"); if (pi && !pi.doc) FORM.submitDocument(st, supplier, id, pi.key, pdf("pi"), "link", undefined, { number: "PI-1" }); };
/** the importer's bank, from the seed, sends the credit in on its link */
const fromBank = (id: string, number: string) => {
  proformaIn(id);
  COMMANDS.shareWithBank(st, imp, id, "severny", [], [item(id, "LC").key]);
  const bank = file(id).bank!, desk = { org: bank, person: Object.values(st.people).find((p) => p.org === bank)!.id };
  FORM.submitDocument(st, desk, id, item(id, "LC").key, pdf("lc"), "link", undefined, { number, currency: "USD", total: 30000 });
};
/** the importer's bank, on its link, asked for the credit */
const bankOn = (id: string) => {
  proformaIn(id);
  COMMANDS.shareWithBank(st, imp, id, { name: "Sila Test Bank", email: "tester@example.com", country: "RU" }, [], [item(id, "LC").key]);
  const bank = file(id).bank!;
  return { bank, desk: { org: bank, person: Object.values(st.people).find((p) => p.org === bank)!.id } };
};

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false }); st = seed(AT); });

describe("under a letter of credit", () => {
  it("the supplier is asked for its proforma first, and for nothing else until the credit is in", () => {
    const id = open();
    expect(asked(id)?.keys).toEqual([item(id, "PROFORMA").key]);
    FORM.submitDocument(st, supplier, id, item(id, "PROFORMA").key, pdf("pi"), "link", undefined, { number: "PI-1" });
    expect(item(id, "PROFORMA").doc).toBeDefined();
    // nobody asks it for the rest meanwhile: not the importer's reminder, not Sila's
    expect(() => COMMANDS.requestItems(st, imp, id, "ningbo", [item(id, "INV").key])).toThrow(expect.objectContaining({ code: "wait_for_credit" }));
    for (const i of file(id).checklist) if (i.owner === "ningbo") i.dueAt = "2026-10-02T09:00:00.000Z";
    COMMANDS.remindDue(st, { org: "sila", person: "system" });
    expect(asked(id)?.keys).toEqual([item(id, "PROFORMA").key]);
    // sending before the credit is the seller's call: a flag, kept with the banks' steps
    FORM.submitDocument(st, supplier, id, item(id, "INV").key, pdf("inv"), "link", undefined, { number: "INV-1" });
    expect(file(id).wentAhead?.some((w) => w.step === "credit:early")).toBe(true);
    const broker = viewFor(st, "tpartner").shipments.find((x) => x.id === id)!;
    expect(broker.wentAhead?.some((w) => w.step === "credit:early")).toBeFalsy();
  });

  it("the credit is applied for with the proforma, and once it counts the supplier is asked for the rest", () => {
    const id = open();
    // (before the proforma is in, the importer's bank isn't asked for the credit: c49)
    expect(() => COMMANDS.shareWithBank(st, imp, id, "severny", [], [item(id, "LC").key])).toThrow(expect.objectContaining({ code: "wait_for_proforma" }));
    fromBank(id, "ILC-26-9");
    expect(item(id, "PROFORMA").doc).toBeDefined();
    expect(file(id).creditAskedAt).toBeDefined();
    expect(asked(id)!.keys).toEqual(expect.arrayContaining([item(id, "INV").key]));
  });

  it("a credit counts as soon as the bank uploads it: Sila doesn't vouch for the bank, the supplier's own bank does", () => {
    setEnv({ sandbox: true });
    const id = open();
    FORM.submitDocument(st, supplier, id, item(id, "PROFORMA").key, pdf("pi"), "link", undefined, { number: "PI-1" });
    const { desk } = bankOn(id);
    FORM.submitDocument(st, desk, id, item(id, "LC").key, pdf("lc"), "link", undefined, { number: "STB-ILC-1", currency: "USD", total: 30000 });
    expect(file(id).creditAskedAt).toBeDefined();
    expect(asked(id)!.keys).toEqual(expect.arrayContaining([item(id, "INV").key]));
  });

  it("the importer's own copy counts only where its bank doesn't work on Sila and can't put the credit in itself", () => {
    const id = open();
    // the bank named, asked for nothing yet: off Sila, the importer's copy is how the credit reaches the file
    file(id).bank = "severny";
    FORM.submitDocument(st, imp, id, item(id, "LC").key, pdf("lc0"), "member", undefined, { number: "ILC-26-5", currency: "USD", total: 30000 });
    expect(creditConfirmed(st, file(id))).toBe(true);
    // the same bank working on Sila puts its credit in itself: the importer's copy is the buyer's word (QA CF-03)
    st.orgs.severny.member = true;
    expect(creditConfirmed(st, file(id))).toBe(false);
  });

  it("rechecking the files on a restart asks no one and e-mails no one, even where a credit came in and the supplier wasn't asked", () => {
    setEnv({ sandbox: true });
    const id = open();
    FORM.submitDocument(st, supplier, id, item(id, "PROFORMA").key, pdf("pi"), "link", undefined, { number: "PI-1" });
    const { desk } = bankOn(id);
    FORM.submitDocument(st, desk, id, item(id, "LC").key, pdf("lc"), "link", undefined, { number: "STB-ILC-1", currency: "USD", total: 30000 });
    // as a file held under an earlier rule stood: the credit in, the supplier never asked under it
    delete file(id).creditAskedAt;
    const r = asked(id)!; r.keys = [item(id, "PROFORMA").key];
    const before = { requests: JSON.stringify(st.requests), mails: st.mails.length };
    COMMANDS.recheckFiles(st, { org: "sila", person: "system" });
    expect(file(id).creditAskedAt).toBeUndefined();
    expect(JSON.stringify(st.requests)).toBe(before.requests);
    expect(st.mails.length).toBe(before.mails);
  });

  it("once the credit counts, the supplier is asked once for everything, and sees the credit; the importer never sends it on", () => {
    const id = open();
    // the importer's own copy of a credit is the buyer's word, not the bank's: the supplier isn't asked to ship on it, nor
    // can a set be made under it (UCP 600 Art. 4(b), 7(b); QA CF-03)
    FORM.submitDocument(st, imp, id, item(id, "LC").key, pdf("lc0"), "member", undefined, { number: "FAKE-LC-1", currency: "USD", total: 30000 });
    expect(asked(id)!.keys).toEqual([item(id, "PROFORMA").key]);
    expect(file(id).creditAskedAt).toBeUndefined();
    // the bank that issued it sends it in, and it counts
    fromBank(id, "ILC-26-1");
    const r = asked(id)!;
    expect(r.keys).toEqual(expect.arrayContaining([item(id, "INV").key]));
    expect(seesDoc(st, file(id), "ningbo", item(id, "LC").doc!)).toBe(true);
    FORM.submitDocument(st, supplier, id, item(id, "INV").key, pdf("inv"), "link", undefined, { number: "INV-1" });
    // the credit is no one's to be sent: not the broker's, not customs', not an agency's
    for (const org of ["tpartner", "fts", "rsn", "rpn"]) expect(seesDoc(st, file(id), org, item(id, "LC").doc!)).toBe(false);
  });

  it("the broker, customs and the agencies see no step of the banking, and the history still checks", () => {
    const id = open();
    fromBank(id, "ILC-26-2");
    for (const org of ["tpartner", "fts"]) {
      const v = viewFor(st, org).shipments.find((x) => x.id === id)!;
      expect(v.checklist.some((i) => i.type === "LC")).toBe(false);
      expect(JSON.stringify(v.events)).not.toContain("ILC-26-2");
      expect(v.events.every((e) => !e.withheld)).toBe(true);
      // a step after one left out carries that step's fingerprint
      for (const e of v.events) if (e.prev) expect(file(id).events.find((x) => x.seq === e.seq - 1)?.hash).toBe(e.prev);
    }
  });

  it("an amendment binds the supplier only once it accepts it", () => {
    setEnv({ sandbox: true });
    const id = open();
    const { bank, desk } = bankOn(id);
    st.orgs[bank].verified = "verified";
    FORM.submitDocument(st, desk, id, item(id, "LC").key, pdf("lc"), "link", undefined, { number: "STB-ILC-2", currency: "USD", total: 30000 });
    expect(creditOf(st, file(id))?.amount).toBe(30000);
    FORM.submitDocument(st, desk, id, item(id, "LC").key, pdf("lc2"), "link", undefined, { number: "STB-ILC-2", currency: "USD", total: 36000, amendment: "1" });
    // pending: the credit stands as it was
    expect(creditOf(st, file(id))?.amount).toBe(30000);
    const amended = item(id, "LC").doc!;
    COMMANDS.answerAmendment(st, supplier, id, amended, true);
    expect(creditOf(st, file(id))?.amount).toBe(36000);
  });

  it("the bank may decline to issue the credit: it is the importer's to arrange again", () => {
    setEnv({ sandbox: true });
    const id = open();
    const { desk } = bankOn(id);
    COMMANDS.declineCredit(st, desk, id, "STB-DEC-1", "Limit not available");
    expect(item(id, "LC").owner).toBe("gorizont");
    expect(st.notices.some((n) => n.org === "gorizont" && /declined the letter of credit/.test(n.title.en))).toBe(true);
  });

  it("a bank that declines is no longer the file's bank: its space closes and the importer names another", () => {
    setEnv({ sandbox: true });
    const id = open();
    const { bank, desk } = bankOn(id);
    COMMANDS.declineCredit(st, desk, id, "STB-DEC-2", "Limit not available");
    expect(file(id).bank).toBeUndefined();
    expect(st.requests.some((r) => r.shipment === id && r.to === bank && r.state === "open")).toBe(false);
    // the decline is between the importer and that bank: not the supplier's to read
    const sup = viewFor(st, "ningbo").shipments.find((x) => x.id === id)!;
    expect(JSON.stringify(sup.events)).not.toContain("STB-DEC-2");
  });

  it("an amendment asked of the bank leaves the credit standing, from the credit in force", () => {
    setEnv({ sandbox: true });
    const id = open();
    const { bank, desk } = bankOn(id);
    st.orgs[bank].verified = "verified";
    FORM.submitDocument(st, desk, id, item(id, "LC").key, pdf("lc"), "link", undefined, { number: "STB-ILC-3", currency: "USD", total: 30000 });
    COMMANDS.returnItem(st, imp, id, item(id, "LC").key, { en: "Extend the latest shipment date" });
    expect(item(id, "LC").state).toBe("checked");
    expect(item(id, "LC").amendAsked).toBeDefined();
    // an issued credit isn't declined
    expect(() => COMMANDS.declineCredit(st, desk, id, "X", "Y")).toThrow();
    // what the importer asked its bank stays between them
    expect(viewFor(st, "ningbo").shipments.find((x) => x.id === id)!.checklist.find((i) => i.type === "LC")?.amendAsked).toBeUndefined();
    FORM.submitDocument(st, desk, id, item(id, "LC").key, pdf("lc2"), "link", undefined, { number: "STB-ILC-3", currency: "USD", total: 36000, amendment: "1" });
    expect(item(id, "LC").amendAsked).toBeUndefined();
    // nor does an upload without its number replace it while it waits: the bank is bound by it (UCP 600, Art. 10(b); D438)
    expect(() => FORM.submitDocument(st, desk, id, item(id, "LC").key, pdf("lc2"), "link", undefined, { number: "STB-ILC-3", currency: "USD", total: 30000 }))
      .toThrow(expect.objectContaining({ code: "amendment_open" }));
    expect(st.docs[item(id, "LC").doc!].amendment?.state).toBe("pending");
    // the bank's form starts its correction from the amendment that waits, under its number
    expect(amendmentWaiting(st, file(id))?.id).toBe(item(id, "LC").doc);
    expect(uploadStartsFrom(st, file(id), item(id, "LC"))?.id).toBe(amendmentWaiting(st, file(id))?.id);
    expect(fromPrevious({}, amendmentWaiting(st, file(id))!)).toMatchObject({ amendment: "1", total: 36000 });
    // a correction of any other document starts from what Sila reads from the new file alone: nothing of the version it
    // replaces, a hand-entered value the reader didn't read among them, is sent again unseen (the owner, 21 December 2026)
    FORM.submitDocument(st, supplier, id, item(id, "INV").key, pdf("inv"), "link", undefined, { number: "INV-9" });
    COMMANDS.returnItem(st, imp, id, item(id, "INV").key, { en: "Wrong price" });
    expect(sentBack(item(id, "INV"))).toBe(true);
    expect(uploadStartsFrom(st, file(id), item(id, "INV"))).toBeUndefined();
    COMMANDS.answerAmendment(st, supplier, id, item(id, "LC").doc!, false);
    expect(creditOf(st, file(id))?.amount).toBe(30000);
  });

  it("several amendments wait at once, each answered whole: the credit is the one issued with those accepted (UCP 600 Art. 10; QA CF-04)", () => {
    setEnv({ sandbox: true });
    const id = open();
    const { bank, desk } = bankOn(id);
    st.orgs[bank].verified = "verified";
    const lc = { number: "STB-ILC-8", currency: "USD", total: 30000, latestShipment: "2026-11-10" };
    FORM.submitDocument(st, desk, id, item(id, "LC").key, pdf("lc"), "link", undefined, lc);
    FORM.submitDocument(st, desk, id, item(id, "LC").key, pdf("lc2"), "link", undefined, { ...lc, total: 36000, amendment: "1" });
    // the bank's form for the next starts from the one before it, waiting or not, and records what it changes
    FORM.submitDocument(st, desk, id, item(id, "LC").key, pdf("lc3"), "link", undefined, { ...lc, total: 36000, latestShipment: "2026-11-30", amendment: "2" });
    expect(amendmentsWaiting(st, file(id)).map((d) => [d.amendment?.no, d.amendment?.changed])).toEqual([["1", ["total"]], ["2", ["latestShipment"]]]);
    // a number on the credit already is not a new amendment; an upload without one corrects nothing while they wait
    expect(() => FORM.submitDocument(st, desk, id, item(id, "LC").key, pdf("lc4"), "link", undefined, { ...lc, total: 40000, amendment: "1" }))
      .toThrow(expect.objectContaining({ code: "amendment_open" }));
    expect(() => FORM.submitDocument(st, desk, id, item(id, "LC").key, pdf("lc4"), "link", undefined, lc)).toThrow(expect.objectContaining({ code: "amendment_open" }));
    // the supplier answers the first issued, reading only what it changes against the credit in force
    expect(amendmentCard(st, file(id), supplier)!.changes.map((c) => c.label.en)).toEqual(["Amount"]);
    const [a1, a2] = amendmentsWaiting(st, file(id));
    COMMANDS.answerAmendment(st, supplier, id, a1.id, false);
    expect(amendmentCard(st, file(id), supplier)!.changes.map((c) => `${c.label.en}: ${c.now.en}`)).toEqual([expect.stringMatching(/^Latest shipment: 30 /)]);
    COMMANDS.answerAmendment(st, supplier, id, a2.id, true);
    // the amount the first would have raised stays as issued; the second's date stands
    expect(creditOf(st, file(id))).toMatchObject({ amount: 30000, latestShipment: "2026-11-30" });
  });

  it("an amendment that only allows partial shipments: an amendment, never a correction, and the supplier reads what it changes (B1)", () => {
    setEnv({ sandbox: true });
    const id = open();
    const { bank, desk } = bankOn(id);
    st.orgs[bank].verified = "verified";
    const lc = { number: "STB-ILC-5", currency: "USD", total: 37400, tolerance: 5, partials: "not allowed" as const };
    FORM.submitDocument(st, desk, id, item(id, "LC").key, pdf("lc"), "link", undefined, lc);
    // the same credit with partial shipments allowed changes its terms (field 43P): it goes as an amendment
    expect(() => FORM.submitDocument(st, desk, id, item(id, "LC").key, pdf("lc2"), "link", undefined, { ...lc, partials: "allowed" }))
      .toThrow(expect.objectContaining({ code: "terms_changed" }));
    // so does transshipment prohibited (field 43T; QA CF-08)
    expect(() => FORM.submitDocument(st, desk, id, item(id, "LC").key, pdf("lc2"), "link", undefined, { ...lc, transship: "not allowed" }))
      .toThrow(expect.objectContaining({ code: "terms_changed" }));
    FORM.submitDocument(st, desk, id, item(id, "LC").key, pdf("lc2"), "link", undefined, { ...lc, partials: "allowed", amendment: "01" });
    const card = amendmentCard(st, file(id), supplier)!;
    expect(card.changes.map((c) => `${c.label.en}: ${c.was.en} → ${c.now.en}`)).toEqual(["Partial shipments: Not allowed → Allowed"]);
    // on the bank's own row it reads as amended, not corrected
    const row = askedItemLine(st, file(id), item(id, "LC"), st.orgs[bank], { open: false, now: Date.parse(AT) });
    expect(row?.en).toMatch(/^Amended /);
  });

  it("a credit its bank took up the documents under and released is used: nothing of it is amended after", () => {
    setEnv({ sandbox: true });
    const id = open();
    const { bank, desk } = bankOn(id);
    st.orgs[bank].verified = "verified";
    FORM.submitDocument(st, desk, id, item(id, "LC").key, pdf("lc"), "link", undefined, { number: "STB-ILC-4", currency: "USD", total: 30000 });
    // (the bank's release of the documents settles its part: banking acts set it)
    file(id).bankSettled = AT;
    expect(() => FORM.submitDocument(st, desk, id, item(id, "LC").key, pdf("lc2"), "link", undefined, { number: "STB-ILC-4", currency: "USD", total: 36000, amendment: "1" }))
      .toThrow(expect.objectContaining({ code: "credit_used" }));
    // and the bank's link offers no new version of it (the run on hosted, 30 October: "Send a corrected version" stayed)
    expect(submitBlockers(st, file(id), desk, item(id, "LC")).map((b) => b.code)).toContain("credit_used");
  });

  it("the credit's terms never reach the declaration, nor the broker's or customs' view", () => {
    const id = open();
    FORM.submitDocument(st, imp, id, item(id, "LC").key, pdf("lc"), "member", undefined, { number: "ILC-26-5", currency: "USD", total: 30000 });
    FORM.submitDocument(st, supplier, id, item(id, "INV").key, pdf("inv"), "link", undefined, { number: "INV-5", currency: "USD", total: 31000 });
    expect(file(id).checks.find((c) => c.key === "credit")?.state).toBe("fail");
    for (const org of ["tpartner", "fts"]) {
      const v = viewFor(st, org);
      const x = v.shipments.find((y) => y.id === id)!;
      expect(JSON.stringify(x)).not.toMatch(/ILC-26-5|30,000/);
      expect(x.bank).toBeUndefined();
      expect(v.requests.some((r) => r.shipment === id && st.orgs[r.to]?.kind === "bank")).toBe(false);
    }
    const broker = { org: "tpartner", person: Object.values(st.people).find((p) => p.org === "tpartner")!.id };
    expect(JSON.stringify(prepareBlockers(st, file(id), broker))).not.toMatch(/credit/i);
  });

  it("a credit sent to the broker before stays out of its view", () => {
    const s = file("SF-26-0415");
    const lc = s.checklist.find((i) => i.type === "LC")!.doc!;
    s.releases = [...(s.releases ?? []), { id: "RL-old", at: AT, org: s.importer, by: "p-kap", to: [s.broker!], docs: [lc] }];
    expect(seesDoc(st, s, s.broker!, lc)).toBe(false);
    expect(viewFor(st, s.broker!).shipments.find((x) => x.id === s.id)!.checklist.some((i) => i.type === "LC")).toBe(false);
  });

  it("the delivery order waits for the goods to arrive", () => {
    const id = open();
    const s = file(id);
    s.eta = "2026-10-20T09:00:00.000Z";
    expect(isActionable(item(id, "DO"), s, Date.parse("2026-10-19T09:00:00.000Z"))).toBe(false);
  });
});

describe("a credit's exceptions, each where the parties read them (manual run E5)", () => {
  /** a credit issued by a bank working on Sila */
  const issued = (id: string, no: string) => {
    const { bank, desk } = bankOn(id);
    st.orgs[bank].verified = "verified";
    FORM.submitDocument(st, desk, id, item(id, "LC").key, pdf("lc"), "link", undefined, { number: no, currency: "USD", total: 30000 });
    return { bank, desk };
  };

  it("an amendment asked again while its bank has the first adds to it, and the bank's decline stays on the credit's row with its reference (F31, F33, QA CF-04)", () => {
    setEnv({ sandbox: true });
    const id = open();
    const { desk } = issued(id, "STB-ILC-7");
    COMMANDS.returnItem(st, imp, id, item(id, "LC").key, { en: "Extend the latest shipment date." });
    // (a second ask silently replaced the first, under the same button: F31; it now adds to it)
    COMMANDS.returnItem(st, imp, id, item(id, "LC").key, { en: "Raise the amount" });
    expect(item(id, "LC").amendAsked?.reason.en).toBe("Extend the latest shipment date and raise the amount");
    COMMANDS.declineAmendment(st, desk, id, item(id, "LC").key, "STB-ILC-7/AR1", "The new date runs past the facility");
    // (the row read "In" with "Ask for an amendment", as if never asked: F33)
    const note = creditNote(st, file(id), item(id, "LC"));
    expect(note?.en).toMatch(/declined/i);
    expect(note?.en).toContain("STB-ILC-7/AR1");
    // asked again, the decline gives way to the new ask
    expect(canReturn(st, imp, file(id), item(id, "LC"))).toBe(true);
    COMMANDS.returnItem(st, imp, id, item(id, "LC").key, { en: "Extend the latest shipment date to 20 November" });
    expect(creditNote(st, file(id), item(id, "LC"))?.en ?? "").not.toContain("STB-ILC-7/AR1");
  });

  it("a bill shipped on board after the credit's latest shipment date is said as done on the seller's step, never as due (F34)", () => {
    setEnv({ sandbox: true });
    const id = open();
    COMMANDS.answerOrder(st, supplier, id, true);
    const { bank, desk } = bankOn(id);
    st.orgs[bank].verified = "verified";
    FORM.submitDocument(st, desk, id, item(id, "LC").key, pdf("lc"), "link", undefined, { number: "STB-ILC-10", currency: "USD", total: 30000, latestShipment: "2026-10-05", validUntil: "2026-11-30" });
    FORM.submitDocument(st, supplier, id, item(id, "BL").key, pdf("swb"), "link", { dates: { eta: "2026-10-28T00:00:00.000Z" } } as never,
      { number: "SWB-10", date: "2026-10-07T00:00:00.000Z", vessel: "JAVA MERIDIAN", voyage: "051W", pol: "Mundra" });
    const now = Date.parse("2026-10-08T09:00:00.000Z");
    setEnv({ now: () => now });
    const v = viewFor(st, "ningbo"), p = Object.values(v.people).find((x) => x.org === "ningbo")!;
    const me = { ws: "trade", org: v.orgs.ningbo, person: p, actor: supplier, admin: true, licensed: true, st: v } as never;
    const body = planFor(v.shipments.find((x) => x.id === id)!, me, now, { L: (x: { en: string }) => x.en, lang: "en", tx: (en: string) => en } as never)!.body;
    // (it read "The goods are due to ship on 7 Oct 2026 …, so ask … for an amendment", the day planned, over the bill)
    expect(body).toContain("The goods shipped on 7 Oct 2026, after the credit's latest shipment date of 5 Oct 2026");
    expect(body).not.toMatch(/due to ship/);
  });

  it("a cancellation the beneficiary agreed to isn't recorded standing, nor one it refused recorded cancelled; the outcome stays on the credit's row (F42, F33)", () => {
    setEnv({ sandbox: true });
    const id = open();
    const { desk } = issued(id, "STB-ILC-8");
    COMMANDS.cancelShipment(st, imp, id, "Our customer cancelled the order");
    COMMANDS.sendCreditCancel(st, desk, id, "STB-ILC-8/C1");
    COMMANDS.answerCreditCancel(st, supplier, id, true);
    // (the bank was still offered "Record it standing" against both parties' answers: F42)
    expect(canRecordCreditCancel(st, file(id), desk, false)).toBe(false);
    expect(() => COMMANDS.recordCreditCancel(st, desk, id, false, "STB-ILC-8/K1")).toThrow(expect.objectContaining({ code: "not_now" }));
    expect(canRecordCreditCancel(st, file(id), desk, true)).toBe(true);
    // the seller's answer is on the importer's credit row until the bank records it
    expect(creditNote(st, file(id), item(id, "LC"))?.en).toMatch(/agreed/i);
    COMMANDS.recordCreditCancel(st, desk, id, true, "STB-ILC-8/C2");
    expect(creditNote(st, file(id), item(id, "LC"))?.en).toContain("STB-ILC-8/C2");
  });

  it("a credit kept by its beneficiary is recorded standing, with the bank's reference on the credit's row (F33)", () => {
    setEnv({ sandbox: true });
    const id = open();
    const { desk } = issued(id, "STB-ILC-9");
    COMMANDS.cancelShipment(st, imp, id, "Our customer cancelled the order");
    COMMANDS.sendCreditCancel(st, desk, id, "STB-ILC-9/C1");
    COMMANDS.answerCreditCancel(st, supplier, id, false, "The goods are made");
    expect(canRecordCreditCancel(st, file(id), desk, true)).toBe(false);
    COMMANDS.recordCreditCancel(st, desk, id, false, "STB-ILC-9/K1");
    const note = creditNote(st, file(id), item(id, "LC"));
    expect(note?.en).toMatch(/standing/i);
    expect(note?.en).toContain("STB-ILC-9/K1");
  });
});
