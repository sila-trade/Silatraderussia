# 0020 · The PDFs Sila makes are made on the server from the documents' own files, and kept

**Context.** Sila hands parties PDFs it puts together: the document set for the bank, the filing package the broker
attaches in the customs system. Until now the browser printed them: each document redrawn from its fields, the bytes
different on every print, nothing kept by Sila, nothing to check a copy against, and no way to put Sila's seal on
them.

**Decision.**
- **Made on the server, from the files.** A set's PDF is a schedule Sila writes (the case, the parties, its check
  against the terms, the documents with their fingerprints, how to verify) followed by each document as the company
  that sent it uploaded it: a PDF's own pages, a photo on a page; a document with no file of its own (an electronic
  record), or a file a PDF can't carry, gets a page of its details. Every page carries the set's reference and its
  place in the set (`server/src/pdf/bank-set.ts`).
- **Made once, kept, the same after.** The first request makes it from the whole set (so it doesn't depend on who
  asked), keeps it as a file and records its SHA-256, size and pages on the set through `recordSetPdf`, a command only
  Sila takes, so the record is in the ledger like any other change. Every request after gets the kept bytes. Its
  dates are the set's, not the clock's.
- **Who gets it.** Whoever sees the set in their own state (`/api/bank-sets/:id/pdf`); anyone else is told it isn't
  there.
- **The filing package** (`/api/files/:id/package`, `server/src/pdf/filing.ts`) follows the same path: the check
  report, the declaration's values in the order they are keyed into the customs system, then each document as its sender
  uploaded it. It is the broker's alone and is made from the documents as the broker holds them (so nothing the
  importer hasn't released reaches it). It is kept for the file's current check report (`recordPackagePdf`); a change
  on the file gives a new report and a new package, and the ledger keeps each.
- **Each post's monthly integrity brief** (`server/src/ops/briefs.ts`, `server/src/pdf/brief.ts`) is made by the
  clock, not on request: the first daily round of a month makes the brief for the month just ended at each post that
  has a head and had files shared with it, counted from those files as the head sees them, with the same code as the
  brief page (`web/src/lib/sila/brief.ts`). It is kept with its figures and fingerprint through `recordBrief` (Sila's
  alone, in the ledger), the head is told in Sila and in the day's e-mail, and only the head (the pre-arrival desk's
  head: every post's) and Sila's admins can open it (`/api/briefs/:id/pdf`).
- **Verifiable.** `/api/verify` takes the PDF's SHA-256 and answers with the set it is, or, for a package, the check
  report it is and when it was made, or, for a brief, its post and month (never its figures).
- **Sila's seal.** With a key and its certificate set (`SEAL_KEY` and `SEAL_CERT` as PEM, or PEM in base64, the
  certificate followed by its chain; `SEAL_PASSPHRASE` for an encrypted key; RSA or EC), each PDF is sealed as it is
  made (`server/src/pdf/seal.ts`): a standard PDF signature (CMS, detached, SHA-256, with the signing certificate's
  hash as ESS signing-certificate-v2) over every byte but the signature itself, so any PDF reader can check a copy on
  its own. The CMS is written by Sila and signed with Node's own crypto: no third-party crypto library is in the
  server's runtime (node-forge, which the signing packages offer, carries an unfixed advisory on verifying
  signatures). The seal carries the PDF's own date, so with an RSA key the same PDF seals to the same bytes and the
  SHA-256 Sila keeps is the sealed file's. A key and certificate that don't make a seal (a wrong passphrase, a
  certificate for another key) stop the server at start rather than failing the first download. Without one, the PDFs go out unsealed and
  are checked against Sila by their SHA-256. Which certificate (a key in an HSM, or a qualified provider's) is the
  owner's choice, still open; with it come a trusted timestamp and the PAdES baseline profile (`ETSI.CAdES.detached`),
  which change the signing step only.
- The demo keeps printing the page.

**Costs.** Documents uploaded as TIFF or WebP appear as a details page, not as the image. A set's PDF is kept for good once made: a later change to a document
in it (a correction) makes a new document, and a new set carries it. For the same reason a PDF kept before the
certificate was set stays unsealed.

**Amended 30 November 2026: Russian, in fonts that carry it.** The standard PDF fonts have no Cyrillic, so the
schedules were English. They are now drawn in Inter (and JetBrains Mono for numbers and fingerprints), embedded with the
glyphs each PDF uses (`@pdf-lib/fontkit`; the files and their licences in `server/assets/fonts`, copied beside the
bundle by `server/scripts/build.mjs`), and every word is the core's: labels in `web/src/lib/sila/pdf-ui.ts`, sentences
with values in the catalogue's `pdf.*`, drawn in the platform's language (`HOME.language`). Money, dates and figures go
through the same formatters as the screens ("3 696 000 ₽", "20 нояб. 2026 г.").
