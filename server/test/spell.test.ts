import { describe, expect, it } from "vitest";
import { spellOut } from "@core/spell";

describe("initials spelled out", () => {
  it("a body named alone, once, the abbreviation after", () => {
    expect(spellOut("PAFN Resolution 6/2023; PAFN plans")).toBe("Public Authority for Food and Nutrition (PAFN) Resolution 6/2023; PAFN plans");
  });
  it("a reference keeps its initials", () => {
    expect(spellOut("Measure PAFN-PM-26-021 and CBK-BL-26-0031")).toBe("Measure PAFN-PM-26-021 and CBK-BL-26-0031");
  });
  it("a word made with the name still names the body", () => {
    expect(spellOut("books the inspection with a PAI-approved body")).toBe("books the inspection with a Public Authority for Industry (PAI)-approved body");
  });
});
