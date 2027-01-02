import { installServerEnv, loadTariffFile, tariffPath } from "../../../app/server/src/core/env";
import { lineOf } from "@core/tariff";
import { rowsStanding, regsAsking } from "@core/regulation/rows";
installServerEnv(); loadTariffFile(tariffPath());
for (const c of process.argv.slice(2)) { const t = lineOf(c)!; console.log(c, t.desc.ru, "| agencies", t.agencies, "| decree", t.decree);
  for (const r of t.listed ?? []) console.log("   ", r.reg, r.item, r.doc, "part", r.part, "|", r.name.slice(0, 120), "|", r.act);
  console.log("   standing:", rowsStanding(t.listed).map((r) => r.reg + ":" + r.doc), "cert regs:", regsAsking(t.listed, "certificate"), "decl regs:", regsAsking(t.listed, "declaration")); }
