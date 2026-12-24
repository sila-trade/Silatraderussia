"use client";
import { useState } from "react";
import { Check } from "lucide-react";
import { btn, cx, field } from "@/components/ui";
import { useSay } from "@/components/sila/bits";
import { Explain } from "@/components/sila/explain";
import { DECLARATION_UI } from "@/lib/sila/broker-ui";
import type { Bi } from "@/lib/i18n";
import type { Actor } from "@/lib/sila/policy";
import { stateDeclarationBoxes } from "@/lib/sila/store";
import type { Shipment } from "@/lib/sila/types";

/**
 * What only flags on signing, as a list «Что исправить» (the owner c56): a row per thing, its field where the broker writes
 * it (box 31 in Russian, by item), why under its «?». Signing doesn't wait for them.
 */
export function ToFix({ rows, s, actor, consignor }: { rows: { title: Bi; why?: Bi; item?: number }[]; s: Shipment; actor: Actor; consignor?: string }) {
  const say = useSay();
  const [text, setText] = useState<Record<number, string>>({});
  return (
    <div className="rounded-xl border border-line px-3 py-2.5">
      <div className="text-[12.5px] font-semibold text-fg">{say(DECLARATION_UI.whatToFix)}</div>
      <ul className="mt-1.5 space-y-2.5">
        {rows.map((r, i) => <li key={i} className="text-[12.5px]">
          <div className="flex items-start gap-1">{say(r.title)}{r.why && <Explain title={r.title} body={[r.why]} className="ms-1 shrink-0" />}</div>
          {r.item !== undefined && <form className="mt-1.5 flex gap-2" onSubmit={(e) => { e.preventDefault(); const v = (text[r.item!] ?? "").trim();
            if (v) stateDeclarationBoxes(actor, s.id, { desc31: { [String(r.item)]: v } }, consignor); }}>
            <input id={`decl-desc31-${r.item}`} aria-label={say(r.title)} value={text[r.item] ?? ""} onChange={(e) => setText({ ...text, [r.item!]: e.target.value })} maxLength={1000} className={cx(field, "py-1.5 text-[12.5px]")} />
            <button disabled={!/[А-Яа-яЁё]/.test(text[r.item] ?? "")} className={cx(btn.secondary, "px-3 py-1.5 text-[12.5px]")}><Check className="size-4" />{say(DECLARATION_UI.saveBoxes)}</button>
          </form>}
        </li>)}
      </ul>
    </div>
  );
}
