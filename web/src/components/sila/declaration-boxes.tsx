"use client";
import { useState } from "react";
import { Check } from "lucide-react";
import { btn, Card, CardHeader, cx, DayInput, field } from "@/components/ui";
import { useSay } from "@/components/sila/bits";
import { DECLARATION_UI } from "@/lib/sila/broker-ui";
import { statedBoxes } from "@/lib/sila/declared";
import { boxesToFill, litresToState } from "@/lib/sila/filing";
import { canEditDeclaration, canRecordBrokerContract, type Actor } from "@/lib/sila/policy";
import { recordBrokerContract, stateDeclarationBoxes } from "@/lib/sila/store";
import { mandateInForce } from "@/lib/sila/view";
import type { Shipment, State } from "@/lib/sila/types";

/**
 * What the declaration states that no document on the file gives, filled in by the broker preparing it (the owner, 21
 * December 2026): the office of entry (графа 29) at a post inland, and the preliminary information's number by road
 * (графа 44). Signing waits for them, as the sheet says (filing.ts declarationGaps). The broker's contract with the client
 * (графа 54) is added here too where it isn't recorded, never asked: Sila files no declaration (the owner, 22 December).
 */
export function DeclarationBoxes({ st, actor, s, consignor }: { st: State; actor: Actor; s: Shipment; consignor?: string }) {
  const say = useSay();
  const boxes = boxesToFill(st, s);
  const stated = statedBoxes(s);
  const [entryPost, setEntryPost] = useState(stated.entryPost ?? "");
  const [preNo, setPreNo] = useState(stated.preNo ?? "");
  const [wagons, setWagons] = useState(stated.wagons ?? "");
  // (a line's litres, where excise is due on it by the litre and no confirmed line gives them: Obs-18j)
  const lines = litresToState(st, s);
  const [litres, setLitres] = useState<Record<string, string>>(() => Object.fromEntries(Object.entries(stated.litres).map(([k, v]) => [k, String(v)])));
  const [contractNo, setContractNo] = useState(""), [contractOn, setContractOn] = useState("");
  const m = s.broker ? mandateInForce(st, s.importer, s.broker) : undefined;
  const contract = m && !m.contract && canRecordBrokerContract(m, actor) ? m : undefined;
  if ((!boxes.length && !lines.length && !contract) || !canEditDeclaration(s, actor)) return null;
  const contractReady = !!contract && !!contractNo.trim() && !!contractOn;
  const litresNow = (n: number) => (litres[String(n)] ?? "").trim().replace(",", ".");
  const litresChanged = lines.filter((x) => litresNow(x.line) !== String(stated.litres[String(x.line)] ?? ""));
  const boxesChanged = (boxes.includes("entryPost") && entryPost.trim() !== (stated.entryPost ?? "")) || (boxes.includes("preNo") && preNo.trim() !== (stated.preNo ?? "")) || (boxes.includes("wagons") && wagons.trim() !== (stated.wagons ?? "")) || litresChanged.length > 0;
  const changed = boxesChanged || contractReady;
  return (
    <Card>
      <CardHeader title={say(DECLARATION_UI.boxesYouFill)} sub={boxes.length || lines.length ? say(DECLARATION_UI.boxesYouFillSub) : undefined} />
      <form className="space-y-3 px-5 py-4" onSubmit={(e) => { e.preventDefault();
        if (contractReady) void recordBrokerContract(actor, contract.id, contractNo.trim(), contractOn);
        if (boxesChanged) stateDeclarationBoxes(actor, s.id, { ...(boxes.includes("entryPost") ? { entryPost: entryPost.trim() } : {}), ...(boxes.includes("preNo") ? { preNo: preNo.trim() } : {}), ...(boxes.includes("wagons") ? { wagons: wagons.trim() } : {}),
          ...(litresChanged.length ? { litres: Object.fromEntries(litresChanged.map((x) => [String(x.line), litresNow(x.line) ? Number(litresNow(x.line)) : null])) } : {}) }, consignor); }}>
        {boxes.includes("entryPost") && <div>
          <label htmlFor="decl-entry-post" className="block text-[12.5px] font-medium text-fg">{say(DECLARATION_UI.entryPost)}</label>
          <input id="decl-entry-post" value={entryPost} onChange={(e) => setEntryPost(e.target.value)} inputMode="numeric" maxLength={8} autoComplete="off" spellCheck={false} className={cx(field, "ltr font-mono")} />
        </div>}
        {boxes.includes("preNo") && <div>
          <label htmlFor="decl-pre-no" className="block text-[12.5px] font-medium text-fg">{say(DECLARATION_UI.preNo)}</label>
          <input id="decl-pre-no" value={preNo} onChange={(e) => setPreNo(e.target.value)} placeholder="RU/211226/000000123" maxLength={20} autoComplete="off" spellCheck={false} className={cx(field, "ltr font-mono")} />
        </div>}
        {boxes.includes("wagons") && <div>
          <label htmlFor="decl-wagons" className="block text-[12.5px] font-medium text-fg">{say(DECLARATION_UI.wagons)}</label>
          <input id="decl-wagons" value={wagons} onChange={(e) => setWagons(e.target.value)} placeholder="52012345, 52012346" maxLength={200} autoComplete="off" spellCheck={false} className={cx(field, "ltr font-mono")} />
        </div>}
        {lines.map((x) => <div key={x.line}>
          <label htmlFor={`decl-litres-${x.line}`} className="block text-[12.5px] font-medium text-fg">{say(x.label)}</label>
          <input id={`decl-litres-${x.line}`} value={litres[String(x.line)] ?? ""} onChange={(e) => setLitres({ ...litres, [String(x.line)]: e.target.value })} inputMode="decimal" autoComplete="off" className={cx(field, "ltr font-mono")} />
        </div>)}
        {contract && <div className="grid gap-3 sm:grid-cols-[1fr_12rem]">
          <div>
            <label htmlFor="decl-contract-no" className="block text-[12.5px] font-medium text-fg">{say(DECLARATION_UI.contractNo)}</label>
            <input id="decl-contract-no" value={contractNo} onChange={(e) => setContractNo(e.target.value)} maxLength={40} autoComplete="off" spellCheck={false} className={cx(field, "ltr font-mono")} />
          </div>
          <div>
            <label htmlFor="decl-contract-on" className="block text-[12.5px] font-medium text-fg">{say(DECLARATION_UI.contractOn)}</label>
            <DayInput id="decl-contract-on" value={contractOn} onChange={(e) => setContractOn(e.target.value)} className={cx(field, "ltr")} />
          </div>
        </div>}
        <button disabled={!changed} className={cx(btn.secondary)}><Check className="size-4" />{say(DECLARATION_UI.saveBoxes)}</button>
      </form>
    </Card>
  );
}
