"""The day an EEC decision enters into force, from its card on the Union's legal portal (docs.eaeunion.org: «Дата вступления
в силу»). A note to the ЕТТ that sets a rate «с даты вступления в силу Решения … от DATE № N» means that day, which is later
than the day the decision was signed (a decision enters into force after its official publication, Договор о ЕАЭС,
приложение № 1, п. 16), so the rate is read from the card, never from the date of signing (QA L2-04).
    forces([("Совета", "09.09.2026", "110"), ...], cache)  ->  {(body, date, number): "2026-11-01" or None}
A decision the portal doesn't list, or whose card has no day, is None: its rate isn't applied until the day is known."""
import os, re, sys, html

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../law"))
import official  # noqa: E402

BODY = {"Совета": "Совет Евразийской экономической комиссии", "Коллегии": "Коллегия Евразийской экономической комиссии"}


def _text(raw):
    t = re.sub(r"<script.*?</script>|<style.*?</style>", "", raw, flags=re.S)
    return re.sub(r"\n\s*\n+", "\n", html.unescape(re.sub(r"<[^>]+>", "\n", t)))


def section_of(body, year, cache):
    """The id of the section holding the decisions of `body` («Совета» or «Коллегии») in `year`: the portal's filter lists
    each section as [its parent's id, its own] and its title; the body's «Решения» sit under the body, the year under them."""
    h = official._get(official.EAEU + "/documents/461/", cache).decode("utf-8", "ignore")
    ids = {m.group(2): (m.group(1), re.sub(r"\s+", " ", m.group(3))) for m in re.finditer(r'value="(\d+),(\d+)"[\s\S]{0,300}?Checkbox__Title">\s*([^<]+?)\s*<', h)}
    top = next(i for i, (p, t) in ids.items() if t == BODY[body])
    dec = next(i for i, (p, t) in ids.items() if p == top and t == "Решения")
    return next(i for i, (p, t) in ids.items() if p == dec and t == str(year))


def listing(section, cache):
    """{decision number: /documents/<section>/<id>/} of a section, page after page (the portal's short titles vary:
    «Решение Коллегии ЕЭК № 96», «Решение Коллегии № 132», «Решение Коллеги ЕЭК №42»; a number is one decision's in a body's year)."""
    out, n = {}, 1
    while True:
        h = official._get(f"{official.EAEU}/documents/{section}/?PAGEN_1={n}", cache).decode("utf-8", "ignore")
        got = {m.group(1): href for href, t in re.findall(r'href="(/documents/\d+/\d+/)" class="DocSearchResult_Item__Link">\s*([^<]+?)\s*</a>', h) if (m := re.search(r"№\s*(\d+)\s*$", t))}
        if not got or all(k in out for k in got):
            return out
        out.update(got)
        n += 1


def card(page, cache):
    """(number, signed day, entry-into-force day, each as the card prints them dd.mm.yyyy) of a decision's card."""
    t = _text(official._get(official.EAEU + page, cache).decode("utf-8", "ignore"))
    def field(label):
        m = re.search(label + r"\s*\n\s*(\d{2}\.\d{2}\.\d{4})", t)
        return m.group(1) if m else None
    return field("Дата принятия документа"), field("Дата вступления в силу")


def forces(decisions, cache=None):
    out, lists = {}, {}
    for body, date, number in sorted(set(decisions), key=lambda d: (d[1][6:], d[1][3:5], d[1][:2])):
        year = int(date[6:])
        if (body, year) not in lists:
            lists[(body, year)] = listing(section_of(body, year, cache), cache)
        page = lists[(body, year)].get(number)
        signed, force = card(page, cache) if page else (None, None)
        # (a card whose signing day isn't the note's names another decision: not read)
        out[(body, date, number)] = f"{force[6:]}-{force[3:5]}-{force[:2]}" if force and signed == date else None
    return out


if __name__ == "__main__":
    for k, v in forces([tuple(a.split("/")) for a in sys.argv[2:]], sys.argv[1]).items():
        print(k, v)
