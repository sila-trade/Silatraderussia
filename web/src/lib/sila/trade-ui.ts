import type { Bi } from "../i18n";

// The fixed words of page.tsx, said here once: the screen holds none of its own (the owner's
// consolidation plan, step 2).

const b = (en: string, ar: string, ru?: string): Bi => ({ en, ar, ru });

export const T_PARTNERS_UI = {
  addAnotherBrokerByIts: b("Add another broker by its e-mail", "أضيفوا مخلّصاً آخر ببريده", "Добавить другого таможенного представителя по адресу электронной почты"),
  addTheBroker: b("Add the broker", "أضيفوا المخلّص", "Добавить таможенного представителя"),
  addYourBrokerByIts: b("Add your broker by its e-mail", "أضيفوا مخلّصكم ببريده", "Добавить вашего таможенного представителя по адресу электронной почты"),
  appointAgain: b("Appoint again", "فوّضوه مجدداً", "Назначить снова"),
  broker: b("Broker", "المخلّص", "Таможенный представитель"),
  carryOnWithTheNew: b("Carry on with the new shipment you started", "تابعوا الشحنة الجديدة التي بدأتموها", "Продолжить начатую новую поставку"),
  checkedBySilaAsIt: b("Checked by Sila as it registers", "تتحقق منها صلة عند تسجيله", "Проверено Sila при регистрации"),
  customsBroker: b("Customs broker", "المخلّص الجمركي", "Таможенный представитель"),
  done: b("Done", "تم", "Готово"),
  end: b("End", "إنهاء", "Прекратить"),
  fromYourShipmentFilesThere: b("From your shipment files. There is no public directory. You reach a company through a file.", "من ملفات شحناتكم. لا يوجد دليل عام، تصلون إلى الشركة عبر ملف.", "Из ваших досье поставок. Публичного справочника нет. С компанией вы связываетесь через досье."),
  licence: b("Licence", "الرخصة", "Лицензия"),
  no: b("No", "لا", "Нет"),
  noBrokerAppointed: b("No broker appointed", "لا مخلّص مفوّض", "Таможенный представитель не назначен"),
  notOnSilaYet: b("Not on Sila yet", "غير مسجّل في صلة بعد", "Еще нет в Sila"),
  nothingFound: b("Nothing found", "لم يُعثر على شيء", "Ничего не найдено"),
  onlyRegisteredRepresentativesFile: b("Only licensed Russian brokers file declarations. Sila verifies each brokerage's licence.", "يقدّم البيانات المخلّصون المرخّصون فقط، وتتحقق صلة من رخصة كل مكتب تخليص.", "Декларации подают только таможенные представители из реестра ФТС. Sila проверяет полномочия каждого."),
  searchByCompanyEMail: b("Search by company, e-mail or country", "ابحثوا بالشركة أو البريد الإلكتروني أو الدولة", "Поиск по компании, адресу электронной почты или стране"),
  sendFilesToCustoms: b("Send files to customs", "إرسال الملفات إلى الجمارك", "Направлять досье в таможню"),
  signAppointment: b("Sign appointment", "توقيع التفويض", "Подписать назначение"),
  signTheAppointment: b("Sign the appointment", "وقّعوا التفويض", "Подписать назначение"),
  theBrokerageSEMail: b("The brokerage's e-mail", "البريد الإلكتروني لمكتب التخليص", "Адрес электронной почты таможенного представителя"),
  tradingPartners: b("Trading partners", "الشركاء التجاريون", "Торговые партнеры"),
  withdraw: b("Withdraw", "اسحب", "Отозвать"),
  yes: b("Yes", "نعم", "Да"),
  youSignTheBrokerS: b("You sign the broker's appointment now. If the broker is on Sila, the appointment reaches it at once. If not, Sila invites it, and it can accept once it has registered and Sila has verified it.", "توقّعون تفويضه الآن. إن كان في صلة يصله فوراً، وإلا تدعوه صلة ويمكنه قبوله بعد تسجيله وتوثيقه.", "Вы подписываете назначение таможенного представителя сейчас. Если он есть в Sila, назначение сразу дойдет до него. Если нет, Sila его пригласит, и он сможет принять назначение после регистрации и проверки Sila."),
} as const;

export const T_DOCUMENTS_UI = {
  attach: b("Attach", "إرفاق", "Приложить"),
  chooseItsShipmentFile: b("Choose its shipment file", "اختاروا ملف شحنتها", "Выберите досье поставки"),
  document: b("Document", "المستند", "Документ"),
  from: b("From", "من", "От"),
  intoTheFileOf: b("Into the file of", "إلى ملف", "В досье"),
  nothingFound: b("Nothing found", "لم يُعثر على شيء", "Ничего не найдено"),
  searchByDocumentNumberFile: b("Search by document, number, file or company", "ابحثوا بالمستند أو الرقم أو الملف أو الشركة", "Поиск по документу, номеру, досье или компании"),
  shipment: b("Shipment", "الشحنة", "Поставка"),
  shipmentFile: b("Shipment file", "ملف الشحنة", "Досье поставки"),
  when: b("When", "متى", "Когда"),
} as const;

export const T_PAPERS_UI = {
  add: b("Add", "أضيفوا", "Добавить"),
  askedUnder: b("Asked under", "مطلوبة بموجب", "Требуется согласно"),
  onYourAccount: b("On your account", "في حسابكم", "В вашей учетной записи"),
  upload: b("Upload", "رفع", "Загрузить"),
  uploadRenewed: b("Upload renewed", "ارفعوا النسخة المجدّدة", "Загрузить обновленный"),
  yourBrokerSeesThese: b("Your broker sees these", "يراها مخلّصكم", "Ваш таможенный представитель видит это"),
} as const;

export const T_TRADE_UI = {
  addPapers: b("Add papers", "أضيفوا الأوراق", "Добавить документы"),
  newShipment: b("New shipment", "شحنة جديدة", "Новая поставка"),
  yourFiles: b("Your files", "ملفاتكم", "Ваши досье"),
  yourShipments: b("Your shipments", "شحناتكم", "Ваши поставки"),
  yourShipmentsToRussia: b("Your shipments to Russia", "شحناتكم إلى روسيا", "Ваши поставки в Россию"),
} as const;

export const T_SHIPMENT_UI = {
  allShipments: b("All shipments", "كل الشحنات", "Все поставки"),
  itMayBelongToAnother: b("It may belong to another company.", "قد تكون لشركة أخرى.", "Возможно, он принадлежит другой компании."),
  shipmentNotFound: b("Shipment not found", "الشحنة غير موجودة", "Поставка не найдена"),
} as const;

export const T_SHIPMENTS_UI = {
  allShipments: b("All shipments", "كل الشحنات", "Все поставки"),
  everyShipmentFileYouRe: b("Every shipment file you're a party to.", "كل ملفات الشحنات التي أنتم طرف فيها.", "Все досье поставок, в которых вы участвуете."),
  newShipment: b("New shipment", "شحنة جديدة", "Новая поставка"),
} as const;

export const T_BL_UI = {
  allShipments: b("All shipments", "كل الشحنات", "Все поставки"),
  itMayBelongToAnother: b("It may belong to another company.", "قد تكون لشركة أخرى.", "Возможно, он принадлежит другой компании."),
  shipmentNotFound: b("Shipment not found", "الشحنة غير موجودة", "Поставка не найдена"),
} as const;

export const T_MESSAGES_UI = {
  messages: b("Messages", "الرسائل", "Сообщения"),
} as const;

export const T_NAME_BROKER_UI = {
  anotherBrokerageByItsE: b("Another brokerage, by its e-mail", "مكتب آخر، ببريده الإلكتروني", "Другой таможенный представитель, по адресу электронной почты"),
  brokerageSName: b("Brokerage's name", "اسم مكتب التخليص", "Наименование таможенного представителя"),
  customsBrokerage: b("Customs brokerage", "مكتب التخليص الجمركي", "Таможенный представитель"),
  itsEMail: b("Its e-mail", "بريده الإلكتروني", "Его адрес электронной почты"),
  nameTheBroker: b("Name the broker", "سمّوا المخلّص", "Указать таможенного представителя"),
  notOnSilaYetSila: b("Not on Sila yet: Sila invites it to register, and its appointment waits for it.", "إن لم يكن في صلة بعد، تدعوه صلة إلى التسجيل، وينتظره التفويض.", "Еще нет в Sila: Sila приглашает его зарегистрироваться, и назначение его ждет."),
} as const;

export const T_NAME_SUPPLIER_UI = {
  aNewSupplier: b("A new supplier", "مورد جديد", "Новый поставщик"),
  country: b("Country", "الدولة", "Страна"),
  itGetsASecureLink: b("It gets a secure link and registers on Sila from it to take part in the electronic bill of lading", "يصله رابط آمن ويسجّل منه في صلة للمشاركة في سند الشحن الإلكتروني", "Он получает защищенную ссылку и регистрируется по ней в Sila, чтобы участвовать в оформлении электронного коносамента"),
  itGetsASecureLink2: b("It gets a secure link. No account needed", "يصله رابط آمن دون حاجة إلى حساب", "Он получает защищенную ссылку. Учетная запись не нужна"),
  nameItAndSendThe: b("Name it and send the request", "سمّوه وأرسلوا الطلب", "Укажите его и отправьте запрос"),
  nameYourSupplier: b("Name your supplier", "سمّوا مورّدكم", "Укажите поставщика"),
  notOnSilaYet: b(" · not on Sila yet", " · غير مسجّل في صلة بعد", " · еще нет в Sila"),
  supplierSCompanyName: b("Supplier's company name", "اسم شركة المورد", "Наименование компании-поставщика"),
  theCompanySellingYouThe: b("The company selling you the goods. It gets one request for exactly the documents this shipment needs.", "الشركة التي تبيعكم البضاعة. يصلها طلب واحد بالمستندات التي تحتاجها هذه الشحنة بالضبط.", "Компания, которая продает вам товары. Она получает один запрос ровно на те документы, которые нужны этой поставке."),
} as const;

export const T_APPOINT_UI = {
  customsBroker: b("Customs broker", "المخلّص الجمركي", "Таможенный представитель"),
  customsBrokerAppointment: b("Customs broker appointment", "تفويض المخلّص الجمركي", "Назначение таможенного представителя"),
  decline: b("Decline", "اعتذروا عنه", "Отклонить"),
  licence: b("Licence", "الرخصة", "Лицензия"),
  no: b("No", "لا", "Нет"),
  sendMyFilesToCustoms: b("Send my files to customs before arrival", "إرسال ملفاتنا إلى الجمارك قبل الوصول", "Направлять мои досье в таможню до прибытия"),
  sendToCustomsBeforeArrival: b("Send to customs before arrival", "إرسال إلى الجمارك قبل الوصول", "Направить в таможню до прибытия"),
  shipment: b("Shipment", "الشحنة", "Поставка"),
  shipments: b("Shipments", "الشحنات", "Поставки"),
  signAppointment: b("Sign appointment", "توقيع التفويض", "Подписать назначение"),
  signTheAppointment: b("Sign the appointment", "وقّعوا التفويض", "Подписать назначение"),
  withdraw: b("Withdraw", "اسحبوه", "Отозвать"),
  yes: b("Yes", "نعم", "Да"),
} as const;

export const T_CLIENT_UI = {
  arrives: b("arrives", "الوصول", "прибывает"),
  // (a day reached reads as done, and a file with no date says so: it read "arrives not known yet", "arrives 2 days
  // ago"; audit of 15 November)
  arrived: b("arrived", "الوصول", "прибыло"),
  arrivalUnknown: b("arrival not known yet", "موعد الوصول غير معروف بعد", "дата прибытия пока неизвестна"),
  from: b("From", "من", "От"),
  fromYou: b("From you", "منكم", "От вас"),
  noOpenFiles: b("No open files.", "لا ملفات مفتوحة.", "Открытых досье нет."),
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
  onSila: b("On Sila", "في صلة", "В Sila"),
  onThisShipment: b("On this shipment", "في هذه الشحنة", "По этой поставке"),
  shippingLine: b("Shipping line", "الخط الملاحي", "Судоходная линия"),
  supplier: b("Supplier", "المورد", "Поставщик"),
  text: b(", ", "، ", ", "),
  where: b("Where", "المكان", "Где"),
} as const;

export const T_NEXT_STEP_UI = {
  alsoWaiting: b("Also waiting", "بانتظار أيضاً", "Также ожидается"),
  confirm: b("Confirm", "تأكيد", "Подтвердить"),
  nextStep: b("Next step", "الخطوة التالية", "Следующий шаг"),
  sendThemOnAutomaticallyAs: b("Send them on automatically as they come in", "أرسلوها تلقائياً عند وصولها", "Пересылать автоматически по мере поступления"),
  sentOnAutomaticallyAsThey: b("Sent on automatically as they come in", "تُرسل تلقائياً عند وصولها", "Пересылаются автоматически по мере поступления"),
  text: b(", ", "، ", ", "),
  whatEachGets: b("What each gets", "ما يصل إلى كل طرف", "Что получает каждый"),
} as const;

export const T_OVERVIEW_UI = {
  answer: b("Answer", "أجيبوا", "Ответить"),
  open: b("Open", "افتحوا", "Открыть"),
} as const;

export const T_PAGES_UI = {
  nextPage: b("Next page", "الصفحة التالية", "Следующая страница"),
  pages: b("Pages", "الصفحات", "Страницы"),
  previousPage: b("Previous page", "الصفحة السابقة", "Предыдущая страница"),
} as const;

export const T_SEND_DOC_UI = {
  send: b("Send", "أرسلوا", "Отправить"),
  sendItTo: b("Send it to", "أرسلوه إلى", "Отправить"),
  sendTo: b("Send to…", "أرسلوه إلى…", "Отправить…"),
  sentTheySeeItIn: b("Sent. They see it in the file and are told.", "أُرسل. يرونه في الملف ويصلهم إشعار.", "Отправлено. Они видят его в досье и получают уведомление."),
  theySeeItInThe: b("They see it in the file from now on, its later versions too, and are told.", "يرونه في الملف من الآن، ونسخه اللاحقة أيضاً، ويصلهم إشعار.", "С этого момента они видят его в досье, включая последующие версии, и получают уведомление."),
} as const;

export const T_SEND_ELSEWHERE_UI = {
  asking: b("Asking…", "جارٍ السؤال…", "Запрос…"),
  beforeThisEblCanLeave: b("Before this eBL can leave Sila, it needs:", "قبل أن يغادر سند الشحن صلة، يلزم:", "Прежде чем этот электронный коносамент сможет покинуть Sila, нужно:"),
  checkTheParty: b("Check the party", "تحققوا من الطرف", "Проверить сторону"),
  checkingTheEbl: b("Checking the eBL…", "جارٍ فحص سند الشحن…", "Проверка электронного коносамента…"),
  code: b("Code", "الرمز", "Код"),
  codeType: b("Code type", "نوع الرمز", "Тип кода"),
  ebl: b("eBL", "سند الشحن", "eBL"),
  platform: b("Platform", "المنصة", "Платформа"),
  receivingPartySCode: b("Receiving party's code", "رمز الطرف المستلم", "Код принимающей стороны"),
  sendTheEbl: b("Send the eBL", "أرسلوا سند الشحن", "Отправить электронный коносамент"),
  sendToAnotherEblPlatform: b("Send to another eBL platform", "إرسال إلى منصة سندات شحن إلكترونية أخرى", "Отправить на другую платформу электронных коносаментов"),
  to: b("To", "إلى", "Кому"),
} as const;

export const T_SHARE_LINK_UI = {
  copyLink: b("Copy link", "انسخوا الرابط", "Скопировать ссылку"),
  linkCopied: b("Link copied", "نُسخ الرابط", "Ссылка скопирована"),
  sendTheLinkYourself: b("Send the link yourself", "أرسلوا الرابط بأنفسكم", "Отправить ссылку самостоятельно"),
  share: b("Share", "مشاركة", "Поделиться"),
} as const;

export const T_CLOSE_ACCOUNT_UI = {
  access: b("Access", "الصلاحيات", "Доступ"),
  closeTheAccount: b("Close the account", "أغلقوا الحساب", "Закрыть учетную запись"),
  closeTheCompanySAccount: b("Close the company's account", "إغلاق حساب الشركة", "Закрыть учетную запись компании"),
  declaredAndCancelledFilesStay: b("Declared and cancelled files stay, as the record", "تبقى الملفات المقدَّم بيانها والملغاة سجلاً", "Задекларированные и отмененные досье сохраняются как запись"),
  deleteTheAccount: b("Delete the account", "احذفوا الحساب", "Удалить учетную запись"),
  deleteYourAccount: b("Delete your account", "حذف حسابكم", "Удалить вашу учетную запись"),
  endsForEveryoneAtThe: b("Ends for everyone at the company", "تنتهي لكل من في الشركة", "Прекращается для всех сотрудников компании"),
  files: b("Files", "الملفات", "Досье"),
  finishOrCancelTheseFiles: b("Finish or cancel these files first:", "أكملوا هذه الملفات أو ألغوها أولاً:", "Сначала завершите или отмените эти досье:"),
  keepIt: b("Keep it", "أبقوه", "Оставить"),
  nothingWasDeletedSignIn: b("Nothing was deleted: sign in again as yourself.", "لم يُحذف شيء: سجّلوا الدخول مجدداً بحسابكم.", "Ничего не удалено: войдите снова под своей учетной записью."),
  nothingWasDeletedTheRequest: b("Nothing was deleted: the request ran out. Ask for it again.", "لم يُحذف شيء: انتهت مهلة الطلب. اطلبوه مجدداً.", "Ничего не удалено: срок запроса истек. Запросите снова."),
  nothingWasDeletedYouDidn: b("Nothing was deleted: you didn't sign in again.", "لم يُحذف شيء: لم تسجّلوا الدخول مجدداً.", "Ничего не удалено: вы не вошли повторно."),
  signInAgainToDelete: b("Sign in again to delete it", "سجّلوا الدخول مجدداً لحذفه", "Войдите снова, чтобы удалить"),
  text: b(", ", "، ", ", "),
  youLeaveEveryCompanyYou: b("You leave every company you work for, and your sign-in and e-mail address are deleted. Your name stays on what you did on files, as the record the law keeps.", "تغادرون كل شركة تعملون فيها، ويُحذف دخولكم وبريدكم الإلكتروني. يبقى اسمكم على ما قمتم به في الملفات، سجلاً كما يقتضي القانون.", "Вы выходите из всех компаний, в которых работаете, а ваши данные для входа и адрес электронной почты удаляются. Ваше имя остается на действиях в досье как запись, которую хранит закон."),
} as const;

export const T_CREDIT_CANCEL_UI = {
  agreeToCancel: b("Agree to cancel", "وافقوا على الإلغاء", "Согласиться на отмену"),
  ifYouKeepItWhy: b("If you keep it, why (optional)", "إن أبقيتموه، السبب (اختياري)", "Если сохраняете, укажите причину (необязательно)"),
  keepTheCredit: b("Keep the credit", "أبقوا الاعتماد", "Сохранить аккредитив"),
  recordItCancelled: b("Record it cancelled", "سجّلوه ملغى", "Записать отмененным"),
  recordItStanding: b("Record it standing", "سجّلوه قائماً", "Записать действующим"),
  sendTheCancellation: b("Send the cancellation", "أرسلوا الإلغاء", "Отправить отмену"),
  signAndSend: b("Sign and send", "وقّعوا وأرسلوا", "Подписать и отправить"),
  why: b("Why", "السبب", "Причина"),
  yourReference: b("Your reference", "مرجعكم", "Ваш номер"),
  yourReferenceOptional: b("Your reference (optional)", "مرجعكم (اختياري)", "Ваш номер (необязательно)"),
} as const;

export const T_ENDING_UI = {
  by: b("by", "بحلول", "до"),
  itsDecision: b("Its decision", "قرارها", "Его решение"),
  itsReferenceFromItsNotice: b("Its reference, from its notice", "مرجعها، من إشعارها", "Его номер, из уведомления"),
  on: b("On", "بتاريخ", "Дата"),
  recordIt: b("Record it", "سجّلوه", "Записать"),
  reference: b("Reference", "المرجع", "Номер"),
} as const;

export const T_GO_AHEAD_UI = {
  notNow: b("Not now", "ليس الآن", "Не сейчас"),
  oneThingListedHereIs: b("One thing listed here is still open.", "لا يزال أمر واحد مذكور هنا مفتوحاً.", "Один пункт из перечисленных здесь еще открыт."),
  youCanGoAheadNow: b("You can go ahead now. The file records what was open.", "يمكنكم المضي قدماً الآن، ويسجّل الملف ما لم يكتمل.", "Вы можете продолжить сейчас. Досье фиксирует, что было открыто."),
} as const;

export const T_DOC_INLINE_UI = {
  close: b("Close", "إغلاق", "Закрыть"),
  download: b("Download", "تنزيل", "Скачать"),
  verify: b("Verify", "تحققوا", "Проверить"),
} as const;

export const T_SAILING_UI = {
  eMailForDeliveryOrders: b("E-mail for delivery orders", "البريد الإلكتروني لأذونات التسليم", "Адрес электронной почты для деливери-ордеров"),
  expectedAtTheBorderCarrier: b("Expected at the border (carrier's schedule)", "الوصول المتوقع إلى المنفذ (من جدول الناقل)", "Ожидается на границе (по расписанию перевозчика)"),
  expectedToArriveCarrierS: b("Expected to arrive (carrier's schedule)", "الوصول المتوقع (من جدول الناقل)", "Ожидаемое прибытие (по расписанию перевозчика)"),
  noneSharedContainer: b("None: shared container", "لا يوجد: حاوية مشتركة", "Нет: сборный контейнер"),
  notKnownYet: b("Not known yet", "غير معروف بعد", "Пока неизвестно"),
  someoneElse: b("Someone else", "جهة أخرى", "Другое лицо"),
  theImporterReturnsEachOne: b("The importer returns each one empty after collecting the goods. Leave it blank for cargo in a shared container.", "يعيد المستورد كل حاوية فارغة بعد استلام البضاعة. اتركه فارغاً للبضاعة في حاوية مشتركة.", "Импортер возвращает каждый порожним после получения товаров. Оставьте пустым для груза в сборном контейнере."),
} as const;

export const T_PLACE_PICKER_UI = {
  borderCrossings: b("Border crossings", "المنافذ الحدودية", "Пункты пропуска"),
  change: b("Change", "تغيير", "Изменить"),
  loadingPlaces: b("Loading places…", "جارٍ تحميل الأماكن…", "Загрузка мест…"),
  otherPlaces: b("Other places", "أماكن أخرى", "Другие места"),
  text: b(", ", "، ", ", "),
} as const;

export const T_AUTOFILL_UI = {
  autofillFromTheDocument: b("Autofill from the document", "املؤوا من المستند", "Заполнить по документу"),
  hideTheDocument: b("Hide the document", "أخفوا المستند", "Скрыть документ"),
  readingTheDocument: b("Reading the document…", "جارٍ قراءة المستند…", "Чтение документа…"),
  showTheDocument: b("Show the document", "اعرضوا المستند", "Показать документ"),
  silaCouldnTReadThis: b("Sila couldn't read this file. Type its details from it.", "تعذّر على صلة قراءة هذا الملف. اكتبوا بياناته منه.", "Sila не удалось прочитать этот файл. Введите сведения из него."),
  silaDoesnTReadThis: b("Sila doesn't read this kind of document. Type its details.", "لا تقرأ صلة هذا النوع من المستندات. اكتبوا بياناته.", "Sila не читает документы такого вида. Введите сведения."),
  silaFoundNothingToFill: b("Sila found nothing to fill on this document. Type its details.", "لم تجد صلة ما تملؤه من هذا المستند. اكتبوا بياناته.", "Sila не нашла в этом документе ничего для заполнения. Введите сведения."),
  theDocumentSDetailsAs: b("The document's details, as it states them", "بيانات المستند كما يذكرها", "Сведения документа, как они в нем указаны"),
} as const;

export const T_PAPER_UPLOAD_UI = {
  aCarrierWithoutItsOwn: b("A carrier without its own ships (SCAC)", "ناقل لا يملك سفناً (رمز SCAC)", "Перевозчик без собственных судов (SCAC)"),
  aShippingLineSmdgCode: b("A shipping line (SMDG code)", "خط ملاحي (رمز SMDG)", "Судоходная линия (код SMDG)"),
  asOnTheLicence4: b("As on the licence: 4 letters for the bank, KW, 2 for its city, and 3 more for a branch (SILAKWKW)", "كما في الترخيص: 4 أحرف للبنك ثم KW ثم حرفان للمدينة، و3 أخرى للفرع (SILAKWKW)", "Как в реквизитах банка: 4 буквы банка, RU, 2 — город и еще 3 — филиал (SABRRUMM)"),
  askedUnder: b("Asked under", "مطلوبة بموجب", "Требуется согласно"),
  authorisedToSign: b("Authorised to sign", "المفوضون بالتوقيع", "Уполномоченные подписывать"),
  bicSwiftCode: b("BIC (SWIFT code)", "رمز BIC (سويفت)", "BIC (код SWIFT)"),
  carrierCode: b("Carrier code", "رمز الناقل", "Код перевозчика"),
  chooseTheFile: b("Choose the file", "اختاروا الملف", "Выберите файл"),
  document: b("Document", "المستند", "Документ"),
  file: b("File", "الملف", "Досье"),
  giveTheBankSBic: b("Give the bank's BIC, as on the licence", "أدخلوا رمز BIC للبنك كما في الترخيص", "Укажите BIC банка, как в лицензии"),
  giveTheCarrierCode: b("Give the carrier code", "أدخلوا رمز الناقل", "Укажите код перевозчика"),
  itReplacesTheCurrentOne: b("It replaces the current one for your open shipments and your broker. The old one stays on the record.", "تحل محل الحالية لشحناتكم المفتوحة ولدى مخلّصكم، وتبقى القديمة في السجل.", "Он заменяет текущий для ваших открытых поставок и вашего таможенного представителя. Прежний остается в записи."),
  legalName: b("Legal name", "الاسم القانوني", "Полное наименование"),
  legalNameAsOnIt: b("Legal name, as on it", "الاسم القانوني كما فيه", "Полное наименование, как в документе"),
  leiIfItHasOne: b("LEI, if it has one", "معرّف LEI إن وُجد", "LEI, если есть"),
  n2To4Letters: b("2 to 4 letters", "من 2 إلى 4 أحرف", "От 2 до 4 букв"),
  nameWhoItAuthorisesTo: b("Name who it authorises to sign", "اذكروا من تفوّضونهم بالتوقيع", "Укажите, кого он уполномочивает подписывать"),
  notAValidLei: b("Not a valid LEI", "ليس معرّف LEI صحيحاً", "Недействительный LEI"),
  number: b("Number", "الرقم", "Номер"),
  onYourLinksThePerson: b("On your links, the person signing chooses their name from this list.", "على روابطكم، يختار الموقّع اسمه من هذه القائمة.", "По вашим ссылкам подписант выбирает свое имя из этого списка."),
  readyToSign: b("Ready to sign.", "جاهز للتوقيع.", "Готово к подписанию."),
  registeredAddress: b("Registered address", "العنوان المسجّل", "Юридический адрес"),
  registeredAddressAsOnIt: b("Registered address, as on it", "العنوان المسجّل كما فيه", "Юридический адрес, как в документе"),
  signAndAdd: b("Sign and add", "وقّعوا وأضيفوا", "Подписать и добавить"),
  signAndReplace: b("Sign and replace", "وقّعوا واستبدلوا", "Подписать и заменить"),
  silaSReviewerChecksIt: b("Sila's reviewer checks it. It stays on your company's account, and every shipment uses it from there.", "يراجعها مراجع صلة، وتبقى في حساب شركتكم وتستخدمها كل شحنة من هناك.", "Его проверяет проверяющий Sila. Документ хранится в учетной записи вашей компании, и каждая поставка использует его оттуда."),
  useAnExampleDocument: b("Use an example document", "استخدموا مستنداً مثالاً", "Использовать пример документа"),
  whoItAuthorisesToSign: b("Who it authorises to sign, one name per line", "من تفوّضهم بالتوقيع، اسماً في كل سطر", "Кого он уполномочивает подписывать, по одному имени в строке"),
  youCarryAs: b("You carry as", "تنقلون بصفتكم", "Вы перевозите как"),
} as const;

export const T_BL_SCREEN_UI = {
  backToTheRequest: b("Back to the request", "العودة إلى الطلب", "Назад к запросу"),
  backToTheShipment: b("Back to the shipment", "العودة إلى الشحنة", "Назад к поставке"),
  decline: b("Decline", "اعتذروا", "Отказаться"),
  declineTheAmendment: b("Decline the amendment", "اعتذروا عن التعديل", "Отказаться от изменения"),
  draft: b("Draft", "المسودة", "Проект"),
  fillInTheForm: b("Fill in the form", "املؤوا النموذج", "Заполните форму"),
  issue: b("Issue", "أصدروا", "Выдать"),
  issuedAs: b("Issued as", "نوع الإصدار", "Выдан как"),
  itMayHaveExpiredOr: b("It may have expired, or the bill of lading isn't yours to issue.", "ربما انتهت صلاحيته، أو أن سند الشحن هذا لا يصدر عنكم.", "Возможно, срок истек, или выдавать этот коносамент не вам."),
  nothingMoreIsNeededFrom: b("Nothing more is needed from you for it.", "لا شيء مطلوب منكم بعد الآن لهذه الشحنة.", "От вас по ней больше ничего не требуется."),
  number: b("Number", "الرقم", "Номер"),
  reissue: b("Reissue", "أعيدوا الإصدار", "Выдать повторно"),
  save: b("Save", "احفظوا", "Сохранить"),
  saved: b("Saved", "حُفظت", "Сохранено"),
  shipment: b("Shipment", "الشحنة", "Поставка"),
  shippedOnBoard: b("Shipped on board", "تاريخ الشحن على متن السفينة", "Дата погрузки на борт"),
  signAndIssue: b("Sign and issue", "وقّعوا وأصدروا", "Подписать и выдать"),
  suggested: b("suggested", "مقترحة", "предложено"),
  theBillStandsAsIssued: b("The bill stands as issued. The holder reads your reason.", "يبقى السند كما صدر، ويقرأ الحامل سببكم.", "Коносамент остается в выданном виде. Держатель увидит вашу причину."),
  thisLinkIsNotValid: b("This link is not valid", "هذا الرابط غير صالح", "Эта ссылка недействительна"),
  thisLinkNoLongerWorks: b("This link no longer works", "لم يعد هذا الرابط يعمل", "Эта ссылка больше не работает"),
  thisShipmentWasCancelled: b("This shipment was cancelled", "أُلغيت هذه الشحنة", "Эта поставка отменена"),
  to: b("To", "إلى", "Кому"),
  whyYouDeclineIt: b("Why you decline it", "سبب الاعتذار", "Почему вы отклоняете"),
  youAreNoLongerOn: b("You are no longer on this shipment, or its exchange space has closed.", "لم تعودوا طرفاً في هذه الشحنة، أو أُغلقت مساحة التبادل.", "Вы больше не участвуете в этой поставке, или ее пространство обмена закрыто."),
} as const;

export const T_TITLES_UI = {
  aStraightBillItsConsignee: b("A straight bill: its consignee surrenders it", "سند شحن اسمي: يسلّمه المرسل إليه", "Именной коносамент: его сдает грузополучатель"),
  askedOfYou: b("Asked of you", "المطلوب منكم", "Запрошено у вас"),
  billsOfLading: b("Bills of lading", "سندات الشحن", "Коносаменты"),
  close: b("Close", "إغلاق", "Закрыть"),
  credit: b("Credit", "الاعتماد", "Аккредитив"),
  eblsYouHold: b("eBLs you hold", "سندات الشحن الإلكترونية لديكم", "Ваши электронные коносаменты"),
  from: b("from", "من", "от"),
  issuedAndPassedOn: b("Issued and passed on", "الصادرة والمنقولة", "Выданные и переданные"),
  issuedBy: b("issued by", "صادرة عن", "выдан"),
  noEblWithYouNow: b("No eBL with you now", "لا سند شحن إلكتروني لديكم الآن", "Сейчас у вас нет электронных коносаментов"),
  open: b("Open", "افتحوا", "Открыть"),
  openTheEbl: b("Open the eBL", "افتحوا سند الشحن", "Открыть электронный коносамент"),
  openTheFile: b("Open the file", "افتحوا الملف", "Открыть досье"),
  passOn: b("Pass on", "انقلوها", "Передать"),
  passedOn: b("Passed on", "المنقولة", "Переданные"),
  presentedThroughYou: b("Presented through you", "مقدّمة عبركم", "Представлено через вас"),
  presentedToYou: b("Presented to you", "مقدّمة إليكم", "Представлено вам"),
  returnedBy: b("returned by", "أعادها", "возвращен"),
  sentForCollectionThroughYou: b("Sent for collection through you", "مرسلة للتحصيل عبركم", "Отправлено на инкассо через вас"),
  sentToYouForCollection: b("Sent to you for collection", "مرسلة إليكم للتحصيل", "Отправлено вам на инкассо"),
  surrenderItToTheCarrier: b("Surrender it to the carrier's agent for delivery", "سلّموها لوكيل الناقل لاستلام البضاعة", "Сдайте его агенту перевозчика для выдачи груза"),
  // (a bank holding the eBL under its credit or collection passes it on, or returns it, once it decides on the documents:
  // never to the carrier for delivery itself; manual run 15)
  decideOnTheDocumentsFirst: b("Passed on or returned once you decide on the documents", "تُنقل أو تُعاد بعد قراركم في المستندات", "Передается дальше или возвращается после вашего решения по документам"),
} as const;

export const T_ON_CHAIN_UI = {
  onThePublicChain: b("On the public chain", "على السلسلة العامة", "В публичном блокчейне"),
  showFewer: b("Show fewer", "اعرضوا أقل", "Показать меньше"),
  waiting: b("Waiting", "بالانتظار", "Ожидается"),
} as const;
