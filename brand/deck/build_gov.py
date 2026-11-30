"""Sila for government: what Sila gives customs, the authorities that approve imports, and the state.

A deck to be passed around inside government, so each slide stands on its own: its point in the title, one visual, short
lines. It claims only what the platform does today (research 06, 18, 20, 22, 25 and the platform as deployed) and cites
primary sources: laws, regulations and official statistics. It complements the systems government runs: decisions stay
in MicroClear and in each authority's own system. No market strategy, no fees, no rivals.

The design, helpers and Arabic pipeline are the business plan's (build_plan.py); slides the two decks share keep the same
words, so their Arabic is the plan's. The rest of the Arabic is in gov_ar.py.

    python3 build_gov.py && NODE_PATH=$(npm root -g) DECK=gov node render.js --previews
    DECK_LANG=ar python3 build_gov.py && NODE_PATH=$(npm root -g) DECK=gov-ar node render.js --previews
"""
import os

import build_plan as P
from build_plan import (AR, NAVY, INK, BODY, MUTED, FAINT, SEA, SEA_SOFT, LINE, OK, OK_SOFT, BAD, BAD_SOFT, PALE, CARD_LINE,
                        RULE_DARK, IMG, at, ic, title, bubble, item, tick, svg, mix, ARROW_DEFS)

SLIDES = []
BOLD = '<b style="font-weight:600">'


# No decorative icons in this deck: a head says what a card or line is about. Only marks that carry meaning stay (the
# arrows of a flow, the checks of a checklist).
def bubble(*_a, **_k):
    return ""


def item(_icon, head, line, color=SEA, bg=SEA_SOFT, size=52, hs=22, ls=19):
    """a short head and one line under it"""
    return (f'<div><div style="font-size:{hs}px;font-weight:600;line-height:1.3;color:{NAVY}">{head}</div>'
            f'<p style="font-size:{ls}px;line-height:1.45;color:{BODY};margin-top:4px">{line}</p></div>')


def bullet(text, size=18):
    """a list line that is not a status: a plain dot, never a tick"""
    return (f'<div class="row" style="margin-top:10px;gap:14px;align-items:flex-start"><span style="width:6px;height:6px;border-radius:50%;'
            f'background:{MUTED};flex:none;margin-top:{round(size * 0.7) - 3}px"></span><p style="font-size:{size}px;line-height:1.4;color:{BODY}">{text}</p></div>')


def plain(body):
    """a business plan slide without its decorative icons: the round badges, and the icon that opens a note"""
    import re
    body = re.sub(r'<div style="width:\d+px;height:\d+px;border-radius:50%;background:[^"]*;display:flex;align-items:center;justify-content:center;flex:none"><svg.*?</svg></div>', "", body)
    return re.sub(r'(padding:16px 26px">)<svg.*?</svg>', r"\1", body)


def slide(body, src="", hero=None):
    SLIDES.append((body, src, hero))


def plan_slide(head):
    """a business plan slide as it is, found by its title"""
    for body, src, hero in P.SLIDES:
        if f'<div class="h1">{head}</div>' in body:
            return body
    raise SystemExit(f"no plan slide titled {head!r}")


def place(x, y, w, inner):
    """a block that stays where the picture leaves room, in Arabic too (the picture isn't mirrored)"""
    return at(1920 - x - w if AR else x, y, w, inner)


def divider(head, line, points):
    """a section's opening, the same for every section: dark, its name and promise, and what the section holds"""
    rows = "".join(f'<p style="font-size:27px;line-height:1.35;font-weight:500;color:#fff;margin-top:{0 if k == 0 else 26}px">{t}</p>'
                   for k, t in enumerate(points))
    slide(at(120, 0, 1680, f'<div style="height:1080px;display:grid;grid-template-columns:1fr 1fr;gap:120px;align-items:center">'
                           f'<div><div style="font-size:84px;font-weight:600;line-height:1.08;color:#fff">{head}</div>'
                           f'<p style="margin-top:30px;font-size:30px;line-height:1.4;color:{PALE}">{line}</p></div>'
                           f'<div style="border-left:2px solid {mix("#ffffff", .2, NAVY)};padding:8px 0 8px 56px">{rows}</div></div>'), hero="dark")


def shot(name, x, y, w, ratio, caption=""):
    """a screen from the platform as it runs (in Arabic, the same screen taken in Arabic)"""
    src = name.replace(".jpg", "-ar.jpg") if AR else name
    cap = f'<p style="font-size:17px;line-height:1.4;color:{MUTED};margin-top:14px">{caption}</p>' if caption else ""
    return at(x, y, w, f'<img src="{IMG}/{src}" style="display:block;width:{w}px;height:{round(w / ratio)}px;border-radius:14px;'
                       f'border:1px solid {CARD_LINE}" alt="">{cap}')


def card(icon, head, text, h=None, pad="30px 32px"):
    return (f'<div class="card" style="padding:{pad};{f"height:{h}px;" if h else ""}display:flex;flex-direction:column">'
            f'<div class="h3" style="font-size:23px">{head}</div>'
            f'<p style="font-size:19px;line-height:1.5;color:{BODY};margin-top:16px">{text}</p></div>')


def band(icon, text, color=SEA, bg=SEA_SOFT, y=None, x=120, w=1680):
    inner = (f'<div style="min-height:70px;border-radius:14px;background:{bg};border:1px solid {mix(color, .22, bg)};display:flex;'
             f'align-items:center;gap:16px;padding:16px 26px"><span style="font-size:20px;line-height:1.45;color:{NAVY}">{text}</span></div>')
    return at(x, y, w, inner) if y is not None else inner


# ================================================================================================= 1 cover
COVER_TEXT = ('<div style="font-size:84px;font-weight:600;line-height:1.05">Sila for government</div>'
              f'<p style="margin-top:30px;font-size:36px;line-height:1.3;font-weight:500;color:{NAVY}">Kuwait&#39;s trade and customs ecosystem on one platform</p>')
slide(f"""
{at(880, 64, 920, COVER_TEXT) if AR else at(120, 64, 1100, COVER_TEXT)}
""", hero="cover-film.jpg")


# ================================================================================================= 2 in one page
# The deck in one slide: who Sila is (the business plan's own words), where Kuwait's imports stand, what changes, and on
# whose terms; then the three sections that follow (Kuwait as a whole, customs, the approving authorities), and the close
# (government-grade, how to start)
OVERVIEW = [("Sila puts the paperwork ahead of the goods.",
             "Sila is a trade and customs platform. Every party to a shipment sends its documents through Sila once, checked at "
             "the source, and customs and the approving authorities see every import before it arrives."),
            ("Today, customs sees most imports only once they arrive.",
             "Kuwait's KD 11.7bn of imports a year clear on documents passed around by e-mail, WhatsApp and courier. Carriers "
             "file their cargo manifest on arrival, and land imports may be pre-cleared under KGAC Instruction 24/2026, but on "
             "the same scans. Nobody verifies them with their issuers, so a forged invoice or certificate looks genuine; the "
             "authorities first see a shipment at its declaration, and problems surface after arrival, while the goods wait "
             "and storage and demurrage run."),
            ("With Sila, the time in transit becomes working time.",
             "Each document comes from its issuer and is checked against the others, Kuwait&#39;s tariff and the law as it arrives; "
             "errors go back to their sender before the goods leave. Customs gets each file ranked, with the duty at stake; each "
             "authority plans its inspection and tests; the declaration is ready when the goods land."),
            ("On government&#39;s terms.",
             "Free for every government entity, its branches and posts. Sila works beside the Kuwaiti customs system and each "
             "authority&#39;s own system, and every decision stays there.")]
TRADE6 = [("building-complex", "Importer"), ("package", "Supplier abroad"), ("ship", "Forwarder or carrier"),
          ("anchor", "Shipping agent"), ("file-check", "Customs broker"), ("landmark", "Banks")]
GOV2 = [("shield-check", "Customs"), ("flask-conical", "The approving authorities")]
SECTIONS3 = [("landmark", "For Kuwait", "Duty protected, trade faster and cheaper, records that hold up"),
             ("shield-check", "For customs", "Every import on Sila ranked before it lands, with the duty at stake"),
             ("flask-conical", "For the approving authorities", "Their own shipments before arrival, checked against their regulation")]


def down():
    """an arrow down the page (the same in Arabic)"""
    return (f'<svg width="28" height="34" viewBox="0 0 28 34" style="display:block;margin:12px auto"><path d="M14 2 V30 M5 21 L14 30 L23 21" '
            f'fill="none" stroke="{SEA}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>')


def chip(icon, name, dark=False):
    return (f'<div style="height:62px;border-radius:12px;padding:0 16px;display:flex;align-items:center;gap:12px;'
            f'{f"background:{NAVY};" if dark else f"background:#fff;border:1px solid {CARD_LINE};"}">'
            f'<span style="font-size:18px;font-weight:600;line-height:1.25;color:{"#fff" if dark else NAVY}">{name}</span></div>')


def ecosystem_card():
    label = lambda t: f'<div style="font-size:17px;font-weight:600;color:{MUTED};margin-bottom:12px">{t}</div>'
    return (f'<div class="card" style="padding:28px 30px;background:{SEA_SOFT};border-color:{mix(SEA, .2, SEA_SOFT)}">'
            + label("Sent once, by its source")
            + f'<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:12px">{"".join(chip(i, n) for i, n in TRADE6)}</div>'
            + down()
            + f'<div class="card dark" style="padding:22px 26px;text-align:center"><div style="font-size:26px;font-weight:600;color:#fff">One file per shipment</div>'
              f'<p style="font-size:18px;line-height:1.45;color:{PALE};margin-top:8px">Each document checked as it comes in</p></div>'
            + down()
            + label("Before the goods arrive")
            + f'<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">{"".join(chip(i, n) for i, n in GOV2)}</div></div>')


slide(f"""
{title("Kuwait ranks last in the GCC for logistics")}
{at(120, 190, 860, '<div class="txt">' + "".join(f'<p style="font-size:19.5px;margin-bottom:14px">{BOLD}{h}</b> {t}</p>' for h, t in OVERVIEW) + '</div>')}
{at(1040, 196, 760, ecosystem_card())}
<div style="position:absolute;left:120px;top:818px;width:1680px;display:grid;grid-template-columns:repeat(3,1fr);gap:28px">
{"".join(f'<div class="card" style="padding:22px 28px">{item(i, h, t, SEA, SEA_SOFT, 50, 22, 18)}</div>' for i, h, t in SECTIONS3)}
</div>
""", src="World Bank, Logistics Performance Index 2023 (Kuwait 51st of 139, last in the GCC); imports: Central Statistical Bureau via Al-Rai (18 Mar 2025); GCC Common Customs Law Art. 30, 36 and 39 (cargo manifests on arrival); KGAC Instruction 24/2026 (land pre-clearance, 13 May 2026); Cabinet Resolution 73/2015 (the single window); the Sila platform as built.")


def pairs(head, rows, band_text, src, band_color=OK, band_bg=OK_SOFT, rh=132):
    """a party's import today, row by row, beside what it has with Sila"""
    out = [title(head),
           at(120, 192, 810, f'<span style="font-size:22px;font-weight:600;color:{BAD}">Today</span>'),
           at(990, 192, 810, f'<span style="font-size:22px;font-weight:600;color:{OK}">With Sila</span>')]
    y0, gap = 244, 16
    for k, ((h1, l1), (h2, l2)) in enumerate(rows):
        y = y0 + k * (rh + gap)
        out.append(at(120, y, 810, f'<div class="card" style="height:{rh}px;padding:0 28px;display:flex;align-items:center">{item("", h1, l1, BAD, BAD_SOFT, 50, 21, 18)}</div>'))
        out.append(at(945, y + rh // 2 - 15, 30, ic("arrow-right", 30, SEA, 2.2)))
        out.append(at(990, y, 810, f'<div class="card" style="height:{rh}px;padding:0 28px;display:flex;align-items:center;border-color:{mix(OK, .3, "#ffffff")}">{item("", h2, l2, OK, OK_SOFT, 50, 21, 18)}</div>'))
    out.append(band("", band_text, band_color, band_bg, y=y0 + len(rows) * (rh + gap) + 14))
    slide("\n".join(out), src=src)


# ================================================================================================= Kuwait
divider("For Kuwait", "Duty protected, trade faster and cheaper, and records that hold up",
        ["Where Kuwait&#39;s imports stand today", "What documents before the goods did elsewhere", "Kuwait&#39;s agenda and commitments"])

pairs("Kuwait&#39;s imports are slow, costly and checked too late", [
    (("Last in the GCC for logistics", "Kuwait scored 3.2 on the World Bank&#39;s Logistics Performance Index 2023, 51st of 139 and last in the GCC; the UAE scored 4.0."),
     ("Declaration ready when the goods land", "Each import&#39;s documents are in and checked before arrival, so customs can clear with the goods, not the paperwork.")),
    (("96 hours of paperwork per import", "The World Bank&#39;s last measure (2019 data): 96 hours and USD 332 of document work per import, against 3.4 hours and USD 24 in high-income OECD economies."),
     ("Sent once, used by every party", "Each document is sent once by its issuer and used by the broker, customs and every authority, with no scans chased by e-mail or WhatsApp.")),
    (("Revenue resting on unverified papers", "About KD 240m of customs revenue a year, and KD 2.6bn of duty-free imports from GCC and Arab states, rest on scans nobody verifies with their issuer."),
     ("The duty at stake, before assessment", "Low values and unbacked duty-free claims are flagged with the duty they would cost, file by file and in each post&#39;s monthly brief.")),
    (("Trade-based money laundering", "Kuwait&#39;s 2024 FATF evaluation rated 4 of 11 outcomes low; invoices nobody can trace are a known laundering channel."),
     ("Every party known", "Every company screened against the UN, EU, US and UK sanctions lists, again whenever a list changes; an invoice reused on another file is flagged."))],
    BOLD + "Kuwait Vision 2035</b> aims to make Kuwait a regional trade and financial hub. A hub clears its imports in hours, on documents it can trust.",
    "World Bank, Logistics Performance Index 2023 (GCC-Stat Weekly 241); World Bank, Doing Business 2020, Kuwait (2019 data; trading across borders, 162nd of 190; series since discontinued); customs revenue: Ministry of Finance via Times Kuwait (3 Apr 2024); UN Comtrade, Kuwait 2024; FATF mutual evaluation of Kuwait (2024); FATF–Egmont Group (2020); New Kuwait 2035.",
    SEA, SEA_SOFT)

MACRO3 = [("Up to KD 30m more duty a year", "Egypt&#39;s reported 13% rise applied to Kuwait&#39;s KD 240m of customs revenue; Egypt&#39;s came with a mandate, so a voluntary start shows less."),
          ("Every day saved is trade gained", "Each extra day a product waits before shipping cuts trade by at least 1%, a World Bank study of 126 countries found."),
          ("A better place on the logistics index", "Customs, timeliness, and tracking and tracing are three of the six measures of the World Bank&#39;s index, on which Kuwait ranks last in the GCC.")]
CASES = [("Egypt", "Advance cargo information, compulsory for sea since October 2021", [("16–29 → 3–9 days", "Release time, as its single-window operator reported (WCO News 99)"), ("+13%", "Revenue, as the same operator reported"), ("26 bodies, 30 ports", "Connected to the single window, as CargoX reported")]),
         ("Saudi Arabia", "FASAH single window and the two-hour clearance initiative", [("12 days → about 2 hours", "Clearance time, 2017 to 2022, as ZATCA reported"), ("26 agencies", "Working together in the two-hour clearance initiative (2023)")]),
         ("Rwanda", "Electronic single window since 2012", [("11 days → 34 hours", "Import clearance, 2012 to 2014 (ASYCUDA case study)"), ("Up to USD 18m", "Trade costs saved, as TradeMark Africa estimated")])]


def case_card(name, what, nums):
    rows = "".join(f'<div style="padding:16px 0;border-top:1px solid {LINE}"><div class="num" style="font-size:30px;color:{OK}">{a}</div>'
                   f'<p style="font-size:17px;line-height:1.4;color:{BODY};margin-top:6px">{b_}</p></div>' for a, b_ in nums)
    return (f'<div class="card" style="padding:28px 30px;height:480px"><div class="h3" style="font-size:26px">{name}</div>'
            f'<p style="font-size:17.5px;line-height:1.4;color:{MUTED};margin:6px 0 10px">{what}</p>{rows}</div>')


slide(f"""
{title("Documents filed early and once: faster release, more revenue")}
<div style="position:absolute;left:120px;top:196px;width:1680px;display:grid;grid-template-columns:repeat(3,1fr);gap:28px">
{"".join(case_card(n, w, x) for n, w, x in CASES)}
</div>
{at(120, 706, 1680, f'<div class="card dark" style="padding:28px 38px"><div style="font-size:22px;font-weight:600;color:#fff">What it would mean for Kuwait</div>'
    f'<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:44px;margin-top:18px">' + "".join(
    f'<div><div class="num" style="font-size:28px;color:#fff">{a}</div><p style="font-size:17.5px;line-height:1.45;color:{PALE};margin-top:6px">{b_}</p></div>' for a, b_ in MACRO3) + '</div></div>')}
""", src="Egypt: WCO News 99 (2022), CargoX; Saudi Arabia: ZATCA, WCO News; Rwanda: ASYCUDA case study, TradeMark Africa; Kuwait: Ministry of Finance via Times Kuwait (3 Apr 2024); Djankov, Freund and Pham, Trading on Time (World Bank, 2006); World Bank, LPI 2023.")

AGENDA = [("2017", "New Kuwait (Vision 2035) sets out to make Kuwait a regional trade and financial hub", "Clearance at a hub&#39;s pace, on documents Kuwait can trust"),
          ("2018", "Kuwait ratifies the WTO Trade Facilitation Agreement, whose Art. 7.1 asks for pre-arrival processing", "For sea and air, Sila gives customs the documents before arrival, on the WCO Data Model"),
          ("2 Jan 2026", "The GCC customs link goes live, carrying declaration data between GCC customs administrations", "Sila adds what the link doesn&#39;t carry: the traders&#39; source documents, for every origin and mode"),
          ("13 May 2026", "Land imports may be pre-cleared before trucks reach the border (Instruction 24/2026)", "Sila brings the same review to sea and air, on documents checked at their source"),
          ("June 2026", "KGAC names pre-clearance, risk targeting and information-sharing as its agenda", "Files ranked by what the checks found, with value and origin checked"),
          ("1 Aug 2026", "Saudi Arabia and Kuwait agree a customs data link at Al Khafji and Al Ruqai", "Sila works beside government links, carrying the documents behind the data")]


def agenda_rows(y0=196):
    out = [at(120, y0, 1680, f'<div style="display:grid;grid-template-columns:190px 1fr 56px 1fr;gap:20px;font-size:17px;font-weight:600;color:{MUTED};padding-bottom:12px;border-bottom:2px solid {LINE}">'
                             f'<div>When</div><div>What Kuwait set out</div><div></div><div>What Sila gives it</div></div>')]
    for i, (d, what, sila) in enumerate(AGENDA):
        out.append(at(120, y0 + 50 + i * 112, 1680,
                      f'<div class="card" style="display:grid;grid-template-columns:190px 1fr 56px 1fr;gap:20px;align-items:center;padding:0 28px;height:98px">'
                      f'<div style="font-size:20px;font-weight:600;color:{SEA}">{d}</div>'
                      f'<p style="font-size:19px;line-height:1.4;color:{BODY}">{what}</p>'
                      f'<div>{ic("arrow-right", 28, SEA, 2.2)}</div>'
                      f'<p style="font-size:19px;line-height:1.4;font-weight:600;color:{NAVY}">{sila}</p></div>'))
    return "".join(out)


slide(f"""
{title("Aligned with Kuwait&#39;s customs agenda and commitments")}
{agenda_rows()}
""", src="GCC customs link (2 Jan 2026); KGAC Instruction 24/2026 (13 May 2026); KGAC at the WCO Council (Times Kuwait, 28 Jun 2026); the Saudi–Kuwait customs link (TradeArabia, 1 Aug 2026); WTO TFA Database (Kuwait ratified 25 Apr 2018); New Kuwait 2035.")

# ================================================================================================= customs
divider("For customs", "Each import on Sila checked and ranked at its post before it lands",
        ["The pre-arrival desk at every post", "The tests each import triggers, before it lands", "Every check written from the law, the same at every post",
         "More duty, declarations right the first time", "Every document proven, years later", "Beside the Kuwaiti customs system"])

pairs("Customs sees imports checked before arrival, by sea, air or land", [
    (("Cargo data only on arrival", "Carriers file their cargo manifest on arrival (GCC Common Customs Law Art. 30, 39); land imports may be pre-cleared, but on the same unverified scans."),
     ("Every mode, before arrival", "The post sees each import on Sila, with its arrival date, from the supplier&#39;s invoice on, by sea, air or land; the other documents follow as they are sent.")),
    (("Papers nobody can verify", "Scans by e-mail and WhatsApp, retyped by the broker into the customs system; a forged invoice or certificate looks genuine."),
     ("Sent by their issuers", "Each document comes from the party that issued it, fingerprinted on arrival, and is checked against the others, the tariff and the law.")),
    (("Duty on values nobody checked", "About KD 240m of customs revenue a year is assessed on those copies; KD 2.6bn of GCC and Arab imports enter duty free on certificates nobody verifies with their issuer."),
     ("The duty at stake, before assessment", "Low values and duty-free claims their certificate doesn&#39;t back are flagged before arrival, each with the duty it would cost Kuwait.")),
    (("Problems found while the goods wait", "A wrong or missing certificate is fetched from abroad after arrival; storage and demurrage run meanwhile."),
     ("Fixed before departure", "Errors go back to their sender at origin; the declaration is ready when the goods land."))],
    BOLD + "Where the documents come first:</b> Egypt cut release from 16–29 days to 3–9 and revenue rose 13%, its single-window operator reported; Saudi Arabia cut clearance from 12 days in 2017 to about 2 hours in 2022, ZATCA reported.",
    "GCC Common Customs Law Art. 30, 36, 39; KGAC Instruction 24/2026; customs revenue: Ministry of Finance via Times Kuwait (3 Apr 2024); imports by partner: UN Comtrade, Kuwait 2024; Egypt: WCO News 99 (2022) and CargoX; Saudi Arabia: ZATCA (2022).")

DESK = [("eye", "What is coming, before it lands", "Each import on Sila at the post, by sea, air or land, with its arrival date, from the supplier&#39;s invoice on; any file found by its declaration, bill of lading, container or truck plate."),
        ("list-ordered", "The riskiest files first", "Ordered by what the checks found: an invoice already used on another file, a value far below Kuwait&#39;s import price, a duty-free claim its certificate doesn&#39;t back."),
        ("scale", "Each finding with its reason", "Every signal names the rule that raised it and, for value and origin, the duty at stake."),
        ("circle-check", "Acted on before arrival", "The officer asks the importer for a document or an explanation, or marks the file reviewed; the request appears on the importer&#39;s checklist straight away."),
        ("users", "The officer decides", "Signals point; risk, lanes and release stay in the Kuwaiti customs system.")]

slide(f"""
{title("Each post sees its imports before arrival, riskiest first")}
{shot("screen-prearrival.jpg", 120, 196, 860, 1160 / 860)}
{at(1060, 200, 740, "".join(f'<div style="margin-bottom:{0 if k == len(DESK) - 1 else 24}px">{item(a, b, c, size=50, hs=23, ls=18.5)}</div>' for k, (a, b, c) in enumerate(DESK)))}
{band("", BOLD + "Inspection where the checks found something:</b> compliant files move, and the officer&#39;s time goes to the few that need it.", y=856)}
""", src="The Sila platform as it runs, on its sample files (2 Nov 2026): the pre-arrival desk.")

# The tests each import triggers, as customs sees them before arrival: each authority's plan beside the file on the desk
# (customs.tsx agencyNotes, the plan names of desk.ts), and, while an authority has no desk on Sila, the tests it still
# makes that no document on the file answers (conformity.ts testsOwed). The authority decides; customs' release follows.
TESTS = [("Triggered by the goods and the law", "Each tariff line names the authorities that release it; their regulation sets the test, by the food&#39;s risk, a measure in force, or a lab report missing from the file."),
         ("Shown on every file", "Each authority&#39;s plan beside the file on the desk: released on documents, inspected at the port, or sampled for the lab."),
         ("Only the tests still owed", "A lab report, conformity certificate or inspection report on the file answers its test; the rest show, one line each."),
         ("Holds known before arrival", "Goods to be held for lab results are known while still on their way, so the post can plan for them."),
         ("Each authority decides", "The authority sets its plan and its release in its own system; customs&#39; release follows theirs.")]
TEST_FILES = [("SF-26-0398", "Turmeric and dried chillies", "India → Kuwait International Airport · arrives tomorrow",
               [("PAFN", "Samples for the lab; goods held until the results", True)]),
              ("SF-26-0421", "Combined refrigerator-freezers", "China → Shuwaikh Port · arrives in 6 days",
               [("PAI", "Technical inspection at the port", False)]),
              ("SF-26-0389", "Dried dates and date molasses", "Saudi Arabia → Nuwaiseeb border · arrives in 2 days",
               [("PAFN", "Visual inspection, no samples", False)]),
              ("SF-26-0418", "Desks", "United Arab Emirates → Shuwaikh Port · arrives in 4 days",
               [("", "No authority&#39;s approval needed", False)])]


def tests_example():
    """four files on a post's desk, each with the plan of the authority that releases it, as the officer sees them"""
    def row(k, no, goods, route, plans):
        lines = "".join(f'<div class="row" style="gap:12px;align-items:baseline;margin-top:{6 if AR else 10}px"><span style="font-size:17px;font-weight:600;color:{NAVY};width:{120 if AR else 58}px;flex:none">{who}</span>'
                        f'<span style="font-size:18px;line-height:1.4;color:{BAD if held else NAVY};{"font-weight:600;" if held else ""}">{what}</span></div>'
                        for who, what, held in plans)
        # Arabic lines run taller: its rows sit closer so the card clears the band under it
        return (f'<div style="padding:{16 if AR else 22}px 30px;{f"border-top:1px solid {LINE};" if k else ""}">'
                f'<div style="font-size:15px;color:{MUTED};font-family:ui-monospace,monospace">{no}</div>'
                f'<div style="font-size:21px;font-weight:600;color:{NAVY};margin-top:2px">{goods}</div>'
                f'<div style="font-size:16px;color:{MUTED};margin-top:2px">{route}</div>{lines}</div>')
    return (f'<p style="font-size:16px;color:{MUTED};margin-bottom:10px">An example: four imports on a post&#39;s desk, with the authorities&#39; plans</p>'
            f'<div class="card" style="padding:0;overflow:hidden">' + "".join(row(k, *f) for k, f in enumerate(TEST_FILES)) + '</div>')


slide(f"""
{title("Customs sees the tests each import triggers, before it lands")}
{at(120, 176, 820, tests_example())}
{at(1020, 200, 780, "".join(f'<div style="margin-bottom:{0 if k == len(TESTS) - 1 else 24}px">{item("", h, t, hs=23, ls=18.5)}</div>' for k, (h, t) in enumerate(TESTS)))}
{band("", BOLD + "No import waits at the port for a test nobody planned:</b> the post knows before arrival which goods the authorities will inspect or sample, and which wait for a lab.", y=856)}
""", src="The Sila platform as built: the pre-arrival desk and each authority&#39;s plan; Kuwait&#39;s customs tariff (the approving bodies by line); PAFN Resolution 6/2023 Art. 6, 29–35, 49; PAI&#39;s KUCAS guidelines. The files shown are examples.")

LAW = [("Tariff codes and prohibitions", "A code that isn&#39;t in Kuwait&#39;s tariff, or goods the tariff prohibits", "Kuwait&#39;s customs tariff; GCC Common Customs Law Art. 29 (classification by the Harmonized System)"),
       ("Approvals the goods need", "The authority whose approval each line needs, and whether it is on file", "Kuwait&#39;s customs tariff (the approving bodies by line); Cabinet Resolution 73/2015"),
       ("The invoice", "No supplier&#39;s invoice, sums that don&#39;t add up, or a document already used on another file", "GCC Common Customs Law Art. 27(1) (an original invoice with every declaration), Art. 143(11) (false or fabricated documents)"),
       ("The importer", "A consignee that isn&#39;t the import licence&#39;s holder, or a licence that lapses before arrival", "MOCI&#39;s import licence; KGAC&#39;s registration of importers"),
       ("The value", "A line far below Kuwait&#39;s import price for the product, and an invoice lower than the export declaration", "GCC Common Customs Law Art. 26–27; WTO Customs Valuation Agreement (the transaction value stays the basis)"),
       ("Duty-free origin", "A GCC or Arab origin its certificate doesn&#39;t back, or goods out of a free zone", "GCC Economic Agreement (2001) Art. 1–3; GCC Common Customs Law Art. 15, 25, 85, 88; GAFTA rules of origin"),
       ("Packages and weights", "Counts and weights that differ between the invoice, the packing list and the transport document", "GCC Common Customs Law Art. 30 (the manifest&#39;s contents), Art. 34 (shortages against the manifest)"),
       ("Food", "Health and halal certificates, and each item&#39;s batch and expiry date, against the goods", "PAFN Resolution 6/2023 Art. 15–27"),
       ("Conformity", "The proof of conformity the regulation accepts for the goods, and its validity on arrival", "PAI&#39;s KUCAS guidelines; GSO technical regulation BD-142004-01"),
       ("Who sent and signed", "Each document&#39;s sender, its fingerprint, and the signatures on binding acts", "Law 20/2014 on electronic transactions Art. 3, 14")]


def law_table(y=196):
    head = (f'<div style="display:grid;grid-template-columns:300px 1fr 1fr;gap:28px;font-size:17px;font-weight:600;color:{MUTED};'
            f'padding:0 30px 10px">' + "".join(f"<div>{t}</div>" for t in ("The check", "What it catches", "The law it is written from")) + "</div>")
    rows = "".join(f'<div style="display:grid;grid-template-columns:300px 1fr 1fr;gap:28px;align-items:center;padding:0 30px;height:60px;border-top:1px solid {LINE}">'
                   f'<div style="font-size:19px;font-weight:600;color:{NAVY};line-height:1.3">{a}</div>'
                   f'<p style="font-size:17.5px;line-height:1.4;color:{BODY}">{b_}</p>'
                   f'<p style="font-size:16.5px;line-height:1.4;color:{NAVY}">{c}</p></div>' for a, b_, c in LAW)
    return at(120, y, 1680, f'{head}<div class="card" style="padding:0;overflow:hidden">{rows}</div>')


LAW_GAIN = [("Fixed rules, with their article", "The same file always gets the same answer, and customs sees the law behind each finding; AI only reads uploads into fields."),
            ("One library at every post", "The tariff line by line, each authority&#39;s requirements and the circulars in force; a change is made once and reaches every post."),
            ("Traders told before they ship", "Importers and brokers see what a code needs before the goods leave, published as the WTO Trade Facilitation Agreement asks.")]

slide(f"""
{title("Every check is written from Kuwaiti and Gulf law, the same at every post")}
{law_table()}
{at(120, 872, 1680, '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:28px">' + "".join(
    f'<div><div style="font-size:20px;font-weight:600;color:{NAVY}">{h}</div><p style="font-size:17.5px;line-height:1.45;color:{BODY};margin-top:4px">{t}</p></div>' for h, t in LAW_GAIN) + '</div>')}
""", src="Kuwait&#39;s customs tariff; GCC Common Customs Law (Law 10/2003) and its rules of implementation; GCC Economic Agreement (2001); GAFTA rules of origin; WTO Customs Valuation Agreement; PAFN Resolution 6/2023; PAI&#39;s KUCAS guidelines; Law 20/2014; KGAC&#39;s circulars; WTO Trade Facilitation Agreement (2014) Art. 1; the rules core and the library of the Sila platform.")

VALUE_GAIN = [("What is at stake", "About KD 240m of customs revenue a year is assessed on declared values, and KD 2.6bn of imports a year enter duty free on certificates of origin."),
              ("Found before assessment", "Each flag reaches the post before the goods arrive, with the duty at stake, while the declaration can still be questioned."),
              ("Customs decides", "The invoice price stays the basis of the customs value (WTO Valuation Agreement). A flag shows the officer where to look; traders never see the reference prices.")]
VALUE3 = [("Screened before the goods land",
           "Every file is checked while the goods are on their way, and each post sees its riskiest imports first, with the reason."),
          ("More duty collected",
           "Values set too low and duty-free claims the papers don&#39;t back are flagged with the duty at stake, while the declaration can still be questioned."),
          ("Declarations right the first time",
           "Codes, values, origin and quantities are checked against the source documents before filing: fewer amendments, refunds and disputes.")]


def flag_example():
    """an example of a value flag, drawn as the officer's file shows it: the duty declared, the duty at the usual price"""
    bar = lambda label, kd, w, color: (f'<div style="margin-top:14px"><div class="row" style="justify-content:space-between;font-size:17px;color:{BODY}">'
                                       f'<span>{label}</span><span style="font-weight:600;color:{NAVY}">{kd}</span></div>'
                                       f'<div style="height:12px;border-radius:6px;background:{LINE};margin-top:6px"><div style="height:12px;border-radius:6px;width:{w}%;background:{color}"></div></div></div>')
    chip = lambda t: f'<span style="font-size:15.5px;color:{NAVY};border:1px solid {CARD_LINE};border-radius:8px;padding:6px 12px;background:#fff">{t}</span>'
    return (f'<p style="font-size:16px;color:{MUTED};margin-bottom:10px">An example: one file on the officer&#39;s desk</p>'
            f'<div class="card" style="padding:28px 30px">'
            f'<div style="font-size:15px;color:{MUTED};font-family:ui-monospace,monospace">SF-26-0412</div>'
            f'<div style="font-size:22px;font-weight:600;color:{NAVY};margin-top:2px">LED lighting · China → Shuwaikh Port</div>'
            f'<div style="font-size:16px;color:{MUTED};margin-top:2px">Arrives in 9 days</div>'
            f'<div class="row" style="justify-content:space-between;align-items:center;margin-top:18px;padding:14px 16px;border-radius:12px;background:{BAD_SOFT}">'
            f'<span style="font-size:18px;font-weight:600;color:{BAD}">Well below Kuwait&#39;s import price</span>'
            f'<span style="font-size:18px;font-weight:600;color:{BAD}">KD 1,240 at stake</span></div>'
            f'<p style="font-size:17.5px;line-height:1.45;color:{BODY};margin-top:14px">The invoice prices these goods well below what Kuwait pays for the same product.</p>'
            + bar("Duty on the declared value", "KD 890", 42, MUTED) + bar("Duty at Kuwait&#39;s import price", "KD 2,130", 100, BAD)
            + f'<div class="row" style="gap:10px;margin-top:20px;flex-wrap:wrap">{chip("Review before arrival")}{chip("Ask the importer")}{chip("The officer decides")}</div>'
            f'</div>')


slide(f"""
{title("Screened before arrival: more duty, declarations right the first time")}
{at(120, 200, 820, "".join(f'<div class="card" style="padding:22px 30px;margin-bottom:{0 if k == 2 else 14}px"><div class="h3" style="font-size:24px">{h}</div>'
                          f'<p style="font-size:19px;line-height:1.45;color:{BODY};margin-top:8px">{t}</p></div>' for k, (h, t) in enumerate(VALUE3)))}
{at(1000, 176, 800, flag_example())}
{at(120, 708, 1680, f'<div class="card dark" style="padding:28px 38px;display:grid;grid-template-columns:repeat(3,1fr);gap:44px">' + "".join(
    f'<div><div style="font-size:22px;font-weight:600;color:#fff">{h}</div><p style="font-size:18px;line-height:1.45;color:{PALE};margin-top:6px">{t}</p></div>' for h, t in VALUE_GAIN) + '</div>')}
""", src="Customs revenue: Ministry of Finance via Times Kuwait (3 Apr 2024); UN Comtrade, Kuwait&#39;s imports (CIF) by product and partner; GCC Common Customs Law (Law 10/2003) Art. 15, 25–27, 85 and 88; WTO Customs Valuation Agreement. The file shown is an example.")

CHAIN = [("Sent", "By its issuer"), ("Fingerprinted", "On arrival"), ("Signed", "Every binding act"),
         ("Chained", "Events in order"), ("Sealed", "In batches, for a public chain"), ("Verified", "By anyone, by number or file")]
PROOF = [("In a customs audit", "Years later, the file as it was: who sent each document, when, and every version since."),
         ("In a dispute or in court", "Electronic records carry the effect of writing and are kept as evidence under Law 20/2014 (Art. 3, 14); the record shows who signed what, and when."),
         ("Against forgery", "A paper that differs from what its issuer sent shows it at once; nobody, Sila included, can change a record unseen.")]


def chain_row(y=214, h=180):
    w, gap, x0 = 252, 33, 120
    arrows = svg(ARROW_DEFS + "".join(f'<line x1="{x0 + i * (w + gap) + w + 3}" y1="{y + h // 2}" x2="{x0 + (i + 1) * (w + gap) - 5}" y2="{y + h // 2}" stroke="{SEA}" stroke-width="2" marker-end="url(#ahs)"/>' for i in range(5)))
    cards = "".join(at(x0 + i * (w + gap), y, w, f'<div class="card" style="padding:24px 20px;height:{h}px;text-align:center;display:flex;flex-direction:column;align-items:center;justify-content:center">'
                                                  f'<div style="font-size:25px;font-weight:600">{a}</div><p class="small" style="margin-top:8px;font-size:19px">{b_}</p></div>')
                    for i, (a, b_) in enumerate(CHAIN))
    return arrows + cards


slide(f"""
{title("Every document and act on Sila can be proven, years later")}
{chain_row()}
<div style="position:absolute;left:120px;top:454px;width:1680px;display:grid;grid-template-columns:repeat(3,1fr);gap:28px">
{"".join(f'<div class="card" style="padding:34px 36px;height:250px"><div class="h3" style="font-size:25px">{h}</div>'
         f'<p style="font-size:21px;line-height:1.5;color:{BODY};margin-top:14px">{t}</p></div>' for h, t in PROOF)}
</div>
{band("", BOLD + "The evidence stands apart from Sila:</b> each batch of records is sealed with a fingerprint anyone can check against the record, without asking Sila.", y=750)}
""", src="The Sila platform as built: the evidence ledger, open verification, signatures; Law 20/2014 on electronic transactions Art. 3 and 14.")

FLOW = [("The parties send", "Each document comes from its source, into one file per shipment."),
        ("Sila checks; customs reviews", "Rules check each document; the post sees a shared file before arrival."),
        ("The broker files", "In the Kuwaiti customs system, from the checked declaration sheet, with Sila&#39;s check report attached."),
        ("Customs decides", "Risk, lane, duty and release, in its own system, as today.")]
FIT3 = [("In use from the first day", "Officers open Sila from their own computers; the Kuwaiti customs system is not changed."),
        ("The broker&#39;s role stays", "Licensed brokers file every declaration, from data already checked."),
        ("Connected when customs chooses", "Sila&#39;s data, on the WCO Data Model, can feed the Kuwaiti customs system&#39;s risk engine once customs and the system&#39;s operator agree.")]


def flow(y=236, h=200):
    gap, x0, w = 56, 120, 1680
    bw = (w - gap * (len(FLOW) - 1)) / len(FLOW)
    out = []
    for i, (head, line) in enumerate(FLOW):
        bx = x0 + i * (bw + gap)
        out.append(at(round(bx), y, round(bw), f'<div class="card{" dark" if i == 3 else ""}" style="height:{h}px;padding:26px 28px;display:flex;flex-direction:column">'
                                               f'<div style="font-size:22px;font-weight:600;color:{"#fff" if i == 3 else NAVY}">{head}</div>'
                                               f'<p style="font-size:17.5px;line-height:1.45;margin-top:6px;color:{PALE if i == 3 else BODY}">{line}</p></div>'))
        if i < len(FLOW) - 1:
            out.append(at(round(bx + bw + 14), y + h // 2 - 14, 28, ic("arrow-right", 28, SEA, 2.2)))
    # under the flow: what Sila holds, and what stays in the customs system
    mid = x0 + 2 * (bw + gap) - gap / 2
    out.append(at(x0, y + h + 18, round(mid - x0 - gap / 2), f'<div style="height:6px;border-radius:3px;background:{SEA}"></div><p style="font-size:17px;font-weight:600;color:{SEA};margin-top:10px">On Sila</p>'))
    out.append(at(round(mid + gap / 2), y + h + 18, round(x0 + w - mid - gap / 2), f'<div style="height:6px;border-radius:3px;background:{NAVY}"></div><p style="font-size:17px;font-weight:600;color:{NAVY};margin-top:10px">In the Kuwaiti customs system, as today</p>'))
    out.append(at(x0, y + h + 96, w, band("", BOLD + "What changes for customs:</b> each file is known, checked and ranked before arrival. What doesn&#39;t: how customs decides, and where.")))
    return "".join(out)


slide(f"""
{title("Beside the Kuwaiti customs system; every decision stays in it")}
{flow()}
<div style="position:absolute;left:120px;top:684px;width:1680px;display:grid;grid-template-columns:repeat(3,1fr);gap:30px">
{"".join(card("", h, t, 200) for h, t in FIT3)}
</div>
""", src="Cabinet Resolution 73/2015 (the single window); KGAC&#39;s import procedure; WCO Data Model; the Sila platform as built.")

# ================================================================================================= the approving authorities
divider("For the approving authorities", "Each authority sees its own shipments before arrival, checked against its own regulation",
        ["The plan, set while the goods are in transit", "The certificates Kuwait recognises, checked", "Every authority the tariff names",
         "Decisions stay in each authority&#39;s system"])

pairs("Authorities plan inspection and tests while goods are in transit", [
    (("On filing, after arrival", "An authority first sees a shipment when its declaration reaches it, with the goods already arrived."),
     ("From the first documents", "Its own shipments, picked out by their tariff lines as the documents come in, before arrival, by sea, air and land.")),
    (("Inspection arranged after arrival", "Booked once the declaration reaches the authority; the goods wait for the inspector, then the lab, while storage runs and food loses shelf life."),
     ("Inspection ready before arrival", "What to inspect and sample, under which article, is known before the goods land; the authority books its inspector and lab ahead, so the goods wait only for the test.")),
    (("Missing certificates found on arrival", "A certificate missing or expired is found with the goods in, then fetched from abroad; food can be seized for it (PAFN Resolution 6/2023 Art. 54)."),
     ("Certificates checked in the file", "Each certificate the regulation asks for is checked against the goods and its validity on arrival; what is missing is asked from origin before loading.")),
    (("Measures found late", "A product suspended, or under a sampling order, shows only when its declaration reaches the authority."),
     ("Measures before arrival", "A PAFN suspension or sampling order (Art. 57–58) shows on every consignment it covers, from the day its file opens.")),
    (("Past refusals in past files", "A supplier&#39;s refusals sit in other importers&#39; files and other posts&#39; records; linking its next consignment to them falls to the officer."),
     ("A supplier&#39;s record follows it", "Refusals the authority records stay on the supplier&#39;s record; after repeated ones its next consignments arrive marked high risk, whoever imports them (Art. 6)."))],
    BOLD + "Each authority decides in its own system,</b> as today: Sila brings it each shipment, checked against its regulation, before the goods arrive.",
    "Cabinet Resolution 73/2015 (the single window); PAFN Resolution 6/2023 (risk Art. 6, documents Art. 15–27, samples Art. 34–37, seizure Art. 54, measures Art. 57–58); PAI: KUCAS guidelines; the agency desks as built.",
    SEA, SEA_SOFT, rh=110)

PLAN5 = [("The plan the regulation sets", "Released on documents, inspected, or sampled for the lab: the first rule that applies sets it and cites its article. The inspector records the plan the authority&#39;s own system set."),
         ("The reason, on each file", "A measure in force, a first import, high-risk food, a supplier&#39;s past refusals: each named, with its article."),
         ("What the lab tests for", "For each kind of goods, the tests the regulation calls for and the Gulf standard that sets each limit; for appliances, electrical safety and electromagnetic compatibility."),
         ("Grounds to hold, shown early", "Documents that are grounds to hold the consignment (Art. 54) show while the supplier can still put them right."),
         ("Inspection and sampling booked ahead", "The day and place are set before arrival, at the port or the importer&#39;s warehouse, and the importer and broker see them.")]


def plan_shots(scale=0.58):
    """PAFN's view of one file: the plan with its reason, then what the lab tests for, at one scale"""
    img = lambda name, w, h: (f'<img src="{IMG}/{name.replace(".jpg", "-ar.jpg") if AR else name}" style="display:block;width:{round(w * scale)}px;'
                              f'height:{round(h * scale)}px;border-radius:14px;border:1px solid {CARD_LINE}" alt="">')
    why, tests = ((1436, 398), (1436, 409)) if AR else ((1436, 450), (1436, 654))
    return (img("screen-agency-why.jpg", *why) + '<div style="height:20px"></div>' + img("screen-agency-tests.jpg", *tests)
            + f'<p style="font-size:17px;line-height:1.4;color:{MUTED};margin-top:14px">The food authority&#39;s view of a spice shipment under a sampling order</p>')


slide(f"""
{title("Each consignment&#39;s inspection and tests, known before it lands")}
{place(120, 200, 834, plan_shots())}
{place(1010, 200, 790, "".join(f'<div style="margin-bottom:{0 if k == len(PLAN5) - 1 else 34}px">{item("", h, t, size=50, hs=23, ls=18.5)}</div>' for k, (h, t) in enumerate(PLAN5)))}
""", src="PAFN Resolution 6/2023 (risk Art. 1, 6; inspection and samples Art. 29–35, 49; grounds to hold Art. 54; measures Art. 57–58); GSO 193, 382, 1016; PAI: KUCAS guidelines; IEC 60335; the agency desks of the Sila platform, on its sample files (19 Oct 2026).")

PROOF4 = [("The right proof for the goods", "Each tariff line is matched to the proof its authority&#39;s regulation accepts in place of new tests: a certificate, a mark, an accredited laboratory&#39;s report, an inspection report."),
          ("Read and confirmed", "Each certificate is read from the upload into fields its sender confirms; nothing is judged by AI."),
          ("Covers these goods, valid on arrival", "The certificate is set against the goods and batches on the file, and its expiry against the arrival date, not the upload."),
          ("What is missing, shown", "The authority sees what proof is on file and what is not, with the article behind it, and decides where to test.")]


def proof_cards(y=196):
    return at(120, y, 1680, '<div style="display:grid;grid-template-columns:1fr 1fr;gap:28px">' + "".join(
        f'<div class="card" style="padding:32px 36px;height:206px"><div class="h3" style="font-size:24px">{h}</div>'
        f'<p style="font-size:20px;line-height:1.5;color:{BODY};margin-top:12px">{t}</p></div>' for h, t in PROOF4) + '</div>')


slide(f"""
{title("The proof each authority accepts, checked before arrival")}
{proof_cards()}
{band("", BOLD + "Written from each authority&#39;s own regulation:</b> today PAFN&#39;s Resolution 6/2023 for food, and PAI&#39;s conformity scheme (KUCAS) and the Gulf low-voltage regulation for industrial goods; each other authority&#39;s rules are written in as it joins.", y=680)}
{band("", BOLD + "Fewer repeat tests:</b> proof Kuwait already accepts is checked before arrival, so testing goes where the proof leaves a gap; the authority decides.", y=790, color=OK, bg=OK_SOFT)}
""", src="PAFN Resolution 6/2023 Art. 18–26, 34–35; PAI: KUCAS guidelines and data sheet (rev. 8.2, 2022); GSO technical regulation BD-142004-01 and its customs guidance; the conformity rules of the Sila platform.")

BODIES16 = [("Ministry of Commerce and Industry", "MOCI"), ("Public Authority for Food and Nutrition", "PAFN"),
            ("Public Authority for Agriculture Affairs and Fish Resources", "PAAF"), ("Ministry of Health", "MOH"),
            ("Public Authority for Industry", "PAI"), ("Ministry of Information", ""), ("Ministry of Interior", ""),
            ("Central Bank of Kuwait", "CBK"), ("Ministry of Communications", ""), ("Ministry of Defence", ""),
            ("Directorate General of Civil Aviation", "DGCA"), ("Kuwait Fire Force", "KFF"), ("Kuwait Petroleum Corporation", "KPC"),
            ("National Council for Culture, Arts and Letters", "NCCAL"), ("Communication and Information Technology Regulatory Authority", "CITRA"),
            ("Environment Public Authority", "EPA")]
DESKS = {"PAFN", "PAI"}
JOIN = [("Its own shipments, early", "Every file whose goods need its approval, from the tariff line, before arrival."),
        ("Documents checked to its rules", "Once it joins, its regulation is written into fixed rules, each citing its article."),
        ("A desk for its officers", "Free for the authority, its officers and branches, with no change to its own system."),
        ("Its decisions in its own system", "Inspection, tests and release stay where the authority decides them today.")]


def body_rows():
    rows = []
    for name, abbr in BODIES16:
        live = abbr in DESKS
        rows.append(f'<div style="height:60px;border-radius:12px;padding:0 20px;display:flex;align-items:center;gap:14px;'
                    f'{f"background:{NAVY};color:#fff" if live else f"background:#fff;border:1px solid {CARD_LINE};color:{NAVY}"}">'
                    f'<span style="font-size:17px;font-weight:{600 if live else 500};line-height:1.25">{name}</span></div>')
    return (f'<div style="display:grid;grid-template-columns:1fr 1fr;grid-auto-flow:column;grid-template-rows:repeat(8,60px);gap:12px 16px">{"".join(rows)}</div>'
            f'<div style="display:flex;gap:36px;margin-top:22px;font-size:17px;color:{BODY}">'
            f'<div class="row" style="align-items:center;gap:10px"><span style="width:18px;height:18px;border-radius:5px;background:{NAVY}"></span>A desk of its own today</div>'
            f'<div class="row" style="align-items:center;gap:10px"><span style="width:18px;height:18px;border-radius:5px;background:#fff;border:1px solid {CARD_LINE}"></span>Named on every file whose goods it approves</div></div>')


def join_card():
    rows = []
    for k, (h, t) in enumerate(JOIN):
        last = k == len(JOIN) - 1
        rows.append(f'<div style="padding-bottom:{0 if last else 34}px"><div style="font-size:21px;font-weight:600;color:#fff;line-height:1.3">{h}</div>'
                    f'<p style="font-size:17.5px;line-height:1.45;color:{PALE};margin-top:5px">{t}</p></div>')
    return (f'<div class="card dark" style="padding:32px 34px;height:620px;display:flex;flex-direction:column">'
            f'<div style="font-size:23px;font-weight:600;color:#fff">What each authority gets</div><div style="margin-top:28px;flex:1">{"".join(rows)}</div></div>')


slide(f"""
{title("Every authority the tariff names can work its imports early")}
{at(120, 206, 1060, body_rows())}
{at(1240, 206, 560, join_card())}
{band("", BOLD + "Less chasing, fewer goods held:</b> documents arrive checked, inspections are planned instead of improvised, and problems are found before the goods arrive.", y=870)}
""", src="Kuwait&#39;s customs tariff (the approving bodies by number); Cabinet Resolution 73/2015 (KGAC&#39;s single window connects 18 agencies: its WTO notification, June 2025); the agency desks of the Sila platform.")

# ================================================================================================= government grade
GRADE = [("Decisions stay with their owner", "Sila never grants what customs or an authority decides; every decision is taken in its own system."),
         ("Fixed rules, not AI judgement", "Every check is a fixed rule citing its article. AI only reads uploads into fields, and the sender confirms what it read."),
         ("Each sees only what it needs", "Customs and each authority see the documents they use; every party only what its role needs."),
         ("Every access logged", "Each officer&#39;s opening of a file is logged, and the trader sees when customs opened it."),
         ("Signed and fingerprinted", "Binding acts are signed; every record is fingerprinted, chained and kept as evidence under Law 20/2014."),
         ("The same rules at every post", "No post signs or switches a rule; a change in the law reaches every post at once."),
         ("Open standards, no lock-in", "The WCO Data Model, the Harmonized System and UN/LOCODE; each file downloads in full."),
         ("Government data held in Kuwait", "Government data will be held only in Kuwait, with a CITRA-licensed provider; today&#39;s test deployment holds no government data.")]

slide(f"""
{title("Government-grade: lawful, secure and auditable")}
<div style="position:absolute;left:120px;top:206px;width:1680px;display:grid;grid-template-columns:1fr 1fr;column-gap:80px;row-gap:40px">
{"".join(item("", h, t, size=58, hs=24, ls=20) for h, t in GRADE)}
</div>
{band("", BOLD + "Built to Kuwait&#39;s own rules:</b> Law 20/2014 on electronic transactions; CITRA&#39;s cloud framework (Resolution 112), licensed or permitted providers for government data; NCSC Decision 1/2025, data classified and kept in Kuwait unless NCSC approves; NCSC Decision 2/2026, the national cybersecurity controls.", y=800)}
""", src="The Sila platform as built: authorisation per action, the access log, signatures and the evidence ledger, the regulation watch, the WCO dataset; Sila&#39;s AI scope; Law 20/2014; CITRA Resolution 112 (cloud computing framework); NCSC Decisions 1/2025 and 2/2026.")

# ================================================================================================= how to start
STEPS3 = [("One post", "Its imports arrive checked and ranked; the post measures release time and duty found against the months before."),
          ("Every post and authority", "Each joins on the same terms, free, as the first post&#39;s results come in; the authorities plan inspections before arrival."),
          ("Every import, before arrival", "Customs may then extend pre-arrival filing to sea and air, as Instruction 24/2026 opened it for land.")]
MEASURE = ["Days from arrival to release", "Duty at stake found before arrival", "Documents found wrong after arrival", "Questions per declaration"]


def steps_strip(y=200, h=220, gap=44):
    bw = (1680 - gap * (len(STEPS3) - 1)) / len(STEPS3)
    out = []
    for i, (head, line) in enumerate(STEPS3):
        bx = 120 + i * (bw + gap)
        out.append(at(round(bx), y, round(bw), f'<div class="card{" dark" if i == 2 else ""}" style="height:{h}px;padding:30px 32px;display:flex;flex-direction:column">'
                                               f'<div style="font-size:24px;font-weight:600;color:{"#fff" if i == 2 else NAVY}">{head}</div>'
                                               f'<p style="font-size:19px;line-height:1.5;color:{PALE if i == 2 else BODY};margin-top:8px">{line}</p></div>'))
        if i < len(STEPS3) - 1:
            out.append(at(round(bx + bw + 8), y + h // 2 - 14, 28, ic("arrow-right", 28, SEA, 2.2)))
    return "".join(out)


slide(f"""
{title("What Kuwait gains at each step, measured from the first post")}
{steps_strip()}
{at(120, 476, 820, f'<div class="card" style="padding:32px 36px;height:330px"><div class="h3" style="font-size:24px">What each post measures</div>'
    + "".join(f'<p style="font-size:21px;line-height:1.4;color:{NAVY};margin-top:18px">{t}</p>' for t in MEASURE) + '</div>')}
{at(980, 476, 820, f'<div class="card dark" style="padding:32px 36px;height:330px;display:flex;flex-direction:column;justify-content:space-between">'
    + "".join(f'<p style="font-size:22px;font-weight:600;line-height:1.35;color:#fff">{t}</p>' for t in [
        "Free for every government entity, its branches and posts", "The Kuwaiti customs system and each authority&#39;s own system unchanged",
        "Every decision stays with customs and the authorities", "Any post or authority joins on the same terms"])
    + '</div>')}
{band("", BOLD + "Egypt phased it by mode:</b> advance cargo information started with sea freight, compulsory from October 2021 after a trial period; air followed later, with a trial of its own.", y=846)}
""", src="The Sila platform as built: posts, officers and heads; pre-arrival sharing on by default; the integrity brief; KGAC Instruction 24/2026; Egypt: Customs Law 207/2020 and CargoX (advance cargo information).")

# ================================================================================================= close
slide(place(120, 300, 900, '<div style="font-size:96px;font-weight:600;line-height:1">Sila</div>'
                           f'<p style="margin-top:28px;font-size:36px;line-height:1.3;font-weight:500;color:{NAVY}">Kuwait&#39;s trade and customs ecosystem on one platform</p>'
                           f'<p style="margin-top:44px;font-size:26px;line-height:1.5;color:{INK}">sila.team.kw@gmail.com</p>'), hero="hero-emblem-brand-right.jpg")


if __name__ == "__main__":
    doc = P.html(SLIDES, "Sila for government")
    if AR:
        import gov_ar
        doc = P.arabic(doc, gov_ar, "Sila for government")
    with open(os.path.join(P.HERE, "gov-ar.html" if AR else "gov.html"), "w", encoding="utf-8") as f:
        f.write(doc)
    print("slides", len(SLIDES))
