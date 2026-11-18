import type { Bi } from "../i18n";

// The fixed words of customs.tsx, said here once: the screen holds none of its own (the owner's
// consolidation plan, step 2).

const b = (en: string, ar: string): Bi => ({ en, ar });

export const CUSTOMS_UI = {
  allPosts: b("All posts", "كل المراكز"),
  arrivalNotKnown: b("Arrival not known", "الوصول غير معروف"),
  askForProofOfThe: b("Ask for proof of the price paid", "اطلبوا إثبات الثمن المدفوع"),
  askTheImporterForIt: b("Ask the importer for it", "اطلبوه من المستورد"),
  certificate: b("Certificate", "الشهادة"),
  compareWithTheDeclarationIn: b("Compare with the declaration in the customs system", "قارن بالبيان في النظام الجمركي"),
  customsDecidesTheClaimOn: b("Customs decides the claim on the declaration, in the customs system.", "تقرر الجمارك في الإعفاء على البيان الجمركي، في النظام الجمركي."),
  declaredValue: b("Declared value", "القيمة المصرّح بها"),
  doesnTGiveEachLine: b("Doesn't give each line's origin", "لا تذكر منشأ كل بند"),
  enterTheInvoiceValueDeclared: b("Enter the invoice value declared in the customs system.", "أدخلوا قيمة الفاتورة المصرّح بها في النظام الجمركي."),
  export: b("Export", "التصدير"),
  file: b("File", "الملف"),
  hide: b("Hide", "إخفاء"),
  hideTheInvoice: b("Hide the invoice", "إخفاء الفاتورة"),
  kuwaitSImportPricesFor: b("Kuwait's import prices for the product", "أسعار واردات الكويت من المنتج"),
  location: b("Location", "الموقع"),
  lookClosely: b("Look closely", "يستحق التدقيق"),
  minorSignals: b("Minor signals", "مؤشرات طفيفة"),
  noSignals: b("No signals", "لا مؤشرات"),
  notDeclaredYet: b("Not declared yet.", "لم يُقدَّم البيان بعد."),
  notYet: b("not yet", "لم تصل بعد"),
  openTheInvoiceAsSigned: b("Open the invoice as signed", "افتحوا الفاتورة كما وُقّعت"),
  origin: b("Origin", "المنشأ"),
  producerNamed: b("Producer named", "المنتِج المذكور"),
  reviewed: b("Reviewed", "رُوجع"),
  shippedFrom: b("Shipped from", "شُحنت من"),
  theDutyIfTheClaim: b("The duty if the claim fails", "الرسوم إن لم يثبت الإعفاء"),
  theExportDeclaration: b("The export declaration", "بيان التصدير"),
  value: b("Value", "القيمة"),
  waitingForTheExporterS: b("Waiting for the exporter's invoice", "بانتظار فاتورة المصدّر"),
  whatSilaComparedItWith: b("What Sila compared it with", "ما قارنته صلة به"),
  worthACheck: b("Worth a check", "يستحق التحقق"),
} as const;

export const BRIEF_UI = {
  allPosts: b("All posts", "كل المراكز"),
  byTheWeekSent: b("By the week sent", "حسب أسبوع الإرسال"),
  collecting: b("Collecting", "جمع المستندات"),
  currentFilesByStage: b("Current files by stage", "الملفات الحالية حسب المرحلة"),
  declared: b("Declared", "مقدّم"),
  dutyAtStake: b("Duty at stake", "الرسوم المعرّضة للخطر"),
  filesCarryingEachSignal: b("Files carrying each signal", "الملفات التي تحمل كل مؤشر"),
  filesSentIn: b("Files sent in", "الملفات المرسلة"),
  filesSentIn8Weeks: b("Files sent in, 8 weeks", "ملفات مرسلة، 8 أسابيع"),
  filesSentInPerWeek: b("Files sent in per week", "الملفات المرسلة أسبوعياً"),
  inTheDocumentsBeforeDeclaration: b("in the documents, before declaration", "في المستندات، قبل البيان"),
  integrityBrief: b("Integrity brief", "تقرير النزاهة"),
  monthlyBriefs: b("Monthly briefs", "التقارير الشهرية"),
  noMonthlyBriefYet: b("No monthly brief yet", "لا تقرير شهري بعد"),
  overview: b("Overview", "نظرة عامة"),
  preparing: b("Preparing…", "جارٍ التجهيز…"),
  print: b("Print", "طباعة"),
  problems: b("Problems", "مشكلات"),
  problemsAndSignals: b("Problems and signals", "المشكلات والمؤشرات"),
  problemsByType: b("Problems by type", "المشكلات حسب النوع"),
  problemsTheChecksFound: b("Problems the checks found", "مشكلات وجدتها الفحوص"),
  ready: b("Ready", "جاهز"),
  reviewedBeforeArrival: b("Reviewed before arrival", "رُوجعت قبل الوصول"),
  saveAsPdf: b("Save as PDF", "احفظوا بصيغة PDF"),
  signalsOnTheFiles: b("Signals on the files", "المؤشرات على الملفات"),
  silaMakesEachMonthS: b("Sila makes each month's brief at the start of the next, from the files sent to the post during it.", "تُعدّ صلة تقرير كل شهر في بداية الشهر التالي من الملفات المرسلة إلى المركز خلاله."),
  summary: b("Summary", "الخلاصة"),
  theBriefIsForThe: b("The brief is for the head of the post.", "التقرير مخصص لرئيس المركز."),
  thePdfCouldnTBe: b("The PDF couldn't be fetched. Try again.", "تعذّر جلب الملف. حاولوا مجدداً."),
  thisWeek: b("This week", "هذا الأسبوع"),
  whereTheFilesComeFrom: b("Where the files come from", "مصادر الملفات"),
} as const;

export const PACK_UI = {
  accessLog: b("Access log", "سجل الاطلاع"),
  approvedWithTheseStillOpen: b("Approved with these still open", "اعتُمد مع بقاء ما يلي مفتوحاً"),
  checks: b("Checks", "الفحوصات"),
  customsOnlySeesFilesThe: b("Customs only sees files the trader sends. A document can still be verified on its own by its number.", "ترى الجمارك الملفات التي يرسلها التاجر فقط. يمكن التحقق من أي مستند منفرداً برقمه."),
  documents: b("Documents", "المستندات"),
  documentsIn: b("Documents in", "المستندات المقدّمة"),
  file: b("File", "الملف"),
  furtherTests: b("Further tests", "فحوص إضافية"),
  goodsAndValue: b("Goods and value", "البضاعة والقيمة"),
  history: b("History", "السجل"),
  keyFacts: b("Key facts", "أهم المعلومات"),
  markReviewedBeforeArrival: b("Mark reviewed before arrival", "علّموه مراجَعاً قبل الوصول"),
  notSentToCustoms: b("Not sent to customs", "غير مرسل إلى الجمارك"),
  noticeGiven: b("Notice given", "مدة الإشعار المسبق"),
  preArrival: b("Pre-arrival", "ما قبل الوصول"),
  questions: b("Questions", "الأسئلة"),
  review: b("Review", "المراجعة"),
  signals: b("Signals", "المؤشرات"),
  terms: b("Terms", "الشروط"),
  timeline: b("Timeline", "السجل الزمني"),
  undoNotReviewedYet: b("Take back the review mark", "اسحبوا علامة المراجعة"),
  visibleToTheTrader: b("Visible to the trader", "يراه التاجر"),
} as const;

export const CUSTOMS_DESK_UI = {
  all: b("All", "الكل"),
  anyDate: b("Any date", "أي موعد"),
  arriving: b("Arriving", "الوصول"),
  eMailMeEachMorning: b("E-mail me each morning how many files arrive soon, post by post", "بريد كل صباح بعدد الملفات التي تصل قريباً، مركزاً بمركز"),
  fileContainerOrBillNumber: b("File, container or bill number", "رقم ملف أو حاوية أو سند شحن"),
  files: b("Files", "الملفات"),
  inTheNext3Days: b("In the next 3 days", "خلال 3 أيام"),
  inTheNext7Days: b("In the next 7 days", "خلال 7 أيام"),
  lookClosely: b("Look closely", "يستحق التدقيق"),
  lookUp: b("Look up", "بحث"),
  lookUpAFileContainer: b("Look up a file, container, bill or certificate number", "ابحثوا برقم ملف أو حاوية أو سند شحن أو شهادة"),
  lookUpANumber: b("Look up a number", "ابحثوا برقم"),
  nothingHere: b("Nothing here", "لا شيء هنا"),
  nothingReviewedHere: b("Nothing reviewed here", "لا شيء رُوجع هنا"),
  preArrival: b("Pre-arrival", "ما قبل الوصول"),
  reviewed: b("Reviewed", "رُوجعت"),
  worthACheck: b("Worth a check", "يستحق التحقق"),
} as const;

export const OFFICERS_UI = {
  accessLog: b("Access log", "سجل الاطلاع"),
  activity: b("Activity", "النشاط"),
  activityByOfficer: b("Activity by officer", "النشاط حسب الموظف"),
  everyFileOpenedAndEvery: b("Every file opened, and every change to who has access", "كل ملف فُتح، وكل تغيير فيمن لهم صلاحية"),
  nothingLoggedYet: b("Nothing logged yet", "لا شيء مسجّل بعد"),
  officers: b("Officers", "الموظفون"),
  officersAndAccess: b("Officers and access", "الموظفون والصلاحيات"),
} as const;

export const POST_UI = {
  daysBeforeArrivalAFile: b("Days before arrival a file should be sent, if you set them", "عدد الأيام قبل الوصول لإرسال الملف، إن حدّدتموها"),
  forTheHeadOfThe: b("For the head of the post.", "لرئيس المركز."),
  none: b("None", "لا شيء"),
  notice: b("Notice", "الإشعار المسبق"),
  overview: b("Overview", "نظرة عامة"),
  postSettings: b("Post settings", "إعدادات المركز"),
  rulesAtThisPost: b("Rules at this post", "القواعد في هذا المركز"),
} as const;

export const CUSTOMS_QUESTIONS_UI = {
  nothingFound: b("Nothing found", "لم يُعثر على شيء"),
  searchByFileGoodsDocument: b("Search by file, goods, document or question", "ابحثوا بالملف أو البضاعة أو المستند أو السؤال"),
} as const;

export const LOOKUP_UI = {
  declarationBLAwbRoad: b("Declaration, B/L, AWB, road note, container, plate or document number.", "رقم البيان أو سند الشحن أو وثيقة الشحن الجوي أو سند النقل البري أو الحاوية أو اللوحة أو المستند."),
  eGTd260884731: b("e.g. TD-26-0884731, PGLU2690550, CMAU 301877-2, KSA 7734 TRD", "مثال: TD-26-0884731 أو PGLU2690550 أو CMAU 301877-2 أو KSA 7734 TRD"),
  lookUp: b("Look up", "بحث"),
  lookUpAndVerify: b("Look up and verify", "ابحثوا وتحققوا"),
  numberToLookUp: b("Number to look up", "الرقم المطلوب"),
  registeredDocuments: b("Registered documents", "مستندات مسجّلة"),
  try: b("Try", "جرّبوا"),
} as const;

export const QUESTIONS_UI = {
  answerWithoutIt: b("Answer without it", "أجيبوا دونه"),
  askTheImporterAndIts: b("Ask the importer and its broker", "اسألوا المستورد ومخلّصه"),
  customs: b("Customs", "الجمارك"),
  documentsToSendWithThe: b("Documents to send with the answer (optional)", "مستندات تُرسل مع الإجابة (اختياري)"),
  eGTheInvoiceDoesn: b("e.g. The invoice doesn't state the goods' origin", "مثال: لا تذكر الفاتورة منشأ البضاعة"),
  noDocument: b("No document", "دون مستند"),
  reply: b("Reply", "ردّ"),
  replyOrSendTheDocument: b("Reply, or send the document from the checklist", "ردّوا، أو أرسلوا المستند من القائمة"),
  send: b("Send", "أرسلوا"),
  sendADocumentWithIt: b("Send a document with it", "أرسلوا مستنداً معها"),
  yourAnswer: b("Your answer", "إجابتكم"),
} as const;
