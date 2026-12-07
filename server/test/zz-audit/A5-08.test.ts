// Аудит 7 декабря 2026, карточка A5-08: английское название товаров досье берётся по-русски и с сезоном ставки
// («Томаты свежие или охлажденные: с 1 ноября по 20 декабря»), а по заголовку позиции — первым словом перечня
// (инжир, ананасы, авокадо по-английски «Dates»). Падает на 971700ce.
// Запуск: cd server && npx vitest run test/zz-audit/A5-08.test.ts
import { beforeAll, describe, expect, it } from "vitest";
import { goodsName, lineOf } from "@core/tariff";
import { installServerEnv, loadTariffFile, tariffPath } from "../../src/core/env";

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
const name = (hs: string) => goodsName([lineOf(hs)!]);

describe("a file's goods named in English", () => {
  it("tomatoes and perfumes have an English name, without Cyrillic", () => {
    for (const hs of ["0702000007", "3303001000"]) expect(name(hs).en).not.toMatch(/[А-Яа-яЁё]/);
  });
  it("a rate's season is no part of the goods' name", () => {
    expect(name("0702000007").ru).not.toMatch(/с 1 ноября по 20 декабря/);
  });
  it("figs, pineapples and avocados are not called dates", () => {
    for (const hs of ["0804201000", "0804300001", "0804400000"]) expect(name(hs).en).not.toBe("Dates");
  });
});
