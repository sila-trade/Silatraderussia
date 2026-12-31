import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

// The live suites name what a screen shows by the rules core's own words: T("…") turns an English sentence of the
// catalogue into the Russian the screen shows (web/tests/e2e-live/ru.cjs). A sentence the catalogue no longer holds
// comes back as it was written, in English, and a Russian screen never shows it: the check after it fails in CI's
// release run (a sentence reworded: «to name a new broker»), or passes for ever (a removed button "not shown"). So
// every literal T() of the suites CI runs, and of the files they load, is a sentence of the catalogue; what is data (a
// company, a reference, a code) is written without T().
//   node server/scripts/check-live-words.mjs        fail on any, by file and line
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const LIVE = path.join(root, "web/tests/e2e-live");
const require = createRequire(import.meta.url);
const { T } = require(path.join(LIVE, "ru.cjs"));

// (the suites CI's release run starts, from its own list, and every file of the suites' folder they load; the suites set
// aside and the drivers run by hand are rebuilt on the catalogue when they are taken up again)
const ci = fs.readFileSync(path.join(root, ".github/workflows/ci.yml"), "utf8");
const suites = [...ci.matchAll(/^\s+suites:\s*(.+)$/gm)].flatMap((m) => m[1].trim().split(/\s+/));
const files = new Set(), todo = suites.map((s) => path.join(LIVE, `${s}.cjs`));
while (todo.length) {
  const f = todo.pop();
  if (files.has(f) || !fs.existsSync(f)) continue;
  files.add(f);
  for (const m of fs.readFileSync(f, "utf8").matchAll(/require\(\s*"(\.{1,2}\/[^"]+\.cjs)"\s*\)/g)) todo.push(path.resolve(path.dirname(f), m[1]));
}

/** a pattern's alternatives at its top level (outside groups and classes) */
function branches(src) {
  const out = []; let depth = 0, cls = false, cur = "";
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (c === "\\") { cur += c + (src[++i] ?? ""); continue; }
    if (cls) { if (c === "]") cls = false; cur += c; continue; }
    if (c === "[") cls = true; else if (c === "(") depth++; else if (c === ")") depth--;
    if (c === "|" && depth === 0) { out.push(cur); cur = ""; continue; }
    cur += c;
  }
  out.push(cur);
  return out.length > 1 ? out : [src];
}
const LITERAL = /\b[TK]\(\s*(\/(?:\\.|\[(?:\\.|[^\]\\])*\]|[^/\n\\[])+\/[a-z]*|"(?:\\.|[^"\\\n])*")/g;
const bad = [];
for (const f of [...files].sort()) {
  const src = fs.readFileSync(f, "utf8");
  for (const m of src.matchAll(LITERAL)) {
    if (src.slice(m.index, m.index + 1) === "K") continue;
    let v;
    try { v = (0, eval)(m[1]); } catch { continue; }
    // (each alternative of a pattern on its own: one the catalogue still holds doesn't carry one it doesn't)
    for (const one of v instanceof RegExp ? branches(v.source).map((b) => new RegExp(b, v.flags)) : [v]) {
      const words = one instanceof RegExp ? one.source : one;
      // (English words of a sentence, two or more: not a reference, a code, an address or Russian already)
      if (!/[A-Za-z]{2,}\W+[A-Za-z]{2,}/.test(words) || /[А-Яа-яЁё]/.test(words)) continue;
      let r;
      try { r = T(one); } catch { continue; }
      if (String(r) === String(one)) bad.push(`${path.relative(root, f)}:${src.slice(0, m.index).split("\n").length}  ${String(one)}`);
    }
  }
}
if (bad.length) {
  console.log(`live words: ${bad.length} T() the catalogue holds no sentence for (reworded or removed: the current sentence, or the value without T()):\n${bad.map((b) => `   ${b}`).join("\n")}`);
  process.exit(1);
}
console.log(`live words ok: every T() of the ${files.size} files CI's live suites run is a sentence of the catalogue`);
