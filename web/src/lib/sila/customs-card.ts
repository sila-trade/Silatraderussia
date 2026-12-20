import { msg, renderBi, fragment } from "./msg";
import { type Bi, lowerFirst, lowerFirstRu, ruOf } from "../i18n";
import { docAs, POSTS, termsWords } from "./catalog";
import { fmtDate } from "../format";
import { arrivalWord } from "./arrival";
import { deciders, decisionOf, forAgency, outcomeName, pathName, regimeOf } from "./agency";
import { atStakeWords, claimStakeWords, customsNotesWords, docsInWords, dutyAtStakeWords, exportAskWords, exportDeclWords, freeZoneWords, lineAtStakeWords, noSignalsWords, noticeDaysWords, packWords, remitAskedWords, reviewChangedWords, reviewedAsWords, reviewRecordWords, signalsStakeWords, signalStakeWords } from "./customs-words";
import { afterFilingOn } from "./env";
import { govChecks } from "./filing";
import { CHECK, customsQuestions, customsReview, reviewChanges, customsSide, declarationOf, declStage, docOf, exportGaps, fromFiling, gateOf, hasArrived, isDeclared, isOpen, land, noticeDays, originClaim, originWaitWords, progress, reachedCustomsAt, releaseOf, statesOrigin } from "./engine";
import { govName } from "./law";
import { type Actor, atCustoms, canMarkReviewed, canUndoReview } from "./policy";
import { attentionOf, dutyAtStake, signalsOf, valueReview } from "./signals";
import type { DocType, Shipment, State, Me } from "./types";
import { fromQuestion, questionOpen, rowQuestion } from "./rows";
import { wentAheadOf } from "./stage";

// Customs' cards on a shared file (customs.tsx, customs/pack/page.tsx), each as customs reads it: whether it shows, what
// it holds and what it says. The screens lay them out and decide nothing; the walks read the same with the page that draws it (page.ts), so
// the same scenario reads the same, for every company (the owner, 5 November). What a card carries to lay itself out
// (the documents, the check, the claim) is under `data`: the walks read its words, not its data.

const b = (en: string, ru?: string): Bi => ({ en, ru });

/** Each agency the file goes to, where it stands: its decision, the path it planned, or its documents checked. */
export function agencyNotes(st: State, s: Shipment): Bi[] {
  const bodies = deciders(st, s);
  return Object.values(st.orgs).filter((o) => o.kind === "agency" && !o.removed && forAgency(st, s, o)).map((o) => {
    const side = s.agencies?.[o.id];
    // its decision as the file holds it: from its desk, or as the broker or the importer recorded it from its notice
    const body = bodies.find((d) => d.org?.id === o.id), dec = body ? decisionOf(st, s, body) : undefined;
    // an agency without paths of its own to plan checks the documents and decides in its system
    const what = dec ? outcomeName(o, dec.kind) : side?.plan ? pathName(o, side.plan.path)
      : Object.keys(regimeOf(o)?.paths ?? {}).length ? b("not planned yet", "еще не запланировано")
      : side?.checked ? b("documents checked", "документы проверены") : b("documents not checked yet", "документы еще не проверены");
    const first = (x: string) => x.split(/[;:]/)[0];
    const name = govName(o);
    return b(`${name.en}: ${lowerFirst(first(what.en))}`, `${name.ru ?? name.en}: ${lowerFirstRu(first(what.ru ?? what.en))}`);
  });
}

/** A shared file as a row on customs' lists (customs.tsx PackRow): its level, its first signal (with the duty at stake
 * where its text doesn't give it already), the agencies and the documents. `now`: the day it is read on. */
export function packRowCard(st: State, s: Shipment, now: number) {
  const sig = signalsOf(st, s, now), top = sig[0];
  return {
    level: attentionOf(sig), count: sig.length,
    top: top ? { text: top.text, stake: top.stake && !/at stake/.test(top.text.en) ? atStakeWords(top.stake) : undefined } : undefined,
    agencies: agencyNotes(st, s), docs: customsNotesWords(s),
  };
}

/** The value against the invoice (customs.tsx ValueCard), for customs or another reader (`ws`). */
export function valueCard(st: State, s: Shipment, ws?: string) {
  if (!docOf(st, s, "INV")) return { waiting: true as const };
  const review = valueReview(st, s);
  // customs' own request for proof of the price paid, as its questions hold it
  const asked = customsQuestions(s).filter((q) => q.type === "REMIT" && !q.org).pop();
  return {
    waiting: false as const, data: { review },
    stake: review?.stake ? dutyAtStakeWords(review.stake) : undefined,
    remit: review?.stake && ws === "customs" ? { asked: asked ? remitAskedWords(asked) : undefined } : undefined,
    notDeclared: !(declarationOf(s).tempNo || declarationOf(s).finalNo),
  };
}

/** The origin as the file states it, and the duty-free claim (customs.tsx OriginCard). */
export function originCard(st: State, s: Shipment) {
  // (a certificate only a credit called for comes to customs beyond its checklist: the latest sent counts all the same)
  const inv = docOf(st, s, "INV"), coo = docOf(st, s, "COO") ?? s.docs.map((id) => st.docs[id]).filter((d) => d?.type === "COO").sort((x, y) => y.at.localeCompare(x.at))[0];
  const check = s.checks.find((c) => c.key === CHECK.origin), claim = originClaim(st, s);
  const known = !!claim && Number.isFinite(claim.stake);
  const file = s.lines.length ? s.lines : inv?.lines ?? [];
  const mismatch = file.some((l, i) => [inv?.lines?.[i]?.origin, coo?.lines?.[i]?.origin].some((x) => x && x !== l.origin));
  // the certificate's column only where the file has one or asks it: under ТК ЕАЭС ст. 108 most don't
  const certified = !!coo || s.checklist.some((i) => i.type === "COO" && !fromQuestion(i));
  const producer = coo?.producer ? st.orgs[coo.producer] : undefined;
  const failing = !!claim && (claim.state === "fail" || claim.state === "warn") && !mismatch;
  return {
    data: { inv, coo, check, claim, file }, certified, mismatch,
    badge: check && check.state !== "pending" ? { tone: check.state === "pass" ? "ok" as const : check.state === "warn" ? "warn" as const : "bad" as const,
      words: check.state === "pass" ? b("Agrees", "Совпадает") : claim?.state === "fail" && !mismatch ? b("Not backed", "Не подтверждено") : check.state === "warn" ? b("Worth a check", "Стоит проверить") : b("Doesn't agree", "Не совпадает") } : undefined,
    // (a duty-free claim the file doesn't back says so below, proof by proof)
    status: failing ? undefined : check && check.state !== "pending" ? check.detail : originWaitWords(s, !inv, certified && !coo),
    // (an invoice that doesn't give each line's origin is why a certificate is asked)
    noLineOrigin: !!inv && !statesOrigin(inv),
    // (the copy by its own form; before one is in, by the name the file asks it)
    form: docAs(s, coo, "COO"),
    producer: producer && !claim ? { org: producer, activity: producer.activity === "maker" ? b("Registered to make goods", "Зарегистрирована для производства товаров") : producer.activity === "trader" ? b("Registered to trade goods", "Зарегистрирована для торговли товарами") : b("Activity not stated", "Вид деятельности не указан"),
      freeZone: producer.freeZone ? freeZoneWords(producer.freeZone) : undefined } : undefined,
    shippedFrom: s.origin.from && s.origin.from !== s.origin.country ? land(s.origin.from) : undefined,
    claimed: claim && claim.state !== "pending" ? { title: claim.deal ? renderBi(msg("origin.ftaTitle", { agreement: { text: claim.deal.name } })) : claim.group === "least" ? b("Tariff preference: no duty on goods of a least developed country", "Тарифная преференция: без пошлины на товары наименее развитой страны") : b("Tariff preference: 75% of the rate on goods of a developing country", "Тарифная преференция: 75% ставки на товары развивающейся страны"),
      stake: known ? claimStakeWords(claim.stake, claim.state === "pass") : undefined, ifFails: known && claim.state !== "pass" } : undefined,
  };
}

/** The exporting country's export declaration against the invoice (customs.tsx ExportCard), for customs or another
 * reader (`ws`). */
export function exportCard(st: State, s: Shipment, ws?: string) {
  const g = exportGaps(st, s), check = s.checks.find((c) => c.key === CHECK.export);
  const asked = customsQuestions(s).find((q) => q.type === "EXPORTDECL" && questionOpen(q));
  // customs asks the importer's side, which passes the request to the supplier who filed it
  const passed = !!asked && s.checklist.some((i) => rowQuestion(i) === asked.id && i.owner === s.exporter);
    return {
    data: { gaps: g },
    sub: g ? undefined : exportDeclWords(st, s, asked, passed),
    ask: ws === "customs" && !asked && atCustoms(s) && !g ? exportAskWords(s.origin.from ?? s.origin.country) : undefined,
    badge: g && check ? { tone: check.state === "pass" ? "ok" as const : "bad" as const, words: check.state === "pass" ? b("Matches the invoice", "Совпадает с инвойсом") : b("Differs from the invoice", "Отличается от инвойса") } : undefined,
    lines: g ? g.groups.map((x) => { const under = g.values.includes(x) || g.qty.includes(x); return { data: { x }, under, stake: under && x.stake > 0 ? lineAtStakeWords(x.stake) : undefined }; }) : [],
  };
}

/** Where the file stands for customs and the one thing to do (customs/pack/page.tsx StandsCard): before arrival, the
 * pre-arrival review; then the declaration as the broker's office prepared, approved and filed it, with what the
 * authorised signatory approved it past. What customs decides after the filing is decided in its own system (docs/adr/0028). */
export function standsCard(st: State, s: Shipment, a: Actor) {
  const r = customsReview(s), changed = reviewChanges(s), arrived = hasArrived(s), declared = isDeclared(s), d = declarationOf(s);
  const person = (id?: string): Bi => (id ? st.people[id]?.name ?? b("") : b(""));
  const broker = st.orgs[s.broker ?? ""]?.short ?? b("the broker", "таможенный представитель");
  const open = s.checklist.filter((i) => isOpen(i) && gateOf(i) !== "release" && !fromFiling(i)).length;
  const pw = packWords(st, s, { arrived, reviewed: !!r, open });
  // who and when, in one line: a name, then the day and time
  const byOn = (who: Bi, at?: string): Bi => b(`${who.en}${at ? ` · ${fmtDate(at, "en", true)}` : ""}`, `${ruOf(who)}${at ? ` · ${fmtDate(at, "ru", true)}` : ""}`);
  const rows: { label: Bi; value: Bi }[] = [];
  if (d.tempNo) rows.push({ label: b("Filed", "Подана"), value: byOn(broker, d.filedAt) });
  if (declared) rows.push({ label: b("Approved", "Подписана"), value: byOn(person(d.approvedBy), d.approvedAt) });
  // (prepared and approved by the same authorised signatory is one act, its approval: the owner, 2 November; a colleague
  // without the licence that sent it to be signed shows on its own line)
  if (d.preparedAt && !(declared && d.preparedBy === d.approvedBy)) rows.push({ label: b("Prepared", "Подготовлена"), value: byOn(person(d.preparedBy), d.preparedAt) });
  // (a review done is one line, who and when; none recorded says nothing: the officer reading this is the review)
  if (r && (arrived || declared || d.preparedAt || changed)) rows.push({ label: reviewedAsWords(r), value: byOn(person(r.by), r.at) });
  if (changed) rows.push({ label: renderBi(msg("customs.reviewChangedRow")), value: reviewChangedWords(changed) });
  // (the review as a record: its number, what it covered, what it found, PP-01)
  const rec = reviewRecordWords(s);
  if (rec) rows.push({ label: b("Review record", "Запись о проверке"), value: b(rec.no, rec.no) }, { label: b("Covered", "Объем"), value: rec.scope }, { label: b("Result", "Результат"), value: rec.result });
  return {
    recordNote: rec?.note,
    title: pw.title, before: !declared && !arrived,
    sub: r && !arrived && !declared && !d.preparedAt ? byOn(person(r.by), r.at) : undefined,
    canReview: canMarkReviewed(st, a, s), canUndo: !!r && canUndoReview(s, a),
    preparing: declStage(s) === "not_ready" ? pw.preparing : undefined,
    rows,
    // what the authorised signatory signed it past: what to weigh against the declaration in the customs system
    past: wentAheadOf(s).filter((w) => w.step === "approve" && !w.settled).flatMap((w) => w.open).map((x) => x.reason),
    // (in the MVP the file's part ends at the filing: what customs decides after it is the customs system's)
    // (and once released, nothing more: the title says it, with customs' reference)
    after: declared && !releaseOf(s) && (!d.tempNo || afterFilingOn()) ? (d.tempNo ? b("Customs decides in its own system and the agencies in theirs. What they decide can be recorded here, by choice, for the importer and its broker to see.", "Таможня принимает решения в своей системе, контролирующие органы — в своих. Их решения при желании можно записать здесь, чтобы их видели импортер и его таможенный представитель.") : pw.files) : undefined,
  };
}

/** The facts an officer weighs (customs/pack/page.tsx PackFacts): how complete the file is, how much notice the post had,
 * and the terms (the tests the bodies still make are the file's Tests tab). `now`: the moment it is read. */
export function packFactsCard(st: State, s: Shipment, now: number) {
  const { done, total } = progress(s);
  // (counted in Moscow days, as every rule on dates is: a file that reached the post at 02:00 on the day the goods
  // landed had "None" beside "sent" that day, from hours between the two moments)
  const at = reachedCustomsAt(s) ?? customsSide(s).sharedAt ?? s.createdAt;
  const notice = noticeDays(s);
  const arrived = hasArrived(s, now);
  const when = s.eta ? b(fmtDate(s.eta, "en"), fmtDate(s.eta, "ru")) : b("");
  return {
    arrival: arrived ? { label: b("Arrived", "Прибыло"), value: when }
      : { label: b("Arrives", "Прибытие"), value: s.eta ? b(`${when.en} · ${arrivalWord(s.eta, "en", now, s.post)}`, `${when.ru ?? when.en} · ${arrivalWord(s.eta, "ru", now, s.post)}`) : when },
    docsIn: docsInWords(done, total),
    notice: notice === undefined ? b("Arrival date not known yet", "Дата прибытия еще не известна")
      // (none: said once, with the day it reached the post, rather than "None: sent on or after arrival · sent 10 Nov")
      : notice <= 0 ? renderBi(msg("customsCard.packFactsCard.1", { notice: { key: (notice === 0) ? "yes" : "no" }, at: { date: at } }))
      : notice === 1 ? b("1 day", "1 день") : notice === 2 ? b("2 days", "2 дня") : noticeDaysWords(notice),
    sent: customsSide(s).sharedAt && (notice === undefined || notice > 0) ? fragment(msg("customsCard.packFactsCard.2", { at: { date: at } })) : undefined,
    // (the terms of sale as the contract gives them, a foreign place as written: data, as a name is)
    data: { terms: termsWords(s) },
  };
}

/**
 * What customs or an agency can ask the importer's side for on a file, several at once (askDocuments): every document
 * on its checklist, which may be asked again amended or replaced, and those an officer asks of a declaration in practice
 * beyond it (ТК ЕАЭС ст. 325): the sales contract and purchase order, the packing list, the
 * certificate of origin, the freight and insurance documents, the proof of the price paid, and an inspection or
 * analysis report or a safety data sheet.
 */
export const GOV_ASKS: DocType[] = ["CONTRACT", "PO", "PL", "COO", "FREIGHT", "INSCERT", "REMIT", "INSPECTION", "COA", "SDS"];
export const askableDocs = (s: Pick<Shipment, "checklist">): DocType[] =>
  [...new Set([...s.checklist.filter((i) => !fromQuestion(i) && i.type !== "OTHER").map((i) => i.type), ...GOV_ASKS])];

/** Sila's signals on the file for customs, most serious first, each with where its evidence is (customs/pack/page.tsx
 * SignalsCard). Advisory. */
export function signalsCard(st: State, s: Shipment) {
  const sig = signalsOf(st, s), checks = govChecks(s), stake = dutyAtStake(sig);
  const staked = sig.filter((y) => y.stake).length;
  const waiting = checks.filter((c) => c.state === "pending").length, noted = checks.filter((c) => c.state === "warn").map((c) => c.detail);
  // where the evidence for each signal is: the tab, and the link's words
  const where = (key: string) =>
    key === "check-origin" || key === "check-export" || /^(valuation|overvalue|antidumping)-/.test(key) ? { tab: "goods" as const, words: b("See the goods", "Посмотреть товары") }
      : key.startsWith("check-") ? { tab: "checks" as const, words: b("See the check", "Посмотреть проверку") }
        : key.startsWith("approval-") || key.startsWith("fileread-") || key.startsWith("samefile-") ? { tab: "documents" as const, words: b("See the documents", "Посмотреть документы") }
          : undefined;
  return {
    count: sig.length,
    stake: stake > 0 ? signalsStakeWords(stake) : undefined,
    rows: sig.map((x) => ({
      data: { key: x.key }, tone: x.level === "high" ? "bad" as const : x.level === "medium" ? "warn" as const : "neutral" as const,
      level: x.level === "high" ? b("Look closely", "Требует внимания") : x.level === "medium" ? b("Worth a check", "Стоит проверить") : b("Minor", "Незначительно"),
      // the line, then what is behind it; the duty at stake is the card's, and a signal's own only beside others'
      text: x.text, stake: x.stake && staked > 1 ? signalStakeWords(x.stake) : undefined, more: x.more, why: x.why, go: where(x.key),
    })),
    // a check that only flags (not a signal): said rather than "the checks pass"
    none: sig.length ? undefined : noSignalsWords(waiting, checks.length, noted.length),
    // (what the checks note, one to a line beneath it)
    notes: sig.length || waiting ? [] : noted,
  };
}

/** Every customs post: every officer sees the files sent to any of them. */
export const ALL_POSTS = Object.keys(POSTS);
/**
 * The posts an officer answers for: their own post, or every post for the pre-arrival desk (no post). Where their desk
 * opens, what they are told of, and, for a head, the post's brief and settings.
 */
export const ownPosts = (me: Pick<Me, "person">) => (me.person.post ? [me.person.post] : ALL_POSTS);
/** The first post an officer answers for (the head's post for the monthly brief). */
export const postOf = (me: Pick<Me, "person">) => ownPosts(me)[0];
