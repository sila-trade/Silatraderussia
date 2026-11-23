import { describe, expect, it } from "vitest";
import { gateOf, isOpen } from "@core/engine";
import { clock } from "@core/env";
import { isApproval } from "@core/process";
import { signalsOf } from "@core/signals";
import type { ChecklistItem } from "@core/types";
import { scenarioState } from "../src/core/fixtures";

// customs' signal for an approval still missing close to arrival: what is missing and when the goods arrive
describe("an approval not in yet close to arrival", () => {
  it("names the approval and the days left", () => {
    const st = scenarioState("demo");
    const s = st.shipments[0];
    // the agriculture permit, still to come
    const item: ChecklistItem = { ...s.checklist[0], key: "rsn-t", type: "IMPPERMIT", label: { en: "Agriculture permit (Rosselkhoznadzor)", ar: "تصريح الهيئة العامة للزراعة" }, state: "to_submit", doc: undefined };
    s.checklist.push(item);
    expect(isApproval(item.type) && gateOf(item) === "declaration" && isOpen(item)).toBe(true);
    s.eta = new Date(clock() + 3 * 86_400_000).toISOString().slice(0, 10);
    s.agencies = {};
    const before = signalsOf(st, s).find((x) => x.key === `approval-${item.type}`)!;
    expect(before.text.en).toMatch(/ not in yet; the goods arrive in /);
  });
});
