import type { Bi } from "../i18n";

// Every e-mail the workflow sends, by kind: what the reader is asked to do and the button that takes them there. The
// subject and the line under it come from the event itself (actions.ts, notify); the server lays them out with the
// file they are about (server/src/mail/templates.ts). One template per kind, in Russian and English.

const b = (en: string, ru?: string): Bi => ({ en, ru });

export type MailKind =
  | "request" | "invite_client" | "invite_broker" | "registered" | "appointed" | "appointment_asked" | "appointment_answered" | "new_file" | "order" | "order_change" | "amendment" | "documents_asked" | "reminder"
  | "received" | "released" | "correction" | "ready" | "approve" | "bill_of_lading" | "ebl" | "bank" | "bank_act" | "collection_asked" | "presented" | "paid" | "decision" | "customs_file"
  | "question" | "answered" | "agency_file" | "message" | "verification" | "account" | "update" | "digest" | "clearance_asked" | "broker_named" | "declined" | "balance"
  | "filed" | "goods_released" | "bank_decision";

/** `seat`: what someone working in Sila is asked instead, where a link party is asked something else. */
export type MailTemplate = { ask?: Bi; cta: Bi; seat?: { ask?: Bi; cta: Bi } };

export const MAIL: Record<MailKind, MailTemplate> = {
  request: { ask: b("Open your link to see what is asked of you and send it there. You don't need an account.", "Перейдите по ссылке, чтобы увидеть запрошенные документы и направить их. Регистрация не нужна."), cta: b("Send the documents", "Направить документы") },
  invite_client: { ask: b("Register your company on Sila, then sign the appointment. Your broker sees your files once you appoint it.", "Зарегистрируйте свою компанию в Sila, затем подпишите договор. Таможенный представитель увидит ваши досье после подписания договора."), cta: b("Register and appoint", "Зарегистрироваться и подписать договор") },
  invite_broker: { ask: b("Register your brokerage on Sila to answer your client's appointment. Once you accept it, its files and company papers reach you in Sila. Sila is free for customs brokers.", "Зарегистрируйте свою компанию в Sila, чтобы ответить на назначение клиента. После принятия его досье и документы компании поступят к вам в Sila. Для таможенных представителей Sila бесплатна."), cta: b("Register your brokerage", "Зарегистрировать компанию") },
  registered: { cta: b("Open Sila", "Открыть Sila") },
  appointed: { ask: b("Your client's company papers are in Sila, and its shipment files reach you there.", "Документы компании вашего клиента — в Sila; туда же к вам поступают досье его поставок."), cta: b("Open your client", "Открыть клиента") },
  appointment_asked: { ask: b("Your client hears your answer.", "Клиент получит ваш ответ."), cta: b("Answer the request", "Ответить на запрос") },
  appointment_answered: { cta: b("Open Sila", "Открыть Sila") },
  clearance_asked: { ask: b("Name the customs brokerage that clears this shipment: one on Sila, or by its e-mail. One the importer appointed already takes the shipment once it accepts; one new to the importer is appointed by it first.", "Укажите таможенного представителя, который оформит эту поставку: работающего в Sila или по его электронной почте. Представитель, с которым у импортера уже есть договор, получает поставку после ее принятия; с новым импортер сначала заключает договор."), cta: b("Name the broker", "Указать таможенного представителя") },
  broker_named: { ask: b("Its appointment covers every shipment you give it, until either of you ends it.", "Договор распространяется на все поставки, переданные представителю, пока одна из сторон его не прекратит."), cta: b("Sign the appointment", "Подписать договор") },
  new_file: { ask: b("Open the file to see its documents and what is still to come.", "Откройте досье, чтобы увидеть его документы и что еще ожидается."), cta: b("Open the file", "Открыть досье") },
  order: { ask: b("Read the order in Sila, then accept it or decline it. Your documents are asked once you accept it.", "Ознакомьтесь с заказом в Sila и примите или отклоните его. После принятия у вас запросят документы."), cta: b("Read the order", "Открыть заказ") },
  // (the notice above it says the order stands until the supplier answers: said once)
  order_change: { ask: b("Read the change in Sila, then accept it or decline it.", "Ознакомьтесь с изменением в Sila и примите или отклоните его."), cta: b("Read the change", "Открыть изменение") },
  // (the line above it names what is asked: "Issue the delivery order into this file"; the ask said "Upload to the file"
  // with nothing to upload, the review of 10 November)
  // (an amendment to a letter of credit, which the beneficiary accepts or rejects, UCP 600 Art. 10: the line above says so
  // and that the credit stands until it does; it went as "documents asked", whose ask said to upload what is above, manual
  // run 2, 15 November)
  amendment: { cta: b("Open the amendment", "Открыть изменение") },
  documents_asked: { ask: b("Upload what is asked above to the file in Sila. Sila checks each document as it comes in.", "Загрузите в досье в Sila документы, запрошенные выше. Sila проверяет каждый документ при поступлении."), cta: b("Send the documents", "Направить документы") },
  reminder: { ask: b("Send them in Sila so the shipment isn't held up.", "Направьте их в Sila, чтобы поставка не задерживалась."), cta: b("Send the documents", "Направить документы") },
  received: { ask: b("Review it, then send it on to the parties who use it.", "Проверьте документ и направьте его сторонам, которым он нужен."), cta: b("Review and send", "Проверить и направить") },
  released: { ask: b("The documents are in the file for you now.", "Документы доступны вам в досье."), cta: b("Open the documents", "Открыть документы") },
  correction: { ask: b("Send a corrected version to the file. The earlier one stays on the record.", "Направьте в досье исправленную версию. Прежняя сохраняется в истории."), cta: b("Send the correction", "Направить исправление") },
  ready: { ask: b("Prepare the declaration from the file's declaration sheet, then file it in the customs system.", "Подготовьте декларацию по проекту декларации досье, затем подайте ее в информационную систему таможни."), cta: b("Open the declaration sheet", "Открыть проект декларации") },
  // (the authorised signatory asked to approve what a colleague prepared: never told to prepare it, audit 15 November)
  approve: { ask: b("Review what you sign, the values and the documents as filed, then approve and sign the declaration.", "Проверьте декларацию в том виде, в каком она будет подана: стоимость и документы, затем подпишите ее."), cta: b("Open the declaration sheet", "Открыть проект декларации") },
  bill_of_lading: { ask: b("Open the transport document in the file to see what is asked.", "Откройте транспортный документ в досье, чтобы увидеть, что требуется."), cta: b("Open the transport document", "Открыть транспортный документ") },
  ebl: { ask: b("Open it in Sila to see the title, its holder and what you can do with it.", "Откройте его в Sila, чтобы увидеть держателя, путь коносамента и доступные вам действия."), cta: b("Open the eBL", "Открыть электронный коносамент") },
  bank: { ask: b("Open the exchange space to see what was shared with you and upload what is asked.", "Откройте раздел обмена, чтобы увидеть, что вам предоставлено, и загрузить запрошенное."), cta: b("Open the exchange space", "Открыть раздел обмена"),
    seat: { ask: b("Open the file in Sila to see the documents and record what you do, with your reference.", "Откройте досье в Sila, чтобы увидеть документы и отметить свои действия, указав ваш номер."), cta: b("Open the file", "Открыть досье") } },
  bank_act: { ask: b("Open the documents presented to you and record what you do with them, with your reference.", "Откройте представленные вам документы и отметьте свои действия по ним, указав ваш номер."), cta: b("Open the documents", "Открыть документы") },
  // (the line above it says the documents come once the bank agrees: said once, run K, 10 November)
  collection_asked: { ask: b("Agree to handle the collection under your reference, or decline it with your reason.", "Примите инкассо к исполнению, указав ваш номер, или откажитесь, указав причину."), cta: b("Open", "Открыть") },
  presented: { ask: b("Open the documents, then answer your bank in Sila. It acts on your answer and records what it does.", "Откройте документы, затем ответьте своему банку в Sila. Он действует по вашему ответу и записывает свои действия."), cta: b("Open the documents", "Открыть документы") },
  paid: { ask: b("Confirm in Sila once the money reaches your account. You are then asked for your shipping documents.", "Подтвердите в Sila поступление денег на ваш счет. После этого у вас будут запрошены отгрузочные документы."), cta: b("Confirm the payment", "Подтвердить платеж") },
  decision: { ask: b("Open the file to see the decision and what follows from it.", "Откройте досье, чтобы увидеть решение и его последствия."), cta: b("Open the file", "Открыть досье") },
  customs_file: { ask: b("Open the file at your post to see its documents and checks.", "Откройте досье на вашем посту, чтобы увидеть его документы и проверки."), cta: b("Open the file", "Открыть досье") },
  question: { ask: b("Answer in the file. A document asked for goes into the file like any other.", "Ответьте в досье. Запрошенный документ поступает в досье, как любой другой."), cta: b("Answer the question", "Ответить на вопрос") },
  answered: { cta: b("Read the answer", "Прочитать ответ") },
  agency_file: { ask: b("Open the file to check the goods your agency approves.", "Откройте досье, чтобы проверить товары, по которым решение принимает ваш орган."), cta: b("Open the file", "Открыть досье") },
  message: { ask: b("Reply in Sila, where the conversation stays with the file.", "Ответьте в Sila, где переписка хранится вместе с досье."), cta: b("Read the message", "Прочитать сообщение") },
  verification: { cta: b("Open Sila", "Открыть Sila") },
  account: { cta: b("Open Sila", "Открыть Sila") },
  // (an importer's balance topped up from the bank's statement: decision В-41, actions.ts recordTopUp)
  balance: { cta: b("Open the balance", "Открыть баланс") },
  update: { cta: b("Open the file", "Открыть досье") },
  // a party declined what it was asked on the file (the order, a booking, a bill, a delivery order): the notice says why
  // and who names the next one; nothing was sent to correct (they went as "correction" e-mails, 9 November)
  declined: { cta: b("Open the file", "Открыть досье") },
  digest: { cta: b("Open Sila", "Открыть Sila") },
  // (the declaration filed, with its number; the goods released, with customs' reference; a bank's decision on the
  // file: the credit issued or declined, the documents taken up or refused, a collection taken on, financing answered)
  filed: { cta: b("Open the file", "Открыть досье") },
  goods_released: { cta: b("Open the file", "Открыть досье") },
  bank_decision: { cta: b("Open the file", "Открыть досье") },
};

/**
 * What Sila e-mails to the people working in it at once (the owner, 21 December): an invitation, a document returned
 * for correction, the file ready to declare, the declaration filed, the goods released, a bank's decision, a deadline
 * near or past; and the account's own e-mails and the day's. Everything else is a notice in Sila (the bell, and on the
 * screen as it comes in) and goes in the day's e-mail, one a day (actions.ts sendDigests): the supplier's documents
 * coming in among them. A party that works from its link has no bell: what Sila tells it is e-mailed (actions.ts notify).
 */
export const MAILED: ReadonlySet<MailKind> = new Set<MailKind>([
  // (an invitation: to Sila, to an appointment, or into a file, and its answer)
  "invite_client", "invite_broker", "registered", "appointed", "appointment_asked", "appointment_answered", "broker_named", "new_file", "order",
  "correction", "ready", "filed", "goods_released", "bank_decision", "presented", "reminder",
  // (the account's own)
  "verification", "account", "balance", "digest"]);

/**
 * News about a file (a document in, an update, a message) waits a few minutes and goes out together, one e-mail to each
 * company at an address (server: mail/burst.ts), so a supplier sending six documents makes one e-mail, not six. What
 * asks the reader to act goes at once, each its own e-mail: a party named on a file or asked for documents (its link),
 * a correction, a question, documents presented to a bank, the declaration ready; and a reminder, what joins companies
 * (invitations, appointments, verification), the account's own e-mails and the day's. Customs and the agencies are not
 * e-mailed about files (actions.ts notify): customs_file and agency_file only name e-mails sent before that.
 */
export const AT_ONCE: ReadonlySet<MailKind> = new Set<MailKind>(["order", "order_change", "amendment", "documents_asked", "correction", "question", "ready", "approve", "bank", "bank_act", "collection_asked", "presented", "paid", "decision", "bill_of_lading", "ebl",
  "new_file", "customs_file", "agency_file", "reminder", "declined", "invite_client", "invite_broker", "registered", "appointed", "appointment_asked", "appointment_answered", "verification", "account", "digest", "clearance_asked", "broker_named", "filed", "goods_released", "bank_decision"]);

/** Of several e-mails sent as one, the kind whose ask and button lead it: what asks the reader to act, before news. */
export const LEADS: readonly MailKind[] = ["correction", "declined", "question", "order", "order_change", "amendment", "documents_asked", "received", "bank_act", "collection_asked", "presented", "paid", "bank_decision", "decision", "ready", "filed", "goods_released", "approve", "bill_of_lading", "ebl", "bank", "request", "released", "customs_file", "agency_file", "answered", "message", "new_file", "update"];

/** The kind of an e-mail written before kinds existed: a request link, or a link into Sila. */
export const mailKind = (m: { kind?: MailKind; token?: string; lines?: Bi[] }): MailKind => m.kind ?? (m.token ? "request" : m.lines?.length ? "digest" : "update");

/**
 * How a Russian business letter addresses a person: by first name and patronymic, «Здравствуйте, Анна Викторовна!»,
 * never the surname first as the name is kept («Смирнова Анна Викторовна»; audit R2-16). A name that isn't a surname,
 * a first name and a patronymic (a company's, a foreign person's) stays as it is.
 */
export function addressedAs(name: string): string {
  const words = name.trim().split(/\s+/);
  return words.length === 3 && words.every((w) => /^[А-ЯЁ][а-яё-]+$/.test(w)) && /(вич|вна|ична|ич)$/.test(words[2]) ? `${words[1]} ${words[2]}` : name.trim();
}
