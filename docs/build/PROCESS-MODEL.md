# Process model: one table of acts

Started 22 November 2026, on the owner's word ("Start on it"), after manual run 1 of round 2.

## Why

What happens next on a file is decided in four places, each written by hand:

| Where | What it decides | Size |
|---|---|---|
| `plan.ts` planOf | each party's lead ("do this", "waiting for that") | 208 branches, tried in order, first match wins |
| `process.ts` stepsOf | the step list | its own grouping and states |
| `actions.ts` notify | who is told what, and in which words | 216 calls, each worded where it is made |
| `workflow/flows.ts` ORDERS | the order the trade runs in, with its sources | 56 orders, used only to check walks afterwards |

The four say the same thing four times and drift apart. Manual run 1 of round 2 showed it three ways:

- D894: the broker's branch said "waiting for the proforma" while the importer's said "waiting for the order to be accepted".
- D895: the reminder's body and the e-mail's box each named the goods.
- D896: one asker per request put the delivery order under the supplier's name.

The wording migration (WORDING-ARCHITECTURE.md) moved sentences into one catalogue. It left the decisions where they were.

## What professional platforms do

1. **Case management (OMG CMMN 1.1, formal/2016-12-01; Camunda, Flowable).**
   - A case is its case file (the data) and a plan of items: stages, tasks and milestones.
   - An item becomes due when its entry criterion holds. That criterion (a sentry) is a set of on-parts (another item's transition) and an if-part (a condition on the case file). Several on-parts must all hold.
   - A human task has the role that does it. When it becomes active, it appears in that role's task list.
2. **Decision tables (OMG DMN; Camunda).**
   - Variants are tables, not code branches.
   - The hit policy says how rows combine: UNIQUE (one row matches), FIRST (the first in order), COLLECT (every match).
3. **Case design (Pega).**
   - A case type is stages, then processes, then steps. A step for a person is an assignment, routed to a worklist or workbasket.
   - Service levels (goal, deadline, late) run from when the assignment is created. A missed goal raises urgency and escalations notify.
   - Status pages, worklists and notifications come from the case type, not from code at each act.
4. **DCSA (eBL 3.0).** The transport document has defined states with defined transitions:
   - DRAFT, APPROVED, ISSUED;
   - PENDING SURRENDER FOR AMENDMENT or FOR DELIVERY, then SURRENDERED;
   - VOIDED.
   
   Events carry codes, and each reader gets them in its own words.
5. **ICC rules (UCP 600, URC 522, eUCP, ISBP).** They define the acts on a credit or a collection, who does each, and their names:
   - presentation;
   - examination within five banking days;
   - honour or refusal;
   - payment or acceptance;
   - protest.
6. **Messages (already adopted, WORDING-ARCHITECTURE.md).** One catalogue, typed values and CLDR counts.

Sources:
- [OMG CMMN 1.1](https://omg.org/spec/CMMN/1.1/PDF)
- [Camunda CMMN 1.1 sentry](https://docs.camunda.org/manual/7.10/reference/cmmn11/sentry)
- [Camunda CMMN human task](https://docs.camunda.org/manual/7.8/reference/cmmn11/tasks/human-task)
- [Flowable CMMN human task](https://documentation.flowable.com/latest/model/cmmn/reference/human-task)
- [Camunda DMN hit policy](https://docs.camunda.org/manual/7.22/reference/dmn/decision-table/hit-policy)
- [Pega case types](https://docs.pega.com/sites/default/files/help_v85/case-management/building-case-types-con.htm)
- [Pega goals and deadlines](https://academy.pega.com/topic/setting-goals-and-deadlines-stages-processes-and-steps/v1/in/1206)
- [DCSA Transport Document Status](https://models.dcsa.org/2024Q1/EARoot/EA5/EA2/EA5/EA1/EA1/EA1396.htm)
- [DCSA eBL implementation guidelines](https://developer.dcsa.org/ebl-technical-implementation-guidelines)

## What Sila adopts

1. **The act table**, `web/src/lib/sila/workflow/acts.ts`: the CMMN plan, with DMN tables for the variants. One row per act on a file, with:
   - its id;
   - its name in practice, in English and Russian, with the source of the name;
   - the role that does it (performer);
   - the role that asks for it (requester; D896: the consignee's side asks for the delivery order);
   - the document it produces, if any;
   - its stage (the step list's key);
   - its entry, which is the orders it waits for (flows.ts `after`) and the choices it holds under (flows.ts `when`);
   - its exit, which is the event `trace.ts` observe records once it is done;
   - its deadline rule;
   - whether it is required, or optional (CMMN's discretionary items: asking for a document, a correction).
   
   The 56 orders become the rows' entries; they are kept, not rewritten.
2. **One engine**, `openActs(st, s, now)`. For each row it gives:
   - done;
   - open (its entry holds);
   - waiting (with the acts and parties it waits on);
   - or not on this file.
   
   It reads only `observe` and the fact functions, and nothing else decides what is next.
3. **Everything drawn from the engine.**
   - A party's lead: its own open act, or else the act it waits on.
   - The step list: the acts grouped by stage.
   - Notices and e-mails go out from the row, as Pega and CMMN do. An act opening tells its performer, naming its requester. An act done tells its requester and whoever waited on it.
   - Each act has a few sentence forms (to do, waiting for, done, notice, e-mail subject), built from typed parts only:
     - a company as subject is its role and name, with a masculine verb;
     - a document is named by its full name;
     - dates and counts are typed.
4. **The rules stay the guard.** `policy.ts` says who may take an act; the engine says which acts are due. They are held to each other (`workflow/act-rules.ts`, each act and the rule its command checks):
   - every open act's performer passes its rule;
   - a rule may let a party take an act before it is due only where practice lets it act ahead (CMMN's manual activation): a document prepared ahead, a payment made early, a receipt recorded without the sender's record, the bank's own decision to release. Never an act the trade's order forbids.
5. **A new feature is a new row**, or a new row in a decision table. Never a new branch, notice call or hand-written sentence.

## What it replaces

- `plan.ts` planOf's branches: replaced by the lead drawn from the engine.
- `process.ts` stepsOf's states: replaced by the engine's, grouped by stage.
- The words at each `notify` call in `actions.ts`: replaced by the row's notices.
- `workflow/flows.ts`: kept, as the entries of the act table, with its sources.

## How it is proved

Every walk is run through old and new side by side, comparing every party's lead and every notice at every step. Each difference is one of:
- an old defect (the new one is right);
- a missing row;
- a question for the owner, when it changes who acts or who asks.

The switch-over deletes the old code only when nothing is left unexplained.

## Order of work

1. The act table, from the current rules. The owner checks the names, performers and requesters against practice.
2. The engine, and its agreement with `policy.ts`.
3. The renderers and the sentence forms.
4. Old against new over every walk.
5. Switch over: delete planOf's branches, the per-call notice words and stepsOf's states.

Until the switch-over: no new features, no runs, no new hand-written leads or sentences.

## Where it stands

- 22 November, step 0: standards reviewed, this plan; today's fixes committed (4fdfe93b).
- 22 November, step 1 started:
  - the act table and its engine are in the code (`workflow/acts.ts`), not yet drawing any screen;
  - the trace records three facts it lacked: the order accepted, every document but the delivery order in, and the goods released;
  - the trade's order now has the order's acceptance before the proforma (it had none, which is how D894 got through);
  - the walks write every party's lead beside the engine's (`ACTS_OUT=<file>`; summary: `scripts` to come).
  
  On six typical files (open account, credit, D/P and advance by sea; D/A by air; open account by road), the engine gives the same lead as the screens at 466 of 644 points. The rest:
  - acts the table lacks yet (an accepted draft paid at maturity, the release marked by the importer);
  - the engine naming the first act that can happen now where the screens name the next prerequisite (the broker: "Approve the declaration once the delivery order arrives" against "Waiting for Severny Kapital Bank to present the documents");
  - the screens disagreeing between parties (D894, D899).
- 22 November, later: the acts are grouped into the file's step list (`stepsNow`), the one list every party reads, with where the file stands and who acts now; a party's lead is that list's row it acts on or waits on (the owner: "the party sees the workflow and where it's at"). Added: the accepted draft paid at maturity and recorded, the release marked by the importer. On the same six files: the step list agrees at 851 of 994 step states, the leads at 479 of 644.
- 22 November, evening: acts the screens had and the table lacked, each from practice:
  - the delivery order collected at the agent's counter by whoever clears the goods (the broker, else the importer), outside Sila, when the agent is on Sila; with an agent not on Sila, the collector adds the delivery order itself;
  - the paper originals both ways: the supplier sends them and the importer records them received; through the banks, the supplier sends the set's originals and the bank records them, before it examines or presents (not under an eBL or an eUCP credit);
  - the bank's advice to the applicant under a credit, before the importer settles;
  - the accepted draft due a week before its maturity, as the reminder has it.

  The trade's order gained: the appointment after the broker accepts; the release after the declaration is approved and the goods are in (`policy.ts` canRecordRelease). The transport document is asked for by whoever books the carriage (Incoterms 2020 A4/B4). The steps run in the step list's own order (the broker's papers just before the declaration). A step is under way from its first act until its last is done.

  On the same six files: the step list agrees at 950 of 994 step states, the leads at 571 of 644 (42 more name the same thing in other words). What is left is intended:
  - the declaration's step under way from the broker's working draft, and open until the release is marked (the owner, 6 November);
  - the proforma after the order is accepted (D894);
  - the shipping step open until the originals are in the importer's hands;
  - where two parties are awaited at once, the one earlier in the step list leads;
  - the seller under a collection waits for the proceeds, not for the importer's payment alone.
- 22 November, step 2: each act is tied to the rule its command checks (`workflow/act-rules.ts`): a document's sending to its submission rule (`procedure.ts` submitBlockers), the bank's acts to its next acts (`bank.ts` nextActs), the presentation to the documents being due, the importer's payment to the bank's advice, the approval to the sheet's one signing step (it prepares the declaration first where the broker hadn't). On the six files every act open in the engine is one its doer's rule lets it take (0 of 16 disagreements left). The other way, the rules let parties act ahead in the cases practice allows (the list above); none lets an act the order forbids.
- 22 November, step 3 started: the words (`workflow/act-words.ts`), drawn from the engine in the catalogue's sentences only (`plan.*` in msg-catalogue.ts). Each act has three forms: as its doer is asked to do it ("Accept the purchase order"), as another waits for it ("Waiting for Ningbo Everbright Lighting to accept the purchase order"), and as it is told once done ("Ningbo Everbright Lighting accepted the purchase order"; Arabic with the company's role as subject and a masculine verb). Documents and companies are values, named as the file names them; a document's issuer issues it, any other company sends it. `server/test/act-words.test.ts` holds every act of the table to its three forms in both languages.
  - The lead: the party's own act ("… once the goods arrive" where only the time is awaited), or "Waiting for {company} to {act}" with "Next for you: {act}" under it; "Your part on this file is done" once nothing of its own or asked by it is left.
  - The step list: each step's title, where it stands, and while under way, who does what in it now.
  - Notices: an act that opens tells its doer (not the company that just acted, which sees it on screen); an act done tells who asked for it, every company whose own act was waiting on it, and the importer, whose file it is; a document's notice goes only to companies that see it (`view.ts` seesDoc). On the six files, the notices the walks send and the table's agree for 114 company-steps; 57 are sent only today (a party named, customs' review, receipts to the sender), 44 only by the table (an act's doer told it is due, the bank told of a presentation).
- Found by the full run (85 walks with their exceptions), and added: booking the carriage under E and F terms; the bill drafted in Sila (the draft to the shipper, its check, the issue after approval); the eBL's title (passed to the bank, surrendered for the delivery order, the surrender accepted); the freight invoice after the transport document; the permits after the proforma; the collection instruction once the bank takes the collection. Still to add: the goods consigned to a bank and released by it; a party named on the file (the forwarder, the agent); customs' review before arrival; and the exception acts (refusals, waivers, discrepancies, guarantees, corrections, amendments, cancellations).
- 22 November, night, step 3 and 4: the lead the page draws comes from the engine (`workflow/act-plan.ts`): the act table's words and one place per act for its button (the row's form, the order, the bank's set, the declaration sheet, the eBL's page). `plan.ts` leadFrom("acts") switches the page to it; the walks run on it with `SILA_LEAD=acts`, every check unchanged. Found and settled on the way:
  - The engine runs on the whole file, never on a company's view: each view carries the acts the server works out (`view.ts` withActs, `Shipment.actsSeen`). A company the viewer doesn't know is left out, and so are a bank's dealings with the sale for those who don't read them (the broker, the carrier's side). A lead waiting on what its view leaves out reads its own act and what it waits for ("Approve the customs declaration once the delivery order arrives").
  - The eBL's acts: the seller names the line, the issuer drafts, the shipper checks, the issuer issues it once on board; the title released by the bank or handed over by the seller; paper beside an eBL (the certificates, the draft) still goes to the bank by courier.
  - The credit's exceptions, each an act only once asked: the amendment issued and answered, the cancellation sent, answered and recorded (UCP 600 Art. 10). A cancelled file asks nothing more of anyone.
  - Documents issued at the port on arrival (the master's report on live animals) wait for the goods.
  - The advance is paid by its transfer confirmation, or the word that it was paid.

  On the engine's lead all 85 picked walks pass every check of the flow (the six typical files with every page check too).
- 22 November, later still: the turn walks (each exception a file can take) on the engine's lead, and the step list from the engine on every page.
  - A party's step list on its page is the engine's (`act-plan.ts` stepsFromActs), and the walks hold it to the file's list from the same source.
  - The broker's appointment, as acts: the party the importer left the clearance to names the brokerage; the importer appoints it (signs the appointment, or gives the shipment to a brokerage it already appointed); a brokerage invited by e-mail registers first; the brokerage the file waits for answers, the new one where the importer changes broker. ТК ЕАЭС ст. 401, 405: the customs representative acts on its contract with the declarant.
  - The issuer's and the shipper's verification before an eBL is drafted or issued (an eBL passes only between verified companies); a company whose papers are all in waits for Sila's reviewer.
  - An importer or brokerage still being verified is led to its papers before any act of its own: a condition on the company, not an act of the file (every command refuses it until then).
  - What customs or an agency asks for: passed on to the document's issuer, or sent by the party itself, worded with who asked and the officer's reason.
  - Exit criteria (CMMN): the eBL's acts end undone once its carrier issues paper in its place; that paper set is on its way to the importer from the switch. The eBL's amendment after a bank refused it is the issuer's act while it is asked.
  - The originals sent by whoever holds the bill's set (the supplier, the company it handed its documents to, the carrier issuing paper), and recorded received by the importer only outside the banks.
- 23 November: a collection refused, and what follows it (URC 522 Art. 26), as acts. The documents unpaid, the draft not accepted, or the accepted draft unpaid at maturity: the bank records it (its advice of non-payment or non-acceptance); the seller instructs it (hold them while the importer may still pay, present them again on new terms, release them to a party it names, return them, have the draft protested), unless its collection instruction already says to return them; the bank acts on the instruction, or on its own 60 days after its advice with none. Goods consigned to the bank: the seller says where they go, the bank releases them there (Art. 10). An eBL still live once the collection is over: its holder asks the line for paper originals in its place, and the line issues them. The importer closes the file once it is over and settled, from the close button on its step. The events are read from the order of the bank's acts, never the clock (a walk's acts can share a minute).
- 23 November, later: the remaining exceptions as acts and file words. A credit's documents refused with notice of return: the bank returns them (UCP 600 Art. 16(c)(iii)(b)), the seller corrects and presents again, and the set it presents replaces the returned one, so only the live set's acts count (an eBL returned with the set passes to the bank again). An eBL passes only to a bank Sila has verified: a bank new to Sila has its account opened by Sila's team first, and the holder waits on it. A line, forwarder or agent that declines its document: the party that named it names another, or uploads the bill itself (the importer, or its broker, for the agent at arrival). A row asked by link of a company other than its owner is sent by that company (the line named for the bill).
- 23 November, notices: the act table now says who is told of each change, compared step by step with the old notices on the deals walks (old only 101 to 6, the 6 being the daily round's reminders that a draft falls due, which stay with the clock). The rules: a company is told once per change, what it is to do now where it has something, else what was done; an act done tells whoever asked for it, every company whose own act waited on it, the importer, those its row names (`tells`), and for a document every party that sees it; an act that opens tells its doer, unless it just acted and reads its next step on its screen; the documents newly asked of a company come as one request, even of a company that just sent one (the seller's shipping documents once its proforma is in, the forwarder's freight invoice once its bill is); a document given to another company to send tells the importer and its broker who sends it, and the seller too for the transport document; an act Sila takes for its doer with the document that completes it (the set presented with the seller's last document) gives it a receipt; the clock alone tells no one; an act done outside Sila, or a step inside others' dealings (the broker's draft declaration, the draft bill between carrier and shipper, the seller's collection instruction, Sila's check of a company), is told only to whoever waits on it; customs hears of a file sent in to it. The banks' notices wait (the owner, 23 November). Told now where the old code was silent: the shipper that its transport document is issued, a company whose own act waited on an act that is done, a company newly named to the file what it will do. The importer's forwarder drafts an eBL once the sale stands, as it sends an uploaded bill; the carrier may take the eBL's issue up ahead of the planned sailing, told when.
  - A wait on another company's act names that company and its act, never the act's own imperative.
  - The 50 unpaid, dishonoured and maturity turn walks pass on the engine's lead.
- 23 November, paths: every one of the 50 path scenarios passes on the engine's lead as on the old one. Added to the engine: goods consigned to a bank that declined the collection (or isn't collecting it) give the seller a fix of its own, to have the carrier name another consignee (URC 522 Art. 10(a)), done outside Sila; a fix leads its doer's list; an exception act names the company that asked for it (the holder asking the line for paper originals, the importer asking the agent to accept its surrender), and that company waits on it first; the eBL's issue waits for loading where the sailing is known, and is open with no sailing day, the line stating it; the draft sent back with a change is the line's fix, in the shipper's words; the surrender goes to the agent on Sila, else to the line; a paper bill (or an eBL switched to paper) has the delivery order issued against an original endorsed by the importer, and both its collector and the agent read so; the bank examining a credit's documents reads who presented how many under which credit. The scenarios that issued the eBL before any deal now open with the deal, as any file does.
- 23 November, toward the switch (step 5): the page's lead tests (46 files) run on the engine's lead, and what they found missing is being added to the engine; the default stays on the old lead until every one passes (`workflow/source.ts`). The notices still come from the old code; they move onto the act rows next, then `planOf` goes. Added so far:
  - the importer's send-on step names what goes to whom where every document goes to the same parties ("Send the commercial invoices to …"), and who sent them; under the bank's request for payment it follows as "Also send …";
  - with an eBL, the bank's paper part (the draft, the certificates) recorded received closes its "Record the originals received";
  - the importer has honoured the documents once its bank records their release, or under a collection their payment or acceptance; the delivery order is due once the goods are free;
  - a lead's body is no longer required: an act whose title says it all has none;
  - a bank not on Sila: the importer settles with it in the bank's own system and records its release (`bank.settle`); waiting on a bank on Sila, it may record the release from the bank's notice all the same;
  - the bank's shipping guarantee as acts: an original handed in to the agent for it, the guarantee returned to the bank, cancelled there; the agent and the bank read where it stands;
  - a file seeded or opened before suppliers answered orders, or whose supplier has sent its documents, doesn't wait on the order's answer;
  - the booking waits for what the goods' loading waits for (the deal, and the money or the credit); a step ready now leads over one due once a time comes, and an overdue document over anything else;
  - the importer's asks of others go under the engine's wait, never in its place; the order's wait says what follows it.
  - the eBL's holder registers and is verified before it passes the eBL on (`holder.verify`, its verification put on hold after the issue, or the eBL reaching it on its link); a refused surrender leads the holder's surrender, who refused it and why first;
  - the credit's amendment is the applicant's own ask, its wait first, with what it asked for and that the credit stands until the beneficiary accepts (UCP 600 Art. 10);
  - customs' questions read from the file's questions every party sees: a question in words is answered in the file, a document asked of the importer is the request it is to its broker;
  - a company's act waiting on a document of its own the reader's view doesn't hold (the supplier's proforma, to the broker) is said as that company's document, never as a time to come;
  - the importer's wait for the goods to arrive to mark their release, where the declaration stands; an original certificate the agency releases against, still owed, leads before it.

  With these, every lead test outside the banks passes on the engine (r22-fixes, waiting-asks and arrival read it already); the 27 bank cases are left for later (the owner, 23 November).
- 23 November, the switch: files outside the banks read their lead and step list from the engine (`workflow/source.ts` "outsideBanks", the default); a bank file keeps the hand-written lead until the banks' acts are worded. Every walk passes with every screen check on it. Found by them on the way: the step list in the whole file's order for every party (the view's `stepOrder`, one rank per step); a document customs asks of a supplier named by its asker once, in the title; the agent's delivery order under the bank's shipping guarantee said as the old lead said it, one key for both; the importer's line on the original bills under a guarantee only once the agent delivered against it.
- 23 November, notices from the act rows (step 5, second part), one act family at a time: an act row marked `fromRow` has its notices sent by the table (`act-words.ts` actNotices, from the acts of the file a command acts on before and after it, or from nothing for a file the command opens), and the commands' own notices of that act carry it (`notify` `act`) and are held back while the table tells that file. Everything else a command says (a document sent on, a correction, a code changed, new dates, a cancellation, customs' questions) is said as before. A notice to an act's doer says what its page says for the act (its notice form where its opening is news first: "{importer} sends you an order"), with the e-mail its act makes; one done says what was done, with the act's news line where what follows is news ("Its documents come to the file as it sends them."). Files through the banks keep their notices from the calls, as their lead (`noticesFrom("outsideBanks")`, the default). Moved: the purchase order (its sending, a new supplier named, its acceptance); the advance's confirmation (the seller told the importer paid, by its transfer confirmation or its word, with the page's line or its own; the importer told the seller confirmed, and whoever waited on it that the payment arrived); the declaration (customs' review, to the importer and its broker on their desks without e-mail; the broker's approval, to the importer with who files it and what each agency decided, and to customs' desk; the filing, to the importer with the temporary number and the duty, and to customs' desk; the release mark, to the broker with customs' reference and to customs' desk); the originals (their sending, to the importer and its broker with what went and how; their receipt, to the broker with the bill it is given for the delivery order or the one that goes back for the guarantee, and to the agent that issues the order); the brokerage (asked to clear the shipment, on its requests with what the shipment is; its acceptance, to the importer; the clearance left to another party, which is asked to name the brokerage, and its naming, to the importer); the eBL outside the banks (its issue, to the importer and its shipper; its hand-over to the importer, by e-mail to it and on the file to the other parties; its surrender for delivery, to the agent by e-mail with what it is to do and on the file to the others; the surrender accepted, on the file), told to the file's parties as before, the line not among them; the eBL's draft (to its shipper to check, from its issuer; back to its issuer approved, with whether it can be issued now, or with the change asked and the shipper's note); the advance's payment (its confirmation, moved before, is what the seller hears); the broker's appointment and the brokerage's registration, and the steps around the carriage and the clearance whose doer reads them on its page (the line named, the verifications, the carriage booked, the delivery order collected, the declaration prepared), told by what opens and follows them. The importer's forwarder is told to book the carriage once it may, in its page's words, and never the deal's payment, which is between the buyer and its seller: the one act done outside Sila whose opening is told, and not when the forwarder is asked for its transport document in the same step, that request being its notice; an importer booking its own carriage reads it on its page (24 November, from practice: before, the forwarder heard nothing, or the seller's confirmation of the payment). A document in is told from its row: to the importer, submitted, corrected with what changed, or in and sent on as it came; to the company that asked for it, that it is in. Its sending on to the parties that use it is still said by the importer's release (actions.ts sendDocs), and a document's row is never told on opening or on changing hands: a request for documents and who sends one in another's place are their own kinds ("asks", "named"), still said by the commands, with the reason each request has. A done act's notice can carry its own line and e-mail, or none (`DONE` forms); customs' desk is told without e-mail, and the company that acted is never told of its own act. An act whose opening is told elsewhere opens quietly (`quietOpen`): the release mark (the approval that opens it was told, and it opens again with the goods' arrival), the approval (the broker hears the file is ready with the documents that made it so) the filing (the broker's next step once it approved) the originals' sending (the seller holds the full set from the bill's issue, and its page says to send it), the eBL's issue (its issuer told the draft was approved), its hand-over and surrender (its holder told it was issued or handed to it) and the advance's payment (the importer told the order was accepted); nor is a company newly named to one told while it waits, a brokerage newly asked hearing of the shipment from its own acts. A command's notice of a moved act is kept aside until the table has told the file, and sent if the table told that company nothing on the file (a corrected transfer confirmation, the act open already). A notice form can carry its own link and e-mail lines (a brokerage's request), or say there is no notice (the seller whose order is still to be read hears of the clearance with the order). A company whose act waited is told only of what the change made happen: the agent whose delivery order waits on the bills in the importer's hands isn't told they were sent. One notice per company is kept before the table's acts are picked out, so a company asked for its documents in the same step hears that request, not what it waited on. The message catalogue takes the new rows from a recording of every walk, adding only until the last family moves, when it is recorded again whole.
- 24 November, the banks' lead: every bank walk runs on the engine's lead (`SILA_LEAD=acts`), 898 of 899 passing at first; the one left, a credit whose documents the bank refused over its eBL and returned, waited on the seller presenting again, which it cannot do before the eBL is amended. Added: the seller's own act, asking the carrier to amend the eBL (`ebl.amendAsk`, the eBL rulebook 11.3: amended only at its holder's request, the bank no longer holding it), and the presentation again waiting on the amendment (`ebl:amended`); all 899 pass. An act whose words say already when it is done keeps them (`saysWhen`: "Mark the goods released once customs releases them", never "… once the goods arrive" after it). Bank files still read the hand-written lead: 45 unit cases written from the by-hand runs (the credit's, the collection's and the financing bank's desks, a refusal held, a draft at maturity, the payment-and-title grid) say what the engine's words don't yet, and each is worded on the engine before the switch. The original bill handed in for the shipping guarantee is told from its row: an act done outside Sila and recorded here by a party to it (`recorded`) tells those it concerns as any act done; the agent hears what it took and gave back when the importer records it.

- 24 November, the switch for the banks' files (eb157ce6): credits, collections and a bank's financing read the engine's lead and step list like every other file, once the 45 cases above were worded on it (the collecting bank's documents advised missing, URC 522 Art. 12(a); goods consigned to it after an unpaid end, Art. 10; a credit's refusal held, returned and presented again, UCP 600 Art. 16; the amendment answered by its number; the delivery order on a paper bill; financed settlement; the accepted draft till maturity).
- 26 November, the notices of the banks' files (9f25883a): the acts told from their rows are told by the table on every file. A bank itself is still told by its commands' own words, until the banks' acts are worded for it.
- 29 November, the hand-written lead deleted: `plan.ts` planOf (2,400 lines), `workflow/source.ts` and the notice switch's old options, the 553 catalogue sentences only it said, and four fact functions only it read. `stepsOf` stays, dating the steps the engine draws. What is left of step 5: the banks told by the table, and the 50 acts still told by their commands' words (42 of them the banks', the rest the importer's send-on, the eBL switched to paper, the originals returned, the file closed, the bill amended, the consignee changed and the goods consigned to a bank), each family moved and its command's words deleted.
- 29 November, the banks told by the table: the bank's acts on the documents it holds (examined, decided, returned, presented, released, the draft recorded, unpaid and what it did on the instruction, the proceeds remitted), the presentation, the originals sent to the bank and received, what a collecting bank advised missing and its receipt, the importer's answer to a refusal, the collecting bank taking the collection on, the beneficiary's answer to an amendment, the credit cancelled by agreement, the shipping guarantee returned to its bank and cancelled, the seller's instructions to the collecting bank on unpaid documents and on goods consigned to it, and the importer's bank deciding the financing asked. Each command's notice of these acts is held while the table tells the same act to the same company, and every walk's notices, recorded at each step, match the commit before (36,240 steps, no difference). Left: 24 acts told by their commands' words, then the commands' words deleted.
- 29 November, every act on the table: the last 24 acts are told from their rows (77 of 77).
  - Told by the table in their commands' words: the credit issued and amended (to the importer), the issuing bank's advice
    of the documents and the amount (the importer), the importer's answer to its bank and the accepted draft paid at
    maturity (the bank), the goods released by the bank they were consigned to (the carrier's agent), the collecting bank
    named (the bank and the seller), the eBL passed through the banks (its new holder, and the sale's parties, or every
    party once it reaches the importer). The words each command and the table share live in `bank-words.ts`
    (`adviceNoticeWords`, `answerNoticeWords`, `releaseHow`, `collectingBankLine`).
  - On the table quiet, told by what their commands say as every request, correction, cancellation, link and document
    sent on is: the credit applied for (the importer's request to its bank), the bank's link, the collection instruction,
    presenting again, the bank's account, settling with the bank, the file closed, the documents sent on, the consignee
    changed, the eBL's amendment asked.
  - Ending off the file's acts as they are done, so told by their commands: the originals sent back for the corrected
    bill, and the bill amended; the switch to paper, which no walk reaches yet, likewise.
  - Checked: every walk's notices and e-mails at every step recorded against the commit before (36,240 steps), no
    difference.
  - One change, on purpose: documents shared with a bank on a collection file with no bank named make it the collecting
    bank, and now the bank is told it is asked to take the collection on and the seller which bank collects, as when the
    importer names it (before, neither was told). No walk shares documents that way.
  - Measured on every walk, each command notice of an act told from its row: dropped wherever the table told that company
    (all 77 acts), sent where the table told it nothing, as where no act moves (a credit or an advice sent again, a request
    corrected, a set presented on new terms) or the table tells only part of whom the command tells (a waiver answered, a
    credit's cancellation recorded). So the commands' own words stay, as that fallback: deleting them would silence those
    notices. What is left of step 5: the acts whose command still tells more than the table, one at a time, where the
    table can say it too.

## The Russian platform

Ported on 23 November from the build at the end of the entries above, on the owner's word ("the same architectural
logic applied for Russia"). The table, the engine, the words and the rules are the same; what the acts name and cite is
Russia's and the EAEU's:

- every act has its Russian name beside the English one, and every `plan.*` sentence its Russian forms
  (done: «{org} приняла …»; do: the imperative; as another waits for it: a noun phrase, «Ожидается: …»);
- the broker's acts cite ТК ЕАЭС ст. 401 and 405 (the customs representative), the declaration's ст. 104–108, customs'
  review ст. 114 and 378, the release ст. 118–119; the made-from rows ст. 142–144 (the preliminary decision on origin);
- the declaration is filed in customs' information system (ЕАИС ТО), without the delivery order (HOME.declaration);
- the importer's own documents under EAEU technical regulations (certificate or declaration of conformity, state
  registration) are checklist rows like any other, open from the start: on a file that needs one, it leads the
  broker's wait before the supplier's answer to the order, since nothing holds it back;
- financing is the bank's import loan (post-financing): the importer signs its drawdown request, and the bank answers;
- the first platform's Islamic financing acts are left out (no act, sentence or command for them).

What Russia's rules added to the engine:

- the importer's contract with its specification for the goods shipped waits for the suppliers' commercial invoices
  (`in:invoices`), as `engine.ts isActionable` has it;
- of two waits held by the same act, one that waits for a time as well ranks after one that doesn't: the declaration,
  approved once the bank releases the documents, leads the broker before the delivery order it collects once the goods
  have also arrived (the declaration doesn't wait for it, ТК ЕАЭС ст. 114);
- under the agent's or the line's step, whose heading names the importer it issues the delivery order for, the body says
  "the importer" (`plan.do.issue.body`), as `bills.ts doAgainstWords` does.

On the engine's lead (the default switched by hand, 23 November) the core suite runs 14,841 checks to 87 failures. 75 of
them fail the same way on the first platform's branch: they are the engine's own unfinished part (step 5 above). The
other 12 are Russian:

- the eBL's surrender to a port agent not on Sila, or to the line that issues the delivery order itself: the wait names
  the holder ("Waiting for Gorizont Trade to surrender …"), not the surrender;
- on open account, the originals by courier: the lead names the original phytosanitary certificate, not the originals as
  one set;
- the delivery order on a paper bill the importer's bank released, and the bank's shipping guarantee in its place: the
  broker's step says "Send" or "Settle the charges" where the old one says "Collect … from" with the bank's release;
- an agency's decision from its own system, and a file line that isn't one of Russia's: the lead's body or tone;
- the asks a party waits on under a step of its own, and the broker's step on sheet 3 of the Shatura pack;
- `prepare-before-arrival.test.ts`: its file is set up by marking the rows checked, with no documents and no answer to
  the order, so the engine (which reads what happened) sees none of it in.

30 November, the switch-over (step 5) carried over from the first platform's commits of 23 to 29 November, the agency
desks' commits left out: every file reads its lead and step list from the act table alone, and every act is told from
its row (76 acts: the first platform's Islamic financing sale is not among them). `plan.ts` planOf (2,400 lines), `workflow/source.ts`, `SILA_LEAD`
and the 537 catalogue sentences only the old lead said are deleted; the 99 sentences the table added or reworded have
their Russian. What Russia's rules added to the engine stays: the contract waiting for the invoices, the declaration
filed in the customs system, the drawdown request, the originals by train.

### December: the rest of the owner's six points (C1–C6)

- C1, corrections (99a305e5, 30 November): a document sent back by hand is a file event (`trace.ts` `back:<row>`), told
  by the table to its sender with the reason, and to the importer.
- C2, requests for documents (15 December, second attempt): moved. The act table's open rows read the commands' holds
  (`bank.ts` heldBack in `acts.ts` actsNow), so the forwarder's papers wait for the credit, the payment or the proforma
  as its list does; the table alone decides whether and for what a company is asked now, and a command's request
  lends only its words, where it asks for just what the table asks (`actions.ts` notify, tellActs). Who sends a document
  in another's place ("named") goes from the table to the importer's side, its broker and, for the transport document,
  the supplier, never to the company that named it. Shadowed on every walk before the switch (the commands' requests
  and the table's recorded side by side); the differences left were the table's, by the rules: the delivery order on
  arrival, a certificate after the permit it is made to, no eBL asked of the supplier. Guard `hand-asks` (15 commands
  still word a request) may only fall.
- C3, who sees what: already one fact (`view.ts` seesDoc); whether a checked document goes to the broker at once or
  through the importer is chosen at opening (`autoRelease`), as the owner left it.
- C4, participants from the configuration (`participants.ts` participantsOf): every part the file's acts call for,
  named or still to be named, and who names each (the broker by the importer or the party it left the clearance to,
  ТК ЕАЭС ст. 401; the forwarder and the line by whoever contracts the carriage, Incoterms 2020 A4/B4; the agent at the
  port by the line, or as the bill names it; the banks only on a file paid through them). Who's on the file lists the
  parts still to be named with who names them.
- C5, ready by arrival (`readiness.ts` readyByArrival): what the declaration is still made from against the days left
  to arrival (on time, due within the days documents are due before arrival, late once the goods are in). The facts
  card shows it to the importer's side; the daily reminders tell the importer once as it falls due and once as the
  goods come in, again for a new arrival date. Customs' side is left out: no agencies in the prototype.
- C6, the declaration from confirmed fields: box 44 codes from the classifier, the valuation method with the ДТС, and
  box 47 were built in the December audit (ff658bc8, 996682e2, 7f91def2, 360666f9, ac75e25d).
