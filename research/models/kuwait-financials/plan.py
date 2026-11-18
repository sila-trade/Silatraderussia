# The business plan deck's revenue (brand/deck/build_plan.py, "Modelled revenue"): revenue only, KD m, by stream.
#
# Sila works with documents and technology, so no port or terminal service earns anything here: delivery orders, air cargo
# release, gate appointments and port-community subscriptions are out (the delivery order stays a document in the file),
# and so is the eBL fee (the eBL is a function of the file, not a product). Customs' own desk fee is a government
# contract, which the deck leaves unpriced. Everyone in Kuwait uses Sila free, for quick adoption: no company plans,
# premium seats, bank checks or exception fees (m2's platform lines are left out). What is left, by the plan's steps:
#   filing fee       the mandate (2027): KD 10 a file, CargoX's take in Egypt, paid by the foreign exporter; the broker
#                    who files keeps 10%, and nobody does on the files Sila declares itself. Not charged in full until Sila
#                    also declares: the fee rises month by month through the mandate's first year (half of it on average)
#                    and is charged in full from the next
#   declarations     brokerage optional (2027, with the mandate): Sila declares at the bottom of today's broker fees (KD 30
#                    by sea, KD 15 for air, land and exports; research 09 §2.3), 5% of all declarations in its first year and
#                    half of them from 2028. Filing is automated from Sila's checked sheet
#   customs system   a separate product, built only once its contract is secured: Kuwait contracts Sila to build the new
#                    customs system (2028), Sila builds it (2029), and it goes into service in 2030 as the current system's
#                    contract ends; the national fees stay with the state. Counted here as maintenance and support, KD 5m a
#                    year from 2030 (the owner's figure); the build is priced by its contract and not included
# The plan follows the owner's action plan (brand/deck/build_timeline.py): mandatory for imports by month 12 of 2027.
# The other government technology contracts are not in these figures.
import copy
import m2
from m2 import ramp, RY, vol_index

AF = [.04, .14, .28, .42, .55, .66, .75, .82, .88]   # Aggressive file_share
AP = [0, 0, .10, .30, .50, .60, .68, .74, .78]       # Aggressive file_paying
ZERO = ramp([0] * 9)
NO_PORTS = dict(edo_share=ZERO, air_share=ZERO, appt_share=ZERO, subs_share=ZERO, ebl_sila=ZERO, kgac_fee={2031: 0.0}, kgac_fee_after=0.0, W=None)
DECL = [.05] + [.50] * 8                            # share of all declarations Sila files, 2027-35, when it declares from 2027
CUSTOMS_RUN = 5e6                                     # maintenance and support of the new customs system, a year


def no_ports(p):
    q = copy.deepcopy(p)
    q.update(copy.deepcopy(NO_PORTS))
    return q


def mandate_from(p, start, fee=10.0, comm=0.10):
    """customs makes Sila the mandatory pre-arrival system from `start`: 70%, 90%, then 95% of files, every one paying `fee`"""
    q = no_ports(p)
    k = RY.index(start)
    q["file_share"] = ramp((AF[:k] + [.70, .90] + [.95] * 9)[:9])
    q["file_paying"] = ramp((AP[:k] + [1] * 9)[:9])
    q["p_file"] = fee
    q["broker_comm"] = comm
    return q


def declarations(p, y, share, sea=30.0, other=15.0):
    s = share.get(y, 0.0)
    return 1000 * vol_index(p, y) * s * (p["sea_imp"] * sea + (p["air_imp"] * p["air_brokered"] + p["land_imp"] + p["exp_decl"]) * other)


def fee_ramp(start):
    """share of the full filing fee charged each year: half on average in the mandate's first year, in full after"""
    return {y: (0.0 if y < start else 0.5 if y == start else 1.0) for y in RY}


def streams(p, decl_share=None, ramp_fee=None, run_from=None):
    """revenue by stream and year (KD)"""
    o = m2.run(p)
    R = o["R"]
    out = {k: {} for k in ("Filing fee", "Declarations", "Customs system")}
    for y in RY:
        ds = decl_share.get(y, 0.0) if decl_share else 0.0
        gross = R["S2 Importer file fee (net of broker share)"][y] / (1 - p["broker_comm"]) if p["broker_comm"] < 1 else 0.0
        out["Filing fee"][y] = gross * (1 - p["broker_comm"] * (1 - ds)) * (ramp_fee.get(y, 1.0) if ramp_fee else 1.0)
        out["Declarations"][y] = declarations(p, y, decl_share) if decl_share else 0.0
        out["Customs system"][y] = CUSTOMS_RUN if run_from and y >= run_from else 0.0
    return out


def shift(vals, years):
    return ramp(([0] * years + vals)[:9])


CASES = {
    "The plan": (mandate_from(m2.AGGR, 2027), ramp(DECL), fee_ramp(2027), 2030),
    "Mandate in 2030": (mandate_from(m2.AGGR, 2030), shift(DECL, 3), fee_ramp(2030), 2033),
    "Accredited, no mandate": (no_ports(m2.AGGR), None, None, None),
    "A customs pilot": (no_ports(m2.BASE), None, None, None),
    "No government decision": (no_ports(m2.CONS), None, None, None),
}

if __name__ == "__main__":
    for name, (p, ds, fr, rf) in CASES.items():
        s = streams(p, ds, fr, rf)
        tot = {y: sum(s[k][y] for k in s) for y in RY}
        print(f"{name:24s}", " ".join(f"{tot[y] / 1e6:5.2f}" for y in RY), f"| 2027-35 {sum(tot.values()) / 1e6:.1f}")
        if name == "The plan":
            for k in s:
                print(f"  {k:22s}", " ".join(f"{s[k][y] / 1e6:5.2f}" for y in RY), f"| {sum(s[k].values()) / 1e6:.1f}")
