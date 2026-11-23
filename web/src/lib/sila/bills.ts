import { msg, renderBi, fragment } from "./msg";
import { type Bi, lowerFirstRu, owns, ruOf } from "../i18n";
import { fmtDate } from "../format";
import { docsWithBank } from "./bank";
import { agentOf, billsOut, originalsHandedIn, paperBills } from "./engine";
import { billOn, billRow } from "./catalog";
import type { BankSet, Doc, Shipment, State } from "./types";
import { throughBanks } from "./types";

// Where the original bills of lading stand, and where the bank's shipping guarantee in their place stands: one answer
// each, that every screen, form, notice and check reads. The run of 5 November found the two told seven ways, each from
// its own reading of the file, and four of them wrong at some point (RUN-PLAN D185–D188).

const b = (en: string, ar: string, ru?: string): Bi => ({ en, ar, ru });

/**
 * Where a paper bill's originals are. Through the banks: with the seller still, on their way to the importer's bank,
 * with it, somewhere in the banks' hands when the bank works outside Sila, or released to the importer; outside them,
 * on their way to the importer by courier, or with it; handed to the shipping agent once one went in against the bank's
 * guarantee. None for a bill with no paper originals (an eBL, a sea waybill, released by telex), or documents gone back
 * to the seller or elsewhere unpaid.
 */
export type OriginalsAt = "seller" | "toBank" | "bank" | "viaBank" | "toImporter" | "importer" | "agent";
export function originalsAt(st: { bankSets?: BankSet[] }, s: Shipment): OriginalsAt | undefined {
  if (!paperBills(s)) return undefined;
  // (the delivery order is issued against an original bill handed in to the line's agent: one is there once it is in, the
  // guarantee aside; manual run M9, 13 November: "Through the banks" before, with and after the delivery order)
  if (originalsHandedIn(s)) return "agent";
  if (throughBanks(s)) {
    const w = docsWithBank(st, s);
    if (!w) return "importer";
    if (w.ended || !w.bank) return w.ended ? undefined : "viaBank";
    const sets = (st.bankSets ?? []).filter((x) => x.shipment === s.id && x.to === w.bank && !x.replacedBy && !x.declined);
    // (a bank working outside Sila: where they are is known to it, not to the file)
    if (!sets.length) return "viaBank";
    return sets.some((x) => !!x.received || !!x.acts?.length) ? "bank" : sets.some((x) => !!x.originalsSent) ? "toBank" : "seller";
  }
  return s.originals?.receivedAt ? "importer" : billsOut(s) ? "toImporter" : undefined;
}

/**
 * The courier and tracking number of the originals while they are on their way to the importer (originalsAt
 * "toImporter", their sending recorded): none once they reached it or one was handed to the shipping agent (manual run
 * 1, 15 November: the file's key facts gave the bare tracking number, kept after arrival, and its lead still said how
 * they were sent once the importer had them).
 */
export function originalsTracking(st: { bankSets?: BankSet[] }, s: Shipment): string | undefined {
  const sent = s.originalsSent;
  if (originalsAt(st, s) !== "toImporter" || !sent) return undefined;
  const ref = sent.ref ?? s.originals?.ref;
  return ref ? `${sent.courier ? `${sent.courier} ` : ""}${ref}` : undefined;
}

/** Who reads a sentence about the originals or the guarantee: by its part on the file. */
type Reader = "importer" | "bank" | "agent" | "other";
const readerOf = (s: Shipment, org: string): Reader =>
  org === s.importer ? "importer" : org === s.guarantee?.bank || (!!s.bank && org === s.bank) ? "bank" : !!s.agent && org === s.agent ? "agent" : "other";
const nameOf = (st: Pick<State, "orgs">, id: string | undefined, fallback: Bi): Bi => (id && st.orgs[id]?.short) || fallback;

/**
 * What the delivery order is collected against while a paper bill's originals are out, as `org` reads it, where no
 * shipping agent on Sila issues it into the file (plan.ts's agent step says it there): an original bill of lading endorsed
 * by the importer (guide.ts, the delivery order on a paper bill). Run L5 on Test, 11 November: once the bank released the
 * documents to the importer, its broker read "Collect it there and add it here", the importer "There is nothing for you
 * to do until then", and neither that the shipping agent wants an original the importer now held (D451).
 */
export function doAgainstWords(st: Pick<State, "orgs" | "docs"> & { bankSets?: BankSet[] }, s: Shipment, org: string, named?: string): Bi | undefined {
  const at = originalsAt(st, s), line = originalsLine(st, s, org);
  // (against the bank's shipping guarantee instead, bills.ts guaranteeLine says it)
  if (!at || !line || at === "agent" || s.guarantee) return undefined;
  const r = readerOf(s, org), collector = s.broker ?? s.importer;
  if (r === "importer" && collector !== s.importer && at === "importer") {
    // (`named`: the company the line's heading already names, said "it" here)
    const c = named === collector ? b("it", "إليه", "ему") : nameOf(st, collector, b("your broker", "مخلّصكم", "ваш таможенный представитель"));
    return named === collector ? b("Give it an original bill of lading endorsed by you: the delivery order is issued against it.", "أعطوه أصل سند شحن مظهّراً منكم، إذ يُصدَر إذن التسليم مقابله.", "Передайте ему оригинал коносамента с вашим индоссаментом: под него выпускается деливери-ордер.")
      : b(`Give ${c.en} an original bill of lading endorsed by you: the delivery order is issued against it.`, `أعطوا ${c.ar} أصل سند شحن مظهّراً منكم، إذ يُصدَر إذن التسليم مقابله.`, `Передайте ${ruOf(c)} оригинал коносамента с вашим индоссаментом: под него выпускается деливери-ордер.`);
  }
  // (who issues it is the card's own title, by the name the file gives that agent: never renamed "the shipping agent"
  // here; and the importer that endorses the bill and holds the originals is named once, hosted run n3114, D500)
  const imp = r === "importer" ? b("you", "منكم", "вами") : nameOf(st, s.importer, b("the importer", "المستورد", "импортер"));
  if (at === "importer" && r !== "importer") return renderBi(msg("bills.doAgainstWords.2", { doc: { docType: "BL" }, imp: { text: imp } }));
  return b(`It is issued against an original bill of lading endorsed by ${imp.en}, and ${line.en}.`,
    `يُصدَر مقابل أصل سند شحن مظهّر ${r === "importer" ? imp.ar : `من ${imp.ar}`}، و${line.ar}.`, `Он выпускается под оригинал коносамента с индоссаментом ${ruOf(imp)}, и ${ruOf(line)}.`);
}

/** Where the originals are, as `org` reads it: a sentence's middle ("the original bills of lading are with your bank"). */
export function originalsLine(st: Pick<State, "orgs" | "docs"> & { bankSets?: BankSet[] }, s: Shipment, org: string): Bi | undefined {
  const at = originalsAt(st, s);
  if (!at) return undefined;
  const r = readerOf(s, org), imp = nameOf(st, s.importer, b("the importer", "المستورد", "импортер"));
  // (the file's bill by its own name: a charter party bill of lading on a bulk file, never "bill of lading" alone)
  const bill = billOn(s), bills = { en: bill.en.replace(/bill of lading$/, "bills of lading") };
  // (the importer reads "your bank"; another party, the importer's bank by name where its view keeps it)
  const bank = r === "importer" ? b("your bank", "بنككم", "ваш банк") : nameOf(st, s.bank, fragment(msg("lead.planOf.89", { owns: { text: imp, owns: true } })));
  const to = r === "importer" ? b("you", "إليكم", "вам") : imp;
  const agent = nameOf(st, s.agent, agentOf(st, s));
  // (in Russian the bill by its name in quotes, the bank where they lie, and who they come to, each in a form that reads
  // whatever the name)
  const billRu = lowerFirstRu(ruOf(bill)), bankAt = r === "importer" ? "в вашем банке" : ruOf(bank).startsWith("банк ") ? `в банке ${ruOf(bank).slice(5)}` : `в ${ruOf(bank)}`;
  const toRu = r === "importer" ? "вы" : ruOf(imp);
  switch (at) {
    case "seller": return r === "bank" ? b(`the original ${bills.en} haven't been sent to you yet`, `لم تُرسل إليكم أصول ${bill.ar} بعد`, `оригиналы документа «${billRu}» вам еще не отправлены`) : b(`the original ${bills.en} haven't been sent to ${bank.en} yet`, `لم تُرسل أصول ${bill.ar} إلى ${bank.ar} بعد`, `оригиналы документа «${billRu}» еще не отправлены в ${ruOf(bank)}`);
    case "toBank": return r === "bank" ? b(`the original ${bills.en} are on their way to you`, `أصول ${bill.ar} في طريقها إليكم`, `оригиналы документа «${billRu}» направляются к вам`) : b(`the original ${bills.en} are on their way to ${bank.en}`, `أصول ${bill.ar} في طريقها إلى ${bank.ar}`, `оригиналы документа «${billRu}» направляются в ${ruOf(bank)}`);
    case "bank": return r === "bank" ? b(`the original ${bills.en} are with you`, `أصول ${bill.ar} لديكم`, `оригиналы документа «${billRu}» у вас`) : b(`the original ${bills.en} are with ${bank.en}`, `أصول ${bill.ar} لدى ${bank.ar}`, `оригиналы документа «${billRu}» ${bankAt}`);
    case "viaBank": return b(`the original ${bills.en} come through ${bank.en}`, `تأتي أصول ${bill.ar} عبر ${bank.ar}`, `оригиналы документа «${billRu}» идут через ${ruOf(bank)}`);
    // (on their way once whoever holds them records sending them; before that they are to come: the agent and the
    // importer read "on their way" while the supplier's own page still said "Send the originals", audit of 15 November)
    case "toImporter": return s.originalsSent ? b(`the original ${bills.en} are on their way to ${to.en}`, r === "importer" ? `أصول ${bill.ar} في طريقها إليكم` : `أصول ${bill.ar} في طريقها إلى ${imp.ar}`, `оригиналы документа «${billRu}» в пути: получатель — ${toRu}`)
      : b(`the original ${bills.en} come to ${to.en} by courier`, r === "importer" ? `تصلكم أصول ${bill.ar} بالبريد السريع` : `تصل أصول ${bill.ar} إلى ${imp.ar} بالبريد السريع`, `оригиналы документа «${billRu}» направляются курьером: получатель — ${toRu}`);
    case "importer": return r === "importer" ? b(`you have the original ${bills.en}`, `أصول ${bill.ar} لديكم`, `у вас оригиналы документа «${billRu}»`) : b(`${imp.en} has the original ${bills.en}`, `أصول ${bill.ar} لدى ${imp.ar}`, `оригиналы документа «${billRu}» у компании ${ruOf(imp)}`);
    case "agent": return r === "agent" ? fragment(msg("bills.originalsLine.2", { bill: { text: bill } })) : fragment(msg("bills.originalsLine.3", { bill: { text: bill }, agent: { text: agent } }));
  }
}

/** Where the originals are, as the file's key facts say it to `org` in a few words: "With your bank", "With you". */
export function originalsWhere(st: Pick<State, "orgs" | "docs"> & { bankSets?: BankSet[] }, s: Shipment, org: string): Bi | undefined {
  const at = originalsAt(st, s);
  if (!at) return undefined;
  const r = readerOf(s, org), imp = nameOf(st, s.importer, b("the importer", "المستورد", "импортер"));
  const bank = r === "importer" ? b("your bank", "بنككم", "ваш банк") : nameOf(st, s.bank, b("the bank", "البنك", "банк"));
  const agent = nameOf(st, s.agent, agentOf(st, s));
  switch (at) {
    case "seller": return b("Not sent to the bank yet", "لم تُرسل إلى البنك بعد", "В банк еще не отправлены");
    case "toBank": return r === "bank" ? b("On their way to you", "في طريقها إليكم", "Направляются к вам") : renderBi(msg("bills.originalsWhere.1", { bank: { text: bank } }));
    case "bank": return r === "bank" ? b("With you", "لديكم", "У вас") : renderBi(msg("bills.originalsWhere.2", { bank: { text: bank } }));
    case "viaBank": return b("Through the banks", "عبر البنوك", "Через банки");
    case "toImporter": return s.originalsSent ? (r === "importer" ? b("On their way to you", "في طريقها إليكم", "Направляются к вам") : renderBi(msg("bills.originalsWhere.1", { bank: { text: imp } })))
      : r === "importer" ? b("Coming to you by courier", "تصلكم بالبريد السريع", "Идут к вам курьером") : renderBi(msg("bills.originalsWhere.4", { imp: { text: imp } }));
    case "importer": return r === "importer" ? b("With you", "لديكم", "У вас") : renderBi(msg("bills.originalsWhere.2", { bank: { text: imp } }));
    case "agent": return r === "agent" ? b("One handed in to you", "سُلّم إليكم أصل منها", "Один сдан вам") : renderBi(msg("bills.originalsWhere.6", { agent: { text: agent } }));
  }
}

/**
 * Where the bank's shipping guarantee stands, as practice runs it: recorded, the goods to be delivered against it; the
 * delivery order issued against it; an original bill handed in to the shipping agent since, which gave the guarantee
 * back to the importer; the importer returned it to its bank; the bank recorded it cancelled, its liability ended.
 */
export type GuaranteeStage = "recorded" | "delivered" | "handedIn" | "returned" | "cancelled";
export const guaranteeStage = (s: Pick<Shipment, "guarantee" | "checklist">): GuaranteeStage | undefined =>
  !s.guarantee ? undefined : s.guarantee.cancelled ? "cancelled" : s.guarantee.returned ? "returned" : s.guarantee.back ? "handedIn"
    : s.guarantee.delivered || s.checklist.some((i) => i.type === "DO" && !!i.doc) ? "delivered" : "recorded";
/** The guarantee is out with the shipping agent: recorded or delivered against, no original handed in for it yet. */
export const guaranteeOut = (s: Pick<Shipment, "guarantee" | "checklist">) => { const g = guaranteeStage(s); return g === "recorded" || g === "delivered"; };
/** The goods were delivered against the guarantee (whatever became of it since). */
export const deliveredOnGuarantee = (s: Pick<Shipment, "guarantee" | "checklist">) => { const g = guaranteeStage(s); return !!g && g !== "recorded"; };
/** The bank that issued the guarantee. */
export const guaranteeBank = (s: Pick<Shipment, "guarantee">) => s.guarantee?.bank;

/** The guarantee where it stands, as `org` reads it: one whole sentence. The broker's view doesn't carry the bank. */
export function guaranteeLine(st: Pick<State, "orgs" | "docs">, s: Shipment, org: string): Bi | undefined {
  const g = s.guarantee, stage = guaranteeStage(s);
  if (!g || !stage) return undefined;
  const bill = billOn(s);
  const r = readerOf(s, org), imp = nameOf(st, s.importer, b("the importer", "المستورد", "импортер"));
  const bank = r === "importer" ? (g.bank ? nameOf(st, g.bank, b("your bank", "بنككم", "ваш банк")) : b("your bank", "بنككم", "ваш банк")) : nameOf(st, g.bank, fragment(msg("lead.planOf.89", { owns: { text: imp, owns: true } })));
  const agent = nameOf(st, s.agent, agentOf(st, s));
  const on = { en: fmtDate(g.on, "en"), ar: fmtDate(g.on, "ar"), ru: fmtDate(g.on, "ru") };
  const dated = (at: string) => ({ en: fmtDate(at, "en"), ar: fmtDate(at, "ar"), ru: fmtDate(at, "ru") });
  // (the agent's part ends with the original in its hands and the guarantee given back: what the bank does after is not its)
  if (g.back && r === "agent") {
    const d = dated(g.back.at);
    return renderBi(msg("bills.guaranteeLine.2", { bill: { text: bill }, d: { text: d }, bank: { text: bank, owns: true }, ref: { code: `${g.ref}` }, imp: { text: imp } }));
  }
  if (stage === "cancelled") {
    const d = dated(g.cancelled!.at);
    return r === "bank" ? renderBi(msg("bills.guaranteeLine.3", { ref: { code: `${g.ref}` }, d: { text: d }, bill: { text: bill }, agent: { text: agent } }))
      : renderBi(msg("bills.guaranteeLine.4", { bank: { text: bank }, ref: { code: `${g.ref}` }, d: { text: d }, bill: { text: bill }, agent: { text: agent } }));
  }
  if (stage === "returned") {
    const d = dated(g.returned!.at);
    return r === "bank" ? fragment(msg("bills.guaranteeLine.5", { imp: { text: imp }, ref: { code: `${g.ref}` }, d: { text: d }, bill: { text: bill }, agent: { text: agent } }))
      : r === "importer" ? renderBi(msg("bills.guaranteeLine.6", { ref: { code: `${g.ref}` }, bank: { text: bank }, d: { text: d }, bill: { text: bill }, agent: { text: agent } }))
      : renderBi(msg("bills.guaranteeLine.7", { ref: { code: `${g.ref}` }, bank: { text: bank }, d: { text: d }, bill: { text: bill }, agent: { text: agent } }));
  }
  if (stage === "handedIn") {
    const d = dated(g.back!.at);
    return r === "bank" ? renderBi(msg("bills.guaranteeLine.8", { bill: { text: bill }, agent: { text: agent }, d: { text: d }, ref: { code: `${g.ref}` }, imp: { text: imp } }))
      : r === "importer" ? renderBi(msg("bills.guaranteeLine.9", { bill: { text: bill }, agent: { text: agent }, d: { text: d }, ref: { code: `${g.ref}` } }))
      : renderBi(msg("bills.guaranteeLine.10", { bill: { text: bill }, agent: { text: agent }, d: { text: d }, ref: { code: `${g.ref}` }, imp: { text: imp } }));
  }
  if (stage === "delivered")
    return r === "bank" ? fragment(msg("bills.guaranteeLine.11", { doc: { docType: "DO" }, agent: { text: agent }, ref: { code: `${g.ref}` }, on: { text: on }, bill: { text: bill } }))
      : r === "agent" ? renderBi(msg("bills.guaranteeLine.12", { doc: { docType: "DO" }, bank: { text: bank, owns: true }, ref: { code: `${g.ref}` }, on: { text: on }, bill: { text: bill } }))
      : fragment(msg("bills.guaranteeLine.13", { doc: { docType: "DO" }, agent: { text: agent }, bank: { text: bank, owns: true }, ref: { code: `${g.ref}` }, on: { text: on }, bill: { text: bill } }));
  return r === "bank" ? b(`Your shipping guarantee ${g.ref} of ${on.en} stands in for an original ${bill.en}: ${agent.en} issues the delivery order against it.`, `يقوم ضمانكم الملاحي ${g.ref} المؤرخ ${on.ar} مقام أصل سند الشحن: ويصدر ${agent.ar} إذن التسليم مقابله.`, `Ваша гарантия на выдачу груза ${g.ref} от ${ruOf(on)} заменяет оригинал (${ruOf(bill)}): ${ruOf(agent)} выпускает под нее деливери-ордер.`)
    : r === "agent" ? b(`${owns(bank.en)} shipping guarantee ${g.ref} of ${on.en} stands in for an original ${bill.en}.`, `يقوم الضمان الملاحي ${g.ref} من ${bank.ar} المؤرخ ${on.ar} مقام أصل سند الشحن.`, `Гарантия ${ruOf(bank)} на выдачу груза ${g.ref} от ${ruOf(on)} заменяет оригинал (${ruOf(bill)}).`)
    : fragment(msg("bills.guaranteeLine.14", { doc: { docType: "DO" }, agent: { text: agent }, bank: { text: bank, owns: true }, ref: { code: `${g.ref}` }, on: { text: on }, bill: { text: bill } }));
}

// ---- the eBL: whether the file has one, where it stands and who holds it, one answer each (docs/build/FACTS-PLAN.md;
// these lived in policy.ts, which read the documents' eBL fields three ways beside them: the file's own list in two, the
// list with its rows' documents in the third)

/** The file's documents that are eBLs: the file's own list, with the documents its rows hold. */
export const eblDocsOf = (st: Pick<State, "docs">, s: Pick<Shipment, "docs"> & Partial<Pick<Shipment, "checklist">>) =>
  [...new Set([...s.docs, ...(s.checklist ?? []).map((i) => i.doc).filter((x): x is string => !!x)])]
    .map((id) => st.docs[id]).filter((d): d is Doc & { ebl: NonNullable<Doc["ebl"]> } => !!d?.ebl);

/** The file has an eBL, in whatever state. */
export const eblOnFile = (st: Pick<State, "docs">, s: Pick<Shipment, "docs"> & Partial<Pick<Shipment, "checklist">>) => eblDocsOf(st, s).length > 0;
/** A document is an eBL. */
export const isEbl = <T extends Pick<Doc, "ebl">>(d: T | undefined): d is T & { ebl: NonNullable<Doc["ebl"]> } => !!d?.ebl;
/** The company acted on the file's eBL at some step (endorsed, took, passed it on). */
export const eblActedBy = (d: Pick<Doc, "ebl"> | undefined, org: string) => !!d?.ebl?.steps.some((x) => x.by === org);
/** Who issues the bill of lading drafted in Sila, and the shipper who checks its draft. */
export const billIssuer = (s: Pick<Shipment, "bl">) => s.bl?.issuer;
export const billShipper = (s: Pick<Shipment, "bl">) => s.bl?.shipper;
/** An amendment of the issued bill is asked and not yet reissued. */
export const billAmendAsked = (s: Pick<Shipment, "bl">) => !!s.bl?.amend;
/** The importer recorded the originals received, and the seller's sending of them (outside the banks). */
export const originalsReceived = (s: Pick<Shipment, "originals">) => !!s.originals?.receivedAt;
export const originalsSentOut = (s: Pick<Shipment, "originalsSent">) => !!s.originalsSent;
/** The earlier originals of a corrected paper bill still to go back to the issuer: who holds them to send. */
export const originalsBackFrom = (s: Pick<Shipment, "originalsBack">) => (s.originalsBack && !s.originalsBack.sent ? s.originalsBack.from : undefined);
/** The bill of lading drafted and issued in Sila, its document. */
export const issuedBillDoc = (st: Pick<State, "docs">, s: Pick<Shipment, "bl">) => (s.bl?.doc ? st.docs[s.bl.doc] : undefined);

/** Who holds an eBL (the rule of who acts on it is policy.ts holdsEbl). */
export const eblHolderOf = (d: Pick<Doc, "ebl"> | undefined) => d?.ebl?.holder;

/** Holds the eBL while it is active (title passes by its endorsement only then): asks the carrier for an amendment of it,
 * sends it back for correction, releases the goods a straight one names it for. */
export const holdsActiveEbl = (d: Pick<Doc, "ebl"> | undefined, org: string) => d?.ebl?.state === "active" && d.ebl.holder === org;

/**
 * The file's eBL while it is live on Sila (with its holder, or being surrendered, or on its way out over DCSA): title to
 * goods already on board, which a sale falling through doesn't end. The file stays open until it ends: surrendered to
 * the line for the goods, or replaced by paper originals from the line (the owner, 5 November).
 */
export const eblLive = (st: Pick<State, "docs">, s: Pick<Shipment, "docs"> & Partial<Pick<Shipment, "checklist">>) =>
  eblDocsOf(st, s).find((d) => ["active", "surrendering", "transferring"].includes(d.ebl.state));

/** An eBL active on the file: title, and with it the goods, passes only by its endorsement (Maritime Commercial Law Art. 178). */
export const eblActive = (st: Pick<State, "docs">, s: Pick<Shipment, "docs"> & Partial<Pick<Shipment, "checklist">>) =>
  eblDocsOf(st, s).some((d) => d.ebl.state === "active");
/** A straight eBL on the file names a company as consignee and it holds it, active: a bank so named stops the goods
 * with it, and releases them itself. */
export const straightEblHeldBy = (st: Pick<State, "docs">, s: Pick<Shipment, "docs"> & Partial<Pick<Shipment, "checklist">>, org: string) =>
  eblDocsOf(st, s).some((d) => holdsActiveEbl(d, org) && d.ebl.form === "straight" && d.consignee === org);
/** A company holds the file's eBL while it is active. */
export const eblHeldBy = (st: Pick<State, "docs">, s: Pick<Shipment, "docs"> & Partial<Pick<Shipment, "checklist">>, org: string | undefined) =>
  !!org && eblDocsOf(st, s).some((d) => holdsActiveEbl(d, org));

/**
 * A file whose bill of lading is an eBL: by sea, when the buyer and seller agreed on one (the importer records the form
 * on the file; paper and a sea waybill need nobody on Sila). An eBL on the file settles it; a bill that came in another
 * way (paper, a sea waybill, one issued outside Sila) settles it too.
 */
export function eblFile(st: Pick<State, "docs">, s: Shipment): boolean {
  if (eblDocsOf(st, s).length) return true;
  if (s.mode !== "sea" || s.billKind !== "ebl") return false;
  const bill = billRow(s);
  // (the row's document is the eBL itself when the file's bill was issued as one in Sila: an eBL file still, its
  // documents unread; manual run 4, M47: its holder's e-mail said "you need no account")
  const issuedEbl = s.bl?.state === "issued" && s.bl.kind === "ebl" && (!bill?.doc || s.bl.doc === bill.doc);
  if ((bill?.doc && !issuedEbl) || (s.bl?.state === "issued" && s.bl.kind !== "ebl")) return false;
  return true;
}

/** Who issues the file's eBL: the shipping line, or the forwarder for its own house bill (undefined until it is named). */
export function eblIssuerOf(s: Shipment): string | undefined {
  const bill = billRow(s);
  return s.bl?.issuer ?? (bill && bill.owner !== s.exporter && bill.owner !== s.importer ? bill.owner : undefined);
}

/**
 * The companies an eBL on the file passes through, besides the importer and its broker (on Sila already): who issues it
 * (the shipping line, or the forwarder for its own house bill), the shipper it is issued to (a straight eBL too), the banks a
 * credit or a collection takes it through, and the shipping agent it is surrendered to for delivery (research/26).
 */
export function eblParties(s: Shipment): string[] {
  const issuer = eblIssuerOf(s);
  // (the shipper it is issued to: a straight eBL's too, which it transfers to the consignee it names, R22b)
  const shipper = s.bl?.shipper ?? s.exporter;
  const banks = throughBanks(s) ? [s.sellerBank, s.bank, s.bankHold?.bank] : [];
  return [...new Set([issuer, shipper, ...banks, s.agent].filter((x): x is string => !!x && x !== s.importer && x !== s.broker))];
}

// ---- the records behind the originals' facts: a reader takes the record from here for what it states (a guarantee's
// reference, a courier's tracking number, an eBL's carrier), and whether it applies from the facts around them

/** The originals are released by telex: the origin office surrenders the bill, nothing travels. */
export const telexRelease = (s: Pick<Shipment, "originals">) => s.originals?.how === "telex";
/** The file's eBL in hand: active with its holder, or being surrendered. */
export const eblInHand = (st: Pick<State, "docs">, s: Pick<Shipment, "docs"> & Partial<Pick<Shipment, "checklist">>) =>
  eblDocsOf(st, s).find((d) => d.ebl.state === "active" || d.ebl.state === "surrendering");
/** Where an eBL stands: active with its holder, being surrendered, surrendered, on its way to or held on another platform,
 * or switched to paper. */
export const eblStage = (d: Pick<Doc, "ebl"> | undefined) => d?.ebl?.state;
/** The surrender asked of an eBL being surrendered: for the goods or for paper in its place, and to whom (the one asked
 * in Sila, or the carrier that issued it into Sila over DCSA, deciding in its own system). */
export const eblSurrender = (d: Pick<Doc, "ebl"> | undefined) => {
  const e = d?.ebl;
  if (e?.state !== "surrendering") return undefined;
  return e.ask ? { why: e.ask.why, to: e.ask.to } : { why: e.dcsa?.asked, to: e.carrier };
};
/** Who an eBL being surrendered for delivery goes to, to accept it: the line's agent asked in Sila, or the carrier over DCSA. */
export const eblSurrenderedTo = (d: Pick<Doc, "ebl"> | undefined) => {
  const x = eblSurrender(d);
  return x?.why === "delivery" ? x.to : undefined;
};
/** The eBL record of a document, for what it states (its carrier, form, platform, the request made of it). */
export const eblOf = (d: Pick<Doc, "ebl"> | undefined) => d?.ebl;
/** A document's eBL is active: title passes by its endorsement. */
export const isActiveEbl = (d: Pick<Doc, "ebl"> | undefined) => d?.ebl?.state === "active";
/** A document's eBL is being surrendered (to the line or its agent, for the goods or for paper). */
export const isSurrenderingEbl = (d: Pick<Doc, "ebl"> | undefined) => d?.ebl?.state === "surrendering";
/** A document's eBL is held on another platform, or on its way there: its surrender is that platform's. */
export const eblOffSila = (d: Pick<Doc, "ebl"> | undefined) => d?.ebl?.state === "elsewhere" || d?.ebl?.state === "transferring";
/** A document's eBL was surrendered to its carrier or its agent (for the goods, or for paper in its place). */
export const isSurrenderedEbl = (d: Pick<Doc, "ebl"> | undefined) => d?.ebl?.state === "surrendered";
/** A document's eBL was replaced by paper originals from the line. */
export const eblBackOnPaper = (d: Pick<Doc, "ebl"> | undefined) => d?.ebl?.state === "paper";
/** The request out on an eBL being surrendered (for the goods, or for paper in its place): who asked whom, when, why. */
export const surrenderAsk = (d: Pick<Doc, "ebl"> | undefined) => (d?.ebl?.state === "surrendering" ? d.ebl.ask : undefined);
/** Who holds the file's eBL while it is active (or, with `surrendering`, while it is being surrendered too). */
export const eblActiveHolder = (st: Pick<State, "docs">, s: Pick<Shipment, "docs"> & Partial<Pick<Shipment, "checklist">>, surrendering = false) =>
  eblDocsOf(st, s).find((d) => d.ebl.state === "active" || (surrendering && d.ebl.state === "surrendering"))?.ebl.holder;
/** The file's eBL a company holds, active. */
export const eblHeldDoc = (st: Pick<State, "docs">, s: Pick<Shipment, "docs"> & Partial<Pick<Shipment, "checklist">>, org: string) =>
  eblDocsOf(st, s).find((d) => holdsActiveEbl(d, org));
/** The file's eBL reached the company at some step. */
export const eblReached = (st: Pick<State, "docs">, s: Pick<Shipment, "docs"> & Partial<Pick<Shipment, "checklist">>, org: string) =>
  eblDocsOf(st, s).some((d) => d.ebl.steps.some((x) => x.to === org));
/** Title passed on the eBL from one company to the other (by any step, or by the kind of step given). */
export const eblPassed = (d: Pick<Doc, "ebl"> | undefined, by: string | undefined, to: string | undefined, kind?: string) =>
  !!d?.ebl?.steps.some((x) => x.by === by && x.to === to && (!kind || x.kind === kind));
/** The last step of a kind on the eBL. */
export const lastEblStep = (d: Pick<Doc, "ebl"> | undefined, kind: string) => [...(d?.ebl?.steps ?? [])].reverse().find((x) => x.kind === kind);
/** The draft bill of lading in Sila, for what it states (its shipper, issuer, notes), and where its drafting stands. */
export const draftBill = (s: Pick<Shipment, "bl">) => s.bl;
/** Who issues the file's bill: its draft's issuer, or before the draft is started, the line or forwarder its row was put
 * to (actions.ts askLine). */
export const billIssuerOnFile = (s: Pick<Shipment, "bl" | "checklist" | "exporter" | "importer" | "mode" | "billKind">) => {
  const o = billRow(s as Shipment)?.owner;
  return billIssuer(s) ?? (o && o !== s.exporter && o !== s.importer ? o : undefined);
};
/** The file's bill is an eBL issued in Sila (research/13): never uploaded, drafted, checked and issued here. */
export const eblInSila = (s: Pick<Shipment, "billKind">) => s.billKind === "ebl";
export const billStage = (s: Pick<Shipment, "bl">) => s.bl?.state;
/** The issued bill in Sila is being amended: an amendment asked of it reopened its draft, until it is reissued (or the
 * amendment withdrawn). Its draft may go to the shipper again meanwhile. */
export const billAmending = (s: Pick<Shipment, "bl">) => !!s.bl?.doc && s.bl.state !== "issued";
/** The bill drafted in Sila was issued at least once (its draft stages after that are an amendment's). */
export const billIssuedOnce = (s: Pick<Shipment, "bl">) => !!s.bl?.doc;
/** The document is the bill drafted and issued in Sila (not one uploaded, nor issued on another platform). */
export const isSilaBill = (s: Pick<Shipment, "bl"> | undefined, docId: string | undefined) => !!docId && s?.bl?.doc === docId;
/** The draft bill takes changes: a draft, or a change the shipper asked (checking with the shipper, or approved, it is locked). */
export const billDraftOpen = (s: Pick<Shipment, "bl">) => s.bl?.state === "draft" || s.bl?.state === "changes";
/** The bill prepared in Sila while it isn't issued (drafted, with the shipper, approved, or reopened for an amendment). */
export const billInDraft = (s: Pick<Shipment, "bl">) => (s.bl && s.bl.state !== "issued" ? s.bl : undefined);
/** An eBL concerns a company: it holds it, issued it, or took or passed it at some step. */
export const eblConcerns = (d: Pick<Doc, "ebl"> | undefined, org: string) =>
  !!d?.ebl && (d.ebl.holder === org || d.ebl.carrier === org || d.ebl.steps.some((x) => x.by === org || x.to === org));
/** The companies the sending of documents on the file was handed to. */
export const handedToParties = (s: Pick<Shipment, "handedTo">) => (s.handedTo ?? []).map((h) => h.to);
/** How many times the bill in Sila was reissued (its next version is one more). */
export const billVersion = (s: Pick<Shipment, "bl">) => s.bl?.version ?? 0;
/** The amendment asked of the issued bill: what it asks. */
export const billAmendText = (s: Pick<Shipment, "bl">) => s.bl?.amend?.text;
/** An amendment is asked of this very document, the issued bill. */
export const billAmendingDoc = (s: Pick<Shipment, "bl">, docId: string | undefined) => !!s.bl?.amend && !!docId && s.bl.doc === docId;
/** The shipping guarantee's record (its reference, bank, date), and whether it was given back or returned to its bank. */
export const guaranteeOf = (s: Pick<Shipment, "guarantee">) => s.guarantee;
export const guaranteeStanding = (s: Pick<Shipment, "guarantee" | "checklist">) => (guaranteeOut(s) ? s.guarantee : undefined);
export const guaranteeGivenBack = (s: Pick<Shipment, "guarantee">) => !!s.guarantee?.back;
export const guaranteeReturned = (s: Pick<Shipment, "guarantee">) => !!s.guarantee?.returned;
/** The originals' record (how they travel, how many were issued), and the seller's sending of them (courier, tracking). */
export const originalsRecord = (s: Pick<Shipment, "originals">) => s.originals;
export const originalsSending = (s: Pick<Shipment, "originalsSent">) => s.originalsSent;
/** The earlier originals of a corrected paper bill still to go back to the issuer: their record (from, to). */
export const originalsToReturn = (s: Pick<Shipment, "originalsBack">) => (s.originalsBack && !s.originalsBack.sent ? s.originalsBack : undefined);
/** A company's hand-over of the sending of its documents on the file, its record (to whom, when). */
export const handOverBy = (s: Pick<Shipment, "handedTo">, org: string) => s.handedTo?.find((h) => h.from === org);
/** In the view of a party that doesn't see the eBL until it is surrendered to it (the delivery order's issuer): who holds it. */
export const eblHeldByView = (s: Pick<Shipment, "eblHeldBy">) => s.eblHeldBy;
