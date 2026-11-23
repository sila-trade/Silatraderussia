import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { goodToAdd, reterms } from "@core/engine";
import { resetEnv } from "@core/env";
import { approveBlockers, refusals } from "@core/procedure";
import { seed } from "@core/seed";
import type { Shipment, State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// Where the terms of sale leave the insurance to the buyer (EXW, FCA, FAS, FOB, CFR, CPT), the buyer insures at its own
// choice (Incoterms 2020 B5) and customs adds the premium paid to the value, nothing where none was (EAEU Common Customs
// Law, Rules of Implementation on value, general provisions 5). So its certificate is a document good to add, not one
// asked: the importer adds it where it insured, and it holds nothing up (the owner, 2 November).

const AT = "2026-10-01T09:00:00.000Z";
let st: State;
const importerOf = (s: Shipment) => ({ org: s.importer, person: Object.values(st.people).find((p) => p.org === s.importer && !p.left)!.id });
const buyerInsures = (s: Shipment) => /^(EXW|FCA|FAS|FOB|CFR|CPT)\b/.test((s.incoterm ?? "").toUpperCase());
const item = (s: Shipment) => s.checklist.find((i) => i.rule === "T-INSBUYER");
const file = (id: string) => st.shipments.find((x) => x.id === id)!;

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); st = seed(AT); });

describe("the importer's own insurance under the buyer's terms", () => {
  it("is good to add where the terms leave the insurance to the buyer, and never asked", () => {
    const open = st.shipments.filter((s) => !s.cancelled && s.declaration.state === "not_ready");
    expect(open.some(buyerInsures)).toBe(true);
    for (const s of open) {
      expect(item(s)).toBeUndefined();
      expect(goodToAdd(st, s).some((r) => r.id === "T-INSBUYER")).toBe(buyerInsures(s));
    }
  });

  it("joins the importer's own list when it adds it, and stays there when the terms are applied again", () => {
    const s = st.shipments.find((x) => buyerInsures(x) && !x.cancelled && x.declaration.state === "not_ready")!;
    COMMANDS.askOptional(st, importerOf(s), s.id, "T-INSBUYER");
    const it = item(file(s.id))!;
    expect(it.owner).toBe(s.importer);
    expect(it.type).toBe("INSCERT");
    expect(file(s.id).events.at(-1)?.action.en).toMatch(/added the insurance certificate or policy to its documents/);
    expect(reterms(st, file(s.id)).added).toEqual([]);
    expect(file(s.id).checklist.filter((i) => i.type === "INSCERT")).toHaveLength(1);
  });

  it("is never added by the terms on their own, and holds no approval once added", () => {
    const s = st.shipments.find((x) => buyerInsures(x) && !x.cancelled && x.declaration.state === "not_ready")!;
    expect(reterms(st, file(s.id)).added.map((i) => i.rule)).not.toContain("T-INSBUYER");
    COMMANDS.askOptional(st, importerOf(s), s.id, "T-INSBUYER");
    const f = file(s.id);
    f.declaration = { ...f.declaration, state: "draft" };
    const broker = { org: f.broker!, person: Object.values(st.people).find((p) => p.org === f.broker && !p.left)!.id };
    const codes = (x: ReturnType<typeof approveBlockers>) => x.map((b) => b.code);
    expect(codes(approveBlockers(st, f, broker))).toContain("missing");
    expect(refusals(approveBlockers(st, f, broker)).some((b) => b.reason.en.includes("insurance"))).toBe(false);
  });
});
