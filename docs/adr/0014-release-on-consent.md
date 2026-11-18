# 0014 · Documents reach the importer first; the importer releases them to the parties it tags

**Context.** Until now every company on a file saw every document on it the moment it was sent: a supplier's invoice
went straight to the broker, the forwarder, the shipping agent and (on a shared file) customs and the agencies. A wrong
or false document reached everyone before the importer, whose shipment it is, could look at it, send it back or fix
the file. The importer is the client: it decides who sees its trade documents.

**Decision.**
- **Who sees a document.** A document on a file reaches:
  - the importer, always;
  - the company that sent it into Sila and the company that issued it;
  - an eBL's title holder and its carrier, and a bill of lading prepared in Sila its shipper;
  - on a file paid by letter of credit or documentary collection, the importer's bank, for the documents the credit or
    the collection calls for: the seller presents those through the banks (UCP 600 Art. 14, URC 522 Art. 12), so the
    importer does not stand between them;
  - the importer's broker, for the importer's company papers and the appointment itself, which the appointment shares;
  - Sila's staff;
  - and every party the document was **released** to.
- **A release** is the importer's signed act on the file: these documents (each at its version), to these parties.
  The parties it can tag are the ones the file names: its broker, the supplier, the forwarder, the shipping agent, the
  shipping line issuing the bill in Sila, the bank, customs at the file's post and the agencies whose approval its
  goods need. Releasing to customs shares the file with the post, as sharing did before. The broker may release to
  customs and the agencies what the importer released to it, where the importer's appointment consents to the broker
  sharing with customs (the consent the appointment already carried). A new version of a document is a new document:
  it goes to the importer first, and the parties that had the earlier one get it when the importer releases it.
- **What goes with a document.** What a viewer cannot see stays out of everything they get: the document and its file,
  the checks that read it, Sila's low-confidence reads on it, the goods lines its invoice set (they see the lines the
  importer gave when it opened the file), the bill of lading's draft, and the document sets made from it. A checklist
  item whose document they can't see shows that it is with the importer. File facts the parties work to (the sailing
  dates, the agent at the port, the charges and free days, the containers) stay on the file for everyone on it.
- **Answering a question.** A document the importer sends to answer customs' or an agency's question is released to
  the one who asked by being sent; the broker's is too, where the appointment consents to sharing with customs. Anyone
  else's answer goes to the importer first, and the question is answered when the importer releases it to the asker.
- **Who acts on what they see.** The importer and the broker send back documents for correction; the broker prepares
  a declaration only once every document on the checklist is released to it. Sending a document notifies the
  importer only; a release notifies each party it tags (by e-mail for the parties who work from request links).
- **Where it runs.** One rule (`seesDoc` and `viewFor` in `web/src/lib/sila/view.ts`) decides it: the server's
  projection applies it to every slice it sends, the file download (`seesBlob`) asks it, the policy uses it, and the
  demo's screens apply it to the signed-in person, so every screen shows the same as the server allows.

**Costs.** The importer has one more step on every file ("Update parties"), and a correction needs releasing again.
A party that already opened or downloaded a document keeps what it saw: a release is not withdrawn. Whether an
importer may let its broker release on its behalf to every party is left to a later decision.

**Amendment (Oct 2026): sending automatically.** Besides releasing by hand, the importer can set a file to send its
documents automatically (`setDistribution`, on the file's Parties card, or from the release step: "Send automatically
from now on"). The setting is the importer's standing consent, recorded with who set it and when. From then on, every
command that changes the file sends what is waiting (`releasePlan`) as the importer's release, marked `auto` and
named "Sent automatically" in the history: each document to the parties that use it, customs and the agencies only
once the file is shared with customs, and a document returned for correction only once its corrected version is in.
Files start with releasing by hand; the importer can switch back at any time. Releasing is not signed: it is kept
in the history with who and when (signatures are on the acts that bind someone in law).
