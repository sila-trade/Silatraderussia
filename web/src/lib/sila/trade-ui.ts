import type { Bi } from "../i18n";

// The fixed words of page.tsx, said here once: the screen holds none of its own (the owner's
// consolidation plan, step 2).

const b = (en: string, ru?: string): Bi => ({ en, ru });

export const T_PARTNERS_UI = {
  addAnotherBrokerByIts: b("Add another broker by its e-mail", "Добавить другого таможенного представителя по адресу электронной почты"),
  addTheBroker: b("Add the broker", "Добавить таможенного представителя"),
  addYourBrokerByIts: b("Add your broker by its e-mail", "Добавить вашего таможенного представителя по адресу электронной почты"),
  appointAgain: b("Appoint again", "Назначить повторно"),
  broker: b("Broker", "Таможенный представитель"),
  carryOnWithTheNew: b("Carry on with the new shipment you started", "Продолжить оформление начатой поставки"),
  checkedBySilaAsIt: b("Checked by Sila as it registers", "Проверяется Sila при регистрации"),
  customsBroker: b("Customs broker", "Таможенный представитель"),
  done: b("Done", "Готово"),
  end: b("End", "Прекратить"),
  fromYourShipmentFilesThere: b("From your shipment files. There is no public directory. You reach a company through a file.", "Из ваших досье поставок. Публичного справочника нет. С компанией вы связываетесь через досье."),
  licence: b("Register no.", "Номер в реестре"),
  no: b("No", "Нет"),
  noBrokerAppointed: b("No broker appointed", "Таможенный представитель не назначен"),
  notOnSilaYet: b("Not on Sila yet", "Еще нет в Sila"),
  nothingFound: b("Nothing found", "Ничего не найдено"),
  onlyRegisteredRepresentativesFile: b("Declarations for others are filed by customs representatives in the FCS register. Sila checks each one's entry.", "Декларации подают только таможенные представители из реестра ФТС. Sila проверяет полномочия каждого."),
  searchByCompanyEMail: b("Search by company, e-mail or country", "Поиск по компании, адресу электронной почты или стране"),
  sendFilesToCustoms: b("Send files to customs", "Направлять досье в таможню"),
  signAppointment: b("Sign appointment", "Подписать назначение"),
  signTheAppointment: b("Sign the appointment", "Подписать назначение"),
  theBrokerageSEMail: b("The brokerage's e-mail", "Адрес электронной почты таможенного представителя"),
  tradingPartners: b("Trading partners", "Торговые партнеры"),
  removeFromTheList: b("Remove from the list", "Убрать из списка"),
  withdraw: b("Withdraw", "Отозвать"),
  yes: b("Yes", "Да"),
  youSignTheBrokerS: b("You sign the broker's appointment now. If the broker is on Sila, the appointment reaches it at once. If not, Sila invites it, and it can accept once it has registered and Sila has verified it.", "Вы подписываете назначение таможенного представителя сейчас. Если он есть в Sila, назначение сразу поступит к нему. Если нет, Sila его пригласит, и он сможет принять назначение после регистрации и проверки Sila."),
} as const;

export const T_DOCUMENTS_UI = {
  everyFile: b("Every file", "Все досье"),
  everyDocument: b("Every document", "Все документы"),
  everyCompany: b("Every company", "Все компании"),
  attach: b("Attach", "Приложить"),
  chooseItsShipmentFile: b("Choose its shipment file", "Выберите досье поставки"),
  document: b("Document", "Документ"),
  from: b("From", "Отправитель"),
  intoTheFileOf: b("Into the file of", "В досье"),
  nothingFound: b("Nothing found", "Ничего не найдено"),
  searchByDocumentNumberFile: b("Search by document, number, file or company", "Поиск по документу, номеру, досье или компании"),
  shipment: b("Shipment", "Поставка"),
  shipmentFile: b("Shipment file", "Досье поставки"),
  when: b("When", "Дата"),
} as const;

export const T_PAPERS_UI = {
  verifyCompany: b("Get your company verified", "Пройти проверку компании"),
  add: b("Add", "Добавить"),
  askedUnder: b("Asked under", "Требуется согласно"),
  onYourAccount: b("On your account", "В вашей учетной записи"),
  upload: b("Upload", "Загрузить"),
  uploadRenewed: b("Upload renewed", "Загрузить новый"),
  yourBrokerSeesThese: b("Your broker sees these", "Эти документы видит ваш таможенный представитель"),
} as const;

export const T_TRADE_UI = {
  addPapers: b("Add papers", "Добавить документы"),
  newShipment: b("New shipment", "Новая поставка"),
  yourFiles: b("Your files", "Ваши досье"),
  yourShipments: b("Your shipments", "Ваши поставки"),
  yourShipmentsToRussia: b("Your shipments to Russia", "Ваши поставки в Россию"),
} as const;

export const T_SHIPMENT_UI = {
  allShipments: b("All shipments", "Все поставки"),
  itMayBelongToAnother: b("It may belong to another company.", "Возможно, поставка относится к другой компании."),
  shipmentNotFound: b("Shipment not found", "Поставка не найдена"),
} as const;

export const T_SHIPMENTS_UI = {
  allShipments: b("All shipments", "Все поставки"),
  everyShipmentFileYouRe: b("Every shipment file you're a party to.", "Все досье поставок, в которых вы участвуете."),
  newShipment: b("New shipment", "Новая поставка"),
} as const;

export const T_BL_UI = {
  allShipments: b("All shipments", "Все поставки"),
  itMayBelongToAnother: b("It may belong to another company.", "Возможно, поставка относится к другой компании."),
  shipmentNotFound: b("Shipment not found", "Поставка не найдена"),
} as const;

export const T_MESSAGES_UI = {
  messages: b("Messages", "Сообщения"),
} as const;

export const T_NAME_BROKER_UI = {
  anotherBrokerageByItsE: b("Another brokerage, by its e-mail", "Другой таможенный представитель, по адресу электронной почты"),
  brokerageSName: b("Brokerage's name", "Наименование таможенного представителя"),
  customsBrokerage: b("Customs brokerage", "Таможенный представитель"),
  itsEMail: b("Its e-mail", "Адрес электронной почты"),
  nameTheBroker: b("Name the broker", "Указать таможенного представителя"),
  notOnSilaYetSila: b("Not on Sila yet: Sila invites it to register, and its appointment waits for it.", "Еще нет в Sila: Sila пригласит его зарегистрироваться, а назначение будет ждать его ответа."),
} as const;

export const T_NAME_SUPPLIER_UI = {
  aNewSupplier: b("A new supplier", "Новый поставщик"),
  country: b("Country", "Страна"),
  itGetsASecureLink: b("It gets a secure link and registers on Sila from it to take part in the electronic bill of lading", "Он получает защищенную ссылку и регистрируется по ней в Sila, чтобы участвовать в оформлении электронного коносамента"),
  itGetsASecureLink2: b("It gets a secure link. No account needed", "Он получает защищенную ссылку. Учетная запись не нужна"),
  nameItAndSendThe: b("Name it and send the request", "Указать поставщика и направить запрос"),
  nameYourSupplier: b("Name your supplier", "Укажите поставщика"),
  notOnSilaYet: b(" · not on Sila yet", " · еще нет в Sila"),
  supplierSCompanyName: b("Supplier's company name", "Наименование компании-поставщика"),
  theCompanySellingYouThe: b("The company selling you the goods. It gets one request for exactly the documents this shipment needs.", "Компания-продавец. Она получит один запрос ровно на те документы, которые нужны для этой поставки."),
} as const;

export const T_APPOINT_UI = {
  customsBroker: b("Customs broker", "Таможенный представитель"),
  customsBrokerAppointment: b("Customs broker appointment", "Назначение таможенного представителя"),
  decline: b("Decline", "Отклонить"),
  licence: b("Register no.", "Номер в реестре"),
  no: b("No", "Нет"),
  sendMyFilesToCustoms: b("Send my files to customs before arrival", "Направлять мои досье в таможню до прибытия"),
  sendToCustomsBeforeArrival: b("Send to customs before arrival", "Направить в таможню до прибытия"),
  shipment: b("Shipment", "Поставка"),
  shipments: b("Shipments", "Поставки"),
  signAppointment: b("Sign appointment", "Подписать назначение"),
  signTheAppointment: b("Sign the appointment", "Подписать назначение"),
  withdraw: b("Withdraw", "Отозвать"),
  yes: b("Yes", "Да"),
} as const;

export const T_CLIENT_UI = {
  arrives: b("arrives", "прибывает"),
  // (a day reached reads as done, and a file with no date says so: it read "arrives not known yet", "arrives 2 days
  // ago"; audit of 15 November)
  arrived: b("arrived", "прибыли"),
  arrivalUnknown: b("arrival not known yet", "дата прибытия пока неизвестна"),
  from: b("From", "Отправитель"),
  fromYou: b("From you", "От вас"),
  noOpenFiles: b("No open files.", "Открытых досье нет."),
  overdue: b("overdue", "не представлен в срок"),
  sendACorrection: b("Send a correction", "Направить исправление"),
  submit: b("Submit", "Представить"),
  toCorrect: b("To correct", "Требуется исправление"),
} as const;

export const T_PARTY_UI = {
  carrierCode: b("Carrier code", "Код перевозчика"),
  customsBroker: b("Customs broker", "Таможенный представитель"),
  forwarder: b("Forwarder", "Экспедитор"),
  importer: b("Importer", "Импортер"),
  onSila: b("On Sila", "В Sila"),
  onThisShipment: b("On this shipment", "По этой поставке"),
  shippingLine: b("Shipping line", "Судоходная линия"),
  supplier: b("Supplier", "Поставщик"),
  text: b(", ", ", "),
  where: b("Where", "Где"),
} as const;

export const T_NEXT_STEP_UI = {
  alsoWaiting: b("Also waiting", "Также ожидается"),
  confirm: b("Confirm", "Подтвердить"),
  nextStep: b("Next step", "Следующий шаг"),
  sendThemOnAutomaticallyAs: b("Send them on automatically as they come in", "Направлять автоматически по мере поступления"),
  sentOnAutomaticallyAsThey: b("Sent on automatically as they come in", "Направляются автоматически по мере поступления"),
  text: b(", ", ", "),
  whatEachGets: b("What each gets", "Что получает каждый"),
} as const;

export const T_OVERVIEW_UI = {
  answer: b("Answer", "Ответить"),
  open: b("Open", "Открыть"),
} as const;

export const T_PAGES_UI = {
  nextPage: b("Next page", "Следующая страница"),
  pages: b("Pages", "Страницы"),
  previousPage: b("Previous page", "Предыдущая страница"),
} as const;

export const T_SEND_DOC_UI = {
  send: b("Send", "Направить"),
  sendItTo: b("Send it to", "Кому направить"),
  sendTo: b("Send to…", "Направить…"),
  sentTheySeeItIn: b("Sent. They see it in the file and are told.", "Направлено. Получатели видят документ в досье и получили уведомление."),
  theySeeItInThe: b("They see it in the file from now on, its later versions too, and are told.", "С этого момента они видят его в досье, включая последующие версии, и получают уведомление."),
} as const;

export const T_SEND_ELSEWHERE_UI = {
  asking: b("Asking…", "Запрос…"),
  beforeThisEblCanLeave: b("Before this eBL can leave Sila, it needs:", "Чтобы передать этот электронный коносамент за пределы Sila, необходимо:"),
  checkTheParty: b("Check the party", "Проверить сторону"),
  checkingTheEbl: b("Checking the eBL…", "Проверка электронного коносамента…"),
  code: b("Code", "Код"),
  codeType: b("Code type", "Тип кода"),
  ebl: b("eBL", "eBL"),
  platform: b("Platform", "Платформа"),
  receivingPartySCode: b("Receiving party's code", "Код принимающей стороны"),
  sendTheEbl: b("Send the eBL", "Передать электронный коносамент"),
  sendToAnotherEblPlatform: b("Send to another eBL platform", "Передать на другую платформу электронных коносаментов"),
  to: b("To", "Кому"),
} as const;

export const T_SHARE_LINK_UI = {
  copyLink: b("Copy link", "Скопировать ссылку"),
  linkCopied: b("Link copied", "Ссылка скопирована"),
  sendTheLinkYourself: b("Send the link yourself", "Направить ссылку самостоятельно"),
  share: b("Share", "Поделиться"),
} as const;

export const T_CLOSE_ACCOUNT_UI = {
  access: b("Access", "Доступ"),
  closeTheAccount: b("Close the account", "Закрыть учетную запись"),
  closeTheCompanySAccount: b("Close the company's account", "Закрыть учетную запись компании"),
  declaredAndCancelledFilesStay: b("Declared and cancelled files stay, as the record", "Досье с поданной декларацией и отмененные досье сохраняются в архиве"),
  deleteTheAccount: b("Delete the account", "Удалить учетную запись"),
  deleteYourAccount: b("Delete your account", "Удалить свою учетную запись"),
  endsForEveryoneAtThe: b("Ends for everyone at the company", "Прекращается для всех сотрудников компании"),
  files: b("Files", "Досье"),
  finishOrCancelTheseFiles: b("Finish or cancel these files first:", "Сначала завершите или отмените эти досье:"),
  keepIt: b("Keep it", "Оставить"),
  nothingWasDeletedSignIn: b("Nothing was deleted: sign in again as yourself.", "Ничего не удалено: войдите снова под своей учетной записью."),
  nothingWasDeletedTheRequest: b("Nothing was deleted: the request ran out. Ask for it again.", "Ничего не удалено: срок запроса истек. Запросите снова."),
  nothingWasDeletedYouDidn: b("Nothing was deleted: you didn't sign in again.", "Ничего не удалено: вы не вошли повторно."),
  signInAgainToDelete: b("Sign in again to delete it", "Войдите снова, чтобы удалить"),
  text: b(", ", ", "),
  youLeaveEveryCompanyYou: b("You leave every company you work for, and your sign-in and e-mail address are deleted. Your name stays on what you did on files, as the record the law keeps.", "Вы выходите из всех компаний, в которых работаете, а ваши данные для входа и адрес электронной почты удаляются. Ваше имя сохраняется в записях о ваших действиях в досье, как того требует закон."),
} as const;

export const T_CREDIT_CANCEL_UI = {
  agreeToCancel: b("Agree to cancel", "Согласиться на аннулирование"),
  ifYouKeepItWhy: b("If you keep it, why (optional)", "Причина отказа (необязательно)"),
  keepTheCredit: b("Keep the credit", "Отказаться от аннулирования"),
  recordItCancelled: b("Record it cancelled", "Отметить аннулирование"),
  recordItStanding: b("Record it standing", "Отметить, что аккредитив действует"),
  sendTheCancellation: b("Send the cancellation", "Направить запрос на аннулирование"),
  signAndSend: b("Sign and send", "Подписать и направить"),
  why: b("Why", "Причина"),
  yourReference: b("Your reference", "Ваш номер"),
} as const;

export const T_ENDING_UI = {
  by: b("by", "до"),
  itsDecision: b("Its decision", "Решение"),
  itsReferenceFromItsNotice: b("Its reference, from its notice", "Номер решения из уведомления"),
  on: b("On", "Дата"),
  recordIt: b("Record it", "Зафиксировать"),
  reference: b("Reference", "Номер"),
} as const;

export const T_GO_AHEAD_UI = {
  notNow: b("Not now", "Не сейчас"),
  oneThingListedHereIs: b("One thing listed here is still open.", "Один пункт из перечисленных еще не закрыт."),
  youCanGoAheadNow: b("You can go ahead now. The file records what was open.", "Продолжить можно сейчас; в досье будет отмечено, какие пункты оставались незакрытыми."),
} as const;

export const T_DOC_INLINE_UI = {
  close: b("Close", "Закрыть"),
  download: b("Download", "Скачать"),
  verify: b("Verify", "Проверить"),
} as const;

export const T_SAILING_UI = {
  eMailForDeliveryOrders: b("E-mail for delivery orders", "Адрес электронной почты для деливери-ордеров"),
  expectedAtTheBorderCarrier: b("Expected at the border (carrier's schedule)", "Ожидается на границе (по расписанию перевозчика)"),
  expectedToArriveCarrierS: b("Expected to arrive (carrier's schedule)", "Ожидаемое прибытие (по расписанию перевозчика)"),
  noneSharedContainer: b("None: shared container", "Нет: сборный контейнер"),
  notKnownYet: b("Not known yet", "Пока неизвестно"),
  someoneElse: b("Someone else", "Другое лицо"),
  theImporterReturnsEachOne: b("The importer returns each one empty after collecting the goods. Leave it blank for cargo in a shared container.", "Импортер возвращает каждый контейнер порожним после получения товаров. Для груза в сборном контейнере оставьте поле пустым."),
} as const;

export const T_PLACE_PICKER_UI = {
  borderCrossings: b("Border crossings", "Пункты пропуска"),
  change: b("Change", "Изменить"),
  loadingPlaces: b("Loading places…", "Загрузка списка мест…"),
  otherPlaces: b("Other places", "Другие места"),
  text: b(", ", ", "),
} as const;

export const T_AUTOFILL_UI = {
  autofillFromTheDocument: b("Autofill from the document", "Заполнить по документу"),
  hideTheDocument: b("Hide the document", "Скрыть документ"),
  readingTheDocument: b("Reading the document…", "Распознавание документа…"),
  showTheDocument: b("Show the document", "Показать документ"),
  silaCouldnTReadYet: b("Sila couldn't finish reading this file just now. Try Autofill again in a few minutes, or type its details from it.", "Sila не успела прочитать этот файл. Нажмите «Заполнить по документу» через несколько минут или введите сведения вручную."),
  silaCouldnTReadThis: b("Sila couldn't read this file. Type its details from it.", "Sila не удалось распознать этот файл. Введите сведения вручную."),
  silaDoesnTReadThis: b("Sila doesn't read this kind of document. Type its details.", "Sila не распознает документы такого вида. Введите сведения вручную."),
  silaFoundNothingToFill: b("Sila found nothing to fill on this document. Type its details.", "Sila не нашла в этом документе ничего для заполнения. Введите сведения вручную."),
  theDocumentSDetailsAs: b("The document's details, as it states them", "Сведения документа, как они в нем указаны"),
} as const;

export const T_PAPER_UPLOAD_UI = {
  aCarrierWithoutItsOwn: b("SCAC (the NMFTA's register, lines and NVOCCs alike)", "SCAC (реестр NMFTA; и линии, и NVOCC)"),
  aShippingLineSmdgCode: b("SMDG liner code", "Код линии SMDG"),
  asOnTheLicence4: b("As in the bank's details: 4 letters for the bank, RU, 2 for its city, and 3 more for a branch (SABRRUMM)", "Как в реквизитах банка: 4 буквы банка, RU, 2 — город и еще 3 — филиал (SABRRUMM)"),
  askedUnder: b("Asked under", "Требуется согласно"),
  authorisedToSign: b("Authorised to sign", "Лица с правом подписи"),
  bicSwiftCode: b("BIC (SWIFT code)", "BIC (код SWIFT)"),
  carrierCode: b("Carrier code", "Код перевозчика"),
  chooseTheFile: b("Choose the file", "Выбрать файл"),
  document: b("Document", "Документ"),
  file: b("File", "Файл"),
  giveTheBankSBic: b("Give the bank's BIC, as in its details", "Укажите BIC банка, как в его реквизитах"),
  giveTheCarrierCode: b("Give the carrier code", "Укажите код перевозчика"),
  itReplacesTheCurrentOneForYourShipments: b("It replaces the current one for the open shipments you work on. The old one stays on the record.", "Новый документ заменит текущий для открытых поставок, с которыми вы работаете. Прежний сохранится в истории."),
  itReplacesTheCurrentOne: b("It replaces the current one for your open shipments and your broker. The old one stays on the record.", "Новый документ заменит текущий для ваших открытых поставок и таможенного представителя. Прежний сохранится в истории."),
  legalName: b("Legal name", "Полное наименование"),
  legalNameAsOnIt: b("Legal name, as on it", "Полное наименование, как в документе"),
  leiIfItHasOne: b("LEI, if it has one", "LEI, если есть"),
  n2To4Letters: b("2 to 4 letters", "От 2 до 4 букв"),
  nameWhoItAuthorisesTo: b("Name who it authorises to sign", "Укажите, кого он уполномочивает подписывать"),
  notAValidLei: b("Not a valid LEI", "Недействительный LEI"),
  number: b("Number", "Номер"),
  onYourLinksThePerson: b("On your links, the person signing chooses their name from this list.", "По вашим ссылкам подписант выбирает свое имя из этого списка."),
  readyToSign: b("Ready to sign.", "Можно подписывать."),
  registeredAddress: b("Registered address", "Юридический адрес"),
  registeredAddressAsOnIt: b("Registered address, as on it", "Юридический адрес, как в документе"),
  signAndAdd: b("Sign and add", "Подписать и добавить"),
  signAndReplace: b("Sign and replace", "Подписать и заменить"),
  silaSReviewerChecksIt: b("Sila's reviewer checks it. It stays on your company's account, and every shipment uses it from there.", "Документ проверит сотрудник Sila. Он хранится в учетной записи вашей компании и используется для каждой поставки."),
  useAnExampleDocument: b("Use an example document", "Использовать пример документа"),
  whoItAuthorisesToSign: b("Who it authorises to sign, one name per line", "Кого он уполномочивает подписывать, по одному имени в строке"),
  youCarryAs: b("Your carrier code, by its register", "Ваш код перевозчика по реестру"),
} as const;

export const T_BL_SCREEN_UI = {
  backToTheRequest: b("Back to the request", "Назад к запросу"),
  backToTheShipment: b("Back to the shipment", "Назад к поставке"),
  decline: b("Decline", "Отказаться"),
  declineTheAmendment: b("Decline the amendment", "Отказаться от изменения"),
  draft: b("Draft", "Проект"),
  fillInTheForm: b("Fill in the form", "Заполните форму"),
  issue: b("Issue", "Выдать"),
  issuedAs: b("Issued as", "Форма выдачи"),
  itMayHaveExpiredOr: b("It may have expired, or the bill of lading isn't yours to issue.", "Возможно, срок действия ссылки истек или этот коносамент выдаете не вы."),
  nothingMoreIsNeededFrom: b("Nothing more is needed from you for it.", "От вас по ней больше ничего не требуется."),
  number: b("Number", "Номер"),
  reissue: b("Reissue", "Выдать повторно"),
  save: b("Save", "Сохранить"),
  saved: b("Saved", "Сохранено"),
  shipment: b("Shipment", "Поставка"),
  shippedOnBoard: b("Shipped on board", "Дата погрузки на борт"),
  signAndIssue: b("Sign and issue", "Подписать и выдать"),
  suggested: b("suggested", "рекомендуется"),
  theBillStandsAsIssued: b("The bill stands as issued. The holder reads your reason.", "Коносамент остается в выданном виде. Держатель увидит вашу причину."),
  thisLinkIsNotValid: b("This link is not valid", "Эта ссылка недействительна"),
  thisLinkNoLongerWorks: b("This link no longer works", "Эта ссылка больше не работает"),
  thisShipmentWasCancelled: b("This shipment was cancelled", "Эта поставка отменена"),
  to: b("To", "Кому"),
  whyYouDeclineIt: b("Why you decline it", "Причина отказа"),
  youAreNoLongerOn: b("You are no longer on this shipment, or its exchange space has closed.", "Вы больше не участвуете в этой поставке, или обмен документами по ней завершен."),
} as const;

export const T_TITLES_UI = {
  aStraightBillItsConsignee: b("A straight bill: its consignee surrenders it", "Именной коносамент: его сдает грузополучатель"),
  askedOfYou: b("Asked of you", "Запрошено у вас"),
  billsOfLading: b("Bills of lading", "Коносаменты"),
  close: b("Close", "Закрыть"),
  credit: b("Credit", "Аккредитив"),
  eblsYouHold: b("eBLs you hold", "Ваши электронные коносаменты"),
  from: b("from", "от"),
  issuedAndPassedOn: b("Issued and passed on", "Выданные и переданные"),
  issuedBy: b("issued by", "выдан"),
  noEblWithYouNow: b("No eBL with you now", "Сейчас у вас нет электронных коносаментов"),
  open: b("Open", "Открыть"),
  openTheEbl: b("Open the eBL", "Открыть электронный коносамент"),
  openTheFile: b("Open the file", "Открыть досье"),
  passOn: b("Pass on", "Передать"),
  passedOn: b("Passed on", "Переданные"),
  presentedThroughYou: b("Presented through you", "Представлено через вас"),
  presentedToYou: b("Presented to you", "Представлено вам"),
  returnedBy: b("returned by", "возвращен"),
  sentForCollectionThroughYou: b("Sent for collection through you", "Направлено на инкассо через вас"),
  sentToYouForCollection: b("Sent to you for collection", "Направлено вам на инкассо"),
  surrenderItToTheCarrier: b("Surrender it to the carrier's agent for delivery", "Сдайте его агенту перевозчика для выдачи груза"),
  // (a bank holding the eBL under its credit or collection passes it on, or returns it, once it decides on the documents:
  // never to the carrier for delivery itself; manual run 15)
  decideOnTheDocumentsFirst: b("Passed on or returned once you decide on the documents", "Передается дальше или возвращается после вашего решения по документам"),
} as const;

export const T_ON_CHAIN_UI = {
  onThePublicChain: b("On the public chain", "В публичном блокчейне"),
  showFewer: b("Show fewer", "Показать меньше"),
  waiting: b("Waiting", "Ожидается"),
} as const;
