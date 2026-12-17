// The scenario's cast and its paperwork: every company, person, good and number is made up, and every address is on a
// reserved .example domain, so nothing can reach a real mailbox. Russia is the market: its customs posts, its agencies
// (Rospotrebnadzor for food, Minpromtorg for conformity), its ports and rules are the product's own.
const { num } = require("./docs.cjs");

const SILA = { name: "Людмила Соколова", email: "l.sokolova@sila.example", username: "admin" };

/** People Sila (or a head of post) brings in: customs, the agencies */
const CUSTOMS = {
  spbHead: { name: "Степан Гусев", email: "s.gusev@customs.example", title: "Начальник Балтийского таможенного поста (центр электронного декларирования)", post: "spb" },
  spbOfficer: { name: "Андрей Васильев", email: "a.vasiliev@customs.example", title: "Инспектор" },
  spbValuer: { name: "Раиса Фадеева", email: "r.fadeeva@customs.example", title: "Инспектор отдела контроля таможенной стоимости" },
  spbLeaver: { name: "Тарас Морозов", email: "t.morozov@customs.example", title: "Инспектор" },
  airportHead: { name: "Михаил Кондратьев", email: "m.kondratiev@customs.example", title: "Начальник таможенного поста Аэропорт Шереметьево (грузовой)", post: "airport" },
  airportOfficer: { name: "Дарья Шамшина", email: "d.shamshina@customs.example", title: "Инспектор, авиагрузы" },
  borderHead: { name: "Никита Антонов", email: "n.antonov@customs.example", title: "Начальник таможенного поста МАПП Верхний Ларс", post: "verkhny_lars" },
  novorossiyskHead: { name: "Константин Белов", email: "k.belov@customs.example", title: "Начальник Новороссийского таможенного поста (центр электронного декларирования)", post: "novorossiysk" },
  // (the posts inland that goods reach under customs transit, by road and by rail: the matrix's pack files, 7a-matrix-setup)
  lvovskyHead: { name: "Олег Захаров", email: "o.zakharov@customs.example", title: "Начальник Львовского таможенного поста", post: "lvovsky" },
  moscowRailHead: { name: "Ирина Кудрявцева", email: "i.kudryavtseva@customs.example", title: "Начальник Московского железнодорожного таможенного поста", post: "moscow_rail" },
  desk: { name: "Наталья Морозова", email: "n.morozova@customs.example", title: "Специалист по анализу рисков, предварительное информирование", post: "" },
};
const AGENCIES = {
  rsn: { org: "Rospotrebnadzor", name: "Юрий Гришин", email: "y.grishin@rsn.example", title: "Контроль ввозимой пищевой продукции" },
  rpn: { org: "Minpromtorg", name: "Ксения Родионова", email: "k.rodionova@rpn.example", title: "Оценка соответствия ЕАЭС" },
};
/** The banks the importers work with: each named by its trade finance e-mail when the importer shares a file with it */
const BANKS = {
  gorizont: { name: "Банк ВТБ (ПАО)", email: "tradefinance@vtb.example", officer: "Марина Фадеева" },
  cbr: { name: "АО «Альфа-Банк»", email: "collections@alfabank.example", officer: "Юрий Матвеев" },
};

/** The companies that register themselves, each with its people */
const KOLOS = {
  kind: /Trading company/, name: "ООО «Колос Фудс»", nameRu: "ООО «Колос Фудс»", mark: "KOLOS", cr: "1127847445120", city: "Санкт-Петербург", email: "info@kolosfoods.example",
  person: "Анатолий Румянцев", role: "Генеральный директор", personEmail: "a.rumyantsev@kolosfoods.example",
  colleague: { name: "Софья Мансурова", email: "s.mansurova@kolosfoods.example", title: "Координатор по логистике" },
  color: "#1f6f43", addr: ["ул. Промышленная, д. 15", "Санкт-Петербург, Россия"],
};
const PROSTOR = {
  kind: /Trading company/, name: "ООО «Простор Офисные Системы»", nameRu: "ООО «Простор Офисные Системы»", mark: "PROSTOR", cr: "1127847389218", city: "Котляково", email: "info@prostoroffice.example",
  person: "Борис Котов", role: "Управляющий партнер", personEmail: "b.kotov@prostoroffice.example",
  colleague: { name: "Анна Савельева", email: "a.savelyeva@prostoroffice.example", title: "Менеджер по закупкам" },
  color: "#2f4d8c", addr: ["ул. Котляковская, д. 9", "Москва, Россия"],
};
const BROKER = {
  kind: /Customs brokerage/, name: "ООО «Мытищи Таможенное Оформление»", nameRu: "ООО «Мытищи Таможенное Оформление»", mark: "MYTISHCHI", cr: "1127847512946", city: "Санкт-Петербург", email: "office@mytishchiclear.example", licence: "0612/00",
  person: "Григорий Шаталов", role: "Генеральный директор", personEmail: "grigory@mytishchiclear.example",
  clerk: { name: "Алексей Белоусов", email: "alexey@mytishchiclear.example", title: "Специалист по декларированию" },
  color: "#7a4b1c", addr: ["Московский пр., д. 14, оф. 3", "Санкт-Петербург, Россия"],
};
/** A client the broker brings in: it registers from the broker's invitation */
const MAYAK = {
  name: "ООО «Маяк Электро Трейдинг»", nameRu: "ООО «Маяк Электро Трейдинг»", mark: "MAYAK", cr: "1127847401384", city: "Колпино", email: "info@mayakelectro.example",
  person: "Яков Матвеенко", role: "Владелец", personEmail: "y.matveenko@mayakelectro.example", color: "#8a1f2d", addr: ["промзона «Ижорский завод», д. 3", "Колпино, Санкт-Петербург, Россия"],
};

/** The four imports and their parties abroad */
const RICE = {
  goods: "Basmati rice", importer: KOLOS,
  supplier: { name: "Shree Annapurna Agro Exports Pvt. Ltd.", email: "export@annapurnaagro.example", country: "IN", contact: "Rajesh Malhotra", role: "Director, exports", color: "#b5651d",
    addr: ["Plot 18, Sector 3, HSIIDC Industrial Estate", "Karnal, Haryana 132001, India"], reg: "U01403HR2009PTC039412",
    bank: { name: "Haryana Merchants Bank Ltd., Karnal branch", bic: "HRMBINBB", account: "5021 0000 4471 23" } },
  forwarder: { name: "Westcoast Freight Forwarders Pvt. Ltd.", email: "ops@westcoastfreight.example", country: "IN", contact: "Anil Deshpande", role: "Operations manager", color: "#0f5f7a",
    addr: ["Office 402, Seawoods Grand Central", "Navi Mumbai 400706, India"], reg: "U63090MH2011PTC215880" },
  pol: "Nhava Sheva (JNPT)", pod: "Saint Petersburg", place: "Nhava Sheva", incoterm: "CFR Saint Petersburg", currency: "RUB",
  lines: [{ desc: "Basmati rice 1121, steam, 25 kg PP bags", hs: "1006309809", qty: 24000, unit: "kg", price: 94.4, origin: "IN", packages: 960, net: 24000, gross: 24288, batch: "SAA-2609-B14", producedDays: -24, expiresDays: 700 }],
  // the forwarder's agent at Saint Petersburg, who issues the delivery order for its house bill there
  agent: { name: "ООО «Нева Бридж Шиппинг»", email: "do@nevabridge.example", contact: "Леонид Морозов", color: "#1d5c63", addr: ["Морской порт Санкт-Петербург, ворота 1, оф. 7", "Санкт-Петербург, Россия"] },
  vessel: "MAERSK KENSINGTON", voyage: "641W", container: "MRKU5308411", seal: "IN7781204", bl: "WCFF2609881", booking: "WCFF-BK-9881",
};
const DESKS = {
  goods: "Office desks and chairs", importer: PROSTOR,
  supplier: { name: "Foshan Jiaxin Office Furniture Co., Ltd.", email: "sales@jiaxinfurniture.example", country: "CN", contact: "Chen Jie", role: "Export sales manager", color: "#9c2a2a",
    addr: ["No. 8 Longjiang Furniture Avenue, Shunde District", "Foshan, Guangdong 528318, China"], reg: "91440606MA4UK7J20X",
    bank: { name: "Pearl River Commercial Bank, Foshan Shunde branch", bic: "PRCBCNBJ", account: "4409 0166 0100 0123 456" } },
  forwarder: { name: "Pearl Delta Logistics Co., Ltd.", email: "docs@pearldelta.example", country: "CN", contact: "Liang Wei", role: "Documentation", color: "#215c99",
    addr: ["Room 1806, Poly International Plaza", "Haizhu District, Guangzhou 510308, China"] },
  agent: { name: "ООО «Кронштадт Марин»", email: "do@kronshtadtmarine.example", contact: "Филипп Шамшин" },
  pol: "Nansha, Guangzhou", pod: "Saint Petersburg", place: "Nansha", incoterm: "FOB Nansha", currency: "RUB",
  lines: [
    { desc: "Steel office desk, 160 x 80 cm, walnut top", hs: "9403105100", qty: 120, unit: "pcs", price: 7680, origin: "CN", packages: 120, net: 4080, gross: 4440 },
    { desc: "Mesh task chair with lumbar support", hs: "9401390000", qty: 240, unit: "pcs", price: 2720, origin: "CN", packages: 240, net: 2880, gross: 3216 },
  ],
  lc: { ref: "GB-ILC-26-007318", bank: "Банк ВТБ (ПАО)", latestDays: 10, expiryDays: 30 },
  vessel: "COSCO NEBULA", voyage: "071W", container: "CSNU6184409", seal: "PD5120771", bl: "PDLNSA2605120", booking: "PDL-BK-265120",
};
const DAIRY = {
  goods: "UHT milk and processed cheese", importer: KOLOS,
  supplier: { name: "Trakya Süt Ürünleri A.Ş.", email: "export@trakyasut.example", country: "TR", contact: "Emre Yıldız", role: "Export manager", color: "#196a8a",
    addr: ["Organize Sanayi Bölgesi, 4. Cadde No. 12", "39750 Lüleburgaz, Kırklareli, Türkiye"], reg: "Lüleburgaz Trade Registry 4187",
    bank: { name: "Thrace Commercial Bank, Lüleburgaz branch", bic: "TRCBTRIS", account: "TR33 0006 1005 1978 6457 8413 26" } },
  forwarder: { name: "Anadolu Overland Transport Ltd. Şti.", email: "ops@anadoluoverland.example", country: "TR", contact: "Murat Kaya", role: "Dispatch",
    addr: ["Hadımköy Logistics Centre, Block C", "34555 Istanbul, Türkiye"], color: "#5b3a8a" },
  pol: "Lüleburgaz", pod: "Verkhny Lars road crossing", place: "Lüleburgaz", incoterm: "DAP Verkhny Lars", currency: "RUB",
  lines: [
    { desc: "UHT full cream milk, 1 L cartons, 12 per case", hs: "0401209109", qty: 1800, unit: "case", price: 864.8, origin: "TR", packages: 1800, net: 21600, gross: 23400, batch: "TS-UHT-2609-31", producedDays: -6, expiresDays: 174 },
    { desc: "Processed cheese triangles, 120 g, 48 per case", hs: "0406303100", qty: 400, unit: "case", price: 2162, origin: "TR", packages: 400, net: 2304, gross: 2720, batch: "TS-PC-2609-07", producedDays: -9, expiresDays: 265 },
  ],
  truck: "39 AFK 418", cmr: "AOT-CMR-26-31877",
};
const BREAKERS = {
  goods: "Circuit breakers and LED floodlights", importer: MAYAK,
  supplier: { name: "Rheinwerk Elektrotechnik GmbH", email: "export@rheinwerk.example", country: "DE", contact: "Katrin Vogel", role: "Head of export", color: "#23395d",
    addr: ["Industriestrasse 41", "50829 Cologne, Germany"], reg: "HRB 88412 (Amtsgericht Köln)",
    bank: { name: "Rheinische Handelsbank AG, Cologne", bic: "RHHBDEFF", account: "DE89 3704 0044 0532 0130 00" } },
  forwarder: { name: "Hanseatic Air Freight GmbH", email: "airexport@hanseaticair.example", country: "DE", contact: "Jonas Becker", role: "Air export",
    addr: ["Cargo City Süd, Building 639", "60549 Frankfurt am Main, Germany"], color: "#0e5a6b" },
  pol: "Frankfurt (FRA)", pod: "Sheremetyevo Airport", place: "Frankfurt", incoterm: "FCA Frankfurt Airport", currency: "RUB",
  lines: [
    { desc: "Miniature circuit breaker, 2-pole, 32 A, type C", hs: "8536201007", qty: 3000, unit: "pcs", price: 588.8, origin: "DE", model: "RW-MCB-2P32C", packages: 30, net: 690, gross: 760 },
    { desc: "LED floodlight, 150 W, IP66", hs: "9405420039", qty: 400, unit: "pcs", price: 3818, origin: "DE", model: "RW-FL150", packages: 40, net: 1180, gross: 1310 },
  ],
  collection: { bank: "АО «Альфа-Банк»" },
  flight: "LH 8436", awb: "020-48831274",
};
/** eBLs that live outside Sila: an eBL platform Sila is connected to over DCSA PINT (with a lender and a carrier on it),
 * and a shipping line whose own system issues eBLs into Sila over DCSA's issuance API */
const MERIDIAN = { code: "MRDN", name: "Meridian eBL Network", lender: { name: "Meridian Trade Finance Ltd.", code: "mtf-0042" } };
const PAPER = {
  goods: "A4 copy paper, 80 gsm", importer: PROSTOR, place: "Jakarta (Tanjung Priok)",
  supplier: { name: "PT Kertas Nusantara Abadi", email: "export@kertasnusantara.example", country: "ID", contact: "Dewi Lestari", code: "kna-0117",
    addr: ["Jl. Raya Industri Km 12, Karawang", "West Java 41361, Indonesia"] },
  carrier: { name: "Straits Feeder Line Pte. Ltd.", code: "sfl", scac: "SFLX" },
  vessel: "STRAITS PIONEER", voyage: "118W", container: "SFLU4471022", seal: "SF0928814", bl: "SFLX26JKT00441", booking: "SFL-BK-26-0441",
  hs: "480256", desc: "A4 copy paper, 80 gsm, 500 sheets per ream, 5 reams per box", packages: 1960, gross: 24696,
};
const LINE = { name: "Arabian Sea Container Line", ru: "Арабиан Си Контейнер Лайн", email: "edocs@arabiansealine.example", code: "ASCL", country: "AE" };
const CABLE = {
  goods: "Copper power cable on drums", importer: MAYAK, place: "Sohar",
  supplier: { name: "Majan Cables Trading LLC", email: "sales@majancables.example", country: "OM", contact: "Salim Al-Harthy" },
  shipper: { name: "Sohar Cable Industries LLC", addr: ["Plot 41, Sohar Industrial Estate", "Sohar 327, Sultanate of Oman"] },
  vessel: "ARABIAN SEA STAR", voyage: "26N", container: "ASLU2203917", seal: "AS5501843", bl: "ASCL26SOH0217", booking: "ASCL-BK-0217",
  hs: "854449", desc: "XLPE insulated copper power cable, 4 x 95 mm2, 0.6/1 kV, on steel drums", packages: 12, gross: 18940,
};
const CANCELLED = { supplier: { name: "Ege Tekstil Dokuma A.S.", email: "export@egetekstil.example", country: "TR" }, goods: "Cotton upholstery fabric", place: "Izmir" };

// ---------------------------------------------------------------- paperwork

const total = (lines) => lines.reduce((s, l) => s + l.qty * l.price, 0);
const party = (o) => [o.name, ...(o.addr ?? []), o.email ? `E-mail: ${o.email}` : ""].filter(Boolean);

function invoice(f, { number, date, payment, certifies = true }) {
  const s = f.supplier, b = f.importer;
  return {
    issuer: { name: s.name, lines: [...s.addr, `${s.email} · Reg. ${s.reg ?? "—"}`], color: s.color },
    title: "Commercial invoice", meta: [["Invoice no.", number], ["Date", date], ["Terms", f.incoterm], ["Currency", f.currency]],
    meta2: [["Payment", payment], ["Port of loading", f.pol], ["Destination", f.pod], ["Country of origin", f.lines.map((l) => l.origin).filter((x, i, a) => a.indexOf(x) === i).join(", ")]],
    parties: [{ label: "Seller / exporter", lines: party(s) }, { label: "Buyer / consignee", lines: party(b) }, { label: "Notify", lines: [b.name, "Russia"] },
      // the seller's bank: where the buyer pays, or the credit is advised
      ...(s.bank ? [{ label: "Bank details", lines: [s.bank.name, `SWIFT ${s.bank.bic}`, `${/^[A-Z]{2}\d{2}/.test(s.bank.account) ? "IBAN" : "Account"} ${s.bank.account}`] }] : [])],
    table: { cols: [["Description", "l"], ["HS code", "l"], ["Quantity", "r"], ["Unit", "l"], [`Unit price (${f.currency})`, "r"], [`Amount (${f.currency})`, "r"]],
      rows: f.lines.map((l) => [l.desc + (l.model ? ` · model ${l.model}` : ""), l.hs, num(l.qty, 0), l.unit, num(l.price), num(l.qty * l.price)]),
      foot: [{ text: `Total ${f.incoterm}`, span: 5 }, num(total(f.lines))] },
    // (or, where it doesn't certify the origin, without that clause: ТК ЕАЭС ст. 29, Решение Совета ЕЭК № 49 п. 23 then
    // asks a certificate)
    cert: certifies ? "We certify that this invoice is true and correct, that the goods are of the origin shown, and that the prices are the actual prices agreed with the buyer."
      : "We certify that this invoice is true and correct, and that the prices are the actual prices agreed with the buyer.",
    signer: { name: s.contact, role: s.role }, stamp: { text: `${s.name.toUpperCase()} · AUTHORISED SIGNATORY` }, place: f.place, date,
  };
}
function packing(f, { number, date }) {
  const s = f.supplier;
  const food = f.lines.some((l) => l.batch);
  return {
    issuer: { name: s.name, lines: [...s.addr, s.email], color: s.color },
    title: "Packing list", meta: [["Packing list no.", number], ["Date", date], ["Invoice", f.invoiceNo ?? ""], ["Shipping marks", f.marks ?? f.importer.name.toUpperCase()]],
    parties: [{ label: "Shipper", lines: party(s) }, { label: "Consignee", lines: party(f.importer) }],
    table: { cols: [["Description", "l"], ["Packages", "r"], ["Net kg", "r"], ["Gross kg", "r"], ...(food ? [["Batch", "l"], ["Produced", "l"], ["Best before", "l"]] : [])],
      rows: f.lines.map((l) => [l.desc, num(l.packages, 0), num(l.net, 0), num(l.gross, 0), ...(food ? [l.batch, l.produced, l.expires] : [])]),
      foot: [{ text: "Total" }, num(f.lines.reduce((a, l) => a + l.packages, 0), 0), num(f.lines.reduce((a, l) => a + l.net, 0), 0), num(f.lines.reduce((a, l) => a + l.gross, 0), 0), ...(food ? ["", "", ""] : [])] },
    signer: { name: s.contact, role: s.role }, stamp: { text: `${s.name.toUpperCase()} · PACKED AND CHECKED` }, place: f.place, date,
  };
}
function origin(f, { number, date, chamber, chamberColor, form = "general", issuedIn }) {
  const s = f.supplier;
  return {
    issuer: { name: chamber, lines: [form === "a" ? "Generalised system of preferences: combined declaration and certificate" : "Issued under the International Convention on the Simplification and Harmonization of Customs Procedures", issuedIn], color: chamberColor ?? "#36454f", mark: "CO" },
    title: form === "a" ? "Certificate of origin, form A" : "Certificate of origin", titleRu: form === "a" ? "Сертификат о происхождении товара формы «А»" : undefined,
    meta: [["Certificate no.", number], ["Date of issue", date], ["Country of origin", issuedIn], ["Invoice", f.invoiceNo ?? ""]],
    // a general certificate names the producer in its own box, beside the exporter (the same company when it made the goods)
    parties: [{ label: "Exporter", lines: party(s) }, ...(form === "general" ? [{ label: "Producer", lines: party(f.producer ?? s) }] : []), { label: "Consignee", lines: party(f.importer) }, { label: "Transport", lines: [f.vessel ? `${f.vessel} ${f.voyage}` : f.flight ?? f.truck ?? "By road", `${f.pol} to ${f.pod}`] }],
    table: { cols: [["Marks", "l"], ["Description of goods", "l"], ["HS code", "l"], ["Quantity", "r"], ["Gross kg", "r"]],
      rows: f.lines.map((l) => [f.marks ?? f.importer.name.toUpperCase(), l.desc, l.hs.slice(0, 6), `${num(l.qty, 0)} ${l.unit}`, num(l.gross, 0)]) },
    cert: `The undersigned authority certifies that the goods described above originate in ${issuedIn}${form === "general" ? " and were produced by the producer named" : form === "a" ? ", in accordance with the rules of origin of the EAEU's system of tariff preferences" : ""}.`,
    signer: { name: "Certifying officer", role: chamber }, stamp: { text: `${chamber.toUpperCase()} · CERTIFIED`, color: "#3d3f8f" }, place: f.place, date, qr: `Verify ${number}`,
  };
}
function certificate(f, { title, titleRu, number, date, issuer, issuerColor, lines, text, signer, extra = [], table }) {
  return {
    issuer: { name: issuer, lines: lines ?? [], color: issuerColor ?? "#2d4a3e", mark: issuer.split(/\s+/).filter((w) => /^[A-Z]/.test(w)).slice(0, 2).map((w) => w[0]).join("") },
    title, titleRu, meta: [["Certificate no.", number], ["Date", date], ...extra],
    parties: f ? [{ label: "Exporter", lines: party(f.supplier) }, { label: "Consignee", lines: party(f.importer) }] : [],
    table: table ?? (f ? { cols: [["Product", "l"], ["Quantity", "r"], ["Batch", "l"], ["Net kg", "r"]], rows: f.lines.map((l) => [l.desc, `${num(l.qty, 0)} ${l.unit}`, l.batch ?? "", num(l.net, 0)]) } : undefined),
    cert: text, signer: signer ?? { name: "Authorised officer", role: issuer }, stamp: { text: `${issuer.toUpperCase()} · OFFICIAL`, color: "#7a1f1f" }, place: f?.place ?? "Russia", date, qr: `Verify ${number}`,
  };
}
/** A Russian company paper (the Ministry of Industry and Trade, the Chamber, FCS), in English and Russian */
function russiaPaper(co, { title, titleRu, number, date, validUntil, issuer, issuerRu, text, textRu }) {
  return {
    issuer: { name: issuer, nameRu: issuerRu, lines: ["Russian Federation"], linesRu: ["Российская Федерация"], color: "#14532d", mark: "RU" },
    title, titleRu, meta: [["Number", number], ["Issued", date], ["Valid until", validUntil], ["Company", co.cr]],
    parties: [{ label: "Company", lines: [...new Set([co.name, co.nameRu].filter(Boolean)), co.city ? `${co.city}, Россия` : "Россия"] }, { label: "Responsible person", lines: [co.person, co.role] }],
    cert: text, certRu: textRu, signer: { name: "Director of licensing", role: issuer }, stamp: { text: `${issuer.toUpperCase()} · RUSSIAN FEDERATION`, color: "#14532d" }, place: "Moscow", date, qr: `Verify ${number}`,
  };
}

/**
 * A client a brokerage runs off Sila (BY=alone in the matrix): an importer that signed its contract with the broker
 * outside Sila and never registers. Named for the file it imports on; its ОГРН and ИНН are valid numbers made from the
 * run (the ОГРН's check digit: the first twelve digits mod 11 mod 10; the ИНН's, the Federal Tax Service's weights).
 */
const OFF_SILA_NAMES = { fish: "ООО «Балтийский Улов»", tech: "ООО «Техноимпорт Северо-Запад»", pesticide: "ООО «АгроЗащита»", sheep: "ООО «Степной Двор»",
  medicine: "ООО «ФармаЛинк»", produce: "ООО «Южный Урожай»", chicken: "ООО «Птица Опт»", pepper: "ООО «Пряности Востока»", fridges: "ООО «Холод Трейд»",
  sunscreen: "ООО «Солнечный Берег»", chairs: "ООО «Офис Комфорт»", transformers: "ООО «ЭнергоСнаб»", strips: "ООО «ДиаМед»", water: "ООО «Чистый Источник»",
  perfume: "ООО «Арома Импорт»", oliveoil: "ООО «Средиземье»", drones: "ООО «АэроВидео»",
  linen: "ООО «Домашний Текстиль»", led: "ООО «СветоТорг»", unionfridges: "ООО «Холод Дом»", cosmetics: "ООО «Бьюти Импорт»", ivd: "ООО «ДиагностикаМед»" };
function offSila(key, n) {
  const twelve = `1${String(27_800_000_000 + (n % 99_999_999)).padStart(11, "0")}`.slice(0, 12);
  const ogrn = twelve + String(Number(BigInt(twelve) % 11n) % 10);
  const inn = (() => { const base = `78${ogrn.slice(-7)}`.padStart(9, "0"), w = [2, 4, 10, 3, 5, 9, 4, 6, 8]; return base + String(w.reduce((a, k, i) => a + k * Number(base[i]), 0) % 11 % 10); })();
  const name = OFF_SILA_NAMES[key] ?? "ООО «Импорт Сервис»";
  return { name, nameRu: name, mark: key.toUpperCase(), inn, kpp: `78${inn.slice(2, 4)}01001`, ogrn, contract: `ТП-${String(n).slice(-5)}/26`,
    addr: ["ул. Заводская, д. 7", "Санкт-Петербург, Россия"], offSila: true };
}

module.exports = { offSila, SILA, CUSTOMS, AGENCIES, BANKS, KOLOS, PROSTOR, BROKER, MAYAK, RICE, DESKS, DAIRY, BREAKERS, MERIDIAN, PAPER, LINE, CABLE, CANCELLED, invoice, packing, origin, certificate, russiaPaper, total };
