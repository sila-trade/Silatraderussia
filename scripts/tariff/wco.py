"""Read the WCO's Harmonized System 2022 nomenclature (its chapter PDFs) into the names of its headings, one-dash
groups and six-digit subheadings, as the WCO words them."""
import re
import sys
from pathlib import Path

import pymupdf

HEADING = re.compile(r"^\d{2}\.\d{2}$")
SUB = re.compile(r"^\d{4}\.\d{2}$")


def rows(pdf: Path):
    """The table's rows in reading order: (column, text), the code columns apart from the description."""
    for page in pymupdf.open(pdf):
        lines = []
        for b in page.get_text("dict")["blocks"]:
            for ln in b.get("lines", []):
                t = "".join(s["text"] for s in ln["spans"]).strip()
                if t:
                    lines.append((round(ln["bbox"][1]), ln["bbox"][0], t))
        # a code and its text on one row, though their baselines differ by a point or two
        lines.sort()
        rowed, top = [], None
        for y, x, t in lines:
            top = y if top is None or y - top > 3 else top
            rowed.append((top, x, t))
        for y, x, t in sorted(rowed):
            if x >= 195 and title(t):
                continue
            if x < 130 and HEADING.match(t):
                yield "heading", t
            elif 130 <= x < 195 and SUB.match(t):
                yield "sub", t
            elif x >= 195 and not t.startswith("____"):
                yield "text", t


def title(t: str) -> bool:
    """A sub-chapter's title ("II.- INORGANIC ACIDS AND …"), printed in capitals across the table."""
    letters = [c for c in t if c.isalpha()]
    return bool(re.match(r"^[IVXL]+\.-", t)) or (len(letters) >= 8 and sum(c.isupper() for c in letters) / len(letters) >= 0.8)


def entries(pdf: Path):
    """Each heading, subheading and group without a code, with its whole text."""
    out, cur = [], None
    for kind, t in rows(pdf):
        if kind == "heading":
            cur = {"kind": "h", "code": t.replace(".", ""), "text": ""}
            out.append(cur)
        elif kind == "sub":
            cur = {"kind": "s", "code": t.replace(".", ""), "text": ""}
            out.append(cur)
        elif cur is None:
            continue
        elif t.startswith("-") and cur["text"]:
            cur = {"kind": "g", "code": "", "text": t}
            out.append(cur)
        else:
            cur["text"] = f"{cur['text']} {t}".strip()
    return out


def clean(t: str) -> str:
    t = re.sub(r"^-+\s*", "", t)
    t = re.sub(r"\s+", " ", t).strip()
    t = re.sub(r"\s*:$", "", t).strip()
    return t.replace(" ,", ",")


def names(pdf_dir: Path):
    """headings (4 digits), groups (5 digits: a one-dash line without a code, named by the subheadings under it) and
    subheadings (6 digits)."""
    heads, groups, subs = {}, {}, {}
    for pdf in sorted(Path(pdf_dir).glob("*_2022e.pdf")):
        es = entries(pdf)
        head = ""
        for i, e in enumerate(es):
            if e["kind"] == "h":
                # a heading with one subheading (15.03, 1503.00) prints its text beside the subheading's code
                nxt = es[i + 1] if i + 1 < len(es) else None
                head = clean(e["text"]) or (clean(nxt["text"]) if nxt and nxt["kind"] == "s" and nxt["code"].startswith(e["code"]) else "")
                heads[e["code"]] = head
            elif e["kind"] == "s":
                subs[e["code"]] = clean(e["text"]) or head
            elif re.match(r"^-\s", e["text"]):
                nxt = next((x for x in es[i + 1:] if x["kind"] == "s"), None)
                if nxt and re.match(r"^--", next((x["text"] for x in es[i + 1:] if x["kind"] == "s"), "")):
                    groups.setdefault(nxt["code"][:5], clean(e["text"]))
    return heads, groups, subs


if __name__ == "__main__":
    h, g, s = names(Path(sys.argv[1]))
    print(len(h), len(g), len(s))
