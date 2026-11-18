// An e-mail goes once. When the provider may have taken a message although no answer came back (the connection broke
// after the request went out, or the answer never came), sending it again could deliver it twice: it is kept as
// `unsure` for Sila's admin and never sent again. Only a refusal from the provider, or a connection that never opened,
// is tried again later.

/** A message the provider may have taken: not to be sent again. */
export class MaybeSent extends Error {}

/**
 * The provider's sending limit (it answered 429): nothing went. The message, and every one waiting behind it, holds
 * until the time the provider names, and the wait isn't one of its tries: else a limit lasting an hour spends all eight
 * and the e-mails are lost.
 */
export class Later extends Error {
  constructor(message: string, readonly until: Date) { super(message); }
}

/**
 * When a provider that refused for its limit says to try again: its Retry-After header (seconds, or a date), or the time
 * Gmail writes in its answer ("Retry after 2026-11-03T03:47:46.107Z"); five minutes when it doesn't say, an hour at most.
 */
export function laterUntil(r: Response, body: string, now = Date.now()): Date {
  const h = r.headers.get("retry-after")?.trim();
  const named = h ? (/^\d+$/.test(h) ? now + Number(h) * 1000 : Date.parse(h)) : Date.parse(body.match(/retry after (\d{4}-\d\d-\d\dT[\d:.]+Z)/i)?.[1] ?? "");
  const at = Number.isFinite(named) && named > now ? named : now + 5 * 60_000;
  return new Date(Math.min(at, now + 60 * 60_000));
}

/** Connection failures that prove nothing went: no address, nobody listening, no route, no secure handshake. */
const NOT_CONNECTED = new Set(["ENOTFOUND", "EAI_AGAIN", "ECONNREFUSED", "ENETUNREACH", "EHOSTUNREACH", "UND_ERR_CONNECT_TIMEOUT",
  "CERT_HAS_EXPIRED", "DEPTH_ZERO_SELF_SIGNED_CERT", "SELF_SIGNED_CERT_IN_CHAIN", "UNABLE_TO_VERIFY_LEAF_SIGNATURE", "ERR_TLS_CERT_ALTNAME_INVALID"]);

/** The one request that hands a message to the provider; a failure once the connection is open is MaybeSent. */
export async function sendOnce(url: string, init: RequestInit): Promise<Response> {
  try {
    return await fetch(url, init);
  } catch (e) {
    const err = e as Error & { cause?: { code?: string } };
    const code = err.cause?.code;
    const lost = err.name === "TimeoutError" || err.name === "AbortError" || (err.message === "fetch failed" && !NOT_CONNECTED.has(code ?? ""));
    if (lost) throw new MaybeSent(`No answer from the provider (${code ?? err.name}): it may have gone, so it isn't sent again`);
    throw e;
  }
}
