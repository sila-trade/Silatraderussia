import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { isDeclared, isOpen, runChecks } from "@core/engine";
import { declarationCard } from "@core/declaration-card";
import { isLicensed } from "@core/roles";
import { customsAt, docRef } from "@core/catalog";
import { stepsOf } from "@core/process";
import { partiesUsingWords } from "@core/plan";
import { goodsName, lineOf } from "@core/tariff";
import { govUses } from "@core/gov";
import { CUSTOMS } from "@core/view";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import type { Shipment, State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// The by-hand run on Test after batch AG, run G (10 Nov, SF-26-01178: stainless steel kitchen storage racks by sea
// from Ningbo, CIF Big Port of Saint Petersburg, open account; the file's broker gives the goods their code). What the screens did
// wrongly, held here.

const AT = "2026-11-10T09:00:00.000Z";
let st: State;
beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, sandbox: true, now: () => Date.parse(AT) }); st = seed(AT); });

describe("run G", () => {
  it("the broker's change of a goods code is on record by its codes, from what to what, in the history and the notice", () => {
    const s = st.shipments.find((x) => !!x.broker && !isDeclared(x) && x.checklist.some((i) => i.type === "INV" && !!i.doc) && !x.checklist.some((i) => i.state === "needs_correction") && runChecks(st, x).every((c) => c.state !== "fail"))!;
    const inv = st.docs[s.checklist.find((i) => i.type === "INV" && !!i.doc)!.doc!];
    inv.lines ??= s.lines.map((l) => ({ ...l }));
    const broker = { org: s.broker!, person: Object.values(st.people).find((p) => p.org === s.broker && !p.left)!.id };
    const was = s.lines[0].hs, to = was === "940320500002" ? "940320909999" : "940320500002";
    const dot = (x: string) => x.replace(/^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})$/, "$1.$2.$3.$4.$5");
    COMMANDS.correctDetails(st, broker, s.id, { codes: [to, ...s.lines.slice(1).map((l) => l.hs)] });
    const f = st.shipments.find((x) => x.id === s.id)!;
    expect(f.events.at(-1)!.action.en).toBe(`Details corrected: goods; code ${dot(was)} → ${dot(to)}`);
    const told = st.mails.find((m) => m.to === s.importer && m.shipment === s.id && /corrected the shipment.s details · /.test(m.subject.en))!;
    expect(told.lines?.map((l) => l.en)).toContain(`Tariff code: ${dot(was)} → ${dot(to)}`);
    // a classification is the importer's side's: the supplier, whose invoice stays as it is, isn't told its goods changed
    expect(st.mails.some((m) => m.to === s.exporter && m.shipment === s.id && /corrected the shipment.s details · /.test(m.subject.en))).toBe(false);
  });

  it("a code changed under the same goods' name says the code alone, no goods line from a name to itself (manual run E1)", () => {
    const s = st.shipments.find((x) => !!x.broker && !isDeclared(x) && x.checklist.some((i) => i.type === "INV" && !!i.doc) && !x.checklist.some((i) => i.state === "needs_correction") && runChecks(st, x).every((c) => c.state !== "fail"))!;
    const inv = st.docs[s.checklist.find((i) => i.type === "INV" && !!i.doc)!.doc!];
    inv.lines ??= s.lines.map((l) => ({ ...l }));
    const broker = { org: s.broker!, person: Object.values(st.people).find((p) => p.org === s.broker && !p.left)!.id };
    const rest = s.lines.slice(1).map((l) => l.hs);
    COMMANDS.correctDetails(st, broker, s.id, { codes: ["690721000000", ...rest] });
    const goods = st.shipments.find((x) => x.id === s.id)!.goods.en;
    const mails = st.mails.length;
    COMMANDS.correctDetails(st, broker, s.id, { codes: ["690722000000", ...rest] });
    expect(st.shipments.find((x) => x.id === s.id)!.goods.en).toBe(goods);
    // (the newest first: notify puts each new e-mail at the head)
    const told = st.mails.slice(0, st.mails.length - mails).filter((m) => m.to === s.importer && m.shipment === s.id);
    expect(told.map((m) => [m.subject.en, m.lines?.map((l) => l.en)])).toEqual([[expect.stringMatching(/corrected the shipment.s details/), ["Tariff code: 6907.21.00.00.00 → 6907.22.00.00.00"]]]);
  });

  it("a licensed broker signing in one go sees what the checks only flag before it signs: a container whose check digit fails", () => {
    const s = st.shipments.find((x) => x.mode === "sea" && !!x.broker && x.declaration.state === "not_ready" && x.checklist.some((i) => ["BL", "SWB"].includes(i.type) && !!i.doc)
      && Object.values(st.people).some((p) => p.org === x.broker && isLicensed(p)))!;
    const who = Object.values(st.people).find((p) => p.org === s.broker && isLicensed(p))!;
    // (nothing out for correction: the bill's container flag is its own, not folded into an ask to correct the bill)
    s.checklist = s.checklist.map((i) => (i.state === "needs_correction" ? { ...i, state: "checked", reason: undefined } : i));
    s.refs = { ...s.refs, container: "ASLU1178013" };
    s.checks = runChecks(st, s);
    expect(s.checks.find((c) => c.key === "references")?.state).toBe("warn");
    const card = declarationCard(st, s, { org: s.broker!, person: who.id });
    expect(card.sign?.flagged.map((x) => x.en)).toContainEqual(expect.stringMatching(/^Container ASLU1178013 on the .+: its check digit should be 8$/));
  });

  it("a licensed broker whose signing waits for the delivery order isn't told every document is in (D381)", () => {
    const s = st.shipments.find((x) => x.mode === "sea" && !!x.broker && x.declaration.state === "not_ready" && x.checklist.some((i) => i.type === "DO" && isOpen(i))
      && Object.values(st.people).some((p) => p.org === x.broker && isLicensed(p)))!;
    const who = Object.values(st.people).find((p) => p.org === s.broker && isLicensed(p))!;
    // (everything else in and checked)
    s.checklist = s.checklist.map((i) => (i.type === "DO" ? i : { ...i, state: "checked", reason: undefined, doc: undefined, held: undefined }));
    s.checks = runChecks(st, s);
    const card = declarationCard(st, s, { org: s.broker!, person: who.id });
    expect(card.sign?.held.map((x) => x.en)).toContainEqual(expect.stringMatching(/^The delivery order isn't in yet/));
    expect(card.sign?.lead.en).not.toMatch(/^Every document is in/);
    expect(card.sign?.lead.en).toBe("The other documents are in and checked. Review what you sign: the values and the documents as filed.");
  });

  it("a document is named with its number, or by its name alone where it carries none: never \"Inspection report : …\"", () => {
    const name = { en: "Inspection report", ar: "تقرير الفحص" };
    expect(docRef(name, "").en).toBe("Inspection report");
    expect(docRef(name, undefined).ar).toBe("تقرير الفحص");
    expect(docRef(name, " KTIR-1102 ").en).toBe("Inspection report KTIR-1102");
  });

  it("the importer's undertaking not to dispose of chemicals is among its permits and approvals, and customs uses it", () => {
    const base = st.shipments[0];
    const nd = { key: "x-nodispose", type: "NODISPOSE", owner: base.importer, state: "pending", label: { en: "Undertaking not to dispose (chemicals)", ar: "تعهد بعدم التصرف (المواد الكيميائية)" }, due: "before_declaration" };
    const s = { ...base, checklist: [...base.checklist, nd] } as never as Shipment;
    const steps = stepsOf(s, Date.parse(AT));
    expect(steps.find((x) => x.key === "approvals")?.items.map((i) => i.key)).toContain("x-nodispose");
    expect(steps.find((x) => x.key === "supplier")?.items.map((i) => i.key) ?? []).not.toContain("x-nodispose");
    expect(govUses(st, CUSTOMS)).toContain("NODISPOSE");
  });

  it("the parties a document goes to name the broker by its role without a comma: never three parties to the eye", () => {
    const s = st.shipments.find((x) => !!x.broker)!;
    const w = partiesUsingWords(st, s, [CUSTOMS, s.broker!]);
    // (customs by its one name, "Baltic customs post (electronic declaration centre)": D690)
    expect(w.en).toBe(`${customsAt(s.post).en} and your broker ${st.orgs[s.broker!].short.en}`);
    expect(w.en).not.toMatch(/your broker,/);
    expect(w.ar).toMatch(/ ومخلّصكم /);
  });

  it("two goods names, the first a plain pair, read as one list: never \"Spades and shovels and mattocks…\"", () => {
    expect(goodsName([lineOf("820110000000")!, lineOf("820130000000")!]).en).toBe("Spades, shovels, mattocks, picks, hoes and rakes");
    expect(goodsName([lineOf("820110000000")!, lineOf("820140000000")!]).en).toBe("Spades, shovels, axes, bill hooks and similar hewing tools");
    // (a first name that isn't a plain pair joins as before)
    expect(goodsName([lineOf("940320900001")!, lineOf("940320909999")!]).en).toBe("Fixed shelves for shops and metal furniture");
  });
});
