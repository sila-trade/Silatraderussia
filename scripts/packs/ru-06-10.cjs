// Run pack 06–10: five more imports into Russia by ООО «Балтика Фудс Трейдинг», each a configuration and a defect the
// first pack left out (docs/build/RUN-PLAN.md):
//  06 frozen salmon from Chile by sea to Saint Petersburg, FOB, the importer's forwarder named at opening, a sea waybill,
//     open account: the veterinary certificate names another batch than the packing list;
//  07 frozen raspberries from Serbia by road through Verkhny Lars, CPT, documents against payment, the EAEU–Serbia
//     agreement: the certificate of origin is the chamber's general one, not form СТ-2, so the preference isn't shown;
//  08 new cars from China by sea to Vladivostok, FOB, the importer booking the line itself, a bill of lading released by
//     telex, paid in advance: the transfer is short of the proforma, and the type approval names other models;
//  09 medical devices from Germany by air to Sheremetyevo, EXW, the importer's forwarder named after opening, open
//     account: the invoice gives a six-digit code;
//  10 wine from Georgia by road through Verkhny Lars, DAP, a letter of credit financed by the bank's import loan: the
//     goods left after the credit's latest shipment date; the bank refuses, the importer waives, the bank pays.
// Everything in them is made up, except the importer's bank, one of the platform's listed banks with a .example contact.
//   PACK_DAY=2026-12-01 node scripts/packs/ru-06-10.cjs <out dir>
const path = require("path");
const { num, ruNum, container, awb, sum, ruDay, enDay, writePack, fresh } = require("./kit.cjs");
const P = require("./ru-01-05.cjs");
const { IMP, ISSUING, BROKER, importerAs, D, pty, money, total, supplierHead, proforma, invoice, packingList, seaDoc, freightInvoice, contract, contractNo, doconf, bankDemand, deliveryOrder, deal, linesRu } = P;

// ------------------------------------------------------------------ the five shipments

const S6 = {
  key: "06-losos-more-fob-ekspeditor", title: "06. Мороженый лосось морем, FOB, экспедитор импортера (средняя)", goods: "мороженый атлантический лосось",
  supplier: { name: "Austral Seafoods SpA", addr: ["Av. Angelmó 1880", "Puerto Montt, Chile"], email: "export@australseafoods.example", color: "#0b5e7a", bank: "Banco de Chile, Puerto Montt", swift: "BCHICLRM", account: "001-24788-09" },
  forwarder: { name: "ООО «Норд Фрейт»", en: "Nord Freight LLC", addr: ["Санкт-Петербург, Россия"], email: "ops@nordfreight.example", color: "#22466b" },
  carrier: { name: "Pacific Reefer Line S.A.", addr: ["Av. Errázuriz 755", "Valparaíso, Chile"], color: "#13505b" },
  incoterm: "FOB", place: "San Antonio", currency: "USD", pol: "San Antonio (CLSAI)", pod: "Big Port Saint Petersburg (RULED)",
  vessel: "PACIFIC FROST", voyage: "612E", containers: [container("PRLU", "612044")], seals: ["CL3390147"], bl: fresh("PRLU26SAI04417"),
  proformaNo: fresh("ASF-PI-26-3117"), invoiceNo: fresh("ASF-INV-26-3117"), plNo: fresh("ASF-PL-26-3117"), vetNo: fresh("SN-CL-26-0098214"), permitNo: "ФС-ВП-26/77-0412",
  marks: "BALTIKA / SPB / ASF-3117 / 1-1100", batch: "LT-2611-0412", badBatch: "LT-2611-0388", produced: D(-21), freight: 6400,
  lines: [{ desc: "Frozen Atlantic salmon, headed and gutted, 4-5 kg, 25 kg cartons", ru: "лосось атлантический мороженый, потрошеный, обезглавленный", hs: "0303130000", unit: "kg", qty: 27500, price: 8.9, packages: 1100, net: 27500, gross: 28600, origin: "CL" }],
  dates: { pi: D(-30), inv: D(-9), vet: D(-8), bl: D(-7), eta: D(26) },
};
const S7 = {
  key: "07-malina-avto-inkasso-st2", title: "07. Мороженая малина из Сербии автотранспортом, инкассо D/P, соглашение ЕАЭС – Сербия (средняя)", goods: "мороженая малина",
  supplier: { name: "Zlatna Malina d.o.o.", addr: ["Bulevar oslobođenja 21", "Arilje, Serbia"], email: "export@zlatnamalina.example", color: "#9b1b30", bank: "Banca Intesa a.d. Beograd", swift: "DBDBRSBG", account: "160-0000000418827-95" },
  carrier: { name: "Šumadija Trans d.o.o.", addr: ["Kneza Miloša 44", "Čačak, Serbia"], color: "#4b3f72", email: "dispo@sumtrans.example" },
  incoterm: "CPT", place: "Moscow", currency: "EUR", from: "Arilje, Serbia", to: "Moscow, Russia", border: "Verkhny Lars", truck: "ČA 118-KM / ČA 77-PR",
  cmr: fresh("RS-CMR-26-04412"), proformaNo: fresh("ZM-PI-26-0418"), invoiceNo: fresh("ZM-INV-26-0418"), plNo: fresh("ZM-PL-26-0418"), cooNo: fresh("RS-СТ2-26/AR/03371"), coc: "PKS-26-118004",
  marks: "BALTIKA / MOW / ZM-0418 / 1-1800", collRef: fresh("BSPB-COL-26-140"),
  lines: [{ desc: "Frozen raspberries, IQF, class Extra, 10 kg cartons", ru: "малина мороженая, сорт «Экстра»", hs: "0811203100", unit: "kg", qty: 18000, price: 2.85, packages: 1800, net: 18000, gross: 18900, origin: "RS" }],
  dates: { pi: D(-20), inv: D(-6), coo: D(-5), cmr: D(-4), eta: D(4) },
};
const S8 = {
  key: "08-avtomobili-more-telex-avans", title: "08. Новые легковые автомобили морем во Владивосток, FOB, предоплата (сложная)", goods: "легковые автомобили",
  supplier: { name: "Wuhu Everstar Automobile Export Co., Ltd.", addr: ["No. 8 Changchun Road, Economic Development Zone", "Wuhu, Anhui, China"], email: "export@everstar-auto.example", color: "#7a1f1f", bank: "Industrial and Commercial Bank of China, Wuhu Branch", swift: "ICBKCNBJAHI", account: "1307 0108 0902 4418 811" },
  carrier: { name: "Dalian Pacific Line Co., Ltd.", addr: ["16 Gangwan Street", "Dalian, China"], color: "#1d4f7c", email: "booking@dalianpacific.example" },
  incoterm: "FOB", place: "Shanghai", currency: "USD", pol: "Shanghai (CNSHA)", pod: "Vladivostok (RUVVO)",
  vessel: "DALIAN PROGRESS", voyage: "2648N", containers: [], bl: fresh("DPLS26SHA77120"),
  proformaNo: fresh("EVS-PI-26-0771"), invoiceNo: fresh("EVS-INV-26-0771"), plNo: fresh("EVS-PL-26-0771"), typeNo: "ТС RU E-CN.МТ02.00417", marks: "VIN on each vehicle",
  models: ["Everstar E5 2.0", "Everstar E7 2.0T"], badModels: ["Everstar E3 1.5", "Everstar E7 2.0T"],
  lines: [
    { desc: "New passenger car Everstar E5 2.0, petrol, 1,997 cc, model year 2026", ru: "автомобиль легковой новый Everstar E5, бензиновый, 1997 см³", hs: "8703231981", unit: "pcs", qty: 12, price: 14200, packages: 12, net: 16440, gross: 16440, origin: "CN", model: "Everstar E5 2.0" },
    { desc: "New passenger car Everstar E7 2.0T, petrol, 1,995 cc, model year 2026", ru: "автомобиль легковой новый Everstar E7, бензиновый, 1995 см³", hs: "8703231981", unit: "pcs", qty: 8, price: 19800, packages: 8, net: 13120, gross: 13120, origin: "CN", model: "Everstar E7 2.0T" },
  ],
  shortBy: 12000, freight: 18400,
  dates: { pi: D(-25), pay: D(-18), inv: D(-8), bl: D(-6), eta: D(5) },
};
const S9 = {
  key: "09-medizdeliya-avia-exw", title: "09. Медицинские изделия авиатранспортом, EXW, экспедитор указан позже (средняя)", goods: "медицинские изделия",
  supplier: { name: "MediTech Systems GmbH", addr: ["Landsberger Straße 302", "München, Germany"], email: "export@meditech-systems.example", color: "#0d4d8b", bank: "HypoVereinsbank, München", swift: "HYVEDEMM", account: "DE08 7002 0270 0015 4182 44" },
  forwarder: { name: "ООО «Аэро Карго Сервис»", en: "Aero Cargo Service LLC", addr: ["Шереметьево, Московская область, Россия"], email: "ops@aerocargo.example", color: "#2f5d8a" },
  incoterm: "EXW", place: "Munich", currency: "EUR", from: "Munich (MUC)", to: "Moscow Sheremetyevo (SVO)", awb: awb("020", 4118827), flight: "SU 2331",
  proformaNo: fresh("MTS-PI-26-2207"), invoiceNo: fresh("MTS-INV-26-2207"), plNo: fresh("MTS-PL-26-2207"), regNo: "РЗН 2024/22418", doconfNo: "DE.РА01.В.77310/26",
  marks: "BALTIKA / SVO / MTS-2207 / 1-24", packages: 24, freight: 3150,
  lines: [{ desc: "Patient monitors MTS-8, multi-parameter, with accessories", ru: "мониторы пациента прикроватные многофункциональные", hs: "9018199000", unit: "pcs", qty: 48, price: 2950, packages: 24, net: 312, gross: 398, origin: "DE", model: "MTS-8" }],
  dates: { pi: D(-15), inv: D(-3), awb: D(-1), eta: D(1) },
};
const S10 = {
  key: "10-vino-avto-akkreditiv-kredit", title: "10. Вино из Грузии автотранспортом, аккредитив с импортным кредитом (сложная)", goods: "вино",
  supplier: { name: "Kakheti Valley Wines LLC", addr: ["12 Chavchavadze Street", "Telavi, Georgia"], email: "export@kakhetivalley.example", color: "#6b1530", bank: "Bank of Georgia, Telavi Branch", swift: "BAGAGE22", account: "GE42 BG00 0000 0517 4188 12" },
  carrier: { name: "Caucasus Road Logistics LLC", addr: ["45 Aghmashenebeli Avenue", "Tbilisi, Georgia"], color: "#3c5a2a", email: "trucks@caucasusroad.example" },
  incoterm: "DAP", place: "Moscow", currency: "USD", from: "Telavi, Georgia", to: "Moscow, Russia", border: "Verkhny Lars", truck: "GE-118-TB / GE-071-TC",
  cmr: fresh("GE-CMR-26-07731"), proformaNo: fresh("KVW-PI-26-0912"), invoiceNo: fresh("KVW-INV-26-0912"), plNo: fresh("KVW-PL-26-0912"), lc: fresh("BSPB-ILC-26-005588"), lcAmount: 52800,
  marks: "BALTIKA / MOW / KVW-0912 / 1-1100",
  lines: [{ desc: "Dry red wine Saperavi, PDO Kindzmarauli... no: Saperavi, 0.75 l bottles, 13%", ru: "вино красное сухое «Саперави», 0,75 л", hs: "2204210800", unit: "l", qty: 9900, price: 5.33, packages: 1100, net: 13200, gross: 15400, origin: "GE" }],
  dates: { pi: D(-24), lc: D(-21), latest: D(-8), inv: D(-6), cmr: D(-5), eta: D(1) },
};
S10.lines[0].desc = "Dry red wine Saperavi, 0.75 l bottles, alc. 13 % vol.";
S6.signer = "Camila Rojas"; S6.originName = "Chilean";
S7.signer = "Milan Petrović"; S7.originName = "Serbian";
S8.signer = "Zhou Wei"; S8.originName = "Chinese";
S9.signer = "Katrin Weber"; S9.originName = "German";
S10.signer = "Giorgi Beridze"; S10.originName = "Georgian";
// (every line's batch on the packing list: what the veterinary certificate is read against)
S6.lines.forEach((l) => { l.batch = S6.batch; l.produced = S6.produced; l.expires = D(-21 + 540); });

// ------------------------------------------------------------------ builders these five need

const issuerOf = (o) => ({ name: o.en ?? o.name, nameRu: o.en ? o.name : undefined, lines: o.addr, linesRu: [], color: o.color });
/** The EAEU's common veterinary certificate for fish exported to the Union (bilingual, as its form is printed). */
function vetCert(f, batch) {
  return { issuer: { name: "SERNAPESCA · Servicio Nacional de Pesca y Acuicultura", lines: ["Victoria 2832", "Valparaíso, Chile"], color: "#0b3d63" },
    title: "Veterinary Certificate for fish and fish products exported to the EAEU", titleRu: "Ветеринарный сертификат на рыбу и рыбную продукцию, экспортируемые в ЕАЭС",
    meta: [["No. / №", f.vetNo], ["Date / Дата", `${enDay(f.dates.vet)} · ${ruDay(f.dates.vet)}`], ["Establishment / Предприятие", "CL-1045 (approved)"], ["Container, seal / Контейнер, пломба", `${f.containers[0]} / ${f.seals[0]}`]],
    parties: [{ label: "Exporter / Экспортер", lines: [f.supplier.name, ...f.supplier.addr] }, { label: "Consignee / Получатель", lines: pty(IMP) }],
    table: { cols: [["Product / Продукция"], ["Batch / Партия"], ["Produced / Дата выработки"], ["Packages / Мест", "r"], ["Net, kg / Нетто, кг", "r"]],
      rows: f.lines.map((l) => [`${l.ru} / ${l.desc}`, batch, enDay(f.produced), num(l.packages, 0), num(l.net, 0)]) },
    blocks: [{ text: "The fish products described above come from an establishment under official control, were examined and found fit for human consumption, and meet the EAEU's common veterinary requirements. · Рыбная продукция получена на предприятии под официальным контролем, осмотрена, признана пригодной в пищу и соответствует Единым ветеринарным требованиям ЕАЭС." }],
    signer: { name: "Dr. Andrés Muñoz", role: "Official veterinarian · Государственный ветеринарный врач" }, place: "Puerto Montt", date: f.dates.vet, stamp: { text: "SERNAPESCA · CERTIFICADO OFICIAL" } };
}
/** Rosselkhoznadzor's import permit for goods under veterinary control, issued to the importer before import. */
function importPermit(f) {
  return { issuer: { name: "Федеральная служба по ветеринарному и фитосанитарному надзору (Россельхознадзор)", lines: ["Орликов пер., д. 1/11, Москва"], color: "#2b5d34" },
    title: "Разрешение на ввоз подконтрольных товаров", meta: [["Номер", f.permitNo], ["Дата выдачи", ruDay(D(-40))], ["Действует до", ruDay(D(140))], ["Страна происхождения", "Чили"]],
    parties: [{ label: "Получатель разрешения", lines: [IMP.name, ...IMP.addr, `ИНН ${IMP.inn}, ОГРН ${IMP.ogrn}`] }, { label: "Предприятие-экспортер", lines: [f.supplier.name, "CL-1045"] }],
    table: { cols: [["Товар"], ["Код ТН ВЭД"], ["Количество, кг", "r"], ["Пункт ввоза"]], rows: f.lines.map((l) => [l.ru, l.hs, num(60000, 0), "Морской пункт пропуска Большой порт Санкт-Петербург"]) },
    signer: { name: "Отдел импортно-экспортного контроля", role: "Россельхознадзор" }, place: "Москва", date: D(-40) };
}
/** A certificate of origin: the agreement's form СТ-2, or the chamber's general (non-preferential) one. */
function serbianCoo(f, { general }) {
  return { issuer: { name: "Privredna komora Srbije · Chamber of Commerce and Industry of Serbia", lines: ["Resavska 13-15", "Belgrade, Serbia"], color: "#1c3f7a" },
    title: general ? "Certificate of Origin" : "Certificate of Origin, Form СТ-2", subtitle: general ? "Non-preferential" : "Agreement on free trade between the EAEU and the Republic of Serbia",
    meta: [["No.", general ? f.coc : f.cooNo], ["Issued", enDay(f.dates.coo)], ["Country of origin", "Serbia"], ["Importing country", "Russian Federation"]],
    parties: [{ label: "1. Exporter", lines: [f.supplier.name, ...f.supplier.addr] }, { label: "2. Consignee", lines: pty(IMP) }],
    table: { cols: [["Marks"], ["Description"], ["HS code"], ["Origin criterion"], ["Quantity", "r"], ["Invoice"]], rows: f.lines.map((l) => [f.marks, l.desc, l.hs.slice(0, 6), general ? "—" : "WO", `${num(l.qty, 0)} kg`, `${f.invoiceNo}, ${enDay(f.dates.inv)}`]) },
    cert: "It is hereby certified that the goods described above originate in the Republic of Serbia.",
    signer: { name: "Jelena Nikolić", role: "Authorised officer" }, place: "Belgrade", date: f.dates.coo, stamp: { text: "PRIVREDNA KOMORA SRBIJE" } };
}
/** A road consignment note on the CMR form's trilingual boxes (box 13: the customs post of destination with its code). */
function cmrNote(f, { post, driver, place }) {
  const g = sum(f.lines, "gross"), p = sum(f.lines, "packages");
  return { issuer: { name: f.carrier.name, lines: f.carrier.addr, color: f.carrier.color }, title: "International Consignment Note (CMR)", titleRu: "Международная товарно-транспортная накладная",
    meta: [["CMR №", f.cmr], ["4. Место и дата погрузки / Übernahme / Taking over", `${f.from}, ${enDay(f.dates.cmr)}`], ["3. Место разгрузки / Auslieferung / Delivery", f.to], ["25. Тягач, полуприцеп / Kennzeichen / Vehicle", f.truck]],
    parties: [{ label: "1. Отправитель / Absender / Sender", lines: [f.supplier.name, ...f.supplier.addr] }, { label: "2. Получатель / Empfänger / Consignee", lines: pty(IMP) }, { label: "16. Перевозчик / Frachtführer / Carrier", lines: [f.carrier.name, ...f.carrier.addr] }],
    table: { cols: [["6. Знаки и номера / Marks"], ["7. Кол-во мест / Packages", "r"], ["9. Наименование груза / Goods"], ["11. Брутто, кг / Gross, kg", "r"]], rows: [[f.marks, num(p, 0), `${f.lines.map((l) => l.ru).join("; ")} / ${f.lines.map((l) => l.desc).join("; ")}`, num(g, 0)]] },
    blocks: [{ heading: "5. Прилагаемые документы / Beigefügte Dokumente / Documents attached", text: `Invoice ${f.invoiceNo}, packing list ${f.plNo}, TIR carnet` },
      { heading: "13. Указания отправителя / Anweisungen des Absenders / Sender's instructions", text: `Таможенное оформление: ${post}, Russia` },
      { heading: "15. Условия поставки / Frankatur / Terms", text: `${f.incoterm} ${f.place}` }],
    signer: { name: `Driver: ${driver}`, role: f.carrier.name }, place, date: f.dates.cmr, stamp: { text: `${f.carrier.name.toUpperCase()} · CMR` } };
}
/** The bank's SWIFT MT103 for an advance, as the importer's bank prints it: `amount` what it actually sent. */
function mt103(f, amount, ref) {
  return { issuer: { name: ISSUING.name, nameRu: ISSUING.ru, lines: ISSUING.addr, linesRu: [], color: ISSUING.color }, title: "Payment confirmation", titleRu: "Подтверждение платежа", subtitle: "SWIFT MT103",
    meta: [["Reference / Референс", ref], ["Value date / Дата валютирования", enDay(f.dates.pay)], ["Amount / Сумма (32A)", money(f, amount)], ["Charges / Комиссии (71A)", "OUR"]],
    parties: [{ label: "Ordering customer / Плательщик (50K)", lines: pty(IMP) }, { label: "Beneficiary / Получатель (59)", lines: [f.supplier.name, `${f.supplier.bank}, ${f.supplier.swift}`, `Account ${f.supplier.account}`] }],
    blocks: [{ heading: "Remittance information / Назначение платежа (70)", text: `Advance payment, proforma invoice ${f.proformaNo} of ${enDay(f.dates.pi)}, contract ${contractNo(f)}` }],
    signer: { name: "Operations · Операционный отдел", role: ISSUING.name }, place: "Saint Petersburg", date: f.dates.pay, stamp: { text: "BANK SAINT PETERSBURG · EXECUTED" } };
}
/** The vehicles' type approval (ОТТС) under TR CU 018/2011, issued to the importer for the models it lists. */
function typeApproval(f, models) {
  return { issuer: { name: "ЕВРАЗИЙСКИЙ ЭКОНОМИЧЕСКИЙ СОЮЗ", lines: ["Одобрение типа транспортного средства (ТР ТС 018/2011)"], color: "#2a4d7a", mark: "ЕАЭС" },
    title: "Одобрение типа транспортного средства", subtitle: f.typeNo,
    meta: [["Номер", f.typeNo], ["Дата оформления", ruDay(D(-90))], ["Действует до", ruDay(D(1000))], ["Орган по сертификации", "ООО «Автотест-Сертификация», RA.RU.10МТ02"]],
    parties: [{ label: "Заявитель", lines: [IMP.name, ...IMP.addr, `ИНН ${IMP.inn}, ОГРН ${IMP.ogrn}`] }, { label: "Изготовитель", lines: [f.supplier.name, ...f.supplier.addr] }],
    table: { cols: [["Марка, модель (тип)"], ["Категория"], ["Код ТН ВЭД ЕАЭС"]], rows: models.map((m) => [m, "M1", "8703231981"]) },
    blocks: [{ heading: "Соответствует требованиям", text: "ТР ТС 018/2011 «О безопасности колесных транспортных средств»; экологический класс 5" }],
    signer: { name: "С. Н. Морозов", role: "Руководитель органа по сертификации" }, place: "Москва", date: D(-90), qr: "fsa.gov.ru", stamp: { text: "АВТОТЕСТ-СЕРТИФИКАЦИЯ" } };
}
/** Roszdravnadzor's registration certificate of a medical device. */
function regCert(f) {
  return { issuer: { name: "Федеральная служба по надзору в сфере здравоохранения (Росздравнадзор)", lines: ["Славянская пл., д. 4, стр. 1, Москва"], color: "#1f4e79" },
    title: "Регистрационное удостоверение на медицинское изделие", subtitle: f.regNo,
    meta: [["Номер", f.regNo], ["Дата государственной регистрации", ruDay(D(-700))], ["Срок действия", "бессрочно"], ["Класс риска", "2б"]],
    parties: [{ label: "Производитель", lines: [f.supplier.name, ...f.supplier.addr] }, { label: "Уполномоченный представитель производителя", lines: [IMP.name, ...IMP.addr] }],
    table: { cols: [["Наименование медицинского изделия"], ["Код ТН ВЭД ЕАЭС"]], rows: f.lines.map((l) => [`${l.ru} ${l.model}`, l.hs]) },
    signer: { name: "Руководитель Росздравнадзора", role: "Росздравнадзор" }, place: "Москва", date: D(-700), qr: "roszdravnadzor.gov.ru" };
}
/** An air waybill the importer's forwarder issued as the airline's agent. */
function awbNote(f) {
  const g = sum(f.lines, "gross");
  return { issuer: issuerOf(f.forwarder), title: "Air Waybill", subtitle: "Not negotiable",
    meta: [["AWB No.", f.awb], ["Flight / date", `${f.flight} / ${enDay(f.dates.awb)}`], ["Airport of departure", f.from], ["Airport of destination", f.to]],
    parties: [{ label: "Shipper", lines: [f.supplier.name, ...f.supplier.addr] }, { label: "Consignee", lines: pty(IMP) }],
    table: { cols: [["Pieces", "r"], ["Gross weight, kg", "r"], ["Chargeable weight, kg", "r"], ["Nature and quantity of goods"]], rows: [[num(f.packages, 0), num(g, 0), num(Math.max(g, 420), 0), `${f.lines.map((l) => l.desc).join("; ")}. Marks: ${f.marks}`]] },
    blocks: [{ text: `Charges collect (${f.incoterm} ${f.place}). Handling: fragile, medical equipment.` }],
    signer: { name: "Issuing carrier's agent", role: f.forwarder.en ?? f.forwarder.name }, place: "Munich", date: f.dates.awb, stamp: { text: "AEROFLOT CARGO · AWB ISSUED" } };
}
/** The importer's credit with the import loan behind it (MT700), as its bank prints it. */
function wineCredit(f) {
  return { issuer: { name: ISSUING.name, nameRu: ISSUING.ru, lines: ISSUING.addr, linesRu: [], color: ISSUING.color }, title: "Irrevocable Documentary Credit", titleRu: "Безотзывный документарный аккредитив",
    meta: [["Credit No. / № (20)", f.lc], ["Date of issue / Дата (31C)", `${enDay(f.dates.lc)} · ${ruDay(f.dates.lc)}`], ["Expiry / Срок (31D)", `${enDay(D(20))}, Saint Petersburg`], ["Amount / Сумма (32B)", money(f, f.lcAmount)]],
    parties: [{ label: "Applicant / Приказодатель (50)", lines: pty(IMP) }, { label: "Beneficiary / Бенефициар (59)", lines: [f.supplier.name, ...f.supplier.addr, `${f.supplier.bank}, SWIFT ${f.supplier.swift}`] }],
    table: { cols: [["Field"], ["Terms"]], rows: [
      ["40E Applicable rules", "UCP latest version (UCP 600)"], ["41A Available with / by", `${ISSUING.name}, SWIFT ${ISSUING.bic}, by payment at sight`],
      ["43P Partial shipments", "Not allowed"], ["44A Taking in charge", f.from], ["44B Final destination", f.to],
      ["44C Latest date of shipment", enDay(f.dates.latest)],
      ["45A Goods", `${f.lines.map((l) => `${l.desc}, ${num(l.qty, 0)} ${l.unit}`).join("; ")}, as per proforma invoice ${f.proformaNo}, ${f.incoterm} ${f.place} (Incoterms 2020)`],
      ["46A Documents required", "Signed commercial invoice in 3 originals stating the credit number; packing list in 3 originals; CMR consignment note (sender's copy) naming the applicant as consignee"],
      ["48 Period for presentation", "Within 21 days after the date of shipment, within the validity of the credit"], ["49 Confirmation", "Without"],
    ] },
    blocks: [{ text: "Financed by the issuing bank's import loan to the applicant. · Финансируется импортным кредитом банка-эмитента приказодателю." }],
    signer: { name: "Trade Finance · Торговое финансирование", role: ISSUING.name }, place: "Saint Petersburg", date: f.dates.lc };
}
/** The line's agent at Vladivostok: the delivery order against the bill released by telex. */
function vvoDeliveryOrder(f) {
  return { issuer: { name: "Eastern Maritime Agency LLC", nameRu: "ООО «Восточное морское агентство»", lines: [], linesRu: ["ул. Стрельникова, д. 9, Владивосток, Россия"], color: "#24506b" }, title: "Delivery Order", titleRu: "Деливери-ордер",
    meta: [["No. / №", "EMA-DO-26-11872"], ["Date / Дата", `${enDay(D(0))} · ${ruDay(D(0))}`], ["Vessel / Судно", `${f.vessel} / ${f.voyage}`], ["Against / Основание", `B/L ${f.bl} (telex release)`]],
    parties: [{ label: "To the terminal / Терминалу", lines: ["Vladivostok Commercial Sea Port (ПАО «ВМТП»)", "Vladivostok"] }, { label: "Deliver to / Выдать", lines: pty(IMP) }],
    table: { cols: [["Cargo"], ["Units", "r"], ["Gross, kg", "r"]], rows: [["New passenger cars (RoRo)", num(sum(f.lines, "packages"), 0), num(sum(f.lines, "gross"), 0)]] },
    blocks: [{ text: `As agent for ${f.carrier.name}: release the vehicles above to the consignee, the bill released at origin by telex, the line's charges settled. · Как агент ${f.carrier.name}: выдать транспортные средства грузополучателю, коносамент освобожден в порту отправления (телекс-релиз), сборы линии оплачены.` }],
    signer: { name: "И. Ким", role: "Agency department · Агентский отдел" }, place: "Vladivostok", date: D(0), stamp: { text: "ВОСТОЧНОЕ МОРСКОЕ АГЕНТСТВО" } };
}
/** A bill of lading the line issued and released at origin by telex: the consignee named, no original sent. */
function telexBill(f) {
  const d = seaDoc(f, { kind: "Bill of Lading", consignee: pty(IMP), containers: ["RORO"], seals: ["—"] });
  d.meta2 = [["Shipped on board", enDay(f.dates.bl)], ["Freight", "Collect"], ["Originals", "Surrendered at Shanghai: TELEX RELEASE"]];
  d.table = { cols: [["Cargo"], ["Units", "r"], ["Description"], ["Gross, kg", "r"]], rows: [["RoRo", num(sum(f.lines, "packages"), 0), f.lines.map((l) => `${l.qty} × ${l.desc}`).join("; "), num(sum(f.lines, "gross"), 0)]], foot: [{ text: "Total" }, num(sum(f.lines, "packages"), 0), "", num(sum(f.lines, "gross"), 0)] };
  d.stamp = { text: "DALIAN PACIFIC LINE · TELEX RELEASED" };
  return d;
}

/** The bank's application for the import loan's tranche, as its system prints it: the importer signs it at the bank. */
function drawdown(f) {
  return { issuer: { name: ISSUING.name, nameRu: ISSUING.ru, lines: ISSUING.addr, linesRu: [], color: ISSUING.color }, title: "Application for a loan tranche", titleRu: "Заявление на выдачу транша",
    meta: [["No. / №", "BSPB-TR-26-0912-1"], ["Date / Дата", `${enDay(D(0))} · ${ruDay(D(0))}`], ["Loan agreement / Кредитный договор", "BSPB-IMPL-26-0912"], ["Amount / Сумма", money(f, total(f))]],
    parties: [{ label: "Borrower / Заемщик", lines: pty(IMP) }],
    blocks: [{ text: `The borrower asks for a tranche of ${money(f, total(f))} under loan agreement BSPB-IMPL-26-0912 to reimburse the bank's payment under documentary credit ${f.lc}, repayable by 1 March 2027. · Заемщик просит выдать транш на ${money(f, total(f))} по кредитному договору BSPB-IMPL-26-0912 для возмещения платежа банка по аккредитиву ${f.lc}, со сроком погашения до 01.03.2027.` }],
    signer: { name: "Trade Finance · Торговое финансирование", role: ISSUING.name }, place: "Saint Petersburg", date: D(0) };
}

// ------------------------------------------------------------------ the documents, in the order they are sent

S6.payment = "Open account: 100% within 45 days after the date of the sea waybill.";
const seaWaybill6 = seaDoc(S6, { kind: "Sea Waybill", consignee: pty(IMP), containers: S6.containers, seals: S6.seals });
seaWaybill6.issuer = { name: S6.carrier.name, lines: S6.carrier.addr, color: S6.carrier.color };
const docs6 = [
  ["01 Proforma invoice.pdf", proforma(S6)],
  ["02 Commercial invoice.pdf", invoice(S6)],
  ["03 Packing list.pdf", packingList(S6)],
  ["04 Ветеринарный сертификат (ОШИБКА - другая партия).pdf", vetCert(S6, S6.badBatch)],
  ["04 Ветеринарный сертификат (исправлено).pdf", vetCert(S6, S6.batch)],
  ["05 Sea waybill.pdf", seaWaybill6],
  ["06 Freight invoice.pdf", freightInvoice(S6, { name: S6.forwarder.en, addr: S6.forwarder.addr, color: S6.forwarder.color }, S6.freight, S6.bl, `sea waybill ${S6.bl}`)],
  ["07 Разрешение Россельхознадзора.pdf", importPermit(S6)],
  ["08 Внешнеторговый контракт.pdf", contract(S6)],
  ["09 Деливери-ордер.pdf", (() => { const d = deliveryOrder({ ...S6, container: S6.containers[0] }, { no: "NF-DO-26-0412", day: D(0), against: `Sea waybill ${S6.bl}` });
    // (the importer's forwarder is the line's agent at the port here: the order is its own)
    d.issuer = { name: S6.forwarder.en, nameRu: S6.forwarder.name, lines: [], linesRu: S6.forwarder.addr, color: S6.forwarder.color }; d.stamp = { text: "НОРД ФРЕЙТ" }; return d; })()],
];
S7.payment = `Documentary collection, documents against payment (D/P), through the buyer's bank: ${ISSUING.name}.`;
const docs7 = [
  ["01 Proforma invoice.pdf", proforma(S7)],
  ["02 Commercial invoice.pdf", invoice(S7)],
  ["03 Packing list.pdf", packingList(S7)],
  ["04 Сертификат о происхождении (ОШИБКА - общая форма, не СТ-2).pdf", serbianCoo(S7, { general: true })],
  ["04 Сертификат о происхождении (исправлено).pdf", serbianCoo(S7, { general: false })],
  ["05 CMR.pdf", cmrNote(S7, { post: "Таможенный пост МАПП Верхний Ларс, 10803040", driver: "Dragan Ilić", place: "Arilje" })],
  ["06 Требование об оплате (банк).pdf", bankDemand(S7, { ref: S7.collRef })],
  ["07 Внешнеторговый контракт.pdf", contract(S7)],
  ["08 Декларация о соответствии.pdf", doconf(S7, { no: "RS.РА01.В.40417/26", reg: "ТР ТС 021/2011 «О безопасности пищевой продукции»" })],
];
S8.payment = "100% advance payment by bank transfer against the proforma invoice, before shipment.";
const docs8 = [
  ["01 Proforma invoice.pdf", proforma(S8)],
  ["02 Подтверждение платежа MT103 (ОШИБКА - сумма меньше проформы).pdf", mt103(S8, total(S8) - S8.shortBy, "BSPB-MT103-26-30771")],
  ["02 Подтверждение платежа MT103 (исправлено).pdf", mt103(S8, total(S8), "BSPB-MT103-26-30771")],
  ["03 Commercial invoice.pdf", invoice(S8)],
  ["04 Packing list.pdf", packingList(S8)],
  ["05 Bill of lading (telex release).pdf", telexBill(S8)],
  ["06 Freight invoice.pdf", freightInvoice(S8, { name: S8.carrier.name, addr: S8.carrier.addr, color: S8.carrier.color }, S8.freight, S8.bl, `bill of lading ${S8.bl}`)],
  ["07 ОТТС (ОШИБКА - другие модели).pdf", typeApproval(S8, S8.badModels)],
  ["07 ОТТС (исправлено).pdf", typeApproval(S8, S8.models)],
  ["08 Деливери-ордер.pdf", vvoDeliveryOrder(S8)],
  ["09 Внешнеторговый контракт.pdf", contract(S8)],
];
S9.payment = "Open account: 100% within 60 days after the date of the air waybill.";
const inv9bad = invoice(S9); inv9bad.table.rows = inv9bad.table.rows.map((r) => r.map((c, i) => (i === 2 ? String(c).slice(0, 6) : c)));
const docs9 = [
  ["01 Proforma invoice.pdf", proforma(S9)],
  ["02 Commercial invoice (ОШИБКА - код из 6 цифр).pdf", inv9bad],
  ["02 Commercial invoice (исправлено).pdf", invoice(S9)],
  ["03 Packing list.pdf", packingList(S9)],
  ["04 Air waybill.pdf", awbNote(S9)],
  ["05 Freight invoice.pdf", freightInvoice(S9, { name: S9.forwarder.en, addr: S9.forwarder.addr, color: S9.forwarder.color }, S9.freight, S9.awb, `air waybill ${S9.awb}`)],
  ["06 Регистрационное удостоверение.pdf", regCert(S9)],
  ["07 Декларация о соответствии.pdf", doconf(S9, { no: S9.doconfNo, reg: "ТР ТС 020/2011 «Электромагнитная совместимость технических средств»" })],
  ["08 Внешнеторговый контракт.pdf", contract(S9)],
];
S10.payment = `Irrevocable documentary credit to be opened by ${ISSUING.name}, available by payment at sight.`;
const docs10 = [
  ["01 Proforma invoice.pdf", proforma(S10)],
  ["02 Аккредитив (банк).pdf", wineCredit(S10)],
  ["03 Commercial invoice.pdf", invoice(S10, { credit: S10.lc })],
  ["04 Packing list.pdf", packingList(S10)],
  ["05 CMR (отгрузка позже последней даты по аккредитиву).pdf", cmrNote(S10, { post: "Таможенный пост МАПП Верхний Ларс, 10803040", driver: "Levan Kapanadze", place: "Telavi" })],
  ["06 Внешнеторговый контракт.pdf", contract(S10)],
  ["07 Заявление на выдачу транша (банк).pdf", drawdown(S10)],
];

// ------------------------------------------------------------------ what to choose, and what Sila should catch

const SEL6 = { title: S6.title, sub: `${S6.supplier.name} (Чили) продает мороженый лосось, FOB San Antonio, ${S6.currency} ${ruNum(total(S6))}, открытый счет. Перевозку бронирует экспедитор импортера ${S6.forwarder.name}, указанный при открытии; морская накладная.`,
  sections: [
    { heading: importerAs, rows: deal(S6, { pay: "Открытый счет", how: "Море", doc: "Морская накладная", at: "Большой порт Санкт-Петербург", sup: "Чили", books: "Перевозку бронируете вы",
      more: [["Сделка", "Кто бронирует перевозку?", `Ваш экспедитор: новый, ${S6.forwarder.name}, ${S6.forwarder.email}`]] }) },
    { heading: "Что Sila спросит позже", rows: [...linesRu(S6), ["Партия (упаковочный лист)", `${S6.batch}, выработана ${ruDay(S6.produced)}`], ["Ветеринарный сертификат", `${S6.vetNo}, партия ${S6.batch}`], ["Морская накладная", `${S6.bl}, ${S6.vessel} / ${S6.voyage}, контейнер ${S6.containers[0]}`], ["Разрешение Россельхознадзора", S6.permitNo]] },
    { heading: "Кто загружает какой файл", rows: [[S6.supplier.name, "01 проформа-инвойс, 02 инвойс, 03 упаковочный лист (с партией), 04 ветеринарный сертификат (сначала с ошибкой, затем исправленный)"], [S6.forwarder.name, "05 морская накладная, 06 счет за фрахт, 09 деливери-ордер (как агент линии в порту)"], [IMP.name, "07 разрешение Россельхознадзора, 08 контракт"]] },
    { heading: "Что Sila должна выявить", rows: [["04 сертификат с ошибкой", `Сертификат называет партию ${S6.badBatch}, а в упаковочном листе — ${S6.batch}: это сертификат не на эту партию`]] },
  ] };
const SEL7 = { title: S7.title, sub: `${S7.supplier.name} (Сербия) продает мороженую малину, CPT Москва, ${S7.currency} ${ruNum(total(S7))}, документарное инкассо D/P через ${IMP.bank}. По соглашению ЕАЭС – Сербия пошлина 0 % при сертификате формы СТ-2.`,
  sections: [
    { heading: importerAs, rows: deal(S7, { pay: "Документарное инкассо, затем Против платежа (D/P)", how: "Автотранспорт", at: "МАПП Верхний Ларс", sup: "Сербия", books: "Перевозку бронирует поставщик" }) },
    { heading: "Что Sila спросит позже", rows: [["Банк импортера", `${IMP.bank}, ${ISSUING.email} (по ссылке)`], ...linesRu(S7), ["Сертификат о происхождении", `${S7.cooNo}, форма СТ-2`], ["CMR", `${S7.cmr}, ${S7.truck}`]] },
    { heading: "Кто загружает какой файл", rows: [[S7.supplier.name, "01 проформа-инвойс, 02 инвойс, 03 упаковочный лист, 04 сертификат о происхождении (сначала общий, затем СТ-2), 05 CMR"], [ISSUING.ru, "06 требование об оплате"], [IMP.name, "07 контракт, 08 декларация о соответствии ТР ТС 021/2011"]] },
    { heading: "Что Sila должна выявить", rows: [["04 сертификат общей формы", "Сертификат не формы СТ-2: преференция по соглашению с Сербией не подтверждена, пошлина 10 % вместо 0 %"]] },
  ] };
const SEL8 = { title: S8.title, sub: `${S8.supplier.name} (Китай) продает новые легковые автомобили, FOB Shanghai, ${S8.currency} ${ruNum(total(S8))}, предоплата. Линию бронирует сам импортер, без экспедитора; коносамент освобожден телексом.`,
  sections: [
    { heading: importerAs, rows: deal(S8, { pay: "Предоплата", how: "Море", doc: "Бумажный коносамент", at: "Морской порт Владивосток", sup: "Китай", books: "Перевозку бронируете вы",
      more: [["Сделка", "Кто бронирует перевозку?", "Вы сами, без экспедитора"]] }) },
    { heading: "Что Sila спросит позже", rows: [...linesRu(S8), ["Подтверждение платежа", "BSPB-MT103-26-30771"], ["Коносамент", `${S8.bl}, ${S8.vessel} / ${S8.voyage}, освобожден телексом`], ["ОТТС", `${S8.typeNo}, модели ${S8.models.join(", ")}`]] },
    { heading: "Кто загружает какой файл", rows: [[S8.supplier.name, "01 проформа-инвойс, 03 инвойс, 04 упаковочный лист"], [IMP.name, "02 подтверждение платежа (сначала на меньшую сумму, затем полное), 05 коносамент, 06 счет за фрахт, 07 ОТТС (сначала с другими моделями, затем исправленное), 09 контракт"], ["Агент линии во Владивостоке", "08 деливери-ордер"]] },
    { heading: "Что Sila должна выявить", rows: [["02 платеж с ошибкой", `Переведено USD ${ruNum(total(S8) - S8.shortBy)} при проформе USD ${ruNum(total(S8))}: недоплата USD ${ruNum(S8.shortBy)}`], ["07 ОТТС с ошибкой", "ОТТС не охватывает модель Everstar E5 2.0 из инвойса"]] },
  ] };
const SEL9 = { title: S9.title, sub: `${S9.supplier.name} (Германия) продает мониторы пациента, EXW München, ${S9.currency} ${ruNum(total(S9))}, открытый счет. Экспедитора импортер указывает уже после открытия досье.`,
  sections: [
    { heading: importerAs, rows: deal(S9, { pay: "Открытый счет", how: "Воздух", at: "Аэропорт Шереметьево", sup: "Германия", books: "Перевозку бронируете вы",
      more: [["Сделка", "Кто бронирует перевозку?", "Выбрать позже"]] }) },
    { heading: "Что Sila спросит позже", rows: [["Экспедитор (после открытия)", `${S9.forwarder.name}, ${S9.forwarder.email}`], ...linesRu(S9), ["Авиагрузовая накладная", `${S9.awb}, рейс ${S9.flight}`], ["Регистрационное удостоверение", S9.regNo]] },
    { heading: "Кто загружает какой файл", rows: [[S9.supplier.name, "01 проформа-инвойс, 02 инвойс (сначала с кодом из 6 цифр, затем исправленный), 03 упаковочный лист"], [S9.forwarder.name, "04 авиагрузовая накладная, 05 счет за фрахт"], [IMP.name, "06 регистрационное удостоверение, 07 декларация о соответствии, 08 контракт"]] },
    { heading: "Что Sila должна выявить", rows: [["02 инвойс с ошибкой", "Код ТН ВЭД 901819 из 6 цифр: Sila просит 10-значный код"]] },
  ] };
const SEL10 = { title: S10.title, sub: `${S10.supplier.name} (Грузия) продает вино «Саперави», DAP Москва, ${S10.currency} ${ruNum(total(S10))}, аккредитив ${IMP.bank} на USD ${ruNum(S10.lcAmount)}, профинансированный импортным кредитом банка.`,
  sections: [
    { heading: importerAs, rows: deal(S10, { pay: "Аккредитив, затем Импортный кредит (постфинансирование)", how: "Автотранспорт", at: "МАПП Верхний Ларс", sup: "Грузия", books: "Перевозку бронирует поставщик" }) },
    { heading: "Что Sila спросит позже", rows: [["Банк-эмитент", `${IMP.bank}, ${ISSUING.email} (по ссылке)`], ["Аккредитив (загружает банк)", `${S10.lc}, USD ${ruNum(S10.lcAmount)}, последняя дата отгрузки ${ruDay(S10.dates.latest)}`], ...linesRu(S10), ["CMR", `${S10.cmr}, отгрузка ${ruDay(S10.dates.cmr)}`]] },
    { heading: "Кто загружает какой файл", rows: [[S10.supplier.name, "01 проформа-инвойс, 03 инвойс, 04 упаковочный лист, 05 CMR"], [ISSUING.ru, "02 аккредитив; решение по документам; заявление на транш импортного кредита"], [IMP.name, "06 контракт; отказ от возражений по расхождению"]] },
    { heading: "Что Sila должна выявить", rows: [["05 CMR", `Отгрузка ${ruDay(S10.dates.cmr)} позже последней даты по аккредитиву ${ruDay(S10.dates.latest)}: банк отказывает, импортер отказывается от возражений, банк платит за счет кредита`]] },
  ] };

const shipments = [
  { key: S6.key, select: SEL6, docs: docs6 }, { key: S7.key, select: SEL7, docs: docs7 }, { key: S8.key, select: SEL8, docs: docs8 },
  { key: S9.key, select: SEL9, docs: docs9 }, { key: S10.key, select: SEL10, docs: docs10 },
];
const readme = `# Ручные прогоны 06–10

Импортер: ${IMP.name}; таможенный представитель: ${BROKER}; банк импортера: ${IMP.bank} (по ссылке, ${ISSUING.email}).
Поставщики, экспедиторы, перевозчики и агенты работают по своим ссылкам. В каждой папке: «00 Что выбрать.pdf» и документы в
порядке отправки; файл «(ОШИБКА - …)» загружается первым, затем «(исправлено)».

${[SEL6, SEL7, SEL8, SEL9, SEL10].map((s) => `## ${s.title}\n\n${s.sub}\n`).join("\n")}`;

if (require.main === module) {
  const out = path.resolve(process.argv[2] ?? "ru-06-10");
  writePack({ out, readme, shipments }).then((zip) => console.log(`written: ${out} and ${zip}`), (e) => { console.error(e.message); process.exit(1); });
}
module.exports = { S6, S7, S8, S9, S10, issuerOf, cmrNote, mt103, awbNote };
