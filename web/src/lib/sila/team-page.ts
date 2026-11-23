import { ruOf } from "../i18n";
import type { Bi } from "../i18n";
import { sharedAt } from "./brief";
import { preparedApprovedWords } from "./broker-words";
import { POSTS } from "./catalog";
import { postOf } from "./customs-card";
import type { Me } from "./me";
import { officerCountsWords, postLogWords } from "./org-words";
import { teamOf, teamShown } from "./roles";
import { customsQuestions, customsReview, customsSide, declarationOf } from "./engine";

// A team's pages, as data: a customs post's officers (customs/officers), each one's activity on the post's files and the
// access log; a brokerage's team (broker/team), the declarations each person prepared and approved and for which clients.
// The pages lay them out and count nothing.

const b = (en: string, ar: string, ru?: string): Bi => ({ en, ar, ru });

/** A customs post's officers and access, for its head. */
export function officersPage(me: Me) {
  const st = me.st, post = postOf(me), files = sharedAt(st, post);
  const people = teamShown(me);
  const log = st.audit.filter((a) => a.ws === "customs" && a.post === post);
  return {
    sub: b(postLogWords(POSTS[post].name.en).en, postLogWords(POSTS[post].name.ar).ar, ruOf(postLogWords(ruOf(POSTS[post].name)))),
    people: people.length,
    activity: people.map((p) => {
      const views = files.reduce((n, s) => n + customsSide(s).views.filter((v) => v.by === p.id).length, 0);
      const reviews = files.filter((s) => customsReview(s)?.by === p.id).length;
      const qs = files.reduce((n, s) => n + customsQuestions(s).filter((q) => q.by === p.id).length, 0);
      return { data: { person: p.id }, name: p.name, counts: officerCountsWords(views, reviews, qs) };
    }),
    log: { count: log.length, rows: log.slice(0, 50).map((a) => ({ data: { at: a.at }, what: a.what, who: a.who })) },
  };
}
export type OfficersPage = ReturnType<typeof officersPage>;

/** A brokerage's team: the declarations each person prepared and approved, and for which clients. */
export function brokerTeamPage(me: Me) {
  const st = me.st, files = st.shipments.filter((s) => s.broker === me.org.id);
  return {
    rows: teamOf(st, me.person).map((p) => {
      const prepared = files.filter((s) => declarationOf(s).preparedBy === p.id), approved = files.filter((s) => declarationOf(s).approvedBy === p.id);
      return { data: { person: p.id }, name: p.name, line: preparedApprovedWords(prepared.length, approved.length),
        clients: [...new Set(prepared.map((s) => s.importer))].map((c) => st.orgs[c]?.short).filter((x): x is Bi => !!x) };
    }),
  };
}
export type BrokerTeamPage = ReturnType<typeof brokerTeamPage>;
