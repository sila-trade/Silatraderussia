// Russian trade documents for measuring Sila's reader (npm run reader-eval): commercial invoices (Russian and bilingual),
// packing lists, CMR consignment notes, EAEU certificates and declarations of conformity, veterinary certificates,
// Rosselkhoznadzor import permits, state registration certificates, transit declarations and contracts, laid out as
// Russian documents print them. Each comes three ways, with what it states beside it: a PDF with its own text, a 200 dpi
// grey scan (turned a little, specks, JPEG) and a phone photo (about 125 dpi, skewed, the light falling off, soft, JPEG).
// The reader was measured on them on 25 November 2026 (infra/ocr/README.md). Chromium draws the pages (Playwright).
//
//   npm run reader-samples-ru -- <dir>        then   npm run reader-eval -- <dir>  (all three; or a directory of one kind)
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

import { createRequire } from "node:module";

let chromium;
try { ({ chromium } = createRequire(import.meta.url)("playwright")); } catch { console.log("reader-samples-ru draws its pages with Playwright's Chromium: install playwright"); process.exit(2); }
const out = process.argv[2];
if (!out) { console.log("usage: reader-samples-ru <dir>"); process.exit(2); }
fs.mkdirSync(out, { recursive: true });
let seed = 11;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const pick = (a) => a[Math.floor(rnd() * a.length)];
const int = (lo, hi) => lo + Math.floor(rnd() * (hi - lo + 1));
const ru = (n, d = 2) => n.toLocaleString("ru-RU", { minimumFractionDigits: d, maximumFractionDigits: d }).replace(/[\u00a0\u202f ]/g, "\u00a0"); // (held together, as 1C and Word print a figure)
const en = (n, d = 2) => n.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
const iso = (d) => d.toISOString().slice(0, 10);
const dot = (s) => s.split("-").reverse().join(".");
const MONTHS = ["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"];
const words = (s) => { const [y, m, d] = s.split("-").map(Number); return `${d} ${MONTHS[m - 1]} ${y} г.`; };
const day = (n) => iso(new Date(Date.UTC(2026, 9, 1 + n)));

const SELLERS = [
  { en: "Ningbo Everbright Lighting Co., Ltd.", city: "Ningbo", cc: "CN", addr: "No. 88 Jiangnan Road, Ningbo, China", bank: "Bank of China, Ningbo Branch", bic: "BKCHCNBJ92A", acc: "3581 0018 2209 4471" },
  { en: "Guangzhou Huatai Machinery Co., Ltd.", city: "Guangzhou", cc: "CN", addr: "Panyu District, Guangzhou, China", bank: "Industrial and Commercial Bank of China, Guangzhou", bic: "ICBKCNBJGDG", acc: "3602 0004 1920 0188 571" },
  { en: "Anadolu Tekstil Sanayi A.S.", city: "Istanbul", cc: "TR", addr: "Bagcilar, Istanbul, Turkiye", bank: "Turkiye Is Bankasi A.S.", bic: "ISBKTRIS", acc: "TR33 0006 4000 0011 2345 6789 01" },
];
const BUYERS = [{ ru: "ООО «Горизонт Трейд»", city: "Санкт-Петербург", inn: "7802345673" }, { ru: "ООО «Балтика Фудс Трейдинг»", city: "Котляково", inn: "7874122301" }];
const GOODS = [
  { ru: "Светильники светодиодные потолочные", en: "LED ceiling lights", hs: "9405110019", unit: "шт", price: 16 },
  { ru: "Станки токарные с ЧПУ", en: "CNC lathes", hs: "8458110000", unit: "шт", price: 18400 },
  { ru: "Ткань хлопчатобумажная окрашенная", en: "Dyed cotton fabric", hs: "5208320000", unit: "м", price: 2.35 },
  { ru: "Насосы центробежные", en: "Centrifugal pumps", hs: "8413702100", unit: "шт", price: 412 },
  { ru: "Кресла офисные вращающиеся", en: "Office swivel chairs", hs: "9401390000", unit: "шт", price: 58.5 },
];
const CSS = `<style>@page{size:A4;margin:14mm 14mm}body{font-family:"DejaVu Sans","Liberation Sans",Arial,sans-serif;font-size:10.5pt;color:#111}
h1{font-size:15pt;text-align:center;margin:6px 0 10px}h2{font-size:11pt;margin:8px 0 4px}table{border-collapse:collapse;width:100%}td,th{border:1px solid #333;padding:4px 5px;vertical-align:top}
th{background:#eee;font-weight:bold;font-size:9.5pt}.n{text-align:right}.no td{border:none;padding:2px 4px}.small{font-size:8.5pt;color:#333}.box{border:1px solid #333;padding:5px 7px;margin:0}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:0}.lab{font-size:8pt;color:#333}.sig{margin-top:26px}</style>`;

const docs = [];
function invoice(i, bilingual) {
  const s = SELLERS[i % SELLERS.length], b = BUYERS[i % BUYERS.length];
  const lines = Array.from({ length: int(1, 3) }, (_, k) => { const g = GOODS[(i + k * 2) % GOODS.length]; const qty = int(5, 900); return { ...g, qty, value: Math.round(qty * g.price * 100) / 100 }; });
  const total = Math.round(lines.reduce((a, l) => a + l.value, 0) * 100) / 100;
  const number = `${s.city.slice(0, 3).toUpperCase()}-INV-26-${String(310 + i * 17).padStart(4, "0")}`, date = day(i * 4);
  const term = pick(["FCA", "CIF", "CFR", "DAP"]), place = term === "FCA" ? s.city : term === "DAP" ? "Saint Petersburg" : "Saint Petersburg";
  const L = (r, e) => (bilingual ? `${r} / ${e}` : r);
  const html = `${CSS}<div style="font-weight:bold;font-size:12pt">${s.en}</div><div class="small">${s.addr}</div>
<h1>${bilingual ? "ИНВОЙС / COMMERCIAL INVOICE" : "ИНВОЙС"}</h1>
<table class="no"><tr><td>${L("Инвойс №", "Invoice No.")}:</td><td><b>${number}</b></td><td>${L("Дата", "Date")}:</td><td>${bilingual ? dot(date) : words(date)}</td></tr>
<tr><td>${L("Покупатель", "Buyer")}:</td><td colspan="3">${b.ru}, ${b.city}, ИНН ${b.inn}</td></tr>
<tr><td>${L("Условия поставки", "Terms of delivery")}:</td><td>${term} ${place} (Incoterms 2020)</td><td>${L("Валюта", "Currency")}:</td><td>USD</td></tr></table>
<h2>${L("Товары", "Goods")}</h2><table><tr><th>№</th><th>${L("Наименование товара", "Description")}</th><th>${L("Код ТН ВЭД", "HS code")}</th><th>${L("Кол-во", "Qty")}</th><th>${L("Ед. изм.", "Unit")}</th><th>${L("Цена, USD", "Price, USD")}</th><th>${L("Сумма, USD", "Amount, USD")}</th></tr>
${lines.map((l, k) => `<tr><td>${k + 1}</td><td>${l.ru}</td><td>${l.hs}</td><td class="n">${l.qty}</td><td>${l.unit}</td><td class="n">${ru(l.price)}</td><td class="n">${ru(l.value)}</td></tr>`).join("")}
<tr><td colspan="6"><b>${L("Итого", "Total")}</b></td><td class="n"><b>${ru(total)}</b></td></tr></table>
<h2>${L("Банковские реквизиты", "Bank details")}</h2><table class="no"><tr><td>${L("Банк получателя", "Beneficiary bank")}:</td><td>${s.bank}</td></tr><tr><td>SWIFT:</td><td>${s.bic}</td></tr><tr><td>${L("Счет получателя", "Account")}:</td><td>${s.acc}</td></tr></table>
<div class="sig">${L("Продавец", "Seller")}: ____________ / ${s.en}</div>`;
  docs.push({ name: `inv-${bilingual ? "bi" : "ru"}-${i}`, type: "INV", html,
    stated: { number, date, currency: "USD", incoterm: `${term} ${place}`, total, payBic: s.bic, lines: lines.map((l) => ({ desc: { en: l.ru, ru: l.ru }, hs: l.hs, qty: l.qty, unitPrice: l.price, value: l.value })) } });
}
function packing(i) {
  const s = SELLERS[(i + 1) % SELLERS.length], b = BUYERS[i % BUYERS.length];
  const lines = Array.from({ length: int(1, 3) }, (_, k) => { const g = GOODS[(i * 3 + k) % GOODS.length]; const p = int(4, 240), net = int(80, 6000); return { ...g, packages: p, netKg: net, grossKg: net + int(20, 400) }; });
  const sum = (k) => lines.reduce((a, l) => a + l[k], 0);
  const number = `PL-26-${String(2040 + i * 13).padStart(5, "0")}`, date = day(i * 4 + 1);
  const html = `${CSS}<div style="font-weight:bold;font-size:12pt">${s.en}</div><h1>УПАКОВОЧНЫЙ ЛИСТ / PACKING LIST</h1>
<table class="no"><tr><td>Упаковочный лист № / Packing list No.:</td><td><b>${number}</b></td><td>Дата / Date:</td><td>${dot(date)}</td></tr><tr><td>Грузополучатель / Consignee:</td><td colspan="3">${b.ru}, ${b.city}</td></tr></table>
<h2>Товары / Goods</h2><table><tr><th>Наименование товара</th><th>Код ТН ВЭД</th><th>Кол-во мест</th><th>Вес нетто, кг</th><th>Вес брутто, кг</th></tr>
${lines.map((l) => `<tr><td>${l.ru}</td><td>${l.hs}</td><td class="n">${l.packages}</td><td class="n">${ru(l.netKg, 0)}</td><td class="n">${ru(l.grossKg, 0)}</td></tr>`).join("")}
<tr><td colspan="2"><b>Итого</b></td><td class="n"><b>${sum("packages")}</b></td><td class="n"><b>${ru(sum("netKg"), 0)}</b></td><td class="n"><b>${ru(sum("grossKg"), 0)}</b></td></tr></table>`;
  docs.push({ name: `pl-${i}`, type: "PL", html, stated: { number, date, lines: lines.map((l) => ({ desc: { en: l.ru, ru: l.ru }, hs: l.hs, packages: l.packages, netKg: l.netKg, grossKg: l.grossKg })) } });
}
function cmr(i) {
  const s = SELLERS[i % SELLERS.length], b = BUYERS[(i + 1) % BUYERS.length];
  const number = `${pick(["BRK", "TLT", "KHT"])}-CMR-26-${1400 + i * 7}`, date = day(i * 4 + 2), packages = int(12, 66), gross = int(4000, 21000);
  const carrier = pick(["ООО «Транслайн»", "Hoppa Lojistik A.S.", "ТОО «Silk Road Freight»"]), plate = pick(["34 ABC 117", "А123ВС 78", "KZ 412 ADB 02"]);
  const from = s.cc === "TR" ? "Стамбул, Турция" : "Хоргос, Китай", to = pick(["Санкт-Петербург, Россия", "Москва, Россия"]);
  const box = (n, r, e, v) => `<div class="box"><div class="lab">${n} ${r} / ${e}</div><div>${v}</div></div>`;
  const html = `${CSS}<h1>МЕЖДУНАРОДНАЯ ТОВАРНО-ТРАНСПОРТНАЯ НАКЛАДНАЯ CMR № ${number}</h1>
<div class="grid">${box(1, "Отправитель", "Sender", `${s.en}<br>${s.addr}`)}${box("", "Дата", "Date", dot(date))}${box(2, "Получатель", "Consignee", `${b.ru}<br>${b.city}, ИНН ${b.inn}`)}${box(16, "Перевозчик", "Carrier", carrier)}
${box(3, "Место разгрузки", "Place of delivery", to)}${box(4, "Место погрузки", "Place of loading", from)}${box(25, "Номер автомобиля", "Vehicle", plate)}${box(7, "Количество мест", "Number of packages", packages)}
${box(11, "Вес брутто, кг", "Gross weight, kg", ru(gross, 0))}${box(9, "Наименование груза", "Goods", GOODS[i % GOODS.length].ru)}</div>`;
  docs.push({ name: `cmr-${i}`, type: "CMR", html, stated: { number, date, issuingBody: carrier, plate, pol: from, pod: to, packages, grossKg: gross } });
}
function conformity(i, cert) {
  const b = BUYERS[i % BUYERS.length], g = GOODS[(i + 1) % GOODS.length], s = SELLERS[i % SELLERS.length];
  const reg = cert ? `ЕАЭС RU С-${s.cc}.АБ${10 + i}.В.0${1100 + i * 3}/26` : `ЕАЭС N RU Д-${s.cc}.РА0${1 + i}.В.${12877 + i * 11}/26`;
  const date = day(-200 + i * 9), until = iso(new Date(Date.UTC(2026 + 3 + (i % 2), 9, 1 + i)));
  const body = "ООО «Центр сертификации «Стандарт-Тест»";
  const html = `${CSS}<h1>ЕВРАЗИЙСКИЙ ЭКОНОМИЧЕСКИЙ СОЮЗ<br>${cert ? "СЕРТИФИКАТ СООТВЕТСТВИЯ" : "ДЕКЛАРАЦИЯ О СООТВЕТСТВИИ"}</h1>
<table class="no"><tr><td>${cert ? "№" : "Регистрационный номер:"}</td><td><b>${reg}</b></td></tr>
${cert ? `<tr><td>Серия RU</td><td>№ 0${412345 + i}</td></tr><tr><td>Орган по сертификации:</td><td>${body}, RA.RU.11АБ${10 + i}</td></tr>` : ""}
<tr><td>Заявитель:</td><td>${b.ru}, ИНН ${b.inn}, ${b.city}</td></tr><tr><td>Изготовитель:</td><td>${s.en}, ${s.addr}</td></tr>
<tr><td>Продукция:</td><td>${g.ru}. Код ТН ВЭД ЕАЭС ${g.hs}. Серийный выпуск.</td></tr>
<tr><td>Соответствует требованиям:</td><td>ТР ТС 004/2011 «О безопасности низковольтного оборудования»; ТР ТС 020/2011 «Электромагнитная совместимость технических средств»</td></tr>
<tr><td>${cert ? "Дата выдачи" : "Дата регистрации"}:</td><td>${dot(date)}</td></tr><tr><td>${cert ? "Срок действия по" : "Действительна по"}:</td><td>${dot(until)} включительно</td></tr></table>
<div class="sig">М.П. ____________</div>`;
  docs.push({ name: `${cert ? "coc" : "doconf"}-${i}`, type: cert ? "COC" : "DOCONF", html, stated: { number: reg, date, validUntil: until, ...(cert ? { issuingBody: body } : { issuingBody: b.ru }) } });
}
function vet(i) {
  const number = `${pick(["TR", "CN", "RS"])}-VC-26-${77120 + i * 31}`, date = day(i * 4 + 3);
  const html = `${CSS}<div class="small">Форма № 4 ЕАЭС / Form No. 4 EAEU</div><h1>ВЕТЕРИНАРНЫЙ СЕРТИФИКАТ / VETERINARY CERTIFICATE</h1>
<div class="small" style="text-align:center">на мясо птицы, экспортируемое в Евразийский экономический союз / for poultry meat exported to the Eurasian Economic Union</div>
<table class="no"><tr><td>Номер сертификата / Certificate No.:</td><td><b>${number}</b></td></tr><tr><td>Дата выдачи / Date of issue:</td><td>${dot(date)}</td></tr>
<tr><td>Выдан / Issued by:</td><td>Ministry of Agriculture and Forestry, General Directorate of Food and Control</td></tr>
<tr><td>Получатель / Consignee:</td><td>${BUYERS[i % 2].ru}</td></tr><tr><td>Количество мест / Number of packages:</td><td>${int(800, 2400)}</td></tr><tr><td>Вес нетто, кг / Net weight, kg:</td><td>${ru(int(12000, 24000), 0)}</td></tr></table>`;
  docs.push({ name: `vet-${i}`, type: "VET", html, stated: { number, date, issuingBody: "Ministry of Agriculture and Forestry, General Directorate of Food and Control" } });
}
function permit(i) {
  const number = `${int(10, 99)}-${int(1000, 9999)}/РС-26`, date = day(-40 + i * 5), until = "2026-12-31";
  const html = `${CSS}<div style="text-align:center;font-weight:bold">ФЕДЕРАЛЬНАЯ СЛУЖБА ПО ВЕТЕРИНАРНОМУ И ФИТОСАНИТАРНОМУ НАДЗОРУ<br>(Россельхознадзор)</div>
<h1>РАЗРЕШЕНИЕ № ${number}</h1><div style="text-align:center">на ввоз подконтрольных товаров на таможенную территорию Евразийского экономического союза</div><br>
<table class="no"><tr><td>Дата выдачи:</td><td>${words(date)}</td></tr><tr><td>Действительно до:</td><td>${dot(until)}</td></tr><tr><td>Получатель:</td><td>${BUYERS[i % 2].ru}, ИНН ${BUYERS[i % 2].inn}</td></tr>
<tr><td>Товар:</td><td>Мясо птицы замороженное, код ТН ВЭД 0207 14</td></tr><tr><td>Страна происхождения:</td><td>Турция</td></tr></table>`;
  docs.push({ name: `permit-${i}`, type: "IMPPERMIT", html, stated: { number, date, validUntil: until, issuingBody: "Федеральная служба по ветеринарному и фитосанитарному надзору" } });
}
function sgr(i) {
  const number = `RU.77.99.32.001.R.00${4417 + i * 9}.11.26`, date = day(-300 + i * 7);
  const html = `${CSS}<h1>ЕВРАЗИЙСКИЙ ЭКОНОМИЧЕСКИЙ СОЮЗ<br>СВИДЕТЕЛЬСТВО О ГОСУДАРСТВЕННОЙ РЕГИСТРАЦИИ</h1>
<table class="no"><tr><td>№</td><td><b>${number}</b></td><td>от</td><td>${dot(date)}</td></tr></table>
<p>Федеральная служба по надзору в сфере защиты прав потребителей и благополучия человека</p>
<table class="no"><tr><td>Продукция:</td><td>Специализированная пищевая продукция для питания спортсменов</td></tr><tr><td>Изготовитель:</td><td>${SELLERS[i % 3].en}</td></tr><tr><td>Получатель:</td><td>${BUYERS[i % 2].ru}</td></tr></table>`;
  docs.push({ name: `sgr-${i}`, type: "SGR", html, stated: { number, date } });
}
function transit(i) {
  const number = `${55301 + i}/${dot(day(i)).replace(/\./g, "").slice(0, 4)}26/${String(4415 + i * 3).padStart(7, "0")}`, date = day(i * 3);
  const office = pick(["таможенный пост «Хоргос»", "таможенный пост «Достык»"]);
  const html = `${CSS}<div style="text-align:center">КОМИТЕТ ГОСУДАРСТВЕННЫХ ДОХОДОВ МИНИСТЕРСТВА ФИНАНСОВ РЕСПУБЛИКИ КАЗАХСТАН</div><h1>ТРАНЗИТНАЯ ДЕКЛАРАЦИЯ</h1>
<table class="no"><tr><td>Регистрационный номер:</td><td><b>${number}</b></td></tr><tr><td>Дата:</td><td>${dot(date)}</td></tr><tr><td>Таможенный орган отправления:</td><td>${office}</td></tr>
<tr><td>Таможенный орган назначения:</td><td>Санкт-Петербургская таможня</td></tr><tr><td>Срок таможенного транзита:</td><td>${dot(day(i * 3 + 12))}</td></tr><tr><td>Обеспечение:</td><td>Сертификат обеспечения уплаты таможенных пошлин, налогов</td></tr></table>`;
  docs.push({ name: `transit-${i}`, type: "ENTRYDECL", html, stated: { number, date, customsOffice: office } });
}
function contract(i) {
  const number = `${int(10, 99)}/${pick(["ИМ", "ВЭД"])}-2026`, date = day(-120 + i * 11), s = SELLERS[i % 3], b = BUYERS[i % 2];
  const html = `${CSS}<h1>КОНТРАКТ № ${number}</h1><table class="no"><tr><td>г. ${b.city}</td><td style="text-align:right">${words(date)}</td></tr></table>
<p>${s.en}, именуемое в дальнейшем «Продавец», с одной стороны, и ${b.ru}, именуемое в дальнейшем «Покупатель», с другой стороны, заключили настоящий контракт о нижеследующем:</p>
<h2>1. Предмет контракта</h2><p>1.1. Продавец продает, а Покупатель покупает товары в количестве и ассортименте согласно Спецификациям, являющимся неотъемлемой частью настоящего контракта.</p>
<h2>2. Цена и общая сумма контракта</h2><p>2.1. Цены установлены в долларах США на условиях FCA ${s.city} (Инкотермс 2020). Общая сумма контракта составляет ${ru(int(100, 900) * 1000)} долларов США.</p>`;
  docs.push({ name: `contract-${i}`, type: "CONTRACT", html, stated: { number, date } });
}

for (let i = 0; i < 3; i++) { invoice(i, true); invoice(i + 3, false); packing(i); cmr(i); conformity(i, false); conformity(i, true); }
for (let i = 0; i < 2; i++) { vet(i); permit(i); sgr(i); transit(i); contract(i); }

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 794, height: 1123 } });
const noise = async (w, h, dots) => { const buf = Buffer.alloc(w * h, 255); for (let k = 0; k < dots; k++) buf[Math.floor(rnd() * w * h)] = int(0, 110); return sharp(buf, { raw: { width: w, height: h, channels: 1 } }).png().toBuffer(); };
for (const d of docs) {
  await page.setContent(`<html><head><meta charset="utf-8"></head><body>${d.html}</body></html>`);
  fs.writeFileSync(path.join(out, `${d.name}.pdf`), await page.pdf({ format: "A4", printBackground: true }));
  // the scan: A4 at 200 dpi, grey, turned up to 1.2°, specks, JPEG
  await page.setViewportSize({ width: 794, height: 1123 });
  const hi = await (await browser.newPage({ viewport: { width: 794, height: 1123 }, deviceScaleFactor: 2.08 }));
  await hi.setContent(`<html><head><meta charset="utf-8"><style>body{margin:14mm}</style></head><body>${d.html}</body></html>`);
  const shot = await hi.screenshot({ fullPage: true }); await hi.close();
  const meta = await sharp(shot).metadata();
  const angle = (rnd() - 0.5) * 2.4;
  let scan = await sharp(shot).grayscale().rotate(angle, { background: "#ffffff" }).toBuffer();
  const sm = await sharp(scan).metadata();
  scan = await sharp(scan).composite([{ input: await noise(sm.width, sm.height, 9000), blend: "multiply" }]).jpeg({ quality: 70 }).toBuffer();
  fs.writeFileSync(path.join(out, `${d.name}.scan.jpg`), scan);
  // the photo: about 125 dpi, skewed, the light falling off across the page, soft, JPEG
  const lo = await browser.newPage({ viewport: { width: 794, height: 1123 }, deviceScaleFactor: 1.3 });
  await lo.setContent(`<html><head><meta charset="utf-8"><style>body{margin:14mm}</style></head><body>${d.html}</body></html>`);
  const pshot = await lo.screenshot({ fullPage: true }); await lo.close();
  const pm = await sharp(pshot).metadata();
  const shade = Buffer.from(`<svg width="${pm.width}" height="${pm.height}"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#9a9a9a"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/></svg>`);
  let photo = await sharp(pshot).affine([[1, 0.025], [-0.012, 1]], { background: "#d8d4cc" }).rotate((rnd() - 0.5) * 4, { background: "#d8d4cc" }).toBuffer();
  const phm = await sharp(photo).metadata();
  photo = await sharp(photo).composite([{ input: await sharp(shade).resize(phm.width, phm.height, { fit: "fill" }).png().toBuffer(), blend: "multiply" }]).blur(0.6).jpeg({ quality: 62 }).toBuffer();
  fs.writeFileSync(path.join(out, `${d.name}.photo.jpg`), photo);
  for (const v of ["", ".scan", ".photo"]) fs.writeFileSync(path.join(out, `${d.name}${v}.json`), JSON.stringify({ type: d.type, stated: d.stated }, null, 1));
  void meta;
}
await browser.close();
console.log(`${docs.length} documents, ${docs.length * 3} files in ${out}`);
