import { beforeEach, describe, expect, it } from "vitest";
import { COMMANDS, resolveReview } from "@core/actions";
import { FORM } from "./form";
import { examineBy, nextActs, presentationDue, dueFrom } from "@core/bank";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { seesDoc, viewFor } from "@core/view";
import { correctable, planFor } from "@core/plan";
import { heldFound, presentToBankWords } from "@core/bank-words";
import { saidTwiceOnPage } from "@core/workflow/text-props";
import { canAskImporter, canAskSellerFor, canRecordBankReleaseFromNotice, canReturn } from "@core/policy";
import { brokerAskWords } from "@core/checklist-words";
import { checklistCard } from "@core/checklist-card";

// the bank's advice to the importer: its own document, uploaded with what it asks (the documents' amount)
const advise = (a: Parameters<typeof COMMANDS.sendAdvice>[1], file: string, setId: string, number: string) => {
  const x = (st.bankSets ?? []).find((y) => y.id === setId)!, d = dueFrom(st, x);
  COMMANDS.sendAdvice(st, a, file, setId, undefined, { number, currency: (d?.currency ?? "USD").toUpperCase(), total: d?.total ?? 1000 });
};

// The documents a credit calls for reach the importer's bank as they come into the file, and go to it as the
// presentation with the last of them: the seller makes no set and takes no second step. Sila holds them only when its
// pre-check against the credit finds something, and the seller then decides; a refused set goes again once what the
// bank sent back is corrected. The bank's decision is its own, as before.

const AT = "2026-10-01T09:00:00.000Z";
const FILE = "SF-26-0415";
const seller = { org: "siam", person: "p-somchai" }, bank = { org: "severny", person: "p-romanova" };
let st: State;
const file = () => st.shipments.find((s) => s.id === FILE)!;
const itemOf = (type: string) => file().checklist.find((i) => i.type === type)!;
const sets = () => (st.bankSets ?? []).filter((x) => x.shipment === FILE);
const pdf = (n: string) => ({ name: `${n}.pdf`, size: 1000 });
// the certificate of origin is in, its legalisation stamp read with low confidence: the seller confirms it, the last step
const confirmCoo = () => COMMANDS.resolveReview(st, seller, `RV-0415-COO`);

// a day after the seed: within the 21 days the documents are presented in (UCP 600 Art. 14 c)
beforeEach(() => { resetEnv(); st = seed(AT); setEnv({ fabricate: false }); setEnv({ now: () => Date.parse(AT) + 86_400_000 }); });

describe("the documents under a credit", () => {
  it("a document gone to the bank isn't offered for correction to a sender that doesn't see the set (the line's bill)", () => {
    // the line sends the bill from its own link, the last document the credit calls for: the set goes to the bank with
    // it, without the line on it (hosted run M1, 12 November: the line's link then offered "Send a corrected version",
    // which the server refused as "already in")
    const line = { org: "pearl", person: "p-pearl" };
    const bl = itemOf("BL"), was = st.docs[bl.doc!];
    file().line = "pearl"; bl.owner = "pearl"; bl.doc = undefined; bl.state = "to_submit";
    confirmCoo();
    expect(sets()).toHaveLength(0);
    FORM.submitDocument(st, line, FILE, bl.key, pdf("bl"), "link", undefined,
      { number: was.number, date: was.date, issuingBody: "Pearl Eurasia Line", vessel: was.vessel, voyage: was.voyage, consignee: was.consignee, packages: was.packages, grossKg: was.grossKg, container: was.container });
    expect(sets()[0]?.docs).toContain(itemOf("BL").doc);
    // the line's view, as the projection gives it: no set it isn't on
    const seen = viewFor(st, "pearl");
    seen.bankSets = (seen.bankSets ?? []).filter((x) => x.org === "pearl" || x.to === "pearl" || x.via === "pearl");
    const sf = seen.shipments.find((x) => x.id === FILE)!;
    expect(correctable(seen, sf, line, sf.checklist.find((i) => i.type === "BL")!)).toBe(false);
    // (said in Arabic as the bill's name agrees: "سند الشحن مقدّم", masculine; the invoice's "مقدّمة")
    const refusal = (f: () => void) => { try { f(); } catch (e) { return e as { code: string; reason: { en: string; ar: string } }; } throw new Error("not refused"); };
    const bill = refusal(() => FORM.submitDocument(st, line, FILE, itemOf("BL").key, pdf("bl2"), "link"));
    expect(bill).toMatchObject({ code: "already_in", reason: { en: "The bill of lading is already in" } });
    expect(bill.reason.ar).toMatch(/^سند الشحن مقدّم بالفعل$/);
    expect(refusal(() => FORM.submitDocument(st, seller, FILE, itemOf("INV").key, pdf("inv2"), "link")).reason.ar).toMatch(/مقدّمة بالفعل$/);
  });

  it("reach the bank as they come in, and are presented with the last of them", () => {
    // in already: the bank sees it; not yet confirmed by its sender, nothing is presented
    expect(seesDoc(st, file(), "severny", itemOf("INV").doc!)).toBe(true);
    expect(seesDoc(st, file(), "severny", itemOf("COO").doc!)).toBe(true);
    expect(sets()).toHaveLength(0);
    // the importer's own papers stay its own
    const lic = file().checklist.find((i) => i.type === "IL")?.doc;
    if (lic) expect(seesDoc(st, file(), "severny", lic)).toBe(false);
    confirmCoo();
    const set = sets()[0];
    expect(set).toMatchObject({ org: "siam", to: "severny" });
    expect(set.docs.map((d) => st.docs[d].type).sort()).toEqual(["BL", "COO", "INV", "PL"]);
    // the scans are in; the five banking days run once the originals reach the bank (UCP 600 Art. 14(b))
    expect(examineBy(set)).toBeUndefined();
    expect(nextActs(file(), set)).toEqual([]);
    expect(file().events.some((e) => /^The documents the credit calls for are all in: presented to Severny Kapital Bank/.test(e.action.en))).toBe(true);
    // the bank is told, and the seller
    expect([...st.mails, ...st.notices.map((n) => ({ to: n.org, subject: n.title }))].some((m) => m.to === "siam" && /presented to Severny Kapital Bank/.test(m.subject.en))).toBe(true);
    // once: nothing more is due while the bank examines it
    expect(presentationDue(st, file(), new Date(Date.parse(AT) + 86_400_000).toISOString())).toBeUndefined();
    // the seller sends the originals; the bank records them received, then decides
    expect(() => COMMANDS.receiveOriginals(st, seller, FILE, set.id)).toThrow(expect.objectContaining({ code: "not_now" }));
    COMMANDS.sendSetOriginals(st, seller, FILE, set.id, "DHL", "DHL-0415");
    COMMANDS.receiveOriginals(st, bank, FILE, set.id, "QB-IN-9");
    expect(examineBy(sets()[0])).toBeTruthy();
    COMMANDS.recordBankAct(st, bank, FILE, set.id, "complying", "QB-EX-9");
    advise(bank, FILE, set.id, "ADV-QB-EX-9");
    expect(sets()[0].acts?.[0]).toMatchObject({ kind: "complying", ref: "QB-EX-9" });
  });

  it("all in before Sila presented with the last of them, are not presented by another change to the file", () => {
    // the last step taken as before automatic presentation existed: the file is left all in, not presented
    resolveReview(st, seller, "RV-0415-COO");
    expect(presentationDue(st, file(), new Date(Date.parse(AT) + 86_400_000).toISOString())?.held).toEqual([]);
    const mails = st.mails.length, notices = st.notices.length;
    // the importer moves the arrival: nothing goes to the bank, nobody is told of a presentation
    COMMANDS.updateDates(st, { org: "kap", person: "p-kap" }, FILE, undefined, new Date(Date.parse(AT) + 6 * 86_400_000).toISOString());
    expect(sets()).toHaveLength(0);
    expect(file().events.some((e) => /presented to|sent for collection to/.test(e.action.en))).toBe(false);
    expect([...st.mails.slice(mails).map((m) => m.subject.en), ...st.notices.slice(notices).map((n) => n.title.en)].some((t) => /present|sent for collection/i.test(t))).toBe(false);
    // presenting is the seller's step, on its card
    COMMANDS.presentAsTheyAre(st, seller, FILE);
    expect(sets()[0]).toMatchObject({ org: "siam", to: "severny" });
  });

  it("are held when Sila's pre-check finds something, and the seller decides to present them as they are, signed", () => {
    // late, too: past the 21 days after shipment
    setEnv({ now: () => Date.parse(AT) + 25 * 86_400_000 });
    // an invoice over the credit's amount
    const lc = st.docs[itemOf("LC").doc!];
    lc.total = (st.docs[itemOf("INV").doc!].total ?? 0) - 500;
    confirmCoo();
    expect(sets()).toHaveLength(0);
    const due = presentationDue(st, file(), new Date(Date.parse(AT) + 25 * 86_400_000).toISOString())!;
    expect(due.held.map((r) => r.label.en)).toEqual(expect.arrayContaining(["Amount", "Within 21 days of shipment"]));
    // the act the seller signs names what Sila found, each finding as its sentence: never the checks' names, which say
    // the opposite of what was found ("Found by Sila's check: Shipped in time, …" over a late shipment; manual run E5, F37)
    const found = heldFound(due.held).en;
    for (const r of due.held) expect(found).toContain(r.detail.en.replace(/[.\s]+$/, ""));
    expect(found).not.toContain(due.held.map((r) => r.label.en).join(", "));
    expect(() => COMMANDS.presentAsTheyAre(st, bank, FILE)).toThrow(expect.objectContaining({ code: "not_seller" }));
    COMMANDS.presentAsTheyAre(st, seller, FILE);
    expect(sets()[0]).toMatchObject({ to: "severny" });
    // the seller's call, kept on the file with what Sila had found
    expect(file().wentAhead?.some((w) => w.step === "bank:present" && w.open.some((o) => /Amount/.test(o.reason.en)))).toBe(true);
  });

  it("held by the pre-check, what the seller does next is said once: the lead and the card under it read one sentence (manual run E5, F36)", () => {
    setEnv({ now: () => Date.parse(AT) + 25 * 86_400_000 });
    const lc = st.docs[itemOf("LC").doc!];
    lc.total = (st.docs[itemOf("INV").doc!].total ?? 0) - 500;
    confirmCoo();
    const now = Date.parse(AT) + 25 * 86_400_000, v = viewFor(st, "siam"), s = v.shipments.find((x) => x.id === FILE)!;
    const p = Object.values(v.people).find((x) => x.org === "siam")!;
    const me = { ws: "trade", org: v.orgs.siam, person: p, actor: seller, admin: true, licensed: true, st: v } as never;
    const lead = planFor(s, me, now, { L: (x: { en: string }) => x.en, lang: "en", tx: (en: string) => en } as never)!;
    const card = presentToBankWords(v, s, "siam", presentationDue(v, s, new Date(now).toISOString()), false);
    // (the card says what to do with them; the lead says what Sila found, never the card's sentence again in its own words)
    expect(card.heldWhat?.en).toMatch(/^(Correct|They go)/);
    const names = Object.values(v.orgs).flatMap((o) => [o.name.en, o.short.en]);
    expect(saidTwiceOnPage([{ where: "the lead", heading: lead.title, lines: [lead.body ?? ""] }, { where: "the card", lines: [card.heldWhat!.en] }], names)).toBeUndefined();
    // (the card says all of it, what Sila found row by row and what to do: the lead is its title. In two wordings,
    // "Correct the documents you can …" over "Correct the document …", the page's measure saw two sentences)
    expect(lead.body).toBe("");
  });

  it("go again, corrected, once the bank's refusal is answered by a new version of what it sent back", () => {
    confirmCoo();
    const first = sets()[0];
    const inv = itemOf("INV").doc!;
    COMMANDS.receiveOriginals(st, bank, FILE, first.id);
    COMMANDS.recordBankAct(st, bank, FILE, first.id, "discrepant", "QB-DISC-3", "Invoice doesn't state the credit number", [inv], { disposal: "holding" });
    expect(itemOf("INV").state).toBe("needs_correction");
    expect(sets()).toHaveLength(1);
    // the corrected invoice, stating the credit's number
    FORM.submitDocument(st, seller, FILE, itemOf("INV").key, pdf("INV-2"), "link", undefined, { number: "INV-0415-2", creditRef: st.docs[itemOf("LC").doc!].number });
    const again = sets().find((x) => x.id !== first.id)!;
    expect(again).toMatchObject({ to: "severny" });
    expect(again.docs).toContain(itemOf("INV").doc!);
    expect(sets().find((x) => x.id === first.id)!.replacedBy).toBe(again.id);
  });

  it("refused and held, the refusal leads the seller's and the bank's steps, never a bare correction; declined by the applicant, the documents aren't released (manual run E5, F39, F40)", () => {
    confirmCoo();
    const first = sets()[0], now = Date.parse(AT) + 86_400_000;
    COMMANDS.receiveOriginals(st, bank, FILE, first.id);
    COMMANDS.recordBankAct(st, bank, FILE, first.id, "discrepant", "QB-DISC-5", "The invoice doesn't state the credit number", [itemOf("INV").doc!], { disposal: "holding" });
    const planOf = (org: string) => {
      const v = viewFor(st, org), s = v.shipments.find((x) => x.id === FILE)!, p = Object.values(v.people).find((x) => x.org === org)!;
      const me = { ws: "trade", org: v.orgs[org], person: p, actor: { org, person: p.id }, admin: true, licensed: true, st: v } as never;
      return planFor(s, me, now, { L: (x: { en: string }) => x.en, lang: "en", tx: (en: string) => en } as never)!;
    };
    // (the seller read "Correct the commercial invoice", the whole notice as what to correct; the bank "Waiting for … to
    // correct the commercial invoice", though it holds the documents for the applicant's waiver or the presenter's word)
    expect(planOf("siam").title).toMatch(/^Severny Kapital Bank refused the documents/);
    const b = planOf("severny");
    expect(b.title).not.toMatch(/^Waiting for .* to correct/);
    expect(b.body).toContain("You sent the commercial invoice back to Siam Tyre Industry for correction.");
    // the applicant declines to waive: refused documents not honoured are returned, never released (UCP 600 Art. 16;
    // the importer was offered "Record its release")
    const imp = file().importer, person = Object.values(st.people).find((x) => x.org === imp)!;
    COMMANDS.answerWaiver(st, { org: imp, person: person.id }, FILE, first.id, false);
    expect(canRecordBankReleaseFromNotice(st, file(), { org: imp, person: person.id })).toBe(false);
  });

  it("under a credit, the broker asks the importer for a correction to a document presented to the bank, the same rule on its view and on the file; the importer asks the seller, and the bank's refusal stays the sale's (manual run E5, D854)", () => {
    confirmCoo();
    const first = sets()[0], s0 = file();
    const actorOf = (org: string) => ({ org, person: Object.values(st.people).find((x) => x.org === org)!.id });
    const broker = actorOf(s0.broker!), importer = actorOf(s0.importer);
    COMMANDS.receiveOriginals(st, bank, FILE, first.id);
    COMMANDS.recordBankAct(st, bank, FILE, first.id, "discrepant", "QB-DISC-6", "The invoice doesn't state the credit number", [itemOf("INV").doc!], { disposal: "holding" });
    const rowIn = (org: string) => { const v = viewFor(st, org), s = v.shipments.find((x) => x.id === FILE)!; return { v, s, it: s.checklist.find((i) => i.type === "INV")! }; };
    // the broker reads the invoice as sent (the refusal is the sale's); its send back once showed there and the server
    // refused it ("already back with its sender"): the rule reads the same on its view and on the file
    const b0 = rowIn(broker.org);
    expect(b0.it.state).toBe("checked");
    expect(canReturn(b0.v, broker, b0.s, b0.it)).toBe(false);
    expect(canReturn(st, broker, file(), itemOf("INV"))).toBe(false);
    expect(canAskImporter(b0.v, broker, b0.s, b0.it)).toBe(true);
    expect(canAskImporter(st, broker, file(), itemOf("INV"))).toBe(true);
    COMMANDS.askImporter(st, broker, FILE, itemOf("INV").key, { en: "The tariff code on the invoice differs from the declaration", ar: "البند الجمركي في الفاتورة يختلف عن البيان" });
    // between the importer and its broker: the seller and the bank never read it
    expect(rowIn("siam").it.brokerAsk).toBeUndefined();
    expect(rowIn("severny").it.brokerAsk).toBeUndefined();
    expect(canAskImporter(st, broker, file(), itemOf("INV"))).toBe(false);
    // the importer asks the seller: the point goes with the seller's correction for the bank
    expect(canAskSellerFor(st, importer, file(), itemOf("INV"))).toBe(true);
    COMMANDS.answerBrokerAsk(st, importer, FILE, itemOf("INV").key, { seller: true });
    expect(rowIn("siam").it.alsoAsked?.reason.en).toMatch(/tariff code/);
    expect(rowIn(broker.org).it.alsoAsked).toBeUndefined();
    expect(rowIn("severny").it.alsoAsked).toBeUndefined();
    // the broker reads that its client asked the seller, and nothing of the bank
    const b1 = rowIn(broker.org), said = brokerAskWords(b1.v, b1.s, b1.it, broker.org).note!.en;
    expect(said).toMatch(/asked Siam Tyre Industry for the correction/);
    expect(said).not.toMatch(/bank|refus|discrepan/i);
  });

  it("presented and not yet examined, a document the broker reads wrong goes back to its sender only through the importer: the broker asks, the importer sends it back with the broker's reason, the sender corrects it (release run 389, live turns)", () => {
    confirmCoo();
    expect(sets().length).toBe(1);
    const s0 = file(), actorOf = (org: string) => ({ org, person: Object.values(st.people).find((x) => x.org === org)!.id });
    const broker = actorOf(s0.broker!), importer = actorOf(s0.importer);
    const b = viewFor(st, broker.org), bs = b.shipments.find((x) => x.id === FILE)!, bit = bs.checklist.find((i) => i.type === "INV")!;
    expect([canReturn(b, broker, bs, bit), canAskImporter(b, broker, bs, bit)]).toEqual([false, true]);
    COMMANDS.askImporter(st, broker, FILE, itemOf("INV").key, { en: "The marks differ from the packing list", ar: "العلامات تختلف عن قائمة التعبئة" });
    // the request waits on the importer: its turn on top of its list, never folded under what is done (release run 391,
    // the importer found no way to answer: the row sat under "Done")
    { const v = viewFor(st, importer.org), card = checklistCard(v, v.shipments.find((x) => x.id === FILE)!, importer.org, Date.now());
      expect([card.data.mineNow.map((i) => i.type), card.data.done.some((i) => i.type === "INV"), card.words.mineNow.en]).toEqual([["INV"], false, "1 to answer"]); }
    COMMANDS.answerBrokerAsk(st, importer, FILE, itemOf("INV").key, { seller: true });
    expect([itemOf("INV").state, itemOf("INV").reason?.en]).toEqual(["needs_correction", "The marks differ from the packing list"]);
    // the seller's corrected copy takes its place
    const was = itemOf("INV").doc;
    FORM.submitDocument(st, seller, FILE, itemOf("INV").key, pdf("inv-v2"), "member");
    expect(itemOf("INV").doc).not.toBe(was);
    expect(itemOf("INV").state).not.toBe("needs_correction");
  });

  it("a view of the view is the view: every company's screen reads the state the server made for it, the broker asked to ask the importer, not offered a send back the server refuses (release runs 389 and 391, live turns)", () => {
    confirmCoo();
    expect(sets().length).toBe(1);
    const s0 = file(), people = Object.values(st.people);
    for (const org of [s0.importer, s0.exporter, s0.broker!, s0.bank!, s0.forwarder, s0.agent].filter((o): o is string => !!o)) {
      // (the server's view of the state, and the screen's reading of it through viewFor again: me.ts)
      const server = viewFor(st, org), screen = viewFor(server, org);
      expect(JSON.stringify(screen), org).toBe(JSON.stringify(server));
    }
    const broker = { org: s0.broker!, person: people.find((x) => x.org === s0.broker)!.id };
    const screen = viewFor(viewFor(st, broker.org), broker.org), bs = screen.shipments.find((x) => x.id === FILE)!;
    for (const type of ["INV", "BL"]) {
      const it = bs.checklist.find((i) => i.type === type)!;
      expect([type, canReturn(screen, broker, bs, it), canAskImporter(screen, broker, bs, it)]).toEqual([type, false, true]);
    }
  });

  it("the discrepancies in several documents are said as a list: 'the commercial invoice and …', never a comma alone (D501)", () => {
    confirmCoo();
    const first = sets()[0];
    const docs = [itemOf("INV").doc!, first.docs.find((d) => d !== itemOf("INV").doc!)!];
    COMMANDS.receiveOriginals(st, bank, FILE, first.id);
    COMMANDS.recordBankAct(st, bank, FILE, first.id, "discrepant", "QB-DISC-4", "Two documents differ from the credit", docs, { disposal: "holding" });
    const org = file().importer, v = viewFor(st, org), s = v.shipments.find((x) => x.id === FILE)!, p = Object.values(v.people).find((x) => x.org === org)!;
    const me = { ws: "trade", org: v.orgs[org], person: p, actor: { org, person: p.id }, admin: true, licensed: true, st: v } as never;
    const said = [planFor(s, me, Date.now(), { L: (x: { en: string }) => x.en, lang: "en", tx: (en: string) => en } as never)].flatMap((x) => [x?.title, x?.body, ...(x?.also ?? [])]).join(" ");
    // (what the bank sent back, by the documents it named: the sentence once read "The discrepancies are in …", drawn
    // from those documents alone, though a late shipment or presentation is in none of them; manual run E5, F38)
    expect(said).toMatch(/sent the [^.,]+ and [^.]+ back to [^.]+ for correction\./);
  });
});

