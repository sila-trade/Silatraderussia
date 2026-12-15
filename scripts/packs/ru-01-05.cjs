// Manual runs 01 to 05, each a step harder than the last, on the parties of the live runs (web/tests/e2e-live/parties.cjs):
// ООО «Балтика Фудс Трейдинг» imports, cleared by ООО «Оазис Таможенный Брокер»; customs at Saint Petersburg, the
// airport, Verkhny Lars and Zabaikalsk. Each supplier, its forwarder and its bank work from their links. Each planted
// defect is one a fixed rule in Sila checks, beside its corrected copy:
//  01 (easy) office desks from Ningbo by sea, FOB, open account, a sea waybill: line 2 of the invoice says 14 040
//     where 145 × 72 is 10 440 (the digits swapped);
//  02 (easy) Wi-Fi routers from Shenzhen by air, FCA, paid in advance: the air waybill's gross weight (486 kg) isn't
//     the packing list's (468 kg);
//  03 (medium) towels from Denizli by road through Verkhny Lars, CPT, documents against payment through the importer's
//     bank: the CMR note counts 280 packages where the invoice and packing list have 300;
//  04 (medium) black pepper from Vietnam by sea, CIF, documents against acceptance, a paper bill of lading through the banks:
//     the certificate of origin (form EAV) names another invoice, so the EAEU–Vietnam preference isn't shown;
//  05 (hard) LED lamps from China by rail through Zabaikalsk, DAP, under the importer's bank's letter of credit: the
//     invoice is over the credit's amount; the bank refuses, the supplier corrects it and presents again.
// Everything is made up. The pack's layout is kit.cjs's (README.md in this folder).
//   node scripts/packs/ru-01-05.cjs <out dir>   (writes <out dir> and <out dir>.zip)
const path = require("path");
const { num, ruNum, container, awb, sum, ruDay, enDay, writePack, dayFrom, PRINT_DAY, fresh } = require("./kit.cjs");

// every date counted from the day the pack is printed (PACK_DAY, else today): what is sent is dated that day or before,
// as Sila takes no document dated ahead of the day it is sent; only the arrivals lie ahead
const D = (n) => dayFrom(PRINT_DAY, n);

// ------------------------------------------------------------------ the parties (the live runs', on the local site)

const IMP = { name: "ООО «Балтика Фудс Трейдинг»", en: "Baltika Foods Trading LLC", addr: ["ул. Ленина, д. 12, офис 4", "Котляково, Россия"], inn: "7874122301", ogrn: "1127847412230", color: "#1f5f8b", bank: "ПАО «Банк «Санкт-Петербург»", bic: "JSBSRU2P" };
const BROKER = "ООО «Оазис Таможенный Брокер»";
// (the importer's bank: one of the banks licensed in Russia Sila offers (web/src/lib/sila/banks.ts), its contact at a
// .example address, as the live runs name theirs)
const ISSUING = { name: "Bank Saint Petersburg PJSC", ru: "ПАО «Банк «Санкт-Петербург»", addr: ["Malookhtinsky pr., 64, lit. A", "Saint Petersburg, Russia"], color: "#123f7a", bic: "JSBSRU2P", email: "tradefinance@bspb.example" };
const pty = (o) => [o.en ? `${o.en} (${o.name})` : o.name, ...(o.addr ?? []), o.inn ? `INN ${o.inn}, OGRN ${o.ogrn}` : ""].filter(Boolean);
const money = (f, v) => `${f.currency} ${num(v)}`;
const lineAmt = (l) => Math.round(l.qty * l.price * 100) / 100;
const total = (f, lines = f.lines) => lines.reduce((a, l) => a + (l.amount ?? lineAmt(l)), 0);

// ------------------------------------------------------------------ the five shipments

const S1 = {
  key: "01-stoly-more-otkrytyj-schet", title: "01. Письменные столы морем, открытый счет (легкая)", goods: "письменные столы",
  supplier: { name: "Ningbo Haishu Office Furniture Co., Ltd.", addr: ["No. 88 Yinxian Avenue, Haishu District", "Ningbo, Zhejiang, China"], email: "export@nhof.example", color: "#9c3d1a", bank: "Bank of China, Ningbo Branch", swift: "BKCHCNBJ92A", account: "3586 2210 4471" },
  forwarder: { name: "Ningbo Ocean Link Logistics Co., Ltd.", addr: ["Room 1208, 6 Zhongshan East Road", "Ningbo, China"], email: "ops@nolink.example", color: "#0f4c5c" },
  carrier: { name: "COSCO Shipping Lines Co., Ltd.", addr: ["378 Dong Da Ming Road", "Shanghai, China"], color: "#174a7c" },
  incoterm: "FOB", place: "Ningbo", currency: "USD", pol: "Ningbo (CNNBO)", pod: "Big Port Saint Petersburg (RULED)",
  vessel: "COSCO ARIES", voyage: "071W", container: container("CSNU", "641220"), seal: fresh("CN7718204"), bl: fresh("COSU6412207714"),
  proformaNo: fresh("NHOF-PI-26-1207"), invoiceNo: fresh("NHOF-INV-26-1207"), plNo: fresh("NHOF-PL-26-1207"), marks: "BALTIKA / SPB / NHOF-1207 / 1-305",
  lines: [
    { desc: "Steel office desks, 140 x 70 cm", ru: "столы письменные металлические", hs: "9403105100", unit: "pcs", qty: 160, price: 96, packages: 160, net: 4480, gross: 5120 },
    { desc: "Wooden office desks with drawers, 120 x 60 cm", ru: "столы письменные деревянные с ящиками", hs: "9403301100", unit: "pcs", qty: 145, price: 72, packages: 145, net: 3770, gross: 4350 },
  ],
  badAmount: 14040, freight: 2850,
  dates: { pi: D(-1), inv: D(0), bl: D(0), eta: D(28), fi: D(0) },
};
const S2 = {
  key: "02-routery-avia-predoplata", title: "02. Wi-Fi роутеры авиатранспортом, предоплата (легкая)", goods: "Wi-Fi роутеры",
  supplier: { name: "Shenzhen Linkwave Networks Co., Ltd.", addr: ["Block B, 18 Keji South Road, Nanshan", "Shenzhen, Guangdong, China"], email: "sales@linkwave.example", color: "#00695c", bank: "China Merchants Bank, Shenzhen Branch", swift: "CMBCCNBS", account: "7559 0412 3318" },
  forwarder: { name: "Pearl River Air Logistics Ltd.", addr: ["Unit 5, Bao'an Airport Logistics Park", "Shenzhen, China"], email: "air@pearlriver.example", color: "#3b4a8c" },
  incoterm: "FCA", place: "Shenzhen Bao'an Airport", currency: "USD", from: "Shenzhen Bao'an (SZX)", to: "Moscow Sheremetyevo (SVO)",
  flight: "SU 205", awb: awb("555", 2604117), packages: 52,
  proformaNo: fresh("LW-PI-26-0912"), invoiceNo: fresh("LW-INV-26-0912"), plNo: fresh("LW-PL-26-0912"), marks: "BALTIKA / SVO / LW-0912 / 1-52",
  lines: [
    { desc: "Wi-Fi 6 routers, model LW-AX3000", ru: "Wi-Fi роутеры", hs: "8517620009", unit: "pcs", qty: 800, price: 38.5, packages: 40, net: 352, gross: 384, model: "LW-AX3000" },
    { desc: "Wi-Fi 6 access points, model LW-AP1800", ru: "точки доступа Wi-Fi", hs: "8517620009", unit: "pcs", qty: 240, price: 54, packages: 12, net: 74, gross: 84, model: "LW-AP1800" },
  ],
  badGross: 486, freight: 1960,
  dates: { pi: D(-4), pay: D(-3), inv: D(-2), awb: D(-1), fi: D(-1), eta: D(1) },
};
const S3 = {
  key: "03-polotenca-avto-inkasso-dp", title: "03. Махровые полотенца автотранспортом, документы против платежа (средняя)", goods: "махровые полотенца",
  supplier: { name: "Denizli Havlu Tekstil A.Ş.", addr: ["Organize Sanayi Bölgesi, 7. Cadde No: 14", "Denizli, Türkiye"], email: "export@denizlihavlu.example", color: "#7b1f4b", bank: "Türkiye İş Bankası A.Ş., Denizli Branch", swift: "ISBKTRIS", account: "TR29 0006 4000 0011 2345 6789 01" },
  carrier: { name: "Anatolia Road Freight Ltd. Şti.", addr: ["Akçeşme Mah. 3. Sokak No: 9", "Denizli, Türkiye"], email: "trucks@anatoliaroad.example", color: "#5b4a1f" },
  incoterm: "CPT", place: "Moscow", currency: "USD", from: "Denizli, Türkiye", to: "Moscow, Russia", border: "Verkhny Lars road crossing",
  cmr: fresh("TR-CMR-26-55180"), truck: "20 ADR 518 / 20 ADT 044", proformaNo: fresh("DHT-PI-26-0388"), invoiceNo: fresh("DHT-INV-26-0388"), plNo: fresh("DHT-PL-26-0388"), marks: "BALTIKA / MOW / DHT-0388 / 1-300",
  lines: [
    { desc: "Cotton terry towels, 70 x 140 cm, 500 g/m2", ru: "полотенца махровые хлопчатобумажные", hs: "6302600000", unit: "pcs", qty: 6000, price: 4.9, packages: 200, net: 2940, gross: 3120 },
    { desc: "Cotton terry hand towels, 50 x 90 cm", ru: "полотенца для рук махровые", hs: "6302600000", unit: "pcs", qty: 6000, price: 2.35, packages: 100, net: 1350, gross: 1440 },
  ],
  badPackages: 280,
  dates: { pi: D(-4), inv: D(-2), cmr: D(-1), eta: D(5) },
};
const S4 = {
  key: "04-perets-more-inkasso-da", title: "04. Черный перец морем, документы против акцепта (средняя)", goods: "черный перец",
  supplier: { name: "Mekong Delta Spice Export JSC", addr: ["68 Tran Hung Dao, Ninh Kieu District", "Can Tho, Vietnam"], email: "export@mekongspice.example", color: "#2e6b1f", bank: "Vietcombank, Can Tho Branch", swift: "BFTVVNVX", account: "0111 0004 22891" },
  carrier: { name: "Saigon Ocean Lines Co., Ltd.", addr: ["2 Ton Duc Thang, District 1", "Ho Chi Minh City, Vietnam"], color: "#0d5c63", email: "docs@saigonocean.example" },
  insurer: { name: "Bao Viet Insurance Corporation", addr: ["104 Tran Hung Dao", "Hanoi, Vietnam"], color: "#a1271f" },
  incoterm: "CIF", place: "Saint Petersburg", currency: "USD", pol: "Cat Lai, Ho Chi Minh City (VNCLI)", pod: "Big Port Saint Petersburg (RULED)",
  vessel: "SAIGON PRIDE", voyage: "2650N", containers: [container("SOLU", "265011"), container("SOLU", "265012")], seals: ["VN50122", "VN50123"], bl: fresh("SOLU26CLI08812"),
  proformaNo: fresh("MDS-PI-26-0441"), invoiceNo: fresh("MDS-INV-26-0441"), plNo: fresh("MDS-PL-26-0441"), cooNo: fresh("VN-RU 26/04/0812"), phytoNo: fresh("VN-PHYTO-26-118402"), insNo: fresh("BV-MC-26-77304"), draft: fresh("MDS-BE-26-0441"),
  marks: "BALTIKA / SPB / MDS-0441 / 1-780",
  lines: [
    { desc: "Vietnamese black pepper, whole, neither crushed nor ground, 550 g/l, 50 kg bags", ru: "перец черный, не дробленый и не молотый", hs: "0904110000", unit: "kg", qty: 39000, price: 6.4, packages: 780, net: 39000, gross: 39390 },
  ],
  dates: { pi: D(-6), inv: D(-4), coo: D(-3), phyto: D(-3), bl: D(-2), ins: D(-3), eta: D(36) },
};
const S5 = {
  key: "05-svetilniki-zhd-akkreditiv", title: "05. Светодиодные светильники по железной дороге, аккредитив (сложная)", goods: "светодиодные светильники",
  supplier: { name: "Ningbo Brightway Lighting Co., Ltd.", addr: ["No. 15 Xingye Road, Beilun", "Ningbo, Zhejiang, China"], email: "export@brightway.example", color: "#b8860b", bank: "Bank of China, Ningbo Branch", swift: "BKCHCNBJ92A", account: "3586 2210 9918" },
  carrier: { name: "Manzhouli Rail Logistics Co., Ltd.", addr: ["12 Station Road", "Manzhouli, Inner Mongolia, China"], color: "#4a2f73", email: "rail@manzhouli.example" },
  incoterm: "DAP", place: "Zabaikalsk", currency: "USD", from: "Manzhouli station, China", to: "Zabaikalsk station, Russia",
  smgs: fresh("ZBK-26-117042"), wagon: "Wagon 5321 8840", lc: fresh("BSPB-ILC-26-005512"), lcAmount: 46800,
  proformaNo: fresh("BW-PI-26-0501"), invoiceNo: fresh("BW-INV-26-0501"), plNo: fresh("BW-PL-26-0501"), marks: "BALTIKA / ZBK / BW-0501 / 1-240",
  lines: [
    { desc: "LED panel lights 600 x 600 mm, 40 W", ru: "светильники светодиодные потолочные", hs: "9405420039", unit: "pcs", qty: 2400, price: 19.5, packages: 240, net: 6240, gross: 6860 },
  ],
  badPrice: 19.95,
  dates: { pi: D(-6), lc: D(-5), inv: D(-3), smgs: D(-2), eta: D(10) },
};

// ------------------------------------------------------------------ the documents, as their issuers print them

const supplierHead = (f) => ({ name: f.supplier.name, lines: f.supplier.addr, color: f.supplier.color });
const goodsRows = (f, lines = f.lines) => lines.map((l, i) => [String(i + 1), `${l.ru[0].toUpperCase()}${l.ru.slice(1)} / ${l.desc}`, l.hs, l.origin ?? f.origin ?? "CN", `${num(l.qty, 0)} ${l.unit}`, num(l.price), num(l.amount ?? lineAmt(l))]);
const goodsCols = (f) => [["№"], ["Наименование товара / Description"], ["Код ТН ВЭД / HS code"], ["Страна происх. / Origin"], ["Кол-во / Quantity", "r"], [`Цена / Price, ${f.currency}`, "r"], [`Сумма / Amount, ${f.currency}`, "r"]];

function proforma(f) {
  return { issuer: supplierHead(f), title: "Proforma Invoice", titleRu: "Проформа-инвойс", meta: [["No. / №", f.proformaNo], ["Date / Дата", enDay(f.dates.pi)], ["Terms / Условия поставки", `${f.incoterm} ${f.place} (Incoterms 2020)`], ["Currency / Валюта", f.currency]],
    parties: [{ label: "Seller / Продавец", lines: [f.supplier.name, ...f.supplier.addr] }, { label: "Buyer / Покупатель", lines: pty(IMP) }],
    table: { cols: goodsCols(f), rows: goodsRows(f), foot: [{ text: "Итого / Total", span: 6 }, num(total(f))] },
    blocks: [{ heading: "Payment / Оплата", text: f.payment }, { heading: "Beneficiary's bank / Банк получателя", text: `${f.supplier.bank}, SWIFT ${f.supplier.swift}, account ${f.supplier.account}` }],
    signer: { name: f.signer ?? "Wang Lei", role: "Sales Director" }, place: f.supplier.addr.at(-1), date: f.dates.pi, stamp: { text: f.supplier.name.toUpperCase() } };
}
function invoice(f, { lines = f.lines, credit, origin = true } = {}) {
  return { issuer: supplierHead(f), title: "Commercial Invoice", titleRu: "Инвойс", meta: [["No. / №", f.invoiceNo], ["Date / Дата", enDay(f.dates.inv)], ["Terms / Условия поставки", `${f.incoterm} ${f.place} (Incoterms 2020)`], ["Currency / Валюта", f.currency]],
    meta2: [["Contract / Контракт №", contractNo(f)], ...(credit ? [["Letter of credit / Аккредитив", credit]] : [])],
    parties: [{ label: "Seller / Продавец", lines: [f.supplier.name, ...f.supplier.addr] }, { label: "Buyer, consignee / Покупатель, грузополучатель", lines: pty(IMP) }],
    table: { cols: goodsCols(f), rows: goodsRows(f, lines), foot: [{ text: "Итого / Total", span: 6 }, num(total(f, lines))] },
    blocks: [
      { heading: "Packages, weights and marks / Места, вес, маркировка", text: `${num(sum(lines, "packages"), 0)} packages, net ${num(sum(lines, "net"), 0)} kg, gross ${num(sum(lines, "gross"), 0)} kg. Marks: ${f.marks}` },
      ...(origin ? [{ heading: "Origin / Страна происхождения", text: `We certify that the goods are of ${f.originName ?? "Chinese"} origin, manufactured by the seller.` }] : []),
      { heading: "Beneficiary's bank / Банк получателя", text: `${f.supplier.bank}, SWIFT ${f.supplier.swift}, account ${f.supplier.account}` },
    ],
    signer: { name: f.signer ?? "Wang Lei", role: "Sales Director" }, place: f.supplier.addr.at(-1), date: f.dates.inv, stamp: { text: f.supplier.name.toUpperCase() } };
}
function packingList(f) {
  // (food's packing list gives each line's batch, production date and expiry: what its certificates are matched to)
  const batched = f.lines.some((l) => l.batch);
  return { issuer: supplierHead(f), title: "Packing List", titleRu: "Упаковочный лист", meta: [["No. / №", f.plNo], ["Date / Дата", enDay(f.dates.inv)], ["Invoice / Инвойс", f.invoiceNo], ["Marks / Маркировка", f.marks]],
    parties: [{ label: "Seller / Продавец", lines: [f.supplier.name, ...f.supplier.addr] }, { label: "Consignee / Грузополучатель", lines: pty(IMP) }],
    table: { cols: [["№"], ["Наименование товара / Description"], ["Код ТН ВЭД / HS code"], ...(batched ? [["Партия / Batch"], ["Выработано / Produced"], ["Годен до / Best before"]] : []), ["Кол-во / Quantity", "r"], ["Мест / Packages", "r"], ["Нетто, кг / Net, kg", "r"], ["Брутто, кг / Gross, kg", "r"]],
      rows: f.lines.map((l, i) => [String(i + 1), `${l.ru[0].toUpperCase()}${l.ru.slice(1)} / ${l.desc}`, l.hs, ...(batched ? [l.batch ?? "", l.produced ? enDay(l.produced) : "", l.expires ? enDay(l.expires) : ""] : []), `${num(l.qty, 0)} ${l.unit}`, num(l.packages, 0), num(l.net, 0), num(l.gross, 0)]),
      foot: [{ text: "Итого / Total", span: batched ? 7 : 4 }, num(sum(f.lines, "packages"), 0), num(sum(f.lines, "net"), 0), num(sum(f.lines, "gross"), 0)] },
    signer: { name: f.signer ?? "Wang Lei", role: "Sales Director" }, place: f.supplier.addr.at(-1), date: f.dates.inv };
}
function seaDoc(f, { kind, consignee, containers, seals }) {
  const p = sum(f.lines, "packages"), g = sum(f.lines, "gross");
  return { issuer: { name: f.carrier.name, lines: f.carrier.addr, color: f.carrier.color }, title: kind,
    meta: [["No.", f.bl], ["Vessel / voyage", `${f.vessel} / ${f.voyage}`], ["Port of loading", f.pol], ["Port of discharge", f.pod]],
    meta2: [["Shipped on board", enDay(f.dates.bl)], ["Freight", /^C/.test(f.incoterm) ? "Prepaid" : "Collect"], ["Originals", kind === "Sea Waybill" ? "None (non-negotiable)" : "3/3"]],
    parties: [{ label: "Shipper", lines: [f.supplier.name, ...f.supplier.addr] }, { label: "Consignee", lines: consignee }, { label: "Notify party", lines: pty(IMP) }],
    table: { cols: [["Container / seal"], ["Packages", "r"], ["Description"], ["Gross, kg", "r"]], rows: containers.map((c, i) => [`${c} / ${seals[i]}`, num(Math.round(p / containers.length), 0), i ? "(continued)" : `${f.lines.map((l) => l.desc).join("; ")}. Marks: ${f.marks}`, num(Math.round(g / containers.length), 0)]),
      foot: [{ text: "Total" }, num(p, 0), "", num(g, 0)] },
    signer: { name: "As agent for the carrier", role: f.carrier.name }, place: f.pol.split(" (")[0], date: f.dates.bl, stamp: { text: `${f.carrier.name.toUpperCase()} · SHIPPED ON BOARD` } };
}
function freightInvoice(f, who, amount, ref, transport) {
  return { issuer: { name: who.name, lines: who.addr, color: who.color }, title: "Freight Invoice", meta: [["No.", `${ref}-FI`], ["Date", enDay(f.dates.fi ?? f.dates.inv)], ["Transport document", transport], ["Currency", f.currency]],
    parties: [{ label: "Bill to", lines: pty(IMP) }],
    table: { cols: [["Service"], [`Amount, ${f.currency}`, "r"]], rows: [[`Carriage ${f.pol ?? f.from} → ${f.pod ?? f.to}, ${transport}`, num(amount)]], foot: [{ text: "Total" }, num(amount)] },
    signer: { name: "Accounts", role: who.name }, place: who.addr.at(-1), date: f.dates.fi ?? f.dates.inv };
}

// the importer's own: the foreign trade contract (both languages, as signed with a supplier abroad) and the EAEU
// declaration of conformity it registered as the applicant (ТР ТС 025/2012 and the like, scheme 1д)
const IMP_SIGNER = { name: "Р. А. Кондратьева", role: "Генеральный директор · General Director" };
const contractNo = (f) => `BFT-${f.invoiceNo.split("-")[0]}-26/${f.dates.pi.slice(5, 7)}`;
const contractDay = (f) => { const d = new Date(`${f.dates.pi}T12:00:00Z`); d.setUTCDate(d.getUTCDate() - 21); return d.toISOString().slice(0, 10); };
function contract(f) {
  return { issuer: { name: IMP.en, nameRu: IMP.name, lines: [], linesRu: IMP.addr, color: IMP.color }, title: "Contract of Sale", titleRu: "Внешнеторговый контракт",
    meta: [["No. / №", contractNo(f)], ["Date / Дата", `${enDay(contractDay(f))} · ${ruDay(contractDay(f))}`], ["Terms / Условия", `${f.incoterm} ${f.place} (Incoterms 2020)`], ["Currency / Валюта", f.currency]],
    parties: [{ label: "Seller / Продавец", lines: [f.supplier.name, ...f.supplier.addr] }, { label: "Buyer / Покупатель", lines: pty(IMP) }],
    blocks: [
      { heading: "1. Subject / Предмет", text: `The Seller sells and the Buyer buys ${f.lines.map((l) => l.desc.toLowerCase()).join("; ")}, in the quantities and at the prices of the specifications signed under this contract. · Продавец продает, а Покупатель покупает ${f.goods} в количестве и по ценам спецификаций к настоящему контракту.` },
      { heading: "2. Price and total / Цена и сумма", text: `Total value of the contract up to ${f.currency} ${num(Math.ceil(total(f) * 4 / 1000) * 1000)}. Prices are ${f.incoterm} ${f.place} (Incoterms 2020). · Общая сумма контракта до ${f.currency} ${num(Math.ceil(total(f) * 4 / 1000) * 1000)}. Цены на условиях ${f.incoterm} ${f.place} (Инкотермс 2020).` },
      { heading: "3. Payment / Оплата", text: f.payment },
      { heading: "4. Delivery / Поставка", text: `Goods are delivered to the Russian Federation, consignee ${IMP.en}. · Товар поставляется в Российскую Федерацию, грузополучатель ${IMP.name}.` },
      { heading: "5. Validity / Срок действия", text: "Valid until 31 December 2027. · Действует до 31 декабря 2027 г." },
    ],
    signer: IMP_SIGNER, place: "Kotlyakovo · Котляково", date: contractDay(f) };
}
function doconf(f, { no, reg, scheme = "1д", until = D(1826), day = D(-12) }) {
  return { issuer: { name: "ЕВРАЗИЙСКИЙ ЭКОНОМИЧЕСКИЙ СОЮЗ", lines: ["Единый реестр выданных сертификатов соответствия и зарегистрированных деклараций о соответствии"], color: "#2a4d7a", mark: "ЕАЭС" },
    title: "Декларация о соответствии", subtitle: `ЕАЭС N RU Д-${no}`,
    meta: [["Регистрационный номер", `ЕАЭС N RU Д-${no}`], ["Дата регистрации", ruDay(day)], ["Действует до", ruDay(until)], ["Схема декларирования", scheme]],
    parties: [{ label: "Заявитель", lines: [IMP.name, ...IMP.addr, `ИНН ${IMP.inn}, ОГРН ${IMP.ogrn}`] }, { label: "Изготовитель", lines: [f.supplier.name, ...f.supplier.addr] }],
    table: { cols: [["Продукция"], ["Код ТН ВЭД ЕАЭС"]], rows: f.lines.map((l) => [l.ru, l.hs]) },
    blocks: [
      { heading: "Соответствует требованиям", text: reg },
      { heading: "Декларация принята на основании", text: `Протокола испытаний № ${no.split(".").pop().replace("/", "-")} испытательной лаборатории, аттестат аккредитации RA.RU.21АБ17; контракта ${contractNo(f)}.` },
    ],
    signer: { name: "Р. А. Кондратьева", role: "Генеральный директор" }, place: "Котляково", date: day, qr: "fsa.gov.ru", stamp: { text: IMP.name.toUpperCase() } };
}

// a certificate of conformity an accredited certification body issued to the importer (scheme 1с, ТР ТС 017/2011 and the like)
const CERT_BODY = { name: "Орган по сертификации ООО «Стандарт-Тест»", accr: "RA.RU.11АЖ58", addr: ["г. Москва"] };
function cert(f, { no, reg, scheme = "1с", until = D(1095), day = D(-10) }) {
  return { issuer: { name: "ЕВРАЗИЙСКИЙ ЭКОНОМИЧЕСКИЙ СОЮЗ", lines: ["Единый реестр выданных сертификатов соответствия и зарегистрированных деклараций о соответствии"], color: "#2a4d7a", mark: "ЕАЭС" },
    title: "Сертификат соответствия", subtitle: `ЕАЭС RU С-${no}`,
    meta: [["Номер", `ЕАЭС RU С-${no}`], ["Дата выдачи", ruDay(day)], ["Действует до", ruDay(until)], ["Схема сертификации", scheme]],
    parties: [{ label: "Заявитель", lines: [IMP.name, ...IMP.addr, `ИНН ${IMP.inn}, ОГРН ${IMP.ogrn}`] }, { label: "Изготовитель", lines: [f.supplier.name, ...f.supplier.addr] }],
    table: { cols: [["Продукция"], ["Код ТН ВЭД ЕАЭС"]], rows: f.lines.map((l) => [l.ru, l.hs]) },
    blocks: [{ heading: "Соответствует требованиям", text: reg }, { heading: "Орган по сертификации", text: `${CERT_BODY.name}, аттестат аккредитации ${CERT_BODY.accr}` }],
    signer: { name: "А. В. Петров", role: "Руководитель органа по сертификации" }, place: "Москва", date: day, qr: "fsa.gov.ru", stamp: { text: CERT_BODY.name.toUpperCase() } };
}

// the delivery order the line's agent at the port gives the consignee's side at its counter, against the waybill (the
// consignee named, no original); collected there and added by the broker
const SPB_AGENT = { name: "ООО «Балтийское морское агентство»", en: "Baltic Maritime Agency LLC", addr: ["Межевой канал, д. 5, Санкт-Петербург, Россия"], color: "#24506b" };
function deliveryOrder(f, { no, day, against }) {
  return { issuer: { name: SPB_AGENT.en, nameRu: SPB_AGENT.name, lines: [], linesRu: SPB_AGENT.addr, color: SPB_AGENT.color }, title: "Delivery Order", titleRu: "Деливери-ордер",
    meta: [["No. / №", no], ["Date / Дата", `${enDay(day)} · ${ruDay(day)}`], ["Vessel / Судно", `${f.vessel} / ${f.voyage}`], ["Against / Основание", against]],
    parties: [{ label: "To the terminal / Терминалу", lines: ["Baltika Transit Terminal JSC (АО «Терминал Балтика-Транзит»)", "Saint Petersburg"] }, { label: "Deliver to / Выдать", lines: pty(IMP) }],
    table: { cols: [["Container"], ["Packages", "r"], ["Gross, kg", "r"]], rows: [[f.container, num(sum(f.lines, "packages"), 0), num(sum(f.lines, "gross"), 0)]] },
    blocks: [{ text: `As agent for ${f.carrier.name}: release the goods above to the consignee named, the line's charges settled. · Как агент ${f.carrier.name}: выдать указанный груз грузополучателю, сборы линии оплачены.` }],
    signer: { name: "Е. Смирнова", role: "Agency department · Агентский отдел" }, place: "Saint Petersburg · Санкт-Петербург", date: day, stamp: { text: SPB_AGENT.name.toUpperCase() } };
}

// the collecting bank's demand to the importer: payment (D/P) or acceptance of the draft (D/A), as its system prints it;
// uploading it is the presentation (URC 522 Art. 5)
function bankDemand(f, { ref, accept = false, day = PRINT_DAY, tenor, own, docs }) {
  // (under a credit the demand is the bank's own paper, under its own reference, citing the credit, payable at sight; a
  // collection's carries the collection's reference and its D/P or D/A terms: demo-3 run, 1 December, read the invoice's
  // number as the demand's and "D/P" under a credit)
  const lc = f.lc && !accept;
  return { issuer: { name: ISSUING.name, nameRu: ISSUING.ru, lines: ISSUING.addr, linesRu: [], color: ISSUING.color }, title: accept ? "Acceptance Demand" : "Payment Demand", titleRu: accept ? "Требование об акцепте" : "Требование об оплате",
    meta: lc
      ? [["Our ref. / Наш номер", own ?? `${ref}-PD1`], ["Credit / Аккредитив", ref], ["Date / Дата", `${enDay(day)} · ${ruDay(day)}`], ["Amount / Сумма", money(f, total(f))], ["Terms / Условия", "At sight · По предъявлении"]]
      : [[f.lc ? "Credit / Аккредитив" : "Collection / Инкассо", ref], ["Date / Дата", `${enDay(day)} · ${ruDay(day)}`], ["Amount / Сумма", money(f, total(f))], ["Terms / Условия", accept ? `D/A${tenor ? `, ${tenor}` : ""}` : "D/P"]],
    parties: [{ label: "Drawee / Плательщик", lines: pty(IMP) }, { label: "Drawer / Принципал", lines: [f.supplier.name, ...f.supplier.addr] }],
    // (every document the bank holds for the drawee, as the remitting bank's schedule lists them; the invoice and packing
    // list where a pack names no more)
    table: { cols: [["Documents / Документы"], ["No. / №"]], rows: [["Commercial invoice / Коммерческий инвойс", f.invoiceNo], ["Packing list / Упаковочный лист", f.plNo], ...(docs ?? [])] },
    blocks: [{ text: f.lc && !accept ? "We honoured the documents presented under the credit; please reimburse the amount above to receive them. · Документы по аккредитиву исполнены; просим возместить указанную сумму для получения документов." : accept ? "Please accept the draft drawn on you to receive the documents. · Просим акцептовать выставленную на вас тратту для получения документов." : "Please pay the amount above to receive the documents; our collection charges are for your account. · Просим оплатить указанную сумму для получения документов; наши комиссии за инкассо — за ваш счет." }],
    signer: { name: "Trade Finance · Торговое финансирование", role: ISSUING.name }, place: ISSUING.addr.at(-1).split(",")[0], date: day };
}

// 01: the invoice with line 2's amount mistyped, and right
const inv1bad = invoice(S1, { lines: S1.lines.map((l, i) => (i === 1 ? { ...l, amount: S1.badAmount } : l)) });
S1.payment = "Open account: 100% within 60 days after the date of the sea waybill.";
const docs1 = [
  ["01 Proforma invoice.pdf", proforma(S1)],
  ["02 Commercial invoice (ОШИБКА - сумма по строке 2).pdf", inv1bad],
  ["02 Commercial invoice (исправлено).pdf", invoice(S1)],
  ["03 Packing list.pdf", packingList(S1)],
  ["04 Sea waybill.pdf", seaDoc(S1, { kind: "Sea Waybill", consignee: pty(IMP), containers: [S1.container], seals: [S1.seal] })],
  ["05 Freight invoice.pdf", freightInvoice(S1, S1.forwarder, S1.freight, S1.bl, `sea waybill ${S1.bl}`)],
  ["06 Внешнеторговый контракт.pdf", contract(S1)],
  ["07 Декларация о соответствии.pdf", doconf(S1, { no: "CN.РА01.В.24518/26", reg: "ТР ТС 025/2012 «О безопасности мебельной продукции»" })],
  ["08 Деливери-ордер.pdf", deliveryOrder(S1, { no: fresh("BMA-DO-26-04417"), day: S1.dates.eta > PRINT_DAY ? PRINT_DAY : S1.dates.eta, against: `Sea waybill ${S1.bl}` })],
];

// 02: paid in advance against the proforma; the air waybill's weight mistyped, and right
S2.payment = "100% advance payment by bank transfer before shipment.";
function airWaybill(f, gross) {
  return { issuer: { name: f.forwarder.name, lines: f.forwarder.addr, color: f.forwarder.color }, title: "Air Waybill", subtitle: "Not negotiable",
    meta: [["AWB No.", f.awb], ["Flight / date", `${f.flight} / ${enDay(f.dates.awb)}`], ["Airport of departure", f.from], ["Airport of destination", f.to]],
    parties: [{ label: "Shipper", lines: [f.supplier.name, ...f.supplier.addr] }, { label: "Consignee", lines: pty(IMP) }],
    table: { cols: [["Pieces", "r"], ["Gross weight, kg", "r"], ["Chargeable weight, kg", "r"], ["Nature and quantity of goods"]], rows: [[num(f.packages, 0), num(gross, 0), num(Math.max(gross, 520), 0), `Wi-Fi routers and access points. Marks: ${f.marks}`]] },
    blocks: [{ text: `Charges collect (${f.incoterm}). Handling information: lithium-free network equipment.` }],
    signer: { name: "Issuing carrier's agent", role: f.forwarder.name }, place: "Shenzhen", date: f.dates.awb, stamp: { text: "PEARL RIVER AIR · AWB ISSUED" } };
}
function transfer(f) {
  return { issuer: { name: ISSUING.name, lines: ISSUING.addr, color: ISSUING.color }, title: "Payment confirmation", titleRu: "Подтверждение платежа", subtitle: "SWIFT MT103",
    meta: [["Reference", "BSPB-MT103-26-30412"], ["Value date", enDay(f.dates.pay)], ["Amount", money(f, total(f))], ["Charges", "OUR"]],
    parties: [{ label: "Ordering customer", lines: pty(IMP) }, { label: "Beneficiary", lines: [f.supplier.name, `${f.supplier.bank}, ${f.supplier.swift}`, `Account ${f.supplier.account}`] }],
    blocks: [{ heading: "Remittance information (70)", text: `Advance payment, proforma invoice ${f.proformaNo} of ${enDay(f.dates.pi)}` }],
    signer: { name: "Operations", role: ISSUING.name }, place: "Saint Petersburg", date: f.dates.pay, stamp: { text: "BANK SAINT PETERSBURG · EXECUTED" } };
}
const docs2 = [
  ["01 Proforma invoice.pdf", proforma(S2)],
  ["02 Payment confirmation (MT103).pdf", transfer(S2)],
  ["03 Commercial invoice.pdf", invoice(S2)],
  ["04 Packing list.pdf", packingList(S2)],
  ["05 Air waybill (ОШИБКА - вес брутто).pdf", airWaybill(S2, S2.badGross)],
  ["05 Air waybill (исправлено).pdf", airWaybill(S2, sum(S2.lines, "gross"))],
  ["06 Freight invoice.pdf", freightInvoice(S2, S2.forwarder, S2.freight, S2.awb, `air waybill ${S2.awb}`)],
  ["07 Внешнеторговый контракт.pdf", contract(S2)],
  ["08 Декларация о соответствии.pdf", doconf(S2, { no: "CN.РА05.В.30871/26", reg: "ТР ЕАЭС 037/2016 «Об ограничении применения опасных веществ в изделиях электротехники и радиоэлектроники»" })],
];

// 03: by road, the CMR note counting fewer packages, and right
S3.originName = "Turkish"; S3.signer = "Mehmet Yılmaz";
S3.lines.forEach((l) => { l.origin = "TR"; });
function cmr(f, packages) {
  const g = sum(f.lines, "gross");
  return { issuer: { name: f.carrier.name, lines: f.carrier.addr, color: f.carrier.color }, title: "International Consignment Note (CMR)", titleRu: "Международная товарно-транспортная накладная",
    meta: [["CMR №", f.cmr], ["4. Место и дата погрузки / Übernahme / Taking over", `${f.from}, ${enDay(f.dates.cmr)}`], ["3. Место разгрузки / Auslieferung / Delivery", f.to], ["25. Тягач, полуприцеп / Kennzeichen / Vehicle", f.truck]],
    parties: [{ label: "1. Отправитель / Absender / Sender", lines: [f.supplier.name, ...f.supplier.addr] }, { label: "2. Получатель / Empfänger / Consignee", lines: pty(IMP) }, { label: "16. Перевозчик / Frachtführer / Carrier", lines: [f.carrier.name, ...f.carrier.addr] }],
    table: { cols: [["6. Знаки и номера / Marks"], ["7. Кол-во мест / Packages", "r"], ["9. Наименование груза / Goods"], ["11. Брутто, кг / Gross, kg", "r"]], rows: [[f.marks, num(packages, 0), `${f.lines.map((l) => l.ru).join("; ")} / ${f.lines.map((l) => l.desc).join("; ")} — for details see invoice and packing list`, num(g, 0)]] },
    blocks: [{ heading: "5. Прилагаемые документы / Beigefügte Dokumente / Documents attached", text: `Invoice ${f.invoiceNo}, packing list ${f.plNo}, TIR carnet` },
      { heading: "13. Указания отправителя / Anweisungen des Absenders / Sender's instructions", text: `Таможенное оформление: ${f.post ?? "Таможенный пост МАПП Верхний Ларс, 10803040"}, Russia` },
      { heading: "15. Условия поставки / Frankatur / Terms", text: `${f.incoterm} ${f.place}` }, { heading: "Route / Маршрут", text: `Türkiye – Georgia – ${f.border} – Moscow` }],
    signer: { name: "Driver: Ahmet Kaya", role: f.carrier.name }, place: "Denizli", date: f.dates.cmr, stamp: { text: "ANATOLIA ROAD FREIGHT · CMR" } };
}
S3.payment = "Documentary collection, documents against payment (D/P), through the buyer's bank: Bank Saint Petersburg PJSC.";
const docs3 = [
  ["01 Proforma invoice.pdf", proforma(S3)],
  ["02 Commercial invoice.pdf", invoice(S3)],
  ["03 Packing list.pdf", packingList(S3)],
  ["04 CMR (ОШИБКА - число мест).pdf", cmr(S3, S3.badPackages)],
  ["04 CMR (исправлено).pdf", cmr(S3, sum(S3.lines, "packages"))],
  ["05 Требование об оплате (банк).pdf", bankDemand(S3, { ref: fresh("BSPB-COL-26-118") })],
  ["06 Внешнеторговый контракт.pdf", contract(S3)],
  ["07 Сертификат соответствия.pdf", cert(S3, { no: "TR.АЖ58.В.01934/26", reg: "ТР ТС 017/2011 «О безопасности продукции легкой промышленности»" })],
];

// 04: black pepper from Vietnam under the EAEU–Vietnam agreement (ЕТТ 3 %, Vietnam 0 %); the certificate of origin naming another invoice, and right
S4.originName = "Vietnamese"; S4.signer = "Nguyen Van Minh";
S4.lines.forEach((l) => { l.origin = "VN"; });
function coo(f, invoiceNo) {
  return { issuer: { name: "Vietnam Chamber of Commerce and Industry, Can Tho Branch", lines: ["12 Hoa Binh Avenue", "Can Tho, Vietnam"], color: "#8a1c1c" },
    title: "Certificate of Origin, Form EAV", subtitle: "Free Trade Agreement between the Eurasian Economic Union and Viet Nam",
    meta: [["Reference No.", f.cooNo], ["Issued", enDay(f.dates.coo)], ["Country of origin", "Viet Nam"], ["Importing country", "Russian Federation"]],
    parties: [{ label: "1. Exporter", lines: [f.supplier.name, ...f.supplier.addr] }, { label: "2. Consignee", lines: pty(IMP) }],
    table: { cols: [["Marks"], ["Description"], ["HS code"], ["Origin criterion"], ["Quantity", "r"], ["Invoice"]], rows: f.lines.map((l) => [f.marks, l.desc, l.hs.slice(0, 6), "WO", `${num(l.qty, 0)} kg`, `${invoiceNo}, ${enDay(f.dates.inv)}`]) },
    cert: "It is hereby certified, on the basis of control carried out, that the declaration by the exporter is correct.",
    signer: { name: "Tran Thi Lan", role: "Authorised officer" }, place: "Can Tho", date: f.dates.coo, stamp: { text: "VCCI · CAN THO · CERTIFIED", color: "#8a1c1c" } };
}
function phyto(f) {
  return { issuer: { name: "Plant Protection Department, Ministry of Agriculture and Rural Development", lines: ["149 Ho Dac Di, Dong Da", "Hanoi, Vietnam"], color: "#2e6b1f" },
    title: "Phytosanitary Certificate", meta: [["No.", f.phytoNo], ["Date", enDay(f.dates.phyto)], ["Place of origin", "Can Tho, Viet Nam"], ["Means of conveyance", `${f.vessel} / ${f.voyage}`]],
    parties: [{ label: "Exporter", lines: [f.supplier.name, ...f.supplier.addr] }, { label: "Consignee", lines: pty(IMP) }],
    table: { cols: [["Description"], ["Botanical name"], ["Packages", "r"], ["Quantity, kg", "r"]], rows: f.lines.map((l) => [l.desc, "Piper nigrum L.", num(l.packages, 0), num(l.qty, 0)]) },
    cert: "This is to certify that the plants or plant products described herein have been inspected and are considered free from the quarantine pests specified by the importing contracting party.",
    signer: { name: "Le Hoang Nam", role: "Authorised officer" }, place: "Can Tho", date: f.dates.phyto, stamp: { text: "PLANT PROTECTION · VIET NAM", color: "#2e6b1f" } };
}
function insurance(f) {
  return { issuer: { name: f.insurer.name, lines: f.insurer.addr, color: f.insurer.color }, title: "Marine Cargo Insurance Certificate",
    meta: [["No.", f.insNo], ["Issued", enDay(f.dates.ins)], ["Sum insured", money(f, Math.round(total(f) * 1.1 * 100) / 100)], ["Cover", "Institute Cargo Clauses (A)"]],
    parties: [{ label: "Assured", lines: [f.supplier.name] }, { label: "Claims payable to", lines: [`${IMP.en}, or order`] }],
    blocks: [{ text: `Black pepper, ${num(sum(f.lines, "packages"), 0)} bags, per ${f.vessel} / ${f.voyage}, ${f.pol} to ${f.pod}, from the warehouse at origin, including loading, to the consignee's warehouse.` }],
    signer: { name: "Pham Quoc Bao", role: "Underwriter" }, place: "Hanoi", date: f.dates.ins, stamp: { text: "BAO VIET · INSURED" } };
}
function draft(f) {
  return { issuer: supplierHead(f), title: "Bill of Exchange", meta: [["No.", f.draft], ["Date", enDay(f.dates.bl)], ["Amount", money(f, total(f))], ["Tenor", "60 days after sight"]],
    blocks: [{ text: `At 60 days after sight of this first of exchange (second unpaid) pay to the order of ${f.supplier.bank} the sum of ${money(f, total(f))}, value received, for invoice ${f.invoiceNo}.` }],
    parties: [{ label: "Drawee", lines: pty(IMP) }],
    signer: { name: f.signer, role: "Director" }, place: "Can Tho", date: f.dates.bl, stamp: { text: f.supplier.name.toUpperCase() } };
}
S4.payment = "Documentary collection, documents against acceptance (D/A) of a draft at 60 days after sight, through the buyer's bank: Bank Saint Petersburg PJSC.";
const docs4 = [
  ["01 Proforma invoice.pdf", proforma(S4)],
  ["02 Commercial invoice.pdf", invoice(S4)],
  ["03 Packing list.pdf", packingList(S4)],
  ["04 Certificate of origin EAV (ОШИБКА - другой инвойс).pdf", coo(S4, "MDS-INV-26-0397")],
  ["04 Certificate of origin EAV (исправлено).pdf", coo(S4, S4.invoiceNo)],
  ["05 Phytosanitary certificate.pdf", phyto(S4)],
  ["06 Insurance certificate.pdf", insurance(S4)],
  ["07 Bill of lading.pdf", seaDoc(S4, { kind: "Bill of Lading", consignee: ["To order of the shipper", "(endorsed in blank)"], containers: S4.containers, seals: S4.seals })],
  ["08 Bill of exchange.pdf", draft(S4)],
  ["09 Требование об акцепте (банк).pdf", bankDemand(S4, { ref: fresh("BSPB-COL-26-131"), accept: true, tenor: "60 days after sight" })],
  ["10 Внешнеторговый контракт.pdf", contract(S4)],
];

// 05: by rail under a credit; the invoice over the credit's amount, and right
S5.payment = `Irrevocable documentary credit ${"to be opened by"} ${ISSUING.name}, available by payment at sight.`; S5.signer = "Wang Lei";
function smgs(f) {
  return { issuer: { name: f.carrier.name, lines: f.carrier.addr, color: f.carrier.color }, title: "国际货协运单", titleRu: "Накладная СМГС",
    meta: [["29. Отправка № / 运单号", f.smgs], ["2. Станция отправления / 发站", "Маньчжурия / 满洲里"], ["5. Станция назначения / 到站", "Забайкальск / 后贝加尔斯克"], ["27. Вагон / 车辆", f.wagon.replace(/^Wagon /, "")]],
    parties: [{ label: "1. Отправитель / 发货人", lines: [f.supplier.name, ...f.supplier.addr] }, { label: "4. Получатель / 收货人", lines: pty(IMP) }],
    table: { cols: [["15. Знаки, марки / 记号、标记"], ["Кол-во мест / 件数", "r"], ["Наименование груза / 货物名称"], ["Масса брутто, кг / 毛重(公斤)", "r"]], rows: [[f.marks, num(sum(f.lines, "packages"), 0), `${f.lines.map((l) => l.ru).join("; ")} / LED 面板灯`, num(sum(f.lines, "gross"), 0)]] },
    signer: { name: "Station master", role: f.carrier.name }, place: "Manzhouli", date: f.dates.smgs, stamp: { text: "MANZHOULI STATION · ACCEPTED" } };
}
// the importer's bank issues the credit in its system (SWIFT MT700) and uploads it as it prints it: UCP 600, at sight
function credit(f) {
  const latest = D(5), expiry = D(25);
  return { issuer: { name: ISSUING.name, nameRu: ISSUING.ru, lines: ISSUING.addr, linesRu: [], color: ISSUING.color }, title: "Irrevocable Documentary Credit", titleRu: "Безотзывный документарный аккредитив",
    meta: [["Credit No. / № (20)", f.lc], ["Date of issue / Дата (31C)", `${enDay(f.dates.lc)} · ${ruDay(f.dates.lc)}`], ["Expiry / Срок (31D)", `${enDay(expiry)}, Saint Petersburg`], ["Amount / Сумма (32B)", money(f, f.lcAmount)]],
    parties: [{ label: "Applicant / Приказодатель (50)", lines: pty(IMP) }, { label: "Beneficiary / Бенефициар (59)", lines: [f.supplier.name, ...f.supplier.addr, `${f.supplier.bank}, SWIFT ${f.supplier.swift}`] }],
    table: { cols: [["Field"], ["Terms"]], rows: [
      ["40E Applicable rules", "UCP latest version (UCP 600)"],
      ["41A Available with / by", `${ISSUING.name}, SWIFT ${ISSUING.bic}, by payment at sight`],
      ["43P Partial shipments", "Not allowed"],
      ["44A Taking in charge", f.from], ["44B Final destination", f.to],
      ["44C Latest date of shipment", enDay(latest)],
      ["45A Goods", `${f.lines.map((l) => `${l.desc}, ${num(l.qty, 0)} ${l.unit}`).join("; ")}, as per proforma invoice ${f.proformaNo}, ${f.incoterm} ${f.place} (Incoterms 2020)`],
      ["46A Documents required", "Signed commercial invoice in 3 originals stating the credit number; packing list in 3 originals; rail consignment note SMGS (sender's copy) naming the applicant as consignee"],
      ["48 Period for presentation", "Within 21 days after the date of shipment, within the validity of the credit"],
      ["49 Confirmation", "Without"],
    ] },
    blocks: [{ text: "We hereby issue this documentary credit in your favour. It is subject to UCP 600. · Настоящим открываем в вашу пользу документарный аккредитив на условиях UCP 600." }],
    signer: { name: "Trade Finance · Торговое финансирование", role: ISSUING.name }, place: "Saint Petersburg", date: f.dates.lc };
}
const docs5 = [
  ["01 Proforma invoice.pdf", proforma(S5)],
  ["02 Аккредитив (банк).pdf", credit(S5)],
  ["03 Commercial invoice (ОШИБКА - сумма больше аккредитива).pdf", invoice(S5, { lines: S5.lines.map((l) => ({ ...l, price: S5.badPrice })), credit: S5.lc })],
  ["03 Commercial invoice (исправлено).pdf", invoice(S5, { credit: S5.lc })],
  ["04 Packing list.pdf", packingList(S5)],
  ["05 Rail consignment note SMGS.pdf", smgs(S5)],
  ["06 Внешнеторговый контракт.pdf", contract(S5)],
  ["07 Требование об оплате (банк).pdf", bankDemand(S5, { ref: S5.lc })],
  ["08 Сертификат соответствия.pdf", cert(S5, { no: "CN.АЖ58.В.02211/26", reg: "ТР ТС 004/2011 «О безопасности низковольтного оборудования»; ТР ТС 020/2011 «Электромагнитная совместимость технических средств»" })],
];

// ------------------------------------------------------------------ the select sheets ("00 Что выбрать")

const importerAs = `Новая поставка, от имени ${IMP.name}`;
const goodsRowsRu = (f) => f.lines.map((l, i) => ["Товары", i ? "Добавить еще товары" : "Найти товары", `${l.hs} (${l.ru})`]).filter((r, i, a) => a.findIndex((x) => x[2].slice(0, 10) === r[2].slice(0, 10)) === i);
const deal = (f, { pay, how, doc, at, sup, books, more = [] }) => [
  ["Поставщик", "Кто ваш поставщик?", `Новый поставщик: ${f.supplier.name}, ${f.supplier.email}, ${sup}`],
  ...goodsRowsRu(f),
  ["Товары", "Приблизительная стоимость, если известна", `${f.currency} ${ruNum(total(f), 0)}`],
  ["Сделка", "Как перевозятся товары?", how],
  ["Сделка", "Условия поставки", `${f.incoterm} (${books})`],
  ["Сделка", "Как вы платите?", pay],
  ...(doc ? [["Сделка", "Какой транспортный документ?", doc]] : []),
  ...more,
  ["Транспорт", "Место прибытия", at],
  ["Таможенный представитель", "Кто организует таможенное оформление?", BROKER],
  ["Таможенный представитель", "Когда поступают документы", "Пересылать автоматически"],
];
/** packages as Russian counts them: 1 место, 2 места, 5 мест */
const pk = (n) => `${ruNum(n, 0)} ${n % 10 === 1 && n % 100 !== 11 ? "место" : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? "места" : "мест"}`;
const linesRu = (f) => f.lines.map((l) => [`Строка инвойса: ${l.desc}`, `${l.hs}, ${ruNum(l.qty, 0)} ${l.unit} × ${f.currency} ${ruNum(l.price)}, ${pk(l.packages)}, нетто ${ruNum(l.net, 0)} кг, брутто ${ruNum(l.gross, 0)} кг`]);

const SEL1 = { title: S1.title, sub: `${S1.supplier.name} продает ${IMP.name} офисные столы, FOB Нинбо, ${S1.currency} ${ruNum(total(S1))}, оплата через 60 дней после отгрузки. Перевозку бронирует экспедитор импортера; товары идут морем по морской накладной в Большой порт Санкт-Петербург.`,
  sections: [
    { heading: importerAs, rows: deal(S1, { pay: "Открытый счет", how: "Море", doc: "Морская накладная", at: "Большой порт Санкт-Петербург", sup: "Китай", books: "Перевозку бронируете вы" }) },
    { heading: "Что Sila спросит позже", rows: [
      ["Экспедитор", `Новый экспедитор: ${S1.forwarder.name}, ${S1.forwarder.email}`],
      ["Инвойс: номер, дата, валюта, условия поставки", `${S1.invoiceNo}, ${ruDay(S1.dates.inv)}, USD, FOB Ningbo`], ...linesRu(S1),
      ["Морская накладная", `${S1.bl}, ${S1.vessel} / ${S1.voyage}, контейнер ${S1.container} (контрольная цифра верна), ${pk(sum(S1.lines, "packages"))}, брутто ${ruNum(sum(S1.lines, "gross"), 0)} кг, прибытие ${ruDay(S1.dates.eta)}`],
      ["Счет за фрахт", `USD ${ruNum(S1.freight)} (FOB: фрахт входит в таможенную стоимость)`],
    ] },
    { heading: "Кто загружает какой файл", rows: [[S1.supplier.name, "01 проформа-инвойс, 02 инвойс (сначала с ошибкой, затем исправленный), 03 упаковочный лист"], [S1.forwarder.name, "04 морская накладная, 05 счет за фрахт"], [IMP.name, "06 контракт, 07 декларация о соответствии, когда Sila их запросит"], [BROKER, "08 деливери-ордер, полученный у агента линии после прибытия"]] },
    { heading: "Что Sila должна выявить", rows: [["02 инвойс с ошибкой", `Строка 2: 145 × 72 = 10 440, а в инвойсе ${ruNum(S1.badAmount)}`], ["Остальное", "Без замечаний: происхождение, места и вес указаны в инвойсе"]] },
  ] };
const SEL2 = { title: S2.title, sub: `${S2.supplier.name} продает Wi-Fi роутеры и точки доступа, FCA аэропорт Шэньчжэнь, ${S2.currency} ${ruNum(total(S2))}, 100% предоплата по проформе-инвойсу. Авиаперевозка до Шереметьево.`,
  sections: [
    { heading: importerAs, rows: deal(S2, { pay: "Предоплата", how: "Воздух", at: "Аэропорт Шереметьево", sup: "Китай", books: "Перевозку бронируете вы" }) },
    { heading: "Что Sila спросит позже", rows: [
      ["Экспедитор", `Новый экспедитор: ${S2.forwarder.name}, ${S2.forwarder.email}`],
      ["Проформа-инвойс", `${S2.proformaNo}, ${ruDay(S2.dates.pi)}, USD ${ruNum(total(S2))}`],
      ["Подтверждение платежа (загружает импортер)", `BSPB-MT103-26-30412, ${ruDay(S2.dates.pay)}, USD ${ruNum(total(S2))}`],
      ...linesRu(S2), ["Авианакладная", `${S2.awb} (контрольная цифра верна), рейс ${S2.flight}, ${pk(S2.packages)}, брутто ${ruNum(sum(S2.lines, "gross"), 0)} кг (в файле с ошибкой ${S2.badGross} кг)`],
    ] },
    { heading: "Кто загружает какой файл", rows: [[S2.supplier.name, "01 проформа-инвойс, 03 инвойс, 04 упаковочный лист"], [IMP.name, "02 подтверждение платежа; 07 контракт и 08 декларация о соответствии, когда Sila их запросит"], [S2.forwarder.name, "05 авианакладная (сначала с ошибкой, затем исправленная), 06 счет за фрахт"]] },
    { heading: "Что Sila должна выявить", rows: [["05 авианакладная с ошибкой", `Вес брутто ${S2.badGross} кг не совпадает с упаковочным листом (${ruNum(sum(S2.lines, "gross"), 0)} кг)`]] },
  ] };
const SEL3 = { title: S3.title, sub: `${S3.supplier.name} (Турция) продает махровые полотенца, CPT Москва, ${S3.currency} ${ruNum(total(S3))}, документарное инкассо: документы против платежа через ${IMP.bank}. Автоперевозка через МАПП Верхний Ларс.`,
  sections: [
    { heading: importerAs, rows: deal(S3, { pay: "Документарное инкассо, затем Против платежа (D/P)", how: "Автотранспорт", doc: "Международная товарно-транспортная накладная (CMR)", at: "МАПП Верхний Ларс", sup: "Турция", books: "Перевозку бронирует поставщик" }) },
    { heading: "Что Sila спросит позже", rows: [["Банк импортера", `${IMP.bank}, ${ISSUING.email} (по ссылке)`], ...linesRu(S3), ["CMR", `${S3.cmr}, ${S3.truck}, ${pk(sum(S3.lines, "packages"))} (в файле с ошибкой ${S3.badPackages})`]] },
    { heading: "Кто загружает какой файл", rows: [[S3.supplier.name, "01 проформа-инвойс, 02 инвойс, 03 упаковочный лист, 04 CMR (сначала с ошибкой, затем исправленная)"], [IMP.name, "06 контракт, 07 сертификат соответствия ТР ТС 017/2011, когда Sila их запросит"], [ISSUING.ru, "05 требование об оплате, когда документы поступят в банк"]] },
    { heading: "Что Sila должна выявить", rows: [["04 CMR с ошибкой", `Число мест ${S3.badPackages} не совпадает с инвойсом и упаковочным листом (300)`]] },
  ] };
const SEL4 = { title: S4.title, sub: `${S4.supplier.name} (Вьетнам) продает черный перец, CIF Санкт-Петербург, ${S4.currency} ${ruNum(total(S4))}, документарное инкассо: документы против акцепта тратты сроком 60 дней. Сертификат формы EAV дает преференцию по соглашению ЕАЭС – Вьетнам: пошлина 0 % вместо 3 % по ЕТТ.`,
  sections: [
    { heading: importerAs, rows: deal(S4, { pay: "Документарное инкассо, затем Против акцепта (D/A)", how: "Море", doc: "Бумажный коносамент", at: "Большой порт Санкт-Петербург", sup: "Вьетнам", books: "Перевозку бронирует поставщик" }) },
    { heading: "Что Sila спросит позже", rows: [["Банк импортера", `${IMP.bank}, ${ISSUING.email} (по ссылке)`], ...linesRu(S4), ["Коносамент", `${S4.bl}, ${S4.vessel} / ${S4.voyage}, контейнеры ${S4.containers.join(", ")}, приказу грузоотправителя (бланковый индоссамент)`], ["Сертификат о происхождении EAV", `${S4.cooNo}, инвойс ${S4.invoiceNo}`], ["Фитосанитарный сертификат", S4.phytoNo], ["Тратта", `${S4.draft}, 60 дней после предъявления`]] },
    { heading: "Кто загружает какой файл", rows: [[S4.supplier.name, "01 проформа-инвойс, 02 инвойс, 03 упаковочный лист, 04 сертификат EAV (сначала с ошибкой, затем исправленный), 05 фитосанитарный сертификат, 06 страховой сертификат, 08 тратта"], [S4.carrier.name, "07 коносамент"], [ISSUING.ru, "09 требование об акцепте: им банк представляет документы импортеру"], [IMP.name, "10 внешнеторговый контракт (для декларации, гр. 44)"]] },
    { heading: "Что Sila должна выявить", rows: [["04 сертификат EAV с ошибкой", "Сертификат ссылается на инвойс MDS-INV-26-0397, а не на инвойс этой поставки: преференция не подтверждена, пошлина 3 % вместо 0 %"]] },
  ] };
const SEL5 = { title: S5.title, sub: `${S5.supplier.name} продает светодиодные светильники, DAP Забайкальск, ${S5.currency} ${ruNum(total(S5))}, аккредитив ${IMP.bank} на USD ${ruNum(S5.lcAmount)}. Железнодорожная перевозка Маньчжурия – Забайкальск по накладной СМГС.`,
  sections: [
    { heading: importerAs, rows: deal(S5, { pay: "Аккредитив", how: "Железная дорога", at: "ЖДПП Забайкальск", sup: "Китай", books: "Перевозку бронирует поставщик" }) },
    { heading: "Что Sila спросит позже", rows: [["Банк-эмитент", `${IMP.bank}, ${ISSUING.email} (по ссылке)`], ["Аккредитив (загружает банк)", `${S5.lc}, USD ${ruNum(S5.lcAmount)}, на основании проформы ${S5.proformaNo}`], ...linesRu(S5), ["Накладная СМГС", `${S5.smgs}, ${S5.wagon}`]] },
    { heading: "Кто загружает какой файл", rows: [[S5.supplier.name, "01 проформа-инвойс, 03 инвойс (сначала с ошибкой, затем исправленный), 04 упаковочный лист"], [S5.carrier.name, "05 накладная СМГС"], [IMP.bank, "02 аккредитив, как его печатает система банка; решение по представленным документам; 07 требование об оплате после исполнения"], [IMP.name, "06 внешнеторговый контракт (для декларации, гр. 44), 08 сертификат соответствия ТР ТС 004/2011 и 020/2011"]] },
    { heading: "Что Sila должна выявить", rows: [["03 инвойс с ошибкой", `Сумма USD ${ruNum(S5.lines[0].qty * S5.badPrice)} больше суммы аккредитива USD ${ruNum(S5.lcAmount)}: банк отказывает, поставщик исправляет и представляет снова`]] },
  ] };

const shipments = [
  { key: S1.key, select: SEL1, docs: docs1 }, { key: S2.key, select: SEL2, docs: docs2 }, { key: S3.key, select: SEL3, docs: docs3 },
  { key: S4.key, select: SEL4, docs: docs4 }, { key: S5.key, select: SEL5, docs: docs5 },
];
const readme = `# Ручные прогоны 01–05

Импортер: ${IMP.name}; таможенный представитель: ${BROKER}; банк импортера: ${IMP.bank} (по ссылке, ${ISSUING.email}).
Поставщики, экспедиторы и перевозчики работают по своим ссылкам. В каждой папке: «00 Что выбрать.pdf» и документы в порядке
отправки; файл «(ОШИБКА - …)» загружается первым, затем «(исправлено)».

${[SEL1, SEL2, SEL3, SEL4, SEL5].map((s) => `## ${s.title}\n\n${s.sub}\n`).join("\n")}`;

if (require.main === module) {
  const out = path.resolve(process.argv[2] ?? "ru-01-05");
  writePack({ out, readme, shipments }).then((zip) => console.log(`written: ${out} and ${zip}`), (e) => { console.error(e.message); process.exit(1); });
}
module.exports = { S1, S2, S3, S4, S5, IMP, ISSUING, BROKER, importerAs, D, pty, money, total, lineAmt, supplierHead, goodsRows, goodsCols,
  proforma, invoice, packingList, seaDoc, freightInvoice, contract, contractNo, doconf, cert, deliveryOrder, bankDemand, airWaybill, transfer, cmr,
  coo, phyto, insurance, draft, smgs, credit, deal, linesRu, pk };
