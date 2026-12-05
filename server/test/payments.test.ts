import { describe, expect, it } from "vitest";
import { customsFee, exciseOn, importVat, IMPORT_VAT_RATE, recyclingFeeOn, REDUCED_VAT_RATE, vatRateOn } from "@core/payments";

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

  it("the recycling fee is due on cars, buses, lorries, road tractors and semi-trailers; not on furniture or farm tractors", () => {
    for (const hs of ["8703231983", "8702101110", "8704212000", "8701219090", "8716393001"]) expect(recyclingFeeOn([hs])).toBe(true);
    for (const hs of ["9403301100", "8701911000"]) expect(recyclingFeeOn([hs])).toBe(false);
  });
});
