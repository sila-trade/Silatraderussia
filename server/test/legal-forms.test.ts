import { describe, expect, it } from "vitest";
import { endsInForm, LEGAL_FORMS, nameWords } from "@core/legal-forms";
import { sameCompany } from "@core/parties";
import { nameKey } from "@core/review";

// One list of company legal forms behind every reader of a company's name. Four lists kept apart each missed forms the
// others had: the reader cut "Maison Lumière Cosmétiques SAS" to "Maison Lumière" (manual run 5, M65).

const org = (en: string) => ({ name: { en, ar: en }, short: { en, ar: en } });

describe("company legal forms", () => {
  it("a name ends in its form however it is written", () => {
    for (const n of ["Maison Lumière Cosmétiques SAS", "Gulf Bridge Co., Ltd.", "Al-Sour Freight Services W.L.L.", "Nordic Line A/S", "Hsinchu NetLink Sdn. Bhd.", "Allianz Global SE"]) expect(endsInForm(n)).toBe(true);
    for (const n of ["Lyon, France", "Maison Lumière", "Kuwait International Airport"]) expect(endsInForm(n)).toBe(false);
  });

  it("the same company with its form or without, in every reader of names", () => {
    expect(sameCompany(org("Maison Lumière Cosmétiques"), "MAISON LUMIÈRE COSMÉTIQUES S.A.S.")).toBe(true);
    expect(sameCompany(org("Gulf Horizon Trading"), "Gulf Horizon Trading Co. W.L.L.")).toBe(true);
    expect(sameCompany(org("Gulf Horizon Trading"), "Gulf Horizon Shipping")).toBe(false);
    expect(nameKey("Maison Lumière Cosmétiques SAS")).toBe(nameKey("Maison Lumière Cosmétiques"));
    expect(nameWords("Nordic Line A/S")).toEqual(["nordic", "line"]);
    // (screening sets the same forms aside, from the same list)
    for (const f of ["sas", "wll", "kpsc", "gmbh", "sdn", "bhd", "ذمم"]) expect(LEGAL_FORMS.has(f)).toBe(true);
  });
});
