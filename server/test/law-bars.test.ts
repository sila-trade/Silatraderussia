import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { docOf, factsOf, plainError, runChecks, stage } from "@core/engine";
import { EMBARGO_TO, UNFRIENDLY_COUNTRIES } from "@core/regulation/lists";
import fs from "node:fs";
import path from "node:path";
import { planFor } from "@core/plan";
import { signalsOf } from "@core/signals";
import { askedBrief, viewFor } from "@core/view";
import { briefCard, requestsPage } from "@core/requests-card";
import { resetEnv, setEnv } from "@core/env";
import { meets } from "@core/regulation";
import { seed } from "@core/seed";
import type { Doc, Measure, State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { withProducts } from "./products";

// What Russia's and the EAEU's law bars on a file's goods: the bans and restrictions of the EAEU's single list
// (Решение Коллегии ЕЭК № 30), which name their goods mostly as part of a code and so stand on the file as conditions
// the body applies; the food embargo on the origins Постановление Правительства № 778 names; and a body's own ban on
// the goods, from its directive, which bars them as they stand. Every party sees them from the file's codes.

const AT = "2026-10-01T09:00:00.000Z";
const importer = { org: "gorizont", person: "p-sokolova" };
let st: State;
const open = (codes: string[], country = "CN") => COMMANDS.createShipment(st, importer, withProducts({ mode: "sea", country, post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CFR Saint Petersburg", payment: "open", billKind: "swb", share: true, codes })) as string;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const check = (id: string, key: string) => runChecks(st, file(id)).find((c) => c.key === key);

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); installServerEnv(); setEnv({ now: () => Date.parse(AT) }); st = seed(AT); });

describe("the bans and restrictions of the EAEU's single list", () => {
  it("stand on the file as a condition, with the decision that sets them, from the file's codes", () => {
    // carbon tetrachloride: an ozone-depleting substance the list names by its own line (section 1.1)
    const c = check(open(["2903140000"], "DE"), "conditions")!;
    expect(c.state).toBe("warn");
    expect(c.detail.ru).toContain("Решение Коллегии ЕЭК № 30");
    // with the list's qualifier: the goods of the code it means, not every one (RG-06)
    expect(c.detail.ru).toContain("Запрет касается только товаров, названных в разделах единого перечня.");
    // each condition on a line of its own, not run into one paragraph (M1210 D-01)
    expect((c.detail.ru ?? "").split("\n").every((l) => l.startsWith("• "))).toBe(true);
    // goods no bar or condition touches carry no such check (fans; LED lamps carry the marking's, manual run 10); nor goods
    // the bans name only in part (hatching eggs: the waste of them; their condition is the establishments' register alone)
    expect(check(open(["8414510000"]), "conditions")).toBeUndefined();
    expect(check(open(["0407110000"]), "conditions")?.detail.ru).not.toMatch(/№ 30/);
  });
});

describe("the food embargo", () => {
  it("bars a line by its code and its own origin: the file opens, the origin check fails and says so, never holding the signing, to the decree's day and past it", () => {
    // Dutch Emmental: the file opens (Sila doesn't refuse the work), its origin check bars it, naming the decree and its
    // day, and the signing is never held on it (the owner, 6 December: «мы не блокируем никаких ввозов»)
    const nl = open(["0406901300"], "NL");
    const c = check(nl, "origin")!;
    expect([c.state, plainError(c), !!check(nl, "conditions")?.detail.ru?.includes("№ 778")]).toEqual(["fail", false, false]);
    expect(c.detail.ru).toMatch(/Постановление Правительства № 778/);
    expect(c.detail.ru).not.toMatch(/продление не сверено/);
    // no document states the origin yet: the importer entered it, so correcting the file lifts it, not a supplier's document
    expect(c.bars?.ru).toMatch(/исправление ошибочно указанной в досье страны происхождения/);
    // an invoice in that states a permitted origin, the file's own line the barred one: still the file to correct; the
    // invoice stating the barred origin: the supplier's corrected document
    const s0 = file(nl), inv = { id: "inv-nl", type: "INV", number: "X-1", issuer: s0.exporter, submittedBy: s0.exporter, person: "", at: AT, version: 1, fingerprint: "", source: "link", date: AT,
      lines: [{ ...s0.lines[0]!, origin: "TR" }] } as unknown as Doc;
    st.docs[inv.id] = inv;
    s0.checklist.find((i) => i.type === "INV")!.doc = inv.id;
    expect(docOf(st, s0, "INV")?.id).toBe(inv.id);
    expect(check(nl, "origin")?.bars?.ru).toMatch(/в досье страны происхождения/);
    inv.lines![0]!.origin = "NL";
    expect(check(nl, "origin")?.bars?.ru).toMatch(/исправленный поставщиком документ/);
    // a line's own origin decides, not the file's country: a Chinese file with a Dutch cheese line, and a German file of fans
    // with Swiss cheese
    const cn = open(["0406901300", "8414510000"], "CN");
    file(cn).lines[0]!.origin = "NL";
    expect(check(cn, "origin")?.state).toBe("fail");
    const de = open(["8414510000", "0406901300"], "DE");
    file(de).lines[1]!.origin = "CH";
    expect(check(de, "origin")?.state).not.toBe("fail");
    expect(check(open(["0201300004"], "BR"), "origin")?.state).not.toBe("fail");
    // arriving after the old end, 31 December 2026, still barred; past the decree's day, still barred, the extension unchecked
    file(nl).eta = "2027-01-20T09:00:00.000Z";
    expect(check(nl, "origin")?.state).toBe("fail");
    file(nl).eta = "2029-02-01T09:00:00.000Z";
    expect(check(nl, "origin")?.detail.ru).toMatch(/продление не сверено/);
    // the day is the decree's, as the corpus holds its wording
    const law = JSON.parse(fs.readFileSync(path.join(__dirname, "../../web/public/law/ru-pp-778-2014.json"), "utf8")) as { provisions: { id: string; text: { ru: string } }[] };
    const d1 = law.provisions.find((p) => p.id === "D1")!.text.ru;
    expect(d1).toContain(`по ${new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(EMBARGO_TO))}`);
  });
});

describe("a payment through the banks of a country on Распоряжение № 430-р", () => {
  it("is the banks' to make: the file says the sanctions risk, as a warning, and bars nothing (CW-08)", () => {
    // a letter of credit with a German supplier: its bank is in a country on the list; a Chinese one's isn't
    const de = open(["8414510000"], "DE");
    Object.assign(file(de), { payment: "lc", exporter: "hansa" });
    const c = check(de, "banks")!;
    expect([c.state, c.detail.ru]).toEqual(["warn", expect.stringMatching(/Германия.*Распоряжени.* № 430-р/)]);
    expect(check(open(["8414510000"]), "banks")).toBeUndefined();
    Object.assign(file(de), { payment: "open" });
    expect(check(de, "banks")).toBeUndefined();
    // the list is the order's, as the corpus holds it
    const law = JSON.parse(fs.readFileSync(path.join(__dirname, "../../web/public/law/ru-rp-430-2022.json"), "utf8")) as { provisions: { id: string; text: { ru: string } }[] };
    const a1 = law.provisions.find((p) => p.id === "A1")!.text.ru;
    for (const name of ["Австралия", "Великобритания", "Государства - члены Европейского союза", "Республика Корея", "Сингапур", "Соединенные Штаты Америки", "Тайвань (Китай)", "Япония"]) expect(a1).toContain(name);
    expect(UNFRIENDLY_COUNTRIES).toEqual(expect.arrayContaining(["AU", "GB", "DE", "KR", "SG", "US", "TW", "JP", "CH", "UA"]));
    expect(UNFRIENDLY_COUNTRIES).not.toContain("CN");
  });
});

describe("the places UN/LOCODE lists under Ukraine that Russia's law holds its own", () => {
  it("send no import: Crimea, the Donetsk and the Luhansk People's Republics, the Zaporozhye and the Kherson regions are Russia's subjects (RC-13)", () => {
    const from = (locode: string) => () => COMMANDS.createShipment(st, importer, withProducts({ mode: "land", country: "UA", locode, post: "verkhny_lars", exporter: "ningbo", currency: "USD", incoterm: "DAP Vladikavkaz", payment: "open", share: true, codes: ["8414510000"] }));
    // Simferopol, Donetsk, Mariupol, Lugansk, which UN/LOCODE lists without its region, Melitopol and Skadovsk
    for (const code of ["UASIP", "UADOK", "UAMPW", "UAVSG", "UAZZO", "UASKD"]) expect(from(code), code).toThrow(expect.objectContaining({ code: "not_import" }));
    expect(from("UAODS")).not.toThrow(expect.objectContaining({ code: "not_import" }));
    // the subjects as the corpus' official text lists them
    const law = JSON.parse(fs.readFileSync(path.join(__dirname, "../../web/public/law/ru-msh-862-2022.json"), "utf8")) as { provisions: { id: string; text: { ru: string } }[] };
    const a = law.provisions.find((p) => p.id === "A3-37")!.text.ru;
    for (const name of ["Республика Крым", "Севастополь", "Донецкая Народная Республика", "Луганская Народная Республика", "Запорожская область", "Херсонская область"]) expect(a).toContain(name);
  });
});

describe("the triggers on the goods' country and the day an instrument comes into force", () => {
  it("read the file's country of origin and the day the goods arrive", () => {
    expect(meets({ country: ["CN", "VN"] }, undefined, { origin: "CN" })).toBe(true);
    expect(meets({ country: ["CN"] }, undefined, { origin: "DE" })).toBe(false);
    expect(meets({ country: ["CN"] }, undefined, {})).toBeUndefined();
    expect(meets({ from: "2027-01-01" }, undefined, { on: "2026-12-31" })).toBe(false);
    expect(meets({ from: "2027-01-01" }, undefined, { on: "2027-01-01" })).toBe(true);
  });

  it("read the country the goods are dispatched from, and the one a road crossing's neighbour puts on their way (QA4)", () => {
    expect(meets({ dispatched: ["UA"] }, undefined, { from: "UA" })).toBe(true);
    expect(meets({ dispatched: ["UA"] }, undefined, { from: "PL" })).toBe(false);
    expect(meets({ dispatched: ["UA"] }, undefined, {})).toBeUndefined();
    expect(meets({ through: ["GE"] }, undefined, { through: ["GE"] })).toBe(true);
    expect(meets({ through: ["GE"] }, undefined, { through: [] })).toBe(false);
    expect(meets({ through: ["GE"] }, undefined, {})).toBeUndefined();
    // Turkish goods by road through Verkhny Lars cross Georgia; Georgia's own don't cross a third country; by sea, none
    expect(factsOf({ mode: "land", origin: { country: "TR" }, post: "verkhny_lars" })).toMatchObject({ from: "TR", through: ["GE"] });
    expect(factsOf({ mode: "land", origin: { country: "TR", from: "GE" }, post: "verkhny_lars" })).toMatchObject({ from: "GE", through: [] });
    expect(factsOf({ mode: "sea", origin: { country: "TR" }, post: "spb" }).through).toEqual([]);
    expect(factsOf({ mode: "land", origin: { country: "TR" } }).through).toBeUndefined();
  });
});

describe("the goods of Ukraine's origin or dispatch Government Decree 1716-83 bans (QA4)", () => {
  it("bars the list's line by its code and the goods' origin or dispatch, never held; its named rows stand as a condition; its exceptions don't", () => {
    const at = (codes: string[], country: string, from?: string) => COMMANDS.createShipment(st, importer, withProducts({ mode: "sea", country, ...(from ? { from } : {}), post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CFR Saint Petersburg", payment: "open", billKind: "swb", share: true, codes })) as string;
    // chocolate of Ukraine's origin, and of Poland's dispatched from Ukraine: barred, naming the decree
    for (const id of [at(["1806321000"], "UA"), at(["1806321000"], "PL", "UA")]) {
      const c = check(id, "origin")!;
      expect([c.state, plainError(c)], id).toEqual(["fail", false]);
      expect(c.detail.ru).toMatch(/Постановление Правительства № 1716-83/);
    }
    // Polish chocolate from Poland, and the decree's exception (sausages of 1602100099) from Ukraine: no bar
    expect(check(at(["1806321000"], "PL"), "origin")?.state).not.toBe("fail");
    expect(check(at(["1602100099"], "UA"), "origin")?.detail.ru ?? "").not.toMatch(/1716-83/);
    // a row naming its goods besides the code (plastic articles of 3926): a condition customs applies
    const named = at(["3926909200"], "UA");
    expect(check(named, "origin")?.state).not.toBe("fail");
    expect(check(named, "conditions")).toMatchObject({ state: "warn", detail: { ru: expect.stringMatching(/Постановление Правительства № 1716-83/) } });
  });
});

describe("the goods Russia's decrees bar buying from the DPRK, whatever their origin (QA RC-04)", () => {
  it("bars coal and arms of the DPRK's origin or dispatch by their code, never held; copper stands as a condition; seafood isn't barred", () => {
    const at = (codes: string[], country: string, from?: string) => COMMANDS.createShipment(st, importer, withProducts({ mode: "sea", country, ...(from ? { from } : {}), post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CFR Saint Petersburg", payment: "open", billKind: "swb", share: true, codes })) as string;
    // coal of the DPRK's origin, and of China's dispatched from the DPRK: barred, naming the decree
    for (const id of [at(["2701121000"], "KP"), at(["2701121000"], "CN", "KP")]) {
      const c = check(id, "origin")!;
      expect([c.state, plainError(c)], id).toEqual(["fail", false]);
      expect(c.detail.ru).toMatch(/Указ Президента № 729/);
    }
    // China's coal from China: no bar
    expect(check(at(["2701121000"], "CN"), "origin")?.state).not.toBe("fail");
    // refined copper, which the decree names without a code: a condition customs applies
    const copper = at(["7403110000"], "KP");
    expect(check(copper, "origin")?.state).not.toBe("fail");
    expect(check(copper, "conditions")).toMatchObject({ state: "warn", detail: { ru: expect.stringMatching(/Указ Президента № 484/) } });
    // seafood: resolution 2371 has no decree of Russia's, so the DPRK's fish isn't barred here
    expect(check(at(["0303891010"], "KP"), "origin")?.detail.ru ?? "").not.toMatch(/Указ Президента № (729|484)/);
    // a hunting rifle from the DPRK: arms of every kind, barred by Decree 665 п. 1 «б» as Decree 729 extends it; from
    // China, no bar
    const rifle = check(at(["9303201000"], "KP"), "origin")!;
    expect([rifle.state, plainError(rifle)]).toEqual(["fail", false]);
    expect(rifle.detail.ru).toMatch(/Указ Президента № 665/);
    expect(check(at(["9303201000"], "CN"), "origin")?.detail.ru ?? "").not.toMatch(/Указ Президента № 665/);
  });
});

describe("Rosselkhoznadzor's measures on a country's goods, and its register of establishments (QA4, CA-06)", () => {
  it("bars Japan's fish by code and origin; stands the unfriendly states' goods under veterinary control as a condition from 7 October 2026; the register for every one", () => {
    const fish = open(["0303110000"], "JP");
    file(fish).eta = "2026-11-10T09:00:00.000Z";
    expect(check(fish, "origin")).toMatchObject({ state: "fail", detail: { ru: expect.stringMatching(/ФС-КС-7\/24946/) } });
    const beef = open(["0201100001"], "JP");
    file(beef).eta = "2026-11-10T09:00:00.000Z";
    expect(check(beef, "origin")?.state).not.toBe("fail");
    const c = check(beef, "conditions")!;
    expect(c.state).toBe("warn");
    expect(c.detail.ru).toMatch(/ФС-РМ-7\/19420/);
    expect(c.detail.ru).toMatch(/Реестр организаций и лиц/);
    // before the day, only the register
    file(beef).eta = "2026-10-06T09:00:00.000Z";
    expect(check(beef, "conditions")?.detail.ru).not.toMatch(/19420/);
    // Chinese beef: the register, no measure
    const cn = open(["0201100001"], "CN");
    expect(check(cn, "conditions")?.detail.ru).toMatch(/Реестр организаций и лиц/);
    expect(check(cn, "conditions")?.detail.ru).not.toMatch(/19420/);
  });
});

describe("a bar on the goods is the check's to say: every reader takes it from there (the owner, 9 Nov)", () => {
  const words = { L: (b: { en: string }) => b.en, lang: "en" as const, tx: (en: string) => en };
  const planOf = (org: string, id: string) => {
    const v = viewFor(st, org), s = v.shipments.find((x) => x.id === id)!, o = v.orgs[org], p = Object.values(v.people).find((x) => x.org === org)!;
    const me = { ws: o.kind === "broker" ? "broker" : "trade", org: o, person: p, actor: { org, person: p.id }, admin: true, licensed: true, st: v } as unknown as Parameters<typeof planFor>[1];
    return planFor(s, me, Date.now(), words as never);
  };
  /** Rosselkhoznadzor's directive suspending beef from Brazil */
  const ban: Measure = { id: "M-BR", org: "rsn", ref: "RSN-M-26-077", hs: "0201", country: "BR", product: { en: "Beef", ru: "Говядина" }, action: "ban",
    hazard: { en: "Foot-and-mouth disease reported", ru: "Сообщение о ящуре" }, since: AT, by: "p-belova" };

  it("a body's ban leads the importer's file, with what lifts it: only the body that imposed it", () => {
    st.measures = [ban];
    const id = open(["0201300004"], "BR");
    const c = runChecks(st, file(id)).find((x) => x.key === "measures")!;
    expect(c.state).toBe("fail");
    expect(c.bars?.en).toBe("Only the body that imposed it can lift it.");
    expect(c.detail.ru).toMatch(/RSN-M-26-077: ввоз товаров «Говядина» .* приостановлен/);
    file(id).checks = runChecks(st, file(id));
    const p = planOf("gorizont", id);
    expect(p.title).toBe("Imports of these goods are suspended");
  });

  it("customs weighs it high, from the start, measure by measure, with the body that decided it", () => {
    st.measures = [ban];
    const id = open(["0201300004"], "BR");
    file(id).checks = runChecks(st, file(id));
    const sig = signalsOf(st, file(id)).find((x) => x.key === "measure-M-BR")!;
    expect(sig.level).toBe("high");
    expect(sig.text.en).toContain("RSN-M-26-077");
  });

  it("an embargo bar on the origin shows on the broker's view of its client's file as it does on the importer's", () => {
    const id = COMMANDS.createShipment(st, importer, withProducts({ mode: "sea", country: "NL", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CFR Saint Petersburg", payment: "open", billKind: "swb", share: true, broker: "tpartner", codes: ["0406901300"] }) as never) as string;
    file(id).checks = runChecks(st, file(id));
    // asked of the broker, not yet answered: «Запросы» says it
    const asked = requestsPage(viewFor(st, "tpartner"), "tpartner").find((b) => b.id === "shipments asked")?.rows?.find((r) => r.key === id);
    expect(asked?.line?.ru).toMatch(/Постановление Правительства № 778/);
    expect(briefCard(viewFor(st, "tpartner"), askedBrief(st, file(id)), Date.parse(AT)).rows.map((r) => r.label.en)).toContain("Bar on the goods");
    if (file(id).awaitingBroker) COMMANDS.acceptShipment(st, { org: "tpartner", person: "p-orlov" }, id);
    expect(planOf("gorizont", id).title).toBe(planOf("tpartner", id).title);
    const seen = (org: string) => viewFor(st, org).shipments.find((x) => x.id === id)!;
    expect(seen("tpartner").checks.map((c) => [c.key, c.state])).toEqual(seen("gorizont").checks.map((c) => [c.key, c.state]));
    expect(stage(seen("tpartner"))).toBe(stage(seen("gorizont")));
  });

  it("goods of an origin the ban doesn't name carry no bar and lead nothing", () => {
    st.measures = [ban];
    const id = open(["0201300004"], "AR");
    expect(runChecks(st, file(id)).find((x) => x.key === "measures")).toBeUndefined();
    expect(planOf("gorizont", id).title).not.toBe("Imports of these goods are suspended");
  });
});
