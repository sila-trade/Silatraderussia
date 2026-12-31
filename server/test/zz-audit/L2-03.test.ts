// Audit 2026-12-07, L2-03: Ставки пошлины и акциза берутся на ожидаемую дату прибытия, а не на день регистрации ДТ: зарегистрированная в январе ДТ считается по ставкам декабря
// The proof: fails on the audited commit 971700ce for the reason the card gives; passes once the fix lands.
// Kept out of the lanes (scripts/test.mjs reads server/test/*.test.ts only): npx vitest run test/zz-audit/L2-03.test.ts
import { beforeAll, describe, expect, it } from "vitest";
import { COMMANDS, type Entered, type NewShipment } from "@core/actions";
import { resetEnv, setEnv } from "@core/env";
import { sheetDuty, sheetExcise } from "@core/filing";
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

describe("L2 defects on the declaration sheet", () => {
  beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
  const at = (iso: string, rates: Record<string, number>) => {
    resetEnv(); setEnv({ fabricate: false, now: () => Date.parse(iso) }); st = seed(iso);
    setRates(rates, { date: iso.slice(0, 10), source: "Bank of Russia" });
  };


  it("L2-03 the rates are the declaration's registration day's, not the ETA's: 6302 21 000 0 registered 05.01.2027 at 11,3 %", () => {
    at("2027-01-06T09:00:00.000Z", { USD: 80, EUR: 100 });
    const id = open("6302210000", "2026-12-28"); invoice(id, { hs: "6302210000", value: 12_500, desc: { en: "Cotton bed linen" } });
    file(id).declaration.filedAt = "2027-01-05T09:00:00.000Z";
    // 1 000 000 ₽ × 11,3 % = 113 000 > 0,44 EUR × 1800 kg × 100 = 79 200
    expect(sheetDuty(st, file(id)).each[0].rub).toBe(113_000);
  });

  it("L2-03 (excise) wine registered 05.01.2027 pays 2027's 158 ₽/l (363-ФЗ), not 2026's 148 ₽/l", () => {
    at("2027-01-06T09:00:00.000Z", { USD: 80, EUR: 100 });
    const id = open("2204219800", "2026-12-28"); invoice(id, { hs: "2204219800", value: 12_500, qty: 1000, unit: "l", excise: "wine", desc: { en: "Red wine" } });
    file(id).declaration.filedAt = "2027-01-05T09:00:00.000Z";
    expect(sheetExcise(st, file(id)).rub).toBe(158_000);
  });

});
