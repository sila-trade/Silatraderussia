import { msg, renderBi, fragment } from "./msg";
import { nameWords } from "./legal-forms";
import { homeDay } from "../format";
import { isHome } from "./home";
import { type Bi, inLangOf, owns, ruOf, listIn } from "../i18n";
import { DOC } from "./catalog";
import { validInn, validOgrn } from "./parties";
import { checked as ddChecked, DD_NAME, givenProblems, paperNote, riskOf } from "./diligence";
import { alertsOf, kybByHand, kybKeysOf, KYB_NAME, NOT_CONNECTED, screenedLists, screenedOn, usListsOnly } from "./kyb";
import type { DocType, Org, SanctionMatch, Severity, State, Verification } from "./types";

const b = (en: string, ru?: string): Bi => ({ en, ru });

// Sila's checks on an application to be verified, for Sila's reviewer, who decides it: a Russian company's
// registration (the papers it uploaded against what it registered, whether another company on Sila holds the same
// numbers, the sanctions screening, the due diligence) or a foreign supplier's (the checklist it gave, read by the
// rules, the screening and the due diligence). Each line passed, found something, with how much it weighs (high: it
// can't be right as given; medium: it needs a look), is for the reviewer to check by hand, or is still coming in.
// Nothing here decides: every application waits for the reviewer. A Russian company's papers can't be checked with
// their issuers (the Ministry of Industry and Trade's commercial registry has no public lookup, the FCS's list of authorised signatories is inside its
// e-services, the Chamber has neither): a paper that agrees with the registration and its own file is still the
// reviewer's to check by hand, never a pass.

export type ReviewState = "pass" | "issue" | "manual" | "waiting";
/** `matches`: a sanctions line's possible matches, for the reviewer to compare */
/** `byHand`: a paper Sila can't check with its issuer, for the reviewer to (with who did and when, once done) */
export type ReviewCheck = { key: string; label: Bi; state: ReviewState; severity?: Severity; note: Bi; doc?: string; matches?: SanctionMatch[]; byHand?: { by?: string; at?: string } };

/** A number as written on a paper and as registered: the same, whatever the spaces, dashes and case, and whether or not
 * the register's label stands before it (the extract prints 1127847498221; a registrant types ОГРН 1127847498221). */
const norm = (x?: string) => (x ?? "").toUpperCase().replace(/^\s*(?:ОГРН(?:ИП)?|OGRN(?:IP)?|ИНН|INN|C\.?\s?R\.?|NO\.?|№)(?=[\s\-:#.№]*\d)/, "").replace(/[\s\-–./:#№]/g, "");
const sameNumber = (a?: string, c?: string) => !!norm(a) && norm(a) === norm(c);
/**
 * The company already on Sila under the numbers another registers with: its state registration (ОГРН), a brokerage's
 * register entry, a trading company's taxpayer number (ИНН). One company per number (129-ФЗ ст. 5; ТК ЕАЭС ст. 402):
 * a second registration under it makes no company (registerCompany), and the reviewer sees it (registrationLines).
 */
export function twinOn(st: Pick<State, "orgs">, kind: Org["kind"], ids: Pick<Org["ids"], "cr" | "customsCode" | "brokerLicence">, except?: string): { org: Org; by: "cr" | "licence" | "inn" } | undefined {
  const others = Object.values(st.orgs).filter((x) => x.id !== except && x.member && !x.removed);
  const find = (pick: (x: Org) => string | undefined, mine?: string) => (mine ? others.find((x) => sameNumber(pick(x), mine)) : undefined);
  const cr = find((x) => x.ids?.cr, ids.cr);
  if (cr) return { org: cr, by: "cr" };
  const lic = kind === "broker" ? find((x) => x.ids?.brokerLicence, ids.brokerLicence) : undefined;
  if (lic) return { org: lic, by: "licence" };
  // (a trading company's ИНН is its own as much as its ОГРН is: RA2, a second company by the same ИНН)
  const inn = kind === "trading" ? find((x) => (x.kind === "trading" ? x.ids?.customsCode : undefined), ids.customsCode) : undefined;
  return inn ? { org: inn, by: "inn" } : undefined;
}
const pass = (key: string, label: Bi, note: Bi, doc?: string): ReviewCheck => ({ key, label, state: "pass", note, ...(doc ? { doc } : {}) });
const issue = (key: string, label: Bi, severity: Severity, note: Bi, doc?: string): ReviewCheck => ({ key, label, state: "issue", severity, note, ...(doc ? { doc } : {}) });
const waiting = (key: string, label: Bi, note: Bi, doc?: string): ReviewCheck => ({ key, label, state: "waiting", note, ...(doc ? { doc } : {}) });
const manual = (key: string, label: Bi, note: Bi, doc?: string): ReviewCheck => ({ key, label, state: "manual", note, ...(doc ? { doc } : {}) });
/** Who issues each Russian company paper, as the sentences name them after "у" (genitive): Sila can't ask any of them,
 * so the reviewer checks the paper with them. A signatory's authority is the company's own act: its head as the USRLE
 * names them (Federal Law No. 129-ФЗ, art. 5 п. 1 "л"), or a power of attorney it gave. */
const ISSUER: Partial<Record<DocType, Bi>> = {
  CR: b("the Federal Tax Service (USRLE)", "ФНС России (ЕГРЮЛ)"),
  CBL: b("the Federal Customs Service (register of customs representatives)", "ФТС России (реестр таможенных представителей)"),
  SIG: b("the company itself (its head as the USRLE names them, or the power of attorney it gave)", "самой организации (руководитель по ЕГРЮЛ или выданная ею доверенность)"),
};

/** The registrations Sila reviews line by line: a Russian trading company's or customs representative's own (not a person's licence, not a foreign supplier). */
export const reviewed = (st: Pick<State, "orgs">, v: Verification) => {
  const o = st.orgs[v.org];
  return !v.person && !!o && isHome(o.country) && (o.kind === "broker" || o.kind === "trading");
};
/** A foreign supplier's application: the checklist it gave, checked by the rules. */
export const supplierApplication = (st: Pick<State, "orgs">, v: Verification) => !v.person && !!st.orgs[v.org]?.kyb;

/** Every line of an application's checks: a Russian company's registration or a foreign supplier's checklist. */
export function reviewOf(st: State, v: Verification, today = new Date().toISOString()): ReviewCheck[] {
  const o = st.orgs[v.org];
  if (!o || v.person) return [];
  if (o.kyb) return supplierLines(st, o, Date.parse(today), v);
  if (!reviewed(st, v)) return [];
  return [...registrationLines(st, o, today, v), sanctionsLine(st, o, v, Date.parse(today)), ...diligenceLines(o)];
}

/** A Russian company's papers against what it registered, its authorised signatory, and whether it is on Sila already. */
function registrationLines(st: State, o: Org, today: string, v?: Verification): ReviewCheck[] {
  const out: ReviewCheck[] = [];
  const paper = (type: DocType) => st.papers.find((p) => p.org === o.id && p.type === type);
  const papers = o.dd?.checks.find((c) => c.key === "papers");
  const read = new Set(papers?.read ?? []), scans = new Set(papers?.scans ?? []);

  // a paper against what the company registered: uploaded (the number typed at registration is no paper), the company's
  // own file, its number the one given and printed in its text, in date
  const papered = (type: DocType, registered: string | undefined, key: string) => {
    const found = paper(type), name = DOC[type].name;
    const p = found && st.docs[found.doc]?.file ? found : undefined;
    if (!p) return out.push(waiting(key, name, registered ? fragment(msg("review.registrationLines.1", { registered: { code: `${registered}` } })) : b("Not uploaded yet", "Еще не загружено")));
    // every paper uploaded is the reviewer's to check with its issuer, whatever else Sila found on it: done, it says who
    // and when beside what was found
    const who = ISSUER[type] ?? b("its issuer", "выдавшего его органа"), done = v?.handChecked?.[key];
    const by = done ? st.people[done.by]?.name ?? b("Sila's reviewer", "Проверяющий Sila") : undefined;
    const checkedNote = done && by ? renderBi(msg("review.registrationLines.2", { who: { text: who }, by: { text: by }, at: { date: done.at } })) : undefined;
    const found_ = (line: ReviewCheck): number => out.push({ ...line, ...(checkedNote && line.state === "issue" ? { note: fragment(msg("bank.collectionStepsWords.2", { dishonoured: { text: line.note }, acts: { text: checkedNote } })) } : {}), byHand: done ?? {} });
    // what the files Sila holds say about it: one Sila made itself, or another company gave first (unless the reviewer
    // found that not relevant)
    const file = papers && !(papers.review && !papers.review.relevant) ? papers.items?.find((i) => i.paper === type && (i.finding === "made" || i.finding === "copied")) : undefined;
    if (file?.finding) return found_(issue(key, name, "high", paperNote(file.finding), p.doc));
    if (registered && !sameNumber(p.number, registered))
      return found_(issue(key, name, "high", renderBi(msg("review.registrationLines.4", { number: { code: `${p.number}` }, registered: { code: `${registered}` } })), p.doc));
    if (p.validUntil && homeDay(p.validUntil) < homeDay(today))
      return found_(issue(key, name, "high", renderBi(msg("review.registrationLines.5", { validUntil: { date: p.validUntil } })), p.doc));
    // its number in the file's own text, as Sila read it: a scan carries none; a file whose text doesn't carry it is compared by eye
    if (papers && scans.has(p.doc)) return found_(issue(key, name, "medium", renderBi(msg("review.registrationLines.6", { number: { code: `${p.number}` } })), p.doc));
    if (papers && !read.has(p.doc)) return found_(issue(key, name, "medium", renderBi(msg("review.registrationLines.7", { number: { code: `${p.number}` } })), p.doc));
    // it agrees with itself and with the registration, which is all Sila can see: whether the issuer issued it is the
    // reviewer's to check
    const until = p.validUntil ? fragment(msg("review.registrationLines.8", { validUntil: { date: p.validUntil } })) : b("");
    if (done && checkedNote) return found_(pass(key, name, fragment(msg("review.registrationLines.9", { number: { code: `${p.number}` }, until: { text: until }, checkedNote: { text: checkedNote } })), p.doc));
    found_(manual(key, name, fragment(msg("review.registrationLines.10", { registered: { key: registered ? "yes" : "no" }, number: { code: `${p.number}` }, until: { text: until }, who: { text: who } })), p.doc));
  };
  papered("CR", o.ids.cr, "cr");
  if (o.kind === "broker") papered("CBL", o.ids.brokerLicence, "cbl");
  papered("SIG", undefined, "sig");

  // the numbers it registered with, by their check digits as the Federal Tax Service numbers them (parties.ts): one that
  // doesn't agree is mistyped, or no Russian company's
  {
    const given = ([["ОГРН", o.ids.cr, validOgrn], ["ИНН", o.ids.customsCode, validInn]] as const).filter(([, v]) => !!v?.trim());
    const bad = given.filter(([, v, ok]) => !ok(v!)), label = b("OGRN and INN", "ОГРН и ИНН");
    if (given.length) out.push(bad.length
      ? issue("ids", label, "high", renderBi(msg("review.registrationLines.idsBad", { numbers: { list: bad.map(([k, v]) => ({ code: `${k} ${v}` })) } })))
      : pass("ids", label, renderBi(msg("review.registrationLines.idsOk", { numbers: { list: given.map(([k, v]) => ({ code: `${k} ${v}` })) } }))));
  }

  // a brokerage: its licence is the one its authorised signatory holds (the paper itself is the row above)
  if (o.kind === "broker") {
    const lic = o.ids.brokerLicence, holder = Object.values(st.people).find((p) => p.org === o.id && !p.left && !!p.licence);
    const label = b("Authorised signatory", "Уполномоченное лицо");
    out.push(!lic
      ? issue("licence", label, "high", b("No register entry given", "Номер записи в реестре не указан"))
      : holder && sameNumber(holder.licence, lic)
        ? pass("licence", label, fragment(msg("review.registrationLines.11", { lic: { code: `${lic}` }, holder: { text: holder.name } })))
        : issue("licence", label, "high", fragment(msg("review.registrationLines.12", { lic: { code: `${lic}` } }))));
  }

  // the same registration or licence already on Sila, under another company
  const tw = twinOn(st, o.kind, o.ids, o.id);
  const dupCr = tw?.by === "cr" ? tw.org : undefined, dupLic = tw?.by === "licence" ? tw.org : undefined, dupInn = tw?.by === "inn" ? tw.org : undefined;
  const unique = b("Same number on Sila", "Совпадение номера в Sila");
  const named = sameNameOn(st, o);
  out.push(dupCr || dupLic || dupInn
    ? issue("unique", unique, "high", dupCr
      ? b(`Commercial registration ${o.ids.cr} is ${owns(dupCr.name.en)} on Sila`, `Регистрационный номер ${o.ids.cr} принадлежит в Sila компании ${ruOf(dupCr.name)}`)
      : dupLic ? renderBi(msg("review.registrationLines.14", { brokerLicence: { code: `${o.ids.brokerLicence}` }, dupLic: { text: dupLic.name, owns: true } }))
      : renderBi(msg("review.registrationLines.15", { inn: { code: `${o.ids.customsCode}` }, dup: { text: dupInn!.name, owns: true } })))
    : named ? sameNameLine(named)
    : pass("unique", unique, b("No other company on Sila holds its registration, taxpayer number, register entry or name", "Ни у одной другой компании в Sila нет ее регистрации, ИНН, записи в реестре или наименования")));
  return out;
}

/** A company's name without what varies between registrations of the same company: case, punctuation, legal form. */
export const nameKey = (name: string) => nameWords(name.replace(/&/g, " and ")).join("");
/** Another company on Sila (not removed) by the same name: the same company registered twice, or one passing as another. */
export function sameNameOn(st: Pick<State, "orgs">, o: Org): Org | undefined {
  const key = nameKey(o.name.en);
  return key ? Object.values(st.orgs).find((x) => x.id !== o.id && !x.removed && nameKey(x.name.en) === key) : undefined;
}
const sameNameLine = (x: Org): ReviewCheck => issue("unique", b("Same number on Sila", "Совпадение номера в Sila"), "high",
  fragment(msg("review.sameNameLine.1", { v: { text: x.name } })));

/**
 * The papers Sila's reviewer checks with their issuers before verifying, which Sila can't ask itself: a Russian company's
 * lines to check by hand, or, on any other application, each paper it uploaded. Each with who checked it and when, once done.
 */
export function handChecks(st: State, v: Verification): { key: string; label: Bi; doc?: string; done?: { by: string; at: string } }[] {
  if (v.person) return [];
  if (reviewed(st, v) || supplierApplication(st, v))
    return reviewOf(st, v).filter((c) => c.byHand).map((c) => ({ key: c.key, label: c.label, doc: c.doc, done: c.byHand?.at ? { by: c.byHand.by!, at: c.byHand.at } : undefined }));
  return v.evidence.filter((e) => e.ok === null && !!e.doc).map((e) => ({ key: e.label.en, label: e.label, doc: e.doc, done: v.handChecked?.[e.label.en] }));
}
/** What weighs high on an application: its checks', and, where they don't list it, another company by the same name. */
export function highOn(st: State, v: Verification, today?: string) {
  const o = st.orgs[v.org];
  const checked = reviewed(st, v) || supplierApplication(st, v);
  return reviewSummary(reviewOf(st, v, today)).high + (!checked && !v.person && o && sameNameOn(st, o) ? 1 : 0);
}

const SANCTIONS = b("Sanctions lists", "Санкционные списки");

/**
 * The sanctions screening of the company and the people who act for it (a supplier's signatory too): a possible match
 * weighs high until the reviewer compares it (a US export-control list only: medium, as it doesn't bar importing into
 * Russia); nothing found passes, with when.
 */
function sanctionsLine(st: State, o: Org, v: Verification | undefined, now: number): ReviewCheck {
  const hits = alertsOf(o).filter((a) => a.kind === "sanctions" && a.state !== "cleared");
  const hit = hits.find((a) => !usListsOnly(a)) ?? hits[0];
  if (hit) return { ...issue("sanctions", SANCTIONS, usListsOnly(hit) ? "medium" : "high", hit.state === "confirmed" ? fragment(msg("review.sanctionsLine.1", { text: { text: hit.text } })) : hit.text), ...(hit.matches?.length ? { matches: hit.matches } : {}) };
  // a registration's own line, from its screening: as an alert would weigh it (a US export-control list alone, medium)
  const line = v?.evidence.find((e) => e.label.en === SANCTIONS.en);
  if (line?.ok === false) {
    const us = !!line.matches?.length && line.matches.every((m) => m.list === "us");
    return { ...issue("sanctions", SANCTIONS, us ? "medium" : "high", line.note), ...(line.matches?.length ? { matches: line.matches } : {}) };
  }
  // the server's screening (the demo screens its own suppliers every morning; a registration waits for its own line)
  const on = st.screening || !v ? screenedOn(st, o, now) : undefined;
  if (line?.ok === true || on) return pass("sanctions", SANCTIONS, on
    ? renderBi(msg("review.sanctionsLine.2", { lists: { text: on.lists }, at: { date: on.at } }))
    : b("No match for the company or its people on the sanctions lists", "Нет совпадений компании или ее сотрудников с санкционными списками"));
  // (no list connected to screen on, or none read yet on the server: the reviewer's own look, never a wait for a
  // screening that won't run)
  if (!screenedLists().length || (st.screening && !st.screening.lists.length)) return manual("sanctions", SANCTIONS, NOT_CONNECTED);
  return waiting("sanctions", SANCTIONS, b("Screening runs within minutes", "Проверка проводится в течение нескольких минут"));
}

const DD = b("Due diligence", "Комплексная проверка");
/**
 * What the due diligence found, each on its own line with its weight (diligence.ts riskOf): politically exposed people,
 * the LEI register, ownership, the e-mail domain, the country and the bank account. The sanctions and the papers have
 * their own lines. Nothing found passes; a source that couldn't be read waits for its retry.
 */
function diligenceLines(o: Org): ReviewCheck[] {
  if (!ddChecked(o)) return [];
  const dd = o.dd;
  if (!dd) return [waiting("dd", DD, b("Runs within minutes", "Проводится в течение нескольких минут"))];
  const label = (on: string) => (on === "country" ? b("Country", "Страна") : on === "bank" ? KYB_NAME.bank : DD_NAME[on as keyof typeof DD_NAME]);
  const out: ReviewCheck[] = (riskOf(o)?.factors ?? []).filter((f) => f.on !== "lists" && f.on !== "papers").map((f, i) => issue(`dd-${f.on}-${i}`, label(f.on), f.risk, f.text));
  const failed = dd.checks.filter((c) => c.state === "failed");
  if (failed.length) {
    const names = (l: "en" | "ru") => listIn(failed.map((c) => inLangOf(DD_NAME[c.key], l)), l, { and: false });
    out.push(waiting("dd-retry", DD, b(`${names("en")} couldn't be read; tried again shortly`, `${names("ru")}: не удалось прочитать; повторная попытка в ближайшее время`)));
  }
  if (!out.length) out.push(pass("dd", DD, b("Nothing found on public office holders, the LEI register, ownership or the e-mail domain", "Ничего не найдено по публичным должностным лицам, реестру LEI, собственности и почтовому домену")));
  return out;
}

/**
 * A foreign supplier's application: the checklist it gave, each line as the rules read it (actions.ts kybByRules) and
 * what can't be so as given (diligence.ts givenProblems), its papers against the files Sila holds, the screening and the
 * due diligence.
 */
function supplierLines(st: State, o: Org, now: number, v?: Verification): ReviewCheck[] {
  const k = o.kyb!, out: ReviewCheck[] = [], given = givenProblems(o);
  const doc = { registry: k.given?.extract, signatory: k.given?.extract, bank: k.given?.letter } as const;
  for (const key of kybKeysOf(o)) {
    const c = k.checks[key], label = KYB_NAME[key], wrong = key === "registry" ? given.registry : key === "bank" ? given.bank : undefined;
    // given, and not made by the rules (yet): the reviewer's to check with its issuer before verifying, as any other
    // application's papers; done, it says who and when
    const done = v?.handChecked?.[key], by = done ? st.people[done.by]?.name ?? b("Sila's reviewer", "Проверяющий Sila") : undefined;
    // (a paper given is the reviewer's to check with its issuer whatever the rules found on it, as a Russian company's
    // papers are (registrationLines papered): one standard per paper, audit R2-63; what the rules found is its note)
    const paper = !!doc[key] && !!k.given;
    if (wrong) out.push(issue(key, label, "high", wrong, doc[key]));
    else if (c.state === "ok" && paper && done && by) out.push({ ...pass(key, label, fragment(msg("review.supplierLines.1", { t: { text: kybByHand(o, key, by) }, at: { date: done.at } })), doc[key]), byHand: done });
    else if (c.state === "ok" && paper) out.push({ ...manual(key, label, c.source, doc[key]), byHand: {} });
    else if (c.state === "ok") out.push(pass(key, label, c.source, doc[key]));
    else if (c.state === "suspended") out.push(issue(key, label, "high", c.source, doc[key]));
    else if (c.severity) out.push(issue(key, label, c.severity, c.source, doc[key]));
    else if (c.state === "pending" && k.given && done && by) { const t = kybByHand(o, key, by); out.push({ ...pass(key, label, fragment(msg("review.supplierLines.1", { t: { text: t }, at: { date: done.at } })), doc[key]), byHand: done }); }
    else if (c.state === "pending" && k.given) out.push({ ...manual(key, label, c.source, doc[key]), byHand: {} });
    else out.push(waiting(key, label, c.source, doc[key]));
  }
  // its papers (the extract and the bank's letter) against the files Sila holds
  const papers = o.dd?.checks.find((c) => c.key === "papers");
  if (papers && !(papers.review && !papers.review.relevant)) for (const it of papers.items ?? []) if (it.finding && it.paper) {
    const bare = (x: string) => x.replace(/\s*\([^)]*\)/g, ""), n = DOC[it.paper]?.name ?? b(it.paper), name = b(bare(n.en), bare(ruOf(n)));
    out.push(issue(`paper-${it.paper}-${it.finding}`, b("Company papers", "Документы компании"), it.finding === "old" ? "medium" : "high",
      fragment(msg("check.place.same", { doc: { text: name }, here: { text: paperNote(it.finding), noun: true } })), it.paper === "EXTRACT" ? k.given?.extract : it.paper === "BANKREF" ? k.given?.letter : undefined));
  }
  out.push(sanctionsLine(st, o, undefined, now));
  for (const x of diligenceLines(o)) if (!out.some((y) => y.note.en === x.note.en)) out.push(x);
  return out;
}

/** What the reviewer reads first: how many weigh high, medium, passed, and what is still coming in. */
export function reviewSummary(checks: ReviewCheck[]) {
  return {
    high: checks.filter((c) => c.state === "issue" && c.severity === "high").length,
    medium: checks.filter((c) => c.state === "issue" && c.severity === "medium").length,
    pass: checks.filter((c) => c.state === "pass").length,
    manual: checks.filter((c) => c.state === "manual").length,
    waiting: checks.filter((c) => c.state === "waiting").length,
  };
}

/** The lines in the order the reviewer reads them: high, medium, to check by hand, still coming in, then what passed. */
export const ORDER = (c: ReviewCheck) => (c.state === "issue" ? (c.severity === "high" ? 0 : 1) : c.state === "manual" ? 2 : c.state === "waiting" ? 3 : 4);

