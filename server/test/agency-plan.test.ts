import { describe, expect, it } from "vitest";
import { agencyChecks, suggestPath } from "@core/agency";
import { seed } from "@core/seed";
import type { Doc, State } from "@core/types";

// PAI's suggested plan reads its checks on the file: a report that fails one decides it, whatever else is still to
// check, and the reason says what is wrong rather than that no report came.

describe("PAI's suggested plan", () => {
  it("an inspection report from a body not on PAI's list: inspection and testing, said so, even with checks to come", () => {
    const st: State = seed();
    const s = st.shipments.find((x) => x.id === "SF-26-0412")!;
    const it = s.checklist.find((i) => i.type === "KTIR");
    expect(it).toBeDefined();
    const doc = { id: "D-KTIR-TEST", type: "KTIR", number: "XX-KUCAS-1", body: "Unlisted Testing House", shipment: s.id, version: 1, at: "2026-10-01T09:00:00.000Z", submittedBy: s.exporter } as unknown as Doc;
    st.docs[doc.id] = doc; it!.doc = doc.id; it!.state = "checked"; s.docs.push(doc.id);
    const checks = agencyChecks(st, s, st.orgs.pai);
    expect(checks.find((c) => c.key === "tir")?.state).toBe("fail");
    const p = suggestPath(st, s, st.orgs.pai)!;
    expect(p.path).toBe("sample");
    expect(p.why.en).toMatch(/doesn't stand/);
    expect(p.why.en).not.toMatch(/No inspection report yet/);
  });
});
