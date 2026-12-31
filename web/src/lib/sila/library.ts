import { arrivalCome, arrivesWithin } from "./arrival";
import { spellOut } from "./spell";
import type { Bi } from "../i18n";
import { incotermOf, termsOf } from "./incoterms";
import { msg, renderBi } from "./msg";
import { buyerPays } from "./places";
import type { DocType, Goods, Mode, Shipment } from "./types";
import { declarationOf } from "./declared";

// initials of a body spelled out the first time a text uses them (spell.ts)
const b = (en: string, ru?: string): Bi => ({ en: spellOut(en), ru });

/**
 * The document library: every document a Russian shipment file can meet, by family, with how Sila handles it.
 * Built from CargoX's catalogue plus what Russia's clearance uses; the reasoning per type is in research/08 §3.
 *
 * Handling classes:
 * - title:   one holder at a time; endorse, transfer, surrender (Sila's register of control).
 * - checked: Sila reads the data and cross-checks it against the file and Russia's rules.
 * - signed:  signed by a verified company, fingerprinted, versioned, verifiable by anyone.
 */
export type Handling = "title" | "checked" | "signed";
export type Family = "transport" | "commercial" | "origin" | "certificates" | "finance" | "company" | "customs" | "general";

export type LibraryEntry = {
  type: DocType;
  family: Family;
  handling: Handling;
  name: Bi;
  short: Bi;
  desc: Bi;
  here?: Bi; // where it shows up in a Russian shipment
  later?: Bi; // when it is not live yet: what it waits for
};

const E = (type: DocType, family: Family, handling: Handling, name: Bi, short: Bi, desc: Bi, here?: Bi, later?: Bi): LibraryEntry =>
  ({ type, family, handling, name, short, desc, here, later });

const STAGE3 = b("Not carried in the shipment file yet", "Пока не входит в досье поставки");

export const LIBRARY: LibraryEntry[] = [
  // transport and title
  E("BL", "transport", "checked", b("Bill of lading", "Коносамент"), b("B/L", "Коносамент"),
    b("The carrier's receipt and contract of carriage for sea freight, as a scanned original.", "Расписка перевозчика и договор морской перевозки, в виде скана оригинала."),
    b("Required for sea imports; the importer is named as consignee, or the bill is endorsed to it.", "Требуется при ввозе морем; грузополучателем указан импортер, или коносамент передан ему индоссаментом.")),
  E("EBL", "transport", "title", b("Electronic bill of lading (eBL)", "Электронный коносамент (eBL)"), b("eBL", "eBL"),
    b("A carrier-issued bill of lading that moves electronically: one holder at a time, endorsed and transferred, surrendered for delivery.", "Коносамент перевозчика в электронной форме: один держатель в каждый момент, индоссируется и передается, сдается для выдачи груза."),
    b("Surrendered to the carrier's agent in Russia, who issues the delivery order.", "Сдается агенту перевозчика в России, который выдает деливери-ордер.")),
  E("HBL", "transport", "title", b("House bill of lading", "Коносамент экспедитора (House B/L)"), b("House B/L", "House B/L"),
    b("Issued by a forwarder or NVOCC to the shipper; paper or electronic.", "Выдается экспедитором или NVOCC грузоотправителю; бумажный или электронный."),
    b("Consolidated sea shipments through a forwarder.", "Сборные морские отправки через экспедитора.")),
  E("FBL", "transport", "title", b("FIATA multimodal bill of lading (FBL)", "Мультимодальный коносамент ФИАТА (FBL)"), b("FIATA FBL", "FIATA FBL"),
    b("A negotiable forwarder's bill covering sea, road, rail and air under one document; paper or eFBL.", "Оборотный коносамент экспедитора на перевозку морем, автомобильным, железнодорожным и воздушным транспортом по одному документу; бумажный или eFBL."),
    b("Through transport, for example by sea to a port and on by road.", "Сквозная перевозка, например морем до порта и далее автомобилем.")),
  E("BIMCO", "transport", "title", b("BIMCO bill of lading (CONGENBILL)", "Коносамент БИМКО (CONGENBILL)"), b("BIMCO B/L", "BIMCO B/L"),
    b("The standard charter-party bill of lading for dry and liquid bulk.", "Стандартный чартерный коносамент для сухих и наливных навалочных грузов."),
    b("Bulk cargo: grain, cement, steel.", "Навалочные грузы: зерно, цемент, сталь.")),
  E("SWB", "transport", "checked", b("Sea waybill", "Морская накладная"), b("Sea waybill", "Морская накладная"),
    b("A non-negotiable receipt for sea freight; the named consignee collects without an original.", "Необоротная расписка в получении груза для морской перевозки; указанный грузополучатель получает груз без оригинала."),
    b("Accepted as an electronic document.", "Принимается как электронный документ.")),
  E("TELEX", "transport", "signed", b("Telex release", "Телексный релиз"), b("Telex release", "Телексный релиз"),
    b("The carrier's notice that originals were surrendered at origin, so the cargo can be released at destination.", "Уведомление перевозчика о сдаче оригиналов в пункте отправления, позволяющее выдать груз в пункте назначения.")),
  E("AWB", "transport", "checked", b("Air waybill", "Авиагрузовая накладная"), b("Air waybill", "Авиагрузовая накладная"),
    b("The airline's or its agent's receipt and contract for air freight, master or eAWB.", "Расписка и договор авиаперевозки авиакомпании или ее агента, основная или eAWB."),
    b("Required for air imports.", "Требуется при ввозе воздушным транспортом.")),
  E("HAWB", "transport", "checked", b("House air waybill", "Авианакладная экспедитора (House AWB)"), b("House AWB", "House AWB"),
    b("Issued by the forwarder for each shipment inside a consolidation.", "Выдается экспедитором на каждую отправку в составе сборного груза.")),
  E("CMR", "transport", "checked", b("Road consignment note (CMR)", "Международная товарно-транспортная накладная (CMR)"), b("Road consignment note", "Накладная CMR"),
    b("The contract and receipt for road freight; truck plate and consignee.", "Договор и расписка при автомобильной перевозке; номер транспортного средства и грузополучатель."),
    b("Required for road imports.", "Требуется при ввозе автомобильным транспортом.")),
  E("CIM", "transport", "signed", b("Rail consignment note (CIM / SMGS)", "Железнодорожная накладная (ЦИМ / СМГС)"), b("Rail consignment note", "Железнодорожная накладная"),
    b("The contract and receipt for rail freight.", "Договор и расписка при железнодорожной перевозке."),
    b("Required for rail imports.", "Требуется при ввозе железнодорожным транспортом.")),
  E("MANIFEST", "transport", "signed", b("Cargo manifest", "Грузовой манифест"), b("Manifest", "Манифест"),
    b("The list of all cargo on a vessel, flight or truck, signed by the master or agent.", "Перечень всех грузов на судне, воздушном судне или грузовике, подписанный капитаном или агентом."),
    b("Filed by the carrier or its agent; linked to the file by its MRN.", "Подается перевозчиком или его агентом в составе предварительной информации; связан с досье по номеру.")),
  E("ARRIVAL", "transport", "signed", b("Arrival notice", "Уведомление о прибытии"), b("Arrival notice", "Уведомление о прибытии"),
    b("The carrier's or agent's notice that the cargo has arrived, with charges due.", "Уведомление перевозчика или агента о прибытии груза с причитающимися сборами.")),
  E("DO", "transport", "checked", b("Delivery order", "Деливери-ордер"), b("Delivery order", "Деливери-ордер"),
    b("The carrier's agent's order to release the cargo to the consignee.", "Распоряжение агента перевозчика о выдаче груза грузополучателю."),
    b("Issued against the transport document.", "Выдается против транспортного документа.")),
  E("WR", "transport", "title", b("Warehouse receipt", "Складское свидетельство"), b("Warehouse receipt", "Складское свидетельство"),
    b("A transferable receipt for goods held in a warehouse; can be pledged to a bank.", "Передаваемое свидетельство на товары, хранящиеся на складе; может быть заложено в банке."),
    b("Warehouses that issue a receipt for the goods they hold. A temporary-storage warehouse's own paper is its DO-1 report.", "Склады, выдающие свидетельство на хранимые товары. Документ склада временного хранения — его отчет ДО-1."), b("Coming when terminals and warehouses join the file", "Появится, когда к досье подключатся терминалы и склады")),
  E("BKRQ", "transport", "signed", b("Booking request", "Заявка на бронирование"), b("Booking request", "Заявка на бронирование"),
    b("The shipper's request for space with a carrier or forwarder.", "Запрос грузоотправителя на место у перевозчика или экспедитора.")),
  E("BKCF", "transport", "signed", b("Booking confirmation", "Подтверждение бронирования"), b("Booking confirmation", "Подтверждение бронирования"),
    b("The carrier's confirmation of space, vessel and cut-off times.", "Подтверждение перевозчиком места, судна и сроков отсечки.")),
  E("SI", "transport", "signed", b("Shipping instructions", "Поручение на отгрузку"), b("Shipping instructions", "Поручение на отгрузку"),
    b("The shipper's details for the bill of lading: parties, cargo, marks.", "Данные грузоотправителя для коносамента: стороны, груз, маркировка.")),
  E("VGM", "transport", "signed", b("Verified gross mass (VGM)", "Подтвержденная масса брутто (VGM)"), b("Verified gross mass", "Подтвержденная масса брутто"),
    b("The shipper's declaration of a packed container's weight, required before loading.", "Заявление грузоотправителя о весе загруженного контейнера, требуется до погрузки.")),
  E("DGD", "transport", "signed", b("Dangerous goods declaration", "Декларация об опасном грузе"), b("DG declaration", "Декларация ОГ"),
    b("The shipper's declaration for hazardous cargo under IMDG or IATA rules.", "Заявление грузоотправителя об опасном грузе по правилам МК МПОГ или ИАТА.")),
  E("MATE", "transport", "signed", b("Mate's receipt", "Штурманская расписка"), b("Mate's receipt", "Штурманская расписка"),
    b("The ship's receipt for cargo loaded, used to issue the bill of lading.", "Расписка судна в получении погруженного груза, на основании которой выдается коносамент.")),
  E("LOI", "transport", "signed", b("Letter of indemnity", "Гарантийное письмо"), b("Letter of indemnity", "Гарантийное письмо"),
    b("An indemnity that lets the carrier deliver without the original bill of lading.", "Гарантия, позволяющая перевозчику выдать груз без оригинала коносамента."),
    b("Used when originals arrive after the ship.", "Используется, когда оригиналы прибывают позже судна.")),
  E("DN", "transport", "signed", b("Delivery note", "Накладная на передачу"), b("Delivery note", "Накладная на передачу"),
    b("Proof that goods were handed over to the receiver.", "Подтверждение передачи товаров получателю.")),
  // (the acts the carriers and warehouses draw up where goods arrive short or damaged, under each mode's own law: the
  // receiver adds it to the file for the claim and the insurer; audit 3 TF-05)
  E("DMG", "transport", "signed", b("Commercial act", "Коммерческий акт"), b("Commercial act", "Коммерческий акт"),
    b("The carrier's act recording a shortage, damage or loss found when the goods are unloaded or handed over: by rail (SMGS, Art. 29), by sea and by air; by road the act of shortage or damage, with the receiver's reservations on the CMR note (Road Transport Charter, Art. 38; CMR, Art. 30); or the temporary storage warehouse's act on taking the goods in.",
      "Акт перевозчика о недостаче, повреждении или утрате груза, выявленных при выгрузке или выдаче: на железной дороге (СМГС, ст. 29), на море и в воздушной перевозке; на автомобильном транспорте — акт о недостаче или повреждении и оговорки получателя в накладной CMR (УАТ, ст. 38; КДПГ, ст. 30); либо акт СВХ при приеме товаров на хранение.")),
  E("SURVEY", "transport", "signed", b("Survey report", "Акт экспертизы"), b("Survey report", "Акт экспертизы"),
    b("The independent expert's act (a chamber of commerce's or a surveyor's) on the goods' quantity, quality or damage, usually for the claim to the carrier or the insurer.",
      "Акт независимой экспертизы (торгово-промышленной палаты или сюрвейера) о количестве, качестве или повреждении товаров, обычно для претензии к перевозчику или страховщику.")),
  E("TEMP", "transport", "signed", b("Temperature records", "Записи температуры"), b("Temperature records", "Записи температуры"),
    b("The record of the temperature the goods travelled at, from the container's or the hold's logger, for the whole journey.", "Записи температуры, при которой перевозились товары, с регистратора контейнера или трюма за весь путь."),
    b("Chilled and frozen food (TR CU 021/2011).", "Охлажденная и замороженная пищевая продукция (ТР ТС 021/2011).")),
  // (the seller's notice that the goods are shipped, so the buyer can insure them under FOB, CFR and CPT, Incoterms 2020
  // A10; a credit may call for a copy of it)
  E("SHIPADV", "transport", "signed", b("Shipping advice", "Извещение об отгрузке"), b("Shipping advice", "Извещение об отгрузке"),
    b("The seller's notice of shipment to the buyer or its insurer: the vessel or flight, the transport document, the date, the goods and their value.", "Извещение продавца покупателю или его страховщику об отгрузке: судно или рейс, транспортный документ, дата, товары и их стоимость.")),
  E("MASTER", "transport", "signed", b("Master's report on live animals", "Рапорт капитана о живых животных"), b("Master's report", "Рапорт капитана"),
    b("The ship's master's or the aircraft captain's report on deaths among the animals on the voyage, and that they met no diseased animals and called at no infected area.", "Рапорт капитана судна или командира воздушного судна о падеже животных в пути, об отсутствии контакта с больными животными и о том, что судно не заходило в неблагополучные районы."),
    b("Live animals by sea or air (CU Commission Decision 317/2010).", "Живые животные, ввозимые морем или воздухом (Решение КТС № 317).")),

  // commercial
  E("INV", "commercial", "checked", b("Commercial invoice", "Коммерческий инвойс"), b("Invoice", "Инвойс"),
    b("The seller's invoice: goods, quantities, values and terms.", "Инвойс продавца: товары, количество, стоимость и условия."),
    b("Required for every import; states the goods' origin, certified by the exporter (EAEU Customs Code, Art. 108).", "Требуется при любом ввозе (ст. 108 ТК ЕАЭС).")),
  E("PROFORMA", "commercial", "signed", b("Proforma invoice", "Проформа-инвойс"), b("Proforma invoice", "Проформа-инвойс"),
    b("The seller's quotation in invoice form, before shipping.", "Коммерческое предложение продавца в форме инвойса до отгрузки."),
    b("Used to open letters of credit, to pay in advance and to apply for permits.", "Используется для открытия аккредитива, предоплаты и получения разрешений.")),
  E("PL", "commercial", "checked", b("Packing list", "Упаковочный лист"), b("Packing list", "Упаковочный лист"),
    b("Packages, marks and weights per line, matching the invoice.", "Места, маркировка и вес по каждой строке в соответствии с инвойсом."),
    b("Stamped by the exporter. Not needed where the invoice gives each line's packages and gross and net weight, but for food, an invoice shipped in parts or a credit that calls for it (EAEU Customs Code, Art. 108).", "Заверяется экспортером. Не требуется, если в инвойсе указаны места, вес брутто и нетто по каждой строке, но нужен, если его требует аккредитив.")),
  E("WEIGHT", "commercial", "signed", b("Weight certificate", "Сертификат веса"), b("Weight certificate", "Сертификат веса"),
    b("A certified weighing of the cargo.", "Заверенное взвешивание груза."),
    b("Bulk and regulated goods.", "Навалочные и регулируемые товары.")),
  // (what most credits call for beside the shipping documents: the seller's own statement that it did what the credit
  // asks, a set of copies sent to the buyer, the shipping advice given; ISBP 821 A2, A28)
  E("BENCERT", "commercial", "signed", b("Beneficiary's certificate", "Сертификат бенефициара"), b("Beneficiary's certificate", "Сертификат бенефициара"),
    b("The seller's signed statement that it did what the credit asks: sent a set of copies to the buyer, gave the shipping advice, or another term.", "Подписанное заявление продавца о выполнении условия аккредитива: направлен комплект копий покупателю, дано извещение об отгрузке или иное условие.")),
  E("PO", "commercial", "signed", b("Purchase order", "Заказ на поставку"), b("Purchase order", "Заказ на поставку"),
    b("The buyer's order to the seller.", "Заказ покупателя продавцу.")),
  E("ORSP", "commercial", "signed", b("Order response", "Ответ на заказ"), b("Order response", "Ответ на заказ"),
    b("The seller's acceptance or change of a purchase order.", "Принятие или изменение заказа продавцом.")),
  E("CONTRACT", "commercial", "signed", b("Sales contract", "Внешнеторговый контракт"), b("Sales contract", "Контракт"),
    b("The contract of sale between buyer and seller, with its specification for the goods shipped.", "Договор купли-продажи между покупателем и продавцом со спецификацией на отгруженные товары."),
    b("The declaration states its number and date (EAEU Customs Code, Art. 108). From 3 million roubles, the importer's bank registers it and gives it a unique contract number (Bank of Russia Instruction 181-I).", "Декларация указывает его номер и дату (ТК ЕАЭС, ст. 108). При сумме от 3 млн руб. банк импортера ставит его на учет и присваивает уникальный номер контракта (Инструкция Банка России № 181-И).")),
  E("BOM", "commercial", "signed", b("Bill of materials", "Спецификация материалов"), b("Bill of materials", "Спецификация материалов"),
    b("The components of a manufactured product.", "Компоненты изготовленного изделия."),
    b("Industrial imports under a Minpromtorg licence.", "Промышленный ввоз (сборка, промышленная переработка).")),

  // origin
  E("COO", "origin", "checked", b("Certificate of origin", "Сертификат о происхождении товара"), b("Certificate of origin", "Сертификат о происхождении товара"),
    b("Where the goods were made, issued by a chamber of commerce or the country's authority. For the EAEU's tariff preference, a certificate on form A from the authorised body of the country the goods are of (Решение Совета ЕЭК № 60).", "Где произведены товары; выдается торгово-промышленной палатой или уполномоченным органом страны. Для тарифной преференции ЕАЭС — сертификат формы «А» уполномоченного органа страны происхождения (Решение Совета ЕЭК № 60)."),
    b("For the tariff preference on goods of a developing or least developed country on the Commission's list: a certificate on form A, or for a consignment of up to EUR 5,000 the exporter's declaration of origin. Otherwise the invoice states the origin, and a certificate is needed only where customs, an agency, a credit or a party asks for one.", "Для тарифной преференции на товары развивающейся или наименее развитой страны из перечня Комиссии: сертификат формы «А», а для партии до 5 000 евро — декларация о происхождении товара экспортера. В остальных случаях происхождение указывается в инвойсе, а сертификат нужен, только если его требует таможня, контролирующий орган, аккредитив или сторона.")),

  // certificates, permits and approvals
  E("HEALTH", "certificates", "signed", b("Health certificate", "Санитарный сертификат"), b("Health certificate", "Санитарный сертификат"),
    b("The exporting country's authority certifies the food is fit to eat.", "Компетентный орган страны-экспортера удостоверяет, что продукция пригодна в пищу."),
    b("Food and meat (Rospotrebnadzor).", "Пищевая продукция и мясо.")),
  E("PHYTO", "certificates", "signed", b("Phytosanitary certificate", "Фитосанитарный сертификат"), b("Phytosanitary certificate", "Фитосанитарный сертификат"),
    b("Plants and plant products are free of pests.", "Растения и растительная продукция свободны от вредных организмов."),
    b("Plants, seeds and produce (Rosselkhoznadzor).", "Растения, семена и плодоовощная продукция (Россельхознадзор).")),
  E("VET", "certificates", "signed", b("Veterinary certificate", "Ветеринарный сертификат"), b("Veterinary certificate", "Ветеринарный сертификат"),
    b("Animal products and live animals meet health rules.", "Продукция животного происхождения и живые животные отвечают ветеринарным требованиям."),
    b("Meat, dairy and live animals (Rosselkhoznadzor).", "Мясо, молочная продукция и живые животные (Россельхознадзор).")),
  E("HALAL", "certificates", "signed", b("Halal certificate", "Сертификат халяль"), b("Halal certificate", "Сертификат халяль"),
    b("Slaughter and processing meet halal requirements, from an approved body.", "Убой и переработка соответствуют требованиям халяль, от аккредитованного органа."),
    b("Meat and poultry (Rospotrebnadzor halal guide).", "Мясо и птица.")),
  E("IMPPERMIT", "certificates", "signed", b("Import permit (Rosselkhoznadzor)", "Разрешение на ввоз (Россельхознадзор)"), b("Import permit", "Разрешение на ввоз"),
    b("Rosselkhoznadzor's permit to import goods under veterinary control, issued in FGIS Argus: the goods, their quantity, the exporting country and establishment, and the conditions.", "Разрешение Россельхознадзора на ввоз подконтрольных товаров, оформленное в ФГИС «Аргус»: товары, их количество, страна и предприятие-экспортер, условия ввоза."),
    b("Live animals, their genetic material and feed, before they ship.", "Живые животные, их генетический материал и корма, до отгрузки.")),
  E("SGR", "certificates", "signed", b("Certificate of state registration (Rospotrebnadzor)", "Свидетельство о государственной регистрации (Роспотребнадзор)"), b("State registration", "СГР"),
    b("The certificate that the product meets the EAEU's sanitary requirements, entered in the EEC's unified register; valid while the product is supplied.", "Свидетельство о соответствии продукции единым санитарным требованиям ЕАЭС, внесенное в Единый реестр ЕЭК; действует, пока продукция поставляется."),
    b("Goods the sanitary list's section II names: specialised food, household chemicals, disinfectants, water treatment equipment, hygiene products.", "Продукция раздела II Единого перечня: специализированная пищевая продукция, бытовая химия, дезинфицирующие средства, оборудование водоподготовки, средства гигиены.")),
  E("REGCERT", "certificates", "signed", b("Registration certificate (medicine or medical device)", "Регистрационное удостоверение (лекарственный препарат или медицинское изделие)"), b("Registration certificate", "Регистрационное удостоверение"),
    b("The registration of a medicinal product (the State register of medicines) or of a medical device (Roszdravnadzor's register, or under the EAEU's rules).", "Регистрация лекарственного препарата (Государственный реестр лекарственных средств) или медицинского изделия (реестр Росздравнадзора или по правилам ЕАЭС)."),
    b("Medicines and medical devices.", "Лекарственные препараты и медицинские изделия.")),
  E("COC", "certificates", "signed", b("Certificate of conformity (EAEU technical regulations)", "Сертификат соответствия (технические регламенты ЕАЭС)"), b("Certificate of conformity", "Сертификат соответствия"),
    b("An accredited certification body's certificate that the products meet the EAEU's technical regulations, entered in the unified register (FGIS Rosaccreditation).", "Сертификат аккредитованного органа по сертификации о соответствии продукции техническим регламентам ЕАЭС, внесенный в единый реестр (ФГИС Росаккредитации)."),
    b("Goods the technical regulations put under certification: children's goods, toys, some electrical and light industry goods, machinery.", "Продукция, подлежащая сертификации по техническим регламентам: товары для детей, игрушки, часть электротехники и продукции легкой промышленности, машины.")),
  E("TYPE", "certificates", "signed", b("Vehicle type approval (ОТТС) or design safety certificate (СБКТС)", "Одобрение типа транспортного средства (ОТТС) или СБКТС"), b("Type approval", "Одобрение типа"),
    b("The type approval of a vehicle model under TR CU 018/2011, or the certificate of one vehicle's design safety.", "Одобрение типа транспортного средства по ТР ТС 018/2011 или свидетельство о безопасности конструкции единичного транспортного средства."),
    b("Cars, trucks, buses, motorcycles and trailers.", "Легковые и грузовые автомобили, автобусы, мотоциклы и прицепы.")),
  E("DOCONF", "certificates", "signed", b("Declaration of conformity (EAEU technical regulations)", "Декларация о соответствии (технические регламенты ЕАЭС)"), b("Declaration of conformity", "Декларация о соответствии"),
    b("The applicant's declaration that the products meet the EAEU's technical regulations, on test reports, registered in the unified register (FGIS Rosaccreditation).", "Декларация заявителя о соответствии продукции техническим регламентам ЕАЭС, принятая на основании протоколов испытаний и зарегистрированная в едином реестре (ФГИС Росаккредитации)."),
    b("Goods the technical regulations put under declaration: most electrical goods, food, cosmetics, packaging, furniture.", "Продукция, подлежащая декларированию по техническим регламентам: большая часть электротехники, пищевая продукция, косметика, упаковка, мебель.")),
  E("DECLNOTICE", "certificates", "signed", b("Declarant's notification of the goods' purpose", "Уведомление декларанта о цели использования продукции"), b("Notification of purpose", "Уведомление о цели ввоза"),
    b("The declarant's notification that the goods are used for a purpose that frees them from proof of conformity (samples, spare parts, components and the like), signed electronically, or on paper signed and sealed, in the form of the annex to the Council's Decision No. 130.", "Уведомление декларанта о том, что продукция используется для целей, при которых подтверждение соответствия не требуется (образцы, запасные части, комплектующие и т. п.): электронный документ с электронной подписью или бумажный документ с подписью и печатью, по форме приложения к Решению Совета ЕЭК № 130."),
    b("Goods imported as samples, spare parts, components, used goods and the like (Decision No. 130, point 6).", "Продукция, ввозимая как образцы, запасные части, комплектующие, бывшая в употреблении и т. п. (Решение Совета ЕЭК № 130, п. 6).")),
  E("PURPBASIS", "certificates", "signed", b("Paper confirming the goods' purpose", "Документ, подтверждающий цель ввоза"), b("Paper confirming purpose", "Документ о цели ввоза"),
    b("The paper the purpose of import calls for: a contract or letter of the conformity assessment body, the deal or ownership document, the conformity documents of the finished product, a mission's appeal, an emergency authority's confirmation (Decision No. 130, point 6).", "Документ, который требуется для заявленной цели ввоза: договор или письмо органа по оценке соответствия, документ о сделке или праве владения, документы об оценке соответствия готовой продукции, обращение представительства, подтверждение органа по чрезвычайным ситуациям (Решение Совета ЕЭК № 130, п. 6)."),
    b("Goods imported as samples, spare parts, components and the like.", "Продукция, ввозимая как образцы, запасные части, комплектующие и т. п.")),
  E("AGENCY", "certificates", "signed", b("Approval from another agency", "Разрешение другого органа"), b("Agency approval", "Разрешение органа"),
    b("The approval, licence or permit the EAEU's or Russia's law requires from another body before the goods are imported, such as the Ministry of Industry and Trade's licence or Rosgvardia's permit for weapons.", "Разрешение, лицензия или заключение, которое право ЕАЭС или России требует от другого органа до ввоза товаров, например лицензия Минпромторга или разрешение Росгвардии на оружие."),
    b("Whatever agency the tariff names for the goods.", "Любой орган, указанный для товаров в мерах нетарифного регулирования.")),
  E("SDS", "certificates", "signed", b("Safety data sheet (SDS)", "Паспорт безопасности (SDS)"), b("Safety data sheet", "Паспорт безопасности"),
    b("Hazards, handling and emergency measures for a substance.", "Опасности, обращение и аварийные меры для вещества."),
    b("Chemicals and dangerous goods.", "Химические вещества и опасные грузы.")),
  E("COA", "certificates", "signed", b("Certificate of analysis", "Сертификат анализа"), b("Certificate of analysis", "Сертификат анализа"),
    b("Laboratory results for a batch.", "Результаты лабораторных исследований партии."),
    b("Ground red pepper, medicines and medical devices; for other goods, when a buyer, bank or agency asks for it.", "Когда его требует покупатель, банк или ведомство.")),
  E("FUMIGATION", "certificates", "signed", b("Fumigation certificate", "Сертификат о фумигации"), b("Fumigation certificate", "Сертификат о фумигации"),
    b("Treatment of wood packaging or cargo against pests (ISPM 15).", "Обработка деревянной упаковки или груза от вредителей (МСФМ 15)."),
    b("Wooden pallets and crates, grains.", "Деревянные поддоны и ящики, зерно.")),
  E("INSPECTION", "certificates", "signed", b("Inspection certificate", "Сертификат инспекции"), b("Inspection certificate", "Сертификат инспекции"),
    b("A pre-shipment inspection of quality, quantity or conformity.", "Предотгрузочная инспекция качества, количества или соответствия.")),
  E("DUALUSE", "certificates", "signed", b("Statement on dual-use items", "Заявление о товарах двойного назначения"), b("Dual-use statement", "Заявление о двойном назначении"),
    b("The exporter's statement on goods with civil and military uses.", "Заявление экспортера о товарах гражданского и военного назначения.")),
  E("FREESALE", "certificates", "signed", b("Certificate of free sale", "Сертификат свободной продажи"), b("Certificate of free sale", "Сертификат свободной продажи"),
    b("The product is sold freely in the country of origin.", "Продукция свободно продается в стране происхождения."),
    b("Food, cosmetics and medical devices.", "Пищевая продукция, косметика и медицинские изделия.")),
  E("CITES", "certificates", "signed", b("CITES permit", "Разрешение СИТЕС"), b("CITES permit", "Разрешение СИТЕС"),
    b("The exporting country's permit under the Convention on International Trade in Endangered Species of Wild Fauna and Flora (CITES).", "Разрешение страны-экспортера по Конвенции о международной торговле видами дикой фауны и флоры, находящимися под угрозой исчезновения (СИТЕС)."),
    b("Sturgeon caviar, and the species of animals and plants the convention's appendices list (Rosprirodnadzor; Rosrybolovstvo for sturgeon).", "Икра осетровых и виды животных и растений, включенные в приложения к Конвенции (Росприроднадзор, для осетровых — Росрыболовство).")),

  // finance and insurance
  E("LC", "finance", "signed", b("Letter of credit", "Аккредитив"), b("Letter of credit", "Аккредитив"),
    b("The bank's undertaking to pay against compliant documents (UCP 600, eUCP).", "Обязательство банка платить против соответствующих документов (UCP 600, eUCP)."),
    b("When the importer pays by letter of credit: its copy, and the other documents are checked against its terms.", "Когда импортер платит по аккредитиву: его копия, остальные документы проверяются на соответствие его условиям.")),
  // (the draft the seller draws on its buyer under a collection: on the file under D/A, the seller's to add under D/P)
  E("BOE", "finance", "signed", b("Bill of exchange", "Переводной вексель"), b("Bill of exchange", "Переводной вексель"),
    b("A transferable order to pay a sum on a date.", "Передаваемый приказ уплатить сумму в определенный срок.")),
  E("PN", "finance", "title", b("Promissory note", "Простой вексель"), b("Promissory note", "Простой вексель"),
    b("A transferable promise to pay.", "Передаваемое обещание уплатить."), undefined, STAGE3),
  E("GUARANTEE", "finance", "signed", b("Bank guarantee", "Банковская гарантия"), b("Guarantee", "Гарантия"),
    b("A bank's guarantee of a party's performance or payment.", "Гарантия банка в обеспечение исполнения или оплаты стороной."), undefined, STAGE3),
  E("FREIGHT", "commercial", "checked", b("Freight invoice", "Счет за фрахт"), b("Freight invoice", "Счет за фрахт"),
    b("The forwarder's or carrier's invoice for carrying the goods to Russia.", "Счет экспедитора или перевозчика за перевозку товаров до места ввоза."),
    b("Under EXW, FCA, FAS and FOB: customs adds the freight to the price for the value it charges duty on.", "При EXW, FCA, FAS и FOB: расходы на перевозку до места прибытия на таможенную территорию ЕАЭС включаются в таможенную стоимость (ст. 40 ТК ЕАЭС).")),
  E("INSCERT", "finance", "signed", b("Insurance certificate", "Страховой сертификат"), b("Insurance certificate", "Страховой сертификат"),
    b("Proof of cargo insurance for a shipment.", "Подтверждение страхования груза по поставке."),
    b("From the seller under CIF and CIP; otherwise the buyer insures.", "От продавца при CIF и CIP; в остальных случаях страхует покупатель.")),
  E("INSPOL", "finance", "signed", b("Insurance policy", "Страховой полис"), b("Insurance policy", "Страховой полис"),
    b("The cargo insurance contract.", "Договор страхования груза.")),
  E("CLAIM", "finance", "signed", b("Notice of claim", "Уведомление о претензии"), b("Notice of claim", "Уведомление о претензии"),
    b("The notice to the carrier or the insurer of a claim for loss or damage.", "Уведомление перевозчика или страховщика о претензии в связи с утратой или повреждением.")),
  E("PAYREQ", "finance", "signed", b("Request for payment", "Запрос на оплату"), b("Payment request", "Запрос на оплату"),
    b("The seller's request for payment under open account.", "Запрос продавца на оплату по открытому счету.")),
  E("REMIT", "finance", "signed", b("Remittance advice", "Платежное извещение"), b("Remittance advice", "Платежное извещение"),
    b("The payer's notice to the payee of a payment it made: which invoices, how much, and when.", "Извещение плательщика получателю о произведенном платеже: по каким инвойсам, сколько и когда.")),
  E("SETTLE", "finance", "signed", b("Bank transfer confirmation", "Подтверждение банковского перевода"), b("Transfer confirmation", "Подтверждение перевода"),
    b("The confirmation of the transfer to the seller, from the bank or whoever made it (a SWIFT MT103, a payment order, an agent's report), with the reference the payee's bank receives it under.", "Подтверждение перевода продавцу от банка или того, кто его сделал (SWIFT MT103, платежное поручение, отчет агента), с номером, под которым его получает банк получателя.")),
  E("BANKADV", "finance", "signed", b("Bank's request for payment", "Требование банка об оплате"), b("Request for payment", "Требование об оплате"),
    b("The importer's bank's request, with the documents it holds for it: the amount to pay, or the draft to accept, and by when.", "Запрос банка импортера в отношении документов, которые он держит для него: сумма к оплате или тратта к акцепту и срок."),
    b("Issued by the bank from its own system and uploaded as it is.", "Выдается банком из своей системы и загружается как есть.")),
  E("FINLETTER", "finance", "signed", b("Bank's financing approval", "Решение банка о финансировании"), b("Financing approval", "Решение о финансировании"),
    b("The importer's bank's letter granting the financing asked on the file.", "Письмо банка импортера о предоставлении финансирования, запрошенного по досье."),
    b("Uploaded by the importer where its bank doesn't work in Sila; seen only by the importer and its bank.", "Загружается импортером, если его банк не работает в Sila; видят только импортер и его банк.")),
  E("COLLINS", "finance", "signed", b("Copy of the collection instruction", "Копия инкассового поручения"), b("Collection instruction copy", "Копия инкассового поручения"),
    b("The seller's instruction to its bank on the documents it sends for collection (URC 522 Art. 4): where the proceeds go, the charges, what the bank does if unpaid.", "Поручение продавца своему банку по документам, направляемым на инкассо (URC 522, ст. 4): куда зачислить выручку, комиссии, действия банка при неоплате."),
    b("Given by the seller to its bank on the bank's form; a copy is uploaded as it is and goes with the documents.", "Продавец дает его своему банку на бланке банка; копия загружается как есть и идет с документами.")),
  E("DCA", "finance", "signed", b("Debit or credit advice", "Дебетовое или кредитовое авизо"), b("Debit/credit advice", "Дебет/кредит-авизо"),
    b("A bank's or seller's advice of a charge or credit.", "Авизо банка или продавца о списании или зачислении.")),

  // company papers
  E("CR", "company", "checked", b("State registration (USRLE extract)", "Выписка из ЕГРЮЛ (ЕГРИП)"), b("State registration", "Выписка из ЕГРЮЛ"),
    b("The company's record in the Unified State Register of Legal Entities, kept by the Federal Tax Service: its OGRN, INN and KPP, its address, and who acts for it without a power of attorney.", "Сведения о компании в Едином государственном реестре юридических лиц (ФНС России): ОГРН, ИНН и КПП, адрес и лицо, имеющее право действовать от ее имени без доверенности (ФЗ № 129-ФЗ)."),
    b("Given once when the company registers on Sila, and kept on its account.", "Предоставляется один раз при регистрации компании в Sila и хранится в ее аккаунте.")),
  E("SIG", "company", "signed", b("Authority to sign", "Документ о полномочиях подписанта"), b("Authority to sign", "Полномочия подписанта"),
    b("The decision appointing the company's head, who signs for it without a power of attorney, or the power of attorney of whoever else signs for it: a machine-readable one where they sign electronically.", "Решение о назначении единоличного исполнительного органа, который подписывает без доверенности, либо доверенность иного подписанта: машиночитаемая доверенность (МЧД), если он подписывает электронной подписью (ФЗ № 63-ФЗ)."),
    b("The person who signs for the company in Sila.", "Лицо, которое подписывает от имени компании в Sila.")),
  E("MANDATE", "customs", "signed", b("Broker appointment", "Договор с таможенным представителем"), b("Broker appointment", "Договор с таможенным представителем"),
    b("The owner's letter of representation appointing a customs broker to clear its shipments, in force until either ends it.", "Договор владельца товаров с таможенным представителем о таможенных операциях с его поставками, действующий до его расторжения любой из сторон."),
    b("Signed once in Sila in place of the paper letter; each shipment given to the customs representative carries a copy (EAEU Customs Code, Art. 401).", "Подписывается один раз в Sila вместо бумажного документа; каждая переданная представителю поставка сопровождается его копией (ст. 401 ТК ЕАЭС).")),
  E("CBL", "company", "checked", b("Entry in the register of customs representatives", "Свидетельство о включении в реестр таможенных представителей"), b("Register of customs representatives", "Реестр таможенных представителей"),
    b("The Federal Customs Service's entry of the company in the register of customs representatives, which lets it make customs operations for others (EAEU Customs Code, Arts. 401, 402).", "Включение ФТС России компании в реестр таможенных представителей, дающее право совершать таможенные операции от имени и по поручению других лиц (ТК ЕАЭС, ст. 401, 402)."),
    b("Checked against the register the Federal Customs Service publishes.", "Проверяется по реестру, который публикует ФТС России.")),
  E("EXTRACT", "company", "signed", b("Trade-registry extract (foreign)", "Выписка из торгового реестра (иностранная)"), b("Registry extract", "Выписка из реестра"),
    b("A foreign supplier's registration in its home registry.", "Регистрация иностранного поставщика в реестре его страны."),
    b("Verification of foreign suppliers.", "Проверка иностранных поставщиков.")),
  E("UBO", "company", "signed", b("Beneficial owners", "Бенефициарные владельцы"), b("Beneficial owners", "Бенефициарные владельцы"),
    b("The natural persons who own or control 25% or more of the company, or control it by other means, from its own register of beneficial owners.", "Физические лица, которые владеют 25% или более компании или контролируют ее иным образом, по сведениям ее собственного реестра бенефициарных владельцев."),
    b("Given once when the company registers on Sila, and updated when an owner changes.", "Предоставляются один раз при регистрации компании в Sila и обновляются при смене владельца.")),
  E("AUTH", "company", "signed", b("Authority to sign", "Полномочия на подписание"), b("Authority to sign", "Полномочия на подписание"),
    b("The board resolution or power of attorney by which the person who signs for the company in Sila may bind it, or a bank's list of authorised signatures.", "Решение совета директоров или доверенность (в том числе машиночитаемая доверенность), по которой лицо, подписывающее от имени компании в Sila, может ее обязывать, либо перечень уполномоченных подписей банка."),
    b("The person who signs bills of lading, endorsements and releases in Sila.", "Лицо, которое подписывает коносаменты, индоссаменты и разрешения на выдачу в Sila.")),
  E("BANKLIC", "company", "checked", b("Banking licence", "Банковская лицензия"), b("Banking licence", "Банковская лицензия"),
    b("The bank's licence or registration with its banking regulator (the Bank of Russia for a bank in Russia).", "Лицензия или регистрация банка у его банковского регулятора (Банк России для банка в России)."),
    b("Checked against the regulator's own register of banks.", "Проверяется по реестру банков самого регулятора.")),
  E("SHIPAGENT", "company", "checked", b("Ship agent registration", "Договор морского агентирования"), b("Ship agent registration", "Договор морского агентирования"),
    b("The company's entry in the register of ship agents, without which no one acts as one in Russia, and its approval as an agent at Russia's ports.", "Договор морского агентирования с судовладельцем, по которому агент действует от его имени в порту (КТМ РФ, ст. 236–237)."),
    b("Checked against the register and the Russia Ports Authority's list of approved agents.", "Проверяется по договору и данным администрации порта.")),
  E("AGENTAPPT", "company", "signed", b("Carrier's appointment of its agent", "Назначение агента перевозчиком"), b("Agent appointment", "Назначение агента"),
    b("The shipping line's letter appointing the company its agent in Russia: to receive and deliver its cargo and act for it there.", "Письмо судоходной линии о назначении компании своим агентом в России: принимать и выдавать ее грузы и действовать от ее имени."),
    b("The agent takes surrenders and issues delivery orders for this carrier only.", "Агент принимает сдачу и выдает деливери-ордеры только для этого перевозчика.")),
  E("CARRIAGE", "company", "signed", b("Terms of carriage", "Условия перевозки"), b("Terms of carriage", "Условия перевозки"),
    b("The carrier's standard terms and conditions of carriage, as printed on its bills of lading.", "Стандартные условия перевозки перевозчика, как напечатаны на его коносаментах."),
    b("Shown with every bill of lading the carrier issues in Sila.", "Показываются с каждым коносаментом, который перевозчик выдает в Sila.")),
  E("BANKREF", "company", "signed", b("Bank account confirmation letter", "Письмо банка о подтверждении счета"), b("Bank account confirmation", "Подтверждение счета"),
    b("A letter from a supplier's bank: the account its invoices are paid to, in the company's name.", "Письмо банка поставщика: счет на имя компании, на который оплачиваются ее инвойсы."),
    b("Verification of foreign suppliers.", "Проверка иностранных поставщиков.")),

  // customs and port
  E("DECL", "customs", "signed", b("Customs declaration", "Декларация на товары"), b("Declaration", "Декларация"),
    b("The declaration filed in the customs system, with its reference numbers.", "Декларация, поданная в информационную систему таможни, с ее регистрационными номерами."),
    b("Filed by the authorised signatory; recorded in the file.", "Подается таможенным представителем; записывается в досье.")),
  E("CHECKREP", "customs", "signed", b("Sila check report", "Отчет о проверке Sila"), b("Check report", "Отчет о проверке"),
    b("One page with every check on the file and the verification numbers of the documents behind it.", "Одна страница со всеми проверками по досье и номерами проверки документов, на которых они основаны."),
    b("Attached to the declaration.", "Прилагается к декларации.")),
  E("PRE", "customs", "checked", b("Preliminary information reference", "Номер предварительной информации"), b("Preliminary information", "Предварительная информация"),
    b("The preliminary information on goods brought in by road, sent before the truck reaches the border: its registration number.", "Предварительная информация о товарах, ввозимых автомобильным транспортом, направляемая до прибытия грузовика на границу: ее регистрационный номер."),
    b("Road imports (EAEU Customs Code, Art. 11; EEC Board Decision No. 56 of 2018).", "Ввоз автомобильным транспортом (ТК ЕАЭС, ст. 11; Решение Коллегии ЕЭК № 56).")),
  E("RELEASE", "customs", "signed", b("Customs release", "Выпуск товаров"), b("Release", "Выпуск"),
    b("Customs' release of the goods after the declaration is cleared.", "Выпуск товаров таможней после проверки декларации.")),
  E("DUTY", "customs", "signed", b("Duty payment receipt", "Подтверждение уплаты таможенных платежей"), b("Duty receipt", "Подтверждение уплаты"),
    b("Proof that duty and fees were paid from the payer's single personal account at the Federal Customs Service.", "Подтверждение уплаты пошлин и сборов через единый лицевой счет плательщика в ФТС России.")),
  E("EXPORTDECL", "customs", "signed", b("Export declaration", "Экспортная декларация"), b("Export declaration", "Экспортная декларация"),
    b("The exporting country's customs declaration for the goods, with its reference (an MRN in the EU). Sila compares its goods and value with the invoice.", "Таможенная декларация страны экспорта на эти товары с ее номером (MRN в ЕС). Sila сравнивает ее товары и стоимость с инвойсом.")),
  E("ENTRYDECL", "customs", "signed", b("Transit declaration at the point of entry", "Транзитная декларация в месте прибытия"), b("Transit declaration", "Транзитная декларация"),
    b("The transit declaration under which the goods move under customs seal from the customs office where they entered the Union to the customs office of destination, where they are declared (EAEU Customs Code, Arts. 142–144).", "Транзитная декларация, по которой товары перемещаются под таможенными пломбами от таможенного органа в месте прибытия в Союз до таможенного органа назначения, где их декларируют (ТК ЕАЭС, ст. 142–144).")),
  E("TAXAPP", "finance", "signed", b("Application for the import of goods and payment of indirect taxes", "Заявление о ввозе товаров и уплате косвенных налогов"), b("Application for import", "Заявление о ввозе"),
    b("The importer's application to its tax authority for goods of the Union brought in from another member state, filed with the VAT return once the import VAT is paid.", "Заявление импортера в налоговый орган о товарах Союза, ввезенных из другого государства-члена; подается вместе с налоговой декларацией после уплаты НДС."),
    b("Goods of the Union from another member state (EAEU Treaty, Annex 18, para 20).", "Товары Союза из другого государства-члена (Договор о ЕАЭС, приложение № 18, п. 20).")),
  E("STATFORM", "customs", "signed", b("Statistical form of the movement of goods", "Статистическая форма учета перемещения товаров"), b("Statistical form", "Статистическая форма"),
    b("The importer's statistical form of mutual trade, filed with customs through the Federal Customs Service's personal account by the 10th working day of the month after it received goods of the Union from another member state.", "Статистическая форма учета перемещения товаров, которую импортер подает в таможенный орган через личный кабинет ФТС России не позднее 10-го рабочего дня месяца, следующего за месяцем получения товаров Союза из другого государства-члена."),
    b("Goods of the Union from another member state (Government Decree No. 891 of 19 June 2020, paras 5, 8, 9).", "Товары Союза из другого государства-члена (Постановление Правительства РФ от 19.06.2020 № 891, пп. 5, 8, 9).")),
  E("RELDECL", "customs", "signed", b("Declaration of the country the goods were released in", "ДТ страны, в которой выпущены товары"), b("Release declaration", "ДТ страны выпуска"),
    b("The customs declaration of the member state the goods leave from, under which they were released for domestic consumption there: its number, the customs procedure and the day of release.", "Таможенная декларация государства-члена, из которого отправляются товары, по которой они выпущены там для внутреннего потребления: ее номер, таможенная процедура и день выпуска."),
    b("Goods made outside the Union and released in another member state (EAEU Customs Code, Art. 134).", "Товары, произведенные вне Союза и выпущенные в другом государстве-члене (ТК ЕАЭС, ст. 134).")),
  E("TIR", "customs", "signed", b("TIR carnet", "Книжка МДП"), b("TIR carnet", "Книжка МДП"),
    b("The international transit document for road freight under customs seal.", "Международный транзитный документ для автомобильной перевозки под таможенными пломбами.")),
  E("ATA", "customs", "signed", b("ATA carnet", "Карнет АТА"), b("ATA carnet", "Карнет АТА"),
    b("Temporary duty-free admission for exhibitions, samples and equipment.", "Временный беспошлинный ввоз для выставок, образцов и оборудования.")),
  E("DO1", "customs", "checked", b("Temporary-storage acceptance report (DO-1)", "Отчет о принятии товаров на хранение (ДО-1)"), b("DO-1 report", "Отчет ДО-1"),
    b("The temporary-storage warehouse's report on the goods it accepted: the day they were placed, the transport document, the packages and the weight. The declaration is due before four months from that day end (EAEU Customs Code, Arts. 101, 110).", "Отчет склада временного хранения о принятых товарах: день помещения на склад, транспортный документ, места и вес. Декларация подается до истечения четырех месяцев со дня помещения (ТК ЕАЭС, ст. 101, 110)."),
    b("Where the goods wait at a temporary-storage warehouse for the declaration; the warehouse's name goes in box 30.", "Если товары ждут декларации на складе временного хранения; название склада идет в графу 30.")),
  E("VEHDOC", "customs", "signed", b("Vehicle registration documents", "Документы на транспортное средство"), b("Vehicle documents", "Документы на ТС"),
    b("The registration certificates of the tractor and of the trailer, with the carrier's right to use them (owned, leased, or on a power of attorney): what the carrier presents to customs when the goods arrive by road (EAEU Customs Code, Art. 89(1)(1)).", "Свидетельства о регистрации тягача и прицепа и право перевозчика на них (собственность, аренда, доверенность): документы на транспортное средство, которые перевозчик представляет таможне при прибытии автомобильным транспортом (ТК ЕАЭС, ст. 89 п. 1 подп. 1)."),
    b("Road carriage: the tractor's and trailer's plates are checked against the consignment note's.", "Автоперевозка: госномера тягача и прицепа сверяются с номерами в CMR.")),
  E("VEHLEASE", "transport", "signed", b("Vehicle lease agreement", "Договор аренды транспортного средства"), b("Vehicle lease", "Договор аренды ТС"),
    b("The lease under which the carrier holds a tractor or trailer it doesn't own, with or without its driver (Civil Code, Part Two, Arts. 632, 642): it goes with the vehicle's registration certificates the carrier presents to customs (EAEU Customs Code, Art. 89(1)(1)).", "Договор, по которому перевозчик пользуется тягачом или прицепом, не находящимся в его собственности, с экипажем или без экипажа (ГК РФ, ст. 632, 642): прилагается к свидетельствам о регистрации транспортного средства, которые перевозчик представляет таможне (ТК ЕАЭС, ст. 89 п. 1 подп. 1)."),
    b("Road carriage in a leased vehicle: the carrier's right to it beside the registration certificates.", "Перевозка на арендованном транспортном средстве: право перевозчика на него рядом со свидетельствами о регистрации.")),
  E("TIRAPPR", "customs", "signed", b("TIR certificate of approval of the vehicle", "Свидетельство о допущении транспортного средства к перевозке под таможенными пломбами"), b("TIR approval", "Допущение МДП"),
    b("The certificate that the road vehicle meets the TIR Convention's construction conditions and may carry goods under customs seal, which a carriage under a TIR carnet needs (TIR Convention, Arts. 3, 12).", "Свидетельство о том, что транспортное средство отвечает конструктивным условиям Конвенции МДП и допущено к перевозке под таможенными печатями и пломбами; нужно при перевозке по книжке МДП (Конвенция МДП, ст. 3, 12).")),
  E("CARRCONTRACT", "transport", "signed", b("Contract of carriage", "Договор перевозки груза"), b("Carriage contract", "Договор перевозки"),
    b("The contract under which a carrier undertakes to carry the goods, or a carrier hands the carriage on to another (a subcontract): the parties, the route, the vehicle and the freight. The consignment note confirms it (Civil Code, Part Two, Art. 785; CMR, Arts. 4, 34).", "Договор, по которому перевозчик обязуется доставить груз, или перевозчик передает перевозку другому (договор с соисполнителем): стороны, маршрут, транспортное средство и провозная плата. Его подтверждает транспортная накладная (ГК РФ, ст. 785; КДПГ, ст. 4, 34)."),
    b("Road carriage: each contract in the chain names who ordered the carriage and who carries it.", "Автоперевозка: каждый договор в цепочке называет заказчика перевозки и перевозчика.")),
  E("FWDCONTRACT", "transport", "signed", b("Freight forwarding contract", "Договор транспортной экспедиции"), b("Forwarding contract", "Договор экспедиции"),
    // (its part in a transit declaration is the file's, where one is filed by the forwarder: engine.ts ruleOptional)
    b("The contract under which the forwarder organises the carriage for its client, at the client's cost (Civil Code, Part Two, Arts. 801, 802).", "Договор, по которому экспедитор за счет клиента организует перевозку груза (ГК РФ, ст. 801, 802).")),
  E("POA", "transport", "signed", b("Power of attorney to hand over and receive the goods", "Доверенность на передачу и прием груза"), b("Handover power of attorney", "Доверенность на передачу груза"),
    b("The authority of a named person to act for the carrier or the forwarder at a change of truck: to hand over or receive the goods, the vehicle and the documents that go with them (CMR, Arts. 34, 35).", "Полномочия указанного лица действовать от имени перевозчика или экспедитора при перецепке: передавать или принимать груз, транспортное средство и сопроводительные документы (КДПГ, ст. 34, 35).")),
  E("CLASSDEC", "customs", "signed", b("Classification decision for goods in disassembled form", "Решение о классификации товара в несобранном или разобранном виде"), b("Classification decision", "Решение о классификации"),
    b("Customs' decision classifying one item (a machine, a line, a vehicle) under the complete item's code when its components come in several consignments: it lists the components and sets the term for importing them (EAEU Customs Code, Art. 117; Federal Law 289-FZ, Art. 16).", "Решение таможни о классификации одного изделия (машины, линии, транспортного средства) по коду изделия в сборе, когда его компоненты ввозятся разными товарными партиями: в нем перечислены компоненты и указан срок их ввоза (ТК ЕАЭС, ст. 117; 289-ФЗ, ст. 16).")),
  E("PLANNOTICE", "customs", "signed", b("Notification of planned supplies", "Уведомление о планируемых поставках"), b("Planned supplies notification", "Уведомление о поставках"),
    b("The declarant's notification to customs, before the first consignment is declared, of the supplies of an item's components under its classification decision: the decision's number and date, the planned dates and the place the item is assembled, with a certified copy of the decision (Federal Law No. 289-FZ, Art. 103(2)).", "Уведомление декларанта таможне до декларирования первой товарной партии о поставках компонентов изделия по решению о классификации: номер и дата решения, планируемые сроки и место сборки, с заверенной копией решения (289-ФЗ, ст. 103 ч. 2).")),
  E("GATE", "customs", "signed", b("Gate pass (KPA)", "Пропуск на вывоз с терминала"), b("Gate pass", "Пропуск"),
    b("The port's permission for a truck to collect the cargo.", "Разрешение порта на вывоз груза грузовиком."), undefined,
    b("Coming with port release and gate appointments", "Появится вместе с выдачей в порту и записью на вывоз")),

  // general
  E("COVER", "general", "signed", b("Cover letter", "Сопроводительное письмо"), b("Cover letter", "Сопроводительное письмо"), b("A letter that accompanies a set of documents.", "Письмо, сопровождающее комплект документов.")),
  E("NOTE", "general", "signed", b("Note", "Примечание"), b("Note", "Примечание"), b("A short written note on the file.", "Короткая письменная заметка в досье.")),
  E("VCOPY", "general", "signed", b("Verified copy", "Заверенная копия"), b("Verified copy", "Заверенная копия"), b("A copy of a paper original, signed as true.", "Копия бумажного оригинала, подписанная как верная.")),
  E("WARRANTY", "general", "signed", b("Warranty", "Гарантия качества"), b("Warranty", "Гарантия качества"), b("The seller's or maker's warranty for the goods.", "Гарантия продавца или изготовителя на товары.")),
  E("CHARTER", "general", "signed", b("Charter party", "Чартер"), b("Charter party", "Чартер"), b("The contract for hiring a vessel, for bulk cargo.", "Договор фрахтования судна для навалочного груза.")),
  E("INTENT", "general", "signed", b("Letter of intent", "Письмо о намерениях"), b("Letter of intent", "Письмо о намерениях"), b("A statement of intent before a contract.", "Заявление о намерениях до заключения договора.")),
  E("OTHER", "general", "signed", b("Other document", "Другой документ"), b("Document", "Документ"), b("Any other document the parties need on the file.", "Любой другой документ, нужный сторонам в досье.")),
];

/** The role a company plays on a shipment file. */
export type FileRole = "importer" | "exporter" | "forwarder" | "broker";

/**
 * Who adds each document to a file themselves, beyond its checklist. A document no role adds here reaches the file
 * from whoever issues it: through its checklist item, a request link, or a transfer.
 */
// (a packing list the file doesn't ask, its invoice standing in for it under ТК ЕАЭС ст. 108, is still the
// supplier's to send with its documents, received as any document added: manual run E1, where the supplier had one and
// no way to send it)
const ADDED_BY: Partial<Record<DocType, FileRole[]>> = {
  PO: ["importer"], CONTRACT: ["importer", "exporter"], INTENT: ["importer", "exporter"],
  INSCERT: ["importer", "exporter"], FREIGHT: ["importer", "forwarder", "broker"], REMIT: ["importer"], LOI: ["importer"],
  INSPECTION: ["importer", "exporter"], SURVEY: ["importer", "forwarder"], DMG: ["importer", "broker", "forwarder"], CLAIM: ["importer"],
  PROFORMA: ["exporter"], COO: ["exporter"], PL: ["exporter"], ORSP: ["exporter"], WEIGHT: ["exporter"], BOM: ["exporter"], COA: ["exporter"], FUMIGATION: ["exporter"],
  DUALUSE: ["exporter"], FREESALE: ["exporter"], SDS: ["exporter"], WARRANTY: ["exporter"], DGD: ["exporter"], PAYREQ: ["exporter"], BOE: ["exporter"],
  BKRQ: ["exporter"], SI: ["exporter"], EXPORTDECL: ["exporter", "forwarder"], ENTRYDECL: ["forwarder", "exporter"], VGM: ["exporter", "forwarder"],
  BKCF: ["forwarder"], MATE: ["forwarder"], MANIFEST: ["forwarder"], HAWB: ["forwarder"], DN: ["forwarder"], TIR: ["forwarder"],
  DECL: ["broker"], DO1: ["broker", "importer"], VEHDOC: ["forwarder", "importer", "broker"], VEHLEASE: ["forwarder", "importer", "broker"], TIRAPPR: ["forwarder", "importer", "broker"],
  CARRCONTRACT: ["forwarder", "importer"], FWDCONTRACT: ["forwarder", "importer"], POA: ["forwarder", "importer", "broker"], CLASSDEC: ["importer", "broker"], PLANNOTICE: ["broker", "importer"], RELEASE: ["broker"], DUTY: ["broker", "importer"], GATE: ["broker"], TAXAPP: ["importer"], STATFORM: ["importer"], RELDECL: ["exporter"],
};

/** Documents that belong to one kind of transport. */
const FOR_MODES: Partial<Record<DocType, Mode[]>> = {
  BL: ["sea"], EBL: ["sea"], HBL: ["sea"], BIMCO: ["sea"], SWB: ["sea"], TELEX: ["sea"], MATE: ["sea"], VGM: ["sea"], LOI: ["sea"],
  ARRIVAL: ["sea"], GATE: ["sea"], AWB: ["air"], HAWB: ["air"], CMR: ["land"], PRE: ["land"], TIR: ["land"], VEHDOC: ["land"], VEHLEASE: ["land"], TIRAPPR: ["land"], CIM: ["rail"], MASTER: ["sea", "air"],
};

/** Documents that belong to some goods only. */
const FOR_GOODS: Partial<Record<DocType, Goods[]>> = {
  SDS: ["chemicals"], DGD: ["chemicals"], FUMIGATION: ["agri", "food"], COA: ["food", "chemicals", "medical"], FREESALE: ["food", "medical"],
  TEMP: ["food", "meat"], MASTER: ["agri"], CITES: ["agri", "food"],
  DUALUSE: ["chemicals", "radio", "regulated"],
};

/** Documents anyone on a file can add: a covering letter, a note, a verified copy of a paper original. */
export const GENERAL: DocType[] = ["COVER", "NOTE", "VCOPY", "OTHER"];

/**
 * The one line a file's window says of a document of this type, from the file itself, or none: who insures under the
 * file's terms, who pays the freight (the owner, c108: never the library's general description in a file's window).
 */
export function fileLineOf(s: Pick<Shipment, "incoterm" | "termsCode">, t: DocType): Bi | undefined {
  const rule = incotermOf(s.incoterm).rule;
  if (!rule) return undefined;
  if (t === "INSPOL" || t === "INSCERT") return renderBi(msg("library.fileLine.insures", { terms: { code: rule }, by: { key: termsOf(s.incoterm)?.insures === "seller" ? "seller" : "buyer" } }));
  if (t === "FREIGHT") return renderBi(msg("library.fileLine.freight", { terms: { code: rule }, by: { key: buyerPays(s.incoterm, s.termsCode, "freight") ? "buyer" : "seller" } }));
  return undefined;
}

/** Where the file stands decides some documents: customs papers once declared, damage and claims once the goods are in. */
function inTime(t: DocType, s: Shipment, role: FileRole, now: number) {
  const d = declarationOf(s);
  if (t === "DECL" || t === "DUTY") return !!d.tempNo;
  if (t === "RELEASE" || t === "GATE") return !!(d.releasedAt || d.finalNo);
  if (t === "DMG" || t === "SURVEY" || t === "CLAIM") return arrivalCome(s.eta, now);
  // who insures: the buyer, unless the seller does under CIF or CIP
  const sellerInsures = termsOf(s.incoterm)?.insures === "seller";
  if (t === "INSPOL" || t === "INSCERT") return role === "importer" ? !sellerInsures : sellerInsures;
  // the freight is the buyer's to pay under E and F terms: its forwarder's invoice for it
  if (t === "FREIGHT") return buyerPays(s.incoterm, s.termsCode, "freight");
  if (t === "REMIT") return s.payment === "advance";
  // an indemnity to the carrier stands in for an original bill of lading that hasn't reached Russia by arrival
  if (t === "LOI") return arrivesWithin(s.eta, 7, now);
  if (t === "PAYREQ") return s.payment === "advance" || s.payment === "open";
  // a sight draft goes with a collection against payment where the seller draws one (URC 522 Art. 2(b), 7): under D/A
  // the draft is asked on every file (P-BOE)
  if (t === "BOE") return s.payment === "cad" && s.collection !== "da";
  return true;
}

/** The role a company plays on this file where it adds documents to it: the broker at its desk, the importer, any of the
 * file's suppliers (manual run M8 F78: the second supplier was offered only the general list), the forwarder. */
export function fileRoleOf(s: Pick<Shipment, "importer" | "exporter" | "suppliers" | "forwarder">, org: string, ws?: string): FileRole | undefined {
  if (ws === "broker") return "broker";
  if (s.importer === org) return "importer";
  if (org === s.exporter || !!s.suppliers?.includes(org)) return "exporter";
  if (s.forwarder === org) return "forwarder";
  return undefined;
}

/** The documents a company adds to this file itself, beyond the checklist: its role's, for this transport, goods, terms and stage. */
export function extrasFor(s: Shipment, role: FileRole, now: number): LibraryEntry[] {
  const onChecklist = new Set<DocType>(s.checklist.map((i) => i.type));
  const order: Family[] = ["commercial", "finance", "customs", "certificates", "transport", "origin", "company", "general"];
  return LIBRARY.filter((e) => e.handling !== "title" && !e.later && !onChecklist.has(e.type) && !GENERAL.includes(e.type)
    && (ADDED_BY[e.type] ?? []).includes(role)
    && (!FOR_MODES[e.type] || FOR_MODES[e.type]!.includes(s.mode))
    && (!FOR_GOODS[e.type] || FOR_GOODS[e.type]!.some((g) => (s.kinds ?? [s.category]).includes(g)))
    && inTime(e.type, s, role, now))
    .sort((a, c) => order.indexOf(a.family) - order.indexOf(c.family));
}
