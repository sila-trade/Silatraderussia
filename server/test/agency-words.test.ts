import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { FORM } from "./form";
import { agencyChecks } from "@core/agency";
import { agencyNoteWords, agencyStatusWords, outcomeShort, agencyViewWords, askAgainText, askAgainWords, decisionRecordWords, liftedWords, placesFor, refusalRecordWords, refusedTimesWords } from "@core/agency-words";
import { resetEnv, setEnv } from "@core/env";
import { fmtDate } from "../../web/src/lib/format";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// What the agency's desk says, from the rules core (agency-words.ts): where a file stands for the agency at each turn,
// what it asks for a document found wrong, and what a refusal does to the supplier. The desk lays these out and composes
// none of its own.

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" }, broker = { org: "tpartner", person: "p-orlov" }, supplier = { org: "ningbo", person: "p-chen" };
const rsn = { org: "rsn", person: "p-belova" };
const RICE = { mode: "sea" as const, country: "IN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "FOB", codes: ["1006302100"], payment: "open" as const, billKind: "paper" as const };
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const status = (id: string, now: string | number = Date.now()) => agencyStatusWords(st, file(id), st.orgs.rsn, now);

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ agenciesAct: true, agencies: true, afterFiling: true }); st = seed(AT); });

function sentIn() {
  const id = COMMANDS.createShipment(st, imp, { ...RICE, share: true, broker: "tpartner", etd: "2027-02-20", eta: "2027-03-15" }) as string;
  const s = file(id);
  if (s.awaitingBroker && s.brokerAskedAt) COMMANDS.acceptShipment(st, broker, id);
  // (the phytosanitary certificate dated after the goods shipped: a problem Rosselkhoznadzor's check finds)
  for (const t of ["INV", "PL", "PHYTO", "BL"]) {
    const it = file(id).checklist.find((i) => i.type === t)!;
    const by = it.owner === supplier.org ? supplier : { org: it.owner, person: Object.values(st.people).find((p) => p.org === it.owner && !p.left)!.id };
    FORM.submitDocument(st, by, id, it.key, { name: `${t}.pdf`, size: 1000 }, by === supplier ? "link" : "member", undefined, { number: `${t}-1`, ...(t === "PHYTO" ? { date: "2027-03-01" } : {}) });
  }
  COMMANDS.setDistribution(st, imp, id, true);
  return id;
}

describe("where the file stands for the agency", () => {
  it("leads with the problems to ask about, then who owes what was asked, then the plan, then arrival, then the outcome", () => {
    const id = sentIn();
    const fail = agencyChecks(st, file(id), st.orgs.rsn).filter((c) => c.state === "fail").length;
    // the rice's phytosanitary certificate was issued after the goods shipped
    expect(fail).toBeGreaterThan(0);
    expect(status(id).en).toBe(`${fail} problem${fail === 1 ? "" : "s"} in the documents: ask for them to be put right before arrival`);
    expect(status(id).ar).toContain("في المستندات: اطلبوا تصحيحها قبل الوصول");
    const due = new Date(Date.now() + 5 * 86_400_000).toISOString();
    COMMANDS.askDocuments(st, rsn, id, [
      { type: "PHYTO", text: askAgainText("PHYTO", agencyChecks(st, file(id), st.orgs.rsn).filter((c) => c.doc === "PHYTO"), true) },
    ], due);
    // asked: who owes it and by when, once (the importer answers for its supplier)
    expect(status(id)).toEqual({ en: `Documents requested: waiting on ${st.orgs.gorizont.short.en}, due ${fmtDate(due, "en")}`, ar: `طُلبت المستندات: بانتظار ${st.orgs.gorizont.short.ar}، الموعد ${fmtDate(due, "ar")}` });
    COMMANDS.planAgency(st, rsn, id, "inspection");
    COMMANDS.recordOutcome(st, rsn, id, "released", "RSN-REL-1");
    const at = file(id).agencies!.rsn.outcome!.at, n = outcomeShort(st.orgs.rsn, "released");
    expect(status(id).en).toBe(`${n.en} on ${fmtDate(at, "en")} · RSN-REL-1`);
  });

  it("before the decision is recorded, while agencies only view: filed, arrived or arriving", () => {
    const id = sentIn();
    expect(agencyViewWords(file(id), AT)).toEqual({ en: `Arrives on ${fmtDate("2027-03-15", "en")}`, ar: `تصل في ${fmtDate("2027-03-15", "ar")}` });
    expect(agencyViewWords(file(id), "2027-03-20T09:00:00.000Z").en).toBe(`Arrived on ${fmtDate("2027-03-15", "en")}`);
    file(id).declaration.tempNo = "TMP-77";
    expect(agencyViewWords(file(id), AT)).toEqual({ en: "Filed in the customs system as TMP-77", ar: "قُدّم في النظام الجمركي برقم TMP-77" });
    // who records the decision from the agency's notice, and once recorded, who did
    expect(decisionRecordWords(st, file(id)).en).toMatch(/^You decide in your own system/);
    expect(decisionRecordWords(st, file(id), { org: "tpartner" })).toEqual({ en: `Recorded by ${st.orgs.tpartner.short.en} from your notice.`, ar: `سجّلها المخلّص ${st.orgs.tpartner.short.ar} من إشعاركم.` });
  });
});

describe("what the agency asks for a document found wrong", () => {
  it("a certificate from whoever issued it, the supplier's own papers amended; before arrival, before the goods arrive", () => {
    const found = [{ key: "a", label: { en: "", ar: "" }, state: "fail" as const, detail: { en: "No reference number", ar: "لا رقم مرجعي" }, rule: { en: "", ar: "" }, cite: [] }];
    expect(askAgainText("PHYTO", found, true).en).toBe("No reference number. Please send a replacement from the authority that issued it before the goods arrive.");
    expect(askAgainText("PL", found, false).en).toBe("No reference number. Please send an amended one.");
    // (nothing it found to cite: only what it asks for, never a sentence opening on a stop; run on the history, D744)
    expect(askAgainText("PL", [], true)).toEqual({ en: "Please send an amended one before the goods arrive.", ar: "يرجى إرسال نسخة معدّلة قبل وصول البضاعة." });
    expect(askAgainText("PL", [{ ...found[0], state: "pass" as never }], false).en).toBe("Please send an amended one.");
    expect(askAgainWords(["PHYTO"]).en).toBe("Ask for a replacement phytosanitary certificate");
    expect(askAgainWords(["PL"]).en).toBe("Ask for an amended packing list");
    expect(askAgainWords(["PL", "PHYTO"]).en).toBe("Ask for the 2 documents again");
  });
});

describe("the agency's plan and its record", () => {
  it("names where it checks the goods, what it plans for the importer and broker, and what a refusal does", () => {
    const id = sentIn();
    expect(placesFor(file(id), "quarantine")).toEqual([{ en: "Veterinary quarantine, Big Port of Saint Petersburg", ar: "المحجر البيطري، Big Port of Saint Petersburg" }]);
    expect(placesFor(file(id))[0].en).toBe("Inspection yard, Big Port of Saint Petersburg");
    const on = "2027-03-16T06:00:00.000Z";
    const note = agencyNoteWords(st.orgs.rsn, { views: [], booked: { kind: "sample", on, place: { en: "Inspection yard, Big Port of Saint Petersburg", ar: "ساحة المعاينة، Big Port of Saint Petersburg" }, by: "p-pkuznetsov", at: AT }, checked: { by: "p-pkuznetsov", at: AT } });
    expect(note?.en).toBe(`Sampling expected ${fmtDate(on, "en")}, Inspection yard, Big Port of Saint Petersburg · Rosselkhoznadzor checked the documents`);
    expect(agencyNoteWords(st.orgs.rsn, { views: [] })).toBeUndefined();
    expect(refusalRecordWords(st.orgs.rsn, st.orgs.ningbo.short).en).toBe(`A refusal goes on ${st.orgs.ningbo.short.en}'s record: its next consignments come under enhanced laboratory control.`.replace(/s's record/, "s' record"));
    expect(refusalRecordWords(st.orgs.rpn).en).toBe("A refusal goes on the supplier's record, shown on its next files.");
    expect(refusedTimesWords(1).en).toBe("Refused by you once");
    expect(refusedTimesWords(3)).toEqual({ en: "Refused by you 3 times", ar: "رفضتم شحناته 3 مرات" });
    expect(liftedWords({ at: AT, by: "p-belova", circular: { ref: "RSN-C-9", issued: AT } } as never).en).toBe(`lifted by RSN-C-9, ${fmtDate(AT, "en")}`);
  });
});
