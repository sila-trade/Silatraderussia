"use client";
import { useState } from "react";
import { homeDay } from "@/lib/format";
import { clock } from "@/lib/sila/env";
import { DUTY_BASIS, RETURNED } from "@/lib/sila/exemptions";
import type { Me } from "@/lib/sila/me";
import { exemptionFrom, exemptLines } from "@/lib/sila/policy";
import { recordDutyExempt } from "@/lib/sila/store";
import { DUTY_BASES, type DutyBasis, type Shipment } from "@/lib/sila/types";
import { useT } from "../i18n-provider";
import { btn, cx, DayInput, field, label, Modal, Select } from "../ui";
import { useSay } from "./bits";
import { bodyDecidesWords, certCoversWords } from "@/lib/sila/watch-words";
import { A_INDUSTRY_UI } from "@/lib/sila/account-ui";
import { UI } from "@/lib/sila/ui-words";

/**
 * A body's duty exemption for this shipment: the importer applied to the body (Minpromtorg under its certificate, customs, the
 * ministry, the authority empowered), which sent the exemption to the customs system; for goods returned, customs reads
 * their export declaration. Its reference and day are recorded here; the duty estimate then leaves out the lines it
 * covers (after a repair abroad, it charges only the value the repair added), and the broker claims it on the
 * declaration. `basis` "industry": Minpromtorg's, offered where the importer's certificate covers the goods.
 */
export function RecordIndustry({ s, me, open, onClose, basis: fixed }: { s: Shipment; me: Me; open: boolean; onClose: () => void; basis?: DutyBasis }) {
  const say = useSay();
  const { L } = useT();
  const today = homeDay(clock()), opened = exemptionFrom(me.st, s);
  const [basis, setBasis] = useState<DutyBasis | "">(fixed ?? "");
  const [ref, setRef] = useState("");
  const [on, setOn] = useState(today);
  const [added, setAdded] = useState("");
  const [left, setLeft] = useState<string[]>([]);
  const k = (fixed ?? basis) || undefined, x = k ? DUTY_BASIS[k] : undefined;
  const returned = !!k && RETURNED.includes(k);
  const may = k ? exemptLines(me.st, s, k) : [];
  const lines = s.lines.filter((l) => may.includes(l.hs));
  const codes = k === "industry" ? may : may.filter((c) => !left.includes(c));
  const from = returned ? undefined : opened;
  const ok = !!k && !!ref.trim() && !!on && on <= today && (!from || on >= from) && codes.length > 0 && (k !== "repaired" || Number(added) > 0);
  const cert = me.org.industry?.ref ?? "";
  return (
    <Modal open={open} onClose={onClose} title={fixed === "industry" ? say(A_INDUSTRY_UI.recordTheExemptionForThisShipment) : say(A_INDUSTRY_UI.recordADutyExemptionFor)}
      footer={<>
        <button onClick={onClose} className={btn.secondary}>{say(UI.cancel)}</button>
        <button disabled={!ok} onClick={() => { recordDutyExempt(me.actor, s.id, k!, ref.trim(), new Date(`${on}T12:00:00Z`).toISOString(), k === "industry" ? undefined : codes, k === "repaired" ? Number(added) : undefined); setRef(""); onClose(); }} className={btn.primary}>{say(A_INDUSTRY_UI.recordIt)}</button>
      </>}>
      <div className="space-y-3">
        {!fixed && <div><label className={label} htmlFor="de-basis">{say(A_INDUSTRY_UI.exemptAs)}</label>
          <Select id="de-basis" value={basis} onChange={(e) => { setBasis(e.target.value as DutyBasis); setLeft([]); }} className={field}>
            <option value="" disabled>{say(UI.choose)}</option>
            {DUTY_BASES.filter((b) => exemptLines(me.st, s, b).length > 0).map((b) => <option key={b} value={b}>{L(DUTY_BASIS[b].row)}</option>)}
          </Select></div>}
        {k === "industry"
          ? <p className="text-[13px] text-muted">{say(certCoversWords(cert, lines.length, s.lines.length))}</p>
          : x && <p className="text-[13px] text-muted">{L(x.hint)} {returned
            ? say(A_INDUSTRY_UI.customsDecidesItOnThe)
            : say(bodyDecidesWords(x.body))} <span className="text-faint">{L(x.law)}</span></p>}
        {k && <div className="grid gap-3 sm:grid-cols-2">
          <div><label className={label} htmlFor="ie-ref">{L(x!.ref)}</label><input id="ie-ref" value={ref} maxLength={80} onChange={(e) => setRef(e.target.value)} className={cx(field, "ltr")} /></div>
          <div><label className={label} htmlFor="ie-on">{returned ? say(A_INDUSTRY_UI.exportedOn) : say(A_INDUSTRY_UI.issuedOn)}</label><DayInput id="ie-on" value={on} min={from} max={today} onChange={(e) => setOn(e.target.value)} className={cx(field, "ltr")} /></div>
          {k === "repaired" && <div><label className={label} htmlFor="ie-added">{say(A_INDUSTRY_UI.valueTheRepairAddedIn)}</label><input id="ie-added" type="number" min={0} step="any" value={added} onChange={(e) => setAdded(e.target.value)} className={cx(field, "ltr")} /></div>}
        </div>}
        {k && k !== "industry" && lines.length > 1 && <fieldset><legend className={label}>{say(A_INDUSTRY_UI.theLinesItCovers)}</legend>
          <div className="space-y-1">{lines.map((l) => <label key={l.hs} className="flex items-center gap-2 text-[13px]"><input type="checkbox" checked={!left.includes(l.hs)} onChange={(e) => setLeft(e.target.checked ? left.filter((c) => c !== l.hs) : [...left, l.hs])} /><span className="ltr">{l.hs}</span> {L(l.desc)}</label>)}</div>
        </fieldset>}
      </div>
    </Modal>
  );
}
