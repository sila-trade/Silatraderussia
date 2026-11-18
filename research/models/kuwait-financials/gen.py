import m2
from m2 import YEARS, FX
out = {n: m2.run(p) for n, p in m2.SC.items()}
SY = [2027, 2028, 2029, 2030, 2031, 2033, 2035, 2040]
k = lambda x: f"{x/1000:,.0f}" if abs(x) >= 500 or x == 0 else (f"{x/1000:,.1f}" if abs(x) >= 50 else "0")
def kk(x): 
    v = round(x / 1000)
    return f"{v:,}" if v >= 0 else f"−{abs(v):,}"
def m1(x):
    v = round(x / 1e6, 1) + 0.0
    if v == 0: return "0.0"
    return f"{v:.1f}" if v >= 0 else f"−{abs(v):.1f}"
def m2f(x):
    v = round(x / 1e6, 2) + 0.0
    if v == 0: return "0.00"
    return f"{v:.2f}" if v >= 0 else f"−{abs(v):.2f}"
NAMES = {
 "S1 Premium broker seats": "S1 premium broker seats",
 "S1 Company plans": "S1 company plans",
 "S1 Exception fees": "S1 exception fees",
 "S2 Importer file fee (net of broker share)": "S2 importer fast-lane file fee (net of the broker's 20%)",
 "S2 Bank and insurer verification": "S2 bank and insurer verification",
 "S2 KGAC desk and analytics service fee": "S2 KGAC desk and analytics fee",
 "S3 Electronic delivery orders, sea": "S3 electronic delivery orders, sea",
 "S3 Air cargo release": "S3 air cargo release",
 "S3 Gate and truck appointments (net of terminal share)": "S3 gate and truck appointments (net of the terminal's 40%)",
 "S3 eBL receipt and surrender": "S3 eBL receipt and surrender",
 "S3 Participant subscriptions": "S3 participant subscriptions",
 "S4 Window role: share of declaration fees": "S4 window role: share of declaration fees",
 "S4 Window role: share of agency permit fees": "S4 window role: share of permit fees",
}
for n, o in out.items():
    print(f"\n#### {n}: units (thousands)\n")
    print("| Units (k) | " + " | ".join(map(str, SY)) + " |")
    print("|---|" + "---:|" * len(SY))
    print("| Volume index | " + " | ".join(f"{m2.vol_index(o['p'], y):.3f}" for y in SY) + " |")
    print("| Shipment files in Sila (imports + exports) | " + " | ".join(f"{o['files'][y]:,.0f}" for y in SY) + " |")
    for name in ("S2 Importer file fee (net of broker share)", "S2 Bank and insurer verification", "S3 Electronic delivery orders, sea", "S3 Air cargo release", "S3 Gate and truck appointments (net of terminal share)", "S3 eBL receipt and surrender", "S4 Window role: share of declaration fees"):
        if all(o["U"][name][y] == 0 for y in SY): continue
        lab = {"S2 Importer file fee (net of broker share)": "Paid fast-lane files", "S2 Bank and insurer verification": "Bank and insurer sets checked",
               "S3 Electronic delivery orders, sea": "Electronic delivery orders", "S3 Air cargo release": "Air releases",
               "S3 Gate and truck appointments (net of terminal share)": "Gate and truck appointments", "S3 eBL receipt and surrender": "eBLs received",
               "S4 Window role: share of declaration fees": "Declarations through the window"}[name]
        print(f"| {lab} | " + " | ".join(f"{o['U'][name][y]:,.1f}" for y in SY) + " |")
    print("| Company plans (number) | " + " | ".join(f"{o['U']['S1 Company plans'][y]*1000:,.0f}" for y in SY) + " |")
    print("| Subscribed participant firms (number) | " + " | ".join(f"{o['U']['S3 Participant subscriptions'][y]*1000:,.0f}" for y in SY) + " |")
    print(f"\n#### {n}: revenue (KD thousand)\n")
    print("| KD thousand | " + " | ".join(map(str, SY)) + " |")
    print("|---|" + "---:|" * len(SY))
    for name, lab in NAMES.items():
        if all(o["R"][name][y] == 0 for y in YEARS): continue
        print(f"| {lab} | " + " | ".join(kk(o['R'][name][y]) for y in SY) + " |")
    print("| **Total revenue** | " + " | ".join(f"**{kk(o['rev'][y])}**" for y in SY) + " |")
    print("| of which needs a government decision | " + " | ".join(kk(sum(o['R'][x][y] for x in o['R'] if x.startswith(('S2 Importer', 'S2 KGAC', 'S4')) or (n == 'Aggressive' and x.startswith(('S3 Electronic', 'S3 Air', 'S3 Gate'))))) for y in SY) + " |")
    print(f"\n#### {n}: costs and cash (KD thousand)\n")
    print("| KD thousand | " + " | ".join(map(str, SY)) + " |")
    print("|---|" + "---:|" * len(SY))
    for lab, v in o["plat_lines"].items():
        print(f"| {lab} | " + " | ".join(kk(v[y]) for y in SY) + " |")
    print("| **Platform cost (stages 1–3)** | " + " | ".join(f"**{kk(o['plat'][y])}**" for y in SY) + " |")
    if any(o["w_opex"][y] for y in YEARS):
        print("| Window-role running cost | " + " | ".join(kk(o['w_opex'][y]) for y in SY) + " |")
    print("| **EBITDA** | " + " | ".join(f"**{kk(o['ebitda'][y])}**" for y in SY) + " |")
    if any(o["w_capex"][y] for y in YEARS):
        print("| Window capex and bond cash | " + " | ".join(kk(-o['w_capex'][y]) for y in SY) + " |")
    print("| Free cash flow (after receivable lags) | " + " | ".join(kk(o['fcf'][y]) for y in SY) + " |")
    print("| Cumulative cash (from Q4 2026) | " + " | ".join(kk(o['cum'][y]) for y in SY) + " |")
    print("| Headcount, platform (year-end) | " + " | ".join(str(sum(o['hc'][y].values())) for y in SY) + " |")
    if any(o["w_hc"][y] for y in YEARS):
        print("| Headcount, window build and operations | " + " | ".join(str(o['w_hc'][y]) for y in SY) + " |")
print("\n#### Annual P&L and cash, KD m\n")
yrs = list(range(2027, 2041))
print("| KD m | " + " | ".join(map(str, yrs)) + " |")
print("|---|" + "---:|" * len(yrs))
for n, o in out.items():
    print(f"| **{n[0]}** revenue | " + " | ".join(m2f(o['rev'][y]) for y in yrs) + " |")
    print(f"| {n[0]} EBITDA | " + " | ".join(m2f(o['ebitda'][y]) for y in yrs) + " |")
    if any(o["w_capex"][y] for y in yrs):
        print(f"| {n[0]} window capex and bond | " + " | ".join(m2f(-o['w_capex'][y]) for y in yrs) + " |")
    print(f"| {n[0]} cumulative cash | " + " | ".join(m1(o['cum'][y]) for y in yrs) + " |")
