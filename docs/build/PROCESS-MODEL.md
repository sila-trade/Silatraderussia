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
   - its name in practice, in English, Arabic and Russian, with the source of the name;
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
  - The broker's appointment, as acts: the party the importer left the clearance to names the brokerage; the importer appoints it (signs the appointment, or gives the shipment to a brokerage it already appointed); a brokerage invited by e-mail registers first; the brokerage the file waits for answers, the new one where the importer changes broker. Kuwait Customs Law 10/2003 Art. 129: brokers act under the owner's authorisation.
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

## The Russian platform

Ported on 23 November from the build at the end of the entries above, on the owner's word ("the same architectural
logic applied for Russia"). The table, the engine, the words and the rules are the same; what the acts name and cite is
Russia's and the EAEU's:

- every act has its Russian name beside the English and Arabic ones, and every `plan.*` sentence its Russian forms
  (done: «{org} приняла …»; do: the imperative; as another waits for it: a noun phrase, «Ожидается: …»);
- the broker's acts cite ТК ЕАЭС ст. 401 and 405 (the customs representative), the declaration's ст. 104–108, customs'
  review ст. 114 and 378, the release ст. 118–119; the made-from rows ст. 142–144 (the preliminary decision on origin);
- the declaration is filed in customs' information system (ЕАИС ТО), without the delivery order (HOME.declaration);
- the importer's own documents under EAEU technical regulations (certificate or declaration of conformity, state
  registration) are checklist rows like any other, open from the start: on a file that needs one, it leads the
  broker's wait before the supplier's answer to the order, since nothing holds it back;
- no Murabaha act: financing is the bank's import loan against a trust receipt, answered by the bank;
- the walks still lead from the old code by default (`workflow/source.ts`); `SILA_LEAD=acts` runs them on the engine.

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
