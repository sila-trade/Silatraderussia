// Audit 2026-12-07, L3-04: Скрининг не снимает полную правовую форму («Общество с ограниченной ответственностью», «Автономная некоммерческая организация») и не знает «АНО», «НП», «ГУП», «МУП», «ФГУП», «SIA»
// The proof: fails on the audited commit 971700ce for the reason the card gives; passes once the fix lands.
// Kept out of the lanes (scripts/test.mjs reads server/test/*.test.ts only): npx vitest run test/zz-audit/L3-04.test.ts
import { describe, expect, it } from "vitest";
import { parseRFM } from "../../src/screening/lists";
import { Index } from "../../src/screening/match";

// Audit L3 (temporary): Rosfinmonitoring's list as fedsfm.ru publishes it (entries copied verbatim from the page read on
// 07.12.2026: 756, 758, 762, 768), and how screening matches companies against it.

const li = (n: number, x: string) => `<li>${n}. ${x}</li>`;
const html = (ul: string[], fl: string[] = []) => `<div id="russianFL"><ol>${li(1, "ПРИМЕРОВ ИВАН СЕРГЕЕВИЧ*, 01.02.1980 г.р. , Г. ВОЛОГДА")}</ol></div><div class="panel-collapse"></div>
<div id="russianUL"><ol>${li(7, "АВТОНОМНАЯ НЕКОММЕРЧЕСКАЯ ОРГАНИЗАЦИЯ БЛАГОТВОРИТЕЛЬНЫЙ ПАНСИОНАТ АК УМУТ- СВЕТЛАЯ НАДЕЖДА , , ИНН: 1653019714, ОГРН: 1021603062150;")}
${li(900, "ОБЩЕСТВО С ОГРАНИЧЕННОЙ ОТВЕТСТВЕННОСТЬЮ «РОМАШКА» , , ИНН: 0000000002, ОГРН: 1000000000002;")}
${li(901, "ООО «ВАСИЛЕК» , , ИНН: 0000000003, ОГРН: 1000000000003;")}</ol></div><div class="panel-collapse"></div>
<div id="foreignFL"><ol>${fl.join("")}</ol></div><div class="panel-collapse"></div>
<div id="foreignUL"><ol>${ul.join("")}</ol></div><div class="panel-collapse"></div>`;

const REAL = [
  li(756, "ОБЪЕДИНЕНИЕ, ЧЛЕНАМИ КОТОРОГО ЯВЛЯЮТСЯ: ГАЛИЦКИЙ АЛЕКСАНДР ВЛАДИМИРОВИЧ, РОДИВШИЙСЯ 9 ФЕВРАЛЯ 1955 ГОДА В Д. ЗАРЕЧАНЫ ЖИТОМИРСКОЙ ОБЛАСТИ УКРАИНЫ, И КОРПОРАЦИЯ «АЛМАЗ КЭПИТАЛ ПАРТНЕРЕ, ЛТД» (ALMAZ CAPITAL PARTNERS, LTD, РЕГИСТРАЦИОННЫЙ НОМЕР - 163790) , ;"),
  li(758, "ОБЪЕДИНЕНИЕ, ЧЛЕНАМИ КОТОРОГО ЯВЛЯЮТСЯ ГРАЖДАНИН ЛАТВИИ БОМИС НОРМУНДС, 02.10.1964 Г.Р., ГРАЖДАНКА УКРАИНЫ ПРИХОДЬКО ТАТЬЯНА НИКОЛАЕВНА, 21.10.1977 Г.Р., ООО РИЖСКИЙ ХЛЕБ (УКР. ТОВ РИЖСЬКИЙ ХЛIБ), ЕГРПОУ 40552797, ЗАРЕГИСТРИРОВАНО 09.06.2016 В Г. ЧЕРНИГОВ, УКРАИНА; ООО ХЛЕБНЫЙ ГУРМАН (УКР. ТОВ ХЛIБНИЙ ГУРМАН), ЕГРПОУ 45028540, ЗАРЕГИСТРИРОВАНО 05.05.2023 В Г. КИЕВ, УКРАИНА; ООО LIELEZERS, (ЛАТ. SIA LIELEZERS), РЕГИСТРАЦИОННЫЙ НОМЕР 46603000077, ЗАРЕГИСТРИРОВАНО 05.06.1991 В Г. ЛИМБАЖИ, ЛАТВИЙСКАЯ РЕСПУБЛИКА; ФОНД ZIEDOT.LV (ЛАТ. FONDS ZIEDOT.LV, Г. РИГА), РЕГИСТРАЦИОННЫЙ НОМЕР 40008078226, ЗАРЕГИСТРИРОВАН 06.11.2003 В Г. РИГЕ, УЛ. СЕЛПИЛС, 2С, Г. РИГА ЛАТВИЙСКАЯ РЕСПУБЛИКА , ;"),
  li(762, "ОБЪЕДИНЕНИЕ, ЧЛЕНАМИ КОТОРОГО ЯВЛЯЮТСЯ: КОЛОМОЙСКИЙ ИГОРЬ ВАЛЕРЬЕВИЧ, РОДИВШИЙСЯ 13.02.1963 В Г. ДНЕПРОПЕТРОВСКЕ ДНЕПРОПЕТРОВСКОЙ ОБЛАСТИ УКРАИНЫ, ШИТОВ ПАВЕЛ НИКОЛАЕВИЧ, РОДИВШИЙСЯ 08.02.1972 В Г. САФОНОВ СМОЛЕНСКОЙ ОБЛАСТИ, КОМПАНИЯ «ДЖЕЙ КЕЙ ИКС ОЙЛ ЭНД ГЭС ЛИМИТЕД» (JKX OIL & GAS LIMITED, СТРАНА РЕГИСТРАЦИИ - ВЕЛИКОБРИТАНИЯ, ДАТА РЕГИСТРАЦИИ - 27.04.1995, РЕГИСТРАЦИОННЫЙ НОМЕР - 03050645) , ;"),
  li(768, "ОБЪЕДИНЕНИЕ, ЧЛЕНАМИ КОТОРОГО ЯВЛЯЮТСЯ:ШЕФЛЕР ЮРИЙ ВИКТОРОВИЧ,10.09.1967Г.Р.,УРОЖ.Г.ОРЕЛ;ЧАСТНАЯ АКЦИОНЕРНАЯ КОМПАНИЯ С ОГРАНИЧЕННОЙ ОТВЕТСТВЕННОСТЬЮ АМБЕР БЕВЕРЕДЖ ГРУП ХОЛДИНГ С.А.Р.Л.(AMBER BEVERAGE GROUP HOLDING S.A.R.L.,СТРАНА-ВЕЛИКОЕ ГЕРЦОГСТВО ЛЮКСЕМБУРГ,ДАТА РЕГ.-03.10.2017,РЕГ.НОМЕР-В218246);ЧАСТНАЯ АКЦИОНЕРНАЯ КОМПАНИЯ С ОГРАНИЧЕННОЙ ОТВЕТСТВЕННОСТЬЮ СТОЛИ ГРУП С.А.Р.Л.(STOLI GROUP S.A.R.L.,СТРАНА-ВЕЛИКОЕ ГЕРЦОГСТВО ЛЮКСЕМБУРГ,ДАТА РЕГ.-09.01.2007,РЕГ.НОМЕР-В123116) , ;"),
];

const index = new Index([{ list: "rfm", entries: parseRFM(html(REAL), "2026-12-07").entries }]);
const hit = (name: string) => index.screen({ kind: "company", name }).map((h) => h.listed);


describe("L3-04: a company's legal form written out in full is the same company as its abbreviation", () => {
  it("the full and the abbreviated Russian legal forms meet each other, both ways", () => {
    expect(hit("Общество с ограниченной ответственностью «Василек»"), "listed as ООО «ВАСИЛЕК»").not.toEqual([]);
    expect(hit("ООО «Ромашка»"), "listed as ОБЩЕСТВО С ОГРАНИЧЕННОЙ ОТВЕТСТВЕННОСТЬЮ «РОМАШКА»").not.toEqual([]);
  });

  it("АНО and НП are legal forms too", () => {
    expect(hit("АНО «Благотворительный пансионат Ак Умут - Светлая надежда»"), "listed as АВТОНОМНАЯ НЕКОММЕРЧЕСКАЯ ОРГАНИЗАЦИЯ …").not.toEqual([]);
  });
});
