# 0018 · The procedure is one model in the rules core: it refuses what isn't the user's to do, and flags the rest

**Context.** The order of an import's steps was spread across the rules core, the screens and the guide: a check here,
a hidden button there, a sentence in the next step. Where they disagreed, the scenario scripts arranged the steps to
suit whichever rule held, instead of failing. One rule was wrong outright: PAFN's food release and PAI's certificate of
conformity were treated as documents the declaration waits for, while MicroClear sends a declaration to the agencies
only once the broker files it (research/20), and the agencies decide on the goods after that. Commands taken out of
turn were dropped without a word, so nothing showed that the order had been broken. A first version of this decision
then refused every step taken before its time; that forced users through a fixed sequence, while traders, brokers and
agents often have good reason to go ahead (a correction on its way, goods already at the border, a decision another
system has already made). Sila guides; the people doing the work decide.

**Decision.**
- **One procedure.** `web/src/lib/sila/procedure.ts` holds what each step waits for, as a list of blockers, each with a
  code and its reason in English and Arabic: submitting a document, preparing, approving and filing the declaration,
  customs' check and release, an agency's outcome, and each port step (the charges, the originals, the delivery order,
  collection, the container's return). The actions, the server and every screen ask it; nothing else decides the order.
- **Two kinds of blocker (`refuse.ts`).** A *refusal* stops the step: who may act (the supplier sends its own documents,
  only a licensed broker approves a declaration, only the agency records its decision, only the file's broker records
  MicroClear's results) and what the record needs (MicroClear's number on a filing, the declaration number on customs'
  check, the agency's reference on its decision, something there to act on: a prepared declaration to approve, an
  approved one to file, a filed one to check and release, a paper bill to hand in, a container to return; a step not
  taken twice; nothing on a cancelled file). A *flag* is what the procedure still has open: a document missing, out for
  correction, unconfirmed or not released to the broker, a check failing, the goods not here yet, the duty unpaid, an
  agency's release not in, the charges unpaid before the delivery order, the shipper's approval of a draft bill, a bank
  presentation not complete. The person taking the step may go past flags.
- **Refused, not ignored.** An action whose step is refused throws `Refused` with the first refusal. The browser shows
  the reason and sends nothing; the server answers 409 `{error: "refused", refused: <code>, reason}`, logs the command
  as refused, and a replay of it is refused the same way.
- **Going ahead is recorded.** A step taken past flags goes through and records them on the file (`Shipment.wentAhead`:
  the step, who, when and what was open) and in its history ("Went ahead with this still open: …"), so the importer,
  the broker, customs and the agencies see it. The screens say what is open beside the step and ask once before going
  ahead (`components/sila/go-ahead.tsx`); a signed step names it in what is signed. The guide still leads with the step
  that is due.
- **The agencies decide after the declaration.** An item whose release belongs to an agency (`RELEASED_BY` in
  `engine.ts`: PAFN's food release, PAI's certificate of conformity) is applied for before the declaration, with what it
  is made from (PAI's with the inspection report), and is due before release, not before the declaration. The agency's
  outcome is expected once the declaration is filed and the goods are here; recorded earlier, it is the agency's call
  and recorded as such. A re-test is not final; a release fills the item with the agency's reference, which the broker
  who filed and customs see without waiting for the importer (ADR 0014); an agreed warehouse request (temporary
  release) lets customs release the goods into that warehouse, where the agency still decides on them.
- **Customs' decisions are recorded as made.** Customs decides in MicroClear; the broker records its release even where
  Sila's record still has something open (an agency's release, the duty, the arrival date), and the file shows what was
  open.
- **The port in its order.** The charges are paid on the arrival notice; the originals reach the importer (from the
  bank, once paid, under a collection or credit) before one is handed in; the delivery order follows the charges and
  the bill (handed in, surrendered or released by telex); the goods are collected after customs' release with the
  delivery order; the container goes back after collection, on files with one. Each is a flag on the step after.
- **Nothing is inferred from a blank.** A bill of lading states its containers or says it is part of a shared one
  (`BlForm.shared`); an empty list is not taken to mean either.
- **Every record is held to it.** `outOfOrder(state)` names each fact recorded before what it waits for, by the times
  on the record: what the record can't hold (a declaration filed without a licensed broker's approval, checked before
  it was filed), and steps past a flag. `unrecorded(state)` keeps the first kind and any step past a flag with no record
  on the file that someone went ahead: data written around the actions. The demo seed and the fixtures have nothing out
  of order (server tests); `npm run check-order` checks a database and runs on the record the live suite leaves and at
  the end of the A–Z.
- **Tests prove it.** `server/test/procedure.test.ts` walks a food import through the server in Kuwait's order, checking
  before each step what is refused and what is only open, then has a second file go ahead past what is open and checks
  the record. The scenario and end-to-end scripts follow the order users would, check that the screens say what is open
  and ask before going ahead, and take the steps users would take; a script that has to rearrange steps or write data
  to pass is a defect in the product, not in the script. A case the screens can't reach is tested on the server through
  the real command.

**Costs.** Commands that are not the caller's to make fail loudly, so integrations must follow who acts. Records can now
hold steps taken out of turn; each carries who went ahead and what was open, and reports read them from there. A change
to what is refused or flagged is a change to `procedure.ts` and its tests, reviewed like any rule.
