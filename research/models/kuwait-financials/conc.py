import copy, m2, sens2 as S
from m2 import YEARS, npv
mm = lambda x: f"{x/1e6:,.2f}"
B, A = m2.BASE, m2.AGGR
print("\nWINDOW ROLE GRID")
for lab, mk in (("Base volumes, award 2032, live 2035", lambda **kw: m2.with_W(B, **kw)), ("Aggressive volumes, award 2031, live 2034", lambda **kw: S.W(A, **kw))):
    for fee, sh in ((6, .40), (8, .45), (10, .40), (10, .45), (12, .40)):
        q = mk(fee=float(fee), share=sh); o = m2.run(q); cf = m2.w_cf(o); W = q["W"]
        full = W["full"]
        contr = o["stage"]["S4"][full] - o["w_opex"][full]
        print(f"{lab} | KD {fee} x {int(sh*100)}% = KD {fee*sh:.1f}/decl | rev full yr {mm(o['stage']['S4'][full])} | opex {mm(o['w_opex'][full])} | contribution {mm(contr)} | NPV10 award {mm(npv(cf,0.10,W['award']))} | NPV25 2026 {mm(npv(cf,0.25,2026))} | term 15y NPV10 {mm(npv(m2.w_cf(m2.run(mk(fee=float(fee), share=sh, term=15))),0.10,W['award']))}")
# P table, Base volumes
print("\nPPP / PRIME")
for fee in (6, 8, 10, 12, 15, 20):
    r = m2.run_P(B, dict(m2.P_BASE, fee_decl=fee)); r100 = m2.run_P(B, dict(m2.P_BASE, fee_decl=fee, stake=1.0, om_margin=0.0))
    print(f"fee {fee}: fees 2037 {mm(r['fees'][2037])} | project opex 2037 {mm(r['opex'][2037])} | project NPV10 {mm(npv(r['proj'],0.10,2032))} | Sila 25%+O&M NPV10 {mm(npv(r['sila'],0.10,2032))} | 100% prime NPV10 {mm(npv(r100['sila'],0.10,2032))}")
r = m2.run_P(B, dict(m2.P_BASE))
print("P decl count", r['decl'], "project capex+10y opex", mm(27e6 + sum(r['opex'].values())))
# term contract value and bond ratio
fees_term = sum(r['fees'].values()); print("fees over 10y at KD 6", mm(fees_term), "bond 10m as % of fees", round(10e6/fees_term*100,1))
# Base+W full-year economics
q = m2.with_W(B); o = m2.run(q)
print("Base+W(6,40) 2036 rev", mm(o['rev'][2036]), "EBITDA", mm(o['ebitda'][2036]), "2040 rev", mm(o['rev'][2040]), "EBITDA", mm(o['ebitda'][2040]), 'peak35', mm(-min(o['cum'][y] for y in YEARS if y<=2035)), 'peak40', mm(-min(o['cum'][y] for y in YEARS if y<=2040)))
# Aggressive without window: metrics
o = m2.run(m2.without_W(A)); print("Aggr without W: rev35", mm(o['rev'][2035]), 'eb35', mm(o['ebitda'][2035]), 'eb40', mm(o['ebitda'][2040]), 'peak35', mm(-min(o['cum'][y] for y in YEARS if y<=2035)), 'npv25', mm(m2.company_npv(o,0.25)), 'npv12', mm(m2.company_npv(o,0.12)))
# Aggressive: window contribution vs platform
o = m2.run(A); print("Aggr 2035 window contribution", mm(o['stage']['S4'][2035]-o['w_opex'][2035]), "platform EBITDA", mm(o['plat_ebitda'][2035]))
# ceiling post-tax
ceil = S.mandate(S.vol(S.W(S.hc_set(A, {2027: 28, 2028: 34, 2029: 38, 2030: 41, 2031: 43, 2032: 44, 2033: 45, 2034: 45, 2035: 45}), share=0.55), "high"), 10.0)
oc = m2.run(ceil); tax = m2.tax_cf(oc)
fcf_t = {y: oc['fcf'][y]-tax[y] for y in YEARS}
print("ceiling post-tax NPV12", mm(npv(fcf_t,0.12,2026)-ceil['stage0']), "NPV25", mm(npv(fcf_t,0.25,2026)-ceil['stage0']), "pre-tax", mm(m2.company_npv(oc,0.12)), "tax 2035", mm(tax[2035]), 'tax 2040', mm(tax[2040]))
print("ceiling rev by year", [mm(oc['rev'][y]) for y in (2027,2028,2029,2030,2031,2033,2035,2040)], 'eb', [mm(oc['ebitda'][y]) for y in (2031,2033,2035,2040)])
# mandate KD10 aggressive post-tax
om = m2.run(S.mandate(A, 10.0)); tax = m2.tax_cf(om)
print("mandate10 rev", [mm(om['rev'][y]) for y in (2031,2033,2035,2040)], "eb", [mm(om['ebitda'][y]) for y in (2031,2033,2035,2040)], "post-tax NPV12", mm(npv({y: om['fcf'][y]-tax[y] for y in YEARS},0.12,2026)-A['stage0']))
