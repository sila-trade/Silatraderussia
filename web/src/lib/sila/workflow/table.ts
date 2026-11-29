import type { Mode, Payment } from "../types";
import { eventWords, holds, ORDERS, type Choices, type Order } from "./flows";
import { listIn } from "../../i18n";

/**
 * The chronology the orders give each configuration a file can be opened with, as the reviewed table
 * docs/build/WORKFLOW-TABLE.md shows it (rebuilt by server/test/workflow.test.ts, which fails on any change until it is
 * reviewed). Events on one line follow everything above them and may come in either order among themselves.
 */

const PAYS: { name: string; c: Pick<Choices, "payment" | "collection"> }[] = [
  { name: "Advance payment", c: { payment: "advance" } },
  { name: "Open account", c: { payment: "open" } },
  { name: "Documentary collection, documents against payment", c: { payment: "cad", collection: "dp" } },
  { name: "Documentary collection, documents against acceptance", c: { payment: "cad", collection: "da" } },
  { name: "Letter of credit", c: { payment: "lc" } },
  { name: "No commercial value", c: { payment: "ncv" } },
];
const CARRIAGE: { name: string; c: Pick<Choices, "mode" | "bill"> }[] = [
  { name: "sea, paper bill of lading", c: { mode: "sea" as Mode, bill: "paper" } },
  { name: "sea, sea waybill", c: { mode: "sea" as Mode, bill: "swb" } },
  { name: "sea, eBL", c: { mode: "sea" as Mode, bill: "ebl" } },
  { name: "air", c: { mode: "air" as Mode } },
  { name: "road", c: { mode: "land" as Mode } },
  { name: "rail", c: { mode: "rail" as Mode } },
];
const BOOKS: { name: string; c: Pick<Choices, "books"> }[] = [
  { name: "the seller books the carriage (C and D terms)", c: { books: "seller" } },
  { name: "the importer's forwarder books it (E and F terms)", c: { books: "buyer" } },
];

/** Every configuration, with the orders that hold for it. */
export function configurations(): { pay: string; carriage: string; books: string; c: Choices; orders: Order[] }[] {
  return PAYS.flatMap((p) => CARRIAGE.flatMap((m) => BOOKS.map((b) => {
    const c: Choices = { ...p.c, ...m.c, ...b.c } as Choices & { payment: Payment };
    return { pay: p.name, carriage: m.name, books: b.name, c, orders: ORDERS.filter((o) => holds(o, c)) };
  })));
}

/** The events of these orders by level: each follows everything on the levels before it that it is ordered after. */
export function levels(orders: Order[]): string[][] {
  const nodes: string[] = [];
  const add = (x: string) => { if (!nodes.includes(x)) nodes.push(x); };
  for (const o of orders) { for (const a of o.after) add(a); add(o.does); }
  const before = new Map(nodes.map((x) => [x, new Set<string>()]));
  for (const o of orders) for (const a of o.after) before.get(o.does)!.add(a);
  const depth = new Map<string, number>();
  // (a choice of events, "a|b", holds where the first of them does: it stands where its earliest member stands)
  const members = (x: string) => x.split("|").filter((m) => m !== x && nodes.includes(m));
  const at = (x: string, seen: string[] = []): number => {
    if (depth.has(x)) return depth.get(x)!;
    if (seen.includes(x)) throw new Error(`the orders go round in a circle: ${[...seen, x].join(" → ")}`);
    const alt = x.includes("|") ? members(x) : [];
    const d = alt.length ? Math.min(...alt.map((m) => at(m, [...seen, x])))
      : Math.max(0, ...[...before.get(x)!].map((y) => at(y, [...seen, x]) + 1));
    depth.set(x, d);
    return d;
  };
  for (const x of nodes) at(x);
  const out: string[][] = [];
  for (const x of nodes) if (!x.includes("|") || !members(x).length) (out[depth.get(x)!] ??= []).push(x);
  return out.filter((l) => l?.length);
}

/** The reviewed table: the orders, then each configuration's chronology (configurations with the same orders together). */
export function table(): string {
  const rows = ORDERS.map((o) => `| ${o.step} | ${eventWords(o.does)} | ${o.after.map(eventWords).join("; ")} | ${when(o)} | ${o.rule} |`);
  const groups = new Map<string, { names: string[]; orders: Order[] }>();
  for (const x of configurations()) {
    const key = x.orders.map((o) => o.id).join(",");
    const g = groups.get(key) ?? { names: [], orders: x.orders };
    g.names.push(`${x.pay}; ${x.carriage}; ${x.books}`);
    groups.set(key, g);
  }
  const chains = [...groups.values()].map((g) => [
    ...g.names.map((n) => `- ${n}`), "",
    ...levels(g.orders).map((l, i) => `${i + 1}. ${l.map(eventWords).map((w) => w[0].toUpperCase() + w.slice(1)).join("; ")}`),
  ].join("\n"));
  return [
    "# Workflow table: the order an import runs in",
    "",
    "Generated from `web/src/lib/sila/workflow/flows.ts` by `server/test/workflow.test.ts`; do not edit by hand. Each order",
    "says what never happens before what; every walk of every configuration in `server/test/journeys.test.ts` is checked",
    "against them. Sources: docs/build/TRADE-FLOWS.md.",
    "",
    "## The orders",
    "",
    "| Step | This | Only after | When | Rule |",
    "|---|---|---|---|---|",
    ...rows,
    "",
    "## Each configuration's chronology",
    "",
    "Events on one line follow every line above them that they are ordered after, and may come in either order among",
    "themselves.",
    "",
    chains.join("\n\n"),
    "",
  ].join("\n");
}

const when = (o: Order) => {
  const w = o.when;
  if (!w) return "always";
  const parts = [
    w.payment && (w.payment.length === 4 && !w.payment.includes("ncv") ? "a sale, whatever the payment" : `paid ${listIn(w.payment.map((p) => ({ advance: "in advance", open: "on open account", cad: "by collection", lc: "by credit", ncv: "nothing (no commercial value)" })[p]), "en", { or: true })}`),
    w.collection && `against ${listIn(w.collection.map((x) => (x === "dp" ? "payment" : "acceptance")), "en", { or: true })}`,
    w.mode && `by ${listIn(w.mode.map((m) => (m === "land" ? "road" : m)), "en", { or: true })}`,
    w.bill && `${listIn(w.bill.map((b) => ({ paper: "a paper bill", swb: "a sea waybill", ebl: "an eBL" })[b]), "en", { or: true })}`,
    w.books && (w.books[0] === "buyer" ? "the importer's forwarder books" : "the seller books"),
    w.guarantee && "the goods taken against the bank's shipping guarantee",
    w.drawn === false && "not a further shipment under a credit on another file",
    w.multimodal && "under one multimodal bill from origin",
  ].filter(Boolean);
  return parts.length ? listIn(parts, "en", { and: false }) : "always";
};
