"""The food lines Kuwait's tariff names chilled or frozen: the goods PAFN asks temperature records for (Resolution
6/2023, Art. 1: records of the transport temperature of chilled and frozen food; Art. 18.9).

    python3 scripts/regulation/cold_chain.py      # prints the codes for web/src/lib/sila/regulation/lists.ts COLD_CHAIN

- Meat (0201-0208) and fish (0302-0304) as the headings put them: fresh, chilled or frozen. PAFN's own text treats
  meat as chilled or frozen (Art. 23, the slaughter dates; Art. 31, the veterinary inspection of chilled meat).
- Headings the tariff names frozen: frozen vegetables (0710), frozen fruit (0811), frozen prepared vegetables (2004),
  frozen orange juice (2009.11); ice cream and edible ice (2105) are frozen by what they are.
- Everywhere else a line counts when its own description, else its subheading, names it chilled or frozen and no other
  state (live, dried, salted, smoked, in brine). Fruit and vegetables "fresh or chilled" don't count: Art. 1 sets fresh
  produce apart from produce kept chilled or frozen.
"""
import json, os, re

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
t = json.load(open(os.path.join(ROOT, "web", "public", "data", "kw-tariff.json")))
H, S, G = t["headings"], t["subheadings"], t["groups"]
FOOD = 2
WHOLE = ("0201", "0202", "0203", "0204", "0205", "0206", "0207", "0208", "0302", "0303", "0304", "0710", "0811", "2004", "200911", "2105")
STATE = re.compile(r"\b(chilled|frozen|fresh|dried|salted|smoked|brine|live|cooked|preserved)\b", re.I)
OTHER = re.compile(r"\b(dried|salted|smoked|brine|live|cooked|preserved)\b", re.I)


def named(text: str, produce: bool):
    """True/False when the text names a state, None when it names none."""
    x = re.sub(r"\bnot\s+frozen\b", "", text, flags=re.I)
    if not STATE.search(x):
        return None
    if OTHER.search(x):
        return False
    if re.search(r"\bfrozen\b", x, re.I):
        return True
    return bool(re.search(r"\bchilled\b", x, re.I)) and not produce


def is_cold(code: str, desc: str) -> bool:
    if code.startswith(WHOLE):
        return True
    produce = code[:2] in ("07", "08", "12")
    for text in (desc, S.get(code[:6], ""), G.get(code[:5], "")):
        v = named(text, produce)
        if v is not None:
            return v
    return False


food = [l for l in t["lines"] if FOOD in l[5]]
cold = {l[0] for l in food if is_cold(l[0], l[1])}


def compress(codes, universe):
    """The shortest prefixes that cover exactly these codes among the food lines."""
    out = []
    for c in sorted(codes):
        if any(c.startswith(p) for p in out):
            continue
        for n in (4, 6, 8, 10, 12):
            under = [u for u in universe if u.startswith(c[:n])]
            if all(u in codes for u in under):
                out.append(c[:n])
                break
    return out


if __name__ == "__main__":
    print(json.dumps(compress(cold, [l[0] for l in food])))
    print(len(cold), "lines")
    for l in food:
        if l[0] in cold and not l[0].startswith(WHOLE):
            print("  ", l[0], l[1][:70])
