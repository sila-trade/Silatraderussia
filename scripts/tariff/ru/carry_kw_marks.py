"""Transitional: carry the agency and prohibition marks of Kuwait's tariff onto the ТН ВЭД ЕАЭС lines, until Sila's
requirements registry names the Russian bodies by the EAEU's own lists (the veterinary and phytosanitary lists of
Решения Комиссии ТС № 317 and № 318, the state registration list of № 299, the technical regulations' lists, Решение
Коллегии ЕЭК № 30). A line Sila's own files use (kw2ru.json: the Kuwaiti codes each stands for) takes those lines' marks;
any other the marks common to the Kuwaiti lines of its HS subheading. Run after build_ru_tariff.py.
  python3 -I carry_kw_marks.py web/public/data/kw-tariff.json web/public/data/ru-tariff.json scripts/tariff/ru/kw2ru.json"""
import json, sys, collections
kw, ru_path, map_path = json.load(open(sys.argv[1])), sys.argv[2], sys.argv[3]
ru, m = json.load(open(ru_path)), json.load(open(map_path))
K = {l[0]: l for l in kw["lines"]}
by6 = collections.defaultdict(list)
for l in kw["lines"]: by6[l[0][:6]].append(l)
back = collections.defaultdict(list)
for k, v in m.items():
    if k in K: back[v].append(k)
dec_ix = {}
def decree(kl):
    if kl[8] < 0: return -1
    d = kw["decrees"][kl[8]]
    if d not in dec_ix: dec_ix[d] = len(dec_ix)
    return dec_ix[d]
marked, added = {}, {}
for l in ru["lines"]:
    ks = back.get(l[0])
    if ks:
        # (several Kuwaiti lines standing for one: all their marks)
        l[5] = sorted({a for k in ks for a in K[k][5]}); l[6] = sorted({a for k in ks for a in K[k][6]})
        l[8] = next((decree(K[k]) for k in ks if K[k][8] >= 0), -1)
        law = sorted({x for k in ks for x in kw.get("marked", {}).get(k, [])})
        if law: marked[l[0]] = law
        continue
    same = by6.get(l[0][:6], [])
    if not same: continue
    common = set(same[0][5]).intersection(*[set(x[5]) for x in same[1:]]) if len(same) > 1 else set(same[0][5])
    barred = set(same[0][6]).intersection(*[set(x[6]) for x in same[1:]]) if len(same) > 1 else set(same[0][6])
    l[5], l[6] = sorted(common), sorted(barred)
    ds = {x[8] for x in same}
    if len(ds) == 1 and same[0][8] >= 0: l[8] = decree(same[0])
ru["agencies"] = kw["agencies"]
ru["decrees"] = [d for d, _ in sorted(dec_ix.items(), key=lambda kv: kv[1])]
ru["marked"] = marked
ru["source"]["marks"] = "Переходно: отметки ведомств и запретов из тарифа Кувейта (по коду, которому соответствует строка, иначе общие для его субпозиции ГС), пока реестр требований Sila не назовет российские органы по перечням ЕАЭС"
json.dump(ru, open(ru_path, "w"), ensure_ascii=False, separators=(",", ":"))
print(sum(1 for l in ru["lines"] if l[5]), "lines with agency marks;", sum(1 for l in ru["lines"] if l[6]), "barred;", len(marked), "marked by law")
