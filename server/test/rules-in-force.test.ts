import { ruOf } from "../../web/src/lib/i18n";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { FORM } from "./form";
import { resetEnv, setEnv } from "@core/env";
import { LIBRARY } from "@core/library";
import { antiDumping, antiDumpingReach } from "@core/regulation/antidumping";
import { seed } from "@core/seed";
import { signalsOf } from "@core/signals";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";
import { withProducts } from "./products";

// Sila follows the instrument in force, the newest where several speak to the same thing (the owner, 29 October;
// docs/build/RUSSIA-SOURCES-REVIEW.md): the signatory's authority as the company's own decision appointing its head or
// a power of attorney (machine-readable where it signs electronically, Federal Law No. 63-FZ), and the EAEU's
// anti-dumping duties in force on top of the tariff's (the EEC Board's decisions).

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" }, broker = { org: "tpartner", person: "p-orlov" };
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const open = (codes: string[], more: Record<string, unknown> = {}) => {
  const id = COMMANDS.createShipment(st, imp, withProducts({ mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "RUB", incoterm: "CIF Saint Petersburg",
    codes, share: true, broker: "tpartner", payment: "open", billKind: "swb", ...more })) as string;
  COMMANDS.appointBroker(st, imp, "tpartner", true, id);
  COMMANDS.acceptShipment(st, broker, id);
  return id;
};
const seller = { org: "ningbo", person: "p-chen" };
const pdf = (n: string) => ({ name: `${n}.pdf`, size: 1000, sha256: n.split("").map((c) => c.charCodeAt(0).toString(16)).join("").padEnd(64, "0").slice(0, 64) });
const invoice = (id: string, hs: string, origin: string, value: number) => {
  const item = file(id).checklist.find((i) => i.type === "INV" && !i.part && !i.question)!;
  FORM.submitDocument(st, seller, id, item.key, pdf(`INV-${id}`), "link", undefined,
    { number: `INV-${id}`, currency: "RUB", incoterm: "CIF Saint Petersburg", total: value, lines: [{ hs, desc: { en: "Goods" }, unit: "PCE", origin, qty: 10, unitPrice: value / 10, value, netKg: 90, grossKg: 100, packages: 10 }] });
};

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, now: () => Date.parse(AT) }); st = seed(AT); });

describe("the rules in force (the Russia sources review)", () => {
  it("the signatory's authority is the decision appointing the company's head, or a power of attorney (МЧД where it signs electronically)", () => {
    const sig = LIBRARY.find((e) => e.type === "SIG")!;
    expect(sig.name.ru).toBe("Документ о полномочиях подписанта");
    expect(sig.desc.ru).toMatch(/машиночитаемая доверенность \(МЧД\)/);
  });

  it("the anti-dumping duty in force: the named producer's rate, the rate for the others, only on its lines, origins and dates", () => {
    const day = "2026-10-01";
    // welded stainless pipes from China (Решение Коллегии ЕЭК № 12): Foshan Vinmay's own rate, any other producer's
    expect(antiDumping("7306402009", "CN", ["Foshan Vinmay Stainless Steel Co., Ltd"], day)).toMatchObject({ rate: 14.62, named: "Foshan Vinmay Stainless Steel Co., Ltd." });
    expect(antiDumping("7306611009", "CN", ["Some Other Steel Co"], day)).toMatchObject({ rate: 17.28, named: undefined });
    // aluminium strip (№ 115): Azerbaijan's one rate, China's; the foil line under the strip measure for Azerbaijan only
    expect(antiDumping("7606122008", "AZ", [], day)).toMatchObject({ rate: 16.18, one: true });
    expect(antiDumping("7606122008", "CN", [], day)).toMatchObject({ rate: 13.14 });
    expect(antiDumping("7607119000", "AZ", [], day)).toMatchObject({ rate: 16.18 });
    // aluminium foil from China (№ 97), a producer of the Dingsheng group named "Limited" where the decision writes "Ltd."
    expect(antiDumping("7607119000", "CN", ["Xiamen Xiashun Aluminium Foil Co., Limited"], day)).toMatchObject({ rate: 19.52 });
    expect(antiDumping("7607119000", "CN", [], day)).toMatchObject({ rate: 20.24 });
    // another origin, another line, or before the measure applies
    expect(antiDumping("7306402009", "TR", [], day)).toBeUndefined();
    expect(antiDumping("7306409000", "CN", [], day)).toBeUndefined();
    expect(antiDumping("7607119000", "CN", [], "2025-11-01")).toBeUndefined();
    // the register in full (QA RC-08): China's crawler bulldozers of up to 250 hp, Shantui's own rate; the heading's
    // machines over 250 hp aren't under the measure
    const dec = "2026-12-06";
    expect(antiDumping("8429110090", "CN", ["Shantui Construction Machinery Co., Ltd"], dec)).toMatchObject({ law: "eec-board-148-2015", rate: 11.31 });
    expect(antiDumping("8429110090", "CN", [], dec)).toMatchObject({ rate: 44.65 });
    expect(antiDumping("8429110010", "CN", [], dec)).toBeUndefined();
    // India's graphite electrodes (QA CA-05): HEG's rate, every other producer's
    expect(antiDumping("8545110020", "IN", ["HEG Limited"], dec)).toMatchObject({ law: "eec-board-156-2018", rate: 16.04 });
    expect(antiDumping("8545110020", "IN", [], dec)).toMatchObject({ rate: 32.83 });
    // a group's rate as the decision's table gives it (Fangda Carbon's: Hefei Carbon); one rate for Turkey's wheels
    expect(antiDumping("8545110089", "CN", ["Hefei Carbon Co., Ltd."], dec)).toMatchObject({ rate: 14.04 });
    expect(antiDumping("8708705009", "TR", [], dec)).toMatchObject({ law: "eec-board-7-2025", rate: 35.29, one: true });
    // titanium dioxide: not applied while the Commission's suspension lasts (Решение № 124: 3 October 2026 to 10 August 2027)
    expect(antiDumping("3206110000", "CN", [], "2026-10-02")).toMatchObject({ rate: 16.25 });
    expect(antiDumping("3206110000", "CN", [], dec)).toBeUndefined();
    expect(antiDumping("3206110000", "CN", [], "2027-08-11")).toMatchObject({ rate: 16.25 });
  });

  it("goods like those a measure covers, from a country it doesn't name, ask a certificate of origin (Decision 49, p. 35)", () => {
    const coos = (id: string) => file(id).checklist.filter((i) => i.type === "COO" && !i.part && !i.question).map((i) => i.rule);
    // German and Turkish foil, China's being under the measure (QA CW-03, DOP-05)
    expect(antiDumpingReach("7607111909", "DE", "2026-10-01")).toBe("other");
    expect(coos(open(["7607111909"], { country: "DE" }))).toEqual(["O-COO-AD"]);
    expect(coos(open(["7607111109"], { country: "TR" }))).toEqual(["O-COO-AD"]);
    // China's own foil: the certificate only offered, for a named producer's rate
    expect(antiDumpingReach("7607111109", "CN", "2026-10-01")).toBe("named");
    expect(coos(open(["7607111109"]))).toEqual([]);
    // goods no measure covers
    expect(antiDumpingReach("7607111909", "DE", "2025-11-01")).toBeUndefined();
  });

  it("goods on the list of Decree No. 778 ask a certificate of origin from any origin outside the Union; the same goods off it don't (В-07)", () => {
    const coos = (id: string) => file(id).checklist.filter((i) => i.type === "COO" && !i.part && !i.question).map((i) => i.rule);
    // melons from Turkey, a country the decree doesn't name: the ban depends on the origin alone, so customs may ask it proved
    expect(coos(open(["0807110000"], { country: "TR" }))).toEqual(["O-COO-778"]);
    expect(coos(open(["0807110000"], { country: "DE" }))).toEqual(["O-COO-778"]);
    // knitwear is on no such list
    expect(coos(open(["6109100000"], { country: "TR" }))).toEqual([]);
  });

  it("customs sees the anti-dumping duty on the goods from the file's codes and origin, before any document; its amount once the invoice gives the value (the owner, 30 October)", () => {
    const id = open(["7306402009"]);
    const sig = () => signalsOf(st, file(id)).find((x) => x.key === "antidumping-7306402009");
    // from the file as it opens: the rate for the producers the decision doesn't name, the exporter not being one
    expect(sig()).toMatchObject({ level: "medium", why: { en: "Because an EAEU anti-dumping duty in force covers these goods from this origin" } });
    expect(sig()!.stake).toBeUndefined();
    expect(sig()!.text.en).toMatch(/: anti-dumping duty: 17\.28% of the customs value on top of the import duty, the rate for producers the decision doesn't name, for walls of 0\.4 to 6 mm: .+ \(EEC Board Decision 12\/2021\)$/);
    expect(sig()!.more!.en).toMatch(/^Welded pipes, tubes and hollow profiles of stainless steel, from 14 Mar 2021 to 7 Sept? 2031$/);
    expect(ruOf(sig()!.why)).toBe("На эти товары из этой страны действует антидемпинговая пошлина ЕАЭС");
    // with the invoice, its amount: 17.28% of 1,000, beside the tariff's own duty on the same value
    invoice(id, "7306402009", "CN", 1000);
    expect(sig()!.text.en).toMatch(/\. About RUB 173$/);
    // the same goods from another origin, or another line from the same: none
    expect(signalsOf(st, file(open(["7306402009"], { country: "TR" }))).some((x) => x.key.startsWith("antidumping-"))).toBe(false);
    expect(signalsOf(st, file(open(["9405420039"]))).some((x) => x.key.startsWith("antidumping-"))).toBe(false);
  });

});
