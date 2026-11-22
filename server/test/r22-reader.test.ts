import { describe, expect, it } from "vitest";
import { PDFDocument, StandardFonts } from "pdf-lib";
import { readWithRules } from "../src/reader/rules";

// The reader's slips from the by-hand eBL runs of 6 November (docs/build/RUN-PLAN.md, R22a), each held here: an insurance
// certificate's insurer and voyage, an approval's validity in its text, and only the boxes a form shows filled.

type Put = { x: number; y: number; s: string; size?: number };
async function pdf(puts: Put[]) {
  const d = await PDFDocument.create(), f = await d.embedFont(StandardFonts.Helvetica), p = d.addPage([595, 842]);
  for (const x of puts) p.drawText(x.s, { x: x.x, y: 842 - x.y, size: x.size ?? 9, font: f });
  return Buffer.from(await d.save());
}
const row = (y: number, cells: [number, string][], size = 9): Put[] => cells.map(([x, s]) => ({ x, y, s, size }));
const val = (r: Record<string, unknown>, k: string) => (r[k] as { value?: unknown } | undefined)?.value;

describe("an insurance certificate as insurers print it (R22a)", () => {
  it("its insurer from the letterhead, not its title; the voyage in one box split into from and to", async () => {
    const bytes = await pdf([
      ...row(50, [[40, "PICC Property and Casualty, Guangdong Branch"]], 11), ...row(62, [[40, "Tianhe District, Guangzhou"]]), ...row(74, [[40, "China"]]),
      ...row(110, [[40, "Marine Cargo Insurance Certificate"]], 14),
      ...row(132, [[40, "Certificate no."], [200, "Date"], [300, "Assured"], [430, "Sum insured"]]),
      ...row(143, [[40, "PICC-GZ-MC-26-77215"], [200, "2026-11-05"], [300, "Foshan Coolair Appliances"], [430, "USD 92,400.00"]]),
      ...row(170, [[40, "Cover"], [200, "Voyage"], [330, "Conveyance"], [430, "Claims payable"]]),
      ...row(181, [[40, "Institute Cargo Clauses (A)"], [200, "Nansha, Guangzhou,"], [330, "Sea"], [430, "In Kuwait, in USD"]]),
      ...row(192, [[200, "China to Big Port of Saint Petersburg,"]]), ...row(203, [[200, "Kuwait"]]),
    ]);
    const { reading: r } = await readWithRules("INSCERT", bytes);
    expect(val(r, "issuingBody")).toBe("PICC Property and Casualty, Guangdong Branch");
    expect(val(r, "pol")).toBe("Nansha, Guangzhou, China");
    expect(val(r, "pod")).toBe("Big Port of Saint Petersburg, Kuwait");
  });
});

describe("an agency's approval: its validity in its text, and only the boxes its form has (R22a)", () => {
  it("\"Valid for one shipment until\" is its validity; a model named in its text fills no box", async () => {
    const bytes = await pdf([
      ...row(50, [[40, "Environment Public Authority, State of Kuwait"]], 11), ...row(62, [[40, "Shuwaikh Industrial"]]), ...row(74, [[40, "Kuwait"]]),
      ...row(110, [[40, "Import approval for equipment containing refrigerants"]], 14),
      ...row(132, [[40, "Certificate no."], [200, "Date"]]), ...row(143, [[40, "EPA-IMP-26-11511"], [200, "2026-11-06"]]),
      ...row(172, [[40, "Approval is given to import 400 split air conditioners, model CA-18W, each pre-charged with refrigerant R410A,"]]),
      ...row(185, [[40, "through Big Port of Saint Petersburg. Valid for one shipment until 6 February 2027."]]),
    ]);
    const { reading: r } = await readWithRules("CHEM", bytes);
    expect(val(r, "validUntil")).toBe("2027-02-06");
    expect(r.covers).toBeUndefined();
    // a type approval's form has the models box: there it fills
    const { reading: t } = await readWithRules("TYPE", bytes);
    expect(t.covers?.models?.value).toBe("CA-18W");
  });
});

describe("a letterhead's street address is not the document's number (R22c)", () => {
  it("\"No. 7 Lecong Furniture Avenue\" at the top of a bill of exchange: its number is the one under \"Certificate no.\"", async () => {
    const bytes = await pdf([
      ...row(50, [[40, "Shunde Office Furniture r22e"]], 11), ...row(62, [[40, "No. 7 Lecong Furniture Avenue, Shunde District"]]), ...row(74, [[40, "Foshan, Guangdong 528315, China"]]),
      ...row(110, [[40, "Bill of Exchange"]], 14),
      ...row(132, [[40, "Certificate no."], [200, "Date"], [300, "Amount"]]), ...row(143, [[40, "SOF-BE-26-0614"], [200, "2026-11-06"], [300, "USD 22,200.00"]]),
    ]);
    const { reading: r } = await readWithRules("BOE", bytes);
    expect(val(r, "number")).toBe("SOF-BE-26-0614");
    // (a number with words after it that aren't a street still reads by its first word: "562044387 du 02 Juillet 2015")
    const fr = await pdf([...row(50, [[40, "No. 562044387 du 02 Juillet 2015"]], 11), ...row(70, [[40, "Date: 2015-07-02"]])]);
    expect(val((await readWithRules("BOE", fr)).reading, "number")).toBe("562044387");
  });
});
