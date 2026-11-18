// When each document is due (FINISH-PLAN stage 1, part B), from the owner's decisions of 16 and 18 October
// (docs/build/PRACTICE-REVIEW.md) and the trade's rules, apart from the app's code. A document with no due date never
// shows as overdue. Days are Kuwait's (midnight in Kuwait ends a day).

export type Due = { doc: string; due: string; when?: string; decision: string };

export const DUES: Due[] = [
  { doc: "proforma invoice", due: "none: the seller issues it on accepting the order", decision: "A1, 16 Oct" },
  { doc: "letter of credit", due: "the day the proforma states for opening it; else the day the goods are due to ship", when: "a credit", decision: "A1, 16 Oct" },
  { doc: "payment in advance", due: "by the validity the proforma states; none if it states none", when: "paid in advance", decision: "fixed 16 Oct (commit 8eb546b)" },
  { doc: "certificate of origin", due: "by the shipping date", decision: "A11, 16 Oct" },
  { doc: "the seller's documents a credit calls for", due: "by the credit's last day for presentation, or the day they are due before arrival, whichever is sooner", when: "a credit", decision: "UCP 600 Art. 14(c), 6(d); A2, 16 Oct" },
  { doc: "documents due before arrival", due: "2 days before arrival by sea and air, 1 by road", decision: "A2, 16 Oct" },
  { doc: "transport document", due: "sent whenever the carrier issues it, never held back for a date; due with the documents before arrival; its own date moves the file's departure", decision: "A6, A2, 16 Oct" },
  { doc: "the declaration's documents", due: "by the end of the free time the delivery order states; none until the delivery order is in", decision: "A3, 18 Oct" },
  { doc: "an agency's release", due: "none: no expected day", decision: "A4, 16 Oct" },
  { doc: "what customs asks for", due: "the day the officer gives, if any; else none", decision: "A5, 16 Oct" },
  { doc: "broker's appointment", due: "signed for each shipment, before the declaration", decision: "A7, 18 Oct" },
  { doc: "a supplier's verification", due: "none; asked only when an eBL passes through it", decision: "A9, 18 Oct" },
  { doc: "anything due before a file was opened", due: "the day it was opened, on a file opened once the goods had shipped or arrived; a file opened before, whose dates then pass, has its documents late", decision: "28 Oct (the grace period is open)" },
];
