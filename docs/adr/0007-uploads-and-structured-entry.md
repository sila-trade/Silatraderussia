# 0007 · Uploads hashed on the server; fields by structured entry until a reader clears the bar

**Context.** The demo "reads" a document by generating its fields from the shipment. A real product cannot invent what a
document says, and no reader has cleared the bar or the hosting gate for real documents (research/21, gate G2).

**Decision.** The server stores each upload once by its SHA-256, checking size and type against the bytes. In live mode
the sender enters the document's fields on a form prefilled from the file and confirms them; the fingerprint is the
hash of the bytes. Documents Sila creates (bills of lading issued in Sila, bank sets, the declaration sheet) need no
reading. A reader is added per document type when it clears the bar, and only the sender confirms what it read with low
confidence.

**Costs.** More typing for senders until readers arrive; prefilling from the file keeps it short.
