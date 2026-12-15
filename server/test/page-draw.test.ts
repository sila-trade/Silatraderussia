import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { onePage, type PageBlock } from "@core/page";
import { seatsPage } from "@core/seats-page";

// The party's page is drawn from its model (the owner's plan, 11 November): the screen draws the model's blocks in their
// order, and the builder says the page once. Two things hold that up: every block the model has, the screen has a card
// for, and the screen draws no card the model doesn't have (else that card's words are on no list the walks read and
// no rule says once); and the builder's one rule, what the page said above, a block leaves out.

const web = (p: string) => readFileSync(fileURLToPath(new URL(`../../web/src/${p}`, import.meta.url)), "utf8");
const b = (en: string) => ({ en });
/** The id a block function lays out: written in the page's own model, or in the module it imports it from
 *  (went-ahead.ts wentAheadBlock, which two pages share). */
function blockIdOf(model: string, fn: string): string | undefined {
  const from = new RegExp(`import \\{[^}]*\\b${fn}\\b[^}]*\\} from "\\./([\\w-]+)"`).exec(model)?.[1];
  const text = model.includes(`function ${fn}(`) ? model : from ? web(`lib/sila/${from}.ts`) : "";
  const at = text.indexOf(`function ${fn}(`);
  return at < 0 ? undefined : /id: "([^"]+)"/.exec(text.slice(at))?.[1];
}

describe("the party's page is drawn from its model", () => {
  const model = web("lib/sila/file-page.ts"), screen = web("components/sila/party-screen.tsx");
  const fn = model.slice(model.indexOf("export function partyFilePage("), model.indexOf("function billBlock("));
  // the block ids the model lays out: written in the list, made by a card() placeholder, or by a block function
  const ids = new Set([...fn.matchAll(/(?:\{ id: |card\(|only\()"([^"]+)"/g)].map((m) => m[1]));
  for (const m of fn.matchAll(/\b([a-z][A-Za-z]*Blocks?)\(/g)) {
    const id = blockIdOf(model, m[1]);
    if (id) ids.add(id);
  }
  // the blocks the screen draws: its cases, and the ones above the file's own card
  const drawn = new Set([...screen.matchAll(/case "([^"]+)":/g)].map((m) => m[1]));
  const top = new Set([...(/const TOP = new Set\(\[([^\]]+)\]/.exec(screen)?.[1] ?? "").matchAll(/"([^"]+)"/g)].map((m) => m[1]));
  // (the importer's and its broker's own file is drawn by file-view.tsx, not this page)
  const own = new Set(["how this import goes"]);

  it("every block of the model has its card", () => {
    expect(ids.size).toBeGreaterThan(30);
    expect([...ids].filter((id) => !own.has(id) && !drawn.has(id) && !top.has(id))).toEqual([]);
  });
  it("the screen draws no card the model doesn't lay out", () => {
    expect([...drawn, ...top].filter((id) => !ids.has(id))).toEqual([]);
  });
  it("a card the model carries is the card the screen draws", () => {
    // (card("…", shown, () => theCard): the walks read these with the page; the screen draws each from the block)
    const carried = [...fn.matchAll(/(?:card|only)\("([^"]+)",[^\n]*\(\) =>/g)].map((m) => m[1]);
    expect(carried.length).toBeGreaterThanOrEqual(5);
    for (const id of carried) expect(new RegExp(`case "${id}": return <[A-Za-z]+ [^\\n]*card=\\{b\\.card\\}`).test(screen), id).toBe(true);
  });
  it("every card of the page carries its model", () => {
    // (a card with no model says words no walk reads)
    const bare = fn.split("\n").filter((l) => /\b(?:card|only)\("/.test(l) && !/\(\) =>/.test(l) && !/const (?:card|only) =/.test(l));
    expect(bare).toEqual([]);
  });
  it("a card a block builder carries is the card its component draws", () => {
    // (a block built with its card, `{ id: "…", …, card: m }`: the component it is drawn by reads block.card first)
    const carried = [...model.matchAll(/\{ id: "([^"]+)",[^\n]*\bcard: [a-z]/g)].map((m) => m[1]).filter((id) => fn.includes(`"${id}"`) || model.includes(`id: "${id}"`));
    expect(carried.length).toBeGreaterThanOrEqual(6);
    const sources = ["bank-acts", "bank-present", "party-screen"].map((f) => web(`components/sila/${f}.tsx`)).join("\n");
    for (const id of carried) {
      const comp = new RegExp(`case "${id}": return [^\\n]*?<([A-Z][A-Za-z]+) [^\\n]*block=\\{b\\}`).exec(screen)?.[1];
      expect(comp, id).toBeTruthy();
      const body = sources.slice(sources.indexOf(`function ${comp}(`), sources.indexOf(`function ${comp}(`) + 1500);
      expect(body, `${id}: ${comp}`).toMatch(/block\?\.card/);
    }
  });
  it("the screen places no card of its own outside the block list", () => {
    // (between the file's own card and the dialogs, the page is the block list, nothing else)
    const body = screen.slice(screen.indexOf("{/* the page as its model lays it out"), screen.indexOf("<SubmitModal"));
    expect(body.match(/<[A-Z][A-Za-z]+/g)).toEqual(["<Fragment", "<AddDocument"]);
  });
});

describe("the importer's and its broker's file is drawn from its model", () => {
  const model = web("lib/sila/own-page.ts"), screen = web("components/sila/file-view.tsx");
  const ids = new Set([...model.matchAll(/(?:\{ id: |card\()"([^"]+)"/g)].map((m) => m[1]));
  // (and the blocks a function it imports lays out: went-ahead.ts wentAheadBlock)
  for (const m of model.matchAll(/\b([a-z][A-Za-z]*Block)\(st/g)) { const id = blockIdOf(model, m[1]); if (id) ids.add(id); }
  const fn = screen.slice(screen.indexOf("const draw = (b: PageBlock)"), screen.indexOf("const drawn = (b: PageBlock)"));
  const drawn = new Set([...fn.matchAll(/case "([^"]+)":/g)].map((m) => m[1]));
  it("every card of each tab has its card on the screen, and the screen draws none the model doesn't lay out", () => {
    expect(ids.size).toBeGreaterThan(15);
    expect([...ids].filter((id) => !drawn.has(id))).toEqual([]);
    expect([...drawn].filter((id) => !ids.has(id))).toEqual([]);
  });
  it("each tab is its block list, nothing else", () => {
    const tabs = screen.slice(screen.indexOf("{/* each tab as its model lays it out"), screen.indexOf("<HistoryModal"));
    expect(tabs.match(/<[A-Z][A-Za-z]+/g) ?? []).toEqual([]);
  });
  it("a card the model carries is the card the screen draws", () => {
    // (the model's cards, card("…", shown, theCard): the walks read these with the page, in place of a list of the
    // screen's words; the screen draws each from the block, so what it shows is what was read)
    const carried = [...model.matchAll(/card\("([^"]+)", [^,()]+(?:\([^()]*\))?[^,()]*, ([^)]|\([^)]*\))+\)/g)].map((m) => m[1]);
    expect(carried.length).toBeGreaterThanOrEqual(15);
    for (const id of carried) expect(new RegExp(`case "${id.replace(/'/g, "'")}": return <[A-Za-z]+ [^\\n]*card=\\{b\\.card(?: as [A-Za-z]+)?\\}`).test(fn), id).toBe(true);
  });
  it("every card of the page carries its model", () => {
    // (a card with no model says words no walk reads; the agencies are not on Sila in the MVP)
    const bare = [...model.matchAll(/card\("([^"]+)", [^,()]+\)/g)].map((m) => m[1]);
    expect(bare).toEqual(["the agencies"]);
  });
});

describe("the file as customs reads it is drawn from its model", () => {
  const model = web("lib/sila/customs-page.ts"), screen = web("app/customs/pack/page.tsx");
  const ids = new Set([...model.matchAll(/(?:\{ id: |card\()"([^"]+)"/g)].map((m) => m[1]));
  const fn = screen.slice(screen.indexOf("const draw = (b: PageBlock)"), screen.indexOf("const drawn = (b: PageBlock)"));
  const drawn = new Set([...fn.matchAll(/case "([^"]+)":/g)].map((m) => m[1]));
  it("every card of each tab has its card on the screen, and the screen draws none the model doesn't lay out", () => {
    expect(ids.size).toBeGreaterThan(12);
    expect([...ids].filter((id) => !drawn.has(id))).toEqual([]);
    expect([...drawn].filter((id) => !ids.has(id))).toEqual([]);
  });
  it("each tab is its block list, nothing else", () => {
    const tabs = screen.slice(screen.indexOf("{/* each tab as its model lays it out"), screen.indexOf("<DocModal"));
    expect(tabs.match(/<[A-Z][A-Za-z]+/g) ?? []).toEqual([]);
  });
  it("a card the model carries is the card the screen draws", () => {
    // (card("…", shown, theCard): the walks read these with the page; the screen draws each from the block)
    const carried = [...model.matchAll(/card\("([^"]+)", [^,()]+, [^)]/g)].map((m) => m[1]);
    expect(carried.length).toBeGreaterThanOrEqual(9);
    for (const id of carried) expect(new RegExp(`case "${id}": return <[A-Za-z]+ [^\\n]*card=\\{b\\.card(?: as [A-Za-z]+)?\\}`).test(fn), id).toBe(true);
  });
  it("every card of the file carries its model", () => {
    // (a card with no model says words no walk reads; the agencies are not on Sila in the MVP, and the history tab is
    // the file's log, its entries the ledger's)
    const bare = [...model.matchAll(/card\("([^"]+)"(?:, true)?\)/g)].map((m) => m[1]);
    expect(bare).toEqual(["the agencies", "the timeline", "on the chain", "the access log"]);
  });
});

describe("the declaration sheet draws the card its model carries", () => {
  const model = web("lib/sila/declaration-page.ts"), screen = web("app/broker/declaration/page.tsx");
  it("the sheet's steps carry the declaration's card, and the sheet draws that card", () => {
    // (the walks read the card where the model has it, in place of a list of the screen's words)
    expect(model).toMatch(/id: "the declaration's steps",[^\n]*card: c \}/);
    expect(screen).toMatch(/sheet\.find\(\(x\) => x\.id === "the declaration's steps"\)\?\.card/);
  });
});

describe("a document set's page is drawn from its model", () => {
  const all = web("lib/sila/set-page.ts"), screen = web("components/sila/bank-set.tsx");
  const model = all.slice(all.indexOf("export function bankSetPage("), all.indexOf("export function setMakerPage("));
  const ids = new Set([...model.matchAll(/\{ id: "([^"]+)"/g)].map((m) => m[1]));
  const print = screen.slice(screen.indexOf("export function BankSetPrint("));
  const fn = print.slice(print.indexOf("const draw = (b: PageBlock)"), print.indexOf("return <>{page.filter("));
  const drawn = new Set([...fn.matchAll(/case "([^"]+)":/g)].map((m) => m[1]));
  it("every block has its card on the screen, and the screen draws none the model doesn't lay out", () => {
    expect(ids.size).toBe(4);
    expect([...ids].filter((id) => !drawn.has(id))).toEqual([]);
    expect([...drawn].filter((id) => !ids.has(id))).toEqual([]);
  });
  it("the page is its block list, nothing else", () => {
    const body = screen.slice(screen.indexOf("return <>{page.filter("), screen.indexOf("/** The set for a page: a new one to make"));
    expect(body.match(/<[A-Z][A-Za-z]+/g)).toEqual(["<Fragment"]);
  });
  it("making a set: every block drawn, none of the screen's own", () => {
    const maker = all.slice(all.indexOf("export function setMakerPage("));
    const makerIds = new Set([...maker.matchAll(/\{ id: "([^"]+)"/g)].map((m) => m[1]));
    const form = screen.slice(screen.indexOf("export function BankSetMaker("), screen.indexOf("/** One printed page"));
    const cases = new Set([...form.matchAll(/case "([^"]+)":/g)].map((m) => m[1]));
    expect(makerIds.size).toBe(3);
    expect([...makerIds].filter((id) => !cases.has(id))).toEqual([]);
    expect([...cases].filter((id) => !makerIds.has(id))).toEqual([]);
    // (its words are the model's: the documents' names and lines, the credit's terms, the note)
    expect(form).not.toMatch(/notToPick\(|calledForBy\(|docAs\(|"Usually listed"/);
  });
  it("the bank's card on the set lists the model's rows, nothing of its own", () => {
    const card = web("components/sila/bank-acts.tsx"), fn = card.slice(card.indexOf("export function SetAtBank("), card.indexOf("export function SendOriginalsForm("));
    // (its words come from the block; the forms it carries are the acts the rules core allows the reader)
    expect(fn).not.toMatch(/setAtBankWords|\.words\b|w\.[a-z]+/);
  });
});

describe("the set as printed draws the card its model carries", () => {
  const model = web("lib/sila/set-page.ts"), screen = web("components/sila/bank-set.tsx");
  it("the printed set's block carries the set's card, and the screen reads what each document was replaced by from it", () => {
    // (the walks read the card where the model has it, in place of a list of the screen's words)
    expect(model).toMatch(/id: "the set as printed", shown: true, card: page \}/);
    expect(screen).toMatch(/page\.find\(\(b\) => b\.id === "the set as printed"\)\?\.card/);
    expect(screen).not.toMatch(/say\(replacedSince\(newer/);
  });
});

describe("the agency's file is drawn from its model", () => {
  const model = web("lib/sila/agency-page.ts"), screen = web("app/agency/file/page.tsx");
  const ids = new Set([...model.matchAll(/\{ id: "([^"]+)"/g)].map((m) => m[1]));
  const fn = screen.slice(screen.indexOf("const draw = (b: PageBlock)"), screen.indexOf("const drawn = (bs: PageBlock[]"));
  const drawn = new Set([...fn.matchAll(/case "([^"]+)":/g)].map((m) => m[1]));
  it("every block of each tab has its card on the screen, and the screen draws none the model doesn't lay out", () => {
    expect(ids.size).toBe(10);
    expect([...ids].filter((id) => !drawn.has(id))).toEqual([]);
    expect([...drawn].filter((id) => !ids.has(id))).toEqual([]);
  });
  it("each tab is its block list, nothing else", () => {
    const tabs = screen.slice(screen.indexOf("{/* each tab as its model lays it out"), screen.indexOf("<DocModal"));
    expect(tabs.match(/<[A-Z][A-Za-z]+/g) ?? []).toEqual([]);
  });
  it("the agency's steps say only what the model says", () => {
    const card = web("components/sila/agency.tsx"), fn = card.slice(card.indexOf("export function AgencySteps("), card.indexOf("function PlanForm("));
    // (the words a step says are the model's; the buttons and forms it carries are the screen's)
    expect(fn).not.toMatch(/Words\(|outcomeName\(|pathName\(/);
  });
});

describe("a company's desk is drawn from its model", () => {
  const model = web("lib/sila/desk-page.ts"), screen = web("app/trade/page.tsx"), broker = web("app/broker/page.tsx");
  const ids = new Set([...model.matchAll(/\{ id: "([^"]+)"/g)].map((m) => m[1]));
  const fn = screen.slice(screen.indexOf("const draw = (b: PageBlock)"), screen.indexOf("const SIDE"));
  const drawn = new Set([...fn.matchAll(/case "([^"]+)":/g)].map((m) => m[1]));
  // (a broker's clients are its own desk's cards, broker/page.tsx ClientCards)
  const brokers = new Set(["clients"]);
  it("every card of the desk is drawn, and the desk draws none the model doesn't lay out", () => {
    expect(ids.size).toBe(8);
    expect([...ids].filter((id) => !drawn.has(id) && !brokers.has(id))).toEqual([]);
    expect([...drawn].filter((id) => !ids.has(id))).toEqual([]);
  });
  it("the desk is its block list, nothing else", () => {
    const body = screen.slice(screen.indexOf("{/* the desk as its model lays it out */}"), screen.lastIndexOf("</>"));
    expect(body.match(/<[A-Z][A-Za-z]+/g) ?? []).toEqual([]);
  });
  it("the broker's desk lists what the model lists", () => {
    expect(broker).toMatch(/deskPage\(me, now\)/);
    expect(broker).not.toMatch(/requestsOf|shipmentsAskedOf|appointmentAskWords|clearAskWords/);
  });
  it("the desk's cards say only what the model says", () => {
    const cards = web("components/sila/overview.tsx");
    expect(cards).not.toMatch(/Words\(|whereNow\(|dueAcross\(|needsYou\(me/);
  });
});

describe("customs' and the agencies' desks take their groups from the model", () => {
  it("neither desk ranks or groups its files itself (desk-groups.ts)", () => {
    for (const p of ["app/customs/page.tsx", "app/agency/page.tsx"]) {
      const screen = web(p);
      expect(screen, p).not.toMatch(/signalsOf\(|attentionOf\(|"Tomorrow"|"Look closely", "يستحق التدقيق"\), files/);
    }
  });
});

describe("the bill's page for its issuer is drawn from its model", () => {
  const model = web("lib/sila/bl-page.ts"), screen = web("components/sila/bl-screen.tsx");
  const ids = new Set([...model.matchAll(/\{ id: "([^"]+)"/g)].map((m) => m[1]));
  const editor = screen.slice(screen.indexOf("function Editor("));
  const fn = editor.slice(editor.indexOf("const draw = (b: PageBlock)"), editor.indexOf("const drawn = ("));
  const drawn = new Set([...fn.matchAll(/case "([^"]+)":/g)].map((m) => m[1]));
  it("every block drawn, none of the screen's own", () => {
    expect(ids.size).toBe(5);
    expect([...ids].filter((id) => !drawn.has(id))).toEqual([]);
    expect([...drawn].filter((id) => !ids.has(id))).toEqual([]);
  });
  it("the page is its block list, nothing else", () => {
    const body = editor.slice(editor.indexOf("{/* the page as its model lays it out */}"), editor.indexOf("<SignDrawer"));
    expect(body.match(/<[A-Z][A-Za-z]+/g) ?? []).toEqual([]);
  });
});

describe("the brokerage's requests are drawn from their model", () => {
  const all = web("lib/sila/requests-card.ts"), screen = web("app/broker/requests/page.tsx");
  const model = all.slice(all.indexOf("export function requestsPage("));
  const ids = new Set([...model.matchAll(/\{ id: "([^"]+)"/g)].map((m) => m[1]));
  const fn = screen.slice(screen.indexOf("const draw = (b: PageBlock)"), screen.indexOf("const accept = async"));
  const drawn = new Set([...fn.matchAll(/case "([^"]+)":/g)].map((m) => m[1]));
  it("every block drawn, none of the screen's own", () => {
    expect(ids.size).toBe(4);
    expect([...ids].filter((id) => !drawn.has(id))).toEqual([]);
    expect([...drawn].filter((id) => !ids.has(id))).toEqual([]);
    expect(screen).not.toMatch(/requestsCard\(/);
  });
});

describe("the builder says the page once (page.ts onePage)", () => {
  const lead: PageBlock = { id: "lead", shown: true, title: b("Goods consigned to you"), line: b("The transport document names you as consignee. You release the goods to the buyer once it has paid.") };
  it("a heading the page said above goes; so does a sentence it said", () => {
    const [, card] = onePage([lead, { id: "goods", shown: true, title: b("Goods consigned to you"), text: [b("The transport document names you as consignee.")], line: b("They go to the buyer with the documents, usually once it has paid the collection.") }], [], []);
    expect(card.title).toBeUndefined();
    expect(card.text).toBeUndefined();
    expect(card.shown).toBe(true);
  });
  it("a block left with nothing to say and no form is not shown; one with its form stays", () => {
    const step: PageBlock = { id: "lead", shown: true, title: b("Send the originals to Gorizont"), line: b("The original health certificate travels with the truck. Record it here once it is on board.") };
    const said = { id: "said", shown: true, line: b("The original health certificate travels with the truck.") };
    const [, gone, kept] = onePage([step, { ...said, id: "gone" }, { ...said, id: "kept", act: true as const }], [], []);
    expect(gone.shown).toBe(false);
    expect(kept.shown).toBe(true);
    expect(kept.line).toBeUndefined();
  });
  it("a block with no words in the model yet keeps what it is given, and rows keep their own facts", () => {
    const [, card, list] = onePage([lead, { id: "card", shown: true }, { id: "list", shown: true, rows: [{ heading: b("Commercial invoice"), line: b("The transport document names you as consignee.") }] }], [], []);
    expect(card.shown).toBe(true);
    expect(list.rows?.[0].line?.en).toBe("The transport document names you as consignee.");
  });
  it("what is said first keeps it, whichever block it is", () => {
    const one = { id: "one", shown: true, line: b("Send the originals to Gorizont by courier with the tracking number.") };
    const [, a, z] = onePage([lead, one, { ...one, id: "two" }], [], []);
    expect(a.line).toBeDefined();
    expect(z.shown).toBe(false);
  });
});

describe("a list of shipment files draws from its model", () => {
  const screen = web("components/sila/table.tsx");
  it("which files are open, which archived, and the tabs by stage are the model's", () => {
    // (list-page.ts fileList: the list lays it out and searches it, and decides nothing)
    expect(screen).toMatch(/fileList\(st, rows, me\)/);
    expect(screen).not.toMatch(/\b(?:ARCHIVED|STAGES|guaranteeKeeps|onImporterSide)\b/);
    // (and each row's badge, its stage or the reader's own part as its step has it: list-page.ts fileRow, fileBadge)
    expect(screen).toMatch(/list\.row\(s\)\.badge/);
    expect(screen).not.toMatch(/\b(?:partDone|StageBadge|PartBadge|stageName)\b/);
  });
});

describe("the lists of questions draw from their models", () => {
  it("the broker's and customs' question lists take their rows, states and tabs from list-page.ts", () => {
    const broker = web("app/broker/questions/page.tsx"), customs = web("app/customs/questions/page.tsx");
    expect(broker).toMatch(/brokerQuestions\(st, me\.org\.id\)/);
    expect(customs).toMatch(/customsQuestions\(/);
    // (what a row says of where it stands is the model's: no state, owner or due date worked out on the screen)
    for (const screen of [broker, customs]) expect(screen).not.toMatch(/\b(?:isOpen|waitingOnWords|dueOnWords)\b|q\.state === "open" \?/);
  });
});

describe("each working page draws from its model", () => {
  // (the page lays its model out with its forms, and decides nothing: a page's own words are the model's)
  const PAGES: [string, RegExp][] = [
    ["app/account/page.tsx", /accountPage\(\{ seat,/],
    ["app/broker/clients/page.tsx", /clientPage\(/],
    ["app/broker/package/page.tsx", /packagePage\(/],
    ["app/broker/team/page.tsx", /brokerTeamPage\(/],
    ["app/customs/brief/page.tsx", /briefPage\(/],
    ["app/customs/officers/page.tsx", /officersPage\(/],
    ["app/customs/post/page.tsx", /postPage\(/],
    ["app/trade/documents/page.tsx", /documentsPage\(/],
    ["app/trade/papers/page.tsx", /papersPage\(/],
    ["app/trade/partners/page.tsx", /partnersPage\(/],
    ["app/trade/settings/page.tsx", /settingsPage\(/],
    ["components/sila/kb.tsx", /lineCard\(r\)/],
    ["components/sila/new-shipment.tsx", /\} = wizardModel\(st, importer, f, supQuery, byBroker \? me\.org\.id : undefined\);/],
    ["app/workspaces/page.tsx", /seatsPage\(me\.seats, me\.seat, invitations\)/],
  ];
  it.each(PAGES)("%s", (path, model) => expect(web(path)).toMatch(model));
  it("the account page's cards take their titles and lines from account-page.ts", () => {
    const screen = web("app/account/page.tsx");
    // (no heading or card line written on the screen: each is the model's)
    expect(screen).not.toMatch(/<h[12][^>]*>\{tx\(/);
    expect(screen).not.toMatch(/text-muted">\{tx\(/);
    expect(screen).toMatch(/apiKeysCard\(orgName, keys\)/);
  });
});

describe("where a person chooses to work (seats-page.ts)", () => {
  const seat = (person: string, ws: "trade" | "broker" | "customs" | "agency", post: string | null = null) => ({ person, ws, post, name: b("Marina"), orgName: b(person) });
  it("the regulators fold beside the companies, and are listed when they are all there is", () => {
    const both = seatsPage([seat("a", "trade"), seat("c", "customs", "spb"), seat("d", "agency")], "c");
    expect(both.companies.map((x) => x.data.person)).toEqual(["a"]);
    expect(both.regulators?.count).toBe(2);
    expect(both.regulators?.data.here).toBe(true);
    const only = seatsPage([seat("c", "customs", "spb")], null);
    expect(only.regulators).toBeUndefined();
    expect(only.companies[0].line.en).toBe("Customs · Big Port of Saint Petersburg · Marina");
    // (in Russian the post is named in Russian too: the card read "Таможня · Big Port of Saint Petersburg", live run 1 December)
    expect(only.companies[0].line.ru).toBe("Таможня · Большой порт Санкт-Петербург · Marina");
  });
  it("a seat's line doesn't say again what its company's name says (D492)", () => {
    const admin = seatsPage([{ person: "p-admin", ws: "admin" as never, post: null, name: b("Sila admin"), orgName: b("Sila") }], null);
    expect(admin.companies[0].line).toEqual(b("Sila admin"));
  });
  it("no company and no invitation: register one; an invitation is accepted, not opened", () => {
    expect(seatsPage([], null).none).toBeDefined();
    const inv = seatsPage([], null, [seat("x", "broker")]);
    expect(inv.none).toBeUndefined();
    expect(inv.invitations?.cards[0].act.en).toBe("Accept the invitation and open");
  });
});
