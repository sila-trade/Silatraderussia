// The user account's second pack: five more imports into Russia by ООО «Горизонт Трейд», numbered 6 to 10 after
// demo-3.cjs's five, with the demo's importer, its bank АО АКБ «Северный капитал», its customs representative
// ООО «ВЭД Партнер» and the demo's supplier and forwarder, and new suppliers named by their links:
//  6 bed linen and towels from Uludağ Ev Tekstili by road from Bursa, entering at Verkhny Lars and on in customs transit to
//    the Lvovsky customs post (Moscow region), where they are declared; CPT Moscow, documents against payment; the CMR
//    names the post of destination in box 13; the truck's documents and the transit declaration from the carrier;
//  7 LED panels and bulbs from Ningbo Everbright Lighting by sea to Saint Petersburg and on by rail in customs transit
//    to a Moscow station, under one multimodal bill of lading (FIATA FBL) from Ningbo issued by the importer's forwarder
//    Северный путь Логистик, FCA Ningbo, a letter of credit from АКБ «Северный капитал»;
//  8 household refrigerators made in Türkiye, released for domestic consumption in Belarus and sold from Minsk by
//    ООО «БелТехноДом», by road to Moscow, CPT, open account in roubles: goods of the Union, declared to no customs, the
//    Belarusian declaration (procedure 40), then the importer's application for import VAT and the statistical form
//    (the platform opens no file for goods in transit through Russia to another member state: RL-04 is parked, so the
//    nearest it opens is this, the other way, from a member state);
//  9 face cream and lipstick from Guangzhou Lanting Cosmetics by air to Sheremetyevo, CPT, open account: the goods step's
//    pick brings the declaration of conformity under ТР ТС 009/2011; a certificate of origin under Decree 2240;
// 10 influenza rapid tests (in vitro diagnostics) from Hangzhou Clearview Biotech by air, FCA Hangzhou, the importer's
//    forwarder, paid in advance: the goods step's "medical device" pick brings Roszdravnadzor's registration certificate.
// Nothing is planted: each set is consistent, so every check passes and each run goes through to release.
// Everything in them is made up; the companies and people are the demo's own or invented.
//   PACK_DAY=2026-12-17 node scripts/packs/user-6-10.cjs <out dir>
const path = require("path");
const { num, ruNum, container, awb, sum, ruDay, enDay, writePack, fresh } = require("./kit.cjs");
const P = require("./ru-01-05.cjs");
// (the demo's importer, its bank and its parties, as demo-3.cjs makes them: it sets the base pack's importer and bank to
// the demo's, which the builders below read)
const { IMP, ISSUING, NINGBO, SEVPUT } = require("./demo-3.cjs");
const { D, pty, money, total, proforma, invoice, packingList, contract, cert, doconf, bankDemand, transfer, pk } = P;
const BROKER = "ООО «ВЭД Партнер»";
const SIGNER = { name: "Е. С. Соколова", role: "Генеральный директор · General Director" };

/** A spec with some of its fields replaced: the base pack's importer signs, numbers and places, made the demo's. */
const as = (spec, over) => ({ ...spec, ...over });
const contractNo = (f) => `ГТ-${f.supplierCode}/26-${f.n}`;
/** The importer's own papers, as the demo's importer signs them. */
/**
 * The unique number the importer's bank gave the contract on registering it (Инструкция Банка России № 181-И, п. 4.1,
 * приложение 4): every contract here is for 3 million roubles or more. Registered two days after signing; YYMM of that
 * day, the bank's sequence, the bank's registration number (made up), branch 0000 (head office), kind 2 (import), 1.
 * The bank marks it on the contract (its registration mark), and the importer enters it in the contract's form.
 */
const BANK_REG = "3291";
const unkDay = (f) => { const d = new Date(`${contract(f).date}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + 2); return d.toISOString().slice(0, 10); };
const unk = (f) => { const day = unkDay(f); return `${day.slice(2, 4)}${day.slice(5, 7)}${String(1000 + Number(f.n) * 37).padStart(4, "0")}/${BANK_REG}/0000/2/1`; };
const ownContract = (f) => {
  const c = contract(f);
  return as(c, { meta: [["No. / №", contractNo(f)], ...c.meta.slice(1)], signer: SIGNER, place: "Moscow · Москва",
    blocks: [...c.blocks, { heading: "Bank's registration mark / Отметка банка о постановке на учет", text: `Registered by ${ISSUING.name} on ${enDay(unkDay(f))}, unique contract number ${unk(f)}. · Контракт поставлен на учет ${ISSUING.ru} ${ruDay(unkDay(f))}, уникальный номер контракта (УНК) ${unk(f)}.` }] });
};
const ownInvoice = (f, o) => { const v = invoice(f, o); return as(v, { meta2: [["Contract / Контракт №", contractNo(f)], ...v.meta2.slice(1)] }); };
/** An IBAN with its check digits (ISO 13616: the BBAN, the country and "00" as digits, mod 97). */
function iban(cc, bban) {
  const s = `${bban}${cc}00`.toUpperCase().replace(/[A-Z]/g, (c) => String(c.charCodeAt(0) - 55));
  let r = 0; for (const ch of s) r = (r * 10 + Number(ch)) % 97;
  return `${cc}${String(98 - r).padStart(2, "0")}${bban}`.replace(/(.{4})/g, "$1 ").trim();
}
/** a day as a customs registration number writes it: "171226" */
const ddmmyy = (d) => `${d.slice(8, 10)}${d.slice(5, 7)}${d.slice(2, 4)}`;

// ------------------------------------------------------------------ the parties (the demo's, and the new ones)

// (the new suppliers act through the links Sila e-mails them: the sheets name them as new suppliers at these addresses,
// which no company in the demo world holds, so the order arrives with its secure link)
const ULUDAG = { link: "export@uludag-ev.example", name: "Uludağ Ev Tekstili San. ve Tic. A.Ş.", addr: ["Demirtaş Organize Sanayi Bölgesi, Mavi Cadde No: 7", "Osmangazi, Bursa, Türkiye"], email: "export@uludag-ev.example", color: "#6b2f4b", bank: "Marmara Ticaret Bankası A.Ş., Bursa Branch", swift: "MRTBTRIS", account: iban("TR", "0012300000004410098715") };
const MARMARA = { name: "Marmara Uluslararası Nakliyat Ltd. Şti.", addr: ["Nilüfer Organize Sanayi Bölgesi, 12. Sokak No: 4", "Nilüfer, Bursa, Türkiye"], email: "trucks@marmara-nakliyat.example", color: "#5b4a1f" };
const BELTD = { link: "sales@beltekhnodom.example", name: "ООО «БелТехноДом»", en: "BelTekhnoDom LLC", addr: ["ул. Тимирязева, д. 65Б, офис 301", "220035 Минск, Беларусь"], unp: "193847265", email: "sales@beltekhnodom.example", color: "#2f5f3a", bank: "ОАО «Минский торговый банк»", swift: "MTBKBY2X", account: iban("BY", "MTBK30120000000004785120") };
const MAKER = { name: "Ege Elektrikli Ev Aletleri San. A.Ş.", addr: ["Manisa Organize Sanayi Bölgesi, 3. Kısım, Ahmet Nazif Zorlu Bulvarı No: 21", "Manisa, Türkiye"] };
const SVISLOCH = { name: "ООО «Свислочь Транс»", addr: ["ул. Солтыса, д. 187", "220070 Минск, Беларусь"], color: "#3b4a6b" };
const LANTING = { link: "export@lanting-cosmetics.example", name: "Guangzhou Lanting Cosmetics Co., Ltd.", addr: ["No. 18 Huacheng Road, Huadu District", "Guangzhou, Guangdong, China"], email: "export@lanting-cosmetics.example", color: "#8a2f5f", bank: "Pearl Delta Commercial Bank, Guangzhou Branch", swift: "PDCBCNBG", account: "4402 1758 3301 2264" };
const SKYLINE = { name: "Guangzhou Skyline Air Logistics Co., Ltd.", addr: ["Cargo Terminal 2, Baiyun International Airport", "Guangzhou, China"], color: "#2b4f7a" };
const CLEARVIEW = { link: "export@clearview-bio.example", name: "Hangzhou Clearview Biotech Co., Ltd.", addr: ["No. 568 Binkang Road, Binjiang District", "Hangzhou, Zhejiang, China"], email: "export@clearview-bio.example", color: "#1f6b6b", bank: "Qiantang Commercial Bank, Hangzhou Branch", swift: "QTCBCNBH", account: "3301 0400 1288 6175" };

// what each code's question on the goods step offers, as the screen words it (engine.ts codeChoices, product-choice.tsx)
const CHOICE = {
  "017/2011#certificate": "ТР ТС 017/2011 «О безопасности продукции легкой промышленности»: сертификат соответствия",
  "009/2011#declaration": "ТР ТС 009/2011 «О безопасности парфюмерно-косметической продукции»: декларация о соответствии",
  device: "Медицинское изделие: регистрационное удостоверение Росздравнадзора",
  none: "Ничего из перечисленного: эти документы не нужны",
};

// ------------------------------------------------------------------ the five shipments

const S6 = {
  key: "6-belie-avto-tranzit-lvovsky-dp", title: "6. Постельное белье и полотенца из Турции автотранспортом через Верхний Ларс, транзитом до Львовского поста, CPT, документы против платежа", goods: "постельное белье и махровые полотенца",
  supplier: ULUDAG, supplierCode: "UET", n: "06", signer: "Emre Kaya", carrier: MARMARA, originName: "Turkish",
  incoterm: "CPT", place: "Moscow", currency: "USD", from: "Bursa, Türkiye", to: "Moscow, Russia", border: "Verkhny Lars road crossing",
  cmr: fresh("TR-CMR-26-80614"), truck: "16 MRN 482 / 16 MRT 117", driver: "Serkan Aydın", proformaNo: fresh("UET-PI-26-0806"), invoiceNo: fresh("UET-INV-26-0806"), plNo: fresh("UET-PL-26-0806"),
  certNo: "TR.АЖ58.В.08061/26", marks: "GORIZONT / MOW / UET-0806 / 1-390",
  lines: [
    { desc: "Cotton bed linen sets, printed sateen, double (duvet cover, sheet, 2 pillowcases)", ru: "комплекты постельного белья из хлопчатобумажного сатина, набивные, двуспальные", hs: "6302210000", unit: "pcs", qty: 2400, price: 14.8, packages: 240, net: 3840, gross: 4080, origin: "TR" },
    { desc: "Cotton terry towels, 70 x 140 cm, 500 g/m2", ru: "полотенца махровые хлопчатобумажные 70 × 140 см", hs: "6302600000", unit: "pcs", qty: 6000, price: 3.95, packages: 150, net: 2940, gross: 3120, origin: "TR" },
  ],
  dates: { pi: D(-24), inv: D(-8), cmr: D(-7), td: D(-2), eta: D(0) },
  picks: [["6302210000", "017/2011#certificate"], ["6302600000", "017/2011#certificate"]],
};
S6.post = "Львовский таможенный пост, 10132110 (Московская обл.)";
S6.tdNo = fresh(`10803040/${ddmmyy(S6.dates.td)}/0018734`);
S6.seal = "RU 10803040 0412873";
S6.payment = `Documentary collection, documents against payment (D/P), through the buyer's bank: ${ISSUING.name}.`;
S6.demandRef = fresh("SKB-COL-26-0806");

const S7 = {
  key: "7-svetilniki-more-zhd-tranzit-fbl-akkreditiv", title: "7. Светодиодные светильники и лампы морем в Санкт-Петербург и железной дорогой в Москву, мультимодальный коносамент, FCA, аккредитив", goods: "светодиодные светильники и лампы",
  supplier: NINGBO, supplierCode: "NEL", n: "07", signer: "Chen Wei", carrier: SEVPUT, forwarder: SEVPUT,
  incoterm: "FCA", place: "Ningbo", currency: "USD", pol: "Ningbo (CNNGB)", pod: "Saint Petersburg (RULED)", receipt: "Ningbo, China", delivery: "Moscow, Khovrino station (Moscow Railway), Russia",
  vessel: "PEARL HORIZON", voyage: "2656W", containers: [container("SPLU", "265661"), container("SPLU", "265677")], seals: ["SP2656611", "SP2656612"], wagons: ["94512873", "94512881"],
  bl: fresh("SPL-FBL-26-0807"), freight: 7400,
  proformaNo: fresh("NEL-PI-26-0807"), invoiceNo: fresh("NEL-INV-26-0807"), plNo: fresh("NEL-PL-26-0807"), lc: fresh("SKB-ILC-26-002116"), certNo: "CN.АБ12.В.08071/26",
  marks: "GORIZONT / MOW / NEL-0807 / 1-700",
  lines: [
    { desc: "LED panel lights 600 x 600 mm, 40 W, 4000 K", ru: "светильники светодиодные потолочные 600 × 600 мм, 40 Вт", hs: "9405420039", unit: "pcs", qty: 3000, price: 30.5, packages: 300, net: 6600, gross: 7500, origin: "CN" },
    { desc: "LED bulbs E27, 10 W, 3000 K", ru: "лампы светодиодные E27, 10 Вт", hs: "8539520009", unit: "pcs", qty: 48000, price: 0.82, packages: 400, net: 4320, gross: 5200, origin: "CN" },
  ],
  dates: { pi: D(-62), lc: D(-57), inv: D(-40), bl: D(-38), fi: D(-37), td: D(-2), eta: D(0) },
  picks: [],
};
S7.lcAmount = Math.ceil(total(S7) / 1000) * 1000;
S7.tdNo = fresh(`10216100/${ddmmyy(S7.dates.td)}/0052417`);
S7.payment = `Irrevocable documentary credit to be opened by ${ISSUING.name}, available by payment at sight against the documents it calls for.`;
S7.demandRef = fresh("SKB-PD-26-0807");

const S8 = {
  key: "8-holodilniki-belarus-tovary-soyuza", title: "8. Холодильники турецкого производства из Беларуси автотранспортом в Москву, товары Союза, CPT, открытый счет", goods: "холодильники-морозильники бытовые",
  supplier: BELTD, supplierCode: "BTD", n: "08", signer: "А. В. Ковальчук", carrier: SVISLOCH, originName: "Turkish",
  incoterm: "CPT", place: "Moscow", currency: "RUB", from: "Minsk, Belarus", to: "Moscow, Russia",
  cmr: fresh("BY-CMR-26-08108"), truck: "7712 AT-7 / A 3814 A-7", driver: "Сергей Лукашевич", proformaNo: fresh("BTD-PI-26-0808"), invoiceNo: fresh("BTD-INV-26-0808"), plNo: fresh("BTD-PL-26-0808"),
  relNo: `06611/${ddmmyy(D(-64))}/0034871`, certNo: "TR.МН02.В.00471/26", doconfNo: "TR.МН02.В.00472/26", marks: "GORIZONT / MOW / BTD-0808 / 1-120",
  lines: [{ desc: "Household refrigerator-freezers, two-door, 340 l, No Frost, model EGE RF-340NF", ru: "холодильники-морозильники бытовые двухкамерные, 340 л, хладагент R600a, модель EGE RF-340NF", hs: "8418102001", unit: "pcs", qty: 120, price: 38900, packages: 120, net: 7200, gross: 7920, origin: "TR", model: "EGE RF-340NF" }],
  dates: { cert: D(-160), rel: D(-64), pi: D(-15), inv: D(-3), cmr: D(-2), eta: D(0), tax: D(0) },
  picks: [["8418102001", "none"]],
};
S8.payment = "Open account: 100 % within 30 days of the date of the consignment note (CMR), by bank transfer in Russian roubles.";
S8.statNo = fresh(`10130000/${ddmmyy(S8.dates.tax)}/С0041873`);

const S9 = {
  key: "9-kosmetika-avia-cpt-otkrytyi-schet", title: "9. Косметика из Китая авиатранспортом в Шереметьево, CPT, открытый счет, декларация ТР ТС 009/2011", goods: "косметические средства",
  supplier: LANTING, supplierCode: "GLC", n: "09", signer: "Liu Fang", forwarder: SKYLINE,
  incoterm: "CPT", place: "Sheremetyevo Airport", currency: "USD", from: "Guangzhou Baiyun (CAN)", to: "Moscow Sheremetyevo (SVO)",
  awb: awb("880", 2609741), flight: "7741 (CAN–SVO)", proformaNo: fresh("GLC-PI-26-0809"), invoiceNo: fresh("GLC-INV-26-0809"), plNo: fresh("GLC-PL-26-0809"), cooNo: fresh("CCPIT-GD-26-C-0809417"),
  doconfNo: "CN.РА02.В.41287/26", marks: "GORIZONT / SVO / GLC-0809 / 1-150",
  lines: [
    { desc: "Moisturising face cream, 50 ml jar", ru: "крем для лица увлажняющий, 50 мл", hs: "3304990000", unit: "pcs", qty: 12000, price: 2.15, packages: 100, net: 840, gross: 960, origin: "CN" },
    { desc: "Matte lipstick, 3.5 g", ru: "помада губная матовая, 3,5 г", hs: "3304100000", unit: "pcs", qty: 30000, price: 0.62, packages: 50, net: 360, gross: 430, origin: "CN" },
  ],
  dates: { pi: D(-20), inv: D(-5), coo: D(-4), awb: D(-2), eta: D(0) },
  picks: [["3304990000", "009/2011#declaration"], ["3304100000", "009/2011#declaration"]],
};
S9.originName = "Chinese";
S9.payment = "Open account: 100 % within 45 days of the date of the air waybill, by bank transfer to the seller's account.";

const S10 = {
  key: "10-ivd-avia-fca-predoplata", title: "10. Экспресс-тесты для диагностики in vitro из Китая авиатранспортом, FCA Ханчжоу, предоплата, регистрационное удостоверение", goods: "наборы реагентов для диагностики in vitro",
  supplier: CLEARVIEW, supplierCode: "HCB", n: "10", signer: "Zhang Min", forwarder: SEVPUT,
  incoterm: "FCA", place: "Hangzhou", currency: "USD", from: "Hangzhou Xiaoshan (HGH)", to: "Moscow Sheremetyevo (SVO)",
  awb: awb("880", 2610352), flight: "3528 (HGH–SVO)", freight: 1850,
  proformaNo: fresh("HCB-PI-26-0810"), invoiceNo: fresh("HCB-INV-26-0810"), plNo: fresh("HCB-PL-26-0810"), regNo: "РЗН 2024/23187",
  marks: "GORIZONT / SVO / HCB-0810 / 1-100",
  lines: [{ desc: "Influenza A/B antigen rapid test kits (lateral flow), 25 tests per kit, for in vitro diagnostic use", ru: "набор реагентов для экспресс-выявления антигенов вирусов гриппа A и B, 25 тестов, для диагностики in vitro", hs: "3822190009", unit: "pcs", qty: 5000, price: 4.6, packages: 100, net: 800, gross: 950, origin: "CN", model: "CV-FluAB-25" }],
  dates: { pi: D(-14), pay: D(-12), inv: D(-4), awb: D(-2), fi: D(-2), eta: D(0) },
  picks: [["3822190009", "device"]],
};
S10.originName = "Chinese";
S10.payment = "Advance payment: 100 % of the proforma invoice before shipment, by bank transfer to the seller's account.";
S10.payRef = fresh("SKB-MT103-26-08104");

// ------------------------------------------------------------------ the documents the base pack has no builder for

const carrierHead = (o) => ({ name: o.name, lines: o.addr, color: o.color });

/** The trilingual CMR, box 13 naming the customs post of destination (and the post of entry), as the carrier issues it. */
function cmrOf(f, { box13, docs, route, place }) {
  const g = sum(f.lines, "gross"), p = sum(f.lines, "packages");
  return { issuer: carrierHead(f.carrier), title: "International Consignment Note (CMR)", titleRu: "Международная товарно-транспортная накладная",
    meta: [["CMR №", f.cmr], ["4. Место и дата погрузки / Übernahme / Taking over", `${f.from}, ${enDay(f.dates.cmr)}`], ["3. Место разгрузки / Auslieferung / Delivery", f.to], ["25. Тягач, полуприцеп / Kennzeichen / Vehicle", f.truck]],
    parties: [{ label: "1. Отправитель / Absender / Sender", lines: [f.supplier.name, ...f.supplier.addr] }, { label: "2. Получатель / Empfänger / Consignee", lines: pty(IMP) }, { label: "16. Перевозчик / Frachtführer / Carrier", lines: [f.carrier.name, ...f.carrier.addr] }],
    table: { cols: [["6. Знаки и номера / Marks"], ["7. Кол-во мест / Packages", "r"], ["9. Наименование груза / Goods"], ["11. Брутто, кг / Gross, kg", "r"]], rows: [[f.marks, num(p, 0), `${f.lines.map((l) => l.ru).join("; ")} / ${f.lines.map((l) => l.desc).join("; ")}`, num(g, 0)]] },
    blocks: [{ heading: "5. Прилагаемые документы / Beigefügte Dokumente / Documents attached", text: docs },
      { heading: "13. Указания отправителя / Anweisungen des Absenders / Sender's instructions", text: box13 },
      { heading: "15. Условия поставки / Frankatur / Terms", text: `${f.incoterm} ${f.place}` }, { heading: "Route / Маршрут", text: route }],
    signer: { name: `Driver: ${f.driver}`, role: f.carrier.name }, place, date: f.dates.cmr, stamp: { text: `${f.carrier.name.toUpperCase()} · CMR` } };
}
/** The tractor's and the trailer's registration certificates, as the carrier sends them for the transit declaration. */
function vehicleDocs(f) {
  const [tractor, trailer] = f.truck.split(" / ");
  return { issuer: carrierHead(f.carrier), title: "Vehicle registration documents", titleRu: "Документы на транспортное средство",
    meta: [["Tractor / Тягач", `${tractor}, Mercedes-Benz Actros 1845 LS, VIN WDB9634031L944817`], ["Trailer / Полуприцеп", `${trailer}, Krone SD 27, VIN WKESD000000731842`], ["Held / Владение", "Own · В собственности перевозчика"], ["Driver / Водитель", f.driver]],
    parties: [{ label: "Registered keeper / Владелец", lines: [f.carrier.name, ...f.carrier.addr] }],
    table: { cols: [["Document / Документ"], ["No. / №"], ["Issued / Выдан"]], rows: [
      ["Araç Tescil Belgesi (tractor) / Свидетельство о регистрации тягача", "EK 418273", "Bursa Emniyet Müdürlüğü, 14.03.2023"],
      ["Araç Tescil Belgesi (trailer) / Свидетельство о регистрации полуприцепа", "EK 418274", "Bursa Emniyet Müdürlüğü, 14.03.2023"],
      ["Certificate of approval for carriage under customs seal / Свидетельство о допущении ТС к перевозке под таможенными пломбами", "TR-16-0482-2025", "Bursa Gümrük Müdürlüğü, valid to 13.03.2027"],
    ] },
    blocks: [{ text: `For the carriage under ${f.cmr} (${f.from} – ${f.border} – ${S6.post}). · Для перевозки по ${f.cmr}.` }],
    signer: { name: "Operations · Отдел перевозок", role: f.carrier.name }, place: "Bursa", date: f.dates.cmr, stamp: { text: `${f.carrier.name.toUpperCase()} · TRUE COPY` } };
}
/** The transit declaration registered at the customs post the goods entered the Union by, for the leg to the post inland. */
function transitDecl(f, { at, atCode, to, toCode, principal, transport, seals, days, from }) {
  return { issuer: { name: "ФЕДЕРАЛЬНАЯ ТАМОЖЕННАЯ СЛУЖБА", lines: [`${at} (${atCode})`], color: "#2a4d7a" },
    title: "Транзитная декларация", subtitle: "ТТ · таможенная процедура таможенного транзита",
    meta: [["Регистрационный номер", f.tdNo], ["Дата регистрации", ruDay(f.dates.td)], ["Таможенный орган отправления (C)", `${at}, ${atCode}`], ["Таможенный орган назначения (53)", `${to}, ${toCode}`]],
    meta2: [["Срок таможенного транзита", `до ${ruDay(D(days))}`], ["Страна отправления (15)", from], ["Страна назначения (17)", "Россия"]],
    parties: [{ label: "2. Отправитель", lines: [f.supplier.name, ...f.supplier.addr] }, { label: "8. Получатель", lines: pty(IMP) }, { label: "50. Декларант (перевозчик или экспедитор)", lines: principal }],
    table: { cols: [["31. Грузовые места и описание товаров"], ["33. Код ТН ВЭД"], ["Мест", "r"], ["35. Брутто, кг", "r"]], rows: f.lines.map((l) => [`${l.ru}; знаки ${f.marks}`, l.hs.slice(0, 6), num(l.packages, 0), num(l.gross, 0)]),
      foot: [{ text: "Итого", span: 2 }, num(sum(f.lines, "packages"), 0), num(sum(f.lines, "gross"), 0)] },
    blocks: [{ heading: "18. Транспортное средство", text: transport }, { heading: "44. Документы", text: `${f.invoiceNo} (инвойс), ${f.plNo} (упаковочный лист), ${f.cmr ?? f.bl}` },
      { heading: "Средства идентификации", text: seals }],
    signer: { name: "Должностное лицо таможенного поста", role: at }, place: at, date: f.dates.td, stamp: { text: "ТОВАРЫ ПОМЕЩЕНЫ ПОД ТАМОЖЕННЫЙ ТРАНЗИТ" } };
}

/** The multimodal bill (FIATA FBL) the importer's forwarder issues as carrier, sea from Ningbo and on by rail from Saint Petersburg. */
function fbl(f) {
  const p = sum(f.lines, "packages"), g = sum(f.lines, "gross");
  return { issuer: { name: f.forwarder.name, lines: f.forwarder.addr, color: f.forwarder.color }, title: "Negotiable FIATA Multimodal Transport Bill of Lading", subtitle: "FBL · issued subject to the FIATA FBL Standard Conditions",
    meta: [["No.", f.bl], ["Place of receipt", f.receipt], ["Ocean vessel / voyage", `${f.vessel} / ${f.voyage}`], ["Port of loading", f.pol]],
    meta2: [["Port of discharge", f.pod], ["Place of delivery", f.delivery], ["Shipped on board", enDay(f.dates.bl)], ["Freight", "Collect"], ["Originals", "3/3"]],
    parties: [{ label: "Consignor", lines: [f.supplier.name, ...f.supplier.addr] }, { label: "Consigned to order of", lines: [`To the order of ${ISSUING.name}`] }, { label: "Notify address", lines: pty(IMP) }],
    table: { cols: [["Container / seal"], ["Packages", "r"], ["Description"], ["Gross, kg", "r"]], rows: f.containers.map((c, i) => [`${c} / ${f.seals[i]}`, num(Math.round(p / f.containers.length), 0), i ? "(continued)" : `${f.lines.map((l) => l.desc).join("; ")}. Marks: ${f.marks}`, num(Math.round(g / f.containers.length), 0)]),
      foot: [{ text: "Total" }, num(p, 0), "", num(g, 0)] },
    blocks: [{ text: `Taken in charge in apparent good order and condition at ${f.receipt}, shipped on board at ${f.pol}, to be carried by sea to ${f.pod} and on by rail under customs transit to the place of delivery. Letter of credit ${f.lc}.` }],
    signer: { name: "As carrier · Ningbo agent: Ningbo Harbourline Shipping Agency", role: f.forwarder.name }, place: "Ningbo", date: f.dates.bl, stamp: { text: `${f.forwarder.name.toUpperCase()} · AS CARRIER` } };
}
/** The forwarder's freight invoice for the whole of the carriage the bill covers. */
const freightOf = (f, route) => ({ issuer: { name: f.forwarder.name, lines: f.forwarder.addr, color: f.forwarder.color }, title: "Freight Invoice",
  meta: [["No.", `${f.bl ?? f.awb}-FI`], ["Date", enDay(f.dates.fi)], ["Transport document", f.bl ?? `air waybill ${f.awb}`], ["Currency", f.currency]],
  parties: [{ label: "Bill to", lines: pty(IMP) }],
  table: { cols: [["Service"], [`Amount, ${f.currency}`, "r"]], rows: [[route, num(f.freight)]], foot: [{ text: "Total" }, num(f.freight)] },
  signer: { name: "Accounts", role: f.forwarder.name }, place: f.forwarder.addr.at(-1), date: f.dates.fi });
/** The credit for the multimodal carriage, as the importer's bank prints it (MT700): the presentation period runs 45 days,
 * the sea leg alone taking more than the 21 days UCP 600 Art. 14 c sets where the credit names none. */
function fblCredit(f) {
  return { issuer: { name: ISSUING.name, nameRu: ISSUING.ru, lines: ISSUING.addr, linesRu: [], color: ISSUING.color }, title: "Irrevocable Documentary Credit", titleRu: "Безотзывный документарный аккредитив",
    meta: [["Credit No. / № (20)", f.lc], ["Date of issue / Дата (31C)", `${enDay(f.dates.lc)} · ${ruDay(f.dates.lc)}`], ["Expiry / Срок (31D)", `${enDay(D(30))}, Moscow`], ["Amount / Сумма (32B)", money(f, f.lcAmount)]],
    parties: [{ label: "Applicant / Приказодатель (50)", lines: pty(IMP) }, { label: "Beneficiary / Бенефициар (59)", lines: [f.supplier.name, ...f.supplier.addr, `${f.supplier.bank}, SWIFT ${f.supplier.swift}`] }],
    table: { cols: [["Field"], ["Terms"]], rows: [
      ["40E Applicable rules", "UCP latest version (UCP 600)"],
      ["41A Available with / by", `${ISSUING.name}, SWIFT ${ISSUING.bic}, by payment at sight`],
      ["43P Partial shipments", "Not allowed"], ["43T Transhipment", "Allowed"],
      ["44A Place of taking in charge", f.receipt], ["44E Port of loading", f.pol], ["44F Port of discharge", f.pod], ["44B Place of final destination", f.delivery],
      ["44C Latest date of shipment", enDay(D(-30))],
      ["45A Goods", `${f.lines.map((l) => `${l.desc}, ${num(l.qty, 0)} ${l.unit}`).join("; ")}, as per proforma invoice ${f.proformaNo}, ${f.incoterm} ${f.place} (Incoterms 2020)`],
      ["46A Documents required", `Signed commercial invoice in 3 originals stating the credit number; packing list in 3 originals; full set of multimodal transport bills of lading (FIATA FBL) covering carriage from ${f.receipt} to ${f.delivery}, made out to the order of ${ISSUING.name}, notify the applicant, marked freight collect`],
      ["48 Period for presentation", "Within 45 days after the date of shipment, within the validity of the credit"],
      ["49 Confirmation", "Without"],
    ] },
    blocks: [{ text: "We hereby issue this documentary credit in your favour. It is subject to UCP 600. · Настоящим открываем в вашу пользу документарный аккредитив на условиях UCP 600." }],
    signer: { name: "Trade Finance · Торговое финансирование", role: ISSUING.name }, place: "Moscow", date: f.dates.lc };
}

/** The declaration of the member state the goods were released in: Belarus's ДТ, procedure 40 (release for domestic consumption). */
function belarusDeclaration(f) {
  return { issuer: { name: "ГОСУДАРСТВЕННЫЙ ТАМОЖЕННЫЙ КОМИТЕТ РЕСПУБЛИКИ БЕЛАРУСЬ", lines: ["Минская центральная таможня"], color: "#2f5f3a" },
    title: "Декларация на товары", subtitle: "ИМ 40 · выпуск для внутреннего потребления",
    meta: [["Регистрационный номер (А)", f.relNo], ["1. Декларация", "ИМ 40"], ["15. Страна отправления", "Турция"], ["17. Страна назначения", "Беларусь"]],
    meta2: [["Выпуск разрешен", ruDay(f.dates.rel)], ["37. Процедура", "4000 000"]],
    parties: [{ label: "2. Отправитель / экспортер", lines: [MAKER.name, ...MAKER.addr] }, { label: "8. Получатель · 14. Декларант", lines: [f.supplier.name, ...f.supplier.addr, `УНП ${f.supplier.unp}`] }],
    table: { cols: [["31. Описание товара"], ["33. Код ТН ВЭД ЕАЭС"], ["34. Происх."], ["Кол-во", "r"], ["35. Брутто, кг", "r"]],
      rows: f.lines.map((l) => [`${l.ru}; изготовитель ${MAKER.name}`, l.hs, "TR", `${num(240, 0)} шт.`, num(Math.round(l.gross * 2), 0)]) },
    blocks: [{ heading: "44. Документы", text: `Сертификат соответствия ЕАЭС BY С-${f.certNo}; декларация о соответствии ЕАЭС N BY Д-${f.doconfNo}` },
      { heading: "47. Исчисление платежей", text: "Ввозная таможенная пошлина и НДС уплачены" }],
    signer: { name: "Должностное лицо таможни", role: "Минская центральная таможня" }, place: "Минск", date: f.dates.rel, stamp: { text: "ВЫПУСК РАЗРЕШЕН", color: "#2f5f3a" } };
}
/** The Belarusian distributor's conformity documents, issued to it as the applicant when it imported the goods into the Union. */
const belarusConformity = (spec, f, { kind, no, reg, scheme, day }) => as(spec, {
  title: kind === "cert" ? "Сертификат соответствия" : "Декларация о соответствии", subtitle: kind === "cert" ? `ЕАЭС BY С-${no}` : `ЕАЭС N BY Д-${no}`,
  meta: [[kind === "cert" ? "Номер" : "Регистрационный номер", kind === "cert" ? `ЕАЭС BY С-${no}` : `ЕАЭС N BY Д-${no}`], [kind === "cert" ? "Дата выдачи" : "Дата регистрации", ruDay(day)], ["Действует до", ruDay(D(900))], [kind === "cert" ? "Схема сертификации" : "Схема декларирования", scheme]],
  parties: [{ label: "Заявитель", lines: [f.supplier.name, ...f.supplier.addr, `УНП ${f.supplier.unp}`, `Уполномоченное изготовителем лицо по договору № EGE-BTD/24-03 от 12.02.2024`] }, { label: "Изготовитель", lines: [MAKER.name, ...MAKER.addr] }],
  table: { cols: [["Продукция"], ["Код ТН ВЭД ЕАЭС"]], rows: f.lines.map((l) => [`${l.ru}, серийный выпуск`, l.hs]) },
  blocks: [{ heading: "Соответствует требованиям", text: reg }, { heading: kind === "cert" ? "Орган по сертификации" : "Декларация принята на основании", text: kind === "cert" ? "Орган по сертификации продукции ООО «Белсерт-Тест», Минск, аттестат аккредитации BY/112 1.0347" : "Протокола испытаний № 1182-Э испытательной лаборатории ООО «Белсерт-Тест», аттестат аккредитации BY/112 2.1219" }],
  signer: { name: kind === "cert" ? "И. Н. Савицкий" : "А. В. Ковальчук", role: kind === "cert" ? "Руководитель органа по сертификации" : "Директор" }, place: "Минск", date: day, qr: "tsouz.belgiss.by", stamp: { text: kind === "cert" ? "БЕЛСЕРТ-ТЕСТ" : f.supplier.name.toUpperCase() } });
/** The importer's application for the import of goods and the payment of indirect taxes (Договор о ЕАЭС, приложение № 18). */
function taxApplication(f) {
  const base = total(f), vat = Math.round(base * 0.22 * 100) / 100;
  return { issuer: { name: IMP.name, lines: [...IMP.addr, `ИНН ${IMP.inn}, КПП 771401001`], color: IMP.color }, title: "Заявление о ввозе товаров и уплате косвенных налогов",
    meta: [["№", "1"], ["Дата", ruDay(f.dates.tax)], ["Налоговый орган", "ИФНС России № 14 по г. Москве (7714)"], ["Отчетный период", "декабрь 2026 г."]],
    parties: [{ label: "Раздел 1. Налогоплательщик (покупатель)", lines: pty(IMP) }, { label: "Раздел 2. Продавец (Республика Беларусь)", lines: [f.supplier.name, ...f.supplier.addr, `УНП ${f.supplier.unp}`] }],
    table: { cols: [["Наименование товара"], ["Код ТН ВЭД ЕАЭС"], ["Кол-во", "r"], ["Налоговая база, руб.", "r"], ["НДС 22 %, руб.", "r"]], rows: f.lines.map((l) => [l.ru, l.hs, `${num(l.qty, 0)} шт.`, num(base), num(vat)]) },
    blocks: [{ heading: "Раздел 3. Документы", text: `Договор ${contractNo(f)}; счет-фактура (инвойс) ${f.invoiceNo} от ${ruDay(f.dates.inv)}; CMR ${f.cmr} от ${ruDay(f.dates.cmr)}; товары приняты на учет ${ruDay(f.dates.eta)}` },
      { heading: "Уплата НДС", text: `Платежное поручение № 4187 от ${ruDay(f.dates.tax)} на ${num(vat)} руб.` }],
    signer: { name: SIGNER.name, role: "Генеральный директор" }, place: "Москва", date: f.dates.tax, stamp: { text: IMP.name.toUpperCase() } };
}
/** The statistical form of the movement of goods, which the importer gives customs (ПП РФ № 891). */
function statForm(f) {
  return { issuer: { name: IMP.name, lines: [...IMP.addr, `ИНН ${IMP.inn}`], color: IMP.color }, title: "Статистическая форма учета перемещения товаров", subtitle: "Взаимная торговля с государствами — членами ЕАЭС",
    meta: [["Регистрационный номер", f.statNo], ["Дата", ruDay(f.dates.tax)], ["Направление", "ИМ (ввоз)"], ["Таможенный орган", "Московская таможня"]],
    parties: [{ label: "Получатель", lines: pty(IMP) }, { label: "Отправитель", lines: [f.supplier.name, ...f.supplier.addr, `УНП ${f.supplier.unp}`] }],
    table: { cols: [["Код ТН ВЭД ЕАЭС"], ["Страна происх."], ["Страна отправления"], ["Кол-во", "r"], ["Нетто, кг", "r"], ["Стоимость, руб.", "r"]], rows: f.lines.map((l) => [l.hs, "TR", "BY", `${num(l.qty, 0)} шт.`, num(l.net, 0), num(total(f))]) },
    blocks: [{ heading: "Документы", text: `Договор ${contractNo(f)}; инвойс ${f.invoiceNo}; CMR ${f.cmr}` }],
    signer: { name: SIGNER.name, role: "Генеральный директор" }, place: "Москва", date: f.dates.tax };
}

/** The air waybill, as the forwarder issues it as the carrier's agent. */
function airWaybillOf(f, { charges, handling, place }) {
  const g = sum(f.lines, "gross");
  return { issuer: { name: f.forwarder.name, lines: f.forwarder.addr, color: f.forwarder.color }, title: "Air Waybill", subtitle: "Not negotiable",
    meta: [["AWB No.", f.awb], ["Flight / date", `${f.flight} / ${enDay(f.dates.awb)}`], ["Airport of departure", f.from], ["Airport of destination", f.to]],
    parties: [{ label: "Shipper", lines: [f.supplier.name, ...f.supplier.addr] }, { label: "Consignee", lines: pty(IMP) }],
    table: { cols: [["Pieces", "r"], ["Gross weight, kg", "r"], ["Chargeable weight, kg", "r"], ["Nature and quantity of goods"]], rows: [[num(sum(f.lines, "packages"), 0), num(g, 0), num(Math.round(g * 1.25), 0), `${f.lines.map((l) => l.desc).join("; ")}. Marks: ${f.marks}`]] },
    blocks: [{ text: `${charges} Handling information: ${handling}` }],
    signer: { name: "Issuing carrier's agent", role: f.forwarder.name }, place, date: f.dates.awb, stamp: { text: `${f.forwarder.name.toUpperCase()} · AWB ISSUED` } };
}
/** The chamber's certificate of origin, non-preferential (Decree 2240: the origin shown to be no unfriendly state's). */
const ccpitOrigin = (f) => ({ issuer: { name: "China Council for the Promotion of International Trade, Guangdong Sub-Council", lines: ["Liuhua Road, Yuexiu District", "Guangzhou, China"], color: "#8a1c1c" },
  title: "Certificate of Origin", subtitle: "Non-preferential",
  meta: [["Certificate No.", f.cooNo], ["Issued", enDay(f.dates.coo)], ["Country of origin", "China"], ["Importing country", "Russian Federation"]],
  parties: [{ label: "1. Exporter", lines: [f.supplier.name, ...f.supplier.addr] }, { label: "2. Consignee", lines: pty(IMP) }, { label: "3. Means of transport and route", lines: [`By air, ${f.from} to ${f.to}`] }],
  table: { cols: [["Marks"], ["Description"], ["HS code"], ["Quantity", "r"], ["Invoice"]], rows: f.lines.map((l) => [f.marks, l.desc, l.hs.slice(0, 6), `${num(l.qty, 0)} pcs`, `${f.invoiceNo}, ${enDay(f.dates.inv)}`]) },
  cert: "It is hereby certified that the goods described above originate in the People's Republic of China.",
  signer: { name: "Certification officer", role: "CCPIT Guangdong" }, place: "Guangzhou", date: f.dates.coo, stamp: { text: "CCPIT GUANGDONG · CERTIFIED", color: "#8a1c1c" } });
/** Roszdravnadzor's registration certificate of the device, the importer its manufacturer's authorised representative. */
const regCertOf = (f) => ({ issuer: { name: "Федеральная служба по надзору в сфере здравоохранения (Росздравнадзор)", lines: ["Славянская пл., д. 4, стр. 1, Москва"], color: "#1f4e79" },
  title: "Регистрационное удостоверение на медицинское изделие", subtitle: f.regNo,
  meta: [["Номер", f.regNo], ["Дата государственной регистрации", ruDay(D(-640))], ["Срок действия", "бессрочно"], ["Класс потенциального риска", "2б"]],
  parties: [{ label: "Производитель", lines: [f.supplier.name, ...f.supplier.addr] }, { label: "Уполномоченный представитель производителя", lines: [IMP.name, ...IMP.addr] }],
  table: { cols: [["Наименование медицинского изделия"], ["Код ТН ВЭД ЕАЭС"]], rows: f.lines.map((l) => [`${l.ru}, ${l.model}, по ТУ производителя`, l.hs]) },
  blocks: [{ heading: "Вид медицинского изделия", text: "Медицинское изделие для диагностики in vitro; номенклатурная классификация: 222310" }],
  signer: { name: "Заместитель руководителя Росздравнадзора", role: "Росздравнадзор" }, place: "Москва", date: D(-640), qr: "roszdravnadzor.gov.ru" });

// ------------------------------------------------------------------ the documents, as each shipment sends them

const docs6 = [
  ["01 Proforma invoice.pdf", proforma(S6)],
  ["02 Commercial invoice.pdf", ownInvoice(S6)],
  ["03 Packing list.pdf", packingList(S6)],
  ["04 CMR.pdf", cmrOf(S6, { box13: `Таможня назначения: ${S6.post}. Пункт ввоза: таможенный пост МАПП Верхний Ларс, 10803040; таможенный транзит до таможни назначения. · Bestimmungszollstelle / Customs of destination: Lvovsky customs post 10132110, Moscow region`,
    docs: `Invoice ${S6.invoiceNo}, packing list ${S6.plNo}, certificate of conformity ЕАЭС RU С-${S6.certNo} (copy)`, route: `Türkiye – Georgia – ${S6.border} – customs transit – Lvovsky (Moscow region)`, place: "Bursa" })],
  ["05 Документы на транспортное средство.pdf", vehicleDocs(S6)],
  ["06 Транзитная декларация.pdf", transitDecl(S6, { at: "Таможенный пост МАПП Верхний Ларс", atCode: "10803040", to: "Львовский таможенный пост", toCode: "10132110", principal: [MARMARA.name, ...MARMARA.addr], transport: `Автомобиль ${S6.truck}, Турция; водитель ${S6.driver}`, seals: `Таможенная пломба ${S6.seal} на грузовом отсеке полуприцепа`, days: 5, from: "Турция" })],
  ["07 Требование об оплате (банк).pdf", bankDemand(S6, { ref: S6.demandRef, docs: [["CMR / Накладная CMR", S6.cmr], ["Certificate of conformity (copy) / Сертификат соответствия (копия)", `ЕАЭС RU С-${S6.certNo}`]] })],
  ["08 Внешнеторговый контракт.pdf", ownContract(S6)],
  ["09 Сертификат соответствия.pdf", cert(S6, { no: S6.certNo, reg: "ТР ТС 017/2011 «О безопасности продукции легкой промышленности»", day: D(-30) })],
];
// (one certificate for the lights' four regulations, as demo-3's: the rows for 9405 and 8539 52 ask a certificate under
// 004/2011, 020/2011 and 048/2019; 037/2016's declaration may be replaced by certification, as the applicant chooses, п. 25)
const LIGHT_REGS_SAID = "ТР ТС 004/2011, ТР ТС 020/2011, ТР ЕАЭС 037/2016, ТР ЕАЭС 048/2019";
const LIGHT_REGS = "ТР ТС 004/2011 «О безопасности низковольтного оборудования»; ТР ТС 020/2011 «Электромагнитная совместимость технических средств»; ТР ЕАЭС 037/2016 «Об ограничении применения опасных веществ в изделиях электротехники и радиоэлектроники»; ТР ЕАЭС 048/2019 «О требованиях к энергетической эффективности энергопотребляющих устройств»";
const docs7 = [
  ["01 Proforma invoice.pdf", proforma(S7)],
  ["02 Аккредитив (банк).pdf", fblCredit(S7)],
  ["03 Commercial invoice.pdf", ownInvoice(S7, { credit: S7.lc })],
  ["04 Packing list.pdf", packingList(S7)],
  ["05 Multimodal bill of lading FBL (Северный путь Логистик).pdf", fbl(S7)],
  ["06 Freight invoice (Северный путь Логистик).pdf", freightOf(S7, `Multimodal carriage ${S7.receipt} → ${S7.pod} (sea, ${S7.vessel} / ${S7.voyage}) → ${S7.delivery} (rail), 2 x 40' HC, FBL ${S7.bl}`)],
  ["07 Требование об оплате (банк).pdf", bankDemand(S7, { ref: S7.lc, own: S7.demandRef, docs: [["Multimodal bill of lading FBL, 3/3 originals / Мультимодальный коносамент, 3/3 оригинала", S7.bl]] })],
  ["08 Внешнеторговый контракт.pdf", ownContract(S7)],
  ["09 Сертификат соответствия.pdf", cert(S7, { no: S7.certNo, reg: LIGHT_REGS, day: D(-45) })],
  ["10 Транзитная декларация (Северный путь Логистик).pdf", transitDecl(S7, { at: "Турухтанный таможенный пост", atCode: "10216100", to: "Московский железнодорожный таможенный пост", toCode: "10132150", principal: [SEVPUT.ru, "Лиговский пр., д. 50, лит. Е, Санкт-Петербург"],
    transport: `Железная дорога: платформы ${S7.wagons.join(", ")}; контейнеры ${S7.containers.join(", ")}; станция назначения Ховрино (Московская ж. д.)`, seals: `Пломбы отправителя на контейнерах: ${S7.containers.map((c, i) => `${c} — ${S7.seals[i]}`).join("; ")}`, days: 8, from: "Китай" })],
];
const docs8 = [
  ["01 Proforma invoice.pdf", as(proforma(S8), { signer: { name: S8.signer, role: "Директор · Director" } })],
  ["02 Commercial invoice.pdf", as(ownInvoice(S8), { signer: { name: S8.signer, role: "Директор · Director" }, blocks: [...ownInvoice(S8).blocks.filter((x) => !/^Origin/.test(x.heading ?? "")),
    { heading: "Origin / Страна происхождения", text: `Goods of Turkish origin, manufactured by ${MAKER.name}, released for domestic consumption in the Republic of Belarus, declaration ${S8.relNo}. · Товары турецкого происхождения, изготовитель ${MAKER.name}, выпущены для внутреннего потребления в Республике Беларусь, ДТ ${S8.relNo}.` }] })],
  ["03 Packing list.pdf", as(packingList(S8), { signer: { name: S8.signer, role: "Директор · Director" } })],
  ["04 ДТ Республики Беларусь (выпуск для внутреннего потребления).pdf", belarusDeclaration(S8)],
  ["05 CMR.pdf", cmrOf(S8, { box13: `Товары ЕАЭС, выпущены для внутреннего потребления в Республике Беларусь, ДТ ${S8.relNo}. Перевозка в пределах таможенной территории ЕАЭС`,
    docs: `Invoice ${S8.invoiceNo}, packing list ${S8.plNo}, ДТ ${S8.relNo} (copy)`, route: "Минск – Орша – Смоленск – Москва", place: "Минск" })],
  ["06 Внешнеторговый контракт.pdf", ownContract(S8)],
  ["07 Сертификат соответствия.pdf", belarusConformity(cert(S8, { no: S8.certNo, reg: "" }), S8, { kind: "cert", no: S8.certNo, reg: "ТР ТС 004/2011 «О безопасности низковольтного оборудования»; ТР ТС 020/2011 «Электромагнитная совместимость технических средств»", scheme: "1с", day: S8.dates.cert })],
  ["08 Декларация о соответствии.pdf", belarusConformity(doconf(S8, { no: S8.doconfNo, reg: "" }), S8, { kind: "decl", no: S8.doconfNo, reg: "ТР ЕАЭС 037/2016 «Об ограничении применения опасных веществ в изделиях электротехники и радиоэлектроники»; ТР ЕАЭС 048/2019 «О требованиях к энергетической эффективности энергопотребляющих устройств»", scheme: "1д", day: S8.dates.cert })],
  ["09 Заявление о ввозе товаров и уплате косвенных налогов.pdf", taxApplication(S8)],
  ["10 Статистическая форма учета перемещения товаров.pdf", statForm(S8)],
];
const docs9 = [
  ["01 Proforma invoice.pdf", proforma(S9)],
  ["02 Commercial invoice.pdf", ownInvoice(S9)],
  ["03 Packing list.pdf", packingList(S9)],
  ["04 Certificate of origin (CCPIT).pdf", ccpitOrigin(S9)],
  ["05 Air waybill.pdf", airWaybillOf(S9, { charges: `Charges prepaid (${S9.incoterm} ${S9.place}).`, handling: "cosmetics, non-hazardous (no aerosols, no flammable liquids); keep dry.", place: "Guangzhou" })],
  ["06 Внешнеторговый контракт.pdf", ownContract(S9)],
  ["07 Декларация о соответствии.pdf", (() => { const d = doconf(S9, { no: S9.doconfNo, reg: "ТР ТС 009/2011 «О безопасности парфюмерно-косметической продукции»", scheme: "3д", day: D(-60), until: D(1765) });
    return as(d, { blocks: [d.blocks[0], { heading: "Декларация принята на основании", text: `Протокола испытаний № ${S9.doconfNo.split(".").pop().replace("/", "-")} испытательной лаборатории, аттестат аккредитации RA.RU.21АБ17; контракта ${contractNo(S9)}.` }],
      signer: { name: SIGNER.name, role: "Генеральный директор" }, place: "Москва" }); })()],
];
const docs10 = [
  ["01 Proforma invoice.pdf", proforma(S10)],
  ["02 Платежное поручение (SWIFT MT103).pdf", as(transfer(S10), { meta: [["Reference", S10.payRef], ...transfer(S10).meta.slice(1)], place: "Moscow", stamp: { text: "SEVERNY KAPITAL BANK · EXECUTED" } })],
  ["03 Commercial invoice.pdf", ownInvoice(S10)],
  ["04 Packing list.pdf", packingList(S10)],
  ["05 Air waybill (Северный путь Логистик).pdf", airWaybillOf(S10, { charges: `Charges collect (${S10.incoterm} ${S10.place}).`, handling: "in vitro diagnostic reagents, keep at 2–30 °C, do not freeze.", place: "Hangzhou" })],
  ["06 Freight invoice (Северный путь Логистик).pdf", freightOf(S10, `Air carriage ${S10.from} → ${S10.to}, air waybill ${S10.awb}, ${pk(sum(S10.lines, "packages"))}`)],
  ["07 Внешнеторговый контракт.pdf", ownContract(S10)],
  ["08 Регистрационное удостоверение (Росздравнадзор).pdf", regCertOf(S10)],
];

// ------------------------------------------------------------------ the select sheets

const importerAs = `Новая поставка, от имени ${IMP.name}`;
const UNIT = { pcs: "шт.", kg: "кг" }, LAND = { CN: "Китай", TR: "Турция" };
const dotted = (hs) => `${hs.slice(0, 4)} ${hs.slice(4, 6)} ${hs.slice(6, 9)} ${hs.slice(9)}`;
const lineRows = (f) => f.lines.map((l) => [`Строка: ${l.ru}`, `${l.hs}, ${ruNum(l.qty, 0)} ${UNIT[l.unit]} × ${f.currency} ${ruNum(l.price)}, ${pk(l.packages)}, нетто ${ruNum(l.net, 0)} кг, брутто ${ruNum(l.gross, 0)} кг, происхождение ${LAND[l.origin]}`]);
/** The goods step: each code, then what to tick under it, or that it asks nothing (the code alone settles its documents). */
const goodsRows = (f) => f.lines.filter((l, i, a) => a.findIndex((x) => x.hs === l.hs) === i).flatMap((l, i) => {
  const pick = f.picks.find(([hs]) => hs === l.hs);
  return [["Товары", i ? "Добавить еще товары" : "Найти товары", `${l.hs} (${l.ru})`],
    pick ? ["Товары", `Что представляют собой товары по коду ${dotted(l.hs)}?`, `Отметьте «${CHOICE[pick[1]]}» (Продолжить откроется после отметки)`]
      : ["Товары", `Код ${dotted(l.hs)}`, "Вопроса «Что представляют собой товары» нет: код сам определяет документы"]];
});
const supplierRows = (f, sup, made) => f.supplier.link
  ? [["Поставщик", "Кто ваш поставщик?", `«Новый поставщик»: ${f.supplier.en ?? f.supplier.name}, ${f.supplier.link}, страна ${sup}`], ...(made ? made : [])]
  : [["Поставщик", "Кто ваш поставщик?", `${f.supplier.name} (по вашим прежним поставкам), ${sup}`]];
const deal = (f, { sup, made, pay, books, how, doc, at, fwd, union, more = [] }) => [
  ...supplierRows(f, sup, made),
  ...goodsRows(f),
  ["Товары", "Приблизительная стоимость", `${f.currency} ${ruNum(total(f), 0)}`],
  ["Сделка", "Как перевозятся товары?", how],
  ["Сделка", "Условия поставки", `${f.incoterm} (${books})`],
  ["Сделка", `Как вы рассчитываетесь с компанией ${f.supplier.en ?? f.supplier.name}?`, pay],
  // (asked where the importer's bank pays: under a credit, or a collection against payment)
  ...(/Аккредитив|Против платежа/.test(pay) ? [["Сделка", "Финансирует ли поставку ваш банк?", "Без финансирования"]] : []),
  ...(doc ? [["Сделка", "Какой транспортный документ?", doc]] : []),
  ...more,
  ...(at ? [["Транспорт", "Место прибытия", at]] : [["Транспорт", "Место прибытия", "Не спрашивается: товары Союза из Беларуси не проходят таможенную границу"]]),
  ...(fwd ? [["Транспорт", "Ваш экспедитор, если вы его уже выбрали", fwd]] : []),
  ...(union ? [["Транспорт", "Когда поступают документы", "Пересылать автоматически"], ["Таможенный представитель", "Шага нет", "Товары Союза таможне не декларируются: таможенный представитель не выбирается"]]
    : [["Таможенный представитель", "Кто организует таможенное оформление?", `${BROKER} (ваш таможенный представитель)`], ["Таможенный представитель", "Когда поступают документы", "Пересылать автоматически"]]),
];
const after = "После прибытия товаров: таможенный представитель подписывает декларацию из проекта декларации и отмечает ее подачу с регистрационным номером ДТ; импортер отмечает выпуск, когда таможня его произведет.";
const dates = "Прибытие — сегодня: если Sila покажет другой день, в досье «Изменить даты» и укажите прибытие сегодняшним днем.";

const shipments = [
  { key: S6.key, docs: docs6, select: { title: S6.title, sub: `${S6.supplier.name} → ${IMP.name}. ${pk(sum(S6.lines, "packages"))}, ${S6.currency} ${ruNum(total(S6))}, автоперевозка Бурса – Верхний Ларс – Львовский таможенный пост (Московская обл.) под таможенным транзитом; документарное инкассо через ${ISSUING.ru}: документы против платежа.`, sections: [
    { heading: importerAs, rows: deal(S6, { sup: "Турция", pay: "Документарное инкассо, затем Против платежа (D/P)", books: "Перевозку бронирует поставщик", how: "Автотранспорт", doc: "Международная товарно-транспортная накладная (CMR)",
      at: "Львовский таможенный пост, Московская область", more: [["Транспорт", "Таможенный транзит", "Отдельного вопроса нет: пост внутренний, поэтому Sila сама запросит транзитную декларацию и документы на транспортное средство"]] }) },
    { heading: "Что Sila спросит позже", rows: [["Банк импортера", `${ISSUING.ru} (${ISSUING.email})`], ...lineRows(S6),
      ["CMR", `${S6.cmr}, ${S6.truck}, водитель ${S6.driver}, ${pk(sum(S6.lines, "packages"))}, брутто ${ruNum(sum(S6.lines, "gross"), 0)} кг, прибытие ${ruDay(S6.dates.eta)}; в графе 13 — таможня назначения Львовский таможенный пост, 10132110`],
      ["Документы на транспортное средство", `тягач ${S6.truck.split(" / ")[0]}, полуприцеп ${S6.truck.split(" / ")[1]}, водитель ${S6.driver}, в собственности перевозчика`],
      ["Транзитная декларация", `${S6.tdNo}, страна первого пункта ввоза — Россия, таможенный пост МАПП Верхний Ларс, код 10803040, пломба ${S6.seal}`],
      ["Инкассовое поручение (Uludağ, по ссылке)", `выручка на ${ULUDAG.account}, ${ULUDAG.bank}; комиссии за инкассо — за счет импортера; протест — нет; если оплата не поступила — продолжать хранить документы`],
      ["Сертификат соответствия", `ЕАЭС RU С-${S6.certNo}, ТР ТС 017/2011`], ["Даты", dates]] },
    { heading: "Кто загружает какой файл", rows: [[S6.supplier.name, "01 проформа-инвойс (после принятия заказа), 02 инвойс, 03 упаковочный лист; 04 CMR, 05 документы на транспортное средство, 06 транзитная декларация — от перевозчика (перевозчик не в Sila: «Кто направит документ?» → «Или загрузите сами»); затем передает документы в свой банк на инкассо"],
      [ISSUING.ru, "принимает инкассо, получает документы, 07 требование об оплате импортеру; выдает документы против платежа"], [IMP.name, `08 контракт (в форме — УНК ${unk(S6)}), 09 сертификат соответствия; оплачивает по требованию`], [BROKER, "принимает поставку, подписывает и подает декларацию"], ["Львовский таможенный пост", "видит досье до прибытия"]] },
    { heading: "Что Sila должна выявить", rows: [["Перекрестные проверки", "Все пройдены: суммы, места и вес в инвойсе, упаковочном листе и CMR совпадают, номера тягача и полуприцепа в CMR и документах на транспортное средство одни и те же"], ["Условия ввоза", "Уведомление о товарах, подлежащих обязательной маркировке («Честный знак»): сведения для импортера, не замечание к документам"], ["Транзит", "Товары ввезены через МАПП Верхний Ларс и следуют под таможенным транзитом до Львовского поста, где декларируются; номер транзитной декларации — предшествующий документ декларации"], ["Порядок", `Документы идут через банки: ${ISSUING.ru} выдает их импортеру против платежа. ${after}`]] },
  ] } },
  { key: S7.key, docs: docs7, select: { title: S7.title, sub: `${S7.supplier.name} → ${IMP.name}. ${pk(sum(S7.lines, "packages"))}, ${S7.currency} ${ruNum(total(S7))}, аккредитив ${S7.lc} на ${S7.currency} ${ruNum(S7.lcAmount)}; морем Нинбо – Санкт-Петербург (${S7.vessel} / ${S7.voyage}), далее железной дорогой под таможенным транзитом до станции Ховрино, контейнеры ${S7.containers.join(", ")}.`, sections: [
    { heading: importerAs, rows: deal(S7, { sup: "Китай", pay: "Аккредитив", books: "Перевозку бронируете вы", how: "Железная дорога", doc: "Мультимодальный коносамент", at: "Железнодорожные станции Москвы (выбрано само: при мультимодальном коносаменте другого места нет)",
      fwd: `${SEVPUT.ru}`, more: [["Транспорт", "Таможенный транзит", "Отдельного вопроса нет: мультимодальный коносамент до внутренней станции, поэтому Sila сама запросит транзитную декларацию"]] }) },
    { heading: "Что Sila спросит позже", rows: [["Банк-эмитент", `${ISSUING.ru} (${ISSUING.email})`], ...lineRows(S7),
      ["Аккредитив (выпускает банк)", `${S7.lc}, ${S7.currency} ${ruNum(S7.lcAmount)}, по проформе ${S7.proformaNo}; последняя дата отгрузки ${ruDay(D(-30))}, срок ${ruDay(D(30))}, срок представления 45 дней, частичные отгрузки не разрешены, коносамент приказу банка`],
      ["Мультимодальный коносамент", `${S7.bl}, ${S7.vessel} / ${S7.voyage}, отгрузка ${ruDay(S7.dates.bl)}, прибытие в Москву ${ruDay(S7.dates.eta)}, приказу ${ISSUING.name}, контейнеры ${S7.containers.map((c, i) => `${c} / ${S7.seals[i]}`).join(", ")}`],
      ["Транзитная декларация", `${S7.tdNo}, страна первого пункта ввоза — Россия, Турухтанный таможенный пост, код 10216100, пломбы ${S7.seals.join(", ")}`],
      ["Сертификат соответствия", `ЕАЭС RU С-${S7.certNo}`], ["Технические регламенты (в сертификате)", LIGHT_REGS_SAID], ["Даты", dates]] },
    { heading: "Кто загружает какой файл", rows: [[S7.supplier.name, "01 проформа-инвойс, 03 инвойс с номером аккредитива, 04 упаковочный лист"], [ISSUING.ru, "02 аккредитив; проверяет представленные документы; 07 требование об оплате импортеру"],
      [SEVPUT.ru, "05 мультимодальный коносамент (3 оригинала), 06 счет за фрахт, 10 транзитная декларация после прибытия судна в Санкт-Петербург"], [IMP.name, `08 контракт (в форме — УНК ${unk(S7)}), 09 сертификат соответствия`], [BROKER, "принимает поставку, подписывает и подает декларацию на Московском железнодорожном таможенном посту"]] },
    { heading: "Что Sila должна выявить", rows: [["Вопрос о товарах", "Коды 9405 42 003 9 и 8539 52 000 9 вопроса не задают: сертификат соответствия следует из кодов"], ["Перекрестные проверки", "Все пройдены: инвойс в пределах суммы аккредитива и с его номером, коносамент приказу банка, вес и места совпадают, номера контейнеров верны, пломбы в коносаменте и транзитной декларации одни и те же"], ["Условия ввоза", "Уведомление о товарах, подлежащих обязательной маркировке («Честный знак»): сведения для импортера, не замечание к документам"], ["Порядок", `Документы представляются в банк, банк их проверяет и выдает импортеру против оплаты. ${after}`]] },
  ] } },
  { key: S8.key, docs: docs8, select: { title: S8.title, sub: `${BELTD.name} (Минск) → ${IMP.name}. ${pk(sum(S8.lines, "packages"))}, ${S8.currency} ${ruNum(total(S8))}; холодильники турецкого производства (${MAKER.name}), выпущены для внутреннего потребления в Беларуси, — товары Союза: таможне не декларируются, импортер подает заявление о ввозе и уплате НДС и статистическую форму.`, sections: [
    { heading: importerAs, rows: deal(S8, { sup: "Беларусь", made: [["Поставщик", "Страна производства", "Турция (вместо Беларуси)"], ["Поставщик", "Откуда отгружаются товары?", "Беларусь"]], pay: "Открытый счет", books: "Перевозку бронирует поставщик", how: "Автотранспорт", doc: "Международная товарно-транспортная накладная (CMR)", union: true,
      more: [["Товары", "Валюта", "RUB"]] }) },
    { heading: "Что Sila спросит позже", rows: [...lineRows(S8).map(([k, v]) => [k, v.replace("происхождение Турция", "происхождение Турция, изготовитель " + MAKER.name)]),
      ["ДТ страны, в которой выпущены товары", `${S8.relNo}, Беларусь, процедура 40, выпуск ${ruDay(S8.dates.rel)}`],
      ["CMR", `${S8.cmr}, ${S8.truck}, ${pk(sum(S8.lines, "packages"))}, брутто ${ruNum(sum(S8.lines, "gross"), 0)} кг, прибытие ${ruDay(S8.dates.eta)}`],
      ["Сертификат соответствия", `ЕАЭС BY С-${S8.certNo}, ТР ТС 004/2011, ТР ТС 020/2011; заявитель ${BELTD.name}`], ["Декларация о соответствии", `ЕАЭС N BY Д-${S8.doconfNo}, ТР ЕАЭС 037/2016, ТР ЕАЭС 048/2019; заявитель ${BELTD.name}`],
      ["Заявление о ввозе и статистическая форма", `после прибытия; НДС 22 % с ${S8.currency} ${ruNum(total(S8))}; статистическая форма ${S8.statNo}`], ["Даты", dates]] },
    { heading: "Кто загружает какой файл", rows: [[BELTD.name, "01 проформа-инвойс (после принятия заказа), 02 инвойс, 03 упаковочный лист, 04 ДТ Беларуси, 05 CMR (перевозчик не в Sila: «Или загрузите сами»)"], [IMP.name, `06 контракт (в форме — УНК ${unk(S8)}), 07 сертификат соответствия, 08 декларация о соответствии; после прибытия 09 заявление о ввозе товаров и уплате косвенных налогов, 10 статистическая форма`]] },
    { heading: "Что Sila должна выявить", rows: [["Вопрос о товарах", "По коду 8418 10 200 1 — «Ничего из перечисленного»: бытовые холодильники не технологическое оборудование для торговли и общественного питания (ТР ТС 010/2011, п. 60), декларация по 010/2011 не нужна"],
      ["Перекрестные проверки", "Все пройдены: суммы, места и вес в инвойсе, упаковочном листе и CMR совпадают; ДТ Беларуси показывает процедуру 40, так что товары — товары Союза"], ["Заявитель", `Ожидаемое предупреждение: заявитель сертификата и декларации — ${BELTD.name}, не импортер и не изготовитель, а Sila не может сама установить, что он уполномочен изготовителем. В обоих документах он так и назван (договор с ${MAKER.name}): документы верны`],
      ["Условия ввоза", "Уведомление о запрете ввоза озоноразрушающих веществ и содержащей их продукции (Решение Коллегии ЕЭК № 30): сведения, хладагент холодильников R600a к ним не относится"], ["Порядок", "Таможенной декларации нет: после прибытия импортер загружает заявление о ввозе товаров и уплате косвенных налогов и статистическую форму, и досье завершено"]] },
  ] } },
  { key: S9.key, docs: docs9, select: { title: S9.title, sub: `${S9.supplier.name} → ${IMP.name}. ${pk(sum(S9.lines, "packages"))}, ${S9.currency} ${ruNum(total(S9))}, авиаперевозка Гуанчжоу – Шереметьево, накладная ${S9.awb}; открытый счет.`, sections: [
    { heading: importerAs, rows: deal(S9, { sup: "Китай", pay: "Открытый счет", books: "Перевозку бронирует поставщик", how: "Воздух", at: "Аэропорт Шереметьево" }) },
    { heading: "Что Sila спросит позже", rows: [...lineRows(S9), ["Авиагрузовая накладная", `${S9.awb}, рейс ${S9.flight}, ${ruDay(S9.dates.awb)}, ${pk(sum(S9.lines, "packages"))}, брутто ${ruNum(sum(S9.lines, "gross"), 0)} кг, прибытие ${ruDay(S9.dates.eta)}`],
      ["Сертификат о происхождении", `${S9.cooNo}, CCPIT Guangdong, ${ruDay(S9.dates.coo)}, общей формы`], ["Декларация о соответствии", `ЕАЭС N RU Д-${S9.doconfNo}, ТР ТС 009/2011, заявитель ${IMP.name}`], ["Даты", dates]] },
    { heading: "Кто загружает какой файл", rows: [[S9.supplier.name, `01 проформа-инвойс (после принятия заказа), 02 инвойс, 03 упаковочный лист, 04 сертификат о происхождении, 05 авиагрузовая накладная от своего экспедитора ${SKYLINE.name} (не в Sila: «Или загрузите сами»)`], [IMP.name, `06 контракт (в форме — УНК ${unk(S9)}), 07 декларация о соответствии`], [BROKER, "принимает поставку, подписывает и подает декларацию"], ["Таможенный пост Аэропорт Шереметьево (грузовой)", "видит досье до прибытия"]] },
    { heading: "Что Sila должна выявить", rows: [["Вопрос о товарах", "Коды 3304 99 000 0 и 3304 10 000 0: отмечена декларация по ТР ТС 009/2011, ее Sila и запрашивает; средства индивидуальной защиты (ТР ТС 019/2011) не отмечены"],
      ["Перекрестные проверки", "Все пройдены: суммы, места и вес в инвойсе, упаковочном листе и авианакладной совпадают, сертификат о происхождении на этот инвойс"], ["Происхождение", "Косметика входит в перечень ПП РФ № 2240: сертификат о происхождении подтверждает китайское происхождение, пошлина по ЕТТ"], ["Условия ввоза", "Уведомление о товарах, подлежащих обязательной маркировке («Честный знак»): сведения для импортера, не замечание к документам"], ["Порядок", after]] },
  ] } },
  { key: S10.key, docs: docs10, select: { title: S10.title, sub: `${S10.supplier.name} → ${IMP.name}. ${pk(sum(S10.lines, "packages"))}, ${S10.currency} ${ruNum(total(S10))}, перевозку бронирует экспедитор импортера ${SEVPUT.ru}: авиаперевозка Ханчжоу – Шереметьево; предоплата.`, sections: [
    { heading: importerAs, rows: deal(S10, { sup: "Китай", pay: "Предоплата", books: "Перевозку бронируете вы", how: "Воздух", at: "Аэропорт Шереметьево", fwd: `${SEVPUT.ru}` }) },
    { heading: "Что Sila спросит позже", rows: [...lineRows(S10), ["Предоплата", `перечислена ${ruDay(S10.dates.pay)}, ${S10.currency} ${ruNum(total(S10))}, платежное поручение ${S10.payRef}`],
      ["Авиагрузовая накладная", `${S10.awb}, рейс ${S10.flight}, ${ruDay(S10.dates.awb)}, ${pk(sum(S10.lines, "packages"))}, брутто ${ruNum(sum(S10.lines, "gross"), 0)} кг, прибытие ${ruDay(S10.dates.eta)}`],
      ["Регистрационное удостоверение", `${S10.regNo}, Росздравнадзор, бессрочно; уполномоченный представитель производителя — ${IMP.name}`], ["Даты", dates]] },
    { heading: "Кто загружает какой файл", rows: [[S10.supplier.name, "01 проформа-инвойс, 03 инвойс, 04 упаковочный лист"], [IMP.name, `02 платежное поручение (при отметке предоплаты), 07 контракт (в форме — УНК ${unk(S10)}), 08 регистрационное удостоверение`], [SEVPUT.ru, "05 авиагрузовая накладная, 06 счет за фрахт"], [BROKER, "принимает поставку, подписывает и подает декларацию"]] },
    { heading: "Что Sila должна выявить", rows: [["Вопрос о товарах", "По коду 3822 19 000 9 отмечено «Медицинское изделие»: Sila запрашивает регистрационное удостоверение Росздравнадзора"],
      ["Перекрестные проверки", "Все пройдены: инвойс равен проформе и оплате, платеж на счет из проформы, места и вес совпадают с авианакладной"], ["Порядок", after]] },
  ] } },
];

const readme = `# Пакет для аккаунта User: поставки 6–10

Сайт: https://sila-ru.onrender.com, вход user / User. Импортер: ${IMP.name} (ИНН ${IMP.inn}, ОГРН ${IMP.ogrn});
таможенный представитель: ${BROKER}; банк импортера: ${ISSUING.ru}. Стороны из вашего аккаунта: ${NINGBO.name},
${SEVPUT.ru}, ${ISSUING.ru}; новые поставщики приглашаются по ссылке: ${ULUDAG.name}, ${BELTD.name}, ${LANTING.name},
${CLEARVIEW.name}. Таможня — Львовский таможенный пост, Московский железнодорожный таможенный пост и таможенный пост
Аэропорт Шереметьево (грузовой). Ошибок в документах нет: каждая поставка проходит до выпуска.

С 17 декабря шаг «Товары» по каждому коду, документы для которого код сам не определяет, спрашивает, что представляют
собой товары: «Продолжить» откроется только после отметки. В каждом «00 Что выбрать.pdf» сказано, что отметить по
каждому коду или что вопроса нет.

Даты: прибытие каждой поставки — день печати пакета. Если прогоняете позже, в досье «Изменить даты» и укажите прибытие
сегодняшним днем.

В каждой папке «00 Что выбрать.pdf»: что выбрать при открытии поставки, что Sila спросит позже, кто загружает какой файл.
Документы пронумерованы в порядке направления.

## ${S6.title}

${S6.supplier.name}, постельное белье и махровые полотенца, CPT Москва; автоперевозка из Бурсы, ввоз через МАПП Верхний
Ларс и таможенный транзит до Львовского таможенного поста (Московская обл.), где товары декларируются: CMR с таможней
назначения в графе 13, документы на транспортное средство, транзитная декларация. Документарное инкассо через
${ISSUING.ru}, документы против платежа. На шаге «Товары» по обоим кодам — сертификат по ТР ТС 017/2011.

## ${S7.title}

${S7.supplier.name}, светодиодные светильники и лампы, FCA Нинбо, аккредитив ${ISSUING.ru}. Один мультимодальный
коносамент FIATA FBL экспедитора ${SEVPUT.ru}: морем до Санкт-Петербурга, далее железной дорогой под таможенным транзитом
до станции Ховрино; транзитную декларацию подает экспедитор. Вопроса о товарах по этим кодам нет.

## ${S8.title}

${BELTD.name} (Минск) продает холодильники турецкого производства, выпущенные для внутреннего потребления в Беларуси:
товары Союза, таможенного декларирования и таможенного представителя нет; ДТ Беларуси (процедура 40), затем заявление о
ввозе товаров и уплате косвенных налогов и статистическая форма. На шаге «Товары» — «Ничего из перечисленного».
Транзит через Россию в другое государство ЕАЭС (Турция → Минск) платформа не открывает (RL-04 отложен владельцем),
поэтому здесь ближайшее, что она открывает: ввоз из государства ЕАЭС.

## ${S9.title}

${S9.supplier.name}, крем для лица и губная помада, CPT Шереметьево, открытый счет; на шаге «Товары» по обоим кодам —
декларация по ТР ТС 009/2011; сертификат о происхождении CCPIT (ПП РФ № 2240).

## ${S10.title}

${S10.supplier.name}, экспресс-тесты на грипп A/B для диагностики in vitro, FCA Ханчжоу, предоплата; авиаперевозку
бронирует ${SEVPUT.ru}. На шаге «Товары» — «Медицинское изделие»: регистрационное удостоверение Росздравнадзора.
`;

if (require.main === module) {
  const out = path.resolve(process.argv[2] ?? "user-6-10");
  writePack({ out, readme, shipments }).then((zip) => console.log(`written: ${out} and ${zip}`), (e) => { console.error(e.message); process.exit(1); });
}
module.exports = { S6, S7, S8, S9, S10, shipments, CHOICE, MAKER, BELTD, unk };
