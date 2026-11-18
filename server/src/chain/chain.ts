import { createHash, createHmac } from "node:crypto";
import type { Pool, PoolClient } from "pg";
import { BaseError, ContractFunctionRevertedError, keccak256, parseGwei, stringToHex, type Address, type Hex, type LocalAccount } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { deliveryActs, titleMoves, type TitleMove } from "@core/deliveries";
import type { Shipment } from "@core/types";
import type { Config } from "../config";
import type { Q } from "../db/q";
import { Slice } from "../core/slice";
import { anchoringFrom, clients, LOCK, type Anchoring } from "../ledger/anchor";
import { DELIVERIES_TYPES, ISSUE_TYPES, MOVE_TYPES, SILA_DOCUMENTS_ABI, SILA_TITLES_ABI } from "./abi";
import { OPERATOR } from "@core/gov";
import { isEbl } from "@core/bills";
import { releasesOf } from "@core/engine";

// Every delivery of a document, and every move of an eBL's title, on the public chain (docs/adr/0022), the way CargoX
// records its own: one token per document per recipient (SilaDocuments), one per eBL moved only by its holder
// (SilaTitles). Each round: the files that changed are read with the rule that decides who sees what, and what reached a
// company since is queued as an act; the companies on it are registered with their keys; each act is signed by the
// sending company's key (EIP-712) and sent by Sila's relayer, which pays. A restart never sends twice: an act whose
// receipt was lost is found on chain. As on CargoX, each person signs with their own key, approved for their company
// while they are on its team and disabled on chain once they leave it; what Sila does on a company's behalf, with no
// person acting, is signed by the company's own key. Keys are derived from a seed here; production holds them in the HSM.

/**
 * Recording, with no chain yet: every delivery and title move is queued as the act it will be on chain, with the
 * companies' inboxes and the acting person's key worked out from the seed. Publishing (a `Chain`) plugs in later: a
 * network, a funded key and the contracts, and the whole backlog goes on chain in order (docs/adr/0022).
 */
export type Records = { seed: Buffer; files: number };
export type Chain = Records & { a: Anchoring; documents: Address; titles?: Address; perTx: number };
type Log = { info: (o: object, m: string) => void; warn: (o: object, m: string) => void; error?: (o: object, m: string) => void };

/** The seed every company's and person's key comes from: 32 bytes in hex, or the SHA-256 of a long random secret. */
export const seedFrom = (s: string) => (/^0x[0-9a-fA-F]{64}$/.test(s) ? Buffer.from(s.slice(2), "hex") : createHash("sha256").update(`sila:chain-seed:${s}`).digest());

export function recordsFrom(c: Config): Records | null {
  return c.CHAIN_KEY_SEED ? { seed: seedFrom(c.CHAIN_KEY_SEED), files: 50 } : null;
}

export function chainFrom(c: Config): Chain | null {
  const a = anchoringFrom(c), r = recordsFrom(c);
  if (!a || !r || !c.CHAIN_DOCUMENTS) return null;
  return { ...r, a, documents: c.CHAIN_DOCUMENTS as Address, titles: c.CHAIN_TITLES as Address | undefined, perTx: 60 };
}

// ------------------------------------------------------------------ keys, ids and digests

const N = 0xfffffffffffffffffffffffffffffffebaaedce6af48a03bbfd25e8cd0364141n;
const derive = (seed: Buffer, what: string, org: string): Hex => {
  for (let i = 0; ; i++) {
    const k = createHmac("sha256", seed).update(`sila:${what}:${org}:${i}`).digest("hex");
    const n = BigInt(`0x${k}`);
    if (n > 0n && n < N) return `0x${k}`;
  }
};

/** A company's inbox (the address its tokens are held at) and the key that signs for it. */
export function companyKeys(seed: Buffer, org: string): { inbox: Address; signer: LocalAccount } {
  return { inbox: privateKeyToAccount(derive(seed, "inbox", org)).address, signer: privateKeyToAccount(derive(seed, "key", org)) };
}

/** A person's own key, signing for their company while they are on its team (org ids hold no "/"). */
export const personKey = (seed: Buffer, org: string, person: string): LocalAccount => privateKeyToAccount(derive(seed, "key", `${org}/${person}`));

/** A document's id on chain: Sila's id, hashed (nothing readable). */
export const docId = (id: string): Hex => keccak256(stringToHex(`sila:doc:${id}`));
/** An eBL's stay on Sila: issued here, or each arrival from another platform. */
export const blId = (stay: string): Hex => keccak256(stringToHex(`sila:ebl:${stay}`));
/** The file's SHA-256 (a document's fingerprint is one), or the SHA-256 of what Sila recorded when there was no file. */
export const digestOf = (fp: string): Hex => (/^[0-9a-f]{64}$/i.test(fp) ? `0x${fp.toLowerCase()}` : `0x${createHash("sha256").update(fp).digest("hex")}`);
/** What the public chain carries for a document: never the file's own SHA-256 (the key to its details on Sila's
 *  verifier), but SHA-256("sila:chain:doc:v1" || SHA-256(file)), which whoever holds the file can still work out. */
export const chainDigest = (fp: string): Hex => `0x${createHash("sha256").update("sila:chain:doc:v1").update(Buffer.from(digestOf(fp).slice(2), "hex")).digest("hex")}`;
const docType = (t: string): Hex => stringToHex(t, { size: 16 });
const ZERO = "0x0000000000000000000000000000000000000000" as Address;
const ZERO32 = `0x${"0".repeat(64)}` as Hex;

// ------------------------------------------------------------------ the round

/** A round with no chain connected: what's new on the files is recorded, to be published once one is. */
export async function recordRound(pool: Pool, r: Records): Promise<{ queued: number } | null> {
  const lock: PoolClient = await pool.connect();
  try {
    if (!(await lock.query<{ ok: boolean }>("select pg_try_advisory_lock($1) as ok", [LOCK])).rows[0].ok) return null;
    try { return { queued: await queue(pool, r) }; }
    finally { await lock.query("select pg_advisory_unlock($1)", [LOCK]); }
  } finally { lock.release(); }
}

/** One round: queue what's new, register the companies, send the waiting acts. Skipped while another instance (or
 * anchoring) holds the key. */
export async function chainRound(pool: Pool, ch: Chain, log?: Log): Promise<{ queued: number; sent: number; failed: number } | null> {
  const lock: PoolClient = await pool.connect();
  try {
    if (!(await lock.query<{ ok: boolean }>("select pg_try_advisory_lock($1) as ok", [LOCK])).rows[0].ok) return null;
    try {
      const queued = await queue(pool, ch);
      const { pub } = clients(ch.a);
      if (ch.a.maxFeeGwei !== undefined) {
        const fees = await pub.estimateFeesPerGas();
        if ((fees.maxFeePerGas ?? 0n) > parseGwei(String(ch.a.maxFeeGwei))) { log?.warn({ maxFeePerGas: String(fees.maxFeePerGas) }, "chain round waits: gas above the cap"); return { queued, sent: 0, failed: 0 }; }
      }
      await recover(pool, ch);
      await retireKeys(pool, ch, log);
      const d = await sendDeliveries(pool, ch, log);
      const t = ch.titles ? await sendTitles(pool, ch, log) : { sent: 0, failed: 0 };
      return { queued, sent: d.sent + t.sent, failed: d.failed + t.failed };
    } finally { await lock.query("select pg_advisory_unlock($1)", [LOCK]); }
  } finally { lock.release(); }
}

type ActRow = { id: string; kind: string; shipment: string; ref: string; from_org: string; by_person: string | null; payload: Payload; state: string; tx: string | null };
type DeliveryPayload = { deliveries: { doc: string; to: string; digest: Hex; type: string }[] };
type TitlePayload = { move: TitleMove; digest?: Hex };
type Payload = DeliveryPayload | TitlePayload;

/** The files that changed since they were last read: what reached a company, and each eBL step, queued as acts. */
async function queue(pool: Pool, ch: Records): Promise<number> {
  const { rows } = await pool.query<{ id: string; v: string }>(`
    select s.id, (s.version + coalesce((select sum(d.version) from docs d where d.shipment = s.id), 0))::bigint as v
    from shipments s left join chain_files f on f.shipment = s.id
    where f.seen is distinct from (s.version + coalesce((select sum(d.version) from docs d where d.shipment = s.id), 0))
    order by s.updated_at limit $1`, [ch.files]);
  let n = 0;
  for (const f of rows) {
    const sl = new Slice(pool as unknown as Q);
    await sl.base();
    await sl.loadFiles([f.id]);
    const s = sl.st.shipments.find((x) => x.id === f.id) as Shipment;
    // the companies a release names may not be on the file's own list (customs, an agency, a bank)
    await sl.orgs(releasesOf(s).flatMap((r) => r.to));
    const st = sl.st;
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      for (const act of deliveryActs(st, s)) {
        const fresh: DeliveryPayload["deliveries"] = [];
        for (const x of act.deliveries) {
          const d = st.docs[x.doc];
          if (!d?.fingerprint) continue;
          const token = tokenOf(ch, x.doc, act.from, x.to);
          if ((await client.query("select 1 from chain_tokens where token = $1", [token])).rowCount) continue;
          fresh.push({ doc: x.doc, to: x.to, digest: chainDigest(d.fingerprint), type: d.type });
        }
        if (!fresh.length) continue;
        // an act that reached more companies later (the importer appointed a broker) is sent again with the new ones
        const k = (await client.query("select count(*)::int as k from chain_acts where kind = 'delivery' and (ref = $1 or ref like $1 || '#%')", [act.id])).rows[0].k as number;
        const id = `dl:${act.id}${k ? `#${k}` : ""}`;
        await client.query("insert into chain_acts (id, kind, shipment, ref, from_org, by_person, payload) values ($1, 'delivery', $2, $3, $4, $5, $6)",
          [id, s.id, k ? `${act.id}#${k}` : act.id, act.from, act.by, { deliveries: fresh }]);
        for (const x of fresh) await client.query("insert into chain_tokens (token, act, doc, from_org, to_org, digest) values ($1, $2, $3, $4, $5, $6)",
          [tokenOf(ch, x.doc, act.from, x.to), id, x.doc, act.from, x.to, x.digest]);
        n++;
      }
      for (const id of s.docs.filter((x) => isEbl(st.docs[x]))) {
        for (const m of titleMoves(st, s, id)) {
          const r = await client.query("insert into chain_acts (id, kind, shipment, ref, from_org, by_person, payload) values ($1, 'title', $2, $3, $4, $5, $6) on conflict do nothing",
            [`tt:${m.key}`, s.id, m.key, m.kind === "move" ? m.by : m.kind === "issue" ? m.carrier : OPERATOR, m.kind === "arrive" ? null : m.person ?? null,
              { move: m, ...(m.kind !== "move" || m.amended ? { digest: chainDigest(st.docs[id].fingerprint) } : {}) }]);
          n += r.rowCount ?? 0;
        }
      }
      await client.query("insert into chain_files (shipment, seen) values ($1, $2) on conflict (shipment) do update set seen = $2", [f.id, f.v]);
      await client.query("COMMIT");
    } catch (e) { await client.query("ROLLBACK").catch(() => {}); throw e; }
    finally { client.release(); }
  }
  return n;
}

/** The token a delivery makes (SilaDocuments.tokenIdOf), as a decimal string. */
function tokenOf(ch: Records, doc: string, from: string, to: string): string {
  const { inbox: f } = companyKeys(ch.seed, from), { inbox: t } = companyKeys(ch.seed, to);
  return BigInt(keccak256(`0x${docId(doc).slice(2)}${f.slice(2).toLowerCase().padStart(64, "0")}${t.slice(2).toLowerCase().padStart(64, "0")}`)).toString();
}

/** Acts sent before a restart: done if the chain has them, back to waiting if not. */
async function recover(pool: Pool, ch: Chain) {
  const { pub } = clients(ch.a);
  const { rows } = await pool.query<ActRow>("select * from chain_acts where state = 'sent' order by seq");
  for (const r of rows) {
    const receipt = r.tx ? await pub.getTransactionReceipt({ hash: r.tx as Hex }).catch(() => null) : null;
    if (receipt?.status === "success") await done(pool, [r.id], r.tx as Hex, receipt.blockNumber);
    else await pool.query("update chain_acts set state = 'pending', tx = null where id = $1", [r.id]);
  }
}

async function done(pool: Pool, ids: string[], tx: Hex, block: bigint) {
  await pool.query("update chain_acts set state = 'done', tx = $2, block = $3, error = null, done_at = now() where id = any($1)", [ids, tx, Number(block)]);
}

/** Register the companies on chain (their inbox, and their key) that aren't yet. */
async function ensureCompanies(pool: Pool, ch: Chain, orgs: string[]) {
  const { pub, wallet } = clients(ch.a);
  for (const org of [...new Set(orgs)]) {
    if ((await pool.query("select 1 from chain_companies where org = $1 and state = 'registered'", [org])).rowCount) continue;
    const { inbox, signer } = companyKeys(ch.seed, org);
    await pool.query("insert into chain_companies (org, inbox, signer) values ($1, $2, $3) on conflict (org) do nothing", [org, inbox, signer.address]);
    let tx: Hex | undefined;
    if (!(await pub.readContract({ address: ch.documents, abi: SILA_DOCUMENTS_ABI, functionName: "registered", args: [inbox] }))) {
      tx = await wallet.writeContract({ address: ch.documents, abi: SILA_DOCUMENTS_ABI, functionName: "register", args: [inbox] });
      await pub.waitForTransactionReceipt({ hash: tx, confirmations: ch.a.confirmations });
    }
    if ((await pub.readContract({ address: ch.documents, abi: SILA_DOCUMENTS_ABI, functionName: "companyOf", args: [signer.address] })).toLowerCase() !== inbox.toLowerCase()) {
      tx = await wallet.writeContract({ address: ch.documents, abi: SILA_DOCUMENTS_ABI, functionName: "approveKey", args: [inbox, signer.address] });
      await pub.waitForTransactionReceipt({ hash: tx, confirmations: ch.a.confirmations });
    }
    await pool.query("update chain_companies set state = 'registered', tx = coalesce($2, tx), at = now() where org = $1", [org, tx ?? null]);
  }
}

/**
 * The key that signs a company's act: the acting person's own while they are on the company's team (approved on chain
 * the first time it signs), the company's own when no person acted or the person has left since.
 */
async function signerFor(pool: Pool, ch: Chain, org: string, person?: string | null): Promise<LocalAccount> {
  if (!person || !(await pool.query("select 1 from people where id = $1 and org = $2 and not \"left\"", [person, org])).rowCount) return companyKeys(ch.seed, org).signer;
  const key = personKey(ch.seed, org, person);
  if ((await pool.query("select 1 from chain_keys where signer = $1 and state = 'approved'", [key.address])).rowCount) return key;
  await ensureCompanies(pool, ch, [org]);
  const { pub, wallet } = clients(ch.a);
  const { inbox } = companyKeys(ch.seed, org);
  await pool.query("insert into chain_keys (signer, org, person) values ($1, $2, $3) on conflict (signer) do update set state = 'new', at = now()", [key.address, org, person]);
  let tx: Hex | null = null;
  if ((await pub.readContract({ address: ch.documents, abi: SILA_DOCUMENTS_ABI, functionName: "companyOf", args: [key.address] })).toLowerCase() !== inbox.toLowerCase()) {
    tx = await wallet.writeContract({ address: ch.documents, abi: SILA_DOCUMENTS_ABI, functionName: "approveKey", args: [inbox, key.address] });
    await pub.waitForTransactionReceipt({ hash: tx, confirmations: ch.a.confirmations });
  }
  await pool.query("update chain_keys set state = 'approved', tx = coalesce($2, tx), at = now() where signer = $1", [key.address, tx]);
  return key;
}

/** The keys of people who left their company's team (or moved to another): disabled on chain, so they sign nothing more. */
async function retireKeys(pool: Pool, ch: Chain, log?: Log) {
  const { rows } = await pool.query<{ signer: Address; org: string; person: string }>(`
    select k.signer, k.org, k.person from chain_keys k left join people p on p.id = k.person
    where k.state = 'approved' and (p.id is null or p."left" or p.org <> k.org)`);
  if (!rows.length) return;
  const { pub, wallet } = clients(ch.a);
  for (const k of rows) {
    let tx: Hex | null = null;
    if ((await pub.readContract({ address: ch.documents, abi: SILA_DOCUMENTS_ABI, functionName: "companyOf", args: [k.signer] })) !== ZERO) {
      tx = await wallet.writeContract({ address: ch.documents, abi: SILA_DOCUMENTS_ABI, functionName: "disableKey", args: [k.signer] });
      await pub.waitForTransactionReceipt({ hash: tx, confirmations: ch.a.confirmations });
    }
    await pool.query("update chain_keys set state = 'disabled', tx = coalesce($2, tx), at = now() where signer = $1", [k.signer, tx]);
    log?.info({ org: k.org, person: k.person, tx }, "key disabled on chain: the person left the team");
  }
}

const reason = (e: unknown) => {
  if (e instanceof BaseError) {
    const r = e.walk((x) => x instanceof ContractFunctionRevertedError) as ContractFunctionRevertedError | null;
    if (r?.data?.errorName) return `${r.data.errorName}(${(r.data.args ?? []).map(String).join(", ")})`;
    return e.shortMessage;
  }
  return (e as Error).message;
};

// ------------------------------------------------------------------ deliveries

async function sendDeliveries(pool: Pool, ch: Chain, log?: Log) {
  const { pub, wallet } = clients(ch.a);
  const { rows } = await pool.query<ActRow>("select * from chain_acts where kind = 'delivery' and state = 'pending' order by seq limit 500");
  if (!rows.length) return { sent: 0, failed: 0 };
  await ensureCompanies(pool, ch, rows.flatMap((r) => [r.from_org, ...(r.payload as DeliveryPayload).deliveries.map((x) => x.to)]));
  const deadline = BigInt(Math.floor(Date.now() / 1000) + 3600);
  const domain = { name: "SilaDocuments", version: "1", chainId: ch.a.chainId, verifyingContract: ch.documents } as const;
  type Signed = { row: ActRow; message: { from: Address; deliveries: { document: Hex; to: Address; digest: Hex; docType: Hex }[]; deadline: bigint }; signer: Address; sig: Hex };
  const ok: Signed[] = [];
  let failed = 0;
  for (const row of rows) {
    const { inbox } = companyKeys(ch.seed, row.from_org);
    const signer = await signerFor(pool, ch, row.from_org, row.by_person);
    const message = { from: inbox, deadline, deliveries: (row.payload as DeliveryPayload).deliveries.map((x) => ({ document: docId(x.doc), to: companyKeys(ch.seed, x.to).inbox, digest: x.digest, docType: docType(x.type) })) };
    const sig = await signer.signTypedData({ domain, types: DELIVERIES_TYPES, primaryType: "Deliveries", message });
    await pool.query("update chain_acts set signer = $2, signature = $3 where id = $1", [row.id, signer.address, sig]);
    // each act tried alone first: one the contract refuses waits with its reason, and doesn't hold the others back
    try {
      await pub.simulateContract({ account: ch.a.signer, address: ch.documents, abi: SILA_DOCUMENTS_ABI, functionName: "deliver", args: [message, signer.address, sig] });
      ok.push({ row, message, signer: signer.address, sig });
    } catch (e) {
      const why = reason(e);
      if (why.startsWith("AlreadyDelivered") && await allDelivered(pub, ch, message)) {
        // sent before a restart lost its receipt
        await pool.query("update chain_acts set state = 'done', error = null, done_at = now() where id = $1", [row.id]);
        continue;
      }
      await pool.query("update chain_acts set state = 'failed', error = $2 where id = $1", [row.id, why.slice(0, 500)]);
      log?.warn({ act: row.id, why }, "delivery refused on chain");
      failed++;
    }
  }
  let sent = 0;
  // in transactions of up to perTx deliveries
  for (let i = 0; i < ok.length;) {
    const group: Signed[] = [];
    let size = 0;
    while (i < ok.length && (group.length === 0 || size + ok[i].message.deliveries.length <= ch.perTx)) { size += ok[i].message.deliveries.length; group.push(ok[i++]); }
    const tx = await wallet.writeContract({ address: ch.documents, abi: SILA_DOCUMENTS_ABI, functionName: "deliverMany", args: [group.map((x) => x.message), group.map((x) => x.signer), group.map((x) => x.sig)] });
    await pool.query("update chain_acts set state = 'sent', tx = $2 where id = any($1)", [group.map((x) => x.row.id), tx]);
    const receipt = await pub.waitForTransactionReceipt({ hash: tx, confirmations: ch.a.confirmations });
    if (receipt.status !== "success") {
      await pool.query("update chain_acts set state = 'pending', tx = null where id = any($1)", [group.map((x) => x.row.id)]);
      throw new Error(`deliveries: the transaction ${tx} reverted`);
    }
    await done(pool, group.map((x) => x.row.id), tx, receipt.blockNumber);
    log?.info({ tx, acts: group.length, deliveries: size, gas: Number(receipt.gasUsed) }, "deliveries on chain");
    sent += group.length;
  }
  return { sent, failed };
}

async function allDelivered(pub: ReturnType<typeof clients>["pub"], ch: Chain, m: { from: Address; deliveries: { document: Hex; to: Address }[] }) {
  for (const x of m.deliveries) {
    const id = await pub.readContract({ address: ch.documents, abi: SILA_DOCUMENTS_ABI, functionName: "tokenIdOf", args: [x.document, m.from, x.to] });
    const owner = await pub.readContract({ address: ch.documents, abi: SILA_DOCUMENTS_ABI, functionName: "ownerOf", args: [id] }).catch(() => ZERO);
    if (owner.toLowerCase() !== x.to.toLowerCase()) return false;
  }
  return true;
}

// ------------------------------------------------------------------ eBL titles

/** One move per eBL per round, in order: each signature names the move it is, so the next waits for the last. */
async function sendTitles(pool: Pool, ch: Chain, log?: Log) {
  const titles = ch.titles!;
  const { pub, wallet } = clients(ch.a);
  const { rows } = await pool.query<ActRow>(`
    select distinct on (payload->'move'->>'stay') * from chain_acts
    where kind = 'title' and state <> 'done' order by payload->'move'->>'stay', seq`);
  const todo = rows.filter((r) => r.state === "pending");
  if (!todo.length) return { sent: 0, failed: 0 };
  await ensureCompanies(pool, ch, todo.flatMap((r) => {
    const m = (r.payload as TitlePayload).move;
    return m.kind === "move" ? [m.by, ...(m.to ? [m.to] : [])] : [m.carrier, m.to];
  }));
  const deadline = BigInt(Math.floor(Date.now() / 1000) + 3600);
  const domain = { name: "SilaTitles", version: "1", chainId: ch.a.chainId, verifyingContract: titles } as const;
  let sent = 0, failed = 0;
  for (const row of todo) {
    const { move: m, digest } = row.payload as TitlePayload;
    const tokenId = await pub.readContract({ address: titles, abi: SILA_TITLES_ABI, functionName: "tokenIdOf", args: [blId(m.stay)] });
    try {
      let tx: Hex;
      if (m.kind === "issue") {
        const carrier = companyKeys(ch.seed, m.carrier).inbox, to = companyKeys(ch.seed, m.to).inbox;
        const signer = await signerFor(pool, ch, m.carrier, row.by_person);
        const sig = await signer.signTypedData({ domain, types: ISSUE_TYPES, primaryType: "Issue", message: { bl: blId(m.stay), carrier, to, digest: digest!, deadline } });
        await pool.query("update chain_acts set signer = $2, signature = $3 where id = $1", [row.id, signer.address, sig]);
        const args = [blId(m.stay), carrier, to, digest!, deadline, signer.address, sig] as const;
        await pub.simulateContract({ account: ch.a.signer, address: titles, abi: SILA_TITLES_ABI, functionName: "issue", args });
        tx = await wallet.writeContract({ address: titles, abi: SILA_TITLES_ABI, functionName: "issue", args });
      } else if (m.kind === "arrive") {
        const args = [blId(m.stay), companyKeys(ch.seed, m.carrier).inbox, companyKeys(ch.seed, m.to).inbox, digest!, keccak256(stringToHex(`sila:platform:${m.platform}`))] as const;
        await pub.simulateContract({ account: ch.a.signer, address: titles, abi: SILA_TITLES_ABI, functionName: "arrive", args });
        tx = await wallet.writeContract({ address: titles, abi: SILA_TITLES_ABI, functionName: "arrive", args });
      } else {
        const [t] = await pub.readContract({ address: titles, abi: SILA_TITLES_ABI, functionName: "titleOf", args: [tokenId] });
        const signer = await signerFor(pool, ch, m.by, row.by_person);
        const data = m.amended ? digest! : m.platform ? keccak256(stringToHex(`sila:platform:${m.platform}`)) : ZERO32;
        const message = { tokenId, action: keccak256(stringToHex(m.action)), to: m.to ? companyKeys(ch.seed, m.to).inbox : ZERO, data, moves: t.moves, deadline };
        const sig = await signer.signTypedData({ domain, types: MOVE_TYPES, primaryType: "Move", message });
        await pool.query("update chain_acts set signer = $2, signature = $3 where id = $1", [row.id, signer.address, sig]);
        await pub.simulateContract({ account: ch.a.signer, address: titles, abi: SILA_TITLES_ABI, functionName: "move", args: [message, signer.address, sig] });
        tx = await wallet.writeContract({ address: titles, abi: SILA_TITLES_ABI, functionName: "move", args: [message, signer.address, sig] });
      }
      await pool.query("update chain_acts set state = 'sent', tx = $2 where id = $1", [row.id, tx]);
      const receipt = await pub.waitForTransactionReceipt({ hash: tx, confirmations: ch.a.confirmations });
      if (receipt.status !== "success") throw new Error(`the transaction ${tx} reverted`);
      await done(pool, [row.id], tx, receipt.blockNumber);
      log?.info({ act: row.id, tx, gas: Number(receipt.gasUsed) }, "eBL title on chain");
      sent++;
    } catch (e) {
      const why = reason(e);
      // issued or arrived before a restart lost its receipt
      if ((m.kind === "issue" || m.kind === "arrive") && why.startsWith("AlreadyIssued")) { await pool.query("update chain_acts set state = 'done', error = null, done_at = now() where id = $1", [row.id]); continue; }
      await pool.query("update chain_acts set state = 'failed', error = $2 where id = $1", [row.id, why.slice(0, 500)]);
      log?.warn({ act: row.id, why }, "eBL title move refused on chain");
      failed++;
    }
  }
  return { sent, failed };
}
