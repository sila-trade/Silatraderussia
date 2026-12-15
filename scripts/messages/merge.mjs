#!/usr/bin/env node
// Folds what the walks sent (MESSAGES_RECORD=<dir> on the server's core lane, every walk) into the message catalogue,
// server/test/spec/messages.json, and writes it out for reading as docs/build/MESSAGES.md. A row's recipients and
// e-mail kinds are the union of what was seen; read the diff before committing it: it is the catalogue's review.
//   node scripts/messages/merge.mjs <dir>          (every walk recorded: the catalogue is what they sent)
//   node scripts/messages/merge.mjs <dir> --add    (some walks recorded: what they sent joins the catalogue as it is)
import fs from "node:fs";

const here = new URL("../../", import.meta.url).pathname;
const dir = process.argv[2];
if (!dir) { console.error("usage: merge.mjs <dir>"); process.exit(2); }
const OUT = `${here}server/test/spec/messages.json`;
const rows = new Map();
const ruOf = (r) => (r.ru === undefined ? [] : Array.isArray(r.ru) ? r.ru : [r.ru]);
if (process.argv[3] === "--add") for (const r of JSON.parse(fs.readFileSync(OUT, "utf8")).rows) rows.set(r.en, { ...r, to: [...r.to], mail: [...r.mail] });
for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".json"))) {
  for (const r of JSON.parse(fs.readFileSync(`${dir}/${f}`, "utf8"))) {
    const was = rows.get(r.en) ?? { en: r.en, to: [], mail: [] };
    // (a row's Russian: one title, or each form it takes for the same English, as a count's plural or a case asks)
    for (const ru of ruOf(r)) if (!ruOf(was).includes(ru)) was.ru = was.ru === undefined ? ru : [...ruOf(was), ru];
    for (const t of r.to) if (!was.to.includes(t)) was.to.push(t);
    for (const m of r.mail) if (!was.mail.includes(m)) was.mail.push(m);
    rows.set(r.en, was);
  }
}
const all = [...rows.values()].map((r) => ({ ...r, ...(Array.isArray(r.ru) ? { ru: [...r.ru].sort() } : {}), to: r.to.sort(), mail: r.mail.sort() })).sort((a, b) => a.en.localeCompare(b.en));
fs.writeFileSync(OUT, `${JSON.stringify({ note: "Every notice and e-mail Sila sends about a file: its title with the file's particulars taken out ({file}, {goods}, {name}, {ref}, {date}, {n}), in English and Russian, who it may go to by their part on the file, and the e-mails it may go as. Recorded from every walk (scripts/messages/merge.mjs) and reviewed; server/test/catalogue.ts checks every walk against it.", rows: all }, null, 1)}\n`);

// the same, for reading: by who is told
const parts = [...new Set(all.flatMap((r) => r.to))].sort();
const md = ["# Message catalogue", "", "Every notice and e-mail Sila sends about a file, by who is told. Generated from `server/test/spec/messages.json`",
  "(`scripts/messages/merge.mjs`), which every walk is checked against. `{file}`, `{goods}`, `{name}`, `{ref}`, `{date}` and `{n}` stand",
  "for the file's particulars.", ""];
for (const p of parts) {
  const mine = all.filter((r) => r.to.includes(p));
  md.push(`## To the ${p} (${mine.length})`, "", "| English | Russian | E-mail |", "|---|---|---|");
  for (const r of mine) md.push(`| ${r.en.replace(/\|/g, "\\|")} | ${ruOf(r).join(" / ").replace(/\|/g, "\\|")} | ${r.mail.join(", ") || "notice only"} |`);
  md.push("");
}
fs.writeFileSync(`${here}docs/build/MESSAGES.md`, md.join("\n"));
console.log(`${all.length} messages, to ${parts.join(", ")}`);
