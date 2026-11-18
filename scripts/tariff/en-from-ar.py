"""Put the English of Kuwait's tariff lines back in step with their Arabic (web/public/data/kw-tariff.json).

    python3 scripts/tariff/en-from-ar.py --check     # say what the corrections would change, change nothing
    python3 scripts/tariff/en-from-ar.py             # apply them

Run it after `scripts/tariff/build.py`, which realigns the file on the official texts: that step takes the GCC
tariff's own English, and the corrections here are read against the Arabic of the line, so they go on last.

Kuwait's published tariff carries the Arabic text of each line as the law has it and an English text that is often a
rough, sometimes wrong, rendering of it: a line reading "قمصان للنوم من حرير" (silk nightshirts) is published as
"Silk sleeveless shirts", "سواعد" (forearms) as "Swords", "طبليات معدنية" (metal pallets) as "METAL TRUNTABLES".
Sila shows the English to importers, forwarders and brokers who read no Arabic, and the reader matches goods against
it, so a wrong line misleads both. Every line was read against its Arabic and, where the English did not say what the
Arabic says, rewritten in the name the trade and the nomenclature use (the HS's own wording where the line is an HS
one, Kuwait's practice where the line is Kuwait's own).

The Arabic is never touched. It is the text the law itself carries, taken from the originals, and the corrections are
read *from* it: this step writes each line's English and nothing else, and refuses to write the file at all if any
other part of a line has moved.

`en-from-ar.tsv` holds one row per code: the code, the English as the source publishes it, and the English to put in
its place. The source English is kept so a later refresh cannot apply a correction to a line whose text has changed:
such a line is reported and left alone, to be read again. Applying twice changes nothing.

`en-from-ar-names.tsv` does the same for the whole descriptions (`names`, the GCC tariff's long text of a line), by
the same rule: a row is the code, the English as published, the English to use, read from the line's Arabic.

`en-from-ar-questions.tsv` lists the lines whose Arabic and English disagree in a way the sources do not settle, and
`en-from-ar-skipped.tsv` the lines left as published, both for the owner to decide.
"""
import argparse, json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
FILE = ROOT / "web" / "public" / "data" / "kw-tariff.json"
TSV = Path(__file__).resolve().parent / "en-from-ar.tsv"
NAMES = Path(__file__).resolve().parent / "en-from-ar-names.tsv"


def rows(tsv=TSV):
    out = []
    if not tsv.exists():
        return out
    for n, line in enumerate(tsv.read_text(encoding="utf-8").splitlines(), 1):
        if not line.strip():
            continue
        parts = line.split("\t")
        # the source English is empty where the published line carries none at all
        if len(parts) != 3 or not parts[0].strip() or not parts[2].strip():
            raise SystemExit(f"{tsv.name}:{n}: a row is code, the source English, the English to use")
        out.append(tuple(parts))
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--check", action="store_true", help="report only")
    args = ap.parse_args()

    raw = FILE.read_text(encoding="utf-8")
    data = json.loads(raw)
    lines = data["lines"]
    before = [[row[0], row[2], *row[3:]] for row in lines]  # everything but the English, to compare after
    where = {}
    for i, row in enumerate(lines):
        where.setdefault(row[0], []).append(i)

    todo, done, gone, moved = 0, 0, [], []
    for code, was, now in rows():
        ix = where.get(code)
        if not ix:
            gone.append(code)
            continue
        for i in ix:
            have = lines[i][1]
            if have == now:
                done += 1
            elif have == was:
                todo += 1
                if not args.check:
                    lines[i][1] = now
            else:
                moved.append((code, have))

    # the whole descriptions, the same way: their English only
    names = data.get("names", {})
    names_before = {c: v[1:] for c, v in names.items()}
    for code, was, now in rows(NAMES):
        nm = names.get(code)
        if not nm:
            gone.append(code)
            continue
        if nm[0] == now:
            done += 1
        elif nm[0] == was:
            todo += 1
            if not args.check:
                nm[0] = now
        else:
            moved.append((code, nm[0]))

    print(f"{len(rows()) + len(rows(NAMES))} corrections: {todo} to apply, {done} already in the file")
    if gone:
        print(f"{len(gone)} codes are no longer in the tariff: {', '.join(gone[:8])}{' …' if len(gone) > 8 else ''}")
    if moved:
        print(f"{len(moved)} lines whose English is neither the source's nor the correction's; read them again:")
        for code, have in moved[:10]:
            print(f"  {code}  {have}")
    if not args.check and todo:
        # the Arabic is the law's own text: this step writes the English and nothing else
        after = [[row[0], row[2], *row[3:]] for row in lines]
        if after != before:
            moved = next(i for i, (x, y) in enumerate(zip(before, after)) if x != y)
            raise SystemExit(f"refusing to write: line {lines[moved][0]} changed outside its English")
        if {c: v[1:] for c, v in names.items()} != names_before:
            raise SystemExit("refusing to write: a whole description changed outside its English")
        FILE.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        print(f"written {FILE.relative_to(ROOT)}")
    raise SystemExit(1 if gone or moved else 0)


if __name__ == "__main__":
    main()
