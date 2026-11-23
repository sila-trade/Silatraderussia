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

const b = (en: string, ar: string, ru?: string): Bi => ({ en, ar, ru });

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
  const how: Bi = o.kind === "bank" && verified ? b("Verified by Sila's team, which opened your bank's account.", "وثّقها فريق صلة عند فتح حساب بنككم.", "Проверено командой Sila, открывшей учетную запись вашего банка.")
    : !isHome(o.country) && o.kind !== "bank" ? (verified ? b("Your documents show as coming from a verified company.", "تظهر مستنداتكم صادرة عن شركة موثّقة.", "Ваши документы отображаются как документы проверенной компании.") : b("Sila's reviewer checks what you gave before verifying the company.", "يراجع مراجع صلة ما قدّمتموه قبل توثيق الشركة.", "Проверяющий Sila изучает представленное перед проверкой компании."))
      // turned down: the reviewer's reason, and what to do (the same words as the banner: kyb.ts verifyingWords)
      : turned?.why ? b(`${turned.why.map((x) => x.en).join(" ")} ${turned.banner.en}`, `${turned.why.map((x) => x.ar).join(" ")} ${turned.banner.ar}`, `${turned.why.map((x) => x.ru ?? x.en).join(" ")} ${turned.banner.ru ?? turned.banner.en}`)
        : !verified ? b("Sila's reviewer checks each paper with its issuer before verifying the company.", "يتحقق مراجع صلة من كل ورقة لدى الجهة المصدرة لها قبل توثيق الشركة.", "Проверяющий Sila сверяет каждый документ с его эмитентом перед проверкой компании.")
          : decided?.handChecked && Object.keys(decided.handChecked).length ? b("Sila's reviewer checked each paper with its issuer.", "تحقّق مراجع صلة من كل ورقة لدى الجهة المصدرة لها.", "Проверяющий Sila сверил каждый документ с его эмитентом.") : b("Verified by Sila's reviewer from these papers.", "وثّقها مراجع صلة من هذه الأوراق.", "Проверено проверяющим Sila по этим документам.");
  const used = st.shipments.filter((s) => s.importer === o.id && !isCancelled(s)).length;
  return {
    title: broker ? b("Office papers", "أوراق المكتب", "Документы офиса") : b("Company papers", "أوراق الشركة", "Документы компании"),
    sub: titles ? (why === "ebl" ? b("Sila verifies your company from them: an eBL passes only between verified companies.", "توثّق صلة شركتكم منها: لا ينتقل سند الشحن الإلكتروني إلا بين شركات موثّقة.", "По ним Sila проверяет вашу компанию: электронный коносамент передается только между проверенными компаниями.")
      : b("Kept on your account, given when a file needs them.", "تُحفظ في حسابكم، وتُقدَّم حين يحتاجها ملف.", "Хранятся в вашей учетной записи и представляются, когда они нужны досье.")) : broker ? b("Given when you registered. Sila checks them to verify your office, and tells you before anything expires.", "قُدّمت عند تسجيلكم. تتحقق منها صلة لتوثيق مكتبكم، وتنبّهكم قبل انتهاء أي منها.", "Представлены при регистрации. Sila проверяет по ним вашу организацию и предупреждает до истечения сроков.")
      : b("Given when you registered. Every shipment, your broker and customs use them from here. You're told before anything expires.", "قُدّمت عند تسجيلكم. تستخدمها كل شحنة ومخلّصكم والجمارك من هنا، وتُنبَّهون قبل انتهاء أي منها.", "Представлены при регистрации. Их используют отсюда каждая поставка, ваш таможенный представитель и таможня. Вы получите предупреждение до истечения сроков."),
    papers: papers.map((p) => {
      const left = p.validUntil ? new Date(p.validUntil).getTime() - now : Infinity, soon = left < PERIODS.paperExpiryWarnDays * DAY;
      // a paper registered by its number only, waiting for the paper itself
      const fileless = !st.docs[p.doc]?.file;
      return {
        data: { doc: p.doc, type: p.type, fileless, tone: (left < 0 ? "bad" : soon ? "warn" : "ok") as "bad" | "warn" | "ok", soon: !!p.validUntil && soon, until: p.validUntil },
        name: DOC[p.type].name, issuer: p.issuedBy.en ? p.issuedBy : undefined,
        upload: fileless ? b("Upload the paper itself so Sila can verify it.", "ارفعوا الورقة نفسها لتتحقق منها صلة.", "Загрузите сам документ, чтобы Sila могла его проверить.") : undefined,
        status: fileless ? undefined : !p.validUntil ? b("No expiry", "دون انتهاء", "Бессрочно") : left < 0 ? b("Expired", "منتهية", "Истек") : renderBi(msg("papersPage.papersPage.1", { validUntil: { date: p.validUntil } })),
      };
    }),
    missing: missing.map((t: DocType) => ({ data: { type: t, basis: PAPER_BASIS[t] }, name: DOC[t].name })),
    empty: b("No company papers", "لا أوراق للشركة", "Нет документов компании"),
    verified: verified || registersPapers(o) || !!why ? { ok: verified, title: verified ? b("Verified by Sila", "موثّقة لدى صلة", "Проверено Sila") : verifyingWords(st, o).title, line: how } : undefined,
    brokers: st.mandates.filter((m) => m.importer === o.id && m.state === "active").map((m) => ({ data: { org: m.broker }, since: sinceWords(m.from) })),
    used: ws === "trade" && used > 0 ? shipmentsUseWords(used) : undefined,
  };
}
export type PapersPage = ReturnType<typeof papersPage>;
