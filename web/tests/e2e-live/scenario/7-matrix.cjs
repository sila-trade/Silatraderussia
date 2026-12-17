// Stage 7, the matrix: ten imports of the goods that bring in the most bodies and documents, each on its own way to pay
// and to carry, two of them (a fifth) with defects planted in what their senders print and type. Each file is walked
// through every party's own screen (matrix.cjs): each does what its screen asks, and the journal of each file
// (out/scenario/matrix/) records what everyone was asked, did and saw, with what Sila's checks, customs and the
// agencies made of the defects. MATRIX=fish,tech runs those files only.
const { stage } = require("./kit.cjs");
const { matrix } = require("./matrix.cjs");
const M = require("./cast-matrix.cjs");

stage("matrix", async (k) => {
  const X = matrix(k);
  const want = (process.env.MATRIX || M.FILES.map((f) => f.key).join(",")).split(",");
  // each run its own numbers (its documents', its supplier's account, its credit's): a file run again on the same
  // database is no duplicate of the one before, which Sila rightly flags (matrix run, 7 December: the fish file run twice,
  // its invoice number and its credit's were on both files). Minutes since 1 December 2026, forty numbers to a run.
  let n = Math.floor((Date.now() - Date.parse("2026-12-01T00:00:00Z")) / 60000) * 40 + 1;
  // (the files that cover the remaining terms and bills, the user's pack and the problems along the way run when named)
  for (const f of [...M.FILES, ...M.MORE, ...(M.PACK ?? []), ...(M.TURNS ?? [])]) {
    if (!want.includes(f.key)) { n++; continue; }
    const opened = k.pages.length;
    try { await X.run(f, n); } catch (e) { k.ok(false, `${f.key}: stopped: ${e.message.split("\n")[0]}`); console.error((e.stack ?? "").split("\n").filter((l) => /e2e-live/.test(l)).slice(0, 4).join("\n")); }
    // each file's people close their windows once it is walked: every file opens its own, and a browser holding them all,
    // each kept at every step, gave out on the third file and no file after it started (matrix run, 7 December)
    for (const { p } of k.pages.splice(opened)) await p.context().close().catch(() => {});
    n++;
  }
});
