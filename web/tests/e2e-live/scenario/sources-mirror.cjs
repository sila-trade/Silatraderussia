// The government sources the regulation watcher reads, served by id to the scenario's server (REGULATION_MIRROR, as
// a deployment may set it): each page as its publisher serves it now, unless the scenario holds a newer edition of it
// in out/scenario/sources/<id>.html, which is what the publisher puts up next. Run beside the server:
// PORT=8097 node sources-mirror.cjs (5b-platforms uses 8098 and 8099)
const http = require("http");
const https = require("https");
const fs = require("fs");
const path = require("path");

const SERVER = path.resolve(__dirname, "../../../../server");
const { HttpsProxyAgent } = require(path.join(SERVER, "node_modules/https-proxy-agent"));
const list = fs.readFileSync(path.join(SERVER, "src/regulation/sources.ts"), "utf8");
const URLS = Object.fromEntries([...list.matchAll(/id: "([^"]+)",[\s\S]*?url: "([^"]+)"/g)].map((m) => [m[1], m[2]]));
// the bodies' newest acts (sources.ts NEW_ACTS), each a search of the official portal by its signatory and a word of the
// title, built as the server builds it (newActs): without them every acts:<id> source went unread on the scenario's server
const PRAVO = list.match(/const PRAVO_PUBLICATION = "([^"]+)"/)?.[1];
const acts = list.slice(list.indexOf("NEW_ACTS"), list.indexOf("const newActs"));
for (const [, id, body, word] of acts.matchAll(/\["([a-z0-9-]+)", "([0-9a-f-]{36})", "([^"]*)"/g))
  URLS[`acts:${id}`] = `${PRAVO}?${new URLSearchParams({ SignatoryAuthorityId: body, ...(word ? { Name: word } : {}), PageSize: "30", Index: "1" })}`;
const EDITIONS = path.resolve(__dirname, "../out/scenario/sources");
const proxy = process.env.HTTPS_PROXY || process.env.https_proxy;
const agent = proxy ? new HttpsProxyAgent(proxy) : undefined;

function fetchPage(url, hops = 0) {
  return new Promise((resolve, reject) => {
    const at = new URL(url);
    const req = (at.protocol === "http:" ? http : https).get(at, { agent: at.protocol === "https:" ? agent : undefined, headers: { "user-agent": "Sila/1 (+reference data)", accept: "*/*" }, timeout: 90000 }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location && hops < 6) { res.resume(); resolve(fetchPage(new URL(res.headers.location, at).href, hops + 1)); return; }
      const chunks = [];
      res.on("data", (c) => chunks.push(c));
      res.on("end", () => resolve({ status: res.statusCode, type: res.headers["content-type"] ?? "text/html", body: Buffer.concat(chunks) }));
      res.on("error", reject);
    });
    req.on("timeout", () => req.destroy(new Error("timed out")));
    req.on("error", reject);
  });
}

http.createServer(async (req, res) => {
  const id = decodeURIComponent((req.url ?? "/").slice(1).split("?")[0]);
  // the laws the corpus holds are watched too (law:<id>): served as the corpus read them, the same on every read, so
  // the run doesn't wait on a dozen law sites
  if (id.startsWith("law:")) {
    res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
    res.end(`<!doctype html><html><body><p>Facebook X Email LinkedIn WhatsApp</p><p>${id}: Article 1</p><p>Facebook X Email LinkedIn WhatsApp</p></body></html>`);
    return;
  }
  if (!URLS[id]) { res.writeHead(404); res.end(); return; }
  const edition = path.join(EDITIONS, `${id}.html`);
  if (fs.existsSync(edition)) { res.writeHead(200, { "content-type": "text/html; charset=utf-8" }); res.end(fs.readFileSync(edition)); return; }
  try {
    const got = await fetchPage(URLS[id]);
    res.writeHead(got.status, { "content-type": got.type });
    res.end(got.body);
  } catch {
    // as the publisher's site failed: the watcher notes it and tries again
    res.destroy();
  }
}).listen(Number(process.env.PORT ?? 8097), "127.0.0.1");
