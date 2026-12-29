// TF repro (not part of any suite): the trade flow's cases opened as an importer opens them, and what each party is asked,
// in which order and by when. Prints one table per case.
// Run: cd <stand>/server && npx vitest run --root . --dir <this folder> cases
import { appendFileSync } from "node:fs";
import { afterAll, beforeAll, beforeEach, describe, it } from "vitest";
const OUT = process.env.TF_OUT ?? "/tmp/claude-0/s/147744282917/scratchpad/audit3/TF/run/cases.out";
const log = (x: string) => appendFileSync(OUT, x + "\n");
import { COMMANDS, type NewShipment } from "@core/actions";
import { resetEnv, setEnv } from "@core/env";
import { seed } from "@core/seed";
import type { State } from "@core/types";
import { installServerEnv, loadTariffFile, tariffPath } from "/tmp/claude-0/s/147744282917/scratchpad/audit3/TF/stand/server/src/core/env";
import { withProducts } from "/tmp/claude-0/s/147744282917/scratchpad/audit3/TF/stand/server/test/products";

const AT = "2026-10-01T09:00:00.000Z";
const imp = { org: "gorizont", person: "p-sokolova" };
let st: State;
const file = (id: string) => st.shipments.find((s) => s.id === id)!;
const CASES: Record<string, Record<string, unknown>> = {
  "C1 CN sea Vladivostok, on by rail to Moscow, advance, FOB": { mode: "sea", country: "CN", post: "moscow_rail", exporter: "ningbo", forwarder: "severput", currency: "CNY", incoterm: "FOB Shanghai", codes: ["9405420039"], payment: "advance", billKind: "paper" },
  "C1b CN sea Vladivostok port, CFR, open": { mode: "sea", country: "CN", post: "vladivostok", exporter: "ningbo", currency: "CNY", incoterm: "CFR Vladivostok", codes: ["9405420039"], payment: "open", billKind: "paper" },
  "C5 TR road Lars, DAP, open": { mode: "land", country: "TR", post: "verkhny_lars", exporter: "toros", currency: "USD", incoterm: "DAP Moscow", codes: ["1905311100"], payment: "open" },
  "C5b TR road to Moscow inland, DAP, open": { mode: "land", country: "TR", post: "lvovsky", exporter: "toros", currency: "USD", incoterm: "DAP Moscow", codes: ["1905311100"], payment: "open" },
  "C6 DE road via Belarus to Lvovsky, FCA, advance": { mode: "land", country: "DE", post: "lvovsky", exporter: "hansa", forwarder: "severput", currency: "EUR", incoterm: "FCA Hamburg", codes: ["8483409000"], payment: "advance" },
  "C7 CN rail Zabaikalsk, FCA, open": { mode: "rail", country: "CN", post: "zabaikalsk", exporter: "ningbo", forwarder: "severput", currency: "CNY", incoterm: "FCA Manzhouli", codes: ["9405420039"], payment: "open" },
  "C7b CN rail to Moscow via Kazakhstan, CPT, open": { mode: "rail", country: "CN", post: "moscow_rail", exporter: "ningbo", currency: "CNY", incoterm: "CPT Moscow", codes: ["9405420039"], payment: "open" },
  "C8 CN air Sheremetyevo, EXW, advance": { mode: "air", country: "CN", post: "airport", exporter: "ningbo", forwarder: "severput", currency: "USD", incoterm: "EXW Shenzhen", codes: ["8517620002"], payment: "advance" },
  "C14 CN sea SPb, LC in CNY": { mode: "sea", country: "CN", post: "spb", exporter: "ningbo", currency: "CNY", incoterm: "CIF Saint Petersburg", codes: ["9405420039"], payment: "lc", billKind: "paper", credit: "severny" },
  "C15 CN rail D/P collection": { mode: "rail", country: "CN", post: "zabaikalsk", exporter: "ningbo", currency: "CNY", incoterm: "CPT Zabaikalsk", codes: ["9405420039"], payment: "cad", collection: "dp" },
  "C15b TR road D/P collection": { mode: "land", country: "TR", post: "verkhny_lars", exporter: "toros", currency: "USD", incoterm: "CPT Moscow", codes: ["1905311100"], payment: "cad", collection: "dp" },
  "C2 AE parallel import, routers, trader seller, sea Novorossiysk, advance": { mode: "sea", country: "AE", post: "novorossiysk", exporter: "jebel", currency: "AED", incoterm: "CFR Novorossiysk", codes: ["8517620002"], payment: "advance", billKind: "paper" },
  "C3 BR chilled beef, sea SPb, open": { mode: "sea", country: "BR", post: "spb", exporter: "levante", currency: "USD", incoterm: "CIF Saint Petersburg", codes: ["0201300004"], payment: "open", billKind: "swb" },
  "C4 EG tomatoes, sea Novorossiysk, CAD": { mode: "sea", country: "EG", post: "novorossiysk", exporter: "jebel", currency: "USD", incoterm: "CFR Novorossiysk", codes: ["0702000001"], payment: "cad", collection: "dp", billKind: "paper" },
  "C27 CN air samples 600 EUR, no commercial value": { mode: "air", country: "CN", post: "airport", exporter: "ningbo", currency: "EUR", incoterm: "DAP Moscow", codes: ["9405420039"], payment: "ncv", value: 600 },
};
beforeAll(() => { installServerEnv(); loadTariffFile(tariffPath()); });
beforeEach(() => { resetEnv(); setEnv({ fabricate: false, sandbox: true, now: () => Date.parse(AT) }); st = seed(AT); });
describe("TF cases", () => {
  for (const [name, d] of Object.entries(CASES)) it(name, () => {
    let id: string;
    try {
      id = COMMANDS.createShipment(st, imp, withProducts({ share: true, broker: "tpartner", etd: "2026-10-10T00:00:00.000Z", eta: "2026-11-20T00:00:00.000Z", ...d }) as NewShipment) as string;
    } catch (e) { log(`\n### ${name}\nREFUSED: ${(e as Error).message}`); return; }
    const s = file(id);
    const rows = s.checklist.map((i) => `${i.type.padEnd(12)} ${String(i.rule).padEnd(22)} ${String(i.owner).padEnd(10)} ${String(i.milestone ?? "").padEnd(18)} ${(i.dueAt ?? "").slice(0, 10).padEnd(10)} ${i.required === false ? "optional" : ""} ${i.question ? "Q" : ""}`);
    log(`\n### ${name} -> ${id} post=${s.post} payment=${s.payment} bill=${(s as never as { billKind?: string }).billKind ?? ""}\n${rows.join("\n")}`);
  });
});
