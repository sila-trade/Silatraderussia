import http from "node:http";
import https from "node:https";

// Fetching public reference data (sanctions lists, the GLEIF register, UN Comtrade): a GET with a time limit and a size
// cap, following redirects, through the HTTPS proxy when the environment sets one (CI and sandboxes; production
// reaches out directly).

export type Got = { status: number; body: Buffer; type: string; url: string };
export type Getter = (url: string, opts?: { maxBytes?: number; timeoutMs?: number; accept?: string }) => Promise<Got>;

const noProxy = (host: string) => (process.env.NO_PROXY ?? process.env.no_proxy ?? "").split(",").map((x) => x.trim()).filter(Boolean)
  .some((x) => host === x || (x.startsWith(".") ? host.endsWith(x) : host.endsWith(`.${x}`)));

let agent: Promise<https.Agent | undefined> | undefined;
async function proxyAgent(host: string) {
  const proxy = process.env.HTTPS_PROXY || process.env.https_proxy;
  if (!proxy || noProxy(host)) return undefined;
  agent ??= import("https-proxy-agent").then(({ HttpsProxyAgent }) => new HttpsProxyAgent(proxy) as unknown as https.Agent);
  return agent;
}

export const get: Getter = async (url, opts = {}) => {
  const max = opts.maxBytes ?? 64 * 1024 * 1024, timeout = opts.timeoutMs ?? 120_000;
  // one deadline for the whole fetch (connecting, every redirect, the body), not only for a silent socket
  const signal = AbortSignal.timeout(timeout);
  let at = new URL(url);
  for (let hop = 0; hop < 6; hop++) {
    const lib = at.protocol === "http:" ? http : https;
    const res = await new Promise<http.IncomingMessage>(async (resolve, reject) => {
      const req = lib.get(at, { agent: at.protocol === "https:" ? await proxyAgent(at.hostname) : undefined, headers: { "user-agent": "Sila/1 (reference data and due diligence; team@sila.example)", accept: opts.accept ?? "*/*" }, timeout, signal }, resolve);
      req.on("timeout", () => req.destroy(new Error(`timed out after ${timeout} ms: ${at.host}`)));
      req.on("error", reject);
    });
    if (res.statusCode && res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
      res.resume();
      at = new URL(res.headers.location, at);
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
};
