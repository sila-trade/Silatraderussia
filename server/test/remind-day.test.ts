import { describe, expect, it } from "vitest";
import { askedRecently, remindedToday } from "@core/engine";
import { seed } from "@core/seed";
import type { Request } from "@core/types";

// A party isn't reminded the day it was asked: not on a file opened today, and not on an older file where it was first
// asked today (a forwarder named after the payment, a line asked for its delivery order); nor twice the same day.

const NOW = Date.parse("2026-10-20T09:00:00.000Z");
const st = seed("2026-10-01T09:00:00.000Z");
const s = { ...st.shipments[0], createdAt: "2026-10-10T09:00:00.000Z" };
const req = (at: string, reminded?: string): Request => ({ id: "R-1", shipment: s.id, from: s.importer, to: "fwd", keys: ["k"], at, token: "t", via: "link", state: "open", ...(reminded ? { reminded } : {}) });

describe("a reminder", () => {
  it("waits a day after the file opened", () => {
    expect(askedRecently([], { ...s, createdAt: "2026-10-20T07:00:00.000Z" }, "fwd", NOW)).toBe(true);
    expect(askedRecently([], s, "fwd", NOW)).toBe(false);
  });
  it("waits a day after the party itself was asked, on an older file", () => {
    expect(askedRecently([req("2026-10-20T08:00:00.000Z")], s, "fwd", NOW)).toBe(true);
    expect(askedRecently([req("2026-10-20T08:00:00.000Z")], s, "other", NOW)).toBe(false);
    expect(askedRecently([req("2026-10-15T08:00:00.000Z")], s, "fwd", NOW)).toBe(false);
  });
  it("goes once a day", () => {
    expect(remindedToday([req("2026-10-15T08:00:00.000Z", "2026-10-20T08:30:00.000Z")], s, "fwd", NOW)).toBe(true);
    expect(remindedToday([req("2026-10-15T08:00:00.000Z", "2026-10-18T08:30:00.000Z")], s, "fwd", NOW)).toBe(false);
  });
});
