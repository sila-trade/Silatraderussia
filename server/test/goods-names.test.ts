import { beforeAll, describe, expect, it } from "vitest";
import { goodsName, lineOf, linesUnder, namesOf } from "@core/tariff";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// How the lines of ТН ВЭД ЕАЭС read as the goods of a file: the Commission's own Russian words, never reworded; a line
// whose words only qualify its goods ("прочие", "из фарфора", "женская") reads under the nearest level above that names
// them. No database, so before every commit.

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
const ru = (hs: string) => goodsName([lineOf(hs)!]).ru;

describe("a line by its own words", () => {
  it("names its goods where its words do", () => {
    expect(ru("8517130000")).toBe("Смартфоны");
    expect(ru("0804100000")).toBe("Финики");
    expect(ru("8418102001")).toBe("Холодильники-морозильники бытовые");
    // (a trade name in quotes alone is that name)
    expect(ru("8415109000")).toBe("Сплит-системы");
  });
  it("\"прочие\" reads as the goods of its level, never alone", () => {
    expect(ru("9405420039")).toMatch(/^Светильники и осветительное оборудование/);
    expect(ru("3004900002")).toMatch(/^Лекарственные средства/);
  });
  it("a line whose words only qualify its goods reads under the level that names them", () => {
    expect(ru("1006302100")).toBe("Полуобрушенный рис: короткозерный");
    expect(ru("7306301100")).toBe("Прецизионные трубы с толщиной стенки: не более 2 мм");
    expect(ru("8414510000")).toMatch(/^Вентиляторы: настольные, настенные/);
    // (a capacity is no name either: manual run 17 December)
    expect(ru("8418211000")).toBe("Холодильники бытовые: емкостью более 340 л");
    // (a Latin species alone is the goods above it)
    expect(ru("0307311000")).not.toMatch(/^Mytilus/);
    // (nor two such words joined by «и», while two nouns are goods: audit Obs-10a)
    expect(ru("0904110000")).toBe("Перец рода Piper: недробленый и немолотый");
    expect(ru("2805191000")).toBe("Стронций и барий");
  });
  it("a rate's season is no part of the name; in English a line is named by its HS subheading, the most precise English there is, its head kept where the rest only qualifies it, never cut inside a clause (A5-08, R2-98, Obs-9e)", () => {
    expect(ru("0702000007")).toBe("Томаты свежие или охлажденные");
    const en = (c: string, whole = false) => goodsName([lineOf(c)!], whole).en;
    expect(en("0702000007")).toBe("Tomatoes, fresh or chilled");
    expect(en("0804201000")).toBe("Figs, fresh or dried");
    expect(en("0810201000")).toBe("Raspberries, blackberries, mulberries, and loganberries");
    expect(en("0302140000")).toBe("Fish, fresh or chilled, Atlantic salmon and Danube salmon");
    expect(en("0302140000", true)).toBe("Fish, fresh or chilled, Atlantic salmon (Salmo salar) and Danube salmon (Hucho hucho)");
    expect(en("9018120000")).toBe("Ultrasonic scanning apparatus");
    expect(en("8414510000")).toBe("Table, floor, wall, window, ceiling or roof fans");
    // (a subheading that names nothing of its own, "other articles n.e.c.", leaves the heading's name)
    expect(en("3926909709")).toBe("Articles of plastics and articles of other materials of heading no. 3901 to 3914");
  });
  it("is cut at a word past 70 characters, never inside a bracket", () => {
    for (const l of linesUnder("29", 2000)) {
      const n = goodsName([l]).ru!;
      expect(n.length, n).toBeLessThanOrEqual(72);
      expect((n.match(/\(/g)?.length ?? 0), n).toBe(n.match(/\)/g)?.length ?? 0);
    }
  });
});

describe("lines shown together", () => {
  it("two lines that read the same take what tells them apart", () => {
    const ls = ["9405420019", "9405420029", "9405420039"].map((c) => lineOf(c)!);
    const ns = namesOf(ls).map((n) => n.ru);
    expect(new Set(ns).size).toBe(3);
    // (by the line's own words where its name was cut before them, not by its code: audit RA2 file 18)
    const wines = namesOf(["2204210600", "2204210700"].map((c) => lineOf(c)!)).map((n) => n.ru);
    expect(wines[0]).toMatch(/с защищенным наименованием по происхождению/);
    expect(wines[1]).toMatch(/с защищенным географическим указанием/);
  });
  it("a file's goods: one line by its name, two together, more by the first and how many others", () => {
    expect(goodsName(["8517130000", "0804100000"].map((c) => lineOf(c)!)).ru).toBe("Смартфоны и финики");
    expect(goodsName(["8517130000", "0804100000", "8418102001"].map((c) => lineOf(c)!)).ru).toBe("Смартфоны и еще 2 позиции");
  });
});
