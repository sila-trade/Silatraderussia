import { describe, expect, it } from "vitest";
import { changedToItself, leftToSay, repeatedSentence, saidTwiceOnPage, strangersNamed, tenseSlips } from "@core/workflow/text-props";
import { workflowMail } from "../src/mail/templates";
import { MAIL } from "@core/mail";
import { sentencesOf } from "@core/workflow/text-props";

// What every text a party reads must hold, checked on every screen, notice and e-mail of every walk (journeys.test.ts):
// here each check on its own, and the e-mail that broke the first (the owner, 10 November: "why do we need manual runs
// to find these").

describe("nothing said twice", () => {
  it("finds a sentence said again in other words, a company's name or 'the seller' counting as one word", () => {
    const text = "Ningbo Kaida's documents come to you once you agree to handle it.\nAgree to handle the collection under your reference. The seller's documents come to you once you agree to handle it.";
    expect(repeatedSentence(text, ["Ningbo Kaida"])).toMatch(/documents come to you/);
    expect(repeatedSentence("Your documents are asked once you accept it. Read the order in Sila, then accept it or decline it.")).toBeUndefined();
  });
  it("the bank named for a collection reads that its documents come once it agrees once, whatever the line says", () => {
    // (the line as it was, saying what the request says too: run K, 10 November)
    const m = workflowMail({ kind: "collection_asked", subject: { en: "Qurain names you as its bank for the collection · SF-1", ar: "تسمّيكم · SF-1" },
      body: { en: "Handle it, or decline it. Qurain Industrial's documents come to you once you agree to handle it.", ar: "اقبلوه أو اعتذروا عنه. تصلكم مستندات Qurain Industrial بعد قبولكم." },
      url: "https://sila.example/r", to: { en: "Sila Test Bank", ar: "بنك صلة التجريبي" }, link: true }, "en");
    expect(m.text.match(/documents come to you once you agree/g)).toHaveLength(1);
    // (and with the line as it is now, what comes, never what to do: actions.ts nameBank)
    const now = workflowMail({ kind: "collection_asked", subject: { en: "Qurain names you as its bank for the collection · SF-1", ar: "تسمّيكم · SF-1" },
      body: { en: "Qurain Industrial's documents come to you for collection once you agree to handle it.", ar: "تصلكم مستندات Qurain Industrial للتحصيل بعد قبولكم." },
      url: "https://sila.example/r", to: { en: "Sila Test Bank", ar: "بنك صلة التجريبي" }, link: true }, "en");
    for (const block of now.text.split("— — —")) expect(repeatedSentence(block, ["Qurain Industrial", "Qurain"])).toBeUndefined();
    expect(m.text).toMatch(/Agree to handle the collection under your reference, or decline it with your reason\./);
  });
  it("every e-mail's request has as many sentences in Arabic as in English, so both are cut alike", () => {
    for (const [k, t] of Object.entries(MAIL)) for (const x of [t.ask, t.seat?.ask]) if (x) expect(sentencesOf(x.ar).length, k).toBe(sentencesOf(x.en).length);
  });
  it("an e-mail's request leaves out what the event's line says in other words, and keeps what it adds", () => {
    const m = workflowMail({ kind: "paid", subject: { en: "Mytishchi paid against your proforma invoice", ar: "دفع المستورد" },
      body: { en: "Its transfer confirmation is on the file. Confirm in Sila once the money has reached your account.", ar: "تأكيد التحويل في الملف. أكّدوا في صلة بعد أن يصل المبلغ إلى حسابكم." },
      url: "https://sila.example/r", to: { en: "Ningbo Kaida", ar: "Ningbo Kaida" }, link: true }, "en");
    expect(m.text).not.toMatch(/Confirm in Sila once the money reaches your account/);
    expect(m.text).toMatch(/You are then asked for your shipping documents\./);
  });
});

describe("a day in its tense", () => {
  const now = Date.parse("2026-11-10T09:00:00Z");
  it("finds 'arrives' with a day that has come and 'arrived' with one to come", () => {
    expect(tenseSlips("Arrives: Big Port of Saint Petersburg · 10 Nov 2026", Date.parse("2026-11-11T09:00:00Z"))).toHaveLength(1);
    expect(tenseSlips("New dates · arrives 9 Nov", now)).toHaveLength(1);
    expect(tenseSlips("arrived 28 Nov 2026", now)).toHaveLength(1);
    expect(tenseSlips("Arrives 28 Nov 2026 · arrived 10 Nov · shipped 8 Nov", now)).toEqual([]);
    expect(tenseSlips("تصل في 9 نوفمبر 2026", now)).toHaveLength(1);
    expect(tenseSlips("وصلت في 28 نوفمبر 2026", now)).toHaveLength(1);
    expect(tenseSlips("تصل في 28 نوفمبر 2026 · وصلت في 9 نوفمبر", now)).toEqual([]);
  });
});

describe("no stranger named", () => {
  it("finds a company that has never had a part in the file, not one inside a longer name", () => {
    const orgs = {
      a: { id: "a", kind: "carrier", name: { en: "Shatura Shipping Agency", ar: "وكالة شرهان" }, short: { en: "Shatura Shipping Agency", ar: "وكالة شرهان" } },
      b: { id: "b", kind: "carrier", name: { en: "Qurain Shipping Agency k1", ar: "وكالة القرين" }, short: { en: "Qurain Shipping Agency k1", ar: "وكالة القرين" } },
    } as never;
    const s = { id: "SF-1", importer: "i", exporter: "e", agent: "b", checklist: [], docs: [] } as never;
    expect(strangersNamed({ orgs, docs: {} }, s, "Shatura Shipping Agency issues the delivery order", new Set())).toEqual(["Shatura Shipping Agency"]);
    expect(strangersNamed({ orgs, docs: {} }, s, "Qurain Shipping Agency k1 issues the delivery order", new Set())).toEqual([]);
    expect(strangersNamed({ orgs, docs: {} }, s, "Shatura Shipping Agency issued it before", new Set(["a"]))).toEqual([]);
  });
});

describe("a day in its tense, each verb with its own day", () => {
  it("reads 'left' and 'arrives' each with the day after it, never the next one's", () => {
    const now = Date.parse("2026-10-05T10:00:00Z");
    expect(tenseSlips("غادرت 1 أكتوبر 2026 · تصل 31 أكتوبر 2026", now)).toEqual([]);
    expect(tenseSlips("Left 1 Oct 2026 · arrives 31 Oct 2026", now)).toEqual([]);
    expect(tenseSlips("Left 9 Oct 2026 · arrives 31 Oct 2026", now)).toHaveLength(1);
  });
});

describe("a company's name kept whole", () => {
  it("reads 'Baltic Shipping Agencies Co.' as one name, never as the end of a sentence", () => {
    const names = ["Baltic Shipping Agencies Co."];
    expect(repeatedSentence("اعتذر وكيل الشحن لشركة الطيران Baltic Shipping Agencies Co. عن إذن التسليم · SF-26-0417. لا يمثّل الناقل. اطلبوه من وكيل الشحن لشركة الطيران الذي يمثّل الناقل.", names)).toBeUndefined();
    expect(repeatedSentence("Baltic Shipping Agencies Co. declined the delivery order. Baltic Shipping Agencies Co. declined the delivery order for you.", names)).toBeDefined();
  });
});

// A page read the same way in both languages (RUN-PLAN D429): an Arabic word keeps its marks (the shadda, the vowels)
// whole, and a month is light in Arabic as in English; two rows of one list each say their own facts.
describe("a page says each thing once, measured alike in both languages", () => {
  it("an Arabic word with its marks is one word, and a date says nothing twice", () => {
    expect(saidTwiceOnPage([{ where: "lead", lines: ["قُدّمت في 12 أكتوبر 2026."] }, { where: "card", heading: "قُدّمت كلها", lines: [] }])).toBeUndefined();
    expect(saidTwiceOnPage([{ where: "lead", lines: ["الموعد 29 أكتوبر 2026، خلال 28 يوماً."] }, { where: "row", lines: ["قبل الشحن · 29 أكتوبر 2026 (خلال 28 يوماً)"] }])).toBeUndefined();
    expect(saidTwiceOnPage([{ where: "lead", lines: ["Due 29 Oct 2026, in 28 days."] }, { where: "row", lines: ["Before shipping · 29 Oct 2026 (in 28 days)"] }])).toBeUndefined();
    // (the same status in both places is still found, marks and all)
    expect(saidTwiceOnPage([{ where: "lead", heading: "حُوّلت الحصيلة إلى البائع نينغبو", lines: [] }, { where: "list", heading: "حُوّلت الحصيلة إلى البائع نينغبو", lines: [] }])).toBeDefined();
  });
  it("rows of one list say their own facts the same way; a row and the step above it don't", () => {
    const row = (i: number, line: string) => ({ where: `asked: ${i}`, heading: "Commercial invoice", lines: [line], named: true, group: "asked" });
    expect(saidTwiceOnPage([row(1, "Asked by the customs administration · From you"), row(2, "Asked by the customs administration · Issued by the line")])).toBeUndefined();
    expect(saidTwiceOnPage([{ where: "lead", heading: "Asked by the customs administration, from you", lines: [] }, row(1, "Asked by the customs administration · From you")])).toBeDefined();
  });
  it("what a step leading a page says already is left out of a line under it", () => {
    expect(leftToSay("You marked the draft accepted on 3 Nov. The bank then presents them to you.", "You marked the draft for USD 1,000 accepted on 3 Nov.")).toBe("The bank then presents them to you.");
    expect(leftToSay("The bank then presents them to you.", "Waiting for the documents.\nThe bank then presents them to you.")).toBe("");
  });
  it("a sentence under a lead that says it, or says it and more, is left out, however few its words (manual run 24)", () => {
    // (the collecting bank's step in hand on a draft the importer marked paid: two words each once the names are set aside)
    const names = ["Bayan Foods Trading", "Avícola Campos Verdes S.A."];
    const lead = "Record the draft's payment\nIt fell due on 17 Nov 2026. Bayan Foods Trading marked it paid on 17 Nov 2026. Once the funds are with you, record the payment, then remit the proceeds to Avícola Campos Verdes S.A.";
    expect(leftToSay("Bayan Foods Trading marked it paid on 17 Nov 2026. Once the funds are with you, record the payment.", lead, names)).toBe("");
    // (another day, or a word the lead doesn't say, is something more)
    expect(leftToSay("Bayan Foods Trading marked it paid on 18 Nov 2026.", lead, names)).toBe("Bayan Foods Trading marked it paid on 18 Nov 2026.");
    // a line the measure doesn't read as sentences (it opens as a label does) is kept, never dropped unread: the seller's
    // lead under a credit, "Needed now: the goods have shipped. Under credit …", lost the credit's last day with it
    const credit = "Needed now: the goods have shipped. Under credit LC-26-QB-01188, the documents were due at Severny Kapital Bank by 12 Oct 2026.";
    expect(leftToSay(credit, "Each goes to the bank as it comes in. Last day: 12 Oct 2026.", ["Severny Kapital Bank"])).toBe(credit);
    expect(leftToSay("Bayan Foods Trading marked it unpaid.", lead, names)).toBe("Bayan Foods Trading marked it unpaid.");
  });
  it("a company's name ending a sentence ends it: what the card under a lead says is left out in English as in Arabic (D467)", () => {
    const names = ["Gorizont Trading Co.", "Severny Kapital Bank"];
    const lead = "The invoice is made out to Al Rawdah Foods Co., not the applicant Gorizont Trading Co. Correct the documents, and they go to Severny Kapital Bank as corrected.";
    const card = "Correct the document and they go to Severny Kapital Bank as corrected. Or present them as they are: Severny Kapital Bank decides whether to take them up.\nThe invoice is made out to Al Rawdah Foods Co., not the applicant Gorizont Trading Co.";
    expect(leftToSay(lead, card, names)).toBe("");
    // (a name inside a sentence still ends none: "Baltic Shipping Agencies Co. issues it" is one sentence)
    expect(leftToSay("Baltic Shipping Agencies Co. issues the delivery order once the bill is surrendered.", "It is collected at Saint Petersburg.", ["Baltic Shipping Agencies Co."])).toBe("Baltic Shipping Agencies Co. issues the delivery order once the bill is surrendered.");
  });
  it("a document's name is a word of its own, never the start of a longer one (run 355, D469)", () => {
    // (the importer's step in Arabic: "رفض Severny Kapital Bank المستندات" over "يعيد المستندات", two things; the document named
    // "مستند" read inside "المستندات" made the two one sentence)
    const names = ["Severny Kapital Bank", "نينغبو إيفربرايت"], things = ["مستند", "الفاتورة التجارية"];
    const lead = { where: "the step leading the page", heading: "رفض Severny Kapital Bank المستندات", lines: ["وأوجه عدم المطابقة في الفاتورة التجارية. يعيد المستندات. يمكن لـنينغبو إيفربرايت تقديم مستندات مصحّحة بحلول 22 أكتوبر 2026."] };
    expect(saidTwiceOnPage([lead], names, things)).toBeUndefined();
    // (in English too: "Document" is no word inside "Documents")
    expect(saidTwiceOnPage([{ where: "a", lines: ["Documents returned to the bank today."] }, { where: "b", lines: ["Document returned to the bank today."] }], [], ["Document"])).toBeDefined();
    expect(saidTwiceOnPage([{ where: "a", lines: ["Documents held by the bank today."] }, { where: "b", lines: ["Document sent by the bank today."] }], [], ["Document"])).toBeUndefined();
    // (and still a word where it stands alone or ends at a stop, "مستند." and "Document's")
    expect(leftToSay("The bank holds the Document.", "The bank holds the Document's copy.", [], ["Document"])).toBe("");
  });
  it("a party's own words, quoted, are one unit: gone whole where said below, kept whole where only part is (manual run E5, F32, F41)", () => {
    const names = ["Bayan Foods Trading", "Baltic Trade Bank", "PT Sinar Kertas Nusantara"];
    // (the bank's lead over the amendment asked, the request on the credit's row below it: the quotation goes whole,
    // never its first sentence alone with a stray quotation mark left)
    const lead = "\"Extend the latest shipment date to 10 November. The vessel JAVA MERIDIAN 051W sails on 7 November.\" Send the amended credit with its amendment number, or decline the request with your reason.";
    const row = "Extend the latest shipment date to 10 November. The vessel JAVA MERIDIAN 051W sails on 7 November.";
    expect(leftToSay(lead, row, names)).toBe("Send the amended credit with its amendment number, or decline the request with your reason.");
    // (only its first sentence below: the quotation stays whole)
    expect(leftToSay(lead, "Extend the latest shipment date to 10 November.", names)).toBe(lead);
    // (in Arabic, the quotation marks the pages use)
    const ar = "«مدّدوا آخر موعد للشحن إلى 10 نوفمبر. تبحر السفينة جاوة ميريديان في 7 نوفمبر». أرسلوا الاعتماد المعدّل برقم التعديل، أو اعتذروا عن الطلب مع ذكر السبب.";
    expect(leftToSay(ar, "مدّدوا آخر موعد للشحن إلى 10 نوفمبر. تبحر السفينة جاوة ميريديان في 7 نوفمبر.", names)).toBe("أرسلوا الاعتماد المعدّل برقم التعديل، أو اعتذروا عن الطلب مع ذكر السبب.");
    // (the seller's link page on the credit's cancellation: the importer's reason quoted in the lead and in the card)
    const why = "Baltic Trade Bank asks on behalf of Bayan Foods Trading: \"Our customer cancelled the order this paper was for.\" If you agree, the credit ends.";
    const card = "Bayan Foods Trading asked on 17 Nov 2026: \"Our customer cancelled the order this paper was for.\" Baltic Trade Bank sent it to you on 17 Nov 2026.";
    expect(leftToSay(why, card, names)).toBe("If you agree, the credit ends.");
    expect(saidTwiceOnPage([{ where: "the lead", lines: [why] }, { where: "the card", lines: [card] }], names)).toBeDefined();
    // (another reason quoted is another thing; a short value quoted is no one's words)
    expect(saidTwiceOnPage([{ where: "the lead", lines: [why] }, { where: "the card", lines: ["Bayan Foods Trading asked on 17 Nov 2026: \"The goods were sold elsewhere before shipment.\""] }], names)).toBeUndefined();
    expect(saidTwiceOnPage([{ where: "a", lines: ["Sila read the consignee as \"Bayan\", with 60% confidence."] }, { where: "b", lines: ["The consignee reads \"Bayan\" on the invoice."] }], names)).toBeUndefined();
  });
  it("works out its lists of names once, not for every sentence (D465)", () => {
    // (every plan runs this measure over a thousand companies' and documents' names: sorted again for every sentence, the
    // core tests and CI's walks took twice as long from batch AP, and a desk worked it out for every file it lists)
    const names = Array.from({ length: 600 }, (_, i) => `Company ${i} Co.`), things = Array.from({ length: 900 }, (_, i) => `Document ${i}`);
    const items = Array.from({ length: 40 }, (_, i) => ({ where: `b${i}`, lines: [`Company ${i} Co. sent Document ${i} on 1 Oct 2026.`] }));
    expect(saidTwiceOnPage(items, names, things)).toBeUndefined();
    const sort = Array.prototype.sort; let long = 0;
    Array.prototype.sort = function (this: unknown[], ...a: unknown[]) { if (this.length > 50) long++; return sort.apply(this, a as never); };
    try {
      saidTwiceOnPage(items, names, things);
      leftToSay(items[0].lines[0], items[1].lines[0], names, things);
      // (the same lists made again, as each plan makes them: worked out from what they hold)
      leftToSay(items[2].lines[0], items[3].lines[0], [...names], [...things]);
    } finally { Array.prototype.sort = sort; }
    expect(long).toBe(0);
  });
});

describe("a change said only where the value changed (docs/build/FACTS-PLAN.md step 4, D803)", () => {
  it("finds a value said to change to itself, and nothing in a real change", () => {
    expect(changedToItself("- Goods: Flags and paving, hearth or wall tiles → Flags and paving, hearth or wall tiles\n- Tariff code: 690721 → 690722")).toBe("Flags and paving, hearth or wall tiles → Flags and paving, hearth or wall tiles");
    // (goods are listed with semicolons: a line added is a change)
    expect(changedToItself("Goods: Luminaires and lighting fittings → Luminaires and lighting fittings; meat of bovine animals")).toBeUndefined();
    expect(changedToItself("Payment: Letter of credit → Open account.")).toBeUndefined();
    expect(changedToItself("Code: 690721 → 690722")).toBeUndefined();
    expect(changedToItself("Changed from Open account → Open account")).toBe("Open account → Open account");
    expect(changedToItself("البضاعة: بلاط → بلاط")).toBe("بلاط → بلاط");
    expect(changedToItself("No arrow here.")).toBeUndefined();
  });
});
