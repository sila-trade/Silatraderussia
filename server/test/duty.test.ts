import { beforeAll, describe, expect, it } from "vitest";
import { dutyEstimate, dutyLine, ettRateOn, lineOf, setRates, setTariff, specificOf, specificQty } from "@core/tariff";
import type { Line } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { readFileSync } from "node:fs";
import { nationalRate, nationalSaid } from "@core/regulation/national";
import { meets } from "@core/regulation/trigger";
import { sugarCodeOn, sugarPriceMonth } from "@core/regulation/sugar";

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
    // (a duty per litre on bottles: their litres as the excise counts them, the bottles times the volume each holds; LM-04)
    expect(specificQty({ qty: 12_000, unit: "bottles", netKg: 0, desc: { en: "Bordeaux red wine, 0,75 l" } }, "litre")).toBe(9000);
    expect(specificQty({ qty: 12_000, unit: "bottles", netKg: 0 }, "litre")).toBeUndefined();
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

  it("claims no preference on a line the ЕТТ charges nothing on, though the Commission's list names it: black tea of Sri Lanka at 0 % (audit RA2 file 15)", () => {
    expect(lineOf("0902400000")?.pref?.developing).toBe("whole");
    expect(dutyLine(line("0902400000", { origin: "LK", value: 1_000_000 }), RUB)).toMatchObject({ pref: undefined, rub: 0, rate: 0 });
    // (a dutiable line of the same list keeps it: green tea in packs of up to 3 kg, 12 %)
    expect(dutyLine(line("0902100009", { origin: "LK", value: 1_000_000, netKg: 1 }), RUB).pref).toBe("developing");
  });
});

describe("the ЕТТ's rate on the declaration's day (QA RF-02)", () => {
  it("takes a rate a note to the ЕТТ sets only on the days it sets it, and the line's own on every other", () => {
    // sodium sulphides: 5% in the ЕТТ, 0% by its note 107С from 1 August 2025 to 31 December 2026
    expect(ettRateOn("2830100000", "2026-12-15")).toEqual({ rate: 0, note: "", until: "2026-12-31" });
    expect(ettRateOn("2830100000", "2027-01-15")).toEqual({ rate: 5, note: "" });
    const on = (day: string) => dutyLine(line("2830100000", { value: 1_000_000 }), RUB, false, { names: [], day });
    expect(on("2026-12-15")).toMatchObject({ rub: 0, until: "2026-12-31" });
    expect(on("2027-01-15").rub).toBe(50_000);
    // a line no note touches keeps the rate the tariff prints
    expect(ettRateOn("8516500000", "2027-01-15")?.rate).toBe(lineOf("8516500000")?.rate);
  });

  it("reads a rate a note writes without a space before the «%» (32С), and starts a rate «с даты вступления в силу Решения» on the day the decision enters into force, not the day it was signed (L2-02, L2-04)", () => {
    // seats for industrial assembly, 9401 20 000 1: 10 % plus 0,17 EUR/kg by note 32С
    expect(ettRateOn("9401200001", "2026-12-07")).toMatchObject({ rate: 10, note: "плюс 0,17 евро за 1 кг" });
    // a coat, 6102 30 100 0: 10 %; 15 % by note 800С from the entry into force of Решение Совета ЕЭК № 110 of 09.09.2026, which is 01.11.2026
    expect(ettRateOn("6102301000", "2026-10-15")?.rate).toBe(10);
    expect(ettRateOn("6102301000", "2026-11-01")?.rate).toBe(15);
    // while the portal gives no day for the decision, the note's rate isn't applied, and the decision it waits for is named
    const d = loadTariffFile(tariffPath());
    setTariff({ ...d, ettRates: { ...d.ettRates, "800С": d.ettRates!["800С"].map(([r, n, , to, dec]) => [r, n, "", to, dec]) } });
    expect(ettRateOn("6102301000", "2026-11-15")).toMatchObject({ rate: 10, pending: "Решение Совета ЕЭК № 110 от 09.09.2026" });
    setTariff(d);
  });
});

describe("sugar's code on the day of import, by its period and the Commission's price (QA RF-10)", () => {
  it("names the period's subheading, and the band of the average price for the month before last where the Commission has published it", () => {
    // customs apply a month's price the month after next (Решение КТС № 131; ФТС, письмо от 25.12.2012 № 05-99/64181)
    expect(sugarPriceMonth("2027-01-15")).toBe("2026-11");
    expect(sugarPriceMonth("2026-02-01")).toBe("2025-12");
    // cane sugar in December 2026: August–December, at October's 445,74 $/t, the top band (140 $ a tonne)
    expect(sugarCodeOn("1701131011", "2026-12-10")).toMatchObject({ stem: "170113103", code: "1701131035", month: "2026-10", price: 445.74 });
    expect(lineOf("1701131035")?.note).toMatch(/^140 долларов/);
    // May 2026, at March's 326,20 $/t: the May–July bands, the second (up to 326,28), 248 $ a tonne
    expect(sugarCodeOn("1701149021", "2026-05-20")).toMatchObject({ code: "1701149022", price: 326.2 });
    // flavoured sugar, January–April, at the price of November 2025 (321,78 $/t): the second band
    expect(sugarCodeOn("1701910015", "2026-01-12")?.code).toBe("1701910012");
    // beet sugar: the half-year alone
    expect(sugarCodeOn("1701121009", "2026-03-01")).toMatchObject({ code: "1701121001" });
    // a month the Commission hasn't published yet: the period's subheading, no band
    expect(sugarCodeOn("1701131035", "2027-02-10")).toEqual({ stem: "170113101", period: { en: "from 1 January to 30 April", ru: "с 1 января по 30 апреля" }, month: "2026-12" });
    // white sugar and every other line: none
    expect(sugarCodeOn("1701999001", "2026-12-10")).toBeUndefined();
  });
});

describe("Russia's own rates on goods of the unfriendly states (ПП РФ № 2240)", () => {
  it("puts the decree's rate in place of the ЕТТ's on goods of an origin its row names; others pay the ЕТТ's on a certificate of origin", () => {
    const on = { names: [], day: "2026-12-06" };
    // wine of Italy: 25 %, but not less than 2 US dollars a litre, in place of the ЕТТ's 12.5 %
    const wine = dutyLine(line("2204210600", { origin: "IT", value: 100_000, qty: 1000, unit: "l" }), RUB, false, on);
    expect(wine).toMatchObject({ rate: 25, note: "но не менее 2 долларов США за 1 л", national: { covered: true } });
    expect(wine.rub).toBe(2 * 90 * 1000);
    // plywood of Germany: 50 %; of China, the ЕТТ's 9 %, its origin confirmed (п. 1.2), the decree's rate without it
    expect(dutyLine(line("4412100001", { origin: "DE", value: 100_000 }), RUB, false, on)).toMatchObject({ rate: 50, rub: 50_000, national: { covered: true } });
    const cn = dutyLine(line("4412100001", { origin: "CN", value: 100_000 }), RUB, false, on);
    expect(cn).toMatchObject({ rate: 9, rub: 9_000, national: { covered: false, row: { rate: 50 } } });
    expect(nationalSaid(cn.national!).ru).toBe("В перечне ПП РФ № 2240: ставка ЕТТ ЕАЭС — если происхождение подтверждает сертификат о происхождении товара; без него 50\u00a0%.");
    // perfume: 35 % for the list's states, 20 % for France, the ЕТТ's for Hungary, Slovakia and Korea, which it excepts
    expect(dutyLine(line("3303001000", { origin: "DE" }), RUB, false, on).rate).toBe(35);
    expect(dutyLine(line("3303001000", { origin: "FR" }), RUB, false, on).rate).toBe(20);
    expect(dutyLine(line("3303001000", { origin: "KR" }), RUB, false, on)).toMatchObject({ rate: 6.5, national: { covered: false } });
    // bulldozers: 30 % on the United States' alone
    expect(dutyLine(line("8429110010", { origin: "US" }), RUB, false, on).rate).toBe(30);
    expect(dutyLine(line("8429110010", { origin: "DE" }), RUB, false, on)).toMatchObject({ rate: 5, national: { covered: false } });
    // chocolate: 50 %, but not less than 3.7 euros a kilo, from the Baltic states; 0.6 euros a kilo from the others
    expect(dutyLine(line("1806321000", { origin: "EE", value: 10_000, netKg: 1000 }), RUB, false, on)).toMatchObject({ rate: 50, rub: 3.7 * 100 * 1000 });
    expect(dutyLine(line("1806321000", { origin: "DE", value: 10_000, netKg: 1000 }), RUB, false, on)).toMatchObject({ note: "0,6 евро за 1 кг", rub: 0.6 * 100 * 1000 });
    // no origin known yet: the ЕТТ's estimate, the decree's rate owed until a certificate confirms one; after its term, none
    expect(nationalRate("4412100001", undefined, "2026-12-06")).toMatchObject({ covered: false });
    expect(nationalRate("4412100001", "DE", "2028-01-01")).toBeUndefined();
    // the footnotes: sports weapons for the national teams left out on the Ministry of Sport's confirmation
    expect(nationalSaid(nationalRate("9303300000", "US", "2026-12-06")!).ru).toContain("Минспортом России");
    // the certificate of origin is asked on goods of another origin only (catalog O-COO-2240)
    const ply = { code: "4412100001", agencies: [] };
    expect(meets({ national: "other" }, ply, { origin: "CN", on: "2026-12-06" })).toBe(true);
    expect(meets({ national: "other" }, ply, { origin: "DE", on: "2026-12-06" })).toBe(false);
    expect(meets({ national: "covered" }, ply, { origin: "DE", on: "2026-12-06" })).toBe(true);
  });
});
