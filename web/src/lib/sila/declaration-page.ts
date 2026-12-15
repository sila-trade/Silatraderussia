import { lowerFirst, tidy, type Bi, ruOf, lowerFirstRu } from "../i18n";
import { releaseByImporterWords } from "./broker-words";
import { declarationCard } from "./declaration-card";
import { dutySaid } from "./filing";
import { onePage, pageNames, pageThings, type PageBlock, type PageStep } from "./page";
import { canRecordEarlyRelease, canRecordRelease, type Actor } from "./policy";
import { releaseMarker } from "./view";
import { msg, renderBi } from "./msg";
import type { Shipment, State } from "./types";
import { declarationDueBy, declarationOf, declarationOwed, declStage, releasedEarly, releaseOf } from "./engine";

const b = (en: string, ru?: string): Bi => ({ en, ru });

// The broker's declaration sheet (broker/declaration/page.tsx) as data (page.ts): its three steps with where the
// declaration stands above them, what is still open, and the filing package. The sheet draws it; the walks read it at
// every step of every generated file, in both languages, with the page checks (text-props.ts saidTwiceOnPage, dayTwice).

/** The duty line in both languages (filing.ts dutySaid speaks one). */
const dutyBi = (st: State, s: Shipment): Bi | undefined => {
  const one = (lang: "en" | "ru") => dutySaid(st, s, { L: (x) => x[lang] ?? x.en, tx: (en, ru) => (lang === "en" ? en : ru ?? en), lang });
  const en = one("en"), ru = one("ru");
  return en ? { en, ...(ru ? { ru } : {}) } : undefined;
};

/** The sheet's steps: approve and sign, file in the customs system, the release; each as the step list lays it out. */
export function declarationSteps(st: State, s: Shipment, a: Actor): PageStep[] {
  const c = declarationCard(st, s, a), d = declarationOf(s);
  // (a file recorded further along before Sila stopped at the approval: every step done; filed, the release is the step
  // in hand until the importer or the broker marks it)
  const order = ["draft", "approved"] as const, stateAt = declStage(s) === "not_ready" ? "draft" : declStage(s);
  // (goods released before their declaration: released, and the declaration still signed and filed, by the day the
  // Customs Code sets; ТК ЕАЭС ст. 120 п. 16, QA WL-05)
  const owed = declarationOwed(s);
  const at = releaseOf(s) && !owed ? order.length + 1 : order.indexOf(stateAt as (typeof order)[number]) < 0 ? order.length : order.indexOf(stateAt as (typeof order)[number]);
  const state = (i: number): PageStep["state"] => (i === 2 && owed ? "done" : i < at ? "done" : i === at ? "current" : "later");
  const duty = dutyBi(st, s);
  // (you, where you run the file for your client off Sila: view.ts releaseMarker)
  const marks = a.org !== s.importer && a.org === releaseMarker(st, s);
  const who = (p?: string) => (p ? st.people[p]?.name : undefined);
  return [
    { key: "sign", name: b("Approve and sign", "Подписание"), done: b("Approved and signed", "Подписана"), state: state(0),
      hint: b("Sila fills it in from the checked documents. An authorised signatory checks it and signs.", "Sila заполняет ее по проверенным документам. Таможенный представитель проверяет и подписывает."),
      meta: d.approvedBy ? { who: who(d.approvedBy), at: d.approvedAt } : undefined,
      // (to an authorised signatory, what holds the signing and what only flags; to a colleague without the licence, who signs)
      text: c.sign ? [c.sign.lead, ...c.sign.held, ...c.sign.flagged, ...(c.sign.orderFirst ? [c.sign.orderFirst] : [])] : c.unlicensed ? [c.unlicensed] : [] },
    { key: "file", name: b("File in the customs system", "Подать в таможенную систему"), done: b("Filed in the customs system", "Подана в таможенную систему"), state: state(1),
      hint: b("Key the values below into the customs system and attach the filing package or each document on its own. Recording the declaration's registration number here is optional.", "Перенесите сведения ниже в декларацию и приложите пакет для подачи или каждый документ отдельно. Регистрационный номер ДТ можно записать здесь, но это необязательно."),
      meta: d.tempNo ? { ref: d.tempNo, at: d.filedAt } : undefined,
      text: [
        b(`In the customs system, key the values below and attach the filing package.${duty ? tidy(` Sila's duty estimate: ${lowerFirst(duty.en)}.`) : ""}`, `Перенесите сведения ниже в декларацию и приложите пакет для подачи.${duty ? tidy(` Оценка пошлины Sila: ${lowerFirstRu(ruOf(duty))}.`) : ""}`),
        ...(owed ? [renderBi(msg("notice.recordEarlyRelease.2", { date: { date: declarationDueBy(s)! } }))] : []),
      ] },
    // (the file stays open until the importer marks its goods released: the owner, 6 November; the day customs released
    // them, as recorded, a day, never a time)
    { key: "release", name: b("Released by customs", "Выпущено таможней"), done: releasedEarly(s) ? b("Released before the declaration was filed", "Выпущено до подачи ДТ") : b("Released by customs", "Выпущено таможней"), state: state(2),
      hint: releaseByImporterWords(marks),
      // (finished work in one line, who, when and the customs reference: manual run E1 again, the broker's sheet left
      // the reference out)
      meta: releaseOf(s) ? { who: st.orgs[releaseOf(s)!.org]?.short, at: releaseOf(s)!.on, ref: releaseOf(s)!.ref } : undefined,
      // (the broker's, while it waits: who marks it, as the hint says before it is the step in hand)
      text: canRecordRelease(st, a, s) || canRecordEarlyRelease(st, a, s) || releaseOf(s) ? [] : [releaseByImporterWords(marks)] },
  ];
}

/** The declaration sheet, block by block, as the person at the brokerage reads it. */
export function declarationSheetPage(st: State, s: Shipment, a: Actor): PageBlock[] {
  const c = declarationCard(st, s, a), open = c.data.toPrepare;
  // (the sheet draws these blocks' lines as they come from here, said once: page.ts onePage)
  return onePage([
    // (the declaration's card rides on its steps: the sheet draws the card the model carries, the walks read it with the page)
    { id: "the declaration's steps", shown: true, title: b("Steps", "Шаги"), line: c.status, steps: declarationSteps(st, s, a), card: c },
    { id: "still open", shown: open.length > 0, title: b("Still open", "Еще не завершено"), line: c.open?.sub, rows: open.map((x) => ({ heading: x.reason, sentence: true as const })) },
    { id: "the filing package", shown: true, act: true, title: b("Filing package", "Пакет для подачи"), line: c.package.sub,
      rows: c.notes.map((n) => ({ heading: n.label, line: n.found?.en ? n.found : undefined })) },
  ], pageNames(st, s), pageThings(s));
}
