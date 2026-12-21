import { beforeAll, describe, expect, it } from "vitest";
import { searchTariff } from "@core/tariff";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// Finding the goods in ТН ВЭД ЕАЭС by the words Russian importers type: the tariff's own words in any of their forms
// ("смартфон" is the tariff's "смартфоны"), a trade name the tariff words differently ("кроссовки"), a code by its digits.

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
const codes = (q: string) => searchTariff(q).map((l) => l.code);

describe("the tariff search", () => {
  it("finds a code by its digits, with or without spaces", () => {
    expect(codes("8517 13")[0]).toBe("8517130000");
    expect(codes("851713")[0]).toBe("8517130000");
  });
  it("takes the tariff's own words in any of their forms", () => {
    expect(codes("смартфон")[0]).toMatch(/^851713/);
    expect(codes("финики")[0]).toMatch(/^080410/);
    expect(codes("холодильник бытовой")[0]).toMatch(/^8418/);
  });
  it("finds everyday goods by the names importers type", () => {
    const want: Record<string, RegExp> = { кроссовки: /^640(4|2)/, шины: /^4011/, телевизор: /^852872/, басмати: /^100630/, ноутбук: /^847130/, чайник: /^(851679|732393|761510)/, курица: /^(0207|0105)/ };
    const off = Object.entries(want).filter(([q, re]) => !re.test(codes(q)[0] ?? "")).map(([q]) => `${q}: ${codes(q)[0] ?? "nothing"}`);
    expect(off).toEqual([]);
  });
  it("lines saying every word come first; failing that, those saying the goods before those saying only their kind", () => {
    expect(codes("зеленый чай")[0]).toBe("0902200000");
    expect(codes("красное вино")[0]).toMatch(/^2204/);
    expect(codes("вино красное сухое")[0]).toMatch(/^2204/);
  });
  it("a slip of one letter in a long word still finds it", () => {
    expect(codes("смартфоон")[0]).toMatch(/^851713/);
  });
  it("words that mean nothing in the tariff find nothing", () => {
    expect(codes("qwxz")).toEqual([]);
  });
});
