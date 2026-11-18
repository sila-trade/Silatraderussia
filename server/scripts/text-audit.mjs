#!/usr/bin/env node
// What each party is told, read against the house rules for text (docs/build/TEXT-AUDIT.md). Reads the corpus the walks
// write with TEXT_OUT (every step, notice, e-mail, check and signal, in English and Arabic, with whom it is for):
//   TEXT_OUT=/tmp/text SILA_WALKS=quick npx vitest run test/journeys-*.test.ts
//   node scripts/text-audit.mjs /tmp/text            the findings by rule, each text once
//   node scripts/text-audit.mjs /tmp/text --all      every finding, not only the first few of each rule
//   node scripts/text-audit.mjs /tmp/text --gate     fails on any finding of the rules that have no false positives
// It reports; it decides nothing. A finding is a text to read, and most rules have false positives a reader drops. The
// rules in GATE have none: a finding of one is a defect, and CI fails on it.
import { readdirSync, readFileSync } from "node:fs";

const dir = process.argv[2] ?? "/tmp/text";
const all = process.argv.includes("--all");
const gate = process.argv.includes("--gate");
const GATE = new Set(["M1", "M2", "M5", "P1", "P2", "P4", "P5", "D1", "A4", "R1", "R3"]);
const records = [], orgs = new Map(), seen = new Set(), typed = new Set();
for (const f of readdirSync(dir).filter((x) => x.endsWith(".jsonl"))) {
  for (const line of readFileSync(`${dir}/${f}`, "utf8").split("\n")) {
    if (!line.trim()) continue;
    const r = JSON.parse(line);
    if (r.k === "org") { orgs.set(r.short.en, r); continue; }
    if (r.k === "typed") { for (const x of r.texts) typed.add(x); continue; }
    const key = JSON.stringify([r.k, r.role, r.en, r.ar]);
    if (seen.has(key)) continue;
    seen.add(key);
    records.push({ ...r, walk: f.replace(/\.jsonl$/, "") });
  }
}

// the trade's own abbreviations, which an Arabic text keeps as they are
const KEEP = new Set(("SF HS GCC KGAC PAFN PAI PAAF MOH MOCI KCCI UCP URC ISBP eUCP SWIFT MT103 BIC IBAN LEI CIF FOB EXW FCA FAS CFR CPT CIP DAP "
  + "DPU DDP USD EUR KWD GBP AED SAR CNY eBL AWB CMR DCSA UN LOCODE ISO PDF KYB KYC AML CE CB GSO ECAS G-Mark HACCP CITES EPA DHL WAVE").split(" "));
const ROLE_NOUN = {
  importer: /\b(the|an?) (importer|buyer|applicant|drawee)\b(?!'s)/i,
  seller: /\b(the|an?) (supplier|seller|exporter|beneficiary|drawer)\b(?!'s)/i,
  broker: /\b(the|an?) (customs )?(broker|brokerage)\b(?!'s)/i,
  forwarder: /\b(the|an?) forwarder\b(?!'s)/i,
};
const RULES = [
  // address: the reader is "you", every other party by its name, a company is "it"
  ["A1", "address", "names its reader in the third person", (e, a, r) => (r.k === "plan" || r.k === "notice" || r.k === "mail") && r.who
    && [r.who, orgs.get(r.who)?.name.en].filter(Boolean).some((n) => new RegExp(`(?<![\\w-])${n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\w-])`).test(e))],
  ["A2", "address", "calls its reader by its role", (e, a, r) => (r.k === "plan" || r.k === "notice" || r.k === "mail") && !!ROLE_NOUN[r.role]?.test(e)],
  // (a sentence naming a company and calling something "they", with no plural it could mean in the whole text: the
  // step's title often names what "them" is)
  ["A3", "address", "a company as they or them", (e, a, r) => e.split(/(?<=[.;:])\s/).some((x) => /\b(theirs|they|their|them)\b/.test(x)
    && [...orgs.keys()].some((n) => !["Sila", "Customs"].includes(n) && x.includes(n)))
    && !/\b(documents|originals|certificates|goods|bills|parties|drafts|lines|charges|papers|copies|each|discrepancies|amendments|requests|files)\b|\b\d+ \w+s\b/i.test((r.en ?? []).filter(Boolean).join(" "))],
  ["A4", "address", "Sila as we", (e) => /\b(we|our|us)\b/i.test(e) && !/"[^"]*\b(we|our|us)\b[^"]*"/i.test(e)],
  // mechanics
  ["M1", "mechanics", "an unfilled value", (e, a) => /undefined|NaN|\bnull\b|\[object|\$\{/.test(`${e} ${a}`)],
  ["M2", "mechanics", "a doubled space or full stop, or a space before a colon, semicolon or comma", (e) => /\S {2,}\S|(?<!\.)\.\.(?!\.)|\S [:;,](?=\s|$)/.test(e)],
  ["M3", "mechanics", "a sentence that starts lower case", (e) => /[.?!] +[a-z]/.test(e.replace(/\b(e\.g|i\.e|No|Art|Co|Ltd|W\.L\.L)\. /g, ""))],
  ["M4", "mechanics", "a proper name in lower case", (e) => /\b(arab|gcc|kuwait|kuwaiti|ucp|urc|incoterms|microclear)\b/.test(e)],
  ["M5", "mechanics", "an abbreviated name", (e) => /\bcert\.|\bdocs\b|\binfo\b|\bqty\b/i.test(e)],
  // Arabic: there, whole, and in Arabic
  ["P1", "arabic", "no Arabic", (e, a) => /[A-Za-z]{3}/.test(e) && !(a ?? "").trim()],
  ["P2", "arabic", "the Arabic is the English", (e, a) => /[a-z]{3}/.test(e) && (a ?? "").trim() === e.trim()],
  ["P3", "arabic", "English left in the Arabic", (e, a) => (a ?? "").replace(/https?:\/\/\S+|\S+@\S+/g, "").match(/[A-Za-z][A-Za-z.\/-]*[A-Za-z0-9]/g)?.some((w) => !KEEP.has(w) && !/^[A-Z0-9-]+\d/.test(w) && !/^[A-Z]{1,3}$/.test(w) && ![...orgs.values()].some((o) => o.short.ar.includes(w) || o.name.ar.includes(w))) ?? false],
  ["P4", "arabic", "a masculine verb on a feminine document", (e, a) => /(شهادة|قائمة|فاتورة|بوليصة|رخصة)[^،.]{0,30} يحتاج/.test(a ?? "")],
  // (Sila addresses every reader in the plural of respect, on screen as in a notice or an e-mail: "you" singular is a
  // defect wherever it shows, as a pronoun, as أنت, or as an imperative only the singular spells: سمِّ، أعطِ، ألغِ)
  ["P5", "arabic", "the reader addressed in the singular", (e, a) => /(?<![\u0621-\u0652])([وف]?أنت|لك|إليك|عليك|منك|لديك|دورك|بمرجعك|مستنداتك|شركتك|حسابك|بنكك|فاتورتك|طلبك)(?![\u0621-\u0652])/.test(a ?? "")
    || /(?<![\u0621-\u0652])(سمِّ|سمِّه|سمِّها|أعطِ|ألغِ|أبقِ|أبقِه|أبقِها|أجرِ|أجرِه|ادعُ|ادعُهم|أخفِ|أنهِ|امضِ)(?![\u0621-\u0652])/.test(a ?? "")],
  // decisions stay with whoever owns them
  ["D1", "decisions", "Sila deciding", (e) => /\bSila (approv|releas|clear|accept|reject|refus|decid|grant|permit)\w*/.test(e) || /\b(approved|cleared|released) by Sila\b/.test(e)],
  // register
  ["R1", "register", "an exclamation", (e) => /![^=]/.test(`${e} `)],
  ["R2", "register", "casual or internal words", (e) => /\b(oops|awesome|easy|easily|seamless|demo|prototype|dummy|lorem|TODO)\b/i.test(e)],
  ["R3", "register", "AI named", (e) => /\bAI\b|artificial intelligence|machine learning/.test(e)],
];

// what a party typed is shown as it wrote it, in its own words and language: read around it
const own = [...typed].sort((x, y) => y.length - x.length);
const around = (t) => own.reduce((x, w) => x.split(w).join("§"), t ?? "");
const found = new Map();
for (const r of records) for (const [i, typedEn] of (r.en ?? []).entries()) {
  if (!typedEn) continue;
  const en = around(typedEn), ar = around(r.ar?.[i]);
  for (const [id, lens, what, test] of RULES) if (test(en, ar, r)) {
    if (!found.has(id)) found.set(id, { lens, what, hits: [] });
    found.get(id).hits.push({ to: r.role ?? r.k, kind: r.k, walk: r.walk, en, ar });
  }
}
console.log(`${records.length} texts read, from ${new Set(records.map((r) => r.walk)).size} walks\n`);
for (const [id, { lens, what, hits }] of [...found.entries()].sort()) {
  console.log(`## ${id} (${lens}) ${what}: ${hits.length}`);
  for (const h of hits.slice(0, all ? hits.length : 8)) console.log(`- ${h.kind} to ${h.to}: ${h.en.slice(0, 240)}${h.ar && id.startsWith("P") ? `\n  ${h.ar.slice(0, 200)}` : ""}`);
  console.log("");
}
if (gate) {
  const failing = [...found.entries()].filter(([id]) => GATE.has(id));
  console.log(failing.length ? `Gate: ${failing.map(([id, f]) => `${id} ${f.hits.length}`).join(", ")}: each is a defect.` : `Gate: none of ${[...GATE].join(", ")}.`);
  if (failing.length) process.exit(1);
}
