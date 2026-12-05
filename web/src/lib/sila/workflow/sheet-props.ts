import type { Bi } from "../../i18n";
import type { Actor } from "../policy";
import { approveBlockers } from "../procedure";
import { refusals } from "../refuse";
import { declarationGaps, gapsSaid, sheetRows } from "../filing";
import { declarationOf, declStage, goodsLines, isAsk } from "../engine";
import type { Shipment, State } from "../types";
import { docIn, rowDoc } from "../rows";

const W = { L: (b: Bi) => b.en, tx: (en: string) => en, lang: "en" as const };

/**
 * What a declaration the broker can sign gets wrong, as the broker's own sheet states it (every walk, at every step;
 * journeys.test.ts): signing is allowed only on a sheet that states what the law asks of every item (filing.ts
 * declarationGaps), read from the documents the broker sees, naming every invoice's seller as an exporter and every
 * invoice's number. Undefined when it can't be signed yet, or when nothing is wrong. Held to the walks after the by-hand
 * runs M1-M11 (12-13 November): a sheet ready to sign with the packing list hidden from the broker (D504), a bulk
 * sheet at 0 kg (D507), and a two-supplier sheet naming one exporter and one invoice (D509).
 */
export function signableSheetFault(st: State, s: Shipment, v: State, seen: Shipment, a: Actor): string | undefined {
  const d = declarationOf(s);
  if (!s.broker || a.org !== s.broker || (declStage(s) !== "not_ready" && declStage(s) !== "draft")) return undefined;
  const asDraft = { ...s, declaration: { ...d, state: "draft" as const } };
  if (refusals(approveBlockers(st, asDraft, a)).some((x) => x.code !== "not_licensed")) return undefined;
  const gaps = declarationGaps(v, seen);
  if (gaps.length) return `the broker can sign it, but its sheet doesn't state ${gapsSaid(gaps, goodsLines(v, seen).length).en}`;
  const broker = v.orgs[a.org] ?? st.orgs[a.org];
  if (!broker) return undefined;
  const rows = sheetRows(v, seen, broker, W as never), row = (k: string) => rows.find((r) => r.k === k)?.v ?? "";
  // every seller's invoice in on the file (the supplier it is asked of), by its number: the newest of its own, a copy
  // sent again in answer to a question counting over the first (engine.ts oneDocOf)
  const newest = new Map<string, { number?: string; at: string }>();
  for (const it of s.checklist) {
    if (it.type !== "INV" || !docIn(it) || isAsk(it) || (it.owner !== s.exporter && !s.suppliers?.includes(it.owner))) continue;
    const doc = rowDoc(st, it), was = newest.get(it.owner);
    if (doc && (!was || doc.at >= was.at)) newest.set(it.owner, doc);
  }
  for (const [owner, doc] of newest) {
    const seller = st.orgs[owner];
    if (seller && !row("Exporter").includes(seller.name.en)) return `the broker can sign it, but its exporter reads "${row("Exporter")}", without ${seller.name.en}, whose invoice is on the file`;
    // (each invoice on a line of box 44, DOP-01)
    if (doc.number && !rows.some((r) => r.group === "documents" && r.v.includes(doc.number!))) return `the broker can sign it, but its box 44 lists no invoice ${doc.number}`;
  }
  return undefined;
}
