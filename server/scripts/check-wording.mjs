import fs from "node:fs";
import path from "node:path";

// The working app's screens hold no text of their own (the owner's consolidation plan, 11 November, step 2's finish
// line): every word a screen shows is a function or a word module in the rules core (web/src/lib/sila), which the walks
// read at every step of every file, and the screen lays it out. A screen file that writes a text itself, a `tx(` or a
// `b(` with its English and Arabic, fails here. The public website's pages say the product's copy and are not drawn
// from a file's state; they are left out (SITE).
//
// The place words stay held in the core: where the goods leave and arrive, the journey and its date are named by the
// mode (mode-words.ts). A core text that writes "port", "flight" or "sailing" itself said "the arrival port" on an air
// waybill's form (the review of 10 November); the core's texts that still do are held to a count that may only fall.
//
// And a sentence is a message in the catalogue (docs/build/WORDING-ARCHITECTURE.md): web/src/lib/sila/msg-catalogue.ts
// holds it once per language, with typed values that read one way everywhere (msg.ts). A sentence the core still
// composes by hand, a template splicing values into its English and its Arabic apart (`b(\`Save ${…}\`, …)`, an
// `en: \`…${…}\`` beside its `ar`), is held to a count per file that may only fall, as each class of sentence moves
// into the catalogue.
//   node server/scripts/check-wording.mjs            fail on a screen's own text, or more place words or composed
//                                                    sentences in the core
//   node server/scripts/check-wording.mjs --update   record the core's counts once they fell (never raises one)
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const BASELINE = path.join(root, "docs/build/wording-baseline.json");
const SCREENS = ["web/src/components", "web/src/app"];
/** the public website: its copy, not a file's state */
const SITE = /^web\/src\/(components\/site\/|app\/(page\.tsx|not-found\.tsx|about\/|contact\/|faq\/|platform\/|solutions\/|verify\/))/;
const CORE = "web/src/lib/sila";

const files = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? files(path.join(d, e.name)) : /\.tsx?$/.test(e.name) ? [path.join(d, e.name)] : []);
/** a text written out with its English and its Arabic, as a `tx(` or a `b(` call */
const TEXT = /\b(?:tx|b)\(\s*(?:"((?:[^"\\]|\\.)*)"|`((?:[^`\\]|\\.)*)`)\s*,/g;
const texts = (src) => [...src.matchAll(TEXT)].map((m) => m[1] ?? m[2]);
// (a post's own name, "Kuwait International Airport", is a name, not a mode word: customs at it is named after it)
const PLACE = /\b(arrival port|port of (loading|discharge)|the port\b|at the port\b|vessel|sailing|flight|(?<!International )airport|border post)\b/i;

// the screens: none of their own
const own = SCREENS.flatMap((d) => files(path.join(root, d))).map((f) => path.relative(root, f)).filter((f) => !SITE.test(f))
  .map((f) => [f, texts(fs.readFileSync(path.join(root, f), "utf8"))]).filter(([, t]) => t.length);
// the screens: no unit written out by hand ("14,300 kg" on an Arabic page, manual run M36): i18n.ts kgIn / unitIn say it
// in the reader's language (a comparison with a unit's code, `.en !== "kg"`, is not a word on the screen)
const UNIT = /(?:\}|\d|`|")\s?kg\b(?!["'`]\s*\))/;
const units = SCREENS.flatMap((d) => files(path.join(root, d))).map((f) => path.relative(root, f)).filter((f) => !SITE.test(f))
  .filter((f) => fs.readFileSync(path.join(root, f), "utf8").split("\n").some((l) => UNIT.test(l) && !/!==\s*"kg"|===\s*"kg"/.test(l)));
for (const f of units) console.error(`${f}: writes a unit ("kg") itself: say it with kgIn or unitIn from web/src/lib/i18n.ts, in the reader's language`);
// (nor a line's own unit as its document typed it, "36,000 pcs" on an Arabic page: manual run 5, M77; a document's page
// shows the document as its sender wrote it, paper.tsx, and a field holds what is typed, `value={l.unit}`)
const RAW_UNIT = /(?<![=\w])\{\s*[\w.?]+\.unit\s*\}/;
const rawUnits = SCREENS.flatMap((d) => files(path.join(root, d))).map((f) => path.relative(root, f)).filter((f) => !SITE.test(f) && !/components\/sila\/paper\.tsx$/.test(f))
  .filter((f) => fs.readFileSync(path.join(root, f), "utf8").split("\n").some((l) => RAW_UNIT.test(l)));
for (const f of rawUnits) console.error(`${f}: writes a line's unit as typed: say it with unitIn from web/src/lib/i18n.ts, in the reader's language`);
if (units.length || rawUnits.length) process.exit(1);
// and a sentence never sends its reader to act "here": it says what to do, and the button under it, or the link beside it,
// says where. A step's words read on a page its button leads away from, a notice in the inbox and an e-mail all said
// "record them here" (manual run E7: the bank told "Record them here with your reference" over "Open the documents", the
// act on the set's page)
// (any act of the reader's own: its verb where a clause starts, the reader's imperative, or after "you", in the same
// clause as "here"; never across a comma to another's act: "the bank ... records it here".
// Manual run E7, file B: the broker read "you prepare the declaration here" past the first six verbs, D888)
const HERE = /(?:^|[.:;!?]\s+|,\s+|\b(?:and|then|you|please)\s+)(?:then\s+)?(record|mark|add|confirm|answer|upload|submit|send|say|register|examine|prepare|sign|attach|enter|check|choose|give|tell|accept|decline|approve|pay|return|hand|cancel|correct|request|ask|write|file|issue|release|apply|remove)\b[^.,;:]*\bhere\b/i;
// (a message's choices read as their branches: "{x, select, yes {A} other {B}}" as "A B")
const branches = (t) => t.replace(/\{\w+, (?:select|plural), /g, "").replace(/\b[\w=#]+ \{/g, " ").replace(/[{}]/g, " ");
const sentHere = files(path.join(root, "web/src/lib/sila")).filter((f) => !/\.test\.ts$/.test(f)).flatMap((f) => {
  // (every string the core writes, whatever helper builds it: b(), tx(), a local v(), an object's field; comments aside)
  const src = fs.readFileSync(f, "utf8").replace(/^\s*(?:\/\/|\*|\/\*).*$/gm, ""), ts = /msg-catalogue\.ts$/.test(f) ? [...src.matchAll(/\ben: "((?:[^"\\]|\\.)*)"/g)].map((m) => m[1])
    : [...src.matchAll(/"((?:[^"\\\n]|\\.)*)"|`((?:[^`\\]|\\.)*)`/g)].map((m) => m[1] ?? m[2]);
  return ts.filter((t) => HERE.test(branches(t))).map((t) => `${path.relative(root, f)}: "${t.slice(0, 140)}"`);
});
for (const x of sentHere) console.error(`${x}: sends its reader to act "here"; say what to do, and let the button or link say where`);
if (sentHere.length) process.exit(1);
// the core: its place words, mode-words.ts and tests aside
// (the message catalogue's sentences too: a sentence moved into it keeps naming its place until it takes it from there)
// (a value's name is no word of the message: "Issued by {issuer} · {vessel}" names no place itself)
const catalogued = (src) => [...src.matchAll(/\ben: "((?:[^"\\]|\\.)*)"/g)].map((m) => m[1].replace(/\{\w+([},])/g, "{$1"));
const nowPlaced = Object.fromEntries(files(path.join(root, CORE)).filter((f) => !/mode-words\.ts$|\.test\.ts$/.test(f))
  .map((f) => [path.relative(root, f), (/msg-catalogue\.ts$/.test(f) ? catalogued : texts)(fs.readFileSync(f, "utf8")).filter((t) => PLACE.test(t)).length]).filter(([, n]) => n));
const totalPlaced = Object.values(nowPlaced).reduce((a, b) => a + b, 0);
const was = fs.existsSync(BASELINE) ? JSON.parse(fs.readFileSync(BASELINE, "utf8")) : {};
const wasPlaced = was.placed ?? { total: totalPlaced, files: nowPlaced };
const overPlaced = Object.entries(nowPlaced).filter(([f, n]) => n > (wasPlaced.files[f] ?? 0));
// the core: its sentences composed by hand (the catalogue and its formatter aside, and tests)
const OBJ = /\ben:\s*`((?:[^`\\]|\\.)*\$\{(?:[^`\\]|\\.)*)`/g;
const composedIn = (src) => [...src.matchAll(TEXT)].filter((m) => m[2]?.includes("${")).length + [...src.matchAll(OBJ)].length;
const nowComposed = Object.fromEntries(files(path.join(root, CORE)).filter((f) => !/msg(-format|-catalogue)?\.ts$|\.test\.ts$/.test(f))
  .map((f) => [path.relative(root, f), composedIn(fs.readFileSync(f, "utf8"))]).filter(([, n]) => n));
const totalComposed = Object.values(nowComposed).reduce((a, b) => a + b, 0);
// the core: counts built by hand, a plural's ending picked by the number ("document${n > 1 ? "s" : ""}"), an Arabic
// count's word picked or written after the number ("${n} مستندات", "n === 1 ? "مستند واحد" : …"), where the catalogue's
// count message says it in every form (msg.ts countOf): "11 مستندات" and "2 مرات" were said this way
const AR_PLURALS = "مستندات|مستنداً|ملفات|ملفاً|أيام|يوماً|سنوات|شهادات|بنود|بنداً|أسطر|طلبات|حاويات|طرود|نسخ|أصول|مشكلات|خطوات|شركات|أشخاص|مقاعد|رسائل|ساعات|أسابيع|أشهر|مهام|تغييرات|حقول|أوراق|مصادر|نتائج|مرات|أصناف|طرازات|فحوص|شحنات|سنة|مرة|شركة|حرفاً|أحرف|حروف|رقماً|أرقام";
const HAND_COUNT = [
  /(?:===?|!==?|>=?|<=?)\s*[0-9]\s*\?\s*"(?:s|es|ies|y)?"\s*:\s*"(?:s|es|ies|y)?"/g,
  /===?\s*1\s*\?\s*"[^"]*\s(?:واحد|واحدة|واحداً)"/g,
  // (a number, then its noun picked by the same number: "${n} ${n === 1 ? "paper" : "papers"}", "${n} more ${n === 1 ?
  // "file" : "files"}"; a verb or a pronoun agreeing with it, "is" or "are", is another matter)
  /\$\{\s*([\w.]+)\s*\}\s(?:[a-z]+\s)?\$\{\s*\1\s*(?:===?|>|!==?)\s*1\s*\?\s*"(?!(?:is|are|was|were|has|have)")/g,
  /\$\{\s*([\w.]+)\s*\}\s\$\{\s*\1\s*(?:===?|>|!==?)\s*1\s*\?\s*"[\u0621-\u064A ]+"/g,
  // (an English plural after a bare number, "${n} steps", which reads "1 steps")
  /\$\{\s*[\w.]*(?:\.length|\b(?:n|k|m|days|max|min|total|count|num|done|fixing|calls|files|caught|dflt|left|more|others|years))\s*\}\s(?:[a-z]+\s)?(?:documents|files|steps|days|years|lines|companies|problems|items|checks|fields|papers|sources|codes|packages|originals|certificates|messages|characters|digits|people|shipments|batches|containers|times|matches|changes|views|reviews|questions|findings|results)\b/g,
  /\$\{\s*([\w.]+)\s*\}\s(?:[a-z]+\s)?(?:document|file|field|code|step|check|source|paper)\$\{\s*\1\s*(?:===?|>|!==?)\s*1\s*\?/g,
  // (a number: a count's name, or a length; a company's or a person's name before "أصول" is no count)
  new RegExp(`\\$\\{\\s*[\\w.]*(?:\\.length|\\b(?:n|k|m|days|max|min|total|count|num|done|fixing|calls|files|caught|dflt|left|more|others|years)|Days|Count|Max|Min)\\s*\\} ?(?:${AR_PLURALS})(?![\\u0621-\\u064A])`, "g"),
];
const countsIn = (src) => src.split("\n").filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).reduce((n, l) => n + HAND_COUNT.reduce((k, re) => k + [...l.matchAll(re)].length, 0), 0);
const nowCounts = Object.fromEntries(files(path.join(root, CORE)).filter((f) => !/msg(-format|-catalogue)?\.ts$|\.test\.ts$/.test(f))
  .map((f) => [path.relative(root, f), countsIn(fs.readFileSync(f, "utf8"))]).filter(([, n]) => n));
const totalCounts = Object.values(nowCounts).reduce((a, b) => a + b, 0);
const wasCounts = was.counts ?? { total: totalCounts, files: nowCounts };
const overCounts = Object.entries(nowCounts).filter(([f, n]) => n > (wasCounts.files[f] ?? 0));
if (process.env.COUNTS) for (const f of files(path.join(root, CORE))) fs.readFileSync(f, "utf8").split("\n").forEach((l, i) => { if (!/^\s*(\/\/|\*|\/\*)/.test(l) && HAND_COUNT.some((re) => new RegExp(re.source).test(l))) console.log(`${path.relative(root, f)}:${i + 1}`); });
const wasComposed = was.composed ?? { total: totalComposed, files: nowComposed };
// the catalogue: messages moved into it as code wrote them, their values still words made in code (`moved: true`), each
// rewritten with typed values as its class is migrated
const totalMoved = (fs.readFileSync(path.join(root, CORE, "msg-catalogue.ts"), "utf8").match(/\bmoved: true\b/g) ?? []).length;
const wasMoved = was.moved ?? totalMoved;
const overComposed = Object.entries(nowComposed).filter(([f, n]) => n > (wasComposed.files[f] ?? 0));

for (const [f, t] of own) console.error(`${f}: ${t.length} texts of its own ("${t[0].slice(0, 60)}"…): put them in a word module in ${CORE} (or a function of the file's state there) and draw them from it`);
for (const [f, n] of overPlaced) console.error(`${f}: ${n} texts naming a port, airport, flight or sailing, ${wasPlaced.files[f] ?? 0} allowed: take them from ${CORE}/mode-words.ts by the file's mode`);
for (const [f, n] of overComposed) console.error(`${f}: ${n} sentences composed by hand, ${wasComposed.files[f] ?? 0} allowed: say it as a message in ${CORE}/msg-catalogue.ts with its values (msg.ts), never a template`);
for (const [f, n] of overCounts) console.error(`${f}: ${n} counts built by hand, ${wasCounts.files[f] ?? 0} allowed: say a count with countOf (${CORE}/msg.ts), the catalogue's count message for its noun`);
if (totalMoved > wasMoved) console.error(`${CORE}/msg-catalogue.ts: ${totalMoved} messages moved as written, ${wasMoved} allowed: write a new message with typed values (doc, org, n, date), never words made in code`);
if (own.length || overPlaced.length || overComposed.length || overCounts.length || totalMoved > wasMoved) process.exit(1);
if (process.argv.includes("--update")) {
  const sort = (o) => Object.fromEntries(Object.entries(o).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])));
  fs.writeFileSync(BASELINE, `${JSON.stringify({
    note: "Texts in the rules core that still name a port, airport, flight or sailing themselves, sentences it still composes by hand rather than from the message catalogue, and catalogue messages moved in as code wrote them (server/scripts/check-wording.mjs): each count may only fall, as each moves into mode-words.ts and msg-catalogue.ts with typed values.",
    placed: { total: totalPlaced, files: sort(nowPlaced) },
    composed: { total: totalComposed, files: sort(nowComposed) },
    counts: { total: totalCounts, files: sort(nowCounts) },
    moved: totalMoved,
  }, null, 1)}\n`);
  console.log(`wording baseline recorded: ${totalPlaced} core texts naming a transport place, ${totalComposed} sentences composed by hand, ${totalCounts} counts built by hand, ${totalMoved} messages moved as written`);
  process.exit(0);
}
const fell = (wasPlaced.total ?? totalPlaced) - totalPlaced, fewer = (wasComposed.total ?? totalComposed) - totalComposed, counted = (wasCounts.total ?? totalCounts) - totalCounts, typed = wasMoved - totalMoved;
console.log(`wording ok: no screen holds text of its own; ${totalPlaced} core texts naming a transport place${fell > 0 ? ` (${fell} fewer than recorded)` : ""}; ${totalComposed} sentences composed by hand${fewer > 0 ? ` (${fewer} fewer than recorded)` : ""}; ${totalCounts} counts built by hand${counted > 0 ? ` (${counted} fewer than recorded)` : ""}; ${totalMoved} messages moved as written${typed > 0 ? ` (${typed} fewer than recorded)` : ""}${fell > 0 || fewer > 0 || counted > 0 || typed > 0 ? ": run with --update to hold the gain" : ""}`);
