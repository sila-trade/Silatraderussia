import { describe, expect, it } from "vitest";
import { incotermOf, sellerCarries, termsOf } from "@core/incoterms";

// The delivery terms a document states: one of Incoterms 2020's rules, or DAT of the 2010 edition a contract keeps, with the
// edition it names (the classifier of delivery terms, Решение КТС № 378, прил. 13: A8-07, В-14).
describe("incotermOf", () => {
  it("reads a rule, its place and the edition it names; DAT is the 2010 edition's and acts as DPU does", () => {
    expect(incotermOf("DAP Moscow (Incoterms 2010)")).toEqual({ rule: "DAP", place: "Moscow", edition: "2010" });
    expect(incotermOf("CIF Saint Petersburg")).toEqual({ rule: "CIF", place: "Saint Petersburg" });
    expect(incotermOf("DAT Moscow (Incoterms 2010)")).toEqual({ rule: "DAT", place: "Moscow", edition: "2010" });
    expect(incotermOf("DAT Novorossiysk")).toEqual({ rule: "DAT", place: "Novorossiysk", edition: "2010" });
    expect(termsOf("DAT Moscow")).toEqual(termsOf("DPU Moscow"));
    expect(sellerCarries("DAT Moscow (Incoterms 2010)")).toBe(true);
    // (the 2020 edition has no DAT: it renamed it DPU)
    expect(incotermOf("DAT Moscow (Incoterms 2020)")).toEqual({ rule: "", place: "DAT Moscow (Incoterms 2020)" });
    expect(incotermOf("Free carrier").rule).toBe("");
  });
});
