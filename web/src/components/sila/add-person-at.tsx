"use client";
import { useState } from "react";
import { btn, cx, field, label, Modal, Select } from "@/components/ui";
import { useSay } from "@/components/sila/bits";
import { useT } from "@/components/i18n-provider";
import { POSTS } from "@/lib/sila/catalog";
import { useMe } from "@/lib/sila/me";
import { addPersonAt } from "@/lib/sila/store";
import type { Org } from "@/lib/sila/types";
import { addPersonAtWords, opensAccountWords } from "@/lib/sila/org-words";
import { AD_DESKS_UI, AD_ORGANISATIONS_UI } from "@/lib/sila/admin-ui";
import { CUSTOMS_POSITIONS } from "@/lib/sila/roles";
import { UI } from "@/lib/sila/ui-words";

const emailOk = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e.trim());

/**
 * Sila adds a person at a company it runs the account of: a customs officer with the post, an agency's head, a bank's
 * first person (actions.ts addPersonAt). They get an invitation by e-mail and add their own colleagues from then on.
 * The same form on the organisations page and on the customs desks.
 */
type At = (Pick<Org, "id" | "kind" | "short"> & Partial<Pick<Org, "member" | "verified">>) | null;
export function AddPersonAt({ org, onClose, onAdded }: { org: At; onClose: () => void; onAdded?: () => void }) {
  // (a fresh form for each company it opens on)
  return <Form key={org?.id ?? ""} org={org} onClose={onClose} onAdded={onAdded} />;
}

function Form({ org, onClose, onAdded }: { org: At; onClose: () => void; onAdded?: () => void }) {
  const me = useMe();
  const { L } = useT();
  const say = useSay();
  const [m, setM] = useState({ name: "", email: "", title: "", post: Object.keys(POSTS)[0] ?? "", admin: true });
  if (!me) return null;
  return (
    <Modal open={!!org} onClose={onClose} title={say(addPersonAtWords(org ? L(org.short) : ""))}
      footer={<><button onClick={onClose} className={btn.secondary}>{say(UI.cancel)}</button><button disabled={!m.name.trim() || !emailOk(m.email)} onClick={() => { if (org) { addPersonAt(me.actor, org.id, { name: m.name, email: m.email.trim(), title: m.title || undefined, post: org.kind === "customs" && m.post ? m.post : undefined, ...(org.kind === "customs" ? { admin: m.admin } : {}) }); onAdded?.(); } onClose(); }} className={btn.primary}>{say(AD_ORGANISATIONS_UI.addAndInvite)}</button></>}>
      <p className="mb-3 text-[13px] text-muted">{say(AD_ORGANISATIONS_UI.theyGetAnInvitationBy)}{(org?.kind === "bank" || org?.kind === "carrier") && (!org.member || org.verified !== "verified") ? say(opensAccountWords(org.short)) : ""}</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <div><label className={label} htmlFor="m-name">{say(AD_ORGANISATIONS_UI.fullName)}</label><input id="m-name" value={m.name} onChange={(e) => setM({ ...m, name: e.target.value })} className={field} /></div>
        <div><label className={label} htmlFor="m-email">{say(AD_ORGANISATIONS_UI.workEMail)}</label><input id="m-email" type="email" value={m.email} onChange={(e) => setM({ ...m, email: e.target.value })} className={cx(field, "ltr")} /></div>
        {org?.kind === "customs"
          // (the position from the Service's own list, and beside it whether the officer manages the post's access: c42)
          ? <div><label className={label} htmlFor="m-title">{say(AD_DESKS_UI.position)}</label>
              <Select id="m-title" value={m.title} onChange={(e) => setM({ ...m, title: e.target.value })} className={field}>
                <option value="" disabled>{say(AD_DESKS_UI.choosePosition)}</option>
                {Object.entries(CUSTOMS_POSITIONS).map(([k, x]) => <option key={k} value={k}>{L(x)}</option>)}
              </Select></div>
          : <div><label className={label} htmlFor="m-title">{say(AD_ORGANISATIONS_UI.title)}</label><input id="m-title" value={m.title} onChange={(e) => setM({ ...m, title: e.target.value })} className={field} /></div>}
        {org?.kind === "customs" && <div><label className={label} htmlFor="m-post">{say(AD_ORGANISATIONS_UI.customsPost)}</label>
          <Select id="m-post" value={m.post} onChange={(e) => setM({ ...m, post: e.target.value })} className={field}>
            {Object.entries(POSTS).map(([k, x]) => <option key={k} value={k}>{L(x.name)}</option>)}<option value="">{say(AD_ORGANISATIONS_UI.preArrivalDeskAllPosts)}</option>
          </Select></div>}
        {org?.kind === "customs" && (
          <label htmlFor="m-admin" className="flex cursor-pointer items-start gap-2.5 text-[12.5px] sm:col-span-2">
            <input id="m-admin" type="checkbox" checked={m.admin} onChange={(e) => setM({ ...m, admin: e.target.checked })} className="mt-0.5 size-4 accent-sea-500" />
            <span><span className="block text-[13px] font-semibold">{say(AD_DESKS_UI.managesPostAccess)}</span><span className="text-muted">{say(AD_DESKS_UI.managesPostAccessHint)}</span></span>
          </label>
        )}
      </div>
    </Modal>
  );
}
