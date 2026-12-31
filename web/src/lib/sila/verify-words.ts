import { fragment, msg, renderBi } from "./msg";
import type { Bi, Tri } from "../i18n";
import { fmtDate } from "../format";

// What Sila Verify says about a document, a set or a proof (app/verify/live-verify.tsx): the public site's own page, so
// in Russian too where the site is (the owner, 2 November). Every sentence it shows from what the look-up found is a
// function here, its words in the message catalogue (verify.*); the page lays them out.

/** A day as the Russian site writes it ("9 ноября 2026 г."). */
const ruDay = (iso: string) => new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "long", year: "numeric" }).format(new Date(iso));

/** A document's version, past the first. */
export const versionWords = (v: number): Tri => fragment(msg("doc.version", { n: { code: `${v}` } }));
/** An electronic bill surrendered: handed to whoever takes delivery of the goods. */
export const eblHandedWords = (holder: Bi | null): Tri => renderBi(msg("verify.eblHanded", { holder: { text: { en: holder?.en ?? "", ru: holder?.en ?? "" } } }));

/** Where the document is in the public distributed ledger: the companies it was delivered to there, and an eBL's title moves. */
export function onChainWords(deliveries: number, moves: number): Tri | undefined {
  const parts: Tri[] = [];
  if (deliveries) parts.push(renderBi(msg("verify.deliveredTo", { n: { n: deliveries } })));
  if (moves) parts.push(fragment(msg("verify.titleMoved", { n: { n: moves } })));
  return parts.length ? { en: parts.map((x) => x.en).join("; "), ru: parts.map((x) => x.ru ?? x.en).join("; ") } : undefined;
}

/** The ledger proof as checked in the browser, as the page holds it (lib/live/ledger.ts Proven; the rules core doesn't
 * import the ledger's code, so its shape is stated here). */
type Proof = { bundle: { batch: { n: number; anchor?: { chainId: number; contract?: string } | null } } | null; pending: boolean; registered?: boolean; checks: { key: string; ok: boolean | null; detail: string }[]; chain: { ok: boolean | null; detail: string; why?: string; node?: number; block?: number; at?: string } | null };
/** The check that failed, if one did: the ledger's own, or the chain's. */
export const proofBroken = (p: Proof) => p.checks.find((c) => c.ok === false) ?? (p.chain?.ok === false ? { key: "anchor", detail: p.chain.detail } : undefined);

/** The ledger proof in one line: not recorded, recorded and batching, broken, anchored, or recorded and anchoring next. */
export function proofLineWords(p: Proof): Tri {
  const b = p.bundle;
  if (!b) return renderBi(p.pending ? msg("verify.proof.pending") : p.registered ? msg("verify.proof.registered") : msg("verify.proof.none"));
  const broken = proofBroken(p);
  // (the failing check in the reader's language: the ledger's own and the chain's alike; the open verifier's English
  // detail only for a failure with no words)
  if (broken) {
    const w = proofCheckWords(p, broken.key, false);
    return renderBi(msg("verify.proof.broken", { detail: { text: w ? { en: w.en, ru: w.ru ?? w.en } : { en: broken.detail, ru: broken.detail } } }));
  }
  if (p.chain?.ok) {
    const at = p.chain.at;
    // (the Russian day ends with its own full stop, "30 ноября 2026 г.": the renderer keeps one)
    return renderBi(msg("verify.proof.anchored", { has: { key: at ? "yes" : "no" }, at: { text: at ? { en: fmtDate(at, "en", true), ru: ruDay(at) } : { en: "", ru: "" } } }));
  }
  const n = `${b.batch.n}`;
  return b.batch.anchor ? renderBi(msg("verify.proof.batchAnchored", { n: { code: n }, chain: { code: `${b.batch.anchor.chainId}` } }))
    : renderBi(msg("verify.proof.batchAnchoring", { n: { code: n } }));
}

/** Each check of the proof in the reader's language; undefined only for a failure with no words of its own. */
export function proofCheckWords(p: Proof, key: string, ok: boolean | null): Tri | undefined {
  const b = p.bundle;
  if (!b) return undefined;
  const yes = { key: ok ? "yes" : "no" };
  if (key === "file") return renderBi(msg("verify.check.file", { ok: yes }));
  if (key === "event") return renderBi(msg("verify.check.event", { ok: yes }));
  if (key === "batch") return renderBi(msg("verify.check.batch", { ok: yes, n: { code: `${b.batch.n}` } }));
  if (ok && p.chain?.block !== undefined) return renderBi(msg("verify.check.contract", { block: { code: `${p.chain.block}` }, chain: { code: `${b.batch.anchor?.chainId ?? ""}` } }));
  if (ok === null && !b.batch.anchor) return renderBi(msg("verify.check.notAnchored"));
  // why the chain didn't confirm it (lib/ledger/chain.ts ChainWhy), in the reader's language: never the verifier's English
  const why = key === "anchor" && ok !== true ? p.chain?.why : undefined;
  if (why && why !== "unanchored") {
    const a = b.batch.anchor;
    return renderBi(msg("verify.check.chainFailed", { why: { key: why }, contract: { code: a?.contract ?? "" }, chain: { code: `${a?.chainId ?? ""}` }, node: { code: `${p.chain?.node ?? ""}` } }));
  }
  return undefined;
}

/** A set found with some of its documents replaced since. */
export const setReplacedWords = (n: number): Tri => renderBi(msg("verify.setReplaced", { n: { n } }));
/** Who made a set (its name as the reader's language gives it). */
export const setMadeByWords = (maker: string): Tri => fragment(msg("verify.setMadeBy", { maker: { code: maker } }));
/** A document of a set replaced since, by which version and when. */
export const replacedByWords = (newer: { version: number; at: string }): Tri => fragment(msg("verify.replacedBy", { v: { code: `${newer.version}` }, at: { text: { en: fmtDate(newer.at, "en"), ru: ruDay(newer.at) } } }));
/** An eBL now on another platform (by its name where known). */
export const onPlatformWords = (platform?: string): Tri => renderBi(msg("verify.onPlatform", { platform: { code: platform ?? "" } }));
