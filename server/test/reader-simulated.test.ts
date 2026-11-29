import fs from "node:fs";
import zlib from "node:zlib";
import { beforeAll, describe, expect, it } from "vitest";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { CORPUS, type Corpus, rescore } from "../scripts/sim/corpus";

// The reader's gate (docs/NEXT-STEPS.md, section 4): the simulated runs' documents, a few of every type, upload format and
// layout, kept as the text the reader reads off them (a PDF's own, or Sila's OCR's for a scan or a photo) with what each
// states. Read again by the rules as they are and scored field by field: a change may read more fields right and fewer
// wrong as sure, never the other way. This one gate stands for a test per layout: a fix to the reader is shown here, by
// the counts, and kept with `npx tsx scripts/sim/corpus.ts --rescore`.

const corpus = JSON.parse(zlib.gunzipSync(fs.readFileSync(CORPUS)).toString("utf8")) as Corpus;
let now: { fields: number; right: number; wrong: string[] };

beforeAll(() => {
  installServerEnv(); loadTariffFile(tariffPath());
  const all = corpus.docs.map((d) => ({ d, r: rescore(d) }));
  now = { fields: all.reduce((n, { r }) => n + r.right.length + r.flagged.length + r.wrong.length + r.blank.length, 0), right: all.reduce((n, { r }) => n + r.right.length, 0),
    wrong: all.flatMap(({ d, r }) => r.wrong.map((w) => `${d.name} (${d.format}) ${w.k}: ${JSON.stringify(w.read)} for ${JSON.stringify(w.truth)}`)) };
});

describe(`the reader on ${corpus.docs.length} simulated documents`, () => {
  it(`reads no more fields wrong as sure than the ${corpus.counts.wrong} kept`, () => {
    expect(now.wrong.length, now.wrong.join("\n")).toBeLessThanOrEqual(corpus.counts.wrong);
  });
  it(`reads at least the ${corpus.counts.right} fields right it read`, () => {
    expect(now.right).toBeGreaterThanOrEqual(corpus.counts.right);
  });
});
