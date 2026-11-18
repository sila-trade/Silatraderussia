import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { addPaper, registerCompany } from "@core/actions";
import { FORM } from "./form";
import { againstTerms } from "@core/bank";
import { docOf, hasArrived, isDueSoon, isOverdue, runChecks } from "@core/engine";
import { resetEnv, setEnv } from "@core/env";
import { reviewOf } from "@core/review";
import { seed } from "@core/seed";
import type { ChecklistItem, Doc, Shipment, State } from "@core/types";
import { fmtDate, fmtTime, kwDays, setViewZone } from "../../web/src/lib/format";
import { installServerEnv } from "../src/core/env";
import { scenarioState } from "../src/core/fixtures";

// Dates on Sila are Kuwait's days. Every rule on a date counts whole Kuwait days, so it gives the same answer at any
// hour: just after midnight in Kuwait (still yesterday in UTC) and late in the evening alike.

/** a moment in Kuwait */
const kw = (day: string, time: string) => Date.parse(`${day}T${time}:00+03:00`);
/** a day as the forms store it (09:00 in Kuwait), and as a UTC midnight, as other sources may give it */
const picked = (day: string) => new Date(`${day}T09:00:00+03:00`).toISOString();
const utc = (day: string) => `${day}T00:00:00.000Z`;

describe("Kuwait days", () => {
  beforeAll(() => { installServerEnv(); });
  beforeEach(() => { resetEnv(); installServerEnv(); });

  it("counts whole days in Kuwait, whatever the hours", () => {
    expect(kwDays(kw("2026-10-14", "00:30"), kw("2026-10-13", "23:30"))).toBe(1);
    expect(kwDays(picked("2026-10-13"), kw("2026-10-13", "23:30"))).toBe(0);
    // 00:30 in Kuwait on the 14th is still the 13th in UTC
    expect(kwDays(kw("2026-10-14", "00:30"), utc("2026-10-13"))).toBe(1);
  });

  it("a document due on a day is due all that day, and overdue from the next", () => {
    for (const dueAt of [picked("2026-10-13"), utc("2026-10-13")]) {
      const it = { state: "to_submit", dueAt } as ChecklistItem;
      expect(isOverdue(it, kw("2026-10-13", "10:00"))).toBe(false);
      expect(isOverdue(it, kw("2026-10-13", "23:30"))).toBe(false);
      expect(isOverdue(it, kw("2026-10-14", "00:30"))).toBe(true);
    }
    const soon = { state: "to_submit", dueAt: picked("2026-10-20") } as ChecklistItem;
    expect(isDueSoon(soon, kw("2026-10-13", "23:30"))).toBe(false);
    expect(isDueSoon(soon, kw("2026-10-14", "00:30"))).toBe(true);
  });

  it("the goods count as arrived from the start of their arrival day", () => {
    const s = { checklist: [], eta: picked("2026-10-15") } as unknown as Shipment;
    expect(hasArrived(s, kw("2026-10-14", "23:30"))).toBe(false);
    expect(hasArrived(s, kw("2026-10-15", "00:30"))).toBe(true);
  });

  it("an import licence valid until the arrival day is valid on arrival; one ending the day before is not", () => {
    const st = seed("2026-10-01T09:00:00.000Z");
    const s = st.shipments.find((x) => x.id === "SF-26-0412")!;
    const bl = s.checklist.find((i) => i.type === "BL")!;
    const by = { org: bl.owner!, person: Object.values(st.people).find((x) => x.org === bl.owner && !x.left)!.id };
    FORM.submitDocument(st, by, s.id, bl.key, { name: "BL.pdf", size: 1000 }, by.org === s.importer ? "member" : "link", undefined, { number: "PGLU6284410350", consignee: s.importer });
    const il = docOf(st, s, "IL")!;
    // (one that runs out is its own check, the importer's to renew: the consignee named stays right)
    const licence = () => runChecks(st, s).find((c) => c.key === "licence")?.state ?? "pass";
    const consignee = () => runChecks(st, s).find((c) => c.key === "consignee")!;
    s.eta = picked("2026-10-15");
    for (const until of [picked("2026-10-15"), utc("2026-10-15")]) {
      il.validUntil = until;
      expect(licence()).toBe("pass");
    }
    il.validUntil = picked("2026-10-14");
    expect(licence()).toBe("fail");
    expect(runChecks(st, s).find((c) => c.key === "licence")!.detail.en).toMatch(/^Import licence IL-2026-118834 (runs|ran) out on 14 Oct 2026/);
    expect(consignee().state).toBe("pass");
    // with the arrival not known, valid today: all of its last day, from just after midnight
    s.eta = undefined;
    il.validUntil = picked("2026-10-15");
    setEnv({ now: () => kw("2026-10-15", "23:30") });
    expect(licence()).toBe("pass");
    setEnv({ now: () => kw("2026-10-16", "00:30") });
    expect(licence()).toBe("fail");
  });

  it("a company paper is in date through its last day, and expired from the next", () => {
    const st: State = scenarioState("base");
    const { org, person } = registerCompany(st, null, { kind: "broker", name: "Salmiya Clearing", cr: "CR 660101", city: "Salmiya", email: "office@salmiya.example", licence: "CB-2026-660",
      person: { name: "Hamad Al-Salem", role: "Licensed broker", email: "hamad@salmiya.example" } });
    addPaper(st, { org, person }, "CR", { name: "cr.pdf", size: 40_000, sha256: "c".repeat(64) }, { number: "CR 660101", validUntil: picked("2026-10-09") });
    const cr = (now: number) => reviewOf(st, st.verifications.find((v) => v.org === org && !v.person)!, new Date(now).toISOString()).find((c) => c.key === "cr")!;
    expect(cr(kw("2026-10-09", "23:30")).state).toBe("manual");
    // 00:30 on the 10th in Kuwait: still the 9th in UTC, already the day after in Kuwait
    expect(cr(kw("2026-10-10", "00:30"))).toMatchObject({ state: "issue", severity: "high" });
  });

  it("a credit's documents: shipped on the latest shipment day and presented on the expiry day, at any hour, are in time", () => {
    const docs: Record<string, Doc> = {
      lc: { id: "lc", type: "LC", number: "LC-1", currency: "USD", total: 1000, latestShipment: picked("2026-10-10"), validUntil: picked("2026-10-31") } as Doc,
      bl: { id: "bl", type: "BL", number: "BL-1", date: utc("2026-10-10") } as Doc,
    };
    const s = { payment: "lc", currency: "USD", importer: "gulf", checklist: [{ type: "LC", doc: "lc" }, { type: "BL", doc: "bl" }], docs: ["lc", "bl"], checks: [] } as unknown as Shipment;
    const row = (label: string, at: number) => againstTerms({ docs }, s, { docs: ["bl"], at: new Date(at).toISOString() }).find((r) => r.label.en === label)!;
    expect(row("Shipped in time", kw("2026-10-31", "15:00")).ok).toBe(true);
    expect(row("Presented before expiry", kw("2026-10-31", "15:00")).ok).toBe(true);
    expect(row("Presented before expiry", kw("2026-11-01", "00:30")).ok).toBe(false);
    // 21 days after shipment is the 31st, at any hour of it
    expect(row("Within 21 days of shipment", kw("2026-10-31", "23:30")).ok).toBe(true);
    expect(row("Within 21 days of shipment", kw("2026-11-01", "00:30")).ok).toBe(false);
  });
});

describe("clock times on the viewer's own clock (the owner, 3 November)", () => {
  it("shows a time in the viewer's zone, named where it isn't Kuwait's; dates stay Kuwait's days", () => {
    const at = "2026-11-02T20:50:00.000Z"; // 23:50 in Kuwait, 23:50 in Istanbul (both +3), 15:50 in New York
    try {
      expect(fmtDate(at, "en", true)).toBe("2 Nov 2026, 23:50");
      setViewZone("America/New_York");
      expect(fmtDate(at, "en", true)).toBe("2 Nov 2026, 15:50 (New York)");
      expect(fmtTime(at, "en")).toBe("15:50 (New York)");
      expect(fmtTime(at, "ar")).toMatch(/\(توقيت نيويورك\)$/);
      // a day (a deadline, a document's date) is Kuwait's wherever the viewer reads it
      expect(fmtDate("2026-11-02T21:30:00.000Z", "en")).toBe("3 Nov 2026");
      // a zone the browser doesn't know: Kuwait's
      setViewZone("Mars/Olympus");
      expect(fmtDate(at, "en", true)).toBe("2 Nov 2026, 23:50");
    } finally { setViewZone(null); }
  });
});
