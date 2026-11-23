// Tawfiq's manual runs, packs 20 to 22, all in Arabic, on his companies on the site, each a step harder than the last:
// Nour test supplier (here a Saudi trading house in Jeddah) sells Saudi-made goods to Nour Trading Co, cleared by his
// brokerage (also named "Nour test supplier" on the site); his carrier, Nour shipping, reached by its link, is the
// shipping agent at Saint Petersburg (20, 21) and the line that issues the eBL and the agent (22); his bank is Sila's test bank,
// which a test run reaches at any e-mail he gives it (21, 22). Every paper, the select sheets and the README are in
// Arabic, for working Sila in Arabic, and each select sheet speaks the screens' own Arabic words. Each planted defect is
// one a fixed rule in Sila checks, beside its corrected copy:
//  20 (easy), plastic food containers and waste baskets from Jeddah by sea, open account: line 2 of the invoice says
//      42,300 where 3,600 × 12 is 43,200 (the digits swapped);
//  21 (medium), long-life milk from Al-Kharj by sea, documents against payment through his bank, a paper bill of
//      lading: the health certificate names last month's batch, not the one shipped;
//  22 (hard), kitchen cabinets and wardrobes from Dammam by sea under his bank's letter of credit, an eBL Nour shipping
//      issues in Sila: the insurance certificate is dated after the goods were loaded and shows no cover from loading
//      (UCP 600 Art. 28(e)); the bank refuses the documents, the supplier corrects it and presents again.
// Everything is made up. The pack's layout is kit.cjs's (README.md in this folder).
//   node scripts/packs/nour-20-22.cjs <out dir>   (writes <out dir> and <out dir>.zip)
const path = require("path");
const { num, iban, spaced, container, sum, arDay, writePack } = require("./kit.cjs");
const { SUPPLIER, IMPORTER } = require("./nour-17-19.cjs");

// ------------------------------------------------------------------ the parties (Tawfiq's, on the site)

const BROKER = "Nour test supplier (مكتب التخليص)";
const SHIPPING = "Nour shipping";
// his bank on the site: Sila's test bank, reached at an e-mail he gives (a test run only)
const BANK = { ar: "بنك صلة التجريبي", name: "Sila Test Bank", addr: ["شارع خالد بن الوليد، شرق", "روسيا"], color: "#1d4e89", bic: "SILAKWKW" };
const AGENT = { ar: "Nour shipping", name: "Nour shipping", addr: ["ميناء سانت بطرسبرغ، البوابة 1", "روسيا"], color: "#0f4c5c" };
const pty = (o) => [o.ar && o.ar !== o.name ? `${o.ar} (${o.name})` : o.name, ...(o.addr ?? []), o.email ? `البريد: ${o.email}` : ""].filter(Boolean);
const day = arDay;
const CUR = { SAR: "ريال سعودي", USD: "دولار أمريكي" };
/** a line's origin as the papers print it, and as the select sheets name the country */
const ORIGIN = { SA: "المملكة العربية السعودية", CN: "الصين", JP: "اليابان" };
const COUNTRY = { SA: "السعودية", CN: "الصين", JP: "اليابان" };
const money = (f, v) => `${num(v)} ${CUR[f.currency]}`;

const S20 = {
  key: "20-awani-bahri-hesab-maftouh", title: "20. أوعية حفظ الطعام بحراً، حساب مفتوح (سهلة)", level: "سهلة", goods: "أوعية حفظ الطعام وسلال المهملات",
  pol: "ميناء جدة الإسلامي (SAJED)", pod: "ميناء سانت بطرسبرغ، روسيا (RULED)", place: "جدة", incoterm: "CFR ميناء سانت بطرسبرغ", currency: "SAR",
  producer: { ar: "مصنع جدة للمنتجات البلاستيكية", name: "Jeddah Plastic Products Factory", addr: ["المدينة الصناعية الأولى، جدة", "المملكة العربية السعودية"] },
  carrier: { ar: "خط البحر الأحمر للحاويات", name: "Red Sea Container Line", addr: ["مكتب 14، ميناء جدة الإسلامي", "جدة، المملكة العربية السعودية"], color: "#8a1c1c" },
  vessel: "RED SEA STAR", voyage: "2647N", container: container("RSCU", "264711"), seal: "RS2647008", bl: "RSCL26JED04417",
  invoiceNo: "NTS-INV-26-0220", proformaNo: "NTS-PI-26-0220", marks: "NOUR / RUSSIA / NTS-0220 / 1-760",
  lines: [
    { desc: "أوعية بلاستيكية لحفظ الطعام، طقم 5 قطع", hs: "3924100000", unit: "طقم", qty: 6000, price: 18.5, origin: "SA", packages: 500, net: 4200, gross: 4650 },
    { desc: "سلال مهملات بلاستيكية، 20 لتراً", hs: "3924900001", unit: "قطعة", qty: 3600, price: 12, origin: "SA", packages: 260, net: 3240, gross: 3560 },
  ],
  // the defect: line 2's amount with its digits swapped, the total as it should be
  badAmount: 42300,
  dates: { pi: "2026-10-29", inv: "2026-11-03", coo: "2026-11-03", bl: "2026-11-04", do: "2026-11-05", eta: "2026-11-10" },
};
const S21 = {
  key: "21-haleeb-bahri-mustanadat-muqabil-dafa", title: "21. حليب طويل الأجل بحراً، المستندات مقابل الدفع (متوسطة)", level: "متوسطة", goods: "حليب طويل الأجل",
  pol: "ميناء الملك عبدالعزيز، الدمام (SADMM)", pod: "ميناء سانت بطرسبرغ، روسيا (RULED)", place: "جدة", incoterm: "CFR ميناء سانت بطرسبرغ", currency: "SAR",
  producer: { ar: "مصنع الخرج للألبان", name: "Al-Kharj Dairy Factory", addr: ["المدينة الصناعية، الخرج", "المملكة العربية السعودية"] },
  carrier: { ar: "خط الخليج العربي للحاويات", name: "Arabian Gulf Container Line", addr: ["مكتب 210، ميناء الملك عبدالعزيز", "الدمام، المملكة العربية السعودية"], color: "#0b5d7a" },
  vessel: "GULF CREST", voyage: "2646S", container: container("AGLU", "264622"), seal: "AG2646551", bl: "AGCL26DMM05219",
  invoiceNo: "NTS-INV-26-0221", proformaNo: "NTS-PI-26-0221", plNo: "NTS-PL-26-0221", marks: "NOUR / RUSSIA / NTS-0221 / 1-2400",
  lines: [
    { desc: "حليب طويل الأجل كامل الدسم، عبوة 1 لتر، كرتون 12 عبوة", hs: "0401201101", unit: "عبوة", qty: 19200, price: 4.25, origin: "SA", packages: 1600, net: 19780, gross: 21120, batch: "KH-2610-01", produced: "2026-10-20", expires: "2027-04-18" },
    { desc: "حليب طويل الأجل خالي الدسم، عبوة 1 لتر، كرتون 12 عبوة", hs: "0401109000", unit: "عبوة", qty: 9600, price: 4.1, origin: "SA", packages: 800, net: 9890, gross: 10560, batch: "KH-2610-02", produced: "2026-10-21", expires: "2027-04-19" },
  ],
  health: { number: "SFDA-EHC-26-121907", verify: "SFDA-V-3M7T-21", date: "2026-11-02", wrongBatch: "KH-2609-17" },
  collection: { ref: "STB-OC-26-0521" },
  dates: { pi: "2026-10-28", inv: "2026-11-02", coo: "2026-11-02", bl: "2026-11-03", advice: "2026-11-05", do: "2026-11-05", eta: "2026-11-09" },
};
const S22 = {
  key: "22-matabikh-bahri-itimad-mustanadi", title: "22. دواليب مطبخ وخزائن ملابس بحراً، اعتماد مستندي وسند شحن إلكتروني (صعبة)", level: "صعبة", goods: "دواليب مطبخ وخزائن ملابس",
  pol: "ميناء الملك عبدالعزيز، الدمام (SADMM)", pod: "ميناء سانت بطرسبرغ، روسيا (RULED)", place: "جدة", incoterm: "CIF ميناء سانت بطرسبرغ", currency: "SAR",
  producer: { ar: "مصنع الشرقية للأثاث", name: "Eastern Furniture Factory", addr: ["المدينة الصناعية الثانية، الدمام", "المملكة العربية السعودية"] },
  vessel: "NOUR SPIRIT", voyage: "2645E", container: container("NOUU", "264503"), seal: "NS2645119",
  invoiceNo: "NTS-INV-26-0222", proformaNo: "NTS-PI-26-0222", plNo: "NTS-PL-26-0222", marks: "NOUR / RUSSIA / NTS-0222 / 1-312",
  lines: [
    { desc: "دولاب مطبخ علوي، خشب MDF مطلي، 80 سم", hs: "9403202001", unit: "قطعة", qty: 240, price: 690, origin: "SA", packages: 240, net: 6480, gross: 7200 },
    { desc: "خزانة ملابس بثلاثة أبواب، خشب MDF", hs: "9403202001", unit: "قطعة", qty: 72, price: 1850, origin: "SA", packages: 72, net: 5760, gross: 6480 },
  ],
  credit: { number: "STB-ILC-26-1122", days: 21, latest: "2026-11-12", expiry: "2026-12-10" },
  insurance: { insurer: { ar: "شركة التأمين العربية التعاونية", name: "Arabian Cooperative Insurance Co.", addr: ["طريق الملك فهد، الرياض", "المملكة العربية السعودية"], color: "#4a148c" }, number: "ACI-MC-26-077214" },
  dates: { pi: "2026-10-27", lc: "2026-10-30", inv: "2026-11-03", coo: "2026-11-03", board: "2026-11-04", insLate: "2026-11-05", ins: "2026-11-03", do: "2026-11-05", eta: "2026-11-09" },
};
for (const s of [S20, S21, S22]) { s.total = s.lines.reduce((a, l) => a + l.qty * l.price, 0); s.packages = sum(s.lines, "packages"); s.net = sum(s.lines, "net"); s.gross = sum(s.lines, "gross"); }
S22.insurance.sum = Math.round(S22.total * 1.1);
const OPEN = (days, from) => `حساب مفتوح: تحويل بنكي خلال ${days} يوماً من تاريخ ${from}`;
const DP = "المستندات مقابل الدفع (D/P) عبر البنوك، وفق القواعد الموحدة للتحصيل (URC 522)";
const LC = (f) => `اعتماد مستندي غير قابل للنقض رقم ${f.credit.number} من ${BANK.ar}، يُدفع بالاطلاع (UCP 600)`;

// ------------------------------------------------------------------ documents, in Arabic

const issuer = (o, mark, extra = []) => ({ name: o.ar, lines: [o.name, ...(o.addr ?? []), ...extra], color: o.color ?? SUPPLIER.color, mark });
const foot = (f, s = SUPPLIER) => ({ signer: { name: s.contact, role: `${s.role}، ${s.ar}` }, place: f.place });
const bankLines = [SUPPLIER.bank.name, `SWIFT ${SUPPLIER.bank.bic}`, `IBAN ${SUPPLIER.bank.account}`];
function proforma(f, { payment, validUntil }) {
  return {
    rtl: true, issuer: issuer(SUPPLIER, "ن", [`${SUPPLIER.email} · ${SUPPLIER.reg}`]),
    title: "فاتورة مبدئية", subtitle: "Proforma invoice", meta: [["رقم الفاتورة المبدئية", f.proformaNo], ["التاريخ", day(f.dates.pi)], ["شرط التسليم", f.incoterm], ["صالحة حتى", day(validUntil)]],
    meta2: [["الدفع", payment], ["مكان الشحن", f.pol], ["الوجهة", f.pod]],
    parties: [{ label: "البائع / المصدّر", lines: pty(SUPPLIER) }, { label: "المشتري", lines: pty(IMPORTER) }, { label: "بيانات البنك", lines: bankLines }],
    table: { cols: [["الوصف", "l"], ["البند الجمركي", "l"], ["الكمية", "r"], ["الوحدة", "l"], [`سعر الوحدة (${CUR[f.currency]})`, "r"], [`المبلغ (${CUR[f.currency]})`, "r"]],
      rows: f.lines.map((l) => [l.desc, l.hs, num(l.qty, 0), l.unit, num(l.price), num(l.qty * l.price)]), foot: [{ text: `الإجمالي ${f.incoterm}`, span: 5 }, num(f.total)] },
    cert: "هذه الفاتورة المبدئية عرضنا للبضاعة أعلاه، وتتبعها الفاتورة التجارية عند الشحن.",
    ...foot(f), date: f.dates.pi, stamp: { text: `${SUPPLIER.ar} · عرض أسعار` },
  };
}
/** The commercial invoice: each line's origin, packages and weights, and the marks; `batches` adds each batch and its
 * dates; `amounts` overrides a line's printed amount, `prices` its price, `total` the total, `incoterm` the terms (a
 * defect); `vehicles` adds each line's year of manufacture and chassis numbers (`years` overrides a year). */
function invoice(f, { payment, batches = false, amounts = {}, prices = {}, total, incoterm, credit, vehicles = false, years = {} }) {
  const price = (l, i) => prices[i] ?? l.price;
  const amount = (l, i) => amounts[i] ?? l.qty * price(l, i);
  const terms = incoterm ?? f.incoterm, sum = total ?? f.total;
  const allSaudi = f.lines.every((l) => l.origin === "SA");
  return {
    rtl: true, issuer: issuer(SUPPLIER, "ن", [`${SUPPLIER.email} · ${SUPPLIER.reg}`]),
    title: "فاتورة تجارية", subtitle: "Commercial invoice", meta: [["رقم الفاتورة", f.invoiceNo], ["التاريخ", day(f.dates.inv)], ["شرط التسليم", terms], ["العملة", CUR[f.currency]]],
    meta2: [["الدفع", payment], ["مكان الشحن", f.pol], ["الوجهة", f.pod], ["علامات الشحن", f.marks], ...(credit ? [["الاعتماد المستندي", credit]] : [])],
    parties: [{ label: "البائع / المصدّر", lines: pty(SUPPLIER) }, { label: "المشتري / المرسل إليه", lines: pty(IMPORTER) }, { label: "المصنّع", lines: pty(f.producer) }, { label: "بيانات البنك", lines: bankLines }],
    table: { cols: [["الوصف", "l"], ["البند الجمركي", "l"], ["المنشأ", "l"], ...(batches ? [["التشغيلة", "l"], ["تاريخ الإنتاج", "l"], ["تاريخ الانتهاء", "l"]] : []), ...(vehicles ? [["سنة الصنع", "l"], ["أرقام الهيكل", "l"]] : []), ["الكمية", "r"], [`سعر الوحدة`, "r"], [`المبلغ (${CUR[f.currency]})`, "r"], ...(vehicles ? [] : [["الطرود", "r"], ["الصافي كغ", "r"]]), ["القائم كغ", "r"]],
      rows: f.lines.map((l, i) => [l.desc, l.hs, ORIGIN[l.origin], ...(batches ? [l.batch, day(l.produced), day(l.expires)] : []), ...(vehicles ? [String(years[i] ?? l.year), l.vins.join("، ")] : []), `${num(l.qty, 0)} ${l.unit}`, num(price(l, i)), num(amount(l, i)), ...(vehicles ? [] : [num(l.packages, 0), num(l.net, 0)]), num(l.gross, 0)]),
      foot: [{ text: `الإجمالي (${CUR[f.currency]}) ${terms}`, span: 5 + (batches ? 3 : 0) + (vehicles ? 2 : 0) }, num(sum), ...(vehicles ? [] : [num(f.packages, 0), num(f.net, 0)]), num(f.gross, 0)] },
    cert: allSaudi ? "نشهد بأن هذه الفاتورة صحيحة، وبأن البضاعة من منشأ المملكة العربية السعودية كما في كل بند، وبأن الأسعار هي الأسعار الفعلية المتفق عليها."
      : "نشهد بأن هذه الفاتورة صحيحة، وبأن منشأ البضاعة كما هو مذكور في كل بند، وبأن الأسعار هي الأسعار الفعلية المتفق عليها.",
    ...foot(f), date: f.dates.inv, stamp: { text: `${SUPPLIER.ar} · مفوض بالتوقيع` },
  };
}
function packingList(f, { batches = false, expiries = {} } = {}) {
  return {
    rtl: true, issuer: issuer(SUPPLIER, "ن"),
    title: "قائمة التعبئة", subtitle: "Packing list", meta: [["رقم القائمة", f.plNo], ["التاريخ", day(f.dates.inv)], ["الفاتورة", f.invoiceNo], ["علامات الشحن", f.marks]],
    parties: [{ label: "الشاحن", lines: pty(SUPPLIER) }, { label: "المرسل إليه", lines: pty(IMPORTER) }, { label: "المصنّع", lines: pty(f.producer) }],
    table: { cols: [["الوصف", "l"], ["الطرود", "r"], ["الصافي كغ", "r"], ["القائم كغ", "r"], ...(batches ? [["التشغيلة", "l"], ["تاريخ الإنتاج", "l"], ["تاريخ الانتهاء", "l"]] : [])],
      rows: f.lines.map((l, i) => [l.desc, num(l.packages, 0), num(l.net, 0), num(l.gross, 0), ...(batches ? [l.batch, day(l.produced), day(expiries[i] ?? l.expires)] : [])]),
      foot: [{ text: "الإجمالي" }, num(f.packages, 0), num(f.net, 0), num(f.gross, 0), ...(batches ? ["", "", ""] : [])] },
    ...foot(f), date: f.dates.inv, stamp: { text: `${SUPPLIER.ar} · عُبّئت وفُحصت` },
  };
}
function gccOrigin(f, { number, chamber, color = "#3d3f8f" }) {
  return {
    rtl: true, issuer: { name: chamber, lines: ["شهادة منشأ لمنتجات دول مجلس التعاون لدول الخليج العربية", "المملكة العربية السعودية"], color, mark: "و" },
    title: "شهادة منشأ خليجية", subtitle: "CT-1 certificate of origin", meta: [["رقم الشهادة", number], ["تاريخ الإصدار", day(f.dates.coo)], ["بلد المنشأ", "المملكة العربية السعودية"], ["الفاتورة", f.invoiceNo]],
    parties: [{ label: "المصدّر", lines: pty(SUPPLIER) }, { label: "المنتِج", lines: pty(f.producer) }, { label: "المرسل إليه", lines: pty(IMPORTER) }, { label: "النقل", lines: [`${f.vessel} ${f.voyage}`, `${f.pol} إلى ${f.pod}`] }],
    table: { cols: [["العلامات", "l"], ["وصف البضاعة", "l"], ["البند", "l"], ["الكمية", "r"], ["القائم كغ", "r"]],
      rows: f.lines.map((l) => [f.marks, l.desc, l.hs.slice(0, 6), `${num(l.qty, 0)} ${l.unit}`, num(l.gross, 0)]) },
    cert: "تشهد الجهة الموقعة أدناه بأن البضاعة الموصوفة أعلاه من منشأ المملكة العربية السعودية، وأنها من إنتاج المنتِج المذكور، وفق قواعد المنشأ لمنتجات دول المجلس.",
    signer: { name: "موظف التصديق", role: chamber }, place: f.place, date: f.dates.coo, stamp: { text: `${chamber} · مصدّقة`, color }, qr: `تحقق ${number}`,
  };
}
function healthCertificate(f, batches, { date } = {}) {
  const h = { ...f.health, ...(date ? { date } : {}) };
  return {
    rtl: true, issuer: { name: "الهيئة العامة للغذاء والدواء", lines: ["Saudi Food and Drug Authority", "المملكة العربية السعودية"], color: "#00695c", mark: "ش" },
    title: "شهادة صحية للتصدير", subtitle: "Export health certificate", meta: [["رقم الشهادة", h.number], ["التاريخ", day(h.date)], ["رمز التحقق", h.verify], ["التشغيلات", batches.join("، ")]],
    parties: [{ label: "المصدّر", lines: pty(SUPPLIER) }, { label: "المرسل إليه", lines: pty(IMPORTER) }, { label: "المنتِج", lines: pty(f.producer) }],
    table: { cols: [["المنتج", "l"], ["التشغيلة", "l"], ["تاريخ الإنتاج", "l"], ["الصافي كغ", "r"]], rows: f.lines.map((l, i) => [l.desc, batches[i], day(l.produced), num(l.net, 0)]) },
    cert: "تشهد الهيئة بأن المنتجات الموصوفة أعلاه أُنتجت في منشأة مرخصة وخاضعة لرقابتها، وأنها صالحة للاستهلاك الآدمي وفق اللوائح الفنية الخليجية.",
    signer: { name: "الموظف المختص", role: "الهيئة العامة للغذاء والدواء" }, place: "الرياض", date: h.date, stamp: { text: "الهيئة العامة للغذاء والدواء · رسمي", color: "#7a1f1f" }, qr: `تحقق ${h.number}`,
  };
}
/** A paper bill of lading, to the shipper's order where it goes through the banks (`toOrder`), to the issuing bank's
 * order under a credit (`toBank`), else to the importer; a sea waybill with `waybill` (no originals, `consignee` as
 * printed, else the importer). Every container on the file is listed. */
function billOfLading(f, { toOrder = false, toBank = false, waybill = false, consignee } = {}) {
  const c = f.carrier;
  const boxes = f.containers ?? [f.container, f.container2].filter(Boolean);
  const per = (k) => Math.round(f[k] / boxes.length);
  const to = toBank ? [`لأمر ${BANK.ar} (To order of ${BANK.name})`] : toOrder ? ["لأمر الشاحن (To order of shipper)"] : pty(consignee ?? IMPORTER);
  return {
    rtl: true, issuer: issuer(c, "خ"), title: waybill ? "مستند الشحن البحري غير القابل للتداول" : "سند شحن", subtitle: waybill ? "Sea waybill · غير قابل للتداول · لا أصول" : "Bill of lading · من ميناء إلى ميناء · أصلي",
    meta: [["رقم السند", waybill ? f.swb : f.bl], ["تاريخ الشحن على متن السفينة", day(f.dates.bl ?? f.dates.board)], ["أجور الشحن", "مدفوعة مقدماً"], ["عدد الأصول", waybill ? "لا أصول: تُسلَّم البضاعة إلى المرسل إليه المسمّى" : "3 (ثلاثة)"]],
    meta2: [["السفينة / الرحلة", `${f.vessel} ${f.voyage}`], ["ميناء الشحن", f.pol], ["ميناء التفريغ", f.pod], ["الوصول المتوقع", day(f.dates.eta)]],
    parties: [{ label: "الشاحن", lines: pty(SUPPLIER) }, { label: "المرسل إليه", lines: to }, { label: "الطرف المُخطَر", lines: pty(IMPORTER) }],
    table: { cols: [["الحاوية / الختم", "l"], ["العلامات", "l"], ["الطرود", "r"], ["وصف البضاعة", "l"], ["القائم كغ", "r"]],
      rows: boxes.length === 1 ? [[`${f.container} / ${f.seal}`, f.marks, `${num(f.packages, 0)} طرد`, `حاوية 40 قدم يقال إنها تحتوي: ${f.goods}`, num(f.gross, 0)]]
        : boxes.map((b, i) => [`${b} / ${f.seal.slice(0, -1)}${i}`, f.marks, `${num(per("packages"), 0)} طرد`, `حاوية 40 قدم يقال إنها تحتوي: ${f.goods}`, num(per("gross"), 0)]),
      ...(boxes.length > 1 ? { foot: [{ text: "الإجمالي", span: 2 }, `${num(f.packages, 0)} طرد`, `${boxes.length} حاويات`, num(f.gross, 0)] } : {}) },
    cert: waybill ? "شُحنت على متن السفينة بحالة ظاهرية سليمة البضاعة الموصوفة أعلاه لنقلها إلى ميناء التفريغ. مستند غير قابل للتداول: تُسلَّم البضاعة إلى المرسل إليه المسمّى فيه بعد إثبات هويته، دون تقديم هذا المستند."
      : "شُحنت على متن السفينة بحالة ظاهرية سليمة البضاعة الموصوفة أعلاه لنقلها إلى ميناء التفريغ. تُسلَّم البضاعة أو إذن التسليم مقابل أصل واحد مظهّر حسب الأصول.",
    signer: { name: "قسم المستندات", role: `وكيلاً عن الناقل، ${c.ar}` }, place: f.pol.split("،")[0].replace(/^ميناء /, ""), date: f.dates.bl ?? f.dates.board, stamp: { text: `${c.ar} · شُحنت على المتن`, color: c.color },
  };
}
function deliveryOrder(f, { number, ref, against = "سند الشحن", note }) {
  const boxes = f.containers ?? [f.container, f.container2].filter(Boolean);
  return {
    rtl: true, issuer: { name: AGENT.ar, lines: ["الوكيل الملاحي في ميناء سانت بطرسبرغ", ...AGENT.addr], color: AGENT.color, mark: "إ" },
    title: "إذن تسليم", subtitle: "Delivery order", meta: [["رقم الإذن", number], ["التاريخ", day(f.dates.do)], [against, ref], ["السفينة / الرحلة", `${f.vessel} ${f.voyage}`]],
    parties: [{ label: "يُسلَّم إلى", lines: pty(IMPORTER) }],
    table: { cols: [["الحاوية", "l"], ["العلامات", "l"], ["الطرود", "r"], ["الوصف", "l"], ["القائم كغ", "r"]], rows: [[boxes.join("، "), f.marks, num(f.packages, 0), f.goods, num(f.gross, 0)]] },
    cert: `يُرجى تسليم البضاعة أعلاه إلى الطرف المذكور بعد الإفراج الجمركي. سُدّدت أجور الشحن والرسوم المحلية.${note ? ` ${note}` : ""}`,
    signer: { name: "قسم العمليات", role: AGENT.ar }, place: "روسيا", date: f.dates.do, stamp: { text: `${AGENT.ar} · أُفرج عنها`, color: AGENT.color },
  };
}
/** The collecting bank's advice to the importer: the documents it holds and what it asks (URC 522 Art. 6). */
/** The collecting bank's advice: against payment, or against acceptance of the draft (`da`), with the documents it holds. */
function collectionAdvice(f, { da = false, held } = {}) {
  return {
    rtl: true, issuer: issuer(BANK, "ب", [`SWIFT ${BANK.bic}`]), title: "إشعار تحصيل مستندي", subtitle: `Advice of documentary collection · ${da ? "D/A" : "D/P"}`,
    meta: [["مرجع البنك", f.collection.ref], ["التاريخ", day(f.dates.advice)], ["الساحب", SUPPLIER.ar], ["المسحوب عليه", IMPORTER.ar]],
    meta2: [["المبلغ", money(f, f.total)], ["الشروط", da ? `المستندات مقابل القبول (D/A): كمبيالة تستحق بعد ${f.draft.tenor} يوماً من الاطلاع` : "المستندات مقابل الدفع (D/P)"], ["القواعد", "URC 522"]],
    parties: [{ label: "المسحوب عليه", lines: pty(IMPORTER) }, { label: "البنك المحصِّل", lines: [BANK.ar, ...BANK.addr] }],
    table: { cols: [["المستند", "l"], ["الرقم", "l"], ["الأصول", "r"]], rows: held ?? [
      ["الفاتورة التجارية", f.invoiceNo, "1"], ["قائمة التعبئة", f.plNo, "1"], ["شهادة المنشأ الخليجية", "ECC-EAEU-26-40512", "1"], ["الشهادة الصحية", f.health.number, "1"], ["سند الشحن", `${f.bl}`, "3/3"]] },
    cert: da ? `وردتنا المستندات أعلاه للتحصيل لصالح ${SUPPLIER.ar}. نسلّمها إليكم مقابل قبولكم الكمبيالة ${f.draft.number} بمبلغ ${money(f, f.total)}، ولا نسلّمها قبل القبول.`
      : `وردتنا المستندات أعلاه للتحصيل لصالح ${SUPPLIER.ar}. نسلّمها إليكم مقابل سداد ${money(f, f.total)}، ولا نسلّمها قبل السداد.`,
    signer: { name: "قسم التجارة الدولية", role: BANK.ar }, place: "روسيا", date: f.dates.advice, stamp: { text: `${BANK.ar} · عمليات التجارة`, color: BANK.color },
  };
}
/** The letter of credit as the issuing bank prints its MT700 (UCP 600). */
/** The credit as the issuing bank prints its MT700: `rules` (40E), `calls` (46A, else pack 22's), `more` rows (47A…). */
function letterOfCredit(f, { rules = "UCP LATEST VERSION", calls, more = [] } = {}) {
  const c = f.credit;
  const rows = [
    ["40A", "نوع الاعتماد", "غير قابل للنقض"], ["20", "رقم الاعتماد", c.number], ["31C", "تاريخ الإصدار", day(f.dates.lc)], ["40E", "القواعد", rules],
    ["31D", "تاريخ ومكان الانتهاء", `${day(c.expiry)}، روسيا`], ["50", "طالب فتح الاعتماد", IMPORTER.ar], ["59", "المستفيد", SUPPLIER.ar],
    ["32B", "العملة والمبلغ", `${CUR[f.currency]} ${num(f.total)}`], ["41A", "متاح لدى", "أي بنك، بالدفع"], ["43P", "الشحن الجزئي", "غير مسموح"], ["43T", "المسافنة", "غير مسموحة"],
    ["44E", "ميناء الشحن", f.pol], ["44F", "ميناء التفريغ", f.pod], ["44C", "آخر موعد للشحن", day(c.latest)],
    ["45A", "البضاعة", `${f.goods}، ${f.incoterm}، كما في الفاتورة المبدئية ${f.proformaNo}`],
    ["46A", "المستندات المطلوبة", calls ?? `فاتورة تجارية موقعة؛ قائمة تعبئة؛ سند شحن إلكتروني كامل لأمر ${BANK.ar} يُخطَر به ${IMPORTER.ar}، أجور الشحن مدفوعة؛ شهادة تأمين بنسبة 110% من قيمة الفاتورة تغطي جميع الأخطار من ميناء الشحن؛ شهادة منشأ خليجية`],
    ...more,
    ["48", "مدة التقديم", `${c.days} يوماً من تاريخ الشحن، وضمن صلاحية الاعتماد`], ["49", "تعليمات التعزيز", "دون تعزيز"],
  ];
  return {
    rtl: true, issuer: issuer(BANK, "ب", [`SWIFT ${BANK.bic}`]), title: "اعتماد مستندي", subtitle: "Documentary credit · MT700",
    meta: [["رقم الاعتماد", c.number], ["التاريخ", day(f.dates.lc)], ["المبلغ", money(f, f.total)]],
    parties: [{ label: "طالب فتح الاعتماد", lines: pty(IMPORTER) }, { label: "المستفيد", lines: pty(SUPPLIER) }],
    table: { cols: [["الحقل", "l"], ["البيان", "l"], ["القيمة", "l"]], rows },
    cert: "يخضع هذا الاعتماد للأصول والأعراف الموحدة للاعتمادات المستندية (UCP 600). نتعهد بالدفع مقابل مستندات مطابقة تُقدَّم وفق شروطه.",
    signer: { name: "قسم الاعتمادات المستندية", role: BANK.ar }, place: "روسيا", date: f.dates.lc, stamp: { text: `${BANK.ar} · الاعتمادات`, color: BANK.color },
  };
}
/** The insurance certificate: 110% of the invoice, all risks. `late`: issued the day after loading, with no cover from it. */
function insurance(f, { late, payee = [`لأمر ${BANK.ar}`, IMPORTER.ar] }) {
  const i = f.insurance;
  return {
    rtl: true, issuer: issuer(i.insurer, "ت"), title: "شهادة تأمين بحري", subtitle: "Marine insurance certificate",
    meta: [["رقم الشهادة", i.number], ["تاريخ الإصدار", day(late ? f.dates.insLate : f.dates.ins)], ["المبلغ المؤمَّن", money(f, i.sum)], ["الشروط", "شروط المجمع (أ) لتأمين البضائع، جميع الأخطار"]],
    meta2: [["السفينة / الرحلة", `${f.vessel} ${f.voyage}`], ["من", f.pol], ["إلى", f.pod], ...(late ? [] : [["سريان التغطية", `من تحميل البضاعة في ${f.pol.split("،")[0]}، ${day(f.dates.board)}`]])],
    parties: [{ label: "المؤمَّن له", lines: pty(SUPPLIER) }, { label: "المستفيد من التعويض", lines: payee }],
    table: { cols: [["العلامات", "l"], ["وصف البضاعة", "l"], ["الطرود", "r"], ["قيمة الفاتورة", "r"], ["المبلغ المؤمَّن (110%)", "r"]], rows: [[f.marks, f.goods, num(f.packages, 0), num(f.total), num(i.sum)]] },
    cert: late ? "نؤمّن البضاعة الموصوفة أعلاه وفق الشروط المذكورة." : "نؤمّن البضاعة الموصوفة أعلاه وفق الشروط المذكورة، وتسري التغطية من تحميلها على السفينة في ميناء الشحن.",
    signer: { name: "إدارة التأمين البحري", role: i.insurer.ar }, place: "الرياض", date: late ? f.dates.insLate : f.dates.ins, stamp: { text: `${i.insurer.ar} · صادرة`, color: i.insurer.color },
  };
}

// ------------------------------------------------------------------ the select sheets, in Arabic (the screens' Arabic words)

const deal = (f, { pay, how = "بحري", doc, more = [], after = [], books = "يحجز المورد النقل", post = "ميناء سانت بطرسبرغ" }) => [
  ["المورد", "من مورّدكم؟", SUPPLIER.name],
  ["المورد", "بلد منشأ البضاعة", COUNTRY[f.lines[0].origin]],
  ["المورد", f.from && f.from !== "SA" ? "من أين تُشحن البضاعة؟" : "من أين تُشحن البضاعة؟ (لا يظهر إلا إن كان بلد المورد في صلة غير السعودية)", COUNTRY[f.from ?? "SA"]],
  ...f.lines.map((l, i) => ["البضاعة", i ? "أضيفوا بضاعة أخرى" : "ابحثوا عن البضاعة", l.hs]).filter((r, i, a) => a.findIndex((x) => x[2] === r[2]) === i),
  ["البضاعة", "القيمة التقريبية، إن كنتم تعرفونها", `${num(f.total, 0)} (العملة: ${f.currency})`],
  ["الصفقة", "كيف تُنقل البضاعة؟", how],
  ["الصفقة", "شروط التسليم", `${f.incoterm.split(" ")[0]} (تحت «${books}»)`],
  ["الصفقة", `كيف تدفعون إلى ${SUPPLIER.name}؟`, pay],
  ...more,
  ...(doc ? [["الصفقة", "أي مستند نقل؟", doc]] : []),
  ...after,
  ["النقل", "مكان الوصول", post],
  ["المخلّص", "من يرتّب التخليص الجمركي؟", `مخلّصكم: ${BROKER}`],
  ["المخلّص", "اسمحوا للجمارك برؤية الملف قبل وصول البضاعة", "نعم"],
  ["المخلّص", "عند وصول المستندات", "ترسلونها بأنفسكم"],
];
const lineRows = (f, extra) => f.lines.map((l) => [`بند الفاتورة: ${l.desc}`, `${l.hs}، المنشأ ${COUNTRY[l.origin]}، ${num(l.qty, 0)} ${l.unit} بسعر ${num(l.price)}، ${num(l.packages, 0)} طرداً، صافي ${num(l.net, 0)} كغ، قائم ${num(l.gross, 0)} كغ${extra ? `؛ ${extra(l)}` : ""}`]);
const bankRow = ["الفاتورة: بنك البائع ورمز SWIFT والحساب", `${SUPPLIER.bank.name}، ${SUPPLIER.bank.bic}، ${SUPPLIER.bank.account}`];
const agentRow = ["إذن التسليم: «سمّوا الوكيل الملاحي»", `${SHIPPING}، ببريد تستلمونه أنتم (مثلاً عنوانكم مع ‎+shipping‎ قبل @)؛ ثم يرفع ${SHIPPING} إذن التسليم من رابطه`];
const arrivedRow = (n) => [`قبل ${n}`, "يصدر إذن التسليم بعد وصول البضاعة: في الملف «غيّروا المواعيد» واجعلوا الوصول اليوم"];

const SELECT20 = {
  rtl: true, title: S20.title,
  sub: `أسهل الثلاث: طرفان يتبادلان المستندات ومخلّص. تبيع ${SUPPLIER.name} أوعية حفظ طعام وسلال مهملات من صنع جدة إلى ${IMPORTER.name}، CFR ميناء سانت بطرسبرغ، ${money(S20, S20.total)}، تُدفع خلال 60 يوماً من تاريخ سند الشحن. منتجات وطنية خليجية: لا رسوم بشهادة منشأ خليجية.`,
  sections: [
    { heading: `شحنة جديدة، باسم ${IMPORTER.name}`, rows: deal(S20, { pay: "الحساب المفتوح", doc: "سند شحن ورقي", after: [["الصفقة", "تحت «سند شحن ورقي»", "في حاويات، ثم الأصول بالبريد السريع"]] }) },
    { heading: "ما تسأله صلة لاحقاً", rows: [
      ["الفاتورة المبدئية: الرقم والتاريخ والبنود والعملة وشرط التسليم", `${S20.proformaNo}، ${day(S20.dates.pi)}، كما هي مطبوعة`],
      bankRow,
      ...lineRows(S20),
      ["الفاتورة: مبلغ البند 2 كما هو مطبوع", `في الأصل ${num(S20.badAmount)}، وفي المصحح ${num(S20.lines[1].qty * S20.lines[1].price)}؛ الإجمالي ${num(S20.total)} في الاثنين`],
      ["الفاتورة: علامات الشحن", S20.marks],
      ["شهادة المنشأ الخليجية", `JCC-EAEU-26-11820، وزارة الصناعة والثروة المعدنية، المنتِج ${S20.producer.ar}`],
      ["سند الشحن", `${S20.bl}؛ الحاوية ${S20.container}؛ المرسل إليه ${IMPORTER.name}؛ الشحن ${day(S20.dates.bl)}؛ الوصول ${day(S20.dates.eta)}`],
      agentRow,
      arrivedRow("05"),
    ] },
    { heading: "من يرفع كل ملف", rows: [
      [SUPPLIER.name, "01 الفاتورة المبدئية، 02 ← 02 المصحح الفاتورة التجارية، 03 شهادة المنشأ الخليجية، 04 سند الشحن"],
      [SHIPPING, "05 إذن التسليم (من رابطه، بعد أن تسمّوه)"],
      [BROKER, "يقبل الشحنة، ويُعدّ البيان ويعتمده ويسجّل رقمه"],
    ] },
    { heading: "ما يجب أن تكتشفه صلة", rows: [
      ["02 الفاتورة الأصلية", `حساب الفاتورة: البند 2 فيه 3,600 × 12 = 43,200، والفاتورة تذكر ${num(S20.badAmount)}`],
      ["02 الفاتورة المصححة", "يمر فحص حساب الفاتورة"],
      ["الرسوم", "معفاة بوصفها منتجات وطنية خليجية، بشهادة منشأ خليجية تذكر المنتِج"],
    ] },
  ],
};
const SELECT21 = {
  rtl: true, title: S21.title,
  sub: `متوسطة: يدخل البنك بين الطرفين. تبيع ${SUPPLIER.name} حليباً طويل الأجل من صنع الخرج إلى ${IMPORTER.name}، CFR ميناء سانت بطرسبرغ، ${money(S21, S21.total)}، المستندات مقابل الدفع: ترسل المورّدة الأصول إلى بنككم، فتدفعون له ويسلّمكم إياها. أغذية: تطلب صلة شهادة صحية تذكر التشغيلات.`,
  sections: [
    { heading: `شحنة جديدة، باسم ${IMPORTER.name}`, rows: deal(S21, { pay: "التحصيل المستندي", doc: "سند شحن ورقي", after: [["الصفقة", "تحت «سند شحن ورقي»", "في حاويات"]], more: [["الصفقة", "تحت «التحصيل المستندي»", "مقابل الدفع (D/P)"], ["الصفقة", "هل يموّلها بنككم؟", "دون تمويل"]] }) },
    { heading: "ما تسأله صلة لاحقاً", rows: [
      [`${IMPORTER.name}: «سمّوا بنككم»`, `البنك: ${BANK.ar}؛ بريد من تتعاملون معه هناك: بريد تستلمونه أنتم (مثلاً عنوانكم مع ‎+bank‎ قبل @). يصل البنكَ رابطٌ يعمل منه`],
      [`${BANK.ar} (من رابطه): التحصيل`, "يقبل التحصيل"],
      ["الفاتورة المبدئية: الرقم والتاريخ والبنود والعملة وشرط التسليم", `${S21.proformaNo}، ${day(S21.dates.pi)}، كما هي مطبوعة`],
      bankRow,
      ...lineRows(S21, (l) => `التشغيلة ${l.batch}، إنتاج ${day(l.produced)}، انتهاء ${day(l.expires)}`),
      ["قائمة التعبئة", `${S21.plNo}، البنود كما في الفاتورة مع التشغيلات وتاريخي الإنتاج والانتهاء`],
      ["شهادة المنشأ الخليجية", `ECC-EAEU-26-40512، وزارة الصناعة والثروة المعدنية، المنتِج ${S21.producer.ar}`],
      ["الشهادة الصحية: الرقم، المرجع للتحقق، التاريخ، التشغيلات", `${S21.health.number}، ${S21.health.verify}، ${day(S21.health.date)}؛ في الأصل KH-2610-01 و${S21.health.wrongBatch}، وفي المصحح KH-2610-01 وKH-2610-02`],
      ["سند الشحن", `${S21.bl}؛ لأمر الشاحن؛ الحاوية ${S21.container}؛ الشحن ${day(S21.dates.bl)}؛ الوصول ${day(S21.dates.eta)}`],
      [`${SUPPLIER.name}: تعليمات التحصيل`, `المستندات مقابل الدفع، المبلغ ${money(S21, S21.total)}، الحساب أعلاه؛ ثم «أرسلوا الأصول إلى البنك» بالبريد السريع`],
      [`${BANK.ar}: الأصول ثم إشعاره`, `يسجّل وصول الأصول، ثم يرفع 07 إشعار التحصيل (المرجع ${S21.collection.ref})`],
      [`${IMPORTER.name}: الدفع`, "تدفعون للبنك وتسجّلون ذلك، فيؤكد البنك الدفع ويسلّمكم المستندات ثم يسجّل التحويل للمورّدة"],
      agentRow,
      arrivedRow("08"),
    ] },
    { heading: "من يرفع كل ملف", rows: [
      [SUPPLIER.name, "01 الفاتورة المبدئية، 02 الفاتورة التجارية، 03 قائمة التعبئة، 04 شهادة المنشأ الخليجية، 05 ← 05 المصحح الشهادة الصحية، 06 سند الشحن"],
      [BANK.ar, "07 إشعار التحصيل (من رابطه)"],
      [SHIPPING, "08 إذن التسليم (من رابطه، بعد أن تسمّوه)"],
      [BROKER, "يقبل الشحنة، ويُعدّ البيان بعد أن يسلّمكم البنك المستندات"],
    ] },
    { heading: "ما يجب أن تكتشفه صلة", rows: [
      ["05 الشهادة الصحية الأصلية", `الشهادة الصحية لهذه البضاعة: تذكر التشغيلة ${S21.health.wrongBatch}، وليست في قائمة التعبئة؛ وتنقصها التشغيلة KH-2610-02`],
      ["05 الشهادة الصحية المصححة", "يمر فحص «الشهادة الصحية لهذه البضاعة»"],
      ["البنك", "لا يسلّمكم البنك المستندات قبل الدفع، ولا يُعدّ المخلّص البيان قبل تسليمها"],
    ] },
  ],
};
const SELECT22 = {
  rtl: true, title: S22.title,
  sub: `أصعب الثلاث: يصدر بنككم اعتماداً مستندياً، ويصدر ${SHIPPING} سند شحن إلكترونياً في صلة يمر عبر البنك إليكم. تبيع ${SUPPLIER.name} دواليب مطبخ وخزائن ملابس من صنع الدمام إلى ${IMPORTER.name}، CIF ميناء سانت بطرسبرغ، ${money(S22, S22.total)}. يرفض البنك المستندات أول مرة: شهادة التأمين مؤرخة بعد الشحن.`,
  sections: [
    { heading: `شحنة جديدة، باسم ${IMPORTER.name}`, rows: deal(S22, { pay: "اعتماد مستندي", doc: "سند شحن إلكتروني (eBL)", more: [["الصفقة", "تحت «اعتماد مستندي» (إن ظهر اختيار)", "اعتماد مستندي جديد"], ["الصفقة", "هل يموّلها بنككم؟", "دون تمويل"]] }) },
    { heading: "ما تسأله صلة لاحقاً", rows: [
      ["الفاتورة المبدئية: الرقم والتاريخ والبنود والعملة وشرط التسليم", `${S22.proformaNo}، ${day(S22.dates.pi)}، كما هي مطبوعة`],
      [`${IMPORTER.name}: «سمّوا بنككم» ثم «سمّوه واطلبوا الاعتماد»`, `البنك: ${BANK.ar}؛ بريد من تتعاملون معه هناك: بريد تستلمونه أنتم (مثلاً عنوانكم مع ‎+bank‎ قبل @)`],
      [`${BANK.ar} (من رابطه): يصدر الاعتماد`, `يرفع 02 الاعتماد المستندي: الرقم ${S22.credit.number}، ${money(S22, S22.total)}، آخر موعد للشحن ${day(S22.credit.latest)}، الانتهاء ${day(S22.credit.expiry)}، متاح لدى أي بنك بالدفع، التقديم خلال ${S22.credit.days} يوماً`],
      [`${SUPPLIER.name}: من يصدر سند الشحن`, `${SHIPPING}، ببريد تستلمونه أنتم (مثلاً عنوانكم مع ‎+shipping‎ قبل @)`],
      [`${SHIPPING} (من رابطه): سند الشحن الإلكتروني`, `يعدّه من الملف ويرسله إلى المورّدة لتراجعه، ثم يصدره بعد التحميل: السفينة ${S22.vessel}، الرحلة ${S22.voyage}، الحاوية ${S22.container}، الختم ${S22.seal}، التحميل ${day(S22.dates.board)}، لأمر ${BANK.ar}، الطرف المُخطَر ${IMPORTER.name}، الوكيل في ميناء الوصول ${SHIPPING}`],
      ...lineRows(S22),
      ["الفاتورة: علامات الشحن والاعتماد", `${S22.marks}؛ الاعتماد ${S22.credit.number}`],
      ["قائمة التعبئة", `${S22.plNo}، البنود كما في الفاتورة`],
      ["شهادة المنشأ الخليجية", `ECC-EAEU-26-40588، وزارة الصناعة والثروة المعدنية، المنتِج ${S22.producer.ar}`],
      ["شهادة التأمين", `${S22.insurance.number}، ${money(S22, S22.insurance.sum)} (110%)؛ في الأصل مؤرخة ${day(S22.dates.insLate)} دون سريان من التحميل، وفي المصحح مؤرخة ${day(S22.dates.ins)} وتسري من التحميل ${day(S22.dates.board)}`],
      [`${SUPPLIER.name}: التقديم إلى البنك`, "تقدّم المستندات مع سند الشحن الإلكتروني في توقيع واحد"],
      [`${BANK.ar}: الفحص أول مرة`, "يجدها غير مطابقة (شهادة التأمين) ويرفضها مع السبب"],
      [IMPORTER.name, "لا تتنازلوا عن المخالفة: تصحّحها المورّدة"],
      [`${SUPPLIER.name}: التقديم مرة ثانية`, "ترفع 06 المصحح وتقدّم المستندات من جديد"],
      [`${BANK.ar}: الفحص الثاني`, "مطابقة: يدفع، وينقل سند الشحن الإلكتروني إليكم"],
      [`${IMPORTER.name}: بعد الوصول`, `«غيّروا المواعيد» واجعلوا الوصول اليوم، ثم سلّموا سند الشحن الإلكتروني إلى ${SHIPPING} مقابل إذن التسليم`],
    ] },
    { heading: "من يرفع كل ملف", rows: [
      [SUPPLIER.name, "01 الفاتورة المبدئية، 03 الفاتورة التجارية، 04 قائمة التعبئة، 05 شهادة المنشأ الخليجية، 06 ← 06 المصحح شهادة التأمين"],
      [BANK.ar, "02 الاعتماد المستندي (من رابطه)"],
      [SHIPPING, "سند الشحن الإلكتروني في صلة (لا ملف)، ثم 07 إذن التسليم (من رابطه)"],
      [BROKER, "يقبل الشحنة، ويُعدّ البيان بعد أن يصلكم سند الشحن"],
    ] },
    { heading: "ما يجب أن تكتشفه صلة", rows: [
      ["06 شهادة التأمين الأصلية", `المستندات مقابل الاعتماد: شهادة التأمين مؤرخة ${day(S22.dates.insLate)}، بعد شحن البضاعة في ${day(S22.dates.board)}، ولا تذكر سرياناً من التحميل (UCP 600، المادة 28(هـ))`],
      ["06 شهادة التأمين المصححة", "يمر فحص «المستندات مقابل الاعتماد»"],
      ["القرار", "الرفض والدفع قرار البنك وحده: تعرض صلة ما يخالف الاعتماد، ويسجّل البنك قراره بمرجعه"],
    ] },
  ],
};

const README = `# صلة، تجربة يدوية: الحزم 20 إلى 22 (بالعربية)، من الأسهل إلى الأصعب

الموقع: https://test.sila.example (الموقع التجريبي). استخدموا الواجهة العربية (عربي أعلى الصفحة). تستخدم هذه الحزم شركاتكم:
- المستورد ${IMPORTER.name}
- المورد ${SUPPLIER.name} (في هذه المستندات مؤسسة تجارية في جدة)
- المخلّص ${BROKER}
- ${SHIPPING}: الوكيل الملاحي في سانت بطرسبرغ (20، 21)، والخط الذي يصدر سند الشحن الإلكتروني والوكيل (22)
- البنك (21، 22): ${BANK.ar}، بنك صلة للتجربة، يصله رابط على أي بريد تعطونه. سمّوه ببريد تستلمونه أنتم.

في كل مجلد ملف \`00 ما تختارونه\`: إجابات الشحنة الجديدة، وما تسأله صلة لاحقاً، ومن يرفع كل ملف، وما يجب أن تكتشفه صلة. ابدأوا بالحزمة 20.

التواريخ: لا تقبل صلة مستنداً مؤرخاً بعد الغد. يصدر إذن التسليم بعد وصول البضاعة: قبله غيّروا الوصول إلى اليوم من الملف.

إن ظهرت ${SUPPLIER.name} في صلة بدولة أخرى غير السعودية، فلا يغيّر ذلك شيئاً: ما يُحتسب هو منشأ البضاعة ومن أين تُشحن، كما تختارونه في الملف.

## ${S20.title}

- **الأطراف:** المستورد والمورد والمخلّص، و${SHIPPING} لإذن التسليم.
- **البضاعة:** 6,000 طقم أوعية لحفظ الطعام (3924100000) و3,600 سلة مهملات (3924900001) من ${S20.producer.ar}. ${money(S20, S20.total)}، CFR ميناء سانت بطرسبرغ.
- **الشحنة:** ${num(S20.packages, 0)} طرداً، ${num(S20.gross, 0)} كغ؛ سند الشحن ${S20.bl} من جدة إلى سانت بطرسبرغ، الأصول بالبريد السريع.
- **الدفع:** حساب مفتوح، خلال 60 يوماً من تاريخ سند الشحن. لا شيء يُدفع في صلة.
- **الخطأ:** في الفاتورة، مبلغ البند 2 مطبوع ${num(S20.badAmount)} والصحيح 43,200 (3,600 × 12). يفشل فحص حساب الفاتورة. أرسلوا \`02 الفاتورة التجارية (مصحح)\`.

## ${S21.title}

- **الأطراف:** كما في 20، ومعهم البنك: تسمّونه، ويقبل التحصيل من رابطه، ويستلم الأصول، ويسلّمكم المستندات بعد الدفع.
- **البضاعة:** 19,200 عبوة حليب كامل الدسم (0401201101) و9,600 عبوة خالي الدسم (0401109000) من ${S21.producer.ar}. ${money(S21, S21.total)}، CFR ميناء سانت بطرسبرغ.
- **الشحنة:** ${num(S21.packages, 0)} كرتون، ${num(S21.gross, 0)} كغ؛ سند الشحن ${S21.bl} لأمر الشاحن.
- **الدفع:** المستندات مقابل الدفع (D/P): تعطي المورّدة تعليمات التحصيل وترسل الأصول إلى البنك، ويرفع البنك إشعاره، فتدفعون ويسلّمكم المستندات.
- **الخطأ:** الشهادة الصحية تذكر التشغيلة ${S21.health.wrongBatch} (من الشهر الماضي) بدل KH-2610-02. يفشل فحص «الشهادة الصحية لهذه البضاعة». أرسلوا \`05 الشهادة الصحية (مصحح)\`.

## ${S22.title}

- **الأطراف:** الجميع: المستورد والمورد والمخلّص والبنك و${SHIPPING} (الخط والوكيل).
- **البضاعة:** 240 دولاب مطبخ (9403202001) و72 خزانة ملابس (9403202001) من ${S22.producer.ar}. ${money(S22, S22.total)}، CIF ميناء سانت بطرسبرغ.
- **الاعتماد:** ${S22.credit.number} من ${BANK.ar}، يصدره البنك من رابطه بعد أن تسمّوه وتطلبوه. يطلب سند شحن إلكترونياً لأمر البنك وشهادة تأمين 110%.
- **سند الشحن الإلكتروني:** تسمّي المورّدة ${SHIPPING} ليصدره؛ يعدّه من الملف، وتراجعه المورّدة، ويصدره بعد التحميل. يمر إلى البنك مع التقديم، ثم ينقله البنك إليكم بعد الدفع، فتسلّمونه إلى ${SHIPPING} مقابل إذن التسليم.
- **الخطأ:** شهادة التأمين مؤرخة بعد الشحن ولا تذكر سرياناً من التحميل. يرفض البنك المستندات، وتصحّح المورّدة الشهادة وتقدّم من جديد. أرسلوا \`06 شهادة التأمين (مصحح)\`.

كل المستندات متخيّلة. أرقام الحاويات والآيبان بأرقام تحقق صحيحة.

تم التحقق: مُرّرت كل شحنة على قواعد صلة بهذه الإجابات والمستندات: كل خطأ مقصود يُفشل الفحص المذكور، والنسخة المصححة تزيله، ولا يفشل شيء آخر.
`;

// ------------------------------------------------------------------ the pack

const shipments = [
  { key: S20.key, select: SELECT20, docs: [
    ["01 الفاتورة المبدئية.pdf", proforma(S20, { payment: OPEN(60, "سند الشحن"), validUntil: "2026-11-28" })],
    ["02 الفاتورة التجارية (خطأ - مبلغ البند 2).pdf", invoice(S20, { payment: OPEN(60, "سند الشحن"), amounts: { 1: S20.badAmount } })],
    ["02 الفاتورة التجارية (مصحح).pdf", invoice(S20, { payment: OPEN(60, "سند الشحن") })],
    ["03 شهادة المنشأ الخليجية.pdf", gccOrigin(S20, { number: "JCC-EAEU-26-11820", chamber: "وزارة الصناعة والثروة المعدنية" })],
    ["04 سند الشحن.pdf", billOfLading(S20)],
    ["05 إذن التسليم.pdf", deliveryOrder(S20, { number: "NSH-DO-26-0220", ref: S20.bl })],
  ] },
  { key: S21.key, select: SELECT21, docs: [
    ["01 الفاتورة المبدئية.pdf", proforma(S21, { payment: DP, validUntil: "2026-11-27" })],
    ["02 الفاتورة التجارية.pdf", invoice(S21, { payment: DP, batches: true })],
    ["03 قائمة التعبئة.pdf", packingList(S21, { batches: true })],
    ["04 شهادة المنشأ الخليجية.pdf", gccOrigin(S21, { number: "ECC-EAEU-26-40512", chamber: "وزارة الصناعة والثروة المعدنية" })],
    ["05 الشهادة الصحية (خطأ - تشغيلة الشهر الماضي).pdf", healthCertificate(S21, ["KH-2610-01", S21.health.wrongBatch])],
    ["05 الشهادة الصحية (مصحح).pdf", healthCertificate(S21, S21.lines.map((l) => l.batch))],
    ["06 سند الشحن.pdf", billOfLading(S21, { toOrder: true })],
    ["07 إشعار التحصيل من البنك.pdf", collectionAdvice(S21)],
    ["08 إذن التسليم.pdf", deliveryOrder(S21, { number: "NSH-DO-26-0221", ref: S21.bl })],
  ] },
  { key: S22.key, select: SELECT22, docs: [
    ["01 الفاتورة المبدئية.pdf", proforma(S22, { payment: LC(S22), validUntil: "2026-11-26" })],
    ["02 الاعتماد المستندي.pdf", letterOfCredit(S22)],
    ["03 الفاتورة التجارية.pdf", invoice(S22, { payment: LC(S22), credit: S22.credit.number })],
    ["04 قائمة التعبئة.pdf", packingList(S22)],
    ["05 شهادة المنشأ الخليجية.pdf", gccOrigin(S22, { number: "ECC-EAEU-26-40588", chamber: "وزارة الصناعة والثروة المعدنية" })],
    ["06 شهادة التأمين (خطأ - مؤرخة بعد الشحن).pdf", insurance(S22, { late: true })],
    ["06 شهادة التأمين (مصحح).pdf", insurance(S22, { late: false })],
    ["07 إذن التسليم.pdf", deliveryOrder(S22, { number: "NSH-DO-26-0222", ref: `سند الشحن الإلكتروني لـ${S22.vessel} ${S22.voyage}` })],
  ] },
];

module.exports = { SUPPLIER, IMPORTER, BANK, AGENT, BROKER, SHIPPING, CUR, ORIGIN, COUNTRY, money, pty, issuer, foot, bankLines,
  proforma, invoice, packingList, gccOrigin, healthCertificate, billOfLading, deliveryOrder, collectionAdvice, letterOfCredit, insurance,
  deal, lineRows, bankRow, agentRow, arrivedRow, S20, S21, S22 };
if (require.main === module) {
  const OUT = path.resolve(process.argv[2] ?? "Sila-run-pack-Nour-20-22");
  writePack({ out: OUT, readme: README, shipments }).then((zip) => console.log(zip)).catch((e) => { console.error(e.message ?? e); process.exit(1); });
}
// (iban and spaced stay in the kit's set for the next pack; this one reuses the supplier's account from 17 to 19)
void iban; void spaced;
