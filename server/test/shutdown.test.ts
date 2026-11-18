import { spawn } from "node:child_process";
import { beforeAll, describe, expect, it } from "vitest";
import { freshDb } from "./db";

// The whole server, started as the host starts it and stopped as the host stops it on every deploy (SIGTERM): it says
// so, lets the e-mail in flight finish, closes its connections and exits cleanly, well within the host's grace period
// (the gap audit of 7 November: no test sent the stop signal; the live runs end their server with SIGKILL).

// (the test database, migrated; the server's own start-up does the rest)
beforeAll(async () => { const { close } = await freshDb(); await close(); });

describe("stopping the server", () => {
  it("on SIGTERM: says it is stopping and exits with 0", async () => {
    const port = 18_000 + Math.floor(Math.random() * 1000);
    const server = spawn(process.execPath, ["--import", "tsx", "src/main.ts"], {
      cwd: new URL("..", import.meta.url).pathname,
      env: { ...process.env, PORT: String(port), HOST: "127.0.0.1", NODE_ENV: "development", PUBLIC_URL: `http://127.0.0.1:${port}`, APP_SECRET: "s".repeat(48), LOG_LEVEL: "info" },
      stdio: ["ignore", "pipe", "pipe"],
    });
    let said = "";
    server.stdout.on("data", (d) => { said += String(d); });
    server.stderr.on("data", (d) => { said += String(d); });
    const exited = new Promise<number | null>((r) => server.once("exit", (code) => r(code)));
    let up = false;
    for (let i = 0; i < 120 && !up; i++) {
      up = await fetch(`http://127.0.0.1:${port}/api/health`).then((r) => r.ok, () => false);
      if (!up) await new Promise((r) => setTimeout(r, 500));
    }
    expect(up, said.slice(-2000)).toBe(true);
    const t0 = Date.now();
    server.kill("SIGTERM");
    const code = await exited;
    expect(code, said.slice(-2000)).toBe(0);
    expect(Date.now() - t0).toBeLessThan(25_000);
    expect(said).toMatch(/"msg":"stopping"/);
    expect(await fetch(`http://127.0.0.1:${port}/api/health`).then(() => "answered", () => "closed")).toBe("closed");
  }, 120_000);
});
