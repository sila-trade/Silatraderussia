"""Sila for Kuwait: the product and its economics, in the form of the Russian plan (build_plan_ru.py) and the Saudi deck.

The same argument in the same order: the problem, the platform and its modules, what the state gets, what importers and
brokers get, then the economics. The economics are the Saudi deck's: no mandate and no government contract; two fees, both
paid by the importer, per shipment: a check before arrival at CargoX's share of an Egyptian filing, and a declaration at the
bottom of today's broker fees; joining, the broker's desk and the desks of customs and the agencies are free. Each stream
grows with its own share of Kuwait's import files.

AI is described as it is (research/21_AI_SCOPE.md): it reads uploads into fields; every check is a fixed rule. Sources on the
slides are public; Kuwait's figures are the business plan's (build_plan.py) and notes 13-14.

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
    """a plain table: a header row on the soft band, then one row per entry, the first column in bold"""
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


# ================================================================================================= the economics, first
# Kuwait's import files a year, by mode (estimate for a normal year: KGAC publishes no count; triangulated from containers,
# air tonnage and trucks), and the two fees: the check at CargoX's share of an Egyptian filing (USD 31-35 = KD 9.5-10.8 at
# KD 1 = USD 3.25), the declaration at the bottom of today's broker fees (KD 30 by sea, KD 15 by air and land).
FILES = {"sea": 195_000, "air": 125_000, "land": 170_000}
N = sum(FILES.values())
CHECK_FEE = 10
DECL_FEE = {"sea": 30, "air": 15, "land": 15}
PER1_CHECK = N / 100 * CHECK_FEE / 1e6                                      # KD m a year for each 1% of import files
PER1_DECL = sum(FILES[m] / 100 * DECL_FEE[m] for m in FILES) / 1e6
YEARS = list(range(2027, 2036))
CHECKED = [4, 8, 12, 16, 22, 25, 27, 29, 31]                                 # % of import files checked in Sila
FILED = [2, 4, 6, 8, 11, 12.5, 13.5, 14.5, 15.5]                             # % of import files Sila declares
CHECK_R = [PER1_CHECK * s for s in CHECKED]
DECL_R = [PER1_DECL * s for s in FILED]
TOTAL_R = [a + b for a, b in zip(CHECK_R, DECL_R)]
CAGR = (TOTAL_R[-1] / TOTAL_R[0]) ** (1 / (len(YEARS) - 1)) - 1
assert N == 490_000 and abs(PER1_CHECK - .049) < 1e-9 and abs(PER1_DECL - .10275) < 1e-9
kd = lambda v: f"KD {v:.1f}m"
k2 = lambda v: f"{v:.2f}"
i2y = {y: i for i, y in enumerate(YEARS)}
R27, R30, R35, RSUM = TOTAL_R[0], TOTAL_R[i2y[2030]], TOTAL_R[-1], sum(TOTAL_R)

# ================================================================================================= 1 cover
COVER_TEXT = ('<div style="font-size:84px;font-weight:600;line-height:1.05">The product and its economics</div>'
              f'<p style="margin-top:30px;font-size:36px;line-height:1.3;font-weight:500;color:{NAVY};max-width:1010px">Sila for Kuwait: trade and customs on one platform, for business and the state</p>')
slide(at(120, 64, 1180, COVER_TEXT), hero="cover-film.jpg")

# ================================================================================================= 2 summary
EXEC = [
    ("Sila is a trade and customs platform.", "It puts everyone around a shipment on one platform: importers, exporters, forwarders, shipping agents, brokers, banks, customs and the approving agencies. Each document is sent once by its source, checked, and used by every party that needs it. Customs and the agencies see each import at or before departure, so they plan their inspections and tests before the goods arrive."),
    ("The problem.", "Kuwait imports KD 11.7bn a year, and the documents behind it travel as scans by e-mail, WhatsApp and courier. Customs and the agencies see a sea or air import only after it lands, when the broker keys the declaration in from copies."),
    ("For importers.", "Every document of a shipment in one file, from the party that issues it; errors fixed by their senders while the goods are at sea; certificates in place before arrival, so nothing waits in port for a document."),
    ("For brokers.", "Each party sends its own documents into the client&#39;s file, and Sila chases whoever is late; the declaration&#39;s values come ready from documents their senders confirmed, with nothing retyped."),
    ("For the state.", "Value and origin checked before release, inspections planned before arrival, and data for planning and trade policy."),
    ("The economics.", f"Sila charges KD 10 to check a shipment, and KD 30 by sea or KD 15 by air and land for a declaration; joining, the broker&#39;s desk and the desks of customs and the agencies are free. Revenue grows from {kd(R27)} in 2027 to {kd(R35)} in 2035."),
]
slide(f"""
{title("Summary")}
{at(120, 192, 880, '<div class="txt">' + "".join(f'<p style="font-size:19px;line-height:1.5;margin-bottom:15px"><b>{h}</b> {t}</p>' for h, t in EXEC) + '</div>')}
<div style="position:absolute;left:1060px;top:196px;width:740px;height:700px;display:grid;grid-template-columns:1fr 1fr;grid-template-rows:1fr 1fr;gap:22px">
 {tile("KD 11.7bn", "imports a year, their documents passed around by e-mail, WhatsApp and courier")}
 {tile("≈ 490k", "import files a year, each a shipment Sila can check")}
 {tile("KD 2.4m", "to the budget for each 1% more customs revenue collected", SEA)}
 {tile(kd(R35), f"Sila&#39;s revenue in 2035, from {kd(R27)} in 2027")}
</div>
""", src="Imports: CSB via Al-Rai (18 Mar 2025). Import files: estimate from containers (KPA), air cargo (DGCA) and trucks. Customs revenue: Ministry of Finance via Times Kuwait (3 Apr 2024). Revenue: the slide “Revenue”.")

# ================================================================================================= 3 the market
FLOW = [("package", "The supplier", "e-mails or WhatsApps the invoice and packing list; the certificate of origin follows by courier"),
        ("ship", "The carrier", "issues the bill of lading or air waybill to the shipper; under a credit the originals travel through the banks"),
        ("landmark", "The importer", "sends copies on to its bank for a credit or a collection"),
        ("file-check", "The customs broker", "receives the scans and keys the declaration into the customs system")]
WHO = [("file-check", "300–800", "customs broker offices"), ("anchor", "14", "shipping agents approved by KPA"),
       ("landmark", "20", "banks: 9 Kuwaiti and 11 foreign branches"), ("flask-conical", "16", "authorities that approve imports")]

slide(f"""
{title("Kuwait imports KD 11.7bn a year with no shared place for its documents")}
<div style="position:absolute;left:120px;top:196px;width:1680px;display:grid;grid-template-columns:repeat(4,1fr);gap:24px">
 {stat("KD 11.7bn", "Imports, 2024", "About KD 13.0bn in 2025")}
 {stat("≈ 490k", "Import files a year", "Sea 195k · air 125k · land 170k")}
 {stat("895,963", "Containers (TEU), 2024", "Shuwaikh 613k · Shuaiba 283k")}
 {stat("KD 240m", "Customs revenue a year", "KD 201m in ten months of 2023/24")}
</div>
{at(120, 452, 1000, f'<div class="card" style="padding:34px 36px;height:452px;display:flex;flex-direction:column"><div class="h3">How a shipment’s documents travel today</div>'
    + "".join(f'<div class="row" style="align-items:center;gap:16px;margin-top:{22 if k == 0 else 16}px">{bubble(i, 44)}<p style="font-size:19.5px;line-height:1.4;color:{BODY}"><b style="font-weight:600;color:{NAVY}">{a}</b> {b}</p></div>' for k, (i, a, b) in enumerate(FLOW))
    + f'<p style="font-size:20px;line-height:1.45;color:{NAVY};font-weight:600;margin-top:auto;padding-top:16px;border-top:1px solid {LINE}">Each party holds its own copy. Nobody checks the copies against each other or against their source.</p></div>')}
{at(1160, 452, 640, f'<div class="card" style="padding:34px 36px;height:452px;display:flex;flex-direction:column;justify-content:space-between"><div class="h3">Who works with the documents</div>'
    + "".join(f'<div class="row" style="align-items:center;gap:18px">{bubble(i, 52)}<div><span style="font-size:24px;font-weight:600;color:{NAVY}">{a}</span> <span style="font-size:18px;color:{BODY}">{b}</span></div></div>' for i, a, b in WHO)
    + '</div>')}
""", src="Imports: CSB via Al-Rai (18 Mar 2025) and Times Kuwait. Containers: KPA. Air cargo: DGCA. Customs revenue: Ministry of Finance via Times Kuwait (3 Apr 2024). Banks: Central Bank of Kuwait, banking system structure (30 Sep 2025). Shipping agents: KPA. Authorities: Kuwait’s customs tariff.")

# ================================================================================================= 4 control after landing
TODAY_BEFORE = [("mail", "Scans by e-mail and WhatsApp", "The supplier, forwarder and bank each send a piece; nobody holds the whole set."),
                ("scan-line", "Nobody checks them", "Not against each other, Kuwait&#39;s rules or their source: a forged certificate looks genuine.")]
TODAY_AFTER = [("pen-tool", "The declaration is keyed in from scans", "The broker retypes the documents&#39; data; customs and the agencies see the import for the first time."),
               ("flask-conical", "The agencies plan only now", "Inspection at the port, samples to the lab; the goods wait for the results."),
               ("file-x", "Problems surface now", "A missing or wrong certificate is fetched from abroad while the goods wait; food can be seized for it.")]
AT_SEA_EMPTY = (f'<div style="height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:0 34px">'
                f'{bubble("hourglass", 84, BAD, BAD_SOFT)}'
                f'<div style="font-size:24px;font-weight:600;color:{NAVY};margin-top:26px">Nobody in Kuwait has the documents</div>'
                f'<p style="font-size:19px;line-height:1.45;color:{BODY};margin-top:12px">Land imports are pre-cleared since 13 May 2026 (Instruction 24/2026). By sea, the manifest is due within 36 hours of the ship entering port; the invoice, the bill of lading and the certificates reach customs only with the declaration.</p></div>')

slide(f"""
{title("Kuwait sees a sea or air import only after it lands")}
{P.journey_axis()}
{journey_col(P.JX[0], P.JX[1] - 20, "Before shipment", TODAY_BEFORE, BAD, BAD_SOFT)}
{at(P.JX[1] + 20, 268, P.JX[2] - P.JX[1] - 40, f'<div style="height:560px;border-radius:20px;border:2px dashed {mix(BAD, .35)};background:{mix("#ffffff", .55)}">{AT_SEA_EMPTY}</div>')}
{journey_col(P.JX[2] + 20, P.JX[3], "After arrival", TODAY_AFTER, BAD, BAD_SOFT)}
{journey_band("hourglass", "Problems are found after landing, when they are slowest and dearest to fix. Demurrage runs from day 6: KD 10–20 a box a day.", BAD, BAD_SOFT)}
""", src="GCC Common Customs Law, Art. 30(e) (manifest within 36 hours of the ship entering port); KGAC Instruction 24/2026 (land pre-clearance, 13 May 2026); KGAC import workflow; PAFN Resolution 6/2023, Art. 54; Maersk Kuwait import tariff.")

# ================================================================================================= 5 costs
TRADER = [("KD 30–100", "The broker&#39;s fee per sea declaration; KD 15–50 by air and land; the data is keyed in from copies of the documents"),
          ("KD 10–20", "Demurrage per box per day after 5 free days; KD 40–80 after day 21"),
          ("KD 30", "Per discrepant presentation at the bank, while the supplier&#39;s payment waits"),
          ("Seized", "Food held or seized for a missing or wrong certificate, found only at the port")]
STATE = [("KD 2.4m", "A year for each 1% more customs revenue collected, on KD 240m a year assessed on scans nobody verified at their source"),
         ("KD 2.6bn", "Imports a year from GCC and Arab states, duty free only on a genuine certificate of origin"),
         ("+13%", "Egypt&#39;s customs revenue once documents came before the goods, as its single-window operator reported"),
         ("4 of 11", "FATF outcomes rated low in Kuwait&#39;s 2024 evaluation; unverified invoices are a laundering channel")]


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
""", src="Broker fees: published fee scales; Maersk Kuwait import tariff; RCL (8 Dec 2023) and Emirates Line local charges; NBK fee structure; PAFN Resolution 6/2023; customs revenue: Ministry of Finance via Times Kuwait (3 Apr 2024); imports by partner: UN Comtrade, Kuwait 2024; Egypt: WCO News 99 (2022); FATF mutual evaluation of Kuwait (2024).")

# ================================================================================================= 6 the platform
PLATFORM4 = [("users", "Every party on one platform", "Each sends its documents once; every party to the shipment that needs them uses them."),
             ("shield-check", "Checked before arrival", "Documents checked against each other, Kuwait&#39;s rules and import prices while the goods are at sea."),
             ("file-text", "Declaration and release", "The declaration is prepared from checked data; customs decides on release in its own system."),
             ("landmark", "Banks and payments", "Letters of credit and collections on the same checked set of documents.")]
DATA4 = [("scan-search", "Reading uploads", "AI reads each upload into fields; the sender confirms anything read with low confidence."),
         ("radar", "Risk signals", "Fixed rules flag a reused invoice, a duty-free claim without its certificate, a value far below import prices."),
         ("gauge", "Trade analysis", "Prices, countries, routes and parties for each shipment and across all shipments in Sila."),
         ("database", "Reports and dashboards", "For customs, the agencies, ministries, banks and importers, from each shipment&#39;s data.")]


def sol_card(head, rows, bg="#fff", border=CARD_LINE, dot=SEA_SOFT):
    return (f'<div class="card" style="padding:34px 38px;height:560px;background:{bg};border-color:{border}"><div class="h3" style="font-size:27px">{head}</div>'
            + "".join(f'<div style="margin-top:{28 if k == 0 else 24}px">{item(i, h, t, SEA, dot, size=50, hs=21, ls=18)}</div>' for k, (i, h, t) in enumerate(rows)) + '</div>')


slide(f"""
{title("Sila brings business and the state onto one platform")}
<div style="position:absolute;left:120px;top:196px;width:1680px;display:grid;grid-template-columns:1fr 1fr;gap:28px">
{sol_card("One platform", PLATFORM4)}
{sol_card("Data that can be trusted", DATA4, SEA_SOFT, mix(SEA, .2, SEA_SOFT), "#fff")}
</div>
{band(B + "Decisions stay with their owners:</b> customs, the agencies and the banks decide in their own systems. Every check is a fixed rule with its legal source, and gives the same result for the same documents.", y=790)}
""", src="The Sila platform in the form proposed for Kuwait.")

# ================================================================================================= 7 modules
MODULES = [("Shipment file", "Every party to the shipment", "One set of documents per shipment; what is missing and who sends it"),
           ("Document requests", "Any party", "A document asked of the party that issues it, by a link"),
           ("Reading and checks", "The sender, then every party", "Data read from each upload; documents checked against each other, the rules and import prices"),
           ("Declaration sheet", "Customs broker", "The declaration prepared from checked data, ready to file in the customs system"),
           ("Customs desk", "KGAC", "Shipments before arrival ranked by what the checks found; each post&#39;s monthly brief"),
           ("Inspection plan", "PAFN, PAI and the other approving authorities", "Inspection and sampling set while the goods are at sea"),
           ("Bank set", "Banks", "Examination under a credit, presentation under a collection, on the same set"),
           ("Electronic bill of lading", "Carrier, banks, importer", "Title handed over electronically; the delivery order against it"),
           ("Analytics", "State bodies and business", "Prices, routes and parties from real shipments"),
           ("Records and verification", "Customs, banks, courts", "Every act signed, chained and sealed; any document verified by its number")]
slide(f"""
{title("Ten modules on one set of shipment data")}
{table(["Module", "Who uses it", "What it produces"], MODULES, "300px 420px 1fr", rh=58, fs=17.5)}
""", src="The Sila platform: the modules in service, October 2026, in the form proposed for Kuwait.")

# ================================================================================================= 8 beside Kuwait's systems
SYSTEMS = [("KGAC and the customs system", "Declarations filed by licensed brokers; run by GCS under a 2005 build-operate-transfer contract", "The declaration prepared from checked data, with the documents from the parties that issued them"),
           ("The GCC customs link", "Declaration data between GCC customs, live since 2 January 2026", "Every other origin, in every mode"),
           ("KPA and shipping agents", "Port operations; delivery orders from 14 approved shipping agents", "The bill of lading and delivery order of each shipment"),
           ("The approving authorities", "PAFN, PAI, the Ministry of Health and 13 more: approvals and certificates for regulated goods", "The certificates in the shipment&#39;s set before arrival, beside the documents of the goods"),
           ("Customs brokers", "300–800 offices; KD 30–100 a sea declaration, KD 15–50 by air and land", "Checked data to file from, with nothing keyed in from scans"),
           ("Banks", "Credits, collections and guarantees, each in the bank&#39;s own portal", "The same checked set for examination or presentation")]
slide(f"""
{title("Sila works beside Kuwait’s systems")}
{table(["System", "What it does", "What Sila hands it"], SYSTEMS, "330px 1fr 1fr", rh=82, fs=17.5)}
{at(120, 808, 1680, f'<div class="card dark" style="padding:26px 36px;display:grid;grid-template-columns:330px 1fr;gap:36px;align-items:center">'
    f'<div style="font-size:24px;font-weight:600;color:#fff">Sila’s place</div>'
    f'<p style="font-size:19px;line-height:1.5;color:{PALE}">Sila brings a shipment’s documents from the parties to it, checks them before arrival and hands each system what it needs. Each system keeps its work and its decisions.</p></div>')}
""", src="KGAC; GCC customs link (2 Jan 2026); KPA; Kuwait’s customs tariff (approving authorities); broker fees: published fee scales; GCS, 2019 (the 2005 contract).")

# ================================================================================================= 9 how Sila runs
RUNS = [("server", "In Kuwait", "Hosted in Kuwait to government grade, with security controls and audit; personal data under CITRA&#39;s Data Privacy Protection Regulation."),
        ("languages", "Arabic first", "Every screen, e-mail and document in Arabic and English."),
        ("user-check", "Verified parties", "Each company is verified before it starts; each person signs in to their own account, with rights by role."),
        ("blocks", "No change to other systems", "The customs system, the agencies, KPA and the banks keep their systems; Sila hands them checked documents and data."),
        ("scale", "Fixed rules", "AI reads uploads into fields; every check is a fixed rule with its legal source, and the sender confirms anything uncertain."),
        ("landmark", "Decisions stay with their owners", "Customs, the agencies and the banks decide in their own systems; Sila records each decision with that body&#39;s reference.")]
slide(f"""
{title("How Sila runs")}
<div style="position:absolute;left:120px;top:196px;width:1680px;display:grid;grid-template-columns:repeat(3,1fr);gap:28px">
{"".join(f'<div class="card" style="padding:32px 34px;height:300px;display:flex;flex-direction:column">{bubble(i, 56)}<div class="h3" style="font-size:24px;margin-top:22px">{h}</div><p style="font-size:18.5px;line-height:1.45;color:{BODY};margin-top:10px">{t}</p></div>' for i, h, t in RUNS)}
</div>
""", src="The Sila platform in the form proposed for Kuwait; CITRA, Data Privacy Protection Regulation.")

# ================================================================================================= FOR THE STATE
divider("For the state", "More revenue, control before arrival and data for decisions",
        ["The state’s path and Sila’s place in it", "What KGAC, the banks and the agencies get", "Analytics for the state’s decisions", "Revenue, planning and control"])

# ================================================================================================= 11 the state's path
P.EVENTS = [("2 Jan 2026", "The GCC customs link goes live, carrying declaration data between GCC customs", "Every other origin, in every mode, checked before arrival"),
            ("13 May 2026", "Kuwait starts pre-clearing land imports (Instruction 24/2026)", "The same review for sea and air, at or before departure"),
            ("June 2026", "KGAC names pre-clearance, risk targeting and information-sharing as its agenda", "Shipments ranked by what the checks found; values and origin checked"),
            ("1 Aug 2026", "Saudi Arabia and Kuwait agree to exchange customs data at Al Khafji and Al Ruqai", "Built to work beside government links, not to compete with them"),
            ("Today", "No layer checks trade documents, sent by their issuers, before sea and air goods arrive", "One file per shipment, each document sent by its issuer and checked")]
slide(f"""
{title("Sila continues the state’s path to pre-arrival customs")}
{P.event_rows()}
""", src="GCC customs link (2 Jan 2026); KGAC Instruction 24/2026 (13 May 2026); KGAC at the WCO Council (Times Kuwait, 28 Jun 2026); Saudi–Kuwait customs link (TradeArabia, 1 Aug 2026).")

# ================================================================================================= 12 after landing -> before arrival
GOV_PAIRS = [("KGAC: customs value", ("Duty assessed on scans, after landing", "The declaration is keyed in from copies nobody verified at their source."),
                                     ("Value checked before arrival", "The invoice is checked against the transport document and import prices of the same goods while they are at sea.")),
             ("KGAC: origin", ("Duty-free claims taken on the certificate’s face", "KD 2.6bn of imports a year from GCC and Arab states, duty free only on a genuine certificate."),
                              ("Every duty-free claim backed by its certificate", "The certificate comes from its issuer and is checked against the invoice; the decision stays with KGAC.")),
             ("Banks", ("Invoices the bank cannot match with the goods", "Unverified invoices are a laundering channel; 4 of 11 FATF outcomes were rated low in 2024."),
                       ("Invoices from their issuers, in one set", "The bank sees the invoice, the transport document and the declaration of the paid shipment together.")),
             ("PAFN, PAI and the agencies", ("Control starts at the port", "Inspection and samples are set only after landing; a missing certificate is fetched from abroad while the goods wait."),
                                             ("Control planned before arrival", "Documents are visible while the goods are at sea; inspection and sampling are set in advance; the decision stays with the agency."))]


def gov_pairs(rh=132):
    out = [title("From checks after landing to control before arrival"),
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
    out.append(band(B + "No system changes:</b> the customs system and the agencies’ systems stay as they are; every decision stays with customs, the banks and the agencies.", OK, OK_SOFT, y=y0 + len(GOV_PAIRS) * (rh + gap) + 14))
    return "\n".join(out)


slide(gov_pairs(), src="KGAC import workflow; imports by partner: UN Comtrade, Kuwait 2024; FATF mutual evaluation of Kuwait (2024); PAFN Resolution 6/2023.")

# ================================================================================================= 13 the desks
GOV6 = [("eye", "Imports before arrival", "Ranked by what the checks found, at each post"),
        ("coins", "Value and origin", "The duty at stake on each shipment"),
        ("flask-conical", "Control planned", "Inspection and sampling set before arrival"),
        ("file-search", "Verify any document", "By its number or the copy received"),
        ("chart-no-axes-column", "A monthly brief", "For the head of each customs post"),
        ("monitor", "No change to the customs system", "Decisions stay in customs&#39; and the agencies&#39; systems")]
slide(f"""
{title("Customs and the agencies see each shipment and its risks in advance")}
{P.screen(120, 190, 975, "screen-customs-desk.jpg", "KGAC: shipments ranked before arrival", "A reused invoice, a duty-free claim that fails, weights that disagree", 2311 / 1274)}
{P.screen(1135, 190, 665, "screen-agency-plan.jpg", "Industry authority: the inspection plan", "Port inspection set while the goods are at sea", 1541 / 1246)}
<div style="position:absolute;left:120px;top:842px;width:1680px;display:grid;grid-template-columns:repeat(3,1fr);column-gap:28px;row-gap:22px">
{"".join(item(i, h, t, size=40, hs=18, ls=16) for i, h, t in GOV6)}
</div>
""", src="The Sila platform’s pre-arrival desk and agency plan, shown on sample shipments (companies invented).")

# ================================================================================================= 14 duty shortfall
VALUE3 = [("Undervalued invoice", "The invoice price is compared with import prices of the same goods; the gap is shown with the duty at stake."),
          ("Unproven preference", "A GCC or Greater Arab Free Trade Area preference without a valid certificate of origin shows before release."),
          ("Reused documents", "An invoice or bill of lading already presented on another shipment shows at once.")]
VALUE_GAIN = [("More duty collected", "Differences are found before release, not after it."),
              ("Fewer disputes", "Each document comes from the party responsible for it, and is checked before the goods arrive."),
              ("Customs decides", "The transaction value stays the basis of customs value (GCC Common Customs Law, WTO Valuation Agreement); the flag only points the officer to the shipment.")]
DECLARED, AT_PRICES, DUTY = 40_000, 95_000, .05


def flag_example():
    d1, d2 = DECLARED * DUTY, AT_PRICES * DUTY
    bar = lambda label, v, w, color: (f'<div style="margin-top:14px"><div class="row" style="justify-content:space-between;font-size:17px;color:{BODY}">'
                                      f'<span>{label}</span><span style="font-weight:600;color:{NAVY}">{v}</span></div>'
                                      f'<div style="height:12px;border-radius:6px;background:{LINE};margin-top:6px"><div style="height:12px;border-radius:6px;width:{w}%;background:{color}"></div></div></div>')
    chip = lambda t: f'<span style="font-size:15.5px;color:{NAVY};border:1px solid {CARD_LINE};border-radius:8px;padding:6px 12px;background:#fff">{t}</span>'
    return (f'<p style="font-size:16px;color:{MUTED};margin-bottom:10px">Example: a shipment on the officer’s desk</p>'
            f'<div class="card" style="padding:28px 30px">'
            f'<div style="font-size:15px;color:{MUTED};font-family:ui-monospace,monospace">SF-26-0412</div>'
            f'<div style="font-size:22px;font-weight:600;color:{NAVY};margin-top:2px">LED luminaires · China → Shuwaikh Port</div>'
            f'<div style="font-size:16px;color:{MUTED};margin-top:2px">Arrives in 9 days</div>'
            f'<div class="row" style="justify-content:space-between;align-items:center;margin-top:18px;padding:14px 16px;border-radius:12px;background:{BAD_SOFT}">'
            f'<span style="font-size:18px;font-weight:600;color:{BAD}">Price far below import prices</span>'
            f'<span style="font-size:18px;font-weight:600;color:{BAD}">KD {d2 - d1:,.0f} at stake</span></div>'
            f'<p style="font-size:17.5px;line-height:1.45;color:{BODY};margin-top:14px">The invoice price is far below the average price of the same goods imported into Kuwait.</p>'
            + bar("Duty on the declared value", f"KD {d1:,.0f}", round(d1 / d2 * 100), MUTED) + bar("Duty at import prices", f"KD {d2:,.0f}", 100, BAD)
            + f'<div class="row" style="gap:10px;margin-top:20px;flex-wrap:wrap">{chip("Checked before arrival")}{chip("Query to the importer")}{chip("Officer’s decision")}</div>'
            f'</div>')


slide(f"""
{title("Duty shortfalls show before the goods are released")}
{at(120, 200, 820, "".join(f'<div class="card" style="padding:22px 30px;margin-bottom:{0 if k == 2 else 14}px"><div class="h3" style="font-size:24px">{h}</div>'
                          f'<p style="font-size:19px;line-height:1.45;color:{BODY};margin-top:8px">{t}</p></div>' for k, (h, t) in enumerate(VALUE3)))}
{at(1000, 176, 800, flag_example())}
{at(120, 708, 1680, f'<div class="card dark" style="padding:28px 38px;display:grid;grid-template-columns:repeat(3,1fr);gap:44px">' + "".join(
    f'<div><div style="font-size:22px;font-weight:600;color:#fff">{h}</div><p style="font-size:18px;line-height:1.45;color:{PALE};margin-top:6px">{t}</p></div>' for h, t in VALUE_GAIN) + '</div>')}
""", src=f"Common Customs Law of the GCC States (customs value by the WTO Agreement on Customs Valuation); the common external tariff, 5%; Kuwait levies no VAT. The shipment is illustrative: KD {DECLARED:,} declared against KD {AT_PRICES:,} at import prices.")

# ================================================================================================= 15 analytics
ANALYTICS6 = [("coins", "Shipment prices", "Market prices for each product and country from real invoices; undervaluation, dumping and the effect of duties on prices.", "KGAC, Ministry of Commerce and Industry"),
              ("route", "Supply chains", "Country of origin, country of dispatch and route of each shipment; transshipment through third countries and duty evasion.", "KGAC, Public Authority for Industry"),
              ("network", "Links between parties", "Importers, suppliers, carriers and banks across all their shipments; front companies and repeated schemes.", "KGAC, Ministry of Commerce and Industry, Kuwait Financial Intelligence Unit"),
              ("calendar-check", "Forecasts", "Duty on shipments at sea weeks ahead; loads at ports, crossings and labs; supply of food and other critical goods.", "Ministry of Finance, KPA, PAFN"),
              ("gauge", "Modelling measures", "How a new duty or requirement affects volumes, prices, countries and revenue; once in force, its effect shows on each shipment in Sila.", "Ministry of Finance, the GCC customs union"),
              ("landmark", "Payments for imports", "Credits and collections against the goods that arrived; invoices that match no shipment.", "Central Bank of Kuwait, Kuwait Financial Intelligence Unit")]
HOW3 = [("Each shipment’s data", "The documents of each shipment in Sila, from the parties to it and checked before arrival."),
        ("Fixed rules on checked fields", "Every signal is a rule on confirmed fields and codes, with its source; the same data gives the same answer."),
        ("Access by mandate", "Each body sees the data its mandate covers; decisions stay with that body.")]


def analytics_card(icon, head, text, who):
    return (f'<div class="card" style="padding:24px 28px;height:252px;display:flex;flex-direction:column">'
            f'<div class="row" style="align-items:center;gap:14px">{bubble(icon, 44)}<div style="font-size:21px;font-weight:600;color:{NAVY}">{head}</div></div>'
            f'<p style="font-size:17.5px;line-height:1.42;color:{BODY};margin-top:12px">{text}</p>'
            f'<p style="font-size:15.5px;line-height:1.35;color:{SEA};font-weight:600;margin-top:auto;padding-top:10px;border-top:1px solid {LINE}">{who}</p></div>')


slide(f"""
{title("Import analytics: from a shipment’s price to a measure’s effect")}
<div style="position:absolute;left:120px;top:196px;width:1680px;display:grid;grid-template-columns:repeat(3,1fr);gap:20px 28px">
{"".join(analytics_card(*a) for a in ANALYTICS6)}
</div>
{at(120, 754, 1680, f'<div class="card dark" style="padding:26px 38px;display:grid;grid-template-columns:repeat(3,1fr);gap:44px">' + "".join(
    f'<div><div style="font-size:21px;font-weight:600;color:#fff">{h}</div><p style="font-size:17.5px;line-height:1.45;color:{PALE};margin-top:6px">{t}</p></div>' for h, t in HOW3) + '</div>')}
""", src="Sila’s analytics on the documents of the shipments in Sila; the bodies named by their mandates.")

# ================================================================================================= 16 pre-clearance for sea and air
NOW = [("truck", "Land: pre-cleared", "Since 13 May 2026 land imports are pre-cleared (Instruction 24/2026), and the GCC link carries declaration data between GCC customs."),
       ("ship", "Sea and air: after landing", "The broker keys the declaration in from scans after arrival; customs and the agencies see the documents for the first time then."),
       ("hourglass", "What sea and air still need", "Documents customs can trust: sent by the parties to the shipment and checked before departure, at every origin.")]
BRINGS = [("users", "Every party to the shipment", "Documents from the parties, in one set"),
          ("shield-check", "Checked before arrival", "Value, origin, documents against each other"),
          ("blocks", "Data for risk targeting", "On the World Customs Organization&#39;s data model"),
          ("lock", "Government grade", "Hosted in Kuwait, security controls, audit, Arabic first")]
slide(f"""
{title("Pre-clearance for sea and air needs reliable documents")}
<div style="position:absolute;left:320px;right:320px;top:208px;height:3px;background:linear-gradient(90deg,{LINE},{SEA})"></div>
{tl_point(320, "Jan 2026", "The GCC customs link carries declaration data between GCC customs")}
{tl_point(960, "May 2026", "Land imports pre-cleared (Instruction 24/2026)")}
{tl_point(1600, "Next", "Sea and air: KGAC names pre-clearance as its agenda", NAVY, True)}
<div style="position:absolute;left:120px;top:392px;width:1680px;display:grid;grid-template-columns:repeat(3,1fr);gap:24px">
{"".join(f'<div class="card" style="padding:28px 30px;height:256px"><div class="row" style="align-items:center;gap:14px">{bubble(i, 46)}<div class="h3" style="font-size:22px">{h}</div></div>'
         f'<p style="font-size:17.5px;line-height:1.45;color:{BODY};margin-top:14px">{t}</p></div>' for i, h, t in NOW)}
</div>
{at(120, 676, 1680, f'<div class="card dark" style="padding:30px 36px"><div style="font-size:23px;font-weight:600;color:#fff">What Sila gives pre-clearance</div>'
    '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:28px;margin-top:20px">'
    + "".join(f'<div>{ic(i, 30, PALE)}<div style="font-size:20px;font-weight:600;line-height:1.3;color:#fff;margin-top:14px">{h}</div><p style="font-size:17px;line-height:1.4;color:{PALE};margin-top:6px">{t}</p></div>' for i, h, t in BRINGS)
    + '</div></div>')}
""", src="GCC customs link (2 Jan 2026); KGAC Instruction 24/2026 (13 May 2026); KGAC at the WCO Council (Times Kuwait, 28 Jun 2026).")

# ================================================================================================= 17 other countries
CASES = [("Egypt", "Documents filed before loading, mandatory for sea freight since October 2021", [("16–29 → 3–9 days", "Time to release, by the national single window&#39;s operator (WCO News 99)"), ("+13%", "Customs revenue, by the same operator"), ("26 agencies, 30 ports", "Linked to the single window, by CargoX")]),
         ("Saudi Arabia", "FASAH, one window for every agency, and clearance within two hours", [("12 days → 2 hours", "Clearance time, 2017–2023, by ZATCA"), ("26 agencies", "Take part in two-hour clearance (2023)")]),
         ("Rwanda", "An electronic single window since 2012", [("11 days → 34 hours", "Import clearance time, 2012–2014 (ASYCUDA study)"), ("up to USD 18m", "Trade cost savings, by TradeMark Africa&#39;s estimate")])]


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
""", src="Egypt: WCO News 99 (2022), CargoX; Saudi Arabia: ZATCA, WCO report on clearance within two hours; Rwanda: ASYCUDA study, TradeMark Africa.")

# ================================================================================================= 18 what the state gains
VALUE6 = [("coins", "Revenue", "KD 2.4m", "a year for each 1% more customs revenue collected, on KD 240m a year", "Shortfalls found before release, with the amount at stake"),
          ("gauge", "Analytics", "Each shipment", "its prices, countries, routes and parties, from documents sent by their issuers", "Decisions rest on data from real shipments"),
          ("calendar-check", "Planning", "Before arrival", "duty on the shipments in Sila known while they are at sea; loads at ports, crossings and labs visible ahead", "Revenue and resources planned on actual data"),
          ("shield-check", "Control", "KD 2.6bn", "of imports a year duty free only on a genuine certificate of origin; each claim checked against its certificate", "Control before release, at every origin"),
          ("trending-up", "Trade", "1% of trade", "lost for each extra day goods wait, by the World Bank&#39;s study; in Egypt release fell from 16–29 days to 3–9", "Faster release without weaker control"),
          ("landmark", "Integrity", "4 of 11", "FATF outcomes rated low in Kuwait&#39;s 2024 evaluation; invoices in Sila come from their issuers", "Verified records for banks and supervisors")]
slide(f"""
{title("The state gains revenue, analytics and control over imports")}
<div style="position:absolute;left:120px;top:196px;width:1680px;display:grid;grid-template-columns:repeat(3,1fr);gap:22px 28px">
{"".join(value_card(*v) for v in VALUE6)}
</div>
{band(B + "Decisions stay with the state:</b> KGAC, the agencies, the banks and the government decide in their own systems; Sila records each decision with its reference.", OK, OK_SOFT, y=880)}
""", src="Customs revenue: Ministry of Finance via Times Kuwait (3 Apr 2024); imports by partner: UN Comtrade, Kuwait 2024; Djankov, Freund, Pham, Trading on Time (World Bank, 2006); Egypt: WCO News 99 (2022); FATF mutual evaluation of Kuwait (2024).")

# ================================================================================================= FOR IMPORTERS AND BROKERS
divider("For importers and brokers", "Fewer delays, lower costs, no retyping and documents that customs and banks trust",
        ["What importers get", "What brokers get", "One platform for every party to the shipment", "Errors found before the goods arrive",
         "Records everyone can rely on", "Weeks at sea become working time"])

# ================================================================================================= 20 importers
BIZ6 = [("timer", "Ready on arrival", "Before arrival", "the documents and approvals are complete and the declaration prepared while the goods are at sea", "Less storage and demurrage at the port"),
        ("banknote", "Filing cost", "KD 30 · KD 15", "a declaration by sea, and by air or land: the bottom of today&#39;s broker fees; the data is already checked", "A lower cost on each shipment"),
        ("anchor", "Demurrage", "KD 10–20", "a box a day after 5 free days; one container released ten days late pays KD 100–200", "No goods waiting in port for a document"),
        ("gauge", "Before the order", "Requirements", "for the goods, import prices of the same goods, and the supplier checked against registers and sanctions lists", "Supplier and price chosen on data"),
        ("landmark", "Banks and payments", "KD 30", "per discrepant presentation today; in Sila the bank works from the same checked set under a credit or a collection", "Faster settlement of the shipment"),
        ("shield-check", "Food and regulated goods", "Certificates", "in the file before departure; today a missing certificate is found at the port, and food can be seized for it", "No goods held for a document")]
slide(f"""
{title("Importers get fewer delays, lower costs and certainty")}
<div style="position:absolute;left:120px;top:196px;width:1680px;display:grid;grid-template-columns:repeat(3,1fr);gap:22px 28px">
{"".join(value_card(*v) for v in BIZ6)}
</div>
{band(B + "What Sila charges:</b> KD 10 to check a shipment before arrival, and KD 30 by sea or KD 15 by air and land for its declaration.", OK, OK_SOFT, y=880)}
""", src="Broker fees: published fee scales; Maersk Kuwait import tariff; NBK fee structure; PAFN Resolution 6/2023.")

# ================================================================================================= 21 brokers
BROKER = [("The broker chases the supplier, the forwarder and the shipping agent for documents, by e-mail, WhatsApp and phone.",
           "Each party sends its own documents into the file. Sila asks them, and chases whoever is late."),
          ("The declaration is retyped into the customs system from scans and photos.",
           "The declaration&#39;s values come ready to copy, from documents their senders confirmed."),
          ("Errors show up after filing, as queries from customs and the agencies.",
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
""", src="Sila for customs brokers: the broker’s desk, the declaration sheet and the filing package, on the platform in service (October 2026).")

# ================================================================================================= 22 ecosystem
P.SENDS = [("package", "Supplier abroad", "Invoice, packing list, certificate of origin"),
           ("ship", "Carrier or forwarder", "Bill of lading, air waybill or road consignment note; the delivery order"),
           ("landmark", "Bank", "The letter of credit; under a collection, presents the documents"),
           ("building-complex", "Importer", "Order, tariff codes, licences and approvals, its broker&#39;s appointment")]
P.USES = [("file-check", "Customs broker", "Prepares the declaration from checked documents before arrival"),
          ("shield-check", "KGAC", "Sees the shipment and what the checks found before arrival; decides in its own system"),
          ("flask-conical", "PAFN, PAI and the agencies", "See the documents of regulated goods; plan control in advance"),
          ("landmark", "Bank", "Examines the documents under a credit, presents them under a collection; the decision is the bank&#39;s"),
          ("building-complex", "Importer", "Sees where each document is and what is missing")]
SYNERGY = [("file-check", "One set per shipment", "The declaration, the bank&#39;s examination and customs&#39; control rest on the same data."),
           ("globe", "Any mode, any country", "By sea, air and land, from any country."),
           ("banknote", "Any terms of payment", "Advance, open account, collection, credit; the bank joins when it is part of the shipment.")]
slide(f"""
{title("Every party to the shipment works on one platform")}
{P.ecosystem()}
<div style="position:absolute;left:120px;top:832px;width:1680px;display:grid;grid-template-columns:repeat(3,1fr);gap:28px">
{"".join(f'<div class="card" style="padding:22px 26px;background:{SEA_SOFT};border-color:{mix(SEA, .2, SEA_SOFT)}">{item(i, h, t, SEA, "#fff", 44, 20, 17)}</div>' for i, h, t in SYNERGY)}
</div>
""", src="The Sila platform in service, October 2026: end-to-end shipments by sea (credit and collection), air and land; requests for documents by link, release on consent, the declaration sheet and the bank’s set.")

# ================================================================================================= 23 checks
CHECK3 = [("copy", "Documents against each other", ["Weight, packages and value in the invoice, packing list and transport document",
                                                    "Parties, ports and dates across every document of the shipment", "Amount, dates and documents against the terms of the credit"]),
          ("book-open", "Requirements for the goods", ["Tariff code, duty, bans and the approvals each line needs",
                                                       "Country of origin and the right to a GCC or Greater Arab Free Trade Area preference", "Price against import prices of the same goods"]),
          ("search", "Authenticity", ["An invoice or bill of lading already used on another shipment", "The export declaration of the country of dispatch against the invoice",
                                      "Parties to the shipment against sanctions lists"])]
slide(f"""
{title("Errors and violations show before the goods arrive")}
<div style="position:absolute;left:120px;top:196px;width:1680px;display:grid;grid-template-columns:repeat(3,1fr);gap:28px">
{"".join(f'<div class="card" style="padding:34px 34px 30px"><div class="row" style="align-items:center;gap:16px">{bubble(i, 56)}<div class="h3" style="font-size:24px">{h}</div></div>'
         + "".join(tick(t, OK, 20, BODY, 22) for t in lines) + '</div>' for i, h, lines in CHECK3)}
</div>
{at(120, 640, 1680, '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:28px">' + "".join(
    f'<div style="padding:0 6px">{item(i, h, t, size=52, hs=21, ls=18)}</div>' for i, h, t in [
        ("scan-search", "AI reads the uploads", "It turns each document into fields; the sender confirms anything read with low confidence."),
        ("scale", "Rules written from the law", "The same documents give the same result; customs sees the result and the rule behind it."),
        ("refresh-cw", "Rules kept current", "Changes to the law and the tariff are tracked every week and become a new version of the rule.")]) + '</div>')}
{at(120, 800, 1680, f'<div class="card" style="padding:28px 34px;display:flex;align-items:center;gap:20px;background:{SEA_SOFT};border-color:{mix(SEA, .2, SEA_SOFT)}">{ic("circle-check", 30, OK)}'
    f'<p style="font-size:21px;color:{NAVY}">The sender sees the difference at once and sends a corrected document before the goods arrive; whoever had the earlier version sees what changed.</p></div>')}
""", src="Sila’s rules core; for Kuwait: the GCC common external tariff as Kuwait applies it, the approving authorities’ requirements (PAFN Resolution 6/2023 and others), and GCC and GAFTA origin rules.")

# ================================================================================================= 24 records
P.CHAIN = [("file-plus", "Sent", "By its issuer"), ("hash", "Fingerprinted", "On arrival"), ("file-pen-line", "Signed", "Every binding act"),
           ("link", "Chained", "Events in order"), ("blocks", "Sealed", "In batches, for a public chain"), ("badge-check", "Verified", "By anyone, by number or copy")]
PROOF = [("shield-check", "For customs", "By a document&#39;s number or the copy received: who sent it, and whether it has changed since."),
         ("gavel", "For banks and courts", "The record shows who signed what, and when; electronic signatures as Kuwait&#39;s Electronic Transactions Law provides."),
         ("user-check", "For every party", "Counterparties screened against sanctions lists whenever a list changes; the importer is verified before it starts.")]
slide(f"""
{title("Every document and every act on Sila can be proven")}
{P.chain_strip()}
<div style="position:absolute;left:120px;top:500px;width:1680px;display:grid;grid-template-columns:repeat(3,1fr);gap:28px">
{"".join(f'<div class="card" style="padding:36px 36px;height:290px;display:flex;flex-direction:column">{bubble(i, 60)}<div class="h3" style="font-size:25px;margin-top:22px">{h}</div><p class="line" style="font-size:19px;margin-top:10px">{t}</p></div>' for i, h, t in PROOF)}
</div>
{at(120, 850, 1680, f'<p style="font-size:21px;line-height:1.5;color:{BODY}">No record can be changed or deleted unnoticed: each is chained to those before it, and sealing on a public blockchain protects them even from Sila. The evidence outlives any one system.</p>')}
""", src="The Sila platform: evidence ledger, Merkle batches and their sealing, open verification, signatures and daily sanctions screening; Kuwait Law 20/2014 on Electronic Transactions.")

# ================================================================================================= 25 weeks at sea
WITH_BEFORE = [("list-checks", "Requirements known at order", "Bans, restrictions and approvals for each tariff code are known before shipment."),
               ("send", "Documents from each party", "The supplier, carrier and bank send their documents to the shipment; each is checked as it arrives."),
               ("undo-2", "Errors fixed by their sender", "It sees the difference at once and sends a corrected document.")]
WITH_AT_SEA = [("shield-check", "KGAC sees the shipment", "Documents and what the checks found; decisions in its own system."),
               ("flask-conical", "The agencies plan control", "Inspection or sampling set while the goods are at sea."),
               ("landmark", "The bank works from the same set", "Examination under a credit, presentation under a collection."),
               ("file-search", "What is missing is asked for early", "A certificate not in the file is sent by the supplier before arrival.")]
WITH_ARRIVAL = [("file-text", "The declaration is ready", "The broker prepares it from checked documents, with no keying, and files it on arrival."),
                ("badge-check", "Customs decides", "The documents were checked in advance; the release decision stays with customs.")]
slide(f"""
{title("With Sila, the weeks at sea become working time")}
{P.journey_axis(sea_label="At sea: every party is already at work", sea_color=SEA)}
{journey_col(P.JX[0], P.JX[1] - 20, "Before shipment", WITH_BEFORE, OK, OK_SOFT)}
{journey_col(P.JX[1] + 20, P.JX[2] - 20, "At sea", WITH_AT_SEA, SEA, "#ffffff", style=f"background:{SEA_SOFT};border:2px solid {mix(SEA, .45, SEA_SOFT)}")}
{journey_col(P.JX[2] + 20, P.JX[3], "On arrival", WITH_ARRIVAL, OK, OK_SOFT)}
{journey_band("globe", "In Egypt a shipment whose documents were filed before loading can take the green lane with immediate release. Time to release fell from 16–29 days to 3–9, the national single window’s operator reported in WCO News.", OK, OK_SOFT)}
""", src="The Sila platform: the shipment, its checks, and the desks of customs, the agencies and banks; Egypt: CargoX ACI help centre; WCO News 99 (2022).")

# ================================================================================================= ECONOMICS
divider("Economics", "What Sila charges and what it earns",
        ["Egypt: the reference for the price", "Prices and revenue for each 1% of import files", "Revenue and growth, 2027–2035"])

# ================================================================================================= 27 Egypt
EG = [("Egypt, sea freight: paid filings a year", 425, "≈ 425k", NAVY, FAINT),
      ("Kuwait, every mode: import files a year", 490, "≈ 490k", SEA, SEA)]
eg_bars = "".join(f'<div style="margin-top:{24 if k else 30}px"><div style="font-size:19px;color:{BODY}">{lab}</div><div class="row" style="align-items:center;gap:18px;margin-top:8px">'
                  f'<div style="width:{v / 490 * 560:.0f}px;height:46px;border-radius:10px;background:{c}"></div><span style="font-size:24px;font-weight:600;color:{tc}">{t}</span></div></div>'
                  for k, (lab, v, t, tc, c) in enumerate(EG))
EG_COVERS = ["Each sea shipment’s documents are filed and checked before loading; a filing costs USD 160–175, of which CargoX’s share is USD 31–35.",
             "Sila’s check, KD 10 a shipment, equals that share (KD 9.5–10.8).",
             "Egypt’s channel is linked to NAFEZA, its national single window: customs sees the shipment before it is loaded."]
slide(f"""
{title("Egypt: the reference for the price and its effect")}
<div style="position:absolute;left:120px;top:196px;width:1680px;display:grid;grid-template-columns:repeat(4,1fr);gap:24px">
 {stat("Oct 2021", "Filing before loading", "Sea; air from 1 January 2026", 48)}
 {stat("≈ 425k", "Paid sea filings a year", "Estimate from CargoX’s reporting", 48)}
 {stat("USD 31–35", "CargoX’s share of each filing", "Of USD 160–175 paid for a filing", 48)}
 {stat("16–29 → 3–9", "Days to release", "WCO News; customs revenue +13%", 48)}
</div>
{at(120, 470, 980, f'<div class="card" style="padding:30px 38px;height:470px;display:flex;flex-direction:column"><div class="h3" style="font-size:25px">Egypt and Kuwait: the scale</div>{eg_bars}'
    f'<p style="font-size:18px;line-height:1.45;color:{NAVY};margin-top:auto;padding-top:16px;border-top:1px solid {LINE}">Kuwait has about as many import files, in every mode, as Egypt has paid sea filings: {N / 425_000:.2f} times as many.</p></div>')}
{at(1140, 470, 660, f'<div class="card dark" style="padding:34px 38px;height:470px;display:flex;flex-direction:column"><div style="font-size:25px;font-weight:600;color:#fff">What the price covers</div>'
    + "".join(f'<p style="font-size:19px;line-height:1.45;color:#dbe7f6;margin-top:{20 if k == 0 else 14}px">{t}</p>' for k, t in enumerate(EG_COVERS))
    + f'<p style="font-size:19px;line-height:1.45;color:#fff;font-weight:500;margin-top:auto;padding-top:20px;border-top:1px solid {RULE_DARK}">At that price, the check on all of Kuwait’s import files is {kd(PER1_CHECK * 100)} a year.</p></div>')}
""", src="CargoX ACI, price list and help centre; WCO News 99 (2022); Kuwait’s import files: estimate from containers (KPA), air cargo (DGCA) and trucks. Dinar amounts at KD 1 = USD 3.25.")

# ================================================================================================= 28 each 1%
PRICES = [("Check before arrival", "KD 10", "a shipment", "Every document of the shipment read and checked against each other, the rules and import prices.", "Reference: CargoX’s share of one Egyptian filing: USD 31–35"),
          ("Declaration", "KD 30 · KD 15", "by sea · by air and land", "Prepared from checked data, nothing keyed in from scans, and filed in the customs system by a licensed broker.", "Reference: the bottom of today’s broker fees: KD 30–100 by sea, KD 15–50 otherwise"),
          ("Free", "KD 0", "", "Joining for every party to a shipment, the broker’s desk, the desks of customs and the agencies, verifying a document by its number.", "")]


def price_table():
    rows = "".join(f'<div style="display:grid;grid-template-columns:250px 250px 1fr;gap:28px;align-items:center;padding:24px 30px;{"border-top:1px solid " + LINE if k else ""}">'
                   f'<div style="font-size:21px;font-weight:600;color:{NAVY}">{name}</div>'
                   f'<div><div class="num" style="font-size:36px;color:{NAVY}">{big}</div><div style="font-size:15.5px;color:{MUTED};margin-top:2px">{unit}</div></div>'
                   f'<div><p style="font-size:17.5px;line-height:1.42;color:{BODY}">{what}</p>'
                   + (f'<p style="font-size:15.5px;line-height:1.4;color:{MUTED};margin-top:8px">{ref}</p>' if ref else "") + '</div></div>'
                   for k, (name, big, unit, what, ref) in enumerate(PRICES))
    foot = (f'<div style="padding:18px 30px;background:{SEA_SOFT};font-size:17px;line-height:1.45;color:{NAVY}">Charged to the importer, per shipment. Storage, port and terminal charges, '
            'demurrage and customs duties are not Sila’s.</div>')
    return at(120, 196, 1100, f'<div class="card" style="padding:0;overflow:hidden">{rows}{foot}</div>')


def per1_card():
    part = lambda head, big, line, all_: (f'<div style="padding:22px 0;border-top:1px solid {mix(SEA, .2, SEA_SOFT)}"><div style="font-size:18px;font-weight:600;color:{NAVY}">{head}</div>'
                                          f'<div class="num" style="font-size:44px;color:{NAVY};margin-top:6px">{big}</div>'
                                          f'<p style="font-size:16.5px;line-height:1.4;color:{BODY};margin-top:4px">{line}</p>'
                                          f'<p style="font-size:16.5px;line-height:1.4;color:{BODY};margin-top:2px">{all_}</p></div>')
    files1 = N // 100
    return at(1260, 196, 540, f'<div class="card" style="padding:30px 34px;background:{SEA_SOFT};border-color:{mix(SEA, .2, SEA_SOFT)}">'
                              f'<div style="font-size:21px;font-weight:600;color:{NAVY};margin-bottom:10px">For each 1% of import files</div>'
                              + part("Checks, KD 10 each", f"KD {PER1_CHECK * 1000:.0f}k", f"a year for each 1%: {files1:,} shipments", f"All {N // 1000}k: <b>{kd(PER1_CHECK * 100)} a year</b>")
                              + part("Declarations, KD 30 or KD 15", f"KD {PER1_DECL * 1000:.0f}k", f"a year for each 1%: {files1:,} shipments, 40% by sea", f"All {N // 1000}k: <b>{kd(PER1_DECL * 100)} a year</b> at the market’s lowest price")
                              + '</div>')


slide(f"""
{title(f"Each 1% of import files: checks KD {PER1_CHECK * 1000:.0f}k, declarations KD {PER1_DECL * 1000:.0f}k")}
{price_table()}
{per1_card()}
""", src="Egypt: CargoX, price list and help centre; broker fees: published fee scales; Kuwait’s import files: estimate from containers (KPA), air cargo (DGCA) and trucks (sea 195k, air 125k, land 170k).")

# ================================================================================================= 29 revenue
def plan_table(x=120, y=420, lab=330, bh=170):
    cw = (1680 - lab) / len(YEARS)
    grid = f"display:grid;grid-template-columns:{lab}px repeat({len(YEARS)},{cw:.1f}px);align-items:center"
    row = lambda name, cells, strong=False: (
        f'<div style="{grid};height:44px;border-top:{2 if strong else 1}px solid {NAVY if strong else LINE}">'
        f'<div style="font-size:{18 if strong else 17}px;font-weight:{600 if strong else 500};color:{NAVY}">{name}</div>'
        + "".join(f'<div style="text-align:center;font-size:{19 if strong else 17.5}px;font-weight:{600 if strong else 400};color:{NAVY if strong else BODY}">{c}</div>' for c in cells) + '</div>')
    vmax = max(TOTAL_R)
    swatch = lambda c: f'<span style="display:inline-block;width:14px;height:14px;border-radius:3px;background:{c};margin-right:8px;vertical-align:-1px"></span>'
    bars = (f'<div style="{grid};align-items:end;height:{bh + 44}px">'
            f'<div style="font-size:16px;line-height:1.6;color:{MUTED};align-self:end;padding-bottom:6px">Revenue, KD m a year<br>{swatch(SEA)}Declarations<br>{swatch("#5481c2")}Checks</div>'
            + "".join(f'<div style="display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%">'
                      f'<div style="font-size:16px;font-weight:600;color:{NAVY};margin-bottom:6px">{k2(a + b_)}</div>'
                      f'<div style="width:46px;display:flex;flex-direction:column-reverse">'
                      f'<div style="height:{a / vmax * bh:.0f}px;background:#5481c2"></div><div style="height:{b_ / vmax * bh:.0f}px;background:{SEA};border-radius:4px 4px 0 0"></div></div></div>'
                      for a, b_ in zip(CHECK_R, DECL_R)) + '</div>')
    head = f'<div style="{grid};height:34px"><div></div>' + "".join(f'<div style="text-align:center;font-size:17px;font-weight:600;color:{MUTED}">{yr}</div>' for yr in YEARS) + '</div>'
    pc = lambda v: f"{v:g}%"
    body = (bars + head + row("Checked, of import files", [pc(s) for s in CHECKED]) + row("Checks, KD m", [k2(v) for v in CHECK_R])
            + row("Filed, of import files", [pc(s) for s in FILED]) + row("Declarations, KD m", [k2(v) for v in DECL_R])
            + row("Total, KD m", [k2(v) for v in TOTAL_R], strong=True))
    return at(x, y, 1680, body)


slide(f"""
{title(f"Revenue grows from {kd(R27)} in 2027 to {kd(R35)} in 2035")}
<div style="position:absolute;left:120px;top:192px;width:1680px;display:grid;grid-template-columns:repeat(4,1fr);gap:24px">
 {stat(kd(R30), "Revenue in 2030", "16% checked, 8% filed", 44)}
 {stat(kd(R35), "Revenue in 2035", "31% checked, 15.5% filed", 44)}
 {stat(kd(RSUM), "Revenue, 2027–2035", "Before costs, in 2026 prices", 44)}
 {stat(f"{CAGR * 100:.0f}%", "Average growth a year", "2027 to 2035", 44)}
</div>
{plan_table()}
{at(120, 966, 1680, f'<p style="font-size:16px;line-height:1.5;color:{BODY}">Each stream has its own share of Kuwait’s ≈ 490,000 import files a year, held flat. Declarations need a customs broker licence, as any declarant in Kuwait does. Exports, banks and other countries’ imports are not included.</p>')}
""", src="Kuwait’s import files: estimate from containers (KPA), air cargo (DGCA) and trucks; prices: CargoX price list, published broker fee scales. Dinar amounts at KD 1 = USD 3.25.")

# ================================================================================================= render
EMPH = f".emph{{background:{SEA_SOFT};border-color:{mix(SEA, .22, SEA_SOFT)}}}"


def light(body):
    """no white or pale type on dark anywhere: the dark boxes become light emphasised ones with dark type"""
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
    print(len(SLIDES), "slides;", "revenue", [round(v, 2) for v in TOTAL_R], "sum", round(RSUM, 2), "cagr", round(CAGR, 3))
