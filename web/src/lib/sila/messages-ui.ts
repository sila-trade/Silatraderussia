import type { Bi } from "../i18n";

// The fixed words of messages.tsx, said here once: the screen holds none of its own (the owner's
// consolidation plan, step 2).

const b = (en: string, ar: string, ru?: string): Bi => ({ en, ar, ru });

export const MESSAGES_UI = {
  allFolders: b("All folders", "كل المجلدات", "Все папки"),
  chooseAConversation: b("Choose a conversation", "اختاروا محادثة", "Выберите переписку"),
  chooseAShipment: b("Choose a shipment", "اختاروا شحنة", "Выберите поставку"),
  documentsGoIntoTheFile: b("Documents go into the file, where they are signed and checked.", "تُرفق المستندات بالملف، حيث تُوقّع وتُفحص.", "Документы попадают в досье, где они подписываются и проверяются."),
  documentsInThisFile: b("Documents in this file", "مستندات هذا الملف", "Документы в этом досье"),
  eachShipmentHasItsOwn: b("Each shipment has its own folder here, with its parties.", "لكل شحنة مجلدها هنا مع أطرافها.", "Каждая поставка имеет здесь свою папку со своими сторонами."),
  files: b("Files", "الملفات", "Досье"),
  folders: b("Folders", "المجلدات", "Папки"),
  general: b("General", "عام", "Общее"),
  left: b("left", "سابقاً", "осталось"),
  linkADocument: b("Link a document", "اربطوا مستنداً", "Привязать документ"),
  linkAFile: b("Link a file", "اربطوا ملفاً", "Привязать досье"),
  newMessage: b("New message", "رسالة جديدة", "Новое сообщение"),
  noConversationsYet: b("No conversations yet", "لا محادثات بعد", "Переписки пока нет"),
  noMatches: b("No matches", "لا نتائج", "Совпадений нет"),
  openTheShipment: b("Open the shipment", "افتحوا الشحنة", "Открыть поставку"),
  parties: b("Parties", "الأطراف", "Стороны"),
  read: b("Read", "مقروءة", "Прочитано"),
  remove: b("Remove", "إزالة", "Удалить"),
  search: b("Search", "بحث", "Поиск"),
  searchShipmentsAndParties: b("Search shipments and parties", "ابحثوا في الشحنات والأطراف", "Поиск поставок и сторон"),
  send: b("Send", "إرسال", "Отправить"),
  sent: b("Sent", "مُرسلة", "Отправлено"),
  text: b(", ", "، ", ", "),
  theFileIsClosedAnd: b("The file is closed and archived. This conversation is kept with it.", "الملف مغلق ومؤرشف، وتُحفظ هذه المحادثة معه.", "Досье закрыто и передано в архив. Переписка хранится вместе с ним."),
  thePeopleAtTheCompanies: b("The people at the companies you work with on Sila. Only the two of you read the conversation. To write about a shipment, open its folder.", "الأشخاص في الشركات التي تعملون معها في صلة، ولا يقرأ المحادثة إلا أنتما. للكتابة عن شحنة، افتحوا مجلدها.", "Сотрудники компаний, с которыми вы работаете в Sila. Переписку читаете только вы двое. Чтобы написать о поставке, откройте ее папку."),
  thisConversationIsKeptYou: b("This conversation is kept. You no longer work together on this file.", "تُحفظ هذه المحادثة، ولم تعودوا تعملون معاً على هذا الملف.", "Переписка сохраняется. Вы больше не работаете вместе по этому досье."),
  whatCompaniesAskFromHelp: b("What companies ask from Help comes here.", "يصل هنا ما تسأله الشركات من المساعدة.", "Сюда поступают обращения компаний из раздела «Помощь»."),
  you: b("You", "أنتم", "Вы"),
} as const;
