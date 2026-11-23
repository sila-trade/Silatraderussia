import { beforeAll, describe, expect, it } from "vitest";
import { resetEnv } from "@core/env";
import { sheetRows } from "@core/filing";
import { docOf } from "@core/engine";
import { seed } from "@core/seed";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// The declaration sheet's terms of payment: from the file's deal, a credit by its number and the bank behind it.
const words = { L: (b: { en: string }) => b.en, tx: (en: string) => en, lang: "en" as const };
beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });

describe("terms of payment on the sheet", () => {
  it("names how the importer pays, by the term alone: the credit and the banks are the sale's, not customs'", () => {
    resetEnv();
    const st = seed("2026-10-01T09:00:00.000Z");
    const rows = (id: string) => { const s = st.shipments.find((x) => x.id === id)!; return sheetRows(st, s, st.orgs[s.broker ?? "tpartner"], words); };
    for (const s of st.shipments.filter((x) => x.payment)) {
      const row = rows(s.id).find((r) => r.k === "Terms of payment");
      expect(row?.group).toBe("value");
      if (s.payment === "lc") { const lc = docOf(st, s, "LC"); expect(row?.v).toContain("Letter of credit"); if (lc) expect(row?.v).not.toContain(lc.number); }
      if (s.payment === "open") expect(row?.v).toBe("Open account");
    }
    const none = st.shipments.find((x) => !x.payment);
    if (none) expect(rows(none.id).some((r) => r.k === "Terms of payment")).toBe(false);
  });
});
