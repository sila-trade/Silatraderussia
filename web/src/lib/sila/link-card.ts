import { docOn } from "./catalog";
import { amendmentNote, creditNote } from "./doc-words";
import { askedOfImporter, isOpen, releasesOf } from "./engine";
import { releasedDocWords, sentFromTitle, youAskedLine } from "./link-words";
import type { Doc, Shipment, State } from "./types";
import { isEbl } from "./bills";
import { replacedIn, rowDocId } from "./rows";

// The cards on a party's own page on the file (party-screen.tsx), as that party reads them: whether each shows, what it
// holds and what it says. The screen lays them out and decides nothing; the walks read the same with the page that draws it (page.ts), so the
// same scenario reads the same, for every company (the owner, 5 November). Records a card carries to lay itself out are
// under `data`.

/** The documents sent to this party, grouped by the company that sent them (party-screen.tsx ReleasedToYou): what a bank
 * asked of the importer and hasn't got yet, then each document at its latest version, with who sent it and when. */
export function releasedCard(st: State, s: Shipment, org: string) {
  const kind = st.orgs[org]?.kind;
  // a document set presented to this bank, or through it, lists its own documents
  const presented = new Set((st.bankSets ?? []).filter((x) => x.shipment === s.id && (x.to === org || x.via === org)).flatMap((x) => x.docs));
  // an eBL this party is on has its own card (EblHeld): it isn't something the importer sent
  const all = s.docs.map((id) => st.docs[id]).filter((d): d is Doc => !!d && d.submittedBy !== org && d.issuer !== org && !presented.has(d.id) && !isEbl(d));
  // each document at its latest version released to this party: one replaced since isn't listed
  const docs = all.filter((d) => !replacedIn(all, d.id)).sort((x, y) => y.at.localeCompare(x.at));
  // who sent it here, and when
  const sent = (d: Doc) => {
    const r = releasesOf(s).filter((x) => x.to.includes(org) && x.docs.includes(d.id)).sort((x, y) => x.at.localeCompare(y.at))[0];
    return r ? { org: r.org, at: r.at } : { org: d.submittedBy, at: d.at };
  };
  const asks = kind === "bank" ? askedOfImporter(s, org).filter(isOpen) : [];
  const senders = [...new Set([...(asks.length ? [s.importer] : []), ...docs.map((d) => sent(d).org)])].filter((o) => st.orgs[o]);
  if (!senders.length) return undefined;
  return {
    senders: senders.map((o) => {
      const mine = docs.filter((d) => sent(d).org === o);
      return {
        data: { org: o }, title: sentFromTitle(st, o), count: mine.length,
        // asked of the importer and not in yet
        asked: (o === s.importer ? asks : []).map((i) => ({ data: { item: i }, name: docOn(s, i.type), line: youAskedLine(i) })),
        docs: mine.map((d) => {
          const w = releasedDocWords(st, s, d, o, sent(d).at);
          return { data: { doc: d }, name: docOn(s, d.type), line: w.line, returned: w.returned, amendment: ((row) => (row ? creditNote(st, s, row, org === s.exporter) : amendmentNote(d, org === s.exporter)))(s.checklist.find((i) => i.type === "LC" && rowDocId(i) === d.id)),
            // (a bank knows the credit it issued or advised: no note that this copy is for reference)
            creditCopy: kind !== "bank" ? w.creditCopy : undefined };
        }),
      };
    }),
  };
}
