// The scenario's cast and its paperwork: every company, person, good and number is made up, and every address is on a
// reserved .example domain, so nothing can reach a real mailbox. Russia is the market: its customs posts, its agencies
// (Rospotrebnadzor for food, Minpromtorg for conformity), its ports and rules are the product's own.
const { num } = require("./docs.cjs");

const SILA = { name: "Lyudmila Sokolova", email: "layla.alsabah@sila.example", username: "admin" };

/** People Sila (or a head of post) brings in: customs, the agencies */
const CUSTOMS = {
  spbHead: { name: "Stepan Gusev", email: "s.alazmi@customs.example", title: "Head of Saint Petersburg customs", post: "spb" },
  spbOfficer: { name: "Andrey Vasiliev", email: "a.alenezi@customs.example", title: "Inspection officer" },
  spbValuer: { name: "Raisa Fadeeva", email: "r.alfadhli@customs.example", title: "Valuation officer" },
  spbLeaver: { name: "Taras Morozov", email: "t.almutairi@customs.example", title: "Inspection officer" },
  airportHead: { name: "Mikhail Kondratiev", email: "m.alkandari@customs.example", title: "Head of airport cargo customs", post: "airport" },
  airportOfficer: { name: "Darya Shamshina", email: "d.alshammari@customs.example", title: "Air cargo officer" },
  borderHead: { name: "Nikita Antonov", email: "n.alajmi@customs.example", title: "Head of Pogranichny border customs", post: "pogranichny" },
  novorossiyskHead: { name: "Khaled Al-Dosari", email: "k.aldosari@customs.example", title: "Head of Novorossiysk Port customs", post: "novorossiysk" },
  desk: { name: "Natalia Morozova", email: "n.almutairi@customs.example", title: "Risk analyst, pre-arrival desk", post: "" },
};
const AGENCIES = {
  rsn: { org: "Rospotrebnadzor", name: "Yuri Grishin", email: "y.alhajri@rsn.example", title: "Imported food control" },
  rpn: { org: "Minpromtorg", name: "Ksenia Rodionova", email: "h.alrashidi@rpn.example", title: "EAEU conformity conformity" },
};
/** The banks the importers work with: each named by its trade finance e-mail when the importer shares a file with it */
const BANKS = {
  gorizont: { name: "Baltic Trade Bank", email: "tradefinance@nevabank.example", officer: "Marina Fadeeva" },
  cbr: { name: "Commercial Bank of Russia", email: "collections@cbr.example", officer: "Yuri Matveev" },
};

/** The companies that register themselves, each with its people */
const SANABEL = {
  kind: /Trading company/, name: "Kolos Foods LLC", nameRu: "ООО «Колос Фудс»", cr: "CR 445120", city: "Saint Petersburg Industrial", email: "info@alsanabel.example", licence: "IL-2026-310455",
  person: "Anatoly Rumyantsev", role: "General manager", personEmail: "abdulaziz@alsanabel.example",
  colleague: { name: "Sofia Mansurova", email: "shaikha@alsanabel.example", title: "Logistics coordinator" },
  color: "#1f6f43", addr: ["Block 1, Street 15, Plot 42", "Saint Petersburg Industrial Area, Russia"],
};
const RAWABI = {
  kind: /Trading company/, name: "Rawabi Office Systems Co.", nameRu: "ООО «Рабави Офисные Системы»", cr: "CR 389217", city: "Kotlyakovo", email: "info@rawabioffice.example", licence: "IL-2026-208731",
  person: "Boris Kotov", role: "Managing partner", personEmail: "smirnov@rawabioffice.example",
  colleague: { name: "Anna Savelyeva", email: "hanan@rawabioffice.example", title: "Purchasing manager" },
  color: "#2f4d8c", addr: ["Kotlyakovo, Block 2, Street 21, Building 9", "Russia"],
};
const BROKER = {
  kind: /Customs brokerage/, name: "Ras Mytishchi Customs Clearance", nameRu: "ООО «Рас Мытищи Таможенное Оформление»", cr: "CR 512944", city: "Saint Petersburg", email: "office@rasmytishchi.example", licence: "CB-2026-0612",
  person: "Grigory Shatalov", role: "Licensed broker", personEmail: "grigory@rasmytishchi.example",
  clerk: { name: "Alexey Belousov", email: "alexey@rasmytishchi.example", title: "Declarations clerk" },
  color: "#7a4b1c", addr: ["Saint Petersburg Road, Office 14", "Russia"],
};
/** A client the broker brings in: it registers from the broker's invitation */
const FANAR = {
  name: "Mayak Electrical Trading Co.", nameRu: "ООО «Маяк Электро Трейдинг»", cr: "CR 401388", city: "Kolpino", email: "info@alfanarelec.example", licence: "IL-2026-277640",
  person: "Yakov Matveenko", role: "Owner", personEmail: "yaqoub@alfanarelec.example", color: "#8a1f2d", addr: ["Kolpino Industrial, Block 4, Street 3", "Russia"],
};

/** The four imports and their parties abroad */
const RICE = {
  goods: "Basmati rice", importer: SANABEL,
  supplier: { name: "Shree Annapurna Agro Exports Pvt. Ltd.", email: "export@annapurnaagro.example", country: "IN", contact: "Rajesh Malhotra", role: "Director, exports", color: "#b5651d",
    addr: ["Plot 18, Sector 3, HSIIDC Industrial Estate", "Karnal, Haryana 132001, India"], reg: "U01403HR2009PTC039412",
    bank: { name: "Haryana Merchants Bank Ltd., Karnal branch", bic: "HRMBINBB", account: "5021 0000 4471 23" } },
  forwarder: { name: "Westcoast Freight Forwarders Pvt. Ltd.", email: "ops@westcoastfreight.example", country: "IN", contact: "Anil Deshpande", role: "Operations manager", color: "#0f5f7a",
    addr: ["Office 402, Seawoods Grand Central", "Navi Mumbai 400706, India"], reg: "U63090MH2011PTC215880" },
  pol: "Nhava Sheva (JNPT)", pod: "Saint Petersburg", place: "Nhava Sheva", incoterm: "CFR Saint Petersburg", currency: "USD",
  lines: [{ desc: "Basmati rice 1121, steam, 25 kg PP bags", hs: "100630000000", qty: 24000, unit: "kg", price: 1.18, origin: "IN", packages: 960, net: 24000, gross: 24288, batch: "SAA-2609-B14", producedDays: -24, expiresDays: 700 }],
  // the forwarder's agent at Saint Petersburg, who issues the delivery order for its house bill there
  agent: { name: "Neva Bridge Shipping Agencies", email: "do@nevabridge.example", contact: "Leonid Morozov", color: "#1d5c63", addr: ["Saint Petersburg, Gate 1, Office 7", "Russia"] },
  vessel: "MAERSK KENSINGTON", voyage: "641W", container: "MRKU5308411", seal: "IN7781204", bl: "WCFF2609881", booking: "WCFF-BK-9881",
};
const DESKS = {
  goods: "Office desks and chairs", importer: RAWABI,
  supplier: { name: "Foshan Jiaxin Office Furniture Co., Ltd.", email: "sales@jiaxinfurniture.example", country: "CN", contact: "Chen Jie", role: "Export sales manager", color: "#9c2a2a",
    addr: ["No. 8 Longjiang Furniture Avenue, Shunde District", "Foshan, Guangdong 528318, China"], reg: "91440606MA4UK7J20X",
    bank: { name: "Pearl River Commercial Bank, Foshan Shunde branch", bic: "PRCBCNBJ", account: "4409 0166 0100 0123 456" } },
  forwarder: { name: "Pearl Delta Logistics Co., Ltd.", email: "docs@pearldelta.example", country: "CN", contact: "Liang Wei", role: "Documentation", color: "#215c99",
    addr: ["Room 1806, Poly International Plaza", "Haizhu District, Guangzhou 510308, China"] },
  agent: { name: "Kronshtadt Marine Agencies", email: "do@kronshtadtmarine.example", contact: "Filipp Shamshin" },
  pol: "Nansha, Guangzhou", pod: "Saint Petersburg", place: "Nansha", incoterm: "FOB Nansha", currency: "USD",
  lines: [
    { desc: "Steel office desk, 160 x 80 cm, walnut top", hs: "940310100000", qty: 120, unit: "pcs", price: 96, origin: "CN", packages: 120, net: 4080, gross: 4440 },
    { desc: "Mesh task chair with lumbar support", hs: "940139000000", qty: 240, unit: "pcs", price: 34, origin: "CN", packages: 240, net: 2880, gross: 3216 },
  ],
  lc: { ref: "GB-ILC-26-007318", bank: "Baltic Trade Bank", latestDays: 10, expiryDays: 30 },
  vessel: "COSCO NEBULA", voyage: "071W", container: "CSNU6184409", seal: "PD5120771", bl: "PDLNSA2605120", booking: "PDL-BK-265120",
};
const DAIRY = {
  goods: "UHT milk and processed cheese", importer: SANABEL,
  supplier: { name: "Al Rawdah Dairy Industries LLC", email: "export@alrawdahdairy.example", country: "AE", contact: "Omar Al Nuaimi", role: "Export manager", color: "#196a8a",
    addr: ["Industrial Area 2, Plot 77", "Al Ain, Abu Dhabi, United Arab Emirates"], reg: "CN-1188420",
    bank: { name: "Al Ain Trade Bank PJSC", bic: "ATBKAEAA", account: "AE56 0260 0010 1521 2345 601" } },
  forwarder: { name: "Emirates Overland Transport LLC", email: "ops@emiratesoverland.example", country: "AE", contact: "Saeed Al Mazrouei", role: "Dispatch",
    addr: ["Warehouse 12, Al Quoz Industrial 4", "Dubai, United Arab Emirates"], color: "#5b3a8a" },
  pol: "Al Ain", pod: "Pogranichny border", place: "Al Ain", incoterm: "DAP Pogranichny", currency: "AED",
  lines: [
    { desc: "UHT full cream milk, 1 L cartons, 12 per case", hs: "040120910000", qty: 1800, unit: "case", price: 38.5, origin: "AE", packages: 1800, net: 21600, gross: 23400, batch: "RD-UHT-2609-31", producedDays: -6, expiresDays: 174 },
    { desc: "Processed cheese triangles, 120 g, 48 per case", hs: "040630000001", qty: 400, unit: "case", price: 96, origin: "AE", packages: 400, net: 2304, gross: 2720, batch: "RD-PC-2609-07", producedDays: -9, expiresDays: 265 },
  ],
  truck: "AUH 3 47215", cmr: "EOT-CMR-26-31877",
};
const BREAKERS = {
  goods: "Circuit breakers and LED floodlights", importer: FANAR,
  supplier: { name: "Rheinwerk Elektrotechnik GmbH", email: "export@rheinwerk.example", country: "DE", contact: "Katrin Vogel", role: "Head of export", color: "#23395d",
    addr: ["Industriestrasse 41", "50829 Cologne, Germany"], reg: "HRB 88412 (Amtsgericht Köln)",
    bank: { name: "Rheinische Handelsbank AG, Cologne", bic: "RHHBDEFF", account: "DE89 3704 0044 0532 0130 00" } },
  forwarder: { name: "Hanseatic Air Freight GmbH", email: "airexport@hanseaticair.example", country: "DE", contact: "Jonas Becker", role: "Air export",
    addr: ["Cargo City Süd, Building 639", "60549 Frankfurt am Main, Germany"], color: "#0e5a6b" },
  pol: "Frankfurt (FRA)", pod: "Sheremetyevo Airport", place: "Frankfurt", incoterm: "FCA Frankfurt Airport", currency: "EUR",
  lines: [
    { desc: "Miniature circuit breaker, 2-pole, 32 A, type C", hs: "853620000000", qty: 3000, unit: "pcs", price: 6.4, origin: "DE", model: "RW-MCB-2P32C", packages: 30, net: 690, gross: 760 },
    { desc: "LED floodlight, 150 W, IP66", hs: "940542000000", qty: 400, unit: "pcs", price: 41.5, origin: "DE", model: "RW-FL150", packages: 40, net: 1180, gross: 1310 },
  ],
  collection: { bank: "Commercial Bank of Russia" },
  flight: "LH 8436", awb: "020-48831274",
};
/** eBLs that live outside Sila: an eBL platform Sila is connected to over DCSA PINT (with a lender and a carrier on it),
 * and a shipping line whose own system issues eBLs into Sila over DCSA's issuance API */
const MERIDIAN = { code: "MRDN", name: "Meridian eBL Network", lender: { name: "Meridian Trade Finance Ltd.", code: "mtf-0042" } };
const PAPER = {
  goods: "A4 copy paper, 80 gsm", importer: RAWABI, place: "Jakarta (Tanjung Priok)",
  supplier: { name: "PT Kertas Nusantara Abadi", email: "export@kertasnusantara.example", country: "ID", contact: "Dewi Lestari", code: "kna-0117",
    addr: ["Jl. Raya Industri Km 12, Karawang", "West Java 41361, Indonesia"] },
  carrier: { name: "Straits Feeder Line Pte. Ltd.", code: "sfl", scac: "SFLX" },
  vessel: "STRAITS PIONEER", voyage: "118W", container: "SFLU4471022", seal: "SF0928814", bl: "SFLX26JKT00441", booking: "SFL-BK-26-0441",
  hs: "480256", desc: "A4 copy paper, 80 gsm, 500 sheets per ream, 5 reams per box", packages: 1960, gross: 24696,
};
const LINE = { name: "Arabian Sea Container Line", ru: "Арабиан Си Контейнер Лайн", email: "edocs@arabiansealine.example", code: "ASCL", country: "AE" };
const CABLE = {
  goods: "Copper power cable on drums", importer: FANAR, place: "Sohar",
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
    issuer: { name: chamber, lines: [form === "general" ? "Certificate of origin for national products of the EAEU states" : "Issued under the international convention on customs formalities", issuedIn], color: chamberColor ?? "#36454f", mark: "CO" },
    title: form === "general" ? "CT-1 certificate of origin" : "Certificate of origin", titleRu: form === "general" ? "Сертификат о происхождении товара формы СТ-1" : undefined,
    meta: [["Certificate no.", number], ["Date of issue", date], ["Country of origin", issuedIn], ["Invoice", f.invoiceNo ?? ""]],
    // a CT-1 certificate names the producer in its own box, beside the exporter (the same company when it made the goods)
    parties: [{ label: "Exporter", lines: party(s) }, ...(form === "general" ? [{ label: "Producer", lines: party(f.producer ?? s) }] : []), { label: "Consignee", lines: party(f.importer) }, { label: "Transport", lines: [f.vessel ? `${f.vessel} ${f.voyage}` : f.flight ?? f.truck ?? "By road", `${f.pol} to ${f.pod}`] }],
    table: { cols: [["Marks", "l"], ["Description of goods", "l"], ["HS code", "l"], ["Quantity", "r"], ["Gross kg", "r"]],
      rows: f.lines.map((l) => [f.marks ?? f.importer.name.toUpperCase(), l.desc, l.hs.slice(0, 6), `${num(l.qty, 0)} ${l.unit}`, num(l.gross, 0)]) },
    cert: `The undersigned authority certifies that the goods described above originate in ${issuedIn}${form === "general" ? " and were produced by the producer named, in accordance with the rules of origin of the EAEU customs union" : ""}.`,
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
    parties: [{ label: "Company", lines: [co.name, co.nameRu, co.city ? `${co.city}, Russia` : "Russia"] }, { label: "Responsible person", lines: [co.person, co.role] }],
    cert: text, certRu: textRu, signer: { name: "Director of licensing", role: issuer }, stamp: { text: `${issuer.toUpperCase()} · RUSSIAN FEDERATION`, color: "#14532d" }, place: "Moscow", date, qr: `Verify ${number}`,
  };
}

module.exports = { SILA, CUSTOMS, AGENCIES, BANKS, SANABEL, RAWABI, BROKER, FANAR, RICE, DESKS, DAIRY, BREAKERS, MERIDIAN, PAPER, LINE, CABLE, CANCELLED, invoice, packing, origin, certificate, russiaPaper, total };
