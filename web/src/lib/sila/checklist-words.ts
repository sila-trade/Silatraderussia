import { msg, renderBi, fragment } from "./msg";
import { type Bi, arFem, listBi, upperFirst, listIn, ruOf } from "../i18n";
import { fmtDate } from "../format";
import { docOn, readField, isBill } from "./catalog";
import { agentOf, isOpen, underHouseBill } from "./engine";
import { laterWords } from "./item-words";
import { bodyShort, type BodyId } from "./law";
import { partAr } from "./parties";
import { partyLabel } from "./plan";
import { clearanceOpen, isLive, releaseTargets, type Actor } from "./policy";
import { agencyOf } from "./process";
import { seesDoc } from "./view";
import type { ChecklistItem, Shipment, State } from "./types";
import { billAmending, billInDraft, billStage, eblHolderOf, eblOf, eblStage } from "./bills";
import { addedPoint, brokerAskOpen, brokerRequest, isRequested, keptByImporter, rowDoc, sentBack } from "./rows";
import { brokerAskedOn, brokerAwaited, clearanceParty } from "./stage";

// What the file's checklist says (checklist.tsx), as functions of the file and of who reads it: the screen lays these out
// and composes none of its own (the owner, 5 November). The walks call them at every step and hold them to what the file
// says (server/test/journeys.test.ts).

const b = (en: string, ar: string, ru?: string): Bi => ({ en, ar, ru });
const short = (st: Pick<State, "orgs">, id: string | undefined, or: Bi = b("", "")): Bi => (id && st.orgs[id]?.short) || or;

/**
 * Where the broker's appointment stands for the file: the broker to choose, invited, on Sila with its appointment to
 * sign, asked, or in (the file is the broker's, under the appointment in force: one signature covers every shipment the
 * importer gives it, the owner, 7 November).
 */
export type AppointStage = "choose" | "invited" | "sign" | "asked" | "in";
export function appointStage(st: Pick<State, "orgs" | "mandates">, s: Shipment): AppointStage {
  if (s.broker) return "in";
  const br = brokerAwaited(s);
  if (!br) return "choose";
  if (brokerAskedOn(s) || st.mandates.some((m) => m.importer === s.importer && m.broker === br && m.state === "requested")) return "asked";
  return st.orgs[br]?.member ? "sign" : "invited";
}

/** The parties a document on the file reaches besides the importer (the importer sends each on: docs/adr/0014). */
export const seenByOrgs = (st: State, s: Shipment, a: Actor, doc: string) => releaseTargets(st, a, s).filter((o) => seesDoc(st, s, o, doc));

/**
 * A row of the checklist, under the document's name: who asked for it, where it stands (in, being corrected, the broker's
 * appointment at its stage, or when it can be sent), the eBL's title, who sees it, and where the bill prepared in Sila is.
 * `later`: not for now (item-words.ts notYet); `surrender`: the eBL the delivery order is issued against.
 */
export function checklistRowWords(st: State, s: Shipment, it: ChecklistItem, a: Actor, { later, surrender }: { later?: boolean; surrender?: string } = {}) {
  const org = a.org, doc = rowDoc(st, it), isImporter = org === s.importer;
  const importer = short(st, s.importer, b("the importer", "المستورد", "импортер")), awaited = short(st, brokerAwaited(s), b("the broker", "المخلّص", "таможенный представитель"));
  const arranger = short(st, clearanceParty(s), b("the party arranging the clearance", "الجهة التي تتولى التخليص", "сторона, организующая оформление"));
  // the broker's appointment is signed in Sila, never uploaded: where it stands, and the importer's step on it
  const stage = it.type === "MANDATE" && isOpen(it) ? appointStage(st, s) : undefined;
  const signedOn = stage === "asked" ? st.mandates.find((m) => m.importer === s.importer && m.broker === brokerAwaited(s) && m.state === "requested")?.from : undefined;
  // (the appointment's copy on the file is dated as the appointment was signed)
  // (the Arabic verb agrees with the document's name, as in its notices, D80: "قُدّمت" under "الفاتورة التجارية"; the
  // row read "قُدّم" for every document, audit of 15 November)
  const status = doc && !isOpen(it) ? b(`${it.type === "MANDATE" ? "Signed" : "Submitted"} ${fmtDate(it.type === "MANDATE" ? doc.date : doc.at, "en")}`, `${it.type === "MANDATE" ? "وُقّع" : arFem(docOn(s, it.type).ar) ? "قُدّمت" : "قُدّم"} ${fmtDate(it.type === "MANDATE" ? doc.date : doc.at, "ar")}`, `${it.type === "MANDATE" ? "Подписано" : "Представлено"} ${fmtDate(it.type === "MANDATE" ? doc.date : doc.at, "ru")}`)
    // with the importer, not sent on yet: a party it isn't sent to sees only that its sender is correcting it
    : keptByImporter(it) ? (sentBack(it) ? b("Being corrected by its sender", "يصحّحه مرسله", "Исправляется отправителем") : undefined)
    // (left to another party until it names the brokerage: the importer may still choose one itself)
    : stage === "choose" && clearanceOpen(s) ? (org === clearanceParty(s) ? b("Name the customs broker for this shipment", "سمّوا المخلّص الجمركي لهذه الشحنة", "Назначьте таможенного представителя для этой поставки")
      : isImporter ? renderBi(msg("checklist.checklistRowWords.1", { arranger: { text: arranger } }))
      : renderBi(msg("checklist.checklistRowWords.2", { arranger: { text: arranger } })))
    : stage === "choose" ? (isImporter ? b("Your appointment of the broker you choose covers it", "يغطّيه تفويضكم للمخلّص الذي تختارونه", "Ее покрывает ваше назначение выбранного вами таможенного представителя") : renderBi(msg("checklist.checklistRowWords.3", { importer: { text: importer } })))
    : stage === "invited" ? renderBi(msg("checklist.checklistRowWords.4", { awaited: { text: awaited } }))
    : stage === "sign" ? (isImporter ? fragment(msg("checklist.checklistRowWords.5", { awaited: { text: awaited } })) : renderBi(msg("checklist.checklistRowWords.6", { importer: { text: importer } })))
    : stage === "asked" ? fragment(msg("checklist.checklistRowWords.7", { signedOn: { date: signedOn }, awaited: { text: awaited } }))
    : later ? laterWords(it, s, st) : undefined;
  const e = eblOf(doc), eStage = eblStage(doc), held = eblHolderOf(doc), holder = e ? (held === org ? undefined : short(st, held)) : undefined, platform = e?.dcsa?.to?.platform;
  const ebl = !e ? undefined : eStage === "active" ? b(`eBL · title held by ${holder ? holder.en : "you"}`, `سند شحن إلكتروني · الملكية ${holder ? `لدى ${holder.ar}` : "لديكم"}`, `eBL · право собственности у ${holder ? ruOf(holder) : "вас"}`)
    : eStage === "surrendered" ? b("eBL · surrendered for delivery", "سند شحن إلكتروني · سُلّم لاستلام البضاعة", "eBL · сдан для выдачи груза")
    : eStage === "transferring" ? b(`eBL · on its way to ${platform ?? "another platform"}`, `سند شحن إلكتروني · في طريقه إلى ${platform ?? "منصة أخرى"}`, `eBL · направляется на ${platform ?? "другую платформу"}`)
    : eStage === "elsewhere" ? b(`eBL · held on ${platform ?? "another platform"}`, `سند شحن إلكتروني · على ${platform ?? "منصة أخرى"}`, `eBL · хранится на ${platform ?? "другой платформе"}`)
    : b("eBL · switched to paper", "سند شحن إلكتروني · حُوّل إلى سند ورقي", "eBL · переведен на бумажный носитель");
  // who else sees it: the importer sends each document on to the parties, while the file is live (a finished or
  // cancelled file sends nothing on, and its documents say nothing of it)
  const seen = doc && isImporter && !isOpen(it) && isLive(s) ? seenByOrgs(st, s, a, doc.id).map((o) => partyLabel(st, s, o)) : undefined;
  // the bill prepared in Sila, where it stands: drafted, with the shipper, approved, or being amended by its issuer
  const bl = isBill(it.type) ? billInDraft(s) : undefined;
  const who = (id: string) => (id === org ? b("you", "أنتم", "вы") : short(st, id));
  const owner = short(st, it.owner);
  return {
    requested: isRequested(it) && it.asker ? (it.asker === org ? b("Requested by you", "طلبتموه", "Запрошено вами") : renderBi(msg("checklist.checklistRowWords.8", { asker: { text: partyLabel(st, s, it.asker) } }))) : undefined,
    // while the agencies aren't on Sila, customs gets the goods' own documents: the agency each is for
    requiredBy: agencyOf(it) ? b(`Required by ${agencyOf(it)!.en}`, `الجهة المختصة: ${agencyOf(it)!.ar}`, `Требует ${ruOf(agencyOf(it)!)}`) : undefined,
    status,
    ebl,
    seenBy: seen ? (seen.length ? b(`Seen by ${listIn(seen.map((x) => x.en), "en")}`, `يطّلع عليه ${listIn(seen.map((x) => x.ar), "ar")}`, `Просмотрено: ${listIn(seen.map((x) => ruOf(x)), "ru")}`) : b("Not sent on yet", "لم يُرسل بعد", "Еще не передано дальше")) : undefined,
    draft: !bl ? undefined : billAmending(s) ? renderBi(msg("checklist.checklistRowWords.9", { issuer: { text: who(bl.issuer) } }))
      : billStage(s) === "checking" ? renderBi(msg("checklist.checklistRowWords.10", { shipper: { text: who(bl.shipper) } }))
      : billStage(s) === "changes" ? renderBi(msg("checklist.checklistRowWords.11", { shipper: { text: who(bl.shipper) } }))
      : billStage(s) === "approved" ? b(`Draft approved. ${upperFirst(who(bl.issuer).en)} issues it next`, `اعتُمدت المسودة ويصدره ${who(bl.issuer).ar} تالياً`, `Проект одобрен. Далее его выпускает ${ruOf(who(bl.issuer))}`)
      : renderBi(msg("checklist.checklistRowWords.12", { issuer: { text: who(bl.issuer) } })),
    surrender: surrender && isOpen(it) ? b(`${owner.en} issues it into the file once you surrender the eBL and its charges are paid.`, `يصدره ${partAr(s, it.owner, st.orgs[it.owner]?.kind)} ${owner.ar} في الملف بعد تسليمكم سند الشحن الإلكتروني ودفع رسومها.`, `${ruOf(owner)} выпустит его в досье после того, как вы сдадите eBL и будут оплачены сборы.`) : undefined,
  };
}

/** The checklist's head: how many are in, what waits for the reader, and what is with the importer, not sent on yet. */
export function checklistHeadWords(st: Pick<State, "orgs">, s: Shipment, { in: n, open, toConfirm, mineNow, answering = 0 }: { in: number; open: number; toConfirm: number; mineNow: number; answering?: number }) {
  const importer = short(st, s.importer, b("the importer", "المستورد", "импортер"));
  // (the documents to send, and those the broker asked about that wait on the importer's answer: checklist-card.ts)
  const sends = mineNow - answering;
  return {
    count: open ? fragment(msg("checklist.checklistHeadWords.1", { n: { code: `${n}` }, length: { code: `${s.checklist.length}` } })) : b("All in", "كلها مقدّمة", "Все получены"),
    toConfirm: fragment(msg("checklist.checklistHeadWords.2", { toConfirm: { code: `${toConfirm}` } })),
    mineNow: listBi([...(sends ? [fragment(msg("checklist.checklistHeadWords.3", { mineNow: { code: `${sends}` } }))] : []),
      ...(answering ? [fragment(msg("checklist.checklistHeadWords.5", { n: { code: `${answering}` } }))] : [])]),
    withImporter: renderBi(msg("bills.originalsWhere.2", { bank: { text: importer } })),
  };
}

/** Asking the party that issues a document for it (a document customs asked for again, or one to add to the list). */
export const askForWords = (st: Pick<State, "orgs">, by: string | undefined): Bi => { const n = short(st, by, b("the supplier", "المورد", "поставщик")); return b(`Ask ${n.en} for it`, `اطلبوه من ${by && st.orgs[by] ? n.ar : "المورد"}`, `Запросить у ${ruOf(n)}`); };
/** Asking each company a document good to add would come from (several suppliers, each for its own goods). */
export const askEachForWords = (st: Pick<State, "orgs">, by: string[]): Bi => {
  if (by.length < 2) return askForWords(st, by[0]);
  const names = listBi(by.map((o) => short(st, o, b("the supplier", "المورد", "поставщик"))));
  return renderBi(msg("checklist.askEachForWords.1", { names: { text: names } }));
};
/** Taking an invoice not sent yet off the file. */
export const dropInvoiceWords = (n: string | number): Bi => renderBi(msg("checklist.dropInvoiceWords.1", { n: { code: `${n}` } }));
/** Sharing a document received on the file with another company on it. */
export const shareTitle = (label: Bi): Bi => renderBi(msg("checklist.shareTitle.1", { v: { text: label, noun: true } }));

/** A document its body may lift for these goods, and the body's decisions recorded on the file: who, when, the reference. */
// (the button asks, as the body's decision is the importer's to record: "Rosselkhoznadzor exempted these goods from it" under a
// document still asked read as if it already had, 9 November)
export const exemptWords = (body: BodyId) => { const n = bodyShort(body); return { button: renderBi(msg("checklist.exemptWords.1", { n: { text: n } })), ref: fragment(msg("checklist.exemptWords.2", { n: { text: n, owns: true } })) }; };
export const exemptionLine = (x: { label: Bi; body: string; on: string; ref: string }): Bi => { const n = bodyShort(x.body as BodyId); return fragment(msg("checklist.exemptionLine.1", { label: { text: x.label }, n: { text: n }, on: { date: x.on }, ref: { code: `${x.ref}` } })); };

/** A field Sila read with low confidence: whom it waits on, and to the company that uploaded it, what it read. Only the
 * sender confirms or corrects it (research/21_AI_SCOPE.md). */
export function readToConfirmWords(st: Pick<State, "orgs" | "docs">, r: { field: string; read: string; confidence: number; doc: string }) {
  const f = readField(r.field), uploader = short(st, st.docs[r.doc]?.submittedBy);
  return {
    waiting: renderBi(msg("checklist.readToConfirmWords.1", { uploader: { text: uploader }, f: { text: f } })),
    read: renderBi(msg("checklist.readToConfirmWords.2", { f: { text: f }, read: { code: `${r.read}` }, confidence: { code: `${r.confidence}` } })),
    field: renderBi(msg("checklist.readToConfirmWords.3", { f: { text: f } })),
    itSays: renderBi(msg("lead.planOf.93", { read: { code: `${r.read}` } })),
  };
}

/** Naming the agent at arrival that issues the delivery order. */
export const nameAgentWords = (st: Pick<State, "docs" | "orgs">, s: Pick<Shipment, "mode" | "bl" | "checklist">): Bi => { const as = agentOf(st, s); return renderBi(msg("checklist.nameAgentWords.1", { as: { text: as } })); };
/** The agent picker's heading on the delivery order's row: the carrier's agent, or the forwarder's under its house bill. */
export const agentPickerWords = (st: Pick<State, "docs" | "orgs">, s: Pick<Shipment, "mode" | "bl" | "checklist">): Bi => (underHouseBill(st, s)
  ? (s.mode === "air" ? b("The forwarder's agent at the arrival airport", "وكيل الشحن في مطار الوصول", "Агент экспедитора в аэропорту прибытия") : b("The forwarder's agent at the port of discharge", "وكيل الشحن في ميناء التفريغ", "Агент экспедитора в порту выгрузки"))
  : s.mode === "air" ? b("The airline's cargo agent at the arrival airport", "وكيل الشحن لشركة الطيران في مطار الوصول", "Грузовой агент авиакомпании в аэропорту прибытия") : b("The shipping line's agent at the port of discharge", "وكيل الخط الملاحي في ميناء التفريغ", "Агент судоходной линии в порту выгрузки"));

/**
 * Under a credit, the broker's request to the importer on a document presented to the bank (policy.ts canAskImporter):
 * what its row says to the broker (asked, then how the importer answered) and to the importer (the request, and its two
 * answers' labels); and the point the importer added to the seller's correction, said to the seller.
 */
export function brokerAskWords(st: Pick<State, "orgs">, s: Shipment, it: ChecklistItem, org: string) {
  const importer = short(st, s.importer, b("the importer", "المستورد", "импортер")), broker = short(st, s.broker, b("your broker", "مخلّصكم", "ваш таможенный представитель"));
  const seller = short(st, it.owner, b("the supplier", "المورد", "поставщик")), ask = brokerRequest(it), also = addedPoint(it);
  const note = !ask ? undefined
    : org === s.broker ? (!ask.answer ? renderBi(msg("row.brokerAsk.asked", { importer: { text: importer }, reason: { text: ask.reason } }))
      : ask.answer.seller ? renderBi(msg("row.brokerAsk.seller", { importer: { text: importer }, seller: { text: seller } }))
      : renderBi(msg("row.brokerAsk.words", { importer: { text: importer }, text: { text: b(ask.answer.text ?? "", ask.answer.text ?? "") } })))
    : org === s.importer && brokerAskOpen(it) ? renderBi(msg("row.brokerAsk.toImporter", { broker: { text: broker }, reason: { text: ask.reason } }))
    : undefined;
  return {
    note,
    // the seller correcting what the bank refused: the importer's own point beside the bank's
    also: also && org === it.owner ? renderBi(msg("row.alsoAsked", { importer: { text: importer }, reason: { text: also.reason } })) : undefined,
    button: renderBi(msg("row.brokerAsk.button", { importer: { text: importer } })),
    hint: renderBi(msg("row.brokerAsk.hint", { importer: { text: importer } })),
    askSeller: renderBi(msg("row.brokerAsk.askSeller", { seller: { text: seller } })),
    answer: renderBi(msg("row.brokerAsk.answer", { broker: { text: broker } })),
  };
}
