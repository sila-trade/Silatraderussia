import type { Bi } from "../i18n";

// The fixed words of messages.tsx, said here once: the screen holds none of its own (the owner's
// consolidation plan, step 2).

const b = (en: string, ru?: string): Bi => ({ en, ru });

export const MESSAGES_UI = {
  allFolders: b("All folders", "Все папки"),
  chooseAConversation: b("Choose a conversation", "Выберите переписку"),
  chooseAShipment: b("Choose a shipment", "Выберите поставку"),
  documentsGoIntoTheFile: b("Documents go into the file, where they are signed and checked.", "Документы поступают в досье, где их подписывают и проверяют."),
  documentsInThisFile: b("Documents in this file", "Документы в этом досье"),
  eachShipmentHasItsOwn: b("Each shipment has its own folder here, with its parties.", "Здесь у каждой поставки своя папка с ее участниками."),
  files: b("Files", "Досье"),
  folders: b("Folders", "Папки"),
  general: b("General", "Общие вопросы"),
  left: b("left", "больше не работает в компании"),
  linkADocument: b("Link a document", "Привязать документ"),
  linkAFile: b("Link a file", "Привязать досье"),
  newMessage: b("New message", "Новое сообщение"),
  noConversationsYet: b("No conversations yet", "Переписки пока нет"),
  noMatches: b("No matches", "Совпадений нет"),
  openTheShipment: b("Open the shipment", "Открыть поставку"),
  parties: b("Parties", "Стороны"),
  read: b("Read", "Прочитано"),
  remove: b("Remove", "Удалить"),
  search: b("Search", "Поиск"),
  searchShipmentsAndParties: b("Search by company, file or text", "Поиск по компании, досье и тексту"),
  show: b("Show", "Показать"),
  all: b("All", "Все"),
  unread: b("Unread", "Непрочитанные"),
  send: b("Send", "Отправить"),
  sent: b("Sent", "Отправлено"),
  text: b(", ", ", "),
  theFileIsClosedAnd: b("The file is closed and archived. This conversation is kept with it.", "Досье закрыто и передано в архив. Переписка хранится вместе с ним."),
  thePeopleAtTheCompanies: b("The people at the companies you work with on Sila. Only the two of you read the conversation. To write about a shipment, open its folder.", "Сотрудники компаний, с которыми вы работаете в Sila. Переписку видите только вы и ваш собеседник. Чтобы написать о поставке, откройте ее папку."),
  thisConversationIsKeptYou: b("This conversation is kept. You no longer work together on this file.", "Переписка сохранена. Вы больше не работаете вместе по этому досье."),
  whatCompaniesAskFromHelp: b("What companies ask from Help comes here.", "Сюда поступают обращения компаний из раздела «Помощь»."),
  you: b("You", "Вы"),
} as const;
