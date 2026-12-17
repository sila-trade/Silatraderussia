import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS, type Entered, type NewShipment } from "@core/actions";
import { FORM } from "./form";
import { openingPlace, statedTermsWords, termsWords } from "@core/catalog";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { withProducts } from "./products";

// The named place an order states when the importer names none, as Incoterms 2020 sets each rule's place (catalog.ts
// openingPlace): under E and F rules the seller's invoice gives where it hands the goods over; under CFR and CIF the
// port of destination; under CPT, CIP, DAP and DPU the port or airport of arrival or, by road, the importer's premises
// (never the border post: on hosted a road file read "DPU Verkhny Lars road crossing", a delivery and unloading at a border); under
// DDP the importer's premises. The invoice's own place under a rule naming a place of destination replaces it, and a
// change of carriage moves it.

const AT = "2026-11-01T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" };
let st: State;
let n = 0;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const as = (org: string) => ({ org, person: Object.values(st.people).find((p) => p.org === org && !p.left)!.id });
const pdf = (tag: string) => ({ name: `${tag}.pdf`, size: 1000, sha256: (++n).toString(16).padStart(64, "0") });
const open = (more: Partial<NewShipment> = {}) => COMMANDS.createShipment(st, imp, withProducts({
  mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CIF",
  codes: ["9405420039"], share: true, broker: "tpartner", payment: "open", billKind: "paper", etd: "2026-12-05", eta: "2026-12-30", ...more,
}) as NewShipment) as string;
const premises = () => st.orgs.gorizont.city;

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false }); st = seed(AT); });

describe("the named place by the rule", () => {
  it("is the seller's to give under E and F rules, the port or airport of arrival under C and D rules, the importer's premises by road and under DDP", () => {
    const at = { city: { en: "Kotlyakovo, Russia" } };
    for (const rule of ["EXW", "FCA", "FAS", "FOB"]) expect(openingPlace(rule, "sea", "spb", at)).toBeUndefined();
    expect(openingPlace("CIF", "sea", "spb", at)).toEqual({ place: { en: "Big Port of Saint Petersburg" }, locode: "RULED" });
    expect(openingPlace("CPT", "air", "airport", at)?.locode).toBe("RUSVO");
    expect(openingPlace("DPU", "sea", "novorossiysk", at)?.place.en).toBe("Port of Novorossiysk");
    // by road: the importer's premises, never the border post
    for (const rule of ["CPT", "CIP", "DAP", "DPU", "DDP"]) expect(openingPlace(rule, "land", "verkhny_lars", at)).toEqual({ place: at.city });
    // under DDP the seller clears the goods and delivers past customs: the importer's premises whatever the mode
    expect(openingPlace("DDP", "sea", "spb", at)).toEqual({ place: at.city });
    // with no premises known, nothing: the supplier's invoice names the place
    expect(openingPlace("DDP", "air", "airport", undefined)).toBeUndefined();
    // a post that isn't the mode's names nothing
    expect(openingPlace("CIF", "sea", "airport", at)).toBeUndefined();
  });

  it("is filled as the file opens, in both languages, and the place the importer named stays", () => {
    const road = open({ mode: "land", country: "TR", exporter: "toros", post: "verkhny_lars", incoterm: "DPU", billKind: undefined });
    expect(file(road)).toMatchObject({ incoterm: `DPU ${premises().en}`, termsFrom: "opening", termsPlace: premises() });
    expect(file(road).termsCode).toBeUndefined();
    expect(termsWords(file(road))).toEqual({ en: `DPU ${premises().en}` });
    const sea = open();
    expect(file(sea)).toMatchObject({ incoterm: "CIF Big Port of Saint Petersburg", termsCode: "RULED", termsFrom: "opening" });
    // (a document that states the file's own terms reads them as the file does, in the reader's language; other terms as
    // it writes them)
    expect(statedTermsWords(file(sea), "CIF Big Port of Saint Petersburg")).toEqual({ en: "CIF Big Port of Saint Petersburg", ru: "CIF Большой порт Санкт-Петербург" });
    expect(statedTermsWords(file(sea), "CIF Saint Petersburg")).toEqual({ en: "CIF Saint Petersburg" });
    const named = open({ incoterm: "CIF Port of Novorossiysk" });
    expect(file(named)).toMatchObject({ incoterm: "CIF Port of Novorossiysk" });
    expect(file(named).termsFrom).toBeUndefined();
    const fob = open({ incoterm: "FOB" });
    expect(file(fob).incoterm).toBe("FOB");
  });

  it("gives way to the invoice's own place under a rule naming a place of destination", () => {
    const id = open({ mode: "land", country: "TR", exporter: "toros", post: "verkhny_lars", incoterm: "DDP", billKind: undefined });
    const inv = file(id).checklist.find((i) => i.type === "INV" && !i.part && !i.question)!;
    FORM.submitDocument(st, as(file(id).exporter), id, inv.key, pdf("inv"), "link", undefined,
      { number: "INV-1", currency: "USD", incoterm: "DDP Khimki, Block 4", total: 10000 } as Entered);
    expect(file(id)).toMatchObject({ incoterm: "DDP Khimki, Block 4", termsFrom: "invoice" });
    expect(file(id).termsPlace).toBeUndefined();
    expect(termsWords(file(id))).toEqual({ en: "DDP Khimki, Block 4" });
  });

  it("follows a change of carriage while it is Sila's, from the port to the importer's premises", () => {
    const id = open({ incoterm: "DAP" });
    expect(file(id).incoterm).toBe("DAP Big Port of Saint Petersburg");
    COMMANDS.setCarriage(st, imp, id, { mode: "land", post: "pogranichny" });
    expect(file(id)).toMatchObject({ incoterm: `DAP ${premises().en}`, termsFrom: "opening", termsPlace: premises() });
    expect(file(id).termsCode).toBeUndefined();
    expect(file(id).events.at(-1)?.action.en).toContain(`Terms: DAP Big Port of Saint Petersburg → DAP ${premises().en}`);
    // a place the importer named stays as it is
    const named = open({ incoterm: "DAP Biryulyovo, Russia", post: "novorossiysk" });
    COMMANDS.setCarriage(st, imp, named, { post: "spb" });
    expect(file(named).incoterm).toBe("DAP Biryulyovo, Russia");
  });
});
