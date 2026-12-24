// The release build carries none of the sandbox's own screens (the owner, c12: «этого в той версии что выпускаем про
// песочницу быть не должно»): no «Начать сначала» route, and none of its words (lib/sila/sandbox-ui.ts). Run on the
// out/ of a live build made without NEXT_PUBLIC_SILA_SANDBOX=on: the Dockerfile runs it on every release image, CI on
// its live build. node scripts/check-release-build.mjs out
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const out = process.argv[2] ?? "out";
const words = [...readFileSync(new URL("../src/lib/sila/sandbox-ui.ts", import.meta.url), "utf8").matchAll(/b\("([^"]+)", "([^"]+)"\)/g)]
  .flatMap((m) => [m[1], m[2]]);
// a label another screen says too ("Причина", "Все досье") proves nothing; the sandbox's own sentences do, each as
// the string it is
const elsewhere = readdirSync(new URL("../src/lib/sila/", import.meta.url)).filter((f) => f.endsWith(".ts") && f !== "sandbox-ui.ts")
  .map((f) => readFileSync(new URL(`../src/lib/sila/${f}`, import.meta.url), "utf8")).join("\n");
const own = words.filter((w) => w.split(" ").length > 2 && !elsewhere.includes(`"${w}"`));
const bad = [];
if (existsSync(join(out, "admin", "reset"))) bad.push("the route /admin/reset/");
const walk = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
for (const f of walk(out).filter((f) => /\.(js|html|txt)$/.test(f))) {
  const s = readFileSync(f, "utf8");
  for (const w of own) if (s.includes(`"${w}"`)) bad.push(`${f}: «${w}»`);
}
if (bad.length) {
  console.error(`the release build carries the sandbox's own screens (web/src/lib/mode.ts SANDBOX_BUILD):\n  ${bad.slice(0, 20).join("\n  ")}`);
  process.exit(1);
}
console.log(`release build ok: no sandbox route, none of its ${own.length} own words`);
