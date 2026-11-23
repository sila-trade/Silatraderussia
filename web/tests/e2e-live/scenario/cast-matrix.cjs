// The matrix's cast: ten imports chosen for the goods that bring in the most bodies and documents (chilled and frozen
// food, caviar, live animals and their feed, pesticides, medicines, cosmetics, electronics, refrigerants), each on its
// own way to pay and to carry. Two of them (a fifth) carry planted defects in the documents their senders print and
// type, to see who catches what. Every company, person and number is made up; every address is on a reserved
// .example domain, so nothing reaches a real mailbox. Russia is the market: its posts, agencies and rules are the
// product's own.
const C = require("./cast.cjs");

/** the agencies the matrix's goods bring in beyond Rospotrebnadzor and Minpromtorg: Sila's admin adds each and one officer */
const AGENCIES = {
  rsn: { body: "rsn", org: "Rosselkhoznadzor", contact: "imports@rsn.example", name: "Fedor Orekhov", email: "f.alotaibi@rsn.example", title: "Import permits and quarantine" },
  minzdrav: { body: "minzdrav", org: "Ministry of Health", contact: "imports@minzdrav.example", name: "Dr. Maria Kondratieva", email: "m.alkandari@minzdrav.example", title: "Drug and medical products control" },
  epa: { body: "epa", org: "Environment Public Authority", contact: "imports@epa.example", name: "Boris Gamov", email: "b.alhamad@epa.example", title: "Chemical safety and ozone" },
  rkn: { body: "rkn", org: "Roskomnadzor", contact: "typeapproval@rkn.example", name: "Nina Sokolova", email: "n.alsabah@rkn.example", title: "Type approval" },
};

/** two importers that register for the matrix: an agricultural and livestock trader, and a medical supplies company */
const RIMAL = {
  kind: /Trading company/, name: "Barkhan Livestock and Agro Supplies LLC", nameAr: "شركة الرمال للمواشي والمستلزمات الزراعية", cr: "CR 467302", city: "Volga", email: "info@alrimalagro.example", licence: "IL-2026-338190",
  person: "Maxim Antonov", role: "Managing director", personEmail: "mubarak@alrimalagro.example", color: "#6b4f1d", addr: ["Volga Agricultural Area, Plot 118", "Russia"],
};
const SHIFA = {
  kind: /Trading company/, name: "Zdorovye Medical Supplies LLC", nameAr: "شركة دار الشفاء للمستلزمات الطبية", cr: "CR 471855", city: "Saint Petersburg Medical Area", email: "info@daralshifa.example", licence: "IL-2026-341207",
  person: "Dr. Galina Matveeva", role: "General manager", personEmail: "huda@daralshifa.example", color: "#1c5d7a", addr: ["Saint Petersburg Medical Area, Block 3, Building 22", "Russia"],
};

const supplier = (o) => ({ role: "Export manager", color: "#34495e", ...o });

/** M1: frozen sea bass fillets and farmed caviar from Italy by sea, under a letter of credit, on a paper bill (CFR) */
const FISH = {
  key: "fish", goods: "Frozen sea bass fillets and caviar", importer: C.SANABEL, payment: /Letter of credit/, bill: /^Paper bill of lading/, mode: /^Sea$/, incoterm: "CFR Saint Petersburg", currency: "EUR", post: "spb",
  supplier: supplier({ name: "Ittica Tirrena S.p.A.", email: "export@itticatirrena.example", country: "IT", contact: "Marco Bellini", addr: ["Via del Porto 14", "19126 La Spezia, Italy"], reg: "IT 01893450114",
    bank: { name: "Banca Ligure di Commercio, La Spezia", bic: "BLCOITM1", account: "IT60 X054 2811 1010 0000 0123 456" } }),
  forwarder: { name: "Spezia Ocean Logistics S.r.l.", email: "docs@speziaocean.example", country: "IT", contact: "Giulia Ferri", role: "Documentation", color: "#16506b", addr: ["Molo Garibaldi 3", "19121 La Spezia, Italy"], reg: "IT 01477820117" },
  pol: "La Spezia", place: "La Spezia", vessel: "MSC ARIANE", voyage: "AR642E", container: "MSCU8412206", seal: "IT4471802", bl: "SOL26SPZ0418",
  lines: [
    { desc: "Frozen sea bass fillets, skin on, IQF, 10 kg cartons", hs: "030489900000", qty: 12000, unit: "kg", price: 9.4, origin: "IT", packages: 1200, net: 12000, gross: 13080, batch: "IT-SB-2609-22", producedDays: -12, expiresDays: 540 },
    { desc: "Oscietra caviar, farmed Acipenser gueldenstaedtii, 50 g tins", hs: "160431000000", qty: 40, unit: "kg", price: 1650, origin: "IT", packages: 8, net: 40, gross: 62, batch: "IT-CV-2609-03", producedDays: -20, expiresDays: 120 },
  ],
  lc: { ref: "GB-ILC-26-007402", bank: C.BANKS.gorizont, latestDays: 12, expiryDays: 40 },
  certs: { health: "IZSPLV-HC-26-0418", healthRef: "TRACES-IT-26-118204", cites: "IT-CITES-26-B0417", temp: "SOL-REEFER-0418", permit: "RSN-FIP-26-20418" },
};

/** M2 (planted defects): laptops and split air conditioners from China by sea, documents against acceptance, the
 * importer's forwarder issuing its house eBL in Sila (FOB) */
const TECH = {
  key: "tech", goods: "Laptops and split air conditioners", importer: C.RAWABI, payment: /^Documentary collection/, bill: /^Electronic bill of lading/, mode: /^Sea$/, incoterm: "FOB Shenzhen", currency: "USD", post: "spb",
  supplier: supplier({ name: "Shenzhen Huaxin Digital Technology Co., Ltd.", email: "export@huaxindigital.example", country: "CN", contact: "Zhang Wei", addr: ["Building 6, Bao'an Tech Park", "Shenzhen, Guangdong 518101, China"], reg: "91440300MA5EQ2K81R",
    bank: { name: "South China Merchants Bank, Shenzhen branch", bic: "SCMBCNSZ", account: "7559 1234 5678 0012" } }),
  forwarder: { name: "Gulf Crescent Freight W.L.L.", email: "ops@nevacrescent.example", country: "RU", contact: "Yuri Bannikov", role: "Operations manager", color: "#24526e", addr: ["Saint Petersburg Road, Building 31", "Russia"], reg: "CR 455901" },
  pol: "Shekou, Shenzhen", place: "Shenzhen", vessel: "OOCL BRISBANE", voyage: "061W", container: "OOLU7720416", seal: "CN8812041", bl: "GCF26SZX0631", booking: "GCF-BK-0631",
  lines: [
    { desc: "Laptop computer, 14 inch, Core i5, 16 GB, 512 GB SSD", hs: "847130000002", qty: 500, unit: "pcs", price: 389, origin: "CN", model: "HX-BOOK-14I5", packages: 100, net: 900, gross: 1150 },
    { desc: "Split air conditioner, 18,000 BTU, R32, inverter", hs: "841510109999", qty: 200, unit: "set", price: 61, origin: "CN", model: "HX-AC-18R32", packages: 400, net: 7600, gross: 8800 },
  ],
  collection: { bank: C.BANKS.cbr, tenorDays: 90, da: true },
  certs: { gmark: "GSO-GTC-26-118042", rkn: "RKN-TA-26-04411", epa: "EPA-ODS-26-1182" },
  // what the documents get wrong, as printed and typed: the laptops' line amount (500 × 389 is 194,500, the invoice
  // says 184,500), the packing list's package count against the bill (520 against 500), the G-mark certificate
  // lapsed before shipment, and the air conditioners declared at USD 61 a set
  defects: { lineValue: 184500, plPackages: [120, 400], gmarkValidDays: -20 },
};

/** M3: an agricultural pesticide from Germany by sea, open account, sea waybill, CIF */
const PESTICIDE = {
  key: "pesticide", goods: "Agricultural fungicide", importer: RIMAL, payment: /open account/i, bill: /^Sea waybill/, mode: /^Sea$/, incoterm: "CIF Saint Petersburg", currency: "EUR", post: "spb",
  supplier: supplier({ name: "Rheinland Agrochemie GmbH", email: "export@rheinlandagro.example", country: "DE", contact: "Stefan Krause", addr: ["Chemiepark Knapsack, Building 412", "50354 Hürth, Germany"], reg: "HRB 77120 (Amtsgericht Köln)",
    bank: { name: "Rheinische Handelsbank AG, Cologne", bic: "RHHBDEFF", account: "DE65 3704 0044 0532 0177 00" } }),
  pol: "Hamburg", place: "Hamburg", vessel: "HAPAG BERLIN EXPRESS", voyage: "024E", container: "HLXU6610234", seal: "DE5520419", bl: "HLCUHAM260418",
  lines: [{ desc: "Fungicide, azoxystrobin 250 g/L SC, 20 L drums", hs: "380892900000", qty: 8000, unit: "L", price: 14.2, origin: "DE", packages: 400, net: 8800, gross: 9520 }],
  certs: { permit: "RSN-PIP-26-31877", epa: "EPA-CHM-26-2207", sds: "RAC-SDS-AZX250-v7", coa: "RAC-COA-26-55102", ins: "ALZ-MC-26-881204" },
};

/** M4: live sheep and their feed from Romania by sea, paid in advance, on a paper bill (CFR) */
const SHEEP = {
  key: "sheep", goods: "Live sheep and feed", importer: RIMAL, payment: /^Advance payment/, bill: /^Paper bill of lading/, mode: /^Sea$/, incoterm: "CFR Saint Petersburg", currency: "USD", post: "spb",
  supplier: supplier({ name: "Dobrogea Livestock Export S.R.L.", email: "export@dobrogealivestock.example", country: "RO", contact: "Andrei Popescu", addr: ["Str. Portului 22", "905700 Năvodari, Constanța, Romania"], reg: "J13/1877/2011",
    bank: { name: "Banca Dobrogei S.A., Constanța", bic: "BDOBROBU", account: "RO28 BDOB 1000 0001 2345 6789" } }),
  forwarder: { name: "Midia Maritime Agency S.R.L.", email: "ops@midiamaritime.example", country: "RO", contact: "Elena Ionescu", role: "Operations", color: "#2a4d69", addr: ["Port Midia, Gate 2", "905700 Năvodari, Romania"], reg: "J13/2210/2014" },
  pol: "Midia", place: "Midia", vessel: "MV AL SALAM LIVESTOCK", voyage: "26-14", bl: "MMA26MID0141",
  lines: [
    { desc: "Live sheep for slaughter, Merino crossbreed rams", hs: "010410900001", qty: 4200, unit: "head", price: 182, origin: "RO", packages: 4200, net: 189000, gross: 189000 },
    { desc: "Livestock feed pellets of vegetable origin, 50 kg bags (voyage feed)", hs: "230990949999", qty: 60000, unit: "kg", price: 0.42, origin: "RO", packages: 1200, net: 60000, gross: 60600 },
  ],
  certs: { vet: "ANSVSA-VC-26-30418", phyto: "ANSVSA-PC-26-11872", permit: "RSN-AIP-26-08821", master: "ALSALAM-MR-26-14" },
};

/** M5: medicines from Jordan by air, paid in advance, CPT */
const MEDICINE = {
  key: "medicine", goods: "Antibiotic tablets", importer: SHIFA, payment: /^Advance payment/, mode: /^Air$/, incoterm: "CPT Sheremetyevo Airport", currency: "USD", post: "airport", etdDays: 0,
  supplier: supplier({ name: "Levant Pharma Manufacturing Co.", email: "export@levantpharma.example", country: "JO", contact: "Rami Haddad", addr: ["Sahab Industrial Estate, Street 4", "Amman 11512, Jordan"], reg: "JO-CCD-118204",
    bank: { name: "Amman Commercial Bank, Sahab branch", bic: "ACBKJOAX", account: "JO68 ACBK 0010 0000 0001 2345 6789 01" } }),
  forwarder: { name: "Petra Air Cargo Services", email: "air@petracargo.example", country: "JO", contact: "Lina Khoury", role: "Air export", color: "#6a3d2a", addr: ["Queen Alia Airport Cargo Village, Unit 14", "Amman, Jordan"], reg: "JO-CCD-220917" },
  pol: "Amman (AMM)", place: "Amman", flight: "RJ 642", awb: "512-33018845", agent: "Royal Jordanian Cargo, Russia",
  lines: [{ desc: "Amoxicillin and clavulanic acid 875/125 mg tablets, packs of 14", hs: "300410000001", qty: 60000, unit: "pack", price: 2.15, origin: "JO", packages: 120, net: 1980, gross: 2310, batch: "LPM-AC-2609-17", producedDays: -40, expiresDays: 690 }],
  certs: { coa: "LPM-COA-26-0917", coo: "ACI-AO-26-55102" },
};

/** M6 (planted defects): dates and tomatoes from Saudi Arabia by road, documents against payment, DAP Pogranichny */
const PRODUCE = {
  key: "produce", goods: "Dates and fresh tomatoes", importer: C.SANABEL, payment: /^Documentary collection/, mode: /^(Land|Road)/, incoterm: "DAP Pogranichny", currency: "SAR", post: "pogranichny", etdDays: -2,
  supplier: supplier({ name: "Al-Qassim Farms Trading Co.", email: "export@qassimfarms.example", country: "SA", contact: "Abdulrahman Al-Harbi", addr: ["King Abdulaziz Road, Industrial Area 2", "Buraydah, Al-Qassim, Saudi Arabia"], reg: "CR 1131052877",
    bank: { name: "Qassim National Bank, Buraydah", bic: "QNBKSARI", account: "SA44 2000 0001 2345 6789 1234" } }),
  forwarder: { name: "Najd Overland Transport Co.", email: "dispatch@najdoverland.example", country: "SA", contact: "Saud Al-Dossary", role: "Dispatch", color: "#4a5d23", addr: ["Truck Terminal, Exit 18", "Riyadh, Saudi Arabia"], reg: "CR 1010455821" },
  pol: "Buraydah", place: "Buraydah", truck: "RYD 7 5521", cmr: "NOT-CMR-26-44187",
  lines: [
    { desc: "Sukkari dates, pressed, 5 kg cartons", hs: "080410290000", qty: 18000, unit: "kg", price: 14.5, origin: "SA", packages: 3600, net: 18000, gross: 19800, batch: "QF-SK-2609-41", producedDays: -15, expiresDays: 350 },
    { desc: "Fresh tomatoes, grade 1, 6 kg crates", hs: "070200000000", qty: 6000, unit: "kg", price: 3.1, origin: "SA", packages: 1000, net: 6000, gross: 6900, batch: "QF-TM-2610-02", producedDays: -4, expiresDays: 12 },
  ],
  collection: { bank: C.BANKS.cbr },
  certs: { health: "SFDA-HC-26-77120", healthRef: "SFDA-77120-KQ", phyto: "MEWA-PC-26-31877", permit: "RSN-PIP-26-31922", coo: "QCCI-EAEU-26-118870" },
  // the CMR names another consignee, the health certificate lists other batches than the packing list, the tomatoes
  // came from Egypt yet go on the CT-1 certificate, and the health certificate is dated the day after the truck left
  defects: { cmrConsignee: "Kolos General Trading Est.", hcBatches: "QF-SK-2608-19, QF-TM-2609-27", tomatoOrigin: "EG", hcLateDays: 1 },
};

/** M7: frozen chicken from Brazil by sea, documents against payment, paper bill (CFR) */
const CHICKEN = {
  key: "chicken", goods: "Frozen chicken breasts", importer: C.SANABEL, payment: /^Documentary collection/, bill: /^Paper bill of lading/, mode: /^Sea$/, incoterm: "CFR Saint Petersburg", currency: "USD", post: "spb",
  supplier: supplier({ name: "Avícola Serra Gaúcha Ltda.", email: "export@avicolaserra.example", country: "BR", contact: "Fernanda Souza", addr: ["Rodovia BR-116, km 142", "Caxias do Sul, RS 95010-000, Brazil"], reg: "CNPJ 08.415.229/0001-77",
    bank: { name: "Banco Gaúcho de Comércio, Caxias do Sul", bic: "BGCOBRRS", account: "BR15 0000 0000 0000 1093 2840 814P2" } }),
  forwarder: { name: "Itajaí Reefer Logistics Ltda.", email: "docs@itajaireefer.example", country: "BR", contact: "Paulo Mendes", role: "Documentation", color: "#1d5f3b", addr: ["Rua Blumenau 880", "Itajaí, SC 88305-101, Brazil"], reg: "CNPJ 12.553.880/0001-40" },
  pol: "Itajaí", place: "Itajaí", agent: "Kronshtadt Marine Agencies", vessel: "CMA CGM AMAZONIA", voyage: "0ME3RW", container: "CGMU5520878", seal: "BR7720411", bl: "IRL26ITJ0882",
  lines: [{ desc: "Frozen chicken breasts, boneless, skinless, 2 kg bags, 12 kg cartons", hs: "020714000015", qty: 26000, unit: "kg", price: 2.65, origin: "BR", packages: 2166, net: 26000, gross: 27300, batch: "ASG-FB-2609-88", producedDays: -18, expiresDays: 345 }],
  collection: { bank: C.BANKS.gorizont },
  certs: { health: "MAPA-CSI-26-118804", healthRef: "SIGSIF-118804-BR", halal: "FAMBRAS-HC-26-30418", temp: "IRL-REEFER-0882" },
};

/** M8: ground red pepper from India by sea, open account, sea waybill (CFR) */
const PEPPER = {
  key: "pepper", goods: "Ground red chilli pepper", importer: C.SANABEL, payment: /open account/i, bill: /^Sea waybill/, mode: /^Sea$/, incoterm: "CFR Saint Petersburg", currency: "USD", post: "spb",
  supplier: supplier({ name: "Guntur Spice Mills Pvt. Ltd.", email: "export@gunturspice.example", country: "IN", contact: "Srinivas Rao", addr: ["Plot 44, Spices Park", "Guntur, Andhra Pradesh 522019, India"], reg: "U15490AP2008PTC058214",
    bank: { name: "Andhra Traders Bank, Guntur", bic: "ATBKINBB", account: "6012 0045 8812 03" } }),
  forwarder: { name: "Coromandel Shipping Services Pvt. Ltd.", email: "docs@coromandelship.example", country: "IN", contact: "Lakshmi Iyer", role: "Documentation", color: "#7a2f1f", addr: ["Harbour Road 12", "Chennai 600001, India"], reg: "U63010TN2012PTC086551" },
  pol: "Chennai", place: "Chennai", vessel: "X-PRESS ANNAPURNA", voyage: "26011W", container: "XPSU2210442", seal: "IN4418812", bl: "CSS26MAA0447",
  lines: [{ desc: "Ground red chilli pepper, Teja S17, 25 kg bags", hs: "090422000000", qty: 15000, unit: "kg", price: 3.85, origin: "IN", packages: 600, net: 15000, gross: 15360, batch: "GSM-RC-2609-55", producedDays: -30, expiresDays: 520 }],
  certs: { health: "SBI-HC-26-55120", healthRef: "SBI-55120-GNT", coa: "EIA-COA-26-30477" },
};

/** M9: refrigerators from Turkey by sea under a letter of credit, an eBL the line issues in Sila (CIF); the broker opens
 * it for its client */
const FRIDGES = {
  key: "fridges", goods: "Household refrigerators", importer: C.FANAR, payment: /Letter of credit/, bill: /^Electronic bill of lading/, mode: /^Sea$/, incoterm: "CIF Saint Petersburg", currency: "USD", post: "spb",
  supplier: supplier({ name: "Ege Beyaz Eşya Sanayi A.Ş.", email: "export@egebeyaz.example", country: "TR", contact: "Mehmet Yılmaz", addr: ["Atatürk Organize Sanayi Bölgesi, 10007 Sk. No: 8", "35620 Çiğli, İzmir, Turkey"], reg: "Izmir Trade Registry 188204",
    bank: { name: "Ege Ticaret Bankası A.Ş., İzmir", bic: "ETBKTRIS", account: "TR33 0006 1005 1978 6457 8413 26" } }),
  pol: "Izmir (Alsancak)", place: "Izmir", vessel: "ASCL AEGEAN", voyage: "26E14", container: "ASCU4471105", seal: "TR5520871",
  lines: [{ desc: "Refrigerator, two doors, 450 L, R600a, A++", hs: "841821000000", qty: 220, unit: "pcs", price: 268, origin: "TR", model: "EBE-NF450", packages: 220, net: 14300, gross: 15620 }],
  lc: { ref: "GB-ILC-26-007455", bank: C.BANKS.gorizont, latestDays: 14, expiryDays: 45 },
  certs: { gmark: "GSO-GTC-26-220418", epa: "EPA-ODS-26-1240", ins: "ANA-MC-26-55120" },
};

/** M10: sunscreen from France by air, open account, the importer's own forwarder (FCA) */
const SUNSCREEN = {
  key: "sunscreen", goods: "Sunscreen lotion", importer: SHIFA, payment: /open account/i, mode: /^Air$/, incoterm: "FCA Paris CDG", currency: "EUR", post: "airport",
  supplier: supplier({ name: "Laboratoires Soleil d'Azur SAS", email: "export@soleildazur.example", country: "FR", contact: "Claire Martin", addr: ["12 Avenue des Pins", "06600 Antibes, France"], reg: "RCS Antibes 812 204 118",
    bank: { name: "Banque Provençale de Commerce, Antibes", bic: "BPCOFRPP", account: "FR76 3000 4000 0312 3456 7890 143" } }),
  forwarder: { name: "Mytishchi Air Logistics Co.", email: "air@mishrefair.example", country: "RU", contact: "Artem Rybakov", role: "Air import", color: "#3c4f7a", addr: ["Sheremetyevo Airport Cargo City, Building 7", "Russia"], reg: "CR 449120" },
  pol: "Paris (CDG)", place: "Paris", flight: "KU 104", awb: "229-41188206",
  lines: [{ desc: "Sunscreen lotion SPF 50, 200 ml tubes", hs: "330499200000", qty: 24000, unit: "pcs", price: 3.9, origin: "FR", packages: 500, net: 5520, gross: 6100, batch: "SDA-SPF50-2609-04", producedDays: -25, expiresDays: 900 }],
  certs: { coa: "SDA-COA-26-0904" },
};

const FILES = [FISH, TECH, PESTICIDE, SHEEP, MEDICINE, PRODUCE, CHICKEN, PEPPER, FRIDGES, SUNSCREEN];

// ---------------------------------------------------------------- the terms and bills the ten leave out (MATRIX=<key>)

/** M11: office chairs from China by sea, open account, ex works: the importer's forwarder collects them at the
 * factory and ships them on a straight bill naming Rawabi, surrendered at origin (a telex release) */
const CHAIRS = {
  key: "chairs", goods: "Office swivel chairs", importer: C.RAWABI, payment: /open account/i, bill: /^Paper bill of lading/, mode: /^Sea$/, incoterm: "EXW Foshan", currency: "USD", post: "spb", originals: "telex",
  supplier: supplier({ name: "Foshan Shunde Meiya Seating Co., Ltd.", email: "export@meiyaseating.example", country: "CN", contact: "Huang Li", addr: ["No. 8 Longzhou Road, Longjiang Town", "Shunde, Foshan, Guangdong 528318, China"], reg: "91440606MA4UQ7X21K",
    bank: { name: "Pearl River Commercial Bank, Shunde branch", bic: "PRCBCNGS", account: "4400 1234 5678 9012" } }),
  forwarder: { name: "Morskoy Freight Services LLC", email: "ops@morskoyfreight.example", country: "RU", contact: "Nikita Vasiliev", role: "Operations manager", color: "#1f4e79", addr: ["Saint Petersburg Road, Building 12", "Russia"], reg: "CR 461207" },
  pol: "Nansha, Guangzhou", place: "Foshan", vessel: "COSCO SHIPPING ROSE", voyage: "072W", container: "CSNU6620415", seal: "CN4471209", bl: "ABF26NSA0731",
  lines: [{ desc: "Office swivel chair, mesh back, adjustable height, nylon five-star base", hs: "940139000000", qty: 600, unit: "pcs", price: 38.5, origin: "CN", packages: 600, net: 7800, gross: 9000 }],
};

/** M12: distribution transformers from Turkey, free alongside ship at Mersin, break bulk, under a letter of credit;
 * the broker opens the file for its client */
const TRANSFORMERS = {
  key: "transformers", goods: "Distribution transformers", importer: C.FANAR, payment: /Letter of credit/, bill: /^Paper bill of lading/, mode: /^Sea$/, incoterm: "FAS Mersin", currency: "EUR", post: "spb",
  supplier: supplier({ name: "Anadolu Trafo Elektrik Sanayi A.Ş.", email: "export@anadolutrafo.example", country: "TR", contact: "Burak Demir", addr: ["Ankara Sincan Organize Sanayi Bölgesi, 2. Cadde No: 14", "06935 Sincan, Ankara, Turkey"], reg: "Ankara Trade Registry 220417",
    bank: { name: "Anadolu Ticaret Bankası A.Ş., Ankara", bic: "ATBKTRIS", account: "TR29 0006 4000 0011 2345 6789 01" } }),
  forwarder: { name: "Gulf Heavylift Logistics W.L.L.", email: "projects@nevaheavylift.example", country: "RU", contact: "Konstantin Sidorov", role: "Project cargo", color: "#5a3e1b", addr: ["Saint Petersburg, Gate 4, Office 21", "Russia"], reg: "CR 457730" },
  pol: "Mersin", place: "Mersin", vessel: "BBC MERSIN", voyage: "26-07", bl: "GHL26MER0207",
  lines: [{ desc: "Oil-immersed distribution transformer, 1,000 kVA, 11/0.433 kV", hs: "850422000000", qty: 6, unit: "pcs", price: 18400, origin: "TR", model: "AT-ONAN-1000", packages: 6, net: 15600, gross: 16800 }],
  lc: { ref: "GB-ILC-26-007488", bank: C.BANKS.gorizont, latestDays: 14, expiryDays: 45 },
};

/** M13: blood glucose test strips from Germany by air under a letter of credit, carriage and insurance paid (CIP) */
const STRIPS = {
  key: "strips", goods: "Blood glucose test strips", importer: SHIFA, payment: /Letter of credit/, mode: /^Air$/, incoterm: "CIP Sheremetyevo Airport", currency: "EUR", post: "airport",
  supplier: supplier({ name: "Rhein-Diagnostik GmbH", email: "export@rheindiagnostik.example", country: "DE", contact: "Anna Schneider", addr: ["Industriestraße 40", "68169 Mannheim, Germany"], reg: "HRB 718204 (Amtsgericht Mannheim)",
    bank: { name: "Kurpfälzische Handelsbank AG, Mannheim", bic: "KPHBDEMM", account: "DE59 6705 0505 0038 1277 00" } }),
  forwarder: { name: "Main Air Cargo GmbH", email: "export@mainaircargo.example", country: "DE", contact: "Tobias Wolf", role: "Air export", color: "#3a4a6b", addr: ["Cargo City Süd, Building 532", "60549 Frankfurt am Main, Germany"], reg: "HRB 99120 (Amtsgericht Frankfurt)" },
  pol: "Frankfurt (FRA)", place: "Frankfurt", flight: "LH 8226", awb: "020-55128846",
  lines: [{ desc: "Blood glucose test strips, 50 strips per vial", hs: "382219900000", qty: 40000, unit: "pack", price: 4.8, origin: "DE", packages: 200, net: 1200, gross: 1450, batch: "RD-GS-2609-12", producedDays: -30, expiresDays: 540 }],
  lc: { ref: "GB-ILC-26-007512", bank: C.BANKS.gorizont, latestDays: 10, expiryDays: 30 },
  certs: { coa: "RD-COA-26-1209", ins: "MRV-AC-26-44120" },
};

/** M14: bottled water from the UAE by road, open account, delivered at place unloaded (DPU) at the importer's store */
const WATER = {
  key: "water", goods: "Bottled mineral water", importer: C.SANABEL, payment: /open account/i, mode: /^(Land|Road)/, incoterm: "DPU Saint Petersburg Industrial", currency: "AED", post: "pogranichny", etdDays: -2,
  supplier: supplier({ name: "Ras Al Khaimah Springs Water Co. LLC", email: "export@rakspringswater.example", country: "AE", contact: "Khalid Al Shehhi", addr: ["Al Hamra Industrial Zone, Plot 22", "Ras Al Khaimah, United Arab Emirates"], reg: "RAK-CR 30417",
    bank: { name: "Emirates Northern Bank, Ras Al Khaimah", bic: "ENBKAEAR", account: "AE07 0331 2345 6789 0123 456" } }),
  forwarder: { name: "Al Jazira Road Freight LLC", email: "dispatch@aljazirafreight.example", country: "AE", contact: "Rashid Al Ketbi", role: "Dispatch", color: "#2f5d50", addr: ["Truck Terminal 3, Al Ghail", "Ras Al Khaimah, United Arab Emirates"], reg: "RAK-CR 28812" },
  pol: "Ras Al Khaimah", place: "Ras Al Khaimah", truck: "RAK 3 44120", cmr: "AJR-CMR-26-30417",
  lines: [{ desc: "Natural mineral water, 500 ml PET bottles, 24 per carton", hs: "220110100001", qty: 4000, unit: "carton", price: 9.5, origin: "AE", packages: 4000, net: 48000, gross: 50400, batch: "RAKS-MW-2610-05", producedDays: -6, expiresDays: 360 }],
  certs: { health: "RAKM-HC-26-2210", healthRef: "RAKM-2210-HC", coo: "RAKCCI-EAEU-26-55102" },
};

/** M15: eau de parfum from France by air, paid in advance, delivered duty paid (DDP) */
const PERFUME = {
  key: "perfume", goods: "Eau de parfum", importer: SHIFA, payment: /^Advance payment/, mode: /^Air$/, incoterm: "DDP Moscow", currency: "EUR", post: "airport", etdDays: 0,
  supplier: supplier({ name: "Parfums de Grasse SARL", email: "export@parfumsdegrasse.example", country: "FR", contact: "Sophie Laurent", addr: ["18 Route de Cannes", "06130 Grasse, France"], reg: "RCS Grasse 502 118 204",
    bank: { name: "Banque Azuréenne de Commerce, Grasse", bic: "BAZCFRPP", account: "FR15 3008 7334 0012 3456 7890 112" } }),
  forwarder: { name: "Riviera Air Fret SAS", email: "export@rivieraairfret.example", country: "FR", contact: "Julien Morel", role: "Air export", color: "#5b3a6e", addr: ["Zone de Fret, Bâtiment 3", "06200 Nice, France"], reg: "RCS Nice 811 220 417" },
  pol: "Paris (CDG)", place: "Grasse", flight: "EK 9442", awb: "176-44188200",
  lines: [{ desc: "Eau de parfum, 100 ml spray bottles", hs: "330300100001", qty: 6000, unit: "pcs", price: 21.5, origin: "FR", packages: 125, net: 1260, gross: 1480, batch: "PDG-EDP-2609-08", producedDays: -40, expiresDays: 1080 }],
  certs: { coa: "PDG-COA-26-0908" },
};

/** M16: olive oil from Jordan by road under a documentary collection, documents against acceptance (CPT) */
const OLIVEOIL = {
  key: "oliveoil", goods: "Extra virgin olive oil", importer: C.SANABEL, payment: /^Documentary collection/, mode: /^(Land|Road)/, incoterm: "CPT Pogranichny", currency: "USD", post: "pogranichny", etdDays: -3,
  supplier: supplier({ name: "Ajloun Olive Presses Co.", email: "export@ajlounolive.example", country: "JO", contact: "Omar Al-Momani", addr: ["Anjara Road, Industrial Area", "Ajloun 26810, Jordan"], reg: "JO-CCD-301877",
    bank: { name: "Jordan Northern Bank, Irbid", bic: "JNBKJOAX", account: "JO19 JNBK 0020 0000 0003 1877 0000 01" } }),
  forwarder: { name: "Ramtha Overland Transport Co.", email: "dispatch@ramthaoverland.example", country: "JO", contact: "Hani Al-Zoubi", role: "Dispatch", color: "#56602a", addr: ["Ramtha Free Zone Road", "Ramtha, Jordan"], reg: "JO-CCD-288120" },
  pol: "Ajloun", place: "Ajloun", truck: "JO 41-28817", cmr: "ROT-CMR-26-11872",
  lines: [{ desc: "Extra virgin olive oil, 1 L glass bottles, 12 per carton", hs: "150920000000", qty: 14400, unit: "L", price: 6.2, origin: "JO", packages: 1200, net: 13200, gross: 19800, batch: "AOP-EV-2610-03", producedDays: -20, expiresDays: 540 }],
  collection: { bank: C.BANKS.cbr, tenorDays: 60, da: true },
  certs: { health: "JFDA-HC-26-41187", healthRef: "JFDA-41187-AJ", coo: "ACI-AO-26-77120" },
};

/** M17: camera drones from China by air, open account, CPT: restricted goods the Ministry of Interior approves */
const DRONES = {
  key: "drones", goods: "Camera drones", importer: C.RAWABI, payment: /open account/i, mode: /^Air$/, incoterm: "CPT Sheremetyevo Airport", currency: "USD", post: "airport", etdDays: 0,
  supplier: supplier({ name: "Shenzhen Skyward Robotics Co., Ltd.", email: "export@skywardrobotics.example", country: "CN", contact: "Li Na", addr: ["Floor 9, Building B, Nanshan iPark", "Shenzhen, Guangdong 518057, China"], reg: "91440300MA5FT8L22X",
    bank: { name: "South China Merchants Bank, Nanshan branch", bic: "SCMBCNSZ", account: "7559 8812 0417 3301" } }),
  forwarder: { name: "Bao'an Air Logistics Co., Ltd.", email: "air@baoanairlog.example", country: "CN", contact: "Wang Fang", role: "Air export", color: "#7a2e2e", addr: ["Shenzhen Airport Logistics Park, Block 6", "Shenzhen, Guangdong 518128, China"], reg: "91440300MA5DK4R13P" },
  pol: "Shenzhen (SZX)", place: "Shenzhen", flight: "EK 9881", awb: "176-39205773",
  lines: [{ desc: "Quadcopter drone with 4K camera, 249 g, with remote controller", hs: "880621100000", qty: 300, unit: "pcs", price: 265, origin: "CN", model: "SKW-MINI4K", packages: 50, net: 210, gross: 380 }],
};

const MORE = [CHAIRS, TRANSFORMERS, STRIPS, WATER, PERFUME, OLIVEOIL, DRONES];

module.exports = { AGENCIES, RIMAL, SHIFA, FISH, TECH, PESTICIDE, SHEEP, MEDICINE, PRODUCE, CHICKEN, PEPPER, FRIDGES, SUNSCREEN, FILES, MORE };
