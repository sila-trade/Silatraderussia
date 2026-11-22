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

const STAGE3 = b("Not carried in the shipment file yet", "لا يُحمَل في ملف الشحنة بعد");

export const LIBRARY: LibraryEntry[] = [
  // transport and title
  E("BL", "transport", "checked", b("Bill of lading", "سند الشحن"), b("B/L", "سند الشحن"),
    b("The carrier's receipt and contract of carriage for sea freight, as a scanned original.", "إيصال الناقل وعقد النقل البحري، نسخة ممسوحة من الأصل."),
    b("Required for sea imports; the import-licence holder must be named as consignee.", "مطلوبة للاستيراد البحري، ويجب أن يُذكر صاحب رخصة الاستيراد كمرسل إليه.")),
  E("EBL", "transport", "title", b("Electronic bill of lading (eBL)", "سند الشحن الإلكتروني"), b("eBL", "سند الشحن الإلكتروني"),
    b("A carrier-issued bill of lading that moves electronically: one holder at a time, endorsed and transferred, surrendered for delivery.", "سند يصدره الناقل وينتقل إلكترونياً: حامل واحد في كل مرة، يُظهَّر ويُنقل، ثم يُسلَّم إلى الناقل لاستلام البضاعة."),
    b("Surrendered to the carrier's agent in Kuwait, who issues the delivery order.", "تُسلَّم لوكيل الناقل في الكويت الذي يصدر إذن التسليم.")),
  E("HBL", "transport", "title", b("House bill of lading", "سند الشحن الفرعي"), b("House B/L", "سند الشحن الفرعي"),
    b("Issued by a forwarder or NVOCC to the shipper; paper or electronic.", "يصدرها وكيل الشحن أو الناقل غير المشغّل للسفن (NVOCC) للشاحن، ورقية أو إلكترونية."),
    b("Consolidated sea shipments through a forwarder.", "الشحنات البحرية المجمّعة عبر وكيل شحن.")),
  E("FBL", "transport", "title", b("FIATA multimodal bill of lading (FBL)", "سند الشحن متعدد الوسائط (فياتا)"), b("FIATA FBL", "سند شحن فياتا"),
    b("A negotiable forwarder's bill covering sea, road, rail and air under one document; paper or eFBL.", "سند شحن قابل للتداول يصدره وكيل الشحن، يغطي البحر والبر والسكك والجو بمستند واحد، ورقياً أو إلكترونياً."),
    b("Through transport, for example by sea to a Saudi port and on by road.", "النقل المتصل، مثل البحر إلى ميناء سعودي ثم البر.")),
  E("BIMCO", "transport", "title", b("BIMCO bill of lading (CONGENBILL)", "سند شحن بيمكو (كونجنبيل)"), b("BIMCO B/L", "سند شحن بيمكو"),
    b("The standard charter-party bill of lading for dry and liquid bulk.", "سند الشحن القياسي الصادر بموجب مشارطة الإيجار، للبضائع السائبة الجافة والسائلة."),
    b("Bulk cargo: grain, cement, steel.", "البضائع السائبة: الحبوب والإسمنت والحديد.")),
  E("SWB", "transport", "checked", b("Sea waybill", "مستند الشحن البحري غير القابل للتداول", "Морская накладная"), b("Sea waybill", "مستند الشحن البحري"),
    b("A non-negotiable receipt for sea freight; the named consignee collects without an original.", "إيصال غير قابل للتداول للشحن البحري؛ يستلم المرسل إليه المسمّى دون أصل."),
    b("Accepted as an electronic record under Kuwait's e-transactions law.", "مقبولة كسجل إلكتروني وفق قانون المعاملات الإلكترونية الكويتي.")),
  E("TELEX", "transport", "signed", b("Telex release", "الإفراج البرقي"), b("Telex release", "الإفراج البرقي"),
    b("The carrier's notice that originals were surrendered at origin, so the cargo can be released at destination.", "إشعار الناقل بتسليم الأصول في بلد الشحن ليُفرج عن البضاعة في الوصول.")),
  E("AWB", "transport", "checked", b("Air waybill", "وثيقة الشحن الجوي"), b("Air waybill", "وثيقة الشحن الجوي"),
    b("The airline's or its agent's receipt and contract for air freight, master or eAWB.", "إيصال شركة الطيران أو وكيلها وعقد الشحن الجوي، رئيسية أو إلكترونية."),
    b("Required for air imports through Kuwait International Airport.", "مطلوبة للاستيراد الجوي عبر مطار الكويت الدولي.")),
  E("HAWB", "transport", "checked", b("House air waybill", "وثيقة الشحن الجوي الفرعية"), b("House AWB", "وثيقة الشحن الجوي الفرعية"),
    b("Issued by the forwarder for each shipment inside a consolidation.", "يصدرها وكيل الشحن لكل شحنة داخل شحنة مجمّعة.")),
  E("CMR", "transport", "checked", b("Road consignment note (CMR)", "سند النقل البري (CMR)"), b("Road consignment note", "سند النقل البري"),
    b("The contract and receipt for road freight; truck plate and consignee.", "عقد وإيصال النقل البري؛ لوحة الشاحنة والمرسل إليه."),
    b("Required for land imports, for example through Nuwaiseeb.", "مطلوب للاستيراد البري، مثل منفذ النويصيب.")),
  E("CIM", "transport", "signed", b("Rail consignment note (CIM / SMGS)", "مستند النقل بالسكك الحديدية"), b("Rail consignment note", "مستند النقل بالسكك الحديدية"),
    b("The contract and receipt for rail freight.", "عقد وإيصال النقل بالسكك الحديدية."),
    b("For the GCC railway when it reaches Kuwait.", "لسكة حديد الخليج عند وصولها إلى الكويت.")),
  E("MANIFEST", "transport", "signed", b("Cargo manifest", "بيان الحمولة (المانيفست)"), b("Manifest", "بيان الحمولة"),
    b("The list of all cargo on a vessel, flight or truck, signed by the master or agent.", "قائمة كل البضائع على السفينة أو الطائرة أو الشاحنة، يوقّعها الربان أو الوكيل."),
    b("Filed by the carrier or its agent; linked to the file by its MRN.", "يقدّمه الوكيل الملاحي، ويرتبط بالملف برقم بيان الحمولة (MRN).")),
  E("ARRIVAL", "transport", "signed", b("Arrival notice", "إشعار الوصول"), b("Arrival notice", "إشعار الوصول"),
    b("The carrier's or agent's notice that the cargo has arrived, with charges due.", "إشعار الناقل أو الوكيل بوصول البضاعة والرسوم المستحقة.")),
  E("DO", "transport", "checked", b("Delivery order", "إذن التسليم", "Деливери-ордер"), b("Delivery order", "إذن التسليم", "Деливери-ордер"),
    b("The carrier's agent's order to release the cargo to the consignee.", "أمر وكيل الناقل بتسليم البضاعة للمرسل إليه."),
    b("Issued against the transport document; the declaration is made against it.", "يصدر مقابل مستند النقل، ويُقدَّم البيان على أساسه.")),
  E("WR", "transport", "title", b("Warehouse receipt", "إيصال المستودع"), b("Warehouse receipt", "إيصال المستودع"),
    b("A transferable receipt for goods held in a warehouse; can be pledged to a bank.", "إيصال قابل للتداول لبضائع في مستودع، ويمكن رهنه لدى بنك."),
    b("Bonded warehouses and free zones.", "المستودعات الجمركية والمناطق الحرة."), b("Coming when terminals and warehouses join the file", "قريباً مع انضمام المحطات والمستودعات إلى الملف")),
  E("BKRQ", "transport", "signed", b("Booking request", "طلب الحجز"), b("Booking request", "طلب الحجز"),
    b("The shipper's request for space with a carrier or forwarder.", "طلب الشاحن حجز مساحة لدى ناقل أو وكيل شحن.")),
  E("BKCF", "transport", "signed", b("Booking confirmation", "تأكيد الحجز"), b("Booking confirmation", "تأكيد الحجز"),
    b("The carrier's confirmation of space, vessel and cut-off times.", "تأكيد الناقل للمساحة والسفينة ومواعيد الإغلاق.")),
  E("SI", "transport", "signed", b("Shipping instructions", "تعليمات الشحن"), b("Shipping instructions", "تعليمات الشحن"),
    b("The shipper's details for the bill of lading: parties, cargo, marks.", "بيانات الشاحن لإصدار سند الشحن: الأطراف والبضاعة والعلامات.")),
  E("VGM", "transport", "signed", b("Verified gross mass (VGM)", "الوزن الإجمالي المتحقق منه"), b("Verified gross mass", "الوزن المتحقق"),
    b("The shipper's declaration of a packed container's weight, required before loading.", "إقرار الشاحن بوزن الحاوية المعبأة، مطلوب قبل التحميل.")),
  E("DGD", "transport", "signed", b("Dangerous goods declaration", "إقرار البضائع الخطرة"), b("DG declaration", "إقرار البضائع الخطرة"),
    b("The shipper's declaration for hazardous cargo under IMDG or IATA rules.", "إقرار الشاحن للبضائع الخطرة وفق قواعد IMDG أو IATA.")),
  E("MATE", "transport", "signed", b("Mate's receipt", "إيصال ضابط السفينة (Mate's Receipt)"), b("Mate's receipt", "إيصال ضابط السفينة"),
    b("The ship's receipt for cargo loaded, used to issue the bill of lading.", "إيصال السفينة باستلام البضاعة المحمّلة، يُصدر سند الشحن على أساسه.")),
  E("LOI", "transport", "signed", b("Letter of indemnity", "خطاب التعويض (LOI)"), b("Letter of indemnity", "خطاب التعويض"),
    b("An indemnity that lets the carrier deliver without the original bill of lading.", "تعهد بالتعويض يتيح للناقل التسليم دون سند الشحن الأصلي."),
    b("Used when originals arrive after the ship.", "يُستخدم عندما تصل الأصول بعد السفينة.")),
  E("DN", "transport", "signed", b("Delivery note", "مذكرة التسليم"), b("Delivery note", "مذكرة التسليم"),
    b("Proof that goods were handed over to the receiver.", "إثبات تسليم البضائع للمستلم.")),
  E("DMG", "transport", "signed", b("Cargo damage report", "تقرير تلف البضاعة"), b("Damage report", "تقرير التلف"),
    b("A record of damage or loss found on discharge or delivery.", "سجل بالتلف أو الفقد عند التفريغ أو التسليم.")),
  E("SURVEY", "transport", "signed", b("Survey report", "تقرير المعاينة"), b("Survey report", "تقرير المعاينة"),
    b("An independent surveyor's report on cargo condition or quantity.", "تقرير مسّاح مستقل عن حالة البضاعة أو كميتها.")),
  E("TEMP", "transport", "signed", b("Temperature records", "سجلات درجات الحرارة"), b("Temperature records", "سجلات الحرارة"),
    b("The record of the temperature the goods travelled at, from the container's or the hold's logger, for the whole journey.", "سجل درجات الحرارة التي نُقلت بها البضاعة، من جهاز التسجيل في الحاوية أو العنبر، طيلة الرحلة."),
    b("Chilled and frozen food (PAFN Resolution 6/2023, Art. 1, 18).", "الأغذية المبردة والمجمدة (قرار الهيئة العامة للغذاء والتغذية 6/2023، المادتان 1 و18).")),
  // (the seller's notice that the goods are shipped, so the buyer can insure them under FOB, CFR and CPT, Incoterms 2020
  // A10; a credit may call for a copy of it)
  E("SHIPADV", "transport", "signed", b("Shipping advice", "إشعار الشحن"), b("Shipping advice", "إشعار الشحن"),
    b("The seller's notice of shipment to the buyer or its insurer: the vessel or flight, the transport document, the date, the goods and their value.", "إشعار البائع بالشحن إلى المشتري أو مؤمّنه: السفينة أو الرحلة، ومستند النقل، والتاريخ، والبضاعة وقيمتها.")),
  E("MASTER", "transport", "signed", b("Master's report on live animals", "تقرير الربان عن الحيوانات الحية"), b("Master's report", "تقرير الربان"),
    b("The ship's master's or the aircraft captain's report on deaths among the animals on the voyage, and that they met no diseased animals and called at no infected area.", "تقرير ربان السفينة أو قائد الطائرة عن النفوق بين الحيوانات أثناء الرحلة، وأنها لم تخالط حيوانات مصابة ولم تمر بمناطق موبوءة."),
    b("Live animals by sea or air from outside the GCC (GCC Veterinary Quarantine Law, Art. 5).", "الحيوانات الحية بحراً أو جواً من خارج دول المجلس (قانون الحجر البيطري الخليجي، المادة 5).")),

  // commercial
  E("INV", "commercial", "checked", b("Commercial invoice", "الفاتورة التجارية"), b("Invoice", "الفاتورة", "Инвойс"),
    b("The seller's invoice: goods, quantities, values and terms.", "فاتورة البائع: البضائع والكميات والقيم والشروط."),
    b("Required for every import; states the goods' origin, certified by the exporter (Customs Instruction 43/2024).", "مطلوبة لكل استيراد، تذكر منشأ البضاعة ومصدّقة من المصدِّر (التعليمات الجمركية 43/2024).")),
  E("PROFORMA", "commercial", "signed", b("Proforma invoice", "الفاتورة المبدئية", "Проформа-инвойс"), b("Proforma invoice", "الفاتورة المبدئية", "Проформа-инвойс"),
    b("The seller's quotation in invoice form, before shipping.", "عرض البائع بصيغة فاتورة قبل الشحن."),
    b("Used to open letters of credit, to pay in advance and to apply for permits.", "تُستخدم لفتح الاعتمادات وللدفع المقدّم ولطلب التصاريح.")),
  E("PL", "commercial", "checked", b("Packing list", "قائمة التعبئة", "Упаковочный лист"), b("Packing list", "قائمة التعبئة", "Упаковочный лист"),
    b("Packages, marks and weights per line, matching the invoice.", "الطرود والعلامات والأوزان لكل بند، مطابقة للفاتورة."),
    b("Stamped by the exporter. Not needed where the invoice gives each line's packages and gross and net weight, but for food, an invoice shipped in parts or a credit that calls for it (Customs Instruction 43/2024).", "مختومة من المصدّر. لا تلزم إذا ذكرت الفاتورة طرود كل بند ووزنه القائم والصافي، إلا للأغذية أو لفاتورة تُشحن على أجزاء أو لاعتماد يطلبها (التعليمات الجمركية 43/2024).")),
  E("WEIGHT", "commercial", "signed", b("Weight certificate", "شهادة الوزن"), b("Weight certificate", "شهادة الوزن"),
    b("A certified weighing of the cargo.", "وزن معتمد للبضاعة."),
    b("Bulk and regulated goods.", "البضائع السائبة والخاضعة للرقابة.")),
  // (what most credits call for beside the shipping documents: the seller's own statement that it did what the credit
  // asks, a set of copies sent to the buyer, the shipping advice given; ISBP 821 A2, A28)
  E("BENCERT", "commercial", "signed", b("Beneficiary's certificate", "شهادة المستفيد"), b("Beneficiary's certificate", "شهادة المستفيد"),
    b("The seller's signed statement that it did what the credit asks: sent a set of copies to the buyer, gave the shipping advice, or another term.", "إقرار البائع الموقّع بأنه فعل ما يطلبه الاعتماد: أرسل نسخاً من المستندات إلى المشتري، أو أرسل إشعار الشحن، أو غير ذلك من شروطه.")),
  E("PO", "commercial", "signed", b("Purchase order", "أمر الشراء"), b("Purchase order", "أمر الشراء"),
    b("The buyer's order to the seller.", "طلب المشتري من البائع.")),
  E("ORSP", "commercial", "signed", b("Order response", "رد على الطلب"), b("Order response", "رد الطلب"),
    b("The seller's acceptance or change of a purchase order.", "قبول البائع لأمر الشراء أو تعديله.")),
  E("CONTRACT", "commercial", "signed", b("Sales contract", "عقد البيع"), b("Sales contract", "عقد البيع"),
    b("The contract of sale between buyer and seller.", "عقد البيع بين المشتري والبائع.")),
  E("BOM", "commercial", "signed", b("Bill of materials", "قائمة المواد"), b("Bill of materials", "قائمة المواد"),
    b("The components of a manufactured product.", "مكونات منتج مصنّع."),
    b("Industrial imports under a PAI licence.", "الواردات الصناعية برخصة الهيئة العامة للصناعة.")),

  // origin
  E("COO", "origin", "checked", b("Certificate of origin", "شهادة المنشأ"), b("Certificate of origin", "شهادة المنشأ"),
    b("Where the goods were made, issued by a chamber of commerce. The GCC and Arab (GAFTA) certificates are its forms for duty-free entry.", "بلد صنع البضائع، تصدرها غرفة تجارة. والشهادتان الخليجية والعربية صيغتاها للإعفاء من الرسوم."),
    b("The GCC or Arab certificate for duty-free entry; otherwise the invoice states the origin, certified by the exporter, and one is needed only where it doesn't, or where an agency, a credit or a party asks for one (Customs Instruction 43/2024).", "الشهادة الخليجية أو العربية للإعفاء من الرسوم؛ وفي غير ذلك تذكر الفاتورة المنشأ مصدّقاً من المصدِّر، ولا تلزم الشهادة إلا إذا لم تذكره، أو إذا طلبتها جهة رقابية أو اعتماد أو أحد الأطراف (التعليمات الجمركية 43/2024).")),

  // certificates, permits and approvals
  E("HEALTH", "certificates", "signed", b("Health certificate", "الشهادة الصحية", "Санитарный сертификат"), b("Health certificate", "الشهادة الصحية", "Санитарный сертификат"),
    b("The exporting country's authority certifies the food is fit to eat.", "تشهد الجهة المختصة في بلد التصدير بصلاحية الغذاء للاستهلاك."),
    b("Food and meat (PAFN).", "الأغذية واللحوم (الهيئة العامة للغذاء والتغذية).")),
  E("PHYTO", "certificates", "signed", b("Phytosanitary certificate", "شهادة الصحة النباتية"), b("Phytosanitary certificate", "شهادة الصحة النباتية"),
    b("Plants and plant products are free of pests.", "خلو النباتات ومنتجاتها من الآفات."),
    b("Plants, seeds and produce (PAAF).", "النباتات والبذور والمنتجات الزراعية (الهيئة العامة للزراعة).")),
  E("VET", "certificates", "signed", b("Veterinary certificate", "الشهادة البيطرية"), b("Veterinary certificate", "الشهادة البيطرية"),
    b("Animal products and live animals meet health rules.", "مطابقة المنتجات الحيوانية والحيوانات الحية للاشتراطات الصحية."),
    b("Meat, dairy and live animals (PAAF).", "اللحوم والألبان والحيوانات الحية (الهيئة العامة للزراعة).")),
  E("HALAL", "certificates", "signed", b("Halal certificate", "شهادة الحلال", "Сертификат халяль"), b("Halal certificate", "شهادة الحلال", "Сертификат халяль"),
    b("Slaughter and processing meet halal requirements, from an approved body.", "مطابقة الذبح والتصنيع لاشتراطات الحلال من جهة معتمدة."),
    b("Meat and poultry (PAFN halal guide).", "اللحوم والدواجن (دليل الحلال للهيئة العامة للغذاء).")),
  E("FOOD", "certificates", "signed", b("Food release (PAFN)", "إفراج الغذاء (الهيئة العامة للغذاء والتغذية)"), b("Food release", "إفراج الغذاء"),
    b("The Public Authority for Food and Nutrition's release of a food consignment.", "إفراج الهيئة العامة للغذاء والتغذية عن الإرسالية الغذائية."),
    b("Every food import.", "جميع واردات الأغذية.")),
  E("PAAF", "certificates", "signed", b("Import permit (PAAF)", "إذن استيراد (الهيئة العامة للزراعة)"), b("Import permit", "إذن الاستيراد"),
    b("The Public Authority for Agriculture Affairs and Fish Resources' import permit: the goods, their quantity and the country they come from; for plants and animals, the conditions the exporting country's certificate must meet.", "إذن الاستيراد من الهيئة العامة لشؤون الزراعة والثروة السمكية: البضاعة وكميتها وبلد مصدرها، وللنباتات والحيوانات الشروط التي يجب أن تستوفيها شهادة بلد التصدير."),
    b("Plants, animals, fish and their products, and pesticides, before they ship.", "النباتات والحيوانات والأسماك ومنتجاتها، والمبيدات، قبل شحنها.")),
  E("MOH", "certificates", "signed", b("Medical clearance (Ministry of Health)", "تخليص طبي (وزارة الصحة)"), b("MOH clearance", "تخليص الصحة"),
    b("The Ministry of Health's clearance for medicines and medical devices.", "تخليص وزارة الصحة للأدوية والأجهزة الطبية."),
    b("Medical products.", "المنتجات الطبية.")),
  E("RELREQ", "certificates", "signed", b("Release request letter (Ministry of Health)", "كتاب طلب الإفراج (وزارة الصحة)"), b("Release request", "طلب الإفراج"),
    b("The local agent's or distributor's letter to the Ministry of Health asking it to release the products, undertaking not to sell or circulate them until it permits their circulation.", "كتاب الوكيل أو الموزع المحلي إلى وزارة الصحة بطلب الإفراج عن المنتجات، مع التعهد بعدم بيعها أو تداولها لحين التصريح بتداولها."),
    b("Medicines, medical devices, health and cosmetic products.", "الأدوية والأجهزة الطبية والمستحضرات الصحية ومستحضرات التجميل.")),
  E("KTIR", "certificates", "signed", b("Technical inspection report (KUCAS)", "تقرير الفحص الفني (KUCAS)"), b("Inspection report", "تقرير الفحص"),
    b("A PAI-approved inspection body's report that the shipment conforms: the product tested and registered, then the shipment inspected before it leaves.", "تقرير جهة فحص معتمدة من الهيئة العامة للصناعة بمطابقة الشحنة: اختبار المنتج وتسجيله، ثم فحص الشحنة قبل مغادرتها."),
    b("Regulated goods; without it, PAI inspects and samples the goods at the Kuwaiti port.", "السلع الخاضعة للمطابقة؛ ومن دونه تفحص هيئة الصناعة البضاعة وتأخذ عينات في الميناء الكويتي.")),
  E("GTEC", "certificates", "signed", b("Gulf type-examination certificate (G-mark)", "شهادة فحص النوع الخليجية (علامة G)"), b("G-mark certificate", "شهادة علامة G", "Сертификат знака G"),
    b("A GSO notified body's certificate that the models meet the Gulf low-voltage regulation. Registered on GSO's tracking system: its QR code shows whether it is active.", "شهادة من جهة مُخطَرة لدى هيئة التقييس الخليجية بمطابقة الطرازات للائحة الخليجية للأجهزة منخفضة الجهد، مسجّلة في نظام التتبع لدى الهيئة ويُظهر رمز QR سريانها."),
    b("Appliances on the regulation's List 2: fans, refrigerators and freezers, washing machines and dryers, kitchen appliances, heaters, ovens, water heaters, irons, plugs and chargers, air conditioners.", "الأجهزة في القائمة 2 من اللائحة: المراوح والثلاجات والمجمدات والغسالات والمجففات والأجهزة المطبخية والسخانات والأفران وسخانات المياه والمكاوي والقوابس والشواحن والمكيفات.")),
  E("COC", "certificates", "signed", b("Certificate of conformity (KUCAS)", "شهادة المطابقة (KUCAS)"), b("Certificate of conformity", "شهادة المطابقة"),
    b("The Public Authority for Industry's certificate that releases regulated goods at the point of entry, issued on the technical inspection report.", "شهادة الهيئة العامة للصناعة التي تُفرج عن السلع الخاضعة في الميناء، وتصدر بناءً على تقرير الفحص الفني."),
    b("Electrical goods, tyres, toys, building materials.", "الأجهزة الكهربائية والإطارات والألعاب ومواد البناء.")),
  E("TYPE", "certificates", "signed", b("Type approval (CITRA)", "اعتماد النوع (هيئة الاتصالات)"), b("Type approval", "اعتماد النوع", "Одобрение типа"),
    b("CITRA's approval for radio and telecom equipment.", "اعتماد هيئة الاتصالات للأجهزة اللاسلكية والاتصالات."),
    b("Phones, routers, radio equipment.", "الهواتف وأجهزة التوجيه والأجهزة اللاسلكية.")),
  E("DOCONF", "certificates", "signed", b("Declaration of conformity and test reports", "إعلان المطابقة وتقارير الفحص"), b("Declaration of conformity", "إعلان المطابقة"),
    b("The manufacturer's declaration that the equipment meets its standards (ISO/IEC 17050-1), with the proof behind it: the EU declaration for CE-marked equipment, an accredited laboratory's test reports, or a recognised certification body's certificate.", "إقرار المصنّع بمطابقة الجهاز لمعاييره (ISO/IEC 17050-1)، مع ما يثبته: إعلان الاتحاد الأوروبي للأجهزة التي تحمل علامة CE، أو تقارير فحص من مختبر معتمد، أو شهادة من جهة اعتماد معترف بها."),
    b("Radio and telecom equipment, for CITRA's type approval.", "الأجهزة اللاسلكية وأجهزة الاتصالات، لاعتماد النوع من هيئة الاتصالات.")),
  E("CHEM", "certificates", "signed", b("Import approval (EPA)", "موافقة استيراد (الهيئة العامة للبيئة)"), b("EPA approval", "موافقة البيئة"),
    b("The Environment Public Authority's approval to import chemicals, ozone-depleting substances and the devices that contain them, or wastes.", "موافقة الهيئة العامة للبيئة على استيراد المواد الكيميائية، أو المواد المستنفدة للأوزون والأجهزة المحتوية عليها، أو النفايات."),
    b("Goods Kuwait's tariff lists under the Environment Public Authority (Environment Protection Law 42/2014, Arts. 21, 23, 58, 59).", "البضائع المدرجة في التعرفة الكويتية تحت الهيئة العامة للبيئة (قانون حماية البيئة 42/2014، المواد 21 و23 و58 و59).")),
  E("AGENCY", "certificates", "signed", b("Approval from another agency", "موافقة جهة حكومية أخرى"), b("Agency approval", "موافقة جهة"),
    b("The approval, licence or permit Kuwait's tariff or law requires from another agency before the goods are imported, such as the Ministry of Interior's licence for weapons or the Civil Aviation Authority's permit for drones.", "الموافقة أو الترخيص أو التصريح الذي تشترطه التعرفة الكويتية أو القانون من جهة أخرى قبل استيراد البضاعة، مثل ترخيص وزارة الداخلية للأسلحة أو تصريح الطيران المدني للطائرات بدون طيار."),
    b("Whatever agency the tariff names for the goods.", "أي جهة تذكرها التعرفة للبضاعة.")),
  E("VEHEX", "certificates", "signed", b("Exemption from the vehicle age limit (Ministry of Commerce and Industry)", "استثناء من حد عمر المركبة (وزارة التجارة والصناعة)"), b("Vehicle age exemption", "استثناء عمر المركبة"),
    b("The Ministry of Commerce and Industry's decision letting in a vehicle more than ten years past its year of manufacture: for the public interest, or for the vehicles the resolution exempts (owned abroad by Kuwaiti students and employees, equipped for people with disabilities, brought back after registration in Kuwait, of diplomats, historic and rare).", "قرار وزارة التجارة والصناعة بإدخال مركبة مضى على سنة صنعها أكثر من عشر سنوات: للمصلحة العامة، أو للمركبات التي يستثنيها القرار (المملوكة في الخارج للطلبة والموظفين الكويتيين، والمجهزة لذوي الإعاقة، والمعادة بعد تسجيلها في الكويت، ومركبات الدبلوماسيين، والتاريخية والنادرة)."),
    b("Vehicles past the age limit of Ministerial Resolution 59/2010.", "المركبات التي تجاوزت حد العمر في القرار الوزاري 59/2010.")),
  E("SDS", "certificates", "signed", b("Safety data sheet (SDS)", "صحيفة بيانات السلامة"), b("Safety data sheet", "بيانات السلامة"),
    b("Hazards, handling and emergency measures for a substance.", "مخاطر المادة وطرق التعامل وإجراءات الطوارئ."),
    b("Chemicals and dangerous goods.", "المواد الكيميائية والبضائع الخطرة.")),
  E("COA", "certificates", "signed", b("Certificate of analysis", "شهادة التحليل"), b("Certificate of analysis", "شهادة التحليل"),
    b("Laboratory results for a batch.", "نتائج المختبر لدفعة من المنتج."),
    b("Ground red pepper, medicines and medical devices; for other goods, when a buyer, bank or agency asks for it.", "الفلفل الأحمر المطحون والأدوية والأجهزة الطبية، ولغيرها عندما يطلبها مشترٍ أو بنك أو جهة.")),
  E("FUMIGATION", "certificates", "signed", b("Fumigation certificate", "شهادة التبخير"), b("Fumigation certificate", "شهادة التبخير"),
    b("Treatment of wood packaging or cargo against pests (ISPM 15).", "معالجة التغليف الخشبي أو البضاعة ضد الآفات (ISPM 15)."),
    b("Wooden pallets and crates, grains.", "المنصات والصناديق الخشبية والحبوب.")),
  E("INSPECTION", "certificates", "signed", b("Inspection certificate", "شهادة الفحص"), b("Inspection certificate", "شهادة الفحص"),
    b("A pre-shipment inspection of quality, quantity or conformity.", "فحص ما قبل الشحن للجودة أو الكمية أو المطابقة.")),
  E("DUALUSE", "certificates", "signed", b("Statement on dual-use items", "إقرار السلع مزدوجة الاستخدام"), b("Dual-use statement", "إقرار السلع مزدوجة الاستخدام"),
    b("The exporter's statement on goods with civil and military uses.", "إقرار المصدّر بشأن سلع لها استخدامات مدنية وعسكرية.")),
  E("FREESALE", "certificates", "signed", b("Certificate of free sale", "شهادة البيع الحر"), b("Certificate of free sale", "شهادة البيع الحر"),
    b("The product is sold freely in the country of origin.", "يُباع المنتج بحرية في بلد المنشأ."),
    b("Food, cosmetics and medical devices.", "الأغذية ومستحضرات التجميل والأجهزة الطبية.")),
  E("CITES", "certificates", "signed", b("CITES permit", "تصريح سايتس"), b("CITES permit", "تصريح سايتس"),
    b("The exporting country's permit under the Convention on International Trade in Endangered Species of Wild Fauna and Flora (CITES).", "تصريح بلد التصدير بموجب اتفاقية الاتجار الدولي بأنواع الحيوانات والنباتات البرية المهددة بالانقراض (سايتس)."),
    b("Caviar (PAFN), and the animal species the convention lists (Veterinary Quarantine Regulation, Art. 6).", "الكافيار (الهيئة العامة للغذاء والتغذية)، وأنواع الحيوانات المدرجة في الاتفاقية (اللائحة التنفيذية للحجر البيطري، المادة 6).")),

  // finance and insurance
  E("LC", "finance", "signed", b("Letter of credit", "الاعتماد المستندي"), b("Letter of credit", "الاعتماد"),
    b("The bank's undertaking to pay against compliant documents (UCP 600, eUCP).", "تعهد البنك بالدفع مقابل مستندات مطابقة (UCP 600 وeUCP)."),
    b("When the importer pays by letter of credit: its copy, and the other documents are checked against its terms.", "عندما يدفع المستورد باعتماد مستندي: نسخته، وتُطابَق المستندات الأخرى مع شروطه.")),
  // (the draft the seller draws on its buyer under a collection: on the file under D/A, the seller's to add under D/P)
  E("BOE", "finance", "signed", b("Bill of exchange", "الكمبيالة"), b("Bill of exchange", "الكمبيالة"),
    b("A transferable order to pay a sum on a date.", "أمر دفع قابل للتداول بمبلغ في تاريخ محدد.")),
  E("PN", "finance", "title", b("Promissory note", "السند لأمر"), b("Promissory note", "السند لأمر"),
    b("A transferable promise to pay.", "تعهد بالدفع قابل للتداول."), undefined, STAGE3),
  E("GUARANTEE", "finance", "signed", b("Bank guarantee", "خطاب الضمان"), b("Guarantee", "خطاب الضمان"),
    b("A bank's guarantee of a party's performance or payment.", "ضمان بنك لأداء طرف أو دفعه."), undefined, STAGE3),
  E("FREIGHT", "commercial", "checked", b("Freight invoice", "فاتورة الشحن"), b("Freight invoice", "فاتورة الشحن"),
    b("The forwarder's or carrier's invoice for carrying the goods to Kuwait.", "فاتورة وكيل الشحن أو الناقل عن نقل البضاعة حتى الكويت."),
    b("Under EXW, FCA, FAS and FOB: customs adds the freight to the price for the value it charges duty on.", "بشروط EXW وFCA وFAS وFOB: تضيف الجمارك أجور الشحن إلى السعر في القيمة التي تُحتسب عليها الرسوم.")),
  E("INSCERT", "finance", "signed", b("Insurance certificate", "شهادة التأمين"), b("Insurance certificate", "شهادة التأمين"),
    b("Proof of cargo insurance for a shipment.", "إثبات تأمين البضاعة لشحنة."),
    b("From the seller under CIF and CIP; otherwise the buyer insures.", "من البائع بشرطي CIF وCIP، وإلا فالمشتري يؤمّن.")),
  E("INSPOL", "finance", "signed", b("Insurance policy", "وثيقة التأمين"), b("Insurance policy", "وثيقة التأمين"),
    b("The cargo insurance contract.", "عقد تأمين البضاعة.")),
  E("CLAIM", "finance", "signed", b("Notice of claim", "إشعار المطالبة"), b("Notice of claim", "إشعار المطالبة"),
    b("The notice to the carrier or the insurer of a claim for loss or damage.", "الإشعار إلى الناقل أو المؤمِّن بمطالبة عن فقد أو تلف.")),
  E("PAYREQ", "finance", "signed", b("Request for payment", "طلب الدفع"), b("Payment request", "طلب الدفع"),
    b("The seller's request for payment under open account.", "طلب البائع الدفع بنظام الحساب المفتوح.")),
  E("REMIT", "finance", "signed", b("Remittance advice", "إشعار التحويل"), b("Remittance advice", "إشعار التحويل"),
    b("The payer's notice to the payee of a payment it made: which invoices, how much, and when.", "إشعار الدافع إلى المستفيد بدفعة أجراها: أي الفواتير، وكم، ومتى.")),
  E("SETTLE", "finance", "signed", b("Bank transfer confirmation (MT103)", "تأكيد التحويل المصرفي (MT103)"), b("Transfer confirmation", "تأكيد التحويل"),
    b("The bank's confirmation of a transfer it sent: its copy of the SWIFT MT103 payment message, with the reference the payee's bank receives it under.", "تأكيد البنك لتحويل أرسله: نسخته من رسالة الدفع SWIFT MT103، بالمرجع الذي يتسلّمه به بنك المستفيد.")),
  E("BANKADV", "finance", "signed", b("Bank's request for payment", "طلب البنك السداد"), b("Request for payment", "طلب السداد"),
    b("The importer's bank's request, with the documents it holds for it: the amount to pay, or the draft to accept, and by when.", "طلب بنك المستورد مع المستندات المحفوظة لديه: المبلغ المطلوب سداده أو الكمبيالة المطلوب قبولها، وموعد ذلك."),
    b("Issued by the bank from its own system and uploaded as it is.", "يصدره البنك من نظامه ويرفعه كما هو.")),
  E("FINLETTER", "finance", "signed", b("Bank's financing approval", "موافقة البنك على التمويل"), b("Financing approval", "موافقة التمويل"),
    b("The importer's bank's letter granting the financing asked on the file: under Murabaha, its agreement to buy the goods and sell them to the importer.", "خطاب بنك المستورد بمنح التمويل المطلوب في الملف: وفي المرابحة موافقته على شراء البضاعة وبيعها إلى المستورد."),
    b("Uploaded by the importer where its bank doesn't work in Sila; seen only by the importer and its bank.", "يرفعه المستورد إن لم يعمل بنكه في صلة؛ ولا يراه إلا المستورد وبنكه.")),
  E("DCA", "finance", "signed", b("Debit or credit advice", "إشعار مدين أو دائن"), b("Debit/credit advice", "إشعار مدين/دائن"),
    b("A bank's or seller's advice of a charge or credit.", "إشعار البنك أو البائع بقيد مدين أو دائن.")),

  // company papers
  E("CR", "company", "checked", b("Commercial registration", "السجل التجاري", "Государственная регистрация"), b("Commercial registration", "السجل التجاري", "Государственная регистрация"),
    b("The company's registration with the Ministry of Commerce and Industry.", "قيد الشركة لدى وزارة التجارة والصناعة."),
    b("Given once when the company registers on Sila, and kept on its account.", "يُقدَّم مرة عند تسجيل الشركة في صلة ويُحفظ في حسابها.")),
  E("IL", "company", "checked", b("Import licence", "رخصة الاستيراد", "Лицензия на импорт"), b("Import licence", "رخصة الاستيراد", "Лицензия на импорт"),
    b("The Ministry of Commerce and Industry's licence to import, valid one year.", "رخصة الاستيراد من وزارة التجارة والصناعة، صالحة سنة."),
    b("The holder must be the consignee on the transport document.", "يجب أن يكون صاحبها هو المرسل إليه في مستند النقل.")),
  E("SIG", "company", "signed", b("Signature authentication", "اعتماد التوقيع"), b("Signature authentication", "اعتماد التوقيع"),
    b("The authentication of the company's authorised signatories by the Public Authority for Manpower or the Ministry of Social Affairs (Minister of Commerce and Industry's decision of 4 February 2024, in place of the Chamber's).", "اعتماد توقيع المفوضين بالتوقيع عن الشركة من الهيئة العامة للقوى العاملة أو وزارة الشؤون الاجتماعية (قرار وزير التجارة والصناعة بتاريخ 4 فبراير 2024، بدلاً من اعتماد غرفة التجارة)."),
    b("The person who signs for the company in Sila.", "الشخص الذي يوقّع عن الشركة في صلة.")),
  E("MANDATE", "customs", "signed", b("Broker appointment", "تفويض المخلّص الجمركي"), b("Broker appointment", "تفويض المخلّص"),
    b("The owner's letter of representation appointing a customs broker to clear its shipments, in force until either ends it.", "خطاب تمثيل المالك الذي يفوّض مخلّصاً جمركياً بتخليص شحناته، ساري حتى ينهيه أحدهما."),
    b("Signed once in Sila in place of the paper letter; each shipment given to the broker carries a copy (GCC Common Customs Law Arts. 110–111).", "يُوقَّع مرة واحدة في صلة بدلاً من الخطاب الورقي، وتحمل كل شحنة تُسلَّم إلى المخلّص نسخة منه (قانون الجمارك الموحد لدول مجلس التعاون، المادتان 110–111).")),
  E("KCCI", "company", "signed", b("Chamber membership (KCCI)", "عضوية غرفة التجارة"), b("Chamber membership", "عضوية الغرفة"),
    b("Membership of the Kuwait Chamber of Commerce and Industry, renewed each year.", "العضوية في غرفة تجارة وصناعة الكويت، تُجدَّد كل سنة."),
    b("The import licence rests on it.", "تقوم عليها رخصة الاستيراد.")),
  E("CBL", "company", "checked", b("Customs broker licence", "رخصة التخليص الجمركي", "Лицензия таможенного брокера"), b("Broker licence", "رخصة التخليص"),
    b("The General Administration of Customs' licence to clear goods for others, renewed each year.", "ترخيص Federal Customs Service of Russia بتخليص البضائع للغير، يُجدَّد كل سنة."),
    b("Each licensed broker in the office is checked with customs too.", "ويُتحقق لدى الجمارك من كل مخلّص مرخّص في المكتب.")),
  E("EXTRACT", "company", "signed", b("Trade-registry extract (foreign)", "مستخرج السجل التجاري (أجنبي)"), b("Registry extract", "مستخرج السجل"),
    b("A foreign supplier's registration in its home registry.", "قيد المورد الأجنبي في سجل بلده."),
    b("Verification of foreign suppliers.", "توثيق الموردين الأجانب.")),
  E("UBO", "company", "signed", b("Beneficial owners", "المستفيدون الفعليون"), b("Beneficial owners", "المستفيدون الفعليون"),
    b("The natural persons who own or control 25% or more of the company, or control it by other means, from its own register of beneficial owners.", "الأشخاص الطبيعيون الذين يملكون 25% أو أكثر من الشركة أو يسيطرون عليها بأي وسيلة أخرى، من سجل المستفيدين الفعليين لديها."),
    b("Given once when the company registers on Sila, and updated when an owner changes.", "يُقدَّم مرة عند تسجيل الشركة في صلة، ويُحدَّث عند تغيّر أحد المالكين.")),
  E("AUTH", "company", "signed", b("Authority to sign", "تفويض التوقيع"), b("Authority to sign", "تفويض التوقيع"),
    b("The board resolution or power of attorney by which the person who signs for the company in Sila may bind it, or a bank's list of authorised signatures.", "قرار مجلس الإدارة أو التوكيل الذي يجيز للشخص الذي يوقّع عن الشركة في صلة إلزامها، أو قائمة التواقيع المعتمدة لدى البنك."),
    b("The person who signs bills of lading, endorsements and releases in Sila.", "الشخص الذي يوقّع سندات الشحن والتظهيرات والإفراجات في صلة.")),
  E("BANKLIC", "company", "checked", b("Banking licence", "الترخيص المصرفي"), b("Banking licence", "الترخيص المصرفي"),
    b("The bank's licence or registration with its banking regulator (the Central Bank of Kuwait for a bank in Kuwait).", "ترخيص البنك أو قيده لدى الجهة الرقابية المصرفية (بنك الكويت المركزي للبنوك في الكويت)."),
    b("Checked against the regulator's own register of banks.", "يُتحقق منه في سجل البنوك لدى الجهة الرقابية.")),
  E("KPALIC", "company", "checked", b("Ship agent registration", "قيد وكيل السفن"), b("Ship agent registration", "قيد وكيل السفن"),
    b("The company's entry in the register of ship agents, without which no one acts as one in Kuwait, and its approval as an agent at Kuwait's ports.", "قيد الشركة في سجل وكلاء السفن، الذي لا يزاول أحد أعمال وكالة السفن في الكويت دونه، واعتمادها وكيلاً في موانئ الكويت."),
    b("Checked against the register and the Kuwait Ports Authority's list of approved agents.", "يُتحقق منه في السجل وفي قائمة الوكلاء المعتمدين لدى مؤسسة الموانئ.")),
  E("AGENTAPPT", "company", "signed", b("Carrier's appointment of its agent", "تعيين الناقل لوكيله"), b("Agent appointment", "تعيين الوكيل"),
    b("The shipping line's letter appointing the company its agent in Kuwait: to receive and deliver its cargo and act for it there.", "خطاب الخط الملاحي بتعيين الشركة وكيلاً له في الكويت: لاستلام بضائعه وتسليمها وتمثيله فيها."),
    b("The agent takes surrenders and issues delivery orders for this carrier only.", "يتسلم الوكيل سندات الشحن ويصدر أذون التسليم لهذا الناقل فقط.")),
  E("CARRIAGE", "company", "signed", b("Terms of carriage", "شروط النقل"), b("Terms of carriage", "شروط النقل"),
    b("The carrier's standard terms and conditions of carriage, as printed on its bills of lading.", "الشروط والأحكام القياسية للنقل لدى الناقل، كما تُطبع على سندات الشحن الصادرة عنه."),
    b("Shown with every bill of lading the carrier issues in Sila.", "تظهر مع كل سند يصدره الناقل في صلة.")),
  E("BANKREF", "company", "signed", b("Bank account confirmation letter", "خطاب تأكيد الحساب المصرفي"), b("Bank account confirmation", "تأكيد الحساب المصرفي"),
    b("A letter from a supplier's bank: the account its invoices are paid to, in the company's name.", "خطاب من بنك المورد: الحساب الذي تُدفع إليه فواتيره، باسم الشركة."),
    b("Verification of foreign suppliers.", "توثيق الموردين الأجانب.")),

  // customs and port
  E("DECL", "customs", "signed", b("Customs declaration", "البيان الجمركي"), b("Declaration", "البيان", "Декларация"),
    b("The declaration filed in the customs system, with its reference numbers.", "البيان المقدّم في النظام الجمركي بأرقامه المرجعية."),
    b("Filed by the licensed broker; recorded in the file.", "يقدّمه المخلّص المرخّص ويُسجَّل في الملف.")),
  E("CHECKREP", "customs", "signed", b("Sila check report", "تقرير فحص صلة"), b("Check report", "تقرير الفحص"),
    b("One page with every check on the file and the verification numbers of the documents behind it.", "صفحة واحدة بكل فحوصات الملف وأرقام التحقق للمستندات التي يستند إليها."),
    b("Attached to the declaration.", "يُرفق بالبيان.")),
  E("NODISPOSE", "customs", "signed", b("Undertaking not to dispose (chemicals)", "تعهد بعدم التصرف (المواد الكيميائية)"), b("Undertaking not to dispose", "تعهد بعدم التصرف"),
    b("The importer's undertaking not to dispose of the imported chemicals and to keep them in its warehouse, at the address it gives, until the Environment Public Authority's laboratories give their results: on its letterhead, signed by its authorised signatory and stamped, with a copy of the signatory's Civil ID and of the signature authentication.", "تعهد المستورد بعدم التصرف بالمواد الكيميائية المستوردة وإبقائها في مخازنه، بالعنوان الذي يذكره، حتى ظهور نتائج الفحص في مختبرات الهيئة العامة للبيئة: على كتاب رسمي من الشركة، يوقّعه المفوض بالتوقيع ويختمه، مع صورة البطاقة المدنية للمفوض بالتوقيع وصورة من اعتماد التوقيع."),
    b("Attached to the customs declaration for chemicals (Customs Instruction 1/2025).", "يُرفق بالبيان الجمركي لشحنات المواد الكيميائية (التعليمات الجمركية 1/2025).")),
  E("PRE", "customs", "checked", b("Land pre-clearance reference", "مرجع التخليص المسبق البري"), b("Pre-clearance", "التخليص المسبق"),
    b("The pre-arrival filing for trucks, cancelled if the goods don't arrive within 30 days.", "التقديم المسبق للشاحنات، يُلغى إن لم تصل البضاعة خلال 30 يوماً."),
    b("Land imports (Customs Instruction 24/2026).", "الاستيراد البري (التعليمات الجمركية رقم 24 لسنة 2026).")),
  E("RELEASE", "customs", "signed", b("Customs release", "الإفراج الجمركي"), b("Release", "الإفراج", "Открытие документа"),
    b("Customs' release of the goods after the declaration is cleared.", "إفراج الجمارك عن البضاعة بعد إنهاء البيان.")),
  E("DUTY", "customs", "signed", b("Duty payment receipt", "إيصال سداد الرسوم"), b("Duty receipt", "إيصال الرسوم"),
    b("Proof that duty and fees were paid through the customs eServices.", "إثبات سداد الرسوم في الخدمات الإلكترونية للجمارك.")),
  E("EXPORTDECL", "customs", "signed", b("Export declaration", "بيان التصدير"), b("Export declaration", "بيان التصدير"),
    b("The exporting country's customs declaration for the goods, with its reference (an MRN in the EU). Sila compares its goods and value with the invoice.", "البيان الجمركي لبلد التصدير عن البضاعة، مع مرجعه (رقم MRN في الاتحاد الأوروبي). تقارن صلة بضاعته وقيمته بالفاتورة.")),
  E("ENTRYDECL", "customs", "signed", b("Customs declaration at the first point of entry", "البيان الجمركي في منفذ الدخول الأول"), b("First entry declaration", "بيان منفذ الدخول الأول"),
    b("The customs declaration of the GCC port the foreign goods first entered, whose copy travels with them under seal: where it shows the duty paid there, Kuwait doesn't charge it again (GCC customs union).", "البيان الجمركي للمنفذ الخليجي الذي دخلت منه البضاعة الأجنبية أولاً، وترافقها نسخة منه تحت الختم: إذا أثبت سداد الرسوم هناك، لا تُحصّل مرة أخرى في الكويت (الاتحاد الجمركي الخليجي).")),
  E("TIR", "customs", "signed", b("TIR carnet", "دفتر النقل البري الدولي (TIR)"), b("TIR carnet", "دفتر TIR"),
    b("The international transit document for road freight under customs seal.", "مستند العبور الدولي للنقل البري تحت الختم الجمركي.")),
  E("ATA", "customs", "signed", b("ATA carnet", "دفتر الإدخال المؤقت (ATA)"), b("ATA carnet", "دفتر ATA"),
    b("Temporary duty-free admission for exhibitions, samples and equipment.", "إدخال مؤقت معفى من الرسوم للمعارض والعينات والمعدات.")),
  E("GATE", "customs", "signed", b("Gate pass (KPA)", "تصريح البوابة (مؤسسة الموانئ)"), b("Gate pass", "تصريح البوابة"),
    b("The port's permission for a truck to collect the cargo.", "إذن الميناء لشاحنة باستلام البضاعة."), undefined,
    b("Coming with port release and gate appointments", "قريباً مع الإفراج ومواعيد البوابات")),

  // general
  E("COVER", "general", "signed", b("Cover letter", "خطاب التغطية"), b("Cover letter", "خطاب التغطية"), b("A letter that accompanies a set of documents.", "خطاب يرافق مجموعة مستندات.")),
  E("NOTE", "general", "signed", b("Note", "ملاحظة", "Примечание"), b("Note", "ملاحظة", "Примечание"), b("A short written note on the file.", "ملاحظة مكتوبة قصيرة في الملف.")),
  E("VCOPY", "general", "signed", b("Verified copy", "نسخة مصدّقة"), b("Verified copy", "نسخة مصدّقة"), b("A copy of a paper original, signed as true.", "نسخة من أصل ورقي موقّعة بأنها مطابقة.")),
  E("WARRANTY", "general", "signed", b("Warranty", "الضمان"), b("Warranty", "الضمان"), b("The seller's or maker's warranty for the goods.", "ضمان البائع أو الصانع للبضائع.")),
  E("CHARTER", "general", "signed", b("Charter party", "مشارطة الإيجار", "Чартер"), b("Charter party", "المشارطة"), b("The contract for hiring a vessel, for bulk cargo.", "عقد استئجار سفينة للبضائع السائبة.")),
  E("INTENT", "general", "signed", b("Letter of intent", "خطاب النوايا"), b("Letter of intent", "خطاب النوايا"), b("A statement of intent before a contract.", "إعلان نوايا قبل التعاقد.")),
  E("OTHER", "general", "signed", b("Other document", "مستند آخر"), b("Document", "مستند"), b("Any other document the parties need on the file.", "أي مستند آخر يحتاجه الأطراف في الملف.")),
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
  return LIBRARY.filter((e) => e.handling !== "title" && !e.later && !onChecklist.has(e.type) && !GENERAL.includes(e.type)
    && (ADDED_BY[e.type] ?? []).includes(role)
    && (!FOR_MODES[e.type] || FOR_MODES[e.type]!.includes(s.mode))
    && (!FOR_GOODS[e.type] || FOR_GOODS[e.type]!.includes(s.category))
    && inTime(e.type, s, role, now))
    .sort((a, c) => order.indexOf(a.family) - order.indexOf(c.family));
}
