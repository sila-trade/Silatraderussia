// The account page, every step on it (the gap audit of 7 November: none but setting up the authenticator ran in a
// suite): a new password at Keycloak, the other sessions ended and an e-mail saying so; the authenticator on, recovery
// codes, the authenticator off, each with its e-mail; a passkey added and removed; what Sila holds downloaded; the
// daily e-mail and the time zone kept; a new e-mail address confirmed from the link, and the old address taking the
// account back. Then Keycloak's sign-in page in Russian. On the demo scenario.
//   BASE=http://localhost:8080 node tests/e2e-live/account.cjs
const { T, K } = require("./ru.cjs");
const fs = require("fs");
const { chromium } = require("playwright");
const { keycloak, totpOf } = require("./lib.cjs");
const B = process.env.BASE || "http://localhost:8080", PW = "sila-dev-password-2026";
const WHO = "i.smirnov@sevput-logistics.ru", NEW = "i.smirnov.new@sevput-logistics.ru";
const PW2 = "dalprodukt-compass-2026-r";

(async () => {
  // (SHOTS=<dir>: every window kept as it opens and after each check, for the review by hand: shots.cjs)
  const out = [], shotPages = []; const ok = (c, m) => { out.push((c ? "PASS " : "FAIL ") + m); if (process.env.TRACE) console.error(out[out.length - 1]); if (process.env.SHOTS) require("./shots.cjs").step(shotPages, `${c ? "" : "FAIL "}${m}`); return c; };
  const reset = await fetch(`${B}/api/test/reset`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ scenario: "demo", password: PW }) });
  ok(reset.ok, "the server is back to the demo scenario");
  const browser = await chromium.launch();
  const mails = async (to) => (await (await fetch(`${B}/api/test/mail?to=${encodeURIComponent(to)}&all=1`)).json()).map((r) => r.payload);
  /** the newest e-mail to an address made from `template` after `seen` of them, waited for */
  const mailOf = async (to, template, seen = 0) => {
    for (let i = 0; i < 30; i++) {
      const all = await mails(to);
      const m = all.slice(0, Math.max(0, all.length - seen)).find((x) => x.template === template);
      if (m) return m;
      await new Promise((r) => setTimeout(r, 400));
    }
    return undefined;
  };
  const count = async (to) => (await mails(to)).length;
  const local = (url) => (url ?? "").replace(/^https?:\/\/[^/]+/, B);
  const page = async (lang = "ru") => {
    const c = await browser.newContext({ viewport: { width: 1360, height: 900 } });
    await c.addInitScript((l) => localStorage.setItem("lang", l), lang);
    const p = await c.newPage();
    if (process.env.SHOTS) { const who = `person ${shotPages.length + 1}`; require("./shots.cjs").watch(p, who); shotPages.push({ who, p }); }
    p.errs = [];
    p.on("pageerror", (e) => p.errs.push(`page: ${e.message.slice(0, 160)}`));
    p.on("response", (r) => { if (r.url().startsWith(B) && r.status() >= 500) p.errs.push(`${r.status()} ${r.url().replace(B, "")}`); });
    return p;
  };
  const main = (p) => p.locator("main").innerText().catch(() => "");
  let secret = null;
  /** Keycloak, when it asks again before one of its steps: the password, then the code when one is set up */
  const again = async (p, pw) => {
    await p.waitForTimeout(800);
    if (await p.locator("#kc-form-login").count()) await keycloak(p, null, pw);
    await p.waitForTimeout(800);
    if (secret && (await p.locator("#otp").count())) { await p.fill("#otp", totpOf(secret)); await p.locator("#kc-login, [type=submit]").first().click(); }
  };
  const backHome = async (p) => { await p.waitForURL(/\/account\/\?done=1/, { timeout: 25000 }).catch(() => {}); await p.waitForTimeout(1500); };

  const p = await page();
  await p.goto(`${B}/login/`); await keycloak(p, WHO, PW);
  await p.waitForURL(/\/(trade|broker|workspaces)\//, { timeout: 20000 });
  const other = await page();
  await other.goto(`${B}/login/`); await keycloak(other, WHO, PW);
  await other.waitForURL(/\/(trade|broker|workspaces)\//, { timeout: 20000 });

  // ---- the page asks the server for its lists once, not on every render (it asked dozens of times a second before the
  // gap audit of 7 November)
  let asked = 0;
  const asking = (r) => { if (/\/api\/auth\/(credentials|api-keys)(\?|$)/.test(r.url())) asked++; };
  p.on("request", asking);
  await p.goto(`${B}/account/`); await p.waitForTimeout(3000);
  p.off("request", asking);
  ok(asked >= 2 && asked <= 4, `the account page asks for its lists once (${asked} requests in 3 seconds)`);

  // ---- a new password, at Keycloak
  let n = await count(WHO);
  await p.locator("main").getByRole("link", { name: T("Change it") }).click();
  await p.locator("#kc-passwd-update-form, #kc-form-login").first().waitFor({ timeout: 20000 });
  await again(p, PW);
  await p.locator("#kc-passwd-update-form").waitFor({ timeout: 20000 });
  await p.fill("#password-new", PW2); await p.fill("#password-confirm", PW2);
  await p.locator("#kc-passwd-update-form [type=submit]").first().click();
  await backHome(p);
  ok(T(/Saved/).test(await main(p)), "a new password, set on Keycloak's page, and back on the account page");
  ok(!!(await mailOf(WHO, "passwordChanged", n)), "Sila e-mails that the password was changed");
  ok((await other.request.get(`${B}/api/state`)).status() === 401, "the other session is signed out; this one stays");

  // ---- the authenticator on
  n = await count(WHO);
  await p.goto(`${B}/account/`); await p.waitForTimeout(1200);
  await p.getByRole("link", { name: T("Set it up") }).click();
  await p.locator("#kc-totp-settings-form, #kc-form-login").first().waitFor({ timeout: 20000 });
  await again(p, PW2);
  await p.locator("#kc-totp-settings-form").waitFor({ timeout: 20000 });
  secret = await p.locator("input[name=totpSecret]").inputValue();
  await p.fill("#totp", totpOf(secret));
  await p.locator("#kc-totp-settings-form [type=submit]").first().click();
  await backHome(p);
  ok(T(/Two-step sign-in\s*On/).test(await main(p)), "two-step sign-in is on");
  const on = await mailOf(WHO, "mfaChanged", n);
  ok(on?.data?.on === true, "Sila e-mails that two-step sign-in was turned on");

  // ---- recovery codes
  await p.getByRole("link", { name: T("Recovery codes") }).click();
  await p.waitForTimeout(1500); await again(p, PW2);
  const confirm = p.locator("#kcRecoveryCodesConfirmationCheck");
  await confirm.waitFor({ timeout: 20000 }).catch(() => {});
  const codes = await p.locator("ol, .kc-recovery-codes-list").first().innerText().catch(() => "");
  ok(/\w{4,}/.test(codes), "Keycloak shows the recovery codes to keep");
  if (await confirm.count()) { await confirm.check(); await p.locator("#saveRecoveryAuthnCodesBtn, [type=submit]").first().click(); }
  await backHome(p);
  ok(T(/New recovery codes/).test(await main(p)), "back on the account page, the recovery codes are kept");

  // ---- the authenticator off
  n = await count(WHO);
  await p.getByRole("link", { name: T("Turn it off") }).first().click();
  await p.waitForTimeout(1500); await again(p, PW2);
  await p.locator("#kc-accept").waitFor({ timeout: 20000 }).catch(() => {});
  if (await p.locator("#kc-accept").count()) await p.locator("#kc-accept").click();
  await backHome(p);
  ok(!T(/Two-step sign-in\s*On/).test(await main(p)) && T(/Set it up/).test(await main(p)), "two-step sign-in is off again");
  const off = await mailOf(WHO, "mfaChanged", n);
  ok(off?.data?.on === false, "Sila e-mails that two-step sign-in was turned off");
  secret = null;

  // ---- a passkey: Chromium's virtual authenticator stands in for the laptop's fingerprint reader
  const cdp = await p.context().newCDPSession(p);
  await cdp.send("WebAuthn.enable");
  await cdp.send("WebAuthn.addVirtualAuthenticator", { options: { protocol: "ctap2", transport: "internal", hasResidentKey: true, hasUserVerification: true, isUserVerified: true, automaticPresenceSimulation: true } });
  p.on("dialog", (d) => d.accept("Office laptop"));
  await p.goto(`${B}/account/`); await p.waitForTimeout(1200);
  await p.getByRole("link", { name: T("Add a passkey") }).click();
  await p.locator("#registerWebAuthn, #kc-form-login").first().waitFor({ timeout: 20000 });
  await again(p, PW2);
  // (Keycloak wires its button from a module script: the page is let load first, and the button pressed again if the
  // page didn't move on)
  await p.locator("#registerWebAuthn").waitFor({ timeout: 20000 }).catch(() => {}); await p.waitForLoadState("load");
  for (let i = 0; i < 2 && !/\/account\/\?done=1/.test(p.url()); i++) {
    if (await p.locator("#registerWebAuthn").count()) await p.locator("#registerWebAuthn").click().catch(() => {});
    await p.waitForURL(/\/account\/\?done=1/, { timeout: 15000 }).catch(() => {});
  }
  await p.locator("main").getByText("Office laptop").first().waitFor({ timeout: 20000 }).catch(() => {});
  ok(/Office laptop/.test(await main(p)), "a passkey added, under the name typed");
  await p.getByRole("link", { name: T("Remove Office laptop") }).click();
  await p.waitForTimeout(1500); await again(p, PW2);
  await p.locator("#kc-accept").waitFor({ timeout: 20000 }).catch(() => {});
  if (await p.locator("#kc-accept").count()) await p.locator("#kc-accept").click();
  await backHome(p);
  ok(!/Office laptop/.test(await main(p)), "and removed");

  // ---- what Sila holds, in one file
  const [dl] = await Promise.all([p.waitForEvent("download", { timeout: 20000 }), p.locator("main").getByRole("link", { name: T("Download") }).click()]);
  const data = JSON.parse(fs.readFileSync(await dl.path(), "utf8"));
  ok(JSON.stringify(data).includes(WHO) && /\.json$/.test(dl.suggestedFilename()), `the person's data downloads as one file (${dl.suggestedFilename()})`);

  // ---- the daily e-mail and the time zone, kept
  const daily = p.locator("main").getByRole("checkbox", { name: T("Send it") });
  const was = await daily.isChecked();
  await daily.click(); await p.waitForTimeout(1500);
  // (Russia's zones in the list; any other found by its name under «Другой часовой пояс»: c58)
  await p.locator("main").getByRole("combobox", { name: T("Time zone") }).selectOption("other"); await p.waitForTimeout(300);
  await p.locator("main").getByRole("textbox", { name: T("Search by city or zone") }).fill("London"); await p.waitForTimeout(300);
  await p.locator("main").getByRole("button", { name: /Великобритания|United Kingdom/ }).first().click(); await p.waitForTimeout(400);
  await p.reload(); await p.waitForTimeout(1500);
  ok((await daily.isChecked()) === !was, "the daily e-mail, turned " + (was ? "off" : "on") + ", stays so");
  ok((await p.locator("main").getByRole("combobox", { name: T("Time zone") }).inputValue()) === "Europe/London", "the time zone chosen stays");

  // ---- a new e-mail address: signed in again, confirmed from the link; the old address can take the account back
  n = await count(WHO);
  await p.locator("main").getByRole("button", { name: T("Change it") }).click();
  await p.getByLabel(T("New e-mail")).fill(NEW);
  await p.getByRole("button", { name: T("Send the link") }).click();
  await p.locator("#kc-form-login").waitFor({ timeout: 20000 }).catch(() => {});
  await again(p, PW2);
  await p.waitForURL(/\/account\/\?.*email=sent/, { timeout: 20000 }).catch(() => {}); await p.waitForTimeout(1200);
  if (!ok(T(/Open the link sent to the new address/).test(await main(p)), "after signing in again, the link goes to the new address")) {
    fs.mkdirSync(`${__dirname}/out`, { recursive: true });
    await p.screenshot({ path: `${__dirname}/out/account-email.png`, fullPage: true }).catch(() => {});
    console.log(`(at ${p.url().replace(/\?.*/, "")}: ${(await p.locator("body").innerText().catch(() => "")).split("\n").filter(Boolean).slice(0, 8).join(" / ")})`);
  }
  const link = await mailOf(NEW, "emailChange");
  await p.goto(local(link?.data?.url)); await p.waitForTimeout(2000);
  ok(T(`Your e-mail is now ${NEW}`).test(await main(p)), "the link opened, the address is changed");
  const told = await mailOf(WHO, "emailChanged", n);
  ok(told?.data?.to === NEW && /revert=/.test(told?.data?.url ?? ""), "the old address is told, with a link to take the account back");
  const back = await page();
  await back.goto(local(told?.data?.url)); await back.waitForTimeout(1200);
  await back.getByRole("button", { name: T("Take the account back") }).click(); await back.waitForTimeout(2000);
  ok(T(`Your account is back on ${WHO}`).test(await main(back)), "the old address takes the account back");
  ok((await p.request.get(`${B}/api/state`)).status() === 401, "and every session is signed out");
  const resetLink = await mailOf(WHO, "reset", n);
  ok(/\/reset-password\/\?token=/.test(resetLink?.data?.url ?? ""), "a link to set a new password goes to the address taken back");

  // ---- Keycloak's sign-in page in Russian, the realm's own language
  const ru = await page("ru");
  await ru.goto(`${B}/login/`);
  await ru.locator("#kc-form-login").waitFor({ timeout: 20000 });
  const words = await ru.locator("body").innerText();
  // (a message Keycloak has no words for shows as its key, in camelCase)
  const keys = words.match(/\b[a-z]+[A-Z][A-Za-z]+\b/g) ?? [];
  ok(/[А-Яа-яЁё]/.test(words) && !keys.length, `Keycloak's sign-in page in Russian, with no missing words${keys.length ? ` (${keys.slice(0, 4).join(", ")})` : ""}`);

  const errs = [...p.errs, ...other.errs, ...back.errs, ...ru.errs];
  ok(!errs.length, `no page errors ${errs.slice(0, 3).join(" | ")}`);
  console.log(out.join("\n"));
  if (process.env.SHOTS) await require("./shots.cjs").done();
  await browser.close();
})().catch((e) => { console.log("ERROR " + e.message + ((e.stack ?? "").match(/[\w-]+\.cjs:\d+/) ? ` (at ${(e.stack ?? "").match(/[\w-]+\.cjs:\d+/g).join(" < ")})` : "")); process.exit(1); });
