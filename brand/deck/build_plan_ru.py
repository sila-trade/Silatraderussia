"""Бизнес-план Sila для России: the business plan rebuilt for the Russian market, written in Russian.

Not a translation of build_plan.py, but the same argument in the same order of ideas: the problem, what the state gets,
what the trade gets, then the plan. The plan starts from the mandate, as CargoX's did in Egypt (owner, 10 Nov): Russia has
no channel for the trade documents themselves before arrival (preliminary information, the new checkpoint technology,
the delivery notice to FNS and automatic release all run on declared data; research/notes/15_ext_russia_market.md §9), so a Government decision
makes every import's documents go through Sila before the goods arrive, mandatory from the start, 2027 (owner, 10 Nov:
mandatory use straight off the bat; the one figure that grows is Sila's share of the declarations). The importer
pays, in roubles (owner, 10 Nov: no "free" anywhere; in Egypt the exporter pays, which the Egypt slide says as a
difference). Sila also declares as a customs representative (no rule change). Russian precedents for such a rule: electronic transport documents (140-ФЗ), the delivery notice to FNS
(101-ФЗ), digital marking with an operator under an agreement with the state. No government contracts (owner, 10 Nov).
No abbreviations a reader outside Russian customs wouldn't know: the Eurasian Economic Union and its Commission by name.

Words: Russian practice in plain terms (партия, декларация, предварительная информация, выпуск, таможенный
представитель), no abbreviations a reader outside customs wouldn't know, titles one clear claim in one line, no lists of
parties where "all parties" says it (owner, 9 Nov).

The design is build_plan.py's: its helpers, styles and slide frame, imported; the helpers that hold English words are
given their Russian here. Figures and sources: research/notes/15_ext_russia_market.md; the revenue:
research/models/russia-financials/plan.py.

    python3 build_plan_ru.py && NODE_PATH=$(npm root -g) DECK=plan-ru node render.js --previews
"""
import os
import re
import build_plan as P
from build_plan import (at, title, bubble, item, tick, svg, stat, tile, ic, mix, journey_col, journey_band, comp_card, tl_point,
                        NAVY, INK, BODY, MUTED, FAINT, SEA, SEA_SOFT, LINE, OK, OK_SOFT, BAD, BAD_SOFT, PALE, CARD_LINE, RULE_DARK, IMG)

HERE = os.path.dirname(os.path.abspath(__file__))
SLIDES = []


def slide(body, src="", hero=None):
    SLIDES.append((body, src, hero))


def say(html, pairs):
    """an English helper's words in Russian"""
    for en, ru in pairs:
        assert en in html, en
        html = html.replace(en, ru)
    return html


def band(text, color=SEA, bg=SEA_SOFT, y=None, x=120, w=1680):
    inner = (f'<div style="min-height:70px;border-radius:14px;background:{bg};border:1px solid {mix(color, .22, bg)};display:flex;'
             f'align-items:center;gap:16px;padding:16px 26px"><span style="font-size:20px;line-height:1.45;color:{NAVY}">{text}</span></div>')
    return at(x, y, w, inner)


def divider(head, line, points):
    """a section's opening: its name and promise, and what the section holds; light, with dark type (white type is unreadable)"""
    rows = "".join(f'<p style="font-size:27px;line-height:1.35;font-weight:500;color:{NAVY};margin-top:{0 if k == 0 else 26}px">{t}</p>'
                   for k, t in enumerate(points))
    slide(at(120, 0, 1680, f'<div style="height:1080px;display:grid;grid-template-columns:1fr 1fr;gap:120px;align-items:center">'
                           f'<div><div style="font-size:84px;font-weight:600;line-height:1.08;color:{NAVY}">{head}</div>'
                           f'<p style="margin-top:30px;font-size:30px;line-height:1.4;color:{BODY}">{line}</p></div>'
                           f'<div style="border-left:3px solid {SEA};padding:8px 0 8px 56px">{rows}</div></div>'), hero="light")


# Cyrillic from the same Inter (the deck's own files are Latin only): the system's Inter, cut to Cyrillic, ₽ and №
CYR = "U+0400-04FF,U+2116,U+20BD"
CSS = P.CSS + "".join(f'@font-face{{font-family:"{fam}";src:url(assets/fonts/{f}-cyrillic-{w}-normal.woff2) format("woff2");font-weight:{w};unicode-range:{CYR}}}'
                      for fam, f in (("Inter", "inter"), ("Inter Display", "inter-display")) for w in (400, 500, 600))
B = '<b style="font-weight:600">'

# ================================================================================================= 1 обложка
COVER_TEXT = ('<div style="font-size:84px;font-weight:600;line-height:1.05">Бизнес-план</div>'
              f'<p style="margin-top:30px;font-size:36px;line-height:1.3;font-weight:500;color:{NAVY};max-width:1010px">Единая цифровая экосистема внешней торговли для бизнеса и государства на основе данных и искусственного интеллекта</p>')
slide(f"""
{at(120, 64, 1180, COVER_TEXT)}
""", hero="cover-film.jpg")

# ================================================================================================= 2 резюме
EXEC = [
    ("Sila: цифровая экосистема внешней торговли.", "Бизнес, банки и государство работают в единой среде с одними проверенными данными. Искусственный интеллект анализирует каждую сделку и весь импорт: бизнесу даёт аналитику рынка, цен и поставщиков и ответы на вопросы, таможне и ведомствам выявляет признаки нарушений и предлагает профили риска, государству готовит аналитику для решений. Решения остаются за людьми и ведомствами."),
    ("Проблема.", "Импорт России составляет около 23,2 трлн ₽ в год, а документы к нему ходят копиями по почте и в мессенджерах. Таможня видит их только при декларировании, стоимость и происхождение часто проверяются после выпуска, а бизнес теряет время и деньги на простоях и повторных запросах."),
    ("Ценность.", "Государство получает больше платежей в бюджет, контроль до прибытия товаров и аналитику для планирования и торговой политики, без расходов бюджета. Бизнес получает быстрый выпуск, меньше запросов и доначислений и документы, которым доверяют таможня и банки."),
    ("Стратегия.", "Сначала предварительная проверка всего импорта через Sila становится обязательной с 2027 года, как в Египте. На этих данных Sila строит декларирование и аналитику для бизнеса и государства. Цель: единая цифровая среда внешней торговли, в которой бизнес и государство работают с одними данными."),
]

PATH = [("2027: весь импорт в Sila", "Решение Правительства; документы каждой импортной партии проверяются до прибытия"),
        ("2028–2029: аналитика", "Аналитика и профили риска для ФТС, ведомств и Правительства; банки работают в Sila"),
        ("2030: автоматический выпуск", "Проверенные данные для полной автоматизации выпуска; Sila подаёт 16% деклараций"),
        ("К 2035 году: единая среда", "Единая цифровая среда внешней торговли; Sila подаёт 31% деклараций")]

def path_strip(x, y, w, h=132):
    """the strategy in four parts, the mandatory check one of them (owner, 11 Nov)"""
    gap = 44
    bw = (w - gap * (len(PATH) - 1)) / len(PATH)
    out = []
    for i, (head, line) in enumerate(PATH):
        last = i == len(PATH) - 1
        bx = x + i * (bw + gap)
        out.append(at(round(bx), y, round(bw), f'<div class="card{" dark" if last else ""}" style="height:{h}px;padding:20px 24px;display:flex;flex-direction:column;justify-content:center">'
                                              f'<div style="font-size:21px;font-weight:600;color:{"#fff" if last else NAVY}">{head}</div>'
                                              f'<p style="font-size:17px;line-height:1.4;color:{PALE if last else BODY};margin-top:6px">{line}</p></div>'))
        if not last:
            out.append(at(round(bx + bw + 8), y + h // 2 - 14, 28, ic("arrow-right", 28, SEA, 2.2)))
    return "".join(out)


slide(f"""
{title("Резюме")}
{at(120, 192, 880, '<div class="txt">' + "".join(f'<p style="font-size:20px;line-height:1.55;margin-bottom:18px"><b>{h}</b> {t}</p>' for h, t in EXEC) + '</div>')}
<div style="position:absolute;left:1060px;top:196px;width:740px;height:700px;display:grid;grid-template-columns:1fr 1fr;grid-template-rows:1fr 1fr;gap:22px">
 {tile("≈ 23,2 трлн ₽", "импорт России в 2025 году")}
 {tile("≈ 2,4 млн", "импортных партий в год: с 2027 года каждая проходит проверку в Sila")}
 {tile("≈ 59 млрд ₽", "в бюджет за каждый процент роста таможенных поступлений", SEA)}
 {tile("≈ 11,8 млрд ₽", "выручка Sila в 2030 году; 16,1 млрд ₽ в 2035 году")}
</div>
""", src="Импорт: ФТС («Коммерсантъ», 11.02.2026). Декларации: итоговый доклад ФТС за 2025 год (3,88 млн), доля импорта оценена. Перечисления ФТС в бюджет за 2025 год: 5,91 трлн ₽. Египет: CargoX и WCO News 99. Выручка: расчёт на слайде «Прогноз выручки». Суммы в долларах пересчитаны в рубли по среднему курсу Банка России за 2025 год (83,21 ₽ за доллар).")

# ================================================================================================= 3 рынок
FLOW = [("package", "Поставщик", "присылает импортёру инвойс и упаковочный лист по почте"),
        ("ship", "Перевозчик", "выдаёт коносамент или накладную отправителю груза"),
        ("landmark", "Импортёр", "пересылает копии в банк для валютного контроля"),
        ("file-check", "Таможенный представитель", "получает сканы и загружает их в электронный архив декларанта")]
WHO = [("file-check", "≈ 1 400", "таможенных представителей в реестре ФТС"),
       ("server", "16", "центров электронного декларирования ФТС"),
       ("landmark", "от 3 млн ₽", "импортный контракт ставится на учёт в банке"),
       ("flask-conical", "Ведомства", "выдают разрешительные документы на товар")]

slide(f"""
{title("Импорт России: 23,2 трлн ₽ в год без единой цифровой среды")}
<div style="position:absolute;left:120px;top:196px;width:1680px;display:grid;grid-template-columns:repeat(4,1fr);gap:24px">
 {stat("23,2 трлн ₽", "Импорт, 2025", "−1,4% к 2024 году, по данным ФТС")}
 {stat("≈ 2,4 млн", "Импортных деклараций в год", "Оценка: из 3,88 млн деклараций")}
 {stat("5,35 млн TEU", "Контейнерооборот морских портов", "2025 год; больше всего во Владивостоке")}
 {stat("39%", "Импорта из Китая", "Около 9,1 трлн ₽ в 2025 году")}
</div>
{at(120, 452, 1000, f'<div class="card" style="padding:34px 36px;height:452px;display:flex;flex-direction:column"><div class="h3">Как сегодня передаются документы партии</div>'
    + "".join(f'<div class="row" style="align-items:center;gap:16px;margin-top:{22 if k == 0 else 16}px">{bubble(i, 44)}<p style="font-size:19.5px;line-height:1.4;color:{BODY}"><b style="font-weight:600;color:{NAVY}">{a}</b> {b}</p></div>' for k, (i, a, b) in enumerate(FLOW))
    + f'<p style="font-size:20px;line-height:1.45;color:{NAVY};font-weight:600;margin-top:auto;padding-top:16px;border-top:1px solid {LINE}">У каждого своя копия. Сверить копии между собой и с источником некому.</p></div>')}
{at(1160, 452, 640, f'<div class="card" style="padding:34px 36px;height:452px;display:flex;flex-direction:column;justify-content:space-between"><div class="h3">Кто работает с документами</div>'
    + "".join(f'<div class="row" style="align-items:center;gap:18px">{bubble(i, 52)}<div><span style="font-size:24px;font-weight:600;color:{NAVY}">{a}</span> <span style="font-size:18px;color:{BODY}">{b}</span></div></div>' for i, a, b in WHO)
    + '</div>')}
""", src="Импорт: ФТС («Коммерсантъ», 11.02.2026). Декларации: итоговый доклад ФТС за 2025 год; доля импорта оценена по Центральной электронной таможне (63%). Контейнеры: Delo Group (alta.ru). Китай: Институт Гайдара, Мониторинг № 3 (2026). Реестр: alta.ru (02.10.2026). Валютный контроль: Инструкция Банка России 181-И. Суммы в долларах пересчитаны в рубли по среднему курсу Банка России за 2025 год (83,21 ₽ за доллар).")

# ================================================================================================= 4 как оформляется импорт сегодня
P.JX = [120, 660, 1260, 1800]
AXIS_RU = [(">Order<", ">Заказ<"), (">Departure<", ">Отгрузка<"), (">Arrival<", ">Прибытие<"), (">Release<", ">Выпуск<")]


def journey_axis(sea_label="В пути: недели", sea_color=FAINT):
    return say(P.journey_axis(sea_label=sea_label, sea_color=sea_color), AXIS_RU)


TODAY_BEFORE = [("mail", "Документы приходят по почте и в мессенджерах", "Инвойс и упаковочный лист от поставщика, коносамент от перевозчика, контракт для банка: у каждого своя копия, полного комплекта нет ни у кого."),
                ("scan-line", "Их никто не сверяет между собой", "Расхождение в весе, цене или коде товара обнаружится на таможне, когда исправлять его дороже всего.")]
TODAY_AFTER = [("pen-tool", "Декларацию заполняют по сканам", "Таможенный представитель переносит данные из копий и загружает копии в электронный архив декларанта."),
               ("hourglass", "Инспектор запрашивает документы", "Автоматически выпускается 28% деклараций. По остальным таможня может запросить документы и продлить выпуск до 10 рабочих дней."),
               ("file-x", "Стоимость проверяют после выпуска", "При сомнениях в стоимости товар выпускают под обеспечение; проверка после выпуска возможна в течение трёх лет: доначисления, запросы оригиналов.")]
AT_SEA_EMPTY = (f'<div style="height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:0 34px">'
                f'{bubble("hourglass", 84, BAD, BAD_SOFT)}'
                f'<div style="font-size:24px;font-weight:600;color:{NAVY};margin-top:26px">Таможня получает сведения о грузе, но не документы</div>'
                f'<p style="font-size:19px;line-height:1.45;color:{BODY};margin-top:12px">Перевозчик подаёт предварительную информацию: что везут, сколько и на чём. С 1 октября 2026 года в автомобильных пунктах пропуска её проверяют автоматически. Инвойс, контракт и сертификаты таможня до прибытия не видит.</p></div>')

slide(f"""
{title("Поздний контроль импорта: потери бюджета и простои бизнеса")}
{journey_axis()}
{journey_col(P.JX[0], P.JX[1] - 20, "До отгрузки", TODAY_BEFORE, BAD, BAD_SOFT)}
{at(P.JX[1] + 20, 268, P.JX[2] - P.JX[1] - 40, f'<div style="height:560px;border-radius:20px;border:2px dashed {mix(BAD, .35)};background:{mix("#ffffff", .55)}">{AT_SEA_EMPTY}</div>')}
{journey_col(P.JX[2] + 20, P.JX[3], "После прибытия", TODAY_AFTER, BAD, BAD_SOFT)}
{journey_band("hourglass", "Доначисления по итогам таможенных проверок: 35,2 млрд ₽ за первое полугодие 2026 года, на 25% больше, чем годом ранее.", BAD, BAD_SOFT)}
""", src="Таможенный кодекс Евразийского экономического союза: ст. 11 (предварительная информация), 119 (сроки выпуска), 121 (выпуск под обеспечение), гл. 50 (контроль после выпуска); Приказ ФТС 455 от 27.05.2026 (автомобильные пункты пропуска); электронный архив декларанта; доначисления: ФТС («Ведомости», август 2026 года).")

# ================================================================================================= 5 издержки
TRADER = [("12–26 тыс. ₽", "За декларацию таможенному представителю, по открытым прайсам; данные переносятся из копий документов вручную"),
          ("до 10 дней", "Продление выпуска на срок до 10 рабочих дней, когда таможня запрашивает документы; хранение и простой оплачивает импортёр"),
          ("35,2 млрд ₽", "Доначислено по итогам таможенных проверок за первое полугодие 2026 года, на 25% больше, чем годом ранее"),
          ("≈ 20%", "Импортных деклараций идёт через «серых» брокеров, по оценке участников рынка; отвечает импортёр")]
STATE = [("до 300 млрд ₽", "За пять лет можно вернуть в бюджет, пресекая схемы с фиктивными инвойсами, по оценке главы ФТС"),
         ("≈ 59 млрд ₽", "Даёт бюджету каждый процент роста таможенных поступлений при 5,91 трлн ₽, перечисленных ФТС в 2025 году"),
         ("56,4 млрд ₽", "Нарушений выявили проверки после выпуска в 2024 году, на 58% больше, чем годом ранее"),
         ("9,5 млрд ₽", "Авансов за импорт среди подозрительных переводов за рубеж в 2025 году, по данным Банка России")]


def cost_rows(rows):
    return "".join(f'<div style="display:grid;grid-template-columns:250px 1fr;gap:24px;align-items:center;padding:14px 0;border-top:1px solid {LINE}"><div class="num" style="font-size:34px;color:{BAD}">{a}</div><p style="font-size:18.5px;line-height:1.45;color:{BODY}">{b}</p></div>' for a, b in rows)


slide(f"""
{title("Разрозненный документооборот обходится бизнесу и бюджету")}
<div style="position:absolute;left:120px;top:196px;width:1680px;height:770px;display:grid;grid-template-columns:1fr 1fr;gap:40px">
 <div class="card" style="padding:36px 40px;display:flex;flex-direction:column">
  <div class="row" style="align-items:center;gap:16px">{bubble("banknote", 56, BAD, BAD_SOFT)}<div class="h3" style="font-size:26px">Издержки бизнеса</div></div>
  <div style="margin-top:12px;flex:1;display:flex;flex-direction:column;justify-content:space-around">{cost_rows(TRADER)}</div>
  <p style="font-size:19px;line-height:1.45;color:{NAVY};font-weight:500;padding-top:18px;border-top:1px solid {LINE}">Банк, таможенный представитель и таможня запрашивают один и тот же комплект документов, каждый отдельно.</p>
 </div>
 <div class="card" style="padding:36px 40px;display:flex;flex-direction:column">
  <div class="row" style="align-items:center;gap:16px">{bubble("landmark", 56, BAD, BAD_SOFT)}<div class="h3" style="font-size:26px">Потери государства</div></div>
  <div style="margin-top:12px;flex:1;display:flex;flex-direction:column;justify-content:space-around">{cost_rows(STATE)}</div>
  <p style="font-size:19px;line-height:1.45;color:{NAVY};font-weight:500;padding-top:18px;border-top:1px solid {LINE}">Недобор платежей выявляется после выпуска, часто когда товар уже продан.</p>
 </div>
</div>
""", src="Прайсы представителей: selsup.ru (август 2026 года); сроки выпуска: Таможенный кодекс, ст. 119; доначисления: ФТС («Ведомости», август 2026 года); «серые» брокеры: tks.ru (05.08.2026); 300 млрд ₽ и 56,4 млрд ₽: В. Пикалев, интервью РБК (pravo.ru, август 2025 года); платежи: коллегия ФТС; переводы: Банк России, обзор за 2025 год.")

# ================================================================================================= решение: платформа и ИИ
# what Sila is, as a whole, before what the state and the business each get (owner, 11 Nov: the AI analyses trade, proposes
# compliance signals, answers questions and gives analytics; the decisions stay with people and with the bodies that own them)
PLATFORM4 = [("users", "Все участники в одной среде", "Каждый отправляет свои документы один раз; ими пользуются все, кому они нужны по сделке."),
             ("shield-check", "Проверка до прибытия", "Документы сверяются между собой, с законом и с ценами импорта, пока товар в пути."),
             ("file-text", "Декларирование и выпуск", "Декларация готовится по проверенным данным; решение о выпуске принимает таможня."),
             ("landmark", "Банки и расчёты", "Аккредитивы и инкассо по тому же комплекту документов; оплата сверяется с ввозом.")]
AI4 = [("gauge", "Анализ торговли", "Цены, страны, маршруты и отклонения по каждой сделке и по всему импорту России."),
       ("radar", "Профили риска", "ИИ выявляет новые схемы нарушений и предлагает таможне профили риска; применять их решает ФТС."),
       ("message-circle", "Ответы на вопросы", "Участники и инспекторы спрашивают о партии, требованиях и законе и получают ответ со ссылкой на источник."),
       ("database", "Отчёты и панели", "Для таможни, ведомств, Правительства, банков и импортёров, по данным каждой партии.")]


def sol_card(head, rows, bg="#fff", border=CARD_LINE, dot=SEA_SOFT):
    return (f'<div class="card" style="padding:34px 38px;height:560px;background:{bg};border-color:{border}"><div class="h3" style="font-size:27px">{head}</div>'
            + "".join(f'<div style="margin-top:{28 if k == 0 else 24}px">{item(i, h, t, SEA, dot, size=50, hs=21, ls=18)}</div>' for k, (i, h, t) in enumerate(rows)) + '</div>')


slide(f"""
{title("Sila объединяет бизнес и государство в одной цифровой среде")}
<div style="position:absolute;left:120px;top:196px;width:1680px;display:grid;grid-template-columns:1fr 1fr;gap:28px">
{sol_card("Единая среда", PLATFORM4)}
{sol_card("Аналитика на основе искусственного интеллекта", AI4, SEA_SOFT, mix(SEA, .2, SEA_SOFT), "#fff")}
</div>
{band(B + "Решения остаются за людьми:</b> ИИ анализирует и предлагает, а таможня, ведомства и банки решают в своих системах. Каждая проверка опирается на правило и норму права и даёт одинаковый результат для одинаковых документов.", y=790)}
""", src="Платформа Sila в целевом виде, предлагаемом к запуску в России.")

# ================================================================================================= ДЛЯ ГОСУДАРСТВА
divider("Для государства", "Больше доходов бюджета, контроль до прибытия товаров и данные для решений, без расходов бюджета",
        ["Траектория государства и место Sila", "Что получают ФТС, Банк России и разрешительные органы", "Аналитика для решений государства",
         "Доходы, планирование и контроль", "Запуск с 2027 года: опыт Египта и российские прецеденты"])

# ================================================================================================= 6 меры ФТС
P.EVENTS = [("2020 → 2030", "Стратегия развития таможенной службы: все таможенные операции автоматически к 2030 году", "Документы, которым можно доверять: условие автоматического выпуска"),
            ("Июль 2026", "ФНС: импортёр заранее уведомляет о поставке из Беларуси, Казахстана и других стран Евразийского экономического союза и вносит обеспечение по НДС", "Тот же принцип для всего импорта: сначала документы, потом ввоз"),
            ("Октябрь 2026", "Пункты пропуска: предварительную информацию проверяют автоматически, до прибытия машины", "К сведениям перевозчика добавляются документы сделки от её участников"),
            ("Декабрь 2026", "Автоматический выпуск по заявлению до подачи декларации, если нет расхождений и не нужны оригиналы", "Расхождения устранены до прибытия; документы получены от участников сделки и подписаны ими"),
            ("Сегодня", "Поддельные инвойсы, сертификаты и контракты занижают стоимость в десятки раз, по словам главы ФТС", "Каждый документ поступает от участника сделки, который за него отвечает, и сверяется до прибытия товаров")]


def event_rows():
    return say(P.event_rows(), [("<div>When</div>", "<div>Когда</div>"), ("<div>What is happening</div>", "<div>Что делает государство</div>"),
                                ("<div>What Sila builds for it</div>", "<div>Что даёт Sila</div>")])


slide(f"""
{title("Sila продолжает траекторию государства к цифровой таможне")}
{event_rows()}
""", src="Распоряжения Правительства 1388-р (23.05.2020) и 2401-р (07.09.2026); уведомление о поставке: 101-ФЗ и 102-ФЗ от 17.04.2026, ФНС; Приказы ФТС 455 от 27.05.2026 и 640 от 17.07.2026; В. Пикалев, интервью РБК (pravo.ru, 05.08.2025).")

# ================================================================================================= гос 1: что получает государство
GOV_PAIRS = [("ФТС: таможенная стоимость", ("Занижение выявляется после выпуска", "Поддельные инвойсы занижают стоимость в десятки раз; проверка после выпуска находит это через месяцы, когда товар уже продан."),
                                          ("Занижение видно до выпуска", "Инвойс сверен с контрактом, транспортным документом и ценами импорта таких же товаров, пока товар в пути.")),
             ("ФТС: выпуск", ("Автоматически выпускается 28% деклараций", "Документы к декларации подаются копиями от декларанта, и без проверки им нельзя доверять."),
                             ("Проверенные документы для автоматического выпуска", "Документы получены от участников сделки и проверены до прибытия; решение о выпуске остаётся за ФТС.")),
             ("Банк России", ("Аванс уплачен, ввоз не подтверждён", "9,5 млрд ₽ авансов за импорт среди подозрительных переводов за рубеж в 2025 году."),
                             ("Каждая оплата сверена с ввозом", "Банк видит инвойс, транспортный документ и декларацию по оплаченной партии в одном комплекте.")),
             ("Разрешительные органы", ("Контроль начинается в порту", "Разрешительные документы проверяются по прибытии; недостающее запрашивается из-за рубежа, а товар ждёт."),
                                       ("Контроль спланирован до прибытия", "Документы видны, пока товар в пути; досмотр и отбор проб назначаются заранее, решение за ведомством."))]


def gov_pairs(rh=132):
    out = [title("От проверок после выпуска к контролю до прибытия"),
           at(120, 192, 830, f'<span style="font-size:22px;font-weight:600;color:{BAD}">Сегодня</span>'),
           at(1010, 192, 790, f'<span style="font-size:22px;font-weight:600;color:{OK}">С Sila</span>')]
    y0, gap = 244, 16
    for k, (who, (h1, l1), (h2, l2)) in enumerate(GOV_PAIRS):
        y = y0 + k * (rh + gap)
        out.append(at(120, y, 830, f'<div class="card" style="height:{rh}px;padding:0 28px;display:flex;flex-direction:column;justify-content:center">'
                                   f'<div style="font-size:15px;font-weight:600;color:{MUTED}">{who}</div>'
                                   f'<div style="font-size:21px;font-weight:600;color:{NAVY};margin-top:2px">{h1}</div><p style="font-size:17.5px;line-height:1.4;color:{BODY};margin-top:4px">{l1}</p></div>'))
        out.append(at(965, y + rh // 2 - 15, 30, ic("arrow-right", 30, SEA, 2.2)))
        out.append(at(1010, y, 790, f'<div class="card" style="height:{rh}px;padding:0 28px;display:flex;flex-direction:column;justify-content:center;border-color:{mix(OK, .3, "#ffffff")}">'
                                    f'<div style="font-size:21px;font-weight:600;color:{NAVY}">{h2}</div><p style="font-size:17.5px;line-height:1.4;color:{BODY};margin-top:4px">{l2}</p></div>'))
    out.append(band(B + "Бюджет не платит:</b> предварительную проверку оплачивает импортёр. Системы ФТС и ведомств не меняются; все решения остаются за таможней, банками и разрешительными органами.", OK, OK_SOFT, y=y0 + len(GOV_PAIRS) * (rh + gap) + 14))
    return "\n".join(out)


slide(gov_pairs(), src="В. Пикалев (pravo.ru, август 2025 года); итоговый доклад ФТС за 2025 год; Банк России: обзор о выводе средств за рубеж за 2025 год (cbr.ru); Инструкция Банка России 181-И; Таможенный кодекс Евразийского экономического союза.")

# ================================================================================================= гос 2: рабочее место таможни
GOV6 = [("eye", "Импорт до прибытия", "По степени риска, по каждому посту"),
        ("coins", "Стоимость и происхождение", "Сумма платежей под риском по каждой партии"),
        ("flask-conical", "Планирование контроля", "Досмотр и отбор проб назначаются до прибытия"),
        ("file-search", "Проверка любого документа", "По номеру или полученной копии"),
        ("chart-no-axes-column", "Ежемесячная справка", "Для руководителя каждой таможни"),
        ("monitor", "Без доработки систем ФТС", "Решения принимаются в системах ФТС и ведомств")]

slide(f"""
{title("Таможня и ведомства видят каждую партию и её риски заранее")}
{P.screen(120, 190, 975, "screen-customs-desk-ru.jpg", "Таможня: партии по степени риска", "Повторно использованный инвойс, неподтверждённая преференция, расхождение в весе", 2310 / 1274)}
{P.screen(1135, 190, 665, "screen-agency-plan-ru.jpg", "Разрешительный орган: план контроля", "Досмотр в порту назначен, пока товар в пути", 1540 / 1246)}
<div style="position:absolute;left:120px;top:842px;width:1680px;display:grid;grid-template-columns:repeat(3,1fr);column-gap:28px;row-gap:22px">
{"".join(item(i, h, t, size=40, hs=18, ls=16) for i, h, t in GOV6)}
</div>
""", src="Платформа Sila на демонстрационных партиях (15.10.2026), экраны с интерфейсом на русском языке; русская версия входит в план запуска в России; research 18 §3–§9, 06, 20.")

# ================================================================================================= гос 3: платежи под риском
VALUE3 = [("Заниженная стоимость", "Цена в инвойсе сравнивается с ценами импорта таких же товаров; отклонение показывается вместе с суммой платежей под риском."),
          ("Неподтверждённая преференция", "Тарифная преференция без надлежащего сертификата происхождения выявляется до выпуска."),
          ("Повторно использованные документы", "Инвойс или коносамент, уже предъявленные по другой партии, видны сразу.")]
VALUE_GAIN = [("Больше платежей", "Расхождения выявляются до выпуска, а не при контроле после него."),
              ("Меньше споров", "Документ получен от участника сделки, который за него отвечает; запрашивать оригинал через год не нужно."),
              ("Решение за таможней", "Основой стоимости остаётся цена сделки (Таможенный кодекс, ст. 39); отметка лишь указывает инспектору на партию, требующую внимания.")]


def flag_example():
    """an example of a value flag, as the officer's desk shows it: the payments on the declared value and at import prices"""
    bar = lambda label, v, w, color: (f'<div style="margin-top:14px"><div class="row" style="justify-content:space-between;font-size:17px;color:{BODY}">'
                                      f'<span>{label}</span><span style="font-weight:600;color:{NAVY}">{v}</span></div>'
                                      f'<div style="height:12px;border-radius:6px;background:{LINE};margin-top:6px"><div style="height:12px;border-radius:6px;width:{w}%;background:{color}"></div></div></div>')
    chip = lambda t: f'<span style="font-size:15.5px;color:{NAVY};border:1px solid {CARD_LINE};border-radius:8px;padding:6px 12px;background:#fff">{t}</span>'
    return (f'<p style="font-size:16px;color:{MUTED};margin-bottom:10px">Пример: партия на рабочем месте инспектора</p>'
            f'<div class="card" style="padding:28px 30px">'
            f'<div style="font-size:15px;color:{MUTED};font-family:ui-monospace,monospace">SF-26-0412</div>'
            f'<div style="font-size:22px;font-weight:600;color:{NAVY};margin-top:2px">Светодиодные светильники · Китай → порт Санкт-Петербург</div>'
            f'<div style="font-size:16px;color:{MUTED};margin-top:2px">Прибытие через 9 дней</div>'
            f'<div class="row" style="justify-content:space-between;align-items:center;margin-top:18px;padding:14px 16px;border-radius:12px;background:{BAD_SOFT}">'
            f'<span style="font-size:18px;font-weight:600;color:{BAD}">Цена значительно ниже цен импорта</span>'
            f'<span style="font-size:18px;font-weight:600;color:{BAD}">под риском 3,1 млн ₽</span></div>'
            f'<p style="font-size:17.5px;line-height:1.45;color:{BODY};margin-top:14px">Стоимость в инвойсе значительно ниже средней цены импорта таких товаров в Россию.</p>'
            + bar("Пошлина и НДС по заявленной стоимости", "2,5 млн ₽", 45, MUTED) + bar("Пошлина и НДС по ценам импорта", "5,6 млн ₽", 100, BAD)
            + f'<div class="row" style="gap:10px;margin-top:20px;flex-wrap:wrap">{chip("Проверка до прибытия")}{chip("Запрос импортёру")}{chip("Решение инспектора")}</div>'
            f'</div>')


slide(f"""
{title("Недобор платежей выявляется до выпуска товаров")}
{at(120, 200, 820, "".join(f'<div class="card" style="padding:22px 30px;margin-bottom:{0 if k == 2 else 14}px"><div class="h3" style="font-size:24px">{h}</div>'
                          f'<p style="font-size:19px;line-height:1.45;color:{BODY};margin-top:8px">{t}</p></div>' for k, (h, t) in enumerate(VALUE3)))}
{at(1000, 176, 800, flag_example())}
{at(120, 708, 1680, f'<div class="card dark" style="padding:28px 38px;display:grid;grid-template-columns:repeat(3,1fr);gap:44px">' + "".join(
    f'<div><div style="font-size:22px;font-weight:600;color:#fff">{h}</div><p style="font-size:18px;line-height:1.45;color:{PALE};margin-top:6px">{t}</p></div>' for h, t in VALUE_GAIN) + '</div>')}
""", src="Таможенный кодекс Евразийского экономического союза, ст. 38–39 (метод по стоимости сделки) и гл. 50 (контроль после выпуска); НДС 22% с 01.01.2026 (425-ФЗ). Партия на слайде условная, расчёт иллюстративный.")

# ================================================================================================= гос: аналитика
# the analytics the state gets from the data of every deal, each area with the bodies it serves (owner, 11 Nov: not a
# panel of one product's prices; prices, supply chains, links between companies, forecasts, the effect of measures, payments)
ANALYTICS6 = [("coins", "Цены сделок", "Рыночные цены по каждому товару и стране из реальных контрактов; занижение, демпинг и влияние пошлин на цены.", "ФТС, Минпромторг"),
              ("route", "Цепочки поставок", "Страна происхождения, страна отправки и маршрут каждой партии; переотправка через третьи страны и схемы обхода пошлин.", "ФТС, Минэкономразвития"),
              ("network", "Связи участников", "Импортёры, поставщики, перевозчики и банки по всей истории сделок; компании-однодневки и повторяющиеся схемы.", "ФТС, ФНС, Росфинмониторинг"),
              ("calendar-check", "Прогнозы", "Таможенные платежи по партиям в пути на недели вперёд; загрузка портов и пунктов пропуска; поставки критически важных товаров.", "Минфин, Минтранс, Минпромторг"),
              ("gauge", "Моделирование мер", "Как новая пошлина или требование скажется на объёмах, ценах, странах и поступлениях; после введения эффект виден по каждой партии.", "Правительство, Евразийская экономическая комиссия"),
              ("landmark", "Расчёты по импорту", "Валюта и сроки оплаты, авансы без подтверждённого ввоза, доля расчётов в рублях по товарам и странам.", "Банк России")]
HOW3 = [("Данные каждой сделки", "Документы всего импорта поступают от участников сделки до прибытия товаров, сверенными между собой."),
        ("Искусственный интеллект", "Находит закономерности и отклонения, строит прогнозы и сценарии, отвечает на вопросы ведомств со ссылкой на данные."),
        ("Доступ по полномочиям", "Каждое ведомство видит данные в пределах своих полномочий; решения принимает само ведомство.")]


def analytics_card(icon, head, text, who):
    return (f'<div class="card" style="padding:24px 28px;height:252px;display:flex;flex-direction:column">'
            f'<div class="row" style="align-items:center;gap:14px">{bubble(icon, 44)}<div style="font-size:21px;font-weight:600;color:{NAVY}">{head}</div></div>'
            f'<p style="font-size:17.5px;line-height:1.42;color:{BODY};margin-top:12px">{text}</p>'
            f'<p style="font-size:15.5px;line-height:1.35;color:{SEA};font-weight:600;margin-top:auto;padding-top:10px;border-top:1px solid {LINE}">{who}</p></div>')


slide(f"""
{title("Полная картина импорта: от цены сделки до эффекта каждой меры")}
<div style="position:absolute;left:120px;top:196px;width:1680px;display:grid;grid-template-columns:repeat(3,1fr);gap:20px 28px">
{"".join(analytics_card(*a) for a in ANALYTICS6)}
</div>
{at(120, 754, 1680, f'<div class="card dark" style="padding:26px 38px;display:grid;grid-template-columns:repeat(3,1fr);gap:44px">' + "".join(
    f'<div><div style="font-size:21px;font-weight:600;color:#fff">{h}</div><p style="font-size:17.5px;line-height:1.45;color:{PALE};margin-top:6px">{t}</p></div>' for h, t in HOW3) + '</div>')}
""", src="Аналитика Sila по документам каждой импортной партии; адресаты указаны по полномочиям ведомств.")

# ================================================================================================= гос 4: стратегия ФТС
NOW = [("server", "Декларирование сегодня", "Декларации подаются электронно, 86% регистрируются автоматически. Автоматически выпускается 28%: система управления рисками оценивает заявленные сведения, а документы к ним остаются копиями декларанта."),
       ("scale", "Контроль после выпуска", "Стоимость и происхождение проверяются после выпуска: доначисления, запросы оригиналов через год. По делу А78-2989/2024 суды указали: сомнение требует проверки у органа, выдавшего документ."),
       ("hourglass", "Чего не хватает до 100%", "Документов, которым можно доверять: полученных от участников сделки и проверенных до прибытия товаров. Системы для автоматического выпуска у ФТС уже есть.")]
BRINGS = [("users", "Все участники сделки", "Документы от участников сделки в одном комплекте"),
          ("shield-check", "Проверка до прибытия", "Стоимость, происхождение, сверка документов"),
          ("blocks", "Данные для системы управления рисками", "По модели данных Всемирной таможенной организации"),
          ("lock", "Государственный уровень", "Хостинг в России, квалифицированная подпись, аудит, русский язык")]

slide(f"""
{title("Полная автоматизация выпуска требует надёжных данных")}
<div style="position:absolute;left:320px;right:320px;top:208px;height:3px;background:linear-gradient(90deg,{LINE},{SEA})"></div>
{tl_point(320, "2020", "Стратегия утверждена: 50% автоматизированных операций к 2024 году, 100% к 2030 году")}
{tl_point(960, "2025", "Автоматически регистрируется 86% деклараций, выпускается 28%")}
{tl_point(1600, "2030", "Цель: все таможенные операции автоматически", NAVY, True)}
<div style="position:absolute;left:120px;top:392px;width:1680px;display:grid;grid-template-columns:repeat(3,1fr);gap:24px">
{"".join(f'<div class="card" style="padding:28px 30px;height:256px"><div class="row" style="align-items:center;gap:14px">{bubble(i, 46)}<div class="h3" style="font-size:22px">{h}</div></div>'
         f'<p style="font-size:17.5px;line-height:1.45;color:{BODY};margin-top:14px">{t}</p></div>' for i, h, t in NOW)}
</div>
{at(120, 676, 1680, f'<div class="card dark" style="padding:30px 36px"><div style="font-size:23px;font-weight:600;color:#fff">Что Sila даёт автоматическому выпуску</div>'
    '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:28px;margin-top:20px">'
    + "".join(f'<div>{ic(i, 30, PALE)}<div style="font-size:20px;font-weight:600;line-height:1.3;color:#fff;margin-top:14px">{h}</div><p style="font-size:17px;line-height:1.4;color:{PALE};margin-top:6px">{t}</p></div>' for i, h, t in BRINGS)
    + '</div></div>')}
""", src="Распоряжение Правительства 1388-р (23.05.2020), изменения 2401-р (07.09.2026); итоговый доклад ФТС за 2025 год; Приказ ФТС 640 от 17.07.2026; дело А78-2989/2024 (tks.ru, 27.05.2026).")

# ================================================================================================= гос 5: опыт других стран
CASES = [("Египет", "Предварительная проверка документов до отгрузки обязательна для морских перевозок с октября 2021 года", [("16–29 → 3–9 дней", "Срок выпуска, по данным оператора единого окна (WCO News 99)"), ("+13%", "Таможенные доходы, по данным того же оператора"), ("26 ведомств, 30 портов", "Подключены к единому окну, по данным CargoX")]),
         ("Саудовская Аравия", "Единое окно FASAH и программа выпуска за два часа", [("12 дней → около 2 часов", "Срок оформления, 2017–2022 годы, по данным ZATCA"), ("26 ведомств", "Участвуют в программе выпуска за два часа (2023)")]),
         ("Руанда", "Электронное единое окно с 2012 года", [("11 дней → 34 часа", "Срок оформления импорта, 2012–2014 годы (исследование ASYCUDA)"), ("до 1,5 млрд ₽", "Экономия торговых издержек, по оценке TradeMark Africa")])]

def case_card(name, what, nums):
    rows = "".join(f'<div style="padding:16px 0;border-top:1px solid {LINE}"><div class="num" style="font-size:30px;color:{OK}">{a}</div>'
                   f'<p style="font-size:17px;line-height:1.4;color:{BODY};margin-top:6px">{b_}</p></div>' for a, b_ in nums)
    return (f'<div class="card" style="padding:28px 30px;height:570px"><div class="h3" style="font-size:26px">{name}</div>'
            f'<p style="font-size:17.5px;line-height:1.4;color:{MUTED};margin:6px 0 10px">{what}</p>{rows}</div>')


slide(f"""
{title("Опыт других стран: быстрее выпуск, больше таможенных доходов")}
<div style="position:absolute;left:120px;top:196px;width:1680px;display:grid;grid-template-columns:repeat(3,1fr);gap:28px">
{"".join(case_card(n, w, x) for n, w, x in CASES)}
</div>
{band(B + "Во всех трёх странах</b> документы подаются в одно окно для всех ведомств, а решение о выпуске остаётся за таможней.", y=806)}
""", src="Египет: WCO News 99 (2022), CargoX; Саудовская Аравия: ZATCA, WCO News; Руанда: исследование ASYCUDA, TradeMark Africa. Суммы в долларах пересчитаны в рубли по среднему курсу Банка России за 2025 год (83,21 ₽ за доллар).")

# ================================================================================================= гос: что получает государство
VALUE6 = [("coins", "Доходы бюджета", "≈ 59 млрд ₽", "в год даёт каждый процент роста таможенных поступлений при 5,91&nbsp;трлн&nbsp;₽, перечисленных ФТС; схемы с фиктивными инвойсами глава ФТС оценивает в 300&nbsp;млрд&nbsp;₽ за пять лет", "Недобор выявляется до выпуска, с суммой под риском"),
          ("gauge", "Аналитика", "Весь импорт", "цены, страны, маршруты и участники каждой сделки; ИИ находит отклонения и отвечает на вопросы ведомств", "Решения опираются на данные о каждой партии"),
          ("calendar-check", "Планирование", "До прибытия", "платежи по партиям в пути известны заранее; загрузка портов, пунктов пропуска и лабораторий видна заранее", "Поступления в бюджет и ресурсы планируются по фактическим данным"),
          ("shield-check", "Контроль", "28% → 100%", "доля автоматического выпуска сегодня и цель стратегии к 2030 году; ведомства заранее знают, какие проверки нужны партии", "Проверенные данные: то, чего не хватает автоматическому выпуску"),
          ("trending-up", "Торговля", "1% торговли", "теряется за каждый лишний день ожидания отгрузки, по исследованию Всемирного банка; в Египте выпуск сократился с 16–29 до 3–9 дней", "Быстрый выпуск без ослабления контроля"),
          ("landmark", "Валютный контроль", "9,5 млрд ₽", "авансов за импорт среди подозрительных переводов за рубеж в 2025 году, по данным Банка России", "Банк сверяет оплату с ввозом по каждой партии")]


def value_card(icon, area, big, what, sila, h=318):
    return (f'<div class="card" style="padding:26px 30px;height:{h}px;display:flex;flex-direction:column">'
            f'<div class="row" style="align-items:center;gap:14px">{bubble(icon, 44)}<div style="font-size:20px;font-weight:600;color:{NAVY}">{area}</div></div>'
            f'<div class="num" style="font-size:40px;color:{NAVY};margin-top:16px">{big}</div>'
            f'<p style="font-size:17px;line-height:1.4;color:{BODY};margin-top:6px">{what}</p>'
            f'<p style="font-size:17px;line-height:1.4;color:{NAVY};font-weight:500;margin-top:auto;padding-top:12px;border-top:1px solid {LINE}">{sila}</p></div>')


slide(f"""
{title("Государство получает рост доходов, аналитику и управление импортом")}
<div style="position:absolute;left:120px;top:196px;width:1680px;display:grid;grid-template-columns:repeat(3,1fr);gap:22px 28px">
{"".join(value_card(*v) for v in VALUE6)}
</div>
{band(B + "Бюджет не платит:</b> проверку оплачивает импортёр. Все решения остаются за ФТС, Банком России, ведомствами и Правительством.", OK, OK_SOFT, y=880)}
""", src="Таможенные платежи: ФТС, 2025 год; В. Пикалев, интервью РБК (pravo.ru, август 2025 года); итоговый доклад ФТС за 2025 год; Распоряжение Правительства 1388-р; Египет: WCO News 99 (2022); Djankov, Freund, Pham, Trading on Time (Всемирный банк, 2006); Банк России: обзор о выводе средств за рубеж за 2025 год.")

# ================================================================================================= гос 6: обязательная проверка
STEPS3 = [("Решение Правительства", "Предварительная проверка документов обязательна для всего импорта с 2027 года, по уже работающим российским прецедентам; плату вносит импортёр."),
          ("С первого дня", "Документы каждой импортной партии поступают в Sila от участников сделки и проверяются до прибытия товаров; таможня видит результат."),
          ("Приоритет при выпуске", "Партии с проверенным комплектом документов могут выпускаться автоматически, по заявлению до подачи декларации; решение остаётся за таможней.")]
MEASURE = ["Срок от прибытия до выпуска", "Доля автоматического выпуска", "Платежи под риском, выявленные до выпуска", "Запросы документов на одну декларацию"]
PRECEDENT = [("Перевозочные документы", "только электронно, через аккредитованных операторов, с 1 сентября 2026 года (140-ФЗ)"),
             ("Уведомление о поставке", "в ФНС до ввоза товара из Беларуси, Казахстана и других стран Евразийского экономического союза, с обеспечением по НДС (101-ФЗ)"),
             ("Маркировка", "оператор по соглашению с государством, плата 50 копеек за код")]


def steps_strip(y=200, h=220, gap=44):
    bw = (1680 - gap * (len(STEPS3) - 1)) / len(STEPS3)
    out = []
    for i, (head, line) in enumerate(STEPS3):
        bx = 120 + i * (bw + gap)
        out.append(at(round(bx), y, round(bw), f'<div class="card{" dark" if i == 2 else ""}" style="height:{h}px;padding:30px 32px;display:flex;flex-direction:column">'
                                               f'<div style="font-size:24px;font-weight:600;color:{"#fff" if i == 2 else NAVY}">{head}</div>'
                                               f'<p style="font-size:19px;line-height:1.5;color:{PALE if i == 2 else BODY};margin-top:8px">{line}</p></div>'))
        if i < len(STEPS3) - 1:
            out.append(at(round(bx + bw + 8), y + h // 2 - 14, 28, ic("arrow-right", 28, SEA, 2.2)))
    return "".join(out)


slide(f"""
{title("Запуск: единый порядок для всего импорта с 2027 года")}
{steps_strip()}
{at(120, 476, 820, f'<div class="card" style="padding:32px 36px;height:330px"><div class="h3" style="font-size:24px">Что ФТС измеряет с первого года</div>'
    + "".join(f'<p style="font-size:21px;line-height:1.4;color:{NAVY};margin-top:18px">{t}</p>' for t in MEASURE) + '</div>')}
{at(980, 476, 820, f'<div class="card dark" style="padding:32px 36px;height:330px;display:flex;flex-direction:column"><div style="font-size:24px;font-weight:600;color:#fff">Обязательные порядки в России уже работают</div>'
    + "".join(f'<p style="font-size:19px;line-height:1.45;color:{PALE};margin-top:16px"><b style="font-weight:600;color:#fff">{h}:</b> {t}</p>' for h, t in PRECEDENT)
    + '</div>')}
{band(B + "Системы ФТС и ведомств не меняются.</b> Египет ввёл такой порядок за полгода: с апреля 2021 года по желанию, с октября обязательно.", y=846)}
""", src="140-ФЗ от 07.06.2025; уведомление о поставке: 101-ФЗ от 17.04.2026, ФНС; маркировка: Постановление Правительства 577 от 08.05.2019; Приказ ФТС 640 от 17.07.2026; Египет: закон о таможне 207/2020, CargoX ACI.")

# ================================================================================================= ДЛЯ БИЗНЕСА
divider("Для бизнеса", "Быстрый выпуск, меньше затрат и документы, которым доверяют таможня и банки",
        ["Что получает бизнес", "Одна среда для всех участников сделки", "Ошибки выявляются до прибытия товаров", "Записи, которым доверяют", "Недели в пути становятся рабочим временем"])

# ================================================================================================= что получает бизнес
BIZ6 = [("timer", "Быстрый выпуск", "16–29 → 3–9 дней", "срок выпуска в Египте после перехода на подачу документов до отгрузки; декларация готова к прибытию товаров", "Меньше хранения и простоя в порту"),
        ("banknote", "Затраты на оформление", "12 000 ₽", "за декларацию, по нижней границе рынка (12–26 тыс. ₽); данные уже проверены, ничего не переносится вручную", "Ниже затраты на каждую партию"),
        ("shield-check", "Меньше доначислений", "35,2 млрд ₽", "доначислено бизнесу по итогам таможенных проверок за первое полугодие 2026 года; в Sila расхождения исправляются до выпуска", "Меньше споров и штрафов после выпуска"),
        ("gauge", "Аналитика до сделки", "До отгрузки", "требования к товару, цены импорта таких же товаров и проверка поставщика по реестрам и санкционным спискам; ИИ отвечает на вопросы", "Поставщик и цена выбираются по данным"),
        ("landmark", "Банки и расчёты", "Один комплект", "банк работает с теми же проверенными документами по аккредитиву и инкассо; ничего не пересылается заново", "Быстрее расчёты по сделке"),
        ("users", "Законное оформление", "≈ 20%", "импортных деклараций, по оценке участников рынка, подаётся через «серых» брокеров, а отвечает за них импортёр", "В Sila декларирует таможенный представитель из реестра ФТС")]

slide(f"""
{title("Бизнес получает быстрый выпуск, меньше затрат и предсказуемость")}
<div style="position:absolute;left:120px;top:196px;width:1680px;display:grid;grid-template-columns:repeat(3,1fr);gap:22px 28px">
{"".join(value_card(*v) for v in BIZ6)}
</div>
{band(B + "Платит импортёр:</b> 3 000 ₽ за проверку партии и 12 000 ₽ за декларацию, если он поручает её Sila.", OK, OK_SOFT, y=880)}
""", src="Египет: WCO News 99 (2022); прайсы представителей: selsup.ru (август 2026 года); доначисления: ФТС («Ведомости», tks.ru, 19.08.2026); «серые» брокеры: tks.ru (05.08.2026).")

# ================================================================================================= экосистема
P.SENDS = [("package", "Иностранный поставщик", "Инвойс, упаковочный лист и сертификаты, полученные в своей стране"),
           ("ship", "Перевозчик или экспедитор", "Коносамент, авианакладная или CMR; распоряжение о выдаче груза"),
           ("landmark", "Банк", "Аккредитив; по инкассо предъявляет документы импортёру"),
           ("building-complex", "Импортёр", "Заказ, коды ТН ВЭД, полученные им разрешения, поручение представителю")]
P.USES = [("file-check", "Таможенный представитель", "Готовит декларацию по проверенным документам до прибытия"),
          ("shield-check", "Таможня", "Видит партию и признаки риска до прибытия; решает в своей системе"),
          ("flask-conical", "Разрешительные органы", "Видят документы по подконтрольным товарам; планируют контроль заранее"),
          ("landmark", "Банк", "Проверяет документы по аккредитиву или инкассо; решение за банком"),
          ("building-complex", "Импортёр", "Видит, где каждый документ партии и чего не хватает")]
SYNERGY = [("file-check", "Один комплект на партию", "Декларация, банковская проверка и таможенный контроль опираются на одни и те же сведения."),
           ("globe", "Любой транспорт и страна", "Морем, авиа, автомобилем и по железной дороге, из любой страны."),
           ("banknote", "Любые условия расчётов", "Предоплата, отсрочка, инкассо, аккредитив; банк подключается, когда участвует в сделке.")]

slide(f"""
{title("Все участники сделки работают в одной среде")}
{say(P.ecosystem(), [(">Sent once, by its source<", ">Отправляет тот, кто отвечает за документ по сделке<"), (">Used by every party that needs it<", ">Используют все, кому он нужен<"),
                    (">One file<", ">Одна партия<"), (">Per shipment, checked as each document comes in; each party sees what its role needs<", ">Каждый документ проверяется при поступлении; участник видит то, что относится к его роли<")])}
<div style="position:absolute;left:120px;top:832px;width:1680px;display:grid;grid-template-columns:repeat(3,1fr);gap:28px">
{"".join(f'<div class="card" style="padding:22px 26px;background:{SEA_SOFT};border-color:{mix(SEA, .2, SEA_SOFT)}">{item(i, h, t, SEA, "#fff", 44, 20, 17)}</div>' for i, h, t in SYNERGY)}
</div>
""", src="Платформа Sila в эксплуатации, октябрь 2026 года: сквозные сделки морем (аккредитив и инкассо), авиа и автотранспортом; запросы документов по ссылке, доступ по согласию, данные для декларации и комплект для банка.")

# ================================================================================================= проверки
CHECK3 = [("copy", "Сверка документов между собой", ["Вес, число мест и стоимость в инвойсе, упаковочном листе и транспортном документе",
                                                    "Стороны, порты и даты во всех документах партии", "Сумма, сроки и комплект документов по условиям аккредитива"]),
          ("book-open", "Требования к товару", ["Код ТН ВЭД, ставки, запреты и разрешительные документы по каждой позиции",
                                                "Страна происхождения и право на тарифную преференцию", "Цена в сравнении с ценами импорта таких же товаров"]),
          ("search", "Подлинность", ["Инвойс или коносамент, уже предъявленные по другой партии", "Экспортная декларация страны отправления в сравнении с инвойсом",
                                     "Участники сделки по санкционным спискам"])]

slide(f"""
{title("Ошибки и нарушения выявляются до прибытия товаров")}
<div style="position:absolute;left:120px;top:196px;width:1680px;display:grid;grid-template-columns:repeat(3,1fr);gap:28px">
{"".join(f'<div class="card" style="padding:34px 34px 30px"><div class="row" style="align-items:center;gap:16px">{bubble(i, 56)}<div class="h3" style="font-size:24px">{h}</div></div>'
         + "".join(tick(t, OK, 20, BODY, 22) for t in lines) + '</div>' for i, h, lines in CHECK3)}
</div>
{at(120, 640, 1680, '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:28px">' + "".join(
    f'<div style="padding:0 6px">{item(i, h, t, size=52, hs=21, ls=18)}</div>' for i, h, t in [
        ("scan-search", "Искусственный интеллект анализирует документы", "Переносит их в данные и находит то, что не сходится; сомнительное подтверждает отправитель."),
        ("scale", "Правила написаны по нормам права", "Одинаковые документы дают одинаковый результат; таможня видит результат и норму."),
        ("refresh-cw", "Правила обновляются", "Изменения законодательства отслеживаются каждую неделю и становятся новой версией правила.")]) + '</div>')}
{at(120, 800, 1680, f'<div class="card" style="padding:28px 34px;display:flex;align-items:center;gap:20px;background:{SEA_SOFT};border-color:{mix(SEA, .2, SEA_SOFT)}">{ic("circle-check", 30, OK)}'
    f'<p style="font-size:21px;color:{NAVY}">Отправитель сразу видит расхождение и присылает исправленный документ до прибытия товаров; получатели прежней версии видят, что изменилось.</p></div>')}
""", src="research 15 (проверки по тарифу), 18 §7–9 (стоимость, происхождение, экспортная декларация), 25 (нормативная база); ядро правил платформы.")

# ================================================================================================= доказательность
P.CHAIN = [("file-plus", "Поступление", "От отправителя документа"), ("hash", "Отпечаток файла", "При загрузке"),
           ("file-pen-line", "Подпись", "Каждое значимое действие"), ("link", "Журнал", "События по порядку"),
           ("blocks", "Блокчейн", "Записи фиксируются пакетами"), ("badge-check", "Проверка", "Любым лицом, по номеру или копии")]
PROOF = [("shield-check", "Таможне", "По номеру документа или полученной копии видно, кто его направил и менялся ли он с тех пор."),
         ("gavel", "Банкам и суду", "Запись показывает, кто, что и когда подписал; квалифицированная электронная подпись там, где её требует закон (63-ФЗ)."),
         ("user-check", "Всем участникам", "Контрагенты проверяются по санкционным спискам при каждом их обновлении; импортёр проверяется до начала работы.")]

slide(f"""
{title("Записям Sila доверяют таможня, банки и суд")}
{P.chain_strip()}
<div style="position:absolute;left:120px;top:500px;width:1680px;display:grid;grid-template-columns:repeat(3,1fr);gap:28px">
{"".join(f'<div class="card" style="padding:36px 36px;height:290px;display:flex;flex-direction:column">{bubble(i, 60)}<div class="h3" style="font-size:25px;margin-top:22px">{h}</div><p class="line" style="font-size:19px;margin-top:10px">{t}</p></div>' for i, h, t in PROOF)}
</div>
{at(120, 850, 1680, f'<p style="font-size:21px;line-height:1.5;color:{BODY}">Изменить или удалить запись незаметно нельзя: каждая запись связана с предыдущими, а фиксация в публичном блокчейне защищает и от действий самой Sila. Доказательства сохраняются независимо от любой системы.</p>')}
""", src="Платформа Sila: журнал событий, пакеты Меркла и их фиксация, открытая проверка, подписи и ежедневная санкционная проверка (docs/build/STATUS.md; ADR 0009, 0011, 0013); 63-ФЗ «Об электронной подписи».")

# ================================================================================================= пока груз в пути
WITH_BEFORE = [("list-checks", "Требования видны при открытии партии", "Запреты, ограничения и нужные разрешения по каждому коду ТН ВЭД известны до отгрузки."),
               ("send", "Документы от каждого участника", "Поставщик, перевозчик и банк отправляют свои документы в партию; каждый проверяется при поступлении."),
               ("undo-2", "Ошибки исправляет отправитель", "Он сразу видит расхождение и присылает исправленный документ.")]
WITH_AT_SEA = [("shield-check", "Таможня видит партию", "Документы, проверки и признаки риска; решения в своей системе."),
               ("flask-conical", "Ведомства планируют контроль", "Досмотр или отбор проб назначаются, пока товар в пути."),
               ("landmark", "Банк работает с тем же комплектом", "Проверка документов по аккредитиву, предъявление по инкассо."),
               ("file-search", "Недостающее запрашивается заранее", "Сертификат, которого нет в партии, поставщик присылает до прибытия груза.")]
WITH_ARRIVAL = [("file-text", "Декларация готова", "Представитель готовит её по проверенным документам, без ручного ввода, и подаёт по прибытии."),
                ("badge-check", "Решение за таможней", "Документы проверены заранее; решение о выпуске таможня принимает в своей системе.")]

slide(f"""
{title("С Sila недели в пути становятся рабочим временем")}
{journey_axis(sea_label="Пока груз в пути, все уже работают", sea_color=SEA)}
{journey_col(P.JX[0], P.JX[1] - 20, "До отгрузки", WITH_BEFORE, OK, OK_SOFT)}
{journey_col(P.JX[1] + 20, P.JX[2] - 20, "В пути", WITH_AT_SEA, SEA, "#ffffff", style=f"background:{SEA_SOFT};border:2px solid {mix(SEA, .45, SEA_SOFT)}")}
{journey_col(P.JX[2] + 20, P.JX[3], "По прибытии", WITH_ARRIVAL, OK, OK_SOFT)}
{journey_band("globe", "В Египте партия, документы которой поданы до отгрузки, может пройти по «зелёной линии» с немедленным выпуском. Срок выпуска сократился с 16–29 до 3–9 дней, сообщил оператор национального единого окна в WCO News.", OK, OK_SOFT)}
""", src="Платформа Sila: партия, проверки, рабочие места таможни, разрешительных органов и банков; Египет: справочный центр CargoX ACI (note 04); WCO News 99 (2022).")

# ================================================================================================= БИЗНЕС-МОДЕЛЬ
divider("Бизнес-модель", "Две платы, обе вносит импортёр: за предварительную проверку документов и за декларирование",
        ["Египет: прецедент обязательного порядка", "Конкуренты и смежные системы", "Источники выручки, цены и прогноз"])

# ================================================================================================= Египет: прецедент
EG_RU = [("Египет, морские перевозки: оплачиваемых партий в год", 425, "≈ 425 тыс.", NAVY, FAINT),
         ("Россия, все виды транспорта: импортных деклараций в год", 2400, "≈ 2,4 млн", SEA, SEA)]
eg_bars = "".join(f'<div style="margin-top:{24 if k else 30}px"><div style="font-size:19px;color:{BODY}">{lab}</div><div class="row" style="align-items:center;gap:18px;margin-top:8px">'
                  f'<div style="width:{v / 2400 * 560:.0f}px;height:46px;border-radius:10px;background:{c}"></div><span style="font-size:24px;font-weight:600;color:{tc}">{t}</span></div></div>'
                  for k, (lab, v, t, tc, c) in enumerate(EG_RU))
EG_WORKED = ["Закон обязал проводить документы каждой партии через утверждённый канал до отгрузки: их проверяют, пока груз ещё не погружен.",
             "Оператор канала получает плату с каждой партии; бюджет не платит. В Египте её вносит иностранный экспортёр; в России её будет вносить импортёр, в рублях.",
             "Канал подключён к национальному единому окну NAFEZA: таможня видит партию до отгрузки."]

slide(f"""
{title("Египет показывает, чего стоит обязательный порядок")}
<div style="position:absolute;left:120px;top:196px;width:1680px;display:grid;grid-template-columns:repeat(4,1fr);gap:24px">
 {stat("Окт. 2021", "Проверка до отгрузки обязательна", "Морем; авиа с 1 января 2026 года", 48)}
 {stat("≈ 425 тыс.", "Оплачиваемых морских партий в год", "Оценка по отчётности CargoX", 48)}
 {stat("2 600–2 900 ₽", "Доля CargoX с каждой партии", "Из 13 300–14 600 ₽, уплачиваемых за партию", 48)}
 {stat("16–29 → 3–9", "Дней до выпуска", "WCO News; таможенные доходы +13%", 48)}
</div>
{at(120, 470, 980, f'<div class="card" style="padding:30px 38px;height:470px;display:flex;flex-direction:column"><div class="h3" style="font-size:25px">Египет и Россия: масштаб</div>{eg_bars}'
    f'<p style="font-size:18px;line-height:1.45;color:{NAVY};margin-top:auto;padding-top:16px;border-top:1px solid {LINE}">Импортных деклараций в России в 5,6 раза больше, чем оплачиваемых морских партий в Египте. Ставка Sila, 3 000 ₽ за партию, сопоставима с долей CargoX с одной партии.</p></div>')}
{at(1140, 470, 660, f'<div class="card dark" style="padding:34px 38px;height:470px;display:flex;flex-direction:column"><div style="font-size:25px;font-weight:600;color:#fff">Что сработало в Египте</div>'
    + "".join(f'<p style="font-size:19px;line-height:1.45;color:#dbe7f6;margin-top:{20 if k == 0 else 14}px">{t}</p>' for k, t in enumerate(EG_WORKED))
    + f'<p style="font-size:19px;line-height:1.45;color:#fff;font-weight:500;margin-top:auto;padding-top:20px;border-top:1px solid {RULE_DARK}">В России такой порядок может быть введён решением Правительства, по уже работающим прецедентам: 140-ФЗ, уведомление о поставке, маркировка.</p></div>')}
""", src="CargoX ACI, прайс и справочный центр (note 04 §4); WCO News 99 (2022); импортные декларации России: оценка по итоговому докладу ФТС за 2025 год; прецеденты: 140-ФЗ, 101-ФЗ, Постановление Правительства 577. Суммы в долларах пересчитаны в рубли по среднему курсу Банка России за 2025 год (83,21 ₽ за доллар).")

# ================================================================================================= конкуренты
# one idea (owner, 10 Nov: the slide was weak): no one in Russia today delivers the transaction's documents to customs from
# the parties to it, before the goods arrive; each system covers a part, and Sila works alongside them
COMP = [("ФТС и ФНС", "Получают сведения о грузе от перевозчика и уведомление о поставке от импортёра",
         "Не получают документы сделки до прибытия товаров: инвойс, сертификаты, транспортный документ"),
        ("Программы для декларантов", "Альта-Софт, Контур.Декларант: декларацию заполняют по копиям документов, полученным от клиента",
         "Не проверяют документы у их источника"),
        ("Операторы ЭДО", "Контур, СБИС, Такском: юридически значимый документооборот между российскими организациями",
         "Не охватывают иностранных поставщиков и таможенный контроль"),
        ("Таможенные представители", "Около 1 400 в реестре ФТС; 12–26 тыс. ₽ за декларацию по открытым прайсам",
         "Не имеют проверенных данных до прибытия товаров"),
        ("CargoX", "Обязательный канал предварительной подачи документов в Египте с 2021 года",
         "Не работает в России")]


def comp_table(x=120, y=196, w=1680):
    grid = "display:grid;grid-template-columns:330px 1fr 520px;gap:40px;align-items:center"
    head = (f'<div style="{grid};padding:16px 32px 14px;font-size:16.5px;font-weight:600;color:{MUTED};background:{SEA_SOFT}">'
            '<div>Участник рынка</div><div>Чем занимается</div><div>Ограничение</div></div>')
    rows = "".join(f'<div style="{grid};padding:17px 32px;border-top:1px solid {LINE}">'
                   f'<div style="font-size:20px;font-weight:600;color:{NAVY}">{who}</div>'
                   f'<p style="font-size:18px;line-height:1.4;color:{BODY}">{has}</p>'
                   f'<p style="font-size:18px;line-height:1.4;color:{NAVY};font-weight:500">{lacks}</p></div>'
                   for who, has, lacks in COMP)
    return at(x, y, w, f'<div class="card" style="padding:0;overflow:hidden">{head}{rows}</div>')


slide(f"""
{title("Ни одна система не объединяет участников сделки и государство")}
{comp_table()}
{at(120, 752, 1680, f'<div class="card dark" style="padding:28px 36px;display:grid;grid-template-columns:330px 1fr;gap:40px;align-items:center">'
    f'<div style="font-size:24px;font-weight:600;color:#fff">Позиция Sila</div>'
    f'<p style="font-size:19.5px;line-height:1.5;color:{PALE}">В Sila документы партии поступают от поставщика, перевозчика и банка и проверяются до прибытия товаров; таможня видит результат, декларация готовится по проверенным данным. Sila не заменяет системы ФТС, программы для декларантов и ЭДО: она передаёт им проверенные документы и данные.</p></div>')}
""", src="Приказ ФТС 455 от 27.05.2026; уведомление о поставке: ФНС, 101-ФЗ; Альта-Софт и СКБ Контур (сайты компаний); реестр таможенных представителей: alta.ru (02.10.2026); прайсы: selsup.ru (август 2026 года); CargoX (research 09 §8.3); research/notes/15 §9.")

# ================================================================================================= источники выручки
# the forecast's own numbers (research/models/russia-financials/plan.py): the share of imports and the revenue it brings
STREAMS = [("Предварительная проверка", "Импортёр, за каждую импортную партию", "3 000 ₽ за партию", "100% импорта с 2027 года: обязательна", (7.2, 7.2, 7.2)),
           ("Декларирование", "Импортёр, если поручает декларацию Sila", "12 000 ₽ за декларацию", "4% в 2027 году, 16% в 2030, 31% в 2035", (1.2, 4.6, 8.9))]
SHOW = ("2027", "2030", "2035")


def stream_rows(x0=120, y0=200):
    grid = "display:grid;grid-template-columns:470px 290px 400px 1fr;gap:34px;align-items:center"
    yrs = lambda vals, strong=False: '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;text-align:center">' + "".join(
        f'<div style="font-size:{24 if strong else 22}px;font-weight:600;color:{NAVY if strong else SEA}">{f"{v:.1f}".replace(".", ",") if v else "0"}</div>' for v in vals) + '</div>'
    head = (f'<div style="{grid};font-size:17px;font-weight:600;color:{MUTED};padding-bottom:12px;border-bottom:2px solid {LINE}">'
            '<div>Источник и кто платит</div><div>Цена</div><div>Доля импортных деклараций</div>'
            '<div><div style="text-align:center">Выручка Sila, млрд ₽</div><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;text-align:center;margin-top:4px">'
            + "".join(f'<div>{y}</div>' for y in SHOW) + '</div></div></div>')
    rows = "".join(f'<div style="{grid};height:118px;border-bottom:1px solid {LINE}">'
                   f'<div><div style="font-size:23px;font-weight:600;color:{NAVY}">{name}</div><p style="font-size:18px;color:{BODY};margin-top:4px">{who}</p></div>'
                   f'<div style="font-size:21px;font-weight:600;color:{NAVY}">{price}</div>'
                   f'<p style="font-size:19px;line-height:1.4;color:{BODY}">{share}</p>{yrs(vals)}</div>' for name, who, price, share, vals in STREAMS)
    total = (f'<div style="{grid};height:74px"><div style="font-size:21px;font-weight:600;color:{NAVY}">Итого</div><div></div><div></div>'
             + yrs([round(sum(v[i] for *_, v in STREAMS), 1) for i in range(3)], True) + '</div>')
    return at(x0, y0, 1680, head + rows + total)


slide(f"""
{title("Стабильная плата за проверку и растущая выручка от деклараций")}
{stream_rows()}
{at(120, 600, 1680, f'<div style="border-radius:14px;background:#fff;border:1px solid {CARD_LINE};display:flex;align-items:center;gap:16px;padding:18px 26px">'
    f'{ic("chart-no-axes-column", 26, SEA)}<span style="font-size:19px;line-height:1.45;color:{NAVY}"><b style="font-weight:600">Что растёт.</b> За проверку платит каждая импортная партия с первого года: 2,4 млн × 3 000 ₽ = 7,2 млрд ₽ в год, без роста. Растёт только доля деклараций, которые подаёт Sila: 4% в 2027 году, 31% в 2035 году, по нижней цене рынка. Весь рынок декларирования: 2,4 млн × 12–26 тыс. ₽ = 29–62 млрд ₽ в год.</span></div>')}
{at(120, 740, 1680, f'<div class="card" style="padding:22px 30px;display:flex;align-items:center;gap:22px;background:{SEA_SOFT};border-color:{mix(SEA, .2, SEA_SOFT)}">{bubble("ban", 50, SEA, "#fff")}'
    f'<div><div style="font-size:21px;font-weight:600;color:{NAVY}">Что Sila не взимает</div><p style="font-size:18px;line-height:1.45;color:{BODY};margin-top:4px">Хранение, портовые и терминальные сборы, демередж и таможенные платежи остаются за складами, терминалами, линиями и государством. Sila работает с их документами, но этих платежей не взимает.</p></div></div>')}
""", src="Модель: research/models/russia-financials/plan.py; импортные декларации: ≈ 2,4 млн в год (оценка по докладу ФТС за 2025 год); прайсы представителей 12–26 тыс. ₽ (selsup.ru, август 2026 года).")

# ================================================================================================= цены
PRICE3 = [("С 2027 года", "Предварительная проверка", ["3 000 ₽ за каждую импортную партию", "Обязательна для всего импорта; ставка согласуется с государством, одна для всех партий"],
           "Кто платит", ["Импортёр, в рублях", "В Египте платит экспортёр; 3 000 ₽ равны доле CargoX с одной партии"]),
          ("С 2027 года", "Декларирование", ["12 000 ₽ за декларацию", "Нижняя граница открытых прайсов представителей: 12–26 тыс. ₽"],
           "Кто платит", ["Импортёр, если поручает декларацию Sila", "Данные уже проверены: без ручного переноса со сканов"]),
          ("За эту плату", "Что получает импортёр", ["Меньше запросов документов от таможни", "Меньше доначислений после выпуска"],
           "Кроме того", ["Расхождения исправляются до прибытия товаров", "Декларация готова к прибытию груза"])]

def price_cards(x0=120, y0=230, h=540, gap=32):
    w = (1680 - gap * 2) / 3
    out = []
    for i, (when, name, lines, ref, refs) in enumerate(PRICE3):
        last = i == 2
        fg, sub, rule, lab = ("#fff", "#dbe7f6", RULE_DARK, PALE) if last else (NAVY, BODY, LINE, MUTED)
        out.append(at(round(x0 + i * (w + gap)), y0, round(w),
                      f'<div class="card{" dark" if last else ""}" style="height:{h}px;padding:32px 32px;display:flex;flex-direction:column">'
                      f'<div style="font-size:18px;font-weight:600;color:{PALE if last else SEA}">{when}</div>'
                      f'<div style="font-size:30px;font-weight:600;color:{fg};margin-top:8px">{name}</div>'
                      + "".join(tick(t, PALE if last else OK, 20, sub, 18) for t in lines)
                      + f'<div style="margin-top:auto;padding-top:20px;border-top:1px solid {rule}"><div style="font-size:17px;font-weight:600;color:{lab}">{ref}</div>'
                      + "".join(f'<p style="font-size:19px;line-height:1.4;color:{fg};margin-top:8px">{r}</p>' for r in refs) + '</div></div>'))
    return "".join(out)


slide(f"""
{title("Импортёр платит за проверку и декларацию, бюджет не платит")}
{price_cards()}
""", src="Египет: CargoX, прайс и справочный центр (note 04 §4); прайсы представителей: selsup.ru (август 2026 года).")

# ================================================================================================= прогноз выручки
# research/models/russia-financials/plan.py prints these (RUB bn, 2026 prices, revenue only): volume x share x price
YEARS = list(range(2027, 2036))
DECLS = 2.4  # млн импортных деклараций в год
FILED = [1.0] * 9
DECLARED = [.04, .08, .12, .16, .22, .25, .27, .29, .31]
FILING_R = [DECLS * s * 3000 / 1000 for s in FILED]        # млрд ₽
DECL_R = [DECLS * s * 12000 / 1000 for s in DECLARED]
TOTAL_R = [a + b_ for a, b_ in zip(FILING_R, DECL_R)]
assert abs(TOTAL_R[3] - 11.808) < 1e-6 and abs(TOTAL_R[-1] - 16.128) < 1e-6 and abs(sum(TOTAL_R) - 114.912) < 1e-6
f1 = lambda v, d=1: f"{v:.{d}f}".replace(".", ",")
pc = lambda v: f"{v * 100:g}%".replace(".", ",")


def formula(head, terms, note):
    """one stream's calculation: its terms with × between them, then the shares it uses"""
    cells = "".join((f'<span style="font-size:22px;color:{SEA};font-weight:600;padding:0 10px">×</span>' if k else "")
                    + f'<span style="display:inline-block;background:#fff;border:1px solid {CARD_LINE};border-radius:10px;padding:8px 14px"><b style="font-size:20px;color:{NAVY};font-weight:600">{a}</b>'
                      f'<span style="display:block;font-size:14.5px;color:{MUTED};margin-top:2px">{b_}</span></span>' for k, (a, b_) in enumerate(terms))
    return (f'<div class="card" style="padding:22px 26px;height:206px;display:flex;flex-direction:column;background:{SEA_SOFT};border-color:{mix(SEA, .2, SEA_SOFT)}">'
            f'<div style="font-size:21px;font-weight:600;color:{NAVY}">{head}</div><div class="row" style="align-items:center;flex-wrap:wrap;margin-top:12px">{cells}</div>'
            f'<p style="font-size:16.5px;line-height:1.4;color:{BODY};margin-top:auto">{note}</p></div>')


def plan_table(x=120, y=430, lab=330, bh=150):
    cw = (1680 - lab) / len(YEARS)
    grid = f"display:grid;grid-template-columns:{lab}px repeat({len(YEARS)},{cw:.1f}px);align-items:center"
    row = lambda name, cells, strong=False, top=True: (
        f'<div style="{grid};height:46px;border-top:{2 if strong else 1}px solid {LINE if not strong else NAVY}">'
        f'<div style="font-size:{18 if strong else 17}px;font-weight:{600 if strong else 500};color:{NAVY}">{name}</div>'
        + "".join(f'<div style="text-align:center;font-size:{19 if strong else 17.5}px;font-weight:{600 if strong else 400};color:{NAVY if strong else BODY}">{c}</div>' for c in cells) + '</div>')
    vmax = max(TOTAL_R)
    bars = (f'<div style="{grid};align-items:end;height:{bh + 40}px">'
            f'<div style="font-size:16px;color:{MUTED};align-self:end;padding-bottom:6px">Выручка, млрд ₽ в год</div>'
            + "".join(f'<div style="display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%">'
                      f'<div style="width:46px;display:flex;flex-direction:column-reverse">'
                      f'<div style="height:{a / vmax * bh:.0f}px;background:#5481c2"></div><div style="height:{b_ / vmax * bh:.0f}px;background:{SEA};border-radius:4px 4px 0 0"></div></div></div>'
                      for a, b_ in zip(FILING_R, DECL_R)) + '</div>')
    head = f'<div style="{grid};height:34px"><div></div>' + "".join(f'<div style="text-align:center;font-size:17px;font-weight:600;color:{MUTED}">{yr}</div>' for yr in YEARS) + '</div>'
    swatch = lambda c: f'<span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:{c};margin-right:8px;vertical-align:-1px"></span>'
    body = (bars + head
            + row("Проверено в Sila", [pc(s) for s in FILED])
            + row(swatch("#5481c2") + "Плата за проверку", [f1(v) for v in FILING_R])
            + row("Задекларировано Sila", [pc(s) for s in DECLARED])
            + row(swatch(SEA) + "Декларирование", [f1(v) if v else "0" for v in DECL_R])
            + row("Итого, млрд ₽", [f1(v) for v in TOTAL_R], strong=True))
    return at(x, y, 1680, body)


slide(f"""
{title("Прогноз выручки: 11,8 млрд ₽ в 2030 году, 16,1 млрд ₽ в 2035 году")}
<div style="position:absolute;left:120px;top:196px;width:1680px;display:grid;grid-template-columns:1fr 1fr;gap:28px">
{formula("Предварительная проверка", [("2,4 млн", "импортных деклараций в год"), ("100%", "обязательна для всего импорта"), ("3 000 ₽", "за партию")],
         "7,2 млрд ₽ в год с 2027 года: проверка обязательна с первого года, эта часть выручки не растёт.")}
{formula("Декларирование", [("2,4 млн", "импортных деклараций в год"), ("доля", "задекларированных Sila"), ("12 000 ₽", "за декларацию")],
         "Единственная растущая часть: 4% деклараций в 2027 году, 16% в 2030 году, 31% в 2035 году, по нижней цене рынка.")}
</div>
{plan_table()}
{at(120, 942, 1680, f'<p style="font-size:16px;line-height:1.5;color:{BODY}">Выручка до расходов, в ценах 2026 года, при объёме импорта на уровне 2025 года; за 2027–2035 годы {f1(sum(TOTAL_R))} млрд ₽. Не включены доходы от банков и от импорта других стран.</p>')}
""", src="Модель: research/models/russia-financials/plan.py; объёмы и цены: research/notes/15_ext_russia_market.md.")

# ================================================================================================= render
EMPH = f".emph{{background:{SEA_SOFT};border-color:{mix(SEA, .22, SEA_SOFT)}}}"


def light(body):
    """no white or pale type on dark anywhere (white type is unreadable): the dark boxes
    become light emphasised ones with dark type"""
    body = body.replace('class="card dark"', 'class="card emph"')
    body = re.sub(r'color:#fff(?![0-9a-fA-F])', f'color:{NAVY}', body)
    body = re.sub(f'stroke="{PALE}" stroke-width="(1.75|2.2)"', lambda m: f'stroke="{SEA}" stroke-width="{m.group(1)}"', body)
    for a, b_ in ((f"color:{PALE}", f"color:{BODY}"), ("color:#dbe7f6", f"color:{BODY}"), (RULE_DARK, LINE)):
        body = body.replace(a, b_)
    assert not re.search(r'class="[^"]*\bdark\b', body) and f"color:{PALE}" not in body and "color:#fff;" not in body, "white type left"
    return body


def html(title="Бизнес-план Sila для России"):
    out = []
    for i, (body, src, hero) in enumerate(SLIDES, 1):
        back = (f'<div class="hero" style="background:linear-gradient(135deg, #ffffff 0%, {SEA_SOFT} 100%)"></div>' if hero == "light"
                else f'<img class="hero" src="{IMG}/{hero}" alt="">' if hero else "")
        foot = "" if hero else f'<div class="foot"><span>{"Источник: " + src if src else ""}</span><span style="flex:none">{i}</span></div>'
        out.append(f'<section class="slide">{back}{light(body)}{foot}</section>')
    return (f'<!doctype html><html lang="ru"><head><meta charset="utf-8"><title>{title}</title>'
            f"<style>{CSS}{EMPH}</style></head><body>" + "\n".join(out) + f"<script>{P.TYPESET}</script></body></html>")


if __name__ == "__main__":
    with open(os.path.join(HERE, "plan-ru.html"), "w", encoding="utf-8") as f:
        f.write(html())
    print(len(SLIDES), "slides")
