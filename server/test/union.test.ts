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

// Goods of the Union from another member state (QA CW-06, RC-05): they move to Russia without a customs declaration and
// without duty (Договор о ЕАЭС ст. 25 п. 1 пп. 5, ст. 28 п. 3), so no broker and no ДТ; the importer files its
// заявление о ввозе товаров и уплате косвенных налогов with the tax authority and pays the import VAT there, by the 20th
// of the month after it takes the goods on its books (приложение № 18, пп. 13, 14, 19, 20). Foreign goods shipped from a
// member state are imported as any foreign goods.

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
const open = (country: string, from?: string, more: Record<string, unknown> = {}) => COMMANDS.createShipment(st, imp, { mode: "rail", country, ...(from ? { from } : {}), post: "moscow_rail",
  exporter: "ningbo", currency: "USD", incoterm: "CPT Moscow", codes: ["6109100000"], share: false, payment: "open", etd: "2026-10-05", eta: "2026-10-15", ...more } as never) as string;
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
    expect(stepsOf(file(id), Date.parse(AT)).find((x) => x.key === "taxes")?.items.map((i) => i.type).sort()).toEqual(["CONTRACT", "TAXAPP"]);
    // (and nothing asks the importer to choose a broker)
    expect(factsCard(st, file(id), "gorizont", imp).broker).toBeUndefined();
    expect(JSON.stringify(planOf("gorizont", id))).not.toMatch(/broker|customs declaration/i);
    // (nor can one be given the file)
    expect(() => open("KZ", undefined, { broker: "tpartner" })).toThrow(expect.objectContaining({ code: "union_no_broker" }));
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

  it("show on its screens no declaration and no customs switch, and end with the indirect taxes", () => {
    const id = open("KZ"), blocks = (i: string) => ownFilePage(st, file(i), "gorizont", imp, undefined, Date.parse(AT), "trade").customs;
    expect(blocks(id).find((b) => b.id === "the declaration")?.shown).toBe(false);
    expect(blocks(id).find((b) => b.id === "customs")?.shown).toBe(false);
    expect(pageOpens(st, file(id), "gorizont", imp).some((b) => b.id === "the customs card")).toBe(false);
    const bar = () => journeySteps(st, file(id), Date.parse(AT)).at(-1)!;
    expect(bar().label.en).toBe("Indirect taxes");
    // (the step list on the page, from the act table: the tax step, no broker's and no declaration's)
    const guide = (i: string) => guideSteps(st, file(i), "gorizont", Date.parse(AT));
    expect(guide(id).map((x) => x.key)).toContain("taxes");
    expect(guide(id).map((x) => x.key)).not.toContain("papers");
    expect(guide(id).map((x) => x.key)).not.toContain("declaration");
    expect(guide(id).find((x) => x.key === "taxes")?.items.map((i) => i.type).sort()).toEqual(["CONTRACT", "TAXAPP"]);
    expect(bar().done).toBe(false);
    send(id, "TAXAPP", { number: "1", date: "2026-10-01" });
    expect(bar().done).toBe(true);
    // (foreign goods keep all three)
    const de = open("DE", "KZ");
    expect(blocks(de).find((b) => b.id === "the declaration")?.shown).toBe(true);
    expect(blocks(de).find((b) => b.id === "customs")?.shown).toBe(true);
    expect(pageOpens(st, file(de), "gorizont", imp).some((b) => b.id === "the customs card")).toBe(true);
    expect(journeySteps(st, file(de), Date.parse(AT)).at(-1)!.label.en).toBe("Declaration");
    expect(guide(de).map((x) => x.key)).toEqual(expect.arrayContaining(["papers", "declaration"]));
  });

  it("are done once the заявление is in", () => {
    const id = open("KZ");
    expect(isClosed(file(id))).toBe(false);
    send(id, "TAXAPP", { number: "1", date: "2026-10-01" });
    expect(isClosed(file(id))).toBe(true);
    // (as every party sees it: the supplier too)
    expect(isClosed(viewFor(st, "ningbo").shipments.find((x) => x.id === id)!)).toBe(true);
  });
});

describe("foreign goods shipped from a member state", () => {
  it("are declared as any foreign goods: a broker, a declaration", () => {
    const id = open("DE", "KZ");
    expect(file(id).checklist.map((i) => i.type)).toContain("MANDATE");
    expect(row(id, "TAXAPP")).toBeUndefined();
    expect(steps(id)).toContain("declaration");
  });

  it("a file with its broker isn't turned into goods of the Union", () => {
    const id = open("CN", "KZ", { broker: "tpartner" });
    expect(() => COMMANDS.correctDetails(st, imp, id, { origin: "KZ" } as never)).toThrow(expect.objectContaining({ code: "union_no_broker" }));
    expect(file(id).origin.country).toBe("CN");
  });

  it("an invoice with a line of foreign origin takes the file back to customs", () => {
    const id = open("KZ");
    send(id, "INV", { number: "KZ-2", date: "2026-10-02", currency: "USD", incoterm: "CPT Moscow", packages: 20, grossKg: 220, lines: [knit("KZ"), { ...knit("DE"), desc: { en: "Cotton knitted polo shirts" } }] });
    expect(file(id).checklist.map((i) => i.type)).toContain("MANDATE");
    expect(row(id, "TAXAPP")).toBeUndefined();
    expect(steps(id)).toContain("declaration");
    // (it has no customs post, which customs files need: flagged until the importer names one)
    const named = () => runChecks(st, file(id)).find((c) => c.key === "post")?.state;
    expect(file(id).post).toBe("");
    expect(named()).toBe("fail");
    COMMANDS.setCarriage(st, imp, id, { post: "moscow_rail" });
    expect(file(id).post).toBe("moscow_rail");
    expect(named()).toBeUndefined();
  });
});
