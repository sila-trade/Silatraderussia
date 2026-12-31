import { ruOf, listIn } from "../i18n";
import { msg, fragment, renderBi } from "./msg";
import type { Bi } from "../i18n";
import type { KybAlert, KybKey, Org, SanctionMatch, State, Verification } from "./types";
import { isHome } from "./home";

const b = (en: string, ru?: string): Bi => ({ en, ru });

// A foreign company's verification (research/18 §6): checks from what it gave (its registry, its signatory, and the bank
// account its invoices are paid to where it gave one), each with where it was made, and a sanctions screening every
// morning; Sila's reviewer verifies it. The account is optional (the owner, 10 November): the registry extract and the
// signatory verify the company, an eBL included. The account is its own to change: where and how its buyers pay is
// between them and their banks.

export const KYB_KEYS: KybKey[] = ["registry", "signatory", "bank"];

/**
 * The checks that apply to a company: its registry and its signatory always, its bank account only where it gave one.
 * Every list of a company's checks (its card, the reviewer's application, monitoring, what Sila asks of it) reads this,
 * so an account not given is never asked for, waited on or shown.
 */
export const kybKeysOf = (o?: Pick<Org, "kyb">): KybKey[] => (o?.kyb?.given?.iban ? KYB_KEYS : ["registry", "signatory"]);

export const KYB_NAME: Record<KybKey, Bi> = {
  registry: b("Company registry", "Реестр компаний"),
  signatory: b("Signatory", "Подписант"),
  bank: b("Bank account", "Банковский счет"),
};

/** What a foreign supplier gave for one check: its registry and number, its signatory, its account. */
export function kybGiven(o: Org, key: KybKey): Bi {
  const g = o.kyb?.given;
  if (!g) return b("");
  if (key === "registry") return fragment(msg("kyb.kybGiven.1", { authority: { code: `${g.authority}` }, registryNo: { code: `${g.registryNo}` } }));
  if (key === "signatory") return fragment(msg("kyb.kybGiven.2", { signatory: { code: `${g.signatory}` }, title: { code: g.title ? `${g.title}` : "" } }));
  return fragment(msg("kyb.kybGiven.3", { iban: { code: `${g.iban}` }, bank: { code: g.bank ? `${g.bank}` : "" } }));
}

/**
 * A check Sila's rules couldn't make, made by Sila's reviewer before verifying: the registration with the registry, the
 * signatory against the registry extract, the account with the bank. `who`: the reviewer's name, or "Sila's reviewer".
 */
export function kybByHand(o: Org, key: KybKey, who: Bi): Bi {
  const given = kybGiven(o, key);
  const how = key === "registry" ? b("with the registry", "по реестру") : key === "signatory" ? b("against the registry extract", "по выписке из реестра") : b("with the bank", "в банке");
  return fragment(msg("kyb.kybByHand.1", { given: { text: given }, how: { text: how }, who: { text: who } }));
}

export const ALERT_KIND: Record<KybAlert["kind"], Bi> = {
  registry: b("Registry change", "Изменение в реестре"),
  bank: b("New bank account", "Новый банковский счет"),
  signer: b("New signer", "Новый подписант"),
  sanctions: b("Sanctions screening", "Проверка по санкционным спискам"),
};

/** The lists every company is screened against each morning. */
/**
 * The sanctions lists Sila screens against here: Russia's own only, as only they bear on an import into Russia (the
 * owner, 6 December, RC-10: «нам единственные санкции которые важны это рф»). Rosfinmonitoring's list of organisations
 * and individuals involved in extremist activity or terrorism (115-ФЗ ст. 6 п. 2.1); the UN Security Council's
 * consolidated list, which Russia applies as its own (115-ФЗ ст. 7.5 п. 6); and the companies under Russia's special
 * economic measures (Указ № 252, постановление Правительства № 851). A match is a flag for Sila's reviewer; it holds
 * nothing. The EU, US and UK lists Sila can read aren't Russia's law. The server screens against these and no others
 * (server/src/screening); the interdepartmental commission's freezing decisions (115-ФЗ ст. 7.4) reach only those who
 * report under 115-ФЗ, through Rosfinmonitoring's personal account.
 */
let SCREENED: readonly SanctionMatch["list"][] = ["rfm", "un", "pp851"];
export const screenedLists = (): readonly SanctionMatch["list"][] => SCREENED;
/** A test of the screening mechanism screens against lists of its own. */
export function screenAgainstLists(ids: readonly SanctionMatch["list"][]) { SCREENED = ids; }
/** Why nothing is screened: no list connected, or none read yet where the server screens. */
export const NOT_CONNECTED = b("Not screened: Sila hasn't read the sanctions lists yet", "Не проверено: Sila еще не получила санкционные перечни");
/** What stands where a company has no screening: that it hasn't run yet (`yet`), or that no list is connected to run it on. */
export const notScreened = (yet: Bi): Bi => (SCREENED.length ? yet : NOT_CONNECTED);
/** The lists by name: "the UN Security Council list and the EU sanctions list". */
function listNames(ids: readonly SanctionMatch["list"][]): Bi {
  const join = (xs: string[], and: string, sep: string) => (xs.length < 2 ? xs[0] ?? "" : `${xs.slice(0, -1).join(sep)}${and}${xs[xs.length - 1]}`);
  return { en: join(ids.map((id) => SANCTION_LIST[id].en), " and the ", ", the "), ru: join(ids.map((id) => ruOf(SANCTION_LIST[id])), " и ", ", ") };
}

/** Each sanctions list Sila screens against, by name. */
/** Closer matches first: more words the same, then more words matched, then fewer left over (an order, never a number shown). */
export const closerMatch = (a: SanctionMatch, b: SanctionMatch) => {
  const same = (m: SanctionMatch) => (m.words ?? []).filter((w) => w.how === "same").length;
  const left = (m: SanctionMatch) => (m.unmatched?.ours.length ?? 0) + (m.unmatched?.listed.length ?? 0);
  return same(b) - same(a) || (b.words?.length ?? 0) - (a.words?.length ?? 0) || left(a) - left(b);
};
export const SANCTION_LIST: Record<SanctionMatch["list"], Bi> = {
  rfm: b("Rosfinmonitoring's list of extremists and terrorists", "Перечень террористов и экстремистов Росфинмониторинга"),
  un: b("UN Security Council list", "Список Совета Безопасности ООН"),
  pp851: b("Special economic measures list (Resolution No. 851)", "Перечень лиц под специальными экономическими мерами (ПП № 851)"),
  eu: b("EU sanctions list", "Санкционный список ЕС"),
  ofac: b("US SDN list", "Список SDN США"),
  uk: b("UK Sanctions List", "Санкционный список Великобритании"),
  us: b("US Consolidated Screening List", "Сводный проверочный список США"),
};

/** The US export-control and investment lists on the Consolidated Screening List, by the code Sila keeps for each. */
const US_LIST: Record<string, Bi> = {
  EL: b("Entity List", "Entity List"),
  MEU: b("Military End-User List", "Military End-User List"),
  UVL: b("Unverified List", "Unverified List"),
  DPL: b("Denied Persons List", "Denied Persons List"),
  CMIC: b("Chinese Military-Industrial Complex Companies List", "Список компаний военно-промышленного комплекса Китая"),
  SSI: b("Sectoral Sanctions Identifications List", "Список секторальных санкций (SSI)"),
};

/**
 * A possible match only on the US export-control and investment lists (the Commerce Department's Entity List, the
 * Treasury's CMIC list and the like). They govern US-origin goods and US persons; they don't bar a Russian company from
 * buying from the party, so a confirmed match raises its risk and stays on its record, and suspends nothing. A match on
 * the UN, EU, UK or SDN lists is a sanctions match.
 */
export const usListsOnly = (a: KybAlert) => a.kind === "sanctions" && !!a.matches?.length && a.matches.every((m) => m.list === "us");

/** Which US lists an alert's matches are on, by name: "Entity List and CMIC list". */
export function usListsOf(a: KybAlert): Bi {
  const codes = [...new Set((a.matches ?? []).filter((m) => m.list === "us").map((m) => m.programs?.[0] ?? /^US-([A-Z-]+?)-/.exec(m.ref)?.[1] ?? ""))].filter(Boolean);
  const names = codes.map((c) => US_LIST[c] ?? b(c));
  const join = (xs: string[], and: string) => (xs.length < 2 ? xs[0] ?? "" : `${listIn(xs.slice(0, -1), "en", { and: false })}${and}${xs[xs.length - 1]}`);
  return names.length ? { en: `the US ${join(names.map((n) => n.en), " and the ")}`, ru: `американские списки: ${join(names.map((n) => ruOf(n)), " и ")}` } : SANCTION_LIST.us;
}

/** The lists an alert's matches are on, by name: the US ones as they are called, any others as "the UN Security Council list and …". */
export const listsOf = (a: KybAlert): Bi => (usListsOnly(a) ? usListsOf(a) : listNames([...new Set((a.matches ?? []).map((m) => m.list))]));

/**
 * The lists a company was screened against and when: what the server last checked (the real product), or the
 * morning's run (the demo). Undefined when it hasn't been screened yet, or no list is connected (`screenedLists`).
 */
export function screenedOn(st: Pick<State, "screening">, o: Org, now: number): { at: string; lists: Bi } | undefined {
  if (!st.screening) return SCREENED.length ? { at: lastScreening(now), lists: listNames(SCREENED) } : undefined;
  const at = st.screening.orgs[o.id];
  const ls = st.screening.lists.filter((l) => l.published);
  if (!at || !ls.length) return undefined;
  return { at, lists: listNames(ls.map((l) => l.id)) };
}

/** When the parties were last screened: what the server last checked (the real product), or the morning's run (the demo); none while no list is connected. */
export function lastScreened(st: Pick<State, "screening">, now: number): string | undefined {
  if (st.screening) return st.screening.lists.map((l) => l.checked ?? "").sort().pop() || undefined;
  return SCREENED.length ? lastScreening(now) : undefined;
}

/**
 * Where a company stands. `verified`: Sila's reviewer verified it. `hold`: Sila suspended it. `review`: it gave what
 * verifies it, and Sila's reviewer is deciding.
 * `none`: not verified, nothing given yet. `refused`: Sila's reviewer rejected it, with why.
 */
export type KybStatus = "verified" | "hold" | "review" | "none" | "refused";

/**
 * Where a company stands. Only Sila suspending it holds it (a match its reviewer confirmed, or another reason): a
 * possible match on a sanctions list is for Sila's reviewer alone, who decides it with the company's application before
 * it is verified, and on its own after; nobody else sees it, and nothing waits on it (the owner, 3 November).
 */
/** What verifying gives a supplier that nothing requires to verify (engine.ts verifyAsk "offered"). */
export const verifyOfferWords = b(
  "Optional: once Sila verifies your company, your buyers see your documents as from a verified company.", "Необязательно: после проверки вашей компании Sila ваши покупатели видят ваши документы как документы проверенной компании.");

export function kybStatus(o?: Org): KybStatus {
  if (!o) return "none";
  if (o.suspended) return "hold";
  // rejected by Sila's reviewer (a refusal from before the reviewer decided every application goes back to them)
  if (o.kyb?.refused?.by) return "refused";
  // (a Russian company is verified only with its taxpayer number (INN) on its account: audit 3 US-05)
  const inn = !isHome(o.country) || !!o.ids?.customsCode?.trim();
  if (!o.kyb) return o.verified === "verified" ? (inn ? "verified" : "review") : "none";
  const states = KYB_KEYS.map((k) => o.kyb!.checks[k].state);
  if (o.kyb.since) return inn ? "verified" : "review";
  return o.kyb.given || states.some((x) => x !== "missing") ? "review" : "none";
}

export const KYB_STATUS: Record<KybStatus, Bi> = {
  verified: b("Verified", "Проверена"),
  hold: b("Suspended", "Приостановлена"),
  review: b("Being verified", "Проверяется"),
  none: b("Not verified", "Не проверена"),
  refused: b("Couldn't be verified", "Не удалось проверить"),
};
export const kybTone = (s: KybStatus) => (s === "verified" ? "ok" : s === "hold" || s === "refused" ? "bad" : s === "review" ? "warn" : "neutral") as "ok" | "bad" | "warn" | "neutral";

/** The open alerts Sila's reviewer hasn't decided yet, most recent first. */
export const openAlerts = (o?: Org) => alertsOf(o).filter((a) => a.state === "open").sort((x, y) => y.at.localeCompare(x.at));
/** Everything monitoring found on a company: on its foreign company checks, or on the company itself. */
export const alertsOf = (o?: Org): KybAlert[] => [...(o?.kyb?.alerts ?? []), ...(o?.alerts ?? [])];

/** Screening runs every day at 06:00 Russia time: the last run before `now`. */
export function lastScreening(now: number) {
  const d = new Date(now);
  d.setUTCHours(3, 0, 0, 0);
  if (d.getTime() > now) d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString();
}

/**
 * The accounts Sila verified for a supplier, each against its bank's letter: the one it gave to be verified, and those it
 * added since. Payments on a file are checked against the one it named for that file, or else against these.
 */
export function verifiedAccounts(o?: Org): { iban: string; bank?: string; letter?: string }[] {
  const k = o?.kyb, g = k?.given;
  return [...(g?.iban && k?.checks.bank.state === "ok" ? [{ iban: g.iban, bank: g.bank, letter: g.letter }] : []),
    ...(k?.accounts ?? []).filter((x) => x.check.state === "ok").map((x) => ({ iban: x.iban, bank: x.bank, letter: x.letter }))];
}
/** An account number as Sila compares it: no spaces or dashes, upper case. */
export const plainAccount = (x?: string) => (x ?? "").replace(/[\s-]/g, "").toUpperCase();

/** Monitoring covers foreign companies on Sila: exporters, whether they signed up or answer by link. */
export const monitored = (o: Org) => !!o.kyb;

/** The checks of a foreign company Sila hasn't checked yet (a supplier the importer just added); its account, if it gives one. */
export const UNCHECKED = (): Record<KybKey, { state: "missing"; source: Bi }> => ({
  registry: { state: "missing", source: b("Not checked yet", "Еще не проверено") },
  signatory: { state: "missing", source: b("Not checked yet", "Еще не проверено") },
  bank: { state: "missing", source: b("Not given yet", "Еще не указано") },
});

/** A company title can go to or come from: verified by Sila, and not suspended. */
export const eblReady = (st: Pick<State, "orgs">, org: string) => { const o = st.orgs[org]; return o?.verified === "verified" && kybStatus(o) !== "hold"; };

/**
 * What the reader read off a company's registry extract, laid over the verification form's fields: only those it stated,
 * for the company to check against the document (the same reading the company's papers get; manual run 4, M45).
 */
export function extractFields(read: { number?: string; date?: string; issuingBody?: string } | undefined): Partial<{ registryNo: string; authority: string; issued: string }> {
  const got = { registryNo: read?.number?.trim(), authority: read?.issuingBody?.trim(), issued: read?.date?.slice(0, 10) };
  return Object.fromEntries(Object.entries(got).filter(([, v]) => !!v));
}

/**
 * The company's own verification, turned down by Sila's reviewer and not given again yet: the latest refusal (a person's
 * power-of-attorney check aside). Once it uploads a paper again, a new review opens (actions.ts attachToVerification).
 */
export function turnedDown(st: Pick<State, "verifications">, o: Pick<Org, "id" | "verified">): Verification | undefined {
  if (o.verified !== "unverified") return undefined;
  return st.verifications.filter((v) => v.org === o.id && !v.person && v.state === "rejected").sort((a, c) => (c.decidedAt ?? "").localeCompare(a.decidedAt ?? ""))[0];
}

/**
 * Where a company's own verification stands, the same on every page that says it (the banner on its own pages, its
 * papers' card, the card it sees until it is verified): being checked, or turned down with the reviewer's reason and
 * what to do (audit A6, 9 November: the papers still read "Verification pending" after a refusal).
 */
export function verifyingWords(st: Pick<State, "verifications">, o: Pick<Org, "id" | "verified" | "country">): { title: Bi; banner: Bi; todo?: Bi; why?: Bi[] } {
  const t = turnedDown(st, o);
  // (how long a check usually takes, as Sila's reviewers work: the owner, audit 3 A1)
  if (!t) return { title: b("Verification pending", "Проверка ожидается"), banner: b("Sila is verifying your company: it usually takes up to 1 working day. You work on shipments once it is verified.", "Sila проверяет вашу компанию: обычно это занимает до 1 рабочего дня. Вы сможете работать с поставками после проверки.") };
  const why = t.reasons?.length ? t.reasons : t.note?.trim() ? [b(t.note.trim())] : undefined;
  // (the reviewer's reason, and the paper it turned down by its row, never a taxpayer number it didn't question: the INN
  // is named only where its row is the one turned down; audit 3 US-05)
  const rows = t.evidence.filter((e) => e.ok === false).map((e) => e.label);
  const todo = msg("kyb.verifyingWords.rows", { rows: rows.length ? { list: rows.map((r) => ({ text: r })) } : { list: [] } });
  const reason = msg("kyb.verifyingWords.why", { why: { list: (why ?? []).map((w) => ({ text: { en: w.en.trim().replace(/\.$/, ""), ...(w.ru ? { ru: w.ru.trim().replace(/\.$/, "") } : {}) } })), join: "semi" } });
  return { title: b("Sila couldn't verify your company", "Sila не удалось проверить вашу компанию"),
    // (what to do, said once on the papers' card under its title; the banner on every page says it with the subject: audit
    // R2-31. A corrected taxpayer number goes back to the reviewer too: actions.ts setCustomsCode, R2-30)
    banner: renderBi(msg("plan.two", { a: { msg: reason }, b: { msg: todo } })), todo: renderBi(todo),
    ...(why ? { why } : {}) };
}
