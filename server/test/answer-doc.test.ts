import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { FORM } from "./form";
import { resetEnv, setEnv } from "@core/env";
import { Refused } from "@core/refuse";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { seesDoc } from "@core/view";
import { installServerEnv } from "../src/core/env";

// An answer to customs' question carries a document (the owner, 1 November): one on the file the answering side sees,
// sent on to customs if it doesn't have it yet; nobody sends a document that isn't on the file.

const AT = "2026-11-01T09:00:00.000Z", FILE = "SF-26-0416";
const officer = { org: "fts", person: "p-vasiliev" }, imp = { org: "yugstroy", person: "p-akuznetsov" };
let st: State;
const refusal = (f: () => unknown) => { try { f(); } catch (e) { if (e instanceof Refused) return e.code; throw e; } return null; };
const file = () => st.shipments.find((s) => s.id === FILE)!;

beforeAll(() => { installServerEnv(); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, now: () => Date.parse(AT) }); st = seed(AT); });

describe("an answer with a document", () => {
  it("goes with the answer, and to customs", () => {
    COMMANDS.askQuestion(st, officer, FILE, { en: "Send proof of the price paid", ar: "أرسلوا إثبات الثمن المدفوع" });
    const q = file().customs.questions.at(-1)!;
    FORM.addDocument(st, imp, FILE, "REMIT", { name: "tt.pdf", size: 1000, sha256: "a".repeat(64) }, { number: "TT-2026-0091" });
    const doc = file().docs.find((d) => st.docs[d]?.type === "REMIT")!;
    expect(refusal(() => COMMANDS.replyQuestion(st, imp, FILE, q.id, { en: "Attached", ar: "مرفق" }, "DOC-NOT-THERE"))).toBe("not_your_document");
    COMMANDS.replyQuestion(st, imp, FILE, q.id, { en: "The transfer is attached", ar: "الحوالة مرفقة" }, doc);
    const after = file().customs.questions.find((x) => x.id === q.id)!;
    expect(after.state).toBe("answered");
    expect(after.thread?.at(-1)?.doc).toBe(doc);
    expect(seesDoc(st, file(), "fts", doc)).toBe(true);
  });
});
