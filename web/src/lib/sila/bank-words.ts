import { countOf, msg, renderBi, fragment, counted, edged, type Msg } from "./msg";
import { fileTitle } from "./titles";
import { type Bi, inLangOf, lowerFirst, owns, upperFirst, listIn, ruOf, lowerFirstRu } from "../i18n";
import { fmtDate, fmtMoney, homeDay } from "../format";
import { clock } from "./env";
import { actName, actTo, honouredWords, honourOf, adviceLine, adviceTotal, callsOnFile, chargesOnImporter, creditNames, creditOf, dueFrom, eblWithPresentation, eucp, financedBy, goodsInstructionWhat, importerAsk, type ImporterAsk, instructionWhat, maturityOf, nextActs, payByOf, presentationDue, presentBy, proformaPending, protestOnReturn, refIn, requestName, shortAsked, shortDue, shortIn, shortList, shortOwed, tenorText, type TermRow, titleBankStep, titleNextNow, unpaidAdvice, unpaidInstruction, unpaidInstructionKind } from "./bank";
import { billAmendingDoc, billIssuer, collectAtBank, eblActive, eblHolderOf, eblOf, eblOnFile, eblStage, guaranteeBank, guaranteeGivenBack, guaranteeLine, guaranteeOf, guaranteeStage, holdsActiveEbl, surrenderAsk } from "./bills";
import { docAs, docOn, billOfTitle, CARRIAGE_TYPES, itemsNamed } from "./catalog";
import { agentOf, isOpen, orderBill, transportDoc } from "./engine";
import { orderAwaited } from "./stage";
import { certsToBank } from "./originals";
import { bankJoined, billNotHeld, canPresentNow, mustRegister, unpaidEnded, type Actor } from "./policy";
import { eblReady } from "./kyb";
import { byHand, partyNamed, surrenderee } from "./parties";
import type { BankAct, BankActKind, BankSet, ChecklistItem, Doc, DocType, Shipment, State } from "./types";
import { throughBanks } from "./types";
import { PERIODS, periodText } from "./periods";
import { bankRole, bankSpace, currentDocs, released, runsForClient } from "./view";
import { awaitsConfirm, docIn, keptByImporter, requestUntil, sentBack } from "./rows";
import { actsOf, adviceOf, amendmentOf, autoPresented, bankDeclined, bankHoldOf, bankSettledAt, collectingAnswer, financingAnswer, financingGranted, financingKind, holdingBank, holdInstruction, holdReleased, instructionOf, lastAct, maturityAnswer, presentedOn, receivedOf, replacementOf, setOriginalsSent, shortSent, waiverOf, waives } from "./money";

// What the bank's screens say, as functions of the file and of the bank reading it: the screens lay these out and
// compose none of their own (the owner, 5 November: every sentence about a file is a function in the rules core). The
// walks call them for every party at every step and hold them to what the file says (server/test/journeys.test.ts).

const b = (en: string, ru?: string): Bi => ({ en, ru });
const short = (st: Pick<State, "orgs">, id: string | undefined): Bi => (id && st.orgs[id]?.short) || b("");

/**
 * The card for goods consigned to the bank (bank-acts.tsx GoodsAtBank): released, waiting on
 * the originals, or to release now. `can`: the bank may release them now (policy.ts canReleaseGoods); `to`: the party
 * it releases them to, where the seller named another after the collection ended unpaid (the importer otherwise).
 */
export function goodsAtBankWords(st: Pick<State, "orgs" | "docs"> & Partial<Pick<State, "bankSets" | "papers">>, s: Shipment, org: string, { can, to }: { can: boolean; to?: string }) {
  const hold = bankHoldOf(s);
  if (!hold || holdingBank(s) !== org) return undefined;
  const ended = unpaidEnded({ bankSets: st.bankSets ?? [] }, s, org);
  const imp0 = short(st, s.importer), imp = to?.trim() ? b(to.trim()) : imp0, seller = short(st, s.exporter);
  // a bill of lading to order is endorsed; a waybill or a road or air consignment note takes the bank's release
  const tr = transportDoc(st, s);
  const endorse = tr ? orderBill(tr, s) : billOfTitle(s);
  // the goods taken first against this bank's own shipping guarantee: where it stands, said once (bills.ts)
  const guar = guaranteeBank(s) === org && !!guaranteeStage(s) ? guaranteeLine(st, s, org) : undefined;
  const agent = (s.agent && st.orgs[s.agent]?.short) || agentOf(st, s);
  const body = holdReleased(s) ? undefined
    // (a paper bill is endorsed by the bank that holds it: once the originals presented to it are in; a shipping guarantee
    // is the bank's to give, asked of it, never said as given: audit 15 November, N17)
    : billNotHeld(st, s, org) ? b(`The original bills of lading aren't with you yet: you endorse the bill to ${imp0.en} once you have recorded them received. ${guar ? guar.en : `If the goods arrive first, ${imp0.en} may ask you for a shipping guarantee to take delivery against.`}`, `Оригиналов коносаментов у вас пока нет: когда вы отметите их получение, вы индоссируете коносамент в пользу импортера (${ruOf(imp0)}). ${guar ? ruOf(guar) : `Если товар прибудет раньше, импортер (${ruOf(imp0)}) может обратиться к вам за банковской гарантией на выдачу груза.`}`)
    : !can ? undefined
    // (the seller's instruction on the goods, once given: said with its day, the release form set to it; owner, 13 November)
    : ended && holdInstruction(s) ? (holdInstruction(s)!.kind === "release"
      ? b(`${upperFirst(seller.en)} instructed you on ${fmtDate(holdInstruction(s)!.at, "en")} to release the goods to ${holdInstruction(s)!.to}. ${endorse ? "You endorse the bill of lading to it" : "You give the carrier your release for it"}, and record it under your reference.`, `Компания ${upperFirst(ruOf(seller))} ${fmtDate(holdInstruction(s)!.at, "ru")} поручила вам выдать товар: ${holdInstruction(s)!.to}. ${endorse ? "Вы индоссируете коносамент в пользу этой стороны" : "Вы даете перевозчику разрешение на выдачу товара этой стороне"} и фиксируете это под своим номером.`)
      : renderBi(msg("bank.goodsAtBankWords.2", { seller: { text: seller }, at: { date: holdInstruction(s)!.at } })))
    : ended ? b(`The collection ended unpaid and the goods are at your disposal. Release them where ${seller.en} instructs you: to ${imp0.en} if it pays after all, or to another party it names. ${endorse ? "You endorse the bill of lading" : "You give the carrier your release"}. ${s.mode === "land" ? "The carrier delivers on it" : "The carrier's agent issues the delivery order on it"}.`, `Инкассо завершилось без оплаты, товар находится в вашем распоряжении. Выдайте его по указанию продавца (${ruOf(seller)}): импортеру (${ruOf(imp0)}), если он все же оплатит, или другой стороне, которую назовет продавец. ${endorse ? "Вы индоссируете коносамент" : "Вы даете перевозчику разрешение на выдачу"}. ${s.mode === "land" ? "Перевозчик выдает груз на его основании" : "Агент перевозчика выдает на его основании деливери-ордер"}.`)
    // (under the credit or the collection, releasing the documents releases the goods in the same act: until then the
    // release is the bank's to give early if it chooses, never the screen's lead; when is the bank's call, usually once
    // the importer has settled, earlier on a drawdown of its import loan, say: the owner, 31 October, Sila makes no judgement for
    // the parties)
    : (() => {
      const fin = financingGranted(s) ? financingKind(s) : undefined;
      const once = s.payment === "lc" ? (fin === "trust_receipt" ? b("signed your drawdown request", "подписал ваше заявление на выдачу транша") : b("settled under the credit", "произвел расчет по аккредитиву"))
        : s.collection === "da" ? b("accepted the draft", "акцептовал тратту") : b("paid", "оплатил");
      return b(`They go to ${imp.en} with the documents, usually once it has ${once.en}. When is your call. ${endorse ? "You endorse the bill of lading to it" : "You give the carrier your release"}, and ${guar ? `it hands an original to ${agent.en}. ${guar.en}` : `${s.mode === "land" ? "the carrier delivers on it" : "the carrier's agent issues the delivery order on it"}.`}`, `Товар переходит к импортеру (${ruOf(imp)}) вместе с документами, обычно после того, как он ${ruOf(once)}. Момент выдачи определяете вы. ${endorse ? "Вы индоссируете коносамент в его пользу" : "Вы даете перевозчику разрешение на выдачу"}, и ${guar ? `импортер передает оригинал агенту (${ruOf(agent)}). ${ruOf(guar)}` : `${s.mode === "land" ? "перевозчик выдает груз на его основании" : "агент перевозчика выдает на его основании деливери-ордер"}.`}`);
    })();
  return {
    ended, endorse,
    body,
    // the party the seller named for the goods, which the release form is set to
    instructedTo: ended && holdInstruction(s)?.kind === "release" ? holdInstruction(s)!.to : undefined,
    released: holdReleased(s) ? ((to: Bi) => renderBi(msg("lead.planOf.293", { partyNamed: { text: to } })))(holdReleased(s)!.to ? partyNamed(st, holdReleased(s)!.to!) : imp0) : undefined,
    toImporter: renderBi(msg("bank.goodsAtBankWords.4", { imp0: { text: imp0 } })),
    button: endorse ? renderBi(msg("bank.goodsAtBankWords.5", { imp: { text: imp } })) : renderBi(msg("bank.goodsAtBankWords.6", { imp: { text: imp } })),
    signTitle: endorse ? renderBi(msg("bank.goodsAtBankWords.7", { bill: { docType: "BL" }, id: { code: `${s.id}` }, imp: { text: imp } }), { st, s }) : renderBi(msg("bank.goodsAtBankWords.8", { id: { code: `${s.id}` }, imp: { text: imp } })),
    releasedTo: imp,
  };
}

type Readable = Pick<State, "orgs" | "docs" | "people">;
const both = (f: (l: "en" | "ru") => string): Bi => ({ en: f("en"), ru: f("ru") });

/** Where a set's originals are before the bank holds them, to follow a line ("…. Originals not sent yet"); nothing once it does. */
function originalsWords(st: Pick<State, "docs">, s: Shipment, set: BankSet, you: boolean, waitSaid: boolean): Bi {
  // (an eBL on the register with no certificate on paper: the eBL reaching the bank is the set received; the bank reads
  // it of itself, and not at all beside a status that already says it waits for it: run L12, D476)
  const onReg = eblOnFile(st, s) && !certsToBank(st, s, set.docs).length;
  return receivedOf(set) ? b("") : onReg ? waitSaid ? b("") : you ? b(". Received once the eBL reaches you", ". Получение отмечается, когда eBL поступит к вам") : b(". Received once the eBL reaches it", ". Получение отмечается, когда eBL поступит в банк")
    : setOriginalsSent(set) ? fragment(msg("bank.originalsWords.1", { courier: { code: `${setOriginalsSent(set)!.courier ?? ""}` }, at: { date: setOriginalsSent(set)!.at } }))
    : waitSaid ? b("") : b(". Originals not sent yet", ". Оригиналы еще не отправлены");
}

/** Where a presented set stands, in one line: the bank, and its latest act with its reference (bank-acts.tsx setStanding). */
export function setStandingWords(st: Pick<State, "orgs" | "docs">, s: Shipment, set: BankSet, org: string, waitSaid = false): Bi {
  if (!set.to) return b("");
  if (replacementOf(set)) return renderBi(msg("bank.setStandingWords.1", { replacedBy: { code: `${replacementOf(set)}` } }));
  const bank = short(st, set.to);
  const last = actsOf(set)?.[actsOf(set)!.length - 1];
  // before the bank holds the originals: where they are
  // (an eBL on the register with no certificate on paper: the eBL reaching the bank is the set received)
  const orig = originalsWords(st, s, set, set.to === org, waitSaid);
  if (!last) { const w = set.to === org ? toBankYou(s) : toBank(s, bank); return renderBi(msg("bank.setStandingWords.2", { w: { text: w }, presentedAt: { date: presentedOn(set) }, orig: { text: orig } })); }
  const reader = org === s.importer ? "importer" as const : org === s.exporter ? "seller" as const : undefined;
  const act = actTo(actName(s, last.kind, actsOf(set), undefined, honourOf(st, s, set)), reader, collectAtBank(st, s));
  return both((l) => `${set.to === org ? "" : `${inLangOf(bank, l)}: `}${inLangOf(act, l)}${last.ref ? ` · ${last.ref}` : ""}`);
}

/**
 * The seller's documents reaching the buyer's bank, in the trade's words: under a credit the seller presents them to it
 * (UCP 600 Art. 2); under a collection it sends them to it for collection, and only the bank presents them, to the
 * importer (URC 522 Art. 3, 5; the owner, 8 November: "if wording needs fixing then fix it").
 */
export const toBank = (s: Pick<Shipment, "payment">, to: Bi): Bi =>
  s.payment === "lc" ? renderBi(msg("bank.setStandingWords.3", { to: { text: to } })) : renderBi(msg("bank.setStandingWords.4", { to: { text: to } }));
/** The label for the buyer's bank on the seller's set: the bank presented to, under a credit; the collecting bank. */
export const toBankLabel = (s: Pick<Shipment, "payment">): Bi => s.payment === "lc" ? b("Presented to", "Кому представлено") : b("Collecting bank", "Инкассирующий банк");
/**
 * Whether a company on the file works on Sila, as its card says it (party.tsx): a bank that hasn't joined the file is
 * never e-mailed by Sila, and works from the link its customer sends it (B7, 8 November: its card said Sila e-mailed it).
 */
export function onSilaWords(st: Pick<State, "orgs" | "requests" | "bankSets" | "docs">, s: Shipment, id: string, viewer: string): { on: Bi; email: Bi } {
  const o = st.orgs[id];
  if (o?.kind === "bank" && !o.member && !bankJoined(st, s, id)) return {
    on: viewer === s.importer ? b("Not yet: works from the link you send it", "Пока нет: работает по ссылке, которую вы ему направите")
      : renderBi(msg("bank.onSilaWords.1", { importer: { text: short(st, s.importer) } })),
    email: b("Its e-mail", "Адрес электронной почты банка") };
  return { on: o?.member ? b("Yes", "Да") : b("Not yet: works from the links Sila e-mails", "Пока нет: работает по ссылкам из писем Sila"), email: b("Sila e-mails", "Письма направляет Sila") };
}
/** The same, to the bank itself. */
export const toBankYou = (s: Pick<Shipment, "payment">): Bi =>
  s.payment === "lc" ? b("Presented to you", "Представлено вам") : b("Sent to you for collection", "Отправлено вам на инкассо");

/**
 * A set's way through the banks as one party reads it (bank-acts.tsx SetAtBank): presented to the buyer's bank, its
 * originals sent and received, each act the bank recorded, the applicant's answer to a refusal, the seller's instruction.
 */
export function setAtBankWords(st: Readable, s: Shipment, set: BankSet, org: string) {
  const imp = short(st, s.importer), bank = short(st, s.bank), seller = short(st, s.exporter), to = short(st, set.to);
  const credit = s.payment === "lc";
  const onReg = eblOnFile(st, s) && !certsToBank(st, s, set.docs).length;
  return {
    // (before it is presented: where it goes)
    sub: set.to ? undefined : s.bank ? credit ? renderBi(msg("bank.setAtBankWords.1", { bank: { text: bank }, imp: { text: imp, owns: true } }))
        : renderBi(msg("bank.setAtBankWords.2", { bank: { text: bank }, imp: { text: imp, owns: true } }))
      : renderBi(msg("bank.setAtBankWords.unnamed", { named: { key: s.importer && st.orgs[s.importer] ? "yes" : "no" }, imp: { text: imp }, credit: { key: credit ? "yes" : "no" } })),
    presentedTo: toBank(s, to),
    presentedBy: both((l) => `${inLangOf(short(st, set.org), l)}${set.through ? (l === "en" ? `, through ${set.through}` : `, через ${set.through}`) : ""}`),
    originalsSent: setOriginalsSent(set) ? renderBi(msg("bank.setAtBankWords.9", { courier: { code: `${setOriginalsSent(set)!.courier ?? ""}` } })) : undefined,
    // (under eUCP the presentation in Sila is received at once: the paper, if sent beside it, is its own step)
    received: receivedOf(set) ? (onReg ? b("eBL received", "eBL получен") : eucp(st, s) ? b("Presentation received", "Представление получено") : b("Originals received", "Оригиналы получены")) : undefined,
    // (each act as the reader reads it: the importer is presented to, the others read the bank's record)
    acts: (actsOf(set) ?? []).map((x, i, all) => x.kind === "presented" && org === s.importer
      ? s.collection === "da" ? b("Presented to you for acceptance", "Представлено вам для акцепта")
        : financedBy(s) === "trust_receipt" ? b("Presented to you for payment from the import loan", "Представлено вам для оплаты за счет импортного кредита") : b("Presented to you for payment", "Представлено вам для оплаты")
      // (and the party an act names reads itself as "you": "documents released to you", "returned to you", as its
      // e-mail says it; the importer's page read "released to the importer", audit of 15 November)
      : actTo(actName(s, x.kind, all.slice(0, i + 1), undefined, honourOf(st, s, set)), org === s.importer ? "importer" : org === set.org ? "seller" : undefined, collectAtBank(st, s))),
    // (the applicant's own answer, read by it, is its own: "You waived", the full walks of 10 November; a past act among
    // the set's record, as the step says it: "… waived the discrepancies", by-hand review of 30 November)
    waiver: waiverOf(set) ? (org === s.importer
      ? waives(set) ? b("You waived the discrepancies", "Вы отказались от возражений по расхождениям") : b("You didn't waive the discrepancies", "Вы не отказались от возражений по расхождениям")
      : ((k: "lead.planOf.279" | "lead.planOf.281") => b(renderBi(msg(k, { name: { code: imp.en } })).en, ruOf(renderBi(msg(k, { name: { code: ruOf(imp) } })))))(waives(set) ? "lead.planOf.279" : "lead.planOf.281")) : undefined,
    shortSent: shortSent(set) ? renderBi(msg("bank.setAtBankWords.5", { courier: { code: `${shortSent(set)!.courier}` } })) : undefined,
    replaced: replacementOf(set) ? renderBi(msg("bank.setAtBankWords.6", { replacedBy: { code: `${replacementOf(set)}` } })) : undefined,
    instructionBy: instructionOf(set) ? renderBi(msg("bank.setAtBankWords.7", { seller: { text: seller, owns: true } })) : undefined,
    instruction: instructionOf(set) ? both((l) => `${upperFirst(instructionWhat(st, s, set, instructionOf(set)!)[l] ?? instructionWhat(st, s, set, instructionOf(set)!).en)}${instructionOf(set)!.note ? ` · ${instructionOf(set)!.note}` : ""}`) : undefined,
    // (with an eBL on the file the documents are released by endorsing it to the importer)
    toEndorse: renderBi(msg("bank.setAtBankWords.8", { imp: { text: imp } })),
    standing: setStandingWords(st, s, set, org),
  };
}

/** A draft's maturity, after the act that records it (the bank's step rows). */
export const actMatures = (x: Pick<BankAct, "maturity" | "tenorDue"> | undefined): Bi | undefined =>
  x?.maturity ? edged(fragment(msg("bank.actMatures.1", { maturity: { date: x.maturity } })), " ", tenorOff(x)) : undefined;
/** Beside an accepted draft's maturity, wherever it shows: the day the tenor in the seller's instruction gives, where the
 * bank recorded another (" (the tenor in the collection instruction gives 10 Jan 2027)"; manual run E6, file D). */
export const tenorOff = (x: Pick<BankAct, "tenorDue"> | undefined): Bi => x?.tenorDue ? edged(fragment(msg("bank.tenorOff", { due: { date: x.tenorDue } })), " ", "") : b("");
/** A bank act's finished line wherever it shows (the bank's steps, a set's page): who, its reference, its day, and an
 * accepted draft's maturity (manual run E6, F14: the set page left the maturity off the acceptance the bank recorded). */
export const actMeta = (x: Pick<BankAct, "ref" | "at" | "maturity" | "tenorDue">, who?: Bi): { who?: Bi; ref?: string; at: string; extra?: Bi } =>
  ({ ...(who ? { who } : {}), ref: x.ref || undefined, at: x.at, ...(actMatures(x) ? { extra: actMatures(x) } : {}) });

/** The set the collecting bank works on: the latest presented to it, neither replaced nor declined. */
export const collectionSetOf = (st: Partial<Pick<State, "bankSets">>, s: Shipment, bank: string) =>
  (st.bankSets ?? []).filter((x) => x.shipment === s.id && x.to === bank && !replacementOf(x) && !bankDeclined(x)).sort((a, z) => (presentedOn(z) ?? "").localeCompare(presentedOn(a) ?? ""))[0];

/** Sila presented the set for the seller, its documents signed and the last listed one in (bank.ts autoPresent). */
export const presentedBySila = (s: Shipment, set: BankSet) => autoPresented(set) || s.events.some((e) => e.actor.en === "Sila" && e.action.en.includes(`(set ${set.id})`));

/**
 * The collecting bank's steps under a documentary collection (bank-acts.tsx CollectionSteps, URC 522): take it on, the
 * seller's documents in, presented to the importer for payment or acceptance, its answer, the draft paid at maturity,
 * the proceeds remitted. Every sentence the bank's page says about where the collection stands, for the bank reading it.
 */
export function collectionStepsWords(st: Readable & Partial<Pick<State, "bankSets">>, s: Shipment, bank: string, now: number = clock()) {
  if (s.payment !== "cad" || s.bank !== bank) return undefined;
  const imp = short(st, s.importer), sel = short(st, s.exporter);
  const set = collectionSetOf(st, s, bank);
  const act = (k: BankActKind) => lastAct(set, k);
  const da = s.collection === "da";
  // the documents the collection lists, each as it stands on the file (bank.ts callsOnFile)
  const listed = callsOnFile(st, s);
  const names = listed.map((c) => (c.item ? c.item.label : docAs(s, c.doc, c.type)));
  const inCount = listed.filter((c) => c.in).length;
  // a waybill (or a bill made out straight to the importer) gives the bank no hold on the goods: the carrier delivers to the consignee
  const tr = set ? set.docs.map((id) => st.docs[id]).find((d) => !!d && CARRIAGE_TYPES.includes(d.type)) : transportDoc(st, s);
  const noHold = !!tr && !orderBill(tr, s) && (!tr.consignee || tr.consignee === s.importer) && holdingBank(s) !== bank;
  const toPay = da ? b("for acceptance of the draft", "для акцепта тратты") : b("for payment", "для оплаты");
  // the seller's instruction once it went unpaid (the importer's own answer, paid or refused, is the bank's step that
  // leads the file: said there once, never again on this card, run K3 on Test, 10 November)
  const ins = set ? unpaidInstruction(set) : undefined;
  // with an eBL on the file, endorsing it to the importer is the release (and records the acceptance): never apart from it
  const viaEbl = eblActive(st, s);
  const note = ins?.note ? `. ${ins.note}` : "";
  // (under the step its heading names the seller in: "The seller's instruction", never its name again)
  const instructed = ins && set ? renderBi(msg("bank.collectionStepsWords.1", { at: { date: ins.at }, ins: { text: ((w) => b(upperFirst(w.en), w.ru && upperFirst(w.ru)))(instructionWhat(st, s, set, ins)) }, note: { code: `${note}` } })) : undefined;
  // financed by the bank: the importer's drawdown request, in place of the payment
  const fin = financedBy(s);
  const due = maturityAnswer(set);
  const maturity = set ? maturityOf(set) : undefined;
  // what ended the collection, said on the step it ended: the documents returned unpaid, or the accepted draft unpaid
  // at maturity and what went back (actName: protested, where it was)
  const take = da ? "accepted" : "released", back = act("returned"), acts = actsOf(set) ?? [];
  // (or released to the importer, or another party, on the seller's instruction: manual run E6, F10)
  const endedBy = back ?? act("delivered");
  const settleEnded = !act(take) && endedBy ? actName(s, endedBy.kind, acts) : undefined;
  const draftEnded = !act("dishonoured") ? undefined : back
    ? renderBi(msg("bank.collectionStepsWords.2", { dishonoured: { text: actName(s, "dishonoured") }, acts: { text: actName(s, "returned", acts) } }))
    : actName(s, "dishonoured");
  return {
    title: da ? b("Documents against acceptance", "Документы против акцепта") : b("Documents against payment", "Документы против платежа"),
    instructed,
    // the set as it came in: who sent it, and when
    // (each signed by the company that sent it into Sila: the seller's own, the carrier's bill its carrier's; manual run
    // M5 F33, 12 November: "the seller signed each" over a bill its carrier signed)
    sentBy: !set ? undefined : presentedBySila(s, set) ? set.docs.every((id) => st.docs[id]?.submittedBy === s.exporter)
      ? renderBi(msg("bank.collectionStepsWords.3", { presentedAt: { date: presentedOn(set) } }))
      : renderBi(msg("bank.collectionStepsWords.4", { presentedAt: { date: presentedOn(set) } }))
      : renderBi(msg("bank.collectionStepsWords.27", { presentedAt: { date: presentedOn(set) }, through: { code: set.through ? `${set.through}` : "" } })),
    // (the paper on its way: the courier and its tracking number, as the seller marked them, until the bank marks the
    // originals received; manual run 04, the bank's step said nothing of the parcel the seller had sent)
    originals: set && !receivedOf(set) && setOriginalsSent(set)?.courier ? renderBi(msg("bank.collectionStepsWords.originalsSent", { courier: { code: setOriginalsSent(set)!.courier! },
      at: { date: setOriginalsSent(set)!.at }, hasRef: { key: setOriginalsSent(set)!.ref ? "yes" : "no" }, ref: { code: setOriginalsSent(set)!.ref ?? "" } })) : undefined,
    printSet: set ? renderBi(msg("bank.collectionStepsWords.5", { id: { code: `${set.id}` } })) : undefined,
    noHold: noHold ? renderBi(msg("bank.collectionStepsWords.6", { type: { docType: tr!.type }, imp: { text: imp } }), { st, s }) : undefined,
    matures: (["accepted"] as const).map((k) => actMatures(act(k))),
    agree: { name: b("Agree to handle the collection", "Согласиться принять инкассо"), done: b("You agreed to handle the collection", "Вы согласились принять инкассо") },
    docs: {
      name: renderBi(msg("bank.collectionStepsWords.7", { sel: { text: sel, owns: true } })), done: renderBi(msg("bank.collectionStepsWords.8", { sel: { text: sel, owns: true } })),
      // (only what they are: when they reach it the lead says, comingAsReadyWords; manual run M9 F99, 13 November)
      hint: renderBi(msg("bank.collectionStepsWords.lists", { names: { list: names.map((x) => ({ text: x, noun: true as const })), join: "bare" } })),
      // (before the set reaches the bank: how many of the listed documents are in)
      count: set ? undefined : inCount === listed.length
        ? s.collectionTerms ? fragment(msg("bank.collectionStepsWords.29", { length: { key: (listed.length === 1) ? "yes" : "no" }, count: counted("document", listed.length) }))
          : fragment(msg("bank.collectionStepsWords.30", { length: { key: (listed.length === 1) ? "yes" : "no" }, da: { key: da ? "yes" : "no" }, count: counted("document", listed.length) }))
        : renderBi(msg("bank.collectionStepsWords.inOf", { in: { n: inCount }, total: { n: listed.length }, one: { key: inCount === 1 ? "yes" : "no" }, instr: { key: s.collectionTerms ? "no" : "yes" } })),
      // each listed document, and who it comes from where that isn't the seller
      list: listed.map((c, i) => ({ name: names[i], from: !c.in && c.item && c.item.owner !== s.exporter ? renderBi(msg("bank.collectionStepsWords.9", { owner: { text: short(st, c.item.owner) } })) : undefined })),
    },
    present: {
      name: renderBi(msg("bank.collectionStepsWords.10", { imp: { text: imp }, toPay: { text: toPay, noun: true } })), done: renderBi(msg("bank.setStandingWords.3", { to: { text: imp } })),
      hint: renderBi(msg("bank.collectionStepsWords.12", { requestName: { text: requestName(s) } })),
      // (what follows presenting is the list's next steps, each saying its own: never narrated here, RUN-PLAN D431)
    },
    // the importer's answer: accepts the draft (D/A), or pays, or takes the bank's financing in place of paying (D/P)
    settle: da ? {
      name: renderBi(msg("bank.collectionStepsWords.13", { imp: { text: imp, owns: true } })), done: b("Draft accepted, documents released", "Тратта акцептована, документы выданы"),
      hint: b("You release the documents against the importer's acceptance of the draft, with its maturity date.", "Вы выдаете документы против акцепта тратты импортером с указанием срока платежа."),
      recorded: b("Recorded not accepted", "Отмечен неакцепт"), ended: settleEnded,
      record: viaEbl ? renderBi(msg("bank.collectionStepsWords.14", { imp: { text: imp, owns: true } })) : renderBi(msg("bank.collectionStepsWords.15", { imp: { text: imp, owns: true } })),
    } : {
      name: fin === "trust_receipt" ? renderBi(msg("bank.collectionStepsWords.17", { imp: { text: imp, owns: true } })) : renderBi(msg("bank.collectionStepsWords.18", { imp: { text: imp, owns: true } })),
      done: fin === "trust_receipt" ? renderBi(msg("bank.collectionStepsWords.20", { imp: { text: imp } })) : renderBi(msg("bank.collectionStepsWords.21", { imp: { text: imp } })),
      hint: fin === "trust_receipt" ? b("You pay for the documents from the loan and release them once the importer has signed the drawdown request.", "Вы оплачиваете документы за счет кредита и выдаете их после того, как импортер подпишет заявление на выдачу транша.") : b("You hand over the documents once the importer pays.", "Вы выдаете документы после оплаты импортером."),
      recorded: b("Recorded unpaid", "Отмечена неоплата"), ended: settleEnded,
      record: viaEbl ? renderBi(msg("bank.collectionStepsWords.14", { imp: { text: imp, owns: true } })) : renderBi(msg("bank.collectionStepsWords.23", { imp: { text: imp, owns: true } })),
    },
    // (D/A) the accepted draft at maturity: paid, or dishonoured
    draft: !da ? undefined : {
      name: b("Payment of the draft", "Оплата тратты"), done: b("Draft paid", "Тратта оплачена"), recorded: b("Recorded dishonoured", "Отмечена неоплата тратты"), ended: draftEnded,
      body: act("dishonoured") ? undefined
        : due ? due.pay ? b(`${imp.en} marked it paid on ${fmtDate(due.on ?? due.at, "en")}${due.ref ? `, its reference ${due.ref}` : ""}. Once the funds are with you, record the payment.`, `Импортер ${ruOf(imp)} отметил оплату ${fmtDate(due.on ?? due.at, "ru")}${due.ref ? `, номер ${due.ref}` : ""}. Когда средства поступят к вам, отметьте получение платежа.`)
          : fragment(msg("bank.collectionStepsWords.28", { imp: { text: imp }, reason: { code: `${due.reason ?? ""}` } }))
        : undefined,
      // (before it falls due only: from then on the step in hand says it fell due, plan.ts; both read "It fell due on 30
      // Dec … It falls due on 30 Dec", release run 353's walks, D468)
      fallsDue: !act("dishonoured") && !due && maturity && homeDay(maturity) > homeDay(now) ? renderBi(msg("bank.collectionStepsWords.24", { maturity: { date: maturity } })) : undefined,
    },
    remit: {
      name: renderBi(msg("bank.collectionStepsWords.25", { sel: { text: sel } })), done: renderBi(msg("bank.collectionStepsWords.26", { sel: { text: sel } })),
      // (in full where the collection charges are the importer's, as the step in hand says it: plan.ts, manual run 23)
      hint: fin ? b("From your financing, without delay, less your charges.", "За счет вашего финансирования, незамедлительно, за вычетом ваших комиссий.")
        : chargesOnImporter(s, set) ? b("Once paid, without delay, in full: the collection charges are the importer's.", "После оплаты — незамедлительно и в полной сумме: комиссии за инкассо несет импортер.")
        : b("Once paid, without delay, less your charges.", "После оплаты — незамедлительно, за вычетом ваших комиссий."),
    },
  };
}

// ---- The forms on a set and on a collection (bank-acts.tsx): what each says about the file, for the party filling it.

/** A number of documents, as a count reads (a set's line, a signature's field). */
export const docsCount = (n: number): Bi => countOf("document", n);

/** The seller sends a set's originals (or what the collecting bank advised it lacks) to the bank it went to. */
export function sendOriginalsWords(st: Pick<State, "orgs" | "docs">, s: Shipment, set: BankSet) {
  const bank = short(st, set.to), by = s.payment === "lc" ? presentBy(st, s) : undefined, owed = shortOwed(set);
  return {
    // (under eUCP paper beside the presentation is the seller's choice)
    also: renderBi(msg("bank.sendOriginalsWords.1", { bank: { text: bank } })),
    title: owed ? renderBi(msg("bank.sendOriginalsWords.2", { bank: { text: bank } })) : renderBi(msg("bank.sendOriginalsWords.3", { bank: { text: bank } })),
    sub: owed ? shortList(st, s, set) : s.payment === "lc" ? renderBi(msg("bank.sendOriginalsWords.4", { by: { date: by } }))
      : b("It presents the originals to the importer.", "Он представляет оригиналы импортеру."),
  };
}

/** The bank records a set's originals received (bank-acts.tsx ReceiveOriginalsForm): its heading and line on the set's
 * own page. Inside the collection's step list (`inSteps`) the form is its fields alone: the step in hand heads it and
 * says what comes of them, and the form said both again under it (run L5 on Test, 11 November; D448). */
export function receiveOriginalsWords(st: Pick<State, "docs">, s: Shipment, set: BankSet, inSteps?: boolean): { title?: Bi; sub?: Bi } {
  if (inSteps) return {};
  const later = shortDue(set), paper = s.payment === "lc" && eucp(st, s);
  return {
    title: later ? b("Record the documents you advised of received", "Отметить получение документов, о которых вы уведомили") : paper ? b("Record the paper originals received", "Отметить получение бумажных оригиналов") : b("Record the originals received", "Отметить получение оригиналов"),
    sub: later ? shortList(st, s, set, false) : paper ? b("The seller sent them beside the documents presented here under eUCP. You may examine at once; your five banking days run from their receipt.", "Продавец направил их в дополнение к документам, представленным здесь по eUCP. Проверку можно начать сразу; пять банковских дней отсчитываются с даты их получения.")
      : s.payment === "lc" ? b("You examine them within five banking days of receipt.", "Срок проверки — пять банковских дней с даты получения.") : b("Then present them to the importer.", "Затем представьте их импортеру."),
  };
}

/** The importer's record of what it did at the bank (or its refusal), as one line among the bank's acts. `due`: at the
 * accepted draft's maturity. Read by the importer, it is its own act ("You marked the draft accepted"): its set's page
 * named it in the third person while its file said "You" (the review of 10 November). */
export function draweeSaidWords(st: Pick<State, "orgs"> & Partial<Pick<State, "people">>, s: Shipment, set: BankSet, due?: boolean, org?: string): Bi | undefined {
  const d = due ? maturityAnswer(set) : set.drawee;
  if (!d) return undefined;
  const imp = short(st, s.importer), da = s.collection === "da" && !due, lc = s.payment === "lc", fin = financedBy(s);
  // the day it says it did it, only where that isn't the day it marked it: its row's line gives who marked it and when
  // (run K3 on Test, 10 November: "You marked the request as paid on 11 Nov 2026" over "Klim Kurganov · 11 Nov 2026, 01:56")
  const onDay = !!d.on && fmtDate(d.on, "en") !== fmtDate(d.at, "en");
  const on = (l: "en" | "ru") => (!onDay ? "" : l === "en" ? ` on ${fmtDate(d.on!, "en")}` : ` ${fmtDate(d.on!, "ru")}`), theirs = d.ref ? renderBi(msg("bank.draweeSaidWords.1", { ref: { code: `${d.ref}` } })) : b("");
  // the broker recording it for its client off Sila signs it, and is named as the one who marked it (audit R2-93)
  const by = st.people?.[d.by]?.org, rep = !!by && by !== s.importer && by === s.broker ? short(st, by) : undefined;
  const you = org === (rep ? s.broker : s.importer);
  // who marked it, refuses or won't pay: the importer by name, its customs representative for it, or "you" on its own screens
  const who = (l: "en" | "ru") => (l === "en" ? (you ? "You" : rep ? `${rep.en}, for ${imp.en},` : imp.en) : you ? "Вы" : rep ? `Таможенный представитель ${ruOf(rep)} за клиента ${ruOf(imp)}` : `Импортер ${ruOf(imp)}`);
  const forClient = (l: "en" | "ru") => (you && rep ? (l === "en" ? " for your client" : " за клиента") : "");
  const marked = (en: string, ru?: string) => b(`${who("en")} marked ${en}${forClient("en")}`, `${who("ru")} ${you ? "отметили" : "отметил"}${forClient("ru")} ${ru ?? en}`);
  // (a done row, in the past as every other: "You refused to accept the draft"; manual run M3, F38)
  const refuses = (en: string, ru?: string) => b(
    rep ? (you ? `Your client refused ${en} (you recorded it)` : `${imp.en} refused ${en} (recorded by ${rep.en})`) : `${you ? "You" : imp.en} refused ${en}`,
    `${who("ru")} ${rep ? (you ? "отметили отказ клиента" : "отметил отказ") : you ? "отказались" : "отказался"} ${ru ?? en}`);
  return d.pay
    ? due ? marked(`the draft paid${on("en")}${theirs.en}`, `тратту как оплаченную${on("ru")}${ruOf(theirs)}`)
      : da ? marked(`the draft accepted${on("en")}`, `тратту как акцептованную${on("ru")}`)
      : fin === "trust_receipt" ? marked(`the drawdown request signed${on("en")}${theirs.en}`, `заявление на выдачу транша как подписанное${on("ru")}${ruOf(theirs)}`)
      : lc ? marked(`the request as settled${on("en")}${theirs.en}`, `требование как исполненное${on("ru")}${ruOf(theirs)}`)
      : marked(`the request as paid${on("en")}${theirs.en}`, `требование как оплаченное${on("ru")}${ruOf(theirs)}`)
    : due ? refuses("to pay the accepted draft", "от оплаты акцептованной тратты")
      : da ? refuses("to accept the draft", "от акцепта тратты") : refuses("the documents", "от принятия документов");
}

/** The bank's advice on a set, as a line among its acts: what it asks and by when, and the document to open. */
export function adviceWords(st: Pick<State, "orgs">, s: Shipment, set: BankSet) {
  const adv = adviceOf(set);
  if (!adv) return undefined;
  const bank = short(st, set.to), da = s.payment === "cad" && s.collection === "da", fin = financedBy(s), total = adviceTotal(adv), what = requestName(s);
  const asks = both((l) => `${da ? (l === "en" ? `Draft for ${total?.en ?? ""}` : `Тратта на сумму ${total ? ruOf(total) : ""}`) : l === "en" ? total.en : ruOf(total)}${!adv.payBy ? ""
    : fin === "trust_receipt" ? (l === "en" ? `, loan repaid by ${fmtDate(adv.payBy, "en")}` : `, кредит погашается до ${fmtDate(adv.payBy, "ru")}`)
    : `,${payByOf(adv.payBy)[l]}`}`);
  return {
    asks,
    open: fin === "trust_receipt" ? b("Open the drawdown request", "Открыть заявление на выдачу транша") : b("Open the request", "Открыть требование"),
    // (with the presentation it went with)
    inline: renderBi(msg("check.place.same", { doc: { text: what }, here: { text: asks } })),
    title: renderBi(msg("bank.adviceWords.2", { bank: { text: bank, owns: true }, what: { text: what } })),
  };
}

/**
 * The importer's bank sends its advice (bank-acts.tsx SendAdvice): under a collection it presents the documents to the
 * importer (again, on the seller's new terms); a new one takes the last one's place while the importer hasn't answered.
 */
export function sendAdviceWords(st: Pick<State, "orgs" | "bankSets">, s: Shipment, set: BankSet) {
  const buyer = short(st, s.importer);
  const presenting = s.payment === "cad" && nextActs(s, set, st.bankSets).includes("presented");
  const again = presenting && (actsOf(set) ?? []).some((x) => x.kind === "unpaid");
  const da = s.payment === "cad" && s.collection === "da", lc = s.payment === "lc";
  // (financed by the bank: what it sends is the drawdown request the importer signs)
  const fin = financedBy(s), what = requestName(s), anew = !!adviceOf(set) && !presenting;
  return {
    // (in a step list the form says no title, and its line only when a new one would take the last one's place)
    anew,
    title: presenting ? again ? renderBi(msg("bank.sendAdviceWords.1", { buyer: { text: buyer } })) : renderBi(msg("bank.sendAdviceWords.2", { buyer: { text: buyer } }))
      : adviceOf(set) ? (fin ? renderBi(msg("bank.sendAdviceWords.3", { what: { text: what } })) : b("Send a new request", "Направить новое требование")) : renderBi(msg("bank.sendAdviceWords.4", { buyer: { text: buyer }, what: { text: what } })),
    sub: presenting ? renderBi(msg("bank.sendAdviceWords.5", { what: { text: what } }))
      // (until the importer answers it, a new one can replace the last)
      : adviceOf(set) ? b(`Until the importer answers ${adviceOf(set)!.ref ?? `your ${fin ? what.en : "request"}`}, you can send a new ${fin ? what.en : "request"} in its place.`, `Пока импортер не ответил на ${adviceOf(set)!.ref ?? (fin ? ruOf(what) : "ваше требование")}, вы можете направить вместо него ${fin ? `новый документ «${lowerFirstRu(ruOf(what))}»` : "новое требование"}.`)
      : fin === "trust_receipt" ? b("Upload it as your system issues it. The importer signs it with you and marks it here, then you pay for the documents from the loan and release them.", "Загрузите его в том виде, в каком его формирует ваша система. Импортер подписывает его у вас и отмечает здесь, затем вы оплачиваете документы за счет кредита и выдаете их.")
      : b(`Upload it as your system issues it. The importer ${lc ? "settles" : da ? "accepts the draft" : "pays"} on it through you, and marks it here.`, `Загрузите его в том виде, в каком его формирует ваша система. Импортер ${lc ? "производит расчет" : da ? "акцептует тратту" : "производит платеж"} по нему через вас и отмечает это здесь.`),
    button: anew ? (fin ? renderBi(msg("bank.sendAdviceWords.6", { what: { text: what } })) : b("Upload a new request", "Загрузить новое требование")) : fin ? renderBi(msg("bank.sendAdviceWords.7", { what: { text: what } })) : b("Upload the request", "Загрузить требование"),
    sheetTitle: renderBi(msg("bank.sendAdviceWords.8", { what: { text: what }, buyer: { text: buyer } })),
    // (named as what it is: a request for payment or for acceptance, or the drawdown request)
    sheetName: b(upperFirst(what.en), upperFirst(ruOf(what))),
    about: fin === "trust_receipt" ? renderBi(msg("bank.sendAdviceWords.9", { lc: { key: lc ? "yes" : "no" }, buyer: { text: buyer } }))
      : da ? b("The bank's request to accept the draft, as its system issues it. It goes to the importer with the documents.", "Требование банка об акцепте тратты в том виде, в каком его формирует система банка. Оно направляется импортеру вместе с документами.") : undefined,
    withIt: !presenting ? undefined : fin === "trust_receipt" ? b("The documents, released on the drawdown", "Документы, выданные по траншу")
      : renderBi(msg("bank.sendAdviceWords.10", { da: { key: da ? "yes" : "no" } })),
  };
}

/**
 * What the importer's bank asks of it, as the bank's advice states it (bank-acts.tsx PresentationAnswer): the bill to
 * pay, the draft to accept or the drawdown request to sign; or, under a collection, refuse.
 */
/** The line over the importer's answer to its bank's request, as it answers: what it is asked, or, marking it done, the
 * question it confirms; refusing, none: the reason box is the whole of it (manual run E6, F16: "Pay USD 45,585 by ...
 * Then mark it paid" stood over the refusal). */
export const answerLine = (w: { what?: Bi; confirm: Bi }, mode: "" | "done" | "refuse"): Bi | undefined =>
  mode === "refuse" ? undefined : mode === "done" ? w.confirm : w.what;

export function presentationAnswerWords(st: Pick<State, "orgs"> & Partial<Pick<State, "mandates">>, s: Shipment, set: BankSet) {
  const ask = importerAsk(s, set);
  if (!ask) return undefined;
  const w = answerWords(st, s, set, ask);
  // the broker answering for its client off Sila: the client pays or accepts at the bank, the broker records it (audit R2-92)
  if (!runsForClient({ orgs: st.orgs, mandates: st.mandates ?? [] }, s) || financedBy(s) === "trust_receipt") return w;
  const adv = adviceOf(set), p = { ask: { key: ask }, total: { money: adv?.amount, currency: adv?.currency }, bank: { text: short(st, set.to) } };
  // (the accepted draft at maturity: the client, the drawee, pays it; audit Obs-10l)
  if (ask === "maturity") return { ...w, confirm: renderBi(msg("bank.presentationAnswerWords.client.maturity.confirm", { ...p, adv: { key: adv ? "yes" : "no" } })),
    what: w.what && renderBi(msg("bank.presentationAnswerWords.client.maturity.what", { ...p, adv: { key: adv ? "yes" : "no" }, matures: { date: maturityOf(set) } })) };
  return { ...w, refuse: renderBi(msg("bank.presentationAnswerWords.client.refuse", { ask: { key: ask } })),
    confirm: renderBi(msg("bank.presentationAnswerWords.client.confirm", p)), what: w.what && renderBi(msg("bank.presentationAnswerWords.client.what", p)) };
}

function answerWords(st: Pick<State, "orgs">, s: Shipment, set: BankSet, ask: NonNullable<ReturnType<typeof importerAsk>>) {
  const bank = short(st, set.to), seller = short(st, s.exporter);
  const adv = adviceOf(set), matures = maturityOf(set), total = adv ? adviceTotal(adv) : undefined;
  const said = ask === "maturity" ? maturityAnswer(set) : set.drawee;
  const fin0 = ask === "settle" || ask === "pay" ? financedBy(s) : undefined;
  // financed by the bank: the importer signs its drawdown request, and pays nothing now
  const fin = ask !== "accept" ? financedBy(s) : undefined;
  const by = (l: "en" | "ru") => inLangOf(payByOf(adv?.payBy), l);
  // (under financing, the day on the bank's document is the day the loan is repaid: never a day to sign by)
  const repaid = adv?.payBy ?? financingAnswer(s)?.due, rb = (l: "en" | "ru") => (repaid ? (l === "en" ? ` by ${fmtDate(repaid, "en")}` : ` до ${fmtDate(repaid, "ru")}`) : "");
  return {
    refuse: ask === "maturity" ? b("Tell the bank you won't pay", "Сообщить банку об отказе от платежа") : ask === "accept" ? b("Refuse to accept", "Отказаться от акцепта") : b("Refuse the documents", "Отказаться от принятия документов"),
    mark: fin0 === "trust_receipt" ? b("Mark it signed", "Отметить подписанным")
      : ask === "accept" ? b("Mark it accepted", "Отметить акцептованной") : ask === "settle" ? b("Mark it settled", "Отметить расчет произведенным") : b("Mark it paid", "Отметить оплаченным"),
    // asked before the mark goes, in place of what it is asked (the bank acts on it): what was done, and what follows (run
    // K3 on Test, 10 November: a bare "Confirm" under the same instruction)
    confirm: fin0 === "trust_receipt" ? renderBi(msg("bank.presentationAnswerWords.2", { bank: { text: bank, owns: true } }))
      : ask === "accept" ? renderBi(msg("bank.presentationAnswerWords.3", { bank: { text: bank } }))
      : ask === "maturity" ? renderBi(msg("bank.presentationAnswerWords.9", { total: { money: adv?.amount, currency: adv?.currency }, bank: { text: bank }, adv: { key: adv ? "yes" : "no" } }))
      // (the amount where the bank's request states it; without one, what it is for)
      : ask === "settle" ? renderBi(msg("bank.presentationAnswerWords.10", { total: { money: adv?.amount, currency: adv?.currency }, bank: { text: bank } }))
      : renderBi(msg("bank.presentationAnswerWords.paid", { total: { money: adv?.amount, currency: adv?.currency }, bank: { text: bank } })),
    why: renderBi(msg("bank.presentationAnswerWords.4", { bank: { text: bank }, seller: { text: seller } })),
    sendTo: renderBi(msg("bank.presentationAnswerWords.5", { bank: { text: bank } })),
    // no advice yet: nothing to pay against (the accepted draft at maturity is paid on the advice given with it)
    waiting: !adv && ask !== "maturity" ? { title: renderBi(msg("lead.planOf.164", { owns: { text: bank, owns: true }, requestName: { text: requestName(s) } })), body: renderBi(msg("bank.presentationAnswerWords.7", { bank: { text: bank }, requestName: { text: requestName(s) } })) } : undefined,
    what: !adv && ask !== "maturity" ? undefined
      : fin === "trust_receipt" ? b(`Sign ${owns(bank.en)} drawdown request for ${total?.en ?? ""}. Its import loan pays for the documents, and you repay the loan${rb("en")}. Then mark it signed, and the bank releases the documents to you.`, `Подпишите заявление на выдачу транша, сформированное банком ${ruOf(bank)}, на сумму ${total ? ruOf(total) : ""}. Документы оплачиваются за счет импортного кредита банка, а вы погашаете кредит${rb("ru")}. Затем отметьте заявление подписанным, и банк выдаст вам документы.`)
      : ask === "maturity" ? renderBi(msg("bank.presentationAnswerWords.11", { total: { money: adv?.amount, currency: adv?.currency }, matures: { date: matures }, bank: { text: bank }, adv: { key: adv ? "yes" : "no" } }))
      : ask === "accept" ? b(`Sign your acceptance on the draft at ${bank.en}${by("en")}, then mark it accepted. The bank releases the documents to you against it.`, `Подпишите акцепт тратты в банке ${ruOf(bank)}${by("ru")}, затем отметьте тратту акцептованной. Банк выдаст вам документы против акцепта.`)
      : b(`Pay ${total?.en ?? ""}${by("en")} through ${bank.en}, at the branch or in its online banking, as its request says. Then mark it ${ask === "settle" ? "settled" : "paid"}: the bank releases the documents to you once it has the funds.`, `Оплатите ${total ? ruOf(total) : ""}${by("ru")} через банк ${ruOf(bank)} — в отделении или через интернет-банк, как указано в требовании банка. Затем отметьте ${ask === "settle" ? "расчет произведенным" : "оплату произведенной"}: банк выдаст вам документы после поступления средств.`),
    // (refused before: under acceptance the documents went to the importer with its acceptance, the bank holds the accepted draft)
    // (the refusal itself is the row above it, with its day: draweeSaidWords; F38)
    refused: !said || said.pay ? undefined : ask === "maturity" ? renderBi(msg("bank.presentationAnswerWords.8", { bank: { text: bank } }))
      : renderBi(msg("bank.presentationAnswerWords.still", { bank: { text: bank }, accept: { key: ask === "accept" ? "yes" : "no" } })),
  };
}

const UNPAID_DO: Record<NonNullable<Shipment["collectionTerms"]>["onUnpaid"], Bi> = {
  hold: b("Keep holding the documents", "Продолжать хранить документы"),
  return: b("Return the documents", "Вернуть документы"),
  protest: b("Have the draft protested and return the documents", "Опротестовать тратту и вернуть документы"),
};
/** What the seller's collection instruction tells the bank to do if unpaid (or the draft not accepted). */
export const unpaidDo = (k: NonNullable<Shipment["collectionTerms"]>["onUnpaid"]): Bi => UNPAID_DO[k];

/** The seller's collection instruction in one line, as the collecting bank acts on it (URC 522 Art. 4): proceeds,
 * charges, what it does if unpaid, the tenor, the protest. `bare`: under its own heading, so it opens the sentence. */
export function collectionTermsLine(s: Shipment, bare?: boolean): Bi | undefined {
  const k = s.collectionTerms;
  if (!k) return undefined;
  const da = s.collection === "da";
  // (one short sentence each; protest only where there is a draft to protest: under D/P what the bank does if unpaid,
  // under D/A if the draft isn't accepted, and apart, at maturity)
  // (`again`: the draft just named by the condition isn't named a second time, "If the draft isn't accepted, have it
  // protested": audit of 15 November)
  const again = da && k.onUnpaid === "protest";
  // (the remitting bank once: the account the proceeds go to names its bank already, "Bank of China, Yiwu Branch, SWIFT
  // BKCHCNBJ92A, Bank of China, Yiwu Branch", audit Obs-7i)
  const remitting = k.remitting && !k.account.toLowerCase().includes(k.remitting.trim().toLowerCase()) ? k.remitting : undefined;
  const en = `proceeds to ${k.account}${remitting ? `, ${remitting}` : ""}. Charges for the ${k.charges === "drawee" ? "importer" : "seller"}.${k.tenor ? ` Draft at ${tenorText(k.tenor).en}.` : ""} If ${da ? "the draft isn't accepted" : "unpaid"}, ${again ? "have it protested and return the documents" : lowerFirst(UNPAID_DO[k.onUnpaid].en)}.${da ? k.protest ? " The draft is protested if unpaid at maturity." : " No protest at maturity." : ""}`;
  return b(bare ? upperFirst(en) : en,
    // (URC 522: the proceeds' account, who bears the charges, the draft's tenor, what the bank does if unpaid or not
    // accepted, and the protest)
    (() => { const ru = `выручка зачисляется на счет ${k.account}${remitting ? `, ${remitting}` : ""}. Расходы несет ${k.charges === "drawee" ? "импортер" : "продавец"}.${k.tenor ? ` Тратта сроком ${ruOf(tenorText(k.tenor))}.` : ""} ${da ? "При неакцепте тратты" : "При неплатеже"} — ${again ? "опротестовать ее и вернуть документы" : lowerFirstRu(ruOf(UNPAID_DO[k.onUnpaid]))}.${da ? k.protest ? " При неплатеже в срок тратта опротестовывается." : " При неплатеже в срок протест не совершается." : ""}`; return bare ? upperFirst(ru) : ru; })());
}

/** The seller's collection instruction, its form and its line (bank-acts.tsx CollectionTerms). `can`: it may still give
 * or change it; `editing`: its form is open. */
export function collectionTermsWords(st: Pick<State, "orgs">, s: Shipment, { can, editing }: { can: boolean; editing?: boolean }) {
  const k = s.collectionTerms, da = s.collection === "da";
  const bank = s.bank ? short(st, s.bank) : b("the collecting bank", "инкассирующий банк");
  return {
    sub: can && (!k || editing) ? renderBi(msg("bank.collectionTermsWords.1", { bank: { text: bank } })) : !k ? undefined
      : can ? renderBi(msg("bank.collectionTermsWords.2", { at: { date: k.at }, bank: { text: bank } }))
      // (sent only once a bank takes the collection: one that declined it had nothing; manual run M9, 13 November)
      : !s.bank ? renderBi(msg("bank.collectionTermsWords.3", { at: { date: k.at }, importer: { text: short(st, s.importer) } }))
      : renderBi(msg("bank.collectionTermsWords.4", { at: { date: k.at } })),
    ifUnpaid: renderBi(msg("bank.collectionTermsWords.ifUnpaid", { da: { key: da ? "yes" : "no" } })),
    signTitle: renderBi(msg("bank.collectionTermsWords.5", { bank: { text: bank } })),
    line: collectionTermsLine(s, true),
  };
}

/** The seller instructs its collecting bank once the collection went unpaid (bank-acts.tsx InstructBank, URC 522 Art. 26(c)(iii)). */
/** The seller's instruction on goods consigned to its collecting bank, once the collection ended unpaid (actions.ts
 * instructBankOnGoods): what the dialog says and the instruction in words, as the bank acts on it. */
export function goodsInstructionWords(st: Pick<State, "orgs">, s: Shipment) {
  const bank = short(st, holdingBank(s)), imp = short(st, s.importer);
  return {
    title: renderBi(msg("bank.goodsInstructionWords.1", { bank: { text: bank } })),
    sub: renderBi(msg("bank.goodsInstructionWords.2", { bank: { text: bank } })),
    release: b("Release them to a party you name", "Выдать их указанной вами стороне"),
    keep: b("Keep them at your disposal", "Хранить их в вашем распоряжении"),
    to: b("Released to: name and address", "Кому выдать: наименование и адрес"),
    importer: imp,
    signTitle: renderBi(msg("bank.goodsInstructionWords.3", { bank: { text: bank }, id: { code: `${s.id}` } })),
    what: (kind: "release" | "keep", to?: string) => goodsInstructionWhat({ kind, to }),
  };
}
export function instructBankWords(st: Pick<State, "orgs" | "docs">, s: Shipment, set: BankSet) {
  const bank = short(st, set.to), dishonoured = unpaidAdvice(set)?.kind === "dishonoured", cur = dueFrom(st, set)?.currency ?? "";
  return {
    title: renderBi(msg("bank.instructBankWords.1", { bank: { text: bank } })),
    sub: renderBi(msg("bank.instructBankWords.2", { bank: { text: bank } })),
    signTitle: renderBi(msg("bank.instructBankWords.3", { bank: { text: bank }, id: { code: `${set.id}` } })),
    kinds: {
      hold: dishonoured ? b("Hold the draft", "Хранить тратту") : b("Hold the documents", "Хранить документы"),
      amend: b("Present again on new terms", "Представить повторно на новых условиях"),
      deliver: b("Release to a party you name", "Выдать указанной вами стороне"),
      return: dishonoured ? b("Return the draft", "Вернуть тратту") : b("Return the documents", "Вернуть документы"),
      // (unpaid under D/P the documents are still at the bank, and go back with the protested draft; dishonoured at
      // maturity only the accepted draft is left to return: audit of 15 November)
      protest: dishonoured ? b("Protest the draft and return it", "Опротестовать тратту и вернуть ее") : b("Protest the draft and return the documents", "Опротестовать тратту и вернуть документы"),
    },
    newAmount: renderBi(msg("bank.instructBankWords.4", { cur: { code: cur ? `${cur}` : "" } })),
    against: renderBi(msg("bank.instructBankWords.5", { cur: { code: cur ? `${cur}` : "" } })),
  };
}
/** An instruction to the collecting bank as it reads, opening its sentence (the form's line and its signature's field). */
export const instructionLine = (st: Pick<State, "docs">, s: Shipment, set: BankSet, ins: NonNullable<BankSet["instruction"]>): Bi => {
  const w = instructionWhat(st, s, set, ins);
  return b(upperFirst(w.en), upperFirst(ruOf(w)));
};

/** The applicant answers its bank's refusal (bank-acts.tsx WaiverAnswer, UCP 600 Art. 16(b)). */
export function waiverAnswerWords(st: Pick<State, "orgs">, set: BankSet) {
  const bank = short(st, set.to);
  return {
    title: renderBi(msg("bank.waiverAnswerWords.1", { bank: { text: bank, owns: true } })),
    body: renderBi(msg("bank.waiverAnswerWords.2", { bank: { text: bank } })),
    waive: renderBi(msg("bank.waiverAnswerWords.3", { id: { code: `${set.id}` } })),
    keep: renderBi(msg("bank.waiverAnswerWords.4", { id: { code: `${set.id}` } })),
  };
}

/** The seller presents its set to the buyer's bank (bank-acts.tsx PresentButton). */
export function presentSetWords(st: Pick<State, "orgs" | "docs">, s: Shipment, set: BankSet) {
  const bank = short(st, s.bank), last = s.payment === "lc" ? presentBy(st, s) : undefined;
  const own = s.sellerBank ? st.orgs[s.sellerBank]?.name ?? b("") : undefined;
  return {
    button: s.payment === "lc" ? renderBi(msg("bank.presentSetWords.1", { bank: { text: bank } })) : renderBi(msg("bank.presentSetWords.2", { bank: { text: bank } })),
    title: s.payment === "lc" ? renderBi(msg("bank.presentSetWords.3", { id: { code: `${set.id}` }, bank: { text: bank } })) : renderBi(msg("bank.presentSetWords.4", { id: { code: `${set.id}` }, bank: { text: bank } })),
    body: s.payment === "lc" ? renderBi(msg("bank.presentSetWords.5", { bank: { text: bank } }))
      : s.collection === "da" ? renderBi(msg("bank.presentSetWords.6", { draft: { docType: "BOE" }, bank: { text: bank } }), { st, s })
      : renderBi(msg("bank.presentSetWords.7", { bank: { text: bank } })),
    // the last day to present under the credit: 21 days after shipment, or its own period, and never after it expires
    by: last ? renderBi(msg("bank.presentSetWords.8", { last: { date: last } })) : undefined,
    // (the bank it gave when it made the set isn't asked again)
    through: own ? renderBi(msg("bank.presentSetWords.9", { own: { text: own } })) : set.bank ? renderBi(msg("bank.presentSetWords.10", { bank: { code: `${set.bank}` } })) : undefined,
    signTitle: s.payment === "lc" ? renderBi(msg("bank.presentSetWords.11", { id: { code: `${set.id}` }, bank: { text: bank } })) : renderBi(msg("bank.presentSetWords.12", { id: { code: `${set.id}` }, bank: { text: bank } })),
    docs: docsCount(set.docs.length),
  };
}

/** The bank records what it did with a set (bank-acts.tsx RecordAct): the last day to examine, the seller's instruction
 * it acts on, and what it signs. `pick`: the act it records. */
export function recordActWords(st: Pick<State, "orgs" | "docs">, s: Shipment, set: BankSet, pick: BankActKind) {
  const ins = unpaidInstruction(set), seller = short(st, s.exporter);
  // (a collection's documents returned where the seller called for the draft to be protested: the bank signs to both)
  const name = actName(s, pick, actsOf(set), pick === "returned" && protestOnReturn(s, set), honourOf(st, s, set));
  return {
    name,
    instruction: ins && (pick === "delivered" || (pick === "presented" && unpaidInstructionKind(set) === "amend")) ? both((l) => `${l === "en" ? `${owns(seller.en)} instruction` : `Инструкция продавца (${ruOf(seller)})`}: ${instructionWhat(st, s, set, ins)[l] ?? instructionWhat(st, s, set, ins).en}.`) : undefined,
    // (goods consigned to this bank go to the importer with the documents' release: what it signs says so, as the act
    // does it; manual run 16, M164: "Documents released to the importer" released the air cargo consigned to it too)
    signTitle: renderBi(msg("bank.recordActWords.1", { v: { text: name }, id: { code: `${set.id}` },
      goods: { key: (pick === "released" || pick === "accepted") && !!bankHoldOf(s) && !holdReleased(s) && holdingBank(s) === set.to ? "yes" : "no" } })),
  };
}

/**
 * The issuing bank's decision on a presentation (bank-acts.tsx RecordAct): in the trade's words, the bank examining and
 * deciding, nothing chosen for it (UCP 600 Arts. 14-16). `undefined` where the acts aren't that decision.
 */
export function decisionWords(st: Pick<State, "orgs">, s: Shipment, acts: BankActKind[]) {
  if (!acts.includes("complying") || !acts.includes("discrepant")) return undefined;
  const imp = short(st, s.importer);
  const options: Partial<Record<BankActKind, { name: Bi; sub: Bi }>> = {
    complying: { name: b("They comply: honour", "Соответствуют: исполнить"),
      sub: renderBi(msg("bank.decisionWords.1", { imp: { text: imp } })) },
    discrepant: { name: b("They don't comply: refuse", "Не соответствуют: отказать"),
      sub: b("List every discrepancy in this one notice, and say what you do with the documents.", "Перечислите все расхождения в одном уведомлении и укажите, как вы распоряжаетесь документами.") },
  };
  return { title: b("Your decision on the documents", "Ваше решение по документам"), options };
}

/** Who a credit asks the transport document to be made out to (field 46A), in words. */
const CONSIGNEE_ASKED = { order_issuing_bank: b("To the order of the issuing bank", "Приказу банка-эмитента"), issuing_bank: b("The issuing bank", "Банк-эмитент"), applicant: b("The applicant", "Приказодатель"), order_shipper: b("To the shipper's order, endorsed", "Приказу грузоотправителя, с индоссаментом") } as const;
/**
 * What an amended credit changes against the credit as it stood, field by field as the documents state them, its
 * partial shipments (field 43P) and its tolerance on the amount (39A) included (B1, 8 Nov: an amendment allowing
 * partial shipments listed nothing).
 */
export function creditChanges(was: Doc, now: Doc): { label: Bi; was: Bi; now: Bi }[] {
  const same = (x: string) => b(x), none = b("—");
  const amount = (x: Doc) => (x.total === undefined ? none : b(fmtMoney(x.total, x.currency, "en"), fmtMoney(x.total, x.currency, "ru")));
  const day = (v?: string) => (v ? b(fmtDate(v, "en"), fmtDate(v, "ru")) : none);
  const calls = (x: Doc) => (x.calls?.length ? b(listIn(x.calls.map((t) => docOn(null, t).en), "en", { things: true, and: false }), listIn(x.calls.map((t) => ruOf(docOn(null, t))), "ru", { things: true, and: false })) : none);
  const rows: [Bi, (x: Doc) => Bi, (x: Doc) => string][] = [
    [b("Amount", "Сумма"), amount, (x) => `${x.currency ?? ""}${x.total ?? ""}`],
    [b("Tolerance on the amount", "Допуск по сумме"), (x) => (x.tolerance ? same(`±${x.tolerance}%`) : none), (x) => String(x.tolerance ?? "")],
    [b("Rules", "Правила"), (x) => (x.rules ? same(x.rules) : none), (x) => x.rules ?? ""],
    [b("Latest shipment", "Последняя дата отгрузки"), (x) => day(x.latestShipment), (x) => x.latestShipment?.slice(0, 10) ?? ""],
    [b("Expiry", "Срок действия"), (x) => day(x.validUntil), (x) => x.validUntil?.slice(0, 10) ?? ""],
    [b("Partial shipments", "Частичные отгрузки"), (x) => (x.partials === "allowed" ? b("Allowed", "Разрешены") : x.partials === "not allowed" ? b("Not allowed", "Не разрешены") : none), (x) => x.partials ?? ""],
    [b("Transshipment", "Перегрузка"), (x) => (x.transship === "allowed" ? b("Allowed", "Разрешена") : x.transship === "not allowed" ? b("Not allowed", "Не разрешена") : none), (x) => x.transship ?? ""],
    [b("Available with", "Исполняется в"), (x) => (x.availableWith ? same(x.availableWith) : none), (x) => x.availableWith ?? ""],
    [b("Honoured (field 41a)", "Исполнение (поле 41a)"), (x) => (x.availableBy ? honouredWords(x.availableBy, x.tenorDays !== undefined && x.tenorFrom ? { days: x.tenorDays, from: x.tenorFrom } : undefined, x.transferable) : none),
      (x) => [x.availableBy, x.tenorDays, x.tenorFrom, x.transferable].join("|")],
    // (the documents called for are a set: the same ones in another order change nothing)
    [b("Documents called for", "Требуемые документы"), calls, (x) => [...(x.calls ?? [])].sort().join()],
    [b("Insurance cover", "Страховое покрытие"), (x) => (x.cover ? same(`${x.cover}%`) : none), (x) => String(x.cover ?? "")],
    [b("Days to present", "Срок представления, дней"), (x) => (x.presentationDays ? same(String(x.presentationDays)) : none), (x) => String(x.presentationDays ?? "")],
    [b("Consignee asked for", "Грузополучатель по условиям аккредитива"), (x) => (x.consigneeAsked ? CONSIGNEE_ASKED[x.consigneeAsked] : none), (x) => x.consigneeAsked ?? ""],
  ];
  return rows.filter(([, , key]) => key(was) !== key(now)).map(([label, f]) => ({ label, was: f(was), now: f(now) }));
}

/** The beneficiary answers an amendment to its credit (bank-acts.tsx AmendmentAnswer, UCP 600 Art. 10). */
export function amendmentWords(st: Pick<State, "orgs">, d: Doc) {
  const bank = short(st, d.submittedBy), no = amendmentOf(d)?.no ?? "";
  return {
    title: renderBi(msg("bank.amendmentWords.title", { no: { code: `${no}` }, lc: { docType: "LC", short: true }, number: { code: d.number ?? "" } })),
    body: renderBi(msg("bank.amendmentWords.1", { bank: { text: bank } })),
    accept: renderBi(msg("bank.amendmentWords.2", { no: { code: `${no}` } })),
    reject: renderBi(msg("bank.amendmentWords.3", { no: { code: `${no}` } })),
  };
}

/** The bank named for a collection takes it on, or declines it (bank-acts.tsx AnswerCollection). */
export function answerCollectionWords(st: Pick<State, "orgs">, s: Shipment) {
  const imp = short(st, s.importer), sel = short(st, s.exporter);
  return {
    body: b(`${sel.en} sends its documents through you to ${imp.en}, ${s.collection === "da" ? "against acceptance of a draft" : "against payment"}.`, `Компания ${ruOf(sel)} направляет через вас свои документы компании ${ruOf(imp)} ${s.collection === "da" ? "против акцепта тратты" : "против платежа"}.`),
    why: renderBi(msg("bank.answerCollectionWords.1", { imp: { text: imp } })),
  };
}

// ---- The seller's presentation to the buyer's bank, and the bank before anything reaches it (bank-present.tsx).

/** Where one document the credit (or the collection) calls for stands, as `org` reads it: in, being corrected or
 * confirmed, still to send, or from whom it comes (bank-present.tsx Calls). */
export function callStatus(st: Pick<State, "orgs">, c: { item?: ChecklistItem; in: boolean }, org: string, named?: string, held = false): Bi {
  const it = c.item, who = it ? short(st, it.owner) : b("");
  // the reader's own documents: what it still does, not its own name
  const mine = !!it && it.owner === org;
  return c.in ? b("In", "Получен")
    : sentBack(it) ? (mine ? b("To correct", "Требуется исправление") : renderBi(msg("bank.callStatus.1", { who: { text: who } })))
    // in, with a read its sender still confirms: it counts once confirmed
    : awaitsConfirm(it) ? (mine ? b("To confirm", "Требуется подтверждение") : renderBi(msg("bank.callStatus.2", { who: { text: who } })))
    // (from the company the block over the rows names already, `named`: the row says only that it isn't in; manual run
    // M1, F8: "Marmara Boru Sanayi's documents reach you …" over four rows "From Marmara Boru Sanayi")
    // (its own, held until the order, the deal or the payment it waits for: not asked of it yet, manual run 26)
    : mine ? (held ? b("Not asked yet", "Еще не запрошен") : b("To send", "Нужно направить")) : it && it.owner === named ? b("Not in yet", "Еще не получен") : it && who.en ? renderBi(msg("bank.callStatus.3", { who: { text: who } })) : b("Not asked yet", "Еще не запрошен");
}

/** The latest set presented to the file's bank, not replaced by a later one. */
export const presentedSetOf = (st: Partial<Pick<State, "bankSets">>, s: Shipment) => (st.bankSets ?? []).filter((x) => x.shipment === s.id && !!x.to && x.to === s.bank && !replacementOf(x))
  .sort((a, z) => (presentedOn(a) ?? "").localeCompare(presentedOn(z) ?? "")).at(-1);

/**
 * The seller's card for its presentation to the buyer's bank (bank-present.tsx PresentToBank): the documents go to the
 * bank as they come in and are presented with the last; held where Sila's pre-check found something; then where the bank
 * stands on them. `due`: what presentationDue gives now; `eblGoes`: the eBL goes with them.
 */
/**
 * What the seller does with documents Sila's check holds back from the bank: correct them, have the credit amended, or
 * present them as they are and let the bank decide (UCP 600 Art. 16). One sentence, read by the step leading the page
 * (plan.ts) and by the card under it (presentToBankWords), so the page says it once: the lead said "Correct the
 * documents you can, and ask … to have the credit amended for the rest" and the card "Correct the document, and ask …
 * to have the credit amended for the rest" (manual run E5, F36).
 */
export function heldNext(held: { credit?: boolean }[], buyer: Bi): Bi {
  return held.every((r) => r.credit) ? renderBi(msg("lead.planOf.748", { name: { text: buyer } }))
    : held.some((r) => r.credit) ? renderBi(msg("lead.planOf.749", { name: { text: buyer } }))
    : renderBi(msg("lead.planOf.750"));
}

export function presentToBankWords(st: Pick<State, "orgs" | "docs" | "bankSets">, s: Shipment, org: string, due: { held: { credit?: boolean }[] } | undefined, eblGoes: boolean) {
  const lc = s.payment === "lc";
  const bank = short(st, s.bank), buyer = s.importer && st.orgs[s.importer] ? short(st, s.importer) : b("the buyer", "покупатель");
  const set = presentedSetOf(st, s);
  const last = lc ? presentBy(st, s) : undefined, ref = creditOf(st, s)?.ref;
  if (set && !due) {
    const standing = setStandingWords(st, s, set, org);
    return {
      presented: true as const,
      title: toBank(s, bank),
      // (when they went to it: the title says where, and the step above where they stand, the originals and the bank's
      // acts; the line said both again, run K3 on Test, 11 November)
      sub: presentedOn(set) && !replacementOf(set) ? renderBi(msg("bank.presentToBankWords.1", { presentedAt: { date: presentedOn(set) } })) : standing,
    };
  }
  const held = due?.held ?? [];
  return {
    presented: false as const,
    title: s.bank ? renderBi(msg("bank.presentToBankWords.2", { bank: { text: bank } })) : b("Your documents for the bank", "Ваши документы для банка"),
    sub: !s.bank ? b(`They go to ${owns(buyer.en)} bank once it names it.`, `Документы будут направлены в банк покупателя (${ruOf(buyer)}), когда он его укажет.`)
      // (held: the step leading the page says what Sila found, the rows each finding: D475)
      : held.length ? undefined
      : due ? b("All in.", "Все получены.")
      : !lc && collectingAnswer(s) !== "accepted" ? b("They go to the bank once it agrees to handle the collection.", "Документы будут направлены в банк, когда он согласится принять инкассо.")
      // (a collection's documents go with the seller's instruction, URC 522 Art. 4)
      : !lc && !s.collectionTerms ? b("They go to the bank with your collection instruction, once you give it.", "Документы будут направлены в банк вместе с вашим инкассовым поручением, когда вы его оформите.")
      : b(`Each goes to the bank as it comes in. With the last one they are ${lc ? `presented under ${ref ?? "the credit"}` : "sent for collection"}, and ${lc ? "it checks them" : "it presents them to the buyer"}.${last ? ` Last day: ${fmtDate(last, "en")}.` : ""}`, `Документы направляются в банк по мере поступления. С поступлением последнего они ${lc ? `представляются по аккредитиву${ref ? ` ${ref}` : ""}` : "направляются на инкассо"}, и ${lc ? "банк их проверяет" : "банк представляет их покупателю"}.${last ? ` Последний день представления: ${fmtDate(last, "ru")}.` : ""}`),
    // held by the pre-check: correct, have the credit amended, or present them as they are (the bank decides)
    heldWhat: held.length ? heldNext(held, buyer) : undefined,
    button: !lc ? held.length ? (eblGoes ? b("Send them as they are, with the eBL", "Направить в текущем виде, вместе с eBL") : b("Send them as they are", "Направить в текущем виде"))
        : eblGoes ? renderBi(msg("bank.presentToBankWords.4", { bank: { text: bank } })) : renderBi(msg("bank.presentToBankWords.5", { bank: { text: bank } }))
      : held.length ? (eblGoes ? b("Present them as they are, with the eBL", "Представить в текущем виде, вместе с eBL") : b("Present them as they are", "Представить в текущем виде"))
      : eblGoes ? renderBi(msg("bank.presentToBankWords.6", { bank: { text: bank } })) : renderBi(msg("bank.presentToBankWords.7", { bank: { text: bank } })),
    signTitle: !lc ? held.length ? renderBi(msg("bank.presentToBankWords.8", { bank: { text: bank } })) : renderBi(msg("bank.presentToBankWords.9", { bank: { text: bank } }))
      : held.length ? renderBi(msg("bank.presentToBankWords.10", { bank: { text: bank } })) : renderBi(msg("bank.sendAdviceWords.2", { buyer: { text: bank } })),
  };
}

/** How the seller's documents reach the buyer's bank before anything is presented to it: one sentence pair, said by the
 * bank's lead on its desk and by the documents card on its file, so that the page's measure finds it said there once
 * (plan.ts leadSaysOnce; D472, run L12 on Test). */
export const comingAsReadyWords = (seller: Bi, lc: boolean): Bi => lc
  ? renderBi(msg("bank.presentToBankWords.12", { seller: { text: seller, owns: true } }))
  : renderBi(msg("bank.presentToBankWords.13", { seller: { text: seller, owns: true } }));

/** The buyer's bank before anything is presented to it: how many of the documents called for are in (bank-present.tsx ComingToBank). */
export function comingToBankWords(st: Pick<State, "docs" | "orgs">, s: Shipment) {
  const calls = callsOnFile(st, s), inNow = calls.filter((c) => c.in).length, lc = s.payment === "lc";
  const how = comingAsReadyWords(partyNamed(st, s.exporter), lc);
  return {
    title: lc ? b("Documents under the credit", "Документы по аккредитиву") : b("Documents for collection", "Документы на инкассо"),
    sub: renderBi(msg("bank.comingToBankWords.1", { inNow: { code: `${inNow}` }, length: { code: `${calls.length}` }, how: { text: how } })),
  };
}

// ---- A document set: making it, and its page to print and present (bank-set.tsx).

/** The card for the file's document sets: what a set is under this credit or collection (bank-set.tsx BankSetCard). */
export function setCardSub(st: Pick<State, "docs">, s: Shipment): Bi {
  const ref = creditOf(st, s)?.ref;
  return renderBi(msg(s.payment === "lc" ? "bank.setCardSub.credit" : "bank.setCardSub.collection", { ref: { code: ref ?? "" } }));
}

/** Making a set: how many of the file's documents are picked. */
export const pickedOf = (n: number, of: number): Bi => renderBi(msg("bank.setCardSub.1", { n: { code: `${n}` }, same: { code: `${of}` } }));

/** Making a set: a document the credit calls for, by its reference. */
export const calledForBy = (ref: string): Bi => renderBi(msg("bank.setCardSub.2", { ref: { code: `${ref}` } }));

/** Making a set: a document called for that isn't among the seller's to pick (on the file, the importer holding it back, or not in yet). */
export function notToPick(st: Pick<State, "orgs">, s: Shipment, t: DocType): Bi {
  const buyer = s.importer && st.orgs[s.importer] ? short(st, s.importer) : b("the buyer", "покупатель");
  return s.checklist.some((i) => i.type === t && keptByImporter(i) && !sentBack(i))
    ? b(`In the file. ${upperFirst(buyer.en)} hasn't sent it to you yet`, `В досье, вам еще не направлен. Отправитель: ${upperFirst(ruOf(buyer))}`)
    : b("Not in the file yet", "В досье его еще нет");
}

const docsEn = (n: number) => countOf("document", n).en;
/** A set's page (bank-set.tsx): what it is, for the importer it was presented to or for the others who see it. `org`: the reader. */
export function setPageWords(st: Pick<State, "orgs">, s: Shipment, set: BankSet, docs: number, org: string) {
  const name = (id?: string) => (id && st.orgs[id]?.short) || b("—");
  // to the importer, a collection's documents its bank presented to it, to pay for
  const toDrawee = s.payment === "cad" && org === s.importer && set.to === s.bank ? lastAct(set, "presented") : undefined;
  return {
    // (the act whole in the title, the line what it adds: the line said "presented" again, the walks' heading check)
    title: toDrawee ? b(`${name(set.to).en} presented ${docsEn(docs)} to you`, `Банк ${ruOf(name(set.to))} представил вам ${ruOf(countOf("document", docs))}`) : b("Document set for the bank", "Комплект документов для банка"),
    sub: toDrawee ? renderBi(msg("bank.setPageWords.1", { set: { text: name(set.org) }, at: { date: toDrawee.at } }))
      : b(`${upperFirst(docsEn(docs))}, made ${fmtDate(set.at, "en")} by ${name(set.org).en}.`, `${upperFirst(ruOf(countOf("document", docs)))}, комплект составлен ${fmtDate(set.at, "ru")}, отправитель: ${ruOf(name(set.org))}.`),
  };
}

/** A document in a set replaced on the file since (a later version). */
export const replacedSince = (version: number): Bi => renderBi(msg("bank.setPageWords.2", { version: { code: `${version}` } }));

/** Who issued a transport document a party other than a carrier or a forwarder sent (the set's list). */
export const sentByOrg = (st: Pick<State, "orgs">, org?: string): Bi => { const n = (org && st.orgs[org]?.short) || b("—"); return renderBi(msg("row.fwdSent", { name: { text: n } })); };

/** The set's printed pages: which document a page is, and its page number (the cover is page 1). */
export const docOfSet = (i: number, n: number): Bi => renderBi(msg("bank.setPageWords.4", { i: { code: `${i}` }, n: { code: `${n}` } }));
export const pageNo = (n: number): Bi => renderBi(msg("bank.setPageWords.5", { n: { code: `${n}` } }));

// ---- The importer's space with its banks, the release and the guarantee it records, the seller's own bank (bank-space.tsx).

/** The importer's card for its banks (bank-space.tsx BankSpaces): the bank the credit or collection goes through, or how
 * to name one, or what the space is for. `unnamed`: the importer may name the bank now. */
export function importerBanksSub(st: Pick<State, "orgs">, s: Shipment, unnamed: boolean): Bi {
  const what = s.payment === "lc" ? b("letter of credit", "аккредитив") : b("collection", "инкассо");
  const bank = short(st, s.bank), seller = (s.exporter && st.orgs[s.exporter]?.short) || undefined;
  // (a credit's documents are presented to the bank; a collection's are sent to it for collection, and the bank presents
  // them, URC 522 Art. 2: the card said "presents" for both, audit of 15 November)
  const does = s.payment === "lc" ? b("presents the documents to it", "представляет ему документы") : b("sends the documents to it for collection", "направляет ему документы на инкассо");
  return s.bank ? b(`${bank.en} is your bank for the ${what.en}: ${seller?.en ?? "the supplier"} ${does.en}, and it records what it does with them here.`, `${ruOf(bank)} — ваш банк в этой операции (${ruOf(what)}): ${seller ? ruOf(seller) : "поставщик"} ${ruOf(does)}, а банк фиксирует здесь свои действия с ними.`)
    : unnamed ? b(`Name the bank your ${what.en} goes through. ${seller?.en ?? "The supplier"} ${does.en} in Sila.`, `Укажите банк, через который проходит ${ruOf(what)}. ${seller ? ruOf(seller) : "Поставщик"} ${ruOf(does)} в Sila.`)
    : s.payment === "lc" ? b("Send documents to your bank and ask it for the letter of credit, through a link that stays open while the credit runs.", "Направляйте документы в свой банк и запрашивайте открытие аккредитива по ссылке, открытой на весь срок действия аккредитива.")
    : renderBi(msg("bank.importerBanksSub.1", { bankSpaceDays: { text: periodText(PERIODS.bankSpaceDays) } }));
}

/** One bank's row in the importer's card: whether its space is open, what went to it and what it is waiting for. */
export function importerBankRow(st: Pick<State, "orgs" | "docs" | "requests">, s: Shipment, bank: string) {
  const space = bankSpace(st, s, bank);
  const finished = bank === s.bank && !!bankSettledAt(s);
  const last = st.requests.filter((r) => r.shipment === s.id && r.to === bank).sort((a, z) => z.at.localeCompare(a.at))[0];
  const shared = currentDocs(st, s).filter((d) => released(s, bank, d)).length;
  const owed = itemsNamed(s, s.checklist.filter((i) => i.owner === bank && isOpen(i)), "short");
  const parts = [shared ? renderBi(msg("bank.importerBankRow.1", { shared: { code: `${shared}` } })) : undefined, owed.length ? b(`Waiting for the ${listIn(owed.map((x) => lowerFirst(x.en)), "en")}`, `Ожидаются: ${listIn(owed.map((x) => lowerFirstRu(ruOf(x))), "ru")}`) : undefined].filter((x): x is Bi => !!x);
  return {
    state: finished ? renderBi(msg("bank.importerBankRow.2", { bankSettled: { date: bankSettledAt(s) } })) : !space ? b("Closed", "Закрыто")
      : requestUntil(space) && !bankRole(s, space.to) ? renderBi(msg("bank.importerBankRow.3", { until: { date: requestUntil(space) } })) : b("Open", "Открыто"),
    what: parts.length ? b(parts.map((x) => x.en).join(" · "), parts.map((x) => ruOf(x)).join(" · ")) : b("Nothing waiting", "Ничего не ожидается"),
    closed: !space && requestUntil(last) ? both((l) => (l === "en" ? `Closed ${fmtDate(requestUntil(last), "en")}` : `Закрыто ${fmtDate(requestUntil(last), "ru")}`)) : undefined,
  };
}

/**
 * What goes to the importer's bank with its request for the credit (actions.ts shareWithBank: the sale's proforma
 * invoice or contract), and
 * that the bank asks here for anything else. One sentence, read by the step leading the file before the bank is named
 * (plan.ts) and by naming the bank (nameBankWords): the step said apart that the bank "uploads the credit through its own
 * link", which a bank working on Sila doesn't (manual run E5, F30).
 */
export function creditRequestGoes(s: Shipment): Bi {
  const sale = s.checklist.find((i) => (i.type === "PROFORMA" || i.type === "CONTRACT") && docIn(i));
  // (nothing in yet to go with it: the request alone)
  if (!sale) return fragment(msg("bank.creditRequestAlone"));
  return fragment(msg("bank.creditRequestGoes", { what: { text: b(`the ${lowerFirst(docOn(s, sale.type).en)}`, `«${lowerFirstRu(ruOf(docOn(s, sale.type)))}»`) }, one: { key: "yes" } }));
}

/** Naming the importer's bank (bank-space.tsx NameBank): under a credit, what goes to the bank with the request. Said to
 * the importer, or to its broker running the file for it ("client": the bank is the client's, and the documents are
 * released to the client; audit R2-79). */
// (`permitsOut` is gone, A2-02: the bank's words never tell the importer to wait for a permit)
export function nameBankWords(s: Shipment, client = false): { title: Bi; body: Bi; permitsOut?: Bi } {
  const who = { key: client ? "yes" : "no" }, title = renderBi(msg("lead.planOf.531", { client: who }));
  if (s.payment === "lc") { const goes = creditRequestGoes(s), first = renderBi(msg("bank.nameBody.credit", { client: who, lc: { docType: "LC" } }));
    return { title, body: b(`${first.en} ${goes.en}`, `${ruOf(first)} ${ruOf(goes)}`) }; }
  return { title, body: renderBi(msg("bank.nameBody.collection", { client: who, da: { key: s.collection === "da" ? "yes" : "no" } })) };
}

/** The importer records the release its bank gave outside Sila (bank-space.tsx RecordBankRelease). */
export function bankReleaseWords(st: Pick<State, "orgs">, s: Shipment) {
  const bank = short(st, s.bank);
  const given = s.mode === "sea" && (s.billKind ?? "paper") === "paper" ? b("the bill of lading endorsed to you, or its release letter", "коносамент, индоссированный в вашу пользу, или письмо банка о выдаче") : b("its release letter", "письмо банка о выдаче");
  const how = s.payment === "lc" ? b("once you settled under the credit", "после вашего расчета по аккредитиву") : s.collection === "da" ? b("against your acceptance of the draft", "против вашего акцепта тратты") : b("against your payment", "против вашего платежа");
  return {
    title: renderBi(msg("bank.bankReleaseWords.1", { bank: { text: bank } })),
    body: renderBi(msg("bank.bankReleaseWords.2", { bank: { text: bank }, how: { text: how }, given: { text: given } })),
    signTitle: renderBi(msg("bank.bankReleaseWords.3", { bank: { text: bank } })),
  };
}

/** The importer records its bank's shipping guarantee (bank-space.tsx RecordGuarantee). (Where the originals are, with the
 * bank or not sent to it yet, the step that opens it says already.) */
export function recordGuaranteeWords(st: Pick<State, "orgs" | "docs">, s: Shipment) {
  const bank = (s.bank && st.orgs[s.bank]?.short) || b("your bank", "ваш банк");
  const agent = (s.agent && st.orgs[s.agent]?.short) || agentOf(st, s);
  return {
    body: b(`The goods are in and you don't hold an original bill of lading. ${upperFirst(owns(bank.en))} shipping guarantee to the carrier lets ${agent.en} issue the delivery order without one. Give the bank's reference for it, as on the guarantee.`, `Товар прибыл, а оригинала коносамента у вас нет. Банковская гарантия на выдачу груза (${ruOf(bank)}), выданная перевозчику, позволяет агенту (${ruOf(agent)}) выдать деливери-ордер без оригинала. Укажите номер гарантии, присвоенный банком.`),
    signTitle: renderBi(msg("bank.recordGuaranteeWords.1", { bank: { text: bank } })),
  };
}

/**
 * The shipping guarantee's next record, as `org` makes it (bank-space.tsx GuaranteeStep): an original handed in for it,
 * by the importer or the agent; the guarantee returned to the bank, by the importer; cancelled, by the bank.
 */
export function returnGuaranteeWords(st: Pick<State, "orgs" | "docs">, s: Shipment, org: string): { title: Bi; body: Bi } | undefined {
  const g = guaranteeOf(s);
  if (!g) return undefined;
  const bank = (g.bank && st.orgs[g.bank]?.short) || b("the bank", "банк");
  const agent = (s.agent && st.orgs[s.agent]?.short) || agentOf(st, s);
  const imp = st.orgs[s.importer]?.short ?? b("the importer", "импортер");
  if (guaranteeGivenBack(s) && org === g.bank) return { title: b("Record the shipping guarantee cancelled", "Отметить аннулирование гарантии на выдачу груза"),
    body: renderBi(msg("bank.returnGuaranteeWords.1", { ref: { code: `${g.ref}` } })) };
  if (guaranteeGivenBack(s)) return { title: b("Record the shipping guarantee returned", "Отметить возврат гарантии на выдачу груза"),
    body: renderBi(msg("bank.returnGuaranteeWords.2", { ref: { code: `${g.ref}` }, bank: { text: bank } })) };
  return org === s.agent ? { title: b("Record the original bill of lading taken", "Отметить получение оригинала коносамента"),
    body: renderBi(msg("bank.returnGuaranteeWords.3", { bill: { docType: "BL" }, imp: { text: imp }, bank: { text: bank, owns: true }, ref: { code: `${g.ref}` } }), { st, s }) }
    : { title: b("Record the original bill of lading handed in", "Отметить сдачу оригинала коносамента"),
      body: renderBi(msg("bank.returnGuaranteeWords.4", { bill: { docType: "BL" }, agent: { text: agent }, bank: { text: bank, owns: true }, ref: { code: `${g.ref}` } }), { st, s }) };
}

/** Asking another bank for the credit, before one is issued (bank-space.tsx AnotherBank): the first bank's request is
 * withdrawn, and the other is asked with what the first was sent. */
export function anotherBankWords(st: Pick<State, "orgs">, s: Shipment): { title: Bi; body: Bi; cta: Bi } {
  const was = (s.bank && st.orgs[s.bank]?.short) || b("the bank", "банк");
  return { title: b("Ask another bank for the credit", "Запросить аккредитив в другом банке"),
    body: renderBi(msg("bank.anotherBankWords.1", { was: { text: was } })),
    cta: b("Ask this bank", "Запросить в этом банке") };
}

/** The bank the seller presents through (bank-space.tsx SellerBankLine): named, not on Sila yet, or the one the credit names. */
export function sellerBankWords(st: Pick<State, "orgs" | "docs">, s: Shipment) {
  const named = s.sellerBank ? st.orgs[s.sellerBank] : undefined, said = creditNames(creditOf(st, s));
  return {
    through: named ? b(`You present through ${named.name.en}.${named.verified !== "verified" ? " The eBL passes to it once Sila has verified it." : ""}`, `Вы представляете документы через банк ${ruOf(named.name)}.${named.verified !== "verified" ? " eBL перейдет к нему после проверки Sila." : ""}`) : undefined,
    notOnSila: named ? b("It isn't on Sila and Sila doesn't e-mail it, so send it the link to this file.", "Банк не работает в Sila и не получает писем от Sila, поэтому направьте ему ссылку на это досье.") : undefined,
    availableWith: said ? renderBi(msg("bank.sellerBankWords.1", { said: { code: `${said}` } })) : undefined,
  };
}

// ---- Passing an eBL's title on (title-pass.tsx): what its holder reads, and the words of each step it may take.

/** A bank holding an eBL: the set presented to it and its last step on the documents (decided under a credit, presented
 * or unpaid under a collection), which come before any step on the eBL's title. */
export { titleBankStep };

/**
 * The holder's lines over its eBL steps (title-pass.tsx TitlePass): an amendment asked of the issuer holds it; the eBL
 * going with the seller's documents to the bank; a bank presented with the documents records its step on them first
 * (under a credit it decides, UCP 600 Art. 14–16; under a collection it presents them to the buyer, URC 522 Art. 5).
 * `withDocsTo`: the bank the eBL goes to with the seller's presentation, where it does.
 */
export function titlePassWords(st: Pick<State, "orgs"> & Partial<Pick<State, "bankSets">>, s: Shipment, doc: Doc, org: string, withDocsTo?: string) {
  const coll = s.payment === "cad", { set, decided } = titleBankStep(st, s, org);
  const to = withDocsTo ? short(st, withDocsTo) : undefined;
  return {
    amendAsked: billAmendingDoc(s, doc.id) ? renderBi(msg("bank.titlePassWords.1", { issuer: { text: short(st, billIssuer(s)) } })) : undefined,
    withDocs: to ? renderBi(msg("bank.titlePassWords.2", { to: { text: to } })) : undefined,
    // (until the bank has recorded its step on the documents, no step on the eBL is put forward)
    first: !set || decided ? undefined : coll
      ? s.collection === "da" ? renderBi(msg("bank.titlePassWords.3", { id: { code: `${set.id}` } }))
        : renderBi(msg("bank.titlePassWords.4", { id: { code: `${set.id}` } }))
      : renderBi(msg("bank.titlePassWords.5", { id: { code: `${set.id}` } })),
    presented: coll && decided === "presented" ? s.collection === "da" ? b("Once the buyer accepts the draft, endorse the eBL to it with the draft's maturity: that releases the documents and the goods, under your reference.", "Когда покупатель акцептует тратту, индоссируйте eBL в его пользу с указанием срока платежа по тратте: так документы и товар выдаются под вашим номером.")
      : b("Once the buyer pays, endorse the eBL to it: that releases the documents and the goods, under your reference.", "Когда покупатель оплатит, индоссируйте eBL в его пользу: так документы и товар выдаются под вашим номером.") : undefined,
  };
}

/** One step on an eBL's title, in the words of its form (parties.ts byHand): returned, transferred (a straight eBL),
 * handed over (to the party a bill to order names), or endorsed. Its button, its heading and what is signed. */
export function titleStepWords(st: Pick<State, "orgs" | "docs">, doc: Doc, x: { kind: string; to: string }, holder?: string, s?: Shipment, claimSent?: boolean) {
  const e = eblOf(doc), n = (st.orgs[x.to]?.short) || b(x.to);
  const how = x.kind === "return" ? "return" : e?.form === "straight" ? "transfer" : e && byHand(e, doc.consignee) ? "hand" : "endorse";
  const W = {
    return: [renderBi(msg("bank.titleStepWords.1", { n: { text: n } })), renderBi(msg("bank.titleStepWords.2", { n: { text: n } })), renderBi(msg("bank.titleStepWords.3", { number: { code: `${doc.number}` }, n: { text: n } }))],
    transfer: [renderBi(msg("bank.titleStepWords.4", { n: { text: n } })), renderBi(msg("bank.titleStepWords.5", { n: { text: n } })), renderBi(msg("bank.titleStepWords.6", { number: { code: `${doc.number}` }, n: { text: n } }))],
    hand: [renderBi(msg("bank.titleStepWords.7", { n: { text: n } })), renderBi(msg("bank.titleStepWords.8", { n: { text: n } })), renderBi(msg("bank.titleStepWords.9", { number: { code: `${doc.number}` }, n: { text: n } }))],
    endorse: [renderBi(msg("bank.titleStepWords.10", { n: { text: n } })), renderBi(msg("bank.titleStepWords.11", { n: { text: n } })), renderBi(msg("bank.titleStepWords.12", { number: { code: `${doc.number}` }, n: { text: n } }))],
  }[how];
  return {
    button: W[0], heading: W[1], signTitle: W[2],
    // an eBL passes only between companies Sila has verified
    // (the holder's own first: its button greyed says why, R22e)
    // a holder working from its link registers first: the server refuses its act until then (policy: mustRegister, R22b)
    notRegistered: holder && s && mustRegister(st, s, holder) ? (st.orgs[holder]?.kind === "bank"
      ? b("Sila's team opens your bank's account on Sila: you pass the eBL on once it has.", "Учетную запись вашего банка в Sila открывает команда Sila: после этого вы сможете передать eBL дальше.")
      // (registered from its link, the password e-mail not used yet: that e-mail is its step, as its lead says, never
      // "Register" again; manual run 10, M141, the supplier read both)
      : claimSent ? b("Set your password from Sila's e-mail first: you pass the eBL on once you have.", "Сначала задайте пароль по ссылке из письма Sila: после этого вы сможете передать eBL дальше.")
        : b("Register your company on Sila from this link first: you pass the eBL on once you have.", "Сначала зарегистрируйте свою компанию в Sila по этой ссылке: после этого вы сможете передать eBL дальше.")) : undefined,
    notVerified: holder && !eblReady(st, holder) ? b("Your company isn't verified on Sila yet: you pass the eBL on once it is.", "Ваша компания еще не прошла проверку в Sila: после проверки вы сможете передать eBL дальше.")
      : eblReady(st, x.to) ? undefined : renderBi(msg("bank.titleStepWords.13", { n: { text: n } })),
  };
}

// ---- The bank's desk and a file's line for a bank (titles.tsx).

/** A count of files with something to act on, for a client's card on the bank's desk. */
export const toActOn = (n: number): Bi => renderBi(msg("bank.titleStepWords.14", { n: { code: `${n}` } }));

/** A file's line for a bank (titles.tsx BankLine): the credit with its expiry, the goods it released. */
export function bankFileLine(st: Pick<State, "orgs" | "docs">, s: Shipment, org: string) {
  const k = creditOf(st, s), imp = short(st, s.importer), rel = holdingBank(s) === org ? holdReleased(s) : undefined;
  return {
    expires: k?.expiry ? edged(fragment(msg("bank.bankFileLine.2", { expiry: { date: k.expiry } })), " ", "") : undefined,
    released: rel ? renderBi(msg("bank.bankFileLine.1", { imp: { text: imp }, ref: { code: rel.ref ? `${rel.ref}` : "" } })) : undefined,
  };
}

/** The bank the seller's eBL goes to now with its documents, in the one signed presentation (title-pass.tsx, the eBL's
 * card): the card says it once, its steps then say how (D475). */
export function eblGoesTo(st: State, s: Shipment, a: Actor, nowIso: string): string | undefined {
  const w = eblWithPresentation(st, s, a.org);
  return w && canPresentNow(st, s, a) && presentationDue(st, s, nowIso) ? w.to : undefined;
}

/**
 * The eBL's card for a party it concerns (party-screen.tsx EblCard): who holds it now, as `org` reads it: its holder
 * passes it on (or a bank returns it to whoever presented it), it came back from a bank with the documents, it was
 * surrendered for delivery, a surrender or paper originals asked of its issuer, or with whom it is. Undefined for a party
 * it never concerned.
 */
export function eblCardWords(st: Pick<State, "orgs"> & Partial<Pick<State, "bankSets">>, s: Shipment, doc: Doc, org: string, goesTo?: string) {
  const e = eblOf(doc), stage = eblStage(doc), holderId = eblHolderOf(doc);
  if (!e) return undefined;
  const named = [s.sellerBank, s.bank, holdingBank(s)].includes(org);
  if (org !== s.exporter && !named && !e.steps.some((x) => x.to === org || x.by === org)) return undefined;
  const n = (id?: string) => short(st, id), imp = n(s.importer), holder = n(holderId);
  const bank = st.orgs[org]?.kind === "bank";
  const held = holdsActiveEbl(doc, org);
  const had = e.steps.some((x) => x.to === org);
  // the holder asked this agent or line to take it back: for delivery, or for paper originals in its place
  const ask = surrenderAsk(doc);
  const askedMe = ask?.to === org;
  // the surrender to this agent (its acceptance is the next step)
  const given = e.steps.findLast((x) => x.kind === "surrendered" && x.to === org);
  const banks = throughBanks(s);
  // returned to this holder by a bank, with the documents it refused or that went unpaid
  const back = held && !bank ? e.steps.at(-1) : undefined, backFrom = back?.kind === "returned" && back.to === org && st.orgs[back.by]?.kind === "bank" ? back.by : undefined;
  const paperBy = e.steps.findLast((x) => x.kind === "paper" && x.code === "SURR");
  const sub = held
    // (as its steps stand: none before its decision on the documents, the steps say why; honoured it passes it on, refused
    // it returns it, UCP 600 Art. 15–16: run L12, D480)
    ? bank ? (() => { const k = new Set(titleNextNow({ orgs: st.orgs, bankSets: st.bankSets ?? [] }, s, e, doc.consignee).map((x) => (x.kind === "return" ? "return" : "on")));
        return k.has("on") && k.has("return") ? b("Pass it on, or return it to whoever presented it, under your own reference.", "Передайте его дальше или верните тому, кто его представил, под своим номером.")
          : k.has("on") ? b("Pass it on under your own reference.", "Передайте его дальше под своим номером.") : k.has("return") ? b("Return it to whoever presented it, under your own reference.", "Верните его тому, кто его представил, под своим номером.") : undefined; })()
      : backFrom ? renderBi(msg("bank.eblCardWords.1", { backFrom: { text: n(backFrom) }, at: { date: back!.at }, imp: { text: imp } }))
      // (going with the documents now: the step under the card says to whom and how, D475)
      : banks ? goesTo ? undefined : b("Pass it to the bank with the documents.", "Передайте его в банк вместе с документами.")
      // paid in advance, or on open account with the documents (a straight eBL passes unendorsed)
      : e.form === "straight" ? renderBi(msg("bank.eblCardWords.2", { imp: { text: imp } }))
      // (made out to the buyer's order, it goes to the buyer by hand, unendorsed: parties.ts byHand)
      : byHand(e, doc.consignee) ? renderBi(msg("bank.eblCardWords.3", { imp: { text: imp } }))
      : s.payment === "advance" ? renderBi(msg("bank.eblCardWords.4", { imp: { text: imp } }))
      : renderBi(msg("bank.eblCardWords.5", { imp: { text: imp } }))
    : stage === "surrendered" ? (holderId === org
      ? b(`Surrendered to you for delivery by ${n(given?.by).en}, ${fmtDate(given?.at, "en")}.`, `Сдан вам для выдачи груза ${fmtDate(given?.at, "ru")}, держатель: ${ruOf(n(given?.by))}.`)
      : renderBi(msg("bank.eblCardWords.6", { holder: { text: holder } })))
    : askedMe ? undefined
    : ask ? (ask.why === "paper" ? renderBi(msg("bank.eblCardWords.7", { to: { text: n(ask.to) } })) : renderBi(msg("bank.eblCardWords.8", { to: { text: n(ask.to) } })))
    // switched to paper: who issues the originals, and to whom (its last holder, R22b)
    : stage === "paper" && paperBy ? (paperBy.to === org
      ? renderBi(msg("bank.eblCardWords.9", { at: { date: paperBy.at }, by: { text: n(paperBy.by) } }))
      : paperBy.by === org ? renderBi(msg("bank.eblCardWords.10", { at: { date: paperBy.at }, to: { text: n(paperBy.to) } }))
      : renderBi(msg("bank.eblCardWords.11", { at: { date: paperBy.at }, by: { text: n(paperBy.by) }, to: { text: n(paperBy.to) } })))
    : stage !== "active" ? b("No longer active on Sila.", "Больше не действует в Sila.")
    : had || org === s.exporter ? renderBi(msg("bank.eblCardWords.12", { holder: { text: holder } }))
    // (its issuer: it comes back to it only on surrender, when no agent of its is on Sila to take it)
    : org === e.carrier ? (surrenderee(st, s, e) === org
      ? renderBi(msg("bank.eblCardWords.13", { holder: { text: holder } }))
      : renderBi(msg("bank.eblCardWords.14", { holder: { text: holder } })))
    : renderBi(msg("bank.eblCardWords.15", { holder: { text: holder } }));
  return {
    title: held ? b("You hold the eBL for this shipment", "eBL этой поставки у вас")
      // (surrendered, or paper originals asked, to this party: its step leading the page says so, from whom; the card
      // is the eBL itself, under its plain name: run 4 of the page model on the eBL card, 11 November: D483)
      : b("The eBL for this shipment", "eBL этой поставки"),
    sub,
  };
}

/**
 * The note when a collection asks another amount than the invoice (bank.ts askVsInvoice): to the importer, before it
 * accepts or pays, to settle the difference with its seller; to the seller, what its buyer is asked against its invoice.
 */
export function askVsInvoiceWords(d: { asked: Bi; invoiced: Bi }, req: Bi, other: string, to: "importer" | "seller", da: boolean): Bi {
  return to === "importer"
    ? renderBi(msg("bank.askVsInvoiceWords.3", { da: { key: da ? "yes" : "no" }, invoiced: { text: d.invoiced }, req: { text: req }, asked: { text: d.asked }, other: { code: `${other}` } }))
    : b(`${upperFirst(owns(other))} ${req.en} is for ${d.asked.en}, your invoice for ${d.invoiced.en}.`, `${upperFirst(ruOf(req))} (${other}) — на сумму ${ruOf(d.asked)}, ваш инвойс — на сумму ${ruOf(d.invoiced)}.`);
}

/** The credit the importer asks for, to its bank; and what the bank asked the importer for, and when. */
/** (to the importer itself, with no name: the credit it asks for) */
export const creditAskedByWords = (importer?: Bi): Bi => b(`The credit ${importer ? `${importer.en} asks` : "you ask"} for`, `Аккредитив, который ${importer ? `запрашивает ${ruOf(importer)}` : "запрашиваете вы"}, предусматривает`);
export const askedByWords = (bank: Bi): Bi => renderBi(msg("bank.askVsInvoiceWords.1", { bank: { text: bank } }));
export const askedOnWords = (at: string): Bi => renderBi(msg("bank.askVsInvoiceWords.2", { at: { date: at } }));

/**
 * What Sila's pre-check found in a presentation, as the seller signs it presented as it is: each finding as it reads,
 * never the name of the check it failed, which says the opposite ("Shipped in time" for a late shipment; manual run E5).
 */
export const heldFound = (held: Pick<TermRow, "detail">[]): Bi => {
  const stop = (x: string) => (/[.!?]$/.test(x.trim()) ? x.trim() : `${x.trim()}.`);
  return { en: held.map((r) => stop(r.detail.en)).join(" "), ru: held.map((r) => stop(ruOf(r.detail))).join(" ") };
};

/**
 * The importer's bank's request on the documents it holds, as the importer is told of it: who took up or presented what,
 * what the bank asks and by when, financed or not, and the bank's set page it opens (actions.ts adviceNotice, and the act
 * table's notice of the credit's advice, workflow/act-words.ts). `again`: sent again on the seller's new terms;
 * `corrected`: a new request in place of the last.
 */
export function adviceNoticeWords(st: Pick<State, "orgs" | "docs" | "bankSets">, s: Shipment, set: BankSet, bank: Bi, again = false, corrected = false): { title: Bi; body: Msg; href: string } | undefined {
  const adv = adviceOf(set);
  if (!adv || !st.orgs[s.importer]) return undefined;
  const da = s.payment === "cad" && s.collection === "da", lc = s.payment === "lc", seller = sellerName(st, s.exporter);
  const docs = set.docs.map((id) => st.docs[id]).filter(Boolean);
  const line = adviceLine(adv, bank), rq = requestName(s), ref = adv.ref ? ` ${adv.ref}` : "";
  // (what came with it, by number, is on the file: the notice says who presented what, and what to do)
  const n = docs.length, tenor = da && s.collectionTerms?.tenor ? tenorText(s.collectionTerms.tenor) : undefined;
  const intro = renderBi(msg("notice.advice.intro", { lc: { key: lc ? "yes" : "no" }, bank: { text: bank }, seller: { text: seller, owns: true }, count: { text: countOf("document", n) },
    request: { text: rq }, ref: { code: ref }, hasTenor: { key: tenor ? "yes" : "no" }, tenor: { text: tenor ?? b("", "") } }));
  // (financed by the bank: the importer signs its drawdown request, and pays nothing now)
  // (under a collection against payment, the bank pays for the documents)
  const fin = financedBy(s) ? financingKind(s) : undefined, fa = financedBy(s) ? financingAnswer(s) : undefined;
  const head = fin === "trust_receipt" ? lc ? fileTitle(s, renderBi(msg("title.adviceNotice.1", { bank: { text: bank }, seller: { text: seller, owns: true }, total: { money: adv.amount, currency: adv.currency } })))
      : fileTitle(s, renderBi(msg("title.adviceNotice.2", { bank: { text: bank }, seller: { text: seller, owns: true }, total: { money: adv.amount, currency: adv.currency } })))
    : lc ? fileTitle(s, renderBi(msg("title.adviceNotice.5", { bank: { text: bank }, seller: { text: seller, owns: true }, total: { money: adv.amount, currency: adv.currency } })))
    : da ? fileTitle(s, renderBi(msg("title.adviceNotice.6", { bank: { text: bank }, total: { money: adv.amount, currency: adv.currency } })))
    : fileTitle(s, renderBi(msg("title.adviceNotice.7", { bank: { text: bank }, total: { money: adv.amount, currency: adv.currency }, seller: { text: seller, owns: true } })));
  const by = fa?.due ? edged(fragment(msg("lead.planOf.785", { dueAt: { date: fa.due } })), " ", "") : b("", ""), fr = fa?.ref?.trim();
  const what = fin === "trust_receipt"
    ? fragment(msg("act.adviceNotice.1", { intro: { text: intro }, fr: { code: fr ? `${fr}` : "" }, bank: { text: bank }, by: { text: by } }))
    : da
    ? fragment(msg("act.adviceNotice.2", { intro: { text: intro }, bank: { text: bank }, payBy: { date: adv.payBy } }))
    : renderBi(msg("notice.advice.settle", { intro: { text: intro }, line: { text: line }, lc: { key: lc ? "yes" : "no" } }));
  const lead = again ? edged(renderBi(msg("act.adviceNotice.4", { seller: { text: seller, owns: true } })), "", " ") : corrected ? b("A new request in place of the last. ", "Новое требование вместо предыдущего. ") : b("", "");
  // presented as received: what didn't reach the bank as listed, which it advised to the seller (URC 522 Art. 5, 12(a))
  const short = shortAsked(set) && !shortIn(set) ? shortList(st, s, set) : undefined;
  const lacking = short ? edged(fragment(msg("act.adviceNotice.5", { bank: { text: bank }, seller: { text: seller }, v: { text: short } })), " ", "") : b("", "");
  return { title: head, body: msg("notice.adviceNotice.1", { lead: { text: lead }, what: { text: what }, lacking: { text: lacking } }), href: `/trade/bank-set/?id=${s.id}&set=${set.id}` };
}
const sellerName = (st: Pick<State, "orgs">, id: string): Bi & { org?: string } => (st.orgs[id] ? { ...st.orgs[id].short, org: id } : { en: "—", ru: "—" });

/**
 * The importer's answer to its bank on the documents held for it, as the bank is told it and the file records it: paid,
 * accepted, settled under the credit or paid at maturity, with the day it did it at the bank and its reference, or not
 * (actions.ts answerPresentation; the act table's notices of it, workflow/act-words.ts). `ask`: what the bank asked of it.
 */
export function answerNoticeWords(st: Pick<State, "orgs">, s: Shipment, set: BankSet, ask: ImporterAsk, answer: { pay: boolean; on?: string; ref?: string; reason?: string; at: string }) {
  const pay = answer.pay, day = answer.on ?? answer.at, yours = answer.ref ?? "";
  const imp = partyBi(st, s.importer), bank = partyBi(st, set.to!), adv = adviceOf(set)?.ref ? ` ${adviceOf(set)!.ref}` : "";
  const when = b(fmtDate(day, "en"), fmtDate(day, "ru")), theirs = b(yours ? `, its reference ${yours}` : "", yours ? `, номер ${yours}` : "");
  const said = {
    pay: pay ? fragment(msg("act.answerPresentation.1", { imp: { text: imp }, bank: { text: bank, owns: true }, adv: { code: `${adv}` }, when: { text: when }, yours: { code: `${refIn(yours)}` } })) : fragment(msg("act.answerPresentation.2", { imp: { text: imp } })),
    accept: pay ? fragment(msg("act.answerPresentation.3", { imp: { text: imp }, bank: { text: bank }, when: { text: when } })) : fragment(msg("act.answerPresentation.4", { imp: { text: imp } })),
    settle: fragment(msg("act.answerPresentation.5", { imp: { text: imp }, bank: { text: bank, owns: true }, adv: { code: `${adv}` }, when: { text: when }, yours: { code: `${refIn(yours)}` } })),
    maturity: pay ? fragment(msg("act.answerPresentation.6", { imp: { text: imp }, when: { text: when }, yours: { code: `${refIn(yours)}` } })) : fragment(msg("act.answerPresentation.7", { imp: { text: imp } })) }[ask];
  const head = {
    pay: fragment(msg("act.answerPresentation.8", { imp: { text: imp }, adv: { code: `${adv}` } })),
    accept: fragment(msg("act.answerPresentation.9", { imp: { text: imp } })),
    settle: fragment(msg("act.answerPresentation.10", { imp: { text: imp }, adv: { code: `${adv}` } })),
    maturity: fragment(msg("act.answerPresentation.11", { imp: { text: imp } })) }[ask];
  const then = {
    pay: renderBi(msg("act.answerPresentation.12", { when: { text: when }, theirs: { text: theirs } })),
    accept: renderBi(msg("act.answerPresentation.13", { when: { text: when } })),
    settle: renderBi(msg("act.answerPresentation.14", { when: { text: when }, theirs: { text: theirs } })),
    maturity: renderBi(msg("act.answerPresentation.15", { when: { text: when }, theirs: { text: theirs } })) }[ask];
  const unpaid = ask === "maturity" ? b("the draft as not paid at maturity", "тратту как неоплаченную в срок") : ask === "accept" ? b("the draft as not accepted", "тратту как неакцептованную") : b("the documents as unpaid", "документы как неоплаченные");
  return { said, head, then, unpaid };
}
const partyBi = (st: Pick<State, "orgs">, id: string): Bi & { org?: string } => (st.orgs[id] ? { ...st.orgs[id].short, org: id } : { en: "—", ru: "—" });

/** How the bank the goods are consigned to released them, as `p` reads it: the bill endorsed to the importer, or its release
 * given to the carrier's agent for it (`other`: the party the seller named after its collection went unpaid). */
export function releaseHow(st: Pick<State, "orgs" | "docs">, s: Shipment, p?: string, other?: string): Bi {
  const imp = other ? b(other, other) : partyBi(st, s.importer), agent = s.agent ? partyBi(st, s.agent) : undefined, tr = transportDoc(st as never, s);
  const you = { key: !other && p === s.importer ? "yes" : "no" }, forI = fragment(msg("notice.release.for", { you, imp: { text: imp } }));
  return (tr ? orderBill(tr, s) : billOfTitle(s)) ? fragment(msg("notice.release.how", { endorsed: { key: "yes" }, bill: { docType: "BL" }, you, imp: { text: imp }, agentYou: { key: "no" }, agent: { text: b("", "") } }))
    : agent ? fragment(msg("notice.release.how", { endorsed: { key: "no" }, bill: { docType: "BL" }, you, imp: { text: imp }, agentYou: { key: p === s.agent ? "yes" : "no" }, agent: { text: agent } })) : fragment(msg("act.bankReleased.2", { forI: { text: forI } }));
}

/** What the seller hears of the bank the importer named for its collection: what comes first, and what goes to it then
 * (actions.ts nameBank; the act table's notice, workflow/act-words.ts "collection.bank"). */
export function collectingBankLine(s: Shipment): Bi {
  return orderAwaited(s) ? b("Once you accept the order, your proforma invoice comes first. Your shipping documents and your collection instruction follow it, and go to this bank for collection.", "После принятия заказа сначала направляется проформа-инвойс, затем отгрузочные документы и инкассовое поручение: они поступают в этот банк на инкассо.")
    : proformaPending(s) ? b("Send your proforma invoice first. Your shipping documents and your collection instruction follow it, and go to this bank for collection.", "Сначала направьте проформу-инвойс, затем отгрузочные документы и инкассовое поручение: они поступят в этот банк на инкассо.")
    : !s.collectionTerms ? b("Give it your collection instruction on the file, with your shipping documents: they go to it for collection once it agrees to handle the collection.", "Оформите в досье инкассовое поручение для банка и приложите отгрузочные документы: они поступят в банк на инкассо, когда он согласится его принять.")
    : b("The documents for collection go to it once it agrees to handle the collection.", "Документы поступят в банк на инкассо, когда он согласится его принять.");
}
