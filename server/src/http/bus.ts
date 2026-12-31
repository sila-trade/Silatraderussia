import type { Pool } from "pg";
import type { Viewer } from "../core/projection";
import { CUSTOMS } from "@core/gov";

// Who hears that something changed (server-sent events). In-process for one instance; with more than one, the same
// interface sits on Postgres LISTEN/NOTIFY (docs/architecture/ARCHITECTURE.md §12).

/** who and which files a change concerns, and the tables it wrote and deleted from (http/refresh.ts); a quiet one
 * (something read, a notice marked) goes to the reads kept (http/kept.ts), never to a screen */
/** `scope`: the change moved who sees which file (who answers for one at a company, c106): screens read again whole */
export type Change = { orgs: string[]; shipments: string[]; tables?: string[]; gone?: string[]; quiet?: boolean; scope?: boolean };
type Sub = { viewer: Viewer; send: (e: Change) => void };

export class Bus {
  private subs = new Set<Sub>();
  private hearing = new Set<(e: Change) => void>();
  private mailer: (() => void) | null = null;
  private checker: (() => void) | null = null;
  private notify: ((e: Change | { mail: true } | { checks: true }) => Promise<void>) | null = null;
  private listening: { release: (destroy?: boolean) => void } | null = null;
  private stopped = false;

  /**
   * More than one instance (or a worker beside the web): every change goes through Postgres (NOTIFY on `sila_change`),
   * and every instance, this one included, hears it on its own connection (LISTEN) and tells its viewers; a wake for
   * the mailer travels the same way, to the worker. A dropped connection is reopened; until it is, changes are delivered
   * here only. LISTEN needs a direct connection to Postgres: a pooler in transaction mode drops it.
   */
  async overPostgres(pool: Pool, log?: { warn: (o: object, m: string) => void }) {
    const listen = async (): Promise<void> => {
      if (this.stopped) return;
      const client = await pool.connect();
      this.listening = client;
      client.on("notification", (m) => {
        try {
          const e = JSON.parse(m.payload ?? "{}") as Change | { mail: true } | { checks: true };
          if ("mail" in e) this.mailer?.(); else if ("checks" in e) this.checker?.(); else this.deliver(e);
        } catch { /* not ours */ }
      });
      client.on("error", (e) => {
        log?.warn({ err: e.message }, "change bus: the listening connection dropped; reopening");
        try { client.release(true); } catch { /* already gone */ }
        this.listening = null;
        if (!this.stopped) setTimeout(() => { void listen().catch(() => undefined); }, 2_000);
      });
      await client.query("listen sila_change");
    };
    await listen();
    this.notify = async (e) => { await pool.query("select pg_notify('sila_change', $1)", [JSON.stringify(e)]); };
  }

  /** Stops listening (the instance shutting down): its connection goes back, and changes stay here. */
  stop() {
    this.stopped = true;
    this.notify = null;
    try { this.listening?.release(true); } catch { /* already gone */ }
    this.listening = null;
  }

  subscribe(viewer: Viewer, send: (e: Change) => void) {
    const s = { viewer, send };
    this.subs.add(s);
    return () => { this.subs.delete(s); };
  }

  /** Every change, from this instance or another, as it is heard (before any screen is told). */
  onChange(f: (e: Change) => void) { this.hearing.add(f); }

  publish(e: Change) {
    // this instance hears it at once: an answer to the change and the read after it come before the notification does
    for (const f of this.hearing) f(e);
    if (this.notify) {
      this.notify(e).catch(() => this.deliver(e));
      // while the listening connection is being reopened, this instance's own viewers still hear it
      if (!this.listening) this.deliver(e);
      return;
    }
    this.deliver(e);
  }

  private deliver(e: Change) {
    for (const f of this.hearing) f(e);
    if (e.quiet) return;
    for (const s of this.subs) if (hears(s.viewer, e)) { try { s.send(e); } catch { this.subs.delete(s); } }
  }

  onMail(f: () => void) { this.mailer = f; }
  wakeMailer() {
    if (this.notify) {
      this.notify({ mail: true }).catch(() => this.mailer?.());
      if (!this.listening) this.mailer?.();
      return;
    }
    this.mailer?.();
  }
  /** A company came into play or changed: its screening and due diligence run now, wherever the checks run. */
  onChecks(f: () => void) { this.checker = f; }
  wakeChecks() {
    if (this.notify) {
      this.notify({ checks: true }).catch(() => this.checker?.());
      if (!this.listening) this.checker?.();
      return;
    }
    this.checker?.();
  }
  get size() { return this.subs.size; }
}

export function hears(v: Viewer, e: Change) {
  if (v.kind === "link") return e.shipments.includes(v.shipment);
  if (v.ws === "admin" || e.orgs.includes("*") || e.orgs.includes(v.org)) return true;
  // customs and the agencies see shared files: a shared file's change names customs
  return (v.ws === "customs" || v.ws === "agency") && e.orgs.includes(CUSTOMS);
}
