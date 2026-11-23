"use client";
import { homeDay, homeStart } from "@/lib/format";
import { billOn, hasAgent } from "@/lib/sila/catalog";
import { agentFieldFor, departedField } from "@/lib/sila/mode-words";
import { addDays, DAY, houseBillExpected } from "@/lib/sila/engine";
export { readContainers } from "@/lib/sila/engine";
import type { NewParty } from "@/lib/sila/actions";
import type { Me } from "@/lib/sila/me";
import type { Mode, Shipment, State } from "@/lib/sila/types";
import { useT } from "../i18n-provider";
import { cx, field, label, Select } from "../ui";
import { useSay, useTx } from "./bits";
import { RequiredNote, required } from "./entry";
import { HOME } from "@/lib/sila/home";
import { agentsFor } from "@/lib/sila/carrier";
import { containersAsOnWords } from "@/lib/sila/file-words";
import { T_SAILING_UI } from "@/lib/sila/trade-ui";
import { UI } from "@/lib/sila/ui-words";
import { NewCompanyFields, newCompany, newCompanyOk } from "./new-company";

/** Move a timestamp to another day in Kuwait, keeping its time of day. */
/** A day picked for a date, keeping its time of day; a date not known before starts that day in Kuwait. */
export const onDay = (iso: string | undefined, day: string) => (iso ? addDays(iso, Math.round((new Date(day).getTime() - new Date(homeDay(iso)).getTime()) / DAY)) : homeStart(day));

export type SailingValue = { etd: string; eta: string; agent?: string | NewParty; containers?: string };

/** A new party given by name and e-mail is complete enough to be told by Sila. */
export const partyOk = (x: string | NewParty | undefined) => typeof x !== "object" || newCompanyOk(x);

/**
 * The shipping agent at the arrival port, who issues the delivery order: one already on Sila, or someone else by name
 * and e-mail (Sila sends them the file's link), or not known yet.
 */
export function AgentPicker({ id, value, onChange, st, title, mode, s, issuer }: { id: string; value: string | NewParty | undefined; onChange: (v: string | NewParty | undefined) => void; st: Pick<State, "orgs"> & Partial<Pick<State, "shipments" | "docs">>; title: string; mode: Mode; s?: Shipment; issuer?: string }) {
  const { L } = useT();
  const say = useSay();
  // the likeliest agent first, then the agents here (carrier.ts agentsFor), and the one the file names now if it isn't
  // one of them
  const listed = agentsFor(st, mode, s, issuer);
  const now = typeof value === "string" && st.orgs[value] && !listed.some((x) => x.org.id === value) ? [{ org: st.orgs[value], label: st.orgs[value].short }] : [];
  const agents = [...listed.slice(0, 1), ...now, ...listed.slice(1)];
  const other = typeof value === "object";
  return (
    <div className="space-y-2">
      <label className={label} htmlFor={id}>{title}</label>
      <Select id={id} value={other ? "__new" : value ?? ""} onChange={(e) => onChange(e.target.value === "__new" ? newCompany(HOME.country) : e.target.value || undefined)} className={field}>
        <option value="">{say(T_SAILING_UI.notKnownYet)}</option>
        {agents.map((x) => <option key={x.org.id} value={x.org.id}>{L(x.label)}</option>)}
        <option value="__new">{say(T_SAILING_UI.someoneElse)}</option>
      </Select>
      {other && <NewCompanyFields id={id} value={value} onChange={onChange} nameLabel={say(UI.company)} emailLabel={say(T_SAILING_UI.eMailForDeliveryOrders)} />}
    </div>
  );
}


/**
 * The sailing as the transport document shows it, confirmed by the sender: when the goods left and when they arrive,
 * and (by sea or air, if the file doesn't know yet) the agent at arrival who issues the delivery order. The container
 * numbers are asked here unless the document's own form already asks them.
 */
export function SailingFields({ s, me, value, onChange, containers = true, issuer }: { s: Shipment; me: Me; value: SailingValue; onChange: (v: SailingValue) => void; containers?: boolean; issuer?: string }) {
  const tx = useTx(), say = useSay();
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <div><label className={label} htmlFor="sail-etd">{say(departedField(s.mode))}</label><input id="sail-etd" type="date" value={value.etd} onChange={(e) => onChange({ ...value, etd: e.target.value })} className={cx(field, !value.etd && required)} />{!value.etd && <RequiredNote />}</div>
      <div><label className={label} htmlFor="sail-eta">{s.mode === "land" ? say(T_SAILING_UI.expectedAtTheBorderCarrier) : say(T_SAILING_UI.expectedToArriveCarrierS)}</label><input id="sail-eta" type="date" min={value.etd} value={value.eta} onChange={(e) => onChange({ ...value, eta: e.target.value })} className={cx(field, !value.eta && required)} />{!value.eta && <RequiredNote />}</div>
      {s.mode === "sea" && containers && (
        <div className="sm:col-span-2">
          <label className={label} htmlFor="sail-containers">{say(containersAsOnWords(billOn(s)))}</label>
          <input id="sail-containers" value={value.containers ?? ""} onChange={(e) => onChange({ ...value, containers: e.target.value.toUpperCase() })} className={cx(field, "ltr font-mono")} placeholder={say(T_SAILING_UI.noneSharedContainer)} />
          <p className="mt-1 text-[12px] text-faint">{say(T_SAILING_UI.theImporterReturnsEachOne)}</p>
        </div>
      )}
      {hasAgent(s.mode) && !s.agent && (
        <div className="sm:col-span-2">
          <AgentPicker id="sail-agent" mode={s.mode} s={s} issuer={issuer} value={value.agent} onChange={(agent) => onChange({ ...value, agent })} st={me.st} title={((f) => tx(f.en, f.ar, f.ru))(agentFieldFor(s.mode, houseBillExpected(me.st, s)))} />
        </div>
      )}
    </div>
  );
}

