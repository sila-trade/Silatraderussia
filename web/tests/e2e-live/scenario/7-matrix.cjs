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
  let n = 1;
  // (the files that cover the remaining terms and bills run when named)
  for (const f of [...M.FILES, ...M.MORE]) {
    if (!want.includes(f.key)) { n++; continue; }
    try { await X.run(f, n); } catch (e) { k.ok(false, `${f.key}: stopped: ${e.message.split("\n")[0]}`); console.error((e.stack ?? "").split("\n").filter((l) => /e2e-live/.test(l)).slice(0, 4).join("\n")); }
    n++;
  }
});
