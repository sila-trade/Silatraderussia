import { describe, expect, it } from "vitest";
import { spellOut } from "@core/spell";

describe("initials spelled out", () => {
  it("a body named alone, once, the abbreviation after", () => {
    expect(spellOut("FCS Order No. 1192; FCS plans")).toBe("Federal Customs Service of Russia (FCS) Order No. 1192; FCS plans");
  });
  it("a reference keeps its initials", () => {
    expect(spellOut("Measure FCS-PM-26-021 and CBR-BL-26-0031")).toBe("Measure FCS-PM-26-021 and CBR-BL-26-0031");
  });
  it("a word made with the name still names the body", () => {
    expect(spellOut("books the inspection with the FCS-approved body")).toBe("books the inspection with the Federal Customs Service of Russia (FCS)-approved body");
  });
});
