import { msg, renderBi } from "./msg";
import { type Bi, lowerFirst, listIn, ruOf } from "../i18n";
import { homeDay, relDays } from "../format";
import { heldBack } from "./bank";
import { itemsNamed } from "./catalog";
import { cmpDate, dueOf, fileParties, hasArrived, isActionable, isOverdue, shippedBy } from "./engine";
import { planFor, type Words } from "./plan";
import { type Actor, canAcceptOrder, openFor } from "./policy";
import type { ChecklistItem, Me, Shipment, State } from "./types";
import { billIssuedOnce, draftBill } from "./bills";
import { departurePassed } from "./arrival";

// A file's lines on a desk's lists (overview.tsx Arriving, DueSoon), as one reader sees them: where the goods are, and
// the documents still owed on it with a due date, by who owes them. The lists lay them out and decide nothing; the walks
// read the same with the page that draws it (page.ts), so the same scenario reads the same, for every company (the owner, 5 November).

const b = (en: string, ar: string, ru?: string): Bi => ({ en, ar, ru });

/** A file with no sailing date yet whose bill the carrier is drafting on a vessel it named: booked, on that vessel (the
 * draft carries the carrier's booking; the sailing date comes with the bill as issued). */
export function bookedOn(s: Shipment): Bi | undefined {
  const f = draftBill(s), v = f && !billIssuedOnce(s) ? f.vessel.trim() : "";
  return v ? renderBi(msg("deskCard.bookedOn.1", { v: { code: `${v}` } })) : undefined;
}

/** Where the goods are: the journey step a file is at, in a word or two. `now`: the moment it is read. */
export function whereNow(s: Shipment, now: number): Bi {
  // (in, whether this party sees the document or not: the journey bar reads it the same way, engine.ts shippedBy)
  const shipped = shippedBy(s, now);
  if (hasArrived(s, now)) return b("Arrived", "وصلت", "Прибыли");
  if (shipped) return s.mode === "sea" ? b("At sea", "في البحر", "В море") : s.mode === "air" ? b("In the air", "في الجو", "В воздухе") : b("On the road", "على الطريق", "В пути");
  if (!s.etd) return bookedOn(s) ?? b("Not booked yet", "لم تُحجز بعد", "Еще не забронировано");
  return departurePassed(s.etd, now) ? b("Due to have shipped", "كان يُفترض أن تُشحن", "Должно было быть отгружено") : renderBi(msg("deskCard.whereNow.1", { etd: { date: s.etd } }));
}

/** The documents still owed on a file with a due date, one line per party that owes them, soonest first: who, which,
 * and when (overdue, or how soon). `own`: only what the reader owes (a shipping line or agent). */
export function dueOn(st: State, s: Shipment, org: string, a: Actor, now: number, own = false) {
  // (a supplier owes nothing on an order it hasn't accepted yet: the order comes first)
  if (s.exporter === org && canAcceptOrder(s, a)) return [];
  const items = s.checklist.filter((i) => (!own || i.owner === org) && isActionable(i, s, now) && !heldBack(st, s, i) && !!dueOf(i)).sort((x, y) => cmpDate(dueOf(x), dueOf(y)));
  const groups: { owner: string; items: ChecklistItem[] }[] = [];
  for (const i of items) { const g = groups.find((x) => x.owner === i.owner); if (g) g.items.push(i); else groups.push({ owner: i.owner, items: [i] }); }
  return groups.map((g) => {
    // (several by their short names, one kind once: "Invoices, packing lists"; one by its own)
    const named = g.items.length > 1 ? itemsNamed(s, g.items, "short") : [g.items[0].label];
    const late = g.items.some((i) => isOverdue(i, now));
    return {
      data: { owner: g.owner, items: g.items, at: dueOf(g.items[0]) },
      who: g.owner === org ? b("You", "أنتم", "Вы") : st.orgs[g.owner]?.short ?? b("", ""),
      names: b(listIn(named.map((x, n) => (n > 0 ? lowerFirst(x.en) : x.en)), "en", { and: false }), listIn(named.map((x) => x.ar), "ar", { and: false }), listIn(named.map((x, n) => (n > 0 ? lowerFirst(ruOf(x)) : ruOf(x))), "ru", { and: false })),
      late, when: late ? b("overdue", "متأخر", "просрочено") : b(relDays(dueOf(g.items[0]), "en", now), relDays(dueOf(g.items[0]), "ar", now), relDays(dueOf(g.items[0]), "ru", now)),
    };
  });
}

/** Every file's documents due, a line per file and party that owes them, the soonest due first; among the same day, the
 * goods that arrive first (W6: fifteen files all due today, in no order). */
export const dueAcross = (st: State, files: Shipment[], org: string, a: Actor, now: number, own = false) =>
  files.flatMap((s) => dueOn(st, s, org, a, now, own).map((g) => ({ s, ...g })))
    .sort((x, y) => cmpDate(x.data.at ? homeDay(x.data.at) : undefined, y.data.at ? homeDay(y.data.at) : undefined) || cmpDate(x.s.eta, y.s.eta));

// The home screens' lists (components/sila/overview.tsx, the menu's count): the files an organisation is on, and the
// ones whose next step is this person's.
/** The files this organisation is on that aren't done: until they are cancelled or their goods released (engine.ts isDone). */
// (a company off the importer's side keeps a file too until the goods are released, in case more is asked of it: the
// owner, 1 November; it reads its own part on it, never the clearance: bits.tsx PartBadge)
// (the bank's shipping guarantee still out keeps it, released or not: policy.ts openFor)
export const liveFiles = (me: Pick<Me, "st" | "org">) => me.st.shipments.filter((s) => fileParties(s).includes(me.org.id) && openFor(me.st, s, me.org.id));

/**
 * What needs this person now, across every file: the next step of each file where it is theirs to take, one line
 * each, with the button. Everything else stays out of the way.
 */
/** The files whose next step is this person's to take: the same list the overview shows and the menu counts. */
export const needsYou = (me: Me, files: Shipment[], now: number, w: Words) =>
  files.map((s) => ({ s, p: planFor(s, me, now, w) })).filter(({ p }) => yours(p)).sort((a, b) => cmpDate(a.s.eta, b.s.eta));
/** a next step that is this person's to take: listed under "Needs you" */
export const yours = (p: ReturnType<typeof planFor>) => p.tone === "do" || (p.tone === "fix" && p.primary?.kind === "submit");
/** A file's line of what to do on a desk that lists files by client (titles.tsx BankDesk): its step on the file when it is
 * this person's to take, the same the file leads with and the menu counts; else nothing (run F, 10 November: the bank's
 * desk worded its own, "Record your next step on the documents presented", while its file read "Release the documents"). */
export const deskStep = (s: Shipment, me: Me, now: number, w: Words): string | undefined => { const p = planFor(s, me, now, w); return yours(p) ? p.title : undefined; };
