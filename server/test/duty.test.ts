import { beforeAll, describe, expect, it } from "vitest";
import { dutyEstimate, dutyLine, lineOf, setRates, specificOf, specificQty } from "@core/tariff";
import type { Line } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { readFileSync } from "node:fs";

// The duty Sila estimates on a goods line, as the ЕТТ ЕАЭС sets it: the ad valorem rate on the customs value, the specific
// duty on the goods' quantity at the Bank of Russia's rate, or both as the ЕТТ combines them ("но не менее", "плюс",
// "либо … какая … ниже"). A line it can't work out is left out of the estimate and says why, never given a stand-in rate.

const line = (hs: string, over: Partial<Line> = {}): Line => ({ desc: { en: "goods" }, hs, qty: 100, unit: "pcs", unitPrice: 10, value: 1000, netKg: 500, grossKg: 520, packages: 10, origin: "CN", ...over });
const RUB = { currency: "RUB" };

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); setRates({ EUR: 100, USD: 90 }, { date: "2026-11-24", source: "Bank of Russia" }); });

describe("the ЕТТ's specific and combined duties", () => {
  it("reads every note the tariff gives a specific duty in: its amount, currency, unit and how it combines with the rate", () => {
    const t = JSON.parse(readFileSync(tariffPath(), "utf8")) as { lines: [string, string, string, number | null, number, number[], number[], string, number][] };
    const notes = t.lines.filter((l) => l[3] === null || /евро|доллар/.test(l[7]));
    expect(notes.length).toBeGreaterThan(1500);
    const unread = notes.filter((l) => !specificOf(l[3], l[7])).map((l) => `${l[0]}: ${l[7]}`);
    expect(unread).toEqual([]);
    expect(specificOf(null, "0,06 евро за 1 кг")).toEqual({ how: "only", amount: 0.06, currency: "EUR", per: 1, unit: "kg" });
    expect(specificOf(50, "но не менее 1 евро за 1 кг")).toMatchObject({ how: "min", amount: 1, unit: "kg" });
    expect(specificOf(4.5, "плюс 0,02 евро за 1 кг")).toMatchObject({ how: "plus", amount: 0.02 });
    expect(specificOf(15, "либо 12,5, но не менее 0,6 евро за 1 см объема двигателя, в зависимости от того, какая из исчисленных сумм пошлины ниже"))
      .toMatchObject({ how: "lower", amount: 0.6, unit: "cm3", second: 12.5 });
    expect(specificOf(null, "2,4 доллара США за 1 кг")).toMatchObject({ currency: "USD", amount: 2.4 });
  });

  it("estimates a specific duty on the net weight, at the Bank of Russia's rate", () => {
    const code = "0808101000"; // apples for cider: 0,06 евро за 1 кг
    expect(lineOf(code)?.rate).toBeNull();
    const x = dutyLine(line(code, { netKg: 20000 }), RUB);
    expect(x).toMatchObject({ estimated: true, qty: 20000, open: undefined });
    expect(x.rub).toBe(0.06 * 100 * 20000);
  });

  it("reads a carpet's duty per square metre, as the ЕТТ writes it (its square set above the line, kept by the build)", () => {
    const code = "5703900000"; // 0,38 евро за 1 м²
    expect(specificOf(null, lineOf(code)!.note)).toMatchObject({ how: "only", amount: 0.38, unit: "m²" });
    expect(dutyLine(line(code, { qty: 1000, unit: "m2" }), RUB)).toMatchObject({ estimated: true, qty: 1000, rub: 0.38 * 100 * 1000 });
    // counted in running metres, it isn't the duty's unit: left out of the estimate and said why
    expect(dutyLine(line(code, { qty: 1000, unit: "m" }), RUB)).toMatchObject({ estimated: false, open: "qty" });
  });

  it("holds the rate to its minimum, and adds what the ЕТТ adds", () => {
    const min = "0201100008"; // 50 %, но не менее 1 евро за 1 кг
    expect(dutyLine(line(min, { value: 10_000, netKg: 500 }), RUB).rub).toBe(50_000); // 1 € × 100 ₽ × 500 kg over 5,000 ₽
    expect(dutyLine(line(min, { value: 1_000_000, netKg: 500 }), RUB).rub).toBe(500_000); // the rate over the minimum
    const plus = "3401110001"; // 4,5 %, плюс 0,02 евро за 1 кг
    expect(dutyLine(line(plus, { value: 100_000, netKg: 1000 }), RUB).rub).toBe(4_500 + 2_000);
  });

  it("leaves out what it can't work out, and says why: a duty per cm³ of an engine, a quantity not in the duty's unit", () => {
    const car = "8703221091";
    const x = dutyLine(line(car, { value: 1_000_000 }), RUB);
    expect(x).toMatchObject({ estimated: false, open: "engine", rub: 0 });
    const shoes = Object.keys(Object.fromEntries((JSON.parse(readFileSync(tariffPath(), "utf8")).lines as [string, string, string, number | null, number, number[], number[], string][])
      .filter((l) => l[3] === null && /за 1 пару/.test(l[7])).map((l) => [l[0], 1]))).find((c) => specificOf(null, lineOf(c)!.note)?.how === "only")!;
    expect(dutyLine(line(shoes, { unit: "pcs" }), RUB)).toMatchObject({ estimated: false, open: "qty" });
    expect(dutyLine(line(shoes, { unit: "pairs", qty: 300 }), RUB)).toMatchObject({ estimated: true, qty: 300 });
    expect(specificQty({ qty: 2, unit: "t", netKg: 0 }, "kg")).toBe(2000);
  });

  it("gives a code the tariff doesn't hold no rate of its own: it stays out of the estimate", () => {
    const est = dutyEstimate([line("9999999999")], RUB);
    expect(est).toMatchObject({ unknown: 1, rub: 0 });
  });

  it("applies the EAEU's tariff preference to a specific duty as to a rate: 75 % for a developing country's goods", () => {
    const t = JSON.parse(readFileSync(tariffPath(), "utf8")) as { lines: [string, string, string, number | null, number, number[], number[], string, number][] };
    const code = t.lines.find((l) => l[3] === null && /за 1 кг/.test(l[7]) && lineOf(l[0])?.pref?.developing === "whole")?.[0];
    if (!code) return;
    const full = dutyLine(line(code, { origin: "CN", netKg: 1000 }), RUB).rub, pref = dutyLine(line(code, { origin: "EG", netKg: 1000 }), RUB).rub;
    expect(pref).toBeCloseTo(full * 0.75, 2);
  });
});
