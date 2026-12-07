// A4-06 (audit, 7 Dec 2026): on a 390px phone the customs desk and the look-up scroll sideways: the finished review's
// one line on a file card («REV-26-01015-8D2136 · Андрей Васильев · сегодня») is a `shrink-0` span, so it never wraps
// (measured on a copy of Stack A: /customs/ 462px wide, /customs/lookup/?q=BLS26QDS0418 604px, at 390px). This checks the
// markup's rule; the measurement is audit/shots/A4/A4-06-*.png (a live-suite width check belongs with it).
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

describe("A4-06 the finished review's line fits a phone", () => {
  it("lets the review line on a customs file card wrap or shrink", () => {
    const src = readFileSync(resolve(__dirname, "../../../web/src/components/sila/customs.tsx"), "utf8");
    const line = src.split("\n").find((l) => l.includes("reviewRecordOf(s)!.no"))!;
    expect(line).toBeTruthy();
    expect(line).not.toMatch(/className="shrink-0 text-faint"/);
  });
});
