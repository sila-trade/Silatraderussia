import type { Bi } from "../i18n";
import type { Entered } from "./actions";
import { DOC, originGroup } from "./catalog";
import { detailedInvoice, isAsk, packingKept, statesOrigin, suppliersOf } from "./engine";
import { ENTRY_UI } from "./entry-ui";
import { PERIODS } from "./periods";
import type { Shipment, State } from "./types";
import { msg, renderBi, fragment } from "./msg";
import { docIn, fromQuestion } from "./rows";

import { ruOf } from "../i18n";
// What the form for a document's fields says (components/sila/entry.tsx): a bill made out to the shipper's order, the
// producer a certificate names, the credit's presentation period and the documents it calls for, and a line's code
// against the file's, as functions of the file (the owner, 5 November: every sentence a screen shows from data is a
// function in the core, the screens lay it out).

const b = (en: string, ar: string, ru?: string): Bi => ({ en, ar, ru });

/** A transport document made out to the order of the shipper (its name). */
export const toShipperOrderWords = (shipper: Bi): Bi => renderBi(msg("entry.toShipperOrderWords.1", { shipper: { text: shipper } }));
/** A certificate of origin naming the supplier as the producer. */
export const namesProducerWords = (supplier?: Bi): Bi => b(`It names ${supplier?.en ?? "the supplier"} as the producer`, `تذكر ${supplier?.ar ?? "المورد"} منتِجاً`, `В нем производителем указан ${supplier ? ruOf(supplier) : "поставщик"}`);
/** The days a credit gives to present the documents, and UCP 600's when it doesn't say (Art. 14(c)). */
export const presentationDaysWords = (): Bi => renderBi(msg("entry.presentationDaysWords.1", { presentationDays: { code: `${PERIODS.presentationDays}` } }));
/** A line of the document, by its place, and removing it. */
export const lineNoWords = (n: number): Bi => renderBi(msg("entry.lineNoWords.1", { n: { code: `${n}` } }));
export const removeLineWords = (n: number): Bi => renderBi(msg("entry.removeLineWords.1", { n: { code: `${n}` } }));
/** The code the file declares for a line, before its sender signs another: a different one is flagged on the file. */
export const fileDeclaresWords = (code: string, name?: Bi): Bi => renderBi(msg("entry.fileDeclaresWords.1", { code: { code: `${code}` }, v: { text: name ?? { en: "", ar: "", ru: "" } }, v2: { key: name ? "yes" : "no" } }));
/** The documents a credit calls for: what the beneficiary presents after shipment, asked of it once the credit is in. */
export const callsForWords = (seller?: Bi): Bi => b(`What ${seller?.en ?? "the beneficiary"} presents to you after shipment. Sila asks for them once the credit is in.`, `ما يقدّمه ${seller?.ar ?? "المستفيد"} إليكم بعد الشحن. وتطلبها صلة بعد ورود الاعتماد.`, `Что ${seller ? ruOf(seller) : "бенефициар"} представляет вам после отгрузки. Sila запрашивает их после поступления аккредитива.`);

/** Another certificate of origin the file asks (a duty-free origin's, Rosselkhoznadzor's, the credit's), or one already sent for the
 * invoice; a party's own ask stands for none (engine.ts isAsk). */
const packingIn = (s: Shipment) => s.checklist.some((i) => i.type === "PL" && !fromQuestion(i) && docIn(i));
const otherOrigin = (s: Shipment) => s.checklist.some((i) => i.type === "COO" && !fromQuestion(i) && !isAsk(i) && (i.rule !== "O-COO-INV" || docIn(i)));

/**
 * On the commercial invoice: the certificate of origin and the packing list it can stand in for (Customs Instruction
 * 43/2024), one row each, saying whether the file will need it and what would make it unnecessary. The certificate's
 * row only where the invoice decides it (goods from outside the EAEU and the Arab states, no other certificate on the
 * file); the packing list's while none is in, whether or not the file asks for one yet: this invoice decides it (the
 * owner, 31 October). The title names the documents its rows show, and its line says the invoice stands in only for
 * those it can: a packing list a credit, a partial shipment or food keeps shows as needed, never as one the invoice
 * stands in for (manual run M10 F11).
 */
export function standsInBlock(st: Pick<State, "docs">, s: Shipment, value: Entered): { title: Bi; line?: Bi; rows: { name: Bi; needless: boolean; says: Bi }[] } | undefined {
  const origin = originGroup(s.origin.country) === "other" && !otherOrigin(s);
  const packing = !s.bulk && !packingIn(s);
  if (!origin && !packing) return undefined;
  const lines = value.lines ?? [];
  // (the sender's signature certifies what the invoice states: engine.ts statesOrigin)
  const stated = lines.length > 0 && statesOrigin(value);
  // (what the packing list would hold: each line's packages and weights, and the marks, engine.ts detailedInvoice)
  const weighed = detailedInvoice(value);
  // (why the file needs a packing list whatever the invoice gives)
  const why = value.partial ? "partial" : packingKept(st, s);
  const kept = why ? renderBi(msg("pl.needed", { why: { key: why }, credit: { docType: "LC" } })) : undefined;
  const rows = [
    ...(origin ? [{ name: DOC.COO.name, needless: stated, says: stated ? ENTRY_UI.notNeededEveryLineGives : ENTRY_UI.neededUnlessEveryLineAbove, standsIn: true }] : []),
    ...(packing ? [{
      name: DOC.PL.name, needless: !kept && weighed, standsIn: !kept,
      says: kept ? fragment(msg("notice.applyRules.2", { note: { text: kept } })) : weighed ? ENTRY_UI.notNeededEveryLineGives2 : ENTRY_UI.neededUnlessEveryLineAbove2,
    }] : []),
  ];
  const can = rows.filter((r) => r.standsIn);
  const title = rows.length > 1 ? ENTRY_UI.certificateOfOriginAndPacking : rows[0].name;
  const line = !can.length ? undefined
    : can.length === rows.length ? (rows.length > 1 ? ENTRY_UI.theInvoiceCanStandIn : ENTRY_UI.theInvoiceCanStandInForIt)
    : b(`The invoice can stand in for the ${can[0].name.en.toLowerCase()} (EAEU Customs Code, Art. 108).`, `يمكن أن تقوم الفاتورة مقام ${can[0].name.ar} (مدونة الجمارك للاتحاد، المادة 108).`, `Инвойс может заменить документ «${ruOf(can[0].name)}» (ТК ЕАЭС, ст. 108).`);
  return { title, line, rows: rows.map(({ name, needless, says }) => ({ name, needless, says })) };
}

/** The bank the invoice's money goes to, as its form labels it: the seller's own to whichever of the file's suppliers fills
 * it in (manual run M8 F77: the second supplier read "Seller's bank" on its own invoice), else the seller's. */
export const payBankLabels = (s: Pick<Shipment, "exporter" | "suppliers"> | undefined, by?: string): { bank: Bi; account: Bi } =>
  by && s && suppliersOf(s).includes(by) ? { bank: ENTRY_UI.yourBank, account: ENTRY_UI.yourAccountNumberOrIban } : { bank: ENTRY_UI.sellerSBank, account: ENTRY_UI.accountNumberOrIban };

/** The supplier a document's form speaks of as its sender's own: whichever of the file's suppliers fills it in, else the
 * file's first (a certificate naming its producer, manual run M8 F83). */
export const formSeller = (s: Pick<Shipment, "exporter" | "suppliers">, by?: string) => (by && suppliersOf(s).includes(by) ? by : s.exporter);
