# Third audit: the owner's answers

Given on the findings page, 29 December 2026. Each row: the card, the owner's choice and words, what follows.

## BS-01. sila-ru runs in test (sandbox) mode while real brokers' files are on it. Any Sila staff member can wipe every file with one button, and e-mails go only to testers.

- Choice: (none)
- Words: We will fix it before we do the industrial rollout.
- Follows: Fixed before the industrial rollout: sila-ru leaves test mode, or real companies move to a live service.

## BS-02. The shared login "user" is a Sila head admin on sila-ru: it can add an admin to any company and read any file by its number. Its password hash is in the public repo.

- Choice: Later
- Words: Later, again.
- Follows: Later.

## BS-03. Russian citizens' personal data is written and stored in Frankfurt (Render, Neon), while the privacy policy says "on servers in Russia".

- Choice: (none)
- Words: We will move this to Russia.
- Follows: Hosting moves to Russia.

## BC-01. Sila puts "Enhanced laboratory control" on a supplier's goods by itself, after any earlier refusal. That is Rosselkhoznadzor's decision.

- Choice: Discuss
- Words: Such things have to be exclusively backed by relevant legislation. We don't come up with things on our own, so check the legal corpus.
- Follows: The corpus has no basis for Sila setting enhanced laboratory control (it appears only in Decision 317's sampling act form as a ground for sampling). The rule goes; the regime is shown only as Rosselkhoznadzor sets it.

## BS-04. A colleague who doesn't handle a file can open it by number: read its history, download its documents and write in it, though the company chose "only the person in charge sees it".

- Choice: Discuss
- Words: People should see and access their own cases, assigned to them by e-mail naming, I think, no?
- Follows: Rule c106 stands as the owner states it; the server enforces it on every path (history, documents, messages, commands).

## LM-01. 2027 excise is worked out at the old rates (425-FZ). 363-FZ of 30 Nov 2026 raised them by about 2.5%.

- Choice: Fix it
- Follows: Fix: the 2027–2029 excise rates of 363-FZ.

## LM-02. Paying through a payment agent is shown as a fraud signal. Same cause as TF-01.

- Choice: (none)
- Words: Explain
- Asked for an explanation; given on the page: Same as TF-01: see the explanation there.

## TF-01. Paying a Chinese supplier through a payment agent (the usual way since 2024) is flagged as a swapped account, a fraud sign, and Sila asks for "your bank's MT103".

- Choice: (none)
- Words: Explain
- Asked for an explanation; given on the page: Paying through an agent is now the normal way to pay China, and Sila treats it as fraud.

## TF-07. Under a letter of credit or a collection, Sila sends the seller's originals straight to the buyer's bank. The seller's bank is only a "via".

- Choice: (none)
- Words: Explain
- Asked for an explanation; given on the page: Sila skips the seller's bank. In practice the documents always go through it first.

## BC-02. The declaration sheet can't be downloaded as a file the broker's software takes, so boxes are retyped.

- Choice: (none)
- Words: Can we make a format selection?
- Follows: Yes: a format choice on the declaration sheet's download (Excel in box order now, FTS XML when built, PDF). This changes c25.

## BC-03. "Sila for Customs" assumes an officer works on an outside website. There's no legal or technical basis for that yet.

- Choice: (none)
- Words: I want them to have access if they want it; we need flexibility in this regard.
- Follows: Flexibility: the customs workspace is switched on per post on request, off by default; the public check stays open.

## BC-04. Approving the declaration on Sila is called "signed" in Russian, though the declaration is signed with a qualified e-signature in the broker's software.

- Choice: Fix it
- Follows: Fix: "approved for filing", then "filed, No.".

## BC-05. The site's pages for customs and agencies promise features that are removed or off (import prices, agencies).

- Choice: (none)
- Words: That's ok, we will work on them later. For import prices, since there is no single database, we need actual shipment volume, no?
- Follows: Later. Import price comparison only from Sila's own shipment volume per code, once there is enough.

## BC-06. You decided to delete the /verify page (c88), but it's still live and linked from sign-in. It also promises "authenticity" it can't prove.

- Choice: (none)
- Words: Delete it. There is a new front end done for the Russian site: find it and use it.
- Follows: Delete /verify and its links in the Sea horizon front end (61c26572), with a guard.

## BC-07. Customs sees "Notice deadline", but the date is when the file came into Sila. It isn't a notice or pre-arrival information.

- Choice: (none)
- Words: Explain
- Asked for an explanation; given on the page: The label calls an ordinary date a legal notice.

## BC-08. The post chief's brief says "invoices signed by a verified exporter", which means Sila's own check and a simple Sila signature. Customs will read it as official.

- Choice: (none)
- Words: Explain
- Asked for an explanation; given on the page: The line reads like an official guarantee but is only our own check.

## BS-05. Inside Sila there are no roles: the accountant and the rules editor can suspend and delete companies, decide company checks, and see every file and e-mail.

- Choice: Later
- Follows: Later.

## BS-06. sila-ru answers "Service suspended", while NEXT-STEPS says commit de7e3977 runs there.

- Choice: (none)
- Words: What?
- Asked for an explanation; given on the page: sila-ru is off right now. I haven't touched it, so either you suspended it or Render did (billing, for example).

## BS-07. Registration accepts a second company with the same INN and OGRN, and a broker under someone else's registry number. Registering again before confirming e-mail leaves an orphan company. (US-01 and US-02 are the same cause.)

- Choice: (none)
- Words: Explain
- Asked for an explanation; given on the page: Registration creates a second copy of a company that's already there.

## BS-08. Whoever has the supplier's link can write and change dates as the supplier, with no code and no mark.

- Choice: (none)
- Words: How to solve, best practice?
- Asked for an explanation; given on the page: Best practice: the link lets you read; acting needs a one-time e-mail code; the action is marked.

## BS-09. Consent to personal data is one checkbox in the registration form. The operator isn't named, and invited colleagues never consent.

- Choice: (none)
- Words: Best practice fix?
- Asked for an explanation; given on the page: The best-practice fix is the one above.

## LM-04. The "but not less than X per litre" minimum duty isn't worked out for bottled drinks, though Sila knows the litres.

- Choice: (none)
- Words: What?
- Asked for an explanation; given on the page: Sila undercounts the duty on bottled wine and spirits.

## LM-05. What customs decides on value after filing can't be recorded: a document request, release under security, an extra charge.

- Choice: (none)
- Words: What are you talking about?
- Asked for an explanation; given on the page: It's customs' value check after filing, and Sila can't record it.

## TF-02. Scans and photos of Chinese invoices: Chinese text isn't read, and neighbouring fields go wrong (the HS code read as the quantity).

- Choice: Fix it
- Follows: Fix: Chinese in the reader.

## TF-03. Turkish e-Fatura: the goods lines are lost, and the number of packages is read wrong but marked as sure.

- Choice: Fix it
- Follows: Fix: e-Fatura columns and the sure mark.

## TF-04. Rail via a gauge-change station (Zabaykalsk, Dostyk): Sila doesn't ask about the transfer, and box 18 takes the wagons from the old waybill.

- Choice: (none)
- Words: Explain
- Asked for an explanation; given on the page: At the gauge change the wagons change, and Sila keeps the old ones.
