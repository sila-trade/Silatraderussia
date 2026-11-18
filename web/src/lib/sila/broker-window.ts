import type { Bi } from "../i18n";
import { FILE_UI } from "./file-ui";
import { brokerModalWords } from "./file-words";
import { msg, renderBi } from "./msg";
import { brokerAskedOn, brokerAwaited, brokerDeclinedOf, namedBroker } from "./stage";
import type { Shipment, State } from "./types";
import { APPOINTMENT } from "./ui-words";

// ---- the broker window (file-view.tsx BrokerModal), as data: the brokerages the importer can give a shipment to, sign
// for, or wait for, each with what choosing it does, and the one chosen when it opens. The screen draws it and decides
// nothing (manual run E2: the brokerage that had just declined the shipment was offered first, chosen, and read "your
// appointment covers this shipment", with nothing said of its answer).

/** One brokerage in the window: give it the shipment, sign its appointment, or wait for it; and what that does. */
export type BrokerChoice = { how: "give" | "sign" | "wait"; id: string; note: Bi };

/** What a brokerage that declined this shipment said, on the day it said it. */
export const declinedThisWords = (d: { at: string; reason?: string }): Bi => d.reason
  ? renderBi(msg("brokerWindow.declinedWhy", { at: { date: d.at }, why: { code: d.reason.trim().replace(/[.!؟?]+$/, "") } }))
  : renderBi(msg("brokerWindow.declined", { at: { date: d.at } }));

export function brokerChoices(st: Pick<State, "orgs" | "mandates">, s: Shipment) {
  const mine = st.mandates.filter((m) => m.importer === s.importer);
  const usable = (id: string) => !!st.orgs[id] && !st.orgs[id].suspended;
  // a file with its broker goes to another appointed broker; one without may also wait for, or sign, another
  const changing = !!s.broker;
  const appointed = [...new Set(mine.filter((m) => m.state === "active").map((m) => m.broker))].filter((id) => usable(id) && id !== s.broker);
  // asked: signed, waiting for the broker's answer
  const asked = changing ? [] : [...new Set(mine.filter((m) => m.state === "requested").map((m) => m.broker))].filter(usable);
  // registered and waiting for the importer's signature, or its broker before: signed again here (one that declined
  // the appointment is no broker before: it is on Sila's list, to ask again)
  const toSign = changing ? [] : [...new Set(mine.filter((m) => (m.state === "pending" || (m.state === "ended" && !m.declined)) && st.orgs[m.broker]?.member).map((m) => m.broker))].filter((id) => usable(id) && !appointed.includes(id) && !asked.includes(id));
  const invited = changing ? [] : [...new Set(mine.filter((m) => m.state === "pending" && !st.orgs[m.broker]?.member).map((m) => m.broker))].filter((id) => !!st.orgs[id]);
  const awaited = brokerAwaited(s);
  // the brokerage the party arranging the clearance named, for the importer to sign
  const namedBy = awaited && namedBroker(s) === awaited && !brokerAskedOn(s) ? awaited : "";
  const bw = brokerModalWords(st, s, { changing, named: !!namedBy });
  const declined = brokerDeclinedOf(s);
  const choices: BrokerChoice[] = [
    ...appointed.map((id) => ({ how: "give" as const, id, note: id === namedBy && bw.namedYours ? bw.namedYours : APPOINTMENT.coveredNote })),
    ...asked.map((id) => ({ how: "wait" as const, id, note: id === awaited ? FILE_UI.askedThisShipmentGoesTo : FILE_UI.askedThisShipmentCanWait })),
    ...toSign.map((id) => ({ how: "sign" as const, id, note: id === namedBy && bw.named ? bw.named
      : mine.some((m) => m.broker === id && m.state === "pending" && m.invitedBy === id) ? FILE_UI.itInvitedYouSignIts
      : mine.some((m) => m.broker === id && m.state === "pending") ? FILE_UI.registeredOnSilaSignIts
      : FILE_UI.yourBrokerBeforeSignA })),
    ...invited.map((id) => ({ how: "wait" as const, id, note: id !== awaited ? FILE_UI.invitedNotOnSilaYet3
      : mine.some((m) => m.broker === id && m.state === "requested") ? FILE_UI.invitedNotOnSilaYet : FILE_UI.invitedNotOnSilaYet2 })),
  // (the brokerage that declined this shipment says so, its answer in place of what its appointment would do)
  ].map((c) => (declined && c.id === declined.org ? { ...c, note: declinedThisWords(declined) } : c));
  // the one this shipment waits for first, the one that declined it last
  const rank = (c: BrokerChoice) => (c.id === awaited ? 0 : declined && c.id === declined.org ? 2 : 1);
  choices.sort((a, b) => rank(a) - rank(b));
  const known = new Set(choices.map((c) => c.id));
  // chosen as it opens: the one this shipment waits for, else the first appointed broker that didn't decline it
  const first: { how: BrokerChoice["how"]; id: string } | undefined = awaited && known.has(awaited)
    ? { how: toSign.includes(awaited) ? "sign" : awaited === namedBy && appointed.includes(namedBy) ? "give" : "wait", id: awaited }
    : choices.find((c) => c.how === "give" && c.id !== declined?.org);
  return { changing, namedBy, choices, known, first };
}
