# Consolidation: why defects keep coming back, and the way to one line of code

15 December 2026. The audits keep finding defects of the same few kinds. This page names the kinds (root causes),
gives the evidence, says what is now fixed at the root and what still is not, and sets the steps to one consolidated
line of code that a release, the developers and the schedules all use.

## 1. The root causes

| | Root cause | Evidence | What it produces |
|---|---|---|---|
| RC-A | **Who may act is written in three places.** The act table (`workflow/acts.ts`), the rules (`policy.ts`) and the server's list of desks per command (`server/src/core/registry.ts`, 122 hand-written `ws` lists). They are kept in step by hand. | Audit SR-06; manual broker run F16 (`recordRelease` let in only from the trade desk, so the broker got 403); F14 and FD-01 (step shown to one company, rule allowing another). | A button that refuses, a step shown to the wrong company, a notice to someone who can't act. |
| RC-B | **New ways of running a file never reach the generated walks.** The walks vary a hand-written list of choices (`DIMS`, `server/test/journeys.test.ts`). The broker opening a file for a client off Sila (AU1, 13 December) was added to the product and to no walk. | Its first three walks found 17, 48 and 17 problems, and 16 of its first 21 pairwise walks failed; the defects of the manual broker run (F1–F16) were all of this kind. | Every check the walks make (who acts at each step, the act table against the rules, the server replay, the page texts, the notices) never runs on the new way; defects surface only by hand. |
| RC-C | **"The importer" is hard-coded.** 64 rules and notices in `policy.ts` and `actions.ts` compare with `s.importer` or send to it directly; the core names `s.importer` 683 times in 56 files. | F2–F9 of the manual broker run: steps and notices went to a client that is not on Sila. | Any arrangement where someone else stands for the importer breaks in many places at once. |
| RC-D | **Two notice systems.** The act table tells each party of a step; `actions.ts` also sends hand-written notices (`tellImporterOf`, `tellDeclarant`, 23 direct `notify(…, s.importer, …)`). | The notices to the off-Sila client (F5, F9); backlog row 60 (C2). | Notices the act table doesn't know of, so its checks don't cover them. |
| RC-E | **The test cast is Latin.** The walks' companies are named in Latin letters, the product's in Russian (ООО «…»). | The «said twice» check read the guillemets of a Russian company name as quotation marks; nothing walked one. | Defects in Russian names, quotes and cases reach screens. |
| RC-F | **Three lines of code.** `origin/main` (63f140df, 18 November, 736 commits behind), the developers' `dev/main` (d5beafe1), and the working branch. The schedules run from `main`. | SR-08: the weekly A–Z and nightly load runs test code three weeks old. | The developers review a line that is not what runs; scheduled tests prove nothing about the release. |

## 2. Fixed at the root (this commit)

- **RC-B, the walks follow the product.** The broker's client off Sila is a walk choice (`broker: "alone"`), walked
  pairwise with every other choice; a guard test (`every choice at the opening is walked`) fails when a field is added
  to the opening (`createShipment`) without a walk choice or turn that varies it, or a stated reason why no step reads it.
- **RC-A, the server's desk lists are checked by the walks.** The server replay (`walk-commands.test.ts`) recorded each
  command once, by whoever used it first, so a broker taking a step the importer usually takes was never replayed. It now
  records each command once per desk that uses it (243 replays, from about 170). The importer's side is one constant
  (`IMPORTER_SIDE`) in the registry, not six copies. The first per-desk replay found two more of the same kind: the
  recorder kept its own hand-picked list of the deployment's switches and missed Sila's help desk (now one function,
  `env.ts switches`, that the recorder reads), and the daily e-mail numbered its messages in whatever order the people
  were loaded, so the server and the rules disagreed (now in a fixed order, `actions.ts sendDigests`). The database
  lane finds Keycloak where the tests are told it is (`TEST_KEYCLOAK_URL`), not on a fixed port.
- **RC-C, one fact for who stands for the importer.** `importerSide` (`view.ts`): the importer, or the broker running
  its client's file off Sila (ТК ЕАЭС ст. 405). The act table (`actsNow`), the rules of the importer's side of the file
  (release, originals received, the contract reused, exemption, industry, distribution, the refusal of a request) and the
  notices read it. The client's own bank, money and choice of broker stay the client's. A guard
  (`importer-hand`, `server/scripts/check-facts.mjs`) holds the 64 hand-written comparisons and may only let them fall.
- **RC-D, a notice never goes to a company that is not on Sila.** `notify` drops a notice to the broker's off-Sila
  client (`clientOffSila`), whatever system sent it.
- **RC-E.** The broker's walks open the file for ООО «Балтика Фудс Трейдинг»; the «said twice» check skips quotes inside
  a known company name.
- **What the broker-alone walks found, fixed in the rules** (each a defect a manual run would have met):
  - the broker was told to sign the declaration while the freight invoice it sends for its client was still missing,
    and the refusal said the client hadn't sent it: a document it owes now leads before the declaration it signs
    (`acts.ts leadAct`), and the refusal says "You haven't sent" (`procedure.ts approveBlockers`); which documents the
    declaration is made from is now one fact both read (`engine.ts declaredFromRow`), after a first cut of the ordering
    put the delivery order ahead of the declaration (the same RC-B pattern: two places deciding one fact);
  - documents never went to customs automatically on a broker-run file (automatic sending was set only when the
    importer opened the file, and sent only in the importer's name): the broker's opening sets it and it sends in the
    broker's name (`actions.ts createShipment`, `autoPlan`; `policy.ts releaseTargets`);
  - the supplier declining the order left the file stuck: the broker is told to name another and may (`act-words.ts
    fileCondition`, `policy.ts canChangeSupplier`);
  - the original bills received, recorded by the broker for its client (`policy.ts canReceiveBills`);
  - an eBL or a bank's payment on a client off Sila had no one on Sila to act: the opening offers open account and a
    paper bill or waybill only (`policy.ts opensOn`, step 8 below);
  - a combination the walks had never reached (CIF by sea, the port agent already asked, the supplier declines): the
    agent is told to hold off, as the rules mean, and the message catalogue now names it for that notice.
- **RC-A, who may act from one source (step 6).** Which desks may send each command is one table in the rules core,
  `policy.ts COMMAND_DESKS`, and a company's desk is one function, `deskOfKind`. The server's registry builds its `ws`
  from the table (a hand-written `ws` or `link` in a registry spec no longer type-checks), and the rules refuse a command
  from a desk the table doesn't name with the server's own refusal (`not_for_this_workspace`, in the `COMMANDS`
  wrapper), so the two can no longer disagree, and every rule test and walk now runs through the same gate the server
  keeps. The 122 hand lists are gone. The table was drawn from a probe: every recorded command run, in its recorded
  state, as every company there, against the rules; no desk the rules let act was refused by the server, and 79 lists
  were wider than any rule lets act, now narrowed to their parties (the bank's, carrier's and supplier's acts to the
  trade desk; Sila's administration to Sila's desk; the declaration's own acts to the broker's). A guard
  (`hand-desks`, `check-facts.mjs`) fails a desk worked out from a company's kind anywhere but `deskOfKind`; three such
  were folded in (company registration, the register page, the desks page).
- **RC-D, one way to tell the importer's side (step 5).** A command tells the importer of its file through one function,
  `actions.ts tellImporter`: whoever stands for the importer (`importerSide`), on its own desk, never the company acting;
  with `own`, a matter that stays the client's own (its bank, its money, its credit), to the importer alone. The 23
  direct `notify(…, s.importer, …)` calls, `tellImporterOf` and the agencies' news are on it, and the act table tells
  the importer's side the same way (`act-words.ts actNotices`: the importer asked of an act, told of it, or told as the
  file's owner). The `importer-hand` guard fell from 63 to 38, the comparisons of who acts left in the rules.
- **RC-D, requests for documents from the act table (C2, 15 December).** Whether, and for what, a company is asked for
  documents now is one rule: the act table's open rows (`act-words.ts actNotices`), which read the same holds as the
  commands and the company's own list (`bank.ts heldBack` in `acts.ts actsNow`: a document held for the credit, the
  payment in advance or the proforma waits for it). A command's request on a file the table tells is kept aside
  (`actions.ts notify`): its words go out where it asks for just what the table asks (the credit's documents, an invoice
  to fix), the table's words where it asks for more or less, and nothing where the table asks for nothing now: the
  delivery order before the goods arrive, a veterinary certificate before the import permit it is made to, a supplier
  asked for an eBL its carrier issues. A company newly named to a document that still waits (an agent named before the
  arrival or the bank's release) hears it from the command that named it. Who sends a document in another's place is
  told from the table too, to the importer's side, its broker and, for the transport document, the supplier, never the
  company that named it. Found by running every walk with both recorded side by side: the table missed one case, a
  document passing to a new company while open (the forwarder the supplier names, the company it hands its documents
  to), now asked. Four command requests worded as the table words them are gone; 15 keep their own words (guard
  `hand-asks`, which may only fall).
- **RC-E, the walks' cast is Russia's practice (step 7).** Half the walks, fixed by a hash of each walk's name, run with
  every seeded company under another name as its people type it in: Cyrillic with its legal form (ООО «…», АО, ПАО, ИП
  and the owner's name), one with quotes inside its name (ООО «ТД „Граница“»), the foreign suppliers in their own form
  (Co., Ltd., GmbH, A.Ş., S.L., FZE, Pvt. Ltd.), their people in their own script (`journeys.test.ts` CAST, inCast). It
  runs in every lane; the `SILA_CAST` switch, which no lane ran, is gone. The companies the walks create in Russia are
  named the same way (the port agents, ПАО Сбербанк, АО «Альфа-Банк», the brokerage and the trading company that
  register). Expectations that named a seeded company by hand read it through the cast (`as`, `asRe`).
- **RC-F, one deploy branch.** `sila-ru` holds the checked head the sandbox should run.

## 3. The steps to consolidation

In order. Each ends with `scripts/check.sh` passed and one commit; none needs another market's work.

| # | Step | Done when |
|---|---|---|
| 1 | **One deploy line.** The Render service `sila-ru` builds from branch `sila-ru`, not the working branch; `sila-ru` moves only by fast-forward to a head whose checks passed. | Owner's OK to repoint the service (a Render change). |
| 2 | **`main` is what runs.** `main` fast-forwards to `sila-ru` after CI's release run passes on it and the owner says so. The developers branch from `main` and send pull requests into it; `dev/main` is retired once merged. | Owner's OK to move `main` (736 commits); the developers told. |
| 3 | **Schedules back on**, on `main` (SR-08). | After step 2. |
| 4 | **Retire the extra branches**: `claude/friendly-darwin-9n7npx`, `dev/main` after step 2. | Nothing open on them. |
| 5 | **One way to tell the importer's side, and one rule for who is asked.** Done: `tellImporter`, the act table telling `importerSide`, and requests for documents and who sends one decided by the table, its open rows reading the commands' holds (section 2, RC-D). | `notify(…, s.importer, …)` gone from `actions.ts`; `importer-hand` 63 → 38. Done. |
| 6 | **Who may act from one source.** Done: one table, `policy.ts COMMAND_DESKS`, read by the server's registry and checked by the rules (section 2). | The 122 hand-written `ws` lists gone. Done. |
| 7 | **Russian test cast.** Done: half the walks in the cast of Russia's practice, in every lane (section 2). | `SILA_CAST` gone; the walks green. Done. |
| 8 | **Payments and title under the broker's client file.** A customs representative acts for its client before customs, not with its bank (ТК ЕАЭС ст. 405), and an eBL passes only between verified companies on Sila. Done for now: the opening offers open account and a paper bill or waybill only on a client off Sila (`policy.ts opensOn`), and the walks follow it. | Owner's decision whether to design the client's bank steps and eBL for a client off Sila, or keep it so. |
| 9 | **Every new arrangement enters the walks first.** A new way of opening or running a file is a walk choice before it is a screen (the guard of step 2 enforces it for the opening's fields). | Standing rule in `CLAUDE.md` (Working rules). |

## 4. Where the defects came from, in one line

Each audit wave added a way of working to the product faster than to the walks, and the walks are what checks who acts,
who is told and what the server lets in. The guards above make the walks follow every opening choice and every desk
that acts, so a defect of these kinds now fails a commit instead of reaching a manual run.
