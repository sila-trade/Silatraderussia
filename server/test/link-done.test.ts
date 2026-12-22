import { describe, expect, it } from "vitest";
import { linkDoneWords } from "@core/link-words";

// D462 (run L9 on Test, 11 November): the Saudi supplier's link, closed once the broker approved the declaration, read
// "This shipment is declared" (Arabic "قُدّم البيان", filed) while the broker had yet to file it in the customs system,
// and every other screen said "approved". The link closes at the approval (view.ts linkLive), and says so.
// It closes on the approval, the bank's settlement or the release: it names none of them (it said "approved" to a supplier
// after the goods were released, audit R2-47).
describe("a link closed once its party's part is done", () => {
  it("says the part is finished, never declared, filed or approved", () => {
    const w = linkDoneWords();
    expect(w.sub.en).toBe("Your part in this shipment is finished, so this link has closed.");
    expect(`${w.title.en} ${w.sub.en}`).not.toMatch(/declared|filed|approved/i);
  });
});
