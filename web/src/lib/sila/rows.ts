import type { ChecklistItem, Doc, ItemState, Question, Request, Shipment, State } from "./types";

// The document rows' facts (docs/build/FACTS-PLAN.md): where a row stands and the document filed in it. Only these, the
// actions that write a row and the projection of who sees what read a row's state or its document; every rule, sentence,
// page and screen asks here (engine.ts holds the rest: isOpen, dueOf, isActionable).

type Row = Pick<ChecklistItem, "state"> | undefined;

/** Where a row stands: to send, sent and its reading to confirm, checked, or sent back for correction. */
export const rowStage = (it: Pick<ChecklistItem, "state">): ItemState => it.state;
/** Nothing is in yet: the row waits for its document. */
export const toSend = (it: Row) => it?.state === "to_submit";
/** Its document went back to its sender for correction (by a party, a failed check, or a bank). */
export const sentBack = (it: Row) => it?.state === "needs_correction";
/** Sent back by a failed check alone, not by a person or a bank: the broker may still declare from it (WL-09). */
export const checkSentBack = (it: Pick<ChecklistItem, "state" | "returnedBy" | "bankReturn"> | undefined) => sentBack(it) && !it!.returnedBy && !it!.bankReturn;
/** Its document is in and what Sila read of it waits for its sender to confirm. */
export const awaitsConfirm = (it: Row) => it?.state === "in_review";
/** Its document is in and confirmed (checked, where the checks read it). */
export const rowChecked = (it: Row) => it?.state === "checked";

/** A document is filed in the row (its latest version), sent back or not. */
export const docIn = (it: Pick<ChecklistItem, "doc"> | undefined) => !!it?.doc;
/** The id of the document filed in the row. */
export const rowDocId = (it: Pick<ChecklistItem, "doc"> | undefined) => it?.doc;
/**
 * A document of the file on none of its checklist rows: one a party added beyond the checklist, or an earlier version
 * of one. Customs and the agencies take none of them (gov.ts govNeeds); the file lists them apart (own-cards.ts).
 */
export const offChecklist = (s: Pick<Shipment, "checklist">, id: string) => !s.checklist.some((i) => i.doc === id);
/** The document filed in the row. */
export const rowDoc = (st: Pick<State, "docs">, it: Pick<ChecklistItem, "doc"> | undefined): Doc | undefined => (it?.doc ? st.docs[it.doc] : undefined);

// where a row came from (engine.ts isAsk: a document a company on the file requested, not one a question created)
type From = Partial<Pick<ChecklistItem, "addedBy">>;
/** A company on the file requested the document (beyond what the rules ask). */
export const isRequested = (it: From) => it.addedBy === "asked";
/** This company requested it. */
export const rowAskedBy = (it: From & Pick<ChecklistItem, "asker">, org: string | undefined) => it.addedBy === "asked" && !!org && it.asker === org;
/** Customs asked for it (a question at the declaration). */
export const customsAsked = (it: From) => it.addedBy === "customs";
/** The letter of credit calls for it. */
export const creditCalls = (it: From) => it.addedBy === "credit";
/** A bank asked for it (its own ask on the file). */
export const askedByBank = (it: From) => it.addedBy === "bank";
/** A customs question created the row, and which. */
export const fromQuestion = (it: Pick<ChecklistItem, "question"> | undefined) => !!it?.question;
export const rowQuestion = (it: Pick<ChecklistItem, "question"> | undefined) => it?.question;

// a document's versions: a corrected one supersedes the one before it
/** The version a corrected document replaced. */
export const previousVersion = (st: Pick<State, "docs">, d: Pick<Doc, "supersedes"> | undefined) => (d?.supersedes ? st.docs[d.supersedes] : undefined);
/** A document and each version it corrected, newest first: the first as issued last (a decision and the decisions
 * amending it, Решение КТС № 257, п. 41.8 пп. 10). */
export function versionsOf(st: Pick<State, "docs">, d: Doc): Doc[] {
  const out = [d];
  for (let x = previousVersion(st, d); x && !out.includes(x); x = previousVersion(st, x)) out.push(x);
  return out;
}
/** The document among `docs` that replaced the one with this id (its corrected version), if any. */
export const newerIn = <D extends Pick<Doc, "supersedes">>(docs: Iterable<D | undefined>, id: string): D | undefined => {
  for (const x of docs) if (x?.supersedes === id) return x;
  return undefined;
};
/** A corrected version of it is among `docs`. */
export const replacedIn = (docs: Iterable<Pick<Doc, "supersedes"> | undefined>, id: string) => !!newerIn(docs, id);

// customs' questions and the requests sent for documents
/** A question customs asked that isn't answered yet. */
export const questionOpen = (q: Pick<Question, "state"> | undefined) => q?.state === "open";
/** A request for documents still open (its documents not all in, nor withdrawn), or done. */
export const requestOpen = (r: Pick<Request, "state"> | undefined) => r?.state === "open";
export const requestDone = (r: Pick<Request, "state"> | undefined) => r?.state === "done";

// a row's own records: read here, so whether one applies is decided in one place
/** Why the row's document was sent back (or the customs question it answers). */
export const rowReason = (it: Pick<ChecklistItem, "reason"> | undefined) => it?.reason;
/** Who sent it back for correction, by hand, and when (a bank's refusal too). */
export const sentBackBy = (it: Pick<ChecklistItem, "returnedBy"> | undefined) => it?.returnedBy;
export const sentBackAt = (it: Pick<ChecklistItem, "returnedAt"> | undefined) => it?.returnedAt;
/** The bank that refused it in a presented set. */
export const refusingBank = (it: Pick<ChecklistItem, "bankReturn"> | undefined) => it?.bankReturn;
/** In this party's view: the document is in, with the importer, and not released to it. */
export const keptByImporter = (it: Pick<ChecklistItem, "held"> | undefined) => !!it?.held;
/** The amendment of a credit its applicant asked the bank for, until the bank sends one: its record. */
export const amendmentAsked = (it: Pick<ChecklistItem, "amendAsked"> | undefined) => it?.amendAsked;
/** Under a credit, what the broker asked the importer to have corrected in a document presented to the bank, and the
 * importer's answer. */
export const brokerRequest = (it: Pick<ChecklistItem, "brokerAsk"> | undefined) => it?.brokerAsk;
/** The broker's request still waiting on the importer's answer. */
export const brokerAskOpen = (it: Pick<ChecklistItem, "brokerAsk"> | undefined) => !!it?.brokerAsk && !it.brokerAsk.answer;
/** A point the importer added to the seller's correction of a document the bank refused. */
export const addedPoint = (it: Pick<ChecklistItem, "alsoAsked"> | undefined) => it?.alsoAsked;
/** The credit's bank declined the last amendment asked of it (its reference, its reason), until another is asked or sent. */
export const amendmentDeclined = (it: Pick<ChecklistItem, "amendDeclined"> | undefined) => it?.amendDeclined;
/** The bank that asked for it, and when it was asked of its sender. */
export const askingBank = (it: Pick<ChecklistItem, "askedBy"> | undefined) => it?.askedBy;
export const rowAskedAt = (it: Pick<ChecklistItem, "askedAt"> | undefined) => it?.askedAt;
/** Asked by customs with the importer to decide: who issues it, until the importer's side asks them. */
export const toAskOf = (it: Pick<ChecklistItem, "from"> | undefined) => it?.from;
/** Its asker opened what was sent for it: the record. */
export const askerOpened = (it: Pick<ChecklistItem, "opened"> | undefined) => it?.opened;
/** The other companies its asker or sender shared it with. */
export const rowSharedWith = (it: Pick<ChecklistItem, "sharedWith"> | undefined) => it?.sharedWith ?? [];
/** A question's answer and the conversation after it: their records. */
export const questionAnswer = (q: Pick<Question, "answer"> | undefined) => q?.answer;
export const questionThread = (q: Pick<Question, "thread"> | undefined) => q?.thread ?? [];
/**
 * A question's conversation, in order: the question, then each reply, the asker's (the officer who asked, the only one
 * of its side who replies, policy.ts canReplyQuestion) or the importer's side's. An answer given before any reply
 * (answerQuestion) is a reply like the others, and one recorded with a reply (replyQuestion) is that reply, said once.
 * Every screen showing a question reads it (manual run E3: customs followed an answer up, and the answer went from the
 * conversation on the file, and the question lists showed the answer alone, never the follow-up).
 */
export const questionMessages = (q: Pick<Question, "by" | "at" | "text" | "answer" | "thread">) => {
  const thread = q.thread ?? [], a = q.answer;
  const answer = a && !thread.some((x) => x.at === a.at && x.by === a.by && x.text.en === a.text.en) ? [{ by: a.by, at: a.at, text: a.text, doc: a.doc, asker: false }] : [];
  const replies = [...answer, ...thread.map((x) => ({ by: x.by, at: x.at, text: x.text, doc: x.doc, asker: x.by === q.by }))].sort((x, y) => x.at.localeCompare(y.at));
  return [{ by: q.by, at: q.at, text: q.text, doc: undefined as string | undefined, asker: true }, ...replies];
};
/** A request's link: e-mailed, opened, reminded, open until, and whether it was withdrawn, declined or taken back. */
export const requestSent = (r: Pick<Request, "sent"> | undefined) => r?.sent;
export const requestOpened = (r: Pick<Request, "opened"> | undefined) => r?.opened;
export const requestReminded = (r: Pick<Request, "reminded"> | undefined) => r?.reminded;
export const requestUntil = (r: Pick<Request, "until"> | undefined) => r?.until;
export const requestWithdrawn = (r: Pick<Request, "withdrawn"> | undefined) => r?.withdrawn;
export const requestDeclined = (r: Pick<Request, "declined"> | undefined) => r?.declined;
export const requestTakenBack = (r: Pick<Request, "takenBack"> | undefined) => r?.takenBack;

// what the file asks beyond its rows
/** The broker confirmed the goods' codes: its record (who, when). */
export const codesConfirmed = (s: Pick<Shipment, "codes">) => s.codes;
/** A document the rules make optional was asked for on this file all the same. */
export const optionalAsked = (s: Pick<Shipment, "asked">, rule: string | undefined) => !!rule && !!s.asked?.includes(rule);
