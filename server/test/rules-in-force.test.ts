import { ruOf } from "../../web/src/lib/i18n";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COMMANDS } from "@core/actions";
import { FORM } from "./form";
import { resetEnv, setEnv } from "@core/env";
import { LIBRARY } from "@core/library";
import { antiDumping } from "@core/regulation/antidumping";
import { seed } from "@core/seed";
import { signalsOf } from "@core/signals";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "../src/core/env";

// Sila follows the instrument in force, the newest where several speak to the same thing (the owner, 29 October;
// docs/build/KUWAIT-SOURCES-REVIEW.md): the signature authentication from the Public Authority for Manpower or the Ministry
// of Social Affairs (K3, Instruction 11/2024), the undertaking not to dispose of imported chemicals (K2, 1/2025), who may
// import chemicals (K13, 69/2022), the nicotine lines' postponed 100% (K14, 101/2022), and the anti-dumping duties in force
// on top of the tariff's (K15, 16/2025 and 25/2025).

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gulf", person: "p-fatima" }, broker = { org: "mirqab", person: "p-khalid" };
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const open = (codes: string[], more: Record<string, unknown> = {}) => {
  const id = COMMANDS.createShipment(st, imp, { mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "RUB", incoterm: "CIF Shuwaikh",
    codes, share: true, broker: "mirqab", payment: "open", billKind: "swb", ...more }) as string;
  COMMANDS.appointBroker(st, imp, "mirqab", true, id);
  COMMANDS.acceptShipment(st, broker, id);
  return id;
};
const seller = { org: "ningbo", person: "p-chen" };
const pdf = (n: string) => ({ name: `${n}.pdf`, size: 1000, sha256: n.split("").map((c) => c.charCodeAt(0).toString(16)).join("").padEnd(64, "0").slice(0, 64) });
const invoice = (id: string, hs: string, origin: string, value: number) => {
  const item = file(id).checklist.find((i) => i.type === "INV" && !i.part && !i.question)!;
  FORM.submitDocument(st, seller, id, item.key, pdf(`INV-${id}`), "link", undefined,
    { number: `INV-${id}`, currency: "RUB", incoterm: "CIF Shuwaikh", total: value, lines: [{ hs, desc: { en: "Goods", ar: "بضاعة" }, unit: "PCE", origin, qty: 10, unitPrice: value / 10, value, netKg: 90, grossKg: 100, packages: 10 }] });
};

beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, now: () => Date.parse(AT) }); st = seed(AT); });

describe("the rules in force (the Kuwait sources review)", () => {
  it("the signature authentication comes from the Public Authority for Manpower or the Ministry of Social Affairs, not the Chamber (K3)", () => {
    const sig = LIBRARY.find((e) => e.type === "SIG")!;
    expect(sig.name.en).toBe("Signature authentication");
    expect(sig.desc.en).toMatch(/Public Authority for Manpower or the Ministry of Social Affairs/);
    expect(sig.desc.en).not.toMatch(/^Kuwait Chamber/);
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
  });

  it("customs sees the anti-dumping duty on the goods from the file's codes and origin, before any document; its amount once the invoice gives the value (the owner, 30 October)", () => {
    const id = open(["7306402009"]);
    const sig = () => signalsOf(st, file(id)).find((x) => x.key === "antidumping-7306402009");
    // from the file as it opens: the rate for the producers the decision doesn't name, the exporter not being one
    expect(sig()).toMatchObject({ level: "medium", why: { en: "Because an EAEU anti-dumping duty in force covers these goods from this origin" } });
    expect(sig()!.stake).toBeUndefined();
    expect(sig()!.text.en).toMatch(/: anti-dumping duty: 17\.28% of the customs value on top of the import duty, the rate for producers the decision doesn't name, for walls of 0\.4 to 6 mm: .+ \(EEC Board Decision 12\/2021\)$/);
    expect(sig()!.more!.en).toMatch(/^Welded pipes, tubes and hollow profiles of stainless steel, from 14 Mar 2021 to 7 Sept? 2031$/);
    expect(ruOf(sig()!.why)).toBe("Поскольку на эти товары из этой страны действует антидемпинговая пошлина ЕАЭС");
    // with the invoice, its amount: 17.28% of 1,000, beside the tariff's own duty on the same value
    invoice(id, "7306402009", "CN", 1000);
    expect(sig()!.text.en).toMatch(/\. About RUB 173$/);
    // the same goods from another origin, or another line from the same: none
    expect(signalsOf(st, file(open(["7306402009"], { country: "TR" }))).some((x) => x.key.startsWith("antidumping-"))).toBe(false);
    expect(signalsOf(st, file(open(["9405420039"]))).some((x) => x.key.startsWith("antidumping-"))).toBe(false);
  });

});
