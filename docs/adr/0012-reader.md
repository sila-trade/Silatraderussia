# 0012 · The reader is measured on every document before it fills a form, and the sender confirms every field

**Context.** Typing a document's fields is the slowest part of sending it. AI can read an upload into those fields
(research/21), but a reader that is wrong in a way nobody notices is worse than typing, documents must stay in Kuwait in
production, and what a document says is for its sender to state.

**Decision.**
- The reader's only job is to fill the same fields a sender types, with a confidence and the words it read each one
  from. The fields for each document type come from one list shared with the entry form (`DOC_GROUPS`), and the model
  fills them through a tool whose schema is built from that list; its answer is checked against the schema before use.
- Every document a sender states from an uploaded file is read in the background and compared, field by field, with
  what the sender stated and signed (agreed, corrected, missed). That comparison is the reader's measure, per document
  type and per reader version (the model and the version of its fields and instructions); a file is read once.
- A type is read onto senders' forms only when Sila turns it on, and Sila can turn it on only after that type's
  readings agree with senders often enough over enough documents (`READER_BAR`, `READER_MIN`). On the form, every field
  stays editable and the sender signs what they confirm; fields read with low confidence are marked to check. Sila's
  staff see how the reader performs, never a field to change.
- The provider is Claude through Anthropic's Messages API at a configurable endpoint. In production the server refuses
  to start the reader unless that endpoint is the in-country gateway (or staging explicitly allows otherwise).
- The evaluation harness (`npm run reader-eval`) runs a reader over labelled documents and reports accuracy per type
  and the fields it gets wrong; `npm run reader-samples` makes synthetic labelled documents for regression runs.

**Costs.** A reading per document is paid for even in the background; it is the price of measuring honestly. In
prefill mode, senders who accept a wrong value inflate agreement, which is why a type is measured in the background
first and can be turned back. Model versions change the reader's identity and restart its measure.
