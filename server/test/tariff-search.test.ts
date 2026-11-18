import { beforeAll, describe, expect, it } from "vitest";
import { approvalsOf, lineName, lineOf, linesUnder, searchTariff } from "@core/tariff";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// Finding the goods by the names traders use: a word the tariff has is taken as written, never as a slip of a trade
// name ("tiles" is not "tires"), and a trade phrase finds its line.

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
const codes = (q: string) => searchTariff(q).map((l) => l.code);

describe("the tariff search", () => {
  it("takes the tariff's own word as written", () => {
    expect(codes("tiles").some((c) => c.startsWith("4011"))).toBe(false);
    expect(codes("tyres").every((c) => c.startsWith("4011"))).toBe(true);
  });

  it("takes a word the tariff has only in its plural as a word, not a slip of another (M37)", () => {
    // "router" (the tariff says "Routers") is not "outer" mistyped: no luggage with an "outer surface"
    expect(codes("router")).toEqual(["851762200004"]);
    expect(codes("wifi router")).toEqual(["851762200004"]);
    // "Wi-Fi", "wi fi" and "wifi" are one word, in the query and in the tariff's lines
    expect(codes("wi-fi router")[0]).toBe("851762200004");
    expect(codes("Wi-Fi access point")[0]).toBe("851762200005");
    expect(codes("wifi").every((c) => c.startsWith("8517"))).toBe(true);
  });

  it("finds HS 2022's goods by their trade names", () => {
    expect(codes("3d printer").every((c) => c.startsWith("8485"))).toBe(true);
    expect(codes("vape").some((c) => c.startsWith("240412"))).toBe(true);
    expect(codes("vape").some((c) => c.startsWith("1205"))).toBe(false);
    expect(codes("fish meal")[0]).toBe("030910000000");
    expect(codes("nicotine pouches")[0]).toBe("240491300000");
  });

  it("finds a trade phrase's line", () => {
    expect(codes("porcelain tiles")[0]).toBe("690721000000");
    expect(codes("vitrified floor tiles")[0]).toMatch(/^6907/);
    expect(codes("ceramic tiles").every((c) => c.startsWith("6907"))).toBe(true);
  });

  it("finds Arabic words in the singular, with or without the article, and an adjective of material", () => {
    // the tariff says "ثلاجات" and "من قطن"; a trader types "ثلاجة", "الثلاجات", "قمصان قطنية"
    for (const q of ["ثلاجة", "الثلاجات"]) expect(codes(q).some((c) => c.startsWith("8418"))).toBe(true);
    expect(codes("قمصان قطنية").slice(0, 4).every((c) => /^61/.test(c))).toBe(true);
  });

  it("still forgives a slip in a word the tariff hasn't", () => {
    expect(codes("basmatti rice")[0]).toMatch(/^100630/);
  });
  it("a kind the subheading names comes before a slip in another line's words", () => {
    // "fungicide": Fungicides (3808.92) first, not 1211.90's "fungicidal" plants
    expect(searchTariff("fungicide")[0]?.code.slice(0, 6)).toBe("380892");
  });

  it("takes a word as a word before a longer one it starts", () => {
    // "live" is in "liver": the sheep come before the sheep's liver
    expect(codes("live sheep")[0]).toMatch(/^010410/);
  });

  it("knows the trade's names for medicines and chillies", () => {
    expect(codes("antibiotic tablets")[0]).toMatch(/^300420/);
    expect(codes("ground red pepper").every((c) => c.startsWith("09042"))).toBe(true);
  });

  it("finds seats by the names they are sold under", () => {
    // swivel seats with height adjustment (9401.3) carry no words of their own in the tariff
    expect(codes("office chairs").every((c) => c.startsWith("94013"))).toBe(true);
    expect(codes("chairs").every((c) => c.startsWith("9401"))).toBe(true);
  });

  it("finds everyday goods by the words an importer types, never another kind's line", () => {
    // (a first-time importer's run, 7 November: "frying pan" found lavatory pans, "jeans" beans, "television" microphones)
    const first: [string, RegExp][] = [
      ["frying pan", /^(7323|761510)/], ["cookware", /^(7323|761510)/], ["non-stick frying pans", /^(7323|761510)/], ["pressure cooker", /^(7323|761510|851660)/],
      ["electric kettle", /^851679/], ["kettle", /^(851679|7323|761510)/], ["air fryer", /^8516(60|79)/], ["blender", /^850940/], ["steam iron", /^851640/],
      ["television", /^852872/], ["led tv", /^852872/], ["dinner plates", /^(6911|6912|392410|7013)/], ["drinking glasses", /^7013/], ["kitchen knives", /^(821192|821490)/],
      ["bed sheets", /^6302/], ["bedsheets", /^6302/], ["towels", /^6302(60|9)/], ["curtains", /^6303/], ["mattress", /^94042/], ["mirror", /^70099/],
      ["lamp", /^9405/], ["light bulbs", /^8539/], ["LED panel light", /^9405(11|42)/], ["panel lights", /^9405(11|42)/], ["batteries", /^850[67]/], ["cables", /^8544/], ["toys", /^9503/], ["bicycle", /^8712/], ["stroller", /^871500/],
      ["baby wipes", /^(340111|330790)/], ["lipstick", /^330410/], ["soap", /^3401/], ["washing powder", /^340250/], ["toilet paper", /^481810/], ["facial tissues", /^481820/],
      ["t-shirts", /^6109/], ["jeans", /^62(03|04)/], ["shoes", /^640[2-4]/], ["sneakers", /^640(411|219)/], ["sandals", /^640/], ["handbags", /^42022/], ["watches", /^9102/],
      ["tiles", /^6907/], ["cement", /^2523/], ["paint", /^320[89]/], ["rebar", /^721420/], ["pvc pipes", /^3917/], ["car parts", /^8708/],
      ["copy paper", /^(480256|481019000002)/], ["photocopy paper", /^(480256|481019000002)/], ["A4 copy paper", /^(480256|481019000002)/],
      ["rice", /^100630/], ["sugar", /^1701/], ["cooking oil", /^15(07|11|12|15)/], ["juice", /^2009/], ["canned tuna", /^160414/],
    ];
    expect(first.filter(([q, want]) => !want.test(codes(q)[0] ?? "")).map(([q]) => `${q}: ${codes(q)[0] ?? "nothing"}`)).toEqual([]);
    // a pan is not a lavatory pan, and a phrase starts at a word ("glass cup" is not in "fibreglass cups")
    expect(codes("frying pans").some((c) => /^(7418|3922|6910)/.test(c))).toBe(false);
    expect(codes("fibreglass cups").some((c) => c.startsWith("7013"))).toBe(false);
  });

  it("finds chicken among the fowls of Gallus domesticus, never the turkeys, ducks or geese (manual run 15, M157)", () => {
    for (const q of ["whole chicken", "frozen whole chicken", "chicken", "frozen chicken", "chicken breasts", "broilers", "دجاج", "دجاج مجمد", "دجاج كامل"])
      expect(codes(q).filter((c) => /^02072|^02074|^02075|^02076/.test(c)), q).toEqual([]);
    expect(codes("frozen whole chicken")[0]).toMatch(/^020712/);
    expect(codes("whole chicken").every((c) => /^02071[12]/.test(c))).toBe(true);
    expect(codes("frozen chicken breasts")[0]).toBe("020714000015");
  });

  it("finds milk by the names on its carton: UHT and full cream (manual run 17)", () => {
    expect(codes("UHT milk")[0]).toMatch(/^0401/);
    expect(codes("UHT milk").slice(0, 10).some((c) => /^0102|^0104/.test(c))).toBe(false);
    for (const q of ["full cream milk", "full fat milk", "UHT full cream milk", "whole milk"]) expect(codes(q)[0], q).toMatch(/^040120/);
  });

  it("finds towels, filing cabinets and shelving where the HS notes put them (B6, Y1 by hand on Test, 8 November)", () => {
    // terry bath towels, the common kind, are 6302.60; Kuwait's "ordinary towels and bath towels" (6302.91.20) are the other weaves
    expect(codes("bath towels").slice(0, 2)).toEqual(["630260000000", "630291200000"]);
    expect(codes("مناشف حمام")[0]).toBe("630260000000");
    expect(codes("towels")).toContain("630260000000");
    // a filing cabinet standing on the floor is office furniture (9403.10), the desk-top kind 8304; never a pile of metal filings
    for (const q of ["filing cabinets", "file cabinet", "خزانة ملفات"]) {
      expect(codes(q)[0]).toBe("940310900000");
      expect(codes(q)).toContain("830400100000");
      expect(codes(q).some((c) => c.startsWith("7204"))).toBe(false);
    }
    // shelving standing on its own is metal furniture (9403.20), large shelving built into a store a structure (7308.90.20);
    // never toxins, insulating glass or chiller units
    for (const q of ["steel shelving", "shelving units", "storage racks", "metal shelves", "رفوف معدنية"]) {
      expect(codes(q)[0]).toBe("940320909999");
      expect(codes(q)).toContain("730890200003");
      expect(codes(q).some((c) => /^(2934|7008|8418)/.test(c))).toBe(false);
    }
  });

  it("finds everyday goods by the Arabic words an importer types, never a word one letter away", () => {
    // (a first-time run in Arabic, 7 November: "مقلاة" found fire hoses, "سخان ماء" fish livers, "هاتف نقال" telephone poles)
    const first: [string, RegExp][] = [
      ["مقلاة", /^732393/], ["مقالي", /^732393/], ["طنجرة", /^732393/], ["قدر طبخ", /^732393/], ["أواني طبخ", /^732393/], ["أدوات مطبخ", /^(7323|7615|392410|8215)/],
      ["غلاية كهربائية", /^851679/], ["قلاية هوائية", /^8516(60|79)/], ["خلاط", /^850940/], ["مكواة", /^851640/], ["سخان ماء", /^851610/], ["مروحة سقف", /^841451/],
      ["تلفزيون", /^852872/], ["هاتف نقال", /^851713/], ["جوال", /^851713/], ["لابتوب", /^847130/], ["ثلاجة", /^8418/], ["مكيف", /^8415/], ["غسالة", /^8450/],
      ["مناشف", /^6302/], ["شراشف", /^(6302|940440)/], ["ستائر", /^6303/], ["وسائد", /^940490/], ["مراتب", /^94042/], ["سجاد", /^570/],
      ["أحذية", /^640/], ["حذاء رياضي", /^640(411|219)/], ["تيشيرت", /^6109/], ["جينز", /^62(03|04)/], ["ملابس أطفال", /^(6111|6209)/], ["حقائب سفر", /^42021/],
      ["صحون", /^(6911|6912|392410|7013)/], ["أكواب", /^(6911|6912|392410|7013)/], ["ملاعق", /^(8215|392410)/],
      ["زيت طبخ", /^15(07|11|12|15)/], ["زيت دوار الشمس", /^1512/], ["زيت زيتون", /^1509/], ["سكر", /^1701/], ["أرز", /^1006/], ["حليب بودرة", /^0402/], ["تمر", /^0804/], ["دجاج مجمد", /^0207/], ["تونة", /^160414/],
      ["معجون أسنان", /^330610/], ["شامبو", /^3305/], ["صابون", /^3401/], ["مسحوق غسيل", /^340250/], ["حفاضات", /^(9619|6209)/], ["مناديل", /^481820/], ["ورق تواليت", /^481810/],
      ["ألعاب أطفال", /^9503/], ["عربة أطفال", /^871500/], ["دراجة", /^8712/], ["بطاريات", /^850[67]/], ["مصابيح ليد", /^853952/], ["كابلات", /^8544/],
      ["أثاث مكتبي", /^(9403|9401)/], ["كراسي", /^9401/], ["بلاط", /^6907/], ["أسمنت", /^2523/], ["دهانات", /^320[89]/], ["حديد تسليح", /^721420/], ["قطع غيار سيارات", /^8708/], ["إطارات سيارات", /^401/],
      ["مضخة ماء", /^8413/], ["قماش قطن", /^52/],
    ];
    expect(first.filter(([q, want]) => !want.test(codes(q)[0] ?? "")).map(([q]) => `${q}: ${codes(q)[0] ?? "nothing"}`)).toEqual([]);
    // a short Arabic word the tariff hasn't is taken only as written, never as one a letter away ("مقلاة" is not "مقواة")
    expect(codes("مقلاة").some((c) => /^(4009|2206|2106|3917)/.test(c))).toBe(false);
    expect(searchTariff("ققلم")).toEqual([]);
  });

  it("finds test strips among the diagnostic reagents", () => {
    const found = codes("blood glucose test strips");
    expect(found.every((c) => c.startsWith("382219"))).toBe(true);
    expect(found).toContain("382219900000");
  });
});

describe("the approvals a file's goods need", () => {
  it("names an authority once, with each of its departments the lines name", () => {
    const a = approvalsOf(["010410900001", "230990949999"])!;
    expect(a).toHaveLength(1);
    expect(a[0].en).toBe("Public Authority for Agriculture Affairs and Fish Resources (PAAF), Animal Health Department and Plant Resources Sector");
    expect(a[0].ar).toContain(" و");
  });
});

describe("the tariff's line names", () => {
  it("say what every line is: none reads only \"Other\" in English or Arabic", () => {
    const all = [...Array(97)].flatMap((_, i) => linesUnder(String(i + 1).padStart(2, "0"), 5000));
    expect(all.length).toBeGreaterThan(13_000);
    const bare = all.filter((l) => { const n = lineName(l); return /^others?\.?$/i.test(n.en.trim()) || ["غيرها", "غيره"].includes(n.ar.trim()); });
    expect(bare.map((l) => l.code)).toEqual([]);
  });

  it("a line named only \"Other\" reads as the GCC tariff's whole description, or under the level that names it", () => {
    expect(lineName(lineOf("940139000000")!).en).toBe("Other of swivel seats with variable height adjustment, excluding of wood");
    expect(lineName(lineOf("761699990000")!).en).toBe("Other articles of aluminium");
    expect(lineName(lineOf("030359900000")!).ar).toMatch(/^اسماك مجمدة.* - غيرها$/);
    // (the GCC text's spelling slips mended)
    expect(lineName(lineOf("732399000000")!).en).toMatch(/household articles/);
  });
});
