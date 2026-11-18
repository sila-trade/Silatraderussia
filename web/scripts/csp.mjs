// Every page of the static build gets its own content security policy for scripts and styles (docs/compliance/SECURITY.md):
// the inline scripts Next writes into each page (its data for the page, and Sila's language switch) and its inline style
// blocks pinned by their SHA-256,
// every other script only from the site itself, no plugins, and no <base> pointing elsewhere. It goes in as a <meta> at
// the top of <head>, before any script, so a static host serves it with no configuration; the host's own headers (or
// the app server's) add what a <meta> can't carry, such as frame-ancestors. Where both apply the browser enforces both,
// so a header that still allows inline scripts doesn't loosen this.
// node scripts/csp.mjs [out dir]   (run by `npm run build`)
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const OUT = path.resolve(process.argv[2] ?? "out");
const INLINE = /<script(?![^>]*\bsrc=)([^>]*)>([\s\S]*?)<\/script>/g;
// the inline <style> blocks a page carries (the site's header on the home page): pinned the same way, so no other inline
// style is applied; what scripts set on an element's style is the page's own code, which the policy doesn't govern
const STYLE = /<style([^>]*)>([\s\S]*?)<\/style>/g;

function* pages(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) yield* pages(p);
    else if (e.name.endsWith(".html")) yield p;
  }
}

let n = 0, scripts = 0;
for (const file of pages(OUT)) {
  let html = fs.readFileSync(file, "utf8");
  // a page built before keeps its old policy out: one policy, from this build
  html = html.replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/, "");
  const hashes = new Set();
  for (const m of html.matchAll(INLINE)) {
    if (/\btype="(application\/(ld\+)?json|text\/template)"/.test(m[1])) continue;
    hashes.add(`'sha256-${createHash("sha256").update(m[2], "utf8").digest("base64")}'`);
  }
  const styles = new Set([...html.matchAll(STYLE)].map((m) => `'sha256-${createHash("sha256").update(m[2], "utf8").digest("base64")}'`));
  if (!html.includes("<head>")) throw new Error(`${path.relative(OUT, file)}: no <head> to put the policy in`);
  const policy = [`script-src 'self' ${[...hashes].join(" ")}`.trim(), `style-src 'self' ${[...styles].join(" ")}`.trim(), "object-src 'none'", "base-uri 'self'"].join("; ");
  html = html.replace("<head>", `<head><meta http-equiv="Content-Security-Policy" content="${policy}"/>`);
  fs.writeFileSync(file, html);
  n++; scripts += hashes.size;
}
console.log(`csp: ${n} pages, ${scripts} inline scripts pinned`);
