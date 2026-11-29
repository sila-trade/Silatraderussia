import { execFileSync } from "node:child_process";
import fs from "node:fs";
import type { Entered } from "@core/actions";
import { COUNTRY } from "@core/catalog";
import { laidOver } from "@core/doc-fields";
import { startEntry } from "@core/entry-rules";
import { type FormParty, withReading } from "@core/form-reading";
import { ftaWith } from "@core/tariff";
import type { DocType, Line, Org, Shipment, State } from "@core/types";
import { LINE_FIELDS, ONLY, prefill, type Reading } from "../src/reader/fields";

// The simulated runs (docs/NEXT-STEPS.md, section 4): with SIM_DOCS set to the document service's address
// (scripts/sim/service.ts), each document a walk sends is drawn as its sender's paper from what the sender states,
// made the file it uploads (a PDF, one in six a scan and one in six a phone's photo), read by Sila's own reader, and laid over
// the sender's form as the upload form lays it (fields.ts prefill, form-reading.ts withReading). The sender keeps what
// was read as sure and types what was marked or left blank. Each field is scored against what the sender stated, and
// one JSON line per document goes to SIM_OUT: read right, marked for checking, wrong as sure, left blank. The walk
// itself sends what its sender states, so the rest of the walk (every party at every step) runs as it always does.

export const SIM = process.env.SIM_DOCS;
const OUT = process.env.SIM_OUT;
let sent = 0;

const nameOf = (o?: Pick<Org, "name">, lang: "en" | "ru" = "en") => (o ? (lang === "ru" ? o.name.ru ?? o.name.en : o.name.en) : "");
const placeOf = (o: Org) => [o.address?.street, o.city?.en, COUNTRY[o.country]?.en].filter(Boolean).join(", ");
const partyOf = (o: Org | undefined, lang: "en" | "ru" = "en") => (o ? { name: nameOf(o, lang), addr: placeOf(o), country: o.country, ...(o.country === "RU" && o.ids.vat ? { ids: `INN ${o.ids.vat}` } : o.country === "RU" && (o.ids as { customsCode?: string }).customsCode ? { ids: `INN ${(o.ids as { customsCode?: string }).customsCode}` } : {}) } : undefined);
const text = (v: unknown) => (v && typeof v === "object" && "en" in (v as object) ? (v as { en: string }).en : v === undefined ? undefined : String(v));
// (the papers a Russian sender or carrier draws up in Russian: its CMR, its СМГС note, the EAEU's certificates)
const RUSSIAN: DocType[] = ["CMR", "CIM", "COC", "DOCONF", "CONTRACT"];

/** what each kind of value is, compared as its field holds it */
const norm = (s: unknown) => String(s ?? "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
const num = (a: unknown, b: unknown) => Math.abs(Number(a) - Number(b)) <= 0.011 + 1e-6 * Math.abs(Number(b));
function same(k: string, read: unknown, truth: unknown): boolean {
  const last = k.split(".").pop()!;
  if (read === undefined || read === null || read === "") return false;
  if (typeof truth === "number") return num(read, truth);
  if (/date|validUntil|effective|latestShipment|produced|expires/.test(last)) return String(read).slice(0, 10) === String(truth).slice(0, 10);
  if (last === "hs") return String(read).replace(/\D/g, "") === String(truth).replace(/\D/g, "");
  if (last === "desc") { const a = norm(text(read)), b = norm(text(truth)); return !!a && !!b && (a.includes(b) || b.includes(a)); }
  if (Array.isArray(truth)) return norm(JSON.stringify([...(read as unknown[] ?? [])].sort())) === norm(JSON.stringify([...truth].sort()));
  return norm(text(read)) === norm(text(truth));
}

export type SimRecord = { walk: string; file: string; type: DocType; format: string; path?: string; ms?: number; error?: string;
  right: string[]; flagged: string[]; wrong: { k: string; read: unknown; truth: unknown }[]; blank: string[]; typed: string[] };

/**
 * One document through the reader: drawn from what its sender states (`truth`), read, laid over the sender's form, and
 * scored field by field. Returns the record; the walk sends the truth.
 */
export function throughDocument(st: State, s: Shipment, type: DocType, owner: string, truth: Entered, walk: string): SimRecord | undefined {
  if (!SIM) return undefined;
  const k = sent++, format = k % 6 === 4 ? "scan" : k % 6 === 5 ? "photo" : "pdf", lang = RUSSIAN.includes(type) ? "ru" : "en";
  const t = truth as Record<string, unknown> & { lines?: Line[] };
  const seller = st.orgs[TRANSPORTISH.includes(type) ? s.exporter : owner] ?? st.orgs[s.exporter];
  const cons = typeof t.consignee === "string" ? st.orgs[t.consignee] : undefined, prod = typeof t.producer === "string" ? st.orgs[t.producer] : undefined;
  const ctx = { file: s.id, mode: s.mode, variant: k % 2, seller: partyOf(seller, lang)!, buyer: partyOf(st.orgs[s.importer], lang)!,
    ...(cons ? { consignee: partyOf(cons, lang) } : {}), ...(prod ? { producer: partyOf(prod, lang) } : {}),
    ...(text(t.issuingBody) ? { issuer: text(t.issuingBody) } : TRANSPORTISH.includes(type) && s.line && st.orgs[s.line] ? { issuer: nameOf(st.orgs[s.line]) } : {}),
    ...(type === "COO" ? { form: t.form === "agreement" ? ftaWith(String(t.issuedIn ?? s.origin.country))?.certificate : t.form === "a" ? "A" : undefined } : {}) };
  const name = `${walk.replace(/\W+/g, "-").slice(0, 60)}-${s.id}-${type}-${k}`;
  const rec: SimRecord = { walk, file: s.id, type, format, right: [], flagged: [], wrong: [], blank: [], typed: [] };
  let answer: { reading?: Reading; ms?: number; file?: string; error?: string };
  try {
    answer = JSON.parse(execFileSync("curl", ["-s", "-X", "POST", SIM, "--data-binary", "@-"], { input: JSON.stringify({ name, type, truth: t, ctx, format }), maxBuffer: 64 * 1024 * 1024, timeout: 180_000 }).toString("utf8"));
  } catch (e) { answer = { error: String((e as Error).message).slice(0, 300) }; }
  rec.path = answer.file; rec.ms = answer.ms;
  if (!answer.reading) { rec.error = answer.error ?? "no reading"; write(rec); return rec; }
  // laid over the form as the upload form lays it: at the bar the form marks below (READER_CHECK_BELOW, 0.9)
  const pre = prefill(answer.reading, 0.9);
  const parties: FormParty[] = [s.importer, s.exporter, s.broker, s.bank, s.sellerBank, s.forwarder, s.agent, s.line, ...(s.suppliers ?? [])]
    .filter((o): o is string => !!o && !!st.orgs[o]).map((o) => st.orgs[o]);
  const form = withReading(startEntry(type, s, st, owner), { mode: "prefill", entered: pre.entered, doubt: pre.doubt, type }, parties, s.exporter);
  const got = (form?.entered ?? {}) as Record<string, unknown> & { lines?: Line[] }, doubt = new Set(form?.doubt ?? pre.doubt);
  const on = new Set(laidOver(type));
  const score = (key: string, read: unknown, want: unknown) => {
    if (want === undefined || want === null || want === "" || (typeof want === "number" && want === 0 && !/qty|value|total/.test(key))) return;
    if (doubt.has(key)) { rec.flagged.push(key); if (!same(key, read, want)) rec.typed.push(key); return; }
    if (read === undefined || read === null || read === "" || read === 0) { rec.blank.push(key); rec.typed.push(key); return; }
    if (same(key, read, want)) rec.right.push(key);
    else { rec.wrong.push({ k: key, read, truth: want }); }
  };
  for (const [key, want] of Object.entries(t)) {
    if (key === "lines" || key === "covers" || !on.has(key)) continue;
    score(key, got[key], want);
  }
  for (const [i, l] of (t.lines ?? []).entries()) {
    const r = got.lines?.[i] as unknown as Record<string, unknown> | undefined;
    // (the line fields the type's form reads: a proforma's its prices, a packing list's its packages and weights)
    const keys = ONLY[type]?.lines ?? (type === "PL" ? LINE_FIELDS.packing : type === "COO" ? LINE_FIELDS.origin : LINE_FIELDS.invoice);
    for (const f of (["desc", "hs", "qty", "unitPrice", "value", "packages", "netKg", "grossKg", "origin", "batch"] as const).filter((x) => keys.includes(x))) {
      if (!got.lines?.length || l[f] === undefined) continue;
      score(`lines.${i}.${f}`, r?.[f], l[f]);
    }
  }
  write(rec);
  return rec;
}
const TRANSPORTISH: DocType[] = ["BL", "SWB", "HBL", "FBL", "AWB", "HAWB", "CMR", "CIM"];
function write(rec: SimRecord) { if (OUT) fs.appendFileSync(OUT, `${JSON.stringify(rec)}\n`); }
