// The owner's manual run, packs 10 and 11, on the owner's own companies on the site: Tawfiq & co (Riyadh) sells to
// Vas & co, cleared by Vas imports. Door hardware made in China, resold from Riyadh, for Customs Instruction 43/2024:
//  10, by sea from Dammam, paid in advance: the invoice gives each line's origin, packages and weights and the shipping
//      marks, so no certificate of origin and no packing list; the goods leave from the seller's Saudi stock, so the Saudi
//      import declaration is asked and no duty is charged again (EAEU single point of entry); planted: the bill of lading
//      counts 330 cartons, not 340;
//  11, by road to Pogranichny, on open account: the invoice gives none of them, so the certificate of origin is asked and
//      the packing list kept; planted: the certificate states the origin as Saudi Arabia, not China.
// Everything is made up. The pack's layout is kit.cjs's (README.md in this folder).
//   node scripts/packs/vas-10-11.cjs <out dir>   (writes <out dir> and <out dir>.zip)
const path = require("path");
const { C, num, iban, spaced, container, sum, party, day, writePack } = require("./kit.cjs");
const OUT = path.resolve(process.argv[2] ?? "Sila-run-pack-Vas-10-11");

// ------------------------------------------------------------------ the parties (the owner's, on the site)

const SUPPLIER = {
  name: "Tawfiq & co", email: "export@tawfiq-co.example", country: "SA", contact: "Tawfiq Al-Otaibi", role: "General manager", color: "#1f5130",
  addr: ["Al Sulay Industrial Area, Street 112", "Riyadh 14322, Saudi Arabia"], reg: "CR 1010784452",
  bank: { name: "Najd Commercial Bank, Riyadh Main Branch", bic: "NJCBSARI", account: spaced(iban("SA", "45000000608124370019")) },
};
const IMPORTER = { name: "Vas & co", addr: ["Kotlyakovo Industrial Area, Block 1, Street 22", "Russia"], cr: "CR 007", licence: "007007" };
const BANK = { name: "Sila Test Bank", addr: ["Trade Finance Department", "Moscow, Russia"], color: "#1d3557" };
const BENEFICIARY_BANK = { name: SUPPLIER.bank.name, addr: ["King Fahd Road, Al Olaya", "Riyadh, Saudi Arabia"], bic: SUPPLIER.bank.bic };
const CARRIER = { name: "Orient Star Container Line Ltd.", addr: ["Office 304, King Abdulaziz Port Business Centre", "Dammam, Saudi Arabia"], color: "#12355b" };
const AGENT = { name: "Neva Maritime Agencies Co.", addr: ["Saint Petersburg, Gate 3", "Russia"], color: "#0f4c5c" };
const HAULIER = { name: "Najd Overland Transport Co.", addr: ["Al Sulay Industrial Area, Street 9", "Riyadh, Saudi Arabia"], color: "#4a5a1c" };
const ZATCA = { name: "Zakat, Tax and Customs Authority", addr: ["Customs, King Abdulaziz Port", "Dammam, Saudi Arabia"], color: "#0b5d3b" };
const CHAMBER = { name: "Riyadh Chamber", color: "#3d3f8f" };

// ------------------------------------------------------------------ the shipments

const HANDLE = { desc: "Door handle, aluminium, lever type", hs: "8302419000", unit: "pcs", price: 1.95, origin: "CN" };
const HINGE = { desc: "Door hinge, aluminium, 100 mm", hs: "8302100000", unit: "pcs", price: 1.7, origin: "CN" };
const S10 = {
  key: "10-door-hardware-sea-advance-payment", goods: "Door handles and hinges", supplier: SUPPLIER, importer: IMPORTER,
  pol: "Dammam, King Abdulaziz Port (SADMM)", pod: "Big Port of Saint Petersburg, Russia (RULED)", place: "Riyadh", incoterm: "CFR Saint Petersburg", currency: "USD",
  vessel: "ORIENT STAR CORAL", voyage: "2645N", container: container("OSCU", "264518"), seal: "OS2645204", bl: "OSCL26DMM02451", booking: "OSCL-BK-26-02451",
  invoiceNo: "FWZ-INV-26-1131", marks: "VAS & CO / RUSSIA / FWZ-1131 / 1-340",
  entry: { number: "DMM-IM-26-1093316", entitlement: "ENT-SA-26-0391542", date: "2026-09-14" },
  lines: [{ ...HANDLE, qty: 9600, packages: 240, net: 1920, gross: 2088 }, { ...HINGE, qty: 12000, packages: 100, net: 2640, gross: 2790 }],
  dates: { pi: "2026-10-23", deposit: "2026-10-25", inv: "2026-10-29", bl: "2026-10-30", balance: "2026-10-31", do: "2026-10-31", eta: "2026-11-04" },
};
const S11 = {
  key: "11-door-hardware-road-open-account", goods: "Door handles and hinges", supplier: SUPPLIER, importer: IMPORTER,
  pol: "Riyadh, Saudi Arabia", pod: "Pogranichny border, Russia", place: "Riyadh", incoterm: "DAP Pogranichny border", currency: "USD",
  truck: "Truck RNA 4821, trailer RKD 3916 (Saudi Arabia)", cmr: "NOT-CMR-26-04563", invoiceNo: "FWZ-INV-26-1132", marks: "VAS & CO / RUSSIA / FWZ-1132 / 1-180",
  entry: { number: "DMM-IM-26-1184207", entitlement: "ENT-SA-26-0418827", date: "2026-10-19", onward: "Russia, by road" },
  lines: [{ ...HANDLE, qty: 4800, packages: 120, net: 960, gross: 1044 }, { ...HINGE, qty: 7200, packages: 60, net: 1584, gross: 1674 }],
  dates: { pi: "2026-10-23", inv: "2026-10-29", cmr: "2026-10-30", eta: "2026-11-02" },
};
for (const s of [S10, S11]) { s.total = C.total(s.lines); s.packages = sum(s.lines, "packages"); s.net = sum(s.lines, "net"); s.gross = sum(s.lines, "gross"); }
const DEPOSIT = Math.round(S10.total * 0.3 * 100) / 100, BALANCE = Math.round((S10.total - DEPOSIT) * 100) / 100;
const OPEN = "Open account: by bank transfer within 30 days of the consignment note date";

// ------------------------------------------------------------------ documents

function proforma(f, { number, date, payment, validUntil, extra }) {
  const spec = C.invoice(f, { number, date, payment });
  return { ...spec, title: "Proforma invoice", meta: [["Proforma no.", number], ["Date", date], ["Terms", f.incoterm], ["Valid until", validUntil]],
    meta2: [...spec.meta2.slice(0, 3), ...(extra ?? [])], cert: "This proforma invoice is our offer for the goods below. The commercial invoice follows on shipment.",
    stamp: { text: `${f.supplier.name.toUpperCase()} · OFFER` } };
}
function transfer(f, { ref, date, amount, what }) {
  return {
    issuer: { name: BANK.name, lines: BANK.addr, color: BANK.color, mark: "SB" },
    title: "Customer credit transfer (MT103)", subtitle: "Copy for the ordering customer", meta: [["Reference (20)", ref], ["Value date (32A)", date], ["Amount (32A)", `USD ${num(amount)}`], ["Charges (71A)", "OUR"]],
    parties: [{ label: "Ordering customer (50K)", lines: party(f.importer) }, { label: "Beneficiary's bank (57A)", lines: [BENEFICIARY_BANK.name, ...BENEFICIARY_BANK.addr, `SWIFT ${BENEFICIARY_BANK.bic}`] }, { label: "Beneficiary (59)", lines: [f.supplier.name, `IBAN ${f.supplier.bank.account}`] }],
    blocks: [{ heading: "Remittance information (70)", text: what }],
    cert: "We confirm that the transfer above was sent by SWIFT on the value date shown, debiting the ordering customer's account.",
    signer: { name: "Payments operations", role: BANK.name }, stamp: { text: `${BANK.name.toUpperCase()} · PAYMENTS`, color: BANK.color }, place: "Moscow", date,
  };
}
/** The commercial invoice: detailed (each line's origin, packages and weights, and the marks), or `bare` (none of them). */
function invoice(f, { number, date, payment }, bare) {
  const s = f.supplier;
  const cols = bare
    ? [["Description", "l"], ["HS code", "l"], ["Quantity", "r"], ["Unit", "l"], [`Unit price (${f.currency})`, "r"], [`Amount (${f.currency})`, "r"]]
    : [["Description", "l"], ["HS code", "l"], ["Origin", "l"], ["Quantity", "r"], [`Unit price (${f.currency})`, "r"], [`Amount (${f.currency})`, "r"], ["Packages", "r"], ["Net kg", "r"], ["Gross kg", "r"]];
  const rows = f.lines.map((l) => (bare ? [l.desc, l.hs, num(l.qty, 0), l.unit, num(l.price), num(l.qty * l.price)]
    : [l.desc, l.hs, "China", `${num(l.qty, 0)} ${l.unit}`, num(l.price), num(l.qty * l.price), `${num(l.packages, 0)} cartons`, num(l.net, 0), num(l.gross, 0)]));
  const foot = bare ? [{ text: `Total ${f.incoterm}`, span: 5 }, num(f.total)] : [{ text: `Total ${f.incoterm}`, span: 5 }, num(f.total), `${num(f.packages, 0)} cartons`, num(f.net, 0), num(f.gross, 0)];
  return {
    issuer: { name: s.name, lines: [...s.addr, `${s.email} · ${s.reg}`], color: s.color },
    title: "Commercial invoice", meta: [["Invoice no.", number], ["Date", date], ["Terms", f.incoterm], ["Currency", f.currency]],
    meta2: [["Payment", payment], ["Shipped from", f.pol], ["Destination", f.pod], ...(bare ? [] : [["Shipping marks", f.marks]])],
    parties: [{ label: "Seller / exporter", lines: party(s) }, { label: "Buyer / consignee", lines: [...party(f.importer), `${f.importer.cr} · Import licence ${f.importer.licence}`] },
      { label: "Bank details", lines: [s.bank.name, `SWIFT ${s.bank.bic}`, `IBAN ${s.bank.account}`] }],
    table: { cols, rows, foot },
    cert: bare ? "We certify that this invoice is true and correct, and that the prices are the actual prices agreed with the buyer."
      : "We certify that this invoice is true and correct, that the goods are of Chinese origin as shown on each line, and that the prices are the actual prices agreed with the buyer.",
    signer: { name: s.contact, role: s.role }, stamp: { text: `${s.name.toUpperCase()} · AUTHORISED SIGNATORY` }, place: f.place, date,
  };
}
/** Paid before shipment: the bill to the buyer, no bank in it. `cartons` the carrier's count. */
function billOfLading(f, cartons = f.packages) {
  return {
    issuer: { name: CARRIER.name, lines: CARRIER.addr, color: CARRIER.color, mark: "OS" },
    title: "Bill of lading", subtitle: "Port to port shipment · ORIGINAL", meta: [["B/L no.", f.bl], ["Booking", f.booking], ["Shipped on board", f.dates.bl], ["Freight", "Prepaid"]],
    meta2: [["Vessel / voyage", `${f.vessel} ${f.voyage}`], ["Port of loading", f.pol], ["Port of discharge", f.pod], ["Originals issued", "3 (three)"]],
    parties: [{ label: "Shipper", lines: party(f.supplier) }, { label: "Consignee", lines: party(f.importer) }, { label: "Notify party", lines: party(f.importer) }],
    table: { cols: [["Container / seal", "l"], ["Marks", "l"], ["Packages", "r"], ["Description of goods", "l"], ["Gross kg", "r"]],
      rows: [[`${f.container} / ${f.seal}`, f.marks, `${num(cartons, 0)} cartons`, `1 x 20' said to contain: ${f.goods}`, num(f.gross, 0)]] },
    cert: "Shipped on board in apparent good order and condition, unless otherwise noted, the goods described above for carriage to the port of discharge. One original bill of lading, duly endorsed, must be surrendered in exchange for the goods or a delivery order.",
    signer: { name: "Khalid Al-Dossary", role: `As agent for the carrier, ${CARRIER.name}` }, stamp: { text: `${CARRIER.name.toUpperCase()} · SHIPPED ON BOARD`, color: CARRIER.color }, place: "Dammam", date: f.dates.bl,
  };
}
function deliveryOrder(f, { number }) {
  return {
    issuer: { name: AGENT.name, lines: AGENT.addr, color: AGENT.color },
    title: "Delivery order", titleAr: "إذن تسليم", meta: [["Delivery order no.", number], ["Date", f.dates.do], ["Bill of lading", f.bl], ["Vessel / voyage", `${f.vessel} ${f.voyage}`]],
    parties: [{ label: "Deliver to", lines: party(f.importer) }, { label: "Container / seal", lines: [f.container, `Seal ${f.seal}`] }],
    table: { cols: [["Marks", "l"], ["Packages", "r"], ["Description", "l"], ["Gross kg", "r"]], rows: [[f.marks, num(f.packages, 0), f.goods, num(f.gross, 0)]] },
    cert: "Please deliver the goods above to the party named, against customs release. Freight and local charges settled.",
    signer: { name: "Operations desk", role: AGENT.name }, stamp: { text: `${AGENT.name.toUpperCase()} · RELEASED`, color: AGENT.color }, place: "Russia", date: f.dates.do,
  };
}
function consignmentNote(f) {
  return {
    issuer: { name: HAULIER.name, lines: [...HAULIER.addr, "International road transport"], color: HAULIER.color, mark: "NO" },
    title: "International consignment note (CMR)", subtitle: "Convention on the Contract for the International Carriage of Goods by Road · copy 2, for the consignee",
    meta: [["CMR no.", f.cmr], ["Taken over", `${f.pol}, ${f.dates.cmr}`], ["Place of delivery", f.pod], ["Vehicle", f.truck]],
    meta2: [["Route", "Riyadh, Al Jubail, Al Khafji, Pogranichny"], ["Documents attached", "Invoice, packing list, certificate of origin, Saudi import declaration"], ["Carriage charges", "Paid by the sender"], ["Expected at the border", f.dates.eta]],
    parties: [{ label: "Sender (1)", lines: party(f.supplier) }, { label: "Consignee (2)", lines: party(f.importer) }, { label: "Carrier (16)", lines: [HAULIER.name, ...HAULIER.addr] }],
    table: { cols: [["Marks", "l"], ["Packages", "r"], ["Description of goods", "l"], ["HS code", "l"], ["Gross kg", "r"]],
      rows: f.lines.map((l) => [f.marks, `${num(l.packages, 0)} cartons`, l.desc, l.hs.slice(0, 6), num(l.gross, 0)]), foot: [{ text: "Total" }, `${num(f.packages, 0)} cartons`, "", "", num(f.gross, 0)] },
    cert: "Goods received in apparent good order and condition for carriage under this consignment note, subject to the CMR Convention.",
    signer: { name: "Saad Al-Mutairi, driver", role: `For the carrier, ${HAULIER.name}` }, stamp: { text: `${HAULIER.name.toUpperCase()} · LOADED`, color: HAULIER.color }, place: "Riyadh", date: f.dates.cmr,
  };
}
/** The import declaration at the EAEU's first point of entry (Dammam): the duty paid there, its entitlement number (Customs Instruction 104/2017). */
function entryDeclaration(f) {
  const duty = (v) => Math.round(v * 0.05 * 100) / 100;
  return {
    issuer: { name: ZATCA.name, lines: ZATCA.addr, color: ZATCA.color, mark: "ZT" },
    title: "Import declaration", titleAr: "بيان استيراد", subtitle: "First point of entry into the EAEU customs union · duty paid, goods free to circulate",
    meta: [["Declaration no.", f.entry.number], ["Date", f.entry.date], ["Entitlement no.", f.entry.entitlement], ...(f.entry.onward ? [["Onward to", f.entry.onward]] : [])],
    // (goods imported into the seller's stock name no final consignee: the buyer came later)
    parties: [{ label: "Importer", lines: party(f.supplier) }, ...(f.entry.onward ? [{ label: "Final consignee", lines: party(f.importer) }] : [])],
    table: { cols: [["Description", "l"], ["HS code", "l"], ["Origin", "l"], ["Value (USD)", "r"], ["Duty 5% (USD)", "r"]],
      rows: f.lines.map((l) => [l.desc, l.hs.slice(0, 8), "China", num(l.qty * l.price), num(duty(l.qty * l.price))]),
      foot: [{ text: "Total", span: 3 }, num(f.total), num(f.lines.reduce((a, l) => a + duty(l.qty * l.price), 0))] },
    cert: "The customs duty on the goods above was paid at the first point of entry into the EAEU customs union. The entitlement number goes with them to the state of final destination.",
    signer: { name: "Customs officer", role: ZATCA.name }, stamp: { text: "ZATCA CUSTOMS · DUTY PAID", color: ZATCA.color }, place: "Dammam", date: f.entry.date,
  };
}
/** The Riyadh Chamber's certificate of origin for goods resold from Saudi Arabia: their origin, `country`. */
function origin(f, number, date, country) {
  const spec = C.origin(f, { number, date, chamber: CHAMBER.name, chamberColor: CHAMBER.color, issuedIn: country });
  return { ...spec, issuer: { ...spec.issuer, lines: ["Certificate of origin for re-exported goods", "Riyadh, Saudi Arabia"] }, place: "Riyadh" };
}

const goodsRows = (f) => [
  ["Goods", "Find the goods", "8302419000 · Other door handles"],
  ["Goods", "Add more goods", "8302100000 · Other hinges"],
  ["Goods", "Approximate value", `USD ${num(f.total, 0)}`],
];
const P10 = "PI-FWZ-26-0431";
const SELECT10 = {
  title: "10. Door hardware by sea, paid in advance",
  sub: `Tawfiq & co sells to Vas & co, CFR Saint Petersburg, USD ${num(S10.total)}: 30% with the order, the balance against a copy of the bill of lading. The invoice gives each line's origin, packages and weights, and the shipping marks, so Sila asks for no certificate of origin and no packing list. The goods leave from Tawfiq & co's stock in Saudi Arabia, so Sila asks for the Saudi import declaration, and no duty is charged again in Russia.`,
  sections: [
    { heading: "New shipment, as Vas & co", rows: [
      ["Supplier", "Who is your supplier?", "Tawfiq & co"],
      ["Supplier", "Goods made in", "China (Tawfiq & co resells them from Riyadh)"],
      ["Supplier", "Where do the goods ship from?", "Saudi Arabia"],
      ["Supplier", "Local market or free zone", "Local market (Tawfiq & co's stock, imported at Dammam)"],
      ...goodsRows(S10),
      ["Deal", "How do the goods travel?", "Sea"],
      ["Deal", "Delivery terms", "CFR (The supplier books the transport)"],
      ["Deal", "How do you pay Tawfiq & co?", "Advance payment"],
      ["Deal", "Which transport document?", "Paper bill of lading"],
      ["Deal", "The originals", "Originals by courier"],
      ["Transport", "Arriving at", "Saint Petersburg"],
      ["Broker", "Who arranges the customs clearance?", "Vas imports"],
      ["Broker", "When documents come in", "Send them on automatically"],
    ] },
    { heading: "When Sila asks later", rows: [
      ["Proforma: number, date, the lines, currency, delivery terms", `${P10}, ${day(S10.dates.pi)}, as printed`],
      ["Proforma: the seller's bank, SWIFT code, account", `Najd Commercial Bank, NJCBSARI, ${SUPPLIER.bank.account}`],
      ["Tawfiq & co: Confirm the payment arrived", `${day(S10.dates.deposit)} (after 02), then "Part of the price is still owed"`],
      ["Invoice: each line's origin", "China, on both lines"],
      ["Invoice: Add packages and weights", "Handles 240 cartons, 1,920 kg net, 2,088 kg gross; hinges 100 cartons, 2,640 kg net, 2,790 kg gross"],
      ["Invoice: shipping marks", S10.marks],
      ["Saudi import declaration: where, office, entitlement number", `Saudi Arabia, Dammam port customs, ${S10.entry.entitlement}; the duty was paid there`],
      ["Container number", `${S10.container} (its check digit holds)`],
      ["Tawfiq & co: Confirm the balance arrived", `${day(S10.dates.balance)} (after 06)`],
      ["Shipping agent for the delivery order", AGENT.name],
    ] },
    { heading: "Who uploads which file", rows: [
      ["Tawfiq & co", "01 proforma, 03 invoice, 04 Saudi import declaration, 05 → 05 corrected bill of lading"],
      ["Vas & co", "02 deposit and 06 balance transfer confirmations (MT103)"],
      [AGENT.name, "07 delivery order (or Vas & co uploads it)"],
    ] },
    { heading: "What Sila should catch", rows: [
      ["05 bill of lading v1", "Weights and packages agree: 330 cartons on the bill of lading against 340 on the invoice"],
      ["04 Saudi import declaration", "Asked of Tawfiq & co from the start: made in China, leaving from Saudi Arabia. The duty was paid at Dammam, so the declaration sheet shows no duty: paid at the first point of entry"],
      ["Certificate of origin, packing list", "Never asked: the invoice gives each line's origin, packages and weights, and the shipping marks (Customs Instruction 43/2024)"],
    ] },
  ],
};
const SELECT11 = {
  title: "11. Door hardware by road, open account",
  sub: `Tawfiq & co sells to Vas & co, DAP Pogranichny border, USD ${num(S11.total)}, paid 30 days after the consignment note. The invoice gives no origin, packages, weights or marks, so Sila asks for the certificate of origin and the packing list after it.`,
  sections: [
    { heading: "New shipment, as Vas & co", rows: [
      ["Supplier", "Who is your supplier?", "Tawfiq & co"],
      ["Supplier", "Goods made in", "China (Tawfiq & co resells them from Riyadh)"],
      ["Supplier", "Where do the goods ship from?", "Saudi Arabia"],
      ["Supplier", "Local market or free zone", "Local market (Tawfiq & co's stock, imported at Dammam)"],
      ...goodsRows(S11),
      ["Deal", "How do the goods travel?", "Land"],
      ["Deal", "Delivery terms", "DAP (The supplier books the transport)"],
      ["Deal", "How do you pay Tawfiq & co?", "Open account"],
      ["Deal", "Which transport document?", "Road consignment note (CMR)"],
      ["Transport", "Arriving at", "Pogranichny border"],
      ["Broker", "Who arranges the customs clearance?", "Vas imports"],
      ["Broker", "When documents come in", "Send them on automatically"],
    ] },
    { heading: "When Sila asks later", rows: [
      ["Proforma: number, date, the lines, currency, delivery terms", `PI-FWZ-26-0432, ${day(S11.dates.pi)}, as printed`],
      ["Invoice: the seller's bank, SWIFT code, account", `Najd Commercial Bank, NJCBSARI, ${SUPPLIER.bank.account}`],
      ["Invoice: each line's origin", "Leave empty"],
      ["Invoice: Add packages and weights", "Don't add them"],
      ["Invoice: shipping marks", "Leave empty"],
      ["Consignment note", `${S11.cmr}, ${S11.truck}`],
      ["Saudi import declaration: entitlement number", S11.entry.entitlement],
    ] },
    { heading: "Who uploads which file", rows: [
      ["Tawfiq & co", "01 proforma, 02 invoice, 03 packing list, 04 → 04 corrected certificate of origin, 05 consignment note, 06 Saudi import declaration"],
    ] },
    { heading: "What Sila should catch", rows: [
      ["02 invoice", "Also needed: Packing list; the invoice doesn't give each line's packages and gross and net weight. Also needed: Certificate of origin; the invoice doesn't give each line's origin (Customs Instruction 43/2024). Both asked of Tawfiq & co after the invoice, never with the proforma"],
      ["04 certificate of origin v1", "Origin agrees and is certified: China on the file, Saudi Arabia on the certificate of origin"],
    ] },
  ],
};

const README = `# Sila manual run: packs 10 and 11

Site: https://sila-trading.com. These use your own companies:
- importer Vas & co (CR 007, import licence 007007)
- supplier Tawfiq & co (Riyadh)
- broker Vas imports
- your Sila Test Bank seat
- your customs seat

None of the numbers repeat earlier packs or your friend's pack (1 to 3). Each folder has \`00 What to select\`: the answers for the new shipment, what Sila asks later, who uploads which file, and what Sila should catch.

## The supplier

Tawfiq & co, Al Sulay Industrial Area, Street 112, Riyadh, Saudi Arabia. Contact Tawfiq Al-Otaibi, General manager. Bank: Najd Commercial Bank, SWIFT NJCBSARI, IBAN ${SUPPLIER.bank.account}.

It resells door hardware made in China from its stock in Saudi Arabia, so both shipments are of Chinese origin and leave from Saudi Arabia. The duty was paid when the goods entered Saudi Arabia at Dammam (the EAEU's first point of entry), so Russia doesn't charge it again, and no CT-1 certificate applies.

## 10. Door hardware by sea, paid in advance

- **Goods:** 9,600 door handles (8302419000) and 12,000 door hinges (8302100000). USD ${num(S10.total)}, CFR Saint Petersburg.
- **Shipment:** ${num(S10.packages, 0)} cartons, ${num(S10.gross, 0)} kg.
- **Vessel:** ${S10.vessel} ${S10.voyage}, Dammam to Saint Petersburg.
- **Container and B/L:** container ${S10.container}. B/L ${S10.bl}, to Vas & co.
- **Opening the file:** by sea, post Saint Petersburg, made in China, shipped from Saudi Arabia, CFR, payment in advance, paper bill of lading.
- **Payment:** 30% deposit (USD ${num(DEPOSIT)}) with the order and the balance (USD ${num(BALANCE)}) against a copy of the bill of lading. There is one MT103 copy for each transfer.
- **Proforma:** number, date, lines, currency and delivery terms, and the seller's bank. Nothing else: the HS code, origin, packages and weights are the invoice's, and the payment terms are the sale's own, as the document words them — Sila asks for no figure.
- **Invoice:** gives each line's origin, packages and weights, and the shipping marks: no certificate of origin and no packing list.
- **Saudi import declaration:** ${S10.entry.number}, entitlement number ${S10.entry.entitlement}, ${day(S10.entry.date)}: the duty paid at Dammam when the goods entered Saudi Arabia. Sila asks for it because the goods leave from Saudi Arabia but were made in China; no duty is charged again in Russia.
- **Defect:** the bill of lading counts 330 cartons; the invoice says 340. Sila's "Weights and packages agree" check fails. Send \`05 Bill of lading (corrected)\`.
- **Delivery order:** SMA-DO-26-8215 from Neva Maritime Agencies.

## 11. Door hardware by road, open account

- **Goods:** 4,800 door handles (8302419000) and 7,200 door hinges (8302100000). USD ${num(S11.total)}, DAP Pogranichny border.
- **Shipment:** ${num(S11.packages, 0)} cartons, ${num(S11.gross, 0)} kg.
- **Transport:** CMR ${S11.cmr} from Najd Overland Transport, Riyadh to Pogranichny. Expected 2 Nov 2026.
- **Opening the file:** by road, post Pogranichny border, made in China, shipped from Saudi Arabia, DAP, open account.
- **Proforma:** number, date, lines, currency and delivery terms only; on open account the seller's bank is asked on the invoice.
- **Invoice:** gives no origin, packages, weights or marks: Sila then asks for the certificate of origin and the packing list.
- **Defect:** the Riyadh Chamber's certificate states the origin as Saudi Arabia; the goods are of China. Sila's "Origin agrees and is certified" check fails. Send \`04 Certificate of origin (corrected)\`.
- **Other documents:** the packing list (asked after the invoice), consignment note, and the Saudi import declaration at the first point of entry: ${S11.entry.number}, entitlement number ${S11.entry.entitlement}, the duty paid at Dammam (Customs Instruction 104/2017).

All papers are invented. The container number and the IBAN carry valid check digits.
`;

// ------------------------------------------------------------------ the pack

const shipments = [
  { key: S10.key, select: SELECT10, docs: [
    ["01 Proforma invoice.pdf", proforma(S10, { number: P10, date: S10.dates.pi, validUntil: "2026-11-22",
      payment: "In advance by transfer: 30% with the order, the balance against a copy of the bill of lading", extra: [["Advance (30%)", `USD ${num(DEPOSIT)}`]] })],
    ["02 Transfer of the deposit (MT103).pdf", transfer(S10, { ref: "STB-OUT-26-56214", date: S10.dates.deposit, amount: DEPOSIT, what: `Proforma invoice ${P10}: advance payment, 30%` })],
    ["03 Commercial invoice.pdf", invoice(S10, { number: S10.invoiceNo, date: S10.dates.inv, payment: `30% paid in advance (USD ${num(DEPOSIT)}); the balance, USD ${num(BALANCE)}, against a copy of the bill of lading` }, false)],
    ["04 Saudi import declaration (first point of entry).pdf", entryDeclaration(S10)],
    ["05 Bill of lading (DEFECT - 330 cartons, the invoice says 340).pdf", billOfLading(S10, 330)],
    ["05 Bill of lading (corrected).pdf", billOfLading(S10)],
    ["06 Transfer of the balance (MT103).pdf", transfer(S10, { ref: "STB-OUT-26-56902", date: S10.dates.balance, amount: BALANCE, what: `Invoice ${S10.invoiceNo}: balance, 70%, against a copy of B/L ${S10.bl}` })],
    ["07 Delivery order (shipping agent).pdf", deliveryOrder(S10, { number: "SMA-DO-26-8215" })],
  ] },
  { key: S11.key, select: SELECT11, docs: [
    ["01 Proforma invoice.pdf", proforma(S11, { number: "PI-FWZ-26-0432", date: S11.dates.pi, validUntil: "2026-11-22", payment: OPEN })],
    ["02 Commercial invoice.pdf", invoice(S11, { number: S11.invoiceNo, date: S11.dates.inv, payment: OPEN }, true)],
    ["03 Packing list.pdf", C.packing(S11, { number: "FWZ-PL-26-1132", date: S11.dates.inv })],
    ["04 Certificate of origin (DEFECT - origin Saudi Arabia, not China).pdf", origin(S11, "RC-CO-26-121907", S11.dates.inv, "Saudi Arabia")],
    ["04 Certificate of origin (corrected).pdf", origin(S11, "RC-CO-26-121944", "2026-10-31", "China")],
    ["05 Consignment note (CMR).pdf", consignmentNote(S11)],
    ["06 Saudi import declaration (first point of entry).pdf", entryDeclaration(S11)],
  ] },
];
writePack({ out: OUT, readme: README, shipments }).then((zip) => console.log(zip)).catch((e) => { console.error(e.message ?? e); process.exit(1); });
