// Tawfiq's manual runs, packs 23 to 32, all in Arabic, on his companies on the site, as packs 20 to 22: two easy, then
// each harder than the last, over the configurations his earlier packs left out. Nour test supplier (a Saudi trading
// house in Jeddah) sells to Nour Trading Co, cleared by his brokerage; his carrier, Nour shipping, is the shipping agent
// at Saint Petersburg and the line that issues the eBL (31); his bank is Sila's test bank on its link. The papers are made with
// packs 17 to 22's builders (nour-17-19.cjs, nour-20-22.cjs); the facts are in nour-23-32-data.cjs, which the replay
// through Sila's rules reads too (server/test/packs-23-32.test.ts). Each planted defect is one a fixed rule in Sila
// checks, beside its corrected copy:
//  23 (easy) tissues by road, paid in advance: the invoice says EXW Riyadh, the file DAP Pogranichny;
//  24 (easy) car parts by air, open account: the air waybill's gross weight, 1,690 kg for 1,960;
//  25 stationery made in China, shipped from Ningbo on a sea waybill, open account: the waybill names another consignee;
//  26 pasta by sea, documents against acceptance (D/A): the health certificate is dated after the goods left;
//  27 shampoo and skin cream by air, paid in advance by transfer: the certificate of analysis covers one batch of two;
//  28 used Japanese cars from the seller's stock in Saudi Arabia, by road: one car's year typed 2015, over ten years;
//  29 water heaters by sea under a credit, financed against a trust receipt: the bill to the shipper's order, where the
//     credit asks for the bank's;
//  30 frozen chicken by sea, documents against payment (D/P): the packing list gives the wings an expiry before arrival;
//  31 ceramic tiles by sea under a credit (eUCP) released to the importer on its trust receipt, an eBL issued in Sila: the invoice
//     over the credit's amount, and the bank refuses;
//  32 Chinese office chairs from the seller's stock in Jeddah, by sea under a credit, a paper bill to the bank's order,
//     the goods in before the originals (the bank's shipping guarantee): the invoice cites the credit's number wrong.
// Everything is made up. The pack's layout is kit.cjs's (README.md in this folder).
//   node scripts/packs/nour-23-32.cjs <out dir>   (writes <out dir> and <out dir>.zip)
const path = require("path");
const { num, arDay, writePack } = require("./kit.cjs");
const { AIR_AGENT, consignmentNote, airWaybill, certificate, russiaPaper, airDeliveryOrder } = require("./nour-17-19.cjs");
const N = require("./nour-20-22.cjs");
const D = require("./nour-23-32-data.cjs");
const { SUPPLIER, IMPORTER, BANK, BROKER, SHIPPING, CUR, money, pty, issuer, proforma, invoice, packingList, gccOrigin, healthCertificate, billOfLading,
  deliveryOrder, collectionAdvice, letterOfCredit, insurance, deal, lineRows, bankRow, agentRow, arrivedRow } = N;
const { S23, S24, S25, S26, S27, S28, S29, S30, S31, S32 } = D;
const day = arDay;

// ------------------------------------------------------------------ payment terms as the papers state them

const OPEN = (days, from) => `حساب مفتوح: تحويل بنكي خلال ${days} يوماً من تاريخ ${from}`;
const ADVANCE = "دفع مقدّم: تحويل بنكي بكامل القيمة قبل الشحن";
const DP = "المستندات مقابل الدفع (D/P) عبر البنوك، وفق القواعد الموحدة للتحصيل (URC 522)";
const DA = (f) => `المستندات مقابل القبول (D/A) عبر البنوك: كمبيالة تستحق بعد ${f.draft.tenor} يوماً من الاطلاع، وفق القواعد الموحدة للتحصيل (URC 522)`;
const LC = (f, rules = "UCP 600") => `اعتماد مستندي غير قابل للنقض رقم ${f.credit.number} من ${BANK.ar}، يُدفع بالاطلاع (${rules})`;

// ------------------------------------------------------------------ the papers packs 17 to 22 didn't need

/** The customs declaration at the EAEU's first point of entry: the goods entered Saudi Arabia and paid duty there, so
 * they move into Russia without duty again (EAEU Common Customs Law, the single point of entry). */
function entryDeclaration(f, { what }) {
  const e = f.entry;
  return {
    rtl: true, issuer: { name: "هيئة الزكاة والضريبة والجمارك", lines: ["Zakat, Tax and Customs Authority", e.office, "المملكة العربية السعودية"], color: "#1b5e20", mark: "ج" },
    title: "البيان الجمركي في منفذ الدخول الأول", subtitle: "Customs declaration at the first point of entry · استيراد",
    meta: [["رقم البيان", e.number], ["التاريخ", day(e.date)], ["المنفذ", e.office], ["رقم الاستحقاق", e.entitlement]],
    meta2: [["المستورد", SUPPLIER.ar], ["بلد المنشأ", N.ORIGIN[f.lines[0].origin]], ["الرسوم الجمركية", "سُدّدت بنسبة 5% في منفذ الدخول الأول"]],
    parties: [{ label: "المستورد في السعودية", lines: pty(SUPPLIER) }, { label: "المنتِج", lines: pty(f.producer) }],
    table: { cols: [["البضاعة", "l"], ["البند", "l"], ["المنشأ", "l"], ["الكمية", "r"]], rows: what },
    cert: "سُدّدت الرسوم الجمركية على البضاعة أعلاه في منفذ الدخول الأول، وهي متداولة بحرية داخل دول الاتحاد الجمركي لمجلس التعاون.",
    signer: { name: "مأمور الجمرك", role: e.office }, place: e.office.replace(/^جمرك /, ""), date: e.date, stamp: { text: "هيئة الزكاة والضريبة والجمارك · مُخلّص", color: "#1b5e20" }, qr: `تحقق ${e.number}`,
  };
}
/** The draft the seller draws on the importer under D/A, payable to its bank's order. */
function billOfExchange(f) {
  const d = f.draft;
  return {
    rtl: true, issuer: issuer(SUPPLIER, "ن"), title: "كمبيالة", subtitle: "Bill of exchange · الأولى",
    meta: [["رقم الكمبيالة", d.number], ["التاريخ", day(f.dates.bl)], ["المبلغ", money(f, f.total)], ["الاستحقاق", `بعد ${d.tenor} يوماً من الاطلاع`]],
    parties: [{ label: "الساحب", lines: pty(SUPPLIER) }, { label: "المسحوب عليه", lines: pty(IMPORTER) }, { label: "لأمر", lines: [SUPPLIER.bank.name] }],
    cert: `بعد ${d.tenor} يوماً من الاطلاع على هذه الكمبيالة الأولى (والثانية بالأجل والتاريخ نفسيهما غير مدفوعة)، ادفعوا لأمر ${SUPPLIER.bank.name} مبلغ ${money(f, f.total)}، القيمة بضاعة بموجب الفاتورة ${f.invoiceNo}.`,
    signer: { name: SUPPLIER.contact, role: `${SUPPLIER.role}، ${SUPPLIER.ar}` }, place: f.place, date: f.dates.bl, stamp: { text: `${SUPPLIER.ar} · الساحب` },
  };
}
/** The importer's bank's copy of the SWIFT MT103 for an advance payment. */
function transferCopy(f) {
  const t = f.transfer;
  const rows = [
    ["20", "مرجع المرسل", t.ref], ["32A", "تاريخ القيد والعملة والمبلغ", `${day(t.date)}، ${CUR[f.currency]} ${num(f.total)}`], ["50K", "الآمر بالتحويل", IMPORTER.ar],
    ["57A", "بنك المستفيد", `${SUPPLIER.bank.bic} · ${SUPPLIER.bank.name}`], ["59", "المستفيد", `${SUPPLIER.bank.account} · ${SUPPLIER.ar}`],
    ["70", "بيانات الدفع", `دفعة مقدمة عن الفاتورة المبدئية ${f.proformaNo}`], ["71A", "المصاريف", "OUR (على الآمر)"],
  ];
  return {
    rtl: true, issuer: issuer(BANK, "ب", [`SWIFT ${BANK.bic}`]), title: "تأكيد التحويل المصرفي", subtitle: "SWIFT MT103 · نسخة العميل",
    meta: [["المرجع", t.ref], ["التاريخ", day(t.date)], ["المبلغ", money(f, f.total)]],
    parties: [{ label: "الآمر بالتحويل", lines: pty(IMPORTER) }, { label: "المستفيد", lines: pty(SUPPLIER) }],
    table: { cols: [["الحقل", "l"], ["البيان", "l"], ["القيمة", "l"]], rows },
    cert: "نؤكد تنفيذ التحويل أعلاه عبر شبكة SWIFT وفق تعليمات العميل.",
    signer: { name: "قسم الحوالات الخارجية", role: BANK.ar }, place: "روسيا", date: t.date, stamp: { text: `${BANK.ar} · نُفّذ`, color: BANK.color },
  };
}
/** The reefer container's temperature log, as the shipping agent downloads it at discharge. */
function temperatureRecords(f) {
  const days = ["2026-11-03", "2026-11-04", "2026-11-05", "2026-11-06"];
  return {
    rtl: true, issuer: { name: N.AGENT.ar, lines: ["الوكيل الملاحي في ميناء سانت بطرسبرغ", ...N.AGENT.addr], color: N.AGENT.color, mark: "ح" }, title: "سجلات درجات الحرارة", subtitle: "Temperature records · حاوية مبرّدة",
    meta: [["رقم السجل", "NSH-TR-26-0230"], ["الحاوية", f.container], ["الدرجة المضبوطة", "\u200E-18 °م"], ["سند الشحن", f.bl]],
    parties: [{ label: "المرسل إليه", lines: pty(IMPORTER) }],
    table: { cols: [["اليوم", "l"], ["الأدنى °م", "r"], ["الأعلى °م", "r"], ["المتوسط °م", "r"]], rows: days.map((d, i) => [day(d), ...[-19.4 + i * 0.1, -17.6 - i * 0.1, -18.3].map((t) => `\u200E${num(t, 1)}`)]) },
    cert: "نُزّلت القراءات من مسجّل الحاوية عند التفريغ في ميناء سانت بطرسبرغ، ولم تتجاوز الحرارة \u200E-15 °م\u200F طوال الرحلة.",
    signer: { name: "قسم العمليات", role: N.AGENT.ar }, place: "روسيا", date: f.dates.temp, stamp: { text: `${N.AGENT.ar} · نُزّلت`, color: N.AGENT.color },
  };
}
const SFDA = { body: "الهيئة العامة للغذاء والدواء", lines: ["Saudi Food and Drug Authority", "المملكة العربية السعودية"], color: "#00695c" };

// ------------------------------------------------------------------ the select sheets, in Arabic (the screens' Arabic words)

const banksRow = [`${IMPORTER.name}: «سمّوا بنككم»`, `البنك: ${BANK.ar}؛ بريد من تتعاملون معه هناك: بريد تستلمونه أنتم (مثلاً عنوانكم مع ‎+bank‎ قبل @). يصل البنكَ رابطٌ يعمل منه`];
const creditRow = [`${IMPORTER.name}: «سمّوا بنككم» ثم «سمّوه واطلبوا الاعتماد»`, `البنك: ${BANK.ar}؛ بريد من تتعاملون معه هناك: بريد تستلمونه أنتم (مثلاً عنوانكم مع ‎+bank‎ قبل @)`];
const proformaRow = (f) => ["الفاتورة المبدئية: الرقم والتاريخ والبنود والعملة وشرط التسليم", `${f.proformaNo}، ${day(f.dates.pi)}، كما هي مطبوعة`];
const cooRow = (f) => ["شهادة المنشأ الخليجية", `${f.coo.number}، ${f.coo.chamber}، المنتِج ${f.producer.ar}`];
const brokerRow = (when = "ويُعدّ البيان ويعتمده") => [BROKER, `يقبل الشحنة، ${when}`];
// goods made outside the EAEU that leave from Saudi stock: the screen then asks where they are held there
const fromStock = (rows) => [...rows.slice(0, 3), ["المورد", "تحت «من أين تُشحن البضاعة؟»", "السوق المحلية (مستوردة إلى السعودية وسُدّدت رسومها هناك)"], ...rows.slice(3)];
const batchesOf = (l) => `التشغيلة ${l.batch}، إنتاج ${day(l.produced)}، انتهاء ${day(l.expires)}`;

const SELECT23 = {
  rtl: true, title: S23.title,
  sub: `أسهل العشر: طرفان ومخلّص، براً. تبيع ${SUPPLIER.name} مناديل ورقية من صنع الرياض إلى ${IMPORTER.name}، DAP منفذ بوغرانيتشني، ${money(S23, S23.total)}، تدفعونها مقدماً قبل الشحن. منتجات وطنية خليجية: لا رسوم بشهادة منشأ خليجية.`,
  sections: [
    { heading: `شحنة جديدة، باسم ${IMPORTER.name}`, rows: deal(S23, { pay: "الدفع المقدّم", how: "بري", doc: "سند النقل البري", post: "منفذ بوغرانيتشني" }) },
    { heading: "ما تسأله صلة لاحقاً", rows: [
      proformaRow(S23), bankRow,
      [`${IMPORTER.name}: الدفع`, `حوّلوا المبلغ، ثم سجّلوا في الملف أنكم دفعتم؛ تؤكد ${SUPPLIER.name} وصول الدفعة، فتُطلب منها مستندات الشحن`],
      ...lineRows(S23),
      ["الفاتورة: شرط التسليم كما هو مطبوع", `في الأصل ${S23.badIncoterm}، وفي المصحح ${S23.incoterm}`],
      ["الفاتورة: علامات الشحن", S23.marks],
      cooRow(S23),
      ["سند النقل البري", `${S23.cmr}؛ الشاحنة ${S23.plate}؛ المرسل إليه ${IMPORTER.name}؛ التحميل ${day(S23.dates.cmr)}؛ الوصول إلى المنفذ ${day(S23.dates.eta)}`],
    ] },
    { heading: "من يرفع كل ملف", rows: [
      [SUPPLIER.name, "01 الفاتورة المبدئية، 02 ← 02 المصحح الفاتورة التجارية، 03 شهادة المنشأ الخليجية، 04 سند النقل البري"],
      [IMPORTER.name, "تسجّلون الدفع (لا ملف)"],
      brokerRow(),
    ] },
    { heading: "ما يجب أن تكتشفه صلة", rows: [
      ["02 الفاتورة الأصلية", `الفاتورة على شروط الصفقة: تذكر الفاتورة EXW، والملف مفتوح على ${S23.incoterm}`],
      ["02 الفاتورة المصححة", "يمر فحص «الفاتورة على شروط الصفقة»"],
      ["الدفع", "لا تُطلب مستندات الشحن من المورّدة قبل أن تؤكد وصول الدفعة"],
    ] },
  ],
};

const SELECT24 = {
  rtl: true, title: S24.title,
  sub: `سهلة: جواً. تبيع ${SUPPLIER.name} بطائن فرامل ومرشحات زيت من صنع جدة إلى ${IMPORTER.name}، CPT مطار شيريميتيفو، ${money(S24, S24.total)}، تُدفع خلال 45 يوماً من تاريخ وثيقة الشحن الجوي. منتجات وطنية خليجية: لا رسوم بشهادة منشأ خليجية.`,
  sections: [
    { heading: `شحنة جديدة، باسم ${IMPORTER.name}`, rows: deal(S24, { pay: "الحساب المفتوح", how: "جوي", post: "مطار شيريميتيفو" }) },
    { heading: "ما تسأله صلة لاحقاً", rows: [
      proformaRow(S24), bankRow, ...lineRows(S24),
      ["الفاتورة: علامات الشحن", S24.marks],
      cooRow(S24),
      ["وثيقة الشحن الجوي", `${S24.awb}؛ الرحلة ${S24.flight}؛ ${num(S24.packages, 0)} طرداً؛ الوزن القائم في الأصل ${num(S24.badGross, 0)} كغ، وفي المصحح ${num(S24.gross, 0)} كغ؛ المرسل إليه ${IMPORTER.name}؛ ${day(S24.dates.awb)}`],
      [`${IMPORTER.name}: إذن التسليم`, `ترفعونه أنتم بعد الوصول: ${AIR_AGENT.ar}، KACS-DO-26-31240`],
    ] },
    { heading: "من يرفع كل ملف", rows: [
      [SUPPLIER.name, "01 الفاتورة المبدئية، 02 الفاتورة التجارية، 03 شهادة المنشأ الخليجية، 04 ← 04 المصحح وثيقة الشحن الجوي"],
      [IMPORTER.name, "05 إذن التسليم"],
      brokerRow(),
    ] },
    { heading: "ما يجب أن تكتشفه صلة", rows: [
      ["04 وثيقة الشحن الجوي الأصلية", `تطابق الأوزان والطرود: الفاتورة التجارية تذكر ${num(S24.gross, 0)} كغ ووثيقة الشحن الجوي ${num(S24.badGross, 0)} كغ`],
      ["04 وثيقة الشحن الجوي المصححة", "يمر فحص «تطابق الأوزان والطرود»"],
    ] },
  ],
};

const SELECT25 = {
  rtl: true, title: S25.title,
  sub: `متوسطة: بضاعة من صنع الصين تشحنها المورّدة السعودية من نينغبو مباشرة. تبيع ${SUPPLIER.name} أقلاماً ودفاتر مدرسية إلى ${IMPORTER.name}، CIF ميناء سانت بطرسبرغ، ${money(S25, S25.total)}، تُدفع خلال 60 يوماً. مستند الشحن البحري لا يُتداول: تُسلَّم البضاعة إلى المرسل إليه المسمّى فيه، فيجب أن تكونوا أنتم. منشأ غير خليجي: رسوم 5%.`,
  sections: [
    { heading: `شحنة جديدة، باسم ${IMPORTER.name}`, rows: deal({ ...S25, from: "CN" }, { pay: "الحساب المفتوح", doc: "مستند الشحن البحري غير القابل للتداول" }) },
    { heading: "ما تسأله صلة لاحقاً", rows: [
      proformaRow(S25), bankRow,
      ...lineRows(S25),
      ["الفاتورة: المنشأ", "الصين لكل بند: الفاتورة تذكر المنشأ وتشهد به، فلا تُطلب شهادة منشأ"],
      ["الفاتورة: علامات الشحن", S25.marks],
      ["شهادة التأمين", `${S25.insurance.number}، ${money(S25, S25.insurance.sum)} (110%)، مؤرخة ${day(S25.dates.ins)}، تسري من التحميل ${day(S25.dates.board)}`],
      ["مستند الشحن البحري", `${S25.swb}؛ السفينة ${S25.vessel} ${S25.voyage}؛ الحاويتان ${S25.container} و${S25.container2}؛ في الأصل المرسل إليه ${S25.badConsignee.ar}، وفي المصحح ${IMPORTER.name}؛ الشحن ${day(S25.dates.board)}؛ الوصول ${day(S25.dates.eta)}`],
      agentRow, arrivedRow("05"),
    ] },
    { heading: "من يرفع كل ملف", rows: [
      [SUPPLIER.name, "01 الفاتورة المبدئية، 02 الفاتورة التجارية، 03 شهادة التأمين، 04 ← 04 المصحح مستند الشحن البحري"],
      [SHIPPING, "05 إذن التسليم (من رابطه، بعد أن تسمّوه)"],
      brokerRow(),
    ] },
    { heading: "ما يجب أن تكتشفه صلة", rows: [
      ["04 مستند الشحن البحري الأصلي", "صاحب الرخصة هو المرسل إليه: المرسل إليه في مستند الشحن البحري ليس صاحب رخصة الاستيراد"],
      ["04 مستند الشحن البحري المصحح", "يمر فحص «صاحب الرخصة هو المرسل إليه»"],
      ["الرسوم", "منشأ صيني: رسوم جمركية 5% على البيان"],
    ] },
  ],
};

const SELECT26 = {
  rtl: true, title: S26.title,
  sub: `متوسطة: يدخل البنك، وتقبلون كمبيالة بدل الدفع. تبيع ${SUPPLIER.name} معكرونة وشعيرية من صنع الدمام إلى ${IMPORTER.name}، CFR ميناء سانت بطرسبرغ، ${money(S26, S26.total)}، المستندات مقابل القبول: تقبلون الكمبيالة لدى بنككم فيسلّمكم المستندات، وتدفعون بعد ${S26.draft.tenor} يوماً. أغذية: شهادة صحية لكل تشغيلة.`,
  sections: [
    { heading: `شحنة جديدة، باسم ${IMPORTER.name}`, rows: deal(S26, { pay: "التحصيل المستندي", doc: "سند شحن ورقي", after: [["الصفقة", "تحت «سند شحن ورقي»", "في حاويات"]], more: [["الصفقة", "تحت «التحصيل المستندي»", "مقابل القبول (D/A)"]] }) },
    { heading: "ما تسأله صلة لاحقاً", rows: [
      banksRow,
      [`${BANK.ar} (من رابطه): التحصيل`, "يقبل التحصيل"],
      proformaRow(S26), bankRow,
      ...lineRows(S26, batchesOf),
      ["قائمة التعبئة", `${S26.plNo}، البنود كما في الفاتورة مع التشغيلات وتاريخي الإنتاج والانتهاء`],
      cooRow(S26),
      ["سند الشحن", `${S26.bl}؛ لأمر الشاحن؛ الحاوية ${S26.container}؛ الشحن ${day(S26.dates.bl)}؛ الوصول ${day(S26.dates.eta)}`],
      ["الشهادة الصحية: الرقم، المرجع للتحقق، التاريخ، التشغيلات", `${S26.health.number}، ${S26.health.verify}؛ في الأصل مؤرخة 4 نوفمبر 2026، وفي المصحح ${day(S26.health.date)}؛ التشغيلتان EP-2610-M وEP-2610-V`],
      ["الكمبيالة", `${S26.draft.number}، ${money(S26, S26.total)}، تستحق بعد ${S26.draft.tenor} يوماً من الاطلاع`],
      [`${SUPPLIER.name}: تعليمات التحصيل`, `المستندات مقابل القبول، المبلغ ${money(S26, S26.total)}، الحساب أعلاه؛ ثم «أرسلوا الأصول إلى البنك» بالبريد السريع`],
      [`${BANK.ar}: الأصول ثم إشعاره`, `يسجّل وصول الأصول، ثم يرفع 08 إشعار التحصيل (المرجع ${S26.collection.ref})`],
      [`${IMPORTER.name}: القبول`, "تقبلون الكمبيالة، فيسجّل البنك القبول بتاريخ الاستحقاق ويسلّمكم المستندات"],
      agentRow, arrivedRow("09"),
    ] },
    { heading: "من يرفع كل ملف", rows: [
      [SUPPLIER.name, "01 الفاتورة المبدئية، 02 الفاتورة التجارية، 03 قائمة التعبئة، 04 شهادة المنشأ الخليجية، 05 سند الشحن، 06 ← 06 المصحح الشهادة الصحية، 07 الكمبيالة"],
      [BANK.ar, "08 إشعار التحصيل (من رابطه)"],
      [SHIPPING, "09 إذن التسليم (من رابطه، بعد أن تسمّوه)"],
      brokerRow("ويُعدّ البيان بعد أن يسلّمكم البنك المستندات"),
    ] },
    { heading: "ما يجب أن تكتشفه صلة", rows: [
      ["06 الشهادة الصحية الأصلية", `الشهادة الصحية لهذه البضاعة: الشهادة ${S26.health.number} مؤرخة 4 نوفمبر 2026، بعد خروج البضاعة في ${day(S26.dates.bl)}`],
      ["06 الشهادة الصحية المصححة", "يمر فحص «الشهادة الصحية لهذه البضاعة»"],
      ["البنك", "لا يسلّمكم البنك المستندات قبل قبولكم الكمبيالة"],
    ] },
  ],
};

const SELECT27 = {
  rtl: true, title: S27.title,
  sub: `متوسطة: مستحضرات عناية جواً، بدفع مقدّم تثبتونه بنسخة التحويل. تبيع ${SUPPLIER.name} شامبو وكريماً للبشرة من صنع الرياض إلى ${IMPORTER.name}، CPT مطار شيريميتيفو، ${money(S27, S27.total)}. وزارة الصحة: الفاتورة تذكر المصنّع والتشغيلات، وشهادة تحليل لكل تشغيلة، وخطاب طلب الإفراج.`,
  sections: [
    { heading: `شحنة جديدة، باسم ${IMPORTER.name}`, rows: deal(S27, { pay: "الدفع المقدّم", how: "جوي", post: "مطار شيريميتيفو" }) },
    { heading: "ما تسأله صلة لاحقاً", rows: [
      proformaRow(S27), bankRow,
      [`${IMPORTER.name}: تأكيد التحويل`, `${S27.transfer.ref}، ${day(S27.transfer.date)}، ${money(S27, S27.total)}، إلى الحساب ${SUPPLIER.bank.account}`],
      [`${SUPPLIER.name}: الدفعة`, "تؤكد وصول الدفعة، فتُطلب منها مستندات الشحن"],
      ...lineRows(S27, batchesOf),
      ["الفاتورة: المصنّع", S27.producer.ar],
      cooRow(S27),
      ["شهادة التحليل: الرقم، المختبر، التاريخ، التشغيلات", `${S27.coa.number}، ${S27.coa.lab}، ${day(S27.coa.date)}؛ في الأصل RP-2610-S وحدها، وفي المصحح RP-2610-S وRP-2610-C`],
      ["وثيقة الشحن الجوي", `${S27.awb}؛ الرحلة ${S27.flight}؛ ${num(S27.packages, 0)} طرداً، ${num(S27.gross, 0)} كغ؛ المرسل إليه ${IMPORTER.name}؛ ${day(S27.dates.awb)}`],
      [`${IMPORTER.name}: خطاب طلب الإفراج (وزارة الصحة)`, `${S27.relreq.number}، ${day(S27.relreq.date)}`],
      [`${IMPORTER.name}: إذن التسليم`, `ترفعونه بعد الوصول: ${AIR_AGENT.ar}، KACS-DO-26-31288`],
    ] },
    { heading: "من يرفع كل ملف", rows: [
      [SUPPLIER.name, "01 الفاتورة المبدئية، 03 الفاتورة التجارية، 04 شهادة المنشأ الخليجية، 05 ← 05 المصحح شهادة التحليل، 06 وثيقة الشحن الجوي"],
      [IMPORTER.name, "02 تأكيد التحويل المصرفي، 07 خطاب طلب الإفراج، 08 إذن التسليم"],
      brokerRow(),
    ] },
    { heading: "ما يجب أن تكتشفه صلة", rows: [
      ["02 تأكيد التحويل", "التحويل إلى حساب الفاتورة المبدئية: يمر"],
      ["05 شهادة التحليل الأصلية", "شهادة تحليل لكل تشغيلة: التشغيلة RP-2610-C في الفاتورة بلا شهادة تحليل"],
      ["05 شهادة التحليل المصححة", "يمر فحص «شهادة تحليل لكل تشغيلة»"],
    ] },
  ],
};

const SELECT28 = {
  rtl: true, title: S28.title,
  sub: `صعبة: سيارات مستعملة من صنع اليابان، دخلت السعودية ودفعت رسومها هناك، تبيعها ${SUPPLIER.name} من مخزونها إلى ${IMPORTER.name}، DAP منفذ بوغرانيتشني، ${money(S28, S28.total)}. تطلب صلة البيان الجمركي السعودي لمنفذ الدخول الأول فلا تُحتسب رسوم مرة ثانية، وسنة صنع كل سيارة: لا تُستورد سيارة مضى على صنعها أكثر من عشر سنوات.`,
  sections: [
    { heading: `شحنة جديدة، باسم ${IMPORTER.name}`, rows: fromStock(deal({ ...S28, from: "SA" }, { pay: "الحساب المفتوح", how: "بري", doc: "سند النقل البري", post: "منفذ بوغرانيتشني" })) },
    { heading: "ما تسأله صلة لاحقاً", rows: [
      proformaRow(S28), bankRow,
      ...S28.lines.map((l) => [`بند الفاتورة: ${l.desc}`, `${l.hs}، المنشأ اليابان، ${num(l.qty, 0)} ${l.unit} بسعر ${num(l.price)}، الوزن ${num(l.gross, 0)} كغ`]),
      ["الفاتورة: سنة الصنع لكل بند", `البند 1: ${S28.lines[0].year}؛ البند 2: في الأصل ${S28.badYear}، وفي المصحح ${S28.lines[1].year}`],
      ["البيان الجمركي في منفذ الدخول الأول", `${S28.entry.number}، ${S28.entry.office}، رقم الاستحقاق ${S28.entry.entitlement}، ${day(S28.entry.date)}؛ الرسوم مسددة`],
      ["سند النقل البري", `${S28.cmr}؛ ناقلة السيارات ${S28.plate}؛ المرسل إليه ${IMPORTER.name}؛ التحميل ${day(S28.dates.cmr)}؛ الوصول إلى المنفذ ${day(S28.dates.eta)}`],
    ] },
    { heading: "من يرفع كل ملف", rows: [
      [SUPPLIER.name, "01 الفاتورة المبدئية، 02 ← 02 المصحح الفاتورة التجارية، 03 البيان الجمركي في منفذ الدخول الأول، 04 سند النقل البري"],
      brokerRow(),
    ] },
    { heading: "ما يجب أن تكتشفه صلة", rows: [
      ["02 الفاتورة الأصلية", `المركبات ضمن حد العمر: البند 2 صُنع في ${S28.badYear}، قبل 2026 بأكثر من 10 سنوات، ولا يُقبل ما لم تستثنه وزارة التجارة والصناعة (القرار 59/2010، المادة 2)`],
      ["02 الفاتورة المصححة", "يمر فحص «المركبات ضمن حد العمر»"],
      ["الرسوم", "سُدّدت في منفذ الدخول الأول بالسعودية: لا رسوم في روسيا"],
    ] },
  ],
};

const SELECT29 = {
  rtl: true, title: S29.title,
  sub: `صعبة: اعتماد مستندي يموّله بنككم بقرض استيراد: يدفع البنك للمورّدة ويفرج لكم عن المستندات مقابل توقيعكم إيصال أمانة. تبيع ${SUPPLIER.name} سخانات مياه من صنع الدمام إلى ${IMPORTER.name}، CFR ميناء سانت بطرسبرغ، ${money(S29, S29.total)}. يطلب الاعتماد سند الشحن لأمر البنك؛ يصدر أولاً لأمر الشاحن.`,
  sections: [
    { heading: `شحنة جديدة، باسم ${IMPORTER.name}`, rows: deal(S29, { pay: "اعتماد مستندي", doc: "سند شحن ورقي", after: [["الصفقة", "تحت «سند شحن ورقي»", "في حاويات"]], more: [["الصفقة", "تحت «اعتماد مستندي» (إن ظهر اختيار)", "اعتماد مستندي جديد"], ["الصفقة", "هل يموّلها بنككم؟", "قرض استيراد مقابل إيصال أمانة"]] }) },
    { heading: "ما تسأله صلة لاحقاً", rows: [
      proformaRow(S29), bankRow, creditRow,
      [`${BANK.ar} (من رابطه): يصدر الاعتماد ويقرّر القرض`, `يرفع 02 الاعتماد المستندي: الرقم ${S29.credit.number}، ${money(S29, S29.total)}، آخر موعد للشحن ${day(S29.credit.latest)}، الانتهاء ${day(S29.credit.expiry)}، متاح لدى أي بنك بالدفع، التقديم خلال ${S29.credit.days} يوماً، سند الشحن لأمر البنك المصدر`],
      ...lineRows(S29, (l) => `الطراز ${l.model}`),
      ["الفاتورة: علامات الشحن والاعتماد", `${S29.marks}؛ الاعتماد ${S29.credit.number}`],
      ["قائمة التعبئة", `${S29.plNo}، البنود كما في الفاتورة`],
      cooRow(S29),
      ["شهادة فحص النوع الخليجية (علامة G)", `${S29.gmark.number}، المرجع ${S29.gmark.gcts}، ${day(S29.gmark.date)}، سارية حتى ${day(S29.gmark.until)}؛ الطرازان DW-50 وDI-55`],
      ["سند الشحن", `${S29.bl}؛ في الأصل لأمر الشاحن، وفي المصحح لأمر ${BANK.ar}؛ الحاويتان ${S29.container} و${S29.container2}؛ الشحن ${day(S29.dates.bl)}؛ الوصول ${day(S29.dates.eta)}`],
      [`${SUPPLIER.name}: التقديم إلى البنك`, "تنبّهكم صلة قبل التقديم أن سند الشحن ليس كما يطلبه الاعتماد: صحّحوه أولاً، ثم قدّموا المستندات وأرسلوا الأصول"],
      [`${BANK.ar}: الفحص والدفع`, "مطابقة: يدفع للمورّدة، ثم يرسل إليكم إيصال الأمانة"],
      [`${IMPORTER.name}: إيصال الأمانة`, "«افتحوا إيصال الأمانة» ووقّعوه، فيفرج البنك عن المستندات ويظهّر سند الشحن إليكم"],
      agentRow, arrivedRow("08"),
    ] },
    { heading: "من يرفع كل ملف", rows: [
      [SUPPLIER.name, "01 الفاتورة المبدئية، 03 الفاتورة التجارية، 04 قائمة التعبئة، 05 شهادة المنشأ الخليجية، 06 شهادة علامة G، 07 ← 07 المصحح سند الشحن"],
      [BANK.ar, "02 الاعتماد المستندي (من رابطه)، وإيصال الأمانة في صلة"],
      [SHIPPING, "08 إذن التسليم (من رابطه) مقابل أصل من سند الشحن"],
      brokerRow("ويُعدّ البيان بعد أن يفرج البنك عن المستندات"),
    ] },
    { heading: "ما يجب أن تكتشفه صلة", rows: [
      ["07 سند الشحن الأصلي", `المرسل إليه الذي يطلبه الاعتماد: يطلب ${S29.credit.number} سند الشحن لأمر ${BANK.ar}، وهو صادر لأمر ${SUPPLIER.name}. وقد يرفضه البنك (في قائمة فحص البنك، وفي تنبيه المورّدة قبل التقديم)`],
      ["07 سند الشحن المصحح", "لأمر البنك كما يطلب الاعتماد"],
      ["القرار", "الدفع والقرض والإفراج قرارات البنك: تسجّلها صلة بمرجعه"],
    ] },
  ],
};

const SELECT30 = {
  rtl: true, title: S30.title,
  sub: `صعبة: أغذية مجمّدة في حاوية مبرّدة، والبنك بينكم وبين المورّدة. تبيع ${SUPPLIER.name} صدور وأجنحة دجاج مجمّدة من صنع الخرج إلى ${IMPORTER.name}، CFR ميناء سانت بطرسبرغ، ${money(S30, S30.total)}، المستندات مقابل الدفع. شهادة صحية وشهادة حلال، وتواريخ الانتهاء في قائمة التعبئة، وسجلات الحرارة من الوكيل.`,
  sections: [
    { heading: `شحنة جديدة، باسم ${IMPORTER.name}`, rows: deal(S30, { pay: "التحصيل المستندي", doc: "سند شحن ورقي", after: [["الصفقة", "تحت «سند شحن ورقي»", "في حاويات"]], more: [["الصفقة", "تحت «التحصيل المستندي»", "مقابل الدفع (D/P)"], ["الصفقة", "هل يموّلها بنككم؟", "دون تمويل"]] }) },
    { heading: "ما تسأله صلة لاحقاً", rows: [
      banksRow,
      [`${BANK.ar} (من رابطه): التحصيل`, "يقبل التحصيل"],
      proformaRow(S30), bankRow,
      ...lineRows(S30, batchesOf),
      ["قائمة التعبئة: تاريخ انتهاء الأجنحة", `في الأصل ${day(S30.badExpiry)}، وفي المصحح ${day(S30.lines[1].expires)}`],
      cooRow(S30),
      ["سند الشحن", `${S30.bl}؛ لأمر الشاحن؛ الحاوية المبرّدة ${S30.container}؛ الشحن ${day(S30.dates.bl)}؛ الوصول ${day(S30.dates.eta)}`],
      ["الشهادة الصحية", `${S30.health.number}، ${S30.health.verify}، ${day(S30.health.date)}؛ التشغيلتان KP-2610-B وKP-2610-W`],
      ["شهادة الحلال", `${S30.halal.number}، ${S30.halal.body}، ${day(S30.halal.date)}`],
      [`${SUPPLIER.name}: تعليمات التحصيل`, `المستندات مقابل الدفع، المبلغ ${money(S30, S30.total)}؛ ثم «أرسلوا الأصول إلى البنك»`],
      [`${BANK.ar}: الأصول ثم إشعاره`, `يسجّل وصول الأصول، ثم يرفع 08 إشعار التحصيل (المرجع ${S30.collection.ref})`],
      [`${IMPORTER.name}: الدفع`, "تدفعون للبنك، فيؤكد الدفع ويسلّمكم المستندات"],
      agentRow,
      [`${SHIPPING} بعد الوصول`, "يرفع 09 سجلات درجات الحرارة و10 إذن التسليم من رابطه (غيّروا الوصول إلى اليوم قبلهما)"],
    ] },
    { heading: "من يرفع كل ملف", rows: [
      [SUPPLIER.name, "01 الفاتورة المبدئية، 02 الفاتورة التجارية، 03 ← 03 المصحح قائمة التعبئة، 04 شهادة المنشأ الخليجية، 05 الشهادة الصحية، 06 شهادة الحلال، 07 سند الشحن"],
      [BANK.ar, "08 إشعار التحصيل (من رابطه)"],
      [SHIPPING, "09 سجلات درجات الحرارة، 10 إذن التسليم (من رابطه، بعد أن تسمّوه)"],
      brokerRow("ويُعدّ البيان بعد أن يسلّمكم البنك المستندات"),
    ] },
    { heading: "ما يجب أن تكتشفه صلة", rows: [
      ["03 قائمة التعبئة الأصلية", `الأغذية صالحة عند وصولها: الأجنحة تنتهي صلاحيتها في ${day(S30.badExpiry)}، قبل وصولها في ${day(S30.dates.eta)}`],
      ["03 قائمة التعبئة المصححة", "يمر فحص «الأغذية صالحة عند وصولها»"],
      ["البنك", "لا يسلّمكم البنك المستندات قبل الدفع"],
    ] },
  ],
};

const SELECT31 = {
  rtl: true, title: S31.title,
  sub: `صعبة جداً: يشتري بنككم البضاعة بإيصال أمانة ويبيعها لكم بعد تملّكها، بموجب اعتماد مستندي وفق eUCP، وسند شحن إلكتروني يصدره ${SHIPPING} في صلة لأمر البنك. تبيع ${SUPPLIER.name} بلاط سيراميك من صنع الرياض، CIF ميناء سانت بطرسبرغ، ${money(S31, S31.total)}. تأتي الفاتورة أولاً بأكثر من مبلغ الاعتماد، فيرفض البنك.`,
  sections: [
    { heading: `شحنة جديدة، باسم ${IMPORTER.name}`, rows: deal(S31, { pay: "اعتماد مستندي", doc: "سند شحن إلكتروني (eBL)", more: [["الصفقة", "تحت «اعتماد مستندي» (إن ظهر اختيار)", "اعتماد مستندي جديد"], ["الصفقة", "هل يموّلها بنككم؟", "مرابحة"]] }) },
    { heading: "ما تسأله صلة لاحقاً", rows: [
      proformaRow(S31), bankRow, creditRow,
      [`${BANK.ar} (من رابطه): إيصال الأمانة والاعتماد`, `يقرّر إيصال الأمانة (${S31.credit.trustReceipt})، ويرفع 02 الاعتماد المستندي: ${S31.credit.number}، ${money(S31, S31.total)}، القواعد eUCP، آخر موعد للشحن ${day(S31.credit.latest)}، الانتهاء ${day(S31.credit.expiry)}، التقديم خلال ${S31.credit.days} يوماً، سند الشحن الإلكتروني لأمر البنك المصدر`],
      [`${SUPPLIER.name}: من يصدر سند الشحن`, `${SHIPPING}، ببريد تستلمونه أنتم (مثلاً عنوانكم مع ‎+shipping‎ قبل @)`],
      [`${SHIPPING} (من رابطه): سند الشحن الإلكتروني`, `يعدّه من الملف، وتراجعه المورّدة، ثم يصدره بعد التحميل: السفينة ${S31.vessel} ${S31.voyage}، أربع حاويات (${S31.containers.join("، ")})، التحميل ${day(S31.dates.board)}، لأمر ${BANK.ar}، الطرف المُخطَر ${IMPORTER.name}`],
      ...lineRows(S31),
      ["الفاتورة: سعر البند 1 والإجمالي", `في الأصل ${num(S31.badPrice)} والإجمالي ${num(124000)}، وفي المصحح ${num(S31.lines[0].price)} والإجمالي ${num(S31.total)}`],
      ["قائمة التعبئة", `${S31.plNo}، البنود كما في الفاتورة`],
      cooRow(S31),
      ["شهادة التأمين", `${S31.insurance.number}، ${money(S31, S31.insurance.sum)} (110%)، تسري من التحميل ${day(S31.dates.board)}`],
      [`${SUPPLIER.name}: التقديم`, "تقدّم المستندات مع سند الشحن الإلكتروني في توقيع واحد (إلكترونياً، لا أصول بالبريد)"],
      [`${BANK.ar}: الفحص أول مرة`, "يجد الفاتورة أكثر من مبلغ الاعتماد ويرفضها مع السبب"],
      [`${SUPPLIER.name}: التقديم مرة ثانية`, "ترفع 03 المصحح وتقدّم من جديد؛ البنك يدفع"],
      [`${BANK.ar} و${IMPORTER.name}: بيع إيصال الأمانة`, "يسجّل البنك بيع إيصال الأمانة لكم بمرجع العقد، وتوافقون عليه، ثم ينقل البنك سند الشحن الإلكتروني إليكم"],
      [`${IMPORTER.name}: بعد الوصول`, `«غيّروا المواعيد» واجعلوا الوصول اليوم، ثم سلّموا سند الشحن الإلكتروني إلى ${SHIPPING} مقابل إذن التسليم`],
    ] },
    { heading: "من يرفع كل ملف", rows: [
      [SUPPLIER.name, "01 الفاتورة المبدئية، 03 ← 03 المصحح الفاتورة التجارية، 04 قائمة التعبئة، 05 شهادة المنشأ الخليجية، 06 شهادة التأمين"],
      [BANK.ar, "02 الاعتماد المستندي (من رابطه)، وقرار إيصال الأمانة وبيعها في صلة"],
      [SHIPPING, "سند الشحن الإلكتروني في صلة (لا ملف)، ثم 07 إذن التسليم (من رابطه)"],
      brokerRow("ويُعدّ البيان بعد أن يصلكم سند الشحن"),
    ] },
    { heading: "ما يجب أن تكتشفه صلة", rows: [
      ["03 الفاتورة الأصلية", `المستندات مقابل الاعتماد: الفاتورة ${num(124000)} ريال والاعتماد ${num(S31.total)} ريال، والتأمين دون 110% من الفاتورة`],
      ["03 الفاتورة المصححة", "يمر فحص «المستندات مقابل الاعتماد»"],
      ["إيصال الأمانة", "لا يصلكم سند الشحن الإلكتروني قبل بيع إيصال الأمانة"],
    ] },
  ],
};

const SELECT32 = {
  rtl: true, title: S32.title,
  sub: `الأصعب: كراسي من صنع الصين دخلت السعودية ودفعت رسومها في جدة، تبيعها ${SUPPLIER.name} من مخزونها إلى ${IMPORTER.name}، CFR ميناء سانت بطرسبرغ، ${money(S32, S32.total)}، باعتماد مستندي وسند شحن ورقي لأمر البنك. تصل البضاعة قبل الأصول: يصدر البنك ضماناً ملاحياً، ويسلّمكم الوكيل البضاعة مقابله، ثم يعود الضمان عند تسليم أصل من سند الشحن.`,
  sections: [
    { heading: `شحنة جديدة، باسم ${IMPORTER.name}`, rows: fromStock(deal({ ...S32, from: "SA" }, { pay: "اعتماد مستندي", doc: "سند شحن ورقي", after: [["الصفقة", "تحت «سند شحن ورقي»", "في حاويات"]], more: [["الصفقة", "تحت «اعتماد مستندي» (إن ظهر اختيار)", "اعتماد مستندي جديد"], ["الصفقة", "هل يموّلها بنككم؟", "دون تمويل"]] })) },
    { heading: "ما تسأله صلة لاحقاً", rows: [
      proformaRow(S32), bankRow, creditRow,
      [`${BANK.ar} (من رابطه): يصدر الاعتماد`, `يرفع 02 الاعتماد المستندي: ${S32.credit.number}، ${money(S32, S32.total)}، آخر موعد للشحن ${day(S32.credit.latest)}، الانتهاء ${day(S32.credit.expiry)}، التقديم خلال ${S32.credit.days} يوماً، سند الشحن لأمر البنك المصدر`],
      ...lineRows(S32),
      ["الفاتورة: رقم الاعتماد", `في الأصل ${S32.credit.badRef}، وفي المصحح ${S32.credit.number}`],
      ["قائمة التعبئة", `${S32.plNo}، البنود كما في الفاتورة`],
      ["البيان الجمركي في منفذ الدخول الأول", `${S32.entry.number}، ${S32.entry.office}، رقم الاستحقاق ${S32.entry.entitlement}، ${day(S32.entry.date)}؛ الرسوم مسددة`],
      ["سند الشحن", `${S32.bl}؛ لأمر ${BANK.ar}؛ الحاوية ${S32.container}؛ الشحن ${day(S32.dates.bl)}؛ الوصول ${day(S32.dates.eta)}`],
      [`${SUPPLIER.name}: التقديم`, "تقدّم المستندات وترسل الأصول بالبريد السريع إلى البنك"],
      [`${BANK.ar}: الفحص أول مرة`, "يجد رقم الاعتماد في الفاتورة خطأً ويرفض مع السبب؛ ترفع المورّدة 03 المصحح وتقدّم من جديد"],
      [`${IMPORTER.name}: البضاعة وصلت قبل الأصول`, `غيّروا الوصول إلى اليوم، واطلبوا من البنك ضماناً ملاحياً؛ يسجّله البنك (${S32.guarantee.number})`],
      agentRow,
      [`${SHIPPING}: إذن التسليم`, "يرفع 07 إذن التسليم مقابل الضمان الملاحي"],
      [`${BANK.ar} ثم ${IMPORTER.name}`, `يفرج البنك عن المستندات بعد الدفع ويظهّر سند الشحن إليكم؛ تسلّمون أصلاً منه إلى ${SHIPPING}، فيعود الضمان إلى البنك`],
    ] },
    { heading: "من يرفع كل ملف", rows: [
      [SUPPLIER.name, "01 الفاتورة المبدئية، 03 ← 03 المصحح الفاتورة التجارية، 04 قائمة التعبئة، 05 البيان الجمركي في منفذ الدخول الأول، 06 سند الشحن"],
      [BANK.ar, "02 الاعتماد المستندي (من رابطه)، والضمان الملاحي في صلة"],
      [SHIPPING, "07 إذن التسليم (من رابطه) مقابل الضمان"],
      brokerRow("ويُعدّ البيان"),
    ] },
    { heading: "ما يجب أن تكتشفه صلة", rows: [
      ["03 الفاتورة الأصلية", `رقم الاعتماد في الفاتورة: تذكر الفاتورة الاعتماد ${S32.credit.badRef}، وهذا الاعتماد ${S32.credit.number}`],
      ["03 الفاتورة المصححة", "يمر فحص «المستندات مقابل الاعتماد»"],
      ["الرسوم", "سُدّدت في منفذ الدخول الأول بجدة: لا رسوم في روسيا"],
      ["الضمان", "يصدر إذن التسليم مقابل الضمان قبل وصول الأصول، ويعود الضمان بعد تسليم أصل"],
    ] },
  ],
};

// ------------------------------------------------------------------ the README

const README = `# صلة، تجربة يدوية: الحزم 23 إلى 32 (بالعربية)، من الأسهل إلى الأصعب

الموقع: https://test.sila.example (الموقع التجريبي). استخدموا الواجهة العربية. تستخدم هذه الحزم شركاتكم كما في الحزم 20 إلى 22:
- المستورد ${IMPORTER.name}
- المورد ${SUPPLIER.name} (في هذه المستندات مؤسسة تجارية في جدة)
- المخلّص ${BROKER}
- ${SHIPPING}: الوكيل الملاحي في سانت بطرسبرغ، والخط الذي يصدر سند الشحن الإلكتروني في 31
- البنك (26، 29، 30، 31، 32): ${BANK.ar}، يصله رابط على أي بريد تعطونه. سمّوه ببريد تستلمونه أنتم.

في كل مجلد ملف \`00 ما تختارونه\`: إجابات الشحنة الجديدة، وما تسأله صلة لاحقاً، ومن يرفع كل ملف، وما يجب أن تكتشفه صلة. ابدأوا بالحزمة 23؛ الحزمتان 23 و24 سهلتان، وتزداد الصعوبة حتى 32.

التواريخ: لا تقبل صلة مستنداً مؤرخاً بعد الغد. يصدر إذن التسليم بعد وصول البضاعة: قبله غيّروا الوصول إلى اليوم من الملف.

| الحزمة | النقل | الدفع | الجديد فيها |
|---|---|---|---|
| 23 | بري | دفع مقدّم | تسجيل الدفع وتأكيد المورّدة |
| 24 | جوي | حساب مفتوح | وثيقة الشحن الجوي |
| 25 | بحري من الصين | حساب مفتوح | مستند شحن بحري غير قابل للتداول، منشأ غير خليجي |
| 26 | بحري | تحصيل مقابل القبول (D/A) | الكمبيالة وقبولها |
| 27 | جوي | دفع مقدّم بتحويل | تأكيد التحويل، وزارة الصحة، شهادة تحليل لكل تشغيلة |
| 28 | بري | حساب مفتوح | سيارات مستعملة، البيان الجمركي السعودي لمنفذ الدخول الأول |
| 29 | بحري | اعتماد مستندي | قرض استيراد مقابل إيصال أمانة، علامة G، سند لأمر البنك |
| 30 | بحري، مبرّد | تحصيل مقابل الدفع (D/P) | أغذية مجمّدة، حلال، سجلات الحرارة |
| 31 | بحري | اعتماد مستندي (eUCP) | مرابحة، سند شحن إلكتروني، رفض البنك ثم القبول |
| 32 | بحري | اعتماد مستندي | بضاعة من مخزون سعودي، ضمان ملاحي قبل وصول الأصول |

${[SELECT23, SELECT24, SELECT25, SELECT26, SELECT27, SELECT28, SELECT29, SELECT30, SELECT31, SELECT32].map((x) => `## ${x.title}\n\n${x.sub}\n\n- **ما يجب أن تكتشفه صلة:** ${x.sections[3].rows.map((r) => `${r[0]}: ${r[1]}`).join("؛ ")}.\n`).join("\n")}
كل المستندات متخيّلة. أرقام الحاويات ووثائق الشحن الجوي والآيبان بأرقام تحقق صحيحة.

تم التحقق: مُرّرت كل شحنة على قواعد صلة بهذه الإجابات والمستندات: كل خطأ مقصود يُكتشف بالفحص المذكور، والنسخة المصححة تزيله، ولا يفشل شيء آخر.
`;

// ------------------------------------------------------------------ the pack

const cmrOf = (f, o) => consignmentNote(f, f.packages, { from: "الرياض", driver: "ماجد الشمري، السائق", ...o });
const awbOf = (f, o = {}) => airWaybill(f, { title: "وثيقة الشحن الجوي", number: "رقم الوثيقة", from: f.pol.includes("جدة") ? "جدة" : "الرياض", ...o });
const entryRows = (f) => f.lines.map((l) => [l.desc, l.hs.slice(0, 6), N.ORIGIN[l.origin], `${num(l.qty, 0)} ${l.unit}`]);
const held = (f, extra) => [["الفاتورة التجارية", f.invoiceNo, "1"], ["قائمة التعبئة", f.plNo, "1"], ["شهادة المنشأ الخليجية", f.coo.number, "1"], ["الشهادة الصحية", f.health.number, "1"], ...extra, ["سند الشحن", f.bl, "3/3"]];

const shipments = [
  { key: S23.key, select: SELECT23, docs: [
    ["01 الفاتورة المبدئية.pdf", proforma(S23, { payment: ADVANCE, validUntil: "2026-11-25" })],
    ["02 الفاتورة التجارية (خطأ - شرط التسليم).pdf", invoice(S23, { payment: ADVANCE, incoterm: S23.badIncoterm })],
    ["02 الفاتورة التجارية (مصحح).pdf", invoice(S23, { payment: ADVANCE })],
    ["03 شهادة المنشأ الخليجية.pdf", gccOrigin({ ...S23, vessel: "شاحنة", voyage: S23.plate }, { number: S23.coo.number, chamber: S23.coo.chamber })],
    ["04 سند النقل البري.pdf", cmrOf(S23, { route: "الرياض، الدمام، الخفجي، بوغرانيتشني", attached: "الفاتورة، شهادة المنشأ الخليجية", title: "سند النقل البري (CMR)" })],
  ] },
  { key: S24.key, select: SELECT24, docs: [
    ["01 الفاتورة المبدئية.pdf", proforma(S24, { payment: OPEN(45, "وثيقة الشحن الجوي"), validUntil: "2026-11-26" })],
    ["02 الفاتورة التجارية.pdf", invoice(S24, { payment: OPEN(45, "وثيقة الشحن الجوي") })],
    ["03 شهادة المنشأ الخليجية.pdf", gccOrigin({ ...S24, vessel: "الرحلة", voyage: S24.flight }, { number: S24.coo.number, chamber: S24.coo.chamber })],
    ["04 وثيقة الشحن الجوي (خطأ - الوزن القائم).pdf", awbOf(S24, { gross: S24.badGross })],
    ["04 وثيقة الشحن الجوي (مصحح).pdf", awbOf(S24)],
    ["05 إذن التسليم.pdf", airDeliveryOrder(S24, { number: "KACS-DO-26-31240", agent: AIR_AGENT, ref: S24.awb, against: "وثيقة الشحن الجوي" })],
  ] },
  { key: S25.key, select: SELECT25, docs: [
    ["01 الفاتورة المبدئية.pdf", proforma(S25, { payment: OPEN(60, "مستند الشحن البحري"), validUntil: "2026-11-19" })],
    ["02 الفاتورة التجارية.pdf", invoice(S25, { payment: OPEN(60, "مستند الشحن البحري") })],
    ["03 شهادة التأمين.pdf", insurance(S25, { late: false, payee: pty(IMPORTER) })],
    ["04 مستند الشحن البحري (خطأ - المرسل إليه).pdf", billOfLading(S25, { waybill: true, consignee: S25.badConsignee })],
    ["04 مستند الشحن البحري (مصحح).pdf", billOfLading(S25, { waybill: true })],
    ["05 إذن التسليم.pdf", deliveryOrder(S25, { number: "NSH-DO-26-0225", ref: S25.swb, against: "مستند الشحن البحري" })],
  ] },
  { key: S26.key, select: SELECT26, docs: [
    ["01 الفاتورة المبدئية.pdf", proforma(S26, { payment: DA(S26), validUntil: "2026-11-24" })],
    ["02 الفاتورة التجارية.pdf", invoice(S26, { payment: DA(S26), batches: true })],
    ["03 قائمة التعبئة.pdf", packingList(S26, { batches: true })],
    ["04 شهادة المنشأ الخليجية.pdf", gccOrigin(S26, { number: S26.coo.number, chamber: S26.coo.chamber })],
    ["05 سند الشحن.pdf", billOfLading(S26, { toOrder: true })],
    ["06 الشهادة الصحية (خطأ - مؤرخة بعد الشحن).pdf", healthCertificate(S26, S26.lines.map((l) => l.batch), { date: "2026-11-04" })],
    ["06 الشهادة الصحية (مصحح).pdf", healthCertificate(S26, S26.lines.map((l) => l.batch))],
    ["07 الكمبيالة.pdf", billOfExchange(S26)],
    ["08 إشعار التحصيل من البنك.pdf", collectionAdvice(S26, { da: true, held: held(S26, [["الكمبيالة", S26.draft.number, "1"]]) })],
    ["09 إذن التسليم.pdf", deliveryOrder(S26, { number: "NSH-DO-26-0226", ref: S26.bl })],
  ] },
  { key: S27.key, select: SELECT27, docs: [
    ["01 الفاتورة المبدئية.pdf", proforma(S27, { payment: ADVANCE, validUntil: "2026-11-23" })],
    ["02 تأكيد التحويل المصرفي.pdf", transferCopy(S27)],
    ["03 الفاتورة التجارية.pdf", invoice(S27, { payment: `${ADVANCE}، سُدّد بالتحويل ${S27.transfer.ref}`, batches: true })],
    ["04 شهادة المنشأ الخليجية.pdf", gccOrigin({ ...S27, vessel: "الرحلة", voyage: S27.flight }, { number: S27.coo.number, chamber: S27.coo.chamber })],
    ["05 شهادة التحليل (خطأ - تشغيلة واحدة).pdf", certificate(S27, { title: "شهادة تحليل", subtitle: "Certificate of analysis", number: S27.coa.number, date: S27.coa.date, body: S27.coa.lab, color: "#37474f", lines: ["مختبر معتمد", "المملكة العربية السعودية"],
      table: { cols: [["المنتج", "l"], ["التشغيلة", "l"], ["النتيجة", "l"]], rows: [[S27.lines[0].desc, S27.lines[0].batch, "مطابقة للمواصفة الخليجية"]] }, text: "حُللت العينة أعلاه ووُجدت مطابقة للمواصفات الخليجية لمستحضرات التجميل." })],
    ["05 شهادة التحليل (مصحح).pdf", certificate(S27, { title: "شهادة تحليل", subtitle: "Certificate of analysis", number: S27.coa.number, date: S27.coa.date, body: S27.coa.lab, color: "#37474f", lines: ["مختبر معتمد", "المملكة العربية السعودية"],
      table: { cols: [["المنتج", "l"], ["التشغيلة", "l"], ["النتيجة", "l"]], rows: S27.lines.map((l) => [l.desc, l.batch, "مطابقة للمواصفة الخليجية"]) }, text: "حُللت عينات التشغيلتين أعلاه ووُجدت مطابقة للمواصفات الخليجية لمستحضرات التجميل." })],
    ["06 وثيقة الشحن الجوي.pdf", awbOf(S27)],
    ["07 خطاب طلب الإفراج (وزارة الصحة).pdf", russiaPaper({ title: "خطاب طلب إفراج", subtitle: "Release request letter (Ministry of Health)", number: S27.relreq.number, date: S27.relreq.date, body: "شركة نور التجارية، إلى وزارة الصحة",
      text: `نرجو الإفراج عن الشحنة الواردة على وثيقة الشحن الجوي ${S27.awb}: شامبو وكريم لتطرية البشرة من ${S27.producer.ar}، التشغيلتان ${S27.lines.map((l) => l.batch).join(" و")}، مع شهادة التحليل ${S27.coa.number}.` })],
    ["08 إذن التسليم.pdf", airDeliveryOrder(S27, { number: "KACS-DO-26-31288", agent: AIR_AGENT, ref: S27.awb, against: "وثيقة الشحن الجوي" })],
  ] },
  { key: S28.key, select: SELECT28, docs: [
    ["01 الفاتورة المبدئية.pdf", proforma(S28, { payment: OPEN(30, "سند النقل البري"), validUntil: "2026-11-27" })],
    ["02 الفاتورة التجارية (خطأ - سنة الصنع).pdf", invoice(S28, { payment: OPEN(30, "سند النقل البري"), vehicles: true, years: { 1: S28.badYear } })],
    ["02 الفاتورة التجارية (مصحح).pdf", invoice(S28, { payment: OPEN(30, "سند النقل البري"), vehicles: true })],
    ["03 البيان الجمركي في منفذ الدخول الأول.pdf", entryDeclaration(S28, { what: S28.lines.flatMap((l) => l.vins.map((v) => [`${l.desc}، رقم الهيكل ${v}`, l.hs.slice(0, 6), "اليابان", "1 سيارة"])) })],
    ["04 سند النقل البري.pdf", cmrOf(S28, { route: "الرياض، الدمام، الخفجي، بوغرانيتشني", attached: "الفاتورة، البيان الجمركي في منفذ الدخول الأول", unit: "سيارة", title: "سند النقل البري (CMR)",
      rows: S28.lines.flatMap((l) => l.vins.map((v) => [`رقم الهيكل ${v}`, "1 سيارة", l.desc, l.hs.slice(0, 6), num(l.gross / l.qty, 0)])) })],
  ] },
  { key: S29.key, select: SELECT29, docs: [
    ["01 الفاتورة المبدئية.pdf", proforma(S29, { payment: LC(S29), validUntil: "2026-11-21" })],
    ["02 الاعتماد المستندي.pdf", letterOfCredit(S29, { calls: `فاتورة تجارية موقعة تذكر رقم هذا الاعتماد؛ قائمة تعبئة؛ مجموعة كاملة من سندات الشحن النظيفة المشحونة على متن السفينة لأمر ${BANK.ar} يُخطَر بها ${IMPORTER.ar}، أجور الشحن مدفوعة؛ شهادة منشأ خليجية؛ شهادة فحص النوع الخليجية (علامة G) للطرازين DW-50 وDI-55` })],
    ["03 الفاتورة التجارية.pdf", invoice(S29, { payment: LC(S29), credit: S29.credit.number })],
    ["04 قائمة التعبئة.pdf", packingList(S29)],
    ["05 شهادة المنشأ الخليجية.pdf", gccOrigin(S29, { number: S29.coo.number, chamber: S29.coo.chamber })],
    ["06 شهادة علامة G.pdf", certificate(S29, { title: "شهادة فحص النوع الخليجية (علامة G)", subtitle: "Gulf type-examination certificate", number: S29.gmark.number, date: S29.gmark.date, body: S29.gmark.body, color: "#283593", lines: ["جهة مقبولة لدى هيئة التقييس لدول مجلس التعاون", "الدمام، المملكة العربية السعودية"],
      extra: [["مرجع التحقق", S29.gmark.gcts], ["سارية حتى", day(S29.gmark.until)]], table: { cols: [["الطراز", "l"], ["المنتج", "l"]], rows: S29.lines.map((l) => [l.model, l.desc]) },
      text: "فُحص النوع وفق اللائحة الفنية الخليجية للأجهزة والمعدات الكهربائية منخفضة الجهد، ووُجد مطابقاً، ويجوز وضع علامة المطابقة الخليجية (G) عليه." })],
    ["07 سند الشحن (خطأ - لأمر الشاحن).pdf", billOfLading(S29, { toOrder: true })],
    ["07 سند الشحن (مصحح).pdf", billOfLading(S29, { toBank: true })],
    ["08 إذن التسليم.pdf", deliveryOrder(S29, { number: "NSH-DO-26-0229", ref: S29.bl })],
  ] },
  { key: S30.key, select: SELECT30, docs: [
    ["01 الفاتورة المبدئية.pdf", proforma(S30, { payment: DP, validUntil: "2026-11-25" })],
    ["02 الفاتورة التجارية.pdf", invoice(S30, { payment: DP, batches: true })],
    ["03 قائمة التعبئة (خطأ - انتهاء الأجنحة).pdf", packingList(S30, { batches: true, expiries: { 1: S30.badExpiry } })],
    ["03 قائمة التعبئة (مصحح).pdf", packingList(S30, { batches: true })],
    ["04 شهادة المنشأ الخليجية.pdf", gccOrigin(S30, { number: S30.coo.number, chamber: S30.coo.chamber })],
    ["05 الشهادة الصحية.pdf", healthCertificate(S30, S30.lines.map((l) => l.batch))],
    ["06 شهادة الحلال.pdf", certificate(S30, { title: "شهادة حلال", subtitle: "Halal certificate", number: S30.halal.number, date: S30.halal.date, body: S30.halal.body, color: SFDA.color, lines: SFDA.lines,
      table: { cols: [["المنتج", "l"], ["التشغيلة", "l"], ["الصافي كغ", "r"]], rows: S30.lines.map((l) => [l.desc, l.batch, num(l.net, 0)]) },
      text: "نشهد بأن الدواجن أعلاه ذُبحت وفق الشريعة الإسلامية في منشأة خاضعة لرقابة الهيئة، وأن منتجاتها حلال." })],
    ["07 سند الشحن.pdf", billOfLading(S30, { toOrder: true })],
    ["08 إشعار التحصيل من البنك.pdf", collectionAdvice(S30, { held: held(S30, [["شهادة الحلال", S30.halal.number, "1"]]) })],
    ["09 سجلات درجات الحرارة.pdf", temperatureRecords(S30)],
    ["10 إذن التسليم.pdf", deliveryOrder(S30, { number: "NSH-DO-26-0230", ref: S30.bl })],
  ] },
  { key: S31.key, select: SELECT31, docs: [
    ["01 الفاتورة المبدئية.pdf", proforma(S31, { payment: LC(S31, "UCP 600 وeUCP"), validUntil: "2026-11-20" })],
    ["02 الاعتماد المستندي.pdf", letterOfCredit(S31, { rules: "EUCP LATEST VERSION", calls: `فاتورة تجارية؛ قائمة تعبئة؛ سند شحن إلكتروني صادر في صلة لأمر ${BANK.ar} يُخطَر به ${IMPORTER.ar}، أجور الشحن مدفوعة؛ شهادة تأمين بنسبة 110% من قيمة الفاتورة تغطي جميع الأخطار من ميناء الشحن؛ شهادة منشأ خليجية`,
      more: [["47A", "شروط إضافية", `يشتري البنك المصدر البضاعة بموجب إيصال الأمانة ${S31.credit.trustReceipt}، ويبيعها لطالب فتح الاعتماد بعد تملّكها. تُقدَّم السجلات الإلكترونية في صلة إلى البنك المصدر.`]] })],
    ["03 الفاتورة التجارية (خطأ - أكثر من الاعتماد).pdf", invoice(S31, { payment: LC(S31, "UCP 600 وeUCP"), credit: S31.credit.number, prices: { 0: S31.badPrice }, total: 124000 })],
    ["03 الفاتورة التجارية (مصحح).pdf", invoice(S31, { payment: LC(S31, "UCP 600 وeUCP"), credit: S31.credit.number })],
    ["04 قائمة التعبئة.pdf", packingList(S31)],
    ["05 شهادة المنشأ الخليجية.pdf", gccOrigin(S31, { number: S31.coo.number, chamber: S31.coo.chamber })],
    ["06 شهادة التأمين.pdf", insurance(S31, { late: false })],
    ["07 إذن التسليم.pdf", deliveryOrder(S31, { number: "NSH-DO-26-0231", ref: `سند الشحن الإلكتروني NSH-EBL-26-0231، ${S31.vessel} ${S31.voyage}` })],
  ] },
  { key: S32.key, select: SELECT32, docs: [
    ["01 الفاتورة المبدئية.pdf", proforma(S32, { payment: LC(S32), validUntil: "2026-11-22" })],
    ["02 الاعتماد المستندي.pdf", letterOfCredit(S32, { calls: `فاتورة تجارية موقعة تذكر رقم هذا الاعتماد؛ قائمة تعبئة؛ مجموعة كاملة من سندات الشحن النظيفة المشحونة على متن السفينة لأمر ${BANK.ar} يُخطَر بها ${IMPORTER.ar}، أجور الشحن مدفوعة` })],
    ["03 الفاتورة التجارية (خطأ - رقم الاعتماد).pdf", invoice(S32, { payment: LC(S32), credit: S32.credit.badRef })],
    ["03 الفاتورة التجارية (مصحح).pdf", invoice(S32, { payment: LC(S32), credit: S32.credit.number })],
    ["04 قائمة التعبئة.pdf", packingList(S32)],
    ["05 البيان الجمركي في منفذ الدخول الأول.pdf", entryDeclaration(S32, { what: entryRows(S32) })],
    ["06 سند الشحن.pdf", billOfLading(S32, { toBank: true })],
    ["07 إذن التسليم.pdf", deliveryOrder(S32, { number: "NSH-DO-26-0232", ref: S32.bl, note: `صدر مقابل الضمان الملاحي ${S32.guarantee.number} من ${BANK.ar}، إلى حين تسليم أصل من سند الشحن.` })],
  ] },
];

module.exports = { SUPPLIER, IMPORTER, BANK, ...D, OPEN, ADVANCE, DP, DA, LC, entryDeclaration, billOfExchange, transferCopy, cmrOf, awbOf, banksRow, creditRow, proformaRow, cooRow, brokerRow };
if (require.main === module) {
  const OUT = path.resolve(process.argv[2] ?? "Sila-run-pack-Nour-23-32");
  writePack({ out: OUT, readme: README, shipments }).then((zip) => console.log(zip)).catch((e) => { console.error(e.message ?? e); process.exit(1); });
}
