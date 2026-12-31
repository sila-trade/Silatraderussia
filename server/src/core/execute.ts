import { createHash } from "node:crypto";
import type { Pool } from "pg";
import { COMMANDS, type CommandName, Missing, noteWork, Refused } from "@core/actions";
import { agencySees, customsSees, isParty, mustRegister, type Actor } from "@core/policy";
import type { DocType, State, Ws } from "@core/types";
import type { Bi } from "../../../web/src/lib/i18n";
import { dateFormat } from "../../../web/src/lib/format";
import { Conflict, tx, type Q } from "../db/q";
import { beginRun } from "@core/env";
import { withFileRef } from "./env";
import { diff, write, type Written } from "./persist";
import { openedBy } from "../auth/sandbox";
import { useSignature } from "../auth/signing";
import { appendEvents } from "../ledger/events";
import { queueWorkflowMails } from "../mail/burst";
import { queueMeasure } from "../reader/queue";
import { HOOKS, PREPARE } from "./hooks";
import type { Config } from "../config";
import { noNul, QUIET, REGISTRY } from "./registry";
import { HttpError } from "./http-error";
import { takesSheet } from "@core/catalog";
import { WORKBOOK_MIMES } from "../lib/workbook";
import { Slice } from "./slice";
import { seesOwn } from "./own-files";
import { HOME } from "@core/home";
import { OPERATOR } from "@core/gov";
import { brokerAwaited } from "@core/stage";

import { ruOf } from "../../../web/src/lib/i18n";
// A command, end to end (docs/architecture/ARCHITECTURE.md §3).

/** Who is sending: a person in a seat, or a request link acting as its one party on its one file. */
export type Caller =
  /** `key`: the person acts through one of their API keys (auth/apikeys.ts), recorded as such */
  | { kind: "seat"; userId: string; sessionId: string; ws: Ws; actor: Actor; key?: { id: string; name: string } }
  /** `sandbox` and `userId`: in a sandbox, someone signed in elsewhere acting through the party's link, recorded as at the keys */
  | { kind: "link"; requestId: string; shipment: string; actor: Actor; sandbox?: { person: string; name: Bi; org: Bi }; userId?: string }
  /** the server itself, for what accounts do through the rules (a company registering) */
  | { kind: "system"; actor: Actor };

/** The server acting by the clock or for an account, as Sila (the operator); `person` names the job where it helps. */
export const systemCaller = (person = ""): Caller => ({ kind: "system", actor: { org: OPERATOR, person } });

// (refusing lives in http-error.ts, for what a command calls; read from here as before)
export { HttpError };

/** The rules refused the command: 409, with its code and the reason in both languages (core refuse.ts). */
const refusedError = (code: string, reason: Bi) => new HttpError(409, "refused", reason.en, reason, code);

/** `tables`: the tables the change wrote, and `gone` those it deleted rows from (a screen merges what it can: refresh.ts;
 * a command answered again from the log doesn't say) */
export type Outcome = { result: unknown; changed: boolean; orgs: string[]; shipments: string[]; tables?: string[]; gone?: string[]; mails: string[]; quiet: boolean; replay?: boolean; scope?: boolean };

const HOME_YEAR = () => Number(dateFormat("en-GB", { year: "2-digit", timeZone: HOME.timeZone }).format(new Date()));

// a sequence isn't rolled back: a refused or retried create leaves a gap in the numbers, which is fine for Sila's
// own file reference (no law asks it to run unbroken; the customs and bank numbers are theirs, not this)
async function nextFileRef(q: Q) {
  const { rows } = await q.query<{ n: number }>("select nextval('file_seq') as n");
  return `SF-${HOME_YEAR()}-${String(rows[0].n).padStart(5, "0")}`;
}

/** Validate a command's arguments and fill in the ones the server decides. */
export function parseArgs(name: string, raw: unknown, caller: Caller): { name: CommandName; args: unknown[] } {
  const spec = REGISTRY[name as CommandName];
  if (!spec) throw new HttpError(404, "unknown_command");
  if (spec.system && caller.kind !== "system") throw new HttpError(404, "unknown_command");
  if (caller.kind === "link" && !spec.link) throw new HttpError(403, "not_from_a_link");
  if (caller.kind === "seat" && spec.ws && !spec.ws.includes(caller.ws)) throw new HttpError(403, "not_for_this_workspace");
  // JSON has no undefined: an argument left out in the middle of the list arrives as null. Where that position takes
  // undefined but not null, null means "not given".
  const items = ((spec.args as unknown as { _zod?: { def?: { items?: { safeParse: (v: unknown) => { success: boolean } }[] } } })._zod?.def?.items) ?? [];
  const given = Array.isArray(raw) ? (noNul(raw) as unknown[]).map((v, i) => (v === null && items[i] && !items[i].safeParse(null).success && items[i].safeParse(undefined).success ? undefined : v)) : raw;
  const parsed = spec.args.safeParse(given ?? []);
  if (!parsed.success) throw new HttpError(422, "invalid_arguments", parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; "));
  const args = [...parsed.data];
  // how a document came in is the server's to say, not the sender's
  if (name === "submitDocument") { while (args.length < 4) args.push(undefined); args[3] = caller.kind === "link" ? "link" : "member"; }
  if (name === "addDocument") { while (args.length < 6) args.push(undefined); args[5] = caller.kind === "link" ? "link" : "member"; }
  return { name: name as CommandName, args };
}

function checkActor(st: State, caller: Caller) {
  if (caller.kind === "system") return;
  const a = caller.actor;
  const org = st.orgs[a.org], person = st.people[a.person];
  if (!org) throw new HttpError(403, "no_company");
  if (caller.kind === "seat") {
    if (!person || person.org !== a.org || person.left) throw new HttpError(403, "no_seat");
  }
  if (org.suspended && org.kind !== "operator") throw new HttpError(403, "company_suspended");
}

/** A file the seat has a part in: a party to it, the broker it waits for, its bank, Sila, or customs or an agency it is shared with. */
function seesFile(st: State, a: Actor, s: State["shipments"][number]) {
  const k = st.orgs[a.org]?.kind;
  return k === "operator" || isParty(s, a.org) || brokerAwaited(s) === a.org || s.bank === a.org || customsSees(st, a, s) || agencySees(st, a, s);
}

/**
 * A file of the caller's company that someone else there handles is not theirs to act on (the owner, c106; BS-04): as
 * the list reads it (projection.ts seesOwn, the rules core's seesOwnFile), answered as a file that doesn't exist.
 */
async function checkOwnFiles(q: Q, caller: Caller, files: string[]) {
  if (caller.kind !== "seat" || caller.ws === "admin" || caller.ws === "customs" || caller.ws === "agency" || !files.length) return;
  const hidden = await q.query<{ id: string }>(`select id from shipments where id = any($1) and $2 = any(parties) and not ${seesOwn(2, 3)}`, [files, caller.actor.org, caller.actor.person]);
  if (hidden.rowCount) throw new HttpError(404, "not_found", `${hidden.rows[0].id} not found`);
}

function checkLinkScope(slice: Slice, caller: Caller) {
  if (caller.kind !== "link") return;
  for (const s of slice.st.shipments) {
    if (slice.readonly.has(`shipments:${s.id}`)) continue;
    if (s.id !== caller.shipment) throw new HttpError(403, "outside_the_link");
  }
}

/** The acts on an eBL's title: issuing it, passing it on, taking it in, surrendering it. Only between registered companies. */
const TITLE_ACTS = new Set<string>(["issueBl", "endorseEbl", "transferEbl", "surrenderEbl", "answerSurrender", "sendEblAway", "attachEbl", "receiveEbl"]);

/** A party the file's eBL passes through registers from its link before it acts on the title (policy: mustRegister). */
function checkRegistered(slice: Slice, caller: Caller, name: string) {
  if (caller.kind !== "link" || !TITLE_ACTS.has(name)) return;
  const s = slice.st.shipments.find((x) => x.id === caller.shipment);
  // (a bank doesn't register from its link: Sila's team opens its account once it gets in touch)
  if (s && mustRegister(slice.st, s, caller.actor.org)) throw new HttpError(403, slice.st.orgs[caller.actor.org]?.kind === "bank" ? "bank_by_contact" : "register_first");
}

type Logged = { result: unknown; status: string };
/** A command already in the log, answered as it was: its result again, or its refusal (nothing runs twice). */
function answered(r: Logged): Outcome {
  if (r.status === "refused") { const x = r.result as { code: string; reason: Bi }; throw refusedError(x.code, x.reason); }
  return { result: r.result, changed: r.status === "changed", orgs: [], shipments: [], mails: [], quiet: true, replay: true };
}

export async function execute(pool: Pool, caller: Caller, name: CommandName, args: unknown[], key: string, opts: { publicUrl?: string; signature?: string; sent?: unknown[]; config?: Config } = {}): Promise<Outcome> {
  const spec = REGISTRY[name]!;
  const cmdId = `${caller.kind === "seat" ? caller.userId : caller.kind === "link" ? `link:${caller.requestId}` : "system"}:${key}`;
  const seen = (await pool.query<Logged>("select result, status from commands where id = $1", [cmdId])).rows[0];
  if (seen) return answered(seen);

  for (let attempt = 1; ; attempt++) {
    const started = Date.now();
    // the other files carrying a paper this command put on a file (read only here): checked again once it is saved, so
    // the reuse check reads on both files at once, not at their next change (QA DR-07)
    let twins: string[] = [];
    try {
      const out = await tx(pool, async (q) => {
        // the key taken first: the same command sent again while this one runs waits here, then answers as this one did,
        // never running twice nor taking a file number (AR-09, DR-04)
        await q.query("select pg_advisory_xact_lock(hashtextextended($1, 0))", [`command:${cmdId}`]);
        const done = (await q.query<Logged>("select result, status from commands where id = $1", [cmdId])).rows[0];
        if (done) return answered(done);
        const need = spec.need(args as never[], caller.actor, caller.kind === "link" ? caller.shipment : undefined);
        // two commands on the same file or company wait for each other, so what one adds the other reads before it acts:
        // a colleague added twice at once is added once (audit 14.12, SR-05). A command on no file holds its company; the
        // keys are taken in one order, so two commands never wait on each other
        const scope = [...(need.files ?? []).map((f) => `file:${f}`), ...(need.orgs ?? []).map((o) => `org:${o}`)];
        if (!need.files?.length) scope.push(`org:${caller.actor.org}`);
        for (const k of [...new Set(scope)].sort()) await q.query("select pg_advisory_xact_lock(hashtextextended($1, 0))", [k]);
        const slice = new Slice(q);
        await slice.load(need, caller.actor);
        checkActor(slice.st, caller);
        await checkOwnFiles(q, caller, need.files ?? []);
        checkLinkScope(slice, caller);
        checkRegistered(slice, caller, name);
        const ref = name === "createShipment" ? await nextFileRef(q) : undefined;
        const fn = COMMANDS[name] as (st: State, a: Actor | null, ...rest: unknown[]) => unknown;

        // run on a copy; if the change put a paper's number on a file whose other files aren't loaded, load them and run
        // again from the start (the reuse check compares against them)
        // a link's contact Sila knows only by e-mail is named by the name it signs with (docs/adr/0011): before the act,
        // so the act's own history names them
        const typed = caller.kind === "link" && !caller.sandbox && opts.signature
          ? (await q.query<{ evidence: { name?: string } | null }>("select evidence from signatures where id = $1 and request = $2 and method in ('name', 'code')", [opts.signature, caller.requestId])).rows[0]?.evidence?.name?.trim()
          : undefined;
        let pristine = structuredClone(slice.st), work: State, result: unknown;
        for (let pass = 0; ; pass++) {
          work = structuredClone(pristine);
          const signer = typed ? work.people[caller.actor.person] : undefined;
          if (signer?.unnamed) { signer.name = { en: typed! }; delete signer.unnamed; }
          // another of the company's signatories signing on its contact's link: the act's history names who signed, and
          // the contact keeps their own name
          const contact = signer && !signer.unnamed && ![signer.name.en].some((n) => n.trim().toLowerCase() === typed!.toLowerCase()) ? signer.name : undefined;
          if (contact) signer!.name = { en: typed! };
          beginRun();
          try { result = withFileRef(ref, () => fn(work, caller.actor, ...args)); }
          catch (e) {
            if (e instanceof Missing) throw new HttpError(404, "not_found", `${e.message} not found`);
            // refused on the file it names, one the caller has no part in: answered as a file that doesn't exist, so
            // file numbers can't be probed (what works for the caller works as before; only the refusal reads the same)
            const named = typeof args[0] === "string" ? slice.st.shipments.find((x) => x.id === args[0]) : undefined;
            const outside = e instanceof Refused && caller.kind === "seat" && named && !seesFile(pristine, caller.actor, named) ? named : undefined;
            if (outside) throw new HttpError(404, "not_found", `${outside.id} not found`);
            throw e;
          }
          finally { const p = work.people[caller.actor.person]; if (contact && p) p.name = contact; }
          const missing = slice.missingNumbers(work);
          if (!missing.length || pass > 0) break;
          await slice.relatedNumbers(missing);
          pristine = structuredClone(slice.st);
        }

        // the files a person changed are theirs to hear of in their morning e-mail (the owner, 7 November)
        if (caller.kind === "seat") noteWork(work!, caller.actor, [args[0], result]);
        // someone acting through a link in a sandbox: the audit says who was at the keys
        if (caller.kind === "link" && caller.sandbox) {
          const had = new Set(pristine.audit.map((x) => x.id));
          for (const a of work!.audit) if (!had.has(a.id)) a.who = openedBy(a.who, caller.sandbox);
        }
        // a person acting through an API key: the history says which key, the company's and each file's it wrote to
        // (docs/adr/0027; manual run 14, M155: a broker's acceptance by key read on the file as its person's alone). A file
        // event's hash is of its time and action, never its actor, so naming the key keeps the chain.
        if (caller.kind === "seat" && caller.key) {
          const had = new Set(pristine.audit.map((x) => x.id)), k = caller.key.name;
          const viaKey = (w: { en: string; ru?: string }) => ({ en: `${w.en} (API key “${k}”)`, ru: `${ruOf(w)} (API-ключ «${k}»)` });
          for (const a of work!.audit) if (!had.has(a.id)) a.who = viaKey(a.who);
          const wrote = new Map(pristine.shipments.map((s) => [s.id, s.events.length]));
          for (const s of work!.shipments) for (const e of s.events.slice(wrote.get(s.id) ?? 0)) if (e.by === caller.actor.org) e.actor = viaKey(e.actor);
        }
        // a company someone names into Sila (a supplier, a line, a bank, a broker by its e-mail) is of the namer's account,
        // where the platform keeps accounts apart (Org.world): its seats and links are offered that account's companies
        // (live run of 14 December: a supplier the importer named saw no shipping line to ask for its bill)
        const world = work!.orgs[caller.actor.org]?.world;
        if (world) for (const o of Object.values(work!.orgs)) if (!pristine.orgs[o.id] && !o.world && !["customs", "agency", "operator"].includes(o.kind)) o.world = world;
        await PREPARE[name]?.({ q, st: work!, caller, args, result, publicUrl: opts.publicUrl ?? "" });
        const changes = diff(pristine, work!, slice);
        // an Excel workbook is the file of an invoice, a packing list or a weight list, whatever the sender says its type is (В-43)
        for (const ch of changes) {
          const doc = ch.table === "docs" && ch.op !== "delete" ? ch.row as { type?: DocType; file?: { sha256?: string } } : undefined;
          if (doc?.file?.sha256 && !takesSheet(doc.type as DocType) && (await q.query("select 1 from blobs where sha256 = $1 and mime = any($2)", [doc.file.sha256, WORKBOOK_MIMES])).rowCount)
            throw new HttpError(422, "sheet_not_here", "An Excel workbook is the file of an invoice, a packing list, a weight list or a contract's specification; save this document as a PDF and upload that");
        }
        // the signature the act was signed with, used once, here, for its arguments as they were sent (docs/adr/0011)
        const sig = opts.signature ? await useSignature(q, opts.signature, { userId: caller.kind === "seat" ? caller.userId : null, request: caller.kind === "link" ? caller.requestId : null, org: caller.actor.org }, cmdId, { name, args: opts.sent ?? args }) : undefined;
        const written: Written = await write(q, changes, slice, work!);
        if (caller.kind !== "system" && changes.some((c) => c.table === "docs")) twins = [...slice.twinFiles].filter((id) => slice.readonly.has(`shipments:${id}`));
        // the evidence: each history the change touched gets its event, in the same transaction (docs/adr/0009)
        if (changes.length) await appendEvents(q, { at: new Date().toISOString(), cmd: name, by: { org: caller.actor.org, person: caller.actor.person, via: caller.kind, ...(sig ? { sig: { id: sig.id, digest: sig.digest, method: sig.method } } : {}), ...(caller.kind === "link" && caller.sandbox ? { sandbox: caller.sandbox.person } : {}), ...(caller.kind === "seat" && caller.key ? { key: caller.key.id } : {}) }, changes });
        await HOOKS[name]?.({ q, st: work!, caller, args, result, publicUrl: opts.publicUrl ?? "", config: opts.config });
        // a document a sender stated from an uploaded file: the reader reads the file and is measured against it
        if (caller.kind !== "system") for (const ch of changes) if (ch.table === "docs" && ch.op === "insert" && (ch.row as { file?: { sha256?: string } })?.file?.sha256) await queueMeasure(q, ch.id);
        // its e-mails, without bursts (mail/burst.ts)
        await queueWorkflowMails(q, written.mails, caller.kind === "seat" ? `org:${caller.actor.org}` : caller.kind === "link" ? `link:${caller.requestId}` : null);
        const tables = [...new Set(changes.map((c) => c.table))], gone = [...new Set(changes.filter((c) => c.op === "delete").map((c) => c.table))];
        await q.query(
          "insert into commands (id, name, user_id, person, org, request, args, result, status, changed, ms) values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)",
          [cmdId, name, caller.kind === "system" ? null : caller.userId ?? null, caller.actor.person, caller.actor.org, caller.kind === "link" ? caller.requestId : null,
            JSON.stringify(args), JSON.stringify(result ?? null), changes.length ? "changed" : "unchanged",
            { orgs: written.orgs, shipments: written.shipments, tables, rows: changes.length }, Date.now() - started],
        );
        // the uploads it named, marked on the upload itself: the sweep keeps them without reading the log, whose
        // arguments are erased past their days (core/blobs.ts sweepBlobs, core/command-log.ts; QA AR-11)
        const named = [...new Set(JSON.stringify(args).match(/\b[0-9a-f]{64}\b/g) ?? [])];
        if (named.length) await q.query("update blobs set named_at = now() where sha256 = any($1) and named_at is null", [named]);
        // (who answers for a file at a company changed: who there sees it, and its notices, changed with it, c106)
        const handed = work!.shipments.some((s) => JSON.stringify(s.handler ?? {}) !== JSON.stringify(pristine.shipments.find((x) => x.id === s.id)?.handler ?? {}));
        return { result: result ?? null, changed: changes.length > 0, orgs: written.orgs, shipments: written.shipments, tables, gone, mails: written.mails, quiet: QUIET.includes(name), ...(handed ? { scope: true } : {}) } as Outcome;
      });
      // (the command is saved whatever happens here: a recheck that fails waits for the files' next change or the restart's)
      if (twins.length && !out.replay) await execute(pool, systemCaller(), "recheckFiles", [twins], `recheck-twins:${cmdId}`).catch(() => undefined);
      return out;
    } catch (e) {
      // another writer got to the same rows first: try again on what they left, a moment later and not in step with them
      if (e instanceof Conflict && attempt < 6) { await new Promise((r) => setTimeout(r, attempt * 15 + Math.random() * 40)); continue; }
      if (e instanceof Conflict) throw new HttpError(409, "conflict", "the file changed while saving; try again");
      // refused by the rules: nothing changed; the attempt is kept in the command log with why
      if (e instanceof Refused) {
        await pool.query(
          "insert into commands (id, name, user_id, person, org, request, args, result, status, changed, ms) values ($1, $2, $3, $4, $5, $6, $7, $8, 'refused', null, $9) on conflict (id) do nothing",
          [cmdId, name, caller.kind === "system" ? null : caller.userId ?? null, caller.actor.person, caller.actor.org, caller.kind === "link" ? caller.requestId : null,
            // a refused command changed nothing: what it carried is kept by its fingerprint and size, not in full
            (() => { const a = JSON.stringify(args); return JSON.stringify({ sha256: createHash("sha256").update(a).digest("hex"), bytes: Buffer.byteLength(a) }); })(),
            JSON.stringify({ code: e.code, reason: e.reason }), Date.now() - started],
        );
        throw refusedError(e.code, e.reason);
      }
      throw e;
    }
  }
}
