// The owner's packs 48 to 52: the five shipments' facts, shared by their papers (vas-48-52.cjs) and their replay through
// Sila's rules (server/test/packs-43-52.test.ts). On the owner's companies as packs 12 to 16: Tawfiq & co (Riyadh) sells
// to Vas & co, cleared by Vas imports, the banks' part by the owner's Sila Test Bank seat. All made up; container and air
// waybill numbers and IBANs check.
const { C, container, awb, sum } = require("./kit.cjs");
const { SUPPLIER } = require("./vas-12-16.cjs");

const IMPORTER = { name: "Vas & co", addr: ["Al-Rai Industrial Area, Block 1, Street 22", "Kuwait"], cr: "CR 007", licence: "007007" };
const BANK = { name: "Sila Test Bank", addr: ["Trade Finance Department", "Kuwait City, Kuwait"], color: "#1d3557", bic: "SILTKWKW" };
const SELLER_BANK = { name: SUPPLIER.bank.name, addr: ["King Fahd Road, Al Olaya", "Riyadh, Saudi Arabia"], bic: SUPPLIER.bank.bic };

const done = (s) => { s.supplier = SUPPLIER; s.importer = IMPORTER; s.total = C.total(s.lines); s.packages = sum(s.lines, "packages"); s.net = sum(s.lines, "net"); s.gross = sum(s.lines, "gross"); return s; };

/** 48 (easy): sunglasses and vacuum flasks flown from Shenzhen, open account; the invoice gives the flasks stainless
 * household ware's code, not the vacuum flasks' the file declares (a code that differs is flagged to the importer and
 * its broker, never sent back on its own). */
const S48 = done({
  key: "48-sunglasses-flasks-air-code", title: "48. Sunglasses and vacuum flasks by air: the code on the invoice (easy)", goods: "Sunglasses and vacuum flasks",
  pol: "Shenzhen Bao'an International Airport (CNSZX)", pod: "Kuwait International Airport (KWKWI)", place: "Riyadh", incoterm: "CPT Kuwait International Airport", currency: "USD", from: "CN",
  awb: awb("877", 4180533), flight: "GF 3618", carrier: { name: "Gulf Falcon Air Cargo", addr: ["Cargo Terminal 2, Shenzhen Bao'an International Airport", "Shenzhen, China"], color: "#7a2e0e", mark: "GF" },
  invoiceNo: "FWZ-INV-26-1248", proformaNo: "PI-FWZ-26-0548", marks: "VAS & CO / KUWAIT / FWZ-1248 / 1-270", badHs: "732393000000",
  lines: [
    { desc: "Sunglasses, polarised, UV400, assorted frames", hs: "900410000000", unit: "pcs", qty: 6000, price: 4.2, origin: "CN", packages: 120, net: 900, gross: 1150 },
    { desc: "Vacuum flask for tea and coffee, 1 litre, stainless steel", hs: "961700100000", unit: "pcs", qty: 3000, price: 6.5, origin: "CN", packages: 150, net: 1500, gross: 1800 },
  ],
  dates: { pi: "2026-11-05", inv: "2026-11-12", awb: "2026-11-13", eta: "2026-11-14", do: "2026-11-15" },
});

/** 49 (easy): Saudi-made PVC pipes and hoses by road, open account, duty-free on a GCC certificate; the invoice gives each
 * line's packages and weights, so no packing list is asked; Tawfiq & co adds one anyway, 50 bundles more than the
 * consignment note (a document added beyond the checklist is checked like the rest). */
const S49 = done({
  key: "49-pvc-pipes-road-added-list", title: "49. PVC pipes and hoses by road: a packing list nobody asked for (easy)", goods: "PVC pipes and hoses",
  pol: "Riyadh, Saudi Arabia", pod: "Nuwaiseeb border, Kuwait", place: "Riyadh", incoterm: "DAP Nuwaiseeb border", currency: "USD",
  truck: "Truck RKA 7745, trailer RSD 4192 (Saudi Arabia)", cmr: "NOT-CMR-26-04949", invoiceNo: "FWZ-INV-26-1249", proformaNo: "PI-FWZ-26-0549", plNo: "FWZ-PL-26-1249",
  marks: "VAS & CO / KUWAIT / FWZ-1249 / 1-900",
  producer: { name: "Al-Yamamah Plastic Industries Factory", addr: ["Second Industrial City, Street 41", "Riyadh, Saudi Arabia"], email: "plant@yamamah-plastic.example" },
  haulier: { name: "Najd Overland Transport Co.", addr: ["Al Sulay Industrial Area, Street 9", "Riyadh, Saudi Arabia"], color: "#4a5a1c", mark: "NO" },
  lines: [
    { desc: "Rigid PVC pipe, 110 mm, 6 m lengths", hs: "391723000002", unit: "pcs", qty: 7200, price: 6.8, origin: "SA", packages: 600, net: 21600, gross: 22200 },
    { desc: "Rigid PVC hose, 25 mm, 50 m coils", hs: "391723000003", unit: "coils", qty: 1500, price: 14.5, origin: "SA", packages: 300, net: 6000, gross: 6300 },
  ],
  // the added packing list's first line, in bundles: 50 more than on the consignment note
  badPackages: 650,
  coo: { number: "MIM-GCC-26-30949", date: "2026-11-12" },
  dates: { pi: "2026-11-06", inv: "2026-11-12", coo: "2026-11-12", cmr: "2026-11-13", pl: "2026-11-13", eta: "2026-11-14" },
});

/** 50 (medium): Indian cotton towels and bed sheets by sea from Nhava Sheva, documents against payment through Sila Test
 * Bank; the file was opened as made in India, the invoice says Pakistan (the origin against the file). */
const S50 = done({
  key: "50-towels-sea-dp-origin", title: "50. Cotton towels and sheets by sea, documents against payment: the origin on the invoice (medium)", goods: "Cotton towels and bed sheets",
  pol: "Nhava Sheva, India (INNSA)", pod: "Shuwaikh Port, Kuwait (KWSWK)", place: "Riyadh", incoterm: "CFR Shuwaikh Port", currency: "USD", from: "IN",
  vessel: "ARABIAN SEA PEARL", voyage: "2646W", container: container("ASPU", "264612"), seal: "AS2646118", bl: "ASPL26NSA02250", booking: "ASPL-BK-26-02250",
  carrier: { name: "Arabian Sea Pearl Lines Pvt. Ltd.", addr: ["Plot 14, JNPT Road, Nhava Sheva", "Navi Mumbai 400707, India"], color: "#0b4f6c", mark: "AP" },
  invoiceNo: "FWZ-INV-26-1250", proformaNo: "PI-FWZ-26-0550", marks: "VAS & CO / KUWAIT / FWZ-1250 / 1-760", badOrigin: "PK",
  producer: { name: "Coromandel Cotton Mills Ltd.", addr: ["SIPCOT Industrial Park, Perundurai", "Erode, Tamil Nadu, India"] },
  lines: [
    { desc: "Bath towel, 100% cotton terry, 70 x 140 cm", hs: "630260000000", unit: "pcs", qty: 24000, price: 2.35, origin: "IN", packages: 480, net: 12000, gross: 12720 },
    { desc: "Bed sheet set, 100% cotton, queen size", hs: "630231000000", unit: "sets", qty: 5600, price: 7.9, origin: "IN", packages: 280, net: 8400, gross: 8960 },
  ],
  collection: { ref: "STB-IC-26-0450", request: "STB-RP-26-0450" },
  dates: { pi: "2026-10-18", inv: "2026-10-26", bl: "2026-10-27", advice: "2026-11-06", eta: "2026-11-15", do: "2026-11-16" },
});

/** 51 (hard): Saudi-made ceramic tableware by sea under Sila Test Bank's credit; the invoice states another credit's
 * number (an earlier one's). The bank refuses it; Vas imports, which reads the invoice as sent, asks Vas & co for a correction of its own
 * (the importer's licence number on the invoice), and Vas & co adds it to Tawfiq & co's correction for the bank (the
 * owner, 18 November: under a credit the broker asks its client). */
const S51 = done({
  key: "51-tableware-sea-credit-broker", title: "51. Ceramic tableware by sea under a credit: another credit's number on the invoice, and the broker's request (hard)", goods: "Ceramic tea sets and serving dishes",
  pol: "King Abdulaziz Port, Dammam (SADMM)", pod: "Shuwaikh Port, Kuwait (KWSWK)", place: "Riyadh", incoterm: "CFR Shuwaikh Port", currency: "USD",
  vessel: "GULF HORIZON", voyage: "2648S", container: container("AGLU", "264817"), seal: "AG2648140", bl: "AGCL26DMM05451", booking: "AGCL-BK-26-05451",
  carrier: { name: "Arabian Gulf Container Line", addr: ["Office 210, King Abdulaziz Port", "Dammam, Saudi Arabia"], color: "#0b5d7a", mark: "AG" },
  invoiceNo: "FWZ-INV-26-1251", proformaNo: "PI-FWZ-26-0551", plNo: "FWZ-PL-26-1251", marks: "VAS & CO / KUWAIT / FWZ-1251 / 1-820",
  producer: { name: "Riyadh Ceramics Factory", addr: ["Second Industrial City, Street 18", "Riyadh, Saudi Arabia"] },
  lines: [
    { desc: "Ceramic tea set, 17 pieces", hs: "691200000001", unit: "sets", qty: 4800, price: 9.6, origin: "SA", packages: 480, net: 9600, gross: 10560 },
    { desc: "Ceramic serving dish, oval, 36 cm", hs: "691200000004", unit: "pcs", qty: 13600, price: 2.4, origin: "SA", packages: 340, net: 10200, gross: 11050 },
  ],
  coo: { number: "MIM-GCC-26-30951", date: "2026-11-04" },
  credit: { number: "STB-ILC-26-1251", days: 21, latest: "2026-11-20", expiry: "2026-12-15" },
  badCredit: "STB-ILC-26-1215",
  refusal: { ref: "STB-ILC-26-1251/D1", text: "The commercial invoice states credit STB-ILC-26-1215, not this credit's number" },
  broker: { text: "Show Vas & co's import licence number (007007) on the invoice, as customs reads it from there" },
  dates: { pi: "2026-10-21", lc: "2026-10-26", inv: "2026-11-04", coo: "2026-11-04", bl: "2026-11-05", eta: "2026-11-09", do: "2026-11-10" },
});

/** 52 (the hardest): suitcases and school bags flown from Guangzhou under Sila Test Bank's credit, the air waybill
 * consigned to the bank; the credit's latest day to ship is before the flight booked. Vas & co asks for an amendment; the
 * bank declines the first with its reference, issues the second; Tawfiq & co accepts it, and the goods then fly in time. */
const S52 = done({
  key: "52-luggage-air-credit-amendment", title: "52. Suitcases and school bags by air under a credit: an amendment declined, then issued (the hardest)", goods: "Suitcases and school bags",
  pol: "Guangzhou Baiyun International Airport (CNCAN)", pod: "Kuwait International Airport (KWKWI)", place: "Riyadh", incoterm: "CPT Kuwait International Airport", currency: "USD", from: "CN",
  awb: awb("781", 3398210), flight: "CR 7722", carrier: { name: "Coral Air Cargo", addr: ["Cargo Terminal, Guangzhou Baiyun International Airport", "Guangzhou, China"], color: "#6a1b4d", mark: "CR" },
  invoiceNo: "FWZ-INV-26-1252", proformaNo: "PI-FWZ-26-0552", marks: "VAS & CO / KUWAIT / FWZ-1252 / 1-410",
  producer: { name: "Baiyun Luggage Manufacturing Co., Ltd.", addr: ["Huadu District, Guangzhou", "China"] },
  lines: [
    { desc: "Hard-shell suitcase, ABS, 24 inch, four wheels", hs: "420212900000", unit: "pcs", qty: 1800, price: 23.5, origin: "CN", packages: 300, net: 6300, gross: 7200 },
    { desc: "School bag, polyester, with padded straps", hs: "420212300000", unit: "pcs", qty: 5000, price: 5.2, origin: "CN", packages: 110, net: 2750, gross: 3080 },
  ],
  credit: { number: "STB-ILC-26-1252", days: 15, latest: "2026-11-06", amended: "2026-11-20", expiry: "2026-12-10", amendment: "1" },
  amend: {
    first: "Extend the latest date for shipment to 30 November 2026: the flight booked leaves on 12 November",
    declined: { ref: "STB-ILC-26-1252/AR1", reason: "An extension to 30 November runs past the applicant's facility" },
    second: "Extend the latest date for shipment to 20 November 2026, the expiry unchanged",
  },
  dates: { pi: "2026-10-20", lc: "2026-10-24", amend: "2026-11-10", inv: "2026-11-11", awb: "2026-11-12", eta: "2026-11-13", do: "2026-11-14" },
});

module.exports = { SUPPLIER, IMPORTER, BANK, SELLER_BANK, S48, S49, S50, S51, S52 };
