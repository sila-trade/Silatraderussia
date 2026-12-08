// Audit 2026-12-07, L1-11: Изменения актов ЕЭК и новые редакции перечней не видны: признака «имеются изменения и дополнения» на страницах портала ЕАЭС нет, а «-current» сравниваются по байтам одного файла
// The proof: fails on the audited commit 971700ce for the reason the card gives; passes once the fix lands.
// Kept out of the lanes (scripts/test.mjs reads server/test/*.test.ts only): npx vitest run test/zz-audit/L1-11.test.ts
import { describe, expect, it } from "vitest";
import fs from "node:fs";
import { corpusSources, SOURCES } from "../../src/regulation/sources";
import { officialLines } from "../../src/regulation/watch";

// Audit L1 (temporary): the regulation watcher. Which bodies' new acts it reads, whether a list republished under a new
// file's name is seen, whether a change reaches the reviewer, and whether a source it can't read shows.

// The EAEU legal portal's pages for ТК ЕАЭС and Decision 30, saved on 7 December 2026.
const page = (name: string) => fs.readFileSync(new URL(`./fixtures/L1-11-${name}.html`, import.meta.url), "utf8");


describe("L1 watcher: a list republished under a new file's name", () => {
  it("the current wordings of 317, 318, 299 and Decision 30 are watched at the Commission's page, by the files it links", () => {
    const cur = corpusSources().filter((s) => s.id.endsWith("-current"));
    console.log(cur.map((s) => `${s.id} kind=${s.kind} url=${decodeURIComponent(s.url).split("/").pop()}`));
    const pages = ["veterinarno-sanitarnye-mery.php", "karantinnye-fitosanitarnye-mery.php", "sanitarnye-mery.php", "ep.new.php"];
    const unwatched = pages.filter((p) => !SOURCES.some((s) => s.url.endsWith(p) && !!s.files));
    expect(unwatched, "a new wording posted as a new file (e.g. «…_v-red.-Resh.-_102.pdf» → «…_150.pdf») is never read").toEqual([]);
  });
  it("the EAEU legal portal's page lists the acts amending ТК ЕАЭС and Decision 30 (what kind 'eaeu' compares)", () => {
    const tk = officialLines("eaeu", page("tk"));
    const d30 = officialLines("eaeu", page("eec30"));
    console.log("ТК ЕАЭС:", tk, "| Decision 30:", d30);
    expect(d30.some((l) => l.startsWith("amended by")), "Decision 30 has been amended over a hundred times; the page lists none").toBe(true);
  });
});


