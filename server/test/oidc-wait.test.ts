import http from "node:http";
import type { AddressInfo } from "node:net";
import type { FastifyInstance } from "fastify";
import type { Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildApp } from "../src/app";
import { loadConfig } from "../src/config";
import { freshDb } from "./db";

// Keycloak asleep or starting (a host that sleeps when idle answers 502 or 503 while it boots): signing in shows a page
// that says so and loads the same address again by itself, never an error, and goes on to Keycloak once it answers.
// Any request to Sila also wakes Keycloak.

let pool: Pool, close: () => Promise<void>, app: FastifyInstance;
let server: http.Server, base = "";
let up = false;
const hits: string[] = [];

beforeAll(async () => {
  ({ pool, close } = await freshDb());
  server = http.createServer((req, res) => {
    hits.push(req.url ?? "");
    if (!up) { res.writeHead(502); res.end("Bad Gateway"); return; }
    const realm = `${base}/realms/sila`;
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify({
      issuer: realm, authorization_endpoint: `${realm}/protocol/openid-connect/auth`, token_endpoint: `${realm}/protocol/openid-connect/token`,
      end_session_endpoint: `${realm}/protocol/openid-connect/logout`, jwks_uri: `${realm}/protocol/openid-connect/certs`,
    }));
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  const config = loadConfig({ ...process.env, KEYCLOAK_URL: base, KEYCLOAK_REALM: "sila", KEYCLOAK_CLIENT_ID: "sila-app", KEYCLOAK_CLIENT_SECRET: "stand-in-client-0001", KEYCLOAK_ADMIN_CLIENT_SECRET: "stand-in-admin-00001" });
  app = await buildApp(config, pool);
});
afterAll(async () => { await app?.close(); server.close(); await close(); });

describe("signing in while Keycloak starts", () => {
  it("shows a page that waits and tries again, in the person's language", async () => {
    const url = "/api/auth/oidc/start?return=%2Ftrade%2F";
    const r = await app.inject({ method: "GET", url });
    expect(r.statusCode).toBe(503);
    expect(r.headers["content-type"]).toMatch(/text\/html/);
    expect(r.headers["retry-after"]).toBe("5");
    expect(r.body).toContain("Sign-in is starting");
    expect(r.body).toContain(`<meta http-equiv="refresh" content="5;url=/api/auth/oidc/start?return=%2Ftrade%2F">`);
    expect(r.body).not.toMatch(/statusCode|Internal Server Error/);
    const ar = await app.inject({ method: "GET", url: "/api/auth/oidc/start", headers: { "accept-language": "ar-KW,ar;q=0.9,en;q=0.5" } });
    expect(ar.body).toContain(`dir="rtl"`);
    expect(ar.body).toContain("تسجيل الدخول قيد البدء");
  });

  it("carries on to Keycloak once it answers", async () => {
    up = true;
    const r = await app.inject({ method: "GET", url: "/api/auth/oidc/start?return=%2Ftrade%2F" });
    expect(r.statusCode).toBe(302);
    expect(r.headers.location).toMatch(new RegExp(`^${base}/realms/sila/protocol/openid-connect/auth\\?`));
  });

  it("is woken by any request to Sila", () => {
    // the first request above asked for the discovery document before any sign-in did
    expect(hits.filter((h) => h.endsWith("/.well-known/openid-configuration")).length).toBeGreaterThanOrEqual(3);
  });
});
