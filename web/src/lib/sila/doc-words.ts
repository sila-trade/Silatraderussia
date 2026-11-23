import { CHECK } from "./engine";
import { type Bi, upperFirst, ruOf } from "../i18n";
import { fmtAmount, fmtDate, fmtNum, fmtPrice } from "../format";
import { docOn, readField } from "./catalog";
import { fragment, msg, renderBi } from "./msg";
import type { Check, ChecklistItem, Doc, DocType, Mode, Shipment, State } from "./types";
import { eblOf, isEbl } from "./bills";
import { amendmentDeclined, docIn, previousVersion, rowDocId, rowReason, sentBack } from "./rows";
import { amendmentOf, amendmentState, cancelAccepted, cancelAnswer, cancelOutcome, creditCancelled } from "./money";

// What a document says of itself on its page (paper.tsx): who signed it and where, how it reached the file, its version,
// what Sila waits for its sender to confirm, and its figures, as functions of the document (the owner, 5 November: every
// sentence about a file is a function in the core, the screens lay it out).

const b = (en: string, ar: string, ru?: string): Bi => ({ en, ar, ru });

/** A document's version as the trade says it: "v2" in English, "الإصدار 2" in Arabic, never Latin "v2" inside Arabic
 * (manual run 5, M76: the declaration sheet's Arabic named its source "الفاتورة v2"). */
export const versionWords = (n: number): Bi => fragment(msg("doc.version", { n: { code: String(n) } }));
/** A document's name with its version, where it has had more than one: "Invoice v2", "الفاتورة (الإصدار 2)". */
export const withVersion = (name: Bi, n: number): Bi => (n > 1 ? renderBi(msg("doc.withVersion", { name: { text: name }, n: { code: String(n) } })) : name);

/** Who sent a document, beside its number in a list of them: nothing where the one reading sent it, as its own name never
 * reads in the third person on its own screen (manual run 11, M144: the importer's "Send documents" listed its own air
 * waybill as "779-44219033 · Bayan Foods Trading"; D301). */
export const sentByWords = (st: Pick<State, "orgs">, d: Pick<Doc, "submittedBy">, org: string): Bi | undefined =>
  d.submittedBy === org ? undefined : st.orgs[d.submittedBy]?.short;

/** A document's details beside it (paper.tsx DocModal), and its signature at the foot of the page. `elsewhere`: an eBL that
 * came from another platform, its issuer signed there. */
export function docDetailsWords(st: Pick<State, "orgs" | "docs" | "people">, doc: Doc, elsewhere = false) {
  const from = st.orgs[doc.submittedBy]?.short ?? b("", ""), issuer = (doc.addedFor && st.orgs[doc.addedFor]?.short) || b("its issuer", "مُصدره", "его эмитент");
  const prev = previousVersion(st, doc), low = doc.lowConfidence, person = st.people[doc.person];
  // (a contact known only by its e-mail is named by the name it signs with: until then, its company)
  const signer = person && !person.unnamed ? person.name : st.orgs[doc.submittedBy]?.name ?? person?.name ?? b("—", "—");
  return {
    signedBy: isEbl(doc) ? renderBi(msg("docWords.docDetailsWords.1", { platform: { text: eblOf(doc)!.platform } })) : undefined,
    // a file's copy of a broker's appointment signed before Sila recorded who signed it (8 November): the importer signed it
    signedFor: doc.type === "MANDATE" && !person ? st.orgs[doc.issuer]?.name : undefined,
    arrived: doc.addedFor ? renderBi(msg("docWords.docDetailsWords.2", { issuer: { text: issuer }, from: { text: from } }))
      : isEbl(doc) ? (eblOf(doc)!.steps[0]?.kind === "issued" ? b("Issued in Sila by the carrier, as an eBL", "أصدره الناقل في صلة سندَ شحن إلكترونياً", "Выдан в Sila перевозчиком как электронный коносамент") : renderBi(msg("docWords.docDetailsWords.3", { platform: { text: eblOf(doc)!.platform } })))
      : doc.source === "papers" ? b("From company papers", "من أوراق الشركة", "Из документов компании") : doc.source === "link" ? b("Request link (sender not yet a member)", "رابط طلب (المرسل ليس عضواً بعد)", "Ссылка-запрос (отправитель еще не участник)") : b("Inside Sila, from a verified account", "داخل صلة من حساب موثّق", "Внутри Sila, с проверенной учетной записи"),
    version: prev ? renderBi(msg("doc.versionReplaces", { n: { code: String(doc.version) }, was: { code: String(prev.version) } })) : versionWords(doc.version),
    // only the sender confirms or corrects what Sila read with low confidence (research/21_AI_SCOPE.md)
    waiting: low ? renderBi(msg("docWords.docDetailsWords.4", { from: { text: from }, field: { text: readField(low.field) }, read: { code: `${low.read}` }, confidence: { code: `${low.confidence}` } })) : undefined,
    signature: elsewhere && isEbl(doc) ? renderBi(msg("docWords.docDetailsWords.5", { platform: { text: eblOf(doc)!.platform } })) : renderBi(msg("docWords.docDetailsWords.6", { signer: { text: signer } })),
  };
}

/** A packing list's figures, each kept whole on a line: packages, net and gross weight. */
export const weightsWords = (pk: number, net: number, gross: number): Bi[] => [
  b(`${fmtNum(pk, "en")} packages`, `الطرود ${fmtNum(pk, "ar")}`, `мест: ${fmtNum(pk, "ru")}`), b(`net ${fmtNum(net, "en")} kg`, `الصافي ${fmtNum(net, "ar")} كغ`, `нетто ${fmtNum(net, "ru")} кг`), b(`gross ${fmtNum(gross, "en")} kg`, `القائم ${fmtNum(gross, "ar")} كغ`, `брутто ${fmtNum(gross, "ru")} кг`)];
/** What an appointment of a broker is for: one shipment, or every shipment until a day. */
export const mandateForWords = (doc: Pick<Doc, "shipment" | "validUntil">): Bi | undefined => (doc.shipment ? renderBi(msg("docWords.mandateForWords.1", { shipment: { code: `${doc.shipment}` } })) : doc.validUntil ? renderBi(msg("docWords.mandateForWords.2", { validUntil: { date: doc.validUntil } })) : undefined);
/** A certificate of origin's line: the origin it certifies. */
export const originWords = (origin?: string): Bi => renderBi(msg("docWords.originWords.1", { origin: { code: `${origin ?? ""}` } }));
/** Where a document is verified by its number. */
export const verifyAtWords = (host: string): Bi => renderBi(msg("docWords.verifyAtWords.1", { host: { code: `${host}` } }));

/** Where a credit's latest amendment stands with the beneficiary (`you`, when it is the one reading): until accepted, the
 * credit stands as it was (UCP 600, Art. 10). */
export function amendmentNote(d: Doc | undefined, you = false): Bi | undefined {
  const am = d?.type === "LC" ? amendmentOf(d) : undefined;
  if (!am) return undefined;
  const p = { no: { code: `${am.no}` }, you: { key: you ? "yes" : "no" } };
  if (amendmentState(d) === "pending") return renderBi(msg("docWords.amendment.pending", p));
  return renderBi(msg(amendmentState(d) === "accepted" ? "docWords.amendment.accepted" : "docWords.amendment.rejected", { ...p, at: { date: am.at } }));
}

/**
 * The credit's last decision, on its row, whoever made it (manual run E5: the bank's decline of an amendment and the
 * cancellation kept showed nothing on the file): the outcome of a cancellation asked, or the beneficiary's answer to it;
 * else the bank's decline of the last amendment asked, or where its latest amendment stands with the beneficiary,
 * whichever came last. `you`: the beneficiary is reading.
 */
export function creditNote(st: Pick<State, "orgs" | "docs">, s: Pick<Shipment, "creditCancel" | "bank">, it: Pick<ChecklistItem, "type" | "doc" | "amendDeclined">, you = false): Bi | undefined {
  if (it.type !== "LC") return undefined;
  const d = rowDocId(it) ? st.docs[rowDocId(it)!] : undefined, bank = d?.submittedBy ?? s.bank ?? "";
  const out = cancelOutcome(s), ans = cancelAnswer(s);
  if (out) return renderBi(msg(creditCancelled(s) ? "docWords.credit.cancelled" : "docWords.credit.standing", { bank: { org: bank }, at: { date: out.at }, ref: { code: out.ref ?? "" } }), { st });
  if (ans) return renderBi(msg("docWords.credit.cancelAnswer", { you: { key: you ? "yes" : "no" }, accept: { key: cancelAccepted(s) ? "yes" : "no" }, at: { date: ans.at } }));
  const dec = amendmentDeclined(it), am = amendmentNote(d, you), amAt = amendmentOf(d)?.at;
  if (dec && (!am || !amAt || dec.at > amAt)) return renderBi(msg("docWords.credit.declined", { bank: { org: bank }, at: { date: dec.at }, ref: { code: dec.ref ?? "" } }), { st });
  return am;
}

/**
 * What a corrected version changed against the version it replaces, in one line for whoever had the earlier one
 * ("unit price 0.58 → 0.85, total 13,920 → 20,400"): the details entered from the document, the first four, the rest
 * counted. `undefined` where nothing entered changed (a new file of the same document).
 */
/** Where a transport document brings the goods in, as its form names it by the file's mode (entry.tsx): discharged at a
 *  port, arriving at an airport, delivered at a border post. */
/** The change lines' labels in Russian. */
const CHANGE_RU: Record<string, string> = { number: "номер", date: "дата", currency: "валюта", "delivery terms": "условия поставки", "HS code": "код ТН ВЭД",
  quantity: "количество", "unit price": "цена за единицу", amount: "стоимость", total: "итого", packages: "места", "gross weight": "вес брутто", vessel: "судно",
  flight: "рейс", truck: "грузовик", "loaded at": "место погрузки", containers: "контейнеры", "discharged at": "место выгрузки", "arrives at": "аэропорт прибытия",
  "place of delivery": "место доставки" };
const POD_NAME: Record<Mode, [string, string]> = { sea: ["discharged at", "مكان التفريغ"], air: ["arrives at", "مطار الوصول"], land: ["place of delivery", "مكان التسليم"] };
export function versionChanges(was: Doc, now: Doc, mode?: Mode): Bi | undefined {
  const out: Bi[] = [];
  // (counts as counted, money as the documents write it in their currency: "unit price USD 9.60 → USD 9.65")
  const cur = (now.currency ?? was.currency ?? "").trim().toUpperCase();
  const n = (x?: number) => (x === undefined || x === null ? "" : fmtNum(x, "en"));
  const price = (x?: number) => (x === undefined || x === null ? "" : fmtPrice(x, cur, "en")), amount = (x?: number) => (x === undefined || x === null ? "" : fmtAmount(x, cur, "en"));
  const day = (x?: string) => (x ? fmtDate(x, "en") : "");
  // (a value each language may name in its own words, a place: "منفذ السالمي", never the English name in an Arabic line)
  const add = (en: string, ar: string, a: string | Bi, z: string | Bi) => {
    const x = typeof a === "string" ? b(a, a) : a, y = typeof z === "string" ? b(z, z) : z;
    // (the label in Russian: "строка 2: цена за единицу")
    const ru = en.replace(/^line (\d+) /, "строка $1: ").replace(/[a-zA-Z][a-zA-Z ]*$/, (w) => CHANGE_RU[w] ?? w);
    if (x.en !== y.en && (x.en || y.en)) out.push(b(`${en} ${x.en || "none"} → ${y.en || "none"}`, `${ar} من ${x.ar || x.en || "لا شيء"} إلى ${y.ar || y.en || "لا شيء"}`,
      `${ru}: ${x.ru || x.en || "нет"} → ${y.ru || y.en || "нет"}`));
  };
  add("number", "الرقم", was.number ?? "", now.number ?? "");
  add("date", "التاريخ", day(was.date), day(now.date));
  add("currency", "العملة", (was.currency ?? "").toUpperCase(), (now.currency ?? "").toUpperCase());
  add("delivery terms", "شرط التسليم", was.incoterm ?? "", now.incoterm ?? "");
  const wl = was.lines ?? [], nl = now.lines ?? [], many = Math.max(wl.length, nl.length) > 1;
  // (a line's amount where it changed on its own, not as its quantity times its price: "line 2 amount 16,300 →
  // 13,600", the figure the supplier corrected; and then no total that only sums the lines, "total 33,700 → 31,000",
  // a sum the paper never printed: run K, 10 November)
  const off = (l: { qty?: number; unitPrice?: number; value?: number }) => l.value !== undefined && l.qty !== undefined && l.unitPrice !== undefined && Math.abs(l.qty * l.unitPrice - l.value) > 0.005;
  const sums = (d: Doc, ls: typeof wl) => ls.length > 0 && d.total !== undefined && Math.abs(ls.reduce((a, l) => a + (l.value ?? 0), 0) - d.total) <= 0.005;
  let amounts = false;
  if (wl.length !== nl.length) out.push(fragment(msg("docWords.versionChanges.1", { length: { code: `${wl.length}` }, length2: { code: `${nl.length}` } })));
  else wl.forEach((l, i) => {
    const p = many ? `line ${i + 1} ` : "", pa = many ? `البند ${i + 1}: ` : "";
    add(`${p}HS code`, `${pa}البند الجمركي`, l.hs ?? "", nl[i].hs ?? "");
    add(`${p}quantity`, `${pa}الكمية`, n(l.qty), n(nl[i].qty));
    add(`${p}unit price`, `${pa}سعر الوحدة`, price(l.unitPrice), price(nl[i].unitPrice));
    if (amount(l.value) !== amount(nl[i].value) && (off(l) || off(nl[i]))) { add(`${p}amount`, `${pa}القيمة`, amount(l.value), amount(nl[i].value)); amounts = true; }
  });
  if (!(amounts && sums(was, wl) && sums(now, nl))) add("total", "الإجمالي", amount(was.total), amount(now.total));
  add("packages", "الطرود", n(was.packages), n(now.packages));
  add("gross weight", "الوزن القائم", n(was.grossKg), n(now.grossKg));
  add("vessel", "السفينة", [was.vessel, was.voyage].filter(Boolean).join(" "), [now.vessel, now.voyage].filter(Boolean).join(" "));
  // (the flight or the truck the goods travel on: a truck changed on the way is a new version of its CMR)
  add("flight", "الرحلة", was.flight ?? "", now.flight ?? "");
  add("truck", "الشاحنة", was.plate ?? "", now.plate ?? "");
  add("loaded at", "مكان الشحن", was.pol ?? "", now.pol ?? "");
  // (and where it brings the goods in, as its form names it: manual run 8, M129, a bill corrected from Nuwaiseeb to Salmi
  // was told as "a new copy, the same details")
  const [podEn, podAr] = POD_NAME[mode ?? "sea"];
  add(podEn, podAr, was.pod ?? "", now.pod ?? "");
  add("containers", "الحاويات", was.container ?? "", now.container ?? "");
  if (!out.length) return undefined;
  const more = out.length - 4;
  return fragment(msg("said.bareMore", { items: { list: out.slice(0, 4).map((x) => ({ text: x })), join: "bare" }, more: { code: more > 0 ? `${more}` : "" } }));
}

/** The kinds of document one slot takes under its own names: a bill of lading or a sea waybill, an insurance certificate or policy. */
const KIND: Partial<Record<DocType, string>> = { BL: "carriage", SWB: "carriage", FBL: "carriage", EBL: "carriage", INSCERT: "insurance", INSPOL: "insurance" };
const kindOf = (t: DocType) => KIND[t] ?? t;
/**
 * The file the sender chose names another document by its own title (server reader/rules.ts titleOf): said on the form
 * before signing, the sender deciding (the owner, 7 November: W5, a bill of lading uploaded as a proforma).
 */
export function wrongTitleWords(s: (Pick<Shipment, "mode" | "billKind"> & { payment?: Shipment["payment"] }) | undefined, read: DocType | undefined, slot: DocType): Bi | undefined {
  if (!read || kindOf(read) === kindOf(slot)) return undefined;
  // (goods of no commercial value: the invoice's place is the supplier's proforma invoice, stating their value for customs)
  if (s?.payment === "ncv" && slot === "INV" && read === "PROFORMA") return undefined;
  const r = docOn(s, read), w = docOn(s, slot);
  return renderBi(msg("docWords.wrongTitleWords.1", { r: { text: r }, w: { text: w, noun: true } }));
}

/**
 * The packing list's note where a file opens: asked only if the invoice that stands in for it doesn't give each line's
 * packages and weights, and the shipping marks (Customs Instruction 43/2024). For goods of no commercial value that
 * invoice is the supplier's proforma (Y8, 8 Nov: it said "the commercial invoice", which such a file never has).
 */
export const packingAskedWords = (s: { payment?: Shipment["payment"] }): Bi => s.payment === "ncv"
  ? b("Asked only if the proforma invoice doesn't give each line's packages and weights, and the shipping marks", "تُطلب فقط إذا لم تذكر الفاتورة المبدئية طرود كل بند ووزنه، وعلامات الشحن", "Запрашивается, только если в проформе-инвойсе не указаны места и вес по каждой строке и маркировка")
  : b("Asked only if the commercial invoice doesn't give each line's packages and weights, and the shipping marks", "تُطلب فقط إذا لم تذكر الفاتورة التجارية طرود كل بند ووزنه، وعلامات الشحن", "Запрашивается, только если в коммерческом инвойсе не указаны места и вес по каждой строке и маркировка");

/** An invoice's prices that differ from its proforma's (engine.ts proformaCheck), said to the supplier that sent both. */
export const proformaDiffWords = (c: Check, fix = true): Bi => renderBi(msg("docWords.proformaDiffWords.1", { detail: { text: c.detail, noun: true }, fix: { key: fix ? "yes" : "no" } }));

/** Checks that warn of what the sender can't put right with a corrected copy: who signed the documents, and the credit's
 * and the transfer's (the presentation shows a credit's own). */
const NOT_THE_SENDERS = ["issuer", "credit", "transfer"];
/**
 * The warnings on a document `org` sent itself, said to it on the document's row (the owner, 7 November: a supplier sees
 * the warnings on its own documents, so it can send a corrected one before the importer has to ask). Only where the
 * correction is in its hands: every document the check names is its own. The sender decides; nothing is sent back.
 * `fix`: whether it can send a corrected version now (plan.ts correctable); a document presented to a bank is corrected
 * only once the bank refuses or returns it (UCP 600 Art. 16), so the warning says what it is and no more (manual run 16:
 * "send a corrected version" under an air waybill in Gulf Bank's hands, with no way to send one).
 */
export function ownWarnings(s: Pick<Shipment, "checks" | "checklist">, it: Pick<ChecklistItem, "doc" | "owner" | "state" | "reason">, org: string, fix = true): Bi[] {
  if (!docIn(it) || it.owner !== org) return [];
  const mine = (id: string) => s.checklist.some((i) => rowDocId(i) === id && i.owner === org);
  // (a warning the document was sent back for is said once, as the reason it went back: manual run E1, "Italy on the
  // invoice, Spain when the file was opened" over "Al-Waha Customs Clearance asked for the correction: Italy on the
  // invoice, Spain when the file was opened")
  const sentBackFor = (c: Check) => sentBack(it) && !!rowReason(it) && rowReason(it)!.en.includes(c.detail.en.trim().replace(/\.$/, ""));
  const found = s.checks.filter((c) => c.state === "warn" && c.docs.includes(rowDocId(it)!) && c.docs.every(mine) && !NOT_THE_SENDERS.includes(c.key) && !sentBackFor(c));
  // (what to do if one is a mistake is said once, after the last: under each it read twice on one row; manual run E1)
  return found.map((c, i) => ({ c, fix: fix && i === found.length - 1 }))
    .map(({ c, fix }) => c.key === CHECK.proforma ? proformaDiffWords(c, fix)
      : fix ? b(`${upperFirst(c.detail.en.trim().replace(/\.$/, ""))}. If it's a mistake, send a corrected version`, `${c.detail.ar.trim().replace(/\.$/, "")}. إن كان ذلك خطأ، أرسلوا نسخة مصححة`, `${upperFirst(ruOf(c.detail).trim().replace(/\.$/, ""))}. Если это ошибка, отправьте исправленную версию`)
      : b(upperFirst(c.detail.en.trim().replace(/\.$/, "")), c.detail.ar.trim().replace(/\.$/, ""), upperFirst(ruOf(c.detail).trim().replace(/\.$/, ""))));
}

/**
 * Answering a question from customs or an agency with a document not on the file yet (the owner, 8 November: any
 * party sends any document): the answer uploads it, adds it to the file, and sends it with the answer.
 */
export const uploadForAnswerWords = {
  button: b("Upload a document", "ارفعوا مستنداً", "Загрузить документ"),
  hint: b("It is added to the file and sent with your answer.", "يُضاف إلى الملف ويُرسل مع إجابتكم.", "Он добавляется в досье и отправляется вместе с вашим ответом."),
};
