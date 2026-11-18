# Sila cost-base model 2027-2031 (KWD). All inputs are labelled estimates unless sourced in the report.
FX = 3.25
YEARS = [2027, 2028, 2029, 2030, 2031]

# Year-end headcount, base case, by function
HC_BASE = {
 "Leadership (CEO, CTO, COO; CFO from 2028)":            [3, 4, 5, 5, 6],
 "Engineering (backend, frontend, mobile, SRE, QA, EDI)": [12, 18, 28, 36, 42],
 "Product and design (incl. Arabic content)":            [3, 5, 7, 8, 9],
 "AI and data":                                          [3, 5, 7, 9, 10],
 "Security (CISO, security eng., GRC)":                  [2, 3, 5, 6, 7],
 "Operations: KYB and document review":                  [4, 6, 9, 12, 14],
 "Sales and partnerships":                               [3, 5, 7, 8, 9],
 "Customer success (Arabic + exporter languages)":       [3, 5, 7, 9, 11],
 "Field team (ports, airport, land borders)":            [2, 3, 5, 6, 7],
 "Government relations":                                 [1, 2, 2, 3, 3],
 "Legal and compliance":                                 [1, 2, 3, 3, 4],
 "Finance, HR, admin (incl. PRO)":                       [3, 4, 5, 6, 7],
}
START_2027 = {"low": 6, "base": 10, "high": 14}   # stage-0 team at end-2026
HC_SCALE = {"low": 0.70, "base": 1.0, "high": 1.35}

# Monthly employer-paid gross salary (KWD), base, blended Kuwaiti/expat and seniority
SAL = {
 "Leadership (CEO, CTO, COO; CFO from 2028)": 5000,
 "Engineering (backend, frontend, mobile, SRE, QA, EDI)": 1750,
 "Product and design (incl. Arabic content)": 1800,
 "AI and data": 2000,
 "Security (CISO, security eng., GRC)": 2300,
 "Operations: KYB and document review": 1000,
 "Sales and partnerships": 2000,
 "Customer success (Arabic + exporter languages)": 1050,
 "Field team (ports, airport, land borders)": 1250,
 "Government relations": 3500,
 "Legal and compliance": 2800,
 "Finance, HR, admin (incl. PRO)": 1400,
}
KUW_SHARE = {
 "Leadership (CEO, CTO, COO; CFO from 2028)": 0.5,
 "Engineering (backend, frontend, mobile, SRE, QA, EDI)": 0.25,
 "Product and design (incl. Arabic content)": 0.3,
 "AI and data": 0.2,
 "Security (CISO, security eng., GRC)": 0.3,
 "Operations: KYB and document review": 0.5,
 "Sales and partnerships": 0.6,
 "Customer success (Arabic + exporter languages)": 0.6,
 "Field team (ports, airport, land borders)": 0.9,
 "Government relations": 1.0,
 "Legal and compliance": 0.5,
 "Finance, HR, admin (incl. PRO)": 0.6,
}
SAL_SCALE = {"low": 0.85, "base": 1.0, "high": 1.2}
WAGE_INFL = 0.03
BONUS_MONTHS = {"low": 0.0, "base": 1.0, "high": 2.0}
PIFSS = 0.115; PIFSS_CAP = 2750
EOSI = 15/26/12   # 15 days per year, daily = monthly/26 -> share of annual pay
PER_HEAD = {  # KWD per FTE per year
 "medical": {"low": 300, "base": 400, "high": 550},
 "training": {"low": 400, "base": 750, "high": 1200},
 "equipment_saas": {"low": 1100, "base": 1500, "high": 2000},
 "office": {"low": 10*10*12, "base": 12*12*12, "high": 14*14*12},
}
EXPAT_GOV = 100 + 20 + 20   # health fee + iqama + permit renewal (KWD/yr)
EXPAT_TICKET = 250
PERMIT_NEW = 150
RECRUIT = {"low": 0.08, "base": 0.15, "high": 0.20}  # share of annual salary per new hire
RECRUIT_AGENCY_SHARE = 0.5
COMMISSION = 0.15

def headcount(s):
    out = {}
    for f, v in HC_BASE.items():
        out[f] = [max(1, round(x*HC_SCALE[s])) for x in v]
    return out

def people(s):
    hc = headcount(s)
    rows = []
    totals_end = [sum(hc[f][i] for f in hc) for i in range(5)]
    start = START_2027[s]
    res = {"payroll":[0]*5, "oncost":[0]*5, "perhead":[0]*5, "office":[0]*5, "fte_avg":[0]*5, "fte_end":totals_end, "kuw_share":[0]*5}
    prev_tot = start
    prev = {f: hc[f][0]*start/totals_end[0] for f in hc}
    for i, y in enumerate(YEARS):
        infl = (1+WAGE_INFL)**i
        kuw_fte = 0; fte_tot = 0
        for f in hc:
            end = hc[f][i]; beg = prev[f]
            avg = (beg+end)/2
            hires = max(0, end-beg) + 0.12*avg   # growth + 12% attrition backfill
            m = SAL[f]*SAL_SCALE[s]*infl
            annual = m*12
            pay = avg*annual
            bonus = avg*m*BONUS_MONTHS[s]
            comm = pay*COMMISSION if f.startswith("Sales") else 0
            ks = KUW_SHARE[f]
            pifss = avg*ks*PIFSS*min(m, PIFSS_CAP)*12
            eosi = (pay)*EOSI
            expat = avg*(1-ks)*(EXPAT_GOV+EXPAT_TICKET) + hires*(1-ks)*PERMIT_NEW
            recruit = hires*annual*RECRUIT[s]*RECRUIT_AGENCY_SHARE
            res["payroll"][i] += pay + bonus + comm
            res["oncost"][i] += pifss + eosi + expat + recruit
            res["perhead"][i] += avg*(PER_HEAD["medical"][s]+PER_HEAD["training"][s]+PER_HEAD["equipment_saas"][s])
            res["office"][i] += avg*PER_HEAD["office"][s]
            kuw_fte += avg*ks; fte_tot += avg
            prev[f] = end
        res["fte_avg"][i] = fte_tot
        res["kuw_share"][i] = kuw_fte/fte_tot
    return hc, res

# Non-people lines (KWD per year)
def lines(s):
    L = {}
    host_m = {"low":[4,7,12,18,25], "base":[7,12,22,32,42], "high":[10,18,35,50,70]}[s]
    L["Hosting in Kuwait (primary + DR site, backups)"] = [x*1000*12 for x in host_m]
    soc_m = {"low":[2,3,4,5,6], "base":[3.5,5,7,9,11], "high":[6,8,11,14,17]}[s]
    L["Security operations (24x7 SOC/MDR, SIEM, tooling)"] = [x*1000*12 for x in soc_m]
    hsm = {"low":[20,3,3,3,3], "base":[40,6,6,6,6], "high":[60,9,9,25,9]}[s]
    L["HSMs (capex + support)"] = [x*1000 for x in hsm]
    files = {"low":[15,60,120,180,210], "base":[30,120,210,300,360], "high":[45,180,300,420,480]}[s]
    usd_per_file = {"low":0.20, "base":0.40, "high":0.80}[s]
    ai = [f*1000*usd_per_file/FX for f in files]
    if s == "high":
        ai = [a + (80000 if i>=1 else 0) for i,a in enumerate(ai)]  # sovereign GPU capacity
    L["AI document reading (LLM/OCR)"] = ai
    paci = {"low":[10,8,10,15,20], "base":[25,15,22,30,40], "high":[45,30,45,60,80]}[s]
    L["PACI Mobile ID integration and fees"] = [x*1000 for x in paci]
    tsa = {"low":[2]*5, "base":[5]*5, "high":[10]*5}[s]
    L["Time-stamping (2 TSAs) and chain anchoring"] = [x*1000 for x in tsa]
    data = {"low":[12,20,30,40,50], "base":[20,35,50,65,80], "high":[35,55,80,100,120]}[s]
    L["Data and messaging (KYB, sanctions lists, tariff data, SMS/e-mail)"] = [x*1000 for x in data]
    # Compliance and corporate
    iso_usd = {"low":[35,12,12,20,12], "base":[45,20,20,30,20], "high":[70,30,30,45,30]}[s]
    L["ISO 27001 (+27701/22301 from 2028)"] = [x*1000/FX for x in iso_usd]
    pt_n = [2,3,4,5,6]
    pt_usd = {"low":12, "base":18, "high":25}[s]
    extra = {"low":[0,10,20,20,20], "base":[0,25,75,75,75], "high":[0,40,120,120,120]}[s]  # bug bounty, red team (USD k)
    L["Penetration tests, red team, bug bounty"] = [(pt_n[i]*pt_usd+extra[i])*1000/FX for i in range(5)]
    ncsc = {"low":[20,10,10,10,10], "base":[30,15,15,15,15], "high":[50,25,25,25,25]}[s]
    ncsc[1] += {"low":10,"base":20,"high":30}[s]   # eBL/IG P&I reliability audit in 2028
    L["NCSC controls, data classification, eBL audit"] = [x*1000 for x in ncsc]
    ins = {"low":[9,15,24,36,45], "base":[15,25,40,60,75], "high":[24,40,64,96,120]}[s]
    L["Insurance (cyber, PI/E&O, D&O, property)"] = [x*1000 for x in ins]
    legal = {"low":[35,45,70,100,90], "base":[55,80,120,190,170], "high":[80,120,180,280,250]}[s]
    L["Legal, audit, tax, licences"] = [x*1000 for x in legal]
    # GTM
    L["Broker onboarding programme"] = [x*1000 for x in {"low":[25,30,35,35,35], "base":[40,50,60,60,60], "high":[60,75,90,90,90]}[s]]
    L["Exporter onboarding abroad (6 origins)"] = [x*1000 for x in {"low":[30,70,100,120,130], "base":[60,140,200,230,250], "high":[100,220,300,350,380]}[s]]
    L["Events and sponsorships"] = [x*1000 for x in {"low":[25,40,55,65,70], "base":[50,80,110,130,140], "high":[80,120,160,190,200]}[s]]
    L["Brand, content, PR (Arabic/English)"] = [x*1000 for x in {"low":[20,25,30,35,35], "base":[30,40,50,60,60], "high":[50,60,75,90,90]}[s]]
    L["Travel"] = [x*1000 for x in {"low":[20,30,40,50,50], "base":[30,45,60,80,80], "high":[45,70,90,120,120]}[s]]
    # Stage 3-4 external
    L["Port community system: external integration"] = [x*1000 for x in {"low":[0,50,200,250,150], "base":[0,100,400,500,300], "high":[0,200,800,1000,600]}[s]]
    L["Stage-4 bid preparation and guarantees"] = [x*1000 for x in {"low":[0,0,120,200,0], "base":[0,0,250,400,0], "high":[0,0,400,700,0]}[s]]
    return L, files

def run(s):
    hc, P = people(s)
    L, files = lines(s)
    field_ops = [hc["Field team (ports, airport, land borders)"][i]*{"low":3000,"base":4000,"high":5000}[s] for i in range(5)]
    L["Field team operations (vehicles, devices, passes)"] = field_ops
    tot_people = [P["payroll"][i]+P["oncost"][i]+P["perhead"][i] for i in range(5)]
    tot = [tot_people[i] + P["office"][i] + sum(L[k][i] for k in L) for i in range(5)]
    return hc, P, L, files, tot_people, tot

import json
out = {}
for s in ["low","base","high"]:
    hc, P, L, files, tp, tot = run(s)
    out[s] = dict(hc=hc, P=P, L=L, files=files, tp=tp, tot=tot)

def k(x): return f"{x/1000:,.0f}"
for s in ["low","base","high"]:
    o = out[s]
    print("=== ", s)
    print("FTE end", o["P"]["fte_end"], "avg", [round(x,1) for x in o["P"]["fte_avg"]], "kuw", [round(x,2) for x in o["P"]["kuw_share"]])
    print("people", [k(x) for x in o["tp"]], "office", [k(x) for x in o["P"]["office"]])
    print("payroll", [k(x) for x in o["P"]["payroll"]], "oncost", [k(x) for x in o["P"]["oncost"]], "perhead",[k(x) for x in o["P"]["perhead"]])
    for kk, v in o["L"].items():
        print(f"  {kk}: {[k(x) for x in v]}")
    print("TOTAL KWD k", [k(x) for x in o["tot"]], "cum", k(sum(o["tot"])))
    print("TOTAL USD m", [round(x*FX/1e6,2) for x in o["tot"]])
    print("loaded per avg FTE", [round(o['tp'][i]/o['P']['fte_avg'][i]) for i in range(5)])
    print("cost per file KWD", [round(o['tot'][i]/(o['files'][i]*1000),1) for i in range(5)])
json.dump({s:{"tot":out[s]["tot"],"tp":out[s]["tp"],"office":out[s]["P"]["office"],"L":out[s]["L"],"fte_end":out[s]["P"]["fte_end"],"fte_avg":out[s]["P"]["fte_avg"],"hc":out[s]["hc"],"kuw":out[s]["P"]["kuw_share"],"files":out[s]["files"],"payroll":out[s]["P"]["payroll"],"oncost":out[s]["P"]["oncost"],"perhead":out[s]["P"]["perhead"]} for s in out}, open(__import__("os").path.join(__import__("os").path.dirname(__import__("os").path.abspath(__file__)), "costmodel.json"),"w"))
