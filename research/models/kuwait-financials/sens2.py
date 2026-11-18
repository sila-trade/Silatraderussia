import copy, m2
from m2 import YEARS, FX, npv, ramp
mm = lambda x: f"{x/1e6:,.2f}"
def met(p):
    o = m2.run(p); s = m2.summary(o)
    pk = -min(0.0, min(o["cum"][y] for y in YEARS if y <= 2035))
    cf = m2.w_cf(o)
    wn = npv(cf, 0.10, p["W"]["award"]) if cf else None
    return dict(o=o, rev35=o["rev"][2035], eb35=o["ebitda"][2035], peak35=pk, be=s["be"], npv25=m2.company_npv(o, 0.25),
                npv12=m2.company_npv(o, 0.12), cum45=o["cum"][2045], wnpv=wn, peq=s["peak"], plat35=o["plat_ebitda"][2035])
def row(name, r):
    w = "n/a" if r["wnpv"] is None else mm(r["wnpv"])
    return f"| {name} | {mm(r['rev35'])} | {mm(r['eb35'])} | {mm(r['peak35'])} | {r['be'] or 'none'} | {mm(r['npv25'])} | {mm(r['npv12'])} | {w} |"
def v(p, **kw):
    q = copy.deepcopy(p); q.update(kw); return q
def hc(p, f):
    q = copy.deepcopy(p); q["cost"] = dict(q["cost"]); q["cost"]["hc_total"] = {y: max(1, round(t * f)) for y, t in p["cost"]["hc_total"].items()}; return q
def hc_set(p, d):
    q = copy.deepcopy(p); q["cost"] = dict(q["cost"]); q["cost"]["hc_total"] = d; return q
def lines_low(p):
    q = copy.deepcopy(p); q["cost"] = dict(q["cost"]); q["cost"]["line_case"] = {k: "low" for k in m2.R4_LINES}; q["cost"]["line_mult"] = {}; return q
def scale(p, keys, f, cap=0.97):
    q = copy.deepcopy(p)
    for key in keys: q[key] = {y: min(cap, x * f) for y, x in p[key].items()}
    return q
SH = ("file_share", "desk_offices", "company_paying", "bank_share", "edo_share", "air_share", "appt_share", "ebl_sila", "subs_share")
def vol(p, case):
    q = copy.deepcopy(p)
    if case == "low": q.update(sea_imp=155, air_imp=140, land_imp=130, exp_decl=70, exp_files=65, sea_do=155, appts=400, bank_sets=60, sea_bl=170, permits=150)
    else: q.update(sea_imp=320, air_imp=350, land_imp=260, exp_decl=180, exp_files=160, sea_do=320, appts=700, bank_sets=90, sea_bl=320, permits=350)
    return q
def W(p, **kw):
    q = copy.deepcopy(p); w = copy.deepcopy(p["W"]); w.update(kw); q["W"] = w; return q
def delay_W(p):
    return W(p, award=2032, live={2035: 0.60}, full=2036, term_start=2035, capex_phase={2033: .45, 2034: .45, 2035: .10}, opex_frac={2035: 0.80}, build_fte={2033: 35, 2034: 35, 2035: 10})
def mandate(p, fee, comm=0.10):
    # KGAC makes the pre-arrival pack compulsory from 2031 (phase-in), Sila the sole accredited channel
    q = copy.deepcopy(p)
    q["file_share"] = ramp([.04, .14, .28, .42, .70, .90, .95, .95, .95]); q["file_paying"] = ramp([0, 0, .10, .30, 1, 1, 1, 1, 1])
    q["p_file"] = fee; q["broker_comm"] = comm
    return q
B, A = m2.BASE, m2.AGGR
hdr = "| Case | Revenue 2035 | EBITDA 2035 | Peak funding to 2035 | EBITDA break-even | NPV at 25% | NPV at 12% | Window NPV at 10% (award) |\n|---|---:|---:|---:|---|---:|---:|---:|"
print("BASE SENSITIVITIES"); print(hdr)
bc = [("Base", B),
 ("Team 20% smaller", hc(B, 0.8)), ("Team 20% larger", hc(B, 1.2)),
 ("All non-people lines at report 4 low", lines_low(B)),
 ("Importer file fee KD 2", v(B, p_file=2.0)), ("Importer file fee KD 4", v(B, p_file=4.0)),
 ("Paying share x0.7 (max 25%)", scale(B, ("file_paying",), 0.7)), ("Paying share x1.4 (max 49%)", scale(B, ("file_paying",), 1.4)),
 ("Adoption shares x0.8", scale(B, SH, 0.8)), ("Adoption shares x1.2", scale(B, SH, 1.2)),
 ("Volumes: report 2 low", vol(B, "low")), ("Volumes: report 2 high", vol(B, "high")),
 ("No universe cut (all formal air; GCC land eligible)", v(B, air_brokered=1.0, land_file=1.0)),
 ("Approved fees indexed 2.5% a year from 2032", v(B, reg_index=0.025)), ("All prices flat (no 2% on Sila's list prices)", v(B, comm_index=0.0)),
 ("No KGAC service fee", v(B, kgac_fee={2031: 0.0}, kgac_fee_after=0.0)),
 ("Company plan KD 1,200", v(B, p_company=1200)),
 ("Base + window role, KD 6 fee, 40% share", m2.with_W(B)),
 ("Base + window role, KD 8 fee, 45% share", m2.with_W(B, fee=8.0, share=0.45)),
 ("Base + window role, KD 10 fee, 40% share", m2.with_W(B, fee=10.0)),
]
RB = {}
for n, p in bc:
    r = met(p); RB[n] = r; print(row(n, r))
print("\nAGGRESSIVE SENSITIVITIES"); print(hdr)
ac = [("Aggressive", A),
 ("Aggressive, team capped at 45", hc_set(A, {2027: 28, 2028: 34, 2029: 38, 2030: 41, 2031: 43, 2032: 44, 2033: 45, 2034: 45, 2035: 45})),
 ("Team 20% larger", hc(A, 1.2)),
 ("All non-people lines at report 4 low", lines_low(A)),
 ("Importer file fee KD 3", v(A, p_file=3.0)), ("Importer file fee KD 6.5 (CargoX document price x 7)", v(A, p_file=6.5)),
 ("Adoption shares x0.8", scale(A, SH, 0.8)),
 ("Volumes: report 2 low", vol(A, "low")), ("Volumes: report 2 high", vol(A, "high")),
 ("Approved fees indexed 2.5% a year from 2032", v(A, reg_index=0.025)),
 ("Without the window role", m2.without_W(A)),
 ("Window at Gulf norm: KD 6 fee, 40% share", W(A, fee=6.0, share=0.40)),
 ("Window share 55% (GCS and ICS take 30%)", W(A, share=0.55)),
 ("Window term 15 years", W(A, term=15)),
 ("Window capex KD 5m", W(A, capex=5.0e6)), ("Window capex KD 12m", W(A, capex=12.0e6)),
 ("Window opex +30%", W(A, opex_standalone=1.8e6 * 1.3)),
 ("Window award a year later (2032, live 2035)", delay_W(A)),
 ("Window bond KD 5m cash", W(A, bond_cash=5.0e6)),
 ("Sole-channel mandate from 2031, KD 5 per file", mandate(A, 5.0)),
 ("Sole-channel mandate from 2031, KD 10 per file (CargoX's Egypt take)", mandate(A, 10.0)),
 ("Mandate with competing channels, KD 1 per file (UAE MPCI pattern)", mandate(A, 1.0)),
]
RA = {}
for n, p in ac:
    r = met(p); RA[n] = r; print(row(n, r))
# break-evens
def bis(fn, lo, hi):
    for _ in range(60):
        mid = (lo + hi) / 2
        if fn(mid) > 0: hi = mid
        else: lo = mid
    return (lo + hi) / 2
print("\nBREAK-EVENS")
print("Base: file fee for 2035 EBITDA=0:", round(bis(lambda f: met(v(B, p_file=f))["eb35"], 0, 100), 1))
print("Base: headcount factor for 2035 EBITDA=0:", round(bis(lambda f: -met(hc(B, f))["eb35"], 0.05, 1.5), 3), "of", B["cost"]["hc_total"][2035])
print("Aggr: headcount factor for 2035 platform EBITDA=0:", round(bis(lambda f: -met(hc(A, f))["plat35"], 0.05, 1.5), 3), "of", A["cost"]["hc_total"][2035])
print("Aggr: file fee for platform EBITDA 2035 = 0:", round(bis(lambda f: met(v(A, p_file=f))["plat35"], 0, 100), 2))
print("Aggr: file fee for company NPV12 = 0:", round(bis(lambda f: met(v(A, p_file=f))["npv12"], 0, 200), 2))
print("Window (aggr volumes) fee at 45% for W NPV10=0:", round(bis(lambda f: met(W(A, fee=f))["wnpv"], 0, 60), 2))
print("Window (aggr volumes) fee at 40% for W NPV10=0:", round(bis(lambda f: met(W(A, fee=f, share=0.40))["wnpv"], 0, 60), 2))
print("Window (base volumes) fee at 40% for W NPV10=0:", round(bis(lambda f: met(m2.with_W(B, fee=f))["wnpv"], 0, 60), 2))
print("Window (base volumes) take per declaration (fee*share) at W NPV=0:", round(bis(lambda f: met(m2.with_W(B, fee=f, share=1.0))["wnpv"], 0, 60), 2))
print("Window (aggr) share at KD 8 for W NPV10=0:", round(bis(lambda s: met(W(A, share=s))["wnpv"], 0, 3), 3))
print("Window (aggr) share at KD 6 for W NPV10=0:", round(bis(lambda s: met(W(A, fee=6.0, share=s))["wnpv"], 0, 3), 3))
# P option
print("\nPRIME / PPP OPTION")
for nm, scn in (("Base volumes", B), ("Aggressive volumes", A)):
    for fee in (6, 8, 10, 12, 15, 20):
        r = m2.run_P(scn, dict(m2.P_BASE, fee_decl=fee))
        print(nm, "fee", fee, "project NPV10", mm(npv(r["proj"], 0.10, 2032)), "Sila 25% + O&M NPV10", mm(npv(r["sila"], 0.10, 2032)),
              "fees 2036", mm(r["fees"].get(2036, 0)), "opex 2036", mm(r["opex"].get(2036, 0)), "Sila capex share", mm(0.25 * (27e6 + 7.5e6)))
    print(nm, "project break-even fee:", round(bis(lambda f: npv(m2.run_P(scn, dict(m2.P_BASE, fee_decl=f))["proj"], 0.10, 2032), 0, 80), 2),
          "Sila break-even fee:", round(bis(lambda f: npv(m2.run_P(scn, dict(m2.P_BASE, fee_decl=f))["sila"], 0.10, 2032), 0, 80), 2),
          "15y project:", round(bis(lambda f: npv(m2.run_P(scn, dict(m2.P_BASE, fee_decl=f, term=15))["proj"], 0.10, 2032), 0, 80), 2),
          "opex KD 5m:", round(bis(lambda f: npv(m2.run_P(scn, dict(m2.P_BASE, fee_decl=f, opex_standalone=5.0e6))["proj"], 0.10, 2032), 0, 80), 2),
          "opex 5m capex 19.2 bond 1:", round(bis(lambda f: npv(m2.run_P(scn, dict(m2.P_BASE, fee_decl=f, opex_standalone=5.0e6, capex=19.2e6, bond_cash=1.0e6, term=15))["proj"], 0.10, 2032), 0, 80), 2))
# 100% prime reference (stake 1, no O&M margin)
for fee in (6, 10, 15):
    r = m2.run_P(B, dict(m2.P_BASE, fee_decl=fee, stake=1.0, om_margin=0.0))
    print("100% prime fee", fee, "NPV10", mm(npv(r["sila"], 0.10, 2032)))
print("100% prime break-even:", round(bis(lambda f: npv(m2.run_P(B, dict(m2.P_BASE, fee_decl=f, stake=1.0, om_margin=0.0))["sila"], 0.10, 2032), 0, 80), 2))
# brokerage option on Base
print("\nBROKERAGE OPTION (Base volumes)")
shr = ramp([0, 0, .01, .02, .03, .04, .05, .06, .07])
bo = m2.brokerage(B, shr)
print({y: (mm(bo[y][0]), mm(bo[y][1]), round(bo[y][2])) for y in (2029, 2031, 2033, 2035, 2040)})
bo_n = {y: bo[y][1] for y in YEARS}
print("brokerage contribution NPV25", mm(npv(bo_n, 0.25, 2026)), "NPV12", mm(npv(bo_n, 0.12, 2026)))
bo2 = m2.brokerage(B, shr, fee=20.0)
print("fee 20:", {y: (mm(bo2[y][0]), mm(bo2[y][1])) for y in (2031, 2035)})
# probability weighting
o = {n: met(p) for n, p in m2.SC.items()}
wB = met(m2.with_W(B))
pw = {"Conservative": 0.45, "Base": 0.35, "Aggressive": 0.20}
for key in ("rev35", "eb35", "npv25", "npv12", "peak35"):
    ev = sum(pw[n] * o[n][key] for n in pw)
    print("expected", key, mm(ev))
# Base with W option at P=25%: incremental
for key in ("rev35", "eb35", "npv25", "npv12", "peak35"):
    print("Base W increment", key, mm(wB[key] - o["Base"][key]))
for P in (0.10, 0.15, 0.25, 0.40):
    print("Base + W at P", P, "E[rev35]", mm(o["Base"]["rev35"] + P * (wB["rev35"] - o["Base"]["rev35"])),
          "E[eb35]", mm(o["Base"]["eb35"] + P * (wB["eb35"] - o["Base"]["eb35"])), "E[npv12]", mm(o["Base"]["npv12"] + P * (wB["npv12"] - o["Base"]["npv12"])),
          "E[npv25]", mm(o["Base"]["npv25"] + P * (wB["npv25"] - o["Base"]["npv25"])))
