import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { resetEnv } from "@core/env";
import { seed } from "@core/seed";
import { codeChoices, NONE_CHOSEN, supplierChoices } from "@core/engine";
import { POSTS, postChoiceName } from "@core/catalog";
import type { State } from "@core/types";
import { emptyForm, postGroups, type WizardForm, wizardModel } from "@core/wizard-page";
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
  it("the arrival posts in two groups where a mode has both: the border's first, then those inland; one group alone is the list", () => {
    const road = Object.keys(POSTS).filter((k) => POSTS[k].mode === "land"), air = Object.keys(POSTS).filter((k) => POSTS[k].mode === "air");
    const groups = postGroups(road);
    expect(groups.map((g) => [g.inland, g.keys.every((k) => !!POSTS[k].inland === g.inland)])).toEqual([[false, true], [true, true]]);
    expect(groups.flatMap((g) => g.keys).sort()).toEqual([...road].sort());
    expect(postGroups(air).map((g) => g.inland)).toEqual([false]);
  });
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
    // by sea, the ports and the stations inland the goods go on to by rail, declared there; by rail, never a sea document
    // (the owner, 22 December; QA WL-08)
    const sea = wizardModel(st, "gorizont", form({ exporter: sup.id, codes: [LAMPS], mode: "sea", incoterm: "CPT", payment: "open", post: "moscow_rail" }), "");
    expect(sea.posts.map(([k]) => k)).toContain("moscow_rail");
    expect(sea.post).toBe("moscow_rail");
    // (the station inland named, by sea, as the place the goods go on to by rail from the port)
    expect(postChoiceName("moscow_rail", "sea").en).toMatch(/on by rail from the port$/);
    expect(postChoiceName("moscow_rail", "rail")).toEqual(POSTS.moscow_rail.name);
    // goods of the Union cross no customs border: no post asked, and no broker to name (QA CW-06, RC-05)
    const union = wizardModel(st, "gorizont", form({ exporter: "__new", newName: "Минский завод", newEmail: "sales@audit-sila.ru", newCountry: "BY", codes: [LAMPS], mode: "land", post: "smolensk" }), "");
    expect([union.post, union.ok.broker]).toEqual(["", true]);
    const rail = wizardModel(st, "gorizont", form({ exporter: sup.id, codes: [LAMPS], mode: "rail", incoterm: "CPT", payment: "open", multimodal: true, post: "moscow_rail" }), "");
    expect(rail.multimodal).toBe(false);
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
