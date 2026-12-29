// TF repro (not part of any suite): case 14, a documentary credit in yuan from the issuing bank's seat: issued (its
// copy on the file), amended, the documents presented through the seller's bank in China, examined, refused for a
// discrepancy, waived by the applicant, paid. What each party's screen leads with at each step, and the bank's days.
// Run: cd <stand>/server && npx vitest run --root . --dir <this folder> lc-cny
import { appendFileSync, writeFileSync } from "node:fs";
import { beforeAll, beforeEach, describe, it } from "vitest";
import { COMMANDS, type Entered } from "@core/actions";
import { examineBy, lastToPresent, nextActs } from "@core/bank";
import { resetEnv, setEnv } from "@core/env";
import { planFor } from "@core/plan";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { viewFor } from "@core/view";
import { installServerEnv, loadTariffFile, tariffPath } from "/tmp/claude-0/s/147744282917/scratchpad/audit3/TF/stand/server/src/core/env";
import { withProducts } from "/tmp/claude-0/s/147744282917/scratchpad/audit3/TF/stand/server/test/products";
import { FORM } from "/tmp/claude-0/s/147744282917/scratchpad/audit3/TF/stand/server/test/form";
const OUT = process.env.TF_SELLER_BANK ? "/tmp/claude-0/s/147744282917/scratchpad/audit3/TF/run/lc-cny-sellerbank.out" : "/tmp/claude-0/s/147744282917/scratchpad/audit3/TF/run/lc-cny.out";
const log = (x: string) => appendFileSync(OUT, x + "\n");
const AT = "2026-12-21T09:00:00.000Z";
let now = Date.parse(AT);
const imp = { org: "gorizont", person: "p-sokolova" }, seller = { org: "ningbo", person: "p-chen" };
let st: State, n = 0;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const item = (id: string, t: string) => file(id).checklist.find((i) => i.type === t && !i.part && !i.question);
const as = (org: string) => ({ org, person: Object.values(st.people).find((p) => p.org === org && !p.left)!.id });
const pdf = (tag: string) => ({ name: `${tag}.pdf`, size: 1000, sha256: (++n).toString(16).padStart(64, "0") });
const words = { L: (b: { ru: string }) => b.ru, lang: "ru" as const, tx: (_en: string, ru: string) => ru };
function lead(org: string, id: string) {
  const v = viewFor(st, org), s = v.shipments.find((x) => x.id === id); if (!s) return `${org}: (не видит досье)`;
  const o = v.orgs[org], p = Object.values(v.people).find((x) => x.org === org)!;
  const me = { ws: o.kind === "broker" ? "broker" : o.kind === "bank" ? "bank" : "trade", org: o, person: p, actor: { org, person: p.id }, admin: true, licensed: true, st: v } as never;
  try { const pl = planFor(s, me, now, words as never); return `${org}: ${pl.title}${pl.body ? " | " + String(pl.body).slice(0, 260) : ""}`; } catch (e) { return `${org}: plan error ${(e as Error).message}`; }
}
const step = (name: string, id: string, f: () => unknown) => {
  let r = "ok"; try { const x = f(); if (x !== undefined) r = `ok ${JSON.stringify(x)}`; } catch (e) { r = `REFUSED ${(e as { code?: string }).code ?? ""}: ${(e as Error).message}`; }
  log(`\n## ${name}: ${r}`); for (const o of ["gorizont", "ningbo", "severny", ...(file(id).sellerBank ? [file(id).sellerBank!] : [])]) log("  " + lead(o, id));
};
beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); writeFileSync(OUT, ""); });
beforeEach(() => { resetEnv(); now = Date.parse(AT); setEnv({ fabricate: false, sandbox: true, now: () => now }); st = seed(AT); st.orgs.severny = { ...st.orgs.severny, member: true }; });
describe("LC in CNY", () => {
  it("from issue to payment", () => {
    const id = COMMANDS.createShipment(st, imp, withProducts({ mode: "sea", country: "CN", post: "vladivostok", exporter: "ningbo", currency: "CNY", incoterm: "CFR Vladivostok",
      codes: ["9405420039"], share: true, broker: "tpartner", payment: "lc", billKind: "paper", etd: "2027-01-20", eta: "2027-01-28" })) as string;
    log(`file ${id}; checklist: ${file(id).checklist.map((i) => `${i.type}/${i.owner}`).join(", ")}`);
    step("seller accepts the order", id, () => COMMANDS.answerOrder(st, seller, id, true));
    step("seller's proforma", id, () => FORM.submitDocument(st, seller, id, item(id, "PROFORMA")!.key, pdf("pf"), "link", undefined, { number: "PI-77", currency: "CNY", total: 154800 } as Entered));
    step("importer asks its bank for the credit", id, () => COMMANDS.shareWithBank(st, imp, id, "severny", [item(id, "PROFORMA")!.doc!], [item(id, "LC")!.key]));
    step("bank issues: its credit's copy on the file", id, () => FORM.submitDocument(st, as("severny"), id, item(id, "LC")!.key, pdf("lc"), "link", undefined,
      { number: "ILC-CNY-12", currency: "CNY", total: 154800, validUntil: "2027-03-31", latestShipment: "2027-02-15", availableWith: "Bank of China, Ningbo Branch", calls: ["INV", "PL", "BL", "COO"] } as Entered));
    log(`credit row: ${JSON.stringify(st.docs[item(id, "LC")!.doc!]).slice(0, 400)}`);
    step("importer asks for an amendment (latest shipment)", id, () => COMMANDS.askAmendment(st, imp, id, "Продлить срок отгрузки до 28.02.2027"));
    step("bank issues the amendment", id, () => FORM.submitDocument(st, as("severny"), id, item(id, "LC")!.key, pdf("lc2"), "link", undefined,
      { number: "ILC-CNY-12", currency: "CNY", total: 154800, validUntil: "2027-03-31", latestShipment: "2027-02-28", availableWith: "Bank of China, Ningbo Branch", calls: ["INV", "PL", "BL", "COO"], amendment: "1" } as Entered));
    step("seller accepts the amendment", id, () => COMMANDS.answerAmendment(st, seller, id, item(id, "LC")!.doc!, true));
    if (process.env.TF_SELLER_BANK) step("seller names its bank (Bank of China, Ningbo)", id, () => COMMANDS.nameSellerBank(st, seller, id, { name: "Bank of China, Ningbo Branch", email: "tf@example.com", country: "CN" } as never));
    now = Date.parse("2027-01-21T09:00:00.000Z");
    for (const t of ["INV", "PL", "COO", "BL"]) if (item(id, t)) step(`seller sends ${t}`, id, () => FORM.submitDocument(st, as(item(id, t)!.owner), id, item(id, t)!.key, pdf(t), "link", undefined, { number: `${t}-1`, currency: "CNY", total: 154800, date: "2027-01-20" } as Entered));
    const sets = () => (st.bankSets ?? []).filter((x) => x.shipment === id);
    log(`sets: ${JSON.stringify(sets().map((x) => ({ id: x.id, org: x.org, to: x.to, via: (x as never as { via?: string }).via, docs: x.docs.map((d) => st.docs[d].type) })))}`);
    log(`last to present: ${JSON.stringify(lastToPresent(st, file(id), "Bank of China, Ningbo Branch"))}`);
    const set = sets()[0];
    if (set && !set.to) step("seller presents through its bank", id, () => COMMANDS.presentBankSet(st, seller, id, set.id, "Bank of China, Ningbo Branch"));
    if (set) {
      step("seller sends originals", id, () => COMMANDS.sendSetOriginals(st, seller, id, set.id, "DHL", "DHL-777"));
      now = Date.parse("2027-01-27T09:00:00.000Z");
      step("bank receives originals", id, () => COMMANDS.receiveOriginals(st, as("severny"), id, set.id, "SK-IN-1"));
      log(`examine by: ${examineBy(sets()[0])}`);
      step("bank refuses: discrepant, holding", id, () => COMMANDS.recordBankAct(st, as("severny"), id, set.id, "discrepant", "SK-DISC-1", "Late presentation; invoice does not state the credit number", [item(id, "INV")!.doc!], { disposal: "holding" }));
      step("importer waives", id, () => COMMANDS.answerWaiver(st, imp, id, set.id, true));
      for (let k = 0; k < 4; k++) { const nx = nextActs(file(id), (st.bankSets ?? []).find((x) => x.id === set.id)!); log(`next acts: ${JSON.stringify(nx)}`); if (!nx.length) break;
        step(`bank records ${nx[0]}`, id, () => COMMANDS.recordBankAct(st, as("severny"), id, set.id, nx[0] as never, `SK-${k}`)); }
    }
    log(`INV after release: state=${item(id, "INV")!.state} reason=${item(id, "INV")!.reason?.ru ?? ""}`); log("  " + lead("tpartner", id));
    log(`events:\n${file(id).events.map((e) => `  ${e.at.slice(0, 10)} ${e.action.ru}`).join("\n")}`);
  });
});
