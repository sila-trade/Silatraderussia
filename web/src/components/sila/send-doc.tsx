"use client";
import { useState } from "react";
import { Send } from "lucide-react";
import type { Me } from "@/lib/sila/me";
import { partyLabel } from "@/lib/sila/plan";
import { roleOn } from "@/lib/sila/parties-card";
import { sendTargets } from "@/lib/sila/policy";
import { sendDoc } from "@/lib/sila/store";
import type { Shipment } from "@/lib/sila/types";
import { useT } from "../i18n-provider";
import { btn, cx, label } from "../ui";
import { T_SEND_DOC_UI } from "@/lib/sila/trade-ui";
import { UI } from "@/lib/sila/ui-words";
import { useSay } from "@/components/sila/bits";

/**
 * Send a document on to other companies on the file (the owner, 8 November: "anyone should be able to send any document
 * or request any document from anyone"): those that don't have it yet, chosen here; they see it from then and are told.
 */
export function SendDoc({ s, me, docId }: { s: Shipment; me: Me; docId: string }) {
  const { L } = useT();
  const say = useSay();
  const [open, setOpen] = useState(false);
  const [to, setTo] = useState<string[]>([]);
  const [sent, setSent] = useState(false);
  const targets = sendTargets(me.st, s, me.actor, docId);
  if (!targets.length && !sent) return null;
  if (sent) return <p className="mt-3 text-[12.5px] text-ok">{say(T_SEND_DOC_UI.sentTheySeeItIn)}</p>;
  if (!open) return <button onClick={() => setOpen(true)} className={cx(btn.secondary, "mt-3")}><Send className="size-4" />{say(T_SEND_DOC_UI.sendTo)}</button>;
  return (
    <fieldset className="mt-3 rounded-xl border border-line bg-white/70 p-3">
      <legend className={cx(label, "px-1")}>{say(T_SEND_DOC_UI.sendItTo)}</legend>
      <div className="space-y-1.5">
        {targets.map((o) => { const role = L(roleOn(me.st, s, o)); return (
          <label key={o} className="flex items-center gap-2 text-[13px]">
            <input type="checkbox" checked={to.includes(o)} onChange={(e) => setTo(e.target.checked ? [...to, o] : to.filter((x) => x !== o))} className="size-4 shrink-0 accent-sea-500" />
            {L(partyLabel(me.st, s, o))}{role ? <span className="text-muted"> · {role}</span> : null}
          </label>
        ); })}
      </div>
      <p className="mt-1.5 text-[12px] text-muted">{say(T_SEND_DOC_UI.theySeeItInThe)}</p>
      <div className="mt-2 flex gap-2">
        <button onClick={() => { setOpen(false); setTo([]); }} className={btn.ghost}>{say(UI.cancel)}</button>
        <button disabled={!to.length} onClick={() => { sendDoc(me.actor, s.id, docId, to); setSent(true); setOpen(false); setTo([]); }} className={btn.primary}>{say(T_SEND_DOC_UI.send)}</button>
      </div>
    </fieldset>
  );
}
