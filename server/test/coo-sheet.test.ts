import { beforeAll, describe, expect, it } from "vitest";
import { sheetAs } from "@core/guide";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// Finding 83 (fix F17): the supplier asked for a certificate of origin read "For animals and their products, Kuwait's
// embassy in your country attests it too" on antibiotic tablets (hosted, SF-26-01056). The attestation is said where
// the veterinary quarantine asks it (G-COO-VET), and only there.

const sheet = (hs: string, country: string) => sheetAs({ mode: "sea", lines: [{ hs } as never], origin: { country } as never } as never, "COO")!;
beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });

describe("who issues the certificate of origin, as said to the supplier", () => {
  it("antibiotic tablets: the chamber of commerce, nothing of animals", () => {
    expect(sheet("3004100001", "JO").you?.en).toBe("A chamber of commerce in your country issues it.");
  });
  it("goods made in a GCC state: its government issues the GCC certificate, never a chamber", () => {
    const sa = sheet("3924100000", "SA"), om = sheet("3924100000", "OM");
    expect(sa.you?.en).toBe("The Ministry of Industry and Mineral Resources issues it, for national products.");
    expect(sa.you?.ar).toBe("تصدرها وزارة الصناعة والثروة المعدنية للمنتجات الوطنية.");
    expect(om.you?.en).toMatch(/^Your government issues it/);
    for (const g of [sa, om]) for (const t of [g.who, g.you, ...(g.shows ?? [])]) { expect(t?.en).not.toMatch(/chamber/i); expect(t?.ar).not.toMatch(/غرفة/); }
  });
  // Manual run 2 (15 November): Egyptian biscuits sold from a free zone in the UAE; the seller was told "A chamber of
  // commerce in your country issues it". The Arab certificate comes from where the goods were made.
  it("goods made in one country and shipped from another: a chamber where they were made", () => {
    const g = sheetAs({ mode: "sea", lines: [{ hs: "1905311100" } as never], origin: { country: "EG", from: "AE", freeZone: true } as never } as never, "COO")!;
    expect(g.you?.en).toBe("A chamber of commerce in Egypt, where the goods were made, issues it.");
    expect(g.who?.en).toBe("A chamber of commerce in Egypt, where the goods were made, issues it.");
    expect(g.you?.ar).toMatch(/^تصدرها غرفة تجارة في مصر، حيث صُنعت البضاعة\.$/);
    expect(sheet("1905311100", "EG").you?.en).toBe("A chamber of commerce in your country issues it.");
  });
});
