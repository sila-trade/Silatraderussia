"""Sila for Kuwait: the product and its economics. The Saudi deck (SILA-SA.pdf, built like build_plan_ru.py), adjusted for
Kuwait line by line, slide by slide.

Every line is the Saudi deck's, with its Saudi facts replaced by Kuwait's, each from a source the Kuwait material
already cites: the Kuwait business plan (build_plan.py), the decks for government and for brokers (Sila for government,
Sila for customs brokers), and research/notes/13 (Kuwait's legal and regulatory notes). Where Saudi Arabia has a fact
Kuwait has none for (two-hour clearance, post-clearance audit, authorised economic operators, advance submission at the
seaports, the customs committees), the line takes the Kuwaiti fact the Kuwait material sets in its place, never a new
one. Kuwait has no railway: "sea, air, road and rail" is "sea, air and land".

The economics are the business plan's, not the Saudi deck's: free for everyone in Kuwait until a customs instruction makes
Sila the mandatory pre-arrival system (2027); a filing fee on every import, paid by the foreign exporter, at CargoX's
share of an Egyptian filing; declaration fees once Sila may declare (5% of all declarations in 2027, half from 2028, at
today's lowest broker fees); maintenance and support of the new customs system from 2030; other government contracts
not forecast. The revenue figures are read from build_plan.py (PLAN, PLAN_TOTAL), never retyped here.

    python3 build_plan_kw.py && NODE_PATH=$(npm root -g) DECK=plan-kw node render.js --previews
"""
import os
import re
import build_plan as P
from build_plan import (at, title, bubble, item, tick, stat, tile, ic, mix, journey_col, journey_band, tl_point,
                        NAVY, INK, BODY, MUTED, FAINT, SEA, SEA_SOFT, LINE, OK, OK_SOFT, BAD, BAD_SOFT, PALE, CARD_LINE, RULE_DARK, IMG)

HERE = os.path.dirname(os.path.abspath(__file__))
SLIDES = []
B = '<b style="font-weight:600">'


def slide(body, src="", hero=None):
    SLIDES.append((body, src, hero))


def band(text, color=SEA, bg=SEA_SOFT, y=None, x=120, w=1680):
    inner = (f'<div style="min-height:70px;border-radius:14px;background:{bg};border:1px solid {mix(color, .22, bg)};display:flex;'
             f'align-items:center;gap:16px;padding:16px 26px"><span style="font-size:20px;line-height:1.45;color:{NAVY}">{text}</span></div>')
    return at(x, y, w, inner)


def divider(head, line, points):
    rows = "".join(f'<p style="font-size:27px;line-height:1.35;font-weight:500;color:{NAVY};margin-top:{0 if k == 0 else 26}px">{t}</p>'
                   for k, t in enumerate(points))
    slide(at(120, 0, 1680, f'<div style="height:1080px;display:grid;grid-template-columns:1fr 1fr;gap:120px;align-items:center">'
                           f'<div><div style="font-size:84px;font-weight:600;line-height:1.08;color:{NAVY}">{head}</div>'
                           f'<p style="margin-top:30px;font-size:30px;line-height:1.4;color:{BODY}">{line}</p></div>'
                           f'<div style="border-left:3px solid {SEA};padding:8px 0 8px 56px">{rows}</div></div>'), hero="light")


def table(cols, rows, widths, x=120, y=196, w=1680, rh=None, fs=18):
    grid = f"display:grid;grid-template-columns:{widths};gap:36px;align-items:center"
    head = (f'<div style="{grid};padding:15px 30px 13px;font-size:16px;font-weight:600;color:{MUTED};background:{SEA_SOFT}">'
            + "".join(f'<div>{c}</div>' for c in cols) + '</div>')
    pad = f"height:{rh}px" if rh else "padding:15px 0"
    body = "".join(f'<div style="{grid};{pad};padding-left:30px;padding-right:30px;border-top:1px solid {LINE}">'
                   + "".join(f'<div style="font-size:{fs + 1}px;font-weight:600;color:{NAVY}">{c}</div>' if k == 0 else
                             f'<p style="font-size:{fs}px;line-height:1.4;color:{NAVY if k == len(r) - 1 else BODY};font-weight:{500 if k == len(r) - 1 else 400}">{c}</p>'
                             for k, c in enumerate(r)) + '</div>' for r in rows)
    return at(x, y, w, f'<div class="card" style="padding:0;overflow:hidden">{head}{body}</div>')


def value_card(icon, area, big, what, sila, h=318):
    return (f'<div class="card" style="padding:26px 30px;height:{h}px;display:flex;flex-direction:column">'
            f'<div class="row" style="align-items:center;gap:14px">{bubble(icon, 44)}<div style="font-size:20px;font-weight:600;color:{NAVY}">{area}</div></div>'
            f'<div class="num" style="font-size:40px;color:{NAVY};margin-top:16px">{big}</div>'
            f'<p style="font-size:17px;line-height:1.4;color:{BODY};margin-top:6px">{what}</p>'
            f'<p style="font-size:17px;line-height:1.4;color:{NAVY};font-weight:500;margin-top:auto;padding-top:12px;border-top:1px solid {LINE}">{sila}</p></div>')


# ================================================================================================= the economics: the business plan's
YEARS = P.YEARS
STREAMS = {name: vals for name, _how, _c, vals, _t in P.PLAN}          # Filing fee, Declarations, Customs system (KD m)
TOTAL = P.PLAN_TOTAL
REV = dict(zip(YEARS, TOTAL))
RSUM = sum(t for *_, t in P.PLAN)
CAGR = (TOTAL[-1] / TOTAL[0]) ** (1 / (len(YEARS) - 1)) - 1
DECL_SHARE = [5] + [50] * (len(YEARS) - 1)                             # % of all declarations Sila files (the plan: 5% in 2027, half from 2028)
assert round(REV[2027], 1) == 1.8 and round(REV[2030], 1) == 16.1 and round(REV[2035], 1) == 17.9 and round(RSUM, 1) == 124.9
kd = lambda v: f"KD {v:.1f}m"

# ================================================================================================= 1 cover (no country on the Saudi cover: as it is)
COVER_TEXT = ('<div style="font-size:84px;font-weight:600;line-height:1.05">The product and its economics</div>'
              f'<p style="margin-top:30px;font-size:36px;line-height:1.3;font-weight:500;color:{NAVY};max-width:1010px">A unified digital environment for foreign trade, for business and the state, built on data and artificial intelligence</p>')
slide(at(120, 64, 1180, COVER_TEXT), hero="cover-film.jpg")

# ================================================================================================= 2 summary
EXEC = [
    ("Sila is a trade and customs platform.", "It puts everyone around a shipment into a unified digital environment: importers, exporters, forwarders, shipping agents, brokers, banks, customs and the approving agencies. Each document is sent once by its source, checked, and used by every party that needs it. Customs and the agencies see each import at or before departure, so they plan their inspections and tests before the goods arrive."),
    ("The problem.", "Kuwait imports about KD 11.7bn a year, and the documents behind it travel as copies by e-mail, WhatsApp and courier. Customs sees most files only at the declaration, after the goods have landed, on scans nobody verifies with their issuers."),
    ("For importers.", "Every document of a shipment in one file, from the party that issues it; errors fixed by their senders while the goods are at sea; PAFN and PAI certificates in place before arrival, so no goods wait in port for a document; declarations right the first time."),
    ("For brokers.", "Each party sends its own documents into the client&#39;s file, and Sila chases whoever is late; the declaration&#39;s values come ready from documents their senders confirmed, with nothing retyped; errors go back to their sender before the broker declares in the customs system."),
    ("For the state.", "Undervalued invoices and unbacked duty-free claims found before release, each with the duty at stake, on about KD 240m of customs revenue and KD 2.6bn of duty-free imports a year; inspections planned before arrival, and data for planning and trade policy."),
    ("The economics.", f"Sila is free for everyone in Kuwait until 2027, when a customs instruction makes it the mandatory pre-arrival system, as CargoX is in Egypt: a filing fee on every import, paid by the foreign exporter. Sila files declarations itself, half of all from 2028, at today&#39;s lowest broker fees, and from 2030 maintains and supports Kuwait&#39;s new customs system. Revenue grows from {kd(REV[2027])} in 2027 to {kd(REV[2035])} in 2035."),
]
slide(f"""
{title("Summary")}
{at(120, 192, 880, '<div class="txt">' + "".join(f'<p style="font-size:19px;line-height:1.5;margin-bottom:15px"><b>{h}</b> {t}</p>' for h, t in EXEC) + '</div>')}
<div style="position:absolute;left:1060px;top:196px;width:740px;height:700px;display:grid;grid-template-columns:1fr 1fr;grid-template-rows:1fr 1fr;gap:22px">
 {tile("KD 11.7bn", "imports in 2024; about KD 13.0bn in 2025")}
 {tile("≈ 490k", "import files a year, each a shipment Sila can check")}
 {tile("Up to KD 30m", "more duty a year, at the 13% rise Egypt reported; each 1% is KD 2.4m", SEA)}
 {tile(kd(REV[2035]), f"Sila&#39;s revenue in 2035, from {kd(REV[2027])} in 2027")}
</div>
""", src="Imports: CSB via Al-Rai (18 Mar 2025) and Times Kuwait. Import files: Sila’s Kuwait market study, estimated from containers (KPA), air cargo (DGCA) and trucks, as KGAC publishes no count. Customs revenue: about KD 240m a year, Ministry of Finance via Times Kuwait (3 Apr 2024). Duty-free imports: UN Comtrade, Kuwait 2024. Egypt: WCO News 99 (2022). Revenue: slide 30.")

# ================================================================================================= 3 the market
FLOW = [("package", "The supplier", "e-mails or WhatsApps the invoice and packing list; a chamber of commerce legalises the invoice and certificate of origin"),
        ("ship", "The carrier", "issues the bill of lading to the shipper; under a credit the originals travel through the banks"),
        ("landmark", "The importer", "sends copies on to its bank for a credit or a collection"),
        ("file-check", "The customs broker", "receives scans and retypes them into the customs system for the declaration")]
WHO = [("file-check", "300–800", "customs broker offices"), ("anchor", "14", "shipping agents approved by KPA"),
       ("landmark", "20", "banks: 9 Kuwaiti and 11 foreign branches"), ("flask-conical", "16", "authorities that approve imports")]
slide(f"""
{title("Kuwaiti imports: KD 11.7bn a year without a unified digital environment")}
<div style="position:absolute;left:120px;top:196px;width:1680px;display:grid;grid-template-columns:repeat(4,1fr);gap:24px">
 {stat("KD 11.7bn", "Imports, 2024", "About KD 13.0bn in 2025")}
 {stat("≈ 490k", "Import files a year", "Sea 195k · air 125k · land 170k")}
 {stat("895,963 TEU", "Containers at Kuwait’s ports, 2024", "Shuwaikh 613k · Shuaiba 283k")}
 {stat("KD 240m", "Customs revenue a year", "KD 201m in ten months of 2023/24")}
</div>
{at(120, 452, 1000, f'<div class="card" style="padding:34px 36px;height:452px;display:flex;flex-direction:column"><div class="h3">How a shipment’s documents travel today</div>'
    + "".join(f'<div class="row" style="align-items:center;gap:16px;margin-top:{22 if k == 0 else 16}px">{bubble(i, 44)}<p style="font-size:19.5px;line-height:1.4;color:{BODY}"><b style="font-weight:600;color:{NAVY}">{a}</b> {b}</p></div>' for k, (i, a, b) in enumerate(FLOW))
    + f'<p style="font-size:20px;line-height:1.45;color:{NAVY};font-weight:600;margin-top:auto;padding-top:16px;border-top:1px solid {LINE}">Each party holds its own copy. Nobody checks the copies against each other or against their source.</p></div>')}
{at(1160, 452, 640, f'<div class="card" style="padding:34px 36px;height:452px;display:flex;flex-direction:column;justify-content:space-between"><div class="h3">Who works with the documents</div>'
    + "".join(f'<div class="row" style="align-items:center;gap:18px">{bubble(i, 52)}<div><span style="font-size:24px;font-weight:600;color:{NAVY}">{a}</span> <span style="font-size:18px;color:{BODY}">{b}</span></div></div>' for i, a, b in WHO)
    + '</div>')}
""", src="Imports: CSB via Al-Rai (18 Mar 2025) and Times Kuwait. Import files by mode: Sila’s Kuwait market study (KGAC publishes no count; estimated from containers, air tonnage and trucks). Containers: KPA statistics 2024. Customs revenue: Ministry of Finance via Times Kuwait (3 Apr 2024). Legalisation: US International Trade Administration, Kuwait Country Commercial Guide (29 Apr 2026). Banks: CBK, banking system structure (30 Sep 2025). Authorities: Kuwait’s customs tariff.")

# ================================================================================================= 4 control after arrival
TODAY_BEFORE = [("mail", "Documents travel by e-mail, WhatsApp and courier", "The supplier&#39;s invoice, the chamber&#39;s certificate of origin, the carrier&#39;s bill of lading, the bank&#39;s credit: each party has its own copy; nobody has the full set."),
                ("scan-line", "Nobody checks them against each other", "A difference in weight, price or tariff code surfaces at customs, when fixing it costs the most.")]
TODAY_AFTER = [("pen-tool", "The declaration is filled from scans", "The broker keys the data into the customs system from copies of the documents."),
               ("flask-conical", "The agencies see the goods only now", "An authority first sees a shipment when its declaration reaches it; inspection at the port, samples to the lab, and the goods wait."),
               ("file-x", "Value is checked on copies", "About KD 240m of customs revenue a year is assessed on those copies; KD 2.6bn of GCC and Arab imports enter duty free on certificates nobody verifies with their issuer.")]
AT_SEA_EMPTY = (f'<div style="height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:0 34px">'
                f'{bubble("hourglass", 84, BAD, BAD_SOFT)}'
                f'<div style="font-size:24px;font-weight:600;color:{NAVY};margin-top:26px">Customs receives the declaration, not the documents</div>'
                f'<p style="font-size:19px;line-height:1.45;color:{BODY};margin-top:12px">Carriers file their cargo manifest on arrival; land imports may be pre-cleared before trucks reach the border (Instruction 24/2026). The invoice, the bill of lading and the certificates reach customs as scans retyped by the broker, not from the parties that issued them.</p></div>')
slide(f"""
{title("Control after arrival: duty at risk for the budget, costs for business")}
{P.journey_axis()}
{journey_col(P.JX[0], P.JX[1] - 20, "Before shipment", TODAY_BEFORE, BAD, BAD_SOFT)}
{at(P.JX[1] + 20, 268, P.JX[2] - P.JX[1] - 40, f'<div style="height:560px;border-radius:20px;border:2px dashed {mix(BAD, .35)};background:{mix("#ffffff", .55)}">{AT_SEA_EMPTY}</div>')}
{journey_col(P.JX[2] + 20, P.JX[3], "After arrival", TODAY_AFTER, BAD, BAD_SOFT)}
{journey_band("hourglass", "Problems are found after landing, when they are slowest and dearest to fix. Demurrage runs from day 6: KD 10–20 a box a day.", BAD, BAD_SOFT)}
""", src="GCC Common Customs Law Art. 30, 36, 39 (cargo manifests on arrival); KGAC Instruction 24/2026 (land pre-clearance, 13 May 2026); customs revenue: Ministry of Finance via Times Kuwait (3 Apr 2024); imports by partner: UN Comtrade, Kuwait 2024; Maersk Kuwait import tariff.")

# ================================================================================================= 5 costs
TRADER = [("KD 30–100", "A sea declaration through a customs broker (KD 15–50 by air and land); the data is keyed in from copies of the documents"),
          ("KD 10–20", "Demurrage per box per day after 5 free days; a missing certificate leaves the goods in port, at the importer&#39;s cost"),
          ("KD 30", "Per discrepant presentation at the bank, while the supplier&#39;s payment waits"),
          ("Seized", "Food can be seized for a missing or wrong certificate, found only once the goods are in (PAFN Resolution 6/2023 Art. 54)")]
STATE = [("KD 240m", "Customs revenue a year, assessed on declared values from invoices nobody verifies with the exporter"),
         ("KD 2.6bn", "Imports a year that enter duty free on GCC and Arab certificates nobody verifies with their issuer: up to KD 130m of duty at the 5% common rate"),
         ("Up to KD 30m", "More duty a year at the 13% rise Egypt&#39;s single-window operator reported once documents came before the goods"),
         ("KD 2.4m", "A year for each 1% more customs revenue collected")]


def cost_rows(rows):
    return "".join(f'<div style="display:grid;grid-template-columns:230px 1fr;gap:24px;align-items:center;padding:14px 0;border-top:1px solid {LINE}"><div class="num" style="font-size:34px;color:{BAD}">{a}</div><p style="font-size:18.5px;line-height:1.45;color:{BODY}">{b}</p></div>' for a, b in rows)


slide(f"""
{title("Scattered documents cost business and the budget")}
<div style="position:absolute;left:120px;top:196px;width:1680px;height:770px;display:grid;grid-template-columns:1fr 1fr;gap:40px">
 <div class="card" style="padding:36px 40px;display:flex;flex-direction:column">
  <div class="row" style="align-items:center;gap:16px">{bubble("banknote", 56, BAD, BAD_SOFT)}<div class="h3" style="font-size:26px">What business pays</div></div>
  <div style="margin-top:12px;flex:1;display:flex;flex-direction:column;justify-content:space-around">{cost_rows(TRADER)}</div>
  <p style="font-size:19px;line-height:1.45;color:{NAVY};font-weight:500;padding-top:18px;border-top:1px solid {LINE}">The bank, the broker, customs and the agencies each ask for the same set of documents, separately.</p>
 </div>
 <div class="card" style="padding:36px 40px;display:flex;flex-direction:column">
  <div class="row" style="align-items:center;gap:16px">{bubble("landmark", 56, BAD, BAD_SOFT)}<div class="h3" style="font-size:26px">What the state misses</div></div>
  <div style="margin-top:12px;flex:1;display:flex;flex-direction:column;justify-content:space-around">{cost_rows(STATE)}</div>
  <p style="font-size:19px;line-height:1.45;color:{NAVY};font-weight:500;padding-top:18px;border-top:1px solid {LINE}">None of it is checked before the goods land.</p>
 </div>
</div>
""", src="Broker fees: Sila’s Kuwait market study (estimate); Maersk Kuwait import tariff; RCL (8 Dec 2023) and Emirates Line local charges; NBK fee structure; PAFN Resolution 6/2023 Art. 54; customs revenue: Ministry of Finance via Times Kuwait (3 Apr 2024); imports by partner: UN Comtrade, Kuwait 2024; GCC common external tariff (5%); Egypt: WCO News 99 (2022).")

# ================================================================================================= 6 the platform
PLATFORM4 = [("users", "Every party in a unified environment", "Each sends its documents once; every party to the deal that needs them uses them."),
             ("shield-check", "Checked before arrival", "Documents checked against each other, the rules and import prices while the goods are at sea."),
             ("file-text", "Declaration and release", "The declaration is prepared from checked data; KGAC decides on release in the customs system."),
             ("landmark", "Banks and payments", "Letters of credit and collections on the same set; each payment matched with the import.")]
AI4 = [("gauge", "Trade analysis", "Prices, countries, routes and outliers for each deal and across all shipments in Sila."),
       ("radar", "Risk profiles", "AI finds new patterns of violations and proposes risk profiles; KGAC decides whether to apply them."),
       ("message-circle", "Answers to questions", "Parties and officers ask about a shipment, a requirement or the law and get an answer with its source."),
       ("database", "Reports and dashboards", "For KGAC, the agencies, ministries, banks and importers, from each shipment&#39;s data.")]


def sol_card(head, rows, bg="#fff", border=CARD_LINE, dot=SEA_SOFT):
    return (f'<div class="card" style="padding:34px 38px;height:560px;background:{bg};border-color:{border}"><div class="h3" style="font-size:27px">{head}</div>'
            + "".join(f'<div style="margin-top:{28 if k == 0 else 24}px">{item(i, h, t, SEA, dot, size=50, hs=21, ls=18)}</div>' for k, (i, h, t) in enumerate(rows)) + '</div>')


slide(f"""
{title("Sila brings business and the state into a unified digital environment")}
<div style="position:absolute;left:120px;top:196px;width:1680px;display:grid;grid-template-columns:1fr 1fr;gap:28px">
{sol_card("A unified environment", PLATFORM4)}
{sol_card("Analytics built on artificial intelligence", AI4, SEA_SOFT, mix(SEA, .2, SEA_SOFT), "#fff")}
</div>
{band(B + "Decisions stay with people:</b> AI analyses and proposes; KGAC, the agencies and the banks decide in their own systems. Every check rests on a rule and its legal source, and gives the same result for the same documents.", y=790)}
""", src="The Sila platform in the form proposed for Kuwait.")

# ================================================================================================= 7 modules
MODULES = [("Shipment file", "Every party to the deal", "One set of documents per shipment; what is missing and who sends it"),
           ("Document requests", "Any party", "A document asked of the party that issues it, by a link"),
           ("Reading and checks", "The sender, then every party", "Data read from each upload; documents checked against each other, the rules and import prices"),
           ("Declaration sheet", "Customs broker", "The declaration prepared from checked data, and the filing package for the customs system"),
           ("Customs desk", "KGAC", "Shipments before arrival ranked by risk; each post&#39;s monthly brief"),
           ("Inspection plan", "PAFN and PAI", "Inspection and sampling set while the goods are at sea"),
           ("Bank set", "Banks", "Examination under a credit, presentation under a collection, on the same set"),
           ("Electronic bill of lading", "Carrier, banks, importer", "Title handed over electronically; the delivery order against it"),
           ("Analytics", "State bodies and business", "Prices, routes, parties and forecasts from real deals"),
           ("Records and verification", "Customs, banks, courts", "Every act signed, chained and sealed; any document verified by its number")]
slide(f"""
{title("Ten modules on one set of shipment data")}
{table(["Module", "Who uses it", "What it produces"], MODULES, "300px 420px 1fr", rh=58, fs=17.5)}
""", src="The Sila platform: the modules in service, October 2026, in the form proposed for Kuwait.")

# ================================================================================================= 8 beside Kuwait's systems
SYSTEMS = [("KGAC and the customs system", "The single window: traders submit once, through the customs system, to 18 integrated agencies; brokers attach the documents as scans; run by GCS under a 25-year contract from 2005",
            "The declaration prepared from checked data, with the documents from the parties that issued them; its data on the WCO Data Model for the risk engine, once customs agrees"),
           ("The GCC and Saudi links", "Declaration data between GCC customs since 2 January 2026; pre-arrival data with Saudi customs at Al Khafji and Al Ruqai, agreed in August 2026",
            "The traders&#39; source documents behind that data, for every origin and mode"),
           ("KPA and the shipping agents", "Shuwaikh and Shuaiba, 896,000 TEU in 2024; the 14 agents KPA approves file the manifest and issue the delivery order",
            "The bill of lading and delivery order of each shipment, checked against the file"),
           ("PAFN, PAI and the other authorities", "Release of regulated goods through the single window: PAFN Resolution 6/2023 for food, PAI&#39;s KUCAS certificates of conformity for industrial goods",
            "The certificates in the shipment&#39;s set before arrival, checked against the goods, so each authority plans its inspection"),
           ("Customs brokers", "300–800 offices licensed by KGAC, today the only ones who may declare; each keys the declaration into the customs system; KD 30–100 a sea declaration",
            "Checked data to file from, with nothing keyed in from scans"),
           ("Banks", "20 banks; NBK handles about 30% of Kuwait&#39;s trade finance; each examines credits and presents collections in its own system, KFH verifying its credits by QR code",
            "The same checked set for examination or presentation")]
slide(f"""
{title("Sila works beside Kuwait’s systems")}
{table(["System", "What it does", "What Sila hands it"], SYSTEMS, "300px 1fr 1fr", rh=94, fs=17)}
{at(120, 852, 1680, f'<div class="card dark" style="padding:22px 36px;display:grid;grid-template-columns:300px 1fr;gap:36px;align-items:center">'
    f'<div style="font-size:24px;font-weight:600;color:#fff">Sila’s place</div>'
    f'<p style="font-size:19px;line-height:1.5;color:{PALE}">Sila brings a shipment’s documents from the parties to the deal, checks them before arrival and hands each system what it needs. Each system keeps its work and its decisions.</p></div>')}
""", src="KGAC: single-window notification to the WTO (2 Jun 2025), Cabinet Resolution 73/2015, Customs Instruction 50/2003 (amended 2018), import workflow and FAQ; GCS (the 2005 contract); GCC customs link (LexisNexis ME, 8 Jan 2026); Saudi–Kuwait customs link (TradeArabia, Aug 2026); KPA statistics 2024; PAFN Resolution 6/2023; PAI: KUCAS guidelines; NBK and KFH (2025); broker fees: Sila’s Kuwait market study.")

# ================================================================================================= 9 how Sila runs
RUNS = [("scale", "Kuwait&#39;s own rules", "Built to Law 20/2014 on electronic transactions and the national cybersecurity controls (NCSC Decision 2/2026); personal data under Law 20/2014, Art. 32–37."),
        ("languages", "Arabic first", "Every screen, e-mail and document in Arabic and English."),
        ("user-check", "Verified parties", "Each company is verified before it starts; each person signs in to their own account, with rights by role."),
        ("blocks", "No change to other systems", "The customs system, the authorities, KPA and the banks keep their systems; Sila hands them checked documents and data."),
        ("file-check", "Fixed rules", "AI reads uploads into fields; every check is a fixed rule with its legal source, and the sender confirms anything uncertain."),
        ("landmark", "Decisions stay with their owners", "Customs, the agencies and the banks decide in their own systems; Sila records each decision with that body&#39;s reference.")]
slide(f"""
{title("How Sila runs")}
<div style="position:absolute;left:120px;top:196px;width:1680px;display:grid;grid-template-columns:repeat(3,1fr);gap:28px">
{"".join(f'<div class="card" style="padding:32px 34px;height:300px;display:flex;flex-direction:column">{bubble(i, 56)}<div class="h3" style="font-size:24px;margin-top:22px">{h}</div><p style="font-size:18.5px;line-height:1.45;color:{BODY};margin-top:10px">{t}</p></div>' for i, h, t in RUNS)}
</div>
""", src="The Sila platform in the form proposed for Kuwait; Law 20/2014 on electronic transactions (Art. 32–37); NCSC Decision 2/2026.")

# ================================================================================================= 10 FOR THE STATE
divider("For the state", "More revenue, control before arrival and data for decisions",
        ["The state’s path and Sila’s place in it", "What KGAC, the banks and the agencies get", "Undervaluation and the duty at stake", "Analytics for the state’s decisions", "Revenue, planning and control"])

# ================================================================================================= 11 the state's path
P.EVENTS = [("2018", "Kuwait ratifies the WTO Trade Facilitation Agreement, whose Art. 7.1 asks for pre-arrival processing", "For sea and air, the documents before arrival, on the WCO Data Model"),
            ("2 Jan 2026", "The GCC customs link goes live, carrying declaration data between GCC customs administrations", "What the link doesn&#39;t carry: the traders&#39; source documents, for every origin and mode"),
            ("13 May 2026", "Land imports may be pre-cleared before trucks reach the border (Instruction 24/2026)", "The same review for sea and air, on documents checked at their source"),
            ("June 2026", "KGAC names pre-clearance, risk targeting and information-sharing as its agenda", "Files ranked by what the checks found, with value and origin checked"),
            ("Today", "Nobody verifies the documents with their issuers, so a forged invoice or certificate looks genuine", "Each document comes from the party responsible for it and is checked before the goods arrive")]
slide(f"""
{title("Sila continues the state’s path to digital customs")}
{P.event_rows()}
""", src="WTO TFA Database (Kuwait ratified 25 Apr 2018); GCC customs link (2 Jan 2026); KGAC Instruction 24/2026 (13 May 2026); KGAC at the WCO Council (Times Kuwait, 28 Jun 2026).")

# ================================================================================================= 12 after arrival -> before arrival
GOV_PAIRS = [("KGAC: customs value", ("Value checked on copies, after arrival", "About KD 240m of customs revenue a year is assessed on copies; KD 2.6bn of GCC and Arab imports enter duty free on certificates nobody verifies."),
                                     ("Undervaluation seen before release", "The invoice is checked against the contract, the transport document and import prices of the same goods while they are at sea.")),
             ("KGAC: release", ("Cargo data only on arrival", "Carriers file their cargo manifest on arrival; land imports may be pre-cleared, but on the same unverified scans."),
                               ("Verified documents for pre-clearance", "Documents come from the parties to the deal and are checked before arrival; the release decision stays with KGAC.")),
             ("The banks", ("Invoices nobody can trace", "Kuwait&#39;s 2024 FATF evaluation rated 4 of 11 outcomes low; invoices nobody can trace are a known laundering channel."),
                           ("Every payment matched with the import", "The bank sees the invoice, the transport document and the declaration of the paid shipment in one set.")),
             ("PAFN and PAI", ("Approvals chased at the port", "A missing certificate is requested from abroad while the goods wait; food can be seized for it."),
                              ("Control planned before arrival", "Documents are visible while the goods are at sea; inspection and sampling are set in advance; the decision stays with the agency."))]


def gov_pairs(rh=132):
    out = [title("From checks after arrival to control before arrival"),
           at(120, 192, 830, f'<span style="font-size:22px;font-weight:600;color:{BAD}">Today</span>'),
           at(1010, 192, 790, f'<span style="font-size:22px;font-weight:600;color:{OK}">With Sila</span>')]
    y0, gap = 244, 16
    for k, (who, (h1, l1), (h2, l2)) in enumerate(GOV_PAIRS):
        y = y0 + k * (rh + gap)
        out.append(at(120, y, 830, f'<div class="card" style="height:{rh}px;padding:0 28px;display:flex;flex-direction:column;justify-content:center">'
                                   f'<div style="font-size:15px;font-weight:600;color:{MUTED}">{who}</div>'
                                   f'<div style="font-size:21px;font-weight:600;color:{NAVY};margin-top:2px">{h1}</div><p style="font-size:17.5px;line-height:1.4;color:{BODY};margin-top:4px">{l1}</p></div>'))
        out.append(at(965, y + rh // 2 - 15, 30, ic("arrow-right", 30, SEA, 2.2)))
        out.append(at(1010, y, 790, f'<div class="card" style="height:{rh}px;padding:0 28px;display:flex;flex-direction:column;justify-content:center;border-color:{mix(OK, .3, "#ffffff")}">'
                                    f'<div style="font-size:21px;font-weight:600;color:{NAVY}">{h2}</div><p style="font-size:17.5px;line-height:1.4;color:{BODY};margin-top:4px">{l2}</p></div>'))
    out.append(band(B + "No system changes:</b> KGAC’s and the agencies’ systems stay as they are; every decision stays with customs, the banks and the agencies.", OK, OK_SOFT, y=y0 + len(GOV_PAIRS) * (rh + gap) + 14))
    return "\n".join(out)


slide(gov_pairs(), src="GCC Common Customs Law Art. 30, 36, 39; KGAC Instruction 24/2026; customs revenue: Ministry of Finance via Times Kuwait (3 Apr 2024); imports by partner: UN Comtrade, Kuwait 2024; FATF mutual evaluation of Kuwait (2024); PAFN Resolution 6/2023 Art. 54.")

# ================================================================================================= 13 the desks (the platform's own screens, as in the business plan)
GOV6 = [("eye", "Imports before arrival", "Ranked by risk, at each post"),
        ("coins", "Value and origin", "The duty at stake on each shipment"),
        ("flask-conical", "Control planned", "Inspection and sampling set before arrival"),
        ("file-search", "Verify any document", "By its number or the copy received"),
        ("chart-no-axes-column", "A monthly brief", "For the head of each customs post"),
        ("monitor", "No change to the customs system", "Decisions stay in KGAC&#39;s and the agencies&#39; systems")]
slide(f"""
{title("Customs and the agencies see each shipment in Sila and its risks in advance")}
{P.screen(120, 190, 975, "screen-customs-desk.jpg", "KGAC: shipments ranked by risk", "A reused invoice, a duty-free claim that fails, weights that disagree", 2311 / 1274)}
{P.screen(1135, 190, 665, "screen-agency-plan.jpg", "PAI: the inspection plan", "Port inspection set while the goods are at sea", 1541 / 1246)}
<div style="position:absolute;left:120px;top:842px;width:1680px;display:grid;grid-template-columns:repeat(3,1fr);column-gap:28px;row-gap:22px">
{"".join(item(i, h, t, size=40, hs=18, ls=16) for i, h, t in GOV6)}
</div>
""", src="The Sila platform’s pre-arrival desk and agency plan, as it runs on its sample files (15 Oct 2026).")

# ================================================================================================= 14 undervaluation: the case
UNDER_HOW = [("copy", "Two invoices", "One with the true price for the buyer, a lower one for customs: the classic way to cut the duty."),
             ("file-x", "One invoice, two shipments", "An invoice already presented, used again for a second consignment."),
             ("globe", "A borrowed origin", "A GCC or Arab certificate for goods made elsewhere or shipped out of a free zone, to enter duty free.")]
UNDER_TODAY = [("file-search", "Valued after arrival", "The port&#39;s valuation section checks the declared value against its price database once the declaration is filed; a valuation committee settles disputes."),
               ("scan-line", "On a scan", "The invoice reaches customs as a copy the broker attaches to the declaration; nobody verifies it with the exporter."),
               ("scale", "Smuggling in law, genuine on paper", "A false or fabricated invoice is smuggling under the GCC Common Customs Law (Art. 143(11)); on a scan it looks genuine.")]


def under_card(head, rows):
    return (f'<div class="card" style="padding:28px 34px;height:400px;display:flex;flex-direction:column;justify-content:space-between"><div class="h3" style="font-size:24px">{head}</div>'
            + "".join(item(i, h, t, BAD, BAD_SOFT, 46, 20, 17.5) for i, h, t in rows) + '</div>')


slide(f"""
{title("Undervaluation: Kuwait&#39;s duty rests on invoices nobody can check")}
<div style="position:absolute;left:120px;top:196px;width:1680px;display:grid;grid-template-columns:repeat(4,1fr);gap:24px">
 {stat("KD 240m", "Customs revenue a year", "Assessed on declared values", 46)}
 {stat("KD 2.6bn", "Imports a year duty free", "On GCC and Arab certificates: up to KD 130m of duty at 5%", 46)}
 {stat("Up to KD 30m", "More duty a year", "At the 13% rise Egypt reported", 46)}
 {stat("4 of 11", "FATF outcomes rated low", "Kuwait, 2024; misinvoicing is a laundering channel", 46)}
</div>
<div style="position:absolute;left:120px;top:452px;width:1680px;display:grid;grid-template-columns:1fr 1fr;gap:28px">
{under_card("How it is done", UNDER_HOW)}
{under_card("How customs checks it today", UNDER_TODAY)}
</div>
{band(B + "Duty is charged on value:</b> every dinar taken off an invoice is duty Kuwait doesn&#39;t collect, and today nobody can check the invoice against its source.", BAD, BAD_SOFT, y=878)}
""", src="Customs revenue: Ministry of Finance via Times Kuwait (3 Apr 2024); imports by partner: UN Comtrade, Kuwait 2024; GCC common external tariff (5%); Egypt: WCO News 99 (2022); FATF mutual evaluation of Kuwait (2024); FATF–Egmont Group, Trade-based money laundering (2020); Center for Global Development, Trade Misinvoicing (2017); valuation: WTO Trade Policy Review of Kuwait (WT/TPR/S/258); Customs Instruction 50/2003 (amended 2018); GCC Common Customs Law Art. 143(11).")

# ================================================================================================= 15 duty shortfall: four tests, and the government deck's example file with its own figures
VALUE3 = [("Against Kuwait&#39;s own import prices", "Each invoice line against what Kuwait paid for the same product from the same country, per kilo or per item: under 70% is worth a check, under half look closely."),
          ("Against the export declaration", "The value the exporting country recorded on departure: an invoice below 95% of it goes back to its sender, and the gap sets the duty at stake."),
          ("Against every other shipment", "An invoice or bill of lading already presented on another shipment shows at once."),
          ("Against the origin claimed", "A GCC or Arab preference stands only on a genuine certificate from a producer registered there, never for goods out of a free zone.")]
VALUE_GAIN = [("More duty collected", "Every flag carries the duty at stake, totalled for each post and in its monthly brief, while the declaration can still be questioned."),
              ("Fewer disputes", "Each document comes from the party to the deal responsible for it; nobody asks for the original a year later."),
              ("Customs decides", "The transaction value stays the basis of customs value (WTO Valuation Agreement); the flag only points the officer to the shipment, and traders never see the reference prices.")]
DUTY_DECLARED, DUTY_AT_PRICE = 890, 2130
assert DUTY_AT_PRICE - DUTY_DECLARED == 1240


def flag_example():
    bar = lambda label, v, w, color: (f'<div style="margin-top:14px"><div class="row" style="justify-content:space-between;font-size:17px;color:{BODY}">'
                                      f'<span>{label}</span><span style="font-weight:600;color:{NAVY}">{v}</span></div>'
                                      f'<div style="height:12px;border-radius:6px;background:{LINE};margin-top:6px"><div style="height:12px;border-radius:6px;width:{w}%;background:{color}"></div></div></div>')
    chip = lambda t: f'<span style="font-size:15.5px;color:{NAVY};border:1px solid {CARD_LINE};border-radius:8px;padding:6px 12px;background:#fff">{t}</span>'
    return (f'<p style="font-size:16px;color:{MUTED};margin-bottom:10px">Example: a shipment on the officer’s desk</p>'
            f'<div class="card" style="padding:28px 30px">'
            f'<div style="font-size:15px;color:{MUTED};font-family:ui-monospace,monospace">SF-26-0412</div>'
            f'<div style="font-size:22px;font-weight:600;color:{NAVY};margin-top:2px">LED lighting · China → Shuwaikh Port</div>'
            f'<div style="font-size:16px;color:{MUTED};margin-top:2px">Arrives in 9 days</div>'
            f'<div class="row" style="justify-content:space-between;align-items:center;margin-top:18px;padding:14px 16px;border-radius:12px;background:{BAD_SOFT}">'
            f'<span style="font-size:18px;font-weight:600;color:{BAD}">Well below Kuwait’s import price</span>'
            f'<span style="font-size:18px;font-weight:600;color:{BAD}">KD {DUTY_AT_PRICE - DUTY_DECLARED:,} at stake</span></div>'
            f'<p style="font-size:17.5px;line-height:1.45;color:{BODY};margin-top:14px">The invoice prices these goods well below what Kuwait pays for the same product.</p>'
            + bar("Duty on the declared value", f"KD {DUTY_DECLARED:,}", round(DUTY_DECLARED / DUTY_AT_PRICE * 100), MUTED)
            + bar("Duty at Kuwait’s import price", f"KD {DUTY_AT_PRICE:,}", 100, BAD)
            + f'<div class="row" style="gap:10px;margin-top:20px;flex-wrap:wrap">{chip("Checked before arrival")}{chip("Query to the importer")}{chip("Officer’s decision")}</div>'
            f'</div>')


slide(f"""
{title("Duty shortfalls show before the goods are released")}
{at(120, 196, 840, "".join(f'<div class="card" style="padding:18px 28px;margin-bottom:{0 if k == len(VALUE3) - 1 else 12}px"><div class="h3" style="font-size:21px">{h}</div>'
                          f'<p style="font-size:17.5px;line-height:1.42;color:{BODY};margin-top:6px">{t}</p></div>' for k, (h, t) in enumerate(VALUE3)))}
{at(1000, 176, 800, flag_example())}
{at(120, 740, 1680, f'<div class="card dark" style="padding:28px 38px;display:grid;grid-template-columns:repeat(3,1fr);gap:44px">' + "".join(
    f'<div><div style="font-size:22px;font-weight:600;color:#fff">{h}</div><p style="font-size:18px;line-height:1.45;color:{PALE};margin-top:6px">{t}</p></div>' for h, t in VALUE_GAIN) + '</div>')}
""", src="Common Customs Law of the GCC States (Law 10/2003) Art. 1(32), 15, 25–27, 85, 88 (customs value by the WTO Agreement on Customs Valuation; free zones); UN Comtrade, Kuwait’s imports (CIF) by product and partner, 2023 and 2024; the exporting country’s export declaration. The shipment is an example: KD 890 of duty on the declared value against KD 2,130 at Kuwait’s import price.")

# ================================================================================================= 15 analytics
ANALYTICS6 = [("coins", "Deal prices", "Market prices for each product and country from real contracts; undervaluation, dumping and the effect of duties on prices.", "KGAC, Ministry of Commerce and Industry"),
              ("route", "Supply chains", "Country of origin, country of dispatch and route of each shipment; transshipment through third countries and duty evasion.", "KGAC, Public Authority for Industry"),
              ("network", "Links between parties", "Importers, suppliers, carriers and banks across all their deals; front companies and repeated schemes.", "KGAC, Ministry of Commerce and Industry, oversight bodies"),
              ("calendar-check", "Forecasts", "Duty on shipments at sea weeks ahead; loads at ports, crossings and labs; supply of food and other critical goods.", "Ministry of Finance, PAFN, KPA"),
              ("gauge", "Modelling measures", "How a new duty or requirement affects volumes, prices, countries and revenue; once in force, its effect shows on each shipment in Sila.", "Ministry of Finance, Central Statistical Bureau"),
              ("landmark", "Payments for imports", "Currencies and terms of payment, advances with no import behind them, payments through banks by product and country.", "Central Bank of Kuwait")]
HOW3 = [("Each deal’s data", "The documents of each shipment in Sila, from the parties to the deal and checked before arrival."),
        ("Artificial intelligence", "Finds patterns and outliers, builds forecasts and scenarios, answers the agencies’ questions with a reference to the data."),
        ("Access by mandate", "Each body sees the data its mandate covers; decisions stay with that body.")]


def analytics_card(icon, head, text, who):
    return (f'<div class="card" style="padding:24px 28px;height:252px;display:flex;flex-direction:column">'
            f'<div class="row" style="align-items:center;gap:14px">{bubble(icon, 44)}<div style="font-size:21px;font-weight:600;color:{NAVY}">{head}</div></div>'
            f'<p style="font-size:17.5px;line-height:1.42;color:{BODY};margin-top:12px">{text}</p>'
            f'<p style="font-size:15.5px;line-height:1.35;color:{SEA};font-weight:600;margin-top:auto;padding-top:10px;border-top:1px solid {LINE}">{who}</p></div>')


slide(f"""
{title("Import analytics: from a deal’s price to a measure’s effect")}
<div style="position:absolute;left:120px;top:196px;width:1680px;display:grid;grid-template-columns:repeat(3,1fr);gap:20px 28px">
{"".join(analytics_card(*a) for a in ANALYTICS6)}
</div>
{at(120, 754, 1680, f'<div class="card dark" style="padding:26px 38px;display:grid;grid-template-columns:repeat(3,1fr);gap:44px">' + "".join(
    f'<div><div style="font-size:21px;font-weight:600;color:#fff">{h}</div><p style="font-size:17.5px;line-height:1.45;color:{PALE};margin-top:6px">{t}</p></div>' for h, t in HOW3) + '</div>')}
""", src="Sila’s analytics on the documents of the shipments in Sila; the bodies named by their mandates.")

# ================================================================================================= 16 pre-clearance needs reliable data
NOW = [("server", "Clearance today", "Carriers file their cargo manifest on arrival and the broker retypes the declaration from scans; land imports may be pre-cleared, on the same unverified scans."),
       ("scale", "Control after arrival", "A wrong or missing certificate is fetched from abroad after arrival; storage and demurrage run meanwhile."),
       ("hourglass", "What pre-clearance still needs", "Documents it can trust: from the parties to the deal and checked before arrival. Customs may then extend pre-arrival filing to sea and air, as Instruction 24/2026 opened it for land.")]
BRINGS = [("users", "Every party to the deal", "Documents from the parties, in one set"),
          ("shield-check", "Checked before arrival", "Value, origin, documents against each other"),
          ("blocks", "Data for the customs system’s risk engine", "On the World Customs Organization’s data model"),
          ("lock", "Government grade", "Signed records under Law 20/2014, audit, Arabic first")]
slide(f"""
{title("Pre-clearance for every mode needs reliable data")}
<div style="position:absolute;left:320px;right:320px;top:208px;height:3px;background:linear-gradient(90deg,{LINE},{SEA})"></div>
{tl_point(320, "2019", "96 hours of document work per import, by the World Bank’s last measure")}
{tl_point(960, "2026", "Land imports may be pre-cleared before trucks reach the border (Instruction 24/2026)")}
{tl_point(1600, "2035", "New Kuwait’s goal: a regional trade and financial hub", NAVY, True)}
<div style="position:absolute;left:120px;top:392px;width:1680px;display:grid;grid-template-columns:repeat(3,1fr);gap:24px">
{"".join(f'<div class="card" style="padding:28px 30px;height:256px"><div class="row" style="align-items:center;gap:14px">{bubble(i, 46)}<div class="h3" style="font-size:22px">{h}</div></div>'
         f'<p style="font-size:17.5px;line-height:1.45;color:{BODY};margin-top:14px">{t}</p></div>' for i, h, t in NOW)}
</div>
{at(120, 676, 1680, f'<div class="card dark" style="padding:30px 36px"><div style="font-size:23px;font-weight:600;color:#fff">What Sila gives pre-clearance</div>'
    '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:28px;margin-top:20px">'
    + "".join(f'<div>{ic(i, 30, PALE)}<div style="font-size:20px;font-weight:600;line-height:1.3;color:#fff;margin-top:14px">{h}</div><p style="font-size:17px;line-height:1.4;color:{PALE};margin-top:6px">{t}</p></div>' for i, h, t in BRINGS)
    + '</div></div>')}
""", src="World Bank, Doing Business 2020, Kuwait (2019 data; trading across borders); KGAC Instruction 24/2026 (13 May 2026); GCC Common Customs Law Art. 30, 39; New Kuwait 2035; WCO Data Model; Law 20/2014 on electronic transactions.")

# ================================================================================================= 17 other countries (no Saudi fact on it: as it is)
CASES = [("Egypt", "Documents filed before loading, mandatory for sea freight since October 2021", [("16–29 → 3–9 days", "Time to release, by the national single window&#39;s operator (WCO News 99)"), ("+13%", "Customs revenue, by the same operator"), ("26 agencies, 30 ports", "Linked to the single window, by CargoX")]),
         ("Singapore", "TradeNet, one window for every permit, since 1989", [("2–4 days → minutes", "Permit approval after TradeNet&#39;s launch (UNESCAP case study)"), ("99%", "Of permit applications processed within 10 minutes today (Singapore Customs)")]),
         ("Rwanda", "An electronic single window since 2012", [("11 days → 34 hours", "Import clearance time, 2012–2014 (ASYCUDA study)"), ("up to KD 5.5m", "Trade cost savings, by TradeMark Africa&#39;s estimate")])]


def case_card(name, what, nums):
    rows = "".join(f'<div style="padding:16px 0;border-top:1px solid {LINE}"><div class="num" style="font-size:30px;color:{OK}">{a}</div>'
                   f'<p style="font-size:17px;line-height:1.4;color:{BODY};margin-top:6px">{b_}</p></div>' for a, b_ in nums)
    return (f'<div class="card" style="padding:28px 30px;height:570px"><div class="h3" style="font-size:26px">{name}</div>'
            f'<p style="font-size:17.5px;line-height:1.4;color:{MUTED};margin:6px 0 10px">{what}</p>{rows}</div>')


slide(f"""
{title("Other countries: faster release and more customs revenue")}
<div style="position:absolute;left:120px;top:196px;width:1680px;display:grid;grid-template-columns:repeat(3,1fr);gap:28px">
{"".join(case_card(n, w, x) for n, w, x in CASES)}
</div>
{band(B + "In all three countries</b> the documents go to one window for every agency, and the release decision stays with customs.", y=806)}
""", src="Egypt: WCO News 99 (2022), CargoX; Singapore: Singapore Customs, UNESCAP/UNNExT case study on TradeNet; Rwanda: ASYCUDA study, TradeMark Africa (USD 18m). Dollar amounts in dinars at KD 1 = USD 3.25.")

# ================================================================================================= 18 what the state gains
VALUE6 = [("coins", "Revenue", "Up to KD 30m", "more duty a year at the 13% rise Egypt reported, on about KD 240m; each 1% is KD 2.4m", "Shortfalls found before release, with the amount at stake"),
          ("gauge", "Analytics", "Each deal", "its contract prices, countries, routes and parties; AI finds outliers and answers the agencies&#39; questions", "Decisions rest on data from real deals"),
          ("calendar-check", "Planning", "Before arrival", "duty on the shipments in Sila known while they are at sea; loads at ports, crossings and labs visible ahead", "Revenue and resources planned on actual data"),
          ("shield-check", "Control", "Before release", "value and origin checked while the goods are at sea, not on copies after they land", "Control before release without slowing it"),
          ("trending-up", "Trade", "51st of 139", "Kuwait in the World Bank&#39;s logistics index 2023, last in the GCC; New Kuwait aims for a regional trade hub", "Faster release without weaker control"),
          ("users", "Trust", "4 of 11", "FATF outcomes rated low in Kuwait&#39;s 2024 evaluation; Sila gives each importer a verified record", "Verified records for every party")]
slide(f"""
{title("The state gains revenue, analytics and control over imports")}
<div style="position:absolute;left:120px;top:196px;width:1680px;display:grid;grid-template-columns:repeat(3,1fr);gap:22px 28px">
{"".join(value_card(*v) for v in VALUE6)}
</div>
{band(B + "Decisions stay with the state:</b> KGAC, the Central Bank of Kuwait, the agencies and the government decide in their own systems; Sila records each decision with its reference.", OK, OK_SOFT, y=880)}
""", src="Customs revenue: Ministry of Finance via Times Kuwait (3 Apr 2024); Egypt: WCO News 99 (2022); World Bank, Logistics Performance Index 2023 (GCC-Stat Weekly 241); New Kuwait 2035; FATF mutual evaluation of Kuwait (2024).")

# ================================================================================================= 19 FOR IMPORTERS AND BROKERS
divider("For importers and brokers", "Fast release, lower costs, no retyping and documents that customs and banks trust",
        ["What importers get", "What brokers get", "A unified environment for every party to the deal", "Errors found before the goods arrive",
         "Records everyone can rely on", "Weeks at sea become working time"])

# ================================================================================================= 20 importers
BIZ6 = [("timer", "Fast release", "96 hours", "of document work per import today, by the World Bank&#39;s last measure; in Sila the documents and approvals are complete before arrival", "Less storage and demurrage at the port"),
        ("banknote", "Filing cost", "KD 30", "a sea declaration, the bottom of today&#39;s broker fees (KD 30–100; KD 15 by air and land); the data is already checked, nothing is keyed in", "A lower cost on each shipment"),
        ("shield-check", "Fewer amendments", "First time", "codes, values, origin and quantities checked against the source documents before filing: fewer amendments, refunds and disputes", "Fewer disputes and fines after release"),
        ("gauge", "Analytics before the deal", "Before shipment", "requirements for the goods, the approvals to get and the rate of duty, and the supplier checked against registers and sanctions lists; AI answers questions", "Supplier and price chosen on data"),
        ("landmark", "Banks and payments", "One set", "the bank works from the same checked documents under a credit or a collection; nothing is sent again", "Faster settlement of the deal"),
        ("flask-conical", "Approvals", "Before arrival", "the PAFN and PAI certificates are in the file before departure; today a missing one is found at the port, and food can be seized for it", "No goods waiting in port for a document")]
slide(f"""
{title("Importers get fast release, lower costs and certainty")}
<div style="position:absolute;left:120px;top:196px;width:1680px;display:grid;grid-template-columns:repeat(3,1fr);gap:22px 28px">
{"".join(value_card(*v) for v in BIZ6)}
</div>
{band(B + "What Sila charges:</b> nothing until the mandate; then a filing fee on each import, paid by the foreign exporter, and KD 30 by sea or KD 15 by air and land for a declaration Sila files.", OK, OK_SOFT, y=880)}
""", src="World Bank, Doing Business 2020, Kuwait (2019 data); broker fees: Sila’s Kuwait market study; PAFN Resolution 6/2023 Art. 54; PAI: KUCAS guidelines; Sila’s prices: slide 29.")

# ================================================================================================= 21 brokers
BROKER = [("The broker chases the supplier, the forwarder and the shipping agent for documents, on WhatsApp and e-mail.",
           "Each party sends its own documents into the file. Sila asks them, and chases whoever is late."),
          ("The declaration is retyped into the customs system from scans and photos.",
           "The declaration&#39;s values come ready to copy, from documents their senders confirmed."),
          ("Errors show up after filing, as requests from customs and the agencies.",
           "Each document is checked as it arrives. What is wrong goes back to whoever sent it, before the broker declares."),
          ("Each client&#39;s papers sit across inboxes, chats and folders.",
           "Every client&#39;s files, papers and messages on one desk, for the whole team.")]


def broker_col(head, rows, color, emph=False):
    cls = "card emph" if emph else "card"
    return (f'<div class="{cls}" style="padding:30px 36px;height:560px;display:flex;flex-direction:column">'
            f'<div style="font-size:22px;font-weight:600;color:{color}">{head}</div>'
            + "".join(f'<p style="font-size:19.5px;line-height:1.45;color:{NAVY};padding:22px 0;{"border-top:1px solid " + LINE if k else ""};flex:1;display:flex;align-items:center">{t}</p>' for k, t in enumerate(rows))
            + '</div>')


slide(f"""
{title("Brokers stop chasing, retyping and correcting")}
<div style="position:absolute;left:120px;top:196px;width:1680px;display:grid;grid-template-columns:1fr 1fr;gap:28px">
{broker_col("Today", [a for a, _ in BROKER], BAD)}
{broker_col("With Sila", [b for _, b in BROKER], OK, True)}
</div>
{band(B + "Free for brokers, for every client and every file.</b> The broker files in the customs system as today, and customs decides there.", y=800)}
""", src="Sila for customs brokers: the broker’s desk, the declaration sheet and the filing package, on the platform in service (October 2026), with Kuwait’s customs system.")

# ================================================================================================= 22 ecosystem
P.SENDS = [("package", "Supplier abroad", "Invoice, packing list, certificate of origin legalised by a chamber"),
           ("ship", "Carrier or forwarder", "Bill of lading, air waybill or CMR; the delivery order"),
           ("landmark", "Bank", "The letter of credit; under a collection, presents the documents"),
           ("building-complex", "Importer", "Order, tariff codes, its import licence and PAFN and PAI approvals, its broker&#39;s appointment")]
P.USES = [("file-check", "Customs broker", "Prepares the declaration from checked documents before arrival"),
          ("shield-check", "KGAC", "Sees the shipment and its risk signs before arrival; decides in the customs system"),
          ("flask-conical", "PAFN and PAI", "See the documents of regulated goods; plan control in advance"),
          ("landmark", "Bank", "Examines the documents under a credit, presents them under a collection; the decision is the bank&#39;s"),
          ("building-complex", "Importer", "Sees where each document is and what is missing")]
SYNERGY = [("file-check", "One set per shipment", "The declaration, the bank&#39;s examination and customs&#39; control rest on the same data."),
           ("globe", "Any mode, any country", "By sea, air and land, from any country."),
           ("banknote", "Any terms of payment", "Advance, open account, collection, credit; the bank joins when it is part of the deal.")]
slide(f"""
{title("Every party to the deal works in a unified environment")}
{P.ecosystem()}
<div style="position:absolute;left:120px;top:832px;width:1680px;display:grid;grid-template-columns:repeat(3,1fr);gap:28px">
{"".join(f'<div class="card" style="padding:22px 26px;background:{SEA_SOFT};border-color:{mix(SEA, .2, SEA_SOFT)}">{item(i, h, t, SEA, "#fff", 44, 20, 17)}</div>' for i, h, t in SYNERGY)}
</div>
""", src="The Sila platform in service, October 2026: end-to-end deals by sea (credit and collection), air and road; requests for documents by link, release on consent, the declaration sheet and the bank’s set.")

# ================================================================================================= 23 checks
CHECK3 = [("copy", "Documents against each other", ["Weight, packages and value in the invoice, packing list and transport document",
                                                    "Parties, ports and dates across every document of the shipment", "Amount, dates and documents against the terms of the credit"]),
          ("book-open", "Requirements for the goods", ["Tariff code, duty rate, bans and PAFN or PAI requirements for each line",
                                                       "Country of origin and the right to a GCC or Greater Arab Free Trade Area preference", "Price against import prices of the same goods"]),
          ("search", "Authenticity", ["An invoice or bill of lading already used on another shipment", "The export declaration of the country of dispatch against the invoice",
                                      "Parties to the deal against sanctions lists"])]
slide(f"""
{title("Errors and violations show before the goods arrive")}
<div style="position:absolute;left:120px;top:196px;width:1680px;display:grid;grid-template-columns:repeat(3,1fr);gap:28px">
{"".join(f'<div class="card" style="padding:34px 34px 30px"><div class="row" style="align-items:center;gap:16px">{bubble(i, 56)}<div class="h3" style="font-size:24px">{h}</div></div>'
         + "".join(tick(t, OK, 20, BODY, 22) for t in lines) + '</div>' for i, h, lines in CHECK3)}
</div>
{at(120, 640, 1680, '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:28px">' + "".join(
    f'<div style="padding:0 6px">{item(i, h, t, size=52, hs=21, ls=18)}</div>' for i, h, t in [
        ("scan-search", "AI reads the documents", "It turns them into data and finds what doesn’t match; the sender confirms anything uncertain."),
        ("scale", "Rules written from the law", "The same documents give the same result; customs sees the result and the rule behind it."),
        ("refresh-cw", "Rules kept current", "Changes to the law and the tariff are tracked every week and become a new version of the rule.")]) + '</div>')}
{at(120, 800, 1680, f'<div class="card" style="padding:28px 34px;display:flex;align-items:center;gap:20px;background:{SEA_SOFT};border-color:{mix(SEA, .2, SEA_SOFT)}">{ic("circle-check", 30, OK)}'
    f'<p style="font-size:21px;color:{NAVY}">The sender sees the difference at once and sends a corrected document before the goods arrive; whoever had the earlier version sees what changed.</p></div>')}
""", src="Sila’s rules: checks on the tariff, value, origin and the export declaration; for Kuwait, Kuwait’s customs tariff, PAFN Resolution 6/2023, PAI’s KUCAS guidelines and GCC and GAFTA origin rules.")

# ================================================================================================= 24 records
P.CHAIN = [("file-plus", "Sent", "By its issuer"), ("hash", "Fingerprinted", "On arrival"), ("file-pen-line", "Signed", "Every binding act"),
           ("link", "Chained", "Events in order"), ("blocks", "Sealed", "In batches, for a public chain"), ("badge-check", "Verified", "By anyone, by number or copy")]
PROOF = [("shield-check", "For customs", "By a document&#39;s number or the copy received: who sent it, and whether it has changed since."),
         ("gavel", "For banks and courts", "The record shows who signed what, and when; electronic signatures as Law 20/2014 on electronic transactions provides."),
         ("user-check", "For every party", "Counterparties screened against sanctions lists whenever a list changes; the importer is verified before it starts.")]
slide(f"""
{title("Customs, banks and courts can rely on Sila’s records")}
{P.chain_strip()}
<div style="position:absolute;left:120px;top:500px;width:1680px;display:grid;grid-template-columns:repeat(3,1fr);gap:28px">
{"".join(f'<div class="card" style="padding:36px 36px;height:290px;display:flex;flex-direction:column">{bubble(i, 60)}<div class="h3" style="font-size:25px;margin-top:22px">{h}</div><p class="line" style="font-size:19px;margin-top:10px">{t}</p></div>' for i, h, t in PROOF)}
</div>
{at(120, 850, 1680, f'<p style="font-size:21px;line-height:1.5;color:{BODY}">No record can be changed or deleted unnoticed: each is chained to those before it, and sealing in a public blockchain protects them even from Sila. The evidence outlives any one system.</p>')}
""", src="The Sila platform: evidence ledger, Merkle batches and their sealing, open verification, signatures and daily sanctions screening; Law 20/2014 on electronic transactions, Art. 3 and 14.")

# ================================================================================================= 25 weeks at sea
WITH_BEFORE = [("list-checks", "Requirements known at order", "Bans, restrictions and approvals for each tariff code are known before shipment."),
               ("send", "Documents from each party", "The supplier, carrier and bank send their documents to the shipment; each is checked as it arrives."),
               ("undo-2", "Errors fixed by their sender", "It sees the difference at once and sends a corrected document.")]
WITH_AT_SEA = [("shield-check", "KGAC sees the shipment", "Documents, checks and risk signs; decisions in the customs system."),
               ("flask-conical", "The agencies plan control", "Inspection or sampling set while the goods are at sea."),
               ("landmark", "The bank works from the same set", "Examination under a credit, presentation under a collection."),
               ("file-search", "What is missing is asked for early", "A certificate not in the file is sent by the supplier before arrival.")]
WITH_ARRIVAL = [("file-text", "The declaration is ready", "The broker prepares it from checked documents, with no keying, and files it as the goods arrive."),
                ("badge-check", "KGAC decides", "Every requirement is met before arrival, so customs can clear with the goods, not the paperwork; the decision stays with customs.")]
slide(f"""
{title("With Sila, the weeks at sea become working time")}
{P.journey_axis(sea_label="At sea: every party is already at work", sea_color=SEA)}
{journey_col(P.JX[0], P.JX[1] - 20, "Before shipment", WITH_BEFORE, OK, OK_SOFT)}
{journey_col(P.JX[1] + 20, P.JX[2] - 20, "At sea", WITH_AT_SEA, SEA, "#ffffff", style=f"background:{SEA_SOFT};border:2px solid {mix(SEA, .45, SEA_SOFT)}")}
{journey_col(P.JX[2] + 20, P.JX[3], "On arrival", WITH_ARRIVAL, OK, OK_SOFT)}
{journey_band("globe", "In Egypt a shipment whose documents were filed before loading can take the green lane with immediate release. Time to release fell from 16–29 days to 3–9, the national single window’s operator reported in WCO News.", OK, OK_SOFT)}
""", src="The Sila platform: the shipment, its checks, and the desks of customs, the agencies and banks; Egypt: CargoX ACI help centre; WCO News 99 (2022).")

# ================================================================================================= 26 ECONOMICS
divider("Economics", "What Sila charges and what it earns",
        ["Egypt: the reference for the price", "Four revenue streams, from the mandate to the customs system", "Revenue and growth, 2027–2035"])

# ================================================================================================= 27 Egypt
EG = [("Egypt, sea freight: paid filings a year", 425, "≈ 425k", NAVY, FAINT),
      ("Kuwait, every mode: import files a year", 490, "≈ 490k", SEA, SEA)]
eg_bars = "".join(f'<div style="margin-top:{24 if k else 30}px"><div style="font-size:19px;color:{BODY}">{lab}</div><div class="row" style="align-items:center;gap:18px;margin-top:8px">'
                  f'<div style="width:{v / 490 * 560:.0f}px;height:46px;border-radius:10px;background:{c}"></div><span style="font-size:24px;font-weight:600;color:{tc}">{t}</span></div></div>'
                  for k, (lab, v, t, tc, c) in enumerate(EG))
FILING_RANGE = (490_000 * 31 / 3.25 / 1e6, 490_000 * 35 / 3.25 / 1e6)   # the plan's KD 4.7–5.3m: 490k imports at USD 31–35, KD 1 = USD 3.25
assert f"{FILING_RANGE[0]:.1f}–{FILING_RANGE[1]:.1f}" == "4.7–5.3"
EG_COVERS = ["Each sea shipment’s documents are filed and checked before loading; a filing costs KD 49–54, of which CargoX’s share is KD 9.5–10.8.",
             "Sila’s filing fee is set at that share and paid by the foreign exporter, as in Egypt; the fee is agreed with the state.",
             "Egypt’s channel is linked to NAFEZA, its national single window: customs sees the shipment before it is loaded."]
slide(f"""
{title("Egypt: the reference for the price and its effect")}
<div style="position:absolute;left:120px;top:196px;width:1680px;display:grid;grid-template-columns:repeat(4,1fr);gap:24px">
 {stat("Oct 2021", "Filing before loading", "Sea; air from 1 January 2026", 48)}
 {stat("≈ 425k", "Paid sea filings a year", "Estimate from CargoX’s reporting", 48)}
 {stat("KD 9.5–10.8", "CargoX’s share of each filing", "Of KD 49–54 paid for a filing", 48)}
 {stat("16–29 → 3–9", "Days to release", "WCO News; customs revenue +13%", 48)}
</div>
{at(120, 470, 980, f'<div class="card" style="padding:30px 38px;height:470px;display:flex;flex-direction:column"><div class="h3" style="font-size:25px">Egypt and Kuwait: the scale</div>{eg_bars}'
    f'<p style="font-size:18px;line-height:1.45;color:{NAVY};margin-top:auto;padding-top:16px;border-top:1px solid {LINE}">Kuwait has {490 / 425:.2f} times as many import files, in every mode, as Egypt has paid sea filings; by sea alone, about 195,000.</p></div>')}
{at(1140, 470, 660, f'<div class="card dark" style="padding:34px 38px;height:470px;display:flex;flex-direction:column"><div style="font-size:25px;font-weight:600;color:#fff">What the price covers</div>'
    + "".join(f'<p style="font-size:19px;line-height:1.45;color:#dbe7f6;margin-top:{20 if k == 0 else 14}px">{t}</p>' for k, t in enumerate(EG_COVERS))
    + f'<p style="font-size:19px;line-height:1.45;color:#fff;font-weight:500;margin-top:auto;padding-top:20px;border-top:1px solid {RULE_DARK}">At that price, the filing fee on all of Kuwait’s imports is KD {FILING_RANGE[0]:.1f}–{FILING_RANGE[1]:.1f}m a year.</p></div>')}
""", src="CargoX ACI, price list and help centre (USD 31–35 of USD 160–175); WCO News 99 (2022); Kuwait’s import files: Sila’s Kuwait market study. Dollar amounts in dinars at KD 1 = USD 3.25.")

# ================================================================================================= 28 the revenue streams (the plan's)
FILING_KD = f"KD {31 / 3.25:.1f}–{35 / 3.25:.1f}"                      # CargoX's USD 31–35 a filing, in dinars at KD 1 = USD 3.25
assert FILING_KD == "KD 9.5–10.8"
PRICES = [("Filing fee", FILING_KD, "a filing", "Paid by the foreign exporter on every import, once a customs instruction makes Sila the mandatory pre-arrival system: 2027, in full from 2028.", "Reference: CargoX’s share of one Egyptian filing"),
          ("Declaration", "KD 30 · KD 15", "by sea · by air and land", "Prepared from checked data and filed by Sila, once a customs rule lets it declare (2027): 5% of all declarations in 2027, half from 2028.", "Reference: the bottom of today’s broker fees: KD 30–100 by sea, KD 15–50 otherwise"),
          ("Customs system", "KD 5m", "a year, from 2030", "Kuwait contracts Sila to build its new customs system (2028); in service in 2030, maintained and supported by Sila; the build is priced by its contract.", ""),
          ("Free", "KD 0", "", "Until the mandate, for everyone in Kuwait: importers, brokers, banks, customs and the agencies.", "")]


def price_table():
    rows = "".join(f'<div style="display:grid;grid-template-columns:230px 250px 1fr;gap:28px;align-items:center;padding:22px 30px;{"border-top:1px solid " + LINE if k else ""}">'
                   f'<div style="font-size:21px;font-weight:600;color:{NAVY}">{name}</div>'
                   f'<div><div class="num" style="font-size:34px;color:{NAVY}">{big}</div><div style="font-size:15.5px;color:{MUTED};margin-top:2px">{unit}</div></div>'
                   f'<div><p style="font-size:17px;line-height:1.42;color:{BODY}">{what}</p>'
                   + (f'<p style="font-size:15.5px;line-height:1.4;color:{MUTED};margin-top:8px">{ref}</p>' if ref else "") + '</div></div>'
                   for k, (name, big, unit, what, ref) in enumerate(PRICES))
    foot = (f'<div style="padding:18px 30px;background:{SEA_SOFT};font-size:17px;line-height:1.45;color:{NAVY}">Other government contracts, from customs outward, are priced by each contract and not forecast. '
            'Delivery orders, port and terminal charges and demurrage belong to shipping agents, terminals and carriers, not Sila.</div>')
    return at(120, 196, 1100, f'<div class="card" style="padding:0;overflow:hidden">{rows}{foot}</div>')


def worth_card():
    part = lambda head, big, line: (f'<div style="padding:20px 0;border-top:1px solid {mix(SEA, .2, SEA_SOFT)}"><div style="font-size:18px;font-weight:600;color:{NAVY}">{head}</div>'
                                    f'<div class="num" style="font-size:40px;color:{NAVY};margin-top:6px">{big}</div>'
                                    f'<p style="font-size:16.5px;line-height:1.4;color:{BODY};margin-top:4px">{line}</p></div>')
    return at(1260, 196, 540, f'<div class="card" style="padding:30px 34px;background:{SEA_SOFT};border-color:{mix(SEA, .2, SEA_SOFT)}">'
                              f'<div style="font-size:21px;font-weight:600;color:{NAVY};margin-bottom:10px">What each stream is worth</div>'
                              + part("Filing fee", f"KD {FILING_RANGE[0]:.1f}–{FILING_RANGE[1]:.1f}m", "a year, at CargoX’s take in Egypt")
                              + part("Declarations", "KD 13–44m", "a year: what brokers earn today, estimated (215k sea declarations at KD 30–100, 442k others at KD 15–50)")
                              + part("Customs system", "KD 5m", "a year of maintenance and support, from 2030")
                              + '</div>')


slide(f"""
{title("Four revenue streams, from the mandate to the customs system")}
{price_table()}
{worth_card()}
""", src="Egypt: CargoX ACI, price list and help centre; broker fees: Sila’s Kuwait market study (215k sea and 442k other declarations); the customs system: Sila’s estimate. Dollar amounts in dinars at KD 1 = USD 3.25.")

# ================================================================================================= 29 revenue (the plan's model, read from build_plan.py)
COLORS = {"Filing fee": "#5481c2", "Declarations": SEA, "Customs system": NAVY}


def plan_table(x=120, y=400, lab=330, bh=180):
    cw = (1680 - lab) / len(YEARS)
    grid = f"display:grid;grid-template-columns:{lab}px repeat({len(YEARS)},{cw:.1f}px);align-items:center"
    row = lambda name, cells, strong=False: (
        f'<div style="{grid};height:44px;border-top:{2 if strong else 1}px solid {NAVY if strong else LINE}">'
        f'<div style="font-size:{18 if strong else 17}px;font-weight:{600 if strong else 500};color:{NAVY}">{name}</div>'
        + "".join(f'<div style="text-align:center;font-size:{19 if strong else 17.5}px;font-weight:{600 if strong else 400};color:{NAVY if strong else BODY}">{c}</div>' for c in cells) + '</div>')
    vmax = max(TOTAL)
    swatch = lambda c: f'<span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:{c};margin-right:8px;vertical-align:-1px"></span>'
    bars = (f'<div style="{grid};align-items:end;height:{bh + 44}px">'
            f'<div style="font-size:16px;line-height:1.6;color:{MUTED};align-self:end;padding-bottom:6px">Revenue, KD m a year<br>'
            + "<br>".join(swatch(COLORS[n]) + n for n in ("Customs system", "Declarations", "Filing fee")) + '</div>'
            + "".join(f'<div style="display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%">'
                      f'<div style="font-size:16px;font-weight:600;color:{NAVY};margin-bottom:6px">{TOTAL[i]:.1f}</div>'
                      f'<div style="width:46px;display:flex;flex-direction:column-reverse">'
                      + "".join(f'<div style="height:{STREAMS[n][i] / vmax * bh:.0f}px;background:{COLORS[n]}"></div>' for n in ("Filing fee", "Declarations", "Customs system"))
                      + '</div></div>' for i in range(len(YEARS))) + '</div>')
    head = f'<div style="{grid};height:34px"><div></div>' + "".join(f'<div style="text-align:center;font-size:17px;font-weight:600;color:{MUTED}">{yr}</div>' for yr in YEARS) + '</div>'
    f2 = lambda v: f"{v:.2f}"
    body = (bars + head + row("Filing fee, KD m", [f2(v) for v in STREAMS["Filing fee"]])
            + row("Filed by Sila, of all declarations", [f"{s}%" for s in DECL_SHARE]) + row("Declarations, KD m", [f2(v) for v in STREAMS["Declarations"]])
            + row("Customs system, KD m", [f2(v) for v in STREAMS["Customs system"]])
            + row("Total, KD m", [f2(v) for v in TOTAL], strong=True))
    return at(x, y, 1680, body)


assert f"{STREAMS['Filing fee'][-1]:.1f}" == "4.8" or f"{STREAMS['Filing fee'][-1]:.1f}" == "4.9"
slide(f"""
{title(f"Revenue grows from {kd(REV[2027])} in 2027 to {kd(REV[2035])} in 2035")}
<div style="position:absolute;left:120px;top:192px;width:1680px;display:grid;grid-template-columns:repeat(4,1fr);gap:24px">
 {stat(kd(REV[2030]), "Revenue in 2030", "Filing fee, half of declarations, the customs system", 44)}
 {stat(kd(REV[2035]), "Revenue in 2035", f"Filing fee KD {STREAMS['Filing fee'][-1]:.2f}m, declarations KD {STREAMS['Declarations'][-1]:.2f}m, customs system KD {STREAMS['Customs system'][-1]:.2f}m", 44)}
 {stat(kd(RSUM), "Revenue, 2027–2035", "Before costs, nominal", 44)}
 {stat(f"{CAGR * 100:.0f}%", "Average growth a year", "2027 to 2035", 44)}
</div>
{plan_table()}
{at(120, 950, 1680, f'<p style="font-size:16px;line-height:1.5;color:{BODY}">Free in Kuwait until the mandate. Filing fee: rises through 2027 and is charged in full from 2028. Declarations: 5% of all declarations in 2027 and half from 2028, at today’s lowest broker fees (KD 30 by sea, KD 15 otherwise). Customs system: maintenance and support, an estimated KD 5m a year from 2030; the build is priced by its contract and not included. Not included: the other government contracts.</p>')}
""", src="Model: Sila’s financial model for Kuwait (the mandate at CargoX’s share and Sila declaring, both from 2027); broker fees: Sila’s Kuwait market study. Nominal; KD 1 = USD 3.25.")

# ================================================================================================= render
EMPH = f".emph{{background:{SEA_SOFT};border-color:{mix(SEA, .22, SEA_SOFT)}}}"


def light(body):
    """the Saudi and Russian decks' look: no white or pale type on dark; the dark boxes become light emphasised ones"""
    body = body.replace('class="card dark"', 'class="card emph"')
    body = re.sub(r'color:#fff(?![0-9a-fA-F])', f'color:{NAVY}', body)
    body = re.sub(f'stroke="{PALE}" stroke-width="(1.75|2.2)"', lambda m: f'stroke="{SEA}" stroke-width="{m.group(1)}"', body)
    for a, b_ in ((f"color:{PALE}", f"color:{BODY}"), ("color:#dbe7f6", f"color:{BODY}"), (RULE_DARK, LINE)):
        body = body.replace(a, b_)
    assert not re.search(r'class="[^"]*\bdark\b', body) and f"color:{PALE}" not in body and "color:#fff;" not in body, "white type left"
    return body


def html(name="Sila for Kuwait: the product and its economics"):
    out = []
    for i, (body, src, hero) in enumerate(SLIDES, 1):
        back = (f'<div class="hero" style="background:linear-gradient(135deg, #ffffff 0%, {SEA_SOFT} 100%)"></div>' if hero == "light"
                else f'<img class="hero" src="{IMG}/{hero}" alt="">' if hero else "")
        foot = "" if hero else f'<div class="foot"><span>{"Source: " + src if src else ""}</span><span style="flex:none">{i}</span></div>'
        out.append(f'<section class="slide">{back}{light(body)}{foot}</section>')
    return (f'<!doctype html><html lang="en"><head><meta charset="utf-8"><title>{name}</title>'
            f"<style>{P.CSS}{EMPH}</style></head><body>" + "\n".join(out) + f"<script>{P.TYPESET}</script></body></html>")


if __name__ == "__main__":
    with open(os.path.join(HERE, "plan-kw.html"), "w", encoding="utf-8") as f:
        f.write(html())
    print(len(SLIDES), "slides; revenue", [round(v, 2) for v in TOTAL], "2027-35", round(RSUM, 1), "cagr", round(CAGR, 3))
