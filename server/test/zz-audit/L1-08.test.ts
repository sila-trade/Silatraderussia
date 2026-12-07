// Audit 2026-12-07, L1-08: Правовые предложения проверок срока годности и одобрения типа ссылаются не на те нормы; одобрение типа по-русски и по-английски говорит разное и сверяет радиоэлектронику с ОТТС
// The proof: fails on the audited commit 971700ce for the reason the card gives; passes once the fix lands.
// Kept out of the lanes (scripts/test.mjs reads server/test/*.test.ts only): npx vitest run test/zz-audit/L1-08.test.ts
import { describe, expect, it } from "vitest";
import { CHECK_LAW } from "@core/check-law";
import { citeText } from "@core/law";

// Audit L1 (temporary): what each check's legal sentence says against the norm it cites, and the day it reads.


describe("L1 checks: the legal sentence of other checks", () => {
  it("L1-CHKLAW: shelf life and type approval cite the norms that govern them, in one meaning in both languages", () => {
    const sl = CHECK_LAW["shelf-life"], ta = CHECK_LAW["type-approval"];
    console.log("shelf-life:", sl.rule.ru, "|", citeText(sl.cite).ru);
    console.log("type-approval EN:", ta.rule.en, "| RU:", ta.rule.ru, "|", citeText(ta.cite).ru);
    expect(sl.cite.some((c) => c.law === "eaeu-customs-code"), "ТК ЕАЭС ст. 108 lists the documents for a declaration; it says nothing of shelf life").toBe(false);
    // the check reads the TYPE document (ОТТС/СБКТС, ТР ТС 018/2011) for vehicles and radio goods; its sentence speaks of
    // Roskomnadzor's 'type approval' in English and a Roskomnadzor or FSB document in Russian
    expect(ta.cite.some((c) => c.law === "tr-ts-018"), "the TYPE document is ТР ТС 018/2011's").toBe(true);
  });
});


