import { msg, renderBi, fragment } from "./msg";
import { spellOut, spelled } from "./spell";
import type { Bi } from "../i18n";
import { agencyLines, lineRisk, measuresFor } from "./agency";
import { authority, BODY, type BodyId, bodyName, bodyShort, citeText, DESKS, INSTRUMENT } from "./law";
import { DOC, docRef } from "./catalog";
import { docOf, factsOf } from "./engine";
import { GROUPS, type Group, requirementsAt, type TariffLine, type TestItem } from "./regulation";
import { lineOf, tariffLines } from "./tariff";
import type { DocType, Line, Org, Shipment, State } from "./types";

import { ruOf } from "../i18n";
import { HOME } from "./home";
// Proof of conformity: for each kind of controlled goods on a file, the rule the body that controls them at the border
// applies, the proof it accepts, what of it is on the file and what is missing. Testing is by risk: the body samples
// where its risk management system or a measure on the goods calls for it.
//
// - Россельхознадзор (Решение КТС № 317 and its Regulation on veterinary control; Решение КТС № 318 and Решение
//   Совета ЕЭК № 157 on plant quarantine): food of animal origin comes with the exporting country's veterinary
//   certificate, and the import permit where the goods need one; the officer checks the documents and the goods at the
//   point of entry and samples for the laboratory as the risk calls for. A supplier whose consignments it refused is
//   under enhanced laboratory control: its consignments are sampled and held until the results. What the laboratory
//   looks for is what the technical regulations set limits for (ТР ТС 021/2011, 033/2013, 034/2013).
// - Any other body: what its law asks of the goods (requirements.ts), the documents first.
//
// Every judgement here is a fixed rule on the codes and the documents' confirmed fields. What is sampled and tested,
// and the decision, are the body's, in its own system.

// initials of a body spelled out the first time a text uses them (spell.ts)
const b = (en: string, ru?: string): Bi => ({ en: spellOut(en), ru });

// the groups and their tests live with the requirements (regulation/tests.ts)
export { GROUPS, type Group, type Scheme, type Source, type TestItem } from "./regulation";

const digits = (hs: string) => hs.replace(/\D/g, "");

/**
 * The proof a body accepts for each way of showing the goods are safe, in the order an officer weighs it. What is on the
 * file and what is missing are judged against these (standingOf).
 */
export function acceptedFor(group: Group, _lines: Line[]): Bi[] {
  switch (group.scheme) {
    case "food": return [
      b("Veterinary certificate from the exporting country", "Ветеринарный сертификат страны-экспортера"),
      b("Rosselkhoznadzor's import permit, where the goods need one", "Разрешение Россельхознадзора на ввоз, если оно требуется"),
      b("Test reports: they help, but Rosselkhoznadzor may still sample", "Протоколы испытаний: помогают, но Россельхознадзор все равно может отобрать пробы"),
    ];
    case "law": return group.accepts ?? [];
  }
}

/** The group for one goods line at one agency: the most specific code that matches, else the agency's general rules. */
export function groupFor(agency: string, hs: string): Group | undefined {
  const code = digits(hs);
  const longest = (g: Group) => Math.max(0, ...g.hs.filter((p) => code.startsWith(p)).map((p) => p.length));
  const hit = GROUPS.filter((g) => g.agency === agency && longest(g) > 0).sort((a, c) => longest(c) - longest(a))[0];
  return hit ?? GROUPS.find((g) => g.agency === agency && g.hs.length === 0);
}

/** Each group a file's goods fall in at an agency, with the lines in it. */
export function groupsOn(agency: string, lines: Line[]): { group: Group; lines: Line[] }[] {
  const out = new Map<string, { group: Group; lines: Line[] }>();
  for (const l of lines) {
    const g = groupFor(agency, l.hs);
    if (!g) continue;
    const x = out.get(g.id) ?? { group: g, lines: [] };
    x.lines.push(l);
    out.set(g.id, x);
  }
  return [...out.values()];
}

// ------------------------------------------------------------------ what the file holds

/** One piece of proof: on the file (with its reference and what makes it good), or missing (and what it would be). */
export type Proof = { doc?: DocType; what: Bi; detail?: Bi };
/**
 * Where a group stands: `missing` the proof the body accepts that isn't on the file (what needs attention), `onFile` what
 * is, `testing` when the body tests, in a line, and `tests` whether the tests below are the way to conformity
 * (`needed`) or only what a sample would be checked for (`if-sampled`).
 */
export type Standing = { group: Group; lines: Line[]; missing: Proof[]; onFile: Proof[]; testing: Bi; tests: "needed" | "if-sampled"; held?: true };
/** Each kind of goods a body controls on the file, and where it stands. */
export type Conformity = { groups: Standing[] };

/** A file's goods lines as the tariff has them, for the requirements' triggers. */
// (with the rows of the conformity lists the declarant said the goods aren't the products of left out)
const tariffOf = (lines: Line[], s?: Pick<Shipment, "unlisted">): TariffLine[] => lines.flatMap((l) => (lineOf(l.hs) ? tariffLines([l], s?.unlisted) ?? [] : []));

/**
 * The groups of an agency without groups of its own in regulation/tests.ts: one per body under it whose law the goods
 * bring in, with what that law asks of them (requirements.ts): the documents, the inspections, the tests.
 */
function lawGroups(auth: string, lines: Line[], s: Shipment): { group: Group; lines: Line[] }[] {
  const brought = requirementsAt(auth, tariffOf(lines, s), factsOf(s));
  const byBody = new Map<BodyId, typeof brought>();
  // an authority's own requirements go with its department that acts on these goods: one group, as one desk decides
  const depts = [...new Set(brought.map((x) => x.r.body))].filter((d) => BODY[d]?.parent);
  const desk = (body: BodyId) => BODY[body]?.parent ? body : depts.find((d) => BODY[d]?.parent === body) ?? body;
  for (const x of brought) byBody.set(desk(x.r.body), [...(byBody.get(desk(x.r.body)) ?? []), x]);
  return [...byBody].map(([body, xs]) => {
    const codes = new Set(xs.flatMap((x) => x.lines.map((l) => l.code)));
    const test = (x: (typeof xs)[number]): TestItem => ({ what: x.r.what, cite: x.r.cite, basis: citeText(x.r.cite).en });
    const laws = [...new Set(xs.flatMap((x) => x.r.cite.map((c) => c.law)))].filter((id) => INSTRUMENT[id]);
    return {
      group: {
        id: `law-${body}`, agency: auth, scheme: "law" as const, hs: [], goods: bodyName(body),
        tests: xs.filter((x) => x.r.kind === "sampling").map(test),
        // (a ban stays a ban where the body's exemption from it is a document: the vehicle age limit)
        inspect: xs.filter((x) => ["inspection", "prohibition", "hold", "licence", "approval"].includes(x.r.kind) && (!x.r.doc || x.r.kind === "prohibition")).map((x) => x.r.what),
        accepts: xs.filter((x) => x.r.doc && !x.r.onList && x.r.kind !== "prohibition").map((x) => x.r.what),
        sources: laws.map((id) => ({ name: INSTRUMENT[id].title.en, url: INSTRUMENT[id].source })),
      },
      lines: lines.filter((l) => codes.has(lineOf(l.hs)?.code ?? "")),
    };
  });
}

/** The documents an agency's requirements ask for these lines (requirements.ts): on the file, or missing. */
function askedProofs(st: State, s: Shipment, auth: string, lines: Line[], skip: DocType[] = []) {
  const missing: Proof[] = [], onFile: Proof[] = [];
  const seen = new Set<DocType>(skip);
  for (const { r } of requirementsAt(auth, tariffOf(lines, s), factsOf(s))) {
    if (!r.doc || !r.ask || r.onList || seen.has(r.doc)) continue;
    seen.add(r.doc);
    const name = r.ask.label ?? DOC[r.doc].name;
    const d = docOf(st, s, r.doc);
    if (d) onFile.push({ doc: r.doc, what: spelled(docRef(name, d.number)) });
    else missing.push({ doc: r.doc, what: name });
  }
  return { missing, onFile };
}

export function standingOf(st: State, s: Shipment, o: Org): Conformity {
  const auth = authority(o);
  const all = GROUPS.some((g) => g.agency === auth) ? groupsOn(auth, agencyLines(st, s, o)) : lawGroups(auth, agencyLines(st, s, o), s);
  const groups = all.map(({ group, lines }): Standing => {
    const missing: Proof[] = [], onFile: Proof[] = [];
    // any group of a body's own law: what its law asks of the goods; the tests, where its law sets them, are its own
    if (group.scheme === "law") {
      const asked = askedProofs(st, s, auth, lines);
      return { group, lines, ...asked, tests: "if-sampled" as const,
        testing: group.tests.length ? b("Tested before release as its law sets; decided in its own system.", "Испытывается до выпуска, как установлено его законом; решение — в его собственной системе.") : b("Decided in its own system.", "Решается в его собственной системе.") };
    }
    // food of animal origin: the exporting country's veterinary certificate is the proof; sampling by risk
    const vet = docOf(st, s, "VET");
    if (vet) onFile.push({ doc: "VET", what: spelled(docRef(DOC.VET.name, vet.number)), ...(vet.issuingBody ? { detail: vet.issuingBody } : {}) });
    else missing.push({ doc: "VET", what: DOC.VET.name });
    // the other documents the body's rules ask of these goods (the import permit, a CITES permit)
    const more = askedProofs(st, s, auth, lines, ["VET", "PL", "INV", "COO"]);
    missing.push(...more.missing); onFile.push(...more.onFile);
    const coa = docOf(st, s, "COA");
    if (coa && !onFile.some((p) => p.doc === "COA")) onFile.push({ doc: "COA", what: spelled(renderBi(msg("conformity.standingOf.8", { number: { code: `${coa.number}` } }))) });
    const risks = lines.map((l) => lineRisk(st, s, l, o));
    const top = risks.find((r) => r.risk === "high") ?? risks[0];
    const every = measuresFor(st, s, o.id).find((m) => m.action !== "ban");
    // as the plan's rules read (desk.ts): a measure, or enhanced laboratory control on the supplier, has the goods sampled
    // and held; otherwise documentary and physical control, with samples as the body's risk management system calls for
    const either = b("documentary and physical control at the point of entry, with samples for the laboratory as the risk calls for.", "документарный и физический контроль в пункте пропуска, пробы в лабораторию — по риску.");
    const who = o.short;
    const testing = every ? b(`Samples from every shipment (a measure of ${who.en} on these goods); the goods held until the results.`, `Пробы от каждой поставки (мера ${ruOf(who)} в отношении этих товаров); товары задерживаются до получения результатов.`)
      : top.risk === "high" ? b(`Enhanced laboratory control: samples for the lab; the goods held until the results. ${sentence(top.reason.en)}`, `Усиленный лабораторный контроль: пробы в лабораторию; товары задерживаются до получения результатов. ${sentence(ruOf(top.reason))}`)
        : spelled(renderBi(msg("conformity.standingOf.9", { who: { text: who }, either: { text: either } })));
    return { group, lines, missing, onFile, testing, tests: "if-sampled" as const, ...(every || top.risk === "high" ? { held: true as const } : {}) };
  });
  return { groups };
}

/**
 * A control still owed on a file, for customs: `line` who makes it, in one short line; `goods` the kind of goods it is on;
 * `tests` what a sample is tested for, each with the provision that sets the limit; `inspect` what the inspector checks
 * on the consignment. Both lists are the body's rules on these goods (regulation/tests.ts, requirements.ts): what is
 * sampled, and the decision, stay the body's, in its own system.
 */
export type Owed = { line: Bi; goods: Bi; tests: TestItem[]; inspect: Bi[] };
/** The file's Tests tab: every control still owed on it (testsRequired). */
export type TestsList = Owed[];

/**
 * The control a body that checks the goods at the border still makes on these goods that no document on the file answers
 * (the owner, 2 November), with the tests and inspections it makes named: the file's Tests tab, for the importer, its
 * broker and customs, as a note, and for the agencies once they have desks (the owner, 15 December).
 * Россельхознадзор's inspection of food on arrival, with samples by risk; another body's tests before release where the
 * documents its law asks aren't on the file. A test a document on the file covers isn't one.
 */
export function testsRequired(st: State, s: Shipment): TestsList {
  const out: Owed[] = [];
  for (const [id, numbers] of Object.entries(DESKS)) {
    const body = id as BodyId, who = bodyShort(body);
    // (the body's company on Sila where it has one, whose measures are on record by its id; else the body itself)
    const o = Object.values(st.orgs).find((x) => x.kind === "agency" && !x.removed && authority(x) === id)
      ?? { id, kind: "agency", name: bodyName(body), short: who, agencies: numbers, country: HOME.country, city: { en: "", ru: "" } } as unknown as Org;
    if (!agencyLines(st, s, o).length) continue;
    for (const g of standingOf(st, s, o).groups) {
      const named = { goods: g.group.goods, tests: g.group.tests, inspect: g.group.inspect };
      if (g.group.scheme === "food") out.push({ line: g.held ? spelled(fragment(msg("conformity.testsOwed.2", { who: { text: who } })))
        : spelled(fragment(msg("conformity.testsOwed.3", { who: { text: who } }))), ...named });
      else if (g.group.tests.length && g.missing.length) out.push({ line: spelled(fragment(msg("conformity.testsOwed.5", { who: { text: who } }))), ...named });
    }
  }
  return [...new Map(out.map((x) => [`${x.line.en}|${x.goods.en}`, x])).values()];
}

// a reason as its own sentence: capital first, one full stop
function sentence(t: string): string {
  const x = t.charAt(0).toUpperCase() + t.slice(1);
  return /[.!?]$/.test(x) ? x : `${x}.`;
}
