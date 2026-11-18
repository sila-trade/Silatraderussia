import { describe, expect, it } from "vitest";
import { orderedAs } from "@core/catalog";

// D460 (run L10 on Test, 11 November): the supplier asked to accept an order on an eBL file read "Your documents:
// Proforma invoice, Commercial invoice, Bill of lading". The form the parties agreed is a term of the order: the
// supplier books with a line that issues the eBL in Sila. The order names it.
const bl = { type: "BL" as const, label: { en: "Bill of lading", ar: "سند الشحن" } };
describe("the documents an order names to its supplier", () => {
  it("an eBL by its own name, in both languages", () => {
    expect(orderedAs({ mode: "sea", billKind: "ebl" }, bl)).toEqual({ en: "Electronic bill of lading (eBL)", ar: "سند شحن إلكتروني (eBL)" });
  });
  it("a paper bill and anything else as the file lists them", () => {
    expect(orderedAs({ mode: "sea", billKind: "paper" }, bl)).toEqual(bl.label);
    expect(orderedAs({ mode: "sea", billKind: "ebl" }, { type: "CI" as never, label: { en: "Commercial invoice", ar: "الفاتورة التجارية" } }).en).toBe("Commercial invoice");
  });
});
