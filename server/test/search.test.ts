import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { hidden, publicPages, robotsTxt, searchHost, sitemapXml } from "../src/http/search";

// What search engines may read (the owner, 2 November): Production's public pages at its own domain, nothing on Test,
// nothing at Render's address, never someone's work, a link, sign-in or the API.
describe("search engines", () => {
  const prod = searchHost({ PUBLIC_URL: "https://sila-trading.com", SANDBOX: "off" });
  const at = (url: string, host = "sila-trading.com") => ({ headers: { host }, url });

  it("reads only a deployment at its own https domain that isn't a sandbox", () => {
    expect(prod).toBe("sila-trading.com");
    expect(searchHost({ PUBLIC_URL: "https://sila-test.onrender.com", SANDBOX: "on" })).toBeUndefined();
    expect(searchHost({ PUBLIC_URL: "https://sila-trading.com", SANDBOX: "on" })).toBeUndefined();
    expect(searchHost({ PUBLIC_URL: "https://sila-app.onrender.com", SANDBOX: "off" })).toBeUndefined();
    expect(searchHost({ PUBLIC_URL: "http://localhost:8080", SANDBOX: "off" })).toBeUndefined();
  });

  it("leaves out the workspaces, links, sign-in and the API, and anything at another address", () => {
    for (const u of ["/", "/about/", "/solutions/brokers/", "/platform/how-it-works/", "/register/", "/verify/", "/faq/"]) expect(hidden(prod, at(u))).toBe(false);
    for (const u of ["/api/health", "/trade/", "/trade/shipment/?id=SF-26-01088", "/broker", "/customs/pack/", "/agency/", "/admin/",
      "/request/?t=abc", "/accept/", "/join/", "/login/", "/account/", "/workspaces/", "/show/", "/reset-password/"]) expect(hidden(prod, at(u))).toBe(true);
    expect(hidden(prod, at("/about/", "sila-app.onrender.com"))).toBe(true);
    expect(hidden(prod, at("/about/", "sila-trading.com:443"))).toBe(false);
    expect(hidden(undefined, at("/"))).toBe(true);
  });

  it("robots.txt names the private paths and the sitemap at the domain, and shuts everything elsewhere", () => {
    const txt = robotsTxt(prod, at("/robots.txt"));
    expect(txt).toContain("Disallow: /trade/\n");
    expect(txt).toContain("Disallow: /api/\n");
    expect(txt).toContain("Sitemap: https://sila-trading.com/sitemap.xml");
    expect(txt).not.toMatch(/^Disallow: \/$/m);
    expect(robotsTxt(prod, at("/robots.txt", "sila-app.onrender.com"))).toBe("User-agent: *\nDisallow: /\n");
    expect(robotsTxt(undefined, at("/robots.txt", "sila-test.onrender.com"))).toBe("User-agent: *\nDisallow: /\n");
  });

  it("the sitemap lists the build's public pages and none of the private ones", () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "sila-web-"));
    for (const d of ["", "about", "solutions/brokers", "trade", "trade/shipment", "request", "404", "_next/static"]) {
      fs.mkdirSync(path.join(root, d), { recursive: true });
      fs.writeFileSync(path.join(root, d, "index.html"), "<html></html>");
    }
    fs.mkdirSync(path.join(root, "solutions/no-page"), { recursive: true });
    const pages = publicPages(root);
    expect(pages).toEqual(["/", "/about/", "/solutions/brokers/"]);
    const xml = sitemapXml("sila-trading.com", pages);
    expect(xml).toContain("<loc>https://sila-trading.com/solutions/brokers/</loc>");
    expect(xml).not.toContain("/trade/");
    fs.rmSync(root, { recursive: true, force: true });
  });
});
