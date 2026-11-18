import fs from "node:fs";
import https from "node:https";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { HttpsProxyAgent } from "https-proxy-agent";

// Refresh Kuwait's tariff for the rules (web/public/data/kw-tariff.json) from where it is published, in four steps
// that each keep their work, so a step can be stopped and run again:
//
//   npm run ref:tariff -- fetch      every 12-digit line from hscode-kw.com, which publishes KGAC's integrated tariff
//                                    with its restriction fields (resumable; about 400 requests at one per 12 seconds,
//                                    since the site allows 500 an hour across all its visitors)
//   npm run ref:tariff -- pai        PAI's list of goods under conformity, with the ministerial decree (ksm.pai.gov.kw)
//   npm run ref:tariff -- compile    the file the rules read, and what changed against the one before
//   python3 scripts/tariff/build.py --cache DIR
//                                    the file realigned on the official texts: the GCC Integrated Customs Tariff's code
//                                    set and whole descriptions, the WCO's HS 2022 names (run it after every compile)
//   python3 scripts/tariff/en-from-ar.py
//                                    each line's English put back in step with its Arabic, where the published English
//                                    says something else (4,851 lines read against the Arabic; run it last, after
//                                    build.py, and read what it reports: a line whose published text has moved is
//                                    left alone and must be read again)
//   npm run ref:tariff -- core       web/src/lib/sila/tariff-core.ts: the lines the seeded files use
//
// The work goes to server/.tariff-work (or --work DIR). The headings walked are HS 2022's; when Kuwait moves to a new
// HS edition the list moves with it. The server imports a new file as a new tariff version on start.
// research/15_TARIFF_CHECKS.md says what the data is and how the checks use it.

const here = path.dirname(fileURLToPath(import.meta.url));
const WEB = path.resolve(here, "../../web");
const OUT = path.join(WEB, "public/data/kw-tariff.json");
const args = process.argv.slice(2);
const flag = (name: string) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args.splice(i, 2)[1] : undefined; };
const WORK = path.resolve(flag("work") ?? path.join(here, "../.tariff-work"));
const step = args.shift();
fs.mkdirSync(path.join(WORK, "rows"), { recursive: true });
const today = () => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kuwait" }).format(new Date());
const log = (...x: unknown[]) => console.error(...x);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const readJson = <T>(f: string, fallback: T): T => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) as T : fallback);
const isoToday = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kuwait" }).format(new Date());
/** When each source was read: the day as people write it, and as a date (the oldest tariff read is the copy's age) */
const stamp = (key: string) => {
  const f = path.join(WORK, "retrieved.json"), was = readJson<Record<string, string>>(f, {});
  fs.writeFileSync(f, JSON.stringify({ ...was, [key]: today(), [`${key}Iso`]: was[`${key}Iso`] && key === "tariff" ? was[`${key}Iso`] : isoToday() }));
};

// ------------------------------------------------------------------ the network, through the proxy when there is one

const proxy = process.env.HTTPS_PROXY || process.env.https_proxy;
const agent = proxy ? new HttpsProxyAgent(proxy) : undefined;
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0 Safari/537.36";
function request(url: string, opts: { method?: string; headers?: Record<string, string>; body?: string } = {}) {
  return new Promise<string>((resolve, reject) => {
    const req = https.request(url, { method: opts.method ?? "GET", agent, headers: { "user-agent": UA, accept: "*/*", ...opts.headers }, timeout: 180_000 }, (res) => {
      const chunks: Buffer[] = [];
      res.on("data", (c: Buffer) => chunks.push(c));
      res.on("end", () => (res.statusCode === 200 ? resolve(Buffer.concat(chunks).toString("utf8")) : reject(new Error(`${res.statusCode} from ${new URL(url).host}`))));
    });
    req.on("timeout", () => req.destroy(new Error("timed out")));
    req.on("error", reject);
    if (opts.body) req.write(opts.body);
    req.end();
  });
}

// ------------------------------------------------------------------ fetch: hscode-kw.com

type Row = Record<string, string | null>;
const CAP = 150; // the site's search answers with at most this many rows
const digits = (s: string | null | undefined) => (s ?? "").replace(/\D/g, "");
const codeOf = (r: Row) => digits(r.HS_Code2 || r.HS_Code);
/** How the site writes a code prefix: 8471.30.00, with a dot after a complete segment so 8471. doesn't match 84710. */
const dotted = (p: string) => {
  const q = [p.slice(0, 4), ...Array.from({ length: Math.ceil((p.length - 4) / 2) }, (_, i) => p.slice(4 + 2 * i, 6 + 2 * i))].filter(Boolean).join(".");
  return [4, 6, 8, 10].includes(p.length) ? `${q}.` : q;
};
let requests = 0;
async function search(q: string): Promise<Row[]> {
  for (let attempt = 0; attempt < 12; attempt++) {
    requests++;
    try {
      const out = await request("https://www.hscode-kw.com/search.php", {
        method: "POST", body: new URLSearchParams({ query: q }).toString(),
        headers: { "content-type": "application/x-www-form-urlencoded; charset=UTF-8", "x-requested-with": "XMLHttpRequest", referer: "https://www.hscode-kw.com/result2.html" },
      });
      await sleep(12_000);
      return JSON.parse(out) as Row[];
    } catch (e) {
      // over the site's hourly allowance, or a dropped connection: rest, then again
      log("error", q, (e as Error).message);
      await sleep(600_000);
    }
  }
  throw new Error(`gave up on ${q}`);
}
/** Every row whose code starts with p, splitting while the site's cap cuts the answer short. */
async function rowsUnder(p: string): Promise<Row[]> {
  const rows = await search(p.length < 4 ? p : dotted(p));
  if (rows.length < CAP || p.length >= 12) return rows.filter((r) => codeOf(r).startsWith(p));
  log("capped", p);
  const out: Row[] = [];
  for (const d of "0123456789") out.push(...await rowsUnder(p + d));
  return out;
}
async function fetchTariff() {
  const headings = fs.readFileSync(path.join(here, "tariff/hs2022-headings.txt"), "utf8").split("\n").map((x) => x.trim()).filter((x) => /^\d{4}$/.test(x));
  const only = args.filter((x) => /^\d{4}$/.test(x));
  const left = (only.length ? only : headings).filter((h) => only.length || !fs.existsSync(path.join(WORK, "rows", `${h}.json`)));
  // a group of headings at a time (the first three digits), so a heading HS adds under a group is found too
  const groups = [...new Set(left.map((h) => h.slice(0, 3)))];
  log(`${left.length} headings in ${groups.length} groups to fetch`);
  for (const g of groups) {
    const rows = only.length ? (await Promise.all(left.filter((h) => h.startsWith(g)).map((h) => rowsUnder(h)))).flat() : await rowsUnder(g);
    const found = [...new Set(rows.map((r) => codeOf(r).slice(0, 4)))];
    for (const h of [...new Set([...left.filter((x) => x.startsWith(g)), ...found])]) {
      fs.writeFileSync(path.join(WORK, "rows", `${h}.json`), JSON.stringify(rows.filter((r) => codeOf(r).startsWith(h))));
      if (!headings.includes(h)) log(`heading ${h} is not in the heading list: add it to scripts/tariff/hs2022-headings.txt`);
    }
    log("group", g, rows.length, "lines; requests", requests);
  }
  stamp("tariff");
}

// ------------------------------------------------------------------ pai: PAI's conformity list

async function fetchPai() {
  const base = "https://ksm.pai.gov.kw/sites/cm/_vti_bin/CM_WCF/CM.svc/FetchHSCodesList";
  const rows = new Map<string, string[]>();
  let total = Infinity;
  // a page at a time (the service drops long answers); its paging can skip a row at a page's edge, so the list is read
  // again in other orders until every code is in
  for (const [col, dir] of [["0", "asc"], ["0", "desc"], ["2", "asc"], ["2", "desc"]]) {
    for (let start = 0; start < total; start += 100) {
      const q = new URLSearchParams({ sEcho: "1", iColumns: "5", iDisplayStart: String(start), iDisplayLength: "100", iSortCol_0: col, sSortDir_0: dir, sLanguage: "en", sHsCode: "", sHSCodeCatDesc: "" });
      // as Sila, not as a browser: PAI's firewall turns away a browser's name on a request that doesn't look like one
      const d = JSON.parse(JSON.parse(await request(`${base}?${q}`, { headers: { "user-agent": "Sila/1 (+reference data)", "content-type": "application/json" } })) as string) as { iTotalRecords: number; aaData: string[][] };
      total = d.iTotalRecords;
      for (const r of d.aaData) rows.set(r[0], r);
      await sleep(2_000);
    }
    if (rows.size >= total) break;
  }
  if (rows.size !== total) throw new Error(`PAI's list has ${total} codes; ${rows.size} came back`);
  fs.writeFileSync(path.join(WORK, "pai.json"), JSON.stringify([...rows.values()]));
  stamp("pai");
  log(`PAI: ${rows.size} codes`);
}

// ------------------------------------------------------------------ compile

const unescape = (s: string) => s.replace(/&(#x?[0-9a-f]+|amp|lt|gt|quot|apos|nbsp);/gi, (_, e: string) => {
  const named: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: "\"", apos: "'", nbsp: " " };
  if (e[0] === "#") return String.fromCodePoint(e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10));
  return named[e.toLowerCase()];
});
const clean = (s: string | null | undefined) => {
  const t = unescape(s ?? "").replace(/ /g, " ");
  return t.includes("    ") ? t.trim().replace(/\s{2,}/g, ", ") : t.trim().replace(/\s+/g, " ");
};
/** The site's English misspellings, corrected where the meaning is plain ("in sheets with one sid not exceeding 435 mm"). */
const SPELLING: [RegExp, string][] = [[/\bone sid\b/g, "one side"]];
const nameOf = (s: string) => SPELLING.reduce((t, [re, to]) => t.replace(re, to), s.trim().replace(/^((?:-\s*)+)/, "").trim().replace(/:+$/, "").trim());
const strip = (s: string, chars: string) => { let a = 0, b = s.length; while (a < b && chars.includes(s[a])) a++; while (b > a && chars.includes(s[b - 1])) b--; return s.slice(a, b); };

/** KGAC's agency names, as Kuwaiti authorities name themselves in English (the site's own English is uneven). */
const AGENCY_EN: Record<string, string> = {
  1: "Public Authority for Agriculture Affairs and Fish Resources (PAAF)", 2: "Public Authority for Food and Nutrition (PAFN)", 4: "Ministry of Health",
  5: "Public Authority for Industry", 7: "Ministry of Information", 8: "Ministry of Interior", 10: "Central Bank of Kuwait", 11: "Ministry of Communications",
  12: "Ministry of Defence", 13: "Directorate General of Civil Aviation", 14: "Kuwait Fire Force", 15: "Kuwait Petroleum Corporation",
  19: "National Council for Culture, Arts and Letters", 24: "PAAF (animal health)", 26: "PAAF (plant resources)", 27: "Ministry of Commerce and Industry (precious metals)",
  28: "Communication and Information Technology Regulatory Authority (CITRA)", 29: "Ministry of Health (drug registration)", 30: "Environment Public Authority (chemical safety)",
  31: "Environment Public Authority (ozone)", 32: "Environment Public Authority (waste)", 37: "Ministry of Health (rodent control)", 38: "Ministry of Health (radiation protection)",
  51: "Public Authority for Industry (customer service)", 52: "Public Authority for Industry (standards and metrology)", 53: "Public Authority for Industry (quality laboratories)",
  71: "Ministry of Information (artistic works)", 72: "Ministry of Information (engineering)", 81: "Ministry of Interior (forensic laboratories)",
  82: "Ministry of Interior (counterfeiting and forgery)", 83: "Ministry of Interior (security systems)", 85: "Ministry of Interior (weapons)",
  86: "Ministry of Interior (vehicle inspection)", 88: "Ministry of Defence (Chemical Weapons Convention committee)", 99: "another government agency",
};
const UNITS: Record<string, string> = {
  "الكيلوجرام": "kg", "وحدة": "unit", "لتر": "litre", "متر": "metre", "متر مربع": "m²", "متر مكعب": "m³", "زوج": "pair", "طن": "tonne", "رأس": "head",
  "قيراط": "carat", "دزينة": "dozen", "جرام": "gram", "ألف وحدة": "1,000 units", "عدد": "number", "المتر المربع": "m²", "1000 كيلو وات بالساعة": "1,000 kWh", "M3(*)": "m³",
  "المتر المكعب": "m³", "وحدتين": "pairs", "1000 قطعة": "1,000 pieces", "وحدة تغليف": "packages",
};

type Line = [string, string, string, number | null, number, number[], number[], string, number];
type Tariff = { source: { tariff: string; pai: string; asOf: string }; agencies: Record<string, [string, string]>; units: [string, string][]; headings: Record<string, [string, string]>; subheadings: Record<string, string>; groups: Record<string, string>; decrees: string[]; lines: Line[]; names?: Record<string, [string, string]>; added?: Record<string, string>; marked?: Record<string, string[]> };

function compile() {
  const before = readJson<Tariff | null>(OUT, null);
  const rows = new Map<string, Row>();
  for (const f of fs.readdirSync(path.join(WORK, "rows")).filter((x) => x.endsWith(".json")).sort())
    for (const r of readJson<Row[]>(path.join(WORK, "rows", f), [])) { const c = codeOf(r); if (c.length === 12) rows.set(c, r); }
  if (!rows.size) throw new Error("no lines: run the fetch step first");

  const AG: Record<string, { en?: string; ar?: string }> = {};
  const agencies = (ar: string | null, en: string | null) => {
    const ids = new Set<number>();
    for (const m of (ar ?? "").matchAll(/([^()\-–]+?(?:[–-][^()\-–]+?)?)\s*\((\d+)\)/g)) { (AG[m[2]] ??= {}).ar ||= strip(m[1].trim(), " -–"); ids.add(Number(m[2])); }
    for (const m of (en ?? "").matchAll(/([^()]+?)\s*\((\d+)\)/g)) (AG[m[2]] ??= {}).en ||= strip(m[1].trim(), " -–");
    return [...ids].sort((a, b) => a - b);
  };
  const prohibited = (t: string | null) => [...new Set([...(t ?? "").matchAll(/\((\d+)\)/g)].map((m) => Number(m[1])))].sort((a, b) => a - b);
  const units: [string, string][] = [], unitAt = new Map<string, number>();
  const unit = (u: string | null) => { const k = (u ?? "").trim(); if (!unitAt.has(k)) { unitAt.set(k, units.length); units.push([UNITS[k] ?? k, k]); } return unitAt.get(k)!; };
  const duty = (raw: string | null): [number | null, string] => {
    const s = clean(raw);
    if (/FREE|إعفاء|معفا/i.test(s)) return [0, ""];
    const exact = s.match(/^(\d+(?:\.\d+)?)\s*%$/);
    if (exact) return [Number(exact[1]), ""];
    const some = s.match(/(\d+(?:\.\d+)?)\s*%/);
    return [some ? Number(some[1]) : null, s];
  };

  // PAI's list: 8-digit codes (some in an older HS edition: 8539.50.00 covers 8539.51 and 8539.52), each with its
  // decree. A code covers every line that starts with it once its trailing zeros are dropped.
  const decrees: string[] = [], pai = new Map<string, number>();
  for (const r of readJson<string[][]>(path.join(WORK, "pai.json"), [])) {
    const c = digits(r[2]);
    const dec = unescape((r[4] ?? "").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
    if (c.length < 8) continue;
    if (!decrees.includes(dec)) decrees.push(dec);
    pai.set(c.slice(0, 8).replace(/0+$/, "") || c.slice(0, 8), decrees.indexOf(dec));
  }
  if (!pai.size) throw new Error("no PAI list: run the pai step first");
  const decreeOf = (code: string) => { for (let n = 8; n > 1; n--) { const d = pai.get(code.slice(0, n)); if (d !== undefined) return d; } return -1; };

  // the names for lines named only "Other": the HS subheadings and groups, carried over from the file before (and from
  // an HS nomenclature in UNCTAD TRAINS' form, --names FILE, for codes it doesn't have)
  const names = flag("names") ? readJson<{ code: string; hsLevel: number; description: string }[]>(flag("names")!, []) : [];
  const sub6: Record<string, string> = { ...before?.subheadings, ...Object.fromEntries(names.filter((x) => x.hsLevel === 6).map((x) => [x.code, x.description])) };
  const grp5: Record<string, string> = { ...before?.groups, ...Object.fromEntries(names.filter((x) => x.hsLevel === 5).map((x) => [x.code, x.description.replace(/:+$/, "").trim()])) };

  const headings: Tariff["headings"] = {}, subheadings: Record<string, string> = {}, groups: Record<string, string> = {}, lines: Line[] = [];
  for (const code of [...rows.keys()].sort()) {
    const r = rows.get(code)!;
    headings[code.slice(0, 4)] ??= [clean(r.Headings_Name_Eng), clean(r.Headings_Name_Ara)];
    if (sub6[code.slice(0, 6)]) subheadings[code.slice(0, 6)] = sub6[code.slice(0, 6)];
    if (grp5[code.slice(0, 5)]) groups[code.slice(0, 5)] = grp5[code.slice(0, 5)];
    const [rate, note] = duty(r.Duty);
    lines.push([code, nameOf(clean(r.HS_Code_Name_Eng)), nameOf(clean(r.HS_Code_Name_Ara)), rate, unit(r.HS_Code_Unit), agencies(r.HS_Code_Restriction_Import, r.HS_Code_Restriction_Import_en), prohibited(r.HS_Code_Prohibition_Import), note, decreeOf(code)]);
  }
  const unnamed = Object.keys(AG).filter((k) => !AGENCY_EN[k]);
  if (unnamed.length) log("agencies without an English name here (add them to AGENCY_EN):", unnamed.map((k) => `${k} ${AG[k].en ?? ""} / ${AG[k].ar ?? ""}`));

  const when = readJson<Record<string, string>>(path.join(WORK, "retrieved.json"), {});
  const out: Tariff = {
    source: {
      tariff: `Kuwait's integrated customs tariff, 12-digit, as published on hscode-kw.com (retrieved ${flag("tariff-retrieved") ?? when.tariff ?? today()}): duty, unit, and the agencies whose release each line needs, by KGAC agency number`,
      pai: `Public Authority for Industry, Kuwait Standards and Metrology: HS codes under conformity, with the ministerial decree (ksm.pai.gov.kw, retrieved ${flag("pai-retrieved") ?? when.pai ?? today()})`,
      // the day the oldest of it was read, for the check that says when it's time to refresh it
      asOf: flag("as-of") ?? [when.tariffIso, when.paiIso].filter(Boolean).sort()[0] ?? isoToday(),
    },
    agencies: Object.fromEntries(Object.entries(AG).sort(([a], [b]) => Number(a) - Number(b)).map(([k, v]) => [k, [AGENCY_EN[k] ?? v.en ?? "", v.ar ?? ""]])),
    units, headings, subheadings, groups, decrees, lines,
  };
  fs.writeFileSync(args.includes("--dry") ? path.join(WORK, "kw-tariff.json") : OUT, JSON.stringify(out));

  // what changed, for whoever reviews the new file before it ships
  const was = new Map((before?.lines ?? []).map((l) => [l[0], l]));
  const is = new Map(lines.map((l) => [l[0], l]));
  const said = (t: Tariff | null, l: Line) => JSON.stringify({ duty: l[3], agencies: l[5], prohibited: l[6], conformity: l[8] >= 0 ? t?.decrees[l[8]] : null });
  const added = lines.filter((l) => !was.has(l[0])), removed = [...was.values()].filter((l) => !is.has(l[0]));
  const changed = lines.filter((l) => was.has(l[0]) && said(before, was.get(l[0])!) !== said(out, l));
  log(`${lines.length} lines under ${Object.keys(headings).length} headings, ${Object.keys(out.agencies).length} agencies, ${lines.filter((l) => l[8] >= 0).length} under PAI's conformity list`);
  log(`against the file before: ${added.length} added, ${removed.length} removed, ${changed.length} with a new duty, agency, prohibition or decree`);
  for (const l of changed.slice(0, 50)) log("  changed", l[0], said(before, was.get(l[0])!), "→", said(out, l));
  for (const l of added.slice(0, 50)) log("  added", l[0], l[1].slice(0, 60));
  for (const l of removed.slice(0, 50)) log("  removed", l[0], l[1].slice(0, 60));
}

// ------------------------------------------------------------------ core: the lines the seeded files use

function core() {
  const d = readJson<Tariff | null>(OUT, null);
  if (!d) throw new Error("no tariff file");
  const want = new Set<string>();
  for (const f of ["src/lib/sila/seed.ts", "src/lib/sila/catalog.ts"]) for (const m of fs.readFileSync(path.join(WEB, f), "utf8").matchAll(/"(\d{12})"/g)) want.add(m[1]);
  const have = new Map(d.lines.map((l) => [l[0], l]));
  const missing = [...want].filter((c) => !have.has(c));
  if (missing.length) log("not in the tariff:", missing);
  const lines = [...want].sort().filter((c) => have.has(c)).map((c) => have.get(c)!);
  const units = [...new Set(lines.map((l) => l[4]))].sort((a, b) => a - b);
  const decrees = [...new Set(lines.map((l) => l[8]).filter((x) => x >= 0))].sort((a, b) => a - b);
  const pick = <T>(o: Record<string, T>, keys: string[]) => Object.fromEntries(keys.filter((k) => k in o).map((k) => [k, o[k]]));
  const coreData = {
    source: d.source, agencies: d.agencies, units: units.map((u) => d.units[u]),
    headings: pick(d.headings, lines.map((l) => l[0].slice(0, 4))), subheadings: pick(d.subheadings, lines.map((l) => l[0].slice(0, 6))), groups: pick(d.groups, lines.map((l) => l[0].slice(0, 5))),
    decrees: decrees.map((i) => d.decrees[i]),
    lines: lines.map((l) => [...l.slice(0, 4), units.indexOf(l[4]), l[5], l[6], l[7], l[8] >= 0 ? decrees.indexOf(l[8]) : -1]),
    names: pick(d.names ?? {}, lines.map((l) => l[0])), added: pick(d.added ?? {}, lines.map((l) => l[0])), marked: pick(d.marked ?? {}, lines.map((l) => l[0])),
  };
  fs.writeFileSync(path.join(WEB, "src/lib/sila/tariff-core.ts"), `import type { TariffData } from "./tariff";

// Generated from public/data/kw-tariff.json (server/scripts/refresh-tariff.ts core): the tariff lines the files on Sila
// use, so they resolve before the full tariff loads. Regenerate when the seed's codes change.
export const CORE: TariffData = ${JSON.stringify(coreData)};
`);
  log(`core: ${lines.length} lines`);
}

const steps: Record<string, () => unknown> = { fetch: fetchTariff, pai: fetchPai, compile, core };
if (!step || !steps[step]) { log("npm run ref:tariff -- fetch | pai | compile | core   [--work DIR]"); process.exit(2); }
await steps[step]();
