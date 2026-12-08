import { afterEach, describe, expect, it, vi } from "vitest";
import { awake, restAfter, touch, wakeFor, windowOpens } from "../src/ops/idle";

// The background work rests while nobody uses Sila, so a database that sleeps when idle can; a request wakes it, and a
// short window every six hours runs the day's jobs.

afterEach(() => { vi.useRealTimers(); restAfter(0); });

describe("resting while idle", () => {
  it("never rests unless asked to", () => {
    restAfter(0);
    vi.useFakeTimers({ now: Date.parse("2026-10-07T10:00:00Z") });
    touch();
    vi.setSystemTime(Date.parse("2026-10-09T10:00:00Z"));
    expect(awake()).toBe(true);
  });

  it("rests after the minutes without a request, wakes on the next, and stays up through the window", () => {
    vi.useFakeTimers({ now: Date.parse("2026-10-07T10:00:00Z") });
    restAfter(10);
    touch();
    vi.setSystemTime(Date.parse("2026-10-07T10:09:00Z"));
    expect(awake()).toBe(true);
    vi.setSystemTime(Date.parse("2026-10-07T10:11:00Z"));
    expect(awake()).toBe(false);
    wakeFor(15 * 60_000);
    expect(awake()).toBe(true);
    vi.setSystemTime(Date.parse("2026-10-07T10:27:00Z"));
    expect(awake()).toBe(false);
    touch();
    expect(awake()).toBe(true);
  });

  it("opens the window at 01:00, 07:00, 13:00 and 19:00 in Russia", () => {
    expect(windowOpens(Date.parse("2026-10-07T04:00:30Z"))).toBe(true); // 07:00 in Russia
    expect(windowOpens(Date.parse("2026-10-07T04:05:00Z"))).toBe(false);
    expect(windowOpens(Date.parse("2026-10-07T16:01:00Z"))).toBe(true); // 19:01
    expect(windowOpens(Date.parse("2026-10-07T12:00:00Z"))).toBe(false); // 15:00
  });
});

describe("the hourly sweeps while resting (В-40)", () => {
  it("run once on the first request after a rest, not once for each hour missed", async () => {
    const { sweepGate } = await import("../src/ops/idle");
    vi.useFakeTimers({ now: Date.parse("2026-10-07T10:00:00Z") });
    restAfter(10);
    touch();
    const due = sweepGate();
    const passes = () => { let n = 0; for (let i = 0; i < 4 * 60; i++) { vi.advanceTimersByTime(60_000); if (due()) n++; } return n; };
    // three hours at rest, then a request: one pass; the hour after, another
    expect(passes()).toBe(0);
    touch();
    expect([due(), due()]).toEqual([true, false]);
    vi.advanceTimersByTime(30 * 60_000); touch();
    expect(due()).toBe(false);
    vi.advanceTimersByTime(31 * 60_000); touch();
    expect(due()).toBe(true);
  });
});
