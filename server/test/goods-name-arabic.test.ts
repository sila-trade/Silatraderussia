import { beforeAll, describe, expect, it } from "vitest";
import fs from "node:fs";
import { goodsName, lineName, lineOf, officialAr } from "@core/tariff";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// The Arabic goods names are the government's own words (the owner, 10 November: "they come from literally government
// documents"): the GCC tariff's whole description of the line where Sila has it, else the line's own published words
// where they say what the goods are, else the heading's and then the line's, joined as the GCC tariff joins its levels.
// Nothing reworded, cut, respelled or dropped. The English is Sila's own rendering and keeps its short names.

const ar = (hs: string) => goodsName([lineOf(hs)!]).ar;
// (spaces run together, a closing full stop, and a comma the copy types twice, "أُخر،،": no word of it; manual run M1, F1)
const clean = (x?: string) => (x ?? "").replace(/\s+/g, " ").replace(/،(\s*،)+/g, "،").trim().replace(/\s*\.$/, "");
beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });

describe("the Arabic goods name is the government's published text, word for word", () => {
  it("every line of the tariff, named alone, reads as one of its published texts, never words Sila wrote", () => {
    const off: string[] = [];
    for (const [c] of JSON.parse(fs.readFileSync(tariffPath(), "utf8")).lines as [string][]) {
      const l = lineOf(c)!, own = clean(l.desc.ar), full = clean(l.full?.ar), head = clean(l.heading.ar);
      const g = ar(c);
      if (![full, own, `${head} - ${own}`, head].filter(Boolean).includes(g)) off.push(`${c}: ${g}`);
      if (lineName(l).ar !== g) off.push(`${c} (line): ${lineName(l).ar}`);
    }
    expect(off.slice(0, 10)).toEqual([]);
  });
  it("keeps the published words where Sila used to rework them", () => {
    // (the GCC copy's spelling and its "other", once respelled "أدوية" and cut)
    expect(ar("300449100000")).toContain("ادويه اخر، تحتوي على أشباه قلويات");
    // (the tariff's stretching marks and its "(غ.م.ك)" stay as printed)
    expect(ar("610821000000")).toBe("سـراويل داخلية قصيرة وسـراويل داخلية من قطن، للنساء أو البنات، من مصنرات أو كروشيه");
    // (a line's own words that name its goods, whole: never cut to their first item or capacity)
    expect(ar("630260000000")).toBe("بياضات للتواليت (الحمام) أو للمطبخ، من أقمشة مزردة من النوع الإسفنجي، (أقمشة المناشف وما يماثلها, تيري, )، من قطن");
    expect(ar("841510109999")).toBe("غيرها من أجهزة تكييف الهواء سعتها 70 ألف وحدة حرارية أو أقل");
  });
  it("names a line whose own words say little by the GCC tariff's whole description, with its levels as published", () => {
    expect(ar("020714000015")).toBe("قطع وأحشاء وأطراف صالحة للأكل من ديوك أو دجاجات من جنس جالوس دوميستكوس، مجمدة. - صدور مجمدة");
    expect(ar("610349009999")).toMatch(/^بنطلونات عادية وبنطلونات بصدرية.* - غيرها$/);
  });
  it("names a line whose own words only qualify, and that has no whole description, by its heading and then its own words", () => {
    const l = lineOf("091030100000")!;
    expect(l.full).toBeUndefined();
    expect(ar("091030100000")).toBe(`${clean(l.heading.ar)} - غير مجروش ولا مسحوق`);
  });
  it("sets two lines' published names apart, each whole", () => {
    expect(goodsName([lineOf("630260000000")!, lineOf("841510109999")!]).ar).toBe(`${ar("630260000000")}؛ ${ar("841510109999")}`);
    expect(officialAr(lineOf("841510109999")!)).toBe(ar("841510109999"));
  });
});

describe("the English names the goods", () => {
  const en = (hs: string) => goodsName([lineOf(hs)!]).en;
  it("a line whose own words only say how its goods are fitted or worked is named from above it", () => {
    expect(en("880621100000")).toBe("Unmanned aircraft");
    expect(en("847021000000")).toBe("Calculating machines and pocket-size data…");
    expect(en("830140200000")).toMatch(/^Electrically operated locks/);
  });
  it("never an adjective list cut to its first", () => {
    expect(en("841510109999")).toMatch(/^Air conditioners of a capacity of 70 000 BTU/);
    expect(en("940521000000")).toBe("Electric table, desk, bedside or floor-standing luminaires");
    expect(en("930320000000")).toBe("Sporting, hunting or target-shooting shotguns");
  });
  it("names the goods, never the heading's first ones, a state, a pointer or a qualifier", () => {
    expect(en("610349009999")).toBe("Men's or boys' trousers");
    expect(en("220299130000")).toMatch(/^Beverages with milk or milk substitutes/);
    expect(en("870894200000")).toBe("Parts of steering wheels");
    expect(en("880400000004")).toBe("Parts and accessories of parachutes");
    expect(en("870891200000")).toMatch(/^Radiators parts for motor vehicles/);
    expect(en("283919000001")).toBe("Potassium silicate");
    expect(en("210690990003")).toBe("Coffee whitener");
    expect(en("010612000006")).toBe("Walruses");
    expect(lineName(lineOf("283919000001")!).en).toBe("Potassium silicate");
    expect(en("845811000000")).toMatch(/^Horizontal lathes/);
    expect(en("520811000000")).toBe("Woven fabrics of cotton");
    expect(en("721410300000")).toBe("Bars and rods of iron or non-alloy steel");
    expect(en("470311000000")).not.toBe("Coniferous");
    expect(en("720990000000")).toBe("Flat-rolled products of iron or non-alloy steel");
    expect(en("020312000000")).toMatch(/with bone in$/);
    expect(en("040719000000")).toBe("Fertilised birds eggs");
  });
});

describe("the published Arabic's comma slips are read away once, as the tariff loads (manual run 3, D623)", () => {
  it("no line, heading or whole description reads a space before its comma, none after it, or a comma typed twice", () => {
    const off: string[] = [];
    for (const [c] of JSON.parse(fs.readFileSync(tariffPath(), "utf8")).lines as [string][]) {
      const l = lineOf(c)!;
      for (const x of [l.desc.ar, l.heading.ar, l.full?.ar ?? ""]) if (/\s[،؛]|[،؛][^\s]|،،/.test(x)) off.push(`${c}: ${x}`);
    }
    expect(off.slice(0, 10)).toEqual([]);
  });
  it("fresh tomatoes read as Arabic writes them", () => {
    expect(ar("070200000000")).toBe("طماطم، طازجة أو مبردة");
  });
  it("no Arabic sets a bracket against the word before it, or a space inside one against a word (M59, manual run 4)", () => {
    const off: string[] = [];
    for (const [c] of JSON.parse(fs.readFileSync(tariffPath(), "utf8")).lines as [string][]) {
      const l = lineOf(c)!;
      for (const x of [l.desc.ar, l.heading.ar, l.full?.ar ?? ""]) if (/[\u0621-\u064A]\(|\(\s+[\u0621-\u064A\w]|[\u0621-\u064A\w]\s+\)/.test(x)) off.push(`${c}: ${x}`);
    }
    expect(off.slice(0, 10)).toEqual([]);
    // the routers' line, as the run's file showed it ("راوترز(موجه مسارات) و هوبز ( موزع)"), its "و" apart as printed
    expect(lineOf("851762200004")!.desc.ar).toMatch(/^راوترز \(موجه مسارات\) و هوبز \(موزع\)/);
  });
});
