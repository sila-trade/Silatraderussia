// After the live suites: no screen asks the server for the same thing dozens of times a second, which is what a screen
// whose effect runs again on every render does (the account page asked for its lists sixty times a second until the gap
// audit of 7 November, and no suite saw it: the page looked right). From the server's request log.
//   node tests/e2e-live/bursts.cjs ../server/server.log
const fs = require("fs");
const MAX = 40; // a second's requests for one path: many parties' browsers at once stay well under (the state, 15 at most)
const per = new Map();
for (const line of fs.readFileSync(process.argv[2], "utf8").split("\n")) {
  if (!line.includes('"incoming request"')) continue;
  let j; try { j = JSON.parse(line); } catch { continue; }
  const path = (j.req?.url ?? "").replace(/\?.*/, "").replace(/\/[0-9a-f-]{16,}/g, "/:id");
  const k = `${j.req?.method} ${path} @${Math.floor(j.time / 1000)}`;
  per.set(k, (per.get(k) ?? 0) + 1);
}
// each path at its busiest second
const most = new Map();
for (const [k, n] of per) { const p = k.replace(/ @\d+$/, ""); most.set(p, Math.max(most.get(p) ?? 0, n)); }
const worst = [...most].filter(([, n]) => n > MAX).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([p, n]) => `${p}: ${n} in one second`);
console.log(worst.length ? worst.map((x) => `FAIL ${x}`).join("\n") : `PASS no path asked more than ${MAX} times in a second`);
process.exit(worst.length ? 1 : 0);
