import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { awaitingRelease, isClosed, stage } from "@core/engine";
import { planFor } from "@core/plan";
import { canRecordRelease } from "@core/policy";
import { viewFor } from "@core/view";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { homeDay } from "../../web/src/lib/format";
import { numberBlockers } from "@core/procedure";

// The last step on Sila: the broker files the approved declaration in the customs system and records the number the customs system
// gave it. Anyone at the file's brokerage may record it, once, and only after the authorised signatory's approval; what
// customs decides on it stays in the customs system.

const AT = "2026-10-01T09:00:00.000Z";
const OPEN = "SF-26-0398"; // prepared, waiting for the authorised signatory's approval
const imp = { org: "gorizont", person: "p-sokolova" }, broker = { org: "tpartner", person: "p-orlov" };
let st: State, now = Date.now();
const file = () => st.shipments.find((s) => s.id === OPEN)!;
const DAY = 86_400_000;
/** a registration number as customs gives it: this file's post (Sheremetyevo's cargo post), on a day (today) */
const no = (t = now, code = "10005020", n = "3118204") => { const d = homeDay(t); return `${code}/${d.slice(8, 10)}${d.slice(5, 7)}${d.slice(2, 4)}/${n}`; };

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); now = Date.now(); setEnv({ now: () => now }); st = seed(AT); });

describe("recording the filing in the customs system", () => {
  it("waits for the authorised signatory's approval", () => {
    expect(() => COMMANDS.recordFiled(st, broker, OPEN, no())).toThrow(/approves the declaration first/);
  });

  it("is the file's broker's to record, with a number as the customs system shows it", () => {
    COMMANDS.approveDeclaration(st, broker, OPEN);
    expect(() => COMMANDS.recordFiled(st, imp, OPEN, no())).toThrow(/Only the file's broker/);
    // (customs' form: the office's 8-digit code, a real day as DDMMYY, the 7-digit number)
    for (const n of ["  ", "DT-2026-417", "1021617/111026/3118204", "10216170/311126/3118204", "10216170/111026/311820"])
      expect(() => COMMANDS.recordFiled(st, broker, OPEN, n), n).toThrow(/registration number/);
    // given by the file's post (or the centre that registers for it), on a day from the approval to today there: each
    // wrong part said, under the field and in the refusal (QA WL-02, LB-16)
    const why = (n: string) => numberBlockers(file(), n).map((x) => x.code);
    expect(why(no())).toEqual([]);
    expect(why(no(now, "10228020"))).toEqual(["other_office"]);
    expect(numberBlockers(file(), no(now, "10228020"))[0].reason.ru).toBe("Номер присвоен таможенным органом с кодом 10228020, а декларацию по досье регистрирует Таможенный пост Аэропорт Шереметьево (грузовой) (10005020)");
    expect(why("10005020/150199/0000001")).toEqual(["before_approval"]);
    expect(why(no(now + DAY))).toEqual(["day_to_come"]);
    expect(() => COMMANDS.recordFiled(st, broker, OPEN, "10702030/150199/0000001")).toThrow(expect.objectContaining({ code: "other_office" }));
    expect(() => COMMANDS.recordFiled(st, broker, OPEN, no(now + DAY))).toThrow(expect.objectContaining({ code: "day_to_come" }));
  });

  it("records the number once; the file reads filed, still declared", () => {
    COMMANDS.approveDeclaration(st, broker, OPEN);
    COMMANDS.recordFiled(st, broker, OPEN, ` ${no()} `);
    const d = file().declaration;
    expect(d.state).toBe("filed");
    expect(d.tempNo).toBe(no());
    expect(d.filedAt).toBeDefined();
    expect(stage(file())).toBe("declared");
    expect(file().events.at(-1)?.action.en).toBe(`Filed in the customs system · goods declaration ${no()}`);
    expect(() => COMMANDS.recordFiled(st, broker, OPEN, no(now, "10005020", "3999999"))).toThrow(/already recorded/);
  });

  it("after the filing, the broker may record what the customs system shows: the examination and the release", () => {
    // (what follows the filing: a later stage, off in the MVP)
    setEnv({ afterFiling: true });
    expect(() => COMMANDS.recordAfterFiling(st, broker, OPEN, "release", { ref: "REL-2026-1" })).toThrow(/once the declaration is filed/);
    COMMANDS.approveDeclaration(st, broker, OPEN);
    COMMANDS.recordFiled(st, broker, OPEN, no());
    expect(() => COMMANDS.recordAfterFiling(st, imp, OPEN, "release", { ref: "REL-2026-1" })).toThrow(/Customs or the file's broker/);
    expect(() => COMMANDS.recordAfterFiling(st, broker, OPEN, "examination", { result: "differs" })).toThrow(/what differed/);
    COMMANDS.recordAfterFiling(st, broker, OPEN, "examination", { result: "differs", note: "12 cartons more than declared" });
    COMMANDS.recordAfterFiling(st, broker, OPEN, "release", { ref: "rel-2026-1" });
    const d = file().declaration;
    expect(d.examination).toMatchObject({ result: "differs", note: "12 cartons more than declared", org: "tpartner" });
    expect(d.release).toMatchObject({ ref: "REL-2026-1", org: "tpartner" });
    // the decision stays customs': the file stays filed, and the history says who recorded what
    expect(d.state).toBe("filed");
    expect(file().events.at(-1)?.action.en).toBe("Released by customs · REL-2026-1");
  });

  it("a filing that came to nothing is the broker's to record, with customs' decision: the declaration is a draft again, its number kept, and a new one is filed (ТК ЕАЭС ст. 111 п. 7, 113 п. 1, 2, 7, 125; QA WL-03)", () => {
    expect(() => COMMANDS.recordFilingUndone(st, broker, OPEN, "withdrawn", { ref: "RAZR-26-17" })).toThrow(expect.objectContaining({ code: "not_now" }));
    COMMANDS.approveDeclaration(st, broker, OPEN);
    COMMANDS.recordFiled(st, broker, OPEN, no());
    expect(() => COMMANDS.recordFilingUndone(st, imp, OPEN, "withdrawn", { ref: "RAZR-26-17" })).toThrow(expect.objectContaining({ code: "not_now" }));
    expect(() => COMMANDS.recordFilingUndone(st, broker, OPEN, "withdrawn", { ref: " " })).toThrow(expect.objectContaining({ code: "bad_number" }));
    COMMANDS.recordFilingUndone(st, broker, OPEN, "withdrawn", { ref: "razr-26-17" });
    const d = file().declaration;
    expect(d.state).toBe("draft");
    expect(d.tempNo).toBeUndefined();
    expect(d.undone).toEqual([expect.objectContaining({ how: "withdrawn", no: no(), ref: "RAZR-26-17", org: "tpartner" })]);
    expect(isClosed(file())).toBe(false);
    expect(file().events.at(-1)?.action.en).toBe(`Declaration ${no()} withdrawn with customs' permission · RAZR-26-17`);
    expect(() => COMMANDS.recordFilingUndone(st, broker, OPEN, "refused", { ref: "OTK-1" })).toThrow(expect.objectContaining({ code: "not_now" }));
    // the new declaration, approved again and filed under its own number
    COMMANDS.approveDeclaration(st, broker, OPEN);
    COMMANDS.recordFiled(st, broker, OPEN, no(now, "10005020", "3999999"));
    expect(file().declaration).toMatchObject({ state: "filed", tempNo: no(now, "10005020", "3999999"), undone: [expect.objectContaining({ no: no() })] });
  });
});

// Once its broker approved the declaration, the file waits for customs' release: the importer marks it with one button,
// its goods and its file to close, and the file stays on both desks until then; the number the customs system gives is
// the broker's to record if it wants, and nothing waits on it (the owner, 6 November).
describe("marking the goods released", () => {
  // (this file's importer)
  const owner = { org: "dalprodukt", person: "p-slebedev" };
  const approved = () => COMMANDS.approveDeclaration(st, broker, OPEN);
  const filed = () => { approved(); COMMANDS.recordFiled(st, broker, OPEN, no()); };

  it("is open to the importer alone, once the declaration is approved, with or without the customs system's number", () => {
    expect(canRecordRelease(st, owner, file())).toBe(false);
    expect(() => COMMANDS.recordRelease(st, owner, OPEN)).toThrow(expect.objectContaining({ code: "not_now" }));
    approved();
    expect(canRecordRelease(st, owner, file())).toBe(true);
    expect(canRecordRelease(st, broker, file())).toBe(false);
    expect(() => COMMANDS.recordRelease(st, broker, OPEN)).toThrow(expect.objectContaining({ code: "not_now" }));
    expect(canRecordRelease(st, { org: "ningbo", person: "p-chen" }, file())).toBe(false);
    COMMANDS.recordFiled(st, broker, OPEN, no());
    expect(awaitingRelease(file())).toBe(true);
    expect(canRecordRelease(st, owner, file())).toBe(true);
    expect(canRecordRelease(st, broker, file())).toBe(false);
  });

  it("the importer marks it once; the broker is told, and the file closes on it", () => {
    filed();
    COMMANDS.recordRelease(st, owner, OPEN);
    const d = file().declaration;
    expect(d.release).toMatchObject({ org: "dalprodukt", by: "p-slebedev" });
    expect(d.state).toBe("filed");
    expect(awaitingRelease(file())).toBe(false);
    expect(file().events.at(-1)?.action.en).toBe("Released by customs");
    expect(st.notices.some((n) => n.org === "tpartner" && /marked the goods released by customs · /.test(n.title.en) && n.title.en.endsWith(OPEN))).toBe(true);
    expect(canRecordRelease(st, owner, file())).toBe(false);
    expect(() => COMMANDS.recordRelease(st, owner, OPEN)).toThrow(expect.objectContaining({ code: "not_now" }));
  });

  it("the importer's step is to mark it from the approval on; the broker's, to file it and then that it is filed or released", () => {
    const step = (org: string) => {
      const v = viewFor(st, org), s = v.shipments.find((x) => x.id === OPEN)!, o = v.orgs[org], p = Object.values(v.people).find((x) => x.org === org)!;
      return planFor(s, { ws: o.kind === "broker" ? "broker" : "trade", org: o, person: p, actor: { org, person: p.id }, admin: true, licensed: true, st: v } as never, Date.parse(AT), { L: (x: { en: string }) => x.en, lang: "en", tx: (en: string) => en } as never);
    };
    approved();
    expect(step("dalprodukt")).toMatchObject({ tone: "do", title: "Mark the goods released once customs releases them", primary: { kind: "released", label: "Mark as released" } });
    expect(step("tpartner")).toMatchObject({ tone: "do", title: "File the customs declaration in the customs system" });
    expect(step("tpartner").body).toMatch(/marks the goods released once customs releases them\.$/);
    COMMANDS.recordFiled(st, broker, OPEN, no());
    expect(step("dalprodukt")).toMatchObject({ tone: "do", primary: { kind: "released" } });
    expect(step("tpartner")).toMatchObject({ tone: "done", title: "Filed in the customs system" });
    expect(step("tpartner").primary?.kind).not.toBe("released");
    COMMANDS.recordRelease(st, owner, OPEN);
    expect(step("tpartner")).toMatchObject({ tone: "done", title: "Released by customs" });
    expect(step("dalprodukt")).toMatchObject({ tone: "done", title: "Released by customs" });
  });

  it("is no earlier than the declaration's registration, where its number is recorded, nor the number later than the release (QA WL-01)", () => {
    const day = (t: number) => homeDay(t);
    approved();
    now += DAY;
    COMMANDS.recordFiled(st, broker, OPEN, no());
    expect(() => COMMANDS.recordRelease(st, owner, OPEN, { on: day(now - DAY) })).toThrow(expect.objectContaining({ code: "before_registration" }));
    COMMANDS.recordRelease(st, owner, OPEN, { on: day(now) });
    // the other way: released first, a number registered after it doesn't fit
    st = seed(AT);
    approved();
    COMMANDS.recordRelease(st, owner, OPEN, { on: day(now) });
    now += DAY;
    expect(() => COMMANDS.recordFiled(st, broker, OPEN, no())).toThrow(expect.objectContaining({ code: "after_release" }));
    COMMANDS.recordFiled(st, broker, OPEN, no(now - DAY));
  });

  it("marked released straight after the approval, with no number recorded, the file reads released all the same", () => {
    approved();
    COMMANDS.recordRelease(st, owner, OPEN);
    expect(file().declaration).toMatchObject({ state: "approved", release: { org: "dalprodukt" } });
    expect(awaitingRelease(file())).toBe(false);
  });
});
