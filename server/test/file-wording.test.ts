import { writeFileSync } from "node:fs";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS, type Entered, type NewShipment } from "@core/actions";
import { FORM } from "./form";
import { bankCalls, heldForCredit } from "@core/bank";
import { docOn } from "@core/catalog";
import { fromFiling, gateOf, isActionable, isOpen } from "@core/engine";
import { resetEnv, setEnv } from "@core/env";
import { planFor } from "@core/plan";
import { approveBlockers, prepareBlockers, submitBlockers } from "@core/procedure";
import { stepDetail, stepsOf, stepTitle } from "@core/process";
import { titleNext } from "@core/parties";
import { seed } from "@core/seed";
import type { BlKind, Mode, Payment, Shipment, State } from "@core/types";
import type { Bi } from "../../web/src/lib/i18n";
import { viewFor } from "@core/view";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// What the importer chose when it opened the file (how the goods travel, the bill agreed by sea, how they are paid, the
// terms) is what every text on the file follows, for every party: a sea waybill is never called a bill of lading, an
// air or road file speaks of no vessel, a file paid on open account of no credit. Every kind of file is walked from
// opening to the declaration, and every text each party is shown on the way is read against what the file is.

const DAY = 86_400_000;
const AT = Date.parse("2026-10-01T09:00:00.000Z");
const iso = (t: number) => new Date(t).toISOString();
const EN = { L: (b: Bi) => b.en, lang: "en" as const, tx: (en: string) => en };
const AR = { L: (b: Bi) => b.ar, lang: "ar" as const, tx: (_en: string, ar: string) => ar };
const LAMPS = "9405420039", SALMON = "0303120000";

type Config = { mode: Mode; billKind?: BlKind; payment: Payment; collection?: "dp" | "da"; incoterm: string; forwarder?: string };
const PAYS: { payment: Payment; collection?: "dp" | "da" }[] = [{ payment: "lc" }, { payment: "cad", collection: "dp" }, { payment: "cad", collection: "da" }, { payment: "open" }, { payment: "advance" }];
const CONFIGS: Config[] = [
  ...(["paper", "ebl", "swb"] as BlKind[]).flatMap((billKind) => PAYS.flatMap((p) => [
    { mode: "sea" as Mode, billKind, ...p, incoterm: "CIF Saint Petersburg" },
    { mode: "sea" as Mode, billKind, ...p, incoterm: "CFR Saint Petersburg" },
    { mode: "sea" as Mode, billKind, ...p, incoterm: "FOB Ningbo", forwarder: "severput" },
  ])),
  ...PAYS.flatMap((p) => [
    { mode: "air" as Mode, ...p, incoterm: "CPT Moscow" },
    { mode: "air" as Mode, ...p, incoterm: "CIP Russia" },
    { mode: "air" as Mode, ...p, incoterm: "FCA Shanghai", forwarder: "severput" },
    { mode: "land" as Mode, ...p, incoterm: "DAP Pogranichny" },
    { mode: "land" as Mode, ...p, incoterm: "EXW Riyadh", forwarder: "severput" },
  ]),
];
const nameOf = (c: Config) => [c.mode, c.billKind, c.payment === "cad" ? `cad-${c.collection}` : c.payment, c.incoterm.split(" ")[0], c.forwarder ? "forwarder" : ""].filter(Boolean).join(", ");

/** What a file must never say, by what it is. Each pattern is matched against every English and Arabic text. */
function forbidden(c: Config): { why: string; re: RegExp }[] {
  const out: { why: string; re: RegExp }[] = [];
  const credit = c.payment === "lc", collection = c.payment === "cad", banks = credit || collection;
  if (c.mode !== "sea") out.push(
    { why: `a ${c.mode} file has no bill of lading`, re: /bill of lading|\bB\/L\b|\beBL\b|sea waybill|سند الشحن|سند شحن|مستند الشحن البحري|مستند شحن بحري/i },
    { why: `a ${c.mode} file has no vessel or shipping line`, re: /\bvessel\b|shipping line|shipping agent|السفينة|الخط الملاحي|الوكيل الملاحي/i },
  );
  if (c.mode !== "air") out.push({ why: `a ${c.mode} file has no flight or air waybill`, re: /air waybill|\bflight\b|\bairline\b|وثيقة الشحن الجوي|الرحلة الجوية|شركة الطيران/i });
  if (c.mode !== "land") out.push({ why: `a ${c.mode} file has no truck or road consignment note`, re: /\btruck\b|road consignment|\bCMR\b|الشاحنة|سند النقل البري/i });
  if (c.mode === "sea" && c.billKind === "swb") out.push(
    { why: "a sea waybill is not a bill of lading", re: /bill of lading|\bB\/L\b|\beBL\b|سند الشحن|سند شحن/i },
    // (under a credit or a collection the bank still takes the originals of the documents: UCP 600 Art. 17(a), URC 522)
    { why: "a sea waybill passes no title: nothing endorsed or surrendered", re: banks ? /endors|surrender|full set|ظهّر|مظهّر|تظهير/i : /endors|surrender|\boriginals\b|full set|ظهّر|مظهّر|تظهير|الأصول/i },
  );
  if (c.mode === "sea" && c.billKind === "paper") out.push({ why: "a paper bill is no eBL", re: /\beBL\b|سند الشحن الإلكتروني|سند شحن إلكتروني/i });
  if (c.mode === "sea" && c.billKind === "ebl") out.push({ why: "an eBL has no paper originals", re: /original bill|\boriginals\b|by courier|full set|أصل سند الشحن|الأصول|البريد السريع/i });
  if (!credit) out.push({ why: "no letter of credit on this file", re: /letter of credit|\bthe credit\b|credit's|under (the|a) credit|beneficiary|الاعتماد المستندي|بموجب الاعتماد|المستفيد/i });
  if (!collection) out.push({ why: "no collection on this file", re: /documentary collection|for collection|the collection\b|documents against (payment|acceptance)|التحصيل المستندي|للتحصيل|مستندات التحصيل/i });
  // (paid in advance, the importer pays through its own bank: named only as the payer's, never as a party on the file)
  if (!banks) out.push({ why: "no bank on this file", re: c.payment === "advance" ? /(?<!\b(?:your|its|their) )\bbanks?\b(?! transfer)|البنك|البنوك/i : /\bbank\b|\bbanks\b|البنك|البنوك/i });
  // (the airline's cargo agent is "وكيل الشحن (الجوي) لشركة الطيران": no forwarder)
  if (!c.forwarder) out.push({ why: "no forwarder on this file", re: /\bforwarder\b|وكيل الشحن(?! الجوي لشركة| لشركة الطيران)/i });
  return out;
}

let st: State;
let now = AT;
const imp = { org: "gorizont", person: "p-sokolova" };
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const personOf = (org: string) => Object.values(st.people).find((p) => p.org === org && !p.left)!;
const actor = (org: string) => ({ org, person: personOf(org).id });
const meFor = (org: string, v: State) => {
  const o = v.orgs[org];
  const ws = o.kind === "broker" ? "broker" : o.kind === "customs" ? "customs" : o.kind === "agency" ? "agency" : "trade";
  const p = Object.values(v.people).find((x) => x.org === org)!;
  return { ws, org: o, person: p, actor: { org, person: p.id }, admin: true, licensed: true, st: v } as unknown as Parameters<typeof planFor>[1];
};

/** What a document's sender states on it. */
function entered(s: Shipment, type: string, n: number): Entered {
  const lines = s.lines.map((l) => ({ ...l, desc: l.desc ?? { en: "Goods", ar: "بضاعة" }, qty: l.qty || 100, unit: l.unit || "kg", unitPrice: l.unitPrice || 10, value: (l.qty || 100) * (l.unitPrice || 10), netKg: l.netKg || 100, grossKg: l.grossKg || 110, packages: l.packages || 10, origin: l.origin || s.origin.country }));
  const base: Entered = { number: `${type}-${n}`, date: iso(now).slice(0, 10) } as Entered;
  if (type === "INV" || type === "PROFORMA") return { ...base, currency: "USD", incoterm: s.incoterm, lines } as Entered;
  if (type === "PL") return { ...base, lines } as Entered;
  if (["BL", "EBL", "SWB", "AWB", "CMR"].includes(type)) {
    const banks = s.payment === "lc" || s.payment === "cad";
    const order = (type === "BL" || type === "EBL") && s.billKind !== "swb";
    const consignee = banks ? (order ? s.exporter : s.bank ?? s.importer) : s.importer;
    const place = s.mode === "air" ? "Sheremetyevo Airport" : s.mode === "land" ? "Pogranichny" : "Big Port of Saint Petersburg";
    return { ...base, consignee, onBoard: iso(now).slice(0, 10), packages: lines.reduce((a, l) => a + l.packages, 0), grossKg: lines.reduce((a, l) => a + l.grossKg, 0), pod: place, pol: "Origin" } as Entered;
  }
  if (type === "LC") return { ...base, currency: "USD", total: 1_000_000, latestShipment: iso(now + 30 * DAY).slice(0, 10), validUntil: iso(now + 60 * DAY).slice(0, 10), availableWith: "Any bank" } as Entered;
  return base;
}

/** An eBL's title, carried as the parties carry it: each holder passes it to the next on the file's path (a bank, to
 * the importer once the goods have arrived), and the importer surrenders it for the delivery order. */
function walkTitle(id: string, n: number): string | undefined {
  const s = file(id);
  const e = s.docs.map((d) => st.docs[d]).find((d) => d?.ebl?.state === "active");
  if (!e?.ebl) return;
  const arrived = now >= Date.parse(s.eta ?? iso(now));
  try {
    if (e.ebl.holder === s.importer) {
      if (!arrived || !s.checklist.some((i) => i.type === "DO" && isOpen(i))) return;
      COMMANDS.surrenderEbl(st, actor(s.importer), id, e.id);
      // accepted by the agent or the line it went to
      const to = st.docs[e.id].ebl!.ask!.to;
      COMMANDS.answerSurrender(st, actor(to), id, e.id, true);
      return "eBL surrendered";
    }
    const to = titleNext(st, s, e.ebl, e.consignee).find((x) => x.expected)?.to;
    if (!to || (st.orgs[e.ebl.holder]?.kind === "bank" && to === s.importer && !arrived)) return;
    COMMANDS.transferEbl(st, actor(e.ebl.holder), id, e.id, to, `T-${n}`, "", true, iso(now + 60 * DAY));
    return "eBL passed on";
  } catch { return; }
}

/** An eBL is issued in Sila, never uploaded: the supplier names the line where the bill is its own, the line or
 * forwarder drafts it, the supplier approves the draft, and it is issued to the supplier. */
function issueEbl(id: string, key: string, n: number) {
  const s = file(id);
  if (file(id).checklist.find((i) => i.key === key)!.owner === s.exporter) COMMANDS.askLine(st, actor(s.exporter), id, "pearl");
  const by = actor(file(id).checklist.find((i) => i.key === key)!.owner);
  COMMANDS.startBl(st, by, id, "form");
  COMMANDS.saveBl(st, by, id, { number: `EBL-${n}`, booking: `BK-${n}`, vessel: "MSC Aurora", voyage: "V1", pol: "Origin", onBoard: iso(now), eta: iso(now + 20 * DAY),
    goods: [{ desc: "Goods", packages: 10, kind: "cartons", grossKg: 110, cbm: 2, hs: s.lines[0]?.hs.slice(0, 6) ?? "940542" }], containers: [{ no: "TCLU1234568", seal: "S1" }] });
  COMMANDS.sendBlForCheck(st, by, id);
  COMMANDS.answerBl(st, actor(s.exporter), id, true);
  COMMANDS.issueBl(st, by, id, "ebl", true);
}

function send(id: string, key: string, n: number) {
  const s = file(id), it = s.checklist.find((i) => i.key === key)!;
  if ((it.type === "BL" || it.type === "EBL") && s.billKind === "ebl") return issueEbl(id, key, n);
  const o = st.orgs[it.owner];
  FORM.submitDocument(st, actor(it.owner), id, key, { name: `${it.type}.pdf`, size: 1000, sha256: n.toString(16).padStart(64, "0") }, o.member ? "member" : "link", undefined, entered(s, it.type, n));
}

/** Every text the file shows each of its parties now, with where it is shown. */
function texts(id: string, where: string): { where: string; en: string; ar: string }[] {
  const s = file(id), out: { where: string; en: string; ar: string }[] = [];
  const add = (w: string, b?: Bi) => { if (b && (b.en || b.ar)) out.push({ where: `${where} · ${w}`, en: b.en, ar: b.ar }); };
  const parties = [s.importer, s.exporter, s.broker, s.forwarder, s.agent, s.line, s.bank, "fts"].filter((x): x is string => !!x && !!st.orgs[x]);
  for (const org of new Set(parties)) {
    const v = viewFor(st, org), x = v.shipments.find((y) => y.id === id);
    if (!x) continue;
    const me = meFor(org, v);
    if (st.orgs[org].kind !== "customs") {
      const pe = planFor(x, me, now, EN as never), pa = planFor(x, me, now, AR as never);
      add(`${org} plan title`, { en: pe.title, ar: pa.title });
      add(`${org} plan body`, { en: pe.body, ar: pa.body });
      for (const k of ["primary", "secondary"] as const) if (pe[k] && "label" in pe[k]! && pa[k] && "label" in pa[k]!) add(`${org} plan ${k}`, { en: (pe[k] as { label: string }).label, ar: (pa[k] as { label: string }).label });
    }
    for (const i of x.checklist) { add(`${org} row`, i.label); add(`${org} row reason`, i.reason); }
    for (const e of x.events) add(`${org} event`, e.action);
    for (const c of x.checks ?? []) { add(`${org} check`, c.label); add(`${org} check detail`, c.detail); }
    for (const step of stepsOf(x, now)) { add(`${org} step`, stepTitle(x, step.key)); add(`${org} step detail`, stepDetail(x, step.key)); }
    for (const d of x.docs) if (v.docs[d]) add(`${org} document`, docOn(x, v.docs[d].type));
    for (const n of v.notices.filter((y) => y.org === org && y.href.includes(id))) { add(`${org} notice`, n.title); add(`${org} notice body`, n.body); }
    for (const i of x.checklist.filter((y) => y.owner === org && isOpen(y))) for (const bl of submitBlockers(v, x, actor(org), i)) add(`${org} refusal`, bl.reason);
  }
  if (s.broker) for (const bl of [...prepareBlockers(st, s, actor(s.broker)), ...approveBlockers(st, s, actor(s.broker))]) add("broker refusal", bl.reason);
  if (s.bank) for (const t of bankCalls(st, s)) add("bank call", docOn(s, t));
  return out;
}

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); now = AT; setEnv({ fabricate: false, now: () => now }); st = seed(iso(AT)); st.orgs.severny.verified = "verified"; });

const hits: string[] = [];
describe("every text on a file follows what the file is", () => {
  for (const c of CONFIGS) it(nameOf(c), () => {
    const id = COMMANDS.createShipment(st, imp, { share: true, broker: "tpartner", exporter: "ningbo", currency: "USD", country: c.mode === "land" ? "SA" : "CN",
      codes: [c.mode === "air" ? SALMON : LAMPS], post: c.mode === "air" ? "airport" : c.mode === "land" ? "pogranichny" : "spb", ...c,
      etd: iso(AT + 10 * DAY), eta: iso(AT + (c.mode === "sea" ? 30 : c.mode === "air" ? 12 : 14) * DAY) } as NewShipment) as string;
    const seen: { where: string; en: string; ar: string }[] = [...texts(id, "opened")];
    // a collection goes through the importer's bank, which the importer names; by sea the shipping agent at Saint Petersburg is
    // named when no forwarder delivers (by air and road, the forwarder or the carrier itself)
    if (c.payment === "cad") { COMMANDS.nameBank(st, imp, id, "severny"); seen.push(...texts(id, "bank named")); }
    if (c.mode === "sea" && !c.forwarder) { COMMANDS.correctDetails(st, imp, id, { agent: "gma" }); seen.push(...texts(id, "agent named")); }
    let n = 1;
    for (let round = 0; round < 60; round++) {
      const s = file(id);
      const lc = s.checklist.find((i) => i.type === "LC" && isOpen(i));
      const pf = s.checklist.find((i) => i.type === "PROFORMA");
      if (lc && (!pf || pf.doc)) {
        if (!s.bank) COMMANDS.shareWithBank(st, imp, id, "severny", pf?.doc ? [pf.doc] : [], [lc.key]);
        const it = file(id).checklist.find((i) => i.type === "LC")!;
        FORM.submitDocument(st, actor("severny"), id, it.key, { name: "lc.pdf", size: 1000, sha256: "ab".repeat(32) }, "link", undefined, entered(file(id), "LC", n++));
        seen.push(...texts(id, "credit issued"));
        continue;
      }
      const t = walkTitle(id, n++);
      if (t) { seen.push(...texts(id, t)); continue; }
      const next = s.checklist.filter((i) => isOpen(i) && i.state === "to_submit" && i.owner !== "fts" && isActionable(i, s, now) && !heldForCredit(st, s, i)
        && i.type !== "MANDATE" && i.type !== "LC" && gateOf(i) !== "release" && !fromFiling(i));
      if (!next.length) {
        if (now < Date.parse(s.eta ?? iso(now))) { now = Date.parse(s.eta!) + DAY; seen.push(...texts(id, "arrived")); continue; }
        if (s.bankHold && !s.bankHold.released && !s.docs.some((d) => st.docs[d]?.ebl)) { COMMANDS.releaseGoods(st, actor(s.bankHold.bank), id, `REL-${n++}`); seen.push(...texts(id, "bank released")); continue; }
        break;
      }
      const it = next[0];
      try { send(id, it.key, n++); } catch { it.state = "checked"; }
      seen.push(...texts(id, `after ${it.type}`));
    }
    try { COMMANDS.prepareDeclaration(st, { org: "tpartner", person: "p-orlov" }, id); seen.push(...texts(id, "prepared")); } catch { /* the scenario test walks the declaration */ }
    try { COMMANDS.approveDeclaration(st, { org: "tpartner", person: "p-orlov" }, id); seen.push(...texts(id, "approved")); } catch { /* as above */ }
    const problems = new Set<string>();
    // the seller insures and gives the buyer the certificate only where the terms make it (Incoterms 2020 CIF and CIP, A5)
    const insured = file(id).checklist.some((i) => i.type === "INSCERT");
    if (insured !== /^(CIF|CIP)\b/.test(c.incoterm)) problems.add(`insurance certificate ${insured ? "asked" : "not asked"} under ${c.incoterm.split(" ")[0]}`);
    for (const f of forbidden(c)) for (const t of seen) {
      const shown = f.re.test(t.en) ? t.en : f.re.test(t.ar) ? t.ar : undefined;
      if (shown) problems.add(`${f.why}: ${t.where.replace(/^[^·]*· /, "")}: "${shown}"`);
    }
    hits.push(...[...problems].map((p) => `${nameOf(c)} | ${p}`));
    expect([...problems]).toEqual([]);
  });
});

// a list of every hit across the kinds of file, for reading them together (FILE_WORDING_OUT=path)
if (process.env.FILE_WORDING_OUT) describe("report", () => it("writes", () => writeFileSync(process.env.FILE_WORDING_OUT!, hits.join("\n"))));
