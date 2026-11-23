"""Rosstandart's consolidated list of the goods that must show their conformity to the EAEU's technical regulations, by
ТН ВЭД codes (Перечень Росстандарта от 01.12.2013, as Alta-Soft publishes it: alta.ru/tamdoc/13bn0060), read into
groups: the codes, the document (certificate, declaration, or state registration) and the regulations. A group that
names no regulation takes its chapter's."""
import re, json, sys

CODE = re.compile(r"^(из\s+)?(\d{4}(?:\s?\d{1,2}(?:\s?\d{1,3}(?:\s?\d)?)?)?)\s*$")
REG = re.compile(r"ТР\s*(?:ТС|ЕАЭС)\s*0?(\d{2,3})\s*/\s*(\d{4})")


def groups(text):
    t = text[text.find("Наименование (описание) товара"):]
    out, cur, state, chapter_regs = [], None, "desc", set()
    for l in t.split("\n"):
        s = l.strip()
        if s.startswith("ГЛАВА"):
            chapter_regs, state = set(), "chapter"; continue
        if state == "chapter":
            for a, y in REG.findall(s): chapter_regs.add(f"{int(a):03d}/{y}")
        m = CODE.match(s)
        if m:
            if cur is None or state != "codes":
                cur = {"codes": [], "doc": None, "regs": set(), "chapter": set(chapter_regs)}; out.append(cur); state = "codes"
            cur["codes"].append(m.group(2).replace(" ", "")); continue
        low = s.lower()
        if cur is not None and state == "codes" and (low.startswith("сертификат") or low.startswith("декларация") or "свидетельство о государственной регистрации" in low):
            cur["doc"] = "certificate" if low.startswith("сертификат") else "declaration" if low.startswith("декларация") else "sgr"
            state = "after"; continue
        if cur is not None and state in ("after", "codes"):
            for a, y in REG.findall(s): cur["regs"].add(f"{int(a):03d}/{y}")
        if state == "after" and not re.search(r"ТР\s*(ТС|ЕАЭС)|Перечень|утв\.|Решени|N \d|^\d|^,|^\.|ГОСТ|СТБ", s): state = "desc"
    for g in out:
        g["regs"] = sorted(g["regs"] or g["chapter"]); del g["chapter"]
    return out


if __name__ == "__main__":
    gs = groups(open(sys.argv[1]).read())
    json.dump(gs, open(sys.argv[2], "w"), ensure_ascii=False)
    print(len(gs), "groups;", sum(1 for g in gs if not g["regs"]), "without a regulation")
