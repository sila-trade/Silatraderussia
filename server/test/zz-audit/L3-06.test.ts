// Audit 2026-12-07, L3-06: В копии соглашения с Вьетнамом потеряны номера пунктов ст. 4.18
// The proof: fails on the audited commit 971700ce for the reason the card gives; passes once the fix lands.
// Kept out of the lanes (scripts/test.mjs reads server/test/*.test.ts only): npx vitest run test/zz-audit/L3-06.test.ts
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const text = () => {
  const d = JSON.parse(fs.readFileSync(path.join(__dirname, "../../../web/public/law/eaeu-vn-fta-2015.json"), "utf8")) as { provisions: { id: string; text: Record<string, string> }[] };
  return d.provisions.find((p) => p.id === "4-18")!.text.ru;
};

describe("L3-06: art. 4.18 of the agreement with Vietnam keeps its point numbers", () => {
  it("points 1–8 stand at the start of their lines", () => {
    const t = text();
    const missing = [1, 2, 3, 4, 5, 6, 7, 8].filter((n) => !new RegExp(`(^|\\n)${n}\\. `).test(t));
    expect(missing).toEqual([]);
  });

  it("п. 8 is the certificate issued after export («ВЫДАН ВПОСЛЕДСТВИИ»)", () => {
    expect(text()).toMatch(/(^|\n)8\. [^]*исключительных случаях/);
  });
});
