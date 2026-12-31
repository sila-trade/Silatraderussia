import { describe, expect, it } from "vitest";
import { onChainWords, proofCheckWords, proofLineWords, replacedByWords, setReplacedWords } from "@core/verify-words";

// What Sila Verify says, from the rules core (verify-words.ts), in the site's three languages: where a document is on
// the public chain, the ledger proof in one line and each of its checks, and a set's replaced documents.

const batch = (anchor?: { chainId: number }) => ({ batch: { n: 14, root: "r", prev: "p", size: 8, at: "2026-11-01T09:00:00Z", anchor: anchor ? { ...anchor, tx: "0xabc", block: 9, contract: "0xc", at: "2026-11-01T09:05:00Z" } : null } }) as never;

describe("Sila Verify's words", () => {
  it("says where the document is on the public chain, with Russian and Arabic counts", () => {
    expect(onChainWords(0, 0)).toBeUndefined();
    expect(onChainWords(1, 0)).toEqual({ en: "Delivered to 1 company", ru: "Доставлен одной компании" });
    expect(onChainWords(2, 3)).toEqual({ en: "Delivered to 2 companies; title moved 3 times", ru: "Доставлен 2 компаниям; права на груз переходили 3 раза" });
    expect(onChainWords(0, 12)?.ru).toBe("права на груз переходили 12 раз");
  });

  it("puts the ledger proof in one line, broken first, and each check in the reader's language", () => {
    expect(proofLineWords({ bundle: null, pending: true, checks: [], chain: null }).en).toBe("Recorded in Sila's ledger. It joins the next batch within minutes.");
    expect(proofLineWords({ bundle: null, pending: false, checks: [], chain: null }).en).toBe("Not in Sila's ledger.");
    const broken = { bundle: batch(), pending: false, checks: [{ key: "batch" as const, ok: false, detail: "root differs" }], chain: null };
    expect(proofLineWords(broken)).toEqual({ en: "The ledger proof doesn't hold. The Merkle path doesn't lead to batch 14's root.", ru: "Доказательство по реестру не подтверждается. Путь Меркла не ведет к корню пакета 14." });
    expect(proofLineWords({ bundle: batch(), pending: false, checks: [], chain: null })).toEqual({ en: "Recorded in Sila's ledger, batch 14. Anchoring on a public distributed ledger follows.", ru: "Записано в журнале действий Sila, пакет 14. Закрепление в публичном распределенном реестре последует." });
    expect(proofLineWords({ bundle: batch({ chainId: 137 }), pending: false, checks: [], chain: null }).en).toBe("Recorded in Sila's ledger, batch 14, anchored on chain 137.");
    const anchored = { bundle: batch({ chainId: 137 }), pending: false, checks: [], chain: { ok: true, detail: "", block: 900 } };
    expect(proofCheckWords(anchored, "anchor", true)?.en).toBe("The contract holds the root, anchored in block 900 on chain 137");
    expect(proofCheckWords(anchored, "batch", false)?.en).toBe("The Merkle path doesn't lead to batch 14's root");
    // why the chain didn't confirm it, in the reader's language too (never the open verifier's English detail); that
    // detail only for a failure with no words
    const notSila = { ...anchored, chain: { ok: false, why: "notSila", detail: "the anchor's contract 0xc on chain 137 isn't Sila's" } };
    expect(proofCheckWords(notSila, "anchor", false)).toEqual({ en: "The anchor's contract 0xc on chain 137 isn't Sila's", ru: "Контракт 0xc в сети 137, в котором сделано закрепление, не принадлежит Sila" });
    expect(proofCheckWords({ ...anchored, chain: { ok: false, why: "otherChain", node: 1, detail: "" } }, "anchor", false)?.ru).toBe("Узел работает в сети 1, а закрепление сделано в сети 137");
    expect(proofCheckWords({ ...anchored, chain: { ok: null, why: "unasked", detail: "the chain couldn't be asked: fetch failed" } }, "anchor", null)?.ru).toBe("Не удалось обратиться к распределенному реестру");
    expect(proofLineWords({ ...anchored, chain: { ok: false, why: "noRoot", detail: "" } }).ru).toBe("Доказательство по реестру не подтверждается. Контракт не хранит корень этого пакета.");
    expect(proofCheckWords({ ...anchored, chain: { ok: false, detail: "no such root" } }, "anchor", false)).toBeUndefined();
    expect(proofCheckWords({ bundle: batch(), pending: false, checks: [], chain: null }, "anchor", null)?.en).toBe("Not anchored yet");
  });

  it("names a set's replaced documents", () => {
    expect(setReplacedWords(1).en).toBe("Found. 1 document has a newer version");
    expect(setReplacedWords(3).en).toBe("Found. 3 documents have a newer version");
    expect(replacedByWords({ version: 2, at: "2026-11-09T09:00:00Z" }).ru).toMatch(/^заменен версией v2 9 ноября 2026/);
  });
});
