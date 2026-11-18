"""Sila strategy deck: 'The Trusted Trade Lane' (v2, reference style).

Editorial blue-gradient slides with full-bleed Blender glass heroes (brand/blender/sila_assets.py → deck-heroes),
heavy serif headlines with bold italic emphasis, hairline headers with dot indicators, faint giant background
words, (01) numbering and star-flare accents. Generates deck.html; render.js prints it to PDF.

    python3 build_deck.py && NODE_PATH=$(npm root -g) node render.js --previews
"""
import html, math, os

HERE = os.path.dirname(os.path.abspath(__file__))
IMG = "assets/img"

CSS = r"""
@font-face{font-family:"Cormorant";src:url(assets/fonts/cormorant-garamond-latin-500-normal.woff2);font-weight:500}
@font-face{font-family:"Cormorant";src:url(assets/fonts/cormorant-garamond-latin-600-normal.woff2);font-weight:600}
@font-face{font-family:"Cormorant";src:url(assets/fonts/cormorant-garamond-latin-700-normal.woff2);font-weight:700}
@font-face{font-family:"Cormorant";src:url(assets/fonts/cormorant-garamond-latin-500-italic.woff2);font-weight:500;font-style:italic}
@font-face{font-family:"Cormorant";src:url(assets/fonts/cormorant-garamond-latin-600-italic.woff2);font-weight:600;font-style:italic}
@font-face{font-family:"Cormorant";src:url(assets/fonts/cormorant-garamond-latin-700-italic.woff2);font-weight:700;font-style:italic}
@font-face{font-family:"Inter";src:url(assets/fonts/inter-latin-wght-normal.woff2);font-weight:100 900}
@font-face{font-family:"Amiri";src:url(assets/fonts/amiri-arabic-700-normal.woff2);font-weight:700}
@page{size:1920px 1080px;margin:0}
*{box-sizing:border-box;margin:0;padding:0}
html,body{background:#c9d6ea}
body{font-family:"Inter",system-ui,sans-serif;color:#2c4468;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.slide{width:1920px;height:1080px;position:relative;overflow:hidden;page-break-after:always;break-after:page}
.light{background:linear-gradient(116deg,rgba(255,255,255,0) 36%,rgba(255,255,255,.38) 46%,rgba(255,255,255,0) 57%),radial-gradient(1500px 1000px at 0% 0%,#f4f7fc 0%,#e3ebf7 48%,#c6d6ee 100%)}
.pale{background:linear-gradient(120deg,rgba(255,255,255,0) 30%,rgba(255,255,255,.3) 42%,rgba(255,255,255,0) 55%),radial-gradient(1400px 1000px at 100% 0%,#eef3fb 0%,#d5e2f3 50%,#b2c8e8 100%)}
.blue{background:linear-gradient(118deg,rgba(255,255,255,0) 30%,rgba(255,255,255,.22) 40%,rgba(255,255,255,0) 52%),linear-gradient(135deg,#e2ebf7 0%,#a7c0e5 28%,#5a86c7 56%,#24549e 80%,#0e2d63 100%)}
.hero{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.hdr{position:absolute;left:150px;right:150px;top:62px;display:flex;align-items:center;gap:26px;font-size:14px;letter-spacing:.3em;text-transform:uppercase;color:#5d7597;font-weight:500}
.hdr .rule{flex:1;height:1px;background:rgba(15,42,87,.18)}
.dots{display:flex;gap:10px;align-items:center}
.dots i{display:block;width:5px;height:5px;border-radius:50%;background:currentColor;opacity:.45}
.dots i.on{width:10px;height:10px;opacity:1;background:#2f5fa7}
.pg{position:absolute;right:150px;bottom:48px;font-size:14px;letter-spacing:.2em;color:#6f86a6}
.src{position:absolute;left:150px;bottom:48px;max-width:1350px;font-size:14px;line-height:1.4;color:#6f86a6}
.inv-txt .pg,.inv-txt .src{color:rgba(240,245,252,.8)}
.T{font-family:"Cormorant",Georgia,serif;font-weight:600;text-transform:uppercase;color:#0f2a57;line-height:.98;letter-spacing:.004em}
.T em{font-style:italic;font-weight:700}
.kick{font-size:15px;letter-spacing:.3em;text-transform:uppercase;color:#4f6d95;font-weight:600}
.body{font-size:24px;line-height:1.5;color:#2c4468}
.small{font-size:20px;line-height:1.5;color:#3d557a}
.lbl{font-size:21px;font-weight:650;color:#0f2a57}
.num{font-family:"Cormorant",Georgia,serif;font-style:italic;font-weight:600;color:#2f5fa7}
.ghost{position:absolute;font-family:"Cormorant",Georgia,serif;font-weight:600;text-transform:uppercase;letter-spacing:.04em;line-height:.8;color:rgba(15,42,87,.055);white-space:nowrap}
.hair{height:1px;background:rgba(15,42,87,.16)}
.chip{display:inline-flex;align-items:center;gap:10px;padding:8px 18px;border-radius:999px;background:rgba(255,255,255,.55);border:1px solid rgba(255,255,255,.8);font-size:15px;letter-spacing:.2em;text-transform:uppercase;font-weight:650;color:#0f2a57}
.glass{background:rgba(255,255,255,.5);border:1px solid rgba(255,255,255,.78);border-radius:22px;box-shadow:0 20px 60px -34px rgba(8,24,56,.55)}
.ok{color:#15735f} .warn{color:#9a620c} .bad{color:#a8323f}
.dotok{background:#1b7f6b} .dotwarn{background:#c48a20} .dotbad{background:#b43a48}
ul.l{list-style:none}
ul.l li{position:relative;padding-left:26px;margin:0 0 14px;font-size:22px;line-height:1.45}
ul.l li:before{content:"";position:absolute;left:0;top:16px;width:12px;height:1px;background:#2f5fa7}
ul.l.x li:before{background:#a8323f} ul.l.v li:before{background:#15735f}
table.t{width:100%;border-collapse:collapse;font-size:22px;line-height:1.4}
table.t td{padding:15px 18px;border-top:1px solid rgba(15,42,87,.14);vertical-align:top}
table.t tr:last-child td{border-bottom:1px solid rgba(15,42,87,.14)}
table.t td.k{font-weight:650;color:#0f2a57}
table.t tr.hi td{background:rgba(255,255,255,.5)}
table.t td.was{color:#7b4d55} table.t td.now{color:#1d4b41}
"""

def dots(n=9, on=0):
    return '<span class="dots">' + "".join(f'<i class="{"on" if i == on else ""}"></i>' for i in range(n)) + "</span>"

def icon(name, size=80, style=""):
    return f'<img src="{IMG}/icon-{name}.png" style="width:{size}px;height:{size}px;object-fit:contain;{style}" alt="">'

def mark(h=60, style=""):
    return f'<img src="{IMG}/logo-emblem-mark.png" style="height:{h}px;width:auto;{style}" alt="Sila">'

def flare(x, y, w=900, h=520, color="rgba(255,255,255,.75)", op=1):
    """Thin crossing lines with a four-point star where they meet (the reference's lens flare)."""
    cx, cy = w * .5, h * .5
    gid = f"fg{x}{y}"
    return (f'<svg style="position:absolute;left:{x}px;top:{y}px;opacity:{op}" width="{w}" height="{h}" aria-hidden="true">'
            f'<defs><radialGradient id="{gid}"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>'
            f'<line x1="0" y1="{h * .12}" x2="{w}" y2="{h * .88}" stroke="{color}" stroke-width="1"/>'
            f'<line x1="{w * .08}" y1="{h}" x2="{w * .92}" y2="0" stroke="{color}" stroke-width="1"/>'
            f'<circle cx="{cx}" cy="{cy}" r="46" fill="url(#{gid})"/>'
            f'<path d="M{cx} {cy - 70} L{cx + 5} {cy - 5} L{cx + 70} {cy} L{cx + 5} {cy + 5} L{cx} {cy + 70} L{cx - 5} {cy + 5} L{cx - 70} {cy} L{cx - 5} {cy - 5} Z" fill="#fff" opacity=".9"/></svg>')

def T(t, size=84, kick="", color="#0f2a57"):
    k = f'<div class="kick" style="margin-bottom:22px">{kick}</div>' if kick else ""
    return f'<div>{k}<h1 class="T" style="font-size:{size}px;color:{color}">{t}</h1></div>'

def at(x, y, w, inner, style=""):
    return f'<div style="position:absolute;left:{x}px;top:{y}px;width:{w}px;{style}">{inner}</div>'

def veil(direction="90deg", a=.72, b=.32, stop=58):
    return f'<div style="position:absolute;inset:0;background:linear-gradient({direction},rgba(236,242,250,{a}) 0%,rgba(236,242,250,{b}) {stop - 18}%,rgba(236,242,250,0) {stop}%)"></div>'

class Deck:
    def __init__(self):
        self.slides = []

    def add(self, body, section="", bg="light", src="", bare=False, inv=False):
        self.slides.append(dict(body=body, section=section, bg=bg, src=src, bare=bare, inv=inv))

    def html(self):
        out, total = [], len(self.slides)
        for i, s in enumerate(self.slides, 1):
            bg = s["bg"]
            if bg.endswith(".jpg") and not os.path.exists(os.path.join(HERE, IMG, bg)):
                bg = "pale"  # hero not rendered yet: plain gradient so the content still reads
            cls = bg if bg in ("light", "pale", "blue") else ""
            back = f'<img class="hero" src="{IMG}/{bg}" alt="">' if bg.endswith(".jpg") else ""
            chrome = ""
            if not s["bare"]:
                chrome = (f'<div class="hdr"><span>Sila · The Trusted Trade Lane&nbsp;&nbsp;|&nbsp;&nbsp;{html.escape(s["section"])}</span>'
                          f'<span class="rule"></span>{dots(9, (i - 1) % 9)}</div><div class="pg">{i:02d} / {total:02d}</div>')
                if s["src"]:
                    chrome += f'<div class="src">Source: {s["src"]}</div>'
            wrap = " inv-txt" if s["inv"] else ""
            out.append(f'<section class="slide {cls}{wrap}">{back}{s["body"]}{chrome}</section>')
        return ('<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Sila — The Trusted Trade Lane</title>'
                f"<style>{CSS}</style></head><body>" + "\n".join(out) + "</body></html>")

D = Deck()
arrow_defs = '<defs><marker id="ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto"><path d="M0,1 L9,5 L0,9" fill="none" stroke="#5f82b6" stroke-width="1.5"/></marker></defs>'

def chipnode(x, y, name, sub, ic, warn=False, w=330):
    ring = "box-shadow:0 0 0 2px rgba(168,50,63,.35) inset;" if warn else ""
    return at(x, y, w, f'<div class="glass" style="display:flex;align-items:center;gap:16px;padding:16px 20px;{ring}">{icon(ic, 60)}'
                       f'<div><div class="lbl" style="font-size:21px">{name}</div><div style="font-size:16px;color:#5d7597;margin-top:2px">{sub}</div></div></div>')

def cols3(items, render, border="rgba(15,42,87,.16)", pad=34):
    return "".join(f'<div style="padding:0 {pad}px;{f"border-left:1px solid {border};" if i else ""}">{render(i, it)}</div>' for i, it in enumerate(items))

# ================================================================================================ 01 COVER
D.add(f"""
{veil("90deg", .7, .35, 56)}
<div class="hdr"><span style="display:flex;align-items:center;gap:18px">{mark(34)}<span style="font-family:Cormorant;font-size:24px;letter-spacing:.32em;color:#0f2a57;font-weight:600">SILA</span><span style="font-family:Amiri;font-size:22px;color:#2f5fa7;letter-spacing:0">صلة</span></span>
 <span class="rule"></span><span>Strategy &amp; programme · September 2026</span>{dots(9, 0)}</div>
{at(150, 240, 1000, T("The trusted<br><em>trade lane</em>", 150))}
{at(150, 610, 360, '<div class="lbl" style="font-size:22px">Programme:</div><div class="small" style="margin-top:8px">The Kuwait Pre-Arrival Programme, run on Sila</div>')}
{at(560, 610, 400, '<div class="lbl" style="font-size:22px">Prepared for:</div><div class="small" style="margin-top:8px">Kuwait Customs, the border agencies and the trade community</div>')}
{at(150, 970, 900, '<div class="kick">Confidential draft &nbsp;·&nbsp; for discussion</div>')}
""", bg="cover-sea.jpg", bare=True)

# ================================================================================================ 02 EXECUTIVE SUMMARY
ex = [("The problem", "Kuwait Customs sees most shipments only when the declaration is filed, often after the goods arrive, and the documents are scans nobody can verify.",
       "Everyone in the chain pays for it: waiting trucks, demurrage, queries, rejections and fraud."),
      ("The solution", "The Kuwait Pre-Arrival Programme, run on Sila: one verified file per shipment, shared with customs days before arrival.",
       "Customs sets a lane early: green, yellow or red. Clean cargo moves; risky cargo is targeted."),
      ("Why everyone says yes", "Nothing is replaced. MicroClear stays the legal system. Brokers keep the declaration. Traders keep sending documents as today.",
       "Every actor gains before anyone pays. Money follows value.")]
D.add(f"""
<div class="ghost" style="left:110px;top:150px;font-size:300px">Summary</div>
{at(150, 150, 1400, T("Executive <em>summary</em>", 96, "In one page"))}
{at(116, 360, 1690, '<div style="display:grid;grid-template-columns:1fr 1fr 1fr">' + cols3(ex, lambda i, e: f'<div class="num" style="font-size:44px">({i + 1:02d})</div><div class="lbl" style="margin-top:14px;font-size:25px">{e[0]}</div><p class="body" style="margin-top:14px">{e[1]}</p><p class="small" style="margin-top:14px;color:#5d7597">{e[2]}</p>') + '</div>')}
{at(150, 800, 1620, f'<div class="hair"></div><div style="display:flex;align-items:center;gap:30px;margin-top:30px">{mark(64)}<div><div class="kick">North star</div><p class="T" style="font-size:40px;margin-top:10px;text-transform:none;line-height:1.15">By the ~2030 decision on Kuwait’s customs system, <em>Sila is the platform Kuwait’s trade consolidates onto.</em></p></div></div>')}
""", "Executive summary")

# ================================================================================================ 03 NORTH STAR (emblem hero)
st = [("Documents", "Verified files for every shipment; free tools for brokers and officers."),
      ("Data", "Customs and agencies see shipments before arrival and set the lane."),
      ("Flow", "Delivery orders, release, gate slots: the port community system Kuwait lacks."),
      ("Core", "The national trade single window, customs processing inside or behind it.")]
row = "".join(f'<div style="padding-right:26px"><div class="num" style="font-size:40px">({i + 1:02d})</div><div class="T" style="font-size:40px;margin-top:10px">{a}</div><p class="small" style="margin-top:10px">{b}</p></div>' for i, (a, b) in enumerate(st))
D.add(f"""
{veil("90deg", .6, .25, 55)}
{at(150, 170, 1050, T("Our north<br><em>star</em>", 120, "The main goal"))}
{at(150, 470, 880, '<p class="body" style="font-size:27px">Become Kuwait’s consolidated trade and customs platform. We start at the edges nobody owns today and grow inward, so every step is useful on its own and makes the next one natural.</p>')}
{at(150, 680, 1180, f'<div style="display:grid;grid-template-columns:repeat(4,1fr)">{row}</div>')}
{at(150, 915, 1150, '<div class="small"><b style="color:#0f2a57">Why now:</b> the MicroClear contract, run by GCS since 2005, ends around 2030. Kuwait must renew, replace or modernise, and the layers around it are still empty.</div>')}
""", "North star", bg="hero-emblem-right.jpg")

# ================================================================================================ DIVIDERS
def divider(num, t, sub):
    D.add(f"""
{veil("90deg", .9, .55, 72)}
<div class="hdr"><span>Part {["one", "two", "three"][int(num) - 1]}</span><span class="rule"></span>{dots(3, int(num) - 1)}</div>
{at(150, 250, 1100, f'<div class="num" style="font-size:180px;line-height:1;opacity:.75">({int(num):02d})</div>')}
{at(150, 470, 1150, T(t, 110))}
{at(150, 790, 900, f'<p class="body" style="font-size:27px">{sub}</p>')}
""", bg="sea-plate.jpg", bare=True)

divider("1", "The solution<br>for <em>government</em>", "What Kuwait Customs and the border agencies face today, and how the Pre-Arrival Programme solves it without replacing anything.")

# ================================================================================================ TODAY: FLOW
def painline(x, y, w, n, text):
    return at(x, y, w, f'<div style="display:flex;gap:14px;align-items:flex-start"><span class="num" style="font-size:30px;color:#a8323f;line-height:1">({n:02d})</span><span class="small" style="color:#6e3b44">{text}</span></div>')

D.add(f"""
<div class="ghost" style="left:110px;top:150px;font-size:300px">Today</div>
{at(150, 150, 1500, T("How imports clear <em>today</em>", 84, "The current process"))}
{at(150, 290, 1300, '<p class="body">The data reaches customs late, in pieces, and as scans. Every step waits for the one before it.</p>')}
<svg width="1920" height="1080" style="position:absolute;left:0;top:0" aria-hidden="true">{arrow_defs}
 <g stroke="#5f82b6" stroke-width="1.5" fill="none" stroke-dasharray="6 7" marker-end="url(#ar)">
  <path d="M482 480 L 620 480"/><path d="M952 480 L 1090 480"/><path d="M1422 480 C 1500 480, 1560 520, 1600 580"/>
  <path d="M786 530 L 786 650"/><path d="M1256 530 L 1256 650"/><path d="M952 700 L 1090 700"/></g>
 <g font-family="Inter" font-size="17" fill="#5d7597"><text x="494" y="466">email · WhatsApp</text><text x="966" y="466">forwards, chases</text>
  <text x="1480" y="506">types it in</text><text x="800" y="600">paper B/L + Civil ID</text><text x="1270" y="600">at declaration</text></g></svg>
{chipnode(150, 440, "Exporter abroad", "sends PDFs and scans", "overview")}
{chipnode(620, 440, "Importer", "collects documents", "inbox")}
{chipnode(1090, 440, "Customs broker", "retypes everything", "drafts")}
{chipnode(1440, 590, "MicroClear", "customs system", "health")}
{chipnode(620, 660, "Shipping agent", "delivery order at the counter", "ebl")}
{chipnode(1090, 660, "Customs officer", "first sees the file here", "filings", True)}
{painline(150, 830, 380, 1, "Documents arrive in pieces, by email and WhatsApp.")}
{painline(560, 830, 390, 2, "A scan can’t be verified: fakes and undervalued invoices look real.")}
{painline(980, 830, 390, 3, "Customs and 18 agencies see the goods only at declaration.")}
{painline(1400, 830, 380, 4, "Trucks and containers wait while queries go back and forth.")}
""", "Today", src="KGAC import workflow and broker role; Customs Instruction 50/2003 Art. 17; MicroClear routing to 18 agencies (research note 14 §1).")

# ================================================================================================ FIVE PROBLEMS
probs = [("No data before arrival", "Pre-arrival exists only for land imports (since May 2026). For sea cargo the manifest is due 36 hours <i>after</i> arrival."),
         ("Documents nobody can verify", "Certificates, invoices and permits arrive as scans. Fakes and undervaluation are hard to spot, and are money-laundering risks."),
         ("Crisis load at the borders", "Since Hormuz closed (28 Feb 2026), imports moved onto roads through Saudi Arabia. Customs ran emergency plans around the clock."),
         ("Agencies see goods late", "Food, health, environment and industry agencies see a shipment only once the declaration exists."),
         ("A core near its end", "MicroClear has run since 2005 under a contract ending around 2030, with no public interface to build on.")]
D.add(f"""
<div class="ghost" style="left:110px;top:150px;font-size:300px">Problems</div>
{at(150, 150, 1500, T("Five problems customs <em>lives with</em>", 84, "Customs today"))}
{at(124, 350, 1672, '<div style="display:grid;grid-template-columns:repeat(5,1fr)">' + cols3(probs, lambda i, p: f'<div class="num" style="font-size:40px">({i + 1:02d})</div><div class="T" style="font-size:34px;margin-top:14px;line-height:1.04">{p[0]}</div><p class="small" style="margin-top:14px">{p[1]}</p>', pad=26) + '</div>')}
{at(150, 800, 1620, '<div class="hair"></div><div style="display:flex;gap:28px;align-items:baseline;margin-top:26px"><span class="kick" style="color:#2f5fa7;flex:none">The insight</span><p class="body" style="font-size:26px">Customs <b style="color:#0f2a57">already requires</b> every supporting document electronically. What it gets are unverifiable scans, uploaded at the last minute. <b style="color:#0f2a57">Sila makes the same documents verified, structured and early.</b></p></div>')}
""", "Customs today", src="Customs Instruction 24/2026; GCC Common Customs Law Art. 30(e); Hormuz timeline and KGAC emergency plans; FATF 2024 evaluation (notes 13–14).")

# ================================================================================================ THE PROGRAMME (seal hero)
pr = [("Earlier", "customs sees each shipment days before it arrives."),
      ("Trusted", "every document is signed, fingerprinted, checked, and verifiable in seconds."),
      ("Targeted", "customs sets a green, yellow or red lane before arrival."),
      ("Joined up", "agencies issue permits ahead of time, from the same file."),
      ("Safe to adopt", "MicroClear stays the legal system; brokers keep the declaration.")]
lst = "".join(f'<div style="display:flex;gap:20px;align-items:baseline;padding:15px 0;border-top:1px solid rgba(15,42,87,.14)"><span class="num" style="font-size:30px;flex:none;width:58px">({i + 1:02d})</span><span class="body"><b style="color:#0f2a57">{a}:</b> {b}</span></div>' for i, (a, b) in enumerate(pr))
D.add(f"""
{veil("90deg", .75, .35, 62)}
{at(150, 150, 1000, T("The Kuwait<br><em>Pre-Arrival</em><br>Programme", 100, "The solution"))}
{at(150, 520, 930, '<p class="body" style="font-size:27px;color:#0f2a57">Verified trade data before the goods arrive, for sea, air and land, without replacing MicroClear.</p>')}
{at(150, 640, 930, lst)}
""", "The programme", bg="hero-seal-right.jpg")

# ================================================================================================ HOW IT WORKS
steps = [("Register", "Importer or broker registers the expected shipment; the exporter gets a link or an email.", "Before shipping"),
         ("Send", "Exporter or forwarder sends documents the easy way: email, portal, API or CargoWise.", "Before shipping"),
         ("Verify", "Sila reads, checks and fingerprints them, and a verified company signs.", "Before shipping"),
         ("Screen", "Customs and agencies screen the file, set the lane and issue permits.", "Days before arrival"),
         ("Declare", "The broker’s MicroClear declaration is pre-filled from the verified data.", "Before arrival"),
         ("Release", "Green lane releases on arrival; delivery order and gate slot follow.", "On arrival")]
xs = [150 + i * 280 for i in range(6)]
line = '<div style="position:absolute;left:150px;right:150px;top:470px;height:2px;background:linear-gradient(90deg,#bcd0ee,#2f5fa7 70%,#15735f)"></div>'
nodes = "".join(f'<div style="position:absolute;left:{x}px;top:462px;width:18px;height:18px;border-radius:50%;background:#fff;box-shadow:0 0 0 5px rgba(47,95,167,.25)"></div>' for x in xs)
stepcols = "".join(at(x, 510, 250, f'<div class="num" style="font-size:40px">({i + 1:02d})</div><div class="kick" style="margin-top:10px;font-size:13px;color:#2f5fa7">{w}</div><div class="T" style="font-size:40px;margin-top:8px">{t}</div><p class="small" style="margin-top:10px">{d}</p>') for i, ((t, d, w), x) in enumerate(zip(steps, xs)))
D.add(f"""
<div class="ghost" style="left:110px;top:150px;font-size:300px">Six steps</div>
{at(150, 150, 1500, T("How it <em>works</em>", 96, "Six steps, one verified file"))}
{at(150, 300, 1300, '<p class="body">Each party does one small thing and sees what it needs. Nobody retypes; nobody is replaced.</p>')}
{line}{nodes}{stepcols}
{at(150, 905, 1400, '<div class="small" style="color:#5d7597">After release, the record stays for post-clearance audit and integrity analytics.</div>')}
""", "How it works")

# ================================================================================================ TWO TIMELINES (hourglass hero)
def seg(x, w, color, text, y):
    return f'<div style="position:absolute;left:{x}px;top:{y}px;width:{w}px;height:58px;border-radius:30px;background:{color};color:#fff;font-size:18px;font-weight:600;display:flex;align-items:center;padding:0 20px;white-space:nowrap;overflow:hidden">{text}</div>'
D.add(f"""
{veil("270deg", .8, .45, 68)}
{at(900, 150, 880, T("One shipment,<br><em>two timelines</em>", 96, "When customs can act"))}
<div style="position:absolute;left:1500px;top:440px;height:420px;width:2px;background:#0f2a57;opacity:.7"></div>
{at(1512, 434, 200, '<div class="kick" style="color:#0f2a57">Arrival</div>')}
{at(900, 470, 560, '<div class="kick" style="color:#a8323f">Today</div>')}
{seg(900, 596, "rgba(96,118,152,.6)", "Goods travelling · customs has nothing yet", 510)}{seg(1506, 136, "#a8323f", "First look", 510)}{seg(1648, 132, "#9a620c", "Wait", 510)}
{at(900, 584, 580, '<p class="small">Customs and agencies meet the file after arrival; every question costs waiting time.</p>')}
{at(900, 690, 560, '<div class="kick" style="color:#15735f">With Sila</div>')}
{seg(900, 196, "#6f96d2", "Verified", 730)}{seg(1102, 250, "#2f5fa7", "Screened · lane set", 730)}{seg(1358, 136, "#1a3a6b", "Declared", 730)}{seg(1506, 274, "#15735f", "Green lane · released", 730)}
{at(900, 804, 580, '<p class="small">Questions answered while the goods travel. Clean cargo leaves on arrival; risky cargo meets a planned inspection.</p>')}
""", "Timelines", bg="hero-hourglass-left.jpg", src="Illustrative sequence; durations vary by mode and lane and are measured in the pilot.")

# ================================================================================================ WHAT CUSTOMS SEES
rows = [("KW-PRE-26-0481", "Cotton fabric", "Ningbo → Shuwaikh", "6 days", "ok", "Green"),
        ("KW-PRE-26-0479", "Steel H-sections", "Izmir → Shuaiba", "4 days", "bad", "Red · inspect"),
        ("KW-PRE-26-0476", "Dried chillies", "Mumbai → KWI air", "1 day", "warn", "Yellow · permit"),
        ("KW-PRE-26-0474", "Food preparations", "Riyadh → Nuwaiseeb", "Tomorrow", "ok", "Green"),
        ("KW-PRE-26-0470", "Washing machines", "Jebel Ali → Shuwaikh", "2 days", "warn", "Yellow · query")]
trs = "".join(f"""<div style="display:grid;grid-template-columns:230px 1fr 1fr 140px 200px;align-items:center;padding:17px 26px;border-top:1px solid rgba(15,42,87,.1);font-size:19px">
  <span style="font-family:ui-monospace,Menlo,monospace;font-size:17px;color:#0f2a57">{a}</span><span>{b}</span><span style="color:#5d7597">{c}</span><span>{d}</span>
  <span style="display:flex;align-items:center;gap:10px;font-weight:600" class="{t}"><i class="dot{t}" style="display:block;width:10px;height:10px;border-radius:50%"></i>{l}</span></div>""" for a, b, c, d, t, l in rows)
side = "".join(f'<div style="display:flex;gap:18px;align-items:center;padding:20px 0;border-top:1px solid rgba(15,42,87,.14)">{icon(ic, 58)}<div><div class="lbl">{t}</div><div style="font-size:17px;color:#5d7597;margin-top:3px">{d}</div></div></div>' for ic, t, d in [("verify", "Verified documents", "Signed, fingerprinted, source-checked"), ("stats", "Risk and history", "Value benchmarks, trader record, issuers"), ("documents", "Agency view", "Permits on the same file"), ("queue", "Act before arrival", "Ask, plan inspection, set lane")])
D.add(f"""
<div class="ghost" style="left:110px;top:150px;font-size:300px">The desk</div>
{at(150, 150, 1500, T("What customs <em>sees</em>", 96, "Sila Customs · the pre-arrival desk"))}
{at(150, 330, 1080, f'<div class="glass" style="padding:24px 0 8px"><div style="display:flex;justify-content:space-between;align-items:center;padding:0 26px 16px"><span class="lbl" style="font-size:23px">Arriving this week</span><span class="kick" style="font-size:12px">Illustrative</span></div><div style="display:grid;grid-template-columns:230px 1fr 1fr 140px 200px;padding:0 26px 10px;font-size:13px;letter-spacing:.24em;text-transform:uppercase;color:#6f86a6"><span>Shipment</span><span>Goods</span><span>Route</span><span>Arrives</span><span>Lane</span></div>{trs}</div>')}
{at(1300, 330, 470, side)}
{at(150, 860, 1080, '<p class="small" style="color:#5d7597">The officer always decides. The legal release is recorded in MicroClear.</p>')}
""", "Sila Customs", bg="pale")

# ================================================================================================ CUSTOMS: TODAY VS WITH SILA
cmp_rows = [("When data arrives", "At declaration, often after the goods arrive", "Days before arrival, for every mode"),
            ("Document trust", "Scans uploaded by the broker; unverifiable", "Signed, fingerprinted, source-checked; verifiable by number or copy"),
            ("Targeting", "At the border, under time pressure", "Before arrival, with risk flags and history"),
            ("Inspections", "Many shipments inspected to find few problems", "Clean cargo passes; inspections focus on real risk"),
            ("Revenue", "Undervaluation and fake certificates hard to catch", "Value benchmarks, duplicate-invoice and issuer checks"),
            ("Crisis response", "Emergency plans and extra field teams", "Lanes and corridors adjusted in days"),
            ("Agencies", "See goods at declaration; permits delay release", "See goods before arrival; permits ready in time"),
            ("The core system", "Legacy platform; contract ends around 2030", "Modernise step by step; MicroClear stays in charge")]
trs = "".join(f"<tr class='{'hi' if i == len(cmp_rows) - 1 else ''}'><td class='k' style='width:20%'>{k}</td><td class='was' style='width:38%'>{a}</td><td class='now' style='width:42%'>{b}</td></tr>" for i, (k, a, b) in enumerate(cmp_rows))
D.add(f"""
{at(150, 150, 1600, T("Customs: today vs. <em>with Sila</em>", 84, "Kuwait Customs (KGAC)"))}
{at(150, 320, 1620, f'<div style="display:grid;grid-template-columns:20% 38% 42%;margin-bottom:14px"><span></span><span><span class="chip" style="color:#a8323f">Today</span></span><span><span class="chip" style="color:#15735f">With Sila</span></span></div><table class="t">{trs}</table>')}
""", "Customs", bg="light", src="Research notes 13–14; strategy document 06 §2.")

# ================================================================================================ LANES (blue statement)
lanes = [("Green", "#c4ecde", "Verified, consistent, low risk.", ["Released on arrival", "Document check only if needed", "The trader’s record grows"]),
         ("Yellow", "#f6e2b0", "Something needs confirming.", ["Customs asks before arrival", "Or books a documentary check", "The answer arrives while goods travel"]),
         ("Red", "#f5c2c8", "High risk or a serious mismatch.", ["Inspection planned in advance", "Place and time set before arrival", "No surprise at the border"])]
lanecols = cols3(lanes, lambda i, L: f'<div class="T" style="font-size:76px;color:{L[1]}"><em>{L[0]}</em></div><p style="font-size:26px;line-height:1.4;color:#fff;font-weight:600;margin-top:16px">{L[2]}</p><div style="margin-top:20px">' + "".join(f'<p style="font-size:22px;line-height:1.5;color:rgba(240,245,252,.9);padding:10px 0;border-top:1px solid rgba(255,255,255,.25)">{x}</p>' for x in L[3]) + '</div>', border="rgba(255,255,255,.35)", pad=40)
D.add(f"""
{flare(1080, 40, 820, 480, op=.7)}
{at(150, 150, 1400, T("Three lanes, set<br><em>before arrival</em>", 96, "How decisions work"))}
{at(150, 420, 1100, '<p class="body" style="color:#1c3764">Sila suggests a lane from the checks. The officer decides. The legal release is recorded in MicroClear, as today.</p>')}
{at(110, 560, 1700, f'<div style="display:grid;grid-template-columns:repeat(3,1fr)">{lanecols}</div>')}
""", "Lanes", bg="blue", inv=True)

# ================================================================================================ AGENCIES
agency_rows = [("Visibility", "See regulated goods only at declaration", "Flagged before arrival by HS code and origin"),
               ("Permits", "Processed after the declaration; goods wait", "Issued before arrival from the same verified file"),
               ("Risk", "Food and health risks found at the port", "Screened early, with the exporter’s history"),
               ("Coordination", "Calls and emails between agencies", "One shared view with customs")]
trs = "".join(f"<tr><td class='k' style='width:22%'>{k}</td><td class='was' style='width:37%'>{a}</td><td class='now' style='width:41%'>{b}</td></tr>" for k, a, b in agency_rows)
D.add(f"""
<div class="ghost" style="left:110px;top:620px;font-size:280px">Agencies</div>
{at(150, 150, 760, T("Other agencies:<br><em>ahead of the goods</em>", 80, "Food · health · environment · industry"))}
{at(150, 460, 700, '<p class="body">MicroClear already routes declarations to 18 government agencies. With Sila they see their shipments earlier and act before arrival.</p>')}
{at(960, 250, 810, f'<div style="display:grid;grid-template-columns:22% 37% 41%;margin-bottom:14px"><span></span><span><span class="chip" style="color:#a8323f">Today</span></span><span><span class="chip" style="color:#15735f">With Sila</span></span></div><table class="t" style="font-size:21px">{trs}</table>')}
""", "Agencies", bg="pale", src="KGAC WTO single-window notification, June 2025 (Cabinet Resolution 73/2015); KPA coordination with MOH, PAFN, PAI, EPA (note 14).")

# ================================================================================================ THE STATE
state = [("Resilient supply", "Food, medicine and goods keep moving when routes change, as after Hormuz."),
         ("International standards", "Pre-arrival processing (WTO Trade Facilitation Agreement Art. 7.1) and advance electronic data (WCO SAFE Framework)."),
         ("Clean trade", "Fake certificates, undervaluation and duplicate invoices caught early: a stronger case in FATF follow-up."),
         ("Protected revenue", "Duty assessed on verified values, benchmarked by product and origin."),
         ("Data kept in Kuwait", "Hosted in Kuwait under national cybersecurity rules; only fingerprints ever leave."),
         ("A national platform", "A Kuwaiti trade backbone that can grow into the single window by 2030.")]
cells = "".join(f'<div style="padding:22px 30px 22px 0;border-top:1px solid rgba(15,42,87,.14)"><div style="display:flex;gap:18px;align-items:baseline"><span class="num" style="font-size:32px">({i + 1:02d})</span><span class="T" style="font-size:36px">{a}</span></div><p class="small" style="margin-top:8px;padding-left:66px">{b}</p></div>' for i, (a, b) in enumerate(state))
D.add(f"""
<div class="ghost" style="left:110px;top:150px;font-size:300px">Kuwait</div>
{at(150, 150, 1500, T("What Kuwait <em>gains</em>", 96, "The state"))}
{at(150, 360, 1620, f'<div style="display:grid;grid-template-columns:1fr 1fr;column-gap:70px">{cells}</div>')}
""", "The state", bg="light", src="FATF/MENAFATF mutual evaluation 2024; NCSC data classification framework 2025; national cybersecurity controls 2026 (note 13).")

# ================================================================================================ ARCHITECTURE
D.add(f"""
<div class="ghost" style="left:110px;top:150px;font-size:300px">Together</div>
{at(150, 150, 1600, T("Sila works <em>with</em> MicroClear", 84, "Architecture in one picture"))}
{at(150, 290, 1450, '<p class="body">MicroClear stays the legal system that decides, collects duty and releases. Sila makes what flows into it early and trustworthy, and carries the result back to the chain.</p>')}
<svg width="1920" height="1080" style="position:absolute;left:0;top:0" aria-hidden="true">{arrow_defs}
 <rect x="580" y="430" width="560" height="450" rx="30" fill="rgba(255,255,255,.28)" stroke="rgba(47,95,167,.45)" stroke-width="1.5" stroke-dasharray="6 8"/>
 <g stroke="#2f5fa7" stroke-width="2" fill="none" marker-end="url(#ar)"><path d="M480 520 L 610 520"/><path d="M480 720 L 610 720"/><path d="M1110 520 L 1300 520"/><path d="M1110 660 L 1300 660"/></g>
 <g stroke="#15735f" stroke-width="2" fill="none" stroke-dasharray="8 7" marker-end="url(#ar)"><path d="M1330 720 L 1330 930 L 860 930 L 860 870"/></g>
 <g font-family="Inter" font-size="17" fill="#5d7597"><text x="492" y="506">documents</text><text x="492" y="706">documents</text><text x="1124" y="506">pre-filled data</text><text x="1124" y="646">lane decision</text><text x="900" y="918" fill="#15735f">release status back to the chain</text></g>
 <text x="604" y="466" font-family="Inter" font-size="14" letter-spacing="5" fill="#2f5fa7">SILA</text></svg>
{chipnode(150, 480, "Exporters", "and forwarders", "overview")}
{chipnode(150, 680, "Importers", "and brokers", "inbox")}
{chipnode(610, 480, "Verify &amp; check", "sign, fingerprint, cross-check", "verify")}
{chipnode(610, 620, "Pre-arrival desk", "customs and agencies set the lane", "queue")}
{chipnode(610, 760, "Release network", "delivery orders, gates, trucks", "ebl")}
{chipnode(1300, 470, "Broker files", "pre-filled; later a direct channel", "drafts")}
{chipnode(1300, 610, "MicroClear decides", "duty, legal release, audit", "health")}
{at(1380, 760, 400, '<p class="small" style="font-size:18px">A direct channel is realistic: express couriers have filed into MicroClear through a direct automated link since at least 2018 (note 14 §1.4).</p>')}
""", "Architecture", bg="pale")

# ================================================================================================ ADOPTION
phases = [("A", "Free tools, month one", "No contract, no IT change", ["Verify any Sila document by its number", "Check report inside the declaration upload", "Free accounts with shipment look-up", "Heads-up on tomorrow’s arrivals", "Monthly integrity brief for the risk unit"]),
          ("B", "Pilot lane", "One lane, agreed KPIs", ["Pre-arrival desk with lanes", "Agencies join for their goods", "Trusted lane for compliant shipments", "Results published"]),
          ("C", "Scale", "All lanes and modes", ["Data channel with MicroClear/GCS", "Delivery orders and release", "Corridors: Saudi, UAE, GCC link"]),
          ("D", "Consolidate", "The ~2030 decision", ["The national trade single window", "Customs processing inside or behind it"])]
phcols = cols3(phases, lambda i, p: f'<div class="T" style="font-size:76px;color:#2f5fa7"><em>{p[0]}</em></div><div class="lbl" style="font-size:24px;margin-top:6px">{p[1]}</div><div class="kick" style="font-size:12px;margin-top:6px">{p[2]}</div><ul class="l" style="margin-top:22px">' + "".join(f"<li style='font-size:20px'>{x}</li>" for x in p[3]) + '</ul>', pad=30)
D.add(f"""
<div class="ghost" style="left:110px;top:150px;font-size:300px">Adoption</div>
{at(150, 150, 1500, T("How customs <em>adopts</em> it", 84, "Step by step, low risk"))}
{at(150, 290, 1300, '<p class="body">Customs gets value before it signs anything. Every step is useful on its own.</p>')}
{at(120, 400, 1680, f'<div style="display:grid;grid-template-columns:1.3fr 1fr 1fr 1fr">{phcols}</div>')}
""", "Adoption", bg="light")

# ================================================================================================ PILOT (blue)
pl = [("Air cargo", "Kuwait International Airport", "Short cycle, easy to measure, few parties"),
      ("Land", "Nuwaiseeb border", "Most urgent today: rerouted traffic, truck queues"),
      ("Sea", "Shuwaikh", "Largest revenue impact; needs willing carriers")]
kpis = ["Days from arrival to release", "Share of shipments pre-cleared", "Inspection hit rate", "Duty recovered from valuation corrections", "Truck waiting hours at the border", "Demurrage and detention avoided"]
lanes_html = "".join(f'<div style="padding:20px 0;border-top:1px solid rgba(255,255,255,.3)"><div class="T" style="font-size:44px;color:#fff">{a} <em style="color:#d6e5f8">· {b}</em></div><p style="font-size:21px;color:rgba(240,245,252,.88);margin-top:6px">{c}</p></div>' for a, b, c in pl)
kpi_html = "".join(f'<p style="font-size:22px;color:#fff;padding:13px 0;border-top:1px solid rgba(255,255,255,.3)"><span class="num" style="color:#d6e5f8;font-size:26px;margin-right:14px">({i + 1:02d})</span>{k}</p>' for i, k in enumerate(kpis))
D.add(f"""
{at(150, 150, 1500, T("The pilot we <em>propose</em>", 96, "Pre-Arrival Programme · phase one"))}
{at(150, 360, 780, f'<div class="kick" style="color:#fff;margin-bottom:6px">Choose one lane to start</div>{lanes_html}')}
{at(1010, 360, 760, f'<div class="kick" style="color:#fff;margin-bottom:6px">Measured and published</div>{kpi_html}<p style="font-size:19px;color:rgba(240,245,252,.82);margin-top:16px">Targets and the pilot period are agreed with customs before the start.</p>')}
""", "Pilot", bg="blue", inv=True)

# ================================================================================================ DIVIDER 2
divider("2", "Everyone else<br>in <em>the chain</em>", "Each actor: how things are done today, and exactly what changes for them. Nobody is replaced; everyone gains.")

# ================================================================================================ CHAIN TODAY / WITH SILA
actors = [("Exporter", "overview"), ("Forwarder", "contacts"), ("Carrier", "ebl"), ("Shipping agent", "archive"), ("Importer", "inbox"), ("Broker", "drafts"),
          ("Customs", "filings"), ("Agencies", "documents"), ("Terminal", "tenants"), ("Trucker", "compass"), ("Bank", "billing"), ("Chamber", "verify")]
cx, cy, R = 1230, 600, 330
pos = [(cx + R * 1.3 * math.cos(2 * math.pi * i / len(actors) - math.pi / 2), cy + R * math.sin(2 * math.pi * i / len(actors) - math.pi / 2)) for i in range(len(actors))]
def actor_nodes():
    return "".join(at(int(x - 105), int(y - 36), 210, f'<div class="glass" style="display:flex;align-items:center;gap:10px;padding:10px 14px;border-radius:999px">{icon(ic, 44)}<span class="lbl" style="font-size:18px">{n}</span></div>') for (n, ic), (x, y) in zip(actors, pos))
pairs = [(0, 1), (0, 4), (0, 10), (0, 11), (1, 2), (1, 4), (2, 3), (3, 4), (4, 5), (5, 6), (6, 7), (5, 3), (4, 10), (6, 8), (8, 9), (3, 9), (5, 7), (1, 6), (2, 10), (4, 11), (5, 0), (8, 3), (9, 6), (7, 4)]
labels = ["email", "WhatsApp", "courier", "phone", "counter", "scan", "portal"]
sp = ""
for k, (a, b) in enumerate(pairs):
    (x1, y1), (x2, y2) = pos[a], pos[b]
    mx, my = (x1 + x2) / 2 + (40 if k % 2 else -40), (y1 + y2) / 2 + (30 if k % 3 else -30)
    sp += f'<path d="M{x1:.0f} {y1:.0f} Q {mx:.0f} {my:.0f} {x2:.0f} {y2:.0f}" stroke="#8aa3c6" stroke-width="1.3" fill="none" stroke-dasharray="4 6"/>'
    if k % 3 == 0:
        sp += f'<text x="{mx:.0f}" y="{my:.0f}" font-family="Inter" font-size="15" fill="#6f86a6" text-anchor="middle">{labels[k % len(labels)]}</text>'
D.add(f"""
<svg width="1920" height="1080" style="position:absolute;left:0;top:0" aria-hidden="true">{sp}</svg>
{actor_nodes()}
{at(150, 150, 560, T("The chain<br><em>today</em>", 96, "Twelve parties, no shared file"))}
{at(150, 430, 500, '<p class="body">Every link is a separate email, WhatsApp, courier, phone call, counter visit or scan. Each party retypes what the last one sent.</p>')}
""", "The chain today", bg="light")

spokes = "".join(f'<path d="M{cx} {cy} L {x:.0f} {y:.0f}" stroke="rgba(255,255,255,.75)" stroke-width="1.4"/>' for x, y in pos)
orbits = "".join(f'<ellipse cx="{cx}" cy="{cy}" rx="{R * 1.3 * f:.0f}" ry="{R * f:.0f}" fill="none" stroke="rgba(255,255,255,.3)" stroke-width="1"/>' for f in (0.45, 0.72, 1.0))
D.add(f"""
<svg width="1920" height="1080" style="position:absolute;left:0;top:0" aria-hidden="true">{orbits}{spokes}</svg>
{actor_nodes()}
{at(cx - 110, cy - 105, 220, f'<div style="text-align:center">{mark(120)}<div style="font-family:Cormorant;font-weight:600;font-size:30px;letter-spacing:.32em;color:#fff;margin-top:6px">SILA</div></div>')}
{at(150, 150, 560, T("The chain<br><em>with Sila</em>", 96, "One file, everyone connected"))}
{at(150, 430, 460, '<p class="body" style="color:#1c3764">Each party sends once and sees what it needs, under consent rules. Nobody retypes; nobody is cut out.</p>')}
""", "The chain with Sila", bg="blue")

# ================================================================================================ ACTOR SLIDES
PROMISE = {
    "brokers": "Your declaration, pre-filled and trusted. <em>Still yours.</em>",
    "importers": "Know when your goods will be <em>released.</em>",
    "exporters": "One simple way to send documents <em>to Kuwait.</em>",
    "forwarders": "Enter it once. <em>Everyone sees it.</em>",
    "carriers": "Delivery orders <em>without the counter.</em>",
    "kpa": "See what’s coming <em>before it arrives.</em>",
    "borders": "Cleared before the truck <em>reaches the border.</em>",
    "banks": "Documents you can trust <em>before you pay.</em>",
    "issuers": "Certificates <em>nobody can forge.</em>",
}
GHOST = {"brokers": "Brokers", "importers": "Importers", "forwarders": "Forwarders", "kpa": "Ports", "borders": "Borders", "banks": "Banks"}

def col(label, color, items, cls):
    return f'<div><div class="kick" style="color:{color};font-size:14px">{label}</div><ul class="l {cls}" style="margin-top:20px">{"".join(f"<li>{x}</li>" for x in items)}</ul></div>'

def actor(name, ic, sub, today, with_sila, gains, gives, key, src="", bg="light", hero=None):
    promise = PROMISE[key]
    section = name.replace("<em>", "").replace("</em>", "").replace("<br>", " ").replace("&amp;", "&")
    if hero:  # glass hero on one side; content stacked in the other half
        left = hero.endswith("-left.jpg")
        x0 = 1000 if left else 150
        body = (veil("270deg" if left else "90deg", .84, .5, 66)
                + at(x0, 150, 800, T(name, 84, sub))
                + at(x0, 380, 780, f'<p class="T" style="font-size:40px;text-transform:none;line-height:1.12">{promise}</p>')
                + at(x0, 520, 780, f'<div style="display:grid;grid-template-columns:1fr 1fr;column-gap:40px">{col("How it works today", "#a8323f", today, "x")}{col("With Sila", "#2f5fa7", with_sila, "")}</div>')
                + at(x0, 850, 780, f'<div class="hair"></div><div style="display:flex;gap:22px;margin-top:18px;align-items:baseline"><span class="kick" style="color:#15735f;flex:none;width:130px">They gain</span><span class="small">{" · ".join(gains)}</span></div><div style="display:flex;gap:22px;margin-top:10px;align-items:baseline"><span class="kick" style="flex:none;width:130px">We ask</span><span class="small" style="color:#0f2a57">{gives}</span></div>'))
        D.add(body, section, bg=hero, src=src)
        return
    body = (f'<div class="ghost" style="left:110px;top:700px;font-size:230px">{GHOST.get(key, "")}</div>'
            + at(150, 150, 620, f'{icon(ic, 96)}<div style="margin-top:18px">{T(name, 80, sub)}</div>')
            + at(150, 540, 600, f'<p class="T" style="font-size:42px;text-transform:none;line-height:1.12">{promise}</p>')
            + at(150, 800, 600, f'<div class="hair"></div><div class="kick" style="margin-top:20px">What we ask</div><p class="body" style="margin-top:10px;color:#0f2a57">{gives}</p>')
            + at(830, 170, 950, '<div style="display:grid;grid-template-columns:1fr 1fr 1fr">'
                 f'<div style="padding-right:30px">{col("How it works today", "#a8323f", today, "x")}</div>'
                 f'<div style="padding:0 30px;border-left:1px solid rgba(15,42,87,.16)">{col("With Sila", "#2f5fa7", with_sila, "")}</div>'
                 f'<div style="padding-left:30px;border-left:1px solid rgba(15,42,87,.16)">{col("What they gain", "#15735f", gains, "v")}</div></div>'))
    D.add(body, section, bg=bg, src=src)

actor("Customs <em>brokers</em>", "drafts", "Their role stays, and gets better",
      ["Documents arrive in pieces by email and WhatsApp", "Everything is retyped into MicroClear", "Rejections and queries come after filing", "Time spent chasing clients and suppliers"],
      ["Documents land in one place, already read and grouped per shipment", "Checks run before filing", "The declaration comes pre-filled; the broker reviews and files", "Customs sees the verified file, so fewer queries"],
      ["Minutes per declaration, not hours", "Fewer rejections", "More clients per member of staff", "A share of the pre-arrival service fee"],
      "Use Sila Desk (free). Keep filing as today. The declaration stays theirs.", "brokers",
      "Only licensed Kuwaiti brokers file declarations today (KGAC; note 14 §1.3).", bg="light")
actor("<em>Importers</em>", "inbox", "Kuwaiti companies receiving goods",
      ["Release dates are unpredictable", "Demurrage and detention charges build up", "Trucks and containers wait", "Surprise queries; chasing documents"],
      ["Suppliers send once; problems fixed before arrival", "Customs screens early; clean shipments get the green lane", "Status visible at every step"],
      ["Faster, predictable release", "Less demurrage and waiting", "Fewer surprises", "A trusted-trader record that earns faster lanes"],
      "Ask suppliers to send through Sila; agree to share with customs. A small fee on the broker’s invoice, only once the fast lane saves more.", "importers", bg="pale")
actor("Foreign <em>exporters</em>", "overview", "Suppliers abroad shipping to Kuwait",
      ["Every country wants different documents", "Errors found late, at the destination", "Queries and corrections by email", "Paid late when documents are questioned"],
      ["One simple way to send to Kuwait (email works)", "Checks run before the goods ship", "Verified once, recognised on every shipment"],
      ["Fewer rejections and queries", "Faster payment against letters of credit", "Kuwaiti customers order again"],
      "Verify the company once. Send documents. Free or low cost.", "exporters", hero="hero-globe-right.jpg")
actor("<em>Forwarders</em>", "contacts", "Foreign and Kuwaiti freight forwarders",
      ["Re-keying for every client and border", "Chasing missing documents", "Status calls from importers"],
      ["Upload once, or connect CargoWise", "Status shared with everyone who needs it", "Missing documents flagged automatically"],
      ["Hours saved per shipment", "Fewer claims and disputes", "Better service for their clients"],
      "Connect their system, or use the portal.", "forwarders", "DSV (which took over Agility’s forwarding) runs on CargoWise (note 14 §7.2).", bg="light")
actor("Shipping agents<br><em>&amp; carriers</em>", "ebl", "Release at the Kuwaiti end",
      ["Delivery orders at the counter", "Paper bill of lading plus a Civil ID copy", "Manual checks and release disputes"],
      ["Electronic delivery orders", "Release status received from customs", "Electronic bills of lading from any platform"],
      ["Fewer counter visits", "Faster release, fewer disputes", "Fees collected digitally"],
      "Issue delivery orders in Sila.", "carriers", "Delivery order released against the endorsed original B/L or seaway bill plus Civil ID copy (note 14 §7.1).", hero="hero-containers-left.jpg")
actor("Terminals <em>&amp; KPA</em>", "tenants", "Ports and container terminals",
      ["Arrivals and release status known late", "Yard congestion", "Queues at the gates"],
      ["Arrivals and release status known in advance", "Later: gate appointments and container release in Sila"],
      ["Shorter yard dwell time", "Smoother gates", "Better planning"],
      "Share arrival data. Later, gate slots.", "kpa", "KPA has no port community system and no transactional e-services (note 14 §2).", bg="pale")
actor("Land transport<br><em>&amp; borders</em>", "compass", "Trucks at Nuwaiseeb and Salmi",
      ["Trucks queue at the border", "Documents checked on the spot", "Drivers wait without knowing why"],
      ["Pre-cleared trucks go straight through", "The lane is known before the truck arrives"],
      ["Hours saved per truck", "Less congestion", "Safer, calmer crossings"],
      "Nothing new.", "borders", "Imports shifted overland through Saudi Arabia after 28 Feb 2026 (note 14 §0.1).", bg="light")
actor("<em>Banks</em>", "billing", "Trade finance and letters of credit",
      ["Document fraud", "The same goods financed twice", "Slow manual checks of letter-of-credit documents"],
      ["Verified documents with their full history", "Instant verification of any Sila document"],
      ["Lower fraud losses", "Faster checks", "Better risk decisions"],
      "Pay per verification.", "banks", "No Kuwaiti bank offers public trade APIs or eBL acceptance today (note 14 §6).", bg="pale")
actor("MOCI <em>&amp; KCCI</em>", "verify", "Issuers of certificates and legalisations",
      ["Certificates and stamps get forged", "Verification by phone or email"],
      ["Every certificate verifiable by its number in seconds", "Issued into Sila, or linked to their register"],
      ["Forgeries stop working", "Trust in Kuwaiti documents abroad"],
      "Issue into Sila, or link their register.", "issuers", "MOCI issues certificates of origin online; KCCI authenticates signatures and legalises documents (note 13 §6.5).", hero="hero-shield-right.jpg")

# ================================================================================================ GIVE / GET
gg = [("Customs", "Accredits the programme; opens a fast lane", "Data before arrival, targeting, revenue protection"),
      ("Agencies", "Join the desk", "Early visibility, permits in time"),
      ("Brokers", "Use Sila Desk; keep filing", "Pre-filled files, fewer rejections, a revenue share"),
      ("Importers", "Ask suppliers to send via Sila; consent to share", "Faster, predictable release; less demurrage"),
      ("Exporters", "Verify once; send documents", "Fewer queries; faster payment"),
      ("Forwarders", "Connect their system", "Hours saved; fewer claims"),
      ("Shipping agents", "Issue delivery orders in Sila", "Fewer counter visits and disputes"),
      ("Terminals / KPA", "Share arrival data", "Planning; smoother gates"),
      ("Banks", "Pay per verification", "Lower fraud losses"),
      ("MOCI / KCCI", "Issue or link their register", "Forgeries stop working")]
trs = "".join(f"<tr class='{'hi' if a == 'Customs' else ''}'><td class='k' style='width:22%'>{a}</td><td style='width:39%'>{b}</td><td class='now' style='width:39%'>{c}</td></tr>" for a, b, c in gg)
D.add(f"""
{at(150, 150, 1600, T("Everyone gives a little,<br><em>gets more</em>", 80, "A mutually beneficial system"))}
{at(150, 390, 1620, f'<div style="display:grid;grid-template-columns:22% 39% 39%;margin-bottom:12px"><span></span><span><span class="chip">Gives</span></span><span><span class="chip" style="color:#15735f">Gets</span></span></div><table class="t" style="font-size:20px">{trs}</table>')}
""", "Give and get", bg="light")

# ================================================================================================ FLYWHEEL (blue)
fw = ["More exporters send verified files", "More shipments pre-cleared", "Faster release for importers", "Importers ask brokers for the fast lane", "Brokers bring more clients onto Sila", "Customs widens the lane"]
fcx, fcy, fr = 1230, 600, 290
fnodes, farcs = "", ""
for i, t in enumerate(fw):
    a = 2 * math.pi * i / len(fw) - math.pi / 2
    x, y = fcx + fr * 1.35 * math.cos(a), fcy + fr * math.sin(a)
    fnodes += at(int(x - 165), int(y - 42), 330, f'<div style="text-align:center;padding:14px 18px;border-radius:999px;background:rgba(255,255,255,.2);border:1px solid rgba(255,255,255,.5);color:#fff;font-size:20px;font-weight:600;line-height:1.3">{t}</div>')
    a2 = 2 * math.pi * (i + 1) / len(fw) - math.pi / 2
    rx, ry = (fr - 60) * 1.35, fr - 60
    x1, y1 = fcx + rx * math.cos(a + .36), fcy + ry * math.sin(a + .36)
    x2, y2 = fcx + rx * math.cos(a2 - .36), fcy + ry * math.sin(a2 - .36)
    farcs += f'<path d="M{x1:.0f} {y1:.0f} A {rx:.0f} {ry:.0f} 0 0 1 {x2:.0f} {y2:.0f}" stroke="rgba(255,255,255,.85)" stroke-width="1.6" fill="none" marker-end="url(#aw)"/>'
D.add(f"""
<svg width="1920" height="1080" style="position:absolute;left:0;top:0" aria-hidden="true"><defs><marker id="aw" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto"><path d="M0,1 L9,5 L0,9" fill="none" stroke="#fff" stroke-width="1.5"/></marker></defs>{farcs}</svg>
{fnodes}
{at(fcx - 60, fcy - 70, 120, f'<div style="text-align:center">{mark(110)}</div>')}
{at(150, 150, 560, T("The<br><em>flywheel</em>", 110, "Why it grows by itself"))}
{at(150, 450, 470, '<p class="body" style="color:#1c3764">Every shipment that clears faster makes the next party want in. Growth comes from the fast lane, not from forcing anyone.</p>')}
""", "Flywheel", bg="blue")

# ================================================================================================ DIVIDER 3
divider("3", "How we get<br><em>there</em>", "What we learn from CargoX, the stages, how money follows value, what protects us, and the risks.")

# ================================================================================================ CARGOX
cx_rows = [("Egypt", "Required by law", "Foreign exporters must send documents through CargoX to the national single window (NAFEZA) before shipment. The importer’s broker still files the declaration. The exporter pays about $175 per shipment.", "Template for bringing exporters abroad on board"),
           ("Abu Dhabi", "Partnership with customs", "Companies file customs declarations through CargoX: filing number, documents, other authorities’ approvals, duty from their customs account, customs documents returned.", "Template for the customs deal"),
           ("UAE federal", "Required cargo data", "Carriers and forwarders send cargo information before a ship is loaded, to the national advance information centre.", "Template for security pre-load data")]
D.add(f"""
<div class="ghost" style="left:110px;top:150px;font-size:300px">Precedent</div>
{at(150, 150, 1600, T("What we learn from <em>CargoX</em>", 84, "The precedent"))}
{at(150, 290, 1500, '<p class="body">CargoX never replaced a customs system. In each country it became the trusted channel into the authority’s own system, under a formal agreement.</p>')}
{at(116, 420, 1690, '<div style="display:grid;grid-template-columns:1fr 1fr 1fr">' + cols3(cx_rows, lambda i, r: f'<div class="num" style="font-size:40px">({i + 1:02d})</div><div class="T" style="font-size:56px;margin-top:10px">{r[0]}</div><div class="kick" style="margin-top:12px;color:#2f5fa7">{r[1]}</div><p class="small" style="margin-top:18px">{r[2]}</p><p class="lbl" style="margin-top:20px;color:#15735f;font-size:20px">{r[3]}</p>') + '</div>')}
""", "CargoX", bg="light", src="CargoX help centre and filings application (research note 04 §2–3). CargoX reports Egyptian release times falling from 29 to under 9 days (its own claim).")

# ================================================================================================ ROADMAP
rm = [("Foundations", "Company, Kuwait hosting, security baseline; design-partner brokers", "Desk in daily use"),
      ("Documents", "Sila Desk for brokers; Sila for Customs free tools; verify page; delivery orders", "Share of declarations prepared in Sila"),
      ("Data", "Pre-arrival desk, lanes, agencies; issuers connected; trusted lane", "Signed pilot; published results"),
      ("Flow", "Port community system: delivery orders, release, gates, trucking; eBL; banks; corridors", "The chain exchanges documents and status on Sila"),
      ("Core", "The national trade single window at the ~2030 decision", "Long-term concession or partnership")]
rxs = [150 + i * 330 for i in range(5)]
rline = '<div style="position:absolute;left:150px;right:150px;top:430px;height:2px;background:linear-gradient(90deg,#bcd0ee,#2f5fa7 60%,#0f2a57)"></div>'
rnodes = "".join(f'<div style="position:absolute;left:{x}px;top:421px;width:20px;height:20px;border-radius:50%;background:#fff;box-shadow:0 0 0 6px rgba(47,95,167,.22)"></div>' for x in rxs)
rcols = "".join(at(x, 470, 300, f'<div class="num" style="font-size:40px">({i:02d})</div><div class="T" style="font-size:44px;margin-top:8px">{t}</div><p class="small" style="margin-top:12px">{d}</p><p style="margin-top:16px;font-size:18px;color:#15735f;line-height:1.4"><b style="color:#15735f">Gate:</b> {g}</p>') for i, ((t, d, g), x) in enumerate(zip(rm, rxs)))
D.add(f"""
<div class="ghost" style="left:110px;top:150px;font-size:300px">Roadmap</div>
{at(150, 150, 1600, T("The <em>roadmap</em>", 96, "Stages and gates"))}
{at(150, 300, 1500, '<p class="body">Stages overlap. We move on when the gate is met, not by the calendar. With customs deals in reach, stage 2 runs alongside stage 1.</p>')}
{rline}{rnodes}{rcols}
""", "Roadmap", bg="pale", src="Strategy documents 05 §3 and 06.")

# ================================================================================================ MONEY
D.add(f"""
<div class="ghost" style="left:110px;top:150px;font-size:300px">Value first</div>
{at(150, 150, 1500, T("Money <em>follows value</em>", 90, "Who pays, and when"))}
{at(150, 300, 1300, '<p class="body">Nobody pays before they gain. Customs pays nothing to start.</p>')}
<svg width="1920" height="1080" style="position:absolute;left:0;top:0" aria-hidden="true">{arrow_defs}
 <g stroke="#15735f" stroke-width="2" fill="none" marker-end="url(#ar)"><path d="M480 520 L 640 520"/><path d="M970 500 L 1170 430"/><path d="M970 545 L 1170 620"/></g>
 <g font-family="Inter" font-size="17" fill="#15735f"><text x="492" y="504">one pre-arrival fee</text><text x="1000" y="440">broker’s share</text><text x="1000" y="634">Sila’s share</text></g></svg>
{chipnode(150, 480, "Importer", "pays once the fast lane saves more", "inbox")}
{chipnode(640, 480, "Broker’s invoice", "the fee rides on it", "drafts")}
{chipnode(1170, 380, "Broker", "earns from the fast lane", "drafts")}
{chipnode(1170, 590, "Sila", "platform and network", "api")}
{at(150, 780, 1620, '<div class="hair"></div><div style="display:grid;grid-template-columns:repeat(4,1fr);margin-top:22px">' + "".join(f'<div style="padding-right:30px"><div class="lbl">{a}</div><p class="small" style="margin-top:6px">{b}</p></div>' for a, b in [("Customs", "Free; optional service fee for desk and analytics"), ("Exporters", "Free or low cost; never forced"), ("Banks", "Pay per verification"), ("Later", "Delivery-order and release fees; the concession at ~2030")]) + '</div>')}
""", "Money", bg="light")

# ================================================================================================ MOAT (blue)
moat = [("Customs accreditation", "The programme accepts files from accredited channels, and Sila is the first: the position CargoX holds in Egypt."),
        ("The sending-side network", "Exporters and forwarders worldwide, each verified once. Years to rebuild."),
        ("Verified at the source", "Direct links with MOCI, KCCI, carriers, airlines and foreign chambers."),
        ("The record", "Years of verified shipments power customs’ benchmarks and risk profiles."),
        ("Trusted-trader status", "Importers earn faster lanes from their Sila history, and won’t give it up.")]
mlst = "".join(f'<div style="display:flex;gap:22px;align-items:baseline;padding:16px 0;border-top:1px solid rgba(255,255,255,.32)"><span class="num" style="font-size:30px;color:#d6e5f8;flex:none;width:60px">({i + 1:02d})</span><div><div class="T" style="font-size:34px;color:#fff">{a}</div><p style="font-size:19px;color:rgba(240,245,252,.88);margin-top:4px;line-height:1.45">{b}</p></div></div>' for i, (a, b) in enumerate(moat))
D.add(f"""
{flare(-120, 560, 900, 520, op=.5)}
{at(150, 150, 1400, T("Why Sila is<br><em>hard to replace</em>", 90, "What protects us"))}
{at(150, 400, 800, '<p class="body" style="color:#1c3764">Brokers are our first users and allies, but not our foundation: one broker is easily swapped for another. These five things are.</p>')}
{at(1010, 360, 780, mlst)}
""", "Moat", bg="blue", inv=True)

# ================================================================================================ RISKS
risks = [("The incumbent resists", "GCS/Makhazen runs MicroClear and a terminal", "Partner first; improve their inputs; never threaten their system before we’re asked"),
         ("Brokers fear being cut out", "They could lobby against the programme", "The declaration stays theirs; they earn a share of the fast-lane fee"),
         ("Confidential trade data", "Brokers and importers worry about sharing", "Kuwait hosting; per-shipment consent; traders own their files"),
         ("AI reading errors", "A wrong field could mislead", "Human review on low confidence; checks advise, people decide"),
         ("No pilot signed", "Stage 2 stalls", "Stage 1 stands alone; publish anonymised results to make the case"),
         ("Regional shocks", "Routes and ports disrupted", "Two Kuwait hosting sites; corridor-agnostic design; emergency run-book")]
trs = "".join(f"<tr><td class='k' style='width:24%'>{a}</td><td class='was' style='width:32%'>{b}</td><td class='now' style='width:44%'>{c}</td></tr>" for a, b, c in risks)
D.add(f"""
{at(150, 150, 1600, T("Risks, and how we <em>handle them</em>", 84, "Being honest"))}
{at(150, 330, 1620, f'<div style="display:grid;grid-template-columns:24% 32% 44%;margin-bottom:12px"><span></span><span><span class="chip" style="color:#a8323f">Why it matters</span></span><span><span class="chip" style="color:#15735f">What we do</span></span></div><table class="t">{trs}</table>')}
""", "Risks", bg="light", src="Strategy document 05 §7.")

# ================================================================================================ NEXT STEPS
ns = [("Choose the pilot lane", "Air at Kuwait International Airport, the Nuwaiseeb land border, or a Shuwaikh sea lane"),
      ("Open the customs conversation", "Present the programme; agree the free tools and the pilot KPIs"),
      ("Sign up design-partner brokers", "Five to ten brokerages using Sila Desk from day one"),
      ("Set up the company and hosting", "Kuwaiti entity; Kuwait-hosted cloud; security baseline"),
      ("Build the customs demo", "The pre-arrival desk, lanes, agency view and integrity brief, end to end")]
nlst = "".join(f'<div style="display:flex;gap:30px;align-items:baseline;padding:19px 0;border-top:1px solid rgba(15,42,87,.14)"><span class="num" style="font-size:46px;flex:none;width:96px">({i + 1:02d})</span><div><div class="T" style="font-size:40px">{a}</div><p class="small" style="margin-top:6px">{b}</p></div></div>' for i, (a, b) in enumerate(ns))
D.add(f"""
{flare(1120, 560, 760, 420, color="rgba(47,95,167,.35)", op=.9)}
{at(150, 150, 1600, T("What we need <em>next</em>", 96, "Decisions and first moves"))}
{at(150, 320, 1300, nlst)}
""", "Next steps", bg="pale")

# ================================================================================================ CLOSING
D.add(f"""
{veil("90deg", .72, .3, 58)}
{at(150, 170, 120, mark(110))}
{at(150, 350, 1000, T("The link between<br><em>trade and trust</em>", 110))}
{at(150, 630, 600, '<div style="font-family:Amiri;font-size:56px;color:#2f5fa7">صلة</div>')}
{at(150, 970, 1100, '<div class="kick">Sila · Kuwait &nbsp;·&nbsp; 29.3759° N · 47.9774° E &nbsp;·&nbsp; confidential draft</div>')}
""", bg="cover-sea.jpg", bare=True)

with open(os.path.join(HERE, "deck.html"), "w") as f:
    f.write(D.html())
print(f"deck.html written: {len(D.slides)} slides")
