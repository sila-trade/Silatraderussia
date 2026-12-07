// Audit 2026-12-07, L1-10: Наблюдатель не видит новых актов Роспотребнадзора, Банка России, Росалкогольтабакконтроля и новых решений Коллегии и Совета ЕЭК; 181-И и СМГС не наблюдаются вовсе
// The proof: fails on the audited commit 971700ce for the reason the card gives; passes once the fix lands.
// Kept out of the lanes (scripts/test.mjs reads server/test/*.test.ts only): npx vitest run test/zz-audit/L1-10.test.ts
import { describe, expect, it } from "vitest";
import { SOURCES } from "../../src/regulation/sources";

// Audit L1 (temporary): the regulation watcher. Which bodies' new acts it reads, whether a list republished under a new
// file's name is seen, whether a change reaches the reviewer, and whether a source it can't read shows.


describe("L1 watcher: the bodies whose new acts it reads", () => {
  // the official portal's ids of the signing bodies (publication.pravo.gov.ru/api/SignatoryAuthorities, read 7 December 2026)
  const BODIES: Record<string, string> = {
    "Правительство": "8005d8c9-4b6d-48d3-861a-2a37e69fccb3", "ФТС": "fbd0ee1f-dbe6-471b-a56c-3d521e53ff16",
    "Минфин": "d9083206-f107-40ab-bdb3-92ffd465ecfe", "Минпромторг": "852b803d-4d5b-4ed1-aaca-03284c0bc35e",
    "Россельхознадзор": "b5457ff1-b295-467f-8926-c268b6272b9c", "Роспотребнадзор": "301a6637-bc92-4bb5-9333-88df74026192",
    "Банк России": "28f01466-a630-4a8d-8478-944896e73d2a", "Росалкогольтабакконтроль": "db81d9bd-0f08-4fea-a8db-f67b8f9ce5d2",
    "Росфинмониторинг": "8d31525e-fafc-4590-8580-422f588d20c9",
  };
  it("every body §6 L1 names has a search for its new acts", () => {
    const acts = SOURCES.filter((s) => s.kind === "acts");
    const missing = Object.entries(BODIES).filter(([, id]) => !acts.some((s) => s.url.includes(id))).map(([n]) => n);
    console.log("acts searches:", acts.length, "| bodies without one:", missing);
    expect(missing).toEqual([]);
  });
  it("the Commission's new decisions (Board and Council) and its trade-defence register are read", () => {
    const eec = SOURCES.filter((s) => /eaeunion\.org/.test(s.url) && !s.id.startsWith("law:"));
    console.log("Commission pages watched:", eec.map((s) => s.id));
    expect(SOURCES.some((s) => /remedies\.eaeunion\.org|dep_zashity|zashchit/i.test(s.url)), "anti-dumping register (antidumping.ts says it is watched)").toBe(true);
    expect(SOURCES.some((s) => s.kind === "acts" && /eaeunion/.test(s.url)) || SOURCES.some((s) => /docs\.eaeunion\.org\/(documents|search)\/?(\?|$)/.test(s.url)), "new Board/Council decisions").toBe(true);
  });
});



