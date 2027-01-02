// sweep: lines where one regulation's rows ask both a certificate and a declaration, the rows settled on code alone
// (not «из», the regulation not in BY_PURPOSE): Sila asks the certificate of every line, whatever the goods are for
import { BY_PURPOSE, rowQuestion } from "@core/regulation/rows";
import { readFileSync, writeFileSync } from "node:fs";
import { lineOf, setTariff } from "@core/tariff";
const t = JSON.parse(readFileSync("/tmp/claude-0/s/147744282917/scratchpad/az/app/web/public/data/ru-tariff.json", "utf8"));
(setTariff as any)(t);
const lines: any[] = (t.lines as any[]).map((x) => (lineOf as any)(x[0])).filter(Boolean);
const byReg: Record<string, string[]> = {}; const rows: string[] = ["code,reg,cert_rows,decl_rows,line_name"];
for (const l of lines) {
  const listed: any[] = l.listed ?? []; if (!listed.length) continue;
  const regs = [...new Set(listed.map((r) => r.reg))];
  for (const reg of regs) {
    const rs = listed.filter((r) => r.reg === reg && !rowQuestion(r));
    const c = rs.filter((r) => r.doc === "certificate"), d = rs.filter((r) => r.doc === "declaration");
    if (c.length && d.length) { (byReg[reg] ??= []).push(l.code); rows.push([l.code, reg, c.length, d.length, JSON.stringify(String(l.name?.ru ?? l.desc?.ru ?? l.name ?? "").slice(0, 80))].join(",")); }
  }
}
writeFileSync("/tmp/claude-0/s/147744282917/scratchpad/az/runs/t3/repro/sweep-cert-by-purpose.csv", rows.join("\n"));
console.log("BY_PURPOSE", BY_PURPOSE.join(" "), "lines", lines.length);
for (const [reg, cs] of Object.entries(byReg).sort((a, b) => b[1].length - a[1].length)) console.log(reg, cs.length, cs.slice(0, 6).join(" "));
