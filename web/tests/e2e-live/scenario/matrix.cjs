// The matrix's driver: a file walked through the screens of every party on it, each doing what its own screen asks of
// it and nothing else, round after round, until the authorised signatory approves the declaration or nobody has anything
// left to do. Each party works where it would: the importer and its broker in their workspaces (the next-step card),
// the supplier, forwarder, shipping agent and bank on their links (or in their accounts once they have one), customs
// and the agencies on their desks. What each was asked, and what it did, goes in the file's journal
// (out/scenario/matrix/<file>.md), with what each one's screen showed of the documents' problems.
const { T, K } = require("../ru.cjs");
const fs = require("fs");
const path = require("path");
const C = require("./cast.cjs");
const { flows } = require("./flows.cjs");
const { onboard } = require("./onboard.cjs");

function matrix(k) {
  const { ok, PW, ctx, day, until, signHere, main, go, shot, seen, DIR } = k;
  const F = flows(k);
  const OUT = path.join(DIR, "matrix");
  fs.mkdirSync(OUT, { recursive: true });
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

  // ------------------------------------------------------------------ the documents, printed and typed as their senders would

  /** what each document says, by what the file calls it; `v` is its version (a corrected one is 2) */
  function docs(R) {
    const f = R.f, d = f.defects ?? {}, D = R.dates;
    const imp = f.importer, sup = f.supplier, fw = f.forwarder;
    const lines = (v) => f.lines.map((l, i) => {
      // the tomatoes went on the certificate of origin though they came from Egypt (a defect the importer can't correct by a new copy)
      const origin = d.tomatoOrigin && /tomatoes/i.test(l.desc) ? d.tomatoOrigin : l.origin;
      // (the first copy's planted line value; the corrected copy states quantity × price, over what the form kept)
      return { ...l, origin, value: i === 0 && d.lineValue ? (v === 1 ? d.lineValue : Math.round(l.qty * l.price * 100) / 100) : undefined };
    });
    const marks = `${imp.mark ?? imp.name.split(" ")[0].toUpperCase()} / RUSSIA / ${f.key.toUpperCase()}`;
    const g = { ...f, marks, invoiceNo: `${f.key.toUpperCase()}-INV-${R.n}`, lines: lines(1) };
    const lineFields = (ls, kind, bare = false) => async (p) => {
      for (let i = 0; i < ls.length; i++) {
        const l = ls[i];
        if (i > 0 && !(await p.locator(`#l${i}-desc`).count())) await p.getByRole("button", { name: T(/Add a line/) }).click().catch(() => {});
        if (!(await p.locator(`#l${i}-desc`).count())) break;
        await p.fill(`#l${i}-desc`, l.desc);
        if (await p.locator(`#l${i}-hs`).count()) await p.fill(`#l${i}-hs`, kind === "origin" ? l.hs.slice(0, 6) : l.hs);
        if (await p.locator(`#l${i}-origin`).count()) await p.locator(`#l${i}-origin`).selectOption(l.origin).catch(() => {});
        if (kind === "invoice") {
          await p.fill(`#l${i}-qty`, String(l.qty)); await p.fill(`#l${i}-unitPrice`, String(l.price));
          if (l.unit && await p.locator(`#l${i}-unit`).count()) await p.fill(`#l${i}-unit`, l.unit);
          if (l.value !== undefined && await p.locator(`#l${i}-value`).count()) await p.fill(`#l${i}-value`, String(l.value));
        }
        // (an invoice that gives no line's packages and weights, where the file says so: the packing list stays, 43/2024)
        if (kind === "packing" || (kind === "invoice" && !bare)) {
          for (const [k2, v2] of [["packages", l.packages], ["netKg", l.net], ["grossKg", l.gross]]) if (v2 !== undefined && await p.locator(`#l${i}-${k2}`).count()) await p.fill(`#l${i}-${k2}`, String(v2));
        }
        if (l.model && await p.locator(`#l${i}-model`).count()) await p.fill(`#l${i}-model`, l.model);
        for (const [k2, v2] of [["batch", l.batch], ["produced", l.produced], ["expires", l.expires]]) if (v2 && await p.locator(`#l${i}-${k2}`).count()) await p.fill(`#l${i}-${k2}`, v2);
      }
    };
    /** fill whichever of the form's fields the document states: `#e-<key>`, inputs and selects alike */
    const fields = (o) => async (p) => {
      for (const [key, v] of Object.entries(o)) {
        if (v === undefined || v === null) continue;
        // (by its id as the form gives it, doc-fields.ts fieldId: the test report's number is `e-ter`, its date `e-ter-tested`)
        const el = p.locator(`[id="e-${key}"]`);
        if (!(await el.count())) continue;
        if ((await el.evaluate((e) => e.tagName)) === "SELECT") await el.selectOption(String(v)).catch(async () => el.selectOption({ label: String(v) }).catch(() => {}));
        else await el.fill(String(v));
      }
    };
    // the consignee as the document names it: one of the file's parties (a bill to order names its shipper), or someone else
    const consignee = (name) => async (p) => {
      const el = p.locator("#e-consignee");
      if (!(await el.count())) return;
      const v = name === "__other" ? "__other" : await el.locator("option").evaluateAll((os, n) => os.find((o) => o.textContent.includes(n))?.value, name);
      if (v) await el.selectOption(v).catch(() => {});
    };
    const port = (name) => async (p) => { if (name && await p.locator("#e-pol").count() && !(await p.locator("#e-pol").inputValue()).trim()) await k.pickPort(p, name).catch(() => {}); };
    // the transport document names the agent at the arrival port or airport, who issues the delivery order there
    const sailing = async (p) => {
      const ag = p.locator("#sail-agent");
      if (!(await ag.count())) return;
      if (f.post === "airport") { await ag.selectOption("__new"); await p.fill("#sail-agent-name", "Sheremetyevo Airport Cargo Handling Co."); await p.fill("#sail-agent-email", `do.${f.key}@kach.example`); }
      else if (R.agentOrg) await ag.selectOption(R.agentOrg).catch(() => {});
    };
    const covers = (o) => async (p) => { for (const [key, v] of Object.entries(o)) if (v !== undefined && await p.locator(`#c-${key}`).count()) await p.fill(`#c-${key}`, String(v)); };
    const all = (...fs2) => async (p) => { for (const x of fs2) await x(p); };
    const pkgs = (v) => (d.plPackages && v === 1 ? d.plPackages : f.lines.map((l) => l.packages));
    const totalPk = f.lines.reduce((a, l) => a + l.packages, 0), totalKg = f.lines.reduce((a, l) => a + l.gross, 0);
    const batches = f.lines.map((l) => l.batch).filter(Boolean).join(", ");
    const transport = (title, no, extra = {}) => ({
      pdf: () => C.certificate(null, { title, number: no, date: D.etd, issuer: fw?.name ?? sup.name, issuerColor: fw?.color, lines: fw?.addr ?? sup.addr,
        text: `Shipper: ${sup.name}. Consignee: ${extra.consignee ?? imp.name}, Russia. ${f.vessel ? `Vessel ${f.vessel} voyage ${f.voyage}, ` : ""}${f.flight ? `Flight ${f.flight}, ` : ""}${f.truck ? `Truck ${f.truck}, ` : ""}from ${f.pol} to ${f.to ?? { spb: "Saint Petersburg", airport: "Sheremetyevo Airport", pogranichny: "Pogranichny road crossing", verkhny_lars: "Verkhny Lars road crossing" }[f.post]}, Russia. ${totalPk} packages, ${totalKg} kg gross${f.container ? `, container ${f.container} seal ${f.seal}` : ""}. Marks: ${marks}.` }),
      fill: () => all(fields({ number: no, date: D.etd, vessel: f.vessel, voyage: f.voyage, flight: f.flight, plate: f.truck, container: f.container, packages: totalPk, grossKg: totalKg, marks }), port(f.pol), consignee(extra.consignee ?? R.consignee ?? imp.name), sailing),
    });
    // a value a corrected version states differently (a date, a validity): fixed, or by version
    const at = (x, v) => (typeof x === "function" ? x(v) : x);
    const cert = (title, no, issuer, extra = {}) => ({
      pdf: (v) => C.certificate(R.fx, { title, number: no, date: at(extra.date, v) ?? D.cert, issuer, lines: extra.lines ?? [], text: extra.text ?? `${issuer} certifies the goods described for export to ${imp.name}, Russia.${extra.ref ? ` Verify with code ${extra.ref}.` : ""}`,
        extra: [...(extra.batches ? [["Batches", extra.batches(v)]] : [])] }),
      fill: (v) => all(fields({ number: no, issuingBody: issuer, body: issuer, date: at(extra.date, v) ?? D.cert, validUntil: at(extra.valid, v) ?? day(180), verifyRef: extra.ref }), covers({ batches: extra.batches?.(v), models: extra.models, packages: extra.packages })),
    });
    // a paper issued for this shipment only (engine.ts ONCE) the cast gives no number for: numbered as the run's own, as
    // the cast's are (run(): a vet certificate "VET" on every run was the run before's, and Sila rightly sent it back)
    const own = (tag) => `${f.key.toUpperCase()}-${tag}-${R.n}`;
    // the specs, by the name the checklist gives each
    const S = [];
    const add = (re, spec) => S.push({ re, ...spec });
    add(/^Proforma invoice/, { pdf: () => ({ ...C.invoice(g, { number: `${f.key.toUpperCase()}-PI-${R.n}`, date: day(-12), payment: R.payText }), title: "Proforma invoice" }),
      fill: () => all(fields({ number: `${f.key.toUpperCase()}-PI-${R.n}`, date: day(-12), currency: f.currency, payBank: sup.bank?.name, payBic: sup.bank?.bic, payAccount: sup.bank?.account }), async (p) => { if (await p.locator("#e-incoterm-rule").count()) { const [r, ...at] = f.incoterm.split(" "); await p.selectOption("#e-incoterm-rule", r); await p.fill("#e-incoterm", at.join(" ")); } }, lineFields(lines(2), "invoice")) });
    add(/^Commercial invoice/, { pdf: (v) => C.invoice({ ...g, lines: lines(v).map((l) => ({ ...l })) }, { number: g.invoiceNo, date: D.inv, payment: R.payText, certifies: !f.uncertified }),
      fill: (v) => all(fields({ number: g.invoiceNo, date: D.inv, currency: f.currency }), async (p) => { if (await p.locator("#e-incoterm-rule").count()) { const [r, ...at] = f.incoterm.split(" "); await p.selectOption("#e-incoterm-rule", r); await p.fill("#e-incoterm", at.join(" ")); } }, // (the invoice gives each line's packages and weights, as most do, under "Add packages and weights": it stands for the
        // packing list, графы 31, 35 и 38 ДТ, Решение КТС № 257; or, where the file says so, it gives none)
        async (p) => { const add = p.getByRole("button", { name: T(/^Add packages and weights$/) }); if (!f.bareInvoice && await add.count()) { await add.click(); await p.waitForTimeout(300); } },
        lineFields(lines(v), "invoice", !!f.bareInvoice),
        // (each line gives its origin, or, where the file says so, the first doesn't: ТК ЕАЭС ст. 29, Решение Совета
        // ЕЭК № 49 п. 23)
        async (p) => { if (f.uncertified && await p.locator("#l0-origin").count()) await p.selectOption("#l0-origin", ""); }) });
    add(/^Packing list/, { pdf: (v) => C.packing({ ...g, lines: f.lines.map((l, i) => ({ ...l, packages: pkgs(v)[i] })) }, { number: `${f.key.toUpperCase()}-PL-${R.n}`, date: D.inv }),
      fill: (v) => all(fields({ number: `${f.key.toUpperCase()}-PL-${R.n}`, date: D.inv }), lineFields(f.lines.map((l, i) => ({ ...l, packages: pkgs(v)[i] })), "packing")) });
    // the importer's foreign trade contract with the supplier, the declaration's basis (ТК ЕАЭС ст. 108 п. 1 пп. 1; graph 44
    // code 03011): its amount covers the year's supplies, its terms are the invoice's, and the bank that put it on record
    // gave it its unique number (Инструкция Банка России № 181-И, from 3 million roubles: engine.ts UNK_FROM_RUB)
    const contractNo = `${f.key.toUpperCase()}-KT-${R.n}`, contractSum = Math.ceil(R.value * 4);
    const unk = `2612${String(R.n).padStart(4, "0").slice(-4)}/1000/0000/2/1`;
    add(/^Sales contract/, { pdf: () => C.certificate(null, { title: "Foreign trade contract", number: contractNo, date: day(-40), issuer: imp.name,
      text: `Foreign trade contract ${contractNo} between ${sup.name} (seller) and ${imp.name}, Russia (buyer): ${f.goods}, ${f.incoterm} (Incoterms 2020), total ${f.currency} ${contractSum}, valid to ${day(700)}. Unique contract number ${unk}.` }),
      fill: () => all(fields({ number: contractNo, date: day(-40), currency: f.currency, total: contractSum, validUntil: day(700), unk }),
        async (p) => { if (await p.locator("#e-incoterm-rule").count()) { const [r, ...at2] = f.incoterm.split(" "); await p.selectOption("#e-incoterm-rule", r); await p.fill("#e-incoterm", at2.join(" ")); } }) });
    // (the certificate's form as the file names it, read when it is printed: the file's checklist is known only once it
    // is open, after this set is made)
    const cooForm = () => /form A/.test(R.cooLabel ?? "") ? "a" : "general";
    // (form A for the EAEU's preference comes from the exporting country's authorised body; a general certificate from its chamber)
    const cooIssuer = () => `${sup.country} ${cooForm() === "a" ? "authorised body for certificates of origin" : "Chamber of Commerce"}`;
    add(/certificate of origin|Certificate of origin/, { pdf: () => C.origin(g, { number: f.certs?.coo ?? `${f.key.toUpperCase()}-COO-${R.n}`, date: D.cert, chamber: cooIssuer(), issuedIn: sup.country, form: cooForm() }),
      fill: () => all(fields({ number: f.certs?.coo ?? `${f.key.toUpperCase()}-COO-${R.n}`, issuingBody: cooIssuer(), date: D.cert, form: cooForm(), issuedIn: sup.country }),
        async (p) => { if (cooForm() === "general") await p.getByText(T("as the producer"), { exact: false }).click().catch(() => {}); }, lineFields(g.lines, "origin")) });
    // one multimodal bill from origin (FIATA FBL), the importer's forwarder's under FCA: by sea to a port abroad, then on
    // by truck; freight to pay where the buyer books it; under a credit, to the issuing bank's order
    // where the credit asks it so (else the importer)
    const fbl = transport("FIATA multimodal transport bill of lading", f.bl ?? `${f.key.toUpperCase()}-FBL-${R.n}`);
    add(/^Multimodal bill of lading|^FIATA multimodal/, { pdf: fbl.pdf,
      fill: () => all(fbl.fill(), fields({ seal: f.seal, freight: /^(EXW|FCA|FAS|FOB)/.test(f.incoterm) ? "collect" : "prepaid", onBoard: D.etd })) });
    add(/^Bill of lading|^Sea waybill/, transport("Bill of lading", f.bl ?? `${f.key.toUpperCase()}-BL-${R.n}`));
    add(/^Air waybill/, transport("Air waybill", f.awb ?? `${f.key.toUpperCase()}-AWB-${R.n}`));
    add(/consignment note|CMR/, { pdf: (v) => transport("CMR international consignment note", f.cmr, { consignee: d.cmrConsignee && v === 1 ? d.cmrConsignee : imp.name }).pdf(),
      fill: (v) => all(fields({ number: f.cmr, date: D.etd, plate: f.truck, trailer: f.trailer, seal: f.seal, packages: totalPk, grossKg: totalKg }), consignee(d.cmrConsignee && v === 1 ? "__other" : imp.name)) });
    // the carrier's vehicle registration documents (тягач и полуприцеп), which the consignment note's plates are checked against
    add(/^Vehicle registration documents/, { pdf: () => C.certificate(null, { title: "Vehicle registration certificates (tractor unit and semi-trailer)", number: own("VEH"), date: day(-400), issuer: fw?.name ?? sup.name, lines: fw?.addr ?? sup.addr ?? [],
      text: `Tractor unit ${f.truck}${f.trailer ? `, semi-trailer ${f.trailer}` : ""}, held by ${fw?.name ?? sup.name} as owner. Driver ${f.driver ?? "as named on the consignment note"}.` }),
      fill: () => fields({ number: own("VEH"), date: day(-400), plate: f.truck, trailer: f.trailer, driver: f.driver, held: "own" }) });
    add(/^Delivery order/, { pdf: () => C.certificate(null, { title: "Delivery order", number: `${f.key.toUpperCase()}-DO-${R.n}`, date: day(0), issuer: R.agentName ?? "Shipping agent", lines: ["Russia"], text: `Deliver the goods to ${imp.name} or its broker ${C.BROKER.name}. Charges paid.` }),
      fill: () => fields({ number: `${f.key.toUpperCase()}-DO-${R.n}`, date: day(0), issuingBody: R.agentName }) });
    // (a preference claimed: the goods came straight from the country of origin, or through another under customs control)
    add(/^Documents of direct delivery/, { pdf: () => C.certificate(null, { title: "Route statement and through transport document", number: own("RTE"), date: D.etd, issuer: fw?.name ?? sup.name,
      text: `${f.goods}: carried from ${f.pol ?? sup.addr?.slice(-1)[0] ?? "the country of origin"} to Russia under one through transport document, without transshipment or storage on the way.` }),
      fill: () => fields({ number: own("RTE"), date: D.etd, issuingBody: fw?.name ?? sup.name }) });
    add(/^Freight invoice/, { pdf: () => C.certificate(null, { title: "Freight invoice", number: `${f.key.toUpperCase()}-FI-${R.n}`, date: D.etd, issuer: fw?.name ?? sup.name, text: `Ocean or air freight ${f.pol} to Russia, ${f.currency} ${Math.round(totalKg * 10)}.` }),
      fill: () => fields({ number: `${f.key.toUpperCase()}-FI-${R.n}`, issuingBody: fw?.name ?? sup.name, date: D.etd, currency: f.currency, total: Math.round(totalKg * 10) }) });
    add(/^Insurance certificate/, { pdf: () => C.certificate(null, { title: "Marine insurance certificate", number: f.certs?.ins ?? own("INS"), date: D.etd, issuer: "Mutual Marine Assurance", text: `Institute Cargo Clauses (A), 110% of CIF value.` }),
      fill: () => fields({ number: f.certs?.ins ?? own("INS"), issuingBody: "Mutual Marine Assurance", date: D.etd, currency: f.currency, total: Math.round(R.value * 1.1), premium: Math.round(R.value * 0.002) }) });
    add(/^Health certificate/, cert("Health certificate for export", f.certs?.health ?? own("HC"), `${sup.country} food safety authority`, { ref: f.certs?.healthRef ?? `${f.key}-hc-ref`,
      date: (v) => (d.hcLateDays && v === 1 ? day((f.etdDays ?? 0) + d.hcLateDays) : D.cert), batches: (v) => (d.hcBatches && v === 1 ? d.hcBatches : batches) }));
    add(/^Halal certificate/, cert("Halal certificate", f.certs?.halal ?? "HALAL", "Islamic certification centre"));
    add(/^Phytosanitary certificate/, cert("Phytosanitary certificate", f.certs?.phyto ?? own("PHYTO"), `${sup.country} plant protection organisation`));
    add(/^Veterinary certificate/, cert("Veterinary health certificate", f.certs?.vet ?? own("VET"), `${sup.country} veterinary authority`, { ref: `${f.certs?.vet ?? own("VET")}-V` }));
    add(/^Certificate of analysis/, cert("Certificate of analysis", f.certs?.coa ?? "COA", "Accredited laboratory (ISO/IEC 17025)", { batches: () => batches }));
    add(/^Caviar export approval|CITES/, cert("CITES export permit", f.certs?.cites ?? "CITES", `${sup.country} CITES management authority`));
    // goods entering the EAEU by land at another member state's border come on to Russia under customs transit: the transit
    // declaration registered there (ТК ЕАЭС ст. 143), nothing paid there, the payments secured and due in Russia
    // (the pack's files declared inland: the transit declaration registered at the post the goods entered Russia by, its
    // number in the form customs gives one, the office's code, the vehicle's or containers' seals; ТК ЕАЭС ст. 142-143)
    const ddmmyy = (x) => { const [y, m, dd] = x.split("-"); return `${dd}${m}${y.slice(2)}`; };
    const tdOn = day(Math.min(0, (f.etdDays ?? 0) + 2)), tdNo = f.transit ? `${f.transit.code}/${ddmmyy(tdOn)}/${String(R.n).padStart(7, "0").slice(-7)}` : undefined;
    if (f.transit) add(/^Transit declaration/, { pdf: () => C.certificate(null, { title: "Transit declaration", number: tdNo, date: tdOn, issuer: f.transit.at, lines: ["Russian Federation"],
      text: `Transit declaration: goods consigned to ${imp.name}, Russia, placed under customs transit at ${f.transit.at} (${f.transit.code}) for the customs office of destination ${f.to ?? f.post}; ${f.container ? `containers ${f.container}` : `vehicle ${f.truck}${f.trailer ? ` / ${f.trailer}` : ""}`}, seals ${f.seal}; customs payments secured, not collected.` }),
      fill: () => fields({ number: tdNo, date: tdOn, seal: f.seal, issuedIn: f.transit.country, issuingBody: f.transit.at, entryPost: f.transit.code }) });
    else add(/^Transit declaration/, cert("Transit declaration", f.certs?.fpe ?? `${f.key.toUpperCase()}-TD-${R.n}`, "State Revenue Committee of Kazakhstan, Khorgos customs post",
      { text: `Transit declaration: goods consigned to ${imp.name}, Russia, placed under customs transit at Khorgos for the customs office of destination in Russia; customs payments secured, not collected.` }));
    // goods of the Union (the pack's file 8): the declaration of the member state they were released in, and, once they are
    // in, the importer's application for the import and payment of indirect taxes and its statistical form (ПП РФ № 891)
    if (f.released) {
      const relOn = day(-60), relNo = `${f.released.code}/${ddmmyy(relOn)}/${String(R.n).padStart(7, "0").slice(-7)}`;
      add(/^Declaration of the country the goods were released in/, { pdf: () => C.certificate(null, { title: "Goods declaration (country of release)", number: relNo, date: relOn, issuer: `Customs of ${f.released.country}, post ${f.released.code}`, lines: sup.addr ?? [],
        text: `Declarant ${sup.name}. Customs procedure 40 (release for domestic consumption). Goods: ${f.lines.map((l) => l.desc).join("; ")}. Released.` }),
        fill: () => fields({ number: relNo, date: relOn, issuedIn: f.released.country, procedure: "40" }) });
    }
    add(/^Application for the import of goods/, { pdf: () => C.certificate(null, { title: "Application for the import of goods and payment of indirect taxes", number: own("TAX"), date: day(0), issuer: imp.name, lines: imp.addr ?? [],
      text: `The buyer ${imp.name} imported from ${sup.name} under contract ${f.key.toUpperCase()}-KT-${R.n} the goods described, ${f.currency} ${R.value}; VAT paid to the tax authority.` }),
      fill: () => fields({ number: own("TAX"), date: day(0) }) });
    add(/^Statistical form/, { pdf: () => C.certificate(null, { title: "Statistical form of the movement of goods", number: own("STAT"), date: day(0), issuer: imp.name, lines: imp.addr ?? [],
      text: `Movement of goods from ${sup.country} to Russia: ${f.lines.map((l) => `${l.hs} ${l.qty} ${l.unit}`).join("; ")}.` }),
      fill: () => fields({ number: own("STAT"), date: day(0) }) });
    add(/^Safety data sheet/, cert("Safety data sheet", f.certs?.sds ?? "SDS", sup.name));
    // a conformity document as the EAEU's unified register numbers it: a certificate «ЕАЭС RU С-…» a certification body
    // issues, or a declaration «ЕАЭС N RU Д-…» the applicant registered in the EAEU (here the importer) registers, on an
    // accredited laboratory's test report (Решение Коллегии ЕЭК от 20.03.2018 № 44); a planted lapse dates either
    const serial = f.certs?.conformity ?? String(R.n).padStart(5, "0").slice(-5);
    const confValid = (v) => (d.conformityValidDays && v === 1 ? day(d.conformityValidDays) : day(500));
    const models = f.lines.map((l) => l.model).filter(Boolean).join(", ");
    add(/^Certificate of conformity/, cert("Certificate of conformity (EAEU technical regulations)", `ЕАЭС RU С-${sup.country}.АБ12.В.${serial}/26`, "Accredited certification body", { valid: confValid, date: day(-400), models }));
    const declNo = `ЕАЭС N RU Д-${sup.country}.РА01.В.${serial}/26`, lab = "ООО «ТестЭксперт», испытательная лаборатория RA.RU.21АБ01", ter = `${f.key.toUpperCase()}-TR-${serial}`;
    add(/^Declaration of conformity/, {
      pdf: () => C.certificate(R.fx, { title: "Declaration of conformity (EAEU technical regulations)", number: declNo, date: day(-400), issuer: imp.name, lines: imp.addr ?? [],
        text: `The applicant ${imp.name}, registered in the EAEU, declares that the goods described conform to the EAEU technical regulations. Basis: test report ${ter} of ${day(-410)} by ${lab}.` }),
      fill: (v) => all(fields({ number: declNo, issuingBody: imp.name, date: day(-400), validUntil: confValid(v), basis: "lab", body: lab, ter, "ter-tested": day(-410) }), covers({ models })),
    });
    add(/^Temperature records/, cert("Reefer temperature records", f.certs?.temp ?? "TEMP", fw?.name ?? "Shipping line"));
    add(/^Master's report/, cert("Master's report on live animals", f.certs?.master ?? "MASTER", `Master, ${f.vessel ?? "vessel"}`));
    // the registration certificate (РУ) of the medicine or device, in the State Register (ГРЛС): its holder's, a copy the
    // importer, or the broker running the file for it, gives (Федеральный закон № 61-ФЗ ст. 13, 47)
    add(/^Registration certificate \(medicine/, cert("Registration certificate (medicinal product)", f.certs?.regcert ?? `ЛП-№(${String(R.n).padStart(6, "0")})-(РГ-RU)`, f.certs?.regcertBy ?? "Ministry of Health of the Russian Federation", { lines: ["Russian Federation"], valid: day(1800) }));
    add(/^Import permit \(Rosselkhoznadzor\)/, cert("Import permit", f.certs?.permit ?? "Rosselkhoznadzor", "Federal Service for Veterinary and Phytosanitary Surveillance", { lines: ["Russian Federation"] }));
    add(/^Bank transfer confirmation/, { pdf: () => C.certificate(null, { title: "MT103 single customer credit transfer", number: `${f.key.toUpperCase()}-MT103-${R.n}`, date: day(-1), issuer: C.BANKS.gorizont.name, text: `Ordering customer ${imp.name}; beneficiary ${sup.name}, ${sup.bank?.account}; ${f.currency} ${R.value}.` }),
      // (paid into the account the proforma gives, as the MT103 above says: the suite's stand-in account was a planted mismatch)
      fill: () => fields({ number: `${f.key.toUpperCase()}-MT103-${R.n}`, date: day(-1), currency: f.currency, total: R.value, issuingBody: C.BANKS.gorizont.name, payBank: sup.bank?.name, payBic: sup.bank?.bic, payAccount: sup.bank?.account }) });
    add(/^Bill of exchange/, { pdf: () => C.certificate(null, { title: "Bill of exchange", number: `${f.key.toUpperCase()}-BOE-${R.n}`, date: D.inv, issuer: sup.name, text: `At ${f.collection?.tenorDays ?? 0} days after sight pay to the order of ${sup.bank?.name} ${f.currency} ${R.value}, drawn on ${imp.name}.` }),
      fill: () => fields({ number: `${f.key.toUpperCase()}-BOE-${R.n}`, date: D.inv, currency: f.currency, total: R.value }) });
    add(/request|advice|Bank's/i, { pdf: () => C.certificate(null, { title: "Advice of documents for collection", number: `${f.key.toUpperCase()}-ADV-${R.n}`, date: day(0), issuer: f.collection?.bank.name ?? f.lc?.bank.name ?? "Bank", text: `Documents received for collection from ${sup.name}, drawn on ${imp.name}: ${f.currency} ${R.value}, ${f.collection?.da ? "against your acceptance of the draft" : "against payment"}.` }),
      fill: () => fields({ number: `${f.key.toUpperCase()}-ADV-${R.n}`, date: day(0), currency: f.currency, total: R.value }) });
    return {
      /** the spec for a document the screen names, at its version */
      of: (label) => S.find((x) => T(x.re).test(label)),
    };
  }

  // ------------------------------------------------------------------ reading a screen

  /** the next-step card of a workspace: its tone, title, body and the actions it offers */
  async function stepOf(p) {
    const card = p.getByRole("region", { name: T("Next step", { exact: true }) }).first();
    if (!(await card.waitFor({ timeout: 8000 }).then(() => true).catch(() => false))) return null;
    const cls = (await card.getAttribute("class")) ?? "";
    const tone = /border-sea-300/.test(cls) ? "do" : /border-bad/.test(cls) ? "fix" : /border-ok/.test(cls) ? "done" : "wait";
    const title = (await card.locator("h2").first().innerText().catch(() => "")).trim();
    const body = (await card.locator("p").first().innerText().catch(() => "")).trim();
    const actions = (await card.locator("a, button").allInnerTexts()).map((x) => x.trim()).filter(Boolean);
    return { tone, title, body, actions, card };
  }

  // ------------------------------------------------------------------ acting

  /** sign whatever drawer opened: a seat signs with its password, a link with the signer's name (and the e-mailed code) */
  async function signIfAsked(p, who) {
    const sd = p.getByLabel(T("Review and sign"));
    if (!(await sd.waitFor({ timeout: 8000 }).then(() => true).catch(() => false))) return false;
    await signHere(p, (await sd.locator("#sign-name").count()) ? who.signer : PW);
    return true;
  }

  /** the upload dialog that opened: the document it asks for, printed, attached, stated, signed */
  async function upload(R, who, label) {
    const dlg = p0(who).getByRole("dialog").last();
    const p = p0(who);
    // (the dialog's heading is its act and the document: "Загрузить · Коммерческий инвойс")
    const head = (await dlg.locator("h2").first().innerText().catch(() => label ?? "")).replace(/^[^·\n]{1,40}\s·\s/, "").trim();
    const name = label ?? head;
    const spec = R.docs.of(name) ?? R.docs.of(head);
    if (!spec) { R.gap(`${who.name}: asked for "${name}", no printed document for it in the matrix`); await p.keyboard.press("Escape").catch(() => {}); return false; }
    // what the file holds for it now, to see the new one land
    const itemOf = (st) => F.fileOf(st, R.id)?.checklist.find((i) => [i.label.en, i.label.ru].some((x) => x === name || x === head));
    const before = itemOf(await k.state(R.watch.page)), was = before?.doc;
    const v = (R.versions[name] = (R.versions[name] ?? 0) + 1);
    const file = await k.pdf(`${R.f.key}-${name.replace(/[^\p{L}\p{N}]+/gu, "-").toLowerCase()}-v${v}.pdf`, spec.pdf(v));
    await dlg.locator("input[type=file]").first().setInputFiles(file);
    await p.locator("#e-number").waitFor({ timeout: 20000 }).catch(() => {});
    await p.waitForTimeout(600);
    // (each spec states its document at a version: a corrected one may say something else)
    await spec.fill(v)(p);
    await k.bankIfAsked(p);
    const go2 = dlg.getByRole("button", { name: T(/Sign and (send into the file|add|replace|send)|^Send$|^Submit$|^Review and sign$/) }).last();
    if (!(await go2.count()) || await go2.isDisabled()) {
      R.gap(`${who.name}: the ${name} can't be signed as typed: ${(await dlg.innerText().catch(() => "")).split("\n").filter(Boolean).slice(-6).join(" / ")}`);
      await p.keyboard.press("Escape").catch(() => {});
      return false;
    }
    await go2.click(); await p.waitForTimeout(400);
    // Sila warns before something out of its time or order: the party heeds it, as a careful user would
    const warn = p.getByRole("alertdialog");
    if (await warn.count()) {
      R.log(who, `is warned before sending the ${name}, and stops: ${(await warn.innerText()).split("\n").filter(Boolean).slice(0, 4).join(" / ")}`);
      await warn.getByRole("button").first().click().catch(() => {}); await p.keyboard.press("Escape").catch(() => {});
      R.versions[name]--;
      return "later";
    }
    await signIfAsked(p, who);
    // (a document that isn't on the checklist, a bank's own request, isn't tracked this way)
    const landed = before ? await until(R.watch.page, (st) => { const it = itemOf(st); return !!it?.doc && it.doc !== was; }, 12000) : undefined;
    if (before && !(itemOf(landed)?.doc && itemOf(landed).doc !== was)) {
      const left = await p.getByRole("dialog").last().innerText().catch(() => "");
      R.gap(`${who.name}: sent the ${name}, but it didn't reach the file${left ? `: the form still shows ${left.split("\n").filter(Boolean).slice(-6).join(" / ")}` : ""}`);
      R.versions[name]--; await p.keyboard.press("Escape").catch(() => {});
      return false;
    }
    R.log(who, `sends the ${name}${v > 1 ? ` (version ${v})` : ""}`);
    return true;
  }
  const p0 = (who) => who.page;

  /** the eBL is with it: it passes it on as its card leads (hand over, endorse, transfer; never a return), under its
   *  reference where it keeps one, signed (components/sila/title-pass.tsx) */
  async function passOn(R, who, p) {
    const scope = (await p.locator("#ebl").count()) ? p.locator("#ebl") : p;
    const go2 = scope.getByRole("button", { name: T(/^(Hand over|Endorse|Transfer)/) });
    if (!(await go2.count()) || !(await go2.first().isEnabled())) return false;
    const l = (await go2.first().innerText()).trim();
    await go2.first().click(); await p.waitForTimeout(600);
    if (await p.locator("#tp-ref").count() && who.key === "bank") await p.fill("#tp-ref", `${R.f.key.toUpperCase()}-REL-${R.n}`);
    if (await p.locator("#tp-mat").count()) await p.fill("#tp-mat", day(90));
    { const terms = p.getByText(T("We accept Sila's eBL terms"), { exact: false }); if (await terms.count()) await terms.first().click(); }
    const sign = p.getByRole("button", { name: T(/^Sign$/) });
    if (await sign.count() && await sign.first().isEnabled()) { await sign.first().click(); await p.waitForTimeout(400); }
    await signIfAsked(p, who); await p.waitForTimeout(800);
    R.log(who, `passes the eBL on: ${l}, signed`); return true;
  }

  /** the bank records its act on the documents presented (honoured, paid, accepted, released), under its reference,
   *  signed: on its link and in its account the same form */
  async function bankRecord(R, who, p) {
    const rec = p.getByRole("button", { name: T(/^Review and sign$/) });
    // (in its account the decision opens from the set's card first)
    const open = p.getByRole("button", { name: T(/^Record your decision$/) });
    if (!(await rec.count()) && await open.count()) { await open.first().click(); await p.waitForTimeout(600); }
    if (!(await rec.count())) return false;
    const ref = p.locator('input[id^="ref-"]');
    if (await ref.count() && !(await ref.first().inputValue())) await ref.first().fill(`${R.f.key.toUpperCase()}-ACC-${R.n}`);
    // (more than one act to record is the bank's own decision, nothing chosen for it: the run's bank takes the first,
    // the documents honoured, paid, accepted or released)
    const acts = p.locator('input[type=radio][name^="act-"]');
    if (await acts.count() && !(await p.locator('input[type=radio][name^="act-"]:checked').count())) await acts.first().check();
    const mat = p.locator('input[id^="mat-"]');
    if (await mat.count()) await mat.first().fill(day(90));
    if (!(await rec.first().isEnabled())) return false;
    const what = await p.locator('input[type=radio][name^="act-"]:checked').evaluate((e) => e.parentElement?.textContent ?? "").catch(() => "");
    await rec.first().click(); await p.waitForTimeout(400); await signIfAsked(p, who);
    R.log(who, `records ${what ? `"${what.trim()}"` : "its act"}, signed`);
    return true;
  }

  /** a workspace's turn: the next-step card's action, whatever opens from it, done */
  async function workspace(R, who) {
    const p = who.page;
    await go(p, who.url(R), 2200);
    // the supplier reads the order first, where its step would be, and accepts it
    const accept = p.locator("#order").getByRole("button", { name: T(/^Accept the order$/) });
    if (await accept.count()) { await accept.click(); await p.waitForTimeout(900); await signIfAsked(p, who); R.log(who, "reads the order and accepts it"); return true; }
    const step = await stepOf(p);
    if (!step) return false;
    R.view(who, `${step.tone} | ${step.title} | ${step.body}`);
    if (step.tone !== "do" && step.tone !== "fix") return false;
    // the supplier declined the order: the importer's side names another supplier
    if (R.declined && !R.renamed && T(/declined the order$/).test(step.title)) return await anotherSupplier(R, who, step);
    // the action that moves the file (the primary is the last button; a message or a reminder only waits on someone)
    const btns = step.card.locator("a, button").filter({ hasNotText: T(/^(Message|Remind|Send a message|Share the link|Copy)/) });
    const n = await btns.count();
    // (a step taken outside Sila, at a counter: nothing to press here, and the file waits on what comes of it)
    if (!n && (await step.card.getAttribute("data-offline")) !== null) { R.log(who, `acts outside Sila: ${step.title}`); return false; }
    if (!n) { R.gap(`${who.name} is told "${step.title}" with nothing to do it with`); return false; }
    const primary = btns.nth(n - 1);
    const label = (await primary.innerText()).trim();
    const href = await primary.getAttribute("href").catch(() => null);
    const before = p.url();
    await primary.click(); await p.waitForTimeout(900);
    // a page it leads to
    if (p.url() !== before && !p.url().startsWith(before.split("#")[0] + "#")) return await page(R, who, step, label);
    // a place further down the page it leads to: what is done there (the transport document's row: who sends it)
    if (href?.startsWith("#")) {
      if (who.key === "supplier" && !R.carrierNamed && await p.getByRole("button", { name: T(/^(Your forwarder|The shipping line)$/) }).count()) return await nameCarrier(R, who);
      // the shipper checks the eBL's draft in its account, as on its link: approves it, signed
      if (href === "#draft") {
        const ok2 = p.locator("#draft").getByRole("button", { name: T(/^Approve the draft$/) });
        if (await ok2.count()) { await ok2.first().click(); await p.waitForTimeout(500); await signIfAsked(p, who); R.log(who, "approves the eBL's draft"); return true; }
      }
      if (href === "#collection" && await giveInstruction(R, who)) return true;
      // the eBL is with it: it hands it over to whom the card names (the bank under the credit, the line at surrender), signed
      if (href === "#ebl") {
        if (await passOn(R, who, p)) return true;
      }
      if (href !== "#questions") { R.gap(`${who.name}: "${label}" leads to ${href} on the page, where the matrix doesn't know what to do`); return false; }
    }
    // a question customs asked: the importer answers it on the file, in words
    if (/#questions$/.test(p.url()) && await p.locator("#questions input, #questions textarea").count()) {
      await p.locator("#questions input, #questions textarea").first().fill(R.answer);
      await p.locator("#questions").getByRole("button", { name: T("Send", { exact: true }), exact: true }).first().click(); await p.waitForTimeout(1200);
      R.log(who, "answers the question on the file, in words"); return true;
    }
    // a dialog it opens
    const dlg = p.getByRole("dialog").last();
    if (await dlg.count()) {
      if (await dlg.locator("input[type=file]").count()) return (await upload(R, who, undefined)) === true;
      const dt = await dlg.innerText().catch(() => "");
      if (T(/^Send documents/).test(dt)) {
        const send = dlg.getByRole("button", { name: T(/^Send$/) });
        if (await send.isEnabled()) { await send.click(); await p.waitForTimeout(1200); await signIfAsked(p, who); R.log(who, `sends the documents that came in on (${label})`); return true; }
        await dlg.getByRole("button", { name: T(/^Cancel$/) }).click().catch(() => {}); return false;
      }
      if (await dlg.locator("#nb-email, #nb-which").count()) return await nameBank(R, who, dlg);
      // a bank not on Sila released the documents in its own system: the importer records it, under the bank's reference
      if (await dlg.locator("#br-ref").count()) {
        await dlg.locator("#br-ref").fill(`${R.f.key.toUpperCase()}-REL-${R.n}`);
        if (await dlg.locator("#br-on").count()) await dlg.locator("#br-on").fill(day(0));
        await dlg.getByRole("button", { name: T(/^Review and sign$/) }).click(); await p.waitForTimeout(400);
        await signIfAsked(p, who);
        R.log(who, "records the bank's release of the documents, under its reference");
        return true;
      }
      // the originals came by courier: the importer records them received
      const got = dlg.getByRole("button", { name: T(/^Record (them|it) received$/) });
      if (await got.count()) {
        await got.first().click(); await p.waitForTimeout(800); await signIfAsked(p, who);
        R.log(who, "records the originals received by courier");
        return true;
      }
      // customs released the goods in its own system: the importer's side marks it, with customs' reference
      const relBtn = dlg.getByRole("button", { name: T(/^Mark as released$/) });
      if (await relBtn.count()) {
        R.view(who, `release dialog: ${dt.split("\n").filter(Boolean).join(" / ").slice(0, 500)}`);
        if (await dlg.locator("#rel-ref").count()) await dlg.locator("#rel-ref").fill(`REL-${R.declNo ?? R.id}`);
        await relBtn.first().click(); await p.waitForTimeout(1200); await signIfAsked(p, who);
        R.log(who, "marks the goods released by customs, under customs' reference");
        return true;
      }
      // the act itself, to sign (the eBL surrendered to the carrier's side for the delivery order): it reads it and signs
      if (await signIfAsked(p, who)) { R.log(who, `signs: ${step.title}`); return true; }
      R.gap(`${who.name}: "${step.title}" opens a dialog the matrix doesn't know: ${dt.split("\n").slice(0, 6).join(" / ")}`);
      await p.keyboard.press("Escape").catch(() => {});
      return false;
    }
    if (await signIfAsked(p, who)) { R.log(who, `${label} (signed)`); return true; }
    R.log(who, label);
    return true;
  }

  /** the supplier names who sends the transport document, on its row: its forwarder, or the line (an eBL the line issues) */
  async function nameCarrier(R, who) {
    const p = who.page, f = R.f;
    if (f.forwarder) {
      await p.getByRole("button", { name: T("Your forwarder") }).first().click();
      await p.getByLabel(T("Forwarder's company name")).fill(f.forwarder.name); await p.getByLabel(T("Its e-mail")).fill(f.forwarder.email);
      // (its country stated with it, none assumed: new-company.tsx, M140)
      await p.selectOption("#who-forwarder-country", f.forwarder.country ?? sup.country);
    } else {
      await p.getByRole("button", { name: T("The shipping line") }).first().click();
      const line = p.getByLabel(T("Shipping line"));
      // (the line on Sila by that name; a hosted run names its own line instead, C.LINE.pick)
      const known = (await line.locator("option").allInnerTexts()).find((t) => (C.LINE.pick ?? /Arabian Sea/).test(t));
      if (known) await line.selectOption({ label: known });
      else { await line.selectOption("__new"); await p.getByLabel(T("Line's name")).fill(C.LINE.name); await p.getByLabel(T("Its e-mail")).fill(C.LINE.email); await p.selectOption("#who-line-country", C.LINE.country); }
    }
    await p.getByRole("button", { name: T(/^Ask (the shipping line|your forwarder|the owners or their agent) to (issue it in Sila|send it)$/) }).click(); await p.waitForTimeout(1500);
    await signIfAsked(p, who);
    R.carrierNamed = true;
    R.log(who, `names ${f.forwarder ? `its forwarder, ${f.forwarder.name},` : "the shipping line"} for the transport document`);
    return true;
  }

  /** the importer names its bank (and, under a credit, asks it for the credit in the same act) */
  async function nameBank(R, who, dlg) {
    const p = who.page, bank = R.f.lc?.bank ?? R.f.collection?.bank;
    if (await dlg.locator("#nb-which").count()) await dlg.locator("#nb-which").selectOption("__new").catch(() => {});
    if (await dlg.locator("#nb-name option").filter({ hasText: T(new RegExp(`^${esc(bank.name)}$`))}).count()) await dlg.locator("#nb-name").selectOption({ label: bank.name });
    else await dlg.locator("#nb-name").selectOption({ index: 1 });
    await dlg.locator("#nb-email").fill(bank.email);
    await dlg.getByRole("button", { name: T(/^Name (it and ask for the credit|the bank)$/) }).click(); await p.waitForTimeout(1500);
    await signIfAsked(p, who);
    // its link, which the importer sends it (Sila doesn't e-mail a bank that isn't on Sila)
    let url = await k.bankLink(p, R.id, bank.email);
    // a bank at an address Sila mails gets its link by e-mail, not through the importer: read it there where the run can
    if (!url && typeof k.mail === "function") url = (await k.mail(bank.email, new RegExp(R.id)).catch(() => null))?.links?.find((u) => /[?&]t=/.test(u));
    if (url) { R.bankLink = new URL(k.local(url)).searchParams.get("t"); R.parties.bank = R.parties.bank ?? R.linkParty("bank", bank.name, bank.officer, bank.email); R.parties.bank.token = R.bankLink; R.parties.bank.page ??= await k.page(bank.email); }
    R.log(who, `names ${bank.name} for the ${R.f.lc ? "letter of credit" : "collection"}${url ? ", and sends the bank its link" : ", but has no link to send the bank"}`);
    return true;
  }

  /** where a next step leads: the declaration, the requests, the eBL editor */
  async function page(R, who, step, label) {
    const p = who.page, url = p.url();
    if (/\/broker\/declaration\//.test(url)) return await declaration(R, who);
    if (/\/broker\/requests\//.test(url)) { await F.brokerAccepts(p, R.id); R.log(who, "accepts the shipment"); return true; }
    // (the eBL's editor, on the link or in the account it registered: the same screen, components/sila/bl-screen)
    if (/\/(request|trade)\/bl\//.test(url)) return await issueBill(R, who);
    // the bank's request for payment: the importer pays through its bank, outside Sila, and marks it paid here
    if (/\/bank-set\//.test(url)) {
      // the bank, in its account: its decision on the documents presented, recorded and signed
      if (who.key === "bank" && await bankRecord(R, who, p)) return true;
      // its request to the importer, as its own system issues it, presents the documents (the same as on its link)
      const req = p.getByRole("button", { name: T(/^Upload the request$/) });
      if (who.key === "bank" && await req.count()) {
        await req.first().click(); await p.waitForTimeout(500);
        if (await upload(R, who, "Bank's request to the importer") === true) return true;
      }
      const mark = p.getByRole("button", { name: T(/^Mark it (paid|accepted|settled)$/) });
      if (await mark.count()) {
        const l = (await mark.first().innerText()).trim();
        await mark.first().click(); await p.waitForTimeout(300);
        await p.getByRole("button", { name: T(/^Confirm$/) }).first().click(); await p.waitForTimeout(1200); await signIfAsked(p, who);
        R.log(who, `pays the bank's request through its bank, and marks it ${l.replace(/^Mark it /, "")}`);
        return true;
      }
      // the seller's lead to send the set's originals opens the set itself: the same form as on the file
      const sendOrig = p.getByRole("button", { name: T(/^Record sending them$/) });
      if (await sendOrig.count() && await p.locator('input[id^="oc-"]').count()) {
        await p.locator('input[id^="oc-"]').first().fill("DHL Express"); await p.locator('input[id^="ot-"]').first().fill(`${R.n}4471`);
        await sendOrig.first().click(); await p.waitForTimeout(1000); await signIfAsked(p, who);
        R.log(who, "sends the originals to the bank by courier, and records it");
        return true;
      }
    }
    // the carrier's side, asked to accept the eBL surrendered for the delivery order: it accepts, signed
    { const acc = p.getByRole("button", { name: T(/^Accept the surrender$/) });
      if (await acc.count() && await acc.first().isEnabled()) { await acc.first().click(); await p.waitForTimeout(600); await signIfAsked(p, who); R.log(who, "accepts the eBL's surrender for the delivery order, signed"); return true; } }
    if (/\/broker\/questions\//.test(url)) {
      const box = p.getByPlaceholder(T(/Answer in words/)).first();
      if (await box.count()) { await box.fill(R.answer); await p.getByRole("button", { name: T("Answer") }).first().click(); await p.waitForTimeout(1200); R.log(who, "answers the government's question, in words"); return true; }
    }
    R.gap(`${who.name}: "${step.title}" leads to ${url.replace(k.B, "")}, a page the matrix doesn't act on (${label})`);
    return false;
  }

  /** the declaration: the clerk prepares it, the authorised signatory approves it, signed */
  async function declaration(R, who) {
    const clerk = R.parties.clerk.page, brk = R.parties.broker.page;
    await go(clerk, `/broker/declaration/?id=${R.id}`, 1800);
    const prep = clerk.getByRole("button", { name: T(/Prepare the declaration|Send to an authorised signatory to sign/) });
    if (await prep.count() && await prep.isEnabled()) { await prep.click(); await clerk.waitForTimeout(1500); await signIfAsked(clerk, R.parties.clerk); R.log(R.parties.clerk, "prepares the declaration"); }
    await go(brk, `/broker/declaration/?id=${R.id}`, 1800);
    R.view(R.parties.broker, `declaration: ${(await main(brk)).split("\n").filter(Boolean).slice(0, 25).join(" / ")}`);
    const approve = brk.getByRole("button", { name: T(/Approve and sign/) });
    if (!(await approve.count()) || await approve.isDisabled()) { R.log(R.parties.broker, "can't approve yet"); return false; }
    await approve.click(); await signHere(brk, PW, /Approve declaration/);
    const st = await until(brk, (s2) => F.fileOf(s2, R.id)?.declaration.state === "approved");
    R.log(R.parties.broker, `approves the declaration, signed (${F.fileOf(st, R.id)?.declaration.state})`);
    return true;
  }

  /** a collection: the seller's collection instruction (URC 522 Art. 4), on its link or in its account: where the proceeds
   * are paid and the bank it banks with, signed */
  async function giveInstruction(R, who) {
    const p = who.page;
    const terms = p.locator("#ct-account"), give = p.getByRole("button", { name: /^(Give the instruction|Draw up the instruction|Дать поручение|Оформить поручение)$/ });
    if (await terms.count() && await terms.isEditable() && await give.count()) {
      // (a seller with accounts Sila verified names one of them, already chosen: only an unverified one is typed)
      if ((await terms.evaluate((e) => e.tagName)) !== "SELECT") await terms.fill(R.f.supplier.account ?? "SA03 8000 0000 6080 1016 7519");
      if (await p.locator("#ct-bank").count()) await p.fill("#ct-bank", R.f.supplier.bank?.name ?? `${R.f.supplier.name} bank`);
      // (documents against acceptance: the bill of exchange's tenor, in days)
      if (await p.locator("#ct-days").count()) await p.fill("#ct-days", String(R.f.tenorDays ?? 60));
      await give.click(); await p.waitForTimeout(400);
      await signIfAsked(p, who);
      R.log(who, "gives its collection instruction, signed");
      return true;
    }
    return false;
  }

  /** the forwarder or line issues the eBL in Sila: drafted, the shipper approves (its turn), issued to order */
  async function issueBill(R, who) {
    const p = who.page, f = R.f;
    // (issued: the bill is its holder's now, nothing left for the carrier here)
    if (await p.getByText(/^(Выдан|Issued) \d/).count()) return false;
    const fill = p.getByRole("button", { name: T(/Fill in the form/) });
    if (await fill.count()) { await fill.click(); await p.waitForTimeout(500); }
    const shared = p.locator("label").filter({ hasText: T("Part of a shared container") }).locator("input[type=checkbox]");
    if (await shared.count() && await shared.isChecked()) await shared.uncheck();
    if (!(await p.locator("#bl-c0").count())) await p.getByRole("button", { name: T("Add a container") }).click().catch(() => {});
    const ids = await p.locator("main input, main select, main textarea").evaluateAll((xs) => xs.map((x) => x.id).filter(Boolean));
    const pk = f.lines.reduce((a, l) => a + l.packages, 0), kg = f.lines.reduce((a, l) => a + l.gross, 0);
    for (const [sel, v] of [["#bl-number", f.bl ?? `${f.key.toUpperCase()}EBL${R.n}`], ["#bl-booking", f.booking ?? `BK-${R.n}`], ["#bl-vessel", f.vessel], ["#bl-voyage", f.voyage], ["#bl-p0", String(pk)], ["#bl-w0", String(kg)], ["#bl-m0", "58"], ["#bl-c0", f.container], ["#bl-s0", f.seal], ["#bl-marks", `${(f.importer.name.match(/«([^»]+)»/)?.[1] ?? f.importer.name).split(" ")[0].toUpperCase()} / RUSSIA`]])
      // (an approved draft's fields are its own: only what is still open to fill)
      // (what the form filled from the file's documents stands: one cargo row per line, never the totals over the first)
      if (v && ids.includes(sel.slice(1)) && await p.locator(sel).isEditable().catch(() => false) && !(/^#bl-[pw]\d/.test(sel) && (await p.locator(sel).inputValue()).trim())) await p.fill(sel, v);
    if (await p.locator("#bl-pol").isEditable().catch(() => false)) await k.blPort(p, f.pol).catch(() => {});
    const toShipper = p.getByRole("button", { name: T(/^Send to /) });
    if (await toShipper.count() && await toShipper.isEnabled()) { await toShipper.click(); await p.waitForTimeout(1500); R.log(who, "drafts the eBL and sends it to the shipper to check"); return true; }
    // approved: issue it to order, naming the agent at the port
    const order = p.locator("label").filter({ hasText: T(/eBL to order/) });
    if (await order.count()) await order.first().click();
    if (await p.locator("#bl-agent").count() && R.agentOrg) await p.selectOption("#bl-agent", R.agentOrg).catch(() => {});
    const issue = p.getByRole("button", { name: T(/Sign and issue/) });
    if (await issue.count() && await issue.isEnabled()) { await issue.click(); await p.waitForTimeout(400); await signIfAsked(p, who); R.log(who, "issues the eBL to order, signed"); return true; }
    R.gap(`${who.name}: the eBL editor has nothing to send or issue: ${(await main(p)).split("\n").filter(Boolean).slice(-8).join(" / ")}`);
    return false;
  }

  /** a party on its link (no account): the order to accept, the documents asked of it, the draft to check, the surrender to accept */
  async function link(R, who) {
    const p = who.page;
    if (!who.token) return false;
    p.link = who.token;
    // (a file whose supplier declines: it does so the first time it reads the order; else it goes on as any supplier)
    if (who.key === "supplier" && R.f.declines && !R.declineTried) { R.declineTried = true; if (await declineOrder(R, who)) return true; }
    await go(p, `/request/?t=${who.token}`, 2000);
    // a company with an account opens the file there: it signs in from its link (a supplier who registered for the eBL)
    const signIn = p.getByRole("link", { name: T("Sign in") });
    if (T(/Open it in your Sila account/).test(await main(p).catch(() => "")) && await signIn.count()) {
      await signIn.first().click(); await k.keycloak(p, who.email, PW).catch(() => {});
      await p.waitForURL(/\/trade\/shipment\//, { timeout: 20000 }).catch(() => {}); await p.waitForTimeout(1500);
    }
    // a company with an account works there: the next-step card leads
    if (/\/trade\/shipment\//.test(p.url())) return await workspace(R, { ...who, url: () => `/trade/shipment/?id=${R.id}` });
    const text = await main(p).catch(() => "");
    R.view(who, text.split("\n").filter(Boolean).slice(0, 14).join(" / "));
    let acted = false;
    const accept = p.getByRole("button", { name: T(/^Accept the order$/) });
    if (await accept.count()) { await accept.click(); await p.waitForTimeout(500); await signIfAsked(p, who); R.log(who, "accepts the order"); acted = true; }
    // the eBL passes through it: it registers for it from its link first
    if (T(/Register for the electronic bill of lading/).test(text) && !who.claimed) { await claimFor(R, who); return true; }
    // a bank the eBL passes through has its account opened by Sila's team (party-cards.ts eblAccountCard): the admin adds
    // its officer, who accepts the invitation and works in the account from then on
    if (T(/An account for the electronic bill of lading/).test(text) && !who.opened) {
      who.opened = true;
      const { addPerson, accept } = onboard(k);
      await addPerson(who.name, { name: who.signer, email: who.email, title: "Documentary operations" });
      const q = await accept(who.email, /\/trade\//);
      if (q) { who.page = q; R.log(who, "has its account opened by Sila's team for the eBL, and its officer signs in"); }
      return true;
    }
    // paid in advance: the seller confirms the money arrived (the day it did), then is asked for its shipping documents
    const paid = p.getByRole("button", { name: T(/^Confirm the payment arrived$/) });
    if (await paid.count()) {
      await paid.click(); await p.waitForTimeout(300);
      await p.locator("#payment").getByRole("button", { name: T(/^Confirm$/) }).click(); await p.waitForTimeout(1200);
      R.log(who, "confirms the importer's payment arrived");
      return true;
    }
    // a collection: the seller's documents go to the bank with its collection instruction (URC 522 Art. 4), given on
    // its link and signed: where the proceeds are paid, and the bank it banks with
    // (once given, the block stays open to change it, "Save the instruction": the seller has nothing more to do there)
    if (await giveInstruction(R, who)) return true;
    // the originals go to the bank by courier: the seller records the courier and its tracking number
    const sendOrig = p.getByRole("button", { name: T(/^Record sending them$/) });
    if (await sendOrig.count() && await p.locator('input[id^="oc-"]').count()) {
      await p.locator('input[id^="oc-"]').first().fill("DHL Express"); await p.locator('input[id^="ot-"]').first().fill(`${R.n}4471`);
      await sendOrig.first().click(); await p.waitForTimeout(1000); await signIfAsked(p, who);
      R.log(who, "sends the originals to the bank by courier, and records it");
      return true;
    }
    // paid in advance or on open account: the originals go straight to the buyer, by courier or with the truck
    // (the button waits for the courier's name: filled first)
    const orig = p.locator("#originals").getByRole("button", { name: T(/^Record sending (them|it)$/) });
    if (await orig.count()) {
      if (await p.locator("#orig-courier").count()) await p.fill("#orig-courier", "DHL Express");
      if (await p.locator("#orig-ref").count()) await p.fill("#orig-ref", `${R.n}4472`);
    }
    if (await orig.count() && await orig.first().isEnabled().catch(() => false)) {
      await orig.first().click(); await p.waitForTimeout(1000); await signIfAsked(p, who);
      R.log(who, "sends the originals to the buyer, and records it");
      return true;
    }
    for (const name of [/^Approve the draft$/, /^Accept the surrender$/, /^(Present them|Send them as they are|Send them for collection)/]) {
      const b = p.getByRole("button", { name: T(name) });
      if (await b.count() && await b.first().isEnabled()) { const l = (await b.first().innerText()).trim(); await b.first().click(); await p.waitForTimeout(500); await signIfAsked(p, who); R.log(who, l); return true; }
    }
    const issue = p.getByRole("link", { name: T(/^(Issue the eBL in Sila|Issue it|Continue|Make the change|Issue the bill of lading)$/) });
    if (await issue.count()) { await issue.first().click(); await p.waitForURL(/request\/bl/).catch(() => {}); await p.waitForTimeout(1200); return await issueBill(R, who); }
    // the transport document's row asks the supplier who sends it: its forwarder, or the line (an eBL the line issues)
    if (who.key === "supplier" && !R.carrierNamed && await p.getByRole("button", { name: T(/^(Your forwarder|The shipping line)$/) }).count()) return await nameCarrier(R, who);
    // what is asked of it, one at a time (the page changes once each is in)
    for (let i = 0; i < 12; i++) {
      const row = p.locator("li").filter({ has: p.getByRole("button", { name: T(/^(Upload|Fix|Send a correction)$/) }) }).first();
      if (!(await row.count())) break;
      const label = (await row.innerText()).split("\n")[0].trim();
      if (R.skip.has(`${who.key}:${label}:${R.versions[label] ?? 0}`)) break;
      // (a document Sila keeps sending back, the same copy each time: what it says is a gap, not one to send again)
      if ((R.versions[label] ?? 0) >= 4) { R.gap(`Sila keeps sending back the ${label.toLowerCase()} from ${who.name}: ${(await row.innerText()).split("\n").slice(1, 3).join(" ")}`); R.skip.add(`${who.key}:${label}:${R.versions[label]}`); break; }
      await row.getByRole("button", { name: T(/^(Upload|Fix|Send a correction)$/) }).first().click(); await p.waitForTimeout(500);
      const sent = await upload(R, who, label);
      if (sent === "later") break;
      if (!sent) { R.skip.add(`${who.key}:${label}:${R.versions[label] ?? 0}`); break; }
      acted = true;
      await go(p, `/request/?t=${who.token}`, 1800);
    }
    return acted;
  }

  /**
   * A party that never came to Sila (a line that issued its bill in its own system): the importer adds its document as it
   * received it outside Sila, from its file's documents, once for each (on an eBL file the file then runs on paper).
   */
  async function addOutside(R) {
    const who = R.parties.importer ?? R.parties.broker, p = who.page;
    await go(p, `${who.url()}#documents`, 2200);
    const btn = /^Upload as received outside Sila$/;
    for (const row of await p.locator("li").filter({ has: p.getByRole("button", { name: T(btn)}) }).all()) {
      const label = (await row.innerText()).split("\n")[0].trim();
      if (R.skip.has(`outside:${label}`)) continue;
      R.skip.add(`outside:${label}`);
      await row.getByRole("button", { name: T(btn)}).first().click(); await p.waitForTimeout(600);
      const sent = await upload(R, who, label);
      if (sent === true) { R.log(who, `adds the ${label.toLowerCase()} as received outside Sila`); return true; }
      await p.keyboard.press("Escape").catch(() => {});
    }
    return false;
  }

  /** an account made this run's own: its last six digits the run's number, an IBAN's check digits worked out again (ISO 13616) */
  function runAccount(given, n) {
    const s0 = String(given).replace(/\s+/g, "").toUpperCase(), tail = String(n).padStart(6, "0").slice(-6);
    if (!/^[A-Z]{2}\d{2}/.test(s0)) return s0.slice(0, -6) + tail;
    const bban = s0.slice(4, -6) + tail, digits = (bban + s0.slice(0, 2) + "00").replace(/[A-Z]/g, (c) => String(c.charCodeAt(0) - 55));
    let r = 0; for (const d of digits) r = (r * 10 + Number(d)) % 97;
    return `${s0.slice(0, 2)}${String(98 - r).padStart(2, "0")}${bban}`;
  }

  /** a party the eBL passes through registers from its link, gives its company's details, and Sila verifies it */
  async function claimFor(R, who) {
    const party = { name: who.name, email: who.email, contact: who.signer, addr: who.addr ?? [] };
    const p = await F.claim(who.token, party);
    who.page = p; who.claimed = true;
    // its company's papers: a foreign supplier gives its details on the verification form (its kyb); any other company,
    // a Russian one or a line or forwarder abroad, adds them on its account's papers page (act-plan.ts issuer.verify)
    const russian = (who.country ?? R.f[who.key]?.country) === "RU" || /^(ООО|АО|ПАО|ЗАО|ОАО)\s/.test(who.name);
    const kyb = !!Object.values((await k.state(p).catch(() => null))?.orgs ?? {}).find((o) => o.name?.en === who.name)?.kyb;
    if (russian || !kyb) await k.papers(p, PW, "/trade/papers").catch(() => 0);
    else {
      // (its account as its bank holds it: an IBAN where banks use them, else the account number with its bank's SWIFT code;
      // each run's company its own account and its own papers, as Sila refuses SWIFT's example IBAN and a paper another
      // company gave first)
      const cast = R.f[who.key] ?? {}, bk = cast.bank ?? {};
      // (a party the cast gives no bank, a line, an account in its own country's form; the bank with its SWIFT code, which an
      // account that isn't an IBAN is refused without: diligence.ts accountOf, matrix run, 7 December, the tech supplier)
      const home = { DE: ["DE89370400440532013000", "Commerzbank AG, Hamburg", "COBADEFF"], GB: ["GB29NWBK60161331926819", "NatWest, London", "NWBKGB2L"], AE: ["AE070331234567890123456", "Emirates NBD, Dubai", "EBILAEAD"] }[who.country ?? cast.country ?? ""];
      if (!bk.account && home) { bk.account = home[0]; bk.name = home[1]; bk.bic = home[2]; }
      const account = runAccount(who.iban ?? bk.account ?? "6222021001123456", R.n);
      await k.giveChecklist(p, `/request/?t=${who.token}`, PW, { registryNo: who.reg ?? cast.reg ?? "REG-1", authority: "Registrar of companies", issued: day(-60), signatory: who.signer, title: "Director",
        iban: account, bank: bk.name ? `${bk.name}${bk.bic ? `, SWIFT ${bk.bic}` : ""}` : who.bankName ?? `Its bank, SWIFT ABCD${(cast.country ?? "GB").slice(0, 2)}22`,
        // (printed as their issuers print them, with a text Sila reads: a blank scan never completes an application)
        extract: await k.pdf(`extract-${who.key}-${R.n}.pdf`, C.certificate(null, { title: "Trade registry extract", number: who.reg ?? cast.reg ?? `REG-${R.n}`, date: day(-60),
          issuer: `${cast.country ?? ""} trade registry`.trim(), lines: cast.addr ?? [],
          text: `${who.name} is registered under number ${who.reg ?? cast.reg ?? `REG-${R.n}`} and is active. Authorised signatory: ${who.signer}, Director. Registered address: ${(cast.addr ?? []).join(", ")}.` })),
        letter: await k.pdf(`letter-${who.key}-${R.n}.pdf`, C.certificate(null, { title: "Bank account confirmation", number: `BAC-${R.n}`, date: day(-10),
          issuer: bk.name ?? "Its bank", lines: bk.bic ? [`SWIFT ${bk.bic}`] : [],
          text: `We confirm that ${who.name} holds account ${account} with us${bk.bic ? `, SWIFT ${bk.bic}` : ""}. The account is open and in the company's own name.` })) })
        .catch((e) => R.gap(`${who.name}: its company's details couldn't be given on its link: ${String(e.message ?? e).split("\n")[0]}`));
    }
    // Sila's reviewer verifies it: a run with the reviewer signed in does it, a hosted run has none (it says so)
    if (k.admin) {
      await k.verifyApp(k.admin, who.name, "Registry record checked: active", who.key === "supplier" ? "maker" : undefined).catch(() => {});
      const org = Object.values((await k.state(p).catch(() => null))?.orgs ?? {}).find((o) => o.name?.en === who.name);
      if (org?.verified === "verified") R.log(who, "registers for the eBL from its link and gives its company's papers; Sila's reviewer verifies it");
      else R.gap(`${who.name} registered for the eBL, but Sila's reviewer couldn't verify it (it shows ${org?.verified ?? "no record"}): ${(await main(p).catch(() => "")).split("\n").filter((l) => T(/Not done|verif/i).test(l)).slice(0, 3).join(" / ")}`);
    } else R.log(who, "registers for the eBL from its link and gives its company's papers; it waits for Sila's reviewer (no reviewer in this run)");
    return true;
  }

  /** the bank on its link: the credit to upload, or what its page asks it to record */
  async function bankTurn(R, who) {
    if (!who.token) return false;
    const p = who.page; p.link = who.token;
    await go(p, `/request/?t=${who.token}`, 2000);
    // (once its account is open the link leads into it: it signs in and works there, from the next-step card)
    if (who.opened && T(/Open it in your Sila account/).test(await main(p).catch(() => "")) && await p.getByRole("link", { name: T("Sign in") }).count()) {
      await p.getByRole("link", { name: T("Sign in") }).first().click(); await k.keycloak(p, who.email, PW).catch(() => {});
      await p.waitForURL(/\/trade\//, { timeout: 20000 }).catch(() => {}); await p.waitForTimeout(1500);
    }
    if (/\/trade\//.test(p.url())) return await workspace(R, { ...who, url: () => `/trade/shipment/?id=${R.id}` });
    const text = await main(p).catch(() => "");
    R.view(who, text.split("\n").filter(Boolean).slice(0, 18).join(" / "));
    if (T(/Letter of credit/).test(text) && await p.getByRole("button", { name: T(/^Upload$/) }).count()) {
      const f = R.f;
      await k.creditOnLink(p, who.token, who.signer, { number: f.lc.ref, date: day(-1), bank: `${f.lc.bank.name}`, currency: f.currency, amount: R.value, latest: day(f.lc.latestDays), expiry: day(f.lc.expiryDays), calls: R.creditCalls });
      R.log(who, `issues credit ${f.lc.ref} for ${f.currency} ${R.value} and uploads it from its link, signed`);
      return true;
    }
    // the eBL passes through it: Sila's team opens its account (party-cards.ts eblAccountCard), its officer signs in
    // and works there from then on
    if (T(/An account for the electronic bill of lading/).test(text) && !who.opened) {
      who.opened = true;
      const { addPerson, accept } = onboard(k);
      await addPerson(who.name, { name: who.signer, email: who.email, title: "Documentary operations" });
      const q = await accept(who.email, /\/trade\//);
      if (q) { who.page = q; R.log(who, "has its account opened by Sila's team for the eBL, and its officer signs in"); }
      return true;
    }
    // a collection named to it: it takes it on (or declines it) before anything reaches it
    const take = p.getByRole("button", { name: T(/^Handle the collection$/) });
    if (await take.count()) { await take.first().click(); await p.waitForTimeout(1000); await signIfAsked(p, who); R.log(who, "takes on the collection"); return true; }
    // the originals reach it by courier: it records them received, under its reference (URC 522 Art. 6)
    const got = p.locator('input[id^="or-"]');
    if (await got.count()) {
      await got.first().fill(`${R.f.key.toUpperCase()}-IN-${R.n}`);
      await p.getByRole("button", { name: T(/^Record them received/) }).first().click(); await p.waitForTimeout(1000); await signIfAsked(p, who);
      R.log(who, "records the originals received");
      return true;
    }
    // its request to the importer, as its own system issues it, presents the documents
    const req = p.getByRole("button", { name: T(/^Upload the request$/) });
    if (await req.count()) {
      await req.first().click(); await p.waitForTimeout(500);
      const sent = await upload(R, who, "Bank's request to the importer");
      if (sent === true) return true;
    }
    // what it does next on its step list (the payment, the acceptance, the release, the remittance), recorded and signed
    const record = () => bankRecord(R, who, p);
    if (await record()) return true;
    // its step leads to the set of documents (the acceptance recorded and the documents released there)
    const set = p.locator("main").getByRole("link", { name: T(/^Open the (set|documents)$/) }).first();
    if (await set.count()) {
      await go(p, await set.getAttribute("href"), 2200);
      if (await record()) return true;
    }
    return false;
  }

  /** customs: once the file reaches it, it reviews it before arrival */
  async function government(R) {
    let acted = false;
    for (const g of R.gov) {
      if (g.done) continue;
      const p = g.page;
      await go(p, `/customs/pack/?id=${R.id}`, 2200);
      const text = await main(p).catch(() => "");
      if (T(/Not sent to (you|customs)/).test(text)) continue;
      R.view(g, text.split("\n").filter(Boolean).slice(0, 30).join(" / "));
      // a value well below what such goods import at: the officer asks, in words, before the goods arrive
      if (!g.asked && T(/Look closely|Worth a check/).test(text) && T(/below|value|benchmark/i).test(text)) {
        await go(p, `/customs/pack/?id=${R.id}#questions`, 2000);
        const q = p.locator("main textarea").first();
        if (await q.count()) {
          await q.fill("Заявленная стоимость значительно ниже обычной для ввоза таких товаров. Пришлите прайс-лист поставщика или проформу-инвойс, по которой размещен заказ.");
          await p.getByRole("button", { name: T("Send", { exact: true }), exact: true }).last().click(); await p.waitForTimeout(1200);
          g.asked = true; R.log(g, "asks the importer and its broker about the value, in words"); acted = true;
        }
      }
      const review = p.getByRole("button", { name: /Записать проверку до прибытия|Record the pre-arrival review/ });
      if (await review.count()) { await review.first().click(); await p.waitForTimeout(800); await signIfAsked(p, g); R.log(g, "reviews the file before arrival, signed"); g.done = true; acted = true; }
    }
    return acted;
  }

  // ------------------------------------------------------------------ problems along the way (a file's `declines`, `delay`)

  /** the transport documents: the goods have shipped once one is in */
  const TRANSPORT = ["BL", "EBL", "SWB", "AWB", "CMR", "FBL", "CIM"];
  /** the day in Russia of a moment the file holds; a day n days after another; the days from one day to another */
  const homeDay = (iso) => (iso ? new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Moscow" }).format(new Date(iso)) : undefined);
  const plusDays = (d, n) => new Date(Date.parse(`${d}T12:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
  const daysFrom = (a, b) => Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 864e5);
  /** who stands for the importer on the file: the importer, or the broker running the file for a client off Sila (view.ts importerSide) */
  const importerSide = (R) => R.parties.importer ?? R.parties.broker;

  /**
   * The supplier reads the order on its link and declines it, with its reason (actions.ts answerOrder, policy.ts
   * canDeclineOrder). What Sila does with it: the file holds the order declined with the reason; the supplier's link says
   * it declined and asks nothing more of it; the importer and its broker are told; the importer's side is to name another
   * supplier or cancel the file, and a broker that isn't the importer's side waits for that (act-words.ts fileCondition).
   */
  async function declineOrder(R, who) {
    const p = who.page, why = R.f.declines.why;
    // (straight to its link: go() accepts an order it finds there, as every other file's supplier does, lib.cjs acceptOrder)
    const open = async () => { await p.goto("about:blank"); await p.goto(`${k.B}/request/?t=${who.token}`); await p.waitForTimeout(2000); };
    await open();
    const order = p.locator("#order"), decline = order.getByRole("button", { name: T(/^Decline it$/) });
    if (!(await decline.count())) { R.gap(`${who.name}: its link shows no order to decline: ${(await main(p).catch(() => "")).split("\n").filter(Boolean).slice(0, 10).join(" / ")}`); return false; }
    R.view(who, `the order: ${(await order.innerText()).split("\n").filter(Boolean).join(" / ").slice(0, 600)}`);
    await decline.first().click(); await p.waitForTimeout(400);
    await p.fill("#order-why", why);
    await order.getByRole("button", { name: T(/^Decline the order$/) }).click(); await p.waitForTimeout(1500);
    const st = await until(R.watch.page, (x) => F.fileOf(x, R.id)?.order?.answer === "declined");
    const s = F.fileOf(st, R.id);
    if (s?.order?.answer !== "declined") { R.gap(`${who.name} declined the order on its link, but the file doesn't hold it declined (${s?.order?.answer ?? "no answer"})`); return false; }
    R.declined = true;
    R.log(who, `reads the order and declines it: ${why}`);
    // (the reason as the supplier gave it, its last full stop aside: actions.ts answerOrder)
    R.check(s.order.reason === why.trim().replace(/[.\s]+$/, "") && s.events.some((e) => /declined the order/.test(e.action?.en ?? "")), `the file holds the order declined by ${who.name}, with its reason, in its history`);
    // its link: nothing more asked of it
    await open();
    const left = await main(p).catch(() => "");
    R.view(who, left.split("\n").filter(Boolean).slice(0, 10).join(" / "));
    R.check(T(/You declined this order/).test(left) && !(await p.getByRole("button", { name: T(/^(Upload|Accept the order|Decline it)$/) }).count()), `${who.name}'s link says it declined the order, and asks nothing more of it`);
    // the importer and its broker are told; the importer's side names another supplier or cancels the file, the broker
    // where it isn't the importer's side waits for that
    const side = importerSide(R);
    for (const seat of [R.parties.importer, R.parties.broker].filter(Boolean)) {
      const told = await until(seat.page, (x) => (x.notices ?? []).some((n) => n.shipment === R.id && /declined the order/.test(n.title?.en ?? "")), 10000);
      R.check(told?.notices?.some((n) => n.shipment === R.id && /declined the order/.test(n.title?.en ?? "")), `${seat.name} is told ${who.name} declined the order`);
      await go(seat.page, seat.url(R), 2000);
      const step = await stepOf(seat.page), text = step ? await step.card.innerText() : "";
      R.view(seat, `${step?.tone} | ${text.split("\n").filter(Boolean).join(" / ")}`);
      if (seat === side) R.check(step?.tone === "fix" && T(/declined the order$/).test(step.title) && text.includes(s.order.reason) && (await step.card.getByRole("button", { name: T(/^Name another supplier$/) }).count()) > 0,
        `${seat.name}'s next step: ${who.name} declined the order, with its reason; name another supplier or cancel the file`);
      else R.check(step?.tone === "wait" && T(/declined the order$/).test(step.title) && T(/names another supplier or cancels the file/).test(text), `${seat.name} waits for ${side.name} to name another supplier or cancel the file`);
    }
    return true;
  }

  /**
   * The supplier declined: the importer's side names another in the file's details (actions.ts correctDetails, policy.ts
   * canChangeSupplier), as a new company by its name, e-mail and country. The declined one leaves the file, and the new
   * one reads the order first, as the first did (actions.ts orderSent); from then on the file is the new supplier's, its
   * documents printed in its name.
   */
  async function anotherSupplier(R, who, step) {
    const p = who.page, next = R.f.declines.by;
    R.renamed = true;
    await step.card.getByRole("button", { name: T(/^Name another supplier$/) }).first().click(); await p.waitForTimeout(800);
    const dlg = p.getByRole("dialog").last(), pick = dlg.locator("#cd-supplier");
    // (the rule lets whoever stands for the importer change the supplier: on a client's file the broker runs off Sila, the broker)
    if (!(await pick.count())) { R.gap(`${who.name} is told to name another supplier, but the details it opens have no supplier to change: ${(await dlg.innerText().catch(() => "")).split("\n").filter(Boolean).slice(0, 8).join(" / ")}`); await p.keyboard.press("Escape").catch(() => {}); return false; }
    await pick.selectOption("__new");
    await dlg.locator("#cd-sup-name").fill(next.name); await dlg.locator("#cd-sup-email").fill(next.email);
    await dlg.locator("#cd-sup-country").selectOption(next.country);
    const save = dlg.getByRole("button", { name: T(/^Save the corrections$/) });
    if (!(await save.count()) || await save.isDisabled()) { R.gap(`${who.name}: the details won't save with ${next.name} named as the supplier: ${(await dlg.innerText().catch(() => "")).split("\n").filter(Boolean).slice(-6).join(" / ")}`); await p.keyboard.press("Escape").catch(() => {}); return false; }
    await save.click(); await p.waitForTimeout(1500);
    const st = await until(p, (x) => x.orgs?.[F.fileOf(x, R.id)?.exporter]?.name?.en === next.name, 20000);
    const s = F.fileOf(st, R.id);
    if (st?.orgs?.[s?.exporter]?.name?.en !== next.name) { R.gap(`${who.name} named ${next.name} as the supplier, but the file's supplier is still ${st?.orgs?.[s?.exporter]?.name?.en ?? s?.exporter}`); return false; }
    R.log(who, `names another supplier, ${next.name}, in the file's details`);
    // its link, from the importer's side's request to it, or from the e-mail Sila sent it
    let token = st.requests.find((r) => r.shipment === R.id && r.to === s.exporter && r.token)?.token;
    if (!token && typeof k.mail === "function") token = ((await k.mail(next.email, undefined, new RegExp(R.id)).catch(() => null))?.links ?? []).map((u) => { try { return new URL(u).searchParams.get("t"); } catch { return null; } }).find(Boolean);
    // the declined one stays in the run, off the file (its link closed: it takes no more turns)
    R.parties.declined = R.parties.supplier; R.parties.declined.key = "declined";
    const bank = next.bank ? { ...next.bank, account: runAccount(next.bank.account, R.n) } : undefined;
    R.f = { ...R.f, supplier: { ...next, ...(bank ? { bank } : {}) } };
    R.fx = { ...R.f, marks: undefined };
    R.docs = docs(R);
    R.parties.supplier = R.linkParty("supplier", next.name, next.contact, next.email, { token, reg: next.reg, addr: next.addr, bankName: bank?.name, iban: bank?.account?.replace(/\s/g, "") });
    R.parties.supplier.page = await k.page(next.email);
    if (!token) { R.gap(`${next.name} was named the supplier, but has no link to the file`); return true; }
    // the new supplier reads the order first, as the first one did
    const q = R.parties.supplier.page; q.link = token;
    await q.goto("about:blank"); await q.goto(`${k.B}/request/?t=${token}`); await q.waitForTimeout(2000);
    R.check((await q.locator("#order").getByRole("button", { name: T(/^Accept the order$/) }).count()) > 0, `${next.name} is sent the order to read and accept, as the first supplier was`);
    return true;
  }

  /**
   * The arrival moves after the goods shipped (the flight rebooked, the vessel late): the carrier's side gives the new
   * date on its link, else the importer's side in the file's dates (actions.ts updateDates). What Sila does with it: the
   * file's arrival is the new day, its history says it moved and from what; every document due before arrival falls due
   * as many days later (engine.ts ruleDueAt, from the arrival, never before the goods ship or the document was asked),
   * what is due before shipping stays; the importer and its broker are told (actions.ts tellParties).
   */
  async function moveArrival(R) {
    if (R.delayed || R.arrived) return false;
    const s0 = F.fileOf(await k.state(R.watch.page), R.id);
    if (!s0?.eta || !s0.checklist.find((i) => TRANSPORT.includes(i.type))?.doc) return false;
    R.delayed = true;
    const { days, why } = R.f.delay, was = homeDay(s0.eta), to = plusDays(was, days);
    const before = Object.fromEntries(s0.checklist.map((i) => [i.key, i.dueAt]));
    // the carrier's side on its link (the forwarder, the line, the agent at arrival), as arrive() finds it
    let by;
    for (const who of [R.parties.forwarder, R.parties.line, R.parties.agent, ...Object.values(R.parties)].filter((x, i, xs) => x?.token && x.page && xs.indexOf(x) === i)) {
      const p = who.page; p.link = who.token;
      await go(p, /\/trade\//.test(p.url()) ? `/trade/shipment/?id=${R.id}` : `/request/?t=${who.token}`, 1600);
      const field = p.getByLabel(T("New arrival date"));
      if (!(await field.count())) continue;
      await field.fill(to); await p.getByRole("button", { name: T(/^Update$/) }).click(); await p.waitForTimeout(1500);
      by = who; break;
    }
    // nobody on a link moves it: the importer's side does, in the file's dates
    if (!by) {
      const who = importerSide(R), p = who.page;
      await go(p, who.url(R), 1800);
      const ch = p.getByRole("button", { name: T(/^Change dates$/) });
      if (await ch.count()) {
        await ch.first().click(); await p.waitForTimeout(300);
        const dates = p.getByRole("dialog");
        await dates.locator("input[data-day]").nth(1).fill(to);
        await dates.getByRole("button", { name: T(/^Save the new dates$/) }).click(); await p.waitForTimeout(1200);
        by = who;
      }
    }
    if (!by) { R.gap(`the goods have shipped, and nobody's screen offers to move their arrival to ${to}`); return false; }
    const st = await until(R.watch.page, (x) => homeDay(F.fileOf(x, R.id)?.eta) === to);
    const s = F.fileOf(st, R.id);
    if (homeDay(s?.eta) !== to) { R.gap(`${by.name} moved the arrival to ${to}, but the file has it on ${homeDay(s?.eta)}`); return true; }
    R.log(by, `moves the arrival from ${was} to ${to}: ${why}`);
    // (among what the file's history gained since: the opening set its dates already)
    R.check(s.events.slice(s0.events.length).some((e) => /^Dates changed/.test(e.action?.en ?? "") && /arrives/.test(e.action.en)), `the file's history says the arrival moved, ${to} in place of ${was}`);
    // the deadlines that hang off the arrival follow it; those off the shipping stay
    const hung = s.checklist.filter((i) => i.addedBy === "rules" && i.type !== "PROFORMA" && i.due === "before_arrival" && before[i.key] && i.dueAt);
    const off = hung.filter((i) => daysFrom(homeDay(before[i.key]), homeDay(i.dueAt)) !== days && ![homeDay(s.etd), homeDay(i.owedSince)].includes(homeDay(i.dueAt)));
    R.check(!off.length, hung.length ? `what is due before arrival falls due ${days} days later with it: ${(off.length ? off : hung).map((i) => `${i.label.en} ${homeDay(before[i.key])} → ${homeDay(i.dueAt)}`).join("; ")}`
      : "no document on the file is due before arrival");
    const kept = s.checklist.filter((i) => i.addedBy === "rules" && i.due === "before_shipping" && before[i.key] && homeDay(before[i.key]) !== homeDay(i.dueAt));
    R.check(!kept.length, `what is due before shipping keeps its day${kept.length ? `, but moved: ${kept.map((i) => `${i.label.en} ${homeDay(before[i.key])} → ${homeDay(i.dueAt)}`).join("; ")}` : ""}`);
    // the importer and its broker are told (whoever moved it isn't told its own act)
    for (const seat of [R.parties.importer, R.parties.broker].filter((x) => x && x !== by)) {
      const told = await until(seat.page, (x) => (x.notices ?? []).some((n) => n.shipment === R.id && /^New dates/.test(n.title?.en ?? "")), 10000);
      R.check(told?.notices?.some((n) => n.shipment === R.id && /^New dates/.test(n.title?.en ?? "")), `${seat.name} is told of the new arrival date`);
    }
    return true;
  }

  /** the vessel berths (or the flight lands, or the truck reaches the border): the transport document's sender updates the arrival on its screen */
  async function arrive(R) {
    if (R.arrived) return false;
    // goods arrive once they have shipped: the transport document is in
    const tr = F.fileOf(await k.state(R.watch.page), R.id)?.checklist.find((i) => TRANSPORT.includes(i.type));
    if (tr && !tr.doc) return false;
    for (const who of Object.values(R.parties)) {
      if (!who.token || !who.page) continue;
      const p = who.page; p.link = who.token;
      await go(p, /\/trade\//.test(p.url()) ? `/trade/shipment/?id=${R.id}` : `/request/?t=${who.token}`, 1600);
      const field = p.getByLabel(T("New arrival date"));
      if (!(await field.count())) continue;
      await field.fill(day(0)); await p.getByRole("button", { name: T(/^Update$/) }).click(); await p.waitForTimeout(1500);
      // what a party couldn't send before the goods arrived (the delivery order) it tries again now
      R.arrived = true; R.skip.clear(); R.log(who, "updates the arrival: the goods are in Russia today");
      return true;
    }
    // nobody on a link moves it (the agent's link closed, or none): the importer's side does, from its file's dates
    const who = R.watch, p = who.page;
    await go(p, who.url ? who.url(R) : `/trade/shipment/?id=${R.id}`, 1800);
    const ch = p.getByRole("button", { name: T(/^Change dates$/) });
    if (!(await ch.count())) return false;
    await ch.first().click(); await p.waitForTimeout(300);
    const dates = p.getByRole("dialog");
    await dates.locator("input[data-day]").nth(1).fill(day(0).slice(0, 10));
    await dates.getByRole("button", { name: T(/^Save the new dates$/) }).click(); await p.waitForTimeout(1200);
    R.arrived = true; R.skip.clear(); R.log(who, "changes the arrival date: the goods are in Russia today");
    return true;
  }

  /** approved: the broker files it in the customs system and records the registration number (ТК ЕАЭС ст. 111) */
  async function fileIt(R) {
    const p = R.parties.broker.page;
    const no = `10228020/${new Intl.DateTimeFormat("ru-RU", { timeZone: "Europe/Moscow", day: "2-digit", month: "2-digit", year: "2-digit" }).format(new Date()).replace(/\./g, "")}/${String(R.n).padStart(7, "0")}`;
    await go(p, `/broker/declaration/?id=${R.id}`, 2000);
    if (!(await p.locator("#filed-no").count())) { R.gap(`the broker has nowhere to record the filing on the approved declaration: ${(await main(p)).split("\n").slice(0, 8).join(" / ")}`); return false; }
    await p.fill("#filed-no", no);
    await p.getByRole("button", { name: T("Record as filed") }).click(); await p.waitForTimeout(1500);
    const st = await until(p, (s) => F.fileOf(s, R.id)?.declaration.state === "filed");
    if (F.fileOf(st, R.id)?.declaration.state !== "filed") { R.gap("recording the filing didn't take"); return false; }
    R.log(R.parties.broker, `files the declaration in the customs system and records its number ${no}`);
    R.view(R.parties.broker, `declaration sheet after filing: ${(await main(p)).split("\n").filter(Boolean).slice(0, 25).join(" / ").slice(0, 900)}`);
    R.declNo = no; return true;
  }

  /** customs released the goods in its own system: whoever stands in the importer's place marks it, with customs' reference */
  async function markReleased(R) {
    const seats = [R.parties.importer, R.parties.broker].filter(Boolean);
    for (const who of seats) {
      const p = who.page;
      for (const url of [who.kind === "seat" && who.url ? who.url(R) : null, `/broker/declaration/?id=${R.id}`].filter(Boolean)) {
        if (who !== R.parties.broker && url.startsWith("/broker/")) continue;
        await go(p, url, 1800);
        const rel = p.getByRole("button", { name: T(/^Mark as released$/) });
        if (!(await rel.count())) continue;
        await rel.first().click(); await p.waitForTimeout(600);
        const dlg = p.getByRole("dialog");
        R.view(who, `release dialog: ${(await dlg.innerText().catch(() => "")).split("\n").filter(Boolean).join(" / ").slice(0, 500)}`);
        if (await dlg.locator("#rel-ref").count()) await dlg.locator("#rel-ref").fill(`REL-${R.declNo ?? R.id}`);
        await dlg.getByRole("button", { name: T(/^Mark as released$/) }).click(); await p.waitForTimeout(1200);
        await signIfAsked(p, who);
        const st = await until(p, (s) => !!F.fileOf(s, R.id)?.declaration.release);
        if (!F.fileOf(st, R.id)?.declaration.release) { R.gap(`${who.name}: marking the goods released didn't take`); return false; }
        R.log(who, `marks the goods released by customs, under customs' reference (${url})`);
        return true;
      }
    }
    return false;
  }

  // ------------------------------------------------------------------ one file, from opening to the release

  /**
   * The broker records a client off Sila from their contract (its desk, "Record a client"): the client's ИНН, КПП, ОГРН
   * and address as its registry extract gives them, and the contract's number and date. Its id.
   */
  async function recordClient(R, imp) {
    const p = R.parties.broker.page;
    await go(p, "/broker/", 1800);
    await p.getByRole("button", { name: T("Record a client") }).first().click(); await p.waitForTimeout(400);
    const dlg = p.getByRole("dialog");
    await p.fill("#rec-name", imp.name); await p.fill("#rec-inn", imp.inn); if (imp.kpp) await p.fill("#rec-kpp", imp.kpp);
    await p.fill("#rec-ogrn", imp.ogrn); await p.fill("#rec-address", imp.addr.join(", "));
    await p.fill("#rec-no", imp.contract); await p.fill("#rec-on", day(-60));
    await shot(p, `${R.f.key}-broker-records-client`);
    await dlg.getByRole("button", { name: T(/^Record$/) }).click(); await p.waitForTimeout(1500);
    const st = await until(p, (s) => Object.values(s.orgs).some((o) => [o.name.en, o.name.ru].includes(imp.name) || o.name.ru === imp.name));
    const id = Object.values(st?.orgs ?? {}).find((o) => [o.name.en, o.name.ru].includes(imp.name) || o.name.ru === imp.name)?.id;
    if (id) R.log(R.parties.broker, `records its client ${imp.name} off Sila, from their contract ${imp.contract}`);
    else R.gap(`the broker records ${imp.name}, but it isn't among its clients: ${(await main(p)).split("\n").slice(0, 12).join(" / ")}`);
    return id;
  }

  /** goods of the Union done: the importer's application for the import and payment of indirect taxes is in, and with it
   * the statistical form (engine.ts isDeclared: neither still to send or to correct) */
  const unionDone = (s) => !!s?.checklist?.some((i) => i.type === "TAXAPP" && !i.question)
    && s.checklist.every((i) => !["TAXAPP", "STATFORM"].includes(i.type) || !!i.question || !["to_submit", "needs_correction"].includes(i.state));

  async function run(f, n) {
    // the run's own: the account its supplier prints on its invoices is the one its company verifies (claimFor makes the
    // same), and its credit has its own number, so no run's file draws on another run's credit or names another account
    f = { ...f, ...(f.supplier?.bank?.account ? { supplier: { ...f.supplier, bank: { ...f.supplier.bank, account: runAccount(f.supplier.bank.account, n) } } } : {}),
      ...(f.lc ? { lc: { ...f.lc, ref: f.lc.ref.replace(/\d+$/, (d) => String(n).padStart(d.length, "0").slice(-d.length)) } } : {}) };
    // and the papers issued for one shipment only (engine.ts ONCE) numbered as the run's own: the cast's numbers on a file
    // run again on the same database are another file's, which Sila rightly sends back (matrix run, 7 December: the fish
    // file's bill of lading went back four times, on the file of the run before); the air waybill keeps its check digit
    // (IATA: the serial modulo 7). The import permit and the declaration of conformity cover many shipments: kept.
    const own = (x) => x.replace(/\d+(?=\D*$)/, (d) => String(n).padStart(d.length, "0").slice(-d.length));
    const awb = (x) => { const [pre] = x.split("-"), serial = String(n).padStart(7, "0").slice(-7); return `${pre}-${serial}${Number(serial) % 7}`; };
    f = { ...f, ...(f.bl ? { bl: own(f.bl) } : {}), ...(f.awb ? { awb: awb(f.awb) } : {}), ...(f.cmr ? { cmr: own(f.cmr) } : {}),
      ...(f.certs ? { certs: Object.fromEntries(Object.entries(f.certs).map(([k, v]) => [k, ["health", "vet", "phyto", "coo", "ins", "cites", "coa", "halal"].includes(k) ? own(v) : v])) } : {}) };
    const J = [], gaps = [], views = {};
    if ((f.by ?? process.env.BY) === "alone") f = { ...f, importer: C.offSila(f.key, n) };
    const imp = f.importer;
    const value = Math.round(f.lines.reduce((a, l) => a + l.qty * l.price, 0) * 100) / 100;
    for (const l of f.lines) { if (l.producedDays !== undefined) l.produced = day(l.producedDays); if (l.expiresDays !== undefined) l.expires = day(l.expiresDays); }
    const R = {
      f, n, value, versions: {}, skip: new Set(), arrived: false,
      // the truck that already left (a road file) leaves its documents dated before today
      dates: { inv: day((f.etdDays ?? 0) - 3), cert: day((f.etdDays ?? 0) - 2), etd: day(f.etdDays ?? 0) },
      fx: { ...f, marks: undefined },
      payText: f.lc ? `Irrevocable documentary credit ${f.lc.ref}, ${f.lc.bank.name}` : f.collection ? `Documents against ${f.collection?.da ? "acceptance" : "payment"} through ${f.collection.bank.name}` : /advance/i.test(String(f.payment)) ? "100% in advance by transfer" : "Open account, 30 days from the transport document",
      creditCalls: ["Commercial invoice", "Packing list", "Certificate of origin", f.multimodal ? "Multimodal bill of lading" : f.mode.test("Air") ? "Air waybill" : "Bill of lading"],
      // SHOTS=every (a run read by eye, screen by screen): each act, and each change in what a party sees, saved as a screen
      log: (who, what) => { J.push(`- ${who.name}: ${what}`); ok(true, `${f.key}: ${who.name} ${what}`); if (process.env.SHOTS === "every" && who.page) void shot(who.page, `${f.key}-${who.key}-did-${what.slice(0, 50)}`); },
      view: (who, what) => { if (views[who.key] !== what) { views[who.key] = what; J.push(`  - (${who.name} sees) ${what.slice(0, 900)}`); if (process.env.SHOTS === "every" && who.page) void shot(who.page, `${f.key}-${who.key}-sees`); } },
      gap: (what) => { gaps.push(what); J.push(`- GAP: ${what}`); },
      // what a turn along the way checks Sila did (the file's `declines`, `delay`): in the journal, a gap where it didn't
      check: (yes, what) => { ok(!!yes, `${f.key}: ${what}`); J.push(`- ${yes ? "Checked" : "GAP"}: ${what}`); if (!yes) gaps.push(what); },
      linkParty: (key, name, signer, email, extra = {}) => ({ key, name, signer, email, kind: "link", ...extra }),
      parties: {},
      answer: `Цена согласована в проформе-инвойсе ${f.key.toUpperCase()}-PI-${n}; прайс-лист поставщика и контракт будут представлены должностному лицу.`,
    };
    // by sea, the agent at Saint Petersburg from Sila's directory issues the delivery order
    R.agentOrg = f.post === "spb" ? ctx.orgs?.kronshtadt : undefined;
    // a paper bill under the banks goes to the shipper's order, endorsed on through them; anything else names the importer
    R.consignee = (f.lc || f.collection) && /Paper/.test(String(f.bill)) ? f.supplier.name : f.importer.name;
    R.docs = docs(R);
    const seat = async (key, name, email, home, url) => ({ key, name, kind: "seat", email, page: await k.as(email, home), url });
    const brokerUrl = () => `/broker/file/?id=${R.id}`;
    const tradeUrl = () => `/trade/shipment/?id=${R.id}`;
    // BY=broker: the broker opens the file for its client on Sila, from its desk; BY=alone: for a client it records from
    // their contract, off Sila, and runs the file alone (the owner, 17 December: the users are brokers)
    const BY = f.by ?? process.env.BY ?? "importer";
    if (BY !== "alone") R.parties.importer = await seat("importer", imp.name, imp.personEmail, /\/trade\//, tradeUrl);
    R.parties.broker = await seat("broker", C.BROKER.name, C.BROKER.personEmail, /\/broker\//, brokerUrl);
    R.watch = R.parties.importer ?? R.parties.broker;
    R.parties.clerk = await seat("clerk", `${C.BROKER.name} (clerk)`, C.BROKER.clerk.email, /\/broker\//, brokerUrl);
    // customs at the post (every officer sees every file; one at the post acts); the bodies decide in their own systems
    const officer = { spb: C.CUSTOMS.spbOfficer, airport: C.CUSTOMS.airportOfficer, verkhny_lars: C.CUSTOMS.borderHead, lvovsky: C.CUSTOMS.lvovskyHead, moscow_rail: C.CUSTOMS.moscowRailHead }[f.post] ?? C.CUSTOMS.spbOfficer;
    // (goods of the Union go to no customs: nobody there is asked or acts)
    R.gov = f.union ? [] : [{ key: "customs", kind: "customs", name: `Customs (${officer.name})`, page: await k.as(officer.email, /\/customs\//) }];

    // the file, opened by the importer, or by its broker for it (BY)
    const opener = BY === "importer" ? R.parties.importer.page : R.parties.broker.page;
    const client = BY === "alone" ? await recordClient(R, imp) : BY === "broker" ? Object.values((await k.state(opener)).orgs).find((o) => [o.name.en, o.name.ru].includes(imp.name) || o.name.ru === imp.name)?.id : undefined;
    if (BY !== "importer" && !client) throw new Error(`the broker has no client ${imp.name} to open a file for`);
    const o = await F.openFile(opener, f, { ...(client ? { url: `/broker/new/?client=${client}` } : {}), payment: f.payment, collect: f.collection?.da ? "da" : undefined, bill: f.bill, telex: f.originals === "telex", mode: f.mode, etd: day(f.etdDays ?? 0), eta: day((f.etdDays ?? 0) + (f.mode.test("Air") ? 3 : f.mode.test("Sea") ? 18 : 4)), incoterm: f.incoterm.split(" ")[0], tag: f.key, post: f.post, multimodal: f.multimodal });
    R.id = o.id; ctx.matrix = { ...(ctx.matrix ?? {}), [f.key]: o.id }; k.save();
    ok(!!R.id, `${f.key}: ${f.goods} from ${f.supplier.country}, ${f.incoterm}, ${String(f.payment).replace(/[/^$\\]|i$/g, "")}: file ${R.id} opened`);
    J.push(`# ${R.id}: ${f.goods}`, "", `${f.supplier.name} (${f.supplier.country}) to ${imp.name}, ${f.incoterm}, ${R.payText}; ${f.lines.map((l) => `${l.hs} ${l.desc}`).join("; ")}.`, "");
    const st0 = await k.state(R.watch.page);
    J.push(`Checklist at opening: ${F.fileOf(st0, R.id)?.checklist.map((i) => `${i.label.en} (${st0.orgs[i.owner]?.short?.en ?? i.owner})`).join(", ")}`, "");
    R.cooLabel = F.fileOf(st0, R.id)?.checklist.find((i) => i.type === "COO")?.label.en;
    // a file opened for a client off Sila: the request went from the client's name, which the broker's state doesn't hold
    // a link of; the supplier has it from the e-mail Sila sent it (as the forwarder its own, below)
    const linkOf = async (email) => { const m = typeof k.mail === "function" ? await k.mail(email, undefined, new RegExp(R.id)).catch(() => null) : null; return (m?.links ?? []).map((u) => { try { return new URL(u).searchParams.get("t"); } catch { return null; } }).find(Boolean); };
    if (!o.supTok) o.supTok = await linkOf(f.supplier.email);
    if (f.forwarder && !o.fwdTok && BY === "alone") o.fwdTok = await linkOf(f.forwarder.email);
    R.parties.supplier = R.linkParty("supplier", f.supplier.name, f.supplier.contact, f.supplier.email, { token: o.supTok, reg: f.supplier.reg, addr: f.supplier.addr, bankName: f.supplier.bank?.name, iban: f.supplier.bank?.account?.replace(/\s/g, "") });
    R.parties.supplier.page = await k.page(f.supplier.email);
    if (f.forwarder) { R.parties.forwarder = R.linkParty("forwarder", f.forwarder.name, f.forwarder.contact, f.forwarder.email, { token: o.fwdTok, reg: f.forwarder.reg, addr: f.forwarder.addr }); R.parties.forwarder.page = await k.page(f.forwarder.email); }

    // the rounds
    let idle = 0;
    for (let round = 1; round <= 40; round++) {
      J.push(`\n## Round ${round}`);
      let acted = false;
      // links appear as the file asks new parties (the forwarder once the credit is in, the agent once named)
      const st = await k.state(R.watch.page);
      for (const r of st.requests.filter((x) => x.shipment === R.id && x.token)) {
        const org = st.orgs[r.to]; if (!org) continue;
        const known = Object.values(R.parties).find((x) => x.email === org.email);
        if (known) { known.token = known.token ?? r.token; continue; }
        const key = org.kind === "bank" ? "bank" : r.to === F.fileOf(st, R.id)?.agent ? "agent" : `party-${r.to}`;
        R.parties[key] = R.linkParty(key, org.name.en, org.contact?.name ?? "Authorised officer", org.email, { token: r.token }); R.parties[key].page = await k.page(org.email);
        if (key === "agent") R.agentName = org.name.en;
      }
      // a forwarder the seller named is the seller's request, which the importer doesn't see: its link comes from the
      // e-mail Sila sent it for this file, where the run can read the sent mail (the test platform)
      // (the line the seller named likewise: its e-mail may go nowhere, a reserved address, but the platform keeps its link)
      const onFile = F.fileOf(st, R.id);
      // (on a file run for a client off Sila the agent's request went from the client's name: its link is in its e-mail)
      for (const [key, id] of [["forwarder", onFile?.forwarder], ["line", onFile?.line], ...(BY === "alone" ? [["agent", onFile?.agent]] : [])]) {
        const org = id ? st.orgs[id] : undefined;
        if (!org || typeof k.mail !== "function") continue;
        let who = R.parties[key] ?? Object.values(R.parties).find((x) => x.email === org.email);
        if (who?.token) continue;
        const m = await k.mail(org.email, undefined, new RegExp(R.id)).catch(() => null);
        const t = (m?.links ?? []).map((u) => { try { return new URL(u).searchParams.get("t"); } catch { return null; } }).find(Boolean);
        if (!t) continue;
        if (!who) { who = R.parties[key] = R.linkParty(key, org.name.en, org.contact?.name ?? "Authorised officer", org.email, { country: org.country }); who.page = await k.page(org.email); }
        who.token = t;
      }
      const turn = async (who) => {
        try {
          const did = who.kind === "seat" ? await workspace(R, who) : who.key === "bank" ? await bankTurn(R, who) : await link(R, who);
          acted = acted || did;
        } catch (e) { R.gap(`${who.name}: ${e.message.split("\n")[0]}`); }
      };
      for (const who of [R.parties.importer, R.parties.supplier, R.parties.forwarder, ...Object.values(R.parties).filter((x) => /^party-|^agent$|^line$/.test(x.key)), R.parties.bank].filter(Boolean)) await turn(who);
      // (a file whose arrival moves: once the goods have shipped, the carrier's side gives the new date)
      if (R.f.delay) acted = (await moveArrival(R).catch((e) => { R.gap(`moving the arrival: ${e.message.split("\n")[0]}`); return false; })) || acted;
      // customs and the agencies look at what reached them, then the broker works the declaration
      acted = (await government(R).catch((e) => { R.gap(`government: ${e.message.split("\n")[0]}`); return false; })) || acted;
      // (goods of the Union: no broker on the file, and no declaration; done once the importer's application for the
      // payment of indirect taxes and its statistical form are in: engine.ts isDeclared)
      if (!f.union) await turn(R.parties.broker);
      const now = F.fileOf(await k.state(f.union ? R.watch.page : R.parties.broker.page), R.id);
      if (now?.declaration?.release) { J.push(`\nReleased by customs; the file closes.`); break; }
      if (f.union && unionDone(now)) { J.push(`\nGoods of the Union: the application for the payment of indirect taxes and the statistical form are in; the file closes.`); break; }
      if (now?.declaration?.state === "approved" && !R.filedTried) { R.filedTried = true; J.push(`\nDeclaration approved.`); if (await fileIt(R)) { idle = 0; continue; } }
      if (!acted) {
        if (await arrive(R)) { idle = 0; continue; }
        if (now?.declaration?.state === "filed" && R.arrived && await markReleased(R).catch((e) => { R.gap(`marking released: ${e.message.split("\n")[0]}`); return false; })) { idle = 0; continue; }
        // (a party that never came: the importer adds what it received from it outside Sila)
        if (idle >= 1 && await addOutside(R).catch((e) => { R.gap(`importer adding outside Sila: ${e.message.split("\n")[0]}`); return false; })) { idle = 0; continue; }
        if (++idle >= 2) { R.gap(`nobody has anything to do and the file isn't released (declaration ${now?.declaration?.state}): ${now?.checklist.filter((i) => i.state !== "checked").map((i) => `${i.label.en} ${i.state}`).join(", ")}`); break; }
      } else idle = 0;
    }

    // what each party's screen shows at the end, and Sila's checks on the file
    const fin = await k.state(R.watch.page);
    const s = F.fileOf(fin, R.id);
    J.push("", "## At the end", `Checklist: ${s?.checklist.map((i) => `${i.label.en} ${i.state}`).join(", ")}`, `Checks: ${s?.checks.map((c) => `${c.key} ${c.state}${c.state !== "pass" ? ` (${c.detail.en})` : ""}`).join("; ")}`);
    for (const g of R.gov) {
      await go(g.page, `/customs/pack/?id=${R.id}`, 2000);
      const t = await main(g.page).catch(() => "");
      if (!T(/Not sent to/).test(t)) { J.push(`- ${g.name}: ${t.split("\n").filter(Boolean).slice(0, 40).join(" / ").slice(0, 1500)}`); await shot(g.page, `matrix-${f.key}-${g.key}`); }
    }
    await shot(R.watch.page, `matrix-${f.key}-${R.watch.key}`);
    fs.writeFileSync(path.join(OUT, `${f.key}.md`), J.join("\n") + "\n");
    ok(!gaps.length, `${f.key}: ${gaps.length ? `${gaps.length} gap(s): ${gaps.join(" | ").slice(0, 1500)}` : "no gaps"}`);
    if (f.union) ok(unionDone(s), `${f.key}: goods of the Union, the file ends with the importer's tax application and statistical form in (${s?.checklist.filter((i) => ["TAXAPP", "STATFORM"].includes(i.type)).map((i) => `${i.type} ${i.state}`).join(", ")})`);
    else ok(!!s?.declaration?.release, `${f.key}: the file ends at release (declaration ${s?.declaration?.state}${s?.declaration?.release ? ", released" : ", not released"})`);
    return R;
  }

  return { run, docs };
}

module.exports = { matrix };
