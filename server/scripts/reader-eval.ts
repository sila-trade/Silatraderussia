import fs from "node:fs";
import path from "node:path";
import type { DocType } from "@core/types";
import { loadConfig } from "../src/config";
import { readWithClaude } from "../src/reader/claude";
import { compare, type Outcome, type Reading, type ReadValue } from "../src/reader/fields";
import { readerFrom } from "../src/reader/reader";
import { readWithRules } from "../src/reader/rules";

// The reader's evaluation harness: every labelled document in a directory (`name.pdf` or an image, beside `name.json`
// with { type, stated }), read by the configured reader and compared field by field with what it should state.
// Prints accuracy per type and the fields it gets wrong most; writes the full report beside the samples.
//
//   npm run reader-eval -- <dir>                                     (Sila's own reader, by its rules)
//   READER_PROVIDER=claude ANTHROPIC_API_KEY=… npm run reader-eval -- <dir>

const [dir] = process.argv.slice(2);
if (!dir) { console.log("usage: reader-eval <dir of labelled documents>"); process.exit(2); }
const r = readerFrom(loadConfig({ ...process.env, DATABASE_URL: process.env.DATABASE_URL ?? "postgresql://unused/unused", APP_SECRET: process.env.APP_SECRET ?? "x".repeat(40) }));
console.log(`reader: ${r.id}`);

const MIME: Record<string, string> = { ".pdf": "application/pdf", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".tif": "image/tiff", ".tiff": "image/tiff" };
const files = fs.readdirSync(dir).filter((f) => MIME[path.extname(f).toLowerCase()] && fs.existsSync(path.join(dir, f.replace(/\.[^.]+$/, ".json")))).sort();
const results: { file: string; type: string; ms?: number; outcome?: Outcome; sure?: string[]; reading?: Reading; error?: string }[] = [];
/** The value read for a field the outcome names ("total", "lines.1.qty", "covers.packages"). */
const valueAt = (r: Reading, k: string): ReadValue | undefined => k.split(".").reduce<unknown>((o, p) => (o as Record<string, unknown> | undefined)?.[p], r) as ReadValue | undefined;
for (const f of files) {
  const label = JSON.parse(fs.readFileSync(path.join(dir, f.replace(/\.[^.]+$/, ".json")), "utf8")) as { type: DocType; stated: Record<string, unknown> };
  try {
    const bytes = fs.readFileSync(path.join(dir, f));
    const read = r.engine === "claude" ? await readWithClaude(r.cfg!, label.type, bytes, MIME[path.extname(f).toLowerCase()]) : await readWithRules(label.type, bytes, r.ocr);
    const outcome = compare(label.type, read.reading, label.stated as never);
    // a field read wrong is marked for the sender to check (below the bar the form marks at) or filled as sure
    const sure = Object.entries(outcome.fields).filter(([, v]) => v === "corrected").map(([k]) => k).filter((k) => (valueAt(read.reading, k)?.confidence ?? 0) >= r.checkBelow);
    results.push({ file: f, type: label.type, ms: read.ms, outcome, sure, reading: read.reading });
    console.log(`${f}  ${outcome.agreed}/${outcome.total}  ${read.ms} ms${sure.length ? `  wrong as sure: ${sure.join(", ")}` : ""}`);
  } catch (e) { results.push({ file: f, type: label.type, error: (e as Error).message }); console.log(`${f}  ERROR ${(e as Error).message}`); }
}

const byType = new Map<string, { docs: number; agreed: number; total: number; missed: number; sure: number; wrong: Map<string, number> }>();
for (const x of results) {
  const t = byType.get(x.type) ?? { docs: 0, agreed: 0, total: 0, missed: 0, sure: 0, wrong: new Map() };
  t.docs++;
  if (x.outcome) {
    t.agreed += x.outcome.agreed; t.total += x.outcome.total; t.sure += x.sure?.length ?? 0;
    t.missed += Object.values(x.outcome.fields).filter((v) => v === "missed").length;
    for (const [k, v] of Object.entries(x.outcome.fields)) if (v === "corrected" || v === "missed") { const f = k.replace(/^lines\.\d+\./, "lines."); t.wrong.set(f, (t.wrong.get(f) ?? 0) + 1); }
  }
  byType.set(x.type, t);
}
console.log(`\nreader ${r.id}`);
for (const [type, t] of byType) {
  const worst = [...t.wrong].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, n]) => `${k} ×${n}`).join(", ");
  console.log(`${type.padEnd(8)} ${t.docs} documents  ${t.total ? ((100 * t.agreed) / t.total).toFixed(1) : "–"}% of fields (${t.agreed}/${t.total}), ${t.missed} blank, ${t.sure} wrong as sure${worst ? `  wrong: ${worst}` : ""}`);
}
const all = [...byType.values()].reduce((a, t) => ({ agreed: a.agreed + t.agreed, total: a.total + t.total, missed: a.missed + t.missed, sure: a.sure + t.sure }), { agreed: 0, total: 0, missed: 0, sure: 0 });
console.log(`all      ${results.length} documents  ${all.total ? ((100 * all.agreed) / all.total).toFixed(1) : "–"}% of fields (${all.agreed}/${all.total}), ${all.missed} blank, ${all.total - all.agreed - all.missed - all.sure} wrong but marked, ${all.sure} wrong as sure`);
const report = path.join(dir, `report-${new Date().toISOString().replace(/[:.]/g, "-")}.json`);
fs.writeFileSync(report, JSON.stringify({ reader: r.id, at: new Date().toISOString(), results }, null, 2));
console.log(`\nreport: ${report}`);
process.exitCode = results.some((x) => x.error) ? 1 : 0;
