// Audit 2026-12-07, L2-01: Антидемпинговая пошлина входит в базу НДС при ввозе и в графу 47 одной суммой с ввозной пошлиной
// The proof: fails on the audited commit 971700ce for the reason the card gives; passes once the fix lands.
// Kept out of the lanes (scripts/test.mjs reads server/test/*.test.ts only): npx vitest run test/zz-audit/L2-01.test.ts
import { beforeAll, describe, expect, it } from "vitest";
import { COMMANDS, type Entered, type NewShipment } from "@core/actions";
import { resetEnv, setEnv } from "@core/env";
import { sheetDuty, sheetRows } from "@core/filing";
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

  it("L2-01 the anti-dumping duty is not in the import VAT's base: (1 000 000 + 75 000) × 22 % = 236 500 ₽", () => {
    at("2026-12-01T09:00:00.000Z", { USD: 80, EUR: 100 });
    const id = open("7306402009", "2026-12-20"); invoice(id, { hs: "7306402009", value: 12_500, desc: { en: "Welded stainless steel pipes" } });
    const s = file(id), x = sheetDuty(st, s).each[0];
    expect(x.valueRub).toBe(1_000_000);
    expect(x.antiDumping?.rate).toBe(17.28);
    // duty 7,5 % = 75 000 (код вида платежа 2010); AD 17,28 % = 172 800 (код 2050), outside the VAT base
    expect(sheet(id)["Import VAT, Sila's estimate"]).toMatch(/^RUB\s236,500\.00/);
  });



});
