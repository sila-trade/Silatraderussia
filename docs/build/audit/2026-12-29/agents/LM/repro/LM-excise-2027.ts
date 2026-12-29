// LM: акциз 2027 года в ядре против ставок НК РФ ст. 193 в ред. 363-ФЗ от 30.11.2026 (практика: ppt.ru 01.12.2026,
// buh.ru 25.12.2026). Печатает PASS или FAIL по каждой позиции; FAIL, пока ставка 2027 года в ядре прежняя.
// Запуск из корня репозитория: server/node_modules/.bin/tsx docs/build/audit/2026-12-29/agents/LM/repro/LM-excise-2027.ts
import { exciseLine } from "../../../../../../../web/src/lib/sila/payments";
const want: [string, Parameters<typeof exciseLine>[0], number][] = [
  // [что, строка инвойса, ожидаемый акциз 2027 года по 363-ФЗ, руб.]
  ["вино 2204 21, 1000 л", { hs: "2204210000", qty: 1000, unit: "l", netKg: 0, excise: "wine" }, 158 * 1000],
  ["спирт. напиток 40 %, 1000 л", { hs: "2208601100", qty: 1000, unit: "l", netKg: 0, abv: 40 }, 878 * 400],
  ["легковой 180 л. с., 1 шт.", { hs: "8703238100", qty: 1, unit: "pcs", netKg: 1500, hp: 180 }, 653 * 180],
  ["легковой 250 л. с., 1 шт.", { hs: "8703239010", qty: 1, unit: "pcs", netKg: 1800, hp: 250 }, 1069 * 250],
];
for (const [what, line, rub] of want) {
  const r = exciseLine(line, "2027-01-11");
  const got = r && "rub" in r ? r.rub : JSON.stringify(r);
  console.log(`${got === rub ? "PASS" : "FAIL"} ${what}: ядро на 11.01.2027 ${got} ₽, по 363-ФЗ ${rub} ₽`);
}
