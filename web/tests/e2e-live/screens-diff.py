"""Compare two sets of screens-snap.cjs pictures: the deployed commit's and the candidate's. Every page that differs is
listed, and a side-by-side picture (deployed left, candidate right) of its first change is saved beside the new set.
A page may differ only where the owner decided (docs/build/SCREENS-LOCK.md, "Before a deploy").
   python3 web/tests/e2e-live/screens-diff.py <deployed dir> <candidate dir>"""
import os, sys
from PIL import Image, ImageChops
old, new = sys.argv[1], sys.argv[2]
out = os.path.join(new, "diff"); os.makedirs(out, exist_ok=True)
names = sorted(n for n in set(os.listdir(old)) | set(os.listdir(new)) if n.endswith(".png"))
changed = 0
for n in names:
    if not os.path.exists(os.path.join(old, n)) or not os.path.exists(os.path.join(new, n)):
        print(f"{n}: only in {'the candidate' if os.path.exists(os.path.join(new, n)) else 'the deployed set'}"); changed += 1; continue
    a = Image.open(os.path.join(old, n)).convert("RGB"); b = Image.open(os.path.join(new, n)).convert("RGB")
    h = min(a.size[1], b.size[1]); w = a.size[0]
    box = ImageChops.difference(a.crop((0, 0, w, h)), b.crop((0, 0, w, h))).getbbox()
    if not box and a.size == b.size: continue
    changed += 1
    top = max(0, (box[1] if box else h) - 60)
    A, B = a.crop((0, top, w, min(a.size[1], top + 700))), b.crop((0, top, w, min(b.size[1], top + 700)))
    pair = Image.new("RGB", (w * 2 + 20, max(A.size[1], B.size[1])), "red"); pair.paste(A, (0, 0)); pair.paste(B, (w + 20, 0))
    pair.save(os.path.join(out, n))
    print(f"{n}: {'height ' + str(a.size[1]) + ' -> ' + str(b.size[1]) if a.size != b.size else 'changed'}")
print(f"{len(names)} pages, {changed} differ")
