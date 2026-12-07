// A4-03 (audit, 7 Dec 2026): customs' pre-arrival review stands after the file's details change under it. WL-12 lifts
// the review when a new version of a document reaches customs (actions.ts reviewChanged, called from sendDocs only);
// correctDetails changes the origin, the terms, the codes or the supplier without a new document and leaves the record
// "Reviewed before arrival · REV-…" on the file the parties and the post read, with no word to the post.
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { customsReview } from "@core/engine";
import { installServerEnv } from "../../src/core/env";

const AT = "2026-11-01T09:00:00.000Z", FILE = "SF-26-0416";
const officer = { org: "fts", person: "p-vasiliev" };
let st: State;
let clock = Date.parse(AT);
beforeAll(() => { installServerEnv(); });
beforeEach(() => { resetEnv(); clock = Date.parse(AT); setEnv({ fabricate: false, now: () => clock }); st = seed(AT); });
const f = () => st.shipments.find((s) => s.id === FILE)!;

describe("A4-03 the review covers the file as it was reviewed", () => {
  it("lifts the review when the goods' origin is corrected after it", () => {
    COMMANDS.markReviewed(st, officer, FILE);
    expect(customsReview(f())).toBeTruthy();
    clock += 600_000;
    const importer = { org: f().importer, person: Object.values(st.people).find((p) => p.org === f().importer && !p.left)!.id };
    const was = f().origin.country;
    COMMANDS.correctDetails(st, importer, FILE, { origin: "CN" });
    expect(f().origin.country).not.toBe(was);
    expect(customsReview(f())).toBeFalsy();
  });
});
