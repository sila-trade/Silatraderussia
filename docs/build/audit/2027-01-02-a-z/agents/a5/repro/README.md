Repro scripts of a5 (run on the tree at 14ab72ff, read-only):

    cd <tree>/server && npx tsx --tsconfig tsconfig.json <this folder>/<script>.ts

Paths inside assume the scripts sit in `$AZ/runs/t7/s/` beside `$AZ/app` (the tree); copy them there, or edit the
relative imports `../../../app/server/...`.

- worked.ts: W01-W09 (a5-02 W08c, a5-03 W08b, a5-04 the duty row's «ЕТТ ЕАЭС на …» under ПП 2240).
- worked2.ts: W10-W13 and the fee at each band's edge (a5-05 W10, a5-06 W12).
- pp1807.ts: the duty on two lines ПП № 1807 amended, Sila against the amended row (a5-05).
- rows-sweep.ts, t1.ts: every line's conformity rows, standing and asked (a5-01).
- litre-sweep.ts: every line with a duty per litre (a5-02 class).
- ad.ts: the anti-dumping measures and their days.
- libsweep.py: the library's sources fetched again and compared by sha256 (python3 -I libsweep.py <tree>/web/public/law out.csv).
