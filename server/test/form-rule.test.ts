import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { resetEnv, setEnv } from "@core/env";
import { entryProblem } from "@core/entry-rules";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { FORM } from "./form";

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
const refusal = (f: () => unknown) => { try { f(); } catch (e) { return e as { code?: string; message?: string; ar?: string }; } return undefined; };

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
// (the server's own settings after each reset: resetEnv puts back the demo's, which makes documents up)
beforeEach(() => { resetEnv(); installServerEnv(); st = seed(AT); });

describe("a document sent to the server is held to its form's rule", () => {
  it("refuses an invoice with no goods lines, in the form's own words, and takes it once the form would", () => {
    const id = COMMANDS.createShipment(st, imp, { ...OPEN, share: false }) as string;
    const inv = file(id).checklist.find((i) => i.type === "INV")!;
    const r = refusal(() => COMMANDS.submitDocument(st, imp, id, inv.key, PDF, "member", undefined, { number: "NB-INV-77" }));
    expect(r?.code).toBe("incomplete");
    expect(r?.message).toBe(entryProblem("INV", { number: "NB-INV-77" }, (en) => en));
    expect(file(id).checklist.find((i) => i.key === inv.key)!.doc).toBeUndefined();
    FORM.submitDocument(st, imp, id, inv.key, PDF, "member", undefined, { number: "NB-INV-77" });
    expect(file(id).checklist.find((i) => i.key === inv.key)!.doc).toBeDefined();
  });

  it("refuses a bill of lading that names no consignee, and a line with no code, on an added document too", () => {
    const id = COMMANDS.createShipment(st, imp, { ...OPEN, share: false }) as string;
    const bl = refusal(() => COMMANDS.addDocument(st, imp, id, "BL", PDF, { number: "BL-1" }));
    expect(bl?.code).toBe("incomplete");
    expect(bl?.message).toBe("Pick the consignee the document names.");
    const pl = refusal(() => COMMANDS.addDocument(st, imp, id, "PL", PDF, { number: "PL-1", lines: [{ desc: { en: "", ar: "" }, hs: "", qty: 1, unit: "pcs", unitPrice: 0, value: 0, netKg: 0, grossKg: 10, packages: 1, origin: "" }] }));
    expect(pl?.code).toBe("incomplete");
    expect(pl?.message).toMatch(/^Line 1: a description/);
  });

  it("refuses a line whose gross weight is below its net weight, on any document that gives both (manual run E1 again)", () => {
    const id = COMMANDS.createShipment(st, imp, { ...OPEN, share: false }) as string;
    const line = (net: number, gross: number) => ({ desc: { en: "Floor tiles", ar: "بلاط أرضيات" }, hs: "", qty: 1, unit: "pcs", unitPrice: 0, value: 0, netKg: net, grossKg: gross, packages: 24, origin: "" });
    const pl = refusal(() => COMMANDS.addDocument(st, imp, id, "PL", PDF, { number: "PL-1", lines: [line(9600, 9984), line(14400, 13976)] }));
    expect(pl?.code).toBe("incomplete");
    expect(pl?.message).toMatch(/^Line 2: the gross weight is less than the net weight/);
    expect(refusal(() => COMMANDS.addDocument(st, imp, id, "PL", PDF, { number: "PL-1", lines: [line(9600, 9984), line(14400, 14976)] }))).toBeUndefined();
  });

  it("isn't held where Sila makes the documents up (the demo), which fills no form", () => {
    setEnv({ fabricate: true });
    const id = COMMANDS.createShipment(st, imp, { ...OPEN, share: false }) as string;
    const inv = file(id).checklist.find((i) => i.type === "INV")!;
    expect(refusal(() => COMMANDS.submitDocument(st, imp, id, inv.key, PDF, "member", undefined, { number: "NB-INV-77" }))).toBeUndefined();
  });
});
