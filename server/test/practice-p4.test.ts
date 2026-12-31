import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { FORM, saleIn } from "./form";
import { creditOf, importerAsk, nextActs, unpaidInstruction } from "@core/bank";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import { docFields } from "@core/doc-fields";
import { sheetRows, transitDeclaration } from "@core/filing";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { withProducts } from "./products";

// The banks' side as practice has it: a credit binds its bank from issue and its terms stand until the beneficiary
// accepts an amendment (UCP 600 Art. 7, 10); a collection against acceptance needs the seller's draft (URC 522 Art. 7);
// the banks' exchange runs past the goods' declaration (UCP 600 Art. 4); and a file arrives at a post that takes its mode,
// by land at the border facing the neighbour the truck comes from.

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" }, supplier = { org: "ningbo", person: "p-chen" };
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const item = (id: string, t: string) => file(id).checklist.find((i) => i.type === t);
const pdf = (n: string) => ({ name: `${n}.pdf`, size: 1000, sha256: n.charCodeAt(0).toString(16).padStart(2, "0").repeat(32) });
const open = (more: Record<string, unknown> = {}) => COMMANDS.createShipment(st, imp, withProducts({
  mode: "sea", country: "IN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CIF Saint Petersburg",
  codes: ["1006302100"], share: true, broker: "tpartner", payment: "lc", billKind: "swb", ...more,
})) as string;
const bankOn = (id: string) => {
  saleIn(st, id);
  COMMANDS.shareWithBank(st, imp, id, { name: "Sila Test Bank", email: "tester@example.com", country: "RU" }, [], [item(id, "LC")!.key]);
  const bank = file(id).bank!;
  st.orgs[bank].verified = "verified";
  return { bank, desk: { org: bank, person: Object.values(st.people).find((p) => p.org === bank)!.id } };
};

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, sandbox: true }); st = seed(AT); });

describe("the credit binds its bank", () => {
  it("a new version that changes its terms is an amendment, never a correction", () => {
    const id = open();
    const { desk } = bankOn(id);
    FORM.submitDocument(st, desk, id, item(id, "LC")!.key, pdf("lc"), "link", undefined, { number: "STB-ILC-7", currency: "USD", total: 30000 });
    expect(() => FORM.submitDocument(st, desk, id, item(id, "LC")!.key, pdf("lc2"), "link", undefined, { number: "STB-ILC-7", currency: "USD", total: 20000 }))
      .toThrow(expect.objectContaining({ code: "terms_changed" }));
    // the same terms again (a cleaner copy) is a correction
    FORM.submitDocument(st, desk, id, item(id, "LC")!.key, pdf("lc3"), "link", undefined, { number: "STB-ILC-7", currency: "USD", total: 30000 });
    expect(creditOf(st, file(id))?.amount).toBe(30000);
  });

  it("the payment stays once the bank has issued the credit", () => {
    const id = open();
    const { desk } = bankOn(id);
    FORM.submitDocument(st, desk, id, item(id, "LC")!.key, pdf("lc"), "link", undefined, { number: "STB-ILC-8", currency: "USD", total: 30000 });
    expect(() => COMMANDS.correctDetails(st, imp, id, { payment: "open" })).toThrow(expect.objectContaining({ code: "bank_at_work" }));
  });
});

describe("changing how the goods are paid", () => {
  it("brings the payment's own papers with it, and drops those nobody started", () => {
    const id = open({ payment: "open" });
    expect(item(id, "LC")).toBeUndefined();
    COMMANDS.correctDetails(st, imp, id, { payment: "lc" });
    expect(item(id, "PROFORMA")?.owner).toBe("ningbo");
    expect(item(id, "LC")).toBeDefined();
    COMMANDS.correctDetails(st, imp, id, { payment: "cad", collection: "da" });
    expect(file(id).collection).toBe("da");
    expect(item(id, "LC")).toBeUndefined();
    expect(item(id, "BOE")?.owner).toBe("ningbo");
  });

  it("against acceptance, the seller's draft is on its list from the start; against payment, not", () => {
    expect(item(open({ payment: "cad", collection: "da" }), "BOE")?.owner).toBe("ningbo");
    expect(item(open({ payment: "cad", collection: "dp" }), "BOE")).toBeUndefined();
  });
});

describe("a collection unpaid again on the seller's new terms", () => {
  it("asks the seller afresh: its instruction to present again answered the first advice, at the same moment or not", () => {
    const act = (kind: "presented" | "unpaid") => ({ kind, ref: "R", at: AT, by: "p" });
    const set = { id: "S", shipment: "X", to: "b", acts: [act("presented"), act("unpaid")], instruction: { kind: "amend" as const, at: AT, by: "s", after: 2 } };
    expect(unpaidInstruction(set)?.kind).toBe("amend");
    expect(unpaidInstruction({ ...set, acts: [...set.acts, act("presented"), act("unpaid")] })).toBeUndefined();
  });
  it("an accepted draft unpaid at maturity, held on the seller's instruction: the importer may still pay it", () => {
    const s = { payment: "cad" as const, collection: "da" as const, bank: "b" };
    const acts = [{ kind: "presented" as const, ref: "R", at: AT, by: "p" }, { kind: "accepted" as const, ref: "R", at: AT, by: "p" }, { kind: "dishonoured" as const, ref: "R", at: AT, by: "p" }];
    const set = { to: "b", acts, atMaturity: { pay: false, at: AT, by: "i", reason: "Cash flow" } };
    expect(importerAsk(s, set)).toBeUndefined();
    expect(importerAsk(s, { ...set, instruction: { kind: "protest" as const, at: AT, by: "s", after: 3 } })).toBeUndefined();
    const held = { ...set, instruction: { kind: "hold" as const, at: AT, by: "s", after: 3 } };
    expect(importerAsk(s, held)).toBe("maturity");
    expect(importerAsk(s, { ...held, atMaturity: { pay: true, at: AT, by: "i" } })).toBeUndefined();
  });
});

describe("a refusal with notice of return", () => {
  it("leaves only the return: the documents aren't released after it", () => {
    const set = { id: "S", shipment: "X", to: "b", acts: [{ kind: "discrepant" as const, ref: "R", at: AT, by: "p", disposal: "returning" as const }] };
    expect(nextActs({ payment: "lc" }, set)).toEqual(["returned"]);
    // held, the bank honours on the applicant's waiver or returns them; never releases what it refused without honouring
    const held = { ...set, acts: [{ ...set.acts[0], disposal: "holding" as const }] };
    expect(nextActs({ payment: "lc" }, held)).toEqual(["complying", "returned"]);
    expect(nextActs({ payment: "lc" }, { ...held, waiver: { waive: false, at: AT, by: "p" } })).toEqual(["returned"]);
  });
});

describe("the post", () => {
  it("takes goods arriving its way, and by land from the neighbour it faces", () => {
    expect(() => open({ mode: "air", post: "spb", billKind: undefined, payment: "open", incoterm: "CIP Saint Petersburg" })).toThrow(expect.objectContaining({ code: "post_mode" }));
    // a post not on Sila's list, a real post's code among them: its name and its customs office for the declaration's
    // sheet come from the list (RL-02)
    expect(() => open({ post: "10132110" })).toThrow(expect.objectContaining({ code: "no_post" }));
    // (China's goods by road come in at the posts facing China, never at Verkhny Lars, which faces Georgia)
    expect(() => open({ mode: "land", post: "verkhny_lars", country: "CN", billKind: undefined, payment: "open", incoterm: "DAP Vladikavkaz" })).toThrow(expect.objectContaining({ code: "post_border" }));
    expect(() => open({ mode: "land", post: "pogranichny", country: "CN", billKind: undefined, payment: "open", incoterm: "DAP Ussuriysk" })).not.toThrow();
    // a crossing takes goods from its neighbour or through it, and none from a country no crossing faces (QA CA-02,
    // CW-05, RL-03): Turkey's trucks come in through Georgia at Verkhny Lars, never at Pogranichny; Iran's trains through
    // Azerbaijan at Derbent, never at Zabaikalsk; Finland's and Estonia's goods through Belarus to a post inland
    const road = { mode: "land" as const, billKind: undefined, payment: "open" as const };
    expect(() => open({ ...road, post: "verkhny_lars", country: "TR", incoterm: "DAP Vladikavkaz" })).not.toThrow();
    expect(() => open({ ...road, post: "pogranichny", country: "TR", incoterm: "DAP Ussuriysk" })).toThrow(expect.objectContaining({ code: "post_border" }));
    expect(() => open({ mode: "rail", billKind: undefined, payment: "open", post: "zabaikalsk", country: "IR", incoterm: "DAP Zabaikalsk" })).toThrow(expect.objectContaining({ code: "post_border" }));
    expect(() => open({ mode: "rail", billKind: undefined, payment: "open", post: "derbent", country: "IR", incoterm: "DAP Derbent" })).not.toThrow();
    expect(() => open({ ...road, post: "pogranichny", country: "FI", incoterm: "DAP Ussuriysk" })).toThrow(expect.objectContaining({ code: "post_border" }));
    expect(() => open({ ...road, post: "verkhny_lars", country: "EE", incoterm: "DAP Vladikavkaz" })).toThrow(expect.objectContaining({ code: "post_border" }));
    // inland, the goods come in customs transit: the file says so, and the transit declaration is asked (RL-01, RC-12)
    const inland = file(open({ ...road, post: "lvovsky", country: "FI", incoterm: "DAP Moscow" }));
    expect(inland.transit).toBe(true);
    expect(inland.checklist.find((i) => i.type === "ENTRYDECL")?.rule).toBe("M-TRANSIT-ROAD");
    // under a TIR carnet the carnet is the transit declaration: none is asked beside it (ТК ЕАЭС ст. 105 п. 3; R2-78)
    const tir = file(open({ ...road, post: "lvovsky", country: "FI", incoterm: "DAP Moscow", asked: ["M-TIR"] }));
    expect(tir.checklist.some((i) => i.type === "TIR")).toBe(true);
    expect(tir.checklist.some((i) => i.type === "ENTRYDECL")).toBe(false);
    // its voucher names the office of entry, box 29: the carnet is the file's transit declaration, and its form asks it (R2-84)
    expect(docFields("TIR").some((f) => f.key === "entryPost")).toBe(true);
    FORM.submitDocument(st, supplier, tir.id, item(tir.id, "TIR")!.key, pdf("TIR"), "link", undefined, { number: "XF 71234567", consignee: "gorizont", entryPost: "10805050" });
    expect(transitDeclaration(st, file(tir.id))).toMatchObject({ type: "TIR", entryPost: "10805050" });
    // and the sheet says so: the truck inland by road, box 26, and the carnet by its number, box 40 (R2-86)
    const rows = sheetRows(st, file(tir.id), st.orgs.tpartner, { L: (x: { en: string }) => x.en, tx: (en: string) => en, lang: "en" } as never);
    expect(rows.find((r) => r.k === "Mode of transport inland")?.v).toBe("Road transport · 30");
    expect(rows.find((r) => r.k === "Transit declaration (previous document)")?.v).toBe("XF 71234567");
  });
});

describe("past the declaration", () => {
  it("the banks' side still runs: the importer names its bank for a collection on a file declared before arrival", () => {
    const id = open({ mode: "land", post: "verkhny_lars", country: "TR", billKind: undefined, payment: "cad", collection: "dp", incoterm: "DAP Kani-Kurgan" });
    file(id).declaration.state = "approved";
    COMMANDS.nameBank(st, imp, id, { name: "Sila Test Bank", email: "tester@example.com", country: "RU" });
    expect(file(id).bank).toBeDefined();
  });

  it("a document the bank refused is corrected and sent again", () => {
    const id = open();
    const { desk } = bankOn(id);
    FORM.submitDocument(st, desk, id, item(id, "LC")!.key, pdf("lc"), "link", undefined, { number: "STB-ILC-9", currency: "USD", total: 30000 });
    FORM.submitDocument(st, supplier, id, item(id, "INV")!.key, pdf("inv"), "link", undefined, { number: "INV-1", currency: "USD", total: 30000 });
    file(id).declaration.state = "approved";
    const inv = item(id, "INV")!;
    inv.state = "needs_correction"; inv.bankReturn = file(id).bank;
    FORM.submitDocument(st, supplier, id, inv.key, pdf("inv2"), "link", undefined, { number: "INV-1", currency: "USD", total: 30000 });
    expect(item(id, "INV")!.state).toBe("checked");
  });
});
