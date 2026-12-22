import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { resetEnv } from "@core/env";
import { seed } from "@core/seed";
import { codeChoices, NONE_CHOSEN, supplierChoices } from "@core/engine";
import type { State } from "@core/types";
import { emptyForm, type WizardForm, wizardModel } from "@core/wizard-page";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// The new-file form as data (wizard-page.ts): what each step asks and whether it is answered, from the importer's
// answers so far. The form lays it out and decides nothing (new-shipment.tsx).

const AT = "2026-10-01T09:00:00.000Z";
let st: State;
beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); st = seed(AT); });
const form = (x: Partial<WizardForm>): WizardForm => ({ ...emptyForm(), ...x });
const LAMPS = "8539520001";

describe("what the goods are, said with their code at setup", () => {
  it("the preview asks the documents the picks do, and none where the goods are none of the lists' products", () => {
    // (shoes: the code alone settles none of the regulations' documents; conformity-rows.test.ts)
    const SHOES = "6403999300", sup = supplierChoices(st, "gorizont").find((o) => o.country === "CN")!;
    const conformity = (picks: string[]) => wizardModel(st, "gorizont", form({ exporter: sup.id, codes: [SHOES], products: [{ hs: SHOES, picks }] }), "")
      .checklist.filter((i) => i.type === "COC" || i.type === "DOCONF").map((i) => i.type);
    expect(codeChoices(SHOES).map((c) => c.key)).toContain("017/2011#declaration");
    expect(conformity([NONE_CHOSEN])).toEqual([]);
    expect(conformity(["017/2011#declaration"])).toEqual(["DOCONF"]);
    expect(conformity(["043/2017#certificate"])).toEqual(["COC"]);
  });
});

describe("the new-file form's steps", () => {
  it("each step is answered only once what it asks is given", () => {
    const sup = supplierChoices(st, "gorizont").find((o) => o.country === "CN")!;
    const m0 = wizardModel(st, "gorizont", form({}), "");
    expect(m0.valid).toEqual([false, false, false, false, m0.ok.broker]);
    const m = wizardModel(st, "gorizont", form({ exporter: sup.id, codes: [LAMPS], mode: "sea", incoterm: "CIF", payment: "open", bill: "paper", post: "spb" }), "");
    expect(m.ok).toMatchObject({ supplier: true, goods: true, deal: true, transport: true });
    // the approximate value, where given, is above zero: the goods step holds a negative one, as typed in Russia too (QA LB-17)
    const valued = (value: string) => wizardModel(st, "gorizont", form({ exporter: sup.id, codes: [LAMPS], value }), "");
    expect([valued("-500").ok.goods, valued("0").ok.goods, valued("abc").ok.goods]).toEqual([false, false, false]);
    expect(valued("-500").valueBad).toBe(true);
    expect([valued("").ok.goods, valued("120000").ok.goods, valued("1 000,50").amount]).toEqual([true, true, 1000.5]);
    // by sea the bill is chosen, never assumed
    expect(wizardModel(st, "gorizont", form({ exporter: sup.id, codes: [LAMPS], mode: "sea", incoterm: "CIF", payment: "open" }), "").ok.deal).toBe(false);
    // by rail under one multimodal bill, only a station inland is offered, and taken (QA WL-08)
    const rail = wizardModel(st, "gorizont", form({ exporter: sup.id, codes: [LAMPS], mode: "rail", incoterm: "CPT", payment: "open", multimodal: true, post: "zabaikalsk" }), "");
    expect(rail.posts.map(([k]) => k)).toEqual(["moscow_rail"]);
    expect([rail.post, rail.multimodal]).toEqual(["moscow_rail", true]);
    // (how the goods come in is the route's choice with the transport document, never a box to tick beside it: by train
    // across the border, by sea on the line's bill and on by rail, or under one bill; Obs-7b, the owner, 22 December)
    const by = (x: Partial<WizardForm>) => wizardModel(st, "gorizont", form({ exporter: sup.id, codes: [LAMPS], mode: "rail", incoterm: "CPT", payment: "open", post: "moscow_rail", ...x }), "");
    expect(by({}).routeBill).toBe("M-BL-RAIL");
    expect(by({}).optional.map((r) => r.id)).not.toContain("M-BL-RAIL");
    expect([by({}).askedAtOpening, by({ asked: ["M-BL-RAIL"] }).askedAtOpening, by({ asked: ["M-BL-RAIL"], multimodal: true }).askedAtOpening]).toEqual([[], ["M-BL-RAIL"], []]);
    expect(by({ multimodal: true }).routeBill).toBe("M-BL-RAIL");
    // (by train to the border crossing there is no sea leg to choose)
    expect(by({ post: "zabaikalsk", incoterm: "CPT" }).routeBill).toBeUndefined();
  });

  it("a new supplier is named by its name, e-mail and country; the origin of a supplier in a country using the tariff preferences is stated, never assumed", () => {
    expect(wizardModel(st, "gorizont", form({ exporter: "__new", newName: "Acme", newEmail: "not-an-email", newCountry: "CN" }), "").ok.supplier).toBe(false);
    expect(wizardModel(st, "gorizont", form({ exporter: "__new", newName: "Acme", newEmail: "sales@acme.cn", newCountry: "CN" }), "").ok.supplier).toBe(true);
    const eg = wizardModel(st, "gorizont", form({ exporter: "__new", newName: "Nile", newEmail: "x@nile.eg", newCountry: "EG" }), "");
    expect(eg.claims).toBe(true);
    expect(eg.country).toBe("");
    expect(eg.ok.supplier).toBe(false);
    // goods made elsewhere: where they ship from is asked
    const re = (x: Partial<WizardForm>) => wizardModel(st, "gorizont", form({ exporter: "__new", newName: "Nile", newEmail: "x@nile.eg", newCountry: "EG", origin: "CN", ...x }), "");
    expect(re({}).asksFrom).toBe(true);
    expect(re({}).ok.supplier).toBe(false);
    expect(re({ leaves: "EG" }).ok.supplier).toBe(true);
  });

  it("goods from several suppliers go only under a payment with one beneficiary each, never a credit or a collection", () => {
    const [a, c] = supplierChoices(st, "gorizont");
    const base = { exporter: a.id, codes: [LAMPS], mode: "sea" as const, incoterm: "CIF", bill: "paper" as const, others: [{ exporter: c.id, newName: "", newEmail: "", newCountry: "", codes: [LAMPS], origin: "CN" }] };
    expect(wizardModel(st, "gorizont", form({ ...base, payment: "lc" }), "").ok.deal).toBe(false);
    expect(wizardModel(st, "gorizont", form({ ...base, payment: "open" }), "").ok.deal).toBe(true);
    // and each further supplier owes its own invoice on the preview
    const m = wizardModel(st, "gorizont", form({ ...base, payment: "open" }), "");
    expect(m.checklist.filter((i) => i.type === "INV").length).toBe(2);
  });

  it("the preview names who issues the delivery order as the file will ask it (manual run 5, M60)", () => {
    const sup = supplierChoices(st, "gorizont").find((o) => o.country === "CN")!;
    const LIPS = "3304100000";
    const sea = (x: Partial<WizardForm>) => wizardModel(st, "gorizont", form({ exporter: sup.id, codes: [LIPS], mode: "sea", incoterm: "FOB", payment: "open", post: "spb", ...x }), "");
    const order = (m: ReturnType<typeof wizardModel>) => m.checklist.find((i) => i.type === "DO")!;
    // a forwarder at home named at opening issues it: the file asks it, so the preview names no role in its place
    const fwd = sea({ forwarder: "__new", fwdName: "Krepost Freight Services", fwdEmail: "ops@alsour.example", fwdCountry: "RU" });
    expect(order(fwd).owner).toBe("__new_forwarder");
    expect(fwd.unnamedAgent(order(fwd))).toBeUndefined();
    // none named: the role, as the file names it until it knows the agent
    const none = sea({});
    expect(none.unnamedAgent(order(none))?.en).toBeTruthy();
    // (by air none: the airport terminal hands the goods out on customs' notice of their release, 29 November)
    const air = wizardModel(st, "gorizont", form({ exporter: sup.id, codes: [LIPS], mode: "air", incoterm: "FCA", payment: "open", post: "airport" }), "");
    expect(air.checklist.some((i) => i.type === "DO")).toBe(false);
  });

  it("the preview lists a layer's documents only once what it follows is answered", () => {
    const sup = supplierChoices(st, "gorizont").find((o) => o.country === "CN")!;
    const early = wizardModel(st, "gorizont", form({ exporter: sup.id }), "");
    expect(early.checklist.some((i) => i.layer === "mode")).toBe(false);
    expect(early.sections.find((x) => x.key === "mode")?.empty?.en).toBe("Added when you choose how the goods travel.");
    const late = wizardModel(st, "gorizont", form({ exporter: sup.id, codes: [LAMPS], mode: "sea", bill: "paper" }), "");
    expect(late.checklist.some((i) => i.layer === "mode")).toBe(true);
    expect(late.sections.find((x) => x.key === "mode")?.title.en).toBe("By sea");
  });
});
