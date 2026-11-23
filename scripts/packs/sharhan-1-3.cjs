// Sharhan's first three shipments on Sila (Test), in English, for someone new to the platform: every party is one of his
// own seats on the one sign-in (Sharhan / his password), so each step says which company to open before what to press.
// Sharhan Industrial Co., Ltd. (Ningbo) sells to Sharhan General Trading Co. W.L.L., cleared by Sharhan Customs Clearance
// Co. W.L.L.; Sharhan Shipping Line carries by sea to Saint Petersburg and Sharhan Shipping Agency gives the delivery order;
// pack 3 goes through his Sila Test Bank. Three simple shipments, each one step further:
//  1, plastic food containers, pay later (open account), a sea waybill: nothing to catch, the whole road once;
//  2, stainless steel cookware, paid in advance: the invoice's line 2 says 16,300 where 2,000 × 6.80 is 13,600 (the
//     digits swapped); Sila catches it and the supplier sends the corrected invoice;
//  3, cotton towels, documents against payment through his Sila Test Bank, a paper bill of lading.
// Everything is made up. The pack's layout is kit.cjs's (README.md in this folder). TWIN=k1 prints the same pack on the
// twin companies run K used to walk every step on Test first (names "Qurain … k1").
//   node scripts/packs/sharhan-1-3.cjs <out dir>   (writes <out dir> and <out dir>.zip)
const path = require("path");
const { C, num, container, sum, party, writePack } = require("./kit.cjs");

// ------------------------------------------------------------------ the parties (his seats on Test)

// CAST picks whose seats the pack is printed for: "sharhan" (default), "test" (the owner's Test sign-in), or "k1" (the
// twin companies run K used to walk every step on Test first; TWIN=k1 still works). The address a cast's mail comes to
// is never in the repository: PACK_EMAIL gives it (Sharhan's takes a tag per seat; the Test one's alias takes none).
const CAST = process.env.CAST || (process.env.TWIN === "k1" ? "k1" : "sharhan");
const CASTS = {
  sharhan: { sign: { user: "Sharhan", password: "1234" }, who: "Sharhan", sup: "Sharhan Industrial Co., Ltd.", imp: "Sharhan General Trading Co. W.L.L.", cr: "CR 731522", lic: "IL-2026-731522",
    brk: "Sharhan Customs Clearance Co. W.L.L.", line: "Sharhan Shipping Line", agent: "Sharhan Shipping Agency", brand: "SHARHAN", code: "HMDL", box: "HMDU", tag: true },
  test: { sign: { user: "Test", password: "Test" }, who: "Test", sup: "Test Industrial Co., Ltd.", imp: "Test General Trading Co. W.L.L.", cr: "CR 731655", lic: "IL-2026-731655",
    brk: "Test Customs Clearance Co. W.L.L.", line: "Test Shipping Line", agent: "Test Shipping Agency", brand: "TEST", code: "TSTL", box: "TSTU", tag: false },
  k1: { sign: { user: "k1run", password: "(run K's)" }, who: "Karim", sup: "Qurain Industrial Co., Ltd. k1", imp: "Qurain General Trading Co. W.L.L. k1", cr: "CR 731933", lic: "IL-2026-731933",
    brk: "Qurain Customs Clearance Co. W.L.L. k1", line: "Qurain Shipping Line k1", agent: "Qurain Shipping Agency k1", brand: "QURAIN", code: "HMDL", box: "HMDU", tag: true, email: "team+k1@sila.example" },
};
const K = CASTS[CAST];
if (!K) throw new Error(`CAST is one of ${Object.keys(CASTS).join(", ")}`);
const EMAIL = K.email ?? process.env.PACK_EMAIL;
if (!EMAIL && require.main === module) throw new Error("PACK_EMAIL: the address the cast's seats get their mail at");
const SITE = "https://test.sila.example";
const SIGN_IN = K.sign;
const SUPPLIER = {
  name: K.sup, email: "export@industrial.example", country: "CN",
  contact: "Li Wei", role: "Sales manager", color: "#7a3b12", addr: ["No. 88 Jiangnan Road, Beilun District", "Ningbo, Zhejiang 315800, China"], reg: "USCC 91330206MA2H7K3X1Q",
  bank: { name: "Ningbo Harbour Commercial Bank, Beilun Branch", bic: "NHCBCNBN", account: "3301 0400 2117 5508 912" },
};
const IMPORTER = { name: K.imp, addr: ["Moscow, Block 3, Street 12, Building 7", "Russia"], cr: K.cr, licence: K.lic };
const BROKER = K.brk;
const LINE = { name: K.line, addr: ["Saint Petersburg, Gate 1", "Russia"], color: "#12436b", mark: K.brand.slice(0, 1) + "L" };
const AGENT = { name: K.agent, addr: ["Saint Petersburg, Gate 3", "Russia"], color: "#0f5c4c" };
const BANK = { name: "Sila Test Bank", addr: ["Trade Finance Department", "Moscow, Russia"], color: "#1d3557", bic: "SILTKWKW" };
// the address a seat's mail comes to: the cast's own, with the seat's tag where its mailbox takes one
const MAIL = (tag) => (EMAIL && K.tag ? EMAIL.replace("@", `${CAST === "k1" ? "-" : "+"}${tag}@`) : EMAIL ?? "");

// ------------------------------------------------------------------ the shipments

const ship = (f) => ({ supplier: SUPPLIER, importer: IMPORTER, pol: "Ningbo, China (CNNGB)", pod: "Big Port of Saint Petersburg, Russia (RULED)", place: "Ningbo", currency: "USD", carrier: LINE, ...f });
const S1 = ship({
  key: "1-food-containers-sea-pay-later", title: "1. Plastic food containers by sea, pay later (the easiest)", goods: "Plastic food containers",
  incoterm: "CFR Saint Petersburg", vessel: `${K.brand} PEARL`, voyage: "2611W", container: container(K.box, "261101"), seal: "HL2611041", bl: `${K.code}26NGB00101`,
  invoiceNo: "HIC-INV-26-0101", proformaNo: "HIC-PI-26-0101", marks: `${K.brand} / RUSSIA / HIC-0101 / 1-400`,
  lines: [{ desc: "Plastic food storage containers, set of 5", hs: "3924100000", unit: "sets", qty: 4000, price: 3.2, origin: "CN", packages: 400, net: 3200, gross: 3600 }],
  dates: { pi: "2026-11-03", inv: "2026-11-07", bl: "2026-11-08", eta: "2026-11-28" }, doNo: "HSA-DO-26-0101",
});
const S2 = ship({
  key: "2-cookware-sea-paid-in-advance", title: "2. Stainless steel cookware by sea, paid in advance (one mistake to catch)", goods: "Stainless steel cookware",
  incoterm: "CFR Saint Petersburg", vessel: `${K.brand} PEARL`, voyage: "2612W", container: container(K.box, "261202"), seal: "HL2612077", bl: `${K.code}26NGB00102`,
  invoiceNo: "HIC-INV-26-0102", proformaNo: "HIC-PI-26-0102", marks: `${K.brand} / RUSSIA / HIC-0102 / 1-320`,
  lines: [
    { desc: "Stainless steel cooking pot set, 6 pieces", hs: "7323930000", unit: "sets", qty: 1200, price: 14.5, origin: "CN", packages: 200, net: 4800, gross: 5300 },
    { desc: "Stainless steel frying pan, 28 cm", hs: "7323930000", unit: "pcs", qty: 2000, price: 6.8, origin: "CN", packages: 120, net: 2600, gross: 2900 },
  ],
  // the mistake: line 2's amount with its digits swapped (13,600 printed as 16,300), the total as it should be
  badAmount: 16300,
  transfer: { ref: "STB-OUT-26-0102", date: "2026-11-05" },
  dates: { pi: "2026-11-02", inv: "2026-11-07", bl: "2026-11-08", eta: "2026-11-28" }, doNo: "HSA-DO-26-0102",
});
const S3 = ship({
  key: "3-towels-sea-through-your-bank", title: "3. Cotton towels by sea, documents against payment through your bank", goods: "Cotton towels",
  incoterm: "CFR Saint Petersburg", vessel: `${K.brand} PEARL`, voyage: "2613W", container: container(K.box, "261303"), seal: "HL2613102", bl: `${K.code}26NGB00103`,
  invoiceNo: "HIC-INV-26-0103", proformaNo: "HIC-PI-26-0103", marks: `${K.brand} / RUSSIA / HIC-0103 / 1-500`,
  lines: [
    { desc: "Cotton bath towels, 70 x 140 cm", hs: "6302600000", unit: "pcs", qty: 6000, price: 3.9, origin: "CN", packages: 300, net: 3900, gross: 4200 },
    { desc: "Cotton hand towels, 40 x 70 cm", hs: "6302600000", unit: "pcs", qty: 8000, price: 1.45, origin: "CN", packages: 200, net: 1680, gross: 1850 },
  ],
  collection: { ref: "STB-IC-26-0103" },
  dates: { pi: "2026-11-01", inv: "2026-11-06", bl: "2026-11-07", eta: "2026-11-27" }, doNo: "HSA-DO-26-0103",
});
for (const s of [S1, S2, S3]) { s.total = C.total(s.lines); s.packages = sum(s.lines, "packages"); s.net = sum(s.lines, "net"); s.gross = sum(s.lines, "gross"); }
const OPEN = "Open account: by bank transfer within 60 days of the bill of lading date";
const ADVANCE = "In advance by bank transfer: 100% before shipment";
const DP = "Documents against payment (D/P) through the banks, under URC 522";

// ------------------------------------------------------------------ documents

const day = (d) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
const seller = () => ({ name: SUPPLIER.name, lines: [...SUPPLIER.addr, `${SUPPLIER.email} · ${SUPPLIER.reg}`], color: SUPPLIER.color });
const bankLines = [SUPPLIER.bank.name, `SWIFT ${SUPPLIER.bank.bic}`, `Account ${SUPPLIER.bank.account}`];
function proforma(f, payment) {
  return {
    issuer: seller(), title: "Proforma invoice", meta: [["Proforma no.", f.proformaNo], ["Date", day(f.dates.pi)], ["Terms", f.incoterm], ["Valid until", day("2026-12-31")]],
    meta2: [["Payment", payment], ["Shipped from", f.pol], ["Destination", f.pod]],
    parties: [{ label: "Seller / exporter", lines: party(SUPPLIER) }, { label: "Buyer", lines: party(IMPORTER) }, { label: "Bank details", lines: bankLines }],
    table: { cols: [["Description", "l"], ["HS code", "l"], ["Quantity", "r"], ["Unit", "l"], [`Unit price (${f.currency})`, "r"], [`Amount (${f.currency})`, "r"]],
      rows: f.lines.map((l) => [l.desc, l.hs, num(l.qty, 0), l.unit, num(l.price), num(l.qty * l.price)]), foot: [{ text: `Total ${f.incoterm}`, span: 5 }, num(f.total)] },
    cert: "This proforma invoice is our offer for the goods below. The commercial invoice follows on shipment.",
    signer: { name: SUPPLIER.contact, role: SUPPLIER.role }, stamp: { text: `${SUPPLIER.name.toUpperCase()} · OFFER` }, place: f.place, date: f.dates.pi,
  };
}
/** The commercial invoice, each line with its origin, packages and weights, and the marks (Customs Instruction 43/2024);
 * `amounts` overrides a line's printed amount (the planted mistake). */
function invoice(f, payment, { amounts = {} } = {}) {
  return {
    issuer: seller(), title: "Commercial invoice", meta: [["Invoice no.", f.invoiceNo], ["Date", day(f.dates.inv)], ["Terms", f.incoterm], ["Currency", f.currency]],
    meta2: [["Payment", payment], ["Shipped from", f.pol], ["Destination", f.pod], ["Shipping marks", f.marks]],
    parties: [{ label: "Seller / exporter", lines: party(SUPPLIER) }, { label: "Buyer / consignee", lines: [...party(IMPORTER), `${IMPORTER.cr} · Import licence ${IMPORTER.licence}`] }, { label: "Bank details", lines: bankLines }],
    table: { cols: [["Description", "l"], ["HS code", "l"], ["Origin", "l"], ["Quantity", "r"], [`Unit price (${f.currency})`, "r"], [`Amount (${f.currency})`, "r"], ["Packages", "r"], ["Net kg", "r"], ["Gross kg", "r"]],
      rows: f.lines.map((l, i) => [l.desc, l.hs, "China", `${num(l.qty, 0)} ${l.unit}`, num(l.price), num(amounts[i] ?? l.qty * l.price), `${num(l.packages, 0)} cartons`, num(l.net, 0), num(l.gross, 0)]),
      foot: [{ text: `Total ${f.incoterm}`, span: 5 }, num(f.total), `${num(f.packages, 0)} cartons`, num(f.net, 0), num(f.gross, 0)] },
    cert: "We certify that this invoice is true and correct, that the goods are of the origin shown on each line, and that the prices are the actual prices agreed with the buyer.",
    signer: { name: SUPPLIER.contact, role: SUPPLIER.role }, stamp: { text: `${SUPPLIER.name.toUpperCase()} · AUTHORISED SIGNATORY` }, place: f.place, date: f.dates.inv,
  };
}
/** The line's transport document: a sea waybill (nothing to surrender) or a paper bill of lading to the shipper's order. */
function transport(f, { waybill }) {
  return {
    issuer: { name: LINE.name, lines: LINE.addr, color: LINE.color, mark: LINE.mark },
    title: waybill ? "Sea waybill" : "Bill of lading", subtitle: waybill ? "Non-negotiable · port to port" : "Port to port shipment · ORIGINAL",
    meta: [[waybill ? "Sea waybill no." : "B/L no.", f.bl], ["Shipped on board", day(f.dates.bl)], ["Freight", "Prepaid"], ["Expected at Saint Petersburg", day(f.dates.eta)]],
    meta2: [["Vessel / voyage", `${f.vessel} ${f.voyage}`], ["Port of loading", f.pol], ["Port of discharge", f.pod], ...(waybill ? [] : [["Originals issued", "3 (three)"]])],
    parties: [{ label: "Shipper", lines: party(SUPPLIER) }, { label: "Consignee", lines: waybill ? party(IMPORTER) : ["To the order of the shipper"] }, { label: "Notify party", lines: party(IMPORTER) }],
    table: { cols: [["Container / seal", "l"], ["Marks", "l"], ["Packages", "r"], ["Description of goods", "l"], ["Gross kg", "r"]],
      rows: [[`${f.container} / ${f.seal}`, f.marks, `${num(f.packages, 0)} cartons`, `1 x 40' said to contain: ${f.goods}`, num(f.gross, 0)]] },
    cert: waybill ? "Shipped on board in apparent good order and condition. Delivery to the consignee named above on proof of identity: no original needs to be surrendered."
      : "Shipped on board in apparent good order and condition. One original bill of lading, duly endorsed, must be surrendered in exchange for the goods or a delivery order.",
    signer: { name: "Documentation desk", role: `As agent for the carrier, ${LINE.name}` }, stamp: { text: `${LINE.name.toUpperCase()} · SHIPPED ON BOARD`, color: LINE.color }, place: "Ningbo", date: f.dates.bl,
  };
}
function deliveryOrder(f) {
  return {
    issuer: { name: AGENT.name, lines: AGENT.addr, color: AGENT.color },
    title: "Delivery order", titleAr: "إذن تسليم", meta: [["Delivery order no.", f.doNo], ["Bill of lading", f.bl], ["Vessel / voyage", `${f.vessel} ${f.voyage}`], ["Container", f.container]],
    parties: [{ label: "Deliver to", lines: party(IMPORTER) }, { label: "Container / seal", lines: [f.container, `Seal ${f.seal}`] }],
    table: { cols: [["Marks", "l"], ["Packages", "r"], ["Description", "l"], ["Gross kg", "r"]], rows: [[f.marks, num(f.packages, 0), f.goods, num(f.gross, 0)]] },
    cert: "Please deliver the goods above to the party named, against customs release. Freight and local charges settled.",
    signer: { name: "Operations desk", role: AGENT.name }, stamp: { text: `${AGENT.name.toUpperCase()} · RELEASED`, color: AGENT.color }, place: "Russia",
  };
}
/** The collecting bank's request for payment to the importer (URC 522 art. 5: presentation), with the documents held. */
function payRequest(f) {
  return {
    issuer: { name: BANK.name, lines: BANK.addr, color: BANK.color, mark: "SB" },
    title: "Request for payment", subtitle: "Documentary collection, documents against payment (URC 522)",
    meta: [["Our reference", f.collection.ref], ["Date", day(f.dates.bl)], ["Amount", `USD ${num(f.total)}`], ["Terms", "D/P at sight"]],
    parties: [{ label: "Drawee", lines: party(IMPORTER) }, { label: "Drawer", lines: [SUPPLIER.name, ...SUPPLIER.addr] }, { label: "Collecting bank", lines: [BANK.name, `SWIFT ${BANK.bic}`] }],
    blocks: [{ heading: "Documents held for you", text: `Commercial invoice ${f.invoiceNo}; bill of lading ${f.bl}, full set of 3 originals. Released to you against payment of USD ${num(f.total)}.` }],
    cert: "We hold the documents above under the drawer's collection instruction and release them to you against payment.",
    signer: { name: "Trade finance", role: BANK.name }, stamp: { text: `${BANK.name.toUpperCase()} · COLLECTIONS`, color: BANK.color }, place: "Moscow", date: f.dates.bl,
  };
}
function transfer(f) {
  return {
    issuer: { name: BANK.name, lines: BANK.addr, color: BANK.color, mark: "SB" },
    title: "Customer credit transfer (MT103)", subtitle: "Copy for the ordering customer", meta: [["Reference", f.transfer.ref], ["Value date", day(f.transfer.date)], ["Amount", `USD ${num(f.total)}`], ["Charges", "OUR"]],
    parties: [{ label: "Ordering customer", lines: party(IMPORTER) }, { label: "Beneficiary's bank", lines: [SUPPLIER.bank.name, `SWIFT ${SUPPLIER.bank.bic}`] }, { label: "Beneficiary", lines: [SUPPLIER.name, `Account ${SUPPLIER.bank.account}`] }],
    blocks: [{ heading: "Remittance information", text: `Payment in advance, proforma invoice ${f.proformaNo}` }],
    cert: "We confirm that the transfer above was sent by SWIFT on the value date shown, debiting the ordering customer's account.",
    signer: { name: "Payments operations", role: BANK.name }, stamp: { text: `${BANK.name.toUpperCase()} · PAYMENTS`, color: BANK.color }, place: "Moscow", date: f.transfer.date,
  };
}

// ------------------------------------------------------------------ the select sheets (his step list first)

/** Open a seat: the sign-in's "Choose where to work" list, by its company */
const OPEN_AS = (who, what) => `Press "← Choose company" at the top left (or go to ${SITE}/workspaces/). Press Open beside "${who}"${what ? ` (${what})` : ""}.`;
const SHEETS = require("./sharhan-1-3-steps.cjs")({ SITE, SIGN_IN, SUPPLIER, IMPORTER, BROKER, LINE, AGENT, BANK, MAIL, OPEN_AS, S1, S2, S3, num, day });

const docs1 = [
  ["01 Proforma invoice.pdf", proforma(S1, OPEN)],
  ["02 Commercial invoice.pdf", invoice(S1, OPEN)],
  ["03 Sea waybill.pdf", transport(S1, { waybill: true })],
  ["04 Delivery order.pdf", deliveryOrder(S1)],
];
const docs2 = [
  ["01 Proforma invoice.pdf", proforma(S2, ADVANCE)],
  ["02 Bank transfer copy.pdf", transfer(S2)],
  ["03 Commercial invoice (DEFECT - line 2 amount).pdf", invoice(S2, ADVANCE, { amounts: { 1: S2.badAmount } })],
  ["03 Commercial invoice (corrected).pdf", invoice(S2, ADVANCE)],
  ["04 Sea waybill.pdf", transport(S2, { waybill: true })],
  ["05 Delivery order.pdf", deliveryOrder(S2)],
];
const docs3 = [
  ["01 Proforma invoice.pdf", proforma(S3, DP)],
  ["02 Commercial invoice.pdf", invoice(S3, DP)],
  ["03 Bill of lading.pdf", transport(S3, { waybill: false })],
  ["04 Bank's request for payment.pdf", payRequest(S3)],
  ["05 Delivery order.pdf", deliveryOrder(S3)],
];

const README = `# Sila on Test: your first three shipments

Site: ${SITE} · Sign in: **${SIGN_IN.user}** / **${SIGN_IN.password}**

One sign-in holds every company in these shipments: you play each part yourself. Before each step, the sheet says
which company to open ("← Choose company" at the top left, then Open beside it), then what to press. Start with shipment 1.

| Company on your sign-in | Its part |
|---|---|
| ${IMPORTER.name} | The importer: opens each shipment and pays |
| ${SUPPLIER.name} | The supplier in China: sends the invoices and the bill of lading |
| ${BROKER} | Your customs broker: prepares the customs declaration |
| ${LINE.name} | The shipping line that carries the container |
| ${AGENT.name} | The shipping agent at Saint Petersburg: gives the delivery order |
| Sila Test Bank | Your bank (shipment 3 only) |

Each shipment's folder holds "00 What to select.pdf" (the steps, in order) and the documents numbered in the order they
are sent. Upload a document from its own number: "02 Commercial invoice.pdf" at the step that says 02.

## ${S1.title}

${S1.goods} from Ningbo, ${num(S1.total)} USD, ${S1.incoterm}. You pay 60 days after shipping. The line issues a sea
waybill, so no paper originals travel. Documents: 01 proforma invoice, 02 commercial invoice, 03 sea waybill (the
supplier), 04 delivery order (the shipping agent). Nothing is wrong in this one: it shows the whole road once.

## ${S2.title}

${S2.goods} from Ningbo, ${num(S2.total)} USD, paid in advance by transfer (02 is your bank's copy). The first
commercial invoice has a mistake: line 2 says ${num(S2.badAmount)} where 2,000 × 6.80 is 13,600. Sila shows it on the
invoice's check; the supplier then sends "03 Commercial invoice (corrected)".

## ${S3.title}

${S3.goods} from Ningbo, ${num(S3.total)} USD. The supplier's documents go through the banks: your Sila Test Bank
holds them until you pay, then releases them to you. A paper bill of lading (its originals travel by courier). 04 is
the bank's request for payment, uploaded from the bank's seat.
`;

const SHIPMENTS = [
  { key: S1.key, select: SHEETS.s1, docs: docs1 },
  { key: S2.key, select: SHEETS.s2, docs: docs2 },
  { key: S3.key, select: SHEETS.s3, docs: docs3 },
];
if (require.main === module) {
  const out = path.resolve(process.argv[2] ?? "sharhan-1-3");
  writePack({ out, readme: README, shipments: SHIPMENTS }).then((zip) => console.log(`written ${out} and ${zip}`)).catch((e) => { console.error(e.message); process.exit(1); });
}
module.exports = { SUPPLIER, IMPORTER, BROKER, LINE, AGENT, S1, S2, S3, MAIL, SHEETS };
