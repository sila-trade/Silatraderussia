import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { resetEnv, setEnv } from "@core/env";
import { entryProblem } from "@core/entry-rules";
import { wagonOk } from "@core/engine";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { FORM } from "./form";
import { withProducts } from "./products";

// The server holds every document to its form's own rule however it is sent (D591): what the form requires before it
// lets the sender sign (entry-rules.ts entryProblem) is required of a command sent straight to the server too, with the
// form's own words. Before, the form asked it and the server didn't, so a document with no goods lines or no consignee
// could be signed through the API, and the walks sent documents no sender could have made.

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" };
const OPEN = { mode: "sea" as const, country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CFR Saint Petersburg", codes: ["9403301100"], payment: "open" as const };
const PDF = { name: "doc.pdf", size: 1000 };
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const refusal = (f: () => unknown) => { try { f(); } catch (e) { return e as { code?: string; message?: string; }; } return undefined; };

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
// (the server's own settings after each reset: resetEnv puts back the demo's, which makes documents up)
beforeEach(() => { resetEnv(); installServerEnv(); st = seed(AT); });

describe("a document sent to the server is held to its form's rule", () => {
  it("refuses an invoice with no goods lines, in the form's own words, and takes it once the form would", () => {
    const id = COMMANDS.createShipment(st, imp, withProducts({ ...OPEN, share: false })) as string;
    const inv = file(id).checklist.find((i) => i.type === "INV")!;
    const r = refusal(() => COMMANDS.submitDocument(st, imp, id, inv.key, PDF, "member", undefined, { number: "NB-INV-77" }));
    expect(r?.code).toBe("incomplete");
    expect(r?.message).toBe(entryProblem("INV", { number: "NB-INV-77" }, (en) => en));
    expect(file(id).checklist.find((i) => i.key === inv.key)!.doc).toBeUndefined();
    FORM.submitDocument(st, imp, id, inv.key, PDF, "member", undefined, { number: "NB-INV-77" });
    expect(file(id).checklist.find((i) => i.key === inv.key)!.doc).toBeDefined();
  });

  it("refuses a bill of lading that names no consignee, and a line with no code, on an added document too", () => {
    const id = COMMANDS.createShipment(st, imp, withProducts({ ...OPEN, share: false })) as string;
    const bl = refusal(() => COMMANDS.addDocument(st, imp, id, "BL", PDF, { number: "BL-1" }));
    expect(bl?.code).toBe("incomplete");
    expect(bl?.message).toBe("Pick the consignee the document names.");
    const pl = refusal(() => COMMANDS.addDocument(st, imp, id, "PL", PDF, { number: "PL-1", lines: [{ desc: { en: "" }, hs: "", qty: 1, unit: "pcs", unitPrice: 0, value: 0, netKg: 0, grossKg: 10, packages: 1, origin: "" }] }));
    expect(pl?.code).toBe("incomplete");
    expect(pl?.message).toMatch(/^Line 1: a description/);
  });

  it("refuses a line whose gross weight is below its net weight, on any document that gives both (manual run E1 again)", () => {
    const id = COMMANDS.createShipment(st, imp, withProducts({ ...OPEN, share: false })) as string;
    const line = (net: number, gross: number) => ({ desc: { en: "Floor tiles" }, hs: "", qty: 1, unit: "pcs", unitPrice: 0, value: 0, netKg: net, grossKg: gross, packages: 24, origin: "" });
    const pl = refusal(() => COMMANDS.addDocument(st, imp, id, "PL", PDF, { number: "PL-1", lines: [line(9600, 9984), line(14400, 13976)] }));
    expect(pl?.code).toBe("incomplete");
    expect(pl?.message).toMatch(/^Line 2: the gross weight is less than the net weight/);
    expect(refusal(() => COMMANDS.addDocument(st, imp, id, "PL", PDF, { number: "PL-1", lines: [line(9600, 9984), line(14400, 14976)] }))).toBeUndefined();
  });

  it("holds an amount, a weight or a count to be no less than nought, naming the field; the packing list's alternative to its lines' places and weights (A-05); the wagon number its form shows as a sample is one that passes (E-05)", () => {
    expect(entryProblem("CONTRACT", { number: "C-1", total: -5 } as never, (en) => en)).toBe("The contract's amount: a number can't be negative.");
    expect(entryProblem("PL", { number: "P-1", lines: [{ desc: { en: "x" }, hs: "850940", qty: 1, unitPrice: 1, value: 1, netKg: 1, grossKg: -2, packages: 1, origin: "CN" }] } as never, (en) => en)).toBe("Line 1: a number can't be negative.");
    expect(entryProblem("PL", { number: "P-1", lines: [{ desc: { en: "x" }, hs: "850940", qty: 1, unitPrice: 1, value: 1, netKg: 1, grossKg: 0, packages: 1, origin: "CN" }] } as never, (en) => en)).toMatch(/or state the packages and gross weight in total/);
    expect(wagonOk("95012340")).toBe(true);
  });

  it("takes a conformity document's number only in the form the EAEU's register gives it, of its own kind (RG-12)", () => {
    const said = (type: "COC" | "DOCONF", number: string) => entryProblem(type, { number }, (en) => en) ?? "";
    expect(said("COC", "не помню номер")).toMatch(/^Enter the certificate's number as the EAEU's register writes it/);
    // a declaration's number on the certificate's item
    expect(said("COC", "ЕАЭС N RU Д-CN.РА01.В.10234/26")).toMatch(/^Enter the certificate's number/);
    expect(said("DOCONF", "ЕАЭС RU С-CN.АБ12.В.00001/26")).toMatch(/^Enter the declaration's number as the EAEU's register writes it/);
    // any member state's register, the Customs Union's numbers too, a Latin letter typed for its Cyrillic twin
    for (const n of ["ЕАЭС RU С-CN.АБ12.В.00001/26", "ЕАЭС KZ C-DE.АЯ46.В.12345/24", "ТС BY С-TR.МН01.В.00321", "ЕАЭС AM С-CN.ЖЭ01.В.00001/25"]) expect(said("COC", n), n).not.toMatch(/register writes it/);
    for (const n of ["ЕАЭС N RU Д-CN.РА01.В.10234/26", "ЕАЭС N KG Д-CN.ГГ01.В.00011/26", "ТС N RU Д-IT.АЯ79.В.06013"]) expect(said("DOCONF", n), n).not.toMatch(/register writes it/);
  });

  it("isn't held where Sila makes the documents up (the demo), which fills no form", () => {
    setEnv({ fabricate: true });
    const id = COMMANDS.createShipment(st, imp, withProducts({ ...OPEN, share: false })) as string;
    const inv = file(id).checklist.find((i) => i.type === "INV")!;
    expect(refusal(() => COMMANDS.submitDocument(st, imp, id, inv.key, PDF, "member", undefined, { number: "NB-INV-77" }))).toBeUndefined();
  });
});
