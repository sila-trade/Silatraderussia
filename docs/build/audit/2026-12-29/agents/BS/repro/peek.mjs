// BS: what one seat's state carries (counts per list, and a sample of a document's fields). node peek.mjs <email> [files]
import { signIn } from "./lib.mjs";
const s = await signIn(process.argv[2]);
const r = await s.get(`/api/state${process.argv[3] ? `?files=${process.argv[3]}` : ""}`);
const st = r.body.state;
console.log(r.status, Object.fromEntries(Object.entries(st).map(([k, v]) => [k, Array.isArray(v) ? v.length : v && typeof v === "object" ? Object.keys(v).length : v])));
const d = Object.values(st.docs ?? {}).find((x) => x.fields || x.file);
if (d) console.log("doc sample:", d.id, d.type, Object.keys(d).join(","), d.file ? `file sha ${String(d.file.sha256).slice(0, 8)}…` : "");
console.log("people with e-mail:", Object.values(st.people ?? {}).filter((p) => p.email).length, "orgs:", Object.keys(st.orgs ?? {}).length, "messages:", (st.messages ?? []).length, "papers:", (st.papers ?? []).length);
