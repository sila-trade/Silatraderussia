import { describe, expect, it } from "vitest";
import { databaseUrl, loadConfig } from "../src/config";
import { dcsaFrom, EBL_INTEROP } from "../src/dcsa/pint";

describe("configuration", () => {
  it("takes a provider's connection string as pasted, and DB_NAME picks the database", () => {
    expect(databaseUrl("postgresql+psycopg://u:p@h.example/neondb?sslmode=require", "sila")).toBe("postgresql://u:p@h.example/sila?sslmode=require");
    expect(databaseUrl("postgres://u:p@h.example/x", undefined)).toBe("postgres://u:p@h.example/x");
    expect(databaseUrl("postgresql://u:p@h.example:5432/neondb", "sila")).toBe("postgresql://u:p@h.example:5432/sila");
  });
  it("uses Render's own address when no public address is set", () => {
    const kc = { KEYCLOAK_URL: "https://id.sila.example", KEYCLOAK_CLIENT_SECRET: "c".repeat(32), KEYCLOAK_ADMIN_CLIENT_SECRET: "a".repeat(32) };
    const c = loadConfig({ DATABASE_URL: "postgresql://u:p@h/x", APP_SECRET: "x".repeat(40), RENDER_EXTERNAL_URL: "https://sila-app.onrender.com", NODE_ENV: "production", CLAMAV: "off", ...kc });
    expect(c.PUBLIC_URL).toBe("https://sila-app.onrender.com");
    expect(c.secure).toBe(true);
  });
  it("signs people in through Keycloak: in production it must be set, and its three settings go together", () => {
    const base = { DATABASE_URL: "postgresql://u:p@h/x", APP_SECRET: "x".repeat(40), PUBLIC_URL: "https://sila.example" };
    expect(() => loadConfig({ ...base, NODE_ENV: "production" })).toThrow(/Keycloak in production/);
    expect(() => loadConfig({ ...base, KEYCLOAK_URL: "https://id.sila.example" })).toThrow(/together/);
    expect(loadConfig({ ...base, KEYCLOAK_URL: "https://id.sila.example", KEYCLOAK_CLIENT_SECRET: "c".repeat(32), KEYCLOAK_ADMIN_CLIENT_SECRET: "a".repeat(32) })).toMatchObject({ KEYCLOAK_REALM: "sila", KEYCLOAK_CLIENT_ID: "sila-app", KEYCLOAK_ADMIN_CLIENT_ID: "sila-server" });
  });

  // (the gap audit of 7 November: these two guards no test reached)
  it("never sends documents to the reading model abroad from production, unless staging says so", () => {
    const base = { DATABASE_URL: "postgresql://u:p@h/x", APP_SECRET: "x".repeat(40), PUBLIC_URL: "https://sila.example", NODE_ENV: "production", CLAMAV: "off",
      KEYCLOAK_URL: "https://id.sila.example", KEYCLOAK_CLIENT_SECRET: "c".repeat(32), KEYCLOAK_ADMIN_CLIENT_SECRET: "a".repeat(32), READER_PROVIDER: "claude", ANTHROPIC_API_KEY: "k".repeat(40) };
    expect(() => loadConfig({ ...base, ANTHROPIC_BASE_URL: "https://api.anthropic.com" })).toThrow(/outside Russia/);
    expect(loadConfig({ ...base, ANTHROPIC_BASE_URL: "https://reader.gateway.ru.example" }).READER_PROVIDER).toBe("claude");
    expect(loadConfig({ ...base, ANTHROPIC_BASE_URL: "https://api.anthropic.com", READER_ALLOW_ABROAD: "true" }).READER_PROVIDER).toBe("claude");
  });
  it("puts deliveries and titles on chain only with anchoring set up and a key seed", () => {
    const base = { DATABASE_URL: "postgresql://u:p@h/x", APP_SECRET: "x".repeat(40), PUBLIC_URL: "https://sila.example" };
    expect(() => loadConfig({ ...base, CHAIN_DOCUMENTS: `0x${"1".repeat(40)}` })).toThrow(/Deliveries on chain need anchoring/);
    expect(() => loadConfig({ ...base, ANCHOR_RPC_URL: "http://127.0.0.1:8545" })).toThrow(/together/);
  });

  it("scans uploads in production: the antivirus given, or turned off outright, never left out", () => {
    const base = { DATABASE_URL: "postgresql://u:p@h/x", APP_SECRET: "x".repeat(40), PUBLIC_URL: "https://sila.example", NODE_ENV: "production",
      KEYCLOAK_URL: "https://id.sila.example", KEYCLOAK_CLIENT_SECRET: "c".repeat(32), KEYCLOAK_ADMIN_CLIENT_SECRET: "a".repeat(32) };
    expect(() => loadConfig(base)).toThrow(/CLAMAV is needed in production/);
    expect(loadConfig({ ...base, CLAMAV: "clamav:3310" }).CLAMAV).toBe("clamav:3310");
    expect(loadConfig({ ...base, CLAMAV: "off" }).CLAMAV).toBeUndefined();
    expect(() => loadConfig({ ...base, CLAMAV: "no" })).toThrow(/host:port, or off/);
    // outside production, unset is no scan
    expect(loadConfig({ DATABASE_URL: "postgresql://u:p@h/x", APP_SECRET: "x".repeat(40) }).CLAMAV).toBeUndefined();
  });

  it("rests when idle only in a sandbox: a deployment with real companies reads its database at every health check (QA AR-10)", () => {
    const base = { DATABASE_URL: "postgresql://u:p@h/x", APP_SECRET: "x".repeat(40), PUBLIC_URL: "https://sila.example", NODE_ENV: "production", CLAMAV: "off",
      KEYCLOAK_URL: "https://id.sila.example", KEYCLOAK_CLIENT_SECRET: "c".repeat(32), KEYCLOAK_ADMIN_CLIENT_SECRET: "a".repeat(32) };
    expect(() => loadConfig({ ...base, IDLE_AFTER_MINUTES: "10" })).toThrow(/IDLE_AFTER_MINUTES is for a sandbox/);
    expect(loadConfig({ ...base, IDLE_AFTER_MINUTES: "10", SANDBOX: "on" }).IDLE_AFTER_MINUTES).toBe(10);
    expect(loadConfig(base).IDLE_AFTER_MINUTES).toBe(0);
  });

  it("takes a variable left empty as not set, and wants eBL interop's code and key together", () => {
    const base = { DATABASE_URL: "postgresql://u:p@h/x", APP_SECRET: "x".repeat(40) };
    const c = loadConfig({ ...base, ANCHOR_RPC_URL: "", ANCHOR_CHAIN_ID: "", DCSA_PLATFORM: " ", DCSA_SIGNING_KEY: "" });
    expect(c.ANCHOR_RPC_URL).toBeUndefined();
    expect(c.DCSA_PLATFORM).toBeUndefined();
    expect(() => loadConfig({ ...base, DCSA_PLATFORM: "SILA" })).toThrow(/DCSA_PLATFORM and DCSA_SIGNING_KEY together/);
    expect(() => loadConfig({ ...base, DCSA_PLATFORM: "TOO-LONG", DCSA_SIGNING_KEY: "k" })).toThrow(/DCSA_PLATFORM/);
  });

  it("keeps eBL interop set aside whatever is configured (the owner, 5 November)", async () => {
    const base = { DATABASE_URL: "postgresql://u:p@h/x", APP_SECRET: "x".repeat(40) };
    expect(EBL_INTEROP).toBe(false);
    // and eBLs issued in Sila on: Sila's own record of the bill between the file's parties; its standing as a Russian
    // electronic bill (ГИС ЭПД) comes later, and "off" leaves paper bills and sea waybills only (QA CF-06)
    expect(loadConfig(base).EBL).toBe("on");
    expect(loadConfig({ ...base, EBL: "off" }).EBL).toBe("off");
    expect(await dcsaFrom(loadConfig({ ...base, DCSA_PLATFORM: "SILA", DCSA_SIGNING_KEY: "not read while set aside" }))).toBeNull();
  });
});
