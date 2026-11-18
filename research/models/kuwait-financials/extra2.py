import copy, m2, sens2 as S
from m2 import YEARS, FX, npv, ramp
mm = lambda x: f"{x/1e6:,.2f}"
out = {n: m2.run(p) for n, p in m2.SC.items()}
TAG = {"S1 Premium broker seats": "none", "S1 Company plans": "none", "S1 Exception fees": "none",
       "S3 eBL receipt and surrender": "none", "S3 Participant subscriptions": "none",
       "S2 Bank and insurer verification": "partner", "S2 Importer file fee (net of broker share)": "gov",
       "S2 KGAC desk and analytics service fee": "gov", "S4 Window role: share of declaration fees": "gov",
       "S4 Window role: share of agency permit fees": "gov"}
for n, o in out.items():
    for y in (2031, 2035):
        t = {"none": 0, "partner": 0, "gov": 0}
        for kk, v in o["R"].items():
            tag = TAG.get(kk)
            if tag is None:  # flow lines: partner (willing agents/terminal) unless KPA designation (Aggressive)
                tag = "gov" if n == "Aggressive" else "partner"
            t[tag] += v[y]
        tot = sum(t.values())
        print(n, y, {kk: mm(v) for kk, v in t.items()}, "gov share", round(t["gov"] / tot * 100) if tot else 0)
    print(n, "by stage 2031", {s: mm(o["stage"][s][2031]) for s in o["stage"]}, "2035", {s: mm(o["stage"][s][2035]) for s in o["stage"]}, "2040", {s: mm(o["stage"][s][2040]) for s in o["stage"]})
    print(n, "rev by year", [mm(o["rev"][y]) for y in range(2027, 2032)], "2035", mm(o["rev"][2035]), "2040", mm(o["rev"][2040]))
    print(n, "cost 2031/2035/2040", mm(o["opex"][2031]), mm(o["opex"][2035]), mm(o["opex"][2040]))
    print(n, "EBITDA 2031/2035/2040", mm(o["ebitda"][2031]), mm(o["ebitda"][2035]), mm(o["ebitda"][2040]))
    print(n, "hc 2031", sum(o["hc"][2031].values()), o["w_hc"][2031], "2035", sum(o["hc"][2035].values()), o["w_hc"][2035])
# ceiling case
A = m2.AGGR
ceil = S.mandate(S.vol(S.W(S.hc_set(A, {2027: 28, 2028: 34, 2029: 38, 2030: 41, 2031: 43, 2032: 44, 2033: 45, 2034: 45, 2035: 45}), share=0.55), "high"), 10.0)
r = S.met(ceil); o = r["o"]
print("CEILING rev35", mm(r["rev35"]), "eb35", mm(r["eb35"]), "margin", round(r["eb35"] / r["rev35"] * 100), "peak", mm(r["peak35"]), "be", r["be"], "npv25", mm(r["npv25"]), "npv12", mm(r["npv12"]), "rev40", mm(o["rev"][2040]), "eb40", mm(o["ebitda"][2040]))
ev_lo = 6 * o["plat_ebitda"][2035]; ev_hi = 10 * o["plat_ebitda"][2035]
cf = m2.w_cf(o); w = npv({y: v for y, v in cf.items() if y > 2035}, 0.10, 2035)
print("CEILING EV 2035", mm(ev_lo + w), mm(ev_hi + w), "plat ebitda", mm(o["plat_ebitda"][2035]))
# funding: gate spend
for n, o in out.items():
    print(n, "cum to end-2028", mm(-o["cum"][2028]), "end-2029", mm(-o["cum"][2029]), "end-2030", mm(-o["cum"][2030]), "end-2031", mm(-o["cum"][2031]), "end-2033", mm(-o["cum"][2033]), "end-2035", mm(-o["cum"][2035]))
# illustrative rounds for Aggressive: amounts raised, share sold
rounds = [("Seed (Q4 2026)", 2.0e6, 0.20), ("Series A (2028)", 6.0e6, 0.22), ("Series B (2030)", 10.0e6, 0.25), ("Series C or strategic (2032)", 13.0e6, 0.25)]
own = 1.0; inv = []
for nm, amt, stake in rounds:
    post = amt / stake
    own *= (1 - stake)
    inv = [(a, b * (1 - stake)) for a, b in inv] + [(nm, stake)]
    print(nm, "raise", mm(amt), "post-money", mm(post), "founders after", round(own * 100, 1), "%")
print("total raised", mm(sum(r_[1] for r_ in rounds)), "investor stakes at end", [(a, round(b * 100, 1)) for a, b in inv])
