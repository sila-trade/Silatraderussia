import { describe, expect, it } from "vitest";
import { CONNECTIONS, connectionState, switchable } from "@core/connections";
import { SOURCES } from "../src/regulation/sources";
import { actLines, lineDiff } from "../src/regulation/watch";

// Every source Sila's signals are fed by, and where each stands (QA RF-06): the admin's list is built from these.

describe("a connection's state", () => {
  const c = (id: string) => CONNECTIONS.find((x) => x.id === id)!;
  const at = (id: string, s: Partial<Parameters<typeof connectionState>[1]> = {}) => connectionState(c(id), { on: true, inRussia: false, keyed: false, checks: [], ...s });
  it("is read, behind, off, waiting for Russia or waiting for access, from the job, where the server reads from, the key and the checks", () => {
    expect(at("regulation")).toBe("reading");
    expect(at("regulation", { checks: [{ ok: true }, { ok: false }] })).toBe("behind");
    // sources waiting for Russia are neither read nor behind (L1-12)
    expect(at("regulation", { checks: [{ ok: true }, { ok: true, waiting: true }] })).toBe("waiting-russia");
    expect(at("regulation", { checks: [{ ok: false }, { ok: true, waiting: true }] })).toBe("behind");
    expect(at("regulation", { on: false })).toBe("off");
    expect(at("egrul")).toBe("waiting-russia");
    expect(at("egrul", { inRussia: true })).toBe("reading");
    expect(at("egrul", { on: false })).toBe("waiting-russia");
    expect(at("egrul", { on: false, inRussia: true })).toBe("off");
    expect(at("anchoring")).toBe("needs-access");
    expect(at("anchoring", { keyed: true })).toBe("reading");
    expect(at("fts-statuses", { inRussia: true, keyed: true })).toBe("needs-access");
    // only what Sila reads itself is the admin's to switch
    expect(CONNECTIONS.filter(switchable).map((x) => x.id)).toEqual(["regulation", "fx", "diligence", "country-risk", "benchmarks", "rosfinmonitoring", "egrul", "fts-representatives"]);
  });
});

describe("the monitoring lines behind", () => {
  it("are each line once: the regulation watcher's sources one line, its review and every other check their own", async () => {
    // (the A–Z run, 7 December: the overview read "271 of Sila's jobs are behind: Regulation watcher · Regulation watcher · …")
    const { linesBehind } = await import("@core/monitoring");
    const check = (name: string, ok = false) => ({ name, ok });
    expect(linesBehind([check("regulation:fts-news"), check("regulation:eec-list"), check("regulation:review"), check("reference:fx"), check("outbox:mail", true)]))
      .toEqual(["regulation:sources", "regulation:review", "reference:fx"]);
    expect(linesBehind([check("regulation:fts-news", true)])).toEqual([]);
  });
});

describe("the bodies' newest acts", () => {
  it("are watched daily at the official portal, one body and word a search, and a new act is a line of its own for the reviewer", () => {
    const feeds = SOURCES.filter((s) => s.kind === "acts");
    expect(feeds.map((s) => s.id)).toEqual(["acts:gov-import", "acts:gov-duties", "acts:gov-recycling", "acts:gov-marking", "acts:president-measures", "acts:gov-measures", "acts:gov-851", "acts:gov-851-lists", "acts:laws-measures", "acts:fcs",
      "acts:minpromtorg-goods", "acts:minfin-customs", "acts:fsvps", "acts:minselkhoz-vet", "acts:rosfinmonitoring"]);
    expect(feeds.every((s) => s.everyHours === 24 && !s.homeOnly && s.url.startsWith("http://publication.pravo.gov.ru/api/Documents?SignatoryAuthorityId="))).toBe(true);
    const page = (...acts: [string, string][]) => JSON.stringify({ items: acts.map(([day, n]) => ({ publishDateShort: `${day}T00:00:00`, complexName: n })) });
    const old: [string, string] = ["2026-04-30", "Постановление Правительства Российской Федерации от 29.04.2026 № 488\n \"О введении запрета на ввоз\""];
    const before = actLines(page(old));
    const after = actLines(page(["2026-11-01", "Постановление Правительства Российской Федерации от 31.10.2026 № 1444 \"О введении запрета на ввоз в Российскую Федерацию отдельных категорий товаров\""], old));
    expect(before).toEqual(["2026-04-30 · Постановление Правительства Российской Федерации от 29.04.2026 № 488 \"О введении запрета на ввоз\""]);
    expect(lineDiff(before, after)).toEqual({ added: ["2026-11-01 · Постановление Правительства Российской Федерации от 31.10.2026 № 1444 \"О введении запрета на ввоз в Российскую Федерацию отдельных категорий товаров\""], removed: [] });
  });
});
