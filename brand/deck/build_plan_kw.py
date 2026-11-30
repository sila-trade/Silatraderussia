"""Sila for Kuwait: the value to each party and the economics, in the order of the Russian and Saudi decks.

Made only of slides that already exist, as they are, with their own sources: the Kuwait business plan (build_plan.py),
the deck for government (build_gov.py) and the deck for customs brokers (build_broker.py), the last two copied unchanged
from the Kuwait repository. Nothing is written here but the four section dividers, whose names and lines are the source
decks' own words, and whose lists are the titles of the slides that follow.

The order: summary; the problem; the platform; what the state gets; what importers and brokers get; the business model,
which is the business plan's, every slide of it (the go-to-market, the four steps, government contracts, the 2030
decision, what Kuwait gains, competition, pricing, Egypt, the revenue streams, the modelled revenue, the roadmap).
Workflow slides and hosting are left out: this deck is the value to each party and the economics.

    python3 build_plan_kw.py && NODE_PATH=$(npm root -g) DECK=plan-kw node render.js --previews
"""
import os
import re
import build_plan as P
import build_gov as G
import build_broker as K
from build_plan import NAVY, BODY, SEA, at

HERE = os.path.dirname(os.path.abspath(__file__))
SLIDES = []
DECKS = {"plan": P.SLIDES, "gov": G.SLIDES, "broker": K.SLIDES}


def take(deck, n):
    """slide n of a source deck, as it is"""
    SLIDES.append(DECKS[deck][n - 1])


def heading(deck, n):
    return re.search(r'class="h1"[^>]*>(.*?)</div>', DECKS[deck][n - 1][0]).group(1)


def section(head, line, slides):
    """a divider listing the slides that follow, then those slides"""
    rows = "".join(f'<p style="font-size:25px;line-height:1.35;font-weight:500;color:{NAVY};margin-top:{0 if k == 0 else 20}px">{heading(*s)}</p>'
                   for k, s in enumerate(slides))
    SLIDES.append((at(120, 0, 1680, f'<div style="height:1080px;display:grid;grid-template-columns:1fr 1.25fr;gap:100px;align-items:center">'
                                    f'<div><div style="font-size:84px;font-weight:600;line-height:1.08;color:{NAVY}">{head}</div>'
                                    f'<p style="margin-top:30px;font-size:30px;line-height:1.4;color:{BODY}">{line}</p></div>'
                                    f'<div style="border-left:3px solid {SEA};padding:8px 0 8px 56px">{rows}</div></div>'), "", None))
    for s in slides:
        take(*s)


# ================================================================================================= summary
take("plan", 1)                     # cover
take("plan", 2)                     # executive summary
# ================================================================================================= the problem
take("plan", 3)                     # 490,000 import files a year, with no shared place for their documents
take("gov", 4)                      # Kuwait's imports are slow, costly and checked too late
take("plan", 4)                     # Today, Kuwait first sees a sea or air import after it lands
take("plan", 5)                     # The paperwork costs traders money and the state duty
# ================================================================================================= the platform
take("plan", 7)                     # Sila connects every party to a shipment on one platform
take("plan", 12)                    # One ecosystem: what one party sends, every party uses
# ================================================================================================= the state
section("For the state", "Duty protected, trade faster and cheaper, and records that hold up",
        [("gov", 6), ("gov", 8), ("gov", 9), ("gov", 12), ("gov", 17), ("gov", 5), ("gov", 13)])
# ================================================================================================= importers and brokers
section("For importers and brokers", "Every client file, checked before you declare",
        [("plan", 11), ("broker", 3), ("broker", 8), ("broker", 10), ("broker", 11)])
# ================================================================================================= the business model
section("The business model", "Value, the mandate, brokerage optional, the customs system",
        [("plan", n) for n in range(13, 24)])

# ================================================================================================= render
def html(name="Sila for Kuwait: business plan"):
    """every slide exactly as its own deck draws it (build_plan.py's page frame)"""
    return P.html(SLIDES, name)


if __name__ == "__main__":
    with open(os.path.join(HERE, "plan-kw.html"), "w", encoding="utf-8") as f:
        f.write(html())
    print(len(SLIDES), "slides")
