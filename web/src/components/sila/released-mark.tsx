"use client";
import { useState } from "react";
import { Check } from "lucide-react";
import { homeDayOf } from "@/lib/format";
import type { Me } from "@/lib/sila/me";
import { recordEarlyRelease, recordRelease } from "@/lib/sila/store";
import type { Shipment } from "@/lib/sila/types";
import { btn, cx, DayInput, field, label, Modal, Select } from "../ui";
import { RELEASED_MARK_UI } from "@/lib/sila/broker-ui";
import { useSay } from "@/components/sila/bits";
import { declarationOf } from "@/lib/sila/engine";
import { canRecordEarlyRelease, canRecordRelease } from "@/lib/sila/policy";
import type { EarlyReleaseBasis } from "@/lib/sila/types";

/**
 * Marking the goods released by customs, confirmed: the day customs released them, and nothing else (the owner, 24
 * December, c57: no number is asked). Offered once the goods have arrived (policy.ts canRecordRelease; the owner, 6
 * November). Goods released before
 * their declaration, on the declarant's application (ст. 120), are marked as that, with the application's number and what
 * it was filed as: the declaration is then owed (policy.ts canRecordEarlyRelease; QA WL-05).
 */
export function MarkReleased({ s, me, open, onClose }: { s: Shipment; me: Me; open: boolean; onClose: () => void }) {
  const say = useSay();
  const onDecl = canRecordRelease(me.st, me.actor, s), early = canRecordEarlyRelease(me.st, me.actor, s);
  const today = homeDayOf(new Date().toISOString()), from = onDecl ? homeDayOf(declarationOf(s).approvedAt) : "";
  const [on, setOn] = useState(today);
  const [ref, setRef] = useState("");
  const [how, setHow] = useState<"declaration" | "early">(onDecl ? "declaration" : "early");
  const [basis, setBasis] = useState<EarlyReleaseBasis | "">("");
  const isEarly = how === "early" && early;
  const okRef = !isEarly || /^[A-Za-zА-Яа-яЁё0-9][A-Za-zА-Яа-яЁё0-9/.-]{2,39}$/.test(ref.trim());
  const okDay = !!on && on <= today && (isEarly || !from || on >= from);
  const go = () => {
    if (isEarly) recordEarlyRelease(me.actor, s.id, { ref: ref.trim(), basis: basis as EarlyReleaseBasis, on });
    else recordRelease(me.actor, s.id, { on });
    onClose();
  };
  return (
    <Modal open={open} onClose={onClose} title={say(RELEASED_MARK_UI.markTheGoodsReleased)}
      footer={<>
        <button onClick={onClose} className={btn.secondary}>{say(RELEASED_MARK_UI.notYet)}</button>
        <button disabled={!okDay || !okRef || (isEarly && !basis)} onClick={go} className={btn.primary}><Check className="size-4" />{say(RELEASED_MARK_UI.markAsReleased)}</button>
      </>}>
      {onDecl && early && <div role="radiogroup" className="mb-3 flex flex-wrap gap-2">
        {(["declaration", "early"] as const).map((k) => <button key={k} type="button" role="radio" aria-checked={how === k} onClick={() => setHow(k)}
          className={cx(how === k ? btn.secondary : btn.ghost, "text-[13px]")}>{say(k === "early" ? RELEASED_MARK_UI.beforeTheDeclaration : RELEASED_MARK_UI.onTheDeclaration)}</button>)}
      </div>}
      <p className="mb-3 text-[13px] leading-relaxed text-muted">{say(isEarly ? RELEASED_MARK_UI.declarationOwedAfter : RELEASED_MARK_UI.onlyOnceCustomsHasReleased)}</p>
      <label className={label} htmlFor="rel-on">{say(RELEASED_MARK_UI.releasedOn)}</label>
      <DayInput id="rel-on" value={on} min={(!isEarly && from) || undefined} max={today} onChange={(e) => setOn(e.target.value)} className={field} />
      {isEarly && <>
        <label className={cx(label, "mt-3")} htmlFor="rel-basis">{say(RELEASED_MARK_UI.filedOn)}</label>
        <Select id="rel-basis" value={basis} onChange={(e) => setBasis(e.target.value as EarlyReleaseBasis)} className={field}>
          {(Object.keys(RELEASED_MARK_UI.basis) as EarlyReleaseBasis[]).map((k) => <option key={k} value={k}>{say(RELEASED_MARK_UI.basis[k])}</option>)}
        </Select>
        <label className={cx(label, "mt-3")} htmlFor="rel-ref">{say(RELEASED_MARK_UI.applicationNumber)}</label>
        <input id="rel-ref" value={ref} onChange={(e) => setRef(e.target.value)} className={field} dir="ltr" autoComplete="off"
          aria-invalid={(!!ref.trim() && !okRef) || undefined} placeholder={say(RELEASED_MARK_UI.asTheCustomsSystemShows)} />
      </>}
    </Modal>
  );
}

/** The button that opens it, where a screen has no dialog state of its own (the declaration sheet). */
export function MarkReleasedButton({ s, me, className }: { s: Shipment; me: Me; className?: string }) {
  const say = useSay();
  const [open, setOpen] = useState(false);
  return <>
    <button onClick={() => setOpen(true)} className={className}><Check className="size-4" />{say(RELEASED_MARK_UI.markAsReleased)}</button>
    <MarkReleased s={s} me={me} open={open} onClose={() => setOpen(false)} />
  </>;
}
