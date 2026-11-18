import { createHash } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import type { FastifyInstance } from "fastify";
import type { Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { resetEnv } from "@core/env";
import { buildApp } from "../src/app";
import { installServerEnv } from "../src/core/env";
import { loadConfig } from "../src/config";
import { freshDb } from "./db";

// The few pages the API serves as HTML: the signing window's last page reflects nothing from its address, and its one
// script is the one its policy pins; anything else under /api/ runs no script at all.

let pool: Pool, close: () => Promise<void>, app: FastifyInstance;
beforeAll(async () => {
  resetEnv();
  ({ pool, close } = await freshDb());
  installServerEnv();
  app = await buildApp({ ...loadConfig(), LOG_LEVEL: "silent" }, pool);
  await app.ready();
});
afterAll(async () => { await app.close(); await close(); });

const done = (q: string) => app.inject({ method: "GET", url: `/api/sign/idp/done?${q}` });
const scripts = (html: string) => [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);

describe("the signing window's last page", () => {
  it("carries a signature's id and nothing else from its address", async () => {
    const id = "3f2b7c1e-8d4a-4f6b-9c2e-1a5d7e9f0b3c";
    const r = await done(`signed=${id}`);
    expect(r.statusCode).toBe(200);
    expect(r.body).toContain(id);
    expect(r.body).toContain("Signed. You can close this window.");
  });

  it("puts nothing it was sent into a script: a crafted id or error comes back as 'cancelled'", async () => {
    for (const q of [
      `signed=${encodeURIComponent("</script><script>eval(location.hash.slice(1))</script>")}`,
      `error=${encodeURIComponent("</script><script>alert(1)</script>")}`,
      `error=${encodeURIComponent("\"><img src=x onerror=alert(1)>")}`,
    ]) {
      const r = await done(q);
      expect(r.body).not.toMatch(/<script>alert|<script>eval|<img src=x/);
      expect(scripts(r.body)).toHaveLength(1);
      expect(r.body).toContain("cancelled");
      expect(r.body).toContain("Not signed.");
    }
    // Sila's own codes go through
    expect((await done("error=not_this_person")).body).toContain("not_this_person");
  });

  it("runs only its own script, pinned by hash", async () => {
    const r = await done("error=cancelled");
    const [s] = scripts(r.body);
    const csp = String(r.headers["content-security-policy"]);
    expect(csp).toContain(`'sha256-${createHash("sha256").update(s).digest("base64")}'`);
    expect(csp).toMatch(/default-src 'none'/);
    expect(csp).not.toContain("unsafe-inline' ;script");
    // the same script whatever the page says
    expect(scripts((await done("signed=3f2b7c1e-8d4a-4f6b-9c2e-1a5d7e9f0b3c")).body)[0]).toBe(s);
  });
});

describe("anything else the API answers", () => {
  it("runs no script", async () => {
    const r = await app.inject({ method: "GET", url: "/api/health" });
    expect(String(r.headers["content-security-policy"])).toBe("default-src 'none'; frame-ancestors 'none'");
  });
});

describe("the client's address behind the hosted app's proxies (Cloudflare, then Render's balancer)", () => {
  it("with TRUST_PROXY=2, a forged X-Forwarded-For doesn't name the client", async () => {
    const two = await buildApp({ ...loadConfig(), LOG_LEVEL: "silent", TRUST_PROXY: "2" }, pool);
    two.get("/api/test-ip", async (req) => ({ ip: req.ip }));
    await two.ready();
    // what the hosted app receives: the client's forged value, the address Cloudflare saw, Cloudflare's edge
    const r = await two.inject({ method: "GET", url: "/api/test-ip", remoteAddress: "10.26.128.5", headers: { "x-forwarded-for": "203.0.113.7,160.79.106.137, 162.158.110.122" } });
    expect(r.json().ip).toBe("160.79.106.137");
    await two.close();
  });
});

describe("Sila's own pages", () => {
  // a build as web/scripts/csp.mjs leaves it: each page's inline scripts pinned in a <meta> at the top of its <head>
  const page = (script: string, style = "") => {
    const hash = `'sha256-${createHash("sha256").update(script).digest("base64")}'`;
    const styleHash = style ? ` 'sha256-${createHash("sha256").update(style).digest("base64")}'` : "";
    return { hash, styleHash, html: `<!DOCTYPE html><html><head><meta http-equiv="Content-Security-Policy" content="script-src 'self' ${hash}; style-src 'self'${styleHash}; object-src 'none'; base-uri 'self'"/>${style ? `<style>${style}</style>` : ""}</head><body><script>${script}</script></body></html>` };
  };
  const home = page("self.__home=1", ".site-header{opacity:0}"), trade = page("self.__trade=1"), lost = page("self.__lost=1");
  let web: FastifyInstance;
  beforeAll(async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "sila-web-"));
    fs.mkdirSync(path.join(root, "trade")); fs.mkdirSync(path.join(root, "_next", "static"), { recursive: true });
    fs.writeFileSync(path.join(root, "index.html"), home.html);
    fs.writeFileSync(path.join(root, "trade", "index.html"), trade.html);
    fs.writeFileSync(path.join(root, "404.html"), lost.html);
    fs.writeFileSync(path.join(root, "_next", "static", "app.js"), "console.log(1)");
    web = await buildApp({ ...loadConfig(), LOG_LEVEL: "silent", WEB_ROOT: root }, pool);
    await web.ready();
    return async () => { await web.close(); fs.rmSync(root, { recursive: true, force: true }); };
  });
  const scriptSrc = (r: { headers: Record<string, unknown> }) => String(r.headers["content-security-policy"]).split("; ").find((d) => d.startsWith("script-src"));

  it("each page's policy names its own inline scripts and styles, and allows no other inline script or style", async () => {
    for (const [url, p] of [["/", home], ["/trade/", trade], ["/no-such-page/", lost]] as const) {
      const r = await web.inject({ method: "GET", url });
      expect(scriptSrc(r), url).toBe(`script-src 'self' ${p.hash}`);
      expect(String(r.headers["content-security-policy"]).split("; ").find((d) => d.startsWith("style-src")), url).toBe(`style-src 'self'${p.styleHash}`);
      expect(String(r.headers["content-security-policy"]), url).toMatch(/frame-ancestors 'self'.*object-src 'none'/);
    }
  });

  it("what isn't a page keeps the general policy", async () => {
    const r = await web.inject({ method: "GET", url: "/_next/static/app.js" });
    expect(r.statusCode).toBe(200);
    expect(r.headers["content-security-policy"]).toBeDefined();
  });
});
