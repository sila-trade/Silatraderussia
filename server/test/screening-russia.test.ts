import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { screenedLists } from "@core/kyb";
import { loadConfig } from "../src/config";
import { LISTS, parsePP851, parseRFM } from "../src/screening/lists";
import { Index, nameMatch, skeleton, words } from "../src/screening/match";
import { screeningFrom } from "../src/screening/screening";

// Russia's sanctions lists (RC-10): Sila screens against Rosfinmonitoring's list of organisations and individuals
// involved in extremist activity or terrorism, the UN Security Council's consolidated list Russia applies, and the
// companies under Russia's special economic measures (ПП № 851), and no other. A match is a flag for Sila's reviewer.

const FX = path.join(__dirname, "fixtures", "sanctions");
const rfm = () => parseRFM(fs.readFileSync(path.join(FX, "rfm.html"), "utf8"), "2026-12-07");

describe("Russia's sanctions lists", () => {
  it("are the ones screened against: Rosfinmonitoring's and the UN's fetched, ПП № 851's kept in the code", () => {
    expect(screenedLists()).toEqual(["rfm", "un", "pp851"]);
    const ctx = screeningFrom(loadConfig({ ...process.env, SCREENING: "on", SANCTIONS_MIRROR: "http://mirror.test/lists" }), async () => { throw new Error("not fetched here"); })!;
    expect(ctx.urls).toEqual({ rfm: "http://mirror.test/lists/rfm.html", un: "http://mirror.test/lists/un.xml", pp851: LISTS.pp851.url });
    // (Rosfinmonitoring's certificate is the Russian Trusted Root CA's, trusted for its site alone)
    expect(LISTS.rfm).toMatchObject({ url: "https://www.fedsfm.ru/documents/terrorists-catalog-portal-act", russianCA: true });
    expect(screeningFrom(loadConfig({ ...process.env, SCREENING: "off" }))).toBeNull();
  });

  it("reads Rosfinmonitoring's list as its page publishes it: other names, birth date and place, ИНН and ОГРН", () => {
    const { published, entries } = rfm();
    expect(published).toBe("2026-12-07");
    const person = (n: string) => entries.find((e) => e.kind === "person" && e.names[0] === n);
    expect(person("ПРИМЕРОВ ИВАН СЕРГЕЕВИЧ")).toMatchObject({ names: ["ПРИМЕРОВ ИВАН СЕРГЕЕВИЧ", "ПРИМЕРОВ ИВАН СЕРГЕВИЧ", "ОБРАЗЦОВ ИВАН СЕРГЕЕВИЧ"], details: "01.02.1980 г.р., Г. ВОЛОГДА ВОЛОГОДСКОЙ ОБЛАСТИ", programs: ["national"] });
    expect(person("УСЛОВНЫЙ ОЛЕГ")?.details).toBe("С. ЯСНОЕ");
    const org = (n: string) => entries.find((e) => e.kind === "entity" && e.names.includes(n));
    expect(org("NWRF")?.names).toEqual(["NORTHWIND RELIEF FOUNDATION", "ФОНД НОРТВИНД", "NWRF"]);
    expect(org("АВТОНОМНАЯ НЕКОММЕРЧЕСКАЯ ОРГАНИЗАЦИЯ ВЫМЫШЛЕННЫЙ ЦЕНТР")?.details).toBe("ИНН 0000000001, ОГРН 1000000000001");
    // a name followed by its country is listed under the name alone too; an organisation listed twice is one entry
    expect(org("МЕЖДУНАРОДНОЕ ДВИЖЕНИЕ ПРИМЕРНОЕ БРАТСТВО")?.names).toEqual(expect.arrayContaining(["МЕЖДУНАРОДНОЕ ДВИЖЕНИЕ ПРИМЕРНОЕ БРАТСТВО, ГЕРМАНИЯ", "ПРИМЕРНОЕ БРАТСТВО ЗА РУБЕЖОМ"]));
    expect(entries.map((e) => e.kind).sort()).toEqual(["entity", "entity", "entity", "person", "person", "person"]);
    // each known by its name and birth date or ИНН, not its number: a new listing renumbers the rest
    expect(new Set(entries.map((e) => e.ref)).size).toBe(entries.length);
    expect(parseRFM(fs.readFileSync(path.join(FX, "rfm.html"), "utf8").replace("<li>1. ОБРАЗЦОВА", "<li>1. АБАКУМОВ ПЕТР, 01.01.1970 г.р. , Г. ОМСК;</li><li>2. ОБРАЗЦОВА"), "2026-12-07").entries.find((e) => e.names[0] === "ПРИМЕРОВ ИВАН СЕРГЕЕВИЧ")?.ref).toBe(person("ПРИМЕРОВ ИВАН СЕРГЕЕВИЧ")?.ref);
    expect(() => parseRFM("<html><body>Перечень</body></html>")).toThrow(/not Rosfinmonitoring's list/);
  });

  it("keeps ПП № 851's two lists as amended to 6 October 2025, each company with the act that listed it", () => {
    const { published, entries } = parsePP851(LISTS.pp851.bundled!());
    expect(published).toBe("2025-10-06");
    expect(entries.filter((e) => e.ref.startsWith("PP851-1-"))).toHaveLength(33);
    expect(entries.filter((e) => e.ref.startsWith("PP851-2-"))).toHaveLength(75);
    expect(new Set(entries.map((e) => e.ref)).size).toBe(108);
    expect(entries.find((e) => e.ref === "PP851-1-1")).toMatchObject({ names: ["Gazprom Germania GmbH", "Газпром Германия ГмбХ"], countries: ["DE"], listedOn: "2022-05-11", details: "постановление Правительства РФ от 11.05.2022 № 851" });
    expect(entries.find((e) => e.ref === "PP851-1-32")).toMatchObject({ names: ["ERDGASSPEICHER PEISSEN GMBH", "ЭРДГАЗШПАЙХЕР ПАЙССЕН ГМБХ"], details: "постановление Правительства РФ от 30.09.2022 № 1742" });
    expect(entries.find((e) => e.ref === "PP851-1-33")).toMatchObject({ names: ["Daimler Truck AG", "Даймлер Трак АГ"], listedOn: "2025-06-27" });
    expect(entries.find((e) => e.ref === "PP851-2-1")).toMatchObject({ names: ["Arsenal JSCo", "Арсенал Джей Эс Ко"], countries: ["BG"], details: "постановление Правительства РФ от 05.11.2022 № 1997" });
    expect(entries.find((e) => e.ref === "PP851-2-75")).toMatchObject({ names: ["RENAULT SAS", "РЕНО САС"], countries: ["FR"], details: "постановление Правительства РФ от 06.10.2025 № 1545" });
    // (the act gives no country for Gazprom Marketing & Trading Ltd.)
    expect(entries.find((e) => e.ref === "PP851-1-18")?.countries).toEqual([]);
  });

  it("matches a name in Russian or in Latin letters, with its particulars for the reviewer", () => {
    // a Russian word is written as a passport writes it before its skeleton is taken
    expect(skeleton("петров")).toBe(skeleton("petrov"));
    expect(skeleton("абдукаримов")).toBe(skeleton("abdukerimov"));
    expect(nameMatch("person", words("Ivan Primerov"), words("ПРИМЕРОВ ИВАН СЕРГЕЕВИЧ"))?.words.map((w) => w.how)).toEqual(["spelling", "spelling"]);
    const index = new Index([{ list: "rfm", entries: rfm().entries }, { list: "pp851", entries: parsePP851(LISTS.pp851.bundled!()).entries }]);
    expect(index.screen({ kind: "person", name: "Иван Примеров" })[0]).toMatchObject({ list: "rfm", details: "01.02.1980 г.р., Г. ВОЛОГДА ВОЛОГОДСКОЙ ОБЛАСТИ", unmatched: { ours: [], listed: ["сергеевич"] } });
    expect(index.screen({ kind: "company", name: "Daimler Truck AG" })[0]).toMatchObject({ list: "pp851", ref: "PP851-1-33" });
    expect(index.screen({ kind: "company", name: "ООО «Даймлер Трак»" })[0]).toMatchObject({ ref: "PP851-1-33" });
    // a legal form of Central Europe is no part of the name: Dunarit is Dunarit AD
    expect(index.screen({ kind: "company", name: "Dunarit" })[0]).toMatchObject({ ref: "PP851-2-5" });
    expect(index.screen({ kind: "company", name: "Фонд Нортвинд" })[0]).toMatchObject({ list: "rfm" });
    // words many Russian companies share make no match
    expect(index.screen({ kind: "company", name: "ООО «Торговый дом Глобал Трейд»" })).toEqual([]);
    expect(index.screen({ kind: "company", name: "АО «Международная логистика»" })).toEqual([]);
  });

  it("screens the members of an «объединение» under their own names, and a legal form written out is no part of a name", () => {
    // (entries as the page prints them: a member company with its Latin name and registration tail, and a member person)
    const li = "<li>1. ОБЪЕДИНЕНИЕ, ЧЛЕНАМИ КОТОРОГО ЯВЛЯЮТСЯ: ПРИМЕРОВ ПЁТР ИВАНОВИЧ, РОДИВШИЙСЯ 01.02.1970 В Г. ТВЕРИ, ЧАСТНАЯ АКЦИОНЕРНАЯ КОМПАНИЯ С ОГРАНИЧЕННОЙ ОТВЕТСТВЕННОСТЬЮ ВЫМЫШЛЕННЫЙ ГРУП С.А.Р.Л.(NORTHWIND BEVERAGE S.A.R.L.,СТРАНА-ЛЮКСЕМБУРГ,РЕГ.НОМЕР-В1) , ;</li>"
      + "<li>2. АВТОНОМНАЯ НЕКОММЕРЧЕСКАЯ ОРГАНИЗАЦИЯ ТЕСТОВЫЙ ЦЕНТР , , ИНН: 1, ОГРН: 2;</li>";
    const html = `<div id="russianFL"><ol></ol></div><div class="panel-collapse"></div><div id="russianUL"><ol>${li}</ol></div><div class="panel-collapse"></div><div id="foreignFL"><ol></ol></div><div class="panel-collapse"></div><div id="foreignUL"><ol></ol></div><div class="panel-collapse"></div>`;
    const index = new Index([{ list: "rfm", entries: parseRFM(html, "2026-12-07").entries }]);
    expect(index.screen({ kind: "company", name: "Northwind Beverage S.A.R.L." })[0]).toMatchObject({ list: "rfm", ref: expect.stringMatching(/^RFM-\w+-2$/) });
    expect(index.screen({ kind: "person", name: "Пётр Примеров" })[0]).toMatchObject({ ref: expect.stringMatching(/-1$/), details: "родившийся 01.02.1970 В Г. ТВЕРИ" });
    // the full form and the short one are the same company; АНО, НП, ГУП, МУП, ФГУП and SIA are forms
    expect(words("Общество с ограниченной ответственностью «Василек»")).toEqual(["василек"]);
    expect(words("Автономная некоммерческая организация «Х Центр»")).toEqual(["центр"]);
    for (const f of ["АНО", "НП", "ГУП", "МУП", "ФГУП", "SIA"]) expect(words(`${f} «Ромашка»`), f).toEqual(["ромашка"]);
    expect(nameMatch("company", words("ООО «Баядера Холдинг»"), words("ОБЩЕСТВО С ОГРАНИЧЕННОЙ ОТВЕТСТВЕННОСТЬЮ БАЯДЕРА ХОЛДИНГ"))).not.toBeNull();
    expect(index.screen({ kind: "company", name: "АНО «Тестовый центр»" })[0]).toMatchObject({ list: "rfm" });
  });

  it("keeps Russian names one letter apart apart, and a one-word name matches its passport spelling exactly", () => {
    expect(skeleton("котов")).not.toBe(skeleton("хотов"));
    expect(skeleton("жуков")).not.toBe(skeleton("зуков"));
    expect(skeleton("шаров")).not.toBe(skeleton("саров"));
    expect(skeleton("khotov")).not.toBe(skeleton("kotov"));
    expect(skeleton("khotov")).toBe(skeleton("хотов"));
    for (const [a, b] of [["Борис Котов", "ХОТОВ БОРИС ПЕТРОВИЧ"], ["Борис Котов", "Борис Китов"]]) expect(nameMatch("person", words(a), words(b)), `${a} / ${b}`).toBeNull();
    // one word, Latin and Cyrillic: the passport spelling is a possible match, a near one is not
    expect(nameMatch("company", words("Ivanov"), words("Иванов"))).not.toBeNull();
    expect(nameMatch("company", words("Иванов"), words("Ivanov"))).not.toBeNull();
    expect(nameMatch("company", words("Ivanova"), words("Иванов"))).toBeNull();
    // and across alphabets a Russian word is one name only as a passport writes it, now or as an older one did (FD-06)
    expect(nameMatch("person", words("Boris Kotov"), words("КИТОВ БОРИС ПЕТРОВИЧ"))).toBeNull();
    expect(nameMatch("person", words("Boris Kotov"), words("КОТОВ БОРИС ПЕТРОВИЧ"))?.words.map((w) => w.how)).toEqual(["spelling", "spelling"]);
    expect(nameMatch("person", words("Yuliya Yakovleva"), words("ЯКОВЛЕВА ЮЛИЯ"))).not.toBeNull();
  });
});
