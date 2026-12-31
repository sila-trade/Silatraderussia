"use client";
import { useEffect, useState } from "react";
import { onLinkCode } from "@/lib/live/state";
import { SIGN_UI } from "@/lib/sila/doc-ui";
import { useMe } from "@/lib/sila/me";
import type { CommandName } from "@/lib/sila/actions";
import type { SignedAct } from "@/lib/sila/store";
import { SignDrawer } from "@/components/sign-drawer";
import { useSay } from "@/components/sila/bits";

/**
 * On a request link, the first act that speaks for the company (a message, its dates, a payment, its originals:
 * policy.ts LINK_SPEAKS) asks for the code Sila e-mails to the company's address, in the signing panel every signed act
 * uses; the act then goes (lib/live/state.ts). Whoever only holds the link can't say it for the company (audit 29.12, BS-08).
 */
export function LinkCode() {
  const me = useMe(), say = useSay();
  const [asked, setAsked] = useState<{ act: SignedAct; done: (ok: boolean) => void } | null>(null);
  useEffect(() => {
    onLinkCode((name: CommandName, args: unknown[]) => new Promise<boolean>((done) => setAsked({ act: { name, args } as SignedAct, done })));
    return () => onLinkCode(null);
  }, []);
  // (whoever holds the link has no account here: the panel asks their name with the code, as a signed act on the link does)
  if (!asked) return null;
  const end = (ok: boolean) => { asked.done(ok); setAsked(null); };
  return (
    <SignDrawer open onClose={() => end(false)} onSigned={() => end(true)} tone="company" act={() => asked.act}
      title={say(SIGN_UI.confirmItIsYou)} fields={[{ label: say(SIGN_UI.details), value: say(SIGN_UI.linkCodeWhy) }]} confirmLabel={say(SIGN_UI.confirmLabel)}
      signer={me ? { name: me.person.name, role: me.person.role, org: me.org.name, unnamed: me.person.unnamed, country: me.org.country } : undefined} />
  );
}
