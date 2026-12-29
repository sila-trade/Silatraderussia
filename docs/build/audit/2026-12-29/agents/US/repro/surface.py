import json, re, csv, os, collections
R = json.load(open("/tmp/claude-0/s/147744282917/scratchpad/audit3/US/an/all.json"))
OUT = "/home/user/Silatraderussia/docs/build/audit/2026-12-29/agents/US/surface"
os.makedirs(OUT, exist_ok=True)
# verdict by route (8.3: by the user's real job), first match wins
V = [
 (r"^/trade/$|^/broker/$|^/customs/$|^/customs/arrivals|^/agency/$|^/admin/$", "keep", "Список «Поставки»: с него начинается день; ведет «Ждет вас». Закрытые досье убрать из «Ждет вас» и «Открытые» (US-03)."),
 (r"/shipment/|/broker/file/|/customs/file|/agency/file|^/request/", "keep", "Досье: один экран для всех сторон (m-file). Заголовок — описание из инвойса, а не текст ТН ВЭД (US-14); пояснения под «?» (c71, c107)."),
 (r"/new/", "keep", "Открытие досье: 5 шагов. «Способ перевозки» перенести в шаг «Транспорт», длинные абзацы под «?» (US-17)."),
 (r"/declaration/", "keep", "Проект ДТ брокера: статус один раз (c85), дата ДД.ММ.ГГГГ (c58), без «не формат ФТС» (c25) (US-10)."),
 (r"/papers/", "merge", "«Документы компании»/«Документы офиса» — вкладка экрана «Компания и команда» (m-team): одно место для сведений о компании и ее документов; в меню учетной записи не дублировать (US-13)."),
 (r"/settings/|/broker/team/|/customs/team", "keep", "«Компания и команда»: одно имя у всех (у брокера «Команда») (m-team); одна кнопка «Пригласить» (c24)."),
 (r"/partners/|/broker/clients|/broker/requests", "merge", "«Партнеры»: одно имя и один экран; у брокера «Клиенты» и «Запросы» в одном экране «Партнеры» (m-partners) (US-13)."),
 (r"/documents/", "keep", "«Направленные и полученные» остаются (m-sent)."),
 (r"/messages/", "keep", "Сообщения: по досье; в досье — кнопка «Сообщения»."),
 (r"/library", "keep", "Библиотека правил: справка, не работа; оставить в меню."),
 (r"/notices/", "move", "Уведомления: колокольчик в шапке уже ведет сюда; пункт меню не нужен."),
 (r"/questions", "merge", "Вопросы таможни: вкладка досье (m-c-questions), отдельный пункт меню не нужен."),
 (r"/balance", "keep", "Баланс и счета — только при включенной оплате."),
 (r"/bank-set", "remove", "Страница открывается без досье и показывает «Поставка не найдена»: ссылка без адреса досье."),
 (r"^/account/", "keep", "Учетная запись и безопасность: «Документы компании» и «Компания и команда» здесь — третий путь к тем же экранам (US-13)."),
 (r"^/workspaces", "keep", "Выбор компании — только для человека в нескольких компаниях (m-a-ws)."),
 (r"^/admin/verifications|^/admin/monitoring", "merge", "Проверка компаний и санкционная проверка — один экран (m-a-sanctions); без подзаголовка «Решение по каждой…» (c84)."),
 (r"^/admin/desks|^/admin/orgs|^/admin/organizations", "merge", "Рабочие места таможни — во «Все организации» (m-a-customs)."),
 (r"^/admin/", "keep", "Рабочее место команды Sila."),
 (r"^/customs/", "keep", "Рабочее место таможни: досье только для чтения (m-customs-file)."),
 (r"^/agency/", "keep", "Рабочее место органа (выключено на стенде)."),
 (r"^/$|^/how|^/faq|^/analytics|^/contact|^/prices|^/for-|^/about|^/legal|^/privacy|^/terms", "keep", "Публичный сайт: нет пути «Зарегистрироваться» (US-04)."),
]
def verdict(route):
    for rx, v, why in V:
        if re.search(rx, route): return v, why
    return "keep", ""
users = sorted({r["user"] for r in R})
for u in users:
    rows = collections.OrderedDict()
    for r in R:
        if r["user"] != u: continue
        route = r["route"]; base = re.sub(r"\?id=SF-26-\d+", "?id=<досье>", route); base = re.sub(r"\?id=[\w-]+", "?id=<id>", base)
        key = base
        e = rows.setdefault(key, {"combos": set(), "h1": "", "first": "", "heads": [], "tabs": set(), "issues": collections.Counter(), "files": set(), "shot": "", "badges": set(), "buttons": set()})
        e["combos"].add(r["combo"])
        m = re.search(r"SF-26-\d+", route); 
        if m: e["files"].add(m.group(0))
        if r["combo"].startswith("ru"):
            e["h1"] = e["h1"] or " / ".join((r.get("h1") or [])[:1])
            fa = r.get("firstAction") or {}
            e["first"] = e["first"] or fa.get("s", "")
            if not e["heads"]: e["heads"] = [h["s"] for h in r.get("headings", [])[1:5]]
            e["tabs"].update(r.get("tabs", []))
            for b in r.get("buttons", [])[:12]: e["buttons"].add(b["s"][:40])
        for i in r.get("issues", []): e["issues"][i["k"]] += i.get("n", 1)
        if r["combo"] == "ru-1440" and not e["shot"]: e["shot"] = r.get("shot", "")
    with open(f"{OUT}/{u}.csv", "w", newline="") as f:
        w = csv.writer(f); w.writerow(["where", "what_it_shows_or_does", "when_it_appears", "verdict_8_3", "why", "issues_seen", "screenshot"])
        for k, e in rows.items():
            v, why = verdict(k)
            what = (e["h1"] or "") + (" — " + "; ".join(e["heads"][:4]) if e["heads"] else "") + (f" | первое действие: «{e['first']}»" if e["first"] else "") + (f" | вкладки: {', '.join(sorted(e['tabs']))[:160]}" if e["tabs"] else "")
            when = ("на досье " + ", ".join(sorted(e["files"])) + "; " if e["files"] else "") + "виды: " + ", ".join(sorted(e["combos"]))
            iss = "; ".join(f"{a} {b}" for a, b in e["issues"].most_common(5))
            w.writerow([k, what[:600], when, v, why, iss, ("shots/" + e["shot"]) if e["shot"] else ""])
    print(u, len(rows))
