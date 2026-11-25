// The documents of an import into Russia laid out as their official forms and their trades print them, for measuring
// Sila's reader (npm run reader-eval) on what senders upload: each a PDF with its own text and, beside it, what it states.
// npm run reader-formats then makes each upload format of them (scans, photos, TIFF, PNG, WebP, a page turned).
//
//   - an EAEU certificate of conformity and a declaration of conformity (Решение Коллегии ЕЭК от 25.12.2012 № 293, its
//     forms as amended: the labels in capitals with the text after them, the term "С … ПО … ВКЛЮЧИТЕЛЬНО");
//   - a state registration certificate (Решение Комиссии ТС от 28.05.2010 № 299, its form in the current wording);
//   - a veterinary certificate (Решение Комиссии ТС от 07.04.2011 № 607, its forms' numbered boxes 1.1 to 2.8, Russian
//     and English);
//   - a phytosanitary certificate (the IPPC's model, ISPM 12);
//   - a certificate of origin on form СТ-1 (Правила определения страны происхождения товаров СНГ, 2009) and a Chinese
//     chamber's certificate of origin;
//   - a CMR consignment note (its 24 boxes, Russian and English), an SMGS rail waybill (its boxes, Russian and Chinese),
//     a carrier's bill of lading and an air waybill (IATA's layout);
//   - a Chinese supplier's commercial invoice and packing list, an invoice drawn in a spreadsheet, a contract with its
//     specification, and a transit declaration (Решение Комиссии ТС от 20.05.2010 № 257, its boxes).
// Each carries what such papers carry: a blue round stamp, a signature, a printed form's frame.
//
//   npm run reader-forms-ru -- <dir>
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

let chromium;
try { ({ chromium } = createRequire(import.meta.url)("playwright")); } catch { console.log("reader-forms-ru draws its pages with Playwright's Chromium: install playwright"); process.exit(2); }

const out = process.argv[2];
if (!out) { console.log("usage: reader-forms-ru <dir>"); process.exit(2); }
fs.mkdirSync(out, { recursive: true });

let seed = 29;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const int = (lo, hi) => lo + Math.floor(rnd() * (hi - lo + 1));
const pick = (a) => a[Math.floor(rnd() * a.length)];
const ru = (n, d = 2) => n.toLocaleString("ru-RU", { minimumFractionDigits: d, maximumFractionDigits: d }).replace(/[   ]/g, " ");
const en = (n, d = 2) => n.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
const iso = (d) => d.toISOString().slice(0, 10);
const dot = (s) => s.split("-").reverse().join(".");
const day = (n) => iso(new Date(Date.UTC(2026, 8, 1 + n)));
const MON = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
const enDate = (s) => { const [y, m, d] = s.split("-").map(Number); return `${MON[m - 1].slice(0, 1)}${MON[m - 1].slice(1).toLowerCase()}.${d},${y}`; };
const addYears = (s, y) => { const d = new Date(s); d.setUTCFullYear(d.getUTCFullYear() + y); d.setUTCDate(d.getUTCDate() - 1); return iso(d); };

const SELLERS = [
  { en: "Guangzhou Huatai Machinery Co., Ltd.", addr: "No. 16 Shiji Road, Panyu District, Guangzhou, Guangdong, China", port: "Guangzhou", cc: "CN", bank: "Industrial and Commercial Bank of China, Guangzhou Panyu Branch", bic: "ICBKCNBJGDG", acc: "3602 0004 1920 0188 571" },
  { en: "Ningbo Everbright Lighting Co., Ltd.", addr: "No. 88 Jiangnan Road, Yinzhou District, Ningbo, Zhejiang, China", port: "Ningbo", cc: "CN", bank: "Bank of China, Ningbo Branch", bic: "BKCHCNBJ92A", acc: "3581 0018 2209 4471" },
  { en: "Shaoxing Keqiao Textile Mills Co., Ltd.", addr: "Keqiao Economic Development Zone, Shaoxing, Zhejiang, China", port: "Shanghai", cc: "CN", bank: "Agricultural Bank of China, Shaoxing Branch", bic: "ABOCCNBJ110", acc: "1952 0114 0400 3378" },
];
const BUYERS = [
  { full: "Общество с ограниченной ответственностью «Горизонт Трейд»", short: "ООО «Горизонт Трейд»", en: "Gorizont Trade LLC", addr: "191186, Россия, г. Санкт-Петербург, наб. реки Мойки, д. 42, литера А, помещ. 12-Н", ogrn: "1167847123456", inn: "7802345673", city: "Санкт-Петербург" },
  { full: "Общество с ограниченной ответственностью «Балтика Фудс Трейдинг»", short: "ООО «Балтика Фудс Трейдинг»", en: "Baltika Foods Trading LLC", addr: "142718, Россия, Московская обл., Ленинский г.о., пос. Совхоза им. Ленина, ул. Промышленная, д. 7", ogrn: "1195081044201", inn: "5003139087", city: "Москва" },
];
const GOODS = [
  { ru: "Станки токарные с ЧПУ", en: "CNC lathes", models: "CK6140, CK6150", hs: "8458110000", unit: "шт", eunit: "SETS", price: [4800, 9200], kg: [1450, 2100], tr: "ТР ТС 010/2011 «О безопасности машин и оборудования»" },
  { ru: "Светильники светодиодные потолочные", en: "LED ceiling lights", models: "PL-6060-40W, PL-3030-18W", hs: "9405110019", unit: "шт", eunit: "PCS", price: [7, 19], kg: [1.1, 2.3], tr: "ТР ТС 004/2011 «О безопасности низковольтного оборудования», ТР ТС 020/2011 «Электромагнитная совместимость технических средств»" },
  { ru: "Ткань хлопчатобумажная окрашенная", en: "Dyed cotton woven fabric", models: "CT-210, CT-240", hs: "5208320000", unit: "м", eunit: "M", price: [1.9, 3.4], kg: [0.2, 0.25], tr: "ТР ТС 017/2011 «О безопасности продукции легкой промышленности»" },
];
const BODIES = [
  { full: "Общество с ограниченной ответственностью «Центр сертификации «Стандарт-Тест»", ra: "RA.RU.11АЯ46", code: "АЯ46", addr: "115114, Россия, город Москва, Дербеневская набережная, дом 11, помещение 40" },
  { full: "Общество с ограниченной ответственностью «Северо-Западный центр испытаний и сертификации»", ra: "RA.RU.10АБ88", code: "АБ88", addr: "196084, Россия, город Санкт-Петербург, улица Киевская, дом 5, корпус 3, литера А" },
];

// ---------------------------------------------------------------- a paper's marks: a blue round stamp, a signature
const stamp = (name, mid = "Для документов", x = 0, y = 0, r = 62) => {
  const id = `s${int(1, 1e9)}`;
  return `<svg class="stamp" style="left:${x}px;top:${y}px" width="${r * 2 + 8}" height="${r * 2 + 8}" viewBox="0 0 ${r * 2 + 8} ${r * 2 + 8}">
    <defs><path id="${id}" d="M ${r + 4},${r + 4} m -${r - 12},0 a ${r - 12},${r - 12} 0 1,1 ${(r - 12) * 2},0 a ${r - 12},${r - 12} 0 1,1 -${(r - 12) * 2},0"/></defs>
    <g fill="none" stroke="#2a46b8" stroke-width="2.2"><circle cx="${r + 4}" cy="${r + 4}" r="${r}"/><circle cx="${r + 4}" cy="${r + 4}" r="${r - 5}" stroke-width="1"/><circle cx="${r + 4}" cy="${r + 4}" r="${r - 24}" stroke-width="1.2"/></g>
    <text font-family="DejaVu Sans, sans-serif" font-size="10.5" fill="#2a46b8" letter-spacing="0.6"><textPath href="#${id}">${name} * ${name.length < 36 ? name + " * " : ""}</textPath></text>
    <text x="${r + 4}" y="${r + 8}" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="10" font-weight="bold" fill="#2a46b8">${mid}</text></svg>`;
};
const sign = (x = 0, y = 0) => `<svg class="stamp" style="left:${x}px;top:${y}px" width="150" height="50" viewBox="0 0 150 50"><path d="M5 38 C 20 5, 30 48, 42 22 S 60 8, 66 30 S 86 44, 96 14 C 102 2, 108 40, 120 26 S 138 18, 146 24" fill="none" stroke="#1d2f8f" stroke-width="2"/></svg>`;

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
`;
const page = (body) => `<div class="page">${body}</div>`;
const docs = [];
const add = (name, type, html, stated) => docs.push({ name, type, html, stated });

// ---------------------------------------------------------------- EAEU certificate of conformity (Решение № 293)
for (let i = 0; i < 3; i++) {
  const b = BODIES[i % 2], buyer = BUYERS[i % 2], s = SELLERS[i % 3], g = GOODS[i % 3];
  const from = day(int(0, 40)), till = addYears(from, pick([3, 5])), n = String(int(10000, 99999)).padStart(5, "0");
  const number = `ЕАЭС RU С-${s.cc}.${b.code}.В.${n}/26`;
  const html = page(`<div class="frame">
    <div class="c"><h2>ЕВРАЗИЙСКИЙ ЭКОНОМИЧЕСКИЙ СОЮЗ</h2><h1 style="margin-top:4px">СЕРТИФИКАТ СООТВЕТСТВИЯ</h1>
    <div style="margin-top:8px;font-size:12px">№ ${number}</div><div style="margin-top:3px">Серия RU № ${String(int(100000, 999999)).padStart(7, "0")}</div></div>
    <div class="para" style="margin-top:16px"><span class="cap">Орган по сертификации</span>${b.full}. Место нахождения (адрес юридического лица) и адрес места осуществления деятельности: ${b.addr}. Телефон: +7 495 ${int(100, 999)}-${int(10, 99)}-${int(10, 99)}, адрес электронной почты: info@standart-test.ru. Уникальный номер записи об аккредитации в реестре аккредитованных лиц ${b.ra}. Дата решения об аккредитации: ${dot(day(-900))}.</div>
    <div class="para"><span class="cap">Заявитель</span>${buyer.full}. Место нахождения (адрес юридического лица) и адрес места осуществления деятельности: ${buyer.addr}. Основной государственный регистрационный номер: ${buyer.ogrn}. Телефон: +7 812 ${int(100, 999)}-${int(10, 99)}-${int(10, 99)}, адрес электронной почты: import@gorizont-trade.ru.</div>
    <div class="para"><span class="cap">Изготовитель</span>«${s.en}». Место нахождения (адрес юридического лица) и адрес места осуществления деятельности по изготовлению продукции: ${s.addr.replace(/China$/, "Китай")}.</div>
    <div class="para"><span class="cap">Продукция</span>${g.ru}, модели: ${g.models}. Продукция изготовлена в соответствии с Директивой 2006/42/EC «Машины и механизмы». Серийный выпуск.</div>
    <div class="para"><span class="cap">Код ТН ВЭД ЕАЭС</span>${g.hs.replace(/^(\d{4})(\d{2})(\d{3})(\d)$/, "$1 $2 $3 $4")}</div>
    <div class="para"><span class="cap">Соответствует требованиям</span>${g.tr}</div>
    <div class="para"><span class="cap">Сертификат соответствия выдан на основании</span>Протокола испытаний № ${int(100, 999)}-И от ${dot(day(-20))}, выданного Испытательной лабораторией Общества с ограниченной ответственностью «ТестЭксперт» (уникальный номер записи об аккредитации RA.RU.21МЕ${int(10, 99)}); акта о результатах анализа состояния производства № ${int(10, 99)} от ${dot(day(-30))}. Схема сертификации 1с.</div>
    <div class="para"><span class="cap">Дополнительная информация</span>ГОСТ ISO 12100-2013 «Безопасность машин. Основные принципы конструирования». Условия и сроки хранения, срок службы указаны в прилагаемой к продукции эксплуатационной документации.</div>
    <div class="para" style="margin-top:14px"><span class="cap">Срок действия с</span>${dot(from)} <span class="cap">по</span>${dot(till)} <span class="cap">включительно</span></div>
    <div style="margin-top:34px;display:flex;justify-content:space-between"><div>Руководитель (уполномоченное<br>лицо) органа по сертификации</div><div style="width:150px;border-bottom:1px solid #000"></div><div>${pick(["Иванов Игорь Сергеевич", "Смирнова Ольга Викторовна"])}</div></div>
    <div style="margin-top:26px;display:flex;justify-content:space-between"><div>Эксперт (эксперт-аудитор)<br>(эксперты (эксперты-аудиторы))</div><div style="width:150px;border-bottom:1px solid #000"></div><div>${pick(["Петров Андрей Николаевич", "Кузнецова Мария Павловна"])}</div></div>
    <div style="margin-top:6px">М.П.</div>
    ${stamp(b.full.replace(/^Общество с ограниченной ответственностью /, "ООО ").replace(/[«»]/g, ""), "ОГРН " + int(1e12, 9e12), 330, 900)}${sign(300, 925)}${sign(310, 985)}
  </div>`);
  add(`coc-form-${i}`, "COC", html, { number, date: from, issuingBody: b.full, validUntil: till });
}

// ---------------------------------------------------------------- EAEU declaration of conformity, as the register prints it
for (let i = 0; i < 3; i++) {
  const buyer = BUYERS[i % 2], s = SELLERS[(i + 1) % 3], g = GOODS[(i + 1) % 3];
  const reg = day(int(0, 40)), till = addYears(reg, pick([3, 5])), number = `ЕАЭС N RU Д-${s.cc}.РА0${int(1, 9)}.В.${int(10000, 99999)}/26`;
  const html = page(`<div style="border:1px solid #888;padding:30px 36px;height:100%">
    <div class="c"><h2>ЕВРАЗИЙСКИЙ ЭКОНОМИЧЕСКИЙ СОЮЗ</h2><h1 style="margin-top:6px">ДЕКЛАРАЦИЯ О СООТВЕТСТВИИ</h1></div>
    <div class="para" style="margin-top:18px"><b>Заявитель</b> ${buyer.full}</div>
    <div class="para">Место нахождения (адрес юридического лица): ${buyer.addr}<br>Адрес места осуществления деятельности: ${buyer.addr}<br>Основной государственный регистрационный номер ${buyer.ogrn}.<br>Телефон: +7 812 ${int(100, 999)}${int(1000, 9999)} Адрес электронной почты: info@${pick(["gorizont-trade", "baltika-foods"])}.ru</div>
    <div class="para"><b>в лице</b> Генерального директора ${pick(["Соколова Дмитрия Александровича", "Волковой Анны Сергеевны"])}</div>
    <div class="para"><b>заявляет, что</b> ${g.ru}, модели: ${g.models}.</div>
    <div class="para"><b>Изготовитель</b> «${s.en}». Место нахождения (адрес юридического лица) и адрес места осуществления деятельности по изготовлению продукции: ${s.addr.replace(/China$/, "Китай")}.</div>
    <div class="para">Продукция изготовлена в соответствии с Директивой 2014/35/EU «Низковольтное оборудование».</div>
    <div class="para"><b>Код (коды) ТН ВЭД ЕАЭС:</b> ${g.hs}</div>
    <div class="para"><b>Серийный выпуск</b></div>
    <div class="para"><b>соответствует требованиям</b><br>${g.tr}</div>
    <div class="para"><b>Декларация о соответствии принята на основании</b><br>Протокола испытаний № ${int(1000, 9999)}/${int(10, 99)} от ${dot(day(-15))} выданного Испытательной лабораторией Общества с ограниченной ответственностью «Регион-Тест» (уникальный номер записи об аккредитации в реестре аккредитованных лиц RA.RU.21НВ${int(10, 99)}). Схема декларирования 1д</div>
    <div class="para"><b>Дополнительная информация</b><br>Условия хранения продукции в соответствии с ГОСТ 15150-69. Срок хранения (службы, годности) указан в прилагаемой к продукции товаросопроводительной и/или эксплуатационной документации.</div>
    <div class="para" style="margin-top:12px"><b>Декларация о соответствии действительна с даты регистрации по ${dot(till)} включительно.</b></div>
    <div style="margin-top:40px;display:flex;justify-content:space-between;align-items:flex-end"><div style="width:180px;border-bottom:1px solid #000;text-align:center">&nbsp;</div><div>${pick(["Соколов Дмитрий Александрович", "Волкова Анна Сергеевна"])}</div></div>
    <div style="display:flex;justify-content:space-between;font-size:8px"><div>(подпись)</div><div>М.П.</div><div>(Ф.И.О. заявителя)</div></div>
    <div class="para" style="margin-top:26px"><b>Регистрационный номер декларации о соответствии:</b> ${number}</div>
    <div class="para"><b>Дата регистрации декларации о соответствии:</b> ${dot(reg)}</div>
    ${stamp(buyer.short.replace(/[«»]/g, ""), "САНКТ-ПЕТЕРБУРГ", 280, 790)}${sign(110, 800)}
  </div>`);
  add(`doconf-form-${i}`, "DOCONF", html, { number, date: reg, issuingBody: buyer.full, validUntil: till });
}

// ---------------------------------------------------------------- state registration certificate (Решение № 299)
for (let i = 0; i < 2; i++) {
  const buyer = BUYERS[i], s = SELLERS[i + 1], issued = day(int(0, 40));
  const number = `RU.77.99.${pick(["32", "11", "88"])}.00${int(1, 9)}.R.00${int(1000, 9999)}.${dot(issued).slice(3, 5)}.26`;
  const body = "Федеральная служба по надзору в сфере защиты прав потребителей и благополучия человека";
  const html = page(`<div class="frame">
    <div class="c"><h2>ЕВРАЗИЙСКИЙ ЭКОНОМИЧЕСКИЙ СОЮЗ</h2><div style="margin-top:8px;font-size:12px;border-bottom:1px solid #000;padding-bottom:3px">${body}</div>
    <div style="font-size:8px">(уполномоченный орган государства - члена Евразийского экономического союза)</div>
    <h1 style="margin-top:14px">СВИДЕТЕЛЬСТВО</h1><div style="font-size:13px">о государственной регистрации продукции</div>
    <div style="margin-top:10px;font-size:12px">№ ${number} от ${dot(issued)} г.</div></div>
    <div class="para" style="margin-top:18px"><span class="cap">Продукция</span>${i ? "Изделия посудо-хозяйственные из полипропилена для контакта с пищевыми продуктами: контейнеры, крышки" : "Лампы светодиодные для бытового освещения, торговая марка «Everbright»"}, изготовленные в соответствии с документацией изготовителя.</div>
    <div class="para"><span class="cap">Изготовитель</span>«${s.en}», ${s.addr} (Китай).</div>
    <div class="para"><span class="cap">Заявитель</span>${buyer.full}, ${buyer.addr}.</div>
    <div class="para"><span class="cap">Соответствует</span>Единым санитарно-эпидемиологическим и гигиеническим требованиям к продукции (товарам), подлежащей санитарно-эпидемиологическому надзору (контролю) (Глава II, Раздел 16).</div>
    <div class="para"><span class="cap">Свидетельство выдано на основании</span>экспертного заключения ФБУЗ «Центр гигиены и эпидемиологии в городе Москве» № 77.01.12.П.0${int(10000, 99999)}.${dot(issued).slice(3, 5)}.26 от ${dot(day(-10))}.</div>
    <div class="para"><span class="cap">Срок действия</span>на весь период изготовления продукции или поставок подконтрольных товаров на таможенную территорию Евразийского экономического союза.</div>
    <div style="margin-top:44px;display:flex;justify-content:space-between"><div>Заместитель руководителя<br>Федеральной службы по надзору в сфере<br>защиты прав потребителей и благополучия человека</div><div style="width:130px;border-bottom:1px solid #000"></div><div>${pick(["А.Ю. Ломовцев", "Е.В. Николаева"])}</div></div>
    <div style="margin-top:8px">М.П.</div>
    ${stamp("ФЕДЕРАЛЬНАЯ СЛУЖБА РОСПОТРЕБНАДЗОРА", "ДЛЯ СВИДЕТЕЛЬСТВ", 300, 760)}${sign(320, 775)}
  </div>`);
  add(`sgr-form-${i}`, "SGR", html, { number, date: issued, issuingBody: body });
}

// ---------------------------------------------------------------- veterinary certificate (Решение № 607, its boxes)
const VET_FROM = [
  { country: "Турецкая Республика / Republic of Türkiye", cc: "TR", body: "Главное управление по контролю за продовольствием Министерства сельского и лесного хозяйства Турецкой Республики", inst: "Провинциальное управление сельского и лесного хозяйства г. Бурса", place: "Бурса / Bursa", shipper: "Banvit Gida Sanayi ve Ticaret A.S., Bursa, Türkiye", goods: "Мясо цыплят-бройлеров замороженное (тушки) / Frozen broiler chicken carcasses", form: "Форма № 23" },
  { country: "Республика Беларусь / Republic of Belarus", cc: "BY", body: "Департамент ветеринарного и продовольственного надзора Министерства сельского хозяйства и продовольствия Республики Беларусь", inst: "Государственное учреждение «Брестская областная ветеринарная станция»", place: "Брест / Brest", shipper: "ОАО «Брестский мясокомбинат», г. Брест, Республика Беларусь", goods: "Колбасы варено-копченые / Cooked smoked sausages", form: "Форма № 26" },
];
for (let i = 0; i < 2; i++) {
  const v = VET_FROM[i], buyer = BUYERS[1], issued = day(int(0, 40)), number = `${v.cc}-${int(1000000, 9999999)}`;
  const cell = (no, label, val, extra = "") => `<td ${extra}><div class="box"><b>${no}</b>${label}</div><div class="v">${val}</div></td>`;
  const html = page(`<table>
    <tr><td rowspan="2" style="width:48%"><div class="box"><b>1. Описание поставки / Description of consignment</b></div><div class="box" style="margin-top:6px"><b>1.1</b>Название и адрес грузоотправителя / Name and address of consignor:</div><div class="v">${v.shipper}</div></td>
      ${cell("1.5", "Сертификат № / Certificate No.", `<b style="font-size:13px">${number}</b>`)}</tr>
    <tr><td><h2 style="font-size:12px">ВЕТЕРИНАРНЫЙ СЕРТИФИКАТ / VETERINARY CERTIFICATE</h2><div class="box">на экспортируемые в Евразийский экономический союз мясо и мясную продукцию (${v.form})</div></td></tr>
    <tr>${cell("1.2", "Название и адрес грузополучателя / Name and address of consignee:", `${buyer.short}, ${buyer.addr}`)}${cell("1.6", "Страна происхождения товара / Country of origin:", v.country)}</tr>
    <tr>${cell("1.3", "Транспорт / Transport (№ вагона, автомашины, контейнера, рейс самолета, название судна):", `Автомашина / Truck ${pick(["16 ABZ 344 / 16 TR 912", "AK 4471-1 / A 5328 B-1"])}`)}${cell("1.7", "Страна, выдавшая сертификат / Country issuing the certificate:", v.country)}</tr>
    <tr>${cell("1.4", "Страна(ы) транзита / Country(ies) of transit:", i ? "—" : "Грузия, Азербайджан / Georgia, Azerbaijan")}${cell("1.8", "Компетентное ведомство страны-экспортера / Competent authority:", v.body)}</tr>
    <tr>${cell("1.10", "Пункт пересечения границы ЕАЭС / Border crossing point:", i ? "Брест — Козловичи" : "Верхний Ларс")}${cell("1.9", "Учреждение страны-экспортера, выдавшее сертификат / Institution issuing the certificate:", v.inst)}</tr>
    <tr><td colspan="2"><div class="box"><b>2. Идентификация товара / Identification of goods</b></div>
      <table style="margin-top:4px"><tr>${cell("2.1", "Наименование товара / Name of goods", v.goods)}${cell("2.2", "Дата выработки / Production date", `${dot(day(-30))} – ${dot(day(-10))}`)}${cell("2.3", "Упаковка / Packing", "Картонные коробки / Cartons")}</tr>
      <tr>${cell("2.4", "Количество мест / Number of packages", String(int(800, 1600)))}${cell("2.5", "Вес нетто (кг) / Net weight (kg)", ru(int(18000, 21000), 0))}${cell("2.6", "Номер пломбы / Seal No.", `TR${int(100000, 999999)}`)}</tr>
      <tr>${cell("2.7", "Маркировка / Marking", "Ветеринарное клеймо / Veterinary stamp TR-16-0012")}${cell("2.8", "Условия хранения и перевозки / Storage and transport", "при температуре не выше минус 18 °C")}<td></td></tr></table></td></tr>
    <tr><td colspan="2"><div class="box"><b>3. Происхождение товара / Origin of goods</b></div><div class="box" style="margin-top:3px"><b>3.1</b>Название, регистрационный номер и адрес предприятия / Name, registration number and address of the establishment:</div><div class="v">${v.shipper}, рег. № ${v.cc}-${int(10, 99)}-${int(1000, 9999)}</div></td></tr>
    <tr><td colspan="2" style="font-size:9px"><div class="box"><b>4. Свидетельство о пригодности товара в пищу / Certification of fitness for human consumption</b></div>
      Я, нижеподписавшийся государственный ветеринарный врач, настоящим удостоверяю следующее / I, the undersigned official veterinarian, hereby certify the following:<br>
      4.1 Экспортируемые в Евразийский экономический союз мясо и мясная продукция получены от убоя и переработки здоровой птицы на предприятиях, имеющих разрешение государственной ветеринарной службы на экспорт.<br>
      4.2 Птица, мясо которой предназначено для экспорта, подвергнута предубойному ветеринарному осмотру, а тушки и внутренние органы — послеубойной ветеринарно-санитарной экспертизе.<br>
      4.3 Мясо получено от убоя птицы, происходящей из хозяйств и административных территорий, свободных от заразных болезней птиц, в том числе гриппа птиц, болезни Ньюкасла.<br>
      4.4 Микробиологические, химико-токсикологические и радиологические показатели мяса соответствуют ветеринарным и санитарным требованиям Евразийского экономического союза.</td></tr>
    <tr><td colspan="2" style="height:150px;position:relative"><div style="display:flex;justify-content:space-between"><div>Место / Place: <b>${v.place}</b></div><div>Дата / Date: <b>${dot(issued)}</b></div></div>
      <div style="margin-top:40px;display:flex;justify-content:space-between"><div>Печать / Stamp</div><div>Подпись государственного ветеринарного врача / Signature of the official veterinarian</div></div>
      <div style="margin-top:22px;text-align:right">${pick(["Dr. Mehmet Yilmaz, Veteriner Hekim", "Ковальчук Сергей Иванович, главный ветеринарный врач"])}</div>
      ${stamp(i ? "БРЕСТСКАЯ ОБЛАСТНАЯ ВЕТСТАНЦИЯ" : "T.C. TARIM VE ORMAN BAKANLIGI", "VET", 120, 20)}${sign(430, 40)}</td></tr>
  </table>`);
  add(`vet-form-${i}`, "VET", html, { number, date: issued, issuingBody: v.inst });
}

// ---------------------------------------------------------------- phytosanitary certificate (IPPC model, ISPM 12)
for (let i = 0; i < 2; i++) {
  const s = SELLERS[2 - i], buyer = BUYERS[i], issued = day(int(0, 40)), number = `${pick(["4403", "3301", "3100"])}0${int(10000000, 99999999)}`;
  const body = "General Administration of Customs of the People's Republic of China";
  const row = (no, label, val) => `<tr><td style="width:36%"><div class="box"><b>${no}</b>${label}</div></td><td><div class="v">${val}</div></td></tr>`;
  const html = page(`<div style="border:2px solid #000;padding:16px 20px;height:100%">
    <div class="c"><div style="font-size:12px">中华人民共和国海关总署</div><h2>${body.toUpperCase()}</h2>
    <h1 style="margin-top:10px">PHYTOSANITARY CERTIFICATE</h1><div>植物检疫证书</div><div style="margin-top:6px;text-align:right">No. <b>${number}</b></div></div>
    <table style="margin-top:8px">
      ${row("", "Plant Protection Organization of", "The People's Republic of China")}
      ${row("", "TO: Plant Protection Organization(s) of", "The Russian Federation")}
      <tr><td colspan="2" class="c"><b>I. Description of Consignment</b></td></tr>
      ${row("", "Name and address of exporter", `${s.en}, ${s.addr}`)}
      ${row("", "Declared name and address of consignee", `${buyer.en}, ${buyer.city}, Russia`)}
      ${row("", "Number and description of packages", `${int(400, 1200)} cartons`)}
      ${row("", "Distinguishing marks", "N/M")}
      ${row("", "Place of origin", "Shandong, China")}
      ${row("", "Declared means of conveyance", `By sea, container ${pick(["TGHU", "CSNU", "FESU"])}${int(1000000, 9999999)}`)}
      ${row("", "Declared point of entry", pick(["Saint Petersburg", "Vladivostok", "Novorossiysk"]))}
      ${row("", "Name of produce and quantity declared", `Fresh garlic, ${en(int(20000, 27000), 0)} kgs`)}
      ${row("", "Botanical name of plants", "Allium sativum L.")}
      <tr><td colspan="2" style="font-size:9.5px">This is to certify that the plants, plant products or other regulated articles described herein have been inspected and/or tested according to appropriate official procedures and are considered to be free from the quarantine pests specified by the importing contracting party and to conform with the current phytosanitary requirements of the importing contracting party, including those for regulated non-quarantine pests.</td></tr>
      <tr><td colspan="2" class="c"><b>II. Additional Declaration</b></td></tr><tr><td colspan="2">The consignment is free from Ditylenchus dipsaci.</td></tr>
      <tr><td colspan="2" class="c"><b>III. Disinfestation and/or Disinfection Treatment</b></td></tr>
      ${row("", "Date", dot(day(-3)))}${row("", "Treatment", "Fumigation")}${row("", "Chemical (active ingredient)", "Methyl bromide")}
      <tr><td colspan="2" style="height:130px;position:relative"><div>Place of issue: <b>${pick(["Qingdao", "Jinan"])}</b></div><div style="margin-top:6px">Date: <b>${dot(issued)}</b></div>
        <div style="margin-top:6px">Name of authorized officer: ${pick(["Wang Lei", "Zhang Min"])}</div><div style="margin-top:28px">Signature ____________________</div>
        ${stamp("GENERAL ADMINISTRATION OF CUSTOMS P.R.CHINA", "Official Stamp", 430, 6, 58)}${sign(120, 70)}</td></tr>
    </table></div>`);
  add(`phyto-form-${i}`, "PHYTO", html, { number, date: issued, issuingBody: body });
}

// ---------------------------------------------------------------- certificate of origin: form СТ-1 and a Chinese chamber's
const CT1_FROM = [
  { exporter: "ООО «Ташкент Текстиль Групп», Республика Узбекистан, г. Ташкент, ул. Мукими, 166", country: "Республика Узбекистан", cc: "UZ", body: "Торгово-промышленная палата Республики Узбекистан", city: "Ташкент", goods: "Пряжа хлопчатобумажная одиночная, некрученая", hs: "5205120000" },
  { exporter: "ОсОО «Бишкек Агро Экспорт», Кыргызская Республика, г. Бишкек, ул. Ибраимова, 103", country: "Кыргызская Республика", cc: "KG", body: "Торгово-промышленная палата Кыргызской Республики", city: "Бишкек", goods: "Фасоль сушеная продовольственная", hs: "0713339000" },
];
for (let i = 0; i < 2; i++) {
  const c = CT1_FROM[i], buyer = BUYERS[i], issued = day(int(0, 40)), number = `${c.cc} ${int(100000000, 999999999)}`;
  const qty = int(18000, 24000), places = int(600, 1100);
  const box = (no, label, val, style = "") => `<td style="${style}"><div class="box"><b>${no}.</b>${label}</div><div class="v">${val}</div></td>`;
  const html = page(`<table>
    <tr>${box("1", "Грузоотправитель/экспортер (наименование и адрес)", c.exporter, "width:50%;height:90px")}<td rowspan="2"><div class="r">№ <b style="font-size:13px">${number}</b></div><h2 class="c" style="margin-top:12px">СЕРТИФИКАТ<br>о происхождении товара</h2><div class="c">форма СТ-1</div>
      <div style="margin-top:14px">Выдан в <b>${c.country}</b></div><div class="box">(наименование страны)</div><div style="margin-top:8px">Для предоставления в <b>Российская Федерация</b></div><div class="box">(наименование страны)</div></td></tr>
    <tr>${box("2", "Грузополучатель/импортер (наименование и адрес)", `${buyer.short}, ${buyer.addr}`, "height:90px")}</tr>
    <tr>${box("3", "Средства транспорта и маршрут следования (насколько это известно)", `Автомобильный транспорт, ${c.city} — ${buyer.city}`, "height:60px")}${box("4", "Для служебных отметок", "")}</tr>
  </table>
  <table style="margin-top:-1px"><tr><th class="box" style="width:6%">5. №</th><th class="box" style="width:16%">6. Количество мест и вид упаковки</th><th class="box">7. Описание товара</th><th class="box" style="width:13%">8. Код товара по ТН ВЭД</th><th class="box" style="width:14%">9. Вес брутто/нетто (кг)</th><th class="box" style="width:15%">10. Номер и дата счета-фактуры</th></tr>
    <tr style="height:200px"><td>1</td><td>${places} мешков</td><td>${c.goods}</td><td>${c.hs}</td><td>${ru(qty + int(200, 400), 0)} / ${ru(qty, 0)}</td><td>№ ${int(10, 99)}/26 от ${dot(day(-5))}</td></tr></table>
  <table style="margin-top:-1px"><tr><td style="width:50%;height:250px;position:relative"><div class="box"><b>11. Удостоверение</b></div><div style="margin-top:6px">Настоящим удостоверяется, что декларация заявителя соответствует действительности</div>
      <div style="margin-top:20px">${c.body}</div><div style="margin-top:50px">${c.city}, ${dot(issued)}</div><div class="box">(место и дата, подпись и печать уполномоченного органа)</div>${stamp(c.body.toUpperCase(), c.cc, 170, 120, 56)}${sign(40, 150)}</td>
    <td style="position:relative"><div class="box"><b>12. Декларация</b></div><div style="margin-top:6px">Нижеподписавшийся заявляет, что вышеприведенные сведения соответствуют действительности, все товары произведены в <b>${c.country}</b> и соответствуют правилам происхождения, принятым в Содружестве Независимых Государств для целей предоставления режима свободной торговли.</div>
      <div style="margin-top:46px">${c.city}, ${dot(day(-1))}</div><div class="box">(место и дата, подпись)</div>${sign(140, 170)}</td></tr></table>`);
  add(`coo-ct1-${i}`, "COO", html, { number, date: issued, issuedIn: c.cc, issuingBody: c.body });
}
for (let i = 0; i < 2; i++) {
  const s = SELLERS[i], buyer = BUYERS[i], issued = day(int(0, 40)), number = `26C${int(3100, 4400)}A${int(1000, 9999)}/${String(int(1, 999)).padStart(5, "0")}`;
  const g = GOODS[i], qty = int(200, 900);
  const box = (no, label, val, style = "") => `<td style="${style}"><div class="box"><b>${no}.</b>${label}</div><div class="v">${val}</div></td>`;
  const html = page(`<table>
    <tr>${box("1", "Exporter", `${s.en.toUpperCase()}<br>${s.addr.toUpperCase()}`, "width:52%;height:80px")}<td rowspan="3"><div>Certificate No. <b>${number}</b></div><h1 class="c" style="margin-top:30px">CERTIFICATE OF ORIGIN</h1><div class="c" style="margin-top:6px">OF</div><h2 class="c" style="margin-top:6px">THE PEOPLE'S REPUBLIC OF CHINA</h2></td></tr>
    <tr>${box("2", "Consignee", `${buyer.en.toUpperCase()}<br>${buyer.city.toUpperCase()}, RUSSIA`, "height:80px")}</tr>
    <tr>${box("3", "Means of transport and route", `FROM ${s.port.toUpperCase()}, CHINA TO SAINT PETERSBURG, RUSSIA BY SEA`, "height:60px")}</tr>
    <tr>${box("4", "Country / region of destination", "RUSSIA", "height:40px")}${box("5", "For certifying authority use only", "")}</tr></table>
  <table style="margin-top:-1px"><tr><th class="box" style="width:14%">6. Marks and numbers</th><th class="box">7. Number and kind of packages; description of goods</th><th class="box" style="width:11%">8. H.S. Code</th><th class="box" style="width:15%">9. Quantity</th><th class="box" style="width:16%">10. Number and date of invoices</th></tr>
    <tr style="height:230px"><td>N/M</td><td>${int(20, 160)} (${pick(["TWENTY", "FORTY", "ONE HUNDRED"])}) CARTONS OF ${g.en.toUpperCase()}<br>* * * * * * *</td><td>${g.hs.slice(0, 4)}.${g.hs.slice(4, 6)}</td><td>${qty} ${g.eunit}</td><td>HT${int(2026000, 2026999)}<br>${enDate(day(-6)).toUpperCase()}</td></tr></table>
  <table style="margin-top:-1px"><tr><td style="width:50%;height:250px;position:relative"><div class="box"><b>11. Declaration by the exporter</b></div><div style="margin-top:6px">The undersigned hereby declares that the above details and statements are correct, that all the goods were produced in China and that they comply with the Rules of Origin of the People's Republic of China.</div>
      <div style="margin-top:60px">${s.port.toUpperCase()}, CHINA ${enDate(day(-2)).toUpperCase()}</div><div class="box">Place and date, signature and stamp of authorized signatory</div>${sign(60, 150)}</td>
    <td style="position:relative"><div class="box"><b>12. Certification</b></div><div style="margin-top:6px">It is hereby certified that the declaration by the exporter is correct.</div>
      <div style="margin-top:20px">China Council for the Promotion of International Trade</div><div style="margin-top:46px">${s.port.toUpperCase()}, CHINA ${enDate(issued).toUpperCase()}</div><div class="box">Place and date, signature and stamp of certifying authority</div>${stamp("CHINA COUNCIL FOR THE PROMOTION OF INTERNATIONAL TRADE", "CCPIT", 150, 110, 58)}${sign(40, 160)}</td></tr></table>`);
  add(`coo-ccpit-${i}`, "COO", html, { number, date: issued, issuedIn: "CN", issuingBody: "China Council for the Promotion of International Trade" });
}

// ---------------------------------------------------------------- CMR consignment note (its 24 boxes)
const CARRIERS = [{ name: "Anadolu Uluslararasi Nakliyat ve Lojistik A.S.", addr: "Gebze OSB, Kocaeli, Türkiye", plate: "41 AUN 318 / 41 AUN 319" }, { name: "ООО «ТрансЛайн Логистик»", addr: "г. Москва, ул. Складочная, д. 1", plate: "А123ВС 77 / АВ1234 77" }];
for (let i = 0; i < 3; i++) {
  const c = CARRIERS[i % 2], buyer = BUYERS[i % 2], from = i % 2 ? "Хоргос, Китай" : "Стамбул, Турция", fromEn = i % 2 ? "Khorgos, China" : "Istanbul, Türkiye";
  const to = `${buyer.city}, Россия`, toEn = `${buyer.city === "Москва" ? "Moscow" : "Saint Petersburg"}, Russia`, taken = day(int(0, 40)), number = String(int(1000000, 9999999));
  const packages = int(24, 66), gross = int(9000, 21000);
  const b = (no, ru_, en_, val, style = "") => `<td style="${style}"><div class="box"><b>${no}</b>${ru_} / ${en_}</div><div class="v">${val}</div></td>`;
  const html = page(`<table>
    <tr>${b("1", "Отправитель (наименование, адрес, страна)", "Sender (name, address, country)", i % 2 ? `${SELLERS[0].en}<br>${SELLERS[0].addr}` : "Arcelik Beyaz Esya Ihracat A.S., Tuzla, Istanbul, Türkiye", "width:50%;height:78px")}
      <td><div class="c"><b style="font-size:12px">МЕЖДУНАРОДНАЯ ТОВАРНО-ТРАНСПОРТНАЯ НАКЛАДНАЯ</b><br>INTERNATIONAL CONSIGNMENT NOTE</div><div class="c" style="font-size:22px;font-weight:bold;margin-top:6px">CMR</div><div class="r">№ <b style="font-size:14px">${number}</b></div></td></tr>
    <tr>${b("2", "Получатель (наименование, адрес, страна)", "Consignee (name, address, country)", `${buyer.short}<br>${buyer.addr}`, "height:78px")}${b("16", "Перевозчик (наименование, адрес, страна)", "Carrier (name, address, country)", `${c.name}<br>${c.addr}`)}</tr>
    <tr>${b("3", "Место разгрузки груза", "Place of delivery of the goods", `${to} / ${toEn}`, "height:48px")}${b("17", "Последующие перевозчики", "Successive carriers", "")}</tr>
    <tr>${b("4", "Место и дата погрузки груза", "Place and date of taking over the goods", `${from} / ${fromEn}<br>${dot(taken)}`, "height:52px")}${b("18", "Оговорки и замечания перевозчика", "Carrier's reservations and observations", "")}</tr>
    <tr>${b("5", "Прилагаемые документы", "Documents attached", `Invoice № ${pick(["EX2026-", "HT2026-"])}${int(100, 999)}, Packing list, ${i % 2 ? "Certificate of origin" : "EUR.1"}`, "height:44px")}${b("19", "Особые согласования", "Special agreements", "")}</tr></table>
  <table style="margin-top:-1px"><tr><th class="box">6 Знаки и номера<br>Marks and Nos</th><th class="box">7 Количество мест<br>Number of packages</th><th class="box">8 Род упаковки<br>Method of packing</th><th class="box" style="width:30%">9 Наименование груза<br>Nature of the goods</th><th class="box">10 Статистический номер<br>Statistical number</th><th class="box">11 Вес брутто, кг<br>Gross weight in kg</th><th class="box">12 Объем, м³<br>Volume in m³</th></tr>
    <tr style="height:150px"><td>N/M</td><td class="c">${packages}</td><td>${pick(["паллеты / pallets", "коробки / cartons"])}</td><td>${i % 2 ? "Светильники светодиодные / LED lights" : "Холодильники бытовые / Household refrigerators"}</td><td>${i % 2 ? "9405110019" : "8418102001"}</td><td class="r">${ru(gross, 0)}</td><td class="r">${int(60, 86)}</td></tr></table>
  <table style="margin-top:-1px"><tr>${b("13", "Указания отправителя", "Sender's instructions", "Таможенное оформление в г. " + buyer.city, "width:50%;height:60px")}${b("20", "Подлежит оплате", "To be paid by", "Отправитель / Sender")}</tr>
    <tr>${b("14", "Возврат", "Cash on delivery", "", "height:30px")}${b("15", "Условия оплаты", "Instructions as to payment for carriage", "DAP " + toEn.split(",")[0])}</tr>
    <tr><td style="height:70px"><div class="box"><b>21</b>Составлена в / Established in: <b>${fromEn.split(",")[0]}</b> &nbsp; Дата / on: <b>${dot(taken)}</b></div></td><td><div class="box"><b>25</b>Регистрационный номер / Registration No.</div><div class="v"><b>${c.plate}</b></div><div class="box" style="margin-top:4px"><b>26</b>Марка / Make: ${pick(["MAN TGX", "Mercedes-Benz Actros", "Volvo FH"])}</div></td></tr>
    <tr><td style="height:120px;position:relative"><div class="box"><b>22</b>Подпись и штамп отправителя / Signature and stamp of the sender</div>${stamp(i % 2 ? "NINGBO EVERBRIGHT LIGHTING" : "ARCELIK IHRACAT A.S.", "EXPORT", 160, 14, 50)}${sign(40, 50)}</td><td style="position:relative"><div class="box"><b>23</b>Подпись и штамп перевозчика / Signature and stamp of the carrier</div>${stamp(c.name.slice(0, 32).toUpperCase(), "CMR", 160, 14, 50)}${sign(30, 50)}
      <div class="box" style="margin-top:70px"><b>24</b>Груз получен / Goods received</div></td></tr></table>`);
  add(`cmr-form-${i}`, "CMR", html, { number, date: taken, issuingBody: c.name, plate: c.plate, pol: from, pod: to, packages, grossKg: gross });
}

// ---------------------------------------------------------------- SMGS rail waybill (its boxes, Russian and Chinese)
for (let i = 0; i < 2; i++) {
  const s = SELLERS[i], buyer = BUYERS[i], date = day(int(0, 40)), number = String(int(10000000, 99999999));
  const b = (no, ru_, zh, val, style = "") => `<td style="${style}"><div class="box"><b>${no}</b>${ru_} / ${zh}</div><div class="v">${val}</div></td>`;
  const html = page(`<div class="c"><b>СМГС — Накладная / 国际货协运单</b> &nbsp; <span class="box">1 — Оригинал накладной / 运单正本</span></div>
  <table style="margin-top:6px">
    <tr>${b("1", "Отправитель", "发货人", `${s.en}<br>${s.addr}`, "width:50%;height:70px")}${b("29", "Отправка №", "运单号码", `<b style="font-size:14px">${number}</b>`)}</tr>
    <tr>${b("2", "Станция отправления", "发站", i ? "Чэнду / 成都 (Chengdu)" : "Чжэнчжоу / 郑州 (Zhengzhou)", "height:40px")}${b("3", "Заявления отправителя", "发货人声明", "")}</tr>
    <tr>${b("4", "Получатель", "收货人", `${buyer.short}<br>${buyer.addr}`, "height:70px")}${b("6", "Пограничные станции переходов", "国境口岸站", "Алашанькоу / Достык, Алтынколь / Илецк I")}</tr>
    <tr>${b("5", "Станция назначения", "到站", i ? "Электроугли (Московская ж.д.)" : "Шушары (Октябрьская ж.д.)", "height:40px")}${b("26", "Дата заключения договора перевозки", "缔结运输合同日期", `<b>${dot(date)}</b>`)}</tr>
    <tr>${b("7", "Вагон", "车辆", `${int(50000000, 59999999)} / контейнер ${pick(["TKRU", "CXDU", "RZDU"])}${int(1000000, 9999999)}`, "height:36px")}${b("19", "Пломбы", "封印", `${int(1, 2)} — ${pick(["ZZ", "CR"])}${int(100000, 999999)}`)}</tr></table>
  <table style="margin-top:-1px"><tr><th class="box" style="width:34%">15 Наименование груза / 货物名称</th><th class="box">16 Род упаковки / 包装种类</th><th class="box">17 Количество мест / 件数</th><th class="box">18 Масса (в кг) / 重量（公斤）</th></tr>
    <tr style="height:140px"><td>${GOODS[i].ru} / ${GOODS[i].en}<br>Код ГНГ ${GOODS[i].hs.slice(0, 8)}</td><td>${pick(["ящики / 箱", "кипы / 包"])}</td><td class="c">${int(40, 160)}</td><td class="r">${ru(int(14000, 24000), 0)}</td></tr></table>
  <table style="margin-top:-1px"><tr>${b("22", "Перевозчики", "承运人", "КЖД / 中国铁路 — КЗХ — РЖД", "width:50%;height:44px")}${b("23", "Уплата провозных платежей", "运送费用的支付", "РЖД: плательщик ООО «ТрансРейл»")}</tr>
    <tr>${b("24", "Документы, приложенные отправителем", "发货人添附的文件", "Инвойс, упаковочный лист, сертификат соответствия", "height:44px")}<td style="position:relative;height:120px"><div class="box"><b>Календарный штемпель станции отправления / 发站日期戳</b></div>${stamp(i ? "CHENGDU STATION" : "ZHENGZHOU STATION", dot(date), 120, 20, 46)}</td></tr></table>`);
  add(`smgs-form-${i}`, "CIM", html, { number, date });
}

// ---------------------------------------------------------------- a carrier's bill of lading and an air waybill
for (let i = 0; i < 2; i++) {
  const s = SELLERS[i + 1], buyer = BUYERS[i], date = day(int(0, 40)), number = `${pick(["BOLN", "FESO"])}${int(10000000, 99999999)}`;
  const vessel = pick(["BALTIC STAR", "FESCO DIOMID", "NORD PIONEER"]), voyage = `${int(100, 999)}W`, container = `${pick(["FESU", "TGHU", "CAIU"])}${int(1000000, 9999999)}`;
  const pkgs = int(300, 1400), gross = int(9000, 24000);
  const b = (label, val, style = "") => `<td style="${style}"><div class="box">${label}</div><div class="v">${val}</div></td>`;
  const html = page(`<table>
    <tr>${b("Shipper", `${s.en.toUpperCase()}<br>${s.addr.toUpperCase()}`, "width:52%;height:72px")}<td rowspan="2"><div class="r">B/L No. <b style="font-size:14px">${number}</b></div><h1 class="c" style="margin-top:14px">BILL OF LADING</h1><div class="c">FOR PORT-TO-PORT OR COMBINED TRANSPORT</div><div class="c" style="margin-top:10px;font-weight:bold">BALTIC OCEAN LINE LTD.</div><div class="c box">Shipped on board in apparent good order and condition unless otherwise stated herein.</div></td></tr>
    <tr>${b("Consignee", `TO ORDER OF ${buyer.en.toUpperCase()}<br>${buyer.city.toUpperCase()}, RUSSIA`, "height:72px")}</tr>
    <tr>${b("Notify Party", `${buyer.en.toUpperCase()}, INN ${buyer.inn}`, "height:56px")}${b("Place of Receipt", s.port.toUpperCase() + " CY")}</tr>
    <tr>${b("Ocean Vessel / Voy. No.", `${vessel} / ${voyage}`)}${b("Port of Loading", s.port.toUpperCase() + ", CHINA")}</tr>
    <tr>${b("Port of Discharge", "SAINT PETERSBURG, RUSSIA")}${b("Place of Delivery", "SAINT PETERSBURG CY")}</tr></table>
  <table style="margin-top:-1px"><tr><th class="box">Container No. / Seal No.<br>Marks and Numbers</th><th class="box">No. of Containers or Packages</th><th class="box" style="width:36%">Description of Goods</th><th class="box">Gross Weight (KGS)</th><th class="box">Measurement (CBM)</th></tr>
    <tr style="height:190px"><td>${container} / ${pick(["CN", "FX"])}${int(100000, 999999)}<br>40HC</td><td>${pkgs} CARTONS</td><td>SHIPPER'S LOAD, COUNT AND SEAL<br>1 X 40'HC CONTAINER SAID TO CONTAIN:<br>${GOODS[i + 1].en.toUpperCase()}<br>HS CODE ${GOODS[i + 1].hs.slice(0, 6)}<br>FREIGHT PREPAID</td><td class="r">${en(gross, 2)}</td><td class="r">${en(int(55, 68), 3)}</td></tr></table>
  <table style="margin-top:-1px"><tr>${b("Freight & Charges", "AS ARRANGED", "width:34%;height:50px")}${b("Prepaid at", s.port.toUpperCase())}${b("Number of Original B(s)/L", "THREE (3)")}</tr>
    <tr>${b("Place and Date of Issue", `${s.port.toUpperCase()}, ${enDate(date).toUpperCase()}`, "height:50px")}${b("Laden on Board the Vessel — Date", enDate(date).toUpperCase())}<td style="position:relative;height:120px"><div class="box">Signed for the Carrier BALTIC OCEAN LINE LTD. as Carrier</div>${stamp("BALTIC OCEAN LINE LTD", "AS CARRIER", 50, 20, 48)}${sign(20, 50)}</td></tr></table>`);
  add(`bl-form-${i}`, "BL", html, { number, date, issuingBody: "BALTIC OCEAN LINE LTD.", vessel, voyage, pol: `${s.port}, China`, pod: "Saint Petersburg, Russia", container, packages: pkgs, grossKg: gross, originals: 3 });
}
for (let i = 0; i < 2; i++) {
  const s = SELLERS[i], buyer = BUYERS[i], date = day(int(0, 40)), serial = int(1000000, 9999999), number = `421-${String(serial).slice(0, 4)} ${String(serial).slice(4)}${(serial % 7)}`;
  const pcs = int(8, 60), gross = int(180, 1900), flight = `${pick(["S7", "SU", "CZ"])} ${int(200, 900)}`;
  const b = (label, val, style = "") => `<td style="${style}"><div class="box">${label}</div><div class="v">${val}</div></td>`;
  const html = page(`<div style="display:flex;justify-content:space-between"><b style="font-size:14px">${number}</b><b style="font-size:14px">${number.replace(" ", "")}</b></div>
  <table style="margin-top:4px">
    <tr>${b("Shipper's Name and Address", `${s.en}<br>${s.addr}`, "width:50%;height:70px")}<td><div class="box">Not negotiable</div><h1>Air Waybill</h1><div>Issued by <b>SIBERIAN AIR CARGO LLC</b></div></td></tr>
    <tr>${b("Consignee's Name and Address", `${buyer.en}<br>${buyer.city}, Russia, INN ${buyer.inn}`, "height:70px")}<td class="box">It is agreed that the goods described herein are accepted in apparent good order and condition (except as noted) for carriage SUBJECT TO THE CONDITIONS OF CONTRACT ON THE REVERSE HEREOF.</td></tr>
    <tr>${b("Issuing Carrier's Agent Name and City", "SINOTRANS AIR, " + s.port.toUpperCase())}${b("Accounting Information", "FREIGHT PREPAID")}</tr>
    <tr>${b("Airport of Departure (Addr. of First Carrier) and Requested Routing", i ? "NINGBO LISHE (NGB)" : "GUANGZHOU BAIYUN (CAN)")}${b("Reference Number", `HAWB ${int(10000, 99999)}`)}</tr>
    <tr>${b("Airport of Destination", i ? "MOSCOW SHEREMETYEVO (SVO)" : "NOVOSIBIRSK TOLMACHEVO (OVB)")}${b("Requested Flight/Date", `${flight} / ${enDate(date).toUpperCase()}`)}</tr></table>
  <table style="margin-top:-1px"><tr><th class="box">No. of Pieces RCP</th><th class="box">Gross Weight</th><th class="box">kg lb</th><th class="box">Rate Class</th><th class="box">Chargeable Weight</th><th class="box">Rate / Charge</th><th class="box">Total</th><th class="box" style="width:30%">Nature and Quantity of Goods (incl. Dimensions or Volume)</th></tr>
    <tr style="height:170px"><td class="c">${pcs}</td><td class="r">${en(gross, 1)}</td><td>K</td><td>Q</td><td class="r">${en(gross + 20, 1)}</td><td class="r">4.85</td><td class="r">${en((gross + 20) * 4.85)}</td><td>${GOODS[i].en.toUpperCase()}<br>DIMS: ${pcs} X 60X40X40 CM</td></tr></table>
  <table style="margin-top:-1px"><tr><td style="height:120px;position:relative" colspan="2"><div class="box">Executed on (date) <b>${enDate(date).toUpperCase()}</b> at (place) <b>${s.port.toUpperCase()}</b> &nbsp; Signature of Issuing Carrier or its Agent</div>${stamp("SINOTRANS AIR FREIGHT " + s.port.toUpperCase(), "AGENT", 420, 10, 46)}${sign(200, 40)}</td></tr></table>`);
  add(`awb-form-${i}`, "AWB", html, { number: number.replace(" ", ""), date, issuingBody: "SIBERIAN AIR CARGO LLC", flight, packages: pcs, grossKg: gross });
}

// ---------------------------------------------------------------- a Chinese supplier's invoice and packing list
for (let i = 0; i < 3; i++) {
  const s = SELLERS[i], buyer = BUYERS[i % 2], date = day(int(0, 40)), number = `${s.en.slice(0, 2).toUpperCase()}${2026}${String(int(1, 999)).padStart(3, "0")}`;
  const term = pick(["FOB", "CIF", "FCA"]), place = term === "CIF" ? "SAINT PETERSBURG" : s.port.toUpperCase();
  const lines = Array.from({ length: int(2, 4) }, (_, k) => { const g = GOODS[(i + k) % 3]; const qty = int(50, 900); const up = Math.round((g.price[0] + rnd() * (g.price[1] - g.price[0])) * 100) / 100; return { g, model: g.models.split(", ")[k % 2], qty, up, value: Math.round(qty * up * 100) / 100, ctns: int(5, 60) }; });
  const total = Math.round(lines.reduce((a, l) => a + l.value, 0) * 100) / 100;
  const words = `SAY U.S. DOLLARS ${pick(["FORTY", "TWENTY", "SIXTY"])} THOUSAND ${pick(["ONE HUNDRED", "SEVEN HUNDRED"])} AND CENTS ${int(10, 99)} ONLY.`;
  const html = page(`<div class="c"><h1>${s.en.toUpperCase()}</h1><div>${s.addr.toUpperCase()}</div><div>TEL: +86-${int(10, 99)}-${int(10000000, 99999999)} &nbsp; E-MAIL: sales@${s.en.split(" ")[0].toLowerCase()}.com</div>
    <h1 style="margin-top:14px;letter-spacing:2px">COMMERCIAL INVOICE</h1></div>
  <table style="margin-top:12px;border:none"><tr><td style="border:none;width:55%">TO: <b>${buyer.en.toUpperCase()}</b><br>${buyer.city.toUpperCase()}, RUSSIA<br>INN: ${buyer.inn}</td>
    <td style="border:none">INVOICE NO.: <b>${number}</b><br>DATE: <b>${enDate(date).toUpperCase()}</b><br>S/C NO.: ${pick(["GT", "BF"])}-${int(100, 999)}/26<br>PAYMENT: T/T 30% DEPOSIT, 70% BEFORE SHIPMENT</td></tr></table>
  <div style="margin-top:6px">FROM ${s.port.toUpperCase()}, CHINA TO SAINT PETERSBURG, RUSSIA BY ${pick(["SEA", "RAIL"])}</div>
  <table style="margin-top:8px"><tr><th>MARKS &amp; NOS.</th><th>DESCRIPTION OF GOODS</th><th>QUANTITY</th><th>UNIT PRICE<br>(USD)</th><th>AMOUNT<br>(USD)</th></tr>
    <tr><td rowspan="${lines.length + 1}">N/M</td><td colspan="4" class="c"><b>${term} ${place}</b></td></tr>
    ${lines.map((l) => `<tr><td>${l.g.en.toUpperCase()}<br>MODEL: ${l.model}</td><td class="r">${en(l.qty, 0)} ${l.g.eunit}</td><td class="r">${en(l.up)}</td><td class="r">${en(l.value)}</td></tr>`).join("")}
    <tr><td colspan="2"><b>TOTAL:</b></td><td class="r"><b>${en(lines.reduce((a, l) => a + l.qty, 0), 0)}</b></td><td></td><td class="r"><b>USD ${en(total)}</b></td></tr></table>
  <div style="margin-top:8px"><b>${words}</b></div>
  <div style="margin-top:16px"><b>BANK INFORMATION:</b><br>BENEFICIARY: ${s.en.toUpperCase()}<br>BANK NAME: ${s.bank.toUpperCase()}<br>SWIFT CODE: ${s.bic}<br>A/C NO.: ${s.acc}</div>
  <div style="position:absolute;right:60px;top:820px;width:260px;text-align:center"><b>${s.en.toUpperCase()}</b><div style="height:90px"></div><div style="border-top:1px solid #000">AUTHORIZED SIGNATURE</div></div>
  ${stamp(s.en.toUpperCase(), "INVOICE", 560, 790, 60)}${sign(560, 850)}`);
  add(`inv-cn-${i}`, "INV", html, { number, date, currency: "USD", incoterm: `${term} ${place}`, total, payBic: s.bic, payAccount: s.acc, lines: lines.map((l) => ({ desc: { en: l.g.en.toUpperCase() }, qty: l.qty, unitPrice: l.up, value: l.value })) });
  const pl = lines.map((l) => ({ ...l, nw: Math.round(l.qty * (l.g.kg[0] + rnd() * (l.g.kg[1] - l.g.kg[0]))), })).map((l) => ({ ...l, gw: l.nw + l.ctns * int(1, 3) }));
  const htmlPl = page(`<div class="c"><h1>${s.en.toUpperCase()}</h1><div>${s.addr.toUpperCase()}</div><h1 style="margin-top:14px;letter-spacing:2px">PACKING LIST</h1></div>
  <table style="margin-top:12px;border:none"><tr><td style="border:none;width:55%">TO: <b>${buyer.en.toUpperCase()}</b><br>${buyer.city.toUpperCase()}, RUSSIA</td><td style="border:none">INVOICE NO.: <b>${number}</b><br>DATE: <b>${enDate(date).toUpperCase()}</b></td></tr></table>
  <table style="margin-top:10px"><tr><th>MARKS &amp; NOS.</th><th>DESCRIPTION OF GOODS</th><th>QTY</th><th>CTNS</th><th>N.W.<br>(KGS)</th><th>G.W.<br>(KGS)</th><th>MEAS.<br>(CBM)</th></tr>
    ${pl.map((l, k) => `<tr>${k ? "" : `<td rowspan="${pl.length}">N/M</td>`}<td>${l.g.en.toUpperCase()}<br>MODEL: ${l.model}</td><td class="r">${en(l.qty, 0)} ${l.g.eunit}</td><td class="r">${l.ctns}</td><td class="r">${en(l.nw, 2)}</td><td class="r">${en(l.gw, 2)}</td><td class="r">${en(l.ctns * 0.12, 3)}</td></tr>`).join("")}
    <tr><td colspan="3"><b>TOTAL:</b></td><td class="r"><b>${pl.reduce((a, l) => a + l.ctns, 0)} CTNS</b></td><td class="r"><b>${en(pl.reduce((a, l) => a + l.nw, 0), 2)}</b></td><td class="r"><b>${en(pl.reduce((a, l) => a + l.gw, 0), 2)}</b></td><td></td></tr></table>
  <div style="margin-top:10px">SAY TOTAL: ${pick(["FIFTY", "SEVENTY", "NINETY"])} CARTONS ONLY.</div>
  ${stamp(s.en.toUpperCase(), "PACKING", 560, 700, 60)}${sign(560, 760)}`);
  add(`pl-cn-${i}`, "PL", htmlPl, { number, date, lines: pl.map((l) => ({ desc: { en: l.g.en.toUpperCase() }, packages: l.ctns, netKg: l.nw, grossKg: l.gw })) });
}

// ---------------------------------------------------------------- an invoice drawn in a spreadsheet, gridlines and all
for (let i = 0; i < 2; i++) {
  const s = SELLERS[2 - i], buyer = BUYERS[i], date = day(int(0, 40)), number = `${int(100, 999)}/${pick(["EXP", "INV"])}/26`;
  const lines = Array.from({ length: 3 }, (_, k) => { const g = GOODS[(k + i) % 3]; const qty = int(100, 2000); const up = Math.round((g.price[0] + rnd() * (g.price[1] - g.price[0])) * 100) / 100; return { g, qty, up, value: Math.round(qty * up * 100) / 100 }; });
  const total = Math.round(lines.reduce((a, l) => a + l.value, 0) * 100) / 100;
  const html = page(`<style>.xl td{border:1px solid #c9c9c9;padding:2px 4px;font-family:Calibri,Carlito,sans-serif;font-size:11px;height:18px}.xl .h{background:#dbe7f3;font-weight:bold}</style>
  <table class="xl">
    <tr><td colspan="7" style="font-size:16px;font-weight:bold">INVOICE / ИНВОЙС</td></tr>
    <tr><td>Invoice No. / Инвойс №</td><td colspan="2"><b>${number}</b></td><td>Date / Дата</td><td colspan="3"><b>${dot(date)}</b></td></tr>
    <tr><td>Seller / Продавец</td><td colspan="6">${s.en}, ${s.addr}</td></tr>
    <tr><td>Buyer / Покупатель</td><td colspan="6">${buyer.short}, ИНН ${buyer.inn}</td></tr>
    <tr><td>Terms / Условия</td><td colspan="2">FCA ${s.port} (Incoterms 2020)</td><td>Currency / Валюта</td><td colspan="3">USD</td></tr>
    <tr><td colspan="7"></td></tr>
    <tr class="h"><td class="h">№</td><td class="h">Description / Наименование</td><td class="h">HS code / Код ТН ВЭД</td><td class="h">Qty / Кол-во</td><td class="h">Unit / Ед.</td><td class="h">Price / Цена</td><td class="h">Amount / Сумма</td></tr>
    ${lines.map((l, k) => `<tr><td>${k + 1}</td><td>${l.g.en} / ${l.g.ru}</td><td>${l.g.hs}</td><td class="r">${l.qty}</td><td>${l.g.unit}</td><td class="r">${l.up.toFixed(2)}</td><td class="r">${l.value.toFixed(2)}</td></tr>`).join("")}
    <tr><td colspan="6" class="r"><b>Total / Итого:</b></td><td class="r"><b>${total.toFixed(2)}</b></td></tr>
    <tr><td colspan="7"></td></tr>
    <tr><td>Bank / Банк</td><td colspan="6">${s.bank}</td></tr><tr><td>SWIFT</td><td colspan="6">${s.bic}</td></tr><tr><td>Account / Счет</td><td colspan="6">${s.acc}</td></tr>
  </table>${stamp(s.en.toUpperCase(), "EXPORT", 520, 520, 58)}${sign(500, 560)}`);
  add(`inv-xls-${i}`, "INV", html, { number, date, currency: "USD", incoterm: `FCA ${s.port}`, total, payBic: s.bic, payAccount: s.acc, lines: lines.map((l) => ({ desc: { en: `${l.g.en} / ${l.g.ru}` }, hs: l.g.hs, qty: l.qty, unitPrice: l.up, value: l.value })) });
}

// ---------------------------------------------------------------- a contract and its specification
for (let i = 0; i < 2; i++) {
  const s = SELLERS[i], buyer = BUYERS[i], date = day(int(-200, -100)), number = `${pick(["GT", "BF"])}-${int(10, 99)}/${pick(["ВЭД", "CN"])}-2026`;
  const [y, m, d] = date.split("-").map(Number);
  const MONTHS = ["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"];
  const html = page(`<div style="display:flex;gap:24px"><div style="flex:1"><h2 class="c">КОНТРАКТ № ${number}</h2><div style="display:flex;justify-content:space-between;margin-top:8px"><span>г. ${buyer.city}</span><span>«${d}» ${MONTHS[m - 1]} ${y} г.</span></div>
    <div class="para">${s.en}, именуемая в дальнейшем «Продавец», в лице генерального директора ${pick(["Li Wei", "Chen Hao"])}, действующего на основании Устава, с одной стороны, и ${buyer.full}, именуемое в дальнейшем «Покупатель», в лице генерального директора ${pick(["Соколова Д.А.", "Волковой А.С."])}, действующего на основании Устава, с другой стороны, заключили настоящий контракт о нижеследующем:</div>
    <div class="para"><b>1. ПРЕДМЕТ КОНТРАКТА</b><br>1.1. Продавец продает, а Покупатель покупает товары в количестве и ассортименте согласно Спецификациям, являющимся неотъемлемой частью настоящего контракта.</div>
    <div class="para"><b>2. ЦЕНА И ОБЩАЯ СУММА КОНТРАКТА</b><br>2.1. Цены на товар устанавливаются в долларах США. 2.2. Общая сумма контракта составляет ${ru(int(200, 900) * 1000)} (${pick(["двести", "пятьсот", "девятьсот"])} тысяч) долларов США.</div>
    <div class="para"><b>3. УСЛОВИЯ ПОСТАВКИ</b><br>3.1. Поставка товара осуществляется на условиях FCA ${s.port} (Инкотермс 2020).</div></div>
    <div style="flex:1"><h2 class="c">CONTRACT No. ${number}</h2><div style="display:flex;justify-content:space-between;margin-top:8px"><span>${buyer.city === "Москва" ? "Moscow" : "Saint Petersburg"}</span><span>${enDate(date)}</span></div>
    <div class="para">${s.en}, hereinafter referred to as the "Seller", represented by its General Manager, acting on the basis of the Charter, on the one hand, and ${buyer.en}, hereinafter referred to as the "Buyer", on the other hand, have concluded the present contract as follows:</div>
    <div class="para"><b>1. SUBJECT OF THE CONTRACT</b><br>1.1. The Seller sells and the Buyer buys the goods in quantity and assortment according to the Specifications, which are an integral part of this contract.</div>
    <div class="para"><b>2. PRICE AND TOTAL AMOUNT</b><br>2.1. Prices are set in US dollars.</div>
    <div class="para"><b>3. TERMS OF DELIVERY</b><br>3.1. FCA ${s.port} (Incoterms 2020).</div></div></div>
    <div style="display:flex;justify-content:space-between;margin-top:60px;position:relative"><div><b>ПРОДАВЕЦ / SELLER</b><br>${s.en}<br><br>_______________</div><div><b>ПОКУПАТЕЛЬ / BUYER</b><br>${buyer.short}<br><br>_______________</div>
    ${stamp(s.en.toUpperCase(), "CONTRACT", 40, 40, 56)}${stamp(buyer.short.replace(/[«»]/g, ""), buyer.city.toUpperCase(), 470, 40, 56)}${sign(80, 80)}${sign(500, 80)}</div>`);
  add(`contract-form-${i}`, "CONTRACT", html, { number, date });
}

// ---------------------------------------------------------------- a transit declaration (Решение № 257, its boxes)
for (let i = 0; i < 2; i++) {
  const date = day(int(0, 40)), post = pick([["10216100", "Балтийская таможня"], ["10702070", "Владивостокская таможня"], ["10605020", "Забайкальский таможенный пост"]]);
  const number = `${post[0]}/${dot(date).replace(/\./g, "").replace(/^(\d{4})\d\d(\d\d)$/, "$1$2")}/${String(int(1, 99999)).padStart(7, "0")}`;
  const b = (no, label, val, style = "") => `<td style="${style}"><div class="box"><b>${no}</b> ${label}</div><div class="v">${val}</div></td>`;
  const html = page(`<table>
    <tr>${b("2", "Отправитель/Экспортер", `${SELLERS[i].en}, ${SELLERS[i].addr}`, "width:50%;height:56px")}<td><div class="c"><b style="font-size:13px">ТРАНЗИТНАЯ ДЕКЛАРАЦИЯ</b></div><div><b>1</b> ДЕКЛАРАЦИЯ: <b>ТТ</b> &nbsp; <b>3</b> Формы: 1 / 1</div><div style="margin-top:4px"><b>A</b> Регистрационный номер: <b>${number}</b></div></td></tr>
    <tr>${b("8", "Получатель", `${BUYERS[i].short}, ${BUYERS[i].addr}`, "height:56px")}<td><div class="box"><b>5</b> Всего т-ов: 2 &nbsp; <b>6</b> Всего мест: ${int(40, 160)}</div><div class="box" style="margin-top:4px"><b>15</b> Страна отправления: <b>КИТАЙ</b> &nbsp; <b>17</b> Страна назначения: <b>РОССИЯ</b></div></td></tr>
    <tr>${b("18", "Транспортное средство при отправлении", `${pick(["А123ВС 77 / АВ1234 77", "ТЗ 4471 / ХО 2211 75"])}`)}${b("21", "Транспортное средство на границе", "30 RU")}</tr>
    <tr>${b("29", "Орган въезда", post[0] + " " + post[1])}${b("C", "Таможенный орган отправления", `<b>${post[0]}</b> ${post[1]}`)}</tr></table>
  <table style="margin-top:-1px"><tr><td style="width:62%;height:120px"><div class="box"><b>31</b> Грузовые места и описание товаров</div><div class="v">1) ${GOODS[i].ru}, ${int(20, 80)} мест<br>Контейнер ${pick(["FESU", "TKRU"])}${int(1000000, 9999999)}</div></td><td><div class="box"><b>33</b> Код товара</div><div class="v">${GOODS[i].hs.slice(0, 6)}</div><div class="box" style="margin-top:8px"><b>35</b> Вес брутто (кг)</div><div class="v">${ru(int(9000, 21000), 0)}</div></td></tr>
    <tr><td colspan="2"><div class="box"><b>40</b> Предшествующий документ</div><div class="v">ИНВОЙС № ${int(100, 999)}/26; CMR № ${int(1000000, 9999999)}</div></td></tr>
    <tr>${b("50", "Принципал", `${pick(["ООО «ТрансЛайн Логистик»", "ООО «Восток Транзит»"])}, таможенный перевозчик, свидетельство № ${int(10, 99)}/${int(100, 999)}`, "height:60px")}${b("53", "Таможенный орган назначения", pick(["10210200 Санкт-Петербургский таможенный пост (ЦЭД)", "10013160 Московский областной таможенный пост (ЦЭД)"]))}</tr>
    <tr><td colspan="2" style="height:130px;position:relative"><div class="box"><b>D</b> Отметки таможенного органа отправления: выпуск разрешен ${dot(date)}; срок таможенного транзита до ${dot(day(10))}</div>${stamp("ФТС РОССИИ " + post[1].toUpperCase(), "№ " + int(100, 999), 420, 10, 52)}${sign(200, 60)}</td></tr></table>`);
  add(`transit-form-${i}`, "ENTRYDECL", html, { number, date, customsOffice: `${post[0]} ${post[1]}` });
}

const browser = await chromium.launch();
const tab = await browser.newPage({ viewport: { width: 794, height: 1123 } });
for (const d of docs) {
  await tab.setContent(`<html><head><meta charset="utf-8"><style>${CSS}</style></head><body>${d.html}</body></html>`);
  fs.writeFileSync(path.join(out, `${d.name}.pdf`), await tab.pdf({ format: "A4", printBackground: true }));
  fs.writeFileSync(path.join(out, `${d.name}.json`), JSON.stringify({ type: d.type, stated: d.stated }, null, 1));
}
await browser.close();
console.log(`${docs.length} documents in ${out}`);
