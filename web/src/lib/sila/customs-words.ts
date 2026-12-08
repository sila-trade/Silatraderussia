import { countOf, msg, renderBi, fragment, edged } from "./msg";
import { type Bi, listIn, lowerFirst, noStop, ruOf, lowerFirstRu } from "../i18n";
import { fmtDate, fmtMoney } from "../format";
import { declarationOf, declStage, isDeclared, land, landIn, progress, releaseOf } from "./engine";
import { landInRu } from "./countries";
import { reviewRecordOf } from "./declared";
import { HOME } from "./home";
import type { Shipment, State } from "./types";
import { sentBack } from "./rows";

// What customs reads of a file (customs.tsx): where its documents stand, what is at stake, the value against the invoice,
// the export declaration, as functions of the file (the owner, 5 November: every sentence about a file is a function in
// the core, the screens lay it out).

const b = (en: string, ru?: string): Bi => ({ en, ru });
const rub = (n: number) => b(fmtMoney(Math.round(n), HOME.currency.code, "en"), fmtMoney(Math.round(n), HOME.currency.code, "ru"));

/** Under the file's row on customs' desk: where its documents stand, and the declaration once filed. */
export function customsNotesWords(s: Shipment): Bi[] {
  const { done, total } = progress(s), fixing = s.checklist.filter((i) => sentBack(i)).length;
  const out: Bi[] = [];
  // what is in has passed Sila's checks, or how many are back with their senders
  if (fixing) out.push(renderBi(msg("customs.docsChecked", { done: { n: done }, total: { n: total }, fixing: { n: fixing } })));
  else if (done < total) out.push(renderBi(msg("customs.docsIn", { done: { n: done }, total: { n: total } })));
  if (isDeclared(s)) out.push(declarationOf(s).tempNo ? renderBi(msg("notice.recordFiled.2", { file: { code: `${declarationOf(s).tempNo}` } })) : b("Declaration approved", "Декларация подписана"));
  return out;
}

/** Duty at stake on a signal, on the value, or on a line the export declaration states otherwise. */
export const atStakeWords = (n: number): Bi => { const k = rub(n); return edged(fragment(msg("customs.atStakeWords.1", { k: { text: k } })), " ", ""); };
export const dutyAtStakeWords = (n: number): Bi => { const k = rub(n); return renderBi(msg("customs.dutyAtStakeWords.1", { k: { text: k } })); };
export const lineAtStakeWords = (n: number): Bi => { const k = rub(n); return fragment(msg("customs.lineAtStakeWords.1", { k: { text: k } })); };
/** What a duty-free claim waives, or leaves at stake. */
export const claimStakeWords = (n: number, pass: boolean): Bi => { const k = b(fmtMoney(n, HOME.currency.code, "en"), fmtMoney(n, HOME.currency.code, "ru")); return pass ? fragment(msg("customs.claimStakeWords.1", { k: { text: k } })) : fragment(msg("customs.claimStakeWords.2", { k: { text: k } })); };

/** Customs' request for proof of the price paid: answered, or asked on its day. */
export const remitAskedWords = (q: { state: string; at: string; answer?: { at: string } }): Bi => (q.state === "answered"
  ? b(`Proof of the price paid is in, ${fmtDate(q.answer?.at ?? q.at, "en")}.`, `Подтверждение уплаченной цены получено ${fmtDate(q.answer?.at ?? q.at, "ru")}.`)
  : renderBi(msg("customs.remitAskedWords.1", { at: { date: q.at } })));

/** The value declared against the exporter's invoice. `gap`: the percentage below it (negative: above). */
export const declaredGapWords = (gap: number): Bi => (gap > 5 ? renderBi(msg("customs.declaredGapWords.1", { gap: { code: `${gap}` } }))
  : gap < -5 ? renderBi(msg("customs.declaredGapWords.2", { gap: { code: `${-gap}` } }))
  : b("Matches the exporter's invoice.", "Совпадает с инвойсом экспортера."));

/** The producer a certificate of origin names, registered in a free zone. */
export const freeZoneWords = (zone: Bi): Bi => edged(fragment(msg("customs.freeZoneWords.1", { zone: { text: zone } })), " ", "");

/** The export declaration, not on the file: asked of the importer (and passed to the supplier), or what it would show. */
export function exportDeclWords(st: Pick<State, "orgs">, s: Shipment, asked?: { at: string }, passed = false): Bi {
  const imp = st.orgs[s.importer]?.short ?? b("the importer", "импортер"), exp = st.orgs[s.exporter]?.short ?? b(""), where = s.origin.from ?? s.origin.country;
  return asked ? renderBi(msg("customs.exportDeclWords.1", { imp: { text: imp }, at: { date: asked.at }, exp: { text: exp }, passed: { key: passed ? "yes" : "no" } }))
    : b(`Not on the file. The export declaration filed in ${landIn(where).en} states the goods and their value on leaving.`, `В досье отсутствует. В экспортной декларации, поданной в стране вывоза (${ruOf(landIn(where))}), указаны товары и их стоимость при вывозе.`);
}

/** The officer's request to the importer for the export declaration filed where the goods leave from (cc: that country). */
export const exportAskWords = (cc: string): Bi => renderBi(msg("customs.exportCard.ask", { country: { text: b(land(cc).en, landInRu(ruOf(land(cc)))) } }));

/** The customs pack's head (customs/pack/page.tsx): where the file stands in one line, and what the broker does next. */
export function packWords(st: Pick<State, "orgs">, s: Shipment, { arrived, reviewed, open }: { arrived: boolean; reviewed: boolean; open: number }) {
  const d = declarationOf(s), broker = st.orgs[s.broker ?? ""]?.short ?? b("the broker", "таможенный представитель");
  return {
    title: releaseOf(s) ? (releaseOf(s)!.ref ? renderBi(msg("customs.packWords.1", { ref: { code: `${releaseOf(s)!.ref}` } })) : renderBi(msg("customs.packWords.2", { on: { date: releaseOf(s)!.on } })))
      : d.tempNo ? renderBi(msg("notice.recordFiled.2", { file: { code: `${d.tempNo}` } }))
      : declStage(s) === "approved" ? b("Declaration approved, to be filed in the customs system", "Декларация подписана, к подаче в таможенную систему")
      : declStage(s) === "draft" ? b("Declaration prepared, waiting for the authorised signatory's approval", "Декларация подготовлена, ожидает подписания уполномоченным лицом")
      : arrived ? b("Arrived, not declared yet", "Товары прибыли, декларация еще не подана")
      : reviewed ? b("Reviewed before arrival", "Проверено до прибытия") : b("Pre-arrival review", "Проверка до прибытия"),
    preparing: open ? renderBi(msg("desk.preparing", { broker: { text: broker }, n: { n: open } })) : renderBi(msg("customs.packWords.4", { broker: { text: broker } })),
    files: fragment(msg("customs.packWords.5", { broker: { text: broker } })),
  };
}
/** How the review reads on the file's card: when it was made, or that what it covered has changed since. */
export const reviewedAsWords = (r: { late?: true; changed?: unknown }): Bi => renderBi(msg(r.changed ? "customs.reviewedAs.changed" : r.late ? "customs.reviewedAs.after" : "customs.reviewedAs.before"));
/** What of the file customs' review covered has changed, as a list ("the country of origin and the value"). */
export function reviewChangedWords(keys: string[]): Bi {
  const said = (k: string) => renderBi(msg(({ origin: "customs.reviewKey.origin", terms: "customs.reviewKey.terms", codes: "customs.reviewKey.codes", value: "customs.reviewKey.value", parties: "customs.reviewKey.parties", documents: "customs.reviewKey.documents" } as const)[k as "origin"]));
  return b(listIn(keys.map((k) => said(k).en), "en"), listIn(keys.map((k) => ruOf(said(k))), "ru"));
}
/**
 * Customs' pre-arrival review as its record reads (PP-01, filing.ts reviewRecord): its number, what it covered, what it
 * found, and what it is: a record for the parties, the release customs' own decision in its own system (PP-11). None
 * for a mark recorded before the record had a number.
 */
export function reviewRecordWords(s: Pick<Shipment, "customs">) {
  const r = reviewRecordOf(s);
  if (!r) return undefined;
  return {
    no: r.no,
    scope: renderBi(msg("customs.reviewScope", { docs: { n: r.docs }, checks: { n: r.checks } })),
    result: renderBi(msg("customs.reviewResult", { n: { n: r.remarks } })),
    note: renderBi(msg("customs.reviewNote")),
  };
}
/** How many of the file's documents are in. */
export const docsInWords = (done: number, total: number): Bi => fragment(msg("fileWords.partyLinkWords.2", { n: { code: `${done}` }, same: { code: `${total}` } }));
/** The officer's ask (questions.tsx): a question in words, or with it the documents picked (askDocuments). */
export const askSendWords = (n: number): Bi => (n === 0 ? b("Send", "Отправить") : n === 1 ? b("Ask for this document", "Запросить этот документ")
  : b(`Ask for these ${countOf("document", n).en}`, `Запросить эти документы (${n})`));
/** The notice customs had before arrival, in days. */
export const noticeDaysWords = (n: number): Bi => countOf("day", n);
/** The duty at stake across the signals, and a signal's own beside others'. */
export const signalsStakeWords = (n: number): Bi => b(`Duty at stake: about ${fmtMoney(n, HOME.currency.code, "en")}`, `Возможный недобор пошлины: около ${fmtMoney(n, HOME.currency.code, "ru")}`);
export const signalStakeWords = (n: number): Bi => b(` · about ${fmtMoney(Math.round(n), HOME.currency.code, "en")}`, ` · около ${fmtMoney(Math.round(n), HOME.currency.code, "ru")}`);
/** No signals: the checks still waiting for documents, or what they note. */
export function noSignalsWords(waiting: number, checks: number, noted: Bi[]): Bi {
  if (waiting) return b(`No signals so far. ${waiting} of the ${checks} checks ${waiting === 1 ? "is" : "are"} waiting for documents.`, `Сигналов пока нет. Ожидают документов проверок: ${waiting} из ${checks}.`);
  if (noted.length) { const head = renderBi(msg("customs.checksNote", { n: { n: noted.length } })); return b(`No signals. ${head.en}: ${noted.map((c) => lowerFirst(noStop(c.en))).join("; ")}.`, `Сигналов нет. ${ruOf(head)}: ${noted.map((c) => lowerFirstRu(noStop(ruOf(c)))).join("; ")}.`); }
  return b("No signals. The checks pass.", "Сигналов нет. Проверки пройдены.");
}
