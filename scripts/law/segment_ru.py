"""Split a Russian or EAEU legal text into its provisions, as Sila's regulatory corpus keeps them (docs/adr/0025).

Input: the text's lines in reading order (an act from pravo.gov.ru, or the EAEU's official files; official.py). Output: the provisions, each with its id,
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
  "A4-g36"   chapter 36 of annex 4, where an annex runs in chapters whose points are numbered afresh in each, or not at
             all (the EAEU's single veterinary requirements)

A page prints a table of contents before the text, and cross-references that break onto their own line. A heading is
taken as an article or a point only where the numbering expects it (the next number, or a gap of a few for repealed
ones); the contents' lines of bare headings are dropped, and an id printed twice keeps its longest text.
"""
import re

NBSP = re.compile(r"[     ]")
# ("Article 4", in a treaty Sila holds in its authentic English text)
ARTICLE = re.compile(r"^(?:Стать[яи]|СТАТЬЯ|Article|ARTICLE)\.?\s+(\d+)(?:\.(\d+))?\.?(?:\s+(.*))?$")
TOC = re.compile(r"^(?:Статья\s+\d+(?:\.\d+)?\.?\s*){2,}$")
# (a contents line, its heading run out to its page number by dot leaders: "Статья 15 Накладная............ 12")
TOC_LEADER = re.compile(r"(?:\.{4,}|…{2,}|(?:\.\s?){5,})[.…\s]*\d{0,3}$")
CHAPTER = re.compile(r"^(?:Глава|ГЛАВА|Раздел|РАЗДЕЛ|Подраздел|ПОДРАЗДЕЛ|Часть|ЧАСТЬ|CHAPTER)\s+[\dIVXLC]+(?:\.\d+)?\.?(?:\s|$)|^[IVXLC]+\.\s+\S")
ANNEX = re.compile(r"^(?:ПРИЛОЖЕНИЕ|Приложение)(?:\s*(?:N|№)?\s*(\d+))?\.?$")
# (a technical regulation the Commission adopts is headed "Принят" / "ПРИНЯТ" where an act it approves is "УТВЕРЖДЕН")
APPROVED = re.compile(r"^(?:УТВЕРЖДЕН[АОЫ]?|УТВЕРЖДЕНЫ|УТВЕРЖДЕНО|Утвержден[аоы]?|ПРИНЯТ[АОЫ]?|Принят[аоы]?)$")
TOP_TO = re.compile(r"^к\s+(?:Договору|договору|Решению|решению|Кодексу|Соглашению|соглашению|постановлению|Постановлению|Закону|закону|приказу|Приказу|Указу|распоряжению|Распоряжению|Инструкции)\b")
BY = re.compile(r"^(?:[Рр]ешением|[Пп]остановлением|[Пп]риказом|[Рр]аспоряжением|[Уу]казом)\b")
FORM = re.compile(r"^(?:ФОРМА|Форма)\s*(?:N|№)\s*(\d+)\b")
POINT = re.compile(r"^(\d{1,3}(?:\.\d{1,3}){0,2})\.\s+(\S.*)$")
POINT_BARE = re.compile(r"^(\d{1,3}(?:\.\d{1,3}){0,2})\.$")
# (a point whose number OCR read up against its first word, "1.Ввести", "3.В случае": a capital and a small letter after
# it, or a word of one capital letter; only the point that follows the last one counts, _points)
POINT_TIGHT = re.compile(r"^(\d{1,2})\.(?=[А-ЯЁ](?:[а-яё]|\s))(.*)$")
SIGNED = re.compile(r"^(?:Члены (?:Совета|Коллегии|Комиссии)|Председатель (?:Коллегии|Совета|Комиссии|Правительства)|Президент Российской Федерации|От Республики|За Республику|За Российскую Федерацию)", re.I)


# (an English treaty's chapter or section title set in capitals on the line of the article that follows it, "CHAPTER IV
# LIABILITY OF THE CARRIER Article 17", and the article's number as OCR reads it, "Article I1" for 11)
HEAD_THEN_ARTICLE = re.compile(r"^([A-Z][A-Z0-9 ,.'-]{5,}?)\s+((?:Article|ARTICLE)\s+[\dIl|!]+)$")
OCR_NUMBER = re.compile(r"^((?:Article|ARTICLE)\s+)([\dIl|!]+)(?=\s|$)")


def _heads(lines):
    out = []
    for l in lines:
        m = HEAD_THEN_ARTICLE.match(l)
        for x in ([m.group(1), m.group(2)] if m else [l]):
            n = OCR_NUMBER.match(x)
            out.append(n.group(1) + re.sub(r"[Il|!]", "1", n.group(2)) + x[n.end():] if n else x)
    return out


def norm(l: str) -> str:
    l = re.sub(r"\s+", " ", NBSP.sub(" ", l)).strip()
    # (an article's heading set letter-spaced, "С т а т ь я 10", or run into its number, "Статья1": the СМГС's)
    return re.sub(r"^(?:С ?т ?а ?т ?ь ?я|СТАТЬЯ)\s*(?=\d)", lambda m: "Статья " if m.group(0)[0] == "С" and "Т" not in m.group(0)[1:] else "СТАТЬЯ ", l)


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


ROMAN = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII", "XIV", "XV", "XVI", "XVII", "XVIII", "XIX", "XX"]


def _section(line, n):
    """Whether a line heads section n of a text whose points are numbered by section ("Раздел 2", "Глава 2.", "II. Термины")."""
    return bool(re.match(rf"^(?:(?:Раздел|РАЗДЕЛ|Глава|ГЛАВА) {n}(-\d+)?|{ROMAN[n] if n < len(ROMAN) else '-'})\.?(\s|$)", line))


def _points(lines, prefix):
    """The numbered points of a part (a decision's own text, an annex): [(start, id, marker)]."""
    out, last = [], None
    for i, l in enumerate(lines):
        m = POINT.match(l) or POINT_BARE.match(l) or POINT_TIGHT.match(l)
        if not m:
            continue
        num = tuple(int(x) for x in m.group(1).split("."))
        # (rules in sections whose points the section numbers, "Раздел 2" then "2.1.", where the first section's own
        # are unnumbered: the CIS rules of origin)
        opens = len(num) == 2 and num[1] == 1 and (last is None or num[0] > last[0]) and any(_section(x, num[0]) for x in lines[max(0, i - 3):i])
        if opens or _follows(last, num):
            last = num
            out.append((i, f"{prefix}{'-'.join(map(str, num))}", m.group(1) + "."))
    return out


GLAVA = re.compile(r"^(?:Глава|ГЛАВА)\s+(\d+)\.?$|^(?:Глава|ГЛАВА)\s+(\d+)\.?\s+\S")


def _chapters(lines, prefix):
    """An annex in chapters ("Глава 12") whose points start again at 1 in each, or that has few: [(start, id, marker)]
    per chapter, or [] where its points number it through."""
    heads = [(i, int(m.group(1) or m.group(2))) for i, l in enumerate(lines) for m in [GLAVA.match(l)] if m]
    firsts = sum(1 for l in lines for m in [POINT.match(l) or POINT_BARE.match(l)] if m and m.group(1) == "1")
    if len(heads) < 3 or (firsts < 2 and len(_points(lines, "")) >= len(heads)):
        return []
    out, last = [], 0
    for i, n in heads:
        if n > last:
            last = n
            out.append((i, f"{prefix}g{n}", lines[i]))
    return out


def _articles(lines, prefix="", ranges=None):
    """The articles of a part: [(start, id, marker)], in the order the numbering expects. `ranges`: the [from, to] runs
    of a code read in part (its other articles not read), where the numbering jumps from one run to the next."""
    out, last, seen = [], 0, set()
    within = lambda n: any(a <= n <= b for a, b in ranges or [])
    for i, l in enumerate(lines):
        m = ARTICLE.match(l)
        if not m:
            continue
        n, sub = int(m.group(1)), m.group(2)
        # (a page set in two columns may read an article a few places late: one not yet read, just before the last, counts)
        if sub or 0 < n - last <= 6 or n == last or (n == 1 and last > 1) or (within(n) and n > last) or (n < last and n not in seen and last - n <= 3):
            last = n
            seen.add(n)
            out.append((i, f"{prefix}{n}-{sub}" if sub else f"{prefix}{n}", l))
    return out


def _cut(lines, starts, chapter_of=None, whole=False, inline=False):
    """The provisions from their starts: each runs to the next; a chapter heading before it names its chapter. `whole`:
    the starts are the chapters themselves, each its heading and title, then its text."""
    out, chapter = [], chapter_of
    for k, (i, pid, mark) in enumerate(starts):
        end = starts[k + 1][0] if k + 1 < len(starts) else len(lines)
        if whole:
            # (its title: the lines under the heading in capitals, and those that run on in lower case)
            t = i + 1
            while t < min(end, i + 6) and not POINT.match(lines[t]) and len(lines[t]) < 300 and (lines[t].isupper() or lines[t][:1].islower()):
                t += 1
            out.append({"id": pid, "marker": " ".join(lines[i:t]), "chapter": chapter_of, "text": "\n".join(lines[t:end]).strip()})
            continue
        for j in range(i - 1, max(i - 8, -1), -1):
            if CHAPTER.match(lines[j]):
                nxt = lines[j + 1] if j + 1 < i else ""
                titled = nxt and not POINT.match(nxt) and not ARTICLE.match(nxt) and len(nxt) < 200
                chapter = (f"{chapter_of} · " if chapter_of else "") + lines[j] + (f" {nxt}" if titled else "")
                break
        head = ARTICLE.match(lines[i])
        point = None if head else POINT.match(lines[i]) or POINT_TIGHT.match(lines[i])
        # (a convention in English sets the article's text on its heading's line, "Article 10 The sender shall …": the
        # tail is the text's start, not a title)
        said = inline and head and head.group(3)
        body = ([point.group(2)] if point else [head.group(3)] if said else []) + [l for l in lines[i + 1:end] if not CHAPTER.match(l)]
        out.append({"id": pid, "marker": lines[i] if head else mark, "chapter": chapter, "text": "\n".join(body).strip()})
    best = {}
    for p in out:
        if p["id"] not in best or len(p["text"]) > len(best[p["id"]]["text"]):
            best[p["id"]] = p
    return [p for p in out if best[p["id"]] is p]


# (a treaty's annex heading as a convention's own text sets it: "Приложение 6", "ПРИЛОЖЕНИЕ 3 Процедура допущения", OCR
# reading the 6 as "б"; in English, a line of its own, "ANNEX B.1.")
# (or the rules an agreement attaches, headed "ПРАВИЛА" alone: its annex 1)
PLAIN = re.compile(r"^(?:(?:ПРИЛОЖЕНИЕ|Приложение)\s+(\d{1,2}|б)\b|ANNEX ([A-Z](?:\.\d{1,2})?)\.?$|(ПРАВИЛА)$)")


def _annexes(lines, plain=False):
    """The annexes: [(start, key)]. An annex heading stands alone ("Приложение N 8") with what it is attached to under
    it; an annex to the instrument has its own number, one attached to an annex (a protocol's, a regulation's) is
    numbered under it; an act the decision approves or adopts ("УТВЕРЖДЕН" or "Принят" / "Решением …") is an annex too."""
    at, top, own_top, nested, approved = [], 0, 0, 0, []
    for i, l in enumerate(lines):
        nxt = lines[i + 1] if i + 1 < len(lines) else ""
        p = PLAIN.match(l) if plain else None
        if p:
            n = "1" if p.group(3) else "6" if p.group(1) == "б" else p.group(1) or p.group(2).replace(".", "")
            # (one annex's heading again on its next pages, or a second heading under the first)
            if not any(k == n for _, k in at):
                at.append((i, n))
                # (an annex attached to this one, "Приложение № 1 к Правилам …", is numbered under it)
                if n.isdigit():
                    top, own_top, nested = int(n), int(n), 0
            continue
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
            approved.append(len(at) - 1)
    return _own_numbers(lines, at, approved)


def _stems(s):
    return {w[:5] for w in re.findall(r"[а-яё]{5,}", s.lower())}


def _own_numbers(lines, at, approved):
    """An act a decision approves is headed "УТВЕРЖДЕН(О) / Решением …", not with its annex number: it takes the number
    the decision gives it where it lists what it approves ("…, Приложение № 4"), by the act's title, so that its points
    are cited as the decision numbers them. One the list doesn't name keeps its place in the order."""
    if not approved:
        return at
    head = " ".join(lines[:at[0][0]])
    listed = [(int(m.group(3)), _stems(m.group(1) + " " + m.group(2)))
              for m in re.finditer(r"([^;:]{10,600}?)\(([^()]*?)[Пп]риложени[ея]\s*(?:№|N)\s*(\d+)\s*\)", head)]
    if not listed:
        return at
    taken = {k for j, (_, k) in enumerate(at) if j not in approved and "_" not in k}
    body = {j: _stems(" ".join(l for l in lines[at[j][0] + 1:at[j][0] + 16] if not BY.match(l))) for j in approved}
    pairs = sorted(((len(t & body[j]) / len(t), j, n) for j in approved for n, t in listed if t and str(n) not in taken), reverse=True)
    new = {}
    for score, j, n in pairs:
        if score >= 0.5 and j not in new and str(n) not in new.values():
            new[j] = str(n)
    if not new:
        return at
    rename = {at[j][1]: n for j, n in new.items()}
    # (an annex the decision's list leaves unnamed keeps its own, unless another took it)
    used = set(rename.values()) | taken
    for j in approved:
        k = at[j][1]
        if k not in rename:
            rename[k] = k if k not in used else str(max(int(x) for x in used | {k}) + 1)
            used.add(rename[k])
    return [(i, rename.get(k.split("_")[0], k.split("_")[0]) + ("_" + k.split("_", 1)[1] if "_" in k else "")) for i, k in at]


def segment_ru(lines, scheme="code", ranges=None, annex=None, lang="ru"):
    """
    The provisions of a Russian or EAEU text. `scheme`: "code" (a code, a law or a treaty: its articles, then its
    annexes), "treaty" (a convention whose annexes are headed by their number alone, "Приложение 6") or "decision" (an EEC, a Customs Union Commission or a government decision: its own points, then each
    annex). The part with the most articles is the main text, its articles unprefixed: a code the treaty puts in force,
    a technical regulation a decision adopts. `annex`: the text is one file of an act whose annexes the act numbers itself
    (the Commission's current wording of a decision, a file to an annex): its first annex takes that number.
    """
    lines = _heads([norm(l) for l in lines if norm(l)])
    lines = [l for l in lines if not TOC.match(l) and not TOC_LEADER.search(l)]
    annexes = _annexes(lines, plain=scheme == "treaty")
    if annex and annexes:
        annexes = [(a, annex if k == 0 else f"{annex}_{k}") for k, (a, _) in enumerate(annexes)]
    parts = [("", 0, annexes[0][0] if annexes else len(lines))]
    for k, (a, key) in enumerate(annexes):
        parts.append((key, a, annexes[k + 1][0] if k + 1 < len(annexes) else len(lines)))
    counts = [len(_articles(lines[s:e], "", ranges)) for _, s, e in parts]
    primary = max(range(len(parts)), key=lambda k: counts[k]) if max(counts) >= 3 else None
    out, used = [], set()
    for k, (key, s, e) in enumerate(parts):
        part = lines[s:e]
        tail = []
        if key == "" and scheme == "decision":
            sig = next((i for i, l in enumerate(part) if SIGNED.match(l)), len(part))
            # (what follows the signature where no annex heading was found, the forms a decision approves set out after
            # it: kept, a form to a provision, "F1"…, or whole as "A" where it names no form)
            tail = [l for l in part[sig:] if not SIGNED.match(l)]
            part = part[:sig]
        title = None if key == "" else " ".join(x for x in part[:6] if not POINT.match(x) and not ARTICLE.match(x))[:240]
        prefix = "" if k == primary else ("D" if key == "" else f"A{key}-")
        # (the main text's chapters name themselves: a code's "Глава 15", not the annex that carries the code)
        title = None if k == primary else title
        arts = _articles(part, prefix, ranges) if counts[k] >= 3 or (key == "" and scheme in ("code", "treaty")) else []
        chapters = _chapters(part, f"A{key}-") if key and not arts else []
        if arts:
            provs = _cut(part, arts, title, inline=lang == "en")
        elif chapters:
            provs = _cut(part, chapters, title, whole=True)
        else:
            provs = _cut(part, _points(part, "D" if key == "" else f"A{key}-"), title)
            if not provs and key == "" and scheme == "decision" and len(parts) == 1:
                # (a decision that is one operative sentence, no points and no annex: a decree moving the days off, kept
                # whole from the words that enact it)
                at = next((i for i, l in enumerate(part) if re.search(r"постановля[ею]т:?$", l)), None)
                # (to the electronic signature's stamp, which the portal's file prints after the text)
                end = next((i for i, l in enumerate(part) if re.match(r"ДОКУМЕНТ ПОДПИСАН", l)), len(part))
                if at is not None and part[at + 1:end]:
                    provs = [{"id": "D", "marker": part[at], "chapter": None, "text": "\n".join(part[at + 1:end]).strip()}]
            if not provs and key:
                provs = [{"id": f"A{key}", "marker": part[0], "chapter": title, "text": "\n".join(part[1:]).strip()}]
        for p in provs:
            if p["id"] in used:
                continue
            used.add(p["id"])
            out.append(p)
        if tail and len(" ".join(tail)) > 400:
            starts = [(i, f"F{m.group(1)}", l) for i, l in enumerate(tail) for m in [FORM.match(l)] if m]
            forms = _cut(tail, starts) if starts else [{"id": "A", "marker": tail[0], "chapter": None, "text": "\n".join(tail[1:]).strip()}]
            for p in forms:
                if p["id"] not in used:
                    used.add(p["id"])
                    out.append(p)
    return out
