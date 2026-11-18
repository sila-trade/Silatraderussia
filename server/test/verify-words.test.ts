import { describe, expect, it } from "vitest";
import { onChainWords, proofCheckWords, proofLineWords, replacedByWords, setReplacedWords } from "@core/verify-words";

// What Sila Verify says, from the rules core (verify-words.ts), in the site's three languages: where a document is on
// the public chain, the ledger proof in one line and each of its checks, and a set's replaced documents.

const batch = (anchor?: { chainId: number }) => ({ batch: { n: 14, root: "r", prev: "p", size: 8, at: "2026-11-01T09:00:00Z", anchor: anchor ? { ...anchor, tx: "0xabc", block: 9, contract: "0xc", at: "2026-11-01T09:05:00Z" } : null } }) as never;

describe("Sila Verify's words", () => {
  it("says where the document is on the public chain, with Russian and Arabic counts", () => {
    expect(onChainWords(0, 0)).toBeUndefined();
    expect(onChainWords(1, 0)).toEqual({ en: "Delivered to 1 company", ar: "سُلّم إلى شركة واحدة", ru: "Доставлен одной компании" });
    expect(onChainWords(2, 3)).toEqual({ en: "Delivered to 2 companies; title moved 3 times", ar: "سُلّم إلى شركتين، نُقلت الملكية 3 مرات", ru: "Доставлен 2 компаниям; право собственности переходило 3 раза" });
    expect(onChainWords(0, 12)?.ru).toBe("право собственности переходило 12 раз");
  });

  it("puts the ledger proof in one line, broken first, and each check in the reader's language", () => {
    expect(proofLineWords({ bundle: null, pending: true, checks: [], chain: null }).en).toBe("Recorded in Sila's ledger. It joins the next batch within minutes.");
    expect(proofLineWords({ bundle: null, pending: false, checks: [], chain: null }).en).toBe("Not in Sila's ledger.");
    const broken = { bundle: batch(), pending: false, checks: [{ key: "batch" as const, ok: false, detail: "root differs" }], chain: null };
    expect(proofLineWords(broken).en).toBe("The ledger proof doesn't hold: root differs.");
    expect(proofLineWords({ bundle: batch(), pending: false, checks: [], chain: null })).toEqual({ en: "Recorded in Sila's ledger, batch 14. Anchoring on a public blockchain follows.", ar: "مسجّل في سجل صلة، الدفعة 14، ويليه التثبيت على سلسلة كتل عامة.", ru: "Записано в реестре Sila, пакет 14. Закрепление в публичном блокчейне последует." });
    expect(proofLineWords({ bundle: batch({ chainId: 137 }), pending: false, checks: [], chain: null }).en).toBe("Recorded in Sila's ledger, batch 14, anchored on chain 137.");
    const anchored = { bundle: batch({ chainId: 137 }), pending: false, checks: [], chain: { ok: true, detail: "", block: 900 } };
    expect(proofCheckWords(anchored, "anchor", true)?.en).toBe("The contract holds the root, anchored in block 900 on chain 137");
    expect(proofCheckWords(anchored, "batch", false)?.en).toBe("The Merkle path doesn't lead to batch 14's root");
    // a failure the chain explains keeps its own words
    expect(proofCheckWords({ ...anchored, chain: { ok: false, detail: "no such root" } }, "anchor", false)).toBeUndefined();
    expect(proofCheckWords({ bundle: batch(), pending: false, checks: [], chain: null }, "anchor", null)?.en).toBe("Not anchored yet");
  });

  it("names a set's replaced documents", () => {
    expect(setReplacedWords(1).en).toBe("Found. 1 document has a newer version");
    expect(setReplacedWords(3).en).toBe("Found. 3 documents have a newer version");
    expect(replacedByWords({ version: 2, at: "2026-11-09T09:00:00Z" }).ru).toMatch(/^заменён версией v2 9 ноября 2026/);
  });
});
