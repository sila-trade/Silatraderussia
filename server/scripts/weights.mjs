// Writes test/weights.json from a vitest JSON report: how long each test file took, in seconds, so CI's release run
// deals its walk parts by what they take (scripts/test.mjs). Run after a full walk run:
//   npx vitest run test/journeys*.test.ts --fileParallelism --reporter=json --outputFile.json=/tmp/w.json
//   node scripts/weights.mjs /tmp/w.json
import { readFileSync, writeFileSync } from "node:fs";

const here = new URL("..", import.meta.url).pathname;
const r = JSON.parse(readFileSync(process.argv[2], "utf8")).testResults ?? [];
const out = Object.fromEntries(r.map((x) => [`test/${x.name.split("/test/").pop()}`, Math.round((x.endTime - x.startTime) / 1000)]).sort(([a], [b]) => a.localeCompare(b)));
writeFileSync(`${here}test/weights.json`, `${JSON.stringify(out, null, 2)}\n`);
console.log(out);
