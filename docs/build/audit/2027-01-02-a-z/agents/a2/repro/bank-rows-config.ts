// the bank rows (4, 5, 11, 18, 21): credits and collections, each party acting from its seat or its link
const L = (codes: string[], origin = "CN") => (e: any) => { (e.lines ?? []).forEach((l: any, i: number) => { if (!l.hs || l.hs.length < 10) l.hs = codes[Math.min(i, codes.length - 1)]; if (!l.origin) l.origin = origin; }); e.lines = (e.lines ?? []).filter((l: any) => l.desc?.en || l.desc?.ru); return e; };
const at = (pol: string, pod: string) => (e: any) => ({ ...e, polCode: pol, podCode: pod });
const lines = (xs: any[]) => (e: any) => ({ ...e, lines: e.lines?.length && e.lines.every((l: any) => l.hs?.length >= 6) ? e.lines : xs });
const dates = (eta = 0, more: any = {}) => ({ dates: { etd: "read", eta: new Date(Date.now() + eta * 86400000).toISOString().slice(0, 10) }, ...more });
const credit = (e: any, more: any = {}) => ({ ...e, availableBy: e.availableBy ?? "payment", rules: e.rules ?? "UCP LATEST VERSION", validUntil: e.validUntil ?? "2027-02-28", latestShipment: e.latestShipment ?? "2026-12-31", ...more });
// the credit's amendment: asked by the applicant, declined by the bank, asked again, issued, accepted by the beneficiary
async function amend(x: any) {
  const { s, st, run, file, n, imp, bank, sup, sendRead, packFile, P, say, step } = x;
  const lc = s.checklist.find((i: any) => i.type === "LC" && !i.question); const doc = lc?.doc ? st.docs[lc.doc] : undefined;
  if (!lc || !doc || !imp || !bank) return 0;
  if (!n.ask1 && st.orgs[doc.submittedBy]?.kind === "bank") { const r = await run(imp[0], imp[1], "returnItem", [file, lc.key, { en: "Extend the latest shipment date by two weeks", ru: "Продлите последнюю дату отгрузки на две недели" }]); if (r.ok) { n.ask1 = 1; return 1; } say(`   amend ask: ${JSON.stringify(r.reason?.ru ?? r.message)}`); return 0; }
  if (n.ask1 && !n.declined && lc.amendAsked) { const r = await run(bank[0], bank[1], "declineAmendment", [file, lc.key, "BNK-AD-11", "Новая дата выходит за срок кредитной линии приказодателя"]); if (r.ok) { n.declined = 1; return 1; } return 0; }
  if (n.declined && !n.ask2 && !lc.amendAsked) { const r = await run(imp[0], imp[1], "returnItem", [file, lc.key, { en: "Extend the latest shipment date by one week", ru: "Продлите последнюю дату отгрузки на одну неделю" }]); if (r.ok) { n.ask2 = 1; return 1; } say(`   amend ask 2: ${JSON.stringify(r.reason?.ru ?? r.message)}`); return 0; }
  if (n.ask2 && !n.issued && lc.amendAsked) { (globalThis as any).RESEND = true; const y = await sendRead(bank[0], file, "LC", packFile(P + x.c.dir, "02"), "link", `r${x.c.row}`, (e: any) => ({ ...e, amendment: "1", latestShipment: x.c.amendTo ?? "2027-01-07", cover: e.cover ?? 110, rules: e.rules ?? "UCP LATEST VERSION", availableBy: e.availableBy ?? "payment", validUntil: e.validUntil ?? "2027-02-28" }));
    const ok = y && !y.error && !y.refused; step("bank", "submit LC amendment 1", ok ? "ok" : (y?.refused ?? y?.error), y?.reason?.ru ?? y?.message ?? ""); if (ok) { n.issued = 1; return 1; } say(`   amendment: ${JSON.stringify(y?.reason?.ru ?? y?.message)}`); return 0; }
  const pending = s.docs.map((d: string) => st.docs[d]).find((d: any) => d?.type === "LC" && d.amendment?.state === "pending");
  if (pending && sup) { const r = await run(sup[0], sup[1], "answerAmendment", [file, pending.id, true]); if (r.ok) n.answered = 1; return r.ok ? 1 : 0; }
  return 0;
}
export const ROWS3: Record<string, any> = {
  "18": { row: 18, dir: "user-6-10/7-svetilniki-more-zhd-tranzit-fbl-akkreditiv", opener: "imp2", advice: "07", fileAfterBank: true, amendFirst: true, amendTo: "2026-12-17",
    sup: { name: "Ningbo Everbright Lighting Co., Ltd.", country: "CN", email: "t3-r18-supplier@t3.az.test" }, fwd: { name: "ООО «Т3 Невский Экспедитор»", country: "RU", email: "t3-r18-forwarder@t3.az.test" },
    bank: { name: "Банк ВТБ (ПАО)", email: "t3-r18-bank@t3.az.test" },
    open: { mode: "sea", country: "CN", post: "moscow_rail", broker: "brk2", currency: "USD", incoterm: "FCA", codes: ["9405420039", "8539520009"], value: 130860, share: true, payment: "lc", billKind: "paper", autoRelease: true }, tryFirst: { mode: "rail", multimodal: true, billKind: undefined },
    dtNo: "10132150/020127/3100018", boxes: { entryPost: "10216100" }, extraRound: (x: any) => amend({ ...x, c: ROWS3["18"] }),
    docs: [{ type: "PROFORMA", file: ["01"], fix: L(["9405420039", "8539520009"]) }, { type: "LC", file: ["02"], fix: (e: any) => credit(e), wait: (s: any) => !!s.bank },
      { type: "INV", file: ["03"], fix: L(["9405420039", "8539520009"]) }, { type: "PL", file: ["04"], fix: L(["9405420039", "8539520009"]) },
      { type: "FBL", file: ["05"], fix: at("CNNGB", "RUMOW"), extra: dates(0) }, { type: "BL", file: ["05"], fix: at("CNNGB", "RULED"), extra: dates(0) }, { type: "FREIGHT", file: ["06"] },
      { type: "CONTRACT", file: ["08"], fix: (e: any) => ({ ...e, unk: e.unk ?? "26101259/3291/0000/2/1" }) }, { type: "COC", file: ["09"] }, { type: "DOCONF", file: ["91"], fix: (e: any) => ({ ...e, number: "ЕАЭС N RU Д-CN.РА01.В.55188/26", date: "2026-12-20", validUntil: "2031-12-19", regs: "ТР ЕАЭС 037/2016" }) },
      { type: "ENTRYDECL", file: ["10"], fix: (e: any) => ({ ...e, number: e.number ?? "10216100/311226/0052417", issuingBody: e.issuingBody ?? e.customsOffice, customsOffice: undefined }) }, { type: "DO", file: ["92"], fix: (e: any) => ({ ...e, number: e.number ?? "DO-NEV-27-0007" }) }] },
  "21": { row: 21, dir: "demo-3/2-polietilen-more-akkreditiv-konosament", opener: "brk2", client: "client21", advice: "08", fileAfterBank: true, waive: false,
    discrepancy: "Инвойс ссылается на аккредитив SKB-ILC-26-001970 вместо SKB-ILC-26-001907 (UCP 600, ст. 14 d)",
    sup: { name: "Jebel Ali Distribution FZE", country: "AE", email: "t3-r21-supplier@t3.az.test" },
    bank: { name: "ПАО Сбербанк", email: "t3-r21-bank@t3.az.test" },
    open: { mode: "sea", country: "AE", post: "spb", currency: "USD", incoterm: "CIF", codes: ["3901101000", "3901209009"], value: 58410, share: true, payment: "lc", billKind: "paper", autoRelease: true },
    dtNo: "10228020/020127/3100021",
    docs: [{ type: "PROFORMA", file: ["01"], fix: L(["3901101000", "3901209009"], "AE") }, { type: "LC", file: ["02"], fix: (e: any) => credit(e), wait: (s: any) => !!s.bank },
      { type: "INV", file: ["03 Commercial invoice (ОШИБКА", "03 Commercial invoice (исправлено"], afterRefusal: true, fix: L(["3901101000", "3901209009"], "AE") }, { type: "PL", file: ["04"], fix: L(["3901101000", "3901209009"], "AE") },
      { type: "INSCERT", file: ["05"] }, { type: "COO", file: ["06"], fix: L(["3901101000", "3901209009"], "AE") }, { type: "BL", file: ["07"], fix: at("AEJEA", "RULED"), extra: dates(0) },
      { type: "CONTRACT", file: ["09"] }, { type: "DO", file: ["10"] }] },
  "11": { row: 11, dir: "ru-11-16/11-funduk-more-akkreditiv-ebl", opener: "imp", advice: "09", fileAfterBank: true, tryFirst: { billKind: "ebl" },
    sup: { name: "Karadeniz Fındık İhracat A.Ş.", country: "TR", email: "t3-r11-supplier@t3.az.test" },
    bank: { name: "ПАО «Банк «Санкт-Петербург»", email: "t3-r11-bank@t3.az.test" },
    open: { mode: "sea", country: "TR", post: "novorossiysk", broker: "brk", currency: "USD", incoterm: "CIF", codes: ["0802220000"], value: 336000, share: true, payment: "lc", billKind: "paper", autoRelease: true },
    dtNo: "10323020/020127/3100011", extraRound: (x: any) => amend({ ...x, c: ROWS3["11"] }),
    docs: [{ type: "PROFORMA", file: ["01"], fix: L(["0802220000"], "TR") }, { type: "LC", file: ["02"], fix: (e: any) => credit(e, { cover: e.cover ?? 110 }), wait: (s: any) => !!s.bank },
      { type: "INV", file: ["03"], fix: L(["0802220000"], "TR") }, { type: "PL", file: ["04"], fix: L(["0802220000"], "TR") }, { type: "PHYTO", file: ["05"], fix: L(["0802220000"], "TR") },
      { type: "INSCERT", file: ["06 Insurance certificate (ОШИБКА", "06 Insurance certificate (исправлено"] }, { type: "BL", file: ["07"], fix: at("TRGIR", "RUNVS"), extra: dates(0) },
      { type: "CONTRACT", file: ["08"] }, { type: "COO", file: ["93"], fix: (e: any) => ({ ...e, number: e.number ?? "TR-IST-26-118204", date: e.date ?? "2026-12-20", form: "general", issuedIn: "TR", issuingBody: "Giresun Chamber of Commerce and Industry", lines: [{ desc: { en: "Shelled hazelnuts, natural, 13-15 mm" }, hs: "0802220000", qty: 40000, unit: "kg", unitPrice: 8.4, value: 336000, netKg: 40000, grossKg: 40800, packages: 1600, origin: "TR" }] }) }, { type: "DO", file: ["10"], fix: (e: any) => ({ ...e, number: e.number ?? "DO-EUXL-26-1182" }) }] },
  "04": { row: 4, dir: "ru-01-05/04-perets-more-inkasso-da", opener: "imp", refuseFirst: true, advice: "09", doneAt: ["accepted"],
    sup: { name: "Mekong Delta Spice Export JSC", country: "VN", email: "t3-r04-supplier@t3.az.test" },
    bank: { name: "ПАО «Банк «Санкт-Петербург»", email: "t3-r04-bank@t3.az.test" },
    open: { mode: "sea", country: "VN", post: "spb", broker: "brk", currency: "USD", incoterm: "CIF", codes: ["0904110000"], value: 249600, share: true, payment: "cad", collection: "da", billKind: "paper", autoRelease: true },
    dtNo: "10228020/020127/3100004",
    docs: [{ type: "PROFORMA", file: ["01"], fix: L(["0904110000"], "VN") }, { type: "INV", file: ["02"], fix: L(["0904110000"], "VN") }, { type: "PL", file: ["03"], fix: L(["0904110000"], "VN") },
      { type: "COO", file: ["04 Certificate of origin EAV (ОШИБКА", "04 Certificate of origin EAV (исправлено"], fix: L(["0904110000"], "VN") }, { type: "PHYTO", file: ["05"], fix: L(["0904110000"], "VN") },
      { type: "INSCERT", file: ["06"] }, { type: "BL", file: ["07"], fix: at("VNSGN", "RULED"), extra: dates(0) }, { type: "BOE", file: ["08"] }, { type: "CONTRACT", file: ["10"] }, { type: "DO", file: ["92"] }] },
  "05": { row: 5, dir: "ru-01-05/05-svetilniki-zhd-akkreditiv", opener: "imp",
    sup: { name: "Ningbo Brightway Lighting Co., Ltd.", country: "CN", email: "t3-r05-supplier@t3.az.test" },
    bank: { name: "ПАО «Банк «Санкт-Петербург»", email: "t3-r05-bank@t3.az.test" },
    open: { mode: "rail", country: "CN", post: "zabaikalsk", broker: "brk", currency: "USD", incoterm: "DAP", codes: ["9405420039"], value: 46800, share: true, payment: "lc", autoRelease: true },
    waive: false, discrepancy: "Сумма инвойса USD 47 880,00 превышает сумму аккредитива USD 46 800,00 (UCP 600, ст. 18 b)",
    boxes: { entryPost: "10719100", wagons: "53218848" }, dtNo: "10719100/020127/3100005",
    docs: [{ type: "PROFORMA", file: ["01"], fix: L(["9405420039"]) }, { type: "LC", file: ["02"], fix: (e: any) => credit(e), wait: (s: any) => !!s.bank },
      { type: "INV", file: ["03 Commercial invoice (ОШИБКА", "03 Commercial invoice (исправлено"], afterRefusal: true, fix: (e: any) => ({ ...L(["9405420039"])(e), number: `${e.number}-B` }) }, { type: "PL", file: ["04"], fix: L(["9405420039"]) },
      { type: "CIM", file: ["05"], extra: dates(0, { containers: "" }), fix: (e: any) => ({ ...e, number: `${e.number}-B` }) }, { type: "CONTRACT", file: ["06"] }, { type: "COC", file: ["08"] }, { type: "DOCONF", file: ["91"], fix: (e: any) => ({ ...e, number: "ЕАЭС N RU Д-CN.РА01.В.55131/26", date: "2026-12-20", validUntil: "2031-12-19", regs: "ТР ЕАЭС 037/2016" }) }] },
};
