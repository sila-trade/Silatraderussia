import { holds, ORDERS, type Choices, type Order } from "./flows";

/** A walk through a file: each event (trace.ts) with the step at which it first held. */
export type Trace = Map<string, number>;

/** Adds what holds now to the trace, at this step (an event keeps the step it first held at). */
export function record(trace: Trace, now: Set<string>, step: number) {
  for (const x of now) if (!trace.has(x)) trace.set(x, step);
}

const when = (t: Trace, ev: string) => {
  const at = ev.split("|").map((x) => t.get(x)).filter((x): x is number => x !== undefined);
  return at.length ? Math.min(...at) : undefined;
};

/**
 * Every order the walk broke: something done before what precedes it in practice. An event done in the same act as its
 * precondition is in order (the act brought both). An order whose `does` never happened isn't checked.
 */
export function breaches(t: Trace, c: Choices, orders: Order[] = ORDERS): { order: Order; missing: string[]; at: number }[] {
  const out: { order: Order; missing: string[]; at: number }[] = [];
  for (const o of orders.filter((x) => holds(x, c))) {
    const at = when(t, o.does);
    if (at === undefined) continue;
    const missing = o.after.filter((a) => { const b = when(t, a); return b === undefined || b > at; });
    if (missing.length) out.push({ order: o, missing, at });
  }
  return out;
}
