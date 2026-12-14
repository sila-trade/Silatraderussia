// The demo accounts' pack: three imports into Russia (five in the user account's set, 4 and 5 below) by ООО «Горизонт Трейд», the importer every demo account opens
// as (broker and user, each in a demo of its own), with the demo's own parties, so each file can be run end to end from
// every seat the account has: the supplier, the shipping line, its agent, the forwarder, the bank, the customs
// representative ООО «ВЭД Партнер» and the Балтийский customs post.
//  1 LED panel lights from Ningbo Everbright Lighting by sea to Saint Petersburg, CIF, open account, a sea waybill;
//    the line's agent, Нева Шиппинг, issues the delivery order;
//  2 polyethylene made in the UAE, sold by Jebel Ali Distribution FZE, by sea to Saint Petersburg, CIF, a letter of credit
//    from АКБ «Северный капитал», a paper bill of lading from Pearl Eurasia Line; a certificate of origin from the Dubai
//    chamber: Uzbekistan's high-density polyethylene is under an anti-dumping duty, so the same goods of another origin
//    confirm theirs (catalog.ts O-COO-AD); the EAEU–UAE schedule lowers no duty on these codes;
//  3 LED bulbs from Ningbo Everbright Lighting, FOB Ningbo, paid in advance, booked by the importer's forwarder
//    Северный путь Логистик on its own house bill; the forwarder issues the delivery order.
// Nothing is planted: each set is consistent, so every check passes and each run goes through to release.
// Everything in them is made up; the companies and people are the demo's own.
//   PACK_DAY=2026-12-01 node scripts/packs/demo-3.cjs <out dir>
const path = require("path");
const { num, ruNum, container, sum, ruDay, enDay, writePack, fresh } = require("./kit.cjs");
const P = require("./ru-01-05.cjs");

// the demo's importer and its bank, in place of the base pack's (its builders read these two objects)
Object.assign(P.IMP, { name: "ООО «Горизонт Трейд»", en: "Gorizont Trade LLC", addr: ["ул. Профсоюзная, д. 56, офис 412", "Москва, Россия"], inn: "7714052367", ogrn: "1187746512348", color: "#1f5f8b", bank: "АО АКБ «Северный капитал»", bic: "SEVKRUMM" });
Object.assign(P.ISSUING, { name: "Severny Kapital Bank JSC", ru: "АО АКБ «Северный капитал»", addr: ["Novinsky bulvar, 8", "Moscow, Russia"], color: "#123f7a", bic: "SEVKRUMM", email: "s.romanova@sevkapbank.ru" });
const { IMP, ISSUING, D, pty, money, total, proforma, invoice, packingList, seaDoc, freightInvoice, contract, cert, bankDemand, transfer, credit, cmr, draft, pk } = P;
const BROKER = "ООО «ВЭД Партнер»";
const SIGNER = { name: "Е. С. Соколова", role: "Генеральный директор · General Director" };

/** A spec with some of its fields replaced: the base pack's importer signs, numbers and places, made the demo's. */
const as = (spec, over) => ({ ...spec, ...over });
const contractNo = (f) => `ГТ-${f.supplierCode}/26-${f.n}`;
/** The importer's own papers, as the demo's importer signs them. */
const ownContract = (f) => { const c = contract(f); return as(c, { meta: [["No. / №", contractNo(f)], ...c.meta.slice(1)], signer: SIGNER, place: "Moscow · Москва" }); };
const ownInvoice = (f, o) => { const v = invoice(f, o); return as(v, { meta2: [["Contract / Контракт №", contractNo(f)], ...v.meta2.slice(1)] }); };
const ownCert = (f, o) => as(cert(f, o), {});
// (one certificate for the lamps' regulations: the platform's rows for 9405 and 8539 52 ask a certificate under 004/2011,
// 020/2011 and 048/2019; 037/2016's declaration may be replaced by certification, as the applicant chooses)
// (as the sender enters them on the certificate's form: one certificate stands for 037/2016's declaration, its п. 25)
const REGS_SAID = "ТР ТС 004/2011, ТР ТС 020/2011, ТР ЕАЭС 037/2016, ТР ЕАЭС 048/2019";
const REGS = "ТР ТС 004/2011 «О безопасности низковольтного оборудования»; ТР ТС 020/2011 «Электромагнитная совместимость технических средств»; ТР ЕАЭС 037/2016 «Об ограничении применения опасных веществ в изделиях электротехники и радиоэлектроники»; ТР ЕАЭС 048/2019 «О требованиях к энергетической эффективности энергопотребляющих устройств»";

// ------------------------------------------------------------------ the parties

const NINGBO = { name: "Ningbo Everbright Lighting Co., Ltd.", addr: ["No. 88 Mingzhou Road, Beilun District", "Ningbo, Zhejiang, China"], email: "export@everbright-light.cn", color: "#1d5c8a", bank: "Bank of China, Ningbo Branch", swift: "BKCHCNBJ92A", account: "3578 5812 0461 9902" };
const JEBEL = { name: "Jebel Ali Distribution FZE", addr: ["Plot S30215, Jebel Ali Free Zone South", "Dubai, United Arab Emirates"], email: "shipping@jadist.ae", color: "#7a4a12", bank: "Emirates NBD Bank PJSC, Jebel Ali Branch", swift: "EBILAEAD", account: "AE69 0260 0010 1512 3456 701" };
const PEARL = { name: "Pearl Eurasia Line", addr: ["Port Rashid, Building 4", "Dubai, United Arab Emirates"], color: "#17496b", email: "ebl@pearleurasia.ae" };
const NEVA = { name: "ООО «Нева Шиппинг Эйдженси»", en: "Nevsky Shipping Agency LLC", addr: ["Межевой канал, д. 5, Санкт-Петербург, Россия"], color: "#24506b", email: "do@nevsky-agency.ru" };
const SEVPUT = { name: "Severny Put Logistics LLC", ru: "ООО «Северный путь Логистик»", addr: ["Ligovsky pr., 50, lit. E", "Saint Petersburg, Russia"], color: "#2b5d5d", email: "air@sevput-logistics.ru" };

// ------------------------------------------------------------------ the three shipments

const S1 = {
  key: "1-svetilniki-more-cif-otkrytyi-schet", title: "1. Светодиодные светильники морем в Санкт-Петербург, CIF, открытый счет, морская накладная", goods: "светодиодные светильники",
  supplier: NINGBO, supplierCode: "NEL", n: "01", signer: "Chen Wei", carrier: PEARL,
  insurer: { name: "Zhejiang Haitong Marine Insurance Co., Ltd.", addr: ["No. 66 Zhongshan East Road", "Ningbo, Zhejiang, China"], color: "#1f4f7a" },
  incoterm: "CIF", place: "Saint Petersburg", currency: "USD", pol: "Ningbo (CNNGB)", pod: "Saint Petersburg (RULED)",
  vessel: "PEARL HORIZON", voyage: "2647W", containers: [container("PELU", "264711")], seals: ["PL4471182"], bl: fresh("PELNGB26047118"),
  proformaNo: fresh("NEL-PI-26-0611"), invoiceNo: fresh("NEL-INV-26-0611"), plNo: fresh("NEL-PL-26-0611"), insNo: fresh("ZHM-CC-26-061104"), doNo: fresh("НШ-ДО-26-0611"), certNo: "CN.АБ12.В.06114/26",
  marks: "GORIZONT / SPB / NEL-0611 / 1-150",
  lines: [{ desc: "LED panel lights 600 x 600 mm, 40 W, 4000 K", ru: "светильники светодиодные потолочные 600 × 600 мм, 40 Вт", hs: "9405420039", unit: "pcs", qty: 1500, price: 31.2, packages: 150, net: 3300, gross: 3750, origin: "CN" }],
  dates: { pi: D(-20), inv: D(-12), ins: D(-12), bl: D(-11), eta: D(0), do: D(0) },
};
S1.payment = "Open account: 100 % within 60 days of the date of the bill of lading, by bank transfer to the seller's account.";

const S2 = {
  key: "2-polietilen-more-akkreditiv-konosament", title: "2. Полиэтилен из ОАЭ морем в Санкт-Петербург, CIF, аккредитив, бумажный коносамент", goods: "полиэтилен в первичных формах",
  supplier: JEBEL, supplierCode: "JAD", n: "02", signer: "Rashid Khan", carrier: PEARL, originName: "United Arab Emirates", producer: { name: "Ruwais Polymers LLC", addr: ["Ruwais Industrial Area", "Abu Dhabi, United Arab Emirates"] },
  insurer: { name: "Gulf Marine Underwriters P.J.S.C.", addr: ["Sheikh Zayed Road, Tower 2", "Dubai, United Arab Emirates"], color: "#1f4f7a" },
  incoterm: "CIF", place: "Saint Petersburg", currency: "USD", pol: "Jebel Ali (AEJEA)", pod: "Saint Petersburg (RULED)",
  vessel: "PEARL MERIDIAN", voyage: "2652N", containers: [container("PELU", "265210"), container("PELU", "265226")], seals: ["PL5521001", "PL5521002"], bl: fresh("PELJEA26052210"),
  proformaNo: fresh("JAD-PI-26-0522"), invoiceNo: fresh("JAD-INV-26-0522"), plNo: fresh("JAD-PL-26-0522"), insNo: fresh("GMU-MC-26-052219"), lc: fresh("SKB-ILC-26-001842"), doNo: fresh("НШ-ДО-26-0522"),
  marks: "GORIZONT / SPB / JAD-0522 / 1-1980",
  lines: [
    { desc: "Linear low density polyethylene (LLDPE), film grade, MFI 1.0, in 25 kg bags", ru: "полиэтилен линейный низкой плотности, пленочная марка, в мешках по 25 кг", hs: "3901101000", unit: "kg", qty: 24750, price: 1.15, packages: 990, net: 24750, gross: 24950, origin: "AE" },
    { desc: "High density polyethylene (HDPE), blow moulding grade, in 25 kg bags", ru: "полиэтилен высокой плотности, выдувная марка, в мешках по 25 кг", hs: "3901209009", unit: "kg", qty: 24750, price: 1.21, packages: 990, net: 24750, gross: 24950, origin: "AE" },
  ],
  dates: { pi: D(-30), lc: D(-25), inv: D(-14), ins: D(-14), coo: D(-14), bl: D(-13), eta: D(0), do: D(0) },
};
S2.cooNo = "DC-COO-26-0522187";
S2.lcAmount = Math.ceil((total(S2) * 1.05) / 100) * 100;
S2.payment = `Irrevocable documentary credit to be opened by ${ISSUING.name}, available by payment at sight against the documents it calls for.`;
S2.from = S2.pol; S2.to = S2.pod;

const S3 = {
  key: "3-lampy-more-fob-ekspeditor-predoplata", title: "3. Светодиодные лампы морем, FOB Нинбо, экспедитор с домовым коносаментом, предоплата", goods: "светодиодные лампы",
  supplier: NINGBO, supplierCode: "NEL", n: "03", signer: "Chen Wei", carrier: SEVPUT, forwarder: SEVPUT,
  incoterm: "FOB", place: "Ningbo", currency: "USD", pol: "Ningbo (CNNGB)", pod: "Saint Petersburg (RULED)",
  vessel: "PEARL HORIZON", voyage: "2651W", containers: [container("SPLU", "265130")], seals: ["SP2651301"], bl: fresh("SPL-HBL-26-0651"), freight: 2850,
  proformaNo: fresh("NEL-PI-26-0651"), invoiceNo: fresh("NEL-INV-26-0651"), plNo: fresh("NEL-PL-26-0651"), doNo: fresh("СПЛ-ДО-26-0651"), certNo: "CN.АБ12.В.06512/26",
  marks: "GORIZONT / SPB / NEL-0651 / 1-200",
  lines: [{ desc: "LED bulbs E27, 12 W, 3000 K", ru: "лампы светодиодные E27, 12 Вт", hs: "8539520001", unit: "pcs", qty: 24000, price: 0.95, packages: 200, net: 2640, gross: 3100, origin: "CN" }],
  dates: { pi: D(-24), pay: D(-21), inv: D(-12), bl: D(-11), fi: D(-10), eta: D(0), do: D(0) },
};
S3.payment = "Advance payment: 100 % of the proforma invoice before shipment, by bank transfer to the seller's account.";
S2.demandRef = "SKB-PD-26-0522";
S3.payRef = "SKB-MT103-26-06513";

// The user account's two more (the owner, 12 December: a set of five), each paid by a documentary collection through the
// importer's bank (URC 522), with suppliers the account already has:
//  4 dried apricots from Toros Gıda by road from Mersin through Verkhny Lars, CPT Moscow, documents against payment: the
//    phytosanitary certificate, and the certificate of origin Decree 778 asks of the fruit it bars by origin alone;
//  5 passenger car tyres from Siam Tyre Industry by sea to Saint Petersburg on Pearl Eurasia Line, CIF, documents
//    against acceptance of a draft at 60 days after sight; the certificate of conformity to ТР ТС 018/2011.
// (Toros and Siam act through the links Sila e-mails them: the sheets name them as new suppliers at these addresses,
// which no company in the demo world holds, so the order arrives with its secure link)
const TOROS = { link: "sales@toros-gida.example", name: "Toros Gıda Sanayi A.Ş.", addr: ["Mersin-Tarsus Organize Sanayi Bölgesi, 4. Cadde No: 22", "Mersin, Türkiye"], email: "export@torosgida.example", color: "#8a3b12", bank: "Türkiye Garanti Bankası A.Ş., Mersin Branch", swift: "TGBATRIS", account: "TR35 0006 2000 4410 0006 2987 15" };
const SIAM = { link: "export@siam-tyre.example", name: "Siam Tyre Industry Co.", addr: ["99/9 Moo 4, Bangpoo Industrial Estate", "Samut Prakan, Thailand"], email: "somchai@siamtyre.example", color: "#1f3f6b", bank: "Kasikornbank PCL, Samut Prakan Branch", swift: "KASITHBK", account: "081-1-55320-4" };
const AKDENIZ = { name: "Akdeniz Kara Taşımacılık Ltd. Şti.", addr: ["Yenitaşkent Mah. 6. Sokak No: 11", "Mersin, Türkiye"], email: "trucks@akdenizkara.example", color: "#5b4a1f" };

const S4 = {
  key: "4-kuraga-avto-inkasso-dp", title: "4. Курага из Турции автотранспортом в Москву, CPT, документы против платежа", goods: "курага",
  supplier: TOROS, supplierCode: "TGS", n: "04", signer: "Mehmet Demir", carrier: AKDENIZ,
  incoterm: "CPT", place: "Moscow", currency: "USD", from: "Mersin, Türkiye", to: "Moscow, Russia", border: "Verkhny Lars road crossing",
  cmr: fresh("TR-CMR-26-61204"), truck: "33 AKD 612 / 33 AKR 409", proformaNo: fresh("TGS-PI-26-0612"), invoiceNo: fresh("TGS-INV-26-0612"), plNo: fresh("TGS-PL-26-0612"),
  phytoNo: fresh("TR-PHY-33-2026-018841"), cooNo: fresh("MTSO-26-C-0612"), marks: "GORIZONT / MOW / TGS-0612 / 1-3600",
  lines: [{ desc: "Dried apricots, whole, pitted, sulphured, 5 kg cartons", ru: "абрикосы сушеные (курага) без косточки", hs: "0813100000", unit: "kg", qty: 18000, price: 3.6, packages: 3600, net: 18000, gross: 19080, origin: "TR" }],
  dates: { pi: D(-20), inv: D(-6), phyto: D(-5), coo: D(-5), cmr: D(-4), eta: D(0) },
};
S4.originName = "Turkish";
S4.payment = `Documentary collection, documents against payment (D/P), through the buyer's bank: ${ISSUING.name}.`;
S4.demandRef = fresh("SKB-COL-26-0612");

const S5 = {
  key: "5-shiny-more-inkasso-da", title: "5. Легковые шины из Таиланда морем в Санкт-Петербург, CIF, документы против акцепта", goods: "легковые шины",
  supplier: SIAM, supplierCode: "STI", n: "05", signer: "Somchai Prasert", carrier: PEARL,
  insurer: { name: "Chao Phraya Marine Insurance PCL", addr: ["1126 New Petchburi Road", "Bangkok, Thailand"], color: "#1f4f7a" },
  incoterm: "CIF", place: "Saint Petersburg", currency: "USD", pol: "Laem Chabang (THLCH)", pod: "Saint Petersburg (RULED)",
  vessel: "PEARL MERIDIAN", voyage: "2655N", containers: [container("PELU", "265512"), container("PELU", "265528")], seals: ["PL5571201", "PL5571202"], bl: fresh("PELLCH26055712"),
  proformaNo: fresh("STI-PI-26-0712"), invoiceNo: fresh("STI-INV-26-0712"), plNo: fresh("STI-PL-26-0712"), insNo: fresh("CPM-MC-26-071208"), draft: fresh("STI-BE-26-0712"), doNo: fresh("НШ-ДО-26-0712"), certNo: "TH.АЖ58.В.03117/26",
  marks: "GORIZONT / SPB / STI-0712 / 1-2400",
  lines: [
    { desc: "New pneumatic radial tyres for passenger cars, 205/55 R16 91V, tubeless", ru: "шины пневматические резиновые новые для легковых автомобилей 205/55 R16", hs: "4011100003", unit: "pcs", qty: 1200, price: 38.5, packages: 1200, net: 10680, gross: 10680, origin: "TH" },
    { desc: "New pneumatic radial tyres for passenger cars, 195/65 R15 91H, tubeless", ru: "шины пневматические резиновые новые для легковых автомобилей 195/65 R15", hs: "4011100003", unit: "pcs", qty: 1200, price: 33.2, packages: 1200, net: 9600, gross: 9600, origin: "TH" },
  ],
  dates: { pi: D(-26), inv: D(-14), ins: D(-13), bl: D(-12), eta: D(0), do: D(0) },
};
S5.originName = "Thai";
S5.payment = `Documentary collection, documents against acceptance (D/A) of a draft at 60 days after sight, through the buyer's bank: ${ISSUING.name}.`;
S5.demandRef = fresh("SKB-COL-26-0712");

// The broker account's set (PACK_SET=broker, the owner, 1 December): the same three shipments under numbers of their
// own, its documents never the user account's (Sila flags one document on two shipments): every number, container
// (its check digit made again), seal, certificate, the credit and the payment references.
const BROKER_SET = (process.env.PACK_SET ?? "user") === "broker";
if (BROKER_SET) {
  const swap = (v, pairs) => pairs.reduce((t, [a, b]) => t.split(a).join(b), v);
  const renumber = (f, pairs) => { for (const k of Object.keys(f)) { const v = f[k]; if (typeof v === "string") f[k] = swap(v, pairs); else if (Array.isArray(v) && v.every((x) => typeof x === "string")) f[k] = v.map((x) => swap(x, pairs)); } };
  renumber(S1, [["06114", "07114"], ["0611", "0711"], ["PELNGB26047118", "PELNGB26057118"], ["PL4471182", "PL4471282"]]);
  Object.assign(S1, { n: "11", containers: [container("PELU", "274711")] });
  renumber(S2, [["052219", "062219"], ["0522", "0622"], ["PELJEA26052210", "PELJEA26062210"], ["PL5521", "PL5621"], ["SKB-ILC-26-001842", "SKB-ILC-26-001907"]]);
  Object.assign(S2, { n: "12", containers: [container("PELU", "275210"), container("PELU", "275226")] });
  renumber(S3, [["06513", "07513"], ["06512", "07512"], ["0651", "0751"], ["SP2651301", "SP2751301"]]);
  Object.assign(S3, { n: "13", containers: [container("SPLU", "275130")] });
}

// ------------------------------------------------------------------ the documents the base pack has no builder for

function insuranceOf(f) {
  return { issuer: { name: f.insurer.name, lines: f.insurer.addr, color: f.insurer.color }, title: "Marine Cargo Insurance Certificate",
    meta: [["No.", f.insNo], ["Issued", enDay(f.dates.ins)], ["Sum insured", money(f, Math.round(total(f) * 1.1 * 100) / 100)], ["Cover", "Institute Cargo Clauses (A)"]],
    parties: [{ label: "Assured", lines: [f.supplier.name] }, { label: "Claims payable to", lines: [`${IMP.en}, or order`] }],
    blocks: [{ text: `${f.lines.map((l) => l.desc).join("; ")}, ${num(sum(f.lines, "packages"), 0)} packages, per ${f.vessel} / ${f.voyage}, ${f.pol} to ${f.pod}, warehouse to warehouse. Invoice ${f.invoiceNo}, 110 % of the CIF value.` }],
    signer: { name: "Marine Cargo Department", role: f.insurer.name }, place: f.insurer.addr.at(-1), date: f.dates.ins, stamp: { text: `${f.insurer.name.toUpperCase()} · INSURED` } };
}
/** The delivery order: by the line's agent at the port, or by a forwarder in Russia for its own house bill. */
function deliveryOrderOf(f, by) {
  return { issuer: { name: by.en ?? by.name, nameRu: by.ru ?? by.name, lines: [], linesRu: by.addr, color: by.color }, title: "Delivery Order", titleRu: "Деливери-ордер",
    meta: [["No. / №", f.doNo], ["Date / Дата", `${enDay(f.dates.do)} · ${ruDay(f.dates.do)}`], ["Vessel / Судно", `${f.vessel} / ${f.voyage}`], ["Against / Основание", f.bl]],
    parties: [{ label: "To the terminal / Терминалу", lines: ["Petersburg Container Terminal JSC (АО «Петербургский контейнерный терминал»)", "Saint Petersburg"] }, { label: "Deliver to / Выдать", lines: pty(IMP) }],
    table: { cols: [["Container / seal"], ["Packages", "r"], ["Gross, kg", "r"]], rows: f.containers.map((c, i) => [`${c} / ${f.seals[i]}`, num(Math.round(sum(f.lines, "packages") / f.containers.length), 0), num(Math.round(sum(f.lines, "gross") / f.containers.length), 0)]) },
    blocks: [{ text: `Release the goods above to the consignee named, the charges settled, once customs has released them. · Выдать указанный груз грузополучателю, сборы оплачены, после выпуска товаров таможней.` }],
    signer: { name: "Отдел выдачи документов", role: by.ru ?? by.name }, place: "Saint Petersburg · Санкт-Петербург", date: f.dates.do, stamp: { text: (by.ru ?? by.name).toUpperCase() } };
}

/** The credit by sea: its ports, and the documents a sea shipment presents (the base pack's is by rail). */
function seaCredit(f) {
  const c = credit(f);
  const rows = c.table.rows.flatMap((r) => r[0].startsWith("44A") ? [["44E Port of loading", f.pol]] : r[0].startsWith("44B") ? [["44F Port of discharge", f.pod]]
    : r[0].startsWith("46A") ? [["46A Documents required", `Signed commercial invoice in 3 originals stating the credit number; packing list in 3 originals; insurance certificate for 110 % of the CIF value, blank endorsed; full set of clean on board bills of lading made out to the order of ${ISSUING.name}, notify the applicant, marked freight prepaid`]]
    : [r]);
  return { ...c, table: { ...c.table, rows } };
}

const docs1 = [
  ["01 Proforma invoice.pdf", proforma(S1)],
  ["02 Commercial invoice.pdf", ownInvoice(S1)],
  ["03 Packing list.pdf", packingList(S1)],
  ["04 Insurance certificate.pdf", insuranceOf(S1)],
  ["05 Sea waybill.pdf", seaDoc(S1, { kind: "Sea Waybill", consignee: pty(IMP), containers: S1.containers, seals: S1.seals })],
  ["06 Внешнеторговый контракт.pdf", ownContract(S1)],
  ["07 Сертификат соответствия.pdf", ownCert(S1, { no: S1.certNo, reg: REGS })],
  ["08 Деливери-ордер (Нева Шиппинг).pdf", deliveryOrderOf(S1, NEVA)],
];
/** The chamber's certificate of origin, non-preferential, naming the producer (Решение Совета ЕЭК № 49, п. 35). */
const originCert = (f) => ({ issuer: { name: "Dubai Chambers", lines: ["Baniyas Road, Deira", "Dubai, United Arab Emirates"], color: "#6b1f2a" },
  title: "Certificate of Origin", subtitle: "Non-preferential",
  meta: [["Reference No.", f.cooNo], ["Issued", enDay(f.dates.coo)], ["Country of origin", f.originName], ["Importing country", "Russian Federation"]],
  parties: [{ label: "1. Exporter", lines: [f.supplier.name, ...f.supplier.addr] }, { label: "2. Consignee", lines: pty(IMP) }, { label: "3. Producer", lines: [f.producer.name, ...f.producer.addr] }],
  table: { cols: [["Marks"], ["Description"], ["HS code"], ["Quantity", "r"], ["Invoice"]], rows: f.lines.map((l) => [f.marks, l.desc, l.hs.slice(0, 6), `${num(l.qty, 0)} kg`, `${f.invoiceNo}, ${enDay(f.dates.inv)}`]) },
  cert: "The undersigned authority certifies that the goods described above originate in the country shown.",
  signer: { name: "Certification officer", role: "Dubai Chambers" }, place: "Dubai", date: f.dates.coo, stamp: { text: "DUBAI CHAMBERS · CERTIFIED", color: "#6b1f2a" } });
const docs2 = [
  ["01 Proforma invoice.pdf", proforma(S2)],
  ["02 Аккредитив (банк).pdf", seaCredit(S2)],
  ["03 Commercial invoice.pdf", ownInvoice(S2, { credit: S2.lc })],
  ["04 Packing list.pdf", packingList(S2)],
  ["05 Insurance certificate.pdf", insuranceOf(S2)],
  ["06 Certificate of origin (Dubai Chambers).pdf", originCert(S2)],
  ["07 Bill of lading (Pearl Eurasia Line).pdf", seaDoc(S2, { kind: "Bill of Lading", consignee: [`To the order of ${ISSUING.name}`], containers: S2.containers, seals: S2.seals })],
  ["08 Требование об оплате (банк).pdf", bankDemand(S2, { ref: S2.lc, own: S2.demandRef, docs: [["Insurance certificate / Страховой сертификат", S2.insNo], ["Certificate of origin / Сертификат о происхождении", S2.cooNo], ["Bill of lading, 3/3 originals / Коносамент, 3/3 оригинала", S2.bl]] })],
  ["09 Внешнеторговый контракт.pdf", ownContract(S2)],
  ["10 Деливери-ордер (Нева Шиппинг).pdf", deliveryOrderOf(S2, NEVA)],
];
/** The Turkish ministry's phytosanitary certificate for the apricots (IPPC model). */
const phytoTR = (f) => ({ issuer: { name: "Republic of Türkiye, Ministry of Agriculture and Forestry", lines: ["Mersin Provincial Directorate", "Mersin, Türkiye"], color: "#2e6b1f" },
  title: "Phytosanitary Certificate", meta: [["No.", f.phytoNo], ["Date", enDay(f.dates.phyto)], ["Place of origin", "Malatya, Türkiye"], ["Means of conveyance", `Road, ${f.truck}`]],
  parties: [{ label: "Exporter", lines: [f.supplier.name, ...f.supplier.addr] }, { label: "Consignee", lines: pty(IMP) }],
  table: { cols: [["Description"], ["Botanical name"], ["Packages", "r"], ["Quantity, kg", "r"]], rows: f.lines.map((l) => [l.desc, "Prunus armeniaca L.", num(l.packages, 0), num(l.qty, 0)]) },
  cert: "This is to certify that the plants or plant products described herein have been inspected and are considered free from the quarantine pests specified by the importing contracting party.",
  signer: { name: "Ayşe Yıldız", role: "Authorised officer" }, place: "Mersin", date: f.dates.phyto, stamp: { text: "TARIM VE ORMAN BAKANLIĞI · MERSİN", color: "#2e6b1f" } });
/** The chamber's certificate of origin, non-preferential (Decree 778: the fruit's origin shown to be none it bars). */
const chamberOrigin = (f) => ({ issuer: { name: "Mersin Chamber of Commerce and Industry", lines: ["Uray Caddesi No: 2", "Mersin, Türkiye"], color: "#6b1f2a" },
  title: "Certificate of Origin", subtitle: "Non-preferential",
  meta: [["Reference No.", f.cooNo], ["Issued", enDay(f.dates.coo)], ["Country of origin", "Türkiye"], ["Importing country", "Russian Federation"]],
  parties: [{ label: "1. Exporter", lines: [f.supplier.name, ...f.supplier.addr] }, { label: "2. Consignee", lines: pty(IMP) }, { label: "3. Transport", lines: [`Road, ${f.truck}, via ${f.border}`] }],
  table: { cols: [["Marks"], ["Description"], ["HS code"], ["Quantity", "r"], ["Invoice"]], rows: f.lines.map((l) => [f.marks, l.desc, l.hs.slice(0, 6), `${num(l.qty, 0)} kg`, `${f.invoiceNo}, ${enDay(f.dates.inv)}`]) },
  cert: "The undersigned authority certifies that the goods described above originate in the country shown.",
  signer: { name: "Certification officer", role: "Mersin Chamber of Commerce and Industry" }, place: "Mersin", date: f.dates.coo, stamp: { text: "MERSİN TSO · CERTIFIED", color: "#6b1f2a" } });

const docs3 = [
  ["01 Proforma invoice.pdf", proforma(S3)],
  ["02 Платежное поручение (SWIFT MT103).pdf", as(transfer(S3), { meta: [["Reference", S3.payRef], ...transfer(S3).meta.slice(1)], place: "Moscow", stamp: { text: "SEVERNY KAPITAL BANK · EXECUTED" } })],
  ["03 Commercial invoice.pdf", ownInvoice(S3)],
  ["04 Packing list.pdf", packingList(S3)],
  ["05 House bill of lading (Северный путь Логистик).pdf", as(seaDoc(S3, { kind: "House Bill of Lading", consignee: pty(IMP), containers: S3.containers, seals: S3.seals }), { signer: { name: "As carrier", role: SEVPUT.name }, place: "Ningbo" })],
  ["06 Freight invoice (Северный путь Логистик).pdf", freightInvoice(S3, SEVPUT, S3.freight, S3.bl, `house bill of lading ${S3.bl}`)],
  ["07 Внешнеторговый контракт.pdf", ownContract(S3)],
  ["08 Сертификат соответствия.pdf", ownCert(S3, { no: S3.certNo, reg: REGS })],
  ["09 Деливери-ордер (Северный путь Логистик).pdf", deliveryOrderOf(S3, SEVPUT)],
];

const docs4 = [
  ["01 Proforma invoice.pdf", proforma(S4)],
  ["02 Commercial invoice.pdf", ownInvoice(S4)],
  ["03 Packing list.pdf", packingList(S4)],
  ["04 Phytosanitary certificate.pdf", phytoTR(S4)],
  ["05 Certificate of origin (Mersin Chamber).pdf", chamberOrigin(S4)],
  ["06 CMR.pdf", as(cmr(S4, sum(S4.lines, "packages")), { place: "Mersin", signer: { name: "Driver: Hasan Çelik", role: AKDENIZ.name }, stamp: { text: "AKDENIZ KARA TAŞIMACILIK · CMR" } })],
  ["07 Требование об оплате (банк).pdf", bankDemand(S4, { ref: S4.demandRef, docs: [["Phytosanitary certificate / Фитосанитарный сертификат", S4.phytoNo], ["Certificate of origin / Сертификат о происхождении", S4.cooNo], ["CMR / Накладная CMR", S4.cmr]] })],
  ["08 Внешнеторговый контракт.pdf", ownContract(S4)],
];
const docs5 = [
  ["01 Proforma invoice.pdf", proforma(S5)],
  ["02 Commercial invoice.pdf", ownInvoice(S5)],
  ["03 Packing list.pdf", packingList(S5)],
  ["04 Insurance certificate.pdf", insuranceOf(S5)],
  ["05 Bill of lading (Pearl Eurasia Line).pdf", seaDoc(S5, { kind: "Bill of Lading", consignee: ["To order of the shipper", "(endorsed in blank)"], containers: S5.containers, seals: S5.seals })],
  ["06 Bill of exchange.pdf", as(draft(S5), { place: "Samut Prakan" })],
  ["07 Требование об акцепте (банк).pdf", bankDemand(S5, { ref: S5.demandRef, accept: true, tenor: "60 days after sight", docs: [["Insurance certificate / Страховой сертификат", S5.insNo], ["Bill of lading, 3/3 originals / Коносамент, 3/3 оригинала", S5.bl], ["Bill of exchange / Тратта", S5.draft]] })],
  ["08 Внешнеторговый контракт.pdf", ownContract(S5)],
  ["09 Сертификат соответствия.pdf", ownCert(S5, { no: S5.certNo, reg: "ТР ТС 018/2011 «О безопасности колесных транспортных средств»" })],
  ["10 Деливери-ордер (Нева Шиппинг).pdf", deliveryOrderOf(S5, NEVA)],
];

// ------------------------------------------------------------------ the select sheets

const importerAs = `Новая поставка, от имени ${IMP.name}`;
const UNIT = { pcs: "шт.", kg: "кг" }, LAND = { CN: "Китай", AE: "ОАЭ", TR: "Турция", TH: "Таиланд" };
const lineRows = (f) => f.lines.map((l) => [`Строка: ${l.ru}`, `${l.hs}, ${ruNum(l.qty, 0)} ${UNIT[l.unit]} × ${f.currency} ${ruNum(l.price)}, ${pk(l.packages)}, нетто ${ruNum(l.net, 0)} кг, брутто ${ruNum(l.gross, 0)} кг, происхождение ${LAND[l.origin]}`]);
const deal = (f, { sup, pay, books, doc, more = [], how = "Море", at = "Большой порт Санкт-Петербург" }) => [
  f.supplier.link ? ["Поставщик", "Кто ваш поставщик?", `«Новый поставщик»: ${f.supplier.name}, ${f.supplier.link}, страна ${sup}, происхождение товаров ${sup}`]
    : ["Поставщик", "Кто ваш поставщик?", `${f.supplier.name} (по вашим прежним поставкам), ${sup}`],
  ...f.lines.filter((l, i, a) => a.findIndex((x) => x.hs === l.hs) === i).map((l, i) => ["Товары", i ? "Добавить еще товары" : "Найти товары", `${l.hs} (${l.ru})`]),
  ["Товары", "Приблизительная стоимость", `${f.currency} ${ruNum(total(f), 0)}`],
  ["Сделка", "Как перевозятся товары?", how],
  ["Сделка", "Условия поставки", `${f.incoterm} (${books})`],
  ["Сделка", "Как вы рассчитываетесь?", pay],
  // (asked where the importer's bank pays: under a credit, or a collection against payment)
  ...(/Аккредитив|Против платежа/.test(pay) ? [["Сделка", "Финансирует ли поставку ваш банк?", "Без финансирования"]] : []),
  ...(doc ? [["Сделка", "Какой транспортный документ?", doc]] : []),
  ...more,
  ["Транспорт", "Место прибытия", at],
  ["Таможенный представитель", "Кто организует таможенное оформление?", `${BROKER} (ваш таможенный представитель)`],
  ["Таможенный представитель", "Когда поступают документы", "Пересылать автоматически"],
];
const after = "После прибытия товаров: таможенный представитель подписывает декларацию из проекта декларации и отмечает ее подачу с регистрационным номером ДТ; импортер отмечает выпуск, когда таможня его произведет.";

const shipments = [
  { key: S1.key, docs: docs1, select: { title: S1.title, sub: `${S1.supplier.name} → ${IMP.name}. ${pk(sum(S1.lines, "packages"))}, ${S1.currency} ${ruNum(total(S1))}, ${S1.vessel} / ${S1.voyage}, контейнер ${S1.containers[0]}.`, sections: [
    { heading: importerAs, rows: deal(S1, { sup: "Китай", pay: "Открытый счет", books: "Перевозку бронирует поставщик", doc: "Морская накладная" }) },
    { heading: "Что Sila спросит позже", rows: [...lineRows(S1), ["Морская накладная", `${S1.bl}, отгрузка ${ruDay(S1.dates.bl)}, прибытие ${ruDay(S1.dates.eta)}, контейнер ${S1.containers[0]} / ${S1.seals[0]}`], ["Морской агент (в форме морской накладной)", "Нева Шиппинг"], ["Сертификат соответствия", `ЕАЭС RU С-${S1.certNo}`], ["Технические регламенты (в сертификате)", REGS_SAID]] },
    { heading: "Кто загружает какой файл", rows: [[S1.supplier.name, "01 проформа-инвойс (после принятия заказа), 02 инвойс, 03 упаковочный лист, 04 страховой сертификат, 05 морская накладная (кто направит: «Или загрузите сами»)"], [IMP.name, "06 контракт, 07 сертификат соответствия"], [NEVA.name, "08 деливери-ордер, после прибытия"], [BROKER, "принимает поставку, подписывает и подает декларацию"], ["Балтийский таможенный пост", "видит досье до прибытия"]] },
    { heading: "Что Sila должна выявить", rows: [["Перекрестные проверки", "Все пройдены: суммы, места и вес, номер контейнера (с контрольной цифрой), грузополучатель, условия поставки и происхождение совпадают"], ["Порядок", after]] },
  ] } },
  { key: S2.key, docs: docs2, select: { title: S2.title, sub: `${S2.supplier.name} → ${IMP.name}. Полиэтилен производства ОАЭ (${S2.producer.name}). ${pk(sum(S2.lines, "packages"))}, ${S2.currency} ${ruNum(total(S2))}, аккредитив ${S2.lc} на ${S2.currency} ${ruNum(S2.lcAmount)}.`, sections: [
    { heading: importerAs, rows: deal(S2, { sup: "ОАЭ", pay: "Аккредитив", books: "Перевозку бронирует поставщик", doc: "Бумажный коносамент" }) },
    { heading: "Что Sila спросит позже", rows: [["Банк-эмитент", `${ISSUING.ru} (${ISSUING.email})`], ...lineRows(S2), ["Аккредитив (выпускает банк)", `${S2.lc}, ${S2.currency} ${ruNum(S2.lcAmount)}, по проформе ${S2.proformaNo}`], ["Сертификат о происхождении", `${S2.cooNo}, Dubai Chambers, ${ruDay(S2.dates.coo)}; производитель ${S2.producer.name}`], ["Коносамент", `${S2.bl}, ${S2.vessel} / ${S2.voyage}, приказу ${ISSUING.name}, контейнеры ${S2.containers.join(", ")}; морской агент — Нева Шиппинг`]] },
    { heading: "Кто загружает какой файл", rows: [[S2.supplier.name, "01 проформа-инвойс, 03 инвойс с номером аккредитива, 04 упаковочный лист, 05 страховой сертификат, 06 сертификат о происхождении"], [ISSUING.ru, "02 аккредитив; проверяет представленные документы; 08 требование об оплате импортеру"], [PEARL.name, "07 коносамент (кто направит: «Судоходная линия»; в форме — 3 оригинала и морской агент Нева Шиппинг)"], [IMP.name, "09 контракт"], [NEVA.name, "10 деливери-ордер, после прибытия"], [BROKER, "принимает поставку, подписывает и подает декларацию"]] },
    { heading: "Что Sila должна выявить", rows: [["Перекрестные проверки", "Все пройдены: инвойс в пределах суммы аккредитива и с его номером, коносамент приказу банка, вес и места совпадают"], ["Пошлина", "3901 10 100 0 — 0 %, 3901 20 900 9 — 6,5 % по ЕТТ (график соглашения ЕАЭС — ОАЭ на эти коды пошлину не снижает). Сертификат о происхождении нужен: на полиэтилен высокой плотности из Узбекистана действует антидемпинговая пошлина (Решение Коллегии ЕЭК от 25.01.2022 № 17), такие же товары иного происхождения подтверждают его сертификатом (п. 35 Правил, Решение Совета ЕЭК № 49)"], ["Порядок", `Документы представляются в банк, банк их проверяет и выдает импортеру против оплаты. ${after}`]] },
  ] } },
  { key: S3.key, docs: docs3, select: { title: S3.title, sub: `${S3.supplier.name} → ${IMP.name}. ${pk(sum(S3.lines, "packages"))}, ${S3.currency} ${ruNum(total(S3))}, перевозку бронирует экспедитор импортера ${SEVPUT.ru}.`, sections: [
    { heading: importerAs, rows: deal(S3, { sup: "Китай", pay: "Предоплата", books: "Перевозку бронируете вы", more: [["Сделка", "Экспедитор", `${SEVPUT.ru} (${SEVPUT.email})`]] }) },
    { heading: "Что Sila спросит позже", rows: [...lineRows(S3), ["Предоплата", `перечислена ${ruDay(S3.dates.pay)}, ${S3.currency} ${ruNum(total(S3))}, платежное поручение ${S3.payRef}`], ["Домовой коносамент", `${S3.bl}, ${S3.vessel} / ${S3.voyage}, контейнер ${S3.containers[0]} / ${S3.seals[0]}`], ["Сертификат соответствия", `ЕАЭС RU С-${S3.certNo}`], ["Технические регламенты (в сертификате)", REGS_SAID]] },
    { heading: "Кто загружает какой файл", rows: [[S3.supplier.name, "01 проформа-инвойс, 03 инвойс, 04 упаковочный лист"], [IMP.name, "02 платежное поручение (при отметке предоплаты), 07 контракт, 08 сертификат соответствия"], [SEVPUT.ru, "05 домовой коносамент, 06 счет за фрахт, 09 деливери-ордер после прибытия"], [BROKER, "принимает поставку, подписывает и подает декларацию"]] },
    { heading: "Что Sila должна выявить", rows: [["Перекрестные проверки", "Все пройдены: инвойс равен проформе и оплате, места и вес совпадают с коносаментом, номер контейнера верен"], ["Порядок", after]] },
  ] } },
  // (the user account's two more: never in the broker account's set, which keeps its three)
  ...(BROKER_SET ? [] : [
  { key: S4.key, docs: docs4, select: { title: S4.title, sub: `${S4.supplier.name} → ${IMP.name}. ${pk(sum(S4.lines, "packages"))}, ${S4.currency} ${ruNum(total(S4))}, автоперевозка Мерсин – Верхний Ларс – Москва, документарное инкассо через ${ISSUING.ru}: документы против платежа.`, sections: [
    { heading: importerAs, rows: deal(S4, { sup: "Турция", pay: "Документарное инкассо, затем Против платежа (D/P)", books: "Перевозку бронирует поставщик", how: "Автотранспорт", doc: "Международная товарно-транспортная накладная (CMR)", at: "МАПП Верхний Ларс" }) },
    { heading: "Что Sila спросит позже", rows: [["Банк импортера", `${ISSUING.ru} (${ISSUING.email})`], ...lineRows(S4), ["Фитосанитарный сертификат", `${S4.phytoNo}, ${ruDay(S4.dates.phyto)}, Минсельхоз Турции`], ["Сертификат о происхождении", `${S4.cooNo}, Торгово-промышленная палата Мерсина, ${ruDay(S4.dates.coo)}, общей формы`], ["CMR", `${S4.cmr}, ${S4.truck}, ${pk(sum(S4.lines, "packages"))}, брутто ${ruNum(sum(S4.lines, "gross"), 0)} кг, прибытие ${ruDay(S4.dates.eta)}`], ["Инкассовое поручение (Toros, по ссылке)", `выручка на ${TOROS.account}, ${TOROS.bank}; комиссии за инкассо — за счет импортера; если оплата не поступила — продолжать хранить документы`], ["Перечень ТР ТС 027/2012, п. 10 (травяные инстантные чаи)", "Код 0813 10 000 0 строку не разрешает: ответьте, что курага к этой продукции не относится"]] },
    { heading: "Кто загружает какой файл", rows: [[S4.supplier.name, "01 проформа-инвойс (после принятия заказа), 02 инвойс, 03 упаковочный лист, 04 фитосанитарный сертификат, 05 сертификат о происхождении, 06 CMR (перевозчик не в Sila: «Или загрузите сами»); затем передает документы в свой банк на инкассо"], [ISSUING.ru, "принимает инкассо, получает документы, 07 требование об оплате импортеру; выдает документы против платежа"], [IMP.name, "08 контракт; оплачивает по требованию"], [BROKER, "принимает поставку, подписывает и подает декларацию"], ["Таможенный пост МАПП Верхний Ларс", "видит досье до прибытия"]] },
    { heading: "Что Sila должна выявить", rows: [["Перекрестные проверки", "Все пройдены: суммы, места и вес в инвойсе, упаковочном листе и CMR совпадают, фитосанитарный сертификат и сертификат о происхождении на эти товары"], ["Происхождение", "Курага входит в перечень товаров, ввоз которых запрещен из стран, названных в Постановлении Правительства РФ № 778, по происхождению: сертификат подтверждает турецкое происхождение"], ["Порядок", `Документы идут через банки: ${ISSUING.ru} выдает их импортеру против платежа. ${after}`]] },
  ] } },
  { key: S5.key, docs: docs5, select: { title: S5.title, sub: `${S5.supplier.name} → ${IMP.name}. ${pk(sum(S5.lines, "packages"))}, ${S5.currency} ${ruNum(total(S5))}, ${S5.vessel} / ${S5.voyage}, контейнеры ${S5.containers.join(", ")}; документарное инкассо через ${ISSUING.ru}: документы против акцепта тратты сроком 60 дней.`, sections: [
    { heading: importerAs, rows: deal(S5, { sup: "Таиланд", pay: "Документарное инкассо, затем Против акцепта (D/A)", books: "Перевозку бронирует поставщик", doc: "Бумажный коносамент" }) },
    { heading: "Что Sila спросит позже", rows: [["Банк импортера", `${ISSUING.ru} (${ISSUING.email})`], ...lineRows(S5), ["Коносамент", `${S5.bl}, ${S5.vessel} / ${S5.voyage}, отгрузка ${ruDay(S5.dates.bl)}, прибытие ${ruDay(S5.dates.eta)}, приказу грузоотправителя (бланковый индоссамент), контейнеры ${S5.containers.join(", ")} / ${S5.seals.join(", ")}; морской агент — Нева Шиппинг`], ["Грузополучатель (в форме коносамента)", `коносамент приказу грузоотправителя: выберите ${S5.supplier.name}`], ["Тратта", `${S5.draft}, ${S5.currency} ${ruNum(total(S5))}, 60 дней после предъявления`], ["Инкассовое поручение (Siam, по ссылке)", `выручка на ${SIAM.account}, ${SIAM.bank}; комиссии за инкассо — за счет импортера; протест — нет; если тратта не акцептована — продолжать хранить документы; срок 60 дней после предъявления`], ["Сертификат соответствия", `ЕАЭС RU С-${S5.certNo}, ТР ТС 018/2011`]] },
    { heading: "Кто загружает какой файл", rows: [[S5.supplier.name, "01 проформа-инвойс (после принятия заказа), 02 инвойс, 03 упаковочный лист, 04 страховой сертификат, 06 тратта; затем передает документы в свой банк на инкассо"], [PEARL.name, `05 коносамент (Siam в строке «Коносамент» выбирает «Другая линия»: ${PEARL.name}, ${PEARL.email}, ОАЭ; в форме — 3 оригинала и морской агент Нева Шиппинг)`], [ISSUING.ru, "принимает инкассо, получает документы, 07 требование об акцепте импортеру; выдает документы против акцепта"], [IMP.name, "08 контракт, 09 сертификат соответствия; акцептует тратту"], [NEVA.name, "10 деливери-ордер, после прибытия"], [BROKER, "принимает поставку, подписывает и подает декларацию"]] },
    { heading: "Что Sila должна выявить", rows: [["Перекрестные проверки", "Все пройдены: суммы, места и вес, номера контейнеров (с контрольной цифрой), тратта на сумму инвойса"], ["Условия", "Шины подлежат обязательной маркировке средствами идентификации («Честный знак»): Sila напоминает об этом импортеру"], ["Порядок", `Документы идут через банки: ${ISSUING.ru} выдает их импортеру против акцепта тратты. ${after}`]] },
  ] } },
  ]),
];

// The broker account's set carries a planted defect in each shipment, beside its corrected copy, each caught by the check
// its sheet names (as the owner's run packs do, scripts/packs/README.md; replayed in server/test/packs-broker.test.ts)
const DEFECTS = BROKER_SET ? {
  1: { at: "05 Sea waybill.pdf", bad: ["05 Sea waybill (ОШИБКА - вес брутто 3 570 кг).pdf", seaDoc({ ...S1, lines: S1.lines.map((l) => ({ ...l, gross: 3570 })) }, { kind: "Sea Waybill", consignee: pty(IMP), containers: S1.containers, seals: S1.seals })],
    good: "05 Sea waybill (исправлено).pdf", check: ["Вес и места совпадают", "морская накладная указывает брутто 3 570 кг, упаковочный лист — 3 750 кг; линия направляет исправленную накладную"] },
  2: { at: "03 Commercial invoice.pdf", bad: ["03 Commercial invoice (ОШИБКА - номер аккредитива с перестановкой цифр).pdf", ownInvoice(S2, { credit: S2.lc.replace(/(\d)(\d)$/, "$2$1") })],
    good: "03 Commercial invoice (исправлено).pdf", check: ["Условия аккредитива", `инвойс ссылается на аккредитив ${S2.lc.replace(/(\d)(\d)$/, "$2$1")} вместо ${S2.lc} (UCP 600, ст. 14 (d)); поставщик направляет исправленный инвойс`] },
  3: { at: "02 Платежное поручение (SWIFT MT103).pdf", bad: ["02 Платежное поручение (ОШИБКА - платеж на чужой счет).pdf", as(transfer({ ...S3, supplier: { ...S3.supplier, bank: "Golden Harbour Bank Ltd, Hong Kong", swift: "GHBKHKHH", account: "6012 0448 1937 5520" } }), { meta: [["Reference", S3.payRef], ...transfer(S3).meta.slice(1)], place: "Moscow", stamp: { text: "SEVERNY KAPITAL BANK · EXECUTED" } })],
    good: "02 Платежное поручение (исправлено).pdf", check: ["Платеж поступил на счет, указанный в проформе-инвойсе", "предоплата ушла на счет 6012 0448 1937 5520 в Golden Harbour Bank, Гонконг (реквизиты из поддельного письма), а не на счет из проформы; импортер направляет подтверждение платежа на счет из проформы"] },
} : {};
for (const [n, d] of Object.entries(DEFECTS)) {
  const sh = shipments[Number(n) - 1], i = sh.docs.findIndex(([name]) => name === d.at);
  sh.docs.splice(i, 1, d.bad, [d.good, sh.docs[i][1]]);
  const catchIt = sh.select.sections.find((x) => x.heading === "Что Sila должна выявить");
  catchIt.rows = [[`Ошибка: ${d.check[0]}`, d.check[1]], ...catchIt.rows.map(([k, v]) => [k, k === "Перекрестные проверки" ? `${v}, кроме названной выше до исправленной копии` : v])];
}

const readme = `# Пакет для аккаунта User: пять поставок от начала до конца

Сайт: https://sila-ru.onrender.com, вход user / User. Импортер: ${IMP.name} (ИНН ${IMP.inn}, ОГРН ${IMP.ogrn});
таможенный представитель: ${BROKER}; банк импортера: ${ISSUING.ru}. Стороны — компании вашего аккаунта: ${NINGBO.name},
${JEBEL.name}, ${TOROS.name}, ${SIAM.name}, ${PEARL.name}, ${NEVA.name}, ${SEVPUT.ru}, ${ISSUING.ru}; таможня — Балтийский
таможенный пост и МАПП Верхний Ларс.
Номера ни одного документа не повторяют пакет аккаунта broker. Ошибок в документах нет: каждая поставка проходит до выпуска.

Даты: деливери-ордер выдается после прибытия: когда дойдете до него, в досье «Изменить даты» и укажите прибытие
сегодняшним днем.

В каждой папке «00 Что выбрать.pdf»: что выбрать при открытии поставки, что Sila спросит позже, кто загружает какой файл.
Документы пронумерованы в порядке направления.

## ${S1.title}

${S1.supplier.name}, CIF Санкт-Петербург, открытый счет, морская накладная; деливери-ордер выдает Нева Шиппинг.

## ${S2.title}

${S2.supplier.name}, полиэтилен производства ОАЭ, CIF Санкт-Петербург, аккредитив ${ISSUING.ru}, бумажный коносамент ${PEARL.name}; сертификат о происхождении Торгово-промышленной палаты Дубая: на полиэтилен высокой плотности из Узбекистана действует антидемпинговая пошлина ЕАЭС, и такие же товары иного происхождения подтверждают его сертификатом.

## ${S3.title}

${S3.supplier.name}, FOB Нинбо, предоплата, перевозка экспедитора импортера ${SEVPUT.ru} по домовому коносаменту; он же выдает деливери-ордер.

## ${S4.title}

${S4.supplier.name}, курага, CPT Москва, автоперевозка через МАПП Верхний Ларс; документарное инкассо через ${ISSUING.ru},
документы против платежа. Фитосанитарный сертификат и сертификат о происхождении (Постановление № 778).

## ${S5.title}

${S5.supplier.name}, легковые шины, CIF Санкт-Петербург, коносамент ${PEARL.name}; документарное инкассо через
${ISSUING.ru}, документы против акцепта тратты сроком 60 дней; сертификат соответствия ТР ТС 018/2011; деливери-ордер
выдает Нева Шиппинг.
`;

// (built only for the broker's set, the one with defects: the user account's set has none to name)
const brokerReadme = () => `# Пакет для аккаунта broker: три поставки с ошибками и исправлениями

Сайт: https://sila-ru.onrender.com, вход broker / broker. Это компании вашего аккаунта (его собственные, отдельно от
аккаунта User): импортер ${IMP.name} (ИНН ${IMP.inn}, ОГРН ${IMP.ogrn}), таможенный представитель ${BROKER},
поставщики ${NINGBO.name} и ${JEBEL.name}, линия ${PEARL.name} и ее агент ${NEVA.name}, экспедитор ${SEVPUT.ru},
банк ${ISSUING.ru}; таможня — Балтийский таможенный пост.

Номера ни одного документа не повторяют пакет аккаунта User. В каждой папке «00 Что выбрать.pdf»: ответы при открытии
поставки, что Sila спросит позже, кто загружает какой файл и что Sila должна выявить. В каждой поставке одна ошибка:
файл «(ОШИБКА - …)» загружается первым, Sila ее выявляет, затем загружается «(исправлено)».

Даты: Sila не принимает документ с датой позже завтрашнего дня. Деливери-ордер выдается после прибытия: когда дойдете
до него, в досье «Изменить даты» и укажите прибытие сегодняшним днем.

Проверено: каждая поставка прогнана через правила Sila с этими ответами и документами (server/test/packs-broker.test.ts):
каждая ошибка не проходит названную проверку, исправленная копия ее проходит, остальное не падает.

${shipments.map((sh, i) => { const f = [S1, S2, S3][i], d = DEFECTS[i + 1]; return `## ${f.title}

- **Товары:** ${f.lines.map((l) => `${l.ru} (${l.hs}), ${ruNum(l.qty, 0)} ${UNIT[l.unit]} × ${f.currency} ${ruNum(l.price)}`).join("; ")}. Итого ${f.currency} ${ruNum(total(f))}, ${f.incoterm} ${f.place === "Ningbo" ? "Нинбо" : "Санкт-Петербург"}.
- **Перевозка:** ${pk(sum(f.lines, "packages"))}, брутто ${ruNum(sum(f.lines, "gross"), 0)} кг, ${f.vessel} / ${f.voyage}, контейнер${f.containers.length > 1 ? "ы" : ""} ${f.containers.join(", ")}; транспортный документ ${f.bl}.
- **Ошибка:** ${d.check[1]}. Не проходит «${d.check[0]}». Направьте «${d.good}».`; }).join("\n\n")}

Все документы вымышлены. Номера контейнеров содержат верные контрольные цифры.
`;

if (require.main === module) {
  const out = path.resolve(process.argv[2] ?? "demo-3");
  writePack({ out, readme: BROKER_SET ? brokerReadme() : readme, shipments }).then((zip) => console.log(`written: ${out} and ${zip}`), (e) => { console.error(e.message); process.exit(1); });
}
module.exports = { S1, S2, S3, S4, S5, shipments, DEFECTS, IMP, ISSUING, NINGBO, JEBEL, SEVPUT, NEVA, PEARL };
