import { beforeAll, describe, expect, it } from "vitest";
import { RULES } from "@core/catalog";
import { askedHere, roadTransit, ruleApplies, ruleNote, ruleOptional, underCustoms } from "@core/engine";
import { sheetAs } from "@core/guide";
import { REQUIREMENTS } from "@core/regulation/requirements";
import type { Shipment } from "@core/types";
import { loadTariffFile, tariffPath } from "../src/core/env";

// A document several requirements ask for different goods says what the one asking it on the file says: the
// registration certificate of a medicine is the Ministry of Health's, a medical device's Roszdravnadzor's.

const file = (hs: string, country = "DE") => ({ lines: [{ hs }], origin: { country }, mode: "sea" }) as unknown as Shipment;
const rule = (id: string) => RULES.find((r) => r.id === id)!;
const words = (b?: { en: string }[]) => (b ?? []).map((x) => x.en).join(" ");

describe("what Sila says of a document several requirements ask", () => {
  beforeAll(() => { loadTariffFile(tariffPath()); });

  it("every rule built from requirements that say different things carries a note true of all of them", () => {
    for (const r of RULES.filter((x) => x.layer === "goods" && x.law && x.law.length > 1)) {
      const notes = REQUIREMENTS.filter((q) => r.law!.includes(q.id) && q.ask).map((q) => q.ask!.note.en);
      if (new Set(notes).size > 1) expect(notes, r.id).not.toContain(r.note.en);
    }
  });

  it("an animal permit: the conditions the veterinary certificate must meet", () => {
    const s = file("0104101000", "AU");
    expect(askedHere(rule("G-IMPPERMIT"), s).map((q) => q.id)).toEqual(["vet-permit"]);
    expect(ruleNote(rule("G-IMPPERMIT"), s).en).toMatch(/Rosselkhoznadzor's import permit/);
    expect(words(sheetAs(s, "IMPPERMIT")!.shows)).toMatch(/veterinary certificate must meet/);
  });

  it("a registration certificate: a medicine's or a medical device's, each by the requirement that asks it", () => {
    expect(askedHere(rule("G-REGCERT"), file("3004900008", "CH")).map((q) => q.id)).toEqual(["medicine"]);
    // (a device by what it is for: the declarant says so of the code, RG-08)
    const bandage = { ...file("3005100000", "CN"), unlisted: [{ hs: "3005100000", row: "device", by: "gorizont", at: "" }] } as Shipment;
    expect(askedHere(rule("G-REGCERT"), file("3005100000", "CN")).map((q) => q.id)).toEqual([]);
    expect(askedHere(rule("G-REGCERT"), bandage).map((q) => q.id)).toEqual(["medical-device"]);
    expect(ruleNote(rule("G-REGCERT"), file("3004900008", "CH")).ru).toMatch(/Регистрационное удостоверение/);
  });

  it("before the codes are known, the note is the one true of every requirement", () => {
    const s = { lines: [], origin: { country: "DE" }, mode: "sea" } as unknown as Shipment;
    const n = rule("G-IMPPERMIT").note;
    expect(ruleNote(rule("G-IMPPERMIT"), s)).toMatchObject({ en: `${n.en}.` });
  });
});

// Every line a party sees on a file applies to that file's own carriage, payment and post: never a sentence listing what
// the file doesn't have, "the bill of lading or the sea waybill", "by courier or through the banks" (the owner, 17 December).
describe("the packing list's note on a file says only what holds there", () => {
  beforeAll(() => { loadTariffFile(tariffPath()); });
  it("never lists food, a credit or a partial shipment the file doesn't have; an invoice shipped in parts says its own reason", () => {
    const s = { id: "F1", lines: [{ hs: "9405420039" }], origin: { country: "CN" }, mode: "sea", category: "general", checklist: [], docs: [] } as unknown as Shipment;
    const plain = ruleNote(rule("B-PL"), s, { docs: {} });
    expect(plain.en).toBe("Packages and weights per line. Not needed where the invoice gives each line's packages, gross and net weight and the shipping marks.");
    expect(plain.ru).not.toMatch(/продовольств|аккредитив|частями/);
    const partial = { ...s, checklist: [{ key: "i", type: "INV", doc: "d1" }], docs: ["d1"] } as unknown as Shipment;
    expect(ruleNote(rule("B-PL"), partial, { docs: { d1: { id: "d1", type: "INV", partial: true } } } as never).en).toMatch(/Needed: in a partial shipment it shows which of the invoice's goods this shipment carries\.$/);
  });
});

describe("a transport rule's words on a file say the file's own", () => {
  const sea = (more: object) => ({ lines: [], origin: { country: "CN" }, mode: "sea", ...more }) as unknown as Shipment;
  const road = (more: object) => ({ lines: [], origin: { country: "TR" }, mode: "land", category: "general", ...more }) as unknown as Shipment;

  it("the line's release names only the bill the file has; a multimodal bill's originals go as the file sends them", () => {
    const order = (more: object) => ruleNote(rule("M-DO"), sea(more)).en;
    expect(order({ billKind: "paper" })).toMatch(/issued after arrival against an original bill of lading\.$/);
    expect(order({ billKind: "paper", originals: { how: "telex" } })).toMatch(/to the consignee named, the bill of lading surrendered at origin \(telex release\)\.$/);
    expect(order({ billKind: "swb" })).toMatch(/to the consignee the sea waybill names, with no original\.$/);
    expect(order({ billKind: "ebl" })).toMatch(/against the electronic bill of lading \(eBL\) surrendered for delivery\.$/);
    const fbl = (payment: string) => ruleNote(rule("M-FBL"), road({ payment, multimodal: true })).en;
    expect(fbl("lc")).toMatch(/to the border\. The originals go through the banks\.$/);
    expect(fbl("open")).toMatch(/The originals go to the importer by courier\.$/);
  });

  it("goods under customs on the way: any but the Union's, or the Union's through a non-member state; by road under customs transit: to a post inland, or through one", () => {
    expect([road({}), road({ origin: { country: "BY" } }), road({ origin: { country: "AM" } })].map((s) => underCustoms(s))).toEqual([true, false, true]);
    expect([road({ post: "lvovsky" }), road({ post: "verkhny_lars" }), road({ origin: { country: "AM" } }), sea({ post: "spb" })].map((s) => roadTransit(s))).toEqual([true, false, true, false]);
    // (the carrier's customs papers are good to add only for goods under customs)
    expect(["M-TIR", "M-TIRAPPR", "M-VEHLEASE", "M-FWDCONTRACT", "M-CARRCONTRACT"].map((id) => ruleApplies(rule(id), road({ origin: { country: "BY" } })))).toEqual([false, false, false, false, false]);
    expect(ruleApplies(rule("M-TIR"), road({ origin: { country: "AM" } }))).toBe(true);
  });

  it("a road document good to add says the transit only under customs transit by road, and the forwarding contract's part in it only with a forwarder", () => {
    const line = (id: string, more: object) => ruleOptional(rule(id), road(more))!.en;
    expect(line("M-TIRAPPR", { post: "lvovsky" })).toMatch(/or under customs transit/);
    expect(line("M-TIRAPPR", { post: "verkhny_lars" })).not.toMatch(/transit/);
    expect(line("M-FWDCONTRACT", { post: "lvovsky", forwarder: "fwd" })).toMatch(/files the transit declaration/);
    expect([line("M-FWDCONTRACT", { post: "lvovsky" }), line("M-FWDCONTRACT", { post: "verkhny_lars", forwarder: "fwd" })]).toEqual(["Shows customs who organised the carriage", "Shows customs who organised the carriage"]);
  });
});
