// The matrix's cast: ten imports chosen for the goods that bring in the most bodies and documents (chilled and frozen
// food, caviar, live animals and their feed, pesticides, medicines, cosmetics, electronics, refrigerants), each on its
// own way to pay and to carry. Two of them (a fifth) carry planted defects in the documents their senders print and
// type, to see who catches what. Every company, person and number is made up; every address is on a reserved
// .example domain, so nothing reaches a real mailbox. Russia is the market: its posts, agencies and rules are the
// product's own.
const C = require("./cast.cjs");

/** the agencies the matrix's goods bring in beyond Rospotrebnadzor and Minpromtorg: Sila's admin adds each and one officer */
const AGENCIES = {
  rsn: { body: "rsn", org: "Россельхознадзор", contact: "imports@rsn.example", name: "Фёдор Орехов", email: "f.orekhov@rsn.example", title: "Разрешения на ввоз и карантин" },
  minzdrav: { body: "minzdrav", org: "Минздрав России", contact: "imports@minzdrav.example", name: "Мария Кондратьева", email: "m.kondratieva@minzdrav.example", title: "Контроль лекарственных средств и медицинских изделий" },
};

/** two importers that register for the matrix: an agricultural and livestock trader, and a medical supplies company */
const RIMAL = {
  kind: /Trading company/, name: "ООО «Бархан Агро»", nameRu: "ООО «Бархан Агро»", mark: "BARKHAN", cr: "1127847467307", city: "Волжский", email: "info@barkhanagro.example",
  person: "Максим Антонов", role: "Генеральный директор", personEmail: "m.antonov@barkhanagro.example", color: "#6b4f1d", addr: ["ул. Промышленная, д. 118", "Волжский, Волгоградская обл., Россия"],
};
const SHIFA = {
  kind: /Trading company/, name: "ООО «Здоровье Медицинские Поставки»", nameRu: "ООО «Здоровье Медицинские Поставки»", mark: "ZDOROVYE", cr: "1127847471850", city: "Санкт-Петербург", email: "info@zdorovye-med.example",
  person: "Галина Матвеева", role: "Генеральный директор", personEmail: "g.matveeva@zdorovye-med.example", color: "#1c5d7a", addr: ["ул. Медицинская, д. 22, корп. 3", "Санкт-Петербург, Россия"],
};

const supplier = (o) => ({ role: "Export manager", color: "#34495e", ...o });

/** M1: frozen sea bass fillets and farmed caviar from China by sea, under a letter of credit, on a paper bill (CFR); from
 * China, not the EU: Russia's food embargo bars the EU's fish (Указ 560, ПП 778) */
const FISH = {
  key: "fish", goods: "Frozen sea bass fillets and caviar", importer: C.KOLOS, payment: /Letter of credit/, bill: /^Paper bill of lading/, mode: /^Sea$/, incoterm: "CFR Saint Petersburg", currency: "RUB", post: "spb",
  supplier: supplier({ name: "Qingdao Haiyang Aquatic Foods Co., Ltd.", email: "export@haiyangaquatic.example", country: "CN", contact: "Liu Yang", addr: ["No. 18 Haier Road, Laoshan District", "Qingdao, Shandong 266061, China"], reg: "91370212MA3C4R7X2K",
    bank: { name: "Bank of China, Qingdao branch", bic: "BKCHCNBJ500", account: "2236 0418 7720 4471" } }),
  forwarder: { name: "Qingdao Bluesea Logistics Co., Ltd.", email: "docs@bluesealogistics.example", country: "CN", contact: "Wang Fang", role: "Documentation", color: "#16506b", addr: ["No. 7 Xianggang Middle Road, Shinan District", "Qingdao, Shandong 266071, China"], reg: "91370202MA3D8K1W5P" },
  pol: "Qingdao", place: "Qingdao", vessel: "SINO STAR", voyage: "SS2649W", container: "TGHU8412207", seal: "CN4471802", bl: "BLS26QDS0418",
  lines: [
    { desc: "Frozen sea bass fillets (Lateolabrax maculatus), skin on, IQF, 10 kg cartons", hs: "0304898000", qty: 12000, unit: "kg", price: 864.8, origin: "CN", packages: 1200, net: 12000, gross: 13080, batch: "CN-SB-2609-22", producedDays: -12, expiresDays: 540 },
    { desc: "Oscietra caviar, farmed Acipenser gueldenstaedtii, 50 g tins", hs: "1604310000", qty: 40, unit: "kg", price: 151800, origin: "CN", packages: 8, net: 40, gross: 62, batch: "CN-CV-2609-03", producedDays: -20, expiresDays: 120 },
  ],
  lc: { ref: "GB-ILC-26-007402", bank: C.BANKS.gorizont, latestDays: 12, expiryDays: 40 },
  certs: { health: "GACC-HC-26-370418", healthRef: "GACC-370418-QD", cites: "CN-CITES-26-B0417", temp: "BLS-REEFER-0418", permit: "RSN-FIP-26-20418" },
};

/** M2 (planted defects): laptops and split air conditioners from China by sea, documents against acceptance, the
 * importer's forwarder issuing its house eBL in Sila (FOB) */
const TECH = {
  // (the codes alone settle the conformity lists: nothing asks what the goods are)
  key: "tech", goods: "Laptops and split air conditioners", importer: C.PROSTOR, payment: /^Documentary collection/, bill: /^Electronic bill of lading/, mode: /^Sea$/, incoterm: "FOB Shenzhen", currency: "RUB", post: "spb",
  supplier: supplier({ name: "Shenzhen Huaxin Digital Technology Co., Ltd.", email: "export@huaxindigital.example", country: "CN", contact: "Zhang Wei", addr: ["Building 6, Bao'an Tech Park", "Shenzhen, Guangdong 518101, China"], reg: "91440300MA5EQ2K81R",
    bank: { name: "South China Merchants Bank, Shenzhen branch", bic: "SCMBCNSZ", account: "7559 1234 5678 0012" } }),
  forwarder: { name: "ООО «Нева Фрейт»", email: "ops@nevafreight.example", country: "RU", contact: "Юрий Банников", role: "Руководитель отдела операций", color: "#24526e", addr: ["ул. Портовая, д. 31", "Санкт-Петербург, Россия"], reg: "ОГРН 1127847455900" },
  pol: "Shekou, Shenzhen", place: "Shenzhen", vessel: "OOCL BRISBANE", voyage: "061W", container: "OOLU7720416", seal: "CN8812041", bl: "GCF26SZX0631", booking: "GCF-BK-0631",
  lines: [
    { desc: "Laptop computer, 14 inch, Core i5, 16 GB, 512 GB SSD", hs: "8471300000", qty: 500, unit: "pcs", price: 31120, origin: "CN", model: "HX-BOOK-14I5", packages: 100, net: 900, gross: 1150 },
    { desc: "Split air conditioner, 18,000 BTU, R32, inverter", hs: "8415109000", qty: 200, unit: "set", price: 4880, origin: "CN", model: "HX-AC-18R32", packages: 400, net: 7600, gross: 8800 },
  ],
  collection: { bank: C.BANKS.cbr, tenorDays: 90, da: true },
  certs: { conformity: "04411" },
  // what the documents get wrong, as printed and typed: the laptops' line amount (500 × 31 120 ₽ is 15 560 000 ₽, the
  // invoice says 14 760 000 ₽), the packing list's package count against the bill (520 against 500), the conformity
  // document lapsed before shipment, and the air conditioners declared at 4 880 ₽ a set
  defects: { lineValue: 14760000, plPackages: [120, 400], conformityValidDays: -20 },
};

/** M3: an agricultural pesticide from Germany by sea, open account, sea waybill, CIF */
const PESTICIDE = {
  key: "pesticide", goods: "Agricultural fungicide", importer: RIMAL, payment: /open account/i, bill: /^Sea waybill/, mode: /^Sea$/, incoterm: "CIF Saint Petersburg", currency: "RUB", post: "spb",
  supplier: supplier({ name: "Rheinland Agrochemie GmbH", email: "export@rheinlandagro.example", country: "DE", contact: "Stefan Krause", addr: ["Chemiepark Knapsack, Building 412", "50354 Hürth, Germany"], reg: "HRB 77120 (Amtsgericht Köln)",
    bank: { name: "Rheinische Handelsbank AG, Cologne", bic: "RHHBDEFF", account: "DE65 3704 0044 0532 0177 00" } }),
  pol: "Hamburg", place: "Hamburg", vessel: "HAPAG BERLIN EXPRESS", voyage: "024E", container: "HLXU6610234", seal: "DE5520419", bl: "HLCUHAM260418",
  lines: [{ desc: "Fungicide, azoxystrobin 250 g/L SC, 20 L drums", hs: "3808928000", qty: 8000, unit: "L", price: 1306.4, origin: "DE", packages: 400, net: 8800, gross: 9520 }],
  certs: { permit: "RSN-PIP-26-31877", sds: "RAC-SDS-AZX250-v7", coa: "RAC-COA-26-55102", ins: "ALZ-MC-26-881204" },
};

/** M4: live sheep and their feed from Romania by sea, paid in advance, on a paper bill (CFR) */
const SHEEP = {
  key: "sheep", goods: "Live sheep and feed", importer: RIMAL, payment: /^Advance payment/, bill: /^Paper bill of lading/, mode: /^Sea$/, incoterm: "CFR Saint Petersburg", currency: "RUB", post: "spb",
  supplier: supplier({ name: "Dobrogea Livestock Export S.R.L.", email: "export@dobrogealivestock.example", country: "RO", contact: "Andrei Popescu", addr: ["Str. Portului 22", "905700 Năvodari, Constanța, Romania"], reg: "J13/1877/2011",
    bank: { name: "Banca Dobrogei S.A., Constanța", bic: "BDOBROBU", account: "RO28 BDOB 1000 0001 2345 6789" } }),
  forwarder: { name: "Midia Maritime Agency S.R.L.", email: "ops@midiamaritime.example", country: "RO", contact: "Elena Ionescu", role: "Operations", color: "#2a4d69", addr: ["Port Midia, Gate 2", "905700 Năvodari, Romania"], reg: "J13/2210/2014" },
  pol: "Midia", place: "Midia", vessel: "MV AL SALAM LIVESTOCK", voyage: "26-14", bl: "MMA26MID0141",
  lines: [
    { desc: "Live sheep for slaughter, Merino crossbreed rams", hs: "0104108000", qty: 4200, unit: "head", price: 14560, origin: "RO", packages: 4200, net: 189000, gross: 189000 },
    { desc: "Livestock feed pellets of vegetable origin, 50 kg bags (voyage feed)", hs: "2309909609", qty: 60000, unit: "kg", price: 33.6, origin: "RO", packages: 1200, net: 60000, gross: 60600 },
  ],
  certs: { vet: "ANSVSA-VC-26-30418", phyto: "ANSVSA-PC-26-11872", permit: "RSN-AIP-26-08821", master: "ALSALAM-MR-26-14" },
};

/** M5: medicines from Jordan by air, paid in advance, CPT */
const MEDICINE = {
  key: "medicine", goods: "Antibiotic tablets", importer: SHIFA, payment: /^Advance payment/, mode: /^Air$/, incoterm: "CPT Sheremetyevo Airport", currency: "RUB", post: "airport", etdDays: 0,
  supplier: supplier({ name: "Levant Pharma Manufacturing Co.", email: "export@levantpharma.example", country: "JO", contact: "Rami Haddad", addr: ["Sahab Industrial Estate, Street 4", "Amman 11512, Jordan"], reg: "JO-CCD-118204",
    bank: { name: "Amman Commercial Bank, Sahab branch", bic: "ACBKJOAX", account: "JO68 ACBK 0010 0000 0001 2345 6789 01" } }),
  forwarder: { name: "Petra Air Cargo Services", email: "air@petracargo.example", country: "JO", contact: "Lina Khoury", role: "Air export", color: "#6a3d2a", addr: ["Queen Alia Airport Cargo Village, Unit 14", "Amman, Jordan"], reg: "JO-CCD-220917" },
  pol: "Amman (AMM)", place: "Amman", flight: "RJ 642", awb: "512-33018845", agent: "Royal Jordanian Cargo, Russia",
  lines: [{ desc: "Amoxicillin and clavulanic acid 875/125 mg tablets, packs of 14", hs: "3004100005", qty: 60000, unit: "pack", price: 172, origin: "JO", packages: 120, net: 1980, gross: 2310, batch: "LPM-AC-2609-17", producedDays: -40, expiresDays: 690 }],
  certs: { coa: "LPM-COA-26-0917", coo: "ACI-AO-26-55102" },
};

/** M6 (planted defects): dates and tomatoes from Iran by road through Armenia and Georgia, documents against payment, DAP Verkhny Lars */
const PRODUCE = {
  key: "produce", goods: "Dates and fresh tomatoes", importer: C.KOLOS, payment: /^Documentary collection/, mode: /^(Land|Road)/, incoterm: "DAP Verkhny Lars", currency: "RUB", post: "verkhny_lars", etdDays: -3,
  supplier: supplier({ name: "Tabriz Green Valley Agro Co.", email: "export@tabrizgreenvalley.example", country: "IR", contact: "Reza Hosseini", addr: ["Shahid Beheshti Industrial Estate, Unit 41", "Tabriz, East Azerbaijan, Iran"], reg: "Tabriz Registry 52877",
    bank: { name: "Tabriz Export Development Bank", bic: "TEDBIRTH", account: "IR48 0190 0000 0010 2287 7120 01" } }),
  forwarder: { name: "Aras Overland Transport Co.", email: "dispatch@arasoverland.example", country: "IR", contact: "Hossein Karimi", role: "Dispatch", color: "#4a5d23", addr: ["Truck Terminal, Jolfa Road", "Tabriz, Iran"], reg: "Tabriz Registry 41855" },
  pol: "Tabriz", place: "Tabriz", truck: "IR 23 B 441 55", cmr: "AOT-CMR-26-44187",
  lines: [
    { desc: "Mazafati dates, fresh, 5 kg cartons", hs: "0804100000", qty: 18000, unit: "kg", price: 232, origin: "IR", packages: 3600, net: 18000, gross: 19800, batch: "TG-MZ-2609-41", producedDays: -15, expiresDays: 350 },
    { desc: "Fresh tomatoes, grade 1, 6 kg crates", hs: "0702000007", qty: 6000, unit: "kg", price: 68, origin: "IR", packages: 1000, net: 6000, gross: 6900, batch: "TG-TM-2610-02", producedDays: -4, expiresDays: 12 },
  ],
  collection: { bank: C.BANKS.cbr },
  certs: { health: "IFDA-HC-26-77120", healthRef: "IFDA-77120-TB", phyto: "PPO-PC-26-31877", permit: "RSN-PIP-26-31922", coo: "TCCIMA-A-26-118870" },
  // the CMR names another consignee, the health certificate lists other batches than the packing list, the tomatoes
  // came from Egypt yet go on the certificate of origin, and the health certificate is dated the day after the truck left
  defects: { cmrConsignee: "Kolos Trading House LLC", hcBatches: "TG-MZ-2608-19, TG-TM-2609-27", tomatoOrigin: "EG", hcLateDays: 1 },
};

/** M7: frozen chicken from Brazil by sea, documents against payment, paper bill (CFR) */
const CHICKEN = {
  key: "chicken", goods: "Frozen chicken breasts", importer: C.KOLOS, payment: /^Documentary collection/, bill: /^Paper bill of lading/, mode: /^Sea$/, incoterm: "CFR Saint Petersburg", currency: "RUB", post: "spb",
  supplier: supplier({ name: "Avícola Serra Gaúcha Ltda.", email: "export@avicolaserra.example", country: "BR", contact: "Fernanda Souza", addr: ["Rodovia BR-116, km 142", "Caxias do Sul, RS 95010-000, Brazil"], reg: "CNPJ 08.415.229/0001-77",
    bank: { name: "Banco Gaúcho de Comércio, Caxias do Sul", bic: "BGCOBRRS", account: "BR15 0000 0000 0000 1093 2840 814P2" } }),
  forwarder: { name: "Itajaí Reefer Logistics Ltda.", email: "docs@itajaireefer.example", country: "BR", contact: "Paulo Mendes", role: "Documentation", color: "#1d5f3b", addr: ["Rua Blumenau 880", "Itajaí, SC 88305-101, Brazil"], reg: "CNPJ 12.553.880/0001-40" },
  pol: "Itajaí", place: "Itajaí", agent: "Kronshtadt Marine Agencies", vessel: "CMA CGM AMAZONIA", voyage: "0ME3RW", container: "CGMU5520878", seal: "BR7720411", bl: "IRL26ITJ0882",
  lines: [{ desc: "Frozen chicken breasts, boneless, skinless, 2 kg bags, 12 kg cartons", hs: "0207141009", qty: 26000, unit: "kg", price: 212, origin: "BR", packages: 2166, net: 26000, gross: 27300, batch: "ASG-FB-2609-88", producedDays: -18, expiresDays: 345 }],
  collection: { bank: C.BANKS.gorizont },
  certs: { health: "MAPA-CSI-26-118804", healthRef: "SIGSIF-118804-BR", halal: "FAMBRAS-HC-26-30418", temp: "IRL-REEFER-0882" },
};

/** M8: ground red pepper from India by sea, open account, sea waybill (CFR) */
const PEPPER = {
  key: "pepper", goods: "Ground red chilli pepper", importer: C.KOLOS, payment: /open account/i, bill: /^Sea waybill/, mode: /^Sea$/, incoterm: "CFR Saint Petersburg", currency: "RUB", post: "spb",
  supplier: supplier({ name: "Guntur Spice Mills Pvt. Ltd.", email: "export@gunturspice.example", country: "IN", contact: "Srinivas Rao", addr: ["Plot 44, Spices Park", "Guntur, Andhra Pradesh 522019, India"], reg: "U15490AP2008PTC058214",
    bank: { name: "Andhra Traders Bank, Guntur", bic: "ATBKINBB", account: "6012 0045 8812 03" } }),
  forwarder: { name: "Coromandel Shipping Services Pvt. Ltd.", email: "docs@coromandelship.example", country: "IN", contact: "Lakshmi Iyer", role: "Documentation", color: "#7a2f1f", addr: ["Harbour Road 12", "Chennai 600001, India"], reg: "U63010TN2012PTC086551" },
  pol: "Chennai", place: "Chennai", vessel: "X-PRESS ANNAPURNA", voyage: "26011W", container: "XPSU2210442", seal: "IN4418812", bl: "CSS26MAA0447",
  lines: [{ desc: "Ground red chilli pepper, Teja S17, 25 kg bags", hs: "0904220000", qty: 15000, unit: "kg", price: 308, origin: "IN", packages: 600, net: 15000, gross: 15360, batch: "GSM-RC-2609-55", producedDays: -30, expiresDays: 520 }],
  certs: { health: "SBI-HC-26-55120", healthRef: "SBI-55120-GNT", coa: "EIA-COA-26-30477" },
};

/** M9: refrigerators from Turkey by sea under a letter of credit, an eBL the line issues in Sila (CIF); the broker opens
 * it for its client */
const FRIDGES = {
  key: "fridges", goods: "Household refrigerators", importer: C.MAYAK, payment: /Letter of credit/, bill: /^Electronic bill of lading/, mode: /^Sea$/, incoterm: "CIF Saint Petersburg", currency: "RUB", post: "spb",
  supplier: supplier({ name: "Ege Beyaz Eşya Sanayi A.Ş.", email: "export@egebeyaz.example", country: "TR", contact: "Mehmet Yılmaz", addr: ["Atatürk Organize Sanayi Bölgesi, 10007 Sk. No: 8", "35620 Çiğli, İzmir, Turkey"], reg: "Izmir Trade Registry 188204",
    bank: { name: "Ege Ticaret Bankası A.Ş., İzmir", bic: "ETBKTRIS", account: "TR33 0006 1005 1978 6457 8413 26" } }),
  pol: "Izmir (Alsancak)", place: "Izmir", vessel: "ASCL AEGEAN", voyage: "26E14", container: "ASCU4471105", seal: "TR5520871",
  lines: [{ desc: "Refrigerator, two doors, 450 L, R600a, A++", hs: "8418211000", qty: 220, unit: "pcs", price: 21440, origin: "TR", model: "EBE-NF450", packages: 220, net: 14300, gross: 15620 }],
  lc: { ref: "GB-ILC-26-007455", bank: C.BANKS.gorizont, latestDays: 14, expiryDays: 45 },
  certs: { conformity: "20418", ins: "ANA-MC-26-55120" },
};

/** M10: sunscreen from France by air, open account, the importer's own forwarder (FCA) */
const SUNSCREEN = {
  // the conformity lists' rows the goods are the products of, as the declarant says (the code alone doesn't settle them)
  listed: [/009\/2011/],
  key: "sunscreen", goods: "Sunscreen lotion", importer: SHIFA, payment: /open account/i, mode: /^Air$/, incoterm: "FCA Paris CDG", currency: "RUB", post: "airport",
  supplier: supplier({ name: "Laboratoires Soleil d'Azur SAS", email: "export@soleildazur.example", country: "FR", contact: "Claire Martin", addr: ["12 Avenue des Pins", "06600 Antibes, France"], reg: "RCS Antibes 812 204 118",
    bank: { name: "Banque Provençale de Commerce, Antibes", bic: "BPCOFRPP", account: "FR76 3000 4000 0312 3456 7890 143" } }),
  forwarder: { name: "ООО «Шереметьево Эйр Логистикс»", email: "air@sheremetyevo-air.example", country: "RU", contact: "Артем Рыбаков", role: "Авиаимпорт", color: "#3c4f7a", addr: ["Аэропорт Шереметьево, Карго-сити, стр. 7", "Химки, Московская обл., Россия"], reg: "ОГРН 1127847449124" },
  pol: "Paris (CDG)", place: "Paris", flight: "KU 104", awb: "229-41188206",
  lines: [{ desc: "Sunscreen lotion SPF 50, 200 ml tubes", hs: "3304990000", qty: 24000, unit: "pcs", price: 358.8, origin: "FR", packages: 500, net: 5520, gross: 6100, batch: "SDA-SPF50-2609-04", producedDays: -25, expiresDays: 900 }],
  certs: { coa: "SDA-COA-26-0904" },
};

const FILES = [FISH, TECH, PESTICIDE, SHEEP, MEDICINE, PRODUCE, CHICKEN, PEPPER, FRIDGES, SUNSCREEN];

// ---------------------------------------------------------------- the terms and bills the ten leave out (MATRIX=<key>)

/** M11: office chairs from China by sea, open account, ex works: the importer's forwarder collects them at the
 * factory and ships them on a straight bill naming Prostor, surrendered at origin (a telex release) */
const CHAIRS = {
  key: "chairs", goods: "Office swivel chairs", importer: C.PROSTOR, payment: /open account/i, bill: /^Paper bill of lading/, mode: /^Sea$/, incoterm: "EXW Foshan", currency: "RUB", post: "spb", originals: "telex",
  supplier: supplier({ name: "Foshan Shunde Meiya Seating Co., Ltd.", email: "export@meiyaseating.example", country: "CN", contact: "Huang Li", addr: ["No. 8 Longzhou Road, Longjiang Town", "Shunde, Foshan, Guangdong 528318, China"], reg: "91440606MA4UQ7X21K",
    bank: { name: "Pearl River Commercial Bank, Shunde branch", bic: "PRCBCNGS", account: "4400 1234 5678 9012" } }),
  forwarder: { name: "ООО «Морской Фрейт Сервис»", email: "ops@morskoyfreight.example", country: "RU", contact: "Никита Васильев", role: "Руководитель отдела операций", color: "#1f4e79", addr: ["ул. Портовая, д. 12", "Санкт-Петербург, Россия"], reg: "ОГРН 1127847461202" },
  pol: "Nansha, Guangzhou", place: "Foshan", vessel: "COSCO SHIPPING ROSE", voyage: "072W", container: "CSNU6620415", seal: "CN4471209", bl: "ABF26NSA0731",
  lines: [{ desc: "Office swivel chair, mesh back, adjustable height, nylon five-star base", hs: "9401390000", qty: 600, unit: "pcs", price: 3080, origin: "CN", packages: 600, net: 7800, gross: 9000 }],
};

/** M12: distribution transformers from Turkey, free alongside ship at Mersin, break bulk, under a letter of credit;
 * the broker opens the file for its client */
const TRANSFORMERS = {
  key: "transformers", goods: "Distribution transformers", importer: C.MAYAK, payment: /Letter of credit/, bill: /^Paper bill of lading/, mode: /^Sea$/, incoterm: "FAS Mersin", currency: "RUB", post: "spb",
  supplier: supplier({ name: "Anadolu Trafo Elektrik Sanayi A.Ş.", email: "export@anadolutrafo.example", country: "TR", contact: "Burak Demir", addr: ["Ankara Sincan Organize Sanayi Bölgesi, 2. Cadde No: 14", "06935 Sincan, Ankara, Turkey"], reg: "Ankara Trade Registry 220417",
    bank: { name: "Anadolu Ticaret Bankası A.Ş., Ankara", bic: "ATBKTRIS", account: "TR29 0006 4000 0011 2345 6789 01" } }),
  forwarder: { name: "ООО «Нева Хэвилифт Логистикс»", email: "projects@nevaheavylift.example", country: "RU", contact: "Константин Сидоров", role: "Проектные грузы", color: "#5a3e1b", addr: ["Морской порт Санкт-Петербург, ворота 4, оф. 21", "Санкт-Петербург, Россия"], reg: "ОГРН 1127847457737" },
  pol: "Mersin", place: "Mersin", vessel: "BBC MERSIN", voyage: "26-07", bl: "GHL26MER0207",
  lines: [{ desc: "Oil-immersed distribution transformer, 1,000 kVA, 11/0.433 kV", hs: "8504221000", qty: 6, unit: "pcs", price: 1692800, origin: "TR", model: "AT-ONAN-1000", packages: 6, net: 15600, gross: 16800 }],
  lc: { ref: "GB-ILC-26-007488", bank: C.BANKS.gorizont, latestDays: 14, expiryDays: 45 },
};

/** M13: blood glucose test strips from Germany by air under a letter of credit, carriage and insurance paid (CIP) */
const STRIPS = {
  key: "strips", goods: "Blood glucose test strips", device: true, importer: SHIFA, payment: /Letter of credit/, mode: /^Air$/, incoterm: "CIP Sheremetyevo Airport", currency: "RUB", post: "airport",
  supplier: supplier({ name: "Rhein-Diagnostik GmbH", email: "export@rheindiagnostik.example", country: "DE", contact: "Anna Schneider", addr: ["Industriestraße 40", "68169 Mannheim, Germany"], reg: "HRB 718204 (Amtsgericht Mannheim)",
    bank: { name: "Kurpfälzische Handelsbank AG, Mannheim", bic: "KPHBDEMM", account: "DE59 6705 0505 0038 1277 00" } }),
  forwarder: { name: "Main Air Cargo GmbH", email: "export@mainaircargo.example", country: "DE", contact: "Tobias Wolf", role: "Air export", color: "#3a4a6b", addr: ["Cargo City Süd, Building 532", "60549 Frankfurt am Main, Germany"], reg: "HRB 99120 (Amtsgericht Frankfurt)" },
  pol: "Frankfurt (FRA)", place: "Frankfurt", flight: "LH 8226", awb: "020-55128846",
  lines: [{ desc: "Blood glucose test strips, 50 strips per vial", hs: "3822190009", qty: 40000, unit: "pack", price: 441.6, origin: "DE", packages: 200, net: 1200, gross: 1450, batch: "RD-GS-2609-12", producedDays: -30, expiresDays: 540 }],
  lc: { ref: "GB-ILC-26-007512", bank: C.BANKS.gorizont, latestDays: 10, expiryDays: 30 },
  certs: { coa: "RD-COA-26-1209", ins: "MRV-AC-26-44120" },
};

/** M14: bottled mineral water from Türkiye by road through Georgia, open account, delivered at place unloaded (DPU) at the importer's warehouse */
const WATER = {
  // the conformity lists' rows the goods are the products of, as the declarant says (the code alone doesn't settle them)
  listed: [/044\/2017/],
  key: "water", goods: "Bottled mineral water", importer: C.KOLOS, payment: /open account/i, mode: /^(Land|Road)/, incoterm: "DPU Saint Petersburg", currency: "RUB", post: "verkhny_lars", etdDays: -3,
  supplier: supplier({ name: "Kaçkar Kaynak Suları A.Ş.", email: "export@kackarkaynak.example", country: "TR", contact: "Selin Aydın", addr: ["Organize Sanayi Bölgesi, 2. Cadde No. 8", "53100 Rize, Türkiye"], reg: "Rize Trade Registry 30417",
    bank: { name: "Black Sea Commercial Bank, Rize branch", bic: "BSCBTRIS", account: "TR74 0003 3123 4567 8901 2345 67" } }),
  forwarder: { name: "Karadeniz Road Freight Ltd. Şti.", email: "dispatch@karadenizfreight.example", country: "TR", contact: "Burak Şahin", role: "Dispatch", color: "#2f5d50", addr: ["Truck Terminal, Sahil Yolu", "61000 Trabzon, Türkiye"], reg: "Trabzon Trade Registry 28812" },
  pol: "Rize", place: "Rize", truck: "53 KR 4412", cmr: "KRF-CMR-26-30417",
  lines: [{ desc: "Natural mineral water, still, 500 ml PET bottles, 24 per carton", hs: "2201101100", qty: 4000, unit: "carton", price: 285.2, origin: "TR", packages: 4000, net: 48000, gross: 50400, batch: "KK-MW-2610-05", producedDays: -6, expiresDays: 360 }],
  certs: { health: "TOB-HC-26-2210", healthRef: "TOB-2210-HC" },
};

/** M15: eau de parfum from France by air, paid in advance, delivered duty paid (DDP) */
const PERFUME = {
  // the conformity lists' rows the goods are the products of, as the declarant says (the code alone doesn't settle them)
  listed: [/«Духи/],
  key: "perfume", goods: "Eau de parfum", importer: SHIFA, payment: /^Advance payment/, mode: /^Air$/, incoterm: "DDP Moscow", currency: "RUB", post: "airport", etdDays: 0,
  supplier: supplier({ name: "Parfums de Grasse SARL", email: "export@parfumsdegrasse.example", country: "FR", contact: "Sophie Laurent", addr: ["18 Route de Cannes", "06130 Grasse, France"], reg: "RCS Grasse 502 118 204",
    bank: { name: "Banque Azuréenne de Commerce, Grasse", bic: "BAZCFRPP", account: "FR15 3008 7334 0012 3456 7890 112" } }),
  forwarder: { name: "Riviera Air Fret SAS", email: "export@rivieraairfret.example", country: "FR", contact: "Julien Morel", role: "Air export", color: "#5b3a6e", addr: ["Zone de Fret, Bâtiment 3", "06200 Nice, France"], reg: "RCS Nice 811 220 417" },
  pol: "Paris (CDG)", place: "Grasse", flight: "EK 9442", awb: "176-44188200",
  lines: [{ desc: "Eau de parfum, 100 ml spray bottles", hs: "3303001000", qty: 6000, unit: "pcs", price: 1978, origin: "FR", packages: 125, net: 1260, gross: 1480, batch: "PDG-EDP-2609-08", producedDays: -40, expiresDays: 1080 }],
  certs: { coa: "PDG-COA-26-0908" },
};

/** M16: olive oil from Türkiye by road through Georgia under a documentary collection, documents against acceptance (CPT) */
const OLIVEOIL = {
  key: "oliveoil", goods: "Extra virgin olive oil", importer: C.KOLOS, payment: /^Documentary collection/, mode: /^(Land|Road)/, incoterm: "CPT Verkhny Lars", currency: "RUB", post: "verkhny_lars", etdDays: -4,
  supplier: supplier({ name: "Ayvalık Zeytinyağı Sanayi A.Ş.", email: "export@ayvalikzeytin.example", country: "TR", contact: "Mert Öztürk", addr: ["Küçükköy Sanayi Sitesi, No. 14", "10400 Ayvalık, Balıkesir, Türkiye"], reg: "Ayvalık Trade Registry 1877",
    bank: { name: "Aegean Trade Bank, Ayvalık branch", bic: "AGTBTRIS", account: "TR21 0002 0000 0003 1877 0000 01" } }),
  forwarder: { name: "Ege Overland Transport Ltd. Şti.", email: "dispatch@egeoverland.example", country: "TR", contact: "Can Demir", role: "Dispatch", color: "#56602a", addr: ["Kemalpaşa Logistics Centre, Block 2", "35730 İzmir, Türkiye"], reg: "İzmir Trade Registry 288120" },
  pol: "Ayvalık", place: "Ayvalık", truck: "10 AYV 288", cmr: "EOT-CMR-26-11872",
  lines: [{ desc: "Extra virgin olive oil, 1 L glass bottles, 12 per carton", hs: "1509200000", qty: 14400, unit: "L", price: 496, origin: "TR", packages: 1200, net: 13200, gross: 19800, batch: "AZ-EV-2610-03", producedDays: -20, expiresDays: 540 }],
  collection: { bank: C.BANKS.cbr, tenorDays: 60, da: true },
  certs: { health: "TOB-HC-26-41187", healthRef: "TOB-41187-AY" },
};

/** M17: camera drones from China by air, open account, CPT: restricted goods the Ministry of Interior approves */
const DRONES = {
  key: "drones", goods: "Camera drones", importer: C.PROSTOR, payment: /open account/i, mode: /^Air$/, incoterm: "CPT Sheremetyevo Airport", currency: "RUB", post: "airport", etdDays: 0,
  supplier: supplier({ name: "Shenzhen Skyward Robotics Co., Ltd.", email: "export@skywardrobotics.example", country: "CN", contact: "Li Na", addr: ["Floor 9, Building B, Nanshan iPark", "Shenzhen, Guangdong 518057, China"], reg: "91440300MA5FT8L22X",
    bank: { name: "South China Merchants Bank, Nanshan branch", bic: "SCMBCNSZ", account: "7559 8812 0417 3301" } }),
  forwarder: { name: "Bao'an Air Logistics Co., Ltd.", email: "air@baoanairlog.example", country: "CN", contact: "Wang Fang", role: "Air export", color: "#7a2e2e", addr: ["Shenzhen Airport Logistics Park, Block 6", "Shenzhen, Guangdong 518128, China"], reg: "91440300MA5DK4R13P" },
  pol: "Shenzhen (SZX)", place: "Shenzhen", flight: "EK 9881", awb: "176-39205773",
  lines: [{ desc: "Quadcopter drone with 4K camera, 249 g, with remote controller", hs: "8806210001", qty: 300, unit: "pcs", price: 21200, origin: "CN", model: "SKW-MINI4K", packages: 50, net: 210, gross: 380 }],
};

const MORE = [CHAIRS, TRANSFORMERS, STRIPS, WATER, PERFUME, OLIVEOIL, DRONES];

// ---------------------------------------------------------------- the user's second pack (scripts/packs/user-6-10.cjs), run when named
// (its parties, goods, codes, routes, terms and picks; the importer and the banks the matrix world's own: Prostor in
// Moscow for the pack's Moscow importer, Zdorovye for the cosmetics and the medical device; every address .example)

/** the importer's forwarder in the pack's files 7 and 10 (FCA): by sea and on by rail under its FIATA FBL, and by air */
const SEVPUT = { name: "ООО «Северный путь Логистик»", email: "ops@sevput-logistics.example", country: "RU", contact: "Ирина Лебедева", role: "Руководитель отдела мультимодальных перевозок", color: "#2b5d5d",
  addr: ["Лиговский пр., д. 50, лит. Е", "Санкт-Петербург, Россия"], reg: "ОГРН 1127847462318" };

/** P6: bed linen and towels from Türkiye by road through Georgia, entering at Verkhny Lars and on under customs transit to
 * the Lvovsky customs post (Moscow region), where they are declared; CPT Moscow, documents against payment, CMR */
const LINEN = {
  listed: [/017\/2011/],
  key: "linen", goods: "Bed linen and terry towels", importer: C.PROSTOR, payment: /^Documentary collection/, mode: /^(Land|Road)/, incoterm: "CPT Moscow", currency: "USD", post: "lvovsky", etdDays: -3,
  supplier: supplier({ name: "Uludağ Ev Tekstili San. ve Tic. A.Ş.", email: "export@uludag-ev.example", country: "TR", contact: "Emre Kaya", addr: ["Demirtaş Organize Sanayi Bölgesi, Mavi Cadde No: 7", "Osmangazi, Bursa, Türkiye"], reg: "Bursa Trade Registry 74120",
    bank: { name: "Marmara Ticaret Bankası A.Ş., Bursa Branch", bic: "MRTBTRIS", account: "TR88 0012 3000 0000 4410 0987 15" } }),
  forwarder: { name: "Marmara Uluslararası Nakliyat Ltd. Şti.", email: "trucks@marmara-nakliyat.example", country: "TR", contact: "Kemal Doğan", role: "Dispatch", color: "#5b4a1f", addr: ["Nilüfer Organize Sanayi Bölgesi, 12. Sokak No: 4", "Nilüfer, Bursa, Türkiye"], reg: "Bursa Trade Registry 61204" },
  pol: "Bursa", place: "Bursa", to: "Lvovsky customs post 10132110 (Moscow region)", truck: "16 MRN 482", trailer: "16 MRT 117", driver: "Serkan Aydın", cmr: "TR-CMR-26-80614", seal: "RU 10803040 0412873",
  // the transit declaration registered at the post the truck entered the Union by, for the leg to the post inland (ТК ЕАЭС ст. 142 п. 3 пп. 2)
  transit: { at: "Таможенный пост МАПП Верхний Ларс", code: "10803040", country: "RU" },
  lines: [
    { desc: "Cotton bed linen sets, printed sateen, double (duvet cover, sheet, 2 pillowcases)", hs: "6302210000", qty: 2400, unit: "pcs", price: 14.8, origin: "TR", packages: 240, net: 3840, gross: 4080 },
    { desc: "Cotton terry towels, 70 x 140 cm, 500 g/m2", hs: "6302600000", qty: 6000, unit: "pcs", price: 3.95, origin: "TR", packages: 150, net: 2940, gross: 3120 },
  ],
  collection: { bank: C.BANKS.gorizont },
  certs: { conformity: "08061" },
};

/** P7: LED panels and bulbs from China by sea to Saint Petersburg and on by rail under customs transit to Moscow (Khovrino):
 * a sea file declared at the station inland, on the line's bill of lading, the importer's forwarder booking it (FCA),
 * under a letter of credit (the owner, 22 December: the transport chosen at the opening decides the documents) */
const LED = {
  key: "led", goods: "LED panel lights and bulbs", importer: C.PROSTOR, payment: /Letter of credit/, bill: /^Paper bill of lading/, mode: /^Sea$/, incoterm: "FCA Ningbo", currency: "USD", post: "moscow_rail",
  supplier: supplier({ name: "Ningbo Everbright Lighting Co., Ltd.", email: "export@everbright-light.example", country: "CN", contact: "Chen Wei", addr: ["No. 88 Mingzhou Road, Beilun District", "Ningbo, Zhejiang, China"], reg: "91330206MA2H7K3L5Q",
    bank: { name: "Bank of China, Ningbo Branch", bic: "BKCHCNBJ92A", account: "3578 5812 0461 9902" } }),
  forwarder: SEVPUT,
  pol: "Ningbo", place: "Ningbo", to: "Moscow, Khovrino station (Moscow Railway)", vessel: "PEARL HORIZON", voyage: "2656W", container: "SPLU2656618, SPLU2656773", seal: "SP2656611, SP2656612", bl: "SPL-BL-26-0807",
  // (filed by the forwarder at the port the goods entered the Union by, for the rail leg on: ТК ЕАЭС ст. 143 п. 3)
  transit: { at: "Турухтанный таможенный пост", code: "10216100", country: "RU" },
  lines: [
    { desc: "LED panel lights 600 x 600 mm, 40 W, 4000 K", hs: "9405420039", qty: 3000, unit: "pcs", price: 30.5, origin: "CN", packages: 300, net: 6600, gross: 7500 },
    { desc: "LED bulbs E27, 10 W, 3000 K", hs: "8539520009", qty: 48000, unit: "pcs", price: 0.82, origin: "CN", packages: 400, net: 4320, gross: 5200 },
  ],
  lc: { ref: "GB-ILC-26-007520", bank: C.BANKS.gorizont, latestDays: 10, expiryDays: 45 },
  certs: { conformity: "08071" },
};

/** P8: household refrigerators made in Türkiye, released for domestic consumption in Belarus and sold from Minsk, by road
 * to Moscow, CPT, open account in roubles: goods of the Union, declared to no customs. The importer gives no broker such
 * a file, but a broker opening it for its client runs it in the client's place, with no declaration (actions.ts
 * createShipment, union_no_broker) */
const UNIONFRIDGES = {
  key: "unionfridges", goods: "Household refrigerator-freezers (goods of the Union)", importer: C.PROSTOR, union: true, payment: /open account/i, mode: /^(Land|Road)/, incoterm: "CPT Moscow", currency: "RUB", etdDays: -2,
  supplier: supplier({ name: "ООО «БелТехноДом»", email: "sales@beltekhnodom.example", country: "BY", contact: "А. В. Ковальчук", role: "Директор", addr: ["ул. Тимирязева, д. 65Б, офис 301", "220035 Минск, Беларусь"], reg: "УНП 193847265",
    bank: { name: "ОАО «Минский торговый банк»", bic: "MTBKBY2X", account: "BY82 MTBK 3012 0000 0000 0478 5120" } }),
  forwarder: { name: "ООО «Свислочь Транс»", email: "dispatch@svisloch-trans.example", country: "BY", contact: "Ольга Мицкевич", role: "Диспетчер", color: "#3b4a6b", addr: ["ул. Солтыса, д. 187", "220070 Минск, Беларусь"], reg: "УНП 192736481" },
  // made in Türkiye, shipped from Belarus, where they were released for domestic consumption (procedure 40) under its customs' declaration
  from: "BY", released: { country: "BY", code: "06611" },
  pol: "Minsk", place: "Minsk", to: "Moscow", truck: "7712 AT-7", trailer: "A 3814 A-7", driver: "Сергей Лукашевич", cmr: "BY-CMR-26-08108",
  lines: [{ desc: "Household refrigerator-freezers, two-door, 340 l, No Frost, model EGE RF-340NF", hs: "8418102001", qty: 120, unit: "pcs", price: 38900, origin: "TR", model: "EGE RF-340NF", packages: 120, net: 7200, gross: 7920 }],
  certs: { conformity: "00471" },
};

/** P9: face cream and lipstick from China by air to Sheremetyevo, CPT, open account; the supplier's forwarder issues the air waybill */
const COSMETICS = {
  listed: [/009\/2011/],
  key: "cosmetics", goods: "Face cream and lipstick", importer: SHIFA, payment: /open account/i, mode: /^Air$/, incoterm: "CPT Sheremetyevo Airport", currency: "USD", post: "airport", etdDays: 0,
  supplier: supplier({ name: "Guangzhou Lanting Cosmetics Co., Ltd.", email: "export@lanting-cosmetics.example", country: "CN", contact: "Liu Fang", addr: ["No. 18 Huacheng Road, Huadu District", "Guangzhou, Guangdong, China"], reg: "91440114MA5CK8T21P",
    bank: { name: "Pearl Delta Commercial Bank, Guangzhou Branch", bic: "PDCBCNBG", account: "4402 1758 3301 2264" } }),
  forwarder: { name: "Guangzhou Skyline Air Logistics Co., Ltd.", email: "air@skyline-airlog.example", country: "CN", contact: "Huang Mei", role: "Air export", color: "#2b4f7a", addr: ["Cargo Terminal 2, Baiyun International Airport", "Guangzhou, China"], reg: "91440101MA59K2X41T" },
  pol: "Guangzhou (CAN)", place: "Guangzhou", flight: "CZ 7741", awb: "880-26097414",
  lines: [
    { desc: "Moisturising face cream, 50 ml jar", hs: "3304990000", qty: 12000, unit: "pcs", price: 2.15, origin: "CN", packages: 100, net: 840, gross: 960, batch: "GLC-FC-2611-07", producedDays: -40, expiresDays: 900 },
    { desc: "Matte lipstick, 3.5 g", hs: "3304100000", qty: 30000, unit: "pcs", price: 0.62, origin: "CN", packages: 50, net: 360, gross: 430, batch: "GLC-LS-2611-12", producedDays: -35, expiresDays: 1000 },
  ],
  certs: { coo: "CCPIT-GD-26-C-0809417" },
};

/** P10: influenza A/B rapid tests (in vitro diagnostics) from China by air, FCA Hangzhou, the importer's forwarder, paid in
 * advance: a medical device, Roszdravnadzor's registration certificate */
const IVD = {
  key: "ivd", goods: "Influenza A/B rapid test kits", device: true, importer: SHIFA, payment: /^Advance payment/, mode: /^Air$/, incoterm: "FCA Hangzhou", currency: "USD", post: "airport", etdDays: 0,
  supplier: supplier({ name: "Hangzhou Clearview Biotech Co., Ltd.", email: "export@clearview-bio.example", country: "CN", contact: "Zhang Min", addr: ["No. 568 Binkang Road, Binjiang District", "Hangzhou, Zhejiang, China"], reg: "91330108MA2KQ4D63W",
    bank: { name: "Qiantang Commercial Bank, Hangzhou Branch", bic: "QTCBCNBH", account: "3301 0400 1288 6175" } }),
  forwarder: SEVPUT,
  pol: "Hangzhou (HGH)", place: "Hangzhou", flight: "SU 3528", awb: "880-26103525",
  lines: [{ desc: "Influenza A/B antigen rapid test kits (lateral flow), 25 tests per kit, for in vitro diagnostic use", hs: "3822190009", qty: 5000, unit: "pcs", price: 4.6, origin: "CN", model: "CV-FluAB-25", packages: 100, net: 800, gross: 950, batch: "CV-FLU-2611-04", producedDays: -30, expiresDays: 540 }],
  certs: { regcert: "РЗН 2024/23187", regcertBy: "Federal Service for Surveillance in Healthcare (Roszdravnadzor)" },
};

const PACK = [LINEN, LED, UNIONFRIDGES, COSMETICS, IVD];

// ---------------------------------------------------------------- problems along the way, run when named (MATRIX=declined,delayed)
// Each is a field any file may carry, which the driver turns on (matrix.cjs): `declines`, the supplier declines the order
// with its reason and the importer's side names another supplier in its place (actions.ts answerOrder, correctDetails);
// `delay`, the arrival moves by `days` once the goods have shipped (actions.ts updateDates). The two files here are the
// drones file's kind (M17), each with its own companies, so they run beside it.

/** T1: camera drones from China by air, CPT: the supplier declines the order, and the importer names another, which ships
 * them. Paid in advance, as the first supplier is asked nothing before it answers the order (an open-account file's
 * opening sends its proforma, and with it accepts the order: flows.cjs openFile) */
const DECLINED = {
  key: "declined", goods: "Camera drones", importer: C.PROSTOR, payment: /^Advance payment/, mode: /^Air$/, incoterm: "CPT Sheremetyevo Airport", currency: "RUB", post: "airport", etdDays: 0,
  supplier: supplier({ name: "Shenzhen Lanque Aviation Technology Co., Ltd.", email: "export@lanque-aviation.example", country: "CN", contact: "Zhou Min", addr: ["Floor 5, Building C, Xili Tech Park", "Shenzhen, Guangdong 518055, China"], reg: "91440300MA5GK2R47N",
    bank: { name: "South China Merchants Bank, Xili branch", bic: "SCMBCNSZ", account: "7559 4410 2286 0175" } }),
  // what the supplier says, and the supplier the importer names in its place
  declines: { why: "Our production line is booked until the end of the quarter, so we can't make this order in time",
    by: supplier({ name: "Dongguan Hengfeng UAV Manufacturing Co., Ltd.", email: "export@hengfeng-uav.example", country: "CN", contact: "Chen Hao", addr: ["No. 26 Keji Road, Songshan Lake", "Dongguan, Guangdong 523808, China"], reg: "91441900MA4WX8C63J",
      bank: { name: "Pearl River Commercial Bank, Dongguan branch", bic: "PRCBCNGS", account: "4419 3307 2215 8846" } }) },
  forwarder: { name: "Shenzhen Pengcheng Air Freight Co., Ltd.", email: "air@pengcheng-airfreight.example", country: "CN", contact: "Xu Lei", role: "Air export", color: "#5a2e4e", addr: ["Shenzhen Airport Logistics Park, Block 3", "Shenzhen, Guangdong 518128, China"], reg: "91440300MA5DQ7T28B" },
  pol: "Shenzhen (SZX)", place: "Dongguan", flight: "CZ 6047", awb: "784-30417262",
  lines: [{ desc: "Quadcopter drone with 4K camera, 249 g, with remote controller", hs: "8806210001", qty: 200, unit: "pcs", price: 20800, origin: "CN", model: "HF-AIR4K", packages: 40, net: 140, gross: 260 }],
};

/** T2: camera drones from China by air, open account, CPT: the cargo is offloaded and rebooked once the air waybill is
 * in, and the arrival moves four days on */
const DELAYED = {
  key: "delayed", goods: "Camera drones", importer: C.PROSTOR, payment: /open account/i, mode: /^Air$/, incoterm: "CPT Sheremetyevo Airport", currency: "RUB", post: "airport", etdDays: 0,
  supplier: supplier({ name: "Zhuhai Haiwing Drone Systems Co., Ltd.", email: "export@haiwing-drones.example", country: "CN", contact: "Liang Jun", addr: ["No. 9 Jinhai Road, Jinwan District", "Zhuhai, Guangdong 519040, China"], reg: "91440400MA55P3K19D",
    bank: { name: "Pearl River Commercial Bank, Zhuhai branch", bic: "PRCBCNGS", account: "4404 1182 6630 2271" } }),
  forwarder: { name: "Zhuhai Jinwan Air Cargo Co., Ltd.", email: "air@jinwan-aircargo.example", country: "CN", contact: "He Yan", role: "Air export", color: "#2e5a4e", addr: ["Zhuhai Airport Cargo Terminal, Unit 12", "Zhuhai, Guangdong 519040, China"], reg: "91440400MA54L8W36F" },
  pol: "Guangzhou (CAN)", place: "Zhuhai", flight: "CZ 3211", awb: "784-30528836",
  lines: [{ desc: "Quadcopter drone with 4K camera and obstacle sensing, 249 g, with remote controller", hs: "8806210001", qty: 250, unit: "pcs", price: 22400, origin: "CN", model: "HW-SKY4K", packages: 50, net: 175, gross: 320 }],
  delay: { days: 4, why: "the cargo was offloaded at Guangzhou and rebooked on a later flight" },
};

const TURNS = [DECLINED, DELAYED];

module.exports = { AGENCIES, RIMAL, SHIFA, FISH, TECH, PESTICIDE, SHEEP, MEDICINE, PRODUCE, CHICKEN, PEPPER, FRIDGES, SUNSCREEN, FILES, MORE, LINEN, LED, UNIONFRIDGES, COSMETICS, IVD, PACK, DECLINED, DELAYED, TURNS };
