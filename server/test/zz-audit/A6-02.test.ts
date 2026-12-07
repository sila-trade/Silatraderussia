import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { loadConfig } from "../../src/config";
import { jobByDefault, readsRussia } from "../../src/ops/connections";

// A6-02: the production stack (infra/stack: the in-Russia deployment) never says it runs in Russia: neither
// HOST_COUNTRY=RU nor RU_PROXY is set, so the Russian registers (ЕГРЮЛ, the FCS register of customs representatives) stay
// off by default and the regulation watcher skips every source that answers only from Russia (regulation/watch.ts:37).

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

describe("A6-02: the in-Russia production stack reads Russia's registers and sources", () => {
  it("runs as hosted in Russia", () => {
    const env = stackEnv();
    const config = loadConfig({ ...env, SMTP_URL: "smtp://mail.placeholder:587" });
    console.log(`A6-02: HOST_COUNTRY=${config.HOST_COUNTRY ?? "(unset)"}, RU_PROXY=${config.RU_PROXY ?? "(unset)"}, Russian registers by default: ${jobByDefault(config, "registries")}`);
    expect(readsRussia(config)).toBe(true);
  });
});
