import type { NextConfig } from "next";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// The demo keeps each browser's copy of its data until that data changes. What it is made from (its companies, people,
// files, the checklist rules, the accounts' seats, the state's shape) is fingerprinted at build time, so a build that
// changes any of it refreshes every browser by itself: no number to remember to raise (the owner, 1 December: the new
// seats opened blank on a phone holding a demo seeded a week before).
const SEEDED_FROM = ["lib/sila/seed.ts", "lib/sila/demo-accounts.ts", "lib/sila/catalog.ts", "lib/sila/types.ts", "lib/auth.ts"];
const seedPrint = createHash("sha256").update(SEEDED_FROM.map((f) => readFileSync(join(process.cwd(), "src", f), "utf8")).join("\n")).digest("hex").slice(0, 16);

// The sandbox's own screens (`page.sandbox.tsx`, «Начать сначала») are built only for the demo and a sandbox deployment;
// the release build has neither their route nor their words (the owner, c12; lib/mode.ts SANDBOX_BUILD).
const sandboxBuild = process.env.NEXT_PUBLIC_SILA_MODE !== "live" || process.env.NEXT_PUBLIC_SILA_SANDBOX === "on";

// Static export: the whole app is plain files served from a CDN (no server, no cold start).
const nextConfig: NextConfig = {
  output: "export",
  pageExtensions: sandboxBuild ? ["sandbox.tsx", "tsx", "ts"] : ["tsx", "ts"],
  trailingSlash: true,
  images: { unoptimized: true },
  env: { NEXT_PUBLIC_SEED_PRINT: seedPrint },
};

export default nextConfig;
