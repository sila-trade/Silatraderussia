import type { Bi } from "../i18n";
import { fmtDate } from "../format";
import { financingWords } from "./acts-words";
import { creditOf } from "./bank";
import { BILL_KINDS, BILLS, DOC, docOn, paymentOf, POSTS, termsWords } from "./catalog";
import { beingPrepared, declarationOf, docOf, goodsLines, hasArrived, releaseOf } from "./engine";
import { brokerLineWords, brokerMovingWords, dutyAboutWords, overviewWords } from "./file-words";
import { dutySaid, ownDuty, sheetDuty } from "./filing";
import { type Actor, brokerAsked, canAmend, onImporterSide } from "./policy";
import type { Shipment, State } from "./types";
import { customsValue } from "./value";
import { seesGovSide } from "./view";
import { docIn } from "./rows";
import { brokerAskedOn, brokerAwaited, orderAnswer, orderChange } from "./stage";
import { financingOf } from "./money";

import { ruOf } from "../i18n";
// The file's facts (file-view.tsx Facts), as one reader on the importer's side sees them: the order's answer and a change
// put to the supplier, the broker this file waits for, and the key facts that say where it stands. The screen lays them
// out with the references and decides nothing; the walks read the same with the page (own-page.ts).

const b = (en: string, ar: string, ru?: string): Bi => ({ en, ar, ru });
const bi = (f: (lang: "en" | "ar" | "ru") => string | undefined): Bi | undefined => { const en = f("en"), ar = f("ar"), ru = f("ru"); return en === undefined || ar === undefined ? undefined : b(en, ar, ru); };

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
  const said = lines.length ? bi((lang) => (est && !(est.rub > 0) ? dutySaid : ownDuty)(st, s, { L: (x) => x[lang] ?? x.en, tx: (en, ar, ru) => lang === "en" ? en : lang === "ru" ? ru ?? en : ar, lang })) : undefined;
  return {
    data: { importerSide, amend, estimate: gov && !!est?.rated },
    // the supplier's answer to the order, and a change put to it: the order stands as accepted until it answers
    accepted: importerSide && orderAnswer(s) === "accepted" ? ov.accepted : undefined,
    change: importerSide && orderChange(s) ? { line: ov.change!, lines: orderChange(s)!.lines } : undefined,
    // the broker this file waits for: invited, registered (its appointment to sign) or asked (its answer to come)
    broker: !s.broker && org === s.importer && amend ? {
      line: brokerLineWords(st, s, asked), invite: !!awaited && !awaited.member && !asked,
      act: asked ? b("Change the broker", "غيّروا المخلّص", "Сменить таможенного представителя") : awaited?.member ? b("Confirm the broker", "أكّدوا المخلّص", "Подтвердите таможенного представителя") : b("Choose the broker", "اختاروا المخلّص", "Выбрать таможенного представителя"),
    } : undefined,
    changeBroker: change ? { moving: brokerAskedOn(s) && awaited ? brokerMovingWords(awaited.short) : undefined } : undefined,
    arrives: { label: s.eta && hasArrived(s) ? b("Arrived", "الوصول", "Прибыло") : b("Arrives", "الوصول", "Прибытие"), value: b(`${s.eta ? fmtDate(s.eta, "en") : "With the booking"} · ${POSTS[s.post].name.en}`, `${s.eta ? fmtDate(s.eta, "ar") : "مع الحجز"} · ${POSTS[s.post].name.ar}`, `${s.eta ? fmtDate(s.eta, "ru") : "С бронированием"} · ${ruOf(POSTS[s.post].name)}`) },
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
    duty: gov && (est?.rated || said) ? said ?? (est!.rub > 0 ? dutyAboutWords({ rub: est!.rub, inPrice: !!customsValue(st, s).dutyInPrice }) : undefined) : undefined,
  };
}
export type FactsCard = ReturnType<typeof factsCard>;
