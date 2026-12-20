import { testsRequired } from "./conformity";
import type { Bi } from "../i18n";
import { clock } from "./env";
import { guideStepList } from "./file-page";
import { customsCardWords, originalsBackWords } from "./file-words";
import { factsCard } from "./facts-card";
import { advanceCard, creditRequestCard, declarationCard, endingCard, otherDocsCard, ownFinancingCard, questionsCard } from "./own-cards";
import { importerBanksCard, bankSetsCard } from "./bank-card";
import { checklistCard } from "./checklist-card";
import { checksCard, dutyCard } from "./goods-card";
import { tariffReady } from "./tariff";
import { partiesCard } from "./parties-card";
import { onePage, pageNames, pageThings, type PageBlock } from "./page";
import { pageOpens } from "./page-opens";
import { canReturnOriginals, canShare, type Actor } from "./policy";
import type { Shipment, State } from "./types";
import { govShare, importerSide, seesGovSide } from "./view";
import { customsQuestions, sharedWithCustoms, withinUnion } from "./engine";
import { isCancelled } from "./stage";
import { wentAheadBlock } from "./went-ahead";
import { readOtherwiseBlock } from "./form-reading";

// The file's own page (file-view.tsx FileView), the importer's and its broker's, as data, tab by tab: every card of each
// tab in its order, each shown or not by the rule the page follows, the page drawing each tab's list as it stands and the
// walks reading the same. A card whose words are here carries them; one whose card still says its own (a list, a form)
// is here by its place and whether it shows, its words to follow. Each tab is said once (page.ts onePage), the overview
// under the step that leads it.

export type OwnTab = "overview" | "documents" | "customs" | "tests";

/** Where each block carrying an act is on the importer's or its broker's own file: the element id its screen gives it,
 * what a step's link names to take it there; each tab is one too ("#documents"). The walks hold every such link to a
 * block the file shows (D593). */
export const OWN_ANCHORS: Record<string, string> = {
  "the originals back": "originals-back", "the financing": "financing", "its bank": "bank",
};

export function ownFilePage(st: State, s: Shipment, org: string, a: Actor, lead?: { title: Bi; body: Bi; links?: string[]; pays?: boolean }, now = clock(), ws?: string): Record<OwnTab, PageBlock[]> {
  const card = (id: string, shown: boolean, model?: unknown): PageBlock => ({ id, shown, ...(model !== undefined ? { card: model } : {}) });
  // (the cards the screen draws, each as its model gives it: the screen draws these, the walks read them with the page)
  const side = ws === "broker" || org === s.broker ? "broker" : "trade", mayShare = canShare(st, a, s);
  const back = canReturnOriginals(st, a, s) ? originalsBackWords(st, s) : undefined;
  // (the broker running the file for a client not on Sila stands for the importer: the owner, 18 December)
  const importer = org === importerSide(st, s);
  const overview: PageBlock[] = [
    { id: "the step leading the page", shown: !!lead, title: lead?.title, line: lead?.body },
    // (paid in advance: the importer's "I have paid", where the step leading the page isn't already the payment)
    (() => { const m = importer ? advanceCard(st, s, a, !!lead?.pays) : undefined; return card("the advance payment", !!m, m); })(),
    // (the financing while it carries an act of the importer's, which the step above names "here"; its record otherwise
    // stays on the Documents tab)
    (() => { const m = importer ? ownFinancingCard(st, s, a) : undefined; return card("the financing", !!m?.acts, m); })(),
    // (a cancelled file has no steps to come: its lead says it was cancelled, by whom and why; manual run M8 F111)
    { id: "how this import goes", shown: !isCancelled(s), steps: isCancelled(s) ? undefined : guideStepList(st, s, org, a, now, lead) },
    card("the file's facts", true, factsCard(st, s, org, a)),
    // (what the page shows outside its cards, the dialogs and sheets it opens with them: page-opens.ts)
    ...pageOpens(st, s, org, a),
  ];
  const documents: PageBlock[] = [
    { id: "the originals back", shown: !!back, title: back?.title, line: back?.body, act: true },
    card("the checklist", true, checklistCard(st, s, org, now)),
    card("the checks", s.checks.length > 0, s.checks.length ? checksCard(s, side) : undefined),
    // (what was still open as someone on the file took a step: went-ahead.ts)
    wentAheadBlock(st, s),
    // (a document whose file reads otherwise than its sender stated: what customs sees as a signal, the broker sees here)
    ...(side === "broker" ? [readOtherwiseBlock(st, s)] : []),
    card("who is on the file", true, partiesCard(st, s, org, a, side, now)),
    (() => { const m = otherDocsCard(st, s, org, ws); return card("other documents", !!m, m); })(),
    card("its bank", true, importerBanksCard(st, s, org, a)),
    (() => { const m = importer ? ownFinancingCard(st, s, a) : undefined; return card("the financing", !!m && !m.acts, m); })(),
    (() => { const m = importer ? creditRequestCard(st, s, org) : undefined; return card("the credit it asks for", !!m, m); })(),
    card("the sets for the bank", true, bankSetsCard(st, s, org, a)),
  ];
  // (customs' and the agencies' side is the importer's, its broker's and theirs; goods of the Union go to no customs: no
  // side at all, their taxes are the steps' "indirect taxes", live showcase 6 December)
  const gov = seesGovSide(st, s, org) && !withinUnion(s);
  const customs: PageBlock[] = gov ? [
    // (a code only the whole tariff holds isn't "not a line" while it loads: the page is built again once it has, file-view.tsx)
    card("goods and duty", true, dutyCard(st, s, org, side, tariffReady())),
    card("the declaration", true, declarationCard(st, s)),
    card("customs", true, customsCardWords(st, s, { canShare: mayShare, share: mayShare && !sharedWithCustoms(s) ? govShare(st, s, org) : undefined, now })),
    card("the agencies", true),
    (() => { const m = endingCard(st, s, now); return card("how the file ends", !!m, m); })(),
    // (its card keeps its own id, drawn on customs', the agencies' and the broker's pages too: questions.tsx; only once a
    // question is asked, never an empty card: manual run RA-39)
    { ...card("customs' questions", customsQuestions(s).length > 0, questionsCard(st, s, org, ws)), places: ["questions"] },
  ] : [];
  // (the tests and inspections the bodies at the border still make on the goods, as a note, on the same side: conformity.ts)
  const tests: PageBlock[] = gov ? [(() => { const m = testsRequired(st, s); return card("the tests", m.length > 0, m); })()] : [];
  const names = pageNames(st, s), things = pageThings(s);
  const at = (bs: PageBlock[]) => onePage(bs.map((b) => (OWN_ANCHORS[b.id] ? { ...b, anchor: OWN_ANCHORS[b.id] } : b)), names, things);
  return { overview: at(overview), documents: at(documents), customs: at(customs), tests: at(tests) };
}
