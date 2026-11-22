import type { Bi } from "../i18n";

// The fixed words of messages.tsx, said here once: the screen holds none of its own (the owner's
// consolidation plan, step 2).

const b = (en: string, ar: string, ru?: string): Bi => ({ en, ar, ru });

export const MESSAGES_UI = {
  allFolders: b("All folders", "كل المجلدات"),
  chooseAConversation: b("Choose a conversation", "اختاروا محادثة"),
  chooseAShipment: b("Choose a shipment", "اختاروا شحنة"),
  documentsGoIntoTheFile: b("Documents go into the file, where they are signed and checked.", "تُرفق المستندات بالملف، حيث تُوقّع وتُفحص."),
  documentsInThisFile: b("Documents in this file", "مستندات هذا الملف"),
  eachShipmentHasItsOwn: b("Each shipment has its own folder here, with its parties.", "لكل شحنة مجلدها هنا مع أطرافها."),
  files: b("Files", "الملفات", "Досье"),
  folders: b("Folders", "المجلدات"),
  general: b("General", "عام"),
  left: b("left", "سابقاً"),
  linkADocument: b("Link a document", "اربطوا مستنداً"),
  linkAFile: b("Link a file", "اربطوا ملفاً"),
  newMessage: b("New message", "رسالة جديدة"),
  noConversationsYet: b("No conversations yet", "لا محادثات بعد"),
  noMatches: b("No matches", "لا نتائج"),
  openTheShipment: b("Open the shipment", "افتحوا الشحنة"),
  parties: b("Parties", "الأطراف", "Стороны"),
  read: b("Read", "مقروءة"),
  remove: b("Remove", "إزالة", "Удалить"),
  search: b("Search", "بحث", "Поиск"),
  searchShipmentsAndParties: b("Search shipments and parties", "ابحثوا في الشحنات والأطراف"),
  send: b("Send", "إرسال"),
  sent: b("Sent", "مُرسلة"),
  text: b(", ", "، ", ", "),
  theFileIsClosedAnd: b("The file is closed and archived. This conversation is kept with it.", "الملف مغلق ومؤرشف، وتُحفظ هذه المحادثة معه."),
  thePeopleAtTheCompanies: b("The people at the companies you work with on Sila. Only the two of you read the conversation. To write about a shipment, open its folder.", "الأشخاص في الشركات التي تعملون معها في صلة، ولا يقرأ المحادثة إلا أنتما. للكتابة عن شحنة، افتحوا مجلدها."),
  thisConversationIsKeptYou: b("This conversation is kept. You no longer work together on this file.", "تُحفظ هذه المحادثة، ولم تعودوا تعملون معاً على هذا الملف."),
  whatCompaniesAskFromHelp: b("What companies ask from Help comes here.", "يصل هنا ما تسأله الشركات من المساعدة."),
  you: b("You", "أنتم", "Вы"),
} as const;
