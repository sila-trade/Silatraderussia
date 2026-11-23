// Tawfiq's manual runs, packs 43 to 47, all in Arabic, on his companies on the site, as packs 20 to 42: two easy, one
// medium, then two hard, over the exception runs E1 and E5 (manual runs, 17 and 18 November). Nour test supplier (a
// Saudi trading house in Jeddah) sells to Nour Trading Co, cleared by his brokerage; his carrier, Nour shipping, is the
// shipping agent at Saint Petersburg; his bank is Sila's test bank on its link. The papers are made with packs 17 to 42's
// builders; the facts are in nour-43-47-data.cjs, which the replay through Sila's rules reads too
// (server/test/packs-43-52.test.ts). Each planted defect is one a fixed rule in Sila checks, beside its corrected copy:
//  43 (easy) glassware made in China, flown from Guangzhou, open account: the invoice says made in Vietnam, where the
//     file was opened as made in China;
//  44 (easy) aluminium foil by road from Dammam: the invoice gives each line's packages and weights, so no packing list is
//     asked; the supplier adds one anyway, 800 kg under the consignment note;
//  45 cookware and porcelain tea sets by sea from Ningbo on a sea waybill, paid in advance: the invoice gives the tea
//     sets ceramic's code, not the porcelain code the file declares;
//  46 sanitaryware by sea under a credit: the bill to the shipper's order, where the credit asks for the issuing bank's;
//     the bank refuses it, and the brokerage, which can't send a document the bank holds back, asks Nour Trading Co for
//     a correction of its own (the importer's licence number on the invoice), which the importer asks of the supplier;
//  47 office furniture by sea under a credit whose latest day to ship falls before the sailing: the importer asks its
//     bank for an amendment, the bank declines the first with its reference, issues the second, the supplier accepts it.
// Everything is made up. The pack's layout is kit.cjs's (README.md in this folder).
//   node scripts/packs/nour-43-47.cjs <out dir>   (writes <out dir> and <out dir>.zip)
const path = require("path");
const { num, arDay, writePack } = require("./kit.cjs");
const { AIR_AGENT, airWaybill, airDeliveryOrder } = require("./nour-17-19.cjs");
const N = require("./nour-20-22.cjs");
const T = require("./nour-23-32.cjs");
const D = require("./nour-43-47-data.cjs");
const { SUPPLIER, IMPORTER, BANK, BROKER, SHIPPING, CUR, money, pty, issuer, proforma, invoice, packingList, gccOrigin, billOfLading,
  deliveryOrder, letterOfCredit, deal, lineRows, bankRow, agentRow, arrivedRow } = N;
const { OPEN, ADVANCE, LC, transferCopy, cmrOf, creditRow, proformaRow, cooRow, brokerRow } = T;
const { S43, S44, S45, S46, S47 } = D;
const day = arDay;
// the countries these packs name beyond packs 20 to 42's
N.ORIGIN.VN = "فيتنام"; N.COUNTRY.VN = "فيتنام";

// ------------------------------------------------------------------ the papers packs 17 to 42 didn't need

/** The invoice with every line's origin as `origin` (a defect: another country than the goods were made in). */
const invoiceMadeIn = (f, o, origin) => invoice({ ...f, lines: f.lines.map((l) => ({ ...l, origin })) }, o);
/** The invoice with line `i`'s tariff code as `hs` (a defect: a code other than the one the file declares). */
const invoiceCoded = (f, o, i, hs) => invoice({ ...f, lines: f.lines.map((l, j) => (j === i ? { ...l, hs } : l)) }, o);
/** The invoice with the buyer's import licence number, as the brokerage asked for it. */
const LICENCE = "IL-2026-204417";
function invoiceWithLicence(f, o) {
  const b = invoice(f, o);
  return { ...b, meta2: [...b.meta2, ["رقم ترخيص الاستيراد للمشتري", LICENCE]] };
}
/** The packing list with line 1's gross weight as `gross` (a defect: under the consignment note's). */
const packingGross = (f, gross) => packingList({ ...f, plNo: f.plNo, gross: f.gross - (f.lines[0].gross - gross), lines: f.lines.map((l, i) => (i ? l : { ...l, gross })) });
/** The issuing bank's amendment to its credit, as it prints its MT707 (UCP 600 Art. 10). */
function creditAmendment(f) {
  const c = f.credit;
  const rows = [
    ["20", "رقم الاعتماد", c.number], ["26E", "رقم التعديل", c.amendment], ["30", "تاريخ التعديل", day(f.dates.amend)], ["31C", "تاريخ إصدار الاعتماد", day(f.dates.lc)],
    ["44C", "آخر موعد للشحن", `${day(c.amended)} (بدلاً من ${day(c.latest)})`], ["31E", "تاريخ الانتهاء", `${day(c.expiry)}، دون تغيير`],
    ["79Z", "البيان", "جميع الشروط الأخرى دون تغيير. يُرجى إبلاغ المستفيد وطلب قبوله هذا التعديل أو رفضه."],
  ];
  return {
    rtl: true, issuer: issuer(BANK, "ب", [`SWIFT ${BANK.bic}`]), title: "تعديل اعتماد مستندي", subtitle: "Amendment to a documentary credit · MT707",
    meta: [["رقم الاعتماد", c.number], ["رقم التعديل", c.amendment], ["التاريخ", day(f.dates.amend)]],
    parties: [{ label: "طالب فتح الاعتماد", lines: pty(IMPORTER) }, { label: "المستفيد", lines: pty(SUPPLIER) }],
    table: { cols: [["الحقل", "l"], ["البيان", "l"], ["القيمة", "l"]], rows },
    cert: "لا يسري هذا التعديل على المستفيد إلا بقبوله إياه (UCP 600، المادة 10)، ويبقى الاعتماد قبل ذلك بشروطه الأصلية.",
    signer: { name: "قسم الاعتمادات المستندية", role: BANK.ar }, place: "روسيا", date: f.dates.amend, stamp: { text: `${BANK.ar} · الاعتمادات`, color: BANK.color },
  };
}

// ------------------------------------------------------------------ the select sheets, in Arabic (the screens' Arabic words)

const containersRow = ["الصفقة", "تحت «سند شحن ورقي»", "في حاويات"];
const originalsRow = (how) => ["الصفقة", "تحت «سند شحن ورقي»: الأصول", how];
const creditMore = [["الصفقة", "تحت «اعتماد مستندي» (إن ظهر اختيار)", "اعتماد مستندي جديد"], ["الصفقة", "هل يموّلها بنككم؟", "دون تمويل"]];
// documents go on to the brokerage as they come in: under a credit it reads the invoice as sent, before the bank's check
const automatic = (rows) => rows.map((r) => (r[1] === "عند وصول المستندات" ? [r[0], r[1], "أرسلوها تلقائياً"] : r));

const SELECT43 = {
  rtl: true, title: S43.title,
  sub: `سهلة: جواً من قوانغتشو، والبضاعة من صنع الصين تشحنها المورّدة السعودية مباشرة. تبيع ${SUPPLIER.name} أكواباً وأطباقاً زجاجية إلى ${IMPORTER.name}، CPT مطار شيريميتيفو، ${money(S43, S43.total)}، تُدفع خلال 30 يوماً من تاريخ وثيقة الشحن الجوي. تأتي الفاتورة أولاً وفيها «المنشأ: فيتنام» لكل بند.`,
  sections: [
    { heading: `شحنة جديدة، باسم ${IMPORTER.name}`, rows: deal(S43, { pay: "الحساب المفتوح", how: "جوي", post: "مطار شيريميتيفو" }) },
    { heading: "ما تسأله صلة لاحقاً", rows: [
      proformaRow(S43), ...lineRows(S43),
      ["الفاتورة: المنشأ", "في الأصل فيتنام لكل بند، وفي المصحح الصين: الفاتورة تذكر المنشأ وتشهد به، فلا تُطلب شهادة منشأ"],
      ["الفاتورة: علامات الشحن", S43.marks],
      ["وثيقة الشحن الجوي", `${S43.awb}؛ ${S43.carrier.ar}، الرحلة ${S43.flight}؛ ${num(S43.packages, 0)} طرداً، ${num(S43.gross, 0)} كغ؛ من قوانغتشو (CNCAN)؛ ${day(S43.dates.awb)}`],
      [`${IMPORTER.name}: إذن التسليم`, `ترفعونه بعد الوصول: ${AIR_AGENT.ar}، KACS-DO-26-31443`],
    ] },
    { heading: "من يرفع كل ملف", rows: [
      [SUPPLIER.name, "01 الفاتورة المبدئية، 02 ← 02 المصحح الفاتورة التجارية، 03 وثيقة الشحن الجوي"],
      [IMPORTER.name, "04 إذن التسليم"],
      brokerRow(),
    ] },
    { heading: "ما يجب أن تكتشفه صلة", rows: [
      ["02 الفاتورة الأصلية", "المنشأ متطابق: فيتنام في الفاتورة، والصين عند فتح الملف. تنبيه لا يعيد الفاتورة: تصحّحها المورّدة، أو تصحّحون أنتم بلد المنشأ في الملف"],
      ["02 الفاتورة المصححة", "يمر فحص «المنشأ متطابق»"],
      ["الرسوم", "منشأ صيني: رسوم 5%"],
    ] },
  ],
};

const SELECT44 = {
  rtl: true, title: S44.title,
  sub: `سهلة: براً من الدمام إلى بوغرانيتشني. تبيع ${SUPPLIER.name} رقائق ألومنيوم منزلية من صنع الدمام إلى ${IMPORTER.name}، DAP منفذ بوغرانيتشني، ${money(S44, S44.total)}، تُدفع خلال 30 يوماً. تذكر الفاتورة طرود كل بند وأوزانه، فلا تُطلب قائمة تعبئة (تعليمات الجمارك 43/2024). ترفع المورّدة قائمة تعبئة مع ذلك من «إضافة مستند»، وزنها القائم أقل من سند النقل البري بـ 800 كغ.`,
  sections: [
    { heading: `شحنة جديدة، باسم ${IMPORTER.name}`, rows: deal(S44, { pay: "الحساب المفتوح", how: "بري", doc: "سند النقل البري", post: "منفذ بوغرانيتشني" }) },
    { heading: "ما تسأله صلة لاحقاً", rows: [
      proformaRow(S44), ...lineRows(S44),
      ["الفاتورة: علامات الشحن", S44.marks],
      cooRow(S44),
      ["سند النقل البري", `${S44.cmr}؛ الشاحنة ${S44.plate}؛ المرسل إليه ${IMPORTER.name}؛ التحميل ${day(S44.dates.cmr)}؛ الوصول إلى المنفذ ${day(S44.dates.eta)}؛ ${num(S44.packages, 0)} كرتون، ${num(S44.gross, 0)} كغ`],
      [`${SUPPLIER.name}: «إضافة مستند»`, `قائمة التعبئة ${S44.plNo}، وليست مطلوبة؛ في الأصل البند 1 قائم ${num(S44.badGross, 0)} كغ (الإجمالي ${num(S44.gross - 800, 0)})، وفي المصحح ${num(S44.lines[0].gross, 0)} كغ (الإجمالي ${num(S44.gross, 0)})`],
    ] },
    { heading: "من يرفع كل ملف", rows: [
      [SUPPLIER.name, "01 الفاتورة المبدئية، 02 الفاتورة التجارية، 03 شهادة المنشأ الخليجية، 04 سند النقل البري، ثم 05 ← 05 المصحح قائمة التعبئة من «إضافة مستند»"],
      brokerRow(),
    ] },
    { heading: "ما يجب أن تكتشفه صلة", rows: [
      ["الفاتورة", "لا تُطلب قائمة تعبئة: الفاتورة تذكر طرود كل بند وأوزانه"],
      ["05 قائمة التعبئة الأصلية", `المستندات المضافة خارج القائمة متطابقة: قائمة التعبئة ${num(S44.gross - 800, 0)} كغ، والفاتورة وسند النقل البري ${num(S44.gross, 0)} كغ، أي أقل بـ 800 كغ. تنبيه لا يعيدها ولا يوقف شيئاً`],
      ["05 قائمة التعبئة المصححة", "يمر الفحص: تتطابق مع مستندات الملف"],
    ] },
  ],
};

const SELECT45 = {
  rtl: true, title: S45.title,
  sub: `متوسطة: بحراً من نينغبو بمستند شحن بحري غير قابل للتداول، والبضاعة من صنع الصين، تدفعون ثمنها مقدّماً. تبيع ${SUPPLIER.name} أطقم أواني طهي من الصلب وأطقم شاي من البورسلين إلى ${IMPORTER.name}، CFR ميناء سانت بطرسبرغ، ${money(S45, S45.total)}. تأتي الفاتورة أولاً برمز الخزف لأطقم الشاي، لا رمز البورسلين الذي يصرّح به الملف.`,
  sections: [
    { heading: `شحنة جديدة، باسم ${IMPORTER.name}`, rows: deal(S45, { pay: "الدفع المقدّم", doc: "مستند الشحن البحري غير القابل للتداول" }) },
    { heading: "ما تسأله صلة لاحقاً", rows: [
      proformaRow(S45), bankRow,
      [`${IMPORTER.name}: تأكيد التحويل`, `${S45.transfer.ref}، ${day(S45.transfer.date)}، ${money(S45, S45.total)}، إلى الحساب ${SUPPLIER.bank.account}`],
      [`${SUPPLIER.name}: الدفعة`, "تؤكد وصول الدفعة، فتُطلب منها مستندات الشحن"],
      ...lineRows(S45),
      ["الفاتورة: رمز طقم الشاي", `في الأصل ${S45.badHs}، وفي المصحح ${S45.lines[1].hs}`],
      ["الفاتورة: المنشأ", "الصين لكل بند: الفاتورة تذكر المنشأ وتشهد به، فلا تُطلب شهادة منشأ"],
      ["مستند الشحن البحري", `${S45.swb}، ${S45.carrier.ar}؛ المرسل إليه ${IMPORTER.name}؛ السفينة ${S45.vessel} ${S45.voyage}؛ الحاوية ${S45.container}؛ الشحن ${day(S45.dates.board)}؛ الوصول ${day(S45.dates.eta)}`],
      agentRow, arrivedRow("05"),
    ] },
    { heading: "من يرفع كل ملف", rows: [
      [SUPPLIER.name, "01 الفاتورة المبدئية، 03 ← 03 المصحح الفاتورة التجارية، 04 مستند الشحن البحري"],
      [IMPORTER.name, "02 تأكيد التحويل المصرفي"],
      [SHIPPING, "05 إذن التسليم (من رابطه، بعد أن تسمّوه)، دون أصل"],
      brokerRow(),
    ] },
    { heading: "ما يجب أن تكتشفه صلة", rows: [
      ["03 الفاتورة الأصلية", `المستندات تطابق ما يصرّح به الملف: طقم شاي من البورسلين: البند ${S45.lines[1].hs.slice(0, 6)} في الملف، و${S45.badHs.slice(0, 6)} في الفاتورة التجارية. تنبيه لكم ولمخلّصكم: لا يُعيد الفاتورة وحده`],
      ["03 الفاتورة المصححة", "يمر فحص «المستندات تطابق ما يصرّح به الملف»"],
      ["الأصول", "لا أصول: يصدر الوكيل إذن التسليم للمرسل إليه المسمّى"],
    ] },
  ],
};

const SELECT46 = {
  rtl: true, title: S46.title,
  sub: `صعبة: اعتماد مستندي وسند شحن ورقي، والمستندات تُرسل إلى مخلّصكم تلقائياً عند وصولها. تبيع ${SUPPLIER.name} مغاسل ومراحيض من البورسلين من صنع الدمام إلى ${IMPORTER.name}، CFR ميناء سانت بطرسبرغ، ${money(S46, S46.total)}. يأتي سند الشحن أولاً لأمر الشاحن، والاعتماد يطلبه لأمر البنك المصدر، فيرفض البنك المستندات. ولا يستطيع المخلّص إعادة مستند قُدّم إلى البنك، فيطلب منكم تصحيحاً للفاتورة، وتطلبونه أنتم من المورّدة.`,
  sections: [
    { heading: `شحنة جديدة، باسم ${IMPORTER.name}`, rows: automatic(deal(S46, { pay: "اعتماد مستندي", doc: "سند شحن ورقي", after: [containersRow, originalsRow("الأصول بالبريد السريع")], more: creditMore })) },
    { heading: "ما تسأله صلة لاحقاً", rows: [
      [BROKER, "يقبل الشحنة أولاً، فتصله المستندات عند وصولها"],
      proformaRow(S46), bankRow, creditRow,
      [`${BANK.ar} (من رابطه): يصدر الاعتماد`, `يرفع 02 الاعتماد المستندي: ${S46.credit.number}، ${money(S46, S46.total)}، آخر موعد للشحن ${day(S46.credit.latest)}، الانتهاء ${day(S46.credit.expiry)}، التقديم خلال ${S46.credit.days} يوماً، سند الشحن لأمر البنك المصدر، المستندات: الفاتورة وقائمة التعبئة وسند الشحن وشهادة المنشأ`],
      ...lineRows(S46),
      ["الفاتورة: رقم الاعتماد", S46.credit.number],
      cooRow(S46),
      ["قائمة التعبئة", `${S46.plNo}، البنود كما في الفاتورة`],
      ["سند الشحن", `${S46.bl}؛ ${S46.vessel} ${S46.voyage}؛ حاويتان (${S46.containers.join("، ")})؛ الشحن ${day(S46.dates.bl)}؛ الوصول ${day(S46.dates.eta)}؛ في الأصل لأمر الشاحن، وفي المصحح لأمر ${BANK.ar}`],
      [`${SUPPLIER.name}: التقديم إلى البنك`, "يظهر «ما وجده فحص صلة»: المرسل إليه الذي يطلبه الاعتماد. «وقّعوا وقدّموا» كما هي، وأرسلوا الأصول بالبريد السريع"],
      [`${BANK.ar}: الفحص`, `يستلم الأصول ويرفض المستندات ويحتفظ بها؛ المرجع ${S46.refusal.ref}؛ السبب: ${S46.refusal.text}`],
      [`${BROKER}: على صف الفاتورة`, `لا يرى رفض البنك، ولا يستطيع إعادة الفاتورة. «اطلبوا التصحيح من ${IMPORTER.name}» واكتبوا: ${S46.broker.text}`],
      [`${IMPORTER.name}: طلب المخلّص`, `«اطلبوا التصحيح من ${SUPPLIER.name}»: تعود الفاتورة إلى المورّدة بسبب المخلّص`],
      [`${SUPPLIER.name}: التصحيح`, `ترفع 03 الفاتورة بعد طلب المخلّص (رقم ترخيص الاستيراد ${LICENCE}) و06 سند الشحن المصحح، وتقدّم من جديد`],
      agentRow, arrivedRow("07"),
    ] },
    { heading: "من يرفع كل ملف", rows: [
      [SUPPLIER.name, "01 الفاتورة المبدئية، 03 ← 03 بعد طلب المخلّص الفاتورة التجارية، 04 قائمة التعبئة، 05 شهادة المنشأ الخليجية، 06 ← 06 المصحح سند الشحن"],
      [BANK.ar, "02 الاعتماد المستندي (من رابطه)، ثم الرفض بمرجعه"],
      [SHIPPING, "07 إذن التسليم (من رابطه) مقابل أصل من سند الشحن"],
      brokerRow("ويطلب التصحيح منكم، ويُعدّ البيان بعد أن يفرج البنك عن المستندات"),
    ] },
    { heading: "ما يجب أن تكتشفه صلة", rows: [
      ["06 سند الشحن الأصلي", "المرسل إليه الذي يطلبه الاعتماد (في قائمة فحص البنك): يطلب الاعتماد سند الشحن لأمر البنك المصدر، وهو لأمر الشاحن"],
      ["06 سند الشحن المصحح", "يمر بند «المرسل إليه الذي يطلبه الاعتماد»"],
      ["المخلّص", "لا زر «إعادة» على مستند قُدّم إلى البنك: طلبه يصلكم أنتم، ولا يُذكر البنك على شاشته"],
      ["القرار", "الرفض قرار البنك: تسجّله صلة بمرجعه"],
    ] },
  ],
};

const SELECT47 = {
  rtl: true, title: S47.title,
  sub: `الأصعب: اعتماد مستندي آخر موعد للشحن فيه ${day(S47.credit.latest)}، والسفينة المحجوزة تبحر في ${day(S47.dates.bl)}. تطلبون من البنك تعديل الاعتماد؛ يعتذر عن الطلب الأول بمرجعه، ويصدر الثاني، وتقبله المورّدة، ثم يُشحن في موعده. تبيع ${SUPPLIER.name} مكاتب وخزائن ملفات حديدية من صنع الرياض إلى ${IMPORTER.name}، CFR ميناء سانت بطرسبرغ، ${money(S47, S47.total)}.`,
  sections: [
    { heading: `شحنة جديدة، باسم ${IMPORTER.name}`, rows: deal(S47, { pay: "اعتماد مستندي", doc: "سند شحن ورقي", after: [containersRow, originalsRow("الأصول بالبريد السريع")], more: creditMore }) },
    { heading: "ما تسأله صلة لاحقاً", rows: [
      proformaRow(S47), bankRow, creditRow,
      [`${BANK.ar} (من رابطه): يصدر الاعتماد`, `يرفع 02 الاعتماد المستندي: ${S47.credit.number}، ${money(S47, S47.total)}، آخر موعد للشحن ${day(S47.credit.latest)}، الانتهاء ${day(S47.credit.expiry)}، التقديم خلال ${S47.credit.days} يوماً، سند الشحن لأمر البنك المصدر`],
      [`${IMPORTER.name}: على صف الاعتماد`, `«اطلبوا تعديلاً»: ${S47.amend.first}`],
      [`${BANK.ar}: الطلب الأول`, `«اعتذروا عن التعديل»: المرجع ${S47.amend.declined.ref}؛ السبب: ${S47.amend.declined.reason}`],
      [`${IMPORTER.name}: الطلب الثاني`, `«اطلبوا تعديلاً»: ${S47.amend.second}`],
      [`${BANK.ar}: التعديل`, `يرفع 03 تعديل الاعتماد رقم ${S47.credit.amendment}: آخر موعد للشحن ${day(S47.credit.amended)}، ${day(S47.dates.amend)}`],
      [`${SUPPLIER.name}: التعديل`, "«قبول»"],
      ...lineRows(S47),
      ["الفاتورة: رقم الاعتماد", S47.credit.number],
      cooRow(S47),
      ["قائمة التعبئة", `${S47.plNo}، البنود كما في الفاتورة`],
      ["سند الشحن", `${S47.bl}؛ ${S47.vessel} ${S47.voyage}؛ ثلاث حاويات؛ لأمر ${BANK.ar}؛ الشحن ${day(S47.dates.bl)}؛ الوصول ${day(S47.dates.eta)}`],
      [`${SUPPLIER.name}: التقديم إلى البنك`, "تقدّم المستندات وترسل الأصول بالبريد السريع"],
      agentRow, arrivedRow("08"),
    ] },
    { heading: "من يرفع كل ملف", rows: [
      [SUPPLIER.name, "01 الفاتورة المبدئية، 04 الفاتورة التجارية، 05 قائمة التعبئة، 06 شهادة المنشأ الخليجية، 07 سند الشحن"],
      [BANK.ar, "02 الاعتماد المستندي، ثم 03 تعديله (من رابطه)"],
      [SHIPPING, "08 إذن التسليم (من رابطه) مقابل أصل من سند الشحن"],
      brokerRow("ويُعدّ البيان بعد أن يفرج البنك عن المستندات"),
    ] },
    { heading: "ما يجب أن تكتشفه صلة", rows: [
      ["الاعتماد كما صدر", `الشحن في موعده (في قائمة فحص البنك): الشحن في ${day(S47.dates.bl)}، وآخر موعد للشحن ${day(S47.credit.latest)}. لذلك اطلبوا التعديل قبل الشحن`],
      ["الطلب الأول", `اعتذار البنك قراره: تسجّله صلة بمرجعه ${S47.amend.declined.ref}، ويبقى الاعتماد كما صدر`],
      ["بعد قبول التعديل", `يمر بند «الشحن في موعده»: آخر موعد للشحن ${day(S47.credit.amended)}`],
    ] },
  ],
};

// ------------------------------------------------------------------ the README

const SELECTS = [SELECT43, SELECT44, SELECT45, SELECT46, SELECT47];
const README = `# صلة، تجربة يدوية: الحزم 43 إلى 47 (بالعربية)، من الأسهل إلى الأصعب

الموقع: https://test.sila.example (الموقع التجريبي). استخدموا الواجهة العربية. تستخدم هذه الحزم شركاتكم كما في الحزم 20 إلى 42:
- المستورد ${IMPORTER.name}
- المورد ${SUPPLIER.name} (في هذه المستندات مؤسسة تجارية في جدة)
- المخلّص ${BROKER}
- ${SHIPPING}: الوكيل الملاحي في سانت بطرسبرغ
- البنك (46، 47): ${BANK.ar}، يصله رابط على أي بريد تعطونه. سمّوه ببريد تستلمونه أنتم.

في كل مجلد ملف \`00 ما تختارونه\`: إجابات الشحنة الجديدة، وما تسأله صلة لاحقاً، ومن يرفع كل ملف، وما يجب أن تكتشفه صلة. ابدأوا بالحزمة 43؛ الحزمتان 43 و44 سهلتان، وتزداد الصعوبة حتى 47.

التواريخ: لا تقبل صلة مستنداً مؤرخاً بعد الغد. يصدر إذن التسليم بعد وصول البضاعة: قبله غيّروا الوصول إلى اليوم من الملف.

| الحزمة | النقل | الدفع | الجديد فيها |
|---|---|---|---|
| 43 | جوي من الصين | حساب مفتوح | المنشأ في الفاتورة غير المنشأ عند فتح الملف |
| 44 | بري | حساب مفتوح | قائمة تعبئة غير مطلوبة تُضاف وتُفحص |
| 45 | بحري، مستند شحن غير قابل للتداول | دفع مقدّم | رمز بند في الفاتورة غير رمز الملف |
| 46 | بحري | اعتماد مستندي | رفض البنك، وطلب المخلّص منكم بعد تقديم المستندات |
| 47 | بحري | اعتماد مستندي | تعديل الاعتماد: اعتذار البنك ثم إصداره، وقبول المورّدة |

${SELECTS.map((x) => `## ${x.title}\n\n${x.sub}\n\n- **ما يجب أن تكتشفه صلة:** ${x.sections[3].rows.map((r) => `${r[0]}: ${r[1]}`).join("؛ ")}.\n`).join("\n")}
كل المستندات متخيّلة. أرقام الحاويات ووثائق الشحن الجوي والآيبان بأرقام تحقق صحيحة.

تم التحقق: مُرّرت كل شحنة على قواعد صلة بهذه الإجابات والمستندات: كل خطأ مقصود يُكتشف بالفحص المذكور، والنسخة المصححة تزيله، ولا يفشل شيء آخر. وفي 46 لا يستطيع المخلّص إعادة الفاتورة بعد تقديمها إلى البنك، ويصل طلبه إليكم ثم إلى المورّدة.
`;

// ------------------------------------------------------------------ the pack

const credit46 = `فاتورة تجارية موقعة تذكر رقم هذا الاعتماد؛ قائمة تعبئة؛ مجموعة كاملة من سندات الشحن النظيفة المشحونة على متن السفينة لأمر ${BANK.ar} يُخطَر بها ${IMPORTER.ar}، أجور الشحن مدفوعة؛ شهادة منشأ خليجية`;
const awbOf = (f) => airWaybill(f, { title: "وثيقة الشحن الجوي", number: "رقم الوثيقة", from: "قوانغتشو" });
const paid45 = `${ADVANCE}، سُدّد بالتحويل ${S45.transfer.ref}`;

const shipments = [
  { key: S43.key, select: SELECT43, docs: [
    ["01 الفاتورة المبدئية.pdf", proforma(S43, { payment: OPEN(30, "وثيقة الشحن الجوي"), validUntil: "2026-11-20" })],
    ["02 الفاتورة التجارية (خطأ - المنشأ فيتنام).pdf", invoiceMadeIn(S43, { payment: OPEN(30, "وثيقة الشحن الجوي") }, S43.badOrigin)],
    ["02 الفاتورة التجارية (مصحح).pdf", invoice(S43, { payment: OPEN(30, "وثيقة الشحن الجوي") })],
    ["03 وثيقة الشحن الجوي.pdf", awbOf(S43)],
    ["04 إذن التسليم.pdf", airDeliveryOrder(S43, { number: "KACS-DO-26-31443", agent: AIR_AGENT, ref: S43.awb, against: "وثيقة الشحن الجوي" })],
  ] },
  { key: S44.key, select: SELECT44, docs: [
    ["01 الفاتورة المبدئية.pdf", proforma(S44, { payment: OPEN(30, "سند النقل البري"), validUntil: "2026-11-21" })],
    ["02 الفاتورة التجارية.pdf", invoice(S44, { payment: OPEN(30, "سند النقل البري") })],
    ["03 شهادة المنشأ الخليجية.pdf", gccOrigin({ ...S44, vessel: "شاحنة", voyage: S44.plate }, { number: S44.coo.number, chamber: S44.coo.chamber })],
    ["04 سند النقل البري.pdf", cmrOf(S44, { from: "الدمام", route: "الدمام، الخفجي، بوغرانيتشني", attached: "الفاتورة، شهادة المنشأ الخليجية", title: "سند النقل البري (CMR)" })],
    ["05 قائمة التعبئة (خطأ - أقل من سند النقل بـ 800 كغ).pdf", packingGross(S44, S44.badGross)],
    ["05 قائمة التعبئة (مصحح).pdf", packingList(S44)],
  ] },
  { key: S45.key, select: SELECT45, docs: [
    ["01 الفاتورة المبدئية.pdf", proforma(S45, { payment: ADVANCE, validUntil: "2026-11-05" })],
    ["02 تأكيد التحويل المصرفي.pdf", transferCopy(S45)],
    ["03 الفاتورة التجارية (خطأ - رمز طقم الشاي).pdf", invoiceCoded(S45, { payment: paid45 }, 1, S45.badHs)],
    ["03 الفاتورة التجارية (مصحح).pdf", invoice(S45, { payment: paid45 })],
    ["04 مستند الشحن البحري.pdf", billOfLading(S45, { waybill: true })],
    ["05 إذن التسليم.pdf", deliveryOrder(S45, { number: "NSH-DO-26-0245", ref: S45.swb, against: "مستند الشحن البحري" })],
  ] },
  { key: S46.key, select: SELECT46, docs: [
    ["01 الفاتورة المبدئية.pdf", proforma(S46, { payment: LC(S46), validUntil: "2026-11-05" })],
    ["02 الاعتماد المستندي.pdf", letterOfCredit(S46, { calls: credit46 })],
    ["03 الفاتورة التجارية.pdf", invoice(S46, { payment: LC(S46), credit: S46.credit.number })],
    ["03 الفاتورة التجارية (بعد طلب المخلّص).pdf", invoiceWithLicence(S46, { payment: LC(S46), credit: S46.credit.number })],
    ["04 قائمة التعبئة.pdf", packingList(S46)],
    ["05 شهادة المنشأ الخليجية.pdf", gccOrigin(S46, { number: S46.coo.number, chamber: S46.coo.chamber })],
    ["06 سند الشحن (خطأ - لأمر الشاحن).pdf", billOfLading(S46, { toOrder: true })],
    ["06 سند الشحن (مصحح).pdf", billOfLading(S46, { toBank: true })],
    ["07 إذن التسليم.pdf", deliveryOrder(S46, { number: "NSH-DO-26-0246", ref: S46.bl })],
  ] },
  { key: S47.key, select: SELECT47, docs: [
    ["01 الفاتورة المبدئية.pdf", proforma(S47, { payment: LC(S47), validUntil: "2026-11-05" })],
    ["02 الاعتماد المستندي.pdf", letterOfCredit(S47, { calls: credit46 })],
    ["03 تعديل الاعتماد المستندي رقم 1.pdf", creditAmendment(S47)],
    ["04 الفاتورة التجارية.pdf", invoice(S47, { payment: LC(S47), credit: S47.credit.number })],
    ["05 قائمة التعبئة.pdf", packingList(S47)],
    ["06 شهادة المنشأ الخليجية.pdf", gccOrigin(S47, { number: S47.coo.number, chamber: S47.coo.chamber })],
    ["07 سند الشحن.pdf", billOfLading(S47, { toBank: true })],
    ["08 إذن التسليم.pdf", deliveryOrder(S47, { number: "NSH-DO-26-0247", ref: S47.bl })],
  ] },
];

module.exports = { SUPPLIER, IMPORTER, BANK, ...D };
if (require.main === module) {
  const OUT = path.resolve(process.argv[2] ?? "Sila-run-pack-Nour-43-47");
  writePack({ out: OUT, readme: README, shipments }).then((zip) => console.log(zip)).catch((e) => { console.error(e.message ?? e); process.exit(1); });
}
void CUR;
