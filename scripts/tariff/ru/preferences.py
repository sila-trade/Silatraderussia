"""The EAEU's single system of tariff preferences, read from its two acts (the EAEU Treaty, Art. 36: goods originating in
a developing country pay 75 per cent of the Common Customs Tariff's rate, goods originating in a least developed
country none, each on the goods the Commission lists):

- the goods: Решение Совета ЕЭК от 13.01.2017 № 8, its list in two parts (I, from developing countries; II, from least
  developed ones), each row a group, heading or line of ТН ВЭД ЕАЭС with the codes it leaves out ("кроме");
- the countries: Решение КТС от 27.11.2009 № 130 as the Commission keeps it, its two lists of user countries.

    python3 -I scripts/tariff/ru/preferences.py <the list of goods, as text> <the lists of countries, as text> <ru-tariff.json>

It marks each line of the tariff the list covers (`pref`: "D" on the developing countries' list, "L" on the least
developed ones', lower case where the list names the line's heading only in part, "из"), and prints the two lists of
countries, which web/src/lib/sila/catalog.ts keeps (PREF_DEVELOPING, PREF_LEAST).

The goods' text is the act as Alta-Soft prints it (alta.ru/tamdoc/17sr0008), tags taken out; the countries' is the
Commission's PDF of the lists (eec.eaeunion.org, «Перечень стран-пользователей»), as pdfplumber reads it."""
import json, re, sys

CODE = re.compile(r"^(из\s+)?(\d{2}(?:\s?\d{2}(?:\s?\d{2}(?:\s?\d{1,3}(?:\s?\d)?)?)?)?)$")
DIGITS = lambda c: c.replace(" ", "")


def rows(lines):
    """[{code, part, but: [code or [from, to]]}] of one part of the list."""
    out, i, n, old = [], 0, len(lines), False
    while i < n:
        # a row's superseded wording follows "См. пред. ред." and the act that set it: left out
        if lines[i].startswith("См. пред. ред"):
            old = True; i += 1; continue
        m = CODE.match(lines[i])
        if not m:
            i += 1; continue
        # a code alone followed by another code is a page number, not a row
        j = i + 1
        if j < n and CODE.match(lines[j]) and not lines[j].startswith("из"):
            i += 1; continue
        row = {"code": DIGITS(m.group(2)), "part": bool(m.group(1)), "but": []}
        if j < n and lines[j].startswith("(кроме"):
            buf = [lines[j][len("(кроме"):]]
            j += 1
            while j < n and ")" not in buf[-1]:
                buf.append(lines[j]); j += 1
            text = " ".join(buf).split(")")[0]
            for item in [x.strip() for x in text.split(",") if x.strip()]:
                rng = [DIGITS(x.strip()) for x in re.split(r"[–—-]", item) if x.strip()]
                rng = [x for x in rng if re.fullmatch(r"\d{2,10}", x)]
                if len(rng) == 2: row["but"].append(rng)
                elif len(rng) == 1: row["but"].append(rng[0])
        if not old: out.append(row)
        old = False
        i = j
    return out


# the countries' names as the lists give them, and their codes
NAMES = {
    "Алжирская Народная Демократическая Республика": "DZ", "Многонациональное Государство Боливия": "BO", "Королевство Бутан": "BT",
    "Республика Вануату": "VU", "Боливарианская Республика Венесуэла": "VE", "Республика Гана": "GH", "Республика Гондурас": "HN",
    "Арабская Республика Египет": "EG", "Республика Зимбабве": "ZW", "Иорданское Хашимитское Королевство": "JO", "Исламская Республика Иран": "IR",
    "Республика Кабо-Верде": "CV", "Республика Камерун": "CM", "Республика Кения": "KE", "Республика Конго": "CG",
    "Корейская Народно-Демократическая Республика": "KP", "Республика Кот д'Ивуар": "CI", "Республика Куба": "CU", "Ливанская Республика": "LB",
    "Королевство Марокко": "MA", "Федеративные Штаты Микронезии": "FM", "Монголия": "MN", "Республика Намибия": "NA", "Федеративная Республика Нигерия": "NG",
    "Республика Никарагуа": "NI", "Исламская Республика Пакистан": "PK", "Независимое Государство Папуа Новая Гвинея": "PG", "Независимое Государство Самоа": "WS",
    "Демократическая Республика Сан-Томе и Принсипи": "ST", "Тунисская Республика": "TN", "Республика Филиппины": "PH",
    "Демократическая Социалистическая Республика Шри-Ланка": "LK", "Королевство Эсватини": "SZ",
    "Республика Ангола": "AO", "Исламская Республика Афганистан": "AF", "Народная Республика Бангладеш": "BD", "Республика Бенин": "BJ", "Буркина-Фасо": "BF",
    "Республика Бурунди": "BI", "Республика Гаити": "HT", "Республика Гамбия": "GM", "Гвинейская Республика": "GN", "Республика Гвинея-Бисау": "GW",
    "Республика Джибути": "DJ", "Республика Замбия": "ZM", "Йеменская Республика": "YE", "Королевство Камбоджа": "KH", "Республика Кирибати": "KI",
    "Союз Коморы": "KM", "Демократическая Республика Конго": "CD", "Лаосская Народно-Демократическая Республика": "LA", "Королевство Лесото": "LS",
    "Республика Либерия": "LR", "Исламская Республика Мавритания": "MR", "Республика Мадагаскар": "MG", "Республика Малави": "MW", "Республика Мали": "ML",
    "Республика Мозамбик": "MZ", "Республика Союз Мьянма": "MM", "Непал": "NP", "Республика Нигер": "NE", "Палестина": "PS", "Республика Руанда": "RW",
    "Республика Сенегал": "SN", "Сирийская Арабская Республика": "SY", "Соломоновы острова": "SB", "Федеративная Республика Сомали": "SO",
    "Республика Судан": "SD", "Республика Сьерра-Леоне": "SL", "Объединенная Республика Танзания": "TZ", "Демократическая Республика Тимор-Лесте": "TL",
    "Тоголезская Республика": "TG", "Тувалу": "TV", "Республика Уганда": "UG", "Центрально-Африканская Республика": "CF", "Республика Чад": "TD",
    "Государство Эритрея": "ER", "Федеративная Демократическая Республика Эфиопия": "ET", "Республика Южный Судан": "SS",
}


def countries(text):
    """The two lists' countries, by their codes: (developing, least developed). A name the table doesn't know stops."""
    parts = text.split("наименее развитых стран –")
    lists = []
    for part in parts:
        found = []
        for line in part.split("\n"):
            line = line.strip()
            if not line or line.startswith("_") or re.fullmatch(r"\d+", line): continue
            name = next((n for n in NAMES if line.startswith(n)), None)
            if name: found.append(NAMES[name])
        lists.append(found)
    return lists[0], lists[1]


def mark(code, rows_):
    """"W" where a row covers the line whole, "P" where only in part ("из"), "" where none does (or its "кроме" leaves it out)."""
    hit = [r for r in rows_ if code.startswith(r["code"]) and not any(code.startswith(b) for b in r["but"] if isinstance(b, str))
           and not any(isinstance(b, list) and b[0] <= code[:len(b[0])] <= b[1] for b in r["but"])]
    return "W" if any(not r["part"] for r in hit) else "P" if hit else ""


if __name__ == "__main__":
    goods_text, countries_text, tariff = sys.argv[1:4]
    t = open(goods_text, encoding="utf-8").read()
    # (the list in force runs to its notes; the act's first wording follows them)
    t = t[:t.find("1 Для целей применения настоящего перечня")]
    a = t.find("I. Товары, происходящие из развивающихся"); b = t.find("II. Товары, происходящие из наименее развитых")
    lines = lambda s: [x.strip() for x in s.split("\n") if x.strip()]
    dev, ldc = rows(lines(t[a:b])), rows(lines(t[b:]))
    dc, lc = countries(open(countries_text, encoding="utf-8").read())
    d = json.load(open(tariff, encoding="utf-8"))
    pref = {}
    for l in d["lines"]:
        m = {"W": "D", "P": "d", "": ""}[mark(l[0], dev)] + {"W": "L", "P": "l", "": ""}[mark(l[0], ldc)]
        if m: pref[l[0]] = m
    d["pref"] = pref
    d["source"]["preferences"] = ("Перечень товаров, в отношении которых предоставляются тарифные преференции: Решение Совета ЕЭК от 13.01.2017 № 8 "
                                  "(в ред. Решения Совета ЕЭК от 09.09.2026 № 100); страны-пользователи: Решение КТС от 27.11.2009 № 130 "
                                  "(в ред. Решения Совета ЕЭК от 28.01.2026 № 8)")
    json.dump(d, open(tariff, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    print(len(dc), "developing countries,", len(dev), "rows;", len(lc), "least developed,", len(ldc), "rows;", len(pref), "lines marked")
    print("developing:", json.dumps(dc)); print("least:", json.dumps(lc))
