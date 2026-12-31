import { describe, expect, it } from "vitest";
import { flagsOnFile } from "@core/open";

// What a file's checks leave open (open.ts flagsOnFile): a plain error holds, and so does a failed check on a document a
// body's decision rests on (the veterinary, phytosanitary or health certificate, the import permit, the certificate of
// conformity), which the body checks the goods against: the declaration's signing waits for it (the owner, c66). A bar on
// the goods is never one, and a warning on such a document holds nothing.

const docs = { v: { type: "VET" }, c: { type: "COC" }, i: { type: "INV" } } as never;
const file = (checks: Record<string, unknown>[]) =>
  ({ importer: "gorizont", checklist: [{ type: "VET", owner: "ningbo", doc: "v" }, { type: "INV", owner: "ningbo", doc: "i" }], declaration: {}, checks }) as never;
const check = (key: string, state: string, on: string, more: Record<string, unknown> = {}) => ({ key, state, docs: [on], ...more });
const holds = (checks: Record<string, unknown>[]) => flagsOnFile({ docs }, file(checks)).filter((f) => f.holds).map((f) => `${f.check.key}:${f.settles}`);

describe("what a file's checks leave open", () => {
  it("holds on a failed check of a body's document, settled by its sender, and not on a bar or a warning", () => {
    expect(holds([check("dates", "fail", "v")])).toEqual(["dates:ningbo"]);
    expect(holds([check("dates", "fail", "c")])).toEqual(["dates:gorizont"]);
    expect(holds([check("dates", "fail", "i")])).toEqual([]);
    // (a document this view doesn't hold is no body's document)
    expect(holds([check("dates", "fail", "gone")])).toEqual([]);
    expect(holds([check("dates", "warn", "v")])).toEqual([]);
    expect(holds([check("dates", "fail", "v", { bars: true })])).toEqual([]);
    // a plain error holds on any document
    expect(holds([check("math", "fail", "i")])).toEqual(["math:ningbo"]);
  });
});
