// Audit 2026-12-07, L4-04: СИТЕС: требование говорит о «разрешении Росприроднадзора на ввоз» для любого вида и называет Росприроднадзор органом для осетровых и икры
// The proof: fails on the audited commit 971700ce for the reason the card gives; passes once the fix lands.
// Kept out of the lanes (scripts/test.mjs reads server/test/*.test.ts only): npx vitest run test/zz-audit/L4-04.test.ts
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { resetEnv } from "@core/env";
import { seed } from "@core/seed";
import { REQUIREMENTS } from "@core/regulation/requirements";
import { installServerEnv, loadTariffFile, tariffPath } from "../../src/core/env";

// Audit L4 (temporary): each test states what the law asks; a failing test proves the defect.
const AT = "2026-12-07T09:00:00.000Z";

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); seed(AT); });






describe("L4-04 CITES wording", () => {
  it("Appendix II goods are not said to need a Russian import permit", () => {
    const r = REQUIREMENTS.find((x) => x.id === "cites")!;
    expect(r.what.ru).not.toMatch(/разрешением Росприроднадзора на ввоз/);
  });
});
