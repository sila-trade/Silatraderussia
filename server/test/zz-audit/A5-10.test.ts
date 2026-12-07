// Аудит 7 декабря 2026, карточка A5-10: в PDF комплекта на инкассо у стороны без города остаётся висящая запятая
// («Доверитель: Rheinwerk Elektrotechnik GmbH,»). Падает на 971700ce.
// Запуск: cd server && npx vitest run test/zz-audit/A5-10.test.ts
import { beforeAll, describe, expect, it } from "vitest";
import { resetEnv } from "@core/env";
import { seed } from "@core/seed";
import type { BankSet } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../../src/core/env";
import { bankSetPdf } from "../../src/pdf/bank-set";
import { pdfText } from "../../src/reader/text";

const AT = "2026-10-01T09:00:00.000Z";
beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });

async function schedule(city: "empty" | "none") {
  resetEnv();
  const st = seed(AT);
  const s = st.shipments.find((x) => x.payment === "cad")!;
  s.collection = "dp";
  s.collectionTerms = { account: "TR33 0006 1005 1978 6457 8413 26", charges: "drawer", protest: false, onUnpaid: "hold", at: AT, by: "p-emre" };
  const seller = st.orgs[s.exporter!] as { city?: unknown };
  if (city === "empty") seller.city = { en: "", ru: "" }; else delete seller.city;
  const set: BankSet = { id: "BDS-T-1", shipment: s.id, org: s.exporter!, by: "p-emre", at: AT, docs: [], terms: [] };
  const made = await bankSetPdf(st, set, async () => null, "https://sila-trading.com");
  return (await pdfText(Buffer.from(made.bytes)))!.text.replace(/\s+/g, " ");
}

describe("a collection's schedule, for a party whose city is blank", () => {
  it("names the party as it does one with no city at all: no comma left hanging", async () => {
    expect(await schedule("empty")).toBe(await schedule("none"));
  });
});
