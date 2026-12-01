import type { Bi } from "../i18n";
import type { Doc, Mandate, Org, Person, State } from "./types";
import { partnersOf } from "./engine";
import { DESK_SEATS, PARTY_SEATS } from "./demo-seats";

// Accounts to work from on the demo site, beside the demo's own companies: two sets of the parties a Russian import
// has, each verified and empty, so a run starts from a new file. One set is the owner's, one Claude's (the review
// runs). They exist on the demo site only (store.ts): the test world (seed.ts) stays as the walks know it.

const b = (en: string, ru: string): Bi => ({ en, ru });

type Set = { key: string; person: Bi; names: Record<"imp" | "tp" | "sup" | "fwd", { name: Bi; short: Bi }>; ogrn: [string, string, string]; inn: string; register: string };

const SETS: Set[] = [
  {
    key: "own", person: b("Vasiliy (owner)", "Василий (владелец)"),
    names: {
      imp: { name: b("Alfa Trade LLC", "ООО «Альфа Трейд»"), short: b("Alfa Trade", "Альфа Трейд") },
      tp: { name: b("Alfa Broker LLC", "ООО «Альфа Брокер»"), short: b("Alfa Broker", "Альфа Брокер") },
      sup: { name: b("Alpha Lighting Co., Ltd", "Alpha Lighting Co., Ltd"), short: b("Alpha Lighting", "Alpha Lighting") },
      fwd: { name: b("Alfa Logistic LLC", "ООО «Альфа Логистик»"), short: b("Alfa Logistic", "Альфа Логистик") },
    },
    ogrn: ["1247700112233", "1247800223344", "1247800334455"], inn: "7701123456", register: "0512/00",
  },
  {
    key: "cl", person: b("Claude (review)", "Клод (проверка)"),
    names: {
      imp: { name: b("Beta Trade LLC", "ООО «Бета Трейд»"), short: b("Beta Trade", "Бета Трейд") },
      tp: { name: b("Beta Broker LLC", "ООО «Бета Брокер»"), short: b("Beta Broker", "Бета Брокер") },
      sup: { name: b("Beta Machinery Co., Ltd", "Beta Machinery Co., Ltd"), short: b("Beta Machinery", "Beta Machinery") },
      fwd: { name: b("Beta Logistic LLC", "ООО «Бета Логистик»"), short: b("Beta Logistic", "Бета Логистик") },
    },
    ogrn: ["1247700445566", "1247800556677", "1247800667788"], inn: "7701654321", register: "0513/00",
  },
];

/** Each set's companies, by the demo company each is made like: the importer, the customs representative, the
 *  supplier abroad and the forwarder. */
const LIKE = { imp: { org: "gorizont", person: "p-sokolova" }, tp: { org: "tpartner", person: "p-orlov" }, sup: { org: "ningbo", person: "p-chen" }, fwd: { org: "severput", person: "p-smirnov" } } as const;

const copy = <T>(x: T): T => JSON.parse(JSON.stringify(x));

/** The demo's world with the account sets in it. */
export function withAccounts(st: State): State {
  for (const s of SETS) {
    const id = (k: keyof typeof LIKE) => `${s.key}-${k}`;
    for (const k of Object.keys(LIKE) as (keyof typeof LIKE)[]) {
      const like = st.orgs[LIKE[k].org], who = st.people[LIKE[k].person];
      if (!like || !who || st.orgs[id(k)]) continue;
      const o: Org = { ...copy(like), id: id(k), name: s.names[k].name, short: s.names[k].short, email: `${k}@${s.key}.sila-ru.example` };
      delete (o as Partial<Org>).refused;
      o.ids = k === "imp" ? { cr: s.ogrn[0], customsCode: s.inn } : k === "tp" ? { cr: s.ogrn[1], brokerLicence: s.register } : k === "fwd" ? { cr: s.ogrn[2] } : {};
      st.orgs[o.id] = o;
      const p: Person = { ...copy(who), id: `p-${id(k)}`, org: o.id, name: s.person, email: `${s.key}@${k}.sila-ru.example`, admin: true };
      if (k === "tp") p.licence = `${s.register}-01`;
      st.people[p.id] = p;
      // its papers as its model's, under its own numbers
      for (const x of st.papers.filter((y) => y.org === like.id)) {
        const d = st.docs[x.doc];
        if (!d) continue;
        const number = x.type === "CR" ? (o.ids.cr ?? x.number) : x.type === "CBL" ? s.register : x.number;
        const doc: Doc = { ...copy(d), id: `DOC-${o.id.toUpperCase()}-${x.type}`, number, issuer: o.id, submittedBy: o.id, holder: o.id, person: p.id };
        st.docs[doc.id] = doc;
        st.papers.push({ ...copy(x), org: o.id, number, doc: doc.id });
      }
    }
    // the importer has appointed its customs representative, and shares its files with customs
    if (!st.mandates.some((m) => m.importer === id("imp") && m.broker === id("tp")))
      st.mandates.push({ id: `MDT-${id("imp").toUpperCase()}-${id("tp").toUpperCase()}`, importer: id("imp"), broker: id("tp"), state: "active", from: st.seededAt, shareWithCustoms: true, signed: { by: `p-${id("imp")}`, at: st.seededAt } } as Mandate);
  }
  return st;
}

/** The accounts that work in a demo of their own (the owner, 1 December: "seat isolation"): kept in this browser apart
 * from every other account's, with the companies, their papers and partners, and no example shipments, so every seat of
 * the account shows only the files opened under it. */
export const OWN_WORLD = new Set(["broker", "user"]);

/** The demo's world without its example shipments: each company keeps the partners its examples gave it (a new file
 * offers them as before), its papers and its appointments in force; everything a file made, and an invitation still
 * waiting for its answer, is left out. */
export function emptyWorld(st: State): State {
  // (the parties with a seat of their own work in it as registered companies: the bank too, which the shared demo keeps
  // reaching by link)
  const orgs = Object.fromEntries(Object.values(st.orgs).map((o) => [o.id, { ...o, partners: [...partnersOf(st, o.id)], ...(o.kind === "bank" && o.id === "severny" ? { member: true } : {}) }]));
  const papers = new Set(st.papers.map((x) => x.doc));
  return { ...st, orgs, mandates: st.mandates.filter((m) => m.state === "active"), shipments: [], requests: [], messages: [], notices: [], mails: [], reviews: [], audit: [], bankSets: [], briefs: [],
    docs: Object.fromEntries(Object.entries(st.docs).filter(([id]) => papers.has(id))) };
}

/** The bodies every account's parties deal with alike: customs, the agencies and Sila. One body each; every account has
 * people of its own there. */
const ONE_BODY: Org["kind"][] = ["customs", "agency", "operator"];

/**
 * The platform's starting companies for its accounts (server PASSWORD_SIGNIN): each account works with parties of its own,
 * as each does on the site in its browser (OWN_WORLD): the companies, their papers, partners and appointments in force,
 * no shipments. The first account keeps the companies' ids; each next one has its own copies under ids of its own, so
 * no account sees another's files. Customs, the agencies and Sila are one body for all, each account with its own people
 * there. Returns the state and the people each account sits as (its desks and the parties' seats).
 */
export function accountsWorld(st: State, accounts: string[]): { state: State; seats: Record<string, string[]> } {
  const base = emptyWorld(st);
  const own = (o: Org) => !ONE_BODY.includes(o.kind);
  const sitAs = [...Object.values(DESK_SEATS), ...PARTY_SEATS.map((x) => x.person)].filter((p): p is string => !!p && !!base.people[p]);
  const state: State = JSON.parse(JSON.stringify(base));
  const seats: Record<string, string[]> = {};
  accounts.forEach((acct, i) => {
    // (each account's companies carry it: a seat is offered only its own account's agents, lines and banks, which have
    // the same names in every account; the broker's file named the first account's ship agent, live run 1 December)
    if (i === 0) {
      for (const o of Object.values(state.orgs)) if (own(o)) o.world = acct;
      for (const p of Object.values(state.people)) if (own(state.orgs[p.org]) || sitAs.includes(p.id)) p.world = acct;
      seats[acct] = sitAs; return;
    }
    // the ids this account's copies take: its companies, their people and papers, its appointments, and its own people at
    // the bodies every account shares
    const ids = new Map<string, string>();
    const mark = (id: string) => ids.set(id, `${acct}-${id}`);
    for (const o of Object.values(base.orgs)) if (own(o)) mark(o.id);
    for (const p of Object.values(base.people)) if (ids.has(p.org) || sitAs.includes(p.id)) mark(p.id);
    for (const x of base.papers) if (ids.has(x.org)) mark(x.doc);
    for (const m of base.mandates) mark(m.id);
    const swap = (x: unknown): unknown => typeof x === "string" ? ids.get(x) ?? x : Array.isArray(x) ? x.map(swap)
      : x && typeof x === "object" ? Object.fromEntries(Object.entries(x).map(([k, v]) => [ids.get(k) ?? k, swap(v)])) : x;
    for (const o of Object.values(base.orgs)) if (own(o)) { const c = swap(o) as Org; c.world = acct; state.orgs[c.id] = c; }
    for (const p of Object.values(base.people)) if (ids.has(p.id)) { const c = swap(p) as Person; c.world = acct; state.people[c.id] = c; }
    for (const x of base.papers) if (ids.has(x.org)) state.papers.push(swap(x) as State["papers"][number]);
    for (const [id, d] of Object.entries(base.docs)) if (ids.has(id)) { const c = swap(d) as Doc; state.docs[c.id] = c; }
    for (const m of base.mandates) state.mandates.push(swap(m) as Mandate);
    seats[acct] = sitAs.map((p) => ids.get(p)!);
  });
  return { state, seats };
}
