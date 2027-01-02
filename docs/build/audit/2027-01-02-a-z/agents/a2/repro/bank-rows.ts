// a bank row, played by its parties to «Выпущено»: each round every party's plan (what its screen leads with) is read
// with the rules core, logged, and the one thing it says is done; documents go in by whoever Sila asks them of.
// Usage: run.sh bank.ts <row>
import { as, ids, fileOf, packFile, sendRead, checklist, store, keep, state, today, day, R, B, onLink } from "./w";
import { appendFileSync, writeFileSync, readFileSync } from "node:fs";
import { ROWS3 } from "./rows3";
import { planFor } from "@core/plan";
import { codeChoices } from "@core/engine";
import { setTariff } from "@core/tariff";
import { nextActs, importerAsk, maturityFrom, dueFrom, againstTerms } from "@core/bank";
import { pdf, uploadBytes, upload } from "./lib";
(setTariff as any)(JSON.parse(readFileSync("/tmp/claude-0/s/147744282917/scratchpad/az/app/web/public/data/ru-tariff.json", "utf8")));
const row = process.argv[2]; const c: any = (ROWS3 as any)[row]; if (!c) throw new Error("no row " + row);
const P = "/tmp/claude-0/s/147744282917/scratchpad/az/runs/t3/packs/";
const LOG = `${R}/logs/bank-${row}.log`;
const say = (x: string) => { appendFileSync(LOG, x + "\n"); console.log(x); };
const step = (party: string, what: string, res: string, note = "") => appendFileSync(`${R}/logs/steps-bank.csv`, [c.row, store()[`row${row}`] ?? "", what, party, res, JSON.stringify(note).slice(0, 400)].join(",") + "\n");
async function run(b: B, who: string, name: string, args: unknown[]) {
  const r = await b.cmd(name, args); let j: any = {}; try { j = r.json(); } catch { j = { raw: r.body.slice(0, 200) }; }
  const bad = r.statusCode !== 200 || j.error || j.refused;
  appendFileSync(LOG, `${bad ? "  x" : "OK"} ${who} ${name}(${JSON.stringify(args).slice(0, 200)}) → ${r.statusCode} ${bad ? JSON.stringify({ c: j.refused ?? j.error, m: j.reason?.ru ?? j.message }).slice(0, 400) : JSON.stringify(j.result ?? "").slice(0, 80)}\n`);
  if (!bad) { console.log(`OK ${who} ${name}`); step(who, name, "ok"); }
  return { ok: !bad, ...j };
}
const words = { L: (x: any) => x?.ru ?? x?.en, lang: "ru" as const, tx: (en: string, ru?: string) => ru ?? en };
function planOf(v: any, s: any, org: string) {
  const o = v.orgs?.[org]; if (!o) return undefined;
  const team = Object.values(v.people ?? {}).filter((x: any) => x.org === org) as any[]; const p = team.find((x) => !x.left) ?? team[0]; if (!p) return undefined;
  const me = { ws: o.kind === "broker" ? "broker" : o.kind === "bank" ? "bank" : "trade", org: o, person: p, actor: { org, person: p.id }, admin: true, licensed: true, st: v } as any;
  try { return planFor(s, me, Date.now(), words as never); } catch (e) { return { title: `plan throws: ${(e as Error).message.slice(0, 80)}` } as any; }
}
const links: Record<string, B> = {};
async function linkOf(email: string, file: string) {
  const all = ((await (await fetch(`${process.env.BASE}/api/test/mail?to=${encodeURIComponent(email)}&all=1`, { headers: { "x-sila-test": process.env.TEST_ROUTES_SECRET! } })).json()) ?? []) as any[];
  const t = all.map((x) => x.payload?.rendered?.text ?? "").filter((x) => x.includes(file)).map((x) => x.match(/request\/(?:bl\/|bank-set\/)?\?t=([\w-]+)/)?.[1]).filter(Boolean).at(-1);
  if (!t) return undefined;
  if (!links[email] || links[email].link !== t) { try { links[email] = await onLink(t, email); } catch { return undefined; } }
  return links[email];
}
const small = async (b: B, name: string, lines: string[]) => uploadBytes(b, await pdf(lines), name);
(async () => {
  const op = await as(c.opener);
  let file = store()[`row${row}`];
  if (!file) {
    const inv = async (p: any, kind = "exporter") => (await run(op, c.opener, "inviteOrg", [p.name, p.country, p.email, kind])).result;
    const sup = await inv(c.sup); const fwd = c.fwd ? await inv(c.fwd, "forwarder") : undefined;
    const d: any = { ...c.open, exporter: sup, ...(fwd ? { forwarder: fwd } : {}) };
    d.broker = c.open.broker ? ids[c.open.broker] : undefined; if (!d.broker) delete d.broker;
    if (c.client) d.importer = store()[c.client];
    if (Array.isArray(d.products)) d.products = d.codes.map((hs: string) => ({ hs, picks: ((p: string[]) => p.length ? p : ["none"])(codeChoices(hs).filter((x: any) => d.products.includes(x.reg)).map((x: any) => x.key)) })).filter((x: any) => codeChoices(x.hs).length);
    if (c.tryFirst) { const t = await run(op, c.opener, "createShipment", [{ ...d, ...c.tryFirst }]); say(`   tried ${JSON.stringify(c.tryFirst)}: ${t.ok ? "OPENED " + t.result : JSON.stringify(t.refused ?? t.error) + " " + JSON.stringify(t.reason?.ru ?? t.message ?? "")}`); step(c.opener, `createShipment ${JSON.stringify(c.tryFirst)}`, t.ok ? "opened" : "refused", t.reason?.ru ?? t.message ?? ""); if (t.ok) keep(`row${row}-tried`, t.result); }
    const r = await run(op, c.opener, "createShipment", [d]); if (!r.ok) { say(`open refused: ${JSON.stringify(r.reason ?? r.message)}`); return; }
    file = r.result; keep(`row${row}`, file); say(`row${row} opened ${file}`);
  }
  const seats: Record<string, B> = { imp: await as("imp"), brk: await as("brk"), imp2: await as("imp2"), brk2: await as("brk2") };
  const emails: string[] = [c.sup.email, c.bank.email, ...(c.fwd ? [c.fwd.email] : []), ...(c.more ?? [])];
  const seen = new Set<string>(); const n: Record<string, number> = store()[`n${row}`] ?? {};
  for (let round = 0; round < (c.rounds ?? 30); round++) {
    const s0 = await fileOf(op, file); if (!s0) { say("file not visible to opener"); break; }
    // who is who, and their boards
    const who: Record<string, [B, string, "member" | "link"]> = {};
    for (const [k, b] of Object.entries(seats)) if (ids[k]) who[ids[k]] = [b, k, "member"];
    // the bank not on Sila: the importer copies its link from the bank's space and sends it (bank-space.tsx)
    { const v = await state(seats[c.opener]); const rq = (v.requests ?? []).filter((r: any) => r.shipment === file && r.to === s0.bank && r.token && r.state !== "withdrawn").at(-1);
      if (rq && !who[s0.bank]) { try { const b = links[rq.token] ?? (links[rq.token] = await onLink(rq.token, c.bank.email)); who[s0.bank] = [b, "bank", "link"]; } catch (e) { say(`bank link: ${(e as Error).message.slice(0, 100)}`); } } }
    for (const e of emails) { const b = await linkOf(e, file); if (!b) continue; try { const v = await state(b); const me = v.me?.org ?? Object.values(v.orgs ?? {}).find((o: any) => o.email === e)?.id; const org = me ?? (Object.entries(v.orgs ?? {}).find(([, o]: any) => o.email === e)?.[0]); if (org && !who[org]) who[org] = [b, e, "link"]; } catch { /* link without a view */ } }
    let did = 0; keep(`n${row}`, n);
    const boards: string[] = [];
    for (const [org, [b, name]] of Object.entries(who)) {
      let v: any; try { v = await state(b); } catch { continue; } const s = v.shipments?.find((x: any) => x.id === file); if (!s) continue;
      const p: any = planOf(v, s, org); if (!p) continue;
      const line = `${name}: «${String(p.title ?? "").slice(0, 160)}» [${p.tone ?? ""}${p.primary ? ` · ${p.primary.kind}${p.primary.href ? " " + p.primary.href : ""}${p.primary.label ? " «" + String(p.primary.label).slice(0, 60) + "»" : ""}` : ""}]`;
      boards.push(line); const key = `${org}|${p.title}`; if (!seen.has(key)) { seen.add(key); step(name, "plan", "board", `«${p.title}»`); }
    }
    say(`--- round ${round}: ${checklist(s0)} | decl ${s0.declaration?.state} | sets ${(s0.bankSets ?? []).length}`); boards.forEach((x) => say("   " + x));
    const s = s0, partyOf = (org?: string) => (org ? who[org] : undefined);
    const st = await state(op);
    const sets = (st.bankSets ?? []).filter((x: any) => x.shipment === file && !x.replacedBy);
    const allSets = (st.bankSets ?? []).filter((x: any) => x.shipment === file);
    const refusedOnce = allSets.some((x: any) => x.acts?.some((a: any) => a.kind === "discrepant") && (x.waiver || c.noWaiverStep));
    const imp = partyOf(s.importer) ?? (c.client ? partyOf(s.broker) : undefined), brk = partyOf(s.broker ?? s.awaitingBroker), sup = partyOf(s.exporter), bank = partyOf(s.bank);
    // the supplier answers the order; the broker takes the file
    if (sup && !s.orderAnswered) if ((await run(sup[0], sup[1], "answerOrder", [file, true])).ok) did++;
    if (brk && s.awaitingBroker) if ((await run(brk[0], brk[1], "acceptShipment", [file])).ok) did++;
    // the importer's bank: named, asked for the credit or given the collection
    if (imp && !s.bank && (s.payment === "lc" || s.payment === "cad")) if ((await run(imp[0], imp[1], "nameBank", [file, { name: c.bank.name, email: c.bank.email, country: "RU" }])).ok) did++;
    const lc = s.checklist.find((i: any) => i.type === "LC" && !i.question);
    const proforma = s.checklist.find((i: any) => i.type === "PROFORMA" && i.doc);
    if (imp && s.bank && lc && !lc.doc && proforma && lc.owner === s.importer) if ((await run(imp[0], imp[1], "shareWithBank", [file, s.bank, [proforma.doc], [lc.key]])).ok) did++;
    if (bank && s.payment === "cad" && !s.collecting) if ((await run(bank[0], bank[1], "answerCollection", [file, true])).ok) did++;
    // the documents, by whoever owns their row
    for (const d of c.docs) {
      const it = s.checklist.find((i: any) => i.type === d.type && !i.question && (["to_submit", "returned", "asked", "rejected", "needs_correction"].includes(i.state) || ((n[d.type] ?? 0) > 0 && (n[d.type] ?? 0) < d.file.length && i.state === "checked")));
      if (!it || (n[d.type] ?? 0) >= d.file.length) continue;
      if (d.wait && !d.wait(s, sets)) continue;
      if (d.afterRefusal && (n[d.type] ?? 0) > 0 && !refusedOnce) continue;
      if (d.type === "LC" && it.owner !== s.bank) continue;
      const p = partyOf(it.owner) ?? (c.client && it.owner === s.importer ? partyOf(s.broker) : undefined); if (!p) { if (round % 5 === 0) say(`   ${d.type} owed by ${it.owner}: no seat or link`); continue; }
      (globalThis as any).RESEND = (n[d.type] ?? 0) > 0 && it.state === "checked";
      const f = packFile(P + c.dir, d.file[n[d.type] ?? 0]);
      const fx = d.fixes?.[n[d.type] ?? 0] ?? d.fix ?? ((e: any) => e); let extra = d.extra;
      const fix = (e: any) => { const o = fx(e); if (extra?.dates?.etd === "read") extra = { ...extra, dates: { ...extra.dates, etd: o.onBoard ?? o.date } }; if (extra?.containers === "") { const { containers, ...rest } = extra; extra = rest; } return o; };
      const x = await sendRead(p[0], file, d.type, f, p[2], `r${row}`, fix, () => extra);
      const ok = x && !x.error && !x.refused; step(p[1], `submit ${d.type} ${f.split("/").pop()}`, ok ? "ok" : (x?.refused ?? x?.error ?? "none"), x?.reason?.ru ?? x?.message ?? "");
      say(`   ${ok ? "OK" : "x "} ${p[1]} submit ${d.type} ${f.split("/").pop()} ${ok ? "" : JSON.stringify(x?.reason?.ru ?? x?.message ?? "").slice(0, 200)}`);
      if (ok) { n[d.type] = (n[d.type] ?? 0) + 1; did++; }
    }
    // the seller's collection instruction, and its presentation
    if (sup && s.payment === "cad") {
      const f = await small(sup[0], "Collection instruction.pdf", ["COLLECTION INSTRUCTION", `URC 522 · D/${s.collection === "da" ? "A" : "P"} · file ${file}`]);
      if ((await run(sup[0], sup[1], "setCollectionTerms", [file, { file: f, charges: "drawee", protest: false, onUnpaid: "hold", ...(s.collection === "da" ? { tenor: { days: 60, from: "sight" } } : {}) }])).ok) did++;
    }
    if (sup && (s.payment === "lc" || s.payment === "cad") && !(c.amendFirst && !n.answered) && (!sets.length || sets.every((x: any) => x.acts?.at(-1)?.kind === "discrepant" && x.waiver && !x.waiver.waive))) {
      try { const v = await state(sup[0]); const sv = v.shipments.find((x: any) => x.id === file); const f = againstTerms(v, sv).filter((r: any) => r.ok === false); if (f.length) { say(`   seller's pre-check: ${JSON.stringify(f.map((r: any) => r.detail?.ru ?? r.detail)).slice(0, 400)}`); step(sup[1], "pre-check", "finding", f.map((r: any) => r.detail?.ru).join(" | ")); } } catch (e) { say(`   pre-check throws ${(e as Error).message.slice(0, 80)}`); }
      if ((await run(sup[0], sup[1], "presentAsTheyAre", [file])).ok) did++; }
    for (const set of sets) {
      if (sup && set.org === s.exporter && !set.originalsSent) if ((await run(sup[0], sup[1], "sendSetOriginals", [file, set.id, "DHL Express", `DHL-S${row}${round}`])).ok) did++;
      if (bank && set.to === s.bank) {
        if (!set.received) if ((await run(bank[0], bank[1], "receiveOriginals", [file, set.id, `BNK-IN-${row}${round}`])).ok) did++;
        const due = dueFrom(st, set);
        if ((await run(bank[0], bank[1], "sendAdvice", [file, set.id, c.advice ? await upload(bank[0], packFile(P + c.dir, c.advice)) : await small(bank[0], "Bank advice.pdf", ["BANK ADVICE", `file ${file}`]), { number: `BNK-ADV-${row}${round}`, currency: (due?.currency ?? s.currency ?? "USD").toUpperCase(), total: due?.total ?? c.open.value }])).ok) did++;
        const last = set.acts?.at(-1);
        if (last?.kind === "discrepant" && !set.waiver) { if (imp && c.waive !== undefined && (await run(imp[0], imp[1], "answerWaiver", [file, set.id, c.waive])).ok) did++; continue; }
        if (last?.kind === "discrepant" && set.waiver && !set.waiver.waive) continue;
        const next = nextActs(s, set, st.bankSets); const ask = importerAsk(s, set);
        // a collection's documents are only presented: the importer refuses once, the bank records it unpaid, the seller
        // instructs it to hold them, and the importer accepts after all (URC 522 Art. 26 c)
        if (imp && ask && c.refuseFirst && !n.refused) { if ((await run(imp[0], imp[1], "refuseCollection", [file, set.id, "Цена выше согласованной"])).ok) { n.refused = 1; did++; } continue; }
        if (set.drawee && !set.drawee.pay && next.includes("unpaid") && !set.acts?.some((a: any) => a.kind === "unpaid")) { if ((await run(bank[0], bank[1], "recordBankAct", [file, set.id, "unpaid", `BNK-U-${row}`, "Плательщик отказал в акцепте", [], {}])).ok) did++; continue; }
        if (sup && set.acts?.some((a: any) => a.kind === "unpaid") && !set.instruction) { if ((await run(sup[0], sup[1], "instructCollection", [file, set.id, "hold", "Храните документы: покупатель еще может акцептовать"])).ok) did++; continue; }
        if (imp && ask) if ((await run(imp[0], imp[1], "honourCollection", [file, set.id])).ok) did++;
        // a credit's documents are examined: the planted defect refused once, holding the documents for corrected ones
        if (s.payment === "lc" && next.includes("discrepant") && c.discrepancy && !n.discrepant) { if ((await run(bank[0], bank[1], "recordBankAct", [file, set.id, "discrepant", `BNK-R-${row}`, c.discrepancy, [], { disposal: "holding" }])).ok) { n.discrepant = 1; did++; continue; } }
        const pick = next.find((k: string) => ["complying", "released", "accepted", "remitted", "paid"].includes(k));
        if (pick) step("bank", `acts offered: ${next.join("/")}`, "board");
        if (pick) { const extra = pick === "accepted" ? { maturity: maturityFrom(st, s, new Date().toISOString()) ?? new Date(Date.now() + 60 * 86400000).toISOString() } : {}; if ((await run(bank[0], bank[1], "recordBankAct", [file, set.id, pick, `BNK-${pick.slice(0, 3).toUpperCase()}-${row}${round}`, "", [], extra])).ok) did++; }
      }
    }
    if (bank && s.bankHold && !s.bankHold.released) if ((await run(bank[0], bank[1], "releaseGoods", [file, `BNK-G-${row}`])).ok) did++;
    // the originals of the bill to the importer where no bank holds them; dates; the declaration
    if (!s.eta && s.checklist.some((i: any) => ["BL", "AWB", "CIM", "FBL", "SWB"].includes(i.type) && i.doc) && imp) if ((await run(imp[0], imp[1], "updateDates", [file, undefined, today()])).ok) did++;
    const bankDone = !(s.payment === "lc" || s.payment === "cad") || !!s.bankSettled || allSets.some((x: any) => ["released", "remitted", "paid", "returned", "delivered", ...(c.doneAt ?? [])].includes(x.acts?.at(-1)?.kind));
    if (brk) {
      const k = brk[0], nm = brk[1];
      if (s.declaration?.state === "not_ready" || !s.declaration?.state) if ((await run(k, nm, "prepareDeclaration", [file])).ok) did++;
      if (c.boxes && s.declaration?.state === "draft") await run(k, nm, "stateDeclarationBoxes", [file, c.boxes, null]);
      if (s.declaration?.state === "draft") if ((await run(k, nm, "approveDeclaration", [file])).ok) did++;
      if (s.declaration?.state === "approved" && !(c.fileAfterBank && !bankDone)) if ((await run(k, nm, "recordFiled", [file, c.dtNo])).ok) did++;
      if (s.declaration?.state === "filed" && !s.declaration?.release) for (const w of [brk, imp]) if (w && !c.releaseWaits?.(s, allSets) && (await run(w[0], w[1], "recordRelease", [file, { on: today() }])).ok) { did++; break; }
    }
    if (c.extraRound) did += await c.extraRound({ s, sets, st, who, run, file, round, n, imp, bank, sup, sendRead, packFile, P, say, step });
    if (s.declaration?.release && bankDone) { say(`row${row}: released, bank done`); break; }
    if (!did) { say(`row${row}: nothing moved in round ${round}`); break; }
  }
  const s = await fileOf(op, file);
  writeFileSync(`${R}/logs/row${row}-file.json`, JSON.stringify({ s, sets: ((await state(op)).bankSets ?? []).filter((x: any) => x.shipment === file) }, null, 1));
  say(`row${row} final: ${checklist(s)} | decl ${s.declaration?.state} release ${JSON.stringify(s.declaration?.release ?? null)}`);
  say(`row${row} checks: ${JSON.stringify((s.checks ?? []).filter((x: any) => x.state !== "pass").map((x: any) => [x.key, x.state, (x.detail?.ru ?? "").slice(0, 200)]))}`);
})().catch((e) => { console.error(e); process.exit(1); });
