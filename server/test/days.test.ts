import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { addPaper, registerCompany } from "@core/actions";
import { FORM } from "./form";
import { againstTerms } from "@core/bank";
import { hasArrived, isDueSoon, isOverdue, runChecks } from "@core/engine";
import { postToday } from "@core/arrival";
import { resetEnv } from "@core/env";
import { reviewOf } from "@core/review";
import { seed } from "@core/seed";
import type { ChecklistItem, Doc, Shipment, State } from "@core/types";
import { fmtDate, fmtTime, homeDays, setViewZone } from "../../web/src/lib/format";
import { installServerEnv } from "../src/core/env";
import { scenarioState } from "../src/core/fixtures";

// Dates on Sila are Moscow's days. Every rule on a date counts whole Moscow days, so it gives the same answer at any
// hour: just after midnight in Russia (still yesterday in UTC) and late in the evening alike.

/** a moment in Russia */
const kw = (day: string, time: string) => Date.parse(`${day}T${time}:00+03:00`);
/** a day as the forms store it (09:00 in Russia), and as a UTC midnight, as other sources may give it */
const picked = (day: string) => new Date(`${day}T09:00:00+03:00`).toISOString();
const utc = (day: string) => `${day}T00:00:00.000Z`;

describe("Moscow days", () => {
  beforeAll(() => { installServerEnv(); });
  beforeEach(() => { resetEnv(); installServerEnv(); });

  it("counts whole days in Russia, whatever the hours", () => {
    expect(homeDays(kw("2026-10-14", "00:30"), kw("2026-10-13", "23:30"))).toBe(1);
    expect(homeDays(picked("2026-10-13"), kw("2026-10-13", "23:30"))).toBe(0);
    // 00:30 in Russia on the 14th is still the 13th in UTC
    expect(homeDays(kw("2026-10-14", "00:30"), utc("2026-10-13"))).toBe(1);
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
    // at a post in another zone, its own day: in Vladivostok the 15th starts at 17:00 the day before in Moscow (QA DR-08)
    expect(hasArrived({ ...s, post: "vladivostok" }, kw("2026-10-14", "17:30"))).toBe(true);
    expect(hasArrived({ ...s, post: "spb" }, kw("2026-10-14", "17:30"))).toBe(false);
    expect(postToday("vladivostok", kw("2026-10-14", "17:30"))).toBe("2026-10-15");
    expect(postToday("naushki", kw("2026-10-14", "17:30"))).toBe("2026-10-14");
    expect(postToday(undefined, kw("2026-10-14", "17:30"))).toBe("2026-10-14");
  });

  it("Russia licenses no importer: no licence check runs, and the consignee is read against the importer's state registration", () => {
    const st = seed("2026-10-01T09:00:00.000Z");
    const s = st.shipments.find((x) => x.id === "SF-26-0412")!;
    const bl = s.checklist.find((i) => i.type === "BL")!;
    const by = { org: bl.owner!, person: Object.values(st.people).find((x) => x.org === bl.owner && !x.left)!.id };
    FORM.submitDocument(st, by, s.id, bl.key, { name: "BL.pdf", size: 1000 }, by.org === s.importer ? "member" : "link", undefined, { number: "PGLU6284410350", consignee: s.importer });
    expect(runChecks(st, s).find((c) => c.key === "licence")).toBeUndefined();
    expect(runChecks(st, s).find((c) => c.key === "consignee")).toMatchObject({ state: "pass", label: { en: "Importer is the consignee", ru: "Импортер — грузополучатель" } });
    expect(runChecks(st, s).find((c) => c.key === "consignee")!.detail.ru).toMatch(/ОГРН 1187746512348$/);
  });

  it("a company paper is in date through its last day, and expired from the next", () => {
    const st: State = scenarioState("base");
    const { org, person } = registerCompany(st, null, { kind: "broker", name: "Mytishchi Clearing", cr: "1127847660101", city: "Mytishchi", email: "office@mytishchi.example", licence: "CB-2026-660",
      person: { name: "Grigory Solovyov", role: "Authorised signatory", email: "grigory@mytishchi.example" } });
    addPaper(st, { org, person }, "CR", { name: "cr.pdf", size: 40_000, sha256: "c".repeat(64) }, { number: "1127847660101", validUntil: picked("2026-10-09") });
    const cr = (now: number) => reviewOf(st, st.verifications.find((v) => v.org === org && !v.person)!, new Date(now).toISOString()).find((c) => c.key === "cr")!;
    expect(cr(kw("2026-10-09", "23:30")).state).toBe("manual");
    // 00:30 on the 10th in Russia: still the 9th in UTC, already the day after in Russia
    expect(cr(kw("2026-10-10", "00:30"))).toMatchObject({ state: "issue", severity: "high" });
  });

  it("a credit's documents: shipped on the latest shipment day and presented on the expiry day, at any hour, are in time", () => {
    const docs: Record<string, Doc> = {
      // (the expiry on a banking day, Thursday 29 October: a last day on a day the bank is closed moves on, UCP 600 Art. 29 a, A2-01)
      lc: { id: "lc", type: "LC", number: "LC-1", currency: "USD", total: 1000, latestShipment: picked("2026-10-08"), validUntil: picked("2026-10-29") } as Doc,
      bl: { id: "bl", type: "BL", number: "BL-1", date: utc("2026-10-08") } as Doc,
    };
    const s = { payment: "lc", currency: "USD", importer: "gorizont", checklist: [{ type: "LC", doc: "lc" }, { type: "BL", doc: "bl" }], docs: ["lc", "bl"], checks: [] } as unknown as Shipment;
    const row = (label: string, at: number) => againstTerms({ docs }, s, { docs: ["bl"], at: new Date(at).toISOString() }).find((r) => r.label.en === label)!;
    expect(row("Shipped in time", kw("2026-10-29", "15:00")).ok).toBe(true);
    expect(row("Presented before expiry", kw("2026-10-29", "15:00")).ok).toBe(true);
    expect(row("Presented before expiry", kw("2026-10-30", "00:30")).ok).toBe(false);
    // 21 days after shipment is the 29th, at any hour of it
    expect(row("Within 21 days of shipment", kw("2026-10-29", "23:30")).ok).toBe(true);
    expect(row("Within 21 days of shipment", kw("2026-10-30", "00:30")).ok).toBe(false);
  });
});

describe("clock times on the viewer's own clock (the owner, 3 November)", () => {
  it("shows a time in the viewer's zone, named where it isn't Russia's; dates stay Moscow's days", () => {
    const at = "2026-11-02T20:50:00.000Z"; // 23:50 in Russia, 23:50 in Istanbul (both +3), 15:50 in New York
    try {
      expect(fmtDate(at, "en", true)).toBe("2 Nov 2026, 23:50");
      setViewZone("America/New_York");
      expect(fmtDate(at, "en", true)).toBe("2 Nov 2026, 15:50 (New York)");
      expect(fmtTime(at, "en")).toBe("15:50 (New York)");
      // a day (a deadline, a document's date) is Russia's wherever the viewer reads it
      expect(fmtDate("2026-11-02T21:30:00.000Z", "en")).toBe("3 Nov 2026");
      // a zone the browser doesn't know: Russia's
      setViewZone("Mars/Olympus");
      expect(fmtDate(at, "en", true)).toBe("2 Nov 2026, 23:50");
    } finally { setViewZone(null); }
  });
});
