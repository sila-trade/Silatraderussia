# Sila Kuwait financial model v2 (revised after three critiques). KWD. Prepared 2026-10-01.
# Platform (stages 1-3) per scenario; core (stage 4) as options: W = window role, P = PPP prime stake.
import copy, math

FX = 3.25
YEARS = list(range(2027, 2051))
RY = list(range(2027, 2036))

def ramp(vals):
    assert len(vals) == 9, vals
    d = {y: vals[i] for i, y in enumerate(RY)}
    for y in YEARS:
        if y > 2035: d[y] = vals[-1]
    return d

# ---------------- cost engine (report 4 costmodel.py, extended to every year) ----------------
FUNCS = ["Leadership", "Engineering", "Product and design", "AI and data", "Security",
         "Operations (KYB, review)", "Sales and partnerships", "Customer success", "Field team",
         "Government relations", "Legal and compliance", "Finance, HR, admin"]
HC_R4 = {"Leadership": [3,4,5,5,6], "Engineering": [12,18,28,36,42], "Product and design": [3,5,7,8,9],
         "AI and data": [3,5,7,9,10], "Security": [2,3,5,6,7], "Operations (KYB, review)": [4,6,9,12,14],
         "Sales and partnerships": [3,5,7,8,9], "Customer success": [3,5,7,9,11], "Field team": [2,3,5,6,7],
         "Government relations": [1,2,2,3,3], "Legal and compliance": [1,2,3,3,4], "Finance, HR, admin": [3,4,5,6,7]}
SAL = {"Leadership": 5000, "Engineering": 1750, "Product and design": 1800, "AI and data": 2000,
       "Security": 2300, "Operations (KYB, review)": 1000, "Sales and partnerships": 2000,
       "Customer success": 1050, "Field team": 1250, "Government relations": 3500,
       "Legal and compliance": 2800, "Finance, HR, admin": 1400}
KUW = {"Leadership": 0.5, "Engineering": 0.25, "Product and design": 0.3, "AI and data": 0.2,
       "Security": 0.3, "Operations (KYB, review)": 0.5, "Sales and partnerships": 0.6,
       "Customer success": 0.6, "Field team": 0.9, "Government relations": 1.0,
       "Legal and compliance": 0.5, "Finance, HR, admin": 0.6}
PIFSS, PIFSS_CAP = 0.115, 2750
EXPAT_GOV, EXPAT_TICKET, PERMIT_NEW, COMMISSION, WAGE = 140, 250, 150, 0.15, 0.03

def allocate(total, y):
    """split a year-end total across functions using report 4's mix for that year (2031 mix after)."""
    i = min(max(y - 2027, 0), 4)
    tot4 = sum(HC_R4[f][i] for f in FUNCS)
    raw = {f: total * HC_R4[f][i] / tot4 for f in FUNCS}
    out = {f: max(1, math.floor(raw[f])) for f in FUNCS}
    rem = total - sum(out.values())
    for f in sorted(FUNCS, key=lambda f: raw[f] - math.floor(raw[f]), reverse=True):
        if rem <= 0: break
        out[f] += 1; rem -= 1
    return out

def headcount(c):
    hc = {}
    for y in YEARS:
        if y <= 2035: t = c["hc_total"][y]
        else: t = round(c["hc_total"][2035] * (1 + c["real_hc"]) ** (y - 2035))
        hc[y] = allocate(t, y)
    return hc

R4_LINES = {  # KWD thousand per year 2027..2031 (report 4 costmodel.py), low/base/high
 "hosting":   {"low": [48, 84, 144, 216, 300], "base": [84, 144, 264, 384, 504]},
 "soc":       {"low": [24, 36, 48, 60, 72], "base": [42, 60, 84, 108, 132]},
 "hsm":       {"low": [20, 3, 3, 3, 3], "base": [40, 6, 6, 6, 6]},
 "paci":      {"low": [10, 8, 10, 15, 20], "base": [25, 15, 22, 30, 40]},
 "tsa":       {"low": [2]*5, "base": [5]*5},
 "data":      {"low": [12, 20, 30, 40, 50], "base": [20, 35, 50, 65, 80]},
 "iso":       {"low": [10.8, 3.7, 3.7, 6.2, 3.7], "base": [13.8, 6.2, 6.2, 9.2, 6.2]},
 "pentest":   {"low": [7.4, 14.2, 20.9, 24.6, 28.3], "base": [11.1, 24.3, 45.2, 50.8, 56.3]},
 "ncsc":      {"low": [20, 20, 10, 10, 10], "base": [30, 35, 15, 15, 15]},
 "insurance": {"low": [9, 15, 24, 36, 45], "base": [15, 25, 40, 60, 75]},
 "legal":     {"low": [35, 45, 70, 100, 90], "base": [55, 80, 120, 190, 170]},
 "gtm":       {"low": [120, 195, 260, 305, 320], "base": [210, 355, 480, 560, 590], "high": [335, 545, 715, 840, 880]},
 "pcs_ext":   {"low": [0, 50, 200, 250, 150], "base": [0, 100, 400, 500, 300]},
}
GROUPS = {"Kuwait hosting, SOC, HSMs": ["hosting", "soc", "hsm"],
          "Trust and data services (incl. AI)": ["paci", "tsa", "data"],
          "Compliance, insurance, corporate": ["iso", "pentest", "ncsc", "insurance", "legal"],
          "Go-to-market (incl. field operations)": ["gtm"],
          "Port integrations and stage-4 bid": ["pcs_ext", "bid"]}

def platform_costs(c, files):
    hc = headcount(c)
    out = {k: {} for k in ["People", "Office"] + list(GROUPS)}
    prev = {f: c["start_team"] * HC_R4[f][0] / 40 for f in FUNCS}
    fte_avg = {}
    for y in YEARS:
        infl = (1 + WAGE) ** (y - 2027)
        eosi = 15/26/12 if y <= 2031 else 0.065
        pay_t = on_t = ph_t = off_t = 0.0; fa = 0.0
        post = (1.03) ** max(0, y - 2031)
        for f in FUNCS:
            end, beg = hc[y][f], prev[f]; avg = (beg + end) / 2; ks = KUW[f]
            hires = max(0, end - beg) + (0.12 + c["kuw_attrition_extra"] * ks) * avg
            m = SAL[f] * c["sal_scale"] * infl * (1 + c["kuw_premium"] * ks)
            annual = m * 12; pay = avg * annual
            comm = pay * COMMISSION if f.startswith("Sales") else 0
            pay_t += pay + avg * m * c["bonus"] + comm
            on_t += (avg * ks * PIFSS * min(m, PIFSS_CAP) * 12 + pay * eosi
                     + avg * (1 - ks) * (EXPAT_GOV + EXPAT_TICKET) * post + hires * (1 - ks) * PERMIT_NEW
                     + hires * annual * 0.15 * 0.5)
            ph_t += avg * (400 + 750 + 1500) * post
            off_t += avg * 12 * 12 * 12 * post
            fa += avg; prev[f] = end
        out["People"][y] = pay_t + on_t + ph_t
        out["Office"][y] = off_t
        fte_avg[y] = fa
        for g, ks_ in GROUPS.items():
            v = 0.0
            for k in ks_:
                if k == "bid":
                    v += c["bid"].get(y, 0.0)
                    continue
                case = c["line_case"].get(k, "base"); mult = c["line_mult"].get(k, 1.0)
                arr = R4_LINES[k][case]
                base_v = arr[min(y - 2027, 4)] * 1000 * mult
                if y > 2031: base_v *= 1.03 ** (y - 2031)
                v += base_v
            out[g][y] = v
        out["Trust and data services (incl. AI)"][y] += files[y] * 1000 * 0.40 / FX
        out["Go-to-market (incl. field operations)"][y] += hc[y]["Field team"] * 4000 * post
    total = {y: sum(out[k][y] for k in out) for y in YEARS}
    return out, total, hc, fte_avg

# ---------------- volumes ----------------
def vol_index(p, y):
    if y in p["vi"]: return p["vi"][y]
    last = max(p["vi"])
    return p["vi"][last] * (1 + p["vg"]) ** (y - last)

# ---------------- scenarios ----------------
COST_BASE = dict(sal_scale=1.0, bonus=1.0, start_team=10, kuw_premium=0.12, kuw_attrition_extra=0.08,
                 line_case={"pcs_ext": "low", "gtm": "low", "hosting": "low"}, line_mult={"data": 0.75},
                 bid={2029: 0.30e6, 2030: 0.40e6, 2031: 0.30e6}, real_hc=0.005,
                 # hire-to-revenue gate: at most 50 people until a paid KGAC fast lane is signed (2030 in the Base)
                 hc_total={2027: 28, 2028: 34, 2029: 38, 2030: 40, 2031: 42, 2032: 43, 2033: 44, 2034: 44, 2035: 44})

BASE = dict(
    name="Base",
    # volumes: report 2 base; brokered air = 55% of formal air; fast-lane-eligible files exclude GCC-origin land (30%)
    sea_imp=215, air_imp=250, land_imp=190, exp_decl=115, exp_files=105,
    air_brokered=0.55, land_file=0.70, docset=0.90,
    sea_do=215, appts=550, bank_sets=75, sea_bl=220, firms=1500, importers=3000, broker_offices=500, permits=250,
    vi={2027: 0.85, 2028: 0.95}, vg=0.02,
    file_share=ramp([.03, .09, .15, .20, .25, .30, .35, .40, .45]),
    file_paying=ramp([0, 0, 0, .10, .18, .24, .28, .32, .35]),   # of eligible Sila import files; fee from 2030
    p_file=3.0, broker_comm=0.20,
    desk_offices=ramp([.05, .15, .25, .32, .38, .44, .50, .55, .60]), premium_share=0.15, seats=6, p_seat=15,
    company_paying=ramp([0, .01, .03, .06, .09, .11, .13, .15, .16]), p_company=600,
    exception_rate=0.003, p_exception=30,
    bank_share=ramp([0, 0, 0, .05, .12, .18, .22, .26, .30]), p_bank=2.0,
    kgac_fee={2031: 0.15e6}, kgac_fee_after=0.15e6, gov_lag=150/365,
    edo_share=ramp([0, 0, 0, .05, .15, .22, .30, .38, .45]), p_edo=3.0,
    air_share=ramp([0, 0, 0, 0, .05, .10, .15, .20, .25]), p_air=1.5,
    appt_share=ramp([0, 0, 0, 0, .05, .10, .18, .25, .30]), p_appt=1.0, terminal_cut=0.40,
    ebl_mkt=ramp([.02, .03, .05, .07, .09, .11, .14, .17, .20]), ebl_sila=ramp([0, .10, .15, .20, .25, .28, .30, .30, .30]), p_ebl=0.5,
    subs_share=ramp([0, 0, 0, .05, .10, .15, .20, .25, .30]), p_sub=250,
    W=None,
    cost=COST_BASE, stage0=0.10e6,
)

CONS = copy.deepcopy(BASE)
CONS.update(
    name="Conservative",
    sea_imp=155, air_imp=140, land_imp=130, exp_decl=70, exp_files=65,
    sea_do=155, appts=400, bank_sets=60, sea_bl=170, firms=800, importers=2000, broker_offices=300, permits=150,
    vi={2027: 0.80, 2028: 0.90, 2029: 0.95}, vg=0.015,
    file_share=ramp([.02, .06, .10, .13, .16, .19, .22, .25, .28]),
    file_paying=ramp([0]*9),
    desk_offices=ramp([.03, .10, .16, .20, .24, .28, .32, .36, .40]), premium_share=0.10, p_seat=10,
    company_paying=ramp([0, .01, .02, .04, .06, .07, .08, .09, .10]),
    bank_share=ramp([0, 0, 0, 0, .05, .08, .12, .16, .20]), p_bank=1.5,
    kgac_fee={2031: 0.0}, kgac_fee_after=0.0,
    edo_share=ramp([0, 0, 0, 0, .03, .05, .08, .12, .15]),
    air_share=ramp([0]*9), appt_share=ramp([0]*9),
    ebl_sila=ramp([0, .05, .10, .15, .18, .20, .20, .20, .20]),
    subs_share=ramp([0, 0, 0, 0, .02, .04, .06, .08, .10]),
    cost=dict(COST_BASE, bonus=0.5, start_team=8, real_hc=0.0,
              line_case={k: "low" for k in R4_LINES}, line_mult={"gtm": 0.6, "pcs_ext": 0.3},
              bid={2029: 0.12e6, 2030: 0.20e6},
              # gate missed at end-2029 (no paid fast lane): team frozen in 2030, cut to a 20-person core in 2031
              hc_total={2027: 22, 2028: 30, 2029: 34, 2030: 34, 2031: 20, 2032: 20, 2033: 20, 2034: 20, 2035: 20}),
    stage0=0.08e6,
)

# Window role (stage 4 option W): Sila runs the national single-window front end (trader portal, agency permits,
# document layer) inside the winning consortium; GCS/ICS (or a successor) keep the declaration engine.
W_BASE = dict(award=2031, live={2034: 0.60}, full=2035, term_start=2034, term=10, fee=6.0, permit_fee=2.0, share=0.40,
              capex=8.5e6, capex_phase={2032: .45, 2033: .45, 2034: .10},
              opex_standalone=1.8e6, overlap=0.0, opex_frac={2034: 0.80},
              bond_cash=1.5e6, build_fte={2032: 35, 2033: 35, 2034: 10}, lag=120/365)

AGGR = copy.deepcopy(BASE)
AGGR.update(
    name="Aggressive",
    vi={2027: 0.90, 2028: 1.00}, vg=0.03,
    # KGAC accredits Sila as the pre-arrival channel (2029); KPA designates Sila's port community system (2029)
    file_share=ramp([.04, .14, .28, .42, .55, .66, .75, .82, .88]),
    file_paying=ramp([0, 0, .10, .30, .50, .60, .68, .74, .78]),
    p_file=4.0, p_edo=4.0,
    desk_offices=ramp([.06, .20, .38, .52, .64, .72, .78, .83, .86]), premium_share=0.20,
    company_paying=ramp([0, .02, .05, .09, .13, .16, .19, .22, .25]),
    bank_share=ramp([0, 0, .05, .12, .20, .27, .33, .40, .45]), p_bank=3.0,
    kgac_fee={2031: 0.30e6}, kgac_fee_after=0.30e6,
    edo_share=ramp([0, 0, 0, .25, .50, .65, .75, .82, .85]),
    air_share=ramp([0, 0, 0, .10, .30, .45, .55, .62, .65]),
    appt_share=ramp([0, 0, 0, .10, .30, .45, .58, .68, .75]),
    ebl_mkt=ramp([.02, .04, .06, .09, .12, .15, .18, .22, .25]), ebl_sila=ramp([0, .10, .20, .25, .30, .35, .40, .40, .40]),
    subs_share=ramp([0, 0, .05, .15, .30, .45, .55, .62, .65]),
    W=dict(copy.deepcopy(W_BASE), fee=8.0, share=0.45),
    cost=dict(COST_BASE, sal_scale=1.05, bonus=1.5, start_team=12, real_hc=0.01,
              line_case={"gtm": "base", "hosting": "base"}, line_mult={"hosting": 1.0, "data": 1.0},
              bid={2029: 0.40e6, 2030: 0.50e6, 2031: 0.30e6},
              hc_total={2027: 30, 2028: 38, 2029: 46, 2030: 52, 2031: 56, 2032: 58, 2033: 60, 2034: 60, 2035: 60}),
    stage0=0.12e6,
)

GOV_LINES = ("S2 KGAC desk and analytics service fee",)
# Sila's own commercial list prices rise 2% a year from 2032; fees that need KGAC/KPA approval or are state-set stay flat
INDEXED = ("S1 Premium broker seats", "S1 Company plans", "S1 Exception fees", "S2 Bank and insurer verification",
           "S3 eBL receipt and surrender", "S3 Participant subscriptions")
FLAT_INDEXED = ("S2 Importer file fee (net of broker share)", "S3 Electronic delivery orders, sea", "S3 Air cargo release",
                "S3 Gate and truck appointments (net of terminal share)", "S4 Window role: share of declaration fees",
                "S4 Window role: share of agency permit fees")

def W_live(W, y):
    if W is None: return 0.0
    t1 = W["term_start"] + W["term"] - 1
    if y > t1: return 0.0
    if y >= W["full"]: return 1.0
    return W["live"].get(y, 0.0)

def run(p):
    R, U = {}, {}
    def add(name, y, units_k, price):
        if name in INDEXED and y >= 2032:
            price *= (1 + p.get("comm_index", 0.02)) ** (y - 2031)
        if name in FLAT_INDEXED and y >= 2032:
            price *= (1 + p.get("reg_index", 0.0)) ** (y - 2031)
        U.setdefault(name, {})[y] = units_k
        R.setdefault(name, {})[y] = units_k * 1000 * price
    files, files_imp = {}, {}
    W = p.get("W")
    imp_univ = (p["sea_imp"] + p["air_imp"] * p["air_brokered"] + p["land_imp"]) * p["docset"]
    elig_univ = (p["sea_imp"] + p["air_imp"] * p["air_brokered"] + p["land_imp"] * p["land_file"]) * p["docset"]
    decl_window = p["sea_imp"] + p["air_imp"] * p["air_brokered"] + p["land_imp"] + p["exp_decl"]
    for y in YEARS:
        vi = vol_index(p, y)
        fi = imp_univ * vi * p["file_share"][y]; fe = p["exp_files"] * vi * p["file_share"][y]
        files_imp[y] = fi; files[y] = fi + fe
        offices = p["broker_offices"] * p["desk_offices"][y]
        add("S1 Premium broker seats", y, offices * p["premium_share"] * p["seats"] / 1000 if y >= 2028 else 0, p["p_seat"] * 12)
        add("S1 Company plans", y, p["importers"] * p["company_paying"][y] / 1000, p["p_company"])
        add("S1 Exception fees", y, files[y] * p["exception_rate"] if y >= 2028 else 0, p["p_exception"])
        add("S2 Importer file fee (net of broker share)", y, elig_univ * vi * p["file_share"][y] * p["file_paying"][y], p["p_file"] * (1 - p["broker_comm"]))
        add("S2 Bank and insurer verification", y, p["bank_sets"] * vi * p["bank_share"][y], p["p_bank"])
        kg = p["kgac_fee"].get(y, p["kgac_fee_after"] if y > max(p["kgac_fee"]) else 0.0)
        add("S2 KGAC desk and analytics service fee", y, 0.001 if kg else 0, kg)
        add("S3 Electronic delivery orders, sea", y, p["sea_do"] * vi * p["edo_share"][y], p["p_edo"])
        add("S3 Air cargo release", y, p["air_imp"] * p["air_brokered"] * vi * p["air_share"][y], p["p_air"])
        add("S3 Gate and truck appointments (net of terminal share)", y, p["appts"] * vi * p["appt_share"][y], p["p_appt"] * (1 - p["terminal_cut"]))
        add("S3 eBL receipt and surrender", y, p["sea_bl"] * vi * p["ebl_mkt"][y] * p["ebl_sila"][y] if y >= 2029 else 0, p["p_ebl"])
        add("S3 Participant subscriptions", y, p["firms"] * p["subs_share"][y] / 1000, p["p_sub"])
        add("S4 Window role: share of declaration fees", y, decl_window * vi * W_live(W, y), W["fee"] * W["share"] if W else 0)
        add("S4 Window role: share of agency permit fees", y, p["permits"] * vi * W_live(W, y), W["permit_fee"] * W["share"] if W else 0)
    pc, ptot, hc, fte_avg = platform_costs(p["cost"], files)
    w_opex, w_capex, w_hc = {}, {}, {}
    for y in YEARS:
        if W:
            t1 = W["term_start"] + W["term"] - 1
            frac = 0.0 if y > t1 else (1.0 if y >= W["full"] else W["opex_frac"].get(y, 0.0))
            w_opex[y] = W["opex_standalone"] * (1 - W["overlap"]) * 1.03 ** max(0, y - 2031) * frac
            cx = W["capex"] * W["capex_phase"].get(y, 0.0)
            if y == W["award"]: cx += W["bond_cash"]
            if y == t1 + 1: cx -= W["bond_cash"]   # bond collateral released after the term
            w_capex[y] = cx
            w_hc[y] = (round(w_opex[y] * 0.55 / (36000 * 1.03 ** max(0, y - 2033))) if w_opex[y] else 0) + W["build_fte"].get(y, 0)
        else:
            w_opex[y] = w_capex[y] = 0.0; w_hc[y] = 0
    rev = {y: sum(R[k][y] for k in R) for y in YEARS}
    stage = {s: {y: sum(R[k][y] for k in R if k.startswith(s)) for y in YEARS} for s in ("S1", "S2", "S3", "S4")}
    plat_rev = {y: rev[y] - stage["S4"][y] for y in YEARS}
    opex = {y: ptot[y] + w_opex[y] for y in YEARS}
    ebitda = {y: rev[y] - opex[y] for y in YEARS}
    plat_ebitda = {y: plat_rev[y] - ptot[y] for y in YEARS}
    # cash: government-paid lines and the prime's payments to Sila arrive with a lag
    lag_lines = list(GOV_LINES) + ["S4 Window role: share of declaration fees", "S4 Window role: share of agency permit fees"]
    def lagged(k, y, lag):
        return R[k][y] * (1 - lag) + R[k].get(y - 1, 0.0) * lag
    cash_rev = {}
    for y in YEARS:
        c = rev[y]
        for k in lag_lines:
            lag = p["gov_lag"] if k in GOV_LINES else (W["lag"] if W else 0)
            c += lagged(k, y, lag) - R[k][y]
        cash_rev[y] = c
    fcf = {y: cash_rev[y] - opex[y] - w_capex[y] for y in YEARS}
    cum, c = {}, -p["stage0"]
    for y in YEARS: c += fcf[y]; cum[y] = c
    return dict(p=p, R=R, U=U, files=files, files_imp=files_imp, plat_lines=pc, plat=ptot, hc=hc, fte_avg=fte_avg,
                w_opex=w_opex, w_capex=w_capex, w_hc=w_hc, rev=rev, stage=stage, plat_rev=plat_rev,
                opex=opex, ebitda=ebitda, plat_ebitda=plat_ebitda, fcf=fcf, cum=cum, imp_univ=imp_univ, elig_univ=elig_univ,
                decl_window=decl_window)

def npv(cf, r, y0):
    return sum(v / (1 + r) ** (y - y0) for y, v in cf.items())

def company_npv(o, r, tv_mult=0.0, ytv=2050):
    """pre-tax NPV to end-2026 of FCF 2027-2050, stage 0 at t=0; optional terminal value on PLATFORM EBITDA only."""
    v = npv(o["fcf"], r, 2026) - o["p"]["stage0"]
    if tv_mult and o["plat_ebitda"][ytv] > 0:
        v += tv_mult * o["plat_ebitda"][ytv] / (1 + r) ** (ytv - 2026)
    return v

def tax_cf(o, holiday_end=2036, levy=0.02, bpt=0.15, dep_years=10):
    """Simple tax: levies (Zakat 1% + KFAS 1%) on profit throughout; 15% draft BPT after the KDIPA holiday.
    Profit = EBITDA - straight-line depreciation of window capex; losses carried forward."""
    dep = {y: 0.0 for y in YEARS}
    for y in YEARS:
        cx = max(0.0, o["w_capex"][y] - (o["p"]["W"]["bond_cash"] if o["p"].get("W") and y == o["p"]["W"]["award"] else 0.0))
        for k in range(dep_years):
            if y + k in dep: dep[y + k] += cx / dep_years
    loss, tax = 0.0, {}
    for y in YEARS:
        prof = o["ebitda"][y] - dep[y]
        if prof < 0: loss += -prof; tax[y] = 0.0; continue
        use = min(loss, prof); loss -= use; tp = prof - use
        rate = levy + (bpt if y > holiday_end else 0.0)
        tax[y] = tp * rate
    return tax

def summary(o):
    cum = o["cum"]
    peak = -min(0.0, min(cum.values()))
    peak_year = min(YEARS, key=lambda y: cum[y])
    be = next((y for y in YEARS if o["ebitda"][y] > 0 and all(o["ebitda"][z] > 0 for z in YEARS if z >= y and z <= y + 2)), None)
    pbe = next((y for y in YEARS if o["plat_ebitda"][y] > 0 and all(o["plat_ebitda"][z] > 0 for z in YEARS if z >= y and z <= y + 2)), None)
    cpos = next((y for y in YEARS if cum[y] > 0), None)
    return dict(peak=peak, peak_year=peak_year, be=be, plat_be=pbe, cum_pos=cpos)

def irr(cfs):
    lo, hi = -0.99, 2.0
    f = lambda r: sum(v / (1 + r) ** i for i, v in enumerate(cfs))
    if f(lo + 1e-9) * f(hi) > 0: return None
    for _ in range(300):
        mid = (lo + hi) / 2
        if f(mid) > 0: lo = mid
        else: hi = mid
    return (lo + hi) / 2

W_LATE = dict(award=2032, live={2035: 0.60}, full=2036, term_start=2035, capex_phase={2033: .45, 2034: .45, 2035: .10},
              opex_frac={2035: 0.80}, build_fte={2033: 35, 2034: 35, 2035: 10})

def with_W(p, late=True, **kw):
    """Base option: GCS bridging extension to 2032, award 2032, window live 2035 (60%), full 2036."""
    q = copy.deepcopy(p); W = copy.deepcopy(W_BASE)
    if late: W.update(W_LATE)
    W.update(kw); q["W"] = W
    q["name"] = p["name"] + " + window role"
    return q

def without_W(p):
    q = copy.deepcopy(p); q["W"] = None; q["name"] = p["name"] + " without the window role"; return q

def w_cf(o):
    """Sila's window-role cash flows alone (revenue less incremental opex, capex, bond), from award to bond release."""
    p = o["p"]; W = p["W"]
    if not W: return {}
    t1 = W["term_start"] + W["term"] - 1
    cf = {}
    for y in YEARS:
        if y < W["award"] or y > t1 + 1: continue
        cf[y] = o["stage"]["S4"][y] - o["w_opex"][y] - o["w_capex"][y]
    return cf

# ---------------- option B: Sila as a licensed brokerage (06 section 4b) ----------------
def brokerage(p, share, fee=30.0, decl_per_broker=2000, loaded=30000, support_ratio=0.25, guarantee=0.05e6):
    """revenue and contribution by year; share is a ramp of national declarations (brokered imports + exports)."""
    decl = p["sea_imp"] + p["air_imp"] * p["air_brokered"] + p["land_imp"] + p["exp_decl"]
    out = {}
    for y in YEARS:
        n = decl * 1000 * vol_index(p, y) * share[y]
        rev = n * fee
        staff = n / decl_per_broker * (1 + support_ratio)
        cost = staff * loaded * 1.03 ** max(0, y - 2027) + (guarantee * 0.1 if n else 0)
        out[y] = (rev, rev - cost, staff)
    return out

# ---------------- option P: PPP project company with Sila as prime (25% stake + O&M at cost +12%) ----------------
P_BASE = dict(award=2032, live={2035: 0.60}, full=2036, term_start=2035, term=10,
              fee_decl=6.0, fee_permit=2.0, fee_manifest=4.0, permits=250, sea_bl=220,
              state=0.15, levy=0.02, royalty=0.10,
              capex=27.0e6, capex_phase={2033: .40, 2034: .45, 2035: .15},
              opex_standalone=7.0e6, overlap=0.125, opex_frac={2035: 0.80},
              bond_cash=7.5e6, stake=0.25, om_margin=0.12)

def run_P(p_scn, P):
    """project company cash flows (all-equity) and Sila's share. Volumes from the scenario."""
    t1 = P["term_start"] + P["term"] - 1
    decl = p_scn["sea_imp"] + p_scn["air_imp"] * p_scn["air_brokered"] + p_scn["land_imp"] + p_scn["exp_decl"]
    proj, sila, fees_t, opex_t, contrib = {}, {}, {}, {}, {}
    for y in YEARS:
        if y < P["award"] or y > t1 + 1: continue
        vi = vol_index(p_scn, y)
        live = 0.0 if y > t1 else (1.0 if y >= P["full"] else P["live"].get(y, 0.0))
        fees = vi * live * 1000 * (decl * P["fee_decl"] + P["permits"] * P["fee_permit"] + P["sea_bl"] * P["fee_manifest"])
        frac = 0.0 if y > t1 else (1.0 if y >= P["full"] else P["opex_frac"].get(y, 0.0))
        opex = P["opex_standalone"] * (1 - P["overlap"]) * 1.03 ** max(0, y - 2031) * frac
        om_fee = opex * (1 + P["om_margin"])          # project pays Sila for O&M at cost +12%
        cx = P["capex"] * P["capex_phase"].get(y, 0.0)
        if y == P["award"]: cx += P["bond_cash"]
        if y == t1 + 1: cx -= P["bond_cash"]
        cf = fees * (1 - P["state"] - P["levy"] - P["royalty"]) - om_fee - cx
        proj[y] = cf; fees_t[y] = fees; opex_t[y] = opex
        sila[y] = P["stake"] * cf + (om_fee - opex)
    return dict(proj=proj, sila=sila, fees=fees_t, opex=opex_t, decl=decl)

SC = {"Conservative": CONS, "Base": BASE, "Aggressive": AGGR}
