// The carriage's own facts beyond its documents' rows (Анжелика's points, 14 December): the chain of carriers a change of
// truck on the way makes (КДПГ ст. 34–35), and one item shipped in parts under its classification decision (ТК ЕАЭС
// ст. 117; 289-ФЗ ст. 16, 103, 392). Each a fixed rule on the documents' confirmed fields.
import { docsOf, goodsLines } from "./engine";
import type { Bi } from "../i18n";
import { msg, renderBi, type Msg } from "./msg";
import { datesInOrder } from "./arrival";
import { isCancelled } from "./stage";
import { isSoleTrader, nameWords } from "./legal-forms";
import { passportLatin } from "./translit";
import { declarationNo, registeringPostOf } from "./declared";
import { versionsOf } from "./rows";
import type { Check, Doc, DocType, Shipment, State } from "./types";

const b = (en: string, ru: string): Bi => ({ en, ru });

type St = Pick<State, "docs" | "orgs"> & Partial<Pick<State, "papers" | "people">>;

/**
 * A party's name as contracts write it, for matching one contract's carrier to the next one's customer: its words without
 * its legal form, abbreviated or written out (legal-forms.ts nameWords: «ООО» and «Общество с ограниченной
 * ответственностью» alike), in Latin as a passport writes Russian (translit.ts: «ТрансВосток» is TransVostok), and a
 * person's first name and patronymic by their initials («ИП Петров П.П.» is «Индивидуальный предприниматель Петров Петр
 * Петрович»). FD-02.
 */
export const partyKey = (x?: string) => {
  const ws = nameWords(x ?? "").map(passportLatin);
  // (a sole trader, or a person named with initials: the surname and the initials, «П.П.» read as one word «пп»)
  const person = ws.length >= 2 && (isSoleTrader({ name: { en: x ?? "" } }) || ws.slice(1).some((w) => w.length <= 2 && !/\d/.test(w)));
  return person ? [ws[0], ws.slice(1).map((w) => (w.length <= 2 ? w : w[0])).join("")].join(" ") : ws.join(" ");
};

export type ChainLink = { orderedBy: string; carriedBy: string; doc: string };

/**
 * The chain of carriers and intermediaries, from whoever ordered the carriage to the carriers that deliver, as the
 * contracts of carriage on the file name them: each contract's carrier is the next one's customer, and one party may
 * contract several (a forwarder each leg of a change of truck). `whole` once every contract on the file joins the one
 * chain from its one start; `loose`, those that don't. The same contract uploaded twice counts once.
 */
export function carrierChain(st: St, s: Shipment): { links: ChainLink[]; loose: ChainLink[]; whole: boolean } {
  const seen = new Set<string>();
  const all = docsOf(st, s, "CARRCONTRACT").filter((d) => d.orderedBy?.trim() && d.carriedBy?.trim())
    .map((d) => ({ orderedBy: d.orderedBy!.trim(), carriedBy: d.carriedBy!.trim(), doc: d.id }))
    .filter((l) => { const k = `${partyKey(l.orderedBy)}→${partyKey(l.carriedBy)}`; return !seen.has(k) && !!seen.add(k); });
  const carriers = new Set(all.map((l) => partyKey(l.carriedBy)));
  const starts = [...new Set(all.filter((l) => !carriers.has(partyKey(l.orderedBy))).map((l) => partyKey(l.orderedBy)))];
  const links: ChainLink[] = [];
  if (starts.length === 1) {
    const reached = new Set(starts);
    for (let grew = true; grew; ) {
      grew = false;
      for (const l of all) if (!links.includes(l) && reached.has(partyKey(l.orderedBy))) { links.push(l); reached.add(partyKey(l.carriedBy)); grew = true; }
    }
  }
  const loose = all.filter((l) => !links.includes(l));
  return { links, loose, whole: links.length > 0 && !loose.length };
}

/**
 * By road, the trucks the declaration names: the one at the Union's border (box 21) and the one the goods arrive on (box
 * 18). The first is the consignment note's; after a change of truck the onward one is the onward vehicle's papers' (the
 * last vehicle document naming another tractor). A change before the border puts the onward truck in both boxes; one
 * after it, the first truck at the border (Решение КТС № 257, графы 18, 21; КДПГ ст. 34).
 */
export function trucksOf(st: St, s: Shipment, cmr?: Pick<Doc, "plate" | "trailer">): { atBorder?: string; onArrival?: string; first?: string; onward?: string } {
  const say = (d?: Pick<Doc, "plate" | "trailer">) => [d?.plate?.trim(), d?.trailer?.trim()].filter(Boolean).join(" / ") || undefined;
  const first = say(cmr);
  if (s.mode !== "land" || !s.handover) return { atBorder: first, onArrival: first, first };
  const onward = say([...docsOf(st, s, "VEHDOC")].reverse().find((d) => !!d.plate?.trim() && d.plate.trim() !== cmr?.plate?.trim()));
  return { atBorder: s.handoverInUnion ? first : onward ?? first, onArrival: onward ?? first, first, onward };
}

/** By road with a change of truck: whether the contracts on the file make one chain of carriers (КДПГ ст. 34). */
export function chainCheck(st: St, s: Shipment): Check | undefined {
  if (s.mode !== "land" || !s.handover) return undefined;
  const c = carrierChain(st, s);
  const label = b("The chain of carriers holds together", "Цепочка перевозчиков непрерывна");
  const docs = [...c.links, ...c.loose].map((l) => l.doc);
  if (!docs.length) return { key: "carriers", label, state: "pending", docs,
    detail: b("Waits for the contracts of carriage, each naming who orders the carriage and who carries it", "Ожидаются договоры перевозки, в каждом из которых указаны заказчик и перевозчик") };
  // (a party between two contracts goes by the fuller of the two names they give it)
  const fuller = (x: string, y?: string) => (y && y.length > x.length ? y : x);
  // (one line from start to end where each contract follows the last; else each contract as customer → carrier)
  const linear = (ls: ChainLink[]) => ls.every((l, i) => !i || partyKey(l.orderedBy) === partyKey(ls[i - 1].carriedBy));
  const path = (ls: ChainLink[]) => linear(ls) ? [ls[0].orderedBy, ...ls.map((l, i) => fuller(l.carriedBy, ls[i + 1]?.orderedBy))].join(" → ")
    : ls.map((l) => `${l.orderedBy} → ${l.carriedBy}`).join("; ");
  if (c.whole) return { key: "carriers", label, state: "pass", docs,
    detail: renderBi(msg("check.carriers.whole", { path: { code: path(c.links) } })) };
  const pairs = [...c.links, ...c.loose].map((l) => `${l.orderedBy} → ${l.carriedBy}`).join("; ");
  return { key: "carriers", label, state: "fail", docs,
    detail: renderBi(msg("check.carriers.gap", { pairs: { code: pairs } })) };
}

/**
 * By road: the carrier's right to the vehicle, where the vehicle's documents say it isn't the carrier's own. A leased
 * tractor or trailer goes with its lease (ГК РФ ст. 632, 642), one used on a power of attorney with the power of attorney,
 * beside the registration certificates the carrier presents on arrival (ТК ЕАЭС ст. 89 п. 1 подп. 1). TR-01.
 */
export function vehicleCheck(st: St, s: Shipment): Check | undefined {
  if (s.mode !== "land") return undefined;
  const held = docsOf(st, s, "VEHDOC").map((d) => d.held).filter((h): h is "lease" | "poa" => h === "lease" || h === "poa");
  if (!held.length) return undefined;
  const label = b("The carrier's right to the vehicle is on the file", "Право перевозчика на транспортное средство подтверждено");
  const owed = [...new Set(held)].map((h): DocType => (h === "lease" ? "VEHLEASE" : "POA"));
  const on = owed.flatMap((t) => docsOf(st, s, t));
  const missing = owed.filter((t) => !docsOf(st, s, t).length);
  const docs = [...docsOf(st, s, "VEHDOC"), ...on].map((d) => d.id);
  if (!missing.length) return { key: "vehicle", label, state: "pass", docs,
    detail: renderBi(msg("check.vehicle.on", { docs: { list: owed.map((t) => ({ docType: t })), join: "and" } })) };
  return { key: "vehicle", label, state: "pending", docs,
    detail: renderBi(msg("check.vehicle.waits", { docs: { list: missing.map((t) => ({ docType: t })), join: "and" } })) };
}

/** The groups and headings customs gives a classification decision for goods in disassembled form, until the Commission's
 * list (289-ФЗ ст. 392 ч. 3): groups 84–86 and 88–90, headings 7308, 7309, 8701, 8702, subheading 8704 10, 8705, 8709,
 * 9301 and 9406, but not 9406 10 100 0 or 9406 90 100 0. */
export const DECISION_GROUPS = ["84", "85", "86", "88", "89", "90"];
export const DECISION_HEADINGS = ["7308", "7309", "8701", "8702", "870410", "8705", "8709", "9301", "9406"];
const DECISION_EXCEPT = ["9406101000", "9406901000"];
export const decisionGiven = (code: string) => {
  const c = code.replace(/\D/g, "");
  return !DECISION_EXCEPT.includes(c) && (DECISION_GROUPS.includes(c.slice(0, 2)) || DECISION_HEADINGS.some((h) => c.startsWith(h)));
};

/** Goods that can come as one item unassembled, the question asked at the opening for their codes only: machinery,
 * electrical equipment, vehicles, aircraft, ships, instruments, furniture and toys (groups 84–90, 94, 95; ОПИ 2а), and the
 * goods customs gives a classification decision for in disassembled form (289-ФЗ ст. 392 ч. 3). The owner, 17 December:
 * a setup question, never one in the workflow. */
export const PARTS_GROUPS = ["84", "85", "86", "87", "88", "89", "90", "94", "95"];
export const partsAsked = (codes: string[]) => codes.some((c) => PARTS_GROUPS.includes(c.replace(/\D/g, "").slice(0, 2)) || decisionGiven(c));
/** In several consignments only where customs gives the decision for one of the codes (ТК ЕАЭС ст. 117 п. 3). */
export const partsSeveral = (codes: string[]) => codes.some(decisionGiven);

const refKey = (x?: string) => (x ?? "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
const spaced = (c: string) => c.replace(/^(\d{4})(\d{2})(\d{3})(\d)$/, "$1 $2 $3 $4");

/**
 * Components of one item in several consignments, under customs' classification decision: the goods lines are under the
 * decision's code, the code one customs gives such decisions for, the goods within the decision's term, and the
 * specification of the components and the notification of planned supplies naming the decision on the file (ТК ЕАЭС
 * ст. 117; 289-ФЗ ст. 103, 392).
 */
/** A classification decision's numbers: its own and, where customs amended it, each earlier version's, the first the one
 * the item's files are linked by (Решение КТС № 257, п. 41.8 пп. 10: the decision and the decision amending it). */
const decisionNumbers = (st: St, d: Doc): string[] => versionsOf(st, d).map((x) => x.number ?? "");

export function partsCheck(st: St, s: Shipment): Check | undefined {
  if (s.parts !== "several") return undefined;
  const label = b("The components go under the classification decision", "Компоненты ввозятся по решению о классификации");
  const dec = docsOf(st, s, "CLASSDEC").at(-1);
  if (!dec) return { key: "parts", label, state: "pending", docs: [],
    detail: b("Waits for customs' classification decision for the goods in disassembled form", "Ожидается решение таможни о классификации товара в несобранном или разобранном виде") };
  const fails: Msg[] = [], warns: Msg[] = [], docs = [dec.id];
  const code = (dec.itemCode ?? "").replace(/\D/g, "");
  if (code && !decisionGiven(code)) warns.push(msg("check.parts.notListed", { code: { code: spaced(code) } }));
  const off = code ? [...new Set(goodsLines(st, s).map((l) => l.hs.replace(/\D/g, "")).filter((h) => h && h !== code))] : [];
  if (off.length) fails.push(msg("check.parts.offCode", { code: { code: spaced(code) }, lines: { list: off.map((c) => ({ code: spaced(c) })) } }));
  if (dec.validUntil && s.eta && !datesInOrder(s.eta, dec.validUntil)) fails.push(msg("check.parts.term", { until: { date: dec.validUntil }, eta: { date: s.eta } }));
  // (the decision is the declarant's, and every component is declared to one customs office: ТК ЕАЭС ст. 117 п. 3, the
  // office the decision names where it names one, RL-02)
  const inn = st.orgs[s.importer]?.ids.customsCode?.trim(), holder = dec.holderInn?.trim();
  if (holder && inn && holder !== inn) fails.push(msg("check.parts.holder", { holder: { code: holder }, inn: { code: inn } }));
  const at = registeringPostOf(s)?.code, named = dec.declPost?.trim();
  if (named && at && named !== at) fails.push(msg("check.parts.office", { named: { code: named }, at: { code: at } }));
  if ("shipments" in st) {
    const elsewhere = [...new Set(componentFiles(st as St & Pick<State, "shipments">, s).map((x) => registeringPostOf(x)?.code).filter((c): c is string => !!c && !!at && c !== at))];
    if (elsewhere.length) fails.push(msg("check.parts.offices", { at: { code: at! }, others: { list: elsewhere.map((c) => ({ code: c })) } }));
  }
  for (const d of [docsOf(st, s, "BOM").at(-1), docsOf(st, s, "PLANNOTICE").at(-1)]) {
    if (!d?.decisionNo?.trim()) continue;
    docs.push(d.id);
    if (!decisionNumbers(st, dec).some((n) => refKey(n) === refKey(d.decisionNo))) fails.push(msg("check.parts.otherDecision", { doc: { doc: d.id }, named: { code: d.decisionNo.trim() }, ours: { code: dec.number } }));
  }
  const ctx = { st, s };
  if (fails.length || warns.length) return { key: "parts", label, state: fails.length ? "fail" : "warn", docs, detail: renderBi(msg("check.validity.pass", { certs: { list: [...fails, ...warns].map((m) => ({ msg: m })), join: "stop" } }), ctx) };
  return { key: "parts", label, state: "pass", docs,
    detail: renderBi(msg("check.parts.pass", { no: { code: dec.number }, code: { code: code ? spaced(code) : "" }, until: { date: dec.validUntil } })) };
}

/**
 * Box 7 of a component's declaration (Решение КТС № 257, п. 41.8 пп. 1; the classifier of declaration features, Решение
 * КТС № 378): «ОКТ» for a component, «ЗПК» for the item's last one, as the declarant says which is last. (Filed in advance
 * under ТК ЕАЭС ст. 114 they are «ПКТ» and «ППК»: Sila records no declaration filed in advance.)
 */
export const componentFeature = (s: Pick<Shipment, "parts" | "partsLast">): "ОКТ" | "ЗПК" | undefined =>
  s.parts !== "several" ? undefined : s.partsLast ? "ЗПК" : "ОКТ";

/** The classification decision a file's components go under: its latest one on the file. */
export const partsDecision = (st: St, s: Shipment) => (s.parts === "several" ? docsOf(st, s, "CLASSDEC").at(-1) : undefined);

/**
 * The other files of the same item: the importer's files of components under a decision of the same number, oldest first
 * (each its own declaration, Решение КТС № 257, п. 41.5). The last component's declaration names their declarations
 * (box 40) and carries the item's totals over all of them (WORKPLAN 2.3, TR-03).
 */
export function componentFiles(st: St & Pick<State, "shipments">, s: Shipment): Shipment[] {
  const first = (x: Shipment) => { const d = partsDecision(st, x); return refKey(d ? decisionNumbers(st, d).at(-1) : undefined); };
  const no = first(s);
  if (!no) return [];
  return st.shipments
    .filter((x) => x.id !== s.id && x.importer === s.importer && x.parts === "several" && !isCancelled(x) && first(x) === no)
    .sort((x, y) => x.createdAt.localeCompare(y.createdAt) || x.id.localeCompare(y.id));
}

/** Box 40 of a component's declaration: the registration numbers of the declarations filed for the item's earlier
 * components (Решение КТС № 257, п. 41.8 пп. 8), those the files hold. */
export const earlierComponentDecls = (st: St & Pick<State, "shipments">, s: Shipment): string[] =>
  componentFiles(st, s).map(declarationNo).filter((n): n is string => !!n);
