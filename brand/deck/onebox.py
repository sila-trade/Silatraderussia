"""Each wrapped paragraph as one text object, as a word processor writes it (render.js runs this after printing).

Chromium prints every line of a paragraph as its own text object. Here the lines of each wrapped paragraph are joined
into a single text object; nothing on the page moves.

    python3 onebox.py in.pdf paragraphs.json out.pdf
        paragraphs.json: render.js's list of wrapped paragraphs, each with its slide, box (CSS px on the slide) and text.

Needs pikepdf.
"""
import json, sys
import pikepdf

src, paras_json, out = sys.argv[1:]
paras = json.load(open(paras_json))
# what may sit between two line objects and stay inside the joined one: colour and graphics state
ALLOWED = {"RG", "rg", "gs", "K", "k", "G", "g", "cs", "CS", "sc", "scn", "SC", "SCN"}
pdf = pikepdf.open(src, allow_overwriting_input=True)
joined = kept = 0
for pi, page in enumerate(pdf.pages):
    ops = list(pikepdf.parse_content_stream(page))
    # each text object: its operator range and the first Tm's origin (CSS px)
    blocks, cur = [], None
    for i, (operands, op) in enumerate(ops):
        o = str(op)
        if o == "BT": cur = {"start": i, "x": None, "y": None}
        elif o == "Tm" and cur is not None and cur["x"] is None: cur["x"], cur["y"] = float(operands[4]), float(operands[5]) - pi * 1080
        elif o == "ET" and cur is not None: cur["end"] = i; blocks.append(cur); cur = None
    drop = set()
    for p in (x for x in paras if x["slide"] == pi):
        mine = [k for k, b in enumerate(blocks) if b["x"] is not None and p["left"] - 3 <= b["x"] <= p["right"] and p["top"] - 2 <= b["y"] <= p["bottom"] + 2]
        if len(mine) < 2: continue
        if mine != list(range(mine[0], mine[-1] + 1)): kept += 1; continue
        pairs = [(blocks[a]["end"], blocks[b]["start"]) for a, b in zip(mine, mine[1:])]
        if any(any(str(op) not in ALLOWED for _, op in ops[e + 1:s]) for e, s in pairs): kept += 1; continue
        for e, s in pairs: drop.update((e, s))
        joined += 1
    page.Contents = pdf.make_stream(pikepdf.unparse_content_stream([x for i, x in enumerate(ops) if i not in drop]))
pdf.save(out)
print("paragraphs as one text object", joined, "left as printed", kept)
