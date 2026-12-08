import { createHash } from "node:crypto";
import type { Pool } from "pg";
import type { Diligenced, VatRead } from "@core/actions";
import { DD_KINDS, domainOf, FREE_MAIL } from "@core/diligence";
import type { DdCheck, DdItem, Doc, DocType, Org } from "@core/types";
import { DOC } from "@core/catalog";
import type { Config } from "../config";
import { execute, systemCaller } from "../core/execute";
import type { Change } from "../http/bus";
import { changeOf } from "../http/refresh";
import { get as httpGet, post as httpPost, type Getter, type Sender } from "../lib/get";
import { EGRUL, egrulKey, egrulLookup } from "../registries/egrul";
import { readRepresentatives } from "../registries/representatives";
import { readsRussia } from "../ops/connections";
import { isSoleTrader, nameWords } from "@core/legal-forms";
import { HOME } from "@core/home";
import { lookUpLei, type LeiRecord } from "../registries/gleif";
import { checkVat, vatOf } from "../registries/vies";
import { readBlob } from "../core/blobs";
import { hasText, pdfText } from "../reader/text";
import { readAccountLetters, readExtract, readLetter } from "./extract";
import { ruOf, ruN } from "../../../web/src/lib/i18n";
import { closer, fold, nameMatch, words } from "../screening/match";
import { screenNames } from "../screening/screening";
import { domainAge, domainExists, parents, peps, RESERVED, type Sources, throwawayHost } from "./sources";
import { OPERATOR } from "@core/gov";

// Due diligence on every party, by one method (docs/adr/0021). The moment a party comes into play (a company registers,
// an importer names a supplier, a forwarder, a line or agent, a bank) or changes what it gave, and every
// DILIGENCE_EVERY_DAYS after, Sila checks the people who act for it (and the signatory a supplier named) against
// Wikidata's public office holders, looks it up at the Global LEI register with its parents (each screened against the
// sanctions lists) and, in the EU, at the VAT register, reads its e-mail domain, and checks the papers it gave, reading
// each PDF's own text for its number and the registry extract for the company's number, name and signatory. The
// sources are read at once, side by side. What each found goes to the party through the rules (`diligenced`), which
// make the checks they can by themselves; the risk follows from fixed rules (web/src/lib/sila/diligence.ts). Sanctions
// screening of the party and its people runs beside it (screening.ts).

const SYSTEM = systemCaller();
type Log = { info: (o: object, m?: string) => void; warn: (o: object, m?: string) => void };
const b = (en: string, ru?: string) => ({ en, ru });

/**
 * Russia's registers (QA RF-07): the Unified State Register for every Russian party and the FCS register of customs
 * representatives for a broker, read when the server can reach Russia's sites (it runs there, or reads through the
 * gateway, `proxy`) and Sila's admin has them on (`on`); each party's read again `everyDays` apart.
 */
export type Russia = { on: () => Promise<boolean>; everyDays: number; post: Sender; proxy?: string; egrul: string; representatives: string };
export type DiligenceCtx = { everyDays: number; retryHours: number; src: Sources; russia?: Russia };

/** Russia's registers for the diligence, where the server can reach them; `on`: whether Sila's admin has them on now. */
export function russiaFrom(config: Config, on: () => Promise<boolean>, post: Sender = httpPost): Russia | undefined {
  if (!readsRussia(config)) return undefined;
  return { on, everyDays: config.REGISTRIES_EVERY_DAYS, post, egrul: config.EGRUL_BASE, representatives: config.FTS_REPRESENTATIVES_URL,
    ...(config.HOST_COUNTRY !== HOME.country && config.RU_PROXY ? { proxy: config.RU_PROXY } : {}) };
}

/**
 * A public source asked again when it stumbles (the network, a busy answer, its own error): twice more, after one and
 * then three seconds, before the check says it couldn't be read; it is read again at the next retry.
 */
const patient = (get: Getter, pause: (ms: number) => Promise<void>): Getter => async (url, opts) => {
  for (let i = 0; ; i++) {
    const wait = i ? 3_000 : 1_000;
    try {
      const r = await get(url, opts);
      if ((r.status === 429 || r.status >= 500) && i < 2) { await pause(wait); continue; }
      return r;
    } catch (e) { if (i >= 2) throw e; await pause(wait); }
  }
};

export function diligenceFrom(config: Config, raw: Getter = httpGet, pause = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))): DiligenceCtx | null {
  if (config.DILIGENCE !== "on") return null;
  const get = patient(raw, pause);
  return { everyDays: config.DILIGENCE_EVERY_DAYS, retryHours: config.DILIGENCE_RETRY_HOURS, src: { get, pause, wikidata: config.WIKIDATA_SPARQL, rdap: config.RDAP_BASE, gleif: config.GLEIF_BASE, vies: config.VIES_BASE, doh: config.DOH_BASE } };
}

/**
 * Whether a source abroad may be asked about a party (В-37): never a Russian company, and never a sole trader, whose name
 * is a person's (152-ФЗ ст. 12). GLEIF, VIES and RDAP take a foreign company's name and number only; the Russian ones go
 * to ЕГРЮЛ and the FCS's register (`russianChecks`).
 */
export const mayAskAbroad = (o: Org) => o.country !== HOME.country && !isSoleTrader(o);

/** a party, the people who act for it, and the papers it gave (the documents' ids) */
type Party = { org: Org; people: { id: string; en: string; ru?: string }[]; papers: string[] };
// the LEI the company gave with its papers (a bank, on its licence), else the one its registry check rests on
const leiOf = (o: Org) => o.ids?.lei ?? /^LEI\s+([A-Z0-9]{18}[0-9]{2})$/.exec(o.kyb?.checks.registry.ref?.trim() ?? "")?.[1];
/** the checks' own version: a change to what they read or how makes every party due once */
const CHECKS_VERSION = "10";
/** what a run is made on: when it changes, the party is checked again */
const inputOf = (p: Party) => createHash("sha256").update(JSON.stringify([CHECKS_VERSION, p.org.name.en, p.org.email, p.org.country, leiOf(p.org) ?? "", p.people.map((x) => [x.en]).sort(),
  [...p.papers].sort(), p.org.kyb?.given?.at ?? "", p.org.ids ?? {}])).digest("hex").slice(0, 32);

async function partiesDue(pool: Pool, ctx: DiligenceCtx, only?: string): Promise<Party[]> {
  const orgs = (await pool.query<{ id: string; data: Org }>("select id, data from orgs where kind = any($1)" + (only ? " and id = $2" : ""), only ? [DD_KINDS, only] : [DD_KINDS])).rows;
  // the papers each gave: its company papers, and the registry extract a supplier gave to verify it
  const papers = (await pool.query<{ org: string; doc: string }>("select org, data->>'doc' as doc from papers where org = any($1)", [orgs.map((r) => r.id)])).rows;
  const people = (await pool.query<{ id: string; org: string; en: string | null; ru: string | null }>(
    `select p.id, p.org, p.data->'name'->>'en' as en, p.data->'name'->>'ru' as ru from people p join orgs o on o.id = p.org
     where o.kind = any($1) and p.data->>'left' is null`, [DD_KINDS])).rows;
  const runs = new Map((await pool.query<{ org: string; input: string; at: string; failed: string | null }>("select org, input, at, failed from diligence_runs")).rows.map((r) => [r.org, r]));
  const hours = (iso: string) => (Date.now() - Date.parse(iso)) / 3_600_000;
  // the signatory a supplier named, unless they act for it on Sila already
  const signatory = (o: Org, ps: { en: string; ru?: string }[]) => {
    const sig = o.kyb?.given?.signatory?.trim();
    return sig && !ps.some((p) => fold(p.en) === fold(sig) || fold(p.ru ?? "") === fold(sig)) ? [{ id: "signatory", en: sig }] : [];
  };
  const all = orgs.map((r) => ({ org: { ...r.data, id: r.id }, people: ((ps) => [...ps, ...signatory(r.data, ps)])(people.filter((p) => p.org === r.id).map((p) => ({ id: p.id, en: p.en ?? "", ...(p.ru ? { ru: p.ru } : {}) }))),
    papers: [...papers.filter((x) => x.org === r.id && x.doc).map((x) => x.doc), ...[r.data.kyb?.given?.extract, r.data.kyb?.given?.letter, ...(r.data.kyb?.accounts ?? []).map((x) => x.letter)].filter((x): x is string => !!x)] }));
  if (only) return all;
  // a Russian party never read at its registers, or last checked longer ago than their interval, while they are read
  // (no sooner than a retry apart, whatever happens to the run)
  const ru = ctx.russia && (await ctx.russia.on()) ? ctx.russia : undefined;
  const registersDue = (o: Org, at: string) => !!ru && o.country === HOME.country && hours(at) >= ctx.retryHours
    && (!o.dd?.checks.some((x) => x.key === "egrul") || hours(at) >= ru.everyDays * 24);
  return all.filter((p) => {
    const run = runs.get(p.org.id);
    return !run || run.input !== inputOf(p) || hours(run.at) >= ctx.everyDays * 24 || (!!run.failed && hours(run.at) >= ctx.retryHours) || registersDue(p.org, run.at);
  }).sort((x, y) => Number(runs.has(x.org.id)) - Number(runs.has(y.org.id)) || (runs.get(x.org.id)?.at ?? "").localeCompare(runs.get(y.org.id)?.at ?? ""));
}

/** Why a source couldn't be read, in words: a connection that failed on every address says so by its codes, not by its message. */
const why = (e: unknown) => {
  const x = e as Error & { code?: string; errors?: { code?: string }[] };
  return x.message || [...new Set((x.errors ?? []).map((y) => y.code).filter(Boolean))].join(", ") || x.code || x.name || "no answer";
};
const failed = (key: DdCheck["key"], source: { en: string; ru?: string }, e: unknown): Omit<DdCheck, "review"> =>
  ({ key, state: "failed", at: new Date().toISOString(), source, note: b(`Couldn't be read: ${why(e)}`.slice(0, 300), `Не удалось прочитать: ${why(e)}`.slice(0, 300)) });
const span = (p: { start?: string; end?: string }) => (p.start || p.end ? ` (${(p.start ?? "").slice(0, 4)}–${(p.end ?? "").slice(0, 4)})` : "");

const WIKIDATA = b("Wikidata: people holding or who held a public position", "Wikidata: лица, занимающие или занимавшие публичные должности");
const GLEIF_SRC = b("Global LEI register (GLEIF)", "Глобальный реестр LEI (GLEIF)");
const GLEIF_OWN = b("GLEIF's relationship records, the parents screened against the sanctions lists", "Записи GLEIF о связях; материнские компании проверены по санкционным спискам");
const DOMAIN_SRC = b("The company's e-mail address; the domain's RDAP record", "Адрес электронной почты компании; запись RDAP домена");

/**
 * Politically exposed people among those who act for the company. Wikidata answers from abroad: the names of people
 * acting for a company in Russia aren't sent there (152-ФЗ ст. 12, cross-border transfer; QA AR-11).
 */
async function pepCheck(ctx: DiligenceCtx, p: Party): Promise<Omit<DdCheck, "review">> {
  const at = new Date().toISOString();
  if (!p.people.length) return { key: "pep", state: "none", at, source: WIKIDATA, note: b("No one acts for it on Sila yet", "От ее имени в Sila пока никто не действует") };
  if (!mayAskAbroad(p.org)) return { key: "pep", state: "none", at, source: WIKIDATA, note: b("Not checked: the names of people acting for a company in Russia aren't sent to a source abroad (152-ФЗ, art. 12)", "Не проверялось: имена лиц, действующих от имени российской компании, в зарубежный источник не передаются (152-ФЗ, ст. 12)") };
  if (!ctx.src.wikidata) return { key: "pep", state: "none", at, source: WIKIDATA, note: b("Not checked: no source is set (Wikidata is off)", "Не проверялось: источник не задан (Wikidata выключен)") };
  try {
    const items: NonNullable<DdCheck["items"]> = [];
    for (const person of p.people) {
      const hits = [...(person.en ? await peps(ctx.src, person.en, "en") : []), ...(person.ru && person.ru !== person.en && /\p{Script=Cyrillic}/u.test(person.ru) ? await peps(ctx.src, person.ru, "ru") : [])];
      for (const h of new Map(hits.map((x) => [x.qid, x])).values())
        items.push({ label: `${person.en || person.ru}: ${h.label} (${h.qid})`, detail: h.positions.slice(0, 4).map((x) => `${x.label}${span(x)}`).join("; ").slice(0, 500), url: `https://www.wikidata.org/wiki/${h.qid}` });
    }
    return items.length
      ? { key: "pep", state: "found", at, source: WIKIDATA, note: b(`${items.length} possible politically exposed ${items.length === 1 ? "person" : "people"}`, `${items.length} ${ruN(items.length, ["возможное публичное должностное лицо", "возможных публичных должностных лица", "возможных публичных должностных лиц"])}`), items: items.slice(0, 30) }
      : { key: "pep", state: "clear", at, source: WIKIDATA, note: b(`None of the ${p.people.length} people who act for it holds or recently held a public position there`, `Ни одно из ${p.people.length} лиц, действующих от ее имени, не занимает и недавно не занимало государственной должности в этой стране`) };
  } catch (e) { return failed("pep", WIKIDATA, e); }
}

/** A registration number as written: the same whatever its spaces, dashes, dots and case. */
const plainNo = (x?: string) => (x ?? "").replace(/[\s\-–./]/g, "").toUpperCase();

/**
 * The company's record at the Global LEI register: the one its registry check rests on, else the one holding the number
 * the company gave Sila in its country, else the best by name in its country. A record found by the number given but
 * under another name, or by the name but under another number, is for Sila's reviewer.
 */
async function registryCheck(ctx: DiligenceCtx, p: Party): Promise<{ check: Omit<DdCheck, "review">; record?: LeiRecord }> {
  const at = new Date().toISOString(), o = p.org;
  if (!mayAskAbroad(o)) return { check: { key: "registry", state: "none", at, source: GLEIF_SRC, note: b("Not read: a Russian party's name and number aren't sent to a register abroad; it is checked at ЕГРЮЛ (152-ФЗ, art. 12)", "Не проверялось: наименование и номер российского участника в реестр за рубежом не передаются; проверка — по ЕГРЮЛ (152-ФЗ, ст. 12)") } };
  try {
    const lei = leiOf(o), given = o.kyb?.given?.registryNo?.trim();
    const ours = words(o.name.en), same = ours.join(" ");
    // whether a record's name is the company's: the same words outright (a short name like BRF too), else the match rule;
    // of several, the one with every word the same first, then the closer match
    const fitOf = (n: string) => (same && words(n).join(" ") === same ? { words: ours.map((w) => ({ ours: w, listed: w, how: "same" as const })), unmatched: { ours: [], listed: [] } } : nameMatch("company", ours, words(n)));
    const fit = (r: LeiRecord) => [fitOf(r.legalName), ...r.otherNames.map(fitOf)].filter((m) => !!m).sort(closer)[0];
    const kept = (r: LeiRecord) => r.status === "ACTIVE" && ["ISSUED", "PENDING_TRANSFER", "PENDING_ARCHIVAL"].includes(r.registration.status);
    const best = (rs: LeiRecord[]) => rs.filter((r) => (!o.country || r.country === o.country) && !!fit(r)).sort((x, y) => closer(fit(x)!, fit(y)!) || Number(kept(y)) - Number(kept(x)))[0];
    let record: LeiRecord | undefined, byNumber = false, byLei = false;
    if (lei) { record = (await lookUpLei(lei, ctx.src.get, ctx.src.gleif)).find((r) => r.lei === lei); byLei = !!record; }
    if (!record && given) for (const n of new Set([given, plainNo(given)])) {
      const rs = (await lookUpLei(n, ctx.src.get, ctx.src.gleif, { registeredAs: n, country: o.country })).filter((r) => plainNo(r.registeredAs) === plainNo(given));
      if (rs.length) { record = best(rs) ?? rs[0]; byNumber = true; break; }
    }
    if (!record) record = best(await lookUpLei(o.name.en, ctx.src.get, ctx.src.gleif, { country: o.country }));
    // the register's search takes the words as written: with the legal form ("Arçelik A.Ş.") it may find nothing, so the
    // name's own words are searched too
    if (!record && same.length >= 3 && same !== fold(o.name.en)) record = best(await lookUpLei(same, ctx.src.get, ctx.src.gleif, { country: o.country }));
    if (!record) return { check: { key: "registry", state: "none", at, source: GLEIF_SRC, note: b("No record at the Global LEI register (most small companies have none)", "Нет записи в глобальном реестре LEI (у большинства небольших компаний ее нет)") } };
    // the record's name that is the company's (a register may keep the English name among its other names), else one in
    // Latin letters, as the company's own is written
    const all = [record.legalName, ...record.otherNames].filter(Boolean);
    const name = all.filter((n) => !!fitOf(n)).sort((x, y) => closer(fitOf(x)!, fitOf(y)!))[0] ?? all.find((n) => /\p{Script=Latin}/u.test(n)) ?? record.legalName;
    const where = record.registeredAt ? `${record.registeredAt.name ?? record.registeredAt.code}${record.registeredAs ? ` as ${record.registeredAs}` : ""}` : "";
    // an LEI or a number the company gave is only the company's if the register holds it under the company's name, in its
    // country: another company's (a valid LEI copied from elsewhere) is for the reviewer, never clear
    const abroad = !!o.country && !!record.country && record.country !== o.country;
    const otherLei = byLei && (!fit(record) || abroad);
    const otherName = (byNumber && !fit(record)) || otherLei, otherNumber = !byNumber && !otherLei && !!given && !!record.registeredAs && plainNo(record.registeredAs) !== plainNo(given);
    const said = b(`LEI ${record.lei}: ${name}${where ? `, registered at ${where}` : ""}; ${record.status.toLowerCase()}, LEI ${record.registration.status.toLowerCase()}`, `LEI ${record.lei}: ${name}${where ? `, зарегистрирована: ${where}` : ""}; ${record.status.toLowerCase()}, LEI ${record.registration.status.toLowerCase()}`);
    const note = otherLei ? b(`The LEI given, ${lei}, is ${name}'s${abroad ? ` (${record.country})` : ""} at the LEI register, not ${o.name.en}'s. ${said.en}`, `Указанный LEI ${lei} принадлежит в реестре LEI компании ${name}${abroad ? ` (${record.country})` : ""}, а не ${ruOf(o.name)}. ${ruOf(said)}`)
      : otherName ? b(`The registration number given, ${given}, is ${name}'s at the LEI register. ${said.en}`, `Указанный регистрационный номер ${given} принадлежит в реестре LEI компании ${name}. ${ruOf(said)}`)
      : otherNumber ? b(`The register holds ${name} under ${record.registeredAs}; the company gave ${given}. ${said.en}`, `В реестре компания ${name} значится под номером ${record.registeredAs}; компания указала ${given}. ${ruOf(said)}`)
        : said;
    return {
      // another company's record says nothing of this one's owners
      record: otherLei ? undefined : record,
      check: {
        key: "registry", state: kept(record) && !otherName && !otherNumber ? "clear" : "found", at, source: GLEIF_SRC, lei: record.lei, entity: record.status, registration: record.registration.status,
        ...(record.registeredAs ? { registeredAs: record.registeredAs.slice(0, 80) } : {}),
        note: b(note.en.slice(0, 900)),
        items: [{ label: name, detail: record.address.slice(0, 500), url: `https://search.gleif.org/#/record/${record.lei}` }],
      },
    };
  } catch (e) { return { check: failed("registry", GLEIF_SRC, e) }; }
}

/** Who owns the company, as its LEI record reports: each parent screened against the sanctions lists, with its country. */
async function ownershipCheck(ctx: DiligenceCtx, pool: Pool, record?: LeiRecord): Promise<Omit<DdCheck, "review">> {
  const at = new Date().toISOString();
  if (!record) return { key: "ownership", state: "none", at, source: GLEIF_OWN, note: b("No ownership record without an LEI", "Без LEI записи о собственности нет") };
  try {
    const ps = await parents(ctx.src, record.lei);
    if (!ps.length) return { key: "ownership", state: "clear", at, source: GLEIF_OWN, note: b("No parent company reported to the register", "Материнская компания в реестре не указана") };
    const items: NonNullable<DdCheck["items"]> = [];
    let hit = false;
    for (const x of ps) {
      const hits = (await screenNames(pool, "company", [x.legalName, ...x.otherNames])) ?? [];
      if (hits.length) hit = true;
      items.push({ label: `${x.legalName} (${x.country})`, detail: hits.length ? `Possible match: ${hits.slice(0, 3).map((h) => `${h.listed} (${h.list.toUpperCase()} ${h.ref})`).join("; ")}`.slice(0, 500) : `LEI ${x.lei}`, url: `https://search.gleif.org/#/record/${x.lei}` });
    }
    const names = ps.map((x) => x.legalName).join("; ");
    return { key: "ownership", state: hit ? "found" : "clear", at, source: GLEIF_OWN, countries: [...new Set(ps.map((x) => x.country).filter((c) => /^[A-Z]{2}$/.test(c)))], items,
      note: hit ? b(`A parent may be on a sanctions list: ${names}`.slice(0, 900), `Материнская компания может быть в санкционном списке: ${names}`.slice(0, 900)) : b(`Parents: ${names}`.slice(0, 900), `Материнские компании: ${names}`.slice(0, 900)) };
  } catch (e) { return failed("ownership", GLEIF_OWN, e); }
}

async function domainCheck(ctx: DiligenceCtx, p: Party): Promise<Omit<DdCheck, "review">> {
  const at = new Date().toISOString(), domain = domainOf(p.org.email);
  if (!domain) return { key: "domain", state: "none", at, source: DOMAIN_SRC, note: b("No e-mail address on record", "Адрес электронной почты не зарегистрирован") };
  if (FREE_MAIL.has(domain)) return { key: "domain", state: "found", at, source: DOMAIN_SRC, freeMail: true, note: b(`Writes from ${domain}, a free mail service`, `Пишет с ${domain}, бесплатного почтового сервиса`) };
  // a domain reserved for examples, or one not in the DNS, belongs to no company
  if (RESERVED.test(domain)) return { key: "domain", state: "found", at, source: DOMAIN_SRC, reserved: true, note: b(`${domain} is reserved for examples: no company can hold it`, `${domain} зарезервирован для примеров: ни одна компания не может им владеть`) };
  // no resolver in Russia set: not checked (a resolver abroad is never asked for a Russian party, В-37)
  if (!ctx.src.doh) return { key: "domain", state: "none", at, source: DOMAIN_SRC, note: b(`${domain}: not checked, no DNS resolver is set`, `${domain}: не проверялось, DNS-резолвер не задан`) };
  try {
    if (!await domainExists(ctx.src, domain)) return { key: "domain", state: "found", at, source: DOMAIN_SRC, exists: false, note: b(`${domain} doesn't exist in the DNS`, `${domain} нет в DNS`) };
  } catch (e) { return failed("domain", DOMAIN_SRC, e); }
  // its mail goes to a throwaway mail service: an inbox anyone can make, not a company's
  const host = await throwawayHost(ctx.src, domain);
  if (host) return { key: "domain", state: "found", at, source: DOMAIN_SRC, throwaway: host, note: b(`Mail for ${domain} goes to ${host}, a throwaway mail service`, `Почта для ${domain} уходит на ${host}, сервис одноразовой почты`) };
  // RDAP is abroad: a Russian party's domain is not asked about there
  if (!mayAskAbroad(p.org)) return { key: "domain", state: "clear", at, source: DOMAIN_SRC, note: b(`${domain}: its registration date isn't read (RDAP is abroad)`, `${domain}: дата регистрации не читалась (RDAP за рубежом)`) };
  try {
    const age = await domainAge(ctx.src, domain);
    if (age === undefined) return { key: "domain", state: "clear", at, source: DOMAIN_SRC, note: b(`${domain}: its registry publishes no registration date`, `${domain}: реестр не публикует дату регистрации`) };
    return { key: "domain", state: age < 183 ? "found" : "clear", at, source: DOMAIN_SRC, ageDays: age, note: b(`${domain}, registered ${age} days ago`, `${domain}, зарегистрирован ${age} ${ruN(age, ["день", "дня", "дней"])} назад`) };
  } catch (e) { return failed("domain", DOMAIN_SRC, e); }
}

const PAPERS_SRC = b("The papers the company gave, against the files Sila holds", "Документы, представленные компанией, в сравнении с файлами, которые хранит Sila");
/** Arabic-Indic and Persian digits as Latin ones, then a number as printed: the same whatever its spaces, dashes, dots and case. */
const printed = (s: string) => s.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660)).replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x6f0)).replace(/[\s\-–./]/g, "").toUpperCase();
/** Whether a paper's number, as the company gave it, is printed in the PDF's own text; "scan" when the file carries no text to read. */
async function numberPrinted(pool: Pool, blob: string | null, number?: string): Promise<boolean | "scan"> {
  const no = printed(number ?? "");
  if (!blob) return false;
  const file = await readBlob(pool, blob);
  const t = file ? await pdfText(file.bytes) : null;
  if (!t || !hasText(t)) return "scan";
  return no.length >= 4 && printed(t.text).includes(no);
}
const DAY_MS = 86_400_000;

/**
 * The papers a party gave, each against the files Sila holds: one Sila made itself (its own PDFs) is no paper the
 * issuer issued; one another company gave Sila first was not issued to this one; a
 * registry extract issued more than six months ago is out of date. Fixed rules on what Sila already has, no source read
 * (a paper's number and expiry against the registration are the registration review's: web/src/lib/sila/review.ts).
 */
async function papersCheck(pool: Pool, p: Party): Promise<Omit<DdCheck, "review">> {
  const at = new Date().toISOString(), o = p.org;
  if (!p.papers.length) return { key: "papers", state: "none", at, source: PAPERS_SRC, note: b("No papers given yet", "Документы еще не представлены") };
  try {
    const rows = (await pool.query<{ id: string; type: DocType; data: Doc; blob: string | null; made: string | null; copied: boolean }>(
      `select d.id, d.type, d.data, d.blob, b.created_by as made,
              exists (select 1 from docs x where x.blob = d.blob and x.id <> d.id and x.submitted_by is distinct from $2 and x.data->>'at' < d.data->>'at') as copied
         from docs d left join blobs b on b.sha256 = d.blob where d.id = any($1)`, [p.papers, o.id])).rows;
    const items: DdItem[] = [], read = new Set<string>(), scans = new Set<string>();
    for (const r of rows) {
      const d = r.data, name = DOC[r.type]?.name.en ?? r.type, label = `${name}${d.number ? ` ${d.number}` : ""}`;
      const n = await numberPrinted(pool, r.blob, d.number);
      if (n === "scan") scans.add(r.id); else if (n) read.add(r.id);
      if (r.made === "sila") items.push({ label, paper: r.type, finding: "made", doc: r.id });
      if (r.copied) items.push({ label, paper: r.type, finding: "copied", doc: r.id });
      if (r.type === "EXTRACT" && d.date && Date.now() - Date.parse(d.date) > 183 * DAY_MS) items.push({ label, paper: r.type, finding: "old", detail: d.date.slice(0, 10) });
    }
    const out: Omit<DdCheck, "review"> = items.length
      ? { key: "papers", state: "found", at, source: PAPERS_SRC, note: (() => { const n = new Set(items.map((i) => i.label)).size; return b(`${n} of ${rows.length} paper${rows.length === 1 ? "" : "s"} may not be the company's own`, `${n} из ${rows.length} ${ruN(rows.length, ["документа", "документов", "документов"])} могут не принадлежать самой компании`); })(), items }
      : { key: "papers", state: "clear", at, source: PAPERS_SRC, note: b(`${rows.length} paper${rows.length === 1 ? "" : "s"}, each the company's own file`, `${rows.length} ${ruN(rows.length, ["документ", "документа", "документов"])}, каждый — собственный файл компании`) };
    return { ...out, ...(read.size ? { read: [...read] } : {}), ...(scans.size ? { scans: [...scans] } : {}) };
  } catch (e) { return failed("papers", PAPERS_SRC, e); }
}

/**
 * A supplier in the EU at the VAT register (VIES), by the number it gave: valid or not, and whether the name the member
 * state holds is the company's. Undefined outside the EU, for a number that isn't a VAT number, or when VIES can't answer
 * (the registry check then rests on the other sources).
 */
async function vatCheck(ctx: DiligenceCtx, p: Party): Promise<VatRead | undefined> {
  const given = p.org.kyb?.given?.registryNo, vat = given && mayAskAbroad(p.org) ? vatOf(given, p.org.country) : undefined;
  if (!vat) return undefined;
  try {
    const r = await checkVat(ctx.src.get, vat.code, vat.number, ctx.src.vies);
    const ours = words(p.org.name.en), same = ours.join(" ");
    const fits = !!r.name && (words(r.name).join(" ") === same || !!nameMatch("company", ours, words(r.name)));
    return { number: `${vat.code}${vat.number}`, valid: r.valid, ...(r.name ? { name: r.name.slice(0, 300) } : {}), fits };
  } catch { return undefined; }
}

const EGRUL_SRC = b("Unified State Register of Legal Entities (Federal Tax Service), egrul.nalog.ru", "ЕГРЮЛ (ФНС России), egrul.nalog.ru");
const REPRESENTATIVES_SRC = b("Register of customs representatives (FCS), open data", "Реестр таможенных представителей (ФТС России), открытые данные");
/** an ISO day as Russian practice writes it */
const ruDay = (d?: string) => (d ? d.slice(0, 10).split("-").reverse().join(".") : "—");
/** a name's own words, in any order: the same whatever its legal form, quotes and case */
const ownWords = (s?: string) => nameWords(s ?? "").sort().join(" ");

/**
 * A Russian party at the Unified State Register, by the INN it gave (else the OGRN): the record's name, OGRN, INN, KPP,
 * address and head, the day it was registered; struck off, under another name than the company's own in Russian, or
 * under another OGRN than the one it gave, for Sila's reviewer. Never decides anything (QA RF-07).
 */
async function egrulCheck(ctx: DiligenceCtx, ru: Russia, p: Party): Promise<Omit<DdCheck, "review">> {
  const at = new Date().toISOString(), o = p.org;
  // (a Russian company's OGRN is its registration number, `cr`; a foreign supplier's, the number it gave)
  const inn = egrulKey(o.ids?.customsCode), given = egrulKey(o.ids?.cr) ?? egrulKey(o.kyb?.given?.registryNo), key = inn ?? given;
  if (!key) return { key: "egrul", state: "none", at, source: EGRUL_SRC, note: b("No INN or OGRN given", "ИНН или ОГРН не указаны") };
  try {
    const rows = await egrulLookup(ctx.src.get, ru.post, key, { base: ru.egrul, ...(ru.proxy ? { proxy: ru.proxy } : {}), pause: ctx.src.pause });
    const r = rows.find((x) => x.inn === key || x.ogrn === key);
    if (!r) return { key: "egrul", state: "found", at, source: EGRUL_SRC, mismatch: "absent", note: b(`The register holds no company or entrepreneur under ${key}`, `В реестре нет организации или индивидуального предпринимателя с номером ${key}`) };
    const said = `${r.short ?? r.name}, ОГРН ${r.ogrn ?? "—"}, ИНН ${r.inn ?? "—"}${r.kpp ? `, КПП ${r.kpp}` : ""}`;
    const base = { key: "egrul" as const, at, source: EGRUL_SRC, ...(r.ogrn ? { entry: r.ogrn } : {}), ...(r.registered ? { since: r.registered } : {}),
      items: [{ label: said.slice(0, 300), ...(r.address || r.head ? { detail: [r.address, r.head].filter(Boolean).join("; ").slice(0, 500) } : {}), url: `${EGRUL}/` }] };
    if (r.struckOff) return { ...base, state: "found", mismatch: "ended", ended: r.struckOff, note: b(`${said}: struck off on ${r.struckOff}`, `${said}: прекратила деятельность ${ruDay(r.struckOff)}`) };
    // the name: the register's (full or short) against the company's own in Russian, whatever the legal form and quotes
    const ours = ownWords(o.name.ru);
    const otherName = /\p{Script=Cyrillic}/u.test(o.name.ru ?? "") && !!ours && ours !== ownWords(r.name) && ours !== ownWords(r.short);
    // an OGRN given beside the INN that isn't the record's
    const otherNumber = !!inn && !!given && given !== inn && given !== r.ogrn;
    if (otherName) return { ...base, state: "found", mismatch: "other-name", note: b(`${said}: the register's name isn't ${o.name.ru}`, `${said}: в реестре наименование не «${o.name.ru}»`) };
    if (otherNumber) return { ...base, state: "found", mismatch: "other-number", note: b(`${said}: the OGRN given is ${given}`, `${said}: указан ОГРН ${given}`) };
    return { ...base, state: "clear", note: b(`${said}; registered ${r.registered ?? "—"}`, `${said}; дата регистрации ${ruDay(r.registered)}`) };
  } catch (e) { return failed("egrul", EGRUL_SRC, e); }
}

/**
 * A broker at the FCS register of customs representatives, by its INN (and the number it gave): its entry, since when,
 * as of the day of the register's file; out of the register, under another number, or its number another company's,
 * for Sila's reviewer (QA RF-07).
 */
async function representativeCheck(ctx: DiligenceCtx, ru: Russia, p: Party): Promise<Omit<DdCheck, "review">> {
  const at = new Date().toISOString(), o = p.org;
  const inn = (o.ids?.customsCode ?? "").replace(/\D/g, ""), given = (o.ids?.brokerLicence ?? "").trim();
  if (!inn && !given) return { key: "representative", state: "none", at, source: REPRESENTATIVES_SRC, note: b("No INN or register number given", "ИНН или номер в реестре не указаны") };
  try {
    const reg = await readRepresentatives(ctx.src.get, { base: ru.representatives, ...(ru.proxy ? { proxy: ru.proxy } : {}) });
    // (an entry's number, whatever its leading zeros and the reissue suffix older certificates carried: 0384/00 is 384)
    const no = (x: string) => (x.split("/")[0] ?? "").replace(/\D/g, "").replace(/^0+/, "");
    const same = (x: string, y: string) => !!no(x) && no(x) === no(y);
    const today = new Date().toISOString().slice(0, 10), live = (r: { ended?: string }) => !r.ended || r.ended > today;
    const base = { key: "representative" as const, at, source: REPRESENTATIVES_SRC, asOf: reg.asOf };
    const item = (r: (typeof reg.rows)[number]) => ({ label: `№ ${r.entry}: ${r.name}`.slice(0, 300), detail: [r.inn && `ИНН ${r.inn}`, r.since && `с ${ruDay(r.since)}`, r.ended && `по ${ruDay(r.ended)}`].filter(Boolean).join(", "),
      url: `https://customs.gov.ru/registers/customs-representatives?number=${encodeURIComponent(r.entry)}` });
    // (a file without INNs is matched by the number given)
    const byInn = !!inn && reg.rows.some((r) => r.inn);
    const mine = byInn ? reg.rows.filter((r) => r.inn === inn) : given ? reg.rows.filter((r) => same(r.entry, given)) : [];
    if (mine.length) {
      const r = mine.find(live) ?? [...mine].sort((x, y) => (y.ended ?? "").localeCompare(x.ended ?? ""))[0];
      const facts = { entry: r.entry, ...(r.since ? { since: r.since } : {}), items: [item(r)] };
      if (!live(r)) return { ...base, ...facts, state: "found", mismatch: "ended", ended: r.ended!, note: b(`No. ${r.entry}: out of the register since ${r.ended}, as of ${reg.asOf}`, `№ ${r.entry}: исключен из реестра с ${ruDay(r.ended)}, по состоянию на ${ruDay(reg.asOf)}`) };
      if (given && !same(given, r.entry)) return { ...base, ...facts, state: "found", mismatch: "other-number", note: b(`The register holds it under no. ${r.entry}; it gave ${given}, as of ${reg.asOf}`, `В реестре значится под № ${r.entry}; указан № ${given}, по состоянию на ${ruDay(reg.asOf)}`) };
      return { ...base, ...facts, state: "clear", note: b(`No. ${r.entry} in the register since ${r.since ?? "—"}, as of ${reg.asOf}`, `№ ${r.entry} в реестре с ${ruDay(r.since)}, по состоянию на ${ruDay(reg.asOf)}`) };
    }
    const theirs = byInn && given ? reg.rows.filter((r) => same(r.entry, given)) : [];
    if (theirs.length) return { ...base, state: "found", mismatch: "other-name", entry: theirs[0].entry, items: [item(theirs[0])], note: b(`No. ${given} in the register is ${theirs[0].name}'s, as of ${reg.asOf}`, `№ ${given} в реестре принадлежит ${theirs[0].name}, по состоянию на ${ruDay(reg.asOf)}`) };
    return { ...base, state: "found", mismatch: "absent", note: b(`The register holds no entry under ${[inn && `INN ${inn}`, given && `no. ${given}`].filter(Boolean).join(" or ")}, as of ${reg.asOf}`, `В реестре нет записи ${[inn && `с ИНН ${inn}`, given && `под № ${given}`].filter(Boolean).join(" или ")}, по состоянию на ${ruDay(reg.asOf)}`) };
  } catch (e) { return failed("representative", REPRESENTATIVES_SRC, e); }
}

/**
 * Russia's registers on a Russian party, where Sila reads them now; where it doesn't, what they found last stays as it
 * was (dated), so switching them off never wipes a finding.
 */
async function russianChecks(ctx: DiligenceCtx, p: Party): Promise<Omit<DdCheck, "review">[]> {
  if (p.org.country !== HOME.country) return [];
  const ru = ctx.russia && (await ctx.russia.on()) ? ctx.russia : undefined;
  if (!ru) return (p.org.dd?.checks ?? []).filter((c) => c.key === "egrul" || c.key === "representative").map(({ review: _, ...c }) => c);
  return Promise.all([egrulCheck(ctx, ru, p), ...(p.org.kind === "broker" ? [representativeCheck(ctx, ru, p)] : [])]);
}

/** Every check on one party, then what they found through the rules. */
async function checkParty(pool: Pool, ctx: DiligenceCtx, p: Party, publish?: (c: Change) => void) {
  // every source at once; the ownership follows the registry record
  const [pep, [reg, own], dom, papers, vat, extract, letter, accounts, russian] = await Promise.all([
    pepCheck(ctx, p),
    registryCheck(ctx, p).then(async (r) => [r, await ownershipCheck(ctx, pool, r.record)] as const),
    domainCheck(ctx, p),
    papersCheck(pool, p),
    vatCheck(ctx, p),
    readExtract(pool, p.org).catch(() => undefined),
    readLetter(pool, p.org).catch(() => undefined),
    readAccountLetters(pool, p.org).catch(() => []),
    russianChecks(ctx, p),
  ]);
  const checks = [pep, reg.check, own, dom, papers, ...russian];
  const r: Diligenced = { checks, ...(extract ? { extract } : {}), ...(letter ? { letter } : {}), ...(vat ? { vat } : {}), ...(accounts.length ? { accounts } : {}) };
  const key = `dd:${p.org.id}:${createHash("sha256").update(JSON.stringify([checks.map(({ at: _, ...c }) => c), extract ?? null, letter ?? null, vat ?? null, accounts])).digest("hex").slice(0, 16)}`;
  const out = await execute(pool, SYSTEM, "diligenced", [p.org.id, r], key);
  if (out.changed) publish?.({ ...changeOf(out), orgs: [...out.orgs, OPERATOR] });
  const fresh = (c: Omit<DdCheck, "review">) => Date.now() - Date.parse(c.at) < 3_600_000;
  const bad = checks.filter((c) => c.state === "failed" && fresh(c)).map((c) => c.key);
  await pool.query(`insert into diligence_runs (org, input, at, failed) values ($1, $2, now(), $3)
    on conflict (org) do update set input = $2, at = now(), failed = $3`, [p.org.id, inputOf(p), bad.length ? bad.join(",") : null]);
  return bad;
}

/**
 * Check the parties that are due (new, changed, or last checked DILIGENCE_EVERY_DAYS ago), a few at a time: the
 * public sources ask callers to go gently. `only`: one party, now (Sila's admin asking again).
 */
export async function diligenceDue(pool: Pool, ctx: DiligenceCtx, log: Log, publish: (c: Change) => void, limit = 4, only?: string): Promise<{ checked: string[]; failed: string[] }> {
  const due = (await partiesDue(pool, ctx, only)).slice(0, only ? 1 : limit);
  const checked: string[] = [], bad: string[] = [];
  for (const p of due) {
    const f = await checkParty(pool, ctx, p, publish);
    checked.push(p.org.id);
    if (f.length) { bad.push(p.org.id); log.warn({ org: p.org.id, failed: f }, "due diligence: a source couldn't be read"); }
  }
  if (checked.length) log.info({ checked: checked.length, failed: bad.length }, "due diligence");
  return { checked, failed: bad };
}
