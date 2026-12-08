import { createHash } from "node:crypto";
import type { Q } from "../db/q";
import { AT_ONCE, type MailKind } from "@core/mail";
import { wakeFor } from "../ops/idle";
import { HttpError } from "../core/http-error";
import { msg, renderBi } from "@core/msg";

// E-mail without bursts. Sila e-mails what someone needs to know, and not in floods: the same e-mail to the same
// address goes once in half an hour, an address gets at most RECIPIENT_HOURLY of Sila's workflow e-mails an hour, and
// a company (or a request link) has Sila send at most SENDER_HOURLY for it an hour. Past any of these the e-mail is
// held, not sent: the work goes on, and what it was about is in Sila (the notice, the file, the conversation). An
// e-mail carrying a party's link to a file is that party's only way to it: a busy agent or forwarder, asked on many
// files in an hour, gets each (the sender's and the same e-mail's limits still hold).

export const SAME_MINUTES = 30, RECIPIENT_HOURLY = 30, SENDER_HOURLY = 300;
/** invitations to join a company, a day: fewer while Sila hasn't verified it */
export const INVITES_DAILY = { unverified: 20, verified: 100 };
/**
 * New addresses a party's link to a file may go to from one company, a day (QA SEC-23: one seat sent Sila's e-mail to 25
 * made-up parties in a second, any number a day)
 */
export const NEW_ADDRESSES_DAILY = 100;

/** Count `n` more against a fixed-window key, in the command's transaction; the count so far. */
export async function bump(q: Q, key: string, windowSeconds: number, n = 1): Promise<number> {
  const window = new Date(Math.floor(Date.now() / (windowSeconds * 1000)) * windowSeconds * 1000).toISOString();
  const { rows } = await q.query<{ count: number }>(
    "insert into rate_limits (key, \"window\", count) values ($1, $2, $3) on conflict (key, \"window\") do update set count = rate_limits.count + $3 returning count",
    [key, window, n]);
  return rows[0].count;
}

/**
 * E-mails about one file to one address go out as one: each waits until `quiet` minutes have passed since the last of
 * them, and at most `max` minutes after the first (a supplier sending six documents, a bank asking twice, makes one
 * e-mail). Set from the configuration when the server starts; 0 sends each at once.
 */
let batching = { quiet: 0, max: 15 };
export const batchMail = (b: { quiet: number; max: number }) => { batching = b; };
/**
 * The window an e-mail waits in: its address and file, and the company and person it is for. One address several
 * companies use (a test mailbox, a person at two) gets each company's e-mails apart, under its own name and link.
 */
export const batchOf = (to: string, shipment: string, org = "", person = "") => createHash("sha256").update(`${to}\n${shipment}\n${org}\n${person}`).digest("hex").slice(0, 32);

/**
 * What became of an e-mail, told where its sender looks (A5-06): the request its link belongs to says it didn't go
 * (held, expired, failed) until one goes. (A notice whose e-mail didn't go is left for the day's e-mail: core/slice.ts.)
 */
export async function noteMail(q: Q, mailId: string, status: "held" | "expired" | "failed" | "sent") {
  const link = "(m.data ? 'token' or m.data ? 'tokenSealed')";
  if (status === "sent") {
    await q.query(`update requests r set data = r.data - 'undelivered', version = r.version + 1, updated_at = now() from mails m
      where m.id = $1 and ${link} and r.shipment = m.data->>'shipment' and r.to_org = m.data->>'to' and r.state = 'open' and r.data ? 'undelivered'`, [mailId]);
    return;
  }
  await q.query(`update requests r set data = r.data || jsonb_build_object('undelivered', $2::text), version = r.version + 1, updated_at = now() from mails m
    where m.id = $1 and ${link} and r.shipment = m.data->>'shipment' and r.to_org = m.data->>'to' and r.state = 'open'`, [mailId, status]);
}

/**
 * The e-mail that tells an address, at the end of the hour, how many of Sila's e-mails the hour's limit held (A5-05,
 * В-36): queued once, at the hour's first held, to go when the hour (bump's window) ends; it counts them as it goes
 * (outbox.ts renderRow). `org`, `person`: whom the first held one was for, for its language.
 */
async function heldHour(q: Q, to: string, org?: string, person?: string) {
  const since = Math.floor(Date.now() / 3_600_000) * 3_600_000, until = since + 3_600_000;
  await q.query("insert into outbox (kind, ref, payload, next_at) values ('account', $1, $2, $3)",
    [to, { to, template: "heldHour", data: { since: new Date(since).toISOString(), until: new Date(until).toISOString(), ...(org ? { org } : {}), ...(person ? { person } : {}) } }, new Date(until)]);
  // a server that rests when idle stays up until it is out
  wakeFor(until - Date.now() + 60_000);
}

/**
 * Queue a command's workflow e-mails (rows of `mails`), holding those past the limits. `sender`: whose command it was
 * (`org:<id>` or `link:<request>`), or null for Sila's own rounds. Returns how many will go out.
 */
export async function queueWorkflowMails(q: Q, ids: string[], sender: string | null): Promise<number> {
  if (!ids.length) return 0;
  const { rows } = await q.query<{ id: string; email: string | null; subject: string | null; body: string | null; lines: string | null; shipment: string | null; kind: MailKind | null; org: string | null; person: string | null; link: boolean }>(
    "select id, data->>'email' as email, data->'subject'->>'en' as subject, data->'body'->>'en' as body, data->>'lines' as lines, data->>'shipment' as shipment, data->>'kind' as kind, data->>'to' as org, data->>'person' as person, (data ? 'token' or data ? 'tokenSealed') as link from mails where id = any($1)", [ids]);
  const byId = new Map(rows.map((r) => [r.id, r]));
  let out = 0;
  for (const id of ids) {
    const m = byId.get(id);
    const to = m?.email?.trim().toLowerCase();
    // about a file, and not one to send at once: it waits with the file's other e-mails to this address
    const batch = to && m?.shipment && batching.quiet > 0 && !(m.kind && AT_ONCE.has(m.kind)) ? batchOf(to, m.shipment, m.org ?? "", m.person ?? "") : undefined;
    const joins = batch ? ((await q.query<{ n: number }>("select count(*)::int as n from outbox where kind = 'mail' and status = 'pending' and payload->>'batch' = $1", [batch])).rows[0].n > 0) : false;
    // a party's link to an address the sender hasn't written to today counts against its day; past it, the command is
    // refused whole (the parties it named aren't kept)
    if (to && sender?.startsWith("org:") && m?.link && (await bump(q, `mailnew:${sender}:${createHash("sha256").update(to).digest("hex").slice(0, 32)}`, 86_400)) === 1
      && (await bump(q, `mailnew:${sender}`, 86_400)) > NEW_ADDRESSES_DAILY)
      throw new HttpError(429, "too_many_new_addresses", "today's e-mails to new addresses are used up; try again tomorrow", renderBi(msg("mail.newAddressesToday")));
    let held: "sender" | "same" | "recipient" | undefined;
    if (to) {
      // (the same e-mail: the same words, not only the same subject; one saying other news goes, A5-03)
      const same = createHash("sha256").update(`${to}\n${m?.subject ?? ""}\n${m?.body ?? ""}\n${m?.lines ?? ""}`).digest("hex").slice(0, 32);
      if (sender && (await bump(q, `mailout:${sender}`, 3600)) > SENDER_HOURLY) held = "sender";
      else if ((await bump(q, `mailsame:${same}`, SAME_MINUTES * 60)) > 1) held = "same";
      // an e-mail joining one already waiting adds no e-mail to the address's hour
      // (what asks the reader to act is never held back by the hour: customs' question, the declaration to approve)
      else if (!joins && !m?.link && !(m?.kind && AT_ONCE.has(m.kind))) {
        const n = await bump(q, `mailto:${to}`, 3600);
        if (n > RECIPIENT_HOURLY) held = "recipient";
        // the hour's first held: one e-mail at the hour's end says how many more there were (A5-05, В-36)
        if (n === RECIPIENT_HOURLY + 1) await heldHour(q, to, m?.org ?? undefined, m?.person ?? undefined);
      }
    }
    if (held) { await q.query("insert into outbox (kind, ref, payload, status) values ('mail', $1, $2, 'held')", [id, { mail: id, held }]); if (held !== "same") await noteMail(q, id, "held"); continue; }
    if (!batch) { await q.query("insert into outbox (kind, ref, payload) values ('mail', $1, $2)", [id, { mail: id }]); out++; continue; }
    await q.query("insert into outbox (kind, ref, payload) values ('mail', $1, $2)", [id, { mail: id, batch }]);
    // the window moves on with each e-mail, never past its limit from the first
    await q.query(`update outbox set next_at = least(now() + make_interval(secs => $2), (select min(created_at) from outbox where kind = 'mail' and status = 'pending' and payload->>'batch' = $1) + make_interval(secs => $3))
      where kind = 'mail' and status = 'pending' and payload->>'batch' = $1`, [batch, batching.quiet * 60, batching.max * 60]);
    // a server that rests when idle stays up until the window's e-mail is out
    wakeFor((batching.quiet + 1) * 60_000);
    if (!joins) out++;
  }
  return out;
}
