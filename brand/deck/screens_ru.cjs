// The two product screens of the Russian business plan, in Russian: the same screens as assets/img/screen-*.jpg (taken
// on the platform in English), their interface text in Russian and their shipments Russian: Russian ports and border
// crossings, Russian importers and agencies, amounts in kilograms and roubles (the owner, 18 November: no Kuwaiti or
// Western window in the Russian plan). The companies are invented. The platform has no Russian interface yet (the plan's
// roadmap): these are the screens as they read once it has.
//   NODE_PATH=$(npm root -g) node screens_ru.cjs   → assets/img/screen-customs-desk-ru.jpg, screen-agency-plan-ru.jpg
const { chromium } = require("playwright"); const path = require("path");
const NAVY = "#0f1f3d", MUTED = "#5b6b82", LINE = "#dfe5ee", BLUE = "#1f5fbf", BG = "linear-gradient(180deg,#f4f7fb,#eef3f9)";
const base = `*{box-sizing:border-box;margin:0;padding:0}body{font-family:Inter,sans-serif;color:${NAVY};background:${BG};-webkit-font-smoothing:antialiased}
.mono{font-family:"IBM Plex Mono","DejaVu Sans Mono",monospace;color:#6b7a90;font-size:13px;letter-spacing:.2px}`;
const sel = (w, t) => `<div style="width:${w}px;height:31px;border:1px solid #cfd8e4;border-radius:7px;background:#fff;display:flex;align-items:center;justify-content:space-between;padding:0 12px;font-size:14px">${t}<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="${NAVY}" stroke-width="3"><path d="m6 9 6 6 6-6"/></svg></div>`;
const pill = (n, c = "#e8edf4", f = "#4a5a70") => `<span style="display:inline-block;min-width:20px;padding:1px 6px;margin-left:6px;border-radius:10px;background:${c};color:${f};font-size:12px;text-align:center">${n}</span>`;
const row = (no, goods, flag, route, date, when, signal, foot) => `<div style="padding:13px 18px;border-top:1px solid ${LINE};display:flex;justify-content:space-between">
  <div><div style="font-size:14.5px"><span class="mono">${no}</span>&nbsp; <b style="font-weight:600">${goods}</b></div>
  <div style="font-size:13px;color:${MUTED};margin-top:5px">${flag} ${route}</div>
  <div style="font-size:12.5px;color:${MUTED};margin-top:9px">${signal}</div>
  <div style="font-size:12.5px;color:${MUTED};margin-top:7px">${foot}</div></div>
  <div style="text-align:right;font-size:13.5px;white-space:nowrap"><div style="font-weight:500">${date}</div><div style="color:${MUTED};margin-top:5px;font-size:13px">${when}</div></div></div>`;
const group = (title, n, rows) => `<div style="margin:0 12px 12px;border:1px solid ${LINE};border-radius:10px;background:#fff;overflow:hidden">
  <div style="padding:9px 18px;background:#f6f8fb;font-size:14px;font-weight:600">${title} <span style="color:${MUTED};font-weight:400;margin-left:4px">${n}</span></div>${rows}</div>`;
const desk = `<div style="width:1155px;height:637px;overflow:hidden">
<div style="display:flex;justify-content:space-between;align-items:center;padding:15px 12px 0">
  <div style="font-size:27px;font-weight:600;letter-spacing:-.3px">До прибытия</div>
  <div style="display:flex;align-items:center;gap:9px;font-size:13px;color:${MUTED}">Пост ${sel(232, "Все посты (5)")} &nbsp;Прибытие ${sel(160, "Любая дата")}</div></div>
<div style="margin:22px 12px 0;height:37px;border:1px solid #cfd8e4;border-radius:8px;background:#fff;display:flex;align-items:center;padding:0 14px;gap:10px;font-size:14px;color:#8a97a8">
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#8a97a8" stroke-width="2.4"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>Найти партию, контейнер, коносамент или номер сертификата</div>
<div style="display:flex;gap:30px;margin-top:20px;padding:0 24px;border-bottom:1px solid ${LINE};font-size:14px;color:#55657c">
  <div style="color:${NAVY};font-weight:500;padding-bottom:12px;border-bottom:2.5px solid ${NAVY}">Все${pill(5)}</div>
  <div>Проверить внимательно${pill(2, "#fde4e4", "#b42318")}</div><div>Стоит проверить${pill(1, "#fdf0d5", "#9a6700")}</div><div>Без сигналов${pill(2)}</div><div>Просмотрено${pill(0)}</div></div>
<div style="height:24px"></div>
${group("Проверить внимательно", 2,
  row("SF-26-0416", "Плиты для мощения, облицовки полов, каминов или стен", "🇨🇳", "Foshan Jinlong Ceramics → ООО «Керамика-Юг» · порт Новороссийск", "17 окт. 2026", "через 2 дня",
    "Инвойс FJ-2026-0871 и упаковочный лист FJ-2026-0871 уже есть в партии SF-26-0353", "3 из 6 документов поступили") +
  row("SF-26-0418", "Столы", "🇻🇳", "Binh Duong Woodcraft → ООО «Северная мебель» · порт Санкт-Петербург", "18 окт. 2026", "через 3 дня",
    "Тарифная преференция не подтверждена: нет сертификата происхождения формы EAV", "4 из 5 документов поступили"))}
${group("Стоит проверить", 1,
  row("SF-26-0389", "Томаты свежие", "🇹🇷", "Antalya Taze Gıda → ООО «Овощной двор» · МАПП Верхний Ларс", "15 окт. 2026", "сегодня",
    "В автомобильной накладной (CMR) 23 140 кг и 3 300 мест; в инвойсе и упаковочном листе 21 900 кг и 3 300 мест: на 1 240 кг больше.", "Россельхознадзор: контроль не запланирован &nbsp;&nbsp; 4 из 5 документов поступили"))}
</div>`;
const tick = `<div style="width:21px;height:21px;border-radius:50%;background:#e4f3ec;display:flex;align-items:center;justify-content:center;flex:none"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#1a7f55" stroke-width="3"><path d="M20 6 9 17l-5-5"/></svg></div>`;
const ring = `<div style="width:21px;height:21px;border-radius:50%;border:1.5px solid #9aa8ba;flex:none"></div>`;
const step = (mark, body) => `<div style="display:flex;gap:13px;padding:13px 20px;border-top:1px solid ${LINE}">${mark}<div style="flex:1">${body}</div></div>`;
const bar = (on, t, d, bold) => `<div style="flex:1"><div style="height:3px;border-radius:2px;background:${on}"></div><div style="font-size:13px;margin-top:8px;color:${bold ? NAVY : MUTED};font-weight:${bold ? 500 : 400}">${t}</div><div style="font-size:12.5px;color:#8a97a8;margin-top:2px">${d}</div></div>`;
const plan = `<div style="width:770px;height:623px;overflow:hidden;padding:14px 0 0 14px">
<div style="font-size:13px;color:${MUTED}">Партия <span class="mono" style="color:${MUTED}">SF-26-0415</span></div>
<div style="font-size:26px;font-weight:600;letter-spacing:-.3px;margin-top:6px">Новые пневматические шины</div>
<div style="font-size:13.5px;color:${MUTED};margin-top:8px;display:flex;align-items:center;gap:7px">
<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="${MUTED}" stroke-width="2"><path d="M2 21c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1 .6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/><path d="M19.4 17.5 21 11l-9-4-9 4 1.6 6.5"/><path d="M12 7V3"/></svg>Лаем Чабанг, Таиланд &nbsp;→&nbsp; порт Владивосток</div>
<div style="display:flex;gap:8px;margin-top:18px;width:900px">${bar("#3d6fb6", "Открыта", "28 сент.")}${bar("#3d6fb6", "Отгружена", "3 окт.")}${bar("#9db8e0", "Прибывает", "19 окт.", true)}</div>
<div style="display:flex;gap:28px;margin-top:18px;font-size:14px;color:#55657c;border-bottom:1px solid ${LINE};margin-left:-14px;padding-left:26px">
<div style="color:${NAVY};font-weight:500;padding-bottom:12px;border-bottom:2.5px solid ${NAVY}">Проверка</div><div>Документы</div><div>Товары</div><div>Вопросы</div><div>История</div></div>
<div style="margin-top:16px;margin-right:-30px;width:744px;border:1px solid ${LINE};border-radius:12px;background:#fff;overflow:hidden">
<div style="padding:13px 20px"><div style="font-size:16px;font-weight:600">Шаги</div><div style="font-size:13.5px;color:${MUTED};margin-top:6px">Готово к прибытию 19 окт. 2026</div></div>
${step(tick, `<div style="font-size:14.5px;font-weight:600">Документы проверены</div><div style="font-size:13.5px;color:${MUTED};margin-top:5px">Андрей Соколов · 12 окт. 2026, 10:46</div><div style="font-size:13.5px;color:${BLUE};margin-top:5px;font-weight:500">Что проверила Sila (4) ⌄</div>`)}
${step(tick, `<div style="font-size:14.5px;font-weight:600">Запланировано</div><div style="font-size:14px;margin-top:5px;font-weight:500">Технический досмотр в порту</div><div style="font-size:13.5px;color:${MUTED};margin-top:5px">ожидается 20 окт. 2026 · досмотровая площадка, порт Владивосток · Андрей Соколов · импортёр и представитель видят план</div><div style="font-size:13.5px;color:${BLUE};margin-top:8px;font-weight:500">Изменить план</div>`)}
${step(ring, `<div style="font-size:14.5px;font-weight:600;color:#55657c">Результат</div><div style="font-size:13.5px;color:#8a97a8;margin-top:5px">Товар ещё не прибыл: прибывает 19 окт. 2026</div><div style="display:inline-block;margin-top:11px;padding:8px 14px;border:1px solid #cfd8e4;border-radius:8px;font-size:14px;font-weight:500">Записать сейчас</div>`)}
</div></div>`;
(async () => {
  const b = await chromium.launch();
  for (const [name, html, w, h] of [["screen-customs-desk-ru.jpg", desk, 1155, 637], ["screen-agency-plan-ru.jpg", plan, 770, 623]]) {
    const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
    await p.setContent(`<!doctype html><meta charset="utf-8"><style>${base}</style>${html}`); await p.waitForTimeout(500);
    await p.screenshot({ path: path.join(__dirname, "assets/img", name), type: "jpeg", quality: 92, clip: { x: 0, y: 0, width: w, height: h } });
    console.log(name);
  }
  await b.close();
})();
