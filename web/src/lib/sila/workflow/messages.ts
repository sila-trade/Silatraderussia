import { DOC, docOn } from "../catalog";
import { lowerFirst } from "../../i18n";
import { CUSTOMS, docsOn, seesDoc } from "../view";
import type { Mail, Notice, Shipment, State } from "../types";
import { billIssuer, eblConcerns, handedToParties } from "../bills";
import { isRequested, rowDocId } from "../rows";
import { brokerAwaited, clearanceParty } from "../stage";
import { holdingBank } from "../money";

// What Sila tells the parties as a file runs, checked as each step's notices and e-mails go (docs/build/TRADE-FLOWS.md
// says who takes part in each step): each goes once, only to a company with a part in the file, never as a per-file
// e-mail to customs or an agency (their desks show the file), and what it says has happened has, for the one it tells.

/** A company with a part in the file: its parties, Sila's staff, customs, the agencies the file reaches. */
export function partOf(st: Pick<State, "orgs" | "docs">, s: Shipment, org: string): boolean {
  const o = st.orgs[org];
  if (!o) return false;
  if (o.kind === "operator" || org === CUSTOMS || o.kind === "agency") return true;
  return [s.importer, s.broker, brokerAwaited(s), s.exporter, ...(s.suppliers ?? []), s.forwarder, ...handedToParties(s), s.bank, s.sellerBank, holdingBank(s), s.line, s.agent, billIssuer(s), clearanceParty(s)].includes(org)
    || docsOn(s).some((d) => eblConcerns(st.docs[d], org))
    // (a company asked for a document on the file, named by its e-mail: on it by that)
    || s.checklist.some((i) => isRequested(i) && i.owner === org);
}

/**
 * The texts that name their own reader, in English or Arabic: its name standing as itself, not inside a longer name
 * ("Customs" in "Najm Customs Brokerage"). Sila's own staff read Sila's name: that is the product's.
 */
function selfNamed(st: Pick<State, "orgs">, org: string, texts: { en: string; ar: string; ru?: string }[]): string[] {
  const o = st.orgs[org];
  if (!o || o.kind === "operator") return [];
  // (a longer name holding it is another's: a company's, or a document's, as "Customs declaration at the first point of
  // entry" holds "Customs")
  const all = [...Object.values(st.orgs).flatMap((x) => [x.name.en, x.short.en, x.name.ar, x.short.ar, x.name.ru, x.short.ru]),
    ...Object.values(DOC).flatMap((d) => [d.name.en, d.short.en, d.name.ar, d.short.ar, d.name.ru, d.short.ru])].filter((x): x is string => !!x);
  const stands = (text: string, nm: string) => {
    const longer = all.filter((x) => x !== nm && x.includes(nm));
    for (let i = text.indexOf(nm); i >= 0; i = text.indexOf(nm, i + 1)) {
      if (/[\p{L}\d]$/u.test(text.slice(0, i)) || /^[\p{L}\d]/u.test(text.slice(i + nm.length))) continue;
      if (longer.some((x) => { for (let j = text.indexOf(x); j >= 0; j = text.indexOf(x, j + 1)) if (j + x.indexOf(nm) === i) return true; return false; })) continue;
      return true;
    }
    return false;
  };
  const names = (xs: (string | undefined)[]) => [...new Set(xs)].filter((x): x is string => !!x && x.length > 2);
  const mine = { en: names([o.name.en, o.short.en]), ar: names([o.name.ar, o.short.ar]), ru: names([o.name.ru, o.short.ru]) };
  // (each text once: a name the languages write alike is found in each of them, and said once)
  return [...new Set(texts.flatMap((t) => [mine.en.some((x) => stands(t.en, x)) ? t.en : "", mine.ar.some((x) => stands(t.ar, x)) ? t.ar : "",
    t.ru && mine.ru.some((x) => stands(t.ru!, x)) ? t.ru : ""]).filter(Boolean).map((x) => x.slice(0, 140)))];
}

/**
 * What is wrong with the notices and e-mails a step sent about the file (`notices` and `mails`: only that step's). `was`:
 * the companies with a part in it before the step (one the step took off it hears so: a broker given another file).
 */
export function messageProblems(st: State, s: Shipment, notices: Notice[], mails: Mail[], was: string[] = []): string[] {
  const out: string[] = [];
  const about = (n: Notice) => n.href.includes(`id=${s.id}`) || n.title.en.includes(s.id) || n.body.en.includes(s.id);
  const mine = notices.filter(about), sent = mails.filter((m) => m.shipment === s.id);
  const name = (org: string) => st.orgs[org]?.short.en ?? org;
  // once: the same news to the same company twice in one step
  const twice = <T,>(xs: T[], key: (x: T) => string) => [...new Set(xs.map(key).filter((k, i, a) => a.indexOf(k) !== i))];
  for (const k of twice(mine, (n) => `${n.org}|${n.person ?? ""}|${n.title.en}`)) out.push(`told twice in one step: ${k.split("|")[2]} (${name(k.split("|")[0])})`);
  for (const k of twice(sent, (m) => `${m.to}|${m.email}|${m.subject.en}`)) out.push(`e-mailed twice in one step: ${k.split("|")[2]} (${name(k.split("|")[0])})`);
  // only to a company with a part in the file
  for (const n of mine) if (!partOf(st, s, n.org) && !was.includes(n.org)) out.push(`${name(n.org)} is told "${n.title.en}" about a file it has no part in`);
  for (const m of sent) if (!partOf(st, s, m.to) && !was.includes(m.to)) out.push(`${name(m.to)} is e-mailed "${m.subject.en}" about a file it has no part in`);
  // customs and the agencies get no e-mail per file: their desks list the files
  for (const m of sent) if (m.to === CUSTOMS || st.orgs[m.to]?.kind === "agency") out.push(`${name(m.to)} is e-mailed "${m.subject.en}" for one file`);
  // each is written for its reader: "you" to the company it tells, never its own name (TEXT-AUDIT.md, address)
  for (const n of mine) for (const where of selfNamed(st, n.org, [n.title, n.body])) out.push(`${name(n.org)} is named in a notice to it: "${where}"`);
  for (const m of sent) for (const where of selfNamed(st, m.to, [m.subject, m.body ?? { en: "", ar: "" }, ...(m.lines ?? [])])) out.push(`${name(m.to)} is named in an e-mail to it: "${where}"`);
  // "X sent you the Y" (or "the corrected Y"): the one told sees a Y on the file
  for (const n of mine) {
    const said = /sent you the (?:corrected )?(.+?) · /.exec(n.title.en)?.[1];
    if (!said) continue;
    // (one Sila doesn't know by its kind, by the name it was asked by)
    const named = (d: string) => (st.docs[d].type === "OTHER" ? s.checklist.find((i) => rowDocId(i) === d)?.label ?? docOn(s, "OTHER") : docOn(s, st.docs[d].type));
    const seen = docsOn(s).some((d) => st.docs[d] && lowerFirst(named(d).en) === said && seesDoc(st, s, n.org, d));
    if (!seen) out.push(`${name(n.org)} is told "${n.title.en}" but sees no ${said} on the file`);
  }
  return out;
}
