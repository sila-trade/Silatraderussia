import http from "node:http";
import https from "node:https";
import tls from "node:tls";
import { RUSSIAN_TRUSTED_CA } from "./russian-ca";

// Fetching public reference data (sanctions lists, the GLEIF register, UN Comtrade, Russia's registers): a GET, or a
// register's search posted, with a time limit and a size cap, following redirects, through the HTTPS proxy when the
// environment sets one (CI and sandboxes; production reaches out directly).

export type Got = { status: number; body: Buffer; type: string; url: string };
/**
 * `proxy`: an HTTPS proxy to read this one through (Sila's gateway in Russia, RU_PROXY, for a site that answers only
 * from there). `russianCA`: the site's certificate is from the Russian Trusted Root CA (Минцифры), trusted beside the
 * usual roots for this request only (russian-ca.ts).
 */
export type Getter = (url: string, opts?: { maxBytes?: number; timeoutMs?: number; accept?: string; proxy?: string; russianCA?: boolean }) => Promise<Got>;

const noProxy = (host: string) => (process.env.NO_PROXY ?? process.env.no_proxy ?? "").split(",").map((x) => x.trim()).filter(Boolean)
  .some((x) => host === x || (x.startsWith(".") ? host.endsWith(x) : host.endsWith(`.${x}`)));

let agent: Promise<https.Agent | undefined> | undefined;
async function proxyAgent(host: string) {
  const proxy = process.env.HTTPS_PROXY || process.env.https_proxy;
  if (!proxy || noProxy(host)) return undefined;
  agent ??= import("https-proxy-agent").then(({ HttpsProxyAgent }) => new HttpsProxyAgent(proxy) as unknown as https.Agent);
  return agent;
}
// (the gateway's agent tunnels plain HTTP as well as HTTPS: the official portal's data services are on http://)
const gateways = new Map<string, Promise<https.Agent>>();
const gateway = (proxy: string) => {
  if (!gateways.has(proxy)) gateways.set(proxy, import("https-proxy-agent").then(({ HttpsProxyAgent }) => new HttpsProxyAgent(proxy) as unknown as https.Agent));
  return gateways.get(proxy)!;
};

type Opts = NonNullable<Parameters<Getter>[1]>;
const UA = "Sila/1 (reference data and due diligence; team@sila.example)";

/** One request with a time limit and a size cap, following redirects (a redirect is read with GET, as browsers do). */
async function request(method: "GET" | "POST", url: string, payload: string | undefined, headers: Record<string, string>, opts: Opts): Promise<Got> {
  const max = opts.maxBytes ?? 64 * 1024 * 1024, timeout = opts.timeoutMs ?? 120_000;
  // one deadline for the whole fetch (connecting, every redirect, the body), not only for a silent socket
  const signal = AbortSignal.timeout(timeout);
  let at = new URL(url), verb = method, body = payload;
  for (let hop = 0; hop < 6; hop++) {
    const lib = at.protocol === "http:" ? http : https;
    const agent = opts.proxy ? await gateway(opts.proxy) : at.protocol === "https:" ? await proxyAgent(at.hostname) : undefined;
    const res = await new Promise<http.IncomingMessage>((resolve, reject) => {
      const req = lib.request(at, { method: verb, agent, ...(opts.russianCA ? { ca: [...tls.getCACertificates("default"), ...RUSSIAN_TRUSTED_CA] } : {}), headers: { "user-agent": UA, accept: opts.accept ?? "*/*", ...headers, ...(body !== undefined ? { "content-length": String(Buffer.byteLength(body)) } : {}) }, timeout, signal }, resolve);
      req.on("timeout", () => req.destroy(new Error(`timed out after ${timeout} ms: ${at.host}`)));
      req.on("error", reject);
      req.end(body);
    });
    if (res.statusCode && res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
      res.resume();
      at = new URL(res.headers.location, at);
      verb = "GET"; body = undefined;
      continue;
    }
    const chunks: Buffer[] = [];
    let size = 0;
    signal.throwIfAborted();
    for await (const c of res) {
      size += (c as Buffer).length;
      if (size > max) { res.destroy(); throw new Error(`more than ${max} bytes from ${at.host}`); }
      chunks.push(c as Buffer);
    }
    return { status: res.statusCode ?? 0, body: Buffer.concat(chunks), type: String(res.headers["content-type"] ?? ""), url: at.toString() };
  }
  throw new Error(`too many redirects from ${new URL(url).host}`);
}

export const get: Getter = (url, opts = {}) => request("GET", url, undefined, {}, opts);

/** A form or a query posted to a public register's search (the ЕГРЮЛ service takes its search this way). */
export type Sender = (url: string, body: string, headers: Record<string, string>, opts?: Opts) => Promise<Got>;
export const post: Sender = (url, body, headers, opts = {}) => request("POST", url, body, headers, opts);
