import { flagsOnFile } from "./open";
import type { Bi } from "../i18n";
import { HOME } from "./home";
import { finalFor, outcomeName } from "./agency";
import { againstTerms, docsWithBank, heldForAdvance, heldForCredit, heldForProforma } from "./bank";
import { eblHeldByView, eblHolderOf, eblInHand, eblSurrenderedTo, guaranteeOf, isEbl, issuedBillDoc, originalsLine, originalsSentOut, originalsToReturn, telexRelease } from "./bills";
import { arrivalCome, askedOfImporter, bankReleasedAt, beingPrepared, datesInOrder, declarationOf, declStage, filedInCustoms, fromFiling, gateOf, goodsLines, hasArrived, heldByBank, holdsApproval, isAsk, isDeclared, isOpen, meant, ON_ARRIVAL, rowSender, waitsFor } from "./engine";
import { inChain, isLicensedOn, type Actor } from "./policy";
import { blocker, flag, refusals, flags, type Blocker } from "./refuse";
import type { ChecklistItem, Shipment, State } from "./types";
import { dateFormat } from "../format";
import { fabricating } from "./env";
import { inForce, seesDoc, usersOf } from "./view";
import { docOn, eblBill, TRANSPORT_ITEMS, isBill } from "./catalog";
import { permitsFirst } from "./process";
import { declarationGaps, gapsSaid } from "./filing";
import { arFem, lowerFirst, owns, upperFirst, listIn, ruOf } from "../i18n";
import { msg, renderBi } from "./msg";
import { partAr } from "./parties";
import { askingBank, awaitsConfirm, docIn, fromQuestion, keptByImporter, optionalAsked, refusingBank, rowChecked, rowDoc, rowDocId, rowReason, sentBack, toSend } from "./rows";
import { isCancelled, orderAnswer, wentAheadOf } from "./stage";
import { actsOf, bankHoldOf, bankSettledAt, holdingBank, inBankSet, replacementOf } from "./money";

// The import's procedure as far as Sila goes, in one place: what each step of a file waits for, in the order Kuwait's
// procedure has it (research/07, research/20). Two kinds of blocker (refuse.ts): a refusal is who may act and what the
// record needs (something there to act on, a step not taken twice), and stops the step; a flag is what the procedure
// still has open (a document out for correction, a bank's release not given), and the person taking the step may go past
// it: Sila says what is open, the step goes ahead at their discretion and records what was open on the file (actions.ts
// goneAhead). The screens list both, and the tests take every step before its time. Who may act at all is policy.ts.
//
//   the supplier's and the forwarder's documents, the approvals obtained before import, the company papers, the
//   delivery order (the shipping agent's, after a bank's release where the goods are consigned to one)
//     → the declaration: prepared from them (each released to the broker), then approved by a licensed broker.
//   That is Sila's last step: the broker files the declaration in MicroClear from its sheet, and customs' result, the
//   duty, the agencies' releases, customs' release and the port follow in the systems that own them.

type St = Pick<State, "orgs" | "people" | "mandates" | "docs"> & Partial<Pick<State, "bankSets">>;

const day = (iso: string): Bi => ({
  en: dateFormat(HOME.locale.en, { day: "numeric", month: "short", year: "numeric", timeZone: HOME.timeZone }).format(new Date(iso)),
  ar: dateFormat(HOME.locale.ar, { day: "numeric", month: "long", year: "numeric", timeZone: HOME.timeZone }).format(new Date(iso)),
  ru: dateFormat(HOME.locale.ru, { day: "numeric", month: "long", year: "numeric", timeZone: HOME.timeZone }).format(new Date(iso)),
});
const short = (st: Pick<State, "orgs">, org: string | undefined, fallback: Bi): Bi => (org && st.orgs[org]?.short) || fallback;
/** A label mid-sentence: "Packing list" → "packing list", but "GCC certificate" stays. */
const lower = lowerFirst;

const cancelled = (s: Shipment): Blocker[] => (isCancelled(s) ? [blocker("cancelled", "The file was cancelled", "أُلغي الملف", "Досье отменено")] : []);

/**
 * Goods consigned to a bank and not released by it yet: the carrier gives them to the importer only on the bank's
 * release (the bill of lading endorsed to the importer, or the bank's release to the carrier), once the importer has
 * paid or accepted under the credit or the collection.
 */
const bankHolds = (st: Pick<State, "orgs">, s: Shipment): Blocker[] => {
  if (!bankHoldOf(s) || !heldByBank(s)) return [];
  const bank = short(st, holdingBank(s), { en: "the bank", ar: "البنك", ru: "банк" }), imp = short(st, s.importer, { en: "the importer", ar: "المستورد", ru: "импортер" });
  // by road there is no delivery order: the carrier hands the goods over on the bank's release
  return [s.mode === "land"
    ? flag("bank_release", `The goods are consigned to ${bank.en}: the carrier hands them over on its release to ${imp.en}`, `البضاعة مرسلة إلى ${bank.ar}: يسلّمها الناقل بعد إفراجه عنها إلى ${imp.ar}`, `Грузополучатель — ${ruOf(bank)}: перевозчик выдает товары по его разрешению компании ${ruOf(imp)}`)
    : flag("bank_release", `The goods are consigned to ${bank.en}: the delivery order follows its release to ${imp.en}`, `البضاعة مرسلة إلى ${bank.ar}: يصدر إذن التسليم بعد إفراجه عنها إلى ${imp.ar}`, `Грузополучатель — ${ruOf(bank)}: деливери-ордер выдается после его разрешения на выдачу компании ${ruOf(imp)}`)];
};

/**
 * A bill of lading to order, paid through the banks: the original bills reach the importer from its bank once it pays,
 * accepts the draft or settles (URC 522 Art. 7; UCP 600), and the shipping agent issues the delivery order against one
 * handed in to it (Maritime Commercial Law Art. 185). A flag: the agent may still deliver against the bank's shipping
 * guarantee, which the importer records (canRecordGuarantee): then nothing waits for the bill.
 */
export const billAtBank = (st: St, s: Shipment): Blocker[] => {
  // (issued against the bank's shipping guarantee instead, as the importer recorded)
  // (and consigned to the bank, which gives its release instead: bankHolds)
  if (s.mode !== "sea" || (s.billKind ?? "paper") !== "paper" || telexRelease(s) || bankHoldOf(s) || guaranteeOf(s)) return [];
  const w = docsWithBank(st, s);
  if (!w) return [];
  const imp = short(st, s.importer, { en: "the importer", ar: "المستورد", ru: "импортер" });
  const bank = w.bank ? short(st, w.bank, { en: "the bank", ar: "البنك", ru: "банк" }) : { en: `${owns(imp.en)} bank`, ar: `بنك ${imp.ar}`, ru: `Банк компании ${ruOf(imp)}` };
  // the collection ended without the importer: the bank sent the documents back to the seller, or released them to the
  // party the seller named, the original bills with them
  if (w.ended) {
    const seller = short(st, s.exporter, { en: "the seller", ar: "البائع", ru: "продавец" });
    return [flag("bill_at_bank", w.ended === "returned"
      ? `${bank.en} returned the documents to ${seller.en} unpaid, the original bills of lading with them: the delivery order is issued against one handed in`
      : `${bank.en} released the documents to another party on ${owns(seller.en)} instruction, the original bills of lading with them: the delivery order is issued against one handed in`,
    w.ended === "returned"
      ? `أعاد ${bank.ar} المستندات إلى ${seller.ar} دون سداد، ومعها أصول سند الشحن: يصدر إذن التسليم مقابل أصل يُسلَّم`
      : `أفرج ${bank.ar} عن المستندات لطرف آخر بتعليمات ${seller.ar}، ومعها أصول سند الشحن: يصدر إذن التسليم مقابل أصل يُسلَّم`)];
  }
  const how = w.ask === "settle" ? { en: "settles under the credit", ar: "تسدّد بموجب الاعتماد", ru: "производит расчет по аккредитиву" } : w.ask === "accept" ? { en: "accepts the draft", ar: "تقبل الكمبيالة", ru: "акцептует тратту" } : { en: "pays for the documents", ar: "تدفع قيمة المستندات", ru: "оплачивает документы" };
  return [flag("bill_at_bank", `The original bills of lading are with ${bank.en} until ${imp.en} ${how.en}: the delivery order is issued against one handed in, or against the bank's shipping guarantee`,
    `أصول سند الشحن لدى ${bank.ar} حتى ${how.ar} ${imp.ar}: يصدر إذن التسليم مقابل أصل يُسلَّم، أو مقابل الضمان الملاحي من البنك`, `Оригиналы коносамента находятся в ${ruOf(bank)}, пока ${ruOf(imp)} ${ruOf(how)}: деливери-ордер выдается против сданного оригинала или против банковской гарантии`)];
};

// ------------------------------------------------------------------ documents


/**
 * A party in the chain that won't use its link (or register): the importer, or its broker, adds that party's document
 * itself, as it received it outside Sila. It is recorded as added for that party and signed by whoever adds it; the
 * checks say it isn't signed by its issuer. An eBL is issued in Sila only, and the broker's appointment is signed there.
 */
/** The company a party handed its documents to sends them for it, as received from it. */
export const sendsFor = (s: Pick<Shipment, "handedTo" | "billKind">, a: Actor, it: Pick<ChecklistItem, "owner" | "key" | "type" | "question">) =>
  it.owner !== a.org && rowSender(s, it) === a.org;
export const addsFor = (st: Pick<State, "orgs">, s: Shipment, a: Actor, it: ChecklistItem) =>
  (a.org === s.importer || (!!s.broker && a.org === s.broker)) && it.owner !== a.org && it.owner !== s.importer && it.owner !== s.broker
  && inChain(st, it.owner) && it.type !== "MANDATE" && !eblBill(s, it.type);

/**
 * A document its sender corrects of its own accord: a new version takes its place and the earlier one stays on the
 * record (the importer or its broker, for a party that won't use its link, corrects what it added for it). Not once
 * the document has left the file: in a bank's set (presented under a credit, or sent for collection: corrected when the
 * bank refuses or returns it), on a declaration the licensed broker approved (customs asks for an amended copy), or a
 * paper bill whose originals are out (corrected against the full set, returned for correction). A credit is amended by
 * its bank, what is issued or signed in Sila is amended there, and a company paper is renewed on the company's account.
 */
const correctsOwn = (st: St, s: Shipment, a: Actor, it: ChecklistItem) => {
  const doc = rowDoc(st, it);
  if (!doc || isOpen(it) || it.fromPapers || it.type === "LC" || it.type === "MANDATE" || isEbl(doc) || issuedBillDoc(st, s) === doc) return false;
  if (it.owner !== a.org && !((addsFor(st, s, a, it) || sendsFor(s, a, it)) && doc.addedFor === it.owner)) return false;
  if (inBankSet(st, s, doc.id)) return false;
  if (isDeclared(s)) return false;
  return !(it.type === "BL" && originalsSentOut(s));
};

/** What stands before a document can go into its checklist slot (its owner sending it, or one adding it for the owner). */
export function submitBlockers(st: St, s: Shipment, a: Actor, it: ChecklistItem): Blocker[] {
  const out = cancelled(s);
  // a supplier that declined the order sends nothing more on it
  if (a.org === s.exporter && orderAnswer(s) === "declined") out.push(blocker("order_declined", "You declined this order", "اعتذرتم عن هذا الطلب", "Вы отклонили этот заказ"));
  if (it.owner !== a.org && !addsFor(st, s, a, it) && !sendsFor(s, a, it)) out.push(blocker("not_yours", `The ${lower(it.label.en)} is ${owns(short(st, it.owner, { en: "another party", ar: "طرف آخر", ru: "другая сторона" }).en)} to send`, `${it.label.ar} يرسلها ${short(st, it.owner, { en: "", ar: "طرف آخر" }).ar}`));
  // (a credit's issuing bank sends its amendments, or corrects its upload, as a new version at any time, until it took
  // up the documents under it and released them: the credit is used)
  const amending = it.type === "LC" && it.owner === a.org && st.orgs[a.org]?.kind === "bank";
  if (it.type === "LC" && docIn(it) && bankSettledAt(s)) out.push(blocker("credit_used", "The credit is used: its bank took up the documents and released them", "استُخدم الاعتماد: تسلّم بنكه المستندات وأفرج عنها", "Аккредитив использован: банк принял документы и выдал их"));
  // (a credit's documents the bank refused, or returned, are corrected as new versions and presented again, whether or
  // not the refusal named them: UCP 600 Art. 16)
  const refused = s.payment === "lc" && docIn(it) && it.owner === a.org && (st.bankSets ?? []).some((x) => x.shipment === s.id && x.to === s.bank && !replacementOf(x)
    && x.docs.includes(rowDocId(it)!) && ["discrepant", "returned"].includes(actsOf(x)?.at(-1)?.kind ?? ""));
  // (before they are presented, a document Sila's check against the credit holds them on is the sender's to correct: a
  // new version takes its place, and they go to the bank once nothing holds them)
  const toCorrect = s.payment === "lc" && docIn(it) && it.owner === a.org && !inBankSet(st, s, rowDocId(it)!)
    && againstTerms(st, s).some((r) => r.ok === false && !r.credit && r.docs.includes(rowDocId(it)!));
  if (!isOpen(it) && !amending && !refused && !toCorrect && !correctsOwn(st, s, a, it)) out.push(blocker("already_in", `The ${lower(it.label.en)} is already in`, `${it.label.ar} ${arFem(it.label.ar) ? "مقدّمة" : "مقدّم"} بالفعل`, `Документ «${ruOf(it.label)}» уже получен`));
  // a paper bill sent back once its originals were out: the corrected one is issued against the full set, which comes back
  // first from whoever holds it
  const back = originalsToReturn(s);
  if (it.type === "BL" && back) out.push(blocker("originals_out",
    `The corrected bill is issued against the full set of originals: ${short(st, back.from, { en: "the importer", ar: "المستورد", ru: "импортер" }).en} sends them back first`,
    `يصدر سند الشحن المصحح مقابل المجموعة الكاملة من الأصول: يعيدها ${partAr(s, back.from, st.orgs[back.from]?.kind)} ${short(st, back.from, { en: "", ar: "", ru: "" }).ar} أولاً`));
  // an eBL is issued in Sila by the line or forwarder, and its title passes on Sila's register: never uploaded (a bill
  // the line won't issue in Sila is paper or a sea waybill: the importer changes the form on the file)
  if (isBill(it.type) && s.billKind === "ebl") out.push(s.forwarder
    ? blocker("ebl_in_sila", "An eBL is issued in Sila by the line or forwarder, not uploaded", "يصدر سند الشحن الإلكتروني في صلة من الخط أو وكيل الشحن، ولا يُرفع", "Электронный коносамент выпускает в Sila линия или экспедитор, его не загружают")
    : blocker("ebl_in_sila", "An eBL is issued in Sila by the shipping line, not uploaded", "يصدر سند الشحن الإلكتروني في صلة من الخط الملاحي، ولا يُرفع", "Электронный коносамент выпускает в Sila судоходная линия, его не загружают"));
  // the broker's appointment is signed in Sila as the importer chooses its broker, and the broker accepts it: never uploaded
  if (it.type === "MANDATE") out.push(blocker("signed_in_sila", "The broker's appointment is signed in Sila as you choose your broker, not uploaded", "يوقَّع تفويض المخلّص في صلة عند اختيار مخلّصكم، ولا يُرفع", "Договор с таможенным представителем подписывается в Sila при его выборе, его не загружают"));
  // under a credit still to count the supplier isn't asked for these yet: sending them is its call
  if ((a.org === s.exporter || a.org === s.forwarder) && heldForCredit(st, s, it)) out.push(flag("before_credit", "The letter of credit isn't in yet: what you present under it follows its terms", "لم يرد الاعتماد المستندي بعد: ما تقدّمونه بموجبه يتبع شروطه",
    { en: "The letter of credit isn't in yet", ar: "لم يرد الاعتماد المستندي بعد", ru: "Аккредитив еще не поступил" }, "Аккредитива еще нет: то, что вы представляете по нему, следует его условиям"));
  // paid in advance, the seller ships once the money is in its account: sending before it confirms that is its call
  if ((a.org === s.exporter || a.org === s.forwarder) && heldForAdvance(s, it)) out.push(flag("before_payment", a.org === s.exporter
    ? "You haven't confirmed the payment reached you yet: you're asked for this once you do" : "The seller hasn't confirmed the importer's payment yet: you're asked for this once it does",
    a.org === s.exporter ? "لم تؤكّدوا بعد وصول الدفعة إليكم: يُطلب منكم هذا بعد تأكيدها" : "لم يؤكّد البائع بعد وصول دفعة المستورد: يُطلب منكم هذا بعد تأكيده",
    { en: "The seller hasn't confirmed the importer's payment yet", ar: "لم يؤكّد البائع بعد وصول دفعة المستورد", ru: "Продавец еще не подтвердил платеж импортера" }));
  // by collection or on open account, the deal comes first: sending before the proforma is in is the sender's call
  if ((a.org === s.exporter || a.org === s.forwarder) && heldForProforma(s, it)) out.push(flag("before_proforma", a.org === s.exporter
    ? "Your proforma invoice isn't in yet: you're asked for this once it is" : "The seller's proforma invoice isn't in yet: you're asked for this once it is",
    a.org === s.exporter ? "لم ترد فاتورتكم المبدئية بعد: يُطلب منكم هذا بعد ورودها" : "لم ترد الفاتورة المبدئية من البائع بعد: يُطلب منكم هذا بعد ورودها",
    { en: "The seller's proforma invoice isn't in yet", ar: "لم ترد الفاتورة المبدئية من البائع بعد", ru: "Проформа-инвойс продавца еще не поступила" }));
  // the bank issues its credit when it decides: what it asked the importer for and is still out is said, not enforced
  if (it.type === "LC" && it.owner === a.org && st.orgs[a.org]?.kind === "bank" && isOpen(it)) {
    const asked = askedOfImporter(s, a.org).filter(isOpen);
    if (asked.length) out.push(flag("asks_open", `You asked ${short(st, s.importer, { en: "the importer", ar: "", ru: "импортер" }).en} for ${listIn(asked.map((x) => `the ${lower(docOn(s, x.type).en)}`), "en", { and: false })}: not in yet`,
      `طلبتم من ${short(st, s.importer, { en: "", ar: "المستورد" }).ar} ${listIn(asked.map((x) => docOn(s, x.type).ar), "ar", { and: false })}: لم تصل بعد`,
      renderBi(msg("wentAhead.record.asksOpen", { bank: { org: a.org }, importer: { org: s.importer }, what: { list: asked.map((x) => ({ docType: x.type })) } }), { st, s }),
      `Вы запросили у ${ruOf(short(st, s.importer, { en: "the importer", ar: "", ru: "импортер" }))}: ${listIn(asked.map((x) => `«${ruOf(docOn(s, x.type))}»`), "ru", { and: false })} — еще не получено`));
  }
  // paid in advance, the money goes before the permits the goods need are in: the importer's call, said
  if (it.type === "SETTLE" && it.owner === a.org) {
    const out2 = permitsFirst(s).filter(isOpen);
    if (out2.length) out.push(flag("no_permit", `${upperFirst(listIn(out2.map((x) => `the ${lower(docOn(s, x.type).en)}`), "en"))} ${out2.length > 1 ? "aren't" : "isn't"} in yet: without ${out2.length > 1 ? "them" : "it"} the goods may not be let in`,
      // (several, or one feminine, agree as Arabic agrees with things: "لم ترد … من دونها")
      out2.length > 1 || arFem(docOn(s, out2[0].type).ar) ? `لم ترد ${listIn(out2.map((x) => docOn(s, x.type).ar), "ar")} بعد: من دونها قد لا يُسمح بدخول البضاعة`
        : `لم يرد ${docOn(s, out2[0].type).ar} بعد: من دونه قد لا يُسمح بدخول البضاعة`));
  }
  const pre = waitsFor(it, s);
  // (a transfer is paid against the proforma; a certificate or a credit is issued from what it is made from)
  if (pre) out.push(it.type === "SETTLE" ? flag("made_from", `You pay against the ${lower(pre.label.en)}, which isn't in yet`, `تدفعون بموجب ${pre.label.ar}، ولم تُقدَّم بعد`,
      renderBi(msg("wentAhead.record.paidAgainst", { doc: { text: pre.label, noun: true } })), `Вы платите по документу «${ruOf(pre.label)}», которого еще нет`)
    : it.type === "PAAF" || it.type === "CHEM" ? flag("made_from", `The ${lower(it.label.en)} is applied for with the ${lower(pre.label.en)}, which isn't in yet`, `يُطلب ${it.label.ar} بموجب ${pre.label.ar}، ولم تُقدَّم بعد`, `Документ «${ruOf(it.label)}» оформляется на основании документа «${ruOf(pre.label)}», которого еще нет`)
    : flag("made_from", `The ${lower(it.label.en)} is made from the ${lower(pre.label.en)}, which isn't in yet`, `تُصدر ${it.label.ar} بناءً على ${pre.label.ar}، ولم تُقدَّم بعد`, `Документ «${ruOf(it.label)}» составляется по документу «${ruOf(pre.label)}», которого еще нет`));
  // what the carrier gives with the goods comes once they have arrived: the delivery order (the shipping agent's to give,
  // against its charges and the bill as it decides), the temperature records of the journey, the master's report
  if (ON_ARRIVAL.includes(it.type) && !fabricating() && !(s.eta && hasArrived(s))) out.push(it.type === "DO"
    ? (s.eta ? blocker("do_before_arrival", `The delivery order is issued once the goods arrive, on ${day(s.eta).en}`, `يصدر إذن التسليم بعد وصول البضاعة في ${day(s.eta).ar}`, `Деливери-ордер выдается по прибытии товаров, ${ruOf(day(s.eta))}`)
      : blocker("do_before_arrival", "The delivery order is issued once the goods have arrived, so their arrival date is needed first", "يصدر إذن التسليم بعد وصول البضاعة، فيلزم موعد وصولها أولاً", "Деливери-ордер выдается после прибытия товаров, поэтому сначала нужна дата прибытия"))
    : s.eta ? blocker("before_arrival", `The carrier gives this once the goods arrive, on ${day(s.eta).en}`, `يقدّمه الناقل بعد وصول البضاعة في ${day(s.eta).ar}`, `Перевозчик выдает его по прибытии товаров, ${ruOf(day(s.eta))}`)
      : blocker("before_arrival", "The carrier gives this once the goods have arrived, so their arrival date is needed first", "يقدّمه الناقل بعد وصول البضاعة، فيلزم موعد وصولها أولاً", "Перевозчик выдает его после прибытия товаров, поэтому сначала нужна дата прибытия"));
  // the delivery order is issued against the transport document; Sila holds it back for nothing else but a bank the
  // goods are consigned to, and an eBL not surrendered
  // (one in and sent back for correction is in: the carrier's side may not see it, but it was issued)
  const bill = it.type === "DO" && !fabricating() ? s.checklist.find((i) => TRANSPORT_ITEMS.includes(i.type) && toSend(i)) : undefined;
  if (bill) out.push(blocker("no_transport_doc", `The delivery order is issued against the ${lower(docOn(s, bill.type).en)}, which isn't in yet`, `يصدر إذن التسليم مقابل ${docOn(s, bill.type).ar}، ولم تُقدَّم بعد`, `Деливери-ордер выдается против документа «${ruOf(docOn(s, bill.type))}», которого еще нет`));
  if (it.type === "DO") out.push(...bankHolds(st, s), ...billAtBank(st, s), ...eblHeld(st, s, a.org));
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
  if (to && to === org) return [blocker("ebl_not_surrendered", "The delivery order is issued once you accept the eBL's surrender for delivery",
    "يصدر إذن التسليم بعد أن تقبلوا تسلّم سند الشحن الإلكتروني لاستلام البضاعة", "Деливери-ордер выдается после того, как вы примете сдачу электронного коносамента для выдачи груза")];
  if (to) {
    const them = short(st, to, { en: "the line", ar: "الخط", ru: "линия" });
    return [blocker("ebl_not_surrendered", `The delivery order is issued once ${them.en} accepts the eBL's surrender for delivery`,
      `يصدر إذن التسليم بعد أن يقبل ${them.ar} تسلّم سند الشحن الإلكتروني لاستلام البضاعة`, `Деливери-ордер выдается после того, как ${ruOf(them)} примет сдачу электронного коносамента для выдачи груза`)];
  }
  // (to the holder itself, "you": manual run M6 F120 read "Hawally Test Imports still holds it" on Hawally's own file)
  if (by === org) return [blocker("ebl_not_surrendered", "The delivery order is issued against the eBL's surrender for delivery, and you still hold it",
    "يصدر إذن التسليم مقابل تسليم سند الشحن الإلكتروني لاستلام البضاعة، وما زال لديكم", "Деливери-ордер выдается против сдачи электронного коносамента для выдачи груза, а он все еще у вас")];
  const holder = short(st, by, { en: "the holder", ar: "حاملها", ru: "держатель" });
  return [blocker("ebl_not_surrendered", `The delivery order is issued against the eBL's surrender for delivery, and ${holder.en} still holds it`,
    `يصدر إذن التسليم مقابل تسليم سند الشحن الإلكتروني لاستلام البضاعة، وما زال لدى ${holder.ar}`, `Деливери-ордер выдается против сдачи электронного коносамента для выдачи груза, а он все еще у ${ruOf(holder)}`)];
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
const declaredFrom = (st: St, s: Shipment, broker: string) => s.checklist.filter((it) => (it.owner === broker || usersOf(st, s, it.type).includes(broker))
  && !askingBank(it) && !isAsk(it) && (it.type !== "DO" || sentBack(it)) && !(refusingBank(it) && sentBack(it)) && it.type !== "MANDATE");

export function prepareBlockers(st: St, s: Shipment, a: Actor): Blocker[] {
  const out = cancelled(s);
  if (a.org !== s.broker) return [...out, blocker("not_the_broker", "Only the file's broker prepares its declaration", "لا يُعدّ البيان إلا مخلّص الملف", "Декларацию по досье готовит только его таможенный представитель")];
  if (!inForce(st, s.importer, a.org)) return [...out, NOT_APPOINTED];
  if (declStage(s) !== "not_ready") return [...out, blocker("already_prepared", "The declaration is already prepared", "البيان مُعدّ بالفعل", "Декларация уже подготовлена")];
  for (const it of s.checklist) {
    const owner = short(st, it.owner, { en: "its sender", ar: "المرسل", ru: "его отправитель" }), n = out.length;
    // only what the broker declares from: a document it has no use for (the letter of credit, the bank's papers) never
    // holds it up, nor a bank's refusal of a document in the seller's presentation (the sale's matter, not customs')
    if (it.owner !== a.org && !usersOf(st, s, it.type).includes(a.org)) continue;
    // what the importer's bank asked the importer for is between them: the broker doesn't see it; nor what a party asked
    // for beyond the law's (between it and the company it asked)
    if (askingBank(it) || isAsk(it)) continue;
    // the delivery order is what the declaration is filed against, after arrival: it is prepared without it (the
    // approval waits for it, beforeGoods)
    if (it.type === "DO" && !sentBack(it)) continue;
    if (refusingBank(it) && sentBack(it)) continue;
    if (sentBack(it)) out.push(flag("correction", `The ${lower(it.label.en)} was sent back for correction (${owner.en})`, `أُعيدت ${it.label.ar} للتصحيح (${owner.ar})`, `Документ «${ruOf(it.label)}» возвращен на исправление (${ruOf(owner)})`));
    else if (gateOf(it) === "release" || fromFiling(it)) continue; // follows the declaration, outside Sila (files from before)
    else if (keptByImporter(it) || (rowDocId(it) && !seesDoc(st, s, a.org, rowDocId(it)!))) out.push(flag("not_released", `The ${lower(it.label.en)} is in, with ${short(st, s.importer, { en: "the importer", ar: "المستورد", ru: "импортер" }).en} to send to you`, `${it.label.ar} مقدّمة، وتنتظر أن يرسلها ${short(st, s.importer, { en: "", ar: "المستورد" }).ar} إليكم`,
      renderBi(msg("wentAhead.record.withImporter", { doc: { text: it.label, noun: true }, importer: { org: s.importer }, to: { org: a.org } }), { st, s })));
    else if (awaitsConfirm(it)) out.push(flag("to_confirm", `The ${lower(it.label.en)} waits for ${owner.en} to confirm what Sila read`, `${it.label.ar} بانتظار أن يؤكد ${owner.ar} ما قرأته صلة`, `Документ «${ruOf(it.label)}» ждет, пока ${ruOf(owner)} подтвердит прочитанное Sila`));
    else if (!rowChecked(it)) out.push(flag("missing", `The ${lower(it.label.en)} isn't in yet (${owner.en})`, `${it.label.ar} لم تُقدَّم بعد (${owner.ar})`, `Документа «${ruOf(it.label)}» еще нет (${ruOf(owner)})`));
    for (const x of out.slice(n)) x.on = it.key;
  }
  // a check on the credit is the sale's and its banks' (it never holds up, or reaches, the declaration), and the broker
  // is flagged only on checks of documents it sees
  for (const c of s.checks) if (c.state === "fail" && !meant(c).parties && c.docs.every((d) => seesDoc(st, s, a.org, d))) out.push({ ...flag("check_fails", c.detail.en, c.detail.ar), check: c.key });
  return out;
}

/** What the declaration is made from that is out for correction, among the documents the broker declares from (the
 * importer's bank's own asks and a bank's refusal of the seller's presentation are the sale's matter, not customs').
 * `flagged`: those a check sent back (not a person), which hold the approval only on a plain error (engine.ts). */
const outForCorrection = (st: St, s: Shipment, broker: string) =>
  s.checklist.filter((it) => sentBack(it) && !askingBank(it) && !isAsk(it) && !refusingBank(it) && (it.owner === broker || usersOf(st, s, it.type).includes(broker)));
export const correctionsOpen = (st: St, s: Shipment, broker: string) => outForCorrection(st, s, broker).filter(holdsApproval);
const flaggedOpen = (st: St, s: Shipment, broker: string) => outForCorrection(st, s, broker).filter((it) => !holdsApproval(it));

/** The licensed broker approving the prepared declaration. */
export function approveBlockers(st: St, s: Shipment, a: Actor): Blocker[] {
  const out = cancelled(s);
  if (a.org !== s.broker) return [...out, blocker("not_the_broker", "Only the file's broker approves its declaration", "لا يعتمد البيان إلا مخلّص الملف", "Декларацию по досье утверждает только его таможенный представитель")];
  if (!inForce(st, s.importer, a.org)) return [...out, NOT_APPOINTED];
  if (!isLicensedOn(st, a, s)) out.push(blocker("not_licensed", "Only a licensed broker approves a declaration", "لا يعتمد البيان إلا مخلّص مرخّص", "Декларацию утверждает только уполномоченный специалист таможенного представителя"));
  if (declStage(s) === "not_ready") out.push(blocker("not_prepared", "The declaration isn't prepared yet", "لم يُعدّ البيان بعد", "Декларация еще не подготовлена"));
  else if (declStage(s) !== "draft") out.push(blocker("already_approved", "The declaration is already approved", "البيان معتمد بالفعل", "Декларация уже утверждена"));
  else {
    // (the importer's appointment in force is the owner's authorisation the broker declares on, GCC Common Customs Law
    // Art. 111: checked above, and on the file as its copy since the broker took it)
    // a document the declaration is made from that a person sent back for correction (the broker, the importer, customs):
    // approved once the corrected one is in (the value and the goods declared come from it; WTO Valuation Agreement Art. 1)
    for (const it of correctionsOpen(st, s, a.org)) {
      const owner = short(st, it.owner, { en: "its sender", ar: "مرسله", ru: "его отправитель" });
      out.push({ ...blocker("correction_open", `The ${lower(it.label.en)} is back with ${owner.en} for correction. Approve the declaration once the corrected one is in`, `${it.label.ar} لدى ${owner.ar} للتصحيح. ويُعتمد البيان بعد ورود المصحّح`, `Документ «${ruOf(it.label)}» возвращен компании ${ruOf(owner)} на исправление. Утвердите декларацию, когда поступит исправленный`), on: it.key,
        fact: { en: `The ${lower(it.label.en)} is back with ${owner.en} for correction`, ar: `${it.label.ar} لدى ${owner.ar} للتصحيح`, ru: `Документ «${ruOf(it.label)}» возвращен компании ${ruOf(owner)} на исправление` } });
    }
    // a required document the declaration is made from that isn't in, or isn't with the broker: approved once it is
    for (const it of declaredFrom(st, s, a.org)) {
      if (sentBack(it) || gateOf(it) === "release" || fromFiling(it)) continue;
      const owner = short(st, it.owner, { en: "its sender", ar: "مرسله", ru: "его отправитель" }), n = out.length;
      // a document no rule requires, that the importer chose to add, flags only
      const optional = optionalAsked(s, it.rule);
      // (what stands, and what to do about it where it holds the approval: a document only flagged never says to wait for
      // it, under "Signing doesn't wait for these", D466)
      const held = (code: string, fact: Bi, then: Bi) => out.push(optional ? { ...flag(code, fact.en, fact.ar), fact }
        : { ...blocker(code, `${fact.en}. ${then.en}`, `${fact.ar}. ${then.ar}`), fact });
      if (keptByImporter(it) || (rowDocId(it) && !seesDoc(st, s, a.org, rowDocId(it)!))) held("not_released", { en: `The ${lower(it.label.en)} is in, and ${short(st, s.importer, { en: "the importer", ar: "المستورد", ru: "импортер" }).en} still has to send it to you`, ar: `${it.label.ar} مقدّمة، وما زال على ${short(st, s.importer, { en: "", ar: "المستورد" }).ar} إرسالها إليكم`, ru: `Документ «${ruOf(it.label)}» получен, и ${ruOf(short(st, s.importer, { en: "the importer", ar: "المستورد", ru: "импортер" }))} еще должен направить его вам` },
        { en: "Approve the declaration once you have it", ar: "ويُعتمد البيان بعد وصولها", ru: "Утвердите декларацию, когда получите его" });
      else if (awaitsConfirm(it)) out.push(flag("to_confirm", `The ${lower(it.label.en)} waits for ${owner.en} to confirm what Sila read`, `${it.label.ar} بانتظار أن يؤكد ${owner.ar} ما قرأته صلة`, `Документ «${ruOf(it.label)}» ждет, пока ${ruOf(owner)} подтвердит прочитанное Sila`));
      else if (!rowChecked(it)) held("missing", { en: `${it.owner === a.org ? "You haven't" : `${upperFirst(owner.en)} hasn't`} sent the ${lower(it.label.en)} yet`, ar: `${it.owner === a.org ? "لم ترسلوا" : `لم يرسل ${owner.ar}`} ${it.label.ar} بعد`, ru: `${it.owner === a.org ? "Вы еще не направили" : `${upperFirst(ruOf(owner))} еще не направила`} документ «${ruOf(it.label)}»` },
        { en: "Approve the declaration once it is in", ar: "ويُعتمد البيان بعد ورودها", ru: "Утвердите декларацию после его поступления" });
      for (const x of out.slice(n)) x.on = it.key;
    }
    // a plain error a check found (the invoice doesn't add up, another consignee, a document used on another file, a
    // code not in the tariff or prohibited goods): approved once it is put right
    // (what the checks leave open, one list for every reader: open.ts flagsOnFile)
    const flags = flagsOnFile(st, s), plain = flags.filter((f) => f.holds).map((f) => f.check);
    for (const c of plain) {
      const back = outForCorrection(st, s, a.org).find((it) => docIn(it) && c.docs.includes(rowDocId(it)!));
      const owner = short(st, back?.owner, { en: "its sender", ar: "مرسله", ru: "его отправитель" });
      out.push({ ...blocker("plain_error", back
        ? `${c.detail.en.replace(/\.?$/, ".")} Sila asked ${owner.en} for a corrected ${lower(back.label.en)}. Approve the declaration once it is in`
        : c.detail.en, back
        ? `${c.detail.ar.replace(/\.?$/, ".")} وطلبت صلة من ${owner.ar} تصحيح ${back.label.ar}. ويُعتمد البيان بعد ورودها`
        : c.detail.ar), check: c.key,
        ...(back ? { fact: { en: `${c.detail.en.replace(/\.?$/, ".")} Sila asked ${owner.en} for a corrected ${lower(back.label.en)}`, ar: `${c.detail.ar.replace(/\.?$/, ".")} وطلبت صلة من ${owner.ar} تصحيح ${back.label.ar}`, ru: `${ruOf(c.detail).replace(/\.?$/, ".")} Sila запросила у компании ${ruOf(owner)} исправленный документ «${ruOf(back.label)}»` } } : {}) });
    }
    // what the law asks the declaration to state, once the documents it comes from are in (filing.ts declarationGaps):
    // no sheet is signed with an item at 0 kg, without its packages, origin, value or 12-digit code (manual runs M1 and
    // M10, 12-13 November)
    const gaps = declarationGaps(st, s);
    if (gaps.length) {
      const said = gapsSaid(gaps, goodsLines(st, s).length), fact = { en: `The declaration doesn't state ${said.en} yet, which customs requires`, ar: `لا يذكر البيان بعد ${said.ar}، وتشترطه الجمارك`, ru: `В декларации еще не указано: ${ruOf(said)} — этого требует таможня` };
      out.push({ ...blocker("incomplete", `${fact.en}. Approve it once the file gives ${gaps.length > 1 ? "them" : "it"}`, `${fact.ar}. ويُعتمد بعد أن يذكره الملف`, `${ruOf(fact)}. Утвердите ее, когда в досье появятся эти сведения`), fact });
    }
    // and one a check asked its sender to correct for any other difference: the broker may approve without it
    const asked = flaggedOpen(st, s, a.org);
    for (const it of asked) {
      if (plain.some((c) => docIn(it) && c.docs.includes(rowDocId(it)!))) continue;
      const owner = short(st, it.owner, { en: "its sender", ar: "مرسله", ru: "его отправитель" });
      const why = rowReason(it) ?? { en: `The ${lower(it.label.en)} differs from the other documents`, ar: `${it.label.ar} تختلف عن المستندات الأخرى`, ru: `Документ «${ruOf(it.label)}» расходится с другими документами` };
      // (about the document sent back: a page that lists it says it there, once: declaration-card.ts, D436)
      out.push({ ...flag("flagged", `${why.en.replace(/\.?$/, ".")} Sila asked ${owner.en} for a corrected ${lower(it.label.en)}`, `${why.ar.replace(/\.?$/, ".")} وطلبت صلة من ${owner.ar} تصحيح ${it.label.ar}`, `${ruOf(why).replace(/\.?$/, ".")} Sila запросила у компании ${ruOf(owner)} исправленный документ «${ruOf(it.label)}»`), on: it.key });
    }
    // what else the checks leave open, seen before signing and never holding it: the invoice's prices against the
    // proforma, unconfirmed by the importer (the value it declares); a document that differs from the file where the
    // importer says which is right (the invoice's origin, a code: what it declares, manual run E1); a reference that
    // fails its own check digit (keyed into MicroClear as it stands it won't match the carrier's manifest). One already
    // asked for correction is said with its row above (the prices are the importer's to confirm whatever the invoice)
    for (const f of flags.filter((x) => !x.holds))
      if (f.kind === "price" || !asked.some((it) => docIn(it) && f.check.docs.includes(rowDocId(it)!))) out.push({ ...flag("flagged", f.check.detail.en, f.check.detail.ar), check: f.check.key });
  }
  // MicroClear takes a declaration against the carrier's manifest, which carries the arrival: not before it's known. The
  // arrival comes with the transport document, from whoever books the carriage under the terms
  const tr = s.checklist.find((i) => TRANSPORT_ITEMS.includes(i.type));
  // (a transport document not in yet is said once, as missing)
  if (!s.eta && !(tr && !docIn(tr) && out.some((x) => x.code === "missing" && x.reason.en.includes(lower(tr.label.en))))) {
    const who = short(st, tr?.owner, { en: "its sender", ar: "مرسله", ru: "его отправитель" });
    const doc = tr ? { en: lower(tr.label.en), ar: tr.label.ar, ru: lower(ruOf(tr.label)) } : { en: "transport document", ar: "مستند النقل", ru: "транспортный документ" };
    out.push(blocker("no_arrival", rowDocId(tr)
      ? `The arrival date isn't on the file, because ${who.en} sent the ${doc.en} without it. The customs system files a declaration against the arrival`
      : `The arrival date comes with the ${doc.en}, which ${who.en} hasn't sent yet. The customs system files a declaration against the arrival`,
    rowDocId(tr)
      ? `موعد الوصول غير مذكور في الملف، لأن ${who.ar} أرسل ${doc.ar} دونه. ويُقدَّم البيان في النظام الجمركي على الوصول`
      : `يأتي موعد الوصول مع ${doc.ar}، ولم يرسله ${who.ar} بعد. يُقدَّم البيان في النظام الجمركي على الوصول`));
  }
  out.push(...beforeGoods(s), ...ownedByBank(st, s), ...docsAtBank(st, s));
  return out;
}

/**
 * Paid for through the banks, the documents the goods are declared from reach the importer from its bank: against
 * payment or acceptance under a collection (URC 522 Art. 7), once it has settled under a credit. The declaration is
 * prepared from the copies on the file and approved once the bank has released the originals; or, the goods taken
 * against the bank's shipping guarantee before then, on the copies.
 */
function docsAtBank(st: St, s: Shipment): Blocker[] {
  const w = docsWithBank(st, s);
  if (!w) return [];
  const bank = w.bank ? short(st, w.bank, { en: "the bank", ar: "البنك", ru: "банк" }) : { en: `${owns(short(st, s.importer, { en: "the importer", ar: "المستورد", ru: "импортер" }).en)} bank`, ar: `البنك الذي تتعامل معه ${short(st, s.importer, { en: "the importer", ar: "المستورد", ru: "импортер" }).ar}`, ru: `банк компании ${ruOf(short(st, s.importer, { en: "the importer", ar: "المستورد", ru: "импортер" }))}` }, imp = short(st, s.importer, { en: "the importer", ar: "المستورد", ru: "импортер" }), sel = short(st, s.exporter, { en: "the seller", ar: "البائع", ru: "продавец" });
  if (w.ended === "returned") return [blocker("bank_documents", `${bank.en} returned the documents to ${sel.en} unpaid, so ${imp.en} doesn't have them to declare the goods`, `أعاد ${bank.ar} المستندات إلى ${sel.ar} دون سداد، فليست لدى ${imp.ar} للتصريح بالبضاعة`, `${ruOf(bank)} вернул документы компании ${ruOf(sel)} без оплаты, поэтому у ${ruOf(imp)} их нет для декларирования товаров`)];
  if (w.ended === "delivered") return [blocker("bank_documents", `${bank.en} released the documents to another party on ${owns(sel.en)} instruction, so ${imp.en} doesn't have them to declare the goods`, `أفرج ${bank.ar} عن المستندات لطرف آخر بتعليمات ${sel.ar}، فليست لدى ${imp.ar} للتصريح بالبضاعة`, `${ruOf(bank)} выдал документы другой стороне по указанию ${ruOf(sel)}, поэтому у ${ruOf(imp)} их нет для декларирования товаров`)];
  // the goods taken against the bank's shipping guarantee: declared on the file's copies, the importer undertaking to
  // produce the originals (GCC Common Customs Law Art. 27(1): the invoice within 90 days; Art. 48: the other documents,
  // against a guarantee or undertaking). Customs' to accept: Sila only says so
  // (where the originals are, said once for every screen: bills.ts)
  const where = originalsLine(st, s, "") ?? { en: `the original documents come through ${bank.en}`, ar: `تأتي المستندات الأصلية عبر ${bank.ar}`, ru: `оригиналы документов поступают через ${ruOf(bank)}` };
  if (guaranteeOf(s)) return [flag("originals_later", `${upperFirst(where.en)}. Customs takes the copies against ${owns(imp.en)} undertaking to produce the originals, the invoice within 90 days`,
    `${where.ar}. وتقبل الجمارك النسخ مقابل تعهد ${imp.ar} بتقديم الأصول، والفاتورة خلال 90 يوماً`, `${upperFirst(ruOf(where))}. Таможня принимает копии под обязательство ${ruOf(imp)} представить оригиналы`)];
  // (before the bank is named, or after the one named declined, the documents still come through the importer's bank)
  return [blocker("bank_documents", w.ask === "settle"
    ? `The documents reach ${imp.en} once ${w.bank ? bank.en : "its bank"} releases them under the credit. Approve the declaration then`
    // (a party that doesn't see which bank: "its bank", the importer named once)
    : `The documents reach ${imp.en} once it ${w.ask === "accept" ? "accepts the draft at" : "pays"} ${w.bank ? bank.en : "its bank"}. Approve the declaration once the bank releases them`,
  w.ask === "settle"
    ? `تصل المستندات إلى المستورد ${imp.ar} بعد أن يُفرج عنها ${w.bank ? bank.ar : "بنكه"} بموجب الاعتماد. ويُعتمد البيان بعد ذلك`
    : `تصل المستندات إلى المستورد ${imp.ar} بعد أن ${w.ask === "accept" ? "يقبل الكمبيالة لدى" : "يسدّد قيمتها إلى"} ${w.bank ? bank.ar : "بنكه"}. ويُعتمد البيان بعد أن يُفرج عنها البنك`,
  w.ask === "settle"
    ? `Документы поступят к ${ruOf(imp)} после того, как ${w.bank ? ruOf(bank) : "банк"} выдаст их по аккредитиву. Утвердите декларацию после этого`
    : `Документы поступят к ${ruOf(imp)} после того, как компания ${w.ask === "accept" ? "акцептует тратту в банке" : "оплатит их в банке"}${w.bank ? ` ${ruOf(bank)}` : ""}. Утвердите декларацию после их выдачи банком`)];
}

/**
 * By road there is no delivery order to wait for: goods consigned to a bank are declared in the importer's name only
 * once the bank releases them to it, on payment or acceptance (URC 522 Art. 10). The owner of the goods or its
 * representative declares them (GCC Common Customs Law, Art. 1 and 108–110), and until then the bank owns them.
 */
function ownedByBank(st: Pick<State, "orgs">, s: Shipment): Blocker[] {
  if (s.mode !== "land" || !bankHoldOf(s) || !heldByBank(s)) return [];
  const bank = short(st, holdingBank(s), { en: "the bank", ar: "البنك", ru: "банк" }), imp = short(st, s.importer, { en: "the importer", ar: "المستورد", ru: "импортер" });
  return [blocker("bank_release", `The goods are consigned to ${bank.en}, so they are declared in ${owns(imp.en)} name once ${bank.en} releases them`,
    `البضاعة مرسلة إلى ${bank.ar}، فيُصرَّح بها باسم ${imp.ar} بعد أن يُفرج عنها ${bank.ar}`, `Грузополучатель — ${ruOf(bank)}, поэтому товары декларируются от имени ${ruOf(imp)} после того, как банк их выдаст`)];
}

/** A broker files under the importer's appointment only (Common Customs Law, Art. 108–110): one ended or expired authorises nothing. */
const NOT_APPOINTED = blocker("not_appointed", "The importer's appointment of this broker has ended. The importer has to appoint a broker again first", "انتهى تفويض المستورد لهذا المخلّص. ويلزم أن يفوّض المستورد مخلّصاً من جديد أولاً", "Договор импортера с этим таможенным представителем прекращен. Сначала импортер должен снова назначить представителя");

/**
 * By sea and by air the declaration is filed against the carrier's manifest and the delivery order, once the goods are
 * in (TRADE-FLOWS S12–S14; Common Customs Law Art. 30, 38–39); by land it may be filed before the truck arrives
 * (Customs Instruction 24/2026). Flags: the licensed broker may go ahead.
 */
function beforeGoods(s: Shipment): Blocker[] {
  if (s.mode === "land") return [];
  const out: Blocker[] = [];
  // (where the customs system takes a declaration before the goods arrive, nothing to flag: home.ts)
  if (!HOME.declaration.beforeArrival && s.eta && !hasArrived(s)) out.push(flag("not_arrived", "The goods haven't arrived yet, and the declaration is filed against the arrival", "لم تصل البضاعة بعد، ويُقدَّم البيان على الوصول", "Товары еще не прибыли, а декларация подается после их прибытия"));
  // where the customs system files the declaration against the delivery order (by sea and air, with the bill or air
  // waybill), it is approved once the order is in, as the broker's steps say; elsewhere the order only collects the
  // goods once they are released (home.ts)
  const dlv = s.checklist.find((i) => i.type === "DO");
  // (its fact alone where the sheet's line already says to approve once the order is in: D471)
  if (HOME.declaration.againstOrder && dlv && isOpen(dlv)) out.push({ ...blocker("no_delivery_order", "The delivery order isn't in yet. The declaration is filed against it, so approve it once the order is in", "لم يرد إذن التسليم بعد. ويُقدَّم البيان مقابله، فيُعتمد بعد وروده", "Деливери-ордера еще нет. Декларация подается на его основании, поэтому утвердите ее, когда он поступит"),
    fact: { en: "The delivery order isn't in yet, and the declaration is filed against it", ar: "لم يرد إذن التسليم بعد، ويُقدَّم البيان مقابله", ru: "Деливери-ордера еще нет, а декларация подается на его основании" } });
  return out;
}

/**
 * Recording the filing: MicroClear's number for the approved declaration, by anyone on the file's brokerage (whoever
 * keys it there), once. Sila's last act on the file; what MicroClear decides after stays there.
 */
export function fileBlockers(st: St, s: Shipment, a: Actor, number: string): Blocker[] {
  const out = cancelled(s);
  if (a.org !== s.broker) return [...out, blocker("not_the_broker", "Only the file's broker records its filing", "لا يسجّل تقديم البيان إلا مخلّص الملف", "Подачу декларации по досье отмечает только его таможенный представитель")];
  // the appointment counts when the declaration was approved under it: one that lapses before MicroClear's number is
  // keyed in doesn't undo the approval
  out.push(...beforeGoods(s), ...ownedByBank(st, s));
  if (beingPrepared(s)) out.push(blocker("not_approved", "The licensed broker approves the declaration first", "يعتمد المخلّص المرخّص البيان أولاً", "Сначала декларацию утверждает уполномоченный специалист"));
  else if (declStage(s) !== "approved") out.push(blocker("already_filed", "The filing is already recorded", "تقديم البيان مسجّل بالفعل", "Подача уже отмечена"));
  if (!/^[A-Za-z0-9][A-Za-z0-9/.-]{2,39}$/.test(number.trim())) out.push(blocker("bad_number", "Give the temporary declaration number the customs system shows", "أدخلوا رقم البيان كما يظهر في النظام الجمركي", "Укажите регистрационный номер декларации, который показывает таможенная система"));
  return out;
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
  if (!hasArrived(s)) { const d = s.eta ? day(s.eta) : undefined; out.push(d ? flag("not_arrived", `The goods aren't here yet: they arrive on ${d.en}`, `لم تصل البضاعة بعد: تصل في ${d.ar}`, `Товары еще не прибыли: прибытие ${ruOf(d)}`) : flag("not_arrived", "The goods aren't here yet: their arrival date isn't known", "لم تصل البضاعة بعد: موعد وصولها غير معروف", "Товары еще не прибыли: дата прибытия неизвестна")); }
  // an agency decides on the broker's declaration, in its own system: not before MicroClear has it (the broker's approval
  // in Sila comes first, its filing after)
  if (!filedInCustoms(s)) out.push(flag("not_declared", "Not filed in the customs system yet: the decision is on the filed declaration", "لم يُقدَّم البيان في النظام الجمركي بعد: يكون القرار على البيان المقدَّم", "Декларация еще не подана в таможенную систему: решение принимается по поданной декларации"));
  const o = s.agencies?.[org]?.outcome;
  if (o && finalFor(st.orgs[org], o.kind)) out.push(blocker("already_decided", `The outcome is already recorded: ${outcomeName(st.orgs[org], o.kind).en} (ref ${o.ref})`, `النتيجة مسجّلة بالفعل: ${outcomeName(st.orgs[org], o.kind).ar} (المرجع ${o.ref})`, `Решение уже записано: ${ruOf(outcomeName(st.orgs[org], o.kind))} (номер ${o.ref})`));
  if (!ref.trim()) out.push(blocker("no_reference", "Give the reference the decision has in the agency's own system", "أدخلوا مرجع القرار في نظام الجهة", "Укажите номер решения в собственной системе органа"));
  return out;
}

// ------------------------------------------------------------------ the record, checked against the procedure

/**
 * A fact on a file before what it rests on: either something the record can't hold (a declaration filed without a
 * licensed broker's approval, checked before it was filed: `steps` empty), or a step taken past a flag, which is the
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
    if (!datesInOrder(s.etd, s.eta)) bad(blocker("dates_order", "The goods arrive before they leave", "تصل البضاعة قبل مغادرتها", "Товары прибывают раньше, чем отправлены"));

    // the declaration: prepared (past what was open, at the broker's call), then approved by a licensed broker
    if (declStage(s) === "draft" || declStage(s) === "approved")
      for (const it of s.checklist) if (gateOf(it) === "declaration" && !fromFiling(it) && !fromQuestion(it) && it.type !== "DO" && toSend(it))
        past(["prepare"], blocker("prepared_without", `Prepared while the ${lower(it.label.en)} wasn't in`, `أُعدّ البيان قبل تقديم ${it.label.ar}`, `Подготовлено, когда документа «${ruOf(it.label)}» еще не было`));
    if (declStage(s) === "approved" && !d.approvedBy) bad(blocker("approved_unsigned", "Approved without a licensed broker", "اعتُمد دون مخلّص مرخّص", "Утверждено без уполномоченного специалиста"));
    if (early(d.approvedAt, d.preparedAt)) bad(blocker("approved_before_prepared", "Approved before it was prepared", "اعتُمد قبل إعداده", "Утверждено до подготовки"));

    // an agency records the outcome it gave, in its own system, once the goods are here
    for (const [org, side] of Object.entries(s.agencies ?? {})) {
      const o = side?.outcome;
      if (o && !hereAt(o.at)) past([`outcome:${org}`], blocker("outcome_before_arrival", `${short(st, org, { en: "The agency", ar: "الجهة", ru: "Контролирующий орган" }).en} recorded its outcome before the goods arrived`, `سجّلت ${short(st, org, { en: "", ar: "الجهة" }).ar} نتيجتها قبل وصول البضاعة`));
    }

    // goods consigned to a bank: the delivery order follows the bank's release
    const orderDoc = rowDoc(st, order);
    if (bankHoldOf(s) && orderDoc && orderDoc.submittedBy === s.agent) {
      const rel = bankReleasedAt(s);
      if (!rel || early(orderDoc.at, rel)) past(["submit:DO"], blocker("order_before_bank", "The delivery order issued before the bank the goods are consigned to released them", "صدر إذن التسليم قبل أن يفرج البنك المرسلة إليه البضاعة عنها", "Деливери-ордер выдан до того, как банк-грузополучатель выдал товары"));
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
