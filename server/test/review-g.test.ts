import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { isDeclared, isOpen, runChecks } from "@core/engine";
import { declarationCard } from "@core/declaration-card";
import { preliminaryLapse } from "@core/procedure";
import { isLicensed } from "@core/roles";
import { customsAt, docRef } from "@core/catalog";
import { partiesUsingWords } from "@core/plan";
import { goodsName, lineOf } from "@core/tariff";
import { CUSTOMS } from "@core/view";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import type { State } from "@core/types";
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
    const was = s.lines[0].hs, to = was === "9403202001" ? "9403208009" : "9403202001";
    const dot = (x: string) => x.replace(/^(\d{4})(\d{2})(\d{3})(\d)$/, "$1 $2 $3 $4");
    COMMANDS.correctDetails(st, broker, s.id, { codes: [to, ...s.lines.slice(1).map((l) => l.hs)] });
    const f = st.shipments.find((x) => x.id === s.id)!;
    expect(f.events.at(-1)!.action.en).toBe(`Details corrected: goods; code ${dot(was)} → ${dot(to)}`);
    const told = st.notices.find((n) => n.org === s.importer && n.shipment === s.id && /corrected the shipment.s details/.test(n.title.en))!;
    expect(told.body.en).toContain(`Tariff code: ${dot(was)} → ${dot(to)}`);
    // a classification is the importer's side's: the supplier, whose invoice stays as it is, isn't told its goods changed
    expect(st.notices.some((n) => n.org === s.exporter && n.shipment === s.id && /corrected the shipment.s details/.test(n.title.en))).toBe(false);
  });

  it("a code changed under the same goods' name says the code alone, no goods line from a name to itself (manual run E1)", () => {
    const s = st.shipments.find((x) => !!x.broker && !isDeclared(x) && x.checklist.some((i) => i.type === "INV" && !!i.doc) && !x.checklist.some((i) => i.state === "needs_correction") && runChecks(st, x).every((c) => c.state !== "fail"))!;
    const inv = st.docs[s.checklist.find((i) => i.type === "INV" && !!i.doc)!.doc!];
    inv.lines ??= s.lines.map((l) => ({ ...l }));
    const broker = { org: s.broker!, person: Object.values(st.people).find((p) => p.org === s.broker && !p.left)!.id };
    const rest = s.lines.slice(1).map((l) => l.hs);
    COMMANDS.correctDetails(st, broker, s.id, { codes: ["6907211000", ...rest] });
    const goods = st.shipments.find((x) => x.id === s.id)!.goods.en;
    const notices = st.notices.length;
    COMMANDS.correctDetails(st, broker, s.id, { codes: ["6907221000", ...rest] });
    expect(st.shipments.find((x) => x.id === s.id)!.goods.en).toBe(goods);
    // (the newest first: notify puts each new notice at the head)
    const told = st.notices.slice(0, st.notices.length - notices).filter((n) => n.org === s.importer && n.shipment === s.id);
    expect(told.map((n) => n.title.en)).toEqual([expect.stringMatching(/corrected the shipment.s details/)]);
    expect(told[0].body.en).toContain("Tariff code: 6907 21 100 0 → 6907 22 100 0");
    expect(told[0].body.en).not.toMatch(/Goods: /);
  });

  it("an authorised signatory signing in one go sees what the checks only flag before it signs: a container whose check digit fails", () => {
    const s = st.shipments.find((x) => x.mode === "sea" && !!x.broker && x.declaration.state === "not_ready" && x.checklist.some((i) => ["BL", "SWB"].includes(i.type) && !!i.doc)
      && Object.values(st.people).some((p) => p.org === x.broker && isLicensed(p)))!;
    const who = Object.values(st.people).find((p) => p.org === s.broker && isLicensed(p))!;
    // (nothing out for correction: the bill's container flag is its own, not folded into an ask to correct the bill)
    s.checklist = s.checklist.map((i) => (i.state === "needs_correction" ? { ...i, state: "checked", reason: undefined } : i));
    s.refs = { ...s.refs, container: "ASLU1178013" };
    s.checks = runChecks(st, s);
    expect(s.checks.find((c) => c.key === "references")?.state).toBe("warn");
    const card = declarationCard(st, s, { org: s.broker!, person: who.id });
    expect(card.sign?.fix.map((x) => x.title.en)).toContainEqual(expect.stringMatching(/^Container ASLU1178013 on the .+: its check digit should be 8$/));
  });

  it("the signer reads what the procedure says to it alone: a declaration filed today that lapses before the goods arrive (RA-69)", () => {
    const s = st.shipments.find((x) => !!x.broker && x.declaration.state === "not_ready" && Object.values(st.people).some((p) => p.org === x.broker && isLicensed(p)))!;
    const who = Object.values(st.people).find((p) => p.org === s.broker && isLicensed(p))!;
    // (counted from the file's today at its post, as the procedure counts it)
    const today = Date.parse(preliminaryLapse({ ...s, eta: "2099-01-01T00:00:00.000Z" })!.from);
    const said = (days: number) => { s.eta = new Date(today + days * 86_400_000).toISOString(); return declarationCard(st, s, { org: s.broker!, person: who.id }).sign?.fix.map((x) => x.title.en).join(" ") ?? ""; };
    expect(said(43)).toMatch(/more than 30 days after a declaration registered today/);
    expect(said(20)).not.toMatch(/more than 30 days/);
  });

  it("an authorised signatory's signing never waits for the delivery order: every other document in, every document is in for it (D381)", () => {
    const s = st.shipments.find((x) => x.mode === "sea" && !!x.broker && x.declaration.state === "not_ready" && x.checklist.some((i) => i.type === "DO" && isOpen(i))
      && Object.values(st.people).some((p) => p.org === x.broker && isLicensed(p)))!;
    const who = Object.values(st.people).find((p) => p.org === s.broker && isLicensed(p))!;
    // (everything else in and checked)
    s.checklist = s.checklist.map((i) => (i.type === "DO" ? i : { ...i, state: "checked", reason: undefined, doc: undefined, held: undefined }));
    s.checks = runChecks(st, s);
    const card = declarationCard(st, s, { org: s.broker!, person: who.id });
    expect(card.sign?.held.map((x) => x.en).join(" ")).not.toMatch(/delivery order/);
    expect(card.sign?.orderFirst).toBeUndefined();
  });

  it("a document is named with its number, or by its name alone where it carries none: never \"Inspection report : …\"", () => {
    const name = { en: "Inspection report" };
    expect(docRef(name, "").en).toBe("Inspection report");
    expect(docRef(name, " INS-1102 ").en).toBe("Inspection report INS-1102");
  });

  it("the parties a document goes to name the broker by its role without a comma: never three parties to the eye", () => {
    const s = st.shipments.find((x) => !!x.broker)!;
    const w = partiesUsingWords(st, s, [CUSTOMS, s.broker!]);
    // (customs by its one name, "Baltic customs post (electronic declaration centre)": D690)
    expect(w.en).toBe(`${customsAt(s.post).en} and your broker ${st.orgs[s.broker!].short.en}`);
    expect(w.en).not.toMatch(/your broker,/);
  });

  it("two goods names read as one list, joined once", () => {
    const n = goodsName([lineOf("8201100000")!, lineOf("8201300000")!]).ru!;
    expect(n).toMatch(/^Лопаты/);
    // (one "и" joins the two lines; each line's own words keep theirs)
    expect(n).toMatch(/ и лопаты|и мотыги|и кирки|Лопаты.* и /);
  });

});
