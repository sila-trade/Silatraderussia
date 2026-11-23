import { msg, renderBi } from "./msg";
import { type Bi, listBi, ruOf } from "../i18n";
import { fmtDate, fmtMoney } from "../format";
import { answersCall, bankCalls, bankSetDocs, creditCurrency, creditOf, eucp, notIn, shortList } from "./bank";
import { setCard, setPage } from "./bank-card";
import { actMeta, adviceWords, calledForBy, collectionTermsLine, draweeSaidWords, notToPick, toBankLabel } from "./bank-words";
import { DOC, docAs, docOn } from "./catalog";
import { withVersion } from "./doc-words";
import { metaLine, onePage, pageNames, pageThings, type Meta, type PageBlock } from "./page";
import type { Actor } from "./policy";
import type { BankSet, Shipment, State } from "./types";
import { actsOf, adviceOf, instructionOf, maturityAnswer, paperInOf, presentedOn, receivedOf, replacementOf, setOriginalsSent, shortIn, shortOf, shortSent, waiverOf } from "./money";

const b = (en: string, ar: string, ru?: string): Bi => ({ en, ar, ru });

// A document set's own page (bank-set.tsx BankSetPrint) as data (page.ts): its heading, where it stands at the bank, Sila's
// pre-check for the seller who made it, and the set as printed. The page draws it; the walks read it at every step of
// every generated file, in both languages, with the page checks (text-props.ts saidTwiceOnPage, dayTwice), and onePage
// says each thing once.

type Row = NonNullable<PageBlock["rows"]>[number];

/** A finished line in both languages, as the page lays out every other (page.ts metaLine). */
const lineOf = (m: Meta): Bi => b(metaLine(m, "en", (x) => fmtDate(x, "en")), metaLine(m, "ar", (x) => fmtDate(x, "ar")), metaLine(m, "ru", (x) => fmtDate(x, "ru")));
/** Where the set stands at the bank, row by row as the card lists it: presented, the originals sent and received, what the
 * collecting bank advised it lacks, each act the bank recorded (its advice, the applicant's waiver and the drawee's answer
 * after the act they follow), and the set that replaced it; then the seller's instruction to its bank. */
function atBankRows(st: State, s: Shipment, set: BankSet, org: string, a: Actor): Row[] {
  const m = setCard(st, s, set, org, a);
  if (!m || !set.to) return [];
  const w = m.words, bank = st.orgs[set.to]?.short, person = (id: string) => st.people[id]?.name;
  const out: Row[] = [];
  out.push({ kind: "presented", heading: w.presentedTo, meta: { who: w.presentedBy, at: presentedOn(set) } });
  if (setOriginalsSent(set)) out.push({ kind: "originals sent", heading: w.originalsSent!, meta: { who: st.orgs[s.exporter]?.short, ref: setOriginalsSent(set)!.ref || undefined, at: setOriginalsSent(set)!.at } });
  // (under eUCP the presentation in Sila is received at once: the paper, if sent beside it, is its own row)
  if (receivedOf(set)) out.push({ kind: "received", heading: w.received!, meta: { who: bank, ref: (!(eucp(st, s) && paperInOf(set)) && receivedOf(set)!.ref) || undefined, at: receivedOf(set)!.at } });
  if (eucp(st, s) && paperInOf(set)) out.push({ kind: "received", heading: b("Paper originals received", "استُلمت الأصول الورقية", "Бумажные оригиналы получены"), meta: { who: bank, ref: paperInOf(set)!.ref || undefined, at: paperInOf(set)!.at } });
  if (shortOf(set)) out.push({ kind: "short", heading: b("Advised: not as the collection instruction lists them", "أُبلغ: ليست كما تذكرها تعليمات التحصيل", "Уведомлено: не соответствуют перечню в инкассовом поручении"), meta: { who: bank, at: shortOf(set)!.at },
    more: [shortList(st, s, set),
      // (each a finished line as every other lays it out, who · reference · day: never a time where the rest give a day)
      shortSent(set) && lineOf({ status: w.shortSent!, ref: shortSent(set)!.ref || undefined, at: shortSent(set)!.at }),
      shortIn(set) && lineOf({ status: b("Received", "استُلمت", "Получено"), ref: shortIn(set)!.ref || undefined, at: shortIn(set)!.at })].filter((t): t is Bi => !!t) });
  const adv = m.seesAdvice ? adviceWords(st, s, set) : undefined;
  const adviceRow = (): Row => ({ kind: "advice", heading: adv!.title, line: adv!.asks, meta: { ref: adviceOf(set)!.ref || undefined, at: adviceOf(set)!.at } });
  const waiverRow = (): Row => ({ kind: "waiver", heading: w.waiver!, meta: { who: person(waiverOf(set)!.by), at: waiverOf(set)!.at } });
  const draweeRow = (due: boolean): Row => { const d = (due ? maturityAnswer(set) : set.drawee)!;
    return { kind: "drawee", heading: draweeSaidWords(st, s, set, due, org)!, meta: { who: person(d.by), at: d.at }, more: d.reason ? [b(d.reason, d.reason)] : undefined }; };
  const acts = actsOf(set) ?? [];
  // the seller's instruction to its bank, once it went unpaid: in its place, after the acts recorded when it was given and
  // before the one the bank recorded on it (manual run E6, F19: it showed under the second refusal it came before)
  const ins = instructionOf(set), instructionRow: Row | undefined = ins && w.instructionBy ? { kind: "instruction", heading: w.instructionBy, line: w.instruction, meta: { at: ins.at } } : undefined;
  // (an event shows after the last act recorded before it)
  const after = (i: number, at: string) => at >= acts[i].at && (i === acts.length - 1 || acts[i + 1].at > at);
  acts.forEach((x, i) => {
    const returned = x.docs?.length ? listBi(x.docs.map((d) => docAs(s, st.docs[d]) ?? b(d, d)), { things: true }) : undefined;
    const inline = adv && m.advisedBy === i;
    // (its badge where it refused or released the documents; the advice that went with it, to open)
    const kind = x.kind === "discrepant" ? "refused" : x.kind === "released" || x.kind === "accepted" ? "released" : "act";
    out.push({ kind: inline ? `${kind} with advice` : kind, heading: w.acts[i], meta: actMeta(x, bank),
      more: [x.note ? b(x.note, x.note) : undefined, returned && renderBi(msg("setPage.atBankRows.1", { returned: { text: returned } })), inline ? adv!.inline : undefined].filter((t): t is Bi => !!t) });
    if (adv && m.advisedBy === -1 && after(i, adviceOf(set)!.at)) out.push(adviceRow());
    if (m.waiverAfter === i && waiverOf(set)) out.push(waiverRow());
    if (set.drawee && after(i, set.drawee.at)) out.push(draweeRow(false));
    if (maturityAnswer(set) && after(i, maturityAnswer(set)!.at)) out.push(draweeRow(true));
    if (instructionRow && ins && i === (ins.after ?? acts.length) - 1) out.push(instructionRow);
  });
  if (waiverOf(set) && m.waiverAfter === -1) out.push(waiverRow());
  if (replacementOf(set)) out.push({ kind: "replaced", heading: w.replaced! });
  return out;
}

/** The set's page, block by block, for one reader; undefined where the set isn't theirs. */
export function bankSetPage(st: State, s: Shipment, set: BankSet, org: string, a: Actor): PageBlock[] | undefined {
  const page = setPage(st, s, set, org);
  if (!page) return undefined;
  const m = setCard(st, s, set, org, a), w = m?.words;
  const k = s.payment === "lc";
  const terms = m?.terms ? collectionTermsLine(s) : undefined;
  const rows: Row[] = [...atBankRows(st, s, set, org, a),
    // the seller's instruction is for its bank: the importer sees what it is asked (the amount, the charges, the tenor)
    ...(terms ? [{ kind: "terms", heading: b("Collection instruction", "تعليمات التحصيل", "Инкассовое поручение"), line: terms }] : [])];
  const blocks: PageBlock[] = [
    { id: "the set's heading", shown: true, title: page.words.title, line: page.words.sub, act: true },
    { id: "at the bank", shown: !!m, title: b("At the bank", "لدى البنك", "В банке"), line: w?.sub, rows: rows.length ? rows : undefined,
      text: m?.toEndorse ? [w!.toEndorse] : undefined,
      act: m && (m.present || m.acts.length || m.sendAdvice || m.sendOriginals || m.receiveOriginals || m.instruct || m.waiver || m.presentation) ? true : undefined,
      // (the forms it carries that a step's link names: the bank's request, the originals sent; bank-acts.tsx SetAtBank)
      ...(m?.sendAdvice || m?.sendOriginals ? { places: [...(m.sendAdvice ? ["advice"] : []), ...(m.sendOriginals ? ["set-originals"] : [])] } : {}) },
    // Sila's own pre-check is for the seller making the set: the bank examines the documents itself, and the set's PDF
    // carries the documents alone
    { id: "against the terms", shown: set.terms.length > 0 && set.org === org,
      title: k ? b("Against the credit's terms", "مقابل شروط الاعتماد", "По условиям аккредитива") : b("Checks", "الفحوصات", "Проверки"),
      rows: set.terms.map((r) => ({ kind: r.ok === null ? "not checked" : r.ok ? "agrees" : "differs", heading: r.label, line: r.detail })) },
    // the set as printed: its cover (the case, the parties, the documents with their fingerprints, the reference to verify)
    // and every document in it, the record itself
    { id: "the set as printed", shown: true, card: page },
  ];
  return onePage(blocks, pageNames(st, s), pageThings(s));
}

/**
 * Making a set for the bank (bank-set.tsx BankSetMaker), as data: what the page says it is for, the documents to pick
 * (each with its number, sender and day, and whether the credit calls for it or a collection usually lists it; those
 * called for that aren't the maker's to pick, and why), and the credit or the bank it goes to.
 */
export function setMakerPage(st: State, s: Shipment, org: string): PageBlock[] {
  const lc = s.payment === "lc", k = creditOf(st, s);
  const docs = bankSetDocs(st, s), calls = bankCalls(st, s);
  const money = (n: number) => fmtMoney(n, k?.currency ?? creditCurrency(st, s), "en");
  const own = org === s.exporter && s.sellerBank ? st.orgs[s.sellerBank] : undefined;
  const blocks: PageBlock[] = [
    { id: "the heading", shown: true, title: b("Document set for the bank", "مجموعة مستندات للبنك", "Комплект документов для банка"), act: true,
      line: lc ? b("Pick the documents to present under the credit. Sila puts them in one PDF with a schedule and a reference the bank can verify.", "اختاروا المستندات لتقديمها بموجب الاعتماد. تضعها صلة في ملف PDF واحد مع بيان بها ومرجع يتحقق منه البنك.", "Выберите документы для представления по аккредитиву. Sila объединит их в один PDF с описью и номером, который банк может проверить.")
        : b("Pick the documents to send for collection. Sila puts them in one PDF with a schedule and a reference the bank can verify.", "اختاروا المستندات لإرسالها للتحصيل. تضعها صلة في ملف PDF واحد مع بيان بها ومرجع يتحقق منه البنك.", "Выберите документы для направления на инкассо. Sila объединит их в один PDF с описью и номером, который банк может проверить.") },
    { id: "the documents", shown: true, title: b("Documents", "المستندات", "Документы"), act: true,
      rows: [...docs.map((d) => {
        const called = calls.some((t) => answersCall(t, d.type)) && (k?.calls || !lc);
        return { kind: "to pick", key: d.id, heading: withVersion(docAs(s, d), d.version),
          meta: { ref: d.number, who: st.orgs[d.submittedBy]?.short, at: d.date },
          more: called ? [k?.calls ? calledForBy(k.ref ?? "") : b("Usually listed", "يُذكر عادة", "Обычно указывается")] : undefined };
      }), ...notIn(st, s, docs.map((d) => d.id)).map((t) => ({ kind: "not to pick", key: t, heading: docOn(s, t), line: notToPick(st, s, t) }))] },
    { id: "the bank", shown: true, title: k ? DOC.LC.name : b("The bank", "البنك", "Банк"), act: true,
      rows: [
        ...(k ? [{ kind: "fact", heading: b("Number", "الرقم", "Номер"), line: b(k.ref ?? "", k.ref ?? "") }] : []),
        ...(k?.bank ? [{ kind: "fact", heading: b("Issuing bank", "البنك المصدر", "Банк-эмитент"), line: k.bank }] : []),
        ...(k?.amount !== undefined ? [{ kind: "fact", heading: b("Amount", "المبلغ", "Сумма"), line: b(money(k.amount), money(k.amount)) }] : []),
        ...(k?.expiry ? [{ kind: "fact", heading: b("Expiry", "انتهاء الصلاحية", "Срок действия"), line: b(fmtDate(k.expiry, "en"), fmtDate(k.expiry, "ar"), fmtDate(k.expiry, "ru")) }] : []),
        ...(k?.availableWith ? [{ kind: "fact", heading: b("Available with", "متاح لدى", "Исполняется в"), line: b(k.availableWith, k.availableWith) }] : []),
        ...(s.bank && org === s.exporter ? [{ kind: "fact", heading: toBankLabel(s), line: st.orgs[s.bank]?.short }] : []),
        // the seller's own bank, if it presents through one, is asked once, when it presents the set
        ...(own ? [{ kind: "fact", heading: b("Through your bank", "عبر بنككم", "Через ваш банк"), line: own.short }] : []),
      ].filter((r) => !!r.line),
      text: [org === s.exporter && s.bank ? b("The set keeps each document at the version picked. You present it from the next page.", "تحتفظ المجموعة بكل مستند بالإصدار المختار، وتقدّمونها من الصفحة التالية.", "Комплект сохраняет каждый документ в выбранной версии. Вы представляете его на следующей странице.")
        : b("The set keeps each document at the version picked. It is recorded in the file's history.", "تحتفظ المجموعة بكل مستند بالإصدار المختار، وتُسجَّل في سجل الملف.", "Комплект сохраняет каждый документ в выбранной версии. Он записывается в истории досье.")] },
  ];
  return onePage(blocks, pageNames(st, s), pageThings(s));
}
