// The carriage's own facts beyond its documents' rows (Анжелика's points, 14 December): the chain of carriers a change of
// truck on the way makes (КДПГ ст. 34–35), and one item shipped in parts under its classification decision (ТК ЕАЭС
// ст. 117; 289-ФЗ ст. 16, 103, 392). Each a fixed rule on the documents' confirmed fields.
import { docsOf, goodsLines } from "./engine";
import type { Bi } from "../i18n";
import { msg, renderBi, type Msg } from "./msg";
import { datesInOrder } from "./arrival";
import type { Check, Shipment, State } from "./types";

const b = (en: string, ru: string): Bi => ({ en, ru });

type St = Pick<State, "docs" | "orgs"> & Partial<Pick<State, "papers" | "people">>;

/** The legal forms a company's name carries, left out when one contract's carrier is matched to the next one's customer. */
const FORMS = new Set(["ооо", "ао", "пао", "зао", "оао", "ип", "тоо", "чуп", "уп", "llc", "ltd", "limited", "gmbh", "jsc", "inc", "co", "sp", "zoo", "as", "sa", "srl", "bv", "oy", "ab", "kft", "uab", "sia", "sro", "z", "oo"]);

/** A company's name as contracts write it, for matching: case, quotes, punctuation and its legal form apart. */
export const partyKey = (x?: string) => (x ?? "").toLowerCase().replace(/\./g, "").replace(/ё/g, "е").split(/[^\p{L}\p{N}]+/u).filter((w) => w && !FORMS.has(w)).join(" ");

export type ChainLink = { orderedBy: string; carriedBy: string; doc: string };

/**
 * The chain of carriers and intermediaries, from whoever ordered the carriage to the carrier that delivers, as the
 * contracts of carriage on the file name them: each contract's carrier is the next one's customer. `whole` once every
 * contract on the file joins the one chain; `loose`, those that don't.
 */
export function carrierChain(st: St, s: Shipment): { links: ChainLink[]; loose: ChainLink[]; whole: boolean } {
  const all = docsOf(st, s, "CARRCONTRACT").filter((d) => d.orderedBy?.trim() && d.carriedBy?.trim())
    .map((d) => ({ orderedBy: d.orderedBy!.trim(), carriedBy: d.carriedBy!.trim(), doc: d.id }));
  const carriers = new Set(all.map((l) => partyKey(l.carriedBy)));
  const starts = all.filter((l) => !carriers.has(partyKey(l.orderedBy)));
  const links: ChainLink[] = [];
  let at = starts.length === 1 ? starts[0] : undefined;
  while (at && !links.includes(at)) {
    links.push(at);
    const next = partyKey(at.carriedBy);
    at = all.find((l) => !links.includes(l) && partyKey(l.orderedBy) === next);
  }
  const loose = all.filter((l) => !links.includes(l));
  return { links, loose, whole: links.length > 0 && !loose.length };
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
  const path = (ls: ChainLink[]) => [ls[0].orderedBy, ...ls.map((l, i) => fuller(l.carriedBy, ls[i + 1]?.orderedBy))].join(" → ");
  if (c.whole) return { key: "carriers", label, state: "pass", docs,
    detail: renderBi(msg("check.carriers.whole", { path: { code: path(c.links) } })) };
  const pairs = [...c.links, ...c.loose].map((l) => `${l.orderedBy} → ${l.carriedBy}`).join("; ");
  return { key: "carriers", label, state: "fail", docs,
    detail: renderBi(msg("check.carriers.gap", { pairs: { code: pairs } })) };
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

const refKey = (x?: string) => (x ?? "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
const spaced = (c: string) => c.replace(/^(\d{4})(\d{2})(\d{3})(\d)$/, "$1 $2 $3 $4");

/**
 * Components of one item in several consignments, under customs' classification decision: the goods lines are under the
 * decision's code, the code one customs gives such decisions for, the goods within the decision's term, and the
 * specification of the components and the notification of planned supplies naming the decision on the file (ТК ЕАЭС
 * ст. 117; 289-ФЗ ст. 103, 392).
 */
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
  for (const d of [docsOf(st, s, "BOM").at(-1), docsOf(st, s, "PLANNOTICE").at(-1)]) {
    if (!d?.decisionNo?.trim()) continue;
    docs.push(d.id);
    if (refKey(d.decisionNo) !== refKey(dec.number)) fails.push(msg("check.parts.otherDecision", { doc: { doc: d.id }, named: { code: d.decisionNo.trim() }, ours: { code: dec.number } }));
  }
  const ctx = { st, s };
  if (fails.length || warns.length) return { key: "parts", label, state: fails.length ? "fail" : "warn", docs, detail: renderBi(msg("check.validity.pass", { certs: { list: [...fails, ...warns].map((m) => ({ msg: m })), join: "stop" } }), ctx) };
  return { key: "parts", label, state: "pass", docs,
    detail: renderBi(msg("check.parts.pass", { no: { code: dec.number }, code: { code: code ? spaced(code) : "" }, until: { date: dec.validUntil } })) };
}
