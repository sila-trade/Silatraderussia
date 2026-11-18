"""Spell a few Arabic words of Kuwait's tariff lines as the language writes them (web/public/data/kw-tariff.json).

    python3 scripts/tariff/ar-spelling.py --check    # say what it would change, change nothing
    python3 scripts/tariff/ar-spelling.py            # apply

The Arabic of a line is the law's own text, and `en-from-ar.py` never touches it. The source drops the hamza on some
words, though, and Sila shows those names to Arabic readers as they are. The owner asked (8 November) for «أرفف» where
the source writes «ارفف» (kitchen shelves, 9403.20.50.00.02, and the other shelf lines): a spelling, never a change of
meaning. Each word here is a whole word, written as the language writes it; the meaning of no line changes, and the
search reads the two the same (tariff.ts folds «أ» into «ا»). Add a word only on the owner's word.
"""
import argparse, json, re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
FILE = ROOT / "web" / "public" / "data" / "kw-tariff.json"
SPELLING = {"ارفف": "أرفف"}


def spelt(text: str) -> str:
    for was, now in SPELLING.items():
        text = re.sub(rf"(?<![؀-ۿ]){was}(?![؀-ۿ])", now, text)
    return text


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--check", action="store_true", help="report only")
    args = ap.parse_args()
    data = json.loads(FILE.read_text(encoding="utf-8"))
    n = 0
    # a line's Arabic name (its third cell), and the whole description's Arabic (its second)
    for line in data["lines"]:
        if isinstance(line[2], str) and spelt(line[2]) != line[2]:
            n += 1
            line[2] = spelt(line[2])
    for code, nm in data.get("names", {}).items():
        if len(nm) > 1 and isinstance(nm[1], str) and spelt(nm[1]) != nm[1]:
            n += 1
            nm[1] = spelt(nm[1])
    print(f"{n} names to spell")
    if n and not args.check:
        FILE.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        print(f"written {FILE.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
