"use client";
import { useState } from "react";
import { btn, cx } from "@/components/ui";

import { useT } from "@/components/i18n-provider";
import type { Blocker } from "@/lib/sila/refuse";
import { useSay } from "./bits";
import { stillOpenThingsWords } from "@/lib/sila/count-words";
import { T_GO_AHEAD_UI } from "@/lib/sila/trade-ui";

/**
 * A step's button that may go past what the procedure still has open (its flags, procedure.ts). With nothing open it
 * takes the step. With something open it asks once, naming what is open (unless the screen lists it already), and the
 * step then records on the file what was open: going ahead is the user's call, never Sila's (docs/adr/0018).
 */
export function GoAhead({ open, onGo, anyway, listed, className, children, disabled }: {
  open: readonly Blocker[]; onGo: () => void;
  /** the confirming button, e.g. "Prepare it anyway" */
  anyway: string;
  /** the screen already lists what is open: the question doesn't repeat it */
  listed?: boolean;
  className?: string; children: React.ReactNode; disabled?: boolean;
}) {
  const { L } = useT();
  const say = useSay();
  const [asking, setAsking] = useState(false);
  if (!asking || !open.length) return <button disabled={disabled} onClick={() => (open.length ? setAsking(true) : onGo())} className={className}>{children}</button>;
  return (
    <div role="alertdialog" aria-label={anyway} className="space-y-2 rounded-xl bg-warn-soft px-3 py-2.5 text-[12.5px] text-warn">
      {listed
        ? <p>{open.length === 1 ? say(T_GO_AHEAD_UI.oneThingListedHereIs) : say(stillOpenThingsWords(open.length))}</p>
        : <ul className="list-disc space-y-0.5 ps-4">{open.map((x, i) => <li key={i}>{L(x.reason)}</li>)}</ul>}
      <p>{say(T_GO_AHEAD_UI.youCanGoAheadNow)}</p>
      <div className="flex flex-wrap gap-2">
        <button onClick={() => { setAsking(false); onGo(); }} className={cx(btn.primary, "px-3 py-1.5 text-[12.5px]")}>{anyway}</button>
        <button onClick={() => setAsking(false)} className={cx(btn.ghost, "px-3 py-1.5 text-[12.5px]")}>{say(T_GO_AHEAD_UI.notNow)}</button>
      </div>
    </div>
  );
}
