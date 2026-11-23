// Customs, one post at a time.
const http = require("http"), fs = require("fs"), path = require("path"); const { chromium } = require("playwright");
const ROOT = process.env.ROOT || require("path").resolve(__dirname, "../../out"), OUT = "p8";
const T = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp", ".mp4": "video/mp4" };
const srv = http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split("?")[0])); if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html"); if (!fs.existsSync(f)) f = path.join(ROOT, "404.html"); r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
(async () => {
  await new Promise((r) => srv.listen(0, r)); const B = `http://127.0.0.1:${srv.address().port}`; const browser = await chromium.launch();
  const out = []; const ok = (c, m) => out.push((c ? "PASS " : "FAIL ") + m); const errs = [];
  const p = await (await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true })).newPage(); p.on("pageerror", (e) => errs.push(e.message));
  await p.goto(B + "/login/"); await p.evaluate(() => { localStorage.removeItem("sila_state"); localStorage.setItem("sila_session", JSON.stringify({ user: "demo", exp: Date.now() + 36e5 })); });
  try {
    // every officer sees every file that reached customs; the desk opens on the officer's own post (a file reaches the
    // post once the documents customs uses were sent: none has reached Novorossiysk yet)
    for (const [label, mustHave, mustNot] of [["Saint Petersburg", "SF-26-0416", "SF-26-0398"], ["Novorossiysk Port", "", "SF-26-0416"], ["Sheremetyevo Airport", "SF-26-0398", "SF-26-0416"], ["Pogranichny border", "SF-26-0389", "SF-26-0416"]]) {
      await p.goto(B + "/workspaces/", { waitUntil: "networkidle" });
      await p.locator("#ws-post").selectOption({ label });
      await p.locator("section", { has: p.locator("h2", { hasText: /^Customs$/ }) }).getByRole("button", { name: /Open/ }).click();
      await p.waitForURL(/\/customs\/?$/); await p.waitForLoadState("networkidle");
      const main = await p.locator("main").innerText();
      const at = await p.getByLabel("Location").evaluate((e) => e.selectedOptions[0].text);
      ok(at.startsWith(label), `${label}: the desk opens on the post (${at})`);
      ok((mustHave ? main.includes(mustHave) : /Nothing here/.test(main)) && !main.includes(mustNot), `${label}: shows ${mustHave || "nothing yet"}, not ${mustNot}`);
      await p.screenshot({ path: `${OUT}/${label.split(" ")[0]}.png`, fullPage: true });
      for (const u of ["/customs/arrivals/", "/customs/questions/", "/customs/brief/", "/customs/officers/", "/customs/lookup/"]) { await p.goto(B + u, { waitUntil: "networkidle" }); }
    }
    // the location widens the desk to every post
    await p.goto(B + "/customs/", { waitUntil: "networkidle" });
    await p.getByLabel("Location").selectOption("all"); await p.waitForTimeout(300);
    { const main = await p.locator("main").innerText(); ok(["SF-26-0416", "SF-26-0398", "SF-26-0389"].every((id) => main.includes(id)), "every post: the files of each"); }
    // switch post from the account menu
    await p.goto(B + "/customs/", { waitUntil: "networkidle" });
    await p.getByRole("button", { name: "Account" }).click();
    ok(await p.getByText("Switch post").count() > 0, "account menu offers Switch post");
  } catch (e) { console.log("ERROR", e.message.split("\n")[0]); await p.screenshot({ path: `${OUT}/error.png`, fullPage: true }); }
  ok(errs.length === 0, `no page errors ${errs.slice(0, 2).join(" | ")}`);
  console.log(out.join("\n"));
  await browser.close(); srv.close();
})();
