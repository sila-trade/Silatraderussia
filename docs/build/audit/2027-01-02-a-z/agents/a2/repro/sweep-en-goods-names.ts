import { setTariff, lineOf } from "@core/tariff";
import * as T from "@core/tariff";
import { readFileSync, writeFileSync } from "node:fs";
const J = JSON.parse(readFileSync("/tmp/claude-0/s/147744282917/scratchpad/az/app/web/public/data/ru-tariff.json", "utf8")); (setTariff as any)(J);
const codes: string[] = [...new Set(JSON.stringify(J).match(/\b\d{10}\b/g) ?? [])];
const rows: string[] = ["code,en,ru,why"]; let n = 0;
for (const c of codes) { const l: any = (lineOf as any)(c); if (!l) continue; n++; const g: any = (T as any).goodsName([l]); const en = g.en ?? "";
  const why = /\(\s*$|\(\s*and\b|\( and/.test(en) || (en.split("(").length !== en.split(")").length && !en.endsWith("…")) ? "unbalanced bracket" : /^(Metal|Wooden|Plastic|Other|Of [a-z]+)\b[^a-z]*,?\s*(for|of)\b/i.test(en) ? "no noun" : /[А-Яа-яЁё]/.test(en) ? "cyrillic" : "";
  if (why) rows.push([c, JSON.stringify(en), JSON.stringify(g.ru), why].join(",")); }
writeFileSync("/tmp/claude-0/s/147744282917/scratchpad/az/runs/t3/repro/sweep-en-goods-names.csv", rows.join("\n"));
console.log("lines", n, "flagged", rows.length - 1, rows.slice(1, 12).join("\n"));
