import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { signKindWords } from "@core/acts-words";

// What the signing box calls an act, by who signs it (audit A6, 9 November): closing a trading company's own account read
// "Official act · Customs" and "This is a negative decision. The affected party is notified with the reason you gave".

describe("the signing box names the act by who signs it", () => {
  it("a company closing its own account signs as the company, warned it can't be undone", () => {
    const w = signKindWords("danger", { kind: "trading", short: { en: "Podolsk Building Supplies", ar: "Podolsk Building Supplies" } });
    expect(w.kind.en).toBe("Company signature");
    expect(w.warn?.en).toBe("This can't be undone.");
    expect(w.kind.en).not.toMatch(/Official|Customs/);
  });
  it("customs and an agency still sign official acts, a refusal told to the party it concerns", () => {
    expect(signKindWords("danger", { kind: "customs" })).toMatchObject({ kind: { en: "Official act · Customs" }, warn: { en: expect.stringMatching(/^This is a negative decision/) } });
    expect(signKindWords("gov", { kind: "agency", short: { en: "Rosselkhoznadzor", ar: "Rosselkhoznadzor" } }).kind.en).toBe("Official act · Rosselkhoznadzor");
    expect(signKindWords("gov", { kind: "customs" }).warn).toBeUndefined();
    expect(signKindWords("company", { kind: "trading" }).kind.en).toBe("Company signature");
    expect(signKindWords("broker", { kind: "broker" }).kind.en).toBe("Licensed broker's signature");
  });
  it("the signing box takes the name from that one place", () => {
    const drawer = readFileSync(join(__dirname, "../../web/src/components/sign-drawer.tsx"), "utf8");
    expect(drawer).toMatch(/signKindWords\(tone, me\?\.org\)/);
    expect(drawer).not.toMatch(/tone === "gov" \|\| tone === "danger"/);
  });
});
