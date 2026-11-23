import { RULES } from "@core/catalog";
import { itemFor } from "@core/engine";
import type { State } from "@core/types";

/**
 * A certificate of origin the file's rules ask of its supplier. Goods from outside the EAEU and the Arab states need none
 * under ТК ЕАЭС ст. 29, Решение Совета ЕЭК № 49 п. 23, and one a party asks for is its own, which the checks, the
 * release and the
 * declaration never read (engine.ts isAsk): a test that sends one asks it as the rules do for a named producer's
 * anti-dumping rate (O-COO), on the supplier's open request.
 */
export function rulesCoo(st: State, id: string) {
  const s = st.shipments.find((x) => x.id === id)!;
  const it = itemFor(RULES.find((r) => r.id === "O-COO")!, s);
  s.checklist.push(it);
  st.requests.find((r) => r.shipment === id && r.to === s.exporter && r.state === "open")?.keys.push(it.key);
  return it;
}
