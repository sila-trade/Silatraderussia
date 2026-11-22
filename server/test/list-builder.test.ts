import { describe, expect, it } from "vitest";
import { listBi } from "../../web/src/lib/i18n";

// The one way a list is said (i18n.ts listBi): "A, B and C" in a sentence, "A, B, C" in a line; the things after the
// first in lower case, a name keeping its capital; in Arabic with و or ، (run K3's e-mails, 10 November).
describe("a list as one sentence says it", () => {
  const docs = [{ en: "Commercial invoice", ar: "الفاتورة التجارية" }, { en: "Bill of lading", ar: "سند الشحن" }, { en: "Packing list", ar: "قائمة التعبئة" }];
  it("things after the first in lower case, and before the last", () => {
    expect(listBi(docs, { things: true })).toEqual({ en: "Commercial invoice, bill of lading and packing list", ar: "الفاتورة التجارية وسند الشحن وقائمة التعبئة" });
    expect(listBi(docs, { things: true, and: false })).toEqual({ en: "Commercial invoice, bill of lading, packing list", ar: "الفاتورة التجارية، سند الشحن، قائمة التعبئة" });
  });
  it("names keep their capitals; one or none reads as itself", () => {
    expect(listBi([{ en: "Severny Kapital Bank", ar: "Severny Kapital Bank" }, { en: "Tamozhenny Partner", ar: "المرقاب" }]).en).toBe("Severny Kapital Bank and Tamozhenny Partner");
    expect(listBi([docs[0]], { things: true }).en).toBe("Commercial invoice");
    expect(listBi([]).en).toBe("");
  });
});
