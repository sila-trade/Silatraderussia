// The wrong turns and how each is resolved (FINISH-PLAN stage 1, part C), from docs/build/DEFECTS.md (the catalogue
// and its walks), the trade's rules and the owner's decisions, apart from the app's code. For each: who is told, who
// puts it right, who decides (never Sila where a body, a bank or customs owns the decision), what the record keeps, and
// where the file goes on from.

export type Ref = { law: string; art?: string[] };
const r = (law: string, ...art: string[]): Ref => ({ law, ...(art.length ? { art } : {}) });

export type Turn = { what: string; told: string; corrects: string; decides: string; keeps: string; resumes: string; cite: Ref[] };

const UCP = (...a: string[]) => r("icc-ucp600", ...a);
const URC = (...a: string[]) => r("icc-urc522", ...a);

export const TURNS: Turn[] = [
  { what: "a document missing when due", told: "its sender, reminded; the importer and broker see it overdue",
    corrects: "its sender; or the importer or broker adds it as received outside Sila, marked as such",
    decides: "—", keeps: "the reminder; who added it, for whom", resumes: "where it was, once in", cite: [] },
  { what: "a document wrong", told: "its sender, with the reason and who asked",
    corrects: "its sender, with a corrected version", decides: "—",
    keeps: "both versions, the reason and who returned it", resumes: "the check reruns on the new version; held approval waits", cite: [] },
  { what: "documents disagreeing", told: "both senders, with the figures that differ only",
    corrects: "either sender", decides: "the broker approves past a flag, recorded", keeps: "both versions; the approval past it",
    resumes: "the check reruns", cite: [] },
  { what: "a document customs asks for", told: "the importer's side, with the officer's question and day, if given",
    corrects: "whoever issues it, asked by the importer's side; or the importer answers itself",
    decides: "customs", keeps: "the question, the answer and its documents", resumes: "customs' review", cite: [r("eaeu-customs-code", "325")] },
  { what: "a new requirement mid-way (a rule or the tariff changed)", told: "the party it asks of, and the importer",
    corrects: "that party, with the document", decides: "—", keeps: "the rule's release that added it", resumes: "with it on the checklist", cite: [] },
  { what: "a party declining (supplier, forwarder, line, agent, broker, bank)", told: "the party that named it, with the reason",
    corrects: "that party names another", decides: "the party asked: declining is its right", keeps: "the decline and its reason",
    resumes: "with the new party asked; nothing more asked of the one that declined", cite: [] },
  { what: "a party named wrongly", told: "the party removed and the importer", corrects: "the party that named it, while it has sent nothing",
    decides: "—", keeps: "who was named and removed", resumes: "its link stops; the new party is asked", cite: [] },
  { what: "a party leaving or suspended", told: "the importer and the parties on its files", corrects: "its files pass to whoever replaces it, or wait",
    decides: "Sila's admin suspends; a broker's licence is customs'", keeps: "who left and when", resumes: "with the replacement", cite: [] },
  { what: "a payment short, late or in another currency", told: "the seller and the importer, with the transfer and what the proforma asks",
    corrects: "the importer pays the rest", decides: "the seller confirms what reached it; it ships on that", keeps: "the transfer and the confirmation",
    resumes: "once the seller confirms", cite: [] },
  { what: "a collection unpaid or a draft dishonoured", told: "the seller, through the banks, without delay, with the reason",
    corrects: "the importer may still pay while the bank holds the documents", decides: "the seller instructs: hold, return, protest, release to another",
    keeps: "the advice of non-payment or non-acceptance, the instruction", resumes: "as instructed; without one within 60 days the bank may return the documents",
    cite: [URC("24", "26")] },
  { what: "a collection's documents: the bank finds one missing or not as listed", told: "the seller, through the remitting bank, without delay",
    corrects: "the seller sends it on", decides: "the collecting bank checks only that they appear as listed; it never examines them",
    keeps: "the advice", resumes: "presentation once they are as listed", cite: [URC("12")] },
  { what: "a credit's documents refused", told: "the presenter, in one notice by the close of the fifth banking day after presentation, every discrepancy, and what the bank does with the documents",
    corrects: "the beneficiary presents corrected documents within the credit's dates; or the applicant waives",
    decides: "the issuing bank alone: a waiver binds nobody until it accepts it", keeps: "the notice, its discrepancies, the waiver and the bank's decision",
    resumes: "honoured on a complying presentation or an accepted waiver; else the documents returned", cite: [UCP("14", "16")] },
  { what: "a credit amended", told: "the beneficiary, through the advising bank", corrects: "—",
    decides: "the beneficiary accepts or rejects it whole; silence is not acceptance, a complying presentation is",
    keeps: "each version of the credit", resumes: "on the credit as accepted", cite: [UCP("10")] },
  { what: "the dates moved", told: "every party on the file", corrects: "—", decides: "the party whose date it is (the carrier's schedule, the seller under C and D terms)",
    keeps: "the old and new dates", resumes: "what waits on them moves with them", cite: [] },
  { what: "the goods in before the original bills", told: "the importer, offered a shipping guarantee; the agent, once one is recorded",
    corrects: "the importer obtains its bank's guarantee", decides: "the bank issues it; the agent delivers against it",
    keeps: "the guarantee and its reference; its return", resumes: "the delivery order against it; once an original is surrendered, the guarantee returned", cite: [] },
  { what: "a ban or a test ordered mid-way", told: "the importer, its broker and customs", corrects: "—",
    decides: "the body that ordered it; customs", keeps: "the measure and its reference", resumes: "the file stops or waits; lifted, it goes on", cite: [r("eaeu-customs-code", "7")] },
  { what: "the file cancelled", told: "every party on it", corrects: "—", decides: "the importer (the broker, on a file it opened)",
    keeps: "everything sent stays on the record", resumes: "nowhere: closed", cite: [] },
  { what: "a choice corrected after opening (goods, payment, terms, bill, broker, mode)", told: "the parties it changes",
    corrects: "the party that makes that choice", decides: "—", keeps: "the old and new choice", resumes: "with what the new choice asks", cite: [] },
];
