// The documents of a simulated shipment, drawn as their senders' papers: each from what the walk's sender states
// (the truth, an Entered) and the file's parties, laid out as the forms and the trade print them (the layouts of
// scripts/reader-forms-ru.mjs, which Sila's reader was measured on): a Chinese supplier's invoice and packing list, a
// contract, a carrier's bill of lading or sea waybill, IATA's air waybill, the CMR's boxes, the СМГС note, the EAEU's
// certificate and declaration of conformity, the certificates of origin (form A, СТ-1, an agreement's form, a chamber's),
// a veterinary or phytosanitary certificate, an insurance certificate, a letter of credit, a bank's transfer, and any
// other paper by its number, date and issuer. Nothing on a page that the truth doesn't state, but its frame, its
// stamp and its signature: what the reader reads off it is compared with the truth field by field (sim/service.ts).

import { COUNTRY, DOC } from "@core/catalog";
import type { DocType, Line } from "@core/types";

export type SimParty = { name: string; addr?: string; country?: string; ids?: string };
export type SimTruth = Record<string, unknown> & { lines?: Line[] };
export type SimCtx = {
  file: string;
  mode: "sea" | "air" | "land" | "rail";
  /** who sends the paper's goods: the seller on a commercial paper, the shipper on a transport document */
  seller: SimParty;
  buyer: SimParty;
  /** the consignee the paper names, as it prints it */
  consignee?: SimParty;
  /** the maker a certificate names */
  producer?: SimParty;
  /** who issues it: a carrier, a chamber, a certification body, a bank */
  issuer?: string;
  /** the certificate of origin's form, as its agreement names it (EAV, СТ-1, EAE, A …) */
  form?: string;
  /** a layout among the type's own (0, 1, …) */
  variant: number;
};

// ---------------------------------------------------------------- the page and its marks
const CSS = `
  @page { size: A4; margin: 0 } * { box-sizing: border-box }
  body { margin: 0; font-family: "DejaVu Sans", "Liberation Sans", Arial, sans-serif; color: #111; font-size: 10.5px; line-height: 1.35 }
  .page { position: relative; width: 794px; height: 1123px; padding: 38px 44px; overflow: hidden; page-break-after: always }
  .stamp { position: absolute; mix-blend-mode: multiply; opacity: .85 }
  table { border-collapse: collapse; width: 100% } td, th { border: 1px solid #222; vertical-align: top; padding: 3px 5px }
  .box { font-size: 8px; color: #333 } .box b { font-size: 9px; color: #000; margin-right: 3px } .v { font-size: 10.5px; margin-top: 2px }
  .r { text-align: right } .c { text-align: center } h1 { font-size: 16px; margin: 0 } h2 { font-size: 13px; margin: 0 }
  .frame { border: 6px double #3a6b4f; outline: 2px solid #9cc0a8; outline-offset: -14px; padding: 26px 30px; height: 100%; background: repeating-linear-gradient(45deg, #fbfdfb, #fbfdfb 6px, #f3f8f4 6px, #f3f8f4 7px) }
  .cap { font-weight: bold; text-transform: uppercase; margin-right: 6px } .para { margin: 7px 0; text-align: justify }
  .lines td, .lines th { font-size: 9.5px }
`;
const page = (body: string) => `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body><div class="page">${body}</div></body></html>`;
let mark = 0;
const stamp = (name: string, mid = "", x = 0, y = 0, r = 58) => {
  const id = `s${++mark}`;
  return `<svg class="stamp" style="left:${x}px;top:${y}px" width="${r * 2 + 8}" height="${r * 2 + 8}" viewBox="0 0 ${r * 2 + 8} ${r * 2 + 8}">
    <defs><path id="${id}" d="M ${r + 4},${r + 4} m -${r - 12},0 a ${r - 12},${r - 12} 0 1,1 ${(r - 12) * 2},0 a ${r - 12},${r - 12} 0 1,1 -${(r - 12) * 2},0"/></defs>
    <g fill="none" stroke="#2a46b8" stroke-width="2.2"><circle cx="${r + 4}" cy="${r + 4}" r="${r}"/><circle cx="${r + 4}" cy="${r + 4}" r="${r - 5}" stroke-width="1"/><circle cx="${r + 4}" cy="${r + 4}" r="${r - 24}" stroke-width="1.2"/></g>
    <text font-family="DejaVu Sans, sans-serif" font-size="10" fill="#2a46b8" letter-spacing="0.6"><textPath href="#${id}">${esc(name.slice(0, 40))} *</textPath></text>
    <text x="${r + 4}" y="${r + 8}" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="10" font-weight="bold" fill="#2a46b8">${esc(mid)}</text></svg>`;
};
const sign = (x = 0, y = 0) => `<svg class="stamp" style="left:${x}px;top:${y}px" width="150" height="50" viewBox="0 0 150 50"><path d="M5 38 C 20 5, 30 48, 42 22 S 60 8, 66 30 S 86 44, 96 14 C 102 2, 108 40, 120 26 S 138 18, 146 24" fill="none" stroke="#1d2f8f" stroke-width="2"/></svg>`;

// ---------------------------------------------------------------- values as papers print them
const esc = (s: unknown) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const MON = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
const str = (v: unknown) => (v === undefined || v === null ? "" : String(v));
/** a date as an English paper prints it ("Nov. 18, 2026"), or a Russian one ("18.11.2026") */
const enDate = (v: unknown) => { const s = str(v).slice(0, 10); if (!/^\d{4}-\d\d-\d\d$/.test(s)) return s; const [y, m, d] = s.split("-").map(Number); return `${MON[m - 1][0]}${MON[m - 1].slice(1).toLowerCase()}. ${d}, ${y}`; };
const ruDate = (v: unknown) => { const s = str(v).slice(0, 10); return /^\d{4}-\d\d-\d\d$/.test(s) ? s.split("-").reverse().join(".") : s; };
const en = (n: unknown, d = 2) => Number(n ?? 0).toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
const ru = (n: unknown, d = 2) => Number(n ?? 0).toLocaleString("ru-RU", { minimumFractionDigits: d, maximumFractionDigits: d }).replace(/[  ]/g, " ");
const country = (cc: unknown, lang: "en" | "ru" = "en") => { const c = COUNTRY[str(cc)]; return c ? (lang === "ru" ? c.ru ?? c.en : c.en) : str(cc); };
const lineName = (l: Line) => l.desc?.en || l.desc?.ru || "Goods";
const hsDotted = (hs: string) => hs.replace(/^(\d{4})(\d{2})(\d{3})(\d)$/, "$1 $2 $3 $4");
const sum = (ls: Line[], k: keyof Line) => ls.reduce((a, l) => a + Number(l[k] ?? 0), 0);
const party = (p?: SimParty) => (p ? `${esc(p.name)}${p.addr ? `<br>${esc(p.addr)}` : ""}${p.ids ? `<br>${esc(p.ids)}` : ""}` : "");
const docName = (type: DocType, lang: "en" | "ru" = "en") => { const d = DOC[type]?.name; return d ? (lang === "ru" ? d.ru ?? d.en : d.en) : type; };

// ---------------------------------------------------------------- commercial papers
function invoice(t: SimTruth, c: SimCtx, title: string): string {
  const lines = t.lines ?? [], cur = str(t.currency) || "USD", total = t.total !== undefined ? Number(t.total) : sum(lines, "value");
  const detailed = lines.some((l) => l.packages || l.grossKg || l.netKg), coded = lines.some((l) => l.hs), origins = lines.some((l) => l.origin), batched = lines.some((l) => l.batch);
  const bank = t.payAccount ? `<div style="margin-top:14px"><b>BANK INFORMATION:</b><br>BENEFICIARY: ${esc(c.seller.name.toUpperCase())}<br>${t.payBic ? `SWIFT CODE: ${esc(t.payBic)}<br>` : ""}A/C NO.: ${esc(t.payAccount)}</div>` : "";
  const buyer = t.buyerName ? { name: str(t.buyerName) } : c.buyer;
  if (c.variant % 2) {
    // drawn in a spreadsheet, bilingual, gridlines and all
    return page(`<style>.xl td{border:1px solid #c9c9c9;padding:2px 4px;font-family:Calibri,Carlito,sans-serif;font-size:10.5px;height:18px}.xl .h{background:#dbe7f3;font-weight:bold}</style>
    <table class="xl">
      <tr><td colspan="${8 + (detailed ? 3 : 0)}" style="font-size:16px;font-weight:bold">${title === "PROFORMA INVOICE" ? "PROFORMA INVOICE / ПРОФОРМА-ИНВОЙС" : "INVOICE / ИНВОЙС"}</td></tr>
      <tr><td>Invoice No. / Инвойс №</td><td colspan="3"><b>${esc(t.number)}</b></td><td>Date / Дата</td><td colspan="${3 + (detailed ? 3 : 0)}"><b>${ruDate(t.date)}</b></td></tr>
      <tr><td>Seller / Продавец</td><td colspan="${7 + (detailed ? 3 : 0)}">${esc(c.seller.name)}, ${esc(c.seller.addr ?? "")}</td></tr>
      <tr><td>Buyer / Покупатель</td><td colspan="${7 + (detailed ? 3 : 0)}">${esc(buyer.name)}${buyer.ids ? `, ${esc(buyer.ids)}` : ""}</td></tr>
      <tr><td>Terms / Условия</td><td colspan="3">${esc(t.incoterm)} (Incoterms 2020)</td><td>Currency / Валюта</td><td colspan="${3 + (detailed ? 3 : 0)}">${esc(cur)}</td></tr>
      <tr class="h"><td class="h">№</td><td class="h">Description / Наименование</td><td class="h">HS code / Код ТН ВЭД</td><td class="h">Origin / Происхождение</td><td class="h">Qty / Кол-во</td><td class="h">Unit / Ед.</td><td class="h">Price / Цена</td><td class="h">Amount / Сумма</td>${detailed ? `<td class="h">Packages / Места</td><td class="h">Net kg / Нетто</td><td class="h">Gross kg / Брутто</td>` : ""}${batched ? `<td class="h">Batch / Партия</td>` : ""}</tr>
      ${lines.map((l, k) => `<tr><td>${k + 1}</td><td>${esc(lineName(l))}</td><td>${esc(l.hs ?? "")}</td><td>${esc(country(l.origin))}</td><td class="r">${l.qty}</td><td>${esc(String(l.unit ?? "").toUpperCase())}</td><td class="r">${Number(l.unitPrice ?? 0).toFixed(2)}</td><td class="r">${Number(l.value ?? 0).toFixed(2)}</td>${detailed ? `<td class="r">${l.packages ?? ""}</td><td class="r">${Number(l.netKg ?? 0).toFixed(2)}</td><td class="r">${Number(l.grossKg ?? 0).toFixed(2)}</td>` : ""}${batched ? `<td>${esc(l.batch ?? "")}</td>` : ""}</tr>`).join("")}
      <tr><td colspan="7" class="r"><b>Total / Итого:</b></td><td class="r"><b>${total.toFixed(2)}</b></td>${detailed ? `<td class="r"><b>${sum(lines, "packages")}</b></td><td class="r"><b>${sum(lines, "netKg").toFixed(2)}</b></td><td class="r"><b>${sum(lines, "grossKg").toFixed(2)}</b></td>` : ""}</tr>
      ${t.marks ? `<tr><td>Marks / Маркировка</td><td colspan="${7 + (detailed ? 3 : 0)}">${esc(t.marks)}</td></tr>` : ""}
      ${t.payAccount ? `<tr><td>SWIFT</td><td colspan="${7 + (detailed ? 3 : 0)}">${esc(t.payBic ?? "")}</td></tr><tr><td>Account / Счет</td><td colspan="${7 + (detailed ? 3 : 0)}">${esc(t.payAccount)}</td></tr>` : ""}
    </table>${stamp(c.seller.name.toUpperCase(), "EXPORT", 520, 640, 58)}${sign(500, 700)}`);
  }
  // a Chinese supplier's own letterhead
  return page(`<div class="c"><h1>${esc(c.seller.name.toUpperCase())}</h1><div>${esc(String(c.seller.addr ?? "").toUpperCase())}</div>
      <h1 style="margin-top:14px;letter-spacing:2px">${title}</h1></div>
    <table style="margin-top:12px;border:none"><tr><td style="border:none;width:55%">TO: <b>${esc(buyer.name.toUpperCase())}</b>${buyer.addr ? `<br>${esc(buyer.addr.toUpperCase())}` : ""}${buyer.ids ? `<br>${esc(buyer.ids)}` : ""}</td>
      <td style="border:none">INVOICE NO.: <b>${esc(t.number)}</b><br>DATE: <b>${enDate(t.date).toUpperCase()}</b><br>TERMS OF DELIVERY: ${esc(t.incoterm)}<br>CURRENCY: ${esc(cur)}</td></tr></table>
    <table class="lines" style="margin-top:8px"><tr><th>NO.</th><th>DESCRIPTION OF GOODS</th>${coded ? "<th>HS CODE</th>" : ""}${origins ? "<th>ORIGIN</th>" : ""}<th>QUANTITY</th><th>UNIT PRICE<br>(${esc(cur)})</th><th>AMOUNT<br>(${esc(cur)})</th>${detailed ? "<th>CTNS</th><th>N.W.<br>(KGS)</th><th>G.W.<br>(KGS)</th>" : ""}</tr>
      ${lines.map((l, k) => `<tr><td>${k + 1}</td><td>${esc(lineName(l).toUpperCase())}${l.batch ? `<br>BATCH: ${esc(l.batch)}` : ""}${l.produced ? `<br>PRODUCTION DATE: ${ruDate(l.produced)}` : ""}${l.expires ? `<br>EXPIRY DATE: ${ruDate(l.expires)}` : ""}</td>${coded ? `<td>${esc(l.hs ?? "")}</td>` : ""}${origins ? `<td>${esc(country(l.origin).toUpperCase())}</td>` : ""}<td class="r">${en(l.qty, 0)} ${esc(String(l.unit ?? "").toUpperCase())}</td><td class="r">${en(l.unitPrice)}</td><td class="r">${en(l.value)}</td>${detailed ? `<td class="r">${l.packages ?? ""}</td><td class="r">${en(l.netKg)}</td><td class="r">${en(l.grossKg)}</td>` : ""}</tr>`).join("")}
      <tr><td colspan="${2 + (coded ? 1 : 0) + (origins ? 1 : 0)}"><b>TOTAL:</b></td><td class="r"><b>${en(sum(lines, "qty"), 0)}</b></td><td></td><td class="r"><b>${esc(cur)} ${en(total)}</b></td>${detailed ? `<td class="r"><b>${sum(lines, "packages")}</b></td><td class="r"><b>${en(sum(lines, "netKg"))}</b></td><td class="r"><b>${en(sum(lines, "grossKg"))}</b></td>` : ""}</tr></table>
    ${t.marks ? `<div style="margin-top:8px">SHIPPING MARKS: ${esc(t.marks)}</div>` : ""}
    ${bank}
    <div style="position:absolute;right:60px;top:860px;width:260px;text-align:center"><b>${esc(c.seller.name.toUpperCase())}</b><div style="height:90px"></div><div style="border-top:1px solid #000">AUTHORIZED SIGNATURE</div></div>
    ${stamp(c.seller.name.toUpperCase(), title === "PROFORMA INVOICE" ? "PROFORMA" : "INVOICE", 560, 830, 58)}${sign(560, 890)}`);
}

function packingList(t: SimTruth, c: SimCtx): string {
  const lines = t.lines ?? [];
  return page(`<div class="c"><h1>${esc(c.seller.name.toUpperCase())}</h1><div>${esc(String(c.seller.addr ?? "").toUpperCase())}</div><h1 style="margin-top:14px;letter-spacing:2px">PACKING LIST</h1></div>
    <table style="margin-top:12px;border:none"><tr><td style="border:none;width:55%">TO: <b>${esc(c.buyer.name.toUpperCase())}</b>${c.buyer.addr ? `<br>${esc(c.buyer.addr.toUpperCase())}` : ""}</td><td style="border:none">PACKING LIST NO.: <b>${esc(t.number)}</b><br>DATE: <b>${enDate(t.date).toUpperCase()}</b></td></tr></table>
    <table class="lines" style="margin-top:10px"><tr><th>NO.</th><th>DESCRIPTION OF GOODS</th><th>QTY</th><th>CTNS</th><th>N.W.<br>(KGS)</th><th>G.W.<br>(KGS)</th>${lines.some((l) => l.batch) ? "<th>BATCH</th>" : ""}</tr>
      ${lines.map((l, k) => `<tr><td>${k + 1}</td><td>${esc(lineName(l).toUpperCase())}</td><td class="r">${en(l.qty, 0)} ${esc(String(l.unit ?? "").toUpperCase())}</td><td class="r">${l.packages ?? ""}</td><td class="r">${en(l.netKg)}</td><td class="r">${en(l.grossKg)}</td>${lines.some((x) => x.batch) ? `<td>${esc(l.batch ?? "")}${l.expires ? ` / EXP ${ruDate(l.expires)}` : ""}</td>` : ""}</tr>`).join("")}
      <tr><td colspan="3"><b>TOTAL:</b></td><td class="r"><b>${sum(lines, "packages")} CTNS</b></td><td class="r"><b>${en(sum(lines, "netKg"))}</b></td><td class="r"><b>${en(sum(lines, "grossKg"))}</b></td>${lines.some((l) => l.batch) ? "<td></td>" : ""}</tr></table>
    ${stamp(c.seller.name.toUpperCase(), "PACKING", 560, 700, 58)}${sign(560, 760)}`);
}

function contract(t: SimTruth, c: SimCtx): string {
  const [y, m, d] = str(t.date).slice(0, 10).split("-").map(Number);
  const MONTHS = ["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"];
  return page(`<div style="display:flex;gap:24px"><div style="flex:1"><h2 class="c">КОНТРАКТ № ${esc(t.number)}</h2><div style="display:flex;justify-content:space-between;margin-top:8px"><span>г. Москва</span><span>«${d}» ${MONTHS[(m || 1) - 1]} ${y} г.</span></div>
      <div class="para">${esc(c.seller.name)}, именуемая в дальнейшем «Продавец», с одной стороны, и ${esc(c.buyer.name)}, именуемое в дальнейшем «Покупатель», с другой стороны, заключили настоящий контракт о нижеследующем:</div>
      <div class="para"><b>1. ПРЕДМЕТ КОНТРАКТА</b><br>1.1. Продавец продает, а Покупатель покупает товары в количестве и ассортименте согласно Спецификациям, являющимся неотъемлемой частью настоящего контракта.</div></div>
    <div style="flex:1"><h2 class="c">CONTRACT No. ${esc(t.number)}</h2><div style="display:flex;justify-content:space-between;margin-top:8px"><span>Moscow</span><span>${enDate(t.date)}</span></div>
      <div class="para">${esc(c.seller.name)}, hereinafter the "Seller", on the one hand, and ${esc(c.buyer.name)}, hereinafter the "Buyer", on the other hand, have concluded the present contract as follows:</div>
      <div class="para"><b>1. SUBJECT OF THE CONTRACT</b><br>1.1. The Seller sells and the Buyer buys the goods according to the Specifications, an integral part of this contract.</div></div></div>
    <div style="display:flex;justify-content:space-between;margin-top:60px;position:relative"><div><b>ПРОДАВЕЦ / SELLER</b><br>${esc(c.seller.name)}<br><br>_______________</div><div><b>ПОКУПАТЕЛЬ / BUYER</b><br>${esc(c.buyer.name)}<br><br>_______________</div>
    ${stamp(c.seller.name.toUpperCase(), "CONTRACT", 40, 40, 54)}${stamp(c.buyer.name, "МОСКВА", 470, 40, 54)}${sign(80, 80)}${sign(500, 80)}</div>`);
}

// ---------------------------------------------------------------- transport documents
const tb = (label: string, val: string, style = "") => `<td style="${style}"><div class="box">${label}</div><div class="v">${val}</div></td>`;
function billOfLading(type: DocType, t: SimTruth, c: SimCtx): string {
  const carrier = c.issuer ?? "BALTIC OCEAN LINE LTD.", title = type === "SWB" ? "SEA WAYBILL" : type === "HBL" ? "HOUSE BILL OF LADING" : type === "FBL" ? "FIATA MULTIMODAL TRANSPORT BILL OF LADING" : "BILL OF LADING";
  const cons = c.consignee ? `${esc(c.consignee.name.toUpperCase())}${c.consignee.addr ? `<br>${esc(c.consignee.addr.toUpperCase())}` : ""}` : "TO ORDER";
  return page(`<table>
      <tr>${tb("Shipper", `${esc(c.seller.name.toUpperCase())}<br>${esc(String(c.seller.addr ?? "").toUpperCase())}`, "width:52%;height:72px")}<td rowspan="2"><div class="r">B/L No. <b style="font-size:14px">${esc(t.number)}</b></div><h1 class="c" style="margin-top:14px">${title}</h1>${type === "SWB" ? `<div class="c">NON-NEGOTIABLE</div>` : `<div class="c">FOR PORT-TO-PORT OR COMBINED TRANSPORT</div>`}<div class="c" style="margin-top:10px;font-weight:bold">${esc(carrier.toUpperCase())}</div><div class="c box">Shipped on board in apparent good order and condition unless otherwise stated herein.</div></td></tr>
      <tr>${tb("Consignee", cons, "height:72px")}</tr>
      <tr>${tb("Notify Party", `${esc(c.buyer.name.toUpperCase())}${c.buyer.ids ? `, ${esc(c.buyer.ids)}` : ""}`, "height:56px")}${tb("Place of Receipt", esc(String(t.pol ?? "").toUpperCase()))}</tr>
      <tr>${tb("Ocean Vessel / Voy. No.", `${esc(t.vessel ?? "")}${t.voyage ? ` / ${esc(t.voyage)}` : ""}`)}${tb("Port of Loading", esc(String(t.pol ?? "").toUpperCase()))}</tr>
      <tr>${tb("Port of Discharge", esc(String(t.pod ?? "").toUpperCase()))}${tb("Place of Delivery", esc(String(t.pod ?? "").toUpperCase()))}</tr></table>
    <table style="margin-top:-1px"><tr><th class="box">Container No. / Seal No.<br>Marks and Numbers</th><th class="box">No. of Containers or Packages</th><th class="box" style="width:36%">Description of Goods</th><th class="box">Gross Weight (KGS)</th><th class="box">Measurement (CBM)</th></tr>
      <tr style="height:190px"><td>${esc(t.container ?? "")}</td><td>${t.packages ? `${t.packages} PACKAGES` : ""}</td><td>SHIPPER'S LOAD, COUNT AND SEAL<br>SAID TO CONTAIN:<br>${esc(String(c.issuer && t.goods ? t.goods : "GENERAL CARGO").toUpperCase())}<br>${t.charterParty ? `FREIGHT PAYABLE AS PER CHARTER PARTY DATED ${enDate(t.charterParty).toUpperCase()}` : "FREIGHT PREPAID"}</td><td class="r">${en(t.grossKg)}</td><td class="r"></td></tr></table>
    <table style="margin-top:-1px"><tr>${tb("Freight & Charges", "AS ARRANGED", "width:34%;height:50px")}${tb("Prepaid at", esc(String(t.pol ?? "").toUpperCase()))}${tb("Number of Original B(s)/L", type === "SWB" ? "NONE" : "THREE (3)")}</tr>
      <tr>${tb("Place and Date of Issue", `${esc(String(t.pol ?? "").toUpperCase())}, ${enDate(t.date).toUpperCase()}`, "height:50px")}${tb("Laden on Board the Vessel — Date", enDate(t.date).toUpperCase())}<td style="position:relative;height:120px"><div class="box">Signed for the Carrier ${esc(carrier)} as Carrier</div>${stamp(carrier.toUpperCase(), "AS CARRIER", 50, 20, 48)}${sign(20, 50)}</td></tr></table>`);
}
function airWaybill(t: SimTruth, c: SimCtx): string {
  const carrier = c.issuer ?? "SIBERIAN AIR CARGO LLC", n = str(t.number), shown = /^\d{3}-\d{8}$/.test(n) ? `${n.slice(0, 8)} ${n.slice(8)}` : n;
  return page(`<div style="display:flex;justify-content:space-between"><b style="font-size:14px">${esc(shown)}</b><b style="font-size:14px">${esc(n)}</b></div>
    <table style="margin-top:4px">
      <tr>${tb("Shipper's Name and Address", party(c.seller), "width:50%;height:70px")}<td><div class="box">Not negotiable</div><h1>Air Waybill</h1><div>Issued by <b>${esc(carrier)}</b></div></td></tr>
      <tr>${tb("Consignee's Name and Address", party(c.consignee ?? c.buyer), "height:70px")}<td class="box">It is agreed that the goods described herein are accepted in apparent good order and condition (except as noted) for carriage SUBJECT TO THE CONDITIONS OF CONTRACT ON THE REVERSE HEREOF.</td></tr>
      <tr>${tb("Airport of Departure (Addr. of First Carrier) and Requested Routing", esc(String(t.pol ?? "").toUpperCase()))}${tb("Accounting Information", "FREIGHT PREPAID")}</tr>
      <tr>${tb("Airport of Destination", esc(String(t.pod ?? "").toUpperCase()))}${tb("Requested Flight/Date", `${esc(t.flight ?? "")} / ${enDate(t.date).toUpperCase()}`)}</tr></table>
    <table style="margin-top:-1px"><tr><th class="box">No. of Pieces RCP</th><th class="box">Gross Weight</th><th class="box">kg lb</th><th class="box">Rate Class</th><th class="box">Chargeable Weight</th><th class="box" style="width:34%">Nature and Quantity of Goods (incl. Dimensions or Volume)</th></tr>
      <tr style="height:170px"><td class="c">${t.packages ?? ""}</td><td class="r">${en(t.grossKg, 1)}</td><td>K</td><td>Q</td><td class="r">${en(Number(t.grossKg ?? 0) + 20, 1)}</td><td>CONSOLIDATED CARGO</td></tr></table>
    <table style="margin-top:-1px"><tr><td style="height:120px;position:relative" colspan="2"><div class="box">Executed on (date) <b>${enDate(t.date).toUpperCase()}</b> at (place) <b>${esc(String(t.pol ?? "").toUpperCase())}</b> &nbsp; Signature of Issuing Carrier or its Agent</div>${stamp(carrier.toUpperCase(), "AGENT", 420, 10, 46)}${sign(200, 40)}</td></tr></table>`);
}
function cmr(t: SimTruth, c: SimCtx): string {
  const carrier = c.issuer ?? "ООО «ТрансЛайн Логистик»";
  const b = (no: string, ru_: string, en_: string, val: string, style = "") => `<td style="${style}"><div class="box"><b>${no}</b>${ru_} / ${en_}</div><div class="v">${val}</div></td>`;
  return page(`<table>
      <tr>${b("1", "Отправитель (наименование, адрес, страна)", "Sender (name, address, country)", party(c.seller), "width:50%;height:78px")}
        <td><div class="c"><b style="font-size:12px">МЕЖДУНАРОДНАЯ ТОВАРНО-ТРАНСПОРТНАЯ НАКЛАДНАЯ</b><br>INTERNATIONAL CONSIGNMENT NOTE</div><div class="c" style="font-size:22px;font-weight:bold;margin-top:6px">CMR</div><div class="r">№ <b style="font-size:14px">${esc(t.number)}</b></div></td></tr>
      <tr>${b("2", "Получатель (наименование, адрес, страна)", "Consignee (name, address, country)", party(c.consignee ?? c.buyer), "height:78px")}${b("16", "Перевозчик (наименование, адрес, страна)", "Carrier (name, address, country)", esc(carrier))}</tr>
      <tr>${b("3", "Место разгрузки груза", "Place of delivery of the goods", esc(t.pod ?? ""), "height:48px")}${b("17", "Последующие перевозчики", "Successive carriers", "")}</tr>
      <tr>${b("4", "Место и дата погрузки груза", "Place and date of taking over the goods", `${esc(t.pol ?? "")}<br>${ruDate(t.date)}`, "height:52px")}${b("18", "Оговорки и замечания перевозчика", "Carrier's reservations and observations", "")}</tr>
      <tr>${b("5", "Прилагаемые документы", "Documents attached", "Invoice, Packing list", "height:44px")}${b("19", "Особые согласования", "Special agreements", "")}</tr></table>
    <table style="margin-top:-1px"><tr><th class="box">6 Знаки и номера<br>Marks and Nos</th><th class="box">7 Количество мест<br>Number of packages</th><th class="box">8 Род упаковки<br>Method of packing</th><th class="box" style="width:30%">9 Наименование груза<br>Nature of the goods</th><th class="box">10 Статистический номер<br>Statistical number</th><th class="box">11 Вес брутто, кг<br>Gross weight in kg</th><th class="box">12 Объем, м³<br>Volume in m³</th></tr>
      <tr style="height:150px"><td>N/M</td><td class="c">${t.packages ?? ""}</td><td>коробки / cartons</td><td>Генеральный груз / General cargo</td><td></td><td class="r">${ru(t.grossKg, 0)}</td><td class="r"></td></tr></table>
    <table style="margin-top:-1px"><tr>${b("13", "Указания отправителя", "Sender's instructions", "Таможенное оформление в месте назначения", "width:50%;height:60px")}${b("20", "Подлежит оплате", "To be paid by", "Отправитель / Sender")}</tr>
      <tr><td style="height:70px"><div class="box"><b>21</b>Составлена в / Established in: <b>${esc(String(t.pol ?? "").split(",")[0])}</b> &nbsp; Дата / on: <b>${ruDate(t.date)}</b></div></td><td><div class="box"><b>25</b>Регистрационный номер / Registration No.</div><div class="v"><b>${esc(t.plate ?? "")}</b></div></td></tr>
      <tr><td style="height:120px;position:relative"><div class="box"><b>22</b>Подпись и штамп отправителя / Signature and stamp of the sender</div>${stamp(c.seller.name.toUpperCase(), "EXPORT", 160, 14, 50)}${sign(40, 50)}</td><td style="position:relative"><div class="box"><b>23</b>Подпись и штамп перевозчика / Signature and stamp of the carrier</div>${stamp(carrier.toUpperCase(), "CMR", 160, 14, 50)}${sign(30, 50)}<div class="box" style="margin-top:70px"><b>24</b>Груз получен / Goods received</div></td></tr></table>`);
}
function smgs(t: SimTruth, c: SimCtx): string {
  const b = (no: string, ru_: string, zh: string, val: string, style = "") => `<td style="${style}"><div class="box"><b>${no}</b>${ru_} / ${zh}</div><div class="v">${val}</div></td>`;
  return page(`<div class="c"><b>СМГС — Накладная / 国际货协运单</b> &nbsp; <span class="box">1 — Оригинал накладной / 运单正本</span></div>
    <table style="margin-top:6px">
      <tr>${b("1", "Отправитель", "发货人", party(c.seller), "width:50%;height:70px")}${b("29", "Отправка №", "运单号码", `<b style="font-size:14px">${esc(t.number)}</b>`)}</tr>
      <tr>${b("2", "Станция отправления", "发站", esc(t.pol ?? ""), "height:40px")}${b("3", "Заявления отправителя", "发货人声明", "")}</tr>
      <tr>${b("4", "Получатель", "收货人", party(c.consignee ?? c.buyer), "height:70px")}${b("6", "Пограничные станции переходов", "国境口岸站", "Маньчжурия / Забайкальск")}</tr>
      <tr>${b("5", "Станция назначения", "到站", esc(t.pod ?? ""), "height:40px")}${b("26", "Дата заключения договора перевозки", "缔结运输合同日期", `<b>${ruDate(t.date)}</b>`)}</tr>
      <tr>${b("7", "Вагон", "车辆", esc(t.container ? `контейнер ${t.container}` : ""), "height:36px")}${b("19", "Пломбы", "封印", "1 — ZZ204518")}</tr></table>
    <table style="margin-top:-1px"><tr><th class="box" style="width:34%">15 Наименование груза / 货物名称</th><th class="box">16 Род упаковки / 包装种类</th><th class="box">17 Количество мест / 件数</th><th class="box">18 Масса (в кг) / 重量（公斤）</th></tr>
      <tr style="height:140px"><td>Груз генеральный / 普通货物</td><td>ящики / 箱</td><td class="c">${t.packages ?? ""}</td><td class="r">${ru(t.grossKg, 0)}</td></tr></table>
    <table style="margin-top:-1px"><tr>${b("22", "Перевозчики", "承运人", "КЖД / 中国铁路 — РЖД", "width:50%;height:44px")}${b("23", "Уплата провозных платежей", "运送费用的支付", "РЖД")}</tr>
      <tr>${b("24", "Документы, приложенные отправителем", "发货人添附的文件", "Инвойс, упаковочный лист", "height:44px")}<td style="position:relative;height:120px"><div class="box"><b>Календарный штемпель станции отправления / 发站日期戳</b></div>${stamp("STATION OF DEPARTURE", ruDate(t.date), 120, 20, 46)}</td></tr></table>`);
}

// ---------------------------------------------------------------- certificates
function conformity(type: DocType, t: SimTruth, c: SimCtx): string {
  const body = c.issuer ?? "Общество с ограниченной ответственностью «Центр сертификации «Стандарт-Тест»";
  const what = type === "DOCONF" ? "ДЕКЛАРАЦИЯ О СООТВЕТСТВИИ" : "СЕРТИФИКАТ СООТВЕТСТВИЯ";
  const goods = (t.lines ?? []).map((l) => lineName(l)).join("; ") || "Продукция";
  return page(`<div class="frame">
    <div class="c"><h2>ЕВРАЗИЙСКИЙ ЭКОНОМИЧЕСКИЙ СОЮЗ</h2><h1 style="margin-top:4px">${what}</h1><div style="margin-top:8px;font-size:12px">№ ${esc(t.number)}</div></div>
    ${type === "DOCONF" ? "" : `<div class="para" style="margin-top:16px"><span class="cap">Орган по сертификации</span>${esc(body)}. Место нахождения: 115114, Россия, город Москва, Дербеневская набережная, дом 11.</div>`}
    <div class="para"><span class="cap">Заявитель</span>${esc(c.buyer.name)}${c.buyer.addr ? `. Место нахождения: ${esc(c.buyer.addr)}` : ""}${c.buyer.ids ? `. ${esc(c.buyer.ids)}` : ""}.</div>
    <div class="para"><span class="cap">Изготовитель</span>«${esc(c.producer?.name ?? c.seller.name)}». Место нахождения: ${esc(c.producer?.addr ?? c.seller.addr ?? "")}.</div>
    <div class="para"><span class="cap">Продукция</span>${esc(goods)}. Серийный выпуск.</div>
    ${(t.lines ?? []).some((l) => l.hs) ? `<div class="para"><span class="cap">Код ТН ВЭД ЕАЭС</span>${(t.lines ?? []).map((l) => hsDotted(String(l.hs ?? ""))).join(", ")}</div>` : ""}
    <div class="para"><span class="cap">Соответствует требованиям</span>ТР ТС 004/2011 «О безопасности низковольтного оборудования»</div>
    <div class="para" style="margin-top:14px"><span class="cap">${type === "DOCONF" ? "Дата регистрации декларации о соответствии" : "Срок действия с"}</span>${ruDate(t.date)} ${t.validUntil ? `<span class="cap">${type === "DOCONF" ? "Декларация о соответствии действительна по" : "по"}</span>${ruDate(t.validUntil)} <span class="cap">включительно</span>` : ""}</div>
    <div style="margin-top:34px;display:flex;justify-content:space-between"><div>Руководитель (уполномоченное<br>лицо)</div><div style="width:150px;border-bottom:1px solid #000"></div><div>Иванов Игорь Сергеевич</div></div>
    <div style="margin-top:6px">М.П.</div>${stamp(body.replace(/^Общество с ограниченной ответственностью /, "ООО ").replace(/[«»]/g, ""), "", 330, 880)}${sign(300, 905)}
  </div>`);
}
function origin(t: SimTruth, c: SimCtx): string {
  const form = c.form ?? (t.form === "a" ? "A" : ""), issuedIn = str(t.issuedIn), body = c.issuer ?? str(t.issuingBody) ?? "Chamber of Commerce";
  const lines = t.lines ?? [];
  const box = (no: string, label: string, val: string, style = "") => `<td style="${style}"><div class="box"><b>${no}.</b>${label}</div><div class="v">${val}</div></td>`;
  if (/^(СТ-1|CT-1)$/i.test(form)) {
    return page(`<table>
      <tr>${box("1", "Грузоотправитель/экспортер (наименование и адрес)", party(c.seller), "width:50%;height:90px")}<td rowspan="2"><div class="r">№ <b style="font-size:13px">${esc(t.number)}</b></div><h2 class="c" style="margin-top:12px">СЕРТИФИКАТ<br>о происхождении товара</h2><div class="c">форма СТ-1</div>
        <div style="margin-top:14px">Выдан в <b>${esc(country(issuedIn, "ru"))}</b></div><div class="box">(наименование страны)</div><div style="margin-top:8px">Для предоставления в <b>Российская Федерация</b></div></td></tr>
      <tr>${box("2", "Грузополучатель/импортер (наименование и адрес)", party(c.consignee ?? c.buyer), "height:90px")}</tr></table>
    <table style="margin-top:-1px"><tr><th class="box" style="width:6%">5. №</th><th class="box" style="width:16%">6. Количество мест</th><th class="box">7. Описание товара</th><th class="box" style="width:13%">8. Код товара по ТН ВЭД</th><th class="box" style="width:14%">9. Вес брутто/нетто (кг)</th><th class="box">Страна происхождения</th></tr>
      ${lines.map((l, k) => `<tr><td>${k + 1}</td><td>${l.packages ?? ""}</td><td>${esc(lineName(l))}</td><td>${esc(l.hs ?? "")}</td><td>${ru(l.grossKg, 0)} / ${ru(l.netKg, 0)}</td><td>${esc(country(l.origin, "ru"))}</td></tr>`).join("")}</table>
    <table style="margin-top:-1px"><tr><td style="width:50%;height:230px;position:relative"><div class="box"><b>11. Удостоверение</b></div><div style="margin-top:6px">Настоящим удостоверяется, что декларация заявителя соответствует действительности</div>
        <div style="margin-top:20px">${esc(body)}</div><div style="margin-top:40px">${ruDate(t.date)}</div>${stamp(body.toUpperCase(), issuedIn, 170, 110, 54)}${sign(40, 140)}</td>
      <td><div class="box"><b>12. Декларация</b></div><div style="margin-top:6px">Нижеподписавшийся заявляет, что все товары произведены в <b>${esc(country(issuedIn, "ru"))}</b>.</div></td></tr></table>`);
  }
  const title = form === "A" ? "GENERALISED SYSTEM OF PREFERENCES<br>CERTIFICATE OF ORIGIN<br>(Combined declaration and certificate)<br>FORM A" : form ? `CERTIFICATE OF ORIGIN<br>FORM ${esc(form)}` : `CERTIFICATE OF ORIGIN<br>OF ${esc(country(issuedIn).toUpperCase())}`;
  return page(`<table>
      <tr>${box("1", "Goods consigned from (Exporter's business name, address, country)", party(c.seller), "width:52%;height:80px")}<td rowspan="3"><div>Certificate No. <b>${esc(t.number)}</b></div><h1 class="c" style="margin-top:24px">${title}</h1><div class="c" style="margin-top:10px">Issued in <b>${esc(country(issuedIn).toUpperCase())}</b></div></td></tr>
      <tr>${box("2", "Goods consigned to (Consignee's name, address, country)", party(c.consignee ?? c.buyer), "height:80px")}</tr>
      <tr>${box("3", "Means of transport and route (as far as known)", `FROM ${esc(country(issuedIn).toUpperCase())} TO RUSSIA`, "height:60px")}</tr></table>
    <table style="margin-top:-1px"><tr><th class="box" style="width:6%">5. Item number</th><th class="box">7. Number and kind of packages; description of goods</th><th class="box" style="width:12%">8. H.S. Code / Origin criterion</th><th class="box" style="width:14%">9. Gross weight or other quantity</th><th class="box" style="width:12%">Country of origin</th></tr>
      ${lines.map((l, k) => `<tr><td>${k + 1}</td><td>${l.packages ?? ""} PACKAGES OF ${esc(lineName(l).toUpperCase())}</td><td>${esc(l.hs ?? "")}</td><td>${en(l.grossKg, 0)} KG</td><td>${esc(country(l.origin).toUpperCase())}</td></tr>`).join("")}</table>
    <table style="margin-top:-1px"><tr><td style="width:50%;height:240px;position:relative"><div class="box"><b>11. Certification</b></div><div style="margin-top:6px">It is hereby certified, on the basis of control carried out, that the declaration by the exporter is correct.</div>
        <div style="margin-top:20px">${esc(body)}</div><div style="margin-top:40px">${enDate(t.date).toUpperCase()}</div><div class="box">Place and date, signature and stamp of certifying authority</div>${stamp(body.toUpperCase(), issuedIn, 150, 110, 54)}${sign(40, 150)}</td>
      <td style="position:relative"><div class="box"><b>12. Declaration by the exporter</b></div><div style="margin-top:6px">The undersigned hereby declares that the above details and statements are correct; that all the goods were produced in <b>${esc(country(issuedIn).toUpperCase())}</b>${c.producer ? ` by ${esc(c.producer.name)}` : ""}.</div>${sign(60, 160)}</td></tr></table>`);
}
function health(type: DocType, t: SimTruth, c: SimCtx): string {
  const body = c.issuer ?? str(t.issuingBody) ?? "Veterinary authority";
  const cell = (no: string, label: string, val: string, extra = "") => `<td ${extra}><div class="box"><b>${no}</b>${label}</div><div class="v">${val}</div></td>`;
  const title = type === "PHYTO" ? "ФИТОСАНИТАРНЫЙ СЕРТИФИКАТ / PHYTOSANITARY CERTIFICATE" : "ВЕТЕРИНАРНЫЙ СЕРТИФИКАТ / VETERINARY CERTIFICATE";
  const batches = (t.covers as { batches?: string[] } | undefined)?.batches ?? [];
  return page(`<table>
    <tr><td rowspan="2" style="width:48%"><div class="box"><b>1.1</b>Название и адрес грузоотправителя / Name and address of consignor:</div><div class="v">${party(c.seller)}</div></td>${cell("1.5", "Сертификат № / Certificate No.", `<b style="font-size:13px">${esc(t.number)}</b>`)}</tr>
    <tr><td><h2 style="font-size:12px">${title}</h2></td></tr>
    <tr>${cell("1.2", "Название и адрес грузополучателя / Name and address of consignee:", party(c.consignee ?? c.buyer))}${cell("1.6", "Страна происхождения товара / Country of origin:", esc(country((t.lines ?? [])[0]?.origin ?? c.seller.country)))}</tr>
    <tr>${cell("1.8", "Партии / Batches:", esc(batches.join(", ")))}${cell("1.7", "Действителен до / Valid until:", ruDate(t.validUntil))}</tr></table>
    <div style="margin-top:20px;position:relative;height:260px"><div>Выдан / Issued: ${esc(body)}</div><div>Дата выдачи / Date of issue: <b>${ruDate(t.date)}</b></div>${t.verifyRef ? `<div>Код проверки / Verification code: ${esc(t.verifyRef)}</div>` : ""}${stamp(body.toUpperCase(), "VET", 380, 40, 54)}${sign(240, 120)}</div>`);
}
function insurance(t: SimTruth, c: SimCtx): string {
  const insurer = c.issuer ?? "PICC PROPERTY AND CASUALTY COMPANY LIMITED";
  return page(`<div class="c"><h1>${esc(insurer.toUpperCase())}</h1><h1 style="margin-top:14px">CERTIFICATE OF INSURANCE</h1></div>
    <table style="margin-top:16px">
      <tr>${tb("Certificate No.", `<b>${esc(t.number)}</b>`, "width:50%")}${tb("Date of issue", enDate(t.date))}</tr>
      <tr>${tb("Assured", party(c.seller))}${tb("Insured amount", `${esc(t.currency ?? "USD")} ${en(t.total)}`)}</tr>
      <tr>${tb("From", esc(t.pol ?? ""))}${tb("To", esc(t.pod ?? ""))}</tr>
      <tr>${tb("Commencement of cover", enDate(t.effective))}${tb("Conditions", "INSTITUTE CARGO CLAUSES (A) 1/1/2009; INSTITUTE WAR AND STRIKES CLAUSES")}</tr>
      <tr>${tb("Claims payable at", "MOSCOW, RUSSIA")}${tb("Survey agent", "LLOYD'S AGENCY, SAINT PETERSBURG")}</tr></table>
    <div style="position:relative;height:220px;margin-top:20px">${stamp(insurer.toUpperCase(), "INSURANCE", 420, 30, 56)}${sign(300, 110)}<div style="position:absolute;left:300px;top:170px">AUTHORIZED SIGNATURE</div></div>`);
}
function credit(t: SimTruth, c: SimCtx): string {
  const calls = (t.calls as string[] | undefined) ?? [];
  const f = (tag: string, label: string, v: string) => `<tr><td style="width:9%">${tag}</td><td style="width:30%">${label}</td><td>${v}</td></tr>`;
  return page(`<h2>MT 700 ISSUE OF A DOCUMENTARY CREDIT</h2><div class="box">Sender: ${esc(c.issuer ?? "PJSC SEVERNY BANK")} &nbsp; Receiver: ${esc(t.availableWith ?? "ADVISING BANK")}</div>
    <table style="margin-top:10px">${f("27", "Sequence of Total", "1/1")}${f("40A", "Form of Documentary Credit", "IRREVOCABLE")}${f("20", "Documentary Credit Number", `<b>${esc(t.number)}</b>`)}
      ${f("31C", "Date of Issue", ruDate(t.date))}${f("40E", "Applicable Rules", esc(t.rules ?? "UCP LATEST VERSION"))}${f("31D", "Date and Place of Expiry", `${ruDate(t.validUntil)} CHINA`)}
      ${f("50", "Applicant", party(c.buyer))}${f("59", "Beneficiary", party(c.seller))}${f("32B", "Currency Code, Amount", `${esc(t.currency ?? "USD")} ${en(t.total)}`)}
      ${t.tolerance ? f("39A", "Percentage Credit Amount Tolerance", `${t.tolerance}/${t.tolerance}`) : ""}${f("41A", "Available With ... By ...", `${esc(t.availableWith ?? "ANY BANK")} BY PAYMENT`)}
      ${f("44C", "Latest Date of Shipment", ruDate(t.latestShipment))}${f("46A", "Documents Required", calls.map((x) => `+ ${esc(docName(x as DocType).toUpperCase())}`).join("<br>"))}
      ${t.presentationDays ? f("48", "Period for Presentation in Days", `${t.presentationDays} DAYS AFTER THE DATE OF SHIPMENT`) : ""}</table>`);
}
function transfer(t: SimTruth, c: SimCtx): string {
  return page(`<h2>MT 103 SINGLE CUSTOMER CREDIT TRANSFER — CONFIRMATION</h2><div class="box">${esc(c.issuer ?? "PJSC SEVERNY BANK")}</div>
    <table style="margin-top:10px"><tr><td style="width:30%">20: Sender's Reference</td><td><b>${esc(t.number)}</b></td></tr><tr><td>32A: Value Date, Currency, Amount</td><td>${ruDate(t.date)} ${esc(t.currency ?? "USD")} ${en(t.total)}</td></tr>
      <tr><td>50K: Ordering Customer</td><td>${party(c.buyer)}</td></tr><tr><td>59: Beneficiary Customer</td><td>${t.payAccount ? `/${esc(t.payAccount)}<br>` : ""}${party(c.seller)}</td></tr><tr><td>71A: Details of Charges</td><td>SHA</td></tr></table>
    ${stamp(String(c.issuer ?? "SEVERNY BANK").toUpperCase(), "ИСПОЛНЕНО", 520, 330, 56)}`);
}
/** any other paper: its title, number, date, issuer and term, as a form that has no layout of its own prints them */
function paper(type: DocType, t: SimTruth, c: SimCtx): string {
  const body = c.issuer ?? str(t.issuingBody) ?? c.seller.name;
  return page(`<div class="c"><h1>${esc(docName(type).toUpperCase())}</h1><div style="margin-top:4px">${esc(docName(type, "ru"))}</div></div>
    <table style="margin-top:18px"><tr>${tb("No. / Номер", `<b>${esc(t.number)}</b>`, "width:50%")}${tb("Date / Дата", ruDate(t.date))}</tr>
      <tr>${tb("Issued by / Выдан", esc(body))}${tb("Valid until / Действителен до", ruDate(t.validUntil))}</tr>
      ${c.consignee ? `<tr>${tb("Consignee / Получатель", party(c.consignee))}${tb("", "")}</tr>` : ""}
      ${(t.lines ?? []).length ? `<tr><td colspan="2">${(t.lines ?? []).map((l, k) => `${k + 1}. ${esc(lineName(l))}${l.hs ? ` — ${esc(l.hs)}` : ""}`).join("<br>")}</td></tr>` : ""}</table>
    <div style="position:relative;height:200px">${stamp(body.toUpperCase(), "", 420, 30, 54)}${sign(300, 100)}</div>`);
}

/** The document a sender uploads, drawn from what it states. */
export function drawDocument(type: DocType, t: SimTruth, c: SimCtx): string {
  switch (type) {
    case "INV": return invoice(t, c, "COMMERCIAL INVOICE");
    case "PROFORMA": return invoice(t, c, "PROFORMA INVOICE");
    case "PL": return packingList(t, c);
    case "CONTRACT": return contract(t, c);
    case "BL": case "SWB": case "HBL": case "FBL": return billOfLading(type, t, c);
    case "AWB": case "HAWB": return airWaybill(t, c);
    case "CMR": return cmr(t, c);
    case "CIM": return smgs(t, c);
    case "COC": case "DOCONF": return conformity(type, t, c);
    case "COO": return origin(t, c);
    case "HEALTH": case "VET": case "PHYTO": return health(type, t, c);
    case "INSCERT": case "INSPOL": return insurance(t, c);
    case "LC": return credit(t, c);
    case "SETTLE": return transfer(t, c);
    default: return paper(type, t, c);
  }
}
