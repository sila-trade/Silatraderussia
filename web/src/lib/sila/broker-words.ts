import { countOf, msg, renderBi, fragment, counted } from "./msg";
import { type Bi, arN, listIn, ruOf } from "../i18n";
import { HOME } from "./home";
import { docOn, itemsNamed } from "./catalog";
import { agentOf, beingPrepared, cmpDate, declarationOf, declStage, isActionable, isOpen, owedNow, releaseOf, stage } from "./engine";
import { docsWithBank } from "./bank";
import type { Mandate, Me, Shipment, State } from "./types";
import { sentBack } from "./rows";
import { openFor } from "./policy";

// What the broker's declaration sheet says (broker/declaration/page.tsx): where the declaration stands and who acts next,
// what holds it, and the filing package, as functions of the file and of who reads it (the owner, 5 November: every
// sentence about a file is a function in the core, the screens lay it out).

const b = (en: string, ar: string, ru?: string): Bi => ({ en, ar, ru });

/** Only the delivery order holds the signing: the line says to approve once it is in (and the note under it only why). */
export const orderOnly = (held: string[]) => held.length > 0 && held.every((x) => x === "no_delivery_order");

/**
 * Where the declaration stands, in one line: who acts next. `licensed`: the reader may sign; `held`: what holds the
 * signing (procedure.ts approveBlockers, by code); `toPrepare`: what is still open before preparing it; `approver`: the
 * brokerage's licensed broker, to an unlicensed reader.
 */
export function declarationStatusWords(s: Shipment, { licensed, held, toPrepare, approver }: { licensed: boolean; held: string[]; toPrepare: number; approver?: Bi }): Bi | undefined {
  if (beingPrepared(s)) {
    if (!licensed) { const n = approver ?? b("a licensed broker", "مخلّص مرخّص", "таможенный представитель"); return renderBi(msg("broker.declarationStatusWords.1", { n: { text: n } })); }
    // (the delivery order named only when nothing else holds it: never "once the delivery order is in" while documents
    // are still to come, run I)
    return orderOnly(held) ? b("Approve and sign once the delivery order is in", "اعتمدوه ووقّعوه بعد ورود إذن التسليم", "Утвердите и подпишите после поступления деливери-ордера")
      : held.length ? b("Not ready to sign yet", "لا يوقَّع بعد", "Пока не готово к подписи")
      : !toPrepare ? b("Ready for you to approve and sign", "جاهز لاعتمادكم وتوقيعكم", "Готово к вашему утверждению и подписи") : renderBi(msg("broker.declarationStatusWords.2", { toPrepare: { key: (toPrepare === 1) ? "yes" : "no" }, toPrepare2: { code: `${toPrepare}` } }));
  }
  // filed: the last step says so, with the customs system's number
  return declStage(s) === "approved" ? b("Approved. File it in the customs system, then record its number", "معتمد. قدّموه في النظام الجمركي ثم سجّلوا رقمه", "Утверждено. Подайте в таможенной системе, затем запишите номер") : undefined;
}

/** By sea and air the customs system files it against the delivery order, which the agent at arrival issues. */
export const deliveryOrderFirstWords = (st: Pick<State, "docs" | "orgs">, s: Pick<Shipment, "mode" | "bl" | "checklist">, arrived = false): Bi => {
  const a = agentOf(st, s);
  // (once the goods are in, the order is the agent's to issue now: no "when the goods arrive")
  return arrived ? b(`The customs system files it against the delivery order, which ${a.en} issues: approve it once the order is in.`, `يُقدَّم في النظام الجمركي مقابل إذن التسليم الذي يصدره ${a.ar}: اعتمدوه بعد وروده.`, `Таможенная система принимает ее под деливери-ордер, который выпускает ${ruOf(a)}: утвердите после его поступления.`)
    : b(`The customs system files it against the delivery order, which ${a.en} issues when the goods arrive: approve it once the order is in.`, `يُقدَّم في النظام الجمركي مقابل إذن التسليم الذي يصدره ${a.ar} عند وصول البضاعة: اعتمدوه بعد وروده.`, `Таможенная система принимает ее под деливери-ордер, который ${ruOf(a)} выпускает по прибытии товаров: утвердите после его поступления.`);
};

/** The release, on the broker's sheet: the importer marks it, its goods and its file to close (the owner, 6 November). */
export const releaseByImporterWords = (): Bi => b("Once customs releases the goods, the importer marks it.", "حين تفرج الجمارك عن البضاعة يسجّل المستورد ذلك.", "После выпуска товаров таможней импортер это отмечает.");

/** Without the licence: the sheet goes to the brokerage's licensed brokers, who are told. */
export const onlyLicensedWords = (approver?: Bi): Bi => renderBi(msg("broker.onlyLicensedWords.1", { approver: { text: approver ?? { en: "", ar: "", ru: "" } }, approver2: { key: approver ? "yes" : "no" } }));

/** The filing package: one PDF to attach in the customs system, its checks, and each document on its own. */
export const filingPackageWords = (st: Pick<State, "orgs" | "docs">, s: Shipment, { attached, passed, toNote }: { attached: number; passed: number; toNote: number }) => ({
  sub: renderBi(msg("broker.filingPackageWords.4", { attached: { key: (attached === 1) ? "yes" : "no" }, attached2: { code: `${attached}` } })),
  passed: toNote ? fragment(msg("goods.checksCountWords.3", { passed: { code: `${passed}` } })) : renderBi(msg("broker.filingPackageWords.2", { passed: { code: `${passed}` } })),
  each: renderBi(msg("broker.filingPackageWords.3", { attached: { code: `${attached}` } })),
  // (the document by its id, named as the file names it, in its place in the sentence: "Save the commercial invoice",
  // never "Save Commercial invoice"; manual run 6, M97)
  save: (d: { id: string }) => renderBi(msg("sheet.saveDoc", { doc: { doc: d.id } }), { s, st }),
  // a record Sila made (the broker's appointment), with no file of its own: the filing package prints it (M35)
  inPackage: b("Printed in the filing package", "مطبوع في حزمة الإيداع", "Напечатано в пакете для подачи") });

/** The broker signs the declaration it approves. */
export const approveTitle = (s: Pick<Shipment, "id">): Bi => renderBi(msg("broker.approveTitle.1", { id: { code: `${s.id}` } }));

/** A shipment a client asked the brokerage to take on, opened before it answers (asked-of-you.tsx): in its requests. */
export const askedOfYouWords = (id: string) => ({
  title: renderBi(msg("broker.askedOfYouWords.1", { id: { code: `${id}` } })),
  sub: b("Your client asked you to take it on. Accept it in your requests to open its file.", "طلب منكم عميلكم تولّيها. اقبلوها في طلباتكم لتفتحوا ملفها.", "Ваш клиент попросил вас взяться за это. Примите запрос в разделе «Запросы», чтобы открыть его досье."),
  open: b("Open your requests", "افتحوا طلباتكم", "Открыть запросы") });

/** A client's past files, folded; who issues a document; when it is due (the relative day as the reader reads it). */
export const pastFilesWords = (n: number): Bi => renderBi(msg("broker.pastFilesWords.1", { n: { code: `${n}` } }));
export const issuedByWords = (org: Bi): Bi => fragment(msg("broker.issuedByWords.1", { v: { text: org } }));
export const dueWords = (when: Bi): Bi => fragment(msg("broker.dueWords.1", { when: { text: when } }));
/** The customs system's printout the declaration number was taken from. */
export const printoutWords = (name: string): Bi => renderBi(msg("broker.printoutWords.1", { same: { code: `${name}` } }));
/** The estimated duty column, in the home currency. */
export const dutyEstWords = (): Bi => b(`Duty, est. (${HOME.currency.code})`, `الرسوم التقديرية (${HOME.currency.ar})`, `Пошлина, оценка (${HOME.currency.code})`);
/** A tariff code the brokerage used on earlier files. */
export const usedBeforeWords = (n: number): Bi => b(`used on ${countOf("earlierFile", n).en}`, `استُخدم في ${countOf("earlierFile", n, "of").ar}`, `использован в ${ruOf(countOf("earlierFile", n))}`);

/** The filing package: one PDF with the check report, the values and the signed documents. */
export const packageIntroWords = (n: number): Bi => b(`The check report, the declaration values and the ${n === 1 ? "signed document" : `${countOf("signedDocument", n).en}`}, as one PDF to attach to the declaration in the customs system.`, `تقرير الفحص وقيم البيان ${n === 1 ? "والمستند الموقّع" : `والمستندات الموقّعة (${n})`}، في ملف PDF واحد يُرفق بالبيان في النظام الجمركي.`, `Отчет о проверке, значения декларации и ${n === 1 ? "подписанный документ" : ruOf(countOf("signedDocument", n))} в одном PDF для приложения к декларации в таможенной системе.`);
export const packageVerifyWords = (host: string): Bi => renderBi(msg("broker.packageVerifyWords.1", { host: { code: `${host}` } }));
export const attachmentOfWords = (i: number, n: number): Bi => renderBi(msg("broker.attachmentOfWords.1", { i: { code: `${i}` }, n: { code: `${n}` } }));
/** Who owes what was asked; what a client owes the brokerage; what its declarations stand at. */
export const waitingOnWords = (org: string): Bi => renderBi(msg("broker.waitingOnWords.1", { same: { code: `${org}` } }));
export const youOweWords = (n: number): Bi => renderBi(msg("label.youOwe", { n: { n } }));
export const stillNeededDocsWords = (n: number): Bi => fragment(msg("broker.stillNeededDocsWords.1", { count: counted("document", n) }));
export const preparedApprovedWords = (prepared: number, approved: number): Bi => fragment(msg("broker.preparedApprovedWords.1", { prepared: { code: `${prepared}` }, approved: { code: `${approved}` } }));

// The brokerage's desk (app/broker): its client files, and each file's next step on the card.
/** The broker's next step on a file, in plain words (shown on the desk cards). */
export function brokerNextStep(s: Shipment, st: State, me: string, now = Date.now()): { text: Bi; tone: "neutral" | "warn" | "bad" | "ok" | "mark" } {
  const k = stage(s);
  const d = declarationOf(s);
  if (k === "declared") return releaseOf(s) ? { text: b("Released by customs", "أفرجت الجمارك عن البضاعة", "Выпущено таможней"), tone: "ok" }
    : d.tempNo ? { text: renderBi(msg("broker.brokerNextStep.1", { tempNo: { code: `${d.tempNo}` } })), tone: "mark" }
    : { text: b("Approved · file it in the customs system and record its number", "معتمد · قدّموه في النظام الجمركي وسجّلوا رقمه", "Утверждено · подайте в таможенной системе и запишите номер"), tone: "mark" };
  if (k === "ready") {
    // paid for through the banks: approved once the importer's bank releases the documents to it
    const bank = docsWithBank(st, s);
    const bn = bank?.bank ? st.orgs[bank.bank]?.short : undefined;
    if (declStage(s) === "draft" && bank) return { text: b(`Approve once ${bn?.en ?? "the bank"} releases the documents`, `يُعتمد بعد أن يُفرج ${bn?.ar ?? "البنك"} عن المستندات`, `Утвердите после выдачи документов ${bn ? ruOf(bn) : "банком"}`), tone: "neutral" };
    if (declStage(s) === "draft") return { text: b("Approve the declaration", "اعتمدوا البيان", "Утвердить декларацию"), tone: "ok" };
    if (declStage(s) === "approved") return { text: b("Key into the customs system, record the number", "أدخلوه في النظام الجمركي وسجّلوا الرقم", "Внести в таможенную систему, записать номер"), tone: "ok" };
    return { text: b("Approve and sign the declaration", "اعتمدوا البيان ووقّعوه", "Утвердить и подписать декларацию"), tone: "ok" };
  }
  // (held by a body's ban: that body lifts it, nothing on the file to fix)
  if (k === "held") return { text: b("Held: a body's ban covers the goods", "موقوفة: يشمل حظرُ جهةٍ البضاعة", "Задержано: товары подпадают под запрет органа"), tone: "bad" };
  if (k === "problems") {
    const it = s.checklist.find((i) => sentBack(i));
    const who = it ? st.orgs[it.owner]?.short : undefined;
    return { text: it ? b(`${docOn(s, it.type, "short").en} to fix · ${who?.en ?? ""}`, `${docOn(s, it.type, "short").ar} للتصحيح · ${who?.ar ?? ""}`, `${ruOf(docOn(s, it.type, "short"))} к исправлению · ${who ? ruOf(who) : ""}`) : b("A check failed", "فحص لم ينجح", "Проверка не пройдена"), tone: "bad" };
  }
  const mine = s.checklist.filter((i) => i.owner === me && isActionable(i, s, now));
  const others = s.checklist.filter((i) => i.owner !== me && isOpen(i));
  if (mine.length && !others.length) { const n = itemsNamed(s, mine, "short"); return { text: b(`You owe: ${listIn(n.map((x) => x.en), "en", { and: false })}`, `عليكم: ${listIn(n.map((x) => x.ar), "ar", { and: false })}`, `За вами: ${listIn(n.map((x) => ruOf(x)), "ru", { and: false })}`), tone: "warn" }; }
  const owners = [...new Set(others.map((i) => i.owner))];
  const first = st.orgs[owners[0]]?.short;
  const n = others.length, more = owners.length - 1;
  const docsAr = countOf("document", n, "of").ar;
  const moreAr = more === 0 ? "" : ` و${arN(more, ["طرف آخر", "طرفين آخرين", "أطراف أخرى", "طرفاً آخر"])}`;
  return {
    text: b(`Waiting for ${countOf("document", n).en} from ${first?.en ?? ""}${more ? ` and ${more === 1 ? "1 other" : `${more} others`}` : ""}`, `بانتظار ${docsAr} من ${first?.ar ?? ""}${moreAr}`, `Ожидается ${ruOf(countOf("document", n))} от ${first ? ruOf(first) : ""}${more ? ` и еще ${more === 1 ? "одного" : `${more}`}` : ""}`),
    tone: "neutral" };
}

/** The broker's client files (files where this brokerage is the broker). */
export const brokerFiles = (st: State, broker: string) => st.shipments.filter((s) => s.broker === broker);

/** Files that need someone first: problems, then the broker's own documents, then ready, collecting, declared. */
const RANK = { problems: 0, held: 0, ready: 2, collecting: 3, declared: 4, cancelled: 7 } as const;

export type Client = { id: string; files: Shipment[]; open: Shipment[]; urgent: boolean; mandate?: Mandate };

/** Every client of this brokerage: anyone who appointed it, or has a file with it. Those that need the broker first. */
export function clientsOf(me: Pick<Me, "st" | "org">, now = Date.now()): Client[] {
  const st = me.st;
  const files = brokerFiles(st, me.org.id);
  const owes = (s: Shipment) => owedNow([s], me.org.id, now).length > 0;
  const rank = (s: Shipment) => (owes(s) && stage(s) !== "problems" ? 1 : RANK[stage(s)]);
  // an appointment not answered yet is a request, not a client, and so is an importer's invitation it hasn't signed
  const mandates = st.mandates.filter((m) => m.broker === me.org.id && m.state !== "requested" && !(m.state === "pending" && m.invitedBy !== me.org.id));
  const ids = [...new Set([...files.map((s) => s.importer), ...mandates.map((m) => m.importer)])];
  return ids.map((id) => {
    const mine = files.filter((s) => s.importer === id).sort((a, b) => rank(a) - rank(b) || cmpDate(a.eta, b.eta));
    return { id, files: mine, open: mine.filter((s) => openFor(st, s, me.org.id)), urgent: mine.some((s) => rank(s) <= 1), mandate: mandates.find((m) => m.importer === id) };
  }).sort((a, b) => Number(b.urgent) - Number(a.urgent) || b.open.length - a.open.length);
}
