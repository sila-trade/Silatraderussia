import { billRow } from "./catalog";
import { appointStage, askEachForWords, checklistHeadWords } from "./checklist-words";
import { cmpDate, dueOf, goodToAdd, goodToAddFrom, isActionable, isOpen } from "./engine";
import { flagsFor } from "./open";
import { notYet } from "./item-words";
import { clearanceOpen, onImporterSide } from "./policy";
import type { ChecklistItem, Shipment, State } from "./types";
import { releasePlan, sendsAsOwner } from "./view";
import { holdsActiveEbl } from "./bills";
import { awaitsConfirm, brokerAskOpen, keptByImporter, rowDoc, rowDocId, sentBack } from "./rows";
import { brokerAwaited, clearanceParty } from "./stage";

// The file's checklist (checklist.tsx Checklist), as one reader sees it: which documents are its to do now, which wait
// on others and on whom, which come later, which are in with the importer, which are done, and what the headings say.
// The screen lays it out and decides nothing; the walks read the same with the page that draws it (page.ts), so the same scenario reads the
// same, for every company (the owner, 5 November). The items themselves are under `data`.

/** The broker's appointment waits on the broker: to register on Sila, or to accept what the importer signed. */
export const brokerTurn = (st: Pick<State, "orgs" | "mandates">, s: Shipment, it: ChecklistItem) => it.type === "MANDATE" && isOpen(it) && ["invited", "asked"].includes(appointStage(st, s));

/** The checklist for one reader (`org`). `party`: a party working the file (not a read-only view). `now`: the day. */
export function checklistCard(st: State, s: Shipment, org: string, now: number, party = true) {
  const open = s.checklist.filter(isOpen);
  // a document in that the broker asked the importer to have corrected (policy.ts canAskImporter) waits on the
  // importer's answer: its turn, on top, never folded away with what is done (release run 391, live turns)
  const answering = party && org === s.importer ? s.checklist.filter((i) => !isOpen(i) && brokerAskOpen(i)) : [];
  const done = s.checklist.filter((i) => !isOpen(i) && !awaitsConfirm(i) && !keptByImporter(i) && !answering.includes(i));
  // in, and with the importer until it releases them to this party (docs/adr/0014)
  const held = s.checklist.filter((i) => keptByImporter(i) && !isOpen(i));
  // a field Sila read with low confidence: the company that uploaded the document confirms it
  const uploader = (i: ChecklistItem) => (rowDocId(i) ? rowDoc(st, i)?.submittedBy : undefined);
  const confirming = s.checklist.filter((i) => awaitsConfirm(i));
  const toConfirm = party ? confirming.filter((i) => uploader(i) === org) : [];
  // the delivery order waits on the eBL its holder has to surrender: that makes it the holder's turn
  const blItem = billRow(s);
  const surrender = party && rowDocId(blItem) && holdsActiveEbl(rowDoc(st, blItem), org) ? rowDocId(blItem) : undefined;
  // (left to another party, the forwarder, the line or the supplier, the appointment waits on it to name the brokerage)
  const ownerOf = (i: ChecklistItem) => (brokerTurn(st, s, i) ? brokerAwaited(s)! : i.type === "MANDATE" && isOpen(i) && clearanceOpen(s) ? clearanceParty(s) ?? i.owner : i.owner);
  // (its own, or what it sends for a company it stands in for: its client off Sila, or a supplier named without its e-mail;
  // view.ts sendsAsOwner, the real shipments' run)
  const mine = (i: ChecklistItem) => sendsAsOwner(st, s, org, ownerOf(i)) || (!!surrender && i.type === "DO" && i.owner === s.agent);
  const mineNow = party ? [...answering, ...open.filter((i) => mine(i) && isActionable(i, s, now) && !notYet(st, s, i, now)).sort((x, y) => Number(sentBack(y)) - Number(sentBack(x)) || cmpDate(dueOf(x), dueOf(y)) || Number(y.type === "INV") - Number(x.type === "INV"))] : [];
  const othersNow = [...open.filter((i) => !mineNow.includes(i) && isActionable(i, s, now) && !notYet(st, s, i, now)), ...confirming.filter((i) => !toConfirm.includes(i))].sort((x, y) => cmpDate(dueOf(x), dueOf(y)) || Number(y.type === "INV") - Number(x.type === "INV"));
  const later = open.filter((i) => notYet(st, s, i, now)).sort((x, y) => cmpDate(dueOf(x), dueOf(y)));
  // documents no rule requires that would help the goods through: the importer's side may ask for them
  const extra = party && onImporterSide(s, org) ? goodToAdd(st, s) : [];
  return {
    data: { open, done, held, toConfirm, mineNow, othersNow, later, extra, owners: [...new Set(othersNow.map(ownerOf))], surrender },
    ownerOf,
    words: checklistHeadWords(st, s, { in: done.length + held.length, open: open.length, toConfirm: toConfirm.length, mineNow: mineNow.length, answering: answering.length }),
    // nothing waits on the reader (the importer with goods to release has that to do, on its own card)
    // (and what the file's checks leave it to settle is its to do too, the importer's decision on an invoice priced off
    // its proforma among them: open.ts flagsOnFile, said under its step, plan.ts)
    nothingForYou: party && !mineNow.length && !(org === s.importer && releasePlan(st, s)) && !flagsFor(st, s, org).length,
    // who each document good to add is asked of: the reader adds it itself, or asks its owner for it
    // (on a file of several suppliers, each whose goods call for it: goodToAddFrom); the importer's the broker running the
    // file for its client off Sila adds itself, as it sends the importer's other documents (sendsAsOwner; the real
    // shipments' run: the broker was offered to ask its own client, who isn't on Sila, for the carrier's papers)
    asks: extra.map((r) => { const by = goodToAddFrom(st, s, r); return by.some((o) => sendsAsOwner(st, s, org, o)) ? undefined : askEachForWords(st, by); }),
  };
}
