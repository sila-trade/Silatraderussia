import { msg, renderBi, fragment } from "./msg";
import { type Bi, owns, upperFirst, ruOf } from "../i18n";
import { fmtDate } from "../format";
import { creditOf } from "./bank";
import type { Doc, Shipment, State } from "./types";
import { surrenderAsk } from "./bills";
import { docIn, rowDoc } from "./rows";
import { runsForClient } from "./view";
import { advanceReceivedOf, advanceSentOf, cancelAccepted, cancelAnswer, cancelSent, creditCancelOf, financingAnswer, financingGranted, financingOf } from "./money";

// What the cards for a file's single acts say (surrender.tsx, credit-cancel.tsx, financing.tsx, advance-payment.tsx):
// where each stands and the act's title, as functions of the file and of who reads it (the owner, 5 November: every
// sentence about a file is a function in the core, the screens lay it out). The walks call them at every step.

const b = (en: string, ru?: string): Bi => ({ en, ru });
const short = (st: Pick<State, "orgs">, id: string | undefined, or: Bi = b("")): Bi => (id && st.orgs[id]?.short) || or;
const trim = (x: string) => x.replace(/[.\s]+$/, "");

/** The eBL's holder surrenders it for delivery: by its number, as the answer to it reads ("Accept the surrender of eBL
 * FPCL26KHH01104"), never "the eBL for SF-26-01003 for delivery" (manual run 4, M58). */
export const surrenderTitle = (d: { number?: string } | undefined): Bi => b(`Surrender eBL ${d?.number ?? ""} for delivery`.replace("  ", " "), `Сдать электронный коносамент ${d?.number ?? ""} для выдачи груза`.replace("  ", " "));

/** What the eBL's holder asked of this agent or line (surrender.tsx SurrenderAnswer): a surrender for delivery, or paper
 * originals in its place, and the act's title for the answer given. */
export function surrenderAnswerWords(st: Pick<State, "orgs">, s: Shipment, doc: Doc) {
  const ask = surrenderAsk(doc);
  if (!ask) return undefined;
  const by = short(st, ask.by);
  const paper = ask.why === "paper";
  return {
    asked: paper ? b(`${by.en} asks for paper originals in place of the eBL. Issue the paper bill to them and the eBL ends. Or keep it electronic, saying why.`, `${ruOf(by)} просит выдать бумажные оригиналы вместо eBL. Выдайте бумажный коносамент, и действие eBL прекратится, либо оставьте коносамент электронным, указав причину.`)
      : b(`${by.en} surrendered the eBL to you for delivery. Accept it once your charges are settled and issue the delivery order. Or refuse it, saying why.`, `Компания ${ruOf(by)} сдала вам электронный коносамент для выдачи груза. Примите его после оплаты причитающихся вам сборов и выдайте деливери-ордер либо откажите, указав причину.`),
    title: (accept: boolean) => paper ? (accept ? renderBi(msg("acts.surrenderAnswerWords.1", { number: { code: `${doc.number}` } })) : renderBi(msg("acts.surrenderAnswerWords.2", { number: { code: `${doc.number}` } })))
      : accept ? renderBi(msg("acts.surrenderAnswerWords.3", { number: { code: `${doc.number}` } })) : renderBi(msg("acts.surrenderAnswerWords.4", { number: { code: `${doc.number}` } })),
  };
}

/** The importer's request to cancel the credit, where it stands (credit-cancel.tsx): asked, sent by the issuing bank to the
 * beneficiary, and the beneficiary's answer; and each act's title. A credit stands until cancelled with the beneficiary's
 * agreement (UCP 600 Art. 10(a)). */
export function creditCancelWords(st: Pick<State, "orgs" | "docs">, s: Shipment, viewer?: string) {
  const cc = creditCancelOf(s), k = creditOf(st, s);
  if (!cc || !k) return undefined;
  const issuer = st.docs[k.doc]?.submittedBy, bank = short(st, issuer), buyer = short(st, s.importer), seller = short(st, s.exporter);
  // (each said to whoever reads it: its own company is "you")
  const parts = [viewer === s.importer ? b(`You asked on ${fmtDate(cc.at, "en")}: "${trim(cc.reason.en)}."`, `Ваш запрос от ${fmtDate(cc.at, "ru")}: «${trim(ruOf(cc.reason))}».`)
    : b(`${buyer.en} asked on ${fmtDate(cc.at, "en")}: "${trim(cc.reason.en)}."`, `Запрос компании ${ruOf(buyer)} от ${fmtDate(cc.at, "ru")}: «${trim(ruOf(cc.reason))}».`)];
  const sentRef = cancelSent(s)?.ref ? ` (${cancelSent(s)!.ref})` : "";
  if (cancelSent(s)) parts.push(viewer && viewer === issuer ? renderBi(msg("acts.creditCancelWords.1", { seller: { text: seller }, at: { date: cancelSent(s)!.at }, sentRef: { code: `${sentRef}` } }))
    : viewer === s.exporter ? fragment(msg("acts.creditCancelWords.2", { bank: { text: bank }, at: { date: cancelSent(s)!.at }, sentRef: { code: `${sentRef}` } }))
    : fragment(msg("acts.creditCancelWords.3", { bank: { text: bank }, seller: { text: seller }, at: { date: cancelSent(s)!.at }, sentRef: { code: `${sentRef}` } })));
  const said = cancelAnswer(s)?.why, why = said ? b(`: "${trim(said.en)}"`, `: «${trim(said.ru ?? said.en)}»`) : b("");
  if (cancelAnswer(s)) parts.push(viewer === s.exporter ? (cancelAccepted(s) ? renderBi(msg("acts.creditCancelWords.4", { at: { date: cancelAnswer(s)!.at } })) : renderBi(msg("acts.creditCancelWords.5", { why: { text: why } })))
    // (the sentence before names the seller it was sent to: "It agreed", not its name again; audit of 15 November)
    : cancelAccepted(s) ? b(`${cancelSent(s) ? "It" : seller.en} agreed on ${fmtDate(cancelAnswer(s)!.at, "en")}.`, `${cancelSent(s) ? "Бенефициар дал" : `Компания ${ruOf(seller)} дала`} согласие ${fmtDate(cancelAnswer(s)!.at, "ru")}.`)
    : b(`${cancelSent(s) ? "It" : seller.en} keeps the credit${why.en}.`, `${cancelSent(s) ? "Бенефициар не дал" : `Компания ${ruOf(seller)} не дала`} согласия на аннулирование аккредитива${ruOf(why)}.`));
  return {
    title: renderBi(msg("acts.creditCancelWords.6", { doc: { docType: "LC", short: true }, ref: { code: `${k.ref}` } })),
    where: b(parts.map((x) => x.en).join(" "), parts.map((x) => ruOf(x)).join(" ")),
    act: (a: { kind: "send" } | { kind: "answer"; accept: boolean } | { kind: "record"; cancelled: boolean }) => a.kind === "send" ? renderBi(msg("acts.creditCancelWords.7", { ref: { code: `${k.ref}` } }))
      : a.kind === "answer" ? (a.accept ? renderBi(msg("acts.creditCancelWords.8", { ref: { code: `${k.ref}` } })) : renderBi(msg("acts.creditCancelWords.9", { ref: { code: `${k.ref}` } })))
      : a.cancelled ? renderBi(msg("acts.creditCancelWords.10", { ref: { code: `${k.ref}` } })) : renderBi(msg("acts.creditCancelWords.11", { ref: { code: `${k.ref}` } })),
  };
}

/** The financing asked with the file (financing.tsx): where it stands with the bank, said once, and what the importer
 * records from the bank's letter or contract where the bank doesn't work on Sila. */
export function financingWords(st: Pick<State, "orgs">, s: Shipment, viewer?: string) {
  const f = financingOf(s), bank = short(st, s.bank, b("your bank", "ваш банк")), a = financingAnswer(s);
  // (said to the bank itself, its own decision is "you"; the bank's reference with it, granted or declined)
  const own = !!viewer && viewer === s.bank, ref = a?.ref ? ` (${a.ref})` : "";
  const kind = b("Import loan (post-financing)", "Импортный кредит (постфинансирование)");
  return {
    where: !f ? undefined : !a ? (!s.bank ? renderBi(msg("acts.financingWords.1", { at: { date: f.at } }))
      : own ? renderBi(msg("acts.financingWords.2", { at: { date: f.at } })) : renderBi(msg("acts.financingWords.3", { bank: { text: bank }, at: { date: f.at } })))
      : financingGranted(s) ? renderBi(msg("acts.financingWords.granted", { own: { key: own ? "yes" : "no" }, bank: { text: bank }, ref: { code: `${a.ref}` }, due: { date: a.due } }))
      : renderBi(msg("acts.financingWords.declined", { own: { key: own ? "yes" : "no" }, bank: { text: bank }, ref: { code: ref }, reason: { code: trim(a.reason ?? "") } })),
    // the file's key fact: what was asked, and the bank's decision once it is in
    fact: !f ? undefined : !a ? kind : financingGranted(s) ? fragment(msg("acts.financingWords.4", { kind: { text: kind }, bank: { text: bank }, ref: { code: `${ref}` } })) : fragment(msg("acts.financingWords.5", { kind: { text: kind }, bank: { text: bank } })),
    decided: renderBi(msg("acts.financingWords.6", { bank: { text: bank } })),
    letterFirst: renderBi(msg("acts.financingWords.7", { bank: { text: bank, owns: true } })),
    letterTitle: b(`${upperFirst(owns(bank.en))} financing approval`, `Одобрение финансирования: ${ruOf(bank)}`),
  };
}

/** Payment in advance (advance-payment.tsx): the buyer says it has paid, and the seller confirms the money arrived. */
export function advanceWords(st: Pick<State, "orgs" | "docs"> & Partial<Pick<State, "mandates">>, s: Shipment) {
  const seller = short(st, s.exporter, b("the supplier", "поставщик")), imp = short(st, s.importer, b("the importer", "импортер"));
  const sent = s.checklist.find((i) => i.type === "SETTLE" && i.rule === "P-SETTLE" && docIn(i)), d = sent ? rowDoc(st, sent) : undefined;
  const after = b("Confirm once the money is in your account: you are then asked for your shipping documents.", "Подтвердите, когда деньги поступят на ваш счет: после этого у вас запросят отгрузочные документы.");
  return {
    paid: renderBi(msg("acts.advanceWords.1", { seller: { text: seller } })),
    confirmed: advanceReceivedOf(s) ? renderBi(msg("acts.advanceWords.2", { imp: { text: imp, owns: true }, on: { date: advanceReceivedOf(s)!.on } })) : undefined,
    title: fragment(msg("acts.advanceWords.3", { imp: { text: imp, owns: true } })),
    // (what each confirm asks, never a bare "Confirm": RUN-PLAN D420, D427)
    // (a broker running its client's file marks the payment its client made: asked whether the client paid, never itself)
    askPaid: renderBi(msg("acts.advanceWords.4", { seller: { text: seller }, client: { key: runsForClient({ orgs: st.orgs, mandates: st.mandates ?? [] }, s) ? "yes" : "no" } })),
    askReceived: b(`Is ${owns(imp.en)} payment in your account? ${imp.en} is told, and you are asked for your shipping documents.`, `Поступил ли на ваш счет платеж? Плательщик (${ruOf(imp)}) получит уведомление, а у вас запросят отгрузочные документы.`),
    where: d ? fragment(msg("acts.advanceWords.6", { imp: { text: imp }, number: { code: d.number ? `${d.number}` : "" }, at: { date: d.at }, after: { text: after } }))
      : advanceSentOf(s) ? fragment(msg("acts.advanceWords.5", { imp: { text: imp }, on: { date: advanceSentOf(s)!.on }, after: { text: after } })) : after,
  };
}

/**
 * What the signing box calls an act, by who signs it (sign-drawer.tsx): an official act only when customs or an agency
 * decides, and a decision against another party (`danger`) says that party is told with the reason; a company's own act
 * that can't be undone (closing its account) is its company signature, with that warning (audit A6, 9 November: closing a
 * trading company's account read "Official act · Customs" and "a negative decision").
 */
export function signKindWords(tone: "company" | "broker" | "gov" | "admin" | "danger", org?: { kind?: string; short?: Bi }): { kind: Bi; warn?: Bi } {
  const gov = org?.kind === "customs" || org?.kind === "agency";
  const official = org?.kind === "agency" && org.short ? renderBi(msg("acts.signKindWords.1", { v: { text: org.short } })) : b("Official act · Customs", "Официальное действие · Таможня");
  if (tone === "danger") return gov ? { kind: official, warn: b("This is a negative decision. The affected party is notified with the reason you gave.", "Это отрицательное решение. Сторона, которой оно касается, получит уведомление с указанной вами причиной.") }
    : { kind: b("Company signature", "Подпись компании"), warn: b("This can't be undone.", "Это действие нельзя отменить.") };
  if (tone === "gov") return { kind: official };
  if (tone === "admin") return { kind: b("Operator act · Sila operations", "Действие оператора · Sila") };
  if (tone === "broker") return { kind: b("Authorised signatory's signature", "Подпись уполномоченного лица") };
  return { kind: b("Company signature", "Подпись компании") };
}
