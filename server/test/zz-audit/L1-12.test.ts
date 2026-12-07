// Audit 2026-12-07, L1-12: 73 из 283 источников наблюдателя не читаются из-за рубежа, а экраны подключений и работы Sila показывают «читается» и «прочитано вовремя»
// The proof: fails on the audited commit 971700ce for the reason the card gives; passes once the fix lands.
// Kept out of the lanes (scripts/test.mjs reads server/test/*.test.ts only): npx vitest run test/zz-audit/L1-12.test.ts
import { describe, expect, it } from "vitest";
import { CONNECTIONS, connectionState } from "@core/connections";
import { SOURCES } from "../../src/regulation/sources";
import { regulationFrom } from "../../src/regulation/watch";
import type { Config } from "../../src/config";

// Audit L1 (temporary): the regulation watcher. Which bodies' new acts it reads, whether a list republished under a new
// file's name is seen, whether a change reaches the reviewer, and whether a source it can't read shows.





describe("L1 watcher: a source it can't read shows on the connections screen", () => {
  it("abroad without the gateway, the sources that answer only from Russia make the connection other than 'reading'", () => {
    const ctx = regulationFrom({ REGULATION_WATCH_EVERY_HOURS: 168 } as Config);
    console.log("sources:", SOURCES.length, "| not read from here (homeOnly):", ctx.waiting?.size);
    // ops/status.ts:133 gives each of them a check with ok: true ("ops.reg.away"); connectionsView then reads the checks
    const checks = SOURCES.map((s) => ({ ok: true, name: `regulation:${s.id}`, waiting: ctx.waiting?.has(s.id) }));
    const c = CONNECTIONS.find((x) => x.id === "regulation")!;
    const state = connectionState(c, { on: true, inRussia: false, keyed: false, checks });
    console.log("connection state:", state, "(platform.tsx:216 hides `needs` and folds the row under 'reading')");
    expect(state, `${ctx.waiting?.size} of ${SOURCES.length} sources unread`).not.toBe("reading");
  });
});
