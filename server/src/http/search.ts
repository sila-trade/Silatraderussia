import fs from "node:fs";
import path from "node:path";

// What search engines may read (the owner, 2 November): the public site of the deployment that answers at its own
// domain, and nothing else. A sandbox (Test, ADR 0017) and any request at another address (Render's own name for the
// service) are hidden whole; at the domain, the workspaces, the links parties open, sign-in and the API stay out of
// search. The pages say nothing of it themselves: the same build serves Test and Production, and the server, which knows
// which it is, tells search engines (the X-Robots-Tag header on every answer, robots.txt, the sitemap).

/** the paths that are never searched: someone's work, a link sent to one party, signing in, the API */
export const PRIVATE = ["/api/", "/trade/", "/broker/", "/customs/", "/agency/", "/admin/", "/account/", "/workspaces/", "/request/",
  "/accept/", "/join/", "/show/", "/login/", "/forgot-password/", "/reset-password/", "/verify-email/"];

/** the host search engines may read on this deployment: its own https domain, never a sandbox or Render's address */
export function searchHost(config: { PUBLIC_URL: string; SANDBOX: "on" | "off" }): string | undefined {
  if (config.SANDBOX === "on") return undefined;
  let u: URL;
  try { u = new URL(config.PUBLIC_URL); } catch { return undefined; }
  if (u.protocol !== "https:" || u.hostname === "localhost" || u.hostname.endsWith(".onrender.com")) return undefined;
  return u.hostname.toLowerCase();
}

/** the host a request came to, without its port */
const hostOf = (host: string | undefined) => (host ?? "").toLowerCase().replace(/:\d+$/, "");

const isPrivate = (url: string) => {
  const p = url.split(/[?#]/)[0];
  return PRIVATE.some((x) => p.startsWith(x) || p === x.slice(0, -1));
};

/** whether search engines are told to leave this answer out */
export function hidden(host: string | undefined, req: { headers: { host?: string }; url: string }): boolean {
  return !host || hostOf(req.headers.host) !== host || isPrivate(req.url);
}

/** robots.txt: the public site at the domain, its sitemap named; everything, anywhere else */
export function robotsTxt(host: string | undefined, req: { headers: { host?: string } }): string {
  if (!host || hostOf(req.headers.host) !== host) return "User-agent: *\nDisallow: /\n";
  return `User-agent: *\n${PRIVATE.map((p) => `Disallow: ${p}`).join("\n")}\n\nSitemap: https://${host}/sitemap.xml\n`;
}

/** the public pages of the web build, as paths ("/", "/about/", "/solutions/brokers/"), from its index.html files */
export function publicPages(root: string): string[] {
  const out: string[] = [];
  const walk = (dir: string, at: string) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      if (!e.isDirectory() || e.name.startsWith("_") || e.name.startsWith(".")) continue;
      const p = `${at}${e.name}/`;
      if (isPrivate(p)) continue;
      if (fs.existsSync(path.join(dir, e.name, "index.html"))) out.push(p);
      walk(path.join(dir, e.name), p);
    }
  };
  if (fs.existsSync(path.join(root, "index.html"))) out.push("/");
  walk(root, "/");
  return out.filter((p) => p !== "/404/").sort();
}

/** the sitemap of those pages at the domain */
export function sitemapXml(host: string, pages: string[]): string {
  const urls = pages.map((p) => `  <url><loc>https://${host}${p}</loc></url>`).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}
