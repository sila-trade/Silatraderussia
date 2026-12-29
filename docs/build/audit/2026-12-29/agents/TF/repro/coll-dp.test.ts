// TF repro (not part of any suite): case 15, a documentary collection D/P under URC 522 by sea, the seller with its own
// bank in China (the remitting bank) and the importer's bank collecting. Who sends the originals where.
// Run: cd <stand>/server && npx vitest run --root . --dir <this folder> coll-dp
import { appendFileSync, writeFileSync } from "node:fs";
import { beforeAll, beforeEach, describe, it } from "vitest";
import { COMMANDS, type Entered } from "@core/actions";
import { nextActs } from "@core/bank";
import { resetEnv, setEnv } from "@core/env";
import { planFor } from "@core/plan";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { viewFor } from "@core/view";
import { installServerEnv, loadTariffFile, tariffPath } from "/tmp/claude-0/s/147744282917/scratchpad/audit3/TF/stand/server/src/core/env";
import { withProducts } from "/tmp/claude-0/s/147744282917/scratchpad/audit3/TF/stand/server/test/products";
import { FORM } from "/tmp/claude-0/s/147744282917/scratchpad/audit3/TF/stand/server/test/form";
const OUT = "/tmp/claude-0/s/147744282917/scratchpad/audit3/TF/run/coll-dp.out";
const log = (x: string) => appendFileSync(OUT, x + "\n");
const AT = "2026-12-21T09:00:00.000Z"; let now = Date.parse(AT), n = 100;
const imp = { org: "gorizont", person: "p-sokolova" }, seller = { org: "ningbo", person: "p-chen" };
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const item = (id: string, t: string) => file(id).checklist.find((i) => i.type === t && !i.part && !i.question);
const as = (org: string) => ({ org, person: Object.values(st.people).find((p) => p.org === org && !p.left)!.id });
const pdf = (tag: string) => ({ name: `${tag}.pdf`, size: 1000, sha256: (++n).toString(16).padStart(64, "0") });
const words = { L: (b: { ru: string }) => b.ru, lang: "ru" as const, tx: (_en: string, ru: string) => ru };
const lead = (org: string, id: string) => { const v = viewFor(st, org), s = v.shipments.find((x) => x.id === id); if (!s) return `${org}: (не видит)`;
  const o = v.orgs[org], p = Object.values(v.people).find((x) => x.org === org)!;
  const pl = planFor(s, { ws: o.kind === "bank" ? "bank" : "trade", org: o, person: p, actor: { org, person: p.id }, admin: true, licensed: true, st: v } as never, now, words as never);
  return `${org}: ${pl.title}${pl.body ? " | " + String(pl.body).slice(0, 240) : ""}`; };
const step = (name: string, id: string, f: () => unknown) => { let r = "ok"; try { f(); } catch (e) { r = `REFUSED ${(e as Error).message}`; }
  log(`\n## ${name}: ${r}`); for (const o of ["gorizont", "ningbo", "severny", ...(file(id).sellerBank ? [file(id).sellerBank!] : [])]) log("  " + lead(o, id)); };
beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); writeFileSync(OUT, ""); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, sandbox: true, now: () => now }); st = seed(AT); st.orgs.severny = { ...st.orgs.severny, member: true }; });
describe("D/P", () => { it("by sea, paper bill to order", () => {
  const id = COMMANDS.createShipment(st, imp, withProducts({ mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "CNY", incoterm: "CIF Saint Petersburg",
    codes: ["9405420039"], share: true, broker: "tpartner", payment: "cad", collection: "dp", billKind: "paper", etd: "2027-01-20", eta: "2027-02-25" })) as string;
  log(`file ${id}; checklist: ${file(id).checklist.map((i) => `${i.type}/${i.owner}`).join(", ")}`);
  step("seller accepts", id, () => COMMANDS.answerOrder(st, seller, id, true));
  step("importer names its bank", id, () => COMMANDS.nameBank(st, imp, id, "severny"));
  step("seller names its bank (remitting)", id, () => COMMANDS.nameSellerBank(st, seller, id, { name: "Bank of China, Ningbo Branch", email: "tf2@example.com", country: "CN" } as never));
  step("collecting bank agrees", id, () => COMMANDS.answerCollection(st, as("severny"), id, true, "SK-COL-1"));
  step("seller's collection instruction", id, () => COMMANDS.setCollectionTerms(st, seller, id, { file: { name: "ci.pdf", size: 4000 } as never, charges: "drawee", protest: false, onUnpaid: "hold" }));
  now = Date.parse("2027-01-21T09:00:00.000Z");
  for (const t of ["PROFORMA", "INV", "PL", "BL", "COO"]) if (item(id, t)) step(`${item(id, t)!.owner} sends ${t}`, id, () => FORM.submitDocument(st, as(item(id, t)!.owner), id, item(id, t)!.key, pdf(t), "link", undefined, { number: `${t}-1`, currency: "CNY", total: 154800, date: "2027-01-20" } as Entered));
  const set = (st.bankSets ?? []).find((x) => x.shipment === id);
  log(`set: ${JSON.stringify(set && { to: set.to, via: set.via, through: set.through, docs: set.docs.map((d) => st.docs[d].type) })}`);
  if (set && !set.to) step("seller presents", id, () => COMMANDS.presentBankSet(st, seller, id, set.id, ""));
  if (set) { step("seller sends originals", id, () => COMMANDS.sendSetOriginals(st, seller, id, set.id, "DHL", "DHL-1"));
    log(`next acts: ${JSON.stringify(nextActs(file(id), (st.bankSets ?? []).find((x) => x.id === set.id)!))}`); }
}); });
