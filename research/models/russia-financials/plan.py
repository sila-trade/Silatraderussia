# The Russian business plan's revenue (brand/deck/build_plan_ru.py, "Прогноз выручки"): revenue only, RUB bn, by stream,
# in 2026 prices (no indexation), import volume held flat at 2025's level.
#
# The plan starts from the mandate, as CargoX's did in Egypt (owner, 9 Nov): the trade documents behind every import go
# through Sila before the goods arrive, by a decision of the Government and FCS, mandatory for every import from 2027. Russia has no channel for these documents today (research/notes/15_ext_russia_market.md §9):
# customs gets the carrier's preliminary information and the declarant's copies, nothing from the documents' issuers.
#
# The importer pays (owner, 10 Nov: "importers pay"). In Egypt the foreign exporter pays CargoX; in Russia the fee is the
# Russian importer's, in roubles: the party the rule binds and the state can hold to it, with no payment from abroad.
#
# Every figure is volume x share x price, by year. The check is mandatory from the start (owner, 10 Nov: "mandatory use
# straight off the bat"): every import declaration pays the check fee from 2027; the one figure that grows is the share
# of import declarations Sila files itself.
#   import declarations  about 2.4m a year (FCS released 3.88m declarations in 2025; Central e-customs' mix is 63%
#                        imports; §5 of the note). One import declaration stands for one shipment checked.
#   check fee            RUB 3,000 a shipment (about USD 35, CargoX's share of an Egyptian filing: USD 31-35), paid by the
#                        importer, on every import from 2027.
#   declarations         Sila in FCS's register of customs representatives (no change of rule needed), filing from the
#                        checked documents it already holds for every import, at the bottom of today's open price lists
#                        (RUB 12,000 a declaration; RUB 12,000-26,000 quoted, Aug 2026): 4% of import declarations in
#                        2027, the yearly growth of 2027-2031 twice the earlier plan's (owner, 10 Nov: 4, 8, 12, 16, 22%),
#                        then as before (+3, +2, +2, +2 points): 31% by 2035.
# The banks and the imports of other countries are not in these figures.
YEARS = list(range(2027, 2036))
IMPORT_DECL = 2.4e6
CHECK_FEE, DECL_FEE = 3000.0, 12000.0
# Sila's own declarations: the one share that grows
DECL = {2027: .04, 2028: .08, 2029: .12, 2030: .16, 2031: .22, 2032: .25, 2033: .27, 2034: .29, 2035: .31}
CHECK, DECLARING = "Предварительная проверка", "Декларирование"


def plan():
    return {CHECK: {y: IMPORT_DECL * CHECK_FEE / 1e9 for y in YEARS},
            DECLARING: {y: IMPORT_DECL * DECL[y] * DECL_FEE / 1e9 for y in YEARS}}


def total(o, y):
    return sum(v[y] for v in o.values())


if __name__ == "__main__":
    o = plan()
    for s, v in o.items():
        print(f"  {s:26}", " ".join(f"{v[y]:5.2f}" for y in YEARS), f"| 2027-35 {sum(v.values()):5.1f}")
    print(f"  {'итого':26}", " ".join(f"{total(o, y):5.2f}" for y in YEARS), f"| 2027-35 {sum(total(o, y) for y in YEARS):5.1f}")
