import { flagsOnFile } from "./open";
import type { Bi } from "../i18n";
import { HOME } from "./home";
import { finalFor, outcomeName } from "./agency";
import { againstTerms, docsWithBank, heldForAdvance, heldForCredit, heldForProforma } from "./bank";
import { originalsAt, eblHeldByView, eblHolderOf, eblInHand, eblSurrenderedTo, guaranteeOf, isEbl, issuedBillDoc, originalsSentOut, originalsToReturn, telexRelease } from "./bills";
import { paperBills, addDays, addedDocOf, declaredFromRow, arrivalCome, askedByOrgan, askedOfImporter, bankReleasedAt, beingPrepared, datesInOrder, declarationOf, declStage, filedInCustoms, fromFiling, gateOf, hasArrived, heldByBank, holdsApproval, isAsk, isClosed, isReleased, isOpen, meant, ON_ARRIVAL, rowSender, waitsFor } from "./engine";
import { inChain, isLicensedOn, type Actor } from "./policy";
import { blocker, flag, refusals, flags, type Blocker } from "./refuse";
import type { ChecklistItem, Shipment, State } from "./types";
import { throughBanks } from "./types";
import { dateFormat, fmtDate } from "../format";
import { fabricating } from "./env";
import { importerSide, inForce, seesDoc, usersOf, withImporterFor } from "./view";
import { billOn, docOn, eblBill, POSTS, TRANSPORT_ITEMS, isBill, overland } from "./catalog";
import { postToday } from "./arrival";
import { homeDay, homeDays } from "../format";
import { PERIODS } from "./periods";
import { officeName, registeredOn, tempNoOf } from "./declared";
import { declarationGaps, declItems, gapsSaid } from "./filing";
import { listBi, lowerFirst, lowerFirstRu, owns, upperFirst, listIn, ruOf } from "../i18n";
import { customsValue, valuationMethod } from "./value";
import { msg, renderBi } from "./msg";
import { askingBank, awaitsConfirm, docIn, fromQuestion, optionalAsked, refusingBank, rowChecked, rowDoc, rowDocId, rowReason, sentBack, checkSentBack, toSend } from "./rows";
import { isCancelled, orderAnswer, wentAheadOf } from "./stage";
import { actsOf, bankHoldOf, bankSettledAt, holdingBank, inBankSet, replacementOf } from "./money";

// The import's procedure as far as Sila goes, in one place: what each step of a file waits for, in the order Russia's
// procedure has it (research/07, research/20). Two kinds of blocker (refuse.ts): a refusal is who may act and what the
// record needs (something there to act on, a step not taken twice), and stops the step; a flag is what the procedure
// still has open (a document out for correction, a bank's release not given), and the person taking the step may go past
// it: Sila says what is open, the step goes ahead at their discretion and records what was open on the file (actions.ts
// goneAhead). The screens list both, and the tests take every step before its time. Who may act at all is policy.ts.
//
//   the supplier's and the forwarder's documents, the approvals obtained before import, the company papers, the
//   delivery order (the shipping agent's, after a bank's release where the goods are consigned to one)
//     → the declaration: prepared from them (each released to the broker), then approved by an authorised signatory.
//   That is Sila's last step: the broker files the declaration in the customs system from its sheet, and customs' result, the
//   duty, the agencies' releases, customs' release and the port follow in the systems that own them.

type St = Pick<State, "orgs" | "people" | "mandates" | "docs"> & Partial<Pick<State, "bankSets">>;

const day = (iso: string): Bi => ({
  en: dateFormat(HOME.locale.en, { day: "numeric", month: "short", year: "numeric", timeZone: HOME.timeZone }).format(new Date(iso)),
  ru: dateFormat(HOME.locale.ru, { day: "numeric", month: "long", year: "numeric", timeZone: HOME.timeZone }).format(new Date(iso)),
});
const short = (st: Pick<State, "orgs">, org: string | undefined, fallback: Bi): Bi => (org && st.orgs[org]?.short) || fallback;
/** A label mid-sentence: "Packing list" → "packing list", but "EAEU certificate" stays. */
const lower = lowerFirst;

const cancelled = (s: Shipment): Blocker[] => (isCancelled(s) ? [blocker("cancelled", "The file was cancelled", "Досье отменено")] : []);

/**
 * Goods consigned to a bank and not released by it yet: the carrier gives them to the importer only on the bank's
 * release (the bill of lading endorsed to the importer, or the bank's release to the carrier), once the importer has
 * paid or accepted under the credit or the collection.
 */
const bankHolds = (st: Pick<State, "orgs">, s: Shipment): Blocker[] => {
  if (!bankHoldOf(s) || !heldByBank(s)) return [];
  const bank = short(st, holdingBank(s), { en: "the bank", ru: "банк" }), imp = short(st, s.importer, { en: "the importer", ru: "импортер" });
  // by road there is no delivery order: the carrier hands the goods over on the bank's release
  return [overland(s.mode)
    ? flag("bank_release", `The goods are consigned to ${bank.en}: the carrier hands them over on its release to ${imp.en}`, `Грузополучатель — ${ruOf(bank)}: перевозчик выдает товары по его разрешению компании ${ruOf(imp)}`)
    : flag("bank_release", `The goods are consigned to ${bank.en}: the delivery order follows its release to ${imp.en}`, `Грузополучатель — ${ruOf(bank)}: деливери-ордер выдается после его разрешения на выдачу компании ${ruOf(imp)}`)];
};

/**
 * A bill of lading to order, paid through the banks: the original bills reach the importer from its bank once it pays,
 * accepts the draft or settles (URC 522 Art. 7; UCP 600), and the shipping agent issues the delivery order against one
 * handed in to it (КТМ РФ ст. 147, 158). A flag: the agent may still deliver against the bank's shipping
 * guarantee, which the importer records (canRecordGuarantee): then nothing waits for the bill.
 */
export const billAtBank = (st: St, s: Shipment): Blocker[] => {
  // (issued against the bank's shipping guarantee instead, as the importer recorded)
  // (and consigned to the bank, which gives its release instead: bankHolds)
  if (s.mode !== "sea" || (s.billKind ?? "paper") !== "paper" || telexRelease(s) || bankHoldOf(s) || guaranteeOf(s)) return [];
  const w = docsWithBank(st, s);
  if (!w) return [];
  const imp = short(st, s.importer, { en: "the importer", ru: "импортер" });
  const bank = w.bank ? short(st, w.bank, { en: "the bank", ru: "банк" }) : { en: `${owns(imp.en)} bank`, ru: `Банк компании ${ruOf(imp)}` };
  // the collection ended without the importer: the bank sent the documents back to the seller, or released them to the
  // party the seller named, the original bills with them
  if (w.ended) {
    const seller = short(st, s.exporter, { en: "the seller", ru: "продавец" });
    return [flag("bill_at_bank", w.ended === "returned"
      ? `${bank.en} returned the documents to ${seller.en} unpaid, the original bills of lading with them: the delivery order is issued against one handed in`
      : `${bank.en} released the documents to another party on ${owns(seller.en)} instruction, the original bills of lading with them: the delivery order is issued against one handed in`,
      w.ended === "returned"
        ? `${ruOf(bank)}: документы вместе с оригиналами коносамента возвращены компании ${ruOf(seller)} без оплаты; деливери-ордер выдается против сданного оригинала`
        : `${ruOf(bank)}: документы вместе с оригиналами коносамента выданы другой стороне по поручению компании ${ruOf(seller)}; деливери-ордер выдается против сданного оригинала`)];
  }
  const how = w.ask === "settle" ? { en: "settles under the credit", ru: "производит расчет по аккредитиву" } : w.ask === "accept" ? { en: "accepts the draft", ru: "акцептует тратту" } : { en: "pays for the documents", ru: "оплачивает документы" };
  // (issued only against one handed in or the guarantee: the line issued it while they were at the bank, R2-70)
  return [blocker("bill_at_bank", `The original bills of lading are with ${bank.en} until ${imp.en} ${how.en}: the delivery order is issued against one handed in, or against the bank's shipping guarantee`, `Оригиналы коносамента находятся в ${ruOf(bank)}, пока ${ruOf(imp)} ${ruOf(how)}: деливери-ордер выдается против сданного оригинала или против банковской гарантии`)];
};

/**
 * A paper bill's delivery order is issued against an original handed in, endorsed by the importer where the bill is to
 * order (КТМ РФ ст. 148, 158), or against the bank's shipping guarantee: not while the originals haven't reached the
 * importer (the owner, 21 December, R2-70: the line issued it the moment the goods arrived, the originals still with the
 * courier). Through the banks, billAtBank says where they are.
 */
export const originalsNotIn = (st: St, s: Shipment): Blocker[] => {
  if (s.mode !== "sea" || !paperBills(s) || throughBanks(s) || guaranteeOf(s) || bankHoldOf(s)) return [];
  const at = originalsAt(st, s);
  if (at === "importer" || at === "agent") return [];
  const imp = short(st, s.importer, { en: "the importer", ru: "импортер" });
  const said = renderBi(msg("procedure.originalsNotIn", { imp: { text: imp }, bill: { text: billOn(s) }, order: { docType: "DO" } }));
  return [blocker("originals_not_in", said.en, ruOf(said))];
};

// ------------------------------------------------------------------ documents


/**
 * A party in the chain that won't use its link (or register): the importer, or its broker, adds that party's document
 * itself, as it received it outside Sila. It is recorded as added for that party and signed by whoever adds it; the
 * checks say it isn't signed by its issuer. An eBL is issued in Sila only, and the broker's appointment is signed there.
 * The broker sends its client's own documents too, as received from it: it acts in the declarant's name under their
 * contract (ТК ЕАЭС ст. 401), and may run the file with the importer off Sila.
 */
/** The company a party handed its documents to sends them for it, as received from it. */
export const sendsFor = (s: Pick<Shipment, "handedTo" | "billKind">, a: Actor, it: Pick<ChecklistItem, "owner" | "key" | "type" | "question">) =>
  it.owner !== a.org && rowSender(s, it) === a.org;
export const addsFor = (st: Pick<State, "orgs">, s: Shipment, a: Actor, it: ChecklistItem) =>
  (a.org === s.importer || (!!s.broker && a.org === s.broker)) && it.owner !== a.org && it.owner !== s.broker
  && (inChain(st, it.owner) || (it.owner === s.importer && a.org === s.broker)) && it.type !== "MANDATE" && !eblBill(s, it.type);

/**
 * A document its sender corrects of its own accord: a new version takes its place and the earlier one stays on the
 * record (the importer or its broker, for a party that won't use its link, corrects what it added for it). Not once
 * the document has left the file: in a bank's set (presented under a credit, or sent for collection: corrected when the
 * bank refuses or returns it), on a declaration filed (customs asks for an amended copy; one only approved goes back to a draft), or a
 * paper bill whose originals are out (corrected against the full set, returned for correction). A credit is amended by
 * its bank, what is issued or signed in Sila is amended there, and a company paper is renewed on the company's account.
 */
const correctsOwn = (st: St, s: Shipment, a: Actor, it: ChecklistItem) => {
  const doc = rowDoc(st, it);
  if (!doc || isOpen(it) || it.fromPapers || it.type === "LC" || it.type === "MANDATE" || isEbl(doc) || issuedBillDoc(st, s) === doc) return false;
  if (it.owner !== a.org && !((addsFor(st, s, a, it) || sendsFor(s, a, it)) && doc.addedFor === it.owner)) return false;
  if (inBankSet(st, s, doc.id)) return false;
  if (isClosed(s)) return false;
  return !(it.type === "BL" && originalsSentOut(s));
};

/** What stands before a document can go into its checklist slot (its owner sending it, or one adding it for the owner). */
export function submitBlockers(st: St, s: Shipment, a: Actor, it: ChecklistItem): Blocker[] {
  const out = cancelled(s);
  // a supplier that declined the order sends nothing more on it
  if (a.org === s.exporter && orderAnswer(s) === "declined") out.push(blocker("order_declined", "You declined this order", "Вы отклонили этот заказ"));
  if (it.owner !== a.org && !addsFor(st, s, a, it) && !sendsFor(s, a, it)) out.push(blocker("not_yours", `The ${lower(it.label.en)} is ${owns(short(st, it.owner, { en: "another party", ru: "другая сторона" }).en)} to send`, `Документ «${ruOf(it.label)}» направляет ${ruOf(short(st, it.owner, { en: "another party", ru: "другая сторона" }))}`));
  // (a credit's issuing bank sends its amendments, or corrects its upload, as a new version at any time, until it took
  // up the documents under it and released them: the credit is used)
  const amending = it.type === "LC" && it.owner === a.org && st.orgs[a.org]?.kind === "bank";
  if (it.type === "LC" && docIn(it) && bankSettledAt(s)) out.push(blocker("credit_used", "The credit is used: its bank took up the documents and released them", "Аккредитив использован: банк принял документы и выдал их"));
  // (a credit's documents the bank refused, or returned, are corrected as new versions and presented again, whether or
  // not the refusal named them: UCP 600 Art. 16)
  const refused = s.payment === "lc" && docIn(it) && it.owner === a.org && (st.bankSets ?? []).some((x) => x.shipment === s.id && x.to === s.bank && !replacementOf(x)
    && x.docs.includes(rowDocId(it)!) && ["discrepant", "returned"].includes(actsOf(x)?.at(-1)?.kind ?? ""));
  // (before they are presented, a document Sila's check against the credit holds them on is the sender's to correct: a
  // new version takes its place, and they go to the bank once nothing holds them)
  const toCorrect = s.payment === "lc" && docIn(it) && it.owner === a.org && !inBankSet(st, s, rowDocId(it)!)
    && againstTerms(st, s).some((r) => r.ok === false && !r.credit && r.docs.includes(rowDocId(it)!));
  if (!isOpen(it) && !amending && !refused && !toCorrect && !correctsOwn(st, s, a, it)) out.push(blocker("already_in", `The ${lower(it.label.en)} is already in`, `Документ «${ruOf(it.label)}» уже получен`));
  // a paper bill sent back once its originals were out: the corrected one is issued against the full set, which comes back
  // first from whoever holds it
  const back = originalsToReturn(s);
  if (it.type === "BL" && back) out.push(blocker("originals_out",
    `The corrected bill is issued against the full set of originals: ${short(st, back.from, { en: "the importer", ru: "импортер" }).en} sends them back first`,
    `Исправленный коносамент выдается взамен полного комплекта оригиналов: сначала их возвращает ${ruOf(short(st, back.from, { en: "the importer", ru: "импортер" }))}`));
  // an eBL is issued in Sila by the line or forwarder, and its title passes on Sila's register: never uploaded (a bill
  // the line won't issue in Sila is paper or a sea waybill: the importer changes the form on the file)
  if (isBill(it.type) && s.billKind === "ebl") out.push(s.forwarder
    ? blocker("ebl_in_sila", "An eBL is issued in Sila by the line or forwarder, not uploaded", "Электронный коносамент выдает в Sila линия или экспедитор: его не загружают")
    : blocker("ebl_in_sila", "An eBL is issued in Sila by the shipping line, not uploaded", "Электронный коносамент выдает в Sila судоходная линия: его не загружают"));
  // the broker's appointment is signed in Sila as the importer chooses its broker, and the broker accepts it: never uploaded
  if (it.type === "MANDATE") out.push(blocker("signed_in_sila", "The broker's appointment is signed in Sila as you choose your broker, not uploaded", "Договор с таможенным представителем подписывается в Sila при его выборе: его не загружают"));
  // under a credit still to count the supplier isn't asked for these yet: sending them is its call
  if ((a.org === s.exporter || a.org === s.forwarder) && heldForCredit(st, s, it)) out.push(flag("before_credit", "The letter of credit isn't in yet: what you present under it follows its terms",
    { en: "The letter of credit isn't in yet", ru: "Аккредитив еще не поступил" }, "Аккредитива еще нет: то, что вы представляете по нему, следует его условиям"));
  // paid in advance, the seller ships once the money is in its account: sending before it confirms that is its call
  if ((a.org === s.exporter || a.org === s.forwarder) && heldForAdvance(s, it)) out.push(flag("before_payment", a.org === s.exporter
    ? "You haven't confirmed the payment reached you yet: you're asked for this once you do" : "The seller hasn't confirmed the importer's payment yet: you're asked for this once it does",
    { en: "The seller hasn't confirmed the importer's payment yet", ru: "Продавец еще не подтвердил платеж импортера" },
    a.org === s.exporter ? "Вы еще не подтвердили поступление платежа: этот документ запрашивается у вас после подтверждения" : "Продавец еще не подтвердил платеж импортера: этот документ запрашивается у вас после подтверждения"));
  // by collection or on open account, the deal comes first: sending before the proforma is in is the sender's call
  if ((a.org === s.exporter || a.org === s.forwarder) && heldForProforma(s, it)) out.push(flag("before_proforma", a.org === s.exporter
    ? "Your proforma invoice isn't in yet: you're asked for this once it is" : "The seller's proforma invoice isn't in yet: you're asked for this once it is",
    { en: "The seller's proforma invoice isn't in yet", ru: "Проформа-инвойс продавца еще не поступила" },
    a.org === s.exporter ? "Ваша проформа-инвойс еще не поступила: этот документ запрашивается у вас после ее поступления" : "Проформа-инвойс продавца еще не поступила: этот документ запрашивается у вас после ее поступления"));
  // the bank issues its credit when it decides: what it asked the importer for and is still out is said, not enforced
  if (it.type === "LC" && it.owner === a.org && st.orgs[a.org]?.kind === "bank" && isOpen(it)) {
    const asked = askedOfImporter(s, a.org).filter(isOpen);
    if (asked.length) out.push(flag("asks_open", `You asked ${short(st, s.importer, { en: "the importer", ru: "импортер" }).en} for ${listIn(asked.map((x) => `the ${lower(docOn(s, x.type).en)}`), "en", { and: false })}: not in yet`,
      renderBi(msg("wentAhead.record.asksOpen", { bank: { org: a.org }, importer: { org: s.importer }, what: { list: asked.map((x) => ({ docType: x.type })) } }), { st, s }),
      `Запрошенное вами еще не получено: ${listIn(asked.map((x) => `«${ruOf(docOn(s, x.type))}»`), "ru", { and: false })} (${ruOf(short(st, s.importer, { en: "the importer", ru: "импортер" }))})`));
  }
  const pre = waitsFor(it, s), preBy = pre ? short(st, pre.owner, { en: "the supplier", ru: "поставщик" }) : undefined;
  // (a transfer is paid against the proforma; a certificate or a credit is issued from what it is made from)
  if (pre) out.push(it.type === "SETTLE" ? flag("made_from", `You pay against the ${lower(pre.label.en)}, which isn't in yet`,
      renderBi(msg("wentAhead.record.paidAgainst", { doc: { text: pre.label, noun: true } })), `Вы платите по документу «${ruOf(pre.label)}», которого еще нет`)
    : it.type === "IMPPERMIT" ? flag("made_from", `The ${lower(it.label.en)} is applied for with the ${lower(pre.label.en)}, which isn't in yet (from ${preBy!.en})`, `Документ «${ruOf(it.label)}» оформляется на основании документа «${ruOf(pre.label)}», которого еще нет (от ${ruOf(preBy!)})`)
    : flag("made_from", `The ${lower(it.label.en)} is made from the ${lower(pre.label.en)}, which isn't in yet (from ${preBy!.en})`, `Документ «${ruOf(it.label)}» составляется по документу «${ruOf(pre.label)}», которого еще нет (от ${ruOf(preBy!)})`));
  // what the carrier gives with the goods comes once they have arrived: the delivery order (the shipping agent's to give,
  // against its charges and the bill as it decides), the temperature records of the journey, the master's report
  if (ON_ARRIVAL.includes(it.type) && !fabricating() && !(s.eta && hasArrived(s))) out.push(it.type === "DO"
    ? (s.eta ? blocker("do_before_arrival", `The delivery order is issued once the goods arrive, on ${day(s.eta).en}`, `Деливери-ордер выдается по прибытии товаров, ${ruOf(day(s.eta))}`)
      : blocker("do_before_arrival", "The delivery order is issued once the goods have arrived, so their arrival date is needed first", "Деливери-ордер выдается после прибытия товаров, поэтому сначала нужна дата прибытия"))
    : s.eta ? blocker("before_arrival", `The carrier gives this once the goods arrive, on ${day(s.eta).en}`, `Перевозчик выдает его по прибытии товаров, ${ruOf(day(s.eta))}`)
      : blocker("before_arrival", "The carrier gives this once the goods have arrived, so their arrival date is needed first", "Перевозчик выдает его после прибытия товаров, поэтому сначала нужна дата прибытия"));
  // the delivery order is issued against the transport document; Sila holds it back for nothing else but a bank the
  // goods are consigned to, and an eBL not surrendered
  // (one in and sent back for correction is in: the carrier's side may not see it, but it was issued)
  const bill = it.type === "DO" && !fabricating() ? s.checklist.find((i) => TRANSPORT_ITEMS.includes(i.type) && toSend(i)) : undefined;
  if (bill) out.push(blocker("no_transport_doc", `The delivery order is issued against the ${lower(docOn(s, bill.type).en)}, which isn't in yet`, `Деливери-ордер выдается против документа «${ruOf(docOn(s, bill.type))}», которого еще нет`));
  if (it.type === "DO") out.push(...bankHolds(st, s), ...billAtBank(st, s), ...originalsNotIn(st, s), ...eblHeld(st, s, a.org));
  return out;
}

/**
 * Under an eBL the goods are released against its surrender for delivery: the holder surrenders it, the carrier's agent
 * accepts it, and then releases the goods (CargoX: "surrender for delivery accepted" is what allows the release; DCSA
 * eBL surrender). The delivery order follows the surrender, never comes before it.
 */
export const eblHeld = (st: Pick<State, "orgs" | "docs">, s: Shipment, org?: string): Blocker[] => {
  // (to the agent, before it is surrendered to it, as its view names the holder)
  const e = eblInHand(st, s);
  const by = eblHolderOf(e) ?? eblHeldByView(s);
  if (!by) return [];
  // surrendered, for the line or its agent to accept
  const to = eblSurrenderedTo(e);
  // (to the one that accepts it, its own act: "you")
  if (to && to === org) return [blocker("ebl_not_surrendered", "The delivery order is issued once you accept the eBL's surrender for delivery", "Деливери-ордер выдается после того, как вы примете сдачу электронного коносамента для выдачи груза")];
  if (to) {
    const them = short(st, to, { en: "the line", ru: "линия" });
    return [blocker("ebl_not_surrendered", `The delivery order is issued once ${them.en} accepts the eBL's surrender for delivery`, `Деливери-ордер выдается после того, как ${ruOf(them)} примет сдачу электронного коносамента для выдачи груза`)];
  }
  // (to the holder itself, "you": manual run M6 F120 read "Khimki Test Imports still holds it" on Khimki's own file)
  if (by === org) return [blocker("ebl_not_surrendered", "The delivery order is issued against the eBL's surrender for delivery, and you still hold it", "Деливери-ордер выдается против сдачи электронного коносамента для выдачи груза, а он все еще у вас")];
  const holder = short(st, by, { en: "the holder", ru: "держатель" });
  return [blocker("ebl_not_surrendered", `The delivery order is issued against the eBL's surrender for delivery, and ${holder.en} still holds it`, `Деливери-ордер выдается против сдачи электронного коносамента для выдачи груза, а он все еще у ${ruOf(holder)}`)];
};

// ------------------------------------------------------------------ the declaration

/** Before the broker prepares the declaration: everything it is made from, in, checked and released to it (flags). */
/**
 * The checklist's documents the broker declares from: its own and those it uses (not the letter of credit or the bank's
 * papers), without what the importer's bank asked the importer for (between them: the broker doesn't see it), the
 * delivery order (what the declaration is filed against, after arrival, unless sent back: beforeGoods), a bank's
 * refusal of a document in the seller's presentation (the sale's matter, not customs'), or the appointment (signed in
 * Sila, approveBlockers).
 */
const declaredFrom = (st: St, s: Shipment, broker: string) => s.checklist.filter((it) => (it.owner === broker || usersOf(st, s, it.type).includes(broker)) && declaredFromRow(it));

export function prepareBlockers(st: St, s: Shipment, a: Actor): Blocker[] {
  const out = cancelled(s);
  if (a.org !== s.broker) return [...out, blocker("not_the_broker", "Only the file's broker prepares its declaration", "Декларацию по досье готовит только его таможенный представитель")];
  if (!inForce(st, s.importer, a.org)) return [...out, NOT_APPOINTED];
  // (one approved and not filed goes back to a draft: its signature is taken back, ТК ЕАЭС ст. 112, 113)
  if (declStage(s) !== "not_ready" && declStage(s) !== "approved") return [...out, blocker("already_prepared", "The declaration is already prepared", "Декларация уже подготовлена")];
  for (const it of s.checklist) {
    const owner = short(st, it.owner, { en: "its sender", ru: "его отправитель" }), n = out.length, named = lowerFirstRu(ruOf(it.label));
    // only what the broker declares from: a document it has no use for (the letter of credit, the bank's papers) never
    // holds it up, nor a bank's refusal of a document in the seller's presentation (the sale's matter, not customs')
    if (it.owner !== a.org && !usersOf(st, s, it.type).includes(a.org)) continue;
    // what the importer's bank asked the importer for is between them: the broker doesn't see it; nor what a party asked
    // for beyond the law's (between it and the company it asked)
    if (askingBank(it) || isAsk(it) || askedByOrgan(it)) continue;
    // the delivery order is what the declaration is filed against, after arrival: it is prepared without it (the
    // approval waits for it, beforeGoods)
    if (it.type === "DO" && !sentBack(it)) continue;
    if (refusingBank(it) && sentBack(it)) continue;
    if (sentBack(it)) out.push(flag("correction", `The ${lower(it.label.en)} was sent back for correction (${owner.en})`, `Документ «${named}» возвращен на исправление (${ruOf(owner)})`));
    else if (gateOf(it) === "release" || fromFiling(it)) continue; // follows the declaration, outside Sila (files from before)
    else if (withImporterFor(st, s, a.org, it)) out.push(flag("not_released", `The ${lower(it.label.en)} is in, with ${short(st, s.importer, { en: "the importer", ru: "импортер" }).en} to send to you`,
      renderBi(msg("wentAhead.record.withImporter", { doc: { text: it.label, noun: true }, importer: { org: s.importer }, to: { org: a.org } }), { st, s }),
      `Документ «${named}» получен, его вам направит ${ruOf(short(st, s.importer, { en: "the importer", ru: "импортер" }))}`));
    else if (awaitsConfirm(it)) out.push(flag("to_confirm", `The ${lower(it.label.en)} waits for ${owner.en} to confirm what Sila read`, `Документ «${named}» ждет, пока ${ruOf(owner)} подтвердит прочитанное Sila`));
    else if (!rowChecked(it)) out.push(flag("missing", `The ${lower(it.label.en)} isn't in yet (${owner.en})`, `Документа «${named}» еще нет (${ruOf(owner)})`));
    for (const x of out.slice(n)) x.on = it.key;
  }
  // a check on the credit is the sale's and its banks' (it never holds up, or reaches, the declaration), and the broker
  // is flagged only on checks of documents it sees
  for (const c of s.checks) if (c.state === "fail" && !meant(c).parties && c.docs.every((d) => seesDoc(st, s, a.org, d))) out.push({ ...flag("check_fails", c.detail.en, ruOf(c.detail)), check: c.key });
  return out;
}

/** What the declaration is made from that is out for correction, among the documents the broker declares from (the
 * importer's bank's own asks and a bank's refusal of the seller's presentation are the sale's matter, not customs').
 * `flagged`: those a check sent back (not a person), which hold the approval only on a plain error (engine.ts). */
const outForCorrection = (st: St, s: Shipment, broker: string) =>
  s.checklist.filter((it) => sentBack(it) && !askingBank(it) && !isAsk(it) && !refusingBank(it) && (it.owner === broker || usersOf(st, s, it.type).includes(broker)));
export const correctionsOpen = (st: St, s: Shipment, broker: string) => outForCorrection(st, s, broker).filter(holdsApproval);
const flaggedOpen = (st: St, s: Shipment, broker: string) => outForCorrection(st, s, broker).filter((it) => !holdsApproval(it));

/**
 * What would hold the signing of a declaration not yet prepared: an authorised signatory's signing prepares and approves
 * in one go, so the approval's blockers on it as prepared (the lead and the declaration sheet alike; RA-142: the lead
 * said to sign while the sheet said it wasn't ready, the freight invoice missing).
 */
export const signingAheadBlockers = (st: St, s: Shipment, a: Actor): Blocker[] =>
  approveBlockers(st, { ...s, declaration: { ...declarationOf(s), state: "draft" } }, a);

const RATE_THEN: Bi = { en: "Approve it once the rate is in", ru: "Подпишите ее, когда курс будет загружен" };
/** The authorised signatory approving the prepared declaration. */
export function approveBlockers(st: St, s: Shipment, a: Actor): Blocker[] {
  const out = cancelled(s);
  if (a.org !== s.broker) return [...out, blocker("not_the_broker", "Only the file's broker approves its declaration", "Декларацию по досье подписывает только его таможенный представитель")];
  if (!inForce(st, s.importer, a.org)) return [...out, NOT_APPOINTED];
  if (!isLicensedOn(st, a, s)) out.push(blocker("not_licensed", "Only an authorised signatory approves a declaration", "Декларацию подписывает только уполномоченное лицо таможенного представителя"));
  if (declStage(s) === "not_ready") out.push(blocker("not_prepared", "The declaration isn't prepared yet", "Декларация еще не подготовлена"));
  else if (declStage(s) !== "draft") out.push(blocker("already_approved", "The declaration is already approved", "Декларация уже подписана"));
  else {
    // (the importer's appointment in force is the owner's authorisation the customs representative declares on, ТК ЕАЭС
    // ст. 401, 404: checked above, and on the file as its copy since the broker took it)
    // a document the declaration is made from that a person sent back for correction (the broker, the importer, customs):
    // approved once the corrected one is in (the value and the goods declared come from it; WTO Valuation Agreement Art. 1)
    for (const it of correctionsOpen(st, s, a.org)) {
      const owner = short(st, it.owner, { en: "its sender", ru: "его отправитель" });
      out.push({ ...blocker("correction_open", `The ${lower(it.label.en)} is back with ${owner.en} for correction. Approve the declaration once the corrected one is in`, `Документ «${ruOf(it.label)}» возвращен компании ${ruOf(owner)} на исправление. Подпишите декларацию, когда поступит исправленный`), on: it.key,
        fact: { en: `The ${lower(it.label.en)} is back with ${owner.en} for correction`, ru: `Документ «${ruOf(it.label)}» возвращен компании ${ruOf(owner)} на исправление` } });
    }
    // a required document the declaration is made from that isn't in, or isn't with the broker: approved once it is
    // (one only a check sent back, too: the broker may approve over the flag, never without the document, WL-09; in the
    // broker's own view a document it isn't sent is on its row without its id, LB-09)
    for (const it of declaredFrom(st, s, a.org)) {
      if ((sentBack(it) && !(checkSentBack(it) && !(rowDocId(it) && seesDoc(st, s, a.org, rowDocId(it)!)))) || gateOf(it) === "release" || fromFiling(it)) continue;
      const owner = short(st, it.owner, { en: "its sender", ru: "его отправитель" }), n = out.length;
      // (its own, or its client's off Sila it sends for it, view.ts importerSide)
      const yours = it.owner === a.org || (it.owner === s.importer && importerSide(st, s) === a.org);
      // a document no rule requires, that the importer chose to add, flags only
      const optional = optionalAsked(s, it.rule);
      // (what stands, and what to do about it where it holds the approval: a document only flagged never says to wait for
      // it, under "Signing doesn't wait for these", D466)
      const held = (code: string, fact: Bi, then: Bi) => out.push(optional ? { ...flag(code, fact.en, ruOf(fact)), fact }
        : { ...blocker(code, `${fact.en}. ${then.en}`, `${ruOf(fact)}. ${ruOf(then)}`), fact });
      if (withImporterFor(st, s, a.org, it)) held("not_released", { en: `The ${lower(it.label.en)} is in, and ${short(st, s.importer, { en: "the importer", ru: "импортер" }).en} still has to send it to you`, ru: `Документ «${ruOf(it.label)}» получен, и ${ruOf(short(st, s.importer, { en: "the importer", ru: "импортер" }))} еще должен направить его вам` },
        { en: "Approve the declaration once you have it", ru: "Подпишите декларацию, когда получите его" });
      else if (awaitsConfirm(it)) out.push(flag("to_confirm", `The ${lower(it.label.en)} waits for ${owner.en} to confirm what Sila read`, `Документ «${ruOf(it.label)}» ждет, пока ${ruOf(owner)} подтвердит прочитанное Sila`));
      else if (!rowChecked(it)) held("missing", { en: `${yours ? "You haven't" : `${upperFirst(owner.en)} hasn't`} sent the ${lower(it.label.en)} yet`, ru: `${yours ? "Вы еще не направили" : `${upperFirst(ruOf(owner))} еще не направила`} документ «${ruOf(it.label)}»` },
        { en: "Approve the declaration once it is in", ru: "Подпишите декларацию после его поступления" });
      for (const x of out.slice(n)) x.on = it.key;
    }
    // what customs or an agency asked for is said, never held: it is answered to them, and the declaration is made from
    // the documents of ТК ЕАЭС ст. 108 (the question is theirs, ст. 325, and carries their own day to answer by)
    for (const it of s.checklist.filter((x) => askedByOrgan(x) && isOpen(x))) {
      const fact = renderBi(msg("procedure.organAsked", { doc: { docType: it.type } }));
      out.push({ ...flag("organ_asked", fact.en, ruOf(fact)), fact, hold: false });
    }
    // a plain error a check found (the invoice doesn't add up, another consignee, a document used on another file, a
    // code not in the tariff): approved once it is put right. A bar on the goods is said, never held (engine.ts plainError)
    // (what the checks leave open, one list for every reader: open.ts flagsOnFile)
    const flags = flagsOnFile(st, s), plain = flags.filter((f) => f.holds).map((f) => f.check);
    for (const c of plain) {
      const back = outForCorrection(st, s, a.org).find((it) => docIn(it) && c.docs.includes(rowDocId(it)!));
      const owner = short(st, back?.owner, { en: "its sender", ru: "его отправитель" });
      out.push({ ...blocker("plain_error", back
        ? `${c.detail.en.replace(/\.?$/, ".")} Sila asked ${owner.en} for a corrected ${lower(back.label.en)}. Approve the declaration once it is in`
        : c.detail.en, back
        ? `${ruOf(c.detail).replace(/\.?$/, ".")} Sila запросила у компании ${ruOf(owner)} исправленный документ «${ruOf(back.label)}». Подпишите декларацию после его поступления`
        : ruOf(c.detail)), check: c.key,
        ...(back ? { fact: { en: `${c.detail.en.replace(/\.?$/, ".")} Sila asked ${owner.en} for a corrected ${lower(back.label.en)}`, ru: `${ruOf(c.detail).replace(/\.?$/, ".")} Sila запросила у компании ${ruOf(owner)} исправленный документ «${ruOf(back.label)}»` } } : {}) });
    }
    // goods with no sale have no transaction value: the broker chooses the method the declaration states (графа 43, ТК
    // ЕАЭС ст. 39 п. 1; WL-10)
    if (valuationMethod(s) === undefined) out.push(blocker("no_method", "The goods weren't sold, so their customs value isn't the transaction value: choose the valuation method (box 43) first",
      "Товары не проданы, поэтому их таможенная стоимость определяется не по стоимости сделки: сначала выберите метод определения таможенной стоимости (гр. 43)"));
    // the customs value and the payments in roubles, at the Bank of Russia's rate: never signed without one (ТК ЕАЭС ст. 38
    // п. 8, ст. 52 п. 6: the rate on the day the declaration is registered; DT-10, RF-05)
    const { unrated } = customsValue(st, s);
    if (unrated.length) {
      const fact = renderBi(msg("procedure.noRate", { currencies: { text: listBi(unrated.map((c) => ({ en: c })), { and: false }) } }));
      out.push({ ...blocker("no_rate", `${fact.en}. ${RATE_THEN.en}`, `${ruOf(fact)}. ${ruOf(RATE_THEN)}`), fact });
    }
    // what the law asks the declaration to state, once the documents it comes from are in (filing.ts declarationGaps):
    // no sheet is signed with an item at 0 kg, without its packages, origin, value or 10-digit code (manual runs M1 and
    // M10, 12-13 November)
    const gaps = declarationGaps(st, s);
    if (gaps.length) {
      const said = gapsSaid(gaps, declItems(st, s).length), fact = { en: `The declaration doesn't state ${said.en} yet, which customs requires`, ru: `В декларации еще не указано: ${ruOf(said)} — этого требует таможня` };
      out.push({ ...blocker("incomplete", `${fact.en}. Approve it once it states ${gaps.length > 1 ? "them" : "it"}`, `${ruOf(fact)}. Подпишите ее, когда они будут указаны`), fact });
    }
    // box 31 in Russian: Latin letters are for the names the documents write so (trademarks, models, foreign companies);
    // Sila reads the invoice line's Russian description, never translates it, so an item without one is said to the broker,
    // who writes it in the declaration (Решение КТС № 257, раздел I п. 7; В-19). It holds nothing
    const bare = declItems(st, s).flatMap((it, i) => (/[А-Яа-яЁё]/.test(ruOf(it.desc)) ? [] : [i + 1]));
    if (bare.length) out.push(flag("description_ru", `The description in box 31 of item ${listIn(bare, "en")} has no Russian words: only names written in Latin letters in the documents may stay in them, so write the description in Russian`,
      `В описании товара в графе 31 (позиция ${listIn(bare, "ru")}) нет русского текста: латиницей пишутся только наименования, так написанные в документах, поэтому напишите описание по-русски`));
    // boxes 29 and 30 at a port with several posts of actual control: the warehouse's DO-1 report names the post and the
    // register document, once the goods are stored. Said to the broker, who adds it from the warehouse; it holds nothing
    // (live run of 14 December: Большой порт Санкт-Петербург left both boxes "not recorded" with no one asked for it)
    if (POSTS[s.post]?.controls && hasArrived(s) && !addedDocOf(st, s, "DO1")) out.push(flag("no_storage_report",
      "Boxes 29 and 30 need the temporary storage warehouse's DO-1 report: the port has several posts of actual control, and the report names the one the goods are under and the warehouse's register document. Add it to the file from the warehouse",
      "Для граф 29 и 30 нужен отчет ДО-1 склада временного хранения: в порту несколько постов фактического контроля, а отчет называет пост, под контролем которого товары, и документ о включении склада в реестр. Добавьте его в досье, получив от склада"));
    // and one a check asked its sender to correct for any other difference: the broker may approve without it
    const asked = flaggedOpen(st, s, a.org);
    for (const it of asked) {
      // (nor one held above already: in the broker's view a document it isn't sent is on its row without its id, LB-09)
      if (plain.some((c) => docIn(it) && c.docs.includes(rowDocId(it)!)) || out.some((x) => x.on === it.key)) continue;
      const owner = short(st, it.owner, { en: "its sender", ru: "его отправитель" });
      const why = rowReason(it) ?? { en: `The ${lower(it.label.en)} differs from the other documents`, ru: `Документ «${ruOf(it.label)}» расходится с другими документами` };
      // (about the document sent back: a page that lists it says it there, once: declaration-card.ts, D436)
      out.push({ ...flag("flagged", `${why.en.replace(/\.?$/, ".")} Sila asked ${owner.en} for a corrected ${lower(it.label.en)}`, `${ruOf(why).replace(/\.?$/, ".")} Sila запросила у компании ${ruOf(owner)} исправленный документ «${ruOf(it.label)}»`), on: it.key });
    }
    // what else the checks leave open, seen before signing and never holding it: the invoice's prices against the
    // proforma, unconfirmed by the importer (the value it declares); a document that differs from the file where the
    // importer says which is right (the invoice's origin, a code: what it declares, manual run E1); a reference that
    // fails its own check digit (keyed into the customs system as it stands it won't match the carrier's manifest). One already
    // asked for correction is said with its row above (the prices are the importer's to confirm whatever the invoice)
    for (const f of flags.filter((x) => !x.holds))
      if (f.kind === "price" || !asked.some((it) => docIn(it) && f.check.docs.includes(rowDocId(it)!))) out.push({ ...flag("flagged", f.check.detail.en, ruOf(f.check.detail)), check: f.check.key });
  }
  // the customs system takes a declaration against the carrier's manifest, which carries the arrival: not before it's known. The
  // arrival comes with the transport document, from whoever books the carriage under the terms
  const tr = s.checklist.find((i) => TRANSPORT_ITEMS.includes(i.type));
  // (a transport document not in yet is said once, as missing)
  if (!s.eta && !(tr && !docIn(tr) && out.some((x) => x.code === "missing" && x.reason.en.includes(lower(tr.label.en))))) {
    const who = short(st, tr?.owner, { en: "its sender", ru: "его отправитель" });
    const doc = tr ? { en: lower(tr.label.en), ru: lower(ruOf(tr.label)) } : { en: "transport document", ru: "транспортный документ" };
    // (a date the document gives that the file didn't take, from a party that doesn't record the arrival: the importer sets it)
    const stated = rowDoc(st, tr)?.arrivalStated;
    if (stated) out.push(blocker("no_arrival",
      `The ${doc.en} gives ${fmtDate(stated, "en")} as the arrival, a day that has come: ${who.en} doesn't record the goods' arrival, so it isn't on the file. Set the arrival date under Change dates. The customs system files a declaration against the arrival`,
      `В документе «${ruOf(doc)}» прибытие указано на ${fmtDate(stated, "ru")}, а этот день уже наступил: отправитель (${ruOf(who)}) не фиксирует прибытие товаров, поэтому дата не внесена в досье. Укажите дату прибытия в разделе «Изменить даты». Декларация подается в таможенной системе с учетом прибытия`));
    else out.push(blocker("no_arrival", rowDocId(tr)
      ? `The arrival date isn't on the file, because ${who.en} sent the ${doc.en} without it. The customs system files a declaration against the arrival`
      : `The arrival date comes with the ${doc.en}, which ${who.en} hasn't sent yet. The customs system files a declaration against the arrival`,
      rowDocId(tr)
        ? `Даты прибытия нет в досье: в документе «${ruOf(doc)}» (отправитель — ${ruOf(who)}) она не указана. Декларация подается в таможенной системе с учетом прибытия`
        : `Дата прибытия указывается в документе «${ruOf(doc)}», который еще не направлен (отправитель — ${ruOf(who)}). Декларация подается в таможенной системе с учетом прибытия`));
  }
  out.push(...beforeGoods(s), ...docsAtBank(st, s));
  return out;
}

/**
 * Paid for through the banks, the original documents reach the importer from its bank: against payment or acceptance
 * under a collection (URC 522 Art. 7), once it has settled under a credit. The declaration doesn't wait for them: the
 * importer, the party to the deal, declares (ТК ЕАЭС ст. 83 п. 1 пп. 1) on the documents it has, copies included (ст. 80
 * п. 6, ст. 108 п. 3), and one filed before arrival may still lack some (ст. 114 п. 1 пп. 2); the originals are what
 * the carrier delivers the goods against (the delivery order, bills.ts). Only a sale that fell through holds it: the
 * documents returned to the seller unpaid, or released to another party on its instruction, and the goods aren't the
 * importer's to declare.
 */
function docsAtBank(st: St, s: Shipment): Blocker[] {
  const w = docsWithBank(st, s);
  if (!w) return [];
  const bank = w.bank ? short(st, w.bank, { en: "the bank", ru: "банк" }) : { en: `${owns(short(st, s.importer, { en: "the importer", ru: "импортер" }).en)} bank`, ru: `банк компании ${ruOf(short(st, s.importer, { en: "the importer", ru: "импортер" }))}` }, imp = short(st, s.importer, { en: "the importer", ru: "импортер" }), sel = short(st, s.exporter, { en: "the seller", ru: "продавец" });
  if (w.ended === "returned") return [blocker("bank_documents", `${bank.en} returned the documents to ${sel.en} unpaid: the sale fell through, and the goods aren't ${owns(imp.en)} to declare`, `Банк ${ruOf(bank)} вернул документы компании ${ruOf(sel)} без оплаты: сделка не состоялась, и компания ${ruOf(imp)} не вправе декларировать товары`)];
  if (w.ended === "delivered") return [blocker("bank_documents", `${bank.en} released the documents to another party on ${owns(sel.en)} instruction: the goods went to someone else, and they aren't ${owns(imp.en)} to declare`, `По указанию компании ${ruOf(sel)} банк ${ruOf(bank)} выдал документы другой стороне: товары переданы другому лицу, и компания ${ruOf(imp)} не вправе их декларировать`)];
  // (refused at the bank and not yet paid: the goods aren't declared while the sale stands open on it, as nobody owes
  // duty on goods the carrier won't hand over without the bill the bank holds)
  if (w.refused) return [blocker("bank_documents", `${imp.en} refused the documents at ${bank.en}: the goods are declared once it pays, or as ${sel.en} instructs the bank`, `Компания ${ruOf(imp)} отказалась от документов в банке ${ruOf(bank)}: товары декларируются после оплаты или по указанию, которое компания ${ruOf(sel)} даст банку`)];
  return [];
}

/** A broker files under the importer's appointment only (ТК ЕАЭС ст. 401, 405): one ended or expired authorises nothing. */
const NOT_APPOINTED = blocker("not_appointed", "The importer's appointment of this broker has ended. The importer has to appoint a broker again first", "Договор импортера с этим таможенным представителем прекращен. Сначала импортер должен снова назначить представителя");

/**
 * The 30 days of a declaration filed before the goods arrive (ТК ЕАЭС ст. 114 п. 6): counted from the day after its
 * registration (the day its number says, or today while it isn't registered yet); the goods must be placed in the customs
 * control zone by `last`, and customs refuses their release where, by the file's arrival date, they come later (`late`).
 * None where the customs system takes no declaration before the goods arrive, or no arrival is known.
 */
export function preliminaryLapse(s: Pick<Shipment, "declaration" | "eta" | "post">, no = tempNoOf(s)): { from: string; last: string; late: boolean; registered: boolean } | undefined {
  if (!HOME.declaration.beforeArrival || !s.eta) return undefined;
  const day = registeredOn(no), from = day ?? postToday(s.post);
  return { from, last: addDays(from, PERIODS.preArrivalDays), late: homeDays(s.eta, from) > PERIODS.preArrivalDays, registered: !!day };
}

/** A declaration registered more than 30 days before the goods arrive, as said where its number is recorded and after:
 * the day it was registered, the last day to place the goods, their arrival (ТК ЕАЭС ст. 114 п. 6). None otherwise. */
export function lapseWords(s: Pick<Shipment, "declaration" | "eta" | "post">, no = tempNoOf(s)) {
  const lapse = preliminaryLapse(s, no);
  return lapse?.late && lapse.registered && no && s.eta ? renderBi(msg("procedure.lapse", { no: { code: no }, on: { date: lapse.from }, last: { date: lapse.last }, eta: { date: s.eta } })) : undefined;
}

/** The goods are in under a declaration registered ahead of them and not yet released: the broker's notice of their placement
 * is due by `last` (ТК ЕАЭС ст. 114 п. 3). The reminder (actions.ts) and the broker's plan read this one fact. */
export function placementDue(s: Shipment): { last: string; no: string; broker: string } | undefined {
  const lapse = preliminaryLapse(s), no = tempNoOf(s);
  return no && lapse?.registered && s.broker && !isCancelled(s) && !isReleased(s) && hasArrived(s) && homeDay(s.eta!) > lapse.from ? { last: lapse.last, no, broker: s.broker } : undefined;
}

/**
 * By sea and by air the declaration is filed against the carrier's manifest and the delivery order, once the goods are
 * in (TRADE-FLOWS S12–S14; ТК ЕАЭС ст. 88–89, 98); by land it may be filed before the truck arrives
 * (the FCS's practice). Flags: the authorised signatory may go ahead.
 */
function beforeGoods(s: Shipment): Blocker[] {
  const out: Blocker[] = [];
  // filed before the goods arrive, a declaration lapses where they aren't placed within 30 days after its registration:
  // registered today, so must they arrive (ТК ЕАЭС ст. 114 п. 6; QA WL-06)
  const days = PERIODS.preArrivalDays;
  if (s.eta && preliminaryLapse(s)?.late) {
    const said = renderBi(msg("procedure.arrivesLate", { eta: { date: s.eta }, days: { n: days }, from: { date: addDays(s.eta, -days) } }));
    out.push(flag("arrives_late", said.en, ruOf(said)));
  }
  if (s.mode === "land") return out;
  // (where the customs system takes a declaration before the goods arrive, nothing to flag: home.ts)
  if (!HOME.declaration.beforeArrival && s.eta && !hasArrived(s)) out.push(flag("not_arrived", "The goods haven't arrived yet, and the declaration is filed against the arrival", "Товары еще не прибыли, а декларация подается после их прибытия"));
  // where the customs system files the declaration against the delivery order (by sea and air, with the bill or air
  // waybill), it is approved once the order is in, as the broker's steps say; elsewhere the order only collects the
  // goods once they are released (home.ts)
  const dlv = s.checklist.find((i) => i.type === "DO");
  // (its fact alone where the sheet's line already says to approve once the order is in: D471)
  if (HOME.declaration.againstOrder && dlv && isOpen(dlv)) out.push({ ...blocker("no_delivery_order", "The delivery order isn't in yet. The declaration is filed against it, so approve it once the order is in", "Деливери-ордера еще нет. Декларация подается на его основании, поэтому подпишите ее, когда он поступит"),
    fact: { en: "The delivery order isn't in yet, and the declaration is filed against it", ru: "Деливери-ордера еще нет, а декларация подается на его основании" } });
  return out;
}

/**
 * Recording the filing: the customs system's number for the approved declaration, by anyone on the file's brokerage (whoever
 * keys it there), once. Sila's last act on the file; what the customs system decides after stays there.
 */
export function fileBlockers(st: St, s: Shipment, a: Actor, number: string): Blocker[] {
  const out = cancelled(s);
  if (a.org !== s.broker) return [...out, blocker("not_the_broker", "Only the file's broker records its filing", "Подачу декларации по досье отмечает только его таможенный представитель")];
  // a broker files under the importer's appointment only: one ended before the filing is recorded authorises no filing,
  // and the importer may hand the file to another broker (ТК ЕАЭС ст. 401, 405; QA WL-13)
  if (!inForce(st, s.importer, a.org)) out.push(NOT_APPOINTED);
  // (the 30 days counted from the number's own day: numberBlockers says it, the day of the number recorded)
  out.push(...beforeGoods(s).filter((x) => x.code !== "arrives_late" || !registeredOn(number)));
  if (beingPrepared(s)) out.push(blocker("not_approved", "The authorised signatory approves the declaration first", "Сначала декларацию подписывает уполномоченное лицо"));
  else if (declStage(s) !== "approved") out.push(blocker("already_filed", "The filing is already recorded", "Подача уже отмечена"));
  out.push(...numberBlockers(s, number));
  return out;
}

export { registeredOn };
/** A goods declaration's registration number has the form customs gives it: the 8-digit code of the customs office, the
 *  registration date (DDMMYY, a real day) and the 7-digit number, slash-separated. */
export const declarationNoOk = (number: string) => !!registeredOn(number);

/**
 * What a registration number can't be: it must be in customs' form, read from the customs system as given. Which office
 * registered it and on what day is customs' record, not Sila's to second-guess (the owner, 6 December, WL-02: «зачем нам
 * эти решения брать на себя? Зачем в этот микроменеджмент входить»): an electronic declaration centre registers most
 * declarations under its own code, not the post's.
 */
export function numberBlockers(s: Shipment, number: string): Blocker[] {
  // a number registered more than 30 days before the goods arrive: customs refuses their release where they aren't
  // placed in its zone by then, said as the number is recorded, from the number's own day (ТК ЕАЭС ст. 114 п. 6; the
  // owner, 21 December, Obs-10j)
  // (the office the number begins with is one the classifier of customs bodies holds, as a post named anywhere else is:
  // audit R2-71, 10317120 taken and the sheet then naming it «Таможенный орган регистрации»)
  const office = number.trim().slice(0, 8);
  if (registeredOn(number) && !officeName(office)) return [blocker("unknown_office", `${office} isn't a customs office in the classifier of customs bodies: give the number as the customs system shows it`, `${office} нет в классификаторе таможенных органов: укажите номер, как его показывает таможенная система`)];
  if (registeredOn(number)) { const said = lapseWords(s, number.trim().toUpperCase());
    return said ? [flag("arrives_late", said.en, ruOf(said))] : []; }
  return [blocker("bad_number", "Give the declaration's registration number as the customs system shows it: the customs office's code, the date and the number, as 10228020/291126/0000417", "Укажите регистрационный номер декларации, как его показывает таможенная система: код таможенного органа, дата и номер, например 10228020/291126/0000417")];
}

export const canPrepare = (st: St, s: Shipment, a: Actor) => !refusals(prepareBlockers(st, s, a)).length;
export { flags, refusals };

// ------------------------------------------------------------------ the agencies

/**
 * Does the agency still decide on this file's goods? Until its own outcome (a re-test isn't one): before arrival it
 * checks and plans, after the declaration it decides in its own system.
 */
export function agencyDecides(s: Shipment, org?: string, st?: Pick<State, "orgs">) {
  const o = org ? s.agencies?.[org]?.outcome : undefined;
  return !isCancelled(s) && !(o && finalFor(org ? st?.orgs[org] : undefined, o.kind));
}

/** An agency recording, on its own desk, the outcome it gave in its own system: once the goods are here. */
export function outcomeBlockers(st: Pick<State, "orgs">, s: Shipment, org: string, ref: string): Blocker[] {
  const out = cancelled(s);
  if (!hasArrived(s)) { const d = s.eta ? day(s.eta) : undefined; out.push(d ? flag("not_arrived", `The goods aren't here yet: they arrive on ${d.en}`, `Товары еще не прибыли: прибытие ${ruOf(d)}`) : flag("not_arrived", "The goods aren't here yet: their arrival date isn't known", "Товары еще не прибыли: дата прибытия неизвестна")); }
  // an agency decides on the broker's declaration, in its own system: not before the customs system has it (the broker's approval
  // in Sila comes first, its filing after)
  if (!filedInCustoms(s)) out.push(flag("not_declared", "Not filed in the customs system yet: the decision is on the filed declaration", "Декларация еще не подана в таможенную систему: решение принимается по поданной декларации"));
  const o = s.agencies?.[org]?.outcome;
  if (o && finalFor(st.orgs[org], o.kind)) out.push(blocker("already_decided", `The outcome is already recorded: ${outcomeName(st.orgs[org], o.kind).en} (ref ${o.ref})`, `Решение уже записано: ${ruOf(outcomeName(st.orgs[org], o.kind))} (номер ${o.ref})`));
  if (!ref.trim()) out.push(blocker("no_reference", "Give the reference the decision has in the agency's own system", "Укажите номер решения в собственной системе органа"));
  return out;
}

// ------------------------------------------------------------------ the record, checked against the procedure

/**
 * A fact on a file before what it rests on: either something the record can't hold (a declaration filed without a
 * authorised signatory's approval, checked before it was filed: `steps` empty), or a step taken past a flag, which is the
 * taker's call and is recorded on the file when they take it (`steps`: the steps whose record covers it).
 */
export type OutOfOrder = { shipment: string; code: string; reason: Bi; steps: string[] };

/**
 * Every fact on record before what it rests on, by what the record holds and when: the same rules as the blockers
 * above, read back over a state.
 */
export function outOfOrder(st: Pick<State, "shipments" | "docs" | "orgs">): OutOfOrder[] {
  const out: OutOfOrder[] = [];
  const t = (iso?: string) => (iso ? Date.parse(iso) : undefined);
  /** `a` happened before `b` (both on record) */
  const early = (a?: string, b?: string) => a !== undefined && b !== undefined && Date.parse(a) < Date.parse(b);
  for (const s of st.shipments) {
    /** what the record can't hold */
    const bad = (b: Blocker) => out.push({ shipment: s.id, code: b.code, reason: b.reason, steps: [] });
    /** a step taken past a flag: covered by the record of any of `steps` */
    const past = (steps: string[], b: Blocker) => out.push({ shipment: s.id, code: b.code, reason: b.reason, steps });
    const d = declarationOf(s);
    const docAt = (it?: ChecklistItem) => (rowDocId(it) ? rowDoc(st, it)?.at : undefined);
    const order = s.checklist.find((i) => i.type === "DO");
    /** the goods were here at `when`: their delivery order was in, or their arrival date had come */
    const hereAt = (when: string) => {
      const w = Date.parse(when), o = t(docAt(order));
      return (o !== undefined && o <= w) || arrivalCome(s.eta, when);
    };
    if (!datesInOrder(s.etd, s.eta)) bad(blocker("dates_order", "The goods arrive before they leave", "Товары прибывают раньше, чем отправлены"));

    // the declaration: prepared (past what was open, at the broker's call), then approved by an authorised signatory
    if (declStage(s) === "draft" || declStage(s) === "approved")
      for (const it of s.checklist) if (gateOf(it) === "declaration" && !fromFiling(it) && !fromQuestion(it) && it.type !== "DO" && toSend(it))
        past(["prepare"], blocker("prepared_without", `Prepared while the ${lower(it.label.en)} wasn't in`, `Подготовлена, когда документа «${ruOf(it.label)}» еще не было`));
    if (declStage(s) === "approved" && !d.approvedBy) bad(blocker("approved_unsigned", "Approved without an authorised signatory", "Подписана без уполномоченного лица"));
    if (early(d.approvedAt, d.preparedAt)) bad(blocker("approved_before_prepared", "Approved before it was prepared", "Подписана до подготовки"));

    // an agency records the outcome it gave, in its own system, once the goods are here
    for (const [org, side] of Object.entries(s.agencies ?? {})) {
      const o = side?.outcome;
      if (o && !hereAt(o.at)) past([`outcome:${org}`], blocker("outcome_before_arrival", `${short(st, org, { en: "The agency", ru: "Контролирующий орган" }).en} recorded its outcome before the goods arrived`, `${ruOf(short(st, org, { en: "The agency", ru: "Контролирующий орган" }))}: результат записан до прибытия товаров`));
    }

    // goods consigned to a bank: the delivery order follows the bank's release
    const orderDoc = rowDoc(st, order);
    if (bankHoldOf(s) && orderDoc && orderDoc.submittedBy === s.agent) {
      const rel = bankReleasedAt(s);
      if (!rel || early(orderDoc.at, rel)) past(["submit:DO"], blocker("order_before_bank", "The delivery order issued before the bank the goods are consigned to released them", "Деливери-ордер выдан до того, как банк-грузополучатель выдал товары"));
    }
  }
  return out;
}

/**
 * What the record holds that the actions wouldn't have written: facts it can't hold, and steps past a flag with no
 * record on the file that someone went ahead (data written around the actions). A database written only through the
 * commands has none (`npm run check-order`).
 */
export function unrecorded(st: Pick<State, "shipments" | "docs" | "orgs">): OutOfOrder[] {
  const files = new Map(st.shipments.map((s) => [s.id, s]));
  return outOfOrder(st).filter((x) => !x.steps.length || !wentAheadOf(files.get(x.shipment) ?? {}).some((w) => x.steps.includes(w.step)));
}
