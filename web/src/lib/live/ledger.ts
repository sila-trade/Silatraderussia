"use client";
import { sha256 } from "@noble/hashes/sha2.js";
import { checkOnChain, httpRpc, installSha256, verifyBundle, verifyChain, type ChainCheck, type Check, type EventBody, type ProofBundle } from "@/lib/ledger";
import { api } from "./api";

// The verifier in the browser: the same ledger code the server runs, with an audited SHA-256, and the chain asked
// directly through a public node, never through Sila.

installSha256((d) => sha256(d));

export type Pending = { pending: true; event: ProofBundle["event"] };
/** `registered`: the ledger records the file; its proof (`bundle`) only for whoever sees the file's history */
export type Proven = { bundle: ProofBundle | null; pending: boolean; registered: boolean; checks: Check[]; chain: ChainCheck | null; explorer: string | null };

export async function proveFile(file: string): Promise<Proven> {
  const [{ proofs, registered }, chain] = await Promise.all([
    api<{ proofs: (ProofBundle | Pending)[]; registered: boolean }>("GET", `/api/ledger/proof?file=${file}`),
    api<{ chainId: number | null; contract: string | null; rpc: string | null; explorer: string | null }>("GET", "/api/ledger/chain"),
  ]);
  const bundle = proofs.find((p): p is ProofBundle => !("pending" in p)) ?? null;
  if (!bundle) return { bundle: null, pending: proofs.length > 0, registered, checks: [], chain: null, explorer: chain.explorer };
  const checks = verifyBundle(bundle, file);
  const onChain = bundle.batch.anchor && chain.rpc ? await checkOnChain(bundle, httpRpc(chain.rpc)) : null;
  return { bundle, pending: false, registered, checks, chain: onChain, explorer: chain.explorer };
}

/** The bundle as a file anyone can check again later, with Sila's open verifier or their own code. */
export function downloadBundle(b: ProofBundle, name: string) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(b, null, 2)], { type: "application/json" }));
  const a = document.createElement("a");
  a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/**
 * A file's history checked in this browser, without taking Sila's word for it: the steps on screen recomputed one from
 * the other; the evidence the server keeps for the file verified link by link with the ledger's own code; each batch it
 * went into proven by its Merkle path; and each anchor asked of the public distributed ledger directly.
 */
export type HistoryCheck = {
  ok: boolean;
  /** the steps on screen, and the events the record of actions holds for the file */
  shown: number; recorded: number;
  /** recorded events in batches anchored on the chain, and the rest (not yet batched, or batched and not yet anchored) */
  anchored: number; waiting: number;
  /** where it broke */
  why?: string;
  /** the newest anchor, as the chain itself answered */
  chain?: ChainCheck; tx?: string; explorer?: string | null;
};

const hexOf = (b: Uint8Array) => Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");

export async function checkHistory(history: string, shown: { seq: number; at: string; action: { en: string }; hash: string; withheld?: boolean; prev?: string }[]): Promise<HistoryCheck> {
  const base = { shown: shown.length, recorded: 0, anchored: 0, waiting: 0 };
  // the steps on screen: each one's fingerprint is SHA-256 of the one before, its time and what happened (after a step
  // this reader isn't shown, the next carries that step's fingerprint, and links to it)
  for (let i = 0; i < shown.length; i++) {
    const e = shown[i];
    if (i === 0 && e.seq !== 1 && !e.prev) continue; // a history that starts on another platform: checked from its next step
    if (e.withheld) continue;
    const prev = e.prev ?? (i === 0 ? "0".repeat(64) : shown[i - 1].hash);
    if (hexOf(sha256(new TextEncoder().encode(prev + e.at + e.action.en))) !== e.hash) return { ok: false, ...base, why: `step ${e.seq} doesn't give its fingerprint` };
  }
  // the events in the record of actions for the file, link by link
  // the history comes in pages: all of them, then checked link by link from its first event
  const pages = async () => {
    const all: { hash: string; body: EventBody; batch: number | null }[] = [];
    for (let after = 0; ;) {
      const p = await api<{ events: typeof all; next: number | null }>("GET", `/api/ledger/history/${encodeURIComponent(history)}?after=${after}`);
      all.push(...p.events);
      if (p.next === null || p.next === undefined) return { events: all };
      after = p.next;
    }
  };
  const [{ events }, chain] = await Promise.all([
    pages(),
    api<{ rpc: string | null; explorer: string | null }>("GET", "/api/ledger/chain"),
  ]);
  const linked = verifyChain(events);
  if (!linked.ok) return { ok: false, ...base, recorded: events.length, why: `recorded event ${linked.at} ${linked.why}` };
  // each batch: one event's Merkle path to the batch's root, and whether the root is anchored
  const last = new Map<number, string>();
  for (const e of events) if (e.batch !== null) last.set(e.batch, e.hash);
  const anchoredBatches = new Map<number, ProofBundle>();
  for (const [n, hash] of last) {
    const p = await api<ProofBundle>("GET", `/api/ledger/event/${hash}`);
    const bad = verifyBundle(p).find((c) => c.ok === false);
    if (bad) return { ok: false, ...base, recorded: events.length, why: bad.detail };
    if (p.batch.anchor) anchoredBatches.set(n, p);
  }
  const anchored = events.filter((e) => e.batch !== null && anchoredBatches.has(e.batch)).length;
  // every anchored batch asked of the chain, oldest first, and a node that doesn't answer confirms nothing (QA SEC-22)
  const proofs = [...anchoredBatches.values()].sort((x, y) => x.batch.n - y.batch.n), newest = proofs.at(-1);
  let onChain: ChainCheck | undefined;
  if (chain.rpc) for (const p of proofs) {
    onChain = await checkOnChain(p, httpRpc(chain.rpc));
    if (onChain.ok !== true) return { ok: false, ...base, recorded: events.length, anchored, waiting: events.length - anchored, why: onChain.detail, chain: onChain };
  }
  return { ok: true, ...base, recorded: events.length, anchored, waiting: events.length - anchored, chain: onChain, tx: newest?.batch.anchor?.tx, explorer: chain.explorer };
}
