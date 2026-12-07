// Audit 2026-12-07, L1-02: Инструкция 181-И и указания 4629-У, 6663-У, 7489-У в библиотеке нечитаемы: кириллица распознана латинскими двойниками
// The proof: fails on the audited commit 971700ce for the reason the card gives; passes once the fix lands.
// Kept out of the lanes (scripts/test.mjs reads server/test/*.test.ts only): npx vitest run test/zz-audit/L1-02.test.ts
import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

// Audit L1 (temporary): the library's texts as the citations read them. Each `it` states what the norm and the
// product's own contract expect; a failure is the defect.

const LAW = path.join(__dirname, "../../../web/public/law");
type P = { id: string; marker?: string; blank?: boolean; text: Record<string, string> };
const law = (id: string) => JSON.parse(fs.readFileSync(path.join(LAW, `${id}.json`), "utf8")) as { id: string; source: Record<string, unknown>; provisions: P[] };
const ru = (p?: P) => p?.text.ru ?? "";


describe("L1 library: legible text", () => {
  it("L1-OCR-181: Instruction 181-И and the Directions amending it read as Russian, not Latin look-alikes", () => {
    for (const id of ["ru-cbr-181i", "ru-cbr-6663u", "ru-cbr-7489u", "ru-cbr-4629u"]) {
      const all = law(id).provisions.map((p) => ru(p)).join("\n");
      const lat = (all.match(/[A-Za-z]/g) ?? []).length, cyr = (all.match(/[А-Яа-яЁё]/g) ?? []).length;
      console.log(id, "provisions:", law(id).provisions.length, "latin:", lat, "cyrillic:", cyr, "| sample:", all.slice(0, 90).replace(/\n/g, " "));
      expect(lat / Math.max(1, lat + cyr), `${id}: share of Latin letters in the Russian text`).toBeLessThan(0.05);
    }
    // and the instruction is cut into its chapters' points (4.1–4.3, which the UNK check names), not 15 blocks
    const ids = law("ru-cbr-181i").provisions.map((p) => p.id);
    console.log("181-И ids:", ids.join(","));
    expect(ids.some((x) => /^D4/.test(x)), "chapter 4 of 181-И (contract registration) is addressable").toBe(true);
  });
});

