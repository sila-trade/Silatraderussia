"""Renders an HTML presentation board of the Sila logo options."""
import sys
from marks import OPTIONS, grad

F = "../node_modules/@fontsource"
FONTS = f"""
@font-face{{font-family:'Cormorant';src:url('{F}/cormorant-garamond/files/cormorant-garamond-latin-500-normal.woff2');font-weight:500}}
@font-face{{font-family:'Cormorant';src:url('{F}/cormorant-garamond/files/cormorant-garamond-latin-600-italic.woff2');font-weight:600;font-style:italic}}
@font-face{{font-family:'Amiri';src:url('{F}/amiri/files/amiri-arabic-700-normal.woff2');font-weight:700}}
@font-face{{font-family:'Inter';src:url('../node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2');font-weight:100 900}}
"""

def mark(name, theme, uid):
    g = grad(f"g{uid}", "#B9D3F2", "#4C7FC0") if theme == "dark" else grad(f"g{uid}", "#3C6FB0", "#0E2A4F")
    return OPTIONS[name](f"url(#g{uid})", gid=uid, defs=g)

LABEL = {"trace": ("01", "Trace", "One clean line with node terminals: a wave drawn like a network path."),
         "current": ("02", "Current", "Three parallel lines: ocean currents and data lanes."),
         "crescent": ("03", "Crescent", "Two sharp wave crescents meeting at one connection point.")}

def tile(name, theme, uid):
    return f"""
    <div class="tile {theme}">
      <div class="meta"><span>SILA / IDENTITY</span><span class="dots">●<i>·</i><i>·</i><i>·</i><i>·</i></span></div>
      <div class="lockup">
        <div class="mk">{mark(name, theme, uid)}</div>
        <div class="words"><div class="en">SILA</div><div class="ar">صلة</div></div>
      </div>
      <div class="coord">29.3759° N · 47.9774° E</div>
    </div>"""

cols = "".join(f"""
  <section>
    <header><em>{LABEL[n][0]}</em><h2>{LABEL[n][1]}</h2><p>{LABEL[n][2]}</p></header>
    {tile(n, 'dark', n + 'd')}{tile(n, 'light', n + 'l')}
    <div class="small">
      <div class="app dark">{mark(n, 'dark', n + 'a')}</div>
      <div class="app light">{mark(n, 'light', n + 'b')}</div>
      <div class="fav">{mark(n, 'light', n + 'c')}</div>
    </div>
  </section>""" for n in OPTIONS)

html = f"""<!doctype html><html><head><meta charset="utf-8"><style>{FONTS}
*{{box-sizing:border-box;margin:0}}
body{{width:1800px;background:#050b16;font-family:Inter;color:#dfe9f7;padding:56px}}
.title{{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:1px solid #ffffff1f;padding-bottom:22px;margin-bottom:40px}}
.title h1{{font-family:Cormorant;font-weight:500;font-size:54px;letter-spacing:.02em;color:#e8f0fb}}
.title h1 em{{font-style:italic;font-weight:600}}
.title span{{font-size:12px;letter-spacing:.3em;color:#8aa6c9}}
.grid{{display:grid;grid-template-columns:repeat(3,1fr);gap:28px}}
header{{margin-bottom:16px}} header em{{font-family:Cormorant;font-style:italic;font-size:20px;color:#7fa3d4}}
header h2{{font-family:Cormorant;font-weight:500;font-size:34px;letter-spacing:.04em}}
header p{{font-size:13px;color:#8fa6c4;margin-top:6px;line-height:1.5;height:40px}}
.tile{{position:relative;height:300px;border-radius:18px;overflow:hidden;margin-bottom:16px;display:flex;align-items:center;justify-content:center}}
.tile.dark{{background:radial-gradient(120% 90% at 20% 0%,#244a7d 0%,#0c1d36 45%,#050d1b 100%);border:1px solid #ffffff14}}
.tile.light{{background:radial-gradient(120% 100% at 15% 0%,#ffffff 0%,#e3edf8 45%,#b9cfe9 100%)}}
.tile::after{{content:"";position:absolute;inset:0;background:linear-gradient(115deg,transparent 40%,#ffffff10 50%,transparent 60%)}}
.meta{{position:absolute;top:18px;left:22px;right:22px;display:flex;justify-content:space-between;font-size:9px;letter-spacing:.28em}}
.dark .meta,.dark .coord{{color:#7f9cc4}} .light .meta,.light .coord{{color:#58759c}}
.dots i{{font-style:normal;margin-left:5px;opacity:.6}}
.coord{{position:absolute;bottom:16px;right:22px;font-size:9px;letter-spacing:.22em}}
.lockup{{display:flex;align-items:center;gap:26px}}
.mk svg{{height:118px;width:auto;display:block}}
.words{{display:flex;flex-direction:column;align-items:flex-start;border-left:1px solid;padding-left:26px}}
.dark .words{{border-color:#ffffff26}} .light .words{{border-color:#0e2a4f26}}
.en{{font-family:Cormorant;font-weight:500;font-size:64px;letter-spacing:.22em;line-height:1}}
.ar{{font-family:Amiri;font-weight:700;font-size:34px;line-height:1.1;margin-top:6px}}
.dark .en{{color:#eaf2fc}} .dark .ar{{color:#9dbde6}} .light .en{{color:#0e2a4f}} .light .ar{{color:#3c6fb0}}
.small{{display:flex;gap:16px;align-items:center}}
.app{{width:96px;height:96px;border-radius:24px;display:flex;align-items:center;justify-content:center}}
.app.dark{{background:linear-gradient(145deg,#1d3d69,#07142a)}} .app.light{{background:linear-gradient(145deg,#ffffff,#d3e2f4);border:1px solid #ffffff30}}
.app svg{{height:62px}}
.fav{{width:40px;height:40px;background:#fff;border-radius:8px;display:flex;align-items:center;justify-content:center}} .fav svg{{height:28px}}
</style></head><body>
<div class="title"><h1>Sila <em>identity</em> — first directions</h1><span>SEA · PRECISION · CONNECTION</span></div>
<div class="grid">{cols}</div></body></html>"""
open("board.html", "w").write(html)
