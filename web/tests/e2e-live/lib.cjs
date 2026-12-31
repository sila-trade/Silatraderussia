// Helpers for the live runs: a browser per person, signing, polling the server's state, the test mailbox, and the
// screens every run goes through (registering, accepting an invitation, uploading papers).
// when this run began: the days the suites enter count from it
// a company's INN for a test registration: ten digits from its OGRN, with the check digit the Federal Tax Service's
// numbering gives (weights 2, 4, 10, 3, 5, 9, 4, 6, 8; the sum mod 11 mod 10)
const { T, K } = require("./ru.cjs");
const innFor = (ogrn) => {
  const base = `78${String(ogrn).replace(/\D/g, "").slice(-7)}`.padStart(9, "0");
  const w = [2, 4, 10, 3, 5, 9, 4, 6, 8];
  return base + String(w.reduce((a, k, i) => a + k * Number(base[i]), 0) % 11 % 10);
};
const T0 = Date.now();
const fs = require("fs"); const path = require("path"); const { chromium } = require("playwright");
const B = process.env.BASE || "http://localhost:8080", OUT = path.resolve(__dirname, "out");
// the server's test routes answer only with the secret it was started with (QA SEC-20): every run's calls to them carry it
const plainFetch = globalThis.fetch;
globalThis.fetch = (url, init = {}) => (String(url).includes("/api/test/")
  ? plainFetch(url, { ...init, headers: { ...init.headers, "x-sila-test": process.env.TEST_ROUTES_SECRET ?? "" } }) : plainFetch(url, init));
// PHONE=1: every person works on a phone's screen instead of a laptop's (Sila's staff at their desks)
const LAPTOP = { width: 1360, height: 900 }, SCREEN = process.env.PHONE ? { width: 390, height: 844 } : LAPTOP;
const PDF = (tag) => Buffer.from(`%PDF-1.7\n% ${tag}\n1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] >> endobj\ntrailer << /Root 1 0 R >>\n%%EOF\n`);

/**
 * Keycloak's sign-in page (docs/adr/0015), in Sila's look: the address (filled in when Sila sent one), the password,
 * and the authenticator code when the person has one.
 */
async function keycloakImpl(p, user, pw) {
  // Keycloak's own form, not the Sila page the browser is leaving
  const form = p.locator("#kc-form-login");
  await form.waitFor({ timeout: 20000 });
  const name = form.locator("#username");
  if (user && (await name.count()) && (await name.isEditable()) && !(await name.inputValue())) await name.fill(user);
  await form.locator("#password").fill(pw);
  await form.locator("#kc-login").click();
}
/**
 * After the e-mail's confirmation link: the link opens the session itself (audit 3, US-20: straight in, no second
 * password); Keycloak's sign-in, the address filled in, only where it can't.
 */
async function afterConfirmImpl(p, user, pw) {
  // (at Keycloak's sign-in, or already in a workspace or back on the link it came from)
  const there = (u) => /\/realms\//.test(u) || /^\/(trade|broker|customs|agency|admin|workspaces|request)\//.test(new URL(u).pathname);
  if (!there(p.url())) await p.waitForURL((u) => there(u.toString()), { timeout: 20000 });
  if (/\/realms\//.test(p.url())) await keycloakImpl(p, user, pw);
}
/**
 * sign in the signing drawer: the statement confirmed, then its confirm button (the last one), and the proof. A
 * person in a seat signs in again at Keycloak in the window that opens (unless they did a little while ago in this
 * session); someone on a request link types their name and the code Sila e-mailed to the company (read from the test
 * mailbox), unless they typed one a little while ago in this browser.
 */
/**
 * On a request link, the first act that speaks for the company asks for the code Sila e-mails it (policy.ts LINK_SPEAKS;
 * audit 29.12, BS-08), in the signing panel «Подтвердите, что это ваша компания»: a name and the code, once a browser.
 */
const linkCodePanel = (p) => p.getByLabel(T("Review and sign")).filter({ hasText: T("Confirm it is your company") });
async function linkCodeImpl(p, name) {
  // (once at a time: the panel answered here isn't answered again by the page's handler below)
  if (p.codeBusy || !(await linkCodePanel(p).count())) return false;
  p.codeBusy = true;
  try { await signHereImpl(p, name ?? p.signer ?? "Сотрудник компании"); } finally { p.codeBusy = false; }
  return true;
}
/** any page: the panel, wherever it opens before the script's next step, is answered (Playwright's locator handler) */
async function answerLinkCodeImpl(p) {
  await p.addLocatorHandler(linkCodePanel(p), () => linkCodeImpl(p), { noWaitAfter: true });
}
async function signHereImpl(p, secret, button) {
  const sd = p.getByLabel(T("Review and sign"));
  await sd.getByText(T(/^(Sign in again|Password confirmed at .+|Code confirmed at .+|Your full name|Your full name and the code Sila e-mailed)$/)).first().waitFor({ timeout: 10000 });
  // the panel is drawn on the screen, not inside a card of the page (a frosted card clips a fixed panel to itself)
  const box = await sd.boundingBox(), vh = p.viewportSize()?.height;
  if (box && vh && Math.abs(box.height - vh) > 2) throw new Error(`the signing panel is drawn inside the page: ${Math.round(box.height)}px of the screen's ${vh}`);
  const name = sd.locator("#sign-name");
  // a company whose papers name its signatories: the signer picks theirs (the one named, else the first on the list)
  if (await name.count() && (await name.evaluate((e) => e.tagName)) === "SELECT") {
    const listed = await name.locator("option").allInnerTexts();
    await name.selectOption(listed.includes(secret) ? secret : listed[1]);
  } else if (await name.count()) await name.fill(secret);
  const code = sd.locator("#sign-code");
  if (await code.count()) await code.fill(await mailedCode(p));
  await sd.locator("input[type=checkbox]").check();
  const confirm = button ? sd.getByRole("button", { name: T(button)}) : sd.getByRole("button").last();
  // signed in again a little while ago in this session (on a link, the code typed in this browser): the statement
  // signs without the sign-in window
  if ((await name.count()) || (await sd.getByText(T(/^(Password|Code) confirmed at/)).count())) await confirm.click();
  else {
    const [win] = await Promise.all([p.context().waitForEvent("page", { timeout: 15000 }), confirm.click()]);
    await keycloakImpl(win, null, secret);
    await win.waitForEvent("close", { timeout: 20000 }).catch(() => {});
    // a sign-in window still open: what it says goes with the error below
    if (!win.isClosed()) p.signWin = (await win.locator("body").innerText().catch(() => "")).split("\n").filter(Boolean).slice(0, 8).join(" / ") + ` @ ${win.url().replace(/\?.*/, "")}`;
  }
  // signed, the panel shows it a moment and closes; the act goes once it has
  await sd.waitFor({ state: "detached", timeout: 20000 }).catch(() => {});
  if (await sd.count()) throw new Error(`signing didn't finish: ${(await sd.innerText()).split("\n").slice(-6).join(" / ")}${p.signWin ? ` | sign-in window: ${p.signWin}` : ""}`);
  await p.waitForTimeout(600);
}

/** the code Sila e-mailed to the bank whose link this page is on: its address from the link's state, the code from the mailbox */
// (a run on a hosted platform, where the test routes are off, reads it from that platform's outbox instead: useMailedCode)
let mailedCodeFrom = null;
const useMailedCode = (fn) => { mailedCodeFrom = fn; };
async function mailedCode(p) {
  if (mailedCodeFrom) return mailedCodeFrom(p);
  // (the link is the one the page is on, however the suite opened it: set by openOnLink, or read from its address)
  const link = p.link ?? new URL(p.url()).searchParams.get("t");
  const res = await p.request.get(`${B}/api/state`, { headers: link ? { "x-sila-link": link } : {} });
  const body = await res.text();
  let r; try { r = JSON.parse(body); } catch {}
  if (!r?.state) throw new Error(`the link's state, for the code Sila mailed: ${res.status()} ${body.slice(0, 160)}`);
  const to = r.state.orgs[r.me.org]?.email;
  for (let i = 0; i < 20; i++) {
    const m = (await (await fetch(`${B}/api/test/mail?to=${encodeURIComponent(to)}`)).json())?.payload;
    if (m?.template === "signCode") return m.data.code;
    await p.waitForTimeout(300);
  }
  throw new Error(`no signing code e-mailed to the bank (${to})`);
}

/** an authenticator app: the code now for the secret Keycloak's set-up page carries (RFC 6238: SHA-1, 30 s, 6 digits) */
function totpOf(secret, at = Date.now()) {
  const msg = Buffer.alloc(8); msg.writeBigUInt64BE(BigInt(Math.floor(at / 30000)));
  const h = require("crypto").createHmac("sha1", Buffer.from(secret, "utf8")).update(msg).digest();
  const o = h[h.length - 1] & 15;
  return String((((h[o] & 127) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3]) % 1e6).padStart(6, "0");
}
/** Keycloak's set-up page for an authenticator: read its secret, enter the code; the secret, for the codes after */
async function enrolImpl(p, pw) {
  // Keycloak asks for the password again first when the sign-in is more than a few minutes old
  await p.locator("#kc-totp-settings-form, #kc-form-login").first().waitFor({ timeout: 20000 });
  if (await p.locator("#kc-form-login").count()) await keycloakImpl(p, null, pw);
  await p.locator("#kc-totp-settings-form").waitFor({ timeout: 20000 });
  const secret = await p.locator("input[name=totpSecret]").inputValue();
  await p.fill("#totp", totpOf(secret));
  await p.locator("#kc-totp-settings-form").locator("[type=submit]").first().click();
  return secret;
}

/** The goods of a new shipment, picked as a user does: each line found in the EAEU tariff by its code, then added. */
const dotted = (hs) => hs.replace(/^(\d{4})(\d{2})(\d{3})(\d)$/, "$1 $2 $3 $4");
async function pickGoodsImpl(p, codes, id = "goods-search", say = {}) {
  for (const c of codes) {
    await p.fill(`#${id}`, c);
    const row = p.locator("ul[aria-label] button").filter({ hasText: T(dotted(c))}).first();
    await row.waitFor({ timeout: 20000 });
    await row.click(); await p.waitForTimeout(150);
    await sayProductsImpl(p, c, say);
  }
}

/**
 * What the goods under a code are, where the code alone doesn't settle their documents (product-choice.tsx), as the
 * declarant knows its goods: `say.listed` the regulations or rows they are (matched against each choice with its rows),
 * `say.device` a medical device; none of these otherwise. Asked with the code, so nothing asks it later.
 */
async function sayProductsImpl(p, c, say = {}) {
  const set = p.locator(`[role=group][aria-label*="${dotted(c)}"]`).last();
  // (a pick that was meant and has no question to answer is a failure, never a silent pass)
  if (!(await set.count())) { if (say.device || say.listed?.length) throw new Error(`no goods question for ${dotted(c)}, though the run says what the goods are`); return []; }
  const boxes = set.locator("li > label"), n = await boxes.count(), picked = [];
  for (let i = 0; i < n - 1; i++) {
    const text = ((await boxes.nth(i).textContent()) ?? "").replace(/\s+/g, " ");
    const device = /medical device|Медицинское изделие/.test(text);
    if (device ? say.device : (say.listed ?? []).some((re) => re.test(text))) { await boxes.nth(i).locator("input").check(); picked.push(text); }
  }
  if (!picked.length) await boxes.nth(n - 1).locator("input").check();
  await p.waitForTimeout(100);
  return picked;
}

/**
 * Once booked, the dates (YYYY-MM-DD), set on the opened file's key facts as the importer does: the new-file form
 * doesn't ask for them. Done when the file shows them ("Change dates").
 */
async function setDatesImpl(p, etd, eta) {
  // (no dates yet: the key facts' line «Даты отправки и прибытия неизвестны» with «Указать» beside it, c76)
  const open = p.locator("#dates").getByRole("button", { name: T(/^Give$/) }).first();
  await open.waitFor({ timeout: 20000 }); await open.click(); await p.waitForTimeout(300);
  const dlg = p.getByRole("dialog");
  await dlg.locator("input[data-day]").nth(0).fill(etd); await dlg.locator("input[data-day]").nth(1).fill(eta);
  await dlg.getByRole("button", { name: T(/^Save the new dates$/) }).click();
  await p.getByRole("button", { name: T(/^Change dates$/) }).first().waitFor({ timeout: 20000 });
}

/** Where the goods leave from, picked as a user does: the place found by its name in UN/LOCODE's list, then chosen. */
async function pickPlaceImpl(p, name) {
  await p.fill("#place", name.split(/[,(]/)[0].trim());
  const row = p.locator("ul[aria-label] button").first();
  await row.waitFor({ timeout: 20000 });
  await row.click(); await p.waitForTimeout(150);
}

/** A port a transport document names, picked from UN/LOCODE's list as a user does (the form names none until then). */
async function pickPortImpl(p, name, id = "e-pol") {
  await p.fill(`#${id}`, name.split(/[,(]/)[0].trim());
  const row = p.locator("ul[aria-label] button").first();
  await row.waitFor({ timeout: 20000 });
  await row.click(); await p.waitForTimeout(150);
}

/** The bill's port of loading, picked from UN/LOCODE's list when the form doesn't already name one (Art. 176(3)). */
async function blPortImpl(p, name) {
  const pol = p.locator("#bl-pol");
  if (!(await pol.count()) || (await pol.inputValue()).trim()) return;
  await pickPortImpl(p, name, "bl-pol");
}

/** the supplier reads the order on its file and accepts it before anything it sends: nothing when the page has no order to answer */
async function acceptOrderImpl(p) {
  const a = p.locator("#order").getByRole("button", { name: T(/^Accept the order$/) });
  if (!(await a.count().catch(() => 0))) return false;
  await a.first().click(); await p.waitForTimeout(1500);
  if (await linkCodeImpl(p)) await p.waitForTimeout(1200);
  return true;
}

/**
 * The invoice gives each line's origin, which its sender's signature certifies (ТК ЕАЭС ст. 29, Решение Совета ЕЭК № 49
 * п. 23); or, `yes`
 * false, its first line leaves it out, and a certificate of origin is asked
 */
async function certifyOriginImpl(p, yes = true) {
  const first = p.locator("#l0-origin");
  if (!yes && await first.count()) await first.selectOption("");
}

/** The invoice states the terms of delivery the file is opened on (Incoterms 2020, ТК ЕАЭС ст. 40), as a supplier's does */
async function termsImpl(p, rule, place) {
  if (!(await p.locator("#e-incoterm").count())) return;
  if (await p.locator("#e-incoterm-rule").count()) await p.selectOption("#e-incoterm-rule", rule);
  await p.fill("#e-incoterm", place);
}

/** sign in: Sila's sign-in goes straight to Keycloak's page, and back to the person's workspace */
async function signInImpl(p, user, pw, home) {
  await p.goto(`${B}/login/`);
  await keycloakImpl(p, user, pw);
  await p.waitForURL(home, { timeout: 20000 }); await p.waitForTimeout(800);
}

async function start() {
  fs.mkdirSync(OUT, { recursive: true });
  // (`expectRefusal`: a refusal the script itself sets out to show, by its words)
  const out = [], errs = [], refused = [], expected = [];
  const expectRefusal = (re) => { expected.push(re); };
  // (SHOTS=<dir>: every person's window kept after each step, for the review by hand: shots.cjs)
  const ok = (c, m) => { out.push((c ? "PASS " : "FAIL ") + m); if (process.env.TRACE) console.error(out[out.length - 1]); if (process.env.SHOTS) require("./shots.cjs").step(pages, `${c ? "" : "FAIL "}${m}`); return c; };
  // (in a UTF-8 locale, as a person's computer runs: under POSIX, Chromium drops a file whose name isn't ASCII, and a
  // Russian document named in Cyrillic never reaches the form)
  const browser = await chromium.launch({ env: { ...process.env, LANG: process.env.LANG || "C.UTF-8" } });
  /** a browser for one person: English on a laptop, or (opts) another language and screen */
  // every person's browser, for a picture of each when a run stops
  const pages = [];
  const page = async (who, opts = {}) => {
    const c = await browser.newContext({ viewport: opts.viewport ?? (who === "Sila" ? LAPTOP : SCREEN), ...(process.env.SHOTS_VIEW ? { deviceScaleFactor: 2 } : {}) }); const p = await c.newPage();
    pages.push({ who: who ?? "page", p });
    // AUDIT=<module>: a module handed each person's page as it opens, to keep what the person sees (the by-hand audit)
    if (process.env.AUDIT) require(process.env.AUDIT)(p, who ?? "page");
    if (process.env.SHOTS) require("./shots.cjs").watch(p, who ?? "page");
    p.on("pageerror", (e) => errs.push(`${who ?? "page"}: ${e.message}`));
    // (each browser starts in Russian, the language Sila opens in; a choice the person makes from the language menu stays)
    await c.addInitScript((lang) => { try { if (!localStorage.getItem("lang")) localStorage.setItem("lang", lang); } catch {} }, opts.lang ?? "ru");
    // any refusal a person reads ("Not done: …", components/live.tsx) is a screen that offered what Sila won't do: the run
    // fails with its text, wherever the script was (the owner, 31 October: errors surfaced, not met by people)
    await c.exposeFunction("__silaRefused", (m) => { refused.push(`${who ?? "page"}: ${m}`); if (process.env.TRACE) console.error(`REFUSED ${who}: ${m}`); });
    await c.addInitScript(() => window.addEventListener("sila-problem", (e) => { const d = e.detail; window.__silaRefused?.(typeof d === "string" ? d : d?.en ?? JSON.stringify(d)); }));
    await answerLinkCodeImpl(p);
    return p;
  };
  const file = (name, tag = name) => { const f = path.join(OUT, name.replace(/[^\w.-]+/g, "-")); fs.writeFileSync(f, PDF(tag)); return f; };
  const main = (p) => p.locator("main").innerText();
  const keycloak = keycloakImpl, signHere = signHereImpl, afterConfirm = afterConfirmImpl;
  // (a state the server didn't give says why, with its status and answer, where a suite reads it: never `undefined`
  // read on as if it were a state; run 53046524572, "reading 'orgs'")
  let stateMiss = "";
  const state = async (p) => {
    const link = p.link ?? (/\/request\//.test(p.url()) ? new URL(p.url()).searchParams.get("t") : null);
    const r = await p.request.get(`${B}/api/state`, { headers: link ? { "x-sila-link": link } : {} });
    const body = await r.text();
    try { const st = JSON.parse(body).state; if (st) return st; } catch {}
    stateMiss = `${r.status()} ${body.slice(0, 160)} (on ${p.url()})`;
    return undefined;
  };
  const until = async (p, f, ms = 15000) => { const end = Date.now() + ms; let last; while (Date.now() < end) { await linkCodeImpl(p).catch(() => {}); last = await state(p); if (last && f(last)) return last; await p.waitForTimeout(400); } if (!last) throw new Error(`no state from /api/state: ${stateMiss}`); return last; };
  /** the broker takes on a shipment its client asked it to clear, from its requests (nothing when it isn't asked) */
  /**
   * What the declaration states that no document gives, on the broker's sheet (the owner, 21 December 2026; filing.ts
   * declarationGaps): the customs office of entry (box 29) at a post inland, and by road the preliminary information's
   * number (box 44). Approval waits for them; a sheet that asks neither is left as it is.
   */
  const fillDeclarationBoxes = async (p, { entryPost = "10716060", preNo = "RU/221226/000000123", wagons = "52012345" } = {}) => {
    const post = p.locator("#decl-entry-post"), pre = p.locator("#decl-pre-no"), wg = p.locator("#decl-wagons");
    if (!(await post.count()) && !(await pre.count()) && !(await wg.count())) return false;
    if (await post.count() && !(await post.inputValue())) await post.fill(entryPost);
    if (await pre.count() && !(await pre.inputValue())) await pre.fill(preNo);
    // (by rail across a break of gauge, the wagons after the transfer, box 18: audit 3 TF-04)
    if (await wg.count() && !(await wg.inputValue())) await wg.fill(wagons);
    // (by its name: a day field's calendar button is in the same form)
    const save = p.locator("form").filter({ has: p.locator("#decl-entry-post, #decl-pre-no, #decl-wagons") }).getByRole("button", { name: T(/^Save$/) });
    if (await save.count() && await save.first().isEnabled()) { await save.first().click(); await p.waitForTimeout(1500); }
    return true;
  };
  /** the signatory approves the declaration, stating first what its sheet asks that no document gives (one step for
   * every suite: a suite that approved without it waited on a button the sheet held, rail's wagons in run 53046524572) */
  const approveDeclaration = async (p) => {
    await fillDeclarationBoxes(p);
    await p.getByRole("button", { name: T(/^Approve the declaration$/) }).click();
  };
  const takeShipment = async (brk, fileId) => {
    const s = await until(brk, (st) => (st.asked ?? []).some((x) => x.id === fileId) || st.shipments.some((x) => x.id === fileId && x.broker), 20000);
    if (!(s?.asked ?? []).some((x) => x.id === fileId && x.askedAt)) return false;
    await brk.goto(`${B}/broker/requests/`); await brk.waitForTimeout(1500);
    await onPagesImpl(brk, fileId);
    await brk.locator("li").filter({ hasText: T(fileId)}).getByRole("button", { name: T(/^Accept$/) }).click(); await brk.waitForTimeout(1200);
    return !!(await until(brk, (st) => st.shipments.some((x) => x.id === fileId && x.broker)))?.shipments.some((x) => x.id === fileId && x.broker);
  };
  /** the link in the last e-mail to an address: an account's mail carries it as data, a request's in its text */
  // (the e-mail goes out once the server's own work on the act is done, the registration's screening among it: waited for)
  // the newest e-mail's link to an address; `not`: a link already read there, so an e-mail still on its way isn't
  // mistaken for the one before it (run 377: the supplier's request link read as its account invitation)
  const mailTo = async (to, not) => {
    for (let i = 0; i < 40; i++) {
      const m = (await (await fetch(`${B}/api/test/mail?to=${encodeURIComponent(to)}`)).json())?.payload;
      const url = m?.data?.url ?? m?.rendered?.text?.match(/https?:\/\/\S+/)?.[0];
      if (url && url !== not) return url;
      await new Promise((r) => setTimeout(r, 500));
    }
    return undefined;
  };
  /** the link in the newest e-mail to an address now, without waiting */
  const lastMailUrl = async (to) => { const m = (await (await fetch(`${B}/api/test/mail?to=${encodeURIComponent(to)}`)).json())?.payload; return m?.data?.url ?? m?.rendered?.text?.match(/https?:\/\/\S+/)?.[0]; };
  const local = (url) => (url ?? "").replace(/^https?:\/\/[^/]+/, B);
  const signIn = signInImpl;
  /** accept the invitation e-mailed to `email`, set a password, sign in at Keycloak, land in `home` */
  const accept = async (email, pw, home) => {
    const p = await page(email);
    await p.goto(local(await mailTo(email))); await p.waitForTimeout(1200);
    await p.fill("#password", pw); await p.fill("#again", pw);
    await p.getByRole("button", { name: T(/^Accept$/) }).click();
    await afterConfirm(p, email, pw);
    await p.waitForURL(home, { timeout: 20000 }); await p.waitForTimeout(800);
    return p;
  };
  /** register a company through /register, confirm the e-mail, sign in at Keycloak, land in its workspace */
  const register = async (kind, f) => {
    const p = await page(f.personEmail);
    await p.goto(`${B}/register/`); await p.waitForTimeout(800);
    await p.getByRole("button", { name: T(kind)}).click();
    await p.fill("#r-name", f.name); await p.fill("#r-cr", f.cr); await p.fill("#r-city", f.city); await p.fill("#r-email", f.email);
    if (f.licence) await p.fill("#r-licence", f.licence);
    // a trading company's code in Russian customs' system
    if (await p.locator("#r-customsCode").count()) await p.fill("#r-customsCode", f.customsCode ?? innFor(f.cr));
    if (await p.locator("#r-consent").count()) await p.check("#r-consent");
    await p.fill("#r-person", f.person); await p.fill("#r-role", f.role); await p.fill("#r-personEmail", f.personEmail);
    await p.fill("#r-pw", f.pw); await p.fill("#r-pw2", f.pw);
    await p.getByRole("button", { name: T(/Register and start/) }).click(); await p.waitForTimeout(1500);
    await p.goto(local(await mailTo(f.personEmail)));
    await afterConfirm(p, f.personEmail, f.pw);
    await p.waitForURL((u) => !/\/realms\/|verify-email/.test(u.toString()), { timeout: 20000 }); await p.waitForTimeout(2000);
    return p;
  };
  /** registering's second step: every paper the workspace asks for, each uploaded and signed */
  const papers = async (p, pw, base, nums = {}) => {
    await p.goto(`${B}${base}/`); await p.waitForTimeout(1500);
    let n = 0;
    for (let i = 0; i < 5; i++) {
      const up = p.locator("main").getByRole("button", { name: T(/^Add$/) });
      if (!(await up.count())) break;
      await up.first().click(); await p.waitForTimeout(400);
      await p.locator("input[type=file]").first().setInputFiles(file(`paper-${base.slice(1)}-${i}.pdf`)); await p.waitForTimeout(1500);
      // the form starts empty: the paper's own number, the registration's and the licence's as the company registered them
      await p.fill("#e-number", [nums.cr, nums.licence][i] ?? `P-${base.slice(1)}-${i}`);
      if (await p.locator("#e-validUntil").count()) await p.fill("#e-validUntil", "2027-06-30");
      // (a carrier's conditions of carriage come with its carrier code: a line's SMDG code; refused without one)
      if (await p.locator("#p-code").count() && !(await p.locator("#p-code").inputValue())) await p.fill("#p-code", nums.carrierCode ?? "ASCL");
      await p.getByRole("button", { name: T(/^Sign and add$/) }).click(); await p.waitForTimeout(400);
      await signHere(p, pw); await p.waitForTimeout(1500); n++;
    }
    return n;
  };
  /**
   * A party the file's eBL passes through registers from its link before it acts (policy: mustRegister): its link
   * shows nothing to upload until then. Sila e-mails the company's contact; the account is set up from that e-mail,
   * and the page is signed in as the company, on the link.
   */
  const registerOnLink = async (p, token, name, pw, email, who = "the party") => {
    p.link = token; await p.goto("about:blank"); await p.goto(`${B}/request/?t=${token}`); await p.waitForTimeout(1800);
    const text = await p.locator("main").innerText();
    ok(T(/Register for the electronic bill of lading/).test(text) && (await p.getByRole("button", { name: T(/^Register$/) }).count()) === 1 && !(await p.getByRole("button", { name: T("Create my account") }).count()),
      `${who}'s link asks it once to register for the eBL, before it issues, holds or passes it`);
    // (below the step the link leads with: the setup never stands above what is asked of the party)
    const reg = text.search(T(/Register for the electronic bill of lading/)), lead = text.search(T(/Your turn|Waiting for|Asked of you/));
    ok(lead < 0 || lead < reg, `${who}'s eBL registration stands below what its link leads with`);
    await p.getByLabel(T("Your name")).fill(name);
    const was = await lastMailUrl(email);
    await p.getByRole("button", { name: T(/^Register$/) }).click(); await p.waitForTimeout(2000);
    ok(T(/Check your e-mail/).test(await p.locator("main").innerText()), `${who} registers from its link; Sila e-mails its contact`);
    await p.goto(local(await mailTo(email, was))); await p.waitForTimeout(1200);
    if (await p.locator("#password").count()) { await p.fill("#password", pw); await p.fill("#again", pw); }
    await p.getByRole("button", { name: T(/^Accept$/) }).click();
    await afterConfirm(p, email, pw); await p.waitForURL(/\/trade\//, { timeout: 20000 }); await p.waitForTimeout(800);
    // its link now opens the file in its account, at its seat (a bank keeps its link)
    await p.goto(`${B}/request/?t=${token}`); await p.waitForURL(/\/trade\/shipment\//, { timeout: 8000 }).catch(() => {}); await p.waitForTimeout(1800);
    return p;
  };
  /** the line or its agent accepts an eBL surrendered to it for delivery, signed: the delivery order is then its to issue */
  const acceptSurrender = async (p, token, pw) => {
    await p.goto("about:blank"); await p.goto(`${B}/request/?t=${token}`); await p.waitForTimeout(1800);
    const b = p.getByRole("button", { name: T(/^Accept the surrender$/) });
    await b.first().waitFor({ timeout: 10000 }).catch(() => {});
    if (!(await b.count())) return false;
    await b.first().click(); await p.waitForTimeout(400); await signHere(p, pw, "Sign and send"); await p.waitForTimeout(1500);
    return true;
  };
  /** open an item on a request link and choose its file; false when the link doesn't offer it */
  const openOnLink = async (p, token, name) => {
    p.link = token; await p.goto("about:blank"); await p.goto(`${B}/request/?t=${token}`); await p.waitForTimeout(1800);
    await acceptOrderImpl(p);
    const row = p.locator("li").filter({ hasText: T(name)}).getByRole("button", { name: T(/^(Upload|Send a correction|Fix)$/) });
    if (!(await row.count())) return false;
    await row.first().click(); await p.waitForTimeout(500);
    await p.locator("input[type=file]").first().setInputFiles(file(`${name}.pdf`)); await p.waitForTimeout(1500);
    return true;
  };
  /** the form's sign button: signs and sends, or says why it can't */
  /** the seller's bank, where the document asks it and the suite left it empty (the commercial invoice on open account,
   * the proforma paid in advance or under a credit: asksBank in components/sila/entry.tsx): its bank as its invoices state it */
  const bankIfAsked = async (p) => {
    for (const [id, v] of [["#e-payBank", "Bank of China, Zhongshan Branch"], ["#e-payBic", "BKCHCNBJ45A"], ["#e-payAccount", "7182 5560 3301 4497"]])
      if (await p.locator(id).count() && !(await p.locator(id).inputValue())) await p.fill(id, v);
  };
  const send = async (p, secret, what, button = /Sign and (send into the file|add)/) => {
    await bankIfAsked(p);
    const b = p.getByRole("button", { name: T(button)});
    // (a button that isn't there is said with what the screen shows, never waited on until the suite stops)
    if (!(await b.count())) return ok(false, `${what}: no button to sign it: ${(await main(p)).split("\n").slice(0, 16).join(" / ")}`);
    if (await b.isDisabled()) return ok(false, `${what}: can't be signed: ${(await p.locator("[role=dialog]").innerText()).split("\n").slice(-4).join(" / ")}`);
    await b.click(); await p.waitForTimeout(400);
    await signHere(p, secret);
    return true;
  };
  /**
   * The deal first (TRADE-FLOWS S3): the seller's proforma invoice from its link, with the bank it is paid through. Under
   * a collection or on open account it is all the seller is asked for until it is in; its shipping documents follow, and
   * the importer's forwarder is asked then. `secret`: the name typed on a link, a password in a seat.
   */
  const proformaOnLink = async (p, token, secret, { number, currency = "RUB", desc, hs, qty, unitPrice, origin, bank, bic, account }) => {
    if (!(await openOnLink(p, token, "Proforma invoice"))) return ok(false, `the link has no proforma invoice to send: ${(await main(p)).split("\n").slice(0, 20).join(" / ")}`);
    await p.fill("#e-number", number); await p.fill("#e-date", day(-3)); await p.selectOption("#e-currency", currency);
    await p.fill("#l0-desc", desc); if (await p.locator("#l0-hs").count()) await p.fill("#l0-hs", hs); await p.fill("#l0-qty", String(qty)); await p.fill("#l0-unitPrice", String(unitPrice));
    if (await p.locator("#l0-origin").count()) await p.locator("#l0-origin").selectOption(origin).catch(() => p.fill("#l0-origin", origin));
    // (the seller's bank only where money moves on the proforma: paid in advance, or under a credit; then all three)
    if (await p.locator("#e-payBank").count()) {
      await p.fill("#e-payBank", bank); await p.fill("#e-payBic", bic);
      await p.fill("#e-payAccount", account ?? "6222 0210 0112 3456 789");
    }
    return ok(await send(p, secret, "the proforma invoice"), "the supplier sends its proforma invoice first, signed");
  };
  /**
   * Under terms that leave the freight to the buyer (EXW, FCA, FAS, FOB) the freight is part of the customs value: the
   * forwarder (the importer, with none) sends its freight invoice. `secret`: the name typed on a link, a password in a seat.
   */
  const freightOnLink = async (p, token, secret, { number, issuer, currency, total }) => {
    if (!(await openOnLink(p, token, "Freight invoice"))) return ok(false, `the link has no freight invoice to send: ${(await main(p)).split("\n").slice(0, 30).join(" / ")}`);
    await p.fill("#e-number", number);
    if (await p.locator("#e-issuingBody").count()) await p.fill("#e-issuingBody", issuer);
    if (await p.locator("#e-date").count()) await p.fill("#e-date", day(0));
    await p.selectOption("#e-currency", currency); await p.fill("#e-total", String(total));
    return ok(await send(p, secret, "Freight invoice"), "the forwarder sends its freight invoice, signed: the freight is part of the customs value");
  };
  /**
   * A foreign supplier verifies its company once, from its link or its workspace's settings (`where`): its registry
   * extract, who signs for it, and the account its invoices are paid to with its bank's letter, signed (`secret`: the
   * name typed on a link, the password in a seat).
   */
  const giveChecklist = async (p, where, secret, d) => {
    await p.goto("about:blank"); await p.goto(`${B}${where}`); await p.waitForTimeout(1800);
    const give = p.getByRole("button", { name: T("Give the details") });
    // (the card comes below what the file asks of the company: it is there once the whole page is)
    await give.first().waitFor({ timeout: 15000 }).catch(() => {});
    // (a company that has its account by now gives them in its account's settings, where its file's step leads)
    if (!(await give.count())) { await p.goto(`${B}/trade/settings/`); await give.first().waitFor({ timeout: 15000 }).catch(() => {}); }
    if (!(await give.count())) return ok(false, `${d.signatory}'s company isn't asked for its details: ${(await main(p)).split("\n").slice(0, 30).join(" / ")}`);
    await give.first().click(); await p.waitForTimeout(400);
    const dlg = p.getByRole("dialog");
    await dlg.locator("input[type=file]").nth(0).setInputFiles(d.extract ?? file(`extract-${d.registryNo}.pdf`)); await p.waitForTimeout(1500);
    await p.fill("#vc-no", d.registryNo); await p.fill("#vc-auth", d.authority); await p.fill("#vc-issued", d.issued);
    await p.fill("#vc-sig", d.signatory); await p.fill("#vc-title", d.title);
    await p.fill("#vc-iban", d.iban); await p.fill("#vc-bank", d.bank);
    await dlg.locator("input[type=file]").nth(1).setInputFiles(d.letter ?? file(`letter-${d.registryNo}.pdf`)); await p.waitForTimeout(1500);
    return send(p, secret, "the company's details", /^Review and sign$/);
  };
  /**
   * Sila's reviewer verifies a company's application from the queue, with a note (a finding that weighs high takes
   * one); a supplier with what its registry extract shows it does (`activity`: maker or trader).
   */
  const verifyApp = async (adm, name, note, activity) => {
    // (an application reaches the queue once Sila's checks on it have run, moments after it is given: looked for again)
    for (let i = 0; i < 10; i++) {
      await adm.goto("about:blank"); await adm.goto(`${B}/admin/verifications/`); await adm.waitForTimeout(1500);
      await onPagesImpl(adm, name);
      if (await adm.getByText(T(name), { exact: true }).count()) break;
      await adm.waitForTimeout(6000);
    }
    const card = adm.getByText(T(name), { exact: true }).first().locator("xpath=ancestor::*[.//button][1]").filter({ has: adm.getByRole("button", { name: T("Verify", { exact: true }), exact: true }) });
    const v = card.getByRole("button", { name: T("Verify", { exact: true }), exact: true });
    if (!(await v.count())) return ok(false, `Sila has no ${name} to verify: ${(await main(adm)).split("\n").slice(0, 30).join(" / ")}`);
    // each paper checked with its issuer first, as the reviewer does by hand
    for (let i = 0; i < 12 && await card.getByRole("button", { name: T("Checked with the issuer") }).count(); i++) { await card.getByRole("button", { name: T("Checked with the issuer") }).first().click(); await adm.waitForTimeout(1200); }
    await v.click(); await adm.waitForTimeout(300);
    // (its extract bears out the company and its line of business: one mark, the owner c99)
    if (await adm.getByRole("dialog").getByRole("checkbox").count()) await adm.getByRole("dialog").getByRole("checkbox").check();
    await adm.getByRole("dialog").locator("textarea").fill(note);
    await adm.getByRole("dialog").getByRole("button", { name: T("Verify", { exact: true }), exact: true }).click(); await adm.waitForTimeout(1200);
    return true;
  };
  /**
   * The importer sends what came in on (docs/adr/0014): Documents, "Send documents", then Send; each document goes to
   * the parties that use it. Nothing waiting: nothing to send.
   */
  // eslint-disable-next-line no-unused-vars
  /**
   * The importer's own documents the declaration is made from (ТК ЕАЭС ст. 108), uploaded on its file as the checklist
   * asks them: the foreign trade contract with its specification, and the conformity document a technical regulation
   * asks (the certificate or the declaration of conformity in the unified register), or the vehicle's type approval.
   */
  const OWN_DOCS = ["CONTRACT", "COC", "DOCONF", "TYPE", "SGR", "AGENCY", "IMPPERMIT", "REGCERT"];
  const ownDocs = async (p, pw, fileId, types = OWN_DOCS) => {
    const st = await state(p), s = st?.shipments?.find((x) => x.id === fileId);
    if (!s) return;
    const due = s.checklist.filter((i) => types.includes(i.type) && i.owner === s.importer && ["to_submit", "needs_correction"].includes(i.state));
    for (const it of due) {
      await p.goto("about:blank"); await p.goto(`${B}/trade/shipment/?id=${fileId}#documents`); await p.waitForTimeout(1800);
      const up = p.locator("li").filter({ hasText: T(it.label.en)}).getByRole("button", { name: T(/^(Submit|Upload|Send a corrected copy)$/) });
      if (!(await up.count())) { ok(false, `the importer has no ${it.label.en.toLowerCase()} to upload: ${(await main(p)).split("\n").slice(0, 20).join(" / ")}`); continue; }
      await up.first().click(); await p.waitForTimeout(500);
      await p.locator("input[type=file]").first().setInputFiles(file(`${it.type.toLowerCase()}-${fileId}.pdf`)); await p.waitForTimeout(1500);
      // (the form opens once the upload is in: a slow upload left the number unfilled, release run of 21 December)
      await p.locator("#e-number").waitFor({ timeout: 15000 }).catch(() => {});
      // (a declaration of conformity's applicant is the importer registered in the EAEU, ЕЭК № 130; a certificate names its body)
      const imp = st.orgs?.[s.importer]?.name, applicant = typeof imp === "string" ? imp : imp?.ru ?? imp?.en ?? "";
      const number = { CONTRACT: `KF-${fileId}`, COC: "ЕАЭС RU С-CN.АД07.В.04417/26", DOCONF: "ЕАЭС N RU Д-CN.РА01.В.12877/26", TYPE: "ТС RU E-CN.МТ02.00417", SGR: "RU.77.99.32.001.R.004417.11.26", IMPPERMIT: `RSN-ВП-26-${fileId.slice(-4)}`, REGCERT: "ЛП-№(004417)-(РГ-RU)", AGENCY: `AG-26-${fileId.slice(-4)}` }[it.type] ?? `DOC-${fileId.slice(-4)}`;
      for (const [sel, v] of [["#e-number", number], ["#e-date", day(-20)], ["#e-validUntil", day(700)], ["#e-issuingBody", it.type === "CONTRACT" ? "" : it.type === "DOCONF" ? applicant : "Accredited certification body RA.RU.11АД07"]]) {
        if (v && await p.locator(sel).count() && !(await p.locator(sel).inputValue())) await p.fill(sel, v);
      }
      // a declaration of conformity on the manufacturer's own evidence; the models a conformity document or a type approval covers
      if (await p.locator("#e-basis").count() && !(await p.locator("#e-basis").inputValue())) await p.selectOption("#e-basis", "own").catch(() => {});
      const models = (s.lines ?? []).map((l) => l.model).filter(Boolean);
      if (models.length && await p.locator("#c-models").count() && !(await p.locator("#c-models").inputValue())) await p.fill("#c-models", models.join(", "));
      ok(await send(p, pw, `the ${it.label.en.toLowerCase()}`), `the importer uploads its ${it.label.en.toLowerCase()}, signed`);
    }
  };
  const release = async (p, pw, fileId, parties = []) => {
    await ownDocs(p, pw, fileId);
    await p.goto("about:blank"); await p.goto(`${B}/trade/shipment/?id=${fileId}#documents`); await p.waitForTimeout(1800);
    const open = p.getByRole("button", { name: T(/^Send documents$/) }).first();
    if (!(await open.count())) return true;
    await open.click(); await p.getByRole("dialog").waitFor(); await p.waitForTimeout(1200);
    const dlg = p.getByRole("dialog");
    const next = dlg.getByRole("button", { name: T(/^Send$/) });
    if (!(await next.count()) || await next.isDisabled()) { await dlg.getByRole("button", { name: T(/^Cancel$/) }).click(); return true; }
    await next.click(); await p.waitForTimeout(1500);
    return true;
  };
  /**
   * The importer sends the file to its bank (docs/ADR: a bank works through its link): on the file's documents,
   * "Send" on the bank card (or "Send more" for one already sent to), the bank named by e-mail the first time, what
   * to ask it for and what to share, then the importer's signature.
   */
  // a bank not on Sila isn't e-mailed by Sila: whoever named it (the importer, or the seller its own bank) sends it the
  // link to the file the way they already talk. The link, as the file shows it to them
  const bankLink = async (p, fileId, email) => {
    for (let i = 0; i < 20; i++) {
      const st = await state(p);
      const r = [...(st.requests ?? [])].reverse().find((x) => x.shipment === fileId && x.state === "open" && st.orgs[x.to]?.kind === "bank" && (!st.orgs[x.to].email || st.orgs[x.to].email.toLowerCase() === email.toLowerCase()));
      if (r?.token) return `${B}/request/?t=${r.token}`;
      await p.waitForTimeout(500);
    }
    return undefined;
  };
  // the bank picked from the list of banks licensed in Russia: by its value (its English name) or its label (its Russian
  // name, the one a Russian user reads: "Банк «Санкт-Петербург»" is "ПАО «Банк «Санкт-Петербург»"); a made-up name
  // falls back to the first listed
  const pickBank = async (select, name) => {
    const norm = (x) => x.trim().toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
    const opts = await select.locator("option").evaluateAll((os) => os.map((o) => ({ v: o.value, l: (o.textContent ?? "").trim() })));
    const hit = opts.find((o) => o.v && (o.v === name || norm(o.l) === norm(name))) ?? opts.find((o) => o.v && norm(o.l).includes(norm(name)));
    if (hit) await select.selectOption({ value: hit.v }); else await select.selectOption({ index: 1 });
  };
  /**
   * Under a credit the importer asks its bank once the seller's proforma invoice (or the contract) is in: the credit's
   * amount, goods and dates come from it (the owner, c49; Инструкция ЦБ № 181-И). A suite that asks for the credit first
   * has the seller send its proforma from its link, for the file's own goods, as saleIn does in the core tests.
   */
  const saleFirst = async (p, fileId) => {
    const st = await state(p), s = st?.shipments.find((x) => x.id === fileId);
    const sale = (x) => x.type === "PROFORMA" || x.type === "CONTRACT";
    if (!s || s.checklist.some((x) => sale(x) && x.doc) || !s.checklist.some((x) => x.type === "PROFORMA" && !x.doc)) return;
    const r = st.requests.find((x) => x.shipment === s.id && x.to === s.exporter && x.state === "open" && x.token);
    const l = s.lines?.[0];
    if (!r || !l) return ok(false, `under a credit, the seller's proforma invoice comes first on ${fileId}: no link of the seller's to send it from`);
    const sp = await page("seller, its proforma first");
    await proformaOnLink(sp, r.token, "Wang Lei", { number: `PI-${fileId}`, currency: s.currency ?? "RUB", desc: l.desc.en, hs: l.hs, qty: l.qty || 1000,
      unitPrice: l.unitPrice || 1000, origin: l.origin, bank: "Bank of China, Zhongshan Branch", bic: "BKCHCNBJ45A", account: "7182 5560 3301 4497" });
    await until(p, (x) => x.shipments.find((y) => y.id === fileId)?.checklist.some((y) => sale(y) && y.doc));
  };
  const shareWithBank = async (p, pw, fileId, { name, email, ask = [], share = [], again = false, nameOnly = false }) => {
    if (!again && ask.includes("Letter of credit")) await saleFirst(p, fileId);
    await p.goto("about:blank"); await p.goto(`${B}/trade/shipment/?id=${fileId}#documents`); await p.waitForTimeout(1800);
    // paid through the banks with no bank named yet: the importer names it first (a credit's dialog to send follows)
    const naming = again ? null : p.locator("#bank").getByRole("button", { name: T(/^Name your bank$/) }).first();
    let named = false;
    if (naming && (await naming.count())) {
      await naming.click(); await p.waitForTimeout(500);
      const nd = p.getByRole("dialog");
      if (await nd.locator("#nb-which").count()) await nd.locator("#nb-which").selectOption("__new");
      await pickBank(nd.locator("#nb-name"), name);
      await nd.locator("#nb-email").fill(email);
      const nameIt = nd.getByRole("button", { name: T(/^Name (it and ask for the credit|the bank)$/) });
      // under a credit still to come, naming the bank asks it for the credit in the same act
      const asking = T(/ask for the credit/).test(await nameIt.innerText());
      await nameIt.click(); await p.waitForTimeout(1500);
      named = true;
      if (asking && !share.length && ask.every((x) => x === "Letter of credit")) return true;
      // a collection's bank: named, it has its link; the documents reach it as they come in
      if (nameOnly) { if (await p.getByRole("dialog").count()) await p.keyboard.press("Escape"); return true; }
      if (!(await p.getByRole("dialog").count())) { const send = p.locator("#bank").getByRole("button", { name: T(/^Send$/) }).first(); if (await send.count()) { await send.click(); await p.waitForTimeout(500); } }
    } else {
      const open = p.locator("#bank").getByRole("button", { name: T(again ? /^Send more$/ : /^Send$/)}).first();
      if (!(await open.count())) return ok(false, `share with the bank on ${fileId}: no way to (${(await main(p)).slice(0, 200)})`);
      await open.click(); await p.waitForTimeout(500);
    }
    const dlg = p.getByRole("dialog");
    if (!(await dlg.count())) return ok(false, `share with the bank on ${fileId}: no dialog to send (${(await main(p)).slice(0, 200)})`);
    if (!again && !named && (await dlg.locator("#bs-name").count())) {
      if (await dlg.locator("#bs-which").count()) await dlg.locator("#bs-which").selectOption("__new");
      // the bank is one licensed in Russia, picked from the list; a made-up name falls back to the first listed
      await pickBank(dlg.locator("#bs-name"), name);
      await dlg.locator("#bs-email").fill(email);
    }
    for (const box of await dlg.locator("input[type=checkbox]").all()) {
      const text = (await box.locator("xpath=ancestor::label[1]").innerText()).trim();
      // (a box's label opens with the paper's name, a line of what it is below)
      const first = text.split("\n")[0].trim();
      const want = [...ask, ...share].some((x) => T(x, { exact: true }).test(first));
      if (want !== (await box.isChecked())) await box.setChecked(want);
    }
    const next = dlg.getByRole("button", { name: T(/^Send$/) });
    if (!(await next.count()) || await next.isDisabled()) return ok(false, `share with the bank on ${fileId}: nothing to share (${(await dlg.innerText()).split("\n").slice(0, 12).join(" / ")})`);
    await next.click(); await p.waitForTimeout(1500);
    return true;
  };
  /** the bank uploads the letter of credit from its link, stating what the credit says */
  const creditOnLink = async (p, token, signer, c) => {
    if (!(await openOnLink(p, token, "Letter of credit"))) return ok(false, "the bank's link asks for no letter of credit");
    await p.fill("#e-number", c.number); await p.fill("#e-date", c.date);
    await p.fill("#e-issuingBody", c.bank);
    await p.selectOption("#e-currency", c.currency);
    await p.fill("#e-total", String(c.amount));
    await p.fill("#e-latestShipment", c.latest); await p.fill("#e-validUntil", c.expiry);
    // (a document beyond the usual ones, a packing list or a certificate of origin a credit calls for besides the
    // detailed invoice, is under "Other documents")
    for (const name of c.calls) {
      const box = p.locator("fieldset label", { hasText: T(name)}).first().locator("input");
      if (!(await box.count()) && (await p.getByRole("button", { name: T(/^Other documents$/) }).count())) await p.getByRole("button", { name: T(/^Other documents$/) }).click();
      await box.check();
    }
    return send(p, signer, "the letter of credit");
  };
  /** a calendar day in Russia, n days from today (dates on Sila are Russia's) */
  // (from the run's start: a run across midnight keeps its dates together)
  const day = (n) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Moscow" }).format(new Date(T0 + n * 864e5));
  const finish = async () => {
    ok(errs.length === 0, `no page errors ${errs.slice(0, 3).join(" | ")}`);
    const unexpected = refused.filter((m) => !expected.some((re) => re.test(m)));
    ok(unexpected.length === 0, `nobody read "Not done" ${unexpected.slice(0, 5).join(" | ")}`);
    console.log(out.join("\n"));
    if (process.env.SHOTS) await require("./shots.cjs").done();
    await browser.close();
  };
  /**
   * The declaration filed in the customs system, recorded by the broker with its temporary number (once: optional, nothing
   * waits on it), then the goods marked released by the importer, its goods and its file to close (the owner, 6 November).
   */
  const filed = async (brk, fileId, no, imp) => {
    // (registered today: DDMMYY in the number is today's date in Moscow, as customs gives it)
    no = no.replace("DDMMYY", new Intl.DateTimeFormat("ru-RU", { timeZone: "Europe/Moscow", day: "2-digit", month: "2-digit", year: "2-digit" }).format(new Date()).replace(/\./g, ""));
    await brk.goto(`${B}/broker/declaration/?id=${fileId}`); await brk.waitForTimeout(1800);
    if (!(await brk.locator("#filed-no").count())) return;
    await brk.fill("#filed-no", no);
    await brk.getByRole("button", { name: T("Record as filed") }).click(); await brk.waitForTimeout(1500);
    const st = await until(brk, (s) => s.shipments.find((x) => x.id === fileId)?.declaration.state === "filed");
    ok(st?.shipments.find((x) => x.id === fileId)?.declaration.state === "filed", `the broker files the declaration in the customs system and records its number (${no})`);
    // after the filing, what the customs system shows is recorded by choice, never a step the file waits on, and the
    // release closes the file (the owner, В-22, 8 December)
    const sheet = await main(brk);
    ok(T(/Record what the customs system shows/).test(sheet), "after the filing the broker may record what the customs system shows, by choice");
    // (the broker may mark the release too: it sees it in its declarant software first; the owner, 21 December 2026,
    // audit Obs-17j. Here the importer marks it, below)
    ok(await brk.getByRole("button", { name: T(/^Mark as released$/) }).count() > 0, "the broker's sheet offers to mark the release");
    if (!imp) return;
    await imp.goto(`${B}/trade/shipment/?id=${fileId}`); await imp.waitForTimeout(1800);
    const rel = imp.getByRole("button", { name: T(/^Mark as released$/) });
    ok(await rel.count() > 0, "the importer's step: mark the goods released once customs releases them");
    if (await rel.count()) {
      await rel.first().click(); await imp.waitForTimeout(600);
      // (confirmed: the day customs released them, and nothing else; the owner, 6 November and 24 December, c57)
      const dlg = imp.getByRole("dialog");
      ok(T(/Only once customs has released the goods/).test(await dlg.innerText().catch(() => "")), "marking it released asks to confirm, with the day customs released them");
      ok(await dlg.locator("input:not([data-day]):not([type=date][aria-hidden])").count() === 0, "marking it released asks for the day only, no number");
      await dlg.getByRole("button", { name: T(/^Mark as released$/) }).click(); await imp.waitForTimeout(1200);
    }
    const done = await until(imp, (s) => !!s.shipments.find((x) => x.id === fileId)?.declaration.release);
    ok(!!done?.shipments.find((x) => x.id === fileId)?.declaration.release, "the importer marks its goods released by customs: the file closes on it");
  };
  return { fillDeclarationBoxes, approveDeclaration, bankIfAsked, B, OUT, out, ok, errs, expectRefusal, browser, pages, page, file, main, onPages: onPagesImpl, keycloak, afterConfirm, signHere, state, until, takeShipment, filed, mailTo, bankLink, local, signIn, accept, register, registerOnLink, acceptSurrender, papers, openOnLink, send, proformaOnLink, freightOnLink, giveChecklist, verifyApp, release, ownDocs, setDates: setDatesImpl, shareWithBank, creditOnLink, day, finish, pickGoods: pickGoodsImpl, sayProducts: sayProductsImpl, pickPlace: pickPlaceImpl, pickPort: pickPortImpl, blPort: blPortImpl, acceptOrder: acceptOrderImpl, certifyOrigin: certifyOriginImpl, terms: termsImpl };
}

/**
 * A list in pages (components/sila/pages.tsx) turned to the page that shows the row holding `text`, as a person pages
 * through it from the first; that row (none when no page has it).
 */
async function onPagesImpl(p, text) {
  const row = () => p.locator("[data-row]").filter({ hasText: T(text)});
  if (await row().count()) return row();
  const turn = async (name) => {
    const b = p.locator("nav").getByRole("button", { name: T(name, { exact: true }), disabled: false }).first();
    if (!(await b.count())) return false;
    await b.click(); await p.waitForTimeout(300); return true;
  };
  for (let i = 0; i < 50 && await turn("Previous page"); i++);
  for (let i = 0; i < 50 && !(await row().count()) && await turn("Next page"); i++);
  return row();
}

/**
 * The importer adds its brokerage by the brokerage's e-mail alone on its partners page: its appointment opens to be
 * signed (the caller signs it); one on Sila is asked at once, one that isn't is invited and asked once it registers.
 */
async function addBrokerImpl(p, base, org) {
  await p.goto(`${base}/trade/partners/`); await p.waitForTimeout(1500);
  await p.getByRole("button", { name: T(/^Add (your|another) broker by its e-mail$/) }).click();
  await p.fill("#ib-email", org.email);
  await p.getByRole("button", { name: T("Add the broker") }).click(); await p.waitForTimeout(400);
}

/**
 * What a page's layout gets wrong, read in the browser: an element fixed to the screen inside one that places and clips
 * it instead (a transform, a filter or a frosted backdrop: a panel opened inside a card), text cut by a box too narrow
 * for it, and a control or heading past the screen's edge.
 */
/**
 * How far a page scrolls sideways once every text it cuts short holds a long company name (Russia's run long: "Общество с
 * ограниченной ответственностью «Торгово-производственная компания …»"). The suites' names are short, which hid that a
 * long one widened eight pages on a phone (7 November). The page's text is changed: the next step loads a page.
 */
async function longNameWidth(p) {
  await p.evaluate(() => {
    for (const e of document.querySelectorAll("body *")) if (getComputedStyle(e).textOverflow === "ellipsis" && e.getClientRects().length) e.textContent = `${e.textContent ?? ""} Obshchestvo s ogranichennoy otvetstvennostyu Torgovo-proizvodstvennaya kompaniya Severo-Zapadny Import`;
  });
  await p.waitForTimeout(100);
  // (how far, and the outermost thing past the screen's edge, to say where)
  return p.evaluate(() => {
    const W = document.documentElement.clientWidth, px = document.documentElement.scrollWidth - W;
    if (px <= 1) return { px, where: "" };
    // (the side menu, closed, waits past the edge on a phone: not what widens the page)
    const past = [...document.querySelectorAll("body *")].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.right > W + 1 || r.left < -1) && getComputedStyle(e).position !== "fixed" && !e.closest("aside"); });
    const top = past.find((e) => !past.includes(e.parentElement));
    return { px, where: top ? `${top.tagName.toLowerCase()}.${String(top.className).split(" ").slice(0, 4).join(".")} "${(top.innerText || "").replace(/\s+/g, " ").slice(0, 40)}"` : "" };
  });
}

async function layoutProblemsImpl(p) {
  return p.evaluate(() => {
    const out = [];
    const tag = (el) => `${el.tagName.toLowerCase()}.${String(el.className).split(" ").slice(0, 3).join(".")}`;
    const holder = (el) => {
      for (let n = el.parentElement; n && n !== document.body && n !== document.documentElement; n = n.parentElement) {
        const c = getComputedStyle(n);
        if (c.transform !== "none" || c.filter !== "none" || (c.backdropFilter && c.backdropFilter !== "none") || c.perspective !== "none"
          || /paint|layout|strict|content/.test(c.contain) || /transform|filter|perspective/.test(c.willChange)) return n;
      }
      return null;
    };
    // (one placed by a bar across the top of the screen, the sticky header, is placed as on the screen)
    const W = window.innerWidth;
    const screenWide = (n) => { const r = n.getBoundingClientRect(); return Math.abs(r.top) < 1 && Math.abs(r.left) < 1 && Math.abs(r.width - W) < 2; };
    for (const el of document.querySelectorAll("body *")) {
      if (getComputedStyle(el).position !== "fixed" || !el.getClientRects().length) continue;
      const h = holder(el);
      if (h && !screenWide(h)) out.push(`${tag(el)}, fixed, is placed by ${tag(h)}`);
    }
    for (const el of document.querySelectorAll("main *")) {
      const c = getComputedStyle(el);
      // (text kept for screen readers only is cut to a pixel on purpose)
      if (!el.getClientRects().length || c.textOverflow === "ellipsis" || c.overflowX !== "hidden" || el.clientWidth <= 1) continue;
      if (el.scrollWidth > el.clientWidth + 2) out.push(`${tag(el)} cuts its text (${el.scrollWidth}px in ${el.clientWidth}px): ${el.innerText.replace(/\s+/g, " ").slice(0, 60)}`);
    }
    // (a row that scrolls sideways, such as the tabs, holds what is past the edge on purpose)
    const scrolls = (el) => { for (let n = el.parentElement; n && n !== document.body; n = n.parentElement) if (/auto|scroll/.test(getComputedStyle(n).overflowX)) return true; return false; };
    for (const el of document.querySelectorAll("main button, main a, main input, main select, main h1, main h2, main h3")) {
      const r = el.getBoundingClientRect();
      if (r.width && (r.right > W + 1 || r.left < -1) && !scrolls(el)) out.push(`${el.tagName.toLowerCase()} past the screen's edge: ${(el.innerText || el.value || "").replace(/\s+/g, " ").slice(0, 50)}`);
    }
    return [...new Set(out)];
  });
}


// A person's title: a customs position is chosen from the Service's list (the owner, c42), any other is typed
const POSITION = [[/^(Начальник|Head)/i, "head"], [/^(Заместител|Deputy)/i, "deputy"], [/^(Главн|Chief)/i, "chief"], [/^(Старш|Senior)/i, "senior"], [/./, "inspector"]];
const fillTitleImpl = async (p, sel, v) => {
  const el = p.locator(sel);
  if ((await el.evaluate((e) => e.tagName)) === "SELECT") return el.selectOption(POSITION.find(([re]) => re.test(v))[1]);
  return el.fill(v);
};

module.exports = { fillTitle: fillTitleImpl, start, innFor, layoutProblems: layoutProblemsImpl, longNameWidth, B, OUT, onPages: onPagesImpl, addBroker: addBrokerImpl, keycloak: keycloakImpl, afterConfirm: afterConfirmImpl, linkCode: linkCodeImpl, answerLinkCode: answerLinkCodeImpl, signHere: signHereImpl, signIn: signInImpl, enrol: enrolImpl, totpOf, pickGoods: pickGoodsImpl, pickPlace: pickPlaceImpl, pickPort: pickPortImpl, blPort: blPortImpl, setDates: setDatesImpl, acceptOrder: acceptOrderImpl, certifyOrigin: certifyOriginImpl, dotted, useMailedCode };
