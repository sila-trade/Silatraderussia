import type { Bi } from "../i18n";
import { cmpDate, customsReview, reviewStands } from "./engine";
import type { PageBlock } from "./page";
import { agencyChecks, checkSummary, deskTab } from "./agency";
import { attentionOf, signalsOf } from "./signals";
import type { Org, Shipment, State } from "./types";
import { daysToArrival } from "./arrival";

const b = (en: string, ru?: string): Bi => ({ en, ru });

// The regulators' desks (customs/page.tsx, agency/page.tsx) as data (page.ts): their files in groups, each a card with its
// title and a row per file (its key the file's number). The desks draw them and decide nothing: which group a file is
// in, and in what order, is here.

/** The day in Russia, as a number of days from today: 0 today, 1 tomorrow. */
const rowsOf = (files: Shipment[]): PageBlock["rows"] => files.map((s) => ({ key: s.id, heading: s.goods }));

/** Files by the day they arrive: today, tomorrow, this week, later, not known yet; with those already in first where the
 * desk keeps them (`past`). Within a day, in the order given. */
export function arrivalGroups(files: Shipment[], now: number, past = false): PageBlock[] {
  const at = (x: Shipment) => daysToArrival(x.eta, now);
  return [
    ...(past ? [{ key: "past", title: b("Arrived", "Прибыло"), files: files.filter((s) => at(s) !== undefined && at(s)! < 0) }] : []),
    { key: "today", title: b("Today", "Сегодня"), files: files.filter((s) => at(s) === 0) },
    { key: "tomorrow", title: b("Tomorrow", "Завтра"), files: files.filter((s) => at(s) === 1) },
    { key: "week", title: b("This week", "На этой неделе"), files: files.filter((s) => at(s) !== undefined && at(s)! > 1 && at(s)! <= 7) },
    { key: "later", title: b("Later", "Позже"), files: files.filter((s) => at(s) !== undefined && at(s)! > 7) },
    { key: "unknown", title: b("Arrival date not known yet", "Дата прибытия еще не известна"), files: files.filter((s) => !s.eta) },
  ].filter((d) => d.files.length).map((d) => ({ id: "a group", key: d.key, shown: true, title: d.title, rows: rowsOf(d.files) }));
}

/** Customs' files by what their signals say: to look at closely, worth a check, minor signals, none; each in the order
 * given (by arrival, a file a colleague reviewed after those still to review). */
export function signalGroups(st: State, files: Shipment[], now: number): PageBlock[] {
  const level = (x: Shipment) => attentionOf(signalsOf(st, x, now));
  return [
    { key: "close", title: b("Look closely", "Требует внимания"), files: files.filter((x) => level(x) === "high") },
    { key: "check", title: b("Worth a check", "Стоит проверить"), files: files.filter((x) => level(x) === "medium") },
    { key: "low", title: b("Minor signals", "Незначительные сигналы"), files: files.filter((x) => level(x) === "low") },
    { key: "none", title: b("No signals", "Сигналов нет"), files: files.filter((x) => !["high", "medium", "low"].includes(level(x) ?? "")) },
  ].filter((r) => r.files.length).map((d) => ({ id: "a group", key: d.key, shown: true, title: d.title, rows: rowsOf(d.files) }));
}

/** Customs' pre-arrival desk, as one officer reads it: the files shared with the posts picked, open for customs, in the
 * arrival window; still to review before those a colleague reviewed; and its tabs' lists (customs/page.tsx). Those
 * whose goods are in and not yet released (`arrived`, brief.ts isArrivedForCustoms) are a tab of their own, the latest
 * arrival first (LB-13: a file arrived left every list). */
export function customsDesk(st: State, files: Shipment[], now: number, arrived: Shipment[] = []) {
  const sorted = [...files].sort((a, z) => cmpDate(a.eta, z.eta));
  const level = (x: Shipment) => attentionOf(signalsOf(st, x, now));
  // a file a colleague reviewed stays on the desk with a tick, after those still to review
  const open = [...sorted.filter((x) => !reviewStands(x)), ...sorted.filter((x) => reviewStands(x))];
  const lists = {
    all: open,
    close: open.filter((x) => level(x) === "high"),
    check: open.filter((x) => level(x) === "medium"),
    none: open.filter((x) => level(x) !== "high" && level(x) !== "medium"),
    reviewed: sorted.filter((x) => customsReview(x)),
    arrived: [...arrived].sort((a, z) => cmpDate(z.eta, a.eta)),
  };
  // the tab of the files with minor signals or none, named as the "All" tab heads them: "No signals" where none has a
  // minor one, "Minor signals" where each has one, both names otherwise (manual run M1 F34: the tab read "Minor or no
  // signals 12" over a group headed "No signals 12")
  const minor = lists.none.filter((x) => level(x) === "low").length;
  const noneLabel = minor === 0 ? b("No signals", "Сигналов нет") : minor === lists.none.length ? b("Minor signals", "Незначительные сигналы") : b("Minor or no signals", "Незначительные сигналы или их нет");
  return { lists, noneLabel, toReview: (xs: Shipment[]) => xs.filter((x) => !reviewStands(x)).length,
    // all of them: one card per level, in rank order; a tab by arrival day
    groups: (tab: keyof typeof lists) => (tab === "all" ? signalGroups(st, open, now) : arrivalGroups(lists[tab], now, tab === "arrived")) };
}

/** An agency's desk (agency/page.tsx), as its officer reads it: the files given (the screen picks them by its posts, view
 * and arrival window) by its tabs, to check, planned or checked, decided; a tab's files with document problems first,
 * then the soonest arrival; by arrival day, those already in first, the decided ones in one list. */
export function agencyDesk(st: State, files: Shipment[], o: Org, now: number) {
  const sorted = [...files].sort((a, z) => cmpDate(a.eta, z.eta));
  const fails = (s: Shipment) => checkSummary(agencyChecks(st, s, o)).fail;
  const urgent = (a: Shipment, c: Shipment) => Number(fails(c) > 0) - Number(fails(a) > 0) || cmpDate(a.eta, c.eta);
  const tabOf = (tab: "todo" | "planned" | "finished") => sorted.filter((s) => deskTab(s, o, now) === tab);
  const lists = { todo: tabOf("todo"), planned: tabOf("planned"), finished: tabOf("finished") };
  return { lists, groups: (tab: keyof typeof lists): PageBlock[] => {
    const rows = [...lists[tab]].sort(urgent);
    if (tab !== "finished") return arrivalGroups(rows, now, true);
    return rows.length ? [{ id: "a group", key: "all", shown: true, rows: rowsOf(rows) }] : [];
  } };
}
