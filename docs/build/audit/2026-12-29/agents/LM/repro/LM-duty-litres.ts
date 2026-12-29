// LM-04: пошлина «не менее 2 долларов США за 1 л» (ПП № 2240) на вино в бутылках. Ядро знает литры для акциза
// (payments.ts litresOf: 12 000 бутылок по 0,75 л = 9 000 л), но не для пошлины (tariff.ts specificQty). Печатает PASS
// или FAIL; FAIL, пока минимум по литрам не считается для бутылок.
// Запуск: cd server && npx tsx ../docs/build/audit/2026-12-29/agents/LM/repro/LM-duty-litres.ts
import { installServerEnv, loadTariffFile, tariffPath } from "../../../../../../../server/src/core/env";
import { dutyLine, setRates } from "../../../../../../../web/src/lib/sila/tariff";
import { litresOf } from "../../../../../../../web/src/lib/sila/payments";
installServerEnv(); loadTariffFile(tariffPath(process.env.TARIFF_FILE));
setRates({ USD: 82.081, EUR: 96 }, { date: "2026-12-30", source: "LM" });
const desc = { en: "Вино белое сухое 0,75 л", ru: "Вино белое сухое 0,75 л" };
const bottles: any = { hs: "2204219300", qty: 12000, unit: "pcs", netKg: 15000, grossKg: 15000, value: 40000, currency: "USD", origin: "FR", desc };
const litres: any = { ...bottles, qty: 9000, unit: "l" };
const who: any = { origin: "FR", day: "2027-01-11" };
const a: any = dutyLine(bottles, { currency: "USD" }, false, who), b: any = dutyLine(litres, { currency: "USD" }, false, who);
console.log(`литры по описанию (для акциза): ${litresOf(bottles)}`);
console.log(`${Math.abs(a.rub - b.rub) < 1 ? "PASS" : "FAIL"} пошлина: бутылки ${a.rub} ₽ (минимум не посчитан: ${a.minimumOpen ?? "нет"}), те же 9 000 л ${b.rub} ₽`);
