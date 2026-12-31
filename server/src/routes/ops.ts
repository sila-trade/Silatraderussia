import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { OPERATOR } from "@core/gov";
import { reservedEmail } from "@core/banks";
import type { Pool } from "pg";
import { NETWORKS, type Config } from "../config";
import { chainFrom, recordsFrom } from "../chain/chain";
import { clients } from "../ledger/anchor";
import { HttpError } from "../core/execute";
import { seatState, sendError, who } from "../http/caller";
import { canManageFinances } from "@core/policy";
import { opsStatus, type Jobs } from "../ops/status";
import { connectionsView, jobsNow, setSwitch } from "../ops/connections";
import { CONNECTIONS, switchable } from "../../../web/src/lib/sila/connections";
import { z } from "zod";
import { FINANCE_ID, vatIn, type Finance } from "../../../web/src/lib/sila/finance";
import { randomUUID } from "node:crypto";
import { ruOf } from "../../../web/src/lib/i18n";
import { approveGmail, connectGmail, consentUrl, gmailLink, gmailProposed, pendingConsent, spendConsent, stateOk } from "../mail/gmail";

// Is the background work keeping up? An uptime monitor asks `/api/health/jobs` (503 and the names of what is stuck);
// Sila's admin sees each check in detail at `/api/ops`, and how Sila's e-mail goes out at `/api/admin/mail`, where it
// connects the Gmail account Sila sends from (once, on Google's consent page).

export function opsRoutes(app: FastifyInstance, pool: Pool, config: Config, jobs: Jobs) {
  const route = (method: "GET" | "POST", url: string, handler: (req: FastifyRequest, reply: FastifyReply) => Promise<unknown>) =>
    app.route({ method, url, handler: async (req, reply) => { try { return await handler(req, reply); } catch (e) { return sendError(reply, e); } } });

  // the public probe answers from one look every 30 seconds, however often it is asked (and never wakes the database
  // more often than that); Sila's own view below looks each time
  let probed: { at: number; p: ReturnType<typeof opsStatus> } | null = null;
  const probe = () => {
    if (!probed || Date.now() - probed.at > 30_000) {
      const p = jobsNow(pool, config, jobs).then((j) => opsStatus(pool, config, j));
      probed = { at: Date.now(), p };
      p.catch(() => { if (probed?.p === p) probed = null; });
    }
    return probed.p;
  };
  route("GET", "/api/health/jobs", async (_req, reply) => {
    const s = await probe();
    reply.header("cache-control", "no-store");
    if (!s.ok) reply.code(503);
    return { ok: s.ok, stuck: s.checks.filter((c) => !c.ok).map((c) => c.name) };
  });

  const admin = async (req: FastifyRequest, write = false) => {
    const w = await who(pool, config, req, { link: false, write });
    if (w.viewer.kind !== "seat" || w.viewer.ws !== "admin") throw new HttpError(403, "forbidden");
    return w.viewer;
  };

  route("GET", "/api/ops", async (req) => {
    await admin(req);
    return opsStatus(pool, config, await jobsNow(pool, config, jobs));
  });

  // every source Sila's signals are fed by, where each stands, and the admin's switch on the ones Sila reads (QA RF-06)
  route("GET", "/api/admin/connections", async (req) => {
    await admin(req);
    const now = await jobsNow(pool, config, jobs);
    return { connections: await connectionsView(pool, config, (await opsStatus(pool, config, now)).checks, now) };
  });
  route("POST", "/api/admin/connections/:id", async (req) => {
    const w = await who(pool, config, req, { link: false, write: true });
    if (w.kind !== "seat" || w.viewer.kind !== "seat" || w.viewer.ws !== "admin") throw new HttpError(403, "forbidden");
    const c = CONNECTIONS.find((x) => x.id === (req.params as { id: string }).id);
    const b = z.object({ on: z.boolean() }).strict().safeParse(req.body);
    if (!c) throw new HttpError(404, "not_found");
    if (!b.success) throw new HttpError(422, "invalid", "body is { on }");
    if (!switchable(c) || !c.job) throw new HttpError(409, "not_switchable", "this source waits for access: it can't be switched on");
    await setSwitch(pool, c.job, b.data.on, w.person.id);
    const id = `AU-${randomUUID()}`, at = new Date().toISOString();
    const entry = { id, at, who: { en: `${w.person.name.en} (${w.org.short.en})`, ru: `${ruOf(w.person.name)} (${ruOf(w.org.short)})` },
      what: b.data.on ? { en: `Switched on: ${c.name.en}`, ru: `Включено: ${c.name.ru ?? c.name.en}` } : { en: `Switched off: ${c.name.en}`, ru: `Выключено: ${c.name.ru ?? c.name.en}` }, ws: "admin", org: w.org.id };
    await pool.query("insert into audit (id, at, org, ws, post, data) values ($1, $2, $3, 'admin', null, $4)", [id, at, w.org.id, entry]);
    const now = await jobsNow(pool, config, jobs);
    return { connections: await connectionsView(pool, config, (await opsStatus(pool, config, now)).checks, now) };
  });

  // Sila's fee (decision В-41): the invoices waiting for their payment, and the books' data from the journal: each top-up with
  // the day its advance invoice (счет-фактура) is due (five days after, as the decision records НК РФ ст. 168 п. 3), and
  // each month's fees by company, with the VAT in them. Payments are recorded by the command recordTopUp.
  route("GET", "/api/admin/billing", async (req) => {
    // the books, as «Финансы» shows them: Sila's administrator only, the same rule as the window (audit 14.12, SR-06)
    const w = await who(pool, config, req, { link: false });
    if (w.kind !== "seat" || w.viewer.kind !== "seat" || w.viewer.ws !== "admin" || !canManageFinances(seatState(w), w.caller.actor)) throw new HttpError(403, "forbidden");
    const open = await pool.query(`select i.id, i.org, i.rub::float8 as rub, i.at from billing_ledger i where i.kind = 'invoice'
      and not exists (select 1 from billing_ledger t where t.kind = 'topup' and t.invoice = i.id) order by i.at`);
    const topups = await pool.query(`select id, org, rub::float8 as rub, at, invoice, data->>'order' as "order", at + interval '5 days' as "invoiceDue" from billing_ledger where kind = 'topup' order by at desc limit 500`);
    const fees = await pool.query<{ month: string; org: string; n: number; rub: number }>(`select to_char(at at time zone 'Europe/Moscow', 'YYYY-MM') as month, org, count(*)::int as n, sum(rub)::float8 as rub
      from billing_ledger where kind = 'charge' group by 1, 2 order by 1 desc, 2`);
    // (the VAT at Sila's tax system as its details in «Финансы» state it)
    const regime = ((await pool.query<{ data: Finance }>("select data from finance where id = $1", [FINANCE_ID])).rows[0]?.data.seller?.vat);
    return { unpaid: open.rows, topups: topups.rows, fees: fees.rows.map((r) => ({ ...r, vat: vatIn(r.rub, regime) })) };
  });

  // how Sila's e-mail goes out: the transport, the account it sends from, where replies go, what is waiting or failing
  route("GET", "/api/admin/mail", async (req) => {
    const v = await admin(req);
    const proposed = await gmailProposed(pool);
    const counts = (await pool.query<{ status: string; n: string }>("select status, count(*) as n from outbox where kind in ('account', 'mail') group by status")).rows;
    const last = (await pool.query<{ last_error: string | null }>("select last_error from outbox where last_error is not null order by id desc limit 1")).rows[0]?.last_error ?? null;
    return { transport: config.MAIL_TRANSPORT, gmail: config.MAIL_TRANSPORT === "gmail" ? { ready: !!(config.GMAIL_CLIENT_ID && config.GMAIL_CLIENT_SECRET), account: await gmailLink(pool),
      proposed: proposed ? { email: proposed.email, at: proposed.at, mine: proposed.by === v.person } : null } : undefined,
      replyTo: config.MAIL_REPLY_TO ?? null, counts: Object.fromEntries(counts.map((x) => [x.status, Number(x.n)])), lastError: last };
  });

  // the last fifty e-mails, or those to an address: when, to whom, what, and whether it went (and why not). The text
  // only in a sandbox, and only a file's e-mail, its links gone (outbox.ts): an account's e-mail (a confirmation, a
  // signing code, a reset) is never shown, so no colleague signs in as someone else (audit 14.12, SR-02)
  route("GET", "/api/admin/mail/recent", async (req) => {
    await admin(req);
    const to = String((req.query as { to?: string }).to ?? "").trim().toLowerCase().slice(0, 200);
    const { rows } = await pool.query<{ id: number; kind: string; status: string; at: string; sent: string | null; error: string | null; to: string | null; subject: string | null; text: string | null; held: string | null; seen: boolean | null; into: string | null; together: number | null }>(
      `select o.id, o.kind, o.status, o.created_at as at, o.sent_at as sent, o.last_error as error,
          coalesce(o.payload->'rendered'->>'to', o.payload->>'to', m.data->>'email') as "to",
          coalesce(o.payload->'rendered'->>'subject', m.data->'subject'->>'en', o.payload->>'template') as subject,
          o.payload->'rendered'->>'text' as text, o.payload->>'held' as held, (o.payload->>'seen')::boolean as seen, o.payload->>'into' as "into", (o.payload->>'together')::int as together
        from outbox o left join mails m on o.kind = 'mail' and m.id = o.ref
        where o.kind in ('account', 'mail') and ($1 = '' or lower(coalesce(o.payload->'rendered'->>'to', o.payload->>'to', m.data->>'email', '')) like '%' || $1 || '%')
        order by o.id desc limit 50`, [to.replace(/[\\%_]/g, (c) => `\\${c}`)]);
    const sandbox = config.SANDBOX === "on";
    return rows.map((r) => ({ id: r.id, status: r.status, at: r.at, sent: r.sent, to: r.to, subject: r.subject, error: r.error,
      ...(r.held ? { held: r.held } : {}), ...(r.seen ? { seen: true } : {}), ...(r.into ? { into: Number(r.into) } : {}), ...(r.together ? { together: r.together } : {}),
      ...(r.status === "skipped" && r.to && reservedEmail(r.to) ? { example: true } : {}), ...(sandbox && r.kind === "mail" && r.text ? { text: r.text } : {}) }));
  });

  // the audit log in pages of fifty from the database, found by words, company, workspace and days, and the same
  // selection as CSV (the owner, c7: the window held only the recent thousand and overflowed); a day left empty is
  // no bound, and no bound reaches the query as null, never as '' (a cast of '' to a date fails whatever the `or`)
  route("GET", "/api/admin/audit", async (req, reply) => {
    await admin(req);
    const q = z.object({ page: z.coerce.number().int().min(1).max(100000).default(1), q: z.string().max(200).default(""), ws: z.enum(["all", "trade", "broker", "customs", "agency", "admin"]).default("all"),
      org: z.string().max(100).default(""), from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).or(z.literal("")).default(""), to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).or(z.literal("")).default(""),
      format: z.enum(["json", "csv"]).default("json") }).safeParse(req.query);
    if (!q.success) throw new HttpError(400, "bad_query");
    const { page, ws, org, from, to, format } = q.data;
    const words = q.data.q.trim().toLowerCase().replace(/[\\%_]/g, (c) => `\\${c}`);
    const where = `($1 = 'all' or ws = $1) and ($2 = '' or org = $2) and ($3::date is null or at >= ($3::date::timestamp at time zone 'Europe/Moscow'))
      and ($4::date is null or at < (($4::date + 1)::timestamp at time zone 'Europe/Moscow'))
      and ($5 = '' or lower(coalesce(data->'who'->>'en', '') || ' ' || coalesce(data->'who'->>'ru', '') || ' ' || coalesce(data->'what'->>'en', '') || ' ' || coalesce(data->'what'->>'ru', '')) like '%' || $5 || '%')`;
    const args = [ws, org, from || null, to || null, words];
    if (format === "csv") {
      const { rows } = await pool.query<{ at: string; ws: string; org: string | null; data: { who: { en: string; ru?: string }; what: { en: string; ru?: string } } }>(
        `select at, ws, org, data from audit where ${where} order by at desc limit 100000`, args);
      const cell = (v: string) => /[",\n;]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
      const csv = ["at,workspace,organisation,who,what", ...rows.map((r) => [r.at, r.ws, r.org ?? "", ruOf(r.data.who), ruOf(r.data.what)].map(cell).join(","))].join("\r\n");
      return reply.header("content-type", "text/csv; charset=utf-8").header("content-disposition", 'attachment; filename="sila-audit.csv"').send("\ufeff" + csv);
    }
    const [{ rows }, count] = await Promise.all([
      pool.query<{ id: string; at: string; ws: string; org: string | null; data: { who: { en: string; ru?: string }; what: { en: string; ru?: string } } }>(
        `select id, at, ws, org, data from audit where ${where} order by at desc limit 50 offset $6`, [...args, (page - 1) * 50]),
      pool.query<{ n: number }>(`select count(*)::int as n from audit where ${where}`, args),
    ]);
    return { total: count.rows[0]?.n ?? 0, page, per: 50, rows: rows.map((r) => ({ id: r.id, at: r.at, ws: r.ws, org: r.org ?? undefined, who: r.data.who, what: r.data.what })) };
  });

  // the public chain (docs/adr/0022): the network planned or connected, what is recorded and what is on chain, the
  // relayer's balance when connected; and the companies and keys there
  route("GET", "/api/admin/chain", async (req) => {
    await admin(req);
    const ch = chainFrom(config), recording = !!recordsFrom(config);
    const net = config.CHAIN_NETWORK ? { id: config.CHAIN_NETWORK, ...NETWORKS[config.CHAIN_NETWORK] } : null;
    const acts = (await pool.query<{ kind: string; state: string; n: number }>("select kind, state, count(*)::int as n from chain_acts group by kind, state")).rows;
    const n = (q: string) => pool.query<{ n: number }>(q).then((r) => r.rows[0].n);
    let relayer: { address: string; balance: string } | null = null;
    if (ch) {
      const bal = await clients(ch.a).pub.getBalance({ address: ch.a.signer.address }).catch(() => null);
      relayer = { address: ch.a.signer.address, balance: bal === null ? "" : (Number(bal) / 1e18).toFixed(4) };
    }
    return {
      recording, connected: !!ch, network: net, chainId: config.ANCHOR_CHAIN_ID ?? null, explorer: config.ANCHOR_EXPLORER_URL ?? null,
      contracts: ch ? { anchor: config.ANCHOR_CONTRACT ?? null, documents: ch.documents, titles: ch.titles ?? null } : null, relayer,
      acts: Object.fromEntries(["delivery", "title"].map((k) => [k, Object.fromEntries(acts.filter((a) => a.kind === k).map((a) => [a.state, a.n]))])),
      tokens: await n("select count(*)::int as n from chain_tokens"),
      companies: await n("select count(*)::int as n from chain_companies where state = 'registered'"),
      keys: { approved: await n("select count(*)::int as n from chain_keys where state = 'approved'"), disabled: await n("select count(*)::int as n from chain_keys where state = 'disabled'") },
    };
  });

  // connecting the Gmail account: to Google's consent page and back. Signed out, the link signs in first and comes back
  // here; the return from Google is the admin's by the state it signed when it left (a browser that drops the session
  // cookie on the way back, or another browser altogether, still connects it, within the state's fifteen minutes and
  // once)
  route("GET", "/api/admin/gmail/start", async (req, reply) => {
    let v;
    try { v = await admin(req); } catch (e) {
      if (e instanceof HttpError && e.status === 401) return reply.redirect(`/api/auth/oidc/start?return=${encodeURIComponent("/api/admin/gmail/start")}`);
      throw e;
    }
    if (!config.GMAIL_CLIENT_ID || !config.GMAIL_CLIENT_SECRET) throw new HttpError(409, "gmail_not_configured", "Set GMAIL_CLIENT_ID and GMAIL_CLIENT_SECRET first");
    return reply.redirect(consentUrl(config, await pendingConsent(pool, config, v.person)));
  });
  route("GET", "/api/admin/gmail/callback", async (req, reply) => {
    const q = req.query as { code?: string; state?: string; error?: string };
    const person = q.state?.split(".")[0] ?? "";
    // the state names the admin who asked; it still has to be one of Sila's admins
    const isAdmin = !!person && (await pool.query("select 1 from people where id = $1 and org = $2 and not \"left\" and (data->>'admin')::boolean", [person, OPERATOR])).rowCount;
    // the state works once, for the round trip the admin started last (spent even when Google answers with an error)
    const spent = !!q.state && stateOk(config, q.state, person) && (await spendConsent(pool, q.state, person));
    if (q.error || !q.code || !isAdmin || !spent) return reply.redirect("/admin/health/?mail=refused");
    let linked;
    try { linked = await connectGmail(pool, config, q.code, person); } catch (e) { req.log.warn({ err: (e as Error).message }, "gmail connection failed"); return reply.redirect("/admin/health/?mail=failed"); }
    return reply.redirect(`/admin/health/?mail=${linked.proposed ? "proposed" : "connected"}`);
  });
  // another admin's account to send from, approved by a second admin of Sila (QA SEC-12)
  app.route({ method: "POST", url: "/api/admin/gmail/approve", handler: async (req, reply) => {
    try {
      const w = await who(pool, config, req, { write: true, link: false });
      if (w.viewer.kind !== "seat" || w.viewer.ws !== "admin") throw new HttpError(403, "forbidden");
      return await approveGmail(pool, config, w.viewer.person);
    } catch (e) { return sendError(reply, e); }
  } });
}
