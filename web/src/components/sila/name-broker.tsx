"use client";
import { useState } from "react";
import { useT } from "../i18n-provider";
import { useSay } from "./bits";
import { btn, cx, field, label, Modal, Select } from "../ui";
import type { Me } from "@/lib/sila/me";
import { nameBroker } from "@/lib/sila/store";
import { canNameBroker } from "@/lib/sila/policy";
import type { Shipment } from "@/lib/sila/types";
import { appointedByWords, brokerageTakesWords, nameBrokerForWords } from "@/lib/sila/org-words";
import { brokersToName } from "@/lib/sila/engine";
import { T_NAME_BROKER_UI } from "@/lib/sila/trade-ui";
import { UI } from "@/lib/sila/ui-words";

const isEmail = (x: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x.trim());

/**
 * The party the importer left the customs clearance to names the brokerage that clears the shipment: one on Sila, or
 * another by its e-mail, which Sila invites. The importer then signs its appointment (actions.ts nameBroker).
 */
export function NameBroker({ s, me, open, onClose }: { s: Shipment; me: Me; open: boolean; onClose: () => void }) {
  const { L } = useT();
  const say = useSay();
  const st = me.st;
  const importer = L(st.orgs[s.importer]?.short ?? { en: "", ar: "" });
  // (the importer's own appointed brokers first, marked: the rules core's list, engine.ts brokersToName)
  const onSila = brokersToName(st, s);
  const [pick, setPick] = useState("");
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const byEmail = pick === "__email";
  const ok = byEmail ? isEmail(email) : !!pick;
  if (!canNameBroker(s, me.actor)) return null;
  const go = () => { nameBroker(me.actor, s.id, byEmail ? { email: email.trim(), ...(name.trim() ? { name: name.trim() } : {}) } : pick); onClose(); };
  return (
    <Modal open={open} onClose={onClose} title={say(nameBrokerForWords(s.id))}
      footer={<><button onClick={onClose} className={btn.secondary}>{say(UI.cancel)}</button>
        <button disabled={!ok} onClick={go} className={btn.primary}>{say(T_NAME_BROKER_UI.nameTheBroker)}</button></>}>
      <div className="space-y-3">
        <p className="text-[13px] text-muted">{say(brokerageTakesWords(importer))}</p>
        <div>
          <label className={label} htmlFor="nb-broker">{say(T_NAME_BROKER_UI.customsBrokerage)}</label>
          <Select id="nb-broker" value={pick} onChange={(e) => setPick(e.target.value)} className={field}>
            <option value="" disabled>{say(UI.choose)}</option>
            {onSila.map(({ org: o, appointed }) => <option key={o.id} value={o.id}>{L(o.name)}{o.ids.brokerLicence ? ` · ${o.ids.brokerLicence}` : ""}{appointed ? ` · ${say(appointedByWords(importer))}` : ""}</option>)}
            <option value="__email">{say(T_NAME_BROKER_UI.anotherBrokerageByItsE)}</option>
          </Select>
        </div>
        {byEmail && (
          <div className="grid gap-3 sm:grid-cols-2">
            <div><label className={label} htmlFor="nb-name">{say(T_NAME_BROKER_UI.brokerageSName)}</label><input id="nb-name" autoComplete="off" value={name} onChange={(e) => setName(e.target.value)} className={field} /></div>
            <div><label className={label} htmlFor="nb-email">{say(T_NAME_BROKER_UI.itsEMail)}</label><input id="nb-email" type="email" autoComplete="off" value={email} onChange={(e) => setEmail(e.target.value)} className={cx(field, "ltr")} /></div>
            <p className="text-[12.5px] text-muted sm:col-span-2">{say(T_NAME_BROKER_UI.notOnSilaYetSila)}</p>
          </div>
        )}
      </div>
    </Modal>
  );
}
