// One document read as Sila's reader reads an upload (its own text, or its OCR for a scan or a photo), each field with
// how sure the reader is of it: to see what a simulated run's document (scripts/sim/service.ts keeps every one) or any
// other file reads as.
//
//   npx tsx scripts/sim/readone.ts <type> <file>      e.g. INV invoice.pdf, LC credit.photo.jpg
import fs from "node:fs";
import type { DocType } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../../src/core/env";
import { readWithRules } from "../../src/reader/rules";

const [type, file] = process.argv.slice(2);
if (!type || !file) { console.log("usage: readone.ts <type> <file>"); process.exit(2); }
installServerEnv(); loadTariffFile(tariffPath());
const r = await readWithRules(type as DocType, fs.readFileSync(file), { local: true });
const shown = (v: { value: unknown; confidence: number }) => `${JSON.stringify(v.value)} (${Math.round(v.confidence * 100)}%)`;
for (const [k, v] of Object.entries(r.reading)) {
  if (k === "lines") (v as Record<string, { value: unknown; confidence: number }>[]).forEach((l, i) => console.log(`line ${i + 1}: ${Object.entries(l).map(([f, x]) => `${f} ${shown(x)}`).join(", ")}`));
  else console.log(`${k}: ${shown(v as { value: unknown; confidence: number })}`);
}
