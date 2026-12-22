import { describe, expect, it } from "vitest";
import { endsInForm, isSoleTrader, LEGAL_FORMS, nameWords, partyNames, shortNameOf } from "@core/legal-forms";
import { printedParty, sameCompany } from "@core/parties";
import { withReading } from "@core/form-reading";
import { seed } from "@core/seed";
import { formParties } from "@core/engine";
import { nameKey } from "@core/review";

// One list of company legal forms behind every reader of a company's name. Four lists kept apart each missed forms the
// others had: the reader cut "Maison Lumière Cosmétiques SAS" to "Maison Lumière" (manual run 5, M65).

const org = (en: string) => ({ name: { en }, short: { en } });

describe("company legal forms", () => {
  it("a sole trader is known by its form or by its ОГРНИП, a company by neither (A6-04)", () => {
    expect(isSoleTrader({ name: { en: "Gorizont Trade LLC", ru: "ООО «Горизонт Трейд»" }, ids: { cr: "1027700132195" } })).toBe(false);
    for (const name of [{ en: "IP Ivanov Ivan Ivanovich", ru: "ИП Иванов Иван Иванович" }, { en: "Ivanov I. I. IP" }, { en: "x", ru: "Индивидуальный предприниматель Иванов И. И." }, { en: "Sole trader Ivanov" }])
      expect(isSoleTrader({ name })).toBe(true);
    expect(isSoleTrader({ name: { en: "Ivanov Ivan" }, ids: { cr: "3 04500116000157" } })).toBe(true);
  });

  it("a name ends in its form however it is written", () => {
    for (const n of ["Maison Lumière Cosmétiques SAS", "Neva Bridge Co., Ltd.", "Krepost Freight Services W.L.L.", "Nordic Line A/S", "Hsinchu NetLink Sdn. Bhd.", "Allianz Global SE"]) expect(endsInForm(n)).toBe(true);
    for (const n of ["Lyon, France", "Maison Lumière", "Sheremetyevo Airport"]) expect(endsInForm(n)).toBe(false);
  });

  it("the same company with its form or without, in every reader of names", () => {
    expect(sameCompany(org("Maison Lumière Cosmétiques"), "MAISON LUMIÈRE COSMÉTIQUES S.A.S.")).toBe(true);
    expect(sameCompany(org("Gorizont Trade"), "Gorizont Trade LLC")).toBe(true);
    expect(sameCompany(org("Gorizont Trade"), "Gorizont Shipping")).toBe(false);
    expect(nameKey("Maison Lumière Cosmétiques SAS")).toBe(nameKey("Maison Lumière Cosmétiques"));
    expect(nameWords("Nordic Line A/S")).toEqual(["nordic", "line"]);
    // (screening sets the same forms aside, from the same list)
    for (const f of ["sas", "wll", "kpsc", "gmbh", "sdn", "bhd", "ذمم"]) expect(LEGAL_FORMS.has(f)).toBe(true);
  });
});

// A Russian carrier's consignment note names the consignee in Russian, often in full: ООО «Горизонт Трейд», or
// Общество с ограниченной ответственностью «Горизонт Трейд» with its ИНН. Matched by English letters only, the importer
// was left for the sender to pick on every such document (29 November).
describe("a company's short name", () => {
  it("is its full name with the legal form abbreviated, a name without a Russian form as written (ГК РФ ст. 54; RA-102)", () => {
    expect(shortNameOf("Общество с ограниченной ответственностью «РА Импорт Три»")).toBe("ООО «РА Импорт Три»");
    expect(shortNameOf("публичное акционерное общество  «Северный банк»")).toBe("ПАО «Северный банк»");
    expect(shortNameOf("Непубличное акционерное общество «Ладога»")).toBe("АО «Ладога»");
    expect(shortNameOf("Акционерное общество «Ладога»")).toBe("АО «Ладога»");
    expect(shortNameOf("Индивидуальный предприниматель Иванов Иван Иванович")).toBe("ИП Иванов Иван Иванович");
    for (const x of ["ООО «Горизонт Трейд»", "Ningbo Haitian Trading Co., Ltd.", "Акционерное обществоЛадога"]) expect(shortNameOf(x)).toBe(x);
  });
});

describe("a company named in Russian, as a Russian document prints it", () => {
  const st = seed("2026-10-01T09:00:00.000Z");
  const gorizont = st.orgs.gorizont;
  it("its Russian legal form, abbreviated or in full, is set aside like any other", () => {
    expect(nameWords("ООО «Горизонт Трейд»")).toEqual(["горизонт", "трейд"]);
    expect(nameWords("Общество с ограниченной ответственностью «Горизонт Трейд»")).toEqual(["горизонт", "трейд"]);
    expect(nameWords("Публичное акционерное общество «Сбербанк России»")).toEqual(["сбербанк", "россии"]);
    expect(nameWords("ТОО «Достык Транс»")).toEqual(["достык", "транс"]);
    expect(nameWords("Gorizont Trade Limited Liability Company")).toEqual(["gorizont", "trade"]);
    expect(nameWords("Neva Logistics Joint Stock Company")).toEqual(["neva", "logistics"]);
  });
  it("is the same company under its Russian name as under its English one", () => {
    expect(sameCompany(gorizont, "ООО «Горизонт Трейд»")).toBe(true);
    expect(sameCompany(gorizont, "Общество с ограниченной ответственностью «Горизонт Трейд»")).toBe(true);
    expect(sameCompany(gorizont, "ООО «Горизонт Логистик»")).toBe(false);
    expect(sameCompany(gorizont, "Gorizont Trade LLC (ООО «Горизонт Трейд»)")).toBe(true);
    expect(sameCompany(gorizont, "Gorizont Logistics LLC (ООО «Горизонт Логистик»)")).toBe(false);
    // (a company Sila knows only by its Russian name, as a foreign seller's invoice prints it: in Latin letters, the
    // address after it; audit R2-108)
    const russianOnly = org("ООО «Импорт Аудит Два»");
    expect(sameCompany(russianOnly, "OOO Import Audit Dva (ООО «Импорт Аудит Два»), Moscow, Russia")).toBe(true);
    expect(sameCompany(russianOnly, "Import Audit Dva LLC, Moscow, Russia")).toBe(true);
    expect(sameCompany(org("ООО «Ясная Поляна»"), "Yasnaya Polyana LLC")).toBe(true);
    expect(sameCompany(russianOnly, "OOO Import Audit Tri, Moscow, Russia")).toBe(false);
  });
  it("a printed consignee is the file's company it names: by its ИНН, else by a name in either language, its address aside", () => {
    const parties = formParties(st, { importer: "gorizont", exporter: "ningbo", broker: "tpartner" });
    expect(printedParty(parties, "ООО «Горизонт Трейд», 191186, Россия, г. Санкт-Петербург")?.id).toBe("gorizont");
    expect(printedParty(parties, "GORIZONT TRADE LLC, MOSCOW, RUSSIA")?.id).toBe("gorizont");
    expect(printedParty(parties, `ООО «ГТ», ИНН ${gorizont.ids.customsCode}`)?.id).toBe("gorizont");
    expect(printedParty(parties, "ООО «ВЭД Партнер»")?.id).toBe("tpartner");
    expect(printedParty(parties, "ООО «Балтика Фудс Трейдинг»")).toBeUndefined();
    // (nothing printed but the words around a name names nobody; of two names in what is printed, the one printed whole
    // is the company, "Ningbo Everbright Lighting" over a "Lighting" of another's)
    expect(printedParty(parties, "to the order of")).toBeUndefined();
    const two = [{ id: "a", name: { en: "Everbright Lighting Ltd" }, short: { en: "Everbright Lighting" }, ids: {} }, { id: "b", name: { en: "Ningbo Everbright Lighting Co., Ltd." }, short: { en: "Ningbo Everbright Lighting" }, ids: {} }];
    expect(printedParty(two, "NINGBO EVERBRIGHT LIGHTING CO., LTD., NINGBO, CHINA")?.id).toBe("b");
    expect(printedParty([...two].reverse(), "EVERBRIGHT LIGHTING LTD")?.id).toBe("a");
    // (the form lands it as the consignee, nothing left to pick)
    const r = withReading({}, { mode: "prefill", type: "CMR", entered: { number: "4417", consigneeName: "Общество с ограниченной ответственностью «Горизонт Трейд»" } }, parties, "ningbo")!;
    expect(r.entered.consignee).toBe("gorizont");
    expect(r.doubt).not.toContain("consignee");
    // (a bill «по приказу отправителя» is to the shipper's own order)
    expect(withReading({}, { mode: "prefill", type: "BL", entered: { number: "B1", consigneeName: "По приказу отправителя" } }, parties, "ningbo")!.entered.consignee).toBe("ningbo");
  });
});

describe("a company's names", () => {
  it("given in Cyrillic, read in Latin letters on an English page, the short name from the Russian; given in Latin, as given (audit R2-38)", () => {
    expect(partyNames({ en: "Общество с ограниченной ответственностью «Импорт Аудит Один»" })).toEqual({
      name: { en: 'Obshchestvo s ogranichennoi otvetstvennostiu "Import Audit Odin"', ru: "Общество с ограниченной ответственностью «Импорт Аудит Один»" },
      short: { en: 'OOO "Import Audit Odin"', ru: "ООО «Импорт Аудит Один»" },
    });
    expect(partyNames({ en: "Ningbo Brightway Co., Ltd." }).name).toEqual({ en: "Ningbo Brightway Co., Ltd." });
  });
});
