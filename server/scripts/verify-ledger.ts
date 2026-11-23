// The verification ledger (docs/build/VERIFY-PLAN.md §1, §2): one row for everything the product holds, counted from
// the code, with what must hold and its source where one is written (the plan's stage 1), and today's coverage read from
// the tests. A row with no source is a gap. Recount at each stage's checkpoint:
//   npx tsx scripts/verify-ledger.ts            writes docs/build/VERIFY-LEDGER.md and prints the counts
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { COMMANDS } from "@core/actions";
import { RULES, entryKind } from "@core/catalog";
import { CHECK_LAW } from "@core/check-law";
import { citeText, type Cite } from "@core/law";
import { LIBRARY } from "@core/library";
import { REQUIREMENTS } from "@core/regulation/requirements";
import { CHECKS } from "../test/spec/checks";
import { ORDER } from "../test/spec/order";
import { TURNS } from "../test/spec/turns";
import { SIGNALS } from "../test/spec/value";
import messages from "../test/spec/messages.json";

const root = new URL("../../", import.meta.url).pathname;
const read = (p: string) => readFileSync(root + p, "utf8");
const cell = (s: string) => s.replace(/\|/g, "\\|").replace(/\n/g, " ");
const cites = (cs: Cite[] | { law: string; art?: string[] }[]) => {
  const flat: Cite[] = cs.flatMap((c) => (Array.isArray(c.art) ? c.art.map((a) => ({ law: c.law, art: a })) : c.art ? [c as Cite] : [{ law: c.law }]));
  return flat.length ? citeText(flat).en : "";
};

// ---------------------------------------------------------------- what the tests reach today
const testDir = `${root}server/test/`;
const tests = readdirSync(testDir).filter((f) => f.endsWith(".test.ts")).map((f) => ({ f, text: readFileSync(testDir + f, "utf8"), walk: /^journeys|^walk/.test(f) }));
const liveDir = `${root}web/tests/e2e-live/`;
const lives = [...readdirSync(liveDir).filter((f) => f.endsWith(".cjs")), ...readdirSync(`${liveDir}scenario`).filter((f) => f.endsWith(".cjs")).map((f) => `scenario/${f}`)]
  .map((f) => ({ f, text: readFileSync(liveDir + f, "utf8") }));
const inTests = (re: RegExp) => { const t = tests.filter((x) => re.test(x.text)); return { core: t.filter((x) => !x.walk).length, walks: t.filter((x) => x.walk).length }; };
const inLive = (needle: string) => lives.filter((x) => x.text.includes(needle)).map((x) => x.f.replace(/\.cjs$/, ""));

// ---------------------------------------------------------------- the plan's steps, and the commands on each
const plan = read("docs/build/VERIFY-PLAN.md");
const commandNames = Object.keys(COMMANDS);
type Step = { id: string; what: string; commands: string[]; source: string };
const steps: Step[] = [];
for (const line of plan.split("\n")) {
  const m = /^\| ([ASPTWCXJ]\d+[a-z]?(?:–S\d+)?) \| ([^|]+) \|(.*)$/.exec(line);
  if (!m) continue;
  const rest = m[3].split(" | ");
  steps.push({ id: m[1], what: m[2].trim(), commands: [...line.matchAll(/`(\w+)`/g)].map((x) => x[1]).filter((c) => commandNames.includes(c)),
    source: /^[ATWCXJ]/.test(m[1]) ? (rest[rest.length - 1] ?? "").replace(/\|\s*$/, "").trim() : "" });
}
// the trade's own steps, with the rule each rests on (TRADE-FLOWS.md §2)
const flows = read("docs/build/TRADE-FLOWS.md");
const flowRule = new Map<string, string>();
for (const line of flows.split("\n")) {
  const m = /^\| (S\d+[a-z]?) \|/.exec(line);
  if (m) { const cells = line.split("|").map((x) => x.trim()); flowRule.set(m[1], cells[cells.length - 2] ?? ""); }
}
// steps TRADE-FLOWS doesn't name a rule for, with the rule they rest on (the plan's stage 1)
const STEP_RULE: Record<string, string> = {
  S1b: "ТК ЕАЭС Art. 401, 405 (the customs representative declares under its contract with the importer)",
  S4: "TRADE-FLOWS §4: UCP 600 (credits), URC 522 (collections), the proforma's terms (advance)",
  S6b: "TRADE-FLOWS §7 (the routing matrix) and §8 (what never goes to customs or the agencies)",
  S22: "URC 522 Art. 16 (the proceeds remitted); Sila's own rule for closing a file (ADR on deletion)",
};
const stepSource = (s: Step) => {
  if (s.source) return s.source;
  if (STEP_RULE[s.id]) return STEP_RULE[s.id];
  const ids = s.id.match(/S\d+[a-z]?/g) ?? [];
  const named = ids.map((i) => flowRule.get(i)).filter(Boolean);
  if (s.id.startsWith("P")) return "TRADE-FLOWS §4 (UCP 600, URC 522, ISBP 821)";
  return named.length ? `TRADE-FLOWS ${ids.join(", ")}: ${named.join("; ")}` : ids.length ? `TRADE-FLOWS ${ids.join(", ")} (no rule named)` : "";
};
const stepsOf = (c: string) => steps.filter((s) => s.commands.includes(c)).map((s) => s.id);

// ---------------------------------------------------------------- the published standard each document is checked against
const STANDARD: Partial<Record<string, string>> = {
  INV: "UN Layout Key (UNECE Rec. 1); ТК ЕАЭС Art. 108 (the documents confirming the declaration)",
  PROFORMA: "The seller's offer (ICC Model International Sale Contract); a credit ties to it (UCP 600 Art. 4)",
  CONTRACT: "The foreign trade contract and its specification (ТК ЕАЭС Art. 108); its unique number at 3 million roubles (Bank of Russia Instruction No. 181-I)",
  PL: "ТК ЕАЭС Art. 108; Federal Law No. 29-FZ (food: expiry and batch)",
  COO: "The EAEU rules of origin (EEC Council Decisions No. 49 and 60 of 2018): form A, the CIS's CT-1; the chambers' general form (Kyoto Convention, Annex K)",
  BL: "Hague-Visby Rules Art. III(3); Merchant Shipping Code of the Russian Federation Art. 142–150; UCP 600 Art. 20; DCSA bill of lading data model",
  HBL: "FIATA bill of lading; UCP 600 Art. 20",
  EBL: "DCSA eBL 3.0 and PINT; Civil Code Art. 160, 434 and Federal Law No. 63-FZ on electronic signatures",
  SWB: "CMI Uniform Rules for Sea Waybills; UCP 600 Art. 21",
  FBL: "FIATA multimodal bill of lading; UCP 600 Art. 19",
  BIMCO: "BIMCO Congenbill; UCP 600 Art. 22",
  TELEX: "The carrier's release at origin (practice)",
  AWB: "IATA Resolution 600a; Montreal Convention Arts. 5–7; UCP 600 Art. 23",
  HAWB: "IATA Resolution 600a (the forwarder's house bill); UCP 600 Art. 23",
  CMR: "CMR Convention Art. 6; UCP 600 Art. 24",
  CIM: "SMGS consignment note (Agreement on International Railway Freight Communications)",
  DO: "The carrier's agent's delivery order (practice)",
  ARRIVAL: "The carrier's agent's arrival notice (practice); ТК ЕАЭС Art. 88–89 (notifying customs of arrival)",
  MANIFEST: "ТК ЕАЭС Art. 89 (the documents presented on arrival)",
  LC: "SWIFT MT700; UCP 600",
  BANKADV: "SWIFT MT710/MT730; UCP 600 Art. 9",
  BOE: "URC 522 Art. 7; the Geneva Uniform Law on Bills of Exchange (Regulation on bills of exchange, 1937)",
  INSCERT: "UCP 600 Art. 28; Institute Cargo Clauses",
  INSPOL: "UCP 600 Art. 28; Institute Cargo Clauses",
  FREIGHT: "The carrier's freight invoice (practice); the customs value under E and F terms (ТК ЕАЭС Art. 40)",
  HEALTH: "Customs Union Commission Decision No. 299 (sanitary measures); Federal Law No. 29-FZ",
  PHYTO: "IPPC model phytosanitary certificate (ISPM 12); Customs Union Commission Decision No. 318",
  VET: "Customs Union Commission Decision No. 317 (the Union's common forms of veterinary certificates)",
  HALAL: "The halal certifier's own certificate (practice)",
  IMPPERMIT: "Rosselkhoznadzor's import permit (Customs Union Commission Decision No. 317)",
  SGR: "Rospotrebnadzor's state registration certificate (Customs Union Commission Decision No. 299)",
  REGCERT: "Roszdravnadzor's registration certificate (Federal Law No. 323-FZ Art. 38)",
  COC: "The EAEU certificate of conformity (EEC Council Decision No. 44 of 2018; Federal Law No. 184-FZ)",
  DOCONF: "The EAEU declaration of conformity (EEC Council Decision No. 44 of 2018)",
  TYPE: "Roskomnadzor's document, or the FSB's notification, for radio-electronic equipment (EEC Board Decision No. 30 of 2015)",
  COA: "Federal Law No. 61-FZ on the circulation of medicines",
  SDS: "UN GHS Annex 4 safety data sheet (GOST 30333)",
  EXPORTDECL: "The exporting country's export declaration (its customs' form)",
  ENTRYDECL: "ТК ЕАЭС Art. 142–144 (customs transit from the point of entry)",
  DECL: "The goods declaration (ДТ: Customs Union Commission Decision No. 257); ТК ЕАЭС Art. 104–106; WCO data model",
  RELEASE: "The release of the goods (ТК ЕАЭС Art. 118–119)",
  MANDATE: "The importer's contract with its customs representative (ТК ЕАЭС Art. 405)",
  CR: "The USRLE extract (Federal Law No. 129-FZ)",
  IL: "The Ministry of Industry and Trade's import licence (EEC Board Decision No. 30 of 2015)",
  SIG: "The decision appointing the company's head, or its power of attorney (Civil Code Art. 185)",
  CBL: "The register of customs representatives (ТК ЕАЭС Art. 401–404)",
  GUARANTEE: "The bank's shipping guarantee (practice; carrier's form)",
  SETTLE: "The transfer's advice (SWIFT MT103)",
  REMIT: "The remittance advice (SWIFT MT103 / URC 522 Art. 16)",
};

// ---------------------------------------------------------------- the rows
type Row = string[];
const sections: { title: string; head: Row; rows: Row[]; sourced: number; note?: string }[] = [];
const add = (title: string, head: Row, rows: Row[], sourcedCol: number, note?: string) =>
  sections.push({ title, head, rows, sourced: rows.filter((r) => !!r[sourcedCol]?.trim() && r[sourcedCol] !== "—").length, note });

// commands: the steps each is on, the source through its step, the tests that reach it
add("Commands", ["Command", "On steps", "Source (through its step)", "Core test files", "Walk files"],
  commandNames.sort().map((c) => {
    const on = stepsOf(c), src = steps.filter((s) => on.includes(s.id)).map(stepSource).filter(Boolean)[0] ?? "";
    const t = inTests(new RegExp(`\\b${c}\\b`));
    return [`\`${c}\``, on.join(", ") || "—", cell(src) || "—", String(t.core), String(t.walks)];
  }), 2, "A command on no step, or whose step names no source, is a gap.");

// steps
add("Steps", ["Step", "What", "Commands", "Source"], steps.map((s) => [s.id, cell(s.what), s.commands.map((c) => `\`${c}\``).join(", ") || "—", cell(stepSource(s)) || "—"]), 3);

// pages
const pages = (function walk(dir: string, base = ""): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((d) => d.isDirectory() ? walk(`${dir}/${d.name}`, `${base}/${d.name}`) : d.name === "page.tsx" ? [`${base}/`] : []);
})(`${root}web/src/app`);
const space = (p: string) => p.split("/")[1] || "public";
add("Pages", ["Page", "Workspace", "Live suites that open it", "Must hold"],
  pages.sort().map((p) => [p, space(p), inLive(p === "/" ? `${"${B}"}/"` : p).slice(0, 6).join(", ") || "—",
    space(p) === "agency" ? "out of this plan (the owner, 31 October)" : "§8's working points"]), 3);

// documents
const askers = (t: string) => [...RULES.filter((r) => r.type === t).map((r) => r.id), ...REQUIREMENTS.filter((r) => r.doc === t).map((r) => r.id)];
add("Document types", ["Type", "Name", "Family", "Form", "Asked by", "Published standard", "Test files"],
  LIBRARY.map((e) => [e.type, e.name.en, e.family, entryKind(e.type) ?? "paper", askers(e.type).slice(0, 4).join(", ") || "—", STANDARD[e.type] ?? "the issuing body's own form",
    String(inTests(new RegExp(`"${e.type}"`)).core)]), 5, "No standard named: the issuing body's own form, read against the fields Sila's form asks (stage 5).");

// rules and requirements
add("Document rules", ["Rule", "Document", "When", "Source"], RULES.map((r) => [r.id, r.type, cell(JSON.stringify(r.when)), cell(r.source?.en ?? "")]), 3);
add("Requirements by tariff line", ["Requirement", "Body", "Kind", "Basis", "Source"],
  REQUIREMENTS.map((r) => [r.id, String(r.body), r.kind, r.basis, cell(cites(r.cite))]), 4);

// checks
add("Checks on documents", ["Check", "Rule", "Source", "Cases written (spec)"],
  Object.entries(CHECK_LAW).map(([k, v]) => [k, cell(v.rule.en), cell(cites(v.cite) || (v.practice ? `practice: ${v.practice.en}` : "")), String(CHECKS.find((c) => c.key === k)?.cases.length ?? 0)]), 2);
// (a signal no law names is Sila's own fixed rule, as the owner decided it)
const OWN: Record<string, string> = {
  supplier: "Sila's rule: screening and due diligence on every party (research/07_PLATFORM.md)",
  approval: "Sila's rule: decision B5 (7 days before arrival)",
  notice: "Sila's rule: decision A8 (the post's head sets the notice)",
  check: "Sila's rule: FINISH-PLAN decision of 28 October (customs' rank for a failed check)",
  overvalue: "Sila's rule: the owner's decision of 30 October (three times Russia's import price)",
};
add("Customs signals", ["Signal", "Level", "When", "Source"], SIGNALS.map((x) => [x.key, x.level, cell(x.when), cell(cites(x.cite) || OWN[x.key] || "")]), 3);

// the trade's orders and wrong turns
add("Orders", ["First", "Then", "Step", "Source"], ORDER.map((o) => [cell(o.first), cell(o.then), o.step, cell(cites(o.cite) || `TRADE-FLOWS ${o.step}`)]), 3);
add("Wrong turns", ["Turn", "Who is told", "Who corrects", "Who decides", "Source"], TURNS.map((x) => [cell(x.what), cell(x.told), cell(x.corrects), cell(x.decides), cell(cites(x.cite) || "DEFECTS.md (practice)")]), 4);

// messages
const rows = (messages as { rows: { en: string; to: string[]; mail: string[] }[] }).rows;
add("Messages", ["Title", "To", "E-mail", "Source"], rows.map((m) => [cell(m.en), m.to.join(", "), m.mail.join(", ") || "notice only", "the act that sends it (catalogue)"]), 3);

// ---------------------------------------------------------------- write
const out: string[] = [
  "# The verification ledger", "",
  "Generated by `server/scripts/verify-ledger.ts` from the code and the tests (`docs/build/VERIFY-PLAN.md`). Each row:",
  "what it is, where today's tests reach it, and the source of what must hold (stage 1). A row whose source is \"—\" or",
  "empty is a gap. Results are filled in as the stages run.", "",
  "| Area | Rows | With a source | Gaps |", "|---|---|---|---|",
  ...sections.map((s) => `| ${s.title} | ${s.rows.length} | ${s.sourced} | ${s.rows.length - s.sourced} |`), "",
];
for (const s of sections) {
  out.push(`## ${s.title}`, "", ...(s.note ? [s.note, ""] : []), `| ${s.head.join(" | ")} |`, `|${s.head.map(() => "---").join("|")}|`, ...s.rows.map((r) => `| ${r.join(" | ")} |`), "");
}
writeFileSync(`${root}docs/build/VERIFY-LEDGER.md`, out.join("\n"));
for (const s of sections) console.log(`${s.title}: ${s.rows.length} rows, ${s.sourced} with a source, ${s.rows.length - s.sourced} gaps`);
