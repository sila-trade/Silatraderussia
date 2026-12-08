// A4-03 (audit, 7 Dec 2026; rewritten after decision В-33): customs' review mark covers the file as it was reviewed. Any
// change of what it covered (a new version of a document, the codes, the origin, the terms, the value, the parties)
// leaves the mark, as «reviewed before the changes» with what changed, and tells the post alone: the mark is internal to
// customs, so no party hears of it. A change of something it didn't cover (a contact) leaves it standing.
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { customsReview, reviewStands } from "@core/engine";
import { standsCard } from "@core/customs-card";
import { installServerEnv } from "../../src/core/env";

const AT = "2026-11-01T09:00:00.000Z", FILE = "SF-26-0416";
const officer = { org: "fts", person: "p-vasiliev" };
let st: State;
let clock = Date.parse(AT);
beforeAll(() => { installServerEnv(); });
beforeEach(() => { resetEnv(); clock = Date.parse(AT); setEnv({ fabricate: false, now: () => clock }); st = seed(AT); });
const f = () => st.shipments.find((s) => s.id === FILE)!;

describe("A4-03 the review covers the file as it was reviewed", () => {
  it("keeps the review as made before the changes when the goods' origin is corrected after it, and tells the post alone", () => {
    COMMANDS.markReviewed(st, officer, FILE);
    expect(reviewStands(f())).toBe(true);
    clock += 600_000;
    const importer = { org: f().importer, person: Object.values(st.people).find((p) => p.org === f().importer && !p.left)!.id };
    const was = f().origin.country;
    COMMANDS.correctDetails(st, importer, FILE, { origin: "CN" });
    expect(f().origin.country).not.toBe(was);
    expect(customsReview(f())).toBeTruthy();
    expect(reviewStands(f())).toBe(false);
    expect(customsReview(f())!.changed!.keys).toEqual(["origin"]);
    expect(standsCard(st, f(), officer).rows.some((r) => r.label.ru === "Проверено до изменений")).toBe(true);
    expect(st.notices.some((n) => n.org === "fts" && n.title.ru === `Изменено после проверки · ${FILE}`)).toBe(true);
    expect(st.notices.filter((n) => n.org !== "fts" && JSON.stringify(n).includes("после проверки")).length).toBe(0);
    expect(f().events.some((e) => e.audience === "customs" && /относится к досье до изменений: страна происхождения/.test(e.action.ru ?? ""))).toBe(true);
    // the file is to review again: a new mark stands
    COMMANDS.markReviewed(st, officer, FILE);
    expect(reviewStands(f())).toBe(true);
  });
});
