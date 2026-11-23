import { ruOf } from "../i18n";
import type { Bi } from "../i18n";
import { fmtDate } from "../format";
import { clientsOf, stillNeededDocsWords, youOweWords } from "./broker-words";
import { DOC, HS_NAME } from "./catalog";
import { filesWords, openFilesWords } from "./count-words";
import { DAY, isOpen, owedNow, stage } from "./engine";
import type { Me } from "./me";
import { PERIODS } from "./periods";
import { lineName, lineOf, isTariffCode } from "./tariff";
import { rowDoc, rowDocId } from "./rows";

// A broker's client (broker/clients), as data: its appointment and where it stands, its open files and what they still
// need, its papers, its usual suppliers and the tariff codes its goods were declared under. The page lays it out, with
// the files, the conversation and the forms, and counts nothing.

const b = (en: string, ar: string, ru?: string): Bi => ({ en, ar, ru });

export function clientPage(me: Me, id: string, now: number, minute: number) {
  const st = me.st, c = clientsOf(me, minute).find((x) => x.id === id);
  if (!c) return undefined;
  const org = st.orgs[id], m = c.mandate;
  const hs = new Map<string, number>();
  for (const s of c.files) for (const i of s.checklist) if (i.type === "INV" && rowDocId(i)) for (const l of rowDoc(st, i)?.lines ?? []) if (isTariffCode(l.hs)) hs.set(l.hs, (hs.get(l.hs) ?? 0) + 1);
  const outstanding = c.open.reduce((n, s) => n + s.checklist.filter(isOpen).length, 0);
  const count = (k: ReturnType<typeof stage>) => c.open.filter((s) => stage(s) === k).length;
  const owe = owedNow(c.open, me.org.id, now).length;
  return {
    data: { c, org, mandate: m },
    appointed: m ? { tone: (m.state === "active" ? "ok" : m.state === "pending" ? "warn" : "neutral") as "ok" | "warn" | "neutral",
      label: m.state === "active" ? b("Appointed", "مفوَّض", "Назначен") : m.state === "pending" ? (org.member ? b("Waiting for the client's signature", "بانتظار توقيع العميل", "Ожидает подписи клиента") : b("Invited", "مدعوّ", "Приглашен")) : b("Appointment ended", "انتهى التفويض", "Назначение прекращено"),
      since: b(fmtDate(m.from, "en"), fmtDate(m.from, "ar"), fmtDate(m.from, "ru")) } : undefined,
    invite: m?.state === "pending" && !org.member ? b("Not registered yet. Send it its invitation link:", "لم يسجّل بعد. أرسلوا إليه رابط دعوته:", "Еще не зарегистрирован. Отправьте ему ссылку-приглашение:") : undefined,
    open: c.open.length === 0 ? b("No open files", "لا ملفات مفتوحة", "Открытых досье нет") : openFilesWords(c.open.length),
    needed: outstanding > 0 ? stillNeededDocsWords(outstanding) : undefined,
    // where its open files stand: those to fix, what the broker owes now, those ready, collecting and declared
    summary: ([[count("problems"), b("to fix", "للتصحيح", "к исправлению"), "text-bad"], [owe, youOweWords(owe), "text-warn"], [count("ready"), b("ready to declare", "جاهز للبيان", "готово к декларированию"), "text-ok"],
      [count("collecting"), b("collecting", "قيد جمع المستندات", "сбор документов"), "text-fg"], [count("declared"), b("declared", "قُدّم البيان", "задекларировано"), "text-fg"]] as [number, Bi, string][])
      .filter(([n]) => n > 0).map(([n, label, tone]) => ({ data: { n, tone }, label })),
    papers: st.papers.filter((p) => p.org === id).map((p) => {
      const left = p.validUntil ? new Date(p.validUntil).getTime() - now : Infinity;
      return { data: { doc: p.doc, soon: left < PERIODS.paperExpiryWarnDays * DAY }, name: DOC[p.type].short,
        until: p.validUntil ? b(fmtDate(p.validUntil, "en"), fmtDate(p.validUntil, "ar"), fmtDate(p.validUntil, "ru")) : b("no expiry", "دون انتهاء", "бессрочно") };
    }),
    suppliers: [...new Set(c.files.map((s) => s.exporter))].filter((x) => !!st.orgs[x]),
    codes: [...hs].map(([code, n]) => ({ data: { code }, name: lineOf(code) ? lineName(lineOf(code)!) : HS_NAME[code.slice(0, 4)] ?? b("", ""), files: filesWords(n) })),
    unread: st.messages.filter((x) => x.from === id && x.to === me.org.id && !x.read).length,
  };
}
export type ClientPage = NonNullable<ReturnType<typeof clientPage>>;
