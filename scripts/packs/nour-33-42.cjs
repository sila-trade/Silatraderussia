// Tawfiq's manual runs, packs 33 to 42, all in Arabic, on his companies on the site, as packs 20 to 32: two easy, then
// each harder than the last, over the configurations packs 17 to 32 left out. Nour test supplier (a Saudi trading house
// in Jeddah) sells to Nour Trading Co, cleared by his brokerage; his carrier, Nour shipping, is the shipping agent at
// Saint Petersburg, the line Nour books under FOB (36) and the line that issues the eBL (41); his bank is Sila's test bank on
// its link. The papers are made with packs 17 to 32's builders; the facts are in nour-33-42-data.cjs, which the replay
// through Sila's rules reads too (server/test/packs-33-42.test.ts). Each planted defect is one a fixed rule in Sila
// checks, beside its corrected copy:
//  33 (easy) bed linen and towels by sea, open account, a paper bill released by telex at origin: the towels' price on
//     the invoice isn't the proforma's;
//  34 (easy) leather handbags by air, CIP with the supplier's insurance: the air waybill's check digit is wrong;
//  35 rugs by road, DDP, the supplier arranging the clearance and naming the brokerage: the invoice carries pack 33's
//     number;
//  36 irons and toasters by sea, FOB: Nour books the freight with Nour shipping, paid in advance: the G-mark certificate
//     runs out before the goods arrive;
//  37 gypsum boards in two trucks under one invoice (partial shipments): the second truck's packing list lists more
//     boards than the invoice has left;
//  38 wireless routers flown from Shenzhen: Roskomnadzor's type approval misses one model;
//  39 rebar in bulk on a chartered vessel to Novorossiysk, under a credit: the bill doesn't say it is subject to the charter
//     party;
//  40 Chinese kitchenware on one multimodal bill through Dammam, under a credit: the invoice made out to another company;
//  41 plastic bags by sea, documents against payment, an eBL issued in Sila: the general certificate of origin, not the
//     EAEU one;
//  42 steel doors in two sailings under one credit that allows partial shipments: the second invoice over what the
//     credit has left.
// Everything is made up. The pack's layout is kit.cjs's (README.md in this folder).
//   node scripts/packs/nour-33-42.cjs <out dir>   (writes <out dir> and <out dir>.zip)
const path = require("path");
const { num, arDay, writePack } = require("./kit.cjs");
const { AIR_AGENT, consignmentNote, airWaybill, certificate, russiaPaper, airDeliveryOrder } = require("./nour-17-19.cjs");
const N = require("./nour-20-22.cjs");
const T = require("./nour-23-32.cjs");
const D = require("./nour-33-42-data.cjs");
const { SUPPLIER, IMPORTER, BANK, BROKER, SHIPPING, CUR, money, pty, issuer, proforma, invoice, packingList, gccOrigin, billOfLading,
  deliveryOrder, collectionAdvice, letterOfCredit, insurance, deal, lineRows, bankRow, agentRow, arrivedRow } = N;
const { OPEN, ADVANCE, DP, LC, transferCopy, cmrOf, awbOf, banksRow, creditRow, proformaRow, cooRow, brokerRow } = T;
const { S33, S34, S35, S36, S37, S38, S39, S40, S41, S42, OWNERS, MTO } = D;
const day = arDay;
void consignmentNote; void airWaybill;

// ------------------------------------------------------------------ the papers packs 17 to 32 didn't need

/** A paper bill's copy once its originals are surrendered at the carrier's office at origin (a telex release). */
function surrenderedBill(f) {
  const b = billOfLading(f);
  return {
    ...b, subtitle: "Bill of lading · نسخة · سُلّمت الأصول في بلد الشحن",
    meta: b.meta.map(([k, v]) => [k, k === "عدد الأصول" ? `3 (ثلاثة)، سُلّمت كلها في الدمام في ${day(f.dates.telex)}` : v]),
    cert: `${b.cert} سُلّمت الأصول الثلاثة في مكتبنا بالدمام، وأُبلغ وكيلنا في روسيا بالإفراج البرقي ${f.telex.ref}: تُسلَّم البضاعة إلى المرسل إليه دون تقديم أصل.`,
    stamp: { text: `${f.carrier.ar} · أصول مسلّمة (إفراج برقي)`, color: "#a11a1a" },
  };
}
/** The insurance certificate for goods by air: Institute Cargo Clauses (Air), 110% of the invoice, from the carrier's
 * acceptance at the airport of departure. */
function airInsurance(f) {
  const b = insurance({ ...f, vessel: "", voyage: "", dates: { ...f.dates, board: f.dates.awb } }, { late: false, payee: pty(IMPORTER) });
  return {
    ...b, title: "شهادة تأمين نقل جوي", subtitle: "Air cargo insurance certificate",
    meta: b.meta.map(([k, v]) => [k, k === "الشروط" ? "شروط المجمع لتأمين البضائع (الشحن الجوي)" : v]),
    meta2: [["الرحلة", f.flight], ["من", f.pol], ["إلى", f.pod], ["سريان التغطية", `من تسليم البضاعة للناقل في جدة، ${day(f.dates.awb)}، حتى مستودع المرسل إليه`]],
    cert: "نؤمّن البضاعة الموصوفة أعلاه وفق الشروط المذكورة، وتسري التغطية من تسليمها للناقل في مطار المغادرة.",
  };
}
/** The invoice under DDP: its prices delivered to the importer's warehouse, cleared; the part of them after import
 * shown apart, which customs doesn't value. */
function ddpInvoice(f, o) {
  const b = invoice(f, o);
  return { ...b, meta2: [...b.meta2, ["يشمل السعر بعد الاستيراد", `التوصيل من منفذ بوغرانيتشني إلى مستودع المشتري: ${money(f, f.afterImport)}. ولا رسوم جمركية في روسيا (منشأ خليجي)`]] };
}
/** A bill marked freight collect: under FOB the buyer pays the line, at destination. */
function freightCollectBill(f) {
  const b = billOfLading(f);
  return {
    ...b, meta: b.meta.map(([k, v]) => [k, k === "أجور الشحن" ? "تُدفع في ميناء التفريغ (Freight collect)" : v]),
    cert: `${b.cert} أجور الشحن على المرسل إليه، تُدفع لوكيلنا في روسيا.`,
  };
}
/** The line's freight invoice to the importer, who booked the carriage under FOB. */
function freightInvoice(f) {
  const c = f.carrier;
  return {
    rtl: true, issuer: issuer(c, "ف", ["الوكيل الملاحي في ميناء سانت بطرسبرغ"]), title: "فاتورة الشحن", subtitle: "Freight invoice",
    meta: [["رقم الفاتورة", f.freight.number], ["التاريخ", day(f.dates.fi)], ["سند الشحن", f.bl], ["السفينة / الرحلة", `${f.vessel} ${f.voyage}`]],
    parties: [{ label: "إلى", lines: pty(IMPORTER) }],
    table: { cols: [["البيان", "l"], ["المبلغ", "r"]], rows: [
      [`أجور الشحن البحري، حاوية 40 قدم ${f.container}، من ${f.pol} إلى ${f.pod}`, num(f.freight.amount - 900)],
      ["رسوم معالجة المستندات وإصدار إذن التسليم", num(900)],
    ], foot: [{ text: `الإجمالي (${CUR[f.currency]})` }, num(f.freight.amount)] },
    cert: "تُدفع هذه الفاتورة قبل إصدار إذن التسليم.",
    signer: { name: "قسم الحسابات", role: c.ar }, place: "روسيا", date: f.dates.fi, stamp: { text: `${c.ar} · فاتورة`, color: c.color },
  };
}
/** The Gulf type-examination certificate (G-mark) for the models, as pack 29 prints it. */
const gmarkCert = (f, c) => certificate(f, { title: "شهادة فحص النوع الخليجية (علامة G)", subtitle: "Gulf type-examination certificate", number: c.number, date: c.date, body: f.gmark.body, color: "#283593",
  lines: ["جهة مقبولة لدى هيئة التقييس لدول مجلس التعاون", "جدة، المملكة العربية السعودية"], extra: [["مرجع التحقق", c.gcts], ["سارية حتى", day(c.until)]],
  table: { cols: [["الطراز", "l"], ["المنتج", "l"]], rows: f.lines.map((l) => [l.model, l.desc]) },
  text: "فُحص النوع وفق اللائحة الفنية الخليجية للأجهزة والمعدات الكهربائية منخفضة الجهد، ووُجد مطابقاً، ويجوز وضع علامة المطابقة الخليجية (G) عليه طوال سريان الشهادة." });
/** One truck's part of an invoice shipped in parts, as the papers print it. */
const truckFile = (f, t, lines = t.lines) => {
  const p = lines === t.lines ? t : t.badPart;
  return { ...f, ...t, lines, packages: p.packages, net: p.net, gross: p.gross, vessel: "شاحنة", voyage: t.plate, dates: { ...f.dates, inv: t.cmrDate, coo: t.cmrDate, cmr: t.cmrDate, eta: t.eta } };
};
/** A charter party bill of lading for goods in bulk; without `cp`, on the owners' liner form, which names no charter
 * party (UCP 600 Art. 22 a). */
function charterBill(f, { cp } = {}) {
  const c = f.carrier;
  return {
    rtl: true, issuer: issuer(c, "خ", ["المالك والناقل"]), title: cp ? "سند شحن بموجب مشارطة إيجار" : "سند شحن",
    subtitle: cp ? "Charter party bill of lading · تُستعمل مع مشارطات الإيجار · أصلي" : "Bill of lading · أصلي",
    meta: [["رقم السند", f.bl], ["تاريخ الشحن على متن السفينة", day(f.dates.bl)], ["أجور الشحن", cp ? `تُدفع حسب مشارطة الإيجار المؤرخة ${day(cp)}` : "مدفوعة مقدماً"], ["عدد الأصول", "3 (ثلاثة)"]],
    meta2: [["السفينة / الرحلة", `${f.vessel} ${f.voyage}`], ["ميناء الشحن", f.pol], ["ميناء التفريغ", f.pod], ["الوصول المتوقع", day(f.dates.eta)]],
    parties: [{ label: "الشاحن", lines: pty(SUPPLIER) }, { label: "المرسل إليه", lines: [`لأمر ${BANK.ar} (To order of ${BANK.name})`] }, { label: "الطرف المُخطَر", lines: pty(IMPORTER) }],
    table: { cols: [["العلامات", "l"], ["الحزم", "r"], ["وصف البضاعة", "l"], ["الوزن كغ", "r"]],
      rows: f.lines.map((l) => [f.marks, `${num(l.packages, 0)} حزمة`, `سائبة في العنابر: ${l.desc}، ${num(l.qty, 0)} ${l.unit}`, num(l.gross, 0)]),
      foot: [{ text: "الإجمالي" }, `${num(f.packages, 0)} حزمة`, `${num(f.lines.reduce((a, l) => a + l.qty, 0), 0)} طن`, num(f.gross, 0)] },
    cert: cp ? `شُحنت على متن السفينة بحالة ظاهرية سليمة البضاعة الموصوفة أعلاه لنقلها إلى ميناء التفريغ. يخضع هذا السند لمشارطة الإيجار المؤرخة ${day(cp)} بين ${f.charter.owners} و${SUPPLIER.ar}، وتسري عليه جميع شروطها وأحكامها، بما فيها شرط التحكيم.`
      : "شُحنت على متن السفينة بحالة ظاهرية سليمة البضاعة الموصوفة أعلاه لنقلها إلى ميناء التفريغ. تُسلَّم البضاعة مقابل أصل واحد مظهّر حسب الأصول.",
    signer: { name: "الربان", role: `عن المالك، ${c.ar}` }, place: "الجبيل", date: f.dates.bl, stamp: { text: `${c.ar} · شُحنت على المتن`, color: c.color },
  };
}
/** The FIATA multimodal bill (FBL) the forwarder issues as the multimodal transport operator: by sea from Shanghai to
 * Dammam, then by truck to Pogranichny, one document from origin. */
function multimodalBill(f) {
  const c = f.carrier;
  return {
    rtl: true, issuer: issuer(c, "ج", ["متعهد نقل متعدد الوسائط، عضو فياتا"]), title: "سند الشحن متعدد الوسائط (فياتا)", subtitle: "FIATA multimodal transport bill of lading (FBL) · قابل للتداول · أصلي",
    meta: [["رقم السند", f.fbl], ["تاريخ الشحن على متن السفينة", day(f.dates.board)], ["أجور النقل", "مدفوعة مقدماً حتى مكان التسليم"], ["عدد الأصول", "3 (ثلاثة)"]],
    meta2: [["مكان الاستلام", "شنغهاي، الصين"], ["ميناء الشحن", f.pol], ["السفينة / الرحلة", `${f.vessel} ${f.voyage} (${f.ocean.ar})`], ["ميناء التفريغ", f.via], ["مكان التسليم", `${f.pod}، بالشاحنة من الدمام`]],
    parties: [{ label: "الشاحن", lines: pty(SUPPLIER) }, { label: "المرسل إليه", lines: [`لأمر ${BANK.ar} (To order of ${BANK.name})`] }, { label: "الطرف المُخطَر", lines: pty(IMPORTER) }],
    table: { cols: [["الحاوية / الختم", "l"], ["العلامات", "l"], ["الطرود", "r"], ["وصف البضاعة", "l"], ["القائم كغ", "r"]],
      rows: [[`${f.container} / ${f.seal}`, f.marks, `${num(f.packages, 0)} كرتون`, `حاوية 40 قدم يقال إنها تحتوي: ${f.goods}`, num(f.gross, 0)]] },
    cert: "استُلمت البضاعة بحالة ظاهرية سليمة لنقلها بالوسائط المذكورة وتسليمها في مكان التسليم. يتحمّل متعهد النقل متعدد الوسائط المسؤولية عن الرحلة كلها، وفق شروط سند فياتا. تُسلَّم البضاعة مقابل أصل واحد مظهّر حسب الأصول.",
    signer: { name: "قسم العمليات", role: `متعهد النقل متعدد الوسائط، ${c.ar}` }, place: "الدمام", date: f.dates.board, stamp: { text: `${c.ar} · شُحنت على المتن`, color: c.color },
  };
}
/** The Saudi customs declaration at the EAEU's first point of entry for goods in transit to Russia: the duty suspended
 * there, Russia collects it (ТК ЕАЭС, гл. 22, customs transit). */
function transitDeclaration(f) {
  const t = f.transit;
  return {
    rtl: true, issuer: { name: "هيئة الزكاة والضريبة والجمارك", lines: ["Zakat, Tax and Customs Authority", t.office, "المملكة العربية السعودية"], color: "#1b5e20", mark: "ج" },
    title: "البيان الجمركي في منفذ الدخول الأول", subtitle: "Customs declaration at the first point of entry · عبور (ترانزيت)",
    meta: [["رقم البيان", t.number], ["التاريخ", day(t.date)], ["المنفذ", t.office], ["نوع البيان", "عبور إلى روسيا عبر منفذ الخفجي"]],
    meta2: [["الناقل", MTO.ar], ["بلد المنشأ", "الصين"], ["الرسوم الجمركية", "معلّقة: تُستوفى في بلد المقصد (روسيا)"]],
    parties: [{ label: "المصرِّح", lines: pty(MTO) }, { label: "المرسل إليه", lines: pty(IMPORTER) }],
    table: { cols: [["البضاعة", "l"], ["البند", "l"], ["المنشأ", "l"], ["الكمية", "r"]], rows: f.lines.map((l) => [l.desc, l.hs.slice(0, 6), "الصين", `${num(l.qty, 0)} ${l.unit}`]) },
    cert: "تعبر البضاعة أعلاه الأراضي السعودية تحت الرقابة الجمركية إلى روسيا، دون استيفاء الرسوم في منفذ الدخول الأول.",
    signer: { name: "مأمور الجمرك", role: t.office }, place: "الدمام", date: t.date, stamp: { text: "هيئة الزكاة والضريبة والجمارك · عبور", color: "#1b5e20" }, qr: `تحقق ${t.number}`,
  };
}
/** The invoice under a credit, made out to the buyer it names: `buyer` (a defect: another company than the applicant). */
function invoiceTo(f, o, buyer) {
  const b = invoice(f, o);
  return buyer ? { ...b, parties: b.parties.map((p) => p.label === "المشتري / المرسل إليه" ? { ...p, lines: pty(buyer) } : p) } : b;
}
/** The general (non-preferential) certificate of origin a chamber issues for any export: not the CT-1 certificate of
 * origin for national products, which alone gives duty-free entry between EAEU States. */
function generalOrigin(f) {
  const c = gccOrigin(f, { number: f.coo.general, chamber: f.coo.generalBy, color: "#5d4037" });
  return {
    ...c, issuer: { ...c.issuer, lines: ["شهادة منشأ", "المملكة العربية السعودية"], mark: "غ" }, title: "شهادة منشأ", subtitle: "Certificate of origin · عامة",
    cert: "تشهد الغرفة بأن البضاعة الموصوفة أعلاه من منشأ المملكة العربية السعودية، وفق الفاتورة المقدمة إليها.",
  };
}
/** The credit as pack 22's builder prints it, with 43P as the credit says. */
function creditWith(f, o, partials) {
  const c = letterOfCredit(f, o);
  return { ...c, table: { ...c.table, rows: c.table.rows.map((r) => (r[0] === "43P" ? ["43P", "الشحن الجزئي", partials] : r)) } };
}
/** One sailing's papers under a credit with partial shipments: the part's own invoice, packing list, certificate, bill. */
const sailing = (f, p) => ({ ...f, ...p, coo: { number: p.coo, chamber: "وزارة الصناعة والثروة المعدنية" }, dates: { ...f.dates, ...p.dates } });

// ------------------------------------------------------------------ the select sheets, in Arabic (the screens' Arabic words)

const originalsRow = (how) => ["الصفقة", "تحت «سند شحن ورقي»: الأصول", how];
const containersRow = ["الصفقة", "تحت «سند شحن ورقي»", "في حاويات"];
// the clearance left to the supplier under DDP: it names the brokerage from its request link
const bySupplier = (rows) => rows.map((r) => (r[1] === "من يرتّب التخليص الجمركي؟" ? ["المخلّص", "من يرتّب التخليص الجمركي؟", "«أو يرتّبه طرف آخر»: المورد"] : r));

const SELECT33 = {
  rtl: true, title: S33.title,
  sub: `أسهل العشر: بحراً بسند شحن ورقي لا يحمله بنك، تُسلّم المورّدة أصوله في الدمام (إفراج برقي) فلا يُرسل أي أصل. تبيع ${SUPPLIER.name} مفارش أسرّة ومناشف قطنية من صنع الرياض إلى ${IMPORTER.name}، CFR ميناء سانت بطرسبرغ، ${money(S33, S33.total)}، تُدفع خلال 30 يوماً. منتجات وطنية خليجية: لا رسوم بشهادة منشأ خليجية.`,
  sections: [
    { heading: `شحنة جديدة، باسم ${IMPORTER.name}`, rows: deal(S33, { pay: "الحساب المفتوح", doc: "سند شحن ورقي", after: [containersRow, originalsRow("إفراج برقي")] }) },
    { heading: "ما تسأله صلة لاحقاً", rows: [
      proformaRow(S33), bankRow, ...lineRows(S33),
      ["الفاتورة: سعر المنشفة", `في الأصل ${num(S33.badPrice)} والإجمالي ${num(330000 + 12000)}، وفي المصحح ${num(S33.lines[1].price)} والإجمالي ${num(S33.total)}، كما في الفاتورة المبدئية`],
      ["الفاتورة: علامات الشحن", S33.marks],
      cooRow(S33),
      ["سند الشحن", `${S33.bl}؛ المرسل إليه ${IMPORTER.name}؛ الحاوية ${S33.container}؛ الشحن ${day(S33.dates.bl)}؛ الوصول ${day(S33.dates.eta)}؛ الأصول سُلّمت في الدمام (إفراج برقي ${S33.telex.ref})`],
      agentRow, arrivedRow("05"),
    ] },
    { heading: "من يرفع كل ملف", rows: [
      [SUPPLIER.name, "01 الفاتورة المبدئية، 02 ← 02 المصحح الفاتورة التجارية، 03 شهادة المنشأ الخليجية، 04 سند الشحن (نسخة الأصول المسلّمة)"],
      [SHIPPING, "05 إذن التسليم (من رابطه، بعد أن تسمّوه)"],
      brokerRow(),
    ] },
    { heading: "ما يجب أن تكتشفه صلة", rows: [
      ["02 الفاتورة الأصلية", `الفاتورة تطابق الفاتورة المبدئية: البند 2 سعر الوحدة ${num(S33.badPrice)} في الفاتورة و${num(S33.lines[1].price)} في الفاتورة المبدئية. تنبيه لا يوقف الملف: تصحّح المورّدة الفاتورة، أو تؤكدون أن السعر الجديد متفق عليه`],
      ["02 الفاتورة المصححة", "يمر فحص «الفاتورة تطابق الفاتورة المبدئية»"],
      ["الأصول", "لا يُطلب إرسال أصول: يصدر الوكيل إذن التسليم بعد إفراج الخط"],
    ] },
  ],
};

const SELECT34 = {
  rtl: true, title: S34.title,
  sub: `سهلة: جواً، والمورّدة تدفع الشحن والتأمين حتى مطار روسيا (CIP). تبيع ${SUPPLIER.name} حقائب يد ومحافظ جلدية من صنع جدة إلى ${IMPORTER.name}، ${money(S34, S34.total)}، تُدفع خلال 30 يوماً من تاريخ وثيقة الشحن الجوي. منتجات وطنية خليجية: لا رسوم بشهادة منشأ خليجية.`,
  sections: [
    { heading: `شحنة جديدة، باسم ${IMPORTER.name}`, rows: deal(S34, { pay: "الحساب المفتوح", how: "جوي", post: "مطار شيريميتيفو" }) },
    { heading: "ما تسأله صلة لاحقاً", rows: [
      proformaRow(S34), bankRow, ...lineRows(S34),
      ["الفاتورة: علامات الشحن", S34.marks],
      cooRow(S34),
      ["شهادة التأمين", `${S34.insurance.number}، ${money(S34, S34.insurance.sum)} (110%)، مؤرخة ${day(S34.dates.ins)}، تسري من تسليم البضاعة للناقل ${day(S34.dates.awb)}`],
      ["وثيقة الشحن الجوي", `في الأصل ${S34.badAwb}، وفي المصحح ${S34.awb}؛ الرحلة ${S34.flight}؛ ${num(S34.packages, 0)} طرداً، ${num(S34.gross, 0)} كغ؛ المرسل إليه ${IMPORTER.name}؛ ${day(S34.dates.awb)}`],
      [`${IMPORTER.name}: إذن التسليم`, `ترفعونه أنتم بعد الوصول: ${AIR_AGENT.ar}، KACS-DO-26-31402`],
    ] },
    { heading: "من يرفع كل ملف", rows: [
      [SUPPLIER.name, "01 الفاتورة المبدئية، 02 الفاتورة التجارية، 03 شهادة المنشأ الخليجية، 04 شهادة التأمين، 05 ← 05 المصحح وثيقة الشحن الجوي"],
      [IMPORTER.name, "06 إذن التسليم"],
      brokerRow(),
    ] },
    { heading: "ما يجب أن تكتشفه صلة", rows: [
      ["05 وثيقة الشحن الجوي الأصلية", `مراجع النقل سليمة: وثيقة الشحن الجوي ${S34.badAwb}: رقمها الأخير يجب أن يكون ${2240829 % 7} (تنبيه: رقم بخانة تحقق خاطئة لا يطابق بيان الناقل)`],
      ["05 وثيقة الشحن الجوي المصححة", "يمر فحص «مراجع النقل سليمة»"],
    ] },
  ],
};

const SELECT35 = {
  rtl: true, title: S35.title,
  sub: `متوسطة: DDP، تسلّم المورّدة السجاد في مستودعكم مخلّصاً، فهي التي ترتّب التخليص وتسمّي المخلّص من رابط طلبها، ويبقى البيان باسمكم. تبيع ${SUPPLIER.name} سجاداً آلياً وسجاد صلاة من صنع الدمام إلى ${IMPORTER.name}، ${money(S35, S35.total)} منها ${money(S35, S35.afterImport)} للتوصيل بعد الاستيراد. أنهوا الحزمة 33 أولاً: تأتي الفاتورة هنا أولاً برقم فاتورة الحزمة 33.`,
  sections: [
    { heading: `شحنة جديدة، باسم ${IMPORTER.name}`, rows: bySupplier(deal(S35, { pay: "الحساب المفتوح", how: "بري", doc: "سند النقل البري", post: "منفذ بوغرانيتشني" })) },
    { heading: "ما تسأله صلة لاحقاً", rows: [
      [`${SUPPLIER.name} (من رابط طلبها): المخلّص`, `تسمّي ${BROKER}. وهو مخلّصكم بالفعل: تصله الشحنة فيقبلها، دون توقيع جديد`],
      proformaRow(S35), bankRow, ...lineRows(S35),
      ["الفاتورة: الرقم", `في الأصل ${S35.badNo} (رقم فاتورة الحزمة 33)، وفي المصحح ${S35.invoiceNo}`],
      ["الفاتورة: ما بعد الاستيراد", `التوصيل من المنفذ إلى المستودع ${money(S35, S35.afterImport)}، يُذكر منفصلاً فلا يدخل في القيمة الجمركية`],
      ["الفاتورة: علامات الشحن", S35.marks],
      cooRow(S35),
      ["سند النقل البري", `${S35.cmr}؛ الشاحنة ${S35.plate}؛ المرسل إليه ${IMPORTER.name}؛ التحميل ${day(S35.dates.cmr)}؛ الوصول إلى المنفذ ${day(S35.dates.eta)}`],
    ] },
    { heading: "من يرفع كل ملف", rows: [
      [SUPPLIER.name, "تسمية المخلّص (لا ملف)، 01 الفاتورة المبدئية، 02 ← 02 المصحح الفاتورة التجارية، 03 شهادة المنشأ الخليجية، 04 سند النقل البري"],
      brokerRow(),
    ] },
    { heading: "ما يجب أن تكتشفه صلة", rows: [
      ["02 الفاتورة الأصلية", `المستندات غير مستخدمة في ملف آخر: يحمل ملف الحزمة 33 أيضاً الفاتورة ${S35.badNo}`],
      ["02 الفاتورة المصححة", "يمر فحص «المستندات غير مستخدمة في ملف آخر»"],
      ["القيمة", `تُحسم ${money(S35, S35.afterImport)} من قيمة الفاتورة في البيان: تكلفة بعد الاستيراد`],
    ] },
  ],
};

const SELECT36 = {
  rtl: true, title: S36.title,
  sub: `متوسطة: FOB جدة، فأنتم تحجزون الشحن البحري مع ${SHIPPING} وتدفعون أجرته، والمورّدة تسلّم البضاعة على السفينة. تبيع ${SUPPLIER.name} مكاوي ومحمصات خبز من صنع جدة إلى ${IMPORTER.name}، ${money(S36, S36.total)} تدفعونها مقدّماً. أجهزة كهربائية منخفضة الجهد: شهادة فحص النوع الخليجية (علامة G) للطرازين، سارية عند الوصول.`,
  sections: [
    { heading: `شحنة جديدة، باسم ${IMPORTER.name}`, rows: [...deal(S36, { pay: "الدفع المقدّم", doc: "سند شحن ورقي", books: "تحجزون أنتم النقل", after: [containersRow, originalsRow("الأصول بالبريد السريع")] }).slice(0, -3),
      ["النقل", "وكيل شحنكم، إن كنتم قد حجزتم معه", `لا يوجد، أو ليس بعد (تحجزون مع ${SHIPPING} مباشرة)`], ...deal(S36, { pay: "", doc: "" }).slice(-3)] },
    { heading: "ما تسأله صلة لاحقاً", rows: [
      proformaRow(S36), bankRow,
      [`${IMPORTER.name}: تأكيد التحويل`, `${S36.transfer.ref}، ${day(S36.transfer.date)}، ${money(S36, S36.total)}، إلى الحساب ${SUPPLIER.bank.account}`],
      [`${SUPPLIER.name}: الدفعة`, "تؤكد وصول الدفعة، فتُطلب منها مستندات الشحن"],
      ...lineRows(S36, (l) => `الطراز ${l.model}`),
      cooRow(S36),
      ["شهادة علامة G: الرقم، المرجع، التاريخ، السريان، الطرازان", `في الأصل ${S36.gmark.old.number} (${S36.gmark.old.gcts})، ${day(S36.gmark.old.date)}، سارية حتى ${day(S36.gmark.old.until)}؛ وفي المصحح المجدّدة ${S36.gmark.number} (${S36.gmark.gcts})، ${day(S36.gmark.date)}، سارية حتى ${day(S36.gmark.until)}؛ الطرازان JH-IR22 وJH-TS10`],
      ["سند الشحن", `${S36.bl}، صادر عن ${SHIPPING}؛ المرسل إليه ${IMPORTER.name}؛ أجور الشحن تُدفع في الوصول؛ الحاوية ${S36.container}؛ الشحن ${day(S36.dates.bl)}؛ الوصول ${day(S36.dates.eta)}`],
      [`${IMPORTER.name}: فاتورة الشحن`, `${S36.freight.number}، ${day(S36.dates.fi)}، ${money(S36, S36.freight.amount)}: تُضاف إلى القيمة الجمركية (FOB)`],
      agentRow, arrivedRow("08"),
    ] },
    { heading: "من يرفع كل ملف", rows: [
      [SUPPLIER.name, "01 الفاتورة المبدئية، 03 الفاتورة التجارية، 04 شهادة المنشأ الخليجية، 05 ← 05 المصحح شهادة علامة G، 06 سند الشحن، ثم الأصول بالبريد السريع"],
      [IMPORTER.name, "02 تأكيد التحويل المصرفي، 07 فاتورة الشحن"],
      [SHIPPING, "08 إذن التسليم (من رابطه، بعد أن تسمّوه) مقابل أصل من سند الشحن"],
      brokerRow(),
    ] },
    { heading: "ما يجب أن تكتشفه صلة", rows: [
      ["05 شهادة علامة G الأصلية", `الشهادات سارية عند الوصول، وشهادة فحص النوع للطرازات سارية عند الوصول: الشهادة ${S36.gmark.old.number} تنتهي في ${day(S36.gmark.old.until)}، قبل وصول البضاعة في ${day(S36.dates.eta)}`],
      ["05 شهادة علامة G المصححة", "يمر الفحصان"],
      ["الشحن", "تحجزونه وتدفعونه أنتم: فاتورة الشحن مطلوبة منكم، لا من المورّدة"],
    ] },
  ],
};

const [TR1, TR2] = S37.trucks;
const SELECT37 = {
  rtl: true, title: S37.title,
  sub: `متوسطة: فاتورة واحدة تُشحن على شاحنتين، فلكل شاحنة ملفها في صلة، وقائمة تعبئة تذكر ما تحمله، وشهادة منشأ وسند نقل بري. تبيع ${SUPPLIER.name} ألواح جبس وبلاطات أسقف من صنع الرياض إلى ${IMPORTER.name}، DAP منفذ كاني-كورغان، ${money(S37, S37.total)}. تحمل كل شاحنة نصف الفاتورة؛ تأتي قائمة الشاحنة الثانية أولاً بأكثر مما بقي من الفاتورة.`,
  sections: [
    { heading: `شحنة جديدة، باسم ${IMPORTER.name}: ملف لكل شاحنة، بالإجابات نفسها`, rows: [...deal(S37, { pay: "الحساب المفتوح", how: "بري", doc: "سند النقل البري", post: "منفذ كاني-كورغان" }),
      ["الشاحنة الثانية", "شحنة جديدة أخرى بعد الأولى", "الإجابات نفسها"]] },
    { heading: "ما تسأله صلة لاحقاً", rows: [
      proformaRow(S37), ["الفاتورة المبدئية في الملف الثاني", "الفاتورة المبدئية نفسها"], bankRow, ...lineRows(S37),
      ["الفاتورة، في الملفين", `الفاتورة نفسها ${S37.invoiceNo}، ومعها «شحنة جزئية»: الفاتورة تشمل بضاعة أكثر مما تحمله هذه الشحنة`],
      ["قائمة التعبئة، الشاحنة الأولى", `${TR1.plNo}: ${num(TR1.lines[0].qty, 0)} م² ألواح و${num(TR1.lines[1].qty, 0)} م² بلاطات؛ ${num(TR1.packages, 0)} طبالي، ${num(TR1.gross, 0)} كغ`],
      ["شهادة المنشأ الخليجية، الشاحنة الأولى", `${TR1.coo}، وزارة الصناعة والثروة المعدنية، بكميات الشاحنة الأولى`],
      ["سند النقل البري، الشاحنة الأولى", `${TR1.cmr}؛ الشاحنة ${TR1.plate}؛ التحميل ${day(TR1.cmrDate)}؛ الوصول إلى المنفذ ${day(TR1.eta)}`],
      ["قائمة التعبئة، الشاحنة الثانية", `${TR2.plNo}: في الأصل ${num(TR2.bad[0], 0)} م² ألواح، وفي المصحح ${num(TR2.lines[0].qty, 0)} م²؛ و${num(TR2.lines[1].qty, 0)} م² بلاطات`],
      ["شهادة المنشأ الخليجية، الشاحنة الثانية", `${TR2.coo}، وزارة الصناعة والثروة المعدنية، بكميات الشاحنة الثانية`],
      ["سند النقل البري، الشاحنة الثانية", `${TR2.cmr}؛ الشاحنة ${TR2.plate}؛ التحميل ${day(TR2.cmrDate)}؛ الوصول إلى المنفذ ${day(TR2.eta)}`],
    ] },
    { heading: "من يرفع كل ملف", rows: [
      [`${SUPPLIER.name}، الملف الأول`, "01 الفاتورة المبدئية، 02 الفاتورة التجارية (شحنة جزئية)، 03 قائمة التعبئة، 04 شهادة المنشأ، 05 سند النقل البري: الشاحنة الأولى"],
      [`${SUPPLIER.name}، الملف الثاني`, "01 و02 نفسهما، 06 ← 06 المصحح قائمة التعبئة، 07 شهادة المنشأ، 08 سند النقل البري: الشاحنة الثانية"],
      brokerRow("في كل ملف، ويُعدّ لكل شاحنة بيانها"),
    ] },
    { heading: "ما يجب أن تكتشفه صلة", rows: [
      ["06 قائمة التعبئة الأصلية (الملف الثاني)", `المستندات غير مستخدمة في ملف آخر: ألواح الجبس العادية ${num(TR2.bad[0] + TR1.lines[0].qty, 0)} م² في هذه الشحنة الجزئية والشحنة السابقة، والفاتورة ${S37.invoiceNo} تذكر ${num(S37.lines[0].qty, 0)}`],
      ["06 قائمة التعبئة المصححة", "يمر الفحص: لا تتجاوز الشحنتان كميات الفاتورة"],
      ["القيمة", "يصرّح كل ملف بالجزء الذي تذكره قائمة تعبئته، بأسعار الفاتورة"],
    ] },
  ],
};

const SELECT38 = {
  rtl: true, title: S38.title,
  sub: `صعبة: أجهزة لاسلكية من صنع الصين تُشحن جواً من شنتشن مباشرة. تبيع ${SUPPLIER.name} موجّهات ونقاط وصول إلى ${IMPORTER.name}، CPT مطار شيريميتيفو، ${money(S38, S38.total)}، تُدفع خلال 45 يوماً. أجهزة اتصالات: اعتماد النوع من هيئة الاتصالات وتقنية المعلومات لكل طراز، وموافقة وزارة الإعلام (القطاع الهندسي)، وكلاهما عليكم. الرسوم: 0% (أجهزة اتصالات).`,
  sections: [
    { heading: `شحنة جديدة، باسم ${IMPORTER.name}`, rows: deal({ ...S38, from: "CN" }, { pay: "الحساب المفتوح", how: "جوي", post: "مطار شيريميتيفو" }) },
    { heading: "ما تسأله صلة لاحقاً", rows: [
      proformaRow(S38), bankRow, ...lineRows(S38, (l) => `الطراز ${l.model}`),
      ["الفاتورة: المنشأ", "الصين لكل بند: الفاتورة تذكر المنشأ وتشهد به، فلا تُطلب شهادة منشأ"],
      [`${IMPORTER.name}: اعتماد النوع`, `${S38.type.number}، ${day(S38.type.date)}، سارٍ حتى ${day(S38.type.until)}؛ في الأصل الطراز LX-AX3000 وحده، وفي المصحح LX-AX3000 وLX-MESH2`],
      [`${IMPORTER.name}: موافقة جهة`, `${S38.moi.number}، وزارة الإعلام، قطاع الشؤون الهندسية، ${day(S38.moi.date)}`],
      ["وثيقة الشحن الجوي", `${S38.awb}؛ الرحلة ${S38.flight}؛ ${num(S38.packages, 0)} طرداً، ${num(S38.gross, 0)} كغ؛ من شنتشن (CNSZX)؛ ${day(S38.dates.awb)}`],
      [`${IMPORTER.name}: إذن التسليم`, `ترفعونه بعد الوصول: ${AIR_AGENT.ar}، KACS-DO-26-31455`],
    ] },
    { heading: "من يرفع كل ملف", rows: [
      [SUPPLIER.name, "01 الفاتورة المبدئية، 02 الفاتورة التجارية، 05 وثيقة الشحن الجوي"],
      [IMPORTER.name, "03 ← 03 المصحح اعتماد النوع، 04 موافقة وزارة الإعلام، 06 إذن التسليم"],
      brokerRow(),
    ] },
    { heading: "ما يجب أن تكتشفه صلة", rows: [
      ["03 اعتماد النوع الأصلي", `اعتماد النوع للطرازات: اعتماد النوع ${S38.type.number} لا يشمل الطراز LX-MESH2 المذكور في الفاتورة`],
      ["03 اعتماد النوع المصحح", "يمر فحص «اعتماد النوع للطرازات»"],
    ] },
  ],
};

const SELECT39 = {
  rtl: true, title: S39.title,
  sub: `صعبة: بضاعة سائبة على سفينة مستأجرة، لا حاويات: يصدر المالك سند شحن بموجب مشارطة الإيجار، وترسل المورّدة شهادة وزن بدل قائمة التعبئة. تبيع ${SUPPLIER.name} ${num(3000, 0)} طن حديد تسليح من صنع الجبيل إلى ${IMPORTER.name}، CFR ميناء نوفوروسيسك، ${money(S39, S39.total)}، باعتماد مستندي وسند شحن لأمر البنك. يأتي السند أولاً على نموذج الخط العادي، لا يذكر مشارطة الإيجار.`,
  sections: [
    { heading: `شحنة جديدة، باسم ${IMPORTER.name}`, rows: deal(S39, { pay: "اعتماد مستندي", doc: "سند شحن ورقي", post: "ميناء نوفوروسيسك", after: [["الصفقة", "تحت «سند شحن ورقي»", "سائبة على سفينة مستأجرة"]], more: [["الصفقة", "تحت «اعتماد مستندي» (إن ظهر اختيار)", "اعتماد مستندي جديد"], ["الصفقة", "هل يموّلها بنككم؟", "دون تمويل"]] }) },
    { heading: "ما تسأله صلة لاحقاً", rows: [
      proformaRow(S39), bankRow, creditRow,
      [`${BANK.ar} (من رابطه): يصدر الاعتماد`, `يرفع 02 الاعتماد المستندي: ${S39.credit.number}، ${money(S39, S39.total)}، آخر موعد للشحن ${day(S39.credit.latest)}، الانتهاء ${day(S39.credit.expiry)}، الشحن الجزئي غير مسموح، التقديم خلال ${S39.credit.days} يوماً، سند الشحن لأمر البنك المصدر، المستندات: الفاتورة وشهادة الوزن وسند الشحن وشهادة المنشأ`],
      ...S39.lines.map((l) => [`بند الفاتورة: ${l.desc}`, `${l.hs}، المنشأ السعودية، ${num(l.qty, 0)} ${l.unit} بسعر ${num(l.price)}، ${num(l.packages, 0)} حزمة، ${num(l.gross, 0)} كغ`]),
      ["الفاتورة: رقم الاعتماد", S39.credit.number],
      cooRow(S39),
      ["شهادة الوزن", `${S39.weight.number}، ${S39.weight.body}، ${day(S39.weight.date)}، ${num(S39.gross, 0)} كغ`],
      ["سند الشحن", `${S39.bl}؛ السفينة ${S39.vessel} ${S39.voyage}؛ لأمر ${BANK.ar}؛ الشحن ${day(S39.dates.bl)}؛ الوصول ${day(S39.dates.eta)}؛ في الأصل لا يذكر مشارطة إيجار، وفي المصحح «خاضع لمشارطة الإيجار المؤرخة ${day(S39.charter.date)}»`],
      [`${SUPPLIER.name}: التقديم إلى البنك`, "تقدّم المستندات وترسل الأصول بالبريد السريع"],
      [`${BANK.ar}: الفحص`, "يجد السند الأول لا يذكر مشارطة الإيجار ويرفض مع السبب؛ ترفع المورّدة 06 المصحح وتقدّم من جديد؛ يدفع البنك ويظهّر السند إليكم"],
      agentRow, arrivedRow("07"),
    ] },
    { heading: "من يرفع كل ملف", rows: [
      [SUPPLIER.name, "01 الفاتورة المبدئية، 03 الفاتورة التجارية، 04 شهادة المنشأ الخليجية، 05 شهادة الوزن، 06 ← 06 المصحح سند الشحن"],
      [BANK.ar, "02 الاعتماد المستندي (من رابطه)"],
      [SHIPPING, "07 إذن التسليم (من رابطه) مقابل أصل من سند الشحن"],
      brokerRow("ويُعدّ البيان بعد أن يفرج البنك عن المستندات"),
    ] },
    { heading: "ما يجب أن تكتشفه صلة", rows: [
      ["06 سند الشحن الأصلي", "مشارطة الإيجار (في قائمة فحص البنك): لا يذكر سند الشحن أنه خاضع لمشارطة إيجار، كما يجب أن يذكر سند الشحن الصادر بموجب مشارطة إيجار (UCP 600، المادة 22)"],
      ["06 سند الشحن المصحح", `يمر: سند الشحن خاضع لمشارطة الإيجار المؤرخة ${day(S39.charter.date)}`],
      ["القرار", "الرفض والدفع قرارا البنك: تسجّلهما صلة بمرجعه"],
    ] },
  ],
};

const SELECT40 = {
  rtl: true, title: S40.title,
  sub: `صعبة: أدوات مطبخ من صنع الصين، بسند شحن واحد متعدد الوسائط (فياتا) يصدره ${MTO.ar}: بحراً من شنغهاي إلى الدمام، ثم بالشاحنة إلى بوغرانيتشني، عبوراً في السعودية دون رسوم هناك. تبيعها ${SUPPLIER.name} إلى ${IMPORTER.name}، CPT منفذ بوغرانيتشني، ${money(S40, S40.total)}، باعتماد مستندي. تأتي الفاتورة أولاً باسم شركة أخرى، لا باسم طالب فتح الاعتماد.`,
  sections: [
    { heading: `شحنة جديدة، باسم ${IMPORTER.name}`, rows: deal({ ...S40, from: "CN" }, { pay: "اعتماد مستندي", how: "بري", doc: "سند الشحن متعدد الوسائط", post: "منفذ بوغرانيتشني", more: [["الصفقة", "تحت «اعتماد مستندي» (إن ظهر اختيار)", "اعتماد مستندي جديد"], ["الصفقة", "هل يموّلها بنككم؟", "دون تمويل"]] }) },
    { heading: "ما تسأله صلة لاحقاً", rows: [
      proformaRow(S40), bankRow, creditRow,
      [`${BANK.ar} (من رابطه): يصدر الاعتماد`, `يرفع 02 الاعتماد المستندي: ${S40.credit.number}، ${money(S40, S40.total)}، آخر موعد للشحن ${day(S40.credit.latest)}، الانتهاء ${day(S40.credit.expiry)}، التقديم خلال ${S40.credit.days} يوماً، سند الشحن متعدد الوسائط لأمر البنك المصدر، المستندات: الفاتورة وقائمة التعبئة وسند الشحن`],
      ...lineRows(S40),
      ["الفاتورة: باسم", `في الأصل ${S40.badBuyer.ar} (${S40.badBuyer.name})، وفي المصحح ${IMPORTER.name}`],
      ["الفاتورة: رقم الاعتماد", S40.credit.number],
      ["الفاتورة: المنشأ", "الصين لكل بند: الفاتورة تذكر المنشأ وتشهد به، فلا تُطلب شهادة منشأ"],
      ["قائمة التعبئة", `${S40.plNo}، البنود كما في الفاتورة`],
      ["سند الشحن متعدد الوسائط", `${S40.fbl}، ${MTO.ar}؛ لأمر ${BANK.ar}؛ الحاوية ${S40.container}؛ الشحن في شنغهاي ${day(S40.dates.board)}؛ الوصول إلى بوغرانيتشني ${day(S40.dates.eta)}`],
      ["البيان الجمركي في منفذ الدخول الأول", `${S40.transit.number}، ${S40.transit.office}، ${day(S40.transit.date)}؛ عبور: الرسوم لم تُسدّد هناك`],
      [`${SUPPLIER.name}: التقديم إلى البنك`, "تقدّم المستندات وترسل الأصول بالبريد السريع"],
      [`${BANK.ar}: الفحص`, "يجد الفاتورة باسم غير طالب فتح الاعتماد ويرفض مع السبب؛ ترفع المورّدة 03 المصحح وتقدّم من جديد؛ يدفع البنك ويظهّر السند إليكم"],
    ] },
    { heading: "من يرفع كل ملف", rows: [
      [SUPPLIER.name, "01 الفاتورة المبدئية، 03 ← 03 المصحح الفاتورة التجارية، 04 قائمة التعبئة، 05 سند الشحن متعدد الوسائط، 06 البيان الجمركي في منفذ الدخول الأول"],
      [BANK.ar, "02 الاعتماد المستندي (من رابطه)"],
      brokerRow("ويُعدّ البيان بعد أن يفرج البنك عن المستندات"),
    ] },
    { heading: "ما يجب أن تكتشفه صلة", rows: [
      ["03 الفاتورة الأصلية", `الفاتورة باسم طالب فتح الاعتماد (في قائمة فحص البنك): الفاتورة صادرة باسم ${S40.badBuyer.name}، لا باسم طالب فتح الاعتماد (UCP 600، المادة 18)`],
      ["03 الفاتورة المصححة", "يمر بند «الفاتورة باسم طالب فتح الاعتماد»"],
      ["الرسوم", "منشأ صيني عابر بالسعودية: رسوم 5% في روسيا"],
    ] },
  ],
};

const SELECT41 = {
  rtl: true, title: S41.title,
  sub: `صعبة جداً: التحصيل المستندي مقابل الدفع، وسند الشحن إلكتروني يصدره ${SHIPPING} في صلة لأمر الشاحن، فيمرّ عبر البنك إليكم عند الدفع. تبيع ${SUPPLIER.name} أكياساً وأفلاماً بلاستيكية من صنع الدمام إلى ${IMPORTER.name}، CFR ميناء سانت بطرسبرغ، ${money(S41, S41.total)}. تأتي أولاً شهادة منشأ عامة، لا شهادة المنشأ الخليجية التي يُعفى بها المنتج الوطني من الرسوم.`,
  sections: [
    { heading: `شحنة جديدة، باسم ${IMPORTER.name}`, rows: deal(S41, { pay: "التحصيل المستندي", doc: "سند شحن إلكتروني (eBL)", more: [["الصفقة", "تحت «التحصيل المستندي»", "مقابل الدفع (D/P)"], ["الصفقة", "هل يموّلها بنككم؟", "دون تمويل"]] }) },
    { heading: "ما تسأله صلة لاحقاً", rows: [
      banksRow, [`${BANK.ar} (من رابطه): التحصيل`, "يقبل التحصيل"],
      proformaRow(S41), bankRow, ...lineRows(S41),
      ["شهادة المنشأ", `في الأصل شهادة منشأ عامة ${S41.coo.general}؛ وفي المصحح شهادة المنشأ الخليجية ${S41.coo.number}، ${S41.coo.chamber}، المنتِج ${S41.producer.ar}`],
      [`${SUPPLIER.name}: من يصدر سند الشحن`, `${SHIPPING}، ببريد تستلمونه أنتم (مثلاً عنوانكم مع ‎+shipping‎ قبل @)`],
      [`${SHIPPING} (من رابطه): سند الشحن الإلكتروني`, `يعدّه من الملف، وتراجعه المورّدة، ثم يصدره بعد التحميل: السفينة ${S41.vessel} ${S41.voyage}، حاويتان (${S41.containers.join("، ")})، التحميل ${day(S41.dates.board)}، لأمر الشاحن`],
      [`${SUPPLIER.name}: تعليمات التحصيل`, `المستندات مقابل الدفع، المبلغ ${money(S41, S41.total)}؛ وتنقل سند الشحن الإلكتروني إلى البنك`],
      [`${BANK.ar}: إشعاره`, `يرفع 04 إشعار التحصيل (المرجع ${S41.collection.ref})`],
      [`${IMPORTER.name}: الدفع`, "تدفعون للبنك، فيؤكد الدفع وينقل إليكم سند الشحن الإلكتروني"],
      [`${IMPORTER.name}: بعد الوصول`, `«غيّروا المواعيد» واجعلوا الوصول اليوم، ثم سلّموا سند الشحن الإلكتروني إلى ${SHIPPING} مقابل إذن التسليم`],
    ] },
    { heading: "من يرفع كل ملف", rows: [
      [SUPPLIER.name, "01 الفاتورة المبدئية، 02 الفاتورة التجارية، 03 ← 03 المصحح شهادة المنشأ"],
      [BANK.ar, "04 إشعار التحصيل (من رابطه)"],
      [SHIPPING, "سند الشحن الإلكتروني في صلة (لا ملف)، ثم 05 إذن التسليم (من رابطه)"],
      brokerRow("ويُعدّ البيان بعد أن يصلكم سند الشحن"),
    ] },
    { heading: "ما يجب أن تكتشفه صلة", rows: [
      ["03 شهادة المنشأ الأصلية", "الإعفاء من الرسوم بالمنشأ: لا يتحقق الإعفاء كمنتجات وطنية خليجية دون شهادة منشأ خليجية مصدّقة من الجهة المختصة في دولة الإنتاج، فتُحتسب الرسوم 5%"],
      ["03 شهادة المنشأ المصححة", "يمر: معفاة كمنتجات وطنية سعودية"],
      ["البنك", "لا يصلكم سند الشحن الإلكتروني قبل الدفع"],
    ] },
  ],
};

const [P1, P2] = S42.parts;
const SELECT42 = {
  rtl: true, title: S42.title,
  sub: `الأصعب: اعتماد مستندي واحد يجيز الشحن الجزئي، يُسحب على شحنتين بحراً بفارق أسبوع، ولكل شحنة ملفها في صلة وفاتورتها وسند شحنها لأمر البنك. تبيع ${SUPPLIER.name} أبواباً حديدية من صنع الرياض إلى ${IMPORTER.name}، CFR ميناء سانت بطرسبرغ، ${money(S42, S42.total)}. تأتي فاتورة الشحنة الثانية أولاً بأكثر مما بقي في الاعتماد.`,
  sections: [
    { heading: `شحنة جديدة، باسم ${IMPORTER.name}: الأولى ثم الثانية`, rows: [
      ...deal(S42, { pay: "اعتماد مستندي", doc: "سند شحن ورقي", after: [containersRow], more: [["الصفقة", "تحت «اعتماد مستندي» (إن ظهر اختيار)", "اعتماد مستندي جديد"], ["الصفقة", "هل يموّلها بنككم؟", "دون تمويل"]] }),
      ["الشحنة الثانية", "شحنة جديدة أخرى، الإجابات نفسها إلا:", ""],
      ["الشحنة الثانية", "البضاعة: القيمة التقريبية", `${num(P2.total, 0)} (العملة: SAR)`],
      ["الشحنة الثانية", "تحت «اعتماد مستندي»", `«بموجب الاعتماد ${S42.credit.number}»: صادر بالفعل، ويجيز الشحن الجزئي`],
    ] },
    { heading: "ما تسأله صلة لاحقاً", rows: [
      proformaRow(S42), bankRow, creditRow,
      [`${BANK.ar} (من رابطه): يصدر الاعتماد`, `يرفع 02 الاعتماد المستندي: ${S42.credit.number}، ${money(S42, S42.total)}، الشحن الجزئي مسموح، آخر موعد للشحن ${day(S42.credit.latest)}، الانتهاء ${day(S42.credit.expiry)}، التقديم خلال ${S42.credit.days} يوماً، سند الشحن لأمر البنك المصدر`],
      ...lineRows(S42),
      ["الشحنة الأولى: الفاتورة", `${P1.invoiceNo}، ${num(P1.lines[0].qty, 0)} باباً مفرداً و${num(P1.lines[1].qty, 0)} مزدوجاً، ${money(S42, P1.total)}، تذكر الاعتماد ${S42.credit.number}`],
      ["الشحنة الأولى: قائمة التعبئة وشهادة المنشأ", `${P1.plNo}؛ ${P1.coo}، وزارة الصناعة والثروة المعدنية`],
      ["الشحنة الأولى: سند الشحن", `${P1.bl}؛ ${P1.vessel} ${P1.voyage}؛ لأمر ${BANK.ar}؛ ثلاث حاويات؛ الشحن ${day(P1.dates.bl)}؛ الوصول ${day(P1.dates.eta)}`],
      ["الشحنة الثانية: الفاتورة", `${P2.invoiceNo}، الكميات نفسها؛ في الأصل سعر الباب المزدوج ${num(P2.badPrice)} والإجمالي ${num(800 * 520 + 300 * P2.badPrice)}، وفي المصحح ${num(940)} والإجمالي ${num(P2.total)}`],
      ["الشحنة الثانية: قائمة التعبئة وشهادة المنشأ", `${P2.plNo}؛ ${P2.coo}، وزارة الصناعة والثروة المعدنية`],
      ["الشحنة الثانية: سند الشحن", `${P2.bl}؛ ${P2.vessel} ${P2.voyage}؛ لأمر ${BANK.ar}؛ ثلاث حاويات؛ الشحن ${day(P2.dates.bl)}؛ الوصول ${day(P2.dates.eta)}`],
      [`${SUPPLIER.name}: التقديم، لكل شحنة`, "تقدّم مستندات الشحنة وترسل أصولها بالبريد السريع"],
      [`${BANK.ar}: الفحص`, "يدفع الأولى؛ ويرفض الثانية أول مرة لأن الفاتورة أكثر مما بقي في الاعتماد، ثم يدفعها بعد التصحيح"],
      agentRow, arrivedRow("كل إذن تسليم"),
    ] },
    { heading: "من يرفع كل ملف", rows: [
      [`${SUPPLIER.name}، الملف الأول`, "01 الفاتورة المبدئية، 03 الفاتورة التجارية، 04 قائمة التعبئة، 05 شهادة المنشأ الخليجية، 06 سند الشحن: الشحنة الأولى"],
      [`${SUPPLIER.name}، الملف الثاني`, "08 ← 08 المصحح الفاتورة التجارية، 09 قائمة التعبئة، 10 شهادة المنشأ الخليجية، 11 سند الشحن: الشحنة الثانية (لا فاتورة مبدئية)"],
      [BANK.ar, "02 الاعتماد المستندي (من رابطه، في الملف الأول)"],
      [SHIPPING, "07 و12 إذنا التسليم (من رابطه) مقابل أصل من كل سند"],
      brokerRow("في كل ملف، بعد أن يفرج البنك عن مستنداته"),
    ] },
    { heading: "ما يجب أن تكتشفه صلة", rows: [
      ["08 الفاتورة الأصلية (الملف الثاني)", `المبلغ (في قائمة فحص البنك): الفاتورة ${num(800 * 520 + 300 * P2.badPrice)}، والاعتماد ${num(S42.total)}، سُحب منه ${num(P1.total)} على الملف الأول: يبقى ${num(S42.total - P1.total)}`],
      ["08 الفاتورة المصححة", `يمر: الفاتورة ${num(P2.total)}، تساوي ما بقي`],
      ["الشحن الجزئي", `الاعتماد ${S42.credit.number} يجيز الشحن الجزئي: سُحب أيضاً على الملف الأول`],
    ] },
  ],
};

// ------------------------------------------------------------------ the README

const SELECTS = [SELECT33, SELECT34, SELECT35, SELECT36, SELECT37, SELECT38, SELECT39, SELECT40, SELECT41, SELECT42];
const README = `# صلة، تجربة يدوية: الحزم 33 إلى 42 (بالعربية)، من الأسهل إلى الأصعب

الموقع: https://test.sila.example (الموقع التجريبي). استخدموا الواجهة العربية. تستخدم هذه الحزم شركاتكم كما في الحزم 20 إلى 32:
- المستورد ${IMPORTER.name}
- المورد ${SUPPLIER.name} (في هذه المستندات مؤسسة تجارية في جدة)
- المخلّص ${BROKER}
- ${SHIPPING}: الوكيل الملاحي في سانت بطرسبرغ، والخط الذي تحجزون معه في 36، والخط الذي يصدر سند الشحن الإلكتروني في 41
- البنك (39، 40، 41، 42): ${BANK.ar}، يصله رابط على أي بريد تعطونه. سمّوه ببريد تستلمونه أنتم.

في كل مجلد ملف \`00 ما تختارونه\`: إجابات الشحنة الجديدة، وما تسأله صلة لاحقاً، ومن يرفع كل ملف، وما يجب أن تكتشفه صلة. ابدأوا بالحزمة 33؛ الحزمتان 33 و34 سهلتان، وتزداد الصعوبة حتى 42. أنهوا 33 قبل 35: تستعمل 35 رقم فاتورة 33.

التواريخ: لا تقبل صلة مستنداً مؤرخاً بعد الغد. يصدر إذن التسليم بعد وصول البضاعة: قبله غيّروا الوصول إلى اليوم من الملف.

| الحزمة | النقل | الدفع | الجديد فيها |
|---|---|---|---|
| 33 | بحري | حساب مفتوح | إفراج برقي، تنبيه الفاتورة مقابل الفاتورة المبدئية |
| 34 | جوي | حساب مفتوح | CIP مع شهادة تأمين النقل الجوي، رقم تحقق وثيقة الشحن الجوي |
| 35 | بري | حساب مفتوح | DDP، المورّدة ترتّب التخليص وتسمّي المخلّص، ما بعد الاستيراد في الفاتورة، رقم فاتورة مستعمل |
| 36 | بحري | دفع مقدّم | FOB: تحجزون النقل، فاتورة الشحن منكم، علامة G وسريانها عند الوصول |
| 37 | بري، شاحنتان | حساب مفتوح | فاتورة واحدة على شحنتين جزئيتين |
| 38 | جوي من الصين | حساب مفتوح | اعتماد النوع من هيئة الاتصالات، موافقة وزارة الإعلام |
| 39 | بحري، سائبة | اعتماد مستندي | سفينة مستأجرة إلى نوفوروسيسك، مشارطة الإيجار، شهادة الوزن |
| 40 | متعدد الوسائط | اعتماد مستندي | سند فياتا من شنغهاي عبر الدمام، بيان العبور، الفاتورة باسم طالب فتح الاعتماد |
| 41 | بحري | تحصيل مقابل الدفع (D/P) | سند شحن إلكتروني عبر البنك، شهادة المنشأ الخليجية والإعفاء |
| 42 | بحري، شحنتان | اعتماد مستندي | شحن جزئي بموجب اعتماد واحد، ما بقي في الاعتماد |

${SELECTS.map((x) => `## ${x.title}\n\n${x.sub}\n\n- **ما يجب أن تكتشفه صلة:** ${x.sections[3].rows.map((r) => `${r[0]}: ${r[1]}`).join("؛ ")}.\n`).join("\n")}
كل المستندات متخيّلة. أرقام الحاويات ووثائق الشحن الجوي والآيبان بأرقام تحقق صحيحة (عدا الخطأ المقصود في 34).

تم التحقق: مُرّرت كل شحنة على قواعد صلة بهذه الإجابات والمستندات: كل خطأ مقصود يُكتشف بالفحص المذكور، والنسخة المصححة تزيله، ولا يفشل شيء آخر.
`;

// ------------------------------------------------------------------ the pack

const awbNo = (f, no) => awbOf({ ...f, awb: no }, { from: f.pol.includes("شنتشن") ? "شنتشن" : "جدة" });
const truckCmr = (f, t) => cmrOf(truckFile(f, t), { route: "الرياض، حفر الباطن، كاني-كورغان", attached: "الفاتورة، قائمة التعبئة، شهادة المنشأ الخليجية", unit: "طبلية", title: "سند النقل البري (CMR)" });
const credit39 = `فاتورة تجارية موقعة تذكر رقم هذا الاعتماد؛ شهادة وزن من جهة مستقلة؛ مجموعة كاملة من سندات الشحن النظيفة المشحونة على متن السفينة لأمر ${BANK.ar} يُخطَر بها ${IMPORTER.ar}، ويُقبل سند الشحن الصادر بموجب مشارطة إيجار؛ شهادة منشأ خليجية`;
const credit40 = `فاتورة تجارية موقعة صادرة باسم طالب فتح الاعتماد تذكر رقم هذا الاعتماد؛ قائمة تعبئة؛ مجموعة كاملة من سندات الشحن متعدد الوسائط (فياتا) لأمر ${BANK.ar} يُخطَر بها ${IMPORTER.ar}، تغطي النقل من شنغهاي إلى منفذ بوغرانيتشني، أجور النقل مدفوعة`;
const credit42 = `لكل شحنة: فاتورة تجارية موقعة تذكر رقم هذا الاعتماد؛ قائمة تعبئة؛ مجموعة كاملة من سندات الشحن النظيفة المشحونة على متن السفينة لأمر ${BANK.ar} يُخطَر بها ${IMPORTER.ar}، أجور الشحن مدفوعة؛ شهادة منشأ خليجية`;
const ofPart = (p) => sailing(S42, p);
const partInvoice = (p, o = {}) => invoice(ofPart(p), { payment: LC(S42), credit: S42.credit.number, ...o });

const shipments = [
  { key: S33.key, select: SELECT33, docs: [
    ["01 الفاتورة المبدئية.pdf", proforma(S33, { payment: OPEN(30, "سند الشحن"), validUntil: "2026-11-20" })],
    ["02 الفاتورة التجارية (خطأ - سعر المنشفة).pdf", invoice(S33, { payment: OPEN(30, "سند الشحن"), prices: { 1: S33.badPrice }, total: 342000 })],
    ["02 الفاتورة التجارية (مصحح).pdf", invoice(S33, { payment: OPEN(30, "سند الشحن") })],
    ["03 شهادة المنشأ الخليجية.pdf", gccOrigin(S33, { number: S33.coo.number, chamber: S33.coo.chamber })],
    ["04 سند الشحن (نسخة الأصول المسلّمة).pdf", surrenderedBill(S33)],
    ["05 إذن التسليم.pdf", deliveryOrder(S33, { number: "NSH-DO-26-0233", ref: S33.bl, note: `صدر بناءً على الإفراج البرقي ${S33.telex.ref} من ${S33.carrier.ar} في الدمام، دون أصل.` })],
  ] },
  { key: S34.key, select: SELECT34, docs: [
    ["01 الفاتورة المبدئية.pdf", proforma(S34, { payment: OPEN(30, "وثيقة الشحن الجوي"), validUntil: "2026-11-24" })],
    ["02 الفاتورة التجارية.pdf", invoice(S34, { payment: OPEN(30, "وثيقة الشحن الجوي") })],
    ["03 شهادة المنشأ الخليجية.pdf", gccOrigin({ ...S34, vessel: "الرحلة", voyage: S34.flight }, { number: S34.coo.number, chamber: S34.coo.chamber })],
    ["04 شهادة التأمين.pdf", airInsurance(S34)],
    ["05 وثيقة الشحن الجوي (خطأ - رقم التحقق).pdf", awbNo(S34, S34.badAwb)],
    ["05 وثيقة الشحن الجوي (مصحح).pdf", awbNo(S34, S34.awb)],
    ["06 إذن التسليم.pdf", airDeliveryOrder(S34, { number: "KACS-DO-26-31402", agent: AIR_AGENT, ref: S34.awb, against: "وثيقة الشحن الجوي" })],
  ] },
  { key: S35.key, select: SELECT35, docs: [
    ["01 الفاتورة المبدئية.pdf", proforma(S35, { payment: OPEN(30, "سند النقل البري"), validUntil: "2026-11-25" })],
    ["02 الفاتورة التجارية (خطأ - رقم فاتورة سابقة).pdf", ddpInvoice({ ...S35, invoiceNo: S35.badNo }, { payment: OPEN(30, "سند النقل البري") })],
    ["02 الفاتورة التجارية (مصحح).pdf", ddpInvoice(S35, { payment: OPEN(30, "سند النقل البري") })],
    ["03 شهادة المنشأ الخليجية.pdf", gccOrigin({ ...S35, vessel: "شاحنة", voyage: S35.plate }, { number: S35.coo.number, chamber: S35.coo.chamber })],
    ["04 سند النقل البري.pdf", cmrOf(S35, { from: "الدمام", route: "الدمام، الخفجي، بوغرانيتشني، سانت بطرسبرغ الصناعية", attached: "الفاتورة، شهادة المنشأ الخليجية", unit: "طرد", title: "سند النقل البري (CMR)" })],
  ] },
  { key: S36.key, select: SELECT36, docs: [
    ["01 الفاتورة المبدئية.pdf", proforma(S36, { payment: ADVANCE, validUntil: "2026-11-20" })],
    ["02 تأكيد التحويل المصرفي.pdf", transferCopy(S36)],
    ["03 الفاتورة التجارية.pdf", invoice(S36, { payment: `${ADVANCE}، سُدّد بالتحويل ${S36.transfer.ref}` })],
    ["04 شهادة المنشأ الخليجية.pdf", gccOrigin(S36, { number: S36.coo.number, chamber: S36.coo.chamber })],
    ["05 شهادة علامة G (خطأ - تنتهي قبل الوصول).pdf", gmarkCert(S36, S36.gmark.old)],
    ["05 شهادة علامة G (مصحح).pdf", gmarkCert(S36, S36.gmark)],
    ["06 سند الشحن.pdf", freightCollectBill(S36)],
    ["07 فاتورة الشحن.pdf", freightInvoice(S36)],
    ["08 إذن التسليم.pdf", deliveryOrder(S36, { number: "NSH-DO-26-0236", ref: S36.bl })],
  ] },
  { key: S37.key, select: SELECT37, docs: [
    ["01 الفاتورة المبدئية.pdf", proforma(S37, { payment: OPEN(30, "سند النقل البري"), validUntil: "2026-11-20" })],
    ["02 الفاتورة التجارية.pdf", (() => { const b = invoice(S37, { payment: OPEN(30, "سند النقل البري") }); return { ...b, meta2: [...b.meta2, ["الشحن", "على دفعتين بشاحنتين، تحمل كل شاحنة ما تذكره قائمة تعبئتها"]] }; })()],
    ["03 قائمة التعبئة - الشاحنة الأولى.pdf", packingList(truckFile(S37, TR1))],
    ["04 شهادة المنشأ الخليجية - الشاحنة الأولى.pdf", gccOrigin(truckFile(S37, TR1), { number: TR1.coo, chamber: S37.coo.chamber })],
    ["05 سند النقل البري - الشاحنة الأولى.pdf", truckCmr(S37, TR1)],
    ["06 قائمة التعبئة - الشاحنة الثانية (خطأ - أكثر من الفاتورة).pdf", packingList(truckFile(S37, TR2, TR2.badPart.lines))],
    ["06 قائمة التعبئة - الشاحنة الثانية (مصحح).pdf", packingList(truckFile(S37, TR2))],
    ["07 شهادة المنشأ الخليجية - الشاحنة الثانية.pdf", gccOrigin(truckFile(S37, TR2), { number: TR2.coo, chamber: S37.coo.chamber })],
    ["08 سند النقل البري - الشاحنة الثانية.pdf", truckCmr(S37, TR2)],
  ] },
  { key: S38.key, select: SELECT38, docs: [
    ["01 الفاتورة المبدئية.pdf", proforma(S38, { payment: OPEN(45, "وثيقة الشحن الجوي"), validUntil: "2026-11-26" })],
    ["02 الفاتورة التجارية.pdf", invoice(S38, { payment: OPEN(45, "وثيقة الشحن الجوي") })],
    ["03 اعتماد النوع (خطأ - طراز واحد).pdf", russiaPaper({ title: "شهادة اعتماد نوع", subtitle: "Type approval certificate", number: S38.type.number, date: S38.type.date, body: "الهيئة العامة للاتصالات وتقنية المعلومات",
      text: `اعتُمد نوع الجهاز التالي للاستيراد والاستعمال في دولة روسيا حتى ${day(S38.type.until)}: موجّه شبكة لاسلكي Wi-Fi 6، الطراز LX-AX3000، من صنع ${S38.producer.name}، بناءً على تقرير الاختبار ${S38.doc.ter}.` })],
    ["03 اعتماد النوع (مصحح).pdf", russiaPaper({ title: "شهادة اعتماد نوع", subtitle: "Type approval certificate", number: S38.type.number, date: S38.type.date, body: "الهيئة العامة للاتصالات وتقنية المعلومات",
      text: `اعتُمد نوعا الجهازين التاليين للاستيراد والاستعمال في دولة روسيا حتى ${day(S38.type.until)}: موجّه شبكة لاسلكي Wi-Fi 6، الطراز LX-AX3000؛ ونقطة وصول لاسلكية شبكية، الطراز LX-MESH2؛ من صنع ${S38.producer.name}، بناءً على تقرير الاختبار ${S38.doc.ter}.` })],
    ["04 موافقة وزارة الإعلام.pdf", russiaPaper({ title: "موافقة على استيراد أجهزة اتصال", subtitle: "Approval (Ministry of Information, engineering)", number: S38.moi.number, date: S38.moi.date, body: "وزارة الإعلام، قطاع الشؤون الهندسية",
      text: `لا مانع من الإفراج عن الأجهزة الواردة على وثيقة الشحن الجوي ${S38.awb}: ${num(S38.lines[0].qty, 0)} موجّه طراز LX-AX3000 و${num(S38.lines[1].qty, 0)} نقطة وصول طراز LX-MESH2، باعتماد النوع ${S38.type.number}.` })],
    ["05 وثيقة الشحن الجوي.pdf", awbNo(S38, S38.awb)],
    ["06 إذن التسليم.pdf", airDeliveryOrder(S38, { number: "KACS-DO-26-31455", agent: AIR_AGENT, ref: S38.awb, against: "وثيقة الشحن الجوي" })],
  ] },
  { key: S39.key, select: SELECT39, docs: [
    ["01 الفاتورة المبدئية.pdf", proforma(S39, { payment: LC(S39), validUntil: "2026-11-15" })],
    ["02 الاعتماد المستندي.pdf", letterOfCredit(S39, { calls: credit39 })],
    ["03 الفاتورة التجارية.pdf", invoice(S39, { payment: LC(S39), credit: S39.credit.number })],
    ["04 شهادة المنشأ الخليجية.pdf", gccOrigin(S39, { number: S39.coo.number, chamber: S39.coo.chamber })],
    ["05 شهادة الوزن.pdf", certificate(S39, { title: "شهادة وزن", subtitle: "Certificate of weight", number: S39.weight.number, date: S39.weight.date, body: S39.weight.body, color: "#37474f", lines: ["جهة فحص مستقلة", "الجبيل، المملكة العربية السعودية"],
      table: { cols: [["البضاعة", "l"], ["الحزم", "r"], ["الوزن كغ", "r"]], rows: S39.lines.map((l) => [l.desc, num(l.packages, 0), num(l.gross, 0)]) },
      text: `وُزنت البضاعة أعلاه على ميزان الرصيف المعاير في ميناء الجبيل التجاري عند تحميلها على ${S39.vessel}، فبلغ وزنها ${num(S39.gross, 0)} كغ.` })],
    ["06 سند الشحن (خطأ - لا يذكر مشارطة الإيجار).pdf", charterBill(S39)],
    ["06 سند الشحن (مصحح).pdf", charterBill(S39, { cp: S39.charter.date })],
    ["07 إذن التسليم.pdf", deliveryOrder({ ...S39, container: "سائبة، لا حاويات" }, { number: "NSH-DO-26-0239", ref: S39.bl })],
  ] },
  { key: S40.key, select: SELECT40, docs: [
    ["01 الفاتورة المبدئية.pdf", proforma(S40, { payment: LC(S40), validUntil: "2026-10-30" })],
    ["02 الاعتماد المستندي.pdf", letterOfCredit(S40, { calls: credit40 })],
    ["03 الفاتورة التجارية (خطأ - باسم شركة أخرى).pdf", invoiceTo(S40, { payment: LC(S40), credit: S40.credit.number }, S40.badBuyer)],
    ["03 الفاتورة التجارية (مصحح).pdf", invoiceTo(S40, { payment: LC(S40), credit: S40.credit.number })],
    ["04 قائمة التعبئة.pdf", packingList(S40)],
    ["05 سند الشحن متعدد الوسائط.pdf", multimodalBill(S40)],
    ["06 البيان الجمركي في منفذ الدخول الأول.pdf", transitDeclaration(S40)],
  ] },
  { key: S41.key, select: SELECT41, docs: [
    ["01 الفاتورة المبدئية.pdf", proforma(S41, { payment: DP, validUntil: "2026-11-20" })],
    ["02 الفاتورة التجارية.pdf", invoice(S41, { payment: DP })],
    ["03 شهادة المنشأ (خطأ - شهادة عامة).pdf", generalOrigin({ ...S41, vessel: S41.vessel, voyage: S41.voyage })],
    ["03 شهادة المنشأ (مصحح).pdf", gccOrigin(S41, { number: S41.coo.number, chamber: S41.coo.chamber })],
    ["04 إشعار التحصيل من البنك.pdf", collectionAdvice(S41, { held: [["الفاتورة التجارية", S41.invoiceNo, "1"], ["شهادة المنشأ الخليجية", S41.coo.number, "1"], ["سند الشحن الإلكتروني", `${S41.ebl} (في صلة)`, "سجل إلكتروني"]] })],
    ["05 إذن التسليم.pdf", deliveryOrder(S41, { number: "NSH-DO-26-0241", ref: `سند الشحن الإلكتروني ${S41.ebl}، ${S41.vessel} ${S41.voyage}` })],
  ] },
  { key: S42.key, select: SELECT42, docs: [
    ["01 الفاتورة المبدئية.pdf", proforma(S42, { payment: LC(S42), validUntil: "2026-11-05" })],
    ["02 الاعتماد المستندي.pdf", creditWith(S42, { calls: credit42 }, "مسموح")],
    ["03 الفاتورة التجارية - الشحنة الأولى.pdf", partInvoice(P1)],
    ["04 قائمة التعبئة - الشحنة الأولى.pdf", packingList(ofPart(P1))],
    ["05 شهادة المنشأ الخليجية - الشحنة الأولى.pdf", gccOrigin(ofPart(P1), { number: P1.coo, chamber: "وزارة الصناعة والثروة المعدنية" })],
    ["06 سند الشحن - الشحنة الأولى.pdf", billOfLading(ofPart(P1), { toBank: true })],
    ["07 إذن التسليم - الشحنة الأولى.pdf", deliveryOrder(ofPart(P1), { number: "NSH-DO-26-0242A", ref: P1.bl })],
    ["08 الفاتورة التجارية - الشحنة الثانية (خطأ - أكثر مما بقي في الاعتماد).pdf", partInvoice(P2, { prices: { 1: P2.badPrice }, total: 800 * 520 + 300 * P2.badPrice })],
    ["08 الفاتورة التجارية - الشحنة الثانية (مصحح).pdf", partInvoice(P2)],
    ["09 قائمة التعبئة - الشحنة الثانية.pdf", packingList(ofPart(P2))],
    ["10 شهادة المنشأ الخليجية - الشحنة الثانية.pdf", gccOrigin(ofPart(P2), { number: P2.coo, chamber: "وزارة الصناعة والثروة المعدنية" })],
    ["11 سند الشحن - الشحنة الثانية.pdf", billOfLading(ofPart(P2), { toBank: true })],
    ["12 إذن التسليم - الشحنة الثانية.pdf", deliveryOrder(ofPart(P2), { number: "NSH-DO-26-0242B", ref: P2.bl })],
  ] },
];

module.exports = { SUPPLIER, IMPORTER, BANK, ...D };
if (require.main === module) {
  const OUT = path.resolve(process.argv[2] ?? "Sila-run-pack-Nour-33-42");
  writePack({ out: OUT, readme: README, shipments }).then((zip) => console.log(zip)).catch((e) => { console.error(e.message ?? e); process.exit(1); });
}
