"""Realign Kuwait's tariff (web/public/data/kw-tariff.json) on the official texts.

    python3 scripts/tariff/build.py --cache DIR      # fetches the sources into DIR once, then rebuilds the file

- The code set and each line's full description, in English and Arabic: the GCC Integrated Customs Tariff, 12 digits
  on HS 2022, issued by the GCC Customs Union Authority (first edition, December 2024) and applied in Kuwait from
  1 January 2025 (KGAC Instruction 57/2024). Read from the file Dubai Customs publishes (HS Code Master): KGAC's own
  copy answers only from Kuwait.
- The heading, group and subheading names: the WCO's Harmonized System 2022 nomenclature, chapter by chapter.
- What is Kuwait's own on each line (duty, unit, the agencies whose release it needs, KGAC's prohibition marks, PAI's
  conformity decree, KGAC's short line names): the copy of KGAC's tariff the file already holds (hscode-kw.com).

Where the GCC tariff has a line under an HS 2022 subheading Kuwait's copy lacks, the line is added with the GCC
tariff's duty, unit and text, and the agencies and marks of the Kuwaiti line named in ADDED, until KGAC's own line is
read; the file lists them under "added". Lines of the copy that aren't lines of the tariff are retired, and lines whose
marks the copy lost when HS 2022 divided a subheading take their neighbours' ("retired", "corrected"). Where Kuwait's
law marks a line the copy leaves unmarked, the mark is added with the instruments behind it ("marked"). The last four
digits are each state's own, so where the two differ under a subheading both hold (manuka honey, SKD vehicles), Kuwait's
lines stay.

Needs Python 3.10+, PyMuPDF and openpyxl.
"""
import argparse, json, os, re, sys, urllib.request
from pathlib import Path

sys.path.insert(0, os.path.dirname(__file__))
import wco  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
FILE = ROOT / "web" / "public" / "data" / "kw-tariff.json"
UA = {"User-Agent": "Mozilla/5.0 (X11; Linux x86_64) Chrome/120 Sila-tariff"}
WCO_INDEX = "https://www.wcoomd.org/en/topics/nomenclature/instrument-and-tools/hs-nomenclature-2022-edition/hs-nomenclature-2022-edition.aspx"
GCC_FILE = "https://www.dubaicustoms.gov.ae/en/PoliciesAndNotices/Documents/HSCodeMaster-v3.3customers.xlsx"
RETRIEVED = "20 Oct 2026"

# HS 2022 lines Kuwait's copy lacks, each with the Kuwaiti line whose agencies and marks it carries meanwhile: the line
# that held the goods before HS 2022 moved them (the WCO's correlation tables), else the line beside them
ADDED = {
    # fish, crustacean and mollusc flours fit for human consumption, out of 03.05-03.07 into 03.09: as dried fish
    "030910000000": "030520000000", "030990100000": "030520000000", "030990900000": "030520000000",
    # nicotine and nicotine-free products for inhalation without combustion: as the heated tobacco of 2404.11
    "240412110000": "240411900000", "240412120000": "240411900000", "240412210000": "240411900000",
    "240412220000": "240411900000", "240412310000": "240411900000", "240412320000": "240411900000",
    "240419000000": "240411900000",
    # oral, transdermal and other nicotine products, not for quitting: as the lines beside them
    "240491300000": "240491910000", "240491990000": "240491910000", "240492990000": "240492910000",
    "240499900000": "240499300000",
    # MDF of a density over 0.5 but not over 0.8 g/cm3: as MDF over 0.8
    "441193000000": "441192000000",
    # machines for additive manufacturing, into 84.85 from the machine tools (84.63), plastics machinery (84.77),
    # mineral-working machinery (84.74) and other machines (84.79)
    "848510000000": "846390000000", "848520000000": "847780000001", "848530000000": "847480000001",
    "848580000000": "847989999999", "848590000000": "847790000000",
}
# the Arabic of the two HS 2022 headings Kuwait's copy lacks, in the words of their lines in the GCC tariff
NEW_HEADINGS_AR = {
    "0309": "دقيق وسميد وكريات مكتلة من أسماك أو قشريات أو رخويات أو غيرها من لافقاريات مائية، صالحة للاستهلاك البشري.",
    "8485": "آلات للتصنيع الإضافي (للطباعة ثلاثية الأبعاد).",
}
UNITS = {"Kilograms": "kg", "Pieces/Units": "unit", "Liters": "litre"}
# Kuwait's units the compile step leaves in Arabic, in English (the GCC tariff's statistical unit on the same lines)
UNIT_EN = {"المتر المكعب": "m³", "M3(*)": "m³", "وحدتين": "pairs", "1000 قطعة": "1,000 pieces", "وحدة تغليف": "packages"}
# lines of Kuwait's copy that aren't lines of the tariff: a catch-all beside the lines that divide it, a subheading HS 2022
# hasn't (the GCC tariff has neither)
RETIRED = {
    "292429000000": "2924.29 is divided into 2924.29.10-.90 in the same copy; the undivided line overlaps them",
    "780423999999": "HS 2022 has no subheading 7804.23 (lead powders and flakes are 7804.20, which the copy also holds)",
}
# marks Kuwait's law sets on lines KGAC's copy leaves without them (docs/build/REGULATORY-GAPS.md): the agencies and the
# prohibition added, and the instruments behind them (web/src/lib/sila/law.ts); the file keeps the instruments under "marked"
POPS = ["stockholm-2001", "rotterdam-1998", "kgac-instr-12-2008"]
MARKED = {
    # the pesticides of Subheading Note 1 to Chapter 38 (the Rotterdam and Stockholm substances): the Environment Public
    # Authority's chemical safety, as KGAC sends the same substances as chemicals (29.03, 29.10, 29.14) and in mixtures
    # (38.24.81 to .89)
    "380852000000": ([30], [], POPS),
    "380859000000": ([30], [], POPS),
    # articles of asbestos fibres other than crocidolite: barred like crocidolite's (6812.80) and every other asbestos
    # line (Ministerial Decree 26/1995 bars asbestos and every product made with it)
    **{c: ([99], [99], ["kw-decree-26-1995"]) for c in ["681291000001", "681291000002", "681291000003", "681291000004", "681299000001", "681299000002", "681299009999"]},
    # fireworks: the Ministry of Interior, whose security approval they need to be imported, stored and used, as KGAC
    # sends the explosives of 36.02 and 36.03 to it
    **{c: ([8], [], ["moi-fireworks-2025"]) for c in ["360410100000", "360410200000", "360490000000"]},
    # the lines Customs Instruction 26/2026 lists under the Ministry of Health's Occupational Health Department (tobacco
    # and its substitutes, nicotine products, electronic smoking devices) that KGAC's copy leaves without the Ministry
    **{c: ([4], [], ["kgac-instr-26-2026"]) for c in ["240399210000", "382499999999", "854340100000", "854340200000", "854340300000", "854340900000"]},
}
# lines whose marks Kuwait's copy lost when HS 2022 divided a subheading: the marks of the lines beside them
CORRECTED = {
    # wine in containers over 2 l but not over 10 l, split out of 2204.29 by HS 2022: barred like every other wine line
    # (Kuwait's Penal Code, Art. 206, bars importing alcoholic drinks)
    "220422000000": "220421000000",
}


def fetch(url, path: Path):
    if not path.exists():
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=180).read())
    return path


def sources(cache: Path):
    index = fetch(WCO_INDEX, cache / "wco" / "index.html").read_text("utf-8", "ignore")
    for p in sorted(set(re.findall(r"/-/media/[^\"]*/2022/\d{4}_2022e\.pdf", index))):
        fetch(f"https://www.wcoomd.org{p}?la=en", cache / "wco" / "pdf" / p.rsplit("/", 1)[1])
    return cache / "wco" / "pdf", fetch(GCC_FILE, cache / "gcc" / "HSCodeMaster.xlsx")


def gcc_lines(xlsx: Path):
    import openpyxl
    ws = openpyxl.load_workbook(xlsx, read_only=True).worksheets[0]
    out = {}
    for i, r in enumerate(ws.iter_rows(values_only=True)):
        if i == 0 or not r[1]:
            continue
        code = str(r[1]).strip()
        tidy = lambda x: re.sub(r"\s+", " ", str(x or "")).strip()
        duty = float(r[5]) if r[5] not in (None, "") else None
        # an Arabic cell that holds English (9405.42) is no Arabic name
        ar = tidy(r[2]) if re.search(r"[\u0600-\u06ff]", str(r[2] or "")) else ""
        out[code] = {"en": tidy(r[3]), "ar": ar, "unit": tidy(r[4]), "duty": int(duty) if duty is not None and duty.is_integer() else duty}
    return out


# a KGAC line name with too few words of its own to say what the goods are ("Other", "Of steel", "coal powder", "غيرها"):
# the GCC tariff's whole description says it. Names with words of their own keep them: the GCC text has its slips
# (9405.42's English reads "other than designed for LED", the opposite of the line), so it fills only what is empty.
def thin(x: str, ar=False):
    x = re.sub(r"^(غيرها|غيره|أخرى|أخر)(\s+من)?[\s،,:]*" if ar else r"^others?\b[,:\s]*", "", x, flags=re.I)
    return len([w for w in x.split() if len(re.sub(r"\W", "", w)) > (1 if ar else 2)]) < 3


def says_little(en: str, ar: str):
    return not en or not ar or thin(en) or thin(ar, True)


def wco_text(x: str):
    """The WCO's abbreviations written out as its own list defines them."""
    return x.replace("g.v.w.", "gross vehicle weight").replace("G.v.w.", "Gross vehicle weight")


def build(d: dict, wco_dir: Path, gcc: dict):
    heads, groups, subs = wco.names(wco_dir)
    # one unit, one English name: the compile step's Arabic-only units in English, the two cubic metres merged
    named = [[UNIT_EN.get(en, en), "المتر المكعب" if ar == "M3(*)" else ar] for en, ar in d["units"]]
    merged, at = [], {}
    for u in named:
        if u[0] not in at:
            at[u[0]] = len(merged)
            merged.append(u)
    for l in d["lines"]:
        l[4] = at[named[l[4]][0]]
    d["units"] = merged
    units = [u[0] for u in d["units"]]
    # the lines added on an earlier run are added again from their sources
    d["lines"] = [l for l in d["lines"] if l[0] not in d.get("added", {}) and l[0] not in RETIRED]
    kw = {l[0]: l for l in d["lines"]}
    for code, like in CORRECTED.items():
        kw[code][5], kw[code][6] = list(kw[like][5]), list(kw[like][6])
    for code, (agencies, prohibited, _) in MARKED.items():
        kw[code][5] = sorted(set(kw[code][5]) | set(agencies))
        kw[code][6] = sorted(set(kw[code][6]) | set(prohibited))
    for code, like in ADDED.items():
        g, k = gcc[code], kw[like]
        unit = units.index(UNITS[g["unit"]]) if UNITS.get(g["unit"]) in units else k[4]
        d["lines"].append([code, g["en"].rstrip("."), g["ar"].rstrip("."), g["duty"], unit, list(k[5]), list(k[6]), "", k[8]])
    d["lines"].sort(key=lambda l: l[0])
    d["added"], d["retired"], d["corrected"] = dict(ADDED), dict(RETIRED), dict(CORRECTED)
    d["marked"] = {code: law for code, (_, _, law) in MARKED.items()}
    used4 = {l[0][:4] for l in d["lines"]}
    used5 = {l[0][:5] for l in d["lines"]}
    used6 = {l[0][:6] for l in d["lines"]}
    # names: the WCO's, Arabic headings from KGAC's copy
    for h in sorted(used4):
        ar = d["headings"].get(h, ["", ""])[1] or NEW_HEADINGS_AR.get(h, "")
        d["headings"][h] = [wco_text(heads.get(h) or d["headings"].get(h, [""])[0]), ar]
    d["headings"] = {h: d["headings"][h] for h in sorted(used4)}
    d["subheadings"] = {s: wco_text(subs.get(s) or d["subheadings"].get(s, "")) for s in sorted(used6) if subs.get(s) or d["subheadings"].get(s)}
    d["groups"] = {g: wco_text(groups[g]) for g in sorted(used5) if g in groups}
    # each line's whole description in the GCC tariff, where KGAC's own words say little
    d["names"] = {}
    for l in d["lines"]:
        g = gcc.get(l[0])
        words = lambda x: re.sub(r"[^a-z0-9]+", " ", x.lower()).strip()
        if g and g["en"] and (l[0] in ADDED or says_little(l[1], l[2])) and words(g["en"]) not in ("other", "others", words(l[1])):
            d["names"][l[0]] = [g["en"], g["ar"]]
    d["source"]["tariff"] = (
        "Kuwait's integrated customs tariff, 12-digit, as published on hscode-kw.com (retrieved 2 Oct 2026; HS 2022's "
        "six new headings 4 Oct 2026): duty, unit, and the agencies whose release each line needs, by KGAC agency number")
    d["source"]["gcc"] = (
        "GCC Integrated Customs Tariff, 12-digit on HS 2022 (GCC Customs Union Authority, first edition December 2024; "
        "applied in Kuwait from 1 January 2025, KGAC Instruction 57/2024), as published by Dubai Customs (HS Code "
        f"Master v3.3, retrieved {RETRIEVED}): the code set and each line's whole description")
    d["source"]["hs"] = f"WCO Harmonized System nomenclature, 2022 edition (wcoomd.org, retrieved {RETRIEVED}): heading, group and subheading names"
    return d


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--cache", required=True, type=Path)
    a = ap.parse_args()
    wco_dir, xlsx = sources(a.cache)
    d = build(json.loads(FILE.read_text("utf-8")), wco_dir, gcc_lines(xlsx))
    FILE.write_text(json.dumps(d, ensure_ascii=False, separators=(",", ":")), "utf-8")
    print(f"{len(d['lines'])} lines, {len(d['added'])} added from the GCC tariff, {len(d['retired'])} retired, "
          f"{len(d['corrected'])} corrected, {len(d['marked'])} marked, {len(d['units'])} units, {len(d['subheadings'])} subheadings, "
          f"{len(d['groups'])} groups, {len(d['names'])} whole descriptions")


if __name__ == "__main__":
    main()
