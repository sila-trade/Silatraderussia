"use client";
import { useState } from "react";
import { Check } from "lucide-react";
import { btn, Card, CardHeader, cx, field } from "@/components/ui";
import { useSay } from "@/components/sila/bits";
import { DECLARATION_UI } from "@/lib/sila/broker-ui";
import { statedBoxes } from "@/lib/sila/declared";
import { boxesToFill, litresToState } from "@/lib/sila/filing";
import { canEditDeclaration, type Actor } from "@/lib/sila/policy";
import { stateDeclarationBoxes } from "@/lib/sila/store";
import type { Shipment, State } from "@/lib/sila/types";

/**
 * What the declaration states that no document on the file gives, filled in by the broker preparing it (the owner, 21
 * December 2026): the office of entry (графа 29) at a post inland, and the preliminary information's number by road
 * (графа 44). Signing waits for them, as the sheet says (filing.ts declarationGaps).
 */
export function DeclarationBoxes({ st, actor, s, consignor }: { st: State; actor: Actor; s: Shipment; consignor?: string }) {
  const say = useSay();
  const boxes = boxesToFill(st, s);
  const stated = statedBoxes(s);
  const [entryPost, setEntryPost] = useState(stated.entryPost ?? "");
  const [preNo, setPreNo] = useState(stated.preNo ?? "");
  // (a line's litres, where excise is due on it by the litre and no confirmed line gives them: Obs-18j)
  const lines = litresToState(st, s);
  const [litres, setLitres] = useState<Record<string, string>>(() => Object.fromEntries(Object.entries(stated.litres).map(([k, v]) => [k, String(v)])));
  if ((!boxes.length && !lines.length) || !canEditDeclaration(s, actor)) return null;
  const litresNow = (n: number) => (litres[String(n)] ?? "").trim().replace(",", ".");
  const litresChanged = lines.filter((x) => litresNow(x.line) !== String(stated.litres[String(x.line)] ?? ""));
  const changed = (boxes.includes("entryPost") && entryPost.trim() !== (stated.entryPost ?? "")) || (boxes.includes("preNo") && preNo.trim() !== (stated.preNo ?? "")) || litresChanged.length > 0;
  return (
    <Card>
      <CardHeader title={say(DECLARATION_UI.boxesYouFill)} sub={say(DECLARATION_UI.boxesYouFillSub)} />
      <form className="space-y-3 px-5 py-4" onSubmit={(e) => { e.preventDefault();
        stateDeclarationBoxes(actor, s.id, { ...(boxes.includes("entryPost") ? { entryPost: entryPost.trim() } : {}), ...(boxes.includes("preNo") ? { preNo: preNo.trim() } : {}),
          ...(litresChanged.length ? { litres: Object.fromEntries(litresChanged.map((x) => [String(x.line), litresNow(x.line) ? Number(litresNow(x.line)) : null])) } : {}) }, consignor); }}>
        {boxes.includes("entryPost") && <div>
          <label htmlFor="decl-entry-post" className="block text-[12.5px] font-medium text-fg">{say(DECLARATION_UI.entryPost)}</label>
          <input id="decl-entry-post" value={entryPost} onChange={(e) => setEntryPost(e.target.value)} inputMode="numeric" maxLength={8} autoComplete="off" spellCheck={false} className={cx(field, "ltr font-mono")} />
        </div>}
        {boxes.includes("preNo") && <div>
          <label htmlFor="decl-pre-no" className="block text-[12.5px] font-medium text-fg">{say(DECLARATION_UI.preNo)}</label>
          <input id="decl-pre-no" value={preNo} onChange={(e) => setPreNo(e.target.value)} placeholder="RU/211226/000000123" maxLength={20} autoComplete="off" spellCheck={false} className={cx(field, "ltr font-mono")} />
        </div>}
        {lines.map((x) => <div key={x.line}>
          <label htmlFor={`decl-litres-${x.line}`} className="block text-[12.5px] font-medium text-fg">{say(x.label)}</label>
          <input id={`decl-litres-${x.line}`} value={litres[String(x.line)] ?? ""} onChange={(e) => setLitres({ ...litres, [String(x.line)]: e.target.value })} inputMode="decimal" autoComplete="off" className={cx(field, "ltr font-mono")} />
        </div>)}
        <button disabled={!changed} className={cx(btn.secondary)}><Check className="size-4" />{say(DECLARATION_UI.saveBoxes)}</button>
      </form>
    </Card>
  );
}
