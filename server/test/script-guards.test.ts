import { spawnSync } from "node:child_process";
import { describe, expect, it } from "vitest";

// The guards of the scripts run by hand against a database, Production's among them (create-admin runs there as a
// Render job): each refuses before it touches anything (the gap audit of 7 November: no test ran these scripts).

const run = (script: string, args: string[], env: Record<string, string>) => {
  const r = spawnSync("npx", ["tsx", `scripts/${script}.ts`, ...args], {
    cwd: new URL("..", import.meta.url).pathname, encoding: "utf8", timeout: 60_000,
    // (an address nothing listens at: a guard that let the script through would fail to connect, not change a database)
    env: { PATH: process.env.PATH ?? "", HOME: process.env.HOME ?? "", DATABASE_URL: "postgresql://nobody:x@127.0.0.1:1/none", APP_SECRET: "x".repeat(40), PUBLIC_URL: "https://sila.example", ...env },
  });
  return { code: r.status, said: `${r.stdout}${r.stderr}` };
};
const PROD = { NODE_ENV: "production", CLAMAV: "off", TRUST_PROXY: "1", HOST_COUNTRY: "RU", STORAGE_LIMIT_MB: "40960", KEYCLOAK_URL: "https://id.sila.example", KEYCLOAK_CLIENT_SECRET: "c".repeat(32), KEYCLOAK_ADMIN_CLIENT_SECRET: "a".repeat(32) };

describe("the scripts' guards", () => {
  it("db-reset is refused in production", () => {
    const r = run("db-reset", [], PROD);
    expect(r.code).not.toBe(0);
    expect(r.said).toMatch(/db-reset is refused in production/);
  });
  it("create-admin: no password rules skipped in production, and a password the rules refuse is refused", () => {
    const skip = run("create-admin", ["layla@sila.example", "Lyudmila Sokolova"], { ...PROD, ADMIN_PASSWORD: "short-but-ok-2026", ALLOW_ANY_PASSWORD: "1" });
    expect(skip.code).not.toBe(0);
    expect(skip.said).toMatch(/ALLOW_ANY_PASSWORD is refused in production/);
    const short = run("create-admin", ["layla@sila.example", "Lyudmila Sokolova"], { ...PROD, ADMIN_PASSWORD: "short" });
    expect(short.said).toMatch(/ADMIN_PASSWORD: at least 8 characters/);
    const named = run("create-admin", ["layla@sila.example", "Lyudmila Sokolova"], { ...PROD, ADMIN_PASSWORD: "layla@sila.example-2026" });
    expect(named.code).not.toBe(0);
    expect(named.said).toMatch(/ADMIN_PASSWORD: not your e-mail name/);
    expect(run("create-admin", [], PROD).said).toMatch(/usage: admin:create/);
  }, 120_000);
});
