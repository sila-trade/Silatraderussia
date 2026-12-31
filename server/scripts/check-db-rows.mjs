import fs from "node:fs";
import path from "node:path";

// The database hands every row the same types, once, in server/src/db/client.ts: a timestamp as an ISO string, int8
// and numeric as numbers. A query that types a column as a Date compiles and fails at its first row (the audit log's
// 500: `r.at.toISOString is not a function`), so a row's type names what the pool returns, never a Date.
//   node server/scripts/check-db-rows.mjs        fail on any, by file and line
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : /\.ts$/.test(e.name) ? [path.join(d, e.name)] : []);
const bad = [];
for (const f of walk(path.join(root, "server/src"))) {
  const src = fs.readFileSync(f, "utf8");
  // (a query's row type: `.query<{ … }>(`, over lines)
  for (const m of src.matchAll(/\.query<(\{[^()]*?\})(?:\[\])?>\s*\(/gs)) {
    if (/:\s*Date\b/.test(m[1])) bad.push(`${path.relative(root, f)}:${src.slice(0, m.index).split("\n").length}  ${m[1].replace(/\s+/g, " ").slice(0, 120)}`);
  }
}
if (bad.length) {
  console.log(`db rows: ${bad.length} query typing a column as a Date (the pool returns a timestamp as an ISO string: server/src/db/client.ts):\n${bad.map((b) => `   ${b}`).join("\n")}`);
  process.exit(1);
}
console.log("db rows ok: no query types a column as a Date");
