import { countOf, msg, renderBi, fragment, counted } from "./msg";
import { spellOut, spelled } from "./spell";
import { fmtDate, kwDay, kwDays } from "../format";
import { agenciesAct, agenciesOn, clock } from "./env";
import { type Bi, arFem, arN, lowerFirst, listIn, ruOf, lowerFirstRu } from "../i18n";
import { docOf, hasArrived, isDeclared, isOpen, landIn, measuresOn, RELEASED_BY, shipped, CHECK } from "./engine";
import { PERIODS } from "./periods";
import { DESK, type Desk, type DeskCheck, GERMPLASM, MEDICAL_DEVICES, PLAN_RULES, type Step, VET_POSTS } from "./desk";
export { PLAN_RULES } from "./desk";
import { approvedBody, DOC, GMARK_LIST2, HALAL_HS, MEAT_HS, onList, POSTS, VEHICLES } from "./catalog";
import { LIVE_ANIMALS } from "./regulation/lists";
import { agencyOwn } from "./gov";
import { docsOf } from "./regulation";
import { authoritiesOf, authority, authorityOf, type BodyId, bodyName, bodyOf, type Cite, cite, citeText, isFoodBy } from "./law";
import { dotted, lineOf } from "./tariff";
import { finalOutcome, type AgencyPath, type AgencySide, type ChecklistItem, type DocType, type Line, type Measure, type Org, type Outcome, type Shipment, type State } from "./types";

/** an agency as a sentence names it: in full, with the abbreviation it goes by (the Public Authority for Food and Nutrition (PAFN)) */
const called = (o: { name?: Bi; short: Bi }) => (!o.name || o.short.en === o.name.en || o.short.en.includes("(") ? o.short : { en: `${o.name.en} (${o.short.en})`, ar: o.name.ar });


// initials of a body spelled out the first time a text uses them (spell.ts)
const b = (en: string, ar: string, ru?: string): Bi => ({ en: spellOut(en), ar, ru });

// The agencies that approve goods besides customs see what is coming to them before it arrives: the files whose goods
// Kuwait's tariff sends to them, with their documents checked against the agency's own rules, so they can have
// mistakes corrected before the goods land, and plan the inspection so the importer and broker know what is coming.
// Their decisions (the warehouse release, the release itself) are made in their own systems; Sila carries the
// importer's request and records the decision with the agency's reference.
//
// PAFN: Ministerial Resolution 6/2023 on imported food (in force 1 Sep 2023): documents (Art. 15, 18–27), inspection
// (Art. 29–31), the path by risk (Art. 1, 6, 32), samples and the lab (Art. 34–42), temporary release (Art. 46, 49, 56),
// seizure grounds (Art. 54).
// PAI: the Kuwait Conformity Assurance Scheme (KUCAS) guidelines: the inspection report from an approved body before
// shipment, the technical evaluation behind it (2 years; 3 for CB reports), clearance approval on documents or local
// inspection and testing, temporary clearance while tests run, exemptions.

export { bodyOf } from "./law";

/**
 * How a body checks and decides on the goods it approves: its desk (desk.ts), the one model every desk runs on. An
 * agency put on Sila before its desk was written (OWN) sees the files that reach it, asks for what it needs, and
 * records the release or refusal its own system decided, with its reference.
 */
type Regime = Omit<Desk, "scheme"> & { scheme: Desk["scheme"] | "own" };
const OWN: Regime = {
  scheme: "own", desk: b("Release", "الإفراج", "Открытие документа"), uses: ["AGENCY"], certificates: [], bookOnDocuments: true, measures: false, decreeLines: false, paths: {}, plan: [], checks: [],
  onDocuments: b("Decided in its own system.", "يُبتّ فيها في نظامها.", "Решается в его собственной системе."),
  outcomes: { released: { name: b("Released", "أُفرج عنها", "Выпущено"), final: true }, refused: { name: b("Refused", "مرفوضة", "Отклонено"), final: true } },
  decides: (o) => ({ en: `${called(o).en} decides on the declaration in its own system.`, ar: `تبتّ ${called(o).ar} في البيان في نظامها.`, ru: `${ruOf(called(o))} принимает решение по декларации в своей системе.` }),
};
/** An agency's desk: by the authority it is, whatever its record's id; OWN for an agency without one. */
export const regimeOf = (o?: Pick<Org, "id" | "agencies">): Regime | undefined => (o?.agencies?.length ? DESK[authority(o)] ?? OWN : undefined);

/** Another body's permits and approvals an agency's rules may name (PAAF's permit for fish PAFN releases): read on the file it is asked on (gov.ts lawAsks), not the agency's own certificates. */
const PERMITS: DocType[] = ["PAAF", "TYPE", "CHEM", "MOH", "COC", "FOOD", "AGENCY"];
/** What each agency approves and looks at in a file, and how it checks the goods at the port. */
const approves = (o: Pick<Org, "id" | "agencies">) => (Object.keys(RELEASED_BY) as DocType[]).filter((t) => RELEASED_BY[t] === bodyOf(o));
const SCOPES = new Map<string, ReturnType<typeof scopeOf>>();
export const agencyScope = (o: Pick<Org, "id" | "agencies">) => {
  // (it follows from the body alone: worked out once per body, as every view of a file asks it per document)
  const k = `${o.id}|${o.agencies?.join(",") ?? ""}`;
  if (!SCOPES.has(k)) SCOPES.set(k, scopeOf(o));
  return SCOPES.get(k);
};
function scopeOf(o: Pick<Org, "id" | "agencies">) {
  const r = regimeOf(o);
  // a body without its own scheme here reads its own permits and certificates (gov.ts)
  // with every document its requirements ask of a file (regulation/requirements.ts): PAFN reads the temperature records,
  // PAAF's permit for fish, the Sudan-dye certificate and the CITES permit for caviar as well as its health certificate
  const law = docsOf(authority(o)).filter((t) => t !== "INV" && t !== "PL" && !PERMITS.includes(t));
  if (!r) return undefined;
  const certificates = r.scheme === "own" ? agencyOwn(o) : [...new Set([...r.certificates, ...law])];
  // what it reads: its certificates, and every other document its desk takes (EPA's release takes the bill of lading)
  return { approves: approves(o), certificates, reads: [...new Set([...certificates, ...r.uses])], paths: Object.keys(r.paths) as AgencyPath[] };
}

/** The plan for the goods on arrival, in the agency's own terms. */
export const pathName = (o: Pick<Org, "id" | "agencies">, p: AgencyPath) => regimeOf(o)?.paths[p] ?? b(p, p);
/** A day and place to expect: always for food (the visual inspection is at the port too); for KUCAS goods unless cleared on documents. */
export const needsBooking = (o: Pick<Org, "id" | "agencies">, p: AgencyPath) => p !== "documents" || (regimeOf(o)?.bookOnDocuments ?? true);
export const bookingKind = (p: AgencyPath): "sample" | "inspection" => (p === "sample" ? "sample" : "inspection");

export const BOOKING: Record<"sample" | "inspection", Bi> = { sample: b("Sampling", "أخذ العينات", "Отбор проб"), inspection: b("Inspection", "المعاينة", "Досмотр") };

/** Where the agency checks the goods: the importer's warehouse is the other choice, for goods released under undertaking. */
export const PLACES: Bi[] = [b("Port inspection yard", "ساحة المعاينة في الميناء", "Площадка досмотра в порту"), b("Importer's warehouse", "مستودع المستورد", "Склад импортера")];

export { APPROVED_BODIES, approvedBody } from "./catalog";

/** The goods lines as the invoice gives them, or the file's own until it arrives. */
const linesOf = (st: Pick<State, "docs">, s: Shipment): Line[] => docOf(st, s, "INV")?.lines ?? s.lines;
const hs6 = (hs: string) => hs.replace(/\D/g, "").slice(0, 6);
/** A sentence carried into another, its first word lower-cased: never a number or a code ("BV-ES-26-1187 was used"). */
const lc = lowerFirst;

/** The agencies Kuwait's tariff names for a file's goods, by KGAC's numbers. */
export function agenciesOf(st: Pick<State, "docs">, s: Shipment): number[] {
  const fromLines = linesOf(st, s).flatMap((l) => lineOf(l.hs)?.agencies ?? []);
  const fromItems = s.checklist.flatMap((i) => i.agencies ?? []);
  return [...new Set([...fromLines, ...fromItems])];
}

/** The file needs this agency: one of its goods lines, or an approval on its checklist, is the agency's. */
// (a document another body asked for is that body's question, not this agency's goods)
export const forAgency = (st: Pick<State, "docs">, s: Shipment, o?: Org) =>
  agenciesOn() && !!o?.agencies && (agenciesOf(st, s).some((a) => o.agencies!.includes(a)) || agencyLines(st, s, o).length > 0
    || s.checklist.some((i) => agencyScope(o)?.approves.includes(i.type) && (!i.question || s.customs.questions.find((q) => q.id === i.question)?.org === o.id)));

/**
 * The bodies whose release the file's goods need besides customs, one per authority: the agencies on Sila the file
 * reaches, and each other body the tariff names for its goods (CCL Art. 24: restricted goods are released only on the
 * competent authority's approval), whether or not it works on Sila.
 */
export function deciders(st: Pick<State, "docs" | "orgs">, s: Shipment): { id: string; org?: Org; name: Bi }[] {
  // (none in the MVP: no agency on Sila, and what a body decides after the filing isn't Sila's to know)
  if (!agenciesOn()) return [];
  const onSila = Object.values(st.orgs).filter((o) => o.kind === "agency" && !o.removed && forAgency(st, s, o));
  const theirs = new Set(onSila.map((o) => authority(o)));
  const others = authoritiesOf(agenciesOf(st, s)).filter((id) => !theirs.has(id)).map((id) => {
    const o = Object.values(st.orgs).find((x) => x.kind === "agency" && !x.removed && authority(x) === id);
    return { id, org: o, name: o?.short ?? bodyName(id as BodyId) };
  });
  return [...onSila.map((o) => ({ id: authority(o), org: o, name: o.short })), ...others];
}

/** What a decision that doesn't end the desk's part means for the goods meanwhile. */
const HELD: Partial<Record<Outcome, Bi>> = {
  temporary: b("Under the undertaking the goods may not be sold or used until the results are in.", "وبموجب التعهد لا يجوز بيع البضاعة أو استعمالها حتى صدور النتائج.", "По обязательству товары нельзя продавать или использовать до получения результатов."),
  released: b("The goods stay in the licensed warehouse, not sold or circulated, until the permission to circulate.", "وتبقى البضاعة في المستودع المرخص دون بيع أو تداول حتى تصريح التداول.", "Товары остаются на лицензированном складе, не продаются и не поступают в оборот до разрешения на оборот."),
  quarantine: b("The animals stay in the veterinary quarantine for the incubation period, for the tests.", "وتبقى الحيوانات في المحجر البيطري طوال فترة الحضانة لإجراء الفحوص.", "Животные остаются в ветеринарном карантине на инкубационный период для испытаний."),
  treat: b("The goods stay held until they are treated, within a week of the written notice.", "وتبقى البضاعة محتجزة حتى معالجتها خلال أسبوع من الإخطار الكتابي.", "Товары задерживаются до обработки в течение недели с письменного уведомления."),
  retest: b("The goods stay held until the results.", "وتبقى البضاعة محتجزة حتى صدور النتائج.", "Товары задерживаются до получения результатов."),
};

/** A body's decision on the goods as the file holds it, and who put it there. */
export type Decision = { kind: Outcome; ref?: string; on: string; at: string; by: string; org: string; note?: string; from: "desk" | "record" | "release" };
/**
 * A body's decision on the goods: recorded by the broker or the importer from its notice, or by the body on its desk where
 * it works on Sila; the later record stands (its release on the file, however it came, where neither is).
 */
export function decisionOf(st: Pick<State, "docs">, s: Shipment, x: { id: string; org?: { id: string } }): Decision | undefined {
  const desk = x.org ? s.agencies?.[x.org.id]?.outcome : undefined, mine = s.after?.[`decision:${x.id}`];
  if (desk && (!mine || desk.at >= mine.at)) return { kind: desk.kind, ref: desk.ref, on: desk.at, at: desk.at, by: desk.by, org: x.org!.id, note: desk.note, from: "desk" };
  if (mine) return { kind: mine.kind ?? "released", ref: mine.ref, on: mine.on, at: mine.at, by: mine.by, org: mine.org, note: mine.note, from: "record" };
  const it = s.checklist.find((i) => !!i.doc && !!RELEASED_BY[i.type] && authorityOf(RELEASED_BY[i.type]!) === x.id), doc = it ? st.docs[it.doc!] : undefined;
  return doc ? { kind: "released", ref: doc.number, on: doc.at, at: doc.at, by: doc.person ?? "", org: doc.submittedBy ?? "", from: "release" } : undefined;
}

/**
 * Who decides on the goods after the declaration, one line per body: each in its own system (PAFN's Imported Food
 * Department takes the original health certificate). Who opens an agency's transaction is the importer's or its
 * broker's business there, so the wording stays neutral on it.
 */
export function agencyDecides(st: Pick<State, "docs" | "orgs">, s: Shipment): Bi {
  // a body that recorded its decision from its system: what it decided, with its reference; a re-test or a release under
  // undertaking keeps the goods held until the results
  const lines = deciders(st, s).map((d): Bi => {
    const out = decisionOf(st, s, d);
    if (!out) return (d.org ? regimeOf(d.org) ?? OWN : OWN).decides({ short: d.name, name: d.org?.name }, s);
    const what = outcomeName(d.org, out.kind);
    const then = finalFor(d.org, out.kind) ? undefined : HELD[out.kind] ?? HELD.retest!;
    return { en: `${called({ short: d.name, name: d.org?.name }).en} decided: ${lowerFirstBi(what).en} (${out.ref}).${then ? ` ${then.en}` : ""}`, ar: `قرّرت ${d.name.ar}: ${what.ar} (${out.ref}).${then ? ` ${then.ar}` : ""}`, ru: `${ruOf(called({ short: d.name, name: d.org?.name }))} решил(а): ${lowerFirstRu(ruOf(what))} (${out.ref}).${then ? ` ${ruOf(then)}` : ""}` };
  });
  return { en: lines.map((x) => x.en).join(" "), ar: lines.map((x) => x.ar).join(" ") };
}

/** The files an agency sees: ones that reached it before arrival (policy: atAgency), not cancelled, with goods it approves. */
export const agencyFiles = (st: State, o: Org) => st.shipments.filter((s) => s.customs.shared && !!s.customs.agencies?.includes(o.id) && !s.cancelled && forAgency(st, s, o));

/** The goods lines that need the agency (all of them for KUCAS goods the tariff lists under a decree). */
export function agencyLines(st: Pick<State, "docs">, s: Shipment, o: Org) {
  return linesOf(st, s).filter((l) => { const kw = lineOf(l.hs); return (kw?.agencies ?? []).some((a) => o.agencies?.includes(a)) || (!!regimeOf(o)?.decreeLines && kw?.decree !== undefined); });
}

/** The checklist items the agency approves, and the certificates it looks at, in that order. */
export function agencyItems(s: Shipment, o: Org) {
  const a = agencyScope(o);
  if (!a) return { approvals: [], certificates: [] };
  const approvals = s.checklist.filter((i) => a.approves.includes(i.type) || (i.type === "AGENCY" && i.agencies?.some((x) => o.agencies?.includes(x))));
  const certificates = s.checklist.filter((i) => a.certificates.includes(i.type));
  return { approvals, certificates };
}

/** How many days before arrival a desk gets a file at the latest: the number its head set, else the default. */
export const backstopDays = (o: Pick<Org, "backstop">) => o.backstop?.days ?? PERIODS.agencyBackstopDays;

/**
 * A desk gets the file at whichever comes first: the goods ship (a transport document is on the file), every document
 * it uses is in and has passed Sila's checks (the invoice, the packing list, its approvals and the certificates it
 * reads), or its head's number of days before arrival. Until then the documents are the trade's to put right.
 */
export function agencyDue(s: Shipment, o: Org): boolean {
  if (shipped(s)) return true;
  const { approvals, certificates } = agencyItems(s, o);
  const used = [...s.checklist.filter((i) => (i.type === "INV" || i.type === "PL") && !i.question), ...approvals, ...certificates];
  if (used.length && used.every((i) => i.state === "checked")) return true;
  return !!s.eta && kwDays(s.eta, clock()) <= backstopDays(o);
}

/** When the desk gets the file, in words for the importer and its broker. */
export const agencyWhen = (o: Org): Bi => {
  const n = backstopDays(o);
  return spelled(fragment(msg("agencyRules.agencyWhen.1", { o: { text: o.short }, count: counted("day", n) })));
};

/** The agency's own approval on the file (food release, conformity certificate) already issued: nothing left to plan. */
export function releaseOf(s: Shipment, o: Org) {
  const { approvals } = agencyItems(s, o);
  return approvals.length > 0 && approvals.every((i) => !isOpen(i)) ? approvals[0] : undefined;
}

/**
 * A file the agency still acts on: live, its goods not decided by the agency, and its own approval not issued yet. Its
 * desk's open files, and written on each file for the counts by post (server: core/rows.ts).
 */
export const agencyLive = (s: Shipment, o: Org) => {
  const out = s.agencies?.[o.id]?.outcome;
  return !s.cancelled && !(out && finalFor(o, out.kind)) && !releaseOf(s, o) && !s.after?.[`decision:${authority(o)}`];
};

/** The agency plans the goods' arrival on Sila (its scheme is written here); any other body decides in its own system. */
export const agencyPlans = (o: Pick<Org, "id" | "agencies">) => (agencyScope(o)?.paths.length ?? 0) > 0;

/**
 * Where a file sits on the agency's desk: still to check (and plan, for an agency that plans), checked (and planned),
 * or decided. A body that doesn't plan on Sila is done with a file before arrival once its documents are checked.
 */
export function deskTab(s: Shipment, o: Org, now = clock()): "todo" | "planned" | "finished" {
  if (!agencyLive(s, o)) return "finished";
  // only viewing on Sila: by where the goods stand (arriving, arrived), until its decision is on the file
  if (!agenciesAct()) return hasArrived(s, now) ? "planned" : "todo";
  const side = s.agencies?.[o.id];
  return side?.checked && (side.plan || !agencyPlans(o)) ? "planned" : "todo";
}

/** The agencies working on an approval on the file (its documents checked, or a plan made). */
export function sidesFor(st: Pick<State, "orgs">, s: Shipment, it: ChecklistItem): { o: Org; side: AgencySide }[] {
  return Object.entries(s.agencies ?? {}).flatMap(([id, side]) => {
    const o = st.orgs[id];
    // its approvals, and the certificates of its own it reads (the inspection report, the health certificate)
    const a = o && agencyScope(o);
    const mine = o && (a?.approves.includes(it.type) || (it.type !== "COO" && a?.certificates.includes(it.type)) || (it.type === "AGENCY" && it.agencies?.some((x) => o.agencies?.includes(x))));
    return mine && (side.checked || side.booked || side.plan) ? [{ o, side }] : [];
  });
}

// ------------------------------------------------------------------ PAFN: how risky the food is

/** Resolution 6/2023's risk classes (Art. 1), and "unset" for a food its examples don't name: PAFN's system sets its path (Art. 32). */
export type Risk = "high" | "medium" | "low" | "unset";
export const RISK: Record<Risk, Bi> = { high: b("High risk", "عالية الخطورة", "Высокий риск"), medium: b("Medium risk", "متوسطة الخطورة", "Средний риск"), low: b("Low risk", "منخفضة الخطورة", "Низкий риск"), unset: b("Risk set in the system of the Public Authority for Food and Nutrition (PAFN)", "الخطورة يحددها نظام الهيئة", "Риск установлен в системе Государственного управления по продовольствию и питанию (PAFN)") };

/**
 * By type, as Resolution 6/2023 Art. 1 names the classes, by example: high, meat of all kinds and their products, birds,
 * poultry, fish, dairy and its products; medium, fruit and vegetables of all kinds, fresh, processed, frozen or chilled,
 * chocolate, pasteurised milk; low, soft drinks, fats and oils, sweets, dry grains and pulses. A kind it doesn't name
 * gets no class here.
 */
function riskByType(hs: string, desc?: string): { risk: Risk; kind: Bi } {
  const c = hs.replace(/\D/g, "");
  if (/^0401/.test(c) && /pasteuri[sz]ed/i.test(desc ?? "")) return { risk: "medium", kind: b("pasteurised milk", "اللبن المبستر", "пастеризованное молоко") };
  if (/^(02|03|040[1-6]|160[1-5])/.test(c)) return { risk: "high", kind: b("meat, poultry, fish or dairy", "لحوم أو دواجن أو أسماك أو ألبان", "мясо, птица, рыба или молочная продукция") };
  if (/^(0713|100[1-8])/.test(c)) return { risk: "low", kind: b("dry grains and pulses", "الحبوب والبقول الجافة", "сухие зерновые и бобовые") };
  if (/^(07|08|20)/.test(c) && !/^(0801|0802)/.test(c)) return { risk: "medium", kind: b("fruit and vegetables", "الخضروات والفواكه", "фрукты и овощи") };
  if (/^1806/.test(c)) return { risk: "medium", kind: b("chocolate", "الشوكولاتة", "шоколад") };
  if (/^15/.test(c)) return { risk: "low", kind: b("fats and oils", "الدهون والزيوت", "жиры и масла") };
  if (/^1704/.test(c)) return { risk: "low", kind: b("sweets", "السكاكر", "сладости") };
  if (/^2202/.test(c)) return { risk: "low", kind: b("soft drinks", "المشروبات الغازية", "безалкогольные газированные напитки") };
  return { risk: "unset", kind: b("a food Art. 1 names no risk class for", "غذاء لا تسمي له المادة 1 درجة خطورة", "продукт, для которого ст. 1 не называет класса риска") };
}

/** Whether the importer has brought this product (its 6-digit code) in before, on record. */
function importedBefore(st: Pick<State, "orgs" | "shipments" | "docs">, s: Shipment, l: Line) {
  const imp = st.orgs[s.importer];
  return new Set([...(imp?.imported ?? []), ...st.shipments.filter((x) => x.importer === s.importer && x.id !== s.id && x.createdAt < s.createdAt && isDeclared(x)).flatMap((x) => linesOf(st, x).map((y) => hs6(y.hs)))]).has(hs6(l.hs));
}

/**
 * A line's risk as Resolution 6/2023 sets it: high whatever the food when it is imported for the first time (Art. 6.1)
 * or its records show repeated non-compliance (Art. 6.2: more than one consignment from this supplier refused by PAFN
 * on record); otherwise by its type (Art. 1).
 */
export function lineRisk(st: Pick<State, "orgs" | "shipments" | "docs">, s: Shipment, l: Line, o: Pick<Org, "id">): { risk: Risk; reason: Bi } {
  const t = riskByType(l.hs, l.desc.en);
  const imp = st.orgs[s.importer], exp = st.orgs[s.exporter];
  const failed = refusals(st, s.exporter, o.id);
  const raised = [
    ...(importedBefore(st, s, l) ? [] : [b(`first import by ${imp?.short.en ?? "the importer"}`, `أول استيراد لـ${imp?.short.ar ?? "المستورد"}`, `первый ввоз: ${imp ? ruOf(imp.short) : "импортер"}`)]),
    ...(failed.length > 1 ? [b(`${failed.length} consignments from ${exp?.short.en ?? "the supplier"} refused, the last on ${de(failed[0].at)}`, `رُفضت ${countOf("shipment", failed.length).ar} من ${exp?.short.ar ?? "المورد"}، آخرها في ${da(failed[0].at)}`, `Отклонено партий от ${exp ? ruOf(exp.short) : "поставщика"}: ${failed.length}, последняя — ${dr(failed[0].at)}`)] : []),
  ];
  return raised.length ? { risk: "high", reason: b(raised.map((x) => x.en).join("; "), raised.map((x) => x.ar).join("؛ ")) } : { risk: t.risk, reason: t.kind };
}

// ------------------------------------------------------------------ measures and outcomes

/**
 * A supplier's consignments the agency refused, newest first: its whole record on Sila. Resolution 6/2023 Art. 6 makes
 * high risk the foods whose record shows repeated non-conformity, and sets no period.
 */
export const refusals = (st: Pick<State, "orgs">, exporter: string, org: string) =>
  (st.orgs[exporter]?.refused ?? []).filter((r) => r.org === org).sort((x, y) => y.at.localeCompare(x.at));

/** Whether an agency's rules provide precautionary measures on products (PAFN Resolution 6/2023 Art. 57–58). */
export const takesMeasures = (o?: Pick<Org, "id" | "agencies">) => !!regimeOf(o)?.measures;

/** The outcomes an agency decides in its own system (PAFN Art. 40–42, 47, 50; KUCAS), recorded on the file. */
export const outcomesOf = (o?: Pick<Org, "id" | "agencies">) => Object.keys(regimeOf(o)?.outcomes ?? {}) as Outcome[];
const OUTCOME_WORDS: Record<Outcome, Bi> = { released: b("Released", "أُفرج عنها", "Выпущено"), temporary: b("Released under undertaking", "إفراج مؤقت بتعهد", "Выпущено под обязательство"), retest: b("Further testing", "اختبارات إضافية", "Дополнительные испытания"), reexport: b("Refused: re-export", "مرفوضة: إعادة التصدير", "Отклонено: обратный вывоз"), destroy: b("Refused: destruction", "مرفوضة: الإتلاف", "Отклонено: уничтожение"), refused: b("Refused", "مرفوضة", "Отклонено"),
  quarantine: b("Held in quarantine", "محجوزة في المحجر", "Задержано в карантине"), treat: b("Treatment", "المعالجة", "Обработка"), circulation: b("Permitted to circulate", "صُرّح بتداولها", "Разрешено к обороту") };
export const outcomeName = (o: Pick<Org, "id" | "agencies"> | undefined, k: Outcome): Bi => regimeOf(o)?.outcomes[k]?.name ?? OUTCOME_WORDS[k];
/**
 * The decision ends the desk's part on the goods: by its own law (the Ministry of Health's release to the licensed
 * warehouse leaves the permission to circulate to come), else as the kind reads (a hold or a re-test doesn't).
 */
export const finalFor = (o: Pick<Org, "id" | "agencies"> | undefined, k: Outcome) => regimeOf(o)?.outcomes[k]?.final ?? finalOutcome(k);
/** The same two, by the body (its authority) whether or not it works on Sila: its law says what a decision means. */
export const outcomeAt = (body: string, k: Outcome): Bi => DESK[body]?.outcomes[k]?.name ?? OUTCOME_WORDS[k];
export const finalAt = (body: string, k: Outcome) => DESK[body]?.outcomes[k]?.final ?? finalOutcome(k);
export const isRefusal = (k: Outcome) => k === "reexport" || k === "destroy" || k === "refused";

const lowerFirstBi = (x: Bi): Bi => ({ en: lowerFirst(x.en), ar: x.ar });
const lower = (x: Bi): Bi => ({ en: lowerFirst(x.en), ar: x.ar });
/** A measure in words: "Every consignment of dried chillies from India is sampled for aflatoxins". */
export function measureText(st: Pick<State, "orgs">, m: Measure): Bi {
  const exp = m.exporter ? st.orgs[m.exporter]?.short : undefined;
  const where = exp ?? (m.country ? landIn(m.country) : b("any country", "أي بلد", "любая страна"));
  const p = lower(m.product);
  return m.action === "ban"
    ? spelled(renderBi(msg("agencyRules.measureText.1", { p: { text: p }, where: { text: where }, hazard: { text: m.hazard } })))
    : spelled(renderBi(msg("agencyRules.measureText.2", { p: { text: p }, where: { text: where }, hazard: { text: m.hazard } })));
}

/** The measures in force on a file's goods (engine.ts measuresOn), of one agency where named. */
export const measuresFor = (st: Pick<State, "docs" | "measures">, s: Shipment, org?: string): Measure[] => measuresOn(st, s).filter((m) => !org || m.org === org);

// ------------------------------------------------------------------ PAI: the KUCAS class

/** Process products (batch-made: chemicals, paints, cement, steel, ceramics, tissue, melamine) are sampled often; the rest seldom. */
export function kucasClass(hs: string): "process" | "non_process" {
  return /^(25|27|32|34|38|3924|48|69|72|73)/.test(hs.replace(/\D/g, "")) ? "process" : "non_process";
}
export const CLASS: Record<"process" | "non_process", Bi> = { process: b("Process product: sampled often", "منتج تصنيع دفعات: يُسحب منه عينات كثيراً", "Продукция технологического процесса: частый отбор проб"), non_process: b("Non-process product: sampled now and then", "منتج غير دفعي: يُسحب منه عينات أحياناً", "Прочая продукция: выборочный отбор проб") };

// ------------------------------------------------------------------ the checks

/** `fixed`: a corrected document can put it right (not so for the goods themselves, such as their shelf life). */
export type AgencyCheck = { key: string; label: Bi; state: "pass" | "warn" | "fail" | "pending"; detail: Bi; rule: Bi; cite: Cite[]; doc?: DocType; fixed?: false };

const de = (iso?: string) => (iso ? fmtDate(iso, "en") : ""), da = (iso?: string) => (iso ? fmtDate(iso, "ar") : ""), dr = (iso?: string) => (iso ? fmtDate(iso, "ru") : "");
/** Resolution 6/2023's articles, as the corpus holds them (the Arabic text, as gazetted) */
const art6 = (...a: string[]): Cite[] => cite("pafn-res-6-2023", ...a);
const res = (...a: string[]) => citeText(art6(...a));
/** the KUCAS guidelines' sections */
const ks = (...sec: string[]) => cite("kucas-guidelines", ...sec);
/** a check's legal basis: the citations, and the same in words */
const by = (cs: Cite[]) => ({ cite: cs, rule: citeText(cs) });
const waiting = (d: Bi): Bi => b(`Waiting for the ${d.en.toLowerCase()}`, `بانتظار ${d.ar}`, `Ожидается: ${lowerFirstRu(ruOf(d))}`);

function pafnChecks(st: State, s: Shipment, o: Org): AgencyCheck[] {
  const pl = docOf(st, s, "PL"), hc = docOf(st, s, "HEALTH");
  // food lines by their HS codes; a packing list that gives no code for a line counts it as food when the file's goods are
  const isFood = (hs: string) => isFoodBy(lineOf(hs)?.agencies ?? []);
  const fileFood = linesOf(st, s).some((l) => isFood(l.hs));
  const food = (pl?.lines ?? linesOf(st, s)).filter((l) => (l.hs ? isFood(l.hs) : fileFood));
  const out: AgencyCheck[] = [];
  // the packing list gives each item's batch and expiry
  const missing = food.filter((l) => !l.batch || !l.expires);
  out.push({ key: "pl", doc: "PL", ...by(art6("15", "54.1")), label: b("Packing list gives each item's batch and expiry", "قائمة التعبئة تذكر تشغيلة كل صنف وتاريخ انتهائه", "В упаковочном листе указаны партия и срок годности каждой позиции"),
    ...(!pl ? { state: "pending" as const, detail: waiting(b("Packing list", "قائمة التعبئة", "Упаковочный лист")) }
      : missing.length ? { state: "fail" as const, detail: spelled(renderBi(msg("agencyRules.noBatchExpiry", { items: { list: missing.map((l) => ({ text: l.desc })) } }))) }
        : { state: "pass" as const, detail: spelled(renderBi(msg("agencyRules.itemsBatches", { count: counted("item", food.length), batches: { list: food.map((l) => l.batch ?? "").map((x) => ({ code: x })), join: "bare" } }))) }) });
  // the health certificate covers the batches on the packing list
  const batches = food.map((l) => l.batch).filter(Boolean) as string[];
  const uncovered = hc?.covers?.batches ? batches.filter((x) => !hc.covers!.batches!.includes(x)) : [];
  out.push({ key: "hc-match", doc: "HEALTH", ...by(art6("19", "54.2")), label: b("Health certificate covers the goods and their batches", "الشهادة الصحية تشمل البضائع وتشغيلاتها", "Санитарный сертификат охватывает товары и их партии"),
    ...(!hc ? { state: "pending" as const, detail: waiting(b("Health certificate", "الشهادة الصحية", "Санитарный сертификат")) }
      // a certificate that names no batches can't be matched to the packing list's: nothing passes on an empty field
      : batches.length && !hc.covers?.batches?.length ? { state: "warn" as const, detail: b("Lists no batch numbers, so it can't be matched to the goods on the packing list", "لا تذكر أرقام التشغيلات، فلا يمكن مطابقتها بالبضاعة في قائمة التعبئة", "Номера партий не указаны, поэтому его нельзя сопоставить с товарами в упаковочном листе") }
      : uncovered.length ? { state: "fail" as const, detail: b(`Doesn't cover batch ${listIn(uncovered, "en", { and: false })} on the packing list`, `لا تشمل التشغيلة ${listIn(uncovered, "ar", { and: false })} المذكورة في قائمة التعبئة`, `Не распространяется на партию ${listIn(uncovered, "ru", { and: false })} из упаковочного листа`) }
        : { state: "pass" as const, detail: b(`${hc.number} · ${hc.covers?.packages ?? "all"} packages`, `${hc.number} · ${hc.covers?.packages == null ? "كل الطرود" : `الطرود ${hc.covers.packages}`}`, `${hc.number} · мест: ${hc.covers?.packages ?? "все"}`) }) });
  // it can be verified with the authority that issued it
  out.push({ key: "hc-verify", doc: "HEALTH", ...by(art6("19", "54.3")), label: b("Health certificate can be verified with the issuing authority", "يمكن التحقق من الشهادة الصحية لدى الجهة المصدرة", "Санитарный сертификат можно проверить у выдавшего органа"),
    ...(!hc ? { state: "pending" as const, detail: waiting(b("Health certificate", "الشهادة الصحية", "Санитарный сертификат")) }
      : hc.verifyRef ? { state: "pass" as const, detail: b(`${hc.issuingBody?.en ?? "Issuing authority"}: ${hc.verifyRef}`, `${hc.issuingBody?.ar ?? "الجهة المصدرة"}: ${hc.verifyRef}`, `${hc.issuingBody ? ruOf(hc.issuingBody) : "Выдавший орган"}: ${hc.verifyRef}`) }
        : { state: "fail" as const, detail: b("No reference number or QR code to verify it with the authority that issued it", "لا رقم مرجعي ولا رمز QR للتحقق منها لدى الجهة التي أصدرتها", "Нет номера или QR-кода для проверки у выдавшего органа") }) });
  // issued after the goods were made and before they shipped
  const made = hc?.produced ?? food.map((l) => l.produced).filter(Boolean).sort().pop();
  // (a certificate still being entered may have no date yet: nothing to compare)
  const early = hc?.date && made && kwDay(hc.date) < kwDay(made), late = hc?.date && !!s.etd && kwDay(hc.date) > kwDay(s.etd);
  out.push({ key: "hc-dates", doc: "HEALTH", ...by(art6("19", "54.4", "54.5")), label: b("Health certificate issued after production and before shipping", "الشهادة الصحية صادرة بعد الإنتاج وقبل الشحن", "Санитарный сертификат выдан после производства и до отгрузки"),
    ...(!hc ? { state: "pending" as const, detail: waiting(b("Health certificate", "الشهادة الصحية", "Санитарный сертификат")) }
      : early ? { state: "fail" as const, detail: spelled(renderBi(msg("agencyRules.issuedBeforeMade", { at: { date: hc.date }, made: { date: made } }))) }
        : late ? { state: "fail" as const, detail: spelled(renderBi(msg("agencyRules.issuedAfterShipped", { at: { date: hc.date }, etd: { date: s.etd! } }))) }
          : { state: "pass" as const, detail: b(`Issued ${de(hc.date)}; produced by ${de(made)}; shipped ${de(s.etd)}`, `صدرت ${da(hc.date)}؛ الإنتاج حتى ${da(made)}؛ الشحن ${da(s.etd!)}`, `Выдан ${dr(hc.date)}; произведено до ${dr(made)}; отгружено ${dr(s.etd)}`) }) });
  // meat, poultry and animal-origin ingredients: a halal certificate
  if (food.some((l) => onList(HALAL_HS, l.hs))) {
    const halal = docOf(st, s, "HALAL");
    out.push({ key: "halal", doc: "HALAL", ...by(art6("23", "26", "54.7", "54.8")), label: b("Halal certificate from an Islamic body Kuwait accredits", "شهادة حلال من جهة إسلامية معتمدة في الكويت", "Сертификат халяль от исламской организации, аккредитованной в Кувейте"),
      ...(halal ? { state: "pass" as const, detail: b(halal.number, halal.number) } : { state: "pending" as const, detail: waiting(b("Halal certificate", "شهادة الحلال", "Сертификат халяль")) }) });
  }
  // shelf life left when the goods land
  const dated = food.filter((l) => l.expires);
  if (pl && dated.length) {
    // on arrival, or from today while the arrival date isn't known
    const short = dated.map((l) => ({ l, left: kwDays(l.expires!, s.eta ?? new Date(clock()).toISOString()) })).sort((a, c) => a.left - c.left)[0];
    out.push({ key: "shelf", doc: "PL", fixed: false, ...by(art6("17", "31")), label: b("Shelf life left on arrival", "مدة الصلاحية المتبقية عند الوصول", "Остаточный срок годности при прибытии"),
      state: short.left <= 0 ? "fail" : "pass",
      detail: short.left <= 0 ? b(`${short.l.desc.en} expires before it arrives (${de(short.l.expires)})`, `${short.l.desc.ar} تنتهي صلاحيته قبل الوصول (${da(short.l.expires)})`, `Срок годности «${ruOf(short.l.desc)}» истекает до прибытия (${dr(short.l.expires)})`)
        : b(`${short.l.desc.en} has ${countOf("day", short.left).en} of shelf life left on arrival${dated.length > 1 ? "; the rest longer" : ""}`, `${short.l.desc.ar}: ${arN(short.left, ["يوم واحد متبقٍ", "يومان متبقيان", "أيام متبقية", "يوماً متبقياً"])} من الصلاحية عند الوصول${dated.length > 1 ? "، والبقية أطول" : ""}`, `Для «${ruOf(short.l.desc)}» при прибытии останется ${ruOf(countOf("day", short.left))} срока годности${dated.length > 1 ? "; для остального — больше" : ""}`) });
  }
  // a precautionary measure on the goods: imports suspended, or every consignment sampled
  const ms = measuresFor(st, s, o.id);
  const ban = ms.find((m) => m.action === "ban");
  out.push({ key: "measure", fixed: false, ...by(art6("57", "58")), label: b("Goods not under a precautionary measure", "البضاعة غير خاضعة لإجراء احترازي", "Товары не подпадают под меру предосторожности"),
    state: ban ? "fail" : ms.length ? "warn" : "pass",
    detail: ms.length ? b(ms.map((m) => `${measureText(st, m).en} (${m.ref})`).join("; "), ms.map((m) => `${measureText(st, m).ar} (${m.ref})`).join("؛ ")) : b("No measure on these goods or their origin", "لا إجراء على هذه البضاعة أو منشئها", "Мер в отношении этих товаров или их происхождения нет") });
  return out;
}

function paiChecks(st: State, s: Shipment, o: Org): AgencyCheck[] {
  const r = docOf(st, s, "KTIR");
  const lines = agencyLines(st, s, o);
  const out: AgencyCheck[] = [];
  const name = b("Technical inspection report", "تقرير الفحص الفني", "Отчет о технической инспекции");
  out.push({ key: "tir", doc: "KTIR", ...by(ks("1", "3")), label: b("Inspection report from a PAI-approved body", "تقرير فحص من جهة معتمدة لدى الهيئة العامة للصناعة", "Отчет об инспекции от органа, одобренного PAI"),
    ...(!r ? { state: "pending" as const, detail: waiting(name) }
      : approvedBody(r.body) ? { state: "pass" as const, detail: spelled(fragment(msg("settingsPage.settingsPage.1", { platform: { code: `${r.body}` }, id: { code: `${r.number}` } }))) }
        : { state: "fail" as const, detail: b(`Issued by ${r.body ?? "a body"} , which isn't on the list of inspection bodies the Public Authority for Industry (PAI) approves`, `صادر عن ${r.body ?? "جهة"} ليست في قائمة جهات الفحص المعتمدة لدى الهيئة`, `Выдан ${r.body ?? "органом"}, которого нет в списке инспекционных органов, одобренных Государственным управлением промышленности (PAI)`) }) });
  // one report per consignment: the same report on another file
  const other = r && st.shipments.find((x) => x.id !== s.id && x.createdAt < s.createdAt && docOf(st, x, "KTIR")?.number === r.number);
  const otherDoc = other ? docOf(st, other, "KTIR") : undefined;
  const qty = lines.reduce((n, l) => n + l.qty, 0);
  const models = lines.map((l) => l.model).filter(Boolean) as string[];
  const notCovered = r?.covers?.models?.length ? models.filter((m) => !r.covers!.models!.includes(m)) : [];
  out.push({ key: "tir-covers", doc: "KTIR", ...by(ks("3", "4")), label: b("Report covers this consignment: its models and quantity", "التقرير يشمل هذه الشحنة: طرازاتها وكميتها", "Отчет охватывает эту партию: ее модели и количество"),
    ...(!r ? { state: "pending" as const, detail: waiting(name) }
      : other ? { state: "fail" as const, detail: b(`${r.number} was already used on ${forAgency(st, other, o) ? other.id : "another consignment"}${otherDoc?.covers?.qty ? ` (${otherDoc.covers.qty.toLocaleString("en")} ${lines[0]?.unit ?? ""})` : ""}`, `${r.number} استُخدم سابقاً في ${forAgency(st, other, o) ? other.id : "شحنة أخرى"}${otherDoc?.covers?.qty ? ` (${otherDoc.covers.qty.toLocaleString("en")} ${lines[0]?.unit ?? ""})` : ""}`, `${r.number} уже использован для ${forAgency(st, other, o) ? other.id : "другой партии"}${otherDoc?.covers?.qty ? ` (${otherDoc.covers.qty.toLocaleString("ru")} ${lines[0]?.unit ?? ""})` : ""}`) }
        : notCovered.length ? { state: "fail" as const, detail: spelled(renderBi(msg("agencyRules.modelsNotCovered", { fem: { key: arFem(DOC.KTIR.name.ar) ? "yes" : "no" }, models: { list: notCovered.map((x) => ({ code: x })), join: "bare" } }))) }
          : r.covers?.qty !== undefined && r.covers.qty < qty ? { state: "fail" as const, detail: spelled(renderBi(msg("agencyRules.coversQty", { covered: { code: r.covers.qty.toLocaleString("en") }, qty: { code: qty.toLocaleString("en") } }))) }
            : { state: "pass" as const, detail: b(`${models.length ? listIn(models, "en", { and: false }) : "All lines"} · ${qty.toLocaleString("en")} ${lines[0]?.unit ?? ""}`, `${models.length ? listIn(models, "ar", { and: false }) : "كل البنود"} · ${qty.toLocaleString("en")}`, `${models.length ? listIn(models, "ru", { and: false }) : "Все позиции"} · ${qty.toLocaleString("ru")} ${lines[0]?.unit ?? ""}`) }) });
  // the technical evaluation behind it, or an exemption
  const valid = r?.ter?.tested ? kwDays(s.eta ?? new Date(clock()).toISOString(), r.ter.tested) <= (r.ter.cb ? 3 : 2) * 365 : false;
  out.push({ key: "ter", doc: "KTIR", ...by(ks(r?.gcc ? "D" : "2")), label: b("Technical evaluation valid on arrival", "التقييم الفني ساري عند الوصول", "Техническая оценка действует на момент прибытия"),
    ...(!r ? { state: "pending" as const, detail: waiting(name) }
      : r.gcc ? { state: "pass" as const, detail: spelled(renderBi(msg("agencyRules.paiChecks.2", { gcc: { code: `${r.gcc}` } }))) }
        : !r.ter ? { state: "fail" as const, detail: b("Names no technical evaluation (test) report behind it", "لا يذكر تقرير التقييم الفني (الاختبار) الذي يستند إليه", "Не указан стоящий за ним протокол технической оценки (испытаний)") }
          : valid ? { state: "pass" as const, detail: spelled(renderBi(msg("agencyRules.terValid", { number: { code: `${r.ter.number}` }, tested: { date: r.ter.tested! }, cb: { key: r.ter.cb ? "yes" : "no" } }))) }
            : { state: "fail" as const, detail: b(`Its test report ${r.ter.number} (tested ${de(r.ter.tested)}) runs out before the goods arrive`, `ينتهي تقرير الاختبار ${r.ter.number} (اختُبر ${da(r.ter.tested)}) قبل وصول البضاعة`, `Срок действия протокола испытаний ${r.ter.number} (испытания ${dr(r.ter.tested)}) истекает до прибытия товаров`) }) });
  // List 2 of the Gulf low-voltage regulation: a notified body's type-examination certificate for the models, in force
  // when the goods land (GSO BD-142004-01 Art. 20, Annex 4; KUCAS: List 2 goods bear the GCC mark)
  const list2 = lines.filter((l) => GMARK_LIST2.some((p) => l.hs.replace(/\D/g, "").startsWith(p)));
  if (list2.length) {
    const g = docOf(st, s, "GTEC");
    const certName = b("Gulf type-examination certificate", "شهادة فحص النوع الخليجية", "Сертификат испытания типа ССАГПЗ");
    const gModels = list2.map((l) => l.model).filter(Boolean) as string[];
    const gMissing = g?.covers?.models?.length ? gModels.filter((m) => !g.covers!.models!.includes(m)) : [];
    const lapsed = g?.validUntil && kwDay(g.validUntil) < kwDay(s.eta ?? new Date(clock()).toISOString());
    out.push({ key: "gmark", doc: "GTEC", ...by(cite("gso-lvd")), label: b("G-mark: a notified body's certificate for the models, in force on arrival", "علامة G: شهادة جهة مُخطَرة للطرازات، سارية عند الوصول", "Знак G: сертификат уполномоченного органа на модели, действующий на момент прибытия"),
      ...(!g ? { state: "pending" as const, detail: waiting(certName) }
        : lapsed ? { state: "fail" as const, detail: spelled(renderBi(msg("agencyRules.runsOut", { fem: { key: arFem(DOC.GTEC.name.ar) ? "yes" : "no" }, number: { code: `${g.number}` }, until: { date: g.validUntil! } }))) }
          : gMissing.length ? { state: "fail" as const, detail: spelled(renderBi(msg("agencyRules.modelsNotCoveredShort", { models: { list: gMissing.map((x) => ({ code: x })), join: "bare" } }))) }
            : { state: "pass" as const, detail: spelled(renderBi(msg("agencyRules.gmarkPass", { number: { code: `${g.number}` }, hasBody: { key: g.issuingBody ? "yes" : "no" }, body: { text: g.issuingBody ?? { en: "", ar: "", ru: "" } }, until: { date: g.validUntil } }))) }) });
  }
  // inspected before the goods left
  out.push({ key: "tir-before", doc: "KTIR", ...by(ks("1")), label: b("Inspected before shipping", "فُحصت قبل الشحن", "Проверено до отгрузки"),
    ...(!r ? { state: "pending" as const, detail: waiting(name) }
      : r.inspectedAt && !s.etd ? { state: "pending" as const, detail: spelled(renderBi(msg("agencyRules.inspectedNoEtd", { at: { date: r.inspectedAt } }))) }
      : r.inspectedAt && kwDay(r.inspectedAt) <= kwDay(s.etd!) ? { state: "pass" as const, detail: spelled(renderBi(msg("agencyRules.inspectedShipped", { at: { date: r.inspectedAt }, etd: { date: s.etd! } }))) }
        : { state: "warn" as const, detail: b(r.inspectedAt ? `The goods were inspected on ${de(r.inspectedAt)}, after they shipped (${de(s.etd!)})` : "Gives no date the goods were inspected", r.inspectedAt ? `فُحصت البضاعة في ${da(r.inspectedAt)}، بعد شحنها (${da(s.etd!)})` : "لا يذكر تاريخ فحص البضاعة") }) });
  // the report is the importer's choice (KUCAS takes the goods through the authority's own inspection without one): a
  // file that didn't ask for it has nothing of it to check, and nothing to wait for
  return !r && !reportAsked(s) ? out.filter((c) => c.doc !== "KTIR") : out;
}

/** The importer asked for an inspection report on this file. */
const reportAsked = (s: Shipment) => s.checklist.some((i) => i.type === "KTIR");

/** The agency's checks on a file's documents, before arrival: the ones its desk names, each built from its kind. */
export function agencyChecks(st: State, s: Shipment, o: Org): AgencyCheck[] {
  return (regimeOf(o)?.checks ?? []).flatMap((c) => CHECKS[c.kind](st, s, o, c));
}

// ------------------------------------------------------------------ the checks a desk's record names, by kind

const asked = (s: Shipment, t?: DocType) => !!t && s.checklist.some((i) => i.type === t);
const arrival = (s: Shipment) => s.eta ?? new Date(clock()).toISOString();
/** the goods lines of the agency's, as the invoice gives them */
const invLines = (st: State, s: Shipment, o: Org) => { const mine = new Set(agencyLines(st, s, o).map((l) => l.hs)); return (docOf(st, s, "INV")?.lines ?? []).filter((l) => mine.has(l.hs)); };
const check = (c: DeskCheck, x: Omit<AgencyCheck, "key" | "label" | "rule" | "cite" | "doc">): AgencyCheck => ({ key: `${c.kind}-${(c.doc ?? "file").toLowerCase()}`, label: c.label, doc: c.doc, ...by(c.cite), ...x });

const CHECKS: Record<DeskCheck["kind"], (st: State, s: Shipment, o: Org, c: DeskCheck) => AgencyCheck[]> = {
  pafn: (st, s, o) => pafnChecks(st, s, o),
  pai: (st, s, o) => paiChecks(st, s, o),
  // a permit, licence or approval in force when the goods arrive
  "in-force": (st, s, _o, c) => {
    if (!asked(s, c.doc)) return [];
    const d = docOf(st, s, c.doc!), name = DOC[c.doc!].name;
    return [check(c, !d ? { state: "pending", detail: waiting(name) }
      : !d.validUntil ? { state: "warn", detail: b("Gives no date it runs to, so it can't be checked against the arrival", "لا تذكر تاريخ انتهاء، فلا يمكن مطابقتها بموعد الوصول", "Не указан срок действия, поэтому его нельзя сверить с прибытием") }
        : kwDay(d.validUntil) < kwDay(arrival(s)) ? { state: "fail", detail: spelled(renderBi(msg("agencyRules.runsOut", { fem: { key: arFem(name.ar) ? "yes" : "no" }, number: { code: `${d.number}` }, until: { date: d.validUntil } }))) }
          : { state: "pass", detail: spelled(renderBi(msg("agencyRules.validTo", { fem: { key: arFem(name.ar) ? "yes" : "no" }, number: { code: `${d.number}` }, until: { date: d.validUntil } }))) })];
  },
  // a certificate issued before the goods shipped
  "before-shipping": (st, s, _o, c) => {
    if (!asked(s, c.doc)) return [];
    const d = docOf(st, s, c.doc!), name = DOC[c.doc!].name;
    return [check(c, !d ? { state: "pending", detail: waiting(name) }
      : !d.date ? { state: "warn", detail: b("Gives no date of issue", "لا تذكر تاريخ الإصدار", "Не указана дата выдачи") }
        : !s.etd ? { state: "pending", detail: spelled(renderBi(msg("agencyRules.issuedNoEtd", { at: { date: d.date } }))) }
          : kwDay(d.date) > kwDay(s.etd) ? { state: "fail", detail: spelled(renderBi(msg("agencyRules.issuedAfterShipped", { at: { date: d.date }, etd: { date: s.etd } }))) }
            : { state: "pass", detail: spelled(renderBi(msg("agencyRules.issuedShipped", { number: { code: `${d.number}` }, at: { date: d.date }, etd: { date: s.etd } }))) })];
  },
  // the invoice gives each of the agency's lines its batch and its manufacturing and expiry dates
  "lines-give": (st, s, o, c) => {
    const inv = docOf(st, s, "INV"), lines = invLines(st, s, o);
    const missing = lines.filter((l) => !l.batch || !l.produced || !l.expires);
    return [check(c, !inv ? { state: "pending", detail: waiting(b("Invoice", "الفاتورة", "Инвойс")) }
      : missing.length ? { state: "fail", detail: spelled(renderBi(msg("agencyRules.noBatchDates", { items: { list: missing.map((l) => ({ text: l.desc })) } }))) }
        : { state: "pass", detail: spelled(renderBi(msg("agencyRules.itemsBatches", { count: counted("item", lines.length), batches: { list: lines.map((l) => l.batch ?? "").map((x) => ({ code: x })), join: "bare" } }))) })];
  },
  // a certificate covers every batch the invoice gives
  "covers-batches": (st, s, o, c) => {
    if (!asked(s, c.doc)) return [];
    const d = docOf(st, s, c.doc!), name = DOC[c.doc!].name;
    const batches = invLines(st, s, o).map((l) => l.batch).filter(Boolean) as string[];
    const uncovered = d?.covers?.batches ? batches.filter((x) => !d.covers!.batches!.includes(x)) : [];
    return [check(c, !d ? { state: "pending", detail: waiting(name) }
      : batches.length && !d.covers?.batches?.length ? { state: "warn", detail: b("Lists no batch numbers, so it can't be matched to the goods on the invoice", "لا تذكر أرقام التشغيلات، فلا يمكن مطابقتها بالبضاعة في الفاتورة", "Номера партий не указаны, поэтому его нельзя сопоставить с товарами в инвойсе") }
        : uncovered.length ? { state: "fail", detail: spelled(renderBi(msg("agencyRules.batchesNotCovered", { batches: { list: uncovered.map((x) => ({ code: x })), join: "bare" } }))) }
          : { state: "pass", detail: spelled(renderBi(msg("agencyRules.numberWith", { number: { code: `${d.number}` }, has: { key: batches.length ? "yes" : "no" }, items: { list: batches.map((x) => ({ code: x })), join: "bare" } }))) })];
  },
  // an approval covers the models the invoice gives
  "covers-models": (st, s, o, c) => {
    if (!asked(s, c.doc)) return [];
    const d = docOf(st, s, c.doc!), name = DOC[c.doc!].name;
    const models = [...new Set((invLines(st, s, o).length ? invLines(st, s, o) : agencyLines(st, s, o)).map((l) => l.model).filter(Boolean) as string[])];
    const notCovered = d?.covers?.models?.length ? models.filter((m) => !d.covers!.models!.includes(m)) : [];
    return [check(c, !d ? { state: "pending", detail: waiting(name) }
      : models.length && !d.covers?.models?.length ? { state: "warn", detail: b("Lists no models, so it can't be matched to the invoice", "لا تذكر طرازات، فلا يمكن مطابقتها بالفاتورة", "Модели не указаны, поэтому его нельзя сопоставить с инвойсом") }
        : notCovered.length ? { state: "fail", detail: spelled(renderBi(msg("agencyRules.modelsNotCovered", { fem: { key: arFem(name.ar) ? "yes" : "no" }, models: { list: notCovered.map((x) => ({ code: x })), join: "bare" } }))) }
          : { state: "pass", detail: spelled(renderBi(msg("agencyRules.numberWith", { number: { code: `${d.number}` }, has: { key: models.length ? "yes" : "no" }, items: { list: models.map((x) => ({ code: x })), join: "bare" } }))) })];
  },
  // a document its law asks is on the file
  "on-file": (st, s, _o, c) => {
    if (!asked(s, c.doc)) return [];
    const d = docOf(st, s, c.doc!);
    return [check(c, d ? { state: "pass", detail: b(d.number, d.number) } : { state: "pending", detail: waiting(DOC[c.doc!].name) })];
  },
  // live animals come in only at a post with a veterinary quarantine (the file's post: not a document to correct)
  entry: (st, s, o, c) => {
    const live = agencyLines(st, s, o).filter((l) => onList(LIVE_ANIMALS, l.hs));
    if (!live.length) return [];
    const post = POSTS[s.post]?.name ?? b(s.post, s.post);
    return [check(c, VET_POSTS.includes(s.post) ? { state: "pass", detail: spelled(renderBi(msg("agencyRules.CHECKS.1", { post: { text: post } }))) }
      : { state: "fail", fixed: false, detail: b(`${post.en} has no veterinary quarantine: live animals enter only at ${listIn(VET_POSTS.map((p) => POSTS[p].name.en), "en")}`, `لا محجر بيطري في ${post.ar}: لا تدخل الحيوانات الحية إلا من ${listIn(VET_POSTS.map((p) => POSTS[p].name.ar), "ar")}`, `На посту ${ruOf(post)} нет ветеринарного карантина: живые животные ввозятся только через ${listIn(VET_POSTS.map((p) => ruOf(POSTS[p].name)), "ru")}`) })];
  },
};

/** What the checks add up to: problems that would stop the goods on arrival, things still to come, the rest fine. */
export function checkSummary(checks: AgencyCheck[]) {
  return { fail: checks.filter((c) => c.state === "fail").length, warn: checks.filter((c) => c.state === "warn").length, pending: checks.filter((c) => c.state === "pending").length, total: checks.length };
}

// ------------------------------------------------------------------ what the law asks a document to state

/**
 * The fields a document must state under the rules that apply to the goods on this file, as the sender fills it in:
 * the form marks them required and won't sign without them, saying why. Fixed rules (research/21_AI_SCOPE.md). `key`
 * is the form's (a goods line's as `lines.<i>.<field>`), every one that applies, filled or not.
 */
export function lawRequires(st: Pick<State, "docs" | "orgs">, s: Shipment, type: DocType, e: { lines?: Line[] }): { key: string; why: Bi }[] {
  const out: { key: string; why: Bi }[] = [];
  // a vehicle's year of manufacture, on the invoice: by the file's code for its line, or the invoice's own
  if (type === "INV") {
    const goods = linesOf(st, s);
    const why = b("Required for vehicles in Kuwait: the year of manufacture decides the tariff line and whether the vehicle may be imported (MOCI Resolution 59/2010, Art. 2)", "مطلوب للمركبات في الكويت: تحدد سنة الصنع بند التعرفة وجواز استيراد المركبة (قرار وزارة التجارة والصناعة 59/2010، المادة 2)", "Требуется для транспортных средств в Кувейте: год выпуска определяет позицию тарифа и возможность ввоза (Постановление МТП 59/2010, ст. 2)");
    (e.lines ?? []).forEach((l, i) => { const code = goods[i]?.hs || l.hs; if (code && onList(VEHICLES, code)) out.push({ key: `lines.${i}.year`, why }); });
    // a medical, health or cosmetic product: its batch and manufacturing and expiry dates
    const med = b("Required for medical, health and cosmetic products in Kuwait: the Ministry of Health releases on an invoice that gives them (Resolution 340/2025, Art. 3)", "مطلوب للمنتجات الطبية والصحية ومستحضرات التجميل في الكويت: تُفرج وزارة الصحة على فاتورة تذكرها (القرار 340/2025، المادة 3)", "Требуется для медицинской, санитарной и косметической продукции в Кувейте: Министерство здравоохранения выдает разрешение по инвойсу, в котором это указано (Постановление 340/2025, ст. 3)");
    const moh = (e.lines ?? []).map((l, i) => ({ i, code: goods[i]?.hs || l.hs })).filter((x) => !!x.code && (lineOf(x.code)?.agencies ?? []).includes(29));
    for (const { i } of moh) out.push({ key: `lines.${i}.batch`, why: med }, { key: `lines.${i}.produced`, why: med }, { key: `lines.${i}.expires`, why: med });
    // and the products' maker, by the same article: asked before signing, as the batches are, never only flagged after
    // (manual run 5, M62: the invoice signed without it, then read "on an invoice that gives the maker")
    if (moh.length) out.push({ key: "producerName", why: b("Required for medical, health and cosmetic products in Kuwait: the Ministry of Health releases on an invoice that names their maker (Resolution 340/2025, Art. 3)", "مطلوب للمنتجات الطبية والصحية ومستحضرات التجميل في الكويت: تُفرج وزارة الصحة على فاتورة تذكر الشركة المصنعة (القرار 340/2025، المادة 3)", "Требуется для медицинской, санитарной и косметической продукции в Кувейте: Министерство здравоохранения выдает разрешение по инвойсу, в котором указан производитель (Постановление 340/2025, ст. 3)") });
  }
  // food, by the tariff's numbers for the food authority (Resolution 6/2023 is its), whether or not it works on Sila
  const isFood = (hs: string) => isFoodBy(lineOf(hs)?.agencies ?? []);
  if (!isFoodBy(agenciesOf(st, s))) return out;
  if (type === "PL") {
    // each food item: by the file's code for its line, or the list's own, or else by the file's goods
    const goods = linesOf(st, s), fileFood = goods.some((l) => isFood(l.hs));
    const why = b("Required for food in Kuwait: Resolution 6/2023 of the Public Authority for Food and Nutrition, Art. 15", "مطلوب للأغذية في الكويت: قرار الهيئة العامة للغذاء والتغذية رقم 6/2023، المادة 15", "Требуется для продовольствия в Кувейте: Постановление 6/2023 Государственного управления по продовольствию и питанию, ст. 15");
    (e.lines ?? []).forEach((l, i) => { const code = goods[i]?.hs || l.hs; if (code ? isFood(code) : fileFood) out.push({ key: `lines.${i}.batch`, why }, { key: `lines.${i}.expires`, why }); });
  }
  if (type === "HEALTH") out.push({ key: "verifyRef", why: b("Required in Kuwait, to check the certificate with the authority that issued it: Resolution 6/2023 of the Public Authority for Food and Nutrition, Art. 19", "مطلوب في الكويت للتحقق من الشهادة لدى الجهة التي أصدرتها: قرار الهيئة العامة للغذاء والتغذية رقم 6/2023، المادة 19", "Требуется в Кувейте для проверки сертификата у выдавшего органа: Постановление 6/2023 Государственного управления по продовольствию и питанию, ст. 19") });
  return out;
}

/**
 * The plan for the goods, from the agency's rules in a fixed order: the first rule that applies sets it. `set`: the
 * rule fixes the plan; otherwise it gives the default, and `alt` is the other plan the rules allow on the condition they
 * name (`altWhen`). No `path`: the goods can't come in at all (a ban).
 *
 * What a screen shows from it: `required`, what the law asks on arrival; `triggers`, what on this file brings the rule in,
 * each with its article; `seizure`, the document problems that are grounds to seize the consignment until they are put
 * right; `always`, what the agency does on every consignment whatever the plan. `why` and `basis` say it in one line.
 */
export type Reason = { text: Bi; cite: Cite[] };
export type PlanCall = {
  path?: AgencyPath; alt?: AgencyPath; altWhen?: Reason; set: boolean;
  why: Bi; basis: Bi; cite: Cite[];
  required?: Bi; triggers?: Reason[]; seizure?: Reason[]; always?: Reason[];
};

/** The document problems Resolution 6/2023 makes grounds to seize a consignment (Art. 54), by the check that finds them. */
const SEIZURE: Record<string, { cite: Cite[]; text: Bi }> = {
  "pl": { cite: art6("15", "54.1"), text: b("the packing list is incomplete", "قائمة التعبئة ناقصة", "упаковочный лист неполон") },
  "hc-match": { cite: art6("54.2"), text: b("the health certificate doesn't match the goods", "الشهادة الصحية لا تطابق البضاعة", "санитарный сертификат не соответствует товарам") },
  "hc-verify": { cite: art6("54.3"), text: b("the health certificate can't be verified", "لا يمكن التحقق من الشهادة الصحية", "санитарный сертификат нельзя проверить") },
  "hc-dates": { cite: art6("54.4", "54.5"), text: b("the health certificate is dated wrongly", "تاريخ الشهادة الصحية مخالف", "санитарный сертификат датирован неверно") },
};

/**
 * The plan for the goods: the first step of the desk's plan (desk.ts) that applies sets it. Each step's condition is one
 * of the vocabulary below; a step the desk's record gives in full (its plan, the law's words) is built from that record,
 * and PAFN's and PAI's steps from the risk and the inspection report as their schemes read.
 */
export function suggestPath(st: State, s: Shipment, o: Org): PlanCall | undefined {
  const lines = agencyLines(st, s, o);
  const d = regimeOf(o);
  if (!lines.length || !d) return undefined;
  const x: Ctx = { st, s, o, lines, d };
  for (const step of d.plan) { const call = STEPS[step.if]?.(x, step); if (call) return call; }
  return undefined;
}

type Ctx = { st: State; s: Shipment; o: Org; lines: Line[]; d: Regime };
/** A step the desk's record gives in full, with what brings it in on this file. */
const stepCall = (x: Ctx, step: Step, triggers: Reason[]): PlanCall => ({
  path: step.path, alt: step.alt, set: !!step.set || !step.path, altWhen: step.altWhen,
  why: triggers[0]?.text ?? step.rule.when, basis: step.rule.basis, cite: step.rule.cite, required: step.required ?? step.rule.then, triggers, always: x.d.always,
});
const lineAs = (l: Line, what: Bi): Bi => spelled(fragment(msg("agencyRules.lineAs.1", { desc: { text: l.desc }, hs: { code: `${dotted(l.hs)}` }, what: { text: what, noun: true } })));
const measureReason = (st: State, m: Measure, cs: Cite[]): Reason => ({ text: spelled(fragment(msg("notice.answerQuestion.1", { id: { code: `${m.ref}` }, text: { text: measureText(st, m) } }))), cite: cs });

const STEPS: Record<string, (x: Ctx, step: Step) => PlanCall | undefined> = {
  // ---- any desk: its circulars' measures, and the plan its law gives otherwise
  ban: (x, step) => { const m = measuresFor(x.st, x.s, x.o.id).find((y) => y.action === "ban"); return m ? stepCall(x, step, [measureReason(x.st, m, step.rule.cite)]) : undefined; },
  "every-sampled": (x, step) => { const m = measuresFor(x.st, x.s, x.o.id).find((y) => y.action !== "ban"); return m ? stepCall(x, step, [measureReason(x.st, m, step.rule.cite)]) : undefined; },
  default: (x, step) => stepCall(x, step, x.lines.map((l) => ({ text: lineAs(l, step.rule.when), cite: step.rule.cite }))),
  // ---- PAAF: live animals to the quarantine; semen, embryos and hatching eggs sampled
  "live-animals": (x, step) => { const ls = x.lines.filter((l) => onList(LIVE_ANIMALS, l.hs)); return ls.length ? stepCall(x, step, ls.map((l) => ({ text: lineAs(l, step.rule.when), cite: step.rule.cite }))) : undefined; },
  germplasm: (x, step) => { const ls = x.lines.filter((l) => GERMPLASM.includes(hs6(l.hs))); return ls.length ? stepCall(x, step, ls.map((l) => ({ text: lineAs(l, step.rule.when), cite: step.rule.cite }))) : undefined; },
  // ---- the Ministry of Health: a repeat batch, and devices that may need no examination
  "repeat-batch": (x, step) => {
    if (!x.lines.every((l) => importedBefore(x.st, x.s, l))) return undefined;
    const imp = x.st.orgs[x.s.importer]?.short ?? b("the importer", "المستورد", "импортер");
    return stepCall(x, step, x.lines.map((l) => ({ text: spelled(fragment(msg("agencyRules.STEPS.1", { desc: { text: l.desc }, hs: { code: `${dotted(l.hs)}` }, imp: { text: imp } }))), cite: step.rule.cite })));
  },
  devices: (x, step) => (x.lines.every((l) => onList(MEDICAL_DEVICES, l.hs)) ? stepCall(x, step, x.lines.map((l) => ({ text: lineAs(l, step.rule.when), cite: step.rule.cite }))) : undefined),
  // ---- CITRA: no equipment without its type approval
  "type-fails": (x, step) => {
    const bad = agencyChecks(x.st, x.s, x.o).filter((c) => c.doc === "TYPE" && c.state === "fail");
    return bad.length ? stepCall(x, step, bad.map((c) => ({ text: b(`${c.label.en}: ${lc(c.detail.en)}`, `${c.label.ar}: ${c.detail.ar}`), cite: c.cite }))) : undefined;
  },
  // ---- PAFN (Resolution 6/2023)
  "pafn-ban": (x) => { const f = pafnFacts(x); return f.ban ? { why: f.text(f.ban), basis: res("57", "58"), cite: art6("57", "58"), set: true, required: b("Not admitted: the consignment is re-exported", "لا تُقبل: يعاد تصدير الإرسالية", "Не допускается: партия подлежит обратному вывозу"), triggers: [{ text: f.text(f.ban), cite: art6("57", "58") }], seizure: f.seizure, always: f.always } : undefined; },
  "pafn-every": (x) => { const f = pafnFacts(x); return f.every ? { path: "sample", set: true, why: f.text(f.every), basis: res("6", "32", "34"), cite: art6("6", "32", "34", "49"), required: f.sampled, triggers: [{ text: f.text(f.every), cite: art6("6", "32") }], seizure: f.seizure, always: f.always } : undefined; },
  // high risk whatever the food (Art. 6) or by its kind (Art. 1): every reason on this file, each with its article
  "pafn-high": (x) => {
    const f = pafnFacts(x), { st, s, o, lines } = x;
    const imp = st.orgs[s.importer]?.short ?? b("the importer", "المستورد", "импортер");
    const exp = st.orgs[s.exporter]?.short ?? b("the supplier", "المورد", "поставщик");
    const triggers: Reason[] = [];
    for (const l of lines.filter((y) => !importedBefore(st, s, y))) triggers.push({ text: spelled(renderBi(msg("agencyRules.STEPS.2", { desc: { text: l.desc, noun: true }, imp: { text: imp } }))), cite: art6("6") });
    const failed = refusals(st, s.exporter, o.id);
    if (failed.length > 1) triggers.push({ text: b(`${failed.length} consignments from ${exp.en} refused by PAFN, the last on ${de(failed[0].at)}: repeated non-compliance`, `رفضت الهيئة ${countOf("shipment", failed.length, "obj").ar} من ${exp.ar}، آخرها في ${da(failed[0].at)}: تكرار عدم المطابقة`, `PAFN отклонило партий от ${ruOf(exp)}: ${failed.length}, последняя — ${dr(failed[0].at)}: повторное несоответствие`), cite: art6("6") });
    for (const y of lines.map((l) => ({ l, ...riskByType(l.hs, l.desc.en) })).filter((y) => y.risk === "high")) triggers.push({ text: spelled(fragment(msg("agencyRules.STEPS.3", { desc: { text: y.l.desc }, hs: { code: `${dotted(y.l.hs)}` }, kind: { text: y.kind } }))), cite: art6("1") });
    if (!triggers.length) return undefined;
    // the articles in their order in the resolution, each once
    const arts = (...more: string[]) => [...new Set([...triggers.flatMap((t) => t.cite.map((c) => c.art!)), ...more])].sort((p, q) => parseFloat(p) - parseFloat(q));
    return { path: "sample", set: true, why: triggers[0].text, basis: res(...arts("34")), cite: art6(...arts("34", "49")), required: f.sampled, triggers, seizure: f.seizure, always: f.always };
  },
  "pafn-default": (x) => {
    const f = pafnFacts(x);
    const typed = x.lines.map((l) => ({ l, ...riskByType(l.hs, l.desc.en) }));
    const top = typed.find((y) => y.risk === "medium") ?? typed.find((y) => y.risk === "low") ?? typed[0];
    const classed: Reason = top.risk !== "unset"
      ? { text: b(`${top.l.desc.en} (${dotted(top.l.hs)}): ${top.kind.en}, ${RISK[top.risk].en.toLowerCase()} food`, `${top.l.desc.ar} (${dotted(top.l.hs)}): ${top.kind.ar}، أغذية ${RISK[top.risk].ar}`, `${ruOf(top.l.desc)} (${dotted(top.l.hs)}): ${ruOf(top.kind)}; ${lowerFirstRu(ruOf(RISK[top.risk]))}`), cite: art6("1") }
      : { text: spelled(fragment(msg("agencyRules.STEPS.4", { desc: { text: top.l.desc }, hs: { code: `${dotted(top.l.hs)}` } }))), cite: art6("1", "32") };
    return {
      path: "sample", alt: "documents", set: false, why: classed.text, basis: res("32", "34", "35"), cite: art6("32", "34", "35"), required: f.sampled,
      altWhen: { text: b("where the risk programme of the Public Authority for Food and Nutrition (PAFN) for this food provides for it, in PAFN's automated system for imported food", "حيث ينص على ذلك برنامج الهيئة لدرجة خطورة هذا الغذاء، في النظام الآلي للأغذية المستوردة", "если это предусматривает программа рисков Государственного управления по продовольствию и питанию (PAFN) для этого продукта, в автоматизированной системе PAFN для импортного продовольствия"), cite: art6("32", "35") },
      triggers: [classed], seizure: f.seizure, always: f.always,
    };
  },
  // ---- PAI (KUCAS)
  "pai-gmark": (x) => {
    const g = paiChecks(x.st, x.s, x.o).find((c) => c.key === CHECK.gmark);
    return g && g.state !== "pass" ? { path: "inspection", set: true, why: b("No valid G-mark certificate for List 2 goods: they can't be placed on the market without it", "لا شهادة علامة G سارية لسلع القائمة 2: لا يجوز طرحها في السوق دونها", "Нет действующего сертификата знака G для товаров Списка 2: без него их нельзя выпускать на рынок"), basis: PLAN_RULES.pai[0].basis, cite: cite("gso-lvd"),
      required: PAI_LOCAL, triggers: [{ text: b(`${g.label.en}: ${lc(g.detail.en)}`, `${g.label.ar}: ${g.detail.ar}`), cite: g.cite }], always: x.d.always } : undefined;
  },
  // a report that fails a check decides it, whatever is still to check on it
  "pai-fails": (x) => {
    const fails = paiChecks(x.st, x.s, x.o).filter((c) => c.state === "fail");
    return fails.length ? { path: "sample", set: true, why: b(`The inspection report doesn't stand: ${lc(fails[0].detail.en)}`, `تقرير الفحص لا يُعتد به: ${fails[0].detail.ar}`, `Отчет об инспекции не принимается: ${lowerFirstRu(ruOf(fails[0].detail))}`), basis: PLAN_RULES.pai[1].basis, cite: PLAN_RULES.pai[1].cite,
      required: b("Local procedures: technical inspection, and a sample tested in full in the laboratory of the Public Authority for Industry (PAI); where the test takes more than 4 days, a temporary clearance against the importer's undertaking not to dispose of the goods", "الإجراءات المحلية: فحص فني، وعينة تُختبر كاملة في مختبر الهيئة؛ وإذا تجاوز الاختبار 4 أيام، إفراج مؤقت مقابل تعهد المستورد بعدم التصرف في البضاعة", "Местные процедуры: техническая инспекция и полное испытание образца в лаборатории Государственного управления промышленности (PAI); если испытание занимает более 4 дней — временный выпуск под обязательство импортера не распоряжаться товарами"),
      triggers: fails.map((c) => ({ text: b(`${c.label.en}: ${lc(c.detail.en)}`, `${c.label.ar}: ${c.detail.ar}`), cite: c.cite })), always: x.d.always } : undefined;
  },
  // no report on the file and none asked for: the importer takes the goods through the local route; one not yet checkable
  "pai-no-report": (x) => {
    const { st, s, o } = x, tir = docOf(st, s, "KTIR");
    const base = { path: "inspection" as const, set: true, basis: PLAN_RULES.pai[2].basis, cite: PLAN_RULES.pai[2].cite, required: PAI_LOCAL, always: x.d.always };
    if (!reportAsked(s) && !tir) return { ...base, why: b("No inspection report from a PAI-approved body on the file: the local route applies", "لا تقرير فحص من جهة معتمدة لدى الهيئة في الملف: يُطبق المسار المحلي", "В досье нет отчета об инспекции от органа, одобренного PAI: применяется местный порядок"), triggers: [] };
    const pending = paiChecks(st, s, o).filter((c) => c.state === "pending");
    if (!pending.length) return undefined;
    return { ...base, why: tir ? b("The inspection report can't be fully checked yet: the local route applies unless it passes", "لا يمكن فحص تقرير الفحص كاملاً بعد: يُطبق المسار المحلي ما لم يجتز الفحص", "Отчет об инспекции пока нельзя полностью проверить: применяется местный порядок, если он не пройдет проверку")
      : b("No inspection report from a PAI-approved body yet: the local route applies unless one arrives", "لا تقرير فحص من جهة معتمدة لدى الهيئة بعد: يُطبق المسار المحلي ما لم يصل", "Отчета об инспекции от органа, одобренного PAI, пока нет: применяется местный порядок, если он не поступит"),
    triggers: pending.map((c) => ({ text: b(`${c.label.en}: ${lc(c.detail.en)}`, `${c.label.ar}: ${c.detail.ar}`), cite: c.cite })) };
  },
  "pai-in-order": (x) => {
    const proc = x.lines.filter((l) => kucasClass(l.hs) === "process");
    const select = { text: b("where the risk assessment system of the Public Authority for Industry (PAI) selects the consignment for technical inspection and samples: frequently for process products, from time to time for others", "حيث يختار نظام تقييم المخاطر لدى الهيئة الإرسالية للفحص الفني وأخذ العينات: كثيراً لمنتجات التصنيع على دفعات، ومن حين لآخر لغيرها", "если система оценки рисков Государственного управления промышленности (PAI) выбирает партию для технической инспекции и отбора проб: часто для продукции технологического процесса, выборочно для прочей"), cite: ks("3") };
    const triggers: Reason[] = (proc.length ? proc : x.lines).map((l) => ({ text: b(`${l.desc.en} (${dotted(l.hs)}): ${CLASS[kucasClass(l.hs)].en.toLowerCase()}`, `${l.desc.ar} (${dotted(l.hs)}): ${CLASS[kucasClass(l.hs)].ar}`), cite: ks("1", "3") }));
    return proc.length
      ? { path: "sample", alt: "documents", set: false, why: b(`Inspection report in order; ${CLASS.process.en.toLowerCase()}`, `تقرير الفحص سليم؛ ${CLASS.process.ar}`, `Отчет об инспекции в порядке; ${lowerFirstRu(ruOf(CLASS.process))}`), basis: PLAN_RULES.pai[3].basis, cite: PLAN_RULES.pai[3].cite,
        required: b("Samples tested for the essential requirements, as process products are sampled frequently", "عينات تُختبر للمتطلبات الأساسية، إذ تُسحب عينات منتجات التصنيع على دفعات كثيراً", "Образцы испытываются на соответствие основным требованиям, поскольку пробы продукции технологического процесса отбираются часто"),
        altWhen: { text: b("where the risk assessment system of the Public Authority for Industry (PAI) doesn't select the consignment for samples", "حيث لا يختار نظام تقييم المخاطر لدى الهيئة الإرسالية لأخذ العينات", "если система оценки рисков Государственного управления промышленности (PAI) не выбирает партию для отбора проб"), cite: ks("3", "4") }, triggers, always: x.d.always }
      : { path: "documents", alt: "sample", set: false, why: b(`Inspection report in order; ${CLASS.non_process.en.toLowerCase()}`, `تقرير الفحص سليم؛ ${CLASS.non_process.ar}`, `Отчет об инспекции в порядке; ${lowerFirstRu(ruOf(CLASS.non_process))}`), basis: PLAN_RULES.pai[3].basis, cite: PLAN_RULES.pai[3].cite,
        required: b("Clearance Approval on the inspection report from the PAI-approved body", "موافقة إفراج على تقرير الفحص من الجهة المعتمدة لدى الهيئة", "Разрешение на выпуск по отчету об инспекции органа, одобренного PAI"), altWhen: select, triggers, always: x.d.always };
  },
};

/** The local route under KUCAS: the Conformity Unit's inspection at the port. */
const PAI_LOCAL = b("Technical inspection at the point of entry by the Conformity Unit of the Public Authority for Industry (PAI), which issues the Certificate of Conformity or the Clearance Approval", "فحص فني في المنفذ من وحدة المطابقة بالهيئة، التي تصدر شهادة المطابقة أو موافقة الإفراج", "Техническая инспекция в пункте ввоза отделом соответствия Государственного управления промышленности (PAI), который выдает сертификат соответствия или разрешение на выпуск");

/** What PAFN's steps share: the measures, what it does on every consignment, and the documents that are grounds to seize. */
function pafnFacts(x: Ctx) {
  const { st, s, o, lines } = x;
  const ms = measuresFor(st, s, o.id);
  const text = (m: Measure) => spelled(fragment(msg("notice.answerQuestion.1", { id: { code: `${m.ref}` }, text: { text: measureText(st, m) } })));
  // what PAFN does on every consignment, whatever the path
  const chilled = lines.some((l) => /^(0201|0204|02071|02072|02074|02075|02076)/.test(hs6(l.hs)));
  const always: Reason[] = [
    { text: b("The documents checked against the consignment, and the product's identity and its container", "مطابقة الوثائق للإرسالية، والتحقق من هوية المنتج وحاويته", "Документы сверяются с партией, а также идентичность продукции и ее контейнер"), cite: art6("29", "30") },
    { text: b("A visual inspection of the food: packaging, smell, temperature, pests, freezer burn, labels, shelf life", "فحص ظاهري للغذاء: العبوات والرائحة والحرارة والآفات وحروق التجميد والبطاقات ومدة الصلاحية", "Визуальный осмотр продовольствия: упаковка, запах, температура, вредители, обезвоживание при заморозке, маркировка, срок годности"), cite: art6("31") },
    ...(chilled ? [{ text: b("A veterinary inspection of the chilled carcasses and cuts, poultry and birds", "كشف بيطري على الذبائح وقطع اللحوم المبردة والدواجن والطيور", "Ветеринарный осмотр охлажденных туш и отрубов, птицы"), cite: art6("31") }] : []),
  ];
  // documents that are grounds to seize the consignment until they are put right
  const seizure: Reason[] = pafnChecks(st, s, o).filter((c) => c.state === "fail" && SEIZURE[c.key]).map((c) => ({ text: b(`${SEIZURE[c.key].text.en}: ${lc(c.detail.en)}`, `${SEIZURE[c.key].text.ar}: ${c.detail.ar}`), cite: SEIZURE[c.key].cite }));
  // meat, poultry and birds without their halal slaughter certificate: ground (7) (a meat product's halal certificate, Art. 26, is required but not listed as a ground)
  if (!docOf(st, s, "HALAL") && lines.some((l) => onList(MEAT_HS, l.hs))) seizure.push({ text: b("No halal slaughter certificate on the file for the meat", "لا شهادة ذبح حلال في الملف للحوم", "В досье нет сертификата халяльного убоя для мяса"), cite: art6("23", "54.7") });
  const hold = b("the food held until the results", "ويُتحفظ على الغذاء حتى ظهور النتائج", "продовольствие задерживается до получения результатов");
  return {
    ban: ms.find((m) => m.action === "ban"), every: ms.find((m) => m.action !== "ban"), text, always, seizure,
    sampled: spelled(renderBi(msg("agencyRules.pafnFacts.2", { hold: { text: hold } }))),
  };
}

/** For the importer and broker: what the agency's plan means for them. */
export function planMeaning(o: Pick<Org, "id" | "agencies">, p: AgencyPath): Bi {
  if (p === "sample") return b("Samples go to the lab and the goods wait for the results, at the point of entry or in your own licensed warehouse if the agency agrees.", "تذهب العينات إلى المختبر وتنتظر البضاعة النتائج، في المنفذ أو في مستودعكم المرخّص إن وافقت الجهة.", "Пробы направляются в лабораторию, а товары ждут результатов в пункте ввоза или на вашем лицензированном складе, если орган согласится.");
  if (p === "inspection") return b("The goods are inspected at the point of entry before release.", "تُفحص البضاعة في المنفذ قبل الإفراج.", "Товары досматриваются в пункте ввоза до выпуска.");
  if (p === "quarantine") return b("The animals are held in the veterinary quarantine for the period on the import permit, for observation and tests; you provide their care and feed until they are released.", "تُحجز الحيوانات في المحجر البيطري طوال المدة المحددة في إذن الاستيراد للمراقبة والفحوص، وتتولون رعايتها وإطعامها حتى الإفراج عنها.", "Животные содержатся в ветеринарном карантине в течение срока, указанного в разрешении на ввоз, для наблюдения и испытаний; уход и корм до выпуска обеспечиваете вы.");
  return regimeOf(o)?.onDocuments ?? b("Released on documents.", "يُفرج عنها على المستندات.", "Выпускаются по документам.");
}

