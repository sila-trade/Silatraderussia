import { describe, expect, it } from "vitest";
import { dealMeansWords } from "@core/goods-words";

// What the deal chosen in the new-file wizard means for the file, said by the core (goods-words.ts dealMeansWords),
// not composed in the screen: who books the transport, the payment's course, a bank's financing, how the bill reaches
// the importer, bulk or multimodal carriage.

const sup = { en: "Ningbo Everbright" };
const en = (x: ReturnType<typeof dealMeansWords>) => x.map((l) => l.en);

describe("what the deal means, from the core", () => {
  it("says who books, how the credit runs and how the paper bill travels", () => {
    expect(en(dealMeansWords({ incoterm: "CIF", payment: "lc", mode: "sea", bill: "paper" }, sup))).toEqual([
      "Ningbo Everbright books and pays the transport to Russia and insures the goods.",
      "The supplier accepts the order and sends its proforma invoice. Your bank issues the credit with it. The banks examine the supplier's documents against the credit before paying.",
      "The paper originals travel through the banks.",
    ]);
    expect(en(dealMeansWords({ incoterm: "FOB", payment: "open", mode: "sea", bill: "paper", telex: true }))[0]).toBe("You book and pay the main transport. Name your forwarder on the next step if you have one.");
    expect(en(dealMeansWords({ incoterm: "FOB", payment: "open", mode: "sea", bill: "paper", telex: true })).at(-1)).toMatch(/^The supplier surrenders the originals at origin/);
  });

  it("names the supplier where it is known, and the generic party where it isn't", () => {
    expect(dealMeansWords({ incoterm: "DDP" })[0].en).toBe("The supplier books and pays the transport to Russia, the duty and the clearance. Your broker still files the declaration, in your name.");
    const bulk = dealMeansWords({ incoterm: "CFR", payment: "advance", mode: "sea", bill: "paper", bulk: true }, sup).at(-1)!;
    expect(bulk.en).toContain("Ningbo Everbright sends a weight certificate");
  });

  it("said to the customs representative opening the file for its client: the client books, pays and holds the bill", () => {
    const client = (d: Parameters<typeof dealMeansWords>[0]) => en(dealMeansWords(d, undefined, true));
    expect(client({ incoterm: "FOB", payment: "lc", mode: "sea", bill: "ebl" })).toEqual([
      "Your client books and pays the main transport. Name its forwarder on the next step if it has one.",
      "The supplier accepts the order and sends its proforma invoice. The client's bank issues the credit with it. The banks examine the supplier's documents against the credit before paying.",
      "The eBL passes through the banks in Sila, with nothing to courier.",
    ]);
    expect(client({ incoterm: "CPT", payment: "cad", collection: "da", mode: "sea", bill: "paper", telex: true })[1]).toMatch(/the client's bank presents them to the client, and hands them over when it accepts the draft\.$/);
    expect(client({ incoterm: "CPT", payment: "cad", mode: "sea", bill: "swb" }).slice(1)).toEqual([
      "The supplier accepts the order and sends its proforma invoice. Its documents then go through the banks with its collection instruction: the client's bank presents them to the client, and hands them over when it pays.",
      "No originals: the goods are released to your client as named consignee.",
    ]);
    expect(client({ incoterm: "CIP", payment: "advance", mode: "sea", bill: "paper" }).slice(1)).toEqual([
      "The supplier accepts the order and sends its proforma invoice: the client pays against it, and the supplier ships once the money is in. No bank handles the documents: the supplier sends them to you.",
      "The paper originals come to your client by courier.",
    ]);
    expect(client({ incoterm: "CIP", payment: "ncv", mode: "air" })[1]).toMatch(/the customs value is set by the method you choose, and may differ\.$/);
    expect(client({ incoterm: "CIP", payment: "lc", financing: "trust_receipt", mode: "sea", bill: "paper" })[2]).toBe("With the import loan, the client's bank decides it, then pays for the documents from the loan and releases them to the client once it signs the bank's drawdown request. The client repays the loan later.");
  });

});

describe("what happens when the file opens, from the core", () => {
  it("says who is asked for what and when, and how the broker is reached", async () => {
    const { openingWords } = await import("@core/goods-words");
    const bill = { en: "bill of lading" };
    const dO = { en: "Delivery order" };
    expect(openingWords.forwarderAsk([{ en: "Bill of lading" }, dO], true)).toEqual({ first: { en: "the bill of lading and the delivery order" }, freight: true });
    expect(openingWords.forwarderAsked("Volga", openingWords.forwarderAsk([{ en: "Bill of lading" }], false)!, "lc").en).toBe("The forwarder, Volga, is asked for the bill of lading once the letter of credit is in.");
    expect(openingWords.forwarderAsk([], false)).toBeUndefined();
    // (who applies for the credit: the client on Sila itself, the broker only for one off Sila; readiness audit R2-56)
    expect(openingWords.creditAsked("client").ru).toMatch(/^Получив от поставщика документ «проформа-инвойс», клиент поручит своему банку открыть документ «аккредитив»/);
    expect(openingWords.creditAsked("forClient").ru).toMatch(/поручите банку клиента открыть/);
    expect(openingWords.creditAsked().en).toMatch(/ask your bank for the letter of credit/i);
    expect(openingWords.ownRequest(openingWords.forwarderAsk([], true)!).en).toBe("It gets its own request for its freight invoice once the goods are loaded.");
    expect(openingWords.bookingDates(bill, false).en).toBe("Dates and where the goods leave from come with the booking: the supplier or its forwarder adds them to the file, and the bill of lading confirms them.");
    expect(openingWords.arranging("line").en).toBe("The shipping line or its agent is asked to name the customs broker. One you appointed gets the file once it accepts; one new to you, you appoint first.");
    // (an appointment doesn't "fill itself": it is the one already signed: D375)
    expect(openingWords.papers("signed").en).toBe("Your company papers come from your account, and the broker's appointment is the one you have already signed. Nothing to send for them.");
    // (run K, 10 November: an appointment signed as the file opens isn't "already signed" before it is)
    expect(openingWords.papers("signing").en).toBe("Your company papers come from your account, and the broker's appointment is the one you sign as you open it. Nothing to send for them.");
  });
});

describe("the wizard's choices, from the core", () => {
  it("names the payment, the terms and the draft being carried on", async () => {
    const { wizardWords } = await import("@core/goods-words");
    expect(wizardWords.collection(true).en).toBe("Documentary collection, documents against acceptance");
    expect(wizardWords.terms("CIF")).toEqual({ en: "CIF terms" });
    expect(wizardWords.carryingOn({ supplier: { en: "Ningbo Everbright" }, way: { en: "by sea" } }).en).toBe("Carrying on with the shipment you started: Ningbo Everbright; by sea.");
    expect(wizardWords.carryingOn({}).en).toBe("Carrying on with the shipment you started.");
    // names that hold commas of their own, kept apart; the goods and the payment in the sentence's case (D375)
    const all = wizardWords.carryingOn({ supplier: { en: "Ningbo Kaida Kitchenware Co., Ltd." }, goods: { en: "Table, kitchen or other household articles" },
      way: { en: "by sea" }, terms: "CFR", payment: { en: "Advance payment" } });
    expect(all.en).toBe("Carrying on with the shipment you started: Ningbo Kaida Kitchenware Co., Ltd.; table, kitchen or other household articles; by sea; CFR; advance payment.");
  });
});
