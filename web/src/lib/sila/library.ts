import { arrivalCome, arrivesWithin } from "./arrival";
import { spellOut } from "./spell";
import type { Bi } from "../i18n";
import { sellerCarries, termsOf } from "./incoterms";
import type { DocType, Goods, Mode, Shipment } from "./types";
import { declarationOf } from "./declared";

// initials of a body spelled out the first time a text uses them (spell.ts)
const b = (en: string, ar: string, ru?: string): Bi => ({ en: spellOut(en), ar, ru });

/**
 * The document library: every document a Kuwaiti shipment file can meet, by family, with how Sila handles it.
 * Built from CargoX's catalogue plus what Kuwait's clearance uses; the reasoning per type is in research/08 §3.
 *
 * Handling classes:
 * - title:   one holder at a time; endorse, transfer, surrender (Sila's register of control).
 * - checked: Sila reads the data and cross-checks it against the file and Kuwait's rules.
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
  kuwait?: Bi; // where it shows up in a Kuwaiti shipment
  later?: Bi; // when it is not live yet: what it waits for
};

const E = (type: DocType, family: Family, handling: Handling, name: Bi, short: Bi, desc: Bi, kuwait?: Bi, later?: Bi): LibraryEntry =>
  ({ type, family, handling, name, short, desc, kuwait, later });

const STAGE3 = b("Not carried in the shipment file yet", "لا يُحمَل في ملف الشحنة بعد", "Пока не входит в досье поставки");

export const LIBRARY: LibraryEntry[] = [
  // transport and title
  E("BL", "transport", "checked", b("Bill of lading", "سند الشحن", "Коносамент"), b("B/L", "سند الشحن", "Коносамент"),
    b("The carrier's receipt and contract of carriage for sea freight, as a scanned original.", "إيصال الناقل وعقد النقل البحري، نسخة ممسوحة من الأصل.", "Расписка перевозчика и договор морской перевозки, в виде скана оригинала."),
    b("Required for sea imports; the import-licence holder must be named as consignee.", "مطلوبة للاستيراد البحري، ويجب أن يُذكر صاحب رخصة الاستيراد كمرسل إليه.", "Требуется при ввозе морем.")),
  E("EBL", "transport", "title", b("Electronic bill of lading (eBL)", "سند الشحن الإلكتروني", "Электронный коносамент (eBL)"), b("eBL", "سند الشحن الإلكتروني", "eBL"),
    b("A carrier-issued bill of lading that moves electronically: one holder at a time, endorsed and transferred, surrendered for delivery.", "سند يصدره الناقل وينتقل إلكترونياً: حامل واحد في كل مرة، يُظهَّر ويُنقل، ثم يُسلَّم إلى الناقل لاستلام البضاعة.", "Коносамент перевозчика в электронной форме: один держатель в каждый момент, индоссируется и передается, сдается для выдачи груза."),
    b("Surrendered to the carrier's agent in Kuwait, who issues the delivery order.", "تُسلَّم لوكيل الناقل في الكويت الذي يصدر إذن التسليم.", "Сдается агенту перевозчика в России, который выдает деливери-ордер.")),
  E("HBL", "transport", "title", b("House bill of lading", "سند الشحن الفرعي", "Домашний коносамент"), b("House B/L", "سند الشحن الفرعي", "House B/L"),
    b("Issued by a forwarder or NVOCC to the shipper; paper or electronic.", "يصدرها وكيل الشحن أو الناقل غير المشغّل للسفن (NVOCC) للشاحن، ورقية أو إلكترونية.", "Выдается экспедитором или NVOCC грузоотправителю; бумажный или электронный."),
    b("Consolidated sea shipments through a forwarder.", "الشحنات البحرية المجمّعة عبر وكيل شحن.", "Сборные морские отправки через экспедитора.")),
  E("FBL", "transport", "title", b("FIATA multimodal bill of lading (FBL)", "سند الشحن متعدد الوسائط (فياتا)", "Мультимодальный коносамент ФИАТА (FBL)"), b("FIATA FBL", "سند شحن فياتا", "FIATA FBL"),
    b("A negotiable forwarder's bill covering sea, road, rail and air under one document; paper or eFBL.", "سند شحن قابل للتداول يصدره وكيل الشحن، يغطي البحر والبر والسكك والجو بمستند واحد، ورقياً أو إلكترونياً.", "Оборотный коносамент экспедитора на перевозку морем, автомобильным, железнодорожным и воздушным транспортом по одному документу; бумажный или eFBL."),
    b("Through transport, for example by sea to a Saudi port and on by road.", "النقل المتصل، مثل البحر إلى ميناء سعودي ثم البر.", "Сквозная перевозка, например морем до порта и далее автомобилем.")),
  E("BIMCO", "transport", "title", b("BIMCO bill of lading (CONGENBILL)", "سند شحن بيمكو (كونجنبيل)", "Коносамент БИМКО (CONGENBILL)"), b("BIMCO B/L", "سند شحن بيمكو", "BIMCO B/L"),
    b("The standard charter-party bill of lading for dry and liquid bulk.", "سند الشحن القياسي الصادر بموجب مشارطة الإيجار، للبضائع السائبة الجافة والسائلة.", "Стандартный чартерный коносамент для сухих и наливных навалочных грузов."),
    b("Bulk cargo: grain, cement, steel.", "البضائع السائبة: الحبوب والإسمنت والحديد.", "Навалочные грузы: зерно, цемент, сталь.")),
  E("SWB", "transport", "checked", b("Sea waybill", "مستند الشحن البحري غير القابل للتداول", "Морская накладная"), b("Sea waybill", "مستند الشحن البحري", "Морская накладная"),
    b("A non-negotiable receipt for sea freight; the named consignee collects without an original.", "إيصال غير قابل للتداول للشحن البحري؛ يستلم المرسل إليه المسمّى دون أصل.", "Необоротная расписка в получении груза для морской перевозки; указанный грузополучатель получает груз без оригинала."),
    b("Accepted as an electronic record under Kuwait's e-transactions law.", "مقبولة كسجل إلكتروني وفق قانون المعاملات الإلكترونية الكويتي.", "Принимается как электронный документ.")),
  E("TELEX", "transport", "signed", b("Telex release", "الإفراج البرقي", "Телексный релиз"), b("Telex release", "الإفراج البرقي", "Телексный релиз"),
    b("The carrier's notice that originals were surrendered at origin, so the cargo can be released at destination.", "إشعار الناقل بتسليم الأصول في بلد الشحن ليُفرج عن البضاعة في الوصول.", "Уведомление перевозчика о сдаче оригиналов в пункте отправления, позволяющее выдать груз в пункте назначения.")),
  E("AWB", "transport", "checked", b("Air waybill", "وثيقة الشحن الجوي", "Авиагрузовая накладная"), b("Air waybill", "وثيقة الشحن الجوي", "Авиагрузовая накладная"),
    b("The airline's or its agent's receipt and contract for air freight, master or eAWB.", "إيصال شركة الطيران أو وكيلها وعقد الشحن الجوي، رئيسية أو إلكترونية.", "Расписка и договор авиаперевозки авиакомпании или ее агента, основная или eAWB."),
    b("Required for air imports through Kuwait International Airport.", "مطلوبة للاستيراد الجوي عبر مطار الكويت الدولي.", "Требуется при ввозе воздушным транспортом.")),
  E("HAWB", "transport", "checked", b("House air waybill", "وثيقة الشحن الجوي الفرعية", "Домашняя авиагрузовая накладная"), b("House AWB", "وثيقة الشحن الجوي الفرعية", "House AWB"),
    b("Issued by the forwarder for each shipment inside a consolidation.", "يصدرها وكيل الشحن لكل شحنة داخل شحنة مجمّعة.", "Выдается экспедитором на каждую отправку в составе сборного груза.")),
  E("CMR", "transport", "checked", b("Road consignment note (CMR)", "سند النقل البري (CMR)", "Международная товарно-транспортная накладная (CMR)"), b("Road consignment note", "سند النقل البري", "Накладная CMR"),
    b("The contract and receipt for road freight; truck plate and consignee.", "عقد وإيصال النقل البري؛ لوحة الشاحنة والمرسل إليه.", "Договор и расписка при автомобильной перевозке; номер транспортного средства и грузополучатель."),
    b("Required for land imports, for example through Nuwaiseeb.", "مطلوب للاستيراد البري، مثل منفذ النويصيب.", "Требуется при ввозе автомобильным транспортом, например через МАПП Верхний Ларс.")),
  E("CIM", "transport", "signed", b("Rail consignment note (CIM / SMGS)", "مستند النقل بالسكك الحديدية", "Железнодорожная накладная (ЦИМ / СМГС)"), b("Rail consignment note", "مستند النقل بالسكك الحديدية", "Железнодорожная накладная"),
    b("The contract and receipt for rail freight.", "عقد وإيصال النقل بالسكك الحديدية.", "Договор и расписка при железнодорожной перевозке."),
    b("For the GCC railway when it reaches Kuwait.", "لسكة حديد الخليج عند وصولها إلى الكويت.", "Ввоз железнодорожным транспортом, например через Забайкальск или Гродеково.")),
  E("MANIFEST", "transport", "signed", b("Cargo manifest", "بيان الحمولة (المانيفست)", "Грузовой манифест"), b("Manifest", "بيان الحمولة", "Манифест"),
    b("The list of all cargo on a vessel, flight or truck, signed by the master or agent.", "قائمة كل البضائع على السفينة أو الطائرة أو الشاحنة، يوقّعها الربان أو الوكيل.", "Перечень всех грузов на судне, воздушном судне или грузовике, подписанный капитаном или агентом."),
    b("Filed by the carrier or its agent; linked to the file by its MRN.", "يقدّمه الوكيل الملاحي، ويرتبط بالملف برقم بيان الحمولة (MRN).", "Подается перевозчиком или его агентом в составе предварительной информации; связан с досье по номеру.")),
  E("ARRIVAL", "transport", "signed", b("Arrival notice", "إشعار الوصول", "Уведомление о прибытии"), b("Arrival notice", "إشعار الوصول", "Уведомление о прибытии"),
    b("The carrier's or agent's notice that the cargo has arrived, with charges due.", "إشعار الناقل أو الوكيل بوصول البضاعة والرسوم المستحقة.", "Уведомление перевозчика или агента о прибытии груза с причитающимися сборами.")),
  E("DO", "transport", "checked", b("Delivery order", "إذن التسليم", "Деливери-ордер"), b("Delivery order", "إذن التسليم", "Деливери-ордер"),
    b("The carrier's agent's order to release the cargo to the consignee.", "أمر وكيل الناقل بتسليم البضاعة للمرسل إليه.", "Распоряжение агента перевозчика о выдаче груза грузополучателю."),
    b("Issued against the transport document; the declaration is made against it.", "يصدر مقابل مستند النقل، ويُقدَّم البيان على أساسه.", "Выдается против транспортного документа.")),
  E("WR", "transport", "title", b("Warehouse receipt", "إيصال المستودع", "Складское свидетельство"), b("Warehouse receipt", "إيصال المستودع", "Складское свидетельство"),
    b("A transferable receipt for goods held in a warehouse; can be pledged to a bank.", "إيصال قابل للتداول لبضائع في مستودع، ويمكن رهنه لدى بنك.", "Передаваемое свидетельство на товары, хранящиеся на складе; может быть заложено в банке."),
    b("Bonded warehouses and free zones.", "المستودعات الجمركية والمناطق الحرة.", "Склады временного хранения, таможенные склады и свободные зоны."), b("Coming when terminals and warehouses join the file", "قريباً مع انضمام المحطات والمستودعات إلى الملف", "Появится, когда к досье подключатся терминалы и склады")),
  E("BKRQ", "transport", "signed", b("Booking request", "طلب الحجز", "Заявка на бронирование"), b("Booking request", "طلب الحجز", "Заявка на бронирование"),
    b("The shipper's request for space with a carrier or forwarder.", "طلب الشاحن حجز مساحة لدى ناقل أو وكيل شحن.", "Запрос грузоотправителя на место у перевозчика или экспедитора.")),
  E("BKCF", "transport", "signed", b("Booking confirmation", "تأكيد الحجز", "Подтверждение бронирования"), b("Booking confirmation", "تأكيد الحجز", "Подтверждение бронирования"),
    b("The carrier's confirmation of space, vessel and cut-off times.", "تأكيد الناقل للمساحة والسفينة ومواعيد الإغلاق.", "Подтверждение перевозчиком места, судна и сроков отсечки.")),
  E("SI", "transport", "signed", b("Shipping instructions", "تعليمات الشحن", "Поручение на отгрузку"), b("Shipping instructions", "تعليمات الشحن", "Поручение на отгрузку"),
    b("The shipper's details for the bill of lading: parties, cargo, marks.", "بيانات الشاحن لإصدار سند الشحن: الأطراف والبضاعة والعلامات.", "Данные грузоотправителя для коносамента: стороны, груз, маркировка.")),
  E("VGM", "transport", "signed", b("Verified gross mass (VGM)", "الوزن الإجمالي المتحقق منه", "Подтвержденная масса брутто (VGM)"), b("Verified gross mass", "الوزن المتحقق", "Подтвержденная масса брутто"),
    b("The shipper's declaration of a packed container's weight, required before loading.", "إقرار الشاحن بوزن الحاوية المعبأة، مطلوب قبل التحميل.", "Заявление грузоотправителя о весе загруженного контейнера, требуется до погрузки.")),
  E("DGD", "transport", "signed", b("Dangerous goods declaration", "إقرار البضائع الخطرة", "Декларация об опасном грузе"), b("DG declaration", "إقرار البضائع الخطرة", "Декларация ОГ"),
    b("The shipper's declaration for hazardous cargo under IMDG or IATA rules.", "إقرار الشاحن للبضائع الخطرة وفق قواعد IMDG أو IATA.", "Заявление грузоотправителя об опасном грузе по правилам МК МПОГ или ИАТА.")),
  E("MATE", "transport", "signed", b("Mate's receipt", "إيصال ضابط السفينة (Mate's Receipt)", "Штурманская расписка"), b("Mate's receipt", "إيصال ضابط السفينة", "Штурманская расписка"),
    b("The ship's receipt for cargo loaded, used to issue the bill of lading.", "إيصال السفينة باستلام البضاعة المحمّلة، يُصدر سند الشحن على أساسه.", "Расписка судна в получении погруженного груза, на основании которой выдается коносамент.")),
  E("LOI", "transport", "signed", b("Letter of indemnity", "خطاب التعويض (LOI)", "Гарантийное письмо"), b("Letter of indemnity", "خطاب التعويض", "Гарантийное письмо"),
    b("An indemnity that lets the carrier deliver without the original bill of lading.", "تعهد بالتعويض يتيح للناقل التسليم دون سند الشحن الأصلي.", "Гарантия, позволяющая перевозчику выдать груз без оригинала коносамента."),
    b("Used when originals arrive after the ship.", "يُستخدم عندما تصل الأصول بعد السفينة.", "Используется, когда оригиналы прибывают позже судна.")),
  E("DN", "transport", "signed", b("Delivery note", "مذكرة التسليم", "Накладная на передачу"), b("Delivery note", "مذكرة التسليم", "Накладная на передачу"),
    b("Proof that goods were handed over to the receiver.", "إثبات تسليم البضائع للمستلم.", "Подтверждение передачи товаров получателю.")),
  E("DMG", "transport", "signed", b("Cargo damage report", "تقرير تلف البضاعة", "Акт о повреждении груза"), b("Damage report", "تقرير التلف", "Акт о повреждении"),
    b("A record of damage or loss found on discharge or delivery.", "سجل بالتلف أو الفقد عند التفريغ أو التسليم.", "Запись о повреждении или утрате, выявленных при выгрузке или выдаче.")),
  E("SURVEY", "transport", "signed", b("Survey report", "تقرير المعاينة", "Сюрвейерский отчет"), b("Survey report", "تقرير المعاينة", "Сюрвейерский отчет"),
    b("An independent surveyor's report on cargo condition or quantity.", "تقرير مسّاح مستقل عن حالة البضاعة أو كميتها.", "Отчет независимого сюрвейера о состоянии или количестве груза.")),
  E("TEMP", "transport", "signed", b("Temperature records", "سجلات درجات الحرارة", "Записи температуры"), b("Temperature records", "سجلات الحرارة", "Записи температуры"),
    b("The record of the temperature the goods travelled at, from the container's or the hold's logger, for the whole journey.", "سجل درجات الحرارة التي نُقلت بها البضاعة، من جهاز التسجيل في الحاوية أو العنبر، طيلة الرحلة.", "Записи температуры, при которой перевозились товары, с регистратора контейнера или трюма за весь путь."),
    b("Chilled and frozen food (PAFN Resolution 6/2023, Art. 1, 18).", "الأغذية المبردة والمجمدة (قرار الهيئة العامة للغذاء والتغذية 6/2023، المادتان 1 و18).", "Охлажденная и замороженная пищевая продукция.")),
  // (the seller's notice that the goods are shipped, so the buyer can insure them under FOB, CFR and CPT, Incoterms 2020
  // A10; a credit may call for a copy of it)
  E("SHIPADV", "transport", "signed", b("Shipping advice", "إشعار الشحن", "Извещение об отгрузке"), b("Shipping advice", "إشعار الشحن", "Извещение об отгрузке"),
    b("The seller's notice of shipment to the buyer or its insurer: the vessel or flight, the transport document, the date, the goods and their value.", "إشعار البائع بالشحن إلى المشتري أو مؤمّنه: السفينة أو الرحلة، ومستند النقل، والتاريخ، والبضاعة وقيمتها.", "Извещение продавца покупателю или его страховщику об отгрузке: судно или рейс, транспортный документ, дата, товары и их стоимость.")),
  E("MASTER", "transport", "signed", b("Master's report on live animals", "تقرير الربان عن الحيوانات الحية", "Рапорт капитана о живых животных"), b("Master's report", "تقرير الربان", "Рапорт капитана"),
    b("The ship's master's or the aircraft captain's report on deaths among the animals on the voyage, and that they met no diseased animals and called at no infected area.", "تقرير ربان السفينة أو قائد الطائرة عن النفوق بين الحيوانات أثناء الرحلة، وأنها لم تخالط حيوانات مصابة ولم تمر بمناطق موبوءة.", "Рапорт капитана судна или командира воздушного судна о падеже животных в пути, об отсутствии контакта с больными животными и о том, что судно не заходило в неблагополучные районы."),
    b("Live animals by sea or air from outside the GCC (GCC Veterinary Quarantine Law, Art. 5).", "الحيوانات الحية بحراً أو جواً من خارج دول المجلس (قانون الحجر البيطري الخليجي، المادة 5).", "Живые животные, ввозимые морем или воздухом.")),

  // commercial
  E("INV", "commercial", "checked", b("Commercial invoice", "الفاتورة التجارية", "Коммерческий инвойс"), b("Invoice", "الفاتورة", "Инвойс"),
    b("The seller's invoice: goods, quantities, values and terms.", "فاتورة البائع: البضائع والكميات والقيم والشروط.", "Инвойс продавца: товары, количество, стоимость и условия."),
    b("Required for every import; states the goods' origin, certified by the exporter (EAEU Customs Code, Art. 108).", "مطلوبة لكل استيراد، تذكر منشأ البضاعة ومصدّقة من المصدِّر (مدونة الجمارك للاتحاد، المادة 108).", "Требуется при любом ввозе (ст. 108 ТК ЕАЭС).")),
  E("PROFORMA", "commercial", "signed", b("Proforma invoice", "الفاتورة المبدئية", "Проформа-инвойс"), b("Proforma invoice", "الفاتورة المبدئية", "Проформа-инвойс"),
    b("The seller's quotation in invoice form, before shipping.", "عرض البائع بصيغة فاتورة قبل الشحن.", "Коммерческое предложение продавца в форме инвойса до отгрузки."),
    b("Used to open letters of credit, to pay in advance and to apply for permits.", "تُستخدم لفتح الاعتمادات وللدفع المقدّم ولطلب التصاريح.", "Используется для открытия аккредитива, предоплаты и получения разрешений.")),
  E("PL", "commercial", "checked", b("Packing list", "قائمة التعبئة", "Упаковочный лист"), b("Packing list", "قائمة التعبئة", "Упаковочный лист"),
    b("Packages, marks and weights per line, matching the invoice.", "الطرود والعلامات والأوزان لكل بند، مطابقة للفاتورة.", "Места, маркировка и вес по каждой строке в соответствии с инвойсом."),
    b("Stamped by the exporter. Not needed where the invoice gives each line's packages and gross and net weight, but for food, an invoice shipped in parts or a credit that calls for it (EAEU Customs Code, Art. 108).", "مختومة من المصدّر. لا تلزم إذا ذكرت الفاتورة طرود كل بند ووزنه القائم والصافي، إلا للأغذية أو لفاتورة تُشحن على أجزاء أو لاعتماد يطلبها (مدونة الجمارك للاتحاد، المادة 108).", "Заверяется экспортером. Не требуется, если в инвойсе указаны места, вес брутто и нетто по каждой строке, но нужен, если его требует аккредитив.")),
  E("WEIGHT", "commercial", "signed", b("Weight certificate", "شهادة الوزن", "Сертификат веса"), b("Weight certificate", "شهادة الوزن", "Сертификат веса"),
    b("A certified weighing of the cargo.", "وزن معتمد للبضاعة.", "Заверенное взвешивание груза."),
    b("Bulk and regulated goods.", "البضائع السائبة والخاضعة للرقابة.", "Навалочные и регулируемые товары.")),
  // (what most credits call for beside the shipping documents: the seller's own statement that it did what the credit
  // asks, a set of copies sent to the buyer, the shipping advice given; ISBP 821 A2, A28)
  E("BENCERT", "commercial", "signed", b("Beneficiary's certificate", "شهادة المستفيد", "Сертификат бенефициара"), b("Beneficiary's certificate", "شهادة المستفيد", "Сертификат бенефициара"),
    b("The seller's signed statement that it did what the credit asks: sent a set of copies to the buyer, gave the shipping advice, or another term.", "إقرار البائع الموقّع بأنه فعل ما يطلبه الاعتماد: أرسل نسخاً من المستندات إلى المشتري، أو أرسل إشعار الشحن، أو غير ذلك من شروطه.", "Подписанное заявление продавца о выполнении условия аккредитива: направлен комплект копий покупателю, дано извещение об отгрузке или иное условие.")),
  E("PO", "commercial", "signed", b("Purchase order", "أمر الشراء", "Заказ на поставку"), b("Purchase order", "أمر الشراء", "Заказ на поставку"),
    b("The buyer's order to the seller.", "طلب المشتري من البائع.", "Заказ покупателя продавцу.")),
  E("ORSP", "commercial", "signed", b("Order response", "رد على الطلب", "Ответ на заказ"), b("Order response", "رد الطلب", "Ответ на заказ"),
    b("The seller's acceptance or change of a purchase order.", "قبول البائع لأمر الشراء أو تعديله.", "Принятие или изменение заказа продавцом.")),
  E("CONTRACT", "commercial", "signed", b("Sales contract", "عقد البيع", "Внешнеторговый контракт"), b("Sales contract", "عقد البيع", "Контракт"),
    b("The contract of sale between buyer and seller, with its specification for the goods shipped.", "عقد البيع بين المشتري والبائع، مع مواصفته للبضاعة المشحونة.", "Договор купли-продажи между покупателем и продавцом со спецификацией на отгруженные товары."),
    b("The declaration states its number and date (EAEU Customs Code, Art. 108). From 3 million roubles, the importer's bank registers it and gives it a unique contract number (Bank of Russia Instruction 181-I).", "يذكر البيان رقمه وتاريخه.", "Декларация указывает его номер и дату (ТК ЕАЭС, ст. 108). При сумме от 3 млн руб. банк импортера ставит его на учет и присваивает уникальный номер контракта (Инструкция Банка России № 181-И).")),
  E("BOM", "commercial", "signed", b("Bill of materials", "قائمة المواد", "Спецификация материалов"), b("Bill of materials", "قائمة المواد", "Спецификация материалов"),
    b("The components of a manufactured product.", "مكونات منتج مصنّع.", "Компоненты изготовленного изделия."),
    b("Industrial imports under a PAI licence.", "الواردات الصناعية برخصة الهيئة العامة للصناعة.", "Промышленный ввоз (сборка, промышленная переработка).")),

  // origin
  E("COO", "origin", "checked", b("Certificate of origin", "شهادة المنشأ", "Сертификат о происхождении товара"), b("Certificate of origin", "شهادة المنشأ", "Сертификат о происхождении товара"),
    b("Where the goods were made, issued by a chamber of commerce or the country's authority. For the EAEU's tariff preference, a certificate on form A from the authorised body of the country the goods are of (Решение Совета ЕЭК № 60).", "بلد صنع البضائع، تصدرها غرفة تجارة أو جهة مختصة في البلد. وللأفضلية التعريفية للاتحاد، شهادة على النموذج (أ) من الجهة المخولة في بلد المنشأ.", "Где произведены товары; выдается торгово-промышленной палатой или уполномоченным органом страны. Для тарифной преференции ЕАЭС — сертификат формы «А» уполномоченного органа страны происхождения (Решение Совета ЕЭК № 60)."),
    b("For the tariff preference on goods of a developing or least developed country on the Commission's list: a certificate on form A, or for a consignment of up to EUR 5,000 the exporter's declaration of origin. Otherwise the invoice states the origin, and a certificate is needed only where customs, an agency, a credit or a party asks for one.", "للأفضلية التعريفية على بضائع دولة نامية أو أقل نمواً مدرجة في قائمة اللجنة: شهادة على النموذج (أ)، أو لشحنة حتى 5,000 يورو إقرار المصدّر بالمنشأ. وفي غير ذلك تذكر الفاتورة المنشأ، ولا تلزم الشهادة إلا إذا طلبتها الجمارك أو جهة رقابية أو اعتماد أو أحد الأطراف.", "Для тарифной преференции на товары развивающейся или наименее развитой страны из перечня Комиссии: сертификат формы «А», а для партии до 5 000 евро — декларация о происхождении товара экспортера. В остальных случаях происхождение указывается в инвойсе, а сертификат нужен, только если его требует таможня, контролирующий орган, аккредитив или сторона.")),

  // certificates, permits and approvals
  E("HEALTH", "certificates", "signed", b("Health certificate", "الشهادة الصحية", "Санитарный сертификат"), b("Health certificate", "الشهادة الصحية", "Санитарный сертификат"),
    b("The exporting country's authority certifies the food is fit to eat.", "تشهد الجهة المختصة في بلد التصدير بصلاحية الغذاء للاستهلاك.", "Компетентный орган страны-экспортера удостоверяет, что продукция пригодна в пищу."),
    b("Food and meat (PAFN).", "الأغذية واللحوم (الهيئة العامة للغذاء والتغذية).", "Пищевая продукция и мясо.")),
  E("PHYTO", "certificates", "signed", b("Phytosanitary certificate", "شهادة الصحة النباتية", "Фитосанитарный сертификат"), b("Phytosanitary certificate", "شهادة الصحة النباتية", "Фитосанитарный сертификат"),
    b("Plants and plant products are free of pests.", "خلو النباتات ومنتجاتها من الآفات.", "Растения и растительная продукция свободны от вредных организмов."),
    b("Plants, seeds and produce (PAAF).", "النباتات والبذور والمنتجات الزراعية (الهيئة العامة للزراعة).", "Растения, семена и плодоовощная продукция (Россельхознадзор).")),
  E("VET", "certificates", "signed", b("Veterinary certificate", "الشهادة البيطرية", "Ветеринарный сертификат"), b("Veterinary certificate", "الشهادة البيطرية", "Ветеринарный сертификат"),
    b("Animal products and live animals meet health rules.", "مطابقة المنتجات الحيوانية والحيوانات الحية للاشتراطات الصحية.", "Продукция животного происхождения и живые животные отвечают ветеринарным требованиям."),
    b("Meat, dairy and live animals (PAAF).", "اللحوم والألبان والحيوانات الحية (الهيئة العامة للزراعة).", "Мясо, молочная продукция и живые животные (Россельхознадзор).")),
  E("HALAL", "certificates", "signed", b("Halal certificate", "شهادة الحلال", "Сертификат халяль"), b("Halal certificate", "شهادة الحلال", "Сертификат халяль"),
    b("Slaughter and processing meet halal requirements, from an approved body.", "مطابقة الذبح والتصنيع لاشتراطات الحلال من جهة معتمدة.", "Убой и переработка соответствуют требованиям халяль, от аккредитованного органа."),
    b("Meat and poultry (PAFN halal guide).", "اللحوم والدواجن (دليل الحلال للهيئة العامة للغذاء).", "Мясо и птица.")),
  E("FOOD", "certificates", "signed", b("Food release (PAFN)", "إفراج الغذاء (الهيئة العامة للغذاء والتغذية)", "Выпуск пищевой продукции (PAFN, Кувейт)"), b("Food release", "إفراج الغذاء", "Выпуск пищевой продукции (Кувейт)"),
    b("The Public Authority for Food and Nutrition's release of a food consignment.", "إفراج الهيئة العامة للغذاء والتغذية عن الإرسالية الغذائية.", "Выпуск партии пищевой продукции Управлением по пищевым продуктам Кувейта (PAFN); в России не применяется."),
    b("Every food import.", "جميع واردات الأغذية.", "Ввоз пищевой продукции в Кувейт.")),
  E("PAAF", "certificates", "signed", b("Import permit (Rosselkhoznadzor)", "Import permit (Rosselkhoznadzor)", "Разрешение на ввоз (Россельхознадзор)"), b("Import permit", "Import permit", "Разрешение на ввоз"),
    b("Rosselkhoznadzor's permit to import goods under veterinary control, issued in FGIS Argus: the goods, their quantity, the exporting country and establishment, and the conditions.", "Rosselkhoznadzor's permit to import goods under veterinary control, issued in FGIS Argus: the goods, their quantity, the exporting country and establishment, and the conditions.", "Разрешение Россельхознадзора на ввоз подконтрольных товаров, оформленное в ФГИС «Аргус»: товары, их количество, страна и предприятие-экспортер, условия ввоза."),
    b("Live animals, their genetic material and feed, before they ship.", "Live animals, their genetic material and feed, before they ship.", "Живые животные, их генетический материал и корма, до отгрузки.")),
  E("SGR", "certificates", "signed", b("Certificate of state registration (Rospotrebnadzor)", "Certificate of state registration (Rospotrebnadzor)", "Свидетельство о государственной регистрации (Роспотребнадзор)"), b("State registration", "State registration", "СГР"),
    b("The certificate that the product meets the EAEU's sanitary requirements, entered in the EEC's unified register; valid while the product is supplied.", "The certificate that the product meets the EAEU's sanitary requirements, entered in the EEC's unified register; valid while the product is supplied.", "Свидетельство о соответствии продукции единым санитарным требованиям ЕАЭС, внесенное в Единый реестр ЕЭК; действует, пока продукция поставляется."),
    b("Goods the sanitary list's section II names: specialised food, household chemicals, disinfectants, water treatment equipment, hygiene products.", "Goods the sanitary list's section II names: specialised food, household chemicals, disinfectants, water treatment equipment, hygiene products.", "Продукция раздела II Единого перечня: специализированная пищевая продукция, бытовая химия, дезинфицирующие средства, оборудование водоподготовки, средства гигиены.")),
  E("MOH", "certificates", "signed", b("Registration certificate (medicine or medical device)", "Registration certificate (medicine or medical device)", "Регистрационное удостоверение (лекарственный препарат или медицинское изделие)"), b("Registration certificate", "Registration certificate", "Регистрационное удостоверение"),
    b("The registration of a medicinal product (the State register of medicines) or of a medical device (Roszdravnadzor's register, or under the EAEU's rules).", "The registration of a medicinal product (the State register of medicines) or of a medical device (Roszdravnadzor's register, or under the EAEU's rules).", "Регистрация лекарственного препарата (Государственный реестр лекарственных средств) или медицинского изделия (реестр Росздравнадзора или по правилам ЕАЭС)."),
    b("Medicines and medical devices.", "Medicines and medical devices.", "Лекарственные препараты и медицинские изделия.")),
  E("RELREQ", "certificates", "signed", b("Release request letter (Ministry of Health)", "كتاب طلب الإفراج (وزارة الصحة)", "Письмо о выпуске (Минздрав Кувейта)"), b("Release request", "طلب الإفراج", "Письмо о выпуске (Кувейт)"),
    b("The local agent's or distributor's letter to the Ministry of Health asking it to release the products, undertaking not to sell or circulate them until it permits their circulation.", "كتاب الوكيل أو الموزع المحلي إلى وزارة الصحة بطلب الإفراج عن المنتجات، مع التعهد بعدم بيعها أو تداولها لحين التصريح بتداولها.", "Письмо местного агента или дистрибьютора в Минздрав Кувейта с просьбой о выпуске продукции; в России не применяется."),
    b("Medicines, medical devices, health and cosmetic products.", "الأدوية والأجهزة الطبية والمستحضرات الصحية ومستحضرات التجميل.", "Лекарства, медицинские изделия, косметика (Кувейт).")),
  E("KTIR", "certificates", "signed", b("Technical inspection report (KUCAS)", "تقرير الفحص الفني (KUCAS)", "Отчет о технической инспекции (KUCAS, Кувейт)"), b("Inspection report", "تقرير الفحص", "Отчет об инспекции (Кувейт)"),
    b("A PAI-approved inspection body's report that the shipment conforms: the product tested and registered, then the shipment inspected before it leaves.", "تقرير جهة فحص معتمدة من الهيئة العامة للصناعة بمطابقة الشحنة: اختبار المنتج وتسجيله، ثم فحص الشحنة قبل مغادرتها.", "Отчет инспекционного органа, одобренного PAI, о соответствии партии; в России не применяется."),
    b("Regulated goods; without it, PAI inspects and samples the goods at the Kuwaiti port.", "السلع الخاضعة للمطابقة؛ ومن دونه تفحص هيئة الصناعة البضاعة وتأخذ عينات في الميناء الكويتي.", "Регулируемые товары при ввозе в Кувейт.")),
  E("GTEC", "certificates", "signed", b("Gulf type-examination certificate (G-mark)", "شهادة فحص النوع الخليجية (علامة G)", "Сертификат типа стран Залива (знак G)"), b("G-mark certificate", "شهادة علامة G", "Сертификат знака G"),
    b("A GSO notified body's certificate that the models meet the Gulf low-voltage regulation. Registered on GSO's tracking system: its QR code shows whether it is active.", "شهادة من جهة مُخطَرة لدى هيئة التقييس الخليجية بمطابقة الطرازات للائحة الخليجية للأجهزة منخفضة الجهد، مسجّلة في نظام التتبع لدى الهيئة ويُظهر رمز QR سريانها.", "Сертификат нотифицированного органа GSO о соответствии моделей низковольтному регламенту стран Залива; в России не применяется."),
    b("Appliances on the regulation's List 2: fans, refrigerators and freezers, washing machines and dryers, kitchen appliances, heaters, ovens, water heaters, irons, plugs and chargers, air conditioners.", "الأجهزة في القائمة 2 من اللائحة: المراوح والثلاجات والمجمدات والغسالات والمجففات والأجهزة المطبخية والسخانات والأفران وسخانات المياه والمكاوي والقوابس والشواحن والمكيفات.", "Бытовая техника из Перечня 2 регламента стран Залива.")),
  E("COC", "certificates", "signed", b("Certificate of conformity (EAEU technical regulations)", "Certificate of conformity (EAEU technical regulations)", "Сертификат соответствия (технические регламенты ЕАЭС)"), b("Certificate of conformity", "Certificate of conformity", "Сертификат соответствия"),
    b("An accredited certification body's certificate that the products meet the EAEU's technical regulations, entered in the unified register (FGIS Rosaccreditation).", "An accredited certification body's certificate that the products meet the EAEU's technical regulations, entered in the unified register (FGIS Rosaccreditation).", "Сертификат аккредитованного органа по сертификации о соответствии продукции техническим регламентам ЕАЭС, внесенный в единый реестр (ФГИС Росаккредитации)."),
    b("Goods the technical regulations put under certification: children's goods, toys, some electrical and light industry goods, machinery.", "Goods the technical regulations put under certification: children's goods, toys, some electrical and light industry goods, machinery.", "Продукция, подлежащая сертификации по техническим регламентам: товары для детей, игрушки, часть электротехники и продукции легкой промышленности, машины.")),
  E("TYPE", "certificates", "signed", b("Vehicle type approval (ОТТС) or design safety certificate (СБКТС)", "Vehicle type approval (ОТТС) or design safety certificate (СБКТС)", "Одобрение типа транспортного средства (ОТТС) или СБКТС"), b("Type approval", "Type approval", "Одобрение типа"),
    b("The type approval of a vehicle model under TR CU 018/2011, or the certificate of one vehicle's design safety.", "The type approval of a vehicle model under TR CU 018/2011, or the certificate of one vehicle's design safety.", "Одобрение типа транспортного средства по ТР ТС 018/2011 или свидетельство о безопасности конструкции единичного транспортного средства."),
    b("Cars, trucks, buses, motorcycles and trailers.", "Cars, trucks, buses, motorcycles and trailers.", "Легковые и грузовые автомобили, автобусы, мотоциклы и прицепы.")),
  E("DOCONF", "certificates", "signed", b("Declaration of conformity (EAEU technical regulations)", "Declaration of conformity (EAEU technical regulations)", "Декларация о соответствии (технические регламенты ЕАЭС)"), b("Declaration of conformity", "Declaration of conformity", "Декларация о соответствии"),
    b("The applicant's declaration that the products meet the EAEU's technical regulations, on test reports, registered in the unified register (FGIS Rosaccreditation).", "The applicant's declaration that the products meet the EAEU's technical regulations, on test reports, registered in the unified register (FGIS Rosaccreditation).", "Декларация заявителя о соответствии продукции техническим регламентам ЕАЭС, принятая на основании протоколов испытаний и зарегистрированная в едином реестре (ФГИС Росаккредитации)."),
    b("Goods the technical regulations put under declaration: most electrical goods, food, cosmetics, packaging, furniture.", "Goods the technical regulations put under declaration: most electrical goods, food, cosmetics, packaging, furniture.", "Продукция, подлежащая декларированию по техническим регламентам: большая часть электротехники, пищевая продукция, косметика, упаковка, мебель.")),
  E("CHEM", "certificates", "signed", b("Import approval (EPA)", "موافقة استيراد (الهيئة العامة للبيئة)", "Разрешение на ввоз (EPA, Кувейт)"), b("EPA approval", "موافقة البيئة", "Разрешение EPA (Кувейт)"),
    b("The Environment Public Authority's approval to import chemicals, ozone-depleting substances and the devices that contain them, or wastes.", "موافقة الهيئة العامة للبيئة على استيراد المواد الكيميائية، أو المواد المستنفدة للأوزون والأجهزة المحتوية عليها، أو النفايات.", "Разрешение Управления по охране окружающей среды Кувейта на ввоз химических веществ, озоноразрушающих веществ или отходов; в России не применяется."),
    b("Goods Kuwait's tariff lists under the Environment Public Authority (Environment Protection Law 42/2014, Arts. 21, 23, 58, 59).", "البضائع المدرجة في التعرفة الكويتية تحت الهيئة العامة للبيئة (قانون حماية البيئة 42/2014، المواد 21 و23 و58 و59).", "Товары, отнесенные тарифом Кувейта к ведению EPA.")),
  E("AGENCY", "certificates", "signed", b("Approval from another agency", "موافقة جهة حكومية أخرى", "Разрешение другого органа"), b("Agency approval", "موافقة جهة", "Разрешение органа"),
    b("The approval, licence or permit Kuwait's tariff or law requires from another agency before the goods are imported, such as the Ministry of Interior's licence for weapons or the Civil Aviation Authority's permit for drones.", "الموافقة أو الترخيص أو التصريح الذي تشترطه التعرفة الكويتية أو القانون من جهة أخرى قبل استيراد البضاعة، مثل ترخيص وزارة الداخلية للأسلحة أو تصريح الطيران المدني للطائرات بدون طيار.", "Разрешение, лицензия или заключение, которое право ЕАЭС или России требует от другого органа до ввоза товаров, например лицензия Минпромторга или разрешение Росгвардии на оружие."),
    b("Whatever agency the tariff names for the goods.", "أي جهة تذكرها التعرفة للبضاعة.", "Любой орган, указанный для товаров в мерах нетарифного регулирования.")),
  E("VEHEX", "certificates", "signed", b("Exemption from the vehicle age limit (Ministry of Commerce and Industry)", "استثناء من حد عمر المركبة (وزارة التجارة والصناعة)", "Исключение из предельного возраста ТС (Минторг Кувейта)"), b("Vehicle age exemption", "استثناء عمر المركبة", "Исключение по возрасту ТС (Кувейт)"),
    b("The Ministry of Commerce and Industry's decision letting in a vehicle more than ten years past its year of manufacture: for the public interest, or for the vehicles the resolution exempts (owned abroad by Kuwaiti students and employees, equipped for people with disabilities, brought back after registration in Kuwait, of diplomats, historic and rare).", "قرار وزارة التجارة والصناعة بإدخال مركبة مضى على سنة صنعها أكثر من عشر سنوات: للمصلحة العامة، أو للمركبات التي يستثنيها القرار (المملوكة في الخارج للطلبة والموظفين الكويتيين، والمجهزة لذوي الإعاقة، والمعادة بعد تسجيلها في الكويت، ومركبات الدبلوماسيين، والتاريخية والنادرة).", "Решение Минторга Кувейта о допуске ТС старше десяти лет; в России не применяется."),
    b("Vehicles past the age limit of Ministerial Resolution 59/2010.", "المركبات التي تجاوزت حد العمر في القرار الوزاري 59/2010.", "ТС старше предельного возраста по правилам Кувейта.")),
  E("SDS", "certificates", "signed", b("Safety data sheet (SDS)", "صحيفة بيانات السلامة", "Паспорт безопасности (SDS)"), b("Safety data sheet", "بيانات السلامة", "Паспорт безопасности"),
    b("Hazards, handling and emergency measures for a substance.", "مخاطر المادة وطرق التعامل وإجراءات الطوارئ.", "Опасности, обращение и аварийные меры для вещества."),
    b("Chemicals and dangerous goods.", "المواد الكيميائية والبضائع الخطرة.", "Химические вещества и опасные грузы.")),
  E("COA", "certificates", "signed", b("Certificate of analysis", "شهادة التحليل", "Сертификат анализа"), b("Certificate of analysis", "شهادة التحليل", "Сертификат анализа"),
    b("Laboratory results for a batch.", "نتائج المختبر لدفعة من المنتج.", "Результаты лабораторных исследований партии."),
    b("Ground red pepper, medicines and medical devices; for other goods, when a buyer, bank or agency asks for it.", "الفلفل الأحمر المطحون والأدوية والأجهزة الطبية، ولغيرها عندما يطلبها مشترٍ أو بنك أو جهة.", "Когда его требует покупатель, банк или ведомство.")),
  E("FUMIGATION", "certificates", "signed", b("Fumigation certificate", "شهادة التبخير", "Сертификат о фумигации"), b("Fumigation certificate", "شهادة التبخير", "Сертификат о фумигации"),
    b("Treatment of wood packaging or cargo against pests (ISPM 15).", "معالجة التغليف الخشبي أو البضاعة ضد الآفات (ISPM 15).", "Обработка деревянной упаковки или груза от вредителей (МСФМ 15)."),
    b("Wooden pallets and crates, grains.", "المنصات والصناديق الخشبية والحبوب.", "Деревянные поддоны и ящики, зерно.")),
  E("INSPECTION", "certificates", "signed", b("Inspection certificate", "شهادة الفحص", "Сертификат инспекции"), b("Inspection certificate", "شهادة الفحص", "Сертификат инспекции"),
    b("A pre-shipment inspection of quality, quantity or conformity.", "فحص ما قبل الشحن للجودة أو الكمية أو المطابقة.", "Предотгрузочная инспекция качества, количества или соответствия.")),
  E("DUALUSE", "certificates", "signed", b("Statement on dual-use items", "إقرار السلع مزدوجة الاستخدام", "Заявление о товарах двойного назначения"), b("Dual-use statement", "إقرار السلع مزدوجة الاستخدام", "Заявление о двойном назначении"),
    b("The exporter's statement on goods with civil and military uses.", "إقرار المصدّر بشأن سلع لها استخدامات مدنية وعسكرية.", "Заявление экспортера о товарах гражданского и военного назначения.")),
  E("FREESALE", "certificates", "signed", b("Certificate of free sale", "شهادة البيع الحر", "Сертификат свободной продажи"), b("Certificate of free sale", "شهادة البيع الحر", "Сертификат свободной продажи"),
    b("The product is sold freely in the country of origin.", "يُباع المنتج بحرية في بلد المنشأ.", "Продукция свободно продается в стране происхождения."),
    b("Food, cosmetics and medical devices.", "الأغذية ومستحضرات التجميل والأجهزة الطبية.", "Пищевая продукция, косметика и медицинские изделия.")),
  E("CITES", "certificates", "signed", b("CITES permit", "تصريح سايتس", "Разрешение СИТЕС"), b("CITES permit", "تصريح سايتس", "Разрешение СИТЕС"),
    b("The exporting country's permit under the Convention on International Trade in Endangered Species of Wild Fauna and Flora (CITES).", "تصريح بلد التصدير بموجب اتفاقية الاتجار الدولي بأنواع الحيوانات والنباتات البرية المهددة بالانقراض (سايتس).", "Разрешение страны-экспортера по Конвенции о международной торговле видами дикой фауны и флоры, находящимися под угрозой исчезновения (СИТЕС)."),
    b("Caviar (PAFN), and the animal species the convention lists (Veterinary Quarantine Regulation, Art. 6).", "الكافيار (الهيئة العامة للغذاء والتغذية)، وأنواع الحيوانات المدرجة في الاتفاقية (اللائحة التنفيذية للحجر البيطري، المادة 6).", "Икра и виды животных и растений, включенные в приложения к Конвенции (Росприроднадзор).")),

  // finance and insurance
  E("LC", "finance", "signed", b("Letter of credit", "الاعتماد المستندي", "Аккредитив"), b("Letter of credit", "الاعتماد", "Аккредитив"),
    b("The bank's undertaking to pay against compliant documents (UCP 600, eUCP).", "تعهد البنك بالدفع مقابل مستندات مطابقة (UCP 600 وeUCP).", "Обязательство банка платить против соответствующих документов (UCP 600, eUCP)."),
    b("When the importer pays by letter of credit: its copy, and the other documents are checked against its terms.", "عندما يدفع المستورد باعتماد مستندي: نسخته، وتُطابَق المستندات الأخرى مع شروطه.", "Когда импортер платит по аккредитиву: его копия, остальные документы проверяются на соответствие его условиям.")),
  // (the draft the seller draws on its buyer under a collection: on the file under D/A, the seller's to add under D/P)
  E("BOE", "finance", "signed", b("Bill of exchange", "الكمبيالة", "Переводной вексель"), b("Bill of exchange", "الكمبيالة", "Переводной вексель"),
    b("A transferable order to pay a sum on a date.", "أمر دفع قابل للتداول بمبلغ في تاريخ محدد.", "Передаваемый приказ уплатить сумму в определенный срок.")),
  E("PN", "finance", "title", b("Promissory note", "السند لأمر", "Простой вексель"), b("Promissory note", "السند لأمر", "Простой вексель"),
    b("A transferable promise to pay.", "تعهد بالدفع قابل للتداول.", "Передаваемое обещание уплатить."), undefined, STAGE3),
  E("GUARANTEE", "finance", "signed", b("Bank guarantee", "خطاب الضمان", "Банковская гарантия"), b("Guarantee", "خطاب الضمان", "Гарантия"),
    b("A bank's guarantee of a party's performance or payment.", "ضمان بنك لأداء طرف أو دفعه.", "Гарантия банка в обеспечение исполнения или оплаты стороной."), undefined, STAGE3),
  E("FREIGHT", "commercial", "checked", b("Freight invoice", "فاتورة الشحن", "Счет за фрахт"), b("Freight invoice", "فاتورة الشحن", "Счет за фрахт"),
    b("The forwarder's or carrier's invoice for carrying the goods to Kuwait.", "فاتورة وكيل الشحن أو الناقل عن نقل البضاعة حتى الكويت.", "Счет экспедитора или перевозчика за перевозку товаров до места ввоза."),
    b("Under EXW, FCA, FAS and FOB: customs adds the freight to the price for the value it charges duty on.", "بشروط EXW وFCA وFAS وFOB: تضيف الجمارك أجور الشحن إلى السعر في القيمة التي تُحتسب عليها الرسوم.", "При EXW, FCA, FAS и FOB: расходы на перевозку до места прибытия на таможенную территорию ЕАЭС включаются в таможенную стоимость (ст. 40 ТК ЕАЭС).")),
  E("INSCERT", "finance", "signed", b("Insurance certificate", "شهادة التأمين", "Страховой сертификат"), b("Insurance certificate", "شهادة التأمين", "Страховой сертификат"),
    b("Proof of cargo insurance for a shipment.", "إثبات تأمين البضاعة لشحنة.", "Подтверждение страхования груза по поставке."),
    b("From the seller under CIF and CIP; otherwise the buyer insures.", "من البائع بشرطي CIF وCIP، وإلا فالمشتري يؤمّن.", "От продавца при CIF и CIP; в остальных случаях страхует покупатель.")),
  E("INSPOL", "finance", "signed", b("Insurance policy", "وثيقة التأمين", "Страховой полис"), b("Insurance policy", "وثيقة التأمين", "Страховой полис"),
    b("The cargo insurance contract.", "عقد تأمين البضاعة.", "Договор страхования груза.")),
  E("CLAIM", "finance", "signed", b("Notice of claim", "إشعار المطالبة", "Уведомление о претензии"), b("Notice of claim", "إشعار المطالبة", "Уведомление о претензии"),
    b("The notice to the carrier or the insurer of a claim for loss or damage.", "الإشعار إلى الناقل أو المؤمِّن بمطالبة عن فقد أو تلف.", "Уведомление перевозчика или страховщика о претензии в связи с утратой или повреждением.")),
  E("PAYREQ", "finance", "signed", b("Request for payment", "طلب الدفع", "Запрос на оплату"), b("Payment request", "طلب الدفع", "Запрос на оплату"),
    b("The seller's request for payment under open account.", "طلب البائع الدفع بنظام الحساب المفتوح.", "Запрос продавца на оплату по открытому счету.")),
  E("REMIT", "finance", "signed", b("Remittance advice", "إشعار التحويل", "Платежное извещение"), b("Remittance advice", "إشعار التحويل", "Платежное извещение"),
    b("The payer's notice to the payee of a payment it made: which invoices, how much, and when.", "إشعار الدافع إلى المستفيد بدفعة أجراها: أي الفواتير، وكم، ومتى.", "Извещение плательщика получателю о произведенном платеже: по каким инвойсам, сколько и когда.")),
  E("SETTLE", "finance", "signed", b("Bank transfer confirmation (MT103)", "تأكيد التحويل المصرفي (MT103)", "Подтверждение банковского перевода (MT103)"), b("Transfer confirmation", "تأكيد التحويل", "Подтверждение перевода"),
    b("The bank's confirmation of a transfer it sent: its copy of the SWIFT MT103 payment message, with the reference the payee's bank receives it under.", "تأكيد البنك لتحويل أرسله: نسخته من رسالة الدفع SWIFT MT103، بالمرجع الذي يتسلّمه به بنك المستفيد.", "Подтверждение банком отправленного перевода: его копия платежного сообщения SWIFT MT103 с номером, под которым его получает банк получателя.")),
  E("BANKADV", "finance", "signed", b("Bank's request for payment", "طلب البنك السداد", "Запрос банка на оплату"), b("Request for payment", "طلب السداد", "Запрос на оплату"),
    b("The importer's bank's request, with the documents it holds for it: the amount to pay, or the draft to accept, and by when.", "طلب بنك المستورد مع المستندات المحفوظة لديه: المبلغ المطلوب سداده أو الكمبيالة المطلوب قبولها، وموعد ذلك.", "Запрос банка импортера в отношении документов, которые он держит для него: сумма к оплате или тратта к акцепту и срок."),
    b("Issued by the bank from its own system and uploaded as it is.", "يصدره البنك من نظامه ويرفعه كما هو.", "Выдается банком из своей системы и загружается как есть.")),
  E("FINLETTER", "finance", "signed", b("Bank's financing approval", "موافقة البنك على التمويل", "Решение банка о финансировании"), b("Financing approval", "موافقة التمويل", "Решение о финансировании"),
    b("The importer's bank's letter granting the financing asked on the file: under Murabaha, its agreement to buy the goods and sell them to the importer.", "خطاب بنك المستورد بمنح التمويل المطلوب في الملف: وفي المرابحة موافقته على شراء البضاعة وبيعها إلى المستورد.", "Письмо банка импортера о предоставлении финансирования, запрошенного в досье."),
    b("Uploaded by the importer where its bank doesn't work in Sila; seen only by the importer and its bank.", "يرفعه المستورد إن لم يعمل بنكه في صلة؛ ولا يراه إلا المستورد وبنكه.", "Загружается импортером, если его банк не работает в Sila; видят только импортер и его банк.")),
  E("DCA", "finance", "signed", b("Debit or credit advice", "إشعار مدين أو دائن", "Дебетовое или кредитовое авизо"), b("Debit/credit advice", "إشعار مدين/دائن", "Дебет/кредит-авизо"),
    b("A bank's or seller's advice of a charge or credit.", "إشعار البنك أو البائع بقيد مدين أو دائن.", "Авизо банка или продавца о списании или зачислении.")),

  // company papers
  E("CR", "company", "checked", b("State registration (USRLE extract)", "التسجيل الحكومي (مستخرج السجل الموحد)", "Выписка из ЕГРЮЛ (ЕГРИП)"), b("State registration", "التسجيل الحكومي", "Выписка из ЕГРЮЛ"),
    b("The company's record in the Unified State Register of Legal Entities, kept by the Federal Tax Service: its OGRN, INN and KPP, its address, and who acts for it without a power of attorney.", "قيد الشركة في السجل الحكومي الموحد للأشخاص الاعتباريين لدى مصلحة الضرائب: رقمها الأساسي ورقمها الضريبي وعنوانها ومن يمثلها دون توكيل.", "Сведения о компании в Едином государственном реестре юридических лиц (ФНС России): ОГРН, ИНН и КПП, адрес и лицо, имеющее право действовать от ее имени без доверенности (ФЗ № 129-ФЗ)."),
    b("Given once when the company registers on Sila, and kept on its account.", "يُقدَّم مرة عند تسجيل الشركة في صلة ويُحفظ في حسابها.", "Предоставляется один раз при регистрации компании в Sila и хранится в ее аккаунте.")),
  E("IL", "company", "checked", b("Import licence", "رخصة الاستيراد", "Лицензия на импорт"), b("Import licence", "رخصة الاستيراد", "Лицензия на импорт"),
    b("The Ministry of Commerce and Industry's licence to import, valid one year.", "رخصة الاستيراد من وزارة التجارة والصناعة، صالحة سنة.", "Лицензия Минпромторга России на ввоз лицензируемых товаров."),
    b("The holder must be the consignee on the transport document.", "يجب أن يكون صاحبها هو المرسل إليه في مستند النقل.", "Лицензиат должен быть грузополучателем в транспортном документе.")),
  E("SIG", "company", "signed", b("Authority to sign", "صلاحية التوقيع", "Документ о полномочиях подписанта"), b("Authority to sign", "صلاحية التوقيع", "Полномочия подписанта"),
    b("The decision appointing the company's head, who signs for it without a power of attorney, or the power of attorney of whoever else signs for it: a machine-readable one where they sign electronically.", "قرار تعيين رئيس الشركة الذي يوقّع عنها دون توكيل، أو توكيل من يوقّع عنها غيره: توكيل إلكتروني مقروء آلياً إذا وقّع إلكترونياً.", "Решение о назначении единоличного исполнительного органа, который подписывает без доверенности, либо доверенность иного подписанта: машиночитаемая доверенность (МЧД), если он подписывает электронной подписью (ФЗ № 63-ФЗ)."),
    b("The person who signs for the company in Sila.", "الشخص الذي يوقّع عن الشركة في صلة.", "Лицо, которое подписывает от имени компании в Sila.")),
  E("MANDATE", "customs", "signed", b("Broker appointment", "تفويض المخلّص الجمركي", "Назначение таможенного представителя"), b("Broker appointment", "تفويض المخلّص", "Назначение таможенного представителя"),
    b("The owner's letter of representation appointing a customs broker to clear its shipments, in force until either ends it.", "خطاب تمثيل المالك الذي يفوّض مخلّصاً جمركياً بتخليص شحناته، ساري حتى ينهيه أحدهما.", "Поручение владельца товаров таможенному представителю на таможенное оформление его поставок, действующее до прекращения любой из сторон."),
    b("Signed once in Sila in place of the paper letter; each shipment given to the broker carries a copy (GCC Common Customs Law Arts. 110–111).", "يُوقَّع مرة واحدة في صلة بدلاً من الخطاب الورقي، وتحمل كل شحنة تُسلَّم إلى المخلّص نسخة منه (قانون الجمارك الموحد لدول مجلس التعاون، المادتان 110–111).", "Подписывается один раз в Sila вместо бумажного документа; каждая переданная представителю поставка сопровождается его копией (ст. 405 ТК ЕАЭС).")),
  E("KCCI", "company", "signed", b("Chamber membership (KCCI)", "عضوية غرفة التجارة", "Членство в торгово-промышленной палате"), b("Chamber membership", "عضوية الغرفة", "Членство в ТПП"),
    b("Membership of the Kuwait Chamber of Commerce and Industry, renewed each year.", "العضوية في غرفة تجارة وصناعة الكويت، تُجدَّد كل سنة.", "Членство в торгово-промышленной палате, продлеваемое ежегодно."),
    b("The import licence rests on it.", "تقوم عليها رخصة الاستيراد.", "Не требуется для ввоза в Россию.")),
  E("CBL", "company", "checked", b("Entry in the register of customs representatives", "القيد في سجل الممثلين الجمركيين", "Свидетельство о включении в реестр таможенных представителей"), b("Register of customs representatives", "سجل الممثلين الجمركيين", "Реестр таможенных представителей"),
    b("The Federal Customs Service's entry of the company in the register of customs representatives, which lets it make customs operations for others (EAEU Customs Code, Arts. 401, 402).", "قيد مصلحة الجمارك الاتحادية للشركة في سجل الممثلين الجمركيين، الذي يجيز لها إجراء العمليات الجمركية للغير (مدونة الجمارك للاتحاد، المادتان 401 و402).", "Включение ФТС России компании в реестр таможенных представителей, дающее право совершать таможенные операции от имени и по поручению других лиц (ТК ЕАЭС, ст. 401, 402)."),
    b("Checked against the register the Federal Customs Service publishes.", "يُتحقق منه في السجل الذي تنشره مصلحة الجمارك الاتحادية.", "Проверяется по реестру, который публикует ФТС России.")),
  E("EXTRACT", "company", "signed", b("Trade-registry extract (foreign)", "مستخرج السجل التجاري (أجنبي)", "Выписка из торгового реестра (иностранная)"), b("Registry extract", "مستخرج السجل", "Выписка из реестра"),
    b("A foreign supplier's registration in its home registry.", "قيد المورد الأجنبي في سجل بلده.", "Регистрация иностранного поставщика в реестре его страны."),
    b("Verification of foreign suppliers.", "توثيق الموردين الأجانب.", "Проверка иностранных поставщиков.")),
  E("UBO", "company", "signed", b("Beneficial owners", "المستفيدون الفعليون", "Бенефициарные владельцы"), b("Beneficial owners", "المستفيدون الفعليون", "Бенефициарные владельцы"),
    b("The natural persons who own or control 25% or more of the company, or control it by other means, from its own register of beneficial owners.", "الأشخاص الطبيعيون الذين يملكون 25% أو أكثر من الشركة أو يسيطرون عليها بأي وسيلة أخرى، من سجل المستفيدين الفعليين لديها.", "Физические лица, которые владеют 25% или более компании или контролируют ее иным образом, по сведениям ее собственного реестра бенефициарных владельцев."),
    b("Given once when the company registers on Sila, and updated when an owner changes.", "يُقدَّم مرة عند تسجيل الشركة في صلة، ويُحدَّث عند تغيّر أحد المالكين.", "Предоставляются один раз при регистрации компании в Sila и обновляются при смене владельца.")),
  E("AUTH", "company", "signed", b("Authority to sign", "تفويض التوقيع", "Полномочия на подписание"), b("Authority to sign", "تفويض التوقيع", "Полномочия на подписание"),
    b("The board resolution or power of attorney by which the person who signs for the company in Sila may bind it, or a bank's list of authorised signatures.", "قرار مجلس الإدارة أو التوكيل الذي يجيز للشخص الذي يوقّع عن الشركة في صلة إلزامها، أو قائمة التواقيع المعتمدة لدى البنك.", "Решение совета директоров или доверенность (в том числе машиночитаемая доверенность), по которой лицо, подписывающее от имени компании в Sila, может ее обязывать, либо перечень уполномоченных подписей банка."),
    b("The person who signs bills of lading, endorsements and releases in Sila.", "الشخص الذي يوقّع سندات الشحن والتظهيرات والإفراجات في صلة.", "Лицо, которое подписывает коносаменты, индоссаменты и разрешения на выдачу в Sila.")),
  E("BANKLIC", "company", "checked", b("Banking licence", "الترخيص المصرفي", "Банковская лицензия"), b("Banking licence", "الترخيص المصرفي", "Банковская лицензия"),
    b("The bank's licence or registration with its banking regulator (the Central Bank of Kuwait for a bank in Kuwait).", "ترخيص البنك أو قيده لدى الجهة الرقابية المصرفية (بنك الكويت المركزي للبنوك في الكويت).", "Лицензия или регистрация банка у его банковского регулятора (Банк России для банка в России)."),
    b("Checked against the regulator's own register of banks.", "يُتحقق منه في سجل البنوك لدى الجهة الرقابية.", "Проверяется по реестру банков самого регулятора.")),
  E("KPALIC", "company", "checked", b("Ship agent registration", "قيد وكيل السفن", "Договор морского агентирования"), b("Ship agent registration", "قيد وكيل السفن", "Договор морского агентирования"),
    b("The company's entry in the register of ship agents, without which no one acts as one in Kuwait, and its approval as an agent at Kuwait's ports.", "قيد الشركة في سجل وكلاء السفن، الذي لا يزاول أحد أعمال وكالة السفن في الكويت دونه، واعتمادها وكيلاً في موانئ الكويت.", "Договор морского агентирования с судовладельцем, по которому агент действует от его имени в порту (КТМ РФ, ст. 236–237)."),
    b("Checked against the register and the Kuwait Ports Authority's list of approved agents.", "يُتحقق منه في السجل وفي قائمة الوكلاء المعتمدين لدى مؤسسة الموانئ.", "Проверяется по договору и данным администрации порта.")),
  E("AGENTAPPT", "company", "signed", b("Carrier's appointment of its agent", "تعيين الناقل لوكيله", "Назначение агента перевозчиком"), b("Agent appointment", "تعيين الوكيل", "Назначение агента"),
    b("The shipping line's letter appointing the company its agent in Kuwait: to receive and deliver its cargo and act for it there.", "خطاب الخط الملاحي بتعيين الشركة وكيلاً له في الكويت: لاستلام بضائعه وتسليمها وتمثيله فيها.", "Письмо судоходной линии о назначении компании своим агентом в России: принимать и выдавать ее грузы и действовать от ее имени."),
    b("The agent takes surrenders and issues delivery orders for this carrier only.", "يتسلم الوكيل سندات الشحن ويصدر أذون التسليم لهذا الناقل فقط.", "Агент принимает сдачу и выдает деливери-ордеры только для этого перевозчика.")),
  E("CARRIAGE", "company", "signed", b("Terms of carriage", "شروط النقل", "Условия перевозки"), b("Terms of carriage", "شروط النقل", "Условия перевозки"),
    b("The carrier's standard terms and conditions of carriage, as printed on its bills of lading.", "الشروط والأحكام القياسية للنقل لدى الناقل، كما تُطبع على سندات الشحن الصادرة عنه.", "Стандартные условия перевозки перевозчика, как напечатаны на его коносаментах."),
    b("Shown with every bill of lading the carrier issues in Sila.", "تظهر مع كل سند يصدره الناقل في صلة.", "Показываются с каждым коносаментом, который перевозчик выдает в Sila.")),
  E("BANKREF", "company", "signed", b("Bank account confirmation letter", "خطاب تأكيد الحساب المصرفي", "Письмо банка о подтверждении счета"), b("Bank account confirmation", "تأكيد الحساب المصرفي", "Подтверждение счета"),
    b("A letter from a supplier's bank: the account its invoices are paid to, in the company's name.", "خطاب من بنك المورد: الحساب الذي تُدفع إليه فواتيره، باسم الشركة.", "Письмо банка поставщика: счет на имя компании, на который оплачиваются ее инвойсы."),
    b("Verification of foreign suppliers.", "توثيق الموردين الأجانب.", "Проверка иностранных поставщиков.")),

  // customs and port
  E("DECL", "customs", "signed", b("Customs declaration", "البيان الجمركي", "Декларация на товары"), b("Declaration", "البيان", "Декларация"),
    b("The declaration filed in the customs system, with its reference numbers.", "البيان المقدّم في النظام الجمركي بأرقامه المرجعية.", "Декларация, поданная в информационную систему таможни, с ее регистрационными номерами."),
    b("Filed by the licensed broker; recorded in the file.", "يقدّمه المخلّص المرخّص ويُسجَّل في الملف.", "Подается таможенным представителем; записывается в досье.")),
  E("CHECKREP", "customs", "signed", b("Sila check report", "تقرير فحص صلة", "Отчет о проверке Sila"), b("Check report", "تقرير الفحص", "Отчет о проверке"),
    b("One page with every check on the file and the verification numbers of the documents behind it.", "صفحة واحدة بكل فحوصات الملف وأرقام التحقق للمستندات التي يستند إليها.", "Одна страница со всеми проверками по досье и номерами проверки документов, на которых они основаны."),
    b("Attached to the declaration.", "يُرفق بالبيان.", "Прилагается к декларации.")),
  E("NODISPOSE", "customs", "signed", b("Undertaking not to dispose (chemicals)", "تعهد بعدم التصرف (المواد الكيميائية)", "Обязательство не распоряжаться (химические вещества, Кувейт)"), b("Undertaking not to dispose", "تعهد بعدم التصرف", "Обязательство не распоряжаться (Кувейт)"),
    b("The importer's undertaking not to dispose of the imported chemicals and to keep them in its warehouse, at the address it gives, until the Environment Public Authority's laboratories give their results: on its letterhead, signed by its authorised signatory and stamped, with a copy of the signatory's Civil ID and of the signature authentication.", "تعهد المستورد بعدم التصرف بالمواد الكيميائية المستوردة وإبقائها في مخازنه، بالعنوان الذي يذكره، حتى ظهور نتائج الفحص في مختبرات الهيئة العامة للبيئة: على كتاب رسمي من الشركة، يوقّعه المفوض بالتوقيع ويختمه، مع صورة البطاقة المدنية للمفوض بالتوقيع وصورة من اعتماد التوقيع.", "Обязательство импортера не распоряжаться ввезенными химическими веществами до результатов лабораторий EPA (Кувейт); в России не применяется."),
    b("Attached to the customs declaration for chemicals (Customs Instruction 1/2025).", "يُرفق بالبيان الجمركي لشحنات المواد الكيميائية (التعليمات الجمركية 1/2025).", "Прилагается к декларации на химические вещества в Кувейте.")),
  E("PRE", "customs", "checked", b("Preliminary information reference", "مرجع المعلومات المسبقة", "Номер предварительной информации"), b("Preliminary information", "المعلومات المسبقة", "Предварительная информация"),
    b("The preliminary information on goods brought in by road, sent before the truck reaches the border: its registration number.", "المعلومات المسبقة عن البضائع الواردة براً، تُرسل قبل وصول الشاحنة إلى الحدود: رقم تسجيلها.", "Предварительная информация о товарах, ввозимых автомобильным транспортом, направляемая до прибытия грузовика на границу: ее регистрационный номер."),
    b("Road imports (EAEU Customs Code, Art. 11; EEC Board Decision No. 56 of 2018).", "الاستيراد البري (مدونة الجمارك للاتحاد، المادة 11؛ قرار مجلس اللجنة 56 لسنة 2018).", "Ввоз автомобильным транспортом (ТК ЕАЭС, ст. 11; Решение Коллегии ЕЭК № 56).")),
  E("RELEASE", "customs", "signed", b("Customs release", "الإفراج الجمركي", "Выпуск товаров"), b("Release", "الإفراج", "Выпуск"),
    b("Customs' release of the goods after the declaration is cleared.", "إفراج الجمارك عن البضاعة بعد إنهاء البيان.", "Выпуск товаров таможней после проверки декларации.")),
  E("DUTY", "customs", "signed", b("Duty payment receipt", "إيصال سداد الرسوم", "Подтверждение уплаты таможенных платежей"), b("Duty receipt", "إيصال الرسوم", "Подтверждение уплаты"),
    b("Proof that duty and fees were paid through the customs eServices.", "إثبات سداد الرسوم في الخدمات الإلكترونية للجمارك.", "Подтверждение уплаты пошлин и сборов через единый лицевой счет плательщика в ФТС России.")),
  E("EXPORTDECL", "customs", "signed", b("Export declaration", "بيان التصدير", "Экспортная декларация"), b("Export declaration", "بيان التصدير", "Экспортная декларация"),
    b("The exporting country's customs declaration for the goods, with its reference (an MRN in the EU). Sila compares its goods and value with the invoice.", "البيان الجمركي لبلد التصدير عن البضاعة، مع مرجعه (رقم MRN في الاتحاد الأوروبي). تقارن صلة بضاعته وقيمته بالفاتورة.", "Таможенная декларация страны экспорта на эти товары с ее номером (MRN в ЕС). Sila сравнивает ее товары и стоимость с инвойсом.")),
  E("ENTRYDECL", "customs", "signed", b("Transit declaration at the point of entry", "بيان العبور في منفذ الدخول", "Транзитная декларация в месте прибытия"), b("Transit declaration", "بيان العبور", "Транзитная декларация"),
    b("The transit declaration under which the goods move under customs seal from the customs office where they entered the Union to the customs office of destination, where they are declared (EAEU Customs Code, Arts. 142–144).", "بيان العبور الذي تنتقل بموجبه البضاعة تحت الختم الجمركي من الجمرك الذي دخلت منه الاتحاد إلى جمرك المقصد، حيث يُصرَّح عنها.", "Транзитная декларация, по которой товары перемещаются под таможенными пломбами от таможенного органа в месте прибытия в Союз до таможенного органа назначения, где их декларируют (ТК ЕАЭС, ст. 142–144).")),
  E("TIR", "customs", "signed", b("TIR carnet", "دفتر النقل البري الدولي (TIR)", "Книжка МДП"), b("TIR carnet", "دفتر TIR", "Книжка МДП"),
    b("The international transit document for road freight under customs seal.", "مستند العبور الدولي للنقل البري تحت الختم الجمركي.", "Международный транзитный документ для автомобильной перевозки под таможенными пломбами.")),
  E("ATA", "customs", "signed", b("ATA carnet", "دفتر الإدخال المؤقت (ATA)", "Карнет АТА"), b("ATA carnet", "دفتر ATA", "Карнет АТА"),
    b("Temporary duty-free admission for exhibitions, samples and equipment.", "إدخال مؤقت معفى من الرسوم للمعارض والعينات والمعدات.", "Временный беспошлинный ввоз для выставок, образцов и оборудования.")),
  E("GATE", "customs", "signed", b("Gate pass (KPA)", "تصريح البوابة (مؤسسة الموانئ)", "Пропуск на вывоз с терминала"), b("Gate pass", "تصريح البوابة", "Пропуск"),
    b("The port's permission for a truck to collect the cargo.", "إذن الميناء لشاحنة باستلام البضاعة.", "Разрешение порта на вывоз груза грузовиком."), undefined,
    b("Coming with port release and gate appointments", "قريباً مع الإفراج ومواعيد البوابات", "Появится вместе с выдачей в порту и записью на вывоз")),

  // general
  E("COVER", "general", "signed", b("Cover letter", "خطاب التغطية", "Сопроводительное письмо"), b("Cover letter", "خطاب التغطية", "Сопроводительное письмо"), b("A letter that accompanies a set of documents.", "خطاب يرافق مجموعة مستندات.", "Письмо, сопровождающее комплект документов.")),
  E("NOTE", "general", "signed", b("Note", "ملاحظة", "Примечание"), b("Note", "ملاحظة", "Примечание"), b("A short written note on the file.", "ملاحظة مكتوبة قصيرة في الملف.", "Короткая письменная заметка в досье.")),
  E("VCOPY", "general", "signed", b("Verified copy", "نسخة مصدّقة", "Заверенная копия"), b("Verified copy", "نسخة مصدّقة", "Заверенная копия"), b("A copy of a paper original, signed as true.", "نسخة من أصل ورقي موقّعة بأنها مطابقة.", "Копия бумажного оригинала, подписанная как верная.")),
  E("WARRANTY", "general", "signed", b("Warranty", "الضمان", "Гарантия качества"), b("Warranty", "الضمان", "Гарантия качества"), b("The seller's or maker's warranty for the goods.", "ضمان البائع أو الصانع للبضائع.", "Гарантия продавца или изготовителя на товары.")),
  E("CHARTER", "general", "signed", b("Charter party", "مشارطة الإيجار", "Чартер"), b("Charter party", "المشارطة", "Чартер"), b("The contract for hiring a vessel, for bulk cargo.", "عقد استئجار سفينة للبضائع السائبة.", "Договор фрахтования судна для навалочного груза.")),
  E("INTENT", "general", "signed", b("Letter of intent", "خطاب النوايا", "Письмо о намерениях"), b("Letter of intent", "خطاب النوايا", "Письмо о намерениях"), b("A statement of intent before a contract.", "إعلان نوايا قبل التعاقد.", "Заявление о намерениях до заключения договора.")),
  E("OTHER", "general", "signed", b("Other document", "مستند آخر", "Другой документ"), b("Document", "مستند", "Документ"), b("Any other document the parties need on the file.", "أي مستند آخر يحتاجه الأطراف في الملف.", "Любой другой документ, нужный сторонам в досье.")),
];

/** The role a company plays on a shipment file. */
export type FileRole = "importer" | "exporter" | "forwarder" | "broker";

/**
 * Who adds each document to a file themselves, beyond its checklist. A document no role adds here reaches the file
 * from whoever issues it: through its checklist item, a request link, or a transfer.
 */
// (a packing list the file doesn't ask, its invoice standing in for it under Customs Instruction 43/2024, is still the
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
  DECL: ["broker"], RELEASE: ["broker"], DUTY: ["broker", "importer"], GATE: ["broker"],
};

/** Documents that belong to one kind of transport. */
const FOR_MODES: Partial<Record<DocType, Mode[]>> = {
  BL: ["sea"], EBL: ["sea"], HBL: ["sea"], BIMCO: ["sea"], SWB: ["sea"], TELEX: ["sea"], MATE: ["sea"], VGM: ["sea"], LOI: ["sea"],
  ARRIVAL: ["sea"], GATE: ["sea"], AWB: ["air"], HAWB: ["air"], CMR: ["land"], PRE: ["land"], TIR: ["land"], CIM: [], MASTER: ["sea", "air"],
};

/** Documents that belong to some goods only. */
const FOR_GOODS: Partial<Record<DocType, Goods[]>> = {
  SDS: ["chemicals"], DGD: ["chemicals"], FUMIGATION: ["agri", "food"], COA: ["food", "chemicals", "medical"], FREESALE: ["food", "medical"],
  TEMP: ["food", "meat"], MASTER: ["agri"], CITES: ["agri", "food"],
  DUALUSE: ["chemicals", "radio", "regulated"],
};

/** Documents anyone on a file can add: a covering letter, a note, a verified copy of a paper original. */
export const GENERAL: DocType[] = ["COVER", "NOTE", "VCOPY", "OTHER"];
/** Kuwait's own documents (its food, health, industry and environment authorities, the Gulf G-mark, its vehicle age
 *  limit): Russia's procedure has none of them, so a company here is never offered them to add or to ask for. */
export const NOT_HERE: DocType[] = ["FOOD", "RELREQ", "KTIR", "GTEC", "CHEM", "VEHEX", "NODISPOSE"];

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
  if (t === "FREIGHT") return !sellerCarries(s.incoterm);
  if (t === "REMIT") return s.payment === "advance";
  // an indemnity to the carrier stands in for an original bill of lading that hasn't reached Kuwait by arrival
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
  return LIBRARY.filter((e) => e.handling !== "title" && !e.later && !onChecklist.has(e.type) && !GENERAL.includes(e.type) && !NOT_HERE.includes(e.type)
    && (ADDED_BY[e.type] ?? []).includes(role)
    && (!FOR_MODES[e.type] || FOR_MODES[e.type]!.includes(s.mode))
    && (!FOR_GOODS[e.type] || FOR_GOODS[e.type]!.includes(s.category))
    && inTime(e.type, s, role, now))
    .sort((a, c) => order.indexOf(a.family) - order.indexOf(c.family));
}
