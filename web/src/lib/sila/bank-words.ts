import { countOf, msg, renderBi, fragment, counted, edged } from "./msg";
import { type Bi, arFor, lowerFirst, owns, upperFirst, listIn } from "../i18n";
import { fmtDate, fmtMoney, kwDay } from "../format";
import { clock } from "./env";
import { actName, actTo, adviceTotal, callsOnFile, creditNames, creditOf, dueFrom, eblWithPresentation, eucp, financedBy, goodsInstructionWhat, importerAsk, instructionWhat, maturityOf, nextActs, payByOf, presentationDue, presentBy, protestOnReturn, chargesOnImporter, requestName, shortDue, shortList, shortOwed, tenorText, type TermRow, titleBankStep, titleNextNow, unpaidAdvice, unpaidInstruction, unpaidInstructionKind } from "./bank";
import { billAmendingDoc, billIssuer, eblActive, eblHolderOf, eblOf, eblOnFile, eblStage, guaranteeBank, guaranteeGivenBack, guaranteeLine, guaranteeOf, guaranteeStage, holdsActiveEbl, surrenderAsk } from "./bills";
import { docAs, docOn, billOfTitle, CARRIAGE_TYPES, itemsNamed } from "./catalog";
import { agentOf, isOpen, orderBill, transportDoc } from "./engine";
import { certsToBank } from "./originals";
import { bankJoined, billNotHeld, canPresentNow, mustRegister, saleBeforeRelease, unpaidEnded, type Actor } from "./policy";
import { eblReady } from "./kyb";
import { byHand, partyNamed, surrenderee } from "./parties";
import type { BankAct, BankActKind, BankSet, ChecklistItem, Doc, DocType, Shipment, State } from "./types";
import { PERIODS, periodText } from "./periods";
import { permitsFirst } from "./process";
import { bankRole, bankSpace, currentDocs, released } from "./view";
import { awaitsConfirm, docIn, keptByImporter, requestUntil, sentBack } from "./rows";
import { actsOf, lastAct, adviceOf, amendmentOf, autoPresented, bankDeclined, bankHoldOf, bankSettledAt, collectingAnswer, financingAnswer, financingGranted, financingKind, holdingBank, holdInstruction, holdReleased, instructionOf, maturityAnswer, presentedOn, receivedOf, replacementOf, setOriginalsSent, shortSent, waiverOf, waives } from "./money";

// What the bank's screens say, as functions of the file and of the bank reading it: the screens lay these out and
// compose none of their own (the owner, 5 November: every sentence about a file is a function in the rules core). The
// walks call them for every party at every step and hold them to what the file says (server/test/journeys.test.ts).

const b = (en: string, ar: string): Bi => ({ en, ar });
const short = (st: Pick<State, "orgs">, id: string | undefined): Bi => (id && st.orgs[id]?.short) || b("", "");

/**
 * The card for goods consigned to the bank (bank-acts.tsx GoodsAtBank): released, held for its Murabaha sale, waiting on
 * the originals, or to release now. `can`: the bank may release them now (policy.ts canReleaseGoods); `to`: the party
 * it releases them to, where the seller named another after the collection ended unpaid (the importer otherwise).
 */
export function goodsAtBankWords(st: Pick<State, "orgs" | "docs"> & Partial<Pick<State, "bankSets" | "papers">>, s: Shipment, org: string, { can, to }: { can: boolean; to?: string }) {
  const hold = bankHoldOf(s);
  if (!hold || holdingBank(s) !== org) return undefined;
  const ended = unpaidEnded({ bankSets: st.bankSets ?? [] }, s, org);
  const imp0 = short(st, s.importer), imp = to?.trim() ? b(to.trim(), to.trim()) : imp0, seller = short(st, s.exporter);
  // a bill of lading to order is endorsed; a waybill or a road or air consignment note takes the bank's release
  const tr = transportDoc(st, s);
  const endorse = tr ? orderBill(tr, s) : billOfTitle(s);
  // the goods taken first against this bank's own shipping guarantee: where it stands, said once (bills.ts)
  const guar = guaranteeBank(s) === org && !!guaranteeStage(s) ? guaranteeLine(st, s, org) : undefined;
  const agent = (s.agent && st.orgs[s.agent]?.short) || agentOf(st, s);
  const body = holdReleased(s) ? undefined
    // (under Murabaha the goods are the bank's until it sells them: released once sold)
    : !saleBeforeRelease(s) && !ended ? renderBi(msg("bank.goodsAtBankWords.1", { imp0: { text: imp0 } }))
    // (a paper bill is endorsed by the bank that holds it: once the originals presented to it are in; a shipping guarantee
    // is the bank's to give, asked of it, never said as given: audit 15 November, N17)
    : billNotHeld(st, s, org) ? b(`The original bills of lading aren't with you yet: you endorse the bill to ${imp0.en} once you have recorded them received. ${guar ? guar.en : `If the goods arrive first, ${imp0.en} may ask you for a shipping guarantee to take delivery against.`}`,
      `أصول سندات الشحن ليست لديكم بعد: تظهّرون السند إلى ${imp0.ar} بعد تسجيل استلامها. ${guar ? guar.ar : `وإن وصلت البضاعة قبلها فقد تطلب منكم ${imp0.ar} خطاب ضمان ملاحي تستلمها بموجبه.`}`)
    : !can ? undefined
    // (the seller's instruction on the goods, once given: said with its day, the release form set to it; owner, 13 November)
    : ended && holdInstruction(s) ? (holdInstruction(s)!.kind === "release"
      ? b(`${upperFirst(seller.en)} instructed you on ${fmtDate(holdInstruction(s)!.at, "en")} to release the goods to ${holdInstruction(s)!.to}. ${endorse ? "You endorse the bill of lading to it" : "You give the carrier your release for it"}, and record it under your reference.`,
        `طلب منكم ${seller.ar} في ${fmtDate(holdInstruction(s)!.at, "ar")} الإفراج عن البضاعة إلى ${holdInstruction(s)!.to}. ${endorse ? "تظهّرون سند الشحن إليه" : "تعطون الناقل إفراجكم لصالحه"}، وتسجّلون ذلك برقم مرجعكم.`)
      : renderBi(msg("bank.goodsAtBankWords.2", { seller: { text: seller }, at: { date: holdInstruction(s)!.at } })))
    : ended ? b(`The collection ended unpaid and the goods are at your disposal. Release them where ${seller.en} instructs you: to ${imp0.en} if it pays after all, or to another party it names. ${endorse ? "You endorse the bill of lading" : "You give the carrier your release"}. ${s.mode === "land" ? "The carrier delivers on it" : "The carrier's agent issues the delivery order on it"}.`,
      `انتهى التحصيل دون سداد والبضاعة تحت تصرّفكم. أفرجوا عنها وفق تعليمات ${seller.ar}: إلى ${imp0.ar} إن سدّدت لاحقاً، أو إلى طرف آخر تسمّيه. ${endorse ? "تظهّرون سند الشحن" : "تعطون الناقل إفراجكم"}، ${s.mode === "land" ? "ويسلّم الناقل بناءً عليه" : "ويصدر وكيل الناقل إذن التسليم بناءً عليه"}.`)
    // (under the credit or the collection, releasing the documents releases the goods in the same act: until then the
    // release is the bank's to give early if it chooses, never the screen's lead; when is the bank's call, usually once
    // the importer has settled, earlier against a trust receipt, say: the owner, 31 October, Sila makes no judgement for
    // the parties)
    : (() => {
      const fin = financingGranted(s) ? financingKind(s) : undefined;
      const once = s.payment === "lc" ? (fin === "trust_receipt" ? b("signed your trust receipt", "توقيعها إيصال الأمانة لديكم") : fin === "murabaha" ? b("agreed your Murabaha sale", "موافقتها على بيع المرابحة") : b("settled under the credit", "تسويتها بموجب الاعتماد"))
        : s.collection === "da" ? b("accepted the draft", "قبولها الكمبيالة") : b("paid", "سدادها");
      return b(`They go to ${imp.en} with the documents, usually once it has ${once.en}. When is your call. ${endorse ? "You endorse the bill of lading to it" : "You give the carrier your release"}, and ${guar ? `it hands an original to ${agent.en}. ${guar.en}` : `${s.mode === "land" ? "the carrier delivers on it" : "the carrier's agent issues the delivery order on it"}.`}`,
        `تذهب إلى ${imp.ar} مع المستندات، عادةً بعد ${once.ar}، والتوقيت قراركم. ${endorse ? "تظهّرون سند الشحن إليها" : "تعطون الناقل إفراجكم"}، ${guar ? `فتسلّم أصلاً منه إلى ${agent.ar}. ${guar.ar}` : `${s.mode === "land" ? "ويسلّم الناقل بناءً عليه" : "ويصدر وكيل الناقل إذن التسليم بناءً عليه"}.`}`);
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
const both = (f: (l: "en" | "ar") => string): Bi => ({ en: f("en"), ar: f("ar") });

/** Where a set's originals are before the bank holds them, to follow a line ("…. Originals not sent yet"); nothing once it does. */
function originalsWords(st: Pick<State, "docs">, s: Shipment, set: BankSet, you: boolean, waitSaid: boolean): Bi {
  // (an eBL on the register with no certificate on paper: the eBL reaching the bank is the set received; the bank reads
  // it of itself, and not at all beside a status that already says it waits for it: run L12, D476)
  const onReg = eblOnFile(st, s) && !certsToBank(st, s, set.docs).length;
  return receivedOf(set) ? b("", "") : onReg ? waitSaid ? b("", "") : you ? b(". Received once the eBL reaches you", "، وتُعدّ مستلمة حين يصلكم سند الشحن الإلكتروني") : b(". Received once the eBL reaches it", "، وتُعدّ مستلمة حين يصله سند الشحن الإلكتروني")
    : setOriginalsSent(set) ? fragment(msg("bank.originalsWords.1", { courier: { code: `${setOriginalsSent(set)!.courier ?? ""}` }, at: { date: setOriginalsSent(set)!.at } }))
    : waitSaid ? b("", "") : b(". Originals not sent yet", "، ولم تُرسل الأصول بعد");
}

/** Where a presented set stands, in one line: the bank, and its latest act with its reference (bank-acts.tsx setStanding). */
export function setStandingWords(st: Pick<State, "orgs" | "docs">, s: Shipment, set: BankSet, org: string, waitSaid = false): Bi {
  if (!set.to) return b("", "");
  if (replacementOf(set)) return renderBi(msg("bank.setStandingWords.1", { replacedBy: { code: `${replacementOf(set)}` } }));
  const bank = short(st, set.to);
  const last = actsOf(set)?.[actsOf(set)!.length - 1];
  // before the bank holds the originals: where they are
  // (an eBL on the register with no certificate on paper: the eBL reaching the bank is the set received)
  const orig = originalsWords(st, s, set, set.to === org, waitSaid);
  if (!last) { const w = set.to === org ? toBankYou(s) : toBank(s, bank); return renderBi(msg("bank.setStandingWords.2", { w: { text: w }, presentedAt: { date: presentedOn(set) }, orig: { text: orig } })); }
  const reader = org === s.importer ? "importer" as const : org === s.exporter ? "seller" as const : undefined;
  const act = actTo(actName(s, last.kind, actsOf(set)), reader);
  return both((l) => `${set.to === org ? "" : `${bank[l]}: `}${act[l]}${last.ref ? ` · ${last.ref}` : ""}`);
}

/**
 * The seller's documents reaching the buyer's bank, in the trade's words: under a credit the seller presents them to it
 * (UCP 600 Art. 2); under a collection it sends them to it for collection, and only the bank presents them, to the
 * importer (URC 522 Art. 3, 5; the owner, 8 November: "if wording needs fixing then fix it").
 */
export const toBank = (s: Pick<Shipment, "payment">, to: Bi): Bi =>
  s.payment === "lc" ? renderBi(msg("bank.setStandingWords.3", { to: { text: to } })) : renderBi(msg("bank.setStandingWords.4", { to: { text: to } }));
/** The label for the buyer's bank on the seller's set: the bank presented to, under a credit; the collecting bank. */
export const toBankLabel = (s: Pick<Shipment, "payment">): Bi => s.payment === "lc" ? b("Presented to", "يُقدَّم إلى") : b("Collecting bank", "البنك المحصِّل");
/**
 * Whether a company on the file works on Sila, as its card says it (party.tsx): a bank that hasn't joined the file is
 * never e-mailed by Sila, and works from the link its customer sends it (B7, 8 November: its card said Sila e-mailed it).
 */
export function onSilaWords(st: Pick<State, "orgs" | "requests" | "bankSets" | "docs">, s: Shipment, id: string, viewer: string): { on: Bi; email: Bi } {
  const o = st.orgs[id];
  if (o?.kind === "bank" && !o.member && !bankJoined(st, s, id)) return {
    on: viewer === s.importer ? b("Not yet: works from the link you send it", "ليس بعد: يعمل من الرابط الذي ترسلونه إليه")
      : renderBi(msg("bank.onSilaWords.1", { importer: { text: short(st, s.importer) } })),
    email: b("Its e-mail", "بريده") };
  return { on: o?.member ? b("Yes", "نعم") : b("Not yet: works from the links Sila e-mails", "ليس بعد: يعمل من الروابط التي ترسلها صلة"), email: b("Sila e-mails", "تراسل صلة") };
}
/** The same, to the bank itself. */
export const toBankYou = (s: Pick<Shipment, "payment">): Bi =>
  s.payment === "lc" ? b("Presented to you", "قُدّمت إليكم") : b("Sent to you for collection", "أُرسلت إليكم للتحصيل");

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
    presentedBy: both((l) => `${short(st, set.org)[l]}${set.through ? (l === "en" ? `, through ${set.through}` : `، عبر ${set.through}`) : ""}`),
    originalsSent: setOriginalsSent(set) ? renderBi(msg("bank.setAtBankWords.9", { courier: { code: `${setOriginalsSent(set)!.courier ?? ""}` } })) : undefined,
    // (under eUCP the presentation in Sila is received at once: the paper, if sent beside it, is its own step)
    received: receivedOf(set) ? (onReg ? b("eBL received", "استُلمت سند الشحن الإلكتروني") : eucp(st, s) ? b("Presentation received", "استُلم التقديم") : b("Originals received", "استُلمت الأصول")) : undefined,
    // (each act as the reader reads it: the importer is presented to, the others read the bank's record)
    acts: (actsOf(set) ?? []).map((x, i, all) => x.kind === "presented" && org === s.importer
      ? s.collection === "da" ? b("Presented to you for acceptance", "قُدّمت إليكم للقبول")
        : financedBy(s) === "murabaha" ? b("Presented to you with the bank's Murabaha contract", "قُدّمت إليكم مع عقد المرابحة من البنك")
        : financedBy(s) === "trust_receipt" ? b("Presented to you against a trust receipt", "قُدّمت إليكم مقابل إيصال الأمانة") : b("Presented to you for payment", "قُدّمت إليكم للسداد")
      // (and the party an act names reads itself as "you": "documents released to you", "returned to you", as its
      // e-mail says it; the importer's page read "released to the importer", audit of 15 November)
      : actTo(actName(s, x.kind, all.slice(0, i + 1)), org === s.importer ? "importer" : org === set.org ? "seller" : undefined)),
    // (the applicant's own answer, read by it, is its own: "You waive", the full walks of 10 November)
    waiver: waiverOf(set) ? (org === s.importer
      ? waives(set) ? b("You waive the discrepancies", "تتنازلون عن أوجه عدم المطابقة") : b("You don't waive the discrepancies", "لا تتنازلون عن أوجه عدم المطابقة")
      : waives(set) ? renderBi(msg("bank.setAtBankWords.3", { imp: { text: imp } })) : renderBi(msg("bank.setAtBankWords.4", { imp: { text: imp } }))) : undefined,
    shortSent: shortSent(set) ? renderBi(msg("bank.setAtBankWords.5", { courier: { code: `${shortSent(set)!.courier}` } })) : undefined,
    replaced: replacementOf(set) ? renderBi(msg("bank.setAtBankWords.6", { replacedBy: { code: `${replacementOf(set)}` } })) : undefined,
    instructionBy: instructionOf(set) ? renderBi(msg("bank.setAtBankWords.7", { seller: { text: seller, owns: true } })) : undefined,
    instruction: instructionOf(set) ? both((l) => `${upperFirst(instructionWhat(st, s, set, instructionOf(set)!)[l])}${instructionOf(set)!.note ? ` · ${instructionOf(set)!.note}` : ""}`) : undefined,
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
export const tenorOff = (x: Pick<BankAct, "tenorDue"> | undefined): Bi => x?.tenorDue ? edged(fragment(msg("bank.tenorOff", { due: { date: x.tenorDue } })), " ", "") : b("", "");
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
  const toPay = da ? b("for acceptance of the draft", "لقبول الكمبيالة") : b("for payment", "للسداد");
  // the seller's instruction once it went unpaid (the importer's own answer, paid or refused, is the bank's step that
  // leads the file: said there once, never again on this card, run K3 on Test, 10 November)
  const ins = set ? unpaidInstruction(set) : undefined;
  // with an eBL on the file, endorsing it to the importer is the release (and records the acceptance): never apart from it
  const viaEbl = eblActive(st, s);
  const note = ins?.note ? `. ${ins.note}` : "";
  // (under the step its heading names the seller in: "The seller's instruction", never its name again)
  const instructed = ins && set ? renderBi(msg("bank.collectionStepsWords.1", { at: { date: ins.at }, ins: { text: instructionWhat(st, s, set, ins) }, note: { code: `${note}` } })) : undefined;
  // financed by the bank: its Murabaha sale, or the importer's trust receipt, in place of the payment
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
    title: da ? b("Documents against acceptance", "المستندات مقابل القبول") : b("Documents against payment", "المستندات مقابل الدفع"),
    instructed,
    // the set as it came in: who sent it, and when
    // (each signed by the company that sent it into Sila: the seller's own, the carrier's bill its carrier's; manual run
    // M5 F33, 12 November: "the seller signed each" over a bill its carrier signed)
    sentBy: !set ? undefined : presentedBySila(s, set) ? set.docs.every((id) => st.docs[id]?.submittedBy === s.exporter)
      ? renderBi(msg("bank.collectionStepsWords.3", { presentedAt: { date: presentedOn(set) } }))
      : renderBi(msg("bank.collectionStepsWords.4", { presentedAt: { date: presentedOn(set) } }))
      : renderBi(msg("bank.collectionStepsWords.27", { presentedAt: { date: presentedOn(set) }, through: { code: set.through ? `${set.through}` : "" } })),
    printSet: set ? renderBi(msg("bank.collectionStepsWords.5", { id: { code: `${set.id}` } })) : undefined,
    noHold: noHold ? renderBi(msg("bank.collectionStepsWords.6", { type: { docType: tr!.type }, imp: { text: imp } }), { st, s }) : undefined,
    matures: (["accepted"] as const).map((k) => actMatures(act(k))),
    agree: { name: b("Agree to handle the collection", "قبول التحصيل"), done: b("You agreed to handle the collection", "قبلتم التحصيل") },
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
      name: renderBi(msg("bank.collectionStepsWords.13", { imp: { text: imp, owns: true } })), done: b("Draft accepted, documents released", "قُبلت الكمبيالة وأُفرج عن المستندات"),
      hint: b("You release the documents against the importer's acceptance of the draft, with its maturity date.", "تفرجون عن المستندات مقابل قبول المستورد للكمبيالة، مع تاريخ استحقاقها."),
      recorded: b("Recorded not accepted", "سُجّلت غير مقبولة"), ended: settleEnded,
      record: viaEbl ? renderBi(msg("bank.collectionStepsWords.14", { imp: { text: imp, owns: true } })) : renderBi(msg("bank.collectionStepsWords.15", { imp: { text: imp, owns: true } })),
    } : {
      name: fin === "murabaha" ? renderBi(msg("bank.collectionStepsWords.16", { imp: { text: imp } })) : fin === "trust_receipt" ? renderBi(msg("bank.collectionStepsWords.17", { imp: { text: imp, owns: true } })) : renderBi(msg("bank.collectionStepsWords.18", { imp: { text: imp, owns: true } })),
      done: fin === "murabaha" ? renderBi(msg("bank.collectionStepsWords.19", { imp: { text: imp } })) : fin === "trust_receipt" ? renderBi(msg("bank.collectionStepsWords.20", { imp: { text: imp } })) : renderBi(msg("bank.collectionStepsWords.21", { imp: { text: imp } })),
      hint: fin === "murabaha" ? b("You release the documents once you have sold the goods to the importer.", "تفرجون عن المستندات بعد بيعكم البضاعة إلى المستورد.") : fin === "trust_receipt" ? b("You release the documents against the importer's signed trust receipt.", "تفرجون عن المستندات مقابل إيصال الأمانة الذي وقّعه المستورد.") : b("You hand over the documents once the importer pays.", "تسلّمون المستندات عند سداد المستورد."),
      recorded: b("Recorded unpaid", "سُجّلت غير مسددة"), ended: settleEnded,
      record: viaEbl ? renderBi(msg("bank.collectionStepsWords.14", { imp: { text: imp, owns: true } })) : renderBi(msg("bank.collectionStepsWords.23", { imp: { text: imp, owns: true } })),
    },
    // (D/A) the accepted draft at maturity: paid, or dishonoured
    draft: !da ? undefined : {
      name: b("Payment of the draft", "سداد الكمبيالة"), done: b("Draft paid", "سُدّدت الكمبيالة"), recorded: b("Recorded dishonoured", "سُجّلت غير مسدّدة"), ended: draftEnded,
      body: act("dishonoured") ? undefined
        : due ? due.pay ? b(`${imp.en} marked it paid on ${fmtDate(due.on ?? due.at, "en")}${due.ref ? `, its reference ${due.ref}` : ""}. Once the funds are with you, record the payment.`, `علّمها المستورد ${imp.ar} مسدّدة في ${fmtDate(due.on ?? due.at, "ar")}${due.ref ? `، مرجعها ${due.ref}` : ""}. بعد وصول المبلغ إليكم سجّلوا السداد.`)
          : fragment(msg("bank.collectionStepsWords.28", { imp: { text: imp }, reason: { code: `${due.reason ?? ""}` } }))
        : undefined,
      // (before it falls due only: from then on the step in hand says it fell due, plan.ts; both read "It fell due on 30
      // Dec … It falls due on 30 Dec", release run 353's walks, D468)
      fallsDue: !act("dishonoured") && !due && maturity && kwDay(maturity) > kwDay(now) ? renderBi(msg("bank.collectionStepsWords.24", { maturity: { date: maturity } })) : undefined,
    },
    remit: {
      name: renderBi(msg("bank.collectionStepsWords.25", { sel: { text: sel } })), done: renderBi(msg("bank.collectionStepsWords.26", { sel: { text: sel } })),
      // (in full where the collection charges are the importer's, as the step in hand says it: plan.ts, manual run 23)
      hint: fin ? b("From your financing, without delay, less your charges.", "من تمويلكم ودون تأخير، بعد خصم رسومكم.")
        : chargesOnImporter(s, set) ? b("Once paid, without delay, in full: the collection charges are the importer's.", "فور السداد ودون تأخير، كاملةً لأن رسوم التحصيل على المستورد.")
        : b("Once paid, without delay, less your charges.", "فور السداد ودون تأخير، بعد خصم رسومكم."),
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
      : b("It presents the originals to the importer.", "يقدّم الأصول إلى المستورد."),
  };
}

/** The bank records a set's originals received (bank-acts.tsx ReceiveOriginalsForm): its heading and line on the set's
 * own page. Inside the collection's step list (`inSteps`) the form is its fields alone: the step in hand heads it and
 * says what comes of them, and the form said both again under it (run L5 on Test, 11 November; D448). */
export function receiveOriginalsWords(st: Pick<State, "docs">, s: Shipment, set: BankSet, inSteps?: boolean): { title?: Bi; sub?: Bi } {
  if (inSteps) return {};
  const later = shortDue(set), paper = s.payment === "lc" && eucp(st, s);
  return {
    title: later ? b("Record the documents you advised of received", "سجّلوا استلام المستندات التي أبلغتم عنها") : paper ? b("Record the paper originals received", "سجّلوا استلام الأصول الورقية") : b("Record the originals received", "سجّلوا استلام الأصول"),
    sub: later ? shortList(st, s, set, false) : paper ? b("The seller sent them beside the documents presented here under eUCP. You may examine at once; your five banking days run from their receipt.", "أرسلها البائع إلى جانب المستندات المقدّمة هنا بموجب eUCP. ويمكنكم الفحص فوراً، وتُحسب أيام العمل المصرفية الخمسة من استلامها.")
      : s.payment === "lc" ? b("You examine them within five banking days of receipt.", "وتفحصونها خلال خمسة أيام عمل مصرفية من استلامها.") : b("Then present them to the importer.", "ثم قدّموها إلى المستورد."),
  };
}

/** The importer's record of what it did at the bank (or its refusal), as one line among the bank's acts. `due`: at the
 * accepted draft's maturity. Read by the importer, it is its own act ("You marked the draft accepted"): its set's page
 * named it in the third person while its file said "You" (the review of 10 November). */
export function draweeSaidWords(st: Pick<State, "orgs">, s: Shipment, set: BankSet, due?: boolean, org?: string): Bi | undefined {
  const d = due ? maturityAnswer(set) : set.drawee;
  if (!d) return undefined;
  const imp = short(st, s.importer), da = s.collection === "da" && !due, lc = s.payment === "lc", fin = financedBy(s);
  // the day it says it did it, only where that isn't the day it marked it: its row's line gives who marked it and when
  // (run K3 on Test, 10 November: "You marked the request as paid on 11 Nov 2026" over "Karim Al-Qurain · 11 Nov 2026, 01:56")
  const onDay = !!d.on && fmtDate(d.on, "en") !== fmtDate(d.at, "en");
  const on = (l: "en" | "ar") => (!onDay ? "" : l === "en" ? ` on ${fmtDate(d.on!, "en")}` : ` في ${fmtDate(d.on!, "ar")}`), theirs = d.ref ? renderBi(msg("bank.draweeSaidWords.1", { ref: { code: `${d.ref}` } })) : b("", "");
  const you = org === s.importer;
  // who marked it, refuses or won't pay: the importer by name, or "you" on its own screens
  const marked = (en: string, ar: string) => b(`${you ? "You" : imp.en} marked ${en}`, `${you ? "علّمتم" : `علّم المستورد ${imp.ar}`} ${ar}`);
  // (a done row, in the past as every other: "You refused to accept the draft"; manual run M3, F38)
  const refuses = (en: string, ar: string) => b(`${you ? "You refused" : `${imp.en} refused`} ${en}`, `${you ? "رفضتم" : `رفض المستورد ${imp.ar}`} ${ar}`);
  return d.pay
    ? due ? marked(`the draft paid${on("en")}${theirs.en}`, `الكمبيالة مسدّدة${on("ar")}${theirs.ar}`)
      : da ? marked(`the draft accepted${on("en")}`, `الكمبيالة مقبولة${on("ar")}`)
      : fin === "trust_receipt" ? marked(`the trust receipt signed${on("en")}${theirs.en}`, `إيصال الأمانة موقّعاً${on("ar")}${theirs.ar}`)
      : fin ? marked(`the Murabaha sale agreed${on("en")}${theirs.en}`, `بيع المرابحة موافقاً عليه${on("ar")}${theirs.ar}`)
      : lc ? marked(`the request as settled${on("en")}${theirs.en}`, `الطلب مسوّى${on("ar")}${theirs.ar}`)
      : marked(`the request as paid${on("en")}${theirs.en}`, `الطلب مسدّداً${on("ar")}${theirs.ar}`)
    : due ? b(`${you ? "You" : imp.en} refused to pay the accepted draft`, `${you ? "رفضتم" : `رفض المستورد ${imp.ar}`} سداد الكمبيالة المقبولة`)
      : da ? refuses("to accept the draft", "قبول الكمبيالة") : refuses("the documents", "المستندات");
}

/** The bank's advice on a set, as a line among its acts: what it asks and by when, and the document to open. */
export function adviceWords(st: Pick<State, "orgs">, s: Shipment, set: BankSet) {
  const adv = adviceOf(set);
  if (!adv) return undefined;
  const bank = short(st, set.to), da = s.payment === "cad" && s.collection === "da", fin = financedBy(s), total = adviceTotal(adv), what = requestName(s);
  const asks = both((l) => `${da ? (l === "en" ? `Draft for ${total}` : `كمبيالة بمبلغ ${total}`) : total}${!adv.payBy ? ""
    : fin === "trust_receipt" ? (l === "en" ? `, loan repaid by ${fmtDate(adv.payBy, "en")}` : `، ويُسدَّد القرض بحلول ${fmtDate(adv.payBy, "ar")}`)
    : fin === "murabaha" ? (l === "en" ? `, price payable by ${fmtDate(adv.payBy, "en")}` : `، ويُسدَّد الثمن بحلول ${fmtDate(adv.payBy, "ar")}`)
    : `${l === "en" ? "," : "،"}${payByOf(adv.payBy)[l]}`}`);
  return {
    asks,
    open: fin === "trust_receipt" ? b("Open the trust receipt", "افتحوا إيصال الأمانة") : fin === "murabaha" ? b("Open the contract", "افتحوا العقد") : b("Open the request", "افتحوا الطلب"),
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
  // (financed by the bank: what it sends is the trust receipt the importer signs, or the Murabaha contract it agrees)
  const fin = financedBy(s), what = requestName(s), anew = !!adviceOf(set) && !presenting;
  return {
    // (in a step list the form says no title, and its line only when a new one would take the last one's place)
    anew,
    title: presenting ? again ? renderBi(msg("bank.sendAdviceWords.1", { buyer: { text: buyer } })) : renderBi(msg("bank.sendAdviceWords.2", { buyer: { text: buyer } }))
      : adviceOf(set) ? (fin ? renderBi(msg("bank.sendAdviceWords.3", { what: { text: what } })) : b("Send a new request", "أرسلوا طلباً جديداً")) : renderBi(msg("bank.sendAdviceWords.4", { buyer: { text: buyer }, what: { text: what } })),
    sub: presenting ? renderBi(msg("bank.sendAdviceWords.5", { what: { text: what } }))
      // (until the importer answers it, a new one can replace the last)
      : adviceOf(set) ? b(`Until the importer answers ${adviceOf(set)!.ref ?? `your ${fin ? what.en : "request"}`}, you can send a new ${fin ? what.en : "request"} in its place.`,
        `إلى أن يجيب المستورد على ${adviceOf(set)!.ref ?? (fin ? what.ar : "طلبكم")}، يمكنكم إرسال ${fin ? what.ar : "طلب جديد"} بديلاً عنه.`)
      : fin === "trust_receipt" ? b("Upload it as your system issues it. The importer signs it with you and marks it here, then you release the documents against it.", `ارفعوه كما يصدره نظامكم. يوقّعه المستورد لديكم ويعلّمه هنا، ثم تفرجون عن المستندات مقابله.`)
      : fin === "murabaha" ? b("Upload it as your system issues it. The importer agrees it with you here, then you record the sale and release the documents.", `ارفعوه كما يصدره نظامكم. يوافق عليه المستورد معكم هنا، ثم تسجّلون البيع وتفرجون عن المستندات.`)
      : b(`Upload it as your system issues it. The importer ${lc ? "settles" : da ? "accepts the draft" : "pays"} on it through you, and marks it here.`, `ارفعوه كما يصدره نظامكم. ${lc ? "يسوّي" : da ? "يقبل" : "يسدّد"} المستورد${da ? " الكمبيالة" : ""} بناءً عليه عبركم، ويعلّم ذلك هنا.`),
    button: anew ? (fin ? renderBi(msg("bank.sendAdviceWords.6", { what: { text: what } })) : b("Upload a new request", "ارفعوا طلباً جديداً")) : fin ? renderBi(msg("bank.sendAdviceWords.7", { what: { text: what } })) : b("Upload the request", "ارفعوا الطلب"),
    sheetTitle: renderBi(msg("bank.sendAdviceWords.8", { what: { text: what }, buyer: { text: buyer } })),
    // (named as what it is: a request for payment or for acceptance, the trust receipt, the Murabaha contract)
    sheetName: b(upperFirst(what.en), what.ar),
    about: fin === "trust_receipt" ? renderBi(msg("bank.sendAdviceWords.9", { lc: { key: lc ? "yes" : "no" }, buyer: { text: buyer } }))
      : fin ? b(`The bank's Murabaha contract for the goods it bought ${lc ? "under the credit" : "on the seller's documents"}. ${buyer.en} agrees it, and the bank sells it the goods on deferred payment.`, `عقد المرابحة من البنك على البضاعة التي اشتراها ${lc ? "بموجب الاعتماد" : "بمستندات البائع"}. يوافق عليه المستورد ${buyer.ar}، فيبيعه البنك البضاعة بثمن مؤجل.`)
      : da ? b("The bank's request to accept the draft, as its system issues it. It goes to the importer with the documents.", "طلب البنك قبول الكمبيالة كما يصدره نظامه. يصل إلى المستورد مع المستندات.") : undefined,
    withIt: !presenting ? undefined : fin === "murabaha" ? b("The documents, for your Murabaha sale", "المستندات، لبيع المرابحة") : fin === "trust_receipt" ? b("The documents, released against the trust receipt", "المستندات، يُفرج عنها مقابل إيصال الأمانة")
      : renderBi(msg("bank.sendAdviceWords.10", { da: { key: da ? "yes" : "no" } })),
  };
}

/**
 * What the importer's bank asks of it, as the bank's advice states it (bank-acts.tsx PresentationAnswer): the bill to
 * pay, the draft to accept, the trust receipt to sign or the Murabaha sale to agree; or, under a collection, refuse.
 */
/** The line over the importer's answer to its bank's request, as it answers: what it is asked, or, marking it done, the
 * question it confirms; refusing, none: the reason box is the whole of it (manual run E6, F16: "Pay USD 45,585 by ...
 * Then mark it paid" stood over the refusal). */
export const answerLine = (w: { what?: Bi; confirm: Bi }, mode: "" | "done" | "refuse"): Bi | undefined =>
  mode === "refuse" ? undefined : mode === "done" ? w.confirm : w.what;

export function presentationAnswerWords(st: Pick<State, "orgs">, s: Shipment, set: BankSet) {
  const ask = importerAsk(s, set);
  if (!ask) return undefined;
  const bank = short(st, set.to), seller = short(st, s.exporter);
  const adv = adviceOf(set), matures = maturityOf(set), total = adv ? adviceTotal(adv) : "";
  const said = ask === "maturity" ? maturityAnswer(set) : set.drawee;
  const fin0 = ask === "settle" || ask === "pay" ? financedBy(s) : undefined;
  // financed by the bank: the importer signs its trust receipt, or agrees its Murabaha sale, and pays nothing now
  const fin = ask !== "accept" ? financedBy(s) : undefined;
  const by = (l: "en" | "ar") => payByOf(adv?.payBy)[l];
  // (under financing, the day on the bank's document is the day the loan, or the Murabaha price, is repaid: never a day to sign by)
  const repaid = adv?.payBy ?? financingAnswer(s)?.due, rb = (l: "en" | "ar") => (repaid ? (l === "en" ? ` by ${fmtDate(repaid, "en")}` : ` بحلول ${fmtDate(repaid, "ar")}`) : "");
  return {
    refuse: ask === "maturity" ? b("Tell the bank you won't pay", "أبلغوا البنك أنكم لن تسدّدوا") : ask === "accept" ? b("Refuse to accept", "ارفضوا القبول") : b("Refuse the documents", "ارفضوا المستندات"),
    mark: fin0 === "murabaha" ? b("Mark it agreed", "علّموه موافقاً عليه") : fin0 === "trust_receipt" ? b("Mark it signed", "علّموه موقّعاً")
      : ask === "accept" ? b("Mark it accepted", "علّموها مقبولة") : ask === "settle" ? b("Mark it settled", "علّموه مسوّى") : b("Mark it paid", "علّموه مسدّداً"),
    // asked before the mark goes, in place of what it is asked (the bank acts on it): what was done, and what follows (run
    // K3 on Test, 10 November: a bare "Confirm" under the same instruction)
    confirm: fin0 === "murabaha" ? renderBi(msg("bank.presentationAnswerWords.1", { bank: { text: bank, owns: true } }))
      : fin0 === "trust_receipt" ? renderBi(msg("bank.presentationAnswerWords.2", { bank: { text: bank, owns: true } }))
      : ask === "accept" ? renderBi(msg("bank.presentationAnswerWords.3", { bank: { text: bank } }))
      : ask === "maturity" ? renderBi(msg("bank.presentationAnswerWords.9", { total: { code: `${total}` }, bank: { text: bank }, adv: { key: adv ? "yes" : "no" } }))
      // (the amount where the bank's request states it; without one, what it is for)
      : ask === "settle" ? renderBi(msg("bank.presentationAnswerWords.10", { total: { code: total ? `${total}` : "" }, bank: { text: bank } }))
      : renderBi(msg("bank.presentationAnswerWords.paid", { total: { code: total || "" }, bank: { text: bank } })),
    why: renderBi(msg("bank.presentationAnswerWords.4", { bank: { text: bank }, seller: { text: seller } })),
    sendTo: renderBi(msg("bank.presentationAnswerWords.5", { bank: { text: bank } })),
    // no advice yet: nothing to pay against (the accepted draft at maturity is paid on the advice given with it)
    waiting: !adv && ask !== "maturity" ? { title: renderBi(msg("lead.planOf.164", { owns: { text: bank, owns: true }, requestName: { text: requestName(s) } })), body: renderBi(msg("bank.presentationAnswerWords.7", { bank: { text: bank }, requestName: { text: requestName(s) } })) } : undefined,
    what: !adv && ask !== "maturity" ? undefined
      : fin === "trust_receipt" ? b(`Sign ${owns(bank.en)} trust receipt for ${total}. Its import loan pays for the documents, and you repay the loan${rb("en")}. Then mark it signed, and the bank releases the documents to you against it.`, `وقّعوا إيصال الأمانة لدى ${bank.ar} بمبلغ ${total}. يسدّد قرض الاستيراد قيمة المستندات، وتسدّدون القرض${rb("ar")}. ثم علّموه موقّعاً، فيفرج البنك عن المستندات إليكم مقابله.`)
      : fin === "murabaha" ? b(`Agree ${owns(bank.en)} Murabaha sale. The bank buys the goods and sells them to you, payable${rb("en") || " later"}. Then mark it agreed, and the bank records its sale to you and releases the documents.`, `وافقوا على بيع المرابحة من ${bank.ar}. يشتري البنك البضاعة ويبيعها لكم بثمن مؤجل${rb("ar")}. ثم علّموه موافقاً عليه، فيسجّل البنك بيعه إليكم ويفرج عن المستندات.`)
      : ask === "maturity" ? renderBi(msg("bank.presentationAnswerWords.11", { total: { code: `${total}` }, matures: { date: matures }, bank: { text: bank }, adv: { key: adv ? "yes" : "no" } }))
      : ask === "accept" ? b(`Sign your acceptance on the draft at ${bank.en}${by("en")}, then mark it accepted. The bank releases the documents to you against it.`, `وقّعوا قبولكم على الكمبيالة لدى ${bank.ar}${by("ar")}، ثم علّموها مقبولة. ويفرج البنك عن المستندات إليكم مقابلها.`)
      : b(`Pay ${total}${by("en")} through ${bank.en}, at the branch or in its online banking, as its request says. Then mark it ${ask === "settle" ? "settled" : "paid"}: the bank releases the documents to you once it has the funds.`, `سدّدوا ${total}${by("ar")} عبر ${bank.ar}، في الفرع أو عبر خدماته المصرفية الإلكترونية، كما يذكر طلبه. ثم علّموه ${ask === "settle" ? "مسوّى" : "مسدّداً"}: ويفرج البنك عن المستندات إليكم بعد وصول المبلغ إليه.`),
    // (refused before: under acceptance the documents went to the importer with its acceptance, the bank holds the accepted draft)
    // (the refusal itself is the row above it, with its day: draweeSaidWords; F38)
    refused: !said || said.pay ? undefined : ask === "maturity" ? renderBi(msg("bank.presentationAnswerWords.8", { bank: { text: bank } }))
      : renderBi(msg("bank.presentationAnswerWords.still", { bank: { text: bank }, accept: { key: ask === "accept" ? "yes" : "no" } })),
  };
}

const UNPAID_DO: Record<NonNullable<Shipment["collectionTerms"]>["onUnpaid"], Bi> = {
  hold: b("Keep holding the documents", "الاحتفاظ بالمستندات"),
  return: b("Return the documents", "إعادة المستندات"),
  protest: b("Have the draft protested and return the documents", "الاحتجاج على الكمبيالة وإعادة المستندات"),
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
  // protested"; and the Arabic condition is a noun as under D/P, "عند عدم قبول الكمبيالة": audit of 15 November)
  const again = da && k.onUnpaid === "protest";
  const en = `proceeds to ${k.account}${k.remitting ? `, ${k.remitting}` : ""}. Charges for the ${k.charges === "drawee" ? "importer" : "seller"}.${k.tenor ? ` Draft at ${tenorText(k.tenor).en}.` : ""} If ${da ? "the draft isn't accepted" : "unpaid"}, ${again ? "have it protested and return the documents" : lowerFirst(UNPAID_DO[k.onUnpaid].en)}.${da ? k.protest ? " The draft is protested if unpaid at maturity." : " No protest at maturity." : ""}`;
  return b(bare ? upperFirst(en) : en, `الحصيلة إلى ${k.account}${k.remitting ? `، ${k.remitting}` : ""}. الرسوم على ${k.charges === "drawee" ? "المستورد" : "البائع"}.${k.tenor ? ` الكمبيالة لأجل ${tenorText(k.tenor).ar}.` : ""} و${da ? "عند عدم قبول الكمبيالة" : "عند عدم السداد"} ${again ? "الاحتجاج عليها وإعادة المستندات" : UNPAID_DO[k.onUnpaid].ar}.${da ? k.protest ? " ويُحتجّ على الكمبيالة إن لم تُسدَّد عند استحقاقها." : " دون احتجاج عند الاستحقاق." : ""}`);
}

/** The seller's collection instruction, its form and its line (bank-acts.tsx CollectionTerms). `can`: it may still give
 * or change it; `editing`: its form is open. */
export function collectionTermsWords(st: Pick<State, "orgs">, s: Shipment, { can, editing }: { can: boolean; editing?: boolean }) {
  const k = s.collectionTerms, da = s.collection === "da";
  const bank = s.bank ? short(st, s.bank) : b("the collecting bank", "البنك المحصّل");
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
    release: b("Release them to a party you name", "الإفراج عنها إلى طرف تسمّونه"),
    keep: b("Keep them at your disposal", "الاحتفاظ بها تحت تصرّفكم"),
    to: b("Released to: name and address", "يُفرج عنها إلى: الاسم والعنوان"),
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
      hold: dishonoured ? b("Hold the draft", "الاحتفاظ بالكمبيالة") : b("Hold the documents", "الاحتفاظ بالمستندات"),
      amend: b("Present again on new terms", "التقديم مجدداً بشروط جديدة"),
      deliver: b("Release to a party you name", "الإفراج لطرف تسمّونه"),
      return: dishonoured ? b("Return the draft", "إعادة الكمبيالة") : b("Return the documents", "إعادة المستندات"),
      // (unpaid under D/P the documents are still at the bank, and go back with the protested draft; dishonoured at
      // maturity only the accepted draft is left to return: audit of 15 November)
      protest: dishonoured ? b("Protest the draft and return it", "الاحتجاج على الكمبيالة وإعادتها") : b("Protest the draft and return the documents", "الاحتجاج على الكمبيالة وإعادة المستندات"),
    },
    newAmount: renderBi(msg("bank.instructBankWords.4", { cur: { code: cur ? `${cur}` : "" } })),
    against: renderBi(msg("bank.instructBankWords.5", { cur: { code: cur ? `${cur}` : "" } })),
  };
}
/** An instruction to the collecting bank as it reads, opening its sentence (the form's line and its signature's field). */
export const instructionLine = (st: Pick<State, "docs">, s: Shipment, set: BankSet, ins: NonNullable<BankSet["instruction"]>): Bi => {
  const w = instructionWhat(st, s, set, ins);
  return b(upperFirst(w.en), upperFirst(w.ar));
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
  const own = s.sellerBank ? st.orgs[s.sellerBank]?.name ?? b("", "") : undefined;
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
  const name = actName(s, pick, actsOf(set), pick === "returned" && protestOnReturn(s, set));
  return {
    name,
    instruction: ins && (pick === "delivered" || (pick === "presented" && unpaidInstructionKind(set) === "amend")) ? both((l) => `${l === "en" ? `${owns(seller.en)} instruction` : `تعليمات ${seller.ar}`}: ${instructionWhat(st, s, set, ins)[l]}.`) : undefined,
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
    complying: { name: b("They comply: honour", "مطابقة: الوفاء"),
      sub: renderBi(msg("bank.decisionWords.1", { imp: { text: imp } })) },
    discrepant: { name: b("They don't comply: refuse", "غير مطابقة: الرفض"),
      sub: b("List every discrepancy in this one notice, and say what you do with the documents.", "اذكروا كل أوجه عدم المطابقة في هذا الإشعار الواحد، وما تفعلونه بالمستندات.") },
  };
  return { title: b("Your decision on the documents", "قراركم بشأن المستندات"), options };
}

/** Who a credit asks the transport document to be made out to (field 46A), in words. */
const CONSIGNEE_ASKED = { order_issuing_bank: b("To the order of the issuing bank", "لأمر البنك المصدر"), issuing_bank: b("The issuing bank", "البنك المصدر"), applicant: b("The applicant", "طالب فتح الاعتماد"), order_shipper: b("To the shipper's order, endorsed", "لأمر الشاحن، مظهَّراً") } as const;
/**
 * What an amended credit changes against the credit as it stood, field by field as the documents state them, its
 * partial shipments (field 43P) and its tolerance on the amount (39A) included (B1, 8 Nov: an amendment allowing
 * partial shipments listed nothing).
 */
export function creditChanges(was: Doc, now: Doc): { label: Bi; was: Bi; now: Bi }[] {
  const same = (x: string) => b(x, x), none = b("—", "—");
  const amount = (x: Doc) => (x.total === undefined ? none : same(fmtMoney(x.total, x.currency, "en")));
  const day = (v?: string) => (v ? b(fmtDate(v, "en"), fmtDate(v, "ar")) : none);
  const calls = (x: Doc) => (x.calls?.length ? b(listIn(x.calls.map((t) => docOn(null, t).en), "en", { things: true, and: false }), listIn(x.calls.map((t) => docOn(null, t).ar), "ar", { and: false })) : none);
  const rows: [Bi, (x: Doc) => Bi, (x: Doc) => string][] = [
    [b("Amount", "المبلغ"), amount, (x) => `${x.currency ?? ""}${x.total ?? ""}`],
    [b("Tolerance on the amount", "التفاوت في المبلغ"), (x) => (x.tolerance ? same(`±${x.tolerance}%`) : none), (x) => String(x.tolerance ?? "")],
    [b("Rules", "القواعد"), (x) => (x.rules ? same(x.rules) : none), (x) => x.rules ?? ""],
    [b("Latest shipment", "آخر موعد للشحن"), (x) => day(x.latestShipment), (x) => x.latestShipment?.slice(0, 10) ?? ""],
    [b("Expiry", "الانتهاء"), (x) => day(x.validUntil), (x) => x.validUntil?.slice(0, 10) ?? ""],
    [b("Partial shipments", "الشحن الجزئي"), (x) => (x.partials === "allowed" ? b("Allowed", "مسموح") : x.partials === "not allowed" ? b("Not allowed", "غير مسموح") : none), (x) => x.partials ?? ""],
    [b("Available with", "متاح لدى"), (x) => (x.availableWith ? same(x.availableWith) : none), (x) => x.availableWith ?? ""],
    // (the documents called for are a set: the same ones in another order change nothing)
    [b("Documents called for", "المستندات المطلوبة"), calls, (x) => [...(x.calls ?? [])].sort().join()],
    [b("Insurance cover", "التغطية التأمينية"), (x) => (x.cover ? same(`${x.cover}%`) : none), (x) => String(x.cover ?? "")],
    [b("Days to present", "أيام التقديم"), (x) => (x.presentationDays ? same(String(x.presentationDays)) : none), (x) => String(x.presentationDays ?? "")],
    [b("Consignee asked for", "المرسل إليه المطلوب"), (x) => (x.consigneeAsked ? CONSIGNEE_ASKED[x.consigneeAsked] : none), (x) => x.consigneeAsked ?? ""],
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
    body: b(`${sel.en} sends its documents through you to ${imp.en}, ${s.collection === "da" ? "against acceptance of a draft" : "against payment"}.`, `يرسل المورد ${sel.ar} مستنداته عبركم إلى المستورد ${imp.ar}، ${s.collection === "da" ? "مقابل قبول كمبيالة" : "مقابل الدفع"}.`),
    why: renderBi(msg("bank.answerCollectionWords.1", { imp: { text: imp } })),
  };
}

// ---- The seller's presentation to the buyer's bank, and the bank before anything reaches it (bank-present.tsx).

/** Where one document the credit (or the collection) calls for stands, as `org` reads it: in, being corrected or
 * confirmed, still to send, or from whom it comes (bank-present.tsx Calls). */
export function callStatus(st: Pick<State, "orgs">, c: { item?: ChecklistItem; in: boolean }, org: string, named?: string, held = false): Bi {
  const it = c.item, who = it ? short(st, it.owner) : b("", "");
  // the reader's own documents: what it still does, not its own name
  const mine = !!it && it.owner === org;
  return c.in ? b("In", "وصل")
    : sentBack(it) ? (mine ? b("To correct", "للتصحيح") : renderBi(msg("bank.callStatus.1", { who: { text: who } })))
    // in, with a read its sender still confirms: it counts once confirmed
    : awaitsConfirm(it) ? (mine ? b("To confirm", "للتأكيد") : renderBi(msg("bank.callStatus.2", { who: { text: who } })))
    // (from the company the block over the rows names already, `named`: the row says only that it isn't in; manual run
    // M1, F8: "Marmara Boru Sanayi's documents reach you …" over four rows "From Marmara Boru Sanayi")
    // (its own, held until the order, the deal or the payment it waits for: not asked of it yet, manual run 26)
    : mine ? (held ? b("Not asked yet", "لم يُطلب بعد") : b("To send", "للإرسال")) : it && it.owner === named ? b("Not in yet", "لم يصل بعد") : it && who.en ? renderBi(msg("bank.callStatus.3", { who: { text: who } })) : b("Not asked yet", "لم يُطلب بعد");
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
  const bank = short(st, s.bank), buyer = s.importer && st.orgs[s.importer] ? short(st, s.importer) : b("the buyer", "المشتري");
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
    title: s.bank ? renderBi(msg("bank.presentToBankWords.2", { bank: { text: bank } })) : b("Your documents for the bank", "مستنداتكم إلى البنك"),
    sub: !s.bank ? b(`They go to ${owns(buyer.en)} bank once it names it.`, `تُرسل إلى بنك ${s.importer && st.orgs[s.importer] ? buyer.ar : "المشتري"} بعد أن يسمّيه.`)
      // (held: the step leading the page says what Sila found, the rows each finding: D475)
      : held.length ? undefined
      : due ? b("All in.", "اكتملت.")
      : !lc && collectingAnswer(s) !== "accepted" ? b("They go to the bank once it agrees to handle the collection.", "تُرسل إلى البنك بعد أن يقبل التحصيل.")
      // (a collection's documents go with the seller's instruction, URC 522 Art. 4)
      : !lc && !s.collectionTerms ? b("They go to the bank with your collection instruction, once you give it.", "تُرسل إلى البنك مع تعليمات التحصيل بعد أن تعطوها.")
      : b(`Each goes to the bank as it comes in. With the last one they are ${lc ? `presented under ${ref ?? "the credit"}` : "sent for collection"}, and ${lc ? "it checks them" : "it presents them to the buyer"}.${last ? ` Last day: ${fmtDate(last, "en")}.` : ""}`,
        `يصل كل مستند إلى البنك عند وروده، ومع آخرها ${lc ? `تُقدَّم بموجب ${ref ?? "الاعتماد"}` : "تُرسل للتحصيل"}، ${lc ? "فيفحصها" : "فيقدّمها إلى المشتري"}.${last ? ` آخر يوم: ${fmtDate(last, "ar")}.` : ""}`),
    // held by the pre-check: correct, have the credit amended, or present them as they are (the bank decides)
    heldWhat: held.length ? heldNext(held, buyer) : undefined,
    button: !lc ? held.length ? (eblGoes ? b("Send them as they are, with the eBL", "أرسلوها كما هي مع سند الشحن الإلكتروني") : b("Send them as they are", "أرسلوها كما هي"))
        : eblGoes ? renderBi(msg("bank.presentToBankWords.4", { bank: { text: bank } })) : renderBi(msg("bank.presentToBankWords.5", { bank: { text: bank } }))
      : held.length ? (eblGoes ? b("Present them as they are, with the eBL", "قدّموها كما هي مع سند الشحن الإلكتروني") : b("Present them as they are", "قدّموها كما هي"))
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
    title: lc ? b("Documents under the credit", "المستندات بموجب الاعتماد") : b("Documents for collection", "مستندات التحصيل"),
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
  const buyer = s.importer && st.orgs[s.importer] ? short(st, s.importer) : b("the buyer", "المشتري");
  return s.checklist.some((i) => i.type === t && keptByImporter(i) && !sentBack(i))
    ? b(`In the file. ${upperFirst(buyer.en)} hasn't sent it to you yet`, `في الملف، لم يرسله ${buyer.ar} إليكم بعد`)
    : b("Not in the file yet", "لم يصل إلى الملف بعد");
}

const docsEn = (n: number) => countOf("document", n).en;
/** A set's page (bank-set.tsx): what it is, for the importer it was presented to or for the others who see it. `org`: the reader. */
export function setPageWords(st: Pick<State, "orgs">, s: Shipment, set: BankSet, docs: number, org: string) {
  const name = (id?: string) => (id && st.orgs[id]?.short) || b("—", "—");
  // to the importer, a collection's documents its bank presented to it, to pay for
  const toDrawee = s.payment === "cad" && org === s.importer && set.to === s.bank ? lastAct(set, "presented") : undefined;
  return {
    // (the act whole in the title, the line what it adds: the line said "presented" again, the walks' heading check)
    title: toDrawee ? b(`${name(set.to).en} presented ${docsEn(docs)} to you`, `قدّم ${name(set.to).ar} إليكم ${countOf("document", docs).ar}`) : b("Document set for the bank", "مجموعة مستندات للبنك"),
    sub: toDrawee ? renderBi(msg("bank.setPageWords.1", { set: { text: name(set.org) }, at: { date: toDrawee.at } }))
      : b(`${upperFirst(docsEn(docs))}, made ${fmtDate(set.at, "en")} by ${name(set.org).en}.`, `${countOf("document", docs).ar}، من إعداد ${name(set.org).ar} في ${fmtDate(set.at, "ar")}.`),
  };
}

/** A document in a set replaced on the file since (a later version). */
export const replacedSince = (version: number): Bi => renderBi(msg("bank.setPageWords.2", { version: { code: `${version}` } }));

/** Who issued a transport document a party other than a carrier or a forwarder sent (the set's list). */
export const sentByOrg = (st: Pick<State, "orgs">, org?: string): Bi => { const n = (org && st.orgs[org]?.short) || b("—", "—"); return renderBi(msg("row.fwdSent", { name: { text: n } })); };

/** The set's printed pages: which document a page is, and its page number (the cover is page 1). */
export const docOfSet = (i: number, n: number): Bi => renderBi(msg("bank.setPageWords.4", { i: { code: `${i}` }, n: { code: `${n}` } }));
export const pageNo = (n: number): Bi => renderBi(msg("bank.setPageWords.5", { n: { code: `${n}` } }));

// ---- The importer's space with its banks, the release and the guarantee it records, the seller's own bank (bank-space.tsx).

/** The importer's card for its banks (bank-space.tsx BankSpaces): the bank the credit or collection goes through, or how
 * to name one, or what the space is for. `unnamed`: the importer may name the bank now. */
export function importerBanksSub(st: Pick<State, "orgs">, s: Shipment, unnamed: boolean): Bi {
  const what = s.payment === "lc" ? b("letter of credit", "الاعتماد المستندي") : b("collection", "التحصيل المستندي");
  const bank = short(st, s.bank), seller = (s.exporter && st.orgs[s.exporter]?.short) || undefined;
  // (a credit's documents are presented to the bank; a collection's are sent to it for collection, and the bank presents
  // them, URC 522 Art. 2: the card said "presents" for both, audit of 15 November)
  const does = s.payment === "lc" ? b("presents the documents to it", "يقدّم") : b("sends the documents to it for collection", "يرسل");
  const arTail = s.payment === "lc" ? "المستندات إليه" : "المستندات إليه للتحصيل";
  return s.bank ? b(`${bank.en} is your bank for the ${what.en}: ${seller?.en ?? "the supplier"} ${does.en}, and it records what it does with them here.`, `${bank.ar} بنككم ${arFor(what.ar)}: ${does.ar} المورد ${seller?.ar ?? ""} ${arTail}، ويسجّل هنا ما يقوم به.`)
    : unnamed ? b(`Name the bank your ${what.en} goes through. ${seller?.en ?? "The supplier"} ${does.en} in Sila.`, `سمّوا البنك الذي يمر عبره ${what.ar}، و${does.ar} المورد ${seller?.ar ?? ""} ${arTail} في صلة.`)
    : s.payment === "lc" ? b("Send documents to your bank and ask it for the letter of credit, through a link that stays open while the credit runs.", "أرسلوا المستندات إلى بنككم واطلبوا منه الاعتماد المستندي عبر رابط يبقى مفتوحاً ما دام الاعتماد سارياً.")
    : renderBi(msg("bank.importerBanksSub.1", { bankSpaceDays: { text: periodText(PERIODS.bankSpaceDays) } }));
}

/** One bank's row in the importer's card: whether its space is open, what went to it and what it is waiting for. */
export function importerBankRow(st: Pick<State, "orgs" | "docs" | "requests">, s: Shipment, bank: string) {
  const space = bankSpace(st, s, bank);
  const finished = bank === s.bank && !!bankSettledAt(s);
  const last = st.requests.filter((r) => r.shipment === s.id && r.to === bank).sort((a, z) => z.at.localeCompare(a.at))[0];
  const shared = currentDocs(st, s).filter((d) => released(s, bank, d)).length;
  const owed = itemsNamed(s, s.checklist.filter((i) => i.owner === bank && isOpen(i)), "short");
  const parts = [shared ? renderBi(msg("bank.importerBankRow.1", { shared: { code: `${shared}` } })) : undefined, owed.length ? b(`Waiting for the ${listIn(owed.map((x) => lowerFirst(x.en)), "en")}`, `بانتظار ${listIn(owed.map((x) => x.ar), "ar")}`) : undefined].filter((x): x is Bi => !!x);
  return {
    state: finished ? renderBi(msg("bank.importerBankRow.2", { bankSettled: { date: bankSettledAt(s) } })) : !space ? b("Closed", "مغلقة")
      : requestUntil(space) && !bankRole(s, space.to) ? renderBi(msg("bank.importerBankRow.3", { until: { date: requestUntil(space) } })) : b("Open", "مفتوحة"),
    what: parts.length ? b(parts.map((x) => x.en).join(" · "), parts.map((x) => x.ar).join(" · ")) : b("Nothing waiting", "لا شيء بالانتظار"),
    closed: !space && requestUntil(last) ? both((l) => (l === "en" ? `Closed ${fmtDate(requestUntil(last), "en")}` : `أُغلقت ${fmtDate(requestUntil(last), "ar")}`)) : undefined,
  };
}

const permitsNamed = (s: Shipment, xs: ChecklistItem[], l: "en" | "ar") => xs.map((i) => (l === "en" ? `the ${lowerFirst(docOn(s, i.type).en)}` : docOn(s, i.type).ar)).join(l === "en" ? ", " : "، ");
/**
 * What goes to the importer's bank with its request for the credit (actions.ts shareWithBank: the sale's proforma
 * invoice or contract, the import licence from the importer's papers, the permits the goods need before they ship), and
 * that the bank asks here for anything else. One sentence, read by the step leading the file before the bank is named
 * (plan.ts) and by naming the bank (nameBankWords): the step said apart that the bank "uploads the credit through its own
 * link", which a bank working on Sila doesn't (manual run E5, F30).
 */
export function creditRequestGoes(s: Shipment): Bi {
  const sale = s.checklist.find((i) => (i.type === "PROFORMA" || i.type === "CONTRACT") && docIn(i));
  const permitsIn = permitsFirst(s).filter((i) => !isOpen(i));
  return b(`Sila sends it ${listIn([...(sale ? [`the ${lowerFirst(docOn(s, sale.type).en)}`] : []), "your import licence", ...(permitsIn.length ? [permitsNamed(s, permitsIn, "en")] : [])], "en", { and: false }).replace(/, ([^,]*)$/, " and $1")} with your request for the credit. It asks you here for anything else it needs.`,
    `ترسل صلة إليه ${sale ? `${docOn(s, sale.type).ar} و` : ""}رخصة استيرادكم${permitsIn.length ? ` و${permitsNamed(s, permitsIn, "ar")}` : ""} مع طلبكم فتح الاعتماد، ويطلب منكم هنا أي مستند آخر يحتاجه.`);
}

/** Naming the importer's bank (bank-space.tsx NameBank): under a credit, what goes to the bank with the request, and a
 * permit the goods need that isn't in yet. */
export function nameBankWords(s: Shipment) {
  const credit = s.checklist.find((i) => i.type === "LC" && i.owner === s.importer && isOpen(i));
  // the permits the goods need before they ship go with the request; one not in yet is said here (the bank decides)
  const permitsOut = credit ? permitsFirst(s).filter(isOpen) : [];
  const goes = creditRequestGoes(s);
  return {
    body: s.payment === "lc" ? b(`The bank that issues your letter of credit. ${goes.en}`, `البنك الذي يصدر اعتمادكم المستندي. ${goes.ar}`)
      : s.collection === "da" ? b("The bank that collects for the supplier: it holds the documents and hands them to you when you accept the draft, recording each step here with its reference.", "البنك الذي يحصّل لصالح المورد: يحتفظ بالمستندات ويسلّمها إليكم عند قبولكم الكمبيالة، ويسجّل هنا كل خطوة بمرجعها.")
      : b("The bank that collects for the supplier: it holds the documents and hands them to you when you pay, recording each step here with its reference.", "البنك الذي يحصّل لصالح المورد: يحتفظ بالمستندات ويسلّمها إليكم عند السداد، ويسجّل هنا كل خطوة بمرجعها."),
    permitsOut: permitsOut.length ? b(`${upperFirst(permitsNamed(s, permitsOut, "en"))} isn't in yet. The bank checks the goods may be imported before it opens the credit: get it first.`, `لم يرد ${permitsNamed(s, permitsOut, "ar")} بعد. يتحقق البنك من جواز استيراد البضاعة قبل فتح الاعتماد، فاحصلوا عليه أولاً.`) : undefined,
  };
}

/** The importer records the release its bank gave outside Sila (bank-space.tsx RecordBankRelease). */
export function bankReleaseWords(st: Pick<State, "orgs">, s: Shipment) {
  const bank = short(st, s.bank);
  const given = s.mode === "sea" && (s.billKind ?? "paper") === "paper" ? b("the bill of lading endorsed to you, or its release letter", "بتظهير سند الشحن إليكم أو بخطاب الإفراج") : b("its release letter", "بخطاب الإفراج");
  const how = s.payment === "lc" ? b("once you settled under the credit", "بعد تسويتكم بموجب الاعتماد") : s.collection === "da" ? b("against your acceptance of the draft", "مقابل قبولكم الكمبيالة") : b("against your payment", "مقابل سدادكم");
  return {
    title: renderBi(msg("bank.bankReleaseWords.1", { bank: { text: bank } })),
    body: renderBi(msg("bank.bankReleaseWords.2", { bank: { text: bank }, how: { text: how }, given: { text: given } })),
    signTitle: renderBi(msg("bank.bankReleaseWords.3", { bank: { text: bank } })),
  };
}

/** The importer records its bank's shipping guarantee (bank-space.tsx RecordGuarantee). (Where the originals are, with the
 * bank or not sent to it yet, the step that opens it says already.) */
export function recordGuaranteeWords(st: Pick<State, "orgs" | "docs">, s: Shipment) {
  const bank = (s.bank && st.orgs[s.bank]?.short) || b("your bank", "بنككم");
  const agent = (s.agent && st.orgs[s.agent]?.short) || agentOf(st, s);
  return {
    body: b(`The goods are in and you don't hold an original bill of lading. ${upperFirst(owns(bank.en))} shipping guarantee to the carrier lets ${agent.en} issue the delivery order without one. Give the bank's reference for it, as on the guarantee.`, `وصلت البضاعة ولا تحملون أصلاً لسند الشحن. ويتيح الضمان الملاحي من ${bank.ar} للناقل أن يصدر ${s.agent ? `الوكيل الملاحي ${agent.ar}` : agent.ar} إذن التسليم دون أصل. أدخلوا مرجع البنك له كما في الضمان.`),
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
  const bank = (g.bank && st.orgs[g.bank]?.short) || b("the bank", "البنك");
  const agent = (s.agent && st.orgs[s.agent]?.short) || agentOf(st, s);
  const imp = st.orgs[s.importer]?.short ?? b("the importer", "المستورد");
  if (guaranteeGivenBack(s) && org === g.bank) return { title: b("Record the shipping guarantee cancelled", "سجّلوا إلغاء الضمان الملاحي"),
    body: renderBi(msg("bank.returnGuaranteeWords.1", { ref: { code: `${g.ref}` } })) };
  if (guaranteeGivenBack(s)) return { title: b("Record the shipping guarantee returned", "سجّلوا إعادة الضمان الملاحي"),
    body: renderBi(msg("bank.returnGuaranteeWords.2", { ref: { code: `${g.ref}` }, bank: { text: bank } })) };
  return org === s.agent ? { title: b("Record the original bill of lading taken", "سجّلوا تسلّم أصل سند الشحن"),
    body: renderBi(msg("bank.returnGuaranteeWords.3", { bill: { docType: "BL" }, imp: { text: imp }, bank: { text: bank, owns: true }, ref: { code: `${g.ref}` } }), { st, s }) }
    : { title: b("Record the original bill of lading handed in", "سجّلوا تسليم أصل سند الشحن"),
      body: renderBi(msg("bank.returnGuaranteeWords.4", { bill: { docType: "BL" }, agent: { text: agent }, bank: { text: bank, owns: true }, ref: { code: `${g.ref}` } }), { st, s }) };
}

/** Asking another bank for the credit, before one is issued (bank-space.tsx AnotherBank): the first bank's request is
 * withdrawn, and the other is asked with what the first was sent. */
export function anotherBankWords(st: Pick<State, "orgs">, s: Shipment): { title: Bi; body: Bi; cta: Bi } {
  const was = (s.bank && st.orgs[s.bank]?.short) || b("the bank", "البنك");
  return { title: b("Ask another bank for the credit", "اطلبوا الاعتماد من بنك آخر"),
    body: renderBi(msg("bank.anotherBankWords.1", { was: { text: was } })),
    cta: b("Ask this bank", "اطلبوه من هذا البنك") };
}

/** The bank the seller presents through (bank-space.tsx SellerBankLine): named, not on Sila yet, or the one the credit names. */
export function sellerBankWords(st: Pick<State, "orgs" | "docs">, s: Shipment) {
  const named = s.sellerBank ? st.orgs[s.sellerBank] : undefined, said = creditNames(creditOf(st, s));
  return {
    through: named ? b(`You present through ${named.name.en}.${named.verified !== "verified" ? " The eBL passes to it once Sila has verified it." : ""}`, `تقدّمون عبر ${named.name.ar}.${named.verified !== "verified" ? " ينتقل إليه سند الشحن الإلكتروني بعد أن توثّقه صلة." : ""}`) : undefined,
    notOnSila: named ? b("It isn't on Sila and Sila doesn't e-mail it, so send it the link to this file.", "وهو غير مسجّل في صلة ولا ترسل إليه صلة بريداً، فأرسلوا إليه رابط هذا الملف.") : undefined,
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
    presented: coll && decided === "presented" ? s.collection === "da" ? b("Once the buyer accepts the draft, endorse the eBL to it with the draft's maturity: that releases the documents and the goods, under your reference.", "عند قبول المشتري الكمبيالة ظهّروا سند الشحن إليه مع تاريخ استحقاقها: بذلك تُفرج المستندات والبضاعة، بمرجعكم.")
      : b("Once the buyer pays, endorse the eBL to it: that releases the documents and the goods, under your reference.", "عند سداد المشتري ظهّروا سند الشحن إليه: بذلك تُفرج المستندات والبضاعة، بمرجعكم.") : undefined,
  };
}

/** One step on an eBL's title, in the words of its form (parties.ts byHand): returned, transferred (a straight eBL),
 * handed over (to the party a bill to order names), or endorsed. Its button, its heading and what is signed. */
export function titleStepWords(st: Pick<State, "orgs" | "docs">, doc: Doc, x: { kind: string; to: string }, holder?: string, s?: Shipment, claimSent?: boolean) {
  const e = eblOf(doc), n = (st.orgs[x.to]?.short) || b(x.to, x.to);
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
      ? b("Sila's team opens your bank's account on Sila: you pass the eBL on once it has.", "يفتح فريق صلة حساب بنككم في صلة: تنقلون سند الشحن الإلكتروني بعد فتحه.")
      // (registered from its link, the password e-mail not used yet: that e-mail is its step, as its lead says, never
      // "Register" again; manual run 10, M141, the supplier read both)
      : claimSent ? b("Set your password from Sila's e-mail first: you pass the eBL on once you have.", "عيّنوا كلمة المرور من رسالة صلة أولاً: تنقلون سند الشحن الإلكتروني بعد ذلك.")
        : b("Register your company on Sila from this link first: you pass the eBL on once you have.", "سجّلوا شركتكم في صلة من هذا الرابط أولاً: تنقلون سند الشحن الإلكتروني بعد التسجيل.")) : undefined,
    notVerified: holder && !eblReady(st, holder) ? b("Your company isn't verified on Sila yet: you pass the eBL on once it is.", "شركتكم غير موثّقة في صلة بعد: تنقلون سند الشحن الإلكتروني بعد توثيقها.")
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
  const banks = s.payment === "lc" || s.payment === "cad";
  // returned to this holder by a bank, with the documents it refused or that went unpaid
  const back = held && !bank ? e.steps.at(-1) : undefined, backFrom = back?.kind === "returned" && back.to === org && st.orgs[back.by]?.kind === "bank" ? back.by : undefined;
  const paperBy = e.steps.findLast((x) => x.kind === "paper" && x.code === "SURR");
  const sub = held
    // (as its steps stand: none before its decision on the documents, the steps say why; honoured it passes it on, refused
    // it returns it, UCP 600 Art. 15–16: run L12, D480)
    ? bank ? (() => { const k = new Set(titleNextNow({ orgs: st.orgs, bankSets: st.bankSets ?? [] }, s, e, doc.consignee).map((x) => (x.kind === "return" ? "return" : "on")));
        return k.has("on") && k.has("return") ? b("Pass it on, or return it to whoever presented it, under your own reference.", "انقلوه أو أعيدوه إلى من قدّمه، بمرجعكم.")
          : k.has("on") ? b("Pass it on under your own reference.", "انقلوه بمرجعكم.") : k.has("return") ? b("Return it to whoever presented it, under your own reference.", "أعيدوه إلى من قدّمه، بمرجعكم.") : undefined; })()
      : backFrom ? renderBi(msg("bank.eblCardWords.1", { backFrom: { text: n(backFrom) }, at: { date: back!.at }, imp: { text: imp } }))
      // (going with the documents now: the step under the card says to whom and how, D475)
      : banks ? goesTo ? undefined : b("Pass it to the bank with the documents.", "انقلوه إلى البنك مع المستندات.")
      // paid in advance, or on open account with the documents (a straight eBL passes unendorsed)
      : e.form === "straight" ? renderBi(msg("bank.eblCardWords.2", { imp: { text: imp } }))
      // (made out to the buyer's order, it goes to the buyer by hand, unendorsed: parties.ts byHand)
      : byHand(e, doc.consignee) ? renderBi(msg("bank.eblCardWords.3", { imp: { text: imp } }))
      : s.payment === "advance" ? renderBi(msg("bank.eblCardWords.4", { imp: { text: imp } }))
      : renderBi(msg("bank.eblCardWords.5", { imp: { text: imp } }))
    : stage === "surrendered" ? (holderId === org
      ? b(`Surrendered to you for delivery by ${n(given?.by).en}, ${fmtDate(given?.at, "en")}.`, `سلّمه إليكم ${n(given?.by).ar} لاستلام البضاعة، ${fmtDate(given?.at, "ar")}.`)
      : renderBi(msg("bank.eblCardWords.6", { holder: { text: holder } })))
    : askedMe ? undefined
    : ask ? (ask.why === "paper" ? renderBi(msg("bank.eblCardWords.7", { to: { text: n(ask.to) } })) : renderBi(msg("bank.eblCardWords.8", { to: { text: n(ask.to) } })))
    // switched to paper: who issues the originals, and to whom (its last holder, R22b)
    : stage === "paper" && paperBy ? (paperBy.to === org
      ? renderBi(msg("bank.eblCardWords.9", { at: { date: paperBy.at }, by: { text: n(paperBy.by) } }))
      : paperBy.by === org ? renderBi(msg("bank.eblCardWords.10", { at: { date: paperBy.at }, to: { text: n(paperBy.to) } }))
      : renderBi(msg("bank.eblCardWords.11", { at: { date: paperBy.at }, by: { text: n(paperBy.by) }, to: { text: n(paperBy.to) } })))
    : stage !== "active" ? b("No longer active on Sila.", "لم يعد سارياً في صلة.")
    : had || org === s.exporter ? renderBi(msg("bank.eblCardWords.12", { holder: { text: holder } }))
    // (its issuer: it comes back to it only on surrender, when no agent of its is on Sila to take it)
    : org === e.carrier ? (surrenderee(st, s, e) === org
      ? renderBi(msg("bank.eblCardWords.13", { holder: { text: holder } }))
      : renderBi(msg("bank.eblCardWords.14", { holder: { text: holder } })))
    : renderBi(msg("bank.eblCardWords.15", { holder: { text: holder } }));
  return {
    title: held ? b("You hold the eBL for this shipment", "لديكم سند الشحن الإلكتروني لهذه الشحنة")
      // (surrendered, or paper originals asked, to this party: its step leading the page says so, from whom; the card
      // is the eBL itself, under its plain name: run 4 of the page model on the eBL card, 11 November: D483)
      : b("The eBL for this shipment", "سند الشحن الإلكتروني لهذه الشحنة"),
    sub,
  };
}

/**
 * The note when a collection asks another amount than the invoice (bank.ts askVsInvoice): to the importer, before it
 * accepts or pays, to settle the difference with its seller; to the seller, what its buyer is asked against its invoice.
 */
export function askVsInvoiceWords(d: { asked: string; invoiced: string }, req: Bi, other: string, to: "importer" | "seller", da: boolean): Bi {
  return to === "importer"
    ? renderBi(msg("bank.askVsInvoiceWords.3", { da: { key: da ? "yes" : "no" }, invoiced: { code: `${d.invoiced}` }, req: { text: req }, asked: { code: `${d.asked}` }, other: { code: `${other}` } }))
    : b(`${upperFirst(owns(other))} ${req.en} is for ${d.asked}, your invoice for ${d.invoiced}.`,
      `${req.ar} من ${other} بمبلغ ${d.asked}، وفاتورتكم بمبلغ ${d.invoiced}.`);
}

/** The credit the importer asks for, to its bank; and what the bank asked the importer for, and when. */
/** (to the importer itself, with no name: the credit it asks for) */
export const creditAskedByWords = (importer?: Bi): Bi => b(`The credit ${importer ? `${importer.en} asks` : "you ask"} for`, importer ? `الاعتماد الذي يطلبه المستورد ${importer.ar}` : "الاعتماد الذي تطلبونه");
export const askedByWords = (bank: Bi): Bi => renderBi(msg("bank.askVsInvoiceWords.1", { bank: { text: bank } }));
export const askedOnWords = (at: string): Bi => renderBi(msg("bank.askVsInvoiceWords.2", { at: { date: at } }));

/**
 * What Sila's pre-check found in a presentation, as the seller signs it presented as it is: each finding as it reads,
 * never the name of the check it failed, which says the opposite ("Shipped in time" for a late shipment; manual run E5).
 */
export const heldFound = (held: Pick<TermRow, "detail">[]): Bi => {
  const stop = (x: string) => (/[.!?؟]$/.test(x.trim()) ? x.trim() : `${x.trim()}.`);
  return { en: held.map((r) => stop(r.detail.en)).join(" "), ar: held.map((r) => stop(r.detail.ar)).join(" ") };
};
