import type { Bi } from "../i18n";

// The fixed words of page.tsx, said here once: the screen holds none of its own (the owner's
// consolidation plan, step 2).

const b = (en: string, ar: string, ru?: string): Bi => ({ en, ar, ru });

export const T_PARTNERS_UI = {
  addAnotherBrokerByIts: b("Add another broker by its e-mail", "أضيفوا مخلّصاً آخر ببريده"),
  addTheBroker: b("Add the broker", "أضيفوا المخلّص"),
  addYourBrokerByIts: b("Add your broker by its e-mail", "أضيفوا مخلّصكم ببريده"),
  appointAgain: b("Appoint again", "فوّضوه مجدداً"),
  broker: b("Broker", "المخلّص", "Таможенный представитель"),
  carryOnWithTheNew: b("Carry on with the new shipment you started", "تابعوا الشحنة الجديدة التي بدأتموها"),
  checkedBySilaAsIt: b("Checked by Sila as it registers", "تتحقق منها صلة عند تسجيله", "Проверено Sila при регистрации"),
  customsBroker: b("Customs broker", "المخلّص الجمركي", "Таможенный представитель"),
  done: b("Done", "تم", "Готово"),
  end: b("End", "إنهاء"),
  fromYourShipmentFilesThere: b("From your shipment files. There is no public directory. You reach a company through a file.", "من ملفات شحناتكم. لا يوجد دليل عام، تصلون إلى الشركة عبر ملف."),
  licence: b("Licence", "الرخصة", "Лицензия"),
  no: b("No", "لا", "Нет"),
  noBrokerAppointed: b("No broker appointed", "لا مخلّص مفوّض"),
  notOnSilaYet: b("Not on Sila yet", "غير مسجّل في صلة بعد"),
  nothingFound: b("Nothing found", "لم يُعثر على شيء", "Ничего не найдено"),
  onlyLicensedKuwaitiBrokersFile: b("Only licensed Kuwaiti brokers file declarations. Sila verifies each brokerage's licence.", "يقدّم البيانات المخلّصون المرخّصون فقط، وتتحقق صلة من رخصة كل مكتب تخليص."),
  searchByCompanyEMail: b("Search by company, e-mail or country", "ابحثوا بالشركة أو البريد الإلكتروني أو الدولة"),
  sendFilesToCustoms: b("Send files to customs", "إرسال الملفات إلى الجمارك"),
  signAppointment: b("Sign appointment", "توقيع التفويض", "Подписать назначение"),
  signTheAppointment: b("Sign the appointment", "وقّعوا التفويض", "Подписать назначение"),
  theBrokerageSEMail: b("The brokerage's e-mail", "البريد الإلكتروني لمكتب التخليص", "Адрес электронной почты таможенного представителя"),
  tradingPartners: b("Trading partners", "الشركاء التجاريون"),
  withdraw: b("Withdraw", "اسحب"),
  yes: b("Yes", "نعم", "Да"),
  youSignTheBrokerS: b("You sign the broker's appointment now. If the broker is on Sila, the appointment reaches it at once. If not, Sila invites it, and it can accept once it has registered and Sila has verified it.", "توقّعون تفويضه الآن. إن كان في صلة يصله فوراً، وإلا تدعوه صلة ويمكنه قبوله بعد تسجيله وتوثيقه."),
} as const;

export const T_DOCUMENTS_UI = {
  attach: b("Attach", "إرفاق"),
  chooseItsShipmentFile: b("Choose its shipment file", "اختاروا ملف شحنتها"),
  document: b("Document", "المستند", "Документ"),
  from: b("From", "من", "От"),
  intoTheFileOf: b("Into the file of", "إلى ملف", "В досье"),
  nothingFound: b("Nothing found", "لم يُعثر على شيء", "Ничего не найдено"),
  searchByDocumentNumberFile: b("Search by document, number, file or company", "ابحثوا بالمستند أو الرقم أو الملف أو الشركة"),
  shipment: b("Shipment", "الشحنة", "Поставка"),
  shipmentFile: b("Shipment file", "ملف الشحنة", "Досье поставки"),
  when: b("When", "متى", "Когда"),
} as const;

export const T_PAPERS_UI = {
  add: b("Add", "أضيفوا", "Добавить"),
  askedUnder: b("Asked under", "مطلوبة بموجب", "Требуется согласно"),
  onYourAccount: b("On your account", "في حسابكم"),
  upload: b("Upload", "رفع", "Загрузить"),
  uploadRenewed: b("Upload renewed", "ارفعوا النسخة المجدّدة"),
  yourBrokerSeesThese: b("Your broker sees these", "يراها مخلّصكم"),
} as const;

export const T_TRADE_UI = {
  addPapers: b("Add papers", "أضيفوا الأوراق"),
  newShipment: b("New shipment", "شحنة جديدة"),
  yourFiles: b("Your files", "ملفاتكم", "Ваши досье"),
  yourShipments: b("Your shipments", "شحناتكم"),
  yourShipmentsToKuwait: b("Your shipments to Kuwait", "شحناتكم إلى الكويت"),
} as const;

export const T_SHIPMENT_UI = {
  allShipments: b("All shipments", "كل الشحنات", "Все поставки"),
  itMayBelongToAnother: b("It may belong to another company.", "قد تكون لشركة أخرى."),
  shipmentNotFound: b("Shipment not found", "الشحنة غير موجودة", "Поставка не найдена"),
} as const;

export const T_SHIPMENTS_UI = {
  allShipments: b("All shipments", "كل الشحنات", "Все поставки"),
  everyShipmentFileYouRe: b("Every shipment file you're a party to.", "كل ملفات الشحنات التي أنتم طرف فيها."),
  newShipment: b("New shipment", "شحنة جديدة"),
} as const;

export const T_BL_UI = {
  allShipments: b("All shipments", "كل الشحنات", "Все поставки"),
  itMayBelongToAnother: b("It may belong to another company.", "قد تكون لشركة أخرى."),
  shipmentNotFound: b("Shipment not found", "الشحنة غير موجودة", "Поставка не найдена"),
} as const;

export const T_MESSAGES_UI = {
  messages: b("Messages", "الرسائل", "Сообщения"),
} as const;

export const T_NAME_BROKER_UI = {
  anotherBrokerageByItsE: b("Another brokerage, by its e-mail", "مكتب آخر، ببريده الإلكتروني"),
  brokerageSName: b("Brokerage's name", "اسم مكتب التخليص"),
  customsBrokerage: b("Customs brokerage", "مكتب التخليص الجمركي"),
  itsEMail: b("Its e-mail", "بريده الإلكتروني"),
  nameTheBroker: b("Name the broker", "سمّوا المخلّص"),
  notOnSilaYetSila: b("Not on Sila yet: Sila invites it to register, and its appointment waits for it.", "إن لم يكن في صلة بعد، تدعوه صلة إلى التسجيل، وينتظره التفويض."),
} as const;

export const T_NAME_SUPPLIER_UI = {
  aNewSupplier: b("A new supplier", "مورد جديد", "Новый поставщик"),
  country: b("Country", "الدولة", "Страна"),
  itGetsASecureLink: b("It gets a secure link and registers on Sila from it to take part in the electronic bill of lading", "يصله رابط آمن ويسجّل منه في صلة للمشاركة في سند الشحن الإلكتروني"),
  itGetsASecureLink2: b("It gets a secure link. No account needed", "يصله رابط آمن دون حاجة إلى حساب"),
  nameItAndSendThe: b("Name it and send the request", "سمّوه وأرسلوا الطلب"),
  nameYourSupplier: b("Name your supplier", "سمّوا مورّدكم"),
  notOnSilaYet: b(" · not on Sila yet", " · غير مسجّل في صلة بعد"),
  supplierSCompanyName: b("Supplier's company name", "اسم شركة المورد", "Наименование компании-поставщика"),
  theCompanySellingYouThe: b("The company selling you the goods. It gets one request for exactly the documents this shipment needs.", "الشركة التي تبيعكم البضاعة. يصلها طلب واحد بالمستندات التي تحتاجها هذه الشحنة بالضبط."),
} as const;

export const T_APPOINT_UI = {
  customsBroker: b("Customs broker", "المخلّص الجمركي", "Таможенный представитель"),
  customsBrokerAppointment: b("Customs broker appointment", "تفويض المخلّص الجمركي", "Назначение таможенного представителя"),
  decline: b("Decline", "اعتذروا عنه"),
  licence: b("Licence", "الرخصة", "Лицензия"),
  no: b("No", "لا", "Нет"),
  sendMyFilesToCustoms: b("Send my files to customs before arrival", "إرسال ملفاتنا إلى الجمارك قبل الوصول", "Направлять мои досье в таможню до прибытия"),
  sendToCustomsBeforeArrival: b("Send to customs before arrival", "إرسال إلى الجمارك قبل الوصول", "Направить в таможню до прибытия"),
  shipment: b("Shipment", "الشحنة", "Поставка"),
  shipments: b("Shipments", "الشحنات"),
  signAppointment: b("Sign appointment", "توقيع التفويض", "Подписать назначение"),
  signTheAppointment: b("Sign the appointment", "وقّعوا التفويض", "Подписать назначение"),
  withdraw: b("Withdraw", "اسحبوه"),
  yes: b("Yes", "نعم", "Да"),
} as const;

export const T_CLIENT_UI = {
  arrives: b("arrives", "الوصول"),
  // (a day reached reads as done, and a file with no date says so: it read "arrives not known yet", "arrives 2 days
  // ago"; audit of 15 November)
  arrived: b("arrived", "الوصول"),
  arrivalUnknown: b("arrival not known yet", "موعد الوصول غير معروف بعد"),
  from: b("From", "من", "От"),
  fromYou: b("From you", "منكم", "От вас"),
  noOpenFiles: b("No open files.", "لا ملفات مفتوحة."),
  overdue: b("overdue", "متأخر", "просрочено"),
  sendACorrection: b("Send a correction", "أرسلوا التصحيح", "Отправить исправление"),
  submit: b("Submit", "تقديم", "Отправить"),
  toCorrect: b("To correct", "للتصحيح", "К исправлению"),
} as const;

export const T_PARTY_UI = {
  carrierCode: b("Carrier code", "رمز الناقل", "Код перевозчика"),
  customsBroker: b("Customs broker", "المخلّص الجمركي", "Таможенный представитель"),
  forwarder: b("Forwarder", "وكيل الشحن", "Экспедитор"),
  importer: b("Importer", "المستورد", "Импортер"),
  onSila: b("On Sila", "في صلة"),
  onThisShipment: b("On this shipment", "في هذه الشحنة"),
  shippingLine: b("Shipping line", "الخط الملاحي"),
  supplier: b("Supplier", "المورد", "Поставщик"),
  text: b(", ", "، ", ", "),
  where: b("Where", "المكان", "Где"),
} as const;

export const T_NEXT_STEP_UI = {
  alsoWaiting: b("Also waiting", "بانتظار أيضاً"),
  confirm: b("Confirm", "تأكيد", "Подтвердить"),
  nextStep: b("Next step", "الخطوة التالية"),
  sendThemOnAutomaticallyAs: b("Send them on automatically as they come in", "أرسلوها تلقائياً عند وصولها"),
  sentOnAutomaticallyAsThey: b("Sent on automatically as they come in", "تُرسل تلقائياً عند وصولها"),
  text: b(", ", "، ", ", "),
  whatEachGets: b("What each gets", "ما يصل إلى كل طرف"),
} as const;

export const T_OVERVIEW_UI = {
  answer: b("Answer", "أجيبوا"),
  open: b("Open", "افتحوا", "Открыть"),
} as const;

export const T_PAGES_UI = {
  nextPage: b("Next page", "الصفحة التالية"),
  pages: b("Pages", "الصفحات"),
  previousPage: b("Previous page", "الصفحة السابقة"),
} as const;

export const T_SEND_DOC_UI = {
  send: b("Send", "أرسلوا", "Отправить"),
  sendItTo: b("Send it to", "أرسلوه إلى"),
  sendTo: b("Send to…", "أرسلوه إلى…"),
  sentTheySeeItIn: b("Sent. They see it in the file and are told.", "أُرسل. يرونه في الملف ويصلهم إشعار."),
  theySeeItInThe: b("They see it in the file from now on, its later versions too, and are told.", "يرونه في الملف من الآن، ونسخه اللاحقة أيضاً، ويصلهم إشعار."),
} as const;

export const T_SEND_ELSEWHERE_UI = {
  asking: b("Asking…", "جارٍ السؤال…"),
  beforeThisEblCanLeave: b("Before this eBL can leave Sila, it needs:", "قبل أن يغادر سند الشحن صلة، يلزم:"),
  checkTheParty: b("Check the party", "تحققوا من الطرف"),
  checkingTheEbl: b("Checking the eBL…", "جارٍ فحص سند الشحن…"),
  code: b("Code", "الرمز"),
  codeType: b("Code type", "نوع الرمز"),
  ebl: b("eBL", "سند الشحن", "eBL"),
  platform: b("Platform", "المنصة"),
  receivingPartySCode: b("Receiving party's code", "رمز الطرف المستلم"),
  sendTheEbl: b("Send the eBL", "أرسلوا سند الشحن"),
  sendToAnotherEblPlatform: b("Send to another eBL platform", "إرسال إلى منصة سندات شحن إلكترونية أخرى"),
  to: b("To", "إلى", "Кому"),
} as const;

export const T_SHARE_LINK_UI = {
  copyLink: b("Copy link", "انسخوا الرابط"),
  linkCopied: b("Link copied", "نُسخ الرابط"),
  sendTheLinkYourself: b("Send the link yourself", "أرسلوا الرابط بأنفسكم"),
  share: b("Share", "مشاركة"),
} as const;

export const T_CLOSE_ACCOUNT_UI = {
  access: b("Access", "الصلاحيات"),
  closeTheAccount: b("Close the account", "أغلقوا الحساب"),
  closeTheCompanySAccount: b("Close the company's account", "إغلاق حساب الشركة"),
  declaredAndCancelledFilesStay: b("Declared and cancelled files stay, as the record", "تبقى الملفات المقدَّم بيانها والملغاة سجلاً"),
  deleteTheAccount: b("Delete the account", "احذفوا الحساب", "Удалить учетную запись"),
  deleteYourAccount: b("Delete your account", "حذف حسابكم"),
  endsForEveryoneAtThe: b("Ends for everyone at the company", "تنتهي لكل من في الشركة"),
  files: b("Files", "الملفات", "Досье"),
  finishOrCancelTheseFiles: b("Finish or cancel these files first:", "أكملوا هذه الملفات أو ألغوها أولاً:"),
  keepIt: b("Keep it", "أبقوه"),
  nothingWasDeletedSignIn: b("Nothing was deleted: sign in again as yourself.", "لم يُحذف شيء: سجّلوا الدخول مجدداً بحسابكم."),
  nothingWasDeletedTheRequest: b("Nothing was deleted: the request ran out. Ask for it again.", "لم يُحذف شيء: انتهت مهلة الطلب. اطلبوه مجدداً."),
  nothingWasDeletedYouDidn: b("Nothing was deleted: you didn't sign in again.", "لم يُحذف شيء: لم تسجّلوا الدخول مجدداً."),
  signInAgainToDelete: b("Sign in again to delete it", "سجّلوا الدخول مجدداً لحذفه"),
  text: b(", ", "، ", ", "),
  youLeaveEveryCompanyYou: b("You leave every company you work for, and your sign-in and e-mail address are deleted. Your name stays on what you did on files, as the record the law keeps.", "تغادرون كل شركة تعملون فيها، ويُحذف دخولكم وبريدكم الإلكتروني. يبقى اسمكم على ما قمتم به في الملفات، سجلاً كما يقتضي القانون."),
} as const;

export const T_CREDIT_CANCEL_UI = {
  agreeToCancel: b("Agree to cancel", "وافقوا على الإلغاء"),
  ifYouKeepItWhy: b("If you keep it, why (optional)", "إن أبقيتموه، السبب (اختياري)"),
  keepTheCredit: b("Keep the credit", "أبقوا الاعتماد"),
  recordItCancelled: b("Record it cancelled", "سجّلوه ملغى"),
  recordItStanding: b("Record it standing", "سجّلوه قائماً"),
  sendTheCancellation: b("Send the cancellation", "أرسلوا الإلغاء"),
  signAndSend: b("Sign and send", "وقّعوا وأرسلوا", "Подписать и отправить"),
  why: b("Why", "السبب", "Причина"),
  yourReference: b("Your reference", "مرجعكم", "Ваш номер"),
  yourReferenceOptional: b("Your reference (optional)", "مرجعكم (اختياري)", "Ваш номер (необязательно)"),
} as const;

export const T_ENDING_UI = {
  by: b("by", "بحلول"),
  itsDecision: b("Its decision", "قرارها"),
  itsReferenceFromItsNotice: b("Its reference, from its notice", "مرجعها، من إشعارها"),
  on: b("On", "بتاريخ", "Дата"),
  recordIt: b("Record it", "سجّلوه", "Записать"),
  reference: b("Reference", "المرجع", "Номер"),
} as const;

export const T_GO_AHEAD_UI = {
  notNow: b("Not now", "ليس الآن"),
  oneThingListedHereIs: b("One thing listed here is still open.", "لا يزال أمر واحد مذكور هنا مفتوحاً."),
  youCanGoAheadNow: b("You can go ahead now. The file records what was open.", "يمكنكم المضي قدماً الآن، ويسجّل الملف ما لم يكتمل."),
} as const;

export const T_DOC_INLINE_UI = {
  close: b("Close", "إغلاق", "Закрыть"),
  download: b("Download", "تنزيل", "Скачать"),
  verify: b("Verify", "تحققوا"),
} as const;

export const T_SAILING_UI = {
  eMailForDeliveryOrders: b("E-mail for delivery orders", "البريد الإلكتروني لأذونات التسليم", "Адрес электронной почты для деливери-ордеров"),
  expectedAtTheBorderCarrier: b("Expected at the border (carrier's schedule)", "الوصول المتوقع إلى المنفذ (من جدول الناقل)"),
  expectedToArriveCarrierS: b("Expected to arrive (carrier's schedule)", "الوصول المتوقع (من جدول الناقل)"),
  noneSharedContainer: b("None: shared container", "لا يوجد: حاوية مشتركة"),
  notKnownYet: b("Not known yet", "غير معروف بعد", "Пока неизвестно"),
  someoneElse: b("Someone else", "جهة أخرى"),
  theImporterReturnsEachOne: b("The importer returns each one empty after collecting the goods. Leave it blank for cargo in a shared container.", "يعيد المستورد كل حاوية فارغة بعد استلام البضاعة. اتركه فارغاً للبضاعة في حاوية مشتركة."),
} as const;

export const T_PLACE_PICKER_UI = {
  borderCrossings: b("Border crossings", "المنافذ الحدودية"),
  change: b("Change", "تغيير"),
  loadingPlaces: b("Loading places…", "جارٍ تحميل الأماكن…"),
  otherPlaces: b("Other places", "أماكن أخرى"),
  text: b(", ", "، ", ", "),
} as const;

export const T_AUTOFILL_UI = {
  autofillFromTheDocument: b("Autofill from the document", "املؤوا من المستند"),
  hideTheDocument: b("Hide the document", "أخفوا المستند"),
  readingTheDocument: b("Reading the document…", "جارٍ قراءة المستند…", "Чтение документа…"),
  showTheDocument: b("Show the document", "اعرضوا المستند"),
  silaCouldnTReadThis: b("Sila couldn't read this file. Type its details from it.", "تعذّر على صلة قراءة هذا الملف. اكتبوا بياناته منه."),
  silaDoesnTReadThis: b("Sila doesn't read this kind of document. Type its details.", "لا تقرأ صلة هذا النوع من المستندات. اكتبوا بياناته."),
  silaFoundNothingToFill: b("Sila found nothing to fill on this document. Type its details.", "لم تجد صلة ما تملؤه من هذا المستند. اكتبوا بياناته."),
  theDocumentSDetailsAs: b("The document's details, as it states them", "بيانات المستند كما يذكرها"),
} as const;

export const T_PAPER_UPLOAD_UI = {
  aCarrierWithoutItsOwn: b("A carrier without its own ships (SCAC)", "ناقل لا يملك سفناً (رمز SCAC)"),
  aShippingLineSmdgCode: b("A shipping line (SMDG code)", "خط ملاحي (رمز SMDG)"),
  asOnTheLicence4: b("As on the licence: 4 letters for the bank, KW, 2 for its city, and 3 more for a branch (SILAKWKW)", "كما في الترخيص: 4 أحرف للبنك ثم KW ثم حرفان للمدينة، و3 أخرى للفرع (SILAKWKW)"),
  askedUnder: b("Asked under", "مطلوبة بموجب", "Требуется согласно"),
  authorisedToSign: b("Authorised to sign", "المفوضون بالتوقيع", "Уполномоченные подписывать"),
  bicSwiftCode: b("BIC (SWIFT code)", "رمز BIC (سويفت)", "BIC (код SWIFT)"),
  carrierCode: b("Carrier code", "رمز الناقل", "Код перевозчика"),
  chooseTheFile: b("Choose the file", "اختاروا الملف", "Выберите файл"),
  document: b("Document", "المستند", "Документ"),
  file: b("File", "الملف", "Досье"),
  giveTheBankSBic: b("Give the bank's BIC, as on the licence", "أدخلوا رمز BIC للبنك كما في الترخيص"),
  giveTheCarrierCode: b("Give the carrier code", "أدخلوا رمز الناقل"),
  itReplacesTheCurrentOne: b("It replaces the current one for your open shipments and your broker. The old one stays on the record.", "تحل محل الحالية لشحناتكم المفتوحة ولدى مخلّصكم، وتبقى القديمة في السجل."),
  legalName: b("Legal name", "الاسم القانوني", "Полное наименование"),
  legalNameAsOnIt: b("Legal name, as on it", "الاسم القانوني كما فيه"),
  leiIfItHasOne: b("LEI, if it has one", "معرّف LEI إن وُجد"),
  n2To4Letters: b("2 to 4 letters", "من 2 إلى 4 أحرف"),
  nameWhoItAuthorisesTo: b("Name who it authorises to sign", "اذكروا من تفوّضونهم بالتوقيع"),
  notAValidLei: b("Not a valid LEI", "ليس معرّف LEI صحيحاً"),
  number: b("Number", "الرقم", "Номер"),
  onYourLinksThePerson: b("On your links, the person signing chooses their name from this list.", "على روابطكم، يختار الموقّع اسمه من هذه القائمة."),
  readyToSign: b("Ready to sign.", "جاهز للتوقيع.", "Готово к подписанию."),
  registeredAddress: b("Registered address", "العنوان المسجّل", "Юридический адрес"),
  registeredAddressAsOnIt: b("Registered address, as on it", "العنوان المسجّل كما فيه"),
  signAndAdd: b("Sign and add", "وقّعوا وأضيفوا", "Подписать и добавить"),
  signAndReplace: b("Sign and replace", "وقّعوا واستبدلوا"),
  silaSReviewerChecksIt: b("Sila's reviewer checks it. It stays on your company's account, and every shipment uses it from there.", "يراجعها مراجع صلة، وتبقى في حساب شركتكم وتستخدمها كل شحنة من هناك."),
  useAnExampleDocument: b("Use an example document", "استخدموا مستنداً مثالاً", "Использовать пример документа"),
  whoItAuthorisesToSign: b("Who it authorises to sign, one name per line", "من تفوّضهم بالتوقيع، اسماً في كل سطر"),
  youCarryAs: b("You carry as", "تنقلون بصفتكم"),
} as const;

export const T_BL_SCREEN_UI = {
  backToTheRequest: b("Back to the request", "العودة إلى الطلب", "Назад к запросу"),
  backToTheShipment: b("Back to the shipment", "العودة إلى الشحنة"),
  decline: b("Decline", "اعتذروا", "Отказаться"),
  declineTheAmendment: b("Decline the amendment", "اعتذروا عن التعديل", "Отказаться от изменения"),
  draft: b("Draft", "المسودة"),
  fillInTheForm: b("Fill in the form", "املؤوا النموذج"),
  issue: b("Issue", "أصدروا"),
  issuedAs: b("Issued as", "نوع الإصدار"),
  itMayHaveExpiredOr: b("It may have expired, or the bill of lading isn't yours to issue.", "ربما انتهت صلاحيته، أو أن سند الشحن هذا لا يصدر عنكم."),
  nothingMoreIsNeededFrom: b("Nothing more is needed from you for it.", "لا شيء مطلوب منكم بعد الآن لهذه الشحنة."),
  number: b("Number", "الرقم", "Номер"),
  reissue: b("Reissue", "أعيدوا الإصدار"),
  save: b("Save", "احفظوا"),
  saved: b("Saved", "حُفظت"),
  shipment: b("Shipment", "الشحنة", "Поставка"),
  shippedOnBoard: b("Shipped on board", "تاريخ الشحن على متن السفينة", "Дата погрузки на борт"),
  signAndIssue: b("Sign and issue", "وقّعوا وأصدروا"),
  suggested: b("suggested", "مقترحة"),
  theBillStandsAsIssued: b("The bill stands as issued. The holder reads your reason.", "يبقى السند كما صدر، ويقرأ الحامل سببكم."),
  thisLinkIsNotValid: b("This link is not valid", "هذا الرابط غير صالح", "Эта ссылка недействительна"),
  thisLinkNoLongerWorks: b("This link no longer works", "لم يعد هذا الرابط يعمل"),
  thisShipmentWasCancelled: b("This shipment was cancelled", "أُلغيت هذه الشحنة"),
  to: b("To", "إلى", "Кому"),
  whyYouDeclineIt: b("Why you decline it", "سبب الاعتذار"),
  youAreNoLongerOn: b("You are no longer on this shipment, or its exchange space has closed.", "لم تعودوا طرفاً في هذه الشحنة، أو أُغلقت مساحة التبادل."),
} as const;

export const T_TITLES_UI = {
  aStraightBillItsConsignee: b("A straight bill: its consignee surrenders it", "سند شحن اسمي: يسلّمه المرسل إليه"),
  askedOfYou: b("Asked of you", "المطلوب منكم"),
  billsOfLading: b("Bills of lading", "سندات الشحن", "Коносаменты"),
  close: b("Close", "إغلاق", "Закрыть"),
  credit: b("Credit", "الاعتماد", "Аккредитив"),
  eblsYouHold: b("eBLs you hold", "سندات الشحن الإلكترونية لديكم"),
  from: b("from", "من", "от"),
  issuedAndPassedOn: b("Issued and passed on", "الصادرة والمنقولة"),
  issuedBy: b("issued by", "صادرة عن"),
  noEblWithYouNow: b("No eBL with you now", "لا سند شحن إلكتروني لديكم الآن"),
  open: b("Open", "افتحوا", "Открыть"),
  openTheEbl: b("Open the eBL", "افتحوا سند الشحن"),
  openTheFile: b("Open the file", "افتحوا الملف", "Открыть досье"),
  passOn: b("Pass on", "انقلوها"),
  passedOn: b("Passed on", "المنقولة"),
  presentedThroughYou: b("Presented through you", "مقدّمة عبركم", "Представлено через вас"),
  presentedToYou: b("Presented to you", "مقدّمة إليكم", "Представлено вам"),
  returnedBy: b("returned by", "أعادها"),
  sentForCollectionThroughYou: b("Sent for collection through you", "مرسلة للتحصيل عبركم", "Отправлено на инкассо через вас"),
  sentToYouForCollection: b("Sent to you for collection", "مرسلة إليكم للتحصيل", "Отправлено вам на инкассо"),
  surrenderItToTheCarrier: b("Surrender it to the carrier's agent for delivery", "سلّموها لوكيل الناقل لاستلام البضاعة"),
  // (a bank holding the eBL under its credit or collection passes it on, or returns it, once it decides on the documents:
  // never to the carrier for delivery itself; manual run 15)
  decideOnTheDocumentsFirst: b("Passed on or returned once you decide on the documents", "تُنقل أو تُعاد بعد قراركم في المستندات"),
} as const;

export const T_ON_CHAIN_UI = {
  onThePublicChain: b("On the public chain", "على السلسلة العامة"),
  showFewer: b("Show fewer", "اعرضوا أقل"),
  waiting: b("Waiting", "بالانتظار"),
} as const;
