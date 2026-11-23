import { beforeAll, describe, expect, it } from "vitest";
import { briefSummaryWords, monthBriefWords } from "@core/brief-words";
import { seed } from "@core/seed";
import type { BriefFigures } from "@core/brief";
import { fmtDate } from "../../web/src/lib/format";
import { installServerEnv } from "../src/core/env";

// What the integrity brief says to the head of a post, from the rules core (brief-words.ts): its summary, a line for
// each fact the figures hold and none for what they don't, and each month's brief in one line.

const AT = "2026-11-01T09:00:00.000Z";
const figures = (more: Partial<BriefFigures> = {}): BriefFigures => ({
  files: 4, reviewed: 3, noticeDays: 6, problems: {} as BriefFigures["problems"], caught: 1, signals: {} as BriefFigures["signals"],
  stake: 0, staked: 0, origins: [], invoices: 0, signedByVerified: 0, onHold: [], stages: {} as BriefFigures["stages"], ...more,
});

beforeAll(() => installServerEnv());

describe("the integrity brief's words", () => {
  it("says only what the figures hold, one line each", () => {
    const st = seed(AT);
    const quiet = briefSummaryWords(st, figures());
    expect(quiet.map((w) => w.en)).toEqual(["Files were sent 6 days before arrival on average.", "The checks found 1 document problem before declaration."]);
    const busy = briefSummaryWords(st, figures({ noticeDays: -2, caught: 3, stake: 1250, staked: 2, invoices: 4, signedByVerified: 3, onHold: ["ningbo"] }));
    expect(busy.map((w) => w.en)).toEqual([
      "Files were sent 2 days after arrival on average.",
      "The checks found 3 document problems before declaration.",
      "About RUB 1,250 of duty rests on 2 files: invoice values well under the exports of the same goods to Russia (UN Comtrade) or under the export declaration, and duty-free origins the certificate doesn't back.",
      "3 of 4 invoices were signed by a verified exporter.",
      `Verification on hold: ${st.orgs.ningbo.short.en}, after a change Sila is checking again.`,
    ]);
    expect(briefSummaryWords(st, figures({ noticeDays: 0 }))[0].ar).toBe("أُرسلت الملفات في يوم الوصول في المتوسط.");
    // no files: nothing averaged over none (audit 15 November, N14)
    expect(briefSummaryWords(st, figures({ files: 0, noticeDays: 0, caught: 0 })).map((w) => w.en)).toEqual(["No files were sent in."]);
  });

  it("puts a month's brief in one line", () => {
    const m = { post: "spb", at: AT, figures: figures({ files: 12, caught: 1, stake: 300 }) };
    expect(monthBriefWords(m).en).toBe(`12 files sent in · 1 problem caught · RUB 300 at stake · Big Port of Saint Petersburg · made ${fmtDate(AT, "en")}`);
    expect(monthBriefWords({ ...m, figures: figures({ files: 1, caught: 0 }) }).en).toBe(`1 file sent in · 0 problems caught · Big Port of Saint Petersburg · made ${fmtDate(AT, "en")}`);
  });
});
