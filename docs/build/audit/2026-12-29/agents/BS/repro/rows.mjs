import { signIn } from "./lib.mjs";
const s = await signIn(process.argv[2]);
const st = (await s.get(`/api/state?files=${process.argv[3]}`)).body.state;
for (const i of st.shipments[0].checklist) console.log(i.key, i.type, i.owner, i.status ?? i.state ?? "", i.doc ?? "");
