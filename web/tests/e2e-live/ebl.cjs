// SET ASIDE with eBL interop (the owner, 5 November: nothing comes from or goes to another eBL platform for now). Not in
// CI's release run until server/src/dcsa/pint.ts turns EBL_INTEROP on again; kept as it is for that day.
// eBLs between platforms, live (DCSA PINT 3.0): a stand-in eBL platform with its own key and its own API sends an eBL
// to a company on Sila; the company finds it in the browser, attaches it to its file, asks the other platform who a
// code names and sends the eBL there; the stand-in checks every signature Sila made and answers with its own signed
// receipt. Needs the app server with DCSA_PLATFORM and DCSA_SIGNING_KEY set and TEST_ROUTES on, and the server's
// DATABASE_URL here (the stand-in is registered with the onboarding CLI, as a real platform would be).
// BASE=http://localhost:8080 node tests/e2e-live/ebl.cjs
const { T, K, xbutton } = require("./ru.cjs");
const fs = require("fs"); const path = require("path"); const http = require("http"); const crypto = require("crypto");
const { execFileSync } = require("child_process"); const { chromium } = require("playwright");
// signing in and signing are Keycloak's pages (docs/adr/0015)
const kc = require("./lib.cjs");
const B = process.env.BASE || "http://localhost:8080", PW = "sila-dev-password-2026", OUT = path.resolve(__dirname, "out");
const PORT = Number(process.env.STANDIN_PORT || 8099), CODE = "ZTST", SERVER = path.resolve(__dirname, "../../../server");

// ---- the stand-in platform's cryptography: RS256 JWS, its key named by its JWK thumbprint, RFC 8785 checksums
const { privateKey, publicKey } = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 });
const jwk = publicKey.export({ format: "jwk" });
const kid = crypto.createHash("sha256").update(JSON.stringify({ e: jwk.e, kty: "RSA", n: jwk.n })).digest("base64url");
const b64 = (x) => Buffer.from(JSON.stringify(x)).toString("base64url");
const sign = (payload) => { const h = b64({ alg: "RS256", kid }), p = b64(payload); return `${h}.${p}.${crypto.sign("sha256", Buffer.from(`${h}.${p}`), privateKey).toString("base64url")}`; };
const payloadOf = (jws) => JSON.parse(Buffer.from(jws.split(".")[1], "base64url").toString("utf8"));
const verifies = (jws, key) => { const [h, p, s] = jws.split("."); return crypto.verify("sha256", Buffer.from(`${h}.${p}`), crypto.createPublicKey({ key, format: "jwk" }), Buffer.from(s, "base64url")); };
const sha = (x) => crypto.createHash("sha256").update(x).digest("hex");
const canonical = (v) => v === null || typeof v !== "object" ? JSON.stringify(v) : Array.isArray(v) ? `[${v.map(canonical).join(",")}]`
  : `{${Object.keys(v).filter((k) => v[k] !== undefined).sort().map((k) => `${JSON.stringify(k)}:${canonical(v[k])}`).join(",")}}`;
const checksum = (v) => sha(canonical(v));

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const out = []; const ok = (c, m) => { out.push((c ? "PASS " : "FAIL ") + m); if (process.env.TRACE) console.error(out[out.length - 1]); }; const errs = [];
  const reset = await fetch(`${B}/api/test/reset`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ scenario: "demo", password: PW }) });
  ok(reset.ok, "the server is back to the demo scenario");
  const jwks = await (await fetch(`${B}/api/dcsa/jwks`)).json();
  ok(!!jwks.platform && jwks.keys?.length === 1, `Sila publishes its signing key for platform ${jwks.platform}`);
  const SILA = jwks.platform, silaKey = jwks.keys[0];

  // ---- the stand-in's API: it takes an envelope only when every signature and checksum holds
  const got = [];
  const server = http.createServer((req, res) => {
    let body = ""; req.on("data", (c) => (body += c)); req.on("end", () => {
      const send = (status, v) => { res.writeHead(status, { "content-type": "application/json" }); res.end(v === undefined ? "" : JSON.stringify(v)); };
      if (req.headers.authorization !== "Bearer sila-calls-the-stand-in") return send(401, { message: "unknown credential" });
      if (req.url === "/api/v3/receiver-validation") return JSON.parse(body).partyCode === "wtb" ? send(200, { partyName: "Wave Trade Bank" }) : send(404, { message: "unknown party" });
      if (req.method === "POST" && req.url === "/api/v3/envelopes") {
        const env = JSON.parse(body), chain = env.envelopeTransferChain, last = chain[chain.length - 1];
        const keyFor = (jws) => (payloadOf(jws).eblPlatform === CODE ? jwk : silaKey);
        const manifest = payloadOf(env.envelopeManifestSignedContent);
        const sound = verifies(env.envelopeManifestSignedContent, silaKey) && manifest.transportDocumentChecksum === checksum(env.transportDocument) && manifest.lastEnvelopeTransferChainEntrySignedContentChecksum === sha(last)
          && chain.every((j, i) => verifies(j, keyFor(j)) && payloadOf(j).transportDocumentChecksum === checksum(env.transportDocument) && (i === 0 || payloadOf(j).previousEnvelopeTransferChainEntrySignedContentChecksum === sha(chain[i - 1])));
        got.push({ env, sound });
        if (!sound) return send(422, sign({ lastEnvelopeTransferChainEntrySignedContentChecksum: sha(last), responseCode: "BSIG" }));
        return send(201, { envelopeReference: `ref-${got.length}`, transportDocumentChecksum: checksum(env.transportDocument), lastEnvelopeTransferChainEntrySignedContentChecksum: sha(last), missingAdditionalDocumentChecksums: [] });
      }
      const fin = /^\/api\/v3\/envelopes\/ref-(\d+)\/finish-transfer$/.exec(req.url ?? "");
      if (req.method === "PUT" && fin) { const e = got[Number(fin[1]) - 1].env.envelopeTransferChain; return send(200, sign({ lastEnvelopeTransferChainEntrySignedContentChecksum: sha(e[e.length - 1]), responseCode: "RECE" })); }
      return send(404, { message: "no such route" });
    });
  });
  await new Promise((r) => server.listen(PORT, "127.0.0.1", r));

  // ---- Sila registers the stand-in with the onboarding CLI: its key, the key it calls Sila with, the one Sila calls it with
  fs.writeFileSync(path.join(OUT, "standin.jwk.json"), JSON.stringify({ kty: "RSA", n: jwk.n, e: jwk.e }));
  fs.writeFileSync(path.join(OUT, "standin-out.txt"), "sila-calls-the-stand-in", { mode: 0o600 });
  const cli = (...args) => execFileSync("npm", ["run", "--silent", "dcsa", "--", ...args], { cwd: SERVER, encoding: "utf8" });
  cli("add-platform", CODE, "--name", "Test eBL platform", "--url", `http://127.0.0.1:${PORT}/api`, "--key", path.join(OUT, "standin.jwk.json"), "--inbound-out", path.join(OUT, "standin-in.txt"));
  cli("outbound", CODE, "--token-file", path.join(OUT, "standin-out.txt"));
  const inbound = fs.readFileSync(path.join(OUT, "standin-in.txt"), "utf8").trim();
  fs.rmSync(path.join(OUT, "standin-in.txt")); fs.rmSync(path.join(OUT, "standin-out.txt"));
  ok(/ZTST\s+platform\s+Test eBL platform/.test(cli("partners")), "the stand-in platform is registered");

  // ---- the stand-in sends an eBL to Gorizont on Sila
  const spec = JSON.parse(fs.readFileSync(path.join(SERVER, "src/dcsa/spec/ebl-pint-3.0.0.json"), "utf8"));
  // DCSA's own example document, consigned (to order) to Gorizont by its code on Sila, as a Russian import needs
  const example = spec.paths["/v3/envelopes"].post.requestBody.content["application/json"].examples.regularSTDExample.value.transportDocument;
  const td = { ...example, transportDocumentReference: "ZTST26BL000417",
    documentParties: { ...example.documentParties, consignee: { partyName: "Gorizont Trade LLC", eblPlatform: SILA, identifyingCodes: [{ codeListProvider: SILA, partyCode: "gorizont" }] } } };
  const tdSum = checksum(td), at = new Date().toISOString();
  const party = (name, platform, code) => ({ partyName: name, eblPlatform: platform, identifyingCodes: [{ codeListProvider: platform, partyCode: code }] });
  const shipper = party("Everbright Lighting Co., Ltd.", CODE, "ebl-1"), gorizont = party("Gorizont Trade LLC", SILA, "gorizont");
  const e1 = sign({ eblPlatform: CODE, transportDocumentChecksum: tdSum, issuanceManifestSignedContent: sign({ documentChecksum: tdSum, issueToChecksum: checksum({ partyName: shipper.partyName, sendToPlatform: CODE, identifyingCodes: shipper.identifyingCodes }) }),
    transactions: [{ actionCode: "ISSUE", actor: party("Mediterranean Shipping Company", CODE, "msc"), recipient: shipper, actionDateTime: at },
      { actionCode: "ENDORSE_TO_ORDER", actor: shipper, recipient: gorizont, actionDateTime: at }, { actionCode: "TRANSFER", actor: shipper, recipient: gorizont, actionDateTime: at }] });
  const env = { transportDocument: td, envelopeManifestSignedContent: sign({ transportDocumentChecksum: tdSum, lastEnvelopeTransferChainEntrySignedContentChecksum: sha(e1) }), envelopeTransferChain: [e1] };
  const pint = (method, p, b) => fetch(`${B}/api/dcsa/v3${p}`, { method, headers: { authorization: `Bearer ${inbound}`, ...(b ? { "content-type": "application/json" } : {}) }, body: b ? JSON.stringify(b) : undefined });
  const started = await pint("POST", "/envelopes", env);
  const startedBody = await started.json();
  ok(started.status === 201 && startedBody.missingAdditionalDocumentChecksums.length === 0, `Sila starts the transfer (${started.status})`);
  const fin = await pint("PUT", `/envelopes/${startedBody.envelopeReference}/finish-transfer`);
  const receipt = JSON.parse(await fin.text());
  ok(fin.status === 200 && verifies(receipt, silaKey) && payloadOf(receipt).responseCode === "RECE", "and answers with a receipt signed by its published key");

  // ---- Gorizont finds it, attaches it to its file, and sends it on to a bank on the stand-in platform
  const browser = await chromium.launch();
  const c = await browser.newContext({ viewport: { width: 1360, height: 900 } }); const imp = await c.newPage(); imp.on("pageerror", (e) => errs.push(e.message));
  await c.addInitScript(() => localStorage.setItem("lang", "ru"));
  await kc.signIn(imp, "sokolova@gorizonttrade.ru", PW, /\/trade\/$/);
  // her passkey, added on Keycloak's own page: Chromium's virtual authenticator stands in for her laptop's fingerprint
  // reader, and the name it asks for is the one she types
  const cdp = await c.newCDPSession(imp);
  await cdp.send("WebAuthn.enable");
  await cdp.send("WebAuthn.addVirtualAuthenticator", { options: { protocol: "ctap2", transport: "internal", hasResidentKey: true, hasUserVerification: true, isUserVerified: true, automaticPresenceSimulation: true } });
  imp.on("dialog", (d) => d.accept("Laptop"));
  await imp.goto(`${B}/account/`); await imp.waitForTimeout(1000);
  await imp.getByRole("link", { name: T("Add a passkey") }).click();
  await imp.locator("#registerWebAuthn, #kc-form-login").first().waitFor({ timeout: 20000 });
  if (await imp.locator("#kc-form-login").count()) await kc.keycloak(imp, null, PW);
  // (Keycloak wires its button from a module script: a click before that script has run does nothing, so the page is
  // let load first, and the button clicked once more if the page didn't move on)
  await imp.locator("#registerWebAuthn").waitFor({ timeout: 20000 }); await imp.waitForLoadState("load");
  for (let i = 0; i < 2 && !/\/account\/\?done=1/.test(imp.url()); i++) {
    if (await imp.locator("#registerWebAuthn").count()) await imp.locator("#registerWebAuthn").click().catch(() => {});
    await imp.waitForURL(/\/account\/\?done=1/, { timeout: 15000 }).catch(() => {});
  }
  // (her account page lists her passkeys once it has them from Keycloak: wait for it, not a fixed time)
  await imp.locator("main").getByText(T("Laptop")).first().waitFor({ timeout: 20000 }).catch(() => {});
  ok(T(/Laptop/).test(await imp.locator("main").innerText()), "she adds a passkey to her account, on Keycloak's page");
  await imp.goto(`${B}/trade/documents/`); await imp.waitForTimeout(1500);
  await kc.onPages(imp, "ZTST26BL000417");
  const loose = imp.locator("li").filter({ hasText: T("ZTST26BL000417") });
  ok(await loose.count() === 1 && T(/From ZTST/).test(await loose.innerText()), "the received eBL waits to be attached");
  await loose.locator("select").selectOption("SF-26-0412");
  await loose.getByRole("button", { name: T("Attach") }).click();
  const state = async () => (await (await imp.request.get(`${B}/api/state`)).json()).state;
  const until = async (f, ms = 15000) => { const end = Date.now() + ms; let s; while (Date.now() < end) { s = await state(); if (f(s)) return s; await imp.waitForTimeout(400); } return s; };
  let st = await until((s) => Object.values(s.docs).some((d) => d.number === "ZTST26BL000417" && d.shipment === "SF-26-0412"));
  const ebl = Object.values(st.docs).find((d) => d.number === "ZTST26BL000417");
  const blItem = st.shipments.find((s) => s.id === "SF-26-0412")?.checklist.find((i) => i.type === "BL" || i.type === "EBL");
  ok(ebl?.shipment === "SF-26-0412" && ebl.consignee === "gorizont" && blItem?.doc === ebl.id && blItem.state === "checked",
    `attached, it is the file's bill of lading, consigned to Gorizont (the eBL on ${ebl?.shipment}, consigned to ${ebl?.consignee}; the file's ${blItem?.type} ${blItem?.state}, holding ${blItem?.doc === ebl?.id ? "it" : blItem?.doc})`);
  await imp.screenshot({ path: `${OUT}/ebl-1-attach.png`, fullPage: true });

  const openEbl = async () => {
    await imp.goto(`${B}/trade/`); await imp.goto(`${B}/trade/shipment/?id=SF-26-0412#documents`); await imp.waitForTimeout(1500);
    // a checked bill sits among the finished documents, folded away
    const show = imp.getByText(T("Show", { exact: true }), { exact: true });
    if (await show.count()) { await show.first().click(); await imp.waitForTimeout(300); }
    await imp.getByText(T("ZTST26BL000417")).first().locator(`xpath=ancestor::*[${xbutton("View")}][1]`).getByRole("button", { name: T("View") }).first().click();
    await imp.waitForTimeout(800);
  };
  await openEbl();
  const dialog = imp.locator("[role=dialog]");
  await dialog.getByRole("button", { name: T("Send to another eBL platform") }).click(); await imp.waitForTimeout(800);
  ok(await dialog.locator("select").first().locator("option").count() >= 1, "the platforms Sila is connected to are offered");
  await dialog.getByLabel(T("Receiving party's code")).fill("nobody");
  await dialog.getByRole("button", { name: T("Check the party") }).click(); await imp.waitForTimeout(800);
  ok(T(/doesn't know a party with this code/).test(await dialog.innerText()), "a code the other platform doesn't know is said so");
  await dialog.getByLabel(T("Receiving party's code")).fill("wtb");
  await dialog.getByRole("button", { name: T("Check the party") }).click(); await imp.waitForTimeout(800);
  ok(T(/names this code Wave Trade Bank/).test(await dialog.innerText()), "the other platform names the party before anything is sent");
  await imp.screenshot({ path: `${OUT}/ebl-2-check.png`, fullPage: true });
  await dialog.getByRole("button", { name: T("Send to Wave Trade Bank") }).click(); await imp.waitForTimeout(400);
  await kc.signHere(imp, PW, /Send the eBL/);
  st = await until((s) => s.docs[ebl.id]?.ebl?.state === "elsewhere", 30000);
  ok(st.docs[ebl.id]?.ebl?.state === "elsewhere", `the stand-in's signed receipt is recorded: the eBL is held there (${st.docs[ebl.id]?.ebl?.state})`);
  // the file's history names the signature the act went with
  const hist = await (await imp.request.get(`${B}/api/ledger/history/file:SF-26-0412`)).json();
  const sentEv = hist.events.findLast((e) => e.body.cmd === "sendEblAway");
  ok(sentEv?.body.by.sig?.method === "idp" && /^[0-9a-f]{64}$/.test(sentEv.body.by.sig.digest) && hist.verified !== false, `the act was signed by her signing in again, named in the file's history (${sentEv?.body.by.sig?.method})`);
  ok(got.length === 1 && got[0].sound, "every signature and checksum Sila sent checked out on the other side");
  const last = got[0] && payloadOf(got[0].env.envelopeTransferChain[got[0].env.envelopeTransferChain.length - 1]);
  ok(last?.eblPlatform === SILA && last.transactions.at(-1)?.recipient?.partyName === "Wave Trade Bank", "Sila's entry hands the eBL to Wave Trade Bank");
  await openEbl();
  const shown = await dialog.innerText();
  ok(T(/Held by Wave Trade Bank on ZTST/).test(shown), "the file shows who holds it now, and where");
  ok(T(/DCSA CTK/).test(shown) && T(/Before Sila: 3 steps/).test(shown) && !T(/ENDORSE_TO_ORDER/).test(shown), "the eBL reads as its document says, its history before Sila in words");
  await imp.screenshot({ path: `${OUT}/ebl-3-sent.png`, fullPage: true });

  // ---- the bank hands it back on the stand-in, and Gorizont surrenders it for delivery to the carrier there
  const chain = got[0].env.envelopeTransferChain, bank = party("Wave Trade Bank", CODE, "wtb");
  const e3 = sign({ eblPlatform: CODE, transportDocumentChecksum: tdSum, previousEnvelopeTransferChainEntrySignedContentChecksum: sha(chain[chain.length - 1]), transactions: [
    { actionCode: "ENDORSE_TO_ORDER", actor: bank, recipient: gorizont, actionDateTime: new Date().toISOString() }, { actionCode: "TRANSFER", actor: bank, recipient: gorizont, actionDateTime: new Date().toISOString() }] });
  const back = await pint("POST", "/envelopes", { transportDocument: td, envelopeManifestSignedContent: sign({ transportDocumentChecksum: tdSum, lastEnvelopeTransferChainEntrySignedContentChecksum: sha(e3) }), envelopeTransferChain: [...chain, e3] });
  const backRef = (await back.json()).envelopeReference;
  const backFin = JSON.parse(await (await pint("PUT", `/envelopes/${backRef}/finish-transfer`)).text());
  ok(payloadOf(backFin).responseCode === "RECE", "the eBL comes back to Gorizont from the bank");
  await openEbl();
  const surrender = dialog.getByRole("button", { name: T("Surrender for delivery to Mediterranean Shipping Company") });
  ok(await surrender.count() === 1 && !(await dialog.getByRole("button", { name: T(/^Surrender for delivery$/) }).count()), "its surrender goes to the carrier on its own platform, not in Sila");
  await surrender.click(); await imp.waitForTimeout(400);
  await kc.signHere(imp, PW, /Surrender for delivery/);
  st = await until((s) => s.docs[ebl.id]?.ebl?.state === "surrendered", 30000);
  const sur = got[1] && payloadOf(got[1].env.envelopeTransferChain.at(-1));
  ok(st.docs[ebl.id]?.ebl?.state === "surrendered" && got[1]?.sound && sur?.transactions.at(-1)?.actionCode === "SURRENDER_FOR_DELIVERY" && sur.transactions.at(-1).recipient.partyName === "Mediterranean Shipping Company",
    `the surrender reaches the carrier on ${CODE}, signed, and the file records it (${st.docs[ebl.id]?.ebl?.state})`);
  await openEbl();
  ok(T(/Surrendered for delivery to Mediterranean Shipping Company/).test(await dialog.innerText()), "the file says the eBL is surrendered to the carrier");
  await imp.screenshot({ path: `${OUT}/ebl-4-surrendered.png`, fullPage: true });

  ok(errs.length === 0, `no page errors ${errs.slice(0, 3).join(" | ")}`);
  console.log(out.join("\n"));
  await browser.close(); server.close();
})().catch((e) => { console.log("ERROR " + e.message + ((e.stack ?? "").match(/[\w-]+\.cjs:\d+/) ? ` (at ${(e.stack ?? "").match(/[\w-]+\.cjs:\d+/g).join(" < ")})` : "")); process.exit(1); });
