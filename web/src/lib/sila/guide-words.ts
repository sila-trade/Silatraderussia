import { msg, renderBi, fragment, counted } from "./msg";
import { type Bi, owns, upperFirst, ruOf } from "../i18n";
import { fmtDate } from "../format";
import { actName, actTo, adviceTotal, collectionDue, financedBy, presentationDue, presentBy, refIn, requestName } from "./bank";
import { toBank, toBankYou } from "./bank-words";
import { originalsLine } from "./bills";
import { availableFrom, customsQuestions, dueOf, isLater, isOpen } from "./engine";
import { DUTY_BASIS } from "./exemptions";
import { CUSTOMS } from "./gov";
import { laterWords, notYet } from "./item-words";
import { govName } from "./law";
import { partAr } from "./parties";
import { UNNAMED_AGENT, type Step } from "./process";
import type { ChecklistItem, Shipment, State } from "./types";
import { docIn, fromQuestion, rowQuestion, toAskOf } from "./rows";
import { brokerAwaited } from "./stage";
import { actsOf, adviceOf, bankReleaseOf, collectingAnswer, maturityAnswer, presentedOn, replacementOf } from "./money";

// What the file's guide says at each step of the import (guide.tsx): where the money stands, where the goods and the
// original bills are, the declaration, and each document's line, as functions of the file and of who reads it (the owner,
// 5 November: every sentence about a file is a function in the core, the screens lay it out). The walks call them at
// every step (server/test/journeys.test.ts).

const b = (en: string, ar: string, ru?: string): Bi => ({ en, ar, ru });
const short = (st: Pick<State, "orgs">, id: string | undefined, or: Bi = b("", "")): Bi => (id && st.orgs[id]?.short) || or;

/** The goods in: where the original bills of lading are (bills.ts, one answer for every screen). */
export function arrivedWords(st: Parameters<typeof originalsLine>[0], s: Shipment, org: string): Bi {
  const line = originalsLine(st, s, org);
  return line ? renderBi(msg("guide.arrivedWords.1", { line: { text: line } })) : b("The goods are in.", "وصلت البضاعة.", "Товары прибыли.");
}

/** The declaration step to the broker, with documents in the importer hasn't sent it yet. */
export const brokerWaitsWords = (st: Pick<State, "orgs">, s: Shipment): Bi => { const n = short(st, s.importer, b("the importer", "المستورد", "импортер")); return renderBi(msg("guide.brokerWaitsWords.1", { n: { text: n } })); };

/** The shipment's exemption from duty, under the body's decision and its reference; and PAI's industrial exemption the
 * importer's certificate covers, to record. */
export function dutyExemptWords(s: Shipment): Bi | undefined {
  const ex = s.dutyExempt;
  if (!ex) return undefined;
  const n = DUTY_BASIS[ex.basis].name;
  return renderBi(msg("guide.dutyExemptWords.1", { n: { text: n, noun: true }, ref: { code: `${ex.ref}` } }));
}
export const industryCoverWords = (n: number): Bi => renderBi(msg("guide.industryCoverWords.1", { n: { code: `${n}` } }));

/** A step's documents, folded: how many, all in; or what happens, with how many. */
export const stepDocsWords = (n: number) => ({
  allIn: renderBi(msg("guide.allIn", { n: { n } })),
  whatHappens: n ? renderBi(msg("guide.stepDocsWords.1", { count: counted("document", n) })) : b("What happens", "ما يحدث", "Что происходит") });

/**
 * A document's line under its step: who asked for it again (customs or an agency, named in full), who issues it or sends
 * it where that isn't the step's own party, and when (from its date, after what it waits for, or due). Undefined when the
 * row says nothing more than its name.
 */
export function guideItemLine(st: State, s: Shipment, it: ChecklistItem, org: string, step: Pick<Step, "who" | "when">, now: number): Bi | undefined {
  const wait = notYet(st, s, it, now), from = isLater(it, s, now) ? availableFrom(it, s) : undefined;
  // (the broker appointment the importer's standing one covers: the file takes its copy once the broker accepts the
  // shipment, actions.ts attachAppointment; manual runs M5 and M6 F48, 12 November: the row read "From you" as if owed)
  const broker = brokerAwaited(s) ?? s.broker;
  const standing = it.type === "MANDATE" && isOpen(it) && !docIn(it) && org === s.importer && broker
    ? (st.mandates ?? []).find((m) => m.importer === s.importer && m.broker === broker && m.state === "active") : undefined;
  // (that the broker hasn't accepted yet is the page's lead, said once: run 1 of the manual runs, 15 November, read it
  // three times on one overview)
  if (standing) return renderBi(msg("guide.guideItemLine.1", { broker: { text: short(st, broker!) } }));
  const parts: Bi[] = [];
  // asked for by customs or an agency: who asked
  if (fromQuestion(it) && isOpen(it)) { const o = st.orgs[customsQuestions(s).find((q) => q.id === rowQuestion(it))?.org ?? CUSTOMS]; if (o) { const n = govName(o); parts.push(renderBi(msg("guide.guideItemLine.2", { n: { text: n } }))); } }
  // a request the importer holds names who issues it; the step names who sends, a row only when it is someone else
  if (toAskOf(it) && it.owner === org && st.orgs[toAskOf(it)!]) parts.push(b(`Issued by ${st.orgs[toAskOf(it)!].short.en}`, `يصدره ${partAr(s, toAskOf(it), st.orgs[toAskOf(it)!].kind)} ${st.orgs[toAskOf(it)!].short.ar}`, `Выдает ${ruOf(st.orgs[toAskOf(it)!].short)}`));
  else if (!(step.who.length === 1 && (step.who[0] === it.owner || step.who[0] === UNNAMED_AGENT))) parts.push(it.owner === org ? b("From you", "منكم", "От вас") : short(st, it.owner));
  // (the step's date is the row's unless it has its own)
  if (isOpen(it) && (wait || dueOf(it)) && !(!wait && dueOf(it) === step.when))
    parts.push(wait && from ? fragment(msg("regulation.triggerText.2", { from: { date: from } })) : wait ? laterWords(it, s, st, true) : fragment(msg("guide.guideItemLine.4", { dueAt: { date: dueOf(it) } })));
  const shown = parts.filter((x) => x.en);
  return shown.length ? b(shown.map((x) => x.en).join(" · "), shown.map((x) => x.ar).join(" · "), shown.map((x) => ruOf(x)).join(" · ")) : undefined;
}

/**
 * Where the money stands on the payment step (guide.tsx paying): the supplier's to present, the bank's to decide, or what
 * the bank decided, as this party reads it. `open`: the bank's documents to open, with no more said (what the importer
 * settles is its next step's at the top of the file: a status shows once); `ask`: what the bank asks the importer, with
 * the documents to open beside it.
 */
/** Financed by the bank, the importer pays nothing now: what it marked is the trust receipt signed, or the Murabaha sale agreed. */
function financedWords(s: Shipment, bank: Bi, said: { on?: string; at: string }): Bi | undefined {
  const fin = financedBy(s), on = said.on ?? said.at;
  return fin === "trust_receipt" ? b(`You marked its trust receipt signed on ${fmtDate(on, "en")}. ${upperFirst(bank.en)} releases the documents against it`, `علّمتم إيصال الأمانة موقّعاً في ${fmtDate(on, "ar")}، ويفرج ${bank.ar} عن المستندات مقابله`, `Вы отметили трастовую расписку подписанной ${fmtDate(on, "ru")}. ${upperFirst(ruOf(bank))} выдает документы под нее`)
    : fin === "murabaha" ? b(`You marked its Murabaha sale agreed on ${fmtDate(on, "en")}. ${upperFirst(bank.en)} records its sale to you, then releases the documents`, `علّمتم بيع المرابحة موافقاً عليه في ${fmtDate(on, "ar")}، ويسجّل ${bank.ar} بيعه لكم ثم يفرج عن المستندات`, `Вы отметили сделку мурабахи согласованной ${fmtDate(on, "ru")}. ${upperFirst(ruOf(bank))} записывает продажу вам, затем выдает документы`)
    : undefined;
}

export function paymentStepWords(st: State, s: Shipment, org: string, nowIso: string): { text?: Bi; open?: string; ask?: string } | undefined {
  const seller = short(st, s.exporter), bank = short(st, s.bank, org === s.importer ? b("your bank", "بنككم", "ваш банк") : b("the importer's bank", "بنك المستورد", "банк импортера"));
  const importer = short(st, s.importer, b("the importer", "المستورد", "импортер"));
  // released by a bank not on Sila, in its own system: the bank's act, as the importer recorded it with its reference
  const r = bankReleaseOf(s);
  if (r) return { text: org === s.importer
    ? fragment(msg("guide.paymentStepWords.1", { bank: { text: bank }, on: { date: r.on }, ref: { code: `${refIn(r.ref)}` } }))
    : fragment(msg("guide.paymentStepWords.2", { bank: { text: bank }, on: { date: r.on }, ref: { code: `${refIn(r.ref)}` }, importer: { text: importer } })) };
  const presented = (st.bankSets ?? []).filter((x) => x.shipment === s.id && !!x.to && !!presentedOn(x) && !replacementOf(x)).sort((a, c) => presentedOn(a)!.localeCompare(presentedOn(c)!));
  const last = presented.at(-1);
  if (!last) {
    const by = s.payment === "lc" ? presentBy(st, s) : undefined;
    const due = presentationDue(st, s, nowIso);
    if (due?.held.length) return { text: renderBi(msg("guide.paymentStepWords.3", { bank: { text: bank }, seller: { text: seller } })) };
    if (due) return { text: fragment(msg("guide.paymentStepWords.4", { seller: { text: seller, owns: true }, bank: { text: bank } })) };
    // a collection: the bank takes it on first, and the documents go to it with the last of them (URC 522 Art. 1(c))
    if (s.payment === "cad") return { text: collectingAnswer(s) === "accepted"
      ? b(`${owns(seller.en)} documents go to ${bank.en} with the last one in. The bank then presents them to ${org === s.importer ? "you" : importer.en}`, `تُرسل مستندات ${seller.ar} إلى ${bank.ar} مع آخرها، ثم يقدّمها البنك ${org === s.importer ? "إليكم" : `إلى ${importer.ar}`}`, `Документы компании ${ruOf(seller)} направляются в ${ruOf(bank)} с поступлением последнего из них. Затем банк представляет их ${org === s.importer ? "вам" : `компании ${ruOf(importer)}`}`)
      : b(`${bank.en} agrees to handle the collection first. ${upperFirst(owns(seller.en))} documents then go to it with the last one in`, `يقبل ${bank.ar} التحصيل أولاً، ثم تُرسل إليه مستندات ${seller.ar} مع آخرها`, `Сначала ${ruOf(bank)} соглашается принять инкассо. Затем документы компании ${ruOf(seller)} направляются ему с поступлением последнего из них`) };
    return { text: renderBi(msg("guide.paymentStepWords.5", { bank: { text: bank }, by: { date: by } })) };
  }
  const act = actsOf(last)?.at(-1);
  // a credit's complying documents, or an accepted draft falling due: to the importer, what it pays and where it stands
  if (act && org === s.importer && ((s.payment === "lc" && act.kind === "complying") || (s.payment === "cad" && s.collection === "da" && act.kind === "accepted"))) {
    const lc = s.payment === "lc", said = lc ? last.drawee : maturityAnswer(last);
    if (said?.pay) return { text: financedWords(s, bank, said) ?? b(`You marked it paid. ${upperFirst(bank.en)} confirms it${lc ? " and releases the documents" : ""}`, `علّمتموه مسدّداً، ويؤكّده ${bank.ar}${lc ? " ويفرج عن المستندات" : ""}`, `Вы отметили оплату. ${upperFirst(ruOf(bank))} подтверждает ее${lc ? " и выдает документы" : ""}`) };
    if (!adviceOf(last) && lc) return { text: renderBi(msg("lead.planOf.164", { owns: { text: bank, owns: true }, requestName: { text: requestName(s) } })) };
    if (said) return { text: renderBi(msg("guide.paymentStepWords.7", { bank: { text: bank } })) };
    return { open: last.id };
  }
  // a collection presented to the importer: to it, what it pays and where its answer stands
  if (act && s.payment === "cad" && org === s.importer && (act.kind === "presented" || act.kind === "unpaid")) {
    const da = s.collection === "da", said = last.drawee;
    if (said?.pay) return { text: (da ? undefined : financedWords(s, bank, said)) ?? (da ? b(`You marked the draft accepted on ${fmtDate(said.on ?? said.at, "en")}. ${upperFirst(bank.en)} releases the documents`, `علّمتم الكمبيالة مقبولة في ${fmtDate(said.on ?? said.at, "ar")}، ويفرج ${bank.ar} عن المستندات`, `Вы отметили тратту акцептованной ${fmtDate(said.on ?? said.at, "ru")}. ${upperFirst(ruOf(bank))} выдает документы`)
      : b(`You marked it paid on ${fmtDate(said.on ?? said.at, "en")}. ${upperFirst(bank.en)} releases the documents once it has the funds`, `علّمتموه مسدّداً في ${fmtDate(said.on ?? said.at, "ar")}، ويفرج ${bank.ar} عن المستندات بعد وصول المبلغ`, `Вы отметили оплату ${fmtDate(said.on ?? said.at, "ru")}. ${upperFirst(ruOf(bank))} выдает документы после поступления средств`)) };
    if (!adviceOf(last) && act.kind === "presented") return { text: renderBi(msg("lead.planOf.164", { owns: { text: bank, owns: true }, requestName: { text: requestName(s) } })) };
    if (act.kind === "unpaid") { const n = actTo(actName(s, act.kind), "importer"); return { text: fragment(msg("guide.paymentStepWords.9", { bank: { text: bank }, n: { text: n }, ref: { code: `${refIn(act.ref)}` } })) }; }
    if (said) return { text: da ? b("You refused to accept the draft", "رفضتم قبول الكمبيالة", "Вы отказались акцептовать тратту") : b("You refused the documents", "رفضتم المستندات", "Вы отказались от документов") };
    // what the bank asks, and for how much, once: here unless the step at the top of the file says it
    const due = adviceOf(last) ? adviceTotal(adviceOf(last)!) : collectionDue(st, last);
    return { ask: last.id, text: da ? fragment(msg("guide.paymentStepWords.10", { bank: { text: bank }, due: { code: due ? `${due}` : "" } })) : fragment(msg("guide.paymentStepWords.12", { due: { key: due ? "yes" : "no" }, bank: { text: bank }, due2: { code: due ? `${due}` : "" } })) };
  }
  // (the bank reading it is "you": its own acts need no name; and the importer or the seller its act names reads "you")
  const mine = org === s.bank, reader = org === s.importer ? "importer" as const : org === s.exporter ? "seller" as const : undefined;
  if (act) { const n = actTo(actName(s, act.kind, actsOf(last)), reader); return { text: fragment(msg("guide.paymentStepWords.13", { mine: { key: mine ? "yes" : "no" }, bank: { text: bank }, n: { text: n }, ref: { code: `${refIn(act.ref)}` } })) }; }
  const w = mine ? toBankYou(s) : toBank(s, bank);
  return { text: fragment(msg("guide.paymentStepWords.11", { w: { text: w }, presentedAt: { date: presentedOn(last)! } })) };
}
