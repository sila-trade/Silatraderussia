"""The EAEU's single system of tariff preferences, read from its official acts (the EAEU Treaty, Art. 36: goods
originating in a developing country pay 75 per cent of the Common Customs Tariff's rate, goods originating in a least
developed country none, each on the goods the Commission lists):

- the goods: the list approved by Решение Совета ЕЭК от 13.01.2017 № 8, in its two parts (I, from developing countries;
  II, from least developed ones), each row a group, heading or line of ТН ВЭД ЕАЭС with the codes it leaves out
  ("кроме"). Its wording in force is the one Решение Совета ЕЭК от 05.10.2021 № 99 set ("Перечень изложить в следующей
  редакции", on ТН ВЭД ЕАЭС of 2022), with the Council's decisions that amended it since (AMENDMENTS), each applied as
  it reads ("код «…» заменить кодами «…»"). Every text is the act's official file on the EAEU's legal portal
  (docs.eaeunion.org), read by scripts/law/official.py;
- the countries: the two lists of user countries (приложения № 2 и 3 к Решению КТС от 27.11.2009 № 130), as Решение
  Совета ЕЭК от 27.05.2020 № 50 restated them, with the Council's decisions that amended them since
  (COUNTRIES_AMENDMENTS), applied as they read (points left out by number, positions added, left out or restated by name).

    python3 -I scripts/tariff/ru/preferences.py <ru-tariff.json> [<cache directory>]

It marks each line of the tariff the list covers (`pref`: "D" on the developing countries' list, "L" on the least
developed ones'), and prints the two lists of countries, which web/src/lib/sila/catalog.ts keeps (PREF_DEVELOPING,
PREF_LEAST). An amending act whose words it can't apply, or a code it names that the list doesn't hold, stops it.

To bring the lists up to date: find the Council's decisions since the last ones below that amend them (the portal's search,
"13 января 2017 г. № 8", and "приложение № 2 (№ 3) к Решению Комиссии Таможенного союза от 27 ноября 2009 г. № 130"), and add
each to AMENDMENTS or COUNTRIES_AMENDMENTS in the order adopted."""
import json, os, re, sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../law"))
import official  # noqa: E402

# the list's wording in force: as restated by Решение Совета ЕЭК от 05.10.2021 № 99 (in force from 01.01.2022)
BASE = ("/documents/386/6162/", "Решение Совета ЕЭК от 05.10.2021 № 99")
# the Council's decisions amending it since, in the order adopted
AMENDMENTS = [
    ("/documents/386/6254/", "Решение Совета ЕЭК от 12.11.2021 № 129"),
    ("/documents/435/8096/", "Решение Совета ЕЭК от 12.04.2024 № 25"),
    ("/documents/447/10391/", "Решение Совета ЕЭК от 23.12.2025 № 110"),
    ("/documents/461/10520/", "Решение Совета ЕЭК от 30.01.2026 № 13"),
    ("/documents/461/10941/", "Решение Совета ЕЭК от 09.09.2026 № 100"),
]

CODE = r"\d{4}(?: ?\d{2}(?: ?\d{2,3}(?: ?\d)?)?)?|\d{2}"
DIGITS = lambda c: re.sub(r"\D", "", c)


def items(text):
    """A cell's codes, in order: each a code, or [from, to] for a range ("1517 – 1522 00")."""
    out = []
    for piece in re.split(r"[,;]", text):
        ends = [m.group(0) for m in re.finditer(r"(?<!\d)(?:" + CODE + r")(?!\d)", piece)]
        if re.search(r"\d\s*[–—-]\s*\d", piece) and len(ends) == 2:
            out.append([DIGITS(ends[0]), DIGITS(ends[1])])
        else:
            out += [DIGITS(e) for e in ends]
    return out


def rows(lines):
    """The list's rows, by part: {"I": [...], "II": [...]}, each {code: [...], but: [...]} from its table's first cell."""
    parts, part = {"I": [], "II": []}, None
    for l in lines:
        s = l.strip()
        if s.startswith("I. Товары, происходящие из развивающихся"): part = "I"; continue
        if s.startswith("II. Товары, происходящие из наименее развитых"): part = "II"; continue
        if part is None or " | " not in s: continue
        if s.startswith("_") or re.match(r"^\d\s+(Для целей|При применении)", s): part = None; continue
        cell = s.split(" | ")[0].replace("\n", " ")
        if not re.match(r"^(из\s+)?\d", cell): continue
        but = re.search(r"\(кроме\s+([^)]*)\)", cell)
        head = cell[:but.start()] if but else cell
        parts[part].append({"code": items(re.sub(r"^из\s+", "", head)), "but": items(but.group(1)) if but else [], "part": head.startswith("из")})
    return parts


def amend(parts, lines, name):
    """Applies one amending act: each "в разделе I (II, I и II) перечня … код(ы) «…» ТН ВЭД ЕАЭС заменить код(ом, ами) «…»"
    to the rows where the codes stand (in a row's own codes or in its "кроме")."""
    text = re.sub(r"\s+", " ", " ".join(lines))
    done = 0
    # "Исключить из раздела II перечня … код «…» ТН ВЭД ЕАЭС": the code goes from where it stands (from a row's "кроме",
    # the row's heading then covers it)
    for m in re.finditer(r"Исключить из раздел(?:а|ов) (I и II|II|I) перечня товаров, происходящих из развивающихся стран[^«]*?коды? «([^»]+)»", text):
        olds = items(m.group(2))
        for sec in (["I", "II"] if m.group(1) == "I и II" else [m.group(1)]):
            hit = False
            for r in parts[sec]:
                for key in ("code", "but"):
                    if any(c in olds for c in r[key]):
                        r[key] = [c for c in r[key] if c not in olds]
                        hit = True
            parts[sec] = [r for r in parts[sec] if r["code"]]
            if not hit:
                sys.exit(f"{name}: раздел {sec} holds none of «{m.group(2)}»")
            done += 1
    for m in re.finditer(r"[Вв] раздел(?:е|ах) (I и II|II|I) перечня товаров, происходящих из развивающихся стран.*?(?=[Вв] раздел(?:е|ах) (?:I и II|II|I) перечня|\d\. Настоящее Решение|$)", text):
        secs = ["I", "II"] if m.group(1) == "I и II" else [m.group(1)]
        for old, new in re.findall(r"коды? «([^»]+)» ТН ВЭД ЕАЭС заменить код(?:ом|ами) «([^»]+)»", m.group(0)):
            olds, news = items(old), items(new)
            for sec in secs:
                hit = False
                for r in parts[sec]:
                    for key in ("code", "but"):
                        at = [i for i, c in enumerate(r[key]) if c in olds]
                        if at:
                            keep = [c for c in r[key] if c not in olds]
                            r[key] = keep[:at[0]] + news + keep[at[0]:]
                            hit = True
                if not hit:
                    sys.exit(f"{name}: раздел {sec} holds none of «{old}»")
                done += 1
    if not done:
        sys.exit(f"{name}: no change to the list read")
    return done


def covers(item, code):
    if isinstance(item, list):
        return item[0] <= code[:len(item[0])] and code[:len(item[1])] <= item[1]
    return code.startswith(item)


def mark(code, rows_):
    """"W" where a row covers the line whole, "P" where only in part ("из"), "" where none does (or its "кроме" leaves it out)."""
    hit = [r for r in rows_ if any(covers(c, code) for c in r["code"]) and not any(covers(b, code) for b in r["but"])]
    return "W" if any(not r["part"] for r in hit) else "P" if hit else ""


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


# the user countries' lists (приложения № 2 и 3 к Решению КТС № 130): as restated by Решение Совета ЕЭК от 27.05.2020
# № 50, with the Council's decisions that amended them since, in the order adopted
COUNTRIES_BASE = ("/documents/248/5169/", "Решение Совета ЕЭК от 27.05.2020 № 50")
COUNTRIES_AMENDMENTS = [
    ("/documents/386/5762/", "Решение Совета ЕЭК от 05.03.2021 № 17"),
    ("/documents/447/9975/", "Решение Совета ЕЭК от 14.05.2025 № 24"),
    ("/documents/461/10471/", "Решение Совета ЕЭК от 28.01.2026 № 8"),
]
KINDS = (("dev", r"развивающихся"), ("ldc", r"наименее развитых"))


def numbers(spec):
    """"1, 3 – 11, 102 и 103" → [1, 3, 4, …, 11, 102, 103]."""
    out = []
    for piece in re.split(r",|\sи\s", spec):
        ends = [int(x) for x in re.findall(r"\d+", piece)]
        out += list(range(ends[0], ends[-1] + 1)) if len(ends) == 2 else ends
    return out


def country_lists(cache=None):
    """The two lists in force, each [[number or None, name]], read from the acts."""
    lines, _ = official.eaeu_text(COUNTRIES_BASE[0], cache)
    lists, kind = {"dev": [], "ldc": []}, None
    for l in lines:
        s = l.strip()
        if s.startswith("«ПРИЛОЖЕНИЕ № 2"): kind = "dev"; continue
        if s.startswith("«ПРИЛОЖЕНИЕ № 3"): kind = "ldc"; continue
        m = re.match(r"^(\d+)\.\s+(.+?)(»\.?)?$", s)
        if kind and m:
            # (a list the page carries twice, in its PDF and again in its Word file, is read once: a number is a country's)
            if int(m.group(1)) not in [x[0] for x in lists[kind]]:
                lists[kind].append([int(m.group(1)), m.group(2).strip()])
            if m.group(3): kind = None
    if not lists["dev"] or not lists["ldc"]:
        sys.exit(f"{COUNTRIES_BASE[1]}: the lists not read")
    for page, name in COUNTRIES_AMENDMENTS:
        text = re.sub(r"\s+", " ", " ".join(official.eaeu_text(page, cache)[0]))
        text = text[:text.find("_____")] if "ИЗМЕНЕНИЯ," in text[:300] else text
        done, seen = 0, set()
        # (each clause, "а) …" or "1. …", amends the list it names first; the portal's page may carry the act's text twice,
        # in its files and again as an annex, and a clause is applied once: the last copy first, the Word file's, whose text is clean)
        for clause in reversed(re.split(r"\s(?=[а-я]\) (?:в перечне|пункты)|\d\. (?:В перечне|Дополнить перечень))", text)):
            flat, before = re.sub(r"\W+", "", clause)[:150], done
            # (the copy may differ by a stray letter: the clause's opening is its key; a copy the layout leaves unread
            # changes nothing and doesn't stand for the other)
            if flat in seen: continue
            k = next((k for k, w in KINDS if re.search(r"переч(?:ень|н\w*) " + w + r" стран", clause)), None)
            if not k or not re.search(r"исключить|дополнить|изложить", clause, re.I):
                continue
            # "пункты 1, 3 – 11 … исключить" (by number)
            for m in re.finditer(r"пункты? ([\d\s,–и-]+?)(?: перечня [^;]*?)? исключить", clause):
                drop = set(numbers(m.group(1)))
                lists[k] = [x for x in lists[k] if x[0] not in drop]; done += 1
            # "дополнить пунктом 121 следующего содержания: «121. …»"
            for m in re.finditer(r"дополнить пунктом \d+ следующего содержания: «\d+\. ([^»]+)»", clause):
                lists[k].append([None, m.group(1).strip()]); done += 1
            # "после позиции «A» дополнить позицией следующего содержания: «B»" (either order)
            for m in re.finditer(r"после позиции «([^»]+)» (?:дополнить )?позицией следующего содержания: «([^»]+)»", clause):
                at = next((i for i, x in enumerate(lists[k]) if x[1] == m.group(1)), None)
                if at is None: sys.exit(f"{name}: no «{m.group(1)}» in the list")
                lists[k].insert(at + 1, [None, m.group(2)]); done += 1
            for m in re.finditer(r"позицию «([^»]+)» исключить", clause):
                n = len(lists[k]); lists[k] = [x for x in lists[k] if x[1] != m.group(1)]
                if len(lists[k]) == n: sys.exit(f"{name}: no «{m.group(1)}» to leave out")
                done += 1
            for m in re.finditer(r"позицию «([^»]+)» изложить в следующей редакции: «([^»]+)»", clause):
                hit = [x for x in lists[k] if x[1] == m.group(1)]
                if not hit: sys.exit(f"{name}: no «{m.group(1)}» to restate")
                hit[0][1] = m.group(2); done += 1
            if done > before: seen.add(flat)
        if not done:
            sys.exit(f"{name}: no change to the lists read")
    return lists


def countries(cache=None):
    """The two lists' countries, by their codes: (developing, least developed). A name the table doesn't know stops."""
    lists = country_lists(cache)
    out = []
    # (a name with a note after it, "Палестина (в соответствии с Резолюцией …)", is the country it starts with)
    code = lambda n: NAMES.get(n) or NAMES.get(re.sub(r"\s*\(.*$", "", n))
    for k in ("dev", "ldc"):
        unknown = [n for _, n in lists[k] if not code(n)]
        if unknown:
            sys.exit(f"countries the table doesn't know: {unknown}")
        out.append([code(n) for _, n in lists[k]])
    return out[0], out[1]


def goods(cache=None):
    """The list in force: its rows by part, and the acts it was read from."""
    lines, _ = official.eaeu_text(BASE[0], cache)
    # (the annex restates the list from «УТВЕРЖДЕН …» to its notes; the decision's own text follows)
    start = next(i for i, l in enumerate(lines) if l.strip().startswith("Перечень изложить в следующей редакции"))
    parts = rows(lines[start:])
    if not parts["I"] or not parts["II"]:
        sys.exit(f"{BASE[1]}: the list's two parts not read")
    for page, name in AMENDMENTS:
        amend(parts, official.eaeu_text(page, cache)[0], name)
    return parts


if __name__ == "__main__":
    tariff = sys.argv[1]
    cache = sys.argv[2] if len(sys.argv) > 2 else None
    parts = goods(cache)
    dev, ldc = parts["I"], parts["II"]
    dc, lc = countries(cache)
    d = json.load(open(tariff, encoding="utf-8"))
    pref = {}
    for l in d["lines"]:
        m = {"W": "D", "P": "d", "": ""}[mark(l[0], dev)] + {"W": "L", "P": "l", "": ""}[mark(l[0], ldc)]
        if m: pref[l[0]] = m
    d["pref"] = pref
    acts = lambda base, more: (f"в ред. {base.replace('Решение', 'Решения')}, с изменениями, внесенными "
                               + ", ".join(n.replace("Решение Совета ЕЭК", "Решением Совета ЕЭК") for _, n in more))
    d["source"]["preferences"] = ("Перечень товаров, в отношении которых предоставляются тарифные преференции: Решение Совета ЕЭК от 13.01.2017 № 8 "
                                  f"({acts(BASE[1], AMENDMENTS)}); страны-пользователи: приложения № 2 и 3 к Решению КТС от 27.11.2009 № 130 "
                                  f"({acts(COUNTRIES_BASE[1], COUNTRIES_AMENDMENTS)}); тексты актов — docs.eaeunion.org")
    json.dump(d, open(tariff, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    print(len(dc), "developing countries,", len(dev), "rows;", len(lc), "least developed,", len(ldc), "rows;", len(pref), "lines marked")
    # (web/src/lib/sila/catalog.ts keeps the two lists: PREF_DEVELOPING, PREF_LEAST)
    print("PREF_DEVELOPING", json.dumps(sorted(dc)))
    print("PREF_LEAST", json.dumps(sorted(lc)))
