import { msg, fragment, renderBi } from "./msg";
import { fmtMoney } from "../format";
import type { Bi } from "../i18n";
import { paperExpiresWords, papersNeededWords, renewPaperWords } from "./account-words";
import { creditOf } from "./bank";
import { bankFileLine, setStandingWords, toActOn } from "./bank-words";
import { DOC, postName } from "./catalog";
import { DAY, cmpDate } from "./engine";
import { dueAcross, liveFiles, whereNow, yours } from "./desk-card";
import { signAppointmentWords } from "./org-words";
import type { PageBlock } from "./page";
import { PERIODS } from "./periods";
import { planBi, planFor } from "./plan";
import { holdsEbl, openFor, papersMissing, papersWhy } from "./policy";
import { requestsOf, shipmentsAskedOf, toAppointAlone } from "./requests-card";
import { appointmentAskWords, askedDeskLine, askedFilesWords, clearAskWords } from "./requests-words";
import { brokerFiles } from "./broker-words";
import type { Me, Shipment } from "./types";
import { docsOn } from "./view";
import { billIssuer, eblConcerns } from "./bills";
import { isCancelled } from "./stage";
import { actsOf, holdingBank, replacementOf } from "./money";

import { ruOf } from "../i18n";
const b = (en: string, ru?: string): Bi => ({ en, ru });

// A company's desk (app/trade/page.tsx) as data (page.ts): its cards in order, each with its rows as the reader reads
// them. The desk draws it and decides nothing; the walks read it at every step of every generated file, with the page
// checks (text-props.ts saidTwiceOnPage, dayTwice). A row is one file (or one paper, or one brokerage to appoint): its
// key says which, its kind what it is.

type Row = NonNullable<PageBlock["rows"]>[number];

/** The plan's words for a file in both languages, as the file leads with them (plan.ts). */
const stepOf = (s: Shipment, me: Me, now: number) => planBi(s, me, now);
/** The file's next step as the reader's plan has it (plan.ts), in English: whose it is and its tone. */
const planEn = (s: Shipment, me: Me, now: number) => planFor(s, me, now, { L: (x) => x.en, lang: "en", tx: (e) => e });
/** Whether the file's next step is this person's: listed under "Needs you" (desk-card.ts yours). */
const isYours = (s: Shipment, me: Me, now: number) => yours(planEn(s, me, now));

/** The papers a carrier or a bank is asked for, only when something needs them (an eBL passing through it). */
function papersBlock(me: Me): PageBlock {
  const why = papersWhy(me.st, me.org.id), missing = papersMissing(me.st, me.org.id).length > 0;
  return { id: "papers needed", shown: !!why, line: why ? papersNeededWords(why, missing) : undefined, act: missing ? true : undefined };
}

/** What a bank is on a file: by how the goods are paid for and to whom they are consigned. */
export function bankRoleWords(s: Shipment, org: string): Bi | undefined {
  // (its role by the payment, and the goods consigned to it beside it where they are: a bank may be both, FD-09)
  const role = s.sellerBank === org ? (s.payment === "lc" ? b("Nominated bank", "Исполняющий банк") : b("Remitting bank", "Банк-ремитент"))
    : s.bank === org ? (s.payment === "lc" ? b("Issuing bank", "Банк-эмитент") : s.payment === "cad" ? b("Collecting bank", "Инкассирующий банк") : b("Buyer's bank", "Банк покупателя"))
    : undefined;
  const held = holdingBank(s) === org;
  if (role && held) return renderBi(msg("desk.bankRole.held", { role: { text: role } }));
  return role ?? (held ? b("The goods are consigned to you", "Товары отгружены на ваше имя") : undefined);
}

/** Whose file it is for the bank: the importer, for its own bank; the seller, for the bank it presents through. */
export const clientOf = (s: Shipment, org: string) => (s.sellerBank === org && s.bank !== org && holdingBank(s) !== org ? s.exporter : s.importer);

/** The bank's desk: its files under each client, the clients with something to do first; each file its role, its step
 * when it is the bank's to take, its credit and the sets presented to it or through it. */
function bankBlocks(me: Me, now: number): PageBlock[] {
  const st = me.st, org = me.org.id;
  // (a file is off the bank's desk once it is done, as on every other desk: its goods released or the file cancelled;
  // the owner, 14 December: "the file should disappear from use after the importer records it as released")
  const named = st.shipments.filter((s) => !!bankRoleWords(s, org));
  const files = named.filter((s) => openFor(st, s, org))
    .map((s) => ({ s, step: isYours(s, me, now) ? stepOf(s, me, now).title : undefined }))
    .sort((a, z) => Number(!!z.step) - Number(!!a.step));
  const clients = [...new Set(files.map((f) => clientOf(f.s, org)))]
    .map((c) => ({ c, files: files.filter((f) => clientOf(f.s, org) === c) }))
    .sort((a, z) => z.files.filter((f) => f.step).length - a.files.filter((f) => f.step).length || (st.orgs[a.c]?.short.en ?? "").localeCompare(st.orgs[z.c]?.short.en ?? ""));
  if (!files.length) return [{ id: "no files", shown: true, title: b("Open files", "Открытые досье"), line: named.length ? b("None at the moment", "Сейчас нет") : b("No file names you yet", "Пока ни одно досье вас не называет") }];
  return clients.map(({ c, files }) => {
    const n = files.filter((f) => f.step).length;
    return { id: "a client's files", key: c, shown: true, title: st.orgs[c]?.short, line: n ? toActOn(n) : undefined,
      rows: files.map(({ s, step }): Row => {
        const k = creditOf(st, s), line = bankFileLine(st, s, org);
        const sets = (st.bankSets ?? []).filter((x) => x.shipment === s.id && (x.to === org || x.via === org) && !replacementOf(x));
        return { kind: step ? "to act on" : "file", key: s.id, heading: s.goods, line: bankRoleWords(s, org)!, meta: { ref: s.id },
          more: [step,
            k ? b(`Credit ${k.ref ?? ""}${k.amount !== undefined ? ` · ${fmtMoney(k.amount, k.currency, "en")}` : ""}${line.expires?.en ?? ""}`, `Аккредитив ${k.ref ?? ""}${k.amount !== undefined ? ` · ${fmtMoney(k.amount, k.currency, "ru")}` : ""}${line.expires ? ruOf(line.expires) : ""}`) : undefined,
            ...sets.map((x) => { const how = s.payment === "lc" ? (x.to === org ? b("Presented to you", "Представлено вам") : b("Presented through you", "Представлено через вас")) : x.to === org ? b("Sent to you for collection", "Отправлено вам на инкассо") : b("Sent for collection through you", "Отправлено на инкассо через вас");
              const standing = actsOf(x)?.length ? setStandingWords(st, s, x, org) : undefined;
              return fragment(msg("deskPage.bankBlocks.1", { how: { text: how }, id: { code: `${x.id}` }, standing: { text: standing ?? { en: "", ru: "" } }, standing2: { key: standing ? "yes" : "no" } })); }),
            line.released].filter((t): t is Bi => !!t) };
      }) };
  });
}

/**
 * A company's desk, card by card, for one reader: a bank's files by client; else what needs it now (a line per file whose
 * step is its own, the brokerages to appoint, the papers to renew), the eBLs it holds or passes on, the files by arrival,
 * and the documents due.
 */
export function deskPage(me: Me, now: number): PageBlock[] {
  const st = me.st, org = me.org;
  const titles: PageBlock = { id: "the eBLs", shown: false };
  if (org.kind === "bank") {
    titles.shown = st.shipments.some((s) => docsOn(s).some((id) => eblConcerns(st.docs[id], org.id)));
    return [papersBlock(me), ...bankBlocks(me, now), titles];
  }
  const carrier = org.kind === "carrier", importer = org.profile === "importer", broker = org.kind === "broker";
  titles.shown = carrier ? st.shipments.some((s) => (s.line === org.id || billIssuer(s) === org.id) && !isCancelled(s))
      || st.shipments.some((s) => docsOn(s).some((id) => eblConcerns(st.docs[id], org.id)))
    : !importer && st.shipments.some((s) => docsOn(s).some((id) => !!st.docs[id] && holdsEbl(st.docs[id], me.actor)));
  // (a broker's: its files still moving, and an approved declaration until its number is recorded)
  const files = broker ? brokerFiles(st, org.id).filter((s) => openFor(st, s, org.id)) : liveFiles(me);
  const plans = new Map(files.map((s) => { const pe = planEn(s, me, now); return [s.id, { mine: yours(pe), fix: pe.tone === "fix", done: pe.tone === "done", p: stepOf(s, me, now) }]; }));
  // a broker the importer invited has registered: its appointment, on its own (under each file waiting for it otherwise)
  // a broker: the appointments and the clearances its clients ask of it, to answer
  const asks: Row[] = !broker ? [] : [...requestsOf(st, org.id).map(({ m, files }): Row => ({ kind: "answer", key: m.id, heading: appointmentAskWords(st, m.importer), line: askedFilesWords(files) })),
    ...shipmentsAskedOf(st, org.id).map((x): Row => ({ kind: "answer", key: x.id, heading: clearAskWords(st, x), line: askedDeskLine(x) }))];
  const appoint: Row[] = carrier || broker ? [] : toAppointAlone(me).map((m) => {
    const pending = st.mandates.find((x) => x.importer === org.id && x.broker === m.broker && x.state === "pending"), name = st.orgs[m.broker].short;
    return { kind: "appoint", key: m.broker, heading: b(signAppointmentWords(name.en).en, ruOf(signAppointmentWords(ruOf(name)))),
      line: pending?.invitedBy === m.broker ? b("It invited you to Sila.", "Таможенный представитель пригласил вас в Sila.") : b("It registered on Sila.", "Таможенный представитель зарегистрировался в Sila.") };
  });
  // company papers about to expire also need the importer
  const papers: Row[] = carrier || broker ? [] : st.papers.filter((p) => p.org === org.id && p.validUntil && new Date(p.validUntil).getTime() - now < PERIODS.paperExpiryWarnDays * DAY)
    .map((p) => ({ kind: "paper", key: p.doc, heading: renewPaperWords(DOC[p.type].name), line: paperExpiresWords(p.validUntil!) }));
  const mine: Row[] = files.filter((s) => plans.get(s.id)!.mine).sort((a, z) => cmpDate(a.eta, z.eta)).map((s) => {
    const p = plans.get(s.id)!.p;
    // a line that names its shipment says what it carries and from whom instead
    return { kind: "file", key: s.id, heading: p.title, line: p.title.en.includes(s.id) ? b(`${s.goods.en} from ${st.orgs[s.exporter]?.short.en ?? ""}`, `${ruOf(s.goods)} от ${st.orgs[s.exporter] ? ruOf(st.orgs[s.exporter].short) : ""}`) : s.goods, meta: p.title.en.includes(s.id) ? undefined : { ref: s.id } };
  });
  const due: Row[] = dueAcross(st, files, org.id, me.actor, now, carrier).map((g) => ({ kind: g.late ? "overdue" : "due", key: `${g.s.id} ${g.data.owner}`, heading: g.who, line: g.names, meta: { ref: g.s.id, status: g.when } }));
  const owed = new Set(due.map((r) => r.meta?.ref).filter(Boolean));
  const arriving: Row[] = [...files].sort((a, z) => cmpDate(a.eta, z.eta)).map((s) => {
    const { mine, fix, done, p } = plans.get(s.id)!;
    // a step that is the reader's is listed under "Needs you"; here, who else the file waits on (a correction to make,
    // marked). A step with nothing in it for the reader ("Nothing needed from you right now") says nothing the row's
    // status doesn't, and said again what "Needs you" says above it (the walks' desks, 14 November)
    // (nor the documents a file waits for that "Documents due" lists below, with who owes them: regulated walk, 23 November)
    return { kind: fix ? "to fix" : "file", key: s.id, heading: s.goods, meta: { ref: s.id, status: whereNow(s, now), extra: postName(s.post), at: s.eta }, more: mine || done || owed.has(s.id) ? undefined : [p.title] };
  });
  return [
    ...(carrier ? [papersBlock(me)] : []),
    { id: "needs you", shown: true, title: b("Needs you", "Ждет вас"), rows: [...asks, ...appoint, ...mine, ...papers],
      line: asks.length + appoint.length + mine.length + papers.length ? undefined : b("Nothing needs you right now. It shows here the moment something does.", "Сейчас ничего не требует вашего участия. Как только потребуется, это появится здесь.") },
    titles,
    // a broker's clients, one card each, the ones that need it first (broker/page.tsx ClientCards)
    { id: "clients", shown: broker },
    { id: "arriving", shown: true, title: broker ? b("Files by arrival, all clients", "Досье по прибытию, все клиенты") : carrier ? b("Your files, by arrival", "Ваши досье по прибытию") : importer ? b("Arriving", "Прибытие") : b("Your shipments, by arrival", "Ваши поставки по прибытию"),
      rows: arriving, line: arriving.length ? undefined : b("Nothing on the way.", "В пути ничего нет.") },
    { id: "documents due", shown: true, title: b("Documents due", "Ожидаемые документы"), rows: due, line: due.length ? undefined : b("No documents due.", "Ожидаемых документов нет.") },
  ];
}
