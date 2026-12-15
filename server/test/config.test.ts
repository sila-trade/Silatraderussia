import { describe, expect, it } from "vitest";
import { databaseUrl, loadConfig } from "../src/config";
import { dcsaFrom, EBL_INTEROP } from "../src/dcsa/pint";

// what a production host says outright (A6-02, A6-06, В-39)
const HOSTED = { TRUST_PROXY: "1", HOST_COUNTRY: "RU", STORAGE_LIMIT_MB: "40960" };

describe("configuration", () => {
  it("takes a provider's connection string as pasted, and DB_NAME picks the database", () => {
    expect(databaseUrl("postgresql+psycopg://u:p@h.example/neondb?sslmode=require", "sila")).toBe("postgresql://u:p@h.example/sila?sslmode=require");
    expect(databaseUrl("postgres://u:p@h.example/x", undefined)).toBe("postgres://u:p@h.example/x");
    expect(databaseUrl("postgresql://u:p@h.example:5432/neondb", "sila")).toBe("postgresql://u:p@h.example:5432/sila");
  });
  it("uses Render's own address when no public address is set", () => {
    const kc = { KEYCLOAK_URL: "https://id.sila.example", KEYCLOAK_CLIENT_SECRET: "c".repeat(32), KEYCLOAK_ADMIN_CLIENT_SECRET: "a".repeat(32) };
    const c = loadConfig({ DATABASE_URL: "postgresql://u:p@h/x", APP_SECRET: "x".repeat(40), RENDER_EXTERNAL_URL: "https://sila-app.onrender.com", NODE_ENV: "production", CLAMAV: "off", ...HOSTED, ...kc });
    expect(c.PUBLIC_URL).toBe("https://sila-app.onrender.com");
    expect(c.secure).toBe(true);
  });
  it("knows the commit it runs: the image's, else Render's (audit SR-16)", () => {
    const base = { DATABASE_URL: "postgresql://u:p@h/x", APP_SECRET: "x".repeat(40) };
    expect(loadConfig({ ...base, RENDER_GIT_COMMIT: "2b6d3e21aa" }).SOURCE_COMMIT).toBe("2b6d3e21aa");
    expect(loadConfig({ ...base, SOURCE_COMMIT: "abcdef12", RENDER_GIT_COMMIT: "2b6d3e21aa" }).SOURCE_COMMIT).toBe("abcdef12");
    expect(loadConfig({ ...base, SOURCE_COMMIT: "" }).SOURCE_COMMIT).toBeUndefined();
  });
  it("signs people in through Keycloak: in production it must be set, and its three settings go together", () => {
    const base = { DATABASE_URL: "postgresql://u:p@h/x", APP_SECRET: "x".repeat(40), PUBLIC_URL: "https://sila.example" };
    expect(() => loadConfig({ ...base, NODE_ENV: "production" })).toThrow(/Keycloak in production/);
    expect(() => loadConfig({ ...base, KEYCLOAK_URL: "https://id.sila.example" })).toThrow(/together/);
    expect(loadConfig({ ...base, KEYCLOAK_URL: "https://id.sila.example", KEYCLOAK_CLIENT_SECRET: "c".repeat(32), KEYCLOAK_ADMIN_CLIENT_SECRET: "a".repeat(32) })).toMatchObject({ KEYCLOAK_REALM: "sila", KEYCLOAK_CLIENT_ID: "sila-app", KEYCLOAK_ADMIN_CLIENT_ID: "sila-server" });
  });

  // (the gap audit of 7 November: these two guards no test reached)
  it("never sends documents to the reading model abroad from production, unless staging says so", () => {
    const base = { DATABASE_URL: "postgresql://u:p@h/x", APP_SECRET: "x".repeat(40), PUBLIC_URL: "https://sila.example", NODE_ENV: "production", CLAMAV: "off", ...HOSTED,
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
    const base = { DATABASE_URL: "postgresql://u:p@h/x", APP_SECRET: "x".repeat(40), PUBLIC_URL: "https://sila.example", NODE_ENV: "production", ...HOSTED,
      KEYCLOAK_URL: "https://id.sila.example", KEYCLOAK_CLIENT_SECRET: "c".repeat(32), KEYCLOAK_ADMIN_CLIENT_SECRET: "a".repeat(32) };
    expect(() => loadConfig(base)).toThrow(/CLAMAV is needed in production/);
    expect(loadConfig({ ...base, CLAMAV: "clamav:3310" }).CLAMAV).toBe("clamav:3310");
    expect(loadConfig({ ...base, CLAMAV: "off" }).CLAMAV).toBeUndefined();
    expect(() => loadConfig({ ...base, CLAMAV: "no" })).toThrow(/host:port, or off/);
    // outside production, unset is no scan
    expect(loadConfig({ DATABASE_URL: "postgresql://u:p@h/x", APP_SECRET: "x".repeat(40) }).CLAMAV).toBeUndefined();
  });

  it("rests when idle only in a sandbox: a deployment with real companies reads its database at every health check (QA AR-10)", () => {
    const base = { DATABASE_URL: "postgresql://u:p@h/x", APP_SECRET: "x".repeat(40), PUBLIC_URL: "https://sila.example", NODE_ENV: "production", CLAMAV: "off", ...HOSTED,
      KEYCLOAK_URL: "https://id.sila.example", KEYCLOAK_CLIENT_SECRET: "c".repeat(32), KEYCLOAK_ADMIN_CLIENT_SECRET: "a".repeat(32) };
    expect(() => loadConfig({ ...base, IDLE_AFTER_MINUTES: "10" })).toThrow(/IDLE_AFTER_MINUTES is for a sandbox/);
    expect(loadConfig({ ...base, IDLE_AFTER_MINUTES: "10", SANDBOX: "on" }).IDLE_AFTER_MINUTES).toBe(10);
    expect(loadConfig(base).IDLE_AFTER_MINUTES).toBe(0);
  });

  it("says in production where it runs, how many proxies stand in front and how much storage it has (a sandbox may leave where and how much out for now), and trusts no proxy unless told (A6-02, A6-06, В-39)", () => {
    const { TRUST_PROXY: _t, HOST_COUNTRY: _h, STORAGE_LIMIT_MB: _s, ...none } = { ...HOSTED, NODE_ENV: "production", CLAMAV: "off", DATABASE_URL: "postgresql://u:p@h/x", APP_SECRET: "x".repeat(40), PUBLIC_URL: "https://sila.example",
      KEYCLOAK_URL: "https://id.sila.example", KEYCLOAK_CLIENT_SECRET: "c".repeat(32), KEYCLOAK_ADMIN_CLIENT_SECRET: "a".repeat(32) };
    const said = (extra: Record<string, string>) => { try { loadConfig({ ...none, ...extra }); return ""; } catch (e) { return (e as Error).message; } };
    expect(said({})).toMatch(/TRUST_PROXY.*HOST_COUNTRY.*STORAGE_LIMIT_MB/);
    expect(said({ TRUST_PROXY: "1", HOST_COUNTRY: "RU" })).toMatch(/STORAGE_LIMIT_MB/);
    expect(said({ TRUST_PROXY: "1", STORAGE_LIMIT_MB: "100" })).toMatch(/HOST_COUNTRY/);
    expect(said({ TRUST_PROXY: "1", RU_PROXY: "https://gw.sila.example", STORAGE_LIMIT_MB: "100" })).toBe("");
    expect(said({ ...HOSTED })).toBe("");
    expect([said({ TRUST_PROXY: "2", SANDBOX: "on" }), said({ SANDBOX: "on" })]).toEqual(["", expect.stringMatching(/^Production needs: TRUST_PROXY[^;]*$/)]);
    // outside production nothing is trusted unless said
    expect(loadConfig({ DATABASE_URL: "postgresql://u:p@h/x", APP_SECRET: "x".repeat(40) }).TRUST_PROXY).toBe("false");
  });

  it("sends no e-mail through a service abroad from production, only a sandbox may (В-37)", () => {
    const base = { ...HOSTED, NODE_ENV: "production", CLAMAV: "off", DATABASE_URL: "postgresql://u:p@h/x", APP_SECRET: "x".repeat(40), PUBLIC_URL: "https://sila.example",
      KEYCLOAK_URL: "https://id.sila.example", KEYCLOAK_CLIENT_SECRET: "c".repeat(32), KEYCLOAK_ADMIN_CLIENT_SECRET: "a".repeat(32) };
    expect(() => loadConfig({ ...base, MAIL_TRANSPORT: "brevo", BREVO_API_KEY: "k" })).toThrow(/service abroad/);
    expect(() => loadConfig({ ...base, MAIL_TRANSPORT: "gmail", GMAIL_CLIENT_ID: "i", GMAIL_CLIENT_SECRET: "s" })).toThrow(/service abroad/);
    expect(loadConfig({ ...base, MAIL_TRANSPORT: "smtp", SMTP_URL: "smtps://u:p@mail.sila.example:465" }).MAIL_TRANSPORT).toBe("smtp");
    expect(loadConfig({ ...base, MAIL_TRANSPORT: "brevo", BREVO_API_KEY: "k", SANDBOX: "on" }).MAIL_TRANSPORT).toBe("brevo");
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
