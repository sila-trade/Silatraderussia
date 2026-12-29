import { signIn } from "./lib.mjs";
const s = await signIn(process.argv[2]);
const h = await s.get(`/api/ledger/history/${process.argv[3]}`);
for (const e of (h.body.events ?? []).slice(-3)) console.log(JSON.stringify(e.body).replace(/[0-9a-f]{64}/g, (x) => x.slice(0, 8) + "…").slice(0, 600));
