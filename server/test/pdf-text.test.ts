import { PDFDocument } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { fontsOf, plain } from "../src/pdf/kit";
import { sharedAhead } from "../src/pdf/brief";

// Text in the PDFs Sila makes, drawn in Inter with its Cyrillic (ADR 0020), in the platform's language: Russian and the
// Latin names of foreign parties draw as they are written; a script the fonts don't carry becomes "?".

describe("text in Sila's PDFs", () => {
  it("draws Russian, the rouble sign and accented Latin names as written; a script the fonts lack, as ?", async () => {
    const { r } = await fontsOf(await PDFDocument.create());
    const said = "ООО «Балтика Фудс Трейдинг» · Anadolu Trafo Elektrik Sanayi A.Ş. · Łódź · 3 696 000 ₽ · № 10216100/301126/0001234";
    expect(plain(r, said)).toBe(said);
    expect(plain(r, "صلة")).toBe("???");
  });

  it("says how far ahead of arrival the files were shared, after it when they came late, never as minus days", () => {
    expect(sharedAhead(3)).toBe("За 3 дня до прибытия");
    expect(sharedAhead(1)).toBe("За 1 день до прибытия");
    expect(sharedAhead(5)).toBe("За 5 дней до прибытия");
    expect(sharedAhead(0)).toBe("В день прибытия");
    expect(sharedAhead(-1)).toBe("Через 1 день после прибытия");
    expect(sharedAhead(-4)).toBe("Через 4 дня после прибытия");
  });
});
