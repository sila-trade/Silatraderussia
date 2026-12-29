// BS (third audit): in a sandbox (SANDBOX=on: sila-ru), a member of Sila's own team who is not its administrator (the
// rules editor, i.tarasov) clears every company's files with one command (actions.ts clearFiles, policy canClearFiles:
// "isSila && inSandbox"). Run on a copy of the stand only: it deletes every file.
import { signIn } from "./lib.mjs";
const s = await signIn(process.argv[2] ?? "i.tarasov@sila.ru");
const before = (await s.get("/api/state")).body.state.shipments.length;
const r = await s.post("/api/commands/clearFiles", { args: ["BS audit: does a non-admin clear every company's files?"], key: `bs-clear-${Date.now()}` });
console.log("clearFiles as", process.argv[2] ?? "i.tarasov@sila.ru", "->", r.status, JSON.stringify(r.body).slice(0, 160));
const imp = await signIn("e.sokolova@gorizont-trade.ru");
const left = (await imp.get("/api/state")).body.state;
console.log(`files on Sila before: ${before}; Gorizont's files after: ${left.shipments.length}; its newest notice: ${JSON.stringify(left.notices?.[0]?.title?.ru ?? left.notices?.[0]?.title ?? "")}`);
