import { msg, renderBi, fragment } from "./msg";
import { spellOut, spelled } from "./spell";
import type { Bi } from "../i18n";
import { fmtDate, kwDay } from "../format";
import { agencyLines, kucasClass, lineRisk, measuresFor, regimeOf } from "./agency";
import { authority, BODY, type BodyId, bodyName, bodyShort, citeText, DESKS, INSTRUMENT } from "./law";
import { DOC, docRef, HALAL_HS, onList } from "./catalog";
import { docOf, factsOf } from "./engine";
import { GROUPS, type Group, requirementsAt, type TariffLine, type TestItem } from "./regulation";
import { lineOf } from "./tariff";
import { agenciesOn, clock } from "./env";
import type { DocType, Line, Org, Shipment, State } from "./types";
import { modeTerms } from "./mode-words";

import { ruOf } from "../i18n";
import { HOME } from "./home";
// Proof of conformity: for each kind of regulated goods on a file, the rule Kuwait applies, the proof it accepts in
// place of testing again, what of it is on the file and what is missing. Testing is the exception: Kuwait accepts the
// international schemes it recognises, and the agency tests where the proof is missing, or by its own risk system.
//
// - PAI (KUCAS, Public Authority for Industry guidelines and Bureau Veritas' KUCAS data sheet rev. 8.2, 2022): goods
//   conform to Kuwaiti, then Gulf, then international, then national standards, in that order, with Kuwait's national
//   deviations; shown by test reports from an ISO/IEC 17025 accredited laboratory or one PAI recognises. Full tests give
//   a technical evaluation valid 2 years, 3 for an IECEE CB report; each consignment then needs a technical inspection
//   report from a PAI-approved body. Without them, PAI samples on arrival and tests at its laboratory. The Kuwait
//   Quality Mark exempts; tyres with a GCC conformity certificate need no technical evaluation.
// - Gulf low-voltage regulation (GSO BD-142004-01, List (2) TC143307-01; GSO's customs guidance): the listed
//   appliances need a notified body's type-examination certificate and the G-mark with its tracking QR. The certificate
//   and the declaration of conformity are the proof for routine import inspection; test reports are asked for only
//   where there is reason to doubt them.
// - PAFN (Ministerial Resolution 6/2023): a health certificate from the exporting country's competent authority, halal
//   certificates from bodies Kuwait accredits for meat and animal-origin ingredients (Art. 18–26). After the visual
//   inspection the inspector samples for PAFN's laboratories or those it accredits (Art. 34), or keeps to the visual
//   inspection where PAFN's risk programme provides for it (Art. 35); high-risk food is sampled and held (Art. 1, 6, 49).
//   What the laboratory looks for is what Art. 2–4 make food harmful, spoiled or adulterated for, against the Gulf
//   standards that set the limits (Art. 5(5): Kuwaiti, then Gulf, then international standards).
//
// Every judgement here is a fixed rule on the codes and the documents' confirmed fields. What is sampled and tested,
// and the release, are the agency's, in its own system.

// initials of a body spelled out the first time a text uses them (spell.ts)
const b = (en: string, ar: string, ru?: string): Bi => ({ en: spellOut(en), ar, ru });

// the groups and their tests live with the requirements (regulation/tests.ts)
export { GROUPS, type Group, type Scheme, type Source, type TestItem } from "./regulation";

const digits = (hs: string) => hs.replace(/\D/g, "");
/** Meat and the animal-origin ingredients that need a halal certificate. */
const halalGoods = (hs: string) => onList(HALAL_HS, hs);

/**
 * The proof Kuwait accepts for each way of showing conformity, in the order an officer weighs it: an international or
 * Gulf scheme's certificate first, test reports only where the scheme asks for them. What is on the file and what is
 * missing are judged against these (standingOf).
 */
export function acceptedFor(group: Group, lines: Line[]): Bi[] {
  switch (group.scheme) {
    case "gmark": return [
      b("G-mark certificate from a GSO notified body", "شهادة علامة G من جهة مُخطَرة لدى الهيئة الخليجية", "Сертификат знака G от уполномоченного органа GSO"),
      b("The maker's declaration of conformity", "إقرار المطابقة من الصانع", "Декларация производителя о соответствии"),
      b("Test reports only if there is doubt", "تقارير الاختبار عند الشك فقط", "Протоколы испытаний — только при сомнениях"),
    ];
    case "kucas": return [
      b("Kuwait Quality Mark: no tests", "علامة الجودة الكويتية: دون اختبارات", "Знак качества Кувейта: без испытаний"),
      b("CB certificate: valid 3 years", "شهادة CB: صالحة 3 سنوات", "Сертификат CB: действует 3 года"),
      b("Accredited lab test report (ISO/IEC 17025): valid 2 years", "تقرير اختبار من مختبر معتمد (ISO/IEC 17025): صالح سنتين", "Протокол испытаний аккредитованной лаборатории (ISO/IEC 17025): действует 2 года"),
      b("Inspection report for each shipment", "تقرير فحص لكل شحنة", "Отчет об инспекции на каждую поставку"),
    ];
    case "gcc": return [
      b("GCC conformity certificate", "شهادة المطابقة الخليجية", "Сертификат соответствия ССАГПЗ"),
      b("Or an accredited lab test report: valid 2 years", "أو تقرير اختبار من مختبر معتمد: صالح سنتين", "Или протокол испытаний аккредитованной лаборатории: действует 2 года"),
      b("Inspection report for each shipment", "تقرير فحص لكل شحنة", "Отчет об инспекции на каждую поставку"),
    ];
    case "food": return [
      b("Health certificate from the exporting country", "شهادة صحية من بلد التصدير", "Санитарный сертификат страны-экспортера"),
      ...(lines.some((l) => halalGoods(l.hs)) ? [b("Halal certificate", "شهادة حلال", "Сертификат халяль")] : []),
      b("Lab analysis certificate: helps, but PAFN may still sample", "شهادة تحليل مخبري: تساعد، وقد تسحب هيئة الغذاء عينة مع ذلك", "Сертификат лабораторного анализа: помогает, но PAFN все равно может отобрать пробы"),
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
 * Where a group stands: `missing` the proof Kuwait accepts that isn't on the file (what needs attention), `onFile` what
 * is, `testing` when the agency tests, in a line, and `tests` whether the tests below are the way to conformity
 * (`needed`) or only what a sample would be checked for (`if-sampled`).
 */
export type Standing = { group: Group; lines: Line[]; missing: Proof[]; onFile: Proof[]; testing: Bi; tests: "needed" | "if-sampled"; held?: true };
/** The consignment as a whole (KUCAS: one technical inspection report per consignment), then each kind of goods. */
export type Conformity = { consignment?: { missing?: Proof; onFile?: Proof }; groups: Standing[] };

const de = (iso?: string) => (iso ? fmtDate(iso, "en") : ""), da = (iso?: string) => (iso ? fmtDate(iso, "ar") : ""), dr = (iso?: string) => (iso ? fmtDate(iso, "ru") : "");
const yearsAfter = (iso: string, n: number) => { const d = new Date(iso); d.setUTCFullYear(d.getUTCFullYear() + n); return d.toISOString(); };

/** A file's goods lines as the tariff has them, for the requirements' triggers. */
const tariffOf = (lines: Line[]): TariffLine[] => lines.flatMap((l) => { const k = lineOf(l.hs); return k ? [k] : []; });

/**
 * The groups of an agency without groups of its own in regulation/tests.ts: one per body under it whose law the goods
 * bring in, with what that law asks of them (requirements.ts): the documents, the inspections, the tests.
 */
function lawGroups(auth: string, lines: Line[], s: Shipment): { group: Group; lines: Line[] }[] {
  const brought = requirementsAt(auth, tariffOf(lines), factsOf(s));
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
  for (const { r } of requirementsAt(auth, tariffOf(lines), factsOf(s))) {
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
  const arrival = s.eta ?? new Date(clock()).toISOString();
  const tir = docOf(st, s, "KTIR");
  const auth = authority(o);
  const all = GROUPS.some((g) => g.agency === auth) ? groupsOn(auth, agencyLines(st, s, o)) : lawGroups(auth, agencyLines(st, s, o), s);
  // each KUCAS consignment: inspected before shipping by a PAI-approved body, or by PAI at the port
  const consignment = regimeOf(o)?.scheme !== "conformity" || !all.length ? undefined : tir
    ? { onFile: { doc: "KTIR" as const, what: spelled(renderBi(msg("conformity.standingOf.1", { number: { code: `${tir.number}` } }))),
      ...(tir.body ?? tir.issuingBody ? { detail: b(tir.body ?? tir.issuingBody?.en ?? "", tir.body ?? tir.issuingBody?.ar ?? "") } : {}) } }
    : { missing: { doc: "KTIR" as const, what: b("Inspection report for this shipment", "تقرير فحص لهذه الشحنة", "Отчет об инспекции этой поставки"), detail: spelled(renderBi(msg("conformity.standingOf.2", { arrivalAt: { text: modeTerms(s.mode).arrivalAt } }))) } };
  const groups = all.map(({ group, lines }): Standing => {
    const missing: Proof[] = [], onFile: Proof[] = [];
    const sampled = () => kucasClass(lines[0].hs) === "process"
      ? b("No test needed. PAI often samples these.", "لا يلزم اختبار. تسحب هيئة الصناعة منها عينات كثيراً.", "Испытания не нужны. PAI часто отбирает пробы таких товаров.")
      : b("No test needed. PAI may take a random sample.", "لا يلزم اختبار. قد تسحب هيئة الصناعة عينة عشوائية.", "Испытания не нужны. PAI может отобрать случайную пробу.");
    if (group.scheme === "gmark") {
      const g = docOf(st, s, "GTEC");
      const lapsed = g?.validUntil && kwDay(g.validUntil) < kwDay(arrival);
      if (g && !lapsed) onFile.push({ doc: "GTEC", what: b(`G-mark certificate ${g.number}`, `شهادة علامة G ${g.number}`, `Сертификат знака G ${g.number}`),
        detail: b([g.issuingBody?.en, g.validUntil && `valid to ${de(g.validUntil)}`].filter(Boolean).join(" · "), [g.issuingBody?.ar, g.validUntil && `سارية حتى ${da(g.validUntil)}`].filter(Boolean).join(" · ")) });
      else missing.push({ doc: "GTEC", what: b("G-mark certificate", "شهادة علامة G", "Сертификат знака G"),
        detail: lapsed ? b(`${g!.number} expired on ${de(g!.validUntil)}`, `${g!.number} انتهت في ${da(g!.validUntil)}`, `Срок действия ${g!.number} истек ${dr(g!.validUntil)}`) : undefined });
      const ok = !missing.length;
      return { group, lines, missing, onFile, tests: ok ? "if-sampled" as const : "needed" as const,
        testing: ok ? b("No test needed.", "لا يلزم اختبار.", "Испытания не нужны.") : b("Can't be sold without it.", "لا يجوز بيعها دونها.", "Без него продавать нельзя.") };
    }
    if (group.scheme === "gcc" && tir?.gcc) {
      onFile.push({ doc: "KTIR", what: spelled(renderBi(msg("conformity.standingOf.4", { gcc: { code: `${tir.gcc}` } }))) });
      return { group, lines, missing, onFile, tests: "if-sampled" as const, testing: b("No test needed.", "لا يلزم اختبار.", "Испытания не нужны.") };
    }
    if (group.scheme === "kucas" || group.scheme === "gcc") {
      const ter = tir?.ter;
      const until = ter ? yearsAfter(ter.tested, ter.cb ? 3 : 2) : undefined;
      if (ter && until && kwDay(until) >= kwDay(arrival)) onFile.push({ doc: "KTIR", what: b(`${ter.cb ? "CB certificate" : "Lab test report"} ${ter.number}`, `${ter.cb ? "شهادة CB" : "تقرير اختبار"} ${ter.number}`, `${ter.cb ? "Сертификат CB" : "Протокол лабораторных испытаний"} ${ter.number}`),
        detail: b(`Valid to ${de(until)}`, `ساري حتى ${da(until)}`, `Действует до ${dr(until)}`) });
      else missing.push({ doc: "KTIR", what: group.scheme === "gcc" ? b("GCC certificate or lab test report", "شهادة خليجية أو تقرير اختبار", "Сертификат ССАГПЗ или протокол лабораторных испытаний") : b("Lab test report or CB certificate", "تقرير اختبار أو شهادة CB", "Протокол лабораторных испытаний или сертификат CB"),
        detail: ter ? b(`${ter.number} expired on ${de(until)}`, `${ter.number} انتهى في ${da(until)}`, `Срок действия ${ter.number} истек ${dr(until)}`) : undefined });
      const ok = !missing.length;
      return { group, lines, missing, onFile, tests: ok ? "if-sampled" as const : "needed" as const,
        testing: ok ? sampled() : b("Test needed: PAI tests a sample on arrival.", "يلزم اختبار: تختبر هيئة الصناعة عينة عند الوصول.", "Нужны испытания: PAI испытывает пробу по прибытии.") };
    }
    // any other body: what its law asks of the goods; the tests, where its law sets them, are its own, in its system
    if (group.scheme === "law") {
      const asked = askedProofs(st, s, auth, lines);
      return { group, lines, ...asked, tests: "if-sampled" as const,
        testing: group.tests.length ? b("Tested before release as its law sets; decided in its own system.", "تُختبر قبل الإفراج كما ينص قانونها، ويُبتّ فيها في نظامها.", "Испытывается до выпуска, как установлено его законом; решение — в его собственной системе.") : b("Decided in its own system.", "يُبتّ فيها في نظامها.", "Решается в его собственной системе.") };
    }
    // food: the documents are the proof; sampling by risk, PAFN's decision
    const hc = docOf(st, s, "HEALTH");
    if (hc) onFile.push({ doc: "HEALTH", what: b(`Health certificate ${hc.number}`, `الشهادة الصحية ${hc.number}`, `Санитарный сертификат ${hc.number}`),
      ...(hc.issuingBody ? { detail: hc.issuingBody } : {}) });
    else missing.push({ doc: "HEALTH", what: b("Health certificate", "الشهادة الصحية", "Санитарный сертификат") });
    if (lines.some((l) => halalGoods(l.hs))) {
      const h = docOf(st, s, "HALAL");
      if (h) onFile.push({ doc: "HALAL", what: b(`Halal certificate ${h.number}`, `شهادة الحلال ${h.number}`, `Сертификат халяль ${h.number}`) });
      else missing.push({ doc: "HALAL", what: b("Halal certificate", "شهادة حلال", "Сертификат халяль") });
    }
    // the other documents PAFN's rules ask of these goods (temperature records, PAAF's permit for fish, the Sudan-dye
    // certificate, the CITES permit for caviar)
    const more = askedProofs(st, s, auth, lines, ["HEALTH", "HALAL", "PL", "INV", "COO"]);
    missing.push(...more.missing); onFile.push(...more.onFile);
    const coa = docOf(st, s, "COA");
    if (coa && !onFile.some((p) => p.doc === "COA")) onFile.push({ doc: "COA", what: spelled(renderBi(msg("conformity.standingOf.8", { number: { code: `${coa.number}` } }))) });
    const risks = lines.map((l) => lineRisk(st, s, l, o));
    const top = risks.find((r) => r.risk === "high") ?? risks.find((r) => r.risk === "medium") ?? risks.find((r) => r.risk === "low") ?? risks[0];
    const every = measuresFor(st, s, o.id).find((m) => m.action !== "ban");
    // as the plan's rules read (agency.ts PLAN_RULES): a measure or high risk has the food sampled and held (Art. 6, 34,
    // 49); otherwise samples after the visual inspection (Art. 34), or that inspection alone where PAFN's risk programme
    // for the food provides for it (Art. 35)
    const either = b("samples for the lab after the visual inspection, or the visual inspection alone where PAFN's risk programme for the food provides for it.", "عينات للمختبر بعد الفحص الظاهري، أو الاكتفاء بالفحص الظاهري حيث ينص على ذلك برنامج الهيئة لدرجة خطورة الغذاء.", "пробы в лабораторию после визуального осмотра или только визуальный осмотр, если это предусматривает программа рисков PAFN для этого продукта.");
    const testing = every ? b("Samples from every shipment (a PAFN measure on these goods); the food held until the results.", "عينات من كل شحنة (إجراء من الهيئة على هذه البضاعة)، ويُتحفظ على الغذاء حتى ظهور النتائج.", "Пробы от каждой поставки (мера PAFN в отношении этих товаров); продовольствие задерживается до получения результатов.")
      : top.risk === "high" ? b(`High risk: samples for the lab; the food held until the results. ${sentence(top.reason.en)}`, `خطورة عالية: عينات للمختبر، ويُتحفظ على الغذاء حتى ظهور النتائج. ${sentence(top.reason.ar)}`, `Высокий риск: пробы в лабораторию; продовольствие задерживается до получения результатов. ${sentence(ruOf(top.reason))}`)
        : top.risk === "unset" ? spelled(renderBi(msg("conformity.standingOf.9", { either: { text: either } })))
          : b(`${top.risk === "medium" ? "Medium" : "Low"} risk: ${either.en}`, `خطورة ${top.risk === "medium" ? "متوسطة" : "منخفضة"}: ${either.ar}`, `${top.risk === "medium" ? "Средний" : "Низкий"} риск: ${ruOf(either)}`);
    return { group, lines, missing, onFile, testing, tests: "if-sampled" as const, ...(every || top.risk === "high" ? { held: true as const } : {}) };
  });
  return { consignment, groups };
}

/**
 * While the agencies have no desks on Sila, the tests an agency still makes in Kuwait on these goods that no document
 * on the file answers, for customs as one short line each (the owner, 2 November): PAFN's sampling or inspection of food
 * on arrival; PAI's inspection at the port, or its test of a sample, where the KUCAS report isn't on the file; another
 * body's tests before release where the documents its law asks aren't. A test a document on the file covers isn't one.
 */
export function testsOwed(st: State, s: Shipment): Bi[] {
  if (agenciesOn()) return [];
  const out: Bi[] = [];
  for (const [id, numbers] of Object.entries(DESKS)) {
    const body = id as BodyId, who = bodyShort(body);
    const o = { id, kind: "agency", name: bodyName(body), short: who, agencies: numbers, country: HOME.country, city: { en: "", ar: "", ru: "" } } as unknown as Org;
    if (!agencyLines(st, s, o).length) continue;
    const { consignment, groups } = standingOf(st, s, o);
    if (consignment?.missing) out.push(spelled(fragment(msg("conformity.testsOwed.1", { who: { text: who }, arrivalAt: { text: modeTerms(s.mode).arrivalAt } }))));
    for (const g of groups) {
      if (g.group.scheme === "food") out.push(g.held ? spelled(fragment(msg("conformity.testsOwed.2", { who: { text: who } })))
        : spelled(fragment(msg("conformity.testsOwed.3", { who: { text: who } }))));
      else if ((g.group.scheme === "kucas" || g.group.scheme === "gcc") && g.tests === "needed") out.push(spelled(fragment(msg("conformity.testsOwed.4", { who: { text: who } }))));
      else if (g.group.scheme === "law" && g.group.tests.length && g.missing.length) out.push(spelled(fragment(msg("conformity.testsOwed.5", { who: { text: who } }))));
    }
  }
  return [...new Map(out.map((x) => [x.en, x])).values()];
}

// a reason as its own sentence: capital first, one full stop
function sentence(t: string): string {
  const x = t.charAt(0).toUpperCase() + t.slice(1);
  return /[.!?]$/.test(x) ? x : `${x}.`;
}
