import type { Bi } from "../i18n";

// Every e-mail the workflow sends, by kind: what the reader is asked to do and the button that takes them there. The
// subject and the line under it come from the event itself (actions.ts, notify); the server lays them out with the
// file they are about (server/src/mail/templates.ts). One template per kind, in Arabic and English.

const b = (en: string, ar: string, ru?: string): Bi => ({ en, ar, ru });

export type MailKind =
  | "request" | "invite_client" | "invite_broker" | "registered" | "appointed" | "appointment_asked" | "appointment_answered" | "new_file" | "order" | "order_change" | "amendment" | "documents_asked" | "reminder"
  | "received" | "released" | "correction" | "ready" | "approve" | "bill_of_lading" | "ebl" | "bank" | "bank_act" | "collection_asked" | "presented" | "paid" | "decision" | "customs_file"
  | "question" | "answered" | "agency_file" | "message" | "verification" | "account" | "update" | "digest" | "clearance_asked" | "broker_named" | "declined";

/** `seat`: what someone working in Sila is asked instead, where a link party is asked something else. */
export type MailTemplate = { ask?: Bi; cta: Bi; seat?: { ask?: Bi; cta: Bi } };

export const MAIL: Record<MailKind, MailTemplate> = {
  request: { ask: b("Open your link to see what is asked of you and send it there. You don't need an account.", "افتحوا رابطكم لتروا ما يُطلب منكم وأرسلوه من خلاله. لا تحتاجون إلى حساب."), cta: b("Send the documents", "أرسلوا المستندات") },
  invite_client: { ask: b("Register your company on Sila, then sign the appointment. Your broker sees your files once you appoint it.", "سجّلوا شركتكم في صلة ثم وقّعوا التفويض. يرى مخلّصكم ملفاتكم بعد أن تفوّضوه."), cta: b("Register and appoint", "سجّلوا وفوّضوا") },
  invite_broker: { ask: b("Register your brokerage on Sila to answer your client's appointment. Once you accept it, its files and company papers reach you in Sila. Sila is free for customs brokers.", "سجّلوا مكتبكم في صلة للردّ على تفويض عميلكم. وعند قبولكم له تصلكم ملفاته وأوراق شركته في صلة. صلة مجانية للمخلّصين الجمركيين."), cta: b("Register your brokerage", "سجّلوا مكتبكم") },
  registered: { cta: b("Open Sila", "افتحوا صلة") },
  appointed: { ask: b("Your client's company papers are in Sila, and its shipment files reach you there.", "أوراق شركة عميلكم في صلة، وتصلكم ملفات شحناته من خلالها."), cta: b("Open your client", "افتحوا ملف العميل") },
  appointment_asked: { ask: b("Your client hears your answer.", "يصل ردّكم إلى عميلكم."), cta: b("Answer the request", "أجيبوا عن الطلب") },
  appointment_answered: { cta: b("Open Sila", "افتحوا صلة") },
  clearance_asked: { ask: b("Name the customs brokerage that clears this shipment: one on Sila, or by its e-mail. One the importer appointed already takes the shipment once it accepts; one new to the importer is appointed by it first.", "سمّوا مكتب التخليص الجمركي الذي يخلّص هذه الشحنة: مكتباً في صلة أو ببريده الإلكتروني. يتسلّم الشحنة عند قبوله مكتبٌ فوّضه المستورد من قبل، ومكتب جديد عليه يفوّضه أولاً."), cta: b("Name the broker", "سمّوا المخلّص") },
  broker_named: { ask: b("Its appointment covers every shipment you give it, until either of you ends it.", "يغطّي تفويضه كل شحنة تسلّمونها إليه، حتى ينهيه أحد الطرفين."), cta: b("Sign the appointment", "وقّعوا التفويض", "Подписать назначение") },
  new_file: { ask: b("Open the file to see its documents and what is still to come.", "افتحوا الملف لتروا مستنداته وما بقي منها."), cta: b("Open the file", "افتحوا الملف", "Открыть досье") },
  order: { ask: b("Read the order in Sila, then accept it or decline it. Your documents are asked once you accept it.", "اقرؤوا الطلب في صلة، ثم اقبلوه أو اعتذروا عنه. وتُطلب منكم مستنداتكم بعد قبوله."), cta: b("Read the order", "اقرؤوا الطلب") },
  // (the notice above it says the order stands until the supplier answers: said once)
  order_change: { ask: b("Read the change in Sila, then accept it or decline it.", "اقرؤوا التغيير في صلة، ثم اقبلوه أو اعتذروا عنه."), cta: b("Read the change", "اقرؤوا التغيير") },
  // (the line above it names what is asked: "Issue the delivery order into this file"; the ask said "Upload to the file"
  // with nothing to upload, the review of 10 November)
  // (an amendment to a letter of credit, which the beneficiary accepts or rejects, UCP 600 Art. 10: the line above says so
  // and that the credit stands until it does; it went as "documents asked", whose ask said to upload what is above, manual
  // run 2, 15 November)
  amendment: { cta: b("Open the amendment", "افتحوا التعديل") },
  documents_asked: { ask: b("Upload what is asked above to the file in Sila. Sila checks each document as it comes in.", "ارفعوا المطلوب أعلاه إلى الملف في صلة. وتفحص صلة كل مستند عند وصوله."), cta: b("Send the documents", "أرسلوا المستندات") },
  reminder: { ask: b("Send them in Sila so the shipment isn't held up.", "أرسلوها في صلة كي لا تتأخر الشحنة."), cta: b("Send the documents", "أرسلوا المستندات") },
  received: { ask: b("Review it, then send it on to the parties who use it.", "راجعوا المستند ثم أرسلوه إلى الأطراف التي تستخدمه."), cta: b("Review and send", "راجعوا وأرسلوا") },
  released: { ask: b("The documents are in the file for you now.", "المستندات في الملف لكم الآن."), cta: b("Open the documents", "افتحوا المستندات") },
  correction: { ask: b("Send a corrected version to the file. The earlier one stays on the record.", "أرسلوا نسخة مصححة إلى الملف. وتبقى السابقة في السجل."), cta: b("Send the correction", "أرسلوا التصحيح") },
  ready: { ask: b("Prepare the declaration from the file's declaration sheet, then file it in the customs system.", "أعدّوا البيان من ورقة البيان في الملف، ثم قدّموه في النظام الجمركي."), cta: b("Open the declaration sheet", "افتحوا ورقة البيان") },
  // (the licensed broker asked to approve what a colleague prepared: never told to prepare it, audit 15 November)
  approve: { ask: b("Review what you sign, the values and the documents as filed, then approve and sign the declaration.", "راجعوا ما توقّعونه، القيم والمستندات كما تُقدَّم، ثم اعتمدوا البيان ووقّعوه."), cta: b("Open the declaration sheet", "افتحوا ورقة البيان") },
  bill_of_lading: { ask: b("Open the transport document in the file to see what is asked.", "افتحوا مستند النقل في الملف لتروا المطلوب."), cta: b("Open the transport document", "افتحوا مستند النقل") },
  ebl: { ask: b("Open it in Sila to see the title, its holder and what you can do with it.", "افتحوه في صلة لتروا الملكية وحامله وما يمكنكم فعله به."), cta: b("Open the eBL", "افتحوا سند الشحن الإلكتروني") },
  bank: { ask: b("Open the exchange space to see what was shared with you and upload what is asked.", "افتحوا مساحة التبادل لتروا ما أُرسل إليكم وترفعوا المطلوب."), cta: b("Open the exchange space", "افتحوا مساحة التبادل"),
    seat: { ask: b("Open the file in Sila to see the documents and record what you do, with your reference.", "افتحوا الملف في صلة لتروا المستندات وتسجّلوا ما تقومون به مع مرجعكم."), cta: b("Open the file", "افتحوا الملف", "Открыть досье") } },
  bank_act: { ask: b("Open the documents presented to you and record what you do with them, with your reference.", "افتحوا المستندات المقدّمة إليكم وسجّلوا ما تفعلونه بها، مع مرجعكم."), cta: b("Open the documents", "افتحوا المستندات") },
  // (the line above it says the documents come once the bank agrees: said once, run K, 10 November)
  collection_asked: { ask: b("Agree to handle the collection under your reference, or decline it with your reason.", "اقبلوا التحصيل بمرجعكم، أو اعتذروا عنه مع ذكر السبب."), cta: b("Open", "افتحوا", "Открыть") },
  presented: { ask: b("Open the documents, then answer your bank in Sila. It acts on your answer and records what it does.", "افتحوا المستندات، ثم أجيبوا بنككم في صلة. ويتصرف بناءً على إجابتكم ويسجّل ما يفعله."), cta: b("Open the documents", "افتحوا المستندات") },
  paid: { ask: b("Confirm in Sila once the money reaches your account. You are then asked for your shipping documents.", "أكّدوا في صلة بعد وصول المبلغ إلى حسابكم. ثم تُطلب منكم مستندات الشحن."), cta: b("Confirm the payment", "أكّدوا الدفعة") },
  decision: { ask: b("Open the file to see the decision and what follows from it.", "افتحوا الملف لتروا القرار وما يترتب عليه."), cta: b("Open the file", "افتحوا الملف", "Открыть досье") },
  customs_file: { ask: b("Open the file at your post to see its documents and checks.", "افتحوا الملف في مركزكم لتروا مستنداته وفحوصه."), cta: b("Open the file", "افتحوا الملف", "Открыть досье") },
  question: { ask: b("Answer in the file. A document asked for goes into the file like any other.", "أجيبوا في الملف. ويُرفع المستند المطلوب إلى الملف كأي مستند آخر."), cta: b("Answer the question", "أجيبوا عن السؤال") },
  answered: { cta: b("Read the answer", "اقرؤوا الإجابة") },
  agency_file: { ask: b("Open the file to check the goods your agency approves.", "افتحوا الملف لفحص البضاعة التي تعتمدها جهتكم."), cta: b("Open the file", "افتحوا الملف", "Открыть досье") },
  message: { ask: b("Reply in Sila, where the conversation stays with the file.", "ردّوا في صلة، حيث تبقى المحادثة مع الملف."), cta: b("Read the message", "اقرؤوا الرسالة") },
  verification: { cta: b("Open Sila", "افتحوا صلة") },
  account: { cta: b("Open Sila", "افتحوا صلة") },
  update: { cta: b("Open the file", "افتحوا الملف", "Открыть досье") },
  // a party declined what it was asked on the file (the order, a booking, a bill, a delivery order): the notice says why
  // and who names the next one; nothing was sent to correct (they went as "correction" e-mails, 9 November)
  declined: { cta: b("Open the file", "افتحوا الملف", "Открыть досье") },
  digest: { cta: b("Open Sila", "افتحوا صلة") },
};

/**
 * News about a file (a document in, an update, a message) waits a few minutes and goes out together, one e-mail to each
 * company at an address (server: mail/burst.ts), so a supplier sending six documents makes one e-mail, not six. What
 * asks the reader to act goes at once, each its own e-mail: a party named on a file or asked for documents (its link),
 * a correction, a question, documents presented to a bank, the declaration ready; and a reminder, what joins companies
 * (invitations, appointments, verification), the account's own e-mails and the day's. Customs and the agencies are not
 * e-mailed about files (actions.ts notify): customs_file and agency_file only name e-mails sent before that.
 */
export const AT_ONCE: ReadonlySet<MailKind> = new Set<MailKind>(["order", "order_change", "amendment", "documents_asked", "correction", "question", "ready", "approve", "bank", "bank_act", "collection_asked", "presented", "paid", "decision", "bill_of_lading", "ebl",
  "new_file", "customs_file", "agency_file", "reminder", "declined", "invite_client", "invite_broker", "registered", "appointed", "appointment_asked", "appointment_answered", "verification", "account", "digest", "clearance_asked", "broker_named"]);

/** Of several e-mails sent as one, the kind whose ask and button lead it: what asks the reader to act, before news. */
export const LEADS: readonly MailKind[] = ["correction", "declined", "question", "order", "order_change", "amendment", "documents_asked", "received", "bank_act", "collection_asked", "presented", "paid", "decision", "ready", "approve", "bill_of_lading", "ebl", "bank", "request", "released", "customs_file", "agency_file", "answered", "message", "new_file", "update"];

/** The kind of an e-mail written before kinds existed: a request link, or a link into Sila. */
export const mailKind = (m: { kind?: MailKind; token?: string; lines?: Bi[] }): MailKind => m.kind ?? (m.token ? "request" : m.lines?.length ? "digest" : "update");
