import { describe, expect, it } from "vitest";
import { chainCountsWords, chainStateWords, chainSums, type ChainStatus, mailCountsWords, mailSendsWords, type MailStatus, mailStatusWords, mailWaiting } from "@core/platform-words";

// What the admin's platform health page says, from the rules core (platform-words.ts): how the e-mail goes out, what
// became of each e-mail, and where the public chain stands. The page lays these out and composes none of its own.

const mail = (more: Partial<MailStatus> = {}): MailStatus => ({ transport: "gmail", gmail: { ready: true, account: null }, replyTo: null, counts: { sent: 12, pending: 2, sending: 1, failed: 1 }, lastError: null, ...more });
const chain = (more: Partial<ChainStatus> = {}): ChainStatus => ({
  recording: true, connected: false, network: null, explorer: null, relayer: null, tokens: 3, companies: 2, keys: { approved: 2, disabled: 0 },
  acts: { delivery: { pending: 1, done: 4, failed: 1 }, title: { sent: 2, done: 1 } }, ...more,
});

describe("the e-mail card", () => {
  it("says how the e-mail goes out and what waits, failed ones tried again included", () => {
    expect(mailWaiting(mail())).toBe(4);
    expect(mailSendsWords(mail()).en).toBe("No Gmail account connected yet.");
    expect(mailSendsWords(mail({ gmail: { ready: true, account: { email: "sila@x.test", at: "2026-11-01T09:00:00Z" } }, replyTo: "help@x.test" })).en).toBe("Sent from sila@x.test; replies to help@x.test.");
    expect(mailSendsWords(mail({ transport: "log" })).en).toBe("Not sent: written to the log only.");
    expect(mailCountsWords(mail({ counts: { sent: 5, unsure: 1 } }))).toEqual({ en: "5 sent · 0 waiting · 1 not confirmed by the provider, not sent again", ar: "5 أُرسلت · 0 بالانتظار · 1 لم يؤكّد المزوّد إرسالها، ولا تُرسل مجدداً" });
  });

  it("says what became of each e-mail", () => {
    const one = { id: 7, at: "", sent: null, to: null, subject: null, error: null };
    expect(mailStatusWords({ ...one, status: "sent", together: 3 }).en).toBe("Sent, 3 updates in one");
    expect(mailStatusWords({ ...one, status: "sent", into: 5 }).en).toBe("Sent in one e-mail with #5");
    expect(mailStatusWords({ ...one, status: "held", held: "same" }).en).toBe("Held: the same e-mail to this address minutes before");
    expect(mailStatusWords({ ...one, status: "skipped", seen: true }).en).toBe("Not sent: read in Sila first");
    expect(mailStatusWords({ ...one, status: "failed", error: "550" }).en).toBe("Failed: 550");
    expect(mailStatusWords({ ...one, status: "odd" })).toEqual({ en: "odd", ar: "odd" });
  });
});

describe("the public chain card", () => {
  it("counts what is recorded, on chain and waiting, and says where the chain stands", () => {
    expect(chainSums(chain())).toEqual({ deliveries: 6, titles: 3, recorded: 9, done: 5, failed: 1, waiting: 3 });
    expect(chainStateWords(chain()).en).toBe("Recorded, not published: no chain connected yet (no network named).");
    expect(chainStateWords(chain({ recording: false })).en).toBe("Off: no key seed set.");
    const on = chain({ connected: true, network: { id: "x", name: "Polygon", chainId: 137, currency: "POL" } });
    expect(chainStateWords(on)).toEqual({ en: "Connected: Polygon (chain 137).", ar: "متصلة: Polygon (السلسلة 137)." });
    expect(chainCountsWords(chain()).en).toBe("6 deliveries and 3 title moves recorded");
    expect(chainCountsWords(on).en).toBe("6 deliveries and 3 title moves recorded · 5 on chain · 3 waiting");
  });
});
