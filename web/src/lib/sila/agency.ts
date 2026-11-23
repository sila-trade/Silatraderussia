import { countOf, msg, renderBi, fragment, counted } from "./msg";
import { spellOut, spelled } from "./spell";
import { fmtDate, homeDay, homeDays } from "../format";
import { agenciesAct, agenciesOn, clock } from "./env";
import { type Bi, arFem, lowerFirst, listIn, ruOf, lowerFirstRu } from "../i18n";
import { docOf, hasArrived, isOpen, landIn, measuresOn, RELEASED_BY, shipped } from "./engine";
import { PERIODS } from "./periods";
import { DESK, type Desk, type DeskCheck, GERMPLASM, type Step, VET_POSTS } from "./desk";
export { PLAN_RULES } from "./desk";
import { DOC, onList, POSTS, VEHICLES } from "./catalog";
import { LIVE_ANIMALS } from "./regulation/lists";
import { agencyOwn } from "./gov";
import { docsOf } from "./regulation";
import { authoritiesOf, authority, authorityOf, type BodyId, bodyName, bodyOf, type Cite, citeText } from "./law";
import { dotted, lineOf } from "./tariff";
import { finalOutcome, type AgencyPath, type AgencySide, type ChecklistItem, type DocType, type Line, type Measure, type Org, type Outcome, type Shipment, type State } from "./types";

/** an agency as a sentence names it: in full, with the abbreviation it goes by (the Federal Service for Surveillance on Consumer Rights Protection and Human Wellbeing (Rospotrebnadzor)) */
const called = (o: { name?: Bi; short: Bi }) => (!o.name || o.short.en === o.name.en || o.short.en.includes("(") ? o.short : { en: `${o.name.en} (${o.short.en})`, ar: o.name.ar, ru: `${ruOf(o.name)} (${ruOf(o.short)})` });


// initials of a body spelled out the first time a text uses them (spell.ts)
const b = (en: string, ar: string, ru?: string): Bi => ({ en: spellOut(en), ar, ru });

// The bodies that control the goods at the border besides customs see what is coming to them before it arrives: the
// files whose goods the EAEU's and Russia's lists send to them, with their documents checked against the body's own
// rules, so mistakes can be corrected before the goods land, and the control planned so the importer and its customs
// representative know what is coming. Their decisions are made in their own systems (Россельхознадзор's FGIS Argus and
// Mercury); Sila carries the importer's request and records the decision with the body's reference.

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

/** Another body's permits and approvals an agency's rules may name (Rosselkhoznadzor's permit for fish Rospotrebnadzor releases): read on the file it is asked on (gov.ts lawAsks), not the agency's own certificates. */
const PERMITS: DocType[] = ["IMPPERMIT", "TYPE", "REGCERT", "COC", "DOCONF", "SGR", "AGENCY"];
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
  // with every document its requirements ask of a file (regulation/requirements.ts): Rospotrebnadzor reads the temperature records,
  // Rosselkhoznadzor's permit for fish, the Sudan-dye certificate and the CITES permit for caviar as well as its health certificate
  const law = docsOf(authority(o)).filter((t) => t !== "INV" && t !== "PL" && !PERMITS.includes(t));
  if (!r) return undefined;
  const certificates = r.scheme === "own" ? agencyOwn(o) : [...new Set([...r.certificates, ...law])];
  // what it reads: its certificates, and every other document its desk takes (Rosprirodnadzor's permit takes the bill of lading)
  return { approves: approves(o), certificates, reads: [...new Set([...certificates, ...r.uses])], paths: Object.keys(r.paths) as AgencyPath[] };
}

/** The plan for the goods on arrival, in the agency's own terms. */
export const pathName = (o: Pick<Org, "id" | "agencies">, p: AgencyPath) => regimeOf(o)?.paths[p] ?? b(p, p);
/** A day and place to expect: always for food (the visual inspection is at the port too); for goods under a technical regulation unless cleared on documents. */
export const needsBooking = (o: Pick<Org, "id" | "agencies">, p: AgencyPath) => p !== "documents" || (regimeOf(o)?.bookOnDocuments ?? true);
export const bookingKind = (p: AgencyPath): "sample" | "inspection" => (p === "sample" ? "sample" : "inspection");

export const BOOKING: Record<"sample" | "inspection", Bi> = { sample: b("Sampling", "أخذ العينات", "Отбор проб"), inspection: b("Inspection", "المعاينة", "Досмотр") };

/** Where the agency checks the goods: the importer's warehouse is the other choice, for goods released under undertaking. */
export const PLACES: Bi[] = [b("Port inspection yard", "ساحة المعاينة في الميناء", "Площадка досмотра в порту"), b("Importer's warehouse", "مستودع المستورد", "Склад импортера")];


/** The goods lines as the invoice gives them, or the file's own until it arrives. */
const linesOf = (st: Pick<State, "docs">, s: Shipment): Line[] => docOf(st, s, "INV")?.lines ?? s.lines;
const hs6 = (hs: string) => hs.replace(/\D/g, "").slice(0, 6);

/** The agencies the ТН ВЭД names for a file's goods, by the FCS's numbers. */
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
 * Who decides on the goods after the declaration, one line per body: each in its own system (Rospotrebnadzor's Imported Food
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
  return { en: lines.map((x) => x.en).join(" "), ar: lines.map((x) => x.ar).join(" "), ru: lines.map((x) => ruOf(x)).join(" ") };
}

/** The files an agency sees: ones that reached it before arrival (policy: atAgency), not cancelled, with goods it approves. */
export const agencyFiles = (st: State, o: Org) => st.shipments.filter((s) => s.customs.shared && !!s.customs.agencies?.includes(o.id) && !s.cancelled && forAgency(st, s, o));

/** The goods lines that need the agency (all of them for goods under a technical regulation the tariff lists under a decree). */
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
  return !!s.eta && homeDays(s.eta, clock()) <= backstopDays(o);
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

// ------------------------------------------------------------------ the risk on the goods

/**
 * Whether the body samples the goods whatever else: "high" where the supplier is under its enhanced laboratory control
 * (it refused a consignment of the supplier's before: the body's record, as Sila holds it), "unset" otherwise: the
 * body's risk management system sets the control on the consignment.
 */
export type Risk = "high" | "medium" | "low" | "unset";
export const RISK: Record<Risk, Bi> = { high: b("Enhanced laboratory control", "Enhanced laboratory control", "Усиленный лабораторный контроль"), medium: b("Medium risk", "Medium risk", "Средний риск"), low: b("Low risk", "Low risk", "Низкий риск"), unset: b("Risk set in the body's risk management system", "Risk set in the body's risk management system", "Риск определяет система управления рисками органа") };

/** A line's risk at the body: enhanced laboratory control where it refused the supplier's goods before; else its system's. */
export function lineRisk(st: Pick<State, "orgs" | "shipments" | "docs">, s: Shipment, _l: Line, o: Pick<Org, "id">): { risk: Risk; reason: Bi } {
  const exp = st.orgs[s.exporter];
  const failed = refusals(st, s.exporter, o.id);
  return failed.length
    ? { risk: "high", reason: b(`${countOf("shipment", failed.length).en} from ${exp?.short.en ?? "the supplier"} refused, the last on ${de(failed[0].at)}`, `${failed.length} consignments from ${exp?.short.en ?? "the supplier"} refused`, `Отклонено партий от ${exp ? ruOf(exp.short) : "поставщика"}: ${failed.length}, последняя — ${dr(failed[0].at)}`) }
    : { risk: "unset", reason: RISK.unset };
}

// ------------------------------------------------------------------ measures and outcomes

/**
 * A supplier's consignments the agency refused, newest first: its whole record on Sila, which puts the supplier's goods
 * under the body's enhanced laboratory control.
 */
export const refusals = (st: Pick<State, "orgs">, exporter: string, org: string) =>
  (st.orgs[exporter]?.refused ?? []).filter((r) => r.org === org).sort((x, y) => y.at.localeCompare(x.at));

/** Whether an agency's rules provide precautionary measures on products (its directives on a product or a supplier). */
export const takesMeasures = (o?: Pick<Org, "id" | "agencies">) => !!regimeOf(o)?.measures;

/** The outcomes an agency decides in its own system, recorded on the file. */
export const outcomesOf = (o?: Pick<Org, "id" | "agencies">) => Object.keys(regimeOf(o)?.outcomes ?? {}) as Outcome[];
const OUTCOME_WORDS: Record<Outcome, Bi> = { released: b("Released", "أُفرج عنها", "Выпущено"), temporary: b("Released under undertaking", "إفراج مؤقت بتعهد", "Выпущено под обязательство"), retest: b("Further testing", "اختبارات إضافية", "Дополнительные испытания"), reexport: b("Refused: re-export", "مرفوضة: إعادة التصدير", "Отклонено: обратный вывоз"), destroy: b("Refused: destruction", "مرفوضة: الإتلاف", "Отклонено: уничтожение"), refused: b("Refused", "مرفوضة", "Отклонено"),
  quarantine: b("Held in quarantine", "محجوزة في المحجر", "Задержано в карантине"), treat: b("Treatment", "المعالجة", "Обработка"), circulation: b("Permitted to circulate", "صُرّح بتداولها", "Разрешено к обороту") };
export const outcomeName = (o: Pick<Org, "id" | "agencies"> | undefined, k: Outcome): Bi => regimeOf(o)?.outcomes[k]?.name ?? OUTCOME_WORDS[k];
/** What follows an outcome's colon in its name ("…: re-export within 30 days"), said beside the badge that names the
 * outcome; none where its name has no colon. Taken from the name as written, before any screen sets its parts apart. */
export const outcomeDetail = (o: Pick<Org, "id" | "agencies"> | undefined, k: Outcome): Bi | undefined => {
  const n = outcomeName(o, k), part = (x: string) => x.split(":").slice(1).join(":").trim(), en = part(n.en), ar = part(n.ar);
  return en && ar ? { en, ar } : undefined;
};
/**
 * The decision ends the desk's part on the goods: by its own law (the Ministry of Health's release to the licensed
 * warehouse leaves the permission to circulate to come), else as the kind reads (a hold or a re-test doesn't).
 */
export const finalFor = (o: Pick<Org, "id" | "agencies"> | undefined, k: Outcome) => regimeOf(o)?.outcomes[k]?.final ?? finalOutcome(k);
/** The same two, by the body (its authority) whether or not it works on Sila: its law says what a decision means. */
export const outcomeAt = (body: string, k: Outcome): Bi => DESK[body]?.outcomes[k]?.name ?? OUTCOME_WORDS[k];
export const finalAt = (body: string, k: Outcome) => DESK[body]?.outcomes[k]?.final ?? finalOutcome(k);
export const isRefusal = (k: Outcome) => k === "reexport" || k === "destroy" || k === "refused";

const lowerFirstBi = (x: Bi): Bi => ({ en: lowerFirst(x.en), ar: x.ar, ru: lowerFirst(ruOf(x)) });
const lower = (x: Bi): Bi => ({ en: lowerFirst(x.en), ar: x.ar, ru: lowerFirst(ruOf(x)) });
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

// ------------------------------------------------------------------ the checks

/** `fixed`: a corrected document can put it right (not so for the goods themselves, such as their shelf life). */
export type AgencyCheck = { key: string; label: Bi; state: "pass" | "warn" | "fail" | "pending"; detail: Bi; rule: Bi; cite: Cite[]; doc?: DocType; fixed?: false };

const de = (iso?: string) => (iso ? fmtDate(iso, "en") : ""), dr = (iso?: string) => (iso ? fmtDate(iso, "ru") : "");
/** a check's legal basis: the citations, and the same in words */
const by = (cs: Cite[]) => ({ cite: cs, rule: citeText(cs) });
const waiting = (d: Bi): Bi => b(`Waiting for the ${d.en.toLowerCase()}`, `بانتظار ${d.ar}`, `Ожидается: ${lowerFirstRu(ruOf(d))}`);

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
  // a permit, licence or approval in force when the goods arrive
  "in-force": (st, s, _o, c) => {
    if (!asked(s, c.doc)) return [];
    const d = docOf(st, s, c.doc!), name = DOC[c.doc!].name;
    return [check(c, !d ? { state: "pending", detail: waiting(name) }
      : !d.validUntil ? { state: "warn", detail: b("Gives no date it runs to, so it can't be checked against the arrival", "لا تذكر تاريخ انتهاء، فلا يمكن مطابقتها بموعد الوصول", "Не указан срок действия, поэтому его нельзя сверить с прибытием") }
        : homeDay(d.validUntil) < homeDay(arrival(s)) ? { state: "fail", detail: spelled(renderBi(msg("agencyRules.runsOut", { fem: { key: arFem(name.ar) ? "yes" : "no" }, number: { code: `${d.number}` }, until: { date: d.validUntil } }))) }
          : { state: "pass", detail: spelled(renderBi(msg("agencyRules.validTo", { fem: { key: arFem(name.ar) ? "yes" : "no" }, number: { code: `${d.number}` }, until: { date: d.validUntil } }))) })];
  },
  // a certificate issued before the goods shipped
  "before-shipping": (st, s, _o, c) => {
    if (!asked(s, c.doc)) return [];
    const d = docOf(st, s, c.doc!), name = DOC[c.doc!].name;
    return [check(c, !d ? { state: "pending", detail: waiting(name) }
      : !d.date ? { state: "warn", detail: b("Gives no date of issue", "لا تذكر تاريخ الإصدار", "Не указана дата выдачи") }
        : !s.etd ? { state: "pending", detail: spelled(renderBi(msg("agencyRules.issuedNoEtd", { at: { date: d.date } }))) }
          : homeDay(d.date) > homeDay(s.etd) ? { state: "fail", detail: spelled(renderBi(msg("agencyRules.issuedAfterShipped", { at: { date: d.date }, etd: { date: s.etd } }))) }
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
    const why = b("Required for vehicles: the year of manufacture decides the line of the EAEU tariff (TN VED) and the duty (the Common Customs Tariff, Chapter 87), and the type approval or the vehicle's safety certificate (ТР ТС 018/2011)", "Required for vehicles: the year of manufacture decides the line of ТН ВЭД ЕАЭС and the duty (the Common Customs Tariff, Chapter 87), and the type approval or the vehicle's safety certificate (ТР ТС 018/2011)", "Требуется для транспортных средств: год выпуска определяет подсубпозицию ТН ВЭД ЕАЭС и ставку пошлины (Единый таможенный тариф, группа 87), а также ОТТС или СБКТС (ТР ТС 018/2011)");
    (e.lines ?? []).forEach((l, i) => { const code = goods[i]?.hs || l.hs; if (code && onList(VEHICLES, code)) out.push({ key: `lines.${i}.year`, why }); });
  }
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

/**
 * The plan for the goods: the first step of the desk's plan (desk.ts) that applies sets it. Each step's condition is one
 * of the vocabulary below; each is built from the desk's record (its plan, the law's words) and what on this file
 * brings it in.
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
  // the supplier's record: a consignment refused before puts its goods under enhanced laboratory control
  enhanced: (x, step) => { const r = x.lines.map((l) => lineRisk(x.st, x.s, l, x.o)).find((y) => y.risk === "high"); return r ? stepCall(x, step, [{ text: r.reason, cite: step.rule.cite }]) : undefined; },
  // ---- Россельхознадзор: live animals to quarantine; semen, embryos and hatching eggs sampled
  "live-animals": (x, step) => { const ls = x.lines.filter((l) => onList(LIVE_ANIMALS, l.hs)); return ls.length ? stepCall(x, step, ls.map((l) => ({ text: lineAs(l, step.rule.when), cite: step.rule.cite }))) : undefined; },
  germplasm: (x, step) => { const ls = x.lines.filter((l) => GERMPLASM.includes(hs6(l.hs))); return ls.length ? stepCall(x, step, ls.map((l) => ({ text: lineAs(l, step.rule.when), cite: step.rule.cite }))) : undefined; },
};

/** For the importer and broker: what the agency's plan means for them. */
export function planMeaning(o: Pick<Org, "id" | "agencies">, p: AgencyPath): Bi {
  if (p === "sample") return b("Samples go to the lab and the goods wait for the results, at the point of entry or in your own licensed warehouse if the agency agrees.", "تذهب العينات إلى المختبر وتنتظر البضاعة النتائج، في المنفذ أو في مستودعكم المرخّص إن وافقت الجهة.", "Пробы направляются в лабораторию, а товары ждут результатов в пункте ввоза или на вашем лицензированном складе, если орган согласится.");
  if (p === "inspection") return b("The goods are inspected at the point of entry before release.", "تُفحص البضاعة في المنفذ قبل الإفراج.", "Товары досматриваются в пункте ввоза до выпуска.");
  if (p === "quarantine") return b("The animals are held in the veterinary quarantine for the period on the import permit, for observation and tests; you provide their care and feed until they are released.", "تُحجز الحيوانات في المحجر البيطري طوال المدة المحددة في إذن الاستيراد للمراقبة والفحوص، وتتولون رعايتها وإطعامها حتى الإفراج عنها.", "Животные содержатся в ветеринарном карантине в течение срока, указанного в разрешении на ввоз, для наблюдения и испытаний; уход и корм до выпуска обеспечиваете вы.");
  return regimeOf(o)?.onDocuments ?? b("Released on documents.", "يُفرج عنها على المستندات.", "Выпускаются по документам.");
}

