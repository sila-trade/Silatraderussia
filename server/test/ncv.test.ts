import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { FORM } from "./form";
import { proformaPending } from "@core/bank";
import { suggestKind } from "@core/engine";
import { resetEnv, setEnv } from "@core/env";
import { sheetDuty, sheetRows } from "@core/filing";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { holds, ORDERS } from "@core/workflow/flows";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// Goods of no commercial value (samples, or goods replaced free of charge under a warranty), as the importer opens the
// file: nothing is paid, so no deal comes first and no bank is in it. The supplier sends its proforma invoice stating the
// goods' value for customs with its shipping documents, and customs charges duty on that value: Sila assumes no
// exemption (docs/build/WORKFLOW-GAPS.md §5.2, row 16).

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" };
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const words = { L: (b: { en: string }) => b.en, lang: "en" as const, tx: (en: string) => en };
const open = (more: Record<string, unknown> = {}) => COMMANDS.createShipment(st, imp, {
  mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CIF Saint Petersburg",
  codes: ["9405420039"], share: true, broker: "tpartner", payment: "ncv", ...more,
}) as string;

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, sandbox: true, now: () => Date.parse(AT) }); st = seed(AT); });

describe("goods of no commercial value", () => {
  it("open with no deal first and nothing to pay: the supplier is asked at once for its proforma invoice for customs and its shipping documents", () => {
    const id = open(), s = file(id);
    expect(s.checklist.some((i) => i.type === "PROFORMA" || i.type === "SETTLE" || i.type === "LC")).toBe(false);
    expect(proformaPending(s)).toBe(false);
    const inv = s.checklist.find((i) => i.type === "INV")!;
    expect(inv.label.en).toBe("Proforma invoice (no commercial value)");
    expect(inv.label.ar).toBe("فاتورة مبدئية (بدون قيمة تجارية)");
    const asked = st.requests.filter((r) => r.shipment === id && r.to === "ningbo").flatMap((r) => r.keys).map((k) => s.checklist.find((i) => i.key === k)?.type);
    expect(asked).toContain("INV");
    // nobody holds title: a sea waybill is what Sila suggests
    expect(suggestKind({ ...s, billKind: undefined })).toBe("swb");
  });

  it("the deal's orders don't hold: no proforma comes first", () => {
    const deal = ORDERS.filter((o) => o.does === "asked:seller-docs" || o.id === "loaded-after-deal");
    expect(deal.length).toBeGreaterThan(0);
    for (const o of deal) expect(holds(o, { payment: "ncv", mode: "sea", bill: "swb", books: "seller" })).toBe(false);
    expect(ORDERS.filter((o) => o.id === "proforma-first").every((o) => holds(o, { payment: "open" }))).toBe(true);
  });

  it("customs values the goods on the proforma invoice: the sheet says nothing is paid, and the duty is estimated on that value", () => {
    const id = open(), s = file(id);
    const inv = s.checklist.find((i) => i.type === "INV")!;
    FORM.submitDocument(st, { org: "ningbo", person: "p-chen" }, id, inv.key, { name: "pi.pdf", size: 1, sha256: "a".repeat(64) }, "link", undefined,
      { number: "NCV-1", date: "2026-09-30", currency: "USD", total: 1200, lines: [{ desc: { en: "LED panel samples", ar: "عيّنات ألواح إضاءة" }, hs: "9405420039", qty: 12, unit: "pcs", unitPrice: 100, value: 1200, origin: "CN" }] } as never);
    const rows = sheetRows(st, s, st.orgs.tpartner, words as never);
    expect(rows.find((r) => r.k === "Terms of payment")?.v).toBe("No commercial value");
    const duty = sheetDuty(st, s);
    expect(duty.each.some((x) => !x.free && !x.exempt)).toBe(true);
  });
});
