import { countOf, msg, renderBi, fragment } from "./msg";
import type { Bi } from "../i18n";
import { fmtDate } from "../format";
import { billOn } from "./catalog";
import { eblReady } from "./kyb";
import { throughBanks, type BlKind, type Shipment, type State } from "./types";
import { billAmendAsked, billAmending, billAmendText, billStage, billVersion, draftBill, eblHolderOf, eblStage, isEbl, issuedBillDoc } from "./bills";

import { ruOf } from "../i18n";
// What the carrier's screen for the bill prepared in Sila says (bl-screen.tsx): where the draft stands with the shipper,
// how it is issued, and what the eBL needs first, as functions of the file and of the issuer reading it (the owner,
// 5 November: every sentence about a file is a function in the core, the screens lay it out).

const b = (en: string, ar: string, ru?: string): Bi => ({ en, ar, ru });
const short = (st: Pick<State, "orgs">, id: string | undefined, or: Bi = b("", "")): Bi => (id && st.orgs[id]?.short) || or;

/** A bill's form by name: an eBL to order, or a straight one made out to its consignee (passed on by hand-over, never by
 * endorsement), a sea waybill, or a paper bill. */
export const blKindName = (k: BlKind, toOrder = true): Bi => (k === "ebl" ? (toOrder ? b("eBL to order", "سند شحن إلكتروني لأمر", "Ордерный eBL") : b("Straight eBL", "سند شحن إلكتروني اسمي", "Именной eBL"))
  : k === "swb" ? b("Sea waybill", "مستند الشحن البحري غير القابل للتداول", "Морская накладная") : b("Paper bill of lading", "سند شحن ورقي", "Бумажный коносамент"));

const PAID: Record<string, Bi> = {
  advance: b("paid in advance", "مدفوعة مقدماً", "оплачено авансом"), open: b("paid on open account", "تُدفع بحساب مفتوح", "оплачено по открытому счету"), cad: b("paid on a documentary collection", "تُدفع بتحصيل مستندي", "оплачено по документарному инкассо"),
  lc: b("paid by letter of credit", "تُدفع باعتماد مستندي", "оплачено аккредитивом"), ncv: b("of no commercial value", "بدون قيمة تجارية", "без коммерческой ценности"),
};

/** The issuer's screen for the bill before its form is started (no bill on the file yet): its title. */
export function blStartWords(st: Pick<State, "orgs">, s: Shipment): Bi {
  const seller = short(st, s.exporter);
  return renderBi(msg("blWords.blStartWords.1", { billOn: { text: billOn(s) }, seller: { text: seller } }));
}

/** The issuer's screen for the bill once its form is started: where the draft stands, and its acts. */
export function blIssueWords(st: Pick<State, "orgs" | "docs">, s: Shipment & { bl: NonNullable<Shipment["bl"]> }, org: string) {
  const bl = draftBill(s)!, shipper = short(st, bl.shipper), stage = billStage(s);
  // (its first holder: the shipper it is issued to, a straight eBL's too)
  const holder = bl.shipper;
  const amending = billAmending(s);
  // (who asked for the amendment: the eBL's holder now, by name)
  const issued = issuedBillDoc(st, s), holderNow = isEbl(issued) ? short(st, eblHolderOf(issued)) : undefined;
  const asker = issued ? st.orgs[eblHolderOf(issued) ?? ""]?.short : undefined;
  const lastNote = bl.notes[bl.notes.length - 1];
  const issuedAs = { ebl: bl.toOrder ? "as an eBL to order" : "as a straight eBL", swb: "as a sea waybill", paper: "on paper" }[bl.kind ?? "ebl"];
  return {
    // the eBL passes only between verified companies: its issuer, and the shipper it is issued to
    eblBlocked: !eblReady(st, org) ? b("Sila is still verifying your company", "ما زالت صلة تتحقق من شركتكم", "Sila еще проверяет вашу компанию")
      : holder && !eblReady(st, holder) ? fragment(msg("blWords.blIssueWords.1", { holder: { text: short(st, holder) } })) : undefined,
    status: stage === "checking" ? renderBi(msg("blWords.blIssueWords.2", { shipper: { text: shipper } }))
      : stage === "changes" ? fragment(msg("blWords.blIssueWords.3", { shipper: { text: shipper }, text: { code: `${lastNote?.text ?? ""}` }, lastNote: { key: lastNote ? "yes" : "no" } }))
      : stage === "approved" ? fragment(msg("blWords.blIssueWords.4", { shipper: { text: shipper } }))
      : stage === "issued" ? b(`Issued ${issuedAs} on ${fmtDate(issued?.at ?? "", "en")}.${holderNow ? (eblStage(issued) === "surrendered" ? ` Surrendered to ${holderNow.en} for delivery.` : ` Held by ${holderNow.en}.`) : ""}`,
        `صدر ${blKindName(bl.kind ?? "ebl", bl.toOrder).ar} في ${fmtDate(issued?.at ?? "", "ar")}.${holderNow ? (eblStage(issued) === "surrendered" ? ` وسُلّم إلى ${holderNow.ar} لاستلام البضاعة.` : ` وهو لدى ${holderNow.ar}.`) : ""}`, `Выпущен ${issuedAs} ${fmtDate(issued?.at ?? "", "ru")}.${holderNow ? (eblStage(issued) === "surrendered" ? ` Сдан ${ruOf(holderNow)} для выдачи груза.` : ` Держатель: ${ruOf(holderNow)}.`) : ""}`)
      : amending ? b(`${asker?.en ?? "The holder"} asked for this change${billAmendAsked(s) ? `: "${billAmendText(s)!.replace(/[.\s]+$/, "")}."` : "."} Make it below and reissue the eBL as version ${billVersion(s) + 1}, or decline it and say why.`, `طلب ${asker?.ar ?? "الحامل"} هذا التعديل${billAmendAsked(s) ? `: «${billAmendText(s)!.replace(/[.\s]+$/, "")}».` : "."} أجروه أدناه وأعيدوا إصدار السند بالإصدار ${billVersion(s) + 1}، أو اعتذروا عنه مع ذكر السبب.`, `${asker ? ruOf(asker) : "Держатель"} запросил(а) это изменение${billAmendAsked(s) ? `: «${billAmendText(s)!.replace(/[.\s]+$/, "")}».` : "."} Внесите его ниже и выпустите eBL повторно как версию ${billVersion(s) + 1} или откажите, указав причину.`)
      : b(`Draft${bl.source === "pdf" ? ", read from your PDF" : ""}. Check it, add the vessel, containers and seals, then send it to ${shipper.en} to check.`, `مسودة${bl.source === "pdf" ? " مقروءة من ملفكم" : ""}. راجعوها وأضيفوا السفينة والحاويات والأختام ثم أرسلوها إلى ${shipper.ar} للمراجعة.`, `Проект${bl.source === "pdf" ? ", считанный из вашего PDF" : ""}. Проверьте его, добавьте судно, контейнеры и пломбы, затем отправьте ${ruOf(shipper)} на проверку.`),
    amendTitle: renderBi(msg("blWords.blIssueWords.5", { billOn: { text: billOn(s) } })),
    early: renderBi(msg("blWords.blIssueWords.6", { shipper: { text: shipper } })),
    // the form the deal suggests, when the file doesn't record one agreed
    suggested: (pay: string | undefined, kind: BlKind) => (pay && PAID[pay] ? b(`Suggested for goods ${PAID[pay].en}: ${blKindName(kind, bl.toOrder).en}.`, `المقترح لبضاعة ${PAID[pay].ar}: ${blKindName(kind, bl.toOrder).ar}.`, `Рекомендуется для товаров (${ruOf(PAID[pay])}): ${ruOf(blKindName(kind, bl.toOrder))}.`) : undefined),
    // the day the goods actually went on board: the bill is issued once they are (UCP 600 Art. 20(a)(ii))
    onBoard: (day: string) => renderBi(msg("blWords.blIssueWords.7", { day: { date: day } })),
    reissue: renderBi(msg("blWords.blIssueWords.8", { version: { code: `${billVersion(s) + 1}` } })),
    send: renderBi(msg("blWords.blIssueWords.9", { shipper: { text: shipper } })),
    signTitle: (kind: BlKind) => (amending ? renderBi(msg("blWords.blIssueWords.10", { number: { code: `${bl.number}` }, version: { code: `${billVersion(s) + 1}` } })) : renderBi(msg("blWords.blIssueWords.11", { number: { code: `${bl.number}` }, toOrder: { text: blKindName(kind, bl.toOrder) } }))),
    notApproved: renderBi(msg("blWords.blIssueWords.12", { shipper: { text: shipper } })),
  };
}

// The bill as the carrier drafts and shows it (bill.tsx): its version, totals, originals and the clause it carries.
const COUNT = { en: ["One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine"], ar: ["واحد", "اثنان", "ثلاثة", "أربعة", "خمسة", "ستة", "سبعة", "ثمانية", "تسعة"],
  ru: ["Один", "Два", "Три", "Четыре", "Пять", "Шесть", "Семь", "Восемь", "Девять"] };
/** A bill's version, past the first. */
export const billVersionWords = (v: number): Bi => renderBi(msg("notice.issueBl.2", { version: { code: `${v}` } }));
/** The packages the bill covers, in total (the figure as the bill prints it). */
export const packagesWords = (n: number): Bi => countOf("package", n);
/** The originals of a paper bill, in words and figures as bills state them ("Three (3)"). */
export const originalsWords = (n: number): Bi => b(`${COUNT.en[n - 1] ?? n} (${n})`, `${COUNT.ar[n - 1] ?? n} (${n})`, `${COUNT.ru[n - 1] ?? n} (${n})`);
/** The clause an eBL carries: issued in Sila under its rulebook, not valid on paper unless the carrier switches it. */
export const eblClauseWords = (version: string): Bi => renderBi(msg("blWords.eblClauseWords.1", { version: { code: `${version}` } }));
/** A bill made out to the shipper's order (its short name). */
export const shipperOrderWords = (shipper: Bi): Bi => renderBi(msg("blWords.shipperOrderWords.1", { shipper: { text: shipper } }));
/**
 * How a bill to the shipper's own order reaches the importer: endorsed by the shipper, through the banks where the file
 * is paid through them (types.ts throughBanks), else directly (manual run E7, file D: an open-account eBL to the
 * shipper's order read "through the banks").
 */
export const shipperOrderPath = (s: Pick<Shipment, "payment">): Bi =>
  renderBi(msg(throughBanks(s) ? "blWords.shipperOrderPath.1" : "blWords.shipperOrderPath.2"));
/** Freight as the terms set it: prepaid where the seller pays the carriage, else as the terms say. */
export const freightByTermsWords = (incoterm: string, sellerPays: boolean): Bi => sellerPays
  ? renderBi(msg("blWords.freightByTermsWords.1", { incoterm: { code: `${incoterm}` } }))
  : renderBi(msg("blWords.freightByTermsWords.2", { incoterm: { code: `${incoterm}` } }));
