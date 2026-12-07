import { describe, expect, it } from "vitest";
import { Index, nameMatch, skeleton, words } from "../../src/screening/match";

// A7: a Russian surname one letter away from a listed one is a "possible match" graded high: the transliteration
// skeleton writes Х as "kh", Ж as "zh", Ш as "sh", Щ as "shch" and then drops every h, so Х is К, Ж is З, Ш and Щ are С.
describe("A7-01 screening: Russian letters Х/К, Ж/З, Ш/С are kept apart", () => {
  it("Котов is not Хотов, Жуков not Зуков, Шаров not Саров", () => {
    expect(skeleton("котов")).not.toBe(skeleton("хотов"));
    expect(skeleton("жуков")).not.toBe(skeleton("зуков"));
    expect(skeleton("шаров")).not.toBe(skeleton("саров"));
    // two Cyrillic words are two spellings of one name only when they are the same word: Котов is not Китов
    expect(nameMatch("person", words("Борис Котов"), words("Борис Китов"))).toBeNull();
  });
  it("the signatory Борис Котов doesn't match ХОТОВ БОРИС ПЕТРОВИЧ on Rosfinmonitoring's list", () => {
    expect(nameMatch("person", words("Борис Котов"), words("ХОТОВ БОРИС ПЕТРОВИЧ"))).toBeNull();
    const ix = new Index([{ list: "rfm", entries: [{ kind: "person", ref: "RFM-1", names: ["ХОТОВ БОРИС ПЕТРОВИЧ"], programs: ["national"], countries: [] } as never] }]);
    expect(ix.screen({ kind: "person", name: "Борис Котов" })).toEqual([]);
  });
});
