# 0016 · A regulation watcher reads the government sources Sila's rules rest on; a reviewer decides what a change means

**Context.** Sila's document rules (which documents a file needs, from whom, by when) cite the regulations they come
from: KGAC's circulars and instructions, the Kuwait Ports Authority's process for delivery orders, PAFN's procedures for
imported food, the US International Trade Administration's guide to Kuwait's import documents, and Kuwait's tariff with
PAI's conformity list. Those change without notice. Rules that no longer match them make Sila ask for the wrong
documents. The owner asked for the current rules now and a watcher, weekly for now, easily made daily.

**Decision.**
- **A list of sources, as code.** `server/src/regulation/sources.ts` names each source: its publisher, its address, the
  rules that cite it, and where on the page its content runs (markers on the page's own text), so menus, banners and
  visitor counters don't count as a change. A page whose markers are gone has changed its layout: that is reported, and
  the list is updated.
- **Read on a schedule.** The server reads each source every `REGULATION_WATCH_EVERY_HOURS` (168, a week; 24 makes it
  daily), when `REGULATION_WATCH=on`. The first read is a source's baseline. Each later read is compared with the last,
  line by line (a table row is one line). A source that can't be read keeps its last good text, shows why, and is tried
  again after six hours. A document that isn't a page (a PDF) is compared by its bytes.
- **A change goes to a person.** What changed (the lines the page says now and no longer says) goes through the rules
  as `regulationChanged`: Sila's admin hears of it, and it waits on the rules page. Sila's reviewer reads it at the
  source and says what it means for Sila's rules: no change, or the rules changed for it (made in the rules editor, or
  in a release), with the reason. That decision is signed, audited and in the ledger. Nothing in the rules changes by
  itself: the watcher only notices; the publisher decides its regulation, and Sila's reviewer decides Sila's rules
  (CLAUDE.md: AI reads uploads only; every rule is a fixed rule).
- **Only Sila sees it.** What the watcher found is Sila's to review; no other company's view carries it.
- **Kuwait's tariff is data, not a page.** The tariff and PAI's conformity list are refreshed by `npm run ref:tariff`
  and imported as a new tariff version (the job monitoring says when the copy in use is more than four months old).

**Costs.** Each source is a page Sila doesn't control: a redesign needs its markers updated. KGAC's sites answer only
from Kuwait, so its circulars are read once Sila runs there (gate G1); until then the watcher shows them unreachable.
A change at a source is only as useful as the reviewer who reads it.
