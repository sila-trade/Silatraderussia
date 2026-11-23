// Tawfiq's manual run, packs 17 to 19, all in Arabic, on his companies on the site: Nour test supplier (here a Saudi
// trading house in Jeddah) sells Saudi-made goods to Nour Trading Co, cleared by his brokerage (also named "Nour test
// supplier" on the site). Every paper, the select sheets and the README are in Arabic, for working Sila in Arabic. Each
// shipment carries one planted defect that a fixed rule in Sila checks, and its corrected document:
//  17, pressed dates from Al-Qassim by road to Kani-Kurgan, open account, in Saudi riyals: the consignment note counts 2,950
//      cartons, not 3,000;
//  18, dining chairs and sofa sets from Dammam by sea, paid in advance on the buyer's word: the container number's check
//      digit is wrong;
//  19, perfumes from Riyadh by air, open account: the invoice gives no batch and no dates, which the Ministry of Health
//      releases perfumes on.
// Everything is made up. The pack's layout is kit.cjs's (README.md in this folder).
//   node scripts/packs/nour-17-19.cjs <out dir>   (writes <out dir> and <out dir>.zip)
const path = require("path");
const { num, iban, spaced, container, awb, sum, arDay, writePack } = require("./kit.cjs");

// ------------------------------------------------------------------ the parties (Tawfiq's, on the site)

const SUPPLIER = {
  name: "Nour test supplier", ar: "مؤسسة نور للتوريد", email: "export@nour-supply.example", contact: "توفيق الحربي", role: "المدير العام", color: "#7a3b0c",
  addr: ["حي الصناعية، شارع 14", "جدة 21492، المملكة العربية السعودية"], reg: "س.ت 4030218876",
  bank: { name: "البنك الأهلي للتجارة، فرع جدة الرئيسي", bic: "AHCBSAJE", account: spaced(iban("SA", "10000000415870220016")) },
};
const IMPORTER = { name: "Nour Trading Co", ar: "شركة نور التجارية", addr: ["سانت بطرسبرغ الصناعية، قطعة 2، شارع 30", "روسيا"] };
const BROKER = "Nour test supplier (مكتب التخليص)";
const pty = (o) => [o.ar ? `${o.ar} (${o.name})` : o.name, ...(o.addr ?? []), o.email ? `البريد: ${o.email}` : ""].filter(Boolean);
const day = arDay;

const S17 = {
  key: "17-tamr-bari-hesab-maftouh", title: "17. تمر مكنوز براً، حساب مفتوح", goods: "تمر مكنوز",
  pol: "بريدة، القصيم", pod: "منفذ كاني-كورغان، روسيا", place: "جدة", incoterm: "DAP منفذ كاني-كورغان", currency: "SAR",
  producer: { ar: "مصنع القصيم للتمور", name: "Qassim Dates Factory", addr: ["المدينة الصناعية، بريدة", "القصيم، المملكة العربية السعودية"] },
  truck: "شاحنة ر ق ب 5821، مقطورة ر د ص 3304 (السعودية)", cmr: "QTC-CMR-26-01934", invoiceNo: "NTS-INV-26-0217", marks: "NOUR / RUSSIA / NTS-0217 / 1-3000",
  haulier: { ar: "شركة القصيم للنقل البري", name: "Qassim Land Transport Co.", addr: ["طريق الملك عبدالعزيز، بريدة", "القصيم، المملكة العربية السعودية"], color: "#4a5a1c" },
  lines: [
    { desc: "تمر سكري مكنوز، كرتون 5 كغ", hs: "0804100000", unit: "كغ", qty: 9000, price: 14, origin: "SA", packages: 1800, net: 9000, gross: 9720, batch: "QS-2610-S", produced: "2026-10-12", expires: "2027-10-11" },
    { desc: "تمر خلاص مكنوز، كرتون 5 كغ", hs: "0804100000", unit: "كغ", qty: 6000, price: 11, origin: "SA", packages: 1200, net: 6000, gross: 6480, batch: "QS-2610-K", produced: "2026-10-14", expires: "2027-10-13" },
  ],
  health: { number: "SFDA-EHC-26-117402", verify: "SFDA-V-8K2Q-17", date: "2026-10-30" },
  phyto: { number: "MEWA-PC-26-0558213", date: "2026-10-30" },
  permit: { number: "RSN-IP-26-20417", date: "2026-10-27" },
  dates: { pi: "2026-10-24", inv: "2026-10-30", coo: "2026-10-31", cmr: "2026-10-31", eta: "2026-11-02" },
};
const S18 = {
  key: "18-karasi-bahri-dafa-muqaddam", title: "18. كراسي وأطقم كنب بحراً، دفع مقدّم", goods: "كراسي طعام وأطقم كنب",
  pol: "الدمام، ميناء الملك عبدالعزيز (SADMM)", pod: "ميناء سانت بطرسبرغ، روسيا (RULED)", place: "جدة", incoterm: "CFR ميناء سانت بطرسبرغ", currency: "SAR",
  producer: { ar: "مصنع الشرقية للأثاث", name: "Eastern Furniture Factory", addr: ["المدينة الصناعية الثانية، الدمام", "المملكة العربية السعودية"] },
  carrier: { ar: "خط الخليج العربي للحاويات", name: "Arabian Gulf Container Line", addr: ["مكتب 210، ميناء الملك عبدالعزيز", "الدمام، المملكة العربية السعودية"], color: "#12355b" },
  vessel: "GULF PEARL", voyage: "2645K", container: container("AGLU", "264508"), seal: "AG2645317", bl: "AGCL26DMM05172",
  invoiceNo: "NTS-INV-26-0218", marks: "NOUR / RUSSIA / NTS-0218 / 1-840",
  lines: [
    { desc: "كرسي طعام منجد، هيكل خشب زان", hs: "9401610000", unit: "قطعة", qty: 1200, price: 145, origin: "SA", packages: 600, net: 7200, gross: 8400 },
    { desc: "طقم كنب من ثلاث قطع، منجد", hs: "9401610000", unit: "طقم", qty: 80, price: 2350, origin: "SA", packages: 240, net: 9600, gross: 11040 },
  ],
  dates: { pi: "2026-10-27", inv: "2026-11-02", coo: "2026-11-02", bl: "2026-11-02", do: "2026-11-02", eta: "2026-11-06" },
};
// the wrong check digit, as a clerk typed it
S18.badContainer = S18.container.slice(0, 10) + String((Number(S18.container[10]) + 3) % 10);
const S19 = {
  key: "19-otour-jawwi-hesab-maftouh", title: "19. عطور جواً، حساب مفتوح", goods: "عطور",
  pol: "مطار الملك خالد الدولي، الرياض (SARUH)", pod: "مطار شيريميتيفو (RUSVO)", place: "جدة", incoterm: "CPT مطار شيريميتيفو", currency: "SAR",
  producer: { ar: "مصنع دار العود للعطور", name: "Dar Al-Oud Perfume Factory", addr: ["المدينة الصناعية الثالثة، الرياض", "المملكة العربية السعودية"] },
  carrier: { ar: "صقر الجزيرة للشحن الجوي", name: "Jazeera Falcon Air Cargo", addr: ["مبنى الشحن، مطار الملك خالد الدولي", "الرياض، المملكة العربية السعودية"], color: "#7a2e0e" },
  awb: awb("672", 3305119), flight: "JF 1408", invoiceNo: "NTS-INV-26-0219", marks: "NOUR / RUSSIA / NTS-0219 / 1-140",
  lines: [
    { desc: "عطر عود سائل، 100 مل", hs: "3303001000", unit: "عبوة", qty: 3000, price: 85, origin: "SA", packages: 75, net: 420, gross: 510, batch: "DO-2610-A", produced: "2026-10-05", expires: "2029-10-04" },
    { desc: "عطر مسك سائل، 50 مل", hs: "3303001000", unit: "عبوة", qty: 4000, price: 42, origin: "SA", packages: 65, net: 300, gross: 365, batch: "DO-2610-M", produced: "2026-10-07", expires: "2029-10-06" },
  ],
  coa: { number: "SGL-COA-26-44107", lab: "مختبرات الخليج للتحاليل، الرياض", date: "2026-10-20" },
  relreq: { number: "NTC-RZN-26-031", date: "2026-10-30" },
  dates: { pi: "2026-10-23", inv: "2026-10-29", coo: "2026-10-30", awb: "2026-10-31", do: "2026-11-01", eta: "2026-11-01" },
};
for (const s of [S17, S18, S19]) { s.total = s.lines.reduce((a, l) => a + l.qty * l.price, 0); s.packages = sum(s.lines, "packages"); s.net = sum(s.lines, "net"); s.gross = sum(s.lines, "gross"); }
const CUR = { SAR: "ريال سعودي" };
const money = (f, v) => `${num(v)} ${CUR[f.currency]}`;
const OPEN = (days, from) => `حساب مفتوح: تحويل بنكي خلال ${days} يوماً من تاريخ ${from}`;

// ------------------------------------------------------------------ documents, in Arabic

const issuer = (o, mark, extra = []) => ({ name: o.ar, lines: [o.name, ...(o.addr ?? []), ...extra], color: o.color ?? SUPPLIER.color, mark });
const foot = (f, s = SUPPLIER) => ({ signer: { name: s.contact, role: `${s.role}، ${s.ar}` }, place: f.place });
function proforma(f, { number, payment, validUntil }) {
  return {
    rtl: true, issuer: issuer(SUPPLIER, "ن", [`${SUPPLIER.email} · ${SUPPLIER.reg}`]),
    title: "فاتورة مبدئية", subtitle: "Proforma invoice", meta: [["رقم الفاتورة المبدئية", number], ["التاريخ", day(f.dates.pi)], ["شرط التسليم", f.incoterm], ["صالحة حتى", day(validUntil)]],
    meta2: [["الدفع", payment], ["مكان الشحن", f.pol], ["الوجهة", f.pod]],
    parties: [{ label: "البائع / المصدّر", lines: pty(SUPPLIER) }, { label: "المشتري", lines: pty(IMPORTER) },
      { label: "بيانات البنك", lines: [SUPPLIER.bank.name, `SWIFT ${SUPPLIER.bank.bic}`, `IBAN ${SUPPLIER.bank.account}`] }],
    table: { cols: [["الوصف", "l"], ["البند الجمركي", "l"], ["الكمية", "r"], ["الوحدة", "l"], [`سعر الوحدة (${CUR[f.currency]})`, "r"], [`المبلغ (${CUR[f.currency]})`, "r"]],
      rows: f.lines.map((l) => [l.desc, l.hs, num(l.qty, 0), l.unit, num(l.price), num(l.qty * l.price)]), foot: [{ text: `الإجمالي ${f.incoterm}`, span: 5 }, num(f.total)] },
    cert: "هذه الفاتورة المبدئية عرضنا للبضاعة أعلاه، وتتبعها الفاتورة التجارية عند الشحن.",
    ...foot(f), date: f.dates.pi, stamp: { text: `${SUPPLIER.ar} · عرض أسعار` },
  };
}
/** The commercial invoice: each line's origin, packages and weights, and the marks; `batches` adds the maker, each batch and its dates. */
function invoice(f, { payment, batches = false }) {
  return {
    rtl: true, issuer: issuer(SUPPLIER, "ن", [`${SUPPLIER.email} · ${SUPPLIER.reg}`]),
    title: "فاتورة تجارية", subtitle: "Commercial invoice", meta: [["رقم الفاتورة", f.invoiceNo], ["التاريخ", day(f.dates.inv)], ["شرط التسليم", f.incoterm], ["العملة", CUR[f.currency]]],
    meta2: [["الدفع", payment], ["مكان الشحن", f.pol], ["الوجهة", f.pod], ["علامات الشحن", f.marks]],
    parties: [{ label: "البائع / المصدّر", lines: pty(SUPPLIER) }, { label: "المشتري / المرسل إليه", lines: pty(IMPORTER) },
      ...(batches ? [{ label: "المصنّع", lines: pty(f.producer) }] : []),
      { label: "بيانات البنك", lines: [SUPPLIER.bank.name, `SWIFT ${SUPPLIER.bank.bic}`, `IBAN ${SUPPLIER.bank.account}`] }],
    table: { cols: [["الوصف", "l"], ["البند الجمركي", "l"], ["المنشأ", "l"], ...(batches ? [["التشغيلة", "l"], ["تاريخ الإنتاج", "l"], ["تاريخ الانتهاء", "l"]] : []), ["الكمية", "r"], ["سعر الوحدة", "r"], ["المبلغ", "r"], ["الطرود", "r"], ["الصافي كغ", "r"], ["القائم كغ", "r"]],
      rows: f.lines.map((l) => [l.desc, l.hs, "المملكة العربية السعودية", ...(batches ? [l.batch, day(l.produced), day(l.expires)] : []), `${num(l.qty, 0)} ${l.unit}`, num(l.price), num(l.qty * l.price), `${num(l.packages, 0)} كرتون`, num(l.net, 0), num(l.gross, 0)]),
      foot: [{ text: `الإجمالي (${CUR[f.currency]}) ${f.incoterm}`, span: batches ? 8 : 5 }, num(f.total), `${num(f.packages, 0)} كرتون`, num(f.net, 0), num(f.gross, 0)] },
    cert: "نشهد بأن هذه الفاتورة صحيحة، وبأن البضاعة من منشأ المملكة العربية السعودية كما في كل بند، وبأن الأسعار هي الأسعار الفعلية المتفق عليها مع المشتري.",
    ...foot(f), date: f.dates.inv, stamp: { text: `${SUPPLIER.ar} · مفوض بالتوقيع` },
  };
}
function packingList(f) {
  return {
    rtl: true, issuer: issuer(SUPPLIER, "ن"),
    title: "قائمة التعبئة", subtitle: "Packing list", meta: [["رقم القائمة", "NTS-PL-26-0217"], ["التاريخ", day(f.dates.inv)], ["الفاتورة", f.invoiceNo], ["علامات الشحن", f.marks]],
    parties: [{ label: "الشاحن", lines: pty(SUPPLIER) }, { label: "المرسل إليه", lines: pty(IMPORTER) }, { label: "المصنّع", lines: pty(f.producer) }],
    table: { cols: [["الوصف", "l"], ["الطرود", "r"], ["الصافي كغ", "r"], ["القائم كغ", "r"], ["التشغيلة", "l"], ["تاريخ الإنتاج", "l"], ["تاريخ الانتهاء", "l"]],
      rows: f.lines.map((l) => [l.desc, num(l.packages, 0), num(l.net, 0), num(l.gross, 0), l.batch, day(l.produced), day(l.expires)]),
      foot: [{ text: "الإجمالي" }, num(f.packages, 0), num(f.net, 0), num(f.gross, 0), "", "", ""] },
    ...foot(f), date: f.dates.inv, stamp: { text: `${SUPPLIER.ar} · عُبّئت وفُحصت` },
  };
}
function gccOrigin(f, { number, chamber, color = "#3d3f8f" }) {
  return {
    rtl: true, issuer: { name: chamber, lines: ["شهادة منشأ لمنتجات دول مجلس التعاون لدول الخليج العربية", "المملكة العربية السعودية"], color, mark: "و" },
    title: "شهادة منشأ خليجية", subtitle: "CT-1 certificate of origin", meta: [["رقم الشهادة", number], ["تاريخ الإصدار", day(f.dates.coo)], ["بلد المنشأ", "المملكة العربية السعودية"], ["الفاتورة", f.invoiceNo]],
    parties: [{ label: "المصدّر", lines: pty(SUPPLIER) }, { label: "المنتِج", lines: pty(f.producer) }, { label: "المرسل إليه", lines: pty(IMPORTER) }, { label: "النقل", lines: [f.truck ?? (f.vessel ? `${f.vessel} ${f.voyage}` : f.flight), `من ${f.pol} إلى ${f.pod}`] }],
    table: { cols: [["العلامات", "l"], ["وصف البضاعة", "l"], ["البند", "l"], ["الكمية", "r"], ["القائم كغ", "r"]],
      rows: f.lines.map((l) => [f.marks, l.desc, l.hs.slice(0, 6), `${num(l.qty, 0)} ${l.unit}`, num(l.gross, 0)]) },
    cert: "تشهد الجهة الموقعة أدناه بأن البضاعة الموصوفة أعلاه من منشأ المملكة العربية السعودية، وأنها من إنتاج المنتِج المذكور، وفق قواعد المنشأ في الاتحاد الجمركي لدول مجلس التعاون.",
    signer: { name: "موظف التصديق", role: chamber }, place: f.place, date: f.dates.coo, stamp: { text: `${chamber} · مصدّقة`, color }, qr: `تحقق ${number}`,
  };
}
/** The road consignment note (CMR): `route`, `attached`, `unit`, `driver` and `from` (where it was signed) default to pack 17's. */
function consignmentNote(f, packages, { route = "بريدة، حفر الباطن، كاني-كورغان", attached = "الفاتورة، قائمة التعبئة، شهادة المنشأ، الشهادات", unit = "كرتون", driver = "سالم العنزي، السائق", from = "بريدة", title = "سند نقل بري دولي (CMR)", rows } = {}) {
  const h = f.haulier;
  return {
    rtl: true, issuer: { ...issuer(h, "ق"), lines: [h.name, ...h.addr, "نقل بري دولي"] },
    title, subtitle: "اتفاقية عقد النقل الدولي للبضائع بالطرق البرية · النسخة 2 للمرسل إليه",
    meta: [["رقم السند", f.cmr], ["الاستلام", `${f.pol}، ${day(f.dates.cmr)}`], ["مكان التسليم", f.pod], ["المركبة", f.truck]],
    meta2: [["الطريق", route], ["المستندات المرفقة", attached], ["أجور النقل", "يدفعها المرسل"], ["الوصول المتوقع إلى المنفذ", day(f.dates.eta)]],
    parties: [{ label: "المرسل (1)", lines: pty(SUPPLIER) }, { label: "المرسل إليه (2)", lines: pty(IMPORTER) }, { label: "الناقل (16)", lines: [h.ar, ...h.addr] }],
    table: { cols: [["العلامات", "l"], ["الطرود", "r"], ["وصف البضاعة", "l"], ["البند", "l"], ["القائم كغ", "r"]],
      rows: rows ?? f.lines.map((l, i) => [f.marks, `${num(i === 0 ? l.packages - (f.packages - packages) : l.packages, 0)} ${unit}`, l.desc, l.hs.slice(0, 6), num(l.gross, 0)]),
      foot: [{ text: "الإجمالي" }, `${num(packages, 0)} ${unit}`, "", "", num(f.gross, 0)] },
    cert: "استُلمت البضاعة بحالة ظاهرية سليمة للنقل بموجب هذا السند، وفق اتفاقية CMR.",
    signer: { name: driver, role: `عن الناقل، ${h.ar}` }, place: from, date: f.dates.cmr, stamp: { text: `${h.ar} · حُمّلت`, color: h.color },
  };
}
function certificate(f, { title, subtitle, number, date, body, color, lines, extra = [], table, text }) {
  return {
    rtl: true, issuer: { name: body, lines, color, mark: "ش" }, title, subtitle, meta: [["رقم الشهادة", number], ["التاريخ", day(date)], ...extra],
    parties: [{ label: "المصدّر", lines: pty(SUPPLIER) }, { label: "المرسل إليه", lines: pty(IMPORTER) }, { label: "المنتِج", lines: pty(f.producer) }],
    table, cert: text, signer: { name: "الموظف المختص", role: body }, place: f.place, date, stamp: { text: `${body} · رسمي`, color: "#7a1f1f" }, qr: `تحقق ${number}`,
  };
}
function russiaPaper({ title, subtitle, number, date, body, text }) {
  return {
    rtl: true, issuer: { name: body, lines: ["دولة روسيا"], color: "#14532d", mark: "ك" }, title, subtitle,
    meta: [["الرقم", number], ["التاريخ", day(date)], ["الشركة", IMPORTER.ar]], parties: [{ label: "الشركة", lines: pty(IMPORTER) }],
    cert: text, signer: { name: "مدير الإدارة", role: body }, place: "روسيا", date, stamp: { text: `${body} · دولة روسيا`, color: "#14532d" }, qr: `تحقق ${number}`,
  };
}
function billOfLading(f, cntr) {
  const c = f.carrier;
  return {
    rtl: true, issuer: issuer(c, "خ"), title: "بوليصة شحن", subtitle: "Bill of lading · من ميناء إلى ميناء · أصلية",
    meta: [["رقم البوليصة", f.bl], ["تاريخ الشحن على متن السفينة", day(f.dates.bl)], ["أجور الشحن", "مدفوعة مقدماً"], ["عدد الأصول", "3 (ثلاثة)"]],
    meta2: [["السفينة / الرحلة", `${f.vessel} ${f.voyage}`], ["ميناء الشحن", f.pol], ["ميناء التفريغ", f.pod], ["الوصول المتوقع", day(f.dates.eta)]],
    parties: [{ label: "الشاحن", lines: pty(SUPPLIER) }, { label: "المرسل إليه", lines: pty(IMPORTER) }, { label: "الطرف المُخطَر", lines: pty(IMPORTER) }],
    table: { cols: [["الحاوية / الختم", "l"], ["العلامات", "l"], ["الطرود", "r"], ["وصف البضاعة", "l"], ["القائم كغ", "r"]],
      rows: [[`${cntr} / ${f.seal}`, f.marks, `${num(f.packages, 0)} طرد`, `حاوية 40 قدم مرتفعة يقال إنها تحتوي: ${f.goods}`, num(f.gross, 0)]] },
    cert: "شُحنت على متن السفينة بحالة ظاهرية سليمة البضاعة الموصوفة أعلاه لنقلها إلى ميناء التفريغ. تُسلَّم البضاعة أو إذن التسليم مقابل أصل واحد مظهّر حسب الأصول.",
    signer: { name: "قسم المستندات", role: `وكيلاً عن الناقل، ${c.ar}` }, place: "الدمام", date: f.dates.bl, stamp: { text: `${c.ar} · شُحنت على المتن`, color: c.color },
  };
}
/** The air waybill: `gross` overrides the weight printed (a defect); `title` and `from` (where it was issued) default to pack 19's. */
function airWaybill(f, { gross = f.gross, title = "بوليصة شحن جوي", number = "رقم البوليصة", from = "الرياض" } = {}) {
  const c = f.carrier;
  return {
    rtl: true, issuer: issuer(c, "ص"), title, subtitle: "Air waybill · غير قابلة للتداول · الأصل 3 للشاحن",
    meta: [[number, f.awb], ["الرحلة / التاريخ", `${f.flight} / ${day(f.dates.awb)}`], ["مطار المغادرة", f.pol], ["مطار الوصول", f.pod]],
    parties: [{ label: "الشاحن", lines: pty(SUPPLIER) }, { label: "المرسل إليه", lines: pty(IMPORTER) }, { label: "وكيل الناقل", lines: [c.ar, ...c.addr] }],
    table: { cols: [["القطع", "r"], ["القائم كغ", "r"], ["الوزن المحتسب كغ", "r"], ["طبيعة البضاعة وكميتها", "l"]],
      rows: [[num(f.packages, 0), num(gross, 0), num(gross, 0), `${f.goods}: ${f.lines.map((l) => `${num(l.qty, 0)} ${l.unit} ${l.desc}`).join("؛ ")} · العلامات ${f.marks}`]] },
    cert: "أجور الشحن مدفوعة مقدماً. قُبلت البضاعة بحالة ظاهرية سليمة للنقل وفق شروط العقد على ظهر البوليصة.",
    signer: { name: "قسم قبول الصادر", role: c.ar }, place: from, date: f.dates.awb, stamp: { text: `${c.ar} · مقبولة`, color: c.color },
  };
}
function deliveryOrder(f, { number, agent, ref, against }) {
  return {
    rtl: true, issuer: { name: agent.ar, lines: [agent.name, ...agent.addr], color: agent.color, mark: "إ" },
    title: "إذن تسليم", subtitle: "Delivery order", meta: [["رقم الإذن", number], ["التاريخ", day(f.dates.do)], [against ?? (f.awb ? "بوليصة الشحن الجوي" : "بوليصة الشحن"), ref], [f.awb ? "الرحلة" : "السفينة / الرحلة", f.awb ? f.flight : `${f.vessel} ${f.voyage}`]],
    parties: [{ label: "يُسلَّم إلى", lines: pty(IMPORTER) }],
    table: { cols: [["العلامات", "l"], ["الطرود", "r"], ["الوصف", "l"], ["القائم كغ", "r"]], rows: [[f.marks, num(f.packages, 0), f.goods, num(f.gross, 0)]] },
    cert: "يُرجى تسليم البضاعة أعلاه إلى الطرف المذكور بعد الإفراج الجمركي. سُدّدت أجور الشحن والرسوم المحلية.",
    signer: { name: "قسم العمليات", role: agent.ar }, place: "روسيا", date: f.dates.do, stamp: { text: `${agent.ar} · أُفرج عنها`, color: agent.color },
  };
}
const SEA_AGENT = { ar: "وكالات سانت بطرسبرغ البحرية", name: "Neva Maritime Agencies Co.", addr: ["ميناء سانت بطرسبرغ، البوابة 3", "روسيا"], color: "#0f4c5c" };
const AIR_AGENT = { ar: "خدمات روسيا للشحن الجوي", name: "Russia Aviation Cargo Services", addr: ["مطار شيريميتيفو، مدينة الشحن", "روسيا"], color: "#5b2a86" };

// ------------------------------------------------------------------ the select sheets, in Arabic (the screens' Arabic words)

const deal = (f, { pay, how, doc, post, more = [] }) => [
  ["المورد", "من مورّدكم؟", SUPPLIER.name],
  ["المورد", "بلد منشأ البضاعة", "المملكة العربية السعودية"],
  ["المورد", "من أين تُشحن البضاعة؟", "المملكة العربية السعودية، السوق المحلية"],
  ...f.lines.map((l, i) => ["البضاعة", i ? "أضيفوا بضاعة أخرى" : "ابحثوا عن البضاعة", l.hs]).filter((r, i, a) => a.findIndex((x) => x[2] === r[2]) === i),
  ["البضاعة", "القيمة التقريبية، إن كنتم تعرفونها", `${num(f.total, 0)} ريال سعودي (العملة: SAR)`],
  ["الصفقة", "كيف تُنقل البضاعة؟", how],
  ["الصفقة", "شروط التسليم", `${f.incoterm.split(" ")[0]} (يحجز المورد النقل)`],
  ["الصفقة", `كيف تدفعون لـ${SUPPLIER.name}؟`, pay],
  ...(doc ? [["الصفقة", "أي مستند نقل؟", doc]] : []),
  ...more,
  ["النقل", "مكان الوصول", post],
  ["المخلّص", "من يرتّب التخليص الجمركي؟", BROKER],
  ["المخلّص", "عند وصول المستندات", "أرسلوها تلقائياً"],
];
const lineRows = (f, extra) => f.lines.map((l) => [`بند الفاتورة: ${l.desc}`, `${l.hs}، المنشأ السعودية، ${num(l.qty, 0)} ${l.unit} بسعر ${num(l.price)}، ${num(l.packages, 0)} كرتون، صافي ${num(l.net, 0)} كغ، قائم ${num(l.gross, 0)} كغ${extra ? `، ${extra(l)}` : ""}`]);
const bankRow = ["الفاتورة: بنك البائع ورمز SWIFT والحساب", `البنك الأهلي للتجارة، AHCBSAJE، ${SUPPLIER.bank.account}`];

const SELECT17 = {
  rtl: true, title: S17.title,
  sub: `تبيع ${SUPPLIER.name} تمراً مكنوزاً من القصيم إلى ${IMPORTER.name}، DAP منفذ كاني-كورغان، ${money(S17, S17.total)}، يُدفع خلال 30 يوماً من تاريخ سند النقل. منتجات وطنية خليجية: لا رسوم بموجب شهادة المنشأ الخليجية. وتطلب صلة الشهادة الصحية وشهادة الصحة النباتية، وتصريح الاستيراد من الهيئة العامة لشؤون الزراعة من المستورد.`,
  sections: [
    { heading: `شحنة جديدة، باسم ${IMPORTER.name}`, rows: deal(S17, { pay: "الحساب المفتوح", how: "بري", doc: "سند النقل البري (CMR)", post: "منفذ كاني-كورغان" }) },
    { heading: "ما تسأله صلة لاحقاً", rows: [
      ["الفاتورة المبدئية: الرقم والتاريخ والبنود والعملة وشرط التسليم", `NTS-PI-26-0217، ${day(S17.dates.pi)}، كما هي مطبوعة`],
      bankRow,
      ...lineRows(S17, (l) => `التشغيلة ${l.batch}، إنتاج ${day(l.produced)}، انتهاء ${day(l.expires)}`),
      ["الفاتورة: علامات الشحن", S17.marks],
      ["قائمة التعبئة", "NTS-PL-26-0217، البنود كما في الفاتورة مع التشغيلات وتاريخي الإنتاج والانتهاء"],
      ["شهادة المنشأ الخليجية", `QCC-EAEU-26-08814، وزارة الصناعة والثروة المعدنية، المنتِج ${S17.producer.ar}`],
      ["الشهادة الصحية: الرقم، المرجع للتحقق لدى الجهة المصدرة، آخر تاريخ إنتاج تشمله، التشغيلات", `${S17.health.number}، ${S17.health.verify}، ${day("2026-10-14")}، QS-2610-S وQS-2610-K`],
      ["شهادة الصحة النباتية", `${S17.phyto.number}، ${day(S17.phyto.date)}`],
      ["سند النقل البري", `${S17.cmr}؛ المرسل إليه ${IMPORTER.name}؛ الوصول ${day(S17.dates.eta)}؛ الطرود: الأصل 2,950 والمصحح 3,000`],
      ["تصريح الاستيراد (الهيئة العامة لشؤون الزراعة)", `${S17.permit.number}، ${day(S17.permit.date)}`],
    ] },
    { heading: "من يرفع كل ملف", rows: [
      [SUPPLIER.name, "01 الفاتورة المبدئية، 02 الفاتورة التجارية، 03 قائمة التعبئة، 04 شهادة المنشأ الخليجية، 05 الشهادة الصحية، 06 شهادة الصحة النباتية، 07 ← 07 المصحح سند النقل البري"],
      [IMPORTER.name, "08 تصريح الاستيراد"],
    ] },
    { heading: "ما يجب أن تكتشفه صلة", rows: [
      ["07 سند النقل الأصلي", "تطابق الأوزان والطرود: 2,950 كرتوناً في سند النقل مقابل 3,000 في الفاتورة وقائمة التعبئة"],
      ["الرسوم", "معفاة بوصفها منتجات وطنية خليجية، بشهادة منشأ خليجية تذكر المنتِج"],
    ] },
  ],
};
const SELECT18 = {
  rtl: true, title: S18.title,
  sub: `تبيع ${SUPPLIER.name} كراسي وأطقم كنب من صنع الدمام إلى ${IMPORTER.name}، CFR ميناء سانت بطرسبرغ، ${money(S18, S18.total)}، تُدفع كاملة قبل الشحن. تدفعون من بنككم خارج صلة وتضغطون «دفعتُ» دون رفع أي مستند، ثم تؤكد ${SUPPLIER.name} وصول المبلغ فتُطلب منها مستندات الشحن.`,
  sections: [
    { heading: `شحنة جديدة، باسم ${IMPORTER.name}`, rows: deal(S18, { pay: "الدفع المقدّم", how: "بحري", doc: "بوليصة شحن ورقية", more: [["الصفقة", "الأصول", "الأصول بالبريد السريع"]], post: "ميناء سانت بطرسبرغ" }) },
    { heading: "ما تسأله صلة لاحقاً", rows: [
      ["الفاتورة المبدئية: الرقم والتاريخ والبنود والعملة وشرط التسليم وبنك البائع", `NTS-PI-26-0218، ${day(S18.dates.pi)}، كما هي مطبوعة؛ البنك الأهلي للتجارة، AHCBSAJE، ${SUPPLIER.bank.account}`],
      [`${IMPORTER.name}: دفعتكم ← دفعتُ`, "تاريخ السداد: يوم فتح الملف (دون أي مستند)"],
      [`${SUPPLIER.name}: أكّدوا وصول الدفعة`, "في اليوم نفسه، ثم «يسدّد ما طلبته»"],
      ...lineRows(S18),
      ["الفاتورة: علامات الشحن", S18.marks],
      ["شهادة المنشأ الخليجية", `ECC-EAEU-26-40377، وزارة الصناعة والثروة المعدنية، المنتِج ${S18.producer.ar}`],
      ["بوليصة الشحن", `${S18.bl}؛ الحاوية في الأصل ${S18.badContainer} والمصحح ${S18.container}؛ المرسل إليه ${IMPORTER.name}؛ الوصول ${day(S18.dates.eta)}`],
      ["قبل 05", "يصدر إذن التسليم بعد وصول البضاعة: في الملف «غيّروا المواعيد» واجعلوا الوصول اليوم"],
    ] },
    { heading: "من يرفع كل ملف", rows: [
      [SUPPLIER.name, "01 الفاتورة المبدئية، ثم (بعد دفعكم وتأكيدها) 02 الفاتورة التجارية، 03 شهادة المنشأ الخليجية، 04 ← 04 المصحح بوليصة الشحن"],
      [IMPORTER.name, "05 إذن التسليم (أو المخلّص)"],
    ] },
    { heading: "ما يجب أن تكتشفه صلة", rows: [
      ["04 البوليصة الأصلية", `مراجع النقل سليمة: رقم التحقق في الحاوية ${S18.badContainer} غير صحيح`],
      ["الدفع", "كلمة المستورد تكفي: لا يلزم تأكيد التحويل كي تؤكد المورّدة الوصول"],
    ] },
  ],
};
const SELECT19 = {
  rtl: true, title: S19.title,
  sub: `تبيع ${SUPPLIER.name} عطوراً من صنع الرياض إلى ${IMPORTER.name}، CPT مطار شيريميتيفو، ${money(S19, S19.total)}، تُدفع خلال 45 يوماً من تاريخ بوليصة الشحن الجوي. تُفرج وزارة الصحة عن العطور بفاتورة تذكر المصنّع وكل تشغيلة وتاريخي إنتاجها وانتهائها.`,
  sections: [
    { heading: `شحنة جديدة، باسم ${IMPORTER.name}`, rows: deal(S19, { pay: "الحساب المفتوح", how: "جوي", post: "مطار شيريميتيفو" }) },
    { heading: "ما تسأله صلة لاحقاً", rows: [
      ["الفاتورة المبدئية: الرقم والتاريخ والبنود والعملة وشرط التسليم", `NTS-PI-26-0219، ${day(S19.dates.pi)}، كما هي مطبوعة`],
      bankRow,
      ...lineRows(S19, (l) => `في المصحح: التشغيلة ${l.batch}، إنتاج ${day(l.produced)}، انتهاء ${day(l.expires)}`),
      ["الفاتورة: علامات الشحن، والمنتج", `${S19.marks}؛ المنتج ${S19.producer.ar}`],
      ["شهادة المنشأ الخليجية", `RC-EAEU-26-31702، وزارة الصناعة والثروة المعدنية، المنتِج ${S19.producer.ar}`],
      ["شهادة التحليل", `${S19.coa.number}، ${S19.coa.lab}`],
      ["بوليصة الشحن الجوي", `${S19.awb}، الرحلة ${S19.flight}؛ المرسل إليه ${IMPORTER.name}؛ الوصول ${day(S19.dates.eta)}`],
      ["خطاب طلب الإفراج (وزارة الصحة)", `${S19.relreq.number}، ${day(S19.relreq.date)}`],
    ] },
    { heading: "من يرفع كل ملف", rows: [
      [SUPPLIER.name, "01 الفاتورة المبدئية، 02 ← 02 المصحح الفاتورة التجارية، 03 شهادة المنشأ الخليجية، 04 شهادة التحليل، 05 بوليصة الشحن الجوي"],
      [IMPORTER.name, "06 خطاب طلب الإفراج، 07 إذن التسليم (أو المخلّص)"],
    ] },
    { heading: "ما يجب أن تكتشفه صلة", rows: [
      ["02 الفاتورة الأصلية", "لا تقبلها صلة: تذكر أن التشغيلة وتاريخي الإنتاج والانتهاء ناقصة في البندين 1 و2، وأن وزارة الصحة تُفرج بفاتورة تذكرها (القرار 340/2025، المادة 3)"],
      ["02 الفاتورة المصححة", "يمر فحص «الفاتورة تذكر الشركة المصنعة وكل تشغيلة وتواريخها»"],
    ] },
  ],
};

const README = `# صلة، تجربة يدوية: الحزم 17 إلى 19 (بالعربية)

الموقع: https://sila-trading.com. استخدموا الواجهة العربية (عربي أعلى الصفحة). تستخدم هذه الحزم شركاتكم:
- المستورد ${IMPORTER.name}
- المورد ${SUPPLIER.name} (في هذه المستندات مؤسسة تجارية في جدة)
- المخلّص ${BROKER}

لا يتكرر أي رقم من الحزم السابقة. في كل مجلد ملف \`00 ما تختارونه\`: إجابات الشحنة الجديدة، وما تسأله صلة لاحقاً، ومن يرفع كل ملف، وما يجب أن تكتشفه صلة.

التواريخ: لا تقبل صلة مستنداً مؤرخاً بعد الغد، ولا دفعاً قبل فتح الملف. مستندات الحزمة 18 التي تلي الدفع مؤرخة 2 نوفمبر: اضغطوا «دفعتُ» يوم فتح الملف. لا تضيفوا مواعيد الشحن عند فتح الملف: يعطيها مستند النقل. وإذن التسليم بعد وصول البضاعة: في الملف «غيّروا المواعيد» واجعلوا الوصول اليوم.

إن ظهرت ${SUPPLIER.name} في صلة بدولة أخرى غير السعودية، فلا يغيّر ذلك شيئاً: ما يُحتسب هو منشأ البضاعة ومن أين تُشحن، كما تختارونه في الملف.

## ${S17.title}

- **البضاعة:** 9,000 كغ تمر سكري مكنوز و6,000 كغ تمر خلاص مكنوز (0804100000)، من ${S17.producer.ar}. ${money(S17, S17.total)}، DAP منفذ كاني-كورغان.
- **الشحنة:** ${num(S17.packages, 0)} كرتون، ${num(S17.gross, 0)} كغ؛ سند النقل ${S17.cmr}.
- **الرسوم:** لا رسوم، منتجات وطنية خليجية بشهادة منشأ خليجية تذكر المنتِج.
- **الخطأ:** يذكر سند النقل 2,950 كرتوناً، والفاتورة وقائمة التعبئة 3,000. يفشل فحص «تطابق الأوزان والطرود». أرسلوا \`07 سند النقل البري (مصحح)\`.
- **مستندكم:** تصريح الاستيراد من الهيئة العامة لشؤون الزراعة والثروة السمكية.

## ${S18.title}

- **البضاعة:** 1,200 كرسي طعام (9401610000) و80 طقم كنب (9401610000) من ${S18.producer.ar}. ${money(S18, S18.total)}، CFR ميناء سانت بطرسبرغ.
- **الشحنة:** ${num(S18.packages, 0)} طرداً، ${num(S18.gross, 0)} كغ؛ البوليصة ${S18.bl} من الدمام إلى سانت بطرسبرغ.
- **الدفع:** كامل قبل الشحن. اضغطوا **دفعتُ** مع التاريخ، ولا ترفعوا شيئاً. ثم تضغط ${SUPPLIER.name} **أكّدوا وصول الدفعة** و**يسدّد ما طلبته**.
- **الخطأ:** رقم الحاوية ${S18.badContainer} برقم تحقق خاطئ (الصحيح ${S18.container}). يُنبّه فحص «مراجع النقل سليمة». أرسلوا \`04 بوليصة الشحن (مصحح)\`.

## ${S19.title}

- **البضاعة:** 3,000 عبوة عطر عود و4,000 عبوة عطر مسك (3303001000) من ${S19.producer.ar}. ${money(S19, S19.total)}، CPT مطار شيريميتيفو.
- **الشحنة:** ${num(S19.packages, 0)} قطعة، ${num(S19.gross, 0)} كغ؛ البوليصة ${S19.awb}، الرحلة ${S19.flight}.
- **الخطأ:** الفاتورة لا تذكر المصنّع ولا التشغيلة ولا تاريخي الإنتاج والانتهاء، وبها تُفرج وزارة الصحة عن العطور. لا تقبلها صلة، وتذكر ما ينقص في كل بند (القرار 340/2025، المادة 3). أرسلوا \`02 الفاتورة التجارية (مصحح)\`، ومعها اسم المنتج.
- **مستندكم:** خطاب طلب الإفراج إلى وزارة الصحة.

كل المستندات متخيّلة. أرقام الحاويات وبوليصة الشحن الجوي والآيبان بأرقام تحقق صحيحة، إلا الخطأ المقصود.

تم التحقق: مُرّرت كل شحنة على قواعد صلة بهذه الإجابات والمستندات: كل خطأ مقصود يُفشل الفحص المذكور، والنسخة المصححة تزيله، ولا يفشل شيء آخر.
`;

// ------------------------------------------------------------------ the pack

const shipments = [
  { key: S17.key, select: SELECT17, docs: [
    ["01 الفاتورة المبدئية.pdf", proforma(S17, { number: "NTS-PI-26-0217", payment: OPEN(30, "سند النقل"), validUntil: "2026-11-23" })],
    ["02 الفاتورة التجارية.pdf", invoice(S17, { payment: OPEN(30, "سند النقل"), batches: true })],
    ["03 قائمة التعبئة.pdf", packingList(S17)],
    ["04 شهادة المنشأ الخليجية.pdf", gccOrigin({ ...S17, dates: S17.dates }, { number: "QCC-EAEU-26-08814", chamber: "وزارة الصناعة والثروة المعدنية" })],
    ["05 الشهادة الصحية.pdf", certificate(S17, { title: "شهادة صحية للتصدير", subtitle: "Export health certificate", number: S17.health.number, date: S17.health.date, body: "الهيئة العامة للغذاء والدواء", color: "#1d5c2e", lines: ["المملكة العربية السعودية"],
      extra: [["رمز التحقق", S17.health.verify], ["التشغيلات", "QS-2610-S، QS-2610-K"]],
      table: { cols: [["المنتج", "l"], ["التشغيلة", "l"], ["تاريخ الإنتاج", "l"], ["الصافي كغ", "r"]], rows: S17.lines.map((l) => [l.desc, l.batch, day(l.produced), num(l.net, 0)]) },
      text: "تشهد الهيئة بأن المنتجات الموصوفة أعلاه أُنتجت في منشأة مرخصة وخاضعة لرقابتها، وأنها صالحة للاستهلاك الآدمي وفق اللوائح الفنية الخليجية." })],
    ["06 شهادة الصحة النباتية.pdf", certificate(S17, { title: "شهادة صحة نباتية", subtitle: "Phytosanitary certificate", number: S17.phyto.number, date: S17.phyto.date, body: "وزارة البيئة والمياه والزراعة", color: "#2d5016", lines: ["إدارة الحجر النباتي، المملكة العربية السعودية"],
      table: { cols: [["المنتج", "l"], ["الكمية", "r"], ["الطرود", "r"]], rows: S17.lines.map((l) => [l.desc, `${num(l.qty, 0)} ${l.unit}`, num(l.packages, 0)]) },
      text: "تشهد الوزارة بأن النباتات والمنتجات النباتية الموصوفة أعلاه فُحصت وفق الإجراءات المناسبة، ووُجدت خالية من الآفات الحجرية، ومطابقة لاشتراطات الصحة النباتية لدولة الاستيراد." })],
    ["07 سند النقل البري (خطأ - 2950 كرتوناً لا 3000).pdf", consignmentNote(S17, 2950)],
    ["07 سند النقل البري (مصحح).pdf", consignmentNote(S17, S17.packages)],
    ["08 تصريح الاستيراد (الهيئة العامة لشؤون الزراعة).pdf", russiaPaper({ title: "تصريح استيراد", subtitle: "Import permit (Rosselkhoznadzor)", number: S17.permit.number, date: S17.permit.date, body: "الهيئة العامة لشؤون الزراعة والثروة السمكية",
      text: `يُصرّح لـ${IMPORTER.ar} باستيراد ${num(S17.net, 0)} كغ تمراً مكنوزاً من المملكة العربية السعودية عبر منفذ كاني-كورغان، الفاتورة ${S17.invoiceNo}.` })],
  ] },
  { key: S18.key, select: SELECT18, docs: [
    ["01 الفاتورة المبدئية.pdf", proforma(S18, { number: "NTS-PI-26-0218", payment: "دفع مقدّم بتحويل بنكي: 100% قبل الشحن", validUntil: "2026-11-26" })],
    ["02 الفاتورة التجارية.pdf", invoice(S18, { payment: "مدفوعة مقدماً بالكامل" })],
    ["03 شهادة المنشأ الخليجية.pdf", gccOrigin(S18, { number: "ECC-EAEU-26-40377", chamber: "وزارة الصناعة والثروة المعدنية" })],
    ["04 بوليصة الشحن (خطأ - رقم تحقق الحاوية).pdf", billOfLading(S18, S18.badContainer)],
    ["04 بوليصة الشحن (مصحح).pdf", billOfLading(S18, S18.container)],
    ["05 إذن التسليم.pdf", deliveryOrder(S18, { number: "SMA-DO-26-8466", agent: SEA_AGENT, ref: S18.bl })],
  ] },
  { key: S19.key, select: SELECT19, docs: [
    ["01 الفاتورة المبدئية.pdf", proforma(S19, { number: "NTS-PI-26-0219", payment: OPEN(45, "بوليصة الشحن الجوي"), validUntil: "2026-11-22" })],
    ["02 الفاتورة التجارية (خطأ - دون التشغيلة والتواريخ).pdf", invoice(S19, { payment: OPEN(45, "بوليصة الشحن الجوي") })],
    ["02 الفاتورة التجارية (مصحح).pdf", invoice(S19, { payment: OPEN(45, "بوليصة الشحن الجوي"), batches: true })],
    ["03 شهادة المنشأ الخليجية.pdf", gccOrigin(S19, { number: "RC-EAEU-26-31702", chamber: "وزارة الصناعة والثروة المعدنية" })],
    ["04 شهادة التحليل.pdf", certificate(S19, { title: "شهادة تحليل", subtitle: "Certificate of analysis", number: S19.coa.number, date: S19.coa.date, body: S19.coa.lab, color: "#004d40", lines: ["مختبر معتمد"],
      table: { cols: [["المنتج", "l"], ["التشغيلة", "l"], ["الكحول %", "r"], ["الميثانول", "l"], ["النتيجة", "l"]], rows: S19.lines.map((l) => [l.desc, l.batch, "78.5", "لم يُكتشف", "مطابق"]) },
      text: "حُللت العينات المسحوبة من التشغيلات المذكورة وفق المواصفة الخليجية للعطور ومستحضرات التجميل، ووُجدت مطابقة." })],
    ["05 بوليصة الشحن الجوي.pdf", airWaybill(S19)],
    ["06 خطاب طلب الإفراج (وزارة الصحة).pdf", russiaPaper({ title: "خطاب طلب إفراج", subtitle: "Release request letter (Ministry of Health)", number: S19.relreq.number, date: S19.relreq.date, body: "شركة نور التجارية، إلى وزارة الصحة، إدارة تسجيل ومراقبة المستحضرات",
      text: `نطلب الإفراج عن شحنة العطور الواردة جواً بموجب البوليصة ${S19.awb} والفاتورة ${S19.invoiceNo}، من إنتاج ${S19.producer.ar}، التشغيلتان DO-2610-A وDO-2610-M.` })],
    ["07 إذن التسليم.pdf", deliveryOrder(S19, { number: "KACS-DO-26-31157", agent: AIR_AGENT, ref: S19.awb })],
  ] },
];

module.exports = { SUPPLIER, IMPORTER, AIR_AGENT, consignmentNote, airWaybill, certificate, russiaPaper, airDeliveryOrder: deliveryOrder, S17, S18, S19 };
if (require.main === module) {
  const OUT = path.resolve(process.argv[2] ?? "Sila-run-pack-Nour-17-19");
  writePack({ out: OUT, readme: README, shipments }).then((zip) => console.log(zip)).catch((e) => { console.error(e.message ?? e); process.exit(1); });
}
