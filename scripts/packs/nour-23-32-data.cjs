// Tawfiq's packs 23 to 32: the ten shipments' facts, shared by their papers (nour-23-32.cjs) and their replay through
// Sila's rules (server/test/packs-23-32.test.ts). All made up; container and air waybill numbers and IBANs check.
const { container, awb, sum } = require("./kit.cjs");

// ------------------------------------------------------------------ carriers and others on the papers (not on the site)

const HAULIER = { ar: "شركة الخليج للنقل البري", name: "Gulf Land Transport Co.", addr: ["طريق الخرج، المنطقة الصناعية الثانية", "الرياض، المملكة العربية السعودية"], color: "#4a5a1c" };
const CARRIER_CAR = { ar: "شركة الجزيرة لنقل السيارات", name: "Al-Jazeera Car Carriers", addr: ["طريق الدمام السريع", "الرياض، المملكة العربية السعودية"], color: "#5b3a1a" };
const AIRLINE = { ar: "الواحة للشحن الجوي", name: "Oasis Air Cargo", addr: ["مبنى الشحن، مطار الملك عبدالعزيز الدولي", "جدة، المملكة العربية السعودية"], color: "#7a2e0e" };
const AIRLINE_RUH = { ...AIRLINE, addr: ["مبنى الشحن، مطار الملك خالد الدولي", "الرياض، المملكة العربية السعودية"] };
const AGC = { ar: "خط الخليج العربي للحاويات", name: "Arabian Gulf Container Line", addr: ["مكتب 210، ميناء الملك عبدالعزيز", "الدمام، المملكة العربية السعودية"], color: "#0b5d7a" };
const RSC = { ar: "خط البحر الأحمر للحاويات", name: "Red Sea Container Line", addr: ["مكتب 14، ميناء جدة الإسلامي", "جدة، المملكة العربية السعودية"], color: "#8a1c1c" };
const POC = { ar: "خط الشرق الهادئ للحاويات", name: "Pacific Orient Container Line", addr: ["Room 1806, Ningbo Shipping Centre", "Ningbo, Zhejiang, China"], color: "#1f3f6e" };
const INSURER = { ar: "شركة التأمين العربية التعاونية", name: "Arabian Cooperative Insurance Co.", addr: ["طريق الملك فهد، الرياض", "المملكة العربية السعودية"], color: "#4a148c" };

const totals = (s) => { s.total = Math.round(s.lines.reduce((a, l) => a + l.qty * l.price, 0) * 100) / 100; s.packages = sum(s.lines, "packages"); s.net = sum(s.lines, "net"); s.gross = sum(s.lines, "gross"); return s; };

// ------------------------------------------------------------------ easy

/** 23 (easy): tissues by road, paid in advance; the invoice states EXW Riyadh, the file DAP Pogranichny. */
const S23 = totals({
  key: "23-manadil-bari-dafa-muqaddam", title: "23. مناديل ورقية براً، دفع مقدّم (سهلة)", level: "سهلة", goods: "مناديل ورقية وورق تواليت",
  pol: "الرياض، المملكة العربية السعودية", pod: "منفذ بوغرانيتشني، روسيا", place: "جدة", incoterm: "DAP منفذ بوغرانيتشني", currency: "SAR",
  producer: { ar: "مصنع الرياض للمنتجات الورقية", name: "Riyadh Paper Products Factory", addr: ["المدينة الصناعية الثانية، الرياض", "المملكة العربية السعودية"] },
  haulier: HAULIER, truck: "شاحنة ر ط ع 4418، مقطورة ر س ب 2207 (السعودية)", plate: "4418", cmr: "GLT-CMR-26-03317",
  invoiceNo: "NTS-INV-26-0223", proformaNo: "NTS-PI-26-0223", marks: "NOUR / RUSSIA / NTS-0223 / 1-3000", badIncoterm: "EXW الرياض",
  lines: [
    { desc: "لفات مناديل ورقية، كرتون 24 لفة", hs: "4818201000", unit: "كرتون", qty: 1800, price: 38, origin: "SA", packages: 1800, net: 8100, gross: 8640 },
    { desc: "ورق تواليت، كرتون 48 لفة", hs: "4818101000", unit: "كرتون", qty: 1200, price: 42, origin: "SA", packages: 1200, net: 5400, gross: 5760 },
  ],
  coo: { number: "RCC-EAEU-26-52214", chamber: "وزارة الصناعة والثروة المعدنية" },
  dates: { pi: "2026-10-26", paid: "2026-10-28", inv: "2026-11-02", coo: "2026-11-02", cmr: "2026-11-03", eta: "2026-11-05" },
});

/** 24 (easy): car parts by air, open account; the air waybill's gross weight, 1,690 kg for 1,960. */
const S24 = totals({
  key: "24-qitaa-ghiyar-jawwi-hesab-maftouh", title: "24. قطع غيار سيارات جواً، حساب مفتوح (سهلة)", level: "سهلة", goods: "بطائن فرامل ومرشحات زيت",
  pol: "مطار الملك عبدالعزيز الدولي، جدة (SAJED)", pod: "مطار شيريميتيفو (RUSVO)", place: "جدة", incoterm: "CPT مطار شيريميتيفو", currency: "SAR",
  producer: { ar: "مصنع جدة لقطع غيار السيارات", name: "Jeddah Auto Parts Factory", addr: ["المدينة الصناعية الثالثة، جدة", "المملكة العربية السعودية"] },
  carrier: AIRLINE, awb: awb("614", 2240337), flight: "OA 352", badGross: 1690,
  invoiceNo: "NTS-INV-26-0224", proformaNo: "NTS-PI-26-0224", marks: "NOUR / RUSSIA / NTS-0224 / 1-96",
  lines: [
    { desc: "بطائن فرامل مركبة لسيارات الركوب، طقم 4 قطع", hs: "8708301000", unit: "طقم", qty: 2400, price: 46, origin: "SA", packages: 60, net: 1200, gross: 1290 },
    { desc: "مرشحات زيت محرك", hs: "8421230000", unit: "قطعة", qty: 3000, price: 14.5, origin: "SA", packages: 36, net: 620, gross: 670 },
  ],
  coo: { number: "JCC-EAEU-26-11957", chamber: "وزارة الصناعة والثروة المعدنية" },
  dates: { pi: "2026-10-27", inv: "2026-11-03", coo: "2026-11-03", awb: "2026-11-04", eta: "2026-11-04", do: "2026-11-05" },
});

// ------------------------------------------------------------------ medium

/** 25: stationery made in China, shipped from Ningbo, a sea waybill, open account; its consignee another company. */
const S25 = totals({
  key: "25-qirtasiya-bahri-waybill", title: "25. قرطاسية من الصين بحراً، مستند شحن بحري غير قابل للتداول (متوسطة)", level: "متوسطة", goods: "أقلام حبر جاف ودفاتر مدرسية",
  pol: "ميناء نينغبو، الصين (CNNGB)", pod: "ميناء سانت بطرسبرغ، روسيا (RULED)", place: "جدة", incoterm: "CIF ميناء سانت بطرسبرغ", currency: "USD",
  producer: { ar: "شركة نينغبو هينغدا للقرطاسية", name: "Ningbo Hengda Stationery Co., Ltd.", addr: ["Beilun District, Ningbo, Zhejiang", "China"] },
  carrier: POC, vessel: "PACIFIC HARMONY", voyage: "2643W", container: container("POCU", "264317"), container2: container("POCU", "264325"), seal: "PO2643771", swb: "POCL26NGB08812",
  badConsignee: { ar: "شركة النور للقرطاسية", name: "Al-Nour Stationery Co.", addr: ["ليوبيرتسي، قطعة 3", "روسيا"] },
  invoiceNo: "NTS-INV-26-0225", proformaNo: "NTS-PI-26-0225", marks: "NOUR / RUSSIA / NTS-0225 / 1-1600",
  lines: [
    { desc: "أقلام حبر جاف، أزرق، علبة 50 قلماً", hs: "9608101000", unit: "قلم", qty: 480000, price: 0.09, origin: "CN", packages: 800, net: 6900, gross: 7600 },
    { desc: "دفاتر مدرسية عربي، 60 ورقة", hs: "4820200000", unit: "دفتر", qty: 120000, price: 0.32, origin: "CN", packages: 800, net: 8900, gross: 9600 },
  ],
  insurance: { insurer: INSURER, number: "ACI-MC-26-077301" },
  dates: { pi: "2026-10-20", inv: "2026-10-30", ins: "2026-10-30", board: "2026-10-31", eta: "2026-11-19", do: "2026-11-06" },
});
S25.insurance.sum = Math.round(S25.total * 1.1);

/** 26: pasta by sea against acceptance (D/A) through the bank; the invoice's tariff code for macaroni isn't a line. */
const S26 = totals({
  key: "26-makarona-bahri-qubool", title: "26. معكرونة بحراً، المستندات مقابل القبول (متوسطة)", level: "متوسطة", goods: "معكرونة وشعيرية",
  pol: "ميناء الملك عبدالعزيز، الدمام (SADMM)", pod: "ميناء سانت بطرسبرغ، روسيا (RULED)", place: "جدة", incoterm: "CFR ميناء سانت بطرسبرغ", currency: "SAR",
  producer: { ar: "مصنع الشرقية للمعكرونة", name: "Eastern Pasta Factory", addr: ["المدينة الصناعية الثانية، الدمام", "المملكة العربية السعودية"] },
  carrier: AGC, vessel: "GULF CREST", voyage: "2647S", container: container("AGLU", "264733"), seal: "AG2647402", bl: "AGCL26DMM05306",
  invoiceNo: "NTS-INV-26-0226", proformaNo: "NTS-PI-26-0226", plNo: "NTS-PL-26-0226", marks: "NOUR / RUSSIA / NTS-0226 / 1-2200", badHs: "1902199999",
  lines: [
    { desc: "معكرونة قمح قاسي، كرتون 20 عبوة × 500 غ", hs: "1902199000", unit: "كرتون", qty: 1600, price: 52, origin: "SA", packages: 1600, net: 16000, gross: 16960, batch: "EP-2610-M", produced: "2026-10-18", expires: "2028-10-17" },
    { desc: "شعيرية، كرتون 20 عبوة × 500 غ", hs: "1902191000", unit: "كرتون", qty: 600, price: 48, origin: "SA", packages: 600, net: 6000, gross: 6360, batch: "EP-2610-V", produced: "2026-10-19", expires: "2028-10-18" },
  ],
  coo: { number: "ECC-EAEU-26-40731", chamber: "وزارة الصناعة والثروة المعدنية" },
  health: { number: "SFDA-EHC-26-123318", verify: "SFDA-V-6P4R-26", date: "2026-11-01" },
  draft: { number: "NTS-BOE-26-0226", tenor: 60 },
  collection: { ref: "STB-OC-26-0626" },
  dates: { pi: "2026-10-25", inv: "2026-10-31", coo: "2026-11-01", bl: "2026-11-02", advice: "2026-11-04", do: "2026-11-06", eta: "2026-11-06" },
});

/** 27: shampoo and skin cream by air, paid in advance by transfer; the certificate of analysis covers one batch of two. */
const S27 = totals({
  key: "27-shampoo-jawwi-dafa-muqaddam", title: "27. شامبو وكريم للبشرة جواً، دفع مقدّم بتحويل (متوسطة)", level: "متوسطة", goods: "شامبو وكريم لتطرية البشرة",
  pol: "مطار الملك خالد الدولي، الرياض (SARUH)", pod: "مطار شيريميتيفو (RUSVO)", place: "جدة", incoterm: "CPT مطار شيريميتيفو", currency: "SAR",
  producer: { ar: "مصنع الرياض لمستحضرات العناية", name: "Riyadh Personal Care Factory", addr: ["المدينة الصناعية الثانية، الرياض", "المملكة العربية السعودية"] },
  carrier: AIRLINE_RUH, awb: awb("614", 2240511), flight: "OA 418",
  invoiceNo: "NTS-INV-26-0227", proformaNo: "NTS-PI-26-0227", marks: "NOUR / RUSSIA / NTS-0227 / 1-85",
  lines: [
    { desc: "شامبو للشعر العادي، 400 مل", hs: "3305100000", unit: "عبوة", qty: 6000, price: 9.5, origin: "SA", packages: 50, net: 2520, gross: 2700, batch: "RP-2610-S", produced: "2026-10-12", expires: "2029-10-11" },
    { desc: "كريم لتطرية البشرة، 200 مل", hs: "3304990000", unit: "عبوة", qty: 4000, price: 12, origin: "SA", packages: 35, net: 840, gross: 930, batch: "RP-2610-C", produced: "2026-10-14", expires: "2029-10-13" },
  ],
  coo: { number: "RCC-EAEU-26-52390", chamber: "وزارة الصناعة والثروة المعدنية" },
  coa: { number: "SGL-COA-26-45212", lab: "مختبرات الخليج للتحاليل، الرياض", date: "2026-10-20" },
  transfer: { ref: "STB-OUT-26-61227", date: "2026-10-29" },
  relreq: { number: "NTC-RZN-26-044", date: "2026-11-02" },
  dates: { pi: "2026-10-24", inv: "2026-11-02", coo: "2026-11-02", awb: "2026-11-04", eta: "2026-11-04", do: "2026-11-05" },
});

// ------------------------------------------------------------------ hard

/** 28: used cars made in Japan, from the seller's stock in Saudi Arabia, by road, open account; one car's year typed 2015. */
const S28 = totals({
  key: "28-sayyarat-mustamala-bari", title: "28. سيارات مستعملة براً من مخزون في السعودية (صعبة)", level: "صعبة", goods: "سيارات ركوب مستعملة",
  pol: "الرياض، المملكة العربية السعودية", pod: "منفذ بوغرانيتشني، روسيا", place: "جدة", incoterm: "DAP منفذ بوغرانيتشني", currency: "SAR",
  producer: { ar: "تويوتا موتور كوربوريشن", name: "Toyota Motor Corporation", addr: ["Toyota City, Aichi", "Japan"] },
  haulier: CARRIER_CAR, truck: "ناقلة سيارات ر ج د 7310 (السعودية)", plate: "7310", cmr: "JCC-CMR-26-00418",
  invoiceNo: "NTS-INV-26-0228", proformaNo: "NTS-PI-26-0228", marks: "6 سيارات، أرقام الهيكل كما في الفاتورة", badYear: 2015,
  lines: [
    { desc: "سيارة ركوب مستعملة، تويوتا كامري 2.5 لتر", hs: "8703239089", unit: "سيارة", qty: 4, price: 62000, origin: "JP", packages: 4, net: 6240, gross: 6240, year: 2022,
      vins: ["4T1B11HK8NU514227", "4T1B11HK1NU518301", "4T1B11HK5NU520466", "4T1B11HK3NU523019"] },
    { desc: "سيارة ركوب مستعملة، تويوتا كورولا 1.8 لتر", hs: "8703239089", unit: "سيارة", qty: 2, price: 48000, origin: "JP", packages: 2, net: 2700, gross: 2700, year: 2021,
      vins: ["JTDB4RCE0MJ110582", "JTDB4RCE7MJ113204"] },
  ],
  entry: { number: "SA-DMM-IMP-2021-8840215", entitlement: "SA-ENT-21-0088402", office: "جمرك ميناء الملك عبدالعزيز بالدمام", date: "2021-11-14" },
  dates: { pi: "2026-10-28", inv: "2026-11-03", cmr: "2026-11-04", eta: "2026-11-05" },
});

/** 29: water heaters by sea under the bank's credit, financed by an import loan against a trust receipt, a paper bill
 * the credit asks to the bank's order: the bill comes to the shipper's order. */
const S29 = totals({
  key: "29-sakhanat-bahri-itimad-amana", title: "29. سخانات مياه بحراً، اعتماد مستندي بتمويل مقابل إيصال أمانة (صعبة)", level: "صعبة", goods: "سخانات مياه",
  pol: "ميناء الملك عبدالعزيز، الدمام (SADMM)", pod: "ميناء سانت بطرسبرغ، روسيا (RULED)", place: "جدة", incoterm: "CFR ميناء سانت بطرسبرغ", currency: "SAR",
  producer: { ar: "مصنع الدمام للأجهزة الكهربائية", name: "Dammam Electrical Appliances Factory", addr: ["المدينة الصناعية الأولى، الدمام", "المملكة العربية السعودية"] },
  carrier: AGC, vessel: "GULF PEARL", voyage: "2648K", container: container("AGLU", "264810"), container2: container("AGLU", "264828"), seal: "AG2648115", bl: "AGCL26DMM05377",
  invoiceNo: "NTS-INV-26-0229", proformaNo: "NTS-PI-26-0229", plNo: "NTS-PL-26-0229", marks: "NOUR / RUSSIA / NTS-0229 / 1-2000",
  lines: [
    { desc: "سخان مياه مجمع، 50 لتراً، 2 كيلوواط، طراز DW-50", hs: "8516101100", unit: "قطعة", qty: 1200, price: 260, origin: "SA", packages: 1200, net: 21600, gross: 24000, model: "DW-50" },
    { desc: "سخان مياه فوري، 5.5 كيلوواط، طراز DI-55", hs: "8516108000", unit: "قطعة", qty: 800, price: 145, origin: "SA", packages: 800, net: 2000, gross: 2400, model: "DI-55" },
  ],
  coo: { number: "ECC-EAEU-26-40780", chamber: "وزارة الصناعة والثروة المعدنية" },
  gmark: { number: "GCTS-TR-26-330417", gcts: "GCTS-330417", body: "مختبرات الخليج للمطابقة، جهة مقبولة لدى هيئة التقييس الخليجية", date: "2026-03-10", until: "2029-03-09" },
  credit: { number: "STB-ILC-26-1129", days: 21, latest: "2026-11-20", expiry: "2026-12-15" },
  dates: { pi: "2026-10-22", lc: "2026-10-27", inv: "2026-11-02", coo: "2026-11-02", bl: "2026-11-03", eta: "2026-11-08", do: "2026-11-06" },
});

/** 30: frozen chicken by sea, documents against payment (D/P); the packing list gives the wings an expiry before arrival. */
const S30 = totals({
  key: "30-dajaj-mujammad-bahri-dafa", title: "30. دجاج مجمّد بحراً، المستندات مقابل الدفع (صعبة)", level: "صعبة", goods: "صدور وأجنحة دجاج مجمّدة",
  pol: "ميناء الملك عبدالعزيز، الدمام (SADMM)", pod: "ميناء سانت بطرسبرغ، روسيا (RULED)", place: "جدة", incoterm: "CFR ميناء سانت بطرسبرغ", currency: "SAR",
  producer: { ar: "مصنع الخرج للدواجن", name: "Al-Kharj Poultry Plant", addr: ["المدينة الصناعية، الخرج", "المملكة العربية السعودية"] },
  carrier: AGC, vessel: "GULF CREST", voyage: "2648S", container: container("AGRU", "264841"), seal: "AG2648560", bl: "AGCL26DMM05391",
  invoiceNo: "NTS-INV-26-0230", proformaNo: "NTS-PI-26-0230", plNo: "NTS-PL-26-0230", marks: "NOUR / RUSSIA / NTS-0230 / 1-2000", badExpiry: "2026-11-08",
  lines: [
    { desc: "صدور دجاج مجمّدة، كرتون 10 كغ", hs: "0207141001", unit: "كغ", qty: 12000, price: 13.5, origin: "SA", packages: 1200, net: 12000, gross: 12840, batch: "KP-2610-B", produced: "2026-10-20", expires: "2027-10-19" },
    { desc: "أجنحة دجاج مجمّدة، كرتون 10 كغ", hs: "0207143001", unit: "كغ", qty: 8000, price: 9, origin: "SA", packages: 800, net: 8000, gross: 8560, batch: "KP-2610-W", produced: "2026-10-21", expires: "2027-10-20" },
  ],
  coo: { number: "ECC-EAEU-26-40795", chamber: "وزارة الصناعة والثروة المعدنية" },
  health: { number: "SFDA-EHC-26-123540", verify: "SFDA-V-2K8M-30", date: "2026-11-02" },
  halal: { number: "SFDA-HAL-26-07731", body: "الهيئة العامة للغذاء والدواء", date: "2026-11-02" },
  collection: { ref: "STB-OC-26-0630" },
  dates: { pi: "2026-10-26", inv: "2026-11-02", coo: "2026-11-02", bl: "2026-11-03", advice: "2026-11-05", eta: "2026-11-10", do: "2026-11-06", temp: "2026-11-06" },
});

/** 31: ceramic tiles by sea under the bank's credit (eUCP), released to the importer on its trust receipt, an eBL Nour shipping issues
 * in Sila; the invoice is over the credit's amount. */
const S31 = totals({
  key: "31-sirameek-bahri-amana-ebl", title: "31. بلاط سيراميك بحراً، اعتماد مستندي بإيصال أمانة وسند شحن إلكتروني (صعبة جداً)", level: "صعبة جداً", goods: "بلاط سيراميك",
  pol: "ميناء الملك عبدالعزيز، الدمام (SADMM)", pod: "ميناء سانت بطرسبرغ، روسيا (RULED)", place: "جدة", incoterm: "CIF ميناء سانت بطرسبرغ", currency: "SAR",
  producer: { ar: "مصنع الرياض للسيراميك", name: "Riyadh Ceramics Factory", addr: ["المدينة الصناعية الثانية، الرياض", "المملكة العربية السعودية"] },
  vessel: "NOUR SPIRIT", voyage: "2648E", containers: [container("NOUU", "264811"), container("NOUU", "264829"), container("NOUU", "264837"), container("NOUU", "264845")], seal: "NS2648201",
  invoiceNo: "NTS-INV-26-0231", proformaNo: "NTS-PI-26-0231", plNo: "NTS-PL-26-0231", marks: "NOUR / RUSSIA / NTS-0231 / 1-400", badPrice: 33,
  lines: [
    { desc: "بلاط بورسلان للأرضيات، 60 × 60 سم، مصقول", hs: "6907211000", unit: "م²", qty: 2400, price: 32, origin: "SA", packages: 240, net: 54000, gross: 55200 },
    { desc: "بلاط بورسلان للجدران، 30 × 60 سم، مطفي", hs: "6907211000", unit: "م²", qty: 1600, price: 28, origin: "SA", packages: 160, net: 26400, gross: 27200 },
  ],
  coo: { number: "RCC-EAEU-26-52455", chamber: "وزارة الصناعة والثروة المعدنية" },
  credit: { number: "STB-ILC-26-1131", days: 21, latest: "2026-11-25", expiry: "2026-12-20", trustReceipt: "STB-TR-26-0331" },
  insurance: { insurer: INSURER, number: "ACI-MC-26-077388" },
  dates: { pi: "2026-10-21", mrb: "2026-10-26", lc: "2026-10-28", inv: "2026-11-03", coo: "2026-11-03", board: "2026-11-04", ins: "2026-11-03", eta: "2026-11-09", do: "2026-11-06" },
});
S31.insurance.sum = Math.round(S31.total * 1.1);

/** 32: office chairs made in China, from the seller's stock in Jeddah, by sea under the bank's credit, a paper bill to
 * the bank's order; the goods arrive before the originals (the bank's shipping guarantee); the invoice cites the credit
 * as STB-ILC-26-1123, its digits swapped. */
const S32 = totals({
  key: "32-karasi-maktab-bahri-daman-milahi", title: "32. كراسي مكتب صينية من مخزون جدة بحراً، اعتماد مستندي وضمان ملاحي (الأصعب)", level: "الأصعب", goods: "كراسي مكتب",
  pol: "ميناء جدة الإسلامي (SAJED)", pod: "ميناء سانت بطرسبرغ، روسيا (RULED)", place: "جدة", incoterm: "CFR ميناء سانت بطرسبرغ", currency: "SAR",
  producer: { ar: "شركة فوشان يونغلي للأثاث", name: "Foshan Yongli Furniture Co., Ltd.", addr: ["Shunde District, Foshan, Guangdong", "China"] },
  carrier: RSC, vessel: "RED SEA STAR", voyage: "2648N", container: container("RSCU", "264838"), seal: "RS2648017", bl: "RSCL26JED04502",
  invoiceNo: "NTS-INV-26-0232", proformaNo: "NTS-PI-26-0232", plNo: "NTS-PL-26-0232", marks: "NOUR / RUSSIA / NTS-0232 / 1-600",
  lines: [
    { desc: "كرسي مكتب دوّار منجّد، هيكل معدني، ظهر شبكي", hs: "9401710001", unit: "قطعة", qty: 400, price: 210, origin: "CN", packages: 400, net: 6000, gross: 6800 },
    { desc: "كرسي اجتماعات منجّد، هيكل معدني", hs: "9401710001", unit: "قطعة", qty: 200, price: 165, origin: "CN", packages: 200, net: 2400, gross: 2800 },
  ],
  entry: { number: "SA-JED-IMP-2026-5520741", entitlement: "SA-ENT-26-0552074", office: "جمرك ميناء جدة الإسلامي", date: "2026-08-17" },
  credit: { number: "STB-ILC-26-1132", days: 21, latest: "2026-11-15", expiry: "2026-12-10", badRef: "STB-ILC-26-1123" },
  guarantee: { number: "STB-SG-26-1132" },
  dates: { pi: "2026-10-23", lc: "2026-10-27", inv: "2026-11-02", bl: "2026-11-03", eta: "2026-11-06", sg: "2026-11-06", do: "2026-11-06" },
});

module.exports = { S23, S24, S25, S26, S27, S28, S29, S30, S31, S32, HAULIER, CARRIER_CAR, AIRLINE, AIRLINE_RUH, AGC, RSC, POC, INSURER };
