// API keys from the account page (docs/adr/0027): asked for, signed in again at Keycloak, shown once; the key reads and
// acts as its person, is refused what it may not do, and stops when revoked. Against the running local server.
const { T, K } = require("./ru.cjs");
const fs = require("fs"); const path = require("path"); const { chromium } = require("playwright");
const { keycloak } = require("./lib.cjs");

const B = process.env.BASE || "http://localhost:8080", PW = "sila-dev-password-2026", OUT = path.resolve(__dirname, "out");

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const out = []; const ok = (c, m) => { out.push((c ? "PASS " : "FAIL ") + m); if (process.env.TRACE) console.error(out[out.length - 1]); if (process.env.SHOTS) require("./shots.cjs").stepAll(`${c ? "" : "FAIL "}${m}`); return c; }; const errs = [];
  const reset = await fetch(`${B}/api/test/reset`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ scenario: "demo", password: PW }) });
  ok(reset.ok, "the demo database is reset");
  const browser = await chromium.launch();
  if (process.env.SHOTS) require("./shots.cjs").browser(browser);
  const page = async (lang = "ru", viewport = { width: 1360, height: 900 }) => {
    const c = await browser.newContext({ viewport }); const p = await c.newPage();
    p.on("pageerror", (e) => errs.push(e.message)); await c.addInitScript((l) => { try { localStorage.setItem("lang", l); } catch {} }, lang); return p;
  };
  const bearer = (key, method, url, body) => fetch(`${B}${url}`, { method, headers: { authorization: `Bearer ${key}`, ...(body ? { "content-type": "application/json" } : {}) }, body: body ? JSON.stringify(body) : undefined });

  const p = await page();
  await p.goto(`${B}/login/`);
  await keycloak(p, "e.sokolova@gorizont-trade.ru", PW);
  await p.waitForURL(/\/trade\/$/, { timeout: 20000 });
  await p.goto(`${B}/account/`); await p.waitForTimeout(1500);
  ok(await p.getByRole("heading", { name: T("API keys") }).isVisible(), "the account page has API keys");
  await p.screenshot({ path: path.join(OUT, "apikeys-1-card.png"), fullPage: true });

  // ---- ask for a key: name, what it may do, how long; then sign in again
  await p.getByRole("button", { name: T("Create a key") }).click();
  await p.getByPlaceholder(T("e.g. Our ERP")).fill("1С:ERP");
  await p.getByRole("radio", { name: T(/Read and act/) }).check();
  await p.getByLabel(T("Works for")).selectOption("365");
  await p.screenshot({ path: path.join(OUT, "apikeys-2-form.png"), fullPage: true });
  await p.getByRole("button", { name: T("Sign in again and create") }).click();
  ok(await p.locator("#kc-form-login").waitFor({ timeout: 20000 }).then(() => true, () => false), "asking for a key sends the person to sign in again at Keycloak");
  await keycloak(p, "e.sokolova@gorizont-trade.ru", PW);
  await p.waitForURL(/\/account\//, { timeout: 20000 });
  const shown = await p.getByText(T("Copy your key now: Sila shows it only this once")).waitFor({ timeout: 15000 }).then(() => true, () => false);
  ok(shown, "back on the account page, the key is made and shown once");
  const key = shown ? (await p.locator("code").first().innerText()).trim() : "";
  ok(T(/^sila_[A-Za-z0-9_-]{43}$/).test(key), "the key has its form");
  ok(!/apikey=/.test(p.url()), "the one-time token left the address bar");
  await p.screenshot({ path: path.join(OUT, "apikeys-3-shown.png"), fullPage: true });

  // ---- the key at work: reads as Elena at Gorizont, acts, never signs
  const st = await bearer(key, "GET", "/api/state");
  const sj = st.ok ? await st.json() : null;
  ok(st.status === 200 && sj?.viewer?.org === "gorizont" && sj.state.shipments.length > 0, "the key reads Elena's files at Gorizont");
  const file = sj?.state.shipments[0]?.id;
  const broker = file && sj.state.shipments[0].broker;
  if (broker) {
    const said = await bearer(key, "POST", "/api/commands/sendMessage", { args: [broker, { en: "Sent from our ERP", ru: "Отправлено из нашей ERP" }, file], key: `erp-msg-${Date.now()}` });
    ok(said.status === 200, `the key acts: a message to the broker on ${file} (${said.status})`);
  }
  const signed = await bearer(key, "POST", "/api/sign/begin", { title: "x", fields: [], act: { name: "appointBroker", args: [file] } });
  ok(signed.status === 403 && (await signed.json()).error === "sign_in_sila", "the key can't sign: acts that need a signature stay in Sila");

  // ---- shown once: the page again lists it by name, never the key
  await p.goto(`${B}/account/`); await p.waitForTimeout(1500);
  const text = await p.locator("main").innerText();
  ok(/1С:ERP/.test(text) && T(/Read and act/).test(text) && !text.includes(key), "the list names the key, never shows it again");

  // ---- Russian, on a phone
  const ru = await page("ru", { width: 390, height: 844 });
  await ru.context().addCookies(await p.context().cookies());
  await ru.goto(`${B}/account/`); await ru.waitForTimeout(1500);
  // (the live suites' build speaks English, home.ts: the card's Russian is the catalogue's, checked by the core tests'
  // text audit; here, that the card is there on a phone)
  ok(T(/API keys|API-ключи/).test(await ru.locator("main").innerText()), "the card is there on a phone");
  await ru.screenshot({ path: path.join(OUT, "apikeys-4-ru-phone.png"), fullPage: true });

  // ---- revoked, it stops at once
  await p.getByRole("button", { name: T("Revoke 1С:ERP") }).click(); await p.waitForTimeout(1200);
  const after = await bearer(key, "GET", "/api/state");
  ok(after.status === 401, "revoked, the key stops at once");
  ok(!/1С:ERP/.test(await p.locator("main").innerText()), "and leaves the list");

  ok(!errs.length, `no page errors${errs.length ? ": " + errs.slice(0, 3).join(" | ") : ""}`);
  await browser.close();
  console.log(out.join("\n"));
  process.exit(out.some((l) => l.startsWith("FAIL")) ? 1 : 0);
})().catch((e) => { console.log("ERROR " + (e.stack || e.message)); process.exit(1); });
