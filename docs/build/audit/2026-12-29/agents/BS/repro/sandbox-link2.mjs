// BS (third audit): the same sandbox door, for the unsigned acts a link may send, as the importer holding each of its
// file's links (the supplier's, the line's agent's). Each answer is the server's; nothing is signed.
import { signIn } from "./lib.mjs";
const BASE = process.env.BASE;
const imp = await signIn("e.sokolova@gorizont-trade.ru");
for (const f of ["SF-26-0412", "SF-26-0421", "SF-26-0361", "SF-26-0377", "SF-26-0418"]) {
  const st = (await imp.get(`/api/state?files=${f}`)).body.state;
  for (const r of st.requests.filter((x) => x.shipment === f && x.token)) {
    const h = { cookie: imp.jar.header(BASE), "x-sila-csrf": imp.csrf, "x-sila-link": r.token, "content-type": "application/json" };
    const as = async (name, args) => { const x = await fetch(`${BASE}/api/commands/${name}`, { method: "POST", headers: h, body: JSON.stringify({ args, key: `bs-${name}-${Date.now()}-${Math.random()}` }) }); return `${x.status} ${(await x.text()).slice(0, 90)}`; };
    console.log(`${f} link to ${r.to}:`);
    console.log("  updateDates (ETA moved a week):", await as("updateDates", [f, null, "2027-01-20"]));
    console.log("  confirmPayment (the seller: the money reached it):", await as("confirmPayment", [f]));
    console.log("  releaseByTelex:", await as("releaseByTelex", [f, "TLX-BS"]));
    console.log("  declineRequest:", await as("declineRequest", [r.id, { ru: "не наш документ", en: "BS" }]));
  }
}
