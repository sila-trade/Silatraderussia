import { countOf, msg, renderBi, fragment, edged } from "./msg";
import { type Bi, arN, ruOf } from "../i18n";


// What the admin's platform health page says (components/sila/platform.tsx): how Sila's e-mail goes out and what each
// e-mail did, and where the public chain stands, as functions of what the server reports (the owner, 5 November: every
// sentence a screen shows from data is a function in the core, the screens lay it out).

const b = (en: string, ar: string, ru?: string): Bi => ({ en, ar, ru });

/** How the server sends e-mail, as /api/admin/mail reports it. */
export type MailStatus = { transport: string; gmail?: { ready: boolean; account: { email: string; at: string } | null }; replyTo: string | null; counts: Record<string, number>; lastError: string | null };
/** One e-mail of the outbox, as /api/admin/mail/recent reports it. */
export type SentMail = { id: number; status: string; at: string; sent: string | null; to: string | null; subject: string | null; error: string | null; held?: string; seen?: true; into?: number; together?: number; example?: true; text?: string };
/** The public chain, as /api/admin/chain reports it (docs/adr/0022). */
export type ChainStatus = {
  recording: boolean; connected: boolean; network: { id: string; name: string; chainId: number; currency: string } | null; explorer: string | null;
  relayer: { address: string; balance: string } | null; acts: Record<"delivery" | "title", Record<string, number>>; tokens: number; companies: number;
  keys: { approved: number; disabled: number };
};

/** E-mails still to go: waiting, being sent, or failed and tried again. */
export const mailWaiting = (m: MailStatus) => (m.counts.pending ?? 0) + (m.counts.sending ?? 0) + (m.counts.failed ?? 0);

/** How the e-mail goes out: only to the log, from the connected account, or through the transport set. */
export function mailSendsWords(m: MailStatus): Bi {
  const account = m.gmail?.account;
  if (m.transport === "log") return b("Not sent: written to the log only.", "لا يُرسل: يُكتب في السجل فقط.", "Не отправлено: только записано в журнал.");
  if (account) return renderBi(msg("platform.mailSendsWords.1", { email: { code: `${account.email}` }, replyTo: { code: m.replyTo ? `${m.replyTo}` : "" } }));
  return m.transport === "gmail" ? b("No Gmail account connected yet.", "لم يُربط حساب Gmail بعد.", "Учетная запись Gmail еще не подключена.") : renderBi(msg("platform.mailSendsWords.2", { transport: { code: `${m.transport}` } }));
}
/** What went and what waits; and those the provider took without an answer, not sent again so nobody gets them twice. */
export function mailCountsWords(m: MailStatus): Bi {
  const sent = m.counts.sent ?? 0, waiting = mailWaiting(m), unsure = m.counts.unsure ?? 0;
  const more = unsure > 0 ? edged(fragment(msg("platform.mailCountsWords.2", { unsure: { code: `${unsure}` } })), " ", "") : b("", "");
  return fragment(msg("platform.mailCountsWords.1", { sent: { code: `${sent}` }, waiting: { code: `${waiting}` }, more: { text: more } }));
}
/** When the sending account was connected. */
export const mailConnectedOnWords = (at: string): Bi => fragment(msg("platform.mailConnectedOnWords.1", { at: { date: at } }));
/** Back from Google's page with the account connected: Sila sends from it now, the waiting ones first. */
export const mailConnectedWords = (m: MailStatus): Bi => {
  const email = m.gmail?.account?.email ?? "", waiting = mailWaiting(m);
  return renderBi(msg("platform.mailConnectedWords.1", { email: { code: `${email}` }, waiting: { code: `${waiting}` } }));
};

/** What became of one e-mail: sent (alone or with others), waiting, held and why, not sent and why, failed. */
export function mailStatusWords(m: SentMail): Bi {
  if (m.status === "sent") return m.into ? renderBi(msg("platform.mailStatusWords.1", { into: { code: `${m.into}` } }))
    : m.together ? b(`Sent, ${m.together} updates in one`, `أُرسلت، ${arN(m.together, ["تحديث واحد", "تحديثان", "تحديثات", "تحديثاً"])} في رسالة واحدة`, `Отправлено, обновлений в одном письме: ${m.together}`) : b("Sent", "أُرسلت", "Отправлено");
  if (m.status === "pending" || m.status === "sending") return b("Waiting to go", "بانتظار الإرسال", "Ожидает отправки");
  if (m.status === "held") return m.held === "sender" ? b("Held: the sender's limit for the hour", "محجوزة: حدّ المرسل في الساعة", "Задержано: лимит отправителя на час")
    : m.held === "same" ? b("Held: the same e-mail to this address minutes before", "محجوزة: الرسالة نفسها إلى هذا العنوان قبل دقائق", "Задержано: то же письмо на этот адрес несколько минут назад")
    : b("Held: this address's limit for the hour", "محجوزة: حدّ هذا العنوان في الساعة", "Задержано: лимит этого адреса на час");
  if (m.status === "skipped") return m.example ? b("Not sent: an example address", "لم تُرسل: عنوان للأمثلة", "Не отправлено: адрес-пример")
    : m.seen ? b("Not sent: read in Sila first", "لم تُرسل: قُرئت في صلة قبلها", "Не отправлено: сначала прочитано в Sila")
    : m.into ? renderBi(msg("platform.mailStatusWords.2", { into: { code: `${m.into}` } })) : b("Not sent: not one valid address", "لم تُرسل: ليس عنواناً واحداً صحيحاً", "Не отправлено: нет ни одного действительного адреса");
  if (m.status === "failed") return renderBi(msg("platform.mailStatusWords.3", { error: { code: `${m.error ?? ""}` } }));
  if (m.status === "unsure") return b("Not confirmed by the provider, not sent again", "لم يؤكّدها المزوّد، ولا تُرسل مجدداً", "Не подтверждено провайдером, повторно не отправлялось");
  if (m.status === "expired") return b("Not sent: waited more than two hours", "لم تُرسل: انتظرت أكثر من ساعتين", "Не отправлено: ожидание дольше двух часов");
  return b(m.status, m.status);
}
/** An e-mail whose text isn't kept once it went out (outside a sandbox). */
export const mailTextGoneWords = (id: number): Bi => fragment(msg("platform.mailTextGoneWords.1", { id: { code: `${id}` } }));

/** The chain's acts by kind and state: recorded (every state), on chain, refused by the contract. */
export function chainSums(c: ChainStatus) {
  const sum = (k: "delivery" | "title", ...states: string[]) => states.reduce((n, s) => n + (c.acts[k]?.[s] ?? 0), 0);
  const ALL = ["pending", "sent", "done", "failed"];
  const deliveries = sum("delivery", ...ALL), titles = sum("title", ...ALL);
  const done = sum("delivery", "done") + sum("title", "done"), failed = sum("delivery", "failed") + sum("title", "failed");
  return { deliveries, titles, recorded: deliveries + titles, done, failed, waiting: deliveries + titles - done - failed };
}
/** Where the chain stands: connected to a network, recording without publishing, or off. */
export function chainStateWords(c: ChainStatus): Bi {
  const net = c.network?.name;
  if (c.connected) return b(`Connected: ${net ?? "no network named"}${c.network ? ` (chain ${c.network.chainId})` : ""}.`, `متصلة: ${net ?? "لم تُحدَّد شبكة"}${c.network ? ` (السلسلة ${c.network.chainId})` : ""}.`, `Подключено: ${net ?? "сеть не указана"}${c.network ? ` (цепочка ${c.network.chainId})` : ""}.`);
  return c.recording ? b(`Recorded, not published: no chain connected yet (${net ?? "no network named"}).`, `مسجّلة دون نشر: لا سلسلة متصلة بعد (${net ?? "لم تُحدَّد شبكة"}).`, `Записано, не опубликовано: блокчейн еще не подключен (${net ?? "сеть не указана"}).`)
    : b("Off: no key seed set.", "متوقفة: لم يُضبط مصدر المفاتيح.", "Выключено: не задан начальный ключ.");
}
/** What the chain recorded, and once connected, what is on it and what waits. */
export function chainCountsWords(c: ChainStatus): Bi {
  const n = chainSums(c);
  const more = c.connected ? edged(fragment(msg("platform.chainCountsWords.2", { done: { code: `${n.done}` }, waiting: { code: `${n.waiting}` } })), " ", "") : b("", "");
  return fragment(msg("platform.chainCountsWords.1", { deliveries: { code: `${n.deliveries}` }, titles: { code: `${n.titles}` }, more: { text: more } }));
}
/** The chain's tokens, the companies on it and their keys. */
export const chainKeysWords = (c: ChainStatus): Bi => b(`${c.tokens} tokens · ${c.companies} companies · ${c.keys.approved} keys approved, ${c.keys.disabled} disabled`,
  `${arN(c.tokens, ["رمز واحد", "رمزان", "رموز", "رمزاً"])} · ${arN(c.companies, ["شركة واحدة", "شركتان", "شركات", "شركة"])} · المفاتيح المعتمدة ${c.keys.approved}، والمعطّلة ${c.keys.disabled}`, `токены: ${c.tokens} · компании: ${c.companies} · ключи: одобрено ${c.keys.approved}, отключено ${c.keys.disabled}`);
/** Acts the chain's contract refused. */
export const chainRefusedWords = (n: number): Bi => fragment(msg("platform.chainRefusedWords.1", { n: { code: `${n}` } }));

/** The government sources the regulation watcher read on time, folded to one line. */
export const sourcesOnTimeWords = (n: number): Bi => b(`${countOf("govSource", n).en} read on time`, `مصادر حكومية قُرئت في موعدها: ${n}`, `Прочитано вовремя: ${ruOf(countOf("govSource", n))}`);
