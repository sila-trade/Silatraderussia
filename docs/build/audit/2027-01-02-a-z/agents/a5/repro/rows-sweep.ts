// Sweep: every tariff line's conformity-list rows; which stand on code alone (no «из», not by-purpose), by regulation,
// and whether the line's tariff name says the row's special use.
import fs from "node:fs";
import { installServerEnv, loadTariffFile, tariffPath } from "../../../app/server/src/core/env";
import { lineOf } from "@core/tariff";
import { rowQuestion, householdRow, railRow, MIXED_USE, FOR_HOME, FOR_RAIL, componentRow, FOR_VEHICLES } from "@core/regulation/rows";
installServerEnv(); const d = loadTariffFile(tariffPath());
const out: string[] = ["code;reg;item;doc;part;standing;row_name;line_name"];
const per: Record<string, { standing: number; question: number; lines: Set<string> }> = {};
let hhMixedStanding: string[] = [], railStanding: string[] = [], hhStandingAll = 0, railAll = 0;
for (const l of d.lines) {
  const t = lineOf(l[0])!; if (!t.listed) continue;
  const name = [t.heading.ru, t.sub ?? "", t.desc.ru ?? "", t.full?.ru ?? ""].join(" ");
  for (const r of t.listed) {
    const q = rowQuestion(r), st = !q;
    const p = (per[r.reg] ??= { standing: 0, question: 0, lines: new Set() });
    st ? p.standing++ : p.question++; if (st) p.lines.add(t.code);
    if (householdRow(r) && st) { hhStandingAll++; if (MIXED_USE.includes(t.code.slice(0, 4)) && !FOR_HOME.test(name)) hhMixedStanding.push(t.code); }
    if (railRow(r) && st) { railAll++; if (!FOR_RAIL.test(name)) railStanding.push(t.code); }
    out.push([t.code, r.reg, r.item ?? "", r.doc, r.part ? 1 : 0, st ? 1 : 0, r.name.replace(/;/g, ","), (t.full?.ru ?? t.desc.ru ?? "").replace(/;/g, ",").slice(0, 300)].join(";"));
  }
}
fs.writeFileSync(process.argv[2], out.join("\n"));
console.log("household rows standing:", hhStandingAll, "of which on mixed-use headings without бытов/домашн:", hhMixedStanding.length, hhMixedStanding.slice(0, 10));
console.log("railway rows standing:", railAll, "of which line name without the railway:", railStanding.length, railStanding.slice(0, 10));
for (const [reg, p] of Object.entries(per).sort()) console.log(reg, "standing", p.standing, "question", p.question, "lines standing", p.lines.size);
