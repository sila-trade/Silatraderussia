import { describe, expect, it } from "vitest";
import { ApiError, readReply } from "../../web/src/lib/live/reply";

// The browser's API client reads Sila's JSON; a reply that isn't (a proxy's error page, such as the host's 502) is Sila
// not answering, and its page is never what the person reads (the signing panel showed the host's HTML, RA-153).

describe("a reply from Sila's API", () => {
  it("one that isn't Sila's JSON reads as unavailable, without its page", () => {
    const read = (status: number, text: string) => { try { return readReply(status, status < 400, "", text); } catch (e) { return e; } };
    const e = read(502, "<!DOCTYPE html><html><title>502</title></html>");
    expect(e).toBeInstanceOf(ApiError);
    expect(e).toMatchObject({ status: 502, code: "unavailable" });
    expect((e as ApiError).message).not.toMatch(/</);
    // (Sila's own refusal keeps its code; its data comes through)
    expect(read(409, JSON.stringify({ error: "not_signed_yet", message: "x" }))).toMatchObject({ code: "not_signed_yet" });
    expect(read(200, JSON.stringify({ ok: true }))).toEqual({ ok: true });
  });
});
