import type { Shipment } from "./types";

// ---- the file's stage (docs/build/FACTS-PLAN.md): cancelled; opened once the goods had left; the supplier's answer to
// the order (engine.ts orderOf); the parties that turned down what they were asked; the broker the file waits for,
// asked or declined; who arranges the customs clearance and the broker it named; the steps taken while something was
// open. A reader takes each record from here for what it states (who, when, the reason).

/** Cancelled before it was declared (opened by mistake, the order fell through). */
export const isCancelled = (s: Pick<Shipment, "cancelled">) => !!s.cancelled;
/** The cancellation's record: who, when, why. */
export const cancellationOf = (s: Pick<Shipment, "cancelled">) => s.cancelled;
/** Opened once the goods had already left: the deal was struck, so nothing waits for the order's answer or the proforma. */
export const openedShipped = (s: Pick<Shipment, "shippedAtOpening">) => !!s.shippedAtOpening;

/** The answer the file's supplier gave to the order (one given by a supplier no longer on the file doesn't count). */
export const orderOf = (s: Pick<Shipment, "order" | "exporter" | "events" | "createdAt">): Shipment["order"] => {
  if (s.order?.org === s.exporter) return s.order;
  // a supplier that acted on the file before suppliers answered orders took it on then
  const first = s.events.find((e) => e.by === s.exporter);
  return first ? { org: s.exporter, answer: "accepted", at: first.at, by: "", sent: true } : undefined;
};
/** The supplier's answer to the order: accepted or declined (none yet: undefined). */
export const orderAnswer = (s: Pick<Shipment, "order" | "exporter" | "events" | "createdAt">) => orderOf(s)?.answer;
/** A change to the accepted order the importer's side put to the supplier, while the supplier hasn't answered it. */
export const orderChange = (s: Pick<Shipment, "order" | "exporter" | "events" | "createdAt">) => orderOf(s)?.change;
/** A supplier answered an order on this file, whichever supplier it was (the file is no longer untouched). */
export const orderAnswered = (s: Pick<Shipment, "order">) => !!s.order;

/** The brokerage the file waits for: one the importer invited, or its own broker asked to take the shipment on. */
export const brokerAwaited = (s: Pick<Shipment, "awaitingBroker">) => s.awaitingBroker;
/** The broker whose appointment ended while it had the file or the file waited for it, and when: until another has it. */
export const brokerLeft = (s: Pick<Shipment, "broker" | "brokerLeft">): { org: string; at: string } | undefined =>
  (s.broker || !s.brokerLeft ? undefined : { org: s.brokerLeft.org, at: s.brokerLeft.at });
/** When the importer, its appointment signed, asked its broker to take the shipment on. */
export const brokerAskedOn = (s: Pick<Shipment, "brokerAskedAt">) => s.brokerAskedAt;
/** The last brokerage asked that declined the shipment, with its reason, until another broker has it. */
export const brokerDeclinedOf = (s: Pick<Shipment, "brokerDeclined">) => s.brokerDeclined;

/** The party the importer left the customs clearance to, as it opened the file: its record. */
export const clearanceOf = (s: Pick<Shipment, "clearance">) => s.clearance;
/** Who arranges the customs clearance, where the importer left it to another party. */
export const clearanceParty = (s: Pick<Shipment, "clearance">) => s.clearance?.by;
/** In what role that party arranges it: the forwarder, the shipping line or its agent, the supplier under D terms. */
export const clearanceRole = (s: Pick<Shipment, "clearance">) => s.clearance?.as;
/** The brokerage the party arranging the clearance named, with who named it and when. */
export const clearanceNaming = (s: Pick<Shipment, "clearance">) => s.clearance?.named;
/** The brokerage it named. */
export const namedBroker = (s: Pick<Shipment, "clearance">) => s.clearance?.named?.broker;

/** The forwarders, shipping lines and agents that turned down what they were asked on the file, in order. */
export const turnedDownOf = (s: Pick<Shipment, "turnedDown">) => s.turnedDown ?? [];
/** The last of them: what it was to send went back to whoever arranges it. */
export const lastTurnedDown = (s: Pick<Shipment, "turnedDown">) => s.turnedDown?.at(-1);
/** Whether a company turned the file down in that role. */
export const turnedDownBy = (s: Pick<Shipment, "turnedDown">, org: string, as: "forwarder" | "line" | "agent") =>
  turnedDownOf(s).some((t) => t.org === org && t.as === as);

/** The steps taken while the procedure still had something open (docs/adr/0018). */
export const wentAheadOf = (s: Pick<Shipment, "wentAhead">) => s.wentAhead ?? [];
/** In a party's view: a document of the file went to someone in a release or a bank's set it doesn't see. */
export const sentOutOfView = (s: Pick<Shipment, "sentAway">) => !!s.sentAway;
/**
 * The deal is struck outside Sila: the file was opened once the goods had left, or with the supplier named without an
 * e-mail, its papers in the opener's hands. No order goes to the supplier and nothing waits for its proforma or the
 * payment (bank.ts proformaPending, advancePending).
 */
export const dealBehind = (s: Pick<Shipment, "shippedAtOpening" | "supplierOff">) => !!s.shippedAtOpening || !!s.supplierOff;
/** The supplier is asked nothing on the file: named without its e-mail, its documents are in the opener's hands, who adds
 * them for it (the real shipments' run). */
export const supplierUnasked = (s: Pick<Shipment, "supplierOff">) => !!s.supplierOff;
/** The order not answered yet by the supplier it went to (a file whose deal is behind it has none to wait for). */
export const orderAwaited = (s: Shipment) => !!s.exporter && !orderOf(s) && !dealBehind(s);
