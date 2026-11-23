import type { Bi } from "../i18n";

// The fixed words of customs.tsx, said here once: the screen holds none of its own (the owner's
// consolidation plan, step 2).

const b = (en: string, ar: string, ru?: string): Bi => ({ en, ar, ru });

export const CUSTOMS_UI = {
  allPosts: b("All posts", "كل المراكز", "Все посты"),
  arrivalNotKnown: b("Arrival not known", "الوصول غير معروف", "Прибытие не известно"),
  askForProofOfThe: b("Ask for proof of the price paid", "اطلبوا إثبات الثمن المدفوع", "Запросить подтверждение уплаченной цены"),
  askTheImporterForIt: b("Ask the importer for it", "اطلبوه من المستورد", "Запросить у импортера"),
  certificate: b("Certificate", "الشهادة", "Сертификат"),
  compareWithTheDeclarationIn: b("Compare with the declaration in the customs system", "قارن بالبيان في النظام الجمركي", "Сравнить с декларацией в таможенной системе"),
  customsDecidesTheClaimOn: b("Customs decides the claim on the declaration, in the customs system.", "تقرر الجمارك في الإعفاء على البيان الجمركي، في النظام الجمركي.", "Решение по заявлению принимает таможня по декларации в таможенной системе."),
  declaredValue: b("Declared value", "القيمة المصرّح بها", "Заявленная стоимость"),
  doesnTGiveEachLine: b("Doesn't give each line's origin", "لا تذكر منشأ كل بند", "Не указано происхождение каждой позиции"),
  enterTheInvoiceValueDeclared: b("Enter the invoice value declared in the customs system.", "أدخلوا قيمة الفاتورة المصرّح بها في النظام الجمركي.", "Введите стоимость по инвойсу, заявленную в таможенной системе."),
  export: b("Export", "التصدير", "Экспорт"),
  file: b("File", "الملف", "Досье"),
  hide: b("Hide", "إخفاء", "Скрыть"),
  hideTheInvoice: b("Hide the invoice", "إخفاء الفاتورة", "Скрыть инвойс"),
  kuwaitSImportPricesFor: b("The prices of the product's exports to Russia", "أسعار صادرات المنتج إلى روسيا", "Цены экспорта этого продукта в Россию"),
  location: b("Location", "الموقع", "Место"),
  lookClosely: b("Look closely", "يستحق التدقيق", "Требует внимания"),
  minorSignals: b("Minor signals", "مؤشرات طفيفة", "Незначительные сигналы"),
  noSignals: b("No signals", "لا مؤشرات", "Сигналов нет"),
  notDeclaredYet: b("Not declared yet.", "لم يُقدَّم البيان بعد.", "Еще не задекларировано."),
  notYet: b("not yet", "لم تصل بعد", "еще нет"),
  openTheInvoiceAsSigned: b("Open the invoice as signed", "افتحوا الفاتورة كما وُقّعت", "Открыть инвойс в подписанном виде"),
  origin: b("Origin", "المنشأ", "Происхождение"),
  producerNamed: b("Producer named", "المنتِج المذكور", "Указанный производитель"),
  reviewed: b("Reviewed", "رُوجع", "Проверено"),
  shippedFrom: b("Shipped from", "شُحنت من", "Отгружено из"),
  theDutyIfTheClaim: b("The duty if the claim fails", "الرسوم إن لم يثبت الإعفاء", "Пошлина, если заявление не подтвердится"),
  theExportDeclaration: b("The export declaration", "بيان التصدير", "Экспортная декларация"),
  value: b("Value", "القيمة", "Стоимость"),
  waitingForTheExporterS: b("Waiting for the exporter's invoice", "بانتظار فاتورة المصدّر", "Ожидается инвойс экспортера"),
  whatSilaComparedItWith: b("What Sila compared it with", "ما قارنته صلة به", "С чем Sila это сравнила"),
  worthACheck: b("Worth a check", "يستحق التحقق", "Стоит проверить"),
} as const;

export const BRIEF_UI = {
  allPosts: b("All posts", "كل المراكز", "Все посты"),
  byTheWeekSent: b("By the week sent", "حسب أسبوع الإرسال", "По неделе отправки"),
  collecting: b("Collecting", "جمع المستندات", "Сбор документов"),
  currentFilesByStage: b("Current files by stage", "الملفات الحالية حسب المرحلة", "Текущие досье по этапам"),
  declared: b("Declared", "مقدّم", "Задекларировано"),
  dutyAtStake: b("Duty at stake", "الرسوم المعرّضة للخطر", "Пошлина под риском"),
  filesCarryingEachSignal: b("Files carrying each signal", "الملفات التي تحمل كل مؤشر", "Досье с каждым сигналом"),
  filesSentIn: b("Files sent in", "الملفات المرسلة", "Поступившие досье"),
  filesSentIn8Weeks: b("Files sent in, 8 weeks", "ملفات مرسلة، 8 أسابيع", "Поступившие досье, 8 недель"),
  filesSentInPerWeek: b("Files sent in per week", "الملفات المرسلة أسبوعياً", "Поступившие досье по неделям"),
  inTheDocumentsBeforeDeclaration: b("in the documents, before declaration", "في المستندات، قبل البيان", "в документах, до декларирования"),
  integrityBrief: b("Integrity brief", "تقرير النزاهة", "Сводка добросовестности"),
  monthlyBriefs: b("Monthly briefs", "التقارير الشهرية", "Ежемесячные сводки"),
  noMonthlyBriefYet: b("No monthly brief yet", "لا تقرير شهري بعد", "Ежемесячных сводок пока нет"),
  overview: b("Overview", "نظرة عامة", "Обзор"),
  preparing: b("Preparing…", "جارٍ التجهيز…", "Подготовка…"),
  print: b("Print", "طباعة", "Печать"),
  problems: b("Problems", "مشكلات", "Проблемы"),
  problemsAndSignals: b("Problems and signals", "المشكلات والمؤشرات", "Проблемы и сигналы"),
  problemsByType: b("Problems by type", "المشكلات حسب النوع", "Проблемы по видам"),
  problemsTheChecksFound: b("Problems the checks found", "مشكلات وجدتها الفحوص", "Проблемы, найденные проверками"),
  ready: b("Ready", "جاهز", "Готово"),
  reviewedBeforeArrival: b("Reviewed before arrival", "رُوجعت قبل الوصول", "Проверено до прибытия"),
  saveAsPdf: b("Save as PDF", "احفظوا بصيغة PDF", "Сохранить в PDF"),
  signalsOnTheFiles: b("Signals on the files", "المؤشرات على الملفات", "Сигналы по досье"),
  silaMakesEachMonthS: b("Sila makes each month's brief at the start of the next, from the files sent to the post during it.", "تُعدّ صلة تقرير كل شهر في بداية الشهر التالي من الملفات المرسلة إلى المركز خلاله.", "Sila формирует сводку за каждый месяц в начале следующего по досье, направленным на пост за этот месяц."),
  summary: b("Summary", "الخلاصة", "Итоги"),
  theBriefIsForThe: b("The brief is for the head of the post.", "التقرير مخصص لرئيس المركز.", "Сводка предназначена для начальника поста."),
  thePdfCouldnTBe: b("The PDF couldn't be fetched. Try again.", "تعذّر جلب الملف. حاولوا مجدداً.", "Не удалось получить PDF. Попробуйте снова."),
  thisWeek: b("This week", "هذا الأسبوع", "Эта неделя"),
  whereTheFilesComeFrom: b("Where the files come from", "مصادر الملفات", "Откуда поступают досье"),
} as const;

export const PACK_UI = {
  accessLog: b("Access log", "سجل الاطلاع", "Журнал просмотров"),
  approvedWithTheseStillOpen: b("Approved with these still open", "اعتُمد مع بقاء ما يلي مفتوحاً", "Утверждено с открытыми пунктами"),
  checks: b("Checks", "الفحوصات", "Проверки"),
  customsOnlySeesFilesThe: b("Customs only sees files the trader sends. A document can still be verified on its own by its number.", "ترى الجمارك الملفات التي يرسلها التاجر فقط. يمكن التحقق من أي مستند منفرداً برقمه.", "Таможня видит только досье, которые отправляет участник ВЭД. Документ по-прежнему можно проверить отдельно по его номеру."),
  documents: b("Documents", "المستندات", "Документы"),
  documentsIn: b("Documents in", "المستندات المقدّمة", "Поступившие документы"),
  file: b("File", "الملف", "Досье"),
  furtherTests: b("Further tests", "فحوص إضافية", "Дополнительные испытания"),
  goodsAndValue: b("Goods and value", "البضاعة والقيمة", "Товары и стоимость"),
  history: b("History", "السجل", "История"),
  keyFacts: b("Key facts", "أهم المعلومات", "Ключевые сведения"),
  markReviewedBeforeArrival: b("Mark reviewed before arrival", "علّموه مراجَعاً قبل الوصول", "Отметить проверенным до прибытия"),
  notSentToCustoms: b("Not sent to customs", "غير مرسل إلى الجمارك", "Не направлено в таможню"),
  noticeGiven: b("Notice given", "مدة الإشعار المسبق", "Срок уведомления"),
  preArrival: b("Pre-arrival", "ما قبل الوصول", "До прибытия"),
  questions: b("Questions", "الأسئلة", "Вопросы"),
  review: b("Review", "المراجعة", "Проверка"),
  signals: b("Signals", "المؤشرات", "Сигналы"),
  terms: b("Terms", "الشروط", "Условия"),
  timeline: b("Timeline", "السجل الزمني", "Хронология"),
  undoNotReviewedYet: b("Take back the review mark", "اسحبوا علامة المراجعة", "Снять отметку о проверке"),
  visibleToTheTrader: b("Visible to the trader", "يراه التاجر", "Видно участнику ВЭД"),
} as const;

export const CUSTOMS_DESK_UI = {
  all: b("All", "الكل", "Все"),
  anyDate: b("Any date", "أي موعد", "Любая дата"),
  arriving: b("Arriving", "الوصول", "Прибытие"),
  eMailMeEachMorning: b("E-mail me each morning how many files arrive soon, post by post", "بريد كل صباح بعدد الملفات التي تصل قريباً، مركزاً بمركز", "Присылать мне каждое утро, сколько досье скоро прибывает, по постам"),
  fileContainerOrBillNumber: b("File, container or bill number", "رقم ملف أو حاوية أو سند شحن", "Номер досье, контейнера или коносамента"),
  files: b("Files", "الملفات", "Досье"),
  inTheNext3Days: b("In the next 3 days", "خلال 3 أيام", "В ближайшие 3 дня"),
  inTheNext7Days: b("In the next 7 days", "خلال 7 أيام", "В ближайшие 7 дней"),
  lookClosely: b("Look closely", "يستحق التدقيق", "Требует внимания"),
  lookUp: b("Look up", "بحث", "Найти"),
  lookUpAFileContainer: b("Look up a file, container, bill or certificate number", "ابحثوا برقم ملف أو حاوية أو سند شحن أو شهادة", "Поиск по номеру досье, контейнера, коносамента или сертификата"),
  lookUpANumber: b("Look up a number", "ابحثوا برقم", "Найти по номеру"),
  nothingHere: b("Nothing here", "لا شيء هنا", "Здесь ничего нет"),
  nothingReviewedHere: b("Nothing reviewed here", "لا شيء رُوجع هنا", "Здесь ничего не проверено"),
  preArrival: b("Pre-arrival", "ما قبل الوصول", "До прибытия"),
  reviewed: b("Reviewed", "رُوجعت", "Проверено"),
  worthACheck: b("Worth a check", "يستحق التحقق", "Стоит проверить"),
} as const;

export const OFFICERS_UI = {
  accessLog: b("Access log", "سجل الاطلاع", "Журнал просмотров"),
  activity: b("Activity", "النشاط", "Действия"),
  activityByOfficer: b("Activity by officer", "النشاط حسب الموظف", "Действия по должностным лицам"),
  everyFileOpenedAndEvery: b("Every file opened, and every change to who has access", "كل ملف فُتح، وكل تغيير فيمن لهم صلاحية", "Каждое открытое досье и каждое изменение доступа"),
  nothingLoggedYet: b("Nothing logged yet", "لا شيء مسجّل بعد", "Пока ничего не записано"),
  officers: b("Officers", "الموظفون", "Должностные лица"),
  officersAndAccess: b("Officers and access", "الموظفون والصلاحيات", "Должностные лица и доступ"),
} as const;

export const POST_UI = {
  daysBeforeArrivalAFile: b("Days before arrival a file should be sent, if you set them", "عدد الأيام قبل الوصول لإرسال الملف، إن حدّدتموها", "За сколько дней до прибытия должно поступить досье, если вы это задаете"),
  forTheHeadOfThe: b("For the head of the post.", "لرئيس المركز.", "Для начальника поста."),
  none: b("None", "لا شيء", "Нет"),
  notice: b("Notice", "الإشعار المسبق", "Уведомление"),
  overview: b("Overview", "نظرة عامة", "Обзор"),
  postSettings: b("Post settings", "إعدادات المركز", "Настройки поста"),
  rulesAtThisPost: b("Rules at this post", "القواعد في هذا المركز", "Правила на этом посту"),
} as const;

export const CUSTOMS_QUESTIONS_UI = {
  nothingFound: b("Nothing found", "لم يُعثر على شيء", "Ничего не найдено"),
  searchByFileGoodsDocument: b("Search by file, goods, document or question", "ابحثوا بالملف أو البضاعة أو المستند أو السؤال", "Поиск по досье, товарам, документу или вопросу"),
} as const;

export const LOOKUP_UI = {
  declarationBLAwbRoad: b("Declaration, B/L, AWB, road note, container, plate or document number.", "رقم البيان أو سند الشحن أو وثيقة الشحن الجوي أو سند النقل البري أو الحاوية أو اللوحة أو المستند.", "Номер декларации, коносамента, авианакладной, автонакладной, контейнера, госномер или номер документа."),
  eGTd260884731: b("e.g. TD-26-0884731, PGLU2690550, CMAU 301877-2, KSA 7734 TRD", "مثال: TD-26-0884731 أو PGLU2690550 أو CMAU 301877-2 أو KSA 7734 TRD", "например: 10216170/231126/3012345, PGLU2690550, CMAU 301877-2, А123ВС 78"),
  lookUp: b("Look up", "بحث", "Найти"),
  lookUpAndVerify: b("Look up and verify", "ابحثوا وتحققوا", "Найти и проверить"),
  numberToLookUp: b("Number to look up", "الرقم المطلوب", "Номер для поиска"),
  registeredDocuments: b("Registered documents", "مستندات مسجّلة", "Зарегистрированные документы"),
  try: b("Try", "جرّبوا", "Попробуйте"),
} as const;

export const QUESTIONS_UI = {
  answerWithoutIt: b("Answer without it", "أجيبوا دونه", "Ответить без него"),
  askTheImporterAndIts: b("Ask the importer and its broker", "اسألوا المستورد ومخلّصه", "Спросить импортера и его таможенного представителя"),
  customs: b("Customs", "الجمارك", "Таможня"),
  documentsToSendWithThe: b("Documents to send with the answer (optional)", "مستندات تُرسل مع الإجابة (اختياري)", "Документы к ответу (необязательно)"),
  eGTheInvoiceDoesn: b("e.g. The invoice doesn't state the goods' origin", "مثال: لا تذكر الفاتورة منشأ البضاعة", "например: в инвойсе не указано происхождение товаров"),
  noDocument: b("No document", "دون مستند", "Без документа"),
  reply: b("Reply", "ردّ", "Ответить"),
  replyOrSendTheDocument: b("Reply, or send the document from the checklist", "ردّوا، أو أرسلوا المستند من القائمة", "Ответьте или отправьте документ из перечня"),
  send: b("Send", "أرسلوا", "Отправить"),
  sendADocumentWithIt: b("Send a document with it", "أرسلوا مستنداً معها", "Приложить документ"),
  yourAnswer: b("Your answer", "إجابتكم", "Ваш ответ"),
} as const;
