"""Split a law's text into its articles, as Sila's regulatory corpus keeps them (docs/adr/0025).

Input: the law's lines in reading order (an Arabic legislation page, or a PDF's text). Output: the provisions, each with
its id, its marker as the text prints it, the chapter it sits in, and its text verbatim. Nothing is summarised.

Ids: "6" for the instrument's own article 6; "D2" for the second article of the decree or law that issues it (the
"article one, article two" that put a code or a regulation into force); "R12" for article 12 of an executive regulation
printed after its law on the same page.

Markers recognised: "المادة (6)", "مادة 6", "(مادة 6)", "مــادة (6)", "المادة 5 مكرراً", "مادة أولى", "المادة الأولى",
and in English "ARTICLE (6)" / "Article 6".

The pages break sentences at their cross-references ("…وفقا لأحكام ال" / "مادة (12)" / "من هذا القانون"), so a marker
is taken as an article only where the numbering expects one: the next number (a gap of a few is allowed, for repealed
articles), or a fresh start at 1 right after an issuing formula ("قرر", "وافق مجلس الأمة", "نص القانون", the regulation's
heading). Anything else is a reference and stays in the text.
"""
import re

ORD = {
    "أولى": 1, "الأولى": 1, "اولى": 1, "الاولى": 1, "اولي": 1, "أولي": 1, "الأول": 1, "الاول": 1,
    "ثانية": 2, "الثانية": 2, "الثاني": 2, "ثالثة": 3, "الثالثة": 3, "الثالث": 3, "رابعة": 4, "الرابعة": 4, "الرابع": 4,
    "خامسة": 5, "الخامسة": 5, "الخامس": 5, "سادسة": 6, "السادسة": 6, "السادس": 6, "سابعة": 7, "السابعة": 7, "السابع": 7,
    "ثامنة": 8, "الثامنة": 8, "الثامن": 8, "تاسعة": 9, "التاسعة": 9, "التاسع": 9, "عاشرة": 10, "العاشرة": 10, "العاشر": 10,
    "حادية عشرة": 11, "الحادية عشرة": 11, "حادية عشر": 11, "الحادية عشر": 11, "ثانية عشرة": 12, "الثانية عشرة": 12,
    "ثانية عشر": 12, "الثانية عشر": 12, "ثالثة عشرة": 13, "ثالثة عشر": 13, "رابعة عشرة": 14, "رابعة عشر": 14,
    "خامسة عشرة": 15, "خامسة عشر": 15,
}
AR_DIGITS = str.maketrans("٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹", "01234567890123456789")
TATWEEL = re.compile("[\u0640\u200f\u200e]+")
MARK = re.compile(r"^[(\[]?\s*(?:ال)?مادة\s*[(\[]?\s*([0-9]+)\s*((?:مكرر|مکرر)(?:اً|ا|ًا)?(?:\s*\(?\s*[أ-ي]\s*\)?)?)?\s*[)\]]?\s*[)\]]?\s*[:：\-–]?\s*$")
MARK_ORD = re.compile(r"^[(\[]?\s*(?:ال)?مادة\s+((?:ال)?[ء-ي]+(?:\s+(?:ال)?عشر[ة]?)?)\s*[)\]]?\s*[:：\-–]?\s*$")
MARK_EN = re.compile(r"^\(?\s*(?:ARTICLE|Article)\s*(?:No\.?\s*)?\(?\s*([0-9]+)\s*\)?\s*\)?\s*[:.\-–]?\s*$")
EN_ORD = {"One": 1, "Two": 2, "Three": 3, "Four": 4, "Five": 5, "Six": 6, "Seven": 7, "Eight": 8, "Nine": 9, "Ten": 10}
MARK_EN_ORD = re.compile(r"^\(?\s*(?:ARTICLE|Article)\s+(One|Two|Three|Four|Five|Six|Seven|Eight|Nine|Ten)\s*\)?\s*[:.\-–]?\s*$")
CHAPTER = re.compile(r"^(?:ال)?(?:باب|فصل|قسم|فرع)\b|^(?:PART|CHAPTER|Part|Chapter|SECTION|Section)\b")
ISSUING = re.compile(r"(Rules of Implementation|RULES OF IMPLEMENTATION|Executive Regulations|EXECUTIVE REGULATIONS|Decided|DECIDED|Definitions|قرر|قـرر|وافق مجلس الأمة|نص القانون|اصدرنا|أصدرنا|أصدرناه|اصدرناه|اللائحة|لائحة|القانون الآتي|النظام الآتي|التعريفات|تعريفات|أحكام عامة|احكام عامة|الفصل الأول|الفصل الاول|الباب الأول|الباب الاول|قانون رقم|قرار رقم|مقدمة)")


def norm(l: str) -> str:
    return TATWEEL.sub("", l).replace("\u00a0", " ").translate(AR_DIGITS).strip()


def marker(l: str):
    """The article a line opens: (number, suffix, ordinal) or None."""
    n = re.sub(r"\s+", " ", norm(l))
    m = MARK.match(n)
    if m:
        suf = re.sub(r"[()\s]|مكرر|مکرر|اً|ًا|ا$", "", m.group(2) or "")
        return int(m.group(1)), ("bis" + suf) if m.group(2) else "", False
    m = MARK_ORD.match(n)
    if m and m.group(1) in ORD:
        return ORD[m.group(1)], "", True
    m = MARK_EN.match(n)
    if m:
        return int(m.group(1)), "", False
    m = MARK_EN_ORD.match(n)
    if m:
        return EN_ORD[m.group(1)], "", True
    return None


def skip_toc(lines):
    """Drop a page's table of contents: after a "Toggle" line, the run of markers and short headings."""
    try:
        t = next(i for i, l in enumerate(lines[:40]) if l.strip() in ("Toggle", "المحتوي"))
    except StopIteration:
        return lines
    j = t + 1
    while j < len(lines) and (marker(lines[j]) or len(lines[j]) < 70 or re.search(r"المادة\s*\(", lines[j])):
        j += 1
        if j - t > 400:
            break
    return lines[:t] + lines[j:]


def segment(lines, scheme="main+R"):
    """
    The provisions of a text. `scheme`: how the parts a page runs through are named, in order: "main+R" (a law, then
    its executive regulation), "D+main" (a decree or law, then the code or regulation it issues), "D+main+R".
    """
    lines = skip_toc([l for l in lines if l.strip()])
    names = {"main+R": ["", "R", "R2"], "D+main": ["D", "", "R"], "D+main+R": ["D", "", "R"], "main": ["", "R", "R2"]}[scheme]
    starts = []  # (line index, number, suffix, ordinal, part)
    part, last, seen = 0, 0, False
    for i, l in enumerate(lines):
        mk = marker(l)
        if not mk:
            continue
        num, suf, ordinal = mk
        before = " ".join(norm(x) for x in lines[max(0, i - 4):i])
        if ordinal and not seen:
            # the issuing decree's own "article one, two…", before any numbered article
            starts.append((i, num, suf, True, "D"))
            continue
        if not seen:
            seen, last = True, num
            # an ordinal-numbered decree before: the numbered articles are the next part
            if starts and starts[-1][4] == "D" and names[0] == "D":
                part = 1
            starts.append((i, num, suf, False, names[part]))
            continue
        if suf and num == last:
            starts.append((i, num, suf, False, names[part]))
            continue
        nxt = norm(lines[i + 1]) if i + 1 < len(lines) else ""
        substantive = len(nxt) > 25 and not re.match(r"^(من |،|\.|و|أو |او )", nxt)
        if 0 < num - last <= 4 or (0 < num - last <= 60 and substantive):
            last = num
            starts.append((i, num, suf, False, names[part]))
        elif num == 1 and ISSUING.search(before) and part + 1 < len(names):
            part += 1
            last = 1
            starts.append((i, num, suf, False, names[part]))
        # anything else is a cross-reference the page broke onto its own line
    # a text whose articles are only "article one, two…" (a short decision): they are its articles
    if starts and all(x[4] == "D" for x in starts):
        starts = [(i, n, sf, o, "") for (i, n, sf, o, _) in starts]
    out = []
    chapter = None
    for k, (i, num, suf, ordinal, prefix) in enumerate(starts):
        end = starts[k + 1][0] if k + 1 < len(starts) else len(lines)
        for j in range(i - 1, max(i - 4, -1), -1):
            if CHAPTER.match(norm(lines[j])):
                chapter = lines[j].strip()
                break
        text = [l.strip() for l in lines[i + 1:end] if not CHAPTER.match(norm(l))]
        pid = f"{prefix}{num}{suf}"
        out.append({"id": pid, "marker": lines[i].strip(), "chapter": chapter, "text": "\n".join(t for t in text if t)})
    # an id seen twice (a page that repeats a heading) keeps its longest text
    best = {}
    for p in out:
        if p["id"] not in best or len(p["text"]) > len(best[p["id"]]["text"]):
            best[p["id"]] = p
    return [p for p in out if best[p["id"]] is p]
