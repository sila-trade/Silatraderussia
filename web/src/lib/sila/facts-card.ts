import type { Bi } from "../i18n";
import { fmtDate } from "../format";
import { financingWords } from "./acts-words";
import { creditOf } from "./bank";
import { BILL_KINDS, BILLS, DOC, docOn, paymentOf, postName, termsWords } from "./catalog";
import { beingPrepared, declarationOf, docOf, goodsLines, hasArrived, releaseOf, withinUnion } from "./engine";
import { brokerLineWords, brokerMovingWords, dutyAboutWords, overviewWords } from "./file-words";
import { dutySaid, ownDuty, sheetDuty } from "./filing";
import { type Actor, brokerAsked, canAmend, onImporterSide } from "./policy";
import type { Shipment, State } from "./types";
import { customsValue } from "./value";
import { seesGovSide } from "./view";
import { docIn } from "./rows";
import { brokerAskedOn, brokerAwaited, clearanceNaming, clearanceOf, orderAnswer, orderChange } from "./stage";
import { financingOf } from "./money";
import { readinessWords, readyByArrival } from "./readiness";
import { clock } from "./env";

import { ruOf } from "../i18n";
// The file's facts (file-view.tsx Facts), as one reader on the importer's side sees them: the order's answer and a change
// put to the supplier, the broker this file waits for, and the key facts that say where it stands. The screen lays them
// out with the references and decides nothing; the walks read the same with the page (own-page.ts).

const b = (en: string, ru?: string): Bi => ({ en, ru });
const bi = (f: (lang: "en" | "ru") => string | undefined): Bi | undefined => { const en = f("en"), ru = f("ru"); return en === undefined ? undefined : b(en, ru); };

/** The facts card for one reader (`org`, acting as `a`). */
export function factsCard(st: State, s: Shipment, org: string, a: Actor) {
  const ov = overviewWords(st, s, org), importerSide = onImporterSide(s, org), amend = canAmend(st, s, a);
  const awaited = brokerAwaited(s) ? st.orgs[brokerAwaited(s)!] : undefined, asked = brokerAsked(st, s);
  // a broker on the file is changed to another appointed one until the declaration is approved
  const change = !!s.broker && org === s.importer && amend && (beingPrepared(s))
    && st.mandates.some((m) => m.importer === s.importer && m.broker !== s.broker && m.state === "active" && st.orgs[m.broker] && !st.orgs[m.broker].suspended);
  const sent = (...types: string[]) => s.checklist.some((i) => types.includes(i.type) && docIn(i));
  const pay = paymentOf(s), billAgreed = BILL_KINDS.find((k) => k.k === s.billKind);
  // the duty estimate from the supplier's invoice, on the goods as the file classifies them, until the customs system's figure is in
  // (duty-free on an EAEU origin only once its certificate backs the claim: until then, what it would cost without)
  const gov = seesGovSide(st, s, org), lines = docOf(st, s, "INV")?.lines?.length ? goodsLines(st, s) : [];
  const est = lines.length ? sheetDuty(st, s) : undefined;
  // (no duty, or none worked out yet: why, as the declaration sheet says it (an EAEU origin needs no rate), one reason everywhere: "None, as the goods are of EAEU origin under
  // certificate …", never "None, as the goods are duty-free" beside it; manual run 6, M96)
  const said = lines.length ? bi((lang) => (est && !(est.rub + est.adRub > 0) ? dutySaid : ownDuty)(st, s, { L: (x) => x[lang] ?? x.en, tx: (en, ru) => lang === "en" ? en : ru ?? en, lang })) : undefined;
  return {
    data: { importerSide, amend, estimate: gov && !!est?.rated },
    // the supplier's answer to the order, and a change put to it: the order stands as accepted until it answers
    accepted: importerSide && orderAnswer(s) === "accepted" ? ov.accepted : undefined,
    change: importerSide && orderChange(s) ? { line: ov.change!, lines: orderChange(s)!.lines } : undefined,
    // the broker this file waits for: invited, registered (its appointment to sign) or asked (its answer to come)
    // (goods of the Union are declared to no customs: no broker to choose)
    broker: !s.broker && org === s.importer && amend && !withinUnion(s) ? {
      line: brokerLineWords(st, s, asked), invite: !!awaited && !awaited.member && !asked,
      act: asked ? b("Change the broker", "Сменить таможенного представителя") : awaited?.member ? b("Confirm the broker", "Подтвердите таможенного представителя") : clearanceOf(s) && !clearanceNaming(s) ? b("Choose it yourself", "Выбрать самому") : b("Choose the broker", "Выбрать таможенного представителя"),
    } : undefined,
    changeBroker: change ? { moving: brokerAskedOn(s) && awaited ? brokerMovingWords(awaited.short) : undefined } : undefined,
    arrives: { label: s.eta && hasArrived(s) ? b("Arrived", "Прибыло") : b("Arrives", "Прибытие"), value: b(`${s.eta ? fmtDate(s.eta, "en") + " · " : ""}${postName(s.post).en}`, `${s.eta ? fmtDate(s.eta, "ru") + " · " : ""}${ruOf(postName(s.post))}`) },
    // (no dates yet: none is asked at opening, the carrier's documents give them; said once, with «Указать» beside it, the
    // owner c76)
    noDates: !s.etd && !s.eta ? b("Shipping and arrival dates unknown", "Даты отправки и прибытия неизвестны") : undefined,
    // ready by arrival: what the declaration still waits for against the days left, to the importer's side (readiness.ts)
    ready: importerSide ? (() => { const r = readyByArrival(s, clock()); return r ? readinessWords(r) : undefined; })() : undefined,
    freeUntil: s.freeUntil ? bi((lang) => fmtDate(s.freeUntil, lang)) : undefined,
    terms: termsWords(s),
    payment: pay?.name,
    // the financing chosen with the file: the importer's and its bank's only (a party's view never carries another's)
    financing: financingOf(s) && (org === s.importer || org === s.bank) ? financingWords(st, s).fact : undefined,
    credit: creditOf(st, s) ? { expires: ov.creditExpires } : undefined,
    originals: ov.originals,
    // by sea, the form agreed until the bill is in, then its number
    // (a paper bill for bulk on a chartered vessel is the charter party bill of lading: named as the file names it)
    bill: !sent(...BILLS) && s.mode === "sea" ? (s.bulk && s.billKind === "paper" ? docOn(s, "BL") : billAgreed?.name) : undefined,
    // the declaration's number in the customs system, for the importer and its broker: filed, then released (the owner, 2 November)
    declaration: importerSide && (declarationOf(s).tempNo || releaseOf(s)) ? { name: DOC.DECL.name, line: ov.declaration } : undefined,
    // (goods of the Union: no duty, and the VAT the tax authority's, said to the importer's side whatever customs sees)
    duty: (gov || (importerSide && withinUnion(s))) && (est?.rated || said) ? said ?? (est!.rub + est!.adRub > 0 ? dutyAboutWords({ rub: est!.rub + est!.adRub, inPrice: !!customsValue(st, s).dutyInPrice }) : undefined) : undefined,
  };
}
export type FactsCard = ReturnType<typeof factsCard>;
