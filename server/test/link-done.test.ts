import { describe, expect, it } from "vitest";
import { linkDoneWords } from "@core/link-words";

// D462 (run L9 on Test, 11 November): the Saudi supplier's link, closed once the broker approved the declaration, read
// "This shipment is declared" (Arabic "قُدّم البيان", filed) while the broker had yet to file it in the customs system,
// and every other screen said "approved". The link closes at the approval (view.ts linkLive), and says so.
describe("a link closed once the declaration is approved", () => {
  it("says approved, never declared or filed, in both languages", () => {
    const w = linkDoneWords();
    expect(w.sub.en).toBe("The declaration for this shipment is approved and your part in it is finished, so this link has closed.");
    expect(w.sub.ar).toContain("اعتُمد البيان");
    expect(`${w.title.en} ${w.sub.en}`).not.toMatch(/declared|filed/i);
    expect(w.sub.ar).not.toMatch(/قُدّم/);
  });
});
