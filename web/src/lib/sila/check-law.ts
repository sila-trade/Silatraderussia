import type { Bi } from "../i18n";
import type { CheckKey } from "./engine";
import { type Cite, cite } from "./law";

const b = (en: string, ru?: string): Bi => ({ en, ru });

/**
 * The rule each of Sila's document checks applies, in one line, and the law it rests on (docs/build/MVP-PLAN.md Step 3):
 * shown with the check, so whoever reads it sees where it comes from. A check that applies a decision of practice rather
 * than a text (the transfer against the proforma, decided 20 October) says so in `practice`. A
 * check whose law varies with the goods (a body's ban, a certificate's own regime) cites the general rule here and each
 * text in its own detail.
 */
export const CHECK_LAW: Record<CheckKey, { rule: Bi; cite: Cite[]; practice?: Bi }> = {
  weights: { rule: b("Packages equal, and gross weights under 1 kg apart, on the invoice, the packing list where the file has one, and the transport document.", "Число мест совпадает, а вес брутто расходится менее чем на 1 кг в инвойсе, упаковочном листе (если он есть в досье) и транспортном документе."),
    cite: cite("eaeu-customs-code", "106", "108") },
  "shut-out": { rule: b("A transport document that records cargo shut out says fewer goods than the file declares: the declaration is for the goods that arrive.", "Транспортный документ с отметкой о недогрузе показывает меньше товаров, чем заявлено в досье: декларируются товары, которые фактически прибыли."),
    cite: cite("eaeu-customs-code", "106") },
  hs: { rule: b("A 10-digit line of the EAEU tariff (TN VED) on every invoice line, for goods that are not prohibited.", "Строка ТН ВЭД ЕАЭС из 10 знаков для каждой строки инвойса, для товаров, не запрещенных к ввозу."),
    cite: [...cite("eaeu-customs-code", "20", "106"), ...cite("eaeu-tariff")] },
  sugar: { rule: b("Sugar's tariff code is the one the Commission's monthly price of raw sugar sets for the day of import.", "Код сахара по ТН ВЭД ЕАЭС — тот, который на день ввоза определяет публикуемая Комиссией среднемесячная цена сахара-сырца."),
    cite: cite("eaeu-tariff") },
  "conformity-lists": { rule: b("A row of a technical regulation's list that the goods' code doesn't settle is answered: whether the goods are its products is the declarant's to say.", "На строку перечня технического регламента, которую код товара не разрешает, дан ответ: относятся ли товары к продукции перечня, говорит декларант."),
    cite: cite("eec-130-2021", "A1-2", "A1-4") },
  math: { rule: b("Quantity × unit price on every line, and the lines add up to the total.", "Количество × цена за единицу в каждой позиции, и позиции в сумме дают итог."),
    cite: cite("eaeu-customs-code", "108") },
  measures: { rule: b("No ban the deciding body put on the goods, in its own system or its circular, covers them from where they come.", "Ни один запрет, установленный решающим органом на эти товары в его системе или циркуляре, не распространяется на них из места их происхождения."),
    cite: [...cite("eaeu-treaty", "46"), ...cite("eaeu-customs-code", "7")] },
  conditions: { rule: b("The bars the law sets on these goods that turn on what the file doesn't show; the body that applies each one decides.", "Ограничения закона на эти товары, зависящие от того, чего не видно в досье; решение по каждому принимает применяющий его орган."),
    cite: [...cite("eaeu-treaty", "46"), ...cite("eaeu-customs-code", "7")] },
  buyer: { rule: b("The invoice is made out to the importer, the declarant, or a party to the deal.", "Инвойс выставлен на импортера (декларанта) либо на лицо, являющееся стороной сделки."),
    cite: cite("eaeu-customs-code", "83") },
  consignee: { rule: b("The consignee is the importer, the declarant, or the transport document reaches it by endorsement.", "Грузополучатель — импортер (декларант), либо транспортный документ переходит к нему по индоссаменту."),
    cite: cite("eaeu-customs-code", "83") },
  freight: { rule: b("The bill's freight, prepaid or collect, is the one the delivery terms ask; a freight the buyer pays is added to the customs value.", "Фрахт в коносаменте (оплаченный или к оплате) соответствует условиям поставки; фрахт, который оплачивает покупатель, включается в таможенную стоимость."),
    cite: [...cite("eaeu-customs-code", "40"), ...cite("icc-incoterms-2020")] },
  insurance: { rule: b("Under CIF and CIP the insurance covers 110 % of the invoice, in its currency.", "При CIF и CIP страхование покрывает 110 % стоимости по инвойсу в валюте инвойса."),
    cite: [...cite("eaeu-customs-code", "40"), ...cite("icc-incoterms-2020")] },
  "delivery-order": { rule: b("The delivery order is issued against the bill: its number, its consignee or the importer, the containers it names, and no more packages than the bill carries.", "Деливери-ордер выдан по коносаменту: его номер, получатель (или импортер), названные контейнеры и не больше мест, чем в коносаменте."),
    cite: [], practice: b("The shipping line releases cargo against the bill; an order that differs from it is corrected with the line before the goods are collected.", "Линия выдает груз по коносаменту; ордер, расходящийся с ним, исправляют у линии до получения груза.") },
  contract: { rule: b("The invoice is dated within the foreign trade contract's term, in its currency, for no more than its amount, under its Incoterms rule.", "Инвойс датирован в пределах срока внешнеторгового контракта, в его валюте, на сумму не более суммы контракта, на его условиях поставки (Инкотермс)."),
    cite: cite("eaeu-customs-code", "108") },
  unk: { rule: b("A contract of 3 million roubles or more is registered with the authorised bank, and the declaration carries the unique number it gives.", "Контракт на 3 млн рублей и более поставлен на учет в уполномоченном банке, а декларация указывает присвоенный им уникальный номер."),
    cite: [...cite("ru-cbr-6819u", "D1-7"), ...cite("ru-cbr-181i", "D5-1")] },
  duplicate: { rule: b("Each consignment's own invoice, transport document and the other documents it carries, on no other file.", "У каждой партии свой инвойс, транспортный документ и прочие документы, не используемые в другом досье."),
    cite: cite("eaeu-customs-code", "108") },
  // (a simple e-signature says who signed, 63-ФЗ ст. 5 ч. 2; it stands for a handwritten one only where the participants have agreed so, ст. 6 ч. 2, ст. 9:
  // the user agreement's section on e-signatures, B-13, so `checkLaw` below cites the second only once the user has accepted it)
  issuer: { rule: b("Each document sent in Sila by its sender and unchanged since; the importer and its broker verified.", "Каждый документ отправлен в Sila его отправителем и с тех пор не изменялся; импортер и его таможенный представитель проверены."),
    cite: [...cite("ru-fz-63-2011", "5.2"), ...cite("eaeu-customs-code", "108")] },
  export: { rule: b("The invoice against the export declaration: the same goods and quantities, and values in one currency on the same Incoterms basis.", "Инвойс в сравнении с экспортной декларацией: те же товары и количества, стоимость в одной валюте на одном базисе Инкотермс."),
    cite: cite("eaeu-customs-code", "39", "40") },
  declared: { rule: b("The invoice, and the packing list and certificate of origin where the file has them, list the goods the file declares.", "Инвойс, а также упаковочный лист и сертификат о происхождении, если они есть в досье, перечисляют товары, заявленные в досье."),
    cite: cite("eaeu-customs-code", "106", "108") },
  terms: { rule: b("The invoice states the Incoterms rule the file is opened on.", "В инвойсе указаны условия поставки (Инкотермс), на которых открыто досье."),
    cite: [...cite("eaeu-customs-code", "108"), ...cite("icc-incoterms-2020")] },
  // (the manifest names the port the goods are discharged at, and goods are brought to the customs office there: by sea
  // and by land, the first customs office they reach; manual run 8, M122)
  post: { rule: b("Goods entering from outside the Union are declared at the customs post the file names.", "Товары, ввозимые из-за пределов Союза, декларируются в таможенном органе, указанном в досье."),
    cite: cite("eaeu-customs-code", "88", "109") },
  place: { rule: b("The transport document brings the goods in at the file's port of entry, whose customs office sees the file.", "Транспортный документ доставляет товары в пункт ввоза, указанный в досье, таможня которого видит досье."),
    cite: cite("eaeu-customs-code", "88", "89") },
  "cover-weights": { rule: b("A certificate on the consignment covers the packages and the net weight of the packing list.", "Сертификат на партию охватывает места и вес нетто упаковочного листа."),
    // (not Decision 257's Instruction at a point: the library holds its 2010 text as adopted, amended many times since; RL-03)
    cite: cite("eaeu-customs-code", "108") },
  seals: { rule: b("The documents that name the seals on the cargo name the same ones.", "Документы, в которых указаны пломбы на грузе, указывают одни и те же пломбы."),
    cite: cite("eaeu-customs-code", "341") },
  references: { rule: b("Container and transport document numbers in their standard form.", "Номера контейнеров и транспортных документов в стандартном формате."),
    cite: cite("eaeu-customs-code", "89") },
  origin: { rule: b("The invoice states the goods' origin, certified by the exporter, or a certificate of origin stands for it; a duty-free origin claim rests on a certificate of origin in the agreement's form, from the body the agreement names.", "В инвойсе указано происхождение товаров, заверенное экспортером, или его заменяет сертификат о происхождении; заявление о беспошлинном происхождении основано на сертификате о происхождении по форме соглашения, выданном названным в соглашении органом."),
    cite: [...cite("eaeu-customs-code", "28", "29"), ...cite("eec-60-2018")] },
  credit: { rule: b("The documents comply with the credit's terms and with each other.", "Документы соответствуют условиям аккредитива и согласуются между собой."),
    cite: cite("icc-ucp600", "14") },
  banks: { rule: b("A payment through a seller's bank in a country on the list of unfriendly states carries a sanctions risk: the banks decide whether to make it.", "Платеж через банк продавца в стране из перечня недружественных государств несет санкционный риск: проводить ли его, решают банки."),
    cite: cite("ru-rp-430-2022") },
  transfer: { rule: b("The importer's transfer matches the proforma: the amount and currency it asks before shipment, to the account it names.", "Перевод импортера соответствует проформе: сумма и валюта, которые она требует до отгрузки, на указанный в ней счет."),
    cite: [], practice: b("A seller ships on funds received; a changed beneficiary account is the mark of payment fraud.", "Продавец отгружает при поступлении средств; изменение счета получателя — признак платежного мошенничества.") },
  proforma: { rule: b("The invoice bills each line at the unit price, in the currency, of the seller's proforma for it, unless the importer confirms the change was agreed.", "Инвойс выставляет каждую позицию по цене за единицу и в валюте проформы продавца, если импортер не подтвердит, что изменение согласовано."),
    cite: [], practice: b("The commercial invoice bills the goods at the prices of the proforma the buyer accepted; a change of price is agreed between them first.", "Коммерческий инвойс выставляет товары по ценам проформы, принятой покупателем; изменение цены сначала согласуется между ними.") },
  validity: { rule: b("A document of conformity assessment is in force on the day the declaration is registered (the application for release before the declaration, for an advance declaration the day the document that amends it is registered); any other certificate, on the day the goods arrive.", "Документ об оценке соответствия действителен на день регистрации ДТ (заявления о выпуске до подачи ДТ), при предварительном декларировании — на день регистрации документа, изменяющего ДТ; остальные сертификаты — в день прибытия товаров."),
    cite: cite("eec-130-2021", "A1-9") },
  added: { rule: b("A packing list or certificate of origin added after the file was checked agrees with the file.", "Упаковочный лист или сертификат о происхождении, добавленные после проверки досье, согласуются с досье."),
    cite: cite("eaeu-customs-code", "108") },
  // (the veterinary and the health certificate alike: what the check compares is the batches and the dates, M1210 D-03)
  "certificate-goods": { rule: b("The certificate is for the batches on the packing list: issued after they were made and before the goods left.", "Сертификат выдан на партии из упаковочного листа: после их изготовления и до отгрузки товаров."),
    cite: cite("cu-317-2010-current", "A2-6-3") },
  "shelf-life": { rule: b("Each food item's expiry date on the packing list falls after it arrives.", "Срок годности каждого продукта в упаковочном листе наступает после его прибытия."),
    cite: cite("tr-ts-021", "5", "7", "17") },
  applicant: { rule: b("Each conformity document is issued to the importer, or to the goods' maker or its authorised representative.", "Каждый документ о соответствии выдан импортеру либо изготовителю товаров или его уполномоченному представителю."),
    cite: cite("eec-130-2021", "A1-10") },
  establishment: { rule: b("The establishment the veterinary certificate names is one the import permit names.", "Предприятие, указанное в ветеринарном сертификате, названо в разрешении на ввоз."),
    cite: cite("cu-317-2010-current", "A2-3-16", "A2-6-1") },
  "invoice-maker": { rule: b("The invoice names the maker, each batch and its dates.", "В инвойсе названы производитель, каждая партия и ее даты."),
    cite: cite("ru-fz-61-2010") },
  "analysis-batches": { rule: b("A certificate of analysis for each batch on the packing list, and none for a batch not shipped.", "Сертификат анализа на каждую партию из упаковочного листа и ни одного на неотгруженную партию."),
    cite: cite("ru-fz-61-2010") },
  "type-approval": { rule: b("Each vehicle model on the invoice is on the type approval (ОТТС) or the certificate of its construction's safety (СБКТС) the file carries.", "Каждая модель транспортного средства из инвойса указана в одобрении типа (ОТТС) или свидетельстве о безопасности конструкции (СБКТС), приложенном к досье."),
    cite: cite("tr-ts-018", "A1-7", "A1-8") },
  // (the road checks, road.ts: RL-04)
  carriers: { rule: b("With a change of truck on the way, the contracts of carriage make one chain from whoever ordered the carriage to the carrier that delivers, each carrier the next contract's customer.", "При смене автомобиля в пути договоры перевозки образуют одну цепочку от заказчика перевозки до перевозчика, который доставляет груз: перевозчик по каждому договору — заказчик по следующему."),
    cite: [...cite("cmr-1956", "34", "35"), ...cite("eaeu-customs-code", "89")] },
  vehicle: { rule: b("A road vehicle the carrier doesn't own goes with the lease or the power of attorney it holds it on, beside its registration certificates.", "Если транспортное средство не в собственности перевозчика, к свидетельствам о регистрации прилагается договор аренды или доверенность, на основании которых он им пользуется."),
    cite: [...cite("ru-gk-2", "632", "642"), ...cite("eaeu-customs-code", "89")] },
  parts: { rule: b("Components of one item in several consignments go under customs' classification decision: its code on every line, within its term, issued to the declarant, every component declared to one customs office, and the notification and the specification naming it.", "Компоненты одного товара, ввозимые несколькими партиями, декларируются по решению таможни о классификации: его код в каждой строке, в пределах срока его действия, решение выдано декларанту, все компоненты декларируются одному таможенному органу, уведомление и спецификация ссылаются на него."),
    cite: [...cite("eaeu-customs-code", "117"), ...cite("ru-fz-289-2018", "103", "392")] },
  entry: { rule: b("Live animals enter only at a post with a veterinary quarantine.", "Живые животные ввозятся только через пост с ветеринарным карантином."),
    cite: cite("cu-317-2010") },
};

/** The law a check rests on, as it stands for the reader. The sender check (`issuer`) cites the simple signature's own
 * article until the user has accepted the user agreement's clause on e-signatures; then the article that gives such a
 * signature a handwritten one's force by the participants' agreement (63-ФЗ ст. 6 ч. 2, ст. 9; B-13). */
export const checkLaw = (key: string, agreed = false) => key === "issuer" && agreed
  ? { ...CHECK_LAW.issuer, cite: [...cite("ru-fz-63-2011", "6.2"), ...cite("eaeu-customs-code", "108")] } : (CHECK_LAW as Partial<Record<string, (typeof CHECK_LAW)[CheckKey]>>)[key];
