import { describe, expect, it } from "vitest";
import { partAr } from "@core/parties";

// A company as the subject of an Arabic sentence (docs/build/ARABIC-TERMS.md, Agreement): the part it plays on the file,
// a masculine noun the verb agrees with, comes before its name. Each part, by mode where the trade names it differently.
describe("a company's part on the file, in Arabic", () => {
  const file = {
    importer: "imp", exporter: "exp", suppliers: ["sup2"], broker: "brk", awaitingBroker: "brk2", forwarder: "fwd",
    agent: "agt", line: "car", bank: "bnk", sellerBank: "sbnk",
  };

  it("names the trade's parties and the banks by their part", () => {
    expect(partAr(file, "imp")).toBe("المستورد");
    expect(partAr(file, "exp")).toBe("المورد");
    expect(partAr(file, "sup2")).toBe("المورد");
    expect(partAr(file, "brk")).toBe("المخلّص");
    expect(partAr(file, "brk2")).toBe("المخلّص");
    expect(partAr(file, "fwd")).toBe("وكيل الشحن");
    expect(partAr(file, "bnk")).toBe("البنك");
    expect(partAr(file, "sbnk")).toBe("البنك");
  });

  it("names the carrier and its agent as each mode calls them", () => {
    expect(partAr({ ...file, mode: "sea" }, "agt")).toBe("الوكيل الملاحي");
    expect(partAr({ ...file, mode: "air" }, "agt")).toBe("وكيل الشحن لشركة الطيران");
    expect(partAr({ ...file, mode: "sea" }, "car")).toBe("الخط الملاحي");
    expect(partAr({ ...file, mode: "air" }, "car")).toBe("الناقل الجوي");
    expect(partAr({ ...file, mode: "land" }, "car")).toBe("الناقل");
  });

  it("falls back to the company's kind where it has no part on the file, or there is no file", () => {
    expect(partAr(file, "other", "bank")).toBe("البنك");
    expect(partAr(file, "other", "broker")).toBe("المخلّص");
    expect(partAr(undefined, "imp", "carrier")).toBe("الناقل");
    expect(partAr(file, undefined, "trading")).toBe("الطرف");
    expect(partAr(file, "other")).toBe("الطرف");
  });
});
