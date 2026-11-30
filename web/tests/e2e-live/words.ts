// Every sentence the rules core holds, English and Russian, by its path (module.export.key…): what the live suites name
// a control or a text by (ru.cjs). Written by ru.cjs whenever a source is newer than the index, so the suites read the
// very words the screens show: the same sources give the same index, and the same index the same selectors.
//
//   npx tsx tests/e2e-live/words.ts <out.json>
import fs from "fs";
import path from "path";
import ts from "typescript";

const CORE = path.resolve(__dirname, "../../src/lib");
const out: Record<string, { en: string; ru?: string }> = {};
// (a sentence: an object with its English, its Russian where it has one, and the catalogue's own keys beside them)
const isBi = (v: unknown): v is { en: string; ru?: string } => !!v && typeof v === "object" && typeof (v as { en?: unknown }).en === "string"
  && Object.keys(v).every((k) => ["en", "ru", "p", "moved", "note"].includes(k));

function walk(v: unknown, at: string, depth: number, seen: Set<unknown>) {
  if (!v || typeof v !== "object" || seen.has(v) || depth > 5) return;
  seen.add(v);
  if (isBi(v)) { out[at] = { en: v.en, ...(typeof v.ru === "string" ? { ru: v.ru } : {}) }; return; }
  for (const k of Object.keys(v)) walk((v as Record<string, unknown>)[k], `${at}.${k}`, depth + 1, seen);
}

/** a text as the source writes it: a string, or a template whose expressions are placeholders ("Remove {x}") */
function text(n: ts.Node | undefined): string | undefined {
  if (!n) return undefined;
  if (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) return n.text;
  if (ts.isTemplateExpression(n)) return n.head.text + n.templateSpans.map((s) => `{x}${s.literal.text}`).join("");
  if (ts.isParenthesizedExpression(n)) return text(n.expression);
  return undefined;
}
/** the pairs a source writes out where it composes them (inside a function, out of an export's reach): b("…", "…"),
 * tx("…", "…"), { en: "…", ru: "…" } and a refusal's two, by the file and line they are on */
function written(file: string) {
  const src = ts.createSourceFile(file, fs.readFileSync(file, "utf8"), ts.ScriptTarget.Latest, true, file.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const name = path.relative(CORE, file).replace(/^sila\//, "").replace(/\.tsx?$/, "");
  const add = (n: ts.Node, en?: string, ru?: string) => {
    if (en === undefined || !/[A-Za-z]/.test(en)) return;
    out[`${name}:${src.getLineAndCharacterOfPosition(n.getStart()).line + 1}:${src.getLineAndCharacterOfPosition(n.getStart()).character}`] = { en, ...(ru !== undefined ? { ru } : {}) };
  };
  const visit = (n: ts.Node) => {
    if (ts.isCallExpression(n) && n.arguments.length >= 1) {
      const callee = ts.isIdentifier(n.expression) ? n.expression.text : ts.isPropertyAccessExpression(n.expression) ? n.expression.name.text : "";
      if (callee === "b" || callee === "tx" || callee === "bi") add(n, text(n.arguments[0]), text(n.arguments[1]));
      // (a refusal, as the action that refuses writes it: need(ok, code, en, ru), blocker(code, en, ru), flag(code, en,
      // [record,] ru))
      const a = n.arguments;
      if (callee === "need" && a.length >= 4) add(n, text(a[2]), text(a[3]));
      if (callee === "blocker" && a.length >= 3) add(n, text(a[1]), text(a[2]));
      if (callee === "flag" && a.length >= 3) add(n, text(a[1]), text(a.length >= 4 ? a[3] : a[2]));
    }
    if (ts.isObjectLiteralExpression(n)) {
      const prop = (k: string) => n.properties.find((p): p is ts.PropertyAssignment => ts.isPropertyAssignment(p) && (ts.isIdentifier(p.name) || ts.isStringLiteral(p.name)) && p.name.text === k);
      const en = prop("en"), ru = prop("ru");
      if (en) add(n, text(en.initializer), ru ? text(ru.initializer) : undefined);
    }
    ts.forEachChild(n, visit);
  };
  visit(src);
}

(async () => {
  const files = [...fs.readdirSync(path.join(CORE, "sila")).filter((f) => f.endsWith(".ts") && !f.endsWith(".d.ts")).map((f) => `sila/${f}`), "i18n.ts"].sort();
  // (every source of the web app: the screens' own few words too, the signing drawer's among them)
  const all = (d: string): string[] => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? all(path.join(d, e.name)) : /\.tsx?$/.test(e.name) && !e.name.endsWith(".d.ts") ? [path.join(d, e.name)] : []);
  for (const f of all(path.resolve(CORE, "..")).sort()) written(f);
  // (and the server's own: the government sources' titles, the e-mails' and PDFs' few words of their own)
  for (const f of all(path.resolve(CORE, "../../../server/src")).sort()) written(f);
  for (const f of files) {
    const m = await import(path.join(CORE, f)).catch(() => undefined);
    if (!m) continue;
    for (const [k, v] of Object.entries(m)) walk(v, `${f.replace(/^sila\//, "").replace(/\.ts$/, "")}.${k}`, 0, new Set());
  }
  fs.mkdirSync(path.dirname(process.argv[2]), { recursive: true });
  fs.writeFileSync(process.argv[2], JSON.stringify(Object.fromEntries(Object.entries(out).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)))));
  console.log(`${Object.keys(out).length} sentences`);
})();
