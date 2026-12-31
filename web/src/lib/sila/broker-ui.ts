import type { Bi } from "../i18n";
import { cite } from "./law";

// The fixed words of page.tsx, said here once: the screen holds none of its own (the owner's
// consolidation plan, step 2).

const b = (en: string, ru?: string): Bi => ({ en, ru });

/** The decision the DVD-1 sheet shares the carriage and the insurance by (EEC Board Decision 83/2018, point 1): cited beside its subtitle. */
export const DTS1_LAW = cite("eec-board-83-2018");

export const DECLARATION_UI = {
  downloadTheDocuments: b("Download the documents", "Скачать документы"),
  // (the sheet as a PDF until the FCS format is built; no reference export in another format: the owner, c25)
  sheetPdf: b("Save the declaration sheet as PDF", "Сохранить лист сведений в PDF"),
  afterTheFiling: b("After the filing", "После подачи"),
  approveAndSign: b("Approve the declaration", "Утвердить декларацию"),
  approveDeclaration: b("Approve declaration", "Утвердить декларацию"),
  backToTheDesk: b("Back to the desk", "Назад к рабочему месту"),
  backToTheFile: b("Back to the file", "Назад к досье"),
  noSaleNoMethod1: b("The goods weren't sold, so their customs value isn't the transaction value (method 1). The declaration states the method you choose in box 43, and the declaration of customs value is ДТС-2.", "Товары не проданы, поэтому их таможенная стоимость определяется не по стоимости сделки (метод 1). Выбранный метод указывается в графе 43, декларация таможенной стоимости — ДТС-2."),
  valuationMethod: b("Valuation method (box 43)", "Метод определения таможенной стоимости (гр. 43)"),
  // (the picker before a method is chosen: it showed method 2 as if chosen while the signing waited for a choice)
  noMethodYet: b("Choose a method", "Выберите метод"),
  // (what no document on the file gives and whoever prepares the declaration fills in: the owner, 21 December 2026)
  boxesYouFill: b("What the documents don't give", "Сведения, которых нет в документах"),
  boxesYouFillSub: b("You fill these in as the one preparing the declaration; it is signed once they are in.", "Их вносит тот, кто готовит декларацию; подписать ее можно, когда они указаны."),
  entryPost: b("Customs office of entry (box 29), its 8-digit code", "Таможенный орган въезда (гр. 29), 8-значный код"),
  preNo: b("Preliminary information number (box 44)", "Номер предварительной информации (гр. 44)"),
  wagons: b("Wagons after the transfer at the break of gauge (box 18), as the corrected СМГС names them", "Вагоны после перегруза на станции смены колеи (гр. 18), как в исправленной накладной СМГС"),
  contractNo: b("Contract with the declarant (box 54): number, if you want it on the sheet", "Договор с декларантом (гр. 54): номер, если нужен на листе"),
  contractOn: b("Contract date", "Дата договора"),
  whatToFix: b("What to fix", "Что исправить"),
  saveBoxes: b("Save", "Сохранить"),
  dts1: b("Declaration of customs value (DVD-1)", "Декларация таможенной стоимости (ДТС-1)"),
  dts1Columns: [b("Item", "Товар №"), b("Code", "Код ТН ВЭД"), b("Price (box 11a)", "Цена (гр. 11а)"), b("Price, RUB (box 12)", "Цена, руб. (гр. 12)"), b("Carriage (box 17)", "Перевозка (гр. 17)"),
    b("Insurance (box 19)", "Страхование (гр. 19)"), b("Taken off (box 24)", "Вычеты (гр. 24)"), b("Customs value, RUB (box 25a)", "Таможенная стоимость, руб. (гр. 25а)"), b("Customs value, USD (box 25b)", "Таможенная стоимость, долл. США (гр. 25б)")],
  dts1Sub: b("Each item's price, with its share of the carriage by gross weight and of the insurance by price. The parties, the contract and the questions of boxes 7 to 9 are yours to fill.", "Цена каждого товара с его долей расходов на перевозку (по весу брутто) и на страхование (по цене). Стороны, контракт и ответы на вопросы граф 7–9 заполняет декларант."),
  // the items' own boxes Sila fills from the file (DT-06): box 24, whose classifier the library lacks, is said to be the declarant's
  itemBoxes: b("The items' boxes", "Графы товаров"),
  itemBoxesColumns: [b("Item", "Товар №"), b("Code", "Код ТН ВЭД"), b("Benefit (box 36: fees / duty / excise / VAT)", "Льгота (гр. 36: сборы / пошлина / акциз / НДС)"), b("Procedure (box 37)", "Процедура (гр. 37)"),
    b("Customs value, RUB (box 45)", "Таможенная стоимость, руб. (гр. 45)"), b("Statistical value, USD (box 46)", "Статистическая стоимость, долл. США (гр. 46)"), b("Duty, RUB (box 47)", "Пошлина, руб. (гр. 47)"),
    b("VAT, RUB (box 47)", "НДС, руб. (гр. 47)"), b("Excise, RUB (box 47)", "Акциз, руб. (гр. 47)"), b("Anti-dumping duty, RUB (box 47)", "Антидемпинговая пошлина, руб. (гр. 47)")],
  itemBoxesSub: b("What Sila fills for each item from the file; a box it has no code or amount for is left blank. Box 24 (the nature of the transaction) is yours to fill: its classifier isn't in Sila's library. The customs fee is the declaration's, in the sheet above.", "Что Sila заполняет по каждому товару из досье; графа, для которой у Sila нет кода или суммы, остается пустой. Графу 24 (характер сделки) заполняет декларант: ее классификатора нет в библиотеке Sila. Таможенный сбор — на всю декларацию, в проекте выше."),
  declarationSheet: b("Declaration sheet", "Проект декларации"),
  description: b("Description", "Описание"),
  file: b("File", "Досье"),
  fileNotFound: b("File not found", "Досье не найдено"),
  grossKg: b("Gross kg", "Брутто, кг"),
  groupedAsOnTheCustoms: b("Grouped as on the customs declaration, each from the checked document named beside it.", "Сгруппированы по графам декларации на товары; каждое значение взято из проверенного документа, указанного рядом."),
  hide: b("Hide", "Скрыть"),
  hsCode: b("HS code", "Код ТН ВЭД"),
  hsCodes: b("HS codes", "Коды ТН ВЭД"),
  hsCodesFromTheGoods: b("HS codes from the goods on the file, checked against the EAEU tariff.", "Коды ТН ВЭД ЕАЭС по товарам в досье, сверенные с тарифом."),
  importer: b("Importer", "Импортер"),
  invoiceTotal: b("Invoice total", "Итого по инвойсу"),
  items: b("Items", "Позиции"),
  // the goods as a file for the declarant's program (goods-export.ts; BC-02)
  downloadGoods: b("Download goods", "Скачать товары"),
  goodsExcel: b("Excel (.xlsx)", "Excel (.xlsx)"),
  goodsCsv: b("CSV («;», decimal comma)", "CSV («;», десятичная запятая)"),
  lines: b("Lines", "Позиции"),
  netKg: b("Net kg", "Нетто, кг"),
  orTakeItFromThe: b("Or take it from the customs system's printout", "Или считать с распечатки из таможенной системы"),
  origin: b("Origin", "Происхождение"),
  packages: b("Packages", "Места"),
  packagesTariffQuantity: b("Packages · tariff quantity", "Места · количество по тарифу"),
  quantity: b("Quantity", "Количество"),
  quantityNetGross: b("Quantity · net · gross", "Количество · нетто · брутто"),
  rateDutyEst: b("Rate · duty, est.", "Ставка · пошлина (ориентировочно)"),
  readFromThePrintoutCheck: b("Read from the printout: check it against the customs system before you record it.", "Распознано с распечатки: перед сохранением сверьте с таможенной системой."),
  readingThePrintout: b("Reading the printout…", "Распознавание распечатки…"),
  recordAsFiled: b("Record as filed", "Отметить как поданную"),
  sendItAnyway: b("Send it anyway", "Направить в любом случае"),
  sendToALicensedBroker: b("Send to an authorised signatory to sign", "Направить на подпись уполномоченному лицу"),
  shipmentFile: b("Shipment file", "Досье поставки"),
  signItAnyway: b("Approve it anyway", "Утвердить в любом случае"),
  silaCouldnTFindThe: b("Sila couldn't find the number on it: type it from the customs system.", "Sila не нашла номер на распечатке: введите его из таможенной системы."),
  steps: b("Steps", "Шаги"),
  tariff: b("Tariff", "Тариф"),
  // (box 31 is the invoice's description; the ТН ВЭД line's name under it is a hint for the broker: DT-01)
  tnvedLine: b("TN VED EAEU line", "Позиция ТН ВЭД ЕАЭС"),
  temporaryDeclarationNumberInThe: b("Registration number of the goods declaration in the customs system", "Регистрационный номер ДТ в таможенной системе"),
  silaCouldnTReadThePrintout: b("Sila couldn't read the printout. Type the number instead.", "Sila не удалось прочитать распечатку. Введите номер вручную."),
  total: b("Total", "Итого"),
  value: b("Value", "Стоимость"),
  valuesForTheCustomsSystem: b("Values for the customs system", "Сведения для таможенной системы"),
  waitingForTheInvoice: b("Waiting for the invoice.", "Ожидается инвойс."),
} as const;

export const SHEET_UI = {
  aboutThisDocument: b("About this document", "Об этом документе"),
  askForTheDeliveryOrder: b("Ask for the delivery order", "Запросить деливери-ордер"),
  checkBeforeYouSubmit: b("Check before you submit", "Проверьте перед подачей"),
  chooseTheBroker: b("Choose the broker", "Выбрать таможенного представителя"),
  close: b("Close", "Закрыть"),
  from: b("From", "Отправитель"),
  message: b("Message", "Написать"),
  open: b("Open", "Открыть"),
  requiredBy: b("Required by", "Требуется согласно"),
  sendACorrectedVersion: b("Send a corrected version", "Направить исправленную версию"),
  sendACorrection: b("Send a correction", "Направить исправление"),
  signTheAppointment: b("Sign the appointment", "Подписать назначение"),
  steps: b("Steps", "Шаги"),
  submit: b("Submit", "Представить"),
  upload: b("Upload", "Загрузить"),
  yoursToProvide: b("Yours to provide", "Представляете вы"),
} as const;

export const GOODS_UI = {
  summarySpec: b("Summary specification", "Сводная спецификация"),
  summarySpecSub: b("Drawn up from the confirmed lines of the file's invoices, to file with the declaration", "Составлена по подтвержденным строкам инвойсов досье для подачи с декларацией"),
  saveTable: b("Save as an Excel file", "Сохранить в Excel"),
  specInvoice: b("Invoice", "Инвойс"),
  specGoods: b("Goods", "Товар"),
  specQty: b("Quantity", "Количество"),
  specPackages: b("Packages", "Мест"),
  specGross: b("Gross, kg", "Брутто, кг"),
  specValue: b("Value", "Стоимость"),
  specTotal: b("Total", "Итого"),
  atApproximateExchangeRates: b("At approximate exchange rates.", "По приблизительным курсам валют."),
  checkingTnved: b("checking the ТН ВЭД", "проверка по ТН ВЭД ЕАЭС"),
  confirmTheCodes: b("Confirm the codes", "Подтвердить коды"),
  customsValueCif: b("Customs value", "Таможенная стоимость"),
  estimatedDuty: b("Estimated duty", "Ориентировочная пошлина"),
  freight: b("Freight", "Фрахт"),
  fromTheSupplierSInvoice: b("From the supplier's invoice, against the EAEU's tariff.", "По инвойсу поставщика, сверено с ТН ВЭД ЕАЭС."),
  goodsAndDuty: b("Goods and duty", "Товары и пошлины"),
  ifTheGoodsAreInsured: b("If the goods are insured, add the insurance certificate with its premium. ", "Если товары застрахованы, добавьте страховой сертификат с указанием страховой премии. "),
  importProhibited: b("Import prohibited", "Ввоз запрещен"),
  insurance: b("Insurance", "Страхование"),
  preference: b("tariff preference", "тарифная преференция"),
  preferenceUnmet: b("tariff preference not borne out", "тарифная преференция не подтверждена"),
  noExchangeRateForOne: b("No exchange rate for one of the currencies, so no estimate.", "Нет курса одной из валют, поэтому расчет невозможен."),
  noneOnTheFile: b("none on the file", "в досье нет"),
  notALineInTnved: b("not a line of the EAEU tariff (TN VED)", "нет такого кода в ТН ВЭД ЕАЭС"),
  releasedBy: b("Released by", "Разрешение выдает"),
  text: b(", ", ", "),
  theCustomsSystemMakesThe: b("The customs system makes the final calculation.", "Окончательный расчет делает таможенная система."),
  theCustomsSystemSFigure: b("The customs system's figure", "Сумма по таможенной системе"),
  theDdpPriceIncludesRussian: b("The DDP price includes Russia's duty and the delivery after import: customs values the goods without them where the invoice shows them apart, and the supplier pays the duty. ", "Цена DDP включает таможенные платежи и доставку после ввоза: если в инвойсе они выделены отдельно, таможенная стоимость определяется без них, а пошлину уплачивает поставщик. "),
  theDocumentDoesnTState: b("the document doesn't state the premium", "в документе не указана страховая премия"),
  waitingForTheFreightInvoice: b("waiting for the freight invoice", "ожидается счет за фрахт"),
  withTheDutyFreeOrigin: b("With the duty-free origin as claimed. ", "С учетом заявленного происхождения, дающего право на беспошлинный ввоз. "),
  withoutThePremiumStillTo: b("Without the insurance premium, which its document doesn't state, so the duty will be higher. ", "Без учета страховой премии (в документе она не указана), поэтому фактическая пошлина будет выше. "),
  withoutTheFreightStillTo: b("Without the freight, still to come, so the duty will be higher. ", "Без учета фрахта (счет еще не поступил), поэтому фактическая пошлина будет выше. "),
  yourBrokerConfirmsTheCodes: b("Your broker confirms the codes before declaring.", "Ваш таможенный представитель подтверждает коды перед декларированием."),
} as const;

export const TARIFF_CODES_UI = {
  needsAll10Digits: b("Needs all 10 digits of the EAEU tariff", "Нужны все 10 цифр кода ТН ВЭД ЕАЭС"),
  added: b("Added", "Добавлено"),
  allCategories: b("All categories", "Все категории"),
  byNameOrCodeE: b("By name or code, e.g. basmati rice, or 1006", "По названию или коду, например рис басмати или 1006"),
  freeOfDuty: b("free of duty", "без пошлины"),
  importProhibited: b("Import prohibited", "Ввоз запрещен"),
  linesInTnved: b("Lines in the ТН ВЭД", "Коды ТН ВЭД ЕАЭС"),
  loadingTnved: b("Loading the ТН ВЭД…", "Загрузка ТН ВЭД ЕАЭС…"),
  noLineOfTnved: b("No line of the EAEU tariff matches that. Try other words, or clear the search and pick from the categories.", "Подходящих кодов ТН ВЭД ЕАЭС нет. Попробуйте другие слова или очистите поиск и выберите из разделов."),
  notALineOfTnved: b("Not a line of the EAEU tariff", "Такого кода нет в ТН ВЭД ЕАЭС"),
  notInTnved: b("not in the EAEU tariff", "нет в ТН ВЭД ЕАЭС"),
  orBrowseTheTariffBy: b("Or browse the tariff by category", "Или выберите по разделам тарифа"),
  releasedBy: b("released by", "разрешение выдает"),
  specificDuty: b("specific duty", "специфическая пошлина"),
  text: b("; ", "; "),
  text2: b(", ", ", "),
  theFirst10LinesMore: b("The first 10 lines. More words or digits narrow it.", "Показаны первые 10 позиций. Уточните запрос, чтобы сузить поиск."),
  theGoods: b("The goods", "Товары"),
  whereYouAreInThe: b("Where you are in the tariff", "Текущий раздел тарифа"),
} as const;

export const AFTER_FILING_UI = {
  destruction: b("Destruction", "Уничтожение"),
  destructionUnderCustomsSupervision: b("Destruction under customs' supervision", "Уничтожение под таможенным контролем"),
  hide: b("Hide", "Скрыть"),
  on: b("On", "Дата"),
  physicalExamination: b("Customs called an examination", "Таможня назначила досмотр"),
  reExportDeclared: b("Re-export declared", "Заявлен реэкспорт"),
  recordIt: b("Record it", "Сохранить"),
  recordWhatTheCustomsSystem: b("Record what the customs system shows (optional)", "Зафиксировать данные таможенной системы (необязательно)"),
  referenceInTheCustomsSystem: b("Reference in the customs system", "Номер в таможенной системе"),
  releaseReferenceInTheCustoms: b("Release reference in the customs system", "Номер выпуска в таможенной системе"),
  released: b("Released", "Выпуск разрешен"),
  whatToRecord: b("What to record", "Что записать"),
} as const;

// (the broker records the filing came to nothing: customs refused to register it, it was withdrawn, or customs refused the release; QA WL-03)
export const FILING_UNDONE_UI = {
  title: b("If the filing came to nothing", "Если подача не состоялась"),
  recordWhatHappened: b("Record that customs refused or the declaration was withdrawn", "Записать отказ таможни или отзыв декларации"),
  refused: b("Customs refused to register it", "Таможня отказала в регистрации"),
  withdrawn: b("Withdrawn with customs' permission", "Отозвана с разрешения таможни"),
  releaseRefused: b("Customs refused to release the goods", "Таможня отказала в выпуске товаров"),
  decisionNumber: b("Number of customs' decision, as the customs system shows it", "Номер решения таможни, как он указан в таможенной системе"),
} as const;

export const CHECKS_UI = {
  alsoOnFile: b("Also on file", "Также в досье"),
  askTheBroker: b("Ask the broker", "Задать вопрос таможенному представителю"),
  checks: b("Checks", "Проверки"),
  exporter: b("Exporter", "Экспортер"),
  goods: b("Goods", "Товары"),
  hideTheOtherChecks: b("Hide the other checks", "Скрыть остальные проверки"),
  importer: b("Importer", "Импортер"),
  invoiceTotal: b("Invoice total", "Итого по инвойсу"),
  notSentToYou: b("not sent to you", "вам не направлен"),
  practice: b("Practice: ", "Практика: "),
  returnedForCorrectionTo: b("Returned for correction to", "Возвращен на исправление:"),
  rule: b("Rule", "Правило"),
  senderVerificationInProgress: b("Sender verification in progress", "Идет проверка отправителя"),
  stage: b("Stage", "Этап"),
  status: b("Status", "Статус"),
  submitted: b("Submitted", "Представлен"),
  theChangeWasAgreed: b("The change was agreed", "Изменение согласовано"),
} as const;

export const RELEASE_UI = {
  chooseDocuments: b("Choose documents", "Выбрать документы"),
  documents: b("Documents", "Документы"),
  eachDocumentGoesOnlyTo: b("Each document goes only to the parties that use it.", "Каждый документ направляется только тем сторонам, которые его используют."),
  everyPartyThatUsesThese: b("Every party that uses these documents has them already.", "Эти документы уже есть у всех сторон, которые их используют."),
  goesTo: b("Goes to", "Получатели"),
  pickTheDocumentsTheParties: b("Pick the documents: the parties that use them show here.", "Выберите документы: здесь появятся стороны, которые их используют."),
  send: b("Send", "Направить"),
  sendDocuments: b("Send documents", "Направить документы"),
} as const;

export const RELEASED_MARK_UI = {
  asTheCustomsSystemShows: b("As the customs system shows it", "Как показывает таможенная система"),
  markAsReleased: b("Mark as released", "Отметить выпуск"),
  markTheGoodsReleased: b("Mark the goods released?", "Отметить товары выпущенными?"),
  notYet: b("Not yet", "Пока нет"),
  onlyOnceCustomsHasReleased: b("Only once customs has released the goods in its system. This ends the file's customs part and can't be undone.", "Только после выпуска товаров таможней в ее системе. Это действие завершает таможенную часть досье и не может быть отменено."),
  releasedOn: b("Released on", "Дата выпуска"),
  // released before the declaration was filed (ТК ЕАЭС ст. 120; QA WL-05)
  onTheDeclaration: b("On the declaration", "По декларации на товары"),
  beforeTheDeclaration: b("Before the declaration was filed (ТК ЕАЭС ст. 120)", "До подачи ДТ (ТК ЕАЭС ст. 120)"),
  applicationNumber: b("Number of the application for release before the declaration", "Номер заявления о выпуске товаров до подачи ДТ"),
  filedOn: b("Filed as", "Основание"),
  basis: {
    aeo: b("The declarant is an authorised economic operator (ст. 441)", "Декларант — уполномоченный экономический оператор (ст. 441)"),
    priority: b("Goods whose customs operations go first (ст. 81 п. 1)", "Товары, операции с которыми совершаются в первоочередном порядке (ст. 81 п. 1)"),
    investment: b("Goods of an investment project (ст. 120 п. 1 пп. 2)", "Товары инвестиционного проекта (ст. 120 п. 1 пп. 2)"),
    listed: b("Goods of the Commission's list, by a company meeting its criteria (ст. 120 п. 1 пп. 3)", "Товары по перечню Комиссии, ввозимые лицом, отвечающим ее критериям (ст. 120 п. 1 пп. 3)"),
  },
  declarationOwedAfter: b("Only once customs has released the goods on the application. The declaration is then due by the 10th of the month after the release (ст. 120 п. 16): the file stays open until it is filed.", "Только после выпуска товаров таможней по заявлению. ДТ подается не позднее 10-го числа месяца, следующего за месяцем выпуска (ст. 120 п. 16): досье остается открытым до ее подачи."),
} as const;

export const BROKER_DESK_UI = {
  appointmentWaitingForTheClient: b("Appointment waiting for the client's signature", "Назначение ожидает подписи клиента"),
  clients: b("Clients", "Клиенты"),
  clientsAppearHereWhenThey: b("Clients appear here when they appoint you, or once you record one.", "Клиенты появятся здесь после того, как назначат вас, или после того, как вы внесете клиента."),
  companyName: b("Company name", "Наименование компании"),
  done: b("Done", "Готово"),
  due: b("Due", "Срок"),
  // (the desk's first list on a phone: the files, as the importer's desk leads with its shipments; the owner, 1 December)
  files: b("Files", "Досье"),
  addAClient: b("Add a client", "Добавить клиента"),
  inviteToSila: b("Invite to Sila", "Пригласить в Sila"),
  add: b("Add", "Добавить"),
  newShipment: b("New shipment", "Новая поставка"),
  noClientsYet: b("No clients yet", "Клиентов пока нет"),
  nothingFound: b("Nothing found", "Ничего не найдено"),
  searchByClientNameE: b("Search by client name, e-mail or identifier", "Поиск по наименованию клиента, адресу или идентификатору"),
  sendTheInvitation: b("Send the invitation", "Направить приглашение"),
} as const;

export const BROKER_CLIENTS_UI = {
  appointment: b("Appointment", "Назначение"),
  contract: b("Your contract as customs representative", "Договор таможенного представителя"),
  contractNo: b("Contract number", "Номер договора"),
  contractOn: b("Contract date", "Дата договора"),
  needContractNo: b("the contract number", "номер договора"),
  needContractOn: b("the contract date", "дата договора"),
  record: b("Record", "Записать"),
  change: b("Change", "Изменить"),
  appointmentAndPapers: b("Appointment and papers", "Назначение и документы"),
  backToTheDesk: b("Back to the desk", "Назад к рабочему месту"),
  client: b("Client", "Клиент"),
  clientFiles: b("Client files", "Досье клиентов"),
  clientNotFound: b("Client not found", "Клиент не найден"),
  companyPapers: b("Company papers", "Документы компании"),
  consentsToShareFilesWith: b("Consents to share files with customs", "Согласие на передачу досье таможне"),
  cr: b("OGRN", "ОГРН"),
  eachOpenFileAndThe: b("Each open file, and the documents still needed from each party.", "Каждое открытое досье и документы, которые еще нужны от каждой стороны."),
  endTheAppointment: b("End the appointment", "Прекратить назначение"),
  files: b("Files", "Досье"),
  hsCodesUsedForThis: b("HS codes used for this client", "Коды ТН ВЭД, используемые для этого клиента"),
  itMayNotHaveAppointed: b("It may not have appointed your brokerage.", "Возможно, он не назначал вашу организацию."),
  keptOnceAndAddedTo: b("Kept once and added to every new file.", "Хранятся один раз и добавляются в каждое новое досье."),
  messages: b("Messages", "Сообщения"),
  noConsentToShareWith: b("No consent to share with customs", "Нет согласия на передачу досье таможне"),
  noneYet: b("None yet.", "Пока нет."),
  since: b("Since", "С"),
  soTheSameGoodsAre: b("So the same goods are declared the same way.", "Чтобы одни и те же товары декларировались одинаково."),
  usualSuppliers: b("Usual suppliers", "Постоянные поставщики"),
  yourOffSilaClientSFiles: b("Your client isn't on Sila: its files that aren't declared yet leave your desk and wait until it registers and names another broker. Declared files stay as they are.", "Клиент не работает в Sila: его досье, по которым декларация еще не подана, уйдут с вашего стола и будут ждать, пока клиент не зарегистрируется и не выберет другого таможенного представителя. Досье с поданной декларацией остаются без изменений."),
  yourClientSFilesThat: b("Your client's files that aren't declared yet go back to it, to name another broker. Declared files stay as they are.", "Досье клиента, по которым декларация еще не подана, возвращаются к нему для выбора другого таможенного представителя. Досье с поданной декларацией остаются без изменений."),
} as const;

export const BROKER_REQUESTS_UI = {
  accept: b("Accept", "Принять"),
  acceptTheAppointment: b("Accept the appointment", "Принять назначение"),
  decline: b("Decline", "Отказаться"),
  declineTheAppointment: b("Decline the appointment", "Отказаться от назначения"),
  documentsAndWhoSendsThem: b("Documents, and who sends them", "Документы и их отправители"),
  goods: b("Goods", "Товары"),
  nothingFound: b("Nothing found", "Ничего не найдено"),
  openTheClient: b("Open the client", "Открыть карточку клиента"),
  openTheFile: b("Open the file", "Открыть досье"),
  reasonOptional: b("Reason (optional)", "Причина (необязательно)"),
  requests: b("Requests", "Запросы"),
  searchByFileGoodsOr: b("Search by file, goods or company", "Поиск по досье, товарам или компании"),
} as const;

export const BROKER_QUESTIONS_UI = {
  answer: b("Answer", "Ответ"),
  answerInWords: b("Answer in words", "Ответить текстом"),
  nothingFound: b("Nothing found", "Ничего не найдено"),
  reply: b("Reply", "Ответить"),
  searchByFileGoodsDocument: b("Search by file, goods, document or question", "Поиск по досье, товарам, документу или вопросу"),
  text: b(", ", ", "),
} as const;

export const BROKER_TEAM_UI = {
  companyAndTeam: b("Company and team", "Компания и команда"),
  address: b("Address", "Адрес"),
  anyoneOnTheTeamPrepares: b("Anyone on the team prepares declarations. An authorised signatory approves them.", "Декларации готовит любой сотрудник, утверждает — уполномоченное лицо."),
  clients: b("Clients", "Клиенты"),
  contact: b("Contact", "Контакты"),
  declarationsByPerson: b("Declarations by person", "Декларации по сотрудникам"),
} as const;

export const BROKER_FILE_UI = {
  backToTheDesk: b("Back to the desk", "Назад к рабочему месту"),
  clientFiles: b("Client files", "Досье клиентов"),
  declarationSheet: b("Declaration sheet", "Проект декларации"),
  fileNotFound: b("File not found", "Досье не найдено"),
  itMayBelongToAnother: b("It may belong to another brokerage.", "Возможно, досье относится к другому таможенному представителю."),
} as const;

export const BROKER_MESSAGES_UI = {
  messages: b("Messages", "Сообщения"),
} as const;
