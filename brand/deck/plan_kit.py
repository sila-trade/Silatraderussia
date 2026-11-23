"""The business plan's design, shared by its decks: colours, the slide's CSS, line icons, and the drawings its slides are
made of (a journey, a row of events, the evidence chain, the parties around one file, a timeline point, a comparison
card). A deck sets the words they draw (EVENTS, CHAIN, SENDS, USES) and lays out its own slides; build_plan_ru.py is
the plan in Russian.
"""
import json, os

HERE = os.path.dirname(os.path.abspath(__file__))
IMG = "assets/img"
ICONS = json.load(open(os.path.join(HERE, "assets", "lucide.json"), encoding="utf-8"))
SVG_FONT = "Inter"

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


def ic(name, size=28, color=SEA, sw=1.75):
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
    """a drawing over the whole slide"""
    return f'<svg width="1920" height="1080" style="position:absolute;left:0;top:0;overflow:visible">{inner}</svg>'


ARROW_DEFS = (f'<defs><marker id="ah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="8" markerHeight="8" orient="auto">'
              f'<path d="M0 0 L10 5 L0 10 z" fill="{FAINT}"/></marker>'
              f'<marker id="ahs" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="8" markerHeight="8" orient="auto">'
              f'<path d="M0 0 L10 5 L0 10 z" fill="{SEA}"/></marker>'
              f'<marker id="ahb" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="8" markerHeight="8" orient="auto">'
              f'<path d="M0 0 L10 5 L0 10 z" fill="{BAD}"/></marker></defs>')

def tile(big, text, color=NAVY):
    return (f'<div class="card" style="padding:28px 30px;display:flex;flex-direction:column;justify-content:center">'
            f'<div class="num" style="font-size:44px;color:{color}">{big}</div><p style="font-size:18px;line-height:1.45;color:{BODY};margin-top:14px">{text}</p></div>')

def stat(big, label, note, size=50):
    return (f'<div class="card" style="padding:30px 32px"><div class="num" style="font-size:{size}px">{big}</div>'
            f'<div style="font-size:20px;font-weight:600;margin-top:18px">{label}</div><p class="small" style="margin-top:6px">{note}</p></div>')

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

# (what a deck sets before it draws them: each deck's own words)
EVENTS, CHAIN, SENDS, USES = [], [], [], []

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

def chain_strip(y=206):
    w, gap, x0 = 252, 33, 120
    arrows = svg(ARROW_DEFS + "".join(f'<line x1="{x0 + i * (w + gap) + w + 3}" y1="{y + 110}" x2="{x0 + (i + 1) * (w + gap) - 5}" y2="{y + 110}" stroke="{SEA}" stroke-width="2" marker-end="url(#ahs)"/>' for i in range(5)))
    cards = "".join(at(x0 + i * (w + gap), y, w, f'<div class="card" style="padding:30px 20px;height:210px;text-align:center;display:flex;flex-direction:column;align-items:center">{bubble(i_, 64)}'
                                                  f'<div style="font-size:22px;font-weight:600;margin-top:18px">{h}</div><p class="small" style="margin-top:6px;font-size:18px">{t}</p></div>')
                    for i, (i_, h, t) in enumerate(CHAIN))
    return arrows + cards

def screen(x, y, w, src, head, sub, ratio):
    return at(x, y, w, f'<div style="font-size:21px;font-weight:600;color:{NAVY}">{head}</div><p style="font-size:17px;color:{MUTED};margin-top:4px">{sub}</p>'
                       f'<img src="{IMG}/{src}" style="display:block;width:{w}px;height:{round(w / ratio)}px;margin-top:14px;border-radius:12px;border:1px solid {CARD_LINE}" alt="">')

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

def tl_point(x, year, text, color=SEA, big=False):
    return at(x - 230, 196, 460, f'<div style="display:flex;flex-direction:column;align-items:center;text-align:center">'
              f'<div style="height:26px;display:flex;align-items:center"><div style="width:{26 if big else 18}px;height:{26 if big else 18}px;border-radius:50%;background:{color};box-shadow:0 0 0 7px {mix(color, .13)}"></div></div>'
              f'<div class="num" style="font-size:38px;margin-top:16px;color:{color}">{year}</div>'
              f'<p style="font-size:18px;line-height:1.4;margin-top:10px;color:{INK}">{text}</p></div>')

def comp_card(icon_name, contest, rows):
    body = "".join(f'<div style="display:grid;grid-template-columns:620px 1fr;gap:40px;align-items:center;padding:18px 0;border-top:1px solid {LINE}">'
                   f'<div><div style="font-size:21px;font-weight:600;color:{NAVY}">{who}</div><p style="font-size:18px;line-height:1.4;color:{MUTED};margin-top:4px">{has}</p></div>'
                   f'<div class="row" style="gap:12px;align-items:flex-start">{ic("arrow-right", 22, SEA, 2.2)}<p style="font-size:19px;line-height:1.45;color:{NAVY};font-weight:500">{why}</p></div></div>'
                   for who, has, why in rows)
    return (f'<div class="card" style="padding:24px 34px 8px"><div class="row" style="align-items:center;gap:14px;padding-bottom:16px">{bubble(icon_name, 48)}'
            f'<div class="h3" style="font-size:23px">{contest}</div></div>{body}</div>')

# Inter's designer gives it for each size (half of it: slides are read from further away); typographic apostrophes and
# quotes.
TYPESET = """(() => {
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
