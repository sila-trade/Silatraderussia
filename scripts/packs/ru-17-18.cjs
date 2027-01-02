// Manual runs 17 and 18: the shapes of the real shipments' run (docs/build/REAL-SHIPMENTS-RUN.md), with invented
// parties, numbers and figures (nothing of the real sets: no name, number, figure or layout copied from them). The
// broker, ООО «Оазис Таможенный Брокер», runs every file for its clients:
//  17 a groupage truck from Türkiye under a TIR carnet to the Львовский post: four suppliers, one invoice each (c64), four
//     clients, four files on the one truck, the broker alone for each client (off Sila), no supplier e-mail, every
//     document uploaded by the broker. The truck is Russian: its plates in Cyrillic on the carnet, typed in Latin letters
//     on the CMR, the tractor's and the trailer's plates in one field. One CMR's box 13 names the Черноголовский post
//     (planted, then corrected). File 17c carries an industrial controller under 8537 and a pump under 8413.
//  18 one truck, one invoice, FCA, open account, the file opened after the goods left, run to the declaration sheet.
// Their papers are laid out as the trade prints them, with what the real run's reader missed: a bilingual invoice with
// its totals as the table's last row and one line running over two rows, a packing list with one places cell merged
// over two lines, the consignee on the CMR in Latin letters. Everything is made up. Layout: kit.cjs (README.md here).
//   node scripts/packs/ru-17-18.cjs <out dir>   (writes <out dir> and <out dir>.zip)
const path = require("path");
const { num, ruNum, sum, ruDay, enDay, writePack, dayFrom, PRINT_DAY, fresh } = require("./kit.cjs");

const D = (n) => dayFrom(PRINT_DAY, n);
const BROKER = "ООО «Оазис Таможенный Брокер»";
const esc = (x) => String(x).replace(/&/g, "&amp;").replace(/</g, "&lt;");

// ------------------------------------------------------------------ numbers that pass the code's checks (made up)

/** a company's ИНН of 10 digits with its check digit */
const inn10 = (nine) => { const w = [2, 4, 10, 3, 5, 9, 4, 6, 8]; return nine + (([...nine].reduce((a, d, i) => a + +d * w[i], 0) % 11) % 10); };
/** an ОГРН of 13 digits with its check digit */
const ogrn13 = (twelve) => twelve + String((BigInt(twelve) % 11n) % 10n);
const client = (name, en, nine, twelve, addr) => { const inn = inn10(nine); return { name, en, inn, ogrn: ogrn13(twelve), kpp: `${inn.slice(0, 4)}01001`, addr }; };

const CLIENTS = {
  a: client("ООО «Северная Мануфактура»", "OOO SEVERNAYA MANUFAKTURA", "503618274", "125503618274", "Московская обл., г. Подольск, ул. Правды, д. 20"),
  b: client("ООО «Домашний Уклад»", "OOO DOMASHNIY UKLAD", "502741936", "125502741936", "Московская обл., г. Чехов, ул. Полиграфистов, д. 4"),
  c: client("ООО «Промавтоматика Центр»", "OOO PROMAVTOMATIKA TSENTR", "507293815", "125507293815", "Московская обл., г. Климовск, ул. Заводская, д. 7"),
  d: client("ООО «Текстиль Линия»", "OOO TEKSTIL LINIYA", "503384170", "125503384170", "Московская обл., г. Серпухов, ул. Ворошилова, д. 112"),
  e: client("ООО «АлюмСтрой Профиль»", "OOO ALYUMSTROY PROFIL", "504815263", "125504815263", "Московская обл., г. Домодедово, ул. Каширское ш., д. 56"),
};

// the truck: a Russian carrier's tractor and trailer, a TIR carnet from the Russian association
const CARRIER = { name: "ООО «Трансавто-Юг»", en: "TRANSAVTO-YUG LLC", addr: ["г. Ростов-на-Дону, ул. Доватора, д. 150", "Россия"], color: "#3d4f1f" };
const PLATES = { ru: "Р 417 ХК 161 / ЕА 2291 61", lat: "P417XK161/EA229161" };
const CARNET = { no: fresh("XB64821957"), issuer: "Ассоциация международных автомобильных перевозчиков (АСМАП)", day: D(-4), until: D(56) };
const POST = { ok: "Львовский таможенный пост, 10132110", wrong: "Черноголовский таможенный пост, 10132250" };
const ROUTE = "Türkiye – Georgia – Verkhny Lars – Moscow region";

// ------------------------------------------------------------------ the five consignments

const mk = (o) => ({ currency: "USD", incoterm: "CPT", place: "Lvovsky, Moscow region", ...o });
const F = [
  mk({ key: "17a-futbolki", letter: "a", title: "17a. Сборный грузовик под книжкой МДП: трикотаж (клиент 1 из 4)", cl: CLIENTS.a,
    supplier: { name: "Bursa Örme Tekstil San. Tic. Ltd. Şti.", addr: ["Demirtaş OSB, Mustafa Karaer Cd. No: 21", "Osmangazi, Bursa, Türkiye"], color: "#6b2b57", bank: "Türkiye Garanti Bankası A.Ş., Bursa", swift: "TGBATRIS", account: "TR71 0006 2000 4410 0006 2983 14" },
    invoiceNo: fresh("BOT-2026-1184"), plNo: fresh("BOT-PL-2026-1184"), cmr: fresh("TR-CMR-26-71402"), marks: "SM / LVOV / 1-46",
    lines: [{ desc: "Cotton knitted T-shirts, short sleeve, men's, assorted sizes S-XXL", ru: "футболки трикотажные хлопчатобумажные мужские", hs: "6109100000", unit: "pcs", qty: 3600, price: 3.15, packages: 30, net: 612, gross: 655 },
      { desc: "Cotton knitted T-shirts, long sleeve, women's", ru: "футболки трикотажные хлопчатобумажные женские с длинным рукавом", hs: "6109100000", unit: "pcs", qty: 1400, price: 4.4, packages: 16, net: 266, gross: 287, long: true }] }),
  mk({ key: "17b-posuda", letter: "b", title: "17b. Сборный грузовик под книжкой МДП: кухонная посуда из пластмасс (клиент 2 из 4)", cl: CLIENTS.b,
    supplier: { name: "Gebze Plastik Ev Eşyaları A.Ş.", addr: ["Güzeller OSB, İnönü Cd. No: 48", "Gebze, Kocaeli, Türkiye"], color: "#1f5b6b", bank: "Akbank T.A.Ş., Gebze", swift: "AKBKTRIS", account: "TR12 0004 6000 7788 8000 1432 55" },
    invoiceNo: fresh("GPE/26/0931"), plNo: fresh("GPE/PL/26/0931"), cmr: fresh("TR-CMR-26-71403"), marks: "DU / LVOV / 1-58",
    lines: [{ desc: "Plastic food storage containers, set of 3", ru: "контейнеры пищевые из пластмассы, набор из 3 шт.", hs: "3924100000", unit: "sets", qty: 2400, price: 2.1, packages: 40, net: 720, gross: 790, merge: true },
      { desc: "Plastic kitchen colanders, 24 cm", ru: "дуршлаги кухонные из пластмассы", hs: "3924100000", unit: "pcs", qty: 1800, price: 1.35, packages: 18, net: 270, gross: 301, merge: true }] }),
  mk({ key: "17c-kontroller-nasos", letter: "c", title: "17c. Сборный грузовик под книжкой МДП: контроллеры и насосы (клиент 3 из 4)", cl: CLIENTS.c,
    supplier: { name: "Ege Endüstriyel Otomasyon San. A.Ş.", addr: ["Atatürk OSB, 10007 Sk. No: 3", "Çiğli, İzmir, Türkiye"], color: "#2b3f6b", bank: "Yapı ve Kredi Bankası A.Ş., İzmir", swift: "YAPITRIS", account: "TR40 0006 7010 0000 0073 4411 09" },
    invoiceNo: fresh("EEO-INV-260412"), plNo: fresh("EEO-PL-260412"), cmr: fresh("TR-CMR-26-71404"), marks: "PAC / LVOV / 1-12", badPost: true,
    lines: [{ desc: "Programmable logic controllers with memory, industrial, 24 V DC, model EO-PLC 220", ru: "контроллеры программируемые логические промышленные", hs: "8537109100", unit: "pcs", qty: 60, price: 212, packages: 4, net: 96, gross: 118, model: "EO-PLC 220" },
      { desc: "Submersible single-stage centrifugal pumps for drainage water, model EO-SP 75", ru: "насосы погружные центробежные одноступенчатые дренажные", hs: "8413702100", unit: "pcs", qty: 40, price: 168, packages: 8, net: 520, gross: 584, model: "EO-SP 75" }] }),
  mk({ key: "17d-polotenca", letter: "d", title: "17d. Сборный грузовик под книжкой МДП: махровые полотенца (клиент 4 из 4)", cl: CLIENTS.d,
    supplier: { name: "Uşak Havlu ve Bornoz Ltd. Şti.", addr: ["Uşak OSB, 2. Cadde No: 17", "Uşak, Türkiye"], color: "#7b4b1f", bank: "Türkiye Halk Bankası A.Ş., Uşak", swift: "TRHBTR2A", account: "TR58 0001 2009 7000 0010 2611 43" },
    invoiceNo: fresh("UHB 2026/377"), plNo: fresh("UHB PL 2026/377"), cmr: fresh("TR-CMR-26-71405"), marks: "TL / LVOV / 1-64",
    lines: [{ desc: "Cotton terry towels, 50 x 90 cm", ru: "полотенца махровые хлопчатобумажные", hs: "6302600000", unit: "pcs", qty: 5200, price: 1.95, packages: 40, net: 1510, gross: 1580 },
      { desc: "Cotton terry bath towels, 70 x 140 cm", ru: "полотенца банные махровые хлопчатобумажные", hs: "6302600000", unit: "pcs", qty: 2100, price: 4.6, packages: 24, net: 1150, gross: 1210 }] }),
];
const S18 = mk({ key: "18-profili", letter: "e", title: "18. Один грузовик, FCA, открытый счет, файл открыт после отгрузки: алюминиевые профили", cl: CLIENTS.e,
  incoterm: "FCA", place: "Kayseri, Türkiye",
  supplier: { name: "Kayseri Alüminyum Profil San. ve Tic. A.Ş.", addr: ["Kayseri OSB, 18. Cadde No: 9", "Melikgazi, Kayseri, Türkiye"], color: "#5a5f66", bank: "Türkiye Vakıflar Bankası T.A.O., Kayseri", swift: "TVBATR2A", account: "TR03 0001 5001 5800 7301 2299 71" },
  carrier2: { name: "Kapadokya Lojistik Nakliyat A.Ş.", addr: ["Organize Sanayi, 6. Cadde No: 30", "Kayseri, Türkiye"], color: "#6b3f1f" }, plates2: "38 AKP 714 / 38 AKR 209",
  invoiceNo: fresh("KAP-26-00518"), plNo: fresh("KAP-PL-26-00518"), cmr: fresh("TR-CMR-26-80517"), marks: "ASP / DMD / 1-22",
  lines: [{ desc: "Aluminium alloy profiles for window frames, 6063-T5, anodised, 6 m", ru: "профили из алюминиевых сплавов для оконных рам", hs: "7604299000", unit: "kg", qty: 14200, price: 4.05, packages: 14, net: 14200, gross: 14650, long: true },
    { desc: "Aluminium alloy profiles for curtain walls, 6063-T6, 6 m", ru: "профили из алюминиевых сплавов для фасадов", hs: "7604299000", unit: "kg", qty: 6300, price: 4.35, packages: 8, net: 6300, gross: 6510 }] });

const lineAmt = (l) => Math.round(l.qty * l.price * 100) / 100;
const total = (f) => f.lines.reduce((a, l) => a + lineAmt(l), 0);
const dates = { inv: D(-4), cmr: D(-3), eta: D(2) };
const head = (f) => ({ name: f.supplier.name, lines: f.supplier.addr, color: f.supplier.color });
const buyer = (f) => [`${f.cl.name} / ${f.cl.en}`, f.cl.addr, `ИНН/INN ${f.cl.inn}, КПП/KPP ${f.cl.kpp}, ОГРН/OGRN ${f.cl.ogrn}`];
const contractNo = (f) => `${f.invoiceNo.replace(/[^A-Z]/g, "").slice(0, 3)}-RU-${f.cl.inn.slice(-4)}/26`;

// ------------------------------------------------------------------ the documents

/** the goods table as the trade prints it: a long line over two rows, the totals as the table's last row */
function invoiceTable(f) {
  const rows = [];
  f.lines.forEach((l, i) => {
    const cells = `<td class="n">${num(l.qty, 0)} ${l.unit}</td><td class="n">${num(l.price)}</td><td class="n">${num(lineAmt(l))}</td>`;
    if (l.long) { // (the description runs on in a second row, with no figures in it)
      const cut = l.desc.indexOf(",", 20);
      rows.push(`<tr><td>${i + 1}</td><td>${esc(l.ru[0].toUpperCase() + l.ru.slice(1))} / ${esc(l.desc.slice(0, cut + 1))}</td><td>${l.hs}</td><td>TR</td>${cells}</tr>`);
      rows.push(`<tr><td></td><td>${esc(l.desc.slice(cut + 2))}</td><td></td><td></td><td></td><td></td><td></td></tr>`);
    } else rows.push(`<tr><td>${i + 1}</td><td>${esc(l.ru[0].toUpperCase() + l.ru.slice(1))} / ${esc(l.desc)}</td><td>${l.hs}</td><td>TR</td>${cells}</tr>`);
  });
  rows.push(`<tr><td></td><td><b>ИТОГО / TOTAL</b></td><td></td><td></td><td class="n"><b>${num(sum(f.lines, "packages"), 0)} колл.</b></td><td></td><td class="n"><b>${num(total(f))}</b></td></tr>`);
  return `<table><thead><tr><th>№</th><th>Наименование товара / Description of goods</th><th>Код ТН ВЭД / GTIP</th><th>Происх. / Origin</th><th class="n">Кол-во / Qty</th><th class="n">Цена / Unit price, ${f.currency}</th><th class="n">Сумма / Amount, ${f.currency}</th></tr></thead><tbody>${rows.join("")}</tbody></table>`;
}
function invoice(f) {
  return { issuer: head(f), title: "Commercial Invoice", titleRu: "Инвойс", meta: [["Invoice No / Инвойс №", f.invoiceNo], ["Date / Дата", enDay(dates.inv)], ["Delivery terms / Условия поставки", `${f.incoterm} ${f.place} (Incoterms 2020)`], ["Currency / Валюта", f.currency]],
    meta2: [["Contract / Контракт", `${contractNo(f)} от ${ruDay(D(-60))}`], ["Payment / Оплата", "Open account, 45 days from the CMR date / 45 дней от даты CMR"]],
    parties: [{ label: "Seller / Продавец", lines: [f.supplier.name, ...f.supplier.addr] }, { label: "Buyer, consignee / Покупатель, грузополучатель", lines: buyer(f) }],
    blocks: [{ html: invoiceTable(f) },
      { heading: "Gross, net, packages / Брутто, нетто, места", text: `Gross ${num(sum(f.lines, "gross"), 0)} kg, net ${num(sum(f.lines, "net"), 0)} kg, ${num(sum(f.lines, "packages"), 0)} packages. Marks: ${f.marks}` },
      { heading: "Origin / Происхождение", text: "The goods are of Turkish origin, manufactured by the seller. / Товары произведены продавцом в Турции." },
      { heading: "Bank details / Банковские реквизиты", text: `${f.supplier.bank}, SWIFT ${f.supplier.swift}, IBAN ${f.supplier.account}` }],
    signer: { name: "Murat Demir", role: "Export Manager / Менеджер по экспорту" }, place: f.supplier.addr.at(-1), date: dates.inv, stamp: { text: f.supplier.name.toUpperCase() } };
}
/** the packing list: where two lines share their cartons, the places cell is merged over both */
function packingList(f) {
  const merged = f.lines.filter((l) => l.merge);
  const rows = f.lines.map((l, i) => {
    const places = !l.merge ? `<td class="n">${num(l.packages, 0)}</td>` : l === merged[0] ? `<td class="n" rowspan="${merged.length}">${num(sum(merged, "packages"), 0)}<br><small>(смешанная упаковка / mixed cartons)</small></td>` : "";
    return `<tr><td>${i + 1}</td><td>${esc(l.ru[0].toUpperCase() + l.ru.slice(1))} / ${esc(l.desc)}</td><td>${l.hs}</td><td class="n">${num(l.qty, 0)} ${l.unit}</td>${places}<td class="n">${num(l.net, 0)}</td><td class="n">${num(l.gross, 0)}</td></tr>`;
  });
  rows.push(`<tr><td></td><td><b>ИТОГО / TOTAL</b></td><td></td><td></td><td class="n"><b>${num(sum(f.lines, "packages"), 0)}</b></td><td class="n"><b>${num(sum(f.lines, "net"), 0)}</b></td><td class="n"><b>${num(sum(f.lines, "gross"), 0)}</b></td></tr>`);
  return { issuer: head(f), title: "Packing List", titleRu: "Упаковочный лист", meta: [["No / №", f.plNo], ["Date / Дата", enDay(dates.inv)], ["Invoice / Инвойс", f.invoiceNo], ["Marks / Маркировка", f.marks]],
    parties: [{ label: "Shipper / Грузоотправитель", lines: [f.supplier.name, ...f.supplier.addr] }, { label: "Consignee / Грузополучатель", lines: buyer(f) }],
    blocks: [{ html: `<table><thead><tr><th>№</th><th>Наименование / Description</th><th>Код ТН ВЭД / GTIP</th><th class="n">Кол-во / Qty</th><th class="n">Мест / Packages</th><th class="n">Нетто, кг / Net, kg</th><th class="n">Брутто, кг / Gross, kg</th></tr></thead><tbody>${rows.join("")}</tbody></table>` }],
    signer: { name: "Murat Demir", role: "Export Manager" }, place: f.supplier.addr.at(-1), date: dates.inv };
}
/** the CMR as the Turkish sender types it: the consignee and the plates in Latin letters, the two plates in one field */
function cmr(f, { post = POST.ok, carrier = CARRIER, plates = PLATES.lat, tir = true, to = "Lvovsky, Moscow region, Russia" } = {}) {
  return { issuer: { name: carrier.en ?? carrier.name, lines: carrier.addr, color: carrier.color }, title: "International Consignment Note (CMR)", titleRu: "Международная товарно-транспортная накладная",
    meta: [["CMR №", f.cmr], ["4. Taking over / Место и дата погрузки", `${f.supplier.addr.at(-1)}, ${enDay(dates.cmr)}`], ["3. Delivery / Место разгрузки", to], ["25. Vehicle / Тягач, полуприцеп", plates]],
    parties: [{ label: "1. Sender / Отправитель", lines: [f.supplier.name, ...f.supplier.addr] },
      { label: "2. Consignee / Получатель", lines: [f.cl.en, f.cl.addr.replace("Московская обл.", "Moscow region").replace(/г\. /, "").replace("ул.", "ul.").replace("д.", "d.").replace("ш.", "sh."), `INN ${f.cl.inn}`] },
      { label: "16. Carrier / Перевозчик", lines: [carrier.en ?? carrier.name, ...carrier.addr] }],
    table: { cols: [["6. Marks / Знаки"], ["7. Packages / Мест", "r"], ["9. Goods / Наименование груза"], ["10. HS / Код"], ["11. Gross, kg / Брутто", "r"]],
      rows: f.lines.map((l) => [f.marks, num(l.packages, 0), l.desc, l.hs.slice(0, 6), num(l.gross, 0)]) },
    blocks: [{ heading: "5. Documents attached / Прилагаемые документы", text: `Invoice ${f.invoiceNo}, packing list ${f.plNo}${tir ? `, TIR carnet ${CARNET.no}` : ""}` },
      { heading: "13. Sender's instructions / Указания отправителя", text: `Customs clearance / Таможенное оформление: ${post}` },
      { heading: "15. Terms / Условия поставки", text: `${f.incoterm} ${f.place}` }, { heading: "Route / Маршрут", text: tir ? ROUTE : "Türkiye – Georgia – Verkhny Lars – Domodedovo" }],
    signer: { name: "Driver / Водитель", role: carrier.en ?? carrier.name }, place: f.supplier.addr.at(-1), date: dates.cmr, stamp: { text: `${(carrier.en ?? carrier.name).toUpperCase()} · CMR` } };
}
/** the TIR carnet's voucher page as the Russian association issues it: the plates in Cyrillic */
function carnet() {
  return { issuer: { name: CARNET.issuer, lines: ["Россия"], color: "#1f3f6b" }, title: "TIR Carnet", titleRu: "Книжка МДП", meta: [["№", CARNET.no], ["Выдана / Issued", enDay(CARNET.day)], ["Действительна до / Valid until", enDay(CARNET.until)], ["Листов / Vouchers", "14"]],
    parties: [{ label: "Держатель / Holder", lines: [CARRIER.name, ...CARRIER.addr] }, { label: "Транспортное средство / Road vehicle", lines: [`Тягач, полуприцеп: ${PLATES.ru}`, "Свидетельство о допущении ТС к перевозке под таможенными печатями: № 61-0447/26"] }],
    table: { cols: [["Отправитель / Sender"], ["Получатель / Consignee"], ["Инвойс / Invoice"], ["Мест / Packages", "r"], ["Брутто, кг / Gross", "r"]],
      rows: F.map((f) => [f.supplier.name, f.cl.name, f.invoiceNo, num(sum(f.lines, "packages"), 0), num(sum(f.lines, "gross"), 0)]) },
    blocks: [{ heading: "Таможня отправления / Customs of departure", text: "Bursa Gümrük Müdürlüğü, Türkiye" }, { heading: "Таможня назначения / Customs of destination", text: POST.ok }],
    signer: { name: "Водитель / Driver", role: CARRIER.name }, place: "Bursa", date: CARNET.day, stamp: { text: "АСМАП · TIR" } };
}
/** the foreign trade contract the client signed with its supplier (box 44), in Russian and English */
function contract(f) {
  return { issuer: head(f), title: "Sales Contract", titleRu: "Внешнеторговый контракт", meta: [["№", contractNo(f)], ["Дата / Date", ruDay(D(-60))], ["Условия / Terms", `${f.incoterm} (Incoterms 2020)`], ["Валюта / Currency", f.currency]],
    parties: [{ label: "Продавец / Seller", lines: [f.supplier.name, ...f.supplier.addr] }, { label: "Покупатель / Buyer", lines: buyer(f) }],
    blocks: [{ heading: "1. Предмет / Subject", text: `Продавец продает, Покупатель покупает товары: ${f.lines.map((l) => l.ru).join("; ")}, партиями по инвойсам. / The Seller sells and the Buyer buys the goods in lots under invoices.` },
      { heading: "2. Оплата / Payment", text: "Банковским переводом в течение 45 дней от даты CMR. / By bank transfer within 45 days of the CMR date." },
      { heading: "3. Поставка / Delivery", text: `${f.incoterm} ${f.place}, автомобильным транспортом. / By road.` }],
    signer: { name: "Murat Demir / Генеральный директор покупателя", role: "Seller / Buyer" }, place: f.supplier.addr.at(-1), date: D(-60) };
}

// ------------------------------------------------------------------ the select sheets

const pk = (n) => `${ruNum(n, 0)} ${n % 10 === 1 && n % 100 !== 11 ? "место" : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? "места" : "мест"}`;
const goods = (f) => f.lines.map((l, i) => ["Товары", i ? "Добавить еще товары" : "Найти товары", `${l.hs} (${l.ru})`]).filter((r, i, a) => a.findIndex((x) => x[2].slice(0, 10) === r[2].slice(0, 10)) === i);
const opening = (f, { doc, at, more = [] }) => [
  ["Начало", "От чьего имени", `${BROKER}, для клиента вне Sila: ${f.cl.name} (ИНН ${f.cl.inn}, ОГРН ${f.cl.ogrn}, КПП ${f.cl.kpp}), без приглашения в Sila`],
  ["Поставщик", "Кто ваш поставщик?", `Новый поставщик: ${f.supplier.name}, Турция, без адреса электронной почты (документы загружает брокер)`],
  ...goods(f),
  ["Товары", "Приблизительная стоимость, если известна", `${f.currency} ${ruNum(total(f), 0)}`],
  ["Сделка", "Как перевозятся товары?", "Автотранспорт"],
  ["Сделка", "Условия поставки", `${f.incoterm} (${f.incoterm === "FCA" ? "Перевозку бронирует покупатель" : "Перевозку бронирует поставщик"})`],
  ["Сделка", "Как вы платите?", "Открытый счет"],
  ["Сделка", "Какой транспортный документ?", doc],
  ["Сделка", "Товары уже отгружены?", "Да: отгружены, в пути"],
  ...more,
  ["Транспорт", "Место прибытия", at],
];
const lines = (f) => f.lines.map((l) => [`Строка инвойса: ${l.desc}`, `${l.hs}, ${ruNum(l.qty, 0)} ${l.unit} × ${f.currency} ${ruNum(l.price)}, ${pk(l.packages)}, нетто ${ruNum(l.net, 0)} кг, брутто ${ruNum(l.gross, 0)} кг`]);
const sel17 = (f) => ({ title: f.title,
  sub: `${f.supplier.name} (Турция) продает ${f.cl.name} ${f.lines.map((l) => l.ru).join(" и ")}, CPT Львовский, ${f.currency} ${ruNum(total(f))}, открытый счет. Один из четырех грузов сборного грузовика ${CARRIER.name} (${PLATES.ru}) под книжкой МДП ${CARNET.no}, въезд через МАПП Верхний Ларс, оформление на Львовском посту. Брокер ведет файл сам, клиент вне Sila.`,
  sections: [
    { heading: `Новая поставка, от имени ${BROKER}`, rows: opening(f, { doc: "Международная товарно-транспортная накладная (CMR)", at: "Львовский таможенный пост, Московская область (таможенные посты внутри страны)", more: [["Транспорт", "Таможенный транзит", "Да: от МАПП Верхний Ларс под книжкой МДП"]] }) },
    { heading: "Что Sila спросит позже", rows: [...lines(f),
      ["CMR", `${f.cmr}, тягач и полуприцеп в одном поле латиницей: ${PLATES.lat}; получатель латиницей: ${f.cl.en}`],
      ["Книжка МДП", `${CARNET.no}, ${CARNET.issuer}, номера кириллицей: ${PLATES.ru}${f.letter === "a" ? " (загружается в этом файле)" : " (уже загружена в файле 17a: Sila должна предложить тот же документ грузовика)"}`],
      ...(f.letter === "c" ? [["Вопросы на шаге товаров", "Контроллер 8537 и насос 8413: бытовые или промышленные, для железной дороги или нет. Ответ: промышленные, не для железной дороги; выбор по каждому регламенту назван своим регламентом"]] : [])] },
    { heading: "Кто загружает какой файл", rows: [[BROKER, `все документы, за отправителя («получен вне Sila, добавлен за отправителя»): 01 инвойс, 02 упаковочный лист, 03 CMR${f.badPost ? " (сначала с ошибкой, затем исправленная)" : ""}${f.letter === "a" ? ", 04 книжка МДП" : ""}, 05 контракт`]] },
    { heading: "Что Sila должна выявить", rows: [
      ...(f.badPost ? [["03 CMR с ошибкой", `Графа 13 называет ${POST.wrong}, а в файле выбран ${POST.ok}: проверка места и предложение перенести оформление`]] : []),
      ["Номера", `${PLATES.lat} в CMR и ${PLATES.ru} в книжке МДП: одно транспортное средство, тягач и полуприцеп двумя номерами`],
      ["Проформа", "Не запрашивается: товары отгружены, открытый счет"],
      ["Инвойс", "Итоговая строка не товар; строка, перенесенная на вторую строку таблицы, одна строка товара"]] },
  ] });
const SEL18 = { title: S18.title,
  sub: `${S18.supplier.name} (Турция) продает ${S18.cl.name} алюминиевые профили, FCA Кайсери, ${S18.currency} ${ruNum(total(S18))}, открытый счет. Перевозку бронирует покупатель (${S18.carrier2.name}). Файл открыт брокером после отгрузки, все документы на руках. Замерить время: от открытия до листа декларации, минуты и нажатия, что заняло время.`,
  sections: [
    { heading: `Новая поставка, от имени ${BROKER}`, rows: opening(S18, { doc: "Международная товарно-транспортная накладная (CMR)", at: "МАПП Верхний Ларс (пункты пропуска на границе)" }) },
    { heading: "Что Sila спросит позже", rows: [...lines(S18), ["CMR", `${S18.cmr}, ${S18.plates2}`]] },
    { heading: "Кто загружает какой файл", rows: [[BROKER, "все документы, за отправителя: 01 инвойс, 02 упаковочный лист, 03 CMR, 04 контракт; затем лист декларации"]] },
    { heading: "Что Sila должна выявить", rows: [["Проформа", "Не запрашивается: товары отгружены, открытый счет"], ["Остальное", "Без замечаний: время до листа декларации, каждое неуверенное поле, которое брокер подтвердил"]] },
  ] };

// ------------------------------------------------------------------ the pack

const docs17 = (f) => [
  ["01 Инвойс.pdf", invoice(f)],
  ["02 Упаковочный лист.pdf", packingList(f)],
  ...(f.badPost ? [["03 CMR (ОШИБКА - пост в графе 13).pdf", cmr(f, { post: POST.wrong })], ["03 CMR (исправлено).pdf", cmr(f)]] : [["03 CMR.pdf", cmr(f)]]),
  ...(f.letter === "a" ? [["04 Книжка МДП.pdf", carnet()]] : []),
  ["05 Внешнеторговый контракт.pdf", contract(f)],
];
const docs18 = [
  ["01 Инвойс.pdf", invoice(S18)], ["02 Упаковочный лист.pdf", packingList(S18)],
  ["03 CMR.pdf", cmr(S18, { carrier: S18.carrier2, plates: S18.plates2, tir: false, to: "Domodedovo, Moscow region, Russia" })], ["04 Внешнеторговый контракт.pdf", contract(S18)],
];
const shipments = [...F.map((f) => ({ key: f.key, select: sel17(f), docs: docs17(f) })), { key: S18.key, select: SEL18, docs: docs18 }];
const readme = `# Ручные прогоны 17–18: формы реальных поставок

Таможенный представитель: ${BROKER}, ведет каждый файл сам для клиентов вне Sila. Клиенты (все выдуманы, номера
проходят проверки кода): ${Object.values(CLIENTS).map((c) => `${c.name} (ИНН ${c.inn}, ОГРН ${c.ogrn}, КПП ${c.kpp})`).join("; ")}.
Поставщики без адреса электронной почты: все документы загружает брокер. В каждой папке: «00 Что выбрать.pdf» и документы
в порядке отправки; файл «(ОШИБКА - …)» загружается первым, затем «(исправлено)».

${shipments.map((s) => `## ${s.select.title}\n\n${s.select.sub}\n`).join("\n")}`;

if (require.main === module) {
  const out = path.resolve(process.argv[2] ?? "ru-17-18");
  writePack({ out, readme, shipments }).then((zip) => console.log(`written: ${out} and ${zip}`), (e) => { console.error(e.message); process.exit(1); });
}
module.exports = { F, S18, CLIENTS, CARRIER, PLATES, CARNET, POST, BROKER, invoice, packingList, cmr, carnet, contract, total };
