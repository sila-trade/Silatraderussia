import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

// One function per fact, and nothing else reads the state (docs/build/FACTS-PLAN.md). Every read of the stored data
// (types.ts), by the field read and the file that reads it, worked out by the type checker: `.state` on a checklist row
// and `.state` on a declaration are different fields, which no text search tells apart. A field that says where
// something stands (docs/build/facts-fields.json: its area) is read by the fact functions only (the files listed under
// "facts"), by the actions that write it and by the projection of who sees what; everywhere else asks a fact function.
// What is left is counted per file and area (docs/build/reads-baseline.json): a count may fall, never rise, and a field
// of the file, a row or a document that isn't classified fails, so a new state field can't slip past.
//   node server/scripts/check-reads.mjs              fail if a file reads more state than it did, or a field is unclassified
//   node server/scripts/check-reads.mjs --update     record the counts once they fell (never raises one)
//   node server/scripts/check-reads.mjs --update --admit DIR   also record the files under DIR the scan didn't reach
//                                                              before, as they are (once, when the scan widens)
//   node server/scripts/check-reads.mjs --file F     each state read left in F, by line, with its field and area
//   node server/scripts/check-reads.mjs --field X.y  every place that reads X.y
//   node server/scripts/check-reads.mjs --area A     each state read of area A left, by file and line
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const web = path.join(root, "web");
const ts = createRequire(path.join(web, "package.json"))("typescript");
const TYPES = path.join(web, "src/lib/sila/types.ts");
const CONFIG = JSON.parse(fs.readFileSync(path.join(root, "docs/build/facts-fields.json"), "utf8"));
const BASELINE = path.join(root, "docs/build/reads-baseline.json");
const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : undefined; };

// the web app (its core, pages and screens) and the server (its routes, e-mails, jobs), each with its own compiler settings
const projects = [["web", "src"], ["server", "src"]].map(([dir, src]) => {
  const at = path.join(root, dir);
  const cfg = ts.getParsedCommandLineOfConfigFile(path.join(at, "tsconfig.json"), {}, { ...ts.sys, onUnRecoverableConfigFileDiagnostic: () => {} });
  const files = cfg.fileNames.filter((f) => f.startsWith(path.join(at, src) + path.sep) && !f.endsWith(".d.ts") && !/\.test\.tsx?$/.test(f));
  return { files, program: ts.createProgram(files, { ...cfg.options, noEmit: true, incremental: false }) };
});
const program = projects[0].program;
const problems = [];

// every field of the types that list each one must be classified
for (const p of projects) p.checker = p.program.getTypeChecker(); // (binding sets the parents the text of a node is read through)
const typesFile = program.getSourceFile(TYPES);
for (const st of typesFile.statements) {
  const conf = (ts.isTypeAliasDeclaration(st) || ts.isInterfaceDeclaration(st)) && CONFIG.types[st.name.text];
  if (!conf?.explicit) continue;
  const members = ts.isInterfaceDeclaration(st) ? st.members : ts.isTypeLiteralNode(st.type) ? st.type.members : [];
  for (const m of members) if (m.name && !(m.name.getText() in conf.fields)) problems.push(`${st.name.text}.${m.name.getText()} isn't classified in docs/build/facts-fields.json (state, with its area, or recorded)`);
}

/** A stored field's class: its own, the nearest field above it's, its type's default, else recorded. */
function classOf(field) {
  const [type, ...rest] = field.split(".");
  const conf = CONFIG.types[type];
  if (!conf) return "recorded";
  for (let n = rest.length; n > 0; n--) { const c = conf.fields?.[rest.slice(0, n).join(".")]; if (c) return c; }
  return conf.default ?? "recorded";
}

/** The stored field a property symbol is, as "Type.path.to.field", when it is declared in types.ts. */
function fieldOf(sym) {
  const out = new Set();
  for (const d of sym?.declarations ?? []) {
    if (d.getSourceFile().fileName !== TYPES || !(ts.isPropertySignature(d) || ts.isPropertyDeclaration(d)) || !d.name) continue;
    const names = [d.name.getText()];
    let p = d.parent;
    while (p) {
      if (ts.isTypeAliasDeclaration(p) || ts.isInterfaceDeclaration(p)) { names.push(p.name.text); break; }
      if (ts.isPropertySignature(p) && p.name) names.push(p.name.getText());
      p = p.parent;
    }
    if (p) out.add(names.reverse().join("."));
  }
  return [...out];
}

const isWrite = (n) => {
  const p = n.parent;
  if (ts.isBinaryExpression(p) && p.left === n && p.operatorToken.kind >= ts.SyntaxKind.FirstAssignment && p.operatorToken.kind <= ts.SyntaxKind.LastAssignment) return true;
  return ts.isDeleteExpression(p) || ((ts.isPrefixUnaryExpression(p) || ts.isPostfixUnaryExpression(p)) && [ts.SyntaxKind.PlusPlusToken, ts.SyntaxKind.MinusMinusToken].includes(p.operator));
};

const facts = new Set(CONFIG.facts), exempt = new Set(Object.keys(CONFIG.exempt));
const reads = []; // { file, line, field, area }
const all = {}; // field -> file -> count (every read, for --field)
for (const { files, program: prog, checker } of projects) for (const sf of prog.getSourceFiles()) {
  if (!files.includes(sf.fileName)) continue;
  const rel = path.relative(root, sf.fileName);
  const guarded = !facts.has(rel) && !exempt.has(rel);
  const visit = (n) => {
    let sym;
    if (ts.isPropertyAccessExpression(n)) sym = checker.getSymbolAtLocation(n.name);
    else if (ts.isElementAccessExpression(n) && ts.isStringLiteral(n.argumentExpression)) sym = checker.getSymbolAtLocation(n.argumentExpression);
    else if (ts.isBindingElement(n) && ts.isObjectBindingPattern(n.parent)) sym = checker.getNonNullableType(checker.getTypeAtLocation(n.parent)).getProperty?.((n.propertyName ?? n.name).getText());
    if (sym && !isWrite(n)) for (const field of fieldOf(sym)) {
      const line = sf.getLineAndCharacterOfPosition(n.getStart()).line + 1;
      ((all[field] ??= {})[rel] ??= []).push(line);
      const area = classOf(field);
      if (guarded && area in CONFIG.areas) reads.push({ file: rel, line, field, area });
    }
    ts.forEachChild(n, visit);
  };
  visit(sf);
}

if (arg("--field")) {
  for (const [file, lines] of Object.entries(all[arg("--field")] ?? {}).sort()) console.log(`${file}: ${lines.join(", ")}`);
  process.exit(0);
}
if (arg("--area")) {
  const seen = new Set();
  for (const r of reads.filter((x) => x.area === arg("--area")).sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line)) {
    const k = `${r.file}:${r.line}\t${r.field}`;
    if (!seen.has(k)) { seen.add(k); console.log(k); }
  }
  process.exit(0);
}
if (arg("--file")) {
  const want = arg("--file").replace(/^\.\//, "");
  for (const r of reads.filter((x) => x.file === want || x.file.endsWith(`/${want}`)).sort((a, b) => a.line - b.line)) console.log(`${r.line}\t${r.area}\t${r.field}`);
  process.exit(0);
}

const now = {};
for (const r of reads) { const f = (now[r.file] ??= {}); f[r.area] = (f[r.area] ?? 0) + 1; }
const byArea = (counts) => { const t = {}; for (const f of Object.values(counts)) for (const [a, n] of Object.entries(f)) t[a] = (t[a] ?? 0) + n; return t; };
const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);
let base = fs.existsSync(BASELINE) ? JSON.parse(fs.readFileSync(BASELINE, "utf8")).files : undefined;

if (process.argv.includes("--update") || !base) {
  const kept = {};
  for (const [file, f] of Object.entries(now)) for (const [a, n] of Object.entries(f)) {
    const was = base?.[file]?.[a];
    // (never adds what the baseline didn't have, but for the files a widened scan reaches for the first time)
    if (base && was === undefined && !(arg("--admit") && file.startsWith(arg("--admit")) && !base[file])) continue;
    (kept[file] ??= {})[a] = base && was !== undefined ? Math.min(n, was) : n;
  }
  const sorted = Object.fromEntries(Object.entries(kept).sort());
  fs.writeFileSync(BASELINE, `${JSON.stringify({ note: "Reads of a state field outside the fact functions (server/scripts/check-reads.mjs, docs/build/FACTS-PLAN.md), per file and area: each count may only fall, to zero.", total: sum(byArea(sorted)), areas: byArea(sorted), files: sorted }, null, 1)}\n`);
  console.log(`reads baseline ${base ? "updated" : "written"}: ${sum(byArea(sorted))} reads of state outside the fact functions`);
  base = sorted;
}

for (const [file, f] of Object.entries(now)) for (const [a, n] of Object.entries(f)) {
  const was = base?.[file]?.[a] ?? 0;
  if (base && n > was) problems.push(`${file} reads ${a} state ${n} times, ${n - was} more than before: ask a fact function instead (--file ${file} lists each)`);
}
const areas = byArea(now);
if (problems.length) { for (const p of problems) console.log(`   ${p}`); process.exit(1); }
console.log(`reads ok: ${sum(areas)} reads of state outside the fact functions (${Object.entries(areas).sort((a, b) => b[1] - a[1]).map(([a, n]) => `${a} ${n}`).join(", ")}), in ${Object.keys(now).length} files`);
