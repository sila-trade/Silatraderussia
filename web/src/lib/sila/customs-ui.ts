import type { Bi } from "../i18n";

// The fixed words of customs.tsx, said here once: the screen holds none of its own (the owner's
// consolidation plan, step 2).

const b = (en: string, ru?: string): Bi => ({ en, ru });

export const CUSTOMS_UI = {
  allPosts: b("All posts", "Все посты"),
  arrivalNotKnown: b("Arrival not known", "Дата прибытия неизвестна"),
  askForProofOfThe: b("Ask for proof of the price paid", "Запросить подтверждение уплаченной цены"),
  askTheImporterForIt: b("Ask the importer for it", "Запросить у импортера"),
  certificate: b("Certificate", "Сертификат"),
  compareWithTheDeclarationIn: b("Compare with the declaration in the customs system", "Сравнить с декларацией в таможенной системе"),
  customsDecidesTheClaimOn: b("Customs decides the claim on the declaration, in the customs system.", "Решение по заявленной преференции принимает таможня по декларации в таможенной системе."),
  declaredValue: b("Declared value", "Заявленная стоимость"),
  doesnTGiveEachLine: b("Doesn't give each line's origin", "Не указано происхождение каждой позиции"),
  enterTheInvoiceValueDeclared: b("Enter the invoice value declared in the customs system.", "Введите стоимость по инвойсу, заявленную в таможенной системе."),
  export: b("Export", "Экспорт"),
  file: b("File", "Досье"),
  hide: b("Hide", "Скрыть"),
  hideTheInvoice: b("Hide the invoice", "Скрыть инвойс"),
  russiaSImportPricesFor: b("The prices of the product's exports to Russia", "Цены экспорта этого продукта в Россию"),
  location: b("Location", "Место"),
  lookClosely: b("Look closely", "Требует внимания"),
  minorSignals: b("Minor signals", "Незначительные сигналы"),
  noSignals: b("No signals", "Сигналов нет"),
  notDeclaredYet: b("Not declared yet.", "Декларация еще не подана."),
  notYet: b("not yet", "еще нет"),
  openTheInvoiceAsSigned: b("Open the invoice as signed", "Открыть инвойс в подписанном виде"),
  origin: b("Origin", "Происхождение"),
  producerNamed: b("Producer named", "Указанный производитель"),
  reviewed: b("Reviewed", "Проверено"),
  reviewedBeforeChanges: b("Reviewed before changes", "Проверено до изменений"),
  shippedFrom: b("Shipped from", "Отгружено из"),
  theDutyIfTheClaim: b("The duty if the claim fails", "Пошлина, если преференция не подтвердится"),
  theExportDeclaration: b("The export declaration", "Экспортная декларация"),
  value: b("Value", "Стоимость"),
  waitingForTheExporterS: b("Waiting for the exporter's invoice", "Ожидается инвойс экспортера"),
  whatSilaComparedItWith: b("What Sila compared it with", "С чем Sila это сравнила"),
  worthACheck: b("Worth a check", "Стоит проверить"),
} as const;

export const BRIEF_UI = {
  allPosts: b("All posts", "Все посты"),
  byTheWeekSent: b("By the week sent", "По неделе отправки"),
  collecting: b("Collecting", "Сбор документов"),
  currentFilesByStage: b("Current files by stage", "Текущие досье по этапам"),
  declared: b("Declared", "Декларация подана"),
  dutyAtStake: b("Duty at stake", "Возможный недобор пошлины"),
  filesCarryingEachSignal: b("Files carrying each signal", "Досье с каждым сигналом"),
  filesSentIn: b("Files sent in", "Поступившие досье"),
  filesSentIn8Weeks: b("Files sent in, 8 weeks", "Поступившие досье, 8 недель"),
  filesSentInPerWeek: b("Files sent in per week", "Поступившие досье по неделям"),
  inTheDocumentsBeforeDeclaration: b("in the documents, before declaration", "в документах, до декларирования"),
  integrityBrief: b("Integrity brief", "Аналитическая справка"),
  monthlyBriefs: b("Monthly briefs", "Ежемесячные справки"),
  noMonthlyBriefYet: b("No monthly brief yet", "Ежемесячных справок пока нет"),
  overview: b("Overview", "Обзор"),
  preparing: b("Preparing…", "Подготовка…"),
  print: b("Print", "Печать"),
  problems: b("Problems", "Проблемы"),
  problemsAndSignals: b("Problems and signals", "Проблемы и сигналы"),
  problemsByType: b("Problems by type", "Проблемы по видам"),
  problemsTheChecksFound: b("Problems the checks found", "Проблемы, выявленные проверками"),
  ready: b("Ready", "Готово"),
  reviewedBeforeArrival: b("Reviewed before arrival", "Проверено до прибытия"),
  saveAsPdf: b("Save as PDF", "Сохранить в PDF"),
  signalsOnTheFiles: b("Signals on the files", "Сигналы по досье"),
  silaMakesEachMonthS: b("Sila makes each month's brief at the start of the next, from the files sent to the post during it.", "Sila формирует справку за каждый месяц в начале следующего месяца по досье, направленным на пост за этот период."),
  summary: b("Summary", "Итоги"),
  theBriefIsForThe: b("The brief is for the head of the post.", "Справка предназначена для начальника поста."),
  thePdfCouldnTBe: b("The PDF couldn't be fetched. Try again.", "Не удалось получить PDF. Попробуйте еще раз."),
  thisWeek: b("This week", "Эта неделя"),
  whereTheFilesComeFrom: b("Where the files come from", "Откуда поступают досье"),
} as const;

export const PACK_UI = {
  accessLog: b("Access log", "Журнал просмотров"),
  approvedWithTheseStillOpen: b("Approved with these still open", "Подписана при незакрытых пунктах"),
  checks: b("Checks", "Проверки"),
  customsOnlySeesFilesThe: b("Customs only sees files the trader sends. A document can still be verified on its own by its number.", "Таможне видны только досье, которые направил участник ВЭД. Отдельный документ по-прежнему можно проверить по его номеру."),
  documents: b("Documents", "Документы"),
  documentsIn: b("Documents in", "Поступившие документы"),
  file: b("File", "Досье"),
  goodsAndValue: b("Goods and value", "Товары и стоимость"),
  history: b("History", "История"),
  keyFacts: b("Key facts", "Ключевые сведения"),
  markReviewedBeforeArrival: b("Record the review", "Записать проверку"),
  notSentToCustoms: b("Not sent to customs", "Не направлено в таможню"),
  noticeGiven: b("Notice given", "Срок уведомления"),
  preArrival: b("Pre-arrival", "До прибытия"),
  questions: b("Questions", "Вопросы"),
  review: b("Review", "Проверка"),
  signals: b("Signals", "Сигналы"),
  terms: b("Terms", "Условия"),
  timeline: b("Timeline", "Хронология"),
  undoNotReviewedYet: b("Withdraw the review record", "Отозвать запись о проверке"),
  visibleToTheTrader: b("Visible to the trader", "Видно участнику ВЭД"),
} as const;

export const CUSTOMS_DESK_UI = {
  all: b("All", "Все"),
  anyDate: b("Any date", "Любая дата"),
  arrived: b("Arrived / awaiting release", "Прибывшие / ждут выпуска"),
  arriving: b("Arriving", "Прибытие"),
  nothingArrivedHere: b("No file here has its goods in and still awaits release", "Прибывших досье, ожидающих выпуска, нет"),
  eMailMeEachMorning: b("E-mail me each morning how many files arrive soon, post by post", "Каждое утро присылать мне по электронной почте число досье, по которым скоро прибывают товары, с разбивкой по постам"),
  fileContainerOrBillNumber: b("File, container or bill number", "Номер досье, контейнера или коносамента"),
  files: b("Files", "Досье"),
  inTheNext3Days: b("In the next 3 days", "В ближайшие 3 дня"),
  inTheNext7Days: b("In the next 7 days", "В ближайшие 7 дней"),
  lookClosely: b("Look closely", "Требует внимания"),
  lookUp: b("Look up", "Найти"),
  lookUpAFileContainer: b("Look up a file, container, bill or certificate number", "Поиск по номеру досье, контейнера, коносамента или сертификата"),
  lookUpANumber: b("Look up a number", "Найти по номеру"),
  nothingHere: b("Nothing here", "Здесь пока ничего нет"),
  nothingReviewedHere: b("Nothing reviewed here", "Проверенных досье нет"),
  preArrival: b("Pre-arrival", "До прибытия"),
  reviewed: b("Reviewed", "Проверено"),
  worthACheck: b("Worth a check", "Стоит проверить"),
} as const;

export const OFFICERS_UI = {
  accessLog: b("Access log", "Журнал просмотров"),
  activity: b("Activity", "Действия"),
  activityByOfficer: b("Activity by officer", "Действия по должностным лицам"),
  everyFileOpenedAndEvery: b("Every file opened, and every change to who has access", "Каждое открытие досье и каждое изменение прав доступа"),
  nothingLoggedYet: b("Nothing logged yet", "Записей пока нет"),
  officers: b("Officers", "Должностные лица"),
  officersAndAccess: b("Officers and access", "Должностные лица и доступ"),
} as const;

export const POST_UI = {
  daysBeforeArrivalAFile: b("Days before arrival a file should be sent, if you set them", "За сколько дней до прибытия должно поступать досье (если задано)"),
  forTheHeadOfThe: b("For the head of the post.", "Только для начальника поста."),
  none: b("None", "Нет"),
  notice: b("Notice", "Уведомление"),
  overview: b("Overview", "Обзор"),
  postSettings: b("Post settings", "Настройки поста"),
  rulesAtThisPost: b("Rules at this post", "Правила на этом посту"),
} as const;

export const CUSTOMS_QUESTIONS_UI = {
  nothingFound: b("Nothing found", "Ничего не найдено"),
  searchByFileGoodsDocument: b("Search by file, goods, document or question", "Поиск по досье, товарам, документу или вопросу"),
} as const;

export const LOOKUP_UI = {
  declarationBLAwbRoad: b("Declaration, B/L, AWB, road note, container, plate or document number.", "Номер декларации, коносамента, авианакладной, автонакладной, контейнера, госномер или номер документа."),
  eGTd260884731: b("e.g. 10216170/231126/3012345, PGLU2690550, CMAU 301877-2, A123BC 78", "например: 10216170/231126/3012345, PGLU2690550, CMAU 301877-2, А123ВС 78"),
  lookUp: b("Look up", "Найти"),
  lookUpAndVerify: b("Look up and verify", "Найти и проверить"),
  numberToLookUp: b("Number to look up", "Номер для поиска"),
  registeredDocuments: b("Registered documents", "Зарегистрированные документы"),
  try: b("Try", "Например"),
} as const;

export const QUESTIONS_UI = {
  answerWithoutIt: b("Answer without it", "Ответить без него"),
  askTheImporterAndIts: b("Ask the importer and its broker", "Задать вопрос импортеру и его таможенному представителю"),
  customs: b("Customs", "Таможня"),
  documentsToSendWithThe: b("Documents to send with the answer (optional)", "Документы к ответу (необязательно)"),
  eGTheInvoiceDoesn: b("e.g. The invoice doesn't state the goods' origin", "например: в инвойсе не указано происхождение товаров"),
  noDocument: b("No document", "Без документа"),
  reply: b("Reply", "Ответить"),
  replyOrSendTheDocument: b("Reply, or send the document from the checklist", "Ответьте или направьте документ из перечня"),
  send: b("Send", "Отправить"),
  sendADocumentWithIt: b("Send a document with it", "Приложить документ"),
  yourAnswer: b("Your answer", "Ваш ответ"),
} as const;

/** The file's Tests tab (tests-card.tsx), for the importer, its broker and customs. */
export const TESTS_UI = {
  tab: b("Tests", "Испытания"),
  title: b("Tests and inspections", "Испытания и досмотр"),
  sub: b("What the bodies that control these goods at the border test and check. What they sample, and the decision, are theirs, in their own systems.", "Что органы, контролирующие эти товары на границе, исследуют и проверяют. Отбор проб и решение — за ними, в их собственных системах."),
  testedFor: b("A sample is tested for", "Пробы исследуются на"),
  inspectorChecks: b("The inspector checks", "При досмотре проверяется"),
};
