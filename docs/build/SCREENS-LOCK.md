# Screens lock

The owner settled the screens on 24 December 2026, after 42 walkthrough videos, 110 comments and three rounds of
answers (`docs/build/audit/2026-12-23/Sila-screens-decisions.pdf`: every screen, every comment, every answer, the
decision). Only what that PDF marks «Делаем» changes a screen; everything else stays as the videos show it.

What the owner took out stays out (the owner: «чтобы эта сука больше никогда не возвращалась»).
`server/scripts/check-screens.mjs` holds one entry per removal and fails a commit (`scripts/check.sh`, and CI's
`npm run check:core`) whose product code, tests, deployment settings or CI bring one back. A new removal adds its
entry there and its row here, in the same commit.

| Removed | The owner's decision | Since |
| --- | --- | --- |
| UN Comtrade prices beside a declared value: the source, its job and table, the "far below / far above the export price" signals, the price lines on customs' value card | c5: «к рф базе данных должна быть привязка»; first option, nothing in its place. Russia publishes no per-code import prices since 2022; the documents' own cross-checks stay | 24 Dec 2026 |
| The export declaration's card and line on customs' «Товары и стоимость» | c26: «экспортная декларация какое отношение имеет к нам?» The export declaration check between the file's documents stays on «Проверки» | 24 Dec 2026 |
