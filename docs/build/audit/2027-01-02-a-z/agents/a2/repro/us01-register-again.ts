// a2-01 (US-01 reopened): a second registration with an address never confirmed closes the first company, deletes the
// user row and its Keycloak user, and goes on with the deleted id. Run on a local stand (TEST_ROUTES=true, MAIL_TRANSPORT=log):
//   PUBLIC_URL=http://localhost:<port> BASE=$PUBLIC_URL PW=<a password> TEST_ROUTES_SECRET=<stand's> \
//   npx tsx --tsconfig server/tsconfig.json <this file>
// Expect at 14ab72ff: step 3 → 500 (auth.ts openFromLink reads u.id of undefined); step 4 → no_account; step 5 → 409 company_exists.
const BASE = process.env.BASE!, H = { "content-type": "application/json" };
const reg = (email: string) => fetch(`${BASE}/api/auth/register`, { method: "POST", headers: H, body: JSON.stringify({ consent: true, kind: "trading",
  company: { name: "ООО «Повтор Регистрация»", cr: "1137816432302", city: "Санкт-Петербург", email: "info@repro.test", customsCode: "7816342308" },
  person: { name: "Проверка Повтор", role: "Генеральный директор", email }, password: process.env.PW, lang: "ru" }) });
const mails = async (to: string) => (await (await fetch(`${BASE}/api/test/mail?to=${encodeURIComponent(to)}&all=1`, { headers: { "x-sila-test": process.env.TEST_ROUTES_SECRET! } })).json()) as any[];
(async () => {
  const email = `repro-${Date.now()}@repro.test`;
  console.log("1 register", (await reg(email)).status);
  console.log("2 register again, unconfirmed", (await reg(email)).status);
  const t = (await mails(email)).map((m) => m.payload?.rendered?.text ?? "").join("\n").match(/verify\/\?t=([\w-]+)/g) ?? [];
  const last = t.at(-1)?.split("=")[1];
  const v = await fetch(`${BASE}/api/auth/verify`, { method: "POST", headers: H, body: JSON.stringify({ token: last }) });
  console.log("3 confirm the latest link", v.status, (await v.text()).slice(0, 200));
  const s = await fetch(`${BASE}/api/auth/oidc/start?hint=${encodeURIComponent(email)}`, { redirect: "manual" });
  console.log("4 sign in", s.status, String(s.headers.get("location")).slice(0, 120));
  console.log("5 register a third time", (await reg(email)).status);
})();
