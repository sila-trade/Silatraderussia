import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { resetEnv } from "@core/env";
import { seed } from "@core/seed";
import { supplierChoices } from "@core/engine";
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
const LAMPS = "853952000001";

describe("the new-file form's steps", () => {
  it("each step is answered only once what it asks is given", () => {
    const sup = supplierChoices(st, "gulf").find((o) => o.country === "CN")!;
    const m0 = wizardModel(st, "gulf", form({}), "");
    expect(m0.valid).toEqual([false, false, false, false, m0.ok.broker]);
    const m = wizardModel(st, "gulf", form({ exporter: sup.id, codes: [LAMPS], mode: "sea", incoterm: "CIF", payment: "open", bill: "paper", post: "shuwaikh" }), "");
    expect(m.ok).toMatchObject({ supplier: true, goods: true, deal: true, transport: true });
    // by sea the bill is chosen, never assumed
    expect(wizardModel(st, "gulf", form({ exporter: sup.id, codes: [LAMPS], mode: "sea", incoterm: "CIF", payment: "open" }), "").ok.deal).toBe(false);
  });

  it("a new supplier is named by its name, e-mail and country; a GCC supplier's origin is stated, never assumed", () => {
    expect(wizardModel(st, "gulf", form({ exporter: "__new", newName: "Acme", newEmail: "not-an-email", newCountry: "CN" }), "").ok.supplier).toBe(false);
    expect(wizardModel(st, "gulf", form({ exporter: "__new", newName: "Acme", newEmail: "sales@acme.cn", newCountry: "CN" }), "").ok.supplier).toBe(true);
    const sa = wizardModel(st, "gulf", form({ exporter: "__new", newName: "Najd", newEmail: "x@najd.sa", newCountry: "SA" }), "");
    expect(sa.claims).toBe(true);
    expect(sa.country).toBe("");
    expect(sa.ok.supplier).toBe(false);
    // goods made elsewhere: where they ship from is asked, and from a GCC country whether from its market or a free zone
    const re = (x: Partial<WizardForm>) => wizardModel(st, "gulf", form({ exporter: "__new", newName: "Najd", newEmail: "x@najd.sa", newCountry: "SA", origin: "CN", ...x }), "");
    expect(re({}).asksFrom).toBe(true);
    expect(re({}).ok.supplier).toBe(false);
    expect(re({ leaves: "SA" }).asksMarket).toBe(true);
    expect(re({ leaves: "SA" }).ok.supplier).toBe(false);
    expect(re({ leaves: "SA", market: "fz" })).toMatchObject({ fromZone: true, ok: { supplier: true } });
  });

  it("goods from several suppliers go only under a payment with one beneficiary each, never a credit or a collection", () => {
    const [a, c] = supplierChoices(st, "gulf");
    const base = { exporter: a.id, codes: [LAMPS], mode: "sea" as const, incoterm: "CIF", bill: "paper" as const, others: [{ exporter: c.id, newName: "", newEmail: "", newCountry: "", codes: [LAMPS], origin: "CN" }] };
    expect(wizardModel(st, "gulf", form({ ...base, payment: "lc" }), "").ok.deal).toBe(false);
    expect(wizardModel(st, "gulf", form({ ...base, payment: "open" }), "").ok.deal).toBe(true);
    // and each further supplier owes its own invoice on the preview
    const m = wizardModel(st, "gulf", form({ ...base, payment: "open" }), "");
    expect(m.checklist.filter((i) => i.type === "INV").length).toBe(2);
  });

  it("the preview names who issues the delivery order as the file will ask it (manual run 5, M60)", () => {
    const sup = supplierChoices(st, "gulf").find((o) => o.country === "CN")!;
    const LIPS = "330410000000";
    const air = (x: Partial<WizardForm>) => wizardModel(st, "gulf", form({ exporter: sup.id, codes: [LIPS], mode: "air", incoterm: "FCA", payment: "open", post: "airport", ...x }), "");
    const order = (m: ReturnType<typeof wizardModel>) => m.checklist.find((i) => i.type === "DO")!;
    // a forwarder in Kuwait named at opening issues it: the file asks it, so the preview names no role in its place
    const fwd = air({ forwarder: "__new", fwdName: "Al-Sour Freight Services", fwdEmail: "ops@alsour.example", fwdCountry: "KW" });
    expect(order(fwd).owner).toBe("__new_forwarder");
    expect(fwd.unnamedAgent(order(fwd))).toBeUndefined();
    // none named: the role, as the file names it until it knows the agent
    const none = air({});
    expect(none.unnamedAgent(order(none))?.en).toBe("Airline's cargo agent");
  });

  it("the preview lists a layer's documents only once what it follows is answered", () => {
    const sup = supplierChoices(st, "gulf").find((o) => o.country === "CN")!;
    const early = wizardModel(st, "gulf", form({ exporter: sup.id }), "");
    expect(early.checklist.some((i) => i.layer === "mode")).toBe(false);
    expect(early.sections.find((x) => x.key === "mode")?.empty?.en).toBe("Added when you choose how the goods travel.");
    const late = wizardModel(st, "gulf", form({ exporter: sup.id, codes: [LAMPS], mode: "sea", bill: "paper" }), "");
    expect(late.checklist.some((i) => i.layer === "mode")).toBe(true);
    expect(late.sections.find((x) => x.key === "mode")?.title.en).toBe("By sea");
  });
});
