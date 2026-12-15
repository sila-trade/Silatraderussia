import fs from "node:fs";
import type { Mail, Notice, Shipment, State } from "@core/types";
import { importerSide } from "@core/view";

// The message catalogue (docs/build/MESSAGES.md): every notice and e-mail Sila sends about a file, as its title reads
// with the file's particulars taken out (the file, the companies and people, references, dates, numbers), who it may go
// to by the part they play on the file, and the e-mails it may go as. Every walk checks every message against it: one
// it doesn't list, or to a part it doesn't name, is a finding. MESSAGES_RECORD=<dir>
// writes what the walks sent instead, for scripts/messages/merge.mjs to fold in once reviewed.

const FILE = new URL("./spec/messages.json", import.meta.url).pathname;
export type Row = { en: string; ru?: string | string[]; to: string[]; mail: string[] };
const CATALOGUE: { rows: Row[] } = fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, "utf8")) : { rows: [] };
const ROWS = new Map(CATALOGUE.rows.map((r) => [r.en, r]));
const RECORD = process.env.MESSAGES_RECORD;
const seen = new Map<string, Row>();

const MONTHS = "Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec";
// (Russian dates as ru-RU writes them: "5 мар. 2026 г.", "15 мая 2026 г.")
const RU_DATE = /(?<![\p{L}\p{N}])\d{1,2} [а-яё]{3,8}\.? \d{4}(?: г\.)?/gu;
/** Every company's and person's name, in both languages, longest first: worked out again only when a company or a
 * person is added or renamed. */
let names: { key: string; list: string[] } = { key: "", list: [] };
const namesIn = (st: Pick<State, "orgs" | "people">) => {
  // (by the names themselves: another walk's companies may number as many, with names as long)
  const orgs = Object.values(st.orgs).flatMap((o) => [o.name.en, o.short.en, o.name.ru, o.short.ru]), people = Object.values(st.people).flatMap((p) => [p.name.en, p.name.ru]);
  const key = `${orgs.join("|")}:${people.join("|")}`;
  if (names.key !== key) names = { key, list: [...new Set([...orgs, ...people])].filter((n): n is string => !!n && n.length > 2).sort((a, b) => b.length - a.length) };
  return names.list;
};
const cases = (n: string | undefined) => (n && n.length > 2 ? [n, n[0].toLowerCase() + n.slice(1)] : []);
/** A title with the file's particulars taken out: what kind of message it is, in its own words, in either language. */
export function shape(st: Pick<State, "orgs" | "people">, text: string, s?: Pick<Shipment, "goods"> & { checklist?: Shipment["checklist"] }, lang: "en" | "ru" = "en"): string {
  let x = text.replace(/\bSF-\d{2}-\d{3,5}\b/g, "{file}");
  // a document Sila doesn't know by its kind, by the name its asker gave it, in either language; and an agency's approval,
  // by the agency its row names (catalog.ts docOn: "the approval from the Ministry of Interior (MOI)"; manual run 4, M55)
  for (const i of (s?.checklist ?? []).filter((y) => (y.type === "OTHER" && y.addedBy === "asked") || y.type === "AGENCY"))
    for (const n of [...cases(i.label.en), ...(lang === "ru" ? cases(i.label.ru) : [])]) x = x.split(n).join("{named}");
  // the file's goods, as the tariff names them, in either language
  for (const g of [...cases(s?.goods.en), ...(lang === "ru" ? cases(s?.goods.ru) : [])]) x = x.split(g).join("{goods}");
  for (const n of namesIn(st)) x = x.split(n).join("{name}");
  // (in Russian a reference has a letter, a slash or a hyphen beside its digits: a bare number, its groups split by
  // spaces and its decimals by a comma, is a number, whatever its length)
  if (lang === "ru")
    return x.replace(RU_DATE, "{date}").replace(/(?<![\p{L}\p{N}])(?=[\p{Lu}\d/.-]*\d)(?=[\p{Lu}\d.]*[\p{Lu}/-])[\p{Lu}\d][\p{Lu}\d/.-]{2,}(?![\p{L}\p{N}])/gu, "{ref}")
      .replace(/\d(?:[\d,.]|[\u00a0\u202f](?=\d))*/g, "{n}").replace(/\s+/g, " ").trim();
  x = x.replace(new RegExp(`\\b\\d{1,2} (${MONTHS})[a-z]* \\d{4}\\b`, "g"), "{date}");
  x = x.replace(/\b(?=[A-Z0-9/.-]*\d)[A-Z0-9][A-Z0-9/.-]{2,}\b/g, "{ref}").replace(/\d[\d,.]*/g, "{n}");
  return x.replace(/\s+/g, " ").trim();
}
/** A row's Russian titles: one, or one per form the Russian takes for the same English (a count's plural, a case). */
export const ruOfRow = (r: Pick<Row, "ru">): string[] => (r.ru === undefined ? [] : Array.isArray(r.ru) ? r.ru : [r.ru]);

/** The part a company plays on the file, as the catalogue names it. */
export function partOn(st: Pick<State, "orgs">, s: Shipment, org: string): string {
  const o = st.orgs[org];
  if (!o) return "none";
  if (o.kind === "operator") return "sila";
  if (o.kind === "customs") return "customs";
  if (o.kind === "agency") return "agency";
  if (org === s.importer) return "importer";
  if (org === s.broker || org === s.awaitingBroker) return "broker";
  if (org === s.exporter || s.suppliers?.includes(org)) return "supplier";
  if (org === s.forwarder) return "forwarder";
  if (org === s.agent) return "agent";
  if (org === s.line || org === s.bl?.issuer) return "line";
  if (org === s.bank || org === s.bankHold?.bank) return "importer's bank";
  if (org === s.sellerBank) return "supplier's bank";
  if (org === s.clearance?.by) return "clearance";
  // a company on the file only by a document asked of it (an inspection company, an insurer: named by its e-mail)
  if (s.checklist.some((i) => i.addedBy === "asked" && i.owner === org)) return "asked";
  // a company sending another party's documents for it
  const h = s.handedTo?.find((x) => x.to === org);
  if (h) return `${partOn(st, s, h.from)}'s agent`;
  return o.kind;
}

/** What is wrong with a step's notices and e-mails about the file, against the catalogue. */
export function catalogueProblems(st: State, s: Shipment, notices: Notice[], mails: Mail[]): string[] {
  const out: string[] = [];
  const about = (n: Notice) => n.href.includes(`id=${s.id}`) || n.title.en.includes(s.id);
  const check = (title: { en: string; ru?: string }, org: string, mail?: string) => {
    const en = shape(st, title.en, s), ru = title.ru ? shape(st, title.ru, s, "ru") : undefined, part = partOn(st, s, org);
    if (RECORD) {
      const r = seen.get(en) ?? { en, to: [], mail: [] };
      if (ru && !ruOfRow(r).includes(ru)) r.ru = r.ru === undefined ? ru : [...ruOfRow(r), ru];
      if (!r.to.includes(part)) r.to.push(part);
      if (mail && !r.mail.includes(mail)) r.mail.push(mail);
      seen.set(en, r);
      return;
    }
    const r = ROWS.get(en);
    // (the broker running its client's file off Sila stands for the importer on it, view.ts importerSide: a message to
    // the importer goes to it, and is the importer's row)
    const stands = org !== s.importer && org === importerSide(st, s);
    if (!r) out.push(`a message the catalogue doesn't list: "${en}" (to the ${part})`);
    else if (!r.to.includes(part) && !(stands && r.to.includes("importer"))) out.push(`"${en}" goes to the ${part}, which the catalogue doesn't name for it (${r.to.join(", ")})`);
    else if (mail && !r.mail.includes(mail)) out.push(`"${en}" goes as the "${mail}" e-mail, which the catalogue doesn't name for it`);
    else if (!ru) out.push(`"${en}" goes to the ${part} without its Russian`);
    else if (!ruOfRow(r).includes(ru)) out.push(`"${en}" goes in Russian as "${ru}", which the catalogue doesn't hold for it (${ruOfRow(r).join(" / ") || "none"})`);
  };
  for (const n of notices.filter(about)) check(n.title, n.org);
  for (const m of mails.filter((x) => x.shipment === s.id)) check(m.subject, m.to, m.kind ?? "plain");
  return out;
}

/** In record mode, what this worker's walks sent, for the merge. */
export function flushRecorded() {
  if (!RECORD || !seen.size) return;
  fs.mkdirSync(RECORD, { recursive: true });
  fs.writeFileSync(`${RECORD}/${process.pid}-${Date.now()}.json`, JSON.stringify([...seen.values()]));
}
