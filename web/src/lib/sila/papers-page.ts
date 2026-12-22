import { msg, renderBi } from "./msg";
import type { Bi } from "../i18n";

import { shipmentsUseWords } from "./account-words";
import { DOC, papersFor } from "./catalog";
import { sinceWords } from "./count-words";
import { DAY } from "./engine";
import { isHome } from "./home";
import { verifyingWords } from "./kyb";
import { PAPER_BASIS } from "./parties";
import { PERIODS } from "./periods";
import { papersWhy, registersPapers } from "./policy";
import type { DocType, Org, State } from "./types";
import { isCancelled } from "./stage";

// A company's papers (trade/papers, broker/papers), as data: those on its account and where each stands, those still
// to add with the rule that asks for them, how Sila verified the company, and who uses them. The page lays them out
// with their uploads and decides nothing.

const b = (en: string, ru?: string): Bi => ({ en, ru });

export function papersPage(st: State, o: Org, ws: string | undefined, now: number) {
  const papers = st.papers.filter((p) => p.org === o.id);
  const missing = papersFor(o).filter((t) => !papers.some((p) => p.type === t));
  // a carrier, a ship agent or a forwarder: its papers verify it for the eBLs it issues, holds or delivers against (a
  // bank's account is opened, verified, by Sila's team: it keeps its papers here)
  const titles = o.kind === "carrier" || o.kind === "bank" || o.profile === "forwarder", why = papersWhy(st, o.id), broker = ws === "broker";
  const verified = o.verified === "verified";
  // what Sila's reviewer did, as the record shows it: each paper checked with its issuer, or the papers read
  const decided = st.verifications.find((v) => v.org === o.id && !v.person && v.state === "verified");
  const turned = verified ? undefined : verifyingWords(st, o);
  const how: Bi = o.kind === "bank" && verified ? b("Verified by Sila's team, which opened your bank's account.", "Проверено командой Sila, открывшей учетную запись вашего банка.")
    : !isHome(o.country) && o.kind !== "bank" ? (verified ? b("Your documents show as coming from a verified company.", "Ваши документы отображаются как документы проверенной компании.") : b("Sila's reviewer checks what you gave before verifying the company.", "Проверяющий Sila изучает представленное перед проверкой компании."))
      // turned down: the reviewer's reason, and what to do (the same words as the banner: kyb.ts verifyingWords)
      : turned?.why && turned.todo ? b(`${turned.why.map((x) => x.en).join(" ")} ${turned.todo.en}`, `${turned.why.map((x) => x.ru ?? x.en).join(" ")} ${turned.todo.ru ?? turned.todo.en}`)
        : !verified ? b("Sila's reviewer checks each paper with its issuer before verifying the company.", "Проверяющий Sila сверяет каждый документ с его эмитентом перед проверкой компании.")
          : decided?.handChecked && Object.keys(decided.handChecked).length ? b("Sila's reviewer checked each paper with its issuer.", "Проверяющий Sila сверил каждый документ с его эмитентом.") : b("Verified by Sila's reviewer from these papers.", "Проверено проверяющим Sila по этим документам.");
  const used = st.shipments.filter((s) => s.importer === o.id && !isCancelled(s)).length;
  return {
    title: broker ? b("Office papers", "Документы компании") : b("Company papers", "Документы компании"),
    // (an eBL's parties read why Sila verifies them, whatever they are; a foreign seller's papers are kept, not "used by your
    // broker and customs": manual run 11)
    sub: why === "ebl" ? b("Sila verifies your company from them: an eBL passes only between verified companies.", "По ним Sila проверяет вашу компанию: электронный коносамент передается только между проверенными компаниями.")
      : titles || !isHome(o.country) ? b("Kept on your account, given when a file needs them.", "Хранятся в вашей учетной записи и представляются, когда они нужны досье.") : broker ? b("Given when you registered. Sila checks them to verify your office, and tells you before anything expires.", "Представлены при регистрации. Sila проверяет по ним вашу организацию и предупреждает до истечения сроков.")
      : b("Given when you registered. Every shipment, your broker and customs use them from here. You're told before anything expires.", "Представлены при регистрации. Отсюда их берут для каждой поставки ваш таможенный представитель и таможня. Вы получите предупреждение до истечения сроков."),
    papers: papers.map((p) => {
      const left = p.validUntil ? new Date(p.validUntil).getTime() - now : Infinity, soon = left < PERIODS.paperExpiryWarnDays * DAY;
      // a paper registered by its number only, waiting for the paper itself
      const fileless = !st.docs[p.doc]?.file;
      return {
        data: { doc: p.doc, type: p.type, fileless, tone: (left < 0 ? "bad" : soon ? "warn" : "ok") as "bad" | "warn" | "ok", soon: !!p.validUntil && soon, until: p.validUntil },
        name: DOC[p.type].name, issuer: p.issuedBy.en ? p.issuedBy : undefined,
        upload: fileless ? b("Upload the paper itself so Sila can verify it.", "Загрузите сам документ, чтобы Sila могла его проверить.") : undefined,
        status: fileless ? undefined : !p.validUntil ? b("No expiry", "Бессрочно") : left < 0 ? b("Expired", "Истек") : renderBi(msg("papersPage.papersPage.1", { validUntil: { date: p.validUntil } })),
      };
    }),
    // (a bank Sila's team opened, verified, is asked for none of them: they are kept here, never «Требуется согласно …»
    // beside «Проверено Sila»; audit R2-64)
    // (a company verified from its link gives its registry extract there, once: the extract is that step, «Пройти проверку
    // компании», never a second upload here; R2-62, the owner, 22 December)
    missing: missing.map((t: DocType) => ({ data: { type: t, basis: o.kind === "bank" && verified ? undefined : PAPER_BASIS[t], verify: !!o.kyb && t === "EXTRACT" }, name: DOC[t].name })),
    empty: b("No company papers", "Нет документов компании"),
    verified: verified || registersPapers(o) || !!why ? { ok: verified, title: verified ? b("Verified by Sila", "Проверено Sila") : verifyingWords(st, o).title, line: how } : undefined,
    brokers: st.mandates.filter((m) => m.importer === o.id && m.state === "active").map((m) => ({ data: { org: m.broker }, since: sinceWords(m.from) })),
    used: ws === "trade" && used > 0 ? shipmentsUseWords(used) : undefined,
  };
}
export type PapersPage = ReturnType<typeof papersPage>;
