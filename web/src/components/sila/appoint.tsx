"use client";
import { useState } from "react";
import { Handshake } from "lucide-react";
import { SignDrawer } from "../sign-drawer";
import { useT } from "../i18n-provider";
import { btn, cx } from "../ui";
import { useSay } from "./bits";
import type { Me } from "@/lib/sila/me";
import type { Bi } from "@/lib/i18n";
import { appointBroker, endMandate } from "@/lib/sila/store";
import { appointsBroker, canEndMandate } from "@/lib/sila/policy";

// a brokerage's requests (requests-card.ts)
export { invitationsOf, requestsOf, shipmentsAskedOf } from "@/lib/sila/requests-card";
/**
 * Where a file's broker appointment stands. It is never uploaded: the importer signs a broker's appointment in Sila
 * once, and it covers every shipment the importer gives that broker (the owner, 7 November). "invited": the broker
 * isn't on Sila yet; "sign": it is, and the importer signs next; "asked": the broker answers next; "in": the file is the
 * broker's, under the appointment in force.
 */
export { appointStage, type AppointStage } from "@/lib/sila/checklist-words";
// the brokerages waiting for the importer's signature, and the files waiting for each (requests-card.ts)
export { toAppoint, toAppointAlone, waitingFor } from "@/lib/sila/requests-card";
import { waitingFor } from "@/lib/sila/requests-card";
import { T_APPOINT_UI } from "@/lib/sila/trade-ui";
import { APPOINTMENT } from "@/lib/sila/ui-words";
import { listIn } from "@/lib/i18n";
import { fileLine } from "@/lib/sila/titles";

/**
 * Signing a brokerage's appointment where the importer is asked to: its details and the files that go to it, then the
 * importer's signature, once for every shipment it gives that broker.
 */
export function AppointButton({ me, broker, className }: { me: Me; broker: string; className?: string }) {
  const { L } = useT();
  const say = useSay();
  const [open, setOpen] = useState(false);
  const o = me.st.orgs[broker];
  const files = waitingFor(me, broker);
  // whether files through this broker go to customs before arrival is the importer's choice, made before it signs
  const [share, setShare] = useState(true);
  if (!appointsBroker(me.st, me.actor)) return null;
  return (
    <>
      <span className="inline-flex flex-wrap items-center gap-x-3 gap-y-2">
        <label className="flex items-center gap-2 text-[12.5px] text-muted"><input type="checkbox" checked={share} onChange={(e) => setShare(e.target.checked)} className="size-4 accent-[#0e2a4f]" />{say(T_APPOINT_UI.sendMyFilesToCustoms)}</label>
        <button onClick={() => setOpen(true)} className={className ?? cx(btn.primary, "px-3 py-1.5")}><Handshake className="size-4" />{say(T_APPOINT_UI.signTheAppointment)}</button>
      </span>
      <SignDrawer open={open} onClose={() => setOpen(false)} act={{ name: "appointBroker", subject: broker }} title={say(T_APPOINT_UI.customsBrokerAppointment)}
        fields={[{ label: say(T_APPOINT_UI.customsBroker), value: o ? L(o.name) : "" }, { label: say(T_APPOINT_UI.licence), value: o?.ids.brokerLicence ?? "" },
          { label: say(APPOINTMENT.covers), value: say(APPOINTMENT.everyShipment) },
          ...(files.length ? [{ label: files.length === 1 ? say(T_APPOINT_UI.shipment) : say(T_APPOINT_UI.shipments), value: listIn(files.map((s) => L(fileLine(s))), "en", { and: false }) }] : []),
          { label: say(T_APPOINT_UI.sendToCustomsBeforeArrival), value: share ? say(T_APPOINT_UI.yes) : say(T_APPOINT_UI.no) }]}
        confirmLabel={say(T_APPOINT_UI.signAppointment)} onSigned={() => appointBroker(me.actor, broker, share)} />
    </>
  );
}

/** A brokerage waiting for the importer's signature with no file, on a line: who, how it came, and the button. */
export function AppointRow({ me, broker, row }: { me: Me; broker: string; row: { heading: Bi; line?: Bi } }) {
  const say = useSay();
  // the brokerage that invited this client to Sila, or one the client invited that has registered since: its words are
  // the desk's model's (desk-page.ts deskPage)
  const pending = me.st.mandates.find((m) => m.importer === me.org.id && m.broker === broker && m.state === "pending");
  const invitedUs = pending?.invitedBy === broker;
  return (
      <li className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3.5">
        <span className="min-w-0 flex-1 basis-60">
          <span className="block text-[14px] font-semibold text-fg">{say(row.heading)}</span>
          {row.line && <span className="mt-0.5 block text-[12.5px] text-muted">{say(row.line)}</span>}
        </span>
        <AppointButton me={me} broker={broker} />
        {/* not wanted after all (named on a file since closed, or by mistake): withdrawn, as nothing was signed */}
        {pending && canEndMandate(pending, me.actor) && <button onClick={() => endMandate(me.actor, pending.id)} className={cx(btn.ghost, "px-3 py-1.5 text-[12.5px]")}>{invitedUs ? say(T_APPOINT_UI.decline) : say(T_APPOINT_UI.withdraw)}</button>}
      </li>
  );
}
