# A–Z audit: the baseline (2 January 2027)

## What runs where
- **Hosted sandbox** (https://sila-ru.onrender.com): `GET /api/health` → `{"ok":true,"commit":"14ab72ff","web":"tu1FNt3he0Z18bpIL71Bo"}`.
  CI's release run 53275899330 passed on `14ab72ff`. The audit judges `14ab72ff`: every `path:line` is at that commit.
- **Branch head** (`claude/happy-euler-oet404`): `82383a99`. Only the audit prompt and docs changed since `14ab72ff`
  (`git diff --stat 14ab72ff HEAD -- web server contracts infra scripts` is empty, before `scripts/packs/ru-17-18.cjs`).
- **`/admin/health` («Состояние платформы») at the start:** read by the staff seat the owner names for the run, before
  the first workstream starts (filled in below).
- **The local stands:** one tree at `14ab72ff` (`git archive`, the screens built in live mode, `SOURCE_COMMIT=14ab72ff`),
  one stand per workstream (`BRIEF.md`). Health on each: `{"ok":true,"commit":"14ab72ff","web":"IjDgFDOtKaCw4OVE3Jg2T"}`
  (the local web build's id differs from the hosted one's: a build id, not a code difference).

## Guards at the audited commit
- `node server/scripts/check-home.mjs`: home ok.
- `node server/scripts/check-screens.mjs`: screens ok.
- `node server/scripts/check-facts.mjs`: facts ok (17 importer-hand, 15 hand-asks, 2 first-picked, every other count 0;
  fewer than recorded).

## The function count
By the third audit's script (`2026-12-29/LEAD/inventory.py`), at `14ab72ff`: `FUNCTIONS.csv`, 1,245 rows (1,240 at
`e1c14a69`).

| Kind | `14ab72ff` | `e1c14a69` |
|---|---|---|
| notice | 481 | 478 |
| command | 281 | 279 |
| document type | 114 | 114 |
| route (server) | 113 | 112 |
| page | 87 | 87 |
| checklist rule | 54 | |
| check | 42 | 43 |
| spec claim | 25 | |
| setting | 15 | |
| job / ops | 11 | |
| signal | 7 | 7 |
| switch | 6 | |
| pdf | 6 | |
| e-mail template | 3 | |

## Windows changed since the owner approved the screens (`94660a28`)
`CHANGED-WINDOWS.md`: both builds pictured on the crawl's world, laptop and phone, and the windows the crawl doesn't
reach, each with the workstream and set-up row that meets it.

## /admin/health at the start
(filled in by the lead with the staff seat, before the run)
