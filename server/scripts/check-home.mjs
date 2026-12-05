import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

// The platform is Russia's (CLAUDE.md, README.md): its rules, data, tests, tools and documents name Russia's and the
// EAEU's bodies, laws, places and money, never another market's. A name of another market's bodies, systems, places,
// currency or laws fails the commit, wherever it stands in the repository: code, comments, fixtures, tools, documents,
// research, migrations, CI. Kuwait stays only as a country and a currency of the world (the country lists, the reader's
// currency words), on the lines below. Left aside: the official texts of the legal library (a treaty names its parties),
// the world's UN/LOCODE places, and the capture of another company's site kept as it was read (research/corpus).
//   node server/scripts/check-home.mjs        fail on any such name, by file and line (the first 60)
//   node server/scripts/check-home.mjs --all  every one
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const EXT = /\.(ts|tsx|js|mjs|cjs|json|py|sh|yaml|yml|md|sql|tsv|txt|html|css|svg|csv|toml|properties|ftl|example)$|(^|\/)(Dockerfile|CODEOWNERS)$/;
// (what is left aside, above)
const ASIDE = /^(web\/public\/law\/|web\/public\/data\/locode\/|research\/corpus\/)|(^|\/)package-lock\.json$/;
const NAMES = new RegExp([
  "Kuwait", "\\bKGAC\\b", "MicroClear", "\\bPAAF\\b", "\\bPAFN\\b", "\\bPAI\\b", "KUCAS", "\\bGCC\\b", "\\bKCCI\\b",
  "\\bKDIPA\\b", "\\bCITRA\\b", "\\bMOCI\\b", "Shuwaikh", "Shuaiba", "Nuwaiseeb", "\\bAbdali\\b", "\\bSalmi\\b",
  "Hawall[iy]", "Gulf Bank", "Burgan", "\\bKFH\\b", "\\bKWD\\b", "K\\.S\\.C\\.", "Customs eServices", "الكويت", "Кувейт",
  "Public Authority for", "Civil ID", "(?<!Federal )Decree-Law", "(?<!India, )Ministry of Commerce and Industry(?!, Government of India)", "\\bMOH\\b", "\\bCBK\\b",
  "Law No\\. 20 of 2014", "البطاقة المدنية", "\\bPACI\\b", "Mobile ID", "Murabaha",
  // the first market's customs instructions, as its comments and tests cited them ("Customs Instruction 43/2024")
  "Customs\\s+Instruction", "\\bInstruction\\s+\\d+/20\\d\\d\\b",
  // its laws and resolutions as comments cited them short: the electronic transactions, AML, investment, industry,
  // maritime and boycott laws, the Gulf's common customs law, and its ministries' resolutions
  "\\bLaw\\s+(?:No\\.\\s*)?(?:20/2014|106/2013|116/2013|22/2009|28/1980|21/1964|20 of 2014|106 of 2013|63 of 2015)\\b", "\\bCCL\\b",
  "Maritime Commercial Law", "Boycott Law", "\\bResolution\\s+(?:340/2025|6/2023|59/2010)\\b", "\\bDecree\\s+151/2015\\b",
  "Unified Industrial Regulation", "licensed plant",
  // the Kuwaiti companies, families, places and ids the demo and the tests were first written with (the owner, 23 November)
  "\\bAl-(?:Sabah|Mutairi|Enezi|Ajmi|Azmi|Kandari|Rashidi|Shammari|Hajri|Fadhli|Mutawa|Ghanim|Qattan|Otaibi|Mirqab|Wafra|Sanabel|Dhow|Waha|Sour|Rayan|Bahar|Wazzan|Nakheel|Rawabi|Fanar|Rimal|Roumi|Bloushi|Shatti|Qurain|Najm|Rifai)\\b",
  "\\b(?:Salmiyah?|Jahra|Ahmadi|Fahaheel|Shamiya|Farwaniya|Jabriya|Rumaithiya|Mangaf|Fintas|Mahboula|Khaitan|Kaifan)\\b", "\\bWafrah?\\b", "\\bQibla\\b", "\\bMirqab\\b", "Sharhan", "Pearl Gulf", "Gulf Horizon", "\\bAgility\\b", "\\bArdiya\\b", "\\bMishref\\b",
  "p-(?:fatima|noura|khalid|yousef|enezi|dalal|mariam|faisal|bader|hamad|saud)\\b",
  // and as e-mails and domains wrote them, the companies the demo and the scenarios first had, their papers and the
  // bodies they dealt with (the owner, 24 November: none of it stays)
  "(?<![a-z])al(?:sabah|mutairi|enezi|ajmi|azmi|kandari|rashidi|shammari|hajri|fadhli|mutawa|ghanim|qattan|otaibi|mirqab|sanabel|rawabi|fanar|wazzan|wafra)\\b",
  "\\b(?:saad\\.azmi|a\\.enezi)\\b", "-kw\\.example", "\\.kw@", "hscode-kw", "\\+965", "Bayan Foods", "\\bKASCO\\b", "Plant Wealth",
  // the Kuwait tariff's file, the example hosts under .kw, Kuwait's chamber at the Global LEI register (RA000420) and the
  // Kuwaiti company whose register record a fixture once carried (25 November)
  "kw-tariff", "\\.example\\.kw\\b", "RA000420", "APWAKWKW", "549300C16Q6C2NMAI063",
  "Environment Public Authority", "Rodent Control", "\\bG-mark\\b", "\\bGSO\\b", "Abdullah Al[- ]Ahmad",
  "Public Authority of Agriculture", "Communication and Information Technology Regulatory", "Directorate General of Civil Aviation",
  "State of Russia", "Doha Port", "\\bSanabel\\b", "\\bRawabi\\b", "Gulf (?:Cold Chain|Crescent|Heavylift|Gateway|Insurance)",
  "licensed broker", "licensed customs broker", "broker licen[cs]e", "квалификационн", "лицензи[а-я]* таможенного брокера", "свидетельство таможенного представителя \\(", "\\bGAFTA\\b", "Arab certificate of origin", "Najm Customs", "bayanfoods", "bayan-(?:imports|logistics)", "BAYAN / ", "Qurain", "fahaheel", "mishref", "Najd Customs", "najd-clearing",
  "Temporary declaration", "temporary declaration", "Renew your import licence", "your import licence", "Chamber membership", "chamber membership",
].join("|"), "i");
// (the ids, as the code writes them: lower case, where the names above are matched in any case)
const IDS = /(?<![\w-])(?:gulf|mirqab|qibla|wafra|dhow|bahar|fanar)(?![\w-])/;
// (file, and what the line must also hold to stand: the world's country and currency lists)
const WORLD = [
  ["web/src/lib/sila/countries.ts", /KW: \["KWT"/],
  ["web/src/lib/sila/catalog.ts", /KW: b\("Kuwait"/],
  ["server/src/reader/rules.ts", /"KWD"/],
  // (the classifier of currencies, Решение КТС № 378, прил. 23, as the law library holds it: DR-05)
  ["web/src/lib/sila/classifiers.ts", /KWD: "414"/],
  ["server/scripts/check-home.mjs", /./],
  // (Saudi Arabia's commercial register as the Global LEI register names its keeper, for a supplier's record)
  ["server/test/fixtures/gleif/ra-sa.json", /"code":"RA000513"/],
  // (FATF's lists as HM Treasury published them: a jurisdiction on them is screened for, whatever market Sila serves)
  ["server/test/fixtures/hmt-advisory-notice-june-2026.json", /<li>Kuwait<\/li>/],
  // (a country list in another company's API, as its schema prints it)
  ["research/notes/07b_openapi_schema_dump.md", /^\s*\| `KW` \| Kuwait \|$/],
];
const found = [];
// (every file the repository tracks, and every new one not yet added)
const files = execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard"], { cwd: root, encoding: "utf8", maxBuffer: 1 << 28 }).split("\n").filter(Boolean);
for (const rel of files) {
  if (!EXT.test(rel) || ASIDE.test(rel) || !fs.existsSync(path.join(root, rel))) continue;
  fs.readFileSync(path.join(root, rel), "utf8").split("\n").forEach((line, i) => {
    if (!NAMES.test(line) && !IDS.test(line)) return;
    if (WORLD.some(([f, re]) => f === rel && re.test(line))) return;
    found.push(`${rel}:${i + 1}: ${line.trim().slice(0, 160)}`);
  });
}
if (found.length) {
  console.log(`${found.length} line(s) name the market Sila was adapted from, not Russia's:`);
  const shown = process.argv.includes("--all") ? found : found.slice(0, 60);
  for (const f of shown) console.log(`  ${f}`);
  if (found.length > shown.length) console.log(`  … and ${found.length - shown.length} more`);
  process.exit(1);
}
console.log("home ok");
