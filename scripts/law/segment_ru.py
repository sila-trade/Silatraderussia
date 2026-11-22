"""Split a Russian or EAEU legal text into its provisions, as Sila's regulatory corpus keeps them (docs/adr/0025).

Input: the text's lines in reading order (an Alta-Soft or Consultant page). Output: the provisions, each with its id,
its marker as the text prints it, the chapter or annex it sits in, and its text verbatim. Nothing is summarised.

Ids (a citation splits an id at its full stop into the article and an item in it, so ids hold none):
  "108"      article 108 of the main text: a code's, a law's, a technical regulation's ("Статья 108.")
  "24-1"     article 24.1, an article inserted after 24
  "D3"       article or point 3 of the act that issues the main text (the treaty that puts a code in force, a
             decision's own points)
  "A8-34"    point 34 of annex 8, numbered as the text numbers its annexes ("Приложение N 8")
  "A8-2-16"  point 2.16 of annex 8 (the sections of a list, "2.16.")
  "A8_1-5"   point 5 of annex 1 to annex 8 (an annex to a protocol or a regulation that is itself an annex)
  "A2"       annex 2 as a whole, where it has no numbered points (a form, a table)

A page prints a table of contents before the text, and cross-references that break onto their own line. A heading is
taken as an article or a point only where the numbering expects it (the next number, or a gap of a few for repealed
ones); the contents' lines of bare headings are dropped, and an id printed twice keeps its longest text.
"""
import re

NBSP = re.compile(r"[     ]")
ARTICLE = re.compile(r"^Стать[яи]\s+(\d+)(?:\.(\d+))?\.?(?:\s+(.*))?$")
TOC = re.compile(r"^(?:Статья\s+\d+(?:\.\d+)?\.?\s*){2,}$")
CHAPTER = re.compile(r"^(?:Глава|ГЛАВА|Раздел|РАЗДЕЛ|Подраздел|ПОДРАЗДЕЛ|Часть|ЧАСТЬ)\s+[\dIVXLC]+(?:\.\d+)?\.?(?:\s|$)|^[IVXLC]+\.\s+\S")
ANNEX = re.compile(r"^(?:ПРИЛОЖЕНИЕ|Приложение)(?:\s*(?:N|№)\s*(\d+))?\.?$")
APPROVED = re.compile(r"^(?:УТВЕРЖДЕН[АОЫ]?|УТВЕРЖДЕНЫ|УТВЕРЖДЕНО|Утвержден[аоы]?)$")
TOP_TO = re.compile(r"^к\s+(?:Договору|договору|Решению|решению|Кодексу|Соглашению|соглашению|постановлению|Постановлению|Закону|закону|приказу|Приказу|Указу|распоряжению|Распоряжению|Инструкции)\b")
BY = re.compile(r"^(?:[Рр]ешением|[Пп]остановлением|[Пп]риказом|[Рр]аспоряжением|[Уу]казом)\b")
POINT = re.compile(r"^(\d{1,3}(?:\.\d{1,3}){0,2})\.\s+(\S.*)$")
POINT_BARE = re.compile(r"^(\d{1,3}(?:\.\d{1,3}){0,2})\.$")
SIGNED = re.compile(r"^(?:Члены (?:Совета|Коллегии|Комиссии)|Председатель (?:Коллегии|Совета|Комиссии|Правительства)|Президент Российской Федерации|От Республики|За Республику|За Российскую Федерацию)", re.I)


def norm(l: str) -> str:
    return re.sub(r"\s+", " ", NBSP.sub(" ", l)).strip()


def _follows(a, b):
    """Whether point b can follow point a: the next at its depth (a gap of a few allowed), the first under it, or the
    next one up."""
    if a is None:
        return b in ((1,), (1, 1))
    if len(b) == len(a) + 1 and b[:-1] == a and b[-1] == 1:
        return True
    for d in range(len(a), 0, -1):
        if len(b) == d and b[:d - 1] == a[:d - 1] and 0 < b[d - 1] - a[d - 1] <= 3:
            return True
    return False


def _points(lines, prefix):
    """The numbered points of a part (a decision's own text, an annex): [(start, id, marker)]."""
    out, last = [], None
    for i, l in enumerate(lines):
        m = POINT.match(l) or POINT_BARE.match(l)
        if not m:
            continue
        num = tuple(int(x) for x in m.group(1).split("."))
        if _follows(last, num):
            last = num
            out.append((i, f"{prefix}{'-'.join(map(str, num))}", m.group(1) + "."))
    return out


def _articles(lines, prefix="", ranges=None):
    """The articles of a part: [(start, id, marker)], in the order the numbering expects. `ranges`: the [from, to] runs
    of a code read in part (its other articles not read), where the numbering jumps from one run to the next."""
    out, last = [], 0
    within = lambda n: any(a <= n <= b for a, b in ranges or [])
    for i, l in enumerate(lines):
        m = ARTICLE.match(l)
        if not m:
            continue
        n, sub = int(m.group(1)), m.group(2)
        if sub or 0 < n - last <= 6 or n == last or (n == 1 and last > 1) or (within(n) and n > last):
            last = n
            out.append((i, f"{prefix}{n}-{sub}" if sub else f"{prefix}{n}", l))
    return out


def _cut(lines, starts, chapter_of=None):
    """The provisions from their starts: each runs to the next; a chapter heading before it names its chapter."""
    out, chapter = [], chapter_of
    for k, (i, pid, mark) in enumerate(starts):
        end = starts[k + 1][0] if k + 1 < len(starts) else len(lines)
        for j in range(i - 1, max(i - 8, -1), -1):
            if CHAPTER.match(lines[j]):
                nxt = lines[j + 1] if j + 1 < i else ""
                titled = nxt and not POINT.match(nxt) and not ARTICLE.match(nxt) and len(nxt) < 200
                chapter = (f"{chapter_of} · " if chapter_of else "") + lines[j] + (f" {nxt}" if titled else "")
                break
        head = ARTICLE.match(lines[i])
        point = None if head else POINT.match(lines[i])
        body = ([point.group(2)] if point else []) + [l for l in lines[i + 1:end] if not CHAPTER.match(l)]
        out.append({"id": pid, "marker": lines[i] if head else mark, "chapter": chapter, "text": "\n".join(body).strip()})
    best = {}
    for p in out:
        if p["id"] not in best or len(p["text"]) > len(best[p["id"]]["text"]):
            best[p["id"]] = p
    return [p for p in out if best[p["id"]] is p]


def _annexes(lines):
    """The annexes: [(start, key)]. An annex heading stands alone ("Приложение N 8") with what it is attached to under
    it; an annex to the instrument has its own number, one attached to an annex (a protocol's, a regulation's) is
    numbered under it; an act the decision approves ("УТВЕРЖДЕН" / "Решением …") is an annex too."""
    at, top, own_top, nested = [], 0, 0, 0
    for i, l in enumerate(lines):
        nxt = lines[i + 1] if i + 1 < len(lines) else ""
        m = ANNEX.match(l)
        if m and nxt.lower().startswith("к "):
            if at and i - at[-1][0] <= 3:
                continue
            if TOP_TO.match(nxt):
                own_top = int(m.group(1)) if m.group(1) else own_top + 1
                top, nested = own_top, 0
                at.append((i, str(top)))
            else:
                nested = int(m.group(1)) if m.group(1) else nested + 1
                at.append((i, f"{max(top, 1)}_{nested}"))
        elif APPROVED.match(l) and BY.match(nxt):
            if at and i - at[-1][0] <= 6:
                continue
            own_top += 1
            top, nested = own_top, 0
            at.append((i, str(top)))
    return at


def segment_ru(lines, scheme="code", ranges=None):
    """
    The provisions of a Russian or EAEU text. `scheme`: "code" (a code, a law or a treaty: its articles, then its
    annexes) or "decision" (an EEC, a Customs Union Commission or a government decision: its own points, then each
    annex). The part with the most articles is the main text, its articles unprefixed: a code the treaty puts in force,
    a technical regulation a decision adopts.
    """
    lines = [norm(l) for l in lines if norm(l)]
    lines = [l for l in lines if not TOC.match(l)]
    annexes = _annexes(lines)
    parts = [("", 0, annexes[0][0] if annexes else len(lines))]
    for k, (a, key) in enumerate(annexes):
        parts.append((key, a, annexes[k + 1][0] if k + 1 < len(annexes) else len(lines)))
    counts = [len(_articles(lines[s:e], "", ranges)) for _, s, e in parts]
    primary = max(range(len(parts)), key=lambda k: counts[k]) if max(counts) >= 3 else None
    out, used = [], set()
    for k, (key, s, e) in enumerate(parts):
        part = lines[s:e]
        if key == "" and scheme == "decision":
            sig = next((i for i, l in enumerate(part) if SIGNED.match(l)), len(part))
            part = part[:sig]
        title = None if key == "" else " ".join(x for x in part[:6] if not POINT.match(x) and not ARTICLE.match(x))[:240]
        prefix = "" if k == primary else ("D" if key == "" else f"A{key}-")
        # (the main text's chapters name themselves: a code's "Глава 15", not the annex that carries the code)
        title = None if k == primary else title
        arts = _articles(part, prefix, ranges) if counts[k] >= 3 or (key == "" and scheme == "code") else []
        if arts:
            provs = _cut(part, arts, title)
        else:
            provs = _cut(part, _points(part, "D" if key == "" else f"A{key}-"), title)
            if not provs and key:
                provs = [{"id": f"A{key}", "marker": part[0], "chapter": title, "text": "\n".join(part[1:]).strip()}]
        for p in provs:
            if p["id"] in used:
                continue
            used.add(p["id"])
            out.append(p)
    return out
