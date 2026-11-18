import { beforeAll, describe, expect, it } from "vitest";
import { RULES } from "@core/catalog";
import { askedHere, ruleNote } from "@core/engine";
import { sheetAs } from "@core/guide";
import { REQUIREMENTS } from "@core/regulation/requirements";
import type { Shipment } from "@core/types";
import { loadTariffFile, tariffPath } from "../src/core/env";

// A document several requirements ask for different goods says what the one asking it on the file says: a pesticide's
// permit is not told to set the conditions of a phytosanitary certificate.

const file = (hs: string, country = "DE") => ({ lines: [{ hs }], origin: { country }, mode: "sea" }) as unknown as Shipment;
const rule = (id: string) => RULES.find((r) => r.id === id)!;
const words = (b?: { en: string }[]) => (b ?? []).map((x) => x.en).join(" ");

describe("what Sila says of a document several requirements ask", () => {
  beforeAll(() => { loadTariffFile(tariffPath()); });

  it("every rule built from requirements that say different things carries a note true of all of them", () => {
    for (const r of RULES.filter((x) => x.layer === "goods" && x.law && x.law.length > 1)) {
      const notes = REQUIREMENTS.filter((q) => r.law!.includes(q.id) && q.ask).map((q) => q.ask!.note.en);
      if (new Set(notes).size > 1) expect(notes, r.id).not.toContain(r.note.en);
    }
  });

  it("a pesticide's permit: its own note, and no exporting country's certificate to meet its conditions", () => {
    const s = file("380891990001");
    expect(askedHere(rule("G-PAAF"), s).map((q) => q.id)).toEqual(["paaf-pesticides"]);
    expect(ruleNote(rule("G-PAAF"), s).en).toMatch(/pesticide/);
    const g = sheetAs(s, "PAAF")!;
    expect(`${g.what.en} ${words(g.shows)} ${g.you?.en}`).not.toMatch(/phytosanitary|veterinary|certificate must meet/);
  });

  it("a plant permit: the conditions the phytosanitary certificate must meet", () => {
    const s = file("070200000000", "EG");
    expect(ruleNote(rule("G-PAAF"), s).en).toMatch(/plants/);
    expect(words(sheetAs(s, "PAAF")!.shows)).toMatch(/phytosanitary certificate must meet/);
  });

  it("an animal permit: the conditions the veterinary health certificate must meet", () => {
    const s = file("010410100001", "AU");
    expect(ruleNote(rule("G-PAAF"), s).en).toMatch(/animals/);
    expect(words(sheetAs(s, "PAAF")!.shows)).toMatch(/veterinary health certificate must meet/);
  });

  it("a certificate of analysis: the pepper's for ground red pepper, each batch's for a medicine or a cosmetic", () => {
    const pepper = file("090422000000", "IN"), medicine = file("300490919999", "CH");
    expect(ruleNote(rule("G-COA"), pepper).en).toMatch(/Sudan I/);
    expect(ruleNote(rule("G-COA"), pepper).en).not.toMatch(/medic/);
    expect(sheetAs(pepper, "COA")!.what.en).not.toMatch(/medic/i);
    expect(ruleNote(rule("G-COA"), medicine).en).toMatch(/each batch shipped/);
    expect(sheetAs(medicine, "COA")!.what.en).not.toMatch(/pepper/);
    // a cosmetic is released by the same Administration, on the same documents (MOH Resolution 340/2025, Arts. 1, 3)
    const lipstick = file("330410000000", "FR");
    expect(ruleNote(rule("G-COA"), lipstick).en).toMatch(/each batch shipped/);
    expect(ruleNote(rule("G-RELREQ"), lipstick).en).toMatch(/not to sell them until it permits their circulation/);
  });

  it("before the codes are known, the note is the one true of every requirement", () => {
    const s = { lines: [], origin: { country: "DE" }, mode: "sea" } as unknown as Shipment;
    const n = rule("G-PAAF").note;
    expect(ruleNote(rule("G-PAAF"), s)).toEqual({ en: `${n.en}.`, ar: `${n.ar}.` });
  });
});
