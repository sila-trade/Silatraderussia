import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { autofillMarks, changedFields, withoutFields } from "@core/entry-rules";
import { withReading } from "@core/form-reading";
import { DOC } from "@core/catalog";
import { docFields, hiddenRows } from "@core/doc-fields";
import type { DocType, Shipment } from "@core/types";

// A form's fields are named one way everywhere: the reader's marks (`covers.batches`), the form's own fields (entry.tsx
// Check, `data-field`), what Autofill filled and what the sender changed. Autofill counts and tints the fields the form
// shows by that name; a coverage or report field named another way went uncounted, untinted, and kept its "not sure" mark
// after the sender corrected it ("Sila filled 3 fields" over four, manual run 5, M64).

describe("a form's field names", () => {
  it("what Autofill filled on a certificate names each field it covers", () => {
    const before = { number: "", covers: { packages: 12 } }, after = { number: "LCL-COA-26-4417", covers: { packages: 12, batches: ["RS35-2610-A", "LQ06-2610-B"] } };
    expect(changedFields(before, after).sort()).toEqual(["covers.batches", "number"]);
    expect(changedFields({ ter: { number: "", tested: "" } }, { ter: { number: "TER-1", tested: "" } })).toEqual(["ter.number"]);
    expect(changedFields({ lines: [{ desc: { en: "a" }, batch: "" }] } as never, { lines: [{ desc: { en: "a" }, batch: "B1" }] } as never)).toEqual(["lines.0.batch"]);
  });

  it("a value read with low confidence where the form shows no mark is dropped by the same name", () => {
    expect(withoutFields({ covers: { batches: ["X"], packages: 3 }, ter: { number: "T", tested: "2026-01-01" } }, ["covers.batches", "ter.number"]))
      .toEqual({ covers: { packages: 3 }, ter: { tested: "2026-01-01" } });
    // a line's field goes back to the blank line's, so the line stays whole (a code dropped, not left undefined)
    const l = withoutFields({ lines: [{ desc: { en: "a", ru: "" }, hs: "8536699008", qty: 2, model: "M1" }] } as never, ["lines.0.hs", "lines.0.qty", "lines.0.model"]).lines![0];
    expect([l.hs, l.qty, "model" in l]).toEqual(["", 0, false]);
  });

  // (QA RD-18: an address read sure as an open-account invoice's "made out to", a field its form shows only on a credit,
  // went into the signed invoice unseen)
  it("a value read for a field the form hides on this file is dropped, however sure", () => {
    const s = { payment: "open" } as Shipment;
    expect(hiddenRows({ type: "INV", value: {}, s, payment: "open" })).toEqual(expect.arrayContaining(["creditRef"]));
    // (the buyer is asked whatever the payment, QA DCT-08)
    expect(hiddenRows({ type: "INV", value: {}, s, payment: "open" })).not.toContain("buyerName");
    expect(hiddenRows({ type: "INV", value: {}, s: { ...s, payment: "lc" }, payment: "lc" })).not.toContain("buyerName");
    // (the whole truck's weight is a road file's only: an air or rail freight invoice's form named a truck, RA-140)
    for (const mode of ["air", "rail", "sea"] as const) expect(hiddenRows({ type: "FREIGHT", value: {}, s: { mode } as Shipment })).toContain("truckKg");
    expect(hiddenRows({ type: "FREIGHT", value: {}, s: { mode: "land" } as Shipment })).not.toContain("truckKg");
    const src = readFileSync(new URL("../../web/src/components/sila/autofill.tsx", import.meta.url), "utf8");
    expect(src).toMatch(/a\.filled\.filter\(\(k\) => hidden\.includes\(k\)\)/);
  });

  it("every field the form shows names its key with its marks, the batch, dates and model of a goods line too", () => {
    const src = readFileSync(new URL("../../web/src/components/sila/entry.tsx", import.meta.url), "utf8");
    for (const f of ["batch", "produced", "expires", "model"]) expect(src).toContain(`<Check k={\`lines.\${i}.${f}\`}`);
    // (each of a type's own fields is drawn from its row in the table, its marks under the row's key: doc-fields.ts)
    expect(src).toContain("<Check k={r.key} />");
    const keys = new Set((Object.keys(DOC) as DocType[]).flatMap((t) => docFields(t).map((r) => r.key)));
    for (const k of ["covers.batches", "covers.packages", "covers.netKg", "ter.number", "ter.tested"]) expect(keys).toContain(k);
  });

  it("a corrected version marks to check only what Sila changed, not what its sender confirmed before (M66)", () => {
    const before = { number: "MLC-INV-26-0117", payBank: "BNP Paribas, Lyon Bellecour", payBic: "BNPAFRPPLYO", producerName: "" };
    const after = { ...before, producerName: "Maison Lumière Cosmétiques SAS" };
    expect(autofillMarks(before, after, ["payBank", "payBic", "producerName"])).toEqual({ filled: ["producerName"], doubt: ["producerName"] });
    // (a first upload: every field read is Sila's, and each it isn't sure of is marked)
    expect(autofillMarks({}, before, ["payBank"]).doubt).toEqual(["payBank"]);
  });

  it("the maker lands as the type's form asks it: an invoice's as printed, a certificate of origin's as the company on the file (M67)", () => {
    const parties = [{ id: "org-sup", name: { en: "Maison Lumière Cosmétiques SAS" }, short: { en: "Maison Lumière Cosmétiques" }, ids: {} }];
    const read = (type: "INV" | "COO") => withReading({}, { mode: "prefill", type, entered: { producerName: "Maison Lumière Cosmétiques SAS" } }, parties)!;
    expect(read("INV").entered).toMatchObject({ producerName: "Maison Lumière Cosmétiques SAS" });
    expect(read("INV").entered.producer).toBeUndefined();
    expect(read("COO").entered).toMatchObject({ producer: "org-sup" });
  });
});

// manual run 8, M124: a corrected bill read again gave "Shekou, China" over the form's "Shekou Port" and kept its
// CNSHK, so the place showed as changed and its list name was lost; a place read anew is matched to the list again
describe("a place read anew over a corrected version's form", () => {
  it("sheds the code the form held for the place before it; a place read as it was keeps it", () => {
    const start = { pol: "Shekou Port", polCode: "CNSHK", pod: "Pogranichny road crossing" };
    const r = withReading(start, { mode: "prefill", type: "FBL", entered: { pol: "Shekou, China", pod: "Verkhny Lars road crossing" } }, [])!;
    expect(r.entered.pol).toBe("Shekou, China");
    expect(r.entered.polCode).toBeUndefined();
    const same = withReading(start, { mode: "prefill", type: "FBL", entered: { pol: "Shekou Port" } }, [])!;
    expect(same.entered.polCode).toBe("CNSHK");
  });
});

// a packing list's totals are read as it prints them and shown on its form, where its sender checks them against its
// lines (manual run 29 kept a misread "1 of 2" its form didn't show; the reader marks a total that is one line's count
// and not their sum, rules.ts; the real shipments' run, 1 January 2027)
describe("a packing list read onto its form", () => {
  const lines = [{ desc: { en: "Dark chocolate bars" }, hs: "", qty: 0, unit: "pcs", unitPrice: 0, value: 0, netKg: 12, grossKg: 14, packages: 1, origin: "" },
    { desc: { en: "Milk chocolate pralines" }, hs: "", qty: 0, unit: "pcs", unitPrice: 0, value: 0, netKg: 10, grossKg: 12, packages: 1, origin: "" }];
  it("keeps the totals it prints beside its lines, for its sender to check", () => {
    const r = withReading({}, { mode: "prefill", type: "PL", entered: { number: "VD-PL-26-0144", packages: 1, grossKg: 26, netKg: 22, lines } as never }, [])!;
    expect(r.entered.number).toBe("VD-PL-26-0144");
    expect([r.entered.packages, r.entered.grossKg, r.entered.netKg]).toEqual([1, 26, 22]);
    expect(r.entered.lines?.map((l) => l.packages)).toEqual([1, 1]);
  });
  it("a weight certificate keeps the weight its text states", () => {
    const r = withReading({}, { mode: "prefill", type: "WEIGHT", entered: { number: "DS-1", netKg: 5_000_000, lines } as never }, [])!;
    expect(r.entered.netKg).toBe(5_000_000);
  });
});

// the owner, 17 November: what Sila reads, its form shows; an invoice's issuer is the supplier already on the file
describe("an invoice read onto its form", () => {
  it("keeps no issuer read from it: the seller is the supplier on the file", () => {
    for (const type of ["INV", "PROFORMA"] as const) {
      const r = withReading({}, { mode: "prefill", type, entered: { number: "CAZ-1", issuingBody: "Cerámica Azahar S.L.", total: 100 } as never }, [])!;
      expect(r.entered.issuingBody).toBeUndefined();
      expect(r.entered.total).toBe(100);
    }
  });
});
