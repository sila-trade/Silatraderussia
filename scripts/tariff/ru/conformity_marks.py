"""The document of conformity each line of ТН ВЭД ЕАЭС is declared with, marked on Sila's tariff
(web/public/data/ru-tariff.json) from the Commission's lists for each technical regulation, as conformity_eec.py reads
them from their official texts.

    python3 -I scripts/tariff/ru/conformity_marks.py web/public/data/ru-tariff.json <conformity_eec.py's groups, JSON>

A line under a code of any list takes its regulation; a certificate where any list asks one for the line, a declaration
otherwise ("either" lets the applicant choose: the declaration is the least asked); a mineral fertiliser's registration
certificate and oil's passport where a list asks only those. A code the tariff no longer holds as such (a list older
than the tariff's codes) covers the lines under its first eight digits, else its first six; part of a whole chapter
("из 40") marks none. A list that asks a state
registration certificate (ТР ТС 027/2012) marks the line for Rospotrebnadzor's state registration (mark 4), where it
names the code whole. The
requirements registry (web/src/lib/sila/regulation/requirements.ts) fires on the document's first word."""
import json, sys

SGR = 4  # Sila's number for Rospotrebnadzor's state registration (ru_marks.py, law-ru.ts)
LEAD = (("certificate", "сертификат"), ("declaration", "декларация"), ("registration", "свидетельство о регистрации"), ("passport", "паспорт"))

if __name__ == "__main__":
    path, groups_json = sys.argv[1], sys.argv[2]
    ru = json.load(open(path, encoding="utf-8"))
    eec = json.load(open(groups_json, encoding="utf-8"))
    codes = [l[0] for l in ru["lines"]]
    conf, sgr, unmatched = {}, set(), set()
    # (each row as the list sets it, for what it covers: a list names its products by code and name together, so the
    # goods its name names under the code, which the importer confirms of its own, whether the code is written whole or
    # "из"; ТР ЕАЭС 043/2017 names heading 6403 for firefighters' boots, not every shoe)
    rows_of = {}
    for g in eec["groups"]:
        c0 = g["code"]
        # (part of a whole chapter, "из 40": the list's goods among every rubber good, too wide for a line to stand for)
        if len(c0) == 2 and g["part"]:
            continue
        hit = [c for c in codes if c.startswith(c0)] or [c for c in codes if c.startswith(c0[:8])] or [c for c in codes if c.startswith(c0[:6])]
        if not hit:
            unmatched.add(c0)
        for c in hit:
            if g["doc"] == "sgr":
                # (only a code the list names whole: "из 2202" is the specialised foods among the drinks, which the
                # requirement can't tell from the rest)
                if not g["part"]:
                    sgr.add(c)
                continue
            k = conf.setdefault(c, {"doc": set(), "regs": set()})
            k["doc"].add("declaration" if g["doc"] == "either" else g["doc"]); k["regs"].update(g["regs"])
            if g["doc"] in ("certificate", "declaration", "either"):
                rows_of.setdefault(c, []).append(g)
    decrees, at = [], {}
    for c, k in conf.items():
        lead = next(w for d, w in LEAD if d in k["doc"])
        s = lead + " · " + ", ".join(f"ТР ТС {r}" if int(r[:3]) < 36 else f"ТР ЕАЭС {r}" for r in sorted(k["regs"]))
        if s not in at:
            at[s] = len(decrees); decrees.append(s)
        conf[c] = at[s]
    old_sgr = set(ru.get("lists", {}).get("conformitySgr", []))
    for l in ru["lines"]:
        l[8] = conf.get(l[0], -1)
        marks = set(l[5])
        # (the state registration a conformity list asked before, and no longer does, goes; the bodies' own lists'
        # marks stay as ru_marks.py set them)
        marks -= (old_sgr - sgr)
        l[5] = sorted(marks | ({SGR} if l[0] in sgr else set()))
    ru["decrees"] = decrees
    # each row once, [regulation, item, the products as the row names them, document, part, act], and each line's rows
    items, at_item, by_line = [], {}, {}
    for c in sorted(rows_of):
        for g in rows_of[c]:
            k = (g["regs"][0], g.get("pos"), g.get("name", ""), "declaration" if g["doc"] == "either" else g["doc"], 1 if g["part"] else 0, g["act"])
            if k not in at_item:
                at_item[k] = len(items); items.append(list(k))
            if at_item[k] not in by_line.setdefault(c, []):
                by_line[c].append(at_item[k])
    ru["conformityRows"] = items
    ru["conformityOf"] = {c: ",".join(map(str, v)) for c, v in by_line.items()}
    ru.setdefault("lists", {})["conformity"] = sorted({f"ТР {a['reg']}: {a['act']}" + (f" (изм. {', '.join(a['amendedBy'])})" if a["amendedBy"] else "") for a in eec["acts"]})
    ru["lists"]["conformitySgr"] = sorted(sgr)
    ru["source"]["conformity"] = ("Документы об оценке соответствия: перечни продукции, в отношении которой подача таможенной декларации "
                                  "сопровождается представлением документа об оценке соответствия, утвержденные решениями Коллегии ЕЭК для "
                                  f"каждого технического регламента ({len(eec['acts'])} перечней, с изменениями; docs.eaeunion.org)")
    json.dump(ru, open(path, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    print(len(conf), "lines with a document of conformity,", len(decrees), "kinds;", len(sgr), "lines with a state registration from the lists;",
          len(unmatched), "list codes the tariff doesn't hold:", " ".join(sorted(unmatched)[:30]))
