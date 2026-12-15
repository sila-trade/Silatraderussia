import { testsRequired } from "./conformity";
import { invoicesCard, otherDocsCard, questionsCard } from "./own-cards";
import { type Bi } from "../i18n";
import { exportCard, originCard, packFactsCard, signalsCard, standsCard, valueCard } from "./customs-card";
import { checklistCard } from "./checklist-card";
import { pageOpens } from "./page-opens";
import { clock } from "./env";
import { checksCard } from "./goods-card";
import { onePage, pageNames, pageThings, type PageBlock } from "./page";
import type { Actor } from "./policy";
import type { Shipment, State } from "./types";

// The file as customs reads it (customs/pack/page.tsx), as data, tab by tab: every card of each tab in its order, each
// shown or not by the rule the page follows, the page drawing each tab's list as it stands. A card whose words are here
// carries them; one whose card still says its own (a list, the goods' figures) is here by its place, its words to follow.
// Each tab is said once (page.ts onePage), the review under where the file stands.

export type CustomsTab = "review" | "documents" | "goods" | "checks" | "tests" | "questions" | "history";
const b = (en: string, ru?: string): Bi => ({ en, ru });

export function customsFilePage(st: State, s: Shipment, a: Actor, now = clock()): Record<CustomsTab, PageBlock[]> {
  // (a card the model carries, as the screen draws it; the walks read it with the page)
  const card = (id: string, shown = true, model?: unknown): PageBlock => ({ id, shown, ...(model !== undefined ? { card: model } : {}) });
  const c = standsCard(st, s, a), sig = signalsCard(st, s);
  const review: PageBlock[] = [
    // (where the file stands for customs and the one thing to do: the review leads it)
    { id: "where it stands", shown: true, title: c.title, line: c.sub, act: c.canReview || c.canUndo || undefined,
      text: [c.preparing, c.after].filter((t): t is Bi => !!t),
      rows: [...c.rows.map((r) => ({ heading: r.label, line: r.value })), ...c.past.map((x) => ({ heading: x, sentence: true as const }))] },
    { id: "the signals", shown: true, title: b("Signals", "Сигналы"), text: sig.none ? [sig.none] : undefined, card: sig,
      rows: sig.rows.map((x) => ({ heading: x.text, sentence: true as const, more: [x.more].filter((t): t is Bi => !!t) })) },
    card("the agencies"),
    card("the key facts", true, packFactsCard(st, s, now)),
    // (customs' row for the file on its desk, read with the page: page-opens.ts)
    ...pageOpens(st, s, a.org, a),
  ];
  const names = pageNames(st, s), things = pageThings(s), once = (xs: PageBlock[]) => onePage(xs, names, things);
  return {
    review: once(review),
    documents: once([card("the checklist", true, checklistCard(st, s, a.org, now, false)), (() => { const m = otherDocsCard(st, s, a.org, "customs"); return card("other documents", !!m, m); })()]),
    goods: once([card("the value", true, valueCard(st, s, "customs")), (() => { const m = invoicesCard(st, s); return card("the invoice against the proforma", !!m, m); })(), card("the origin", true, originCard(st, s)), card("the export", true, exportCard(st, s, "customs"))]),
    checks: once([card("the checks", true, s.checks.length ? checksCard(s, "customs") : undefined)]),
    // (the tests and inspections the bodies at the border still make on the goods, as a note: conformity.ts)
    tests: once([(() => { const m = testsRequired(st, s); return card("the tests", m.length > 0, m); })()]),
    questions: once([card("the questions", true, questionsCard(st, s, a.org, "customs"))]),
    history: once([card("the timeline"), card("on the chain"), card("the access log")]),
  };
}
