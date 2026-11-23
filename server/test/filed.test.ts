import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { awaitingRelease, stage } from "@core/engine";
import { planFor } from "@core/plan";
import { canRecordRelease } from "@core/policy";
import { viewFor } from "@core/view";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// The last step on Sila: the broker files the approved declaration in the customs system and records the number the customs system
// gave it. Anyone at the file's brokerage may record it, once, and only after the licensed broker's approval; what
// customs decides on it stays in the customs system.

const AT = "2026-10-01T09:00:00.000Z";
const OPEN = "SF-26-0398"; // prepared, waiting for the licensed broker's approval
const imp = { org: "gulf", person: "p-fatima" }, broker = { org: "mirqab", person: "p-khalid" };
let st: State;
const file = () => st.shipments.find((s) => s.id === OPEN)!;

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); st = seed(AT); });

describe("recording the filing in the customs system", () => {
  it("waits for the licensed broker's approval", () => {
    expect(() => COMMANDS.recordFiled(st, broker, OPEN, "IM-2026-118204")).toThrow(/approves the declaration first/);
  });

  it("is the file's broker's to record, with a number as the customs system shows it", () => {
    COMMANDS.approveDeclaration(st, broker, OPEN);
    expect(() => COMMANDS.recordFiled(st, imp, OPEN, "IM-2026-118204")).toThrow(/Only the file's broker/);
    expect(() => COMMANDS.recordFiled(st, broker, OPEN, "  ")).toThrow(/temporary declaration number/);
  });

  it("records the number once; the file reads filed, still declared", () => {
    COMMANDS.approveDeclaration(st, broker, OPEN);
    COMMANDS.recordFiled(st, broker, OPEN, " im-2026-118204 ");
    const d = file().declaration;
    expect(d.state).toBe("filed");
    expect(d.tempNo).toBe("IM-2026-118204");
    expect(d.filedAt).toBeDefined();
    expect(stage(file())).toBe("declared");
    expect(file().events.at(-1)?.action.en).toBe("Filed in the customs system · temporary declaration IM-2026-118204");
    expect(() => COMMANDS.recordFiled(st, broker, OPEN, "IM-2026-999999")).toThrow(/already recorded/);
  });

  it("after the filing, the broker may record what the customs system shows: the examination and the release", () => {
    // (what follows the filing: a later stage, off in the MVP)
    setEnv({ afterFiling: true });
    expect(() => COMMANDS.recordAfterFiling(st, broker, OPEN, "release", { ref: "REL-2026-1" })).toThrow(/once the declaration is filed/);
    COMMANDS.approveDeclaration(st, broker, OPEN);
    COMMANDS.recordFiled(st, broker, OPEN, "IM-2026-118204");
    expect(() => COMMANDS.recordAfterFiling(st, imp, OPEN, "release", { ref: "REL-2026-1" })).toThrow(/Customs or the file's broker/);
    expect(() => COMMANDS.recordAfterFiling(st, broker, OPEN, "examination", { result: "differs" })).toThrow(/what differed/);
    COMMANDS.recordAfterFiling(st, broker, OPEN, "examination", { result: "differs", note: "12 cartons more than declared" });
    COMMANDS.recordAfterFiling(st, broker, OPEN, "release", { ref: "rel-2026-1" });
    const d = file().declaration;
    expect(d.examination).toMatchObject({ result: "differs", note: "12 cartons more than declared", org: "mirqab" });
    expect(d.release).toMatchObject({ ref: "REL-2026-1", org: "mirqab" });
    // the decision stays customs': the file stays filed, and the history says who recorded what
    expect(d.state).toBe("filed");
    expect(file().events.at(-1)?.action.en).toBe("Released by customs · REL-2026-1");
  });
});

// Once its broker approved the declaration, the file waits for customs' release: the importer marks it with one button,
// its goods and its file to close, and the file stays on both desks until then; the number the customs system gives is
// the broker's to record if it wants, and nothing waits on it (the owner, 6 November).
describe("marking the goods released", () => {
  // (this file's importer)
  const owner = { org: "dhow", person: "p-saud" };
  const approved = () => COMMANDS.approveDeclaration(st, broker, OPEN);
  const filed = () => { approved(); COMMANDS.recordFiled(st, broker, OPEN, "IM-2026-118204"); };

  it("is open to the importer alone, once the declaration is approved, with or without the customs system's number", () => {
    expect(canRecordRelease(st, owner, file())).toBe(false);
    expect(() => COMMANDS.recordRelease(st, owner, OPEN)).toThrow(expect.objectContaining({ code: "not_now" }));
    approved();
    expect(canRecordRelease(st, owner, file())).toBe(true);
    expect(canRecordRelease(st, broker, file())).toBe(false);
    expect(() => COMMANDS.recordRelease(st, broker, OPEN)).toThrow(expect.objectContaining({ code: "not_now" }));
    expect(canRecordRelease(st, { org: "ningbo", person: "p-chen" }, file())).toBe(false);
    COMMANDS.recordFiled(st, broker, OPEN, "IM-2026-118204");
    expect(awaitingRelease(file())).toBe(true);
    expect(canRecordRelease(st, owner, file())).toBe(true);
    expect(canRecordRelease(st, broker, file())).toBe(false);
  });

  it("the importer marks it once; the broker is told, and the file closes on it", () => {
    filed();
    COMMANDS.recordRelease(st, owner, OPEN);
    const d = file().declaration;
    expect(d.release).toMatchObject({ org: "dhow", by: "p-saud" });
    expect(d.state).toBe("filed");
    expect(awaitingRelease(file())).toBe(false);
    expect(file().events.at(-1)?.action.en).toBe("Released by customs");
    expect(st.notices.some((n) => n.org === "mirqab" && /marked the goods released by customs · /.test(n.title.en) && n.title.en.endsWith(OPEN))).toBe(true);
    expect(canRecordRelease(st, owner, file())).toBe(false);
    expect(() => COMMANDS.recordRelease(st, owner, OPEN)).toThrow(expect.objectContaining({ code: "not_now" }));
  });

  it("the importer's step is to mark it from the approval on; the broker's, to file it and then that it is filed or released", () => {
    const step = (org: string) => {
      const v = viewFor(st, org), s = v.shipments.find((x) => x.id === OPEN)!, o = v.orgs[org], p = Object.values(v.people).find((x) => x.org === org)!;
      return planFor(s, { ws: o.kind === "broker" ? "broker" : "trade", org: o, person: p, actor: { org, person: p.id }, admin: true, licensed: true, st: v } as never, Date.parse(AT), { L: (x: { en: string }) => x.en, lang: "en", tx: (en: string) => en } as never);
    };
    approved();
    expect(step("dhow")).toMatchObject({ tone: "do", title: "Mark the goods released once customs releases them", primary: { kind: "released", label: "Mark as released" } });
    expect(step("mirqab")).toMatchObject({ tone: "do", title: "File the declaration in the customs system" });
    expect(step("mirqab").body).toMatch(/marks the goods released once customs releases them\.$/);
    COMMANDS.recordFiled(st, broker, OPEN, "IM-2026-118204");
    expect(step("dhow")).toMatchObject({ tone: "do", primary: { kind: "released" } });
    expect(step("mirqab")).toMatchObject({ tone: "done", title: "Filed in the customs system" });
    expect(step("mirqab").primary?.kind).not.toBe("released");
    COMMANDS.recordRelease(st, owner, OPEN);
    expect(step("mirqab")).toMatchObject({ tone: "done", title: "Released by customs" });
    expect(step("dhow")).toMatchObject({ tone: "done", title: "Released by customs" });
  });

  it("marked released straight after the approval, with no number recorded, the file reads released all the same", () => {
    approved();
    COMMANDS.recordRelease(st, owner, OPEN);
    expect(file().declaration).toMatchObject({ state: "approved", release: { org: "dhow" } });
    expect(awaitingRelease(file())).toBe(false);
  });
});
