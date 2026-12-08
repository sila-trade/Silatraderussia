"use client";
import { BlockHeader, wordsOf } from "./page-block";
import type { PageBlock } from "@/lib/sila/page";
import Link from "next/link";
import { useState } from "react";
import { CircleCheck, CircleDashed, Send, TriangleAlert } from "lucide-react";
import {   creditOf } from "@/lib/sila/bank";
import { docAs } from "@/lib/sila/catalog";
import { clock } from "@/lib/sila/env";
import type { Me } from "@/lib/sila/me";
import { signedAct, runSigned } from "@/lib/sila/store";
import type { Shipment } from "@/lib/sila/types";
import { SignDrawer } from "../sign-drawer";
import { useT } from "../i18n-provider";
import { btn, Card, cx } from "../ui";
import { useSay } from "./bits";
import { RulebookNote, useRulebookField } from "./rulebook";
import { rulebookAccepted } from "@/lib/sila/parties";
import { SendOriginalsForm } from "./bank-acts";
import { bankSetHref } from "@/lib/sila/plan";
import { comingCard, presentCard, type CardCall } from "@/lib/sila/bank-card";
import { BANK_PRESENT_UI } from "@/lib/sila/bank-ui";
import { heldFound } from "@/lib/sila/bank-words";
import { listBi } from "@/lib/i18n";

/**
 * Each document the credit (or the collection) calls for, in or still to come, with who sends it: what the bank is
 * presented with once the last is in.
 */
function Calls({ s, calls }: { s: Shipment; calls: CardCall[] }) {
  const { L } = useT();
  const say = useSay();
  // (each as it stands on the file, and where it stands as the reader reads it: the card's, bank-card.ts)
  return (
    <ul className="divide-y divide-line border-t border-line text-[12.5px]">
      {calls.map(({ call: c, status, finding }) => (
        <li key={c.type} className="px-5 py-2">
          <div className="flex items-center gap-2.5">
            {c.in && !finding ? <CircleCheck className="size-4 shrink-0 text-ok" /> : c.in ? <TriangleAlert className="size-4 shrink-0 text-warn" /> : <CircleDashed className="size-4 shrink-0 text-faint" />}
            <span className="min-w-0 flex-1 truncate">{L(docAs(s, c.doc, c.type))}</span>
            <span className="min-w-0 truncate text-muted">{say(status)}</span>
          </div>
          {/* (what Sila's pre-check against the credit finds on it: the bank examines the documents itself) */}
          {finding && <p className="mt-0.5 ps-[26px] text-warn">{say(finding)}</p>}
        </li>
      ))}
    </ul>
  );
}

/**
 * The seller's view of its presentation to the buyer's bank: the documents go to the bank as they come in, and with the
 * last one they are presented, with nothing to make or send. Held only when Sila's pre-check found something: the
 * seller corrects the document, or presents them as they are (signed). Then where the bank stands on them.
 */
export function PresentToBank({ s, me, token, className, block }: { s: Shipment; me: Me; token?: string; className?: string; block?: PageBlock }) {
  const { L } = useT();
  const say = useSay();
  const [signing, setSigning] = useState(false);
  const rulebookField = useRulebookField(me.org);
  const st = me.st;
  // whether it shows, what it holds and what it says: the rules core decides (bank-card.ts presentCard)
  const m = (block?.card as ReturnType<typeof presentCard> | undefined) ?? presentCard(st, s, me.org.id, me.actor, new Date(clock()).toISOString());
  if (!m) return null;
  const { set, due, can, ebl, eblGoes, words: w } = m;
  // (its title, line and what holds it, as its page's model has them, said once: page.ts onePage)
  const said = wordsOf(block, { title: w.title, line: w.sub, text: w.heldWhat ? [w.heldWhat] : undefined });
  const bank = s.bank ? L(st.orgs[s.bank]?.short ?? { en: "" }) : "";
  const ref = creditOf(st, s)?.ref;
  const eblDoc = ebl ? st.docs[ebl.doc] : undefined;
  // the signature accepts Sila's eBL Rulebook for the company too, once a version (eBL Rulebook, 2.2)
  const termsLine = eblGoes && <RulebookNote org={me.org} className="mt-3 text-[12.5px] text-muted" />;
  // presented: where the bank stands on them, and the set itself
  if (set && w.presented) {
    return (
      <Card className={className}>
        <BlockHeader title={said.title} sub={said.line}
          action={<Link href={bankSetHref(me, s, set.id, token)} className={cx(btn.secondary, "shrink-0 px-2.5 py-1.5 text-[12.5px]")}>{say(BANK_PRESENT_UI.open)}</Link>} />
        {/* the originals follow the scans by courier: the bank examines or presents them once it has them */}
        {m.sendOriginals && <SendOriginalsForm s={s} me={me} set={set} bare />}
      </Card>
    );
  }
  return (
    <Card className={className}>
      <BlockHeader title={said.title} sub={said.line} />
      {due?.held.length ? (
        <div className="border-t border-line px-5 py-3.5 text-[12.5px]">
          <ul className="space-y-1.5">
            {due.held.map((r, i) => <li key={i} className="flex items-start gap-2 text-warn"><TriangleAlert className="mt-0.5 size-3.5 shrink-0" /><span><span className="font-medium">{L(r.label)}</span>: {L(r.detail)}</span></li>)}
          </ul>
          {said.text?.[0] && <p className="mt-2.5 text-muted">{say(said.text[0])}</p>}
          {can && termsLine}
          {can && <button onClick={() => setSigning(true)} className={cx(btn.secondary, "mt-3")}><Send className="size-4" />{say(w.button)}</button>}
        </div>
      ) : due ? (
        <div className="border-t border-line px-5 py-3.5">
          {can && termsLine}
          {can && <button onClick={() => setSigning(true)} className={cx(btn.primary, termsLine ? "mt-3" : "")}><Send className="size-4" />{say(w.button)}</button>}
        </div>
      ) : m.calls ? <Calls s={s} calls={m.calls} /> : null}
      {due && (
        <SignDrawer open={signing} onClose={() => setSigning(false)} tone="company" signer={{ name: me.person.name, role: me.person.role, org: me.org.name, unnamed: me.person.unnamed, country: me.org.country }} act={() => signedAct("presentAsTheyAre", s.id, eblGoes, eblGoes && !rulebookAccepted(me.org))}
          title={say(w.signTitle)}
          fields={[
            { label: say(BANK_PRESENT_UI.shipment), value: s.id, mono: true },
            ...(ref ? [{ label: say(BANK_PRESENT_UI.credit), value: ref, mono: true }] : []),
            { label: say(BANK_PRESENT_UI.documents), value: L(listBi(due.docs.map((d) => docAs(s, st.docs[d])), { things: true, and: false })) },
            ...(due.held.length ? [{ label: say(BANK_PRESENT_UI.foundBySilaSCheck), value: L(heldFound(due.held)) }] : []),
            ...(eblGoes ? rulebookField : []),
            ...(eblGoes && eblDoc ? [{ label: ebl!.hand ? say(BANK_PRESENT_UI.eblHandedOver) : say(BANK_PRESENT_UI.eblEndorsed), value: `${eblDoc.number} → ${bank}`, mono: true }] : []),
          ]}
          confirmLabel={say(BANK_PRESENT_UI.signAndPresent)}
          onSigned={(a) => { runSigned(me.actor, a); setSigning(false); }} />
      )}
    </Card>
  );
}

/**
 * The buyer's bank, before anything is presented to it: the documents its credit (or the collection) calls for, as
 * they come in. They are presented to it with the last of them, and its examination runs from then.
 */
export function ComingToBank({ s, me, block }: { s: Shipment; me: Me; block?: PageBlock }) {
  // whether it shows and what it says: the rules core decides (bank-card.ts comingCard)
  const m = (block?.card as ReturnType<typeof comingCard> | undefined) ?? comingCard(me.st, s, me.org.id);
  if (!m) return null;
  return (
    <Card className="mt-6">
      {(() => { const w = wordsOf(block, { title: m.words.title, line: m.words.sub }); return <BlockHeader title={w.title} sub={w.line} />; })()}
      <Calls s={s} calls={m.calls} />
    </Card>
  );
}
