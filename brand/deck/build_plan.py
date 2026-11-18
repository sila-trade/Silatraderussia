"""Sila business plan: a presentation that reads on its own.

Every slide states its point in the title and carries one visual that shows it, with short lines rather than
paragraphs. One sans (Inter), sentence-case titles, light ice slides, line icons, and the Blender crystal S on the cover.
Figures come from the research notes and are sourced on each slide: research/09 (financial potential), research/18
(government value), research/05 (north star), notes 13–14 (Kuwait) and the platform as built (docs/build/STATUS.md).
The strategy (value, then the mandate, brokerage made optional, the customs system in 2030, and government contracts
in parallel) and the first-month targets are the owner's; prices are shown as the costs they replace and as precedents.

    python3 build_plan.py && NODE_PATH=$(npm root -g) DECK=plan node render.js --previews

The Arabic deck is built from the same slides: every text from plan_ar.py, the layout mirrored right to left.

    DECK_LANG=ar python3 build_plan.py && NODE_PATH=$(npm root -g) DECK=plan-ar node render.js --previews
"""
import json, math, os, re

HERE = os.path.dirname(os.path.abspath(__file__))
IMG = "assets/img"
ICONS = json.load(open(os.path.join(HERE, "assets", "lucide.json"), encoding="utf-8"))
AR = os.environ.get("DECK_LANG") == "ar"
SVG_FONT = "PlexArabic, Inter" if AR else "Inter"

NAVY, INK, BODY, MUTED, FAINT = "#0b1d3b", "#3b5275", "#2c4266", "#5d7090", "#8a9ab3"
SEA, SEA_SOFT, LINE = "#2b5c9e", "#e6eef9", "#d9e4f2"
OK, OK_SOFT, BAD, BAD_SOFT = "#1b7f6b", "#e3f2ee", "#b83a48", "#fbecee"
PALE = "#9dbde6"
SLIDE_BG = "#eef3fa"


def mix(fg, a, bg=SLIDE_BG):
    """fg laid over bg at opacity a, as one solid colour: the PDF then needs no transparency"""
    f, b = ([int(h[i:i + 2], 16) for i in (1, 3, 5)] for h in (fg, bg))
    return "#" + "".join(f"{round(x * a + y * (1 - a)):02x}" for x, y in zip(f, b))


CARD_LINE = "#d2deee"
RULE_DARK = mix("#ffffff", .17, NAVY)

CSS = """
@font-face{font-family:"Inter";src:url(assets/fonts/inter-latin-400-static.ttf) format("truetype");font-weight:400}@font-face{font-family:"Inter";src:url(assets/fonts/inter-latin-500-static.ttf) format("truetype");font-weight:500}@font-face{font-family:"Inter";src:url(assets/fonts/inter-latin-600-static.ttf) format("truetype");font-weight:600}
@font-face{font-family:"Inter Display";src:url(assets/fonts/inter-display-400-static.ttf) format("truetype");font-weight:400}@font-face{font-family:"Inter Display";src:url(assets/fonts/inter-display-500-static.ttf) format("truetype");font-weight:500}@font-face{font-family:"Inter Display";src:url(assets/fonts/inter-display-600-static.ttf) format("truetype");font-weight:600}
*{box-sizing:border-box;margin:0;padding:0}
@page{size:1920px 1080px;margin:0}
body{background:#cfd8e6}
.slide{position:relative;width:1920px;height:1080px;overflow:hidden;font-family:Inter,sans-serif;color:%(NAVY)s;
  background:linear-gradient(180deg,#f3f7fc 0%%,#eaf1fa 100%%);page-break-after:always;break-after:page}
.hero{position:absolute;inset:0;width:100%%;height:100%%;object-fit:cover}
.h1{position:absolute;left:120px;top:84px;width:1680px;font-size:50px;font-weight:600;line-height:1.14}
.txt p{font-size:22px;line-height:1.5;color:%(BODY)s;margin:0 0 20px}
.txt p:last-child{margin-bottom:0}
.txt b{font-weight:600;color:%(NAVY)s}
.h3{font-size:23px;font-weight:600;color:%(NAVY)s;line-height:1.3}
.line{font-size:19px;line-height:1.45;color:%(BODY)s}
.small{font-size:17px;line-height:1.45;color:%(MUTED)s}
.num{font-weight:600;color:%(NAVY)s;line-height:1}
.card{background:#fff;border:1px solid %(CARD_LINE)s;border-radius:20px}
.dark{background:%(NAVY)s;border-color:%(NAVY)s}
.foot{position:absolute;left:120px;right:120px;bottom:38px;display:flex;justify-content:space-between;gap:40px;
  font-size:15px;line-height:1.4;color:%(FAINT)s}
.row{display:flex;align-items:flex-start;gap:14px}
table.t{border-collapse:collapse;width:100%%}
table.t th{text-align:left;font-size:18px;font-weight:600;color:%(MUTED)s;padding:0 24px 14px 0;border-bottom:2px solid %(LINE)s}
table.t td{vertical-align:top;font-size:19px;line-height:1.4;color:%(BODY)s;padding:17px 24px 17px 0;border-bottom:1px solid %(LINE)s}
table.t td:first-child{font-weight:600;color:%(NAVY)s}
""" % dict(NAVY=NAVY, BODY=BODY, MUTED=MUTED, FAINT=FAINT, LINE=LINE, CARD_LINE=CARD_LINE)
if AR:
    # Arabic set as the platform sets it (web/src/app/globals.css): IBM Plex Sans Arabic throughout, its own Latin for
    # digits and names so they sit at the Arabic's size, Inter only for the signs Plex lacks (≈, ←); lines balanced, and
    # more leading than English (see lead)
    ARABIC = "U+0600-06FF,U+0750-077F,U+0870-08FF,U+200C-200F,U+FB50-FDFF,U+FE70-FEFF"
    LATIN = ("U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,"
             "U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD")
    CSS += "".join(f'@font-face{{font-family:PlexArabic;src:url(assets/fonts/ibm-plex-sans-arabic-{sub}-{w}-normal.woff2) format("woff2");'
                   f'font-weight:{w};unicode-range:{rng}}}' for w in (400, 500, 600) for sub, rng in (("arabic", ARABIC), ("latin", LATIN)))
    CSS += ".slide{direction:rtl;font-family:PlexArabic,Inter,sans-serif}.h1{text-wrap:balance}.slide p,.slide div{text-wrap:pretty}"


def ic(name, size=28, color=SEA, sw=1.75):
    if AR:
        name = {"arrow-right": "arrow-left", "undo-2": "redo-2"}.get(name, name)
    parts = "".join("<{} {}/>".format(t, " ".join(f'{k}="{v}"' for k, v in a.items() if k != "key")) for t, a in ICONS[name])
    return (f'<svg width="{size}" height="{size}" viewBox="0 0 24 24" fill="none" stroke="{color}" stroke-width="{sw}" '
            f'stroke-linecap="round" stroke-linejoin="round" style="flex:none">{parts}</svg>')


def at(x, y, w, inner, style=""):
    return f'<div style="position:absolute;left:{x}px;top:{y}px;width:{w}px;{style}">{inner}</div>'


def title(t):
    return f'<div class="h1">{t}</div>'


def bubble(name, size=64, color=SEA, bg=SEA_SOFT):
    return (f'<div style="width:{size}px;height:{size}px;border-radius:50%;background:{bg};display:flex;align-items:center;'
            f'justify-content:center;flex:none">{ic(name, int(size * .5), color)}</div>')


def item(icon, head, line, color=SEA, bg=SEA_SOFT, size=52, hs=22, ls=19):
    """an icon, a short head and one line beside it"""
    return (f'<div class="row" style="gap:18px;align-items:flex-start">{bubble(icon, size, color, bg)}'
            f'<div style="padding-top:{max(0, (size - hs * 1.3) / 2 - 2):.0f}px"><div style="font-size:{hs}px;font-weight:600;line-height:1.3;color:{NAVY}">{head}</div>'
            f'<p style="font-size:{ls}px;line-height:1.45;color:{BODY};margin-top:4px">{line}</p></div></div>')


def tick(text, color=OK, size=19, fg=BODY, mt=14, glyph="check"):
    return f'<div class="row" style="margin-top:{mt}px;gap:12px">{ic(glyph, size + 3, color, 2.2)}<p style="font-size:{size}px;line-height:1.4;color:{fg}">{text}</p></div>'


def mark(h=44):
    return f'<img src="{IMG}/logo-emblem-mark.png" style="height:{h}px;width:auto" alt="">'


def svg(inner, mirror=True):
    """a drawing over the whole slide; in Arabic it is mirrored with the layout (text in it is placed by X instead)"""
    if AR and mirror:
        inner = f'<g transform="matrix(-1 0 0 1 1920 0)">{inner}</g>'
    return f'<svg width="1920" height="1080" style="position:absolute;left:0;top:0;overflow:visible">{inner}</svg>'


ARROW_DEFS = (f'<defs><marker id="ah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="8" markerHeight="8" orient="auto">'
              f'<path d="M0 0 L10 5 L0 10 z" fill="{FAINT}"/></marker>'
              f'<marker id="ahs" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="8" markerHeight="8" orient="auto">'
              f'<path d="M0 0 L10 5 L0 10 z" fill="{SEA}"/></marker>'
              f'<marker id="ahb" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="8" markerHeight="8" orient="auto">'
              f'<path d="M0 0 L10 5 L0 10 z" fill="{BAD}"/></marker></defs>')


SLIDES = []


def slide(body, src="", hero=None):
    SLIDES.append((body, src, hero))


# ================================================================================================= 1 cover
COVER = os.environ.get("COVER", "film")
COVER_TEXT = ('<div style="font-size:84px;font-weight:600;line-height:1.05">Business plan</div>'
              f'<p style="margin-top:30px;font-size:36px;line-height:1.3;font-weight:500;color:{NAVY}">Trade and customs on one platform</p>'
              f'<p style="margin-top:14px;font-size:27px;line-height:1.45;color:{INK};max-width:860px">The companies, brokers, banks, customs and agencies around every shipment, connected.</p>')
if COVER == "film":
    # the website's film: its glass letters stand on the sea below, so the words sit in the sky above them (in Arabic too:
    # the sky is light only on the left, so the Arabic ends where the letters end instead of moving to the right)
    slide(f"""
{at(880, 64, 920, COVER_TEXT) if AR else at(120, 64, 1100, COVER_TEXT)}
""", hero="cover-film.jpg")
else:
    slide(f"""
{at(120, 110, 600, f'<div style="display:flex;align-items:center;gap:16px">{mark(52)}<span style="font-size:34px;font-weight:600;">Sila</span></div>')}
{at(120, 380, 1000, COVER_TEXT)}
""", hero="hero-emblem-right.jpg")

# ================================================================================================= 2 executive summary
EXEC = [
    ("Sila is a trade and customs platform.", "It puts everyone around a shipment into one ecosystem: importers, exporters, forwarders, shipping agents, brokers, banks, customs and the approving agencies. Each document is sent once by its source, checked, and used by every party that needs it. Customs and the agencies see each import at or before departure, so they plan their inspections and tests before the goods arrive."),
    ("The problem.", "Kuwait's KD 11.7bn of imports a year clear on documents passed around by e-mail, WhatsApp and courier. Customs sees most files only at the declaration, after the goods have landed."),
    ("The product works end to end,", "from a company's registration to the declaration. Everyone in Kuwait uses it free, so it is adopted quickly. Sila earns from the mandate, the declarations it files and the customs system contract."),
    ("The plan.", "Give customs and the agencies so much value that in 2027 a customs instruction makes Sila the mandatory pre-arrival system for imports, as CargoX is in Egypt, and lets Sila file declarations itself: half of all declarations by 2028. Kuwait then contracts Sila to build its new customs system, in service in 2030, maintained and supported by Sila; the state keeps its fees."),
]


def tile(big, text, color=NAVY):
    return (f'<div class="card" style="padding:28px 30px;display:flex;flex-direction:column;justify-content:center">'
            f'<div class="num" style="font-size:44px;color:{color}">{big}</div><p style="font-size:18px;line-height:1.45;color:{BODY};margin-top:14px">{text}</p></div>')


PATH = [("Value", "Free for everyone in Kuwait, for quick adoption"),
        ("Mandate, 2027", "Sila becomes the mandatory pre-arrival system"),
        ("Brokerage optional, 2027", "Sila files declarations itself"),
        ("The customs system, 2030", "Built under contract; maintained and supported by Sila")]


def path_strip(x, y, w, h=118):
    gap = 44
    bw = (w - gap * (len(PATH) - 1)) / len(PATH)
    out = []
    for i, (head, line) in enumerate(PATH):
        last = i == len(PATH) - 1
        bx = x + i * (bw + gap)
        out.append(at(round(bx), y, round(bw), f'<div class="card{" dark" if last else ""}" style="height:{h}px;padding:20px 24px;display:flex;flex-direction:column;justify-content:center">'
                                              f'<div style="font-size:21px;font-weight:600;color:{"#fff" if last else NAVY}">{head}</div>'
                                              f'<p style="font-size:17px;line-height:1.4;color:{PALE if last else BODY};margin-top:6px">{line}</p></div>'))
        if not last:
            out.append(at(round(bx + bw + 8), y + h // 2 - 14, 28, ic("arrow-right", 28, SEA, 2.2)))
    out.append(at(x, y + h + 16, w, f'<div style="height:48px;border-radius:14px;background:{SEA_SOFT};border:1px solid {mix(SEA, .2, SEA_SOFT)};display:flex;align-items:center;gap:12px;padding:0 22px">'
                                    f'{ic("landmark", 22, SEA)}<span style="font-size:18px;color:{NAVY}"><b style="font-weight:600">In parallel, from launch:</b> government technology contracts, from customs to any government system</span></div>'))
    return "".join(out)


slide(f"""
{title("Executive summary")}
{at(120, 192, 880, '<div class="txt">' + "".join(f'<p style="font-size:21px"><b>{h}</b> {t}</p>' for h, t in EXEC) + '</div>')}
<div style="position:absolute;left:1060px;top:196px;width:740px;height:510px;display:grid;grid-template-columns:1fr 1fr;grid-template-rows:1fr 1fr;gap:22px">
 {tile("KD 11.7bn", "of imports a year, their documents passed around by e-mail, WhatsApp and courier")}
 {tile("≈ 490k", "import files a year, each through a licensed customs broker")}
 {tile("At departure", "customs and the agencies see each import at or before departure for Kuwait", SEA)}
 {tile("≈ KD 16m", "a year of revenue by 2030 on the plan; about KD 18m by 2035")}
</div>
{path_strip(120, 780, 1680)}
""", src="Imports: CSB via Al-Rai (18 Mar 2025). Files: research 09 §2.2. The customs system&#39;s BOT contract of 9 Feb 2005: note 14 §1.1. Revenue: the plan&#39;s model (slide 22).")

# ================================================================================================= 3 market
def stat(big, label, note, size=50):
    return (f'<div class="card" style="padding:30px 32px"><div class="num" style="font-size:{size}px">{big}</div>'
            f'<div style="font-size:20px;font-weight:600;margin-top:18px">{label}</div><p class="small" style="margin-top:6px">{note}</p></div>')


MODES = [("Sea", 195, SEA, "ship"), ("Air", 125, "#5b86c4", "plane"), ("Land", 170, "#9ab6dd", "truck")]
mode_total = sum(m[1] for m in MODES)
mode_bar = "".join(f'<div style="width:{v / mode_total * 100:.2f}%;height:140px;background:{c};display:flex;align-items:center;gap:12px;padding:0 24px;color:#fff;font-size:24px;font-weight:600">{ic(i, 26, "#fff")}{n} {v}k</div>' for n, v, c, i in MODES)
WHO = [("file-check", "300–800", "customs broker offices"), ("anchor", "14", "shipping agents approved by KPA"),
       ("landmark", "20", "banks: 9 Kuwaiti and 11 foreign branches"), ("flask-conical", "16", "authorities that approve imports")]

slide(f"""
{title("490,000 import files a year, with no shared place for their documents")}
<div style="position:absolute;left:120px;top:196px;width:1680px;display:grid;grid-template-columns:repeat(4,1fr);gap:24px">
 {stat("KD 11.7bn", "Imports, 2024", "About KD 13.0bn in 2025")}
 {stat("≈ 490k", "Brokered import files a year", "Each with a full document set")}
 {stat("895,963", "Containers (TEU), 2024", "Shuwaikh 613k · Shuaiba 283k")}
 {stat("189,500 t", "Air cargo landed, 2024", "At Kuwait International Airport")}
</div>
{at(120, 452, 1000, f'<div class="card" style="padding:34px 36px;height:452px;display:flex;flex-direction:column"><div class="h3">Import files a year, by mode</div>'
    f'<p class="small" style="margin-top:4px">Estimate for a normal year</p>'
    f'<div style="display:flex;margin-top:30px;border-radius:14px;overflow:hidden">{mode_bar}</div>'
    f'<div style="margin-top:auto">{tick("Each is filed in the customs system by a licensed customs broker.", SEA, 19, BODY, 0)}'
    f'{tick("KGAC publishes no count: 490,000 is triangulated from containers, air tonnage and trucks.", SEA, 19, BODY)}</div></div>')}
{at(1160, 452, 640, f'<div class="card" style="padding:34px 36px;height:452px;display:flex;flex-direction:column;justify-content:space-between"><div class="h3">Who does the work</div>'
    + "".join(f'<div class="row" style="align-items:center;gap:18px">{bubble(i, 52)}<div><span style="font-size:24px;font-weight:600;color:{NAVY}">{a}</span> <span style="font-size:19px;color:{BODY}">{b}</span></div></div>' for i, a, b in WHO)
    + '</div>')}
""", src="CSB via Al-Rai (18 Mar 2025) and Times Kuwait; KPA; DGCA; research 09 §2.1–2.2 and report 2; note 14 §1.3, §2.3; banks: CBK, banking system structure (30 Sep 2025); authorities: research 25.")

# ================================================================================================= 4 today's system
# Slides 4 and 11 share one journey, so the second reads as the first transformed: what happens before the goods leave,
# while they are at sea, and once they land.
JX = [120, 660, 1260, 1800]


def journey_axis(y=196, sea_label="At sea, for weeks", sea_color=FAINT):
    pts = [("Order", JX[0], "left"), ("Departure", JX[1], "center"), ("Arrival", JX[2], "center"), ("Release", JX[3], "right")]
    wave = "M{} {} ".format(JX[1] + 14, y) + " ".join(f"q 15 {-9 if k % 2 == 0 else 9} 30 0" for k in range((JX[2] - JX[1] - 28) // 30))
    shapes = (f'<line x1="{JX[0]}" y1="{y}" x2="{JX[1]}" y2="{y}" stroke="{FAINT}" stroke-width="2"/>'
              f'<path d="{wave}" fill="none" stroke="{sea_color}" stroke-width="2"/>'
              f'<line x1="{JX[2]}" y1="{y}" x2="{JX[3]}" y2="{y}" stroke="{FAINT}" stroke-width="2"/>'
              + "".join(f'<circle cx="{x}" cy="{y}" r="7" fill="#fff" stroke="{INK}" stroke-width="2.5"/>' for _, x, _a in pts))
    out = [svg(shapes)]
    for name, x, align in pts:
        left = x if align == "left" else x - 200 if align == "right" else x - 100
        out.append(at(left, y + 16, 200, f'<div style="font-size:18px;font-weight:600;color:{INK};text-align:{align}">{name}</div>'))
    out.append(at((JX[1] + JX[2]) // 2 - 200, y - 40, 400, f'<div style="font-size:17px;font-weight:500;color:{sea_color};text-align:center">{sea_label}</div>'))
    return "".join(out)


def journey_col(x1, x2, head, events, color, bg, card="card", style=""):
    rows = "".join(f'<div style="padding:18px 0;border-top:1px solid {LINE}">{item(i, h, t, color, bg, 44, 20, 17)}</div>' for i, h, t in events)
    return at(x1, 268, x2 - x1, f'<div class="{card}" style="height:560px;padding:24px 28px;{style}"><div class="h3" style="font-size:22px;margin-bottom:6px">{head}</div>{rows}</div>')


def journey_band(icon, text, color, bg):
    return at(120, 856, 1680, f'<div style="min-height:72px;border-radius:14px;background:{bg};border:1px solid {mix(color, .22, bg)};display:flex;align-items:center;gap:16px;padding:14px 26px">'
                              f'{ic(icon, 26, color)}<span style="font-size:20px;line-height:1.4;color:{NAVY}">{text}</span></div>')


TODAY_BEFORE = [("mail", "Scans by e-mail and WhatsApp", "The supplier, forwarder and bank each send a piece; nobody holds the whole set."),
                ("scan-line", "Nothing is checked", "Not against each other, Kuwait's rules or their source: a forged certificate looks genuine.")]
TODAY_AFTER = [("pen-tool", "Retyped into the customs system", "The broker keys in the documents&#39; data; customs and the agencies see the import for the first time."),
               ("flask-conical", "The agencies plan only now", "Inspection at the port, samples to the lab; the goods wait for the results."),
               ("file-x", "Problems surface now", "A missing or wrong certificate is fetched from abroad while the goods wait; food can be seized for it.")]
AT_SEA_EMPTY = (f'<div style="height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:0 30px">'
                f'{bubble("hourglass", 84, BAD, BAD_SOFT)}'
                f'<div style="font-size:24px;font-weight:600;color:{NAVY};margin-top:26px">Nobody in Kuwait has the documents</div>'
                f'<p style="font-size:19px;line-height:1.45;color:{BODY};margin-top:12px">Customs and the agencies don&#39;t know the goods are coming. The sea manifest is due 36 hours after the ship arrives.</p></div>')

slide(f"""
{title("Today, Kuwait first sees a sea or air import after it lands")}
{journey_axis()}
{journey_col(JX[0], JX[1] - 20, "Before departure", TODAY_BEFORE, BAD, BAD_SOFT)}
{at(JX[1] + 20, 268, JX[2] - JX[1] - 40, f'<div style="height:560px;border-radius:20px;border:2px dashed {mix(BAD, .35)};background:{mix("#ffffff", .55)}">{AT_SEA_EMPTY}</div>')}
{journey_col(JX[2] + 20, JX[3], "After arrival", TODAY_AFTER, BAD, BAD_SOFT)}
{journey_band("hourglass", "Problems are found after landing, when they are slowest and dearest to fix. Demurrage runs from day 6: KD 10–20 a box a day.", BAD, BAD_SOFT)}
""", src="GCC Common Customs Law Art. 30(e) (manifest within 36 hours of the ship entering port; note 14); KGAC import workflow and the customs system (note 14 §1); PAFN Resolution 6/2023 Art. 54; Maersk Kuwait import tariff.")

# ================================================================================================= 5 cost today
TRADER = [("KD 10–20", "Demurrage per box per day after 5 free days; <span style=\"white-space:nowrap\">KD 40–80</span> after day 21"),
          ("KD 30", "Per discrepant presentation at the bank, while the supplier's payment waits"),
          ("KD 30–100", "The broker's fee per sea declaration"),
          ("KD 15–50", "The broker's fee per air, land or export declaration")]
STATE = [("KD 240m", "Customs revenue a year, assessed on scans nobody verified at their source (KD 201m in ten months of 2023/24)"),
         ("KD 2.6bn", "Imports a year from GCC and Arab states, duty free only on a genuine certificate of origin"),
         ("+13%", "Egypt&#39;s customs revenue once documents came before the goods, as its single-window operator reported"),
         ("4 of 11", "FATF outcomes rated low in Kuwait&#39;s 2024 evaluation; unverified invoices are a laundering channel")]

def cost_rows(rows):
    return "".join(f'<div style="display:grid;grid-template-columns:{280 if AR else 220}px 1fr;gap:24px;align-items:center;padding:14px 0;border-top:1px solid {LINE}"><div class="num" style="font-size:36px;color:{BAD}">{a}</div><p style="font-size:19px;line-height:1.45;color:{BODY}">{b}</p></div>' for a, b in rows)


slide(f"""
{title("The paperwork costs traders money and the state duty")}
<div style="position:absolute;left:120px;top:196px;width:1680px;height:770px;display:grid;grid-template-columns:1fr 1fr;gap:40px">
 <div class="card" style="padding:36px 40px;display:flex;flex-direction:column">
  <div class="row" style="align-items:center;gap:16px">{bubble("banknote", 56, BAD, BAD_SOFT)}<div class="h3" style="font-size:26px">What traders pay</div></div>
  <div style="margin-top:12px;flex:1;display:flex;flex-direction:column;justify-content:space-around">
  {cost_rows(TRADER)}
  </div>
  <p style="font-size:19px;line-height:1.45;color:{NAVY};font-weight:500;padding-top:18px;border-top:1px solid {LINE}">One container released ten days late pays KD 100–200 in demurrage alone.</p>
 </div>
 <div class="card" style="padding:36px 40px;display:flex;flex-direction:column">
  <div class="row" style="align-items:center;gap:16px">{bubble("landmark", 56, BAD, BAD_SOFT)}<div class="h3" style="font-size:26px">What the state loses</div></div>
  <div style="margin-top:12px;flex:1;display:flex;flex-direction:column;justify-content:space-around">
  {cost_rows(STATE)}
  </div>
  <p style="font-size:19px;line-height:1.45;color:{NAVY};font-weight:500;padding-top:18px;border-top:1px solid {LINE}">None of it is checked before the goods land.</p>
 </div>
</div>
""", src="Maersk Kuwait import tariff; RCL (8 Dec 2023) and Emirates Line local charges; NBK fee structure; broker fees: research 09 §2.3; customs revenue: Ministry of Finance via Times Kuwait (3 Apr 2024); imports by partner: UN Comtrade, Kuwait 2024; Egypt: WCO News 99 (2022); FATF mutual evaluation of Kuwait (2024).")

# ================================================================================================= 6 why now
EVENTS = [("2 Jan 2026", "The GCC customs link goes live, carrying declaration data between GCC customs", "Sila carries every other origin, in every mode"),
          ("13 May 2026", "Kuwait starts pre-clearing land imports (Instruction 24/2026)", "Sila brings the same review to sea and air, at or before departure"),
          ("June 2026", "KGAC names pre-clearance, risk targeting and information-sharing as its agenda", "Sila for Customs gives customs these: files ranked by what the checks found, checked values and origin"),
          ("1 Aug 2026", "Saudi Arabia and Kuwait agree to exchange customs data at Al Khafji and Al Ruqai, so clearance can start before trucks reach the border", "Sila is built to work beside government links, not compete with them"),
          ("Today", "Kuwait has no layer that checks trade documents, sent by their issuers, before sea and air goods arrive", "Sila is that layer: one file per shipment, each document sent by its issuer and checked"),
          ("About 2030", "The customs system's 25-year contract ends, with no successor tendered", "Sila offers to build the next customs system, under contract")]


def event_rows(y0=200):
    out = [at(120, y0, 1680, f'<div style="display:grid;grid-template-columns:190px 1fr 56px 1fr;gap:20px;font-size:17px;font-weight:600;color:{MUTED};padding-bottom:12px;border-bottom:2px solid {LINE}">'
                             f'<div>When</div><div>What is happening</div><div></div><div>What Sila builds for it</div></div>')]
    for i, (d, what, sila) in enumerate(EVENTS):
        last = i == len(EVENTS) - 1
        out.append(at(120, y0 + 50 + i * 120, 1680,
                      f'<div class="{"card dark" if last else "card"}" style="display:grid;grid-template-columns:190px 1fr 56px 1fr;gap:20px;align-items:center;padding:0 28px;height:104px">'
                      f'<div style="font-size:20px;font-weight:600;color:{PALE if last else SEA}">{d}</div>'
                      f'<p style="font-size:20px;line-height:1.4;color:{"#fff" if last else BODY}">{what}</p>'
                      f'<div>{ic("arrow-right", 28, PALE if last else SEA, 2.2)}</div>'
                      f'<p style="font-size:20px;line-height:1.4;font-weight:600;color:{"#fff" if last else NAVY}">{sila}</p></div>'))
    return "".join(out)


slide(f"""
{title("Kuwait's customs agenda points where Sila is built to go")}
{event_rows()}
""", src="note 14 §0–2: GCC customs link (2 Jan 2026), Instruction 24/2026 (13 May 2026), KGAC at the WCO Council (Times Kuwait, 28 Jun 2026), Saudi–Kuwait customs link (TradeArabia, 1 Aug 2026), KPA; the customs system&#39;s BOT contract (9 Feb 2005).")

# ================================================================================================= 7 the platform
HUB8 = [("building-complex", "Importers"), ("package", "Exporters"), ("ship", "Forwarders and carriers"), ("anchor", "Shipping agents"),
        ("landmark", "Banks"), ("flask-conical", "Approving agencies"), ("shield-check", "Customs"), ("file-check", "Customs brokers")]


def hub8(cx=520, cy=600, r=300):
    lines, nodes = [], []
    for i, (icon_name, name) in enumerate(HUB8):
        a = -math.pi / 2 + i * 2 * math.pi / len(HUB8)
        x, y = cx + r * math.cos(a), cy + r * math.sin(a)
        lines.append(f'<line x1="{cx}" y1="{cy}" x2="{x:.0f}" y2="{y:.0f}" stroke="{mix(SEA, .35)}" stroke-width="2"/>')
        lab = f'<div style="font-size:19px;font-weight:600;color:{NAVY};line-height:1.25">{name}</div>'
        bub = f'<div style="box-shadow:0 0 0 8px #f1f6fc;border-radius:50%;background:#fff">{bubble(icon_name, 76)}</div>'
        if y < cy - 10:
            nodes.append(at(x - 110, y - 74 - 26, 220, f'<div style="display:flex;flex-direction:column;align-items:center;text-align:center;gap:10px">{lab}{bub}</div>'))
        else:
            nodes.append(at(x - 110, y - 38, 220, f'<div style="display:flex;flex-direction:column;align-items:center;text-align:center;gap:10px">{bub}{lab}</div>'))
    centre = at(cx - 120, cy - 120, 240, f'<div style="width:240px;height:240px;border-radius:50%;background:{NAVY};display:flex;flex-direction:column;align-items:center;justify-content:center;box-shadow:0 0 0 14px {SEA_SOFT}">'
                f'<div style="color:#fff;font-size:44px;font-weight:600">Sila</div><div style="color:{PALE};font-size:19px;margin-top:8px">one platform</div></div>')
    return svg("".join(lines)) + "".join(nodes) + centre


FACTS = [("file-check", "One file per shipment", "Every party works from the same file and sees what its role needs."),
         ("badge-check", "Verified at the source", "Each party sends its own documents; rules check each one as it comes in."),
         ("shield-check", "Customs and agencies early", "They see each import at or before departure; their decisions stay in their own systems."),
         ("globe", "Any mode, any origin", "Sea, air and land, from any country; nothing to integrate."),
         ("banknote", "Any payment terms", "Open account, collection or letter of credit; a bank joins only where one is involved.")]

slide(f"""
{title("Sila connects every party to a shipment on one platform")}
{hub8()}
{at(1120, 214, 680, "".join(f'<div style="margin-bottom:{0 if i == len(FACTS) - 1 else 34}px">{item(a, b, c, size=58, hs=24, ls=20)}</div>' for i, (a, b, c) in enumerate(FACTS)))}
""", src="The Sila platform as deployed, October 2026, with live end-to-end runs by sea (credit and collection), air and land (research 07, 22; docs/build/STATUS.md).")

# ================================================================================================= 8 checks
CHECK3 = [("copy", "Do the documents agree?", ["Weights, packages and values across invoice, packing list and transport document",
                                                "Parties, ports and dates against the file", "A credit's amounts, dates and the documents it calls for"]),
          ("book-open", "Does the import follow the rules?", ["Tariff code, duty, approvals and prohibitions for every line",
                                                              "Origin, and every duty-free claim backed by its certificate", "Values against Kuwait's own imports of the product"]),
          ("search", "Is it genuine?", ["Invoices and numbers already used on other files", "The export declaration against the invoice",
                                        "Every party screened against sanctions lists and registries"])]
# the Arabic lines are shorter, so the cards keep the English height and the gap to the row below
CHECK_H = ";min-height:355px" if AR else ""

slide(f"""
{title("Each document is checked against the others and the law")}
<div style="position:absolute;left:120px;top:196px;width:1680px;display:grid;grid-template-columns:repeat(3,1fr);gap:28px">
{"".join(f'<div class="card" style="padding:34px 34px 30px{CHECK_H}"><div class="row" style="align-items:center;gap:16px">{bubble(i, 56)}<div class="h3" style="font-size:24px">{h}</div></div>'
         + "".join(tick(t, OK, 20, BODY, 22) for t in lines) + '</div>' for i, h, lines in CHECK3)}
</div>
{at(120, 610, 1680, '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:28px">' + "".join(
    f'<div style="padding:0 6px">{item(i, h, t, size=52, hs=21, ls=18)}</div>' for i, h, t in [
        ("scale", "Fixed rules, written from the law", "Each rule cites the article it comes from; the same file always gets the same answer."),
        ("shield-check", "Customs sees every result", "Customs and the agencies see the checks on each file shared with them, and the rule behind each, before arrival."),
        ("refresh-cw", "Rules kept current", "Sila is built to read the government sources weekly; a change becomes a new version of the rule.")]) + '</div>')}
{at(120, 770, 1680, f'<div class="card" style="padding:28px 34px;display:flex;align-items:center;gap:20px;background:{SEA_SOFT};border-color:{mix(SEA, .2, SEA_SOFT)}">{ic("circle-check", 30, OK)}'
    f'<p style="font-size:21px;color:{NAVY}">A failed check goes back to the document&#39;s sender with exactly what to correct, so it can be fixed before the goods leave.</p></div>')}
""", src="research 15 (tariff checks), 18 §7–9 (value, origin, export declaration), 25 (regulatory corpus); the rules core in the platform.")

# ================================================================================================= 9 evidence
CHAIN = [("file-plus", "Sent", "By its issuer"), ("hash", "Fingerprinted", "On arrival"),
         ("file-pen-line", "Signed", "Every binding act"), ("link", "Chained", "Events in order"),
         ("blocks", "Sealed", "In batches, for a public chain"), ("badge-check", "Verified", "By anyone, by number or copy")]


def chain_strip(y=206):
    w, gap, x0 = 252, 33, 120
    arrows = svg(ARROW_DEFS + "".join(f'<line x1="{x0 + i * (w + gap) + w + 3}" y1="{y + 110}" x2="{x0 + (i + 1) * (w + gap) - 5}" y2="{y + 110}" stroke="{SEA}" stroke-width="2" marker-end="url(#ahs)"/>' for i in range(5)))
    cards = "".join(at(x0 + i * (w + gap), y, w, f'<div class="card" style="padding:30px 20px;height:210px;text-align:center;display:flex;flex-direction:column;align-items:center">{bubble(i_, 64)}'
                                                  f'<div style="font-size:22px;font-weight:600;margin-top:18px">{h}</div><p class="small" style="margin-top:6px;font-size:18px">{t}</p></div>')
                    for i, (i_, h, t) in enumerate(CHAIN))
    return arrows + cards


PROOF = [("shield-check", "For customs", "Verify a document from Sila by its number or the copy received: who sent it, and whether it has changed since."),
         ("gavel", "For banks and courts", "Who signed what, and when, provable from the record itself."),
         ("user-check", "For everyone", "Every party screened against sanctions lists, again whenever a list changes; importers verified before they act.")]

slide(f"""
{title("Every document and every act on Sila can be proven")}
{chain_strip()}
<div style="position:absolute;left:120px;top:500px;width:1680px;display:grid;grid-template-columns:repeat(3,1fr);gap:28px">
{"".join(f'<div class="card" style="padding:36px 36px;height:270px;display:flex;flex-direction:column">{bubble(i, 60)}<div class="h3" style="font-size:25px;margin-top:22px">{h}</div><p class="line" style="font-size:20px;margin-top:10px">{t}</p></div>' for i, h, t in PROOF)}
</div>
{at(120, 830, 1680, f'<p style="font-size:21px;line-height:1.5;color:{BODY}">A changed or deleted record shows, because each one is chained to those before it; once the batches go to a public chain, that holds against Sila too. The evidence outlives any one system, so it can carry into the customs system of 2030.</p>')}
""", src="The Sila platform as deployed: evidence ledger, Merkle batches and anchoring, open verifier, signatures and daily sanctions screening (docs/build/STATUS.md; ADR 0009, 0011, 0013).")

# ================================================================================================= 10 customs and agencies
# Two screens from the platform as it runs (the local server on the sample scenario, 15 Oct 2026): customs' pre-arrival
# desk, and the industry authority's plan for a shipment still at sea.
GOV6 = [("eye", "Imports before they leave", "Ranked by what needs attention, at each post"),
        ("coins", "Values and origin checked", "With the duty at stake on every file"),
        ("flask-conical", "The agencies plan ahead", "Inspections and samples set before arrival"),
        ("file-search", "Verify any document", "By its number or the copy received"),
        ("chart-no-axes-column", "A monthly integrity brief", "For the head of each post"),
        ("monitor", "Nothing to integrate", "Every decision stays in their own systems")]


def screen(x, y, w, src, head, sub, ratio):
    if AR:
        src = src.replace(".jpg", "-ar.jpg")  # the same screen, taken with the platform in Arabic
    return at(x, y, w, f'<div style="font-size:21px;font-weight:600;color:{NAVY}">{head}</div><p style="font-size:17px;color:{MUTED};margin-top:4px">{sub}</p>'
                       f'<img src="{IMG}/{src}" style="display:block;width:{w}px;height:{round(w / ratio)}px;margin-top:14px;border-radius:12px;border:1px solid {CARD_LINE}" alt="">')


slide(f"""
{title("Customs and the agencies see imports before they leave")}
{screen(120, 190, 975, "screen-customs-desk.jpg", "Customs: every arriving import, ranked", "The pre-arrival desk: a reused invoice, a duty-free claim that fails, weights that disagree", 2311 / 1274)}
{screen(1135, 190, 665, "screen-agency-plan.jpg", "Industry authority: the plan, before arrival", "Port inspection set for a shipment still at sea", 1541 / 1246)}
<div style="position:absolute;left:120px;top:842px;width:1680px;display:grid;grid-template-columns:repeat(3,1fr);column-gap:28px;row-gap:22px">
{"".join(item(i, h, t, size=40, hs=18, ls=16) for i, h, t in GOV6)}
</div>
""", src="The Sila platform as it runs, on its sample files (15 Oct 2026); research 18 §3–§9; research 06; research 20 (the agency desks).")

# ================================================================================================= 11 the weeks at sea
WITH_BEFORE = [("send", "Each party sends its own documents", "Into one file, checked by rules as they come in."),
               ("undo-2", "Errors go back to their sender", "While the supplier can still fix them."),
               ("ban", "Bans and suspensions show first", "Goods Kuwait won't admit are flagged before loading, not after the voyage.")]
WITH_AT_SEA = [("shield-check", "Customs ranks every file", "Value and origin checked against the source documents."),
               ("flask-conical", "The agencies plan ahead", "Inspection and samples set and dated in their own systems; a warehouse release decided."),
               ("file-search", "What the plan needs comes from origin", "A missing certificate or a pre-shipment inspection report, not fetched while the goods wait."),
               ("file-text", "The declaration is prepared", "From the checked data, ready to file.")]
WITH_ARRIVAL = [("timer", "Ready to file", "The declaration is ready on arrival, with the inspection already planned."),
                ("badge-check", "Problems fixed at sea", "The goods leave the port on the plan made before arrival.")]

slide(f"""
{title("With Sila, the weeks at sea become working time")}
{journey_axis(sea_label="At sea: customs and the agencies at work", sea_color=SEA)}
{journey_col(JX[0], JX[1] - 20, "Before departure", WITH_BEFORE, OK, OK_SOFT)}
{journey_col(JX[1] + 20, JX[2] - 20, "At sea", WITH_AT_SEA, SEA, "#ffffff", style=f"background:{SEA_SOFT};border:2px solid {mix(SEA, .45, SEA_SOFT)}")}
{journey_col(JX[2] + 20, JX[3], "On arrival", WITH_ARRIVAL, OK, OK_SOFT)}
{journey_band("globe", "In Egypt a file sent in good time gets the green line and immediate release; one sent hours before arrival loses it. Release fell from 16–29 days to 3–9, its single-window operator reported in WCO News.", OK, OK_SOFT)}
""", src="PAFN Resolution 6/2023 (plan, samples, warehouse release, measures) and PAI's KUCAS route (research 20, 25); the agency and customs desks as deployed; Egypt: CargoX ACI help centre (note 04); WCO News 99 (2022).")

# ================================================================================================= 12 one ecosystem
SENDS = [("package", "Supplier abroad", "Invoice, packing list, certificate of origin"),
         ("ship", "Forwarder or carrier", "Bill of lading or air waybill"),
         ("badge-check", "Certificate issuers", "Health, halal and conformity certificates"),
         ("landmark", "Bank", "The letter of credit"),
         ("building-complex", "Importer", "Licence, terms and the goods, from the tariff")]
USES = [("file-check", "Customs broker", "The declaration sheet, ready before arrival"),
        ("shield-check", "Customs", "Value and origin checked against the source"),
        ("flask-conical", "The agencies", "Their plan, from the certificates"),
        ("landmark", "Banks", "The presentation, checked against the credit, for their own examination"),
        ("building-complex", "Importer", "One view of what is in and what is missing")]
SYNERGY = [("pen-tool", "One set of data", "The broker&#39;s sheet, the bank&#39;s check and customs&#39; review read the same data."),
           ("undo-2", "Fixed once, at the source", "A correction comes from its sender, and every party works from it."),
           ("users", "Each party adds to the others", "Every party that joins a file makes it more complete for the rest.")]


def ecosystem(y0=244, rh=92, gap=12, lx=120, lw=560, cx=790, cw=340, rx=1240, rw=560):
    out, lines = [], []
    n = len(SENDS)
    mid = y0 + (n * rh + (n - 1) * gap) / 2
    for col, rows, x, w, head in ((0, SENDS, lx, lw, "Sent once, by its source"), (1, USES, rx, rw, "Used by every party that needs it")):
        out.append(at(x, y0 - 46, w, f'<div style="font-size:18px;font-weight:600;color:{MUTED}">{head}</div>'))
        for k, (i, who, what) in enumerate(rows):
            y = y0 + k * (rh + gap)
            out.append(at(x, y, w, f'<div class="card" style="height:{rh}px;padding:0 22px;display:flex;align-items:center;gap:16px">{bubble(i, 46)}'
                                   f'<div><div style="font-size:20px;font-weight:600;color:{NAVY}">{who}</div><div style="font-size:17px;color:{BODY};margin-top:3px">{what}</div></div></div>'))
            ry = y + rh / 2
            if col == 0:
                lines.append(f'<path d="M{x + w} {ry:.0f} C {x + w + 60} {ry:.0f}, {cx - 60} {mid:.0f}, {cx} {mid:.0f}" fill="none" stroke="{mix(SEA, .5)}" stroke-width="2"/>')
            else:
                lines.append(f'<path d="M{cx + cw} {mid:.0f} C {cx + cw + 60} {mid:.0f}, {x - 60} {ry:.0f}, {x - 6} {ry:.0f}" fill="none" stroke="{mix(SEA, .5)}" stroke-width="2" marker-end="url(#ahs)"/>')
    out.insert(0, svg(ARROW_DEFS + "".join(lines)))
    out.append(at(cx, round(mid - 120), cw, f'<div class="card dark" style="height:240px;padding:28px 30px;display:flex;flex-direction:column;justify-content:center;text-align:center">'
                                           f'<div style="font-size:34px;font-weight:600;color:#fff">One file</div>'
                                           f'<p style="font-size:18px;line-height:1.45;color:{PALE};margin-top:12px">Per shipment, checked as each document comes in; each party sees what its role needs</p></div>'))
    return "".join(out)


slide(f"""
{title("One ecosystem: what one party sends, every party uses")}
{ecosystem()}
<div style="position:absolute;left:120px;top:832px;width:1680px;display:grid;grid-template-columns:repeat(3,1fr);gap:28px">
{"".join(f'<div class="card" style="padding:22px 26px;background:{SEA_SOFT};border-color:{mix(SEA, .2, SEA_SOFT)}">{item(i, h, t, SEA, "#fff", 44, 20, 17)}</div>' for i, h, t in SYNERGY)}
</div>
""", src="The Sila platform as deployed: request links, release on consent and automatic distribution, the checks, the declaration sheet and the bank presentation (docs/build/STATUS.md; research 22).")

# ================================================================================================= 13 go-to-market
FLY = [("file-check", "Brokers use the free Desk"), ("building-complex", "Their clients' files open on Sila"),
       ("link", "Suppliers, agents and banks join by link"), ("shield-check", "Customs and agencies see files early"),
       ("flag", "Customs backs Sila; more files follow")]


def flywheel(cx=520, cy=620, r=300):
    pts, out = [], []
    for i in range(len(FLY)):
        a = -math.pi / 2 + i * 2 * math.pi / len(FLY)
        pts.append((cx + r * math.cos(a), cy + r * math.sin(a), a))
    arcs = []
    for i, (x, y, a) in enumerate(pts):
        a2 = pts[(i + 1) % len(pts)][2] + (2 * math.pi if i == len(pts) - 1 else 0)
        s, e = a + 0.40, a2 - 0.40
        ra = r - 70
        x1, y1, x2, y2 = cx + ra * math.cos(s), cy + ra * math.sin(s), cx + ra * math.cos(e), cy + ra * math.sin(e)
        arcs.append(f'<path d="M{x1:.0f} {y1:.0f} A{ra} {ra} 0 0 1 {x2:.0f} {y2:.0f}" fill="none" stroke="{SEA}" stroke-width="2.5" marker-end="url(#ahs)"/>')
    out.append(svg(ARROW_DEFS + "".join(arcs)))
    nodes = []
    for k, ((x, y, a), (i_, t)) in enumerate(zip(pts, FLY)):
        lab = f'<div style="font-size:19px;font-weight:600;line-height:1.3;color:{NAVY}">{t}</div>'
        bub = f'<div style="box-shadow:0 0 0 10px #f1f6fc;border-radius:50%;background:#fff">{bubble(i_, 80)}</div>'
        if k == 0:
            nodes.append((round(y), x, at(x - 140, y - 100, 280, f'<div style="display:flex;flex-direction:column;align-items:center;text-align:center;gap:12px">{lab}{bub}</div>')))
        else:
            nodes.append((round(y), x, at(x - 120, y - 40, 240, f'<div style="display:flex;flex-direction:column;align-items:center;text-align:center;gap:10px">{bub}{lab}</div>')))
    # in reading order (top to bottom, left to right), so text copied from the PDF follows it
    out += [h for _, _, h in sorted(nodes)]
    out.append(at(cx - 100, cy - 40, 200, f'<div style="text-align:center"><div class="num" style="font-size:28px;color:{NAVY}">More files</div><div style="font-size:17px;color:{MUTED};margin-top:8px;line-height:1.4">each one leaves verified data</div></div>'))
    return "".join(out)


GTM = [("file-check", "Brokers are the way in", "Licensed brokers file the import declarations. The Desk is free, so brokers can adopt it without anyone else changing anything."),
       ("link", "Each file brings its parties", "Suppliers, forwarders, shipping agents and banks join through a link on the files they are part of."),
       ("shield-check", "Customs sees the value", "Files reach customs and the agencies before the goods leave; that value is the case for the mandate."),
       ("file-text", "Then Sila declares itself", "Once Sila is the mandatory pre-arrival system and may declare, it files the declarations, and the brokers' fees come to Sila.")]

slide(f"""
{title("Brokers bring the files; the files bring everyone else")}
{flywheel()}
{at(1100, 250, 700, "".join(f'<div style="margin-bottom:{0 if k == len(GTM) - 1 else 40}px">{item(a, b, c, size=58, hs=24, ls=20)}</div>' for k, (a, b, c) in enumerate(GTM)))}
""", src="research 05 §2 (the start), §5 (brokers as distribution); research 09 §4.2 (adoption).")

# ================================================================================================= 14 four steps
STEP_WHEN = ["From launch", "2027", "2027", "2028–30"]
STEP4 = [("Value", "Everyone in Kuwait uses Sila free, so it is adopted quickly: importers, brokers, banks, customs and the agencies.",
          "Brokers on Sila and a customs pilot", "Nothing: free by design, for quick adoption"),
         ("Mandate", "A customs instruction makes Sila the mandatory pre-arrival system for imports, as CargoX is in Egypt; Instruction 24/2026 is the precedent.",
          "Proven value to customs and the agencies", "A filing fee on every import, paid by the foreign exporter; in full from 2028"),
         ("Brokerage optional", "Sila files declarations itself, half of all declarations by 2028; importers no longer need a broker.",
          "A customs rule letting Sila declare; today only licensed brokers may", "The declaration fees brokers earn today"),
         ("The customs system", "Kuwait contracts Sila to build it; it goes into service in 2030 as the state's own, and Sila maintains and supports it.",
          "The contract to build it, secured in 2028", "The build contract, then maintenance and support: an estimated KD 5m a year from 2030")]



# in Arabic the needs and earns run to one line in some steps and two in others: each keeps two, so the rules line up
TWO_LINES = ";min-height:2lh" if AR else ""


def step_card(i, name, what, needs, earns):
    last = i == len(STEP4) - 1
    fg, sub, rule, lab = ("#fff", "#dbe7f6", RULE_DARK, PALE) if last else (NAVY, BODY, LINE, MUTED)
    return (f'<div class="card{" dark" if last else ""}" style="padding:32px 30px;height:570px;display:flex;flex-direction:column">'
            f'<div style="font-size:18px;font-weight:600;color:{PALE if last else SEA}">{STEP_WHEN[i]}</div>'
            f'<div style="font-size:30px;font-weight:600;line-height:1.2;color:{fg};margin-top:6px">{name}</div>'
            f'<p style="font-size:20px;line-height:1.45;color:{sub};margin-top:14px">{what}</p>'
            f'<div style="margin-top:auto;padding-top:18px;border-top:1px solid {rule}"><div style="font-size:16px;font-weight:600;color:{lab}">Needs</div><p style="font-size:19px;line-height:1.4;color:{fg};margin-top:4px{TWO_LINES}">{needs}</p></div>'
            f'<div style="margin-top:16px;padding-top:16px;border-top:1px solid {rule}"><div style="font-size:16px;font-weight:600;color:{lab}">Earns</div><p style="font-size:19px;line-height:1.4;color:{fg};font-weight:600;margin-top:4px{TWO_LINES}">{earns}</p></div></div>')


slide(f"""
{title("Four steps to Kuwait's customs system")}
<div style="position:absolute;left:120px;top:196px;width:1680px;display:grid;grid-template-columns:repeat(4,1fr);gap:44px">
{"".join(step_card(i, *s) for i, s in enumerate(STEP4))}
</div>
{"".join(at(120 + (i + 1) * 431 - 38, 196 + 285 - 14, 32, ic("arrow-right", 30, SEA, 2.2)) for i in range(3))}
{at(120, 800, 1680, f'<div style="height:64px;border-radius:14px;background:{SEA_SOFT};border:1px solid {mix(SEA, .2, SEA_SOFT)};display:flex;align-items:center;gap:14px;padding:0 26px">'
    f'{ic("landmark", 26, SEA)}<span style="font-size:21px;color:{NAVY}"><b style="font-weight:600">In parallel, from launch:</b> government technology contracts, built from the same platform</span></div>')}
""", src="research 05 §3 (stages), research 18 §4 (what customs gets, by level); note 13 §6.1 (pre-arrival duties come from KGAC instructions, like 24/2026); note 14 §1.3 (declarations by licensed brokers only; KGAC FAQ).")

# ================================================================================================= 15 government technology contracts
# Imports put Sila inside customs and every authority that approves goods; each one runs other systems it buys, and each
# connects to more. The roots show where Sila already is and where it spreads; the card says how a root becomes a contract.
ROOT_BANDS = [("Through every import", "Customs and the 16 authorities that approve imports", 14,
               [(128, ["Customs", "Food", "Industry", "Health", "Commerce"]), (128, ["Agriculture", "Interior", "Environment", "and 9 more"])]),
              ("Into their own systems", "What each one runs beyond imports", 22,
               [(212, ["Licences and permits", "Inspections and labs", "Registries"]), (212, ["Signed records", "Tenders", "E-services"])]),
              ("Then every ministry, and other governments", "Each body brings the ones it works with", 14,
               [(128, ["Justice", "Municipality", "Labour", "Finance", "Education"]), (220, ["The GCC next door", "Further"])])]
ROOT_STEPS = [("door-open", "In free, through every import", "Customs and the authorities see their shipments before arrival, at no cost to them."),
              ("workflow", "Rooted in their daily work", "Their officers, rules and records run on Sila, hosted and audited to government grade."),
              ("handshake", "Present before any tender", "Sila knows each body&#39;s work and people, and runs a working reference inside government."),
              ("landmark", "Their next system is Sila&#39;s", "Licences, inspections, registries, e-services: built from what already runs there."),
              ("share-2", "The roots keep spreading", "Each body brings the bodies it works with, in Kuwait and next door.")]


def root_tree(cx=735, top=196, x0=380, x1=1090, band_y=(372, 576, 792)):
    pills, shapes, centres = [], [], []
    for b, (head, sub, gap, rows) in enumerate(ROOT_BANDS):
        last = b == len(ROOT_BANDS) - 1
        h = 44
        row_c = []
        for r, (w_r, names) in enumerate(rows):
            total = len(names) * w_r + (len(names) - 1) * gap
            left = (x0 + x1) / 2 - total / 2
            y = band_y[b] + r * (h + 14)
            for k, name in enumerate(names):
                x = left + k * (w_r + gap)
                style = (f"border:1.5px dashed {PALE};background:{mix('#ffffff', .6)};color:{INK}" if last
                         else f"border:1.5px solid {SEA};background:#fff;color:{NAVY}" if b == 0
                         else f"border:1.5px solid {mix(SEA, .45)};background:#fff;color:{NAVY}")
                strong = b == 0 and name == "Customs"
                if strong:
                    style = f"border:1.5px solid {NAVY};background:{NAVY};color:#fff"
                pills.append(at(round(x), y, w_r, f'<div style="height:{h}px;border-radius:22px;{style};display:flex;align-items:center;justify-content:center;font-size:17px;font-weight:600">{name}</div>'))
                row_c.append((x + w_r / 2, y, y + h))
        centres.append(row_c)
        pills.append(at(120, band_y[b] - 6, 236, f'<div style="font-size:19px;font-weight:600;line-height:1.3;color:{NAVY}">{head}</div>'
                                                  f'<div style="font-size:15.5px;line-height:1.4;color:{MUTED};margin-top:4px">{sub}</div>'))
    # Sila at the top, its roots down into each band
    sx, sy = cx, top + 76
    for k, (x, y, _) in enumerate(centres[0]):
        wdt = 6 if k == 0 else 3.5
        shapes.append(f'<path d="M{sx} {sy} C {sx} {sy + 50}, {x:.0f} {y - 60}, {x:.0f} {y}" fill="none" stroke="{SEA if k else NAVY}" stroke-width="{wdt}" stroke-linecap="round"/>')
    for k, (x, _, yb) in enumerate(centres[0]):
        for j in {k % 6, (k * 2 + 1) % 6}:
            tx, ty, _ = centres[1][j]
            shapes.append(f'<path d="M{x:.0f} {yb} C {x:.0f} {yb + 50}, {tx:.0f} {ty - 50}, {tx:.0f} {ty}" fill="none" stroke="{mix(SEA, .5)}" stroke-width="2" stroke-linecap="round"/>')
    for k, (x, _, yb) in enumerate(centres[1]):
        for j in {k % 7, (k + 3) % 7, (k * 3 + 5) % 7}:
            tx, ty, _ = centres[2][j]
            shapes.append(f'<path d="M{x:.0f} {yb} C {x:.0f} {yb + 50}, {tx:.0f} {ty - 50}, {tx:.0f} {ty}" fill="none" stroke="{PALE}" stroke-width="1.6" stroke-dasharray="6 6" stroke-linecap="round"/>')
    # and on past the last band: there is no last one
    for x, _, yb in centres[2]:
        for dx in (-26, 26):
            shapes.append(f'<path d="M{x:.0f} {yb} q {dx / 3:.0f} 30 {dx} 56" fill="none" stroke="{PALE}" stroke-width="1.4" stroke-dasharray="5 6" stroke-linecap="round"/>')
    sila = at(cx - 120, top, 240, f'<div style="height:76px;border-radius:38px;background:{NAVY};display:flex;align-items:center;justify-content:center;color:#fff;font-size:32px;font-weight:600">Sila</div>')
    return svg("".join(shapes)) + sila + "".join(pills)


def root_steps():
    rows = []
    for k, (i, h, t) in enumerate(ROOT_STEPS):
        last = k == len(ROOT_STEPS) - 1
        rail = "" if last else f'<div style="position:absolute;left:23px;top:52px;bottom:-14px;width:2px;background:{RULE_DARK}"></div>'
        rows.append(f'<div style="position:relative;display:flex;gap:18px;padding-bottom:{0 if last else 40}px">{rail}'
                    f'<div style="width:48px;height:48px;border-radius:50%;background:{mix("#ffffff", .1, NAVY)};display:flex;align-items:center;justify-content:center;flex:none">{ic(i, 24, PALE)}</div>'
                    f'<div style="padding-top:2px"><div style="font-size:21px;font-weight:600;color:#fff;line-height:1.3">{h}</div>'
                    f'<p style="font-size:17.5px;line-height:1.45;color:{PALE};margin-top:5px">{t}</p></div></div>')
    return at(1150, 196, 650, f'<div class="card dark" style="padding:30px 34px;height:768px;display:flex;flex-direction:column">'
                              f'<div style="font-size:23px;font-weight:600;color:#fff">How a root becomes a contract</div>'
                              f'<div style="margin-top:26px;flex:1">{"".join(rows)}</div>'
                              f'<p style="font-size:18px;color:#fff;font-weight:500;padding-top:16px;border-top:1px solid {RULE_DARK}">Each award pays to build, then to run, for years.</p></div>')


slide(f"""
{title("Imports root Sila across government; any contract can follow")}
{root_tree()}
{root_steps()}
""", src="Kuwait&#39;s tariff: the authorities that approve imports (research 25, the regulatory corpus); Cabinet Resolution 73/2015 (the single window); the Sila platform as deployed (docs/build/STATUS.md; research 22).")

# ================================================================================================= 16 the 2030 decision
def tl_point(x, year, text, color=SEA, big=False):
    return at(x - 230, 196, 460, f'<div style="display:flex;flex-direction:column;align-items:center;text-align:center">'
              f'<div style="height:26px;display:flex;align-items:center"><div style="width:{26 if big else 18}px;height:{26 if big else 18}px;border-radius:50%;background:{color};box-shadow:0 0 0 7px {mix(color, .13)}"></div></div>'
              f'<div class="num" style="font-size:38px;margin-top:16px;color:{color}">{year}</div>'
              f'<p style="font-size:18px;line-height:1.4;margin-top:10px;color:{INK}">{text}</p></div>')


NOW_2030 = [("server", "How customs runs today", "GCS, a private company, built the customs system and runs it under a 25-year build-operate-transfer contract, paid by fees on traders. When the contract ends, the system becomes the state&#39;s."),
            ("scale", "Customs and GCS are in court", "In 2022 Kuwait&#39;s highest court ordered customs to pay GCS KD 64.5m for its failures under the contract, including a guarantee customs cashed in 2007. It was still unpaid at the end of 2025, and other claims run both ways."),
            ("hourglass", "No successor chosen", "No tender has been issued, and tenders take years. The neighbours each built a national single window: Saudi Arabia&#39;s FASAH, Bahrain&#39;s OFOQ, Abu Dhabi&#39;s ATLP.")]
BRINGS = [("users", "The trade on Sila", "Every import&#39;s parties and documents, in one place"),
          ("shield-check", "Customs and the agencies working in it", "At every post, before the goods leave"),
          ("blocks", "Data ready for a customs core", "Laid out on the WCO Data Model"),
          ("lock", "Built to government grade", "Audit, security controls and Arabic first, for a Kuwaiti host")]

slide(f"""
{title("In 2030 the customs contract ends, with no successor chosen")}
<div style="position:absolute;left:320px;right:320px;top:208px;height:3px;background:linear-gradient(90deg,{LINE},{SEA})"></div>
{tl_point(320, "2005", "GCS signs a 25-year contract to build and run the customs system")}
{tl_point(960, "2022", "The court orders customs to pay GCS KD 64.5m; still unpaid")}
{tl_point(1600, "2030", "The contract ends; the system passes to customs", NAVY, True)}
<div style="position:absolute;left:120px;top:392px;width:1680px;display:grid;grid-template-columns:repeat(3,1fr);gap:24px">
{"".join(f'<div class="card" style="padding:28px 30px;height:256px"><div class="row" style="align-items:center;gap:14px">{bubble(i, 46)}<div class="h3" style="font-size:22px">{h}</div></div>'
         f'<p style="font-size:18px;line-height:1.45;color:{BODY};margin-top:14px">{t}</p></div>' for i, h, t in NOW_2030)}
</div>
{at(120, 676, 1680, f'<div class="card dark" style="padding:30px 36px"><div style="font-size:23px;font-weight:600;color:#fff">The decision is open, and this is what Sila brings to it</div>'
    '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:28px;margin-top:20px">'
    + "".join(f'<div>{ic(i, 30, PALE)}<div style="font-size:20px;font-weight:600;line-height:1.3;color:#fff;margin-top:14px">{h}</div><p style="font-size:17px;line-height:1.4;color:{PALE};margin-top:6px">{t}</p></div>' for i, h, t in BRINGS)
    + '</div></div>')}
""", src="GCS&#39;s parent&#39;s annual report 2025 (Makhazen, formerly Agility; note 15: Court of Cassation, 11 May 2022; KD 58.9m compensation and KD 5.6m of the encashed guarantee); research 09 §6.1; note 14 §1.1; Elm prospectus (FASAH); Bahrain OFOQ; ATLP.")

# ================================================================================================= 17 the transition
# Why the state moves to its own system: each gain against what it has today, then how the transition runs. The state
# contracts Sila to build the system (2028); Sila builds it (2029); it goes into service in 2030, maintained and supported
# by Sila.
GAINS = [("coins", "It keeps the fees", "The fees traders pay for the customs system become public revenue.",
          "the operator collects them; customs has kept 5% of the handling fees since 2015"),
         ("trending-up", "It collects more duty", "Values and origin checked against source documents before arrival. In Egypt, its single-window operator reported revenue up 13%.",
          "duty assessed on scans nobody verified, after landing"),
         ("key", "It owns its system and data", "Built for Kuwait on the WCO Data Model, and the state&#39;s from the first day.",
          "a private operator&#39;s system under a 25-year contract"),
         ("badge-check", "It pays for a system built to its contract", "Sila builds the system under the state&#39;s contract; customs accepts it before it goes into service.",
          "a 25-year concession paid for by traders&#39; fees"),
         ("handshake", "It works on clear terms", "A service contract with set terms the state can renew or end.",
          "customs and GCS in court both ways; KD 64.5m ordered against customs in 2022"),
         ("calendar-check", "It has no gap in 2030", "The new system in service when the current contract ends, in 2030.",
          "no successor tendered, and tenders take years")]
SWITCH = [("From 2027", "Every import&#39;s documents and data on Sila before arrival"),
          ("2028", "Kuwait contracts Sila to build the new customs system"),
          ("2029", "Sila builds it; customs accepts it"),
          ("2030", "The new system in service, maintained and supported by Sila; its fees stay with the state")]


def gain_card(icon_name, head, line, today):
    return (f'<div class="card" style="padding:24px 28px;height:218px;display:flex;flex-direction:column">'
            f'<div class="row" style="align-items:center;gap:14px">{bubble(icon_name, 46)}<div class="h3" style="font-size:22px">{head}</div></div>'
            f'<p style="font-size:18px;line-height:1.45;color:{NAVY};margin-top:12px">{line}</p>'
            f'<p style="font-size:16px;line-height:1.4;color:{MUTED};margin-top:auto;padding-top:10px;border-top:1px solid {LINE}">Today: {today}</p></div>')


def switch_strip(x=120, y=744, w=1680, h=118, gap=44):
    bw = (w - gap * (len(SWITCH) - 1)) / len(SWITCH)
    out = [at(x, y - 44, w, f'<div class="h3" style="font-size:23px">How the transition runs</div>')]
    for i, (head, line) in enumerate(SWITCH):
        last = i == len(SWITCH) - 1
        bx = x + i * (bw + gap)
        out.append(at(round(bx), y, round(bw), f'<div class="card{" dark" if last else ""}" style="height:{h}px;padding:18px 24px;display:flex;flex-direction:column;justify-content:center">'
                                              f'<div style="font-size:20px;font-weight:600;color:{"#fff" if last else NAVY}">{head}</div>'
                                              f'<p style="font-size:17px;line-height:1.4;color:{PALE if last else BODY};margin-top:6px">{line}</p></div>'))
        if not last:
            out.append(at(round(bx + bw + 8), y + h // 2 - 14, 28, ic("arrow-right", 28, SEA, 2.2)))
    return "".join(out)


slide(f"""
{title("Kuwait gains its own customs system, its fees and more duty")}
<div style="position:absolute;left:120px;top:196px;width:1680px;display:grid;grid-template-columns:repeat(3,1fr);gap:22px">
{"".join(gain_card(*g) for g in GAINS)}
</div>
{switch_strip()}
""", src="GCS&#39;s parent&#39;s annual report 2025 (Makhazen: the KD 64.5m award, note 15); Kuwait Times, 7 Dec 2015 (customs&#39; 5% of handling fees); Egypt: WCO News 99 (2022); GCS, 2019 (the 2005 contract).")

# ================================================================================================= 18 competition
# Sila meets rivals at two decisions: the system the mandate makes compulsory, and the customs system contracted in 2028.
# Everyone else around the trade is connected, not competed with.
COMP = [("send", "For the mandate, 2027", [
             ("CargoX", "The mandated channel in Egypt since 2021; certified in the UAE in 2025",
              "Already in use when the mandate comes, with every party to the shipment and a working desk for officers and agencies"),
             ("AD Ports&#39; Maqta Gateway", "A UAE–Kuwait pre-arrival corridor under a 2022 MoU with customs",
              "One corridor; Sila covers every origin and every mode")]),
        ("server", "For the customs system contract, 2028", [
             ("GCS and ICS", "Kuwait&#39;s customs system: GCS runs it on ICS&#39;s software",
              "Brokers file in it from Sila&#39;s checked sheet; by 2028 the trade, officers and agencies already work on Sila"),
             ("Webb Fontaine, CrimsonLogic, Korea&#39;s UNIPASS", "Single windows for other states, such as Bahrain, Oman and Ghana",
              "They bring software to install; Sila brings the trade already on it")])]


def comp_card(icon_name, contest, rows):
    body = "".join(f'<div style="display:grid;grid-template-columns:620px 1fr;gap:40px;align-items:center;padding:18px 0;border-top:1px solid {LINE}">'
                   f'<div><div style="font-size:21px;font-weight:600;color:{NAVY}">{who}</div><p style="font-size:18px;line-height:1.4;color:{MUTED};margin-top:4px">{has}</p></div>'
                   f'<div class="row" style="gap:12px;align-items:flex-start">{ic("arrow-right", 22, SEA, 2.2)}<p style="font-size:19px;line-height:1.45;color:{NAVY};font-weight:500">{why}</p></div></div>'
                   for who, has, why in rows)
    return (f'<div class="card" style="padding:24px 34px 8px"><div class="row" style="align-items:center;gap:14px;padding-bottom:16px">{bubble(icon_name, 48)}'
            f'<div class="h3" style="font-size:23px">{contest}</div></div>{body}</div>')


slide(f"""
{title("Where Sila competes, and why it starts ahead")}
{at(120, 188, 1680, f'<div style="display:grid;grid-template-columns:654px 1fr;gap:40px;padding:0 34px;font-size:17px;font-weight:600;color:{MUTED}"><div>Who else, and what they have</div><div>Why Sila starts ahead</div></div>')}
{at(120, 226, 1680, "".join(f'<div style="margin-bottom:22px">{comp_card(*c)}</div>' for c in COMP)
    + f'<div style="border-radius:14px;background:{SEA_SOFT};border:1px solid {mix(SEA, .2, SEA_SOFT)};display:flex;align-items:center;gap:16px;padding:18px 26px">'
    f'{ic("link", 26, SEA)}<span style="font-size:19px;line-height:1.45;color:{NAVY}"><b style="font-weight:600">Connected, not rivals:</b> the GCC customs links carry data on trade between GCC states; forwarders keep their own systems (CargoWise) and banks their own checks (Komgo).</span></div>')}
""", src="research 09 §8.3; research 18 §2–3 (what CargoX gives governments); note 14 §1–2, §6–7 (Kuwait landscape: the customs system, Maqta Gateway, the GCC links).")

# ================================================================================================= 19 pricing
PRICE3 = [("Free", "Until the mandate",
           ["Free for everyone in Kuwait: importers, brokers, banks, customs and the agencies", "Free on purpose, so it is adopted quickly"],
           "The costs it cuts", ["Bank discrepancy: KD 30 a presentation", "Demurrage: KD 10–20 a box a day", "Documents fixed after the goods land"]),
          ("Mandatory", "From 2027",
           ["A filing fee on every import", "Pricing power: every import pays, at a fee agreed with the state"],
           "Who pays", ["The foreign exporter, as in Egypt", "Rising through 2027 to the full fee from 2028"]),
          ("Sila declares", "From 2027",
           ["A declaration fee in place of the broker&#39;s", "At or below today&#39;s lowest broker fees"],
           "Who pays", ["The importer, who no longer needs a broker", "Brokers today: KD 30–100 by sea, KD 15–50 otherwise"])]


def price_steps(x0=120, base=960, gap=32, h=440, rise=120):
    n = len(PRICE3)
    w = (1680 - gap * (n - 1)) / n
    out = []
    for i, (name, when, lines, ref, refs) in enumerate(PRICE3):
        last = i == len(PRICE3) - 1
        fg, sub, rule, lab = ("#fff", "#dbe7f6", RULE_DARK, PALE) if last else (NAVY, BODY, LINE, MUTED)
        # the same card, a step higher each time: a staircase
        out.append(at(round(x0 + i * (w + gap)), base - h - i * rise, round(w),
                      f'<div class="card{" dark" if last else ""}" style="height:{h}px;padding:28px 28px;display:flex;flex-direction:column">'
                      f'<div style="font-size:17px;font-weight:600;color:{PALE if last else SEA}">{when}</div>'
                      f'<div style="font-size:27px;font-weight:600;color:{fg};margin-top:8px">{name}</div>'
                      + "".join(tick(t, PALE if last else OK, 18, sub, 14) for t in lines)
                      + f'<div style="margin-top:auto;padding-top:18px;border-top:1px solid {rule}"><div style="font-size:16px;font-weight:600;color:{lab}">{ref}</div>'
                      + "".join(f'<p style="font-size:17px;line-height:1.4;color:{fg};margin-top:6px">{r}</p>' for r in refs) + '</div></div>'))
    # pricing power rises across the steps
    k = n - 1
    out.append(svg(ARROW_DEFS + f'<path d="M{x0 + 100} {base - h - 60} L{x0 + k * (w + gap) + 200:.0f} {base - h - k * rise - 60}" stroke="{SEA}" stroke-width="2.5" stroke-dasharray="8 8" fill="none" marker-end="url(#ahs)"/>'))
    out.append(at(round(x0 + 100 + k * (w + gap) * .42), round(base - h - k * rise * .5 - 112), 380, f'<div style="font-size:21px;font-weight:600;color:{SEA};transform:rotate(-{math.degrees(math.atan2(k * rise, k * (w + gap) + 100)):.1f}deg);transform-origin:left">Pricing power</div>'))
    return "".join(out)


slide(f"""
{title("Free until mandatory, then pricing power at every step")}
{price_steps()}
""", src="Charges today: Maersk Kuwait import tariff, RCL and Emirates Line local charges, NBK fee structure. Egypt: CargoX (R1 §2). Broker fees: research 09 §2.3, §3.")

# ================================================================================================= 20 Egypt
slide(f"""
{title("Egypt shows what a mandate is worth")}
<div style="position:absolute;left:120px;top:196px;width:1680px;display:grid;grid-template-columns:repeat(4,1fr);gap:24px">
 {stat("Oct 2021", "Pre-arrival filing made mandatory", "By sea; by air since 1 Jan 2026", 48)}
 {stat("≈ 425k", "Paid sea filings a year", "Estimated from CargoX&#39;s accounts", 48)}
 {stat("USD 31–35", "CargoX's share per filing", "Of USD 160–175 paid per filing", 48)}
 {stat("16–29 → 3–9", "Days to release", "Reported in WCO News, with revenue up 13%", 48)}
</div>
{at(120, 470, 980, f'<div class="card" style="padding:30px 38px;height:470px;display:flex;flex-direction:column"><div class="h3" style="font-size:25px">Egypt and Kuwait, like for like</div>'
    + "".join(f'<div style="margin-top:{22 if k else 26}px"><div style="font-size:19px;color:{BODY}">{lab}</div><div class="row" style="align-items:center;gap:18px;margin-top:8px">'
              f'<div style="display:flex;gap:2px">' + "".join(f'<div style="width:{v / 490 * 600:.0f}px;height:46px;background:{c};display:flex;align-items:center;padding-left:12px;font-size:16px;font-weight:600;color:{fc};{rad}">{t}</div>'
                                                             for v, c, fc, t, rad in segs) + '</div>'
              f'<span style="font-size:24px;font-weight:600;color:{tc}">{tot}</span></div></div>'
              for k, (lab, segs, tot, tc) in enumerate([
                  ("Egypt, by sea: paid filings a year", [(425, FAINT, "#fff", "", "border-radius:10px")], "≈ 425,000", NAVY),
                  ("Kuwait, by sea: import files a year", [(194, SEA, "#fff", "", "border-radius:10px")], "≈ 195,000", SEA),
                  ("Kuwait, every mode: import files a year", [(194, SEA, "#fff", "Sea", "border-radius:10px 0 0 10px"), (124, "#5481c2", "#fff", "Air", ""), (171, "#86a6d6", NAVY, "Land", "border-radius:0 10px 10px 0")], "≈ 490,000", SEA)]))
    + f'<p style="font-size:18px;line-height:1.45;color:{NAVY};margin-top:auto;padding-top:16px;border-top:1px solid {LINE}">By sea Kuwait is under half of Egypt, as its imports are: USD 38bn against USD 95bn in 2024. Egypt&#39;s channel began with sea and added air in 2026.</p></div>')}
{at(1140, 470, 660, f'<div class="card dark" style="padding:34px 38px;height:470px;display:flex;flex-direction:column"><div style="font-size:25px;font-weight:600;color:#fff">What made Egypt work</div>'
    f'<p style="font-size:20px;line-height:1.45;color:#dbe7f6;margin-top:20px">The law. Customs Law 207 requires the foreign exporter to send its documents through an approved channel before the goods leave, against a reference the national single window issues.</p>'
    f'<p style="font-size:20px;line-height:1.45;color:#dbe7f6;margin-top:14px">CargoX connected to NAFEZA, the state&#39;s single window, and became the channel every exporter uses.</p>'
    f'<p style="font-size:20px;line-height:1.45;color:#dbe7f6;margin-top:14px">The state sets the fee and the foreign exporter pays it; CargoX keeps about a fifth.</p>'
    f'<p style="font-size:20px;line-height:1.45;color:#fff;font-weight:500;margin-top:auto;padding-top:20px;border-top:1px solid {RULE_DARK}">Sila goes further: the checks, the officers&#39; desk and every party to the shipment, not only the channel.</p></div>')}
""", src="CargoX ACI and governments pages, price list, help centre (note 04 §4); WCO News 99 (2022); imports: UN Comtrade 2024; Kuwait files by mode: research 09 §2.2; CargoX and MTS (NAFEZA), ELA award 2023; AEB 2024; research 01 §9, 18 §2, 09 §1 and §6.2.")

# ================================================================================================= 21 revenue streams
# Each stream: who pays it, the step of the plan that opens it, and what that money is worth a year today (not Sila's
# revenue, which the next slide models). Government contracts carry no figure.
STREAMS = [("Filing fee", "Foreign exporters, on every import filed through Sila", "Mandate", "2027; in full from 2028", 4.7, 5.3, "At CargoX&#39;s take in Egypt"),
           ("Declaration fees", "Importers, in place of a broker&#39;s fee", "Brokerage optional", "2027", 13, 44, "What brokers earn today, estimated"),
           ("Customs system contract", "The state, under a contract for its own system; the national fees stay with the state", "The customs system", "Contract 2028; in service 2030", None, None, "The build by its contract; then maintenance and support, an estimated KD 5m a year"),
           ("Other government contracts", "Any government system, from customs outward", "In parallel", "From launch", None, None, "Not forecast: priced by each contract")]


def stream_rows(x0=120, y0=232, step=104, name_w=700, step_w=330, bar_w=430):
    head = (f'<div style="display:grid;grid-template-columns:{name_w}px {step_w}px 1fr;gap:40px;font-size:17px;font-weight:600;color:{MUTED};padding-bottom:12px;border-bottom:2px solid {LINE}">'
            f'<div>Stream and who pays</div><div>Opened by</div><div>What it is worth</div></div>')
    out, scale = [at(x0, y0, 1680, head)], bar_w / 44
    for i, (name, who, stp, when, lo, hi, note) in enumerate(STREAMS):
        y = y0 + 52 + i * step
        if lo is None:
            worth = f'<div style="font-size:21px;font-weight:600;color:{NAVY}">{note}</div>'
        else:
            v = f"KD {lo:g}–{hi:g}m" if hi != lo else f"KD {lo:g}m"
            ext = f'<div style="width:{(hi - lo) * scale:.0f}px;height:34px;background:{mix(SEA, .35)};border-radius:0 10px 10px 0"></div>' if hi > lo else ""
            worth = (f'<div class="row" style="align-items:center;gap:0"><div style="width:{lo * scale:.0f}px;height:34px;background:{SEA};border-radius:{"10px 0 0 10px" if hi > lo else "10px"}"></div>{ext}'
                     f'<span style="font-size:21px;font-weight:600;color:{NAVY};margin-left:16px;white-space:nowrap">{v}</span></div>'
                     f'<div style="font-size:16px;color:{MUTED};margin-top:4px">{note}</div>')
        out.append(at(x0, y, 1680, f'<div style="display:grid;grid-template-columns:{name_w}px {step_w}px 1fr;gap:40px;align-items:center;height:{step}px;border-bottom:1px solid {LINE}">'
                                   f'<div><div style="font-size:22px;font-weight:600;color:{NAVY}">{name}</div><p style="font-size:18px;line-height:1.4;color:{BODY};margin-top:4px">{who}</p></div>'
                                   f'<div><div style="font-size:20px;font-weight:600;color:{NAVY}">{stp}</div><div style="font-size:17px;color:{SEA};font-weight:500;margin-top:2px">{when}</div></div>'
                                   f'<div>{worth}</div></div>'))
    return "".join(out)


slide(f"""
{title("Four revenue streams, each opened by a step of the plan")}
{stream_rows(bar_w=380) if AR else stream_rows()}
{at(120, 726, 1680, f'<div style="border-radius:14px;background:#fff;border:1px solid {CARD_LINE};display:flex;align-items:center;gap:16px;padding:18px 26px">'
    f'{ic("users", 26, SEA)}<span style="font-size:19px;line-height:1.45;color:{NAVY}"><b style="font-weight:600">Free in Kuwait, for quick adoption:</b> importers, brokers, banks, customs and the agencies pay nothing.</span></div>')}
{at(120, 828, 1680, f'<div class="card" style="padding:22px 30px;display:flex;align-items:center;gap:22px;background:{SEA_SOFT};border-color:{mix(SEA, .2, SEA_SOFT)}">{bubble("ban", 50, SEA, "#fff")}'
    f'<div><div style="font-size:21px;font-weight:600;color:{NAVY}">Not Sila&#39;s money</div><p style="font-size:18px;line-height:1.45;color:{BODY};margin-top:4px">Delivery orders, port and terminal charges and demurrage belong to shipping agents, terminals and carriers. Sila carries their documents and earns none of those fees.</p></div></div>')}
""", src="research 09 §2.3: broker fees (215k sea declarations at KD 30–100, 442k others at KD 15–50); CargoX take: R1 §2.")

# ================================================================================================= 22 modelled revenue
YEARS = list(range(2027, 2036))
# research/models/kuwait-financials/plan.py prints these (KD m, revenue only): the plan by stream, and the other paths.
# No port or terminal service and no eBL fee; customs' own fee and the other government contracts are left out.
PLAN = [("Filing fee", "The mandate, 2027; in full from 2028", "#5481c2", [1.25, 3.74, 4.06, 4.18, 4.31, 4.44, 4.57, 4.71, 4.85], 36.1),
        ("Declarations", "Sila declares, 2027; half of all from 2028", SEA, [0.59, 6.54, 6.74, 6.94, 7.15, 7.37, 7.59, 7.81, 8.05], 58.8),
        ("Customs system", "Maintenance and support, from 2030", NAVY, [0.00, 0.00, 0.00, 5.00, 5.00, 5.00, 5.00, 5.00, 5.00], 30.0)]
PLAN_TOTAL = [1.83, 10.28, 10.80, 16.13, 16.46, 16.80, 17.16, 17.52, 17.90]   # the model's totals, unrounded before adding
OTHERS = [("Mandate in 2030", "The same steps, three years later", 17.90, 77.8),
          ("Accredited, no mandate", "Customs accredits Sila; importers pay for a fast lane", 1.18, 4.3),
          ("A customs pilot", "A pilot and a paid fast lane on its lanes", 0.18, 0.6),
          ("No government decision", "Sila stays free, so it earns nothing", 0.00, 0.0)]


def stacked(x0=210, y0=236, w=820, h=560, vmax=20):
    X = (lambda x: 1920 - x) if AR else (lambda x: x)
    out, labels = [], []
    label = labels.append if AR else out.append
    for v in range(0, vmax + 1, 5):
        y = y0 + h - v / vmax * h
        out.append(f'<line x1="{x0}" y1="{y:.0f}" x2="{x0 + w}" y2="{y:.0f}" stroke="{LINE}" stroke-width="1"/>')
        label(f'<text x="{X(x0 - 16)}" y="{y + 6:.0f}" text-anchor="end" font-family="{SVG_FONT}" font-size="17" fill="{MUTED}">{v}</text>')
    slot = w / len(YEARS); bw = slot * 0.62
    for i, yr in enumerate(YEARS):
        cx = x0 + slot * (i + .5)
        label(f'<text x="{X(cx):.0f}" y="{y0 + h + 32}" text-anchor="middle" font-family="{SVG_FONT}" font-size="17" fill="{MUTED}">{yr}</text>')
        base = y0 + h
        segs = [(c, vals[i]) for _, _, c, vals, _ in PLAN if vals[i] > 0]
        for k, (c, v) in enumerate(segs):
            hh = v / vmax * h
            top = k == len(segs) - 1
            # a 2px surface gap between segments; the top one rounded
            gap = 2 if k else 0
            y = base - hh
            r = 4 if top else 0
            out.append(f'<path d="M{cx - bw / 2:.1f} {base - gap:.1f} V{y + r:.1f} Q{cx - bw / 2:.1f} {y:.1f} {cx - bw / 2 + r:.1f} {y:.1f} H{cx + bw / 2 - r:.1f} Q{cx + bw / 2:.1f} {y:.1f} {cx + bw / 2:.1f} {y + r:.1f} V{base - gap:.1f} Z" fill="{c}"/>')
            base = y
        if yr in (2027, 2028, 2030, 2035):
            label(f'<text x="{X(cx):.0f}" y="{base - 12:.0f}" text-anchor="middle" font-family="{SVG_FONT}" font-size="19" font-weight="600" fill="{NAVY}">{PLAN_TOTAL[i]:.1f}</text>')
    label(f'<text x="{X(x0 - 16)}" y="{y0 - 26}" font-family="{SVG_FONT}" font-size="18" fill="{MUTED}" text-anchor="start">The plan, KD m a year</text>')
    return svg("".join(out)) + (svg("".join(labels), mirror=False) if labels else "")


def plan_legend(x=1110, y=196, w=690):
    rows = "".join(f'<div style="display:grid;grid-template-columns:22px 1fr auto;gap:14px;align-items:center;padding:11px 0;border-top:1px solid {LINE}">'
                   f'<div style="width:18px;height:18px;border-radius:4px;background:{c}"></div>'
                   f'<div><div style="font-size:19px;font-weight:600;color:{NAVY}">{n}</div><div style="font-size:15px;color:{MUTED}">{when}</div></div>'
                   f'<div style="text-align:right;font-size:15px;color:{MUTED}">{"2035:" if AR else "2035"} <b style="font-size:19px;color:{NAVY};font-weight:600">KD {vals[-1]:.2f}m</b><br>{tot:.1f} in 2027–35</div></div>'
                   for n, when, c, vals, tot in reversed(PLAN))
    card1 = (f'<div class="card" style="padding:20px 26px"><div class="row" style="justify-content:space-between;align-items:baseline"><div class="h3" style="font-size:21px">The plan</div>'
             f'<div style="font-size:15px;color:{MUTED}">{"2035:" if AR else "2035"} <b style="font-size:21px;color:{NAVY};font-weight:600">KD {PLAN_TOTAL[-1]:.2f}m</b> · {sum(t for *_, t in PLAN):.1f} in 2027–35</div></div>'
             f'<div style="margin-top:10px">{rows}</div></div>')
    others = "".join(f'<div style="display:grid;grid-template-columns:1fr auto;gap:12px;align-items:baseline;padding:8px 0;border-top:1px solid {LINE}">'
                     f'<div><span style="font-size:17px;font-weight:600;color:{NAVY}">{n}</span> <span style="font-size:15px;color:{MUTED}">{t}</span></div>'
                     f'<div style="text-align:right;font-size:15px;color:{MUTED};white-space:nowrap"><b style="font-size:16px;color:{NAVY};font-weight:600">KD {v:.2f}m</b> · {tot:.1f}</div></div>' for n, t, v, tot in OTHERS)
    card2 = f'<div class="card" style="padding:16px 26px;margin-top:14px"><div style="font-size:17px;font-weight:600;color:{MUTED};padding-bottom:6px">Other paths: 2035 · 2027–35</div>{others}</div>'
    return at(x, y, w, card1 + card2)


slide(f"""
{title("Modelled revenue: about KD 18m a year by 2035 on the plan")}
{stacked()}
{plan_legend()}
{at(120, 900, 1680, f'<p style="font-size:16px;line-height:1.5;color:{BODY}">Revenue before costs. <b style="color:{NAVY};font-weight:600">Free in Kuwait:</b> no fees on importers, brokers, banks, customs or the agencies, for quick adoption. <b style="color:{NAVY};font-weight:600">Filing fee:</b> rises through 2027 and is charged in full from 2028. <b style="color:{NAVY};font-weight:600">Declarations:</b> 5% of all declarations in 2027 and half from 2028, at today&#39;s lowest broker fees (KD 30 by sea, KD 15 otherwise), filed automatically from the checked sheet. <b style="color:{NAVY};font-weight:600">Customs system:</b> maintenance and support, an estimated KD 5m a year from 2030; the build is priced by its contract and not included. <b style="color:{NAVY};font-weight:600">Not included:</b> the other government contracts.</p>')}
""", src="Model: research/models/kuwait-financials/plan.py (the mandate at CargoX&#39;s take and Sila declaring, both from 2027); research 09 §2.3. Nominal; KD 1 = USD 3.25.")

# ================================================================================================= 23 roadmap
COLS = ["First month", "2027", "2028–29", "2030"]
TRACKS = [("users", "Brokers and traders", ["One friendly brokerage and its client, in closed tests", "Their clients&#39; imports on Sila, then every import by mandate; Sila declares directly: brokerage optional",
                                            "Half of all declarations filed by Sila, from 2028", "Sila continues as the mandatory pre-arrival system, filing half of all declarations"]),
          ("shield-check", "Customs and agencies", ["A customs official from our network reviews the documentation", "The approving agencies on Sila; a customs instruction makes Sila mandatory and lets it declare",
                                                   "Kuwait contracts Sila to build the new customs system (2028)", "The new customs system in service"]),
          ("landmark", "Government contracts", ["Establish which contracts we can take, and who gives them out", "First contracts around customs and the agencies",
                                               "Agency systems and systems for authorities beyond trade", "The customs system&#39;s maintenance and support contract"]),
          ("blocks", "Product", ["Live: documents, checks, pre-arrival analytics, the customs and agency desks", "Uploads read in Kuwait; filing at national scale; direct declarations",
                                 "Declarations filed automatically; the new customs system built (2029)", "The new customs system, working with Sila&#39;s pre-arrival filing"])]


def roadmap(x0=120, y0=200, lab=300, gap=8, rh=164):
    n = len(COLS)
    cw = (1680 - lab - gap * (n - 1)) / n
    out = [at(round(x0 + lab + i * (cw + gap)), y0, round(cw), f'<div style="font-size:21px;font-weight:600;color:{NAVY if i == n - 1 else SEA};padding-left:4px">{c}</div>') for i, c in enumerate(COLS)]
    out.append(f'<div style="position:absolute;left:{x0 + lab}px;top:{y0 + 40}px;width:{1680 - lab}px;height:3px;background:linear-gradient(90deg,{LINE},{SEA})"></div>')
    for r, (icon_name, name, cells) in enumerate(TRACKS):
        y = y0 + 64 + r * (rh + 12)
        out.append(at(x0, y, lab - 24, f'<div style="height:{rh}px;display:flex;align-items:center;gap:14px">{bubble(icon_name, 48)}<div style="font-size:20px;font-weight:600;line-height:1.3">{name}</div></div>'))
        for i, t in enumerate(cells):
            last, first = i == n - 1, i == 0
            style = "background:" + NAVY + ";border-color:" + NAVY if last else ("border:2px solid " + SEA if first else "")
            out.append(at(round(x0 + lab + i * (cw + gap)), y, round(cw), f'<div class="card" style="height:{rh}px;padding:20px 20px;display:flex;align-items:center;{style}">'
                                                        f'<p style="font-size:18px;line-height:1.4;color:{"#fff" if last else NAVY};font-weight:{600 if first or last else 400}">{t}</p></div>'))
    return "".join(out)


slide(f"""
{title("Roadmap: from launch to the new customs system in 2030")}
{roadmap()}
""", src="")

# ================================================================================================= render
def html(slides=None, title="Sila business plan"):
    out = []
    for i, (body, src, hero) in enumerate(SLIDES if slides is None else slides, 1):
        # "dark": a section's opening, deep navy instead of a picture
        back = (f'<div class="hero" style="background:radial-gradient(140% 120% at 0% 0%, {mix("#ffffff", .1, NAVY)} 0%, {NAVY} 55%)"></div>' if hero == "dark"
                else f'<img class="hero" src="{IMG}/{hero}" alt="">' if hero else "")
        foot = "" if hero else f'<div class="foot"><span>{"Source: " + src if src else ""}</span><span style="flex:none">{i}</span></div>'
        out.append(f'<section class="slide">{back}{body}{foot}</section>')
    return (f'<!doctype html><html lang="en"><head><meta charset="utf-8"><title>{title}</title>'
            f"<style>{CSS}</style></head><body>" + "\n".join(out) + ("" if AR else f"<script>{TYPESET}</script>") + "</body></html>")


# The type, set as print sets Inter: its display cut from 28px up, spaced tighter, and its text cut below, spaced as
# Inter's designer gives it for each size (half of it: slides are read from further away); typographic apostrophes and
# quotes. The Arabic deck keeps IBM Plex Sans Arabic as it is (Arabic letters join, so they are never spaced apart): no script.
TYPESET = """(() => {
  if (document.documentElement.dir === "rtl") return;
  for (const el of document.querySelectorAll(".slide, .slide *")) {
    const size = parseFloat(getComputedStyle(el).fontSize);
    // (large lines balanced, paragraphs without a last word alone on its line)
    if (size >= 28) { el.style.fontFamily = '"Inter Display", Inter, sans-serif'; el.style.letterSpacing = "-0.018em"; el.style.textWrap = "balance"; }
    else { el.style.letterSpacing = (0.5 * (-0.0223 + 0.185 * Math.exp(-0.1745 * size))).toFixed(4) + "em"; el.style.textWrap = "pretty"; }
  }
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode())
    n.data = n.data.replace(/(\\w)'/g, "$1\\u2019").replace(/'(\\w)/g, "\\u2018$1").replace(/"(\\S)/g, "\\u201c$1").replace(/(\\S)"/g, "$1\\u201d");
})();"""


def flip_css(css):
    """a style mirrored right to left: sides, four-value boxes and corners, horizontal gradients and the one rotation"""
    other = {"left": "right", "right": "left"}
    side = lambda m: other[m[0]]
    css = re.sub(r"(?<![\w-])(?:left|right)(?=\s*:)", side, css)            # left: 120px
    css = re.sub(r"\b(margin|padding|border)-(left|right)\b", lambda m: m[1] + "-" + other[m[2]], css)
    css = re.sub(r"(?<=:)(?:left|right)\b", side, css)                        # text-align:left, transform-origin:left
    css = re.sub(r"border-radius:([\w.]+) ([\w.]+) ([\w.]+) ([\w.]+)", r"border-radius:\2 \1 \4 \3", css)
    css = re.sub(r"(?<![\w-])(padding|margin):([\w.-]+) ([\w.-]+) ([\w.-]+) ([\w.-]+)", r"\1:\2 \5 \4 \3", css)
    return css.replace("linear-gradient(90deg", "linear-gradient(270deg").replace("rotate(-", "rotate(")


def lead(css):
    """Arabic needs more space between lines than English (the platform sets 1.4 for headings, 1.8 for paragraphs)"""
    return re.sub(r"line-height:([\d.]+)(?=[;}\s]|$)", lambda m: f"line-height:{min(1.85, round(float(m[1]) * 1.18, 2)):g}", css)


def arabic(doc, tr=None, title="Sila business plan"):
    """the English deck in Arabic: each text node from its translation module, plan_ar.py for this deck (the build stops
    on any it lacks), the layout mirrored"""
    import html as H
    import plan_ar
    tr = tr or plan_ar
    head, body = doc.split("</head>", 1)
    head = head.replace('<html lang="en">', '<html lang="ar" dir="rtl">').replace(f"<title>{title}</title>", f"<title>{tr.TITLE}</title>")
    head = re.sub(r"<style>(.*)</style>", lambda m: "<style>" + lead(flip_css(m[1])) + "</style>", head, flags=re.S)
    body = re.sub(r'style="([^"]*)"', lambda m: f'style="{lead(flip_css(m[1]))}"', body)
    missing = []

    def node(m):
        raw = H.unescape(m[1])
        core = " ".join(raw.split())
        if not core:
            return m[0]
        text = tr.text(core)
        if text is None:
            if re.search(r"[A-Za-z]", core):
                missing.append(core)
                return m[0]
            text = core
        lead, trail = raw[:len(raw) - len(raw.lstrip())], raw[len(raw.rstrip()):]
        return ">" + H.escape(lead + tr.bidi(text) + trail, quote=False) + "<"
    body = re.sub(r">([^<]+)<", node, body)
    if missing:
        raise SystemExit(f"not in {tr.__name__}.py:\n" + "\n".join(sorted(set(missing))))
    return head + "</head>" + body


if __name__ == "__main__":  # build_gov.py imports this file for its design and its Arabic
    with open(os.path.join(HERE, "plan-ar.html" if AR else "plan.html"), "w", encoding="utf-8") as f:
        f.write(arabic(html()) if AR else html())
    print("slides", len(SLIDES))
