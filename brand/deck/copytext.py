"""The business plan's wrapped paragraphs, made to copy as whole paragraphs (render.js runs both steps).

A PDF keeps text line by line, so a paragraph copied from it comes out broken where it wrapped. render.js draws each
wrapped paragraph as outlines instead and puts its text on one invisible line over the same box:

    python3 copytext.py outline probe.pdf glyphs.json
        render.js prints a probe PDF in which only the wrapped paragraphs show; this reads every glyph Chromium drew
        there (font, glyph, origin, size, colour) and writes, per page, an SVG layer of the same glyphs as outlines.
    python3 copytext.py fonts fonts.json
        the fonts of the invisible lines: Inter's widths, every glyph two hairlines (1/256 em wide, at its edges) as tall as R em (one font per
        R), so a line set small enough to span the paragraph's width can still be as tall as the paragraph, and pressing
        anywhere in the paragraph lands on its text. Stretching the line instead makes readers drop letters.

Needs PyMuPDF and fontTools.
"""
import base64, io, json, sys

import pymupdf
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont
from fontTools.ttLib.scaleUpem import scale_upem

PX = 96 / 72  # the PDF is in points, the slide in CSS pixels
INTER = "assets/fonts/inter-latin-400-static.ttf"
HEIGHTS = [round(1.25 * 1.12 ** i, 2) for i in range(29)]  # 1.25 to 30 em; set at 400/R px (13px or more)


def fonts(out):
    made = {}
    for r in HEIGHTS:
        f = TTFont(INTER)
        for t in ("GSUB", "GPOS", "GDEF", "kern", "fpgm", "prep", "cvt ", "gasp"):
            if t in f:
                del f[t]
        scale_upem(f, 256)  # glyph coordinates are 16-bit: at 256 units an em, a stroke may be 128 em tall
        upm = f["head"].unitsPerEm
        asc, desc = round(0.8 * r * upm), round(0.2 * r * upm)
        glyf = f["glyf"]
        for name in f.getGlyphOrder():
            adv, pen = f["hmtx"][name][0], TTGlyphPen(None)
            for x in sorted({0, max(0, adv - 1)}):  # a hairline at each edge: the glyph's box is its full width
                pen.moveTo((x, -desc)), pen.lineTo((x, asc)), pen.lineTo((x + 1, asc)), pen.lineTo((x + 1, -desc)), pen.closePath()
            glyf[name] = pen.glyph()
            f["hmtx"][name] = (adv, 0)
        f["hhea"].ascent, f["hhea"].descent, f["hhea"].lineGap = asc, -desc, 0
        os2 = f["OS/2"]
        os2.sTypoAscender, os2.sTypoDescender, os2.sTypoLineGap, os2.usWinAscent, os2.usWinDescent = asc, -desc, 0, asc, desc
        name = f"SilaCopy-{str(r).replace('.', '_')}"
        for rec in f["name"].names:
            if rec.nameID in (1, 4, 6, 16):
                rec.string = name
        buf = io.BytesIO()
        f.save(buf)
        made[str(r)] = base64.b64encode(buf.getvalue()).decode()
    json.dump(made, open(out, "w"))


def outline(probe, out):
    doc = pymupdf.open(probe)
    programs, defs = {}, {}  # font xref -> (TTFont, glyph set); (font name, gid) -> path id, path, units per em

    def glyph(page, name, gid):
        # Chromium embeds a font as several subsets under one name, each keeping only some glyphs at their own ids
        key = (name.split("+")[-1], gid)
        if key not in defs:
            d, upm = "", 0
            for xref, _ext, _type, base, *_ in page.get_fonts(full=True):
                if base.split("+")[-1] != key[0]:
                    continue
                if xref not in programs:
                    tt = TTFont(io.BytesIO(doc.extract_font(xref)[3]))
                    programs[xref] = (tt, tt.getGlyphSet())
                tt, gs = programs[xref]
                if gid < len(tt.getGlyphOrder()):
                    pen = SVGPathPen(gs)
                    gs[tt.getGlyphName(gid)].draw(pen)
                    d, upm = pen.getCommands(), tt["head"].unitsPerEm
                    if d:
                        break
            defs[key] = (f"g{len(defs)}", d, upm)
        return defs[key]

    pages = []
    for page in doc:
        used, uses = {}, []
        for span in page.get_texttrace():
            if span["type"] != 0 or span["dir"] != (1.0, 0.0):
                raise SystemExit(f"page {page.number + 1}: text that is not plain horizontal fill ({span['type']}, {span['dir']})")
            r, g, b = (round(c * 255) for c in span["color"])
            fill = f'fill="rgb({r},{g},{b})"' + (f' fill-opacity="{span["opacity"]:.3f}"' if span["opacity"] < 1 else "")
            for ch, gid, (x, y), _bbox in span["chars"]:
                gid_, d, upm = glyph(page, span["font"], gid)
                if not d:
                    if chr(ch).isspace() or ch in (0x200B, 0xFEFF):
                        continue
                    raise SystemExit(f"page {page.number + 1}: no outline for {chr(ch)!r} (glyph {gid} of {span['font']})")
                used[gid_] = d
                s = span["size"] * PX / upm
                uses.append(f'<use href="#{gid_}" transform="matrix({s:.6f} 0 0 {-s:.6f} {x * PX:.3f} {y * PX:.3f})" {fill}/>')
        pages.append("<defs>" + "".join(f'<path id="{k}" d="{d}"/>' for k, d in used.items()) + "</defs>" + "".join(uses) if uses else "")
    json.dump(pages, open(out, "w"))
    print("outlined", sum(p.count("<use") for p in pages), "glyphs on", sum(1 for p in pages if p), "pages")


if __name__ == "__main__":
    {"outline": outline, "fonts": fonts}[sys.argv[1]](*sys.argv[2:])
