import type { State } from "./types";
import { rowDocId } from "./rows";

// A screen's state brought up to date from what changed (docs/architecture/ARCHITECTURE.md §5): the server sends the
// files a change touched, as the viewer sees them, with everything else that isn't one file's (the appointments, the
// papers) but Sila's rules and the posts, and of the viewer's own lists (notices, messages, e-mails, the history) what
// was written since the screen last read them; the rest of the state stays. A file the change took out of the viewer's
// sight comes back as none, and goes. The result is what the whole state read again would be (server test/delta.ts).

/** how many of each of the viewer's own lists the whole state carries */
export type Caps = { notices: number; messages: number; mails: number; audit: number };

/** The rows written since, in place of the ones held, newest first, as many as the whole state carries. */
const latest = <T extends { id?: string; at: string }>(held: T[], since: T[], cap: number) => {
  const fresh = new Set(since.map((x) => x.id));
  return [...since, ...held.filter((x) => !x.id || !fresh.has(x.id))].sort((a, b) => b.at.localeCompare(a.at)).slice(0, cap);
};

/** `before` with the files `only` replaced by `part`'s (a projection of those files alone), and with `caps`, its lists
 * by what `part` has of them since (otherwise `part`'s whole). */
export function mergeFiles(before: State, part: State, only: string[], caps?: Caps): State {
  const ids = new Set(only);
  const shipments = [...before.shipments.filter((s) => !ids.has(s.id)), ...part.shipments].sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""));
  // the other files' documents stay; a document of no file (a company paper, an appointment) while a file points to it
  // (the papers, appointments and eBLs held come with the change, as the whole state has them)
  const pointed = new Set(shipments.flatMap((s) => [...s.docs, ...s.checklist.map((i) => rowDocId(i))]));
  const docs = Object.fromEntries(Object.entries(before.docs).filter(([id, d]) => (d.shipment ? !ids.has(d.shipment) : pointed.has(id))));
  const onFile = <T extends { shipment?: string }>(xs: T[] | undefined, ys: T[] | undefined) => [...(xs ?? []).filter((x) => !x.shipment || !ids.has(x.shipment)), ...(ys ?? [])];
  return {
    ...part,
    // (Sila's rules and the posts aren't sent: a change of them is read again whole)
    rules: before.rules,
    posts: before.posts,
    shipments,
    docs: { ...docs, ...part.docs },
    requests: onFile(before.requests, part.requests),
    reviews: onFile(before.reviews, part.reviews),
    bankSets: onFile(before.bankSets, part.bankSets),
    // the companies and people the files name, as the viewer sees them; those named only on other files stay
    orgs: { ...before.orgs, ...part.orgs },
    people: { ...before.people, ...part.people },
    benchmarks: { ...before.benchmarks, ...part.benchmarks },
    benchmarkStates: { ...before.benchmarkStates, ...part.benchmarkStates },
    ...(part.screening ? { screening: { lists: part.screening.lists, orgs: { ...before.screening?.orgs, ...part.screening.orgs } } } : {}),
    ...(caps ? {
      notices: latest(before.notices, part.notices, caps.notices),
      messages: latest(before.messages, part.messages, caps.messages),
      mails: latest(before.mails, part.mails, caps.mails),
      audit: latest(before.audit, part.audit, caps.audit),
    } : {}),
  };
}
