import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { State } from "@core/types";
import { KeptReads } from "../src/http/kept";
import type { Bus } from "../src/http/bus";

// A whole read kept for a desk is let go once it is a minute old, whether or not that desk reads again: a desk that
// never comes back doesn't keep its megabytes until sixteen newer reads push it out (Test ran out of memory, 6 November).

const bus = { onChange() {} } as unknown as Bus;
const read = Promise.resolve({ st: {} as State, cursor: "", snap: "" });
const take = (k: KeptReads, key: string) => (k as unknown as { take: (key: string, heard: number, r: typeof read) => unknown }).take(key, 0, read);

describe("reads kept for a desk", () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  it("are let go after their minute, with no read to push them out", () => {
    const k = new KeptReads(bus);
    take(k, "admin|sila|||0|");
    take(k, "trade|gorizont|||0|");
    expect(k.size).toBe(2);
    vi.advanceTimersByTime(30_000);
    take(k, "trade|kap|||0|");
    expect(k.size).toBe(3);
    // the first two past their minute, the third not yet: the sweep alone lets the two go (within ten seconds)
    vi.advanceTimersByTime(41_000);
    expect(k.size).toBe(1);
    vi.advanceTimersByTime(60_000);
    expect(k.size).toBe(0);
    k.stop();
  });

  it("a new read lets go of the ones past their minute too", () => {
    const k = new KeptReads(bus);
    take(k, "admin|sila|||0|");
    vi.setSystemTime(Date.now() + 61_000);
    take(k, "trade|gorizont|||0|");
    expect(k.size).toBe(1);
    k.stop();
  });
});
