// A4-02 (audit, 7 Dec 2026): a document customs asks for before arrival (askDocuments) becomes one of the documents the
// declaration is declared from (procedure.ts declaredFrom keeps every checklist row but the importer's own asks, and a
// customs ask has addedBy "customs" and a question, so isAsk() is false), and the authorised signatory's approval is held
// until the importer sends it: "… еще не направила документ «Платежное извещение, запрашивает таможня». Подпишите
// декларацию после его поступления". Under ТК ЕАЭС ст. 104, 108, 325 the declarant files with the documents the
// declaration rests on; what customs asks for is answered to customs (before release, in its own procedure), and Sila
// must not make the filing wait for it.
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { approveBlockers } from "@core/procedure";
import { installServerEnv } from "../../src/core/env";

const AT = "2026-11-01T09:00:00.000Z", FILE = "SF-26-0398";
const officer = { org: "fts", person: "p-vasiliev" };
let st: State;
beforeAll(() => { installServerEnv(); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, now: () => Date.parse(AT) }); st = seed(AT); });
const f = () => st.shipments.find((s) => s.id === FILE)!;

describe("A4-02 customs' question doesn't hold the declaration", () => {
  it("leaves the approval's holds as they were when customs asks the importer for a document", () => {
    const signatory = { org: f().broker!, person: "p-orlov" };
    const holds = () => approveBlockers(st, f(), signatory).filter((x) => (x as { hold?: boolean }).hold !== false).map((x) => x.code);
    const before = holds();
    COMMANDS.askDocuments(st, officer, FILE, [{ type: "REMIT", text: { en: "Send the payment order", ru: "Пришлите платежное поручение" } }]);
    expect(holds()).toEqual(before);
  });
});
