// Tawfiq's packs 43 to 47: the five shipments' facts, shared by their papers (nour-43-47.cjs) and their replay through
// Sila's rules (server/test/packs-43-52.test.ts). All made up; container and air waybill numbers and IBANs check.
const { container, awb, sum } = require("./kit.cjs");
const { HAULIER, AGC, POC } = require("./nour-23-32-data.cjs");

// ------------------------------------------------------------------ carriers on the papers (not on the site)

const AIRLINE_GZ = { ar: "طيران المرجان للشحن", name: "Coral Air Cargo", addr: ["Cargo Terminal, Guangzhou Baiyun International Airport", "Guangzhou, Guangdong, China"], color: "#6a1b4d" };

const totals = (s) => { s.total = Math.round(s.lines.reduce((a, l) => a + l.qty * l.price, 0) * 100) / 100; s.packages = sum(s.lines, "packages"); s.net = sum(s.lines, "net"); s.gross = sum(s.lines, "gross"); return s; };

// ------------------------------------------------------------------ easy

/** 43 (easy): glass tableware made in China, flown from Guangzhou, open account; the invoice says made in Vietnam,
 * where the file was opened as made in China (the origin against the file, manual run E1). */
const S43 = totals({
  key: "43-zujajiyat-jawwi-mansha", title: "43. أكواب وأطباق زجاجية جواً من الصين، المنشأ في الفاتورة (سهلة)", level: "سهلة", goods: "أكواب وأطباق زجاجية للمائدة",
  pol: "مطار قوانغتشو بايون الدولي، الصين (CNCAN)", pod: "مطار شيريميتيفو (RUSVO)", place: "جدة", incoterm: "CPT مطار شيريميتيفو", currency: "USD", from: "CN",
  producer: { ar: "شركة قوانغدونغ للأدوات الزجاجية", name: "Guangdong Crystalware Co., Ltd.", addr: ["Foshan, Guangdong", "China"] },
  carrier: AIRLINE_GZ, awb: awb("781", 3310462), flight: "CR 7714",
  invoiceNo: "NTS-INV-26-0243", proformaNo: "NTS-PI-26-0243", marks: "NOUR / RUSSIA / NTS-0243 / 1-350", badOrigin: "VN",
  lines: [
    { desc: "أكواب شرب زجاجية، 300 مل، طقم من 6", hs: "7013371000", unit: "طقم", qty: 4000, price: 3.2, origin: "CN", packages: 200, net: 3200, gross: 3700 },
    { desc: "أطباق تقديم زجاجية، 28 سم", hs: "7013491000", unit: "قطعة", qty: 6000, price: 1.6, origin: "CN", packages: 150, net: 3000, gross: 3450 },
  ],
  dates: { pi: "2026-11-06", inv: "2026-11-12", awb: "2026-11-13", eta: "2026-11-14", do: "2026-11-15" },
});

/** 44 (easy): household aluminium foil by road from Dammam, open account; the invoice gives each line's packages and
 * weights, so no packing list is asked (Customs Instruction 43/2024); the supplier adds one anyway, its gross weight
 * 800 kg under the consignment note's (a document added beyond the checklist is checked like the rest). */
const S44 = totals({
  key: "44-raqaiq-alumunyum-bari", title: "44. رقائق ألومنيوم منزلية براً، قائمة تعبئة مضافة (سهلة)", level: "سهلة", goods: "رقائق ألومنيوم منزلية",
  pol: "الدمام، المملكة العربية السعودية", pod: "منفذ بوغرانيتشني، روسيا", place: "جدة", incoterm: "DAP منفذ بوغرانيتشني", currency: "SAR",
  producer: { ar: "مصنع الشرقية لمنتجات الألومنيوم", name: "Eastern Aluminium Products Factory", addr: ["المدينة الصناعية الثانية، الدمام", "المملكة العربية السعودية"] },
  haulier: HAULIER, truck: "شاحنة د ه ص 4417، مقطورة د ر ب 2290 (السعودية)", plate: "4417", cmr: "GLT-CMR-26-04412",
  invoiceNo: "NTS-INV-26-0244", proformaNo: "NTS-PI-26-0244", plNo: "NTS-PL-26-0244", marks: "NOUR / RUSSIA / NTS-0244 / 1-1400",
  lines: [
    { desc: "رقائق ألومنيوم منزلية، لفة 30 م × 45 سم", hs: "7607111101", unit: "لفة", qty: 48000, price: 4.1, origin: "SA", packages: 1000, net: 9600, gross: 10400 },
    { desc: "رقائق ألومنيوم مبطّنة بالورق، لفة 50 م", hs: "7607191000", unit: "لفة", qty: 12000, price: 6.5, origin: "SA", packages: 400, net: 4200, gross: 4600 },
  ],
  // the added packing list's first line, 800 kg under (still over its net weight: a form refuses gross under net)
  badGross: 9600,
  coo: { number: "ECC-EAEU-26-41244", chamber: "وزارة الصناعة والثروة المعدنية" },
  dates: { pi: "2026-11-07", inv: "2026-11-12", coo: "2026-11-12", cmr: "2026-11-13", pl: "2026-11-13", eta: "2026-11-14" },
});

// ------------------------------------------------------------------ medium

/** 45: stainless cookware and porcelain tea sets by sea from Ningbo on a sea waybill, paid in advance; the invoice
 * gives the tea sets ceramic's code, not porcelain's, which the file declares (a code that differs is the importer's and
 * its broker's to weigh, never sent back on its own). */
const S45 = totals({
  key: "45-awani-tahi-bahri-ramz", title: "45. أواني طهي وأطقم شاي بحراً من الصين، دفع مقدّم، رمز البند في الفاتورة (متوسطة)", level: "متوسطة", goods: "أواني طهي وأطقم شاي",
  pol: "ميناء نينغبو، الصين (CNNGB)", pod: "ميناء سانت بطرسبرغ، روسيا (RULED)", place: "جدة", incoterm: "CFR ميناء سانت بطرسبرغ", currency: "USD", from: "CN",
  producer: { ar: "شركة تشجيانغ يونغكانغ للأدوات المنزلية", name: "Zhejiang Yongkang Homeware Co., Ltd.", addr: ["Yongkang, Jinhua, Zhejiang", "China"] },
  carrier: POC, vessel: "PACIFIC JADE", voyage: "2645W", container: container("POCU", "264518"), seal: "PO2645077", swb: "POCL26NGB04512",
  invoiceNo: "NTS-INV-26-0245", proformaNo: "NTS-PI-26-0245", marks: "NOUR / RUSSIA / NTS-0245 / 1-650", badHs: "6912002100",
  lines: [
    { desc: "طقم أواني طهي من الصلب المقاوم للصدأ، 10 قطع", hs: "7323930000", unit: "طقم", qty: 2400, price: 21.5, origin: "CN", packages: 400, net: 9600, gross: 10560 },
    { desc: "طقم شاي من البورسلين، 15 قطعة", hs: "6911100000", unit: "طقم", qty: 3000, price: 9.8, origin: "CN", packages: 250, net: 4500, gross: 5100 },
  ],
  transfer: { ref: "STB-OUT-26-61845", date: "2026-10-24" },
  dates: { pi: "2026-10-20", inv: "2026-10-28", board: "2026-10-29", bl: "2026-10-29", eta: "2026-11-14", do: "2026-11-15" },
});

// ------------------------------------------------------------------ hard

/** 46 (hard): porcelain washbasins and toilets by sea from Dammam under the bank's credit; the bill is made out to the
 * shipper's order where the credit asks for the issuing bank's, and the bank refuses it. Nour's brokerage, which doesn't
 * see the bill before the bank releases it and reads the invoice as sent, asks Nour Trading Co for a correction to the
 * invoice (the importer's licence number on it); the importer sends the invoice back to the supplier, who presents both
 * corrected (the owner, 18 November: under a credit the broker asks its client). */
const S46 = totals({
  key: "46-adawat-sihhiya-itimad-wasit", title: "46. أدوات صحية بحراً، اعتماد مستندي، سند الشحن لأمر الشاحن وطلب المخلّص (صعبة)", level: "صعبة", goods: "مغاسل ومراحيض من البورسلين",
  pol: "ميناء الملك عبدالعزيز، الدمام (SADMM)", pod: "ميناء سانت بطرسبرغ، روسيا (RULED)", place: "جدة", incoterm: "CFR ميناء سانت بطرسبرغ", currency: "SAR",
  producer: { ar: "مصنع الخليج للأدوات الصحية", name: "Gulf Sanitaryware Factory", addr: ["المدينة الصناعية الثانية، الدمام", "المملكة العربية السعودية"] },
  carrier: AGC, vessel: "GULF HORIZON", voyage: "2646S", containers: [container("AGLU", "264611"), container("AGLU", "264627")], seal: "AG2646031", bl: "AGCL26DMM05446",
  invoiceNo: "NTS-INV-26-0246", proformaNo: "NTS-PI-26-0246", plNo: "NTS-PL-26-0246", marks: "NOUR / RUSSIA / NTS-0246 / 1-2000",
  lines: [
    { desc: "مغسلة حمام من البورسلين مع قاعدة", hs: "6910100000", unit: "قطعة", qty: 1200, price: 165, origin: "SA", packages: 1200, net: 21600, gross: 24000 },
    { desc: "مرحاض أرضي من البورسلين مع خزان", hs: "6910100000", unit: "قطعة", qty: 800, price: 240, origin: "SA", packages: 800, net: 20000, gross: 22400 },
  ],
  coo: { number: "ECC-EAEU-26-41246", chamber: "وزارة الصناعة والثروة المعدنية" },
  credit: { number: "STB-ILC-26-1146", days: 21, latest: "2026-11-20", expiry: "2026-12-15" },
  refusal: { ref: "STB-ILC-26-1146/D1", text: "سند الشحن لأمر الشاحن، والاعتماد يطلبه لأمر البنك المصدر (الحقل 46A)" },
  broker: { text: "اذكروا في الفاتورة رقم ترخيص الاستيراد لشركة نور التجارية، فالجمارك تقرؤه منها" },
  dates: { pi: "2026-10-22", lc: "2026-10-27", inv: "2026-11-04", coo: "2026-11-04", bl: "2026-11-05", eta: "2026-11-09", do: "2026-11-10" },
});

/** 47 (the hardest): steel office furniture by sea from Dammam under the bank's credit, its latest day to ship before the
 * sailing booked. Nour Trading Co asks its bank for an amendment; the bank declines the first (past the applicant's
 * facility) with its reference, issues the second; the supplier accepts it, and the bill then ships in time. */
const S47 = totals({
  key: "47-athath-maktabi-itimad-taadil", title: "47. أثاث مكتبي حديدي بحراً، تعديل الاعتماد: رفض ثم إصدار (الأصعب)", level: "الأصعب", goods: "مكاتب وخزائن ملفات حديدية",
  pol: "ميناء الملك عبدالعزيز، الدمام (SADMM)", pod: "ميناء سانت بطرسبرغ، روسيا (RULED)", place: "جدة", incoterm: "CFR ميناء سانت بطرسبرغ", currency: "SAR",
  producer: { ar: "مصنع الرياض للأثاث المعدني", name: "Riyadh Metal Furniture Factory", addr: ["المدينة الصناعية الثالثة، الرياض", "المملكة العربية السعودية"] },
  carrier: AGC, vessel: "GULF CREST", voyage: "2647S", containers: [container("AGLU", "264733"), container("AGLU", "264749"), container("AGLU", "264755")], seal: "AG2647052", bl: "AGCL26DMM05447",
  invoiceNo: "NTS-INV-26-0247", proformaNo: "NTS-PI-26-0247", plNo: "NTS-PL-26-0247", marks: "NOUR / RUSSIA / NTS-0247 / 1-1600",
  lines: [
    { desc: "مكتب حديدي، 160 × 80 سم", hs: "9403105100", unit: "قطعة", qty: 900, price: 620, origin: "SA", packages: 900, net: 40500, gross: 43200 },
    { desc: "خزانة ملفات حديدية، 4 أدراج", hs: "9403109809", unit: "قطعة", qty: 700, price: 540, origin: "SA", packages: 700, net: 31500, gross: 33600 },
  ],
  coo: { number: "RCC-EAEU-26-17447", chamber: "وزارة الصناعة والثروة المعدنية" },
  credit: { number: "STB-ILC-26-1147", days: 21, latest: "2026-11-08", amended: "2026-11-20", expiry: "2026-12-20", amendment: "1" },
  // the importer's two requests, the bank's decline of the first
  amend: {
    first: "مدّدوا آخر موعد للشحن إلى 30 نوفمبر 2026: السفينة GULF CREST تبحر في 12 نوفمبر",
    declined: { ref: "STB-ILC-26-1147/AR1", reason: "التمديد إلى 30 نوفمبر يتجاوز مدة تسهيلات العميل" },
    second: "مدّدوا آخر موعد للشحن إلى 20 نوفمبر 2026، دون تغيير الانتهاء",
  },
  dates: { pi: "2026-10-20", lc: "2026-10-25", amend: "2026-11-10", inv: "2026-11-11", coo: "2026-11-11", bl: "2026-11-12", eta: "2026-11-16", do: "2026-11-17" },
});

module.exports = { AIRLINE_GZ, S43, S44, S45, S46, S47 };
