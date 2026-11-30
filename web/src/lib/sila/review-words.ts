import { msg, renderBi, fragment, counted } from "./msg";
import { type Bi, listIn, ruOf } from "../i18n";
import { fmtDate } from "../format";
import type { reviewSummary } from "./review";
import type { State } from "./types";

// What Sila's reviewer reads on a company's or a broker's application (app/admin/verifications/page.tsx): who is still
// completing one, what Sila's checks found, what is to check by hand, and what a high finding asks of the reviewer, as
// functions of the application (the owner, 5 November: every sentence a screen shows from data is a function in the
// core, the screens lay it out).

const b = (en: string, ru?: string): Bi => ({ en, ru });

/** Applications still being completed, folded to one line. */
export const stillCompletingWords = (n: number): Bi => renderBi(msg("review.stillCompleting", { n: { n } }));
/** What an application still being completed lacks: a supplier its checklist, a Russian company its papers. */
export const stillToGiveWords = (supplier: boolean, papersLeft: number): Bi => supplier ? b("hasn't given its checklist yet", "перечень документов еще не представлен")
  : fragment(msg("reviewWords.stillToGiveWords.1", { count: counted("paper", papersLeft) }));
/** A broker's own licence, confirmed for the person. */
export const brokerLicenceWords = (person: Bi): Bi => fragment(msg("reviewWords.brokerLicenceWords.1", { person: { text: person, owns: true } }));
/** Another company on Sila by the same name: the same one twice, or one passing as another. */
export const sameNameWords = (other: Bi): Bi => fragment(msg("review.sameNameLine.1", { v: { text: other } }));
/** A paper Sila can't check with its issuer, checked by the reviewer: who, and when. */
export const checkedWithIssuerWords = (st: Pick<State, "people">, done: { by: string; at: string }): Bi => {
  const who = st.people[done.by]?.name;
  return b(`Checked with its issuer by ${who?.en ?? "Sila's reviewer"}, ${fmtDate(done.at, "en")}`, `Сверено с выдавшим органом ${fmtDate(done.at, "ru")}, проверяющий: ${who ? ruOf(who) : "сотрудник Sila"}`);
};
/** The papers still to check with their issuers before the company can be verified. */
export const checkPapersWords = (papers: Bi[]): Bi => b(`Check each paper with its issuer to verify: ${listIn(papers.map((p) => p.en), "en", { and: false })}.`, ruOf(p)), "ru", { and: false })}.` => `Чтобы подтвердить компанию, сверьте каждый документ с выдавшим его органом: ${listIn(papers.map((p) => ruOf(p)), "ru", { and: false })}.` => ruOf(p)), "ru", { and: false })}.`);
/** Verifying over a high finding: the reviewer says why, on the record with their name. */
export const highFindingsWords = (n: number): Bi => renderBi(msg("review.highFindings", { n: { n } }));

/** Sila's checks on an application in one line: what weighs high, medium, is to check by hand, still coming, passed. */
export function reviewLineWords(n: ReturnType<typeof reviewSummary>): Bi {
  const parts: Bi[] = [];
  if (n.high) parts.push(fragment(msg("reviewWords.reviewLineWords.1", { high: { code: `${n.high}` } })));
  if (n.medium) parts.push(fragment(msg("reviewWords.reviewLineWords.2", { medium: { code: `${n.medium}` } })));
  if (n.manual) parts.push(fragment(msg("reviewWords.reviewLineWords.3", { manual: { code: `${n.manual}` } })));
  if (n.waiting) parts.push(fragment(msg("reviewWords.reviewLineWords.4", { waiting: { code: `${n.waiting}` } })));
  if (n.pass) parts.push(passedWords(n.pass));
  return b(`Sila's checks: ${parts.map((p) => p.en).join(" · ")}`, `Проверки Sila: ${parts.map((p) => ruOf(p)).join(" · ")}`);
}
/** The checks that passed, on demand. */
export const passedWords = (n: number): Bi => fragment(msg("goods.checksCountWords.3", { passed: { code: `${n}` } }));
