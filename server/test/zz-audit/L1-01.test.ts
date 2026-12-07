// Audit 2026-12-07, L1-01: Срок действия сертификатов и деклараций о соответствии проверяется на день прибытия, а не на день регистрации ДТ (или заявления о выпуске до подачи ДТ)
// The proof: fails on the audited commit 971700ce for the reason the card gives; passes once the fix lands.
// Kept out of the lanes (scripts/test.mjs reads server/test/*.test.ts only): npx vitest run test/zz-audit/L1-01.test.ts
import { describe, expect, it } from "vitest";
import { CHECK_LAW } from "@core/check-law";
import { citeText } from "@core/law";
import { declaredOn, runChecks } from "@core/engine";
import { seed } from "@core/seed";
import type { Doc, State } from "@core/types";

// Audit L1 (temporary): what each check's legal sentence says against the norm it cites, and the day it reads.

describe("L1 checks: the day a certificate must be in force", () => {
  it("L1-VALID: a certificate of conformity that lapses after arrival but before the declaration is registered fails", () => {
    const st = seed() as State;
    const s = st.shipments.find((x) => x.id === "SF-26-0412")!;
    st.docs["D-AUD-COC"] = { id: "D-AUD-COC", type: "COC", number: "ЕАЭС RU С-CN.АБ12.В.00001/26", date: "2026-01-10", validUntil: "2026-12-28",
      submittedBy: s.importer, at: "2026-12-01T00:00:00Z", file: { name: "c.pdf", size: 1, sha256: "0".repeat(64) } } as unknown as Doc;
    s.checklist.push({ type: "COC", doc: "D-AUD-COC", owner: s.importer } as never);
    s.eta = "2026-12-26T03:00:00.000Z";
    s.declaration = { ...s.declaration, state: "filed", filedAt: "2027-01-12T09:00:00.000Z", finalNo: "10702070/120127/3001234" };
    const v = runChecks(st, s).find((c) => c.key === "validity")!;
    console.log("day read:", declaredOn(s), "| state:", v.state, "|", v.label.ru, "|", v.detail.ru);
    console.log("rule shown:", CHECK_LAW.validity.rule.ru, citeText(CHECK_LAW.validity.cite).ru);
    // Решение Совета ЕЭК № 130 (2021), Порядок, п. 9: в силе на дату регистрации ДТ
    expect(v.state).toBe("fail");
  });

  it("L1-VALID: the check's rule cites the point that sets the day (Decision 130, п. 9), not ТК ЕАЭС ст. 108", () => {
    expect(CHECK_LAW.validity.cite.map((c) => `${c.law} ${c.art ?? ""}`.trim())).toContain("eec-130-2021 A1-9");
  });
});



