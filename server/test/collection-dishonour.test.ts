import { beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { dueFrom, maturityDiffers, presetAct } from "@core/bank";
import { collectionCard } from "@core/bank-card";
import { fmtDate } from "../../web/src/lib/format";
import { resetEnv, setEnv } from "@core/env";
import { planFor } from "@core/plan";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { viewFor } from "@core/view";
import { FORM, dtNo } from "./form";

// A draft accepted under a collection against acceptance, unpaid at maturity, protested and returned to the seller
// (URC 522 Art. 24, 26): the importer took the documents on its acceptance, and the seller pursues the draft with it
// outside Sila. What each reads once it is back (R6 by hand on Test, 4 November).

const AT = "2026-10-01T09:00:00.000Z", FILE = "SF-26-0415";
const seller = { org: "siam", person: "p-somchai" }, bank = { org: "severny", person: "p-romanova" };
let st: State, now = Date.parse(AT);
const file = () => st.shipments.find((s) => s.id === FILE)!;
// (the importer's certificate of conformity for the tyres, in: ТР ТС 018/2011's list names them, Решение Коллегии ЕЭК
// № 77/2015; what these tests read is the draft's end, not the certificate the file still waits for)
const certificateIn = () => {
  const c = file().checklist.find((i) => i.type === "COC");
  if (c) FORM.submitDocument(st, { org: "kap", person: Object.values(st.people).find((p) => p.org === "kap")!.id }, FILE, c.key, { name: "coc.pdf", size: 1000 }, "link", undefined, { number: "ЕАЭС RU С-TH.АБ12.В.00123/26" } as never);
};
const itemOf = (t: string) => file().checklist.find((i) => i.type === t)!;
const words = { L: (b: { en: string }) => b.en, lang: "en" as const, tx: (en: string) => en };
const planOf = (org: string) => {
  const v = viewFor(st, org), s = v.shipments.find((x) => x.id === FILE)!, o = v.orgs[org], p = Object.values(v.people).find((x) => x.org === org)!;
  return planFor(s, { ws: "trade", org: o, person: p, actor: { org, person: p.id }, admin: true, licensed: true, st: v } as never, now, words as never);
};

beforeEach(() => { resetEnv(); now = Date.parse(AT); setEnv({ now: () => now } as never); st = seed(AT); setEnv({ fabricate: false }); });

describe("an accepted draft unpaid at maturity, protested and returned", () => {
  it("the seller reads that its draft came back protested; the importer, that the seller pursues it with it", () => {
    certificateIn();
    Object.assign(file(), { payment: "cad", collection: "da", collecting: undefined, order: { org: "siam", answer: "accepted", at: AT, by: "p-somchai" } });
    for (const r of st.reviews) if (r.shipment === FILE) r.state = "done" as never;
    COMMANDS.answerCollection(st, bank, FILE, true, "QB-COL");
    COMMANDS.setCollectionTerms(st, seller, FILE, { file: { name: "collection-instruction.pdf", size: 48000 }, charges: "drawee", protest: true, onUnpaid: "hold", tenor: { days: 30, from: "bl" } });
    const set = COMMANDS.makeBankSet(st, seller, FILE, [itemOf("INV").doc!, itemOf("BL").doc!], { bank: "Siam Commercial Bank", ref: "" })!;
    COMMANDS.presentBankSet(st, seller, FILE, set, "");
    COMMANDS.receiveOriginals(st, bank, FILE, set, "QB-IN");
    const x = (st.bankSets ?? []).find((y) => y.id === set)!, d = dueFrom(st, x);
    COMMANDS.sendAdvice(st, bank, FILE, set, undefined, { number: "ACC-1", currency: (d?.currency ?? "USD").toUpperCase(), total: d?.total ?? 1000 });
    COMMANDS.recordBankAct(st, bank, FILE, set, "accepted", "QB-ACC", "", [], { maturity: new Date(now + 30 * 864e5).toISOString() } as never);
    now += 31 * 864e5;
    COMMANDS.recordBankAct(st, bank, FILE, set, "dishonoured", "QB-DSH");
    COMMANDS.recordBankAct(st, bank, FILE, set, "returned", "QB-RET");
    expect(planOf("siam")).toMatchObject({ tone: "done", title: "Severny Kapital Bank returned the accepted draft unpaid" });
    expect(planOf("siam")?.body).toMatch(/^The bank had it protested and returned it on .+ \(QB-RET\)\. Avtodetal Import took the documents on its acceptance, so your claim on the draft is pursued outside Sila\.$/);
    expect(planOf("kap")).toMatchObject({ tone: "wait", title: "The accepted draft went back to Siam Tyre Industry unpaid" });
    expect(planOf("kap")?.body).toMatch(/^Severny Kapital Bank returned it on .*, protested, reference QB-RET\. You took the documents on your acceptance, so the seller pursues the draft with you outside Sila\.$/);
    // the bank's steps: the draft's says how it ended, and the proceeds no longer to remit drop (B2, B3 by hand on Test, 8 November)
    const card = collectionCard(st, file(), "severny", bank)!;
    expect(card.words.draft?.ended?.en).toBe("Draft not paid at maturity. Accepted draft protested and returned to the seller");
    expect(card.steps.remit).toBeUndefined();
  });

  it("documents unpaid under D/P, the draft protested on the seller's collection instruction: each reads that it was (R7 by hand on Test, 5 November)", () => {
    Object.assign(file(), { payment: "cad", collection: "dp", collecting: undefined, order: { org: "siam", answer: "accepted", at: AT, by: "p-somchai" } });
    for (const r of st.reviews) if (r.shipment === FILE) r.state = "done" as never;
    COMMANDS.answerCollection(st, bank, FILE, true, "QB-COL");
    COMMANDS.setCollectionTerms(st, seller, FILE, { file: { name: "collection-instruction.pdf", size: 48000 }, charges: "drawer", protest: true, onUnpaid: "protest" });
    const set = COMMANDS.makeBankSet(st, seller, FILE, [itemOf("INV").doc!, itemOf("BL").doc!], { bank: "Siam Commercial Bank", ref: "" })!;
    COMMANDS.presentBankSet(st, seller, FILE, set, "");
    COMMANDS.receiveOriginals(st, bank, FILE, set, "QB-IN");
    const x = (st.bankSets ?? []).find((y) => y.id === set)!, d = dueFrom(st, x);
    COMMANDS.sendAdvice(st, bank, FILE, set, undefined, { number: "PAY-1", currency: (d?.currency ?? "USD").toUpperCase(), total: d?.total ?? 1000 });
    COMMANDS.recordBankAct(st, bank, FILE, set, "unpaid", "QB-UNP");
    expect(planOf("severny")?.title).toBe("Have the draft protested and return the documents to Siam Tyre Industry");
    COMMANDS.recordBankAct(st, bank, FILE, set, "returned", "QB-PRT");
    expect(x.acts!.at(-1)).toMatchObject({ kind: "returned", protested: true });
    // (the act said once on its page, on its collection's list; the step leading it says its part is done: D425)
    expect(planOf("severny")?.title).toBe("Your part on this file is done");
    const card = collectionCard(st, file(), "severny", bank)!;
    expect(card.words.settle.ended?.en).toBe("Draft protested, documents returned to the seller");
    expect(card.steps.remit).toBeUndefined();
    expect(planOf("siam")?.body).toMatch(/^Reference QB-PRT, .*\. The draft was protested for non-payment\. The goods are still yours/);
    expect(planOf("kap")?.body).toMatch(/^Reference QB-PRT, .*\. The draft was protested for non-payment\. The collection has ended\./);
  });
});

describe("the accepted draft's maturity against the tenor in the seller's instruction", () => {
  it("a date other than the tenor gives is shown to the bank under the date it types, before it signs, and flagged as it does (B3 by hand on Test, 8 November)", () => {
    Object.assign(file(), { payment: "cad", collection: "da", collecting: undefined, order: { org: "siam", answer: "accepted", at: AT, by: "p-somchai" } });
    for (const r of st.reviews) if (r.shipment === FILE) r.state = "done" as never;
    COMMANDS.answerCollection(st, bank, FILE, true, "QB-COL");
    COMMANDS.setCollectionTerms(st, seller, FILE, { file: { name: "collection-instruction.pdf", size: 48000 }, charges: "drawee", protest: true, onUnpaid: "hold", tenor: { days: 60, from: "sight" } });
    const set = COMMANDS.makeBankSet(st, seller, FILE, [itemOf("INV").doc!, itemOf("BL").doc!], { bank: "Siam Commercial Bank", ref: "" })!;
    COMMANDS.presentBankSet(st, seller, FILE, set, "");
    COMMANDS.receiveOriginals(st, bank, FILE, set, "QB-IN");
    const x = (st.bankSets ?? []).find((y) => y.id === set)!, d = dueFrom(st, x);
    COMMANDS.sendAdvice(st, bank, FILE, set, undefined, { number: "ACC-1", currency: (d?.currency ?? "USD").toUpperCase(), total: d?.total ?? 1000 });
    const today = new Date(now).toISOString(), tenor = new Date(now + 60 * 864e5).toISOString();
    // the date the tenor gives: nothing to say; any other: what the tenor gives, under the date, before signing
    expect(maturityDiffers(st, file(), tenor, today)).toBeUndefined();
    const shown = maturityDiffers(st, file(), today, today);
    expect(shown?.en).toBe(`The tenor in the collection instruction gives ${fmtDate(tenor, "en")}`);
    // the bank may still record the date on the draft: the same words are flagged on the file as it signs
    COMMANDS.recordBankAct(st, bank, FILE, set, "accepted", "QB-ACC", "", [], { maturity: today });
    expect(file().wentAhead?.find((w) => w.step === "bank:maturity")?.open).toEqual([{ code: "maturity_differs", reason: shown }]);
    // and every line that gives the maturity says the tenor's beside it: the seller's (the drawer reads it), the bank's
    // own step, the importer's (manual run E6, file D: 15 Jan 2027 recorded, the tenor giving 10 Jan, and no one told)
    const off = `(the tenor in the collection instruction gives ${fmtDate(tenor, "en")})`;
    expect(x.acts?.find((a) => a.kind === "accepted")?.tenorDue?.slice(0, 10)).toBe(tenor.slice(0, 10));
    expect(planOf("siam").body).toContain(off);
    expect(collectionCard(st, file(), "severny", bank)?.words.matures?.map((m) => m?.en ?? "").join(" ")).toContain(off);
  });

  it("the importer, waiting for the draft to fall due, reads the tenor's date beside the one recorded (manual run E6, file D)", () => {
    Object.assign(file(), { payment: "cad", collection: "da", collecting: undefined, order: { org: "siam", answer: "accepted", at: AT, by: "p-somchai" } });
    for (const r of st.reviews) if (r.shipment === FILE) r.state = "done" as never;
    COMMANDS.answerCollection(st, bank, FILE, true, "QB-COL");
    COMMANDS.setCollectionTerms(st, seller, FILE, { file: { name: "collection-instruction.pdf", size: 48000 }, charges: "drawee", protest: false, onUnpaid: "hold", tenor: { days: 60, from: "sight" } });
    const set = COMMANDS.makeBankSet(st, seller, FILE, [itemOf("INV").doc!, itemOf("BL").doc!], { bank: "Siam Commercial Bank", ref: "" })!;
    COMMANDS.presentBankSet(st, seller, FILE, set, "");
    COMMANDS.receiveOriginals(st, bank, FILE, set, "QB-IN");
    const x = (st.bankSets ?? []).find((y) => y.id === set)!, d = dueFrom(st, x);
    COMMANDS.sendAdvice(st, bank, FILE, set, undefined, { number: "ACC-1", currency: (d?.currency ?? "USD").toUpperCase(), total: d?.total ?? 1000 });
    // five days past what the tenor gives (60 days after sight)
    const tenor = new Date(now + 60 * 864e5).toISOString(), late = new Date(now + 65 * 864e5).toISOString();
    COMMANDS.recordBankAct(st, bank, FILE, set, "accepted", "QB-ACC", "", [], { maturity: late });
    const lead = JSON.stringify(planOf(file().importer));
    expect(lead).toContain(`due ${fmtDate(late, "en")} (the tenor in the collection instruction gives ${fmtDate(tenor, "en")})`);
  });

  it("unpaid at maturity, the seller reads the instruction for the accepted draft (its protest), not the one for non-acceptance: the documents went to the importer on its acceptance (B3 by hand on Test, 8 November)", () => {
    Object.assign(file(), { payment: "cad", collection: "da", collecting: undefined, order: { org: "siam", answer: "accepted", at: AT, by: "p-somchai" } });
    for (const r of st.reviews) if (r.shipment === FILE) r.state = "done" as never;
    COMMANDS.answerCollection(st, bank, FILE, true, "QB-COL");
    // if the draft isn't accepted, return the documents; at maturity, protest it
    COMMANDS.setCollectionTerms(st, seller, FILE, { file: { name: "collection-instruction.pdf", size: 48000 }, charges: "drawee", protest: true, onUnpaid: "return", tenor: { days: 30, from: "sight" } });
    const set = COMMANDS.makeBankSet(st, seller, FILE, [itemOf("INV").doc!, itemOf("BL").doc!], { bank: "Siam Commercial Bank", ref: "" })!;
    COMMANDS.presentBankSet(st, seller, FILE, set, "");
    COMMANDS.receiveOriginals(st, bank, FILE, set, "QB-IN");
    const x = (st.bankSets ?? []).find((y) => y.id === set)!, d = dueFrom(st, x);
    COMMANDS.sendAdvice(st, bank, FILE, set, undefined, { number: "ACC-1", currency: (d?.currency ?? "USD").toUpperCase(), total: d?.total ?? 1000 });
    COMMANDS.recordBankAct(st, bank, FILE, set, "accepted", "QB-ACC", "", [], { maturity: new Date(now + 30 * 864e5).toISOString() });
    now += 30 * 864e5;
    COMMANDS.recordBankAct(st, bank, FILE, set, "dishonoured", "QB-DSH");
    // (what Sila tells the seller: its notice, and the e-mail that carries it)
    const told = [...st.notices.filter((n) => n.org === "siam").map((n) => ({ title: n.title, body: n.body })), ...st.mails.filter((m) => m.to === "siam").map((m) => ({ title: m.subject, body: m.body }))]
      .find((n) => /draft not paid at maturity/i.test(n.title.en))!.body!;
    for (const said of [told.en, String(planOf("siam")?.body)]) {
      expect(said).toMatch(/Your collection instruction tells the bank to have the accepted draft protested and return it\./);
      expect(said).toMatch(/may return the accepted draft\.$/);
      expect(said).not.toMatch(/the documents/);
    }
  });
});

describe("the importer marked a collection paid, the eBL on the file (manual run 21)", () => {
  it("the bank's form to record a refusal stays behind its link: paid, it releases by endorsing the eBL; refused, the form opens on it", () => {
    Object.assign(file(), { payment: "cad", collection: "dp", collecting: undefined, order: { org: "siam", answer: "accepted", at: AT, by: "p-somchai" } });
    for (const r of st.reviews) if (r.shipment === FILE) r.state = "done" as never;
    COMMANDS.answerCollection(st, bank, FILE, true, "QB-COL");
    COMMANDS.setCollectionTerms(st, seller, FILE, { file: { name: "collection-instruction.pdf", size: 48000 }, charges: "drawer", protest: false, onUnpaid: "hold" });
    const bl = itemOf("BL").doc!;
    st.docs[bl].ebl = { state: "active", holder: "severny", form: "order", carrier: "pearl", steps: [] } as never;
    const set = COMMANDS.makeBankSet(st, seller, FILE, [itemOf("INV").doc!, bl], { bank: "Siam Commercial Bank", ref: "" })!;
    COMMANDS.presentBankSet(st, seller, FILE, set, "");
    // (the eBL with the bank, the set is in: nothing on paper to receive)
    const x = (st.bankSets ?? []).find((y) => y.id === set)!, d = dueFrom(st, x);
    expect(x.received).toBeTruthy();
    COMMANDS.sendAdvice(st, bank, FILE, set, undefined, { number: "PAY-1", currency: (d?.currency ?? "USD").toUpperCase(), total: d?.total ?? 1000 });
    const imp = { org: "kap", person: Object.values(st.people).find((p) => p.org === "kap")!.id };
    COMMANDS.honourCollection(st, imp, FILE, set);
    const paid = collectionCard(st, file(), "severny", bank)!;
    // (the refusal is all the form may record: its release is the eBL's endorsement, never apart from it)
    expect(paid.answerActs).toEqual(["unpaid"]);
    expect(paid.answerOpen).toBe(false);
    // the importer refused instead: the form opens on it, the one act the bank can record there (not because the
    // importer said so: with more than one, none would be chosen, D862)
    x.drawee = { pay: false, at: AT, by: imp.person, reason: "Goods short" };
    const refused = collectionCard(st, file(), "severny", bank)!;
    expect(refused.answerOpen).toBe(true);
    expect(presetAct(refused.answerActs)).toBe("unpaid");
  });
});

describe("the collecting bank's remittance, by whose the collection charges are (manual run 23)", () => {
  it("in full where the seller's instruction puts the charges on the importer, less the bank's own where they are the seller's", () => {
    Object.assign(file(), { payment: "cad", collection: "dp", collecting: undefined, order: { org: "siam", answer: "accepted", at: AT, by: "p-somchai" } });
    for (const r of st.reviews) if (r.shipment === FILE) r.state = "done" as never;
    COMMANDS.answerCollection(st, bank, FILE, true, "QB-COL");
    COMMANDS.setCollectionTerms(st, seller, FILE, { file: { name: "collection-instruction.pdf", size: 48000 }, charges: "drawee", protest: false, onUnpaid: "hold" });
    expect(collectionCard(st, file(), "severny", bank)!.words.remit.hint.en).toBe("Once paid, without delay, in full: the collection charges are the importer's.");
    COMMANDS.setCollectionTerms(st, seller, FILE, { file: { name: "collection-instruction.pdf", size: 48000 }, charges: "drawer", protest: false, onUnpaid: "hold" });
    expect(collectionCard(st, file(), "severny", bank)!.words.remit.hint.en).toBe("Once paid, without delay, less your charges.");
  });
});

describe("the importer's bill, released by the collecting bank against its acceptance (manual run 24)", () => {
  it("the delivery order's lead says the bank released the bill to it, never that it releases it", () => {
    certificateIn();
    Object.assign(file(), { payment: "cad", collection: "da", collecting: undefined, order: { org: "siam", answer: "accepted", at: AT, by: "p-somchai" } });
    for (const r of st.reviews) if (r.shipment === FILE) r.state = "done" as never;
    COMMANDS.answerCollection(st, bank, FILE, true, "QB-COL");
    COMMANDS.setCollectionTerms(st, seller, FILE, { file: { name: "collection-instruction.pdf", size: 48000 }, charges: "drawer", protest: false, onUnpaid: "return", tenor: { days: 30, from: "bl" } });
    const set = COMMANDS.makeBankSet(st, seller, FILE, [itemOf("INV").doc!, itemOf("BL").doc!], { bank: "Siam Commercial Bank", ref: "" })!;
    COMMANDS.presentBankSet(st, seller, FILE, set, "");
    COMMANDS.receiveOriginals(st, bank, FILE, set, "QB-IN");
    const x = (st.bankSets ?? []).find((y) => y.id === set)!, d = dueFrom(st, x);
    COMMANDS.sendAdvice(st, bank, FILE, set, undefined, { number: "ACC-1", currency: (d?.currency ?? "USD").toUpperCase(), total: d?.total ?? 1000 });
    const releases = /releases to you/;
    COMMANDS.recordBankAct(st, bank, FILE, set, "accepted", "QB-ACC", "", [], { maturity: new Date(now + 30 * 864e5).toISOString() } as never);
    // (paid at maturity and remitted; arrived, the agent named, the delivery order not yet in: the importer hands its
    // broker an original, which the bank released to it on its acceptance)
    now += 31 * 864e5;
    COMMANDS.recordBankAct(st, bank, FILE, set, "paid", "QB-PAY");
    COMMANDS.recordBankAct(st, bank, FILE, set, "remitted", "QB-OUT");
    const imp = { org: "kap", person: Object.values(st.people).find((p) => p.org === "kap")!.id };
    COMMANDS.correctDetails(st, imp, FILE, { agent: "gma" });
    file().eta = new Date(now).toISOString();
    // (the declaration filed first, as Russia's order has it, ТК ЕАЭС ст. 114: what the importer waits on then is the
    // delivery order, against the original the bank released to it)
    const broker = { org: file().broker!, person: Object.values(st.people).find((p) => p.org === file().broker && !p.left)!.id };
    Object.assign(file().declaration, { state: "approved", approvedAt: new Date(now).toISOString() });
    COMMANDS.recordFiled(st, broker, FILE, dtNo(file(), "0012347"));
    const p = planOf("kap");
    expect(p?.body).toMatch(/endorsed by you, which Severny Kapital Bank released to you/);
    expect(p?.body).not.toMatch(releases);
  });
});

