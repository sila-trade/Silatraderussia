"""Sila for customs brokers: what a brokerage gains from Sila, on the platform's own screens.

A deck for customs brokerages, laid out as the deck for government (build_gov.py): each slide's benefit to the broker in
its title, one visual, one value per line. It claims only what the platform does as it runs (web/src/lib/sila): documents
come from their issuers, signed and fingerprinted, and reach the broker through its client (by hand, or automatically
as they come in, on the client's consent on the file); fixed rules check each one and send what is wrong back to its
sender; the brokerage's staff prepare the declaration sheet, a broker on its team approves it (signed), and the
brokerage files it in the customs system itself with Sila's filing package (Sila isn't connected to that system);
customs and the agencies decide in their own systems. The customs system is never named, no law is cited, no figure is
claimed. No prices, no market strategy, no decorative icons.

The screens are the live product on a local server (the snapshot of the code at the commit in SNAPSHOT), its data made
through its own screens with the A–Z scenario's cast: assets/img/broker-*.jpg, taken at 1440 px wide and twice the
pixels, in English on Kuwait time.

    python3 build_broker.py && NODE_PATH=$(npm root -g) DECK=broker node render.js --previews

In Arabic (broker_ar.py has every text; the screens are the same ones taken in Arabic, assets/img/broker-*-ar.jpg):

    DECK_LANG=ar python3 build_broker.py && NODE_PATH=$(npm root -g) DECK=broker-ar node render.js --previews
"""
import os

from PIL import Image

import build_plan as P
from build_plan import (AR, NAVY, INK, BODY, MUTED, SEA, SEA_SOFT, LINE, OK, BAD, PALE, CARD_LINE, IMG, at, ic, title, mix)

SLIDES = []
BOLD = '<b style="font-weight:600">'
SNAPSHOT = "3dca3f3"
SCREENS = "The Sila platform as it runs, with sample companies and files."


def slide(body, src="", hero=None):
    SLIDES.append((body, src, hero))


def item(head, line, hs=22, ls=18.5):
    """a short head and one line under it"""
    return (f'<div><div style="font-size:{hs}px;font-weight:600;line-height:1.3;color:{NAVY}">{head}</div>'
            f'<p style="font-size:{ls}px;line-height:1.45;color:{BODY};margin-top:4px">{line}</p></div>')


def points(x, y, w, rows, gap=30, hs=22, ls=18.5):
    """a column of heads, each with one line"""
    return at(x, y, w, "".join(f'<div style="margin-bottom:{0 if k == len(rows) - 1 else gap}px">{item(h, t, hs, ls)}</div>'
                               for k, (h, t) in enumerate(rows)))


def grid(x, y, w, rows, cols=2, gap=(26, 44), hs=21, ls=18):
    return (f'<div style="position:absolute;left:{x}px;top:{y}px;width:{w}px;display:grid;grid-template-columns:repeat({cols},1fr);'
            f'row-gap:{gap[0]}px;column-gap:{gap[1]}px">' + "".join(item(h, t, hs, ls) for h, t in rows) + '</div>')


def band(text, y, x=120, w=1680, color=SEA, bg=SEA_SOFT, size=20):
    return at(x, y, w, f'<div style="min-height:70px;border-radius:14px;background:{bg};border:1px solid {mix(color, .22, bg)};display:flex;'
                       f'align-items:center;padding:16px 26px"><span style="font-size:{size}px;line-height:1.45;color:{NAVY}">{text}</span></div>')


def screen(name):
    """a screen's picture: in Arabic, the same screen taken in Arabic"""
    return f"{name}-ar" if AR else name


def shot(name, x, y, w, caption="", h=None, top=0):
    """a screen of the platform at its own proportions (or cut to h, from `top` px of the picture down)"""
    name = screen(name)
    iw, ih = Image.open(os.path.join(P.HERE, IMG, name + ".jpg")).size
    full = round(w * ih / iw)
    box = (f'<div style="width:{w}px;height:{h or full}px;overflow:hidden;border-radius:14px;border:1px solid {CARD_LINE};background:#fff">'
           f'<img src="{IMG}/{name}.jpg" style="display:block;width:{w}px;height:{full}px;margin-top:-{round(top * w / iw)}px" alt=""></div>')
    cap = f'<p style="font-size:17px;line-height:1.4;color:{MUTED};margin-top:12px">{caption}</p>' if caption else ""
    return at(x, y, w, box + cap)


def place(x, y, w, inner):
    """a block that stays where the picture leaves room, in Arabic too (the picture isn't mirrored)"""
    return at(1920 - x - w if AR else x, y, w, inner)


def tall(name, w):
    """the height a screen takes at width w"""
    iw, ih = Image.open(os.path.join(P.HERE, IMG, screen(name) + ".jpg")).size
    return round(w * ih / iw)


def arrow(x, y, size=28):
    return at(x, y, size, ic("arrow-right", size, SEA, 2.2))


def down(size=26, m=10):
    return (f'<svg width="{size}" height="{size + 6}" viewBox="0 0 28 34" style="display:block;margin:{m}px auto"><path d="M14 2 V30 M5 21 L14 30 L23 21" '
            f'fill="none" stroke="{SEA}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>')


def chip(name, dark=False, h=58, fs=18):
    return (f'<div style="height:{h}px;border-radius:12px;padding:0 16px;display:flex;align-items:center;justify-content:center;text-align:center;'
            f'{f"background:{NAVY};" if dark else f"background:#fff;border:1px solid {CARD_LINE};"}">'
            f'<span style="font-size:{fs}px;font-weight:600;line-height:1.25;color:{"#fff" if dark else NAVY}">{name}</span></div>')


def strip(steps, y, h, x0=120, w=1680, gap=50, dark_last=True, hs=22, ls=17.5):
    """cards in a row joined by arrows: a job with an order"""
    bw = (w - gap * (len(steps) - 1)) / len(steps)
    out = []
    for i, (head, line) in enumerate(steps):
        dark = dark_last and i == len(steps) - 1
        bx = x0 + i * (bw + gap)
        out.append(at(round(bx), y, round(bw), f'<div class="card{" dark" if dark else ""}" style="height:{h}px;padding:26px 24px;display:flex;flex-direction:column">'
                                               f'<div style="font-size:{hs}px;font-weight:600;line-height:1.3;color:{"#fff" if dark else NAVY}">{head}</div>'
                                               f'<p style="font-size:{ls}px;line-height:1.45;margin-top:8px;color:{PALE if dark else BODY}">{line}</p></div>'))
        if i < len(steps) - 1:
            out.append(arrow(round(bx + bw + (gap - 28) / 2), y + h // 2 - 14))
    return "".join(out), bw


def column(steps, dark_last=True, hs=21, ls=17.5):
    """cards one under another joined by arrows: a short job with an order, beside a screen"""
    out = []
    for i, (head, line) in enumerate(steps):
        dark = dark_last and i == len(steps) - 1
        out.append(f'<div class="card{" dark" if dark else ""}" style="padding:18px 24px">'
                   f'<div style="font-size:{hs}px;font-weight:600;line-height:1.3;color:{"#fff" if dark else NAVY}">{head}</div>'
                   f'<p style="font-size:{ls}px;line-height:1.45;margin-top:4px;color:{PALE if dark else BODY}">{line}</p></div>')
        if i < len(steps) - 1:
            out.append(down(22, 6))
    return "".join(out)


# ================================================================================================= 1 cover
COVER_TEXT = ('<div style="font-size:84px;font-weight:600;line-height:1.05">Sila for customs brokers</div>'
              f'<p style="margin-top:30px;font-size:36px;line-height:1.3;font-weight:500;color:{NAVY}">Every client file, checked before you declare</p>')
slide(place(120, 64, 1100, COVER_TEXT), hero="cover-film.jpg")

# ================================================================================================= 2 in one page
OVERVIEW = [("Sila is a trade and customs platform.",
             "Each shipment, by sea, air or land and from any origin, has one file, and every party to it sends its documents "
             "into that file, through Sila."),
            ("Each document is checked as it arrives.",
             "Fixed rules compare it with the other documents and Kuwait&#39;s tariff. What is wrong goes back to whoever sent it, "
             "while the goods are on their way."),
            ("Ready to clear on arrival.",
             "Documents are collected and checked while the goods are in transit and, with your client&#39;s consent, customs "
             "and the agencies review the file before arrival. Any inspection and the duty are known in advance, and you "
             "declare as soon as the goods arrive, in the customs system as you do today.")]


def flow_card():
    label = lambda t: f'<div style="font-size:19px;font-weight:600;color:{MUTED};margin-bottom:14px">{t}</div>'
    box = lambda head, line, dark=False: (f'<div class="card{" dark" if dark else ""}" style="padding:22px 28px;text-align:center">'
                                          f'<div style="font-size:25px;font-weight:600;{"color:#fff" if dark else ""}">{head}</div>'
                                          f'<p style="font-size:19px;line-height:1.45;color:{PALE if dark else BODY};margin-top:4px">{line}</p></div>')
    return (f'<div class="card" style="padding:34px 36px;background:{SEA_SOFT};border-color:{mix(SEA, .2, SEA_SOFT)}">'
            + label("Each document from whoever issues it")
            + f'<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:14px">{chip("Supplier", h=68, fs=20)}{chip("Forwarder", h=68, fs=20)}{chip("Shipping agent", h=68, fs=20)}</div>'
            # the client's bank stands beside the client: where the goods are paid through the banks (a credit or a
            # collection), the originals reach the client only through its bank, once it pays (UCP 600, URC 522); Sila shows
            # the broker the documents at the bank until it releases them
            + f'<div style="display:grid;grid-template-columns:230px 44px 1fr;align-items:center"><div></div><div></div>{down(30, 14)}</div>'
            + f'<div style="display:grid;grid-template-columns:230px 44px 1fr;align-items:stretch">'
              f'<div class="card" style="padding:18px 20px;text-align:center;display:flex;flex-direction:column;justify-content:center">'
              f'<div style="font-size:21px;font-weight:600">Its bank</div>'
              f'<p style="font-size:16.5px;line-height:1.4;color:{BODY};margin-top:4px">Releases the documents once paid, under a credit or a collection</p></div>'
              f'<div style="display:flex;align-items:center;justify-content:center">{ic("arrow-right", 26, SEA, 2.2)}</div>'
              + box("Your client", "Adds its own permits, and sends each document on to you, by hand or automatically") + '</div>'
            + down(30, 14)
            + box("Your office", "Your team prepares the declaration sheet; you approve it", dark=True)
            + down(30, 14)
            + f'<div style="display:grid;grid-template-columns:1fr 1fr;gap:14px">{chip("You file in the customs system", h=68, fs=20)}{chip("Customs decides", h=68, fs=20)}</div></div>')


slide(f"""
{title("Declare from documents checked before they reach you")}
{at(120, 286, 840, '<div class="txt">' + "".join(f'<p style="font-size:27px;line-height:1.5;margin-bottom:56px">{BOLD}{h}</b> {t}</p>' for h, t in OVERVIEW) + '</div>')}
{at(1040, 246, 760, flow_card())}
""")

# ================================================================================================= 3 what changes for you
# one promise in the title; the office's day today against the same day with Sila, row for row, one line each
TODAY = ["You chase the supplier, the forwarder and the shipping agent for documents, on WhatsApp and e-mail.",
         "You retype the declaration from scans and photos.",
         "Errors show up after you file, as questions from customs.",
         "Each client&#39;s papers and files sit across chats, inboxes and folders."]
WITH = ["Each party sends its own documents into the file. Sila asks them, and chases whoever is late.",
        "The declaration&#39;s values come ready to copy, from documents their senders confirmed.",
        "Each document is checked as it arrives. What is wrong goes back to whoever sent it, before you declare.",
        "Every client&#39;s files, papers and messages are on one desk, for your whole team."]


def before_after(y=190, row=118):
    def col(head, lines, dark):
        fg, sub = ("#fff", PALE) if dark else (NAVY, BODY)
        rows = "".join(f'<div style="height:{row}px;display:flex;align-items:center;{"" if k == 0 else f"border-top:1px solid {mix(PALE, .25, NAVY) if dark else LINE};"}">'
                       f'<p style="font-size:22px;line-height:1.4;color:{fg if dark else sub}">{t}</p></div>' for k, t in enumerate(lines))
        return (f'<div class="card{" dark" if dark else ""}" style="padding:26px 36px 8px">'
                f'<div style="font-size:24px;font-weight:600;color:{fg};padding-bottom:14px">{head}</div>{rows}</div>')
    return at(120, y, 1680, f'<div style="display:grid;grid-template-columns:1fr 1fr;gap:28px">{col("Today", TODAY, False)}{col("With Sila", WITH, True)}</div>')


slide(f"""
{title("Your office stops chasing, retyping and correcting")}
{before_after()}
{band(BOLD + "Free for brokers, for every client and every file.</b>", 832, size=22)}
""")

# ================================================================================================= 4 appointments
APPOINT = [("Appointed once, signed", "Your client signs your appointment in Sila once. It stands for every shipment it asks you to clear, until either of you ends it."),
           ("Each shipment in brief", "Before you answer: the route and dates, the terms, the goods by tariff line, the approvals and the documents."),
           ("Accept or decline", "A new client, and each shipment. If you decline, the client is told and chooses another broker.")]
SENT = [("Your office", "the documents you declare from"),
        ("Customs and the agencies", "the documents each reviews, before the goods arrive"),
        ("Whoever had a document", "its corrected version, your client&#39;s bank included")]


def consent_card(y):
    rows = "".join(f'<div style="display:grid;grid-template-columns:250px 1fr;gap:20px;margin-top:8px">'
                   f'<span style="font-size:18.5px;font-weight:600;line-height:1.4;color:{NAVY}">{h}</span>'
                   f'<span style="font-size:18.5px;line-height:1.4;color:{BODY}">{t}</span></div>' for h, t in SENT)
    return at(120, y, 1060, f'<div class="card" style="padding:20px 28px;background:{SEA_SOFT};border-color:{mix(SEA, .22, SEA_SOFT)}">'
                            f'<div style="font-size:21px;font-weight:600;line-height:1.3;color:{NAVY}">Each document goes where it is used, with nobody forwarding it</div>'
                            f'<p style="font-size:17px;line-height:1.45;color:{MUTED};margin-top:4px">With one consent on the file, your client&#39;s documents go on as they come in, each to the parties that use it.</p>{rows}</div>')


slide(f"""
{title("Clients appoint you in Sila, and their documents come to you")}
{shot("broker-requests", 120, 196, 1060)}
{grid(120, 196 + tall("broker-requests", 1060) + 30, 1060, APPOINT, cols=3, gap=(26, 40), hs=21, ls=18)}
{consent_card(772)}
{shot("broker-brief", 1240, 196, 560, "A client&#39;s shipment, in brief, before you answer")}
""", src=SCREENS)

# ================================================================================================= 5 the desk
DESK = [("Your next step on every file", "A client to answer, a declaration to prepare, approve or file, a question from customs: each opens where you act."),
        ("Every client at a glance", "Its open files, what each still needs and what is ready to declare, without opening one."),
        ("Arrivals and what is due", "Every client&#39;s arrivals by date, and each document still owed, soonest first."),
        ("New work from here", "Open a file for a client, or invite a new client by e-mail.")]
slide(f"""
{title("The desk shows what needs you across every client")}
{shot("broker-desk", 120, 196, 1060)}
{points(1240, 200, 560, DESK, gap=40)}
""", src=SCREENS)

# ================================================================================================= 6 a client's profile
CLIENT = [("Where every file stands, on one page", "Each open file, what each party still owes and by when, and any document being corrected: "
                                                     "the answer to your client&#39;s call, without opening a file."),
          ("Company papers, asked for once", "Its commercial registration, import licence, signature authentication and chamber membership, "
                                             "kept with their expiry dates and added to every new file. One about to expire shows in time to renew it.")]
slide(f"""
{title("Answer any client at a glance, and never ask for the same paper twice")}
{shot("broker-client", 120, 196, 900)}
{points(1090, 200, 710, CLIENT, gap=44, hs=24, ls=20)}
""", src=SCREENS)

# ================================================================================================= 7 signed and sealed
SEALED = [("Each party sends its own", "The supplier, the forwarder and the shipping agent each send their documents into the file, from a link if they have no account."),
          ("Signed and sealed", "Each document is signed by the person who sent it and sealed by its fingerprint: nobody can alter or adjust it between the parties."),
          ("A correction is a new version", "It comes from its sender again, and every version stays on the file."),
          ("Customs sees the same file before arrival", "With your client&#39;s consent, customs and the agencies read the signed documents while the goods travel, and ask you their questions on the file.")]
slide(f"""
{title("Every document arrives signed by its sender and sealed against change")}
{shot("broker-verify", 120, 196, 600, "A shipping agent&#39;s delivery order, checked by its fingerprint on Sila&#39;s verify page")}
{points(800, 200, 1000, SEALED, gap=32, hs=23, ls=19.5)}
{shot("broker-questions", 800, 676, 1000, "A question from customs about a client&#39;s invoice, on your desk")}
""", src=SCREENS)

# ================================================================================================= 8 checks
HOLD = ["A required document not in yet", "An invoice that doesn&#39;t add up", "A document already used on another file",
        "A consignee who isn&#39;t the import licence&#39;s holder", "A code not in Kuwait&#39;s tariff, or goods it prohibits", "A certificate out of date on arrival"]
FLAG = ["Weights a kilogram or more apart, or packages that differ", "An invoice that differs from the exporter&#39;s export declaration",
        "An origin the documents don&#39;t agree on", "Goods that differ from what the file declares", "A value Sila read that its sender hasn&#39;t confirmed"]


def rule_list(head, sub, rows, color):
    return (f'<div class="card" style="padding:24px 32px"><div class="h3" style="font-size:22px">{head}</div>'
            f'<p style="font-size:17px;line-height:1.45;color:{MUTED};margin-top:4px">{sub}</p>'
            + "".join(f'<div class="row" style="margin-top:10px;gap:12px;align-items:flex-start"><span style="width:8px;height:8px;border-radius:50%;background:{color};flex:none;margin-top:9px"></span>'
                      f'<p style="font-size:18px;line-height:1.4;color:{BODY}">{t}</p></div>' for t in rows) + '</div>')


# the English screen is cut below its header (its progress bar); the Arabic one is taken already cut
CORRECTED_CUT = {} if AR else dict(h=tall("broker-corrected", 600) - round(148 * 600 / 1488), top=148)
slide(f"""
{title("Errors are caught before you declare, and put right by whoever sent them")}
{shot("broker-checks", 120, 196, 600, "The checks on a file, each with the documents it compared")}
{shot("broker-corrected", 120, 196 + tall("broker-checks", 600) + 76, 600, "A document its sender is correcting: nothing for you to do", **CORRECTED_CUT)}
{at(780, 196, 1020, rule_list("Holds your approval until put right", "Sent back to its sender with the reason; you approve once the corrected one is in.", HOLD, BAD))}
{at(780, 556, 1020, rule_list("Flagged for you to weigh", "Your call: approving past a flag is recorded on the file.", FLAG, SEA))}
{band("You don&#39;t chase the correction, and customs doesn&#39;t find the error after you file.", 902, x=780, w=1020)}
""", src=SCREENS)

# ================================================================================================= 9 Autofill
AUTO = [("The sender uploads its document", "The supplier, the forwarder or the shipping agent, on its request in Sila."),
        ("Autofill reads it into the form", "Each field Sila filled is tinted; a value read with low confidence is marked."),
        ("The sender checks and signs", "Against the document beside the form: it corrects what is wrong, and only it confirms a marked value."),
        ("You get the data", "On your declaration sheet as its sender confirmed it, with nothing to retype.")]
slide(f"""
{title("Documents reach you as data their senders confirmed, not scans to retype")}
{shot("broker-autofill", 120, 196, 740, "A supplier&#39;s commercial invoice, read by Autofill, before the supplier signs it")}
{at(940, 196, 860, column(AUTO))}
{band(BOLD + "Fixed rules, not AI judgement.</b> Sila&#39;s reading only fills the sender&#39;s form; every check is a fixed rule that gives the same answer every time.", 844, x=940, w=860, size=19)}
""", src=SCREENS)

# ================================================================================================= 10 the sheet and the filing package
SHEET = [("Every value ready to copy", "Grouped as on the customs declaration, each with a copy button: you key the customs system from the sheet, not from scans."),
         ("Each value names its document", "The checked document it came from is beside it, so a question from customs is answered from the file."),
         ("One filing package to attach", "The check report, the declaration values and the signed documents in one PDF, which customs can verify on Sila; or each document on its own."),
         ("Your client sees it filed", "Record the temporary declaration number, and your client and your team see it on the file.")]
slide(f"""
{title("File without retyping: every value ready to copy, one package to attach")}
{shot("broker-sheet", 120, 196, 880)}
{points(1070, 200, 730, SHEET, gap=40)}
{band("Sila isn&#39;t connected to the customs system: you file there, as today, and customs decides there.", 890, x=1070, w=730, size=19)}
""", src=SCREENS)

# ================================================================================================= 11 codes, value, duty, agencies
GOODS = [("Codes checked before you declare", "Each line&#39;s 12-digit code against Kuwait&#39;s tariff, with its description, its rate and the agencies it names. "
                                              "A code not in the tariff, or goods it prohibits, is caught before you file."),
         ("Your client&#39;s duty, before the goods land", "The customs value and the estimated duty, at the Central Bank of Kuwait&#39;s rates, so your client "
                                                           "knows what to pay. The customs system makes the final calculation."),
         ("Agencies ready well before arrival", "Each agency reads the documents while the goods travel and knows what to test, and how, well in "
                                                "advance. Any inspection or sampling is set with its day, so arrival runs smoothly: you and your client "
                                                "know what happens, and when.")]
slide(f"""
{title("Know the codes, the duty and the agencies&#39; plans before the goods land")}
{shot("broker-goods", 120, 196, 1060)}
{shot("broker-agency", 120, 196 + tall("broker-goods", 1060) + 30, 532)}
{points(1240, 200, 560, GOODS, gap=44, hs=23, ls=19.5)}
""", src=SCREENS)

# ================================================================================================= 12 the library
LIBRARY = [("The tariff, line by line", "Each code&#39;s duty, prohibitions, the approvals it needs and any trade measure in force, in Arabic and English."),
           ("What each agency requires", "The certificates and tests each body asks of the goods, with the law and the article behind it."),
           ("Customs circulars, by subject", "Every circular in force, found by its subject."),
           ("Kept current", "Sila follows the regulators&#39; published sources, and the checks on your files change with them.")]
slide(f"""
{title("Kuwait&#39;s import rules in one place: advise clients before they ship")}
{shot("broker-library", 120, 196, 1000)}
{points(1180, 200, 620, LIBRARY, gap=40, hs=23, ls=19.5)}
{band(BOLD + "Before your client buys:</b> the approvals to get and the rate of duty, from the same rules customs and the agencies read.", 890, size=19)}
""", src=SCREENS)

# ================================================================================================= 13 your team and every file
TEAM = [("Your staff prepare", "Anyone in your office prepares the declaration sheet from the checked documents; you are told when one waits for your approval."),
        ("Only a broker approves", "A declaration is approved only by a broker on your team, with their signature; your staff can&#39;t. The signature stays on the file."),
        ("Each person&#39;s work, on record", "Every step on every file, with who took it and when: what each person prepared and approved."),
        ("Any file, found at once", "Search by file, invoice, bill of lading, goods or company; declared files stay under Archive."),
        ("Your office software", "API keys that read your files, or act, as the person who made them. A key never signs.")]
slide(f"""
{title("Declarations prepared by your staff, approved by your brokers")}
{shot("broker-files", 120, 196, 860)}
{shot("broker-team", 120, 196 + tall("broker-files", 860) + 24, 860)}
{points(1060, 200, 740, TEAM, gap=34)}
""", src=SCREENS)

# ================================================================================================= 14 what you need to start
START = [("Register your brokerage", "Its details and the papers below, uploaded as PDFs or photos."),
         ("Sila verifies it", "Each paper is checked with its issuer before your brokerage works on a file."),
         ("Add your team", "Each person by e-mail. Each broker who approves declarations adds their own licence."),
         ("Bring your clients", "Invite them by e-mail, or they appoint you from Sila.")]
start, _ = strip(START, 206, 180, gap=44, dark_last=False, hs=23, ls=18.5)
NEEDED = [("Commercial registration", "Ministry of Commerce and Industry"),
          ("Customs broker licence", "General Administration of Customs"),
          ("Signature authentication", "Kuwait Chamber of Commerce and Industry"),
          ("Chamber of commerce membership", "Kuwait Chamber of Commerce and Industry")]
TERMS = [("Free for brokers", "No fee to register, to work your clients&#39; files or to add your team."),
         ("A browser, on a computer or a phone", "Nothing to install."),
         ("Arabic and English", "Every screen, for everyone on your team.")]


def needed_card(y, h):
    head = (f'<div style="display:grid;grid-template-columns:1fr 1fr;gap:24px;font-size:17px;font-weight:600;color:{MUTED};'
            f'padding-bottom:10px;border-bottom:2px solid {LINE}"><span>Paper</span><span>Issued by</span></div>')
    rows = "".join(f'<div style="display:grid;grid-template-columns:1fr 1fr;gap:24px;padding:13px 0;border-bottom:1px solid {LINE}">'
                   f'<span style="font-size:20px;font-weight:600;line-height:1.35;color:{NAVY}">{p}</span>'
                   f'<span style="font-size:20px;line-height:1.35;color:{BODY}">{by}</span></div>' for p, by in NEEDED)
    return at(120, y, 1000, f'<div class="card" style="padding:28px 36px;height:{h}px">'
                            f'<div style="font-size:24px;font-weight:600;color:{NAVY};margin-bottom:16px">What you need</div>{head}{rows}'
                            f'<p style="font-size:19px;line-height:1.45;color:{BODY};margin-top:22px">And for your team: an e-mail address for each person, '
                            f'and each broker who approves declarations, their own customs broker licence.</p></div>')


slide(f"""
{title("Start free, with your brokerage&#39;s four papers")}
{start}
{needed_card(436, 470)}
{at(1160, 436, 640, f'<div class="card dark" style="padding:34px 38px;height:470px;display:flex;flex-direction:column;justify-content:space-between">'
    + "".join(f'<div><div style="font-size:23px;font-weight:600;line-height:1.3;color:#fff">{h}</div><p style="font-size:18.5px;line-height:1.45;color:{PALE};margin-top:6px">{t}</p></div>'
              for h, t in TERMS) + '</div>')}
""")

# ================================================================================================= 15 close
slide(place(120, 300, 900, '<div style="font-size:96px;font-weight:600;line-height:1">Sila</div>'
                        f'<p style="margin-top:28px;font-size:36px;line-height:1.3;font-weight:500;color:{NAVY}">Every client file, checked before you declare</p>'
                        f'<p style="margin-top:44px;font-size:26px;line-height:1.5;color:{INK}">sila.team.kw@gmail.com</p>'), hero="hero-emblem-brand-right.jpg")


if __name__ == "__main__":
    doc = P.html(SLIDES, "Sila for customs brokers")
    if AR:
        import broker_ar
        doc = P.arabic(doc, broker_ar, "Sila for customs brokers")
    with open(os.path.join(P.HERE, "broker-ar.html" if AR else "broker.html"), "w", encoding="utf-8") as f:
        f.write(doc)
    print("slides", len(SLIDES))
