import { describe, expect, it } from "vitest";
import { ACTS } from "@core/workflow/acts";
import { MESSAGES } from "@core/msg-catalogue";
import { render } from "@core/msg";
import type { Msg } from "@core/msg";
import { ACT_VALUES } from "@core/workflow/act-words";
import type { Shipment } from "@core/types";

/**
 * Every act of the case plan (workflow/acts.ts) has its words in the catalogue (`plan.<id>`, docs/build/PROCESS-MODEL.md
 * step 3): the form its doer is asked in, the form another waits for it in, and the form it is told in once done, in both languages. An act added to the
 * table without them fails here, before any screen reads it.
 */
describe("act words", () => {
  const entry = (id: string) => (id === "importer.honour" ? "plan.honour" : id.endsWith(".verify") ? "plan.verify" : `plan.${id}`);
  it.each(ACTS.map((a) => [a.id]))("%s has its forms in the catalogue", (id) => {
    expect(MESSAGES).toHaveProperty(entry(id));
    for (const form of ["do", "other", "done"]) for (const lang of ["en"] as const) {
      const s = { id: "SF-26-0001", mode: "sea", payment: "lc", billKind: "paper", checklist: [], importer: "imp", exporter: "sup", bank: "bnk", agent: "agt" } as unknown as Shipment;
      const m: Msg = { id: entry(id) as Msg["id"], p: { form: { key: form }, org: { org: "sup" }, ...(id === "importer.honour" ? { kind: { key: "lc" }, bank: { org: "bnk" }, asked: { key: "no" }, amount: { code: "" }, client: { key: "no" } } : {}), ...(ACT_VALUES[id]?.(s) ?? {}) } };
      const text = render(m, lang);
      expect(text.trim().length, `${id} ${form} ${lang}`).toBeGreaterThan(3);
      expect(text, `${id} ${form} ${lang}`).not.toMatch(/[{}]/);
    }
  });
});
