// Audit 2026-12-07, L2-06: Таможенный сбор выбирается по стоимости с точностью до тысячных рубля: у границы диапазона сбор вдвое выше
// The proof: fails on the audited commit 971700ce for the reason the card gives; passes once the fix lands.
// Kept out of the lanes (scripts/test.mjs reads server/test/*.test.ts only): npx vitest run test/zz-audit/L2-06.test.ts
import { beforeAll, describe, expect, it } from "vitest";
import { COMMANDS, type Entered, type NewShipment } from "@core/actions";
import { resetEnv, setEnv } from "@core/env";
import { sheetRows } from "@core/filing";
import { seed } from "@core/seed";
import { setRates } from "@core/tariff";
import type { Line, State } from "@core/types";
import { FORM } from "../form";
import { installServerEnv, loadTariffFile, tariffPath } from "../../src/core/env";
import { withProducts } from "../products";

// Audit L2 (7 December 2026): amounts worked out by hand from the ЕТТ ЕАЭС, ПП РФ № 2240, the FTA decisions, the
// system of preferences, the anti-dumping decisions, НК РФ ст. 160/164 and ПП РФ № 1637 (ред. № 1638), then compared
// with what Sila gives. EUR = 100, USD = 80 (round rates in the Bank of Russia's form).




// The sheet, on files built as figures-by-hand.test.ts builds them.
const imp = { org: "gorizont", person: "p-sokolova" }, seller = { org: "ningbo", person: "p-chen" };
const words = { L: (x: { en: string }) => x.en, tx: (en: string) => en, lang: "en" as const };
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const item = (id: string, type: string) => file(id).checklist.find((i) => i.type === type && !i.part && !i.question);
let n = 0;
const pdf = () => ({ name: `d${++n}.pdf`, size: 1000, sha256: n.toString(16).padStart(64, "0") });
const open = (code: string, eta = "2026-10-30") => COMMANDS.createShipment(st, imp, withProducts({
  mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CIF Saint Petersburg",
  codes: [code], share: true, broker: "tpartner", payment: "open", billKind: "swb", etd: "2026-10-10", eta,
}) as NewShipment) as string;
const invoice = (id: string, l: Partial<Line> & { hs: string; value: number }) => FORM.submitDocument(st, seller, id, item(id, "INV")!.key, pdf(), "link", undefined,
  { number: `INV-${n}`, currency: "USD", incoterm: "CIF Saint Petersburg", total: l.value,
    lines: [{ desc: { en: "Goods" }, qty: 1000, unit: "PCE", unitPrice: l.value / 1000, origin: "CN", packages: 100, grossKg: 2000, netKg: 1800, ...l }] } as Entered);
const sheet = (id: string) => Object.fromEntries(sheetRows(st, file(id), st.orgs.tpartner, words).map((r) => [r.k, r.v]));

describe("L2 defects on the declaration sheet", () => {
  beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
  const at = (iso: string, rates: Record<string, number>) => {
    resetEnv(); setEnv({ fabricate: false, now: () => Date.parse(iso) }); st = seed(iso);
    setRates(rates, { date: iso.slice(0, 10), source: "Bank of Russia" });
  };




  it("L2-06 the customs fee on the value the declaration states in kopecks: 2 498,76 USD × 80,0397 = 200 000,00 ₽ → 1 231 ₽", () => {
    at("2026-12-01T09:00:00.000Z", { USD: 80.0397, EUR: 100 });
    const id = open("8516101100", "2026-12-20"); invoice(id, { hs: "8516101100", value: 2_498.76, desc: { en: "Water heaters" } });
    expect(sheet(id)["Customs value (box 45), approximate"]).toMatch(/^RUB\s200,000\.00/);
    expect(sheet(id)["Customs fee, Sila's estimate"]).toMatch(/^RUB\s1,231\.00/);
  });
});
