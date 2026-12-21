import { beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { FORM } from "./form";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { seesDoc } from "@core/view";

// A document a company added to a file beyond its checklist (an insurance certificate the credit calls for, say) takes a
// new version from that company: it replaces the latest one and goes to whoever had the earlier.

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" }, supplier = { org: "ningbo", person: "p-chen" };
const FILE = "SF-26-0412";
let st: State;
const file = () => st.shipments.find((s) => s.id === FILE)!;
const ins = () => file().docs.map((d) => st.docs[d]).filter((d) => d.type === "INSCERT");

beforeEach(() => { resetEnv(); st = seed(AT); setEnv({ fabricate: false }); });

describe("a new version of an added document", () => {
  it("replaces the company's own latest one, numbered and linked to it", () => {
    FORM.addDocument(st, supplier, FILE, "INSCERT", { name: "ins.pdf", size: 1000 }, { number: "LMC-1", total: 15624, currency: "USD" });
    const v1 = ins()[0];
    expect(() => FORM.addDocument(st, imp, FILE, "INSCERT", undefined, { number: "LMC-1-A" }, v1.id)).toThrow(/Only a document your company added/);
    FORM.addDocument(st, supplier, FILE, "INSCERT", { name: "ins-a.pdf", size: 1000 }, { number: "LMC-1-A", total: 16368, currency: "USD" }, v1.id);
    const v2 = ins().find((d) => d.id !== v1.id)!;
    expect(v2.supersedes).toBe(v1.id);
    expect(v2.version).toBe(2);
    expect(file().events.at(-1)?.action.en).toMatch(/^Insurance certificate replaced by version 2/);
    // only the latest takes a new version; a checklist item's document is corrected through its item
    expect(() => FORM.addDocument(st, supplier, FILE, "INSCERT", undefined, { number: "LMC-1-B" }, v1.id)).toThrow(/latest version/);
    FORM.submitDocument(st, supplier, FILE, file().checklist.find((i) => i.type === "PL")!.key, { name: "pl.pdf", size: 1000 }, "link");
    const pl = file().checklist.find((i) => i.type === "PL")!.doc!;
    expect(() => FORM.addDocument(st, supplier, FILE, "PL", undefined, { number: "P-2" }, pl)).toThrow(/Only a document your company added/);
  });

  it("goes to whoever had the earlier version, as it comes in on a file set to send automatically", () => {
    COMMANDS.setDistribution(st, imp, FILE, true);
    FORM.addDocument(st, supplier, FILE, "INSCERT", undefined, { number: "LMC-2", total: 15624, currency: "USD" });
    const v1 = ins()[0];
    // (sent on, or, to the broker, had as it came in: the owner, 21 December 2026, R2-43)
    const had = [...new Set([...(file().releases ?? []).filter((r) => r.docs.includes(v1.id)).flatMap((r) => r.to), ...(seesDoc(st, file(), "tpartner", v1.id) ? ["tpartner"] : [])])];
    expect(had.length).toBeGreaterThan(0);
    FORM.addDocument(st, supplier, FILE, "INSCERT", undefined, { number: "LMC-2-A", total: 16368, currency: "USD" }, v1.id);
    const v2 = ins().find((d) => d.id !== v1.id)!;
    for (const o of had) expect(seesDoc(st, file(), o, v2.id), o).toBe(true);
  });
});
