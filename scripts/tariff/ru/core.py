"""Regenerate web/src/lib/sila/tariff-core.ts: the lines of ru-tariff.json the seed's files use, so they resolve before the
full tariff loads in the browser. python3 -I scripts/tariff/ru/core.py (from the repository's root)"""
import json, re
d = json.load(open("web/public/data/ru-tariff.json"))
L = {l[0]: l for l in d["lines"]}
seed = open("web/src/lib/sila/seed.ts").read()
codes = {c for c in re.findall(r"(?<![\d.])(\d{10})(?![\d.])", seed) if c in L}
pick = lambda k, n: {c[:n]: d[k][c[:n]] for c in codes if c[:n] in d[k]}
core = {"source": d["source"], "agencies": d["agencies"], "units": d["units"], "headings": pick("headings", 4), "subheadings": pick("subheadings", 6), "hs6en": pick("hs6en", 6),
        "groups": pick("groups", 5), "decrees": d["decrees"], "lines": [L[c] for c in sorted(codes)],
        "names": {c: d["names"][c] for c in codes if c in d["names"]}, "added": {}, "marked": {c: d["marked"][c] for c in codes if c in d.get("marked", {})},
        "pref": {c: d["pref"][c] for c in codes if c in d.get("pref", {})}}
# (the conformity lists' rows the core lines are under, renumbered among themselves)
used = sorted({int(i) for c in codes if c in d.get("conformityOf", {}) for i in d["conformityOf"][c].split(",")})
at = {i: n for n, i in enumerate(used)}
core["conformityRows"] = [d["conformityRows"][i] for i in used]
core["conformityOf"] = {c: ",".join(str(at[int(i)]) for i in d["conformityOf"][c].split(",")) for c in sorted(codes) if c in d.get("conformityOf", {})}
# (every free trade agreement, with the entries of its list over the core lines: a code covers the lines under it)
core["fta"] = {cc: {**{k: v for k, v in a.items() if k != "list"}, "list": {k: v for k, v in a["list"].items() if any(c.startswith(k) for c in codes)},
                    **({"part": [k for k in a["part"] if any(c.startswith(k) for c in codes)]} if a.get("part") else {})} for cc, a in d.get("fta", {}).items()}
open("web/src/lib/sila/tariff-core.ts", "w").write('''import type { TariffData } from "./tariff";

// Generated from public/data/ru-tariff.json (scripts/tariff/ru/core.py): the tariff lines the files on Sila use, so they
// resolve before the full tariff loads. Regenerate when the seed's codes change.
export const CORE: TariffData = ''' + json.dumps(core, ensure_ascii=False, separators=(",", ":")) + ";\n")
print(len(codes), "core lines")
