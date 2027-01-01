// A window that hasn't heard of a change acts on what it last saw. Two people at the importer have
// the same file open; one closes it (the supplier has sent documents into it, so it is cancelled); the other's window, its live updates cut, turns the file's sending to customs
// off: Sila refuses, says why on that screen, and the screen catches up with the file as it now stands, nothing changed.
//   BASE=http://localhost:8080 node tests/e2e-live/stale.cjs
const { T, K } = require("./ru.cjs");
const { chromium } = require("playwright");
const { keycloak } = require("./lib.cjs");
const B = process.env.BASE || "http://localhost:8080", PW = "sila-dev-password-2026", ID = "SF-26-0418";

(async () => {
  const out = []; const ok = (c, m) => { out.push((c ? "PASS " : "FAIL ") + m); if (process.env.TRACE) console.error(out[out.length - 1]); if (process.env.SHOTS) require("./shots.cjs").stepAll(`${c ? "" : "FAIL "}${m}`); return c; };
  const reset = await fetch(`${B}/api/test/reset`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ scenario: "demo", password: PW }) });
  ok(reset.ok, "the server is back to the demo scenario");
  const browser = await chromium.launch();
  if (process.env.SHOTS) require("./shots.cjs").browser(browser);
  const errs = [];
  /** a person signed in, on the file; `cut`: the window's live updates never arrive */
  const page = async (email, cut) => {
    const c = await browser.newContext({ viewport: { width: 1360, height: 900 } }); const p = await c.newPage();
    p.on("pageerror", (e) => errs.push(e.message));
    await c.addInitScript(() => localStorage.setItem("lang", "ru"));
    if (cut) await c.route("**/api/events**", (x) => x.abort());
    await p.goto(`${B}/login/`); await keycloak(p, email, PW);
    await p.waitForURL(/\/trade\/$/, { timeout: 20000 }); await p.waitForTimeout(1000);
    await p.goto(`${B}/trade/shipment/?id=${ID}`); await p.waitForTimeout(2000);
    return p;
  };
  const file = async (p) => (await (await p.request.get(`${B}/api/state`)).json()).state.shipments.find((s) => s.id === ID);
  const sokolova = await page("e.sokolova@gorizont-trade.ru", false);
  const volkov = await page("d.volkov@gorizont-trade.ru", true);

  // ---- Elena closes the file: others have worked on it, so it is cancelled, with her reason
  await sokolova.getByRole("button", { name: T("Cancel the shipment") }).click(); await sokolova.waitForTimeout(500);
  await sokolova.fill("#cx-why", "Заказ отменен");
  await sokolova.getByRole("dialog").getByRole("button", { name: T("Cancel the file") }).click(); await sokolova.waitForTimeout(2000);
  const cancelled = await file(sokolova);
  ok(!!cancelled?.cancelled, "Elena cancels the file");

  // ---- Dmitry's window hasn't heard, and acts on what it shows
  await volkov.waitForTimeout(2000);
  ok(await volkov.getByRole("button", { name: T("Cancel the shipment") }).count() === 1, "Dmitry's window, its live updates cut, still shows the file open");
  await volkov.getByRole("switch", { name: T(/sees the file/) }).click(); await volkov.waitForTimeout(600);
  const ask = volkov.getByRole("dialog");
  ok(T(/Stop customs seeing this file/).test(await ask.innerText().catch(() => "")), "it turns sending to customs off, which asks first");
  await ask.getByRole("button").last().click(); await volkov.waitForTimeout(2500);
  { const said = await volkov.locator("body").innerText();
    // (cancelling worked the file, so it is now Elena's: to Dmitry it is no longer there, c106, BS-04)
    ok(T(/The file was cancelled/).test(said) || T("What this change is about is no longer there. Reload the page.").test(said), `Sila refuses, and Dmitry's screen says why: the file was cancelled, or is no longer his (${said.split("\n").filter((x) => /cancel|refus|changed|reload|error/i.test(x)).slice(0, 6).join(" / ")})`); }
  { await volkov.waitForTimeout(1500); const now = await volkov.locator("body").innerText(), controls = await volkov.getByRole("button", { name: T("Cancel the shipment") }).count();
    // (the file shows cancelled, or, when the cancelling made the colleague its handler and Dmitry is no administrator,
    // it is no longer among his: each sees the files they handle, c106)
    ok(!controls && (T(/Cancelled on/).test(now) || T(/Shipment not found/).test(now)), `and the screen catches up: the file shows cancelled, or is no longer his (c106), its controls gone (${controls ? "«Close this file» still there; " : ""}${now.split("\n").slice(0, 40).join(" / ")})`); }
  ok(JSON.stringify((await file(sokolova)).customs) === JSON.stringify(cancelled.customs), "nothing changed on the file");

  ok(errs.length === 0, `no page errors ${errs.slice(0, 3).join(" | ")}`);
  console.log(out.join("\n"));
  await browser.close();
})().catch((e) => { console.log("ERROR " + e.message + ((e.stack ?? "").match(/[\w-]+\.cjs:\d+/) ? ` (at ${(e.stack ?? "").match(/[\w-]+\.cjs:\d+/g).join(" < ")})` : "")); process.exit(1); });
