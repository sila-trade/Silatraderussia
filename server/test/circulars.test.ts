import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { runChecks } from "@core/engine";
import { resetEnv } from "@core/env";
import { codesIn, countriesIn, goodsIn, impactOf } from "@core/regulation/impact";
import { dateIn, proposes, readCircular, refsIn } from "@core/regulation/circular";
import { measureText } from "@core/agency";
import { planFor } from "@core/plan";
import { signalsOf } from "@core/signals";
import { viewFor } from "@core/view";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { withProducts } from "./products";

// A body's circular in Sila: fixed rules read the codes, goods and countries it names
// and what in Sila they touch; Sila's reviewer records the body's ban with its reference, every open file with those
// goods from there shows it to its parties and to customs, and it goes when the body lifts it.

const AT = "2026-10-01T09:00:00.000Z";
const reviewer = { org: "sila", person: "p-grigorieva" }, importer = { org: "gorizont", person: "p-sokolova" };
let st: State;
const open = (codes: string[], country: string) => COMMANDS.createShipment(st, importer, withProducts({ mode: "sea", country, post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CFR Saint Petersburg", payment: "open", billKind: "swb", share: true, codes })) as string;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const ban = (over: object = {}) => COMMANDS.publishBan(st, reviewer, { body: "rsn", ref: "№ 31/2026", issued: "2026-03-31T09:00:00+03:00", product: { en: "Poultry and its products" }, hazard: { en: "avian influenza" }, hs: ["0207"], countries: ["CN"], ...over });

describe("reading a circular by fixed rules", () => {
  beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });

  it("finds the codes it prints, in the tariff's dots, as digits, or after a word that says they are codes; not years or counts", () => {
    expect(codesIn("Imports under 0207.14 and 020713 are suspended, and items 0105, 0407 too (указание № 12/2008, 30 days).")).toEqual(["0105", "020713", "020714", "0407"]);
    expect(codesIn("Запрет ввоза товаров товарных позиций 0207 и 0407 группы 01")).toEqual(["01", "0207", "0407"]);
    // a year is no code, nor a heading the tariff hasn't
    expect(codesIn("in 2008 and 2026, and 9999.99")).toEqual([]);
  });

  it("finds the countries it names in English and Russian, a longer name before the one inside it", () => {
    expect(countriesIn("Poultry from China, Viet Nam and Papua New Guinea")).toEqual(["CN", "PG", "VN"]);
    expect(countriesIn("Запрет ввоза птицы из Китая, Индии и Бразилии")).toEqual(["BR", "CN", "IN"]);
    expect(countriesIn("Chinese goods")).toEqual([]);
  });

  it("reads a Russian notice: its codes after ТН ВЭД, its countries and goods in any case, its date, number and what it orders", () => {
    const text = "Россельхознадзор. Информационное сообщение от 12 октября 2026 г. № ФС-АС-7/12345: в связи с выявлением гриппа птиц вводятся временные ограничения на ввоз мяса птицы из Китая и Вьетнама (коды ТН ВЭД 0207, 0407).";
    expect(codesIn(text)).toEqual(["0207", "0407"]);
    expect(countriesIn(text)).toEqual(["CN", "VN"]);
    expect(goodsIn(text).map((x) => x.name.en)).toContain("Poultry and birds, their meat and eggs");
    expect(dateIn(text)).toBe("2026-10-12");
    expect(refsIn(text)[0]).toBe("ФС-АС-7/12345");
    resetEnv(); installServerEnv(); st = seed(AT);
    const r = readCircular(st, text, "fsvps-news");
    expect(r).toMatchObject({ action: "ban", ref: "ФС-АС-7/12345", issued: "2026-10-12", countries: ["CN", "VN"] });
    expect(r.hazard?.en).toBe("avian influenza");
    expect(readCircular(st, "Россельхознадзор снимает временные ограничения на ввоз мяса птицы из Китая, введенные письмом от 12.10.2026 № ФС-АС-7/12345.", "fsvps-news").action).toBe("lift");
  });

  it("finds the goods it names by the words circulars use, with the codes they stand for", () => {
    const g = goodsIn("Приостановить ввоз птицы и инкубационных яиц");
    expect(g.map((x) => x.name.en)).toEqual(["Poultry and birds, their meat and eggs"]);
    expect(g[0].codes).toContain("0207");
  });

  it("names the requirements and the open files it touches", () => {
    resetEnv(); installServerEnv(); st = seed(AT);
    const id = open(["0207141001"], "CN");
    const x = impactOf(st, "Poultry from China is barred (FCS letter)");
    expect(x.countries).toEqual(["CN"]);
    expect(x.files).toContain(id);
    expect(x.requirements).toContain("vet-certificate");
    // from another country, the file is not touched
    expect(impactOf(st, "Poultry from Brazil is barred").files).not.toContain(id);
  });
});

describe("a ban the reviewer records from a body's circular", () => {
  beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
  beforeEach(() => { resetEnv(); installServerEnv(); st = seed(AT); });

  it("is Sila's reviewer's to record, with the body's reference and codes the EAEU tariff has", () => {
    expect(() => COMMANDS.publishBan(st, importer, { body: "fts", ref: "X", issued: AT, product: { en: "p" }, hazard: { en: "h" }, hs: ["0207"], countries: [] })).toThrow();
    expect(() => ban({ ref: " " })).toThrow();
    expect(() => ban({ hs: ["9999"] })).toThrow();
  });

  it("shows on every open file with the goods from a country it names, to its parties and to customs, and goes when the body lifts it", () => {
    const hit = open(["0207141001"], "CN"), other = open(["0207141001"], "BR");
    ban();
    const c = runChecks(st, file(hit)).find((x) => x.key === "measures")!;
    expect(c.state).toBe("fail");
    expect(c.detail.en).toContain("№ 31/2026");
    expect(c.detail.en).toContain("avian influenza");
    expect(runChecks(st, file(other)).find((x) => x.key === "measures")).toBeUndefined();
    // the importer hears of it, the file's history keeps it, customs sees it once
    expect(st.notices.some((n) => n.org === "gorizont" && n.title.en.includes("№ 31/2026"))).toBe(true);
    expect(file(hit).events.some((e) => e.action.en.includes("№ 31/2026"))).toBe(true);
    const signals = signalsOf(st, file(hit)).filter((x) => x.key.startsWith("measure") || x.key === "check-measures");
    expect(signals.map((x) => x.key.startsWith("measure-"))).toEqual([true]);
    // and the importer's file leads with it, whatever else is open: it waits on the body to lift it (or cancels the file)
    const v = viewFor(st, "gorizont"), me = { ws: "trade", org: v.orgs.gorizont, person: v.people["p-sokolova"], actor: importer, admin: true, licensed: true, st: v } as unknown as Parameters<typeof planFor>[1];
    const plan = planFor(v.shipments.find((x) => x.id === hit)!, me, Date.parse(AT), { L: (x: { en: string }) => x.en, lang: "en", tx: (en: string) => en } as never);
    expect(plan).toMatchObject({ tone: "wait", title: "Imports of these goods are suspended" });
    expect(plan.body).toContain("№ 31/2026");
    COMMANDS.liftBan(st, reviewer, { body: "rsn", lifts: ["№ 31/2026"], ref: "№ 44/2026", issued: "2026-05-01T09:00:00+03:00" });
    expect(runChecks(st, file(hit)).find((x) => x.key === "measures")).toBeUndefined();
  });

  it("carries a body's measure, every consignment sampled under enhanced laboratory control, as its directive orders it", () => {
    const id = open(["0406301000"], "AE");
    ban({ body: "rsn", ref: "RSN-PM-26-044", hs: ["040630"], countries: ["AE"], action: "test", product: { en: "Processed cheese", ru: "Сыр плавленый" }, hazard: { en: "Listeria monocytogenes", ru: "Listeria monocytogenes" } });
    const m = st.measures!.find((x) => x.ref === "RSN-PM-26-044")!;
    expect(m).toMatchObject({ org: "rsn", action: "test", country: "AE", circular: {} });
    // the goods aren't barred: the file goes on, and Rosselkhoznadzor samples them on arrival
    expect(runChecks(st, file(id)).find((x) => x.key === "measures")?.state).not.toBe("fail");
    COMMANDS.liftBan(st, reviewer, { body: "rsn", lifts: ["RSN-PM-26-044"], ref: "RSN-PM-26-051", issued: "2026-11-02T09:00:00+03:00" });
    expect(st.measures!.find((x) => x.ref === "RSN-PM-26-044")!.lifted).toMatchObject({ circular: { ref: "RSN-PM-26-051" } });
  });

  it("found in a change at a source, reviews that change", () => {
    COMMANDS.regulationChanged(st, { org: "sila", person: "" }, { source: "fts-news", publisher: { en: "Federal Customs Service of Russia", ru: "ФТС России" }, title: { en: "Announcements" }, url: "https://www.customs.gov.ru/CustomAnnouncement", rules: [], added: ["№ 31/2026: poultry from China"], removed: [] });
    const change = st.regChanges![0];
    ban({ change: change.id });
    expect(change.state).toBe("measure");
    expect(change.decided?.measures?.length).toBe(1);
  });
});

describe("Sila reads a circular into the measure it orders, and its reviewer approves it or corrects it", () => {
  beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
  beforeEach(() => { resetEnv(); installServerEnv(); st = seed(AT); });
  const LETTER = "Письмо ФТС России от 31.03.2026 № 31/2026 о запрете ввоза птицы и инкубационных яиц из Китая в связи с выявлением гриппа птиц";
  const found = (added: string[], source = "fts-news") => {
    COMMANDS.regulationChanged(st, { org: "sila", person: "" }, { source, publisher: { en: "Federal Customs Service of Russia", ru: "ФТС России" }, title: { en: "Announcements" }, url: "https://www.customs.gov.ru/CustomAnnouncement", rules: [], added, removed: [] });
    return st.regChanges![0];
  };

  it("reads its number, its date and what it orders, as circulars print them", () => {
    expect(refsIn("Письмо ФТС России № 31/2026 об отмене ограничений, введенных письмом № 44/2025")).toEqual(["31/2026", "44/2025"]);
    expect(refsIn("Circular No. 12/2026; RPN-PM-26-044")).toEqual(["12/2026", "RPN-PM-26-044"]);
    expect(dateIn("от 12.10.2026")).toBe("2026-10-12");
    expect(dateIn("dated 12 October 2026")).toBe("2026-10-12");
    expect(dateIn("выпущено 5 октября 2026 г.")).toBe("2026-10-05");
    expect(dateIn("31/02/2026")).toBeUndefined();
  });

  it("a Russian letter suspending imports: the body, its number and date, the goods, the country and why", () => {
    const r = readCircular(st, LETTER, "fts-news");
    expect(r).toMatchObject({ action: "ban", body: "fts", ref: "31/2026", issued: "2026-03-31", countries: ["CN"], hazard: { en: "avian influenza" }, missing: [] });
    expect(r.hs).toContain("0207");
    expect(r.product?.en).toBe("Poultry and birds, their meat and eggs");
  });

  it("an English one sampling every consignment, naming its body, codes and country", () => {
    const r = readCircular(st, "Rosselkhoznadzor precautionary measure RSN-PM-26-044 of 12 October 2026: every consignment of processed cheese under 0406.30 from the United Arab Emirates is sampled for Listeria monocytogenes.");
    expect(r).toMatchObject({ action: "test", body: "rsn", ref: "RSN-PM-26-044", issued: "2026-10-12", hs: ["040630"], countries: ["AE"], hazard: { en: "Listeria monocytogenes" }, missing: [] });
  });

  it("a body's circulars on turmeric from India: the subheading by its own name, lead chromate as the reason (R20 on Test, D262)", () => {
    const ban = readCircular(st, "Federal Service for Veterinary and Phytosanitary Surveillance. Circular No. RSN-M-2026-044, issued 6 November 2026. Following laboratory findings of lead chromate in ground turmeric, the import of turmeric (HS 0910.30) originating in India is banned with immediate effect, until further notice.");
    expect(ban).toMatchObject({ action: "ban", body: "rsn", ref: "RSN-M-2026-044", issued: "2026-11-06", hs: ["091030"], countries: ["IN"], hazard: { en: "lead chromate" }, missing: [] });
    expect(ban.product?.ru).toBe("Турмерик (куркума)");
    const test = readCircular(st, "Federal Service for Veterinary and Phytosanitary Surveillance. Circular No. RSN-M-2026-048, issued 6 November 2026. Every consignment of turmeric (HS 0910.30) originating in India is to be sampled at the port and tested for lead chromate before release.");
    expect(test).toMatchObject({ action: "test", hazard: { en: "lead chromate" }, missing: [] });
    expect(measureText(st, { id: "m", org: "rsn", ref: test.ref!, hs: "091030", country: "IN", product: test.product!, action: "test", hazard: test.hazard!, since: AT, by: "x" }).en)
      .toBe("Every consignment of Турмерик (куркума) from India is sampled for lead chromate");
  });

  it("what it can't read it says, and a text that orders nothing proposes nothing", () => {
    expect(readCircular(st, "Запрет ввоза птицы из Китая").missing).toEqual(["body", "ref", "issued", "hazard"]);
    expect(proposes(readCircular(st, "The Authority held its annual meeting on 3 May 2026."))).toBe(false);
  });

  it("found at a source, the change carries Sila's reading; recorded as read, the audit says so, and corrected, that it was", () => {
    const c = found([LETTER]);
    expect(c.proposal).toMatchObject({ action: "ban", body: "fts", ref: "31/2026" });
    expect(st.notices[0].body.en).toContain("Sila read a measure in it.");
    const r = c.proposal!;
    COMMANDS.publishBan(st, reviewer, { body: r.body!, ref: r.ref!, issued: `${r.issued}T09:00:00+03:00`, product: r.product!, hazard: r.hazard!, hs: r.hs, countries: r.countries, action: "ban", change: c.id });
    expect(c.state).toBe("measure");
    expect(st.audit[0].what.en).toMatch(/^Recorded FTS of Russia 31\/2026: a ban on .*, as Sila read it$/);
    const d = found([LETTER.replace("№ 31/2026", "№ 32/2026")]), q = d.proposal!;
    COMMANDS.publishBan(st, reviewer, { body: q.body!, ref: q.ref!, issued: `${q.issued}T09:00:00+03:00`, product: q.product!, hazard: q.hazard!, hs: ["0207"], countries: q.countries, action: "ban", change: d.id });
    expect(st.audit[0].what.en).toMatch(/, correcting what Sila read$/);
  });

  it("a circular lifting one: Sila reads which measure it lifts, and the lift goes on record with the lifting circular, its files' importers told", () => {
    const id = open(["0207141001"], "CN");
    ban({ ref: "31/2026", body: "fts" });
    const c = found(["Письмо ФТС России от 01.05.2026 № 44/2026 о снятии ограничений, введенных письмом от 31.03.2026 № 31/2026, на ввоз птицы из Китая"]);
    expect(c.proposal).toMatchObject({ action: "lift", body: "fts", ref: "44/2026", issued: "2026-05-01", lifts: ["31/2026"], missing: [] });
    expect(() => COMMANDS.liftBan(st, reviewer, { body: "fts", lifts: ["31/2026"], ref: " ", issued: AT })).toThrow();
    expect(() => COMMANDS.liftBan(st, { org: "rsn", person: Object.values(st.people).find((p) => p.org === "rsn")!.id }, { body: "rsn", lifts: ["31/2026"], ref: "44/2026", issued: AT })).toThrow();
    COMMANDS.liftBan(st, reviewer, { body: "fts", lifts: c.proposal!.lifts!, ref: c.proposal!.ref!, issued: `${c.proposal!.issued}T09:00:00+03:00`, change: c.id });
    expect(st.measures!.find((m) => m.ref === "31/2026")!.lifted).toMatchObject({ circular: { ref: "44/2026", change: c.id } });
    expect(c.state).toBe("measure");
    expect(runChecks(st, file(id)).find((x) => x.key === "measures")).toBeUndefined();
    expect(st.notices.some((n) => n.org === "gorizont" && n.title.en.startsWith("Import ban lifted: FTS of Russia act 44/2026 · "))).toBe(true);
    expect(st.audit[0].what.en).toBe("Recorded that FTS of Russia 44/2026 lifts 31/2026, as Sila read it");
  });
});

describe("a change at a source, read by a model for the reviewer (c105)", () => {
  beforeEach(() => { resetEnv(); installServerEnv(); st = seed(AT); });
  const found = { source: "fts-news", publisher: { en: "FCS" }, title: { en: "Announcements" }, url: "https://www.customs.gov.ru/CustomAnnouncement", rules: [], added: ["Новая строка"], removed: [] };
  const system = { org: "sila", person: "" };
  const reading = { at: AT, model: "m", summary: "s", rules: [], draft: "" };

  it("closes as no change to the rules only once the reviewer confirmed or rejected the server's reading, where the server reads changes; a changed file needs none", () => {
    // (a server without a model's reading has none to wait for)
    COMMANDS.regulationChanged(st, system, found);
    COMMANDS.decideRegChange(st, reviewer, st.regChanges![0].id, "no_change", "Nothing for the rules");
    st.regulation = { every: 168, sources: [], reads: true };
    COMMANDS.regulationChanged(st, system, found);
    const id = st.regChanges![0].id;
    expect(() => COMMANDS.decideRegChange(st, reviewer, id, "no_change", "Nothing for the rules")).toThrow();
    expect(() => COMMANDS.recordRegAnalysis(st, reviewer, id, reading)).toThrow();
    expect(() => COMMANDS.reviewRegAnalysis(st, reviewer, id, true)).toThrow();
    COMMANDS.recordRegAnalysis(st, system, id, reading);
    expect(() => COMMANDS.decideRegChange(st, reviewer, id, "no_change", "Nothing for the rules")).toThrow();
    COMMANDS.reviewRegAnalysis(st, reviewer, id, false);
    COMMANDS.decideRegChange(st, reviewer, id, "no_change", "Nothing for the rules");
    expect(st.regChanges![0]).toMatchObject({ state: "no_change", analysis: { review: { ok: false, by: "p-grigorieva" } } });
    COMMANDS.regulationChanged(st, system, { ...found, added: [], file: true });
    COMMANDS.decideRegChange(st, reviewer, st.regChanges![0].id, "no_change", "Nothing for the rules");
  });
});
