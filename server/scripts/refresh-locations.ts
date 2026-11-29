import fs from "node:fs";
import https from "node:https";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { HttpsProxyAgent } from "https-proxy-agent";

// Refresh the places goods leave from (web/public/data/locode/): UN/LOCODE, the UN's code list of trade locations,
// with the seaports, airports and road terminals of every country, one file per country that the screens load when
// that country is picked. UNECE publishes it twice a year; this reads the Frictionless Data mirror of the current issue
// (github.com/datasets/un-locode), since UNECE's own download is not reachable from every network.
//
//   npm run ref:locations
//
// Each file holds the country's regions (its provinces, states or governorates, by their ISO 3166-2 code, as UN/LOCODE
// names them) and its places, each [code, name, functions, aliases, region?]: the three-letter location code (with the
// country, the UN/LOCODE), the name as UNECE writes it, the functions by letter (s seaport, r road terminal, a airport,
// b border crossing), other names it goes by, and its region. index.json lists the countries, the issue and when it was
// read. The picker groups a country's places by region, the border crossings first by road (the owner, 6 November).
//
// Two short tables add what UN/LOCODE leaves out and the trade relies on: the road border crossings on Russia's trade
// routes that it lists as plain road terminals, and the spellings documents and people use for places it spells
// otherwise (Erenhot for Erlianhaote, Khorgos for Horgos). Each entry is a place UN/LOCODE has, by its code.

const here = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.resolve(here, "../../web/public/data/locode");
const SRC = "https://raw.githubusercontent.com/datasets/un-locode/main/data/code-list.csv";
const SUBS = "https://raw.githubusercontent.com/datasets/un-locode/main/data/subdivision-codes.csv";

/** Road border crossings UN/LOCODE lists without its border-crossing function (B). */
const BORDER = new Set([
  "CNMLX", // Manzhouli, China to Russia (Zabaikalsk)
  "CNSFH", // Suifenhe, China to Russia (Pogranichny)
  "CNDON", // Dongning, China to Russia (Poltavka)
  "CNHCG", // Hunchun, China to Russia (Kraskino)
  "CNERC", // Erlianhaote (Erenhot), China to Mongolia (Zamyn-Üüd), on the road through Mongolia
  "CNHRS", // Horgos, China to Kazakhstan
  "KZHOR", // Horgos, Kazakhstan to China
  "MNALT", // Altanbulag, Mongolia to Russia (Kyakhta)
  "MNZUU", // Zamyn-Üüd, Mongolia to China (Erenhot)
  "BYBQT", // Brest, Belarus to Poland
]);
/** Spellings in common use for places UN/LOCODE spells otherwise, found by them too. */
const SPELLINGS: Record<string, string[]> = {
  CNERC: ["Erenhot", "Erlian"], CNHRS: ["Khorgos"], KZHOR: ["Khorgos"], KZPPK: ["Petropavl"], MNZUU: ["Zamiin-Uud"],
};
const agent = process.env.HTTPS_PROXY ? new HttpsProxyAgent(process.env.HTTPS_PROXY) : undefined;

const get = (url: string) => new Promise<string>((ok, fail) => {
  https.get(url, { agent, headers: { "user-agent": "Sila reference data" } }, (r) => {
    if (r.statusCode !== 200) return fail(new Error(`${url}: ${r.statusCode}`));
    const chunks: Buffer[] = [];
    r.on("data", (c) => chunks.push(c)); r.on("end", () => ok(Buffer.concat(chunks).toString("utf8")));
  }).on("error", fail);
});

/** RFC 4180 rows: quoted fields may hold commas and doubled quotes */
function rows(text: string) {
  const out: string[][] = [];
  let row: string[] = [], cell = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else quoted = false; } else cell += c; continue; }
    if (c === '"') quoted = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n") { row.push(cell.replace(/\r$/, "")); out.push(row); row = []; cell = ""; }
    else cell += c;
  }
  if (cell || row.length) { row.push(cell); out.push(row); }
  return out;
}

const all = rows(await get(SRC));
const head = all.shift()!;
const col = (n: string) => head.indexOf(n);
const [C, L, N, F, CH, SU] = [col("Country"), col("Location"), col("Name"), col("Function"), col("Change"), col("Subdivision")];
const byCountry = new Map<string, Map<string, { name: string; fn: string; aliases: string[]; region: string }>>();
for (const r of all) {
  if (!r[L] || r[CH] === "X") continue; // the country's own line, and entries marked for deletion
  const f = r[F] ?? "", code = `${r[C]}${r[L]}`;
  // a border crossing is crossed by road where UN/LOCODE gives it no other function (the King Fahd Causeway)
  const border = f.includes("B") || BORDER.has(code);
  // (a rail terminal, function 2: the stations goods leave from and arrive at by rail, СМГС)
  const fn = (f.includes("1") ? "s" : "") + (f.includes("3") || (border && !/[1234]/.test(f)) ? "r" : "") + (f.includes("4") ? "a" : "") + (f.includes("2") ? "t" : "") + (border ? "b" : "");
  if (!/[srat]/.test(fn)) continue;
  const places = byCountry.get(r[C]) ?? byCountry.set(r[C], new Map()).get(r[C])!;
  const at = places.get(r[L]);
  if (at) { if (at.name !== r[N] && !at.aliases.includes(r[N])) at.aliases.push(r[N]); }
  else places.set(r[L], { name: r[N], fn, aliases: [...(SPELLINGS[code] ?? [])], region: r[SU] ?? "" });
}
// the regions' names, by country and ISO 3166-2 code ("AI Anbār", as the source writes Al Anbar, is read as "Al")
const subs = rows(await get(SUBS));
const sh = subs.shift()!;
const [SC, SK, SN] = [sh.indexOf("SUCountry"), sh.indexOf("SUCode"), sh.indexOf("SUName")];
const regions = new Map<string, Record<string, string>>();
for (const r of subs) if (r[SC] && r[SK] && r[SN]) (regions.get(r[SC]) ?? regions.set(r[SC], {}).get(r[SC])!)[r[SK]] = r[SN].replace(/^AI /, "Al ");
fs.mkdirSync(OUT, { recursive: true });
const index: Record<string, number> = {};
for (const [country, places] of [...byCountry].sort()) {
  const named = regions.get(country) ?? {};
  // (a region the list doesn't name is left out: the place goes with the country's other places)
  const list = [...places].sort((a, b) => a[1].name.localeCompare(b[1].name)).map(([code, p]) => {
    const region = named[p.region] ? p.region : "";
    return region ? [code, p.name, p.fn, p.aliases, region] : p.aliases.length ? [code, p.name, p.fn, p.aliases] : [code, p.name, p.fn];
  });
  const used = new Set(list.map((x) => x[4]).filter(Boolean) as string[]);
  fs.writeFileSync(path.join(OUT, `${country}.json`), JSON.stringify({ regions: Object.fromEntries(Object.entries(named).filter(([k]) => used.has(k)).sort()), places: list }));
  index[country] = list.length;
}
const asOf = new Date().toISOString().slice(0, 10);
fs.writeFileSync(path.join(OUT, "index.json"), JSON.stringify({ source: `UN/LOCODE, UNECE, read from ${SRC} on ${asOf}`, asOf, countries: index }));
console.log(`${Object.keys(index).length} countries, ${Object.values(index).reduce((a, b) => a + b, 0)} places`);
