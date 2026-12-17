import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { FORM } from "./form";
import { dutySaid, sheetDuty, sheetVatOf } from "@core/filing";
import { factsCard } from "@core/facts-card";
import { customsCardWords } from "@core/file-words";
import { isClosed, runChecks } from "@core/engine";
import { stepsOf } from "@core/process";
import { planFor } from "@core/plan";
import { ownFilePage } from "@core/own-page";
import { pageOpens } from "@core/page-opens";
import { journeySteps } from "@core/journey";
import { guideSteps } from "@core/file-page";
import { viewFor } from "@core/view";
import { vatRateOn } from "@core/payments";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import { setRates } from "@core/tariff";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { withProducts } from "./products";

// Goods of the Union from another member state (QA CW-06, RC-05): they move to Russia without a customs declaration and
// without duty (Договор о ЕАЭС ст. 25 п. 1 пп. 5, ст. 28 п. 3), so no broker and no ДТ; the importer files its
// заявление о ввозе товаров и уплате косвенных налогов with the tax authority and pays the import VAT there, by the 20th
// of the month after it takes the goods on its books (приложение № 18, пп. 13, 14, 19, 20), and reports the receipt to
// customs on the statistical form (ПП РФ № 891). Goods made outside the Union and released for domestic consumption in a
// member state are goods of the Union (ТК ЕАЭС ст. 134): nobody is asked whether they were, the file's data say it, and the
// ДТ of that country, once read, can show otherwise (В-46). Armenia's goods by road go through Georgia, under transit.

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" };
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const actor = (org: string) => ({ org, person: Object.values(st.people).find((p) => p.org === org && !p.left && st.people[p.id])!.id });
const pdf = (n: string) => ({ name: `${n}.pdf`, size: 1000, sha256: n.split("").map((c) => c.charCodeAt(0).toString(16)).join("").padEnd(64, "0").slice(0, 64) });
const row = (id: string, t: string) => file(id).checklist.find((i) => i.type === t && !i.question);
const send = (id: string, t: string, fields: Record<string, unknown>) =>
  FORM.submitDocument(st, actor(row(id, t)!.owner), id, row(id, t)!.key, pdf(`${t}-${id}`), "link", undefined, fields as never);
const knit = (origin: string) => ({ desc: { en: "Cotton knitted T-shirts" }, hs: "6109100000", qty: 1000, unit: "pce", unitPrice: 10, value: 10000, netKg: 200, grossKg: 220, packages: 20, origin });
const W = { L: (x: { en: string }) => x.en, tx: (en: string) => en, lang: "en" } as never;
/** Knitwear by rail to Moscow, made in `country` and shipped from `from`. */
const open = (country: string, from?: string, more: Record<string, unknown> = {}) => COMMANDS.createShipment(st, imp, withProducts({ mode: "rail", country, ...(from ? { from } : {}), post: "moscow_rail",
  exporter: "ningbo", currency: "USD", incoterm: "CPT Moscow", codes: ["6109100000"], share: false, payment: "open", etd: "2026-10-05", eta: "2026-10-15", ...more }) as never) as string;
function planOf(org: string, id: string) {
  const v = viewFor(st, org), s = v.shipments.find((x) => x.id === id)!, o = v.orgs[org], p = Object.values(v.people).find((x) => x.org === org)!;
  const me = { ws: "trade", org: o, person: p, actor: { org, person: p.id }, admin: true, licensed: true, st: v } as unknown as Parameters<typeof planFor>[1];
  return planFor(s, me, Date.parse(AT), W);
}
const steps = (id: string) => stepsOf(file(id), Date.parse(AT)).map((x) => x.key);

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, sandbox: true, now: () => Date.parse(AT) }); st = seed(AT); setRates({ USD: 80 }, { date: "2026-10-01", source: "Bank of Russia" }); });

describe("goods of the Union from another member state", () => {
  it("ask no broker and no declaration: the заявление о ввозе to the tax authority instead, the importer's", () => {
    const id = open("KZ");
    const types = file(id).checklist.map((i) => i.type);
    expect(types).not.toContain("MANDATE");
    expect(row(id, "TAXAPP")?.owner).toBe("gorizont");
    // (no step of the declaration: the tax step, with the contract the tax authority takes with the заявление)
    expect(steps(id)).not.toContain("declaration");
    expect(steps(id)).not.toContain("papers");
    expect(stepsOf(file(id), Date.parse(AT)).find((x) => x.key === "taxes")?.items.map((i) => i.type).sort()).toEqual(["CONTRACT", "STATFORM", "TAXAPP"]);
    // (and nothing asks the importer to choose a broker)
    expect(factsCard(st, file(id), "gorizont", imp).broker).toBeUndefined();
    expect(JSON.stringify(planOf("gorizont", id))).not.toMatch(/broker|customs declaration/i);
    // (nor can one be given the file)
    expect(() => open("KZ", undefined, { broker: "tpartner" })).toThrow(expect.objectContaining({ code: "union_no_broker" }));
    // (no customs value: no freight invoice nor the buyer's insurance for it, and nothing due before a declaration, PS-02)
    const fca = open("KZ", undefined, { incoterm: "FCA Almaty" });
    expect(file(fca).checklist.map((i) => i.type)).not.toContain("FREIGHT");
    expect(file(fca).checklist.map((i) => i.rule)).not.toContain("T-INSBUYER");
    expect(file(fca).checklist.filter((i) => i.due === "before_declaration")).toEqual([]);
  });

  it("cross no customs border: no post, though any other file needs one", () => {
    // (the post the importer sent is dropped: a truck from Kazakhstan isn't received at the border with China)
    for (const more of [{ post: undefined }, { mode: "land", post: "kani_kurgan" }]) expect(file(open("KZ", undefined, more)).post).toBe("");
    expect(() => open("CN", undefined, { post: undefined })).toThrow(expect.objectContaining({ code: "no_post" }));
    // (every party's view of it still reads: the arrival is the home country)
    const id = open("KZ", undefined, { post: undefined });
    expect(factsCard(st, file(id), "gorizont", imp).arrives?.value.en).toMatch(/Russia$/);
    expect(() => planOf("gorizont", id)).not.toThrow();
    expect(customsCardWords(st, file(id), { canShare: false, now: Date.now() }).post.en).toBe("Customs");
  });

  it("pay no duty; the import VAT on the price, to the tax authority", () => {
    const id = open("KZ");
    send(id, "INV", { number: "KZ-1", date: "2026-10-02", currency: "USD", incoterm: "CPT Moscow", packages: 20, grossKg: 220, lines: [knit("KZ")] });
    const est = sheetDuty(st, file(id));
    expect(est.rub).toBe(0);
    // USD 10,000 at 80: the price, no carriage added (приложение № 18, п. 14)
    expect(est.each.map((x) => x.valueRub)).toEqual([800000]);
    expect(sheetVatOf(st, file(id))?.rub).toBe(800000 * vatRateOn("6109100000"));
    const said = dutySaid(st, file(id), W)!;
    expect(said).toMatch(/^None/);
    expect(said).toMatch(/tax authority/);
    expect(said).toMatch(/20th of the month/);
    expect(factsCard(st, file(id), "gorizont", imp).duty?.en).toBe(said);
  });

  it("show on its screens no customs side (no duty, declaration or customs switch), and end with the indirect taxes", () => {
    const id = open("KZ"), blocks = (i: string) => ownFilePage(st, file(i), "gorizont", imp, undefined, Date.parse(AT), "trade").customs;
    expect(blocks(id)).toEqual([]);
    expect(pageOpens(st, file(id), "gorizont", imp).some((b) => b.id === "the customs card")).toBe(false);
    const bar = () => journeySteps(st, file(id), Date.parse(AT)).at(-1)!;
    expect(bar().label.en).toBe("Indirect taxes");
    // (the step list on the page, from the act table: the tax step, no broker's and no declaration's)
    const guide = (i: string) => guideSteps(st, file(i), "gorizont", Date.parse(AT));
    expect(guide(id).map((x) => x.key)).toContain("taxes");
    expect(guide(id).map((x) => x.key)).not.toContain("papers");
    expect(guide(id).map((x) => x.key)).not.toContain("declaration");
    expect(guide(id).find((x) => x.key === "taxes")?.items.map((i) => i.type).sort()).toEqual(["CONTRACT", "STATFORM", "TAXAPP"]);
    expect(bar().done).toBe(false);
    send(id, "TAXAPP", { number: "1", date: "2026-10-01" });
    expect(bar().done).toBe(false);
    send(id, "STATFORM", { number: "2", date: "2026-10-02" });
    expect(bar().done).toBe(true);
    // (foreign goods keep all three)
    const de = open("DE", "KZ", { freeZone: true });
    expect(blocks(de).find((b) => b.id === "the declaration")?.shown).toBe(true);
    expect(blocks(de).find((b) => b.id === "customs")?.shown).toBe(true);
    expect(pageOpens(st, file(de), "gorizont", imp).some((b) => b.id === "the customs card")).toBe(true);
    expect(journeySteps(st, file(de), Date.parse(AT)).at(-1)!.label.en).toBe("Declaration");
    expect(guide(de).map((x) => x.key)).toEqual(expect.arrayContaining(["papers", "declaration"]));
  });

  it("are done once the заявление and the statistical form are in (A8-04)", () => {
    const id = open("KZ");
    expect(isClosed(file(id))).toBe(false);
    send(id, "TAXAPP", { number: "1", date: "2026-10-01" });
    expect(isClosed(file(id)), "the statistical form of ПП № 891 is still owed").toBe(false);
    expect(row(id, "STATFORM")?.owner).toBe("gorizont");
    send(id, "STATFORM", { number: "2", date: "2026-10-02" });
    expect(isClosed(file(id))).toBe(true);
    // (as every party sees it: the supplier too)
    expect(isClosed(viewFor(st, "ningbo").shipments.find((x) => x.id === id)!)).toBe(true);
  });
});

describe("goods of the Union through a country outside it (A8-05)", () => {
  it("Armenia's by road come through Georgia: they keep the crossing and ask the transit declaration, and are still goods of the Union", () => {
    const id = open("AM", undefined, { mode: "land", post: "verkhny_lars", incoterm: "DAP Vladikavkaz", codes: ["2208201200"] });
    expect(file(id).post).toBe("verkhny_lars");
    expect(file(id).checklist.map((i) => i.type)).toEqual(expect.arrayContaining(["ENTRYDECL", "TAXAPP", "STATFORM"]));
    expect(file(id).checklist.map((i) => i.type)).not.toContain("MANDATE");
    expect(row(id, "ENTRYDECL")?.rule).toBe("M-TRANSIT-UNION");
    // (no crossing named: the file can't open, as any other crossing's)
    expect(() => open("AM", undefined, { mode: "land", post: undefined, incoterm: "DAP Vladikavkaz" })).toThrow(expect.objectContaining({ code: "no_post" }));
    // (Kazakhstan's by road touch no third country: no crossing, no transit declaration)
    expect(file(open("KZ", undefined, { mode: "land", post: "kani_kurgan" })).checklist.map((i) => i.type)).not.toContain("ENTRYDECL");
  });
});

describe("goods made outside the Union, shipped from a member state (В-46, A8-06)", () => {
  let k = 0;
  const released = (id: string, procedure: string) => send(id, "RELDECL", { number: `50508010/011026/00123${k++}`, date: "2026-09-28", issuedIn: "KZ", procedure });

  it("are goods of the Union, with no question asked: the ДТ of the country of dispatch is asked, and the заявление and the statistical form", () => {
    const id = open("DE", "KZ");
    const types = file(id).checklist.map((i) => i.type);
    expect(types).not.toContain("MANDATE");
    expect(types).toEqual(expect.arrayContaining(["TAXAPP", "STATFORM", "RELDECL"]));
    expect(row(id, "RELDECL")).toMatchObject({ owner: "ningbo", due: "before_shipping" });
    expect(steps(id)).not.toContain("declaration");
    // (Kazakhstan's own goods need no ДТ of release)
    expect(file(open("KZ")).checklist.map((i) => i.type)).not.toContain("RELDECL");
    // (the ДТ shows release for domestic consumption: they stay goods of the Union)
    released(id, "ИМ40");
    expect(file(id).checklist.map((i) => i.type)).not.toContain("MANDATE");
    expect(file(id).origin.unreleased).toBeUndefined();
  });

  it("go back to customs where the ДТ shows a customs warehouse, and the importer is told; out of a free zone they were never released", () => {
    const id = open("DE", "KZ");
    released(id, "70");
    expect(file(id).origin.unreleased).toBe(true);
    expect(file(id).checklist.map((i) => i.type)).toContain("MANDATE");
    expect(row(id, "TAXAPP")).toBeUndefined();
    expect(row(id, "STATFORM")).toBeUndefined();
    expect(steps(id)).toContain("declaration");
    expect(st.notices.some((x) => x.org === "gorizont" && /not released/i.test(JSON.stringify(x)))).toBe(true);
    // (a ДТ corrected to release for domestic consumption brings it back, however its procedure is written)
    for (const written of ["40", "ИМ 40 ЭД", "40 00 000", "4000000"]) {
      released(id, "70");
      expect(file(id).origin.unreleased, written).toBe(true);
      released(id, written);
      expect(file(id).origin.unreleased, written).toBeUndefined();
    }
    expect(row(id, "TAXAPP")).toBeDefined();
    const zone = open("DE", "KZ", { freeZone: true });
    expect(file(zone).checklist.map((i) => i.type)).toContain("MANDATE");
    expect(row(zone, "TAXAPP")).toBeUndefined();
    expect(steps(zone)).toContain("declaration");
  });

  it("take no broker from the importer while they are goods of the Union; a broker opening one for its client runs it with no declaration", () => {
    expect(() => open("DE", "KZ", { broker: "tpartner" })).toThrow(expect.objectContaining({ code: "union_no_broker" }));
    expect(() => open("CN", "KZ", { broker: "tpartner" })).toThrow(expect.objectContaining({ code: "union_no_broker" }));
    expect(() => open("CN", "KZ", { broker: "tpartner", freeZone: true })).not.toThrow();
    // (the broker opens it for its client, under its appointment in force: the owner, 17 December)
    const brk = { org: "tpartner", person: "p-orlov" };
    const id = COMMANDS.createShipment(st, brk, withProducts({ mode: "rail", country: "KZ", post: "moscow_rail", importer: "gorizont", exporter: "ningbo", currency: "USD", incoterm: "CPT Moscow",
      codes: ["6109100000"], share: false, payment: "open", etd: "2026-10-05", eta: "2026-10-15" }) as never) as string;
    expect(file(id)).toMatchObject({ importer: "gorizont", broker: "tpartner", createdBy: "tpartner" });
    expect(steps(id)).not.toContain("declaration");
    expect(steps(id)).toContain("taxes");
    expect(row(id, "TAXAPP")?.owner).toBe("gorizont");
    expect(JSON.stringify(planOf("gorizont", id))).not.toMatch(/customs declaration/i);
  });

  it("are asked their post once they are foreign: flagged until the importer names one", () => {
    const id = open("DE", "KZ");
    released(id, "70");
    // (it has no customs post, which customs files need: flagged until the importer names one)
    const named = () => runChecks(st, file(id)).find((c) => c.key === "post")?.state;
    expect(file(id).post).toBe("");
    expect(named()).toBe("fail");
    COMMANDS.setCarriage(st, imp, id, { post: "moscow_rail" });
    expect(file(id).post).toBe("moscow_rail");
    expect(named()).toBeUndefined();
  });
});
