import { modeTerms } from "./mode-words";
import { countOf, msg, renderBi, fragment, counted, edged } from "./msg";
import { type Bi, inLangOf, ruOf, listIn } from "../i18n";
import { homeDay, relDays } from "../format";
import { COUNTRY, POSTS, travelsBy } from "./catalog";
import { agenciesOn, clock } from "./env";
import type { Asked, State } from "./types";

// What the broker's requests say (broker/requests/page.tsx): the shipments and appointments asked of it, its answer, and
// what it reads of a shipment before it accepts, as functions of what was asked (the owner, 5 November: every sentence
// about a file is a function in the core, the screens lay it out).

const b = (en: string, ru?: string): Bi => ({ en, ru });
const short = (st: Pick<State, "orgs">, id: string | undefined): Bi => (id && st.orgs[id]?.short) || b("");

/** The broker's answer, said back once: a shipment or an appointment, accepted or declined. */
export function brokerAnsweredWords(st: Pick<State, "orgs">, a: { importer: string; file?: string; yes: boolean }): Bi {
  const n = short(st, a.importer);
  if (a.file) return a.yes ? edged(renderBi(msg("requests.brokerAnsweredWords.3", { file: { code: `${a.file}` } })), "", " ") : renderBi(msg("requests.brokerAnsweredWords.1", { file: { code: `${a.file}` }, n: { text: n } }));
  return a.yes ? edged(renderBi(msg("requests.brokerAnsweredWords.4", { n: { text: n, owns: true } })), "", " ") : renderBi(msg("requests.brokerAnsweredWords.2", { n: { text: n, owns: true } }));
}

/** Declining a shipment, or an importer's appointment. */
export const brokerDeclineTitle = (st: Pick<State, "orgs">, d: { importer: string; file?: string }): Bi => { const n = short(st, d.importer); return d.file ? renderBi(msg("requests.brokerDeclineTitle.1", { file: { code: `${d.file}` } })) : renderBi(msg("requests.brokerDeclineTitle.2", { n: { text: n, owns: true } })); };

/**
 * What declining does, under its title: the importer is told and chooses another broker. A shipment's title names only
 * the file, so the line names the importer (manual run E2: "It is told, and chooses another broker for it." under
 * "Decline shipment SF-26-01025", "it" with no company before it); an appointment's title names the importer already.
 */
export const brokerDeclineLine = (st: Pick<State, "orgs">, d: { importer: string; file?: string }): Bi =>
  d.file ? renderBi(msg("requests.brokerDeclineLine.1", { n: { text: short(st, d.importer) } })) : renderBi(msg("requests.brokerDeclineLine.2"));

/** An importer's appointment asked of the broker, signed on its day. */
export const appointmentAskedWords = (from: string): Bi => renderBi(msg("requests.appointmentAskedWords.1", { from: { date: from } }));

/** The arrival (or departure) on its day: a Moscow day reached reads as done, as the file's header says it. */
const reached = (iso: string, today: string) => homeDay(iso) <= today;
const arrivalWords = (eta: string, today: string): Bi => (reached(eta, today) ? fragment(msg("requests.arrivalWords.1", { eta: { date: eta } })) : fragment(msg("requests.arrivalWords.2", { eta: { date: eta } })));

/** A shipment's line, with the bar on its goods where a check states one (types.ts Asked.bar). */
export const barred = (line: Bi, x: Pick<Asked, "bar">): Bi => (x.bar ? fragment(msg("requests.askedDeskLine.1", { goods: { text: line }, at: { text: x.bar } })) : line);
/** A shipment asked of the broker, in one line: the client (where `client`), the supplier, the post, the arrival.
 * `today`: the Moscow day. */
export function askedLine(st: Pick<State, "orgs">, x: Asked, client: boolean, today = homeDay(clock())): Bi {
  const imp = short(st, x.importer), exp = short(st, x.exporter), post = POSTS[x.post]?.name ?? b(x.post);
  const at = x.eta ? arrivalWords(x.eta, today) : undefined;
  const en = [client ? imp.en : "", x.exporter ? `from ${exp.en}` : "", post.en, at?.en ?? ""].filter(Boolean).join(" · ");
  const ru = [client ? ruOf(imp) : "", x.exporter ? `от ${ruOf(exp)}` : "", ruOf(post), at ? ruOf(at) : ""].filter(Boolean).join(" · ");
  return b(en, ru);
}

/** What the broker reads of a shipment before it accepts: who, the route, the dates, and customs before arrival.
 * `today`: the Moscow day. */
export function askedBriefWords(st: Pick<State, "orgs">, x: Asked, today = homeDay(clock())) {
  const imp = short(st, x.importer), exp = short(st, x.exporter);
  const from = (l: "en" | "ru") => (x.origin ? listIn([x.origin.place ? inLangOf(x.origin.place, l) : "", COUNTRY[x.origin.from ?? x.origin.country] ? inLangOf(COUNTRY[x.origin.from ?? x.origin.country], l) : ""].filter(Boolean), l, { and: false }) : "");
  const made = x.origin && x.origin.from && x.origin.from !== x.origin.country && COUNTRY[x.origin.country] ? COUNTRY[x.origin.country] : undefined;
  return {
    title: renderBi(msg("docWords.mandateForWords.1", { shipment: { code: `${x.id}` } })),
    supplier: fragment(msg("requests.askedBriefWords.2", { exp: { text: exp }, made: { text: made ?? { en: "", ru: "" } }, made2: { key: made ? "yes" : "no" } })),
    route: b(`${travelsBy(x).en}${from("en") ? ` from ${from("en")}` : ""} to ${(POSTS[x.post]?.name ?? b(x.post)).en}`, `${ruOf(travelsBy(x))}${from("ru") ? `: ${from("ru")}` : ""} → ${ruOf(POSTS[x.post]?.name ?? b(x.post))}`),
    dates: x.etd || x.eta ? (() => {
      const left = x.etd ? (reached(x.etd, today) ? renderBi(msg("requests.askedBriefWords.3", { etd: { date: x.etd } })) : renderBi(msg("requests.askedBriefWords.4", { etd: { date: x.etd } }))) : undefined;
      const at = x.eta ? arrivalWords(x.eta, today) : undefined;
      return b([left?.en ?? "", at?.en ?? ""].filter(Boolean).join(" · "), [left ? ruOf(left) : "", at ? ruOf(at) : ""].filter(Boolean).join(" · "));
    })() : modeTerms(x.mode).datesOnceArranged,
    customs: x.customs === undefined ? undefined : x.customs ? (agenciesOn() ? fragment(msg("requests.askedBriefWords.5", { imp: { text: imp } }))
      : fragment(msg("requests.askedBriefWords.6", { imp: { text: imp } }))) : b("Not before arrival", "Не ранее прибытия") };
}

/** The broker's desk (broker/page.tsx): what is asked of it, what it owes, and each client's card. */
export const oweLabel = (n: number): Bi => renderBi(msg("label.youOwe", { n: { n } }));
/** A label beside a count on a desk, agreeing with it in Russian: «3 декларации подписаны» (audit R2-102). */
export const countLabel = (id: "label.filesToFix" | "label.filesReady" | "label.filesCollecting" | "label.declarationsSigned", n: number): Bi => renderBi(msg(id, { n: { n } }));
export const unreadLabel = (n: number): Bi => renderBi(msg("label.newMessages", { n: { n } }));
export const appointmentAskWords = (st: Pick<State, "orgs">, importer: string): Bi => { const n = short(st, importer); return fragment(msg("requests.appointmentAskWords.1", { n: { text: n } })); };
export const askedFilesWords = (files: { id: string }[]): Bi => (files.length === 1 ? renderBi(msg("docWords.mandateForWords.1", { shipment: { code: `${files[0].id}` } })) : files.length ? b(`${countOf("shipment", files.length).en}`, `${ruOf(countOf("shipment", files.length))}`) : b("No shipment yet", "Поставок пока нет"));
/** Under a shipment a client asked the brokerage to clear, on its desk: the goods, and when they arrive (or arrived). */
export const askedDeskLine = (x: Pick<Asked, "goods" | "eta" | "bar">, today = homeDay(clock())): Bi => {
  const at = x.eta ? arrivalWords(x.eta, today) : b("arrival not known yet", "дата прибытия пока неизвестна");
  return barred(fragment(msg("requests.askedDeskLine.1", { goods: { text: x.goods }, at: { text: at } })), x);
};
export const clearAskWords = (st: Pick<State, "orgs">, x: { importer: string; id: string }): Bi => { const n = short(st, x.importer); return fragment(msg("requests.clearAskWords.1", { n: { text: n }, id: { code: `${x.id}` } })); };
export const inviteSentWords = (name: string): Bi => renderBi(msg("requests.inviteSentWords.1", { same: { code: `${name}` } }));
export function clientCardWords({ open, past, outstanding, invited, now }: { open: number; past: number; outstanding: number; invited?: string; now: number }) {
  return {
    open: open === 0 ? b("No open files", "Открытых досье нет") : countOf("openFile", open),
    past: open === 0 && past > 0 ? countOf("pastFile", past) : undefined,
    // what is still needed only: "nothing outstanding" beside the card's own "1 ready to declare" read as nothing to do
    // (manual run 2, M23)
    outstanding: open > 0 && outstanding > 0 ? fragment(msg("broker.stillNeededDocsWords.1", { count: counted("document", outstanding) })) : undefined,
    invited: invited ? b(`Invited ${relDays(invited, "en", now)}: waiting for it to register and appoint you`, `Приглашение направлено ${relDays(invited, "ru", now)}: ожидаются регистрация клиента и ваше назначение`) : undefined,
    more: (n: number) => b(`and ${n} more`, `и еще ${n}`) };
}
