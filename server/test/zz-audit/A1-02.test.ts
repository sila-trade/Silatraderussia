import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../../src/core/env";
import { FORM } from "../form";

// A1-02. The authorised signatory's approval closes the file (engine.ts isClosed = isDeclared, actions.ts stillOpen):
// from then on no document comes in and none goes back for correction, though the declaration isn't filed yet and the
// broker may still change it before it files it (and after, by ТК ЕАЭС ст. 112 п. 1). A supplier's corrected invoice
// after the signing, before the filing, can't reach the file, and nothing takes the signed declaration back to a draft
// short of ending the broker's appointment.

const AT = "2026-12-01T09:00:00.000Z";
let st: State;
const ID = "SF-26-0377"; // sea, advance; supplier Jebel Ali Distribution; declaration signed, not filed
const BROKER = { org: "tpartner", person: "p-orlov" }, IMPORTER = { org: "gorizont", person: "p-sokolova" };
const file = () => st.shipments.find((s) => s.id === ID)!;
const supplier = () => ({ org: file().exporter, person: Object.values(st.people).find((p) => p.org === file().exporter && !p.left)!.id });
const invoice = () => file().checklist.find((i) => i.type === "INV")!;

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, now: () => Date.parse(AT) }); st = seed(AT); });

describe("A1-02: a document corrected after the declaration is signed, before it is filed", () => {
  it("the importer sends the invoice back, the supplier's corrected one comes in, and the signed sheet goes back to a draft", () => {
    expect(file().declaration.state).toBe("approved");
    COMMANDS.returnItem(st, IMPORTER, ID, invoice().key, { en: "The supplier corrected the unit price", ru: "Поставщик исправил цену за единицу" });
    FORM.submitDocument(st, supplier(), ID, invoice().key, { name: "invoice-corrected.pdf", size: 2048, type: "application/pdf" } as never);
    expect(["not_ready", "draft"]).toContain(file().declaration.state);
    // (and the broker is told the signature is taken back, not only to check the sheet)
    expect(st.notices.some((x) => x.org === file().broker && /signature is taken back/.test(x.body.en))).toBe(true);
  });

  it("the broker can take its own signed, unfiled declaration back to a draft", () => {
    expect(() => COMMANDS.prepareDeclaration(st, BROKER, ID)).not.toThrow();
  });
});
