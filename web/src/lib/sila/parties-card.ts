import type { Bi } from "../i18n";
import { homeDay } from "../format";
import { heldBack } from "./bank";
import { agentRoleOf, isActionable, isOpen, orderOf, rowSender, sharedWithCustoms } from "./engine";
import { partyLinkWords, partyOwesWords, sentCountWords, waitingWords } from "./file-words";
import { partyLabel } from "./plan";
import { type Actor, byLink, releaseTargets } from "./policy";
import type { Shipment, State } from "./types";
import { fabricating } from "./env";
import { throughBanks } from "./types";
import { CUSTOMS, currentDocs, releasePlan, seesDoc, toRelease, usersOf } from "./view";
import { requestDone, requestOpen, requestOpened, requestReminded } from "./rows";
import { brokerAwaited, clearanceParty } from "./stage";

// The file's parties card (file-view.tsx PartiesCard), as one reader on the importer's side sees it: everyone on the
// file, each one's role and where it stands, what it still owes, its link and its reminder, and how many documents the
// parties they are sent on to have. The screen lays it out and decides nothing; the walks read the same
// with the page that draws it (page.ts), so the same scenario reads the same, for every company (the owner, 5 November).

const b = (en: string, ru?: string): Bi => ({ en, ru });

/**
 * A party's role on the file: the one name for it on every page that lists the file's parties (Who's on this file, the
 * parties card, a company's window, a release, the inbox). Run 2 of the manual runs, 15 November: Who's on this file
 * built its own, "Forwarder and forwarder's agent", where the parties card read "Forwarder and agent at the port".
 */
export function roleOn(st: Pick<State, "orgs" | "docs">, s: Shipment, org: string): Bi {
  if (org === CUSTOMS) return b("");
  if (org === s.importer) return b("Importer", "Импортер");
  if (org === s.broker || org === brokerAwaited(s)) return b("Customs broker", "Таможенный представитель");
  // the importer's bank, under a credit or a collection
  if (org === s.bank && throughBanks(s)) return s.payment === "lc" ? b("Issuing bank", "Банк-эмитент") : b("Collecting bank", "Инкассирующий банк");
  // (any of the file's suppliers: manual run M8 F82, "Request a document" listed the second without its part)
  if (org === s.exporter || !!s.suppliers?.includes(org)) return b("Supplier", "Поставщик");
  if (org === s.forwarder && org === s.agent) return s.mode === "air" ? b("Forwarder and agent at the airport", "Экспедитор и агент в аэропорту") : b("Forwarder and agent at the port", "Экспедитор и агент в порту");
  if (org === s.forwarder) return b("Forwarder", "Экспедитор");
  // the file's line is its line, also while it is asked for the delivery order until its agent at the port is named
  // (actions.ts askLine): a line in Oman read "Shipping agent" at the port of arrival (manual run 3, 15 November)
  if (org === s.line) return b("Shipping line", "Судоходная линия");
  if (org === s.agent) return agentRoleOf(st, s);
  // the party the importer left the customs clearance to (only that, where it has no other part on the file)
  if (org === clearanceParty(s)) return b("Arranges the customs clearance", "Организует таможенное оформление");
  if (st.orgs[org]?.kind === "agency") return b("Approves the goods", "Согласует ввоз товаров");
  return b("");
}

/** The parties card for one reader (`org`, working as `ws`: "broker" or the trade). `now`: the moment it is read. */
export function partiesCard(st: State, s: Shipment, org: string, a: Actor, ws: string | undefined, now: number) {
  // sending documents on: to whom this party sends, and what is waiting (one returned for correction waits for it)
  const targets = releaseTargets(st, a, s).filter((o) => o !== CUSTOMS || sharedWithCustoms(s));
  const docs = currentDocs(st, s);
  const waiting = targets.length ? (s.autoRelease ? (releasePlan(st, s)?.docs.length ?? 0) : toRelease(st, s).length) : 0;
  // a party the file's documents wait to go to, or whose link Sila's e-mail didn't reach: not sent, in red (owner c54)
  const held = targets.length && !s.autoRelease ? toRelease(st, s) : [];
  const uses = (o: string, d: string) => !!st.docs[d] && usersOf(st, s, st.docs[d].type, d).includes(o);
  const count = (o: string) => ({ n: docs.filter((d) => seesDoc(st, s, o, d)).length, of: docs.filter((d) => seesDoc(st, s, o, d) || uses(o, d)).length });
  // the requests for documents (a bank's are on its own exchange space): the importer's side sees them all
  const asker = ws === "broker" || org === s.importer;
  const reqs = st.requests.filter((r) => r.shipment === s.id && (requestOpen(r) || requestDone(r)) && st.orgs[r.to]?.kind !== "bank" && (r.from === org || asker));
  const reqOf = (o: string) => reqs.filter((r) => r.to === o).sort((x, y) => (requestOpen(x) ? 0 : 1) - (requestOpen(y) ? 0 : 1))[0];
  // the importer's bank, under a credit or a collection
  const bank = throughBanks(s) ? s.bank : undefined;
  const ids = [...new Set([s.exporter, s.forwarder, s.line, s.agent, s.importer, s.broker, bank, ...targets, ...reqs.map((r) => r.to)])]
    .filter((o): o is string => !!o && (o === CUSTOMS || !!st.orgs[o]));
  // a reminder for what it can send now (not what waits on a credit, a payment or the goods' arrival)
  const chase = (o: string) => s.checklist.filter((i) => rowSender(s, i) === o && isOpen(i) && isActionable(i, s, now) && !heldBack(st, s, i)).map((i) => i.key);
  const today = (iso?: string) => !!iso && homeDay(iso) === homeDay(new Date(now).toISOString());
  return {
    data: { targets, ids },
    waiting, sub: waitingWords(waiting),
    rows: ids.map((o) => {
      const r = reqOf(o), link = !!r && byLink(st, o), sent = targets.includes(o) ? count(o) : undefined;
      const keys = requestOpen(r) && asker ? chase(o) : [], lw = r ? partyLinkWords(st, r, now) : undefined;
      return {
        data: { org: o, request: r, keys },
        you: o === org,
        // customs, or a party not on Sila: named by its part on the file
        label: o !== org && (o === CUSTOMS || !st.orgs[o]) ? partyLabel(st, s, o) : undefined,
        role: roleOn(st, s, o),
        // where it stands: its link opened or not, on Sila, or how many of its documents it has
        status: link ? { words: lw!.opened, opened: !!requestOpened(r!) } : r ? { words: b("On Sila", "В Sila") } : sent && sent.of > 0 ? { words: sentCountWords(sent.n, sent.of) } : undefined,
        // the e-mail its link went to, which the importer's side may correct
        email: link && asker && !!st.orgs[o],
        // the supplier's documents wait on its answer to the order until it gives it
        unanswered: !!r && o === s.exporter && !orderOf(s) ? b("Hasn't answered the order yet", "Еще не ответил на заказ") : undefined,
        owes: r ? partyOwesWords(st, s, o) : undefined,
        unsent: held.some((x) => x.to.includes(o)) || !!r?.undelivered ? b("Not sent", "Не направлено") : undefined,
        // (in the demo, a party on Sila too: its page is the only way into its side of the file)
        link: (link || (!!r && fabricating())) && requestOpen(r!) ? { emailed: lw!.emailed, seesWhat: lw!.seesWhat } : undefined,
        // (as the documents' list: a party asked or reminded today isn't reminded again that day)
        remind: !keys.length ? undefined : today(requestReminded(r!)) ? b("Reminded today", "Напоминание отправлено сегодня") : today(r!.at) ? b("Asked today", "Запрошено сегодня") : undefined,
        // (or its e-mail didn't go: a reminder is then sent again, whatever the day)
        canRemind: keys.length > 0 && (!!r!.undelivered || (!today(requestReminded(r!)) && !today(r!.at))),
      };
    }),
  };
}
