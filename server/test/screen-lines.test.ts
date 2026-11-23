import { beforeAll, describe, expect, it } from "vitest";
import { papersNeededWords } from "@core/account-words";
import { usedBeforeWords } from "@core/broker-words";
import { eblWhereWords, toIssueWords } from "@core/ebl-words";
import { alsoToBankWords, seenByWords } from "@core/file-words";
import { seed } from "@core/seed";
import { addedForWords, replacesWords } from "@core/upload-words";
import { installServerEnv } from "../src/core/env";

// The lines the file screens show, from the rules core: where an eBL is now, a bill to issue, whom a document reached,
// a document added for a party outside Sila, a reused tariff code, and why a company's papers are needed.

const AT = "2026-11-01T09:00:00.000Z";
beforeAll(() => installServerEnv());

describe("the file screens' lines", () => {
  it("say where an eBL is and how a bill to issue stands", () => {
    const st = seed(AT), n = (id: string) => st.orgs[id].short.en;
    expect(eblWhereWords(st, { ebl: { state: "active", holder: "gorizont" } } as never).en).toBe(`with ${n("gorizont")}`);
    expect(eblWhereWords(st, { ebl: { state: "surrendering", holder: "gorizont", carrier: "maersk", ask: { why: "paper", to: "maersk", by: "gorizont", at: "2026-11-01T08:00:00Z" } } } as never).en).toBe(`with ${n("gorizont")}, paper originals asked of ${st.orgs.maersk?.short.en ?? "maersk"}`);
    expect(eblWhereWords(st, { ebl: { state: "paper" } } as never).en).toBe("switched to paper");
    expect(toIssueWords(st, { exporter: "ningbo", billKind: "ebl", bl: { state: "checking" } } as never).en).toBe(`Shipper ${n("ningbo")} · eBL · draft with the shipper`);
    expect(toIssueWords(st, { exporter: "ningbo", billKind: "paper" } as never).en).toBe(`Shipper ${n("ningbo")}`);
  });

  it("say whom a document reached and what was added for another party", () => {
    const st = seed(AT);
    expect(seenByWords([]).en).toBe("Not sent on yet");
    expect(seenByWords([{ en: "Broker", ar: "المخلّص" }, { en: "Bank", ar: "البنك" }])).toEqual({ en: "Seen by Broker and Bank", ar: "يطّلع عليه المخلّص والبنك" });
    expect(alsoToBankWords(st, { bank: "nbk", payment: "cad" }).en).toMatch(/, presented with the last of the collection's documents$/);
    expect(addedForWords().en).toBe("Its sender's document, as you received it outside Sila. It is recorded as added by you for them, not signed by them.");
    expect(replacesWords("INV-7", 2).en).toBe("Replaces INV-7 (version 2). Whoever had it gets the new one.");
    expect(usedBeforeWords(1).en).toBe("used on 1 earlier file");
    expect(usedBeforeWords(3).ar).toBe("استُخدم في 3 ملفات سابقة");
    expect(papersNeededWords("ebl", true).en).toBe("An electronic bill of lading passes only between verified companies: add your company's papers.");
    expect(papersNeededWords("credit", false).en).toBe("Sila confirms a credit comes from your bank before the supplier is asked under it. Sila is checking your papers.");
  });
});
