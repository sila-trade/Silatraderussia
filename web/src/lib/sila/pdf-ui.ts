import type { Bi } from "../i18n";

// The words of the PDFs Sila makes on the server (server/src/pdf, ADR 0020): the bank document set, the post's monthly
// brief, and the pages every one of them shares. Plain labels only; a sentence with values in it is in the catalogue (msg-catalogue.ts, `pdf.*`). The server draws each in
// the platform's language (home.ts HOME.language).

const b = (en: string, ru?: string): Bi => ({ en, ru });

export const PDF_UI = {
  // ---- every PDF
  number: b("Number", "Номер"),
  dated: b("Dated", "Дата"),
  issuedBy: b("Issued by", "Кем выдан"),
  sentBy: b("Sent by", "Кем направлен"),
  page: b("Page", "Стр."),
  document: b("Document", "Документ"),
  fingerprint: b("Fingerprint (SHA-256)", "Отпечаток (SHA-256)"),
  shipmentFile: b("Shipment file", "Досье поставки"),
  goods: b("Goods", "Товары"),
  noFile: b("This document has no uploaded file in Sila (an electronic record): its details as Sila holds them.", "У этого документа нет загруженного в Sila файла (электронная запись): ниже его сведения в том виде, в каком они хранятся в Sila."),
  imageNotCarried: b("The file of this document is an image a PDF can't carry (TIFF or WebP): open it in Sila by its number or fingerprint.", "Файл этого документа — изображение, которое нельзя вложить в PDF (TIFF или WebP): откройте его в Sila по номеру или отпечатку."),

  // ---- a workbook's print form
  workbookPrint: b("Print form of an Excel workbook, drawn by Sila from the values its cells hold", "Печатная форма книги Excel, составленная Sila по значениям ее ячеек"),

  // ---- the bank document set
  presentedUnderCredit: b("Documents presented under a letter of credit", "Документы, представленные по аккредитиву"),
  forCollection: b("Documents for collection", "Документы на инкассо"),
  letterOfCredit: b("Letter of credit", "Аккредитив"),
  collectionReference: b("Collection reference", "Номер инкассо"),
  issuingBank: b("Issuing bank", "Банк-эмитент"),
  presentedTo: b("Presented to", "Кому представлены"),
  applicant: b("Applicant", "Приказодатель"),
  drawee: b("Drawee", "Плательщик"),
  beneficiary: b("Beneficiary", "Бенефициар"),
  drawer: b("Drawer", "Доверитель"),
  amount: b("Amount", "Сумма"),
  termsOfSale: b("Terms of sale", "Условия поставки"),
  latestShipment: b("Latest shipment", "Последний срок отгрузки"),
  expiry: b("Expiry", "Срок действия"),
  madeBy: b("Made by", "Составитель"),
  documentsInSet: b("Documents in this set", "Документы комплекта"),
  releaseOfDocuments: b("Release of documents", "Выдача документов"),
  againstPayment: b("Against payment (D/P)", "Против платежа (D/P)"),
  daTenorStated: b("Against acceptance (D/A) of a draft at the tenor stated", "Против акцепта (D/A) тратты с указанным сроком"),
  charges: b("Charges", "Комиссии"),
  forDrawee: b("For the drawee's account", "За счет плательщика"),
  forDrawer: b("For the drawer's account", "За счет доверителя"),
  protest: b("Protest", "Протест"),
  protestNonAcceptance: b("Protest for non-acceptance or non-payment", "Протест в неакцепте или неплатеже"),
  protestNonPayment: b("Protest for non-payment", "Протест в неплатеже"),
  noProtest: b("No protest", "Без протеста"),
  ifUnpaid: b("If unpaid", "При неплатеже"),
  proceedsTo: b("Proceeds to", "Выручку перечислить на"),
  setReason: b("Sila made this document set from the documents in it", "Sila составила этот комплект из входящих в него документов"),

  // ---- the post's monthly brief
  filesShared: b("Files shared during the month", "Досье, открытые посту за месяц"),
  reviewedBeforeArrival: b("Reviewed by customs before arrival", "Проверено таможней до прибытия"),
  sharedOnAverage: b("Shared, on average", "Открыты в среднем"),
  onArrivalDay: b("On the day of arrival", "В день прибытия"),
  noneFound: b("None found", "Не выявлено"),
  invoicesSignedVerified: b("Invoices signed by a verified exporter", "Инвойсы, подписанные проверенным экспортером"),
  noInvoices: b("No invoices", "Инвойсов нет"),
  exportersOnHold: b("Exporters whose verification is on hold", "Экспортеры, проверка которых приостановлена"),
  signals: b("Signals", "Сигналы"),
  noProblems: b("No problems on these files.", "Проблем по этим досье нет."),
  noSignals: b("No signals on these files.", "Сигналов по этим досье нет."),
  whereGoodsFrom: b("Where the goods come from", "Откуда товары"),
  whereFilesStand: b("Where the files stand now", "Текущее состояние досье"),
  briefReason: b("Sila made this brief from the files shared with the post", "Sila составила эту справку по досье, открытым посту"),
} as const;
