"use client";
import { useT } from "../i18n-provider";
import { DOC } from "@/lib/sila/catalog";
import { roleOn } from "@/lib/sila/parties-card";
import { Badge, Flag, Modal } from "../ui";
import { countryName, useSay } from "./bits";
import { onSilaWords } from "@/lib/sila/bank-words";
import { EmailLine } from "./change-email";
import { KYB_STATUS, kybStatus, kybTone } from "@/lib/sila/kyb";
import type { Me } from "@/lib/sila/me";
import type { Shipment } from "@/lib/sila/types";
import { T_PARTY_UI } from "@/lib/sila/trade-ui";

/**
 * A company on a shipment, as the others on it see it: what it does on this shipment, where it is, whether it is on
 * Sila and verified, the registration and licences it holds, and who Sila e-mails there: its people on Sila, or the
 * address of a company not on Sila yet, which whoever brought it in can correct.
 */
export function PartyModal({ id, s, me, onClose }: { id: string; s: Shipment; me: Me; onClose: () => void }) {
  const { L } = useT();
  const say = useSay();
  const o = me.st.orgs[id];
  if (!o) return null;
  // its role on the file, as every page names it (parties-card.ts roleOn)
  const roles = [L(roleOn(me.st, s, id))].filter(Boolean);
  const status = kybStatus(o);
  const people = Object.values(me.st.people).filter((p) => p.org === id && !p.left && p.email);
  const city = L(o.city);
  const onSila = onSilaWords(me.st, s, id, me.org.id);
  const rows = ([
    [say(T_PARTY_UI.onThisShipment), roles.join(say(T_PARTY_UI.text))],
    [say(T_PARTY_UI.where), o.country ? <span className="inline-flex items-center gap-1.5"><Flag cc={o.country} />{countryName(o.country, L)}{city ? <>{say(T_PARTY_UI.text)}{city}</> : ""}</span> : city],
    [say(T_PARTY_UI.onSila), say(onSila.on)],
    [say(DOC.CR.name), o.ids.cr],
    [say(DOC.IL.name), o.ids.importLicence],
    [say(DOC.CBL.name), o.ids.brokerLicence],
    [say(T_PARTY_UI.carrierCode), o.carrier?.code],
  ] as [string, React.ReactNode][]).filter(([, v]) => v);
  return (
    <Modal open onClose={onClose} title={L(o.name)}>
      <Badge tone={kybTone(status)}>{L(KYB_STATUS[status])}</Badge>
      <dl className="mt-4 divide-y divide-line text-[13px]">
        {rows.map(([k, v]) => (
          <div key={k} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 py-2.5">
            <dt className="text-muted">{k}</dt>
            <dd className="min-w-0 text-end font-medium text-fg">{v}</dd>
          </div>
        ))}
        {(o.member ? people.length > 0 : !!o.email) && (
          <div className="py-2.5">
            <dt className="text-muted">{say(onSila.email)}</dt>
            <dd className="mt-1 space-y-1">
              {o.member
                ? people.map((p) => <div key={p.id} className="flex min-w-0 flex-wrap items-baseline gap-x-2 text-[13px]">{!p.unnamed && <span className="font-medium text-fg">{L(p.name)}</span>}<span className="ltr break-all text-muted">{p.email}</span></div>)
                : <EmailLine org={o} me={me} s={s} className="text-[13px]" />}
            </dd>
          </div>
        )}
      </dl>
    </Modal>
  );
}
