import { ruOf } from "../i18n";
import { msg, fragment } from "./msg";
import type { Bi } from "../i18n";
import type { KybAlert, KybKey, Org, SanctionMatch, State, Verification } from "./types";

const b = (en: string, ar: string, ru?: string): Bi => ({ en, ar, ru });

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
  registry: b("Company registry", "السجل التجاري", "Реестр компаний"),
  signatory: b("Signatory", "المفوض بالتوقيع", "Подписант"),
  bank: b("Bank account", "الحساب المصرفي", "Банковский счет"),
};

/** What a foreign supplier gave for one check: its registry and number, its signatory, its account. */
export function kybGiven(o: Org, key: KybKey): Bi {
  const g = o.kyb?.given;
  if (!g) return b("", "");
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
  const how = key === "registry" ? b("with the registry", "لدى السجل", "по реестру") : key === "signatory" ? b("against the registry extract", "مقابل مستخرج السجل", "по выписке из реестра") : b("with the bank", "لدى البنك", "в банке");
  return fragment(msg("kyb.kybByHand.1", { given: { text: given }, how: { text: how }, who: { text: who } }));
}

export const ALERT_KIND: Record<KybAlert["kind"], Bi> = {
  registry: b("Registry change", "تغيير في السجل", "Изменение в реестре"),
  bank: b("New bank account", "حساب مصرفي جديد", "Новый банковский счет"),
  signer: b("New signer", "مفوض جديد بالتوقيع", "Новый подписант"),
  sanctions: b("Sanctions screening", "فحص قوائم العقوبات", "Проверка по санкционным спискам"),
};

/** The lists every company is screened against each morning. */
export const LISTS = b("UN, EU, US and UK sanctions and restricted-party lists", "قوائم العقوبات والجهات المقيّدة للأمم المتحدة والاتحاد الأوروبي والولايات المتحدة والمملكة المتحدة", "Санкционные списки и списки лиц с ограничениями ООН, ЕС, США и Великобритании");

/** Each sanctions list Sila screens against, by name. */
/** Closer matches first: more words the same, then more words matched, then fewer left over (an order, never a number shown). */
export const closerMatch = (a: SanctionMatch, b: SanctionMatch) => {
  const same = (m: SanctionMatch) => (m.words ?? []).filter((w) => w.how === "same").length;
  const left = (m: SanctionMatch) => (m.unmatched?.ours.length ?? 0) + (m.unmatched?.listed.length ?? 0);
  return same(b) - same(a) || (b.words?.length ?? 0) - (a.words?.length ?? 0) || left(a) - left(b);
};
export const SANCTION_LIST: Record<SanctionMatch["list"], Bi> = {
  un: b("UN Security Council list", "قائمة مجلس الأمن", "Список Совета Безопасности ООН"),
  eu: b("EU sanctions list", "قائمة عقوبات الاتحاد الأوروبي", "Санкционный список ЕС"),
  ofac: b("US SDN list", "قائمة SDN الأمريكية", "Список SDN США"),
  uk: b("UK Sanctions List", "قائمة العقوبات البريطانية", "Санкционный список Великобритании"),
  us: b("US Consolidated Screening List", "القائمة الأمريكية الموحدة للفحص", "Сводный проверочный список США"),
};

/** The US export-control and investment lists on the Consolidated Screening List, by the code Sila keeps for each. */
const US_LIST: Record<string, Bi> = {
  EL: b("Entity List", "قائمة الكيانات", "Entity List"),
  MEU: b("Military End-User List", "قائمة المستخدمين النهائيين العسكريين", "Military End-User List"),
  UVL: b("Unverified List", "القائمة غير المتحقق منها", "Unverified List"),
  DPL: b("Denied Persons List", "قائمة الأشخاص المحرومين", "Denied Persons List"),
  CMIC: b("Chinese Military-Industrial Complex Companies List", "قائمة شركات المجمع الصناعي العسكري الصيني", "Список компаний военно-промышленного комплекса Китая"),
  SSI: b("Sectoral Sanctions Identifications List", "قائمة العقوبات القطاعية", "Список секторальных санкций (SSI)"),
};

/**
 * A possible match only on the US export-control and investment lists (the Commerce Department's Entity List, the
 * Treasury's CMIC list and the like). They govern US-origin goods and US persons; they don't bar a Kuwaiti company from
 * buying from the party, so a confirmed match raises its risk and stays on its record, and suspends nothing. A match on
 * the UN, EU, UK or SDN lists is a sanctions match.
 */
export const usListsOnly = (a: KybAlert) => a.kind === "sanctions" && !!a.matches?.length && a.matches.every((m) => m.list === "us");

/** Which US lists an alert's matches are on, by name: "Entity List and CMIC list". */
export function usListsOf(a: KybAlert): Bi {
  const codes = [...new Set((a.matches ?? []).filter((m) => m.list === "us").map((m) => m.programs?.[0] ?? /^US-([A-Z-]+?)-/.exec(m.ref)?.[1] ?? ""))].filter(Boolean);
  const names = codes.map((c) => US_LIST[c] ?? b(c, c));
  const join = (xs: string[], and: string) => (xs.length < 2 ? xs[0] ?? "" : `${xs.slice(0, -1).join(and === " و" ? "، " : ", ")}${and}${xs[xs.length - 1]}`);
  return names.length ? { en: `the US ${join(names.map((n) => n.en), " and the ")}`, ar: join(names.map((n) => `${n.ar} الأمريكية`), " و"), ru: `американские списки: ${join(names.map((n) => ruOf(n)), " и ")}` } : SANCTION_LIST.us;
}

/**
 * The lists a company was screened against and when: what the server last checked (the real product), or the
 * morning's run (the demo). Undefined when it hasn't been screened yet.
 */
export function screenedOn(st: Pick<State, "screening">, o: Org, now: number): { at: string; lists: Bi } | undefined {
  if (!st.screening) return { at: lastScreening(now), lists: LISTS };
  const at = st.screening.orgs[o.id];
  const ls = st.screening.lists.filter((l) => l.published);
  if (!at || !ls.length) return undefined;
  const join = (xs: string[], and: string, sep: string) => (xs.length < 2 ? xs[0] : `${xs.slice(0, -1).join(sep)}${and}${xs[xs.length - 1]}`);
  return { at, lists: { en: join(ls.map((l) => SANCTION_LIST[l.id].en), " and the ", ", the "), ar: join(ls.map((l) => SANCTION_LIST[l.id].ar), " و", "، "), ru: join(ls.map((l) => ruOf(SANCTION_LIST[l.id])), " и ", ", ") } };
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
  "Optional: once Sila verifies your company, your buyers see your documents as from a verified company.",
  "اختياري: بعد أن توثّق صلة شركتكم، يرى مشتروكم مستنداتكم صادرة عن شركة موثّقة.", "Необязательно: после проверки вашей компании Sila ваши покупатели видят ваши документы как документы проверенной компании.");

export function kybStatus(o?: Org): KybStatus {
  if (!o) return "none";
  if (o.suspended) return "hold";
  // rejected by Sila's reviewer (a refusal from before the reviewer decided every application goes back to them)
  if (o.kyb?.refused?.by) return "refused";
  if (!o.kyb) return o.verified === "verified" ? "verified" : "none";
  const states = KYB_KEYS.map((k) => o.kyb!.checks[k].state);
  if (o.kyb.since) return "verified";
  return o.kyb.given || states.some((x) => x !== "missing") ? "review" : "none";
}

export const KYB_STATUS: Record<KybStatus, Bi> = {
  verified: b("Verified", "موثّقة", "Проверена"),
  hold: b("Suspended", "معلّقة", "Приостановлено"),
  review: b("Being verified", "قيد التوثيق", "Проверяется"),
  none: b("Not verified", "غير موثّقة", "Не проверена"),
  refused: b("Couldn't be verified", "تعذّر توثيقها", "Не удалось проверить"),
};
export const kybTone = (s: KybStatus) => (s === "verified" ? "ok" : s === "hold" || s === "refused" ? "bad" : s === "review" ? "warn" : "neutral") as "ok" | "bad" | "warn" | "neutral";

/** The open alerts Sila's reviewer hasn't decided yet, most recent first. */
export const openAlerts = (o?: Org) => alertsOf(o).filter((a) => a.state === "open").sort((x, y) => y.at.localeCompare(x.at));
/** Everything monitoring found on a company: on its foreign company checks, or on the company itself. */
export const alertsOf = (o?: Org): KybAlert[] => [...(o?.kyb?.alerts ?? []), ...(o?.alerts ?? [])];

/** Screening runs every day at 06:00 Kuwait time: the last run before `now`. */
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
  registry: { state: "missing", source: b("Not checked yet", "لم يُتحقق بعد", "Еще не проверено") },
  signatory: { state: "missing", source: b("Not checked yet", "لم يُتحقق بعد", "Еще не проверено") },
  bank: { state: "missing", source: b("Not given yet", "لم يُقدَّم بعد", "Еще не указано") },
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
 * licence check aside). Once it uploads a paper again, a new review opens (actions.ts attachToVerification).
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
export function verifyingWords(st: Pick<State, "verifications">, o: Pick<Org, "id" | "verified">): { title: Bi; banner: Bi; why?: Bi[] } {
  const t = turnedDown(st, o);
  if (!t) return { title: b("Verification pending", "التوثيق قيد المراجعة", "Проверка ожидается"), banner: b("Sila is verifying your company. You work on shipments once it is verified.", "تتحقق صلة من شركتكم. تعملون على الشحنات بعد توثيقها.", "Sila проверяет вашу компанию. Вы сможете работать с поставками после проверки.") };
  const why = t.reasons?.length ? t.reasons : t.note?.trim() ? [b(t.note.trim(), t.note.trim())] : undefined;
  return { title: b("Sila couldn't verify your company", "لم تتمكن صلة من توثيق شركتكم", "Sila не удалось проверить вашу компанию"),
    banner: b("Sila couldn't verify your company. Upload the corrected paper on its row: Sila checks the company again.", "لم تتمكن صلة من توثيق شركتكم. ارفعوا الورقة المصحّحة في سطرها، فتراجع صلة الشركة مجدداً.", "Sila не удалось проверить вашу компанию. Загрузите исправленный документ в его строке: Sila снова проверит компанию."),
    ...(why ? { why } : {}) };
}
