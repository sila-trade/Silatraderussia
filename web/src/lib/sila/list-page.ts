import { ruOf } from "../i18n";
import type { Bi } from "../i18n";
import { brokerFiles, waitingOnWords } from "./broker-words";
import { docOn, postName, STAGE, STAGES, stageName } from "./catalog";
import { docsWithBank } from "./bank";
import type { Tone } from "../labels";
import { BITS_UI } from "./shell-ui";
import { dueOnWords } from "./count-words";
import { beingPrepared, byArrival, customsQuestions as questionsOnFile, dueOf, isOpen, isReleased, leavesFrom, partiesOf, progress } from "./engine";
import { fileStage } from "./view";
import { fromPlatformVesselWords, issuedByVesselWords } from "./ebl-words";
import { agenciesOn, clock } from "./env";
import { onImporterSide, openFor, partDone, seesOwnFile } from "./policy";
import type { Doc, Me, Shipment, Stage, State } from "./types";
import { stepTone } from "./plan";
import { eblHolderOf, eblOf } from "./bills";
import { keptByImporter, questionOpen, refusingBank, rowQuestion, sentBack } from "./rows";
import { isCancelled } from "./stage";

// A list of the reader's shipment files (table.tsx ShipmentTable), as data: which are still open and which in the
// archive, the tabs by stage with their counts, and the order. The list lays it out, searches it and decides nothing.

const b = (en: string, ru?: string): Bi => ({ en, ru });

export type ListTab = Stage | "all" | "archive";

/** The file list for one reader (`me`; none for a brokerage, on the importer's side of every file): its tabs, and each
 * file's place. */
export function fileList(st: State, rows: Shipment[], me?: Me, now = clock()) {
  const self = me?.org.id;
  // a file where the reader is off the importer's side (its supplier, the carrier's side): open until the goods are
  // released, in case more is asked of it, then in the archive; it reads its own part, never the importer's stages
  const away = (s: Shipment) => !!self && !onImporterSide(s, self) && self !== s.bank && self !== s.sellerBank;
  // the archive: the files that aren't open for the reader any more (policy.ts openFor), whichever side it is on
  const archived = (s: Shipment) => !openFor(st, s, self);
  const kept = rows.filter(archived).length;
  const stages = [...STAGES, ...(rows.some((s) => fileStage(st, s) === "held") ? ["held" as const] : [])];
  const tabs: { value: ListTab; label: Bi; count: number }[] = [
    { value: "all", label: b("Open", "Открытые"), count: rows.length - kept },
    ...(rows.some((s) => !away(s)) ? stages.map((k) => ({ value: k as ListTab, label: STAGE[k].label, count: rows.filter((s) => !away(s) && fileStage(st, s) === k).length })) : []),
    ...(kept ? [{ value: "archive" as const, label: b("Archive", "Архив"), count: kept }] : []),
  ];
  return {
    data: { away: new Set(rows.filter(away).map((s) => s.id)), archived: new Set(rows.filter(archived).map((s) => s.id)) },
    tabs,
    // nothing open: the archive is what there is to see
    first: (rows.length && rows.every(archived) ? "archive" : "all") as ListTab,
    /** the files a tab holds (a search looks through the archive too): the open ones by arrival, the archive latest first */
    inTab: (tab: ListTab, searching: boolean) => {
      const inIt = (s: Shipment) => tab === "archive" ? archived(s) : tab === "all" ? searching || !archived(s) : !away(s) && fileStage(st, s) === tab;
      const xs = rows.filter(inIt);
      return tab === "archive" ? xs : byArrival(xs);
    },
    empty: b("No shipments here", "Здесь нет поставок"),
    /** a file's row as the list lays it out (fileRow), off the importer's side by the reader's own part */
    row: (s: Shipment) => fileRow(st, s, me, away(s), now),
  };
}
export type FileList = ReturnType<typeof fileList>;

/**
 * A file's badge: its stage as the importer's side reads it (every document in but still at the bank: the declaration
 * waits on the bank's release, docsWithBank), or, for a company off that side (`part`), where its own part stands, as
 * its step on the file has it (plan.ts stepTone): a correction to make, a step that is its own (a document, the order,
 * the originals, the eBL to pass on, a draft dishonoured), the goods released, everything sent (policy.ts partDone), or
 * nothing needed now.
 */
export function fileBadge(st: Pick<State, "orgs" | "docs" | "bankSets" | "mandates">, s: Shipment, part?: Me, now = clock()): { tone: Tone; text: Bi } {
  if (part) {
    if (isCancelled(s)) return { tone: "neutral", text: BITS_UI.cancelled };
    // (its step first: a draft dishonoured at maturity is the seller's to act on after the goods are released)
    const tone = stepTone(s, part, now);
    if (tone === "fix") return { tone: "bad", text: s.checklist.some((i) => i.owner === part.org.id && sentBack(i)) ? BITS_UI.toCorrect : BITS_UI.needsYou };
    if (tone === "do") return { tone: "warn", text: BITS_UI.needsYou };
    if (isReleased(s)) return { tone: "ok", text: BITS_UI.done };
    return partDone(s, part.org.id) ? { tone: "ok", text: BITS_UI.documentsSent } : { tone: "neutral", text: BITS_UI.nothingNeededNow };
  }
  const k = fileStage(st, s);
  if (k === "ready" && (beingPrepared(s)) && docsWithBank(st as State, s)) return { tone: "info", text: BITS_UI.documentsAtTheBank };
  return { tone: STAGE[k].tone as Tone, text: stageName(s, k) };
}

/** A file on a list of files (table.tsx ShipmentTable): its goods, who sends it from where, who receives it where, its
 * documents checked, its badge, when it arrives. `part`: the reader is off the importer's side and reads its own part. */
export function fileRow(st: Pick<State, "orgs" | "docs" | "bankSets" | "mandates">, s: Shipment, me?: Me, part?: boolean, now = clock()) {
  const self = me?.org.id;
  // (a further supplier, whose view leaves the first supplier's place empty, sends its own goods: view.ts strangersLeft)
  const from = s.exporter || (self && s.suppliers?.includes(self) ? self : "");
  const { done, total } = progress(s);
  return {
    key: s.id, heading: s.goods, badge: fileBadge(st, s, part ? me : undefined, now),
    from: { org: from || undefined, place: leavesFrom(s) }, to: { org: s.importer, place: postName(s.post) },
    // (as the file's stage counts it: a document with the importer this party wasn't sent, or one a bank refused in
    // the seller's presentation, isn't this file's problem here)
    checked: { done, total, bad: s.checklist.some((i) => sentBack(i) && !keptByImporter(i) && !refusingBank(i)) },
    at: s.eta,
  };
}

type Asked = { s: Shipment; q: Shipment["customs"]["questions"][number] };

/** One question on a list of them (broker/questions, customs/questions): about which document, who asked, where it
 * stands, and for the broker what it still waits on. */
function questionRow(st: State, { s, q }: Asked, org: string, gov: boolean) {
  const item = s.checklist.find((i) => rowQuestion(i) === q.id);
  // a document asked for: the document answers it; words here are a reply to the officer
  const owed = !!item && isOpen(item);
  return {
    data: { file: s.id, question: q.id, owed, open: questionOpen(q) },
    about: q.type ? docOn(s, q.type, "short") : undefined,
    asker: gov ? undefined : q.org ? st.orgs[q.org]?.short : b("Customs", "Таможня"),
    state: gov ? undefined : questionOpen(q) ? b("Open", "Открыт") : b("Answered", "Отвечено"),
    waiting: gov || !owed ? undefined : item!.owner === org ? b("From you", "От вас") : b(waitingOnWords(st.orgs[item!.owner]?.short.en ?? "").en, ruOf(waitingOnWords(st.orgs[item!.owner]?.short.en ?? ""))),
    due: gov || !owed || !dueOf(item!) ? undefined : dueOnWords(dueOf(item!)!),
  };
}
export type QuestionRow = ReturnType<typeof questionRow>;

/** The broker's questions across its files (broker/questions): open first, then the latest. */
export function brokerQuestions(st: State, org: string) {
  const all: Asked[] = st.shipments.filter((s) => s.broker === org).flatMap((s) => questionsOnFile(s).map((q) => ({ s, q })))
    .sort((x, y) => Number(questionOpen(y.q)) - Number(questionOpen(x.q)) || y.q.at.localeCompare(x.q.at));
  return {
    data: { all },
    title: agenciesOn() ? b("Government questions", "Вопросы государственных органов") : b("Customs questions", "Вопросы таможни"),
    rows: all.map((x) => questionRow(st, x, org, false)),
    empty: b("No questions", "Вопросов нет"),
  };
}

/** Customs' questions to the importer's side (customs/questions): those still waiting, and those answered. */
export function customsQuestions(st: State, files: Shipment[]) {
  const all: Asked[] = files.flatMap((s) => questionsOnFile(s).filter((q) => !q.org).map((q) => ({ s, q }))).sort((x, y) => y.q.at.localeCompare(x.q.at));
  const waiting = all.filter(({ q }) => questionOpen(q));
  return {
    data: { all, first: (waiting.length || !all.length ? "open" : "answered") as "open" | "answered" },
    // (what they are, and that the decision isn't here: the owner, c2)
    title: b("Questions to importers and brokers", "Вопросы импортерам и брокерам"),
    sub: b("Sila carries the question and the answer; customs decides in its own system.", "Sila передает вопрос и ответ; решение таможня принимает в своей системе."),
    tabs: [
      { value: "open" as const, label: b("Awaiting an answer", "Ждут ответа"), count: waiting.length, warn: waiting.length > 0 },
      { value: "answered" as const, label: b("Answered", "Отвечено"), count: all.length - waiting.length, warn: false },
    ],
    rows: (tab: "open" | "answered") => all.filter(({ q }) => (questionOpen(q)) === (tab === "open")).map((x) => questionRow(st, x, "", true)),
    empty: (tab: "open" | "answered") => tab === "open" ? b("No question awaits an answer", "Нет вопросов, ожидающих ответа") : b("No answers yet", "Ответов пока нет"),
    hint: b("Ask from a file's Questions tab.", "Задайте вопрос на вкладке «Вопросы» досье."),
  };
}

/** Every document across the reader's files (trade/documents): those it received and those it sent, the latest first,
 * each with the company it came from or went to; and eBLs another platform or a carrier's system sent it that no file
 * has claimed yet, with the sea files it may attach them to. */
export function documentsPage(st: State, org: string) {
  const files = st.shipments.filter((s) => partiesOf(s).includes(org));
  const all = files.flatMap((s) => s.docs.map((id) => ({ s, d: st.docs[id] }))).filter(({ d }) => d && d.source !== "papers")
    .sort((x, y) => y.d.at.localeCompare(x.d.at));
  const row = (tab: "sent" | "received") => ({ s, d }: { s: Shipment; d: Doc }) => ({
    data: { s, d, other: tab === "sent" ? s.importer : d.submittedBy }, name: docOn(s, d.type),
  });
  const sent = all.filter(({ d }) => d.submittedBy === org).map(row("sent")), received = all.filter(({ d }) => d.submittedBy !== org).map(row("received"));
  const loose = Object.values(st.docs).filter((d) => d.type === "EBL" && !d.shipment && eblHolderOf(d) === org);
  return {
    title: b("Sent and received", "Направленные и полученные"), sub: b("Every document across your shipment files.", "Все документы по вашим досье поставок."),
    tabs: [{ value: "received" as const, label: b("Received", "Полученные"), count: received.length }, { value: "sent" as const, label: b("Sent", "Направленные"), count: sent.length }],
    rows: { sent, received },
    loose: loose.length ? {
      title: b("eBLs to attach", "Электронные коносаменты, которые нужно привязать к досье"),
      rows: loose.map((d) => ({ data: { doc: d.id },
        // its carrier issued it into Sila from its own system, or it came from another platform
        line: eblOf(d)!.dcsa?.api ? biOf((l) => issuedByVesselWords((st.orgs[eblOf(d)!.carrier]?.name ?? eblOf(d)!.platform)[l] ?? (st.orgs[eblOf(d)!.carrier]?.name ?? eblOf(d)!.platform).en, d.vessel)) : biOf((l) => fromPlatformVesselWords(eblOf(d)!.platform[l] ?? eblOf(d)!.platform.en, d.vessel)) })),
      files: files.filter((s) => !isCancelled(s) && s.mode === "sea").map((s) => s.id),
    } : undefined,
    empty: b("Nothing here yet", "Здесь пока ничего нет"),
  };
}
export type DocumentsPage = ReturnType<typeof documentsPage>;
/** a sentence made in each language from that language's names */
const biOf = (f: (l: "en" | "ru") => Bi): Bi => b(f("en").en, ruOf(f("ru")));

/** The files in a seat's «Поставки» (the owner, m-files, c106): the broker's those it declares, every other party's those
 * it is on; of these a person sees its own, or those no one handles yet, and an administrator every one (seesOwnFile). */
export const filesOf = (me: Pick<Me, "ws" | "st" | "org" | "actor">) => {
  const p = me.st.people[me.actor.person];
  return (me.ws === "broker" ? brokerFiles(me.st, me.org.id) : me.st.shipments.filter((s) => partiesOf(s).includes(me.org.id))).filter((s) => !p || seesOwnFile(me.st, s, p));
};
