import fs from "node:fs";
import path from "node:path";

// The platform is Russia's (CLAUDE.md, README.md): its rules, data, tests and tools name Russia's and the EAEU's
// bodies, laws, places and money, never those of the market it was adapted from. A name of that market's bodies,
// systems, places, currency or laws fails the commit, wherever it stands: code, comments, fixtures, tools. Kuwait stays
// only as a country and a currency of the world (the country list, the reader's currency words), and in one foreign
// document kept as it was printed, on the lines below.
//   node server/scripts/check-home.mjs        fail on any such name, by file and line (the first 60)
//   node server/scripts/check-home.mjs --all  every one
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const DIRS = ["web/src", "web/tests", "server/src", "server/test", "server/scripts", "scripts", "infra", "contracts"];
const EXT = /\.(ts|tsx|js|mjs|cjs|json|py|sh|yaml|yml|md|sql|tsv)$/;
const NAMES = new RegExp([
  "Kuwait", "\\bKGAC\\b", "MicroClear", "\\bPAAF\\b", "\\bPAFN\\b", "\\bPAI\\b", "KUCAS", "\\bGCC\\b", "\\bKCCI\\b",
  "\\bKDIPA\\b", "\\bCITRA\\b", "\\bMOCI\\b", "Shuwaikh", "Shuaiba", "Nuwaiseeb", "\\bAbdali\\b", "\\bSalmi\\b",
  "Hawall[iy]", "Gulf Bank", "Burgan", "\\bKFH\\b", "\\bKWD\\b", "K\\.S\\.C\\.", "Customs eServices", "الكويت", "Кувейт",
  "Public Authority for", "Civil ID", "Decree-Law", "(?<!India, )Ministry of Commerce and Industry(?!, Government of India)", "\\bMOH\\b", "\\bCBK\\b",
  "Law No\\. 20 of 2014", "البطاقة المدنية", "\\bPACI\\b", "Mobile ID", "Murabaha",
  // the first market's customs instructions, as its comments and tests cited them ("Customs Instruction 43/2024")
  "Customs\\s+Instruction", "\\bInstruction\\s+\\d+/20\\d\\d\\b",
  // the Kuwaiti companies, families, places and ids the demo and the tests were first written with (the owner, 23 November)
  "\\bAl-(?:Sabah|Mutairi|Enezi|Ajmi|Azmi|Kandari|Rashidi|Shammari|Hajri|Fadhli|Mutawa|Ghanim|Qattan|Otaibi|Mirqab|Wafra|Sanabel|Dhow|Waha|Sour|Rayan|Bahar|Wazzan|Nakheel|Rawabi|Fanar|Rimal|Roumi|Bloushi|Shatti|Qurain|Najm|Rifai)\\b",
  "\\b(?:Salmiyah?|Jahra|Ahmadi|Fahaheel|Shamiya|Farwaniya|Jabriya|Rumaithiya|Mangaf|Fintas|Mahboula|Khaitan|Kaifan)\\b", "\\bWafrah?\\b", "\\bQibla\\b", "\\bMirqab\\b", "Sharhan", "Pearl Gulf", "Gulf Horizon", "\\bAgility\\b", "\\bArdiya\\b", "\\bMishref\\b",
  "p-(?:fatima|noura|khalid|yousef|enezi|dalal|mariam|faisal|bader|hamad|saud)\\b",
].join("|"), "i");
// (the ids, as the code writes them: lower case, where the names above are matched in any case)
const IDS = /(?<![\w-])(?:gulf|mirqab|qibla|wafra|dhow|bahar|fanar)(?![\w])/;
// (file, and what the line must also hold to stand: the world's country and currency lists)
const WORLD = [
  ["web/src/lib/sila/countries.ts", /KW: \["KWT"/],
  ["web/src/lib/sila/catalog.ts", /KW: b\("Kuwait"/],
  ["server/src/reader/rules.ts", /"KWD"/],
  // (a Word-made Arabic invoice kept as a binary fixture, read as its page prints its buyer: a foreign document)
  ["server/test/reader-rules.test.ts", /شركة بيان للتجارة, الكويت/],
  ["server/scripts/check-home.mjs", /./],
];
const SKIP = /(^|\/)(node_modules|\.next|out|dist|coverage|__pycache__)(\/|$)/;

const found = [];
const walk = (rel) => {
  const at = path.join(root, rel);
  if (!fs.existsSync(at) || SKIP.test(rel)) return;
  if (fs.statSync(at).isDirectory()) { for (const f of fs.readdirSync(at)) walk(path.join(rel, f)); return; }
  if (!EXT.test(rel)) return;
  fs.readFileSync(at, "utf8").split("\n").forEach((line, i) => {
    if (!NAMES.test(line) && !IDS.test(line)) return;
    if (WORLD.some(([f, re]) => f === rel && re.test(line))) return;
    found.push(`${rel}:${i + 1}: ${line.trim().slice(0, 160)}`);
  });
};
for (const d of DIRS) walk(d);
if (found.length) {
  console.log(`${found.length} line(s) name the market Sila was adapted from, not Russia's:`);
  const shown = process.argv.includes("--all") ? found : found.slice(0, 60);
  for (const f of shown) console.log(`  ${f}`);
  if (found.length > shown.length) console.log(`  … and ${found.length - shown.length} more`);
  process.exit(1);
}
console.log("home ok");
