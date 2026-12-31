import type { Bi } from "../i18n";
import { GENERAL } from "./actions";
import { PROFILE } from "./catalog";
import { partiesOf } from "./engine";
import { roleOn } from "./parties-card";
import { OPERATOR } from "./gov";
import { fileContacts, reachable } from "./plan";
import { isLive, isParty, messageable } from "./policy";
import type { Me, Message, Org, Shipment, State } from "./types";
import { brokerAwaited, clearanceParty } from "./stage";

// The messages screen's lists (components/sila/messages.tsx): the companies an organisation can write to about no
// shipment, and its folders of conversations, as sendMessage allows them (policy.ts messageable).

const partyTo = (s: Shipment, org: string) => partiesOf(s).includes(org);

/** A folder of conversations: a shipment's, with its parties, or the general one (about no shipment). */
export type Folder = { id: string; s?: Shipment; parties: Org[]; unread: number; last?: Message };

/**
 * The companies this organisation can write to about no shipment, as sendMessage allows it: those with an account it
 * works with on a file, and its broker or client. A company working from a request link reads only a file's messages.
 */
export function contactsOf(me: Pick<Me, "st" | "org">): Org[] {
  const st = me.st, mine = me.org.id;
  const ids = new Set([...st.shipments.filter((s) => isParty(s, mine)).flatMap((s) => [...partiesOf(s), s.line, clearanceParty(s)].filter((x): x is string => !!x && isParty(s, x))),
    ...st.mandates.filter((m) => m.state !== "ended" && (m.broker === mine || m.importer === mine)).map((m) => (m.broker === mine ? m.importer : m.broker))]);
  return [...ids].map((id) => st.orgs[id]).filter((o): o is Org => !!o && o.id !== mine && o.id !== OPERATOR && !!o.member && !o.removed && messageable(st, mine, o.id))
    .sort((a, b) => a.short.en.localeCompare(b.short.en));
}

/**
 * Every shipment this organisation is on that it can message someone about, and the general folder (about no shipment:
 * a broker and its client, those it has written to, and `other`, a company it chose to write to), the latest
 * conversation first, then the newest shipments.
 */
export function foldersOf(me: Pick<Me, "st" | "org">, other?: string, file?: string): Folder[] {
  const st = me.st, mine = me.org.id;
  const ours = st.messages.filter((m) => m.from === mine || m.to === mine);
  const summary = (ms: Message[]) => ({ unread: ms.filter((m) => m.to === mine && !m.read).length, last: [...ms].sort((a, b) => a.at.localeCompare(b.at)).pop() });
  // a closed (archived) or cancelled file keeps its folder only for the conversations it has, and while its page asks for
  // it (`file`): its "Messages" opened on nothing once the goods were marked released (review after batch AC, D320)
  const files = st.shipments.filter((s) => ((partyTo(s, mine) || brokerAwaited(s) === mine) && (isLive(s) || s.id === file)) || ours.some((m) => m.shipment === s.id))
    .map((s) => ({ id: s.id, s, parties: fileContacts(st, s, mine), ...summary(ours.filter((m) => m.shipment === s.id)) }))
    .filter((f) => f.parties.length || f.last);
  const loose = ours.filter((m) => !m.shipment);
  const others = new Set([...loose.map((m) => (m.from === mine ? m.to : m.from)),
    ...st.mandates.filter((m) => m.state !== "ended" && (m.broker === mine || m.importer === mine)).map((m) => (m.broker === mine ? m.importer : m.broker)),
    ...(other && contactsOf(me).some((o) => o.id === other) ? [other] : [])]);
  const general: Folder[] = others.size ? [{ id: GENERAL, parties: [...others].map((id) => st.orgs[id]).filter((o): o is Org => !!o && reachable(st, o)), ...summary(loose) }] : [];
  return [...files, ...general].filter((f) => f.parties.length || f.last)
    .sort((a, b) => (b.last?.at ?? "").localeCompare(a.last?.at ?? "") || (b.s?.createdAt ?? "").localeCompare(a.s?.createdAt ?? ""));
}

const bi = (en: string, ru?: string): Bi => ({ en, ru });

/** Unread messages to this organisation from `org` in a folder. */
export const unreadIn = (st: Pick<State, "messages">, mine: string, f: Folder, org: string) =>
  st.messages.filter((m) => m.from === org && m.to === mine && !m.read && (f.s ? m.shipment === f.s.id : !m.shipment)).length;

/** The party a folder opens on: the one asked for, else whoever wrote last and is unread, else the broker or its client,
 * else the first. */
export function partyOpen(me: Pick<Me, "st" | "org" | "ws">, f: Folder, other?: string): Org | undefined {
  const mine = me.org.id;
  return f.parties.find((o) => o.id === other) ?? f.parties.find((o) => unreadIn(me.st, mine, f, o.id) > 0)
    ?? f.parties.find((o) => o.id === (me.ws === "broker" ? f.s?.importer : f.s?.broker)) ?? f.parties[0];
}

/** What a party is, beside its name in the inbox: on a file, its part on it; about no shipment, Sila's team, a broker's
 * client, or what the company is. */
export function roleIn(st: State, mine: string, s: Shipment | undefined, id: string): Bi {
  // (its part on the file as every page names it, parties-card.ts roleOn)
  if (s) { const r = roleOn(st, s, id); return r.en ? r : st.orgs[id]?.kind === "bank" ? bi("Bank", "Банк") : bi("Customs broker", "Таможенный представитель"); }
  if (id === OPERATOR) return bi("Sila's team", "Команда Sila");
  if (st.mandates.some((m) => m.state !== "ended" && m.broker === mine && m.importer === id)) return bi("Client", "Клиент");
  const o = st.orgs[id];
  return o?.kind === "broker" ? bi("Customs broker", "Таможенный представитель") : o?.kind === "bank" ? bi("Bank", "Банк")
    : o?.kind === "customs" ? bi("Customs", "Таможня") : o?.kind === "agency" ? bi("Government agency", "Государственный орган") : o?.kind === "carrier" ? bi("Shipping line or agent", "Судоходная линия или агент")
    : o?.profile ? PROFILE[o.profile] : bi("Trading company", "Торговая компания");
}

/**
 * The folders a search and the unread filter leave (the owner, c34): a folder is found by its file's number or goods,
 * the companies in it, or the text of any message in it; "unread" leaves those with a message to this company not read.
 */
export function foldersFound(st: Pick<State, "messages">, mine: string, folders: Folder[], q: string, unreadOnly: boolean, general: Bi): Folder[] {
  const words = q.trim().toLowerCase();
  const of = (f: Folder) => st.messages.filter((m) => (m.from === mine || m.to === mine) && (f.s ? m.shipment === f.s.id : !m.shipment));
  const text = (f: Folder) => [f.id, f.s ? `${f.s.goods.en} ${f.s.goods.ru ?? ""}` : `${general.en} ${general.ru ?? ""}`, ...f.parties.map((o) => `${o.short.en} ${o.short.ru ?? ""} ${o.name.en} ${o.name.ru ?? ""}`),
    ...of(f).map((m) => `${m.text.en} ${m.text.ru ?? ""}`)].join(" ").toLowerCase();
  return folders.filter((f) => (!unreadOnly || f.unread > 0) && (!words || text(f).includes(words)));
}
