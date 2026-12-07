// Run pack 11–16: six more imports into Russia by ООО «Балтика Фудс Трейдинг», each a configuration and a defect the
// first two packs left out (docs/build/RUN-PLAN.md):
//  11 shelled hazelnuts from Türkiye by sea to Novorossiysk, CIF, a letter of credit, the line's electronic bill of
//     lading to the order of the issuing bank: the insurance certificate covers the CIF value, not 110 % of it;
//  12 raw cane sugar from Brazil in bulk on a chartered vessel to Novorossiysk, CFR, a charter party bill, open account:
//     the draft survey's weight certificate gives less than the bill;
//  13 LED panel lights from the supplier of run 05 by rail container to Moscow, FCA, the importer's forwarder of run 06,
//     documents against acceptance: the invoice repeats run 05's invoice number;
//  14 passenger car tyres from China by road through Kani-Kurgan, CIP, paid in advance, insured: the certificate of
//     conformity under TR CU 018/2011 has expired;
//  15 packaged black tea from Sri Lanka by air, FCA, the importer's forwarder of run 09, open account, the EAEU's tariff
//     preference for a developing country: the certificate on form A comes from the chamber, not the authorised body;
//  16 rolling bearings from Germany by sea to Saint Petersburg, DDP, the supplier carrying and paying everything to the
//     importer's door: the invoice states DAP.
// Everything in them is made up, except the importer's bank, one of the platform's listed banks with a .example contact.
//   PACK_DAY=2026-12-01 node scripts/packs/ru-11-16.cjs <out dir>
const path = require("path");
const { num, ruNum, container, awb, sum, ruDay, enDay, writePack, fresh } = require("./kit.cjs");
const P = require("./ru-01-05.cjs");
const Q = require("./ru-06-10.cjs");
const { IMP, ISSUING, BROKER, importerAs, D, pty, money, total, supplierHead, proforma, invoice, packingList, seaDoc, freightInvoice, contract, contractNo, doconf, cert, bankDemand, deal, linesRu, S5 } = P;
const { S6, S9, issuerOf, cmrNote, mt103, awbNote } = Q;

/** An IBAN with its check digits (ISO 13616: the BBAN, the country and "00" as digits, mod 97). */
function iban(cc, bban) {
  const s = `${bban}${cc}00`.toUpperCase().replace(/[A-Z]/g, (c) => String(c.charCodeAt(0) - 55));
  let r = 0; for (const ch of s) r = (r * 10 + Number(ch)) % 97;
  return `${cc}${String(98 - r).padStart(2, "0")}${bban}`.replace(/(.{4})/g, "$1 ").trim();
}

// ------------------------------------------------------------------ the six shipments

const S11 = {
  key: "11-funduk-more-akkreditiv-ebl", title: "11. Очищенный фундук морем в Новороссийск, CIF, аккредитив, электронный коносамент (сложная)", goods: "очищенный фундук",
  supplier: { name: "Karadeniz Fındık İhracat A.Ş.", addr: ["Sanayi Mah. Fındık Cad. No: 27", "Giresun, Türkiye"], email: "export@karadenizfindik.example", color: "#6b4423", bank: "T.C. Ziraat Bankası A.Ş., Giresun Branch", swift: "TCZBTR2A", account: iban("TR", "0001000227418822500102") },
  carrier: { name: "Euxine Container Line A.Ş.", addr: ["Liman Cad. No: 4", "Samsun, Türkiye"], color: "#17496b", email: "docs@euxineline.example" },
  insurer: { name: "Anadolu Marine Sigorta A.Ş.", addr: ["Büyükdere Cad. No: 121", "İstanbul, Türkiye"], color: "#7a2b2b" },
  incoterm: "CIF", place: "Novorossiysk", currency: "USD", pol: "Samsun (TRSSX)", pod: "Novorossiysk (RUNVS)",
  vessel: "EUXINE STAR", voyage: "2611N", containers: [container("EUXU", "411820"), container("EUXU", "411836")], seals: ["TR0471182", "TR0471183"], bl: fresh("EUXL26SSX01182"),
  proformaNo: fresh("KFI-PI-26-1182"), invoiceNo: fresh("KFI-INV-26-1182"), plNo: fresh("KFI-PL-26-1182"), phytoNo: fresh("TR-PC-26/55-0918217"), insNo: fresh("AMS-CC-26-118204"),
  lc: fresh("BSPB-ILC-26-005641"), marks: "BALTIKA / NVS / KFI-1182 / 1-1600",
  lines: [{ desc: "Shelled hazelnuts, natural, Giresun quality, 13-15 mm, crop 2026", ru: "фундук очищенный, сушеный, калибр 13-15 мм", hs: "0802220000", unit: "kg", qty: 40000, price: 8.4, packages: 1600, net: 40000, gross: 40800, origin: "TR" }],
  dates: { pi: D(-21), lc: D(-16), inv: D(-3), phyto: D(-3), ins: D(-3), bl: D(-2), eta: D(3) },
};
S11.lcAmount = total(S11);
const S12 = {
  key: "12-sahar-syrec-navalom-cfr", title: "12. Сахар-сырец навалом на зафрахтованном судне, CFR Новороссийск, открытый счет (сложная)", goods: "тростниковый сахар-сырец",
  supplier: { name: "Usina Santa Helena Açúcar e Etanol S.A.", addr: ["Rodovia Anhanguera, km 312", "Ribeirão Preto, SP, Brazil"], email: "export@usinasantahelena.example", color: "#5c6b1a", bank: "Banco do Brasil S.A., Ribeirão Preto", swift: "BRASBRRJRPO", account: iban("BR", "00000000028730041882250C1") },
  carrier: { name: "Atlantic Bulk Carriers Inc.", addr: ["80 Broad Street", "Monrovia, Liberia"], color: "#28435a", email: "chartering@atlanticbulk.example" },
  surveyor: { name: "Santos Marine Surveyors Ltda.", addr: ["Rua Frei Gaspar 22", "Santos, SP, Brazil"], color: "#2b5d5d" },
  incoterm: "CFR", place: "Novorossiysk", currency: "USD", pol: "Santos (BRSSZ)", pod: "Novorossiysk (RUNVS)",
  vessel: "MV SANTOS TRADER", voyage: "CP 2611", bl: fresh("SNT-NVS-26-01"), charterParty: D(-40), weightNo: fresh("SMS-DS-26-4418"),
  proformaNo: fresh("USH-PI-26-0441"), invoiceNo: fresh("USH-INV-26-0441"), marks: "In bulk", shortBy: 150,
  lines: [{ desc: "Raw cane sugar VHP, in bulk, polarisation min. 98.9°, for refining", ru: "сахар тростниковый необработанный (сахар-сырец) для рафинирования, навалом", hs: "1701141015", unit: "kg", qty: 25000000, price: 0.405, packages: 1, net: 25000000, gross: 25000000, origin: "BR" }],
  dates: { pi: D(-35), inv: D(-12), bl: D(-12), ws: D(-12), eta: D(14) },
};
const S13 = {
  key: "13-svetilniki-zhd-moskva-da", title: "13. Светодиодные светильники контейнерным поездом в Москву, FCA, инкассо D/A, прежние поставщик и экспедитор (средняя)", goods: "светодиодные светильники",
  supplier: S5.supplier,
  forwarder: S6.forwarder,
  carrier: { name: "Yiwu Silk Road Rail Logistics Co., Ltd.", addr: ["188 Chengbei Road, Yiwu West Railway Station Area", "Yiwu, Zhejiang, China"], color: "#4a2f73", email: "rail@yiwusilkroad.example" },
  incoterm: "FCA", place: "Yiwu", currency: "USD", from: "Yiwu West station, China", to: "Elektrougli station, Moscow Region, Russia",
  smgs: fresh("YW-MOW-26-30418"), wagon: "Platform 9454 3318, container YSRU 418220 3", boe: fresh("BW-BE-26-1318"), collRef: fresh("BSPB-COL-26-152"),
  proformaNo: fresh("BW-PI-26-1318"), invoiceNo: fresh("BW-INV-26-1318"), badInvoiceNo: S5.invoiceNo, plNo: fresh("BW-PL-26-1318"), marks: "BALTIKA / MOW / BW-1318 / 1-300", freight: 7400,
  lines: [{ desc: "LED panel lights 600 x 600 mm, 40 W", ru: "светильники светодиодные потолочные", hs: "9405420039", unit: "pcs", qty: 3000, price: 18.9, packages: 300, net: 7800, gross: 8580, origin: "CN" }],
  dates: { pi: D(-24), inv: D(-12), smgs: D(-11), fi: D(-11), eta: D(5) },
};
const S14 = {
  key: "14-shiny-avto-kani-kurgan-cip", title: "14. Легковые шины автотранспортом через МАПП Кани-Курган, CIP, предоплата (средняя)", goods: "шины для легковых автомобилей",
  supplier: { name: "Heilongjiang Northstar Tyre Trading Co., Ltd.", addr: ["No. 9 Zhongyang Street", "Heihe, Heilongjiang, China"], email: "export@northstartyre.example", color: "#3a3a3a", bank: "Bank of China, Heihe Branch", swift: "BKCHCNBJ860", account: "1688 0411 8227 3305" },
  carrier: { name: "Heihe Longjiang International Transport Co., Ltd.", addr: ["No. 3 Hailan Street", "Heihe, Heilongjiang, China"], color: "#5b3a1f", email: "dispatch@longjiangtrans.example" },
  insurer: { name: "Northern Pacific Property Insurance Co., Ltd., Heihe Branch", addr: ["No. 21 Wangsu Road", "Heihe, Heilongjiang, China"], color: "#1f4f7a" },
  incoterm: "CIP", place: "Blagoveshchensk", currency: "USD", from: "Heihe, China", to: "Blagoveshchensk, Russia", border: "Kani-Kurgan", truck: "黑N 41882 / 黑N 0418挂",
  cmr: fresh("HH-BQS-26-04182"), proformaNo: fresh("NST-PI-26-0418"), invoiceNo: fresh("NST-INV-26-0418"), plNo: fresh("NST-PL-26-0418"), insNo: fresh("NPI-HH-26-04182"),
  certNo: "CN.АБ58.В.11804/23", newCertNo: "CN.АБ58.В.04418/26", marks: "BALTIKA / BQS / NST-0418 / 1-1200",
  lines: [
    { desc: "New pneumatic radial tyres for passenger cars, 205/55 R16 91V, summer", ru: "шины пневматические радиальные новые для легковых автомобилей 205/55 R16", hs: "4011100003", unit: "pcs", qty: 800, price: 36.5, packages: 800, net: 7360, gross: 7520, origin: "CN" },
    { desc: "New pneumatic radial tyres for passenger cars, 225/45 R17 94W, summer", ru: "шины пневматические радиальные новые для легковых автомобилей 225/45 R17", hs: "4011100009", unit: "pcs", qty: 400, price: 44, packages: 400, net: 4040, gross: 4120, origin: "CN" },
  ],
  dates: { pi: D(-14), pay: D(-10), inv: D(-2), cmr: D(-1), ins: D(-2), eta: D(1) },
};
const S15 = {
  key: "15-chaj-avia-forma-a", title: "15. Черный чай из Шри-Ланки авиатранспортом, FCA, преференция по форме A (средняя)", goods: "черный чай",
  supplier: { name: "Ceylon Highland Tea Exports (Pvt) Ltd.", addr: ["No. 112, Hyde Park Corner", "Colombo 02, Sri Lanka"], email: "export@ceylonhighlandtea.example", color: "#1d5b3a", bank: "Commercial Bank of Ceylon PLC, Colombo", swift: "CCEYLKLX", account: "8001 2244 1871" },
  forwarder: S9.forwarder,
  incoterm: "FCA", place: "Colombo Bandaranaike Airport", currency: "USD", from: "Colombo (CMB)", to: "Moscow Sheremetyevo (SVO)", awb: awb("157", 4118215), flight: "QR 663 / QR 233",
  proformaNo: fresh("CHT-PI-26-0782"), invoiceNo: fresh("CHT-INV-26-0782"), plNo: fresh("CHT-PL-26-0782"), formANo: fresh("LK/DOC/26/A/118204"), badFormANo: fresh("CCC/26/CO/04418"),
  marks: "BALTIKA / SVO / CHT-0782 / 1-180", packages: 180, freight: 5850,
  lines: [{ desc: "Ceylon black tea, BOP grade, in 100 g packets, 10 kg cartons", ru: "чай черный (ферментированный) цейлонский, в пачках по 100 г", hs: "0902300001", unit: "kg", qty: 1800, price: 14, packages: 180, net: 1800, gross: 2070, origin: "LK" }],
  dates: { pi: D(-12), inv: D(-3), coo: D(-2), awb: D(-1), eta: D(1) },
};
const S16 = {
  key: "16-podshipniki-more-ddp", title: "16. Подшипники морем в Санкт-Петербург, DDP, поставщик везет до склада (средняя)", goods: "шариковые подшипники",
  supplier: { name: "Rheinwerk Wälzlager GmbH", addr: ["Industriestraße 40", "Schweinfurt, Germany"], email: "export@rheinwerk-lager.example", color: "#0f3c6e", bank: "Commerzbank AG, Schweinfurt", swift: "COBADEFFXXX", account: iban("DE", "793400540418822007") },
  carrier: { name: "Hanseatic Feeder Line GmbH", addr: ["Am Sandtorkai 41", "Hamburg, Germany"], color: "#1b3f5e", email: "docs@hanseaticfeeder.example" },
  incoterm: "DDP", place: "Saint Petersburg, the buyer's warehouse", currency: "EUR", pol: "Hamburg (DEHAM)", pod: "Big Port Saint Petersburg (RULED)",
  vessel: "HANSE BALTICA", voyage: "2648E", containers: [container("HFLU", "220418")], seals: ["DE4418220"], bl: fresh("HFLU26HAM22041"),
  proformaNo: fresh("RWL-PI-26-2204"), invoiceNo: fresh("RWL-INV-26-2204"), plNo: fresh("RWL-PL-26-2204"), marks: "BALTIKA / SPB / RWL-2204 / 1-42",
  lines: [
    { desc: "Deep groove ball bearings 6204-2RS, bore 20 mm", ru: "подшипники шариковые радиальные однорядные 6204-2RS, внутренний диаметр 20 мм", hs: "8482101009", unit: "pcs", qty: 12000, price: 1.85, packages: 24, net: 1320, gross: 1440, origin: "DE" },
    { desc: "Deep groove ball bearings 6205-2RS, bore 25 mm", ru: "подшипники шариковые радиальные однорядные 6205-2RS, внутренний диаметр 25 мм", hs: "8482101009", unit: "pcs", qty: 8000, price: 2.3, packages: 18, net: 1040, gross: 1130, origin: "DE" },
  ],
  dates: { pi: D(-18), inv: D(-5), bl: D(-4), eta: D(6) },
};
S11.signer = "Ayşe Karadeniz"; S11.originName = "Turkish";
S12.signer = "Rafael Costa"; S12.originName = "Brazilian";
S13.signer = "Wang Lei"; S13.originName = "Chinese";
S14.signer = "Liu Yang"; S14.originName = "Chinese";
S15.signer = "Dilani Perera"; S15.originName = "Sri Lankan";
S16.signer = "Thomas Becker"; S16.originName = "German";

// ------------------------------------------------------------------ builders these six need

/** The importer's credit for the hazelnuts (MT700): the line's eBL to the bank's order, insurance at 110 % of CIF. */
function nutCredit(f) {
  return { issuer: { name: ISSUING.name, nameRu: ISSUING.ru, lines: ISSUING.addr, linesRu: [], color: ISSUING.color }, title: "Irrevocable Documentary Credit", titleRu: "Безотзывный документарный аккредитив",
    meta: [["Credit No. / № (20)", f.lc], ["Date of issue / Дата (31C)", `${enDay(f.dates.lc)} · ${ruDay(f.dates.lc)}`], ["Expiry / Срок (31D)", `${enDay(D(30))}, Saint Petersburg`], ["Amount / Сумма (32B)", money(f, f.lcAmount)]],
    parties: [{ label: "Applicant / Приказодатель (50)", lines: pty(IMP) }, { label: "Beneficiary / Бенефициар (59)", lines: [f.supplier.name, ...f.supplier.addr, `${f.supplier.bank}, SWIFT ${f.supplier.swift}`] }],
    table: { cols: [["Field"], ["Terms"]], rows: [
      ["40E Applicable rules", "UCP latest version (UCP 600), eUCP latest version for the electronic records"], ["41A Available with / by", `${ISSUING.name}, SWIFT ${ISSUING.bic}, by payment at sight`],
      ["43P Partial shipments", "Not allowed"], ["43T Transhipment", "Not allowed"], ["44E Port of loading", f.pol], ["44F Port of discharge", f.pod],
      ["44C Latest date of shipment", enDay(D(5))],
      ["45A Goods", `${f.lines.map((l) => `${l.desc}, ${num(l.qty, 0)} ${l.unit}`).join("; ")}, as per proforma invoice ${f.proformaNo}, ${f.incoterm} ${f.place} (Incoterms 2020)`],
      ["46A Documents required", `1. Signed commercial invoice in 3 originals stating the credit number. 2. Packing list. 3. Electronic bill of lading issued by the carrier, made out to the order of ${ISSUING.name}, notify the applicant, marked freight prepaid. 4. Insurance certificate for 110 % of the CIF value, Institute Cargo Clauses (A), claims payable in Russia. 5. Phytosanitary certificate issued by the competent authority of Türkiye.`],
      ["48 Period for presentation", "Within 21 days after the date of shipment, within the validity of the credit"], ["49 Confirmation", "Without"],
    ] },
    blocks: [{ text: "We hereby issue this documentary credit in your favour. It is subject to UCP 600 and eUCP. · Настоящим открываем в вашу пользу документарный аккредитив на условиях UCP 600 и eUCP." }],
    signer: { name: "Trade Finance · Торговое финансирование", role: ISSUING.name }, place: "Saint Petersburg", date: f.dates.lc };
}
/** Türkiye's phytosanitary certificate (IPPC model). */
function turkishPhyto(f) {
  return { issuer: { name: "Republic of Türkiye, Ministry of Agriculture and Forestry", lines: ["Giresun Provincial Directorate, Plant Health and Quarantine", "Giresun, Türkiye"], color: "#2e6b1f" },
    title: "Phytosanitary Certificate", meta: [["No.", f.phytoNo], ["Date", enDay(f.dates.phyto)], ["Place of origin", "Giresun, Türkiye"], ["Means of conveyance", `${f.vessel} / ${f.voyage}`]],
    parties: [{ label: "Exporter", lines: [f.supplier.name, ...f.supplier.addr] }, { label: "Consignee", lines: pty(IMP) }],
    table: { cols: [["Description"], ["Botanical name"], ["Packages", "r"], ["Quantity, kg", "r"]], rows: f.lines.map((l) => [l.desc, "Corylus avellana L.", num(l.packages, 0), num(l.qty, 0)]) },
    cert: "This is to certify that the plants, plant products or other regulated articles described herein have been inspected and are considered free from the quarantine pests specified by the importing contracting party.",
    signer: { name: "Mustafa Demir", role: "Authorised officer" }, place: "Giresun", date: f.dates.phyto, stamp: { text: "T.C. TARIM VE ORMAN BAKANLIĞI", color: "#2e6b1f" } };
}
/** An insurance certificate for `pct` per cent of the invoice value (CIF and CIP: at least 110 %, UCP 600 Art. 28 f ii). */
function cargoInsurance(f, pct, { route, goods }) {
  return { issuer: { name: f.insurer.name, lines: f.insurer.addr, color: f.insurer.color }, title: "Cargo Insurance Certificate",
    meta: [["No.", f.insNo], ["Issued", enDay(f.dates.ins)], ["Sum insured", money(f, Math.round(total(f) * pct) / 100)], ["Cover", "Institute Cargo Clauses (A)"]],
    parties: [{ label: "Assured", lines: [f.supplier.name] }, { label: "Claims payable to", lines: [`${IMP.en}, or order`, "Claims payable in Russia"] }],
    blocks: [{ text: `${goods}, ${route}, warehouse to warehouse. Invoice ${f.invoiceNo}, value ${money(f, total(f))}; insured value ${pct} % of the invoice value.` }],
    signer: { name: "Underwriter", role: f.insurer.name }, place: f.insurer.addr.at(-1), date: f.dates.ins, stamp: { text: `${f.insurer.name.split(",")[0].toUpperCase()} · INSURED` } };
}
/** The line's draft of the bill for the shipper to approve before it issues the eBL in Sila (to the bank's order). */
function eblDraft(f) {
  const d = seaDoc(f, { kind: "Bill of Lading (draft for approval)", consignee: [`To the order of ${ISSUING.name}`], containers: f.containers, seals: f.seals });
  d.meta2 = [["Shipped on board", enDay(f.dates.bl)], ["Freight", "Prepaid"], ["Form", "Electronic bill of lading (eBL), issued in Sila"]];
  d.stamp = { text: "DRAFT · NOT NEGOTIABLE" };
  return d;
}
/** A delivery order from the line's agent at Novorossiysk. */
function novoDeliveryOrder(f, { no, day, against, cargo }) {
  return { issuer: { name: "Black Sea Shipping Agency LLC", nameRu: "ООО «Черноморское морское агентство»", lines: [], linesRu: ["ул. Свободы, д. 4, Новороссийск, Россия"], color: "#24506b" }, title: "Delivery Order", titleRu: "Деливери-ордер",
    meta: [["No. / №", no], ["Date / Дата", `${enDay(day)} · ${ruDay(day)}`], ["Vessel / Судно", `${f.vessel} / ${f.voyage}`], ["Against / Основание", against]],
    parties: [{ label: "To the terminal / Терминалу", lines: ["Novorossiysk Port Terminal (Новороссийский портовый терминал)", "Novorossiysk"] }, { label: "Deliver to / Выдать", lines: pty(IMP) }],
    table: { cols: [["Cargo"], ["Packages", "r"], ["Gross, kg", "r"]], rows: [[cargo, num(sum(f.lines, "packages"), 0), num(sum(f.lines, "gross"), 0)]] },
    blocks: [{ text: `As agent for ${f.carrier.name}: release the goods above to the consignee, the line's charges settled. · Как агент ${f.carrier.name}: выдать указанный груз грузополучателю, сборы линии оплачены.` }],
    signer: { name: "А. Г. Белоусова", role: "Agency department · Агентский отдел" }, place: "Novorossiysk · Новороссийск", date: day, stamp: { text: "ЧЕРНОМОРСКОЕ МОРСКОЕ АГЕНТСТВО" } };
}
/** A bill of lading to be used with charter parties (the master's, «freight payable as per charter party»). */
function charterBill(f) {
  const t = sum(f.lines, "gross") / 1000;
  return { issuer: { name: f.carrier.name, lines: f.carrier.addr, color: f.carrier.color }, title: "Bill of Lading", subtitle: "To be used with charter parties",
    meta: [["B/L No.", f.bl], ["Vessel", f.vessel], ["Port of loading", f.pol], ["Port of discharge", f.pod]],
    meta2: [["Shipped on board", enDay(f.dates.bl)], ["Freight", `Payable as per charter party dated ${enDay(f.charterParty)}`], ["Originals", "3/3"]],
    parties: [{ label: "Shipper", lines: [f.supplier.name, ...f.supplier.addr] }, { label: "Consignee", lines: ["To order"] }, { label: "Notify party", lines: pty(IMP) }],
    table: { cols: [["Description of goods"], ["Gross weight, kg", "r"]], rows: [[`${f.lines.map((l) => l.desc).join("; ")}. ${num(t, 3)} metric tons, said to weigh as per draft survey at the port of loading.`, num(sum(f.lines, "gross"), 0)]] },
    blocks: [{ text: "Shipped at the port of loading in apparent good order and condition on board the vessel for carriage to the port of discharge. All terms, conditions and exceptions of the charter party, including the law and arbitration clause, are incorporated herewith." }],
    signer: { name: "Capt. Nikos Andreou, Master", role: f.carrier.name }, place: "Santos", date: f.dates.bl, stamp: { text: `${f.vessel} · MASTER` } };
}
/** An independent surveyor's certificate of weight by draft survey at loading. */
function weightCert(f, tons) {
  return { issuer: { name: f.surveyor.name, lines: f.surveyor.addr, color: f.surveyor.color }, title: "Certificate of Weight", subtitle: "Draft survey at the port of loading",
    meta: [["Certificate No.", f.weightNo], ["Date", enDay(f.dates.ws)], ["Vessel", f.vessel], ["Port", f.pol]],
    parties: [{ label: "Shipper", lines: [f.supplier.name, ...f.supplier.addr] }, { label: "Bill of lading", lines: [f.bl] }],
    table: { cols: [["Survey"], ["Displacement, MT", "r"]], rows: [["Initial (light) survey", num(14820.415, 3)], ["Final (loaded) survey", num(14820.415 + tons, 3)], ["Cargo loaded (net of ballast, fresh water and bunkers)", num(tons, 3)]] },
    cert: `We certify that, by draft survey carried out before and after loading, the vessel loaded ${num(tons, 3)} metric tons of ${f.lines[0].desc.toLowerCase()}.`,
    signer: { name: "Eng. Paulo Mendes", role: "Marine surveyor" }, place: "Santos", date: f.dates.ws, stamp: { text: "SANTOS MARINE SURVEYORS · CERTIFIED" } };
}
/** An СМГС consignment note for a container train, Chinese and Russian, entering the Union through Kazakhstan. */
function trainNote(f) {
  return { issuer: { name: f.carrier.name, lines: f.carrier.addr, color: f.carrier.color }, title: "国际货协运单", titleRu: "Накладная СМГС",
    meta: [["29. Отправка № / 运单号", f.smgs], ["2. Станция отправления / 发站", "Иу-Западная / 义乌西"], ["5. Станция назначения / 到站", "Электроугли (Московская ж. д.) / 埃列克特罗乌格利"], ["27. Вагон, контейнер / 车辆、集装箱", f.wagon]],
    meta2: [["16. Пограничные станции / 国境站", "Хоргос – Алтынколь (КЗХ); Аксарайская (РЖД)"], ["Условия / 条款", `${f.incoterm} ${f.place}`]],
    parties: [{ label: "1. Отправитель / 发货人", lines: [f.supplier.name, ...f.supplier.addr] }, { label: "4. Получатель / 收货人", lines: pty(IMP) }],
    table: { cols: [["15. Знаки, марки / 记号、标记"], ["Кол-во мест / 件数", "r"], ["Наименование груза / 货物名称"], ["Масса брутто, кг / 毛重(公斤)", "r"]], rows: [[f.marks, num(sum(f.lines, "packages"), 0), `${f.lines.map((l) => l.ru).join("; ")} / LED 面板灯`, num(sum(f.lines, "gross"), 0)]] },
    blocks: [{ heading: "24. Документы, приложенные отправителем / 发货人添附的文件", text: `Invoice ${f.invoiceNo}, packing list ${f.plNo}` }],
    signer: { name: "Station master · 站长", role: f.carrier.name }, place: "Yiwu", date: f.dates.smgs, stamp: { text: "YIWU WEST STATION · ACCEPTED" } };
}
/** The supplier's bill of exchange at 90 days after sight, on the buyer. */
function sightDraft(f, tenor) {
  return { issuer: supplierHead(f), title: "Bill of Exchange", meta: [["No.", f.boe], ["Date", enDay(f.dates.inv)], ["Amount", money(f, total(f))], ["Tenor", tenor]],
    blocks: [{ text: `At ${tenor} of this first of exchange (second unpaid) pay to the order of ${f.supplier.bank} the sum of ${money(f, total(f))}, value received, for invoice ${f.invoiceNo}.` }],
    parties: [{ label: "Drawee", lines: pty(IMP) }],
    signer: { name: f.signer, role: "Director" }, place: f.supplier.addr.at(-1), date: f.dates.inv, stamp: { text: f.supplier.name.toUpperCase() } };
}
/** A certificate of origin on form A, from the body named (the authorised one: Sri Lanka's Department of Commerce). */
function formA(f, { no, body }) {
  return { issuer: { name: body.name, lines: body.addr, color: body.color }, title: "Generalized System of Preferences · Certificate of Origin", subtitle: "Combined declaration and certificate · Form A",
    meta: [["Reference No.", no], ["Issued in", "Sri Lanka"], ["Issued", enDay(f.dates.coo)], ["Importing country", "Russian Federation (Eurasian Economic Union)"]],
    parties: [{ label: "1. Goods consigned from (exporter)", lines: [f.supplier.name, ...f.supplier.addr] }, { label: "2. Goods consigned to (consignee)", lines: pty(IMP) }],
    table: { cols: [["5. Item"], ["6. Marks"], ["7. Description of goods"], ["8. Origin criterion"], ["9. Gross weight", "r"], ["10. Invoice"]], rows: f.lines.map((l, i) => [String(i + 1), f.marks, `${num(l.packages, 0)} cartons: ${l.desc}`, "\"P\"", `${num(l.gross, 0)} kg`, `${f.invoiceNo}, ${enDay(f.dates.inv)}`]) },
    blocks: [{ heading: "4. Means of transport and route", text: `By air, ${f.from} to ${f.to}, air waybill ${f.awb}` },
      { heading: "12. Declaration by the exporter", text: "The undersigned hereby declares that the above details and statements are correct, that all the goods were produced in Sri Lanka and that they comply with the origin requirements specified for those goods in the Generalized System of Preferences for goods exported to the Eurasian Economic Union." }],
    cert: "11. Certification: It is hereby certified, on the basis of control carried out, that the declaration by the exporter is correct.",
    signer: { name: body.signer, role: body.role }, place: "Colombo", date: f.dates.coo, stamp: { text: body.stamp } };
}
const DOC_LK = { name: "Department of Commerce, Sri Lanka", addr: ["4th Floor, CWE Secretariat Building, No. 27, Vauxhall Street", "Colombo 02, Sri Lanka"], color: "#7a5b13", signer: "R. M. Jayasekara", role: "Assistant Director of Commerce", stamp: "DEPARTMENT OF COMMERCE · SRI LANKA" };
const CHAMBER_LK = { name: "The Ceylon Chamber of Commerce", addr: ["No. 50, Navam Mawatha", "Colombo 02, Sri Lanka"], color: "#4a3b6b", signer: "N. Fernando", role: "Certificate of origin officer", stamp: "CEYLON CHAMBER OF COMMERCE" };

/** A company's trade registry certificate (Türkiye: the registry directorate's «Ticaret Sicil Tasdiknamesi»). */
function registry(o, { no, city, founded, capital, officer }) {
  return { issuer: { name: `T.C. ${city} Ticaret Sicili Müdürlüğü`, lines: [`${city} Chamber of Commerce · Trade Registry Directorate`, `${city}, Türkiye`], color: "#7a1f1f" },
    title: "Ticaret Sicil Tasdiknamesi", subtitle: "Trade Registry Certificate",
    meta: [["Sicil No. / Registry No.", no], ["MERSİS No.", `0${no.replace(/\D/g, "").padEnd(15, "4").slice(0, 15)}`], ["Tescil tarihi / Registered", enDay(founded)], ["Düzenleme / Issued", enDay(D(-6))]],
    parties: [{ label: "Unvan / Company", lines: [o.name, ...o.addr] }],
    table: { cols: [["Bilgi / Particulars"], ["Kayıt / Entry"]], rows: [["Nevi / Legal form", "Anonim Şirket (joint-stock company)"], ["Sermaye / Capital", capital], ["Durum / Status", "Faal (active)"], ["Yetkili / Authorised to represent", `${officer}, Yönetim Kurulu Başkanı (Chairman of the Board), alone`]] },
    cert: "Bu belge, şirketin sicil kayıtlarının özetidir. · This certificate summarises the company's entries in the trade registry.",
    signer: { name: "Sicil Müdürü", role: `${city} Ticaret Sicili Müdürlüğü` }, place: city, date: D(-6), stamp: { text: `${city.toUpperCase()} TİCARET SİCİLİ MÜDÜRLÜĞÜ` } };
}
/** A notarised signature circular («İmza Sirküleri»): who signs for the company, and how. */
function signatures(o, { notary, officer, city, no }) {
  return { issuer: { name: `${notary} · ${city}`, lines: ["Noterlik / Notary public", `${city}, Türkiye`], color: "#3b3b6b" },
    title: "İmza Sirküleri", subtitle: "Signature circular",
    meta: [["Yevmiye No. / Notarial No.", no], ["Tarih / Date", enDay(D(-20))], ["Şirket / Company", o.name], ["Geçerlilik / Valid", "Until revoked"]],
    parties: [{ label: "Yetkili / Signatory", lines: [officer, "Yönetim Kurulu Başkanı (Chairman of the Board)"] }],
    blocks: [{ text: `${officer} represents and binds ${o.name} alone, with unlimited authority, for all documents and correspondence, electronic signatures included, under the board's resolution registered in the trade registry.` }],
    signer: { name: notary, role: "Noter / Notary public" }, place: city, date: D(-20), stamp: { text: `${notary.toUpperCase()} · NOTER` } };
}
/** The line's standard conditions of carriage, on the back of each of its bills (Hague-Visby Rules). */
function carriageTerms(f) {
  return { issuer: { name: f.carrier.name, lines: f.carrier.addr, color: f.carrier.color }, title: "Bill of Lading · Standard Conditions of Carriage", subtitle: "Edition 2024",
    meta: [["Edition", "EUX-BL-2024"], ["Effective", enDay(D(-400))], ["Applies to", "Every bill and electronic bill issued by the carrier"], ["Law", "Hague-Visby Rules"]],
    blocks: [
      { heading: "1. Definitions", text: "\"Carrier\" means the party on whose behalf this bill of lading is signed. \"Merchant\" includes the shipper, the consignee, the holder of this bill and any person owning or entitled to the goods." },
      { heading: "2. Paramount clause", text: "This bill of lading has effect subject to the Hague-Visby Rules. Where it is issued as an electronic record, its holder is the party the platform records as holding it, and transfer is by the platform's record of transfer." },
      { heading: "3. Delivery", text: "The carrier delivers the goods against surrender of one original bill, or, for an electronic bill, against its surrender to the carrier on the platform by the holder." },
    ],
    signer: { name: "Legal department", role: f.carrier.name }, place: "Samsun", date: D(-400) };
}

// ------------------------------------------------------------------ the documents, in the order they are sent

S11.payment = `Irrevocable documentary credit to be opened by ${ISSUING.name}, available by payment at sight.`;
const nutInsurance = (pct) => cargoInsurance(S11, pct, { route: `per ${S11.vessel} / ${S11.voyage}, ${S11.pol} to ${S11.pod}`, goods: `Shelled hazelnuts, ${num(sum(S11.lines, "packages"), 0)} bags in 2 x 20' containers` });
const docs11 = [
  ["01 Proforma invoice.pdf", proforma(S11)],
  ["02 Аккредитив (банк).pdf", nutCredit(S11)],
  ["03 Commercial invoice.pdf", invoice(S11, { credit: S11.lc })],
  ["04 Packing list.pdf", packingList(S11)],
  ["05 Phytosanitary certificate.pdf", turkishPhyto(S11)],
  ["06 Insurance certificate (ОШИБКА - 100 % стоимости).pdf", nutInsurance(100)],
  ["06 Insurance certificate (исправлено).pdf", nutInsurance(110)],
  ["07 Проект коносамента (линия).pdf", eblDraft(S11)],
  ["08 Внешнеторговый контракт.pdf", contract(S11)],
  ["09 Требование об оплате (банк).pdf", bankDemand(S11, { ref: S11.lc })],
  ["10 Деливери-ордер.pdf", novoDeliveryOrder(S11, { no: fresh("BSA-DO-26-11820"), day: D(0), against: `eBL ${S11.bl}`, cargo: `${S11.containers.join(", ")}` })],
];
// the companies an electronic bill passes between, each checked by Sila before it does: the line and the supplier
const docs11k = [
  ["01 Ticaret sicil tasdiknamesi (линия).pdf", registry(S11.carrier, { no: "SAM-18822", city: "Samsun", founded: "2009-04-14", capital: "TRY 40,000,000", officer: "Kemal Aksoy" })],
  ["02 İmza sirküleri (линия).pdf", signatures(S11.carrier, { notary: "Samsun 4. Noterliği", officer: "Kemal Aksoy", city: "Samsun", no: "18822" })],
  ["03 Conditions of carriage (линия).pdf", carriageTerms(S11)],
  ["04 Ticaret sicil tasdiknamesi (поставщик).pdf", registry(S11.supplier, { no: "GIR-4418", city: "Giresun", founded: "2001-09-03", capital: "TRY 12,000,000", officer: "Ayşe Karadeniz" })],
  ["05 İmza sirküleri (поставщик).pdf", signatures(S11.supplier, { notary: "Giresun 2. Noterliği", officer: "Ayşe Karadeniz", city: "Giresun", no: "4418" })],
];
S12.payment = "Open account: 100% within 30 days after the date of the bill of lading; originals of the bill by courier to the buyer.";
const docs12 = [
  ["01 Proforma invoice.pdf", proforma(S12)],
  ["02 Commercial invoice.pdf", (() => { const d = invoice(S12); d.blocks[0] = { heading: "Quantity and weight / Количество и вес", text: `In bulk: ${num(sum(S12.lines, "net") / 1000, 3)} metric tons net as per draft survey at the port of loading.` }; return d; })()],
  ["03 Charter party bill of lading.pdf", charterBill(S12)],
  ["04 Certificate of weight (ОШИБКА - вес меньше коносамента).pdf", weightCert(S12, sum(S12.lines, "gross") / 1000 - S12.shortBy)],
  ["04 Certificate of weight (исправлено).pdf", weightCert(S12, sum(S12.lines, "gross") / 1000)],
  ["05 Внешнеторговый контракт.pdf", contract(S12)],
  ["06 Декларация о соответствии.pdf", doconf(S12, { no: "BR.РА02.В.61418/26", reg: "ТР ТС 021/2011 «О безопасности пищевой продукции»" })],
  ["07 Деливери-ордер.pdf", novoDeliveryOrder(S12, { no: fresh("BSA-DO-26-12044"), day: D(0), against: `Bill of lading ${S12.bl} (original, endorsed)`, cargo: "Raw cane sugar in bulk" })],
];
S13.payment = `Documentary collection, documents against acceptance (D/A) of a draft at 90 days after sight, through the buyer's bank: ${ISSUING.name}.`;
const inv13bad = invoice({ ...S13, invoiceNo: S13.badInvoiceNo });
const docs13 = [
  ["01 Proforma invoice.pdf", proforma(S13)],
  ["02 Commercial invoice (ОШИБКА - номер инвойса досье 05).pdf", inv13bad],
  ["02 Commercial invoice (исправлено).pdf", invoice(S13)],
  ["03 Packing list.pdf", packingList(S13)],
  ["04 Rail consignment note SMGS.pdf", trainNote(S13)],
  ["05 Freight invoice.pdf", freightInvoice(S13, { name: S13.forwarder.en, addr: S13.forwarder.addr, color: S13.forwarder.color }, S13.freight, S13.smgs, `SMGS ${S13.smgs}`)],
  ["06 Bill of exchange.pdf", sightDraft(S13, "90 days after sight")],
  ["07 Требование об акцепте (банк).pdf", bankDemand(S13, { ref: S13.collRef, accept: true, tenor: "90 days after sight" })],
  ["08 Внешнеторговый контракт.pdf", contract(S13)],
  ["09 Сертификат соответствия.pdf", cert(S13, { no: "CN.АЖ58.В.03318/26", reg: "ТР ТС 004/2011 «О безопасности низковольтного оборудования»; ТР ТС 020/2011 «Электромагнитная совместимость технических средств»" })],
];
S14.payment = "100% advance payment by bank transfer against the proforma invoice, before shipment.";
const tyreCert = (no, day, until) => cert(S14, { no, day, until, reg: "ТР ТС 018/2011 «О безопасности колесных транспортных средств» (шины пневматические, приложение № 10)" });
const docs14 = [
  ["01 Proforma invoice.pdf", proforma(S14)],
  ["02 Подтверждение платежа MT103.pdf", mt103(S14, total(S14), "BSPB-MT103-26-41882")],
  ["03 Commercial invoice.pdf", invoice(S14)],
  ["04 Packing list.pdf", packingList(S14)],
  ["05 CMR.pdf", cmrNote(S14, { post: "Таможенный пост МАПП Кани-Курган, 10703200", driver: "Zhang Wei", place: "Heihe" })],
  ["06 Insurance certificate.pdf", cargoInsurance(S14, 110, { route: `by road, ${S14.from} to ${S14.to} through ${S14.border}, truck ${S14.truck}`, goods: `New passenger car tyres, ${num(sum(S14.lines, "packages"), 0)} pieces` })],
  ["07 Сертификат соответствия (ОШИБКА - срок действия истек).pdf", tyreCert(S14.certNo, D(-1100), D(-5))],
  ["07 Сертификат соответствия (исправлено).pdf", tyreCert(S14.newCertNo, D(-30), D(1065))],
  ["08 Внешнеторговый контракт.pdf", contract(S14)],
];
S15.payment = "Open account: 100% within 45 days after the date of the air waybill.";
const docs15 = [
  ["01 Proforma invoice.pdf", proforma(S15)],
  ["02 Commercial invoice.pdf", invoice(S15)],
  ["03 Packing list.pdf", packingList(S15)],
  ["04 Certificate of origin form A (ОШИБКА - выдан торговой палатой).pdf", formA(S15, { no: S15.badFormANo, body: CHAMBER_LK })],
  ["04 Certificate of origin form A (исправлено).pdf", formA(S15, { no: S15.formANo, body: DOC_LK })],
  ["05 Air waybill.pdf", (() => { const d = awbNote(S15); d.signer.name = "Issuing carrier's agent at Colombo"; d.place = "Colombo"; d.stamp = { text: "QATAR AIRWAYS CARGO · AWB ISSUED" }; d.blocks = [{ text: `Charges collect (${S15.incoterm} ${S15.place}). Handling: keep dry, foodstuff.` }]; return d; })()],
  ["06 Freight invoice.pdf", freightInvoice(S15, { name: S15.forwarder.en, addr: S15.forwarder.addr, color: S15.forwarder.color }, S15.freight, S15.awb, `air waybill ${S15.awb}`)],
  ["07 Внешнеторговый контракт.pdf", contract(S15)],
];
S16.payment = "Open account: 100% within 60 days after delivery to the buyer's warehouse. Delivered duty paid: the seller pays the carriage, the import duty, the import VAT and the customs fees.";
const docs16 = [
  ["01 Proforma invoice.pdf", proforma(S16)],
  ["02 Commercial invoice (ОШИБКА - DAP вместо DDP).pdf", invoice({ ...S16, incoterm: "DAP" })],
  ["02 Commercial invoice (исправлено).pdf", invoice(S16)],
  ["03 Packing list.pdf", packingList(S16)],
  ["04 Sea waybill.pdf", seaDoc(S16, { kind: "Sea Waybill", consignee: pty(IMP), containers: S16.containers, seals: S16.seals })],
  ["05 Внешнеторговый контракт.pdf", contract(S16)],
  ["06 Деливери-ордер.pdf", P.deliveryOrder({ ...S16, container: S16.containers[0] }, { no: "BMA-DO-26-22041", day: D(0), against: `Sea waybill ${S16.bl}` })],
];

// ------------------------------------------------------------------ what to choose, and what Sila should catch

/** The opening form's rows for a supplier already on Sila (picked from the list, not added). */
const existing = (rows, f) => rows.map((r) => (r[0] === "Поставщик" ? ["Поставщик", "Кто ваш поставщик?", `Из списка: ${f.supplier.name}`] : r));
const SEL11 = { title: S11.title, sub: `${S11.supplier.name} (Турция) продает очищенный фундук, CIF Новороссийск, ${S11.currency} ${ruNum(total(S11))}, аккредитив ${IMP.bank}. Линия выдает электронный коносамент в Sila, приказу банка-эмитента.`,
  sections: [
    { heading: importerAs, rows: deal(S11, { pay: "Аккредитив", how: "Море", doc: "Электронный коносамент (eBL)", at: "Морской порт Новороссийск", sup: "Турция", books: "Перевозку бронирует поставщик" }) },
    { heading: "Что Sila спросит позже", rows: [["Банк-эмитент", `${IMP.bank}, ${ISSUING.email} (по ссылке)`], ["Аккредитив (загружает банк)", `${S11.lc}, USD ${ruNum(S11.lcAmount)}, страхование 110 % CIF`], ...linesRu(S11), ["Линия (по ссылке поставщика)", `${S11.carrier.name}, ${S11.carrier.email}`], ["eBL", `${S11.bl}, ${S11.vessel} / ${S11.voyage}, контейнеры ${S11.containers.join(", ")}, приказу ${ISSUING.name}`]] },
    { heading: "Кто загружает какой файл", rows: [[S11.supplier.name, "01 проформа-инвойс, 03 инвойс, 04 упаковочный лист, 05 фитосанитарный сертификат, 06 страховой сертификат (сначала на 100 %, затем на 110 %)"], [ISSUING.ru, "02 аккредитив; решение по документам; 09 требование об оплате"], [S11.carrier.name, "07 проект коносамента; eBL в Sila"], [IMP.name, "08 контракт"], ["Агент линии в Новороссийске", "10 деливери-ордер"]] },
    { heading: "Что Sila должна выявить", rows: [["06 страховой сертификат с ошибкой", `Страховая сумма USD ${ruNum(total(S11))} = 100 % стоимости CIF; аккредитив и UCP 600 (ст. 28 f ii) требуют не менее 110 % (USD ${ruNum(total(S11) * 1.1)})`]] },
  ] };
const SEL12 = { title: S12.title, sub: `${S12.supplier.name} (Бразилия) продает 25 000 т тростникового сахара-сырца навалом, CFR Новороссийск, ${S12.currency} ${ruNum(total(S12))}, открытый счет. Судно зафрахтовано, коносамент чартерный, приказу, оригиналы курьером.`,
  sections: [
    { heading: importerAs, rows: deal(S12, { pay: "Открытый счет", how: "Море", doc: "Бумажный коносамент, затем «Навалом на зафрахтованном судне»", at: "Морской порт Новороссийск", sup: "Бразилия", books: "Перевозку бронирует поставщик" }) },
    { heading: "Что Sila спросит позже", rows: [...linesRu(S12), ["Чартерный коносамент", `${S12.bl}, ${S12.vessel}, чартер от ${ruDay(S12.charterParty)}, 25 000,000 т`], ["Сертификат веса", `${S12.weightNo}, драфт-сюрвей в Сантусе`]] },
    { heading: "Кто загружает какой файл", rows: [[S12.supplier.name, "01 проформа-инвойс, 02 инвойс, 03 чартерный коносамент, 04 сертификат веса (сначала с меньшим весом, затем исправленный)"], [IMP.name, "05 контракт, 06 декларация о соответствии ТР ТС 021/2011"], ["Агент судна в Новороссийске", "07 деливери-ордер"]] },
    { heading: "Что Sila должна выявить", rows: [["04 сертификат веса с ошибкой", `Драфт-сюрвей: ${ruNum(25000 - S12.shortBy, 3)} т, в коносаменте и инвойсе 25 000,000 т: расхождение ${ruNum(S12.shortBy, 3)} т`]] },
  ] };
const SEL13 = { title: S13.title, sub: `${S13.supplier.name} (Китай, поставщик досье 05) продает светодиодные светильники, FCA Yiwu, ${S13.currency} ${ruNum(total(S13))}, инкассо D/A, тратта на 90 дней. Контейнерный поезд Иу – Электроугли через Казахстан, экспедитор импортера ${S13.forwarder.name} (досье 06).`,
  sections: [
    { heading: importerAs, rows: existing(deal(S13, { pay: "Документарное инкассо, затем Против акцепта (D/A)", how: "Железная дорога", at: "Железнодорожные станции Москвы", sup: "Китай", books: "Перевозку бронируете вы",
      more: [["Сделка", "Кто бронирует перевозку?", `Ваш экспедитор: из списка, ${S13.forwarder.name}`]] }), S13) },
    { heading: "Что Sila спросит позже", rows: [["Банк импортера", `${IMP.bank}, ${ISSUING.email} (по ссылке)`], ...linesRu(S13), ["Накладная СМГС", `${S13.smgs}, ${S13.wagon}`], ["Переводной вексель", `${S13.boe}, 90 дней после предъявления`]] },
    { heading: "Кто загружает какой файл", rows: [[S13.supplier.name, "01 проформа-инвойс, 02 инвойс (сначала с номером инвойса досье 05, затем исправленный), 03 упаковочный лист, 06 вексель"], [S13.forwarder.name, "04 накладная СМГС, 05 счет за фрахт"], [ISSUING.ru, "07 требование об акцепте"], [IMP.name, "08 контракт, 09 сертификат соответствия"]] },
    { heading: "Что Sila должна выявить", rows: [["02 инвойс с ошибкой", `Номер ${S13.badInvoiceNo} уже есть в досье 05 у того же поставщика: инвойс повторно не принимается`]] },
  ] };
const SEL14 = { title: S14.title, sub: `${S14.supplier.name} (Китай) продает легковые шины, CIP Благовещенск, ${S14.currency} ${ruNum(total(S14))}, предоплата. Перевозку и страхование оплачивает поставщик; ввоз через МАПП Кани-Курган. Шины подлежат обязательной маркировке.`,
  sections: [
    { heading: importerAs, rows: deal(S14, { pay: "Предоплата", how: "Автотранспорт", at: "МАПП Кани-Курган", sup: "Китай", books: "Перевозку бронирует поставщик" }) },
    { heading: "Что Sila спросит позже", rows: [...linesRu(S14), ["Подтверждение платежа", "BSPB-MT103-26-41882"], ["CMR", `${S14.cmr}, ${S14.truck}`], ["Сертификат соответствия ТР ТС 018/2011", `ЕАЭС RU С-${S14.newCertNo}`]] },
    { heading: "Кто загружает какой файл", rows: [[S14.supplier.name, "01 проформа-инвойс, 03 инвойс, 04 упаковочный лист, 05 CMR, 06 страховой сертификат"], [IMP.name, "02 подтверждение платежа, 07 сертификат соответствия (сначала истекший, затем действующий), 08 контракт"]] },
    { heading: "Что Sila должна выявить", rows: [["07 сертификат с ошибкой", `Сертификат ЕАЭС RU С-${S14.certNo} действовал до ${ruDay(D(-5))}: на дату ввоза истек`]] },
  ] };
const SEL15 = { title: S15.title, sub: `${S15.supplier.name} (Шри-Ланка) продает цейлонский черный чай в пачках, FCA Colombo, ${S15.currency} ${ruNum(total(S15))}, открытый счет. Шри-Ланка пользуется системой тарифных преференций ЕАЭС: 75 % ставки при сертификате формы A уполномоченного органа.`,
  sections: [
    { heading: importerAs, rows: deal(S15, { pay: "Открытый счет", how: "Воздух", at: "Аэропорт Шереметьево", sup: "Шри-Ланка", books: "Перевозку бронируете вы",
      more: [["Сделка", "Кто бронирует перевозку?", `Ваш экспедитор: из списка, ${S15.forwarder.name}`]] }) },
    { heading: "Что Sila спросит позже", rows: [...linesRu(S15), ["Сертификат формы A", `${S15.formANo}, Department of Commerce, Sri Lanka`], ["Авиагрузовая накладная", `${S15.awb}, рейсы ${S15.flight}`]] },
    { heading: "Кто загружает какой файл", rows: [[S15.supplier.name, "01 проформа-инвойс, 02 инвойс, 03 упаковочный лист, 04 сертификат формы A (сначала от торговой палаты, затем от Department of Commerce)"], [S15.forwarder.name, "05 авиагрузовая накладная, 06 счет за фрахт"], [IMP.name, "07 контракт"]] },
    { heading: "Что Sila должна выявить", rows: [["04 сертификат с ошибкой", "Сертификат формы A выдан The Ceylon Chamber of Commerce, а не уполномоченным органом Шри-Ланки (Department of Commerce): преференция не подтверждена"]] },
  ] };
const SEL16 = { title: S16.title, sub: `${S16.supplier.name} (Германия) продает шариковые подшипники, DDP Санкт-Петербург (склад покупателя), ${S16.currency} ${ruNum(total(S16))}, открытый счет. Поставщик оплачивает перевозку, пошлину, НДС и сборы; декларирует таможенный представитель импортера.`,
  sections: [
    { heading: importerAs, rows: deal(S16, { pay: "Открытый счет", how: "Море", doc: "Морская накладная", at: "Большой порт Санкт-Петербург", sup: "Германия", books: "Перевозку бронирует поставщик" }) },
    { heading: "Что Sila спросит позже", rows: [...linesRu(S16), ["Морская накладная", `${S16.bl}, ${S16.vessel} / ${S16.voyage}, контейнер ${S16.containers[0]}`]] },
    { heading: "Кто загружает какой файл", rows: [[S16.supplier.name, "01 проформа-инвойс, 02 инвойс (сначала DAP, затем DDP), 03 упаковочный лист, 04 морская накладная"], [IMP.name, "05 контракт"], ["Агент линии в Санкт-Петербурге", "06 деливери-ордер"]] },
    { heading: "Что Sila должна выявить", rows: [["02 инвойс с ошибкой", "В инвойсе DAP Saint Petersburg, в досье и контракте DDP: условия поставки расходятся (кто платит пошлину и НДС)"]] },
  ] };

const SEL11K = { title: "11a. Компании, между которыми передается eBL (к досье 11)", sub: `Электронный коносамент передается только между проверенными компаниями. ${S11.carrier.name} и ${S11.supplier.name} добавляют документы компании; проверяющий Sila их проверяет.`,
  sections: [
    { heading: importerAs, rows: [["Досье", "Новая поставка не открывается", "Это документы компаний к досье 11"]] },
    { heading: "Что Sila спросит позже", rows: [["Линия (вход в Sila)", `${S11.carrier.email}, после установки пароля по ссылке из письма`], ["Поставщик (вход в Sila)", `${S11.supplier.email}, после установки пароля по ссылке из письма`]] },
    { heading: "Кто загружает какой файл", rows: [[S11.carrier.name, "01 выписка из торгового реестра, 02 полномочия на подписание (İmza sirküleri), 03 условия перевозки"], [S11.supplier.name, "04 выписка из торгового реестра, 05 полномочия на подписание"]] },
    { heading: "Что Sila должна выявить", rows: [["—", "Ничего: документы верны; проверяющий Sila отмечает компании проверенными"]] },
  ] };
const shipments = [
  { key: S11.key, select: SEL11, docs: docs11 }, { key: "11a-ebl-kompanii", select: SEL11K, docs: docs11k }, { key: S12.key, select: SEL12, docs: docs12 }, { key: S13.key, select: SEL13, docs: docs13 },
  { key: S14.key, select: SEL14, docs: docs14 }, { key: S15.key, select: SEL15, docs: docs15 }, { key: S16.key, select: SEL16, docs: docs16 },
];
const readme = `# Ручные прогоны 11–16

Импортер: ${IMP.name}; таможенный представитель: ${BROKER}; банк импортера: ${IMP.bank} (по ссылке, ${ISSUING.email}).
Поставщики, экспедиторы, перевозчики и агенты работают по своим ссылкам. В каждой папке: «00 Что выбрать.pdf» и документы в
порядке отправки; файл «(ОШИБКА - …)» загружается первым, затем «(исправлено)».

${[SEL11, SEL11K, SEL12, SEL13, SEL14, SEL15, SEL16].map((s) => `## ${s.title}\n\n${s.sub}\n`).join("\n")}`;

if (require.main === module) {
  const out = path.resolve(process.argv[2] ?? "ru-11-16");
  writePack({ out, readme, shipments }).then((zip) => console.log(`written: ${out} and ${zip}`), (e) => { console.error(e.message); process.exit(1); });
}
module.exports = { S11, S12, S13, S14, S15, S16 };
