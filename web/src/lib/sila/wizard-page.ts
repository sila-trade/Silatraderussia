import { type Bi, lowerFirst, lowerFirstRu, ruOf } from "../i18n";
import { HOME } from "./home";
import { COUNTRY, docOn, multimodalTo, originGroup, PAYMENTS, postBy, POSTS, postTakes, transportRowType } from "./catalog";
import { creditsToDraw } from "./policy";
import { agentAtOpening, agentRoleOf, barredOrigin, buildChecklist, choicesAnswered, choicesSaid, validPicks, lawConditions, forwarderAsks, goodsOf, partnersOf, ruleApplies, rulesAt, standInLines, supplierChoices, issuerOf, UNNAMED_AGENT, withinUnion, viaThird } from "./engine";
import { buyerCarries } from "./incoterms";
import { partsAsked, partsSeveral } from "./road";
import { incotermChoices } from "./incoterm-words";
import { goodsName, tariffLines } from "./tariff";
import { openingFee } from "./payments";
import { openingWords, SUPPLIERS_SHOWN, supplierPickWords, wizardWords } from "./goods-words";
import type { BlKind, ChecklistItem, Financing, Goods, Layer, Mode, Payment, Shipment, State } from "./types";
import { throughBanks } from "./types";
import { fromQuestion } from "./rows";

// The new-file form (components/sila/new-shipment.tsx), as data: from the importer's answers so far, what each step
// asks, whether it is answered, who takes the file, and the documents the file will need. The form lays the steps out
// with their fields and decides nothing; the walks and tests read the same.

const b = (en: string, ru?: string): Bi => ({ en, ru });
/** The transport document as the form has it so far: by sea, the bill the importer chose (a sea waybill is not a bill of lading). */
/** The transport document by name: a sea waybill, a charter party bill in bulk, a multimodal bill by road, as the file
 * will ask it (catalog.ts docOn); else the mode's own. */
/** The arrival posts a file may name, in two groups where it has both: the border's (the crossings, the ports and the
 * airports, where the goods enter the Union) first, then the posts inland the goods come on to under customs transit
 * (catalog.ts POSTS `inland`; the real shipments' run: one list of crossings and inland posts together). */
export const postGroups = (keys: string[]) => [false, true].map((inland) => ({ inland, keys: keys.filter((k) => !!POSTS[k]?.inland === inland) })).filter((g) => g.keys.length);

export const transportDoc = (m: Mode, bill?: string, kind: { bulk?: boolean; multimodal?: boolean } = {}): Bi => {
  // (each mode's document and its name from the catalogue, never a copy of its own: "CMR consignment note" beside "Road
  // consignment note (CMR)" on one screen, manual run 6, M79)
  const n = docOn({ mode: m, billKind: bill as BlKind | undefined, ...(kind.bulk ? { bulk: true as const } : {}), ...(kind.multimodal ? { multimodal: true as const } : {}) },
    transportRowType({ mode: m, ...(kind.multimodal ? { multimodal: true as const } : {}) }));
  // (a common noun inside the form's sentences: "the road consignment note (CMR) confirms them")
  return { en: lowerFirst(n.en), ru: lowerFirstRu(ruOf(n)) };
};
export type Step = "supplier" | "goods" | "deal" | "transport" | "broker";
export const STEP_NAME: Record<Step, Bi> = { supplier: b("Supplier", "Поставщик"), goods: b("Goods", "Товары"), deal: b("Deal", "Сделка"), transport: b("Transport", "Транспорт"), broker: b("Broker", "Таможенный представитель") };
/** The payments a shipment from several suppliers goes under: no credit or collection (one beneficiary, one drawer). */
export const SEVERAL: string[] = ["open", "advance", "ncv"];
export const isEmail = (x: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x.trim());
/** A supplier's e-mail, which may be left out: whoever opens the file then adds its documents for it (actions.ts supplierOff). */
const emailOrNone = (x: string) => !x.trim() || isEmail(x);

/** The form's answers: kept in this browser until the file opens (lib/drafts.ts). */
export type WizardForm = {
  exporter: string; newName: string; newEmail: string; newCountry: string; origin: string; forwarder: string; fwdName: string; fwdEmail: string; fwdCountry: string; payment: Payment | "";
  /** by sea, the bill of lading the buyer and seller agreed on: chosen, never assumed */
  bill?: BlKind | "";
  /** a collection's terms: documents against payment (the usual), or against acceptance of a draft */
  collection?: "dp" | "da";
  /** a paper bill no bank holds title through: its originals surrendered at origin (a telex release), not couriered */
  telex?: boolean;
  /** under a letter of credit: a further shipment under one already on another file (its file), or a new one ("") */
  credit?: string;
  /** by sea on a paper bill: bulk on a chartered vessel, under a charter party bill of lading */
  bulk?: boolean;
  /** by road or by rail to a station inland: under one multimodal bill from origin (catalog.ts multimodalTo), not the
   * mode's own consignment note */
  multimodal?: boolean;
  /** equipment that may come disassembled: one item in parts in this consignment, in several (on customs'
   * classification decision), or the last of several (road.ts partsAsked); asked at setup only (the owner, 17 December) */
  parts?: "one" | "several" | "last" | "";
  /** where the goods ship from, asked when the supplier's country isn't where they are made: any country */
  leaves?: string;
  /** paid through a credit or a collection against payment: financed by the importer's bank, or not ("") */
  financing?: Financing | "";
  codes: string[]; value: string; currency: string; mode: Mode | ""; post: string; incoterm: string;
  /** the place the rule names, where the seller carries the goods to it (CPT, CIP, CFR, CIF, the D rules): as the
   * contract names it; left empty, Sila fills it by the rule and the invoice's own place replaces it (openingPlace) */
  namedPlace?: string;
  /** what the goods are under each code whose documents the code alone doesn't settle (engine.ts codeChoices): asked with
   * the code on the goods step */
  products?: { hs: string; picks: string[] }[];
  /** the optional documents (their rules' ids) to ask the supplier for too */
  asked?: string[];
  // the broker: one appointed ("<id>"), one invited and awaited ("wait:<id>"), one of its own to sign ("sign:<id>"), one to add by e-mail ("invite"), or later;
  // or the customs clearance left to another party, which names the broker ("arr:forwarder", "arr:line", "arr:supplier")
  broker: string; shareNew: boolean; ibEmail: string; share: boolean;
  /** the party the clearance is left to: one on Sila ("<id>") or a new one ("__new", its name, e-mail and country) */
  clrOrg?: string; clrName?: string; clrEmail?: string; clrCountry?: string;
  /** what comes in is sent on automatically, each document to the parties that use it */
  auto?: boolean;
  /** further suppliers whose goods share the shipment, each with its goods' lines in the tariff (the owner, 6 November) */
  others?: Other[];
};
/** A further supplier on the form: one the importer knows ("<id>") or a new one ("__new"), and its goods. */
export type Other = { exporter: string; newName: string; newEmail: string; newCountry: string; codes: string[]; origin?: string };
export const emptyForm = (): WizardForm => ({
  exporter: "", newName: "", newEmail: "", newCountry: "", origin: "", forwarder: "", fwdName: "", fwdEmail: "", fwdCountry: "", payment: "", bill: "",
  codes: [], value: "", currency: HOME.currency.code, mode: "", post: "", incoterm: "",
  broker: "", shareNew: true, ibEmail: "", share: true,
  // what comes in goes on to the parties by itself unless the importer chooses to send it on (owner c54)
  auto: true,
});


/** The form for `importer` with its answers `f` so far, and the supplier search typed (`supQuery`). `opener`: the
 * customs representative opening the file for its client under the appointment in force (ТК ЕАЭС ст. 401, 405): the
 * file is its own to clear, so there is no broker step, and it pays the opening (actions.ts createShipment). */
export function wizardModel(st: State, importer: string, f: WizardForm, supQuery: string, opener?: string) {
  const byBroker = !!opener && opener !== importer;

  // what the company already has on Sila
  const exporters = Object.values(st.orgs).filter((o) => o.kind === "trading" && o.profile === "exporter" && !o.removed);
  // only the suppliers this company has shipped with (on its files, and kept on its account when a file goes): there is
  // no public directory, anyone new is named by its e-mail
  const usual = partnersOf(st, importer);
  // (the most recent first; a search once there are more than a handful: engine.ts supplierChoices)
  const keepSup = f.exporter && f.exporter !== "__new" ? f.exporter : undefined;
  const allSuppliers = supplierChoices(st, importer, "", keepSup), found = supplierChoices(st, importer, supQuery, keepSup);
  const suppliers = supQuery.trim() ? found : [...found.slice(0, SUPPLIERS_SHOWN), ...found.slice(SUPPLIERS_SHOWN).filter((o) => o.id === keepSup)];
  const pw = supplierPickWords(allSuppliers.length);
  const forwarders = Object.values(st.orgs).filter((o) => o.kind === "trading" && o.profile === "forwarder" && !o.removed);
  const brokers = st.mandates.filter((m) => m.importer === importer && m.state === "active");
  // brokerages this importer has worked with that are on Sila now: one it invited that has since registered (its
  // appointment waits for the importer's signature), or one it appointed before; each is signed anew as the file opens
  const ownBrokers = [...new Map(st.mandates.filter((m) => m.importer === importer && (m.state === "pending" || (m.state === "ended" && !m.declined)) && st.orgs[m.broker]?.member && !st.orgs[m.broker].suspended && !brokers.some((x) => x.broker === m.broker))
    .sort((x, y) => (x.state === y.state ? 0 : x.state === "pending" ? 1 : -1)).map((m) => [m.broker, m])).values()];
  // brokerages the importer invited that haven't registered yet, or asked and that haven't answered: a file can wait
  // for one, and goes to it once it has registered, the importer signed and it accepted
  const invited = st.mandates.filter((m) => m.importer === importer && st.orgs[m.broker] && ((m.state === "pending" && !st.orgs[m.broker].member) || m.state === "requested"));
  // where the goods are made: the supplier's country unless the importer says otherwise (a trader re-exporting). A
  // supplier's country that uses the EAEU's tariff preferences isn't assumed: that origin is a claim, so the importer states it
  const supplierCountry = f.exporter === "__new" ? f.newCountry : st.orgs[f.exporter]?.country ?? "";
  const claims = !!supplierCountry && originGroup(supplierCountry) !== "other";
  const country = f.origin || (claims ? "" : supplierCountry);
  const group = country ? originGroup(country) : undefined;
  // where they ship from: a supplier selling goods made elsewhere ships them from wherever it holds them, any country (the
  // transport document's port of loading then confirms it; for the tariff preference, the goods' direct consignment is
  // the claim's to show, Решение Совета ЕЭК № 60, п. 67); a seller registered in a free zone ships from it
  const asksFrom = !!supplierCountry && !!country && supplierCountry !== country;
  const leaves = asksFrom ? (f.leaves ?? "") : supplierCountry || country;
  const zone = f.exporter && f.exporter !== "__new" && st.orgs[f.exporter]?.country === leaves ? st.orgs[f.exporter]?.freeZone : undefined;
  // goods of the Union from another member state are declared to no customs: no broker, and no step to choose one
  // (QA CW-06, RC-05)
  const union = !!country && withinUnion({ origin: { country, from: leaves || undefined, ...(zone ? { freeZone: true as const } : {}) } });
  // (the transport before the deal it shapes: the rules of Incoterms 2020 and the transport document follow the mode; the
  // owner, audit 3 US-16)
  const keys: Step[] = ["supplier", "goods", "transport", "deal", ...(union || byBroker ? [] : ["broker" as const])];
  const last = keys.length - 1;
  // one appointed broker is the file's unless another is chosen; with more than one, the importer picks
  const pick = byBroker ? opener : union ? "later" : f.broker || (brokers.length === 1 ? brokers[0].broker : brokers.length ? "" : "later");
  const mandate = brokers.find((m) => m.broker === pick);
  const broker = mandate ? pick : "";
  const awaited = pick.startsWith("wait:") && invited.some((m) => `wait:${m.broker}` === pick) ? pick.slice(5) : "";
  // the brokerage whose appointment is signed as the file opens: one of the importer's own (the shortlist is its own;
  // another is added by its e-mail)
  // a brokerage added by its e-mail that is on Sila already (its own address, or someone's working there): its
  // appointment is signed as the file opens, as for one picked from the list, and it is asked at once
  const mail = pick === "invite" && isEmail(f.ibEmail) ? f.ibEmail.trim().toLowerCase() : "";
  const onSila = mail ? Object.values(st.orgs).find((o) => o.kind === "broker" && o.member && !o.removed && !o.suspended
    && (o.email?.trim().toLowerCase() === mail || Object.values(st.people).some((x) => x.org === o.id && !x.left && x.email?.trim().toLowerCase() === mail)))?.id ?? "" : "";
  // (one the importer appointed already, by its e-mail: its appointment covers the file, nothing is signed)
  const mailedYours = !!onSila && brokers.some((m) => m.broker === onSila);
  const signing = pick.startsWith("sign:") && ownBrokers.some((m) => `sign:${m.broker}` === pick) ? pick.slice(5) : mailedYours ? "" : onSila;
  // the brokerage the importer signs for as the file opens: one it appoints now (its appointment then covers every
  // shipment it gives that broker, the owner, 7 November); a broker appointed already takes the file unsigned
  // a brokerage added by its e-mail is appointed by it, signed as the file opens: one on Sila is asked at once, one that
  // isn't is invited, and the appointment waits for its answer once it registers (it names itself as it does)
  const byEmail = pick === "invite" && !!mail && !mailedYours;
  const signs = byEmail ? "" : signing;
  // the broker whose standing appointment covers the file: nothing is signed for it (the owner, 7 November)
  const covering = !signs && !byEmail ? broker || (mailedYours ? onSila : "") : "";
  // the goods are their lines in the ТН ВЭД: the tariff decides their kind and the approvals they need
  const kw = tariffLines(f.codes.map((hs) => ({ hs })));
  // goods Russia prohibits can't be imported, so no file opens for them
  // (and each code whose documents the code alone doesn't settle, with what the goods are: the file opens asking them)
  const codesOk = !!kw && !kw.some((l) => l.prohibited.length) && choicesAnswered([...f.codes, ...(f.others ?? []).flatMap((o) => o.codes)], f.products);
  // further suppliers: each named once, besides the first, with its goods from the tariff
  const others = f.others ?? [];
  // (a supplier in a country using the EAEU's tariff preferences: its goods' origin is a claim, stated as for the first)
  const otherHome = (o: Other) => (o.exporter === "__new" ? o.newCountry : st.orgs[o.exporter]?.country ?? "");
  const othersOk = others.every((o) => o.codes.length > 0 && (!!o.origin || originGroup(otherHome(o)) === "other") && tariffLines(o.codes.map((hs) => ({ hs })))?.every((l) => !l.prohibited.length) !== false
    && (o.exporter === "__new" ? !!o.newName.trim() && emailOrNone(o.newEmail) && !!o.newCountry : !!o.exporter && o.exporter !== f.exporter && others.filter((x) => x.exporter === o.exporter).length === 1));
  const category: Goods = kw ? goodsOf(kw) : "general";
  const goods: Bi = kw ? goodsName(kw) : { en: "", ru: "" };
  // goods of an origin the law bars outright open no file either
  const barred = barredOrigin(country);
  const mode = f.mode || undefined;
  // (by sea, the ports and the stations inland the goods go on to by rail from the port, declared there: catalog.ts postBy;
  // a crossing only for goods from its neighbour or through it: QA CA-02, RL-03)
  const posts = Object.entries(POSTS).filter(([k]) => !!mode && postBy(k, mode) && postTakes(k, leaves || undefined));
  // a mode with one customs post arrives there; by sea the importer says which port
  // (goods of the Union cross no customs border: no post, QA CW-06, RC-05; except through a third country, where they
  // keep their crossing under customs transit, ТК ЕАЭС ст. 302 п. 3, as createShipment asks)
  const noPost = union && !(!!mode && viaThird({ mode, origin: { country, from: leaves || undefined } }));
  const post = noPost ? "" : posts.some(([k]) => k === f.post) ? f.post : posts.length === 1 ? posts[0][0] : "";
  const terms = mode ? incotermChoices(mode, byBroker) : [];
  const incoterm = terms.some((t) => t.k === f.incoterm) ? f.incoterm : "";
  // the customs clearance left to another party, which names the broker: the importer's forwarder (whatever the terms),
  // the shipping line or its agent selling door delivery (by sea), or the supplier delivering under D terms
  const arranging = pick.startsWith("arr:") ? pick.slice(4) as "forwarder" | "line" | "supplier" : undefined;
  const carriers = Object.values(st.orgs).filter((o) => o.kind === "carrier" && !o.removed && (!o.modes || o.modes.includes("sea")));
  // the forwarder named for the transport, a new one included ("__fwd": the one being named above, invited as the file opens)
  const newFwd = buyerCarries(incoterm) && f.forwarder === "__new" && !!f.fwdName.trim();
  const clrPick = arranging === "forwarder" ? f.clrOrg || (newFwd ? "__fwd" : f.forwarder && f.forwarder !== "__new" ? f.forwarder : "") : arranging === "line" ? f.clrOrg ?? "" : "";
  const clrNew = clrPick === "__new" && !!f.clrName?.trim() && isEmail(f.clrEmail ?? "") && !!f.clrCountry;
  const arrangeOk = !arranging || (arranging === "supplier" ? /^D/.test(incoterm) : arranging === "line" && mode !== "sea" ? false : !!clrPick && (clrPick !== "__new" || clrNew) && (clrPick !== "__fwd" || newFwd));
  const brokerOk = !!mandate || !!awaited || pick === "later" || !!signing || byEmail || (!!arranging && arrangeOk);
  // a telex release, for a paper bill no bank holds title through
  const telex = mode === "sea" && f.bill === "paper" && !!f.payment && !throughBanks(f) && !!f.telex;
  const bulk = mode === "sea" && f.bill === "paper" && !!f.bulk;
  // one multimodal bill: by road only (by sea to an EAEU port and on by rail, the file is a sea file on its bill)
  const multimodal = !!mode && multimodalTo(mode) && !!f.multimodal;
  // the importer's credits to this supplier a further shipment may be drawn under, and the one picked
  const credits = f.exporter && f.exporter !== "__new" ? creditsToDraw(st, importer, f.exporter) : [];
  const drawing = f.payment === "lc" ? credits.find((k) => k.file === f.credit) : undefined;
  // the forwarder is named by whoever books the main transport: the importer under E and F terms; under C and D terms the
  // supplier books it and sends the transport document itself (or names its line from its own link)
  const fwdPick = buyerCarries(incoterm) ? f.forwarder : "";
  // a forwarder not on Sila yet is named by its e-mail: it gets its own request link, like the supplier
  const fwdOk = fwdPick !== "__new" || (!!f.fwdName.trim() && isEmail(f.fwdEmail) && !!f.fwdCountry);
  // where the request goes, for a supplier not on Sila: the address shows before the file opens
  const supplierEmail = f.exporter === "__new" ? f.newEmail.trim() : st.orgs[f.exporter]?.member ? "" : st.orgs[f.exporter]?.email ?? "";
  // (named without an e-mail: nothing is sent to it, and a letter of credit, opened against its signed proforma, is out)
  const supplierOff = !!f.exporter && !supplierEmail && (f.exporter === "__new" || !st.orgs[f.exporter]?.member);

  // goods that may come disassembled: asked with the codes; several consignments only where customs gives the decision
  const partsQ = partsAsked(f.codes);
  const partsMany = partsSeveral(f.codes);
  const parts = partsQ && f.parts && (f.parts === "one" || partsMany) ? f.parts : undefined;
  const draft: Shipment = {
    id: "draft", goods, category, mode: mode ?? "sea", payment: f.payment || undefined, ...(f.payment === "cad" ? { collection: f.collection ?? "dp" } : {}),
    ...(mode === "sea" && f.bill ? { billKind: f.bill } : {}), ...(telex ? { originals: { how: "telex" as const } } : {}),
    // (in bulk, a charter party bill and a weight certificate; one multimodal bill: as the file will ask them)
    ...(bulk ? { bulk: true } : {}), ...(multimodal ? { multimodal: true } : {}),
    ...(parts ? { parts: parts === "one" ? "one" as const : "several" as const, ...(parts === "last" ? { partsLast: true as const } : {}) } : {}), origin: { country, ...(leaves && leaves !== country ? { from: leaves } : {}) }, post,
    // a new supplier and a new forwarder each stand in under their own id, so the preview names each one's documents right
    importer: importer || "x", exporter: f.exporter === "__new" ? "__new_supplier" : f.exporter || "x",
    forwarder: fwdPick === "__new" ? "__new_forwarder" : fwdPick || undefined, broker: broker || undefined,
    // (the file's agent as the opening names it, so the preview asks the delivery order of whom the file will)
    ...(agentAtOpening(mode ?? "sea", fwdPick === "__new" ? "__new_forwarder" : fwdPick || undefined, fwdPick === "__new" ? f.fwdCountry : st.orgs[fwdPick]?.country) ? { agent: fwdPick === "__new" ? "__new_forwarder" : fwdPick } : {}),
    currency: f.currency, incoterm, lines: kw ? standInLines("draft", goods, country, f.codes) : [], refs: {}, checklist: [], docs: [], checks: [], declaration: { state: "not_ready" },
    customs: { shared: false, questions: [], notes: [], views: [] }, events: [], createdAt: "", createdBy: opener ?? importer, asked: f.asked ?? [],
    // (what the goods are, as picked with their codes: the preview asks the documents the picks do)
    ...(f.products?.length ? { unlisted: f.products.filter((p) => validPicks(p.hs, p.picks)).flatMap((p) => choicesSaid(p.hs, p.picks, "", "")) } : {}),
    // a further shipment under a credit already issued: no proforma of its own (engine.ts wanted)
    // (the supplier named without its e-mail: the deal is behind the file, as it will open; stage.ts dealBehind)
    ...(supplierOff ? { supplierOff: true as const } : {}),
    ...(f.payment === "lc" && f.credit && credits.some((k) => k.file === f.credit) ? { drawnUnder: { file: f.credit, ref: credits.find((k) => k.file === f.credit)!.ref } } : {}),
  };
  const kindKnown = !!kw;
  // the conditions the law sets on these goods from this origin (the food embargo, ПП РФ № 778, among them): said as the
  // goods are picked, before anything is ordered; the exceptions stay the deciding body's (manual run 07: Dutch cheddar
  // opened a file with no word of the ban)
  const conditions = kw && country ? lawConditions(draft) : [];
  // only what the answers so far decide: a layer shows once what it follows is given
  // the payment by the name the trade gives it (a collection by its terms, URC 522)
  const payBi = f.payment === "cad" ? wizardWords.collection(f.collection === "da") : f.payment ? PAYMENTS.find((p) => p.k === f.payment)!.name : undefined;
  const known: Record<Layer, boolean> = { baseline: true, origin: !!country, goods: kindKnown, mode: !!mode, terms: !!incoterm, payment: !!f.payment };
  // each further supplier owes its own invoice, numbered on from the first's, asked as the file opens (actions.ts
  // createShipment, addInvoice; D248): under a stand-in id each, so the preview names its supplier
  const firstList = buildChecklist(draft, rulesAt(st)).filter((i) => !i.layer || known[i.layer]);
  // (each its own commercial invoice, and packing list where the first supplier's is listed, by their plain names: they
  // are that supplier's own; manual run M8 F76)
  const inv1 = firstList.find((i) => i.type === "INV" && !fromQuestion(i)), pl1 = firstList.find((i) => i.type === "PL" && !fromQuestion(i));
  const theirs = (k: number) => [inv1, pl1].filter((i): i is ChecklistItem => !!i).map((i) => ({ ...i, key: `${i.key}-${k + 2}`, owner: `__other_${k}`, part: k + 2 }));
  const checklist = [...firstList, ...(inv1 ? others.flatMap((_, k) => theirs(k)) : [])];
  // documents no rule requires that would help these goods through: the importer ticks the ones to ask for too
  const optional = rulesAt(st).filter((r) => r.optional && known[r.layer] && ruleApplies(r, draft, kw ?? undefined));
  const asking = (id: string) => (f.asked ?? []).includes(id);
  // what the preview lists: only what this setup requires; a document good to add is added on the file later (the owner, c87)
  const required = checklist.filter((i) => !optional.some((r) => r.id === i.rule));
  // what the carrier's agent issues, while the file names no agent: the role, as the file names it, never a company (one
  // the opening names, a forwarder in Russia, issues them under its own name: issuerOf, as the file asks; manual run 5,
  // 16 November: the preview said "Airline's cargo agent" where the file opened asking the forwarder)
  const unnamedAgent = (i: ChecklistItem): Bi | undefined => (issuerOf(draft, i) === UNNAMED_AGENT ? agentRoleOf(st, { ...draft, checklist }) : undefined);
  const sections: { key: Layer; title: Bi; empty?: Bi }[] = [
    { key: "baseline", title: b("Basic documents", "Основные документы") },
    country
      ? { key: "origin", title: wizardWords.madeIn(COUNTRY[country] ?? { en: country }) }
      : { key: "origin", title: b("Where the goods are made", "Где произведены товары"), empty: b("Added when you say where the goods are made.", "Добавляется, когда вы укажете, где произведены товары.") },
    // one heading for what every line needs (permits, certificates, product papers such as the SDS): a shipment's lines
    // can fall to several bodies (laptops and air conditioners)
    { key: "goods", title: b("For these goods", "Для этих товаров"),
      empty: kindKnown ? b("Nothing more for these goods.", "Для этих товаров больше ничего.") : b("Added when you pick the goods.", "Добавляется, когда вы выберете товары.") },
    mode
      ? { key: "mode", title: mode === "sea" ? b("By sea", "Морем") : mode === "air" ? b("By air", "Воздухом") : mode === "rail" ? b("By rail", "Железнодорожным транспортом") : b("By road", "Автотранспортом") }
      : { key: "mode", title: b("Transport documents", "Транспортные документы"), empty: b("Added when you choose how the goods travel.", "Добавляется, когда вы выберете способ перевозки.") },
    { key: "terms", title: wizardWords.terms(incoterm) },
    { key: "payment", title: payBi ?? b("Payment", "Оплата") },
  ];
  // everything the supplier's request asks for, the transport document too when the seller ships it
  const fromSupplier = checklist.filter((i) => i.owner === draft.exporter).length;
  // what the forwarder is asked for when it books, as the file will ask it (engine.ts forwarderAsks), and whether its
  // freight invoice follows the loading
  const fwdAsk = openingWords.forwarderAsk(forwarderAsks({ ...draft, checklist }).map((i) => i.label), checklist.some((i) => i.type === "FREIGHT" && i.owner === draft.forwarder));

  // the approximate value, where given, is a sum above zero: said under its field on the goods step, never only when the
  // file is opened (QA LB-17: -500 passed the step and the last one refused it without naming the field)
  // ("1 000,50" as it is typed in Russia)
  const amount = Number(f.value.replace(/\s/g, "").replace(",", "."));
  const valueBad = !!f.value.trim() && !(amount > 0);
  // Sila's fee for opening the file, while it is on: by the value, which it then asks for (payments.ts openingFee)
  const fee = openingFee(st, opener ?? importer, amount > 0 ? amount : undefined, f.currency);
  const ok: Record<Step, boolean> = {
    supplier: !!f.exporter && (f.exporter !== "__new" || (!!f.newName.trim() && emailOrNone(f.newEmail) && !!f.newCountry)) && !!country && !barred && (!asksFrom || !!leaves),
    goods: codesOk && othersOk && !valueBad && !(fee && "missing" in fee && fee.missing === "value"),
    transport: !!mode && (noPost || !!post),
    deal: !!mode && !!incoterm && !!f.payment && (!others.length || SEVERAL.includes(f.payment)) && !(supplierOff && f.payment === "lc") && (mode !== "sea" || !!f.bill) && fwdOk,
    broker: brokerOk,
  };
  const valid = keys.map((k) => ok[k]);
  return { supplierOff, union, noPost, keys, last, exporters, usual, keepSup, allSuppliers, suppliers, pw, forwarders, brokers, ownBrokers, invited, pick, mandate, broker, awaited, mail, onSila, mailedYours, signing, byEmail, signs, covering, kw, codesOk, amount, valueBad, others, otherHome, othersOk, category, goods, supplierCountry, claims, country, group, asksFrom, leaves, zone, barred, mode, posts, post, terms, incoterm, arranging, carriers, newFwd, clrPick, clrNew, arrangeOk, brokerOk, telex, bulk, multimodal, partsQ, partsMany, parts, credits, drawing, fwdPick, fwdOk, supplierEmail, draft, kindKnown, conditions, payBi, known, firstList, inv1, checklist, optional, required, asking, unnamedAgent, sections, fromSupplier, fwdAsk, ok, valid, found, fee };
}
export type WizardModel = ReturnType<typeof wizardModel>;
