import { beforeAll, describe, expect, it } from "vitest";
import { resetEnv } from "@core/env";
import { seed } from "@core/seed";
import type { BankSet } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { bankSetPdf } from "../src/pdf/bank-set";
import { pdfText } from "../src/reader/text";

// The schedule of a set of documents for collection, as Sila makes its PDF in Russian: the seller's collection
// instruction as it gave it on its link, in the words of URC 522 Art. 4(b), each choice read as the bank acts on it (the gap audit of 7
// November: the bank set PDF tests made only a credit's).

const AT = "2026-10-01T09:00:00.000Z";
beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });

async function schedule(terms: NonNullable<ReturnType<typeof seed>["shipments"][number]["collectionTerms"]>, collection: "dp" | "da") {
  resetEnv();
  const st = seed(AT);
  const s = st.shipments.find((x) => x.payment === "cad")!;
  s.collection = collection;
  s.collectionTerms = terms;
  const set: BankSet = { id: "BDS-T-1", shipment: s.id, org: s.exporter!, by: "p-emre", at: AT, docs: [], terms: [] };
  const made = await bankSetPdf(st, set, async () => null, "https://sila-trading.com");
  return (await pdfText(Buffer.from(made.bytes)))!.text.replace(/\s+/g, " ");
}

describe("a collection's documents, as Sila's PDF schedules them", () => {
  it("against acceptance: the draft's tenor, the charges, the protest asked for and what the bank does if unpaid", async () => {
    const t = await schedule({ account: "TR33 0006 1005 1978 6457 8413 26", remitting: "Ziraat Bankasi, Izmir", charges: "drawee", protest: true, onUnpaid: "protest",
      tenor: { days: 90, from: "bl" }, at: AT, by: "p-emre" }, "da");
    expect(t).toMatch(/Документы на инкассо/);
    expect(t).toMatch(/Против акцепта \(D\/A\) тратты сроком/);
    expect(t).toMatch(/За счет плательщика/);
    expect(t).toMatch(/Протест в неакцепте или неплатеже/);
    expect(t).toMatch(/Опротестовать тратту и вернуть документы/);
    // (the account is on the copy of the seller's instruction, never in Sila's schedule: the owner c61)
    expect(t).not.toMatch(/TR33/);
  });
  it("against payment: no protest, the documents kept or returned as the seller said", async () => {
    const keep = await schedule({ account: "TR33 0006 1005 1978 6457 8413 26", charges: "drawer", protest: false, onUnpaid: "hold", at: AT, by: "p-emre" }, "dp");
    expect(keep).toMatch(/Против платежа \(D\/P\)/);
    expect(keep).toMatch(/За счет доверителя/);
    expect(keep).toMatch(/Без протеста/);
    expect(keep).toMatch(/Продолжать хранить документы/);
    const back = await schedule({ account: "TR33 0006 1005 1978 6457 8413 26", charges: "drawer", protest: false, onUnpaid: "return", at: AT, by: "p-emre" }, "dp");
    expect(back).toMatch(/Вернуть документы/);
  });
});
