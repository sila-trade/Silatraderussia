
import type { Bi } from "../i18n";
import { billHint, DOC, docOn } from "./catalog";
import { blIssueWords } from "./bl-words";
import { onePage, pageNames, pageThings, type PageBlock } from "./page";
import { eblOrderHint } from "./parties";
import { suggestKind } from "./engine";
import { eblOn } from "./env";
import { eblReady } from "./kyb";
import type { BlKind, Shipment, State } from "./types";
import { throughBanks } from "./types";
import { billAmending, billShipper, billStage, draftBill } from "./bills";

import { ruOf } from "../i18n";
const b = (en: string, ar: string, ru?: string): Bi => ({ en, ar, ru });

// The bill's page for its issuer (bl-screen.tsx Editor) as data (page.ts): what it is, where the draft stands, issuing
// it, the form and the bill as it will be issued. The page draws it and carries the forms; onePage says each thing once.

/** The forms a bill is issued in, as the issuer chooses among them: the eBL (to order, or straight where made out to its
 * consignee), the sea waybill, the paper bill; each with what it means for the goods' title. */
export function blKinds(s: Pick<Shipment, "payment" | "collection" | "sellerBank" | "bank" | "exporter">, toOrder: boolean, consignee?: string): Record<BlKind, { name: Bi; hint: Bi }> {
  const pay = s.payment;
  return {
    // (a bill made out to its consignee is a straight eBL: named so, and passed on by transfer, never by endorsement,
    // the act its holder's button names, bank-words.ts titleStepWords; manual run 4, M49)
    ebl: toOrder ? { name: b("eBL to order", "سند شحن إلكتروني لأمر", "Ордерный eBL"), hint: eblOrderHint(s, consignee) }
      : { name: b("Straight eBL", "سند شحن إلكتروني اسمي", "Именной eBL"), hint: b("Made out to the consignee it names: it passes on by transfer in Sila, never by endorsement, and only that consignee takes delivery with it.", "باسم المرسل إليه المسمّى فيه: ينتقل بالنقل في صلة لا بالتظهير، ولا يستلم البضاعة به إلا ذلك المرسل إليه.", "Выписан на названного в нем грузополучателя: переходит передачей в Sila, никогда индоссаментом, и получить по нему груз может только этот грузополучатель.") },
    swb: { name: DOC.SWB.name, hint: pay === "lc" || pay === "cad" ? billHint("swb", pay) : b("No title and no originals: the agent releases to the named consignee. For goods already paid for.", "لا ملكية ولا أصول: يسلّم الوكيل البضاعة إلى المرسل إليه المسمّى. للبضاعة المدفوعة مسبقاً.", "Без права собственности и без оригиналов: агент выдает груз названному грузополучателю. Для уже оплаченных товаров.") },
    paper: { name: b("Paper bill of lading", "سند شحن ورقي", "Бумажный коносамент"), hint: b("Printed for you to sign. The originals travel by courier or through the banks, or are surrendered at origin, tracked in the file.", "تُطبع لتوقّعها، وتنتقل الأصول بالبريد السريع أو عبر البنوك أو تُسلَّم في بلد الشحن، ويتابعها الملف.", "Печатается для вашей подписи. Оригиналы идут курьером или через банки либо сдаются в стране отправления; это отслеживается в досье.") },
  };
}

/**
 * The forms its issuer may issue a bill in, and the one the deal suggests: the form the buyer and seller agreed, when the
 * file records it; else the eBL where it and the bill's first holder can hold one, and where they can't yet (not
 * verified) a sea waybill, as goods on open account usually travel, or under a collection or a credit, paper (issued to
 * its shipper, a straight eBL too, which hands it to the consignee it names).
 */
export function blForms(st: Pick<State, "orgs">, s: Shipment & { bl: NonNullable<Shipment["bl"]> }, org: string): { offered: BlKind[]; suggested: BlKind } {
  const eblOpen = eblOn() && eblReady(st, org) && eblReady(st, billShipper(s)!);
  const kindFor = suggestKind(s, (x) => eblReady(st, x));
  return {
    suggested: s.billKind ?? (kindFor === "ebl" && !eblOpen ? (throughBanks(s) ? "paper" : "swb") : kindFor),
    offered: s.billKind ? [s.billKind] : (["ebl", "swb", "paper"] as BlKind[]).filter((k) => k !== "ebl" || eblOn()),
  };
}

/**
 * The bill's page, block by block, for its issuer. `o.early`: the issuer chose to issue before the shipper approved the
 * draft; `o.offered`, `o.suggested`: the forms it may issue in and the one the deal suggests (bl-screen.tsx works them
 * out from who can hold an eBL); `o.pay`: how the goods are paid, as the suggestion names it.
 */
export function blIssuePage(st: State, s: Shipment & { bl: NonNullable<Shipment["bl"]> }, org: string, o: { early: boolean; offered: BlKind[]; suggested: BlKind; pay?: string }): PageBlock[] {
  const bl = draftBill(s)!, bw = blIssueWords(st, s, org), amending = billAmending(s), stage = billStage(s);
  const kinds = blKinds(s, !!bl.toOrder, bl.consignee), blocked = bw.eblBlocked;
  const issuing = stage === "approved" || (stage === "checking" && o.early);
  const blocks: PageBlock[] = [
    { id: "the heading", shown: true, title: amending ? bw.amendTitle : docOn(s, "BL"), key: bl.number },
    { id: "where it stands", shown: true, line: bw.status, act: stage === "checking" || amending ? true : undefined },
    { id: "issue it", shown: issuing, title: b("Issue it", "أصدروها", "Выпустить"), act: true,
      line: s.billKind ? b("The form the buyer and seller agreed, as the file records it.", "النوع الذي اتفق عليه المشتري والبائع كما يسجّله الملف.", "Форма, согласованная покупателем и продавцом, как записано в досье.") : o.pay ? bw.suggested(o.pay, o.suggested) : undefined,
      rows: o.offered.map((k) => {
        const off = k === "ebl" && !!blocked;
        return { kind: off ? "blocked" : k === o.suggested && !s.billKind ? "suggested" : "form", key: k, heading: kinds[k].name,
          line: off ? b(`${blocked!.en}.${s.billKind ? "" : " Issue a sea waybill or paper meanwhile."}`, `${blocked!.ar}.${s.billKind ? "" : " أصدروا مستند شحن بحرياً غير قابل للتداول، أو سند شحن ورقياً، في الأثناء."}`, `${ruOf(blocked!)}.${s.billKind ? "" : " Пока выпустите морскую накладную или бумажный коносамент."}`) : kinds[k].hint };
      }) },
    // once issued, the bill is the record: the form behind it goes away
    { id: "the form", shown: !(stage === "issued" && !amending), act: true },
    { id: "the bill as issued", shown: true, title: stage === "issued" && !amending ? b("As issued", "كما صدر", "Как выпущено") : b("As it will be issued", "كما سيصدر", "Как будет выпущено") },
  ];
  return onePage(blocks, pageNames(st, s), pageThings(s));
}
