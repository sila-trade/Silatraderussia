// Tawfiq's packs 33 to 42: the ten shipments' facts, shared by their papers (nour-33-42.cjs) and their replay through
// Sila's rules (server/test/packs-33-42.test.ts). All made up; container and air waybill numbers and IBANs check.
const { container, awb, sum } = require("./kit.cjs");
const { HAULIER, AIRLINE, AGC, POC, INSURER } = require("./nour-23-32-data.cjs");

// ------------------------------------------------------------------ carriers and others on the papers (not on the site)

const OWNERS = { ar: "شركة الخليج للملاحة البحرية", name: "Gulf Maritime Navigation Co.", addr: ["مكتب 7، ميناء الجبيل التجاري", "الجبيل، المملكة العربية السعودية"], color: "#33495e" };
const MTO = { ar: "شركة الجسر للشحن الدولي", name: "Al-Jisr International Freight Co.", addr: ["طريق الملك عبدالعزيز، حي الشاطئ", "الدمام، المملكة العربية السعودية"], color: "#00585a" };
const AIRLINE_CN = { ar: "طيران اللؤلؤة للشحن", name: "Pearl Air Cargo", addr: ["Cargo Terminal 2, Shenzhen Bao'an International Airport", "Shenzhen, Guangdong, China"], color: "#5d2a7a" };
// Nour shipping as the line the importer books under FOB (36), and the line that issues the eBL (41)
const NOUR_LINE = { ar: "Nour shipping", name: "Nour shipping", addr: ["ميناء سانت بطرسبرغ، البوابة 1", "روسيا"], color: "#0f4c5c" };

const totals = (s) => { s.total = Math.round(s.lines.reduce((a, l) => a + l.qty * l.price, 0) * 100) / 100; s.packages = sum(s.lines, "packages"); s.net = sum(s.lines, "net"); s.gross = sum(s.lines, "gross"); return s; };
/** One part of an invoice shipped in parts: the share of each line this part carries (`qty` per line), packages and
 * weights in proportion. */
const part = (s, qtys) => {
  const lines = s.lines.map((l, i) => { const k = qtys[i] / l.qty; return { ...l, qty: qtys[i], packages: Math.round(l.packages * k), net: Math.round(l.net * k), gross: Math.round(l.gross * k) }; });
  return { lines, total: Math.round(lines.reduce((a, l) => a + l.qty * l.price, 0) * 100) / 100, packages: sum(lines, "packages"), net: sum(lines, "net"), gross: sum(lines, "gross") };
};

// ------------------------------------------------------------------ easy

/** 33 (easy): bed linen and towels by sea, open account, a paper bill released by telex at origin; the invoice's price
 * for the towels isn't the proforma's. */
const S33 = totals({
  key: "33-mafarish-bahri-iflaj-barqi", title: "33. مفارش أسرّة ومناشف قطنية بحراً، إفراج برقي (سهلة)", level: "سهلة", goods: "مفارش أسرّة ومناشف قطنية",
  pol: "ميناء الملك عبدالعزيز، الدمام (SADMM)", pod: "ميناء سانت بطرسبرغ، روسيا (RULED)", place: "جدة", incoterm: "CFR ميناء سانت بطرسبرغ", currency: "SAR",
  producer: { ar: "مصنع الرياض للمنسوجات القطنية", name: "Riyadh Cotton Textiles Factory", addr: ["المدينة الصناعية الثانية، الرياض", "المملكة العربية السعودية"] },
  carrier: AGC, vessel: "GULF CREST", voyage: "2649S", container: container("AGLU", "264902"), seal: "AG2649013", bl: "AGCL26DMM05433",
  invoiceNo: "NTS-INV-26-0233", proformaNo: "NTS-PI-26-0233", marks: "NOUR / RUSSIA / NTS-0233 / 1-900", badPrice: 12.5,
  lines: [
    { desc: "طقم مفرش سرير قطني، مقاس مزدوج، 4 قطع", hs: "6302310001", unit: "طقم", qty: 3000, price: 64, origin: "SA", packages: 500, net: 7200, gross: 7700 },
    { desc: "منشفة حمام قطنية، 70 × 140 سم", hs: "6302600000", unit: "قطعة", qty: 12000, price: 11.5, origin: "SA", packages: 400, net: 6000, gross: 6400 },
  ],
  coo: { number: "ECC-EAEU-26-40912", chamber: "وزارة الصناعة والثروة المعدنية" },
  telex: { ref: "AGCL-TLX-26-05433" },
  dates: { pi: "2026-10-30", inv: "2026-11-04", coo: "2026-11-04", bl: "2026-11-05", telex: "2026-11-06", eta: "2026-11-11", do: "2026-11-09" },
});

/** 34 (easy): leather handbags and wallets by air, CIP with the supplier's insurance, open account; the air waybill's
 * number with a wrong check digit. */
const S34 = totals({
  key: "34-haqaib-jild-jawwi-cip", title: "34. حقائب يد ومحافظ جلدية جواً، CIP مع التأمين (سهلة)", level: "سهلة", goods: "حقائب يد ومحافظ جلدية",
  pol: "مطار الملك عبدالعزيز الدولي، جدة (SAJED)", pod: "مطار شيريميتيفو (RUSVO)", place: "جدة", incoterm: "CIP مطار شيريميتيفو", currency: "SAR",
  producer: { ar: "مصنع جدة للمنتجات الجلدية", name: "Jeddah Leather Goods Factory", addr: ["المدينة الصناعية الأولى، جدة", "المملكة العربية السعودية"] },
  carrier: AIRLINE, awb: awb("614", 2240829), flight: "OA 356",
  invoiceNo: "NTS-INV-26-0234", proformaNo: "NTS-PI-26-0234", marks: "NOUR / RUSSIA / NTS-0234 / 1-105",
  lines: [
    { desc: "حقيبة يد نسائية، جلد طبيعي", hs: "4202210000", unit: "قطعة", qty: 1500, price: 145, origin: "SA", packages: 75, net: 900, gross: 1050 },
    { desc: "محفظة جيب رجالية، جلد طبيعي", hs: "4202310000", unit: "قطعة", qty: 6000, price: 22, origin: "SA", packages: 30, net: 540, gross: 620 },
  ],
  coo: { number: "JCC-EAEU-26-12044", chamber: "وزارة الصناعة والثروة المعدنية" },
  insurance: { insurer: INSURER, number: "ACI-AC-26-08812" },
  dates: { pi: "2026-10-31", inv: "2026-11-05", coo: "2026-11-05", ins: "2026-11-05", awb: "2026-11-06", eta: "2026-11-06", do: "2026-11-07" },
});
S34.insurance.sum = Math.round(S34.total * 1.1);
// the same serial, its last digit one off
S34.badAwb = (() => { const serial = 2240829; return `614-${serial}${(serial % 7 + 3) % 7}`; })();

// ------------------------------------------------------------------ medium

/** 35: machine-made rugs by road, DDP: the supplier delivers to Nour's warehouse, cleared, and names the brokerage;
 * the invoice comes with pack 33's number. */
const S35 = totals({
  key: "35-sajjad-bari-ddp", title: "35. سجاد آلي براً، DDP والمورّدة ترتّب التخليص (متوسطة)", level: "متوسطة", goods: "سجاد آلي",
  pol: "الدمام، المملكة العربية السعودية", pod: "منفذ بوغرانيتشني، روسيا", place: "جدة", incoterm: "DDP سانت بطرسبرغ الصناعية، روسيا", currency: "SAR",
  producer: { ar: "مصنع الشرقية للسجاد", name: "Eastern Carpets Factory", addr: ["المدينة الصناعية الثانية، الدمام", "المملكة العربية السعودية"] },
  haulier: HAULIER, truck: "شاحنة د م ر 5126، مقطورة د س ك 3318 (السعودية)", plate: "5126", cmr: "GLT-CMR-26-03402",
  invoiceNo: "NTS-INV-26-0235", proformaNo: "NTS-PI-26-0235", marks: "NOUR / RUSSIA / NTS-0235 / 1-620", badNo: "NTS-INV-26-0233",
  lines: [
    { desc: "سجاد آلي من خيوط البولي بروبيلين، 200 × 300 سم", hs: "5703390001", unit: "قطعة", qty: 1200, price: 185, origin: "SA", packages: 400, net: 9600, gross: 10000 },
    { desc: "سجاد صلاة، 70 × 120 سم", hs: "5703390002", unit: "قطعة", qty: 6000, price: 18, origin: "SA", packages: 220, net: 3300, gross: 3520 },
  ],
  // what the DDP price includes after import, shown apart on the invoice: the delivery from the border to the warehouse
  afterImport: 4200,
  coo: { number: "ECC-EAEU-26-40955", chamber: "وزارة الصناعة والثروة المعدنية" },
  dates: { pi: "2026-11-01", inv: "2026-11-05", coo: "2026-11-05", cmr: "2026-11-06", eta: "2026-11-07" },
});

/** 36: irons and toasters by sea, FOB Jeddah: Nour books the freight with Nour shipping; paid in advance; the Gulf
 * type-examination certificate runs out before the goods arrive. */
const S36 = totals({
  key: "36-makawi-bahri-fob", title: "36. مكاوٍ ومحمصات خبز بحراً، FOB وتحجزون أنتم النقل (متوسطة)", level: "متوسطة", goods: "مكاوٍ كهربائية ومحمصات خبز",
  pol: "ميناء جدة الإسلامي (SAJED)", pod: "ميناء سانت بطرسبرغ، روسيا (RULED)", place: "جدة", incoterm: "FOB ميناء جدة الإسلامي", currency: "SAR",
  producer: { ar: "مصنع جدة للأجهزة المنزلية", name: "Jeddah Home Appliances Factory", addr: ["المدينة الصناعية الثالثة، جدة", "المملكة العربية السعودية"] },
  carrier: NOUR_LINE, vessel: "NOUR STAR", voyage: "2650N", container: container("NOUU", "265003"), seal: "NS2650044", bl: "NSH-BL-26-0236",
  invoiceNo: "NTS-INV-26-0236", proformaNo: "NTS-PI-26-0236", plNo: "NTS-PL-26-0236", marks: "NOUR / RUSSIA / NTS-0236 / 1-500",
  lines: [
    { desc: "مكواة بخار كهربائية، 2200 واط، طراز JH-IR22", hs: "8516400000", unit: "قطعة", qty: 3000, price: 48, origin: "SA", packages: 300, net: 4200, gross: 4800, model: "JH-IR22" },
    { desc: "محمصة خبز كهربائية، شريحتان، 800 واط، طراز JH-TS10", hs: "8516720000", unit: "قطعة", qty: 2000, price: 39, origin: "SA", packages: 200, net: 2400, gross: 2800, model: "JH-TS10" },
  ],
  coo: { number: "JCC-EAEU-26-12071", chamber: "وزارة الصناعة والثروة المعدنية" },
  gmark: { number: "GCTS-TR-26-341876", gcts: "GCTS-341876", body: "مختبرات الخليج للمطابقة، جهة مقبولة لدى هيئة التقييس الخليجية", date: "2026-11-03", until: "2029-11-02",
    old: { number: "GCTS-TR-23-208114", gcts: "GCTS-208114", date: "2023-11-13", until: "2026-11-12" } },
  freight: { number: "NSH-FI-26-0236", amount: 6800 },
  transfer: { ref: "STB-OUT-26-61336", date: "2026-11-02" },
  dates: { pi: "2026-10-29", inv: "2026-11-03", coo: "2026-11-03", bl: "2026-11-05", eta: "2026-11-16", do: "2026-11-09", fi: "2026-11-05" },
});

/** 37: gypsum boards and ceiling tiles by road in two trucks under one invoice (partial shipments), open account, each
 * truck with its own packing list and certificate of origin; the second truck's packing list lists more boards than the
 * invoice has left. */
const S37 = totals({
  key: "37-alwah-jibs-shahinatan", title: "37. ألواح وبلاطات جبس براً على شاحنتين بفاتورة واحدة (متوسطة)", level: "متوسطة", goods: "ألواح وبلاطات جبس",
  pol: "الرياض، المملكة العربية السعودية", pod: "منفذ كاني-كورغان، روسيا", place: "جدة", incoterm: "DAP منفذ كاني-كورغان", currency: "SAR",
  producer: { ar: "مصنع الرياض للجبس", name: "Riyadh Gypsum Factory", addr: ["المدينة الصناعية الثانية، الرياض", "المملكة العربية السعودية"] },
  haulier: HAULIER,
  invoiceNo: "NTS-INV-26-0237", proformaNo: "NTS-PI-26-0237", marks: "NOUR / RUSSIA / NTS-0237",
  lines: [
    { desc: "ألواح جبس عادية، 12.5 مم، 120 × 240 سم", hs: "6809110000", unit: "م²", qty: 4000, price: 7.8, origin: "SA", packages: 20, net: 36000, gross: 36400 },
    { desc: "بلاطات جبس مزخرفة للأسقف المعلّقة، 60 × 60 سم", hs: "6809900000", unit: "م²", qty: 1200, price: 10.5, origin: "SA", packages: 6, net: 9600, gross: 9720 },
  ],
  coo: { chamber: "وزارة الصناعة والثروة المعدنية" },
  trucks: [
    { coo: "RCC-EAEU-26-52617", plNo: "NTS-PL-26-0237-1", cmr: "GLT-CMR-26-03418", plate: "6203", truck: "شاحنة ر ط ع 6203، مقطورة ر س ب 4410 (السعودية)", qtys: [2000, 600], cmrDate: "2026-11-05", eta: "2026-11-06" },
    { coo: "RCC-EAEU-26-52644", plNo: "NTS-PL-26-0237-2", cmr: "GLT-CMR-26-03431", plate: "6219", truck: "شاحنة ر ط ع 6219، مقطورة ر س ب 4427 (السعودية)", qtys: [2000, 600], bad: [2400, 600], cmrDate: "2026-11-07", eta: "2026-11-08" },
  ],
  dates: { pi: "2026-10-30", inv: "2026-11-04" },
});
for (const t of S37.trucks) { Object.assign(t, part(S37, t.qtys)); if (t.bad) t.badPart = part(S37, t.bad); }

// ------------------------------------------------------------------ hard

/** 38: wireless routers and access points made in China, flown from Shenzhen, open account; Roskomnadzor's type approval
 * doesn't cover the access point's model. */
const S38 = totals({
  key: "38-rawterat-jawwi-type", title: "38. موجّهات ونقاط وصول لاسلكية جواً من الصين، اعتماد النوع (صعبة)", level: "صعبة", goods: "موجّهات شبكات ونقاط وصول لاسلكية",
  pol: "مطار شنتشن باوآن الدولي، الصين (CNSZX)", pod: "مطار شيريميتيفو (RUSVO)", place: "جدة", incoterm: "CPT مطار شيريميتيفو", currency: "USD",
  producer: { ar: "شركة شنتشن ليانشون للتقنية", name: "Shenzhen Lianxun Technology Co., Ltd.", addr: ["Nanshan District, Shenzhen, Guangdong", "China"] },
  carrier: AIRLINE_CN, awb: awb("622", 5531208), flight: "PX 7718",
  invoiceNo: "NTS-INV-26-0238", proformaNo: "NTS-PI-26-0238", marks: "NOUR / RUSSIA / NTS-0238 / 1-140",
  lines: [
    { desc: "موجّه شبكة لاسلكي Wi-Fi 6، طراز LX-AX3000", hs: "8517620003", unit: "قطعة", qty: 2000, price: 38.5, origin: "CN", packages: 100, net: 1300, gross: 1560, model: "LX-AX3000" },
    { desc: "نقطة وصول لاسلكية شبكية، طراز LX-MESH2", hs: "8517620009", unit: "قطعة", qty: 1600, price: 27, origin: "CN", packages: 40, net: 560, gross: 680, model: "LX-MESH2" },
  ],
  type: { number: "RKN-TA-26-04417", date: "2026-10-22", until: "2029-10-21", models: ["LX-AX3000", "LX-MESH2"] },
  moi: { number: "MOI-ENG-26-2291", date: "2026-11-03" },
  doc: { number: "LX-DOC-26-118", ter: "SZTL-RF-26-30552", tested: "2026-09-14", body: "Shenzhen Telecom Test Laboratory" },
  dates: { pi: "2026-10-27", inv: "2026-11-04", awb: "2026-11-06", eta: "2026-11-07", do: "2026-11-08" },
});

/** 39: steel rebar in bulk on a chartered vessel from Jubail to Novorossiysk, under the bank's credit; the charter party bill
 * doesn't say it is subject to the charter party. */
const S39 = totals({
  key: "39-hadeed-tasleeh-saib-itimad", title: "39. حديد تسليح سائب على سفينة مستأجرة إلى ميناء نوفوروسيسك، اعتماد مستندي (صعبة)", level: "صعبة", goods: "حديد تسليح",
  pol: "ميناء الجبيل التجاري (SAJUB)", pod: "ميناء نوفوروسيسك، روسيا (RUNVS)", place: "جدة", incoterm: "CFR ميناء نوفوروسيسك", currency: "SAR",
  producer: { ar: "مصنع الجبيل للصلب", name: "Jubail Steel Works", addr: ["الجبيل الصناعية", "المملكة العربية السعودية"] },
  carrier: OWNERS, vessel: "MV AL-KHALEEJ TRADER", voyage: "26/11", bl: "GMN-CP-26-0711",
  charter: { date: "2026-10-25", owners: OWNERS.ar },
  invoiceNo: "NTS-INV-26-0239", proformaNo: "NTS-PI-26-0239", marks: "حزم بلا علامات، بطاقة المصنع على كل حزمة",
  lines: [
    { desc: "حديد تسليح مشكّل، قطر 12 مم، طول 12 م، درجة B500B", hs: "7214200000", unit: "طن", qty: 1600, price: 2450, origin: "SA", packages: 800, net: 1600000, gross: 1600000 },
    { desc: "حديد تسليح مشكّل، قطر 16 مم، طول 12 م، درجة B500B", hs: "7214200000", unit: "طن", qty: 1400, price: 2420, origin: "SA", packages: 700, net: 1400000, gross: 1400000 },
  ],
  coo: { number: "ECC-EAEU-26-41022", chamber: "وزارة الصناعة والثروة المعدنية" },
  weight: { number: "SGS-DW-26-77104", body: "SGS، الجبيل", date: "2026-11-05" },
  credit: { number: "STB-ILC-26-1139", days: 21, latest: "2026-11-20", expiry: "2026-12-15" },
  dates: { pi: "2026-10-20", lc: "2026-10-26", inv: "2026-11-04", coo: "2026-11-04", bl: "2026-11-05", eta: "2026-11-08", do: "2026-11-08" },
});

/** 40: stainless kitchenware made in China, on one multimodal bill from Shanghai through Dammam to Pogranichny, under the
 * bank's credit; the invoice is made out to another company. */
const S40 = totals({
  key: "40-adawat-matbakh-mutaaddid-wasait", title: "40. أدوات مطبخ صينية بسند شحن متعدد الوسائط عبر الدمام، اعتماد مستندي (صعبة)", level: "صعبة", goods: "أدوات مطبخ من الصلب المقاوم للصدأ",
  pol: "ميناء شنغهاي، الصين (CNSHA)", via: "ميناء الملك عبدالعزيز، الدمام (SADMM)", pod: "منفذ بوغرانيتشني، روسيا", place: "جدة", incoterm: "CPT منفذ بوغرانيتشني", currency: "USD",
  producer: { ar: "شركة تشجيانغ جينهوا لأدوات المطبخ", name: "Zhejiang Jinhua Kitchenware Co., Ltd.", addr: ["Yongkang, Jinhua, Zhejiang", "China"] },
  carrier: MTO, vessel: "PACIFIC HARMONY", voyage: "2646W", container: container("POCU", "264911"), seal: "PO2646310", fbl: "AJF-FBL-26-1840", ocean: POC,
  invoiceNo: "NTS-INV-26-0240", proformaNo: "NTS-PI-26-0240", plNo: "NTS-PL-26-0240", marks: "NOUR / RUSSIA / NTS-0240 / 1-880",
  badBuyer: { ar: "مؤسسة نور للتجارة العامة", name: "Nour General Trading Est.", addr: ["خيمكي، شارع تونس", "روسيا"] },
  lines: [
    { desc: "طقم قدور طبخ من الصلب المقاوم للصدأ، 10 قطع", hs: "7323930000", unit: "طقم", qty: 2400, price: 26.5, origin: "CN", packages: 600, net: 14400, gross: 15600 },
    { desc: "صينية تقديم من الصلب المقاوم للصدأ، 45 سم", hs: "7323930000", unit: "قطعة", qty: 6000, price: 3.4, origin: "CN", packages: 280, net: 5400, gross: 5900 },
  ],
  credit: { number: "STB-ILC-26-1140", days: 21, latest: "2026-11-25", expiry: "2026-12-20" },
  // the goods enter the EAEU at Dammam in transit, the duty suspended there: Russia collects it on arrival
  transit: { number: "SA-DMM-TRN-2026-6630418", office: "جمرك ميناء الملك عبدالعزيز بالدمام", date: "2026-11-08" },
  dates: { pi: "2026-10-12", lc: "2026-10-16", inv: "2026-10-27", board: "2026-10-28", eta: "2026-11-12", do: "2026-11-12" },
});

/** 41: polyethylene bags and film by sea, documents against payment, an eBL Nour shipping issues in Sila; the
 * certificate of origin is the general one, not the EAEU one. */
const S41 = totals({
  key: "41-akyas-bahri-tahsil-ebl", title: "41. أكياس وأفلام بلاستيكية بحراً، تحصيل مقابل الدفع وسند شحن إلكتروني (صعبة جداً)", level: "صعبة جداً", goods: "أكياس وأفلام من البولي إيثيلين",
  pol: "ميناء الملك عبدالعزيز، الدمام (SADMM)", pod: "ميناء سانت بطرسبرغ، روسيا (RULED)", place: "جدة", incoterm: "CFR ميناء سانت بطرسبرغ", currency: "SAR",
  producer: { ar: "مصنع الدمام للمنتجات البلاستيكية", name: "Dammam Plastic Products Factory", addr: ["المدينة الصناعية الأولى، الدمام", "المملكة العربية السعودية"] },
  carrier: NOUR_LINE, vessel: "NOUR SPIRIT", voyage: "2650E", containers: [container("NOUU", "265011"), container("NOUU", "265029")], seal: "NS2650301", ebl: "NSH-EBL-26-0241",
  invoiceNo: "NTS-INV-26-0241", proformaNo: "NTS-PI-26-0241", plNo: "NTS-PL-26-0241", marks: "NOUR / RUSSIA / NTS-0241 / 1-1200",
  lines: [
    { desc: "أكياس تسوّق من البولي إيثيلين، مطبوعة", hs: "3923210000", unit: "كغ", qty: 18000, price: 7.2, origin: "SA", packages: 720, net: 18000, gross: 18900 },
    { desc: "أفلام تغليف من البولي إيثيلين، 23 ميكرون", hs: "3920102300", unit: "كغ", qty: 12000, price: 6.4, origin: "SA", packages: 480, net: 12000, gross: 12700 },
  ],
  coo: { number: "ECC-EAEU-26-41108", chamber: "وزارة الصناعة والثروة المعدنية", general: "ECC-COO-26-88213", generalBy: "غرفة الشرقية" },
  collection: { ref: "STB-OC-26-0741" },
  dates: { pi: "2026-10-28", inv: "2026-11-03", coo: "2026-11-03", board: "2026-11-05", advice: "2026-11-07", eta: "2026-11-10", do: "2026-11-09" },
});

/** 42: steel doors in two sailings under one credit that allows partial shipments, paper bills to the bank's order;
 * the second invoice is more than the credit has left. */
const S42 = totals({
  key: "42-abwab-hadeed-shuhnatan-itimad", title: "42. أبواب حديدية على شحنتين بموجب اعتماد مستندي واحد (الأصعب)", level: "الأصعب", goods: "أبواب حديدية",
  pol: "ميناء الملك عبدالعزيز، الدمام (SADMM)", pod: "ميناء سانت بطرسبرغ، روسيا (RULED)", place: "جدة", incoterm: "CFR ميناء سانت بطرسبرغ", currency: "SAR",
  producer: { ar: "مصنع الرياض للأبواب الحديدية", name: "Riyadh Steel Doors Factory", addr: ["المدينة الصناعية الثالثة، الرياض", "المملكة العربية السعودية"] },
  carrier: AGC, proformaNo: "NTS-PI-26-0242",
  lines: [
    { desc: "باب حديد مفرد مع الإطار، 90 × 210 سم", hs: "7308300000", unit: "قطعة", qty: 1600, price: 520, origin: "SA", packages: 1600, net: 72000, gross: 76800 },
    { desc: "باب حديد مزدوج مع الإطار، 160 × 210 سم", hs: "7308300000", unit: "قطعة", qty: 600, price: 940, origin: "SA", packages: 600, net: 45000, gross: 47400 },
  ],
  credit: { number: "STB-ILC-26-1142", days: 21, latest: "2026-12-10", expiry: "2027-01-05" },
  parts: [
    { invoiceNo: "NTS-INV-26-0242A", plNo: "NTS-PL-26-0242A", coo: "ECC-EAEU-26-41133", marks: "NOUR / RUSSIA / NTS-0242A / 1-1100", qtys: [800, 300], vessel: "GULF CREST", voyage: "2649S",
      containers: [container("AGLU", "264934"), container("AGLU", "264942"), container("AGLU", "264950")], seal: "AG2649620", bl: "AGCL26DMM05470",
      dates: { inv: "2026-11-02", coo: "2026-11-02", bl: "2026-11-03", eta: "2026-11-08", do: "2026-11-08" } },
    { invoiceNo: "NTS-INV-26-0242B", plNo: "NTS-PL-26-0242B", coo: "ECC-EAEU-26-41180", marks: "NOUR / RUSSIA / NTS-0242B / 1-1100", qtys: [800, 300], vessel: "GULF PEARL", voyage: "2650K",
      containers: [container("AGLU", "265016"), container("AGLU", "265024"), container("AGLU", "265032")], seal: "AG2650207", bl: "AGCL26DMM05512", badPrice: 980,
      dates: { inv: "2026-11-07", coo: "2026-11-07", bl: "2026-11-08", eta: "2026-11-13", do: "2026-11-12" } },
  ],
  dates: { pi: "2026-10-19", lc: "2026-10-23" },
});
for (const p of S42.parts) Object.assign(p, part(S42, p.qtys));

module.exports = { S33, S34, S35, S36, S37, S38, S39, S40, S41, S42, OWNERS, MTO, AIRLINE_CN, NOUR_LINE, part };
