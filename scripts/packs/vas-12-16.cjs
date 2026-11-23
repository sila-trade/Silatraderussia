// The owner's manual run, packs 12 to 16, on the owner's own companies on the site: Tawfiq & co (Riyadh) sells to
// Vas & co, cleared by Vas imports; pack 15's collection goes through the owner's Sila Test Bank seat. Each shipment
// carries one planted defect that a fixed rule in Sila checks, and its corrected document:
//  12, Wi-Fi routers and access points by air from Shenzhen, open account: Roskomnadzor's type approval names one model of two;
//  13, frozen chicken by sea from Santos, paid in advance on the buyer's word ("I have paid", no transfer copy): the
//      health certificate names a batch that isn't on the packing list;
//  14, Saudi-made food containers by road, open account, duty-free on a CT-1 certificate of origin; Vas & co asks an
//      inspection company of its own for its report by e-mail: the certificate names no producer;
//  15, split air conditioners by sea from Ningbo, documents against payment through Sila Test Bank: the G-mark
//      certificate ran out before the goods arrive;
//  16, stainless steel cookware by sea from Mersin, paid in advance: the transfer went to an account the proforma
//      doesn't name.
// Everything is made up. The pack's layout is kit.cjs's (README.md in this folder); scripts/packs/check-12-16 replays
// every document through Sila's rules.
//   node scripts/packs/vas-12-16.cjs <out dir>   (writes <out dir> and <out dir>.zip)
const path = require("path");
const { C, num, iban, spaced, container, awb, sum, party, day, writePack } = require("./kit.cjs");

// ------------------------------------------------------------------ the parties (the owner's, on the site)

const SUPPLIER = {
  name: "Tawfiq & co", email: "export@tawfiq-co.example", country: "SA", contact: "Tawfiq Al-Otaibi", role: "General manager", color: "#1f5130",
  addr: ["Al Sulay Industrial Area, Street 112", "Riyadh 14322, Saudi Arabia"], reg: "CR 1010784452",
  bank: { name: "Najd Commercial Bank, Riyadh Main Branch", bic: "NJCBSARI", account: spaced(iban("SA", "45000000608124370019")) },
};
const IMPORTER = { name: "Vas & co", addr: ["Kotlyakovo Industrial Area, Block 1, Street 22", "Russia"], cr: "CR 007", licence: "007007" };
const BANK = { name: "Sila Test Bank", addr: ["Trade Finance Department", "Moscow, Russia"], color: "#1d3557", bic: "SILTKWKW" };
const SELLER_BANK = { name: SUPPLIER.bank.name, addr: ["King Fahd Road, Al Olaya", "Riyadh, Saudi Arabia"], bic: SUPPLIER.bank.bic };
// the account a forged e-mail gave the buyer (pack 16)
const OTHER_ACCOUNT = { name: "Gulf Crescent Bank, Dubai", bic: "GCRBAEAD", account: spaced(iban("AE", "0640001019937115802")) };

// ------------------------------------------------------------------ the shipments

const S12 = {
  key: "12-routers-air-open-account", goods: "Wi-Fi routers and access points", supplier: SUPPLIER, importer: IMPORTER,
  pol: "Shenzhen Bao'an International Airport (CNSZX)", pod: "Sheremetyevo Airport (RUSVO)", place: "Riyadh", incoterm: "CPT Sheremetyevo Airport", currency: "USD",
  awb: awb("877", 4120587), flight: "GF 3614", carrier: { name: "Gulf Falcon Air Cargo", addr: ["Cargo Terminal 2, Shenzhen Bao'an International Airport", "Shenzhen, China"], color: "#7a2e0e", mark: "GF" },
  invoiceNo: "FWZ-INV-26-1140", marks: "VAS & CO / RUSSIA / FWZ-1140 / 1-230",
  lines: [
    { desc: "Wi-Fi 6 router, dual band", hs: "8517620003", unit: "pcs", qty: 1500, price: 34.2, origin: "CN", model: "FW-AX3000", packages: 150, net: 1050, gross: 1275 },
    { desc: "Wireless access point, ceiling mount", hs: "8517620009", unit: "pcs", qty: 800, price: 27.5, origin: "CN", model: "FW-AP1800", packages: 80, net: 400, gross: 520 },
  ],
  typeApproval: { number: "RKN-TA-26-04712", date: "2026-09-14", until: "2029-09-13" },
  moi: { number: "MOI-ENG-26-3318", date: "2026-10-27" },
  dates: { pi: "2026-10-22", inv: "2026-10-29", awb: "2026-10-30", do: "2026-10-31", eta: "2026-10-31" },
};
const S13 = {
  key: "13-frozen-chicken-sea-advance", goods: "Frozen chicken breasts and thighs", supplier: SUPPLIER, importer: IMPORTER,
  pol: "Santos, Brazil (BRSSZ)", pod: "Big Port of Saint Petersburg, Russia (RULED)", place: "Riyadh", incoterm: "CFR Saint Petersburg", currency: "USD",
  vessel: "SOUTHERN CROSS REEFER", voyage: "2611E", container: container("SCRU", "611207"), seal: "SC2611583", bl: "SCRL26SSZ04418", booking: "SCRL-BK-26-04418",
  carrier: { name: "Southern Cross Reefer Line S.A.", addr: ["Rua do Comercio 88, Valongo", "Santos, SP, Brazil"], color: "#0b4f6c", mark: "SC" },
  producer: { name: "Frigorifico Vale Verde S.A.", addr: ["Rodovia BR-277, km 412", "Cascavel, PR, Brazil"], sif: "SIF 3147" },
  invoiceNo: "FWZ-INV-26-1141", marks: "VAS & CO / RUSSIA / FWZ-1141",
  lines: [
    { desc: "Frozen chicken breasts, boneless, skinless", hs: "0207141001", unit: "kg", qty: 13000, price: 2.85, origin: "BR", packages: 1300, net: 13000, gross: 13780, batch: "VV-2610-B", produced: "2026-10-06", expires: "2027-10-05" },
    { desc: "Frozen chicken thighs, bone-in", hs: "0207142009", unit: "kg", qty: 11000, price: 2.1, origin: "BR", packages: 1100, net: 11000, gross: 11660, batch: "VV-2610-T", produced: "2026-10-08", expires: "2027-10-07" },
  ],
  health: { number: "BR-CSI-26-0914472", date: "2026-11-01", verify: "BR-EC-7Q4K-22TX", fixed: { number: "BR-CSI-26-0914490", verify: "BR-EC-7Q4M-31KD" } },
  halal: { number: "BHCC-26-77301", date: "2026-11-01", body: "Brazil Halal Certification Centre" },
  dates: { pi: "2026-10-26", inv: "2026-11-02", bl: "2026-11-02", temp: "2026-11-02", eta: "2026-12-04" },
};
const S14 = {
  key: "14-food-containers-road-open-account", goods: "Plastic food containers and waste baskets", supplier: SUPPLIER, importer: IMPORTER,
  pol: "Riyadh, Saudi Arabia", pod: "Pogranichny border, Russia", place: "Riyadh", incoterm: "DAP Pogranichny border", currency: "USD",
  truck: "Truck RKA 7712, trailer RSD 4180 (Saudi Arabia)", cmr: "NOT-CMR-26-04771", invoiceNo: "FWZ-INV-26-1142", marks: "VAS & CO / RUSSIA / FWZ-1142 / 1-900",
  producer: { name: "Al-Yamamah Plastic Industries Factory", addr: ["Second Industrial City, Street 41", "Riyadh, Saudi Arabia"], email: "plant@yamamah-plastic.example" },
  haulier: { name: "Najd Overland Transport Co.", addr: ["Al Sulay Industrial Area, Street 9", "Riyadh, Saudi Arabia"], color: "#4a5a1c", mark: "NO" },
  lines: [
    { desc: "Plastic food storage containers, set of 3", hs: "3924100000", unit: "sets", qty: 24000, price: 0.62, origin: "SA", packages: 600, net: 3840, gross: 4260 },
    { desc: "Plastic waste baskets, 12 litre", hs: "3924900001", unit: "pcs", qty: 6000, price: 1.35, origin: "SA", packages: 300, net: 2700, gross: 3000 },
  ],
  inspector: { name: "Riyadh Quality Inspection Co.", report: "RQI-PSI-26-2207", date: "2026-10-30" },
  dates: { pi: "2026-10-24", inv: "2026-10-30", coo: "2026-10-31", cmr: "2026-10-31", eta: "2026-11-03" },
};
const S15 = {
  key: "15-air-conditioners-sea-collection", goods: "Split air conditioners", supplier: SUPPLIER, importer: IMPORTER,
  pol: "Ningbo, China (CNNGB)", pod: "Big Port of Saint Petersburg, Russia (RULED)", place: "Riyadh", incoterm: "CFR Saint Petersburg", currency: "USD",
  vessel: "ORIENT STAR JADE", voyage: "2643W", container: container("OSCU", "264377"), seal: "OS2643911", bl: "OSCL26NGB03307", booking: "OSCL-BK-26-03307",
  carrier: { name: "Orient Star Container Line Ltd.", addr: ["Room 1806, Poly International Plaza", "Ningbo 315040, China"], color: "#12355b", mark: "OS" },
  invoiceNo: "FWZ-INV-26-1143", marks: "VAS & CO / RUSSIA / FWZ-1143 / 1-1300",
  lines: [
    { desc: "Split air conditioner, 18,000 BTU, R410A", hs: "8415101000", unit: "sets", qty: 400, price: 245, origin: "CN", model: "FC-18K-T3", packages: 800, net: 16400, gross: 19200 },
    { desc: "Split air conditioner, 24,000 BTU, R410A", hs: "8415101000", unit: "sets", qty: 250, price: 310, origin: "CN", model: "FC-24K-T3", packages: 500, net: 12750, gross: 14750 },
  ],
  gmark: { number: "GSO-NB-0017-23-5531", gcts: "GCTS-0017-23-5531", body: "Gulf Conformity Assessment Services (notified body 0017)", date: "2023-10-16", lapsed: "2026-10-15", renewed: { number: "GSO-NB-0017-26-6012", gcts: "GCTS-0017-26-6012", date: "2026-10-28", until: "2029-10-27" } },
  epa: { number: "EPA-OZ-26-1182", date: "2026-10-27" },
  collection: { ref: "STB-IC-26-0417", request: "STB-RP-26-0417", release: "STB-REL-26-0417" },
  dates: { pi: "2026-10-20", inv: "2026-10-28", bl: "2026-10-29", do: "2026-11-01", eta: "2026-11-14" },
};
const S16 = {
  key: "16-cookware-sea-advance", goods: "Stainless steel cookware", supplier: SUPPLIER, importer: IMPORTER,
  pol: "Mersin, Turkey (TRMER)", pod: "Big Port of Saint Petersburg, Russia (RULED)", place: "Riyadh", incoterm: "CFR Saint Petersburg", currency: "USD",
  vessel: "ANATOLIAN TRADER", voyage: "2644S", container: container("ATLU", "264451"), seal: "AT2644770", bl: "ATLM26MER01186", booking: "ATLM-BK-26-01186",
  carrier: { name: "Anatolian Maritime Lines A.S.", addr: ["Mersin Free Zone, Block C, No. 14", "Mersin, Turkey"], color: "#8a1c1c", mark: "AM" },
  invoiceNo: "FWZ-INV-26-1144", marks: "VAS & CO / RUSSIA / FWZ-1144 / 1-520",
  lines: [
    { desc: "Stainless steel cookware set, 10 pieces", hs: "7323930000", unit: "sets", qty: 2400, price: 18.5, origin: "TR", packages: 400, net: 9600, gross: 10560 },
    { desc: "Stainless steel frying pan, 28 cm", hs: "7323930000", unit: "pcs", qty: 3000, price: 7.8, origin: "TR", packages: 120, net: 3300, gross: 3720 },
  ],
  transfer: { ref: "STB-OUT-26-57431", date: "2026-11-01" },
  dates: { pi: "2026-10-28", inv: "2026-11-02", bl: "2026-11-02", eta: "2026-11-27" },
};
for (const s of [S12, S13, S14, S15, S16]) { s.total = C.total(s.lines); s.packages = sum(s.lines, "packages"); s.net = sum(s.lines, "net"); s.gross = sum(s.lines, "gross"); }
const OPEN = (days, from) => `Open account: by bank transfer within ${days} days of the ${from} date`;
const ADVANCE = "In advance by bank transfer: 100% before shipment";
const COUNTRY = { CN: "China", BR: "Brazil", SA: "Saudi Arabia", TR: "Turkey" };

// ------------------------------------------------------------------ documents

function proforma(f, { number, date, payment, validUntil }) {
  const spec = C.invoice(f, { number, date, payment });
  return { ...spec, title: "Proforma invoice", meta: [["Proforma no.", number], ["Date", date], ["Terms", f.incoterm], ["Valid until", validUntil]],
    meta2: spec.meta2.slice(0, 3), cert: "This proforma invoice is our offer for the goods below. The commercial invoice follows on shipment.",
    stamp: { text: `${f.supplier.name.toUpperCase()} · OFFER` } };
}
/** The commercial invoice, each line with its origin, packages and weights (and model, or batch), and the marks. */
function invoice(f, { number, date, payment }) {
  const s = f.supplier, models = f.lines.some((l) => l.model), batches = f.lines.some((l) => l.batch);
  return {
    issuer: { name: s.name, lines: [...s.addr, `${s.email} · ${s.reg}`], color: s.color },
    title: "Commercial invoice", meta: [["Invoice no.", number], ["Date", date], ["Terms", f.incoterm], ["Currency", f.currency]],
    meta2: [["Payment", payment], ["Shipped from", f.pol], ["Destination", f.pod], ["Shipping marks", f.marks]],
    parties: [{ label: "Seller / exporter", lines: party(s) }, { label: "Buyer / consignee", lines: [...party(f.importer), `${f.importer.cr} · Import licence ${f.importer.licence}`] },
      { label: "Bank details", lines: [s.bank.name, `SWIFT ${s.bank.bic}`, `IBAN ${s.bank.account}`] }],
    table: { cols: [["Description", "l"], ["HS code", "l"], ["Origin", "l"], ...(models ? [["Model", "l"]] : []), ...(batches ? [["Batch", "l"]] : []), ["Quantity", "r"], [`Unit price (${f.currency})`, "r"], [`Amount (${f.currency})`, "r"], ["Packages", "r"], ["Net kg", "r"], ["Gross kg", "r"]],
      rows: f.lines.map((l) => [l.desc, l.hs, COUNTRY[l.origin], ...(models ? [l.model] : []), ...(batches ? [l.batch] : []), `${num(l.qty, 0)} ${l.unit}`, num(l.price), num(l.qty * l.price), `${num(l.packages, 0)} cartons`, num(l.net, 0), num(l.gross, 0)]),
      foot: [{ text: `Total ${f.incoterm}`, span: 5 + (models ? 1 : 0) + (batches ? 1 : 0) }, num(f.total), `${num(f.packages, 0)} cartons`, num(f.net, 0), num(f.gross, 0)] },
    cert: `We certify that this invoice is true and correct, that the goods are of the origin shown on each line, and that the prices are the actual prices agreed with the buyer.`,
    signer: { name: s.contact, role: s.role }, stamp: { text: `${s.name.toUpperCase()} · AUTHORISED SIGNATORY` }, place: f.place, date,
  };
}
function transfer(f, { ref, date, amount, what, to = f.supplier.bank, toBank = SELLER_BANK }) {
  return {
    issuer: { name: BANK.name, lines: BANK.addr, color: BANK.color, mark: "SB" },
    title: "Customer credit transfer (MT103)", subtitle: "Copy for the ordering customer", meta: [["Reference (20)", ref], ["Value date (32A)", date], ["Amount (32A)", `USD ${num(amount)}`], ["Charges (71A)", "OUR"]],
    parties: [{ label: "Ordering customer (50K)", lines: party(f.importer) }, { label: "Beneficiary's bank (57A)", lines: [toBank.name, ...(toBank.addr ?? []), `SWIFT ${toBank.bic}`] }, { label: "Beneficiary (59)", lines: [f.supplier.name, `IBAN ${to.account}`] }],
    blocks: [{ heading: "Remittance information (70)", text: what }],
    cert: "We confirm that the transfer above was sent by SWIFT on the value date shown, debiting the ordering customer's account.",
    signer: { name: "Payments operations", role: BANK.name }, stamp: { text: `${BANK.name.toUpperCase()} · PAYMENTS`, color: BANK.color }, place: "Moscow", date,
  };
}
function billOfLading(f, { consignee, notify, reefer } = {}) {
  const c = f.carrier;
  return {
    issuer: { name: c.name, lines: c.addr, color: c.color, mark: c.mark },
    title: "Bill of lading", subtitle: `Port to port shipment · ORIGINAL${reefer ? ` · reefer, carried at ${reefer}` : ""}`, meta: [["B/L no.", f.bl], ["Booking", f.booking], ["Shipped on board", f.dates.bl], ["Freight", "Prepaid"]],
    meta2: [["Vessel / voyage", `${f.vessel} ${f.voyage}`], ["Port of loading", f.pol], ["Port of discharge", f.pod], ["Originals issued", "3 (three)"]],
    parties: [{ label: "Shipper", lines: party(f.supplier) }, { label: "Consignee", lines: consignee ?? party(f.importer) }, { label: "Notify party", lines: notify ?? party(f.importer) }],
    table: { cols: [["Container / seal", "l"], ["Marks", "l"], ["Packages", "r"], ["Description of goods", "l"], ["Gross kg", "r"]],
      rows: [[`${f.container} / ${f.seal}`, f.marks, `${num(f.packages, 0)} cartons`, `1 x 40' said to contain: ${f.goods}`, num(f.gross, 0)]] },
    cert: "Shipped on board in apparent good order and condition, unless otherwise noted, the goods described above for carriage to the port of discharge. One original bill of lading, duly endorsed, must be surrendered in exchange for the goods or a delivery order.",
    signer: { name: "Documentation desk", role: `As agent for the carrier, ${c.name}` }, stamp: { text: `${c.name.toUpperCase()} · SHIPPED ON BOARD`, color: c.color }, place: f.pol.split(",")[0], date: f.dates.bl,
  };
}
function airWaybill(f) {
  const c = f.carrier;
  return {
    issuer: { name: c.name, lines: c.addr, color: c.color, mark: c.mark },
    title: "Air waybill", subtitle: "Not negotiable · original 3, for the shipper", meta: [["Air waybill no.", f.awb], ["Flight / date", `${f.flight} / ${f.dates.awb}`], ["Airport of departure", f.pol], ["Airport of destination", f.pod]],
    parties: [{ label: "Shipper", lines: party(f.supplier) }, { label: "Consignee", lines: party(f.importer) }, { label: "Issuing carrier's agent", lines: [c.name, ...c.addr] }],
    table: { cols: [["Pieces", "r"], ["Gross kg", "r"], ["Chargeable kg", "r"], ["Nature and quantity of goods", "l"]],
      rows: [[num(f.packages, 0), num(f.gross, 0), num(f.gross, 0), `${f.goods} · ${f.lines.map((l) => `${num(l.qty, 0)} ${l.unit} model ${l.model}`).join("; ")} · marks ${f.marks}`]] },
    cert: "Freight prepaid. Goods accepted in apparent good order and condition for carriage subject to the conditions of contract on the reverse.",
    signer: { name: "Export acceptance", role: c.name }, stamp: { text: `${c.name.toUpperCase()} · ACCEPTED`, color: c.color }, place: "Shenzhen", date: f.dates.awb,
  };
}
function consignmentNote(f, packages = f.packages) {
  const h = f.haulier;
  return {
    issuer: { name: h.name, lines: [...h.addr, "International road transport"], color: h.color, mark: h.mark },
    title: "International consignment note (CMR)", subtitle: "Convention on the Contract for the International Carriage of Goods by Road · copy 2, for the consignee",
    meta: [["CMR no.", f.cmr], ["Taken over", `${f.pol}, ${f.dates.cmr}`], ["Place of delivery", f.pod], ["Vehicle", f.truck]],
    meta2: [["Route", "Riyadh, Al Jubail, Al Khafji, Pogranichny"], ["Documents attached", "Invoice, CT-1 certificate of origin"], ["Carriage charges", "Paid by the sender"], ["Expected at the border", f.dates.eta]],
    parties: [{ label: "Sender (1)", lines: party(f.supplier) }, { label: "Consignee (2)", lines: party(f.importer) }, { label: "Carrier (16)", lines: [h.name, ...h.addr] }],
    table: { cols: [["Marks", "l"], ["Packages", "r"], ["Description of goods", "l"], ["HS code", "l"], ["Gross kg", "r"]],
      rows: f.lines.map((l) => [f.marks, `${num(l.packages, 0)} cartons`, l.desc, l.hs.slice(0, 6), num(l.gross, 0)]), foot: [{ text: "Total" }, `${num(packages, 0)} cartons`, "", "", num(f.gross, 0)] },
    cert: "Goods received in apparent good order and condition for carriage under this consignment note, subject to the CMR Convention.",
    signer: { name: "Majed Al-Harbi, driver", role: `For the carrier, ${h.name}` }, stamp: { text: `${h.name.toUpperCase()} · LOADED`, color: h.color }, place: "Riyadh", date: f.dates.cmr,
  };
}
function deliveryOrder(f, { number, agent, date, ref }) {
  return {
    issuer: { name: agent.name, lines: agent.addr, color: agent.color },
    title: "Delivery order", titleAr: "إذن تسليم", meta: [["Delivery order no.", number], ["Date", date], [f.awb ? "Air waybill" : "Bill of lading", ref], [f.awb ? "Flight" : "Vessel / voyage", f.awb ? f.flight : `${f.vessel} ${f.voyage}`]],
    parties: [{ label: "Deliver to", lines: party(f.importer) }, { label: f.awb ? "Pieces" : "Container / seal", lines: f.awb ? [`${num(f.packages, 0)} pieces`, `${num(f.gross, 0)} kg`] : [f.container, `Seal ${f.seal}`] }],
    table: { cols: [["Marks", "l"], ["Packages", "r"], ["Description", "l"], ["Gross kg", "r"]], rows: [[f.marks, num(f.packages, 0), f.goods, num(f.gross, 0)]] },
    cert: "Please deliver the goods above to the party named, against customs release. Freight and local charges settled.",
    signer: { name: "Operations desk", role: agent.name }, stamp: { text: `${agent.name.toUpperCase()} · RELEASED`, color: agent.color }, place: "Russia", date,
  };
}
const AIR_AGENT = { name: "Russia Aviation Cargo Services", addr: ["Sheremetyevo Airport, Cargo City", "Russia"], color: "#5b2a86" };
const SEA_AGENT = { name: "Neva Maritime Agencies Co.", addr: ["Saint Petersburg, Gate 3", "Russia"], color: "#0f4c5c" };

// 12: Roskomnadzor's type approval, held by the importer; the Ministry of Information's approval before shipping
function typeApproval(f, models) {
  return {
    issuer: { name: "Communication and Information Technology Regulatory Authority (Roskomnadzor)", nameAr: "هيئة الاتصالات وتقنية المعلومات", lines: ["Equipment Type Approval Department", "State of Russia"], linesAr: ["إدارة اعتماد الأجهزة", "دولة روسيا"], color: "#0d4f8b", mark: "CT" },
    title: "Type approval certificate", titleAr: "شهادة اعتماد نوع", meta: [["Certificate no.", f.typeApproval.number], ["Issued", f.typeApproval.date], ["Valid until", f.typeApproval.until], ["Holder", f.importer.name]],
    parties: [{ label: "Holder", lines: [...party(f.importer), `${f.importer.cr}`] }, { label: "Manufacturer", lines: ["Shenzhen Fengwei Networks Co., Ltd.", "Bao'an District, Shenzhen, China"] }],
    table: { cols: [["Model", "l"], ["Equipment", "l"], ["Frequency bands", "l"], ["Max. output (EIRP)", "l"]],
      rows: models.map((m) => { const l = f.lines.find((x) => x.model === m); return [m, l.desc, "2.4 GHz, 5 GHz", "20 dBm / 23 dBm"]; }) },
    cert: "The radio equipment of the models listed above is approved for import, sale and use in the State of Russia under Roskomnadzor Decision 153/2021. Every unit of an approved model is covered; a model not listed is not.",
    signer: { name: "Head of Equipment Type Approval", role: "Roskomnadzor" }, stamp: { text: "Roskomnadzor · TYPE APPROVED", color: "#0d4f8b" }, place: "Moscow", date: f.typeApproval.date, qr: `Verify ${f.typeApproval.number}`,
  };
}
function moiApproval(f) {
  return C.russiaPaper({ name: f.importer.name, nameAr: "فاس وشركاه", cr: f.importer.cr, person: "Import manager", role: f.importer.name }, {
    title: "Import approval for wireless equipment", titleAr: "موافقة استيراد أجهزة لاسلكية", number: f.moi.number, date: f.moi.date, validUntil: "2027-04-26",
    issuer: "Ministry of Information, Engineering Affairs Sector", issuerAr: "وزارة الإعلام، قطاع الشؤون الهندسية",
    text: `Approval to import ${num(f.lines[0].qty, 0)} Wi-Fi routers (model ${f.lines[0].model}) and ${num(f.lines[1].qty, 0)} wireless access points (model ${f.lines[1].model}) by air through Sheremetyevo Airport, invoice ${f.invoiceNo}.`,
    textAr: "موافقة على استيراد أجهزة الموجهات اللاسلكية ونقاط الوصول المذكورة جواً عبر مطار شيريميتيفو." });
}
// 13: the Brazilian veterinary certificate, the halal certificate, the line's reefer record
function healthCertificate(f, batches) {
  return C.certificate(f, {
    title: "International veterinary certificate for poultry meat", number: f.health.number, date: f.health.date,
    issuer: "Ministry of Agriculture and Livestock (MAPA), Federal Inspection Service", issuerColor: "#1d5c2e", lines: ["Brasilia, Brazil", `Establishment ${f.producer.sif}, ${f.producer.name}`],
    extra: [["Batches", batches.join(", ")], ["Verification code", f.health.verify]],
    table: { cols: [["Product", "l"], ["Batch", "l"], ["Produced", "l"], ["Net kg", "r"]], rows: f.lines.map((l, i) => [l.desc, batches[i], l.produced, num(l.net, 0)]) },
    text: `The official veterinarian certifies that the poultry meat described above comes from birds slaughtered at establishment ${f.producer.sif}, approved for export, inspected ante and post mortem and found fit for human consumption; that it was frozen to -18 °C or below and kept so; and that the batches named are those loaded in container ${f.container}.`,
  });
}
function halalCertificate(f) {
  return C.certificate(f, {
    title: "Halal certificate", titleAr: "شهادة حلال", number: f.halal.number, date: f.halal.date, issuer: f.halal.body, issuerColor: "#14532d",
    lines: ["Sao Paulo, Brazil", "Accredited by the EAEU Accreditation Center"], extra: [["Producer", f.producer.name]],
    text: `We certify that the poultry was slaughtered according to Islamic rites at ${f.producer.name} (${f.producer.sif}) under our supervision, and that the products above are halal.`,
  });
}
function reeferRecord(f) {
  const days = ["2026-11-02", "2026-11-03", "2026-11-04", "2026-11-05", "2026-11-06"];
  return {
    issuer: { name: f.carrier.name, lines: [...f.carrier.addr, "Reefer monitoring"], color: f.carrier.color, mark: f.carrier.mark },
    title: "Reefer temperature record", subtitle: `Container ${f.container} · set point -18.0 °C · from loading`,
    meta: [["Container", f.container], ["Bill of lading", f.bl], ["Vessel / voyage", `${f.vessel} ${f.voyage}`], ["Set point", "-18.0 °C"]],
    table: { cols: [["Day", "l"], ["Supply air min.", "r"], ["Supply air max.", "r"], ["Alarms", "l"]], rows: days.slice(0, 1).map((d) => [d, "-19.1 °C", "-18.2 °C", "None"]) },
    cert: "The container's controller held the set point from loading; the record continues to discharge and is sent again on arrival.",
    signer: { name: "Reefer desk", role: f.carrier.name }, stamp: { text: `${f.carrier.name.toUpperCase()} · REEFER`, color: f.carrier.color }, place: "Santos", date: f.dates.temp,
  };
}
// 14: the CT-1 certificate of origin, the inspection company's report
function gccOrigin(f, number, date, producer) {
  const spec = C.origin({ ...f, producer: producer ?? undefined }, { number, date, chamber: "Ministry of Industry and Mineral Resources", chamberColor: "#3d3f8f", form: "general", issuedIn: "Saudi Arabia" });
  return producer ? spec : { ...spec, parties: spec.parties.map((p) => (p.label === "Producer" ? { label: "Producer", lines: ["—"] } : p)),
    cert: "The undersigned authority certifies that the goods described above originate in Saudi Arabia." };
}
function inspectionReport(f) {
  return C.certificate(f, {
    title: "Pre-shipment inspection report", number: f.inspector.report, date: f.inspector.date, issuer: f.inspector.name, issuerColor: "#5c3d0b", lines: ["Riyadh, Saudi Arabia"],
    extra: [["Inspected at", f.producer.name], ["Invoice", f.invoiceNo]],
    table: { cols: [["Product", "l"], ["Quantity", "r"], ["Cartons", "r"], ["Result", "l"]], rows: f.lines.map((l) => [l.desc, `${num(l.qty, 0)} ${l.unit}`, num(l.packages, 0), "Conforms"]) },
    text: `We inspected the goods above at ${f.producer.name}, Riyadh, on ${day(f.inspector.date)}, drawing samples under ISO 2859-1 (level II, AQL 2.5): quantity, marking, packing and workmanship conform to the order.`,
  });
}
// 15: the G-mark certificate, the EPA's approval, the bank's request for payment
function gmark(f, { number, date, until, gcts }) {
  return C.certificate(null, {
    title: "Gulf type-examination certificate (G-mark)", titleAr: "شهادة فحص النوع الخليجية", number, date, issuer: f.gmark.body, issuerColor: "#004d40", lines: ["EAEU Technical Regulation for Low Voltage Electrical Equipment (BD-142004-01)", "Notified by the EAEU Standardization Organization"],
    extra: [["Valid until", until], ["GCTS number", gcts]],
    table: { cols: [["Model", "l"], ["Product", "l"], ["Rated voltage", "l"], ["Standard", "l"]], rows: f.lines.map((l) => [l.model, l.desc, "220-240 V, 50 Hz", "IEC 60335-2-40"]) },
    text: `The models above conform to the essential requirements of the EAEU technical regulation and may carry the G-mark. The certificate is valid until ${day(until)}; units placed on the market after that need a renewed certificate.`,
  });
}
function epaApproval(f) {
  return C.russiaPaper({ name: f.importer.name, nameAr: "فاس وشركاه", cr: f.importer.cr, person: "Import manager", role: f.importer.name }, {
    title: "Import approval for equipment containing controlled refrigerants", titleAr: "موافقة استيراد معدات تحتوي على غازات تبريد خاضعة للرقابة", number: f.epa.number, date: f.epa.date, validUntil: "2027-04-26",
    issuer: "Environment Public Authority, Ozone Unit", issuerAr: "الهيئة العامة للبيئة، وحدة الأوزون",
    text: `Approval to import ${num(f.lines[0].qty + f.lines[1].qty, 0)} split air conditioners pre-charged with R410A (an HFC), models ${f.lines.map((l) => l.model).join(" and ")}, invoice ${f.invoiceNo}.`,
    textAr: "موافقة على استيراد أجهزة التكييف المذكورة المعبأة بغاز R410A." });
}
function requestForPayment(f) {
  return {
    issuer: { name: BANK.name, lines: BANK.addr, color: BANK.color, mark: "SB" },
    title: "Request for payment · documentary collection", subtitle: "Documents against payment (URC 522)",
    meta: [["Our reference", f.collection.request], ["Collection no.", f.collection.ref], ["Date", "2026-11-01"], ["Amount", `USD ${num(f.total)}`]],
    parties: [{ label: "Drawee", lines: party(f.importer) }, { label: "Drawer", lines: party(f.supplier) }, { label: "Remitting bank", lines: [SELLER_BANK.name, `SWIFT ${SELLER_BANK.bic}`] }],
    table: { cols: [["Document", "l"], ["Number", "l"], ["Originals", "r"]], rows: [["Commercial invoice", f.invoiceNo, "3"], ["Bill of lading", f.bl, "3/3"], ["G-mark certificate", f.gmark.renewed.number, "1"]] },
    cert: "We hold the documents above for collection against payment. On payment of the amount shown we release them to you; we act under URC 522 and examine nothing beyond the documents received.",
    signer: { name: "Trade finance operations", role: BANK.name }, stamp: { text: `${BANK.name.toUpperCase()} · COLLECTIONS`, color: BANK.color }, place: "Moscow", date: "2026-11-01",
  };
}

// ------------------------------------------------------------------ the select sheets

const deal = (f, { pay, how, doc, at, more = [] }) => [
  ["Supplier", "Who is your supplier?", "Tawfiq & co"],
  ["Supplier", "Goods made in", `${COUNTRY[f.lines[0].origin]}${f.lines[0].origin === "SA" ? "" : " (Tawfiq & co resells them)"}`],
  ["Supplier", "Where do the goods ship from?", COUNTRY[f.lines[0].origin] ?? f.pol],
  ...(f.lines[0].origin === "SA" ? [["Supplier", "Local market or free zone", "Local market"]] : []),
  ...f.lines.map((l, i) => ["Goods", i ? "Add more goods" : "Find the goods", `${l.hs} (${l.desc.split(",")[0]})`]).filter((r, i, a) => a.findIndex((x) => x[2].slice(0, 12) === r[2].slice(0, 12)) === i),
  ["Goods", "Approximate value, if you know it", `USD ${num(f.total, 0)}`],
  ["Deal", "How do the goods travel?", how],
  ["Deal", "Delivery terms", `${f.incoterm.split(" ")[0]} (The supplier books the transport)`],
  ["Deal", "How do you pay Tawfiq & co?", pay],
  ...(doc ? [["Deal", "Which transport document?", doc]] : []),
  ...more,
  ["Transport", "Arriving at", at],
  ["Broker", "Who arranges the customs clearance?", "Vas imports"],
  ["Broker", "When documents come in", "Send them on automatically"],
];
const linesRows = (f, extra) => f.lines.map((l) => [`Invoice line: ${l.desc}`, `${l.hs}, ${COUNTRY[l.origin]}, ${num(l.qty, 0)} ${l.unit} at ${f.currency} ${num(l.price)}, ${num(l.packages, 0)} cartons, ${num(l.net, 0)} kg net, ${num(l.gross, 0)} kg gross${extra ? `, ${extra(l)}` : ""}`]);

const SELECT12 = {
  title: "12. Wi-Fi routers by air, open account",
  sub: `Tawfiq & co sells to Vas & co, CPT Sheremetyevo Airport, USD ${num(S12.total)}, paid 45 days after the air waybill. Routers and access points are radio equipment: Sila asks Vas & co for Roskomnadzor's type approval and the Ministry of Information's approval, and checks every model on the invoice against the type approval.`,
  sections: [
    { heading: "New shipment, as Vas & co", rows: deal(S12, { pay: "Open account", how: "Air", at: "Sheremetyevo Airport" }) },
    { heading: "When Sila asks later", rows: [
      ["Proforma: number, date, the lines, currency, delivery terms", `PI-FWZ-26-0440, ${day(S12.dates.pi)}, as printed`],
      ["Invoice: the seller's bank, SWIFT code, account", `Najd Commercial Bank, NJCBSARI, ${SUPPLIER.bank.account}`],
      ...linesRows(S12, (l) => `model ${l.model}`),
      ["Invoice: shipping marks", S12.marks],
      ["Air waybill", `${S12.awb} (its check digit holds), flight ${S12.flight}, ${day(S12.dates.awb)}, ${num(S12.packages, 0)} pieces, ${num(S12.gross, 0)} kg; consignee Vas & co; arriving ${day(S12.dates.eta)}`],
      ["Type approval (Roskomnadzor): number, valid until, the models", `${S12.typeApproval.number}, ${day(S12.typeApproval.until)}; v1: FW-AX3000 only; corrected: FW-AX3000 and FW-AP1800`],
      ["Ministry of Information approval", `${S12.moi.number}, ${day(S12.moi.date)}`],
    ] },
    { heading: "Who uploads which file", rows: [
      ["Tawfiq & co", "01 proforma, 02 invoice, 03 air waybill"],
      ["Vas & co", "04 Ministry of Information approval, 05 → 05 corrected type approval (Roskomnadzor), 06 delivery order (or Vas imports)"],
    ] },
    { heading: "What Sila should catch", rows: [
      ["05 type approval v1", "Type approval for the models: FW-AP1800 isn't on Roskomnadzor's type approval RKN-TA-26-04712"],
      ["Packing list, certificate of origin", "Never asked: the invoice gives each line's origin, packages and weights, and the marks (Customs Instruction 43/2024)"],
    ] },
  ],
};
const SELECT13 = {
  title: "13. Frozen chicken by sea, paid in advance on your word",
  sub: `Tawfiq & co sells Brazilian chicken to Vas & co, CFR Saint Petersburg, USD ${num(S13.total)}, paid in full before shipment. You pay at your bank outside Sila and press "I have paid": no transfer copy is uploaded. Tawfiq & co confirms the money arrived; only then is it asked for its shipping documents.`,
  sections: [
    { heading: "New shipment, as Vas & co", rows: deal(S13, { pay: "Advance payment", how: "Sea", doc: "Paper bill of lading", more: [["Deal", "The originals", "Originals by courier"]], at: "Saint Petersburg" }) },
    { heading: "When Sila asks later", rows: [
      ["Proforma: number, date, the lines, currency, delivery terms", `PI-FWZ-26-0441, ${day(S13.dates.pi)}, as printed`],
      ["Proforma: the seller's bank, SWIFT code, account", `Najd Commercial Bank, NJCBSARI, ${SUPPLIER.bank.account}`],
      ["Vas & co: Your payment, I have paid", "Paid on: the day you open the file (no document)"],
      ["Tawfiq & co: Confirm the payment arrived", "The same day, then \"Confirm\""],
      ...linesRows(S13, (l) => `batch ${l.batch}, made ${day(l.produced)}, best before ${day(l.expires)}`),
      ["Health certificate: number, reference to verify it, latest production, batches", `v1 ${S13.health.number}, ${S13.health.verify}, ${day("2026-10-08")}, VV-2610-B and VV-2601-T; corrected ${S13.health.fixed.number}, ${S13.health.fixed.verify}, the same date, VV-2610-B and VV-2610-T`],
      ["Halal certificate", `${S13.halal.number}, ${S13.halal.body}`],
      ["Bill of lading", `${S13.bl}, container ${S13.container} (its check digit holds), ${S13.vessel} ${S13.voyage}; consignee Vas & co; arriving ${day(S13.dates.eta)}`],
      ["Before 07 and 08", "The reefer record and the delivery order come once the goods have arrived: on the file, Change dates, arrival today"],
    ] },
    { heading: "Who uploads which file", rows: [
      ["Tawfiq & co", "01 proforma, then (after you pay and it confirms) 02 invoice, 03 packing list, 04 → 04 corrected health certificate, 05 halal certificate, 06 bill of lading"],
      ["Vas & co", "07 reefer temperature record, 08 delivery order (or Vas imports)"],
    ] },
    { heading: "What Sila should catch", rows: [
      ["04 health certificate v1", "Health certificate is for these goods: it names batch VV-2601-T, not on the packing list, and leaves out VV-2610-T"],
      ["Payment", "The importer's word is enough: no transfer confirmation is needed for the supplier to confirm"],
    ] },
  ],
};
const SELECT14 = {
  title: "14. Saudi-made food containers by road, open account",
  sub: `Tawfiq & co sells Saudi-made plastic goods to Vas & co, DAP Pogranichny border, USD ${num(S14.total)}, paid 30 days after the consignment note. EAEU national products enter duty-free on a CT-1 certificate of origin naming the producer. Vas & co also asks an inspection company it hired for its report, by e-mail, from the file.`,
  sections: [
    { heading: "New shipment, as Vas & co", rows: deal(S14, { pay: "Open account", how: "Land", doc: "Road consignment note (CMR)", at: "Pogranichny border" }) },
    { heading: "When Sila asks later", rows: [
      ["Proforma: number, date, the lines, currency, delivery terms", `PI-FWZ-26-0442, ${day(S14.dates.pi)}, as printed`],
      ["Invoice: the seller's bank, SWIFT code, account", `Najd Commercial Bank, NJCBSARI, ${SUPPLIER.bank.account}`],
      ...linesRows(S14),
      ["CT-1 certificate of origin: number, issued in, producer", `v1 RC-EAEU-26-31507, Saudi Arabia, no producer; corrected RC-EAEU-26-31544, producer ${S14.producer.name}`],
      ["Consignment note", `${S14.cmr}, ${S14.truck}; consignee Vas & co; arriving ${day(S14.dates.eta)}`],
      ["Vas & co: Request a document → another company by e-mail", `${S14.inspector.name}, an e-mail address you can open (e.g. yours with +inspect), Saudi Arabia, "Pre-shipment inspection report"`],
    ] },
    { heading: "Who uploads which file", rows: [
      ["Tawfiq & co", "01 proforma, 02 invoice, 03 → 03 corrected CT-1 certificate of origin, 04 consignment note"],
      [S14.inspector.name, "05 pre-shipment inspection report, from the e-mail Sila sends it"],
    ] },
    { heading: "What Sila should catch", rows: [
      ["03 CT-1 certificate v1", "Duty-free origin claim: not met, the certificate names no producer (the EAEU's Unified Economic Agreement)"],
      ["05 inspection report", "The inspection company sees only Vas & co on the file. Vas & co's file says it came in, with \"Open it\", until opened"],
    ] },
  ],
};
const SELECT15 = {
  title: "15. Air conditioners by sea, documents against payment",
  sub: `Tawfiq & co sells Chinese split air conditioners to Vas & co, CFR Saint Petersburg, USD ${num(S15.total)}, documents against payment through Sila Test Bank (URC 522). The bank takes the collection on, records the originals, asks Vas & co to pay, and releases the documents once paid.`,
  sections: [
    { heading: "New shipment, as Vas & co", rows: deal(S15, { pay: "Documentary collection, then Documents against payment (D/P)", how: "Sea", doc: "Paper bill of lading", at: "Saint Petersburg" }) },
    { heading: "When Sila asks later", rows: [
      ["Proforma: number, date, the lines, currency, delivery terms", `PI-FWZ-26-0443, ${day(S15.dates.pi)}, as printed`],
      ["Vas & co: Your bank", "Sila Test Bank"],
      ["Sila Test Bank: Handle the collection", "Yes"],
      ["Tawfiq & co: Give the instruction (collection)", `IBAN ${SUPPLIER.bank.account}, ${SUPPLIER.bank.name}`],
      ...linesRows(S15, (l) => `model ${l.model}`),
      ["G-mark certificate: number, GCTS number, valid until, models", `v1 ${S15.gmark.number}, ${S15.gmark.gcts}, ${day(S15.gmark.lapsed)}; corrected ${S15.gmark.renewed.number}, ${S15.gmark.renewed.gcts}, ${day(S15.gmark.renewed.until)}; FC-18K-T3 and FC-24K-T3`],
      ["EPA approval", `${S15.epa.number}, ${day(S15.epa.date)}`],
      ["Bill of lading", `${S15.bl}, container ${S15.container}; consignee Sila Test Bank (name it as your bank first); arriving ${day(S15.dates.eta)}`],
      ["Before 07", "The delivery order comes once the goods have arrived: on the file, Change dates, arrival today"],
      ["Sila Test Bank: Record them received", `Collection number ${S15.collection.ref}`],
      ["Sila Test Bank: Upload the request", `${S15.collection.request}, USD ${num(S15.total)}`],
      ["Vas & co: Mark it paid", "Confirm"],
      ["Sila Test Bank: release, reference", S15.collection.release],
    ] },
    { heading: "Who uploads which file", rows: [
      ["Tawfiq & co", "01 proforma, 02 invoice, 03 → 03 corrected G-mark certificate, 05 bill of lading"],
      ["Vas & co", "04 EPA approval, 07 delivery order (or Vas imports)"],
      ["Sila Test Bank", "06 request for payment"],
    ] },
    { heading: "What Sila should catch", rows: [
      ["03 G-mark v1", `Type-examination certificate for the models, in force on arrival: it ran out on ${day(S15.gmark.lapsed)}, before the goods arrive`],
      ["The bank", "A collection: the bank only receives and presents the documents, it examines nothing in Sila"],
    ] },
  ],
};
const SELECT16 = {
  title: "16. Cookware by sea, paid in advance",
  sub: `Tawfiq & co sells Turkish stainless steel cookware to Vas & co, CFR Saint Petersburg, USD ${num(S16.total)}, paid in full before shipment. A forged e-mail gave Vas & co another account: the transfer confirmation shows it, and Sila flags that the proforma doesn't name it.`,
  sections: [
    { heading: "New shipment, as Vas & co", rows: deal(S16, { pay: "Advance payment", how: "Sea", doc: "Paper bill of lading", more: [["Deal", "The originals", "Originals by courier"]], at: "Saint Petersburg" }) },
    { heading: "When Sila asks later", rows: [
      ["Proforma: number, date, the lines, currency, delivery terms", `PI-FWZ-26-0444, ${day(S16.dates.pi)}, as printed`],
      ["Proforma: the seller's bank, SWIFT code, account", `Najd Commercial Bank, NJCBSARI, ${SUPPLIER.bank.account}`],
      ["Transfer confirmation: account paid into, as the transfer names it", `v1 ${OTHER_ACCOUNT.account}; corrected ${SUPPLIER.bank.account}`],
      ["Tawfiq & co: Confirm the payment arrived", "The day you open the file, then \"Confirm\""],
      ...linesRows(S16),
      ["Bill of lading", `${S16.bl}, container ${S16.container} (its check digit holds), ${S16.vessel} ${S16.voyage}; consignee Vas & co; arriving ${day(S16.dates.eta)}`],
      ["Before 05", "The delivery order comes once the goods have arrived: on the file, Change dates, arrival today"],
    ] },
    { heading: "Who uploads which file", rows: [
      ["Tawfiq & co", "01 proforma, then (after it confirms the payment) 03 invoice, 04 bill of lading"],
      ["Vas & co", "02 → 02 corrected transfer confirmation (MT103), 05 delivery order (or Vas imports)"],
    ] },
    { heading: "What Sila should catch", rows: [
      ["02 transfer v1", `Transfer went to the proforma's account: it went to account ${OTHER_ACCOUNT.account}, not the proforma's ${SUPPLIER.bank.account}`],
      ["Certificate of origin, packing list", "Never asked: the invoice gives each line's origin, packages and weights, and the marks"],
    ] },
  ],
};

const README = `# Sila manual run: packs 12 to 16

Site: https://sila-trading.com. These use your own companies:
- importer Vas & co (CR 007, import licence 007007)
- supplier Tawfiq & co (Riyadh)
- broker Vas imports
- your Sila Test Bank seat (pack 15)

None of the numbers repeat earlier packs. Each folder has \`00 What to select\`: the answers for the new shipment, what Sila asks later, who uploads which file, and what Sila should catch.

Dates: Sila takes no document dated after tomorrow, and no payment dated before the file was opened. The documents of the two packs paid in advance (13, 16) that follow the payment are dated 2 November: mark paid on the day you open the file. Don't add shipping dates when you open a file: the transport document gives them, and the supplier can't accept an order whose shipping date has passed. A delivery order (and pack 13's reefer record) comes once the goods have arrived: when you get to it, Change dates on the file and set the arrival to today.

Checked: every shipment was replayed through Sila's rules with these answers and documents. Each planted defect fails the check named below, its corrected copy clears it, and nothing else fails.

## The supplier

Tawfiq & co, Al Sulay Industrial Area, Street 112, Riyadh, Saudi Arabia. Contact Tawfiq Al-Otaibi, General manager. Bank: Najd Commercial Bank, SWIFT NJCBSARI, IBAN ${SUPPLIER.bank.account}. It resells goods made elsewhere (12, 13, 15, 16, shipped straight from where they were made) and sells Saudi-made goods (14).

## ${SELECT12.title}

- **Goods:** 1,500 Wi-Fi 6 routers, model FW-AX3000 (8517620003), and 800 wireless access points, model FW-AP1800 (8517620009). USD ${num(S12.total)}, CPT Sheremetyevo Airport.
- **Shipment:** ${num(S12.packages, 0)} pieces, ${num(S12.gross, 0)} kg; air waybill ${S12.awb}, flight ${S12.flight}, Shenzhen to Russia.
- **Opening the file:** by air, made in China and shipped from China, CPT, open account.
- **Your documents:** Roskomnadzor's type approval and the Ministry of Information's approval are the importer's: you upload them.
- **Defect:** the type approval lists FW-AX3000 only. Sila's "Type approval for the models" fails on FW-AP1800. Send \`05 Type approval (corrected)\`.

## ${SELECT13.title}

- **Goods:** 13,000 kg frozen chicken breasts (0207141001) and 11,000 kg thighs (0207142009) from ${S13.producer.name} (${S13.producer.sif}). USD ${num(S13.total)}, CFR Saint Petersburg.
- **Shipment:** ${num(S13.packages, 0)} cartons, ${num(S13.gross, 0)} kg, one 40' reefer ${S13.container}; B/L ${S13.bl}.
- **Payment:** in full before shipment. Press **I have paid** with the day; upload nothing. Tawfiq & co then presses **Confirm the payment arrived** and **Confirm**, and is asked for its shipping documents.
- **Defect:** the health certificate names batch VV-2601-T; the packing list's batches are VV-2610-B and VV-2610-T. "Health certificate is for these goods" fails. Send \`04 Health certificate (corrected)\`.
- **Yours:** the line's reefer temperature record (Sila asks the importer for it), and the delivery order.

## ${SELECT14.title}

- **Goods:** 24,000 sets of food storage containers (3924100000) and 6,000 waste baskets (3924900001), made by ${S14.producer.name}, Riyadh. USD ${num(S14.total)}, DAP Pogranichny border.
- **Shipment:** ${num(S14.packages, 0)} cartons, ${num(S14.gross, 0)} kg; CMR ${S14.cmr}.
- **Duty:** none, as EAEU national products, on the Riyadh Chamber's CT-1 certificate of origin.
- **Defect:** the certificate's producer box is empty. "Duty-free origin claim" shows not met: the certificate names no producer. Send \`03 CT-1 certificate of origin (corrected)\`.
- **The inspection report:** on the file, Request a document, then another company by e-mail: ${S14.inspector.name}, at an address you can open. From Sila's e-mail to it, upload \`05\`. It sees only Vas & co on the file; your file then shows that it came in, with Open it.

## ${SELECT15.title}

- **Goods:** 400 split air conditioners of 18,000 BTU (model FC-18K-T3) and 250 of 24,000 BTU (FC-24K-T3), both 8415101000. USD ${num(S15.total)}, CFR Saint Petersburg.
- **Shipment:** ${num(S15.packages, 0)} cartons, ${num(S15.gross, 0)} kg; B/L ${S15.bl} to the order of Sila Test Bank.
- **The collection:** on the file name Sila Test Bank as your bank; as Sila Test Bank, Handle the collection; as Tawfiq & co, Give the instruction with its IBAN; as the bank, Record them received (collection ${S15.collection.ref}) and Upload the request (\`06\`, ${S15.collection.request}); as Vas & co, Mark it paid; as the bank, release under ${S15.collection.release}.
- **Yours:** the EPA's approval for the refrigerant (R410A), and the delivery order.
- **Defect:** the G-mark certificate ran out on ${day(S15.gmark.lapsed)}. "Type-examination certificate for the models, in force on arrival" fails. Send \`03 G-mark certificate (corrected)\`.

## ${SELECT16.title}

- **Goods:** 2,400 cookware sets and 3,000 frying pans, stainless steel (7323930000). USD ${num(S16.total)}, CFR Saint Petersburg.
- **Shipment:** ${num(S16.packages, 0)} cartons, ${num(S16.gross, 0)} kg; B/L ${S16.bl}, Mersin to Saint Petersburg.
- **Defect:** the transfer confirmation shows USD ${num(S16.total)} paid into ${OTHER_ACCOUNT.account} at ${OTHER_ACCOUNT.name}, an account from a forged e-mail. "Transfer went to the proforma's account" flags it. Send \`02 Transfer confirmation (corrected)\`, to the proforma's account.

All papers are invented. Container numbers, the air waybill number and the IBANs carry valid check digits.
`;

// ------------------------------------------------------------------ the pack

const shipments = [
  { key: S12.key, select: SELECT12, docs: [
    ["01 Proforma invoice.pdf", proforma(S12, { number: "PI-FWZ-26-0440", date: S12.dates.pi, validUntil: "2026-11-21", payment: OPEN(45, "air waybill") })],
    ["02 Commercial invoice.pdf", invoice(S12, { number: S12.invoiceNo, date: S12.dates.inv, payment: OPEN(45, "air waybill") })],
    ["03 Air waybill.pdf", airWaybill(S12)],
    ["04 Ministry of Information approval.pdf", moiApproval(S12)],
    ["05 Type approval (DEFECT - lists FW-AX3000 only).pdf", typeApproval(S12, ["FW-AX3000"])],
    ["05 Type approval (corrected).pdf", typeApproval(S12, ["FW-AX3000", "FW-AP1800"])],
    ["06 Delivery order (airport cargo terminal).pdf", deliveryOrder(S12, { number: "KACS-DO-26-30914", agent: AIR_AGENT, date: S12.dates.do, ref: S12.awb })],
  ] },
  { key: S13.key, select: SELECT13, docs: [
    ["01 Proforma invoice.pdf", proforma(S13, { number: "PI-FWZ-26-0441", date: S13.dates.pi, validUntil: "2026-11-25", payment: ADVANCE })],
    ["02 Commercial invoice.pdf", invoice(S13, { number: S13.invoiceNo, date: S13.dates.inv, payment: "Paid in advance in full" })],
    ["03 Packing list.pdf", C.packing({ ...S13, invoiceNo: S13.invoiceNo }, { number: "FWZ-PL-26-1141", date: S13.dates.inv })],
    ["04 Health certificate (DEFECT - batch VV-2601-T, not on the packing list).pdf", healthCertificate(S13, ["VV-2610-B", "VV-2601-T"])],
    ["04 Health certificate (corrected).pdf", healthCertificate({ ...S13, health: { ...S13.health, ...S13.health.fixed } }, ["VV-2610-B", "VV-2610-T"])],
    ["05 Halal certificate.pdf", halalCertificate(S13)],
    ["06 Bill of lading.pdf", billOfLading(S13, { reefer: "-18 °C" })],
    ["07 Reefer temperature record.pdf", reeferRecord(S13)],
    ["08 Delivery order (shipping agent).pdf", deliveryOrder(S13, { number: "SMA-DO-26-8402", agent: SEA_AGENT, date: S13.dates.inv, ref: S13.bl })],
  ] },
  { key: S14.key, select: SELECT14, docs: [
    ["01 Proforma invoice.pdf", proforma(S14, { number: "PI-FWZ-26-0442", date: S14.dates.pi, validUntil: "2026-11-23", payment: OPEN(30, "consignment note") })],
    ["02 Commercial invoice.pdf", invoice(S14, { number: S14.invoiceNo, date: S14.dates.inv, payment: OPEN(30, "consignment note") })],
    ["03 CT-1 certificate of origin (DEFECT - no producer named).pdf", gccOrigin({ ...S14, invoiceNo: S14.invoiceNo }, "RC-EAEU-26-31507", S14.dates.coo, null)],
    ["03 CT-1 certificate of origin (corrected).pdf", gccOrigin({ ...S14, invoiceNo: S14.invoiceNo }, "RC-EAEU-26-31544", S14.dates.coo, S14.producer)],
    ["04 Consignment note (CMR).pdf", consignmentNote(S14)],
    ["05 Pre-shipment inspection report (the inspection company).pdf", inspectionReport(S14)],
  ] },
  { key: S15.key, select: SELECT15, docs: [
    ["01 Proforma invoice.pdf", proforma(S15, { number: "PI-FWZ-26-0443", date: S15.dates.pi, validUntil: "2026-11-19", payment: "Documents against payment (D/P), through the buyer's bank, Sila Test Bank" })],
    ["02 Commercial invoice.pdf", invoice(S15, { number: S15.invoiceNo, date: S15.dates.inv, payment: "Documents against payment (D/P) through Sila Test Bank, Russia" })],
    ["03 G-mark certificate (DEFECT - expired 15 Oct 2026).pdf", gmark(S15, { number: S15.gmark.number, date: S15.gmark.date, until: S15.gmark.lapsed, gcts: S15.gmark.gcts })],
    ["03 G-mark certificate (corrected).pdf", gmark(S15, S15.gmark.renewed)],
    ["04 EPA approval (refrigerant).pdf", epaApproval(S15)],
    ["05 Bill of lading.pdf", billOfLading(S15, { consignee: ["To the order of Sila Test Bank", "Moscow, Russia"] })],
    ["06 Request for payment (Sila Test Bank).pdf", requestForPayment(S15)],
    ["07 Delivery order (shipping agent).pdf", deliveryOrder(S15, { number: "SMA-DO-26-8419", agent: SEA_AGENT, date: S15.dates.do, ref: S15.bl })],
  ] },
  { key: S16.key, select: SELECT16, docs: [
    ["01 Proforma invoice.pdf", proforma(S16, { number: "PI-FWZ-26-0444", date: S16.dates.pi, validUntil: "2026-11-27", payment: ADVANCE })],
    ["02 Transfer confirmation (DEFECT - paid into another account).pdf", transfer(S16, { ref: S16.transfer.ref, date: S16.transfer.date, amount: S16.total, what: "Proforma invoice PI-FWZ-26-0444: payment in advance, 100%", to: OTHER_ACCOUNT, toBank: { name: OTHER_ACCOUNT.name, bic: OTHER_ACCOUNT.bic } })],
    ["02 Transfer confirmation (corrected).pdf", transfer(S16, { ref: "STB-OUT-26-57466", date: S16.transfer.date, amount: S16.total, what: "Proforma invoice PI-FWZ-26-0444: payment in advance, 100%" })],
    ["03 Commercial invoice.pdf", invoice(S16, { number: S16.invoiceNo, date: S16.dates.inv, payment: "Paid in advance in full" })],
    ["04 Bill of lading.pdf", billOfLading(S16)],
    ["05 Delivery order (shipping agent).pdf", deliveryOrder(S16, { number: "SMA-DO-26-8437", agent: SEA_AGENT, date: S16.dates.bl, ref: S16.bl })],
  ] },
];

module.exports = { SUPPLIER, OTHER_ACCOUNT, S12, S13, S14, S15, S16, IMPORTER, BANK, SELLER_BANK, COUNTRY, OPEN, ADVANCE, AIR_AGENT, SEA_AGENT,
  proforma, invoice, billOfLading, consignmentNote, deliveryOrder, gccOrigin, deal, linesRows };
if (require.main === module) {
  const OUT = path.resolve(process.argv[2] ?? "Sila-run-pack-Vas-12-16");
  writePack({ out: OUT, readme: README, shipments }).then((zip) => console.log(zip)).catch((e) => { console.error(e.message ?? e); process.exit(1); });
}
