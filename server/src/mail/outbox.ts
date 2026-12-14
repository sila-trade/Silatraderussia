import { createHash } from "node:crypto";
import type { Pool, PoolClient } from "pg";
import nodemailer from "nodemailer";
import type { Doc, Mail, Org, Person, Shipment } from "@core/types";
import { worksWithoutAccount } from "@core/policy";
import { reservedEmail } from "@core/banks";
import { mailLang } from "@core/countries";
import { LEADS, mailKind } from "@core/mail";
import type { Bi } from "../../../web/src/lib/i18n";
import { ruOf, ruN } from "../../../web/src/lib/i18n";
import type { Config } from "../config";
import { gmailLink, gmailSender, type Out as GmailOut } from "./gmail";
import { Later, laterUntil, MaybeSent, sendOnce } from "./once";
import { fileFacts, fileTopic, TEMPLATES, workflowMail, type Rendered, type Template } from "./templates";
import { openRow } from "../core/sealed";
import { noteMail, RECIPIENT_HOURLY } from "./burst";
import { rowDocId } from "@core/rows";

// The outbox: every e-mail is a row written in the same transaction as the change that caused it, then sent here,
// once: claimed before it goes and marked as soon as it went, each in its own step, so a stop, a restart or a lost
// answer never sends it a second time (once.ts); only one that surely didn't go is tried again. `log` writes the e-mail to the outbox row and the log only (no provider yet); `smtp` sends it through
// an SMTP account; `brevo` through Brevo's HTTPS API and `gmail` through a Gmail account's, for hosts that block
// outbound SMTP.

export type Log = { info: (o: object, m?: string) => void; warn: (o: object, m?: string) => void; error: (o: object, m?: string) => void };

/** Queue an account e-mail (confirmation, reset, invitation, notices about the account). */
export async function queueMail(q: { query: PoolClient["query"] } | Pool, to: string, template: Template, data: Record<string, unknown>, lang: "en" | "ru" = "en") {
  await q.query("insert into outbox (kind, ref, payload) values ('account', $1, $2)", [to, { to, template, data, lang }]);
}

type Row = { id: number; kind: string; ref: string | null; payload: Record<string, unknown>; attempts: number };

/** `thread`: the conversation it belongs to (a shipment's, to one person): sent as the message it replies to and
 * references, as the e-mail of every other step of that shipment to that person is, so their mail program keeps them
 * together under the one subject (fileTopic). */
type Out = GmailOut;
type Send = (m: Out) => Promise<void>;
/** The headers that put a message in its conversation. */
export const threadHeaders = (thread?: string) => (thread ? { "In-Reply-To": thread, References: thread } : undefined);

/** "Sila <team@example.org>" as a name and an address. */
export function addressOf(x: string): { name?: string; email: string } {
  const m = x.match(/^\s*"?([^"<]*?)"?\s*<([^>]+)>\s*$/);
  return m ? { ...(m[1].trim() ? { name: m[1].trim() } : {}), email: m[2].trim() } : { email: x.trim() };
}

function transport(c: Config, q: Pool | PoolClient): Send | null {
  if (c.MAIL_TRANSPORT === "gmail") return gmailSender(q, c, addressOf(c.MAIL_FROM).name ?? "Sila");
  if (c.MAIL_TRANSPORT === "smtp" && c.SMTP_URL) {
    const smtp = nodemailer.createTransport(c.SMTP_URL);
    return async (m) => {
      // reaching the server and signing in first: a failure there sent nothing. The mail library reports a broken
      // connection the same way before the message and during it, so once past here only the server's refusal is sure
      await smtp.verify();
      try {
        const { thread, ...mail } = m;
        await smtp.sendMail({ from: c.MAIL_FROM, ...(c.MAIL_REPLY_TO ? { replyTo: c.MAIL_REPLY_TO } : {}), ...mail, ...(thread ? { inReplyTo: thread, references: [thread] } : {}) });
      } catch (e) {
        const err = e as Error & { responseCode?: number; code?: string };
        if (err.responseCode || ["EENVELOPE", "EMESSAGE", "EAUTH"].includes(err.code ?? "")) throw e;
        throw new MaybeSent(`No answer from the mail server (${err.code ?? err.message}): it may have gone, so it isn't sent again`);
      }
    };
  }
  if (c.MAIL_TRANSPORT === "brevo" && c.BREVO_API_KEY) {
    const sender = addressOf(c.MAIL_FROM), replyTo = c.MAIL_REPLY_TO ? addressOf(c.MAIL_REPLY_TO) : undefined;
    return async (m) => {
      const r = await sendOnce(`${c.BREVO_BASE.replace(/\/$/, "")}/v3/smtp/email`, {
        method: "POST", signal: AbortSignal.timeout(30_000),
        headers: { "api-key": c.BREVO_API_KEY!, "content-type": "application/json", accept: "application/json" },
        body: JSON.stringify({ sender, to: [{ email: m.to }], subject: m.subject, textContent: m.text, htmlContent: m.html, ...(replyTo ? { replyTo } : {}), ...(m.thread ? { headers: threadHeaders(m.thread) } : {}) }),
      });
      // a refusal (a bad key, a sender Brevo doesn't know) is kept on the row and tried again later, like any failure
      if (!r.ok) {
        const said = (await r.text()).slice(0, 300);
        // its sending limit: held until the time it names, no try spent
        if (r.status === 429) throw new Later(`Brevo answered 429: ${said}`, laterUntil(r, said));
        throw new Error(`Brevo answered ${r.status}: ${said}`);
      }
    };
  }
  return null;
}

async function renderRow(pool: Pool | PoolClient, c: Config, r: Row): Promise<{ to: string; mail: Rendered; thread?: string } | null> {
  if (r.kind === "account") {
    const p = r.payload as { to: string; template: Template; data: Record<string, unknown>; lang: "en" | "ru" };
    if (p.template === "heldHour") return heldHourMail(pool, c, p.to, p.data as { since: string; until: string; org?: string; person?: string });
    return { to: p.to, mail: (TEMPLATES[p.template] as (d: unknown, l: "en" | "ru") => Rendered)(p.data, p.lang) };
  }
  if (r.kind === "mail") {
    const { rows } = await pool.query<{ data: Mail }>("select data from mails where id = $1", [r.ref]);
    return renderMails(pool, c, rows.map((x) => openRow("mails", x.data)));
  }
  return null;
}

/**
 * The hour's-end e-mail to an address (burst.ts heldHour): how many of Sila's e-mails to it the hour's limit held, in the
 * language its e-mails are in (the person's, else the one chosen for the address, else its company's country's). None
 * when none is held any more (a company removed meanwhile).
 */
async function heldHourMail(pool: Pool | PoolClient, c: Config, to: string, d: { since: string; until: string; org?: string; person?: string }) {
  const { n } = (await pool.query<{ n: number }>(`select count(*)::int as n from outbox o join mails m on m.id = o.ref where o.kind = 'mail' and o.status = 'held'
    and o.payload->>'held' = 'recipient' and lower(trim(m.data->>'email')) = $1 and o.created_at >= $2 and o.created_at < $3`, [to, d.since, d.until])).rows[0];
  if (!n) return null;
  const person = d.person ? (await pool.query<{ lang: string | null }>("select u.lang from people p left join users u on u.id = p.user_id where p.id = $1", [d.person])).rows[0]?.lang : undefined;
  const chosen = person ?? (await pool.query<{ lang: string }>("select lang from mail_lang where email = $1", [to])).rows[0]?.lang;
  const country = d.org ? (await pool.query<{ data: Org }>("select data from orgs where id = $1", [d.org])).rows[0]?.data.country : undefined;
  return { to, mail: TEMPLATES.heldHour({ n, max: RECIPIENT_HOURLY, url: `${c.PUBLIC_URL}/` }, mailLang(country, chosen)) };
}

/**
 * One e-mail from a file's e-mails to one address (`ms`, newest first): itself when it is one; several that waited
 * together (burst.ts) as one listing each, under the newest's link, with the button of the one that asks most.
 */
/**
 * The conversation of a shipment's e-mails to one address: one made-up message every e-mail about it replies to (never
 * itself sent: mail programs keep a conversation by the message its e-mails reference, as they do for a code review's
 * notices), named on Sila's own address.
 */
export function threadOf(c: Pick<Config, "PUBLIC_URL">, shipment: string, email: string) {
  let host = "sila.invalid";
  try { host = new URL(c.PUBLIC_URL).hostname || host; } catch { /* the default */ }
  return `<shipment.${shipment}.${createHash("sha256").update(email.trim().toLowerCase()).digest("hex").slice(0, 16)}@${host}>`;
}
/** (an invitation is a first word to a company new to Sila, read on its own: not a step in a conversation) */
const ON_ITS_OWN = new Set(["invite_broker", "invite_client", "digest"]);

async function renderMails(pool: Pool | PoolClient, c: Config, ms: Mail[]): Promise<{ to: string; mail: Rendered; thread?: string } | null> {
  {
    const m = ms[0];
    if (!m || !m.email) return null;
    const org = (await pool.query<{ data: Org }>("select data from orgs where id = $1", [m.to])).rows[0]?.data;
    // the person it is for, and the language they use Sila in; a party without an account by its company
    const person = m.person ? (await pool.query<{ data: Person; lang: string | null }>("select p.data, u.lang from people p left join users u on u.id = p.user_id where p.id = $1", [m.person])).rows[0] : undefined;
    const ship = m.shipment ? (await pool.query<{ data: Shipment }>("select data from shipments where id = $1", [m.shipment])).rows[0]?.data : undefined;
    // (the language its person chose, else the one chosen for the address from a link's top line, else its country's)
    const chosen = person?.lang ?? (await pool.query<{ lang: string }>("select lang from mail_lang where email = $1", [m.email.trim().toLowerCase()])).rows[0]?.lang;
    const lang = mailLang(org?.country, chosen);
    const url = m.token ? `${c.PUBLIC_URL}/request/?t=${encodeURIComponent(m.token)}` : `${c.PUBLIC_URL}${m.href ?? "/"}`;
    // (a contact who gave the company's name as their own is greeted as the company, by its own name on Sila)
    const asOrg = !!person && !!org && [org.name.en, org.short.en].some((n) => n.trim().toLowerCase() === person.data.name.en.trim().toLowerCase());
    // (a brokerage invited by its e-mail alone goes by it until it registers: greeted without a name)
    const to = person && !person.data.unnamed && !asOrg ? person.data.name : org && org.name.en !== org.email ? org.short : { en: "there", ru: "" };
    // (a supplier of several reads its own goods, as on its screen: its invoices' lines once sent)
    const own = ship?.suppliers?.length ? ship.checklist.filter((i) => i.type === "INV" && i.owner === m.to && rowDocId(i)).map((i) => rowDocId(i)!) : [];
    const docs = own.length ? Object.fromEntries((await pool.query<{ id: string; data: Doc }>("select id, data from docs where id = any($1)", [own])).rows.map((r) => [r.id, r.data])) : {};
    const file = ship ? fileFacts(docs, ship, m.to) : undefined;
    // the shipment's conversation for this person: from the importer's supplier, to the supplier's buyer, else the importer's
    const threaded = !!ship && !ON_ITS_OWN.has(mailKind(m));
    const side = !ship ? "of" : m.to === ship.importer ? "from" : m.to === ship.exporter || ship.suppliers?.includes(m.to) ? "to" : "of";
    const other = !threaded ? undefined : (await pool.query<{ data: Org }>("select data from orgs where id = $1", [side === "from" ? ship!.exporter : ship!.importer])).rows[0]?.data;
    const topic = threaded ? fileTopic(ship!.id, side, other?.short) : undefined;
    const thread = threaded ? threadOf(c, ship!.id, m.email) : undefined;
    const account = !!m.token && !worksWithoutAccount(org, ship);
    if (ms.length === 1) return { to: m.email, thread, mail: workflowMail({ kind: mailKind(m), subject: m.subject, body: m.body, lines: m.lines, url, to, link: !!m.token, file, topic, account }, lang) };
    return { to: m.email, thread, mail: workflowMail({ ...together(ms), url, to, link: !!m.token, file, topic, account }, lang) };
  }
}

/**
 * Several e-mails about one file as one, each on its line. The subject says what: documents submitted, or else the
 * newest event and how many more ("Declaration approved, and 6 more updates"), so the e-mail says where the file stands.
 */
export function together(ms: Mail[]): { kind: ReturnType<typeof mailKind>; subject: Bi; body?: Bi; lines: Bi[]; many: true } {
  const id = ms[0].shipment ?? "";
  const bare = (x: Bi): Bi => ({ en: x.en.replace(` · ${id}`, ""), ...(x.ru ? { ru: x.ru.replace(` · ${id}`, "") } : {}) });
  const oldest = [...ms].reverse();
  const kinds = ms.map(mailKind);
  const kind = LEADS.find((k) => kinds.includes(k)) ?? kinds[0];
  // the line each event said under its subject, once when they all said the same ("by Tawfiq & co")
  const said = (x: Mail) => !!x.body?.en.trim() && x.body.en !== x.subject.en && !x.body.en.startsWith(id);
  const shared = ms.every((x) => said(x) && x.body!.en === ms[0].body!.en) ? ms[0].body : undefined;
  const lines = oldest.map((x) => (shared || !said(x) ? bare(x.subject) : { en: `${bare(x.subject).en} · ${x.body!.en}`, ru: `${ruOf(bare(x.subject))} · ${ruOf(x.body!)}` }));
  const n = ms.length, head = bare(ms[0].subject), more = n - 1;
  const subject = ms.every((x) => / submitted$/.test(bare(x.subject).en))
    ? { en: `${n} documents submitted · ${id}`, ru: `${n} ${ruN(n, ["документ представлен", "документа представлено", "документов представлено"])} · ${id}` }
    : { en: `${head.en}, and ${more} more ${more === 1 ? "update" : "updates"} · ${id}`, ru: `${ruOf(head)} и еще ${more} ${ruN(more, ["обновление", "обновления", "обновлений"])} · ${id}` };
  return { kind, subject, ...(shared ? { body: shared } : {}), lines, many: true };
}

/** Domains reserved for examples and tests (RFC 2606, RFC 6761): no mailbox there can receive mail. */
export const reserved = reservedEmail;

/**
 * Whether an e-mail to this address is kept in Sila, never sent: an address no mailbox can have, or, in a sandbox,
 * anyone but its testers (SANDBOX_MAIL_TO: addresses, or @domains). A sandbox's parties are made up, and their domains
 * may be real companies' or bodies': none of them is written to, and no one outside the testers is invited, so the
 * sandbox holds test data only by its own rule (audit 14.12, SR-01).
 */
export function heldBack(c: Pick<Config, "SANDBOX" | "SANDBOX_MAIL_TO">, to: string, sending = true): boolean {
  if (sending && reserved(to)) return true;
  if (c.SANDBOX !== "on") return false;
  const addr = to.trim().toLowerCase();
  const testers = (c.SANDBOX_MAIL_TO ?? "").split(",").map((x) => x.trim().toLowerCase()).filter(Boolean);
  return !testers.some((t) => (t.startsWith("@") ? addr.endsWith(t) : addr === t));
}

/**
 * How long an e-mail may wait to go out. One that couldn't leave in time (no account connected, the provider down) is
 * never sent later: news that late misleads, about a request since changed or a step since done, and nobody asked for
 * it then. It is kept as expired, for the sandbox's mail view; the sender asks again from the file (Remind). One that
 * carries a party's link to its file never expires: it is the party's only way in, and goes once the mail is back
 * (QA DR-13); the monitor shows the rest (ops/status.ts).
 */
export const FRESH_FOR = "2 hours";

/** How long a claimed e-mail may take to go: one still claimed after it, Sila stopped while sending it. */
const LEASE = "10 minutes";

/**
 * Send what is due, one e-mail at a time, until `max` or `stop()`. Returns how many went out. Each is claimed
 * (`sending`) and committed before it goes, and marked as soon as it went: one Sila stopped in the middle of is never
 * sent again (`unsure`), nor is one the provider may have taken without answering (MaybeSent). A refusal, or one that
 * never reached the provider, waits and is tried again, eight times at most; the provider's sending limit (Later) holds
 * them all until the time it names, spending no try.
 */
export async function drainOutbox(pool: Pool, c: Config, log: Log, max = 20, stop: () => boolean = () => false): Promise<number> {
  const expired = await pool.query<{ ref: string; kind: string }>(`update outbox set status = 'expired', payload = case when kind = 'account' and not $1 then payload - 'data' else payload end where status = 'pending' and kind in ('account', 'mail') and created_at < now() - interval '${FRESH_FOR}'
      and not (kind = 'mail' and exists (select 1 from mails m where m.id = outbox.ref and (m.data ? 'token' or m.data ? 'tokenSealed'))) returning ref, kind`, [c.TEST_ROUTES]);
  // (what didn't go is told to whoever sent it: the request says so, A5-06)
  for (const x of expired.rows) if (x.kind === "mail") await noteMail(pool, x.ref, "expired");
  await pool.query("update outbox set status = 'unsure', last_error = 'Sila stopped while sending it: it may have gone, so it isn''t sent again' where status = 'sending' and kind in ('account', 'mail') and next_at < now()");
  // Gmail without an account connected yet: the e-mail waits, untouched, rather than spending its tries
  if (c.MAIL_TRANSPORT === "gmail" && !(await gmailLink(pool))) return 0;
  const send = transport(c, pool);
  // once an e-mail is out, its links (one-time tokens) aren't kept with it, but where the test routes read them back;
  // never for the mail view, where a colleague could take someone else's invitation (audit 14.12, SR-02)
  const keepLinks = c.TEST_ROUTES;
  const kept = (text: string) => (keepLinks ? text : text.replace(/https?:\/\/\S+/g, "[link]"));
  const done = async (r: Row, status: "sent" | "skipped", rendered: Record<string, unknown> | null) => {
    const drop = !keepLinks && r.kind === "account" ? " - 'data'" : "";
    await pool.query(`update outbox set status = $2, sent_at = now()${status === "sent" ? ", attempts = attempts + 1" : ""}, payload = (payload${drop}) || $3 where id = $1`, [r.id, status, rendered ?? {}]);
    if (status === "sent" && r.kind === "mail" && r.ref) await noteMail(pool, r.ref, "sent");
    // a client's invitation to register carries its token in the e-mail's link: not kept once it is out
    // (and a screen that holds the e-mail is sent it again: projection.ts, recent)
    if (!keepLinks && r.kind === "mail" && r.ref) await pool.query("update mails set data = jsonb_set(data, '{href}', '\"/register/\"'), version = version + 1, updated_at = now() where id = $1 and data->>'href' like '/register/?invite=%'", [r.ref]);
  };
  let sent = 0;
  for (let n = 0; n < max && !stop(); n++) {
    const claim = await claimNext(pool);
    if (!claim) break;
    const out = { gone: false };
    try {
      if (await deliver(pool, c, send, claim, kept, done, log, out)) sent++;
    } catch (e) {
      // the provider's sending limit: nothing went. This one and every e-mail waiting hold until the time it names, and
      // the wait spends none of their tries (each would only meet the same limit)
      if (e instanceof Later && !out.gone) {
        await pool.query("update outbox set status = 'pending', last_error = $2, next_at = $3 where id = any($1) and status = 'sending'", [claim.map((g) => g.id), e.message.slice(0, 500), e.until]).catch(() => {});
        await pool.query("update outbox set next_at = $1 where status = 'pending' and kind in ('account', 'mail') and next_at < $1", [e.until]).catch(() => {});
        log.warn({ outbox: claim[0].id, until: e.until.toISOString() }, "e-mail held: the provider's sending limit");
        break;
      }
      // gone, or perhaps gone: never again; refused or never sent: again later
      const why = e instanceof MaybeSent ? "unsure" : undefined;
      for (const g of claim) {
        const attempts = g.attempts + 1;
        await pool.query("update outbox set attempts = $2, last_error = $3, status = $4, next_at = now() + ($5 || ' seconds')::interval where id = $1 and status = 'sending'",
          [g.id, attempts, String((e as Error).message).slice(0, 500), out.gone ? "sent" : why ?? (attempts >= 8 ? "failed" : "pending"), String(Math.min(3600, 2 ** attempts * 15))])
          // the database itself failing: the claim stays, and runs out as unsure
          .catch(() => {});
        if (attempts >= 8 && !out.gone && !why && g.kind === "mail" && g.ref) await noteMail(pool, g.ref, "failed").catch(() => {});
      }
      log.warn({ outbox: claim[0].id, err: (e as Error).message }, out.gone ? "e-mail sent; recording it failed" : "e-mail failed");
    }
  }
  return sent;
}

/**
 * The next e-mail due, claimed in its own committed step before anything goes: with a file's others to the same
 * company at the same address that waited with it (burst.ts), all of them, to go as one.
 */
async function claimNext(pool: Pool): Promise<Row[] | null> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    // an account's e-mail first (a confirmation, a signing code, a reset: someone is waiting for it), then the files' in order
    const first = (await client.query<Row>("select id, kind, ref, payload, attempts from outbox where status = 'pending' and kind in ('account', 'mail') and next_at <= now() order by (kind <> 'account'), id limit 1 for update skip locked")).rows[0];
    let rows = first ? [first] : [];
    const batch = first?.kind === "mail" && typeof first.payload.batch === "string" ? first.payload.batch : undefined;
    if (batch) {
      rows = (await client.query<Row>("select id, kind, ref, payload, attempts from outbox where status = 'pending' and kind = 'mail' and payload->>'batch' = $1 order by id for update skip locked", [batch])).rows;
      if (!rows.some((x) => x.id === first!.id)) rows.unshift(first!);
    }
    if (rows.length) await client.query(`update outbox set status = 'sending', next_at = now() + interval '${LEASE}' where id = any($1)`, [rows.map((x) => x.id)]);
    await client.query("COMMIT");
    return rows.length ? rows : null;
  } catch (e) {
    await client.query("ROLLBACK").catch(() => {});
    throw e;
  } finally {
    client.release();
  }
}

type Done = (r: Row, status: "sent" | "skipped", rendered: Record<string, unknown> | null) => Promise<void>;

/** One claimed e-mail (or a file's that waited together) out; `out.gone` once the provider took it. Whether it went. */
async function deliver(pool: Pool, c: Config, send: Send | null, rows: Row[], kept: (t: string) => string, done: Done, log: Log, out: { gone: boolean }): Promise<boolean> {
  const r = rows[0];
  if (r.kind === "mail" && typeof r.payload.batch === "string") return sendGroup(pool, c, send, rows, kept, done, log, out);
  const o = await renderRow(pool, c, r);
  if (!o) { await done(r, "skipped", null); return false; }
  const rendered = { rendered: { to: o.to, subject: o.mail.subject, text: kept(o.mail.text), ...(o.mail.news ? { news: o.mail.news } : {}), ...(o.thread ? { thread: o.thread } : {}) } };
  // an address no mailbox can have (example.com, .example, .test), or a sandbox's party: kept, for the mail view, never sent
  if (heldBack(c, o.to, !!send)) { await done(r, "skipped", rendered); return false; }
  // one recipient, exactly the address on record: never a list a mail library could read as several
  if (!/^[^\s@,;<>"()]+@[^\s@,;<>"()]+\.[^\s@,;<>"()]+$/.test(o.to.trim())) { await done(r, "skipped", rendered); return false; }
  if (send) await send({ to: o.to, subject: o.mail.subject, text: o.mail.text, html: o.mail.html, thread: o.thread });
  else log.info({ to: o.to, subject: o.mail.subject }, "e-mail (log transport: not sent)");
  out.gone = true;
  await done(r, "sent", rendered);
  return true;
}

/**
 * A file's e-mails to one address sent as one. Those whose notice the person has read in Sila meanwhile are left out
 * (they saw it); the rest go in one e-mail, kept on the newest's row, the others marked as sent in it. Whether it went.
 */
async function sendGroup(q: Pool, c: Config, send: Send | null, group: Row[], kept: (t: string) => string, done: Done, log: Log, out: { gone: boolean }): Promise<boolean> {
  const { rows } = await q.query<{ id: string; data: Mail }>("select id, data from mails where id = any($1)", [group.map((g) => g.ref)]);
  const mail = new Map(rows.map((x) => [x.id, openRow("mails", x.data)]));
  const notices = [...mail.values()].map((m) => m.notice).filter((x): x is string => !!x);
  const seen = new Set((await q.query<{ id: string }>("select id from notices where id = any($1) and (data->>'read')::boolean", [notices])).rows.map((x) => x.id));
  const live = group.filter((g) => { const m = mail.get(g.ref ?? ""); return !!m?.email && !(m.notice && seen.has(m.notice)); });
  const leave = async (g: Row, extra: Record<string, unknown>) => q.query("update outbox set status = $2, sent_at = now(), payload = payload || $3 where id = $1", [g.id, extra.into ? "sent" : "skipped", extra]);
  for (const g of group) if (!live.includes(g)) await leave(g, mail.get(g.ref ?? "")?.email ? { seen: true } : {});
  if (!live.length) return false;
  const lead = live[live.length - 1];
  const o = await renderMails(q, c, [...live].reverse().map((g) => mail.get(g.ref!)!));
  if (!o) { for (const g of live) await done(g, "skipped", null); return false; }
  const rendered = { rendered: { to: o.to, subject: o.mail.subject, text: kept(o.mail.text), ...(o.mail.news ? { news: o.mail.news } : {}), ...(o.thread ? { thread: o.thread } : {}) }, ...(live.length > 1 ? { together: live.length } : {}) };
  const others = live.filter((g) => g !== lead);
  // an address no mailbox can have, a sandbox's party, or not exactly one address: kept for the mail view, never sent
  if (heldBack(c, o.to, !!send) || !/^[^\s@,;<>"()]+@[^\s@,;<>"()]+\.[^\s@,;<>"()]+$/.test(o.to.trim())) {
    await done(lead, "skipped", rendered);
    for (const g of others) await q.query("update outbox set status = 'skipped', sent_at = now(), payload = payload || $2 where id = $1", [g.id, { into: lead.id }]);
    return false;
  }
  if (send) await send({ to: o.to, subject: o.mail.subject, text: o.mail.text, html: o.mail.html, thread: o.thread });
  else log.info({ to: o.to, subject: o.mail.subject }, "e-mail (log transport: not sent)");
  out.gone = true;
  await done(lead, "sent", rendered);
  for (const g of others) await leave(g, { into: lead.id });
  return true;
}

/**
 * What isn't kept: one-time links used or expired more than a day ago, and e-mails older than the twelve months the
 * privacy notice keeps them (isms/privacy.md).
 */
export async function sweepMail(pool: Pool) {
  await pool.query("delete from auth_tokens where (used_at is not null and used_at < now() - interval '1 day') or expires_at < now() - interval '1 day'");
  await pool.query("delete from outbox where kind in ('account', 'mail') and coalesce(sent_at, created_at) < now() - interval '12 months'");
}
