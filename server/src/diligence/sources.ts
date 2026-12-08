import type { Getter } from "../lib/get";
import { leiRecord, type LeiRecord } from "../registries/gleif";
import { closer, nameMatch, type NameMatch, words } from "../screening/match";

// The free, public sources Sila's due diligence reads (docs/adr/0021), one function each, every one a fixed rule on what
// the source returns: Wikidata for politically exposed people, GLEIF for a company's parents, RDAP for when a domain
// was registered and DNS for whether it exists. Each throws when its source can't be read, so the check says so.

export type Sources = { get: Getter; wikidata?: string; rdap: string; gleif: string; vies?: string; doh?: string; pause: (ms: number) => Promise<void> };

const json = async (get: Getter, url: string, accept = "application/json", maxBytes = 4 * 1024 * 1024) => {
  const r = await get(url, { accept, maxBytes, timeoutMs: 30_000 });
  return { status: r.status, body: r.body.toString("utf8") };
};
/** a name inside a SPARQL or search string: quotes, backslashes and line breaks out */
const plain = (s: string) => s.replace(/["\\\n\r\t]/g, " ").replace(/\s+/g, " ").trim().slice(0, 200);

// ---------------------------------------------------------------- politically exposed people (Wikidata, public domain)

export type Position = { label: string; start?: string; end?: string };
export type PepHit = { qid: string; label: string; positions: Position[]; match: NameMatch };
/** How long after leaving a public position someone is still treated as politically exposed. */
export const PEP_YEARS = 5;

/**
 * People on Wikidata who hold or held a public position (P39), found by a name: each with the positions it lists and
 * how well their name or an alias matches (the same rule as sanctions screening for people). Only positions held now or
 * within the last PEP_YEARS count.
 */
export async function peps(src: Sources, name: string, lang: "en" | "ru", now = Date.now()): Promise<PepHit[]> {
  const ours = words(name);
  if (ours.length < 2 || !src.wikidata) return [];
  const q = `SELECT ?item ?name ?position ?positionLabel ?start ?end WHERE {
  SERVICE wikibase:mwapi { bd:serviceParam wikibase:api "EntitySearch"; wikibase:endpoint "www.wikidata.org"; mwapi:search "${plain(name)}"; mwapi:language "${lang}"; mwapi:limit "10" . ?item wikibase:apiOutputItem mwapi:item . }
  ?item wdt:P31 wd:Q5 .
  ?item p:P39 ?st . ?st ps:P39 ?position .
  OPTIONAL { ?st pq:P580 ?start } OPTIONAL { ?st pq:P582 ?end }
  { ?item rdfs:label ?name } UNION { ?item skos:altLabel ?name }
  FILTER(LANG(?name) IN ("en", "ru"))
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en,ru" . ?position rdfs:label ?positionLabel . }
} LIMIT 500`;
  const r = await json(src.get, `${src.wikidata}?format=json&query=${encodeURIComponent(q)}`, "application/sparql-results+json");
  if (r.status !== 200) throw new Error(`Wikidata answered ${r.status}`);
  const rows = (JSON.parse(r.body).results?.bindings ?? []) as Record<string, { value: string }>[];
  const by = new Map<string, { names: Set<string>; positions: Map<string, Position> }>();
  for (const x of rows) {
    const qid = x.item.value.split("/").pop()!;
    const e = by.get(qid) ?? { names: new Set(), positions: new Map() };
    by.set(qid, e);
    e.names.add(x.name.value);
    const p: Position = { label: x.positionLabel?.value ?? x.position.value.split("/").pop()!, ...(x.start ? { start: x.start.value.slice(0, 10) } : {}), ...(x.end ? { end: x.end.value.slice(0, 10) } : {}) };
    e.positions.set(`${p.label}|${p.start ?? ""}|${p.end ?? ""}`, p);
  }
  const cutoff = new Date(now - PEP_YEARS * 365.25 * 86_400_000).toISOString().slice(0, 10);
  const out: PepHit[] = [];
  for (const [qid, e] of by) {
    const named = [...e.names].map((n) => ({ n, m: nameMatch("person", ours, words(n)) })).filter((x): x is { n: string; m: NameMatch } => !!x.m).sort((a, b) => closer(a.m, b.m));
    if (!named.length) continue;
    const recent = [...e.positions.values()].filter((p) => !p.end || p.end >= cutoff);
    if (!recent.length) continue;
    out.push({ qid, label: named[0].n, positions: recent.sort((a, b) => (b.start ?? "").localeCompare(a.start ?? "")), match: named[0].m });
  }
  return out.sort((a, b) => closer(a.match, b.match));
}

// ---------------------------------------------------------------- ownership (GLEIF's relationship records)

/**
 * A company's direct and ultimate parents, as reported to the Global LEI register (each once). A company that reports
 * no parent, or a reason it doesn't (a person owns it, say), has none here.
 */
export async function parents(src: Sources, lei: string): Promise<LeiRecord[]> {
  const out = new Map<string, LeiRecord>();
  for (const rel of ["direct-parent", "ultimate-parent"]) {
    const r = await json(src.get, `${src.gleif}/lei-records/${encodeURIComponent(lei)}/${rel}`, "application/vnd.api+json");
    if (r.status === 404) continue;
    if (r.status !== 200) throw new Error(`GLEIF answered ${r.status}`);
    const data = JSON.parse(r.body).data;
    if (data?.type === "lei-records") { const p = leiRecord(data); if (p.lei !== lei) out.set(p.lei, p); }
  }
  return [...out.values()];
}

// ---------------------------------------------------------------- the contact domain (RDAP)

/**
 * How many days ago a domain was registered, from its registry's RDAP record. Undefined when its registry has no RDAP
 * service (many country domains), so the age isn't known.
 */
export async function domainAge(src: Sources, domain: string, now = Date.now()): Promise<number | undefined> {
  if (!/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(domain)) return undefined;
  const r = await json(src.get, `${src.rdap}/domain/${encodeURIComponent(domain)}`, "application/rdap+json");
  if (r.status === 404) return undefined;
  if (r.status !== 200) throw new Error(`RDAP answered ${r.status}`);
  const events = (JSON.parse(r.body).events ?? []) as { eventAction?: string; eventDate?: string }[];
  const reg = events.find((e) => e.eventAction === "registration")?.eventDate;
  return reg ? Math.max(0, Math.floor((now - Date.parse(reg)) / 86_400_000)) : undefined;
}

// ---------------------------------------------------------------- whether a domain exists (DNS over HTTPS)

/**
 * The mail servers of throwaway mail services (mail.tm, Mailinator, Guerrilla Mail, YOPmail, Maildrop, Dispostable,
 * TrashMail, Nada, Mailnesia, Spamgourmet), as their own domains' MX records name them: each takes the mail of every
 * domain the service hands out, so a domain whose mail goes to one is no company's.
 */
const THROWAWAY_MX = new Set(["in.mail.tm", "mail.mailinator.com", "mail2.mailinator.com", "mail.guerrillamail.com", "smtp.yopmail.com", "mx.maildrop.cc",
  "mail.dispostable.com", "smtp.trashmail.com", "mail.getnada.com", "mailnesia.com", "gourmet7.spamgourmet.com"]);

/** The throwaway mail service's server a domain's mail goes to, from its MX records; undefined when none (or unread). */
export async function throwawayHost(src: Sources, domain: string): Promise<string | undefined> {
  if (!src.doh) return undefined;
  try {
    const r = await json(src.get, `${src.doh}?name=${encodeURIComponent(domain)}&type=MX`, "application/dns-json", 256 * 1024);
    if (r.status !== 200) return undefined;
    const answers = (JSON.parse(r.body) as { Answer?: { type: number; data: string }[] }).Answer ?? [];
    return answers.filter((a) => a.type === 15).map((a) => a.data.trim().split(/\s+/).pop()!.replace(/\.$/, "").toLowerCase()).find((h) => THROWAWAY_MX.has(h));
  } catch { return undefined; }
}

/** Domains reserved for examples and tests (RFC 2606, RFC 6761): no company can hold one. */
export const RESERVED = /(^|\.)(example|test|invalid|localhost)$|(^|\.)example\.(com|net|org)$/i;

/**
 * Whether a domain is in the DNS at all, read over HTTPS from a public resolver (Google's JSON API): false when the
 * resolver says it doesn't exist (NXDOMAIN), true when it answers for it. Throws when the resolver can't be read, so a
 * resolver down never makes a company's domain look missing.
 */
export async function domainExists(src: Sources, domain: string): Promise<boolean> {
  if (!src.doh) throw new Error("no DNS resolver configured");
  const r = await json(src.get, `${src.doh}?name=${encodeURIComponent(domain)}&type=NS`, "application/dns-json", 256 * 1024);
  if (r.status !== 200) throw new Error(`the DNS resolver answered ${r.status}`);
  const status = (JSON.parse(r.body) as { Status?: number }).Status;
  if (status === 3) return false;
  if (status === 0) return true;
  throw new Error(`the DNS resolver couldn't say (status ${status})`);
}
