// The owner's manual runs, packs 48 to 52, on the owner's own companies on the site as packs 12 to 16: Tawfiq & co
// (Riyadh) sells to Vas & co, cleared by Vas imports; the banks' part goes through the owner's Sila Test Bank seat. Two
// easy, one medium, two hard, over the exception runs E1 and E5 (manual runs, 17 and 18 November). Each planted defect is
// one a fixed rule in Sila checks, beside its corrected copy:
//  48 (easy) sunglasses and vacuum flasks by air from Shenzhen, open account: the invoice gives the flasks the code of
//     stainless household ware, not the vacuum flasks' code the file declares;
//  49 (easy) Saudi PVC pipes and hoses by road: the invoice gives each line's packages and weights, so no packing list is
//     asked; Tawfiq & co adds one anyway, 50 bundles over the consignment note;
//  50 Indian cotton towels and sheets by sea, documents against payment: the invoice says made in Pakistan, where the
//     file was opened as made in India;
//  51 ceramic tableware by sea under Sila Test Bank's credit: the invoice states another credit's number; the bank
//     refuses it, and Vas imports, which can't send a document the bank holds back, asks Vas & co for a correction of its
//     own (the import licence number on the invoice), which Vas & co adds to Tawfiq & co's correction for the bank;
//  52 suitcases and school bags by air under a credit whose latest day to ship falls before the flight: Vas & co asks for
//     an amendment, the bank declines the first with its reference, issues the second, Tawfiq & co accepts it.
// The facts are in vas-48-52-data.cjs, which the replay through Sila's rules reads too (server/test/packs-43-52.test.ts).
// Everything is made up. The pack's layout is kit.cjs's (README.md in this folder).
//   node scripts/packs/vas-48-52.cjs <out dir>   (writes <out dir> and <out dir>.zip)
const path = require("path");
const { num, party, day, writePack } = require("./kit.cjs");
const V = require("./vas-12-16.cjs");
const D = require("./vas-48-52-data.cjs");
const { SUPPLIER, IMPORTER, BANK, SELLER_BANK, COUNTRY, OPEN, AIR_AGENT, SEA_AGENT, proforma, invoice, billOfLading, consignmentNote, deliveryOrder, gccOrigin, deal, linesRows } = V;
const { S48, S49, S50, S51, S52 } = D;
// the countries these packs name beyond packs 12 to 16's
Object.assign(COUNTRY, { IN: "India", PK: "Pakistan" });
const usd = (v) => `USD ${num(v)}`;

// ------------------------------------------------------------------ the papers packs 12 to 16 didn't need

/** The invoice with line `i`'s tariff code as `hs` (a defect: a code other than the one the file declares). */
const invoiceCoded = (f, o, i, hs) => invoice({ ...f, lines: f.lines.map((l, j) => (j === i ? { ...l, hs } : l)) }, o);
/** The invoice with every line's origin as `origin` (a defect: another country than the goods were made in). */
const invoiceMadeIn = (f, o, origin) => invoice({ ...f, lines: f.lines.map((l) => ({ ...l, origin })) }, o);
/** The invoice under a credit: the credit's number (`credit`) in its details; without `licence`, the buyer's import
 * licence number left off. */
function creditInvoice(f, o, { credit, licence = true }) {
  const b = invoice(f, o);
  return { ...b, meta2: [...b.meta2, ["Documentary credit", credit]],
    parties: licence ? b.parties : b.parties.map((p) => (p.label.startsWith("Buyer") ? { ...p, lines: party(f.importer) } : p)) };
}
/** The air waybill, its consignee `consignee` (the importer, or the issuing bank under a credit). */
function airWaybill(f, { consignee, from }) {
  const c = f.carrier;
  return {
    issuer: { name: c.name, lines: c.addr, color: c.color, mark: c.mark },
    title: "Air waybill", subtitle: "Not negotiable · original 3, for the shipper", meta: [["Air waybill no.", f.awb], ["Flight / date", `${f.flight} / ${f.dates.awb}`], ["Airport of departure", f.pol], ["Airport of destination", f.pod]],
    parties: [{ label: "Shipper", lines: party(f.supplier) }, { label: "Consignee", lines: consignee ?? party(f.importer) }, { label: "Notify", lines: party(f.importer) }],
    table: { cols: [["Pieces", "r"], ["Gross kg", "r"], ["Chargeable kg", "r"], ["Nature and quantity of goods", "l"]],
      rows: [[num(f.packages, 0), num(f.gross, 0), num(f.gross, 0), `${f.goods} · ${f.lines.map((l) => `${num(l.qty, 0)} ${l.unit} ${l.desc.split(",")[0].toLowerCase()}`).join("; ")} · marks ${f.marks}`]] },
    cert: "Freight prepaid. Goods accepted in apparent good order and condition for carriage subject to the conditions of contract on the reverse.",
    signer: { name: "Export acceptance", role: c.name }, stamp: { text: `${c.name.toUpperCase()} · ACCEPTED`, color: c.color }, place: from, date: f.dates.awb,
  };
}
/** A paper whose table counts the packages in cartons, counted instead as `unit` (pipes go in bundles). */
function packedAs(b, unit) {
  const say = (x) => (typeof x === "string" ? x.replace(/ cartons$/, ` ${unit}`) : x);
  return { ...b, table: { ...b.table, rows: b.table.rows.map((r) => r.map(say)), foot: b.table.foot.map(say) } };
}
/** The packing list, line 1's packages as `packages` (a defect: more than the consignment note's). */
function packingList(f, { packages } = {}) {
  const ls = f.lines.map((l, i) => (i === 0 && packages ? { ...l, packages } : l));
  const s = f.supplier, total = (k) => ls.reduce((a, l) => a + l[k], 0);
  return {
    issuer: { name: s.name, lines: [...s.addr, s.email], color: s.color },
    title: "Packing list", meta: [["Packing list no.", f.plNo], ["Date", f.dates.pl ?? f.dates.inv], ["Invoice", f.invoiceNo], ["Shipping marks", f.marks]],
    parties: [{ label: "Shipper", lines: party(s) }, { label: "Consignee", lines: party(f.importer) }],
    table: { cols: [["Description", "l"], ["Packages", "r"], ["Net kg", "r"], ["Gross kg", "r"]],
      rows: ls.map((l) => [l.desc, num(l.packages, 0), num(l.net, 0), num(l.gross, 0)]),
      foot: [{ text: "Total" }, num(total("packages"), 0), num(total("net"), 0), num(total("gross"), 0)] },
    signer: { name: s.contact, role: s.role }, stamp: { text: `${s.name.toUpperCase()} · PACKED AND CHECKED` }, place: f.place, date: f.dates.pl ?? f.dates.inv,
  };
}
const bankIssuer = { name: BANK.name, lines: [...BANK.addr, `SWIFT ${BANK.bic}`], color: BANK.color, mark: "SB" };
/** The credit as the issuing bank prints its MT700 (UCP 600): `calls` (46A), `to` (the transport document's consignee). */
function letterOfCredit(f, { calls, shipBy = f.credit.latest }) {
  const c = f.credit;
  const rows = [
    ["40A", "Form of credit", "Irrevocable"], ["20", "Credit number", c.number], ["31C", "Date of issue", f.dates.lc], ["40E", "Applicable rules", "UCP latest version"],
    ["31D", "Date and place of expiry", `${c.expiry}, Kuwait`], ["50", "Applicant", IMPORTER.name], ["59", "Beneficiary", SUPPLIER.name],
    ["32B", "Currency and amount", usd(f.total)], ["41A", "Available with", "Any bank, by payment"], ["43P", "Partial shipments", "Not allowed"], ["43T", "Transhipment", "Not allowed"],
    ["44E", f.awb ? "Airport of departure" : "Port of loading", f.pol], ["44F", f.awb ? "Airport of destination" : "Port of discharge", f.pod], ["44C", "Latest date of shipment", shipBy],
    ["45A", "Goods", `${f.goods}, ${f.incoterm}, as per proforma invoice ${f.proformaNo}`], ["46A", "Documents required", calls],
    ["48", "Period for presentation", `${c.days} days after the date of shipment, within the validity of the credit`], ["49", "Confirmation instructions", "Without"],
  ];
  return {
    issuer: bankIssuer, title: "Documentary credit", subtitle: "MT700 · issue of a documentary credit",
    meta: [["Credit number", c.number], ["Date of issue", f.dates.lc], ["Amount", usd(f.total)]],
    parties: [{ label: "Applicant", lines: party(IMPORTER) }, { label: "Beneficiary", lines: party(SUPPLIER) }, { label: "Advising bank", lines: [SELLER_BANK.name, ...SELLER_BANK.addr, `SWIFT ${SELLER_BANK.bic}`] }],
    table: { cols: [["Field", "l"], ["", "l"], ["", "l"]], rows },
    cert: "This credit is subject to the Uniform Customs and Practice for Documentary Credits (UCP 600). We undertake to honour a complying presentation made under its terms.",
    signer: { name: "Documentary credits", role: BANK.name }, stamp: { text: `${BANK.name.toUpperCase()} · DOCUMENTARY CREDITS`, color: BANK.color }, place: "Kuwait City", date: f.dates.lc,
  };
}
/** The issuing bank's amendment to its credit, as it prints its MT707 (UCP 600 Art. 10). */
function creditAmendment(f) {
  const c = f.credit;
  return {
    issuer: bankIssuer, title: "Amendment to a documentary credit", subtitle: "MT707",
    meta: [["Credit number", c.number], ["Amendment number", c.amendment], ["Date of amendment", f.dates.amend]],
    parties: [{ label: "Applicant", lines: party(IMPORTER) }, { label: "Beneficiary", lines: party(SUPPLIER) }],
    table: { cols: [["Field", "l"], ["", "l"], ["", "l"]], rows: [
      ["20", "Credit number", c.number], ["26E", "Number of amendment", c.amendment], ["30", "Date of amendment", f.dates.amend], ["31C", "Date of issue of the credit", f.dates.lc],
      ["44C", "Latest date of shipment", `${c.amended} (was ${c.latest})`], ["31E", "Date of expiry", `${c.expiry}, unchanged`],
      ["79Z", "Narrative", "All other terms and conditions remain unchanged. Please advise the beneficiary and obtain its acceptance or rejection of this amendment."],
    ] },
    cert: "This amendment binds the beneficiary only once it accepts it (UCP 600, Art. 10); until then the credit stands on its original terms.",
    signer: { name: "Documentary credits", role: BANK.name }, stamp: { text: `${BANK.name.toUpperCase()} · DOCUMENTARY CREDITS`, color: BANK.color }, place: "Kuwait City", date: f.dates.amend,
  };
}
/** The collecting bank's request for payment to the drawee under documents against payment (URC 522). */
function requestForPayment(f) {
  return {
    issuer: bankIssuer, title: "Request for payment · documentary collection", subtitle: "Documents against payment (URC 522)",
    meta: [["Our reference", f.collection.request], ["Collection no.", f.collection.ref], ["Date", f.dates.advice], ["Amount", usd(f.total)]],
    parties: [{ label: "Drawee", lines: party(IMPORTER) }, { label: "Drawer", lines: party(SUPPLIER) }, { label: "Remitting bank", lines: [SELLER_BANK.name, `SWIFT ${SELLER_BANK.bic}`] }],
    table: { cols: [["Document", "l"], ["Number", "l"], ["Originals", "r"]], rows: [["Commercial invoice", f.invoiceNo, "3"], ["Bill of lading", f.bl, "3/3"]] },
    cert: "We hold the documents above for collection against payment. On payment of the amount shown we release them to you; we act under URC 522 and examine nothing beyond the documents received.",
    signer: { name: "Trade finance operations", role: BANK.name }, stamp: { text: `${BANK.name.toUpperCase()} · COLLECTIONS`, color: BANK.color }, place: "Kuwait City", date: f.dates.advice,
  };
}

// ------------------------------------------------------------------ the select sheets

const proformaRow = (f) => ["Proforma: number, date, the lines, currency, delivery terms", `${f.proformaNo}, ${day(f.dates.pi)}, as printed`];
const bankRow = ["Invoice: the seller's bank, SWIFT code, account", `${SUPPLIER.bank.name.split(",")[0]}, ${SUPPLIER.bank.bic}, ${SUPPLIER.bank.account}`];
const creditRow = ["Vas & co: Name your bank, then name it and ask for the credit", "Sila Test Bank"];
const creditMore = [["Deal", "Under Letter of credit (if it asks)", "A new letter of credit"], ["Deal", "Does your bank finance it?", "Not financed"]];
const arrivedRow = (n) => [`Before ${n}`, "The delivery order comes once the goods have arrived: on the file, Change dates, arrival today"];
const agentRow = ["Delivery order: Name the shipping agent", `${SEA_AGENT.name}, at an e-mail you receive (for example your address with +agent before the @); it uploads the delivery order from its link`];

const SELECT48 = {
  title: S48.title,
  sub: `Tawfiq & co sells Chinese sunglasses and vacuum flasks to Vas & co, CPT Kuwait International Airport, ${usd(S48.total)}, paid 30 days after the air waybill. The invoice first gives the flasks 7323.93 (stainless household ware), not the vacuum flasks' 9617.00 the file declares.`,
  sections: [
    { heading: "New shipment, as Vas & co", rows: deal(S48, { pay: "Open account", how: "Air", at: "Kuwait International Airport" }) },
    { heading: "When Sila asks later", rows: [
      proformaRow(S48), ...linesRows(S48),
      ["Invoice: the flasks' code", `v1 ${S48.badHs}; corrected ${S48.lines[1].hs}`],
      ["Invoice: shipping marks", S48.marks],
      ["Air waybill", `${S48.awb} (its check digit holds), ${S48.carrier.name}, flight ${S48.flight}, ${day(S48.dates.awb)}, ${num(S48.packages, 0)} pieces, ${num(S48.gross, 0)} kg; consignee Vas & co; from Shenzhen (CNSZX)`],
      ["Vas & co: delivery order", `After arrival: ${AIR_AGENT.name}, KACS-DO-26-31448`],
    ] },
    { heading: "Who uploads which file", rows: [
      ["Tawfiq & co", "01 proforma, 02 → 02 corrected invoice, 03 air waybill"],
      ["Vas & co", "04 delivery order (or Vas imports)"],
    ] },
    { heading: "What Sila should catch", rows: [
      ["02 invoice v1", `Documents match what the file declares: the vacuum flask, HS ${S48.lines[1].hs.slice(0, 6)} on the file, ${S48.badHs.slice(0, 6)} on the commercial invoice. Flagged to Vas & co and Vas imports; it doesn't send the invoice back on its own`],
      ["02 invoice corrected", "Documents match what the file declares: passes"],
      ["Packing list, certificate of origin", "Never asked: the invoice gives each line's origin, packages and weights, and certifies the origin (Customs Instruction 43/2024)"],
    ] },
  ],
};

const SELECT49 = {
  title: S49.title,
  sub: `Tawfiq & co sells Saudi-made PVC pipes and hoses to Vas & co, DAP Nuwaiseeb border, ${usd(S49.total)}, paid 30 days after the consignment note. Duty-free on a GCC certificate of origin. The invoice gives each line's packages and weights, so Sila asks no packing list; Tawfiq & co adds one anyway with Add a document, 50 bundles over the consignment note.`,
  sections: [
    { heading: "New shipment, as Vas & co", rows: deal(S49, { pay: "Open account", how: "Land", doc: "Road consignment note (CMR)", at: "Nuwaiseeb border" }) },
    { heading: "When Sila asks later", rows: [
      proformaRow(S49), ...linesRows(S49),
      ["Invoice: shipping marks", S49.marks],
      ["GCC certificate of origin", `${S49.coo.number}, ${day(S49.coo.date)}, Ministry of Industry and Mineral Resources; producer ${S49.producer.name}`],
      ["Road consignment note (CMR)", `${S49.cmr}, truck 7745, loaded ${day(S49.dates.cmr)}, at the border ${day(S49.dates.eta)}; ${num(S49.packages, 0)} bundles, ${num(S49.gross, 0)} kg; consignee Vas & co`],
      ["Tawfiq & co: Add a document", `Packing list ${S49.plNo}, not asked; v1 line 1 ${num(S49.badPackages, 0)} bundles (${num(S49.packages + S49.badPackages - S49.lines[0].packages, 0)} in all); corrected ${num(S49.lines[0].packages, 0)} (${num(S49.packages, 0)} in all)`],
    ] },
    { heading: "Who uploads which file", rows: [
      ["Tawfiq & co", "01 proforma, 02 invoice, 03 GCC certificate of origin, 04 consignment note, then 05 → 05 corrected packing list with Add a document"],
    ] },
    { heading: "What Sila should catch", rows: [
      ["Invoice", "No packing list asked: the invoice gives each line's packages and weights"],
      ["05 packing list v1", `Documents added beyond the checklist agree: the packing list states ${num(S49.packages + S49.badPackages - S49.lines[0].packages, 0)} packages, the commercial invoice and the consignment note ${num(S49.packages, 0)}: 50 more. Flagged only; nothing is held or sent back`],
      ["05 packing list corrected", "They agree with the file's own documents"],
      ["Duty", "GCC origin: duty-free on its certificate"],
    ] },
  ],
};

const SELECT50 = {
  title: S50.title,
  sub: `Tawfiq & co sells Indian cotton towels and bed sheets to Vas & co, CFR Shuwaikh Port, ${usd(S50.total)}, documents against payment through Sila Test Bank (URC 522). The file is opened as made in India; the invoice first says Pakistan.`,
  sections: [
    { heading: "New shipment, as Vas & co", rows: deal(S50, { pay: "Documentary collection, then Documents against payment (D/P)", how: "Sea", doc: "Paper bill of lading", at: "Shuwaikh Port" }) },
    { heading: "When Sila asks later", rows: [
      proformaRow(S50),
      ["Vas & co: Your bank", "Sila Test Bank"],
      ["Sila Test Bank: Handle the collection", "Yes"],
      ["Tawfiq & co: Give the instruction (collection)", `IBAN ${SUPPLIER.bank.account}, ${SUPPLIER.bank.name}`],
      ...linesRows(S50),
      ["Invoice: origin", "v1 Pakistan on every line; corrected India. The invoice states and certifies the origin, so no certificate is asked"],
      ["Invoice: shipping marks", S50.marks],
      ["Bill of lading", `${S50.bl}, ${S50.carrier.name}, ${S50.vessel} ${S50.voyage}, container ${S50.container}, shipped ${day(S50.dates.bl)}; consignee Sila Test Bank (name it as your bank first); arriving ${day(S50.dates.eta)}`],
      ["Sila Test Bank: Record them received", `Collection number ${S50.collection.ref}`],
      ["Sila Test Bank: Upload the request", `${S50.collection.request}, ${usd(S50.total)}`],
      ["Vas & co: Mark it paid", "Confirm; the bank then releases the documents"],
      agentRow, arrivedRow("05"),
    ] },
    { heading: "Who uploads which file", rows: [
      ["Tawfiq & co", "01 proforma, 02 → 02 corrected invoice, 03 bill of lading"],
      ["Sila Test Bank", "04 request for payment"],
      ["Shuwaikh Maritime Agencies", "05 delivery order (from its link), against an original bill"],
    ] },
    { heading: "What Sila should catch", rows: [
      ["02 invoice v1", "Origin agrees: Pakistan on the invoice, India when the file was opened. Flagged, never sent back: Tawfiq & co corrects the invoice, or Vas & co corrects the file's origin"],
      ["02 invoice corrected", "Origin agrees: passes"],
      ["The bank", "A collection: the bank receives and presents the documents, and examines nothing in Sila"],
    ] },
  ],
};

const SELECT51 = {
  title: S51.title,
  sub: `Tawfiq & co sells Saudi-made ceramic tableware to Vas & co, CFR Shuwaikh Port, ${usd(S51.total)}, under Sila Test Bank's credit ${S51.credit.number}. Documents go on to Vas imports as they come in. The invoice first states another credit's number; the bank refuses it. Vas imports can't send back a document presented to the bank: it asks Vas & co for a correction of its own, and Vas & co adds it to Tawfiq & co's correction for the bank.`,
  sections: [
    { heading: "New shipment, as Vas & co", rows: deal(S51, { pay: "Letter of credit", how: "Sea", doc: "Paper bill of lading", more: creditMore, at: "Shuwaikh Port" }) },
    { heading: "When Sila asks later", rows: [
      ["Vas imports", "Accepts the shipment first, so the documents reach it as they come in"],
      proformaRow(S51), bankRow, creditRow,
      ["Sila Test Bank (from its link): issue the credit", `Uploads 02 the letter of credit: ${S51.credit.number}, ${usd(S51.total)}, latest shipment ${day(S51.credit.latest)}, expiry ${day(S51.credit.expiry)}, presentation within ${S51.credit.days} days, bill of lading to the issuing bank's order; documents: invoice, packing list, bill of lading, GCC certificate of origin`],
      ...linesRows(S51),
      ["Invoice: credit number", `v1 ${S51.badCredit}; corrected ${S51.credit.number}`],
      ["Invoice: the buyer's import licence", `v1 not shown; corrected ${IMPORTER.licence}`],
      ["Packing list", `${S51.plNo}, the lines as on the invoice`],
      ["GCC certificate of origin", `${S51.coo.number}, ${day(S51.coo.date)}, Ministry of Industry and Mineral Resources; producer ${S51.producer.name}`],
      ["Bill of lading", `${S51.bl}, ${S51.vessel} ${S51.voyage}, container ${S51.container}, shipped ${day(S51.dates.bl)}; to the order of Sila Test Bank; arriving ${day(S51.dates.eta)}`],
      ["Tawfiq & co: present to the bank", "Found by Sila's check: Credit number on the invoice. Sign and present as they are, and send the originals by courier"],
      ["Sila Test Bank: the examination", `Records the originals received, then They don't comply: refuse; reference ${S51.refusal.ref}; ${S51.refusal.text}; holding the documents pending further instructions from the presenter`],
      ["Vas imports: on the invoice row", `It doesn't see the bank's refusal and can't send the invoice back. Ask Vas & co for a correction: "${S51.broker.text}"`],
      ["Vas & co: Vas imports' request", "Ask Tawfiq & co for the correction: its point is added to the correction the bank asked"],
      ["Tawfiq & co: the correction", "Uploads 03 corrected invoice (the credit's number and the import licence) and presents again"],
      agentRow, arrivedRow("06"),
    ] },
    { heading: "Who uploads which file", rows: [
      ["Tawfiq & co", "01 proforma, 03 → 03 corrected invoice, 04 packing list, 05 GCC certificate of origin, 06 bill of lading"],
      ["Sila Test Bank", "02 letter of credit (from its link), then the refusal with its reference"],
      ["Shuwaikh Maritime Agencies", "07 delivery order (from its link), against an original bill"],
      ["Vas imports", "Asks Vas & co for its correction; prepares the declaration once the bank releases the documents"],
    ] },
    { heading: "What Sila should catch", rows: [
      ["03 invoice v1", `Credit number on the invoice (in the bank's check): the invoice states credit ${S51.badCredit}; this credit is ${S51.credit.number}`],
      ["03 invoice corrected", "Credit number on the invoice: passes"],
      ["Vas imports", "No Send back on a document presented to the bank: its request goes to Vas & co, and its screen says nothing of the bank"],
      ["The decision", "The refusal is the bank's: Sila records it with the bank's reference"],
    ] },
  ],
};

const SELECT52 = {
  title: S52.title,
  sub: `Tawfiq & co sells Chinese suitcases and school bags to Vas & co, CPT Kuwait International Airport, ${usd(S52.total)}, under Sila Test Bank's credit, the air waybill consigned to the bank. The credit's latest date for shipment is ${day(S52.credit.latest)}; the flight booked leaves ${day(S52.dates.awb)}. Vas & co asks for an amendment; the bank declines the first with its reference and issues the second; Tawfiq & co accepts it, and the goods fly in time.`,
  sections: [
    { heading: "New shipment, as Vas & co", rows: deal(S52, { pay: "Letter of credit", how: "Air", more: creditMore, at: "Kuwait International Airport" }) },
    { heading: "When Sila asks later", rows: [
      proformaRow(S52), bankRow, creditRow,
      ["Sila Test Bank (from its link): issue the credit", `Uploads 02 the letter of credit: ${S52.credit.number}, ${usd(S52.total)}, latest shipment ${day(S52.credit.latest)}, expiry ${day(S52.credit.expiry)}, presentation within ${S52.credit.days} days, air waybill consigned to the issuing bank; documents: invoice and air waybill`],
      ["Vas & co: on the credit's row", `Ask for an amendment: "${S52.amend.first}"`],
      ["Sila Test Bank: the first request", `Decline the amendment: reference ${S52.amend.declined.ref}; ${S52.amend.declined.reason}`],
      ["Vas & co: the second request", `Ask for an amendment: "${S52.amend.second}"`],
      ["Sila Test Bank: the amendment", `Uploads 03 the amendment no. ${S52.credit.amendment}: latest shipment ${day(S52.credit.amended)}, ${day(S52.dates.amend)}`],
      ["Tawfiq & co: the amendment", "Accept"],
      ...linesRows(S52),
      ["Invoice: credit number", S52.credit.number],
      ["Air waybill", `${S52.awb} (its check digit holds), ${S52.carrier.name}, flight ${S52.flight}, ${day(S52.dates.awb)}, ${num(S52.packages, 0)} pieces, ${num(S52.gross, 0)} kg; consignee Sila Test Bank; from Guangzhou (CNCAN)`],
      ["Tawfiq & co: present to the bank", "Sign and present"],
      ["Vas & co: delivery order", `After arrival, once the bank releases the goods: ${AIR_AGENT.name}, KACS-DO-26-31452`],
    ] },
    { heading: "Who uploads which file", rows: [
      ["Tawfiq & co", "01 proforma, 04 invoice, 05 air waybill"],
      ["Sila Test Bank", "02 letter of credit, then 03 its amendment (from its link)"],
      ["Vas & co", "06 delivery order (or Vas imports)"],
    ] },
    { heading: "What Sila should catch", rows: [
      ["The credit as issued", `Shipped in time (in the bank's check): the air waybill shows shipment on ${day(S52.dates.awb)}, the latest shipment date is ${day(S52.credit.latest)}. So ask for the amendment before the flight`],
      ["The first request", `The bank's decline is its own decision: Sila records it with its reference ${S52.amend.declined.ref}, and the credit stands as issued`],
      ["After the amendment is accepted", `Shipped in time: passes, the latest shipment date now ${day(S52.credit.amended)}`],
    ] },
  ],
};

// ------------------------------------------------------------------ the README

const SELECTS = [SELECT48, SELECT49, SELECT50, SELECT51, SELECT52];
const README = `# Sila manual run: packs 48 to 52

Site: https://test.sila.example (Test). These packs use your companies as packs 12 to 16 did:
- importer Vas & co
- supplier Tawfiq & co (Riyadh)
- broker Vas imports
- bank (50, 51, 52): Sila Test Bank, your bank seat, reached on its link
- shipping agent (50, 51): Shuwaikh Maritime Agencies, at an e-mail you receive

Each folder has \`00 What to select.pdf\`: the new shipment's answers, what Sila asks later, who uploads which file, and what Sila should catch. Start with 48; 48 and 49 are easy, and each pack after is harder.

Dates: Sila takes no document dated after tomorrow. The delivery order comes once the goods have arrived: before it, change the arrival to today on the file.

| Pack | Transport | Payment | What's new |
|---|---|---|---|
| 48 | Air, from China | Open account | A code on the invoice other than the file's |
| 49 | Road | Open account | A packing list nobody asked for, added and checked |
| 50 | Sea, paper bill | Documents against payment | The origin on the invoice against the file's |
| 51 | Sea, paper bill | Letter of credit | The bank's refusal, and the broker's request to you after presentation |
| 52 | Air | Letter of credit | An amendment declined, then issued and accepted |

${SELECTS.map((x) => `## ${x.title}\n\n${x.sub}\n\n- **What Sila should catch:** ${x.sections[3].rows.map((r) => `${r[0]}: ${r[1]}`).join("; ")}.\n`).join("\n")}
Every document is made up. Container numbers, air waybill numbers and IBANs carry valid check digits.

Checked: every shipment was replayed through Sila's rules with these answers and documents: each planted defect is caught by the check named, its corrected copy clears it, and nothing else fails. In 51, Vas imports can't send the invoice back once it is presented to the bank; its request reaches Vas & co, then Tawfiq & co.
`;

// ------------------------------------------------------------------ the pack

const open = (days, from) => OPEN(days, from);
const lc = (f) => `Irrevocable documentary credit ${f.credit.number} issued by Sila Test Bank, available by payment at sight (UCP 600)`;
const dp = "Documents against payment (D/P) through the banks, under URC 522";
const calls51 = `Signed commercial invoice stating this credit's number; packing list; full set of clean on board ocean bills of lading made out to the order of Sila Test Bank, notify Vas & co, freight prepaid; GCC certificate of origin`;
const calls52 = `Signed commercial invoice stating this credit's number; air waybill consigned to Sila Test Bank, notify Vas & co, freight prepaid`;
const toBank = [`To the order of ${BANK.name}`, ...BANK.addr];

const shipments = [
  { key: S48.key, select: SELECT48, docs: [
    ["01 Proforma invoice.pdf", proforma(S48, { number: S48.proformaNo, date: S48.dates.pi, payment: open(30, "air waybill"), validUntil: "2026-11-20" })],
    ["02 Commercial invoice (DEFECT - the flasks' code).pdf", invoiceCoded(S48, { number: S48.invoiceNo, date: S48.dates.inv, payment: open(30, "air waybill") }, 1, S48.badHs)],
    ["02 Commercial invoice (corrected).pdf", invoice(S48, { number: S48.invoiceNo, date: S48.dates.inv, payment: open(30, "air waybill") })],
    ["03 Air waybill.pdf", airWaybill(S48, { from: "Shenzhen" })],
    ["04 Delivery order.pdf", deliveryOrder(S48, { number: "KACS-DO-26-31448", agent: AIR_AGENT, date: S48.dates.do, ref: S48.awb })],
  ] },
  { key: S49.key, select: SELECT49, docs: [
    ["01 Proforma invoice.pdf", proforma(S49, { number: S49.proformaNo, date: S49.dates.pi, payment: open(30, "consignment note"), validUntil: "2026-11-21" })],
    ["02 Commercial invoice.pdf", packedAs(invoice(S49, { number: S49.invoiceNo, date: S49.dates.inv, payment: open(30, "consignment note") }), "bundles")],
    ["03 GCC certificate of origin.pdf", gccOrigin(S49, S49.coo.number, S49.coo.date, S49.producer)],
    ["04 Road consignment note (CMR).pdf", packedAs(consignmentNote(S49), "bundles")],
    ["05 Packing list (DEFECT - 50 bundles over).pdf", packingList(S49, { packages: S49.badPackages })],
    ["05 Packing list (corrected).pdf", packingList(S49)],
  ] },
  { key: S50.key, select: SELECT50, docs: [
    ["01 Proforma invoice.pdf", proforma(S50, { number: S50.proformaNo, date: S50.dates.pi, payment: dp, validUntil: "2026-11-05" })],
    ["02 Commercial invoice (DEFECT - made in Pakistan).pdf", invoiceMadeIn(S50, { number: S50.invoiceNo, date: S50.dates.inv, payment: dp }, S50.badOrigin)],
    ["02 Commercial invoice (corrected).pdf", invoice(S50, { number: S50.invoiceNo, date: S50.dates.inv, payment: dp })],
    ["03 Bill of lading.pdf", billOfLading(S50, { consignee: toBank })],
    ["04 Request for payment.pdf", requestForPayment(S50)],
    ["05 Delivery order.pdf", deliveryOrder(S50, { number: "SMA-DO-26-0450", agent: SEA_AGENT, date: S50.dates.do, ref: S50.bl })],
  ] },
  { key: S51.key, select: SELECT51, docs: [
    ["01 Proforma invoice.pdf", proforma(S51, { number: S51.proformaNo, date: S51.dates.pi, payment: lc(S51), validUntil: "2026-11-05" })],
    ["02 Letter of credit.pdf", letterOfCredit(S51, { calls: calls51 })],
    ["03 Commercial invoice (DEFECT - another credit's number).pdf", creditInvoice(S51, { number: S51.invoiceNo, date: S51.dates.inv, payment: lc(S51) }, { credit: S51.badCredit, licence: false })],
    ["03 Commercial invoice (corrected).pdf", creditInvoice(S51, { number: S51.invoiceNo, date: S51.dates.inv, payment: lc(S51) }, { credit: S51.credit.number })],
    ["04 Packing list.pdf", packingList({ ...S51, dates: { ...S51.dates, pl: S51.dates.inv } })],
    ["05 GCC certificate of origin.pdf", gccOrigin(S51, S51.coo.number, S51.coo.date, S51.producer)],
    ["06 Bill of lading.pdf", billOfLading(S51, { consignee: toBank })],
    ["07 Delivery order.pdf", deliveryOrder(S51, { number: "SMA-DO-26-0451", agent: SEA_AGENT, date: S51.dates.do, ref: S51.bl })],
  ] },
  { key: S52.key, select: SELECT52, docs: [
    ["01 Proforma invoice.pdf", proforma(S52, { number: S52.proformaNo, date: S52.dates.pi, payment: lc(S52), validUntil: "2026-11-05" })],
    ["02 Letter of credit.pdf", letterOfCredit(S52, { calls: calls52 })],
    ["03 Amendment no. 1 to the letter of credit.pdf", creditAmendment(S52)],
    ["04 Commercial invoice.pdf", creditInvoice(S52, { number: S52.invoiceNo, date: S52.dates.inv, payment: lc(S52) }, { credit: S52.credit.number })],
    ["05 Air waybill.pdf", airWaybill(S52, { consignee: [BANK.name, ...BANK.addr], from: "Guangzhou" })],
    ["06 Delivery order.pdf", deliveryOrder(S52, { number: "KACS-DO-26-31452", agent: AIR_AGENT, date: S52.dates.do, ref: S52.awb })],
  ] },
];

module.exports = { ...D };
if (require.main === module) {
  const OUT = path.resolve(process.argv[2] ?? "Sila-run-pack-Vas-48-52");
  writePack({ out: OUT, readme: README, shipments }).then((zip) => console.log(zip)).catch((e) => { console.error(e.message ?? e); process.exit(1); });
}
