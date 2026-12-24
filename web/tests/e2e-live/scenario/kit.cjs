// The scenario's harness, on top of the live runs' helpers (../lib.cjs): one password for every account in it (given
// as SCENARIO_PW, never written down), what each stage leaves for the next (ids, links) kept in out/scenario/ctx.json,
// the mail Sila sent read from the test server's outbox, screenshots numbered in the order they were taken, and the
// documents printed as their issuers would print them (docs.cjs).
const fs = require("fs");
const path = require("path");
const { start, acceptOrder } = require("../lib.cjs");
const { printPdf } = require("./docs.cjs");
const { T } = require("../ru.cjs");

const PW = process.env.SCENARIO_PW;
if (!PW) { console.log("ERROR set SCENARIO_PW: the password every account in the scenario signs in with"); process.exit(1); }
const DIR = path.resolve(__dirname, "../out/scenario");
const CTX = path.join(DIR, "ctx.json");
fs.mkdirSync(path.join(DIR, "shots"), { recursive: true });
fs.mkdirSync(path.join(DIR, "docs"), { recursive: true });

const load = () => (fs.existsSync(CTX) ? JSON.parse(fs.readFileSync(CTX, "utf8")) : {});
const save = (ctx) => fs.writeFileSync(CTX, JSON.stringify(ctx, null, 2));

/** a calendar day in Russia, n days from today */
const day = (n) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Moscow" }).format(new Date(Date.now() + n * 864e5));

async function stage(name, run) {
  const t = await start();
  const ctx = load();
  let shots = fs.readdirSync(path.join(DIR, "shots")).length;
  const { B, ok, page, main } = t;
  const k = {
    ...t, PW, ctx, day, DIR,
    save: () => save(ctx),
    /** a screenshot, numbered across the whole scenario */
    shot: async (p, label) => { shots++; await p.screenshot({ path: path.join(DIR, "shots", `${String(shots).padStart(3, "0")}-${label.replace(/[^\w-]+/g, "-")}.png`), fullPage: true }); },
    /** a document printed to PDF, ready to upload */
    pdf: async (file, spec) => printPdf(t.browser, spec, path.join(DIR, "docs", file)),
    /** the copy of the seller's collection instruction to its bank, on the bank's form: Sila fills none of it (the owner c61) */
    instruction: async (seller, bank, account) => printPdf(t.browser, { issuer: { name: bank ?? `${seller} bank`, color: "#1f3a5f" }, title: "Collection instruction", titleRu: "Инкассовое поручение",
      meta: [["Drawer", seller], ["Proceeds to", account ?? "—"]], blocks: [{ text: "Documents against payment. Charges for the drawer. If unpaid, hold the documents (URC 522)." }] }, path.join(DIR, "docs", `instruction-${seller.replace(/[^\p{L}\p{N}]+/gu, "-").toLowerCase()}.pdf`)),
    /** sign in as someone in the scenario (an e-mail address, or the staff username) */
    as: async (who, home, opts) => { const p = await page(who, opts); await t.signIn(p, who, PW, home); return p; },
    /** the newest e-mail Sila sent an address (and its first link), from the test server's outbox; `subject` in the core's
     * English, as T turns it; `body`: a pattern its text has (a file's notices share the file's subject) */
    mail: async (to, subject, body) => {
      for (let i = 0; i < 30; i++) {
        const r = await fetch(`${B}/api/test/mail?all=1&to=${encodeURIComponent(to)}`);
        const rows = r.ok ? await r.json() : [];
        const m = rows.map((x) => x.payload?.rendered).filter(Boolean).map((x) => ({ ...x, links: [...new Set(x.text.match(/https?:\/\/\S+/g) ?? [])] }))
          .find((x) => (!subject || T(subject).test(x.subject)) && (!body || body.test(x.text)));
        if (m) return { ...m, link: m.links[0] ? t.local(m.links[0]) : undefined };
        await new Promise((res) => setTimeout(res, 700));
      }
      return undefined;
    },
    /** go to a page fresh (a client-side route keeps the last state otherwise); a supplier on its link accepts the order first */
    go: async (p, url, wait = 1800) => { await p.goto("about:blank"); await p.goto(url.startsWith("http") ? url : `${B}${url}`); await p.waitForTimeout(wait); if (url.includes("/request/?t=")) await acceptOrder(p); },
    /** the first lines of the page, for a failure's message */
    seen: async (p, n = 30) => (await main(p).catch(() => "")).split("\n").filter(Boolean).slice(0, n).join(" / "),
  };
  // Sila's admin, for the mailbox (and whatever the stage needs from Sila)
  if (name !== "parties" || ctx.adminReady) k.admin = await k.as("admin", /\/admin\/$/);
  try {
    await run(k);
  } catch (e) {
    ok(false, `stopped: ${e.message.split("\n")[0]}`);
    // where it stopped, for the stage's .err (the scenario's own lines only)
    console.error((e.stack ?? "").split("\n").filter((l) => /e2e-live/.test(l)).slice(0, 4).join("\n"));
    // what each person's screen showed when it stopped
    fs.mkdirSync(path.join(DIR, "stopped"), { recursive: true });
    for (const [i, { who, p }] of t.pages.entries()) {
      if (p.isClosed()) continue;
      const tag = `${name}-${i}-${String(who).replace(/[^\w.-]+/g, "-")}`;
      await p.screenshot({ path: path.join(DIR, "stopped", `${tag}.png`), fullPage: true }).catch(() => {});
      console.error(`--- ${who} at ${p.url()}\n${(await main(p).catch(() => "")).split("\n").filter(Boolean).slice(0, 40).join(" / ")}`);
    }
  }
  save(ctx);
  fs.writeFileSync(path.join(DIR, `result-${name}.txt`), t.out.join("\n") + "\n");
  await t.finish();
}

module.exports = { stage, PW, day, DIR };
