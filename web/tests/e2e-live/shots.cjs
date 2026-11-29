// The by-hand review of the live suites (SHOTS=<dir>): every person's window, kept as it changes, to be looked at one by
// one. A window is kept when its page opens or moves, and after every step the suite checks, each time its visible text
// differs from the last kept of that person, so every state each person saw is kept once. <dir>/index.jsonl says, for
// each picture, whose window it is, the step the suite had reached and the address.
//
//   SHOTS=/tmp/shots node tests/e2e-live/everyone.cjs
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const DIR = process.env.SHOTS;
const SUITE = path.basename(process.argv[1] ?? "suite", ".cjs");
let n = 0, last = "";
const seen = new Map(), queue = new Map();
if (DIR) fs.mkdirSync(DIR, { recursive: true });

/** keep what `p` shows now, unless it shows what it showed when last kept (one at a time per page) */
function keep(p, who, why) {
  if (!DIR || p.isClosed()) return;
  const prev = queue.get(p) ?? Promise.resolve();
  const next = prev.then(async () => {
    if (p.isClosed()) return;
    await p.waitForLoadState("networkidle", { timeout: 4000 }).catch(() => {});
    const text = await p.evaluate(() => document.body?.innerText ?? "").catch(() => "");
    const url = p.url();
    if (!text.trim() || url === "about:blank") return;
    const h = crypto.createHash("sha1").update(`${url}\n${text}`).digest("hex");
    if (seen.get(p) === h) return;
    const k = ++n, f = `${SUITE}-${String(k).padStart(4, "0")}-${who.replace(/[^\w]+/g, "_")}.png`;
    // (a page that moves while it is taken: once more when it settles; kept only once it is on disk)
    const shot = () => p.screenshot({ path: path.join(DIR, f), fullPage: true }).then(() => true, () => false);
    if (!(await shot())) { await p.waitForLoadState("networkidle", { timeout: 4000 }).catch(() => {}); if (p.isClosed() || !(await shot())) return; }
    seen.set(p, h);
    fs.appendFileSync(path.join(DIR, "index.jsonl"), `${JSON.stringify({ n: k, suite: SUITE, who, step: last, why, url, file: f })}\n`);
  });
  queue.set(p, next.catch(() => {}));
}

module.exports = {
  /** a person's page as it opens: kept each time it moves */
  watch(p, who) {
    if (!DIR) return;
    p.on("framenavigated", (fr) => { if (fr === p.mainFrame()) keep(p, who, "opened"); });
  },
  /** a step the suite checked: every person's window as it stands */
  step(pages, msg) {
    if (!DIR) return;
    last = msg;
    for (const { who, p } of pages) keep(p, who, "step");
  },
  /** every picture taken before the suite ends */
  async done() { await Promise.all([...queue.values()]); },
};
