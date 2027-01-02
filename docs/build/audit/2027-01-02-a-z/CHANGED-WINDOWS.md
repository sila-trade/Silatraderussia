# Windows changed since the owner approved the screens (`94660a28` → `14ab72ff`)

## 1. The crawl, pictured
Both web builds served in turn on one local stack, on the crawl's world (CI's `plant.cjs`, 43 passes, no failure), HEAD's
server: `SNAP=<dir> node web/tests/e2e-live/screens-snap.cjs`, then
`python3 web/tests/e2e-live/screens-diff.py <approved> <audited>`. 146 pages (every public page and every page of every
party of the crawl, on a laptop and a phone); 12 differ. The lead's verdict on each:

| Page | What differs | Verdict |
|---|---|---|
| `the-importer /trade/new` (laptop, phone) | The supplier step: «Кто ваш поставщик?» now reads «Компания-продавец. Если указать ее электронную почту, она получит один запрос ровно на те документы, которые нужны для этой поставки; без почты ее документы добавляете вы.», the new-supplier card «Если указана почта, он получает защищенную ссылку. Учетная запись не нужна» (`changed/L_the-importer_trade-new.png`, `changed/P_the-importer_trade-new.png`) | The owner's decision: the supplier's e-mail optional at opening, the opener adds its documents (`a313e54e`). Nothing else on the page moved. |
| `Sila's reviewer /admin/` (laptop, phone) | «Последние действия» lists other entries | Data: the two pictures were taken minutes apart and the snapper's own sign-ins write the log. Not a change. |
| `Sila's reviewer /admin/audit/` (laptop, phone) | Taller | The same log, longer. Not a change. |
| `Sila's reviewer /admin/health/` (laptop, phone) | «16 мин назад» against «9 мин назад», the ledger queue's count | Clocks and queues. Not a change. |
| public `/`, `/platform/how-it-works`, `/solutions/exporters` | The hero film's frame; a product picture blank in one shot and drawn in the other | Noise (the film, a picture still loading). The public site, not the platform. |

No window on the crawl changed where the owner didn't decide.

## 2. Windows the crawl doesn't reach, changed by the commits since `94660a28`
Named from their diffs (`git log 94660a28..14ab72ff -- web/src server/src`). The workstream pictures each at the step it
meets it (the prompt, "Pictures only of what changed"), without judging it; the lead sets each beside the approved
build and judges it.

| Window | Commit | Who meets it (workstream, set-up row) |
|---|---|---|
| New shipment, supplier step, a new supplier without an e-mail; the file's supplier card after it | `a313e54e` | t2 rows 23, 24; t3 row 22 (opened late) |
| A document added for its sender, «получен вне Sila, добавлен за отправителя», on the documents tab and in the file's history | `a313e54e`, `067145c8` | t2 rows 23, 24; t5 row 9 |
| The same truck's papers (CMR, TIR carnet) offered on another file of the same broker | `a313e54e` | t2 row 23 (files 17b–17d) |
| The customs post named on the road document (CMR box 13) against the file's post: the check and its offer | `a313e54e` | t2 row 23 (17c, planted) |
| New shipment, goods step: the household and railway questions on a line whose conformity rows depend on them | `eb1524c2` | t2 row 23 (17c: 8537 and 8413) |
| Each choice under a shared act named by its own regulation | `14ab72ff` | t2 row 23 (17c); t3 row 20 (u9, u10 products) |
| The arrival posts in two groups (border crossings; inland posts) in the post picker | `eb1524c2` | t2 rows 23, 24; t5 row 17 |
| The declaration sheet waiting for the importer's ИНН (boxes 8 and 14) for a client off Sila | `a81b10d4` | t2 rows 23, 24; t5 rows 9, 21 |
| The proforma not asked once the goods shipped, or once the supplier's invoice is in (open account, collection) | `a9d84808`, `15595c60` | t2 row 24; t3 rows 1, 22; t4 rows 3, 4 |
| Places printed with their country after a slash or a dash, found by name (the reader's fields) | `f17db7f3` | t2 rows 23, 24 |
| Pages whose facts moved into the rules core without a change meant (`/admin/monitoring`, the bank's space, adding a person at a company, the regulation page, tables) | `86297bed` | t4 (bank space), t1 (adding a person), the crawl for the rest (no difference above) |

## 3. After the run
The lead's verdict on each picture the workstreams take of the windows in section 2, approved and audited side by side.
