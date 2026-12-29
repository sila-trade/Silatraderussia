import re, csv
s = open("/home/user/Silatraderussia/docs/build/audit/2026-12-29/agents/US/FINDINGS.md").read()
F = [("Вид","kind"),("Область","area"),("Серьезность","severity"),("Сторона","party"),("Случай","case"),("Заголовок","headline"),("Как это делается на деле","how_really_done"),("Что делает Sila","what_sila_does"),("Почему это важно","why_it_matters"),("Как должно быть","how_it_should_be"),("Правило под этим","rule_beneath"),("Исправление","fix"),("Основание","basis"),("Как проверено","how_checked"),("Уверенность","confidence"),("Повторно открывает","reopens"),("Снимок","screenshot")]
cards = re.split(r"\n## (?=US-\d+\.)", s.split("\n---\n")[1].split("\n---\n")[0])
rows = []
for c in cards:
    m = re.match(r"(US-\d+)\. (.*)", c)
    if not m: continue
    r = {"id": m.group(1), "title": m.group(2).strip()}
    for ru, en in F:
        mm = re.search(r"- \*\*" + re.escape(ru) + r":\*\* ([\s\S]*?)(?=\n- \*\*|\Z)", c)
        r[en] = re.sub(r"\s+", " ", mm.group(1)).strip() if mm else ""
    rows.append(r)
with open("/home/user/Silatraderussia/docs/build/audit/2026-12-29/agents/US/REGISTER-US.csv", "w", newline="") as f:
    w = csv.DictWriter(f, fieldnames=["id", "title"] + [en for _, en in F]); w.writeheader(); [w.writerow(r) for r in rows]
print(len(rows), [r["id"] for r in rows if not r["rule_beneath"] or not r["fix"]])
