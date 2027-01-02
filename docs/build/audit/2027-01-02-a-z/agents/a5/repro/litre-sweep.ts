import { createRequire } from "node:module"; const require = createRequire(import.meta.url);
import { installServerEnv, loadTariffFile, tariffPath } from "../../../app/server/src/core/env";
import { specificOf, ettRateOn } from "@core/tariff";
import { nationalRate } from "@core/regulation/national";
import { exciseRule } from "@core/regulation/excise";
installServerEnv(); const d = loadTariffFile(tariffPath());
const byUnit: Record<string, string[]> = {}; const nat: string[] = []; const excNoLitreDuty: string[] = [];
for (const l of d.lines) {
  const e = ettRateOn(l[0], "2027-01-15")!; const sp = specificOf(e.rate, e.note);
  if (sp) (byUnit[`ETT ${sp.unit} ${sp.how}`] ??= []).push(l[0]);
  const n = nationalRate(l[0], "IT", "2027-01-15"); const ns = n ? specificOf(n.row.rate, n.row.note) : undefined;
  if (ns) { (byUnit[`ПП2240 ${ns.unit} ${ns.how}`] ??= []).push(l[0]); }
}
for (const [k, v] of Object.entries(byUnit)) console.log(k, v.length, v.slice(0, 8).join(" "));
const lit = new Set([...(byUnit["ETT litre min"] ?? []), ...(byUnit["ETT litre only"] ?? []), ...(byUnit["ПП2240 litre min"] ?? []), ...(byUnit["ПП2240 litre only"] ?? [])]); console.log("distinct litre lines", lit.size, "min-type", new Set([...(byUnit["ETT litre min"] ?? []), ...(byUnit["ПП2240 litre min"] ?? [])]).size); require("node:fs").writeFileSync(process.argv[2], [...lit].join("\n"));
