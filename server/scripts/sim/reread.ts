// The documents a simulated run kept (scripts/sim/service.ts's output directory), read again with the reader as it is
// now and scored as the walk scored them (score.ts): to see a fix to the reader on every document it touches without
// running the walks again. The reading is laid over the form as fields.ts prefill lays it; a consignee is compared by
// the name the document prints (the walk compares the company the form picks).
//
//   npx tsx scripts/sim/reread.ts <dir> <out.jsonl> [<name filter, a regular expression>]
//   node scripts/sim/report.mjs <out.jsonl>
import fs from "node:fs";
import path from "node:path";
import type { DocType, Line } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../../src/core/env";
import { prefill } from "../../src/reader/fields";
import { readWithRules } from "../../src/reader/rules";
import { score, type SimRecord } from "./score";

const [dir, out, filter] = process.argv.slice(2);
if (!dir || !out) { console.log("usage: reread.ts <dir> <out.jsonl> [<name filter>]"); process.exit(2); }
installServerEnv(); loadTariffFile(tariffPath());
fs.writeFileSync(out, "");
const kept = fs.readdirSync(dir).filter((f) => f.endsWith(".json") && (!filter || new RegExp(filter).test(f))).sort();
let n = 0;
for (const f of kept) {
  const name = f.replace(/\.json$/, "");
  const doc = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")) as { type: DocType; format: string; stated: Record<string, unknown> & { lines?: Line[] }; ctx: { consignee?: { name: string }; buyer?: { name: string } } };
  const file = path.join(dir, doc.format === "pdf" ? `${name}.pdf` : `${name}.${doc.format}.jpg`);
  const rec: SimRecord = { walk: name, file: name, type: doc.type, format: doc.format, path: file, right: [], flagged: [], wrong: [], blank: [], typed: [] };
  if (!fs.existsSync(file)) continue;
  try {
    const r = await readWithRules(doc.type, fs.readFileSync(file), { local: true });
    rec.ms = r.ms;
    const pre = prefill(r.reading, 0.9);
    const got = { ...pre.entered } as Record<string, unknown> & { lines?: Line[] };
    const truth = { ...doc.stated };
    // (the consignee by the name printed: the walk's form picks the company that name is)
    if (typeof truth.consignee === "string") { truth.consignee = doc.ctx.consignee?.name ?? doc.ctx.buyer?.name; got.consignee = (got as { consigneeName?: string }).consigneeName; }
    score(rec, doc.type, truth, got, new Set(pre.doubt));
  } catch (e) { rec.error = String((e as Error).message).slice(0, 300); }
  fs.appendFileSync(out, `${JSON.stringify(rec)}\n`);
  if (++n % 25 === 0) console.log(`${n} of ${kept.length}`);
}
console.log(`${n} documents read again into ${out}`);
