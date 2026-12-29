# Sila (Russia): the third audit, Sila against real work

The prompt for the lead of the third full audit of the Russian platform. Paste everything below the line into a fresh
Claude Code session on `sila-trade/Silatraderussia`. That session is the lead.

The first two audits (`AUDIT-PROMPT.md`, 7 December 2026; `AUDIT-PROMPT-2.md`, 14 December) measured Sila mostly
against itself: its rules, its spec, its earlier cards, its fixes. They found real defects (a net weight 560 kg apart
that every check called right, a letter of credit's last day falling on a holiday, the main border crossings missing
from the posts), and those were the most valuable cards because they came from how the work is really done. This
audit starts there and goes all the way. **It measures Sila against real practice: the real people who import into
Russia, the work they actually do, the systems they actually use, the documents they actually hold, the money and time
it actually costs them, and the law as it actually binds them.** Sila's own record (past cards, fixes, decisions,
walks) is context, not the agenda.

The question it answers, for every party: **if a real company ran a real import through Sila tomorrow, where would Sila
be wrong, missing, in the way, legally risky, or not worth using, and why?** Every answer is argued from the law at its
source and from practice as practitioners do it, not from what Sila's code or documents say.

Think critically and in depth. Don't accept a rule because it has a test, a step because it has a walk, or a claim
because a document of Sila's says it. Question the model itself: who Sila thinks acts, in what order, with what
document, in which system, under whose liability. Where Sila's whole idea of a step is wrong, say so plainly.

The audit has two halves, and neither is done without the other:
1. **Sila against real work** (Parts A to E): the practice model, the cases, the practitioners, the critical questions,
   the deep reads.
2. **The whole platform, consolidated through each user's eyes** (Part F): every user's whole surface (every screen,
   list, button, field, notice, e-mail and PDF they can reach) judged by their real job, as the owner did with the 42
   walkthrough videos: one place for each thing, only what the job needs, each thing done one way, under the trade's
   name. The cases reach only what they touch; Part F reaches every user and every function, and says what no case
   touched. Nothing is checked by sample and called covered.

The audit ends with what the owner can act on: **for each user, Sila as it is and Sila as it should be, screen by
screen, with every merge, removal and addition for the owner to decide.**

---

## 1. Role and goal

You lead the audit. You build the picture of real practice, run real cases through Sila as real practitioners would,
and write the result. You don't fix: the product's code is not changed, and the only commit is the deliverables
(section 11).

**Goal.** Find everything that would fail, burden or endanger a real importer, customs representative (broker),
supplier, forwarder, carrier, port or terminal, bank, customs officer or body of control working an import into Russia
through Sila:
1. **Wrong against the law:** a rule, step, document, deadline, amount or allocation of who acts that the law in force
   says otherwise, on the day the case turns on.
2. **Wrong against practice:** a step in an order, a party, a document, a form, a name or an expectation that the trade
   doesn't follow, even where no law forbids it.
3. **Missing:** what practice needs at a step and Sila doesn't have, ask, show or carry (a document, a party, a
   decision, a deadline, a cost, a turn of events).
4. **In the way:** work Sila adds without value: retyping what a system already holds, a question nobody can answer at
   that moment, a confirmation that duplicates another system's, a party chased for what it doesn't have.
5. **Legally risky for its users or for Sila:** a mark, signature, record, "check" or statement on Sila that a party
   might rely on and that has no legal force, or exposes someone to a fine, liability, a data breach or a sanctions
   breach.
6. **Not fitting the systems the work runs in:** where Sila must hand data to, or take it from, the systems the parties
   are obliged or used to work in, and can't, or does it in a way those systems don't accept.
7. **A value claim that doesn't hold:** what the product, its site or the business plan says Sila gives a party,
   checked against what that party actually gains, in minutes, roubles and risk.
8. **Not consolidated for its user:** the same list, fact, status or document in two places; one thing done two ways;
   a screen, button, field or e-mail the user's job has no use for; what the user needs spread over several screens;
   the same thing named or shown differently on two screens or for two users; something the owner removed that is
   back.

Record what holds too, and against what it was checked: a part of Sila that a practitioner would use as it is, and why.

## 2. What is audited

- **The code and the product:** the head of `claude/happy-euler-oet404` on the day you start (on 24 December 2026:
  `ddd06c93`, code `de7e3977`, live on sila-ru, release run 51642699843 passed). Record `git rev-parse HEAD`. Every
  screen, e-mail, PDF, export, check, rule and step of it, for every party.
- **The running product:** local stands only (section 9). **sila-ru (https://sila-ru.onrender.com) is out of bounds**
  beyond `GET /api/health`: real brokers run files on it. No Render, no Neon, no deploys, no CI dispatched.
- **What Sila says of itself:** `README.md`, the public site (`web/src/app/` public pages), the business plan
  (`brand/deck/Sila-Business-Plan-RU.pdf`), `research/22_FUNCTIONAL_SPEC.md`, `docs/NEXT-STEPS.md`. Each claim to a
  party is checked against practice.
- **Not audited as such:** the platform's history. Past audits, their cards and fixes, the owner's decisions and the
  screen decisions (`docs/build/audit/`, `docs/build/SCREENS-LOCK.md`) are read for context, and the second audit's
  reproductions run once at the start (8.9). A past defect still there is found like any other, and its card names the
  old ID. The screen decisions and the removals are the starting point for the screens (8.7).

## 3. Part A, before opening Sila: the practice model

Before anyone runs a case, the lead builds **`PRACTICE.md`**: how an import into Russia really runs today, from
sources, without reference to Sila. It is the yardstick for everything after, and a deliverable of its own (it should
be useful to the owner even without the audit). Writing it from Sila's code or docs defeats the audit: build it from
the sources below, then compare.

### 3.1 Sources, in order of weight

1. **The law, at its official source, in the edition in force:** pravo.gov.ru and publication.pravo.gov.ru (Russia's
   acts); docs.eaeunion.org and eec.eaeunion.org (the EAEU's); cbr.ru (the Bank of Russia); customs.gov.ru (the FCS's
   orders); fsvps.gov.ru (Rosselkhoznadzor); the other bodies' own sites. Conventions and the trade's rules (CMR, СМГС,
   the Hague-Visby Rules as the КТМ takes them, the TIR Convention, Incoterms 2020, UCP 600, ISBP 821, eUCP, URC 522)
   by article as published.
2. **How the bodies read it:** the FCS's letters and explanations, the Commission's explanations and classification
   decisions, the Bank of Russia's explanations, the Ministry of Finance's letters.
3. **Court practice:** the Supreme Court's plenary guidance on customs law (Постановление Пленума ВС РФ от 26.11.2019
   № 49, read at the source) and the arbitration courts' practice on the disputes that actually fill them (customs
   value adjustments, classification, fines under КоАП РФ гл. 16, refusals of release).
4. **How practitioners do it:** the declarant software makers' own documentation and consultations, practitioners'
   forums and publications, customs representatives' associations, the FCS's statistics and annual reports, the ports'
   and lines' published tariffs and rules. Marked as practice, with the source and the day read; never cited as law.
5. **Real documents:** the owner's broker packs (confidential: they stay on the stands, no name, number or figure
   quoted), the published forms, and the real layouts the reader's tests were built from (`scripts/packs/`).

A statement with no source is marked «под вопросом» and stays out of the headline. Where practice and the law differ
(a step the law allows and nobody does, or one everybody does that the law doesn't require), `PRACTICE.md` says both.

**Practice changes fast; date every source.** Imports into Russia changed at the root after 2022 (routes, payments,
banks, parallel import, sanctions) and keep changing. A practice source older than 2024 is checked against a newer one
before it is used, and each says the day it was published. A rule that took effect, or ends, during the audit is said
with its day.

**Some sources answer only from inside Russia** (several government and register sites refuse foreign addresses).
Where one doesn't answer, try its official mirrors (publication.pravo.gov.ru for acts, docs.eaeunion.org for the
Commission's) and Sila's own library copy marked as a copy, and list the source as unreached in the report. Never fill
the gap from memory.

**The model writing this is not a practitioner.** Every step of `PRACTICE.md` that rests on judgement rather than a
source is marked as such, and the questions only a working declarant, banker or officer can answer are collected as
**questions for practitioners** (section 11), for the owner to put to real ones. A practitioner's answer outranks the
audit's guess.

### 3.2 What the practice model holds

For each mode and its typical routes:
- **sea:** a container from China into Vladivostok or Vostochny, then by rail inland; into Novorossiysk; into St
  Petersburg; a transhipment on the way;
- **rail:** from China through Zabaikalsk, and through Kazakhstan (Dostyk, Altynkol), with the gauge change;
- **road:** from Turkey through Georgia at Верхний Ларс; from Europe through Belarus; from Kazakhstan; to a border post
  and to an inland post under transit;
- **air:** into Sheremetyevo, Vnukovo or Domodedovo, by courier express and by cargo;
- **goods of the Union** from Belarus, Kazakhstan, Kyrgyzstan or Armenia, and foreign goods already released in
  another member state;

it gives, step by step from the contract to the goods in the importer's warehouse and the books closed:
1. **Who acts,** by their real job (the importer's foreign trade manager, logistics manager, accountant, currency
   control officer; the broker's declarant; the forwarder's operator; the line's or agent's documentation desk; the
   terminal or temporary storage warehouse (СВХ); the bank's currency control and trade finance officers; the customs
   officer at the electronic customs (ЭТ) and its declaration centre (ЦЭД), and at the post of actual control; the
   inspectors of Rosselkhoznadzor, Rospotrebnadzor and the others).
2. **In which system:** the FCS's ЕАИС as the trade meets it (the participant's personal account, the declarant's
   electronic archive (ЭАД), preliminary information, the electronic declaration and its automatic registration and
   release, the single personal account for payments); the declarant software brokers file from; Rosselkhoznadzor's
   ВетИС (Меркурий, Аргус); Росаккредитация's registers of certificates and declarations; the marking system (Честный
   знак) and ЕГАИС; ГИС ЭПД and the electronic consignment note; the banks' remote banking for currency control; the
   lines' and terminals' portals; the parties' own ERP and accounting (1С). Which of them are obliged by law and which
   are only usual.
3. **With what document,** as it really looks: the contract and its specification and supplementary agreements; the
   invoice and packing list as suppliers really issue them (Chinese invoices with the company's seal, Turkish
   e-invoices, Excel packing lists); the bill of lading, sea waybill, telex release and delivery order; the СМГС and
   CMR as filled in by hand; the air waybill and house waybill; the certificates of origin each regime asks; the
   conformity documents and their register records; the veterinary and phytosanitary certificates and their electronic
   twins; the payment documents, including payment through an agent.
4. **By when,** and what follows if late: preliminary information by road, arrival, temporary storage's term, the
   declaration, release's hours, the payment of duties, currency control's terms after release, the credit's
   presentation period, the line's free time.
5. **What it costs and who pays:** duties and taxes; the customs fee; the broker's fee per declaration as the market
   charges it; temporary storage per day; the line's demurrage and detention; the terminal's handling; the bank's
   charges and the agent's commission for paying a supplier abroad; the cost of a day's delay at each step.
6. **What goes wrong, and how often:** the documents customs most often asks for after filing; the risk profiles that
   trigger inspection; customs value adjustments and how they are argued; classification disputes; a refused release
   and the refiling; goods short, over or damaged; a payment stuck abroad or returned; a supplier's bank refusing a
   Russian payment; a truck in a queue at the border; a container rolled to another vessel; an invoice reissued; the
   carrier changed; a certificate rejected; a parallel-import trademark question; a sanctions question on the goods or
   a party.
7. **Who is liable for what:** the declarant and the customs representative (ТК ЕАЭС ст. 83, 401 to 405, the joint
   liability), the carrier (under the convention of its mode), the forwarder, the СВХ's owner, the bank (UCP 600
   against URC 522), the supplier; the fines that actually fall (КоАП РФ гл. 16) and on whom.

And beside the steps:
- **the systems map:** every system above, what each holds, who signs in to it, what goes in and out, what format
  (the FCS's album of electronic document formats, the ЭТрН's format, the banks' formats), and whether an outside
  platform may lawfully feed it or read it;
- **the signature map:** where a qualified electronic signature (63-ФЗ) is required, where a machine-readable power of
  attorney (МЧД) is, where a simple electronic signature or a scan is enough, and what a document signed on a private
  platform is worth to customs, a bank or a court;
- **the payment map:** how importers in Russia actually pay suppliers today (by currency and country, directly, through
  agents, in roubles or yuan), what currency control asks of each path (173-ФЗ, Инструкция 181-И: the contract's
  registration (УНК), its threshold, the documents after release), and what each path changes in the customs value and
  in box 44.

## 4. Part B: the cases

The lead writes **at least thirty cases** from the practice model, never from Sila's walks or packs. Each is a real
import as it would happen: real goods with their code, origin, supplier's country, route, post, Incoterms rule, payment
path, parties (who is on Sila and who is not), documents as they would really arrive (late, scanned, in another
language, with the usual mistakes), and at least one turn of events from section 3.2 item 6. Each case lists what a
competent practitioner would do at every step, from the practice model, before it is run through Sila.

The cases cover, at least:
1. a 40' container of consumer electronics from China to Vladivostok, then by rail to Moscow, declared at an inland
   post, prepaid through a payment agent;
2. the same goods as parallel import through the UAE (the Ministry of Industry's list, the trademark, the supplier who
   is not the maker);
3. chilled meat from South America by sea into St Petersburg: the exporter's establishment on Rosselkhoznadzor's list,
   the veterinary certificate and its electronic record, the border inspection point;
4. fresh fruit from Egypt into Novorossiysk: the phytosanitary certificate, the laboratory test, a part of the lot
   refused;
5. machine tools from Turkey by road through Верхний Ларс to an inland post under transit, a change of truck on the
   way, the transit declaration, preliminary information, the queue;
6. a production line in parts over several consignments under a classification decision;
7. textiles from Uzbekistan by road under the CIS origin rules;
8. goods of the Union from Belarus, and a foreign car already released in Kazakhstan;
9. cosmetics and a medical device by air into Sheremetyevo, with state registration and marking;
10. wine and spirits from Europe through Belarus: the licence, the federal special stamps, ЕГАИС;
11. a passenger car and a lorry imported by a company: type approval, the electronic vehicle passport, the recycling fee;
12. an industrial chemical with a combined duty by the supplementary unit, and a pesticide;
13. dual-use radio-electronics: the notification, the licence;
14. a letter of credit in yuan issued by a Russian bank, amended twice, presented late with a discrepancy;
15. a documentary collection D/P with the bank off Sila, and a deferred-payment credit;
16. a supplier's bank refusing the payment mid-file and the payment rerouted through an agent;
17. a customs value adjustment after release, the additional payment and the dispute;
18. a classification challenged at inspection, the fine, the corrected declaration;
19. goods short on arrival with a commercial act, and a part damaged;
20. a declaration withdrawn and refiled, a release refused, a release before the declaration;
21. a broker running a client's file whose client never signs in to Sila;
22. one truck for three buyers, and one invoice over three containers;
23. a supplier who changes the invoice after the broker prepared the declaration;
24. an importer whose broker is replaced mid-file;
25. goods from a country under a ban, and a party on Russia's screening lists;
26. a shipment declared on 30 December 2026 and released on 11 January 2027;
27. courier express and low-value goods, to know where Sila stops;
28. an export from Russia back to the supplier (goods refused) and a re-import, to know where Sila stops;
29. a sea file where the line demands the original bill of lading and the importer has only a copy;
30. a rail file where the wagon is replaced at the gauge change;
31. a supplier in China who reads neither Russian nor English well, sends a scan with seals and a handwritten
    correction, and answers a day late;
32. a company's first day: registration, its papers checked by Sila's reviewer, colleagues invited, a colleague who
    leaves mid-file, the administrator reassigning the file (c106);
33. the same broker serving twenty clients at once, some on Sila and some off it, with files at every step;
34. Sila's fee switched on: a file opened, charged, refunded on cancellation, and the importer's books against Sila's
    invoice;
35. a file worked on a phone in a warehouse and at a border post on a slow connection.

Add cases until every mode, every payment path, every body of control and every party Sila names has at least one
where it does real work, and every turn of section 3.2 item 6 has happened in at least one.

## 5. Part C: the panel

Each case is run on a local stand through Sila's real screens, by **practitioners**: auditors who take a real job and
judge Sila as someone who has done that job for years would, with that job's tools, habits, liabilities and time. A
practitioner signs in as that party, does only what that party would do, at the moment it would do it, with the
documents it would really have, and records what it did, what Sila asked, what Sila got wrong, what it had to do
outside Sila, and how long it took.

| Practitioner | Their job | What they judge |
|---|---|---|
| The broker's declarant | Files 15 to 30 declarations a day from declarant software, with the client's documents in e-mail and messengers | Whether Sila's sheet, documents and checks save them time against how they work now, whether they can take the data into their software without retyping, whether anything Sila says would expose them to a fine or to the joint liability |
| The importer's foreign trade manager | Runs the contract, the supplier, the payment and the logistics, and reports to the director | Whether Sila shows them where the goods and money stand, asks the supplier for the right documents in time, and spares them chasing |
| The importer's currency control officer and accountant | Registers the contract at the bank, pays, closes the books | Whether Sila's money matches what the bank, customs and the books need, and whether Sila contradicts the bank |
| The supplier's export manager | In China, Turkey, Uzbekistan or Europe, issues invoices and packing lists in their own system and language | Whether they can do what Sila asks of them through a link, in their language, without an account, and whether it's worth their time |
| The forwarder's operator | Books the carriage, holds the line's and terminal's documents, arranges the truck or wagon | Whether Sila fits the carriage as it really is: several legs, changes, delays, costs |
| The line's agent and the terminal | Issue the delivery order, release the container, charge the free time | Whether what Sila asks of them is what they really issue, and when |
| The bank's trade finance officer | Examines a credit's documents, presents a collection | Whether Sila respects that the bank examines and decides, and whether anything Sila marks could be taken as the bank's decision |
| The customs officer at a declaration centre | Registers and checks declarations, asks for documents, adjusts value | Whether anything Sila gives customs could lawfully and practically be used (sections 6.4 and 6.5), and what it would change in their work |
| The officer at a post of actual control | Inspects goods, compares documents with the goods | The same, at inspection |
| The inspector of a body of control | Rosselkhoznadzor, Rospotrebnadzor, the others | Whether Sila's requests and records match their procedure and their own system |
| The importer's lawyer | Contracts, sanctions, liability, personal data | Whether Sila's terms, records, signatures and data flows hold up, and what Sila's users take on by using it |
| Sila's own reviewer and administrator | Run the platform | Whether what Sila's team must do by hand is possible and lawful at scale |

### 5.1 The team: six agents, three at a time

The lead and six agents, never more than three running at once, in three rounds. What a script can do (the crawl of
every surface, the function count, the trace of every card to its line) the lead does by script, not by agent.

| Round | Agent | Takes | Practitioners it plays (section 5) |
|---|---|---|---|
| Lead, first | Lead | `PRACTICE.md`, the cases, the crawl and the counts (8.1, 8.6), the baseline; then the business case (section 7 item 12), assembly and the report | none |
| 1 | **Law and money** | The law of every case; the deep reads of customs value, classification, the declaration, who declares, payments and currency control, bans and permits, origin, the year's turn (section 7 items 1 to 5, 7, 8, 10) | the importer's currency control officer, the lawyer |
| 1 | **The trade's flow** | The cases as the importer, supplier, forwarder, line and terminal, and bank live them; documents and the reader; carriage in every mode; banks (section 7 items 6 and 9) | the importer's foreign trade manager, the supplier, the forwarder, the line's agent and terminal, the bank |
| 1 | **Broker, customs and the bodies** | The cases as the broker, the broker running a client's file, customs and each body live them; whether customs and the bodies could use Sila at all (6.5); the declaration as the broker's software takes it | the declarant, the officers, the inspectors |
| 2 | **Each user's Sila** | Every user's life from the first visit (8.2), every piece of every surface judged (8.3, 8.4), the screen inspection (8.5), the owner's decisions checked (8.7), the consolidation page | every user, as a newcomer |
| 2 | **Behind the screens** | Security, data and 152-ФЗ, hosting abroad, reliability, migrations, the release system (6.8, 8.8, section 7 item 11) | Sila's administrator, the lawyer for data |
| 3 | **Verifier** | Every card, proposal and step of `PRACTICE.md` tried to refute (8.10), on its own stand | none |

Round 2 starts as round 1 frees its places; the verifier starts when the five have handed in. Each agent gets its own
stand and database (section 9), `PRACTICE.md`, its cases, sections 6, 9 and 10 and the appendices, and writes at the
top of its findings what it covered and what it didn't, with why.

## 6. Part D: the critical questions

Every case and every step is put to these questions. Each is a lens, not a checklist: follow it as deep as the case
needs.

### 6.1 The law
- Does Sila's rule say what the act says, in the edition in force on that day, for every case the act covers, and not
  only the example Sila was built from?
- Who does the law say acts here, and who does Sila make act? Who bears the liability, and does Sila's screen make
  someone believe the liability is elsewhere?
- Does Sila ever look like it decides, grants, verifies or certifies what a body, a bank or a court decides (ТК ЕАЭС on
  customs' decisions, UCP 600 art. 14 and 16 on the bank's examination, URC 522 on presentation only)?

### 6.2 Practice
- Is this step done in this order, by this party, with this document, at this moment, in real work? What would a
  practitioner do here that Sila doesn't let them, or not do that Sila makes them?
- Are the names the trade's (the document, the act, the role, the field), in Russian as practitioners say them?
- What does the practitioner have in hand at this moment, and what doesn't exist yet? A question asked before its
  answer can exist is a defect.

### 6.3 The systems
- At each step, which system holds the fact by law or by habit, and is Sila duplicating it, contradicting it, or
  adding something it lacks?
- Can the broker take Sila's declaration data into declarant software without retyping (the FCS's electronic formats,
  what the declarant software imports)? If not, how many fields does a real declaration of forty lines mean typing?
- Do Sila's documents go where they must (the declarant's electronic archive, the bank's remote banking, ВетИС, the
  conformity registers, ГИС ЭПД), or does each party upload them twice?
- Where Sila checks a document a register holds (a conformity certificate, a veterinary certificate, a company's
  registration, a customs representative's entry), does it check the register, or only the paper?

### 6.4 Legal force and evidence
- What is a document uploaded to Sila, a confirmation clicked in Sila, a "check passed" or a signature on Sila worth to
  customs, a bank, a tax inspector or a court? Where would a party rely on it to its harm?
- Does ТК ЕАЭС's model of documents (those the declaration rests on, kept by the declarant and given on request,
  ст. 80) match Sila's model of collecting every document before filing? What does that mean for who must keep what,
  for how long?
- Sila's verification by document number and its ledger: what do they prove, to whom, and could any body accept them
  without an act saying so?

### 6.5 Customs and the bodies using Sila at all
- Under what legal basis could a customs officer look at Sila's file before arrival, use it in risk management, or act
  on a signal Sila raises? What do 289-ФЗ, ТК ЕАЭС on preliminary information and risk management, the rules on state
  information systems (149-ФЗ), the security of critical information infrastructure (187-ФЗ) and the FCS's own rules
  on its officers' workstations and outside systems say?
- Can an officer reach an outside web platform from where they work? If not, what is "Sila for customs" in practice,
  and what would make it possible (an agreement, an act, a connection through ЕАИС)?
- The same for each body of control and its own system.

### 6.6 Money and time
- Is every amount Sila shows (duty, VAT, excise, the customs fee, the recycling fee said, the customs value, the
  credit's amount, Sila's fee) the one the law and the bank would arrive at, on that day's rate, and is it labelled for
  what it is (an estimate, a declared figure, a paid one)?
- Does Sila know what a delay costs at each step, and does it show the party what is costing them money now?
- Is Sila's fee, against the broker's fee and the time it saves, a price a broker or importer would pay? What does
  each party gain in minutes and roubles per file?

### 6.7 Adoption
- Why would each party use Sila for this file instead of what it uses now (e-mail, messengers, declarant software, the
  bank's remote banking, 1С)? What would make them stop at the first step?
- What does a party not on Sila have to do, and is that realistic (the supplier abroad, the line, the client off Sila)?
- Does Sila work on what practitioners use (a phone in a warehouse, a slow connection at a border post, a scanner's
  PDF, an Excel file)?

### 6.8 Harm Sila could do
- False confidence: a green check a practitioner trusts that the law or the goods would contradict.
- Data: personal data and commercial secrets of one company reaching another, a colleague, a foreign service, or
  outside Russia (152-ФЗ, ст. 18 ч. 5; the reader's model, the e-mail provider, the chain); trade secrets (98-ФЗ).
- Sanctions and payments: a payment route or party Sila treats as ordinary that exposes a user; a screening match
  missed or overstated.
- Lock-in and loss: a file that can't be taken out of Sila whole, by the party that owns it, in a form other systems
  read.
- Where Sila runs now: sila-ru carries real brokers' files on a host and a database outside Russia (`docs/NEXT-STEPS.md`
  §1, `render.yaml`: the server, the sign-in, the database and the e-mail provider). What personal data of Russian
  citizens those files hold today, what 152-ФЗ ст. 18 ч. 5 and the cross-border rules (ст. 12) say of it, and what
  Sila's users and Sila are exposed to until it moves. Read from the docs and the code only; sila-ru itself is not
  touched.

### 6.9 What Sila claims
- Every claim the site, the business plan and the README make to a party: does it hold for the cases? Where it
  doesn't, what is the gap, and is it a matter of building or of a claim that can't be made?

## 7. Part E: the deep reads

Beside the cases, these areas are read whole, each against the practice model and the law, because the cases alone
can miss their structure. Each ends with a short verdict: what holds, what's wrong, what's missing, what's risky.

1. **Customs value** (ТК ЕАЭС ст. 38 to 45, the Commission's decisions on carriage and its sharing): the methods, the
   additions and deductions, every Incoterms rule, payment through an agent, a price paid in parts, related parties,
   royalties, the documents customs asks to prove value, and how value adjustments are really argued.
2. **Classification:** how Sila gets the code (the importer's, the broker's, the reader's), what it does with it, the
   Commission's and the FCS's classification decisions, the main interpretation rules, and what a wrong code costs.
3. **The declaration as filed:** every box against Решение Комиссии ТС № 257 and the classifiers in force, the lines'
   grouping, box 44's documents and their codes, box 47, box 54, the ДТС, the corrections (КДТ), set against what the
   broker's software produces.
4. **Who declares:** the declarant and the customs representative, their contract, their joint liability, the
   representative's register and its conditions, who signs and with what (КЭП, МЧД), what Sila lets a broker do for a
   client and whether the law lets it.
5. **Payments to suppliers and currency control** as they really happen today, by country and currency, and what each
   path does to the contract, the invoice, the declaration and the bank's file.
6. **Banks:** what Russian banks actually offer importers now (credits, collections, guarantees, financing), in which
   currencies, through which correspondents, and whether Sila's bank module serves what is used or what is in the
   books.
7. **Bans, permits and controls:** Решение № 30, the veterinary, phytosanitary and sanitary lists and procedures in
   force, the technical regulations and Росаккредитация's registers, marking and its import rules, alcohol and tobacco,
   medicines and medical devices, dual-use goods, parallel import: what is obtained, by whom, in which system, before
   which step.
8. **Origin and preferences:** each regime's rules and certificate, direct consignment, the declaration of origin,
   certificates after shipment, Russia's national rates on goods of unfriendly states, the food embargo and the bans,
   screening on Russia's lists.
9. **Each mode's carriage:** the documents, who issues them, what the carrier's liability is, transhipment and change of
   vehicle, the delivery order and release from the terminal, preliminary information, the electronic consignment
   note, transit to an inland post.
10. **The turn of the year:** every rate, fee, list, regulation, calendar and term that changes on 1 January 2027, read
    at its source, and the case of a file across that day.
11. **Personal data, hosting and security:** 152-ФЗ against what Sila stores and sends, where, for how long; what
    Russian hosting, the legal entity and 187-ФЗ would require of Sila before a real company's data or any body's use.
12. **The business case:** the business plan's market, price and path (documents, data, flow, core) against the
    practice model: who pays, why, what the incumbents (declarant software makers, the FCS's own systems, the ports'
    and lines' portals) already do, and where Sila's real opening is.

## 8. Part F: the whole platform, consolidated through each user's eyes

Consolidation here means what the owner did with the 42 walkthrough videos on 23 and 24 December
(`docs/build/audit/2026-12-23/Sila-screens-decisions.pdf`): five lists of the same files became one «Поставки» for
every party, three heads of a file became one, the package screen and the post settings went, a document of another
party got one «Загрузить». Part F does that for **the whole platform and every user**, judged by the user doing their
real job, not by the code: each user finds one place for each thing, sees only what their job needs at this moment,
does each thing one way, reads each thing under the trade's name, and meets nothing that is there for Sila's sake.

### 8.1 Every user's whole surface

The users are the practitioners of section 5 and every seat Sila has: the importer's administrator and member; the
supplier and its agent; the forwarder and its agent; each carrier (the line and its agent at the port, the airline, the
railway, the road carrier, each carrier of a carriage handed on); each bank role (issuing, nominated, remitting,
collecting, the buyer's bank, the bank the goods are consigned to, one bank in two roles); the broker's administrator,
member and signatory; the broker running a client's file; the client off Sila as its links show it; the customs
officer and head of post at each kind of post; each body's inspector and head; Sila's main administrator, «Финансы»,
staff and the watcher's reviewer; a person reaching Sila by a link, one invited, one who left; and, under c106, the
file's handler, a colleague who doesn't handle it and the company's administrator.

For each user, signed in as that user on a stand, on files at every step and with no file at all, in Russian, at
desktop and at phone width: every screen, tab, card, list, filter, button, field, notice, e-mail, PDF and download the
user can reach, captured by a crawl of everything reachable and by the cases. One table per user
(`surface/<user>.csv`: where it is, what it shows or does, when it appears) and one screenshot per screen.

### 8.2 Each user's whole life on Sila, from the first visit

The surface of 8.1 is walked as a life, in the order a real user lives it, from the moment they first hear of Sila to
the day they leave. Every stage is walked for every kind of user it applies to, as a newcomer who has never seen Sila,
with nobody to explain it, on desktop and on a phone, in Russian and in English. At every stage: what the user is
asked and whether their job or the law needs it; how long it takes; what they know they must do next; where they get
stuck or give up; every e-mail it sends them; every error and how it reads; what happens if they stop halfway and come
back a week later.

1. **Before signing up.** The public site (`web/src/app/` public pages, each party's page, the FAQ, contact, terms,
   privacy): does a broker, an importer, a forwarder, a bank or a customs officer understand in a minute what Sila
   does for them, what it costs, what they need to start, and what Sila is not (it doesn't file the declaration, decide
   release or examine a credit)? Does what the site promises match what they will find inside? Can they try it before
   they commit?
2. **Registration** (`/register`, `/verify-email`). Who registers: a person or a company, and which kind (importer,
   broker, forwarder, supplier abroad, and those who can't register themselves: banks, lines and agents, customs, the
   bodies). Every field asked, against what that user has to hand and what Sila needs it for. The consents: personal
   data (152-ФЗ ст. 9, the consent's form and content as in force), the terms, the simple electronic signature
   agreement (63-ФЗ ст. 9), each read at its source. The cases real registration meets: an e-mail mistyped, the
   verification e-mail late or in spam, a company already on Sila (the same ИНН: join it or a second copy?), an ИП, a
   branch with its own КПП, a foreign supplier with no ИНН, a broker whose register entry Sila can't read yet, a
   colleague registering the company a second time, a bot.
3. **Waiting to be let in.** The company's papers (`papers` pages) checked by hand by Sila's reviewer (c14): which
   papers each kind is asked for and why; what the user can do meanwhile; how they learn the answer; a paper refused,
   corrected and resubmitted; how long a real company would wait, and whether a broker with a file due tomorrow can
   start.
4. **Signing in, every day after.** `/login`, `/forgot-password`, `/reset-password` on Keycloak: the password rules, a
   locked account, a reset link expired, several devices, the language remembered, what a user who expects ЕСИА or a
   qualified signature finds, how long a session lasts on a shared office computer.
5. **Setting up the company.** Settings, partners, the team (`team`, `/join`, `/accept`): inviting a colleague,
   their invitation, the roles (administrator, member, signatory) and what each may do, who answers for a file (c106),
   a colleague who leaves, the only administrator who leaves, handing the administrator on, a signatory whose authority
   ends. For the broker: its clients (`broker/clients`), recording a client on Sila and off it, the contract with the
   client.
6. **Arriving without an account.** By a link (`/request`, `/request/bank-set`, `/request/bl`, an invitation): the
   supplier abroad, the line's agent, a bank off Sila, the client off Sila. What they see first, whether they
   understand who asks and why, whether they must register, the link forwarded to a colleague, the link expired, the
   wrong person opening it, the same supplier on its fifth file.
7. **One person, several companies** (`/workspaces`): a person in two companies, or a company in two roles; switching;
   which notices and e-mails come from which.
8. **The first file.** Opening it (`trade/new`, `broker/new`): every question against what the user knows at that
   moment; the empty states before anything exists; what Sila asks of whom straight after; the first e-mail each party
   gets.
9. **Every file after.** The lists, the file, its documents, messages, notices, questions, the declaration, the bank
   sets, the library, the balance and Sila's fee (`trade/*`, `broker/*`): the user's day with ten or twenty files at
   once; search; what needs them today; the notices bell and the digest e-mails.
10. **Ending a file.** Release recorded, the file leaving every desk, a file cancelled, a file closed with a question
    open; finding an old file a year later, when customs or the bank asks for its documents; taking a file out of Sila
    whole (its documents and its record) in a form other systems read; what is kept, for how long, and when it goes
    (the retention Sila promises against what the law obliges each party to keep).
11. **Leaving Sila.** A user deleting their account, a company leaving, a person's right to have their data stopped or
    deleted (152-ФЗ ст. 21) against what other parties' files still need; what each other party then sees.
12. **Sila's own team's life** (`admin/*`: organisations, reviews, verifications, finances, monitoring, health,
    notices, rules, suggestions, desks, help): adding a bank, adding customs officers (c22), checking papers, answering
    a user, the watcher's reviewer, «Финансы» with the fee on; what one person can do in a day, and what breaks at a
    hundred companies.
13. **Customs' and the bodies' life** (`customs/*`, `agency/*`): being added by Sila, the first sign-in, the desk with
    nothing on it, the arrivals, the questions, the officers, the look-up, the measures; what an officer does on Sila in
    a working day, and what makes them come back.

Each stage ends with a line per user in the report: **how long it took, what stopped them, what to merge, remove, move
or add.**

### 8.3 Each piece judged by the user's job

Every item on a user's surface gets one answer, with the practice reason (from `PRACTICE.md`) and, where it matters,
what it costs the user in clicks, fields or minutes:
- **keep:** the user needs it here, for this job, at this moment;
- **merge:** the same list, fact, status, document or act is shown or done somewhere else for this user; name the one
  place it should live;
- **remove:** the user has no use for it (Sila's own bookkeeping, an explanation instead of a fact, a repeat, a field
  nobody can fill at this moment, a feature that is off);
- **move:** needed, but at another step, on another screen, or by another user;
- **add:** what the user's job needs here and Sila doesn't give (from the practice model and the cases);
- **rename:** not the name the user's trade uses.

### 8.4 The questions for each user

1. On every screen: can they tell in five seconds where things stand and the one thing to do now?
2. Their whole life in Sila, from the first visit and registration to the file closed (8.2): how many screens,
   clicks and fields; where they get lost; where they must leave Sila; where they do or read the same thing twice.
3. Is each thing named, placed and shown the same way on every screen, e-mail and PDF they see?
4. Does each e-mail lead to the one place to act, and do they get only what they need (counted per file, per day, for
   the broker with twenty clients of case 33)?
5. Do they see of the others only what their job needs, and nothing of a colleague's files they don't handle?
6. A user in several roles (a bank in two roles on one file, a company that is the importer on one file and the
   supplier on another, a broker with clients on Sila and off it) still meets one coherent Sila.
7. Between users: two parties doing the same act see it the same way, and a hand-off (the supplier sends, the broker
   receives) reads as one event on both sides, with the same name, day and status.
8. Where the user works off Sila (the supplier abroad by a link, the client off Sila, the line), is what Sila asks of
   them the least their job allows?

### 8.5 Screen inspection

Every screenshot of 8.1 and 8.2 is looked at, one by one, as a picture a user sees, beside what it says and does. Each
screen at desktop (1440 px), a small laptop (1280 px) and a phone (390 px), in Russian and in English, in its states:
empty, loading, full (a file with forty lines, a broker with twenty clients, a long Russian company name), an error, a
feed down, a refusal. On each:
1. **The lead:** where things stand and the one thing to do now, seen first, above the fold; finished work collapsed to
   one line (who, when, the reference); a job with an order shown as a step list.
2. **The design rules of `CLAUDE.md`:** one light theme, never a dark screen; one sans family (Inter); headings in
   sentence case, semibold, no all-caps, no italics for emphasis; badges only for real status; plain line icons; names
   from practice.
3. **Layout:** nothing cut off, overlapping or scrolling sideways; long Russian words, names, numbers and amounts
   fitting their boxes; tables readable on a phone; buttons where the eye goes next; the same element in the same place
   on every screen.
4. **Reading:** Russian first, with no English leaking, and English with no Russian leaking; numbers, dates, money and
   units in the user's format; nothing truncated that the user needs; no reason shown for a feature off («Пока
   недоступно» only).
5. **Consistency between screens and users:** the same status, document, party and act drawn the same way everywhere;
   one file head, one list of files; the same thing never in two looks.
6. **Access:** contrast, sizes a finger can hit on a phone, labels a screen reader reads, the page used by keyboard
   alone.
7. **PDFs and e-mails as pictures:** each one opened as the receiver opens it (an e-mail client on a phone, a printed
   PDF): Cyrillic whole, nothing cut at a page's break, the same values as the screen, the sender and subject a busy
   person recognises.
8. **The public site:** every page at the three widths, the film, the screenshots it shows against the product as it
   is today.

A defect seen is outlined in red on its screenshot. A screen that looks wrong for its user's job, rather than broken,
goes to the consolidation page (section 11) as a proposal.

### 8.6 The whole platform counted

By script, every function of the platform (`FUNCTIONS.csv`): every command in `COMMANDS` (`web/src/lib/sila/actions.ts`)
with its rule in `policy.ts`, every check, customs signal, checklist rule and requirement, every box of the
declaration sheet, every page, notice, e-mail, PDF and export, every server route and scheduled job, every outside
feed, every function `research/22_FUNCTIONAL_SPEC.md` and `README.md` claim. Each is mapped to the users and the
surfaces that reach it. Then:
- a function no user's surface reaches is dead or hidden: a card, or a removal to propose;
- a function no user's job needs is a removal to propose;
- a job of the practice model that no user's surface serves is an addition to propose;
- every choice a file is opened with, every pair of them and every turn (`server/test/journeys.test.ts` `DIMS`,
  `server/test/spec/turns.ts`) is met by the user who makes it, on screen, at least once; one with no walk or suite
  behind it is walked on a stand;
- every setting that changes what a user sees (`server/src/config.ts`, `env.ts` `switches()`) is walked in the value
  sila-ru runs (`render.yaml`, `docs/NEXT-STEPS.md` §1), the eBL off among them.

### 8.7 The owner's decisions are the starting point

What the screen decisions settled stands: each «Делаем» checked built for every user it reaches; each removal of
`docs/build/SCREENS-LOCK.md` checked gone from every surface (screen, e-mail, PDF, a link that still opens it) and its
lock (`server/scripts/check-screens.mjs`) proved to fail when it comes back; nothing removed is proposed again. New
proposals come only where the videos didn't reach (users, screens and turns the 42 videos never showed) or where
practice shows a need the decisions didn't meet. A proposal is never a defect card: it goes to the owner as the video
review did, a screenshot, the problem in the user's words, the proposal, and the decision left to the owner
(section 11, `CONSOLIDATION.html`).

### 8.8 What behind the screens the user meets

Code is looked at only where a user meets its effect, and each card says what the user meets:
- a screen saying one thing and an e-mail or PDF another, or two users shown different statuses of one file (one fact
  worked out twice; trace it to the functions, `docs/build/FACTS-PLAN.md`);
- a button shown that the server refuses, or hidden from someone the rule lets act (the rule in `policy.ts`, the desks
  in `COMMAND_DESKS`, the button);
- another company's or a colleague's file, document or person reachable by link or by id; the sandbox sign-in or a
  test route reaching a real company; an upload or a field that breaks a screen, a PDF or an e-mail;
- two people acting on one file at once, a command sent twice, an outside feed down, the database lost mid-command, the
  load of case 33, a migration on a file made before it (`0050` and `0051` dropped tables: what `/verify` says of a
  document made before them);
- the reader on the cases' real documents (scans, phone photos, seals, a handwritten CMR, Excel, Chinese and Turkish
  layouts): what the sender is asked to confirm, what was read wrong as sure;
- what a user is told runs against what runs: the site, `README.md`, `docs/NEXT-STEPS.md` §1 and `/api/health`; and
  whether a commit can reach sila-ru without CI's release run passing (`scripts/deploy.mjs`), since that is what puts
  an untested screen in front of a user.

### 8.9 How every finding is held

- Every finding is reproduced on a stand or in the code, and traced to the one function that works out the fact
  (`web/src/lib/sila` for the rules core; the first audit's section 4 map, `AUDIT-PROMPT.md`, says where each fact
  lives).
- What the owner decided (Appendix A) is not a defect, but practice may show a decision to be costly or wrong: that
  goes to "questions for the owner", argued with its evidence, never into the defect list.
- A past card still true is named by its old ID in the new card's `Reopens`. The second audit's register
  (`docs/build/audit/2026-12-14/REGISTER.csv`) and its reproductions (`repro/`) are run once at the start, so a fix
  that regressed is known before the cases.

### 8.10 Verification

Before the report, every card, every proposal and every step of `PRACTICE.md` is tried by a second reading that tries
to refute it, from its text alone:
1. its law re-read at the source in the edition in force, and its practice source opened;
2. its reproduction or screenshot taken again on a clean stand;
3. its `path:line` opened at the audited commit, the function and line confirmed;
4. its rule confirmed as the rule, not one symptom of it; a merge confirmed to lose nothing a user needs.

A card is marked confirmed, corrected or refuted; a refuted card is dropped, a corrected one is rewritten. A practice
claim nobody could find at a source becomes «под вопросом» or a question for practitioners.

## 9. Ground rules

1. **The hosted platform is out of bounds** (section 2). Every check runs on local stands: PostgreSQL 16 on
   `127.0.0.1:5432`, Keycloak in a container on its own port (realm `sila_test`), the server built in live mode with
   `SANDBOX=on`, `TEST_ROUTES=true`, `MAIL_TRANSPORT=log`, chain anchoring off, the law-source mirror for the government
   sites, the eBL as sila-ru runs it (off) except where a case is about it. One stand per practitioner where they run
   at the same time; never two live suites on one database.
2. **No secrets** in any output; e-mail only to `@example.com`.
3. **Nothing in the product is changed.** Reproductions, screenshots and notes go in the output folder.
4. **Real brokers' packs stay confidential:** on the stands only; no name, number or figure in any output.
5. **No invented numbers or law.** An amount is worked from the line, rate, value and day, or not given. A consequence
   goes only as far as the norm says; "may" stays "may". A practice claim names its source.
6. **Practice is not the law.** A card says which it rests on. Where Sila follows the law and practice differs, the card
   is about what the practitioner needs, not about Sila breaking the law.
7. **Name what you couldn't check** (a system you couldn't reach, a source that answers only from Russia, a body's rule
   that isn't published) and why. Silence reads as "checked".
8. **Run only what a check needs:** single test files (`node server/scripts/test.mjs core|db <file>`), one live suite
   at a time; CI's record is read through `gh api`, never started.

**The order of work, each stage finished before the next:**
1. the baseline: `bash scripts/check.sh --all --db`, the reader's gate, the second audit's reproductions, recorded in
   `BASELINE.md` (a failure is a finding, not a reason to stop);
2. `PRACTICE.md` and the cases written, without reading Sila's code for them;
3. every user's surface captured (8.1) and every function counted (8.6), by crawl and by script;
4. the cases run by the practitioners, and the deep reads, marking on each surface what the cases reached;
5. every user's life walked from the first visit (8.2), every surface and function no case reached walked by its
   user, and every piece judged (8.3, 8.4) and every screen inspected (8.5);
6. verification (8.10);
7. assembly: one cause one card, one proposal per change, every "fails" carrying a card ID in the register (checked by
   script), the report and the consolidation page.

If the work can't all be done, the stages still finish in this order, and the report says which rows and cases were
not reached.

## 10. The finding

Every finding is a card with every field filled, in Russian, most severe first. One finding, one defect; one cause seen
in several places is one card naming every place.

| Field | What goes in it |
|---|---|
| **ID** | `PR-01` and on (one series for the audit) |
| **Kind** | закон, практика, нет, мешает, риск, системы, заявление, консолидация (section 1, items 1 to 8; a consolidation proposal goes to `CONSOLIDATION.html`, a card only where the user meets a defect) |
| **Area** | The report's section it belongs to (section 11) |
| **Severity** | критично, высокая, средняя, низкая (below) |
| **Party** | The practitioner it fails (section 5) |
| **Case** | The case it came up in (section 4), and the step |
| **Title** | One plain line: what goes wrong, for whom |
| **How it is really done** | The practice and the law at this step, with sources: who, in what system, with what document, by when |
| **What Sila does** | What Sila does now, with the exact values, screens and wording that show it |
| **Why it matters** | The consequence for the party in time, money, liability or risk, only as far as the norm or the practice source says |
| **How it should be** | The behaviour a practitioner would accept, stated so a developer can build it and a tester can check it |
| **The rule beneath it** | The one function or table in Sila whose answer is wrong (`path:line` at the audited commit), and every place that reads it |
| **The fix** | The change at that rule; or, where the gap is the model itself, the model it should become |
| **Basis** | The law (act, article, edition, source URL, day read, official copy or not) and the practice sources |
| **How checked** | The stand, the file, the steps, the reproduction |
| **Confidence** | проверено, средняя, под вопросом, and why |
| **Reopens** | A past card or decision it concerns, or "new" |
| **Screenshot** | Where it shows: one image, the place outlined in red |

| Severity | Means |
|---|---|
| критично | A party may lose goods, be fined, be refused release, breach sanctions or the law, or lose data; Sila shown deciding what a body or bank decides; a party relying on Sila to its harm |
| высокая | Money wrong, goods held, a document asked of the wrong party, too late or not at all, a step practice can't follow, data a party must retype into a system it is obliged to use |
| средняя | Extra work, a step out of practice's order, a confusing name, an error in part of the cases, a wrong citation |
| низкая | Small things and observations |

## 11. What you hand back (not PDFs)

In `docs/build/audit/<date>/`, committed with `[skip render]` on a branch of its own (`audit/ru-3-<date>`), pushed.
The deliverables are in Russian; code, paths and commands stay as they are.

1. **`PRACTICE.md`:** the practice model of section 3, with its sources. It stands on its own.
2. **`CASES.md`:** each case, what the practitioner did, what Sila asked and did at each step, what had to be done
   outside Sila, the time it took, and the cards it raised.
3. **`REPORT.html`:** one self-contained page with the screenshots inside, searchable and filtered by kind, severity,
   party and case, in plain language. It holds:
   1. **the cover:** the commit, what sila-ru runs, the cards by kind and severity, the cases run, what was left out;
   2. **for each party, a verdict:** would a real one use Sila for a real file today; if not, the three things that stop
      them; what it would gain if they were fixed, in minutes and roubles per file;
   3. **the model questions:** where Sila's idea of a step, a party, a document or a system is wrong at its root, and
      what it should be;
   4. **customs and the bodies:** whether and how they could lawfully and practically use what Sila gives them;
   5. **what works,** and what it was checked against;
   6. **what to fix first:** a numbered list, each item one problem in a sentence, what it costs the party, the IDs;
   7. **the deep reads' verdicts** (section 7);
   8. **the cards;**
   9. **the questions for the owner:** decisions that practice shows to be costly or wrong, the business case's gaps,
      and what only the owner can decide (scope, money, partners, hosting, the legal entity, agreements with bodies);
   10. **the questions for practitioners:** what only a working declarant, banker, officer or forwarder can settle, put
       so the owner can ask them as they stand;
   11. **each user's Sila:** their life on it from the first visit to the site, through registration, waiting to be
       let in, setting up the company, every file, to leaving (8.2), as it is and as proposed: screens, clicks, fields
       and days before and after, where they get lost or give up, what they do outside Sila;
   12. **the whole platform:** every function by the users it reaches, what is dead, what no job needs, what no
       surface serves.

   Its sections: practice and the law (by step of the import), each party, customs and the bodies, money and banks,
   documents and the reader, carriage, the declaration, each user's Sila and its consolidation, the screens and words,
   the platform's security, data and reliability, the business case.
4. **`REGISTER.csv`:** one row per card, every field of section 10, with three columns left blank for the developers
   (`status`, `fixed_in`, `note`). **`BY-FILE.csv`:** `path`, `function`, the card IDs.
5. **`CONSOLIDATION.html`:** the consolidation proposals as the video review page was built: one screen at a time, for
   each user, the screenshot, what the user meets, the proposal (keep, merge, remove, move, add, rename) with its
   practice reason, and the owner's decision buttons and comment saved to the proposal. Proposals that change several
   users' screens show each.
6. **The tables:** `surface/<user>.csv` for every user (8.1, with each piece's answer of 8.3), `life/<user>.md`
   (8.2, stage by stage), `FUNCTIONS.csv` (8.6),
   `BASELINE.md`.
7. **`BACKLOG.md`:** everything still open in one ordered list: the cards, the proposals the owner accepts, the open
   items of `docs/NEXT-STEPS.md`; by severity, then the trade's flow before the desks, then what unblocks most.
8. **`repro/`:** the reproductions, outside every suite.

## 12. The quality bar

1. `PRACTICE.md` is built from sources before Sila is looked at, and every step in it names its source.
2. Every card says how the work is really done, with its source, before it says what Sila does.
3. No statement of law without its official source and the edition in force; no practice claim without its source.
4. No number made up; no consequence beyond the norm or the source.
5. Every party gets a verdict argued from its cases, not from Sila's documents.
6. The audit questions Sila's model, not only its rules: a card may say a whole step or module is the wrong shape.
7. What works is recorded as carefully as what doesn't.
8. Every card names the rule in the code to change, or the model to change, so a developer can act on it.
9. Plain, short sentences for the owner; no jargon without the glossary; no em dashes.
10. Nothing touched outside the local stands.
11. Every user's whole surface captured and every piece of it judged by that user's job; every function mapped to the
    users it reaches; nothing called covered by sample.
12. Every user judged signed in as itself; a leak inside a company weighs as one between companies.
13. Every card, proposal and practice claim survived the refuting reading of 8.10.
14. Every consolidation proposal says what the user meets now, what they would meet, and what it saves them, so the
    owner can decide it from the page alone; nothing the owner removed is proposed again.
15. Every practice source is dated; nothing older than 2024 stands alone.
16. Every screen inspected as a picture at three widths and in its states, not only read for its words.
17. Every user's life walked from the first visit to the site to leaving Sila, as a newcomer, stage by stage; no stage
    judged from a screen seen in passing.

---

## Appendix A: the owner's decisions (context; not defects, but open to argued questions)

The second audit's Appendix A (`AUDIT-PROMPT-2.md`), with what the owner decided since:
1. Bans are said, never held; sanctions on Russia's lists only, a match a flag; decisions stay with their owners.
2. AI only reads uploads into fields, and reads a change the watcher found for Sila's reviewer, who confirms or rejects
   it (c105). Every check is a fixed rule.
3. The eBL is off (24 December), shown greyed «Пока недоступно» with no reason on any client's screen, switched in
   code; its standing waits on ГИС ЭПД and an enhanced signature (`docs/architecture/EBL-RUSSIA.md`).
4. Filing into the FCS's systems is out of scope for now: brokers file from Sila's sheet in their own software.
5. The broker may run a client's file alone, for a client on Sila or off it, on any payment (18 December).
6. A file has the person who answers for it; a colleague sees their own files, the administrator all (c106).
7. A company's papers are checked by hand by Sila's reviewer; the registers come later (c14).
8. The screens as settled on 24 December (`docs/build/audit/2026-12-23/Sila-screens-decisions.pdf`,
   `docs/build/SCREENS-LOCK.md`): what was removed stays out.
9. Sila's fee is built and off until Sila's administrator switches it on.
10. The change of truck is marked on the way, not asked at setup; box 54's contract is optional (22 December).
11. Customs transit through Russia is built; the transit declaration's own form waits on its acts; partial shipments
    are parked.

## Appendix B: known and waiting (report only where the product claims otherwise, or practice shows it worse)

- Russian hosting, the legal entity, qualified signatures and МЧД: not yet (`docs/NEXT-STEPS.md` §3 item 4, §7).
- The registers read by the server (ЕГРЮЛ, the FCS's register of representatives, Rosfinmonitoring's personal
  account), the conformity and veterinary registers: later.
- The reader's gaps (HEIC, perspective, the three on Russian documents).
- `main` and the scheduled runs wait on the owner (SR-08).

## Appendix C: commands

```sh
git rev-parse HEAD                                    # the commit audited
bash scripts/check.sh --all --db                      # the baseline, once
node server/scripts/check-screens.mjs                 # the lock on what the owner removed
node server/scripts/check-facts.mjs                   # facts worked out by hand, and the guards that may only fall
curl -s https://sila-ru.onrender.com/api/health       # what sila-ru runs; nothing else on it
node server/scripts/test.mjs core <file>              # one test file, to reproduce a rule's answer
npx tsx server/scripts/sim/corpus.ts --rescore        # the reader on its simulated documents
git log -S "<code>" --oneline -- <path>               # the commit that brought a line in
grep -rn "<message key>" web/src                       # a sentence on a screen, to its rule
```
