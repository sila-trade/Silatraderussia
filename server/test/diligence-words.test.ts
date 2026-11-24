import { describe, expect, it } from "vitest";
import { findingOf, paperNote, paperText } from "@core/diligence";
import type { Bi } from "../../web/src/lib/i18n";
import type { DdCheck, Org } from "@core/types";

// What Sila's reviewer reads for each thing a due diligence check can find, in English and Russian: every kind has its
// own title, what was found and what it would mean, and no gap in the words (the gap audit of 7 November: the walks
// never meet most of them, as no party there is flagged).

const org = { email: "ops@harbour-trading.example" } as Org;
const base = { at: "2026-11-07T09:00:00.000Z", source: { en: "The source" }, note: { en: "What it said" } };
const check = (c: Partial<DdCheck> & Pick<DdCheck, "key" | "state">): DdCheck => ({ ...base, ...c });
// (each in English and in Russian, a text not yet in Russian read in English)
const words = (x: Bi | undefined) => [x?.en ?? "", x?.ru ?? x?.en ?? ""];
const clean = (s: string) => !!s.trim() && !/undefined|NaN|\[object|\$\{/.test(s);

describe("each finding, in the reviewer's words", () => {
  const cases: [string, DdCheck][] = [
    ["a paper Sila made", check({ key: "papers", state: "found", items: [{ label: "Commercial registration", paper: "CR", finding: "made" }] })],
    ["a paper another company gave", check({ key: "papers", state: "found", items: [{ label: "Authority to sign", paper: "SIG", finding: "copied" }] })],
    ["an old paper", check({ key: "papers", state: "found", items: [{ label: "Commercial registration", paper: "CR", finding: "old", detail: "issued 3 March 2025" }] })],
    ["a free mail service", check({ key: "domain", state: "found", freeMail: true })],
    ["a domain reserved for examples", check({ key: "domain", state: "found", reserved: true })],
    ["a domain that doesn't exist", check({ key: "domain", state: "found", exists: false })],
    ["a throwaway mail service", check({ key: "domain", state: "found", throwaway: "mx.tempmail.example" })],
    ["a new domain", check({ key: "domain", state: "found", ageDays: 12 })],
    ["someone in public office", check({ key: "pep", state: "found" })],
    ["a parent on a sanctions list", check({ key: "ownership", state: "found", countries: ["IR"] })],
    ["news reports", check({ key: "media", state: "found" })],
    ["a source not read", check({ key: "registry", state: "failed" })],
    ["nothing found", check({ key: "pep", state: "clear" })],
  ];
  it.each(cases)("%s", (_, c) => {
    const f = findingOf(c, org);
    for (const s of [...words(f.title), ...f.lines.flatMap(words)]) expect(s, JSON.stringify(f)).toSatisfy(clean);
    if (f.means) for (const s of words(f.means)) expect(s).toSatisfy(clean);
    expect(f.lines.length).toBeGreaterThan(0);
    // a finding of concern says what it would mean; a clear check doesn't need to
    if (c.state === "found" || c.state === "failed") expect(f.means, "what it would mean").toBeDefined();
  });
  it("names the domain the address is at", () => {
    expect(findingOf(check({ key: "domain", state: "found", ageDays: 12 }), org).lines[0].en).toMatch(/harbour-trading\.example/);
  });
  it("each kind of paper finding, about the paper given and on its own line", () => {
    for (const f of ["made", "copied", "old"] as const) {
      for (const s of [...words(paperText("CR", f, f === "old" ? "issued 3 March 2025" : "")), ...words(paperNote(f))]) expect(s).toSatisfy(clean);
    }
    expect(paperText("CR", "old", "issued 3 March 2025").en).toMatch(/more than six months ago \(issued 3 March 2025\)$/);
  });
});
