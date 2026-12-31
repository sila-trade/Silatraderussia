import { DIGEST_DAYS } from "@core/actions";
import { inReleaseOrder, ONCE, paperRef } from "@core/engine";
import { registersPapers } from "@core/policy";
import type { Shipment, State } from "@core/types";
import type { Q } from "../db/q";
import { sha256 } from "./env";
import { COLL, emptyState, FILED, type Coll } from "./rows";
import { openRow } from "./sealed";

// A slice: the part of the database a command reads, loaded into the State shape the rules work on, with the version of
// every row so the write can check nobody changed it meanwhile (docs/adr/0003).

export type Need = {
  /** files the command may change: each comes with everything on it */
  files?: string[];
  /** more files the command may change, found by a query on `shipments` (a WHERE clause over its columns) */
  filesWhere?: { where: string; params: unknown[]; readonly?: boolean }[];
  orgs?: string[];
  /** mandates where these companies are the importer or the broker */
  mandatesOf?: string[];
  papersOf?: string[];
  verificationsOf?: string[];
  verifications?: string[];
  reviews?: string[];
  people?: string[];
  /** these people with the companies they work for and everyone there (ending a seat keeps a company its admin) */
  colleaguesOf?: string[];
  mandates?: string[];
  measures?: boolean;
  /** unread notices for a company in a workspace */
  noticesFor?: { org: string; ws: string };
  /** the day's e-mail: everyone working in Sila with their companies, the notices of the last days still unread, and
   * the shared files arriving soon (for customs officers' arrivals) */
  digests?: boolean;
  /** the requests sent to these companies, with the companies that sent them (claiming an account from its link: a
   * verified Russian company that sent it vouches for it) */
  requestsTo?: string[];
  /** unread messages to a company from another */
  messagesTo?: { to: string; from: string };
  /** a company's messages about a file, either way (who wrote to it last) */
  messagesAbout?: { shipment: string; org: string };
  /** the request a link's token names (looked up by its hash) */
  requestTokenPlain?: string;
  /** a file's trail beyond its rows: the e-mails, messages and notices about it (a deleted file takes them along) */
  trailOf?: string;
  /** the trail of every file loaded (clearing them all takes every trail along) */
  trailOfFiles?: boolean;
  /** after loading `verifications`: the company each is about, and the files it is on (a decision rechecks them) */
  verificationFiles?: boolean;
  /** trading companies with this e-mail address (a supplier invited once) */
  orgEmail?: string;
  /** documents by id, or found by a query on `docs`, each with the file it is on */
  docs?: string[];
  docsWhere?: { where: string; params: unknown[] }[];
  /** carriers with this carrier code */
  carrierCode?: string;
  /** a post's integrity briefs, and the people at customs (its head is told of a new one) */
  briefsOf?: string;
  /** changes the regulation watcher found, by id */
  regChanges?: string[];
  /** these companies' journals with Sila (the fee at opening, a top-up): the company's one command at a time, so two openings never spend one balance twice */
  billingOf?: string[];
  /** these invoices with the payments recorded against them, and the companies they are for */
  invoices?: string[];
  /** the companies holding the same registration, taxpayer number or register entry as these (a registration review's duplicates) */
  twinsOf?: string[];
  /** the companies holding any of these numbers as their registration, taxpayer number or register entry (a registration under them) */
  twinsBy?: string[];
  /** the foreign suppliers Sila verifies (the daily round asks them, and refuses those that gave nothing by the day) */
  kybOrgs?: boolean;
  /** trading companies with this taxpayer number (ИНН): a client a brokerage records is recorded once */
  orgsByInn?: string;
  /** carriers, banks or brokerages with these e-mail addresses (a party named by e-mail is found, not made twice) */
  partyEmails?: { email: string; kind: "carrier" | "bank" | "broker" }[];
};

type Row = { id: string; data: unknown; version: number };

/** A paper's number as the reuse check compares it (engine.ts paperRef), in SQL: capitals (Cyrillic by hand: upper() follows
 * the database's locale), letters and digits only, a Cyrillic look-alike read as its Latin. */
const LOWER_RU = "абвгдеёжзийклмнопрстуфхцчшщъыьэюя", UPPER_RU = "АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ";
export const PAPER_REF = `translate(regexp_replace(upper(translate(coalesce(number, ''), '${LOWER_RU}', '${UPPER_RU}')), '[^0-9A-ZА-ЯЁ]', '', 'g'), 'АВЕКМНОРСТУХ', 'ABEKMHOPCTYX')`;
const REF = PAPER_REF;
const refOf = paperRef;
/** Every number on the files' papers issued for one consignment (`once:number`), and on their letters of credit, which
 * other files may draw on too (`credit:number`, partial shipments). */
const numbersOn = (st: State, files: Shipment[]) => [...new Set(files.flatMap((s) => [
  ...s.checklist.filter((i) => i.doc && ONCE.includes(i.type)).map((i) => refOf(st.docs[i.doc!]?.number)).filter(Boolean).map((n) => `once:${n}`),
  ...s.checklist.filter((i) => i.doc && i.type === "LC").map((i) => refOf(st.docs[i.doc!]?.number)).filter(Boolean).map((n) => `credit:${n}`),
]))];

export class Slice {
  st: State = emptyState();
  /** `<table>:<id>` → version read */
  versions = new Map<string, number>();
  /** rows loaded only for reading (other files the checks compare against): writing them is a bug */
  readonly = new Set<string>();
  /** the other files loaded for a paper issued for one consignment that the command's files carry too (not those under
   * the same credit): the reuse check reads on both of them (execute.ts rechecks them, QA DR-07) */
  twinFiles = new Set<string>();
  /** the numbers of papers issued for one consignment whose other files are loaded (`kind:number`) */
  numbers = new Set<string>();
  private files = new Set<string>();

  constructor(private q: Q) {}

  private put(coll: Coll, rows: Row[], ro = false) {
    for (const r of rows) {
      const k = `${coll.table}:${r.id}`;
      if (this.versions.has(k)) continue;
      this.versions.set(k, r.version);
      if (ro) this.readonly.add(k);
      if (coll.shape === "record") (this.st[coll.key] as Record<string, unknown>)[r.id] = r.data;
      else ((this.st[coll.key] ??= [] as never) as unknown[]).push(r.data);
    }
  }

  async rows(key: keyof State, where: string, params: unknown[], ro = false) {
    const coll = COLL[key];
    const { rows } = await this.q.query<Row>(`select id, data, version from ${coll.table} where ${where}`, params);
    for (const r of rows) r.data = openRow(coll.table, r.data);
    this.put(coll, rows, ro);
    return rows;
  }

  /**
   * The reference data every command may read: rules, posts, measures, Sila's fee settings, and the public bodies (customs, the agencies,
   * Sila) with their people, whom a file shared before arrival reaches. Every other company (brokers, banks, carriers,
   * traders) comes in only as a command needs it: on its files, named in its arguments, or found by e-mail or code.
   */
  async base() {
    await this.rows("rules", "true", []);
    // (in the release's order, as the screens have them: the first rule that asks a document names it)
    this.st.rules = inReleaseOrder(this.st.rules);
    await this.rows("measures", "true", []);
    // (whether Sila's fee is on, and its details for invoices: the opening and the invoice read them)
    await this.rows("finance", "true", []);
    await this.rows("orgs", "kind in ('customs', 'agency', 'operator')", []);
    await this.rows("people", "org in (select id from orgs where kind in ('customs', 'agency', 'operator'))", []);
  }

  async orgs(ids: string[]) {
    const want = [...new Set(ids.filter((id) => id && !this.versions.has(`orgs:${id}`)))];
    if (want.length) await this.rows("orgs", "id = any($1)", [want]);
    const people = [...new Set(ids.filter(Boolean))];
    if (people.length) await this.rows("people", "org = any($1)", [people]);
  }

  /** The companies holding any of these numbers as their registration, taxpayer number or register entry, with their people. */
  async twinsBy(numbers: string[]) {
    const keys = numbers.map((x) => x.replace(/[\s\-–./]/g, "").toUpperCase()).filter(Boolean);
    const norm = (f: string) => `upper(regexp_replace(coalesce(data->'ids'->>'${f}', ''), '[[:space:]./–-]', '', 'g'))`;
    const found = await this.q.query<{ id: string }>(`select id from orgs where ${norm("cr")} = any($1) or ${norm("brokerLicence")} = any($1) or ${norm("customsCode")} = any($1)`, [keys]);
    if (found.rows.length) await this.orgs(found.rows.map((r) => r.id));
  }

  /** The companies holding the same registration or register entry as this one, or a name that reads the same (review.ts nameKey). */
  async twins(id: string) {
    const o = this.st.orgs[id];
    const keys = [o?.ids?.cr, o?.ids?.brokerLicence, o?.ids?.customsCode].filter((x): x is string => !!x).map((x) => x.replace(/[\s\-–./]/g, "").toUpperCase());
    const norm = (f: string) => `upper(regexp_replace(coalesce(data->'ids'->>'${f}', ''), '[[:space:]./–-]', '', 'g'))`;
    // a name: every company whose name, letters and digits only, begins as this one's does, for the rules to compare; a
    // Cyrillic name too, folded by hand so the database's locale doesn't decide it (audit R2-15: only a-z0-9 were kept)
    const UP = "АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ", LOW = "абвгдеёжзийклмнопрстуфхцчшщъыьэюя";
    const fold = (x?: string) => (x ?? "").toLowerCase().replace(/[^a-z0-9а-яё]/g, "").slice(0, 6);
    const heads = [...new Set([fold(o?.name?.en), fold(o?.name?.ru)].filter((h) => h.length >= 3))];
    if (!keys.length && !heads.length) return;
    const named = (f: string) => `regexp_replace(translate(lower(coalesce(data->'name'->>'${f}', '')), '${UP}', '${LOW}'), '[^a-z0-9а-яё]', '', 'g')`;
    const found = await this.q.query<{ id: string }>(`select id from orgs where id <> $2 and (${norm("cr")} = any($1) or ${norm("brokerLicence")} = any($1) or ${norm("customsCode")} = any($1)
      or exists (select 1 from unnest($3::text[]) h where ${named("en")} like h || '%' or ${named("ru")} like h || '%'))`, [keys, id, heads]);
    if (found.rows.length) await this.orgs(found.rows.map((r) => r.id));
  }

  /** Files the command may change, with their documents, requests, reviews, bank sets and companies. */
  async loadFiles(ids: string[], ro = false) {
    const want = ids.filter((id) => !this.files.has(id));
    if (!want.length) return;
    const rows = await this.rows("shipments", "id = any($1)", [want], ro);
    for (const r of rows) this.files.add(r.id);
    await this.fileParts(rows.map((r) => r.data as Shipment), ro);
  }

  async filesWhere(where: string, params: unknown[], ro = false) {
    const rows = await this.q.query<Row>(`select id from shipments where ${where}`, params);
    await this.loadFiles(rows.rows.map((r) => r.id), ro);
  }

  private async fileParts(files: Shipment[], ro: boolean) {
    if (!files.length) return;
    const ids = files.map((s) => s.id);
    await this.rows("docs", "shipment = any($1)", [ids], ro);
    // company papers and appointments sit on files without belonging to one
    const refs = files.flatMap((s) => [...s.docs, ...s.checklist.map((i) => i.doc).filter((d): d is string => !!d)]).filter((d) => !this.st.docs[d]);
    if (refs.length) await this.rows("docs", "id = any($1)", [[...new Set(refs)]], ro);
    if (ro) return;
    await this.rows("requests", "shipment = any($1)", [ids]);
    await this.rows("reviews", "shipment = any($1)", [ids]);
    await this.rows("bankSets", "shipment = any($1)", [ids]);
    const importers = [...new Set(files.map((s) => s.importer))];
    await this.rows("mandates", "importer = any($1)", [importers]);
    await this.rows("papers", "org = any($1)", [importers]);
    const orgs = files.flatMap((s) => [
      ...[s.importer, s.exporter, s.forwarder, s.agent, s.broker, s.line, s.bank, s.bankHold?.bank, s.awaitingBroker, s.createdBy, s.bl?.issuer, s.bl?.shipper, s.bl?.consignee, s.clearance?.by, s.brokerLeft?.org].filter((x): x is string => !!x),
      ...Object.keys(s.agencies ?? {}),
    ]);
    // (an eBL's carrier and holder too: its surrender goes to the carrier where its agent isn't on Sila, parties.ts surrenderee)
    const fromDocs = Object.values(this.st.docs).flatMap((d) => [d.issuer, d.submittedBy, d.holder, d.consignee, d.ebl?.carrier, d.ebl?.holder].filter((x): x is string => !!x));
    const fromRequests = this.st.requests.flatMap((r) => [r.from, r.to]);
    const fromMandates = this.st.mandates.flatMap((m) => [m.importer, m.broker]);
    const fromSets = (this.st.bankSets ?? []).flatMap((x) => [x.org, x.to, x.via].filter((o): o is string => !!o));
    await this.orgs([...orgs, ...fromDocs, ...fromRequests, ...fromMandates, ...fromSets]);
    await this.related(files);
  }

  /** Other files with the same number on a paper issued for one consignment: the reuse check compares against them; and
   * other files under the same letter of credit, whose invoices draw on it (read only). */
  async related(files: Shipment[]) {
    await this.relatedNumbers(numbersOn(this.st, files));
  }

  async relatedNumbers(all: string[]) {
    const fresh = [...new Set(all.filter((n) => !this.numbers.has(n)))];
    if (!fresh.length) return;
    for (const n of fresh) this.numbers.add(n);
    const refsOf = (kind: string) => [...new Set(fresh.filter((n) => n.startsWith(`${kind}:`)).map((n) => n.slice(kind.length + 1)))];
    for (const [types, refs, read] of [[ONCE, refsOf("once"), ONCE], [["LC"], refsOf("credit"), ["LC", "INV"]]] as const) {
      if (!refs.length) continue;
      const { rows } = await this.q.query<{ shipment: string }>(`select distinct shipment from docs where type = any($1) and ${REF} = any($2) and shipment is not null`, [types, refs]);
      const others = rows.map((r) => r.shipment).filter((id) => !this.files.has(id));
      if (!others.length) continue;
      const loaded = await this.rows("shipments", "id = any($1)", [others], true);
      for (const r of loaded) { this.files.add(r.id); if (read === ONCE) this.twinFiles.add(r.id); }
      await this.rows("docs", "shipment = any($1) and type = any($2)", [others, read], true);
    }
  }

  /** The numbers on the command's files after it ran that have no other files loaded yet. */
  missingNumbers(st: State): string[] {
    return numbersOn(st, st.shipments).filter((n) => !this.numbers.has(n));
  }

  async load(need: Need, actor: { org: string; person: string } | null) {
    // a company found or made by its e-mail (a supplier invited, a bank, a carrier or a brokerage named by its address):
    // one command at a time for an address, so that two naming it at the same moment find one company, not make two
    const emails = [need.orgEmail, ...(need.partyEmails ?? []).map((p) => p.email)].filter((x): x is string => !!x).map((x) => x.trim().toLowerCase());
    for (const e of [...new Set(emails)].sort()) await this.q.query("select pg_advisory_xact_lock(hashtext($1))", [`party-email:${e}`]);
    await this.base();
    if (actor?.org) await this.orgs([actor.org]);
    // a company Sila hasn't verified acts on nothing until it is: whether its papers are in decides what it is told
    const o = actor?.org ? this.st.orgs[actor.org] : undefined;
    if (o && registersPapers(o) && o.verified !== "verified") {
      const papers = await this.rows("papers", "org = $1", [o.id]);
      const docs = papers.map((r) => (r.data as { doc: string }).doc).filter((d) => d && !this.st.docs[d]);
      if (docs.length) await this.rows("docs", "id = any($1)", [docs]);
    }
    if (need.orgs?.length) await this.orgs(need.orgs);
    if (need.files?.length) await this.loadFiles(need.files);
    for (const f of need.filesWhere ?? []) await this.filesWhere(f.where, f.params, f.readonly);
    // the appointments, and the companies on their other side with their people (who is told of an answer, or of a
    // brokerage now on Sila)
    if (need.mandatesOf?.length) {
      const ms = await this.rows("mandates", "importer = any($1) or broker = any($1)", [need.mandatesOf]);
      await this.orgs(ms.flatMap((m) => { const d = m.data as { importer?: string; broker?: string }; return [d.importer ?? "", d.broker ?? ""]; }));
    }
    // (with the companies on both sides: what is recorded on one names the other, QA RL-07)
    if (need.mandates?.length) {
      const ms = await this.rows("mandates", "id = any($1)", [need.mandates]);
      await this.orgs(ms.flatMap((m) => { const d = m.data as { importer?: string; broker?: string }; return [d.importer ?? "", d.broker ?? ""]; }));
    }
    if (need.papersOf?.length) await this.rows("papers", "org = any($1)", [need.papersOf]);
    for (const org of [...new Set(need.billingOf ?? [])].sort()) await this.q.query("select pg_advisory_xact_lock(hashtextextended($1, 0))", [`billing:${org}`]);
    if (need.billingOf?.length) await this.rows("billing", "org = any($1)", [need.billingOf]);
    if (need.invoices?.length) {
      const inv = await this.rows("billing", "id = any($1) or invoice = any($1)", [need.invoices]);
      const orgs = [...new Set(inv.map((r) => (r.data as { org: string }).org))];
      for (const org of orgs.sort()) await this.q.query("select pg_advisory_xact_lock(hashtextextended($1, 0))", [`billing:${org}`]);
      // (the company's whole journal: the balance its e-mail states)
      if (orgs.length) await this.rows("billing", "org = any($1)", [orgs]);
      await this.orgs(orgs);
    }
    if (need.regChanges?.length) await this.rows("regChanges", "id = any($1)", [need.regChanges]);
    if (need.briefsOf) {
      await this.rows("briefs", "post = $1", [need.briefsOf]);
      await this.orgs((await this.q.query<{ id: string }>("select id from orgs where kind = 'customs'")).rows.map((r) => r.id));
    }
    if (need.verificationsOf?.length) await this.rows("verifications", "org = any($1)", [need.verificationsOf]);
    if (need.verifications?.length) await this.rows("verifications", "id = any($1)", [need.verifications]);
    if (need.people?.length) await this.rows("people", "id = any($1)", [need.people]);
    if (need.colleaguesOf?.length) {
      const rows = await this.rows("people", "id = any($1)", [need.colleaguesOf]);
      await this.orgs(rows.map((r) => (r.data as { org: string }).org));
    }
    if (need.reviews?.length) {
      const rows = await this.rows("reviews", "id = any($1)", [need.reviews]);
      await this.loadFiles(rows.map((r) => (r.data as { shipment: string }).shipment));
    }
    if (need.noticesFor) await this.rows("notices", "org = $1 and ws = $2 and not read", [need.noticesFor.org, need.noticesFor.ws]);
    if (need.digests) {
      const people = await this.rows("people", "not \"left\" and email is not null", []);
      await this.orgs([...new Set(people.map((r) => (r.data as { org: string }).org))]);
      // the newest unread of each recipient's (an e-mail lists twelve and says how many more), never every one there is
      await this.rows("notices", `id in (select id from (select id, row_number() over (partition by org, ws, person, post order by at desc) as rn
        from notices where not read and at > now() - make_interval(days => $1)) x where rn <= 50)`, [DIGEST_DAYS]);
      // news whose e-mail never went (held by the hour's limit, too late, refused) isn't "e-mailed": the day's e-mail tells it (A5-05)
      const unsent = new Set((await this.q.query<{ id: string }>(`select m.data->>'notice' as id from outbox o join mails m on m.id = o.ref where o.kind = 'mail' and m.data ? 'notice'
        and (o.status in ('expired', 'failed') or (o.status = 'held' and o.payload->>'held' <> 'same'))`, [])).rows.map((r) => r.id));
      for (const n of this.st.notices) if (unsent.has(n.id)) delete n.mailed;
      await this.filesWhere("shared and not cancelled and eta > now() - interval '1 day' and eta < now() + interval '31 days'", []);
      // each person's own work leads their e-mail (the owner, 7 November): the files with a document owed due by the end
      // of the day, or goods arriving today, and the files the news is about, to tell whose each is (actions.ts ownFile)
      await this.filesWhere(`not cancelled and decl_state not in ${FILED} and ((eta > now() - interval '1 day' and eta < now() + interval '2 days')
        or exists (select 1 from jsonb_array_elements(data->'checklist') i where i->>'state' in ('to_submit', 'needs_correction') and i ? 'dueAt' and (i->>'dueAt')::timestamptz < now() + interval '1 day'))`, []);
      const about = [...new Set(this.st.notices.map((n) => /[?&]id=([^&#]+)/.exec(n.href)?.[1]).filter((x): x is string => !!x).map(decodeURIComponent))];
      if (about.length) await this.loadFiles(about.filter((id) => !this.files.has(id)));
    }
    if (need.messagesTo) await this.rows("messages", "to_org = $1 and from_org = $2 and not (data->>'read')::boolean", [need.messagesTo.to, need.messagesTo.from]);
    if (need.messagesAbout) await this.rows("messages", "shipment = $1 and (from_org = $2 or to_org = $2)", [need.messagesAbout.shipment, need.messagesAbout.org]);
    if (need.requestTokenPlain) await this.rows("requests", "token_hash = $1", [sha256(need.requestTokenPlain)]);
    if (need.requestsTo?.length) {
      const sent = await this.rows("requests", "data->>'to' = any($1)", [need.requestsTo], true);
      await this.orgs(sent.map((r) => (r.data as { from: string }).from));
    }
    if (need.trailOf) {
      await this.rows("mails", "shipment = $1", [need.trailOf]);
      await this.rows("messages", "shipment = $1", [need.trailOf]);
      await this.rows("notices", "data->>'href' like '%id=' || $1 || '%' or data->'title'->>'en' like '%' || $1 || '%' or data->'body'->>'en' like '%' || $1 || '%'", [need.trailOf]);
    }
    if (need.trailOfFiles && this.files.size) {
      const ids = [...this.files];
      await this.rows("mails", "shipment = any($1)", [ids]);
      await this.rows("messages", "shipment = any($1)", [ids]);
      await this.rows("notices", "exists (select 1 from unnest($1::text[]) f(id) where data->>'href' like '%id=' || f.id || '%' or data->'title'->>'en' like '%' || f.id || '%' or data->'body'->>'en' like '%' || f.id || '%')", [ids]);
    }
    if (need.orgEmail) {
      // the company at that address, or the one someone working there has it as their own (a colleague named for a file)
      const found = await this.rows("orgs", "kind = 'trading' and (lower(email) = lower($1) or id in (select org from people where lower(email) = lower($1) and not \"left\"))", [need.orgEmail]);
      await this.orgs(found.map((r) => r.id));
    }
    const docRows = [
      ...(need.docs?.length ? await this.rows("docs", "id = any($1)", [need.docs]) : []),
      ...(await Promise.all((need.docsWhere ?? []).map((w) => this.rows("docs", w.where, w.params)))).flat(),
    ];
    const onFiles = docRows.map((r) => (r.data as { shipment?: string }).shipment).filter((x): x is string => !!x);
    if (onFiles.length) await this.loadFiles([...new Set(onFiles)]);
    if (docRows.length) await this.orgs(docRows.flatMap((r) => { const d = r.data as { issuer?: string; submittedBy?: string; ebl?: { holder?: string; carrier?: string } }; return [d.issuer, d.submittedBy, d.ebl?.holder, d.ebl?.carrier].filter((x): x is string => !!x); }));
    for (const id of need.twinsOf ?? []) await this.twins(id);
    if (need.twinsBy?.length) await this.twinsBy(need.twinsBy);
    if (need.orgsByInn) await this.orgs((await this.q.query<{ id: string }>("select id from orgs where kind = 'trading' and data->'ids'->>'customsCode' = $1", [need.orgsByInn])).rows.map((r) => r.id));
    if (need.kybOrgs) {
      const kyb = (await this.q.query<{ id: string }>("select id from orgs where data ? 'kyb'")).rows.map((r) => r.id);
      await this.orgs(kyb);
      // their verifications: one verified over lines still to be checked goes back to Sila's reviewer
      await this.rows("verifications", "org = any($1)", [kyb]);
      // the files they are on, for what a refusal shows there, and the requests that carry their links
      for (const id of Object.keys(this.st.orgs).filter((x) => this.st.orgs[x].kyb)) await this.filesWhere("$1 = any(parties)", [id]);
    }
    if (need.carrierCode) await this.orgs((await this.rows("orgs", "kind = 'carrier' and data->'carrier'->>'code' = $1", [need.carrierCode])).map((r) => r.id));
    for (const p of need.partyEmails ?? []) {
      const found = await this.rows("orgs", "kind = $1 and lower(email) = lower($2)", [p.kind, p.email]);
      // a brokerage on Sila is also found by the e-mail of someone working there
      const at = p.kind === "broker" ? (await this.q.query<{ org: string }>("select org from people where lower(email) = lower($1) and not \"left\"", [p.email])).rows.map((r) => r.org) : [];
      await this.orgs([...found.map((r) => r.id), ...at]);
    }
    if (need.requestTokenPlain) {
      const req = this.st.requests[0];
      if (req) await this.orgs([req.from, req.to]);
    }
    if (need.verificationFiles) {
      for (const v of this.st.verifications) {
        await this.orgs([v.org]);
        if (v.person) continue;
        await this.filesWhere("$1 = any(parties)", [v.org]);
        // what the decision weighs: the company's papers, and the companies holding its numbers or its name
        await this.rows("papers", "org = $1", [v.org]);
        await this.twins(v.org);
        // a brokerage verified is asked the appointments its clients signed meanwhile, with the files waiting on it
        // (actions.ts settled): the appointments, the clients with their people, and those files
        const ms = await this.rows("mandates", "broker = $1", [v.org]);
        await this.orgs(ms.map((m) => (m.data as { importer: string }).importer));
        await this.filesWhere("awaiting_broker = $1", [v.org]);
      }
    }
    // the documents company papers and appointments point at (a new file attaches them; checks read them)
    const paperDocs = [...this.st.papers.map((p) => p.doc), ...this.st.mandates.map((m) => m.doc)].filter((d): d is string => !!d && !this.st.docs[d]);
    if (paperDocs.length) await this.rows("docs", "id = any($1)", [[...new Set(paperDocs)]]);
    // verifications a person's power-of-attorney check points at (removing the person drops a pending one)
    const checking = Object.values(this.st.people).map((p) => p.checking).filter((x): x is string => !!x);
    if (checking.length) await this.rows("verifications", "id = any($1)", [checking]);
  }
}
