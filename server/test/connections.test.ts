import { describe, expect, it } from "vitest";
import { CONNECTIONS, connectionState, switchable } from "@core/connections";
import fs from "node:fs";
import path from "node:path";
import { corpusSources, SOURCES } from "../src/regulation/sources";
import { actLines, lineDiff, officialLines } from "../src/regulation/watch";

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
    expect(at("fsa", { inRussia: true, keyed: true })).toBe("needs-access");
    // a source read with a key waits for it, then reads as any other
    const keyed = (keyedNow: boolean) => connectionState({ ...c("regulation"), access: "key" }, { on: true, inRussia: true, keyed: keyedNow, checks: [] });
    expect([keyed(false), keyed(true)]).toEqual(["needs-access", "reading"]);
    // only what Sila reads itself is the admin's to switch
    expect(CONNECTIONS.filter(switchable).map((x) => x.id)).toEqual(["regulation", "fx", "rosfinmonitoring", "egrul", "fts-representatives"]);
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
      "acts:minpromtorg-goods", "acts:minfin-customs", "acts:fsvps", "acts:minselkhoz-vet", "acts:rosfinmonitoring", "acts:rospotrebnadzor", "acts:fsrar", "acts:cbr"]);
    expect(feeds.every((s) => s.everyHours === 24 && !s.homeOnly && s.url.startsWith("http://publication.pravo.gov.ru/api/Documents?SignatoryAuthorityId="))).toBe(true);
    // (every body the audit names, L1-10: the Bank of Russia's currency-control acts at its own site too, and the Board's and
    // the Council's decisions on the Union's legal portal, each with the rules a new act of theirs would change)
    expect(SOURCES.filter((s) => ["cbr-currency-control", "eaeu-new-decisions", "eaeu-trade-defence"].includes(s.id)).map((s) => [new URL(s.url).host, s.rules.length > 0]))
      .toEqual([["www.cbr.ru", true], ["docs.eaeunion.org", true], ["docs.eaeunion.org", true]]);
    const page = (...acts: [string, string][]) => JSON.stringify({ items: acts.map(([day, n]) => ({ publishDateShort: `${day}T00:00:00`, complexName: n })) });
    const old: [string, string] = ["2026-04-30", "Постановление Правительства Российской Федерации от 29.04.2026 № 488\n \"О введении запрета на ввоз\""];
    const before = actLines(page(old));
    const after = actLines(page(["2026-11-01", "Постановление Правительства Российской Федерации от 31.10.2026 № 1444 \"О введении запрета на ввоз в Российскую Федерацию отдельных категорий товаров\""], old));
    expect(before).toEqual(["2026-04-30 · Постановление Правительства Российской Федерации от 29.04.2026 № 488 \"О введении запрета на ввоз\""]);
    expect(lineDiff(before, after)).toEqual({ added: ["2026-11-01 · Постановление Правительства Российской Федерации от 31.10.2026 № 1444 \"О введении запрета на ввоз в Российскую Федерацию отдельных категорий товаров\""], removed: [] });
  });
});

describe("the Union's acts and the official texts the corpus holds", () => {
  it("a change of an EEC act shows by the acts its page lists as related, and a new wording of a list by its section's files (B-01)", () => {
    // (the block of «Связанные документы» as docs.eaeunion.org's page of Decision No. 30 prints it, read 8 December 2026: a fixture)
    const page = `<div class="DocDetail_Row"><div class="DocDetail_Col _title">Связанные документы</div><div class="DocDetail_Col _value"><a href="/documents/463/10962/" onclick="return false;">Решение Коллегии ЕЭК № 126</a><br><a href="/documents/463/11058/">Решение Коллегии ЕЭК № 155</a></div></div>
      <div class="DocDetail_Files"><a href="/upload/iblock/577/clcd_22042015_30_doc.pdf" target="_blank">Рус</a></div>`;
    expect(officialLines("eaeu", page)).toEqual(["file clcd_22042015_30_doc.pdf", "amended by Решение Коллегии ЕЭК № 126 /documents/463/10962/", "amended by Решение Коллегии ЕЭК № 155 /documents/463/11058/"]);
    // each current wording is watched at the Commission's page of its section by the files it links, not by one file's bytes
    const current = corpusSources().filter((s) => s.id.endsWith("-current"));
    expect(current.map((s) => s.id).sort()).toEqual(["law:cu-299-2010-current", "law:cu-317-2010-current", "law:cu-318-2010-current", "law:eec-30-2015-current", "law:eec-60-2018-current"]);
    // shortcut: no Commission page linking the current Rules of origin (Decision 60) was found on 8 December 2026 (catr/ttr/
    // preferences.php names none), so that wording is watched by its file's bytes; move it to its page once one links it
    expect(current.filter((s) => s.id !== "law:eec-60-2018-current").every((s) => s.kind === undefined && !!s.files && !!s.from && /\.php$/.test(s.url))).toBe(true);
    expect(SOURCES.some((s) => s.id === "eaeu-new-decisions" && s.url === "https://docs.eaeunion.org/documents/")).toBe(true);
  });

  it("every act of the corpus read from an official file or page has a source that watches it (181-I and the SMGS too)", () => {
    const LAW = path.join(__dirname, "../../web/public/law");
    const held = fs.readdirSync(LAW).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(fs.readFileSync(path.join(LAW, f), "utf8")) as { id: string; source: { official?: boolean; url: string } }).filter((t) => t.source.official).map((t) => `law:${t.id}`);
    const watched = new Set(SOURCES.map((s) => s.id));
    expect(held.filter((id) => !watched.has(id))).toEqual([]);
    expect(["law:ru-cbr-181i", "law:ru-cbr-7489u", "law:smgs"].filter((id) => !watched.has(id))).toEqual([]);
  });
});
