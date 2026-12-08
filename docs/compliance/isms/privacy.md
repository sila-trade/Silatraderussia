# Personal data

Sila is the controller of the personal data of the people who use it (accounts, seats, sign-in, signatures, messages)
and of its own screening of parties. For the documents a company sends through Sila, the company decides what goes in
them and who receives them; Sila holds and carries them on its instructions (a processor for that content). Laws: Federal Law
152-ФЗ on personal data, and the EU and UK GDPR for people there.

## Records of processing (GDPR Art. 30)

| Activity | People | Data | Purpose | Lawful basis | Kept |
|---|---|---|---|---|---|
| Accounts and sign-in | Users | Name, e-mail, language; Keycloak's password hash and any second factor the person adds; passkeys' public keys | Let people sign in and act for their company | Contract | While the account is open; deleted when it closes (the sign-in, sessions and keys at once, and the e-mail address with each seat that ends) |
| Sessions | Users | Session times, IP address, browser | Keep sessions safe; end them on sign-out or misuse | Legitimate interest (security) | 12 hours at most, swept within the hour after they expire (`sweepSessions`) |
| Seats and teams | Users | Company, role, admin and authorised signatory switches, when they joined or left | Who may act for whom | Contract | While the company uses Sila, then with the files |
| Files, documents, messages | People named in documents; users | Whatever the documents carry (names, signatures, addresses); messages | Carry trade documents between the parties and to customs, the agencies and banks | Contract with the company; its legal obligations to customs | As trade records (below) |
| Signatures and the audit log | Users | Who acted, when, the method, IP address and browser, the digest signed | Evidence that holds under 63-ФЗ (electronic signature) | Legal obligation; legitimate interest (evidence) | As trade records |
| Request links | Link recipients (supplier, forwarder, bank staff) | E-mail address, what they did through the link | Let parties without a seat send and receive documents | Legitimate interest of the company that asked | With the file |
| E-mail notices | Users, link recipients | Address, the notice | Tell people what needs them | Contract; legitimate interest | 12 months |
| Sanctions screening | People at each party; companies | Names (English, Russian), the lists matched, the score, the reviewer's decision | Not deal with sanctioned persons (Federal Law No. 115-FZ of 7 August 2001; Russia's own lists only, screening off until one is connected) | Legal obligation of Sila's users; legitimate interest | 5 years after the relationship ends |
| Due diligence | Companies; the people acting for a company abroad | Public registry results: ЕГРЮЛ and the FCS register for a party in Russia; for a company abroad, GLEIF, VIES and RDAP with its name and number only, never a person's; a Russian party and a sole trader (ИП) are asked of no source abroad (В-37). Wikidata is off unless a sandbox sets it | Know who a party is before it comes into play (ADR 0021) | Legitimate interest; users' legal obligations | 5 years after the relationship ends |
| The command log | Users, link recipients | Each command: what it carried and answered (it can repeat what the files hold, names and papers among them), who sent it, when, the outcome | Answer a request sent twice once; trace a fault | Legitimate interest (integrity, security) | What it carried and answered: 180 days (`COMMAND_LOG_DAYS`), then only the command's name, company, person, outcome and time, as trade records; erased at once when the account or the company leaves (`core/command-log.ts`) |
| The reader | People named in documents | The document's content, sent to read fields that the sender then confirms | Save typing (research/21) | Contract | Not kept by the model's provider beyond the request; the reading kept with the document |
| On the public chain | Users | A per-person address derived for signing, and hashes; no name, e-mail or document | Proof of deliveries and eBL title moves (ADR 0022) | Legitimate interest (evidence) | Permanent; the link from an address to a person exists only in Sila's database |

Trade records (files, documents, signatures, the audit log, the ledger) are kept 5 years after the file closes
(released, approved or cancelled; `TRADE_RECORDS_YEARS`), the period customs and AML law ask of the parties for their
records. Ninety days before it ends the importer is e-mailed and can download the file; within 30 days after it ends
the hourly sweep (`sweepClosedFiles`) deletes the file, its documents and their stored files, each with a ledger event
that says so; the log of commands has held only names, outcomes and times since 180 days. Fingerprints and numbers
stay, so the ledger still checks. Sila's admin sees on the monitoring page how many files are within 90 days of it.
Personal data of participants in Russia is recorded and stored on servers in Russia and goes to no service abroad:
e-mail through a mail server in Russia (`smtp`; Gmail and Brevo only in a sandbox).

## Rights

| Right | How |
|---|---|
| Access and portability (Art. 15, 20) | Self-service: Account → Your data → Download (`GET /api/auth/my-data`), in JSON: the account, seats, sessions, signatures, documents sent, messages written, the chain signing keys of their seats, how they sign in (kinds and names from Keycloak, never a secret), notices addressed to them, the commands they sent (without their contents) and the e-mails Sila sent them (what and when, without links). Anything more on request |
| Rectification (Art. 16) | Name and language in the account; a seat's role by the company's admin; anything else on request |
| Erasure (Art. 17) | Self-service: Account → Delete your account, after signing in again. Every seat the account holds ends, its sign-in, sessions and API keys go, and the e-mail address is erased, with what the commands it sent carried (their name, company, outcome and time stay); the name stays on the files' records, kept for their period (Art. 17(3)(b), (e)). A company's admin closes the company's account once no file it is on is in progress. On request, Sila's admin does the same (Organisations → People → Delete account), with the reason on Sila's log. Past audit entries keep the text they were written with. The chain holds no personal data |
| Objection and restriction (Art. 18, 21) | On request, to screening and due diligence included; weighed against the users' legal obligations |
| Automated decisions (Art. 22) | None. A screening match goes to a Sila reviewer; decisions on a file stay with customs, the agencies and the banks in their own systems |
| Complaint | To Roskomnadzor, or the person's data protection authority in the EU or UK |

Requests go to the data protection contact (`README.md`, Roles) through the contact page or e-mail. Identity is
confirmed from the account (signed in) or by a link to the account's address. Answered within one month; extended
by two months for complex requests, with the reason given within the first month. Each request is logged: who, what,
when, the answer.

## Sub-processors

| Who | What for | Data | Where | Safeguard |
|---|---|---|---|---|
| Render | The app server, sign-in (Keycloak) and the public site | Everything the app serves | Frankfurt, Germany | Render's data processing addendum; SOC 2 Type II |
| Neon | The database | Everything Sila holds | AWS eu-central-1, Frankfurt | Neon's data processing addendum; SOC 2 Type II |
| Google (Gmail API) | Sending e-mail notices | Recipient address, the notice | Google's infrastructure, United States included | Google's data processing terms with standard contractual clauses |
| Anthropic | The reader, where it is on | The content of the document being read | United States in the sandbox; production only through an in-country gateway (`config.ts` refuses otherwise) | Anthropic's commercial terms and data processing addendum; no training on the content |

Not processors, but sources Sila queries: Russia's sanctions lists once connected (downloaded; nothing sent); GLEIF
and RDAP (Sila sends a company's name, LEI or domain); and Wikidata (in the United States), which is sent the names of
the people acting for a company abroad to find public office holders, never those of a company in Russia
(`diligence/diligence.ts`, 152-ФЗ ст. 12). The public chain, once connected, receives only hashes and addresses.

A new sub-processor is added here before it receives any data, and the users told 30 days ahead.

## Transfers out of Russia, the EU and the UK

The sandbox runs in Frankfurt. Production is to be hosted in Russia (152-ФЗ, ст. 18 п. 5: Russian citizens' data collected into databases in Russia); the
transfers above are then to Google for e-mail and to Wikidata for the names of people acting for companies abroad, and
data leaves Russia only as 152-ФЗ ст. 12 allows: the cross-border transfer notified to Roskomnadzor before due diligence
is switched on there.

## Assessment: sanctions screening and due diligence (DPIA, Art. 35)

- **What**: every party's company and people checked daily against Russia's own lists once one is connected, and each
  company against public registries, its LEI and its domain, and the people acting for a company abroad among public
  office holders, on coming into play and every 30 days.
- **Necessary and proportionate**: Sila's users are bound to it (Federal Law No. 115-FZ of 7 August 2001; their banks and customs expect
  it); only names are compared, only official lists and public records used; no special category data.
- **Risks to people**: a false match harms someone's business; a result seen by those it does not concern; a stale list.
- **Measures**: a match is a flag for a Sila reviewer, never an automatic refusal; the score and the list entry shown so
  the reviewer can see why; results seen only by Sila's reviewers, not by other parties; lists refreshed daily from the
  official sources with each version recorded; a person may ask what was found and object.
- **Result**: residual risk low; the screening proceeds. Reviewed yearly and when a source or the matching changes.

## Breaches

As `incident-response.md`: Roskomnadzor within 24 hours, an EU or UK authority within 72 hours, people affected without undue
delay when the risk to them is high.
