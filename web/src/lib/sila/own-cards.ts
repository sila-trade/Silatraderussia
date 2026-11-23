import { msg, renderBi } from "./msg";
import { arFem, type Bi, ruOf } from "../i18n";
import { fmtDate } from "../format";
import { advanceWords, financingWords } from "./acts-words";
import { askedByWords, askedOnWords } from "./bank-words";
import { docOn } from "./catalog";
import { openOfWords } from "./count-words";
import { endingOf, stepNow } from "./ending";
import { askedOfImporter, customsQuestions, declarationOf, isOpen, partDocs, partiesOf } from "./engine";
import { creditTermsCard } from "./file-page";
import { aboutDocWords, declarationCardWords, heldByWords, nowWords, versionNote } from "./file-words";
import { type Actor, anotherBankFor, canAnswerFinancing, canAskFinancing, canMarkPaid, canRecordSale, financeable } from "./policy";
import type { Shipment, State } from "./types";
import { newerIn, offChecklist, questionOpen, rowAskedAt, rowDoc } from "./rows";
import { advanceReceivedOf, advanceSentOf, financingAnswer, financingGranted, financingOf } from "./money";

// The own file's other cards (file-view.tsx and its parts), as one reader on the importer's side sees them: each one's
// words, said where the card says them. The screens lay them out with their forms and decide nothing; the walks read
// the same with the page (own-page.ts).

const b = (en: string, ar: string, ru?: string): Bi => ({ en, ar, ru });

/** Paid in advance, the importer's "I have paid" (advance-payment.tsx): only where the file's next step isn't already
 * the payment (`inStep`), and until it has said so. */
export function advanceCard(st: State, s: Shipment, a: Actor, inStep: boolean) {
  if (s.payment !== "advance" || a.org !== s.importer || advanceReceivedOf(s) || advanceSentOf(s) || !canMarkPaid(st, s, a) || inStep) return undefined;
  const w = advanceWords(st, s);
  return { title: b("Your payment", "دفعتكم", "Ваш платеж"), line: w.paid, ask: w.askPaid };
}
export type AdvanceCard = NonNullable<ReturnType<typeof advanceCard>>;

/** The declaration card (file-view.tsx DeclarationCard): its state, who files it, who prepared and approved it. */
export function declarationCard(st: State, s: Shipment) {
  const d = declarationOf(s), w = declarationCardWords(s), name = (p?: string) => (p ? st.people[p]?.name : undefined);
  return {
    data: { prepared: name(d.preparedBy), approved: name(d.approvedBy) },
    title: b("Declaration", "البيان الجمركي", "Декларация"),
    label: w.label, by: b("Filed by the licensed broker in the customs system", "يقدّمه المخلّص المرخّص في النظام الجمركي", "Подано таможенным представителем в таможенной системе"), note: w.note,
  };
}
export type DeclarationCardModel = ReturnType<typeof declarationCard>;

/** What follows the declaration, to the goods free to sell (ending.tsx EndingCard): where it stands, and each step. */
export function endingCard(st: State, s: Shipment, now: number) {
  const steps = endingOf(st, s, now);
  if (!steps.length) return undefined;
  const cur = stepNow(steps), free = steps.find((x) => x.id === "free")?.state === "done", held = steps.filter((x) => x.state === "held");
  return {
    data: { steps, cur: cur?.id },
    title: b("To the goods free to sell", "حتى تصبح البضاعة حرة للبيع", "До разрешения продавать товары"),
    status: free ? b("Free to sell", "حرة للبيع", "Можно продавать") : cur ? nowWords(cur.name) : held.length ? heldByWords(held.map((x) => x.name)) : b("After the filing", "بعد التقديم", "После подачи"),
    // (each step as it reads: its name done once done, what it waits on, and what a body decided so far)
    steps: steps.map((x) => ({ data: { id: x.id }, name: x.state === "done" ? x.done : x.name, hint: x.hint, held: x.state === "held" ? x.rec?.what : undefined })),
  };
}
export type EndingCardModel = NonNullable<ReturnType<typeof endingCard>>;

/** Other documents (file-view.tsx DocumentsCard): those added beyond the checklist, and earlier versions. */
export function otherDocsCard(st: State, s: Shipment, org: string, ws?: string) {
  // the checklist already lists each item's current document: here, the rest
  const docs = s.docs.filter((id) => offChecklist(s, id)).map((id) => st.docs[id]).filter(Boolean).sort((x, y) => y.at.localeCompare(x.at));
  const canAdd = ws === "broker" || partiesOf(s).includes(org);
  if (!docs.length && !canAdd) return undefined;
  // an earlier version says which version replaced it
  const newer = (id: string) => newerIn(s.docs.map((x) => st.docs[x]), id);
  return {
    data: { canAdd },
    title: b("Other documents", "مستندات أخرى", "Другие документы"), sub: b("Added beyond the checklist, and earlier versions.", "ما أُضيف خارج القائمة، والإصدارات السابقة.", "Добавленные сверх перечня и прежние версии."),
    empty: docs.length ? undefined : b("None yet. Add any other document the parties need, such as a contract or an inspection report.", "لا شيء بعد. أضيفوا أي مستند آخر تحتاجه الأطراف، مثل عقد أو تقرير فحص.", "Пока нет. Добавьте любой другой документ, нужный сторонам, например договор или отчет об инспекции."),
    rows: docs.map((d) => { const n = newer(d.id); return { data: { doc: d.id, versioned: d.version > 1 || !!n }, name: docOn(s, d.type), after: n ? versionNote(n) : undefined }; }),
  };
}
export type OtherDocsCard = NonNullable<ReturnType<typeof otherDocsCard>>;

/** The credit the importer asks its bank for, and what its bank asked it for (credit-request.tsx CreditRequest). */
export function creditRequestCard(st: State, s: Shipment, org: string) {
  const asked = (s.bank ? askedOfImporter(s, s.bank) : []).sort((x, y) => Number(isOpen(y)) - Number(isOpen(x)));
  const terms = creditTermsCard(st, s, org);
  if (!terms && !asked.length) return undefined;
  return {
    terms,
    asked: asked.length ? {
      title: askedByWords(s.bank ? st.orgs[s.bank]?.short ?? b("your bank", "بنككم", "ваш банк") : b("your bank", "بنككم", "ваш банк")),
      rows: asked.map((i) => {
        const d = rowDoc(st, i);
        return { data: { key: i.key, open: isOpen(i) }, name: docOn(s, i.type),
          line: isOpen(i) || !d ? (rowAskedAt(i) ? askedOnWords(rowAskedAt(i)!) : b("Asked", "مطلوب", "Запрошено")) : renderBi(msg("link.askedItemLine.5", { fem: { key: arFem(i.label.ar) ? "yes" : "no" }, at: { date: d.at }, number: { code: d.number ? `${d.number}` : "" } })) };
      }),
    } : undefined,
  };
}
export type CreditRequestCard = NonNullable<ReturnType<typeof creditRequestCard>>;

/** The importer's financing (financing.tsx FinancingCard): where it stands and what follows (its key fact is the facts').
 * `acts`: the card carries an act of the importer's (ask for it, record the bank's decision from its letter, record the
 * sale, name another bank once declined), which its file's step leading the page names "here": the card is then drawn
 * under that step (own-page.ts), never on another tab (manual run E7: "add its approval letter here" over a page whose
 * only card for it was on the Documents tab). */
export function ownFinancingCard(st: State, s: Shipment, a: Actor) {
  if (!financeable(s) || (!financingOf(s) && !canAskFinancing(st, s, a))) return undefined;
  const acts = canAskFinancing(st, s, a) || canAnswerFinancing(st, s, a) || canRecordSale(st, s, a)
    || (!!financingOf(s) && !!financingAnswer(s) && !financingGranted(s) && a.org === s.importer && !!anotherBankFor(st, s, a));
  return { ...financingWords(st, s, a.org), fact: undefined, acts };
}

/** Questions from customs (questions.tsx Questions): who asked, about what, and whether it is answered. `ws`: the
 * reader's workspace, customs' own seeing only its own. */
export function questionsCard(st: State, s: Shipment, org: string, ws?: string) {
  const gov = ws === "customs" || ws === "agency";
  const qs = customsQuestions(s).filter((q) => (ws === "customs" ? !q.org : ws === "agency" ? q.org === org : true)).reverse();
  const open = qs.filter((q) => questionOpen(q)).length;
  return {
    title: ws === "customs" ? b("Customs questions", "أسئلة الجمارك", "Вопросы таможни") : ws === "agency" ? b("Questions", "الأسئلة", "Вопросы") : b("Government questions", "أسئلة الجهات الحكومية", "Вопросы государственных органов"),
    count: qs.length ? openOfWords(open, qs.length) : undefined,
    rows: qs.map((q) => ({
      data: { id: q.id },
      asker: gov ? undefined : q.org ? st.orgs[q.org]?.short : b("Customs", "الجمارك", "Таможня"),
      about: q.type ? aboutDocWords(docOn(s, q.type)) : undefined,
      state: questionOpen(q) ? b("Open", "مفتوح", "Открыт") : b("Answered", "تمت الإجابة", "Отвечено"),
    })),
  };
}
export type QuestionsCard = ReturnType<typeof questionsCard>;

/** The supplier's invoices as customs reads them (customs.tsx InvoiceCompare): each one, signed by whom and when. */
export function invoicesCard(st: State, s: Shipment) {
  const invs = partDocs(st, s, "INV");
  if (!invs.length) return undefined;
  return {
    rows: invs.map((inv) => {
      const by = st.people[inv.person]?.name, org = st.orgs[inv.submittedBy ?? s.exporter] ?? st.orgs[s.exporter];
      return { data: { doc: inv.id, org: org?.id }, title: b("Exporter's invoice", "فاتورة المصدّر", "Инвойс экспортера"),
        signed: b(`Signed by ${by?.en ?? ""} · ${org?.short.en ?? ""} · ${fmtDate(inv.at, "en")}`, `وقّعها ${by?.ar ?? ""} · ${org?.short.ar ?? ""} · ${fmtDate(inv.at, "ar")}`, `Подписал(а): ${by ? ruOf(by) : ""} · ${org ? ruOf(org.short) : ""} · ${fmtDate(inv.at, "ru")}`) };
    }),
  };
}
export type InvoicesCard = NonNullable<ReturnType<typeof invoicesCard>>;
