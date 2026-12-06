import { beforeAll, describe, expect, it } from "vitest";
import { RULES } from "@core/catalog";
import { askedHere, ruleNote } from "@core/engine";
import { sheetAs } from "@core/guide";
import { REQUIREMENTS } from "@core/regulation/requirements";
import type { Shipment } from "@core/types";
import { loadTariffFile, tariffPath } from "../src/core/env";

// A document several requirements ask for different goods says what the one asking it on the file says: the
// registration certificate of a medicine is the Ministry of Health's, a medical device's Roszdravnadzor's.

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

  it("an animal permit: the conditions the veterinary certificate must meet", () => {
    const s = file("0104101000", "AU");
    expect(askedHere(rule("G-IMPPERMIT"), s).map((q) => q.id)).toEqual(["vet-permit"]);
    expect(ruleNote(rule("G-IMPPERMIT"), s).en).toMatch(/Rosselkhoznadzor's import permit/);
    expect(words(sheetAs(s, "IMPPERMIT")!.shows)).toMatch(/veterinary certificate must meet/);
  });

  it("a registration certificate: a medicine's or a medical device's, each by the requirement that asks it", () => {
    expect(askedHere(rule("G-REGCERT"), file("3004900008", "CH")).map((q) => q.id)).toEqual(["medicine"]);
    // (a device by what it is for: the declarant says so of the code, RG-08)
    const bandage = { ...file("3005100000", "CN"), unlisted: [{ hs: "3005100000", row: "device", by: "gorizont", at: "" }] } as Shipment;
    expect(askedHere(rule("G-REGCERT"), file("3005100000", "CN")).map((q) => q.id)).toEqual([]);
    expect(askedHere(rule("G-REGCERT"), bandage).map((q) => q.id)).toEqual(["medical-device"]);
    expect(ruleNote(rule("G-REGCERT"), file("3004900008", "CH")).ru).toMatch(/Регистрационное удостоверение/);
  });

  it("before the codes are known, the note is the one true of every requirement", () => {
    const s = { lines: [], origin: { country: "DE" }, mode: "sea" } as unknown as Shipment;
    const n = rule("G-IMPPERMIT").note;
    expect(ruleNote(rule("G-IMPPERMIT"), s)).toMatchObject({ en: `${n.en}.` });
  });
});
