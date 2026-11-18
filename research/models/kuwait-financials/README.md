# Kuwait financial model

The scripts behind `research/09_FINANCIAL_POTENTIAL.md`. Plain Python 3, no dependencies.

- `m2.py`: the model engine (volumes, share ramps, prices, revenue by stream, cost engine, cash, NPV).
- `costmodel.py`: the cost-base model from research report 4 (people, hosting, compliance, go-to-market, port integration), extended year by year by `m2.py`.
- `rep.py`: scenario tables (revenue, costs, EBITDA, cash, headcount).
- `gen.py`: the tables used in research/09 §4–5.
- `sens2.py`: sensitivities (§8).
- `conc.py`: concession structures and their NPVs (§6).
- `extra2.py`: the levers tested on the Aggressive case (§1).

Run any of them from this folder, for example `python3 rep.py`.
