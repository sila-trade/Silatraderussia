import { beforeAll, describe, expect, it } from "vitest";
import { goodsName, lineOf, linesUnder, namesOf, tariffLines } from "@core/tariff";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// How the tariff's lines read as the goods of a file, in English and in Arabic: no database, so before every commit
// (they sat in tariff.test.ts, the database lane, where a change to the names went unseen until CI's release run). The
// Arabic is the government's published text (the owner, 10 November); goods-name-arabic.test.ts holds it on every line.

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });

describe("lines shown together read apart", () => {
  it("fresh and frozen salmon read apart, whatever the tariff's spacing (manual run 16, M161)", () => {
    const fillets = namesOf(["030441000000", "030481000000"].map((c) => lineOf(c)!)).map((n) => n.en);
    expect(fillets[0]).toMatch(/^Fresh or chilled fillets of other fish: /);
    expect(fillets[1]).toMatch(/^Frozen fillets of other fish: /);
    const whole = namesOf(["030214000000", "030313000000"].map((c) => lineOf(c)!)).map((n) => n.en);
    expect(whole).toEqual(["Fish, fresh or chilled: atlantic salmon (Salmo salar) and Danube salmon (Hucho hucho)", "Fish, frozen: atlantic salmon (Salmo salar) and Danube salmon (Hucho hucho)"]);
    // (one line alone keeps its own words)
    expect(namesOf([lineOf("030214000000")!])[0].en).toBe("Atlantic salmon (Salmo salar) and Danube salmon (Hucho hucho)");
  });
  it("a name the tariff repeats under one heading takes its subheading's words", () => {
    // (in the WCO's HS 2022 words; the line the copy names "Other" by the GCC tariff's description, without the brackets that
    // point at the lines beside it)
    expect(namesOf(linesUnder("7227"), true).map((n) => n.en)).toEqual(["Bars of high speed steel", "Rods of high speed steel", "Bars of silico-manganese steel", "Rods of silico-manganese steel", "Bars and rods, hot-rolled, in irregularly wound coils, of other alloy steel"]);
    expect(namesOf(linesUnder("1006"), true).map((n) => n.en)).toContain("Broken rice");
  });
  it("a file's goods read as words in a sentence, though the tariff writes some lines in title case", () => {
    expect(goodsName(tariffLines([{ hs: "901819200004" }, { hs: "901819100001" }])!).en).toBe("Stethoscopes and blood pressure monitors");
    // ("Other of swivel seats with variable height adjustment" names its goods once the "Other of" is set aside)
    expect(goodsName(tariffLines([{ hs: "940310100000" }, { hs: "940139000000" }])!).en).toBe("Desks and swivel seats with variable height…");
  });
  it("names a list of words that qualify one noun by the noun, and joins an Arabic \"و\" the tariff writes apart", () => {
    // (a first-time importer's file of stainless kitchenware read "Table and containers for keeping food", 7 November)
    const name = (hs: string) => goodsName(tariffLines([{ hs }])!);
    for (const hs of ["732393000000", "732399000000", "761510909999", "741810009999"]) expect(name(hs).en).toMatch(/^Table, kitchen or other household/);
    expect(name("841451109999").en).toBe("Table, floor, wall, window, ceiling or roof fans");
    // (the Arabic is the tariff's own text as printed, its "و" apart where the tariff writes it so: the owner, 10 November)
    expect(name("761510100000").ar).toBe("اسفنجات و وسيدات وقفازات وما يماثلها من ألومنيوم للجلي أو التلميع");
    expect(name("070410000000").ar).toBe("قرنبيط وبروكلي، طازج أو مبرد");
  });
  it("names the goods in Arabic as in English: the list's first item where the English is that item, a clause that excludes dropped, \"(including …)\" kept", () => {
    // ("Other dried dates other than pressed or fresh" is "Dried dates": the "other" is about the lines beside it)
    expect(goodsName(tariffLines([{ hs: "080410290000" }, { hs: "170490909999" }])!)).toEqual({ en: "Dried dates and sugar confectionery (including white chocolate)", ar: "تمور أخرى مجففه, بغير المضغوطة, او الطازجه؛ غيرها من حلويات ومصنوعات سكرية أخر" });
    // (figs: the GCC tariff's own description of the line, never the heading's first item)
    expect(goodsName(tariffLines([{ hs: "080420100000" }])!).ar).toBe("التين الطازج أو المبرد");
    // (a line that only says "other": the heading's text, then the line's, as the tariff joins its levels)
    expect(goodsName(tariffLines([{ hs: "040210990000" }])!).ar).toBe("ألبان وقشدة، مركزة أو محتوية على سكر مضاف أو مواد تحلية أخر - غيرها");
    expect(goodsName(tariffLines([{ hs: "040110310000" }])!)).toEqual({ en: "Long-life skimmed milk",
      ar: "ألبان وقشدة، غير مركزة ولا محتوية على سكر مضاف أو على مواد تحلية أخر - لبن (حليب) طويل الأجل منزوع الدسم بعبوات تزيد سعتها عن لتر واحد غير محتوية على سكر مضاف أو على مواد تحلية أخر" });
  });
  it("names in Arabic the item the English names, where the line's own Arabic only qualifies or gives a state", () => {
    const ar = (hs: string) => goodsName(tariffLines([{ hs }])!).ar;
    // (the line's own words only qualify or give a state: the heading's text before them, as the tariff joins its levels)
    expect(ar("091030100000")).toBe("زنجبيل وزعفران وكركم وزعتر وأوراق غار (رند) وكاري وبهارات وتوابل أخر - غير مجروش ولا مسحوق");
    expect(ar("091012000000")).toBe("زنجبيل : مجروشة أو مسحوقة");
    expect(ar("090421000000")).toMatch(/^فلفل من جنس بيبر؛ ثمار من جنس كابسكوم .* - مجففة، غير مجروشة ولا مسحوقة$/);
    expect(ar("070320000000")).toBe("ثوم, طازج أو مبرد");
    // (the line's own words name its goods: they stand alone)
    expect(ar("230320900000")).toBe("غيرها من نفايات صناعات السكر");
    // (diodes: the GCC description that sets light-emitting ones apart, as printed)
    expect(ar("854110009999")).toBe("صمامات ثنائية، عدا الصمامات الثنائية الحساسة للضوء أو الباعثة للضوء - غيرها من صمامات ثنائية");
  });
  it("never leaves a bracket open where a name is cut", () => {
    const open = (x: string) => (x.match(/\(/g) ?? []).length > (x.match(/\)/g) ?? []).length;
    for (const hs of ["230800500000", "930110100000", "030482000000", "730669100000"]) {
      const n = goodsName(tariffLines([{ hs }])!);
      expect(open(n.en) || open(n.ar), `${hs}: ${n.en} · ${n.ar}`).toBe(false);
    }
  });

  it("reads without the published text's stray closing bracket", () => {
    expect(lineOf("853952000001")?.desc.en).toBe("Light-emitting diode (LED) lamps of 60 W or less");
  });
});

describe("a line that names its own goods under a heading listing different ones", () => {
  it("reads as its own goods, never the heading's first item", async () => {
    // (an electric kettle's line, 8516.79.90.99.99, read "Electric instantaneous or storage water heaters…" to its
    // supplier, 7 November)
    const { lineOf, lineName, goodsName } = await import("@core/tariff");
    const k = lineOf("851679909999")!;
    expect(lineName(k).en).toBe("Other electric heating appliances");
    expect(goodsName([k])).toEqual({ en: "Electric heating appliances", ar: "أجهزة حرارية كهربائية أُخر (غ.م.ك) - غيرها من أجهزة حرارية كهربائية أُخر" });
    // (a heading that is one kind keeps its name before the line's: the cuts say whose meat they are)
    expect(lineName(lineOf("020120000000")!).en).toMatch(/^Meat of bovine animals/);
  });
});

describe("a line whose words give only a use, not the goods (manual run 18)", () => {
  it("says which cereal a seed line is", async () => {
    const { lineOf, lineName, goodsName } = await import("@core/tariff");
    for (const [code, word] of [["100310000000", /barley/i], ["100210000000", /rye/i], ["100410000000", /oats/i], ["100111000000", /wheat/i], ["100510000000", /maize/i], ["100821000000", /millet/i]] as const) {
      const l = lineOf(code)!;
      expect(lineName(l).en, code).toMatch(word);
      expect(goodsName([l]).en, code).not.toBe("Seed");
    }
    // the grain itself keeps its own words
    expect(lineName(lineOf("100390000000")!).en).toBe("Barley other than seed");
  });
});

describe("a name names the goods, never only a word that qualifies them (D809)", () => {
  it("every line of the tariff, named alone: no lone qualifier, nor a name ending on one", async () => {
    const fs = await import("node:fs");
    const { LONE_QUALIFIER, QUALIFIER_TAIL } = await import("@core/tariff");
    const off: string[] = [];
    for (const [c] of JSON.parse(fs.readFileSync(tariffPath(), "utf8")).lines as [string][]) {
      const n = goodsName([lineOf(c)!]).en.replace(/…$/, "");
      if (LONE_QUALIFIER.test(n) || QUALIFIER_TAIL.test(n)) off.push(`${c}: ${n}`);
    }
    expect(off).toEqual([]);
  });
  it("names by the heading the line a qualifier opens, and keeps a heading's clause a qualifier opens", () => {
    // (the facts plan's exceptions in the walks: lamps taken onto 9405.41 read "Photovoltaic")
    expect(goodsName([lineOf("940541000000")!]).en).toBe("Luminaires and lighting fittings");
    expect(goodsName([lineOf("843311000000")!]).en).toBe("Harvesting or threshing machinery");
    expect(goodsName([lineOf("854089000000")!]).en).toMatch(/^Thermionic, cold cathode or photo-cathode/);
    expect(goodsName([lineOf("290559009999")!]).en).toBe("Acyclic alcohols");
  });
});

describe("the Arabic reads word by word as published, a word the copy runs into the next set apart (D811)", () => {
  it("every line of the tariff: no \"أجزاء\" run into the word after it", async () => {
    const fs = await import("node:fs");
    const off: string[] = [];
    for (const [c] of JSON.parse(fs.readFileSync(tariffPath(), "utf8")).lines as [string][]) { const n = goodsName([lineOf(c)!]).ar; if (/أجزاء[أآإ]/.test(n)) off.push(`${c}: ${n}`); }
    expect(off).toEqual([]);
    expect(goodsName([lineOf("940591000000")!]).ar).toMatch(/^أجزاء أجهزة إنارة/);
  });
});
