import { describe, expect, it } from "vitest";
import { dealMeansWords } from "@core/goods-words";

// What the deal chosen in the new-file wizard means for the file, said by the core (goods-words.ts dealMeansWords),
// not composed in the screen: who books the transport, the payment's course, a bank's financing, how the bill reaches
// the importer, bulk or multimodal carriage.

const sup = { en: "Ningbo Everbright", ar: "نينغبو إيفربرايت" };
const en = (x: ReturnType<typeof dealMeansWords>) => x.map((l) => l.en);

describe("what the deal means, from the core", () => {
  it("says who books, how the credit runs and how the paper bill travels", () => {
    expect(en(dealMeansWords({ incoterm: "CIF", payment: "lc", mode: "sea", bill: "paper" }, sup))).toEqual([
      "Ningbo Everbright books and pays the transport to Kuwait and insures the goods.",
      "The supplier accepts the order and sends its proforma invoice. Your bank issues the credit with it. The banks examine the supplier's documents against the credit before paying.",
      "The paper originals travel through the banks.",
    ]);
    expect(en(dealMeansWords({ incoterm: "FOB", payment: "open", mode: "sea", bill: "paper", telex: true }))[0]).toBe("You book and pay the main transport. Name your forwarder on the next step if you have one.");
    expect(en(dealMeansWords({ incoterm: "FOB", payment: "open", mode: "sea", bill: "paper", telex: true })).at(-1)).toMatch(/^The supplier surrenders the originals at origin/);
  });

  it("names the supplier where it is known, and the generic party where it isn't", () => {
    expect(dealMeansWords({ incoterm: "DDP" })[0].en).toBe("The supplier books and pays the transport to Kuwait, the duty and the clearance. Your broker still files the declaration, in your name.");
    const bulk = dealMeansWords({ incoterm: "CFR", payment: "advance", mode: "sea", bill: "paper", bulk: true }, sup).at(-1)!;
    expect(bulk.en).toContain("Ningbo Everbright sends a weight certificate");
    expect(bulk.ar).toContain("ويرسل نينغبو إيفربرايت شهادة وزن");
  });

  it("says a bank's financing only where the payment carries it", () => {
    expect(en(dealMeansWords({ incoterm: "CIF", payment: "lc", financing: "murabaha" }))).toContain("With Murabaha, the supplier accepts the order subject to your bank's financing. Your bank decides it, then buys the goods and sells them to you, payable later.");
    expect(en(dealMeansWords({ incoterm: "CIF", payment: "cad", collection: "da", financing: "murabaha" })).some((l) => l.startsWith("With Murabaha"))).toBe(false);
  });
});

describe("what happens when the file opens, from the core", () => {
  it("says who is asked for what and when, and how the broker is reached", async () => {
    const { openingWords } = await import("@core/goods-words");
    const bill = { en: "bill of lading", ar: "سند الشحن" };
    const dO = { en: "Delivery order", ar: "إذن التسليم" };
    expect(openingWords.forwarderAsk([{ en: "Bill of lading", ar: "سند الشحن" }, dO], true)).toEqual({ first: { en: "the bill of lading and the delivery order", ar: "سند الشحن وإذن التسليم" }, freight: true });
    expect(openingWords.forwarderAsked("Al-Wafra", openingWords.forwarderAsk([{ en: "Bill of lading", ar: "سند الشحن" }], false)!, "lc").en).toBe("The forwarder, Al-Wafra, is asked for the bill of lading once the letter of credit is in.");
    expect(openingWords.forwarderAsk([], false)).toBeUndefined();
    expect(openingWords.ownRequest(openingWords.forwarderAsk([], true)!).en).toBe("It gets its own request for its freight invoice once the goods are loaded.");
    expect(openingWords.bookingDates(bill, false).en).toBe("Dates and where the goods leave from come with the booking: the supplier or its forwarder adds them to the file, and the bill of lading confirms them.");
    expect(openingWords.arranging("line").en).toBe("The shipping line or its agent is asked to name the customs broker. One you appointed gets the file once it accepts; one new to you, you appoint first.");
    // (an appointment doesn't "fill itself": it is the one already signed: D375)
    expect(openingWords.papers("signed").en).toBe("Your company papers come from your account, and the broker's appointment is the one you have already signed. Nothing to send for them.");
    expect(openingWords.papers("signed").ar).toBe("أوراق شركتكم من حسابكم، وتفويض المخلّص هو الذي وقّعتموه من قبل، ولا حاجة لإرسالها.");
    // (run K, 10 November: an appointment signed as the file opens isn't "already signed" before it is)
    expect(openingWords.papers("signing").en).toBe("Your company papers come from your account, and the broker's appointment is the one you sign as you open it. Nothing to send for them.");
    expect(openingWords.papers("signing").ar).toBe("أوراق شركتكم من حسابكم، وتفويض المخلّص هو الذي توقّعونه عند فتح الملف، ولا حاجة لإرسالها.");
  });
});

describe("the wizard's choices, from the core", () => {
  it("names the payment, the terms and the draft being carried on", async () => {
    const { wizardWords } = await import("@core/goods-words");
    expect(wizardWords.collection(true).en).toBe("Documentary collection, documents against acceptance");
    expect(wizardWords.terms("CIF")).toEqual({ en: "CIF terms", ar: "شرط التسليم CIF" });
    expect(wizardWords.carryingOn({ supplier: { en: "Ningbo Everbright", ar: "نينغبو" }, way: { en: "by sea", ar: "بحراً" } }).en).toBe("Carrying on with the shipment you started: Ningbo Everbright; by sea.");
    expect(wizardWords.carryingOn({}).en).toBe("Carrying on with the shipment you started.");
    // names that hold commas of their own, kept apart; the goods and the payment in the sentence's case (D375)
    const all = wizardWords.carryingOn({ supplier: { en: "Ningbo Kaida Kitchenware Co., Ltd.", ar: "نينغبو كايدا" }, goods: { en: "Table, kitchen or other household articles", ar: "أدوات مائدة" },
      way: { en: "by sea", ar: "بحراً" }, terms: "CFR", payment: { en: "Advance payment", ar: "دفع مقدّم" } });
    expect(all.en).toBe("Carrying on with the shipment you started: Ningbo Kaida Kitchenware Co., Ltd.; table, kitchen or other household articles; by sea; CFR; advance payment.");
    expect(all.ar).toBe("متابعة الشحنة التي بدأتموها: نينغبو كايدا؛ أدوات مائدة؛ بحراً؛ CFR؛ دفع مقدّم.");
    expect(wizardWords.howPay().ar).toBe("كيف تدفعون إلى المورد؟");
  });
});
