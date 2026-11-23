import { countOf, msg, renderBi, fragment, counted } from "./msg";
import { type Bi, arN, inLangOf, lowerFirst, listIn, ruOf, ruN } from "../i18n";
import { fmtDate } from "../format";
import { agencyChecks, agencyScope, BOOKING, checkSummary, finalFor, outcomeName, pathName, PLACES, regimeOf, releaseOf, type AgencyCheck } from "./agency";
import { againName, DOC, POSTS, reissuedByIssuer } from "./catalog";
import { hasArrived, isOpen } from "./engine";
import { partAr } from "./parties";
import { agencyDecides, outcomeBlockers } from "./procedure";
import type { AgencyPath, AgencySide, DocType, Measure, Org, Outcome, Shipment, State } from "./types";

// What the agency's desk says (components/sila/agency.tsx): where a file stands for the agency, what is wrong with its
// documents and what it asks for, its plan and its outcome, as functions of the file and of the agency reading it (the
// owner, 5 November: every sentence about a file is a function in the core, the screens lay it out).

const b = (en: string, ar: string, ru?: string): Bi => ({ en, ar, ru });
const on = (iso: string) => b(fmtDate(iso, "en"), fmtDate(iso, "ar"), fmtDate(iso, "ru"));
const NO_NAME = b("", "");

/** A plan's short name, the part before its conditions ("Release; sample if…" → "Release"). */
export const pathShort = (o: Pick<Org, "id" | "agencies">, p: AgencyPath): Bi => {
  const n = pathName(o, p);
  return b(n.en.split(/[;؛،]/)[0], n.ar.split(/[;؛،]/)[0], ruOf(n).split(/[;؛،]/)[0]);
};
/** An outcome's short name, the part before what follows it ("Re-export: within 30 days" → "Re-export"). */
export const outcomeShort = (o: Pick<Org, "id" | "agencies"> | undefined, k: Outcome): Bi => {
  const n = outcomeName(o, k);
  return b(n.en.split(":")[0], n.ar.split(":")[0], ruOf(n).split(":")[0]);
};

/** Where the agency checks the goods: the arrival post's inspection yard, or the importer's warehouse. */
export const placesFor = (s: Pick<Shipment, "post">, path?: AgencyPath): Bi[] => path === "quarantine"
  // live animals go to the post's veterinary quarantine (Decree 151/2015, Arts. 5, 7)
  ? [b(`Veterinary quarantine, ${POSTS[s.post].name.en}`, `المحجر البيطري، ${POSTS[s.post].name.ar}`, `Ветеринарный карантин, ${ruOf(POSTS[s.post].name)}`)]
  : [b(`Inspection yard, ${POSTS[s.post].name.en}`, `ساحة المعاينة، ${POSTS[s.post].name.ar}`, `Площадка досмотра, ${ruOf(POSTS[s.post].name)}`), PLACES[1]];

/** The checks by what they are about: each document in turn, then the goods themselves (shelf life, a measure). */
export type About = { key: string; name: Bi; doc?: DocType; checks: AgencyCheck[] };
export function byDocument(checks: AgencyCheck[]): About[] {
  const out = new Map<string, About>();
  for (const c of checks) {
    const goods = !c.doc || c.fixed === false;
    const key = goods ? "goods" : c.doc!;
    const a = out.get(key) ?? { key, name: goods ? b("The goods", "البضاعة", "Товары") : DOC[c.doc!].name, doc: goods ? undefined : c.doc, checks: [] };
    a.checks.push(c);
    out.set(key, a);
  }
  return [...out.values()];
}
/** The agency's request for a document, while the document it asked for is still owed (a reply in words doesn't settle it). */
export const askedFor = (s: Pick<Shipment, "customs" | "checklist">, org: string, doc?: DocType) =>
  s.customs.questions.find((q) => q.org === org && q.type === doc && s.checklist.some((i) => i.question === q.id && isOpen(i)));
/** The worst a document's checks found. */
export const worst = (a: About) => (a.checks.some((c) => c.state === "fail") ? "fail" : a.checks.some((c) => c.state === "warn") ? "warn" : a.checks.some((c) => c.state === "pending") ? "pending" : "pass");

/** What the agency asks for a document it found wrong: what it found, and a replacement (a certificate, from whoever
 * issued it) or an amended one (the supplier's own papers); before arrival, before the goods arrive. */
export function askAgainText(doc: DocType, found: AgencyCheck[], ahead: boolean): Bi {
  const said = found.filter((c) => c.state === "fail" || c.state === "warn");
  const please = { key: reissuedByIssuer(doc) ? "replace" : "amend" }, when = { key: ahead ? "yes" : "no" };
  // (with nothing it found to cite, only what it asks for: never a sentence that opens on a stop)
  return renderBi(said.length ? msg("agency.askAgain.found", { found: { list: said.map((c) => ({ text: c.detail })), join: "semi" }, please, ahead: when }) : msg("agency.askAgain.ask", { please, ahead: when }));
}
/** The press that asks for every document found wrong: one by its name, several by their count. */
export const askAgainWords = (docs: DocType[]): Bi => docs.length === 1
  ? renderBi(msg("agency.askAgainWords.1", { docs: { key: reissuedByIssuer(docs[0]) ? "yes" : "no" }, docs2: { text: againName(docs[0]), noun: true } }))
  : b(`Ask for the ${countOf("document", docs.length).en} again`, `اطلبوا المستندات مجدداً (${docs.length})`, `Запросить документы снова (${docs.length})`);

/** The problems on a file's documents, on the agency's list. */
export const docProblemsWords = (n: number): Bi => countOf("docProblem", n);
/** Where the documents stand, on the documents card: the problems, what is still to come, or all in order. */
export const docsStandWords = (sum: { fail: number; pending: number }, checked: boolean): Bi | undefined => sum.fail ? countOf("problem", sum.fail)
  : sum.pending ? waitingForWords(sum.pending)
  : checked ? b("In order", "سليمة", "В порядке") : undefined;
const waitingForWords = (n: number): Bi => b(`Waiting for ${countOf("document", n).en}`, `بانتظار ${countOf("document", n, "of").ar}`, `Ожидается: ${ruOf(countOf("document", n))}`);
/** Every check Sila ran on the documents, on demand. */
export const checkedCountWords = (n: number): Bi => renderBi(msg("agency.checkedCountWords.1", { n: { code: `${n}` } }));
/** When the agency asked for a document (or for proof) and is still owed it. */
export const requestedOnWords = (at: string): Bi => renderBi(msg("agency.requestedOnWords.1", { at: { date: at } }));
export const askedOnWords = (at: string): Bi => renderBi(msg("bank.askVsInvoiceWords.2", { at: { date: at } }));
/** The documents a body whose rules Sila doesn't check has on the file: to check in its own terms, or only to read. */
export const yoursToCheckWords = (docs: Bi[]): Bi => b(`Yours to check, under Documents: ${listIn(docs.map((x) => x.en), "en", { and: false })}.`, `للمراجعة، في المستندات: ${listIn(docs.map((x) => x.ar), "ar", { and: false })}.`, `Вам на проверку, в разделе «Документы»: ${listIn(docs.map((x) => ruOf(x)), "ru", { and: false })}.`);
export const onFileWords = (docs: Bi[]): Bi => b(`On the file: ${listIn(docs.map((x) => x.en), "en", { and: false })}.`, `في الملف: ${listIn(docs.map((x) => x.ar), "ar", { and: false })}.`, `В досье: ${listIn(docs.map((x) => ruOf(x)), "ru", { and: false })}.`);
/** The arrival moved past the day planned: the goods aren't there on it. */
export const arrivesAfterWords = (eta: string): Bi => renderBi(msg("agency.arrivesAfterWords.1", { eta: { date: eta } }));
/** Proof of conformity the agency asks the broker to add to the file. */
export const addProofText = (what: Bi, goods: Bi): Bi => b(`Please add the ${lowerFirst(what.en)} for the ${goods.en.toLowerCase()} to the file.`, `يرجى إضافة ${what.ar} الخاصة بـ${goods.ar} إلى الملف.`, `Добавьте в досье документ «${ruOf(what)}» для товаров «${ruOf(goods)}».`);

/** What the agency asked for on the file and is still owed. */
const owedTo = (s: Shipment, org: string) => s.checklist.filter((i) => i.question && isOpen(i) && s.customs.questions.some((q) => q.id === i.question && q.org === org));

/**
 * Where the file stands for the agency, in one line: the final outcome; an interim one standing until it; the outcome
 * to record once the goods are here; then, while it still acts before them, the problems to ask about, the documents
 * asked for and who owes them, the plan to make, the documents to come or to sign off; and last, arrival.
 */
export function agencyStatusWords(st: State, s: Shipment, org: Org, now: number | string): Bi {
  const side = s.agencies?.[org.id];
  const checks = agencyChecks(st, s, org);
  const sum = checkSummary(checks);
  const before = agencyDecides(s, org.id) && !releaseOf(s, org);
  const o = side?.outcome;
  // a re-test isn't the outcome yet: the agency records another once the result is in
  const final = o && finalFor(org, o.kind) ? o : undefined;
  if (final) { const n = outcomeShort(org, final.kind); return fragment(msg("agency.agencyStatusWords.1", { n: { text: n }, at: { date: final.at }, ref: { code: `${final.ref}` } })); }
  // a release under undertaking or a re-test stands until the final outcome, even recorded before the goods arrived
  if (o) { const n = outcomeName(org, o.kind); return fragment(msg("agency.agencyStatusWords.2", { n: { text: n }, ref: { code: `${o.ref}` } })); }
  // what the outcome usually waits for (procedure.ts): the goods here
  if (!outcomeBlockers(st, s, org.id, "-").length) {
    const filed = s.declaration.finalNo ?? s.declaration.tempNo;
    return filed ? renderBi(msg("agency.agencyStatusWords.3", { filed: { code: `${filed}` } }))
      : b("Arrived. The outcome is decided in your system. You may record it", "وصلت البضاعة. تُقرَّر النتيجة في نظامكم، ويمكنكم تسجيلها", "Прибыло. Решение принимается в вашей системе. Вы можете его записать");
  }
  if (before) {
    // the problems it hasn't asked about yet, then what it asked for and is still owed
    const unasked = byDocument(checks).filter((g) => worst(g) === "fail" && (!g.doc || !askedFor(s, org.id, g.doc)));
    if (sum.fail && unasked.length) return b(`${countOf("problem", sum.fail).en} in the documents: ask for them to be put right before arrival`, `${countOf("docProblem", sum.fail).ar}: اطلبوا تصحيحها قبل الوصول`, `В документах ${ruOf(countOf("problem", sum.fail))}: попросите исправить их до прибытия`);
    const owed = owedTo(s, org.id);
    if (owed.length) {
      const owing = (k: "en" | "ar" | "ru", and: string) => [...new Set(owed.map((i) => inLangOf(st.orgs[i.owner]?.short ?? NO_NAME, k)))].join(and);
      return b(`Documents requested: waiting on ${owing("en", " and ")}, due ${fmtDate(owed[0].dueAt!, "en")}`, `طُلبت المستندات: بانتظار ${owing("ar", " و")}، الموعد ${fmtDate(owed[0].dueAt!, "ar")}`, `Документы запрошены: ожидаются от ${owing("ru", " и ")}, срок ${fmtDate(owed[0].dueAt!, "ru")}`);
    }
    // a body without its own scheme here has no plan step: it decides in its own system
    const plans = (agencyScope(org)?.paths.length ?? 0) > 0;
    if (plans && !side?.plan) return hasArrived(s, now) ? b("To plan", "للتخطيط", "К планированию") : s.eta ? renderBi(msg("agency.agencyStatusWords.4", { eta: { date: s.eta } })) : b("To plan before arrival", "للتخطيط قبل الوصول", "Запланировать до прибытия");
    if (!side?.checked) return sum.pending ? waitingForWords(sum.pending) : b("Documents to sign off", "مستندات للمراجعة", "Документы к утверждению");
  }
  if (s.eta && hasArrived(s, now)) {
    const booked = side?.booked ? { en: ` · ${BOOKING[side.booked.kind].en} on ${fmtDate(side.booked.on, "en")}`, ar: ` · ${BOOKING[side.booked.kind].ar} في ${fmtDate(side.booked.on, "ar")}`, ru: ` · ${ruOf(BOOKING[side.booked.kind])} ${fmtDate(side.booked.on, "ru")}` } : NO_NAME;
    return renderBi(msg("agency.agencyStatusWords.5", { eta: { date: s.eta }, booked: { text: booked } }));
  }
  return s.eta ? renderBi(msg("agency.agencyStatusWords.6", { eta: { date: s.eta } })) : b("Ready for arrival", "جاهز للوصول", "Готово к прибытию");
}

/** Where the file stands while agencies only view on Sila, before its decision is recorded: filed, arrived, arriving. */
export function agencyViewWords(s: Shipment, now: number | string): Bi {
  const filed = s.declaration.finalNo ?? s.declaration.tempNo;
  if (filed) return renderBi(msg("agency.agencyViewWords.1", { filed: { code: `${filed}` } }));
  if (!s.eta) return b("Arrival date not known yet", "لم يُعرف موعد الوصول بعد", "Дата прибытия еще не известна");
  const d = on(s.eta);
  return hasArrived(s, now) ? renderBi(msg("agency.agencyViewWords.2", { d: { text: d } })) : renderBi(msg("agency.agencyViewWords.3", { d: { text: d } }));
}
/** Who records the agency's decision: the broker or the importer, from its notice; once recorded, who did. */
export function decisionRecordWords(st: Pick<State, "orgs">, s: Shipment, rec?: { org?: string }): Bi {
  if (!rec) return b("You decide in your own system. The broker records your decision here, with its reference, from your notice.", "تبتّون في نظامكم، ويسجّل المخلّص قراركم هنا بمرجعه من إشعاركم.", "Вы принимаете решение в своей системе. Таможенный представитель записывает его здесь с номером по вашему уведомлению.");
  const who = st.orgs[rec.org ?? ""]?.short ?? NO_NAME;
  return b(`Recorded by ${who.en} from your notice.`, `سجّلها ${partAr(s, rec.org, st.orgs[rec.org ?? ""]?.kind)} ${who.ar} من إشعاركم.`, `Записано ${ruOf(who)} по вашему уведомлению.`);
}
/** Who recorded a body's decision from its notice: the person, or its company where the reader doesn't see its people. */
export const recordedByWords = (st: Pick<State, "people" | "orgs">, by: string, org: string): Bi => {
  const n = st.people[by]?.name ?? st.orgs[org]?.short ?? NO_NAME;
  return fragment(msg("agency.recordedByWords.1", { n: { text: n } }));
};

/** On an approval, for the importer and the broker: what the agency plans, the day expected, and its documents checked. */
export function agencyNoteWords(o: Pick<Org, "id" | "agencies" | "short">, side: AgencySide): Bi | undefined {
  const parts: Bi[] = [];
  if (side.plan) { const p = pathShort(o, side.plan.path); parts.push(fragment(msg("check.place.same", { doc: { text: o.short }, here: { text: p } }))); }
  if (side.booked) parts.push(b(`${BOOKING[side.booked.kind].en} expected ${fmtDate(side.booked.on, "en")}, ${side.booked.place.en}`, `${BOOKING[side.booked.kind].ar} متوقعة ${fmtDate(side.booked.on, "ar")}، ${side.booked.place.ar}`, `${ruOf(BOOKING[side.booked.kind])} ожидается ${fmtDate(side.booked.on, "ru")}, ${ruOf(side.booked.place)}`));
  if (side.checked) parts.push(fragment(msg("title.markAgencyChecked.1", { o: { text: o.short } })));
  return parts.length ? b(parts.map((x) => x.en).join(" · "), parts.map((x) => x.ar).join(" · "), parts.map((x) => ruOf(x)).join(" · ")) : undefined;
}

/** What a refusal does to the supplier: it goes on its record; at a desk that controls the goods at the border, its next consignments come under enhanced laboratory control (agency.ts lineRisk). */
export function refusalRecordWords(org: Pick<Org, "id" | "agencies">, supplier?: Bi): Bi {
  const exp = supplier ?? b("the supplier", "المورد", "поставщик");
  return regimeOf(org)?.scheme === "quarantine"
    ? renderBi(msg("agency.refusalRecordWords.1", { exp: { text: exp, owns: true } }))
    : renderBi(msg("agency.refusalRecordWords.2", { exp: { text: exp, owns: true } }));
}
/** How often the agency refused the supplier's consignments. */
export const refusedTimesWords = (n: number): Bi => b(`Refused by you ${n === 1 ? "once" : `${countOf("time", n).en}`}`, `رفضتم شحناته ${arN(n, ["مرة واحدة", "مرتين", "مرات", "مرة"])}`, `Отклонено вами ${n === 1 ? "один раз" : `${n} ${ruN(n, ["раз", "раза", "раз"])}`}`);
/** When a measure was lifted, and by which circular. */
export const liftedWords = (lifted: NonNullable<Measure["lifted"]>): Bi => lifted.circular
  ? b(`lifted by ${lifted.circular.ref}, ${fmtDate(lifted.circular.issued ?? lifted.at, "en")}`, `رُفع بالتعميم ${lifted.circular.ref}، ${fmtDate(lifted.circular.issued ?? lifted.at, "ar")}`, `отменено ${lifted.circular.ref}, ${fmtDate(lifted.circular.issued ?? lifted.at, "ru")}`)
  : fragment(msg("agency.liftedWords.1", { at: { date: lifted.at } }));

/** The days the agency waits before its backstop: set, or the default. */
export const backstopSetWords = (days: number, dflt: number): Bi => renderBi(msg("agency.backstopSetWords.1", { days: { code: `${days}` }, dflt: { code: `${dflt}` } }));
export const backstopDefaultWords = (dflt: number): Bi => renderBi(msg("agency.backstopDefaultWords.1", { count: counted("day", dflt) }));
/** The terms of sale, with their named place. */
export const termsOfSaleWords = (terms: Bi): Bi => renderBi(msg("agency.termsOfSaleWords.1", { terms: { text: terms } }));
