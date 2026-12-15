"use client";
import { useState } from "react";
import { useSay } from "./bits";
import { btn, cx, DayInput, field, label, Modal } from "../ui";
import { recordClient } from "@/lib/sila/store";
import { BROKER_CLIENTS_UI, BROKER_DESK_UI } from "@/lib/sila/broker-ui";
import { UI } from "@/lib/sila/ui-words";
import { useMe } from "@/lib/sila/me";
import { recordsClients } from "@/lib/sila/policy";

const NO_CLIENT = { name: "", inn: "", kpp: "", email: "", no: "", on: "" };

/**
 * A client whose contract was signed outside Sila, recorded by its customs representative or its forwarder (name, ИНН,
 * КПП, the contract's number and date, its e-mail if given): its shipments are then the recorder's to open
 * (actions.ts recordClient). `onDone`: the client recorded.
 */
export function RecordClient({ open, onClose, onDone }: { open: boolean; onClose: () => void; onDone: (org: string) => void }) {
  const me = useMe();
  const say = useSay();
  const [rec, setRec] = useState(NO_CLIENT);
  const close = () => { setRec(NO_CLIENT); onClose(); };
  if (!me || !recordsClients(me.st, me.actor)) return null;
  const recOk = !!rec.name.trim() && /^\s*\d{10}(\d{2})?\s*$/.test(rec.inn) && (!rec.kpp.trim() || /^\d{4}[\dA-Z]{2}\d{3}$/.test(rec.kpp.trim())) && (!rec.email.trim() || /\S+@\S+\.\S+/.test(rec.email)) && !!rec.no.trim() && !!rec.on;
  return (
    <Modal open={open} onClose={close} title={say(BROKER_DESK_UI.recordAClient)}
      footer={<><button onClick={close} className={btn.ghost}>{say(UI.cancel)}</button>
        <button disabled={!recOk} onClick={async () => {
          const org = await recordClient(me.actor, { name: rec.name.trim(), inn: rec.inn.trim(), ...(rec.kpp.trim() ? { kpp: rec.kpp.trim() } : {}), ...(rec.email.trim() ? { email: rec.email.trim() } : {}), contract: { no: rec.no.trim(), on: rec.on } });
          if (org) { setRec(NO_CLIENT); onDone(org); }
        }} className={btn.primary}>{say(BROKER_CLIENTS_UI.record)}</button></>}>
      <p className="mb-3 text-[13px] text-muted">{say(BROKER_DESK_UI.recordAClientHint)}</p>
      <div className="space-y-3">
        <div><label className={label} htmlFor="rec-name">{say(BROKER_DESK_UI.companyName)}</label><input id="rec-name" value={rec.name} onChange={(e) => setRec({ ...rec, name: e.target.value })} className={field} /></div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div><label className={label} htmlFor="rec-inn">{say(BROKER_DESK_UI.inn)}</label><input id="rec-inn" inputMode="numeric" value={rec.inn} onChange={(e) => setRec({ ...rec, inn: e.target.value })} className={cx(field, "ltr")} /></div>
          <div><label className={label} htmlFor="rec-kpp">{say(BROKER_DESK_UI.kpp)}</label><input id="rec-kpp" value={rec.kpp} onChange={(e) => setRec({ ...rec, kpp: e.target.value.toUpperCase() })} className={cx(field, "ltr")} /></div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div><label className={label} htmlFor="rec-no">{say(BROKER_CLIENTS_UI.contractNo)}</label><input id="rec-no" value={rec.no} onChange={(e) => setRec({ ...rec, no: e.target.value })} className={field} /></div>
          <div><label className={label} htmlFor="rec-on">{say(BROKER_CLIENTS_UI.contractOn)}</label><DayInput id="rec-on" value={rec.on} onChange={(e) => setRec({ ...rec, on: e.target.value })} className={field} /></div>
        </div>
        <div><label className={label} htmlFor="rec-email">{say(BROKER_DESK_UI.emailOptional)}</label><input id="rec-email" type="email" value={rec.email} onChange={(e) => setRec({ ...rec, email: e.target.value })} className={cx(field, "ltr")} /></div>
      </div>
    </Modal>
  );
}
