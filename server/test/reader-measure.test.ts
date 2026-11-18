import { describe, expect, it } from "vitest";
import { compare, type Reading } from "../src/reader/fields";
import { withReading } from "@core/form-reading";
import { readsOf } from "@core/doc-fields";

const v = <T>(value: T, confidence = 0.97) => ({ value, confidence, page: 1 });
const line = (packages: number) => ({ desc: { en: "LED panel lights 600x600 mm, 40 W", ar: "" }, hs: "940542000000", qty: 0, unit: "pcs", unitPrice: 0, value: 0, netKg: 900, grossKg: 1000, packages, origin: "CN" });

// A packing list's form has no totals: they are its lines', added up on signing. The reading of its totals is neither
// laid over the form nor measured against what was signed, so one line the sender corrected counts once (release run 389,
// live "features": 8/10 for one correction, the read total 40 against the signed lines' 42).
describe("a packing list's totals, read but not on its form", () => {
  const r: Reading = { number: v("NB-PL-0091"), date: v("2026-10-01"), packages: v(40), netKg: v(900), grossKg: v(1000),
    lines: [{ desc: v("LED panel lights 600x600 mm, 40 W"), hs: v("940542000000"), packages: v(40, 0.55), netKg: v(900), grossKg: v(1000) }] };
  it("the type's table says what its form shows: a packing list's totals off it, a weight certificate's on, no invoice issuer", () => {
    for (const k of ["packages", "grossKg", "netKg"]) { expect(readsOf("PL")).not.toContain(k); expect(readsOf("WEIGHT")).toContain(k); }
    expect(readsOf("INV")).not.toContain("issuingBody");
  });
  it("a correction to a line counts once against the reading", () => {
    const o = compare("PL", r, { number: "NB-PL-0091", date: "2026-10-01", packages: 42, netKg: 900, grossKg: 1000, lines: [line(42)] });
    expect([o.fields.packages, o.fields.netKg, o.fields.grossKg]).toEqual([undefined, undefined, undefined]);
    expect(o.fields["lines.0.packages"]).toBe("corrected");
    expect(o.total - o.agreed).toBe(1);
  });
  it("the form doesn't take the read totals either", () => {
    const f = withReading({}, { mode: "prefill", type: "PL", entered: { packages: 40, netKg: 900, grossKg: 1000, number: "NB-PL-0091", lines: [line(40)] } } as never, []);
    expect([f?.entered.packages, f?.entered.number]).toEqual([undefined, "NB-PL-0091"]);
  });
});
