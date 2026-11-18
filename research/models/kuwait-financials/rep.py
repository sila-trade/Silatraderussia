import copy, m2
from m2 import YEARS, FX, npv
SHOW = [2027, 2028, 2029, 2030, 2031, 2033, 2035, 2040]
k = lambda x: f"{x/1000:,.0f}"
mm = lambda x: f"{x/1e6:,.2f}"
out = {n: m2.run(p) for n, p in m2.SC.items()}

def peak_to(o, y1=2035):
    return -min(0.0, min(o["cum"][y] for y in YEARS if y <= y1))

def ev2035(o, lo=6, hi=10, r=0.10):
    """platform: EV/EBITDA lo-hi if platform EBITDA>0 else 1-2x platform revenue; plus remaining-term DCF of the window role."""
    pe, pr = o["plat_ebitda"][2035], o["plat_rev"][2035]
    plat = (lo * pe, hi * pe) if pe > 0 else (1 * pr, 2 * pr)
    cf = m2.w_cf(o); rest = {y: v for y, v in cf.items() if y > 2035}
    w = npv(rest, r, 2035) if rest else 0.0
    return plat[0] + w, plat[1] + w, w, plat

for n, o in out.items():
    p = o["p"]
    print(f"\n===== {n} =====")
    print("files (k):", {y: round(o['files'][y], 1) for y in SHOW}, "import files", {y: round(o['files_imp'][y], 1) for y in SHOW})
    print("vol index:", {y: round(m2.vol_index(p, y), 3) for y in SHOW})
    print("UNITS (k)")
    for name in o["U"]:
        print("  ", name, [round(o["U"][name][y], 1) for y in SHOW])
    print("REVENUE (KD k)")
    for name in o["R"]:
        print("  ", name, [k(o["R"][name][y]) for y in SHOW])
    for st in ("S1", "S2", "S3", "S4"):
        print("  ", st, [k(o["stage"][st][y]) for y in SHOW])
    print("   TOTAL", [k(o["rev"][y]) for y in SHOW])
    print("COST LINES (KD k)")
    for kk, v in o["plat_lines"].items():
        print("  ", kk, [k(v[y]) for y in SHOW])
    print("   platform total", [k(o["plat"][y]) for y in SHOW])
    print("   window opex", [k(o["w_opex"][y]) for y in SHOW])
    print("   EBITDA", [k(o["ebitda"][y]) for y in SHOW])
    print("   platform EBITDA", [k(o["plat_ebitda"][y]) for y in SHOW])
    print("   window capex+bond", [k(o["w_capex"][y]) for y in SHOW])
    print("   FCF", [k(o["fcf"][y]) for y in SHOW])
    print("   cum", [k(o["cum"][y]) for y in SHOW])
    print("   headcount platform (year-end)", [sum(o["hc"][y].values()) for y in SHOW], "window", [o["w_hc"][y] for y in SHOW])
    print("   fte avg", [round(o["fte_avg"][y], 1) for y in SHOW])
    print("ANNUAL 2027-2045 (KD m): rev / ebitda / capex / fcf / cum")
    for lab, key in (("rev", "rev"), ("ebitda", "ebitda"), ("capex", "w_capex"), ("fcf", "fcf"), ("cum", "cum")):
        print("  ", lab, " | ".join(f"{o[key][y]/1e6:.1f}" for y in range(2027, 2046)))
    s = m2.summary(o)
    ev = ev2035(o)
    pk = peak_to(o)
    print(f"peak to 2035 {mm(pk)} (${pk*FX/1e6:.1f}m), peak to 2050 {mm(s['peak'])} in {s['peak_year']}, EBITDA BE {s['be']}, platform BE {s['plat_be']}, cum positive {s['cum_pos']}")
    print(f"cum 2029 {mm(o['cum'][2029])} 2030 {mm(o['cum'][2030])} 2031 {mm(o['cum'][2031])} 2035 {mm(o['cum'][2035])} 2040 {mm(o['cum'][2040])} 2045 {mm(o['cum'][2045])}")
    print(f"burn after 2035: EBITDA 2036 {mm(o['ebitda'][2036])}, 2040 {mm(o['ebitda'][2040])}")
    n25 = m2.company_npv(o, 0.25); n12 = m2.company_npv(o, 0.12)
    n12tv = m2.company_npv(o, 0.12, tv_mult=6); n25tv = m2.company_npv(o, 0.25, tv_mult=6)
    print(f"NPV25 {mm(n25)} NPV12 {mm(n12)} with 6x TV on platform EBITDA 2050: {mm(n25tv)} / {mm(n12tv)}")
    tax = m2.tax_cf(o)
    fcf_t = {y: o['fcf'][y] - tax[y] for y in YEARS}
    print(f"post-tax NPV25 {mm(npv(fcf_t,0.25,2026)-p['stage0'])} NPV12 {mm(npv(fcf_t,0.12,2026)-p['stage0'])} total tax 2027-50 {mm(sum(tax.values()))}")
    print(f"EV2035 {mm(ev[0])}-{mm(ev[1])} (window DCF {mm(ev[2])}, platform {mm(ev[3][0])}-{mm(ev[3][1])}); MOIC on peak {ev[0]/pk:.2f}-{ev[1]/pk:.2f}")
    for evx in (ev[0], ev[1]):
        cfs = [-p['stage0']] + [o['fcf'][y] for y in range(2027, 2036)]
        cfs[-1] += evx
        r = m2.irr(cfs)
        print("   IRR to 2035 exit at", mm(evx), ":", None if r is None else round(r * 100, 1))
    print("2035 margin", round(o['ebitda'][2035] / o['rev'][2035] * 100, 1) if o['rev'][2035] else None)
    print("coverage platform rev/platform cost 2027-31,35:", [round(o['plat_rev'][y] / o['plat'][y] * 100) for y in (2027, 2028, 2029, 2030, 2031, 2033, 2035)])
    print("platform cost per file 2031", round(o['plat'][2031] / (o['files'][2031] * 1000), 1), "S1-3 rev per file 2031", round(o['plat_rev'][2031] / (o['files'][2031] * 1000), 2),
          "2035", round(o['plat'][2035] / (o['files'][2035] * 1000), 1), round(o['plat_rev'][2035] / (o['files'][2035] * 1000), 2))
    cf = m2.w_cf(o)
    if cf:
        W = p['W']
        print(f"WINDOW: NPV10 at award {mm(npv(cf,0.10,W['award']))}, NPV at 2026 25% {mm(npv(cf,0.25,2026))}, 2035 contribution {mm(o['stage']['S4'][2035]-o['w_opex'][2035])}, fees per decl {W['fee']*W['share']}")
