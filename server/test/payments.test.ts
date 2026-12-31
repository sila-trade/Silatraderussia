import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { FEE_BANDS, setupFee, customsFee, exciseLine, exciseOn, importVat, IMPORT_VAT_RATE, recyclingFeeBy, REDUCED_VAT_RATE, vatRateOn } from "@core/payments";
import { EXCISE_KINDS } from "@core/regulation/excise";

// The customs payments besides the duty: import VAT at 22 % (НК РФ ст. 164 п. 3, 425-ФЗ) on the value with the duty, and
// the customs fee by the declaration's customs value (ПП РФ от 28.11.2024 № 1637, п. 1, from 1 January 2026), each at its
// scale's edges.

describe("the customs fee, by the declaration's customs value in roubles", () => {
  it("at each step of the scale, the edge in the lower step", () => {
    expect([1, 200_000, 200_000.01, 450_000, 450_000.01, 1_200_000, 1_200_000.01, 2_700_000, 4_200_000, 5_500_000, 5_500_000.01, 10_000_000, 10_000_000.01].map((v) => customsFee(v)))
      .toEqual([1_231, 1_231, 2_462, 2_462, 4_924, 4_924, 13_541, 13_541, 18_465, 21_344, 49_240, 49_240, 73_860]);
  });

  it("the top fee where any of the goods is radio-electronics on the list, whatever the value (п. 4, приложение № 1)", () => {
    // a Wi-Fi router (8517 62 000) and a laptop (8471): the list's; furniture isn't
    expect(customsFee(150_000, ["8517620009"])).toBe(73_860);
    expect(customsFee(150_000, ["9403301100", "8471300000"])).toBe(73_860);
    expect(customsFee(150_000, ["9403301100"])).toBe(1_231);
    // (a code the list names only at its own level: a smartwatch's 8517 62 000 is in, a telephone set's 8517 11 isn't)
    expect(customsFee(150_000, ["8517110000"])).toBe(1_231);
  });
});

describe("import VAT", () => {
  it("is 22 % of the customs value with the duty, to the kopeck", () => {
    expect(IMPORT_VAT_RATE).toBe(0.22);
    expect(importVat(800_000, 80_000)).toBe(193_600);
    expect(importVat(1000.5, 0)).toBe(220.11);
    // (half a kopeck rounds up, as the declaration's sums do; the duty counts to the kopeck: DR-12)
    expect([5.75, 18.25, 39.75, 41.25].map((x) => importVat(x, 0))).toEqual([1.27, 4.02, 8.75, 9.08]);
    expect(importVat(100, 0.004)).toBe(22);
    // (the excise is in the base, НК РФ ст. 160 п. 1: DT-11)
    expect(importVat(1_000_000, 100_000, 0.22, 888_000)).toBe(437_360);
  });
});

describe("the reduced rate, on the Government's lists (НК РФ ст. 164 п. 2; Постановление № 908)", () => {
  it("10 % on a line the food or children's goods list names whole; 22 % on one it names only in part, or not at all", () => {
    expect(REDUCED_VAT_RATE).toBe(0.1);
    // milled rice (1006), pollock fillets (0304 75), milk powder (0402): the list's
    for (const hs of ["1006309809", "0304750000", "0402101100"]) expect(vatRateOn(hs)).toBe(0.1);
    // salmon fillets (0304 41, "кроме филе семги"), sweet biscuits (1905 31, under "из"): in part; coffee, furniture: not at all
    for (const hs of ["0304410000", "1905319900", "0901210000", "9403301100", undefined]) expect(vatRateOn(hs)).toBe(0.22);
    expect(importVat(100_000, 10_000, vatRateOn("1006309809"))).toBe(11_000);
  });

  it("10 % on medicines and medical devices Постановление № 688 names, once registered; the general rate before", () => {
    // a medicine in doses (3004 10), dental implants (9021 21 100 0), bandages (3005): registered, the list's
    for (const hs of ["3004100001", "9021211000", "3005100000"]) {
      expect(vatRateOn(hs, true)).toBe(0.1);
      // (the list's notes 1 and 1.1: only for goods registered, as their registration certificate shows)
      expect(vatRateOn(hs)).toBe(0.22);
    }
    // syringes (9018 31*: by the code and the name together) and furniture: the general rate, registered or not
    for (const hs of ["9018311001", "9403301100"]) expect(vatRateOn(hs, true)).toBe(0.22);
  });
});

describe("excise and the recycling fee, said where the goods carry them (НК РФ ст. 181; 89-ФЗ ст. 24.1, ПП № 1291)", () => {
  it("excise is due on wine, spirits, beer, cigarettes and passenger cars; may be due on motorcycles, drinks and mineral oils; none on furniture", () => {
    for (const hs of ["2204210600", "2208301100", "2203000100", "2402209000", "8703231983"]) expect(exciseOn([hs])).toBe("due");
    for (const hs of ["8711400000", "2202100000", "2710124190"]) expect(exciseOn([hs])).toBe("maybe");
    expect(exciseOn(["9403301100", undefined])).toBeUndefined();
    // (a file with goods of both kinds: due)
    expect(exciseOn(["2202100000", "2204210600"])).toBe("due");
  });

  it("excise is estimated at ст. 193's rates by the year: the kind the code gives, or the line's, its strength or power; what a line still needs otherwise (DT-11)", () => {
    const L = (hs: string, qty: number, unit: string, x: Record<string, unknown> = {}) => ({ hs, qty, unit, netKg: 0, ...x });
    const rub = (r: ReturnType<typeof exciseLine>) => (r && "rub" in r ? r.rub : r);
    // wine (2204 21): the code leaves wine or fortified wine open, the importer says which; 148 or 165 RUB a litre in 2026, 154 in 2027
    expect(exciseLine(L("2204210600", 6000, "L"), "2026-12-05")).toEqual({ need: "kind" });
    expect(rub(exciseLine(L("2204210600", 6000, "L", { excise: "wine" }), "2026-12-05"))).toBe(888_000);
    expect(rub(exciseLine(L("2204210600", 6000, "L", { excise: "fortified" }), "2026-12-05"))).toBe(990_000);
    // (2027 to 2029 at 363-ФЗ's rates: wine 158, 164, 171 ₽ a litre; none rated from 2030)
    expect(rub(exciseLine(L("2204210600", 6000, "L", { excise: "wine" }), "2027-03-01"))).toBe(948_000);
    expect(rub(exciseLine(L("2204210600", 6000, "L", { excise: "wine" }), "2029-01-01"))).toBe(1_026_000);
    expect(exciseLine(L("2204210600", 6000, "L", { excise: "wine" }), "2030-01-01")).toBeUndefined();
    // (in bottles, not litres: the quantity in litres is what it still needs)
    expect(exciseLine(L("2204210600", 8000, "PCE", { excise: "wine" }), "2026-12-05")).toEqual({ need: "litres" });
    // (bottles whose confirmed description states each one's volume: bottles times volume; the litres the broker states
    // on the declaration otherwise; Obs-18j)
    expect(rub(exciseLine(L("2204210600", 8000, "bottles", { excise: "wine", desc: { en: "Saperavi dry red wine, 0,75 l" } }), "2026-12-05"))).toBe(888_000);
    expect(rub(exciseLine(L("2204210600", 8000, "PCE", { excise: "wine", desc: { en: "Saperavi", ru: "Вино Саперави 750 мл" } }), "2026-12-05"))).toBe(888_000);
    expect(rub(exciseLine(L("2204210600", 8000, "PCE", { excise: "wine" }), "2026-12-05", 6000))).toBe(888_000);
    // beer by its strength: 33 RUB a litre to 8.6 %, 62 over; whisky at 40 %: 824 RUB a litre of the alcohol in it; at 15 %: 165 a litre
    expect(exciseLine(L("2203000100", 1000, "L"), "2026-12-05")).toEqual({ need: "abv" });
    expect(rub(exciseLine(L("2203000100", 1000, "L", { abv: 5 }), "2026-12-05"))).toBe(33_000);
    expect(rub(exciseLine(L("2203000100", 1000, "L", { abv: 10 }), "2026-12-05"))).toBe(62_000);
    expect(rub(exciseLine(L("2208301100", 100, "L", { abv: 40 }), "2026-12-05"))).toBe(32_960);
    expect(rub(exciseLine(L("2208301100", 100, "L", { abv: 15 }), "2026-12-05"))).toBe(16_500);
    // a car by its engine's power (249 hp: 1,004 RUB a horsepower); a motorcycle of 150 hp or less carries none
    expect(exciseLine(L("8703231983", 2, "PCE"), "2026-12-05")).toEqual({ need: "hp" });
    expect(rub(exciseLine(L("8703231983", 2, "PCE", { hp: 249 }), "2026-12-05"))).toBe(499_992);
    expect(exciseLine(L("8711400000", 2, "PCE", { hp: 120 }), "2026-12-05")).toBeUndefined();
    // cigars by the piece, tobacco by the kilogram, e-liquid by the millilitre
    expect(rub(exciseLine(L("2402100000", 500, "PCE", { excise: "cigars" }), "2026-12-05"))).toBe(175_500);
    expect(rub(exciseLine(L("2403191000", 0, "KG", { netKg: 10 }), "2026-12-05"))).toBe(51_830);
    expect(rub(exciseLine(L("2404120000", 2, "L"), "2026-12-05"))).toBe(98_000);
    // cigarettes (by their maximum retail price) and furniture: none estimated
    expect(exciseLine(L("2402209000", 1000, "PCE"), "2026-12-05")).toBeUndefined();
    expect(exciseLine(L("9403301100", 10, "PCE"), "2026-12-05")).toBeUndefined();
  });

  it("each excise rate is the law's: 2026 ст. 193 п. 1's in the code's wording in force (ru-nk-2.json), 2027 to 2029 363-ФЗ's (ru-fz-363-2026.json)", () => {
    const law = (id: string) => (JSON.parse(fs.readFileSync(path.join(__dirname, `../../web/public/law/${id}.json`), "utf8")).provisions as { id: string; text: { ru: string } }[]);
    const text = law("ru-nk-2").find((p) => p.id === "193")!.text.ru.replace(/(\d) (?=\d{3}\b)/g, "$1");
    const sub = (n: string) => text.split(/\n(?=\d+(?:\.\d+)?\) )/).find((b) => b.startsWith(`${n}) `)) ?? "";
    // (363-ФЗ as the portal published it, read by OCR: its amendment of ст. 193, each year's rate said against the year)
    const amended = law("ru-fz-363-2026").map((p) => p.text.ru).join("\n").replace(/(\d) (?=\d{3}\b)/g, "$1");
    const at193 = amended.slice(amended.indexOf("статье 193"), amended.indexOf("статье 194"));
    for (const [key, k] of Object.entries(EXCISE_KINDS)) {
      expect(sub(k.sub), `${key} 2026 ${k.rates[0]}`).toMatch(new RegExp(`2026 года включительно - ${k.rates[0]} рубл|(- |отношение )${k.rates[0]} рубл`));
      k.rates.slice(1).forEach((r, i) => { if (r) expect(at193, `${key} ${2027 + i} ${r}`).toMatch(new RegExp(`${2027 + i} года включительно (- ${r} рубл|определяется как отношение ${r} рубл)`)); });
    }
  });

  // (QA RG-11: an excavator, a loader, a tractor and a combine came in without a word of the fee, ПП № 81's machines)
  it("the recycling fee: cars, buses and lorries by Decree 1291; excavators, loaders, farm tractors and combines by Decree 81; a code both name, both; not furniture", () => {
    for (const hs of ["8703231983", "8702101110", "8704212000"]) expect(recyclingFeeBy([hs]), hs).toEqual(["ru-pp-1291-2013"]);
    for (const hs of ["8429521001", "8427201901", "8701911000", "8433510001", "8429200010"]) expect(recyclingFeeBy([hs]), hs).toEqual(["ru-pp-81-2016"]);
    for (const hs of ["8701219090", "8716393009", "8704100000"]) expect(recyclingFeeBy([hs]), hs).toEqual(["ru-pp-1291-2013", "ru-pp-81-2016"]);
    expect(recyclingFeeBy(["9403301100"])).toEqual([]);
  });
});

describe("Sila's fee for opening a shipment file, by the goods' approximate value in roubles (decision В-41)", () => {
  it("at each band of the customs fee's scale, the edge in the lower band, and the cap above 10 million", () => {
    expect([1, 200_000, 200_000.01, 450_000, 450_000.01, 1_200_000, 1_200_000.01, 2_700_000, 2_700_000.01, 4_200_000, 4_200_000.01, 5_500_000, 5_500_000.01, 10_000_000, 10_000_000.01, 900_000_000].map(setupFee))
      .toEqual([1_000, 1_000, 1_500, 1_500, 2_500, 2_500, 4_000, 4_000, 6_000, 6_000, 8_000, 8_000, 10_000, 10_000, 15_000, 15_000]);
  });
  it("its bands as «Финансы» lists them: each from the last band's edge, the first from nothing", () => {
    expect(FEE_BANDS.map(([from, upTo, fee]) => [from, upTo, fee])).toEqual([[0, 200_000, 1_000], [200_000, 450_000, 1_500], [450_000, 1_200_000, 2_500],
      [1_200_000, 2_700_000, 4_000], [2_700_000, 4_200_000, 6_000], [4_200_000, 5_500_000, 8_000], [5_500_000, 10_000_000, 10_000], [10_000_000, Infinity, 15_000]]);
  });
});
