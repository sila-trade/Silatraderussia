"use client";
import { useEffect, useState, useSyncExternalStore } from "react";
import { Check, Link2, Share2 } from "lucide-react";
import { api } from "@/lib/live/api";
import { inviteChat } from "@/lib/sila/request-message";
import { isLive } from "@/lib/sila/store";
import type { State } from "@/lib/sila/types";
import { cx } from "../ui";
import { T_SHARE_LINK_UI } from "@/lib/sila/trade-ui";
import { useSay } from "@/components/sila/bits";

const noChange = () => () => {};

/**
 * A link to send to a party however it already talks: copied to paste anywhere, or through the device's own share
 * sheet (mail, messages, any app the person uses), where the device has one. Sila e-mails the link itself as well; this
 * is for reaching the person faster. The documents still come back only through the link.
 */
export function ShareLink({ url, chat, title, label, className }: {
  url: string;
  /** the copy button's words, where it says whose link it is ("Copy the link for the bank") */
  label?: string;
  /** the short message that goes with the link */
  chat: string;
  /** what the share sheet calls it (an e-mail's subject, where the app it goes to has one) */
  title?: string;
  className?: string;
}) {
  const say = useSay();
  const [copied, setCopied] = useState(false);
  // the device's share sheet, where it has one (the page is first drawn without it)
  const canShare = useSyncExternalStore(noChange, () => typeof navigator.share === "function", () => false);
  const item = "inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-line bg-surface-solid px-3 text-[12.5px] font-medium text-fg hover:border-sea-300 hover:text-accent-text";
  return (
    <div className={cx("flex flex-wrap items-center gap-2", className)}>
      <button type="button" onClick={() => { navigator.clipboard?.writeText(url).catch(() => {}); setCopied(true); setTimeout(() => setCopied(false), 1500); }} className={item}>
        {copied ? <Check className="size-3.5 text-ok" /> : <Link2 className="size-3.5" />}{copied ? say(T_SHARE_LINK_UI.linkCopied) : label ?? say(T_SHARE_LINK_UI.copyLink)}
      </button>
      {canShare && <button type="button" onClick={() => navigator.share({ ...(title ? { title } : {}), text: chat }).catch(() => {})} className={item}><Share2 className="size-3.5" />{say(T_SHARE_LINK_UI.share)}</button>}
    </div>
  );
}

/**
 * A company invited to register (a broker's client, an importer's broker): the invitation's link, for the inviter to
 * send themselves as well as Sila's e-mail. Live, each one is a one-time link Sila makes for it.
 */
export function InvitationLink({ st, from, org, className }: { st: State; from: string; org: string; className?: string }) {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    let on = true;
    const got = isLive()
      ? api<{ url: string }>("POST", `/api/invitations/${encodeURIComponent(org)}/link`).then((r) => r.url).catch(() => undefined)
      : Promise.resolve(`${location.origin}/register/?invite=${org}`);
    got.then((u) => { if (on) setUrl(u); });
    return () => { on = false; };
  }, [org]);
  if (!url) return null;
  return <ShareLink url={url} chat={inviteChat(st, from, org, url)} className={className} />;
}

/** The same, behind one button where the invitation waits (each opening makes a new one-time link). */
export function InvitationShare({ st, from, org, className }: { st: State; from: string; org: string; className?: string }) {
  const say = useSay();
  const [open, setOpen] = useState(false);
  if (open) return <InvitationLink st={st} from={from} org={org} className={className} />;
  return (
    <button type="button" onClick={() => setOpen(true)} className={cx("inline-flex items-center gap-1.5 text-[12.5px] font-medium text-accent-text hover:underline", className)}>
      <Link2 className="size-3.5" />{say(T_SHARE_LINK_UI.sendTheLinkYourself)}
    </button>
  );
}
