import { createHash } from "node:crypto";
import fs from "node:fs";
import { parseArgs } from "node:util";
import { checkOnChain, httpRpc, installSha256, verifyBundle, type ProofBundle } from "@ledger/index";

// The open verifier: checks a Sila proof bundle without trusting Sila. It needs no account and no database; it reads
// the bundle (a file, or fetched from a Sila server's public API by the document's hash), the document if given, and
// asks the chain through the node you name.
//
//   npm run verify-proof -- --bundle proof.json --file invoice.pdf --rpc https://<a node of the anchor's chain>
//   npm run verify-proof -- --from https://<sila server> --file invoice.pdf --rpc https://...

installSha256((d) => createHash("sha256").update(d).digest());
const { values: o } = parseArgs({ options: { bundle: { type: "string" }, file: { type: "string" }, from: { type: "string" }, rpc: { type: "string" } } });
const fileHash = o.file ? createHash("sha256").update(fs.readFileSync(o.file)).digest("hex") : undefined;

let bundle: ProofBundle | undefined;
if (o.bundle) bundle = JSON.parse(fs.readFileSync(o.bundle, "utf8")) as ProofBundle;
else if (o.from && fileHash) {
  const r = (await (await fetch(`${o.from.replace(/\/$/, "")}/api/ledger/proof?file=${fileHash}`)).json()) as { registered?: boolean; proofs: (ProofBundle | { pending: true })[] };
  bundle = r.proofs.find((p): p is ProofBundle => !("pending" in p));
  if (!bundle) {
    console.log(r.proofs.length ? "PENDING the file is recorded; its batch isn't built yet"
      : r.registered ? "RECORDED the ledger records this file; its proof is for the file's parties: check the bundle they give you with --bundle"
      : "FAIL no event records this file");
    process.exit(1);
  }
} else {
  console.log("usage: verify-proof --bundle proof.json [--file doc.pdf] [--rpc URL]  |  --from https://sila --file doc.pdf [--rpc URL]");
  process.exit(2);
}

const mark = (ok: boolean | null) => (ok === true ? "PASS" : ok === false ? "FAIL" : "----");
let bad = 0;
if (fileHash) console.log(`file   ${fileHash}`);
for (const c of verifyBundle(bundle, fileHash)) {
  if (c.key === "anchor") continue;
  console.log(`${mark(c.ok)} ${c.key}: ${c.detail}`);
  if (c.ok === false) bad++;
}
if (!bundle.batch.anchor) console.log("---- anchor: the batch isn't anchored yet");
else if (!o.rpc) console.log(`---- anchor: transaction ${bundle.batch.anchor.tx} on chain ${bundle.batch.anchor.chainId}; give --rpc to ask the chain`);
else {
  const c = await checkOnChain(bundle, httpRpc(o.rpc));
  console.log(`${mark(c.ok)} anchor: ${c.detail}${c.at ? ` at ${c.at}` : ""}`);
  if (c.ok !== true) bad++;
}
process.exit(bad ? 1 : 0);
