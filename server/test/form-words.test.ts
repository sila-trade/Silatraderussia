import { describe, expect, it } from "vitest";
import { eblClauseWords, freightByTermsWords, originalsWords, shipperOrderWords } from "@core/bl-words";
import { callsForWords, fileDeclaresWords, presentationDaysWords, toShipperOrderWords } from "@core/entry-words";
import { EBL_RULEBOOK_VERSION } from "@core/parties";
import { PERIODS } from "@core/periods";

// What the bill and the document forms say, from the rules core (bl-words.ts, entry-words.ts): the originals as bills
// state them, the eBL's clause with the rulebook's version, freight by the terms, a bill to the shipper's order, the
// credit's presentation period, and a line's code against the file's.

describe("the bill's and the forms' words", () => {
  it("states originals in words and figures, and the eBL clause with the rulebook in force", () => {
    expect(originalsWords(3)).toEqual({ en: "Three (3)", ar: "ثلاثة (3)" });
    expect(eblClauseWords(EBL_RULEBOOK_VERSION).en).toContain(`version ${EBL_RULEBOOK_VERSION}.`);
    expect(freightByTermsWords("CIF", true).en).toBe("Under CIF the seller pays the carriage: freight prepaid");
    expect(freightByTermsWords("FOB", false).en).toBe("From the terms: FOB");
    expect(shipperOrderWords({ en: "Ningbo", ar: "نينغبو" }).ar).toBe("لأمر الشاحن (نينغبو)");
  });

  it("says what the forms ask, from the rules and the file", () => {
    expect(presentationDaysWords().en).toBe(`Days after shipment to present the documents (${PERIODS.presentationDays} if it doesn't say)`);
    expect(toShipperOrderWords({ en: "Ningbo Co.", ar: "نينغبو" }).en).toBe("To order of the shipper, Ningbo Co.");
    expect(fileDeclaresWords("940542000000").en).toBe("The file declares 940542000000. A different code here is flagged on the file.");
    expect(callsForWords().en).toBe("What the beneficiary presents to you after shipment. Sila asks for them once the credit is in.");
    expect(callsForWords({ en: "Ningbo", ar: "نينغبو" }).en).toBe("What Ningbo presents to you after shipment. Sila asks for them once the credit is in.");
  });
});
