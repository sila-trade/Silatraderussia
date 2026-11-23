import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { FORM } from "./form";
import { tariffCodes } from "@core/catalog";
import { resetEnv, setEnv } from "@core/env";
import { OPERATOR } from "@core/gov";
import { seed } from "@core/seed";
import type { Rule, State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// A change to the document rules reaches the files running where it applies (docs/build/PRACTICE-REVIEW.md, "Open
// files when a rule changes"): a document now asked is added unless the declaration is approved, one no longer asked
// leaves while nothing was sent for it, and one whose rule changed takes the change while its document isn't in. The
// file's history says so, and the importer and its broker hear it.

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" }, editor = { org: OPERATOR, person: "p-tarasov" }, head = { org: "fts", person: "p-petrov" };
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const item = (id: string, t: string) => file(id).checklist.find((i) => i.type === t);
const told = (org: string, id: string) => st.notices.filter((n) => n.org === org && n.title.en === `Documents needed changed · ${id}`);
const said = (id: string, what: RegExp) => file(id).events.some((e) => what.test(e.action.en));
const open = () => {
  const id = COMMANDS.createShipment(st, imp, {
    mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "USD", incoterm: "CIF Saint Petersburg", payment: "open", billKind: "paper",
    share: true, broker: "tpartner", codes: ["9403301100"],
  }) as string;
  if (file(id).awaitingBroker) COMMANDS.acceptShipment(st, { org: "tpartner", person: "p-orlov" }, id);
  return id;
};
const sds = (layer: Rule["layer"]) => ({ layer, type: "SDS" as const, owner: "exporter" as const, due: "before_shipping" as const, when: {},
  source: { en: "Test", ar: "اختبار" }, note: { en: "Test", ar: "اختبار" } });

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, sandbox: true, now: () => Date.parse(AT) }); st = seed(AT); });

describe("a change to the document rules on running files", () => {
  it("a new rule asks its document on files running, not on one whose declaration is approved", () => {
    const id = open(), done = open();
    file(done).declaration.state = "approved";
    COMMANDS.addRule(st, editor, sds("baseline"));
    expect(item(id, "SDS")).toMatchObject({ owner: "ningbo", state: "to_submit", addedBy: "rules" });
    expect(item(done, "SDS")).toBeUndefined();
    expect(said(id, /^Now also needed: Safety data sheet \(SDS\), from /)).toBe(true);
    expect(told("gorizont", id)).toHaveLength(1);
    // said in a whole sentence, who sends it named (the owner, 9 November: never "the document rules")
    expect(told("gorizont", id)[0].body.en).toBe(`The safety data sheet (SDS) is now also needed, from ${st.orgs.ningbo.short.en}.`);
    expect(told("tpartner", id)).toHaveLength(1);
    expect(told("gorizont", done)).toHaveLength(0);
    // the supplier gives its proforma first: the new document waits on its list until the rest is asked
    expect(st.requests.find((r) => r.shipment === id && r.to === "ningbo")?.keys).toEqual(["PROFORMA"]);
  });

  it("a rule turned off leaves the files where nothing was sent for it, and stays where it was", () => {
    const id = open(), sent = open();
    const ins = item(sent, "INSCERT")!;
    Object.assign(ins, { doc: "D-INS", state: "checked" });
    COMMANDS.toggleRule(st, editor, "T-INSCERT");
    expect(item(id, "INSCERT")).toBeUndefined();
    expect(said(id, /^No longer needed: Insurance certificate/)).toBe(true);
    expect(told("gorizont", id)[0].body.en).toBe("The insurance certificate is no longer needed.");
    expect(item(sent, "INSCERT")).toMatchObject({ doc: "D-INS" });
    expect(told("gorizont", sent)).toHaveLength(0);
    // and on again, it is asked again where it went
    COMMANDS.toggleRule(st, editor, "T-INSCERT");
    expect(item(id, "INSCERT")).toMatchObject({ state: "to_submit" });
  });

  it("a party asked for a document a rule then withdraws hears it no longer owes it; a staff rule may name tariff codes", () => {
    const id = open();
    // the supplier accepted the order: its documents are asked on its request link
    const seller = { org: "ningbo", person: Object.values(st.people).find((p) => p.org === "ningbo" && !p.left)!.id };
    COMMANDS.answerOrder(st, seller, id, true);
    const pi = item(id, "PROFORMA");
    if (pi) FORM.submitDocument(st, seller, id, pi.key, { name: "pi.pdf", size: 1000 }, "link", undefined, { number: "PI-1" });
    COMMANDS.addRule(st, editor, { ...sds("goods"), type: "COA", when: { hs: tariffCodes("9403, 9403.30") } });
    const coa = item(id, "COA")!;
    expect(coa).toMatchObject({ owner: "ningbo", state: "to_submit" });
    const asked = st.requests.find((r) => r.shipment === id && r.to === "ningbo" && r.keys.includes(coa.key));
    expect(asked).toBeDefined();
    COMMANDS.toggleRule(st, editor, coa.rule!);
    expect(item(id, "COA")).toBeUndefined();
    expect(asked!.keys).not.toContain(coa.key);
    const gone = st.notices.filter((n) => n.org === "ningbo" && n.title.en === `No longer needed: Certificate of analysis · ${id}`);
    expect(gone).toHaveLength(1);
    expect(gone[0].title.ar).toBe(`لم تعد مطلوبة: شهادة التحليل · ${id}`);
    // (the importer, on the importer's side, hears it in its own notice, not as one asked)
    expect(st.notices.some((n) => n.org === "gorizont" && n.title.en.startsWith("No longer needed"))).toBe(false);
    expect(tariffCodes("2523 25x")).toEqual([]);
  });

  it("a rule the release changed takes the change on files whose document isn't in", () => {
    // the database held an older wording of the delivery order's rule when the file was opened
    const was = st.rules.find((r) => r.id === "M-DO")!;
    was.due = "before_arrival";
    const id = open();
    expect(item(id, "DO")?.due).toBe("before_arrival");
    COMMANDS.publishRules(st, { org: OPERATOR, person: "" });
    expect(item(id, "DO")?.due).toBe("before_release");
    expect(said(id, /^What is asked for the delivery order was updated/)).toBe(true);
    // a change that leaves who sends it as it was asks nothing of anyone: no notice, so no line in a morning e-mail (the
    // owner, 9 November: four "The document rules changed" lines where nothing had changed for their reader)
    expect(told("gorizont", id)).toHaveLength(0);
    expect(told("tpartner", id)).toHaveLength(0);
  });

  it("a rule Sila adds reaches the files at every post at once: a post's head sets only its notice", () => {
    const id = open();
    COMMANDS.addRule(st, editor, sds("mode"));
    expect(item(id, "SDS")).toMatchObject({ owner: "ningbo", state: "to_submit" });
    COMMANDS.setPostConfig(st, head, "spb", { notice: 3 });
    expect(st.posts.spb).toEqual({ notice: 3, noticeBy: expect.objectContaining({ by: "p-petrov" }) });
    expect(item(id, "SDS")).toMatchObject({ owner: "ningbo", state: "to_submit" });
  });
});
