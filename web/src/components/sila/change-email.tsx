"use client";
import { useState } from "react";
import { useT } from "../i18n-provider";
import { btn, cx, field } from "../ui";
import { useSay } from "./bits";
import type { Me } from "@/lib/sila/me";
import { canChangeEmail, openLinksTo, canKeepPapers, canSetContact, canSetCustomsCode, invitesBroker, onImporterSide, remindable } from "@/lib/sila/policy";
import { papersFor } from "@/lib/sila/catalog";
import type { DocType } from "@/lib/sila/types";
import { PaperUpload } from "./paper-upload";
import { changeEmail, inviteBroker, reissueLink, requestItems, setContact, setCustomsCode } from "@/lib/sila/store";
import { isOpen } from "@/lib/sila/engine";
import { heldBack } from "@/lib/sila/bank";
import { emailCorrectedWords } from "@/lib/sila/link-words";
import type { Org, Shipment } from "@/lib/sila/types";
import { orgEmailWords } from "@/lib/sila/org-words";
import { A_CHANGE_EMAIL_UI } from "@/lib/sila/account-ui";
import { UI } from "@/lib/sila/ui-words";
import { innGiven, kppGiven } from "@/lib/sila/parties";

const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());

/** The address a company on Sila is contacted at: its own to give, set by its people. */
export function ContactLine({ me }: { me: Me }) {
  const say = useSay();
  const [v, setV] = useState<string | null>(null);
  const o = me.org;
  if (v === null) return (
    <span className="flex min-w-0 flex-wrap items-baseline gap-x-2">
      <span className="ltr break-all">{o.email || "—"}</span>
      {canSetContact(me.st, me.actor) && <button type="button" onClick={() => setV(o.email)} className="text-[12.5px] font-medium text-accent-text hover:underline">{say(A_CHANGE_EMAIL_UI.change)}</button>}
    </span>
  );
  const ok = isEmail(v) && v.trim().toLowerCase() !== o.email.trim().toLowerCase();
  return (
    <span className="flex flex-wrap items-center gap-2">
      <input type="email" value={v} onChange={(e) => setV(e.target.value)} autoComplete="email" autoFocus aria-label={say(A_CHANGE_EMAIL_UI.contactEMail)} className={cx(field, "ltr min-w-[220px] flex-1 py-1.5 text-[13px]")} />
      <button type="button" disabled={!ok} onClick={async () => { await setContact(me.actor, v.trim()); setV(null); }} className={cx(btn.primary, "px-3 py-1.5 text-[12.5px]")}>{say(A_CHANGE_EMAIL_UI.save)}</button>
      <button type="button" onClick={() => setV(null)} className={cx(btn.ghost, "px-3 py-1.5 text-[12.5px]")}>{say(UI.cancel)}</button>
    </span>
  );
}

/**
 * One of the company's details and the paper that shows it: Update gives the new paper, and the detail follows it
 * (a commercial registration also gives the legal name and address). Sila checks the paper and the change.
 */
export function PaperDetail({ me, type, value }: { me: Me; type: DocType; value: React.ReactNode }) {
  const say = useSay();
  const [open, setOpen] = useState(false);
  const may = canKeepPapers(me.st, me.actor) && papersFor(me.org).includes(type);
  return (
    <span className="flex min-w-0 flex-wrap items-baseline gap-x-2">
      <span className="min-w-0 break-words">{value || "—"}</span>
      {may && <button type="button" onClick={() => setOpen(true)} className="text-[12.5px] font-medium text-accent-text hover:underline">{say(UI.update)}</button>}
      {open && <PaperUpload me={me} type={type} onClose={() => setOpen(false)} />}
    </span>
  );
}

/** An importer's code in the customs system, which its broker files declarations under: its own to give. */
export function CustomsCodeLine({ me }: { me: Me }) {
  const say = useSay();
  const [v, setV] = useState<string | null>(null);
  const code = me.org.ids.customsCode ?? "", kppNow = me.org.ids.kpp ?? "";
  const [kpp, setKpp] = useState(kppNow);
  const may = canSetCustomsCode(me.st, me.actor);
  if (v === null) return (
    <span className="flex min-w-0 flex-wrap items-baseline gap-x-2">
      <span className="ltr break-all">{code ? `${code}${kppNow ? `/${kppNow}` : ""}` : (may ? say(A_CHANGE_EMAIL_UI.notGivenYet) : "—")}</span>
      {may && <button type="button" onClick={() => { setV(code); setKpp(kppNow); }} className="text-[12.5px] font-medium text-accent-text hover:underline">{code ? say(A_CHANGE_EMAIL_UI.change) : say(A_CHANGE_EMAIL_UI.add)}</button>}
    </span>
  );
  // (the ИНН with its check digits right, the КПП a company's 9 characters: parties.ts, as the command checks them)
  const ok = innGiven(v) && (!kpp.trim() || kppGiven(v, kpp.trim().toUpperCase())) && (v.trim() !== code || kpp.trim().toUpperCase() !== kppNow);
  return (
    <span className="flex flex-wrap items-center gap-2">
      <input value={v} onChange={(e) => setV(e.target.value)} autoFocus aria-label={say(A_CHANGE_EMAIL_UI.customsCode)} placeholder={say(A_CHANGE_EMAIL_UI.customsCode)} className={cx(field, "ltr min-w-[160px] flex-1 py-1.5 text-[13px]")} />
      <input value={kpp} onChange={(e) => setKpp(e.target.value)} aria-label={say(A_CHANGE_EMAIL_UI.kpp)} placeholder={say(A_CHANGE_EMAIL_UI.kpp)} className={cx(field, "ltr w-[120px] py-1.5 text-[13px]")} />
      <button type="button" disabled={!ok} onClick={async () => { await setCustomsCode(me.actor, v.trim(), kpp.trim()); setV(null); }} className={cx(btn.primary, "px-3 py-1.5 text-[12.5px]")}>{say(A_CHANGE_EMAIL_UI.save)}</button>
      <button type="button" onClick={() => setV(null)} className={cx(btn.ghost, "px-3 py-1.5 text-[12.5px]")}>{say(UI.cancel)}</button>
    </span>
  );
}

/**
 * The address Sila writes to, for a company not on Sila yet, and the way to correct it for whoever brought the company
 * in: the old links stop working; an order it hasn't answered goes to the new address at once, and what else it was
 * asked goes again on "Send the request again". A company on Sila gives its own address.
 */
export function EmailLine({ org, me, s, className }: { org: Org; me: Me; s?: Shipment; className?: string }) {
  const { L } = useT();
  const say = useSay();
  const [v, setV] = useState<string | null>(null);
  const [saved, setSaved] = useState<"" | "changed" | "sent" | "relinked">("");
  if (org.member || !org.email) return null;
  const may = canChangeEmail(me.st, me.actor, org.id);
  // a link of its open on a file: sent again as a new one, the old one closed (actions.ts reissueLink)
  const linked = openLinksTo(me.st, org.id).length > 0;
  // once corrected, what went to the old address goes again only when asked: this shipment's request, or the invitation
  // (what waits for the proforma, the credit or the payment in advance is asked when its time comes, not again now)
  const owed = s ? s.checklist.filter((i) => i.owner === org.id && isOpen(i) && !heldBack(me.st, s, i)).map((i) => i.key) : [];
  const invite = org.kind === "broker" && invitesBroker(me.st, me.actor) && me.st.mandates.some((m) => m.state === "pending" && m.broker === org.id && m.importer === me.org.id);
  // (an order not yet answered went again by itself: said, with nothing more to send, link-words.ts)
  const resent = emailCorrectedWords(s, org.id);
  const again = resent ? undefined : s && owed.length && onImporterSide(s, me.org.id) && remindable(me.st, s, org.id) ? { label: say(A_CHANGE_EMAIL_UI.sendTheRequestAgain), go: () => requestItems(me.actor, s.id, org.id, owed) }
    : invite ? { label: say(A_CHANGE_EMAIL_UI.sendTheInvitationAgain), go: () => inviteBroker(me.actor, L(org.name), org.email) } : undefined;
  if (v === null) return (
    <span className={cx("flex min-w-0 flex-wrap items-baseline gap-x-2 text-[12px] text-muted", className)}>
      <span className="ltr break-all">{org.email}</span>
      {may && saved !== "changed" && <button type="button" onClick={() => setV(org.email)} className="font-medium text-accent-text hover:underline">{say(A_CHANGE_EMAIL_UI.changeEMail)}</button>}
      {may && !saved && linked && <button type="button" onClick={async () => { await reissueLink(me.actor, org.id); setSaved("relinked"); }} className="font-medium text-accent-text hover:underline">{say(A_CHANGE_EMAIL_UI.sendANewLink)}</button>}
      {may && !saved && linked && <span>{say(A_CHANGE_EMAIL_UI.newLinkCloses)}</span>}
      {saved === "relinked" && <span role="status">{say(A_CHANGE_EMAIL_UI.newLinkSent)}</span>}
      {saved === "changed" && resent && <span>{L(resent)}</span>}
      {saved === "changed" && again && <button type="button" onClick={async () => { await again.go(); setSaved("sent"); }} className="font-medium text-accent-text hover:underline">{again.label}</button>}
      {saved === "sent" && <span>{say(A_CHANGE_EMAIL_UI.sent)}</span>}
    </span>
  );
  const ok = isEmail(v) && v.trim().toLowerCase() !== org.email.trim().toLowerCase();
  return (
    <span className={cx("mt-1 flex flex-wrap items-center gap-2", className)}>
      <input type="email" value={v} onChange={(e) => setV(e.target.value)} autoComplete="off" autoFocus aria-label={say(orgEmailWords(L(org.short)))}
        className={cx(field, "ltr min-w-[220px] flex-1 py-1.5 text-[13px]")} />
      <button type="button" disabled={!ok} onClick={async () => { await changeEmail(me.actor, org.id, v.trim()); setV(null); setSaved("changed"); }} className={cx(btn.primary, "px-3 py-1.5 text-[12.5px]")}>
        {say(A_CHANGE_EMAIL_UI.save)}
      </button>
      <button type="button" onClick={() => setV(null)} className={cx(btn.ghost, "px-3 py-1.5 text-[12.5px]")}>{say(UI.cancel)}</button>
    </span>
  );
}
