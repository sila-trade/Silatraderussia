// A phone's first load over 4G (docs/build/PREPARATION.md, A10 and T5): a person signed in opens their workspace with
// nothing in the browser's cache, then again with it, on a phone's screen; timed to the first screen (their files shown)
// and to the tariff loaded, with what crossed the network. Two profiles: Lighthouse's mobile one (150 ms round trip,
// 1.6 Mbps down, 750 Kbps up, the processor slowed four times) and the same processor on an unthrottled network.
// Against a running server with the test routes (BASE; the production stack: BASE=https://sila.localhost).
const { T, K } = require("./ru.cjs");
const { chromium } = require("playwright");
const { keycloak } = require("./lib.cjs");

const B = process.env.BASE || "http://localhost:8080", PW = "sila-dev-password-2026";
const PROFILES = [
  { name: "4G (Lighthouse's mobile profile)", net: { latency: 150, downloadThroughput: (1.6 * 1e6) / 8, uploadThroughput: (750 * 1e3) / 8 }, cpu: 4 },
  { name: "unthrottled network, same processor", net: null, cpu: 4 },
];

(async () => {
  const reset = await fetch(`${B}/api/test/reset`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ scenario: "demo", password: PW }) });
  if (!reset.ok) throw new Error(`reset: ${reset.status}`);
  const browser = await chromium.launch();
  const ctx = { ignoreHTTPSErrors: true };
  // signed in once, unthrottled: the session is what the timed loads carry
  const c0 = await browser.newContext(ctx), p0 = await c0.newPage();
  await p0.goto(`${B}/login/`); await keycloak(p0, "sokolova@gorizonttrade.ru", PW);
  await p0.waitForURL(/\/trade\/$/, { timeout: 30000 });
  const session = await c0.storageState(); await c0.close();

  for (const prof of PROFILES) {
    const c = await browser.newContext({ ...ctx, storageState: session, viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 3 });
    const p = await c.newPage();
    // TARIFF=off: the same load without the tariff, to see what it costs the first screen
    if (process.env.TARIFF === "off") await p.route("**/data/ru-tariff.json", (r) => r.abort());
    const cdp = await c.newCDPSession(p);
    await cdp.send("Network.enable");
    if (prof.net) await cdp.send("Network.emulateNetworkConditions", { offline: false, ...prof.net });
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: prof.cpu });
    for (const visit of ["empty cache", "cached"]) {
      let bytes = 0, tariff = null, requests = 0;
      const sizes = (r) => r.sizes().then((s) => { bytes += s.responseBodySize + s.responseHeadersSize; requests++; return s; }).catch(() => null);
      const onDone = async (r) => { const s = await sizes(r); if (r.url().includes("/data/ru-tariff.json") && s) tariff = { at: Date.now(), bytes: s.responseBodySize }; };
      p.on("requestfinished", onDone);
      const t0 = Date.now();
      await p.goto(`${B}/trade/`, { waitUntil: "commit" });
      await p.locator("main").getByText(T(/SF-\d\d-\d+/)).first().waitFor({ timeout: 120000 });
      const first = Date.now() - t0;
      const end = Date.now() + 120000;
      while (!tariff && Date.now() < end && process.env.TARIFF !== "off") await p.waitForTimeout(100);
      await p.waitForLoadState("networkidle").catch(() => {});
      p.off("requestfinished", onDone);
      const kb = (n) => `${Math.round(n / 1024)} KB`;
      console.log(`${prof.name}, ${visit}: first screen in ${(first / 1000).toFixed(1)} s; tariff ${tariff ? `in ${((tariff.at - t0) / 1000).toFixed(1)} s, ${kb(tariff.bytes)} over the network` : "not loaded"}; ${requests} requests, ${kb(bytes)} in all`);
    }
    await c.close();
  }
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
