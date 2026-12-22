// Stage 5b, eBLs that live outside Sila. Sila's operations connect an eBL platform (Meridian eBL Network, over DCSA
// PINT) and a shipping line's own system (Arabian Sea Container Line, over DCSA's issuance and surrender APIs), each with
// its keys, through the onboarding command line. Both stand in for systems Sila doesn't run: each signs with its own key
// and checks every signature Sila sends it.
//  - Prostor buys copy paper from Jakarta on open account. Its supplier ships with a line on Meridian; Prostor gives the
//    supplier the code Sila receives its eBLs under (from its company page), and the eBL arrives on its own: Meridian
//    asks Sila who the code names, then transfers it, and it lands on the file. Prostor pledges it to a lender on Meridian
//    for its import financing; repaid, the lender sends it back; Prostor surrenders it for delivery to the line there.
//  - Mayak buys power cable from Muscat, paid in advance, and opens the file itself. The cable ships from the maker's
//    plant in Sohar with a line connected to Sila: the line's system issues the eBL straight to Mayak, which attaches
//    it to the file (the shipper on it is the maker, not the seller) and, its bank wanting paper for the financing, asks
//    the line for paper originals instead. The line decides in its own system and answers.
const { T, K, xbutton } = require("../ru.cjs");
// (a name as a pattern of its own letters)
const esc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const fs = require("fs");
const path = require("path");
const http = require("http");
const crypto = require("crypto");
const { execFileSync } = require("child_process");
const { stage } = require("./kit.cjs");
const { flows } = require("./flows.cjs");
const C = require("./cast.cjs");

const SERVER = path.resolve(__dirname, "../../../../server");
const PLATFORM_PORT = 8099, LINE_PORT = 8098;

// ---- DCSA's cryptography, as the other systems do it: RS256 JWS, a key named by its JWK thumbprint, RFC 8785 checksums
const sha = (x) => crypto.createHash("sha256").update(x).digest("hex");
const canonical = (v) => v === null || typeof v !== "object" ? JSON.stringify(v) : Array.isArray(v) ? `[${v.map(canonical).join(",")}]`
  : `{${Object.keys(v).filter((k) => v[k] !== undefined).sort().map((k) => `${JSON.stringify(k)}:${canonical(v[k])}`).join(",")}}`;
const checksum = (v) => sha(canonical(v));
const b64 = (x) => Buffer.from(JSON.stringify(x)).toString("base64url");
const payloadOf = (jws) => JSON.parse(Buffer.from(jws.split(".")[1], "base64url").toString("utf8"));
const verifies = (jws, key) => { const [h, p, s] = jws.split("."); return crypto.verify("sha256", Buffer.from(`${h}.${p}`), crypto.createPublicKey({ key, format: "jwk" }), Buffer.from(s, "base64url")); };
function keys() {
  const { privateKey, publicKey } = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 });
  const jwk = publicKey.export({ format: "jwk" });
  const kid = crypto.createHash("sha256").update(JSON.stringify({ e: jwk.e, kty: "RSA", n: jwk.n })).digest("base64url");
  const sign = (payload) => { const h = b64({ alg: "RS256", kid }), p = b64(payload); return `${h}.${p}.${crypto.sign("sha256", Buffer.from(`${h}.${p}`), privateKey).toString("base64url")}`; };
  return { jwk, kid, sign };
}

stage("platforms", async (k) => {
  const { B, ok, ctx, day, until, signHere, main, go, shot, seen } = k;
  const F = flows(k);
  const adm = k.admin;
  const OUT = path.join(k.DIR, "dcsa");
  fs.mkdirSync(OUT, { recursive: true });
  const cli = (...args) => execFileSync("npm", ["run", "--silent", "dcsa", "--", ...args], { cwd: SERVER, encoding: "utf8" });
  const secretFile = (name, text) => { const f = path.join(OUT, name); fs.writeFileSync(f, text, { mode: 0o600 }); return f; };
  const jwks = await (await fetch(`${B}/api/dcsa/jwks`)).json();
  const SILA = jwks.platform, silaKey = jwks.keys?.[0];
  ok(!!SILA && !!silaKey, `Sila publishes its eBL platform code and signing key (${SILA})`);

  // ---------------------------------------------------------------- Meridian eBL Network: its API, as the other platform runs it
  const M = C.MERIDIAN, P = C.PAPER;
  const meridian = keys();
  const mParty = (name, code) => ({ partyName: name, eblPlatform: M.code, identifyingCodes: [{ codeListProvider: M.code, partyCode: code }] });
  const lender = mParty(M.lender.name, M.lender.code), shipper = mParty(P.supplier.name, P.supplier.code), line = mParty(P.carrier.name, P.carrier.code);
  const MERIDIAN_OUT = crypto.randomBytes(24).toString("base64url");
  const got = [];
  const platform = http.createServer((req, res) => {
    let body = ""; req.on("data", (c) => (body += c)); req.on("end", () => {
      const send = (status, v) => { res.writeHead(status, { "content-type": "application/json" }); res.end(v === undefined ? "" : typeof v === "string" ? v : JSON.stringify(v)); };
      if (req.headers.authorization !== `Bearer ${MERIDIAN_OUT}`) return send(401, { message: "unknown credential" });
      if (req.url === "/api/v3/receiver-validation") { const c = JSON.parse(body); return c.partyCode === M.lender.code ? send(200, { partyName: M.lender.name }) : c.partyCode === P.carrier.code ? send(200, { partyName: P.carrier.name }) : send(404, { message: "unknown party" }); }
      if (req.method === "POST" && req.url === "/api/v3/envelopes") {
        const env = JSON.parse(body), chain = env.envelopeTransferChain, last = chain[chain.length - 1];
        const keyFor = (jws) => (payloadOf(jws).eblPlatform === M.code ? meridian.jwk : silaKey);
        const manifest = payloadOf(env.envelopeManifestSignedContent);
        const sound = verifies(env.envelopeManifestSignedContent, silaKey) && manifest.transportDocumentChecksum === checksum(env.transportDocument) && manifest.lastEnvelopeTransferChainEntrySignedContentChecksum === sha(last)
          && chain.every((j, i) => verifies(j, keyFor(j)) && payloadOf(j).transportDocumentChecksum === checksum(env.transportDocument) && (i === 0 || payloadOf(j).previousEnvelopeTransferChainEntrySignedContentChecksum === sha(chain[i - 1])));
        got.push({ env, sound });
        if (!sound) return send(422, meridian.sign({ lastEnvelopeTransferChainEntrySignedContentChecksum: sha(last), responseCode: "BSIG" }));
        return send(201, { envelopeReference: `mrdn-${got.length}`, transportDocumentChecksum: checksum(env.transportDocument), lastEnvelopeTransferChainEntrySignedContentChecksum: sha(last), missingAdditionalDocumentChecksums: [] });
      }
      const fin = /^\/api\/v3\/envelopes\/mrdn-(\d+)\/finish-transfer$/.exec(req.url ?? "");
      if (req.method === "PUT" && fin) { const e = got[Number(fin[1]) - 1].env.envelopeTransferChain; return send(200, JSON.stringify(meridian.sign({ lastEnvelopeTransferChainEntrySignedContentChecksum: sha(e[e.length - 1]), responseCode: "RECE" }))); }
      return send(404, { message: "no such route" });
    });
  });
  await new Promise((r) => platform.listen(PLATFORM_PORT, "127.0.0.1", r));

  // ---------------------------------------------------------------- the line's own system: Sila's answers and requests reach it
  const L = C.LINE, CB = C.CABLE;
  const lineKeys = keys();
  const LINE_OUT = crypto.randomBytes(24).toString("base64url");
  const lineGot = [];
  const lineSystem = http.createServer((req, res) => {
    let body = ""; req.on("data", (c) => (body += c)); req.on("end", () => {
      if (req.headers.authorization !== `Bearer ${LINE_OUT}`) { res.writeHead(401); return res.end(); }
      lineGot.push({ url: req.url, body: body ? JSON.parse(body) : undefined });
      res.writeHead(204); res.end();
    });
  });
  await new Promise((r) => lineSystem.listen(LINE_PORT, "127.0.0.1", r));

  try {
    // ---------------------------------------------------------------- Sila's operations connect both, with the onboarding command line
    const partners = cli("partners");
    const mKey = secretFile("meridian.jwk.json", JSON.stringify({ kty: "RSA", n: meridian.jwk.n, e: meridian.jwk.e }));
    const mIn = path.join(OUT, "meridian-in.txt");
    if (new RegExp(`^${M.code}\\s`, "m").test(partners)) { cli("add-key", M.code, "--key", mKey); cli("new-inbound", M.code, "--inbound-out", mIn); }
    else cli("add-platform", M.code, "--name", M.name, "--url", `http://127.0.0.1:${PLATFORM_PORT}/api`, "--key", mKey, "--inbound-out", mIn);
    cli("outbound", M.code, "--token-file", secretFile("meridian-out.txt", MERIDIAN_OUT));
    const MERIDIAN_IN = fs.readFileSync(mIn, "utf8").trim();
    for (const f of ["meridian-in.txt", "meridian-out.txt"]) fs.rmSync(path.join(OUT, f), { force: true });
    ok(new RegExp(`${M.code}\\s+platform\\s+${M.name}`).test(cli("partners")), `Sila connects ${M.name} (${M.code}): its signing key, the key it calls Sila with, the one Sila calls it with`);

    // the line is a company in Sila's directory first, then its system is connected to it
    let st = await k.state(adm);
    if (!Object.values(st.orgs).some((o) => [o.name.en, o.name.ru].includes(L.name))) {
      await go(adm, "/admin/organisations/", 1200);
      const tab = adm.getByRole("tab", { name: T(/Shipping agents|Agents|Carriers/) }); if (await tab.count()) { await tab.first().click(); await adm.waitForTimeout(400); }
      await adm.getByRole("button", { name: T("Add a carrier or agent") }).click(); await adm.waitForTimeout(300); await adm.getByLabel(T("Sea", { exact: true }), { exact: true }).check();
      await adm.fill("#n-en", L.name); await adm.fill("#n-ru", L.ru); await adm.fill("#n-email", L.email); await adm.fill("#n-city", "Moscow");
      await adm.getByRole("button", { name: T(/^Add$/) }).click(); await adm.waitForTimeout(1200);
      st = await until(adm, (s) => Object.values(s.orgs).some((o) => [o.name.en, o.name.ru].includes(L.name)));
    }
    const lineOrg = Object.values(st.orgs).find((o) => [o.name.en, o.name.ru].includes(L.name));
    ok(lineOrg?.kind === "carrier", `Sila adds ${L.name} to its directory as a shipping line`);
    const lKey = secretFile("line.jwk.json", JSON.stringify({ kty: "RSA", n: lineKeys.jwk.n, e: lineKeys.jwk.e }));
    const lIn = path.join(OUT, "line-in.txt");
    if (new RegExp(`^c-${L.code.toLowerCase()}\\s`, "m").test(cli("partners"))) { cli("add-key", L.code, "--key", lKey); cli("new-inbound", L.code, "--inbound-out", lIn); }
    else cli("add-carrier", L.code, "--org", lineOrg.id, "--name", L.name, "--url", `http://127.0.0.1:${LINE_PORT}/dcsa`, "--key", lKey, "--inbound-out", lIn);
    cli("outbound", L.code, "--token-file", secretFile("line-out.txt", LINE_OUT));
    const LINE_IN = fs.readFileSync(lIn, "utf8").trim();
    for (const f of ["line-in.txt", "line-out.txt"]) fs.rmSync(path.join(OUT, f), { force: true });
    ok(new RegExp(`c-${L.code.toLowerCase()}\\s+carrier \\(${lineOrg.id}\\)`).test(cli("partners")), `and connects the line's own system to it, for eBLs it issues into Sila`);

    // ================================================================ Prostor's copy paper: an eBL from Meridian
    const col = await k.as(C.PROSTOR.colleague.email, /\/trade\//);
    const raw = await k.as(C.PROSTOR.personEmail, /\/trade\//);
    const fP = { goods: P.goods, supplier: { ...P.supplier }, place: P.place };
    const o = await F.openFile(col, fP, { codes: ["4802562000"], payment: /open account/i, bill: /^Electronic bill of lading/, mode: /^Sea$/, etd: day(0), eta: day(16), incoterm: "CFR", tag: "paper" });
    const id = o.id; ctx.paper = { id, supTok: o.supTok };
    ok(!!id && !!o.supTok, `${C.PROSTOR.colleague.name} opens ${id} for copy paper from Jakarta, the supplier on a link`);

    // the code Sila receives Prostor's eBLs under, from its company page, for the supplier's shipping instructions
    await go(raw, "/trade/settings/", 1800);
    const rawCode = (await main(raw)).match(new RegExp(`${T("eBL platform and party code").source}\\s+${SILA} · (\\S+)`, "i"))?.[1];
    await shot(raw, "paper-company-ebl-code");
    ok(!!rawCode && rawCode === ctx.orgs?.prostor, `Prostor's company page gives the code its eBLs reach it under: ${SILA} · ${rawCode}`);
    await F.message(col, `/trade/shipment/?id=${id}#messages`, `For the bill of lading: please consign the eBL to order of ${C.PROSTOR.name} on Sila, platform ${SILA}, party code ${rawCode}.`, P.supplier.name);

    // Meridian asks Sila who the code names before anything moves
    const pint = (method, p2, b2) => fetch(`${B}/api/dcsa/v3${p2}`, { method, headers: { authorization: `Bearer ${MERIDIAN_IN}`, ...(b2 ? { "content-type": "application/json" } : {}) }, body: b2 ? JSON.stringify(b2) : undefined });
    const asked = await pint("POST", "/receiver-validation", { codeListProvider: SILA, partyCode: rawCode ?? "" });
    const named = asked.ok ? (await asked.json()).partyName : null;
    ok(named === C.PROSTOR.name, `${M.name} asks Sila who ${rawCode} is: ${named ?? asked.status}`);

    // the line issues the eBL on Meridian; the supplier endorses it to Prostor and transfers it to Sila
    const prostor = { partyName: C.PROSTOR.name, eblPlatform: SILA, identifyingCodes: [{ codeListProvider: SILA, partyCode: rawCode }] };
    const spec = JSON.parse(fs.readFileSync(path.join(SERVER, "src/dcsa/spec/ebl-pint-3.0.0.json"), "utf8"));
    const example = spec.paths["/v3/envelopes"].post.requestBody.content["application/json"].examples.regularSTDExample.value.transportDocument;
    // DCSA carries the description as lines of at most 35 characters
    const wrap = (t) => t.split(" ").reduce((ls, w) => (ls.length && (ls.at(-1) + " " + w).length <= 35 ? [...ls.slice(0, -1), ls.at(-1) + " " + w] : [...ls, w]), []);
    const td = (x) => ({
      ...example, transportDocumentReference: x.bl, shippingInstructionsReference: x.si, transportDocumentStatus: "ISSUED", shippedOnBoardDate: x.onBoard,
      termsAndConditions: x.terms, serviceContractReference: undefined, carrierCode: x.scac, carrierCodeListProvider: "SMDG",
      transports: { plannedDepartureDate: x.onBoard, plannedArrivalDate: x.arrival, portOfLoading: { UNLocationCode: x.pol }, portOfDischarge: { UNLocationCode: "RULED" }, vesselVoyages: [{ vesselName: x.vessel, carrierExportVoyageNumber: x.voyage }] },
      charges: [{ chargeName: "Ocean freight", currencyAmount: x.freight, currencyCode: "RUB", paymentTermCode: "PRE", calculationBasis: "Per container", unitPrice: x.freight, quantity: 1 }],
      invoicePayableAt: { UNLocationCode: x.pol }, partyContactDetails: [{ name: x.contact, email: x.email }],
      documentParties: { shipper: { partyName: x.shipper, displayedAddress: x.shipperAddr }, consignee: x.consignee, issuingParty: { partyName: x.carrier, address: x.carrierAddr, identifyingCodes: x.carrierCodes } },
      consignmentItems: [{ carrierBookingReference: x.booking, descriptionOfGoods: wrap(x.desc), HSCodes: [x.hs], cargoItems: [{ equipmentReference: x.container, cargoGrossWeight: { value: x.gross, unit: "KGM" }, outerPackaging: { numberOfPackages: x.packages, packageCode: x.pkg, description: x.pkgDesc } }] }],
      utilizedTransportEquipments: [{ isShipperOwned: false, seals: [{ number: x.seal }], equipment: { ISOEquipmentCode: "45G1", equipmentReference: x.container } }],
    });
    const tdP = td({ bl: P.bl, si: "KNA-SI-26-0441", onBoard: day(0), arrival: day(16), terms: `Carried under ${P.carrier.name}'s standard bill of lading terms.`, scac: P.carrier.scac,
      pol: "IDTPP", vessel: P.vessel, voyage: P.voyage, freight: 116000, contact: "Documentation desk", email: "docs@straitsfeeder.example", shipper: P.supplier.name, shipperAddr: P.supplier.addr,
      consignee: prostor, carrier: P.carrier.name, carrierAddr: { street: "Keppel Road", streetNumber: "21", city: "Singapore", countryCode: "SG" }, carrierCodes: [{ codeListProvider: M.code, partyCode: P.carrier.code }],
      booking: P.booking, desc: P.desc, hs: P.hs, container: P.container, gross: P.gross, packages: P.packages, pkg: "4G", pkgDesc: "Fibreboard boxes", seal: P.seal });
    const tdSum = checksum(tdP), at = new Date().toISOString();
    const e1 = meridian.sign({ eblPlatform: M.code, transportDocumentChecksum: tdSum, issuanceManifestSignedContent: meridian.sign({ documentChecksum: tdSum, issueToChecksum: checksum({ partyName: shipper.partyName, sendToPlatform: M.code, identifyingCodes: shipper.identifyingCodes }) }),
      transactions: [{ actionCode: "ISSUE", actor: line, recipient: shipper, actionDateTime: at }, { actionCode: "ENDORSE_TO_ORDER", actor: shipper, recipient: prostor, actionDateTime: at }, { actionCode: "TRANSFER", actor: shipper, recipient: prostor, actionDateTime: at }] });
    const started = await pint("POST", "/envelopes", { transportDocument: tdP, envelopeManifestSignedContent: meridian.sign({ transportDocumentChecksum: tdSum, lastEnvelopeTransferChainEntrySignedContentChecksum: sha(e1) }), envelopeTransferChain: [e1] });
    const startedBody = await started.json().catch(() => ({}));
    const fin1 = startedBody.envelopeReference ? await pint("PUT", `/envelopes/${startedBody.envelopeReference}/finish-transfer`) : null;
    const receipt = fin1 ? await fin1.text() : "";
    ok(started.status === 201 && fin1?.status === 200 && verifies(receipt.replace(/^"|"$/g, ""), silaKey) && payloadOf(receipt.replace(/^"|"$/g, "")).responseCode === "RECE",
      `the supplier transfers the eBL ${P.bl} from ${M.code}; Sila answers with a receipt signed by its published key (${started.status}${startedBody.errors ? `: ${JSON.stringify(startedBody.errors)}` : ""})`);
    // the shipper on it is the file's supplier: it lands on the file by itself
    st = await until(col, (s) => Object.values(s.docs).some((d) => d.number === P.bl && d.shipment === id), 20000);
    const ebl1 = Object.values(st.docs).find((d) => d.number === P.bl);
    ok(ebl1?.shipment === id && F.item(st, id, "BL")?.state === "checked", `it lands on ${id} by itself, as the file's bill of lading (${ebl1?.shipment ?? "not on a file"}, ${F.item(st, id, "BL")?.state})`);

    const openBl = async (p, base, fid, number) => {
      await go(p, `${base}?id=${fid}#documents`, 2000);
      const show = p.getByText(T("Show", { exact: true }), { exact: true });
      if (await show.count()) { await show.first().click(); await p.waitForTimeout(300); }
      const view = p.getByText(T(number)).first().locator(`xpath=ancestor::*[${xbutton("View")}][1]`).getByRole("button", { name: T("View") });
      if (!(await view.count())) return null;
      await view.first().click(); await p.waitForTimeout(900);
      return p.locator("[role=dialog]");
    };
    let dlg = await openBl(col, "/trade/shipment/", id, P.bl);
    await shot(col, "paper-ebl-received");
    ok(!!dlg && T(/Before Sila: 3 steps/).test(await dlg.innerText()) && new RegExp(P.vessel).test(await dlg.innerText()), "the eBL reads as its document says, its history on the other platform in words");

    // pledged to a lender on Meridian for the import financing
    if (dlg) {
      await dlg.getByRole("button", { name: T("Send to another eBL platform") }).click(); await col.waitForTimeout(1200);
      await dlg.getByLabel(T("Receiving party's code")).fill("mtf-9999");
      await dlg.getByRole("button", { name: T("Check the party") }).click(); await col.waitForTimeout(1000);
      ok(T(/doesn't know a party with this code/).test(await dlg.innerText()), "a mistyped code: the other platform says it doesn't know it");
      await dlg.getByLabel(T("Receiving party's code")).fill(M.lender.code);
      await dlg.getByRole("button", { name: T("Check the party") }).click(); await col.waitForTimeout(1000);
      ok(T(new RegExp(`names this code ${esc(M.lender.name)}`)).test(await dlg.innerText()), `${M.name} names the lender before anything is sent`);
      await shot(col, "paper-ebl-send-to-lender");
      await dlg.getByRole("button", { name: T(`Send to ${M.lender.name}`) }).click(); await col.waitForTimeout(400);
      await signHere(col, k.PW, /Send the eBL/);
      st = await until(col, (s) => s.docs[ebl1.id]?.ebl?.state === "elsewhere", 40000);
      ok(st.docs[ebl1.id]?.ebl?.state === "elsewhere" && got[0]?.sound, `Prostor pledges it to ${M.lender.name}, signed: every signature checks out on ${M.code}, which signs its receipt (${st.docs[ebl1.id]?.ebl?.state})`);
      const lastE = got[0] && payloadOf(got[0].env.envelopeTransferChain.at(-1));
      ok(lastE?.eblPlatform === SILA && lastE.transactions.at(-1)?.recipient?.partyName === M.lender.name, "Sila's entry in the chain hands it to the lender");
    } else ok(false, `Prostor can't open the eBL on the file: ${await seen(col, 30)}`);

    // repaid: the lender sends it back
    if (got[0]) {
      const chain = got[0].env.envelopeTransferChain, now2 = new Date().toISOString();
      const e3 = meridian.sign({ eblPlatform: M.code, transportDocumentChecksum: tdSum, previousEnvelopeTransferChainEntrySignedContentChecksum: sha(chain[chain.length - 1]),
        transactions: [{ actionCode: "ENDORSE_TO_ORDER", actor: lender, recipient: prostor, actionDateTime: now2 }, { actionCode: "TRANSFER", actor: lender, recipient: prostor, actionDateTime: now2 }] });
      const back = await pint("POST", "/envelopes", { transportDocument: tdP, envelopeManifestSignedContent: meridian.sign({ transportDocumentChecksum: tdSum, lastEnvelopeTransferChainEntrySignedContentChecksum: sha(e3) }), envelopeTransferChain: [...chain, e3] });
      const backRef = (await back.json().catch(() => ({}))).envelopeReference;
      const backFin = backRef ? (await (await pint("PUT", `/envelopes/${backRef}/finish-transfer`)).text()).replace(/^"|"$/g, "") : "";
      ok(!!backFin && payloadOf(backFin).responseCode === "RECE", `the financing repaid, ${M.lender.name} sends the eBL back to Prostor`);
      st = await until(col, (s) => s.docs[ebl1.id]?.ebl?.state === "active", 20000);
      ok(st.docs[ebl1.id]?.ebl?.state === "active" && st.docs[ebl1.id]?.ebl?.holder === ctx.orgs?.prostor, "Prostor holds it again, on the same file");
    }

    // surrendered for delivery to the line, on its own platform
    dlg = await openBl(col, "/trade/shipment/", id, P.bl);
    const surrender = dlg?.getByRole("button", { name: T(`Surrender for delivery to ${P.carrier.name}`) });
    if (surrender && await surrender.count()) {
      await surrender.click(); await col.waitForTimeout(400);
      await signHere(col, k.PW, /Surrender for delivery/);
      st = await until(col, (s) => s.docs[ebl1.id]?.ebl?.state === "surrendered", 40000);
      const sur = got[1] && payloadOf(got[1].env.envelopeTransferChain.at(-1));
      ok(st.docs[ebl1.id]?.ebl?.state === "surrendered" && got[1]?.sound && sur?.transactions.at(-1)?.actionCode === "SURRENDER_FOR_DELIVERY" && sur.transactions.at(-1).recipient.partyName === P.carrier.name,
        `Prostor surrenders it for delivery to ${P.carrier.name} on ${M.code}, signed; the line's platform takes it (${st.docs[ebl1.id]?.ebl?.state})`);
      dlg = await openBl(col, "/trade/shipment/", id, P.bl);
      ok(!!dlg && T(new RegExp(`Surrendered for delivery to ${esc(P.carrier.name)}`)).test(await dlg.innerText()), "the file says the eBL is surrendered to the line");
      await shot(col, "paper-ebl-surrendered");
    } else ok(false, `no surrender to the line on its platform: ${dlg ? (await dlg.innerText()).split("\n").slice(0, 25).join(" / ") : "no eBL view"}`);

    // ================================================================ Mayak's cable: an eBL the line's own system issues into Sila
    const brk = await k.as(C.BROKER.personEmail, /\/broker\//);
    const fan = await k.as(C.MAYAK.personEmail, /\/trade\//);
    const fC = { goods: CB.goods, supplier: { ...CB.supplier }, place: CB.place };
    const o2 = await F.openFile(fan, fC, { codes: ["8544499900"], payment: /^Advance payment/, bill: /^Electronic bill of lading/, mode: /^Sea$/, etd: day(0), eta: day(6), incoterm: "CFR", tag: "cable" });
    const id2 = o2.id; ctx.cable = { id: id2, supTok: o2.supTok };
    ok(!!id2 && o2.s?.importer === ctx.orgs?.yugbroker, `Mayak opens ${id2}: power cable from Sohar, paid in advance`);
    await go(fan, "/trade/settings/", 1800);
    const fanCode = (await main(fan)).match(new RegExp(`${T("eBL platform and party code").source}\\s+${SILA} · (\\S+)`, "i"))?.[1];
    ok(fanCode === ctx.orgs?.yugbroker, `Mayak's code for eBLs, from its company page, goes in the shipping instructions: ${SILA} · ${fanCode}`);

    // the line's system issues the eBL to Mayak, with its own printed copy
    const issueTo = { partyName: C.MAYAK.name, sendToPlatform: SILA, identifyingCodes: [{ codeListProvider: SILA, partyCode: fanCode ?? "" }] };
    const tdC = td({ bl: CB.bl, si: "SCI-SI-26-0217", onBoard: day(0), arrival: day(6), terms: `Carried under ${L.name}'s standard bill of lading terms.`, scac: "ASLX",
      pol: "OMSOH", vessel: CB.vessel, voyage: CB.voyage, freight: 78400, contact: "eDocs desk", email: L.email, shipper: CB.shipper.name, shipperAddr: CB.shipper.addr,
      consignee: { partyName: C.MAYAK.name, identifyingCodes: issueTo.identifyingCodes }, carrier: L.name, carrierAddr: { street: "Leningradsky prospekt", streetNumber: "7", city: "Moscow", countryCode: "RU" }, carrierCodes: undefined,
      booking: CB.booking, desc: CB.desc, hs: CB.hs, container: CB.container, gross: CB.gross, packages: CB.packages, pkg: "WD", pkgDesc: "Steel cable drums", seal: CB.seal });
    const visual = fs.readFileSync(await k.pdf("cable-ebl.pdf", C.certificate(null, { title: "Bill of lading (electronic)", number: CB.bl, date: day(0), issuer: L.name, issuerColor: "#0b4f6c", lines: ["Gulf Road 7, Moscow"],
      text: `Shipped on board ${CB.vessel} voyage ${CB.voyage} at Sohar for Saint Petersburg. Shipper: ${CB.shipper.name}. Consignee: ${C.MAYAK.name}. Container ${CB.container}, seal ${CB.seal}.`,
      table: { cols: [["Description", "l"], ["Packages", "r"], ["Gross kg", "r"]], rows: [[CB.desc, String(CB.packages), String(CB.gross)]] } })));
    const issuance = { document: tdC, issueTo, eBLVisualisationByCarrier: { name: `${CB.bl}.pdf`, content: visual.toString("base64"), contentType: "application/pdf" },
      issuanceManifestSignedContent: lineKeys.sign({ documentChecksum: checksum(tdC), issueToChecksum: checksum(issueTo), eBLVisualisationByCarrierChecksum: sha(visual) }) };
    const issued = await fetch(`${B}/api/dcsa/v3/ebl-issuance-requests`, { method: "PUT", headers: { authorization: `Bearer ${LINE_IN}`, "content-type": "application/json" }, body: JSON.stringify(issuance) });
    ok(issued.status === 204, `${L.name}'s system asks Sila to issue ${CB.bl} to Mayak (${issued.status}${issued.status !== 204 ? `: ${(await issued.text()).slice(0, 300)}` : ""})`);
    st = await until(fan, (s) => Object.values(s.docs).some((d) => d.number === CB.bl), 40000);
    const ebl2 = Object.values(st.docs).find((d) => d.number === CB.bl);
    const told = await (async () => { for (let i = 0; i < 40 && !lineGot.some((g) => /ebl-issuance-responses/.test(g.url)); i++) await new Promise((r) => setTimeout(r, 500)); return lineGot.find((g) => /ebl-issuance-responses/.test(g.url)); })();
    ok(ebl2?.ebl?.holder === ctx.orgs?.yugbroker && ebl2.ebl.state === "active" && told?.body?.issuanceResponseCode === "ISSU", `Sila issues it, held by Mayak, and tells the line ISSU (${ebl2?.ebl?.state ?? "not issued"}, ${told?.body?.issuanceResponseCode ?? "no answer"})`);

    // the shipper on it is the maker, not the seller on the file: Mayak attaches it itself
    await go(fan, "/trade/documents/", 1800);
    const loose = fan.locator("li").filter({ hasText: T(CB.bl)});
    await shot(fan, "cable-ebl-to-attach");
    if (await loose.count()) {
      ok(T(new RegExp(`Issued by ${esc(L.name)}`)).test(await loose.innerText()), `it waits under "eBLs to attach", issued by ${L.name} (${(await loose.innerText()).split("\n").slice(0, 2).join(" · ")})`);
      await loose.locator("select").selectOption(id2);
      await loose.getByRole("button", { name: T("Attach") }).click(); await fan.waitForTimeout(1200);
      st = await until(fan, (s) => s.docs[ebl2.id]?.shipment === id2);
      ok(st.docs[ebl2.id]?.shipment === id2 && F.item(st, id2, "BL")?.state === "checked", `Mayak attaches it to ${id2}: the file's bill of lading (${F.item(st, id2, "BL")?.state})`);
    } else ok(false, `the issued eBL isn't among Mayak's received ones: ${await seen(fan, 30)}`);

    // its bank wants paper for the financing: Mayak asks the line for paper originals instead
    dlg = await openBl(fan, "/trade/shipment/", id2, CB.bl);
    const paper = dlg?.getByRole("button", { name: T("Ask for paper originals instead") });
    if (paper && await paper.count()) {
      await paper.click(); await fan.waitForTimeout(400);
      await signHere(fan, k.PW, /Ask for paper originals/);
      st = await until(fan, (s) => s.docs[ebl2.id]?.ebl?.state === "surrendering", 20000);
      ok(st.docs[ebl2.id]?.ebl?.state === "surrendering", `Mayak asks ${L.name} for paper originals, signed; the eBL waits for its answer (${st.docs[ebl2.id]?.ebl?.state})`);
      const req = await (async () => { for (let i = 0; i < 40 && !lineGot.some((g) => /ebl-surrender-requests/.test(g.url)); i++) await new Promise((r) => setTimeout(r, 500)); return lineGot.find((g) => /ebl-surrender-requests/.test(g.url)); })();
      ok(req?.body?.surrenderRequestCode === "AREQ" && req.body.reasonCode === "SWTP" && req.body.transportDocumentReference === CB.bl, `the line's system receives the request to switch to paper (${req?.body?.surrenderRequestCode}/${req?.body?.reasonCode})`);
      // the line decides in its own system, and answers
      const answer = req ? await fetch(`${B}/api/dcsa/v3/ebl-surrender-responses`, { method: "POST", headers: { authorization: `Bearer ${LINE_IN}`, "content-type": "application/json" }, body: JSON.stringify({ surrenderRequestReference: req.body.surrenderRequestReference, action: "SURR" }) }) : null;
      ok(answer?.status === 204, `${L.name} accepts and answers Sila (${answer?.status})`);
      st = await until(fan, (s) => s.docs[ebl2.id]?.ebl?.state !== "surrendering", 20000);
      dlg = await openBl(fan, "/trade/shipment/", id2, CB.bl);
      const text = dlg ? await dlg.innerText() : "";
      ok(st.docs[ebl2.id]?.ebl?.state !== "surrendering" && st.docs[ebl2.id]?.ebl?.state !== "active" && T(/took it back, and paper originals follow/).test(text), `the file shows the line took the eBL back; paper originals follow (${st.docs[ebl2.id]?.ebl?.state})`);
      await shot(fan, "cable-ebl-to-paper");
    } else ok(false, `no way to ask the line for paper: ${dlg ? (await dlg.innerText()).split("\n").slice(0, 25).join(" / ") : "no eBL view"}`);
  } finally {
    platform.close(); lineSystem.close();
    fs.rmSync(OUT, { recursive: true, force: true });
  }
});
