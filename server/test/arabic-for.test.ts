import { describe, expect, it } from "vitest";
import { arFor, isolateNames, lowerFirst, plainText, setLatinNames, termsIn } from "../../web/src/lib/i18n";

// "for" in Arabic joins the noun after it as Arabic writes it: "للاعتماد المستندي", never "لـالاعتماد المستندي"
describe("Arabic 'for' before a noun", () => {
  it("drops the article's alif, joins an Arabic word, and keeps a Latin name apart", () => {
    expect(arFor("الاعتماد المستندي")).toBe("للاعتماد المستندي");
    expect(arFor("التحصيل المستندي")).toBe("للتحصيل المستندي");
    expect(arFor("ميناء الشويخ")).toBe("لميناء الشويخ");
    expect(arFor("Warba Bank")).toBe("لـWarba Bank");
  });
});

// a Latin company name ending in a full stop keeps the stop at its end in Arabic text, and leaves it when copied
describe("Latin company names in Arabic text", () => {
  it("sets apart only the companies' own names, once, and copies them plain", () => {
    setLatinNames(["Rawabi Office Systems Co.", "Al-Sanabel Foodstuff Co.", "Rheinwerk Elektrotechnik GmbH", "شركة الصلبوخ."]);
    const ar = isolateNames("تطلب Rawabi Office Systems Co. أن تخلّصوا الشحنة SF-26-01005.");
    expect(ar).toBe("تطلب ⁨Rawabi Office Systems Co.⁩ أن تخلّصوا الشحنة SF-26-01005.");
    // a name without a full stop, an Arabic one, a sentence's own stop and a name already set apart stay as they are
    expect(isolateNames("Rheinwerk Elektrotechnik GmbH · شركة الصلبوخ.")).toBe("Rheinwerk Elektrotechnik GmbH · شركة الصلبوخ.");
    // a Latin name or reference before " · " and a number: a right-to-left mark keeps the number with the Arabic (N10)
    expect(isolateNames("Khalid Al-Mutairi · 15 نوفمبر 2026")).toBe("Khalid Al-Mutairi\u200F · 15 نوفمبر 2026");
    expect(isolateNames("BB-R-4417 · 15 نوفمبر 2026")).toBe("BB-R-4417\u200F · 15 نوفمبر 2026");
    expect(isolateNames("Khalid Al-Mutairi · 15 Nov 2026")).toBe("Khalid Al-Mutairi · 15 Nov 2026");
    expect(isolateNames(ar)).toBe(ar);
    expect(isolateNames("Al-Sanabel Foodstuff Co.")).toBe("⁨Al-Sanabel Foodstuff Co.⁩");
    expect(plainText(ar)).toBe("تطلب Rawabi Office Systems Co. أن تخلّصوا الشحنة SF-26-01005.");
    // a name not yet on Sila (typed in the wizard) whose stop stands before Arabic punctuation: set apart too
    expect(isolateNames("كيف تدفعون إلى Ningbo Everbright Lighting Co., Ltd.؟")).toBe("كيف تدفعون إلى \u2068Ningbo Everbright Lighting Co., Ltd.\u2069؟");
    expect(isolateNames("بدأتموها: Ningbo Everbright Lighting Co., Ltd.؛ مصابيح")).toBe("بدأتموها: \u2068Ningbo Everbright Lighting Co., Ltd.\u2069؛ مصابيح");
    // (a closing bracket the same: it is the run's own)
    expect(isolateNames("كيف تدفعون إلى Gulf Foods (Kuwait)؟")).toBe("كيف تدفعون إلى \u2068Gulf Foods (Kuwait)\u2069؟");
    // a sentence's own stop after a Latin word, then Arabic text, is not a name's
    expect(isolateNames("أرسل CFR. ثم")).toBe("أرسل CFR. ثم");
    setLatinNames([]);
  });
});

// a document's name mid-sentence starts in lower case, a body's name never: "send the Environment Public Authority (EPA)
// approval", not "the environment Public Authority"
describe("a name mid-sentence", () => {
  it("lowers a document's name and keeps a body's or a country's", () => {
    expect(lowerFirst("Safety data sheet (SDS)")).toBe("safety data sheet (SDS)");
    expect(lowerFirst("Commercial invoice")).toBe("commercial invoice");
    expect(lowerFirst("Environment Public Authority (EPA) approval")).toBe("Environment Public Authority (EPA) approval");
    expect(lowerFirst("Ministry of Health (MOH) clearance")).toBe("Ministry of Health (MOH) clearance");
    expect(lowerFirst("Kuwait Fire Force approval")).toBe("Kuwait Fire Force approval");
  });
});

// the terms of sale with a Kuwaiti place read in Arabic as its Arabic name, every place the list names (D490: "CIP Salmi"
// stayed in Latin on the Arabic facts card, the list naming Salmi but the replacement leaving it out)
describe("terms of sale with a Kuwaiti place, in Arabic", () => {
  it("names every listed Kuwaiti place in Arabic, and leaves a foreign one as written", () => {
    expect(termsIn("CIP Salmi", "ar")).toBe("CIP السالمي");
    expect(termsIn("DAP Abdali", "ar")).toBe("DAP العبدلي");
    expect(termsIn("CFR Shuwaikh", "ar")).toBe("CFR الشويخ");
    expect(termsIn("FOB Ningbo", "ar")).toBe("FOB Ningbo");
    expect(termsIn("CIP Salmi", "en")).toBe("CIP Salmi");
  });
  // (D693, manual run 6 M98: "DAP Al-Rai, Kuwait" read "DAP Al-Rai, الكويت")
  it("puts a place into Arabic whole or not at all: its commas Arabic with it, a place partly unknown left as written", () => {
    expect(termsIn("DAP Al-Rai, Kuwait", "ar")).toBe("DAP Al-Rai, Kuwait");
    expect(termsIn("CFR Shuwaikh Port, Kuwait", "ar")).toBe("CFR ميناء الشويخ، الكويت");
  });
});
