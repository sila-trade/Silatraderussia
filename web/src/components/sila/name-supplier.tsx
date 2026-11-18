"use client";
import { useState } from "react";
import { useT } from "../i18n-provider";
import { OrgLine, useSay } from "./bits";
import { NewCompanyFields, newCompany, newCompanyOk } from "./new-company";
import { btn, cx, field, Modal } from "../ui";
import { COUNTRY } from "@/lib/sila/catalog";
import { supplierChoices } from "@/lib/sila/engine";
import { supplierPickWords, SUPPLIERS_SHOWN } from "@/lib/sila/goods-words";
import { HOME } from "@/lib/sila/home";
import type { Me } from "@/lib/sila/me";
import { nameSupplier } from "@/lib/sila/store";
import { actsAsImporter } from "@/lib/sila/policy";
import type { Shipment } from "@/lib/sila/types";
import { T_NAME_SUPPLIER_UI } from "@/lib/sila/trade-ui";
import { UI } from "@/lib/sila/ui-words";

// as the new-shipment steps show a choice
const choice = (on: boolean) => cx("rounded-xl border px-4 py-3 text-start text-[13.5px] transition", on ? "border-sea-400 bg-white shadow-[0_8px_24px_-16px_rgb(6_18_42/0.35)] ring-2 ring-sea-400/20" : "border-line bg-surface-solid/60 hover:border-line-strong");

/**
 * The importer names its supplier on a file its broker opened: one it has shipped with, or a new one by its e-mail.
 * The supplier gets its request from the importer, as on a file the importer opens itself.
 */
export function NameSupplier({ s, me, open, onClose }: { s: Shipment; me: Me; open: boolean; onClose: () => void }) {
  const { L } = useT();
  const st = me.st;
  // only the suppliers this company has shipped with: there is no public directory, anyone new is named by its e-mail
  // (the most recent first; a search once there are more than a handful: engine.ts supplierChoices)
  const [q, setQ] = useState("");
  const all = supplierChoices(st, me.org.id);
  // (nothing chosen for the importer: it picks its supplier, or a new one; manual run E5, the bank picked the same way)
  const [pick, setPick] = useState(all.length ? "" : "__new");
  const found = supplierChoices(st, me.org.id, q, pick && pick !== "__new" ? pick : undefined);
  const known = q.trim() ? found : [...found.slice(0, SUPPLIERS_SHOWN), ...found.slice(SUPPLIERS_SHOWN).filter((o) => o.id === pick)];
  const pw = supplierPickWords(all.length), say = useSay();
  const [n, setN] = useState(newCompany());
  const ok = !!pick && (pick !== "__new" || newCompanyOk(n));
  if (!actsAsImporter(me.st, s, me.actor)) return null;
  const go = () => { nameSupplier(me.actor, s.id, pick === "__new" ? { name: n.name.trim(), email: n.email.trim(), country: n.country } : pick); onClose(); };
  return (
    <Modal open={open} onClose={onClose} title={say(T_NAME_SUPPLIER_UI.nameYourSupplier)}
      footer={<><button onClick={onClose} className={btn.secondary}>{say(UI.cancel)}</button>
        <button disabled={!ok} onClick={go} className={btn.primary}>{say(T_NAME_SUPPLIER_UI.nameItAndSendThe)}</button></>}>
      <div className="space-y-3">
        <p className="text-[13px] text-muted">{say(T_NAME_SUPPLIER_UI.theCompanySellingYouThe)}</p>
        {all.length > SUPPLIERS_SHOWN && <div>
          <label className="sr-only" htmlFor="ns-search">{say(pw.search)}</label>
          <input id="ns-search" type="search" autoComplete="off" value={q} onChange={(e) => setQ(e.target.value)} className={field} placeholder={say(pw.placeholder)} />
          {(q.trim() ? (found.length ? undefined : pw.none) : pw.recent) && <p className="mt-1 text-[12px] text-muted">{say((q.trim() ? pw.none : pw.recent)!)}</p>}
        </div>}
        <div className="grid gap-2 sm:grid-cols-2">
          <button onClick={() => setPick("__new")} aria-pressed={pick === "__new"} className={choice(pick === "__new")}>
            <span className="font-medium text-fg">{say(T_NAME_SUPPLIER_UI.aNewSupplier)}</span>
            <span className="mt-0.5 block text-[12px] text-muted">{s.billKind === "ebl" ? say(T_NAME_SUPPLIER_UI.itGetsASecureLink) : say(T_NAME_SUPPLIER_UI.itGetsASecureLink2)}</span>
          </button>
          {known.map((o) => (
            <button key={o.id} onClick={() => setPick(o.id)} aria-pressed={pick === o.id} className={choice(pick === o.id)}>
              <OrgLine org={o} className="font-medium text-fg" />
              <span className="mt-0.5 block text-[12px] text-muted">{L(COUNTRY[o.country] ?? { en: o.country, ar: o.country })}{o.member ? "" : say(T_NAME_SUPPLIER_UI.notOnSilaYet)}</span>
            </button>
          ))}
        </div>
        {pick === "__new" && (
          <NewCompanyFields id="ns" value={n} onChange={setN} nameLabel={say(T_NAME_SUPPLIER_UI.supplierSCompanyName)} except={[HOME.country]} />
        )}
      </div>
    </Modal>
  );
}
