import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { loadConfig } from "../../src/config";

// A6-09: the stack's app.env.example sets REGISTRY_WATCH=on, and server/.env.example describes it (with
// REGISTRY_WATCH_EVERY_HOURS) as the daily re-reading of each verified company's LEI record at GLEIF, a change held as an
// alert; nothing in the server reads either setting, and nothing writes the registry_watch table it would fill.

const stack = path.resolve(__dirname, "../../../infra/stack");

/** the app's environment as compose gives it: the x-app-env block (each ${X:-d} as its default, ${X} as a placeholder) and app.env */
function stackEnv(): Record<string, string> {
  const compose = fs.readFileSync(path.join(stack, "compose.yaml"), "utf8").split("\n");
  const at = compose.findIndex((l) => l.startsWith("x-app-env:"));
  const env: Record<string, string> = {};
  for (const l of compose.slice(at + 1)) {
    if (!/^\s/.test(l) && l.trim()) break;
    const m = /^\s+([A-Z_][A-Z0-9_]*):\s*(.*)$/.exec(l);
    if (!m) continue;
    env[m[1]] = m[2].replace(/^"|"$/g, "").replace(/\$\{([A-Z_]+):-([^}]*)\}/g, "$2").replace(/\$\{([A-Z_]+)\}/g, (_, k) => (/SECRET|TOKEN|PASSWORD/.test(k) ? `${k.toLowerCase()}-placeholder-0000000000000000` : "placeholder"));
  }
  for (const l of fs.readFileSync(path.join(stack, "app.env.example"), "utf8").split("\n")) {
    const m = /^([A-Z_][A-Z0-9_]*)=(.*)$/.exec(l.trim());
    if (m) env[m[1]] = m[2];
  }
  return env;
}

describe("A6-09: every setting the stack gives the app is one the server reads", () => {
  it("reads REGISTRY_WATCH as the stack sets it", () => {
    const env = stackEnv();
    loadConfig({ ...env, SMTP_URL: "smtp://mail.placeholder:587" });
    // every setting the stack's app.env.example gives is one the server's code reads
    const src = path.resolve(__dirname, "../../src");
    const known = fs.readdirSync(src, { recursive: true }).map(String).filter((f) => f.endsWith(".ts")).map((f) => fs.readFileSync(path.join(src, f), "utf8")).join("\n");
    const unread = Object.keys(env).filter((k) => fs.readFileSync(path.join(stack, "app.env.example"), "utf8").includes(`${k}=`) && !new RegExp(`\\b${k}\\b`).test(known));
    console.log(`A6-09: settings the stack gives that no server code reads: ${unread.join(", ") || "none"}`);
    expect(unread).toEqual([]);
  });
});
