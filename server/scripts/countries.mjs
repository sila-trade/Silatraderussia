// Write web/src/lib/sila/countries.ts: every country in ISO 3166-1 with its codes and its English, Arabic and Russian names.
// The codes come from datasets/country-codes (the ISO list as published); the names from the Unicode CLDR that ships
// with Node (short names, as people say them). Usage: node scripts/countries.mjs [country-codes.csv]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SOURCE = "https://raw.githubusercontent.com/datasets/country-codes/main/data/country-codes.csv";
const here = path.dirname(fileURLToPath(import.meta.url));
const csv = process.argv[2] ? fs.readFileSync(process.argv[2], "utf8") : await (await fetch(SOURCE)).text();

/** RFC 4180 rows */
function parse(text) {
  const rows = []; let row = [], f = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === "\"") { if (text[i + 1] === "\"") { f += "\""; i++; } else q = false; } else f += c; }
    else if (c === "\"") q = true;
    else if (c === ",") { row.push(f); f = ""; }
    else if (c === "\n") { row.push(f); rows.push(row); row = []; f = ""; }
    else if (c !== "\r") f += c;
  }
  if (f || row.length) { row.push(f); rows.push(row); }
  return rows;
}
const rows = parse(csv), head = rows[0], col = (n) => head.indexOf(n);
const en = new Intl.DisplayNames(["en"], { type: "region" }), ar = new Intl.DisplayNames(["ar"], { type: "region" }), ru = new Intl.DisplayNames(["ru"], { type: "region" });
// CLDR's names that read as disambiguation rather than as names
const plain = { CD: ["DR Congo", "جمهورية الكونغو الديمقراطية", "ДР Конго"], CG: ["Republic of the Congo", "جمهورية الكونغو", "Республика Конго"], PS: ["Palestine", "فلسطين", "Палестина"],
  HK: ["Hong Kong", "هونغ كونغ", "Гонконг"], MO: ["Macao", "ماكاو", "Макао"], MM: ["Myanmar", "ميانمار", "Мьянма"] };
const list = rows.slice(1).filter((r) => /^[A-Z]{2}$/.test(r[col("ISO3166-1-Alpha-2")])).map((r) => {
  const a2 = r[col("ISO3166-1-Alpha-2")];
  const [e, a, u] = plain[a2] ?? [en.of(a2), ar.of(a2), ru.of(a2)];
  if (!e || !a || !u || e === a2 || a === a2 || u === a2) throw new Error(`no name for ${a2}`);
  return [a2, r[col("ISO3166-1-Alpha-3")], r[col("ISO3166-1-numeric")].padStart(3, "0"), e, a, u];
}).sort((x, y) => x[0].localeCompare(y[0]));
if (list.length < 240) throw new Error(`only ${list.length} countries: is this the ISO list?`);
const body = list.map(([a2, a3, n, e, a, u]) => `  ${a2}: ["${a3}", "${n}", ${JSON.stringify(e)}, ${JSON.stringify(a)}, ${JSON.stringify(u)}],`).join("\n");
const out = path.resolve(here, "../../web/src/lib/sila/countries.ts");
fs.writeFileSync(out, `// Every country and territory in ISO 3166-1: its alpha-3 and numeric codes, and its name in English, Arabic and Russian.
// Codes from the ISO 3166-1 list as published in datasets/country-codes (github.com/datasets/country-codes, retrieved
// ${new Date().toISOString().slice(0, 10)}); names from the Unicode CLDR ${process.versions.cldr} (short names, as they are said, not the formal
// UN style), with DR Congo, the Republic of the Congo, Palestine, Hong Kong, Macao and Myanmar named plainly in each.
// Regenerate with server/scripts/countries.mjs when ISO changes the list.

export const ISO_COUNTRIES: Record<string, readonly [alpha3: string, numeric: string, en: string, ar: string, ru: string]> = {
${body}
};
`);
console.log(`${list.length} countries → ${path.relative(process.cwd(), out)}`);
