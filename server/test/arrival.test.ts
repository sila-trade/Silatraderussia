import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { planFor } from "@core/plan";
import { canClose, canRecordRelease } from "@core/policy";
import { arrivalWord } from "@core/arrival";
import { actsNow } from "@core/workflow/acts";
import { isActionable, isLater } from "@core/engine";
import { viewFor } from "@core/view";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import { dtNo } from "./form";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";


// What waits for the goods to arrive (the owner, 6 November): customs releases goods that are here, so the importer
// marks the release once they have arrived, confirming the day and, where it has it, the customs reference; and once
// they have arrived, the deal can't be called off on Sila: they are cleared, sent back or given up to customs under its
// rules, and the file stays open for that.

const AT = "2026-10-01T09:00:00.000Z", DAY = 86_400_000;
let st: State, now = Date.parse(AT);
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const step = (id: string, org: string) => {
  const v = viewFor(st, org), s = v.shipments.find((x) => x.id === id)!, o = v.orgs[org], p = Object.values(v.people).find((x) => x.org === org && !x.left)!;
  return planFor(s, { ws: o.kind === "broker" ? "broker" : "trade", org: o, person: p, actor: { org, person: p.id }, admin: true, licensed: true, st: v } as never, now,
    { L: (x: { en: string }) => x.en, lang: "en", tx: (en: string) => en } as never);
};

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); now = Date.parse(AT); setEnv({ now: () => now }); st = seed(AT); });

describe("marking the goods released", () => {
  const OPEN = "SF-26-0398", owner = { org: "dalprodukt", person: "p-slebedev" }, broker = { org: "tpartner", person: "p-orlov" };
  /** the declaration's number, which marks the release where its filing isn't recorded (ТК ЕАЭС ст. 118; QA WL-05) */
  const dt = () => dtNo(file(OPEN), "3118204");
  const ahead = () => { file(OPEN).eta = new Date(now + 7 * DAY).toISOString(); };

  it("waits for the goods to arrive: the importer's step says when they arrive, and the mark is refused until then", () => {
    ahead();
    COMMANDS.approveDeclaration(st, broker, OPEN);
    expect(canRecordRelease(st, owner, file(OPEN))).toBe(false);
    expect(() => COMMANDS.recordRelease(st, owner, OPEN)).toThrow(expect.objectContaining({ code: "not_arrived" }));
    expect(step(OPEN, "dalprodukt")).toMatchObject({ tone: "wait", title: "Waiting for the goods to arrive" });
    expect(String(step(OPEN, "dalprodukt").body)).toMatch(/The goods arrive on .+\. Once they have and customs releases them, mark it\.$/);
    COMMANDS.recordFiled(st, broker, OPEN, dtNo(file(OPEN), "3118204"));
    expect(step(OPEN, "dalprodukt")).toMatchObject({ tone: "wait", title: "Waiting for the goods to arrive" });
    expect(String(step(OPEN, "dalprodukt").body)).toMatch(/^.+ filed the declaration in the customs system on .+, goods declaration 10005020\/011026\/3118204\. The goods arrive on /);
    // the broker running it for a client off Sila marks the release itself, and reads its own filing as its own (audit R2-94)
    const m = st.mandates.find((x) => x.importer === "dalprodukt" && x.broker === "tpartner" && x.state === "active")!, was = { member: st.orgs.dalprodukt.member, outside: m.outside };
    st.orgs.dalprodukt.member = false; m.outside = true;
    expect(String(step(OPEN, "tpartner").body)).toMatch(/^You filed the declaration in the customs system on /);
    st.orgs.dalprodukt.member = was.member; m.outside = was.outside;
    // the day they arrive, the mark is the importer's step
    now += 7 * DAY;
    expect(canRecordRelease(st, owner, file(OPEN))).toBe(true);
    expect(step(OPEN, "dalprodukt")).toMatchObject({ tone: "do", primary: { kind: "released" } });
  });

  it("is the importer's once the arrival day has come at the post, by the post's own day", () => {
    // (Vladivostok's day starts seven hours before Moscow's: the act table reads the same day the screens do; live run,
    // cars into Vladivostok, 20 December, the mark waited on Moscow's clock)
    file(OPEN).post = "vladivostok";
    now = Date.parse("2026-10-01T18:00:00.000Z");
    file(OPEN).eta = "2026-10-01T21:00:00.000Z";
    COMMANDS.approveDeclaration(st, broker, OPEN);
    expect(canRecordRelease(st, owner, file(OPEN))).toBe(true);
    expect(actsNow(st, file(OPEN), now).find((x) => x.act.id === "release.record")?.state).toBe("open");
  });

  it("is marked with the day customs released them and its reference, where the importer has it", () => {
    COMMANDS.approveDeclaration(st, broker, OPEN);
    const today = new Date(now).toISOString().slice(0, 10), tomorrow = new Date(now + DAY).toISOString().slice(0, 10);
    expect(() => COMMANDS.recordRelease(st, owner, OPEN, { on: tomorrow, no: dt() })).toThrow(expect.objectContaining({ code: "future" }));
    expect(() => COMMANDS.recordRelease(st, owner, OPEN, { on: "2026-09-01", no: dt() })).toThrow(expect.objectContaining({ code: "before_approval" }));
    expect(() => COMMANDS.recordRelease(st, owner, OPEN, { ref: "a b", no: dt() })).toThrow(expect.objectContaining({ code: "bad_ref" }));
    COMMANDS.recordRelease(st, owner, OPEN, { on: today, ref: " rel-2026-5531 ", no: dt() });
    expect(file(OPEN).declaration.release).toMatchObject({ on: today, ref: "REL-2026-5531", org: "dalprodukt", by: "p-slebedev" });
    expect(file(OPEN).events.at(-1)?.action.en).toBe("Released by customs, reference REL-2026-5531");
    // its finished line names the reference, for the importer and its broker alike
    expect(step(OPEN, "dalprodukt")).toMatchObject({ tone: "done", title: "Released by customs" });
    expect(String(step(OPEN, "dalprodukt").body)).toMatch(/^You marked it released on .+, customs reference REL-2026-5531\.$/);
    expect(String(step(OPEN, "tpartner").body)).toMatch(/ marked it released on .+, customs reference REL-2026-5531\.$/);
  });

  it("ends the file's work at customs: the delivery order still to come is asked of no one once the goods are released", () => {
    // (the owner, 21 December 2026: the line's counter hands it over after the release, outside the file)
    const id = "SF-26-0377", imp = { org: "gorizont", person: "p-sokolova" };
    const order = file(id).checklist.find((i) => i.type === "DO")!;
    order.state = "to_submit"; delete order.doc;
    const doOpen = () => actsNow(st, file(id), now).some((x) => x.act.doc === "DO" && x.state !== "done");
    expect(doOpen()).toBe(true);
    COMMANDS.recordRelease(st, imp, id, { no: dtNo(file(id), "3118205") });
    expect(doOpen()).toBe(false);
    // (nor listed as not due yet, "once the goods are loaded": it is not asked at all; release run of 21 December)
    const left = file(id).checklist.find((i) => i.type === "DO")!;
    expect([isActionable(left, file(id), now), isLater(left, file(id), now)]).toEqual([false, false]);
  });

  it("without a reference it reads as before: nothing waits on the customs system's number", () => {
    COMMANDS.approveDeclaration(st, broker, OPEN);
    COMMANDS.recordFiled(st, broker, OPEN, dt());
    COMMANDS.recordRelease(st, owner, OPEN);
    expect(file(OPEN).declaration.release?.ref).toBeUndefined();
    expect(file(OPEN).events.at(-1)?.action.en).toBe("Released by customs");
    expect(String(step(OPEN, "dalprodukt").body)).toMatch(/^You marked it released on [^,]+\.$/);
  });
});

describe("closing a file once the goods have arrived", () => {
  const imp = { org: "gorizont", person: "p-sokolova" };

  it("is offered while the goods are to come, and refused once they are here", () => {
    const id = "SF-26-0418"; // others have worked on it: closing cancels it; it arrives on 5 October
    expect(canClose(st, file(id), imp)).toBe(true);
    now = Date.parse("2026-10-06T09:00:00.000Z");
    expect(canClose(st, file(id), imp)).toBe(false);
    expect(() => COMMANDS.cancelShipment(st, imp, id, "Order cancelled by the supplier")).toThrow(expect.objectContaining({ code: "arrived" }));
    expect(file(id).cancelled).toBeFalsy();
  });

  it("before arrival it is cancelled with its reason, as before", () => {
    const id = "SF-26-0418";
    COMMANDS.cancelShipment(st, imp, id, "Order cancelled by the supplier");
    expect(file(id).cancelled).toBeTruthy();
  });

  it("a file nobody else touched is still deleted after its arrival date: nothing on it reached anyone", () => {
    const id = "SF-26-0412"; // untouched; arrives on 20 October
    now = Date.parse("2026-10-21T09:00:00.000Z");
    expect(canClose(st, file(id), imp)).toBe(true);
  });
});

describe("the arrival day said from today", () => {
  // (Vladivostok's day starts seven hours before Moscow's: at 20:00 Moscow on 20 December it is already the 21st
  // there, so goods due on the 21st have arrived and are said to arrive "today", never "tomorrow")
  it("counts from the post's own day", () => {
    const at = "2026-12-20T17:00:00.000Z", eta = "2026-12-21T00:00:00.000+03:00";
    expect(arrivalWord(eta, "ru", at, "vladivostok")).toBe("сегодня");
    expect(arrivalWord(eta, "en", at, "spb")).toBe("tomorrow");
    expect(arrivalWord(eta, "en", at)).toBe("tomorrow");
  });
});
