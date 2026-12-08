// The reader's gate (test/reader-simulated.test.ts): a fixed set of the simulated runs' documents, a few of every type,
// upload format and layout, each kept as the text the reader reads off it (a PDF's own lines, or Sila's OCR's for a scan
// or a photo) with what it states. The gate reads them all again with the rules as they are, in seconds, and fails if
// more fields are read wrong as sure, or fewer read right, than the counts kept with them.
//
//   npx tsx scripts/sim/corpus.ts <kept dir> [<per group, 3>]   build it from a run's documents (scripts/sim/service.ts)
//   npx tsx scripts/sim/corpus.ts --rescore                      keep the counts the rules read now (after a fix)
//   npx tsx scripts/sim/corpus.ts --add <file.json>              append documents ([{ name, type, format, stated, lines }]) a fix is shown on, by name
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import type { DocType, Line } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../../src/core/env";
import { prefill } from "../../src/reader/fields";
import { readLines, textLinesOf } from "../../src/reader/rules";
import type { TextLine } from "../../src/reader/text";
import { score, type SimRecord } from "./score";

export const CORPUS = new URL("../../test/fixtures/sim/corpus.json.gz", import.meta.url).pathname;
export type CorpusDoc = { name: string; type: DocType; format: string; stated: Record<string, unknown> & { lines?: Line[] }; consignee?: string; lines: TextLine[] };
export type Corpus = { counts: { fields: number; right: number; wrong: number }; docs: CorpusDoc[] };

/** One document read again from its kept text and scored against what it states (score.ts). */
export function rescore(d: CorpusDoc): SimRecord {
  const rec: SimRecord = { walk: d.name, file: d.name, type: d.type, format: d.format, right: [], flagged: [], wrong: [], blank: [], typed: [] };
  const pre = prefill(readLines(d.type, d.lines), 0.9);
  const got = { ...pre.entered } as Record<string, unknown> & { lines?: Line[] }, truth = { ...d.stated };
  // (the consignee by the name printed: the upload form picks the company that name is)
  if (typeof truth.consignee === "string") { truth.consignee = d.consignee; got.consignee = (got as { consigneeName?: string }).consigneeName; }
  return score(rec, d.type, truth, got, new Set(pre.doubt));
}
export function counts(docs: CorpusDoc[]) {
  const all = docs.map(rescore);
  return { fields: all.reduce((n, r) => n + r.right.length + r.flagged.length + r.wrong.length + r.blank.length, 0),
    right: all.reduce((n, r) => n + r.right.length, 0), wrong: all.reduce((n, r) => n + r.wrong.length, 0) };
}
const save = (c: Corpus) => { fs.mkdirSync(path.dirname(CORPUS), { recursive: true }); fs.writeFileSync(CORPUS, zlib.gzipSync(JSON.stringify(c))); };

if (process.argv[1]?.endsWith("corpus.ts")) {
  installServerEnv(); loadTariffFile(tariffPath());
  const [dir, per = "3"] = process.argv.slice(2);
  if (dir === "--rescore") {
    const c = JSON.parse(zlib.gunzipSync(fs.readFileSync(CORPUS)).toString("utf8")) as Corpus;
    c.counts = counts(c.docs); save(c);
    console.log(`kept: ${c.counts.right} of ${c.counts.fields} fields right, ${c.counts.wrong} wrong as sure`);
  } else if (dir === "--add") {
    const c = JSON.parse(zlib.gunzipSync(fs.readFileSync(CORPUS)).toString("utf8")) as Corpus;
    const more = (JSON.parse(fs.readFileSync(per, "utf8")) as CorpusDoc[]).filter((d) => !c.docs.some((x) => x.name === d.name));
    c.docs.push(...more); c.counts = counts(c.docs); save(c);
    console.log(`${more.length} added, ${c.docs.length} kept: ${c.counts.right} of ${c.counts.fields} fields right, ${c.counts.wrong} wrong as sure`);
  } else if (dir) {
    // a few of each type, format and layout, the same ones every time (by name)
    const groups = new Map<string, string[]>();
    for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".json")).sort()) {
      const j = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")) as { type: string; format: string; ctx: { variant?: number } };
      const k = `${j.type} ${j.format} ${j.ctx.variant ?? 0}`;
      groups.set(k, [...(groups.get(k) ?? []), f]);
    }
    const docs: CorpusDoc[] = [];
    for (const [, fs_] of [...groups].sort()) for (const f of fs_.slice(0, Number(per))) {
      const name = f.replace(/\.json$/, "");
      const j = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")) as { type: DocType; format: string; stated: CorpusDoc["stated"]; ctx: { consignee?: { name: string }; buyer?: { name: string } } };
      const file = path.join(dir, j.format === "pdf" ? `${name}.pdf` : `${name}.${j.format}.jpg`);
      if (!fs.existsSync(file)) continue;
      try {
        const lines = (await textLinesOf(fs.readFileSync(file), { local: true }))
          .map((l) => ({ ...l, y: Math.round(l.y * 10) / 10, words: l.words.map((w) => ({ ...w, x: Math.round(w.x * 10) / 10, y: Math.round(w.y * 10) / 10, w: Math.round(w.w * 10) / 10, h: Math.round(w.h * 10) / 10, ...(w.c !== undefined ? { c: Math.round(w.c * 1000) / 1000 } : {}) })) }));
        docs.push({ name, type: j.type, format: j.format, stated: j.stated, ...(typeof j.stated.consignee === "string" ? { consignee: j.ctx.consignee?.name ?? j.ctx.buyer?.name } : {}), lines });
      } catch { /* a file no text could be read off stays out: the gate is about reading */ }
      if (docs.length % 25 === 0) console.log(`${docs.length} documents`);
    }
    const c: Corpus = { counts: counts(docs), docs };
    save(c);
    console.log(`${docs.length} documents kept in ${CORPUS} (${Math.round(fs.statSync(CORPUS).size / 1024)} KB): ${c.counts.right} of ${c.counts.fields} fields right, ${c.counts.wrong} wrong as sure`);
  } else console.log("usage: corpus.ts <kept dir> [<per group>] | --rescore");
}
