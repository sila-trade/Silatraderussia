import { type Bi, arFem, listBi, lowerFirst, upperFirst, listIn, ruOf, lowerFirstRu } from "../i18n";
import { billIssuedOnce, billIssuer, billShipper, billStage, draftBill, eblIssuerOf, originalsRecord, telexRelease } from "./bills";
import { fmtDate, kwDay, relDays } from "../format";
import { msg, renderBi, fragment, edged } from "./msg";
import { billOn, COUNTRY, docOn, MILESTONE, POSTS, TRANSPORT_ITEMS, travelsBy } from "./catalog";
import { sellerCarries } from "./incoterms";
import { govName } from "./law";
import { originalsFor, originalsSentBy, originalsWhat, sentSet } from "./originals";
import { partAr } from "./parties";
import { declinableAs } from "./policy";
import { creditOf, presentBy, refIn } from "./bank";
import { agentOf, customsQuestions, deadlineLapsed, docOf, dueAt, dueOf, houseBillExpected, orderOf, rowDueWords, ruleDueAt, underHouseBill } from "./engine";
import { CUSTOMS } from "./gov";
import { bookedOn } from "./desk-card";
import type { ChecklistItem, Doc, Org, Shipment, State } from "./types";
import { creditCalls, fromQuestion, refusingBank, rowAskedAt, rowDoc, rowDocId, rowQuestion, sentBack, sentBackBy, toSend } from "./rows";
import { cancellationOf, clearanceNaming, clearanceParty, isCancelled, namedBroker, openedShipped, orderAnswer } from "./stage";
import { amendmentOf, financingGranted, financingKind } from "./money";

// What a party's page on a file says (party-screen.tsx), as functions of the file and of the party reading it: the
// screen lays these out and composes none of its own (the owner, 5 November). The walks call them for every party at
// every step and hold them to what the file says (server/test/journeys.test.ts).

const b = (en: string, ar: string, ru?: string): Bi => ({ en, ar, ru });

/**
 * Why a party the file's eBL passes through registers, by what it does with the eBL: its issuer issues it, the shipper
 * has it issued to it, any other receives it (run F, 10 November: a supplier read "before you issue" an eBL the line
 * issues).
 */
export function eblRegisterWords(s: Shipment, org: string): Bi {
  // (the eBL named once in full, then as the eBL: never a bill of lading as well, D491)
  // its issuer has nothing it can send before it registers: its document is the eBL itself (manual run 10, M138: the line
  // read "Send your documents now" above "Register before you issue the eBL")
  if (org === eblIssuerOf(s)) return b("This shipment's transport document is an electronic bill of lading (eBL): it is issued, held and passed only between companies registered on Sila. Register before you issue the eBL.",
    "سند شحن هذه الشحنة إلكتروني: لا يُصدر ولا يُحمل ولا ينتقل إلا بين شركات مسجّلة في صلة. سجّلوا قبل أن تصدروا سند الشحن.", "Транспортный документ этой поставки — электронный коносамент (eBL): он выдается, хранится и передается только между компаниями, зарегистрированными в Sila. Зарегистрируйтесь, прежде чем выдать электронный коносамент.");
  const lead = b("This shipment's transport document is an electronic bill of lading (eBL): it is issued, held and passed only between companies registered on Sila. Send your documents now.",
    "سند شحن هذه الشحنة إلكتروني: لا يُصدر ولا يُحمل ولا ينتقل إلا بين شركات مسجّلة في صلة. أرسلوا مستنداتكم الآن،", "Транспортный документ этой поставки — электронный коносамент (eBL): он выдается, хранится и передается только между компаниями, зарегистрированными в Sila. Направьте свои документы сейчас.");
  const act = org === (billShipper(s) ?? s.exporter) ? b("Register before the eBL is issued to you.", "وسجّلوا قبل أن يصدر سند الشحن إليكم.", "Зарегистрируйтесь до выдачи вам электронного коносамента.")
    : b("Register before the eBL reaches you.", "وسجّلوا قبل أن يصل إليكم سند الشحن.", "Зарегистрируйтесь до поступления к вам электронного коносамента.");
  return fragment(msg("link.eblRegisterWords.1", { lead: { text: lead }, act: { text: act } }));
}
const short = (st: Pick<State, "orgs">, id: string | undefined, or: Bi = b("", "")): Bi => (id && st.orgs[id]?.short) || or;

/** A cancelled file's link: who cancelled it, when, and why, as the server answers the link (http/caller.ts liveLink;
 * manual run M8 F111, 13 November: the link said only "This shipment was cancelled"). */
export const cancelledLinkSub = (buyer: Bi, s: Pick<Shipment, "cancelled">): Bi | undefined => !isCancelled(s) ? undefined
  : b(`${buyer.en} cancelled this shipment on ${fmtDate(cancellationOf(s)!.at, "en")}: ${cancellationOf(s)!.reason.en.replace(/[.\s]+$/, "")}. Nothing more is needed from you for it.`,
    `ألغى ${buyer.ar} هذه الشحنة في ${fmtDate(cancellationOf(s)!.at, "ar")}: ${cancellationOf(s)!.reason.ar.replace(/[.\s]+$/, "")}. لا شيء مطلوب منكم بعد الآن لهذه الشحنة.`, `${ruOf(buyer)} отменила эту поставку ${fmtDate(cancellationOf(s)!.at, "ru")}: ${(cancellationOf(s)!.reason.ru ?? cancellationOf(s)!.reason.en).replace(/[.\s]+$/, "")}. Больше от вас по ней ничего не требуется.`);

/** The page when it can't open on the file: the company suspended, the file cancelled, or the company signed out. */
export function linkClosedWords(st: Pick<State, "orgs">, s: Shipment, org: Org) {
  const buyer = short(st, s.importer), why = (l: "en" | "ar" | "ru") => (isCancelled(s) ? (cancellationOf(s)!.reason[l] ?? cancellationOf(s)!.reason.en).replace(/[.\s]+$/, "") : "");
  return {
    suspended: org.suspended ? fragment(msg("link.linkClosedWords.1", { reason: { code: `${org.suspended.reason}` } })) : undefined,
    cancelled: isCancelled(s) ? {
      title: renderBi(msg("link.linkClosedWords.2", { at: { date: cancellationOf(s)!.at } })),
      sub: b(`${buyer.en} cancelled this shipment: ${why("en")}. Nothing more is needed from you for it.`, `ألغى المستورد ${buyer.ar} هذه الشحنة: ${why("ar")}. لا شيء مطلوب منكم بعد الآن لهذه الشحنة.`, `${ruOf(buyer)} отменила эту поставку: ${why("ru")}. Больше от вас по ней ничего не требуется.`),
    } : undefined,
    // not signed in: the company's account, where this file is
    // (read by the company the link is for: its own account, never named as someone else's)
    signedOut: { title: b("Open it in your Sila account", "افتحوه من حسابكم في صلة", "Откройте его в своем аккаунте Sila"), sub: renderBi(msg("link.linkClosedWords.3", { id: { code: `${s.id}` } })) },
    // a bank's space closed: the importer may send the file again
    spaceClosed: fragment(msg("link.linkClosedWords.4", { buyer: { text: buyer } })),
  };
}

/** A shipping agent asked for nothing but the delivery order and its arrival notice: everything asked of it, sent or not. */
const agentOnly = (s: Shipment, org: string) => {
  const asked = s.checklist.filter((i) => i.owner === org);
  return org === s.agent && asked.some((i) => i.type === "DO" || i.type === "ARRIVAL") && asked.every((i) => i.type === "DO" || i.type === "ARRIVAL");
};
/**
 * The head of a party's page on a file (party-screen.tsx): whose page it is, what it is for this party (a bank's page is
 * named for the customer and what it runs for it), its space's last day, the order's acceptance, where the goods are
 * in time, and the draft bill the shipper answered. `from`: who sent the link; `space`: a bank's exchange space.
 */
export function linkHeadWords(st: Pick<State, "orgs">, s: Shipment, org: Org, { from, space, now }: { from?: string; space?: { from?: string; until?: string }; now: number }) {
  const buyer = short(st, s.importer), bank = org.kind === "bank", order = orderOf(s);
  const issuer = (or: string) => short(st, billIssuer(s), b(or, "المُصدِر"));
  const day = (iso: string) => kwDay(iso) <= kwDay(now);
  return {
    preview: renderBi(msg("link.linkHeadWords.1", { v: { text: org.short }, id: { code: `${s.id}` } })),
    acting: renderBi(msg("link.linkHeadWords.2", { v: { text: org.short }, id: { code: `${s.id}` } })),
    secure: renderBi(msg("link.linkHeadWords.3", { v: { text: org.short } })),
    title: bank ? org.id === s.bank && s.payment === "lc" ? fragment(msg("link.linkHeadWords.4", { doc: { docType: "LC" }, buyer: { text: buyer, owns: true } }))
      : org.id === s.bank && s.payment === "cad" ? fragment(msg("link.linkHeadWords.5", { buyer: { text: buyer, owns: true } }))
      : renderBi(msg("link.linkHeadWords.sharedBy", { org: { text: short(st, space?.from ?? s.importer) } }))
      // the shipping agent asked only for the delivery order (and its arrival notice) is titled by it: never a forwarder
      // that gives it with its own transport document and freight invoice, whatever it has still to send (manual run 5,
      // M70: the forwarder's page turned "The delivery order" once only that was left)
      : agentOnly(s, org.id) ? b("The delivery order", "إذن التسليم", "Деливери-ордер")
      : renderBi(msg("link.linkHeadWords.documentsFor", { org: { text: short(st, from && st.orgs[from] ? from : s.importer) } })),
    openUntil: space?.until ? renderBi(msg("link.linkHeadWords.6", { until: { date: space.until } })) : undefined,
    accepted: org.id === s.exporter && order && orderAnswer(s) === "accepted" ? order.sent ? renderBi(msg("link.linkHeadWords.7", { at: { date: order.at } }))
      : renderBi(msg("link.linkHeadWords.8", { at: { date: order.at } })) : undefined,
    // the broker it named, where the importer left the clearance to it (manual run M5 F51: no line said so)
    named: clearanceParty(s) === org.id && clearanceNaming(s) ? renderBi(msg("link.linkHeadWords.9", { broker: { text: short(st, namedBroker(s)) }, at: { date: clearanceNaming(s)!.at } })) : undefined,
    when: s.eta ? day(s.eta) ? renderBi(msg("link.linkHeadWords.10", { eta: { date: s.eta } })) : renderBi(msg("link.linkHeadWords.11", { eta: { date: s.eta } }))
      : s.etd ? day(s.etd) ? renderBi(msg("link.linkHeadWords.12", { etd: { date: s.etd } })) : renderBi(msg("deskCard.whereNow.1", { etd: { date: s.etd } }))
      : bookedOn(s) ?? b("Not booked yet", "لم تُحجز بعد", "Еще не забронировано"),
    // the shipper answered the draft bill: where it stands until it is issued
    draft: billShipper(s) === org.id && !billIssuedOnce(s) && (billStage(s) === "changes" || billStage(s) === "approved") ? billStage(s) === "changes"
      // (a draft in Sila is an eBL's, said so as the lead says it; the eBL issued is masculine in Arabic, D463, D473)
      ? { title: b("You asked for a change to the draft eBL", "طلبتم تعديلاً على مسودة سند الشحن الإلكتروني", "Вы запросили изменение проекта электронного коносамента"), sub: b(`${issuer("The issuer").en} sends a new draft for you to check.`, `يرسل ${issuer("المُصدِر").ar} مسودة جديدة لتراجعوها.`, `${ruOf(issuer("Эмитент"))} направит вам на проверку новый проект.`) }
      : { title: b("You approved the draft eBL", "اعتمدتم مسودة سند الشحن الإلكتروني", "Вы одобрили проект электронного коносамента"), sub: b(`${issuer("The issuer").en} issues the eBL next.`, `يصدر ${issuer("المُصدِر").ar} سند الشحن الإلكتروني تالياً.`, `Далее ${lowerFirstRu(ruOf(issuer("Эмитент")))} выдает электронный коносамент.`) } : undefined,
  };
}

/** The seller's line on its transport document when the line or forwarder it named issues it (party-screen.tsx). */
export function lineIssuesWords(st: Pick<State, "orgs">, s: Shipment, owner: string): Bi {
  const line = short(st, owner, b("The line", "الخط", "Линия"));
  // (an eBL is issued in Sila, its draft checked by the shipper first; a paper bill or sea waybill is sent as issued)
  return s.billKind === "ebl" ? fragment(msg("link.lineIssuesWords.1", { line: { text: line } }))
    // (by the document's own gender: "سند الشحن … يرسلها" under a bill of lading, audit of 15 November)
    : renderBi(msg("link.lineIssuesWords.sends", { line: { text: line }, fem: { key: arFem(docOn(s, "BL").ar) ? "yes" : "no" } }));
}

/** The list of what is asked of this party: its title, and how much is left (one due day said once when most share it). */
export function askedWords(st: Pick<State, "orgs">, s: Shipment, org: Org, { space, items, held, left, fixes, oneDue, dueCount, now }: { space?: { from?: string }; items: number; held?: "credit" | "advance" | "proforma"; left: number; fixes: number; oneDue?: string; dueCount?: number; now: number }) {
  const by = short(st, space?.from ?? s.importer);
  return {
    title: org.kind === "bank" ? renderBi(msg("link.askedWords.1", { by: { text: by } })) : b("Asked of you", "المطلوب منكم", "Запрошено у вас"),
    // nothing asked yet: its documents wait for the payment or the supplier's proforma invoice
    sub: org.kind === "bank" ? undefined : !items ? held === "advance" ? b("Nothing yet. Your documents are asked once the supplier confirms the payment reached it.", "لا شيء بعد. تُطلب مستنداتكم بعد أن يؤكّد المورد وصول الدفعة إليه.", "Пока ничего. Ваши документы будут запрошены, когда поставщик подтвердит поступление платежа.")
      : held === "proforma" ? b("Nothing yet. Your documents are asked once the supplier's proforma invoice is in.", "لا شيء بعد. تُطلب مستنداتكم بعد ورود الفاتورة المبدئية من المورد.", "Пока ничего. Ваши документы будут запрошены после поступления проформы-инвойса поставщика.")
      : held === "credit" ? renderBi(msg("link.askedWords.heldCredit", { credit: { docType: "LC" } }))
      // (the list holds documents: a party asked only to act, as an agent naming the broker, read "Nothing asked of
      // you yet" under a lead asking it to, and again once it had; manual run 4, M52)
      : b("No documents asked of you", "لا مستندات مطلوبة منكم", "У вас не запрошено документов")
      : !left ? b("All submitted", "قُدّمت كلها", "Все представлено")
      // (said of every item the list holds, an eBL the line issues among them: "not submitted yet", as "All submitted"
      // says once they are in, never "to upload", manual run 4, M38)
      : oneDue && !fixes ? b(`${left} of ${items} not submitted yet · ${dueCount! < left ? `${dueCount} ` : ""}due ${fmtDate(oneDue, "en")} (${relDays(oneDue, "en", now)})`, `${left} من ${items} لم تُقدَّم بعد · ${dueCount! < left ? `${dueCount} منها ` : ""}الموعد ${fmtDate(oneDue, "ar")} (${relDays(oneDue, "ar", now)})`, `Не представлено ${left} из ${items} · ${dueCount! < left ? `${dueCount} ` : ""}срок ${fmtDate(oneDue, "ru")} (${relDays(oneDue, "ru", now)})`)
      : fixes === left ? fragment(msg("link.askedWords.2", { fixes: { code: `${fixes}` } }))
      : fixes ? fragment(msg("link.askedWords.3", { fixes: { code: `${left - fixes}` }, items: { code: `${items}` }, fixes2: { code: `${fixes}` } }))
      : fragment(msg("link.askedWords.4", { left: { code: `${left}` }, items: { code: `${items}` } })),
  };
}

/**
 * The line under a document asked of this party (party-screen.tsx): sent (or added for it by the importer, as received
 * outside Sila), for the credit with its day to present, asked of a bank, or returned by the bank with the last day to
 * present again. Undefined where the row shows when it is due instead.
 */
export function askedItemLine(st: Pick<State, "orgs" | "docs">, s: Shipment, it: ChecklistItem, org: Org, { space, open, now }: { space?: { at: string }; open: boolean; now: number }): Bi | undefined {
  const d = !open && rowDoc(st, it), fem = arFem(it.label.ar);
  if (d) return d.addedFor === org.id
    // the importer or its broker added it, as it had it from this party outside Sila
    ? renderBi(msg("link.askedItemLine.2", { fem: { key: fem ? "yes" : "no" }, submittedBy: { text: short(st, d.submittedBy) }, at: { date: d.at } }))
    // (the verb agrees with the document's Arabic name: «الفاتورة التجارية · أُرسلت»)
    // a credit's new version that amends it, by its bank: amended, not corrected (UCP 600 Art. 10)
    : amendmentOf(d) ? renderBi(msg("link.askedItemLine.3", { fem: { key: fem ? "yes" : "no" }, at: { date: d.at }, number: { code: d.number ? `${d.number}` : "" } }))
    : d.version > 1 ? renderBi(msg("link.askedItemLine.4", { fem: { key: fem ? "yes" : "no" }, at: { date: d.at }, number: { code: d.number ? `${d.number}` : "" } }))
    : renderBi(msg("link.askedItemLine.5", { fem: { key: fem ? "yes" : "no" }, at: { date: d.at }, number: { code: d.number ? `${d.number}` : "" } }));
  // one the letter of credit calls for: presented to the bank, by the last day to present
  if (creditCalls(it)) return b(`For the letter of credit ${creditOf(st, s)?.ref ?? ""}${dueOf(it) ? ` · present by ${fmtDate(dueOf(it), "en")} (${relDays(dueOf(it), "en", now)})` : ""}`, `للاعتماد المستندي ${creditOf(st, s)?.ref ?? ""}${dueOf(it) ? ` · يُقدَّم بحلول ${fmtDate(dueOf(it), "ar")} (${relDays(dueOf(it), "ar", now)})` : ""}`, `По аккредитиву ${creditOf(st, s)?.ref ?? ""}${dueOf(it) ? ` · представить до ${fmtDate(dueOf(it), "ru")} (${relDays(dueOf(it), "ru", now)})` : ""}`);
  // asked of a bank: when, not the importer's own milestone
  if (org.kind === "bank" && space && open) return renderBi(msg("bank.askVsInvoiceWords.2", { at: { date: space.at } }));
  // returned by the bank as refused: who returned it, and the last day to present again under the credit (not its first
  // milestone, long past: the owner, 3 November)
  if (refusingBank(it) && sentBack(it)) {
    const by = short(st, refusingBank(it), b("the bank", "البنك", "банк")), last = presentBy(st, s);
    return b(`Returned by ${by.en}${last ? ` · present again by ${fmtDate(last, "en")} (${relDays(last, "en", now)})` : ""}`,
      `${fem ? "أعادها" : "أعاده"} ${by.ar}${last ? ` · ${fem ? "تُقدَّم" : "يُقدَّم"} مجدداً بحلول ${fmtDate(last, "ar")} (${relDays(last, "ar", now)})` : ""}`, `Возвращено: ${ruOf(by)}${last ? ` · представить повторно до ${fmtDate(last, "ru")} (${relDays(last, "ru", now)})` : ""}`);
  }
  return undefined;
}

/**
 * When a document still to send is due, on its row: what a credit calls for by the credit's last day to present (UCP 600
 * Art. 14(c)), said so, never "Before shipping" beside a day after the goods ship (run F, 10 November: the insurance
 * certificate read "Before shipping · 21 Jan 2027" under a credit to ship by 31 Dec); any other by its milestone and day.
 */
export function askedDueWords(st: Pick<State, "docs">, s: Shipment, it: ChecklistItem, now: number): Bi | undefined {
  // (sent back for correction once its deadline had passed: none of it left to say, engine.ts dueOf; manual run E1)
  if (deadlineLapsed(it)) return undefined;
  const at = dueOf(it), by = s.payment === "lc" ? presentBy(st, s) : undefined;
  const day = (l: "en" | "ar" | "ru") => (at ? `${fmtDate(at, l)} (${relDays(at, l, now)})` : "");
  // (the seller presents it; a line or forwarder issuing it for the seller has it ready by then, never "Before arrival"
  // beside it: the line's bill row read "Before arrival · 21 Jan 2027" for goods arriving 2 Dec)
  const fem = arFem(it.label.ar);
  if (at && by && kwDay(at) === kwDay(by)) return it.owner === s.exporter ? b(`Present by ${day("en")}`, `${fem ? "تُقدَّم" : "يُقدَّم"} بحلول ${day("ar")}`, `Представить до ${day("ru")}`)
    : b(`Needed by ${day("en")}`, `${fem ? "مطلوبة" : "مطلوب"} بحلول ${day("ar")}`, `Требуется до ${day("ru")}`);
  // a milestone is said only beside a day not after its own: under a credit the seller's invoice is due by customs' day
  // before arrival (actions.ts creditDue), so it reads "Before arrival" there, never "Before shipping" beside a day after
  // the goods shipped (manual run 14, M153); a day after both is said alone
  const own = ruleDueAt(it, s), before = dueAt("before_arrival", s);
  const m = !at || !own || kwDay(at) <= kwDay(own) ? rowDueWords(s, it, now) : before && kwDay(at) <= kwDay(before) ? MILESTONE.before_arrival.label : undefined;
  const parts = (l: "en" | "ar" | "ru") => [m?.[l] ?? "", day(l)].filter(Boolean).join(" · ");
  return m || at ? b(parts("en"), parts("ar"), parts("ru")) : undefined;
}

/** A forwarder, line or agent asked on a file declines what it was asked, saying why (party-screen.tsx DeclineAsked):
 * the party that names it (the seller where it contracts the carriage, the importer otherwise) names another. */
export function declineAskedWords(st: Pick<State, "orgs" | "docs">, s: Shipment, org: string) {
  const as = declinableAs(s, org);
  if (!as) return undefined;
  const { them, themAr } = namerOf(st, s, as);
  // the agent acts for whoever issues the bill: the carrier, or under a forwarder's own house bill the forwarder (run J,
  // 10 November: "If you don't act for the carrier of these goods" to the agent a forwarder's air waybill named)
  const fwd = as !== "forwarder" && as !== "line" && s.forwarder && houseBillExpected(st, s) ? st.orgs[s.forwarder]?.short : undefined;
  return {
    title: as === "forwarder" ? b("Decline the booking", "اعتذروا عن الحجز", "Отклонить бронирование") : as === "line" ? renderBi(msg("link.declineAskedWords.1", { billOn: { text: billOn(s) } })) : b("Decline the delivery order", "اعتذروا عن إذن التسليم", "Отклонить деливери-ордер"),
    body: as === "forwarder" ? b(`If you can't take this shipment on, decline it and say why: ${them.en} names another forwarder.`, `إن لم تتمكنوا من تولّي هذه الشحنة فاعتذروا عنها واذكروا السبب، ويسمّي ${themAr} وكيل شحن آخر.`, `Если вы не можете принять эту поставку, отклоните ее и укажите причину: ${ruOf(them)} назначит другого экспедитора.`)
      : as === "line" ? b(`If you don't carry these goods, decline and say why: ${them.en} names the line that does.`, `إن لم تكونوا ناقل هذه البضاعة فاعتذروا واذكروا السبب، ويسمّي ${themAr} الخط الذي ينقلها.`, `Если вы не перевозите эти товары, отклоните и укажите причину: ${ruOf(them)} укажет линию, которая их перевозит.`)
      : fwd ? b(`If you don't act for ${fwd.en} on these goods, decline and say why: ${them.en} asks the agent that does.`, `إن لم تكونوا وكلاء ${fwd.ar} في هذه البضاعة فاعتذروا واذكروا السبب، ويطلبه ${themAr} من الوكيل المعني.`, `Если вы не действуете за ${ruOf(fwd)} по этим товарам, отклоните и укажите причину: ${ruOf(them)} обратится к агенту, который действует.`)
      : b(`If you don't act for the carrier of these goods, decline and say why: ${them.en} asks the agent that does.`, `إن لم تكونوا وكلاء ناقل هذه البضاعة فاعتذروا واذكروا السبب، ويطلبه ${themAr} من الوكيل المعني.`, `Если вы не действуете за перевозчика этих товаров, отклоните и укажите причину: ${ruOf(them)} обратится к агенту, который действует.`),
    why: b(`Why you decline it (${them.en} reads this)`, `سبب الاعتذار (يقرؤه ${themAr})`, `Причина отказа (${ruOf(them)} увидит этот текст)`),
    // once declined: the link closes, and the page says so instead of the link's end
    done: declinedWords(st, s, as),
  };
}
/** The party that names the next forwarder, line or agent: the seller where it contracts the carriage, the importer otherwise. */
function namerOf(st: Pick<State, "orgs">, s: Shipment, as: "forwarder" | "line" | "agent") {
  const namer = as === "line" || (as === "forwarder" && sellerCarries(s.incoterm)) ? s.exporter : s.importer;
  const them = short(st, namer);
  // (the subject of an Arabic sentence: its part on the file, then its name)
  return { them, themAr: `${partAr(s, namer, st.orgs[namer]?.kind)} ${them.ar}` };
}
/** What the page of a forwarder, line or agent says once it declined what it was asked on the file (its link closes). */
export function declinedWords(st: Pick<State, "orgs">, s: Shipment, as: "forwarder" | "line" | "agent") {
  const { them, themAr } = namerOf(st, s, as);
  return {
    title: as === "forwarder" ? b("You declined the booking", "اعتذرتم عن الحجز", "Вы отклонили бронирование") : as === "line" ? renderBi(msg("link.declinedWords.1", { billOn: { text: billOn(s) } })) : b("You declined the delivery order", "اعتذرتم عن إذن التسليم", "Вы отклонили деливери-ордер"),
    sub: b(`${them.en} has your reason and ${as === "agent" ? "asks the agent that acts for the carrier" : as === "line" ? "names the line that carries the goods" : "names another forwarder"}. Nothing more is needed from you on ${s.id}.`,
      `وصل سببكم إلى ${themAr}، و${as === "agent" ? "يطلبه من الوكيل الذي يمثّل الناقل" : as === "line" ? "يسمّي الخط الذي ينقل البضاعة" : "يسمّي وكيل شحن آخر"}. لا شيء مطلوب منكم بعد الآن في ${s.id}.`, `${ruOf(them)} получила вашу причину и ${as === "agent" ? "обратится к агенту, который действует за перевозчика" : as === "line" ? "укажет линию, которая перевозит товары" : "назначит другого экспедитора"}. Больше от вас по ${s.id} ничего не требуется.`),
  };
}

/** The supplier's answer to the order (party-screen.tsx OrderAnswer): goods shipped before the file opened (only a
 * supplier named wrongly declines), the order to read, a Murabaha purchase through the buyer's bank, the route. */
export function orderAnswerWords(st: Pick<State, "orgs">, s: Shipment) {
  const buyer = short(st, s.importer);
  const from = (l: "en" | "ar" | "ru") => listIn([s.origin.place ? (s.origin.place[l] ?? s.origin.place.en) : "", COUNTRY[s.origin.from ?? s.origin.country] ? (COUNTRY[s.origin.from ?? s.origin.country][l] ?? COUNTRY[s.origin.from ?? s.origin.country].en) : ""].filter(Boolean), "en", { and: false });
  const made = (l: "en" | "ar" | "ru") => (s.origin.from && s.origin.from !== s.origin.country && COUNTRY[s.origin.country] ? (COUNTRY[s.origin.country][l] ?? COUNTRY[s.origin.country].en) : "");
  const post = (l: "en" | "ar" | "ru") => (POSTS[s.post] ? (POSTS[s.post].name[l] ?? POSTS[s.post].name.en) : s.post);
  return {
    shipped: renderBi(msg("link.orderAnswerWords.1", { buyer: { text: buyer } })),
    title: fragment(msg("lead.planOf.658", { owns: { text: buyer, owns: true } })),
    // under Murabaha the buyer's bank buys: accepted subject to its financing, firm once it agrees (the owner, 3 November)
    murabaha: financingKind(s) === "murabaha" && !financingGranted(s) ? fragment(msg("link.orderAnswerWords.3", { buyer: { text: buyer } })) : undefined,
    route: b(`${travelsBy(s).en}${from("en") ? ` from ${from("en")}` : ""} to ${post("en")}${made("en") ? ` · goods made in ${made("en")}` : ""}`, `${travelsBy(s).ar}${from("ar") ? ` من ${from("ar")}` : ""} إلى ${post("ar")}${made("ar") ? ` · بضاعة منشؤها ${made("ar")}` : ""}`, `${ruOf(travelsBy(s))}${from("ru") ? ` из ${from("ru")}` : ""} в ${post("ru")}${made("ru") ? ` · товары произведены в ${made("ru")}` : ""}`),
    why: renderBi(msg("bank.answerCollectionWords.1", { imp: { text: buyer } })),
  };
}

/** A change to the accepted order, put to the supplier (party-screen.tsx OrderChange). */
export function orderChangeWords(st: Pick<State, "orgs">, s: Shipment) {
  const buyer = short(st, s.importer);
  return {
    title: fragment(msg("link.orderChangeWords.1", { buyer: { text: buyer } })),
    why: renderBi(msg("bank.answerCollectionWords.1", { imp: { text: buyer } })),
  };
}

/** Who asked again for a document, named in full before the reason on its row: a supplier abroad doesn't know the
 * initials (party-screen.tsx). Undefined for a document not asked by a question. */
/**
 * Who asked for what a document's row says under it, as `org` reads it: customs' question (questionByWords), or the
 * party that sent the document back for correction ("Al-Waha Customs Clearance asked for the correction: …"). A bank's
 * return names the bank in its reason, and Sila's own checks say what failed. The lead leaves the reason to the row
 * (D447), so the row says who asked (the live suite "defects", release run 348; D457).
 */
export function askedByWords(st: Pick<State, "orgs" | "people">, s: Shipment, it: ChecklistItem, org: string): Bi | undefined {
  const q = questionByWords(st, s, it);
  if (q || !sentBack(it) || !sentBackBy(it) || refusingBank(it)) return q;
  const o = st.people[sentBackBy(it)!]?.org, n = o ? st.orgs[o]?.short : undefined;
  return !o ? undefined : o === org ? b("You asked for the correction: ", "طلبتم التصحيح: ", "Вы запросили исправление: ") : n ? edged(fragment(msg("link.askedByWords.1", { n: { text: n } })), "", " ") : undefined;
}
export function questionByWords(st: Pick<State, "orgs">, s: Shipment, it: ChecklistItem): Bi | undefined {
  if (!fromQuestion(it)) return undefined;
  const o = st.orgs[customsQuestions(s).find((q) => q.id === rowQuestion(it))?.org ?? CUSTOMS];
  if (!o) return undefined;
  const n = govName(o);
  return edged(renderBi(msg("link.questionByWords.1", { n: { text: n } })), "", " ");
}

/** A document the supplier's forwarder sends for it (the seller contracting the carriage): who sends it, or sent it, or
 *  is correcting it (sent back: manual run 8, M123, read "Sent by" while it was out for correction). The state is the
 *  item's: the document itself may be one the seller doesn't see. */
export function forwarderSendsLine(st: Pick<State, "orgs" | "docs">, s: Shipment, it: ChecklistItem): Bi {
  const fwd = short(st, s.forwarder), d = rowDoc(st, it);
  if (sentBack(it)) return renderBi(msg("bank.callStatus.1", { who: { text: fwd } }));
  // (sent, where the seller may not open it, its view holding the row's state without the document: the declaration at
  // the first point of entry is the broker's and customs'; manual run 8, M125, read "Asked of your forwarder" for one in)
  if (!d && !toSend(it)) return renderBi(msg("row.fwdSent", { name: { text: fwd } }));
  return d ? renderBi(msg("link.forwarderSendsLine.2", { fwd: { text: fwd }, at: { date: d.at }, number: { code: d.number ? `${d.number}` : "" } }))
    : renderBi(msg("link.forwarderSendsLine.1", { fwd: { text: fwd } }));
}

/** A document this party asked another company for has come in (party-screen.tsx CameIn). */
export function cameInWords(st: Pick<State, "orgs" | "docs">, s: Shipment, it: ChecklistItem) {
  const d = rowDoc(st, it), from = short(st, it.owner), what = it.type === "OTHER" ? it.label : docOn(s, it.type);
  return {
    title: b(`${from.en} sent the ${lowerFirst(what.en)} you asked for`, `أرسل ${partAr(s, it.owner, st.orgs[it.owner]?.kind)} ${from.ar} ${what.ar} الذي طلبتموه`, `${ruOf(from)} направил(а) запрошенный вами документ: ${lowerFirstRu(ruOf(what))}`),
    received: d ? renderBi(msg("link.cameInWords.1", { at: { date: d.at } })) : undefined,
  };
}

/** A document this party asked of another company: asked, or once in, from whom and when (party-screen.tsx RequestedByYou). */
export function requestedLine(st: Pick<State, "orgs" | "docs">, it: ChecklistItem): Bi {
  const from = short(st, it.owner), d = rowDoc(st, it);
  return d ? renderBi(msg("link.requestedLine.1", { from: { text: from }, at: { date: d.at } })) : renderBi(msg("link.requestedLine.2", { from: { text: from } }));
}

/**
 * The documents released to this party by another company on the file (party-screen.tsx ReleasedToYou): the card for the
 * company they came from, what this bank asked the importer for, and each document's line.
 */
export const sentFromTitle = (st: Pick<State, "orgs">, from: string): Bi => { const n = short(st, from); return renderBi(msg("bank.callStatus.3", { who: { text: n } })); };
export const youAskedLine = (it: ChecklistItem): Bi => (rowAskedAt(it) ? renderBi(msg("link.requestedLine.4", { askedAt: { date: rowAskedAt(it) } })) : b("You asked for it", "طلبتموه", "Вы запросили его"));
export function releasedDocWords(st: Pick<State, "orgs">, s: Shipment, d: Doc, from: string, at: string) {
  // issued by another company than the one that sent it here (a supplier's pro-forma the importer sent on)
  const by = d.issuer && d.issuer !== from && st.orgs[d.issuer] ? short(st, d.issuer) : undefined;
  const when = b(fmtDate(at, "en"), fmtDate(at, "ar"), fmtDate(at, "ru"));
  return {
    // (a transport document is the carrier's: the company it was sent for is its shipper, never its issuer)
    line: by && TRANSPORT_ITEMS.includes(d.type) ? b(`${d.number ? "for" : "For"} ${by.en} · sent ${when.en}`, `عن ${partAr(s, d.issuer, st.orgs[d.issuer!]?.kind)} ${by.ar} · تاريخ الإرسال ${when.ar}`, `${d.number ? "для" : "Для"} ${ruOf(by)} · направлено ${ruOf(when)}`)
      // (dated by its issuer: the day it came here reads "sent", never as the day it was issued, as a credit's copy dated the
      // day its bank sent it did, a day after it issued it; review after batch AC, D316)
      : by && d.date ? b(`${d.number ? "issued" : "Issued"} by ${by.en} on ${fmtDate(d.date, "en")} · sent ${when.en}`, `أصدرها ${partAr(s, d.issuer, st.orgs[d.issuer!]?.kind)} ${by.ar} في ${fmtDate(d.date, "ar")} · تاريخ الإرسال ${when.ar}`, `${d.number ? "выдан" : "Выдан"} ${ruOf(by)} ${fmtDate(d.date, "ru")} · направлено ${ruOf(when)}`)
      : by ? b(`${d.number ? "issued" : "Issued"} by ${by.en} · sent ${when.en}`, `أصدرها ${partAr(s, d.issuer, st.orgs[d.issuer!]?.kind)} ${by.ar} · تاريخ الإرسال ${when.ar}`, `${d.number ? "выдан" : "Выдан"} ${ruOf(by)} · направлено ${ruOf(when)}`)
      : fragment(msg("link.releasedDocWords.2", { number: { key: d.number ? "yes" : "no" }, when: { text: when } })),
    // sent back to its sender for correction: this copy is the one being put right
    returned: s.checklist.some((i) => rowDocId(i) === d.id && sentBack(i)) ? renderBi(msg("link.releasedDocWords.1", { submittedBy: { text: short(st, d.submittedBy) } })) : undefined,
    // the credit, to its beneficiary: a copy for reference; the operative one is what its own bank advised (UCP 600, Art. 9)
    creditCopy: d.type === "LC" ? b(`Copy from ${short(st, d.submittedBy, b("the issuing bank", "البنك المصدر", "банк-эмитент")).en} for reference. The credit your bank advised is the operative one.`, `نسخة من ${short(st, d.submittedBy, b("", "البنك المصدر")).ar} للاطلاع، والاعتماد الذي أبلغكم به بنككم هو المعتمد.`, `Копия от: ${short(st, d.submittedBy, b("the issuing bank", "البنك المصدر", "банк-эмитент")).ru ?? short(st, d.submittedBy, b("the issuing bank", "البنك المصدر", "банк-эмитент")).en} — для сведения. Действует аккредитив, авизованный вашим банком.`) : undefined,
  };
}

/** The ship and arrival dates as the file has them, beside the form that moves them (party-screen.tsx DatesUpdate): a
 * day passed reads as done, as the header says it. `today`: the Kuwait day. */
/** What the dates card says under its title: that the new dates were saved. The dates themselves are in its fields and in
 * the shipment's header above it (the agent's page said "Arrived 11 Nov 2026" three times, run L6 on Test, D453). */
export const datesNowWords = (saved: boolean): Bi | undefined => saved ? b("Saved. Everyone on the file is told.", "حُفظت، وأُبلغ كل من على الملف.", "Сохранено. Все участники досье уведомлены.") : undefined;

/** The originals on paper this party sends (party-screen.tsx OriginalsCard): to whom, and how they went or go. */
export function originalsCardWords(st: Pick<State, "orgs" | "docs" | "bankSets">, s: Shipment, org: string) {
  // surrendered at origin and released by telex: the shipper's card says so, with the carrier's reference, where it had
  // simply gone (B4, 8 November)
  if (telexRelease(s) && org === s.exporter) return { telex: true as const, title: b("The original bills of lading", "أصول سندات الشحن", "Оригиналы коносаментов"),
    sent: b(`Surrendered at origin and released by telex${refIn(originalsRecord(s)?.ref)}. ${upperFirst(agentOf(st, s).en)} releases the goods without them.`, `سُلّمت في بلد الشحن وأُفرج عنها برقياً${refIn(originalsRecord(s)?.ref)}، ويسلّم ${agentOf(st, s).ar} البضاعة دونها.`, `Сданы в пункте отправления и освобождены телексом${refIn(originalsRecord(s)?.ref)}. ${upperFirst(ruOf(agentOf(st, s)))} выдает товары без них.`),
    how: b("", "") };
  const owed = originalsFor(st, s, org);
  if (!owed || owed.from !== org || owed.how === "bank") return undefined;
  const sent = originalsSentBy(s, org), what = originalsWhat(s, sent ? sentSet(sent, owed) : owed), to = short(st, owed.to);
  return {
    title: renderBi(msg("link.originalsCardWords.1", { to: { text: to } })),
    // (what went and how, never "Sent (ref) on day" alone: under the CMR's own row saying it was sent that day with that
    // number, the page took it for said and left the card a bare heading; manual run 6, M92)
    sent: sent ? b(`${upperFirst(what.en)} ${owed.how === "truck" ? "went with the truck" : `sent${sent.courier ? ` by ${sent.courier}` : " by courier"}`}${refIn(sent.ref)} on ${fmtDate(sent.at, "en")}.`,
      `${what.ar} ${owed.how === "truck" ? "أُرسلت مع الشاحنة" : `أُرسلت${sent.courier ? ` عبر ${sent.courier}` : " بالبريد السريع"}`}${refIn(sent.ref)} في ${fmtDate(sent.at, "ar")}.`, `${upperFirst(ruOf(what))}: ${owed.how === "truck" ? "следовали с грузовиком" : `направлены${sent.courier ? ` через ${sent.courier}` : " курьером"}`}${refIn(sent.ref)} ${fmtDate(sent.at, "ru")}.`) : undefined,
    how: b(`${upperFirst(what.en)}${owed.how === "truck" ? ", with the truck." : ", by courier."}`, `${what.ar}${owed.how === "truck" ? "، مع الشاحنة." : "، بالبريد السريع."}`, `${upperFirst(ruOf(what))}${owed.how === "truck" ? ", с грузовиком." : ", курьером."}`),
    // a paper bill surrendered at origin instead, at the office of whoever issued it: under a forwarder's house bill the
    // forwarder's, which releases it to its own agent at the port (run I, 10 November: "the carrier's office")
    ...(underHouseBill(st, s)
      ? { surrender: b("Or surrender them at the forwarder's office at origin.", "أو سلّموها في مكتب وكيل الشحن في بلد الشحن.", "Или сдайте их в офисе экспедитора в пункте отправления."), releaseRef: b("Forwarder's release reference (optional)", "مرجع إفراج وكيل الشحن (اختياري)", "Номер релиза экспедитора (необязательно)") }
      : { surrender: b("Or surrender them at the carrier's office at origin.", "أو سلّموها في مكتب الناقل في بلد الشحن.", "Или сдайте их в офисе перевозчика в пункте отправления."), releaseRef: b("Carrier's release reference (optional)", "مرجع إفراج الناقل (اختياري)", "Номер релиза перевозчика (необязательно)") }),
  };
}

/** A bill drafted in Sila: always an eBL (actions.ts draftBl, upload_only otherwise), named so wherever its draft is. */
export const DRAFT_EBL: Bi = b("The draft eBL", "مسودة سند الشحن الإلكتروني", "Проект электронного коносамента");

/** The shipper checks the draft eBL (party-screen.tsx DraftCheck): what to check, and where the draft's packages or
 * gross weight differ from what the shipper's own packing list and invoice state (from whom the lead says). */
export function draftCheckWords(st: State, s: Shipment, org: string) {
  const f = draftBill(s);
  if (!f) return undefined;
  const bill = { packages: f.goods.reduce((n, g) => n + (g.packages || 0), 0), grossKg: f.goods.reduce((n, g) => n + (g.grossKg || 0), 0) };
  const own = (["PL", "INV"] as const).map((t) => docOf(st, s, t)).filter((d): d is NonNullable<typeof d> => !!d && (d.addedFor ?? d.submittedBy) === org);
  const sum = (d: (typeof own)[number], k: "packages" | "grossKg") => d[k] || (d.lines ?? []).reduce((n, l) => n + (l[k] || 0), 0);
  const n = (x: number) => x.toLocaleString("en-GB");
  return {
    // (the draft itself, under the lead that says to check it and from whom: a bill drafted in Sila is always an eBL, D473)
    title: DRAFT_EBL,
    sub: b("Check the names, the goods, the weights and the marks before it's issued.", "راجعوا الأسماء والبضاعة والأوزان والعلامات قبل إصداره.", "Проверьте наименования, товары, вес и маркировку до выдачи."),
    // (one sentence: the draft's figures once, then what the shipper's own documents state; each said apart ended on the
    // same "The draft states …", D478)
    differs: (() => {
      const off = (d: (typeof own)[number]) => (["packages", "grossKg"] as const).filter((k) => sum(d, k) > 0 && bill[k] > 0 && Math.abs(sum(d, k) - bill[k]) > (k === "grossKg" ? 0.5 : 0));
      const docs = own.map((d) => ({ d, ks: off(d) })).filter((x) => x.ks.length);
      if (!docs.length) return [];
      const ks = (["packages", "grossKg"] as const).filter((k) => docs.some((x) => x.ks.includes(k)));
      const en = (k: "packages" | "grossKg", v: number) => (k === "packages" ? `${n(v)} packages` : `${n(v)} kg gross`);
      const ar = (k: "packages" | "grossKg", v: number) => (k === "packages" ? `عدد الطرود ${n(v)}` : `الوزن الإجمالي ${n(v)} كغ`);
      const figures = (f: (k: "packages" | "grossKg") => number, kinds: readonly ("packages" | "grossKg")[]) => listBi(kinds.map((k) => b(en(k, f(k)), ar(k, f(k)))));
      const theirs = listBi(docs.map((x, i) => {
        const said = figures((k) => sum(x.d, k), x.ks);
        return fragment(msg("link.draftCheckWords.3", { i: { key: i ? "yes" : "no" }, type: { docType: x.d.type, short: true }, number: { code: `${x.d.number}` }, said: { text: said } }), { st, s });
      }));
      const draft = figures((k) => bill[k], ks);
      return [renderBi(msg("link.draftCheckWords.1", { draft: { text: draft }, theirs: { text: theirs } }))];
    })(),
  };
}

/** An eBL's packages and gross weight, as its particulars list them. */
export const packagesWeight = (d: Pick<Doc, "packages" | "grossKg">): Bi => b(
  // (the count grouped as the weight beside it, and as the eBL itself prints it: it read "1520 packages · 38,456 kg";
  // audit of 15 November)
  [d.packages !== undefined ? `${d.packages.toLocaleString("en-GB")} packages` : "", d.grossKg !== undefined ? `${d.grossKg.toLocaleString("en-GB")} kg` : ""].filter(Boolean).join(" · "),
  [d.packages !== undefined ? `${d.packages.toLocaleString("en-GB")} طرد` : "", d.grossKg !== undefined ? `${d.grossKg.toLocaleString("en-GB")} كغ` : ""].filter(Boolean).join(" · "),
  [d.packages !== undefined ? `${d.packages.toLocaleString("ru-RU")} грузовых мест` : "", d.grossKg !== undefined ? `${d.grossKg.toLocaleString("ru-RU")} кг` : ""].filter(Boolean).join(" · "));

/** A company that claimed its account from a link: where Sila sent the link to set its password. */
export const claimedWords = (org: Pick<Org, "email">): Bi => renderBi(msg("link.draftCheckWords.2", { email: { code: `${org.email}` } }));

/** The question that offers a party to hand its documents to another company (hand-over.tsx): the supplier's usually
 * go through its forwarder, a further supplier's too (D250); a forwarder's or carrier's through its agent. The carrier's
 * agent on the file, when it isn't the forwarder too, is that agent: no example (run C, D348). */
export const handOverAskWords = (s: Shipment, org: string): Bi => org === s.exporter || !!s.suppliers?.includes(org)
  ? b("Does another company send your documents for you, such as your forwarder?", "هل ترسل شركة أخرى مستنداتكم نيابة عنكم، كوكيل الشحن؟", "Направляет ли ваши документы за вас другая компания, например экспедитор?")
  : org === s.agent && org !== s.forwarder ? b("Does another company send your documents for you?", "هل ترسل شركة أخرى مستنداتكم نيابة عنكم؟", "Направляет ли ваши документы за вас другая компания?")
  : b("Does another company send your documents for you, such as your agent?", "هل ترسل شركة أخرى مستنداتكم نيابة عنكم، كوكيلكم؟", "Направляет ли ваши документы за вас другая компания, например ваш агент?");

/** A person at another company, gone from it, in a conversation with them (messages.tsx): what was written stays, and one
 * writes to someone else there. */
export function leftWords(person: Bi, org: Bi) {
  return { note: fragment(msg("link.leftWords.1", { person: { text: person }, v: { text: org } })) };
}

/**
 * Who issues the file's bill, as the supplier is asked who sends it (party-screen.tsx WhoSends): the shipping line on a
 * liner's bill; on a charter party bill for bulk, the vessel's master or owners, through their agent at the port of
 * loading (UCP 600 Art. 22: signed by the master, the owner or the charterer, or their agent).
 */
export function issuerWords(s: Pick<Shipment, "bulk">) {
  const words = s.bulk
    ? { who: b("The owners or their agent", "ملاك السفينة أو وكيلهم", "Судовладельцы или их агент"), list: b("Owners or their agent", "ملاك السفينة أو وكيلهم", "Судовладельцы или их агент"), other: b("Others", "آخرون", "Другие"), name: b("Company name", "اسم الشركة", "Наименование компании") }
    : { who: b("The shipping line", "الخط الملاحي", "Судоходная линия"), list: b("Shipping line", "الخط الملاحي", "Судоходная линия"), other: b("Another line", "خط آخر", "Другая линия"), name: b("Line's name", "اسم الخط", "Название линии") };
  // (the button names whom it asks, the issuer or the supplier's forwarder: a company is never "them", run H, D379)
  const ask = (by: "line" | "forwarder", ebl: boolean): Bi => {
    const to = by === "line" ? b(lowerFirst(words.who.en), words.who.ar, lowerFirst(ruOf(words.who))) : b("your forwarder", "وكيل شحنكم", "ваш экспедитор");
    return ebl ? renderBi(msg("link.issuerWords.1", { to: { text: to } })) : renderBi(msg("link.issuerWords.2", { to: { text: to } }));
  };
  return { ...words, ask };
}

/** A link closed because its party's part is done once the declaration is approved (view.ts linkLive "done"): the
 * declaration is approved, and the broker still files it in the customs system. It said "declared" ("قُدّم البيان",
 * filed) on an approved declaration not yet filed (run L9 on Test, 11 November; D462). */
export function linkDoneWords(): { title: Bi; sub: Bi } {
  return { title: b("Nothing more is needed from you", "لا شيء مطلوب منكم بعد الآن", "Больше от вас ничего не требуется"),
    // (the seller's link stays open past the approval while its credit or collection runs, and closes once the bank
    // settles: the page gave the approval as the reason there too, audit of 15 November)
    sub: b("The declaration for this shipment is approved and your part in it is finished, so this link has closed.", "اعتُمد البيان لهذه الشحنة وانتهى دوركم فيها، فأُغلق هذا الرابط.", "Декларация по этой поставке утверждена, и ваша часть работы завершена, поэтому ссылка закрыта.") };
}

/** A link its party declined, opened again (D247): it says so, and opens nothing of the file. */
export function declinedLinkWords(): { title: Bi; sub: Bi } {
  return { title: b("You declined this request", "رفضتم هذا الطلب", "Вы отклонили этот запрос"),
    sub: b("Your reason went to whoever asked you, and this link has closed. Nothing more is needed from you on this shipment.",
      "وصل سببكم إلى من طلب منكم، وأُغلق هذا الرابط. لا شيء مطلوب منكم بعد الآن لهذه الشحنة.", "Ваша причина направлена запросившему, и ссылка закрыта. Больше от вас по этой поставке ничего не требуется.") };
}

/** A link closed because the company it sent documents for took them back (actions.ts takeBack): it says so. */
export function takenBackWords(): { title: Bi; sub: Bi } {
  return { title: b("The documents were taken back", "استُعيدت المستندات", "Документы забраны"),
    sub: b("The company you sent documents for took them back and sends them itself, and this link has closed. Nothing more is needed from you on this shipment.",
      "استعادت الشركة التي كنتم ترسلون مستنداتها عنها مستنداتها وترسلها بنفسها، وأُغلق هذا الرابط. لا شيء مطلوب منكم بعد الآن لهذه الشحنة.", "Компания, за которую вы направляли документы, забрала их и направляет сама, и ссылка закрыта. Больше от вас по этой поставке ничего не требуется.") };
}

/** A party's own document it handed to another company (handOver): that company sends it for it. */
export const handedRowWords = (st: Pick<State, "orgs">, to: string): Bi => { const n = short(st, to); return fragment(msg("link.takenBackWords.1", { n: { text: n } })); };

/** A link whose request was withdrawn by whoever asked it (D244): the importer asked another bank for the credit. */
export function withdrawnWords(): { title: Bi; sub: Bi } {
  return { title: b("This request was withdrawn", "سُحب هذا الطلب", "Запрос отозван"),
    sub: b("The importer withdrew its request, and this link has closed. Nothing more is needed from you on this shipment.",
      "سحب المستورد طلبه، وأُغلق هذا الرابط. لا شيء مطلوب منكم بعد الآن لهذه الشحنة.", "Импортер отозвал свой запрос, и ссылка закрыта. Больше от вас по этой поставке ничего не требуется.") };
}

/**
 * Once the importer corrected the e-mail of a supplier not on Sila (change-email.tsx EmailLine): the order it never
 * answered went again to the new address by itself (actions.ts changeEmail), and what it is asked after the order follows
 * its acceptance, so nothing more is offered to send; undefined where the order isn't what waits.
 */
export function emailCorrectedWords(s: Shipment | undefined, org: string): Bi | undefined {
  return s && s.exporter === org && !orderOf(s) && !openedShipped(s) ? b("The order went to the new address.", "أُرسل الطلب إلى العنوان الجديد.", "Заказ направлен на новый адрес.") : undefined;
}
