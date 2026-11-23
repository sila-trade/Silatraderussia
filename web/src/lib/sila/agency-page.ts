import { msg, fragment } from "./msg";
import { type Bi, listBi, ruOf } from "../i18n";
import { fmtDate, homeDayOf } from "../format";
import { agencyChecks, agencyScope, BOOKING, checkSummary, finalFor, outcomeName, pathName, releaseOf, suggestPath } from "./agency";
import { agencyStatusWords, arrivesAfterWords, checkedCountWords, docProblemsWords, pathShort, termsOfSaleWords, yoursToCheckWords } from "./agency-words";
import { AG_SCREEN_UI } from "./agency-ui";
import { authority } from "./law";
import { docOn, termsWords } from "./catalog";
import { hasArrived } from "./engine";
import { agenciesAct } from "./env";
import { onePage, pageNames, pageThings, type PageBlock, type PageStep } from "./page";
import { agencyDecides, flags, outcomeBlockers, refusals } from "./procedure";
import type { Org, Shipment, State } from "./types";
import { seesDoc } from "./view";

const b = (en: string, ar: string, ru?: string): Bi => ({ en, ar, ru });

// The agency's file (agency/file/page.tsx) as data (page.ts): its steps on the goods, who is on the file, and the tabs
// after. The page draws it; the walks read it at every step of every generated file, in both languages, with the page
// checks (text-props.ts saidTwiceOnPage, dayTwice), and onePage says each thing once.

const CHECK = { name: b("Check the documents", "مراجعة المستندات", "Проверить документы"), done: b("Documents checked", "رُوجعت المستندات", "Документы проверены") };
const PLAN = { name: b("Plan on arrival", "الخطة عند الوصول", "План на прибытие"), done: b("Planned", "خُطّط لها", "Запланировано") };
const OUTCOME = b("Outcome", "النتيجة", "Результат");

/**
 * The agency's work on a shared file, as steps (agency.tsx AgencySteps): check the documents against its rules before the
 * goods land, plan what happens on arrival, and record the outcome its own system decided. Planning doesn't wait for the
 * documents, so more than one step can be in hand at once. `planning`: the agency opened the plan's form ahead of its
 * turn, or to change it.
 */
export function agencyStepList(st: State, s: Shipment, org: Org, now: number, planning = false): PageStep[] {
  const side = s.agencies?.[org.id];
  const checks = agencyChecks(st, s, org), sum = checkSummary(checks);
  const released = releaseOf(s, org);
  const before = agencyDecides(s, org.id) && !released;
  // what the agency's outcome usually waits for (procedure.ts): the goods here. The decision is the agency's: it may
  // record it before, and the file records what was open
  const toDecide = outcomeBlockers(st, s, org.id, "-");
  const who = (p?: string) => st.people[p ?? ""]?.name;
  const o = side?.outcome;
  // a re-test isn't the outcome yet: the agency records another once the result is in
  const final = o && finalFor(org, o.kind) ? o : undefined;
  const relDoc = released?.doc ? st.docs[released.doc] : undefined;
  // a body without its own scheme here has no plan step: it decides in its own system
  const plans = (agencyScope(org)?.paths.length ?? 0) > 0;
  const ahead = before && !hasArrived(s, now);
  const yours = s.checklist.filter((i) => i.doc && seesDoc(st, s, org.id, i.doc)).map((i) => docOn(s, i.type));
  const checked = checks.length ? checkedCountWords(checks.length) : undefined;
  const check: PageStep = side?.checked ? { key: "check", ...CHECK, state: "done", meta: { who: who(side.checked.by), at: side.checked.at, extra: checked } }
    : before ? { key: "check", ...CHECK, state: "current", form: true,
      text: [checks.length ? undefined
        // a body whose rules Sila doesn't check: the documents it has on the file, to check in its own terms
        : yours.length ? yoursToCheckWords(yours) : b("Nothing to check on the documents for these goods.", "لا شيء يُفحص في مستندات هذه البضاعة.", "По документам на эти товары проверять нечего."),
        sum.fail ? b("You mark them checked once they're put right.", "تعلّمونها مراجَعةً بعد تصحيحها.", "Вы отмечаете их проверенными после исправления.") : sum.pending ? b("You mark them checked once they're all in.", "تعلّمونها مراجَعةً بعد وصولها كلها.", "Вы отмечаете их проверенными, когда все поступят.") : undefined].filter((t): t is Bi => !!t) }
    : { key: "check", ...CHECK, state: "skipped", meta: { status: released ? b("Not checked here before your certificate was issued", "لم تُراجع هنا قبل إصدار شهادتكم", "Здесь не проверялось до выдачи вашего сертификата") : b("Not checked before the declaration", "لم تُراجع قبل تقديم البيان", "Не проверено до декларации"), extra: checked } };
  const booked = side?.booked;
  const plan: PageStep | undefined = !plans ? undefined
    : side?.plan && !planning ? { key: "plan", ...PLAN, state: "done", form: before ? true : undefined,
      meta: { status: pathName(org, side.plan.path), who: who(side.plan.by),
        extra: listBi([...(booked ? [b(`${BOOKING[booked.kind].en} on ${fmtDate(booked.on, "en")} · ${booked.place.en}`, `${BOOKING[booked.kind].ar} في ${fmtDate(booked.on, "ar")} · ${booked.place.ar}`, `${ruOf(BOOKING[booked.kind])} ${fmtDate(booked.on, "ru")} · ${ruOf(booked.place)}`)] : []), b("the importer and broker see it", "يراه المستورد والمخلّص", "это видят импортер и таможенный представитель")], { and: false }) },
      // the arrival moved past the day planned: the goods aren't there on it
      warn: before && booked && s.eta && homeDayOf(booked.on) < homeDayOf(s.eta) ? arrivesAfterWords(s.eta) : undefined }
    : before && (side?.checked || planning || !ahead) ? { key: "plan", ...PLAN, state: "current", form: true }
    // one step at a time: the plan follows the documents, unless the agency plans ahead of them
    : before ? { key: "plan", ...PLAN, state: "later", hint: b("Once the documents are checked.", "بعد مراجعة المستندات.", "После проверки документов."), form: true }
    : { key: "plan", ...PLAN, state: "skipped", meta: { status: released ? b("Your certificate was issued: nothing to plan", "صدرت شهادتكم: لا شيء للتخطيط", "Ваш сертификат выдан: планировать нечего") : b("Not planned before the declaration", "لم يُخطط قبل تقديم البيان", "Не запланировано до декларации") } };
  // an outcome recorded that isn't final yet (a re-test): what it was, on its own line
  const earlier = o && !final ? fragment(msg("agencyPage.agencyStepList.1", { kind: { text: outcomeName(org, o.kind) }, ref: { code: `${o.ref}` }, at: { date: o.at } })) : undefined;
  const outcome: PageStep = final ? { key: "outcome", name: OUTCOME, done: outcomeName(org, final.kind), state: "done",
      meta: { status: b("decided in your system", "صدر في نظامكم", "решено в вашей системе"), ref: final.ref, who: who(final.by), at: final.at,
        extra: final.note || (relDoc && relDoc.number !== final.ref) ? listBi([...(final.note ? [b(final.note, final.note)] : []), ...(relDoc && relDoc.number !== final.ref ? [fragment(msg("agencyPage.agencyStepList.2", { label: { text: released!.label }, number: { code: `${relDoc.number}` } }))] : [])], { and: false }) : undefined } }
    : !toDecide.length ? { key: "outcome", name: OUTCOME, done: OUTCOME, state: "current", form: true, text: earlier ? [earlier] : [] }
    // (the goods not here yet: the agency may record its decision before, and the file records what was open)
    : !refusals(toDecide).length ? { key: "outcome", name: OUTCOME, done: OUTCOME, state: "later", form: true,
      hint: earlier ? b(`${earlier.en}. ${flags(toDecide)[0].reason.en}`, `${earlier.ar}. ${flags(toDecide)[0].reason.ar}`, `${earlier.ru ?? earlier.en}. ${flags(toDecide)[0].reason.ru ?? flags(toDecide)[0].reason.en}`) : flags(toDecide)[0].reason }
    : { key: "outcome", name: OUTCOME, done: OUTCOME, state: "later", hint: toDecide[0].reason };
  return [check, ...(plan ? [plan] : []), outcome];
}

/** The agency's file, tab by tab, for the agency reading it; each tab a page of its own, said once. */
export function agencyFilePage(st: State, s: Shipment, org: Org, now: number, planning = false): Record<"review" | "documents" | "goods" | "questions" | "history", PageBlock[]> {
  const acts = agenciesAct(), one = (bs: PageBlock[]) => onePage(bs, pageNames(st, s), pageThings(s));
  return {
    review: one([
      // its steps where agencies act on Sila (env.ts); else the decision as the broker recorded it, the documents and the
      // plan the rules give (agency.tsx AgencyReview)
      acts ? { id: "the steps", shown: true, title: b("Steps", "الخطوات", "Шаги"), line: agencyStatusWords(st, s, org, now), steps: agencyStepList(st, s, org, now, planning), act: true }
        : { id: "the review", shown: true },
      { id: "who's on the file", shown: true, title: b("Who's on the file", "أطراف الملف", "Кто участвует в досье"), line: termsOfSaleWords(termsWords(s)) },
    ]),
    documents: one([{ id: "the checklist", shown: true }]),
    goods: one([{ id: "its conformity", shown: true }, { id: "the goods", shown: true }]),
    questions: one([{ id: "the questions", shown: acts }]),
    history: one([{ id: "the timeline", shown: true, title: b("Timeline", "السجل الزمني", "Хронология") }, { id: "on the chain", shown: true }, { id: "who viewed it", shown: true }]),
  };
}

/**
 * A file's row on an agency's desk (agency/page.tsx, agency.tsx AgencyRow): the problems Sila found on its documents
 * while the file is the agency's to decide; then where it stands for the agency, the first that holds: released, its
 * plan (and the sampling or inspection booked), the decision the broker recorded from the agency's notice, or the plan
 * the agency's rules give (shown while agencies only view, or marked "To plan" off the to-do list); and its documents
 * still to come. The screen lays it out; the walks read it.
 */
export function agencyRowCard(st: State, s: Shipment, o: Org, inTodo = false) {
  const side = s.agencies?.[o.id], open = agencyDecides(s, o.id), c = checkSummary(agencyChecks(st, s, o));
  const decided = s.after?.[`decision:${authority(o)}`], suggested = open ? suggestPath(st, s, o)?.path : undefined;
  const mark: { tone: "ok" | "bad" | "warn" | "plain" | "muted"; text: Bi; booked?: { kind: Bi; on: string } } | undefined =
    releaseOf(s, o) ? { tone: "ok", text: AG_SCREEN_UI.released }
    : side?.plan ? { tone: "plain", text: pathShort(o, side.plan.path), ...(side.booked ? { booked: { kind: BOOKING[side.booked.kind], on: side.booked.on } } : {}) }
    : decided ? { tone: decided.kind === "refused" ? "bad" : "ok", text: decided.kind === "refused" ? AG_SCREEN_UI.refused : AG_SCREEN_UI.released }
    : suggested && !agenciesAct() ? { tone: "muted", text: pathShort(o, suggested) }
    : suggested && !inTodo ? { tone: "warn", text: AG_SCREEN_UI.toPlan } : undefined;
  return { problems: open && c.fail > 0 ? docProblemsWords(c.fail) : undefined, mark,
    toCome: open && !c.fail && c.pending > 0 && !side?.plan ? AG_SCREEN_UI.documentsToCome : undefined };
}
